import { client } from "./api";

/** Uploads a single image file to Tigris via a presigned PUT URL. Returns the public URL. */
export async function uploadImage(file: File): Promise<string> {
  const { url, publicUrl } = await client.upload.presign({
    filename: file.name,
    contentType: file.type,
    declaredSize: file.size,
  });
  const res = await fetch(url, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
  if (!res.ok) throw new Error("Échec de l'envoi du fichier.");
  return publicUrl;
}
