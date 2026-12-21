import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const canMatch = () =>
  typeof window !== "undefined" && typeof window.matchMedia === "function";

function subscribe(onChange: () => void) {
  if (!canMatch()) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

const getSnapshot = () => canMatch() && window.matchMedia(QUERY).matches;

// True when the visitor has asked their system for less motion.
// Follows the setting live if it changes while the page is open.
export function useReducedMotion() {
  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
