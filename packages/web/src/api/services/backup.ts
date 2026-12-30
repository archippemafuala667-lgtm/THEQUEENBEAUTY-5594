import { createClient, type Client, type InValue } from "@libsql/client";
import { DeleteObjectsCommand, GetObjectCommand, ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3";
import { s3 } from "../lib/s3";

/**
 * Encrypted database backups stored in the file bucket under backups/.
 *
 * - every table of the database is exported (users, sessions, 2FA secrets, orders, payment proofs…),
 *   so the file is gzip-compressed and encrypted with AES-256-GCM before it leaves the server;
 * - the key is derived from BACKUP_ENCRYPTION_KEY (or, by default, BETTER_AUTH_SECRET) — keep a copy of
 *   that secret somewhere safe: without it a backup cannot be read;
 * - a scheduler makes one backup per 24 h (checked hourly + shortly after boot, so restarts never skip a day)
 *   and keeps the most recent BACKUP_KEEP (default 30) files.
 */
const PREFIX = "backups/";
const MAGIC = new TextEncoder().encode("TQB1");
const DAY_MS = 24 * 3_600_000;

const env = () => process.env as Record<string, string | undefined>;
const bucket = () => env().S3_BUCKET;
const keepCount = () => Math.max(7, Number(env().BACKUP_KEEP) || 30);

export type BackupInfo = { key: string; name: string; size: number; createdAt: string };
type Dump = { version: 1; createdAt: string; tables: Record<string, Record<string, unknown>[]> };

export function dbClient(): Client {
  return createClient({ url: env().DATABASE_URL!, authToken: env().DATABASE_AUTH_TOKEN });
}

async function pipe(data: Uint8Array, stream: CompressionStream | DecompressionStream): Promise<Uint8Array> {
  const w = stream.writable.getWriter();
  void w.write(data as BufferSource).then(() => w.close());
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
const gzip = (d: Uint8Array) => pipe(d, new CompressionStream("gzip"));
const gunzip = (d: Uint8Array) => pipe(d, new DecompressionStream("gzip"));

const toB64 = (b: ArrayBuffer) => {
  let s = "";
  for (const x of new Uint8Array(b)) s += String.fromCharCode(x);
  return btoa(s);
};
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function cryptoKey(): Promise<CryptoKey> {
  const secret = env().BACKUP_ENCRYPTION_KEY || env().BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BACKUP_ENCRYPTION_KEY ou BETTER_AUTH_SECRET manquant.");
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), "HKDF", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "HKDF", hash: "SHA-256", salt: new TextEncoder().encode("thequeen-backup-v1"), info: new Uint8Array() },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encrypt(plain: Uint8Array): Promise<Uint8Array> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await cryptoKey(), plain as BufferSource));
  const out = new Uint8Array(MAGIC.length + iv.length + body.length);
  out.set(MAGIC, 0);
  out.set(iv, MAGIC.length);
  out.set(body, MAGIC.length + iv.length);
  return out;
}

async function decrypt(data: Uint8Array): Promise<Uint8Array> {
  if (new TextDecoder().decode(data.slice(0, MAGIC.length)) !== "TQB1") throw new Error("Fichier de sauvegarde invalide.");
  const iv = data.slice(MAGIC.length, MAGIC.length + 12);
  const body = data.slice(MAGIC.length + 12);
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: "AES-GCM", iv }, await cryptoKey(), body as BufferSource));
  } catch {
    throw new Error("Déchiffrement impossible : mauvaise clé (BACKUP_ENCRYPTION_KEY / BETTER_AUTH_SECRET) ou fichier corrompu.");
  }
}

/** Reads every table of the database. */
export async function dumpDatabase(client = dbClient()): Promise<Dump> {
  const names = await client.execute(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_%' ESCAPE '\\' ORDER BY name",
  );
  const tables: Dump["tables"] = {};
  for (const r of names.rows) {
    const name = String(r.name);
    const res = await client.execute(`SELECT * FROM "${name.replaceAll('"', '""')}"`);
    tables[name] = res.rows.map((row) => {
      const o: Record<string, unknown> = {};
      res.columns.forEach((c, i) => {
        const v = row[i];
        o[c] = typeof v === "bigint" ? Number(v) : v instanceof ArrayBuffer ? { $blob: toB64(v) } : v;
      });
      return o;
    });
  }
  return { version: 1, createdAt: new Date().toISOString(), tables };
}

export async function createBackup(): Promise<BackupInfo & { tables: number; rows: number }> {
  const dump = await dumpDatabase();
  const packed = await encrypt(await gzip(new TextEncoder().encode(JSON.stringify(dump))));
  const stamp = dump.createdAt.replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z").replace("T", "-");
  const key = `${PREFIX}tq-${stamp}.bak`;
  await s3.send(
    new PutObjectCommand({ Bucket: bucket(), Key: key, Body: packed, ContentType: "application/octet-stream", ContentLength: packed.length }),
  );
  await pruneBackups();
  const rows = Object.values(dump.tables).reduce((n, t) => n + t.length, 0);
  return { key, name: key.slice(PREFIX.length), size: packed.length, createdAt: dump.createdAt, tables: Object.keys(dump.tables).length, rows };
}

export async function listBackups(): Promise<BackupInfo[]> {
  const out: BackupInfo[] = [];
  let token: string | undefined;
  do {
    const res = await s3.send(new ListObjectsV2Command({ Bucket: bucket(), Prefix: PREFIX, ContinuationToken: token }));
    for (const o of res.Contents ?? []) {
      if (!o.Key?.endsWith(".bak")) continue;
      out.push({ key: o.Key, name: o.Key.slice(PREFIX.length), size: o.Size ?? 0, createdAt: (o.LastModified ?? new Date(0)).toISOString() });
    }
    token = res.NextContinuationToken;
  } while (token);
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

async function pruneBackups() {
  const old = (await listBackups()).slice(keepCount());
  if (old.length === 0) return;
  await s3.send(new DeleteObjectsCommand({ Bucket: bucket(), Delete: { Objects: old.map((b) => ({ Key: b.key })) } }));
}

/** Downloads, decrypts and parses one backup file. */
export async function readBackup(key: string): Promise<Dump> {
  if (!key.startsWith(PREFIX)) throw new Error("Clé de sauvegarde invalide.");
  const res = await s3.send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  const data = new Uint8Array(await res.Body!.transformToByteArray());
  return JSON.parse(new TextDecoder().decode(await gunzip(await decrypt(data)))) as Dump;
}

/**
 * Replaces the content of the database with a backup, atomically (all or nothing).
 * Tables absent from the backup are left untouched. Used by scripts/restore-backup.ts only.
 */
export async function restoreDump(dump: Dump, client = dbClient()) {
  const stmts: { sql: string; args?: InValue[] }[] = [{ sql: "PRAGMA defer_foreign_keys = ON" }];
  const q = (s: string) => `"${s.replaceAll('"', '""')}"`;
  for (const [table, rows] of Object.entries(dump.tables)) {
    stmts.push({ sql: `DELETE FROM ${q(table)}` });
    for (const row of rows) {
      const cols = Object.keys(row);
      if (cols.length === 0) continue;
      const args = cols.map((c) => {
        const v = row[c] as unknown;
        return v && typeof v === "object" && "$blob" in v ? fromB64((v as { $blob: string }).$blob) : (v as InValue);
      });
      stmts.push({ sql: `INSERT INTO ${q(table)} (${cols.map(q).join(",")}) VALUES (${cols.map(() => "?").join(",")})`, args });
    }
  }
  await client.batch(stmts, "write");
}

/** Starts the daily backup loop (once per process). */
export function startBackupScheduler() {
  const g = globalThis as { __tqBackupTimer?: boolean };
  if (g.__tqBackupTimer) return;
  g.__tqBackupTimer = true;

  const tick = async () => {
    try {
      const last = (await listBackups())[0];
      if (!last || Date.now() - new Date(last.createdAt).getTime() >= DAY_MS) {
        const b = await createBackup();
        console.log(`[backup] ${b.name} — ${b.tables} tables, ${b.rows} lignes, ${Math.round(b.size / 1024)} Ko`);
      }
    } catch (e) {
      console.error("[backup] échec de la sauvegarde automatique:", e instanceof Error ? e.message : e);
    }
  };
  (setTimeout(tick, 60_000) as unknown as { unref?: () => void }).unref?.();
  (setInterval(tick, 3_600_000) as unknown as { unref?: () => void }).unref?.();
}
