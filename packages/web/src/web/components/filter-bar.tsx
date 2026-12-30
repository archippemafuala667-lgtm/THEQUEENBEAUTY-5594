import { Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";

interface FilterBarProps {
  tags: string[];
  activeTag: string | null;
  onTagChange: (tag: string | null) => void;
  search: string;
  onSearchChange: (v: string) => void;
  sort: "price_asc" | "price_desc" | "newest" | undefined;
  onSortChange: (v: "price_asc" | "price_desc" | "newest" | undefined) => void;
  maxPrice: number | undefined;
  onMaxPriceChange: (v: number | undefined) => void;
  priceCeiling: number;
}

export function FilterBar({
  tags,
  activeTag,
  onTagChange,
  search,
  onSearchChange,
  sort,
  onSortChange,
  maxPrice,
  onMaxPriceChange,
  priceCeiling,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="mb-8">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--season-ink)]/40" />
          <input
            aria-label="Rechercher dans cette catégorie"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Rechercher dans cette catégorie..."
            className="w-full bg-white border border-[var(--season-primary)]/25 rounded-full pl-10 pr-4 py-2.5 text-sm outline-none focus:border-[var(--season-primary)]"
            style={{ color: "var(--season-ink)" }}
          />
        </div>
        <button
          onClick={() => setExpanded((e) => !e)}
          className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-sm shrink-0"
          style={{ borderColor: "var(--season-primary)", color: "var(--season-ink)" }}
        >
          <SlidersHorizontal className="w-4 h-4" /> Filtres
        </button>
      </div>

      {expanded && (
        <div className="mt-4 p-4 rounded-xl bg-white/60 border border-[var(--season-primary)]/15 flex flex-col md:flex-row gap-5">
          <div className="flex-1">
            <p className="text-xs uppercase tracking-wider text-[var(--season-ink)]/50 mb-2">Tags</p>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => onTagChange(null)}
                className="text-xs px-3 py-1.5 rounded-full border"
                style={{
                  borderColor: "var(--season-primary)",
                  background: !activeTag ? "var(--season-primary)" : "transparent",
                  color: !activeTag ? "var(--season-ink)" : "var(--season-ink)",
                }}
              >
                Tous
              </button>
              {tags.map((t) => (
                <button
                  key={t}
                  onClick={() => onTagChange(t)}
                  className="text-xs px-3 py-1.5 rounded-full border capitalize"
                  style={{
                    borderColor: "var(--season-primary)",
                    background: activeTag === t ? "var(--season-primary)" : "transparent",
                    color: "var(--season-ink)",
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div className="w-full md:w-56">
            <p className="text-xs uppercase tracking-wider text-[var(--season-ink)]/50 mb-2">
              Prix max: {maxPrice ? `$${maxPrice}` : "Tous"}
            </p>
            <input
              type="range"
              aria-label="Prix maximum"
              min={0}
              max={priceCeiling}
              step={1}
              value={maxPrice ?? priceCeiling}
              onChange={(e) => onMaxPriceChange(Number(e.target.value) === priceCeiling ? undefined : Number(e.target.value))}
              className="w-full accent-[var(--season-primary)]"
            />
          </div>

          <div className="w-full md:w-48">
            <p className="text-xs uppercase tracking-wider text-[var(--season-ink)]/50 mb-2">Trier par</p>
            <select
              value={sort ?? ""}
              onChange={(e) => onSortChange((e.target.value || undefined) as any)}
              className="w-full text-sm border border-[var(--season-primary)]/25 rounded-lg px-3 py-2 bg-white outline-none"
              style={{ color: "var(--season-ink)" }}
            >
              <option value="">Pertinence</option>
              <option value="price_asc">Prix croissant</option>
              <option value="price_desc">Prix décroissant</option>
              <option value="newest">Nouveautés</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
