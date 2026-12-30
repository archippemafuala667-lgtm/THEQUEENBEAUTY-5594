import { useState } from "react";
import { useLocation } from "wouter";
import { Store, CheckCircle2 } from "lucide-react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { ProtectedRoute } from "../components/protected-route";
import { useApplySeller, useMySeller } from "../queries/sellers";
import { CATEGORIES } from "../lib/categories";

export default function DevenirVendeusePage() {
  return (
    <ProtectedRoute>
      <Inner />
    </ProtectedRoute>
  );
}

function Inner() {
  const [, navigate] = useLocation();
  const { data: seller, isLoading } = useMySeller();
  const apply = useApplySeller();
  const [form, setForm] = useState({ shopName: "", description: "", phone: "", email: "", zone: "", categories: "" });
  const [error, setError] = useState<string | null>(null);

  if (isLoading) return null;

  if (seller) {
    return (
      <Layout>
        <Seo title="Espace vendeuse" description="Votre boutique The Queen." />
        <div className="max-w-lg mx-auto px-4 py-24 text-center">
          <CheckCircle2 className="w-12 h-12 mx-auto mb-4" style={{ color: "var(--season-primary)" }} />
          <h1 className="font-display text-2xl mb-2" style={{ color: "var(--season-ink)" }}>
            Vous avez déjà une boutique — {seller.shopName}
          </h1>
          <p className="text-sm mb-2" style={{ color: "var(--season-ink)", opacity: 0.6 }}>
            Statut de vérification : <VerifBadge status={seller.verificationStatus} />
          </p>
          <button
            onClick={() => navigate("/vendeuse/tableau-de-bord")}
            className="mt-6 rounded-full px-7 py-3 text-sm font-semibold"
            style={{ background: "var(--season-primary)", color: "#15100E" }}
          >
            Accéder à mon tableau de bord
          </button>
        </div>
      </Layout>
    );
  }

  const toggleCategory = (slug: string) => {
    const list = form.categories ? form.categories.split(",") : [];
    const next = list.includes(slug) ? list.filter((c) => c !== slug) : [...list, slug];
    setForm({ ...form, categories: next.join(",") });
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (form.shopName.trim().length < 2) return setError("Le nom de la boutique est requis.");
    setError(null);
    apply.mutate(form, {
      onSuccess: () => navigate("/vendeuse/tableau-de-bord"),
      onError: (err) => setError(err instanceof Error ? err.message : "Une erreur est survenue."),
    });
  };

  return (
    <Layout>
      <Seo title="Devenir vendeuse" description="Ouvrez votre boutique sur le marketplace The Queen." />
      <div className="max-w-xl mx-auto px-4 md:px-8 py-16">
        <Store className="w-10 h-10 mb-4" style={{ color: "var(--season-primary)" }} />
        <h1 className="font-display text-3xl mb-2" style={{ color: "var(--season-ink)" }}>Ouvrez votre boutique</h1>
        <p className="text-sm mb-8" style={{ color: "var(--season-ink)", opacity: 0.6 }}>
          Rejoignez les vendeuses vérifiées de The Queen. Votre boutique sera examinée avant publication.
        </p>

        <form onSubmit={submit} className="space-y-3">
          <input
            required
            aria-label="Nom de la boutique"
            placeholder="Nom de la boutique"
            value={form.shopName}
            onChange={(e) => setForm({ ...form, shopName: e.target.value })}
            className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
          />
          <textarea
            aria-label="Description de la boutique"
            placeholder="Description de la boutique"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
          />
          <div className="grid grid-cols-2 gap-3">
            <input
              aria-label="Téléphone"
              placeholder="Téléphone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="rounded-lg px-4 py-3 text-sm outline-none border"
              style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
            />
            <input
              type="email"
              aria-label="Email professionnel"
              placeholder="Email professionnel"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="rounded-lg px-4 py-3 text-sm outline-none border"
              style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
            />
          </div>
          <input
            aria-label="Zone de livraison"
            placeholder="Zone de livraison (ex: Kinshasa, Gombe...)"
            value={form.zone}
            onChange={(e) => setForm({ ...form, zone: e.target.value })}
            className="w-full rounded-lg px-4 py-3 text-sm outline-none border"
            style={{ borderColor: "color-mix(in srgb, var(--season-ink) 15%, transparent)" }}
          />

          <div>
            <p className="text-xs mb-2" style={{ color: "var(--season-ink)", opacity: 0.6 }}>Catégories vendues</p>
            <div className="flex flex-wrap gap-2">
              {CATEGORIES.map((c) => (
                <button
                  type="button"
                  key={c.slug}
                  onClick={() => toggleCategory(c.slug)}
                  className="text-xs px-3 py-1.5 rounded-full border"
                  style={{
                    borderColor: "var(--season-primary)",
                    background: form.categories.includes(c.slug) ? "var(--season-primary)" : "transparent",
                    color: "var(--season-ink)",
                  }}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={apply.isPending}
            className="rounded-full px-8 py-3.5 text-sm font-semibold disabled:opacity-60"
            style={{ background: "var(--season-primary)", color: "#15100E" }}
          >
            {apply.isPending ? "Envoi..." : "Soumettre ma demande"}
          </button>
        </form>
      </div>
    </Layout>
  );
}

export function VerifBadge({ status }: { status: string }) {
  const labels: Record<string, { label: string; color: string }> = {
    pending: { label: "En attente de vérification", color: "#B8860B" },
    verified: { label: "Vérifiée ✓", color: "#1F7A3D" },
    rejected: { label: "Refusée", color: "#B3202D" },
    suspended: { label: "Suspendue", color: "#B3202D" },
  };
  const s = labels[status] ?? labels.pending;
  return <span className="font-semibold" style={{ color: s.color }}>{s.label}</span>;
}
