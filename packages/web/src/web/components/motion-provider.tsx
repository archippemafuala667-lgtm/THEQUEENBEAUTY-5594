import { useEffect } from "react";
import { MotionConfig } from "motion/react";
import { useReducedMotion } from "../hooks/use-reduced-motion";

/**
 * Wires the effective reduced-motion state (OS + admin toggle + personal override)
 * into both plain CSS (via a `data-reduce-motion` attribute on <html>, see styles.css)
 * and the `motion` library (via MotionConfig), so every animated component in the app
 * — CSS keyframes or <motion.div> — degrades consistently in one place.
 */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  const { reduced } = useReducedMotion();

  useEffect(() => {
    document.documentElement.setAttribute("data-reduce-motion", String(reduced));
  }, [reduced]);

  return <MotionConfig reducedMotion={reduced ? "always" : "never"}>{children}</MotionConfig>;
}
