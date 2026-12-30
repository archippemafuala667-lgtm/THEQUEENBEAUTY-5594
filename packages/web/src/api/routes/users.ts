import { z } from "zod";
import { eq, and, desc } from "drizzle-orm";
import { authed, withUser } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";

export const users = {
  me: withUser.handler(({ context }) => context.user),

  updateProfile: authed
    .input(
      z.object({
        name: z.string().min(1).max(120).optional(),
        phone: z.string().max(40).optional(),
        birthday: z.string().max(20).optional(),
        marketingOptIn: z.boolean().optional(),
      }),
    )
    .handler(async ({ input, context }) => {
      const userId = (context.user as { id: string }).id;
      const [row] = await db.update(schema.user).set(input).where(eq(schema.user.id, userId)).returning();
      return row;
    }),

  favorites: authed.handler(async ({ context }) => {
    const userId = (context.user as { id: string }).id;
    const favs = await db.select().from(schema.favorites).where(eq(schema.favorites.userId, userId));
    const productIds = favs.map((f) => f.productId);
    if (productIds.length === 0) return [];
    const all = await db.select().from(schema.products);
    return all.filter((p) => productIds.includes(p.id));
  }),

  toggleFavorite: authed.input(z.object({ productId: z.number() })).handler(async ({ input, context }) => {
    const userId = (context.user as { id: string }).id;
    const [existing] = await db
      .select()
      .from(schema.favorites)
      .where(and(eq(schema.favorites.userId, userId), eq(schema.favorites.productId, input.productId)));
    if (existing) {
      await db.delete(schema.favorites).where(eq(schema.favorites.id, existing.id));
      return { favorited: false };
    }
    await db.insert(schema.favorites).values({ userId, productId: input.productId });
    return { favorited: true };
  }),

  myFavoriteIds: withUser.handler(async ({ context }) => {
    if (!context.user) return [];
    const userId = (context.user as { id: string }).id;
    const favs = await db.select().from(schema.favorites).where(eq(schema.favorites.userId, userId));
    return favs.map((f) => f.productId);
  }),

  myOrders: authed.handler(async ({ context }) => {
    const userId = (context.user as { id: string }).id;
    return db.select().from(schema.orders).where(eq(schema.orders.userId, userId)).orderBy(desc(schema.orders.createdAt));
  }),

  notifications: authed.handler(async ({ context }) => {
    const userId = (context.user as { id: string }).id;
    const rows = await db.select().from(schema.notifications).orderBy(desc(schema.notifications.createdAt));
    return rows.filter((n) => n.userId === userId || n.userId === null).slice(0, 50);
  }),

  markNotificationRead: authed.input(z.object({ id: z.number() })).handler(async ({ input }) => {
    await db.update(schema.notifications).set({ read: true }).where(eq(schema.notifications.id, input.id));
    return { success: true };
  }),
};
