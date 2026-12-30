import { useSeason } from "../hooks/use-season";
import { Heart, Ghost, Snowflake, Sparkle } from "lucide-react";

/** Subtle floating decorative glyphs matching the active season's motif. Purely decorative, aria-hidden. */
export function SeasonDecor({ className = "" }: { className?: string }) {
  const season = useSeason();
  if (season.motif === "none") return null;

  const Icon = season.motif === "hearts" ? Heart : season.motif === "bats" ? Ghost : season.motif === "snow" ? Snowflake : Sparkle;

  const positions = [
    "top-6 left-[6%] w-4 h-4 opacity-30 rotate-[-12deg]",
    "top-24 left-[85%] w-5 h-5 opacity-20 rotate-[8deg]",
    "top-[45%] left-[3%] w-3 h-3 opacity-25 rotate-[15deg]",
    "top-[60%] left-[92%] w-4 h-4 opacity-20 rotate-[-6deg]",
    "top-[10%] left-[45%] w-3 h-3 opacity-15 rotate-[20deg]",
  ];

  return (
    <div className={`absolute inset-0 overflow-hidden pointer-events-none ${className}`} aria-hidden="true">
      {positions.map((pos, i) => (
        <Icon key={i} className={`absolute ${pos}`} style={{ color: "var(--season-primary)" }} strokeWidth={1.5} />
      ))}
    </div>
  );
}
