import { z } from "zod";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ORPCError } from "@orpc/server";
import { authed } from "../middleware/auth";
import { s3 } from "../lib/s3";

// Allowed file types/sizes for seller/admin uploads (logos, product photos, banners).
// This is the "contrôle des fichiers importés" the brief asks for: only images, capped size,
// sanitized filenames, and a fresh random key so nothing overwrites another user's file.
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);
const MAX_DECLARED_SIZE = 8 * 1024 * 1024; // 8MB — also signed into the URL (Content-Length), so the storage rejects any other size

function sanitizeFilename(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-80);
}

export const upload = {
  presign: authed
    .input(
      z.object({
        filename: z.string().min(1).max(200),
        contentType: z.string(),
        declaredSize: z.number().int().min(1).max(MAX_DECLARED_SIZE),
      }),
    )
    .handler(async ({ input, context }) => {
      if (!ALLOWED_TYPES.has(input.contentType)) {
        throw new ORPCError("BAD_REQUEST", { message: "Type de fichier non autorisé (images uniquement)." });
      }
      const userId = (context.user as { id: string }).id;
      const key = `uploads/${userId}/${Date.now()}-${sanitizeFilename(input.filename)}`;

      const url = await getSignedUrl(
        s3,
        new PutObjectCommand({
          Bucket: process.env.S3_BUCKET,
          Key: key,
          ContentType: input.contentType,
          ContentLength: input.declaredSize,
        }),
        // Sign content-type + content-length: the PUT only succeeds with exactly the declared type and size.
        { expiresIn: 300, signableHeaders: new Set(["content-type", "content-length"]) },
      );

      // Tigris buckets serve objects back over the same endpoint/bucket path once uploaded.
      const publicUrl = `${process.env.S3_ENDPOINT}/${process.env.S3_BUCKET}/${key}`;

      return { url, key, publicUrl };
    }),
};
