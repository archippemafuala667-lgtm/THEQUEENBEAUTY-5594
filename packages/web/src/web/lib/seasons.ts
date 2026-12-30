// Seasonal theme module — see design.md for the full rationale.
// Each theme defines: date range (month/day, inclusive), CSS variable overrides,
// hero copy, decorative motif, and which product categories/tags to spotlight.
// Manual override (stored server-side via settings.seasonOverride) always wins over date detection.

export type SeasonId = "normal" | "valentine" | "halloween" | "noel" | "nouvelan";

export interface SeasonDef {
  id: SeasonId;
  label: string;
  // inclusive [monthStart, dayStart] -> [monthEnd, dayEnd], month is 1-12
  range: [[number, number], [number, number]] | null; // null = default/fallback
  colors: {
    primary: string; // main accent
    primaryLight: string;
    secondary: string;
    // `ink` is the general text color used all over the site (headings, body
    // copy, outline-button labels) and it MUST contrast with `bg`, since every
    // page is wrapped in `bg-[var(--season-bg)]` (see layout.tsx/auth-shell.tsx).
    // That's why it's dark for the light-bg seasons but light for the dark-bg
    // ones (halloween, nouvelan) — it always needs to read against `bg`.
    ink: string;
    bg: string;
    // `inkStrong` is always a near-black color, independent of `bg`. A handful
    // of spots use ink as a *structural dark surface* rather than text-on-bg —
    // the footer's own background, a couple of solid CTA pill backgrounds, and
    // the photo gradient overlay on the homepage hero — and those must stay
    // dark in every season (they pair with white or primary, not with `bg`).
    inkStrong: string;
  };
  motif: string; // emoji-free decorative glyph key used by <SeasonDecor/>
  eyebrow: string;
  headline: string;
  subheadline: string;
  cta: string;
  promoText: string;
  spotlightCategories: string[]; // category slugs to feature on homepage
  spotlightTags: string[];
}

export const SEASONS: SeasonDef[] = [
  {
    id: "valentine",
    label: "Saint-Valentin",
    range: [[2, 1], [2, 14]],
    colors: {
      primary: "#C9184A",
      primaryLight: "#F3B7C4",
      secondary: "#D4A574",
      ink: "#2B1013",
      bg: "#FFF3F5",
      inkStrong: "#2B1013",
    },
    motif: "hearts",
    eyebrow: "Édition Saint-Valentin",
    headline: "Pour une soirée inoubliable avec ton amoureux",
    subheadline: "Si tu veux sentir bon et séduire, découvre nos parfums subliminaux et nos coffrets cadeaux dorés.",
    cta: "Voir les coffrets cadeaux",
    promoText: "— 100 000 façons de dire je t'aime, une boutique The Queen.",
    spotlightCategories: ["parfums", "bijoux"],
    spotlightTags: ["romantique", "cadeau", "floral"],
  },
  {
    id: "halloween",
    label: "Halloween",
    range: [[10, 1], [10, 31]],
    colors: {
      primary: "#E8722C",
      primaryLight: "#F2A65A",
      secondary: "#6B3FA0",
      ink: "#F5E9DA",
      bg: "#1B1414",
      inkStrong: "#15100E",
    },
    motif: "bats",
    eyebrow: "Édition spéciale Halloween",
    headline: "Une élégance qui fait frissonner",
    subheadline: "Parfums plus intenses, maquillage plus foncé, accessoires noir & or — série limitée Halloween.",
    cta: "Découvrir l'édition Halloween",
    promoText: "Envoûtante de la tête aux pieds, jusqu'au 31 octobre.",
    spotlightCategories: ["maquillage", "parfums"],
    spotlightTags: ["intense", "édition spéciale"],
  },
  {
    id: "noel",
    label: "Noël",
    range: [[12, 1], [12, 26]],
    colors: {
      primary: "#B3202D",
      primaryLight: "#E4B7A0",
      secondary: "#1F5C3D",
      ink: "#1C1410",
      bg: "#FFF8EF",
      inkStrong: "#1C1410",
    },
    motif: "snow",
    eyebrow: "Édition de Noël",
    headline: "Offrez la magie des fêtes, en version dorée",
    subheadline: "Coffrets cadeaux, parfums de luxe, tenues de fête et pâtisseries de Noël — tout pour briller.",
    cta: "Voir les coffrets de Noël",
    promoText: "Livraison avant le 24 décembre, sur commande à temps.",
    spotlightCategories: ["parfums", "patisserie"],
    spotlightTags: ["cadeau", "fête"],
  },
  {
    id: "nouvelan",
    label: "Nouvel An",
    range: [[12, 27], [1, 15]],
    colors: {
      primary: "#D4AF37",
      primaryLight: "#EFE0A8",
      secondary: "#15100E",
      ink: "#F3EADD",
      bg: "#0F0D0C",
      inkStrong: "#15100E",
    },
    motif: "sparkle",
    eyebrow: "Nouvel An",
    headline: "Entrez dans l'année en reine",
    subheadline: "Tenues de soirée, parfums intenses et accessoires brillants pour un réveillon inoubliable.",
    cta: "Voir les tenues de soirée",
    promoText: "Bonne année ✨ de la part de toute l'équipe The Queen.",
    spotlightCategories: ["vetements", "bijoux"],
    spotlightTags: ["soirée", "brillant"],
  },
  {
    id: "normal",
    label: "Collection",
    range: null,
    colors: {
      primary: "#C9A24B",
      primaryLight: "#E8CD8A",
      secondary: "#C98A93",
      ink: "#211714",
      bg: "#FBF7F2",
      inkStrong: "#211714",
    },
    motif: "none",
    eyebrow: "The Queen Boutique",
    headline: "Sois la reine de ton propre style",
    subheadline: "Parfums, mode, maquillage, bijoux et douceurs — une boutique pensée pour toi, du quotidien aux grandes occasions.",
    cta: "Découvrir la collection",
    promoText: "Nouveaux arrivages chaque semaine.",
    spotlightCategories: ["parfums", "vetements", "patisserie"],
    spotlightTags: [],
  },
];

function inRange(date: Date, range: [[number, number], [number, number]]): boolean {
  const [[sm, sd], [em, ed]] = range;
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const val = m * 100 + d;
  const start = sm * 100 + sd;
  const end = em * 100 + ed;
  if (start <= end) return val >= start && val <= end;
  // wraps across year boundary (e.g. nouvelan: Dec 27 -> Jan 15)
  return val >= start || val <= end;
}

export function detectSeasonByDate(date: Date = new Date()): SeasonId {
  for (const s of SEASONS) {
    if (s.range && inRange(date, s.range)) return s.id;
  }
  return "normal";
}

export function getSeason(id: SeasonId): SeasonDef {
  return SEASONS.find((s) => s.id === id) ?? SEASONS[SEASONS.length - 1];
}

export function resolveActiveSeason(override: string | undefined | null): SeasonDef {
  const id = override && override !== "auto" ? (override as SeasonId) : detectSeasonByDate();
  return getSeason(id);
}
