import { Link } from "wouter";
import { useSeason } from "../hooks/use-season";
import { SeasonDecor } from "./season-decor";
import { Badge25 } from "./badge25";

/** Hero banner whose copy, colors and CTA come entirely from the active season definition. */
export function SeasonBanner() {
  const season = useSeason();

  return (
    <section
      className="relative overflow-hidden rounded-2xl md:rounded-3xl mx-4 md:mx-8 mt-4 md:mt-6"
      style={{
        background: `linear-gradient(135deg, var(--season-primary-light) 0%, var(--season-bg) 55%, var(--season-secondary) 130%)`,
      }}
    >
      <SeasonDecor />
      <div className="relative px-6 md:px-16 py-16 md:py-24 max-w-3xl">
        <span
          className="inline-block text-xs uppercase tracking-[0.25em] px-3 py-1.5 rounded-full mb-5 queen-reveal"
          style={{ background: "var(--season-primary)", color: "#fff" }}
        >
          {season.eyebrow}
        </span>
        <h1
          className="font-display text-3xl sm:text-4xl md:text-6xl leading-[1.05] text-balance queen-reveal"
          style={{ color: "var(--season-ink)", animationDelay: "80ms" }}
        >
          {season.headline}
        </h1>
        <p
          className="mt-5 text-sm md:text-lg max-w-xl queen-reveal"
          style={{ color: "var(--season-ink)", opacity: 0.75, animationDelay: "160ms" }}
        >
          {season.subheadline}
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4 queen-reveal" style={{ animationDelay: "240ms" }}>
          <Link
            to={`/${season.spotlightCategories[0] ?? "parfums"}`}
            className="rounded-full px-7 py-3.5 text-sm font-semibold"
            style={{ background: "var(--season-ink)", color: "#fff" }}
          >
            {season.cta}
          </Link>
          <p className="text-xs md:text-sm italic" style={{ color: "var(--season-ink)", opacity: 0.6 }}>
            {season.promoText}
          </p>
        </div>
      </div>
      <Badge25 className="absolute top-5 right-5 hidden sm:flex" />
    </section>
  );
}
