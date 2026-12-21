import { useEffect, useSyncExternalStore } from "react";
import { useReducedMotion } from "./useReducedMotion";

// Section-by-section scrolling ("pools") for a page whose sections carry
// data-pool. One wheel flick, or Arrow/Page/Space, glides to the next section
// in about a second. Only on wide screens with a mouse or trackpad, never under
// reduced motion. A section taller than the screen scrolls natively inside
// before moving on. Scrollbar, Tab, Find-in-page, Home/End and touch are untouched.
const QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";
const DURATION = 1;
// trackpad momentum keeps sending wheel events after a glide; while they keep
// coming closer together than this, they are swallowed
const MOMENTUM_GAP = 180;
const EDGE = 4;

// Window events fired around each glide, so motion elsewhere (StripReveal
// headings) can move in step with the section transition.
export const POOL_GLIDE = "pool:glide";
export const POOL_SETTLE = "pool:settle";
export type TPoolGlideDetail = { y: number; duration: number };
const settle = () => window.dispatchEvent(new Event(POOL_SETTLE));

const canMatch = () => typeof window !== "undefined" && typeof window.matchMedia === "function";
function subscribe(onChange: () => void) {
  if (!canMatch()) return () => {};
  const media = window.matchMedia(QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getSnapshot = () => canMatch() && window.matchMedia(QUERY).matches;

// where a section's top lands: just under the sticky menu, measured as it is
// once stuck (at the very top of the page the top bar still sits above it)
function headerOffset() {
  const header = document.querySelector<HTMLElement>("body header");
  return header ? header.offsetHeight + 8 : 0;
}

// The section being read while section scrolling is on: the last one whose top
// has reached the spot under the menu (the first one at the top of the page).
// Null when section scrolling is off or the page has no sections.
export function activePool(): HTMLElement | null {
  if (!getSnapshot()) return null;
  const pools = [...document.querySelectorAll<HTMLElement>("[data-pool]")];
  if (pools.length === 0) return null;
  const line = headerOffset() + EDGE * 3;
  let active = pools[0];
  pools.forEach((p) => {
    if (p.getBoundingClientRect().top <= line) active = p;
  });
  return active;
}

// the scroll position to glide to, or null to let the browser scroll natively
function poolTarget(dir: 1 | -1): number | null {
  const pools = [...document.querySelectorAll<HTMLElement>("[data-pool]")];
  if (pools.length === 0) return null;
  const y = window.scrollY;
  const view = window.innerHeight - headerOffset();
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  const offset = headerOffset();
  const tops = pools.map((p, i) => (i === 0 ? 0 : Math.round(p.getBoundingClientRect().top + y - offset)));
  const heights = pools.map((p) => p.offsetHeight);

  let idx = -1;
  tops.forEach((t, i) => {
    if (t <= y + EDGE) idx = i;
  });

  if (dir > 0) {
    if (idx === -1) return tops[0];
    const bottom = pools[idx].getBoundingClientRect().bottom;
    // still more of this section below the fold: scroll through it
    if (bottom > window.innerHeight + EDGE) return null;
    if (idx + 1 < pools.length) return Math.min(tops[idx + 1], maxY);
    // past the last section: settle at the very end (the footer)
    return y < maxY - EDGE ? maxY : null;
  }

  if (idx === -1) return null;
  if (y > tops[idx] + EDGE) {
    // partway into a section: a tall one scrolls back natively, a short one settles at its top
    return heights[idx] > view ? null : tops[idx];
  }
  if (idx === 0) return null;
  const prev = idx - 1;
  // a tall previous section is entered from its end
  return heights[prev] > view ? Math.max(tops[prev], tops[prev] + heights[prev] - view) : tops[prev];
}

const isTyping = (el: Element | null) =>
  !!el &&
  (el instanceof HTMLInputElement ||
    el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement ||
    (el as HTMLElement).isContentEditable);

export function usePoolScroll() {
  const reduce = useReducedMotion();
  const wide = useSyncExternalStore(subscribe, getSnapshot, () => false);
  const enabled = wide && !reduce;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let gliding = false;
    let lastWheel = 0;
    let swallowing = false;
    let glide: (y: number) => void = (y) => window.scrollTo(0, y);
    let stop = () => {};

    Promise.all([import("gsap"), import("gsap/ScrollToPlugin")]).then(([{ gsap }, { ScrollToPlugin }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollToPlugin);
      glide = (y) => {
        gliding = true;
        swallowing = true;
        window.dispatchEvent(
          new CustomEvent<TPoolGlideDetail>(POOL_GLIDE, { detail: { y, duration: DURATION * 1000 } })
        );
        const tween = gsap.to(window, {
          scrollTo: { y, autoKill: false },
          duration: DURATION,
          ease: "power3.inOut",
          onComplete: () => {
            gliding = false;
            settle();
          },
        });
        stop = () => {
          tween.kill();
          if (gliding) settle();
        };
      };
    });

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.deltaY === 0) return;
      const now = performance.now();
      const gap = now - lastWheel;
      lastWheel = now;
      if (gliding || (swallowing && gap < MOMENTUM_GAP)) {
        e.preventDefault();
        return;
      }
      swallowing = false;
      const target = poolTarget(e.deltaY > 0 ? 1 : -1);
      if (target === null) return;
      e.preventDefault();
      glide(target);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      if (isTyping(active)) return;
      let dir: 1 | -1 | 0 = 0;
      if (e.key === "ArrowDown" || e.key === "PageDown") dir = 1;
      else if (e.key === "ArrowUp" || e.key === "PageUp") dir = -1;
      else if (e.key === " ") {
        // Space on a button or link presses it
        if (active instanceof HTMLButtonElement || active instanceof HTMLAnchorElement) return;
        dir = e.shiftKey ? -1 : 1;
      }
      if (!dir) return;
      if (gliding) {
        e.preventDefault();
        return;
      }
      const target = poolTarget(dir);
      if (target === null) return;
      e.preventDefault();
      glide(target);
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      cancelled = true;
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
    };
  }, [enabled]);
}
