import { Sparkles, Shirt, Gem, Cookie, Palette } from "lucide-react";

export interface CategoryDef {
  slug: string;
  label: string;
  path: string;
  icon: typeof Sparkles;
  tags: string[];
  description: string;
}

export const CATEGORIES: CategoryDef[] = [
  {
    slug: "parfums",
    label: "Parfums",
    path: "/parfums",
    icon: Sparkles,
    tags: ["floral", "boisé", "oriental", "sucré", "romantique"],
    description: "Eaux de parfum et eaux de toilette, du floral léger à l'oriental envoûtant.",
  },
  {
    slug: "vetements",
    label: "Vêtements",
    path: "/vetements",
    icon: Shirt,
    tags: ["pagne", "casual", "chic", "soirée", "wax"],
    description: "Hauts, ensembles et tenues en pagne — du quotidien aux grandes occasions.",
  },
  {
    slug: "maquillage",
    label: "Maquillage",
    path: "/maquillage",
    icon: Palette,
    tags: ["lèvres", "yeux", "teint", "glow", "mat"],
    description: "Teint, yeux et lèvres — de quoi sublimer chaque occasion.",
  },
  {
    slug: "bijoux",
    label: "Boucles d'oreilles & Accessoires",
    path: "/bijoux",
    icon: Gem,
    tags: ["chic", "quotidien", "doré", "soirée"],
    description: "Boucles d'oreilles, colliers, bracelets et pochettes pour parfaire chaque tenue.",
  },
  {
    slug: "patisserie",
    label: "Pâtisseries & Snacks",
    path: "/patisserie",
    icon: Cookie,
    tags: ["sucré", "salé", "événement", "box"],
    description: "Cupcakes, samoussas, beignets et autres douceurs, préparés avec amour.",
  },
];

export function getCategory(slug: string): CategoryDef | undefined {
  return CATEGORIES.find((c) => c.slug === slug);
}
