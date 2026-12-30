import { useState } from "react";
import { Copy, Check, MessageCircle, Smartphone } from "lucide-react";
import { formatPhone, whatsappLink } from "../lib/whatsapp";

export interface PlanGroup {
  key: string;
  label: string;
  number: string;
  items: string[];
  amount: number;
}

interface Props {
  groups: PlanGroup[];
  /** When provided, shows one reference input per number (summary step). */
  references?: Record<string, string>;
  onReference?: (key: string, value: string) => void;
  orderNumber?: string;
}

function CopyButton({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label="Copier le numéro"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        });
      }}
      className="inline-flex items-center gap-1 text-xs underline"
    >
      {done ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
      {done ? "Copié" : "Copier"}
    </button>
  );
}

/** Shows, for each product family in the cart, the official Mobile Money number and the exact amount to send. */
export function ManualPayment({ groups, references, onReference, orderNumber }: Props) {
  return (
    <div className="space-y-4" style={{ color: "var(--season-ink-strong)" }}>
      {groups.some((g) => g.key === "centralise") && (
        <p className="text-xs p-3 rounded-lg" style={{ background: "var(--season-primary-light)", color: "#15100E" }}>
          Votre panier contient plusieurs catégories : effectuez <strong>un seul transfert</strong> du montant total vers le numéro centralisé ci-dessous.
        </p>
      )}
      {groups.map((g) => {
        const msg = `Bonjour The Queen, je souhaite payer ${g.amount.toFixed(2)} $ (${g.label})${orderNumber ? ` pour la commande ${orderNumber}` : ""}. Voici ma preuve de paiement :`;
        return (
          <div key={g.key} className="p-4 rounded-xl bg-white border" style={{ borderColor: "var(--season-primary)" }}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-wider opacity-60">{g.label}</p>
                <p className="font-display text-xl mt-1 flex items-center gap-2">
                  <Smartphone className="w-5 h-5 shrink-0" style={{ color: "var(--season-primary)" }} />
                  <span data-testid={`momo-${g.key}`}>{formatPhone(g.number)}</span>
                </p>
              </div>
              <p className="text-right shrink-0">
                <span className="block text-xs opacity-60">Montant à envoyer</span>
                <span className="font-semibold text-lg">${g.amount.toFixed(2)}</span>
              </p>
            </div>
            <p className="text-xs opacity-70 mt-2 break-words">{g.items.join(" · ")}</p>
            <div className="flex flex-wrap items-center gap-4 mt-3">
              <CopyButton value={g.number} />
              <a
                href={whatsappLink(g.number, msg)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs underline"
              >
                <MessageCircle className="w-3.5 h-3.5" /> Écrire sur WhatsApp
              </a>
            </div>
            {references && onReference && (
              <label className="block mt-4">
                <span className="text-xs font-medium">Après votre transfert : votre numéro d'expéditeur ou l'ID de transaction</span>
                <input
                  value={references[g.key] ?? ""}
                  onChange={(e) => onReference(g.key, e.target.value)}
                  maxLength={40}
                  autoComplete="off"
                  placeholder="Ex : +243 8X XXX XXXX ou ID reçu par SMS"
                  aria-label={`Numéro d'expéditeur ou ID de transaction — ${g.label}`}
                  className="mt-1.5 w-full rounded-lg px-4 py-3 text-sm outline-none border bg-white"
                  style={{ borderColor: "color-mix(in srgb, #231A16 25%, transparent)" }}
                />
              </label>
            )}
          </div>
        );
      })}
      <p className="text-xs opacity-70">
        Envoyez uniquement le montant indiqué. Ne partagez jamais votre code PIN Mobile Money. Votre commande passera en
        « En attente de vérification » jusqu'à confirmation de votre transfert par notre équipe.
      </p>
    </div>
  );
}
