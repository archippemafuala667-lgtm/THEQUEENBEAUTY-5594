import { Link, useLocation } from "wouter";
import { CATEGORIES } from "../lib/categories";

/** Small pill row linking between the 5 category pages — shown at the top of each category page. */
export function CategoryNav() {
  const [location] = useLocation();

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
      {CATEGORIES.map((c) => {
        const Icon = c.icon;
        const active = location === c.path;
        return (
          <Link
            key={c.slug}
            to={c.path}
            className="flex items-center gap-1.5 text-xs whitespace-nowrap px-3.5 py-2 rounded-full border shrink-0"
            style={{
              borderColor: "var(--season-primary)",
              background: active ? "var(--season-primary)" : "transparent",
              color: "var(--season-ink)",
            }}
          >
            <Icon className="w-3.5 h-3.5" />
            {c.label}
          </Link>
        );
      })}
    </div>
  );
}
