import { z } from "zod";
import { eq, inArray, and, gte, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { withUser, authed } from "../middleware/auth";
import { toUsd } from "../../web/lib/currency";
import { db } from "../database";
import * as schema from "../database/schema";
import { sendOrderConfirmationEmail } from "../services/email";
import { ACCOUNT_KEYS, accountKeyFor, buildPlan, loadAccounts } from "../lib/payment-accounts";

const paymentReference = z
  .string()
  .trim()
  .min(4, "Saisissez votre numéro d'expéditeur ou l'ID de transaction.")
  .max(40)
  .regex(/^[\p{L}\p{N}+ ._-]+$/u, "Caractères non autorisés dans la référence de paiement.");

async function shippingFeeFor(deliveryMethod?: string) {
  if (deliveryMethod === "retrait") return 0;
  const [feeRow] = await db.select().from(schema.settings).where(eq(schema.settings.key, "shippingFee"));
  const baseFee = feeRow ? Number(JSON.parse(feeRow.value)) : 5;
  return Number.isFinite(baseFee) ? baseFee : 5;
}

const cartItem = z.object({
  productId: z.number(),
  sellerId: z.number().optional(),
  commissionRate: z.number().optional(),
  name: z.string(),
  price: z.number(),
  qty: z.number(),
  size: z.string().optional(),
  color: z.string().optional(),
  image: z.string().optional(),
});


function generateOrderNumber() {
  const rand = Math.floor(Math.random() * 900000 + 100000);
  return `TQ-${rand}`;
}

function generateTxRef(provider: string) {
  return `${provider.toUpperCase()}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function assertOrderAccess(order: { userId: string | null }, user: unknown) {
  const u = user as { id: string; role?: string };
  if (u.role !== "admin" && order.userId !== u.id) throw new ORPCError("FORBIDDEN");
}

export const orders = {
  // Checkout — creates the order AND its payment transaction atomically (best effort),
  // guarded by an idempotency key so a double-click or network retry never double-charges.
  create: withUser
    .input(
      z.object({
        idempotencyKey: z.string().min(8).max(120),
        customerName: z.string().min(1).max(200),
        customerEmail: z.string().email(),
        customerPhone: z.string().max(40).optional(),
        shippingAddress: z.string().max(500).optional(),
        city: z.string().max(120).optional(),
        deliveryMethod: z.string().max(60).optional(),
        // 100 % manual Mobile Money: the customer pays to the number shown for each product family,
        // then enters her sender number / transaction ID. An admin verifies it by hand.
        paymentMethod: z.literal("mobile_money"),
        payments: z.array(z.object({ accountKey: z.enum(ACCOUNT_KEYS), reference: paymentReference })).min(1).max(10),
        items: z.array(cartItem).min(1),
        // Legacy client fields — ignored, everything is recomputed server-side.
        subtotal: z.number().optional(),
        shippingFee: z.number().optional(),
        total: z.number().optional(),
        currency: z.string().max(8).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const findExisting = async () => {
        const [tx] = await db
          .select()
          .from(schema.transactions)
          .where(eq(schema.transactions.idempotencyKey, input.idempotencyKey));
        if (!tx) return null;
        const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, tx.orderId));
        return { order, transaction: tx, alreadyProcessed: true as const };
      };

      // Idempotency: a retry / double-click with the same key returns the original order.
      const already = await findExisting();
      if (already) return already;

      // Never trust prices, totals, seller or commission sent by the browser:
      // everything is recomputed from the database.
      const wanted = new Map<number, number>();
      for (const it of input.items) {
        if (!Number.isInteger(it.qty) || it.qty < 1 || it.qty > 99) {
          throw new ORPCError("BAD_REQUEST", { message: "Quantité invalide." });
        }
        wanted.set(it.productId, (wanted.get(it.productId) ?? 0) + it.qty);
      }
      const dbProducts = await db
        .select()
        .from(schema.products)
        .where(inArray(schema.products.id, [...wanted.keys()]));
      const sellerRows = await db.select().from(schema.sellers);
      const sellerById = new Map(sellerRows.map((s) => [s.id, s]));

      const lines = input.items.map((it) => {
        const p = dbProducts.find((x) => x.id === it.productId);
        if (!p || p.active === false || p.moderationStatus !== "approved") {
          throw new ORPCError("BAD_REQUEST", { message: `Produit indisponible : ${it.name}` });
        }
        const seller = p.sellerId ? sellerById.get(p.sellerId) : undefined;
        if (p.sellerId && seller?.verificationStatus !== "verified") {
          throw new ORPCError("BAD_REQUEST", { message: `Boutique non disponible pour : ${p.name}` });
        }
        return {
          productId: p.id,
          sellerId: p.sellerId ?? undefined,
          commissionRate: seller?.commissionRate ?? 0,
          accountKey: accountKeyFor(p),
          name: p.name,
          price: toUsd(p.price, p.currency),
          qty: it.qty,
          size: it.size,
          color: it.color,
          image: p.imageUrl1 ?? undefined,
        };
      });
      for (const [pid, qty] of wanted) {
        const p = dbProducts.find((x) => x.id === pid)!;
        if ((p.stock ?? 0) < qty) {
          throw new ORPCError("BAD_REQUEST", { message: `Stock insuffisant pour : ${p.name}` });
        }
      }

      const shippingFee = await shippingFeeFor(input.deliveryMethod);
      const accounts = await loadAccounts();
      const plan = buildPlan(lines, accounts, shippingFee);
      const { subtotal, total } = plan;

      // Every Mobile Money number to be paid needs the customer's reference (sender number / transaction ID).
      const proof = plan.groups.map((g) => {
        const ref = input.payments.find((p) => p.accountKey === g.key)?.reference;
        if (!ref) {
          throw new ORPCError("BAD_REQUEST", { message: `Indiquez votre numéro d'expéditeur ou l'ID de transaction pour « ${g.label} ».` });
        }
        return { key: g.key, label: g.label, number: g.number, amount: g.amount, reference: ref };
      });

      let result: { order: typeof schema.orders.$inferSelect; transaction: typeof schema.transactions.$inferSelect };
      try {
        result = await db.transaction(async (tx) => {
          // Atomic stock decrement: fails (and rolls everything back) if stock ran out meanwhile.
          for (const [pid, qty] of wanted) {
            const res = await tx
              .update(schema.products)
              .set({ stock: sql`${schema.products.stock} - ${qty}` })
              .where(and(eq(schema.products.id, pid), gte(schema.products.stock, qty)));
            if (res.rowsAffected !== 1) {
              throw new ORPCError("BAD_REQUEST", { message: "Stock insuffisant, veuillez actualiser votre panier." });
            }
          }
          const [order] = await tx
            .insert(schema.orders)
            .values({
              orderNumber: generateOrderNumber(),
              userId: (context.user as { id: string } | null)?.id ?? null,
              customerName: input.customerName,
              customerEmail: input.customerEmail,
              customerPhone: input.customerPhone,
              shippingAddress: input.shippingAddress,
              city: input.city,
              deliveryMethod: input.deliveryMethod,
              paymentMethod: "mobile_money",
              paymentProof: JSON.stringify(proof),
              items: JSON.stringify(lines),
              subtotal,
              shippingFee,
              total,
              currency: "USD",
              // Manual payment: stays pending until an admin has checked the Mobile Money transfer.
              status: "pending_verification",
            })
            .returning();
          const [transaction] = await tx
            .insert(schema.transactions)
            .values({
              orderId: order.id,
              idempotencyKey: input.idempotencyKey,
              provider: "mobile_money_manual",
              transactionRef: generateTxRef("momo"),
              amount: total,
              currency: "USD",
              status: "pending",
              testMode: false,
            })
            .returning();
          return { order, transaction };
        });
      } catch (err) {
        // Concurrent duplicate (same key): the unique index rejected the loser — return the winner.
        const winner = await findExisting();
        if (winner) return winner;
        throw err;
      }

      try {
        await sendOrderConfirmationEmail(input.customerEmail, result.order.orderNumber, `${total.toFixed(2)} USD`);
      } catch {
        // Email failure must never block order confirmation.
      }

      return { ...result, alreadyProcessed: false as const };
    }),

  // Which Mobile Money number(s) to pay for a given cart. Computed from the DB, never from the browser.
  // Public: the official collection numbers shown on the payment info page.
  paymentAccounts: base.handler(async () => loadAccounts()),

  paymentPlan: base
    .input(
      z.object({
        items: z.array(z.object({ productId: z.number(), qty: z.number().int().min(1).max(99) })).min(1).max(100),
        deliveryMethod: z.string().max(60).optional(),
      }),
    )
    .handler(async ({ input }) => {
      const ids = [...new Set(input.items.map((i) => i.productId))];
      const rows = await db.select().from(schema.products).where(inArray(schema.products.id, ids));
      const lines = input.items.flatMap((it) => {
        const p = rows.find((r) => r.id === it.productId);
        if (!p) return [];
        return [{ accountKey: accountKeyFor(p), name: p.name, price: toUsd(p.price, p.currency), qty: it.qty }];
      });
      if (lines.length === 0) throw new ORPCError("BAD_REQUEST", { message: "Panier invalide." });
      return buildPlan(lines, await loadAccounts(), await shippingFeeFor(input.deliveryMethod));
    }),

  // Order lookups expose personal data (name, phone, address): owner or admin only.
  get: authed.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const [row] = await db.select().from(schema.orders).where(eq(schema.orders.id, input.id));
    if (!row) return null;
    assertOrderAccess(row, context.user);
    const [tx] = await db.select().from(schema.transactions).where(eq(schema.transactions.orderId, row.id));
    return { ...row, items: JSON.parse(row.items), transaction: tx ?? null };
  }),

  byOrderNumber: authed.input(z.object({ orderNumber: z.string().max(40) })).handler(async ({ input, context }) => {
    const [row] = await db.select().from(schema.orders).where(eq(schema.orders.orderNumber, input.orderNumber));
    if (!row) return null;
    assertOrderAccess(row, context.user);
    const [tx] = await db.select().from(schema.transactions).where(eq(schema.transactions.orderId, row.id));
    return { ...row, items: JSON.parse(row.items), transaction: tx ?? null };
  }),

  requestRefund: authed
    .input(z.object({ orderId: z.number(), reason: z.string().max(500).optional() }))
    .handler(async ({ input, context }) => {
      const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, input.orderId));
      if (!order) throw new ORPCError("NOT_FOUND");
      const userId = (context.user as { id: string }).id;
      if (order.userId !== userId) throw new ORPCError("FORBIDDEN");
      const [tx] = await db.select().from(schema.transactions).where(eq(schema.transactions.orderId, order.id));
      if (!tx) throw new ORPCError("BAD_REQUEST", { message: "Aucune transaction associée à cette commande." });
      if (order.status === "refunded" || order.status === "cancelled") {
        throw new ORPCError("BAD_REQUEST", { message: "Cette commande ne peut pas être remboursée." });
      }
      const existing = await db.select().from(schema.refunds).where(eq(schema.refunds.orderId, order.id));
      if (existing.some((r) => r.status !== "rejected")) {
        throw new ORPCError("CONFLICT", { message: "Une demande de remboursement existe déjà pour cette commande." });
      }
      const [refund] = await db
        .insert(schema.refunds)
        .values({ transactionId: tx.id, orderId: order.id, amount: order.total, reason: input.reason })
        .returning();
      return refund;
    }),
};

export const contact = {
  send: base
    .input(
      z.object({
        name: z.string().min(1).max(200),
        email: z.string().email(),
        phone: z.string().max(40).optional(),
        message: z.string().min(1).max(3000),
      }),
    )
    .handler(async ({ input }) => {
      const [row] = await db.insert(schema.contactMessages).values(input).returning();
      return row;
    }),
};

export const newsletter = {
  subscribe: base
    .input(z.object({ email: z.string().email() }))
    .handler(async ({ input }) => {
      try {
        const [row] = await db.insert(schema.newsletterSubscribers).values(input).returning();
        return row;
      } catch {
        return { email: input.email, alreadySubscribed: true };
      }
    }),
};
