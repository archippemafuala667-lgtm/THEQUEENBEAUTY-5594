import { useState } from "react";
import { useLocation, Link } from "wouter";
import { Eye, EyeOff } from "lucide-react";
import { Seo } from "../components/seo";
import { AuthShell } from "../components/auth-shell";
import { authClient, isGoogleSignInAvailable } from "../lib/auth";

export default function ConnexionPage() {
  const [, navigate] = useLocation();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [needs2fa, setNeeds2fa] = useState(false);
  const [code, setCode] = useState("");
  const [useBackup, setUseBackup] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { data, error: signInError } = await authClient.signIn.email({ email, password });
    setSubmitting(false);
    if (signInError) {
      setError(
        /invalid|not found/i.test(signInError.message ?? "")
          ? "Email ou mot de passe incorrect."
          : signInError.message ?? "Connexion impossible.",
      );
      return;
    }
    if ((data as { twoFactorRedirect?: boolean } | null)?.twoFactorRedirect) {
      setNeeds2fa(true);
      return;
    }
    if (data) navigate("/compte");
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const clean = code.replace(/\s/g, "");
    const { error: codeError } = useBackup
      ? await authClient.twoFactor.verifyBackupCode({ code: clean })
      : await authClient.twoFactor.verifyTotp({ code: clean });
    setSubmitting(false);
    if (codeError) {
      setError(/too many|trop/i.test(codeError.message ?? "") ? "Trop de tentatives. Réessayez dans quelques minutes." : "Code incorrect ou expiré.");
      return;
    }
    navigate("/compte");
  };

  const signInWithGoogle = async () => {
    setError(null);
    const result = await authClient.managedAuth.signIn({ provider: "google" });
    if (result.error && result.error.code !== "POPUP_CLOSED") {
      setError(result.error.message ?? "La connexion Google a échoué.");
      return;
    }
    if (!result.error) navigate("/compte");
  };

  if (needs2fa) {
    return (
      <AuthShell subtitle="Vérification">
        <Seo title="Vérification en deux étapes" description="Saisissez votre code de double authentification." />
        <h1 className="font-display text-3xl mb-2" style={{ color: "var(--season-ink)" }}>Vérification en deux étapes</h1>
        <p className="text-sm mb-8" style={{ color: "var(--season-ink)", opacity: 0.6 }}>
          {useBackup
            ? "Saisissez l'un de vos codes de secours (usage unique)."
            : "Saisissez le code à 6 chiffres de votre application d'authentification."}
        </p>
        <form onSubmit={submitCode} className="space-y-3">
          <input
            inputMode={useBackup ? "text" : "numeric"}
            autoComplete="one-time-code"
            required
            aria-label={useBackup ? "Code de secours" : "Code à 6 chiffres"}
            placeholder={useBackup ? "Code de secours" : "Code à 6 chiffres"}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="w-full rounded-lg px-4 py-3 text-sm outline-none border tracking-widest"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
          />
          {error && <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}
          <button
            type="submit"
            disabled={submitting || code.trim().length < 6}
            className="w-full rounded-full py-3.5 text-sm font-semibold disabled:opacity-60"
            style={{ background: "var(--season-primary)", color: "#15100E" }}
          >
            {submitting ? "Vérification..." : "Valider"}
          </button>
          <button
            type="button"
            onClick={() => {
              setUseBackup((b) => !b);
              setCode("");
              setError(null);
            }}
            className="w-full text-xs underline"
            style={{ color: "var(--season-ink)", opacity: 0.7 }}
          >
            {useBackup ? "Utiliser mon application" : "Utiliser un code de secours"}
          </button>
        </form>
      </AuthShell>
    );
  }

  return (
    <AuthShell subtitle="Connexion">
      <Seo title="Connexion" description="Connectez-vous à votre compte The Queen." />
      <h1 className="font-display text-3xl mb-2" style={{ color: "var(--season-ink)" }}>Bon retour, reine</h1>
      <p className="text-sm mb-8" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Connectez-vous pour retrouver vos favoris, commandes et boutique.</p>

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
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            required
            aria-label="Mot de passe"
            placeholder="Mot de passe"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
          />
          <button type="button" onClick={() => setShowPassword((s) => !s)} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--season-ink)", opacity: 0.5 }}>
            {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="flex justify-end">
          <Link to="/mot-de-passe-oublie" className="text-xs underline" style={{ color: "var(--season-ink)", opacity: 0.7 }}>
            Mot de passe oublié ?
          </Link>
        </div>

        {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-full py-3.5 text-sm font-semibold disabled:opacity-60"
          style={{ background: "var(--season-primary)", color: "#15100E" }}
        >
          {submitting ? "Connexion..." : "Se connecter"}
        </button>
      </form>

      {isGoogleSignInAvailable && (
        <>
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px" style={{ background: "color-mix(in srgb, var(--season-ink) 12%, transparent)" }} />
            <span className="text-xs" style={{ color: "var(--season-ink)", opacity: 0.5 }}>ou</span>
            <div className="flex-1 h-px" style={{ background: "color-mix(in srgb, var(--season-ink) 12%, transparent)" }} />
          </div>
          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)", color: "var(--season-ink)" }}
          >
            Continuer avec Google
          </button>
        </>
      )}

      <p className="text-sm text-center mt-8" style={{ color: "var(--season-ink)" }}>
        Pas encore de compte ?{" "}
        <Link to="/inscription" className="underline font-medium">Créer un compte</Link>
      </p>
    </AuthShell>
  );
}
