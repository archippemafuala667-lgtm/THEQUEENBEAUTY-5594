import { formatPrice } from "../lib/format";
import { useState } from "react";
import { Link } from "wouter";
import { User, Package, Heart, Bell, LogOut, Store, ShieldCheck } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { ProtectedRoute } from "../components/protected-route";
import { authClient } from "../lib/auth";
import { useUpdateProfile, useFavorites, useMyOrders, useNotifications, useMarkNotificationRead } from "../queries/users";
import { useMySeller } from "../queries/sellers";
import { SecurityTab } from "../components/security-tab";
import { ImagePlaceholder } from "../components/image-placeholder";

type Tab = "profil" | "commandes" | "favoris" | "notifications" | "securite";

export default function ComptePage() {
  return (
    <ProtectedRoute>
      <ComptePageInner />
    </ProtectedRoute>
  );
}

function ComptePageInner() {
  const initialTab = (new URLSearchParams(window.location.search).get("tab") as Tab) ?? "profil";
  const [tab, setTab] = useState<Tab>(["profil", "commandes", "favoris", "notifications", "securite"].includes(initialTab) ? initialTab : "profil");
  const { data: session } = authClient.useSession();
  const { data: seller } = useMySeller();

  const TABS: { id: Tab; label: string; icon: typeof User }[] = [
    { id: "profil", label: "Profil", icon: User },
    { id: "commandes", label: "Commandes", icon: Package },
    { id: "favoris", label: "Favoris", icon: Heart },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "securite", label: "Sécurité", icon: ShieldCheck },
  ];

  return (
    <Layout>
      <Seo title="Mon compte" description="Gérez votre profil, vos commandes et vos favoris The Queen." />
      <div className="max-w-5xl mx-auto px-4 md:px-8 py-14">
        <div className="flex items-center justify-between mb-10 flex-wrap gap-4">
          <div>
            <h1 className="font-display text-3xl" style={{ color: "var(--season-ink)" }}>Mon compte</h1>
            <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>{session?.user?.email}</p>
          </div>
          <div className="flex items-center gap-2">
            {seller ? (
              <Link to="/vendeuse/tableau-de-bord" className="flex items-center gap-1.5 text-sm rounded-full px-4 py-2 border" style={{ borderColor: "var(--season-primary)", color: "var(--season-ink)" }}>
                <Store className="w-4 h-4" /> Ma boutique
              </Link>
            ) : (
              <Link to="/devenir-vendeuse" className="flex items-center gap-1.5 text-sm rounded-full px-4 py-2 border" style={{ borderColor: "var(--season-primary)", color: "var(--season-ink)" }}>
                <Store className="w-4 h-4" /> Devenir vendeuse
              </Link>
            )}
            <button
              onClick={() => authClient.signOut().then(() => (window.location.href = "/"))}
              className="flex items-center gap-1.5 text-sm rounded-full px-4 py-2 border border-red-200 text-red-600"
            >
              <LogOut className="w-4 h-4" /> Déconnexion
            </button>
          </div>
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
        {tab === "commandes" && <CommandesTab />}
        {tab === "favoris" && <FavorisTab />}
        {tab === "notifications" && <NotificationsTab />}
        {tab === "securite" && <SecurityTab />}
      </div>
    </Layout>
  );
}

function ProfilTab() {
  const { data: session } = authClient.useSession();
  const update = useUpdateProfile();
  const user = session?.user as { name?: string; phone?: string; birthday?: string; marketingOptIn?: boolean } | undefined;
  const [form, setForm] = useState({
    name: user?.name ?? "",
    phone: user?.phone ?? "",
    birthday: user?.birthday ?? "",
    marketingOptIn: user?.marketingOptIn ?? false,
  });
  const [saved, setSaved] = useState(false);

  return (
    <div className="max-w-md space-y-3">
      <input
        aria-label="Nom complet"
        value={form.name}
        onChange={(e) => setForm({ ...form, name: e.target.value })}
        placeholder="Nom complet"
        className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
        style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
      />
      <input
        aria-label="Téléphone"
        value={form.phone}
        onChange={(e) => setForm({ ...form, phone: e.target.value })}
        placeholder="Téléphone"
        className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
        style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
      />
      <input
        type="date"
        aria-label="Date d'anniversaire"
        value={form.birthday}
        onChange={(e) => setForm({ ...form, birthday: e.target.value })}
        className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
        style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
      />
      <label className="flex items-center gap-2 text-sm" style={{ color: "var(--season-ink)" }}>
        <input aria-label="Recevoir les offres par email" type="checkbox" checked={form.marketingOptIn} onChange={(e) => setForm({ ...form, marketingOptIn: e.target.checked })} />
        Recevoir les offres par email
      </label>
      <button
        onClick={() =>
          update.mutate(form, {
            onSuccess: () => {
              setSaved(true);
              setTimeout(() => setSaved(false), 2000);
            },
          })
        }
        disabled={update.isPending}
        className="rounded-full px-6 py-2.5 text-sm font-semibold"
        style={{ background: "var(--season-primary)", color: "#15100E" }}
      >
        {update.isPending ? "Enregistrement..." : saved ? "Enregistré ✓" : "Enregistrer"}
      </button>
    </div>
  );
}

function CommandesTab() {
  const { data: orders, isLoading } = useMyOrders();
  if (isLoading) return <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Chargement...</p>;
  if (!orders?.length) return <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Aucune commande pour le moment.</p>;
  return (
    <div className="space-y-3">
      {orders.map((o) => (
        <div key={o.id} className="p-4 rounded-xl border bg-white flex items-center justify-between" style={{ borderColor: "color-mix(in srgb, var(--season-primary) 15%, transparent)" }}>
          <div>
            <p className="font-semibold text-sm" style={{ color: "var(--season-ink-strong)" }}>{o.orderNumber}</p>
            <p className="text-xs" style={{ color: "var(--season-ink-strong)", opacity: 0.55 }}>{new Date(o.createdAt).toLocaleDateString("fr-FR")}</p>
          </div>
          <div className="text-right">
            <p className="text-sm font-semibold" style={{ color: "var(--season-primary)" }}>${o.total.toFixed(2)}</p>
            <StatusBadge status={o.status} />
          </div>
        </div>
      ))}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const labels: Record<string, string> = {
    pending: "En attente", pending_verification: "En attente de vérification", paid: "Payée", processing: "En préparation", shipped: "Expédiée",
    delivered: "Livrée", cancelled: "Annulée", refunded: "Remboursée",
  };
  return <span className="text-[11px] px-2 py-0.5 rounded-full" style={{ background: "var(--season-primary-light)", color: "#15100E" }}>{labels[status] ?? status}</span>;
}

function FavorisTab() {
  const { data: favorites, isLoading } = useFavorites();
  if (isLoading) return <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Chargement...</p>;
  if (!favorites?.length) return <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Aucun favori pour le moment.</p>;
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {favorites.map((p) => (
        <Link key={p.id} to={`/produit/${p.id}`} className="block">
          <div className="aspect-square rounded-lg overflow-hidden mb-2">
            <ImagePlaceholder imageUrl={p.imageUrl1 ?? undefined} name={p.name} />
          </div>
          <p className="text-xs font-medium truncate" style={{ color: "var(--season-ink)" }}>{p.name}</p>
          <p className="text-xs" style={{ color: "var(--season-primary)" }}>{formatPrice(p.price, p.priceLabel, p.currency)}</p>
        </Link>
      ))}
    </div>
  );
}

function NotificationsTab() {
  const { data: notifications, isLoading } = useNotifications();
  const markRead = useMarkNotificationRead();
  if (isLoading) return <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Chargement...</p>;
  if (!notifications?.length) return <p className="text-sm" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Aucune notification.</p>;
  return (
    <div className="space-y-2 max-w-lg">
      {notifications.map((n) => (
        <button
          key={n.id}
          onClick={() => !n.read && markRead.mutate({ id: n.id })}
          className="w-full text-left p-4 rounded-xl border bg-white"
          style={{ borderColor: n.read ? "color-mix(in srgb, var(--season-primary) 10%, transparent)" : "var(--season-primary)" }}
        >
          <p className="text-sm font-semibold" style={{ color: "var(--season-ink-strong)" }}>{n.title}</p>
          {n.body && <p className="text-xs mt-0.5" style={{ color: "var(--season-ink-strong)", opacity: 0.6 }}>{n.body}</p>}
        </button>
      ))}
    </div>
  );
}
