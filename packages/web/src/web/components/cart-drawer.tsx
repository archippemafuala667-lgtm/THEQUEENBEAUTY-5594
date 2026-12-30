import { Link } from "wouter";
import { X, Minus, Plus, Trash2 } from "lucide-react";
import { useCart, keyOf } from "../hooks/use-cart";
import { ImagePlaceholder } from "./image-placeholder";

export function CartDrawer() {
  const cart = useCart();

  return (
    <>
      {cart.isOpen && (
        <button
          type="button"
          aria-label="Fermer le panier"
          className="fixed inset-0 bg-black/40 z-[60] cursor-default"
          onClick={cart.close}
        />
      )}
      <aside
        className={`fixed top-0 right-0 h-full w-full sm:w-[420px] bg-[var(--season-bg)] z-[70] shadow-2xl transition-transform duration-300 flex flex-col ${
          cart.isOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--season-primary)]/20">
          <h3 className="font-display text-lg" style={{ color: "var(--season-ink)" }}>
            Votre panier ({cart.count})
          </h3>
          <button onClick={cart.close} aria-label="Fermer" style={{ color: "var(--season-ink)" }}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.items.length === 0 && (
            <p className="text-sm text-[var(--season-ink)]/60 mt-8 text-center">Votre panier est vide.</p>
          )}
          {cart.items.map((item) => {
            const k = keyOf(item);
            return (
              <div key={k} className="flex gap-3 items-start">
                <div className="w-16 h-16 rounded-md overflow-hidden shrink-0">
                  <ImagePlaceholder imageUrl={item.image} name={item.name} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: "var(--season-ink)" }}>{item.name}</p>
                  {(item.size || item.color) && (
                    <p className="text-xs text-[var(--season-ink)]/50">
                      {[item.size, item.color].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-1.5">
                    <button aria-label="Diminuer la quantité"
                      onClick={() => cart.updateQuantity(k, item.quantity - 1)}
                      className="w-6 h-6 rounded-full border border-[var(--season-primary)]/40 flex items-center justify-center"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="text-sm w-4 text-center">{item.quantity}</span>
                    <button aria-label="Augmenter la quantité"
                      onClick={() => cart.updateQuantity(k, item.quantity + 1)}
                      className="w-6 h-6 rounded-full border border-[var(--season-primary)]/40 flex items-center justify-center"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-semibold" style={{ color: "var(--season-ink)" }}>
                    ${(item.price * item.quantity).toFixed(2)}
                  </p>
                  <button aria-label="Retirer du panier" onClick={() => cart.remove(k)} className="mt-2 text-[var(--season-ink)]/40 hover:text-red-500">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {cart.items.length > 0 && (
          <div className="px-5 py-4 border-t border-[var(--season-primary)]/20 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-[var(--season-ink)]/70">Sous-total</span>
              <span className="font-semibold" style={{ color: "var(--season-ink)" }}>${cart.subtotal.toFixed(2)}</span>
            </div>
            <Link
              to="/panier"
              onClick={cart.close}
              className="block text-center w-full rounded-full py-3 text-sm font-semibold"
              style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
            >
              Voir le panier &amp; commander
            </Link>
          </div>
        )}
      </aside>
    </>
  );
}
