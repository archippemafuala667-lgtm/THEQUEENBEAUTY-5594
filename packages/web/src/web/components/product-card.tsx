import { Link } from "wouter";
import { toUsd } from "@/lib/currency";
import { ShoppingBag } from "lucide-react";
import { ImagePlaceholder } from "./image-placeholder";
import type { Product } from "../types/product";
import { formatPrice, tagsToArray } from "../lib/format";
import { useCart } from "../hooks/use-cart";

export function ProductCard({ product }: { product: Product }) {
  const cart = useCart();
  const tags = tagsToArray(product.tags).slice(0, 1);

  const addToCart = (e: React.MouseEvent) => {
    e.preventDefault();
    cart.add({
      productId: product.id,
      name: product.name,
      price: toUsd(product.price, product.currency),
      quantity: 1,
      image: product.imageUrl1 ?? undefined,
    });
  };

  return (
    <Link to={`/produit/${product.id}`} className="group block">
      <div className="relative aspect-[4/5] rounded-xl overflow-hidden clip-corner bg-white">
        <ImagePlaceholder category={product.category} imageUrl={product.imageUrl1} name={product.name} />
        {tags[0] && (
          <span
            className="absolute top-3 left-3 text-[10px] uppercase tracking-wider px-2.5 py-1 rounded-full backdrop-blur-sm"
            style={{ background: "color-mix(in srgb, var(--season-primary) 85%, transparent)", color: "#fff" }}
          >
            {tags[0]}
          </span>
        )}
        {product.packaging && (
          <span className="absolute bottom-3 left-3 text-[10px] px-2.5 py-1 rounded-full bg-black/60 text-white">
            {product.packaging}
          </span>
        )}
        <button
          onClick={addToCart}
          aria-label="Ajouter au panier"
          className="absolute bottom-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-md opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0 transition-all"
          style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
        >
          <ShoppingBag className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium truncate group-hover:underline" style={{ color: "var(--season-ink)" }}>
            {product.name}
          </p>
          {product.brand && <p className="text-xs text-[var(--season-ink)]/50">{product.brand}</p>}
        </div>
        <p className="text-sm font-semibold shrink-0" style={{ color: "var(--season-primary)" }}>
          {formatPrice(product.price, product.priceLabel, product.currency)}
        </p>
      </div>
      <button
        onClick={addToCart}
        className="mt-2 w-full text-xs font-medium py-2 rounded-full border transition-colors sm:hidden"
        style={{ borderColor: "var(--season-primary)", color: "var(--season-ink)" }}
      >
        Ajouter au panier
      </button>
    </Link>
  );
}
