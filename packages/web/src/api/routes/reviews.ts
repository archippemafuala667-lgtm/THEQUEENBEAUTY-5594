import { z } from "zod";
import { eq, desc, and, inArray } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { authed } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";

export const reviews = {
  byProduct: base.input(z.object({ productId: z.number() })).handler(async ({ input }) => {
    const rows = await db
      .select()
      .from(schema.reviews)
      .where(and(eq(schema.reviews.productId, input.productId), eq(schema.reviews.status, "approved")))
      .orderBy(desc(schema.reviews.createdAt));
    return rows;
  }),

  create: authed
    .input(z.object({ productId: z.number(), rating: z.number().int().min(1).max(5), comment: z.string().max(1000).optional() }))
    .handler(async ({ input, context }) => {
      const user = context.user as { id: string; name: string };
      // Only customers whose order for this product was paid can review it (no fake / drive-by reviews).
      const paidOrders = await db
        .select({ items: schema.orders.items })
        .from(schema.orders)
        .where(
          and(
            eq(schema.orders.userId, user.id),
            inArray(schema.orders.status, ["paid", "processing", "shipped", "delivered"]),
          ),
        );
      const hasBought = paidOrders.some((o) => {
        try {
          return (JSON.parse(o.items) as { productId?: number }[]).some((i) => i.productId === input.productId);
        } catch {
          return false;
        }
      });
      if (!hasBought) {
        throw new ORPCError("FORBIDDEN", { message: "Seuls les clients ayant acheté ce produit peuvent laisser un avis." });
      }
      const [existing] = await db
        .select()
        .from(schema.reviews)
        .where(and(eq(schema.reviews.productId, input.productId), eq(schema.reviews.userId, user.id)));
      if (existing) throw new ORPCError("BAD_REQUEST", { message: "Vous avez déjà laissé un avis pour ce produit." });
      const [row] = await db
        .insert(schema.reviews)
        .values({ productId: input.productId, userId: user.id, userName: user.name, rating: input.rating, comment: input.comment })
        .returning();
      return row;
    }),
};
