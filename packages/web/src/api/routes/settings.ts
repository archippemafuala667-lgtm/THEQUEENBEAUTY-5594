import { z } from "zod";
import { eq } from "drizzle-orm";
import { base } from "../__core/app";
import { adminOnly } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";

async function getSetting<T>(key: string, fallback: T): Promise<T> {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, key));
  if (!row) return fallback;
  try {
    return JSON.parse(row.value) as T;
  } catch {
    return fallback;
  }
}

async function setSetting(key: string, value: unknown) {
  const json = JSON.stringify(value);
  const [existing] = await db.select().from(schema.settings).where(eq(schema.settings.key, key));
  if (existing) {
    await db.update(schema.settings).set({ value: json, updatedAt: new Date() }).where(eq(schema.settings.key, key));
  } else {
    await db.insert(schema.settings).values({ key, value: json });
  }
  return value;
}

export const settings = {
  // "auto" | "normal" | "valentine" | "halloween" | "noel" | "nouvelan"
  getSeasonOverride: base.handler(async () => getSetting<string>("seasonOverride", "auto")),

  setSeasonOverride: adminOnly
    .input(z.object({ season: z.enum(["auto", "normal", "valentine", "halloween", "noel", "nouvelan"]) }))
    .handler(async ({ input }) => {
      await setSetting("seasonOverride", input.season);
      return { season: input.season };
    }),

  getShippingFee: base.handler(async () => getSetting<number>("shippingFee", 5)),

  setShippingFee: adminOnly
    .input(z.object({ fee: z.number().min(0).max(1000) }))
    .handler(async ({ input }) => {
      await setSetting("shippingFee", input.fee);
      return { fee: input.fee };
    }),

  // Global "reduced motion" toggle — animations everywhere degrade to instant/fade-only.
  getReduceMotion: base.handler(async () => getSetting<boolean>("reduceMotion", false)),

  setReduceMotion: adminOnly
    .input(z.object({ enabled: z.boolean() }))
    .handler(async ({ input }) => {
      await setSetting("reduceMotion", input.enabled);
      return { enabled: input.enabled };
    }),

  getSocials: base.handler(async () =>
    getSetting("socials", {
      instagram: "https://instagram.com/thequeen.boutique",
      facebook: "https://facebook.com/thequeen.boutique",
      tiktok: "https://tiktok.com/@thequeen.boutique",
      whatsapp: "https://wa.me/243851696191",
      youtube: "",
    }),
  ),

  setSocials: adminOnly
    .input(
      z.object({
        instagram: z.string().optional(),
        facebook: z.string().optional(),
        tiktok: z.string().optional(),
        whatsapp: z.string().optional(),
        youtube: z.string().optional(),
      }),
    )
    .handler(async ({ input }) => {
      const current = await getSetting("socials", {});
      const merged = { ...current, ...input };
      await setSetting("socials", merged);
      return merged;
    }),
};
