import { Link } from "wouter";
import { ArrowRight, Store, UserPlus, Sparkle } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { SeasonBanner } from "../components/season-banner";
import { ProductGrid } from "../components/product-grid";
import { CATEGORIES } from "../lib/categories";
import { useFeaturedProducts, useProducts } from "../queries/products";
import { useSeason } from "../hooks/use-season";
import { ImagePlaceholder } from "../components/image-placeholder";
import { authClient } from "../lib/auth";

export default function Index() {
  const season = useSeason();
  const featured = useFeaturedProducts();
  const all = useProducts();
  const { data: session } = authClient.useSession();

  const bestSellers = (all.data ?? []).slice(0, 8);

  return (
    <Layout>
      <Seo
        title="Accueil"
        description="The Queen : le marketplace premium de beauté, maquillage, pâtisserie, accessoires et cadeaux. Boutique en ligne élégante avec livraison à Kinshasa."
      />

      {/* Hero */}
      <section className="relative overflow-hidden mx-4 md:mx-8 mt-4 md:mt-6 rounded-2xl md:rounded-3xl bg-[var(--season-bg)]">
        <div className="grid md:grid-cols-2 items-stretch">
          <div className="relative px-6 md:px-12 py-14 md:py-20 flex flex-col justify-center order-2 md:order-1">
            <span
              className="queen-reveal inline-block text-xs uppercase tracking-[0.25em] px-3 py-1.5 rounded-full mb-5 w-fit"
              style={{ background: "var(--season-primary)", color: "#fff" }}
            >
              Marketplace premium
            </span>
            <h1
              className="queen-reveal font-display text-4xl sm:text-5xl md:text-6xl leading-[1.05] text-balance"
              style={{ color: "var(--season-ink)", animationDelay: "80ms" }}
            >
              Bienvenue dans <span style={{ color: "var(--season-primary)" }}>The Queen</span>
            </h1>
            <p
              className="queen-reveal mt-5 text-sm md:text-lg max-w-lg"
              style={{ color: "var(--season-ink)", opacity: 0.75, animationDelay: "160ms" }}
            >
              Beauté, maquillage, pâtisserie, accessoires et cadeaux — la reine en toi mérite un marketplace à sa hauteur. Des vendeuses vérifiées, une sélection élégante, une expérience pensée pour chaque femme.
            </p>
            <div className="queen-reveal mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
              <Link
                to="/parfums"
                className="rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 transition-transform hover:scale-[1.03]"
                style={{ background: "var(--season-ink-strong)", color: "#fff" }}
              >
                Découvrir les produits <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/vendeuses"
                className="rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 border transition-transform hover:scale-[1.03]"
                style={{ borderColor: "var(--season-primary)", color: "var(--season-ink)" }}
              >
                <Store className="w-4 h-4" /> Explorer les vendeurs
              </Link>
              <Link
                to="/devenir-vendeuse"
                className="rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 border transition-transform hover:scale-[1.03]"
                style={{ borderColor: "var(--season-primary)", color: "var(--season-ink)" }}
              >
                <Sparkle className="w-4 h-4" /> Devenir vendeur/vendeuse
              </Link>
              {!session && (
                <Link
                  to="/inscription"
                  className="rounded-full px-6 py-3 text-sm font-semibold inline-flex items-center gap-2 transition-transform hover:scale-[1.03]"
                  style={{ background: "var(--season-primary)", color: "#15100E" }}
                >
                  <UserPlus className="w-4 h-4" /> Créer un compte
                </Link>
              )}
            </div>
          </div>

          <div className="relative order-1 md:order-2 min-h-[320px] md:min-h-[560px] overflow-hidden">
            <img
              src="/images/hero/hero-woman.png"
              alt="Cliente The Queen élégante en tailleur ivoire, sourire éclatant, tenant un sac à main doré"
              className="queen-reveal absolute inset-0 w-full h-full object-cover"
              style={{ animationDelay: "60ms" }}
            />
            <div
              className="absolute inset-0"
              style={{ background: "linear-gradient(180deg, transparent 55%, color-mix(in srgb, var(--season-ink-strong) 55%, transparent) 100%)" }}
            />
            <div className="absolute bottom-5 left-5 right-5 flex items-center justify-between">
              <span className="font-display text-2xl md:text-3xl tracking-wide text-white drop-shadow">
                The <span style={{ color: "var(--season-primary)" }}>Queen</span>
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-white/80">Édition premium</span>
            </div>
          </div>
        </div>
      </section>

      {/* Diversity gallery */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-8 mt-16 md:mt-20">
        <div className="flex items-end justify-between mb-6">
          <div>
            <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "var(--season-primary)" }}>
              Chaque reine est unique
            </p>
            <h2 className="font-display text-2xl md:text-3xl" style={{ color: "var(--season-ink)" }}>
              Une communauté aussi diverse que radieuse
            </h2>
          </div>
        </div>
        <div className="queen-reveal rounded-3xl overflow-hidden bg-white aspect-[16/9] shadow-sm">
          <img
            src="/images/hero/community-poster-v2.jpg"
            alt="Cinq clientes The Queen réunies, de teints et de styles différents : streetwear avec bomber noir, tenue en pagne, ensemble champagne, blazer doré et robe de soirée bordeaux"
            className="w-full h-full object-cover"
            loading="lazy"
          />
        </div>
      </section>

      <SeasonBanner />

      {/* Category tiles */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-8 mt-16 md:mt-20">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-display text-2xl md:text-3xl" style={{ color: "var(--season-ink)" }}>
            Nos univers
          </h2>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {CATEGORIES.map((c) => {
            return (
              <Link key={c.slug} to={c.path} className="group">
                <div className="aspect-square rounded-2xl overflow-hidden relative bg-white border border-[var(--season-primary)]/20">
                  <ImagePlaceholder category={c.slug} name={c.label} iconClassName="w-10 h-10" />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors" />
                </div>
                <p className="mt-3 text-sm font-medium flex items-center gap-1" style={{ color: "var(--season-ink)" }}>
                  {c.label}
                  <ArrowRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity" />
                </p>
                <p className="text-xs text-[var(--season-ink)]/50 mt-0.5 line-clamp-2">{c.description}</p>
              </Link>
            );
          })}
        </div>
      </section>


      {/* Featured / seasonal spotlight */}
      {featured.data && featured.data.length > 0 && (
        <section className="max-w-[1280px] mx-auto px-4 md:px-8 mt-16 md:mt-20">
          <div className="flex items-end justify-between mb-6">
            <div>
              <p className="text-xs uppercase tracking-widest mb-1" style={{ color: "var(--season-primary)" }}>
                {season.eyebrow}
              </p>
              <h2 className="font-display text-2xl md:text-3xl" style={{ color: "var(--season-ink)" }}>
                Sélection du moment
              </h2>
            </div>
          </div>
          <ProductGrid products={featured.data} />
        </section>
      )}

      {/* Best sellers */}
      <section className="max-w-[1280px] mx-auto px-4 md:px-8 mt-16 md:mt-24 mb-20">
        <div className="flex items-end justify-between mb-6">
          <h2 className="font-display text-2xl md:text-3xl" style={{ color: "var(--season-ink)" }}>
            Nouveautés
          </h2>
          <Link to="/parfums" className="text-sm underline" style={{ color: "var(--season-ink)" }}>
            Tout voir
          </Link>
        </div>
        {all.isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-xl bg-white/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <ProductGrid products={bestSellers} />
        )}
      </section>

      {/* Trust / info strip */}
      <section className="bg-white border-t border-b border-[var(--season-primary)]/15">
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            ["Paiement Mobile Money", "Un numéro officiel par catégorie, paiement vérifié"],
            ["Livraison Kinshasa", "Suivi de commande et remise en main propre"],
            ["Fait avec soin", "Sélection curatée, qualité vérifiée"],
            ["Support WhatsApp", "Réponse rapide à toutes vos questions"],
          ].map(([title, desc]) => (
            <div key={title}>
              <p className="font-display text-sm md:text-base mb-1" style={{ color: "var(--season-ink)" }}>{title}</p>
              <p className="text-xs text-[var(--season-ink)]/55">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </Layout>
  );
}
