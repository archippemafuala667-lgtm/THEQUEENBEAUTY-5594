import { useEffect, useState, useSyncExternalStore } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { orpc } from "../lib/api";

const LOCAL_KEY = "the-queen-reduce-motion";
const LOCAL_EVENT = "the-queen-reduce-motion-change";

function readLocal(): boolean | null {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw === null ? null : raw === "true";
  } catch {
    return null;
  }
}

function subscribeLocal(cb: () => void) {
  window.addEventListener(LOCAL_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(LOCAL_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Global (admin) toggle, defaulting to false — animations are on by default site-wide. */
export function useGlobalReduceMotion() {
  return useQuery(orpc.settings.getReduceMotion.queryOptions());
}

export function useSetGlobalReduceMotion() {
  const qc = useQueryClient();
  return useMutation(
    orpc.settings.setReduceMotion.mutationOptions({
      onSuccess: () => qc.invalidateQueries({ queryKey: orpc.settings.getReduceMotion.key() }),
    }),
  );
}

/**
 * Effective "reduce motion" for the current visitor: true if the OS says so, if the
 * admin turned it on site-wide, or if this visitor personally opted out of animations.
 * Every animated component in the app should read this instead of hardcoding motion.
 */
export function useReducedMotion(): { reduced: boolean; personalOverride: boolean | null; setPersonalOverride: (v: boolean | null) => void } {
  const { data: globalReduce } = useGlobalReduceMotion();
  const [osReduce, setOsReduce] = useState(false);
  const personalOverride = useSyncExternalStore(subscribeLocal, readLocal, () => null);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setOsReduce(mq.matches);
    const listener = (e: MediaQueryListEvent) => setOsReduce(e.matches);
    mq.addEventListener("change", listener);
    return () => mq.removeEventListener("change", listener);
  }, []);

  const setPersonalOverride = (v: boolean | null) => {
    try {
      if (v === null) localStorage.removeItem(LOCAL_KEY);
      else localStorage.setItem(LOCAL_KEY, String(v));
    } catch {
      // ignore storage errors (private mode etc.)
    }
    // Notify every hook instance in this tab (the storage event only fires in other tabs).
    window.dispatchEvent(new Event(LOCAL_EVENT));
  };

  const reduced = personalOverride ?? (Boolean(globalReduce) || osReduce);
  return { reduced, personalOverride, setPersonalOverride };
}
