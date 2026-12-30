import { formatPrice } from "../lib/format";
import { useState } from "react";
import { Store, Package, Receipt, Wallet, Plus, Trash2, Upload } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { SellerRoute } from "../components/protected-route";
import { VerifBadge } from "./devenir-vendeuse";
import {
  useMySeller,
  useUpdateSellerProfile,
  useMySellerProducts,
  useCreateSellerProduct,
  useDeleteSellerProduct,
  useMySellerOrders,
  useSellerRevenue,
} from "../queries/sellers";
import { CATEGORIES } from "../lib/categories";
import { uploadImage } from "../lib/upload";
import { ImagePlaceholder } from "../components/image-placeholder";

type Tab = "profil" | "produits" | "commandes" | "revenus";

export default function VendeuseDashboardPage() {
  return (
    <SellerRoute>
      <Inner />
    </SellerRoute>
  );
}

function Inner() {
  const [tab, setTab] = useState<Tab>("produits");
  const { data: seller } = useMySeller();
  const TABS: { id: Tab; label: string; icon: typeof Store }[] = [
    { id: "profil", label: "Profil", icon: Store },
    { id: "produits", label: "Produits", icon: Package },
    { id: "commandes", label: "Commandes", icon: Receipt },
    { id: "revenus", label: "Revenus", icon: Wallet },
  ];

  return (
    <Layout>
      <Seo title="Tableau de bord vendeuse" description="Gérez votre boutique The Queen." />
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-14">
        <div className="mb-8">
          <h1 className="font-display text-3xl" style={{ color: "var(--season-ink)" }}>{seller?.shopName ?? "Ma boutique"}</h1>
          {seller && (
            <p className="text-sm mt-1" style={{ color: "var(--season-ink)", opacity: 0.6 }}>
              Statut : <VerifBadge status={seller.verificationStatus} /> · Commission : {seller.commissionRate ?? 10}%
            </p>
          )}
          {seller?.verificationStatus === "pending" && (
            <p className="text-xs mt-2 p-2.5 rounded-lg inline-block" style={{ background: "var(--season-primary-light)", color: "#15100E" }}>
              Votre boutique est en attente de vérification par l'équipe The Queen. Vos produits restent en modération jusqu'à validation.
            </p>
          )}
        </div>

        <div className="flex gap-2 mb-8 overflow-x-auto border-b" style={{ borderColor: "color-mix(in srgb, var(--season-primary) 15%, transparent)" }}>
          {TABS.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="flex items-center gap-2 px-4 py-3 text-sm font-medium shrink-0 border-b-2 -mb-px"
                style={{
                  borderColor: tab === t.id ? "var(--season-primary)" : "transparent",
                  color: tab === t.id ? "var(--season-ink)" : "color-mix(in srgb, var(--season-ink) 55%, transparent)",
                }}
              >
                <Icon className="w-4 h-4" /> {t.label}
              </button>
            );
          })}
        </div>

        {tab === "profil" && <ProfilTab />}
        {tab === "produits" && <ProduitsTab />}
        {tab === "commandes" && <CommandesTab />}
        {tab === "revenus" && <RevenusTab />}
      </div>
    </Layout>
  );
}

function ProfilTab() {
  const { data: seller } = useMySeller();
  const update = useUpdateSellerProfile();
  const [form, setForm] = useState({
    shopName: seller?.shopName ?? "",
    description: seller?.description ?? "",
    phone: seller?.phone ?? "",
    email: seller?.email ?? "",
    zone: seller?.zone ?? "",
    logoUrl: seller?.logoUrl ?? "",
    payoutMethod: seller?.payoutMethod ?? "",
  });
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);

  const onLogo = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, logoUrl: url }));
    } catch {
      // surfaced implicitly by unchanged logo
    }
    setUploading(false);
  };

  return (
    <div className="max-w-md space-y-3">
      <p className="text-xs" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Identifiant boutique : {seller?.id} · {seller?.slug}</p>
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full overflow-hidden shrink-0 border" style={{ borderColor: "var(--season-primary)" }}>
          <ImagePlaceholder imageUrl={form.logoUrl} name={form.shopName} />
        </div>
        <label className="text-xs underline cursor-pointer" style={{ color: "var(--season-ink)" }}>
          <input type="file" aria-label="Changer le logo" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onLogo(e.target.files[0])} />
          {uploading ? "Envoi..." : "Changer le logo"}
        </label>
      </div>
      {(["shopName", "description", "phone", "email", "zone", "payoutMethod"] as const).map((k) => {
        const labels = { shopName: "Nom de la boutique", description: "Description", phone: "Téléphone", email: "Email", zone: "Zone de livraison", payoutMethod: "Méthode de paiement (mobile money, virement...)" };
        return (
          <input
            key={k}
            aria-label={labels[k]}
            value={form[k]}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })}
            placeholder={labels[k]}
            className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
          />
        );
      })}
      <button
        onClick={() =>
          update.mutate(form, {
            onSuccess: () => {
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            },
          })
        }
        className="rounded-full px-6 py-2.5 text-sm font-semibold"
        style={{ background: "var(--season-primary)", color: "#15100E" }}
      >
        {update.isPending ? "Enregistrement..." : saved ? "Enregistré ✓" : "Enregistrer"}
      </button>
    </div>
  );
}

function ProduitsTab() {
  const { data: products } = useMySellerProducts();
  const create = useCreateSellerProduct();
  const del = useDeleteSellerProduct();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ category: CATEGORIES[0].slug, name: "", price: "", stock: "10", sizes: "", colors: "", shortDescription: "", imageUrl1: "" });
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onImage = async (file: File) => {
    setUploading(true);
    try {
      const url = await uploadImage(file);
      setForm((f) => ({ ...f, imageUrl1: url }));
    } catch {
      setError("Échec de l'envoi de l'image.");
    }
    setUploading(false);
  };

  const submit = () => {
    if (!form.name.trim() || !form.price) return setError("Nom et prix sont requis.");
    setError(null);
    create.mutate(
      { ...form, price: Number(form.price), stock: Number(form.stock) },
      {
        onSuccess: () => {
          setShowForm(false);
          setForm({ category: CATEGORIES[0].slug, name: "", price: "", stock: "10", sizes: "", colors: "", shortDescription: "", imageUrl1: "" });
        },
        onError: (err) => setError(err instanceof Error ? err.message : "Erreur"),
      },
    );
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-5">
        <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>{products?.length ?? 0} produit(s)</p>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="flex items-center gap-1.5 rounded-full px-5 py-2.5 text-sm font-semibold"
          style={{ background: "var(--season-primary)", color: "#15100E" }}
        >
          <Plus className="w-4 h-4" /> Ajouter un produit
        </button>
      </div>

      {showForm && (
        <div className="p-5 rounded-xl border bg-white mb-6 space-y-3 max-w-md" style={{ borderColor: "color-mix(in srgb, var(--season-primary) 20%, transparent)" }}>
          <select
            aria-label="Catégorie"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
          >
            {CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.label}</option>
            ))}
          </select>
          <input aria-label="Nom du produit" placeholder="Nom du produit" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg px-4 py-3 text-sm outline-none border" style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
          <div className="grid grid-cols-2 gap-3">
            <input type="number" aria-label="Prix" placeholder="Prix ($)" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none border" style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
            <input type="number" aria-label="Stock" placeholder="Stock disponible" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="rounded-lg px-4 py-3 text-sm outline-none border" style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
          </div>
          <input aria-label="Tailles / variantes" placeholder="Tailles ou variantes (ex : S, M, L ou 30ml, 50ml)" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} className="w-full rounded-lg px-4 py-3 text-sm outline-none border" style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
          <input aria-label="Couleurs" placeholder="Couleurs (ex : Noir, Doré)" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} className="w-full rounded-lg px-4 py-3 text-sm outline-none border" style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
          <textarea aria-label="Description courte" placeholder="Description courte" value={form.shortDescription} onChange={(e) => setForm({ ...form, shortDescription: e.target.value })} rows={2} className="w-full rounded-lg px-4 py-3 text-sm outline-none border" style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }} />
          <label className="flex items-center gap-2 text-xs underline cursor-pointer" style={{ color: "var(--season-ink)" }}>
            <Upload className="w-3.5 h-3.5" />
            <input type="file" aria-label="Ajouter une photo" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onImage(e.target.files[0])} />
            {uploading ? "Envoi..." : form.imageUrl1 ? "Image ajoutée ✓" : "Ajouter une photo"}
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button onClick={submit} disabled={create.isPending} className="rounded-full px-6 py-2.5 text-sm font-semibold" style={{ background: "var(--season-primary)", color: "#15100E" }}>
            {create.isPending ? "Ajout..." : "Publier le produit"}
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {products?.map((p) => (
          <div key={p.id} className="relative">
            <div className="aspect-square rounded-lg overflow-hidden mb-2">
              <ImagePlaceholder imageUrl={p.imageUrl1 ?? undefined} category={p.category} name={p.name} />
            </div>
            <p className="text-xs font-medium truncate" style={{ color: "var(--season-ink)" }}>{p.name}</p>
            <p className="text-xs" style={{ color: "var(--season-primary)" }}>{formatPrice(p.price, p.priceLabel, p.currency)}</p>
            <p className="text-[11px] mt-0.5" style={{ color: p.moderationStatus === "approved" ? "#1F7A3D" : "#B8860B" }}>
              {p.moderationStatus === "approved" ? "Approuvé" : p.moderationStatus === "rejected" ? "Refusé" : "En attente"}
            </p>
            <button onClick={() => confirm("Supprimer ce produit ?") && del.mutate({ id: p.id })} className="absolute top-1 right-1 bg-white/90 rounded-full p-1.5 text-red-600">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

function CommandesTab() {
  const { data: orders } = useMySellerOrders();
  if (!orders?.length) return <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Aucune commande contenant vos produits.</p>;
  return (
    <div className="space-y-3">
      {orders.map((o: any) => (
        <div key={o.id} className="p-4 rounded-xl border bg-white" style={{ borderColor: "color-mix(in srgb, var(--season-primary) 15%, transparent)" }}>
          <div className="flex justify-between text-sm mb-1">
            <span className="font-semibold" style={{ color: "var(--season-ink)" }}>{o.orderNumber}</span>
            <span style={{ color: "var(--season-ink)", opacity: 0.6 }}>{new Date(o.createdAt).toLocaleDateString("fr-FR")}</span>
          </div>
          {o.items.map((it: any, i: number) => (
            <p key={i} className="text-xs" style={{ color: "var(--season-ink)", opacity: 0.7 }}>{it.qty}× {it.name} — ${(it.price * it.qty).toFixed(2)}</p>
          ))}
        </div>
      ))}
    </div>
  );
}

function RevenusTab() {
  const { data: rev } = useSellerRevenue();
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-2xl">
      {[
        { label: "Commandes", value: rev?.ordersCount ?? 0 },
        { label: "Chiffre d'affaires", value: `$${(rev?.revenue ?? 0).toFixed(2)}` },
        { label: "Commission", value: `$${(rev?.commission ?? 0).toFixed(2)}` },
        { label: "À recevoir", value: `$${(rev?.payout ?? 0).toFixed(2)}` },
      ].map((c) => (
        <div key={c.label} className="p-4 rounded-xl border bg-white" style={{ borderColor: "color-mix(in srgb, var(--season-primary) 15%, transparent)" }}>
          <p className="text-xs" style={{ color: "var(--season-ink)", opacity: 0.55 }}>{c.label}</p>
          <p className="font-display text-2xl mt-1" style={{ color: "var(--season-primary)" }}>{c.value}</p>
        </div>
      ))}
    </div>
  );
}
