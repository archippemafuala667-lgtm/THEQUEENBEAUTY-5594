import { ORPCError } from "@orpc/server";
import { base } from "../__core/app";
import { auth } from "../auth";

type SessionUser = { id?: string; email?: string; role?: string; twoFactorEnabled?: boolean | null; accountStatus?: string } & Record<string, unknown>;

/**
 * An admin who has not enabled two-factor authentication is treated as a plain customer everywhere
 * (orders, products, seller tools) — the admin role only becomes effective once 2FA is on.
 * `admin2faMissing` lets adminOnly answer with a clear "2FA_REQUIRED" instead of a generic refusal.
 */
function applyAdmin2fa<T extends SessionUser>(user: T): { user: T; admin2faMissing: boolean } {
  if (user.role === "admin" && !user.twoFactorEnabled) {
    return { user: { ...user, role: "user" }, admin2faMissing: true };
  }
  return { user, admin2faMissing: false };
}

/** Optional auth — `context.user` is the session user or null. */
export const withUser = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  const eff = session ? applyAdmin2fa(session.user as SessionUser) : null;
  return next({
    context: { user: eff?.user ?? null, session: session?.session ?? null, admin2faMissing: eff?.admin2faMissing ?? false },
  });
});

/** Protected procedures — rejects unauthenticated calls; `context.user` is non-null. */
export const authed = base.use(async ({ context, next }) => {
  const session = await auth.api.getSession({ headers: context.headers });
  if (!session) throw new ORPCError("UNAUTHORIZED");
  if ((session.user as { accountStatus?: string }).accountStatus === "suspended") {
    throw new ORPCError("FORBIDDEN", { message: "Compte suspendu." });
  }
  const eff = applyAdmin2fa(session.user as SessionUser);
  return next({ context: { user: eff.user, session: session.session, admin2faMissing: eff.admin2faMissing } });
});

/** Seller-only procedures — requires role=seller or role=admin. */
export const sellerOnly = authed.use(async ({ context, next }) => {
  const role = (context.user as { role?: string }).role;
  if (role !== "seller" && role !== "admin") {
    throw new ORPCError("FORBIDDEN", { message: "Réservé aux vendeurs." });
  }
  return next({ context });
});

const ADMIN_SESSION_HOURS = Number((process.env as Record<string, string | undefined>).ADMIN_SESSION_HOURS) || 12;

/** Admin-only procedures — strict role check, every call should also be audit-logged. */
export const adminOnly = authed.use(async ({ context, next }) => {
  // Admin accounts must have two-factor authentication enabled (set it up from /compte, tab Sécurité).
  if (context.admin2faMissing) {
    throw new ORPCError("FORBIDDEN", { message: "2FA_REQUIRED" });
  }
  const role = (context.user as { role?: string }).role;
  if (role !== "admin") {
    throw new ORPCError("FORBIDDEN", { message: "Réservé aux administrateurs." });
  }
  // Admin sessions are short: sign in again after ADMIN_SESSION_HOURS (default 12h) since login.
  const ageMs = Date.now() - new Date(context.session.createdAt).getTime();
  if (ageMs > ADMIN_SESSION_HOURS * 3_600_000) {
    throw new ORPCError("UNAUTHORIZED", { message: "Session administrateur expirée, reconnectez-vous." });
  }
  return next({ context });
});
