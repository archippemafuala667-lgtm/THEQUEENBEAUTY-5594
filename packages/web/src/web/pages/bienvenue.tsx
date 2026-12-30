import { Link } from "wouter";
import { motion } from "motion/react";
import { ShoppingBag, Sparkles, Store, Package, Heart, User, PartyPopper } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { authClient } from "../lib/auth";

const LINKS = [
  { href: "/", icon: ShoppingBag, label: "Produits", desc: "Explorez le catalogue complet" },
  { href: "/recherche?tri=nouveautes", icon: Sparkles, label: "Nouveautés", desc: "Les dernières arrivées" },
  { href: "/vendeuses", icon: Store, label: "Vendeuses", desc: "Découvrez nos boutiques" },
  { href: "/compte?tab=commandes", icon: Package, label: "Commandes", desc: "Suivez vos achats" },
  { href: "/compte?tab=favoris", icon: Heart, label: "Favoris", desc: "Vos coups de cœur" },
  { href: "/compte", icon: User, label: "Profil", desc: "Gérez vos informations" },
];

export default function BienvenuePage() {
  const { data: session } = authClient.useSession();
  const isSellerIntent = new URLSearchParams(window.location.search).get("vendeuse") === "1";
  const name = session?.user?.name?.split(" ")[0] ?? "";

  return (
    <Layout>
      <Seo title="Bienvenue" description="Votre compte The Queen est prêt." />
      <div className="max-w-3xl mx-auto px-4 md:px-8 py-20 text-center">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <PartyPopper className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--season-primary)" }} />
          <h1 className="font-display text-3xl md:text-4xl mb-3" style={{ color: "var(--season-ink)" }}>
            Bienvenue{name ? `, ${name}` : ""} !
          </h1>
          <p className="text-sm md:text-base max-w-lg mx-auto" style={{ color: "var(--season-ink)", opacity: 0.65 }}>
            Votre compte The Queen est prêt. Découvrez le marketplace, suivez vos commandes, et retrouvez vos favoris à tout moment.
          </p>
        </motion.div>

        {isSellerIntent && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.15 }}
            className="mt-8 p-5 rounded-xl border"
            style={{ borderColor: "var(--season-primary)", background: "color-mix(in srgb, var(--season-primary) 10%, transparent)" }}
          >
            <p className="text-sm mb-3" style={{ color: "var(--season-ink)" }}>Vous vouliez ouvrir une boutique ? Complétez votre profil vendeuse.</p>
            <Link to="/devenir-vendeuse" className="rounded-full px-6 py-2.5 text-sm font-semibold inline-block" style={{ background: "var(--season-primary)", color: "#15100E" }}>
              Configurer ma boutique
            </Link>
          </motion.div>
        )}

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-12">
          {LINKS.map((l, i) => {
            const Icon = l.icon;
            return (
              <motion.div key={l.href} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, delay: 0.05 * i }}>
                <Link
                  to={l.href}
                  className="flex flex-col items-center gap-2 p-5 rounded-xl border bg-white hover:shadow-md transition-shadow h-full"
                  style={{ borderColor: "color-mix(in srgb, var(--season-primary) 20%, transparent)" }}
                >
                  <Icon className="w-6 h-6" style={{ color: "var(--season-primary)" }} />
                  <span className="text-sm font-semibold" style={{ color: "var(--season-ink)" }}>{l.label}</span>
                  <span className="text-xs text-center" style={{ color: "var(--season-ink)", opacity: 0.55 }}>{l.desc}</span>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </Layout>
  );
}
