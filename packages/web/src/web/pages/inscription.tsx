import { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "motion/react";
import { Crown, Gem, ShoppingBag, ArrowRight, ArrowLeft, Eye, EyeOff, Check } from "lucide-react";
import { Seo } from "../components/seo";
import { AuthShell } from "../components/auth-shell";
import { authClient, isGoogleSignInAvailable } from "../lib/auth";

type AccountType = "buyer" | "seller";

interface WizardState {
  accountType: AccountType | null;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  birthday: string;
  marketingOptIn: boolean;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

const TOTAL_STEPS = 7;

export default function InscriptionPage() {
  const [, navigate] = useLocation();
  const [step, setStep] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [state, setState] = useState<WizardState>({
    accountType: null,
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    birthday: "",
    marketingOptIn: false,
    password: "",
    confirmPassword: "",
    acceptTerms: false,
  });

  const set = <K extends keyof WizardState>(key: K, value: WizardState[K]) => setState((s) => ({ ...s, [key]: value }));

  const canNext = (): boolean => {
    switch (step) {
      case 2:
        return state.accountType !== null;
      case 3:
        return state.firstName.trim().length > 0 && state.lastName.trim().length > 0;
      case 4:
        return /.+@.+\..+/.test(state.email);
      case 5:
        return state.phone.trim().length >= 6;
      case 6:
        return true; // birthday + marketing opt-in are optional
      case 7:
        return state.password.length >= 8 && state.password === state.confirmPassword && state.acceptTerms;
      default:
        return true;
    }
  };

  const next = () => {
    setError(null);
    if (!canNext()) {
      setError(stepErrorMessage(step, state));
      return;
    }
    if (step < TOTAL_STEPS) setStep(step + 1);
  };
  const back = () => step > 1 && setStep(step - 1);

  const submit = async () => {
    if (!canNext()) {
      setError(stepErrorMessage(step, state));
      return;
    }
    setSubmitting(true);
    setError(null);
    const { data, error: signUpError } = await authClient.signUp.email({
      email: state.email,
      password: state.password,
      name: `${state.firstName.trim()} ${state.lastName.trim()}`.trim(),
      // additionalFields — accepted because auth.ts declares them with input: true
      phone: state.phone,
      birthday: state.birthday || undefined,
      marketingOptIn: state.marketingOptIn,
    } as Parameters<typeof authClient.signUp.email>[0]);
    setSubmitting(false);
    if (signUpError) {
      setError(translateAuthError(signUpError.message));
      return;
    }
    if (data) {
      navigate(state.accountType === "seller" ? "/bienvenue?vendeuse=1" : "/bienvenue");
    }
  };

  const signInWithGoogle = async () => {
    setError(null);
    const result = await authClient.managedAuth.signIn({ provider: "google" });
    if (result.error && result.error.code !== "POPUP_CLOSED") {
      setError(result.error.message ?? "La connexion Google a échoué.");
      return;
    }
    if (!result.error) navigate("/bienvenue");
  };

  return (
    <AuthShell subtitle={`Étape ${step} sur ${TOTAL_STEPS}`}>
      <Seo title="Créer un compte" description="Rejoignez The Queen — marketplace premium de beauté, mode et cadeaux." />
      <ProgressDots step={step} total={TOTAL_STEPS} />

      <div className="mt-8 min-h-[320px]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -24 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            {step === 1 && <StepWelcome />}
            {step === 2 && <StepAccountType value={state.accountType} onChange={(v) => set("accountType", v)} />}
            {step === 3 && (
              <StepName firstName={state.firstName} lastName={state.lastName} onFirst={(v) => set("firstName", v)} onLast={(v) => set("lastName", v)} />
            )}
            {step === 4 && (
              <StepEmail email={state.email} onChange={(v) => set("email", v)} onGoogle={signInWithGoogle} />
            )}
            {step === 5 && <StepPhone phone={state.phone} onChange={(v) => set("phone", v)} />}
            {step === 6 && (
              <StepBirthday
                birthday={state.birthday}
                marketingOptIn={state.marketingOptIn}
                onBirthday={(v) => set("birthday", v)}
                onMarketing={(v) => set("marketingOptIn", v)}
              />
            )}
            {step === 7 && (
              <StepPassword
                password={state.password}
                confirmPassword={state.confirmPassword}
                acceptTerms={state.acceptTerms}
                showPassword={showPassword}
                onPassword={(v) => set("password", v)}
                onConfirm={(v) => set("confirmPassword", v)}
                onAccept={(v) => set("acceptTerms", v)}
                onToggleShow={() => setShowPassword((s) => !s)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 mt-4">{error}</p>}

      <div className="flex items-center justify-between mt-8">
        {step > 1 ? (
          <button onClick={back} className="flex items-center gap-1.5 text-sm" style={{ color: "var(--season-ink)" }}>
            <ArrowLeft className="w-4 h-4" /> Retour
          </button>
        ) : (
          <span />
        )}
        {step < TOTAL_STEPS ? (
          <button
            onClick={next}
            className="flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold"
            style={{ background: "var(--season-primary)", color: "#15100E" }}
          >
            Continuer <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button
            onClick={submit}
            disabled={submitting}
            className="flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold disabled:opacity-60"
            style={{ background: "var(--season-primary)", color: "#15100E" }}
          >
            {submitting ? "Création..." : "Créer mon compte"} <Check className="w-4 h-4" />
          </button>
        )}
      </div>

      <p className="text-sm text-center mt-8" style={{ color: "var(--season-ink)" }}>
        Déjà membre ?{" "}
        <a href="/connexion" className="underline font-medium">Se connecter</a>
      </p>
    </AuthShell>
  );
}

function stepErrorMessage(step: number, state: WizardState): string {
  switch (step) {
    case 2:
      return "Choisissez un type de compte pour continuer.";
    case 3:
      return "Indiquez votre prénom et votre nom.";
    case 4:
      return "Entrez une adresse email valide.";
    case 5:
      return "Entrez un numéro de téléphone valide.";
    case 7:
      if (state.password.length < 8) return "Le mot de passe doit contenir au moins 8 caractères.";
      if (state.password !== state.confirmPassword) return "Les mots de passe ne correspondent pas.";
      if (!state.acceptTerms) return "Vous devez accepter les conditions générales pour continuer.";
      return "Formulaire incomplet.";
    default:
      return "Veuillez compléter cette étape.";
  }
}

function translateAuthError(message?: string): string {
  if (!message) return "Une erreur est survenue. Réessayez.";
  if (/already exists|already registered|USER_ALREADY_EXISTS/i.test(message)) return "Un compte existe déjà avec cet email.";
  return message;
}

function ProgressDots({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className="h-1.5 rounded-full transition-all"
          style={{
            width: i + 1 === step ? 28 : 10,
            background: i + 1 <= step ? "var(--season-primary)" : "color-mix(in srgb, var(--season-primary) 20%, transparent)",
          }}
        />
      ))}
    </div>
  );
}

function StepWelcome() {
  return (
    <div>
      <Crown className="w-10 h-10 mb-4" style={{ color: "var(--season-primary)" }} />
      <h1 className="font-display text-3xl mb-3" style={{ color: "var(--season-ink)" }}>Bienvenue dans The Queen</h1>
      <p className="text-sm leading-relaxed" style={{ color: "var(--season-ink)", opacity: 0.7 }}>
        Le marketplace premium de beauté, maquillage, pâtisserie, accessoires et cadeaux. Créez votre compte en
        quelques étapes pour découvrir des centaines de produits sélectionnés par des vendeuses vérifiées — ou pour
        ouvrir votre propre boutique.
      </p>
    </div>
  );
}

function StepAccountType({ value, onChange }: { value: AccountType | null; onChange: (v: AccountType) => void }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1" style={{ color: "var(--season-ink)" }}>Quel type de compte ?</h2>
      <p className="text-sm mb-6" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Vous pourrez toujours ajouter une boutique plus tard.</p>
      <div className="space-y-3">
        <TypeCard
          active={value === "buyer"}
          icon={ShoppingBag}
          title="Acheteuse / Acheteur"
          desc="Je veux découvrir et commander des produits."
          onClick={() => onChange("buyer")}
        />
        <TypeCard
          active={value === "seller"}
          icon={Gem}
          title="Vendeuse / Vendeur"
          desc="Je veux ouvrir ma boutique sur The Queen."
          onClick={() => onChange("seller")}
        />
      </div>
    </div>
  );
}

function TypeCard({
  active,
  icon: Icon,
  title,
  desc,
  onClick,
}: {
  active: boolean;
  icon: typeof ShoppingBag;
  title: string;
  desc: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-4 p-4 rounded-xl border-2 text-left transition-all"
      style={{
        borderColor: active ? "var(--season-primary)" : "color-mix(in srgb, var(--season-ink) 12%, transparent)",
        background: active ? "color-mix(in srgb, var(--season-primary) 12%, transparent)" : "transparent",
      }}
    >
      <Icon className="w-6 h-6 shrink-0" style={{ color: "var(--season-primary)" }} />
      <div>
        <p className="font-semibold text-sm" style={{ color: "var(--season-ink)" }}>{title}</p>
        <p className="text-xs" style={{ color: "var(--season-ink)", opacity: 0.6 }}>{desc}</p>
      </div>
    </button>
  );
}

function fieldClass() {
  return "w-full rounded-lg px-4 py-3 text-sm outline-none border";
}

function StepName({
  firstName,
  lastName,
  onFirst,
  onLast,
}: {
  firstName: string;
  lastName: string;
  onFirst: (v: string) => void;
  onLast: (v: string) => void;
}) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1" style={{ color: "var(--season-ink)" }}>Comment vous appelez-vous ?</h2>
      <p className="text-sm mb-6" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Ce nom sera visible sur votre profil.</p>
      <div className="space-y-3">
        <input aria-label="Prénom" value={firstName} onChange={(e) => onFirst(e.target.value)} placeholder="Prénom" className={fieldClass()} style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
        <input aria-label="Nom" value={lastName} onChange={(e) => onLast(e.target.value)} placeholder="Nom" className={fieldClass()} style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
      </div>
    </div>
  );
}

function StepEmail({ email, onChange, onGoogle }: { email: string; onChange: (v: string) => void; onGoogle: () => void }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1" style={{ color: "var(--season-ink)" }}>Votre adresse email</h2>
      <p className="text-sm mb-6" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Utilisez une adresse valide — un email de vérification vous sera envoyé.</p>
      <input
        aria-label="Adresse email"
        type="email"
        value={email}
        onChange={(e) => onChange(e.target.value)}
        placeholder="vous@email.com"
        className={fieldClass()}
        style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
      />
      {isGoogleSignInAvailable && (
        <>
          <div className="flex items-center gap-3 my-5">
            <div className="flex-1 h-px" style={{ background: "color-mix(in srgb, var(--season-ink) 12%, transparent)" }} />
            <span className="text-xs" style={{ color: "var(--season-ink)", opacity: 0.5 }}>ou</span>
            <div className="flex-1 h-px" style={{ background: "color-mix(in srgb, var(--season-ink) 12%, transparent)" }} />
          </div>
          <button
            type="button"
            onClick={onGoogle}
            className="w-full flex items-center justify-center gap-2 rounded-lg py-3 text-sm font-medium border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)", color: "var(--season-ink)" }}
          >
            Continuer avec Google
          </button>
        </>
      )}
    </div>
  );
}

function StepPhone({ phone, onChange }: { phone: string; onChange: (v: string) => void }) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1" style={{ color: "var(--season-ink)" }}>Votre numéro de téléphone</h2>
      <p className="text-sm mb-6" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Utile pour la livraison et les notifications de commande.</p>
      <input
        aria-label="Numéro de téléphone"
        type="tel"
        value={phone}
        onChange={(e) => onChange(e.target.value)}
        placeholder="+243 8xx xxx xxx"
        className={fieldClass()}
        style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
      />
    </div>
  );
}

function StepBirthday({
  birthday,
  marketingOptIn,
  onBirthday,
  onMarketing,
}: {
  birthday: string;
  marketingOptIn: boolean;
  onBirthday: (v: string) => void;
  onMarketing: (v: boolean) => void;
}) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1" style={{ color: "var(--season-ink)" }}>Votre anniversaire</h2>
      <p className="text-sm mb-6" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Facultatif — pour vous offrir une surprise le jour J.</p>
      <input
        aria-label="Date d'anniversaire"
        type="date"
        value={birthday}
        onChange={(e) => onBirthday(e.target.value)}
        className={fieldClass()}
        style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
      />
      <label className="flex items-start gap-3 mt-5 text-sm cursor-pointer" style={{ color: "var(--season-ink)" }}>
        <input
          id="marketing-opt-in"
          aria-label="Recevoir les offres et nouveautés par email"
          type="checkbox"
          checked={marketingOptIn}
          onChange={(e) => onMarketing(e.target.checked)}
          className="mt-0.5"
        />
        <span>Je souhaite recevoir les offres et nouveautés The Queen par email (facultatif).</span>
      </label>
    </div>
  );
}

function StepPassword({
  password,
  confirmPassword,
  acceptTerms,
  showPassword,
  onPassword,
  onConfirm,
  onAccept,
  onToggleShow,
}: {
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
  showPassword: boolean;
  onPassword: (v: string) => void;
  onConfirm: (v: string) => void;
  onAccept: (v: boolean) => void;
  onToggleShow: () => void;
}) {
  return (
    <div>
      <h2 className="font-display text-2xl mb-1" style={{ color: "var(--season-ink)" }}>Créez votre mot de passe</h2>
      <p className="text-sm mb-6" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Au moins 8 caractères. Il ne sera jamais stocké en texte brut.</p>
      <div className="relative mb-3">
        <input
          aria-label="Mot de passe"
          type={showPassword ? "text" : "password"}
          value={password}
          onChange={(e) => onPassword(e.target.value)}
          placeholder="Mot de passe"
          className={fieldClass()}
          style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
        />
        <button type="button" onClick={onToggleShow} aria-label={showPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"} className="absolute right-3 top-1/2 -translate-y-1/2" style={{ color: "var(--season-ink)", opacity: 0.5 }}>
          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
      <input
        aria-label="Confirmer le mot de passe"
        type={showPassword ? "text" : "password"}
        value={confirmPassword}
        onChange={(e) => onConfirm(e.target.value)}
        placeholder="Confirmer le mot de passe"
        className={fieldClass()}
        style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
      />
      <label className="flex items-start gap-3 mt-5 text-sm cursor-pointer" style={{ color: "var(--season-ink)" }}>
        <input id="accept-terms" aria-label="J'accepte les conditions générales" type="checkbox" checked={acceptTerms} onChange={(e) => onAccept(e.target.checked)} className="mt-0.5" />
        <span>
          J'accepte les <a href="/legal/cgv" target="_blank" className="underline">conditions générales</a> et la{" "}
          <a href="/legal/confidentialite" target="_blank" className="underline">politique de confidentialité</a>.
        </span>
      </label>
    </div>
  );
}
