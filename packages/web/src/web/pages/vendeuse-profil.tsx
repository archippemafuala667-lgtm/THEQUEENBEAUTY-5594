import { useParams, Link } from "wouter";
import { MapPin, BadgeCheck, Phone, Mail } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { useSellerBySlug } from "../queries/sellers";
import { useProducts } from "../queries/products";
import { formatPrice } from "../lib/format";
import { ImagePlaceholder } from "../components/image-placeholder";

export default function VendeuseProfilPage() {
  const { slug } = useParams();
  const { data: seller, isLoading } = useSellerBySlug(slug ?? "");
  const { data: products } = useProducts();
  const sellerProducts = products?.filter((p) => p.sellerId === seller?.id) ?? [];

  if (isLoading) return null;
  if (!seller) {
    return (
      <Layout>
        <div className="max-w-lg mx-auto px-4 py-24 text-center">
          <p className="text-sm" style={{ color: "var(--season-ink)" }}>Boutique introuvable.</p>
          <Link to="/vendeuses" className="underline text-sm mt-2 inline-block">Voir toutes les boutiques</Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Seo title={seller.shopName} description={seller.description ?? "Boutique The Queen"} />
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-14">
        <div className="flex items-center gap-4 mb-3">
          <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border" style={{ borderColor: "var(--season-primary)" }}>
            <ImagePlaceholder imageUrl={seller.logoUrl ?? undefined} name={seller.shopName} />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl md:text-3xl flex items-center gap-2" style={{ color: "var(--season-ink)" }}>
              {seller.shopName} <BadgeCheck className="w-5 h-5" style={{ color: "var(--season-primary)" }} />
            </h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs mt-1 break-all" style={{ color: "var(--season-ink)", opacity: 0.6 }}>
              {seller.zone && <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {seller.zone}</span>}
              {seller.phone && <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {seller.phone}</span>}
              {seller.email && <span className="flex items-center gap-1"><Mail className="w-3 h-3" /> {seller.email}</span>}
            </div>
          </div>
        </div>
        {seller.description && <p className="text-sm max-w-2xl mb-10" style={{ color: "var(--season-ink)", opacity: 0.7 }}>{seller.description}</p>}

        <h2 className="font-display text-xl mb-4" style={{ color: "var(--season-ink)" }}>Produits ({sellerProducts.length})</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {sellerProducts.map((p) => (
            <Link key={p.id} to={`/produit/${p.id}`}>
              <div className="aspect-square rounded-lg overflow-hidden mb-2">
                <ImagePlaceholder imageUrl={p.imageUrl1 ?? undefined} category={p.category} name={p.name} />
              </div>
              <p className="text-xs font-medium truncate" style={{ color: "var(--season-ink)" }}>{p.name}</p>
              <p className="text-xs" style={{ color: "var(--season-primary)" }}>{formatPrice(p.price, p.priceLabel, p.currency)}</p>
            </Link>
          ))}
        </div>
      </div>
    </Layout>
  );
}
