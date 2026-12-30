import { useState } from "react";
import { Link } from "wouter";
import { CheckCircle2 } from "lucide-react";
import { Seo } from "../components/seo";
import { AuthShell } from "../components/auth-shell";
import { authClient } from "../lib/auth";

export default function MotDePasseOubliePage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error: reqError } = await authClient.requestPasswordReset({
      email,
      redirectTo: `${window.location.origin}/reinitialiser-mot-de-passe`,
    });
    setSubmitting(false);
    if (reqError) {
      setError(reqError.message ?? "Une erreur est survenue.");
      return;
    }
    setSent(true);
  };

  return (
    <AuthShell subtitle="Mot de passe oublié">
      <Seo title="Mot de passe oublié" description="Réinitialisez votre mot de passe The Queen." />
      {sent ? (
        <div>
          <CheckCircle2 className="w-10 h-10 mb-4" style={{ color: "var(--season-primary)" }} />
          <h1 className="font-display text-2xl mb-2" style={{ color: "var(--season-ink)" }}>Vérifiez votre boîte mail</h1>
          <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.7 }}>
            Si un compte existe pour <strong>{email}</strong>, un lien de réinitialisation vient d'être envoyé.
          </p>
        </div>
      ) : (
        <>
          <h1 className="font-display text-2xl mb-2" style={{ color: "var(--season-ink)" }}>Mot de passe oublié</h1>
          <p className="text-sm mb-6" style={{ color: "var(--season-ink)", opacity: 0.6 }}>
            Entrez votre email, nous vous envoyons un lien pour créer un nouveau mot de passe.
          </p>
          <form onSubmit={submit} className="space-y-3">
            <input
              type="email"
              required
              aria-label="Email"
              placeholder="Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
              {submitting ? "Envoi..." : "Envoyer le lien"}
            </button>
          </form>
        </>
      )}
      <p className="text-sm text-center mt-8" style={{ color: "var(--season-ink)" }}>
        <Link to="/connexion" className="underline">Retour à la connexion</Link>
      </p>
    </AuthShell>
  );
}
