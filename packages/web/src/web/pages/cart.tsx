import { useMemo, useState } from "react";
import { Link } from "wouter";
import { Minus, Plus, Trash2, Clock, Smartphone } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { ImagePlaceholder } from "../components/image-placeholder";
import { useCart, keyOf } from "../hooks/use-cart";
import { useShippingFee } from "../queries/settings";
import { useCreateOrder, usePaymentPlan } from "../queries/orders";
import { ManualPayment, type PlanGroup } from "../components/manual-payment";
import { formatPhone, whatsappLink } from "../lib/whatsapp";

type Step = "cart" | "info" | "delivery" | "summary" | "done";

const DELIVERY_METHODS = [
  { id: "livraison", label: "Livraison à domicile (Kinshasa)" },
  { id: "retrait", label: "Retrait en boutique" },
];


export default function CartPage() {
  const cart = useCart();
  const { data: shippingFee = 5 } = useShippingFee();
  const createOrder = useCreateOrder();

  const [step, setStep] = useState<Step>("cart");
  const [customer, setCustomer] = useState({ name: "", email: "", phone: "", address: "", city: "Kinshasa" });
  const [deliveryMethod, setDeliveryMethod] = useState("livraison");
  const [references, setReferences] = useState<Record<string, string>>({});
  const [donePlan, setDonePlan] = useState<PlanGroup[]>([]);
  const [orderNumber, setOrderNumber] = useState<string | null>(null);
  const [txRef, setTxRef] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Generated once per checkout session — sent with the order so a double-click or
  // network retry on "Confirmer la commande" can never create two orders/charges.
  const idempotencyKey = useMemo(
    () => `web-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cart.items.length === 0], // regenerate once cart is cleared, for the next checkout
  );

  const planQuery = usePaymentPlan(
    cart.items.map((i) => ({ productId: i.productId, qty: i.quantity })),
    deliveryMethod,
  );
  const groups = (planQuery.data?.groups ?? []) as PlanGroup[];
  const shipping = planQuery.data?.shippingFee ?? (deliveryMethod === "retrait" ? 0 : shippingFee);
  const total = planQuery.data?.total ?? cart.subtotal + shipping;

  const steps: { id: Step; label: string }[] = [
    { id: "cart", label: "Panier" },
    { id: "info", label: "Identification" },
    { id: "delivery", label: "Livraison & Paiement" },
    { id: "summary", label: "Récapitulatif" },
  ];

  const placeOrder = () => {
    setErrorMsg(null);
    if (groups.length === 0) return setErrorMsg("Impossible de déterminer le numéro de paiement. Actualisez la page.");
    const missing = groups.find((g) => (references[g.key] ?? "").trim().length < 4);
    if (missing) {
      return setErrorMsg(`Après votre transfert, saisissez votre numéro d'expéditeur ou l'ID de transaction pour « ${missing.label} ».`);
    }
    createOrder.mutate(
      {
        idempotencyKey,
        customerName: customer.name,
        customerEmail: customer.email,
        customerPhone: customer.phone,
        shippingAddress: customer.address,
        city: customer.city,
        deliveryMethod,
        paymentMethod: "mobile_money" as const,
        payments: groups.map((g) => ({ accountKey: g.key as never, reference: (references[g.key] ?? "").trim() })),
        items: cart.items.map((item) => ({
          productId: item.productId,
          name: item.name,
          price: item.price,
          qty: item.quantity,
          size: item.size,
          color: item.color,
          image: item.image,
        })),
      },
      {
        onSuccess: (result) => {
          setOrderNumber(result?.order?.orderNumber ?? null);
          setTxRef(result?.transaction?.transactionRef ?? null);
          setDonePlan(groups);
          cart.clear();
          setStep("done");
        },
        onError: (err: unknown) => {
          setErrorMsg(err instanceof Error ? err.message : "Une erreur est survenue, réessayez.");
        },
      },
    );
  };

  if (step === "done") {
    return (
      <Layout>
        <Seo title="Commande reçue" description="Votre commande est en attente de vérification du paiement." />
        <div className="max-w-lg mx-auto px-4 py-20 text-center">
          <Clock className="w-14 h-14 mx-auto mb-4" style={{ color: "var(--season-primary)" }} />
          <h1 className="font-display text-2xl mb-2" style={{ color: "var(--season-ink)" }}>Merci, commande reçue !</h1>
          <p className="inline-block text-xs font-semibold rounded-full px-3 py-1 mb-4" style={{ background: "var(--season-primary-light)", color: "#15100E" }}>
            Statut : En attente de vérification
          </p>
          <p className="text-sm text-[var(--season-ink)]/70 mb-1">
            Commande <strong>{orderNumber ?? "—"}</strong>. Nous vérifions votre transfert Mobile Money ; vous serez prévenue par e-mail dès qu'il est confirmé.
          </p>
          {txRef && <p className="text-xs text-[var(--season-ink)]/40 mb-4">Référence : {txRef}</p>}
          <div className="text-left mt-6 space-y-3">
            {donePlan.map((g) => (
              <div key={g.key} className="p-4 rounded-xl bg-white border text-sm flex flex-wrap items-center justify-between gap-2" style={{ borderColor: "var(--season-primary)", color: "var(--season-ink-strong)" }}>
                <span>
                  {g.label} · <strong>${g.amount.toFixed(2)}</strong> vers <strong>{formatPhone(g.number)}</strong>
                </span>
                <a
                  href={whatsappLink(g.number, `Bonjour The Queen, voici ma preuve de paiement pour la commande ${orderNumber ?? ""} (${g.amount.toFixed(2)} $).`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs underline"
                >
                  Envoyer la preuve sur WhatsApp
                </a>
              </div>
            ))}
          </div>
          <Link to="/compte" className="mt-8 rounded-full px-7 py-3 text-sm font-semibold inline-block" style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}>
            Voir mes commandes
          </Link>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <Seo title="Panier & Paiement" description="Finalisez votre commande sur The Queen." />

      <div className="max-w-[1100px] mx-auto px-4 md:px-8 py-10">
        {/* Stepper */}
        <div className="flex items-center gap-2 md:gap-4 mb-10 overflow-x-auto">
          {steps.map((s, i) => (
            <div key={s.id} className="flex items-center gap-2 shrink-0">
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold"
                style={{
                  background: steps.findIndex((x) => x.id === step) >= i ? "var(--season-primary)" : "transparent",
                  border: "1px solid var(--season-primary)",
                  color: "var(--season-ink)",
                }}
              >
                {i + 1}
              </div>
              <span className="text-xs md:text-sm" style={{ color: "var(--season-ink)" }}>{s.label}</span>
              {i < steps.length - 1 && <div className="w-6 md:w-10 h-px bg-[var(--season-primary)]/30" />}
            </div>
          ))}
        </div>

        {step === "cart" && (
          <div className="grid md:grid-cols-3 gap-10">
            <div className="md:col-span-2 space-y-4">
              {cart.items.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-sm text-[var(--season-ink)]/50 mb-4">Votre panier est vide.</p>
                  <Link to="/" className="underline text-sm" style={{ color: "var(--season-ink)" }}>Continuer mes achats</Link>
                </div>
              ) : (
                cart.items.map((item) => {
                  const k = keyOf(item);
                  return (
                    <div key={k} className="flex gap-4 items-center bg-white rounded-xl p-4 border border-[var(--season-primary)]/15">
                      <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0">
                        <ImagePlaceholder imageUrl={item.image} name={item.name} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm" style={{ color: "var(--season-ink-strong)" }}>{item.name}</p>
                        {(item.size || item.color) && (
                          <p className="text-xs text-[var(--season-ink-strong)]/50">{[item.size, item.color].filter(Boolean).join(" · ")}</p>
                        )}
                        <div className="flex items-center gap-2 mt-2">
                          <button aria-label="Diminuer la quantité" onClick={() => cart.updateQuantity(k, item.quantity - 1)} className="w-7 h-7 rounded-full border flex items-center justify-center" style={{ borderColor: "var(--season-primary)" }}>
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-5 text-center text-sm">{item.quantity}</span>
                          <button aria-label="Augmenter la quantité" onClick={() => cart.updateQuantity(k, item.quantity + 1)} className="w-7 h-7 rounded-full border flex items-center justify-center" style={{ borderColor: "var(--season-primary)" }}>
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-semibold text-sm" style={{ color: "var(--season-ink-strong)" }}>${(item.price * item.quantity).toFixed(2)}</p>
                        <button aria-label="Retirer du panier" onClick={() => cart.remove(k)} className="mt-2 text-[var(--season-ink-strong)]/40 hover:text-red-500">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {cart.items.length > 0 && <OrderSummary subtotal={planQuery.data?.subtotal ?? cart.subtotal} shipping={shipping} total={total} />}

            {cart.items.length > 0 && (
              <div className="md:col-span-3 flex justify-end">
                <button
                  onClick={() => setStep("info")}
                  className="rounded-full px-8 py-3.5 text-sm font-semibold"
                  style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
                >
                  Continuer
                </button>
              </div>
            )}
          </div>
        )}

        {step === "info" && (
          <div className="grid md:grid-cols-3 gap-10">
            <div className="md:col-span-2 space-y-4">
              <h2 className="font-display text-xl mb-2" style={{ color: "var(--season-ink)" }}>Vos informations</h2>
              <input
                required
                aria-label="Nom complet"
                placeholder="Nom complet"
                value={customer.name}
                onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none"
              />
              <input
                required
                type="email"
                aria-label="Email"
                placeholder="Email"
                value={customer.email}
                onChange={(e) => setCustomer({ ...customer, email: e.target.value })}
                className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none"
              />
              <input
                required
                aria-label="Téléphone"
                placeholder="Téléphone"
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none"
              />
              <input
                aria-label="Adresse de livraison"
                placeholder="Adresse de livraison"
                value={customer.address}
                onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none"
              />
              <input
                aria-label="Ville"
                placeholder="Ville"
                value={customer.city}
                onChange={(e) => setCustomer({ ...customer, city: e.target.value })}
                className="w-full border border-[var(--season-primary)]/30 rounded-lg px-4 py-3 text-sm outline-none"
              />
              <div className="flex justify-between pt-2">
                <button onClick={() => setStep("cart")} className="text-sm underline" style={{ color: "var(--season-ink)" }}>Retour</button>
                <button
                  onClick={() => setStep("delivery")}
                  disabled={!customer.name || !customer.email || !customer.phone}
                  className="rounded-full px-8 py-3 text-sm font-semibold disabled:opacity-50"
                  style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
                >
                  Continuer
                </button>
              </div>
            </div>
            <OrderSummary subtotal={planQuery.data?.subtotal ?? cart.subtotal} shipping={shipping} total={total} />
          </div>
        )}

        {step === "delivery" && (
          <div className="grid md:grid-cols-3 gap-10">
            <div className="md:col-span-2 space-y-8">
              <div>
                <h2 className="font-display text-xl mb-3" style={{ color: "var(--season-ink)" }}>Mode de livraison</h2>
                <div className="space-y-2">
                  {DELIVERY_METHODS.map((m) => (
                    <label key={m.id} className="flex items-center gap-3 p-3 rounded-lg border cursor-pointer" style={{ borderColor: deliveryMethod === m.id ? "var(--season-primary)" : "rgba(0,0,0,0.1)" }}>
                      <input type="radio" aria-label={m.label} name="delivery" checked={deliveryMethod === m.id} onChange={() => setDeliveryMethod(m.id)} />
                      <span className="text-sm" style={{ color: "var(--season-ink)" }}>{m.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <h2 className="font-display text-xl mb-3" style={{ color: "var(--season-ink)" }}>Mode de paiement</h2>
                <p className="flex items-center gap-2 text-sm mb-3" style={{ color: "var(--season-ink)" }}>
                  <Smartphone className="w-4 h-4" style={{ color: "var(--season-primary)" }} />
                  Mobile Money — paiement manuel (Orange Money, M-Pesa, Airtel Money)
                </p>
                {planQuery.isLoading ? (
                  <p className="text-sm opacity-60" style={{ color: "var(--season-ink)" }}>Chargement des numéros de paiement…</p>
                ) : planQuery.isError ? (
                  <p className="text-sm text-red-600">Impossible de charger les numéros de paiement. Actualisez la page.</p>
                ) : (
                  <ManualPayment groups={groups} />
                )}
                <Link to="/paiement-securise" className="text-xs underline mt-3 inline-block" style={{ color: "var(--season-ink)" }}>
                  Comment payer par Mobile Money ?
                </Link>
              </div>

              <div className="flex justify-between pt-2">
                <button onClick={() => setStep("info")} className="text-sm underline" style={{ color: "var(--season-ink)" }}>Retour</button>
                <button
                  onClick={() => setStep("summary")}
                  className="rounded-full px-8 py-3 text-sm font-semibold"
                  style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
                >
                  Continuer
                </button>
              </div>
            </div>
            <OrderSummary subtotal={planQuery.data?.subtotal ?? cart.subtotal} shipping={shipping} total={total} />
          </div>
        )}

        {step === "summary" && (
          <div className="grid md:grid-cols-3 gap-10">
            <div className="md:col-span-2 space-y-6">
              <h2 className="font-display text-xl" style={{ color: "var(--season-ink)" }}>Récapitulatif de la commande</h2>

              <div className="p-4 rounded-xl bg-white border border-[var(--season-primary)]/15 text-sm space-y-1" style={{ color: "var(--season-ink-strong)" }}>
                <p><strong>Client :</strong> {customer.name}</p>
                <p><strong>Email :</strong> {customer.email}</p>
                <p><strong>Téléphone :</strong> {customer.phone}</p>
                <p><strong>Adresse :</strong> {customer.address || "—"}, {customer.city}</p>
                <p><strong>Livraison :</strong> {DELIVERY_METHODS.find((m) => m.id === deliveryMethod)?.label}</p>
                <p><strong>Paiement :</strong> Mobile Money (manuel)</p>
              </div>

              <div className="space-y-2">
                {cart.items.map((item) => (
                  <div key={keyOf(item)} className="flex justify-between text-sm" style={{ color: "var(--season-ink)" }}>
                    <span>{item.quantity}× {item.name}</span>
                    <span>${(item.price * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="font-display text-lg mb-3" style={{ color: "var(--season-ink)" }}>Paiement Mobile Money</h3>
                <ManualPayment groups={groups} references={references} onReference={(k, v) => setReferences((r) => ({ ...r, [k]: v }))} />
              </div>

              {errorMsg && (
                <p role="alert" className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{errorMsg}</p>
              )}
              <div className="flex justify-between pt-2">
                <button onClick={() => setStep("delivery")} className="text-sm underline" style={{ color: "var(--season-ink)" }}>Retour</button>
                <button
                  onClick={placeOrder}
                  disabled={createOrder.isPending || planQuery.isLoading}
                  className="rounded-full px-8 py-3.5 text-sm font-semibold disabled:opacity-60"
                  style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
                >
                  {createOrder.isPending ? "Envoi..." : "J'ai payé — valider la commande"}
                </button>
              </div>
            </div>
            <OrderSummary subtotal={planQuery.data?.subtotal ?? cart.subtotal} shipping={shipping} total={total} />
          </div>
        )}
      </div>
    </Layout>
  );
}

function OrderSummary({ subtotal, shipping, total }: { subtotal: number; shipping: number; total: number }) {
  return (
    <div className="p-5 rounded-xl bg-white border border-[var(--season-primary)]/15 h-fit sticky top-24">
      <h3 className="font-display text-lg mb-4" style={{ color: "var(--season-ink-strong)" }}>Résumé</h3>
      <div className="space-y-2 text-sm" style={{ color: "var(--season-ink-strong)" }}>
        <div className="flex justify-between"><span className="opacity-70">Sous-total</span><span>${subtotal.toFixed(2)}</span></div>
        <div className="flex justify-between"><span className="opacity-70">Livraison</span><span>{shipping === 0 ? "Gratuite" : `$${shipping.toFixed(2)}`}</span></div>
        <div className="flex justify-between font-semibold text-base pt-2 border-t border-[var(--season-primary)]/15">
          <span>Total</span><span style={{ color: "var(--season-primary)" }}>${total.toFixed(2)}</span>
        </div>
      </div>
    </div>
  );
}
