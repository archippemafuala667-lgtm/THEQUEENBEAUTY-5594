import { Redirect } from "wouter";
import { authClient } from "../lib/auth";

/** Requires any signed-in user. Redirects to /connexion otherwise. */
export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <CenteredLoading />;
  if (!session) return <Redirect to="/connexion" />;

  return <>{children}</>;
}

/** Requires role "seller" or "admin". Redirects sellers-to-be to the application page. */
export function SellerRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <CenteredLoading />;
  if (!session) return <Redirect to="/connexion" />;
  const role = (session.user as { role?: string }).role;
  if (role !== "seller" && role !== "admin") return <Redirect to="/devenir-vendeuse" />;
  return <>{children}</>;
}

/** Requires role "admin" strictly. Redirects everyone else home. */
export function AdminRoute({ children }: { children: React.ReactNode }) {
  const { data: session, isPending } = authClient.useSession();
  if (isPending) return <CenteredLoading />;
  if (!session) return <Redirect to="/connexion" />;
  const role = (session.user as { role?: string }).role;
  if (role !== "admin") return <Redirect to="/" />;
  if (!(session.user as { twoFactorEnabled?: boolean | null }).twoFactorEnabled) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-4">
          <h1 className="font-display text-2xl">Double authentification requise</h1>
          <p className="text-sm opacity-70">
            Pour protéger la boutique, l'espace administration est réservé aux comptes qui ont activé la double authentification (2FA).
          </p>
          <a
            href="/compte?tab=securite"
            className="inline-block rounded-full px-6 py-3 text-sm font-semibold"
            style={{ background: "var(--season-primary)", color: "#15100E" }}
          >
            Activer la 2FA
          </a>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

export function CenteredLoading() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div
        className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin motion-reduce:animate-none"
        style={{ borderColor: "var(--season-primary)", borderTopColor: "transparent" }}
      />
    </div>
  );
}
