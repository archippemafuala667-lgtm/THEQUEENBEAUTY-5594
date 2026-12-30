import { ChevronDown, HelpCircle, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { usePublicPaymentAccounts } from "../queries/orders";

interface Topic {
  id: string;
  title: string;
  steps: string[];
  links?: { label: string; href: string }[];
}

const TOPICS: Topic[] = [
  {
    id: "commander",
    title: "Comment commander ?",
    steps: [
      "Parcourez les catégories (Parfums, Vêtements, Maquillage, Bijoux, Pâtisseries) ou utilisez la recherche.",
      "Ouvrez un produit puis cliquez sur « Ajouter au panier ».",
      "Ouvrez le panier, choisissez livraison ou retrait, puis suivez les étapes jusqu'au paiement.",
    ],
    links: [{ label: "Voir le panier", href: "/panier" }],
  },
  {
    id: "payer",
    title: "Comment payer ?",
    steps: [
      "Le paiement se fait uniquement par Mobile Money.",
      "Une seule catégorie dans le panier : envoyez le montant au numéro de cette catégorie.",
      "Plusieurs catégories : un seul transfert au numéro centralisé.",
      "Saisissez ensuite votre numéro d'envoi ou l'ID de la transaction. Nous vérifions le paiement, puis confirmons par email.",
    ],
    links: [{ label: "Tous les numéros officiels", href: "/paiement-securise" }],
  },
  {
    id: "livraison",
    title: "Livraison et retrait",
    steps: [
      "Livraison à Kinshasa et environs, avec des frais affichés avant de payer.",
      "Le retrait en boutique est aussi possible lorsqu'il est proposé au panier.",
      "Un souci avec une livraison ? Écrivez-nous sur WhatsApp depuis la page Contact.",
    ],
    links: [{ label: "Nous contacter", href: "/about" }],
  },
  {
    id: "compte",
    title: "Mon compte et mes commandes",
    steps: [
      "Créez un compte pour suivre vos commandes et demander un remboursement.",
      "Après votre paiement, la commande reste « En attente de vérification » jusqu'à notre contrôle.",
      "Vous retrouvez l'état de chaque commande dans votre espace compte.",
    ],
    links: [
      { label: "Mon compte", href: "/compte" },
      { label: "Créer un compte", href: "/inscription" },
    ],
  },
  {
    id: "vendre",
    title: "Vendre sur The Queen",
    steps: [
      "Créez un compte, puis déposez une demande de vendeuse.",
      "Après validation, publiez vos produits depuis votre tableau de bord.",
    ],
    links: [
      { label: "Devenir vendeuse", href: "/devenir-vendeuse" },
      { label: "Voir les vendeuses", href: "/vendeuses" },
    ],
  },
];

export function HelpGuide() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const { data: accounts } = usePublicPaymentAccounts();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ouvrir le guide d'aide"
          title="Besoin d'aide ?"
          className="fixed z-40 bottom-16 right-4 md:right-6 w-12 h-12 flex items-center justify-center rounded-full shadow-lg text-xl font-semibold transition-transform hover:scale-105"
          style={{ background: "var(--season-primary)", color: "#15100E" }}
        >
          ?
        </button>
      )}

      {open && (
        <section
          aria-label="Guide d'aide The Queen"
          className="fixed z-50 inset-x-0 bottom-0 md:inset-x-auto md:right-6 md:bottom-16 md:w-[380px] h-[min(600px,85dvh)] flex flex-col rounded-t-2xl md:rounded-2xl overflow-hidden shadow-2xl border bg-white"
          style={{ borderColor: "var(--season-primary)", color: "#15100E" }}
        >
          <header className="flex items-center justify-between px-4 py-3" style={{ background: "var(--season-primary)" }}>
            <div className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5" />
              <div className="leading-tight">
                <p className="font-semibold text-sm">Guide The Queen</p>
                <p className="text-[11px] opacity-80">Choisissez un sujet</p>
              </div>
            </div>
            <button type="button" onClick={close} aria-label="Fermer le guide" className="p-1.5 rounded-full hover:bg-black/10">
              <X className="w-5 h-5" />
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-[#FBF8F3]">
            {TOPICS.map((t) => {
              const isOpen = active === t.id;
              return (
                <div key={t.id} className="rounded-xl bg-white border border-black/10 overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setActive(isOpen ? null : t.id)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-sm font-medium"
                  >
                    {t.title}
                    <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 text-[13px] leading-relaxed text-black/75 space-y-2">
                      <ol className="space-y-1.5 list-decimal pl-4">
                        {t.steps.map((s) => (
                          <li key={s}>{s}</li>
                        ))}
                      </ol>
                      {t.id === "payer" && accounts && (
                        <ul className="rounded-lg bg-[#FBF8F3] border border-black/10 p-3 space-y-1 text-xs">
                          {accounts.map((a) => (
                            <li key={a.key} className="flex justify-between gap-2">
                              <span>{a.label}</span>
                              <span className="font-semibold whitespace-nowrap">{a.number}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                      {t.links && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {t.links.map((l) => (
                            <Link
                              key={l.href}
                              href={l.href}
                              onClick={close}
                              className="text-xs rounded-full border px-3 py-1.5 hover:bg-[var(--season-primary-light)]"
                              style={{ borderColor: "var(--season-primary)" }}
                            >
                              {l.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}
