import { db } from "../database";
import * as schema from "../database/schema";

type AuditUser = { id?: string; email?: string } | null | undefined;

/**
 * Records a sensitive action to the audit_logs table.
 * `meta` must never contain secrets, tokens, passwords, or card data — only
 * business-relevant context (e.g. { imported: 12 }).
 */
export async function logAudit(
  user: AuditUser,
  action: string,
  targetType?: string,
  targetId?: string,
  meta?: Record<string, unknown>,
) {
  try {
    await db.insert(schema.auditLogs).values({
      actorUserId: user?.id ?? null,
      actorEmail: user?.email ?? null,
      action,
      targetType,
      targetId,
      meta: meta ? JSON.stringify(meta) : null,
    });
  } catch (e) {
    console.error("[audit] failed to record:", e);
  }
}
