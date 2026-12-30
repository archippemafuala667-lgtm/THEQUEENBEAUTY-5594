import { useEffect, useState } from "react";
import { Check, X } from "lucide-react";
import {
  useConfirmPayment,
  useRejectPayment,
  usePaymentAccounts,
  useSetPaymentAccounts,
} from "../queries/admin";
import { formatPhone, whatsappLink } from "../lib/whatsapp";

export interface ProofLine {
  key: string;
  label: string;
  number: string;
  amount: number;
  reference: string;
}

export function parseProof(raw: string | null | undefined): ProofLine[] {
  try {
    return raw ? (JSON.parse(raw) as ProofLine[]) : [];
  } catch {
    return [];
  }
}

/** Manual Mobile Money check for one order: shows what the customer declared, then confirm / refuse. */
export function PaymentProofCell({
  orderId,
  orderNumber,
  status,
  proof,
  duplicates,
}: {
  orderId: number;
  orderNumber: string;
  status: string;
  proof: ProofLine[];
  duplicates: Set<string>;
}) {
  const confirm = useConfirmPayment();
  const reject = useRejectPayment();
  const [err, setErr] = useState<string | null>(null);
  const pending = status === "pending_verification";
  const onErr = (e: unknown) => setErr(e instanceof Error ? e.message : "Erreur");

  if (proof.length === 0) return <span className="text-[var(--season-ink-strong)]/40">—</span>;
  return (
    <div className="space-y-2 min-w-[220px]">
      {proof.map((p) => (
        <div key={p.key} className="text-[11px] leading-snug">
          <span className="font-medium">{p.label}</span> · ${p.amount.toFixed(2)} → {formatPhone(p.number)}
          <br />
          Réf. client : <strong className="break-all">{p.reference}</strong>
          {duplicates.has(p.reference.toLowerCase()) && (
            <span className="ml-1 text-red-700 font-semibold">⚠ déjà utilisée sur une autre commande</span>
          )}
        </div>
      ))}
      {pending && (
        <div className="flex flex-wrap gap-2">
          <button
            disabled={confirm.isPending}
            onClick={() => {
              setErr(null);
              if (window.confirm(`Confirmer la réception du paiement de ${orderNumber} ?`)) confirm.mutate({ orderId }, { onError: onErr });
            }}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold disabled:opacity-50"
            style={{ background: "#2f7d4f", color: "#fff" }}
          >
            <Check className="w-3 h-3" /> Confirmer
          </button>
          <button
            disabled={reject.isPending}
            onClick={() => {
              setErr(null);
              const reason = window.prompt(`Motif du refus pour ${orderNumber} (visible par la cliente) :`, "Transfert introuvable");
              if (reason !== null) reject.mutate({ orderId, reason: reason.slice(0, 200) }, { onError: onErr });
            }}
            className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold disabled:opacity-50"
            style={{ background: "#9b1c31", color: "#fff" }}
          >
            <X className="w-3 h-3" /> Refuser
          </button>
        </div>
      )}
      {err && <p role="alert" className="text-[11px] text-red-700">{err}</p>}
    </div>
  );
}

/** Admin → Paramètres: edit the Mobile Money number tied to each product family. */
export function PaymentAccountsEditor() {
  const { data } = usePaymentAccounts();
  const save = useSetPaymentAccounts();
  const [vals, setVals] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (data) setVals(Object.fromEntries(data.map((a) => [a.key, a.number])));
  }, [data]);

  if (!data) return null;
  return (
    <div className="p-6 rounded-xl bg-white border border-[var(--season-primary)]/15" style={{ color: "var(--season-ink-strong)" }}>
      <h2 className="font-display text-xl mb-1">Numéros Mobile Money par catégorie</h2>
      <p className="text-xs opacity-60 mb-4">
        Affichés automatiquement aux clientes selon la catégorie des produits du panier. Format international : +243XXXXXXXXX.
      </p>
      <div className="space-y-3 max-w-xl">
        {data.map((a) => (
          <label key={a.key} className="grid grid-cols-[1fr_auto] sm:grid-cols-[220px_1fr_auto] items-center gap-3 text-sm">
            <span>{a.label}</span>
            <input
              aria-label={`Numéro ${a.label}`}
              value={vals[a.key] ?? ""}
              onChange={(e) => setVals((v) => ({ ...v, [a.key]: e.target.value.replace(/[^\d+]/g, "") }))}
              className="rounded-lg px-3 py-2 text-sm border outline-none bg-white min-w-0"
              style={{ borderColor: "color-mix(in srgb, #231A16 25%, transparent)" }}
            />
            <a href={whatsappLink(vals[a.key] ?? a.number)} target="_blank" rel="noopener noreferrer" className="text-xs underline hidden sm:inline">
              WhatsApp
            </a>
          </label>
        ))}
      </div>
      <div className="flex items-center gap-3 mt-4">
        <button
          disabled={save.isPending}
          onClick={() => {
            setMsg(null);
            save.mutate(
              { accounts: vals as never },
              { onSuccess: () => setMsg("Numéros enregistrés ✓"), onError: (e) => setMsg(e instanceof Error ? e.message : "Numéro invalide") },
            );
          }}
          className="rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-50"
          style={{ background: "var(--season-primary)", color: "#15100E" }}
        >
          {save.isPending ? "Enregistrement..." : "Enregistrer les numéros"}
        </button>
        {msg && <output className="text-xs">{msg}</output>}
      </div>
    </div>
  );
}
