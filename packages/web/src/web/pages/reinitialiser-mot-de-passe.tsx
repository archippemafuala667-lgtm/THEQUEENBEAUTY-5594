import { useState } from "react";
import { useLocation, Link } from "wouter";
import { CheckCircle2 } from "lucide-react";
import { Seo } from "../components/seo";
import { AuthShell } from "../components/auth-shell";
import { authClient } from "../lib/auth";

export default function ReinitialiserMotDePassePage() {
  const [, navigate] = useLocation();
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token") ?? "";

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError("Le mot de passe doit contenir au moins 8 caractères.");
    if (password !== confirm) return setError("Les mots de passe ne correspondent pas.");
    setSubmitting(true);
    setError(null);
    const { error: resetError } = await authClient.resetPassword({ newPassword: password, token });
    setSubmitting(false);
    if (resetError) {
      setError(resetError.message ?? "Ce lien est invalide ou a expiré.");
      return;
    }
    setDone(true);
    setTimeout(() => navigate("/connexion"), 2000);
  };

  if (!token) {
    return (
      <AuthShell subtitle="Réinitialisation">
        <p className="text-sm" style={{ color: "var(--season-ink)" }}>
          Lien invalide. <Link to="/mot-de-passe-oublie" className="underline">Demander un nouveau lien</Link>.
        </p>
      </AuthShell>
    );
  }

  return (
    <AuthShell subtitle="Nouveau mot de passe">
      <Seo title="Réinitialiser le mot de passe" description="Créez un nouveau mot de passe The Queen." />
      {done ? (
        <div>
          <CheckCircle2 className="w-10 h-10 mb-4" style={{ color: "var(--season-primary)" }} />
          <h1 className="font-display text-2xl mb-2" style={{ color: "var(--season-ink)" }}>Mot de passe mis à jour</h1>
          <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.7 }}>Redirection vers la connexion...</p>
        </div>
      ) : (
        <>
          <h1 className="font-display text-2xl mb-6" style={{ color: "var(--season-ink)" }}>Créer un nouveau mot de passe</h1>
          <form onSubmit={submit} className="space-y-3">
            <input
              type="password"
              required
              aria-label="Nouveau mot de passe"
              placeholder="Nouveau mot de passe"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
              style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
            />
            <input
              type="password"
              required
              aria-label="Confirmer le mot de passe"
              placeholder="Confirmer le mot de passe"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
              style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
            />
            {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-full py-3.5 text-sm font-semibold disabled:opacity-60"
              style={{ background: "var(--season-primary)", color: "#15100E" }}
            >
              {submitting ? "Mise à jour..." : "Mettre à jour le mot de passe"}
            </button>
          </form>
        </>
      )}
    </AuthShell>
  );
}
