import { useEffect, useSyncExternalStore } from "react";
import { useReducedMotion } from "./useReducedMotion";
import { createWheelGesture, glideDuration, glideEase } from "../utils/glide";

// Section-by-section scrolling ("pools") for a page whose sections carry
// data-pool. One wheel flick, or Arrow/Page/Space, glides to the next section.
// The glide leaves softly and lands on a long tail. A new flick while gliding
// is never ignored: the opposite way turns the glide around, the same way
// (once it is well under way) carries on to the section after. Trackpad
// momentum after a flick is swallowed, but a fresh flick inside it is not.
// Only on wide screens with a mouse or trackpad, never under reduced motion.
// A section taller than the screen scrolls natively inside before moving on.
// A touch, click or scrollbar grab stops a glide where it is. Tab,
// Find-in-page and Home/End are untouched.
// Elsewhere (phones, tablets) scrolling stays native, with a gentle CSS
// proximity snap so a swipe that ends near a section's top settles on it.
const QUERY = "(min-width: 1024px) and (hover: hover) and (pointer: fine)";
const EDGE = 4;
// a running glide may be extended to the next section once this far along
const CHAIN_AFTER = 0.45;
// the glide counts as arrived (headings and content may start) this close
const ARRIVED = 4;

// Window events fired around each glide, so motion elsewhere (StripReveal
// headings) can move in step with the section transition.
export const POOL_GLIDE = "pool:glide";
export const POOL_SETTLE = "pool:settle";
export type TPoolGlideDetail = { y: number; duration: number };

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

// the scroll position to glide to from `from` (the current position, or where
// a running glide will land), or null to let the browser scroll natively
function poolTarget(dir: 1 | -1, from = window.scrollY): number | null {
  const pools = [...document.querySelectorAll<HTMLElement>("[data-pool]")];
  if (pools.length === 0) return null;
  const y = from;
  const now = window.scrollY;
  const offset = headerOffset();
  const view = window.innerHeight - offset;
  const maxY = document.documentElement.scrollHeight - window.innerHeight;
  const boxes = pools.map((p) => p.getBoundingClientRect());
  const tops = boxes.map((b, i) => (i === 0 ? 0 : Math.round(b.top + now - offset)));
  const bottoms = boxes.map((b) => b.bottom + now);
  const heights = pools.map((p) => p.offsetHeight);

  let idx = -1;
  tops.forEach((t, i) => {
    if (t <= y + EDGE) idx = i;
  });

  if (dir > 0) {
    if (idx === -1) return tops[0];
    // still more of this section below the fold: scroll through it
    if (bottoms[idx] - y > window.innerHeight + EDGE) return null;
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

// the Eco AI chat scrolls by itself, over the page
const hasOwnScroll = (target: EventTarget | null) =>
  target instanceof Element && target.closest("[data-own-scroll]") !== null;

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

  // touch and narrow screens: native scrolling with a soft snap to sections
  useEffect(() => {
    if (enabled || reduce) return;
    const root = document.documentElement;
    const pad = () => {
      root.style.scrollPaddingTop = `${headerOffset()}px`;
    };
    pad();
    root.classList.add("pool-snap");
    window.addEventListener("resize", pad);
    return () => {
      window.removeEventListener("resize", pad);
      root.classList.remove("pool-snap");
      root.style.removeProperty("scroll-padding-top");
    };
  }, [enabled, reduce]);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    // where the running glide lands, or null when none is running
    let target: number | null = null;
    let progress = 0;
    let settled = true;
    let stop = () => {};
    const isFresh = createWheelGesture();
    // the current wheel gesture already moved a section: its momentum is swallowed
    let consumed = false;

    const arrive = () => {
      if (settled) return;
      settled = true;
      window.dispatchEvent(new Event(POOL_SETTLE));
    };

    // until GSAP has loaded, jump straight there
    let tweenTo: (y: number, duration: number) => void = (y) => {
      window.scrollTo(0, y);
      target = null;
      arrive();
    };

    const glide = (y: number) => {
      if (y === target) return;
      settled = false;
      const duration = glideDuration(y - window.scrollY, window.innerHeight);
      window.dispatchEvent(
        new CustomEvent<TPoolGlideDetail>(POOL_GLIDE, { detail: { y, duration: duration * 1000 } })
      );
      target = y;
      progress = 0;
      tweenTo(y, duration);
    };

    Promise.all([import("gsap"), import("gsap/ScrollToPlugin")]).then(([{ gsap }, { ScrollToPlugin }]) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollToPlugin);
      let tween: ReturnType<typeof gsap.to> | null = null;
      tweenTo = (y, duration) => {
        // a new glide picks up from wherever the page is now
        tween?.kill();
        tween = gsap.to(window, {
          scrollTo: { y, autoKill: false },
          duration,
          ease: glideEase,
          onUpdate: () => {
            progress = tween?.progress() ?? 0;
            if (Math.abs(window.scrollY - y) <= ARRIVED) arrive();
          },
          onComplete: () => {
            tween = null;
            target = null;
            arrive();
          },
        });
      };
      stop = () => {
        tween?.kill();
        tween = null;
        target = null;
        arrive();
      };
    });

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.deltaY === 0) return;
      if (hasOwnScroll(e.target)) return;
      const fresh = isFresh(e.deltaY, e.timeStamp || performance.now());
      const dir: 1 | -1 = e.deltaY > 0 ? 1 : -1;
      if (fresh) consumed = false;

      if (target !== null) {
        e.preventDefault();
        if (!fresh) return;
        const goingDown = target > window.scrollY;
        if ((dir > 0) !== goingDown) {
          // turn around: back to the section being left (or on, if it is tall)
          const back = poolTarget(dir);
          if (back === null) stop();
          else glide(back);
        } else if (progress >= CHAIN_AFTER) {
          const next = poolTarget(dir, target);
          if (next !== null) glide(next);
        }
        consumed = true;
        return;
      }

      if (consumed) {
        // momentum of the flick that just moved a section
        e.preventDefault();
        return;
      }
      const next = poolTarget(dir);
      if (next === null) return;
      e.preventDefault();
      consumed = true;
      glide(next);
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const active = document.activeElement;
      if (isTyping(active) || hasOwnScroll(active)) return;
      let dir: 1 | -1 | 0 = 0;
      if (e.key === "ArrowDown" || e.key === "PageDown") dir = 1;
      else if (e.key === "ArrowUp" || e.key === "PageUp") dir = -1;
      else if (e.key === " ") {
        // Space on a button or link presses it
        if (active instanceof HTMLButtonElement || active instanceof HTMLAnchorElement) return;
        dir = e.shiftKey ? -1 : 1;
      }
      if (!dir) return;
      // while gliding, a key carries on from where the glide lands
      const from = target !== null && (dir > 0) === target > window.scrollY ? target : window.scrollY;
      const next = poolTarget(dir, from);
      if (next === null) {
        if (target !== null) e.preventDefault();
        return;
      }
      e.preventDefault();
      glide(next);
    };

    // a hand on the page (touch, click, scrollbar) takes over from a glide
    const onGrab = () => {
      if (target !== null) stop();
    };

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onGrab, { passive: true });
    window.addEventListener("touchstart", onGrab, { passive: true });
    return () => {
      cancelled = true;
      stop();
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onGrab);
      window.removeEventListener("touchstart", onGrab);
    };
  }, [enabled]);
}
