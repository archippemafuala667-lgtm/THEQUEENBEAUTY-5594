import { z } from "zod";

// Image links: only https URLs or site-relative paths (blocks javascript:/data: URLs).
export const imageUrl = z
  .string()
  .max(2000)
  .refine((v) => v === "" || /^https:\/\//i.test(v) || /^\/[^/]/.test(v), "Lien d'image invalide (https uniquement).");
