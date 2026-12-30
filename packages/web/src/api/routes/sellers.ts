import { z } from "zod";
import { imageUrl } from "../lib/validators";
import { eq, desc } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { authed, sellerOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { logAudit } from "../services/audit";

function slugify(input: string) {
  return (
    input
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "boutique"
  );
}

function publicSeller(s: typeof schema.sellers.$inferSelect) {
  return {
    id: s.id,
    slug: s.slug,
    shopName: s.shopName,
    logoUrl: s.logoUrl,
    description: s.description,
    phone: s.phone,
    email: s.email,
    zone: s.zone,
    categories: s.categories,
    verificationStatus: s.verificationStatus,
    createdAt: s.createdAt,
  };
}

async function computeRevenue(sellerId: number) {
  const allOrders = await db.select().from(schema.orders);
  let revenue = 0;
  let commission = 0;
  let ordersCount = 0;
  for (const order of allOrders) {
    // Only verified payments count as revenue (manual Mobile Money orders wait for admin confirmation).
    if (!["paid", "processing", "shipped", "delivered"].includes(order.status)) continue;
    try {
      const items = JSON.parse(order.items) as Array<{
        sellerId?: number;
        price: number;
        qty: number;
        commissionRate?: number;
      }>;
      const mine = items.filter((i) => i.sellerId === sellerId);
      if (mine.length === 0) continue;
      ordersCount++;
      for (const item of mine) {
        const lineTotal = item.price * item.qty;
        revenue += lineTotal;
        commission += lineTotal * ((item.commissionRate ?? 10) / 100);
      }
    } catch {
      // ignore malformed snapshot
    }
  }
  return { revenue, commission, payout: revenue - commission, ordersCount };
}

export const sellers = {
  // Public storefront listing
  list: base.handler(async () => {
    const rows = await db.select().from(schema.sellers).where(eq(schema.sellers.verificationStatus, "verified"));
    return rows.map(publicSeller);
  }),

  // Public shop page: verified shops only, and never payout / commission / internal fields.
  bySlug: base.input(z.object({ slug: z.string().max(120) })).handler(async ({ input }) => {
    const [row] = await db.select().from(schema.sellers).where(eq(schema.sellers.slug, input.slug));
    if (!row || row.verificationStatus !== "verified") return null;
    return publicSeller(row);
  }),

  // Become a seller — creates a pending seller profile, promotes the user's role.
  apply: authed
    .input(
      z.object({
        shopName: z.string().min(2).max(120),
        description: z.string().max(2000).optional(),
        phone: z.string().max(40).optional(),
        email: z.string().email().optional(),
        zone: z.string().max(200).optional(),
        categories: z.string().max(300).optional(),
        logoUrl: imageUrl.optional(),
        payoutMethod: z.string().max(40).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const userId = (context.user as { id: string }).id;
      const [existing] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
      if (existing) return existing;

      let slug = slugify(input.shopName);
      const [clash] = await db.select().from(schema.sellers).where(eq(schema.sellers.slug, slug));
      if (clash) slug = `${slug}-${Math.floor(Math.random() * 9000 + 1000)}`;

      const [row] = await db
        .insert(schema.sellers)
        .values({ userId, slug, verificationStatus: "pending", ...input })
        .returning();

      await db.update(schema.user).set({ role: "seller" }).where(eq(schema.user.id, userId));
      await logAudit(context.user, "seller.apply", "seller", String(row.id));
      return row;
    }),

  me: authed.handler(async ({ context }) => {
    const userId = (context.user as { id: string }).id;
    const [row] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
    return row ?? null;
  }),

  updateProfile: sellerOnly
    .input(
      z.object({
        shopName: z.string().min(2).max(120).optional(),
        description: z.string().max(2000).optional(),
        phone: z.string().max(40).optional(),
        email: z.string().email().optional(),
        zone: z.string().max(200).optional(),
        categories: z.string().max(300).optional(),
        logoUrl: imageUrl.optional(),
        payoutMethod: z.string().max(40).optional(),
        payoutDetails: z.string().max(2000).optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const userId = (context.user as { id: string }).id;
      const [seller] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
      if (!seller) throw new ORPCError("NOT_FOUND");
      const [row] = await db.update(schema.sellers).set(input).where(eq(schema.sellers.id, seller.id)).returning();
      return row;
    }),

  myProducts: sellerOnly.handler(async ({ context }) => {
    const userId = (context.user as { id: string }).id;
    const [seller] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
    if (!seller) return [];
    return db.select().from(schema.products).where(eq(schema.products.sellerId, seller.id)).orderBy(desc(schema.products.createdAt));
  }),

  createProduct: sellerOnly
    .input(
      z.object({
        category: z.string(),
        subCategory: z.string().optional(),
        name: z.string().min(1).max(200),
        brand: z.string().max(120).optional(),
        price: z.number().min(0).max(1_000_000),
        currency: z.string().max(8).optional(),
        packaging: z.string().max(200).optional(),
        shortDescription: z.string().max(500).optional(),
        longDescription: z.string().max(5000).optional(),
        tags: z.string().max(500).optional(),
        imageUrl1: imageUrl.optional(),
        imageUrl2: imageUrl.optional(),
        imageUrl3: imageUrl.optional(),
        sizes: z.string().max(300).optional(),
        colors: z.string().max(300).optional(),
        stock: z.number().min(0).max(1_000_000).optional(),
        variants: z
          .array(z.object({ name: z.string(), options: z.array(z.object({ label: z.string(), priceDelta: z.number().default(0), stock: z.number().default(0) })) }))
          .optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const userId = (context.user as { id: string }).id;
      const [seller] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
      if (!seller) throw new ORPCError("FORBIDDEN", { message: "Créez d'abord votre profil vendeur." });
      if (seller.verificationStatus === "rejected" || seller.verificationStatus === "suspended") {
        throw new ORPCError("FORBIDDEN", { message: "Votre boutique n'est pas autorisée à publier des produits." });
      }
      const { variants, ...rest } = input;
      const [row] = await db
        .insert(schema.products)
        .values({
          ...rest,
          sellerId: seller.id,
          moderationStatus: seller.verificationStatus === "verified" ? "approved" : "pending",
          variants: variants ? JSON.stringify(variants) : undefined,
        })
        .returning();
      return row;
    }),

  deleteProduct: sellerOnly.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const userId = (context.user as { id: string }).id;
    const [seller] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
    const [product] = await db.select().from(schema.products).where(eq(schema.products.id, input.id));
    if (!seller || !product || product.sellerId !== seller.id) throw new ORPCError("FORBIDDEN");
    await db.delete(schema.products).where(eq(schema.products.id, input.id));
    return { success: true };
  }),

  myOrders: sellerOnly.handler(async ({ context }) => {
    const userId = (context.user as { id: string }).id;
    const [seller] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
    if (!seller) return [];
    const allOrders = await db.select().from(schema.orders).orderBy(desc(schema.orders.createdAt));
    return allOrders
      .map((order) => {
        try {
          const items = (JSON.parse(order.items) as Array<{ sellerId?: number }>).filter(
            (i) => i.sellerId === seller.id,
          );
          if (items.length === 0) return null;
          // Sellers only see orders whose Mobile Money payment was confirmed, and never the
          // customer's payment reference or the other shops' collection numbers.
          if (!["paid", "processing", "shipped", "delivered"].includes(order.status)) return null;
          const { paymentProof: _paymentProof, ...safe } = order;
          return { ...safe, items };
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  }),

  revenue: sellerOnly.handler(async ({ context }) => {
    const userId = (context.user as { id: string }).id;
    const [seller] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, userId));
    if (!seller) return { revenue: 0, commission: 0, payout: 0, ordersCount: 0 };
    return computeRevenue(seller.id);
  }),
};
