import { createContext, useContext, useEffect, useMemo } from "react";
import { useSeasonOverride } from "../queries/settings";
import { resolveActiveSeason, type SeasonDef } from "../lib/seasons";

const SeasonContext = createContext<SeasonDef | null>(null);

export function SeasonProvider({ children }: { children: React.ReactNode }) {
  const { data: override } = useSeasonOverride();
  const season = useMemo(() => resolveActiveSeason(override), [override]);

  useEffect(() => {
    document.documentElement.setAttribute("data-season", season.id);
    document.documentElement.style.setProperty("--season-primary", season.colors.primary);
    document.documentElement.style.setProperty("--season-primary-light", season.colors.primaryLight);
    document.documentElement.style.setProperty("--season-secondary", season.colors.secondary);
    document.documentElement.style.setProperty("--season-ink", season.colors.ink);
    document.documentElement.style.setProperty("--season-bg", season.colors.bg);
    document.documentElement.style.setProperty("--season-ink-strong", season.colors.inkStrong);
  }, [season]);

  return <SeasonContext.Provider value={season}>{children}</SeasonContext.Provider>;
}

export function useSeason(): SeasonDef {
  const ctx = useContext(SeasonContext);
  if (!ctx) throw new Error("useSeason must be used within SeasonProvider");
  return ctx;
}
