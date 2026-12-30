import { z } from "zod";
import { eq, desc, and } from "drizzle-orm";
import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { authed, adminOnly, withUser } from "../middleware/auth";
import { db } from "../database";
import * as schema from "../database/schema";
import { logAudit } from "../services/audit";
import { imageUrl } from "../lib/validators";

const variantSchema = z.object({
  name: z.string(),
  options: z.array(z.object({ label: z.string(), priceDelta: z.number().default(0), stock: z.number().default(0) })),
});

const safeImage = (v: string | undefined) => (v && (/^https:\/\//i.test(v) || /^\/[^/]/.test(v)) ? v : undefined);

// Public storefront visibility: only active, moderator-approved products.
const isPublic = (p: { active: boolean | null; moderationStatus: string }) =>
  p.active !== false && p.moderationStatus === "approved";

const productInput = z.object({
  externalId: z.string().optional(),
  category: z.string(),
  subCategory: z.string().optional(),
  name: z.string().min(1).max(200),
  brand: z.string().max(120).optional(),
  price: z.number().min(0).max(1_000_000),
  currency: z.string().max(8).optional(),
  priceLabel: z.string().max(60).optional(),
  packaging: z.string().max(200).optional(),
  shortDescription: z.string().max(500).optional(),
  longDescription: z.string().max(5000).optional(),
  tags: z.string().max(500).optional(),
  imageUrl1: imageUrl.optional(),
  imageUrl2: imageUrl.optional(),
  imageUrl3: imageUrl.optional(),
  sizes: z.string().max(300).optional(),
  colors: z.string().max(300).optional(),
  variants: z.array(variantSchema).optional(),
  stock: z.number().min(0).max(1_000_000).optional(),
  contact: z.string().max(200).optional(),
  featured: z.boolean().optional(),
  isNew: z.boolean().optional(),
});

// Very small, dependency-free CSV parser (handles quoted fields with commas)
function parseCsv(text: string): Record<string, string>[] {
  const lines = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").filter((l) => l.trim().length > 0);
  if (lines.length === 0) return [];
  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (inQuotes) {
        if (c === '"') {
          if (line[i + 1] === '"') {
            cur += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          cur += c;
        }
      } else {
        if (c === '"') inQuotes = true;
        else if (c === ",") {
          out.push(cur);
          cur = "";
        } else cur += c;
      }
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };
  const headers = parseLine(lines[0]).map((h) => h.trim());
  return lines.slice(1).map((line) => {
    const values = parseLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => {
      row[h] = values[i] ?? "";
    });
    return row;
  });
}

export const products = {
  list: withUser
    .input(
      z
        .object({
          category: z.string().optional(),
          search: z.string().optional(),
          tag: z.string().optional(),
          minPrice: z.number().optional(),
          maxPrice: z.number().optional(),
          sellerId: z.number().optional(),
          sort: z.enum(["price_asc", "price_desc", "newest"]).optional(),
          includeInactive: z.boolean().optional(), // internal use (admin/seller dashboards)
        })
        .optional(),
    )
    .handler(async ({ input, context }) => {
      const rows = await db.select().from(schema.products).orderBy(desc(schema.products.createdAt));
      // includeInactive only honoured for admins (sellers use sellers.myProducts).
      const isAdmin = (context.user as { role?: string } | null)?.role === "admin";
      let filtered = rows.filter((p) => (input?.includeInactive && isAdmin) || isPublic(p));
      if (input?.category) filtered = filtered.filter((p) => p.category === input.category);
      if (input?.sellerId !== undefined) filtered = filtered.filter((p) => p.sellerId === input.sellerId);
      if (input?.search) {
        // Accent- and case-insensitive ("gateau" finds "Gâteau").
        const norm = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
        const s = norm(input.search.slice(0, 100));
        filtered = filtered.filter((p) =>
          [p.name, p.shortDescription, p.tags, p.brand, p.subCategory].some((f) => norm(f ?? "").includes(s)),
        );
      }
      if (input?.tag) {
        filtered = filtered.filter((p) => (p.tags ?? "").toLowerCase().includes(input.tag!.toLowerCase()));
      }
      if (input?.minPrice !== undefined) filtered = filtered.filter((p) => p.price >= input.minPrice!);
      if (input?.maxPrice !== undefined) filtered = filtered.filter((p) => p.price <= input.maxPrice!);
      if (input?.sort === "price_asc") filtered = [...filtered].sort((a, b) => a.price - b.price);
      if (input?.sort === "price_desc") filtered = [...filtered].sort((a, b) => b.price - a.price);
      return filtered;
    }),

  get: withUser.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    const [row] = await db.select().from(schema.products).where(eq(schema.products.id, input.id));
    if (!row) return null;
    if (isPublic(row)) return row;
    // Hidden products are only visible to admins and to their own seller.
    const u = context.user as { id: string; role?: string } | null;
    if (u?.role === "admin") return row;
    if (u && row.sellerId) {
      const [seller] = await db.select().from(schema.sellers).where(eq(schema.sellers.userId, u.id));
      if (seller?.id === row.sellerId) return row;
    }
    return null;
  }),

  related: base.input(z.object({ id: z.number(), category: z.string() })).handler(async ({ input }) => {
    const rows = await db.select().from(schema.products).where(and(eq(schema.products.category, input.category)));
    return rows.filter((p) => p.id !== input.id && isPublic(p)).slice(0, 4);
  }),

  featured: base.handler(async () => {
    const rows = await db.select().from(schema.products).where(eq(schema.products.featured, true));
    return rows.filter(isPublic).slice(0, 8);
  }),

  newArrivals: base.handler(async () => {
    const rows = await db.select().from(schema.products).orderBy(desc(schema.products.createdAt));
    return rows.filter(isPublic).slice(0, 12);
  }),

  // House catalogue create (admin) — sellers use sellers.createProduct instead.
  create: adminOnly.input(productInput).handler(async ({ input, context }) => {
    const [row] = await db
      .insert(schema.products)
      .values({ ...input, variants: input.variants ? JSON.stringify(input.variants) : undefined })
      .returning();
    await logAudit(context.user, "product.create", "product", String(row.id));
    return row;
  }),

  // Sellers may edit only their own products; admins edit any.
  update: authed.input(productInput.partial().extend({ id: z.number() })).handler(async ({ input, context }) => {
    const [existing] = await db.select().from(schema.products).where(eq(schema.products.id, input.id));
    if (!existing) throw new ORPCError("NOT_FOUND");
    const role = (context.user as { role?: string }).role;
    if (role !== "admin") {
      const [seller] = await db
        .select()
        .from(schema.sellers)
        .where(eq(schema.sellers.userId, (context.user as { id: string }).id));
      if (!seller || existing.sellerId !== seller.id) throw new ORPCError("FORBIDDEN");
    }
    const { id, variants, ...rest } = input;
    // Only admins may promote products (featured / new) — sellers cannot self-promote.
    if (role !== "admin") {
      delete rest.featured;
      delete rest.isNew;
    }
    const [row] = await db
      .update(schema.products)
      .set({ ...rest, variants: variants ? JSON.stringify(variants) : undefined, updatedAt: new Date() })
      .where(eq(schema.products.id, id))
      .returning();
    await logAudit(context.user, "product.update", "product", String(id));
    return row;
  }),

  delete: adminOnly.input(z.object({ id: z.number() })).handler(async ({ input, context }) => {
    await db.delete(schema.products).where(eq(schema.products.id, input.id));
    await logAudit(context.user, "product.delete", "product", String(input.id));
    return { success: true };
  }),

  deleteAll: adminOnly.handler(async ({ context }) => {
    await db.delete(schema.products);
    await logAudit(context.user, "product.deleteAll", "product", "*");
    return { success: true };
  }),

  // CSV import for the house catalogue — admin only, with basic file-content guards.
  importCsv: adminOnly
    .input(z.object({ csvText: z.string().max(2_000_000), mode: z.enum(["append", "replace"]).default("append") }))
    .handler(async ({ input, context }) => {
      if (input.csvText.length === 0) return { imported: 0, errors: ["Fichier CSV vide."] };
      const rows = parseCsv(input.csvText);
      if (rows.length === 0) return { imported: 0, errors: ["Fichier CSV vide ou invalide."] };
      if (rows.length > 5000) return { imported: 0, errors: ["Fichier trop volumineux (max 5000 lignes)."] };

      if (input.mode === "replace") {
        await db.delete(schema.products);
      }

      const errors: string[] = [];
      let imported = 0;
      const categoryMap: Record<string, string> = {
        parfums: "parfums",
        parfum: "parfums",
        "parfumerie & cosmétiques": "parfums",
        vetements: "vetements",
        vêtements: "vetements",
        "mode & habillement": "vetements",
        maquillage: "maquillage",
        cosmetiques: "maquillage",
        bijoux: "bijoux",
        "boucles d'oreilles": "bijoux",
        accessoires: "bijoux",
        cadeaux: "cadeaux",
        patisserie: "patisserie",
        pâtisserie: "patisserie",
        "gastronomie & pâtisserie": "patisserie",
        snacks: "patisserie",
      };
      const sanitize = (s: string) => s.replace(/<script[\s\S]*?<\/script>/gi, "").slice(0, 5000);

      for (const row of rows) {
        try {
          const get = (...keys: string[]) => {
            for (const k of keys) {
              const found = Object.keys(row).find((rk) => rk.toLowerCase().trim() === k.toLowerCase());
              if (found && row[found]) return sanitize(row[found]);
            }
            return "";
          };
          const rawCategory = get("categorie", "category", "catégorie").toLowerCase().trim();
          const category = categoryMap[rawCategory] ?? rawCategory ?? "parfums";
          const name = get("nom", "nom_produit", "name", "titre");
          if (!name) {
            errors.push(`Ligne ignorée (pas de nom): ${JSON.stringify(row).slice(0, 200)}`);
            continue;
          }
          const priceRaw = get("prix", "prix_numerique", "price");
          const price = parseFloat(priceRaw.replace(/[^\d.,]/g, "").replace(",", ".")) || 0;

          await db.insert(schema.products).values({
            externalId: get("id_produit", "id"),
            category,
            subCategory: get("sous_categorie", "sous_catégorie", "sub_category"),
            name,
            brand: get("marque", "brand"),
            price,
            currency: get("devise", "currency") || "USD",
            priceLabel: get("prix", "price_label") || undefined,
            packaging: get("unite_conditionnement", "packaging"),
            shortDescription: get("description_courte", "short_description", "description_visuelle_detaillee"),
            longDescription: get("description_longue", "long_description", "description_pour_v0_vercel"),
            tags: get("tags"),
            imageUrl1: safeImage(get("lien_image_1", "image_url_1", "image_nom")),
            imageUrl2: safeImage(get("lien_image_2", "image_url_2")),
            imageUrl3: safeImage(get("lien_image_3", "image_url_3")),
            sizes: get("tailles", "sizes"),
            colors: get("couleurs", "colors"),
            stock: parseInt(get("stock")) || 0,
            contact: get("contact_commande", "contact"),
          });
          imported++;
        } catch (e) {
          errors.push(`Erreur ligne: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      await logAudit(context.user, "product.importCsv", "product", "*", { imported, mode: input.mode });
      return { imported, errors };
    }),
};

