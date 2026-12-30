import { useState } from "react";
import { Link } from "wouter";
import { Instagram, Facebook, MessageCircle, Music2, Youtube, Send } from "lucide-react";
import { CATEGORIES } from "../lib/categories";
import { useSocials } from "../queries/settings";
import { useSubscribeNewsletter } from "../queries/orders";
import { Badge25 } from "./badge25";
import { useReducedMotion } from "../hooks/use-reduced-motion";

export function Footer() {
  const motion = useReducedMotion();
  const { data: socials } = useSocials();
  const subscribe = useSubscribeNewsletter();
  const [email, setEmail] = useState("");
  const [done, setDone] = useState(false);

  const onSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    subscribe.mutate({ email: email.trim() }, { onSuccess: () => setDone(true) });
  };

  return (
    <footer className="relative bg-[var(--season-ink-strong)] text-[#f4ecdf] mt-24">
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-14 grid grid-cols-1 md:grid-cols-5 gap-10">
        <div className="md:col-span-2">
          <span className="font-display text-2xl">
            The <span style={{ color: "var(--season-primary)" }}>Queen</span>
          </span>
          <p className="text-sm mt-3 text-[#f4ecdf]/70 max-w-xs">
            Parfums, mode en pagne, maquillage, bijoux et pâtisseries — une boutique pensée pour vous sublimer,
            au quotidien comme pour les grandes occasions.
          </p>
          <div className="flex items-center gap-4 mt-5">
            {socials?.instagram && (
              <a href={socials.instagram} target="_blank" rel="noreferrer" aria-label="Instagram" className="hover:opacity-70">
                <Instagram className="w-5 h-5" />
              </a>
            )}
            {socials?.facebook && (
              <a href={socials.facebook} target="_blank" rel="noreferrer" aria-label="Facebook" className="hover:opacity-70">
                <Facebook className="w-5 h-5" />
              </a>
            )}
            {socials?.tiktok && (
              <a href={socials.tiktok} target="_blank" rel="noreferrer" aria-label="TikTok" className="hover:opacity-70">
                <Music2 className="w-5 h-5" />
              </a>
            )}
            {socials?.whatsapp && (
              <a href={socials.whatsapp} target="_blank" rel="noreferrer" aria-label="WhatsApp" className="hover:opacity-70">
                <MessageCircle className="w-5 h-5" />
              </a>
            )}
            {socials?.youtube && (
              <a href={socials.youtube} target="_blank" rel="noreferrer" aria-label="YouTube" className="hover:opacity-70">
                <Youtube className="w-5 h-5" />
              </a>
            )}
          </div>
        </div>

        <div>
          <h4 className="font-display text-sm tracking-widest uppercase mb-4 text-[var(--season-primary-light)]">
            Boutique
          </h4>
          <ul className="space-y-2 text-sm text-[#f4ecdf]/80">
            {CATEGORIES.map((c) => (
              <li key={c.slug}>
                <Link to={c.path} className="hover:text-white">
                  {c.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm tracking-widest uppercase mb-4 text-[var(--season-primary-light)]">
            Informations
          </h4>
          <ul className="space-y-2 text-sm text-[#f4ecdf]/80">
            <li><Link to="/about" className="hover:text-white">À propos &amp; Contact</Link></li>
            <li><Link to="/paiement-securise" className="hover:text-white">Paiement sécurisé</Link></li>
            <li><Link to="/panier" className="hover:text-white">Panier &amp; commande</Link></li>
            <li><Link to="/legal/mentions" className="hover:text-white">Mentions légales</Link></li>
            <li><Link to="/legal/confidentialite" className="hover:text-white">Politique de confidentialité</Link></li>
            <li><Link to="/legal/cgv" className="hover:text-white">Conditions de vente</Link></li>
            <li><Link to="/admin" className="hover:text-white text-[#f4ecdf]/40">Gérer la boutique</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-display text-sm tracking-widest uppercase mb-4 text-[var(--season-primary-light)]">
            Newsletter
          </h4>
          <p className="text-sm text-[#f4ecdf]/70 mb-3">Nouveautés, ventes saisonnières et offres exclusives.</p>
          {done ? (
            <p className="text-sm" style={{ color: "var(--season-primary-light)" }}>Merci, vous êtes inscrite ✓</p>
          ) : (
            <form onSubmit={onSubscribe} className="flex items-center gap-2">
              <input
                type="email"
                required
                aria-label="Adresse email pour la newsletter"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="votre@email.com"
                className="flex-1 min-w-0 bg-white/10 border border-white/15 rounded-full px-4 py-2 text-sm placeholder:text-white/40 outline-none focus:border-[var(--season-primary)]"
              />
              <button
                type="submit"
                disabled={subscribe.isPending}
                aria-label="S'inscrire"
                className="rounded-full p-2.5 shrink-0 disabled:opacity-60"
                style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>

      <div className="max-w-[1280px] mx-auto px-4 md:px-8 pb-8 flex flex-col md:flex-row items-center justify-between gap-4 border-t border-white/10 pt-6">
        <p className="text-xs text-[#f4ecdf]/50">© {new Date().getFullYear()} The Queen. Tous droits réservés.</p>
        <button
          type="button"
          role="switch"
          aria-checked={!motion.reduced}
          onClick={() => motion.setPersonalOverride(!motion.reduced ? true : false)}
          className="text-xs px-3 py-1.5 rounded-full border border-white/20 text-[#f4ecdf]/80 hover:text-white hover:border-white/50 transition-colors"
        >
          Animations : {motion.reduced ? "désactivées" : "activées"}
        </button>
        <Badge25 />
      </div>
    </footer>
  );
}
