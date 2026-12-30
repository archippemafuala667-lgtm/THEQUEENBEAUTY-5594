import { eq } from "drizzle-orm";
import { db } from "../database";
import * as schema from "../database/schema";

// Manual Mobile Money collection numbers, one per product family.
// Defaults below are the official numbers; admins can change them in Admin → Paramètres
// (stored in the `settings` table under "paymentAccounts").
export const ACCOUNT_DEFS = [
  { key: "patisserie", label: "Pâtisserie", number: "+243851696191" },
  { key: "parfum", label: "Parfum", number: "+243824188534" },
  { key: "haut_normal", label: "Haut de femme normal", number: "+243993376850" },
  { key: "haut_pagne", label: "Haut de vêtement en pagne", number: "+243961289335" },
  { key: "accessoires_maquillage", label: "Accessoires et maquillage", number: "+243851412872" },
  // Used automatically when a cart mixes several families: one single transfer to the central number.
  { key: "centralise", label: "Commande multiple (numéro centralisé)", number: "+243835055784" },
] as const;

export type AccountKey = (typeof ACCOUNT_DEFS)[number]["key"];
export const ACCOUNT_KEYS = ACCOUNT_DEFS.map((a) => a.key) as [AccountKey, ...AccountKey[]];
export const PHONE_RE = /^\+\d{8,15}$/;

export function accountKeyFor(p: {
  category: string;
  subCategory?: string | null;
  name?: string | null;
  tags?: string | null;
}): AccountKey {
  switch (p.category) {
    case "patisserie":
      return "patisserie";
    case "parfums":
      return "parfum";
    case "maquillage":
    case "bijoux":
      return "accessoires_maquillage";
    case "vetements": {
      const hay = `${p.subCategory ?? ""} ${p.name ?? ""} ${p.tags ?? ""}`;
      return /pagne|wax/i.test(hay) ? "haut_pagne" : "haut_normal";
    }
    default:
      return "accessoires_maquillage";
  }
}

export async function loadAccounts() {
  const [row] = await db.select().from(schema.settings).where(eq(schema.settings.key, "paymentAccounts"));
  let overrides: Partial<Record<AccountKey, string>> = {};
  try {
    if (row) overrides = JSON.parse(row.value);
  } catch {
    overrides = {};
  }
  return ACCOUNT_DEFS.map((a) => {
    const o = overrides[a.key];
    return { key: a.key, label: a.label, number: o && PHONE_RE.test(o) ? o : a.number };
  });
}

export interface PlanLine {
  accountKey: AccountKey;
  name: string;
  price: number;
  qty: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// One group per Mobile Money number. The shipping fee is added to the first group so that the
// sum of all group amounts is exactly the order total.
export function buildPlan(lines: PlanLine[], accounts: { key: string; label: string; number: string }[], shippingFee: number) {
  const groups: { key: AccountKey; label: string; number: string; items: string[]; itemsTotal: number; amount: number }[] = [];
  for (const l of lines) {
    let g = groups.find((x) => x.key === l.accountKey);
    if (!g) {
      const acc = accounts.find((a) => a.key === l.accountKey)!;
      g = { key: l.accountKey, label: acc.label, number: acc.number, items: [], itemsTotal: 0, amount: 0 };
      groups.push(g);
    }
    g.items.push(`${l.qty}× ${l.name}`);
    g.itemsTotal = round2(g.itemsTotal + l.price * l.qty);
  }
  // Mixed cart (several families): everything is paid in ONE transfer to the central number.
  if (groups.length > 1) {
    const central = accounts.find((a) => a.key === "centralise")!;
    const merged = {
      key: "centralise" as AccountKey,
      label: central.label,
      number: central.number,
      items: groups.flatMap((g) => g.items),
      itemsTotal: round2(groups.reduce((s, g) => s + g.itemsTotal, 0)),
      amount: 0,
    };
    groups.splice(0, groups.length, merged);
  }
  groups.forEach((g, i) => (g.amount = round2(g.itemsTotal + (i === 0 ? shippingFee : 0))));
  const subtotal = round2(groups.reduce((s, g) => s + g.itemsTotal, 0));
  return { groups, subtotal, shippingFee, total: round2(subtotal + shippingFee) };
}
