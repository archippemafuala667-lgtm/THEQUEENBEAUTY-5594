import { useState, useEffect } from "react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { ProductGrid } from "../components/product-grid";
import { useProducts } from "../queries/products";

export default function SearchPage() {
  const [query, setQuery] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") ?? "");
  }, []);

  const { data: products, isLoading } = useProducts({ search: query || undefined });

  return (
    <Layout>
      <Seo title={`Recherche : ${query}`} description={`Résultats de recherche pour "${query}" sur The Queen.`} />
      <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-10">
        <h1 className="font-display text-2xl md:text-3xl mb-2" style={{ color: "var(--season-ink)" }}>
          Résultats pour « {query} »
        </h1>
        <p className="text-sm text-[var(--season-ink)]/50 mb-8">
          {isLoading ? "Recherche..." : `${products?.length ?? 0} produit(s) trouvé(s)`}
        </p>
        {isLoading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] rounded-xl bg-white/60 animate-pulse" />
            ))}
          </div>
        ) : (
          <ProductGrid products={products ?? []} />
        )}
      </div>
    </Layout>
  );
}
