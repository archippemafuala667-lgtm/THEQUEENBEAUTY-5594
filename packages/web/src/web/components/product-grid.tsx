import { ProductCard } from "./product-card";
import type { Product } from "../types/product";

export function ProductGrid({ products, emptyMessage }: { products: Product[]; emptyMessage?: string }) {
  if (products.length === 0) {
    return (
      <div className="py-16 text-center text-[var(--season-ink)]/50 text-sm">
        {emptyMessage ?? "Aucun produit ne correspond à votre recherche pour le moment."}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5 md:gap-6">
      {products.map((p, i) => (
        <div key={p.id} className="queen-reveal" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
          <ProductCard product={p} />
        </div>
      ))}
    </div>
  );
}
