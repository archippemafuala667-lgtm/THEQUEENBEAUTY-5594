import { Check, Copy, ShieldAlert, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { authClient } from "../lib/auth";

const inputCls = "w-full rounded-lg px-4 py-3 text-sm outline-none border bg-white";
const inputStyle = { borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" };
const btnCls = "rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50";

type Setup = { uri: string; secret: string; codes: string[] };

function secretFromUri(uri: string) {
  try {
    return new URL(uri).searchParams.get("secret") ?? "";
  } catch {
    return "";
  }
}

function BackupCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };
  return (
    <div className="rounded-xl border p-4 bg-white" style={inputStyle}>
      <p className="text-sm font-medium mb-1">Codes de secours</p>
      <p className="text-xs opacity-70 mb-3">
        Conservez-les en lieu sûr. Chaque code ne sert qu'une fois si vous perdez votre téléphone.
      </p>
      <ul className="grid grid-cols-2 gap-2 font-mono text-sm mb-3">
        {codes.map((c) => (
          <li key={c} className="rounded bg-[var(--season-bg)] px-2 py-1 text-center">
            {c}
          </li>
        ))}
      </ul>
      <button type="button" onClick={copy} className="inline-flex items-center gap-1.5 text-xs underline">
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />} {copied ? "Copié" : "Copier les codes"}
      </button>
    </div>
  );
}

export function SecurityTab() {
  const { data: session } = authClient.useSession();
  const user = session?.user as { twoFactorEnabled?: boolean | null; role?: string } | undefined;
  const enabled = Boolean(user?.twoFactorEnabled);
  const isAdmin = user?.role === "admin";

  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setup, setSetup] = useState<Setup | null>(null);
  const [newCodes, setNewCodes] = useState<string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const fail = (msg?: string) => setError(/password|invalid/i.test(msg ?? "") ? "Mot de passe incorrect." : (msg ?? "Une erreur est survenue."));

  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error: err } = await authClient.twoFactor.enable({ password });
    setBusy(false);
    if (err || !data) return fail(err?.message);
    setPassword("");
    setSetup({ uri: data.totpURI, secret: secretFromUri(data.totpURI), codes: data.backupCodes });
  };

  const confirm = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.twoFactor.verifyTotp({ code: code.replace(/\s/g, "") });
    setBusy(false);
    if (err) {
      setError("Code incorrect ou expiré. Réessayez avec le code actuel de l'application.");
      return;
    }
    setCode("");
    setNewCodes(setup?.codes ?? null);
    setSetup(null);
    setInfo("Double authentification activée.");
  };

  const regenerate = async () => {
    setBusy(true);
    setError(null);
    const { data, error: err } = await authClient.twoFactor.generateBackupCodes({ password });
    setBusy(false);
    if (err || !data) return fail(err?.message);
    setPassword("");
    setNewCodes(data.backupCodes);
    setInfo("Nouveaux codes de secours générés. Les anciens ne fonctionnent plus.");
  };

  const disable = async () => {
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.twoFactor.disable({ password });
    setBusy(false);
    if (err) return fail(err.message);
    setPassword("");
    setNewCodes(null);
    setInfo("Double authentification désactivée.");
  };

  return (
    <div className="max-w-xl space-y-6" style={{ color: "var(--season-ink)" }}>
      <div className="flex items-start gap-3">
        {enabled ? (
          <ShieldCheck className="w-6 h-6 shrink-0 text-green-700" />
        ) : (
          <ShieldAlert className="w-6 h-6 shrink-0" style={{ color: "var(--season-primary)" }} />
        )}
        <div>
          <h2 className="font-display text-xl">Double authentification (2FA)</h2>
          <p className="text-sm opacity-70 mt-1">
            {enabled
              ? "Votre compte est protégé : un code de votre application d'authentification est demandé à chaque connexion."
              : "Ajoutez une seconde étape à la connexion avec une application d'authentification (Google Authenticator, Authy, Microsoft Authenticator…)."}
          </p>
          {isAdmin && !enabled && (
            <p className="text-sm mt-2 font-medium text-red-700">
              Obligatoire pour les administrateurs : l'espace admin reste bloqué tant que la 2FA n'est pas activée.
            </p>
          )}
        </div>
      </div>

      {info && (
        <output className="block rounded-lg bg-green-50 text-green-800 text-sm px-4 py-3">{info}</output>
      )}
      {error && (
        <p role="alert" className="rounded-lg bg-red-50 text-red-700 text-sm px-4 py-3">
          {error}
        </p>
      )}

      {newCodes && <BackupCodes codes={newCodes} />}

      {!enabled && !setup && (
        <form onSubmit={start} className="space-y-3">
          <label className="block text-sm">
            Confirmez votre mot de passe
            <input
              type="password"
              aria-label="Mot de passe"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputCls} mt-1.5`}
              style={inputStyle}
            />
          </label>
          <button type="submit" disabled={busy || !password} className={btnCls} style={{ background: "var(--season-primary)", color: "#15100E" }}>
            {busy ? "Patientez…" : "Activer la 2FA"}
          </button>
        </form>
      )}

      {setup && (
        <div className="space-y-5">
          <ol className="text-sm space-y-1 list-decimal pl-5 opacity-80">
            <li>Scannez ce QR code avec votre application d'authentification.</li>
            <li>Enregistrez vos codes de secours ci-dessous.</li>
            <li>Saisissez le code à 6 chiffres affiché pour confirmer.</li>
          </ol>
          <div className="flex flex-col items-center gap-2 rounded-xl border bg-white p-4" style={inputStyle}>
            <QRCodeSVG value={setup.uri} size={180} title="QR code de la double authentification" />
            {setup.secret && (
              <p className="text-xs opacity-70 text-center break-all">
                Ou saisissez la clé : <span className="font-mono font-semibold">{setup.secret}</span>
              </p>
            )}
          </div>
          <BackupCodes codes={setup.codes} />
          <form onSubmit={confirm} className="space-y-3">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              maxLength={7}
              aria-label="Code à 6 chiffres"
              placeholder="Code à 6 chiffres"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className={`${inputCls} tracking-widest`}
              style={inputStyle}
            />
            <button type="submit" disabled={busy || code.replace(/\s/g, "").length < 6} className={btnCls} style={{ background: "var(--season-primary)", color: "#15100E" }}>
              {busy ? "Vérification…" : "Confirmer et activer"}
            </button>
          </form>
        </div>
      )}

      {enabled && (
        <div className="space-y-3 rounded-xl border bg-white p-4" style={inputStyle}>
          <label className="block text-sm">
            Mot de passe (requis pour modifier)
            <input
              type="password"
              aria-label="Mot de passe"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={`${inputCls} mt-1.5`}
              style={inputStyle}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={regenerate} disabled={busy || !password} className={`${btnCls} border`} style={{ borderColor: "var(--season-primary)" }}>
              Régénérer les codes de secours
            </button>
            <button type="button" onClick={disable} disabled={busy || !password} className={`${btnCls} border border-red-200 text-red-600`}>
              Désactiver la 2FA
            </button>
          </div>
          {isAdmin && <p className="text-xs opacity-70">Désactivée, l'espace admin sera de nouveau bloqué.</p>}
        </div>
      )}
    </div>
  );
}
