import { z } from "zod";
import { eq, desc, sql } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { createBackup, listBackups } from "../services/backup";
import { logAudit } from "../services/audit";
import { sendPaymentDecisionEmail } from "../services/email";
import { ACCOUNT_KEYS, PHONE_RE, loadAccounts } from "../lib/payment-accounts";

export const admin = {
  // ---- Stats ----
  stats: adminOnly.handler(async () => {
    const [allOrders, allUsers, allSellers, allProducts, allTx, allRefunds] = await Promise.all([
      db.select().from(schema.orders),
      db.select().from(schema.user),
      db.select().from(schema.sellers),
      db.select().from(schema.products),
      db.select().from(schema.transactions),
      db.select().from(schema.refunds),
    ]);
    const revenue = allOrders.filter((o) => ["paid", "processing", "shipped", "delivered"].includes(o.status)).reduce((s, o) => s + o.total, 0);
    const succeededTx = allTx.filter((t) => t.status === "succeeded");
    return {
      totalOrders: allOrders.length,
      totalRevenue: revenue,
      totalUsers: allUsers.length,
      totalSellers: allSellers.length,
      pendingSellers: allSellers.filter((s) => s.verificationStatus === "pending").length,
      totalProducts: allProducts.length,
      pendingProducts: allProducts.filter((p) => p.moderationStatus === "pending").length,
      totalTransactions: allTx.length,
      succeededTransactions: succeededTx.length,
      pendingVerification: allOrders.filter((o) => o.status === "pending_verification").length,
      pendingRefunds: allRefunds.filter((r) => r.status === "requested").length,
      ordersByStatus: allOrders.reduce<Record<string, number>>((acc, o) => {
        acc[o.status] = (acc[o.status] ?? 0) + 1;
        return acc;
      }, {}),
    };
  }),

  // ---- Users ----
  listUsers: adminOnly.handler(async () => {
    const rows = await db.select().from(schema.user).orderBy(desc(schema.user.createdAt));
    // Never return password hashes — Better Auth stores those in `account`, not `user`, but
    // we still project only the safe fields as an extra guard.
    return rows.map((u) => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: (u as { role?: string }).role,
      accountStatus: (u as { accountStatus?: string }).accountStatus,
      emailVerified: u.emailVerified,
      createdAt: u.createdAt,
    }));
  }),

  setUserStatus: adminOnly
    .input(z.object({ userId: z.string(), accountStatus: z.enum(["active", "suspended"]) }))
    .handler(async ({ input, context }) => {
      await db.update(schema.user).set({ accountStatus: input.accountStatus }).where(eq(schema.user.id, input.userId));
      await logAudit(context.user, "user.setStatus", "user", input.userId, { accountStatus: input.accountStatus });
      return { success: true };
    }),

  setUserRole: adminOnly
    .input(z.object({ userId: z.string(), role: z.enum(["buyer", "seller", "admin"]) }))
    .handler(async ({ input, context }) => {
      await db.update(schema.user).set({ role: input.role }).where(eq(schema.user.id, input.userId));
      await logAudit(context.user, "user.setRole", "user", input.userId, { role: input.role });
      return { success: true };
    }),

  // ---- Sellers ----
  listSellers: adminOnly.handler(async () => db.select().from(schema.sellers).orderBy(desc(schema.sellers.createdAt))),

  verifySeller: adminOnly
    .input(z.object({ sellerId: z.number(), status: z.enum(["verified", "rejected", "suspended", "pending"]), note: z.string().max(500).optional() }))
    .handler(async ({ input, context }) => {
      await db
        .update(schema.sellers)
        .set({ verificationStatus: input.status, verificationNote: input.note })
        .where(eq(schema.sellers.id, input.sellerId));
      await logAudit(context.user, "seller.verify", "seller", String(input.sellerId), { status: input.status });
      return { success: true };
    }),

  setCommission: adminOnly
    .input(z.object({ sellerId: z.number(), commissionRate: z.number().min(0).max(80) }))
    .handler(async ({ input, context }) => {
      await db.update(schema.sellers).set({ commissionRate: input.commissionRate }).where(eq(schema.sellers.id, input.sellerId));
      await logAudit(context.user, "seller.setCommission", "seller", String(input.sellerId), { rate: input.commissionRate });
      return { success: true };
    }),

  // ---- Products (moderation) ----
  moderateProduct: adminOnly
    .input(z.object({ productId: z.number(), status: z.enum(["approved", "pending", "rejected"]), note: z.string().max(500).optional() }))
    .handler(async ({ input, context }) => {
      await db
        .update(schema.products)
        .set({ moderationStatus: input.status, moderationNote: input.note })
        .where(eq(schema.products.id, input.productId));
      await logAudit(context.user, "product.moderate", "product", String(input.productId), { status: input.status });
      return { success: true };
    }),

  // ---- Orders / Transactions / Refunds ----
  listOrders: adminOnly.handler(async () => db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt))),

  setOrderStatus: adminOnly
    .input(z.object({ orderId: z.number(), status: z.enum(["pending", "pending_verification", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"]) }))
    .handler(async ({ input, context }) => {
      await db.update(schema.orders).set({ status: input.status }).where(eq(schema.orders.id, input.orderId));
      await logAudit(context.user, "order.setStatus", "order", String(input.orderId), { status: input.status });
      return { success: true };
    }),

  // ---- Manual Mobile Money verification ----
  confirmPayment: adminOnly.input(z.object({ orderId: z.number() })).handler(async ({ input, context }) => {
    const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, input.orderId));
    if (!order) throw new ORPCError("NOT_FOUND");
    if (order.status !== "pending_verification") {
      throw new ORPCError("BAD_REQUEST", { message: "Cette commande n'est pas en attente de vérification." });
    }
    await db.update(schema.orders).set({ status: "paid" }).where(eq(schema.orders.id, order.id));
    await db.update(schema.transactions).set({ status: "succeeded" }).where(eq(schema.transactions.orderId, order.id));
    await logAudit(context.user, "payment.confirm", "order", String(order.id), { orderNumber: order.orderNumber });
    await sendPaymentDecisionEmail(order.customerEmail, order.orderNumber, true).catch(() => {});
    return { success: true };
  }),

  rejectPayment: adminOnly
    .input(z.object({ orderId: z.number(), reason: z.string().max(200).optional() }))
    .handler(async ({ input, context }) => {
      const [order] = await db.select().from(schema.orders).where(eq(schema.orders.id, input.orderId));
      if (!order) throw new ORPCError("NOT_FOUND");
      if (order.status !== "pending_verification") {
        throw new ORPCError("BAD_REQUEST", { message: "Cette commande n'est pas en attente de vérification." });
      }
      // Cancel the order and put the reserved stock back, atomically.
      await db.transaction(async (tx) => {
        await tx.update(schema.orders).set({ status: "cancelled" }).where(eq(schema.orders.id, order.id));
        await tx.update(schema.transactions).set({ status: "failed" }).where(eq(schema.transactions.orderId, order.id));
        const items = JSON.parse(order.items) as Array<{ productId: number; qty: number }>;
        for (const it of items) {
          await tx
            .update(schema.products)
            .set({ stock: sql`${schema.products.stock} + ${it.qty}` })
            .where(eq(schema.products.id, it.productId));
        }
      });
      await logAudit(context.user, "payment.reject", "order", String(order.id), { orderNumber: order.orderNumber, reason: input.reason });
      await sendPaymentDecisionEmail(order.customerEmail, order.orderNumber, false, input.reason).catch(() => {});
      return { success: true };
    }),

  getPaymentAccounts: adminOnly.handler(async () => loadAccounts()),

  setPaymentAccounts: adminOnly
    .input(z.object({ accounts: z.partialRecord(z.enum(ACCOUNT_KEYS), z.string().regex(PHONE_RE, "Format attendu : +243XXXXXXXXX")) }))
    .handler(async ({ input, context }) => {
      const [existing] = await db.select().from(schema.settings).where(eq(schema.settings.key, "paymentAccounts"));
      let previous: Record<string, string> = {};
      try {
        if (existing) previous = JSON.parse(existing.value);
      } catch {
        previous = {};
      }
      const value = JSON.stringify({ ...previous, ...input.accounts });
      if (existing) {
        await db.update(schema.settings).set({ value, updatedAt: new Date() }).where(eq(schema.settings.key, "paymentAccounts"));
      } else {
        await db.insert(schema.settings).values({ key: "paymentAccounts", value });
      }
      await logAudit(context.user, "payment.accounts.update", "settings", "paymentAccounts", { keys: Object.keys(input.accounts) });
      return loadAccounts();
    }),

  listTransactions: adminOnly.handler(async () => db.select().from(schema.transactions).orderBy(desc(schema.transactions.createdAt))),

  listRefunds: adminOnly.handler(async () => db.select().from(schema.refunds).orderBy(desc(schema.refunds.createdAt))),

  decideRefund: adminOnly
    .input(z.object({ refundId: z.number(), status: z.enum(["approved", "rejected", "completed"]) }))
    .handler(async ({ input, context }) => {
      const [refund] = await db.select().from(schema.refunds).where(eq(schema.refunds.id, input.refundId));
      if (!refund) throw new ORPCError("NOT_FOUND");
      if (refund.status === "completed" || refund.status === "rejected") {
        throw new ORPCError("BAD_REQUEST", { message: "Cette demande est déjà clôturée." });
      }
      await db.update(schema.refunds).set({ status: input.status }).where(eq(schema.refunds.id, input.refundId));
      if (input.status === "completed") {
        await db.update(schema.transactions).set({ status: "refunded" }).where(eq(schema.transactions.id, refund.transactionId));
        await db.update(schema.orders).set({ status: "refunded" }).where(eq(schema.orders.id, refund.orderId));
      }
      await logAudit(context.user, "refund.decide", "refund", String(input.refundId), { status: input.status });
      return { success: true };
    }),

  // ---- Reviews / Reports (moderation) ----
  listReviews: adminOnly.handler(async () => db.select().from(schema.reviews).orderBy(desc(schema.reviews.createdAt))),

  moderateReview: adminOnly
    .input(z.object({ reviewId: z.number(), status: z.enum(["approved", "pending", "flagged"]) }))
    .handler(async ({ input, context }) => {
      await db.update(schema.reviews).set({ status: input.status }).where(eq(schema.reviews.id, input.reviewId));
      await logAudit(context.user, "review.moderate", "review", String(input.reviewId), { status: input.status });
      return { success: true };
    }),

  listReports: adminOnly.handler(async () => db.select().from(schema.reports).orderBy(desc(schema.reports.createdAt))),

  resolveReport: adminOnly
    .input(z.object({ reportId: z.number(), status: z.enum(["reviewing", "resolved", "dismissed"]) }))
    .handler(async ({ input, context }) => {
      await db.update(schema.reports).set({ status: input.status }).where(eq(schema.reports.id, input.reportId));
      await logAudit(context.user, "report.resolve", "report", String(input.reportId), { status: input.status });
      return { success: true };
    }),

  // ---- Promotions ----
  listPromotions: adminOnly.handler(async () => db.select().from(schema.promotions).orderBy(desc(schema.promotions.createdAt))),

  createPromotion: adminOnly
    .input(
      z.object({
        code: z.string().min(2).max(40),
        description: z.string().max(300).optional(),
        discountType: z.enum(["percent", "fixed"]).default("percent"),
        discountValue: z.number().min(0).max(100000),
        active: z.boolean().default(true),
      }),
    )
    .handler(async ({ input, context }) => {
      const [row] = await db
        .insert(schema.promotions)
        .values({ ...input, code: input.code.toUpperCase() })
        .returning();
      await logAudit(context.user, "promotion.create", "promotion", String(row.id));
      return row;
    }),

  deletePromotion: adminOnly.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    await db.delete(schema.promotions).where(eq(schema.promotions.id, input.id));
    await logAudit(context.user, "promotion.delete", "promotion", String(input.id));
    return { success: true };
  }),

  // ---- Banners ----
  listBanners: adminOnly.handler(async () => db.select().from(schema.banners).orderBy(schema.banners.position)),

  createBanner: adminOnly
    .input(
      z.object({
        title: z.string().min(1).max(120),
        subtitle: z.string().max(300).optional(),
        imageUrl: z.string().max(2000).optional(),
        linkUrl: z.string().max(500).optional(),
        position: z.number().default(0),
      }),
    )
    .handler(async ({ input, context }) => {
      const [row] = await db.insert(schema.banners).values(input).returning();
      await logAudit(context.user, "banner.create", "banner", String(row.id));
      return row;
    }),

  deleteBanner: adminOnly.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    await db.delete(schema.banners).where(eq(schema.banners.id, input.id));
    await logAudit(context.user, "banner.delete", "banner", String(input.id));
    return { success: true };
  }),

  // ---- Notifications (broadcast) ----
  sendNotification: adminOnly
    .input(z.object({ title: z.string().min(1).max(200), body: z.string().max(1000).optional(), userId: z.string().optional() }))
    .handler(async ({ input, context }) => {
      const [row] = await db.insert(schema.notifications).values(input).returning();
      await logAudit(context.user, "notification.send", "notification", String(row.id));
      return row;
    }),

  // ---- Audit log ----
  auditLog: adminOnly.handler(async () => {
    const rows = await db.select().from(schema.auditLogs).orderBy(desc(schema.auditLogs.createdAt));
    return rows.slice(0, 200);
  }),

  // ---- Backups ----
  backupsList: adminOnly.handler(async () => (await listBackups()).slice(0, 30)),
  backupsRun: adminOnly.handler(async ({ context }) => {
    const b = await createBackup();
    await logAudit(context.user, "backup.create", "backup", b.name, { rows: b.rows, size: b.size });
    return b;
  }),
};
