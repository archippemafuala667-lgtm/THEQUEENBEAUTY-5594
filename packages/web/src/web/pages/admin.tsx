import { useRef, useState } from "react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { AdminRoute } from "../components/protected-route";
import { SEASONS } from "../lib/seasons";
import { BackupsCard } from "../components/admin-backups";
import { PaymentAccountsEditor, PaymentProofCell, parseProof } from "../components/admin-payments";
import { useSeasonOverride, useSetSeasonOverride, useShippingFee, useSetShippingFee } from "../queries/settings";
import { useImportCsv, useDeleteAllProducts, useProducts } from "../queries/products";
import {
  useAdminStats,
  useAdminUsers,
  useSetUserStatus,
  useSetUserRole,
  useAdminSellers,
  useVerifySeller,
  useSetCommission,
  useModerateProduct,
  useAdminOrders,
  useSetOrderStatus,
  useAdminTransactions,
  useAdminRefunds,
  useDecideRefund,
  useAdminReviews,
  useModerateReview,
  useAdminReports,
  useResolveReport,
  useAdminPromotions,
  useCreatePromotion,
  useDeletePromotion,
  useAdminBanners,
  useCreateBanner,
  useDeleteBanner,
  useSendNotification,
  useAuditLog,
} from "../queries/admin";
import { formatPrice } from "../lib/format";
import {
  Upload,
  CheckCircle2,
  AlertCircle,
  Trash2,
  Users,
  Store,
  Package,
  ShoppingCart,
  CreditCard,
  RotateCcw,
  Star,
  Flag,
  Tag,
  Image as ImageIcon,
  Bell,
  ShieldCheck,
  Settings as SettingsIcon,
  LayoutDashboard,
} from "lucide-react";

const TABS = [
  { id: "stats", label: "Statistiques", icon: LayoutDashboard },
  { id: "users", label: "Utilisateurs", icon: Users },
  { id: "sellers", label: "Vendeuses", icon: Store },
  { id: "products", label: "Produits", icon: Package },
  { id: "orders", label: "Commandes", icon: ShoppingCart },
  { id: "transactions", label: "Transactions", icon: CreditCard },
  { id: "refunds", label: "Remboursements", icon: RotateCcw },
  { id: "reviews", label: "Avis", icon: Star },
  { id: "reports", label: "Signalements", icon: Flag },
  { id: "promotions", label: "Promotions", icon: Tag },
  { id: "banners", label: "Bannières", icon: ImageIcon },
  { id: "notifications", label: "Notifications", icon: Bell },
  { id: "audit", label: "Journal d'audit", icon: ShieldCheck },
  { id: "settings", label: "Paramètres", icon: SettingsIcon },
] as const;

type TabId = (typeof TABS)[number]["id"];

function Card({ children }: { children: React.ReactNode }) {
  return <section className="p-6 rounded-xl bg-white border border-[var(--season-primary)]/15">{children}</section>;
}

function Th({ children }: { children: React.ReactNode }) {
  return <th className="text-left text-[10px] uppercase tracking-wider text-[var(--season-ink-strong)]/45 font-medium px-3 py-2">{children}</th>;
}
function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-3 py-2.5 text-xs" style={{ color: "var(--season-ink-strong)" }}>{children}</td>;
}

function Pill({ children, tone = "default" }: { children: React.ReactNode; tone?: "default" | "good" | "warn" | "bad" }) {
  const bg = tone === "good" ? "#1F5C3D" : tone === "warn" ? "#B3202D" : tone === "bad" ? "#7A1420" : "var(--season-primary)";
  return (
    <span className="inline-flex items-center text-[10px] font-semibold px-2 py-0.5 rounded-full text-white" style={{ background: bg }}>
      {children}
    </span>
  );
}

function SelectPill<T extends string>({
  value,
  options,
  onChange,
  disabled,
  label = "Statut",
}: {
  value: T;
  options: T[];
  onChange: (v: T) => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <select
      value={value}
      disabled={disabled}
      aria-label={label}
      onChange={(e) => onChange(e.target.value as T)}
      className="text-xs border rounded-full px-2.5 py-1 outline-none disabled:opacity-50"
      style={{ borderColor: "var(--season-primary)", color: "var(--season-ink-strong)" }}
    >
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  );
}

export default function AdminPage() {
  const [tab, setTab] = useState<TabId>("stats");

  return (
    <AdminRoute>
      <Layout>
        <Seo title="Administration" description="Panneau d'administration The Queen." />

        <div className="max-w-[1280px] mx-auto px-4 md:px-8 py-10">
          <h1 className="font-display text-3xl mb-1" style={{ color: "var(--season-ink)" }}>
            Administration
          </h1>
          <p className="text-sm text-[var(--season-ink)]/60 mb-6">Espace privé — réservé aux administrateurs de The Queen.</p>

          <div className="flex gap-2 overflow-x-auto pb-2 mb-8 border-b border-[var(--season-primary)]/15">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className="shrink-0 flex items-center gap-1.5 text-xs font-medium px-3.5 py-2 rounded-full transition-colors"
                  style={{
                    background: tab === t.id ? "var(--season-primary)" : "transparent",
                    color: tab === t.id ? "#fff" : "var(--season-ink)",
                  }}
                >
                  <Icon className="w-3.5 h-3.5" /> {t.label}
                </button>
              );
            })}
          </div>

          {tab === "stats" && <StatsTab />}
          {tab === "users" && <UsersTab />}
          {tab === "sellers" && <SellersTab />}
          {tab === "products" && <ProductsTab />}
          {tab === "orders" && <OrdersTab />}
          {tab === "transactions" && <TransactionsTab />}
          {tab === "refunds" && <RefundsTab />}
          {tab === "reviews" && <ReviewsTab />}
          {tab === "reports" && <ReportsTab />}
          {tab === "promotions" && <PromotionsTab />}
          {tab === "banners" && <BannersTab />}
          {tab === "notifications" && <NotificationsTab />}
          {tab === "audit" && <AuditTab />}
          {tab === "settings" && <SettingsTab />}
        </div>
      </Layout>
    </AdminRoute>
  );
}

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="p-5 rounded-xl bg-white border border-[var(--season-primary)]/15">
      <p className="text-2xl font-display" style={{ color: "var(--season-primary)" }}>
        {value}
      </p>
      <p className="text-xs text-[var(--season-ink-strong)]/55 mt-1">{label}</p>
    </div>
  );
}

function StatsTab() {
  const { data, isLoading } = useAdminStats();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard label="Commandes" value={data.totalOrders} />
        <StatCard label="Chiffre d'affaires" value={formatPrice(data.totalRevenue)} />
        <StatCard label="Utilisateurs" value={data.totalUsers} />
        <StatCard label="Vendeuses" value={data.totalSellers} />
        <StatCard label="Vendeuses en attente" value={data.pendingSellers} />
        <StatCard label="Produits" value={data.totalProducts} />
        <StatCard label="Produits en attente" value={data.pendingProducts} />
        <StatCard label="Transactions" value={data.totalTransactions} />
        <StatCard label="Transactions réussies" value={data.succeededTransactions} />
        <StatCard label="Paiements à vérifier" value={data.pendingVerification} />
        <StatCard label="Remboursements en attente" value={data.pendingRefunds} />
      </div>
      <Card>
        <h3 className="font-display text-lg mb-3" style={{ color: "var(--season-ink-strong)" }}>
          Commandes par statut
        </h3>
        <div className="flex flex-wrap gap-2">
          {Object.entries(data.ordersByStatus).map(([status, count]) => (
            <Pill key={status}>
              {status}: {count}
            </Pill>
          ))}
        </div>
      </Card>
      <BackupsCard />
    </div>
  );
}

function UsersTab() {
  const { data, isLoading } = useAdminUsers();
  const setStatus = useSetUserStatus();
  const setRole = useSetUserRole();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Nom</Th>
              <Th>E-mail</Th>
              <Th>Rôle</Th>
              <Th>Statut</Th>
              <Th>E-mail vérifié</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((u) => (
              <tr key={u.id} className="border-b border-[var(--season-primary)]/5">
                <Td>{u.name}</Td>
                <Td>{u.email}</Td>
                <Td>
                  <SelectPill
                    value={(u.role ?? "buyer") as "buyer" | "seller" | "admin"}
                    options={["buyer", "seller", "admin"]}
                    onChange={(role) => setRole.mutate({ userId: u.id, role })}
                    disabled={setRole.isPending}
                  />
                </Td>
                <Td>
                  <SelectPill
                    value={(u.accountStatus ?? "active") as "active" | "suspended"}
                    options={["active", "suspended"]}
                    onChange={(accountStatus) => setStatus.mutate({ userId: u.id, accountStatus })}
                    disabled={setStatus.isPending}
                  />
                </Td>
                <Td>{u.emailVerified ? <Pill tone="good">Oui</Pill> : <Pill tone="warn">Non</Pill>}</Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucun utilisateur.</p>}
      </div>
    </Card>
  );
}

function SellersTab() {
  const { data, isLoading } = useAdminSellers();
  const verify = useVerifySeller();
  const setCommission = useSetCommission();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Boutique</Th>
              <Th>Zone</Th>
              <Th>Statut</Th>
              <Th>Commission (%)</Th>
              <Th>Contact</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((s) => (
              <tr key={s.id} className="border-b border-[var(--season-primary)]/5">
                <Td>{s.shopName}</Td>
                <Td>{s.zone ?? "—"}</Td>
                <Td>
                  <SelectPill
                    value={s.verificationStatus as "pending" | "verified" | "rejected" | "suspended"}
                    options={["pending", "verified", "rejected", "suspended"]}
                    onChange={(status) => verify.mutate({ sellerId: s.id, status })}
                    disabled={verify.isPending}
                  />
                </Td>
                <Td>
                  <input
                    type="number"
                    aria-label={`Commission pour ${s.shopName}`}
                    min={0}
                    max={80}
                    defaultValue={s.commissionRate}
                    onBlur={(e) => {
                      const v = Number(e.target.value);
                      if (!Number.isNaN(v) && v !== s.commissionRate) setCommission.mutate({ sellerId: s.id, commissionRate: v });
                    }}
                    className="w-16 border rounded px-2 py-1 text-xs"
                    style={{ borderColor: "var(--season-primary)" }}
                  />
                </Td>
                <Td>
                  {s.email ?? "—"} {s.phone ? `· ${s.phone}` : ""}
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucune vendeuse.</p>}
      </div>
    </Card>
  );
}

function ProductsTab() {
  const { data, isLoading } = useProducts();
  const moderate = useModerateProduct();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Produit</Th>
              <Th>Catégorie</Th>
              <Th>Prix</Th>
              <Th>Stock</Th>
              <Th>Modération</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((p) => (
              <tr key={p.id} className="border-b border-[var(--season-primary)]/5">
                <Td>{p.name}</Td>
                <Td>{p.category}</Td>
                <Td>{formatPrice(p.price, p.priceLabel, p.currency)}</Td>
                <Td>{p.stock ?? 0}</Td>
                <Td>
                  <SelectPill
                    value={(p.moderationStatus ?? "approved") as "approved" | "pending" | "rejected"}
                    options={["approved", "pending", "rejected"]}
                    onChange={(status) => moderate.mutate({ productId: p.id, status })}
                    disabled={moderate.isPending}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucun produit.</p>}
      </div>
    </Card>
  );
}

// References that appear on at least one OTHER non-cancelled order (possible double declaration).
function duplicateRefs(orders: { id: number; status: string; paymentProof: string | null }[], id: number) {
  const mine = new Set(parseProof(orders.find((o) => o.id === id)?.paymentProof).map((p) => p.reference.toLowerCase()));
  const dup = new Set<string>();
  for (const o of orders) {
    if (o.id === id || o.status === "cancelled") continue;
    for (const p of parseProof(o.paymentProof)) if (mine.has(p.reference.toLowerCase())) dup.add(p.reference.toLowerCase());
  }
  return dup;
}

function OrdersTab() {
  const { data, isLoading } = useAdminOrders();
  const setStatus = useSetOrderStatus();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>N° commande</Th>
              <Th>Client</Th>
              <Th>Total</Th>
              <Th>Paiement Mobile Money</Th>
              <Th>Statut</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((o) => (
              <tr key={o.id} className="border-b border-[var(--season-primary)]/5">
                <Td>{o.orderNumber}</Td>
                <Td>
                  {o.customerName}
                  <br />
                  <span className="text-[var(--season-ink-strong)]/40">{o.customerEmail}</span>
                </Td>
                <Td>{formatPrice(o.total, undefined, o.currency)}</Td>
                <Td>
                  <PaymentProofCell
                    orderId={o.id}
                    orderNumber={o.orderNumber}
                    status={o.status}
                    proof={parseProof(o.paymentProof)}
                    duplicates={duplicateRefs(data, o.id)}
                  />
                </Td>
                <Td>
                  <SelectPill
                    value={o.status as "pending" | "pending_verification" | "paid" | "processing" | "shipped" | "delivered" | "cancelled" | "refunded"}
                    options={["pending", "pending_verification", "paid", "processing", "shipped", "delivered", "cancelled", "refunded"]}
                    onChange={(status) => setStatus.mutate({ orderId: o.id, status })}
                    disabled={setStatus.isPending}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucune commande.</p>}
      </div>
    </Card>
  );
}

function TransactionsTab() {
  const { data, isLoading } = useAdminTransactions();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <p className="text-xs text-[var(--season-ink-strong)]/50 mb-4">
        Aucune donnée de carte, CVV ou mot de passe bancaire n'est jamais stockée — uniquement la référence, le montant, la devise, la date et le statut.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Référence</Th>
              <Th>Fournisseur</Th>
              <Th>Montant</Th>
              <Th>Statut</Th>
              
            </tr>
          </thead>
          <tbody>
            {data.map((t) => (
              <tr key={t.id} className="border-b border-[var(--season-primary)]/5">
                <Td>{t.transactionRef}</Td>
                <Td>{t.provider}</Td>
                <Td>{formatPrice(t.amount, undefined, t.currency)}</Td>
                <Td>
                  <Pill tone={t.status === "succeeded" ? "good" : t.status === "failed" ? "bad" : "default"}>{t.status}</Pill>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucune transaction.</p>}
      </div>
    </Card>
  );
}

function RefundsTab() {
  const { data, isLoading } = useAdminRefunds();
  const decide = useDecideRefund();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Commande</Th>
              <Th>Montant</Th>
              <Th>Raison</Th>
              <Th>Statut</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className="border-b border-[var(--season-primary)]/5">
                <Td>#{r.orderId}</Td>
                <Td>{formatPrice(r.amount)}</Td>
                <Td>{r.reason ?? "—"}</Td>
                <Td>
                  <SelectPill
                    value={r.status as "requested" | "approved" | "rejected" | "completed"}
                    options={["requested", "approved", "rejected", "completed"]}
                    onChange={(status) => {
                      if (status === "requested") return;
                      decide.mutate({ refundId: r.id, status });
                    }}
                    disabled={decide.isPending}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucune demande de remboursement.</p>}
      </div>
    </Card>
  );
}

function ReviewsTab() {
  const { data, isLoading } = useAdminReviews();
  const moderate = useModerateReview();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Client</Th>
              <Th>Note</Th>
              <Th>Commentaire</Th>
              <Th>Statut</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className="border-b border-[var(--season-primary)]/5">
                <Td>{r.userName}</Td>
                <Td>{r.rating}/5</Td>
                <Td className="max-w-xs">{r.comment ?? "—"}</Td>
                <Td>
                  <SelectPill
                    value={r.status as "approved" | "pending" | "flagged"}
                    options={["approved", "pending", "flagged"]}
                    onChange={(status) => moderate.mutate({ reviewId: r.id, status })}
                    disabled={moderate.isPending}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucun avis.</p>}
      </div>
    </Card>
  );
}

function ReportsTab() {
  const { data, isLoading } = useAdminReports();
  const resolve = useResolveReport();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Cible</Th>
              <Th>Raison</Th>
              <Th>Détails</Th>
              <Th>Statut</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((r) => (
              <tr key={r.id} className="border-b border-[var(--season-primary)]/5">
                <Td>
                  {r.targetType} #{r.targetId}
                </Td>
                <Td>{r.reason}</Td>
                <Td className="max-w-xs">{r.details ?? "—"}</Td>
                <Td>
                  <SelectPill
                    value={r.status as "open" | "reviewing" | "resolved" | "dismissed"}
                    options={["open", "reviewing", "resolved", "dismissed"]}
                    onChange={(status) => {
                      if (status === "open") return;
                      resolve.mutate({ reportId: r.id, status });
                    }}
                    disabled={resolve.isPending}
                  />
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucun signalement.</p>}
      </div>
    </Card>
  );
}

function PromotionsTab() {
  const { data, isLoading } = useAdminPromotions();
  const create = useCreatePromotion();
  const del = useDeletePromotion();
  const [code, setCode] = useState("");
  const [value, setValue] = useState("10");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [desc, setDesc] = useState("");

  return (
    <div className="space-y-6">
      <Card>
        <h3 className="font-display text-lg mb-3" style={{ color: "var(--season-ink-strong)" }}>
          Créer un code promo
        </h3>
        <div className="flex flex-wrap gap-3 items-end">
          <div>
            <label htmlFor="promo-code" className="text-[10px] uppercase text-[var(--season-ink-strong)]/45 block mb-1">Code</label>
            <input id="promo-code" aria-label="Code" value={code} onChange={(e) => setCode(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "var(--season-primary)" }} />
          </div>
          <div>
            <label htmlFor="promo-type" className="text-[10px] uppercase text-[var(--season-ink-strong)]/45 block mb-1">Type</label>
            <select id="promo-type" aria-label="Type" value={type} onChange={(e) => setType(e.target.value as "percent" | "fixed")} className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "var(--season-primary)" }}>
              <option value="percent">% Pourcentage</option>
              <option value="fixed">Montant fixe</option>
            </select>
          </div>
          <div>
            <label htmlFor="promo-value" className="text-[10px] uppercase text-[var(--season-ink-strong)]/45 block mb-1">Valeur</label>
            <input id="promo-value" aria-label="Valeur" type="number" value={value} onChange={(e) => setValue(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-24" style={{ borderColor: "var(--season-primary)" }} />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label htmlFor="promo-desc" className="text-[10px] uppercase text-[var(--season-ink-strong)]/45 block mb-1">Description</label>
            <input id="promo-desc" aria-label="Description" value={desc} onChange={(e) => setDesc(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-full" style={{ borderColor: "var(--season-primary)" }} />
          </div>
          <button
            disabled={!code || create.isPending}
            onClick={() => {
              create.mutate(
                { code, description: desc || undefined, discountType: type, discountValue: Number(value), active: true },
                { onSuccess: () => { setCode(""); setDesc(""); setValue("10"); } },
              );
            }}
            className="rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
            style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
          >
            {create.isPending ? "Création..." : "Créer"}
          </button>
        </div>
      </Card>

      <Card>
        {isLoading || !data ? (
          <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-[var(--season-primary)]/10">
                  <Th>Code</Th>
                  <Th>Réduction</Th>
                  <Th>Description</Th>
                  <Th>Actif</Th>
                  <Th></Th>
                </tr>
              </thead>
              <tbody>
                {data.map((p) => (
                  <tr key={p.id} className="border-b border-[var(--season-primary)]/5">
                    <Td>{p.code}</Td>
                    <Td>{p.discountType === "percent" ? `${p.discountValue}%` : formatPrice(p.discountValue)}</Td>
                    <Td>{p.description ?? "—"}</Td>
                    <Td>{p.active ? <Pill tone="good">Oui</Pill> : <Pill>Non</Pill>}</Td>
                    <Td>
                      <button onClick={() => del.mutate({ id: p.id })} className="text-red-600">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucun code promo.</p>}
          </div>
        )}
      </Card>
    </div>
  );
}

function BannersTab() {
  const { data, isLoading } = useAdminBanners();
  const create = useCreateBanner();
  const del = useDeleteBanner();
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [linkUrl, setLinkUrl] = useState("");

  return (
    <div className="space-y-6">
      <Card>
        <h3 className="font-display text-lg mb-3" style={{ color: "var(--season-ink-strong)" }}>
          Créer une bannière
        </h3>
        <div className="grid md:grid-cols-2 gap-3">
          <input aria-label="Titre" placeholder="Titre" value={title} onChange={(e) => setTitle(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "var(--season-primary)" }} />
          <input aria-label="Sous-titre" placeholder="Sous-titre" value={subtitle} onChange={(e) => setSubtitle(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "var(--season-primary)" }} />
          <input aria-label="URL de l'image" placeholder="URL de l'image" value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "var(--season-primary)" }} />
          <input aria-label="Lien" placeholder="Lien" value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className="border rounded-lg px-3 py-2 text-sm" style={{ borderColor: "var(--season-primary)" }} />
        </div>
        <button
          disabled={!title || create.isPending}
          onClick={() =>
            create.mutate(
              { title, subtitle: subtitle || undefined, imageUrl: imageUrl || undefined, linkUrl: linkUrl || undefined, position: 0 },
              { onSuccess: () => { setTitle(""); setSubtitle(""); setImageUrl(""); setLinkUrl(""); } },
            )
          }
          className="mt-3 rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
        >
          {create.isPending ? "Création..." : "Créer"}
        </button>
      </Card>

      <Card>
        {isLoading || !data ? (
          <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>
        ) : (
          <div className="space-y-3">
            {data.map((b) => (
              <div key={b.id} className="flex items-center justify-between p-3 rounded-lg border border-[var(--season-primary)]/10">
                <div>
                  <p className="text-sm font-medium" style={{ color: "var(--season-ink-strong)" }}>{b.title}</p>
                  <p className="text-xs text-[var(--season-ink-strong)]/50">{b.subtitle}</p>
                </div>
                <button onClick={() => del.mutate({ id: b.id })} className="text-red-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
            {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucune bannière.</p>}
          </div>
        )}
      </Card>
    </div>
  );
}

function NotificationsTab() {
  const send = useSendNotification();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);

  return (
    <Card>
      <h3 className="font-display text-lg mb-1" style={{ color: "var(--season-ink-strong)" }}>
        Envoyer une notification (diffusion)
      </h3>
      <p className="text-xs text-[var(--season-ink-strong)]/50 mb-4">Envoyée à tous les utilisateurs, visible dans leur espace "Compte &gt; Notifications".</p>
      <div className="space-y-3 max-w-md">
        <input aria-label="Titre" placeholder="Titre" value={title} onChange={(e) => setTitle(e.target.value)} className="border rounded-lg px-3 py-2 text-sm w-full" style={{ borderColor: "var(--season-primary)" }} />
        <textarea aria-label="Message" placeholder="Message" value={body} onChange={(e) => setBody(e.target.value)} rows={3} className="border rounded-lg px-3 py-2 text-sm w-full" style={{ borderColor: "var(--season-primary)" }} />
        <button
          disabled={!title || send.isPending}
          onClick={() => send.mutate({ title, body: body || undefined }, { onSuccess: () => { setTitle(""); setBody(""); setSent(true); setTimeout(() => setSent(false), 2500); } })}
          className="rounded-full px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
        >
          {send.isPending ? "Envoi..." : "Envoyer"}
        </button>
        {sent && <p className="text-xs text-green-700 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" /> Notification envoyée.</p>}
      </div>
    </Card>
  );
}

function AuditTab() {
  const { data, isLoading } = useAuditLog();
  if (isLoading || !data) return <p className="text-sm text-[var(--season-ink-strong)]/50">Chargement...</p>;
  return (
    <Card>
      <p className="text-xs text-[var(--season-ink-strong)]/50 mb-4">Journal des 200 dernières actions sensibles effectuées par les administrateurs.</p>
      <div className="overflow-x-auto max-h-[600px]">
        <table className="w-full">
          <thead>
            <tr className="border-b border-[var(--season-primary)]/10">
              <Th>Date</Th>
              <Th>Administrateur</Th>
              <Th>Action</Th>
              <Th>Cible</Th>
            </tr>
          </thead>
          <tbody>
            {data.map((a) => (
              <tr key={a.id} className="border-b border-[var(--season-primary)]/5">
                <Td>{new Date(a.createdAt).toLocaleString("fr-FR")}</Td>
                <Td>{a.actorEmail ?? a.actorUserId ?? "—"}</Td>
                <Td>{a.action}</Td>
                <Td>
                  {a.targetType ?? ""} {a.targetId ?? ""}
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.length === 0 && <p className="text-xs text-[var(--season-ink-strong)]/40 py-6 text-center">Aucune entrée.</p>}
      </div>
    </Card>
  );
}

function SettingsTab() {
  const { data: seasonOverride } = useSeasonOverride();
  const setSeasonOverride = useSetSeasonOverride();
  const { data: shippingFee } = useShippingFee();
  const setShippingFee = useSetShippingFee();
  const importCsv = useImportCsv();
  const deleteAll = useDeleteAllProducts();
  const { data: products } = useProducts();

  const fileRef = useRef<HTMLInputElement>(null);
  const [result, setResult] = useState<{ imported: number; errors: string[] } | null>(null);
  const [mode, setMode] = useState<"append" | "replace">("append");
  const [feeInput, setFeeInput] = useState<string>("");

  const onFileSelected = async (file: File) => {
    const text = await file.text();
    importCsv.mutate({ csvText: text, mode }, { onSuccess: (r) => setResult(r as { imported: number; errors: string[] }) });
  };

  return (
    <div className="space-y-8">
      <PaymentAccountsEditor />
      {/* CSV import */}
      <Card>
        <h2 className="font-display text-xl mb-1" style={{ color: "var(--season-ink-strong)" }}>
          Import de produits (CSV)
        </h2>
        <p className="text-xs text-[var(--season-ink-strong)]/50 mb-4">
          Colonnes attendues : id_produit, categorie, nom, prix, description_courte, description_longue, tags, lien_image_1,
          lien_image_2... (les colonnes du catalogue fourni sont aussi reconnues automatiquement).
        </p>

        <div className="flex items-center gap-4 mb-4 text-sm" style={{ color: "var(--season-ink-strong)" }}>
          <label className="flex items-center gap-2">
            <input type="radio" aria-label="Ajouter aux produits existants" checked={mode === "append"} onChange={() => setMode("append")} /> Ajouter aux produits existants
          </label>
          <label className="flex items-center gap-2">
            <input type="radio" aria-label="Remplacer tout le catalogue" checked={mode === "replace"} onChange={() => setMode("replace")} /> Remplacer tout le catalogue
          </label>
        </div>

        <input ref={fileRef} aria-label="Sélectionner un fichier CSV" type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && onFileSelected(e.target.files[0])} />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={importCsv.isPending}
          className="flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold disabled:opacity-60"
          style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
        >
          <Upload className="w-4 h-4" /> {importCsv.isPending ? "Import en cours..." : "Uploader un fichier CSV"}
        </button>

        {result && (
          <div className="mt-4 text-sm space-y-1">
            <p className="flex items-center gap-2" style={{ color: "var(--season-ink-strong)" }}>
              <CheckCircle2 className="w-4 h-4" style={{ color: "var(--season-primary)" }} /> {result.imported} produits importés
            </p>
            {result.errors?.length > 0 && (
              <div className="text-xs text-red-600 mt-2 space-y-1">
                {result.errors.slice(0, 5).map((e, i) => (
                  <p key={i} className="flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" /> {e}
                  </p>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-6 flex items-center justify-between pt-4 border-t border-[var(--season-primary)]/10">
          <p className="text-xs text-[var(--season-ink-strong)]/50">{products?.length ?? 0} produits actuellement en boutique.</p>
          <button onClick={() => confirm("Supprimer tous les produits ?") && deleteAll.mutate(undefined as never)} className="flex items-center gap-1.5 text-xs text-red-600">
            <Trash2 className="w-3.5 h-3.5" /> Vider le catalogue
          </button>
        </div>
      </Card>

      {/* Season override */}
      <Card>
        <h2 className="font-display text-xl mb-1" style={{ color: "var(--season-ink-strong)" }}>
          Thème saisonnier
        </h2>
        <p className="text-xs text-[var(--season-ink-strong)]/50 mb-4">
          Par défaut, le thème est détecté automatiquement selon la date du jour. Forcez un thème ici pour le tester ou le préparer en avance.
        </p>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSeasonOverride.mutate({ season: "auto" })}
            className="text-xs px-4 py-2 rounded-full border"
            style={{ borderColor: "var(--season-primary)", background: seasonOverride === "auto" ? "var(--season-primary)" : "transparent", color: "var(--season-ink-strong)" }}
          >
            Automatique (selon la date)
          </button>
          {SEASONS.map((s) => (
            <button
              key={s.id}
              onClick={() => setSeasonOverride.mutate({ season: s.id })}
              className="text-xs px-4 py-2 rounded-full border"
              style={{ borderColor: "var(--season-primary)", background: seasonOverride === s.id ? "var(--season-primary)" : "transparent", color: "var(--season-ink-strong)" }}
            >
              {s.label}
            </button>
          ))}
        </div>
      </Card>

      {/* Shipping fee */}
      <Card>
        <h2 className="font-display text-xl mb-1" style={{ color: "var(--season-ink-strong)" }}>
          Frais de livraison
        </h2>
        <p className="text-xs text-[var(--season-ink-strong)]/50 mb-4">Actuellement : ${shippingFee ?? 5}</p>
        <div className="flex items-center gap-3">
          <input
            type="number"
            aria-label="Frais de livraison"
            min={0}
            placeholder={String(shippingFee ?? 5)}
            value={feeInput}
            onChange={(e) => setFeeInput(e.target.value)}
            className="border border-[var(--season-primary)]/30 rounded-lg px-4 py-2 text-sm w-32 outline-none"
          />
          <button
            onClick={() => feeInput && setShippingFee.mutate({ fee: Number(feeInput) })}
            className="rounded-full px-5 py-2 text-sm font-semibold"
            style={{ background: "var(--season-primary)", color: "var(--season-ink-strong)" }}
          >
            Mettre à jour
          </button>
        </div>
      </Card>
    </div>
  );
}
