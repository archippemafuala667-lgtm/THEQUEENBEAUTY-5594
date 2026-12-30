import { useParams, Link } from "wouter";
import { toUsd } from "@/lib/currency";
import { useState } from "react";
import { ShoppingBag, Star, Truck, ShieldCheck, Heart } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { ImagePlaceholder } from "../components/image-placeholder";
import { ProductGrid } from "../components/product-grid";
import { useProduct, useRelatedProducts } from "../queries/products";
import { formatPrice, tagsToArray } from "../lib/format";
import { useCart } from "../hooks/use-cart";
import { getCategory } from "../lib/categories";
import { useProductReviews, useCreateReview } from "../queries/reviews";
import { useFavoriteIds, useToggleFavorite } from "../queries/users";
import { useSellersList } from "../queries/sellers";
import { authClient } from "../lib/auth";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const productId = Number(id);
  const { data: product, isLoading } = useProduct(productId);
  const cart = useCart();
  const [activeImage, setActiveImage] = useState(0);
  const [size, setSize] = useState<string | undefined>(undefined);
  const [color, setColor] = useState<string | undefined>(undefined);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  const related = useRelatedProducts(productId, product?.category ?? "");
  const { data: session } = authClient.useSession();
  const { data: favoriteIds } = useFavoriteIds();
  const toggleFavorite = useToggleFavorite();
  const { data: reviews } = useProductReviews(productId);
  const createReview = useCreateReview(productId);
  const { data: sellersList } = useSellersList();
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);

  const seller = sellersList?.find((s) => s.id === (product as { sellerId?: number } | undefined)?.sellerId);
  const isFavorited = favoriteIds?.includes(productId) ?? false;

  if (isLoading) {
    return (
      <Layout>
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-20 text-center text-[var(--season-ink)]/50">
          Chargement...
        </div>
      </Layout>
    );
  }

  if (!product) {
    return (
      <Layout>
        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-20 text-center">
          <p className="text-[var(--season-ink)]/60">Produit introuvable.</p>
          <Link to="/" className="underline text-sm mt-2 inline-block">Retour à l'accueil</Link>
        </div>
      </Layout>
    );
  }

  const images = [product.imageUrl1, product.imageUrl2, product.imageUrl3].filter(Boolean) as string[];
  const sizes = tagsToArray(product.sizes);
  const colors = tagsToArray(product.colors);
  const stock = product.stock ?? 0;
  const outOfStock = stock <= 0;
  const maxQty = Math.max(1, Math.min(99, stock));
  const category = getCategory(product.category);

  const onAddToCart = () => {
    cart.add({
      productId: product.id,
      name: product.name,
      price: toUsd(product.price, product.currency),
      quantity,
      size,
      color,
      image: product.imageUrl1 ?? undefined,
    });
    setAdded(true);
    setTimeout(() => setAdded(false), 2000);
  };

  return (
    <Layout>
      <Seo title={product.name} description={product.shortDescription ?? product.name} />

      <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-8">
        <div className="text-xs text-[var(--season-ink)]/50 mb-6 flex gap-1.5 flex-wrap">
          <Link to="/" className="hover:underline">Accueil</Link>
          <span>/</span>
          {category && <Link to={category.path} className="hover:underline">{category.label}</Link>}
          <span>/</span>
          <span className="text-[var(--season-ink)]/80">{product.name}</span>
        </div>

        <div className="grid md:grid-cols-2 gap-10">
          {/* Gallery */}
          <div>
            <div className="aspect-square rounded-2xl overflow-hidden mb-3">
              <ImagePlaceholder category={product.category} imageUrl={images[activeImage]} name={product.name} iconClassName="w-16 h-16" />
            </div>
            <div className="flex gap-3">
              {[0, 1, 2].map((i) => (
                <button
                  key={i}
                  onClick={() => setActiveImage(i)}
                  className="w-16 h-16 rounded-lg overflow-hidden border-2"
                  style={{ borderColor: activeImage === i ? "var(--season-primary)" : "transparent" }}
                >
                  <ImagePlaceholder category={product.category} imageUrl={images[i]} name={product.name} iconClassName="w-5 h-5" />
                </button>
              ))}
            </div>
          </div>

          {/* Info */}
          <div>
            {product.brand && <p className="text-xs uppercase tracking-widest text-[var(--season-ink)]/50 mb-2">{product.brand}</p>}
            <div className="flex items-start justify-between gap-3">
              <h1 className="font-display text-2xl md:text-3xl" style={{ color: "var(--season-ink)" }}>{product.name}</h1>
              <button
                onClick={() => {
                  if (!session) return;
                  toggleFavorite.mutate({ productId: product.id });
                }}
                title={session ? (isFavorited ? "Retirer des favoris" : "Ajouter aux favoris") : "Connectez-vous pour ajouter aux favoris"}
                className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center border transition-colors"
                style={{ borderColor: "var(--season-primary)" }}
              >
                <Heart
                  className="w-4.5 h-4.5"
                  style={{
                    color: "var(--season-primary)",
                    fill: isFavorited ? "var(--season-primary)" : "none",
                  }}
                />
              </button>
            </div>

            <div className="flex items-center gap-1 mt-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className="w-3.5 h-3.5 fill-current"
                  style={{ color: "var(--season-primary)", opacity: reviews && reviews.length > 0 && i < Math.round(reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) ? 1 : 0.25 }}
                />
              ))}
              <span className="text-xs text-[var(--season-ink)]/50 ml-1">
                {reviews && reviews.length > 0 ? `(${reviews.length} avis)` : "(avis à venir)"}
              </span>
            </div>

            {seller && (
              <Link
                to={`/vendeuse/${seller.slug}`}
                className="mt-3 flex items-center gap-2 text-xs text-[var(--season-ink)]/70 hover:underline w-fit"
              >
                <span className="w-6 h-6 rounded-full overflow-hidden bg-[var(--season-primary)]/15 flex items-center justify-center shrink-0">
                  {seller.logoUrl ? (
                    <img src={seller.logoUrl} alt={seller.shopName} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[10px] font-semibold" style={{ color: "var(--season-primary)" }}>
                      {seller.shopName.slice(0, 1).toUpperCase()}
                    </span>
                  )}
                </span>
                Vendu par <span className="font-medium">{seller.shopName}</span>
                {seller.verificationStatus === "verified" && <ShieldCheck className="w-3.5 h-3.5" style={{ color: "var(--season-primary)" }} />}
              </Link>
            )}

            <p className="text-2xl font-semibold mt-4" style={{ color: "var(--season-primary)" }}>
              {formatPrice(product.price, product.priceLabel, product.currency)}
            </p>
            {product.packaging && <p className="text-sm text-[var(--season-ink)]/60 mt-1">{product.packaging}</p>}

            <p className="text-sm text-[var(--season-ink)]/70 mt-5 leading-relaxed">
              {product.shortDescription}
            </p>

            {sizes.length > 0 && (
              <div className="mt-6">
                <p className="text-xs uppercase tracking-wider text-[var(--season-ink)]/50 mb-2">Taille</p>
                <div className="flex gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSize(s)}
                      className="w-10 h-10 rounded-full border text-xs flex items-center justify-center"
                      style={{
                        borderColor: "var(--season-primary)",
                        background: size === s ? "var(--season-primary)" : "transparent",
                        color: "var(--season-ink)",
                      }}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {colors.length > 0 && (
              <div className="mt-5">
                <p className="text-xs uppercase tracking-wider text-[var(--season-ink)]/50 mb-2">Couleur</p>
                <div className="flex gap-2">
                  {colors.map((c) => (
                    <button
                      key={c}
                      onClick={() => setColor(c)}
                      className="px-4 py-1.5 rounded-full border text-xs capitalize"
                      style={{
                        borderColor: "var(--season-primary)",
                        background: color === c ? "var(--season-primary)" : "transparent",
                        color: "var(--season-ink)",
                      }}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 flex items-center gap-4">
              <p className="text-xs uppercase tracking-wider text-[var(--season-ink)]/50">Quantité</p>
              <div className="flex items-center border rounded-full" style={{ borderColor: "var(--season-primary)" }}>
                <button onClick={() => setQuantity((q) => Math.max(1, q - 1))} className="w-8 h-8 text-sm">−</button>
                <span className="w-8 text-center text-sm">{quantity}</span>
                <button aria-label="Augmenter la quantité" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} className="w-8 h-8 text-sm">+</button>
              </div>
              <span className="text-xs" style={{ color: outOfStock ? "#9b1c31" : stock <= 5 ? "#a15c00" : "#2f7d4f" }}>
                {outOfStock ? "Rupture de stock" : stock <= 5 ? `Plus que ${stock} en stock` : "En stock"}
              </span>
            </div>

            <button
              onClick={onAddToCart}
              disabled={outOfStock}
              className="mt-7 disabled:opacity-50 disabled:cursor-not-allowed w-full md:w-auto flex items-center justify-center gap-2 rounded-full px-8 py-3.5 text-sm font-semibold"
              style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
            >
              <ShoppingBag className="w-4 h-4" />
              {outOfStock ? "Indisponible" : added ? "Ajouté au panier ✓" : "Ajouter au panier"}
            </button>

            <div className="mt-8 pt-6 border-t border-[var(--season-primary)]/15 space-y-3 text-xs text-[var(--season-ink)]/60">
              <p className="flex items-center gap-2"><Truck className="w-4 h-4" /> Livraison à Kinshasa et environs</p>
              <p className="flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> Paiement par Mobile Money, vérifié manuellement</p>
            </div>
          </div>
        </div>

        {product.longDescription && (
          <div className="mt-16 max-w-3xl">
            <h2 className="font-display text-xl mb-3" style={{ color: "var(--season-ink)" }}>Description</h2>
            <p className="text-sm text-[var(--season-ink)]/70 leading-relaxed">{product.longDescription}</p>
          </div>
        )}

        {/* Reviews */}
        <div className="mt-14">
          <h2 className="font-display text-xl mb-4" style={{ color: "var(--season-ink)" }}>Avis clients</h2>

          {reviews && reviews.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-4">
              {reviews.map((r) => (
                <div key={r.id} className="p-4 rounded-xl bg-white border border-[var(--season-primary)]/15">
                  <div className="flex items-center gap-1 mb-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-3 h-3 fill-current"
                        style={{ color: "var(--season-primary)", opacity: i < r.rating ? 1 : 0.25 }}
                      />
                    ))}
                  </div>
                  {r.comment && <p className="text-xs text-[var(--season-ink)]/70">{r.comment}</p>}
                  <p className="text-xs mt-2 font-medium" style={{ color: "var(--season-ink)" }}>{r.userName}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[var(--season-ink)]/50 italic mb-4">Aucun avis pour le moment — soyez la première à donner votre avis.</p>
          )}

          <div className="mt-8 max-w-md p-5 rounded-xl bg-white border border-[var(--season-primary)]/15">
            {!session ? (
              <p className="text-xs text-[var(--season-ink)]/60">
                <Link to="/connexion" className="underline font-medium">Connectez-vous</Link> pour laisser un avis.
              </p>
            ) : (
              <>
                <p className="text-xs uppercase tracking-wider text-[var(--season-ink)]/50 mb-3">Laisser un avis</p>
                <div className="flex items-center gap-1 mb-3">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <button key={i} type="button" aria-label={`${i + 1} étoile${i ? "s" : ""}`} aria-pressed={i < reviewRating} onClick={() => setReviewRating(i + 1)}>
                      <Star
                        className="w-5 h-5 fill-current"
                        style={{ color: "var(--season-primary)", opacity: i < reviewRating ? 1 : 0.25 }}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  aria-label="Votre commentaire"
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder="Votre commentaire (optionnel)"
                  className="w-full rounded-lg border border-[var(--season-primary)]/25 px-3 py-2 text-sm mb-3 outline-none focus:border-[var(--season-primary)]"
                />
                {reviewError && <p className="text-xs text-red-600 mb-2">{reviewError}</p>}
                <button
                  onClick={() => {
                    setReviewError(null);
                    createReview.mutate(
                      { productId: product.id, rating: reviewRating, comment: reviewComment || undefined },
                      {
                        onSuccess: () => setReviewComment(""),
                        onError: (err: unknown) => setReviewError(err instanceof Error ? err.message : "Une erreur est survenue."),
                      },
                    );
                  }}
                  disabled={createReview.isPending}
                  className="rounded-full px-6 py-2 text-xs font-semibold disabled:opacity-50"
                  style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
                >
                  {createReview.isPending ? "Envoi..." : "Envoyer mon avis"}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Related */}
        {related.data && related.data.length > 0 && (
          <div className="mt-16">
            <h2 className="font-display text-xl mb-5" style={{ color: "var(--season-ink)" }}>Vous aimerez aussi</h2>
            <ProductGrid products={related.data} />
          </div>
        )}
      </div>
    </Layout>
  );
}
