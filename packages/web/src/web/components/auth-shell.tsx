import { Link } from "wouter";
import { motion } from "motion/react";

/** Shared visual shell for every auth screen: sign-up wizard, sign-in, password reset. */
export function AuthShell({ children, subtitle }: { children: React.ReactNode; subtitle?: string }) {
  return (
    <div className="min-h-screen grid lg:grid-cols-2" style={{ background: "var(--season-bg)" }}>
      <div className="flex flex-col justify-center px-6 md:px-16 py-16 relative z-10">
        <Link to="/" className="inline-flex items-center gap-2 mb-10">
          <span className="font-display text-3xl tracking-wide" style={{ color: "var(--season-ink)" }}>
            The <span style={{ color: "var(--season-primary)" }}>Queen</span>
          </span>
        </Link>
        {subtitle && <p className="text-xs uppercase tracking-[0.2em] mb-3" style={{ color: "var(--season-primary)" }}>{subtitle}</p>}
        <div className="max-w-md w-full">{children}</div>
      </div>

      <div className="hidden lg:block relative overflow-hidden" style={{ background: "linear-gradient(160deg, #15100E 0%, #2B1013 55%, #211714 100%)" }}>
        <motion.img
          src="/images/hero/hero-woman.png"
          alt="The Queen"
          className="absolute inset-0 w-full h-full object-cover opacity-90"
          initial={{ scale: 1.08, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.9 }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        />
        <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(21,16,14,0.55) 0%, transparent 45%)" }} />
        <div className="absolute bottom-10 left-10 right-10 text-white">
          <p className="font-display text-2xl mb-2">Bienvenue dans The Queen</p>
          <p className="text-sm text-white/70 max-w-sm">
            Beauté, maquillage, pâtisserie, accessoires et cadeaux — le marketplace premium pensé pour chaque reine.
          </p>
        </div>
      </div>
    </div>
  );
}
