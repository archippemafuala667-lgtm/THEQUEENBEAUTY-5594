import { Link } from "wouter";
import { Store, MapPin, BadgeCheck } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { useSellersList } from "../queries/sellers";
import { ImagePlaceholder } from "../components/image-placeholder";
import { CATEGORIES } from "../lib/categories";

export default function VendeusesPage() {
  const { data: sellers, isLoading } = useSellersList();

  return (
    <Layout>
      <Seo title="Nos vendeuses" description="Découvrez les boutiques vérifiées du marketplace The Queen." />
      <div className="max-w-6xl mx-auto px-4 md:px-8 py-14">
        <div className="mb-10">
          <Store className="w-8 h-8 mb-3" style={{ color: "var(--season-primary)" }} />
          <h1 className="font-display text-3xl md:text-4xl mb-2" style={{ color: "var(--season-ink)" }}>Nos vendeuses</h1>
          <p className="text-sm max-w-lg" style={{ color: "var(--season-ink)", opacity: 0.65 }}>
            Chaque boutique du marketplace The Queen est vérifiée par notre équipe avant publication.
          </p>
        </div>

        {isLoading && <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.55 }}>Chargement...</p>}
        {!isLoading && !sellers?.length && (
          <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.55 }}>Aucune boutique vérifiée pour le moment — revenez bientôt !</p>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {sellers?.map((s) => (
            <Link
              key={s.id}
              to={`/vendeuse/${s.slug}`}
              className="p-5 rounded-xl border bg-white hover:shadow-md transition-shadow"
              style={{ borderColor: "color-mix(in srgb, var(--season-primary) 18%, transparent)" }}
            >
              <div className="flex items-center gap-3 mb-3">
                <div className="w-12 h-12 rounded-full overflow-hidden shrink-0 border" style={{ borderColor: "var(--season-primary)" }}>
                  <ImagePlaceholder imageUrl={s.logoUrl ?? undefined} name={s.shopName} />
                </div>
                <div>
                  <p className="font-semibold text-sm flex items-center gap-1" style={{ color: "var(--season-ink)" }}>
                    {s.shopName} <BadgeCheck className="w-3.5 h-3.5" style={{ color: "var(--season-primary)" }} />
                  </p>
                  {s.zone && (
                    <p className="text-xs flex items-center gap-1" style={{ color: "var(--season-ink)", opacity: 0.55 }}>
                      <MapPin className="w-3 h-3" /> {s.zone}
                    </p>
                  )}
                </div>
              </div>
              {s.description && <p className="text-xs line-clamp-2" style={{ color: "var(--season-ink)", opacity: 0.6 }}>{s.description}</p>}
              {s.categories && (
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {s.categories.split(",").filter(Boolean).map((slug: string) => {
                    const cat = CATEGORIES.find((c) => c.slug === slug);
                    return cat ? (
                      <span key={slug} className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: "var(--season-primary-light)", color: "#15100E" }}>
                        {cat.label}
                      </span>
                    ) : null;
                  })}
                </div>
              )}
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
