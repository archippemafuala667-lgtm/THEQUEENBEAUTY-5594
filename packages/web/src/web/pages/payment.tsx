import { Copy, MessageCircle, ShieldCheck, Smartphone } from "lucide-react";
import { useState } from "react";
import { Layout } from "../components/layout";
import { Seo } from "../components/seo";
import { formatPhone, whatsappLink } from "../lib/whatsapp";
import { usePublicPaymentAccounts } from "../queries/orders";

const STEPS = [
  "Ajoutez vos articles au panier : une seule catégorie, le site affiche le numéro de cette catégorie ; plusieurs catégories, un seul transfert au numéro centralisé.",
  "Envoyez le montant exact par Mobile Money (Orange Money, M-Pesa, Airtel Money…) au numéro indiqué.",
  "Saisissez votre numéro d'envoi ou l'identifiant de la transaction, puis validez la commande.",
  "Votre commande passe en « En attente de vérification ». Nous contrôlons le paiement puis confirmons par email.",
];

export default function PaymentPage() {
  const { data: accounts, isLoading } = usePublicPaymentAccounts();
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (n: string) => {
    try {
      await navigator.clipboard.writeText(n);
      setCopied(n);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <Layout>
      <Seo
        title="Paiement Mobile Money"
        description="The Queen accepte uniquement le paiement par Mobile Money. Un numéro officiel par catégorie de produits, vérification manuelle de chaque paiement."
      />

      <div className="max-w-[1000px] mx-auto px-4 md:px-8 py-14">
        <div className="flex items-center gap-3 mb-2">
          <ShieldCheck className="w-6 h-6" style={{ color: "var(--season-primary)" }} />
          <h1 className="font-display text-3xl" style={{ color: "var(--season-ink)" }}>Paiement Mobile Money</h1>
        </div>
        <p className="text-sm text-[var(--season-ink)]/60 mb-8 max-w-2xl">
          The Queen accepte uniquement le Mobile Money. Chaque catégorie de produits a son numéro officiel de réception.
          Chaque paiement est vérifié manuellement avant la préparation de votre commande.
        </p>

        <ol className="grid md:grid-cols-2 gap-4 mb-12">
          {STEPS.map((s, i) => (
            <li key={s} className="p-5 rounded-xl bg-white border border-[var(--season-primary)]/15 flex gap-3">
              <span
                className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-xs font-semibold"
                style={{ background: "var(--season-primary)", color: "#15100E" }}
              >
                {i + 1}
              </span>
              <p className="text-xs text-[var(--season-ink)]/70 leading-relaxed">{s}</p>
            </li>
          ))}
        </ol>

        <h2 className="font-display text-xl mb-4" style={{ color: "var(--season-ink)" }}>Nos numéros officiels</h2>
        {isLoading && <p className="text-sm text-[var(--season-ink)]/60">Chargement…</p>}
        <div className="grid md:grid-cols-2 gap-4">
          {accounts?.map((a) => (
            <div key={a.key} className="p-5 rounded-xl bg-white border border-[var(--season-primary)]/15">
              <Smartphone className="w-5 h-5 mb-2" style={{ color: "var(--season-primary)" }} />
              <h3 className="font-medium text-sm" style={{ color: "var(--season-ink)" }}>{a.label}</h3>
              <p className="font-display text-lg my-1" style={{ color: "var(--season-ink)" }}>{formatPhone(a.number)}</p>
              <div className="flex flex-wrap gap-2 mt-3">
                <button
                  type="button"
                  onClick={() => copy(a.number)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[var(--season-primary)]/30 px-3 py-1.5 text-xs"
                >
                  <Copy className="w-3.5 h-3.5" /> {copied === a.number ? "Copié" : "Copier"}
                </button>
                <a
                  href={whatsappLink(a.number, `Bonjour The Queen, j'ai une question sur un paiement (${a.label}).`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium"
                  style={{ background: "var(--season-primary)", color: "#15100E" }}
                >
                  <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                </a>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-10 p-5 rounded-xl bg-[var(--season-primary-light)]/20 border border-[var(--season-primary)]/20">
          <p className="text-xs text-[var(--season-ink)]/60 leading-relaxed">
            <strong style={{ color: "var(--season-ink)" }}>Important :</strong> payez uniquement aux numéros affichés sur ce site.
            Ne communiquez jamais votre code PIN Mobile Money. En cas de doute, écrivez-nous sur WhatsApp avec votre numéro de commande.
          </p>
        </div>
      </div>
    </Layout>
  );
}
