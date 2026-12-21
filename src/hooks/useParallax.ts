import { useEffect, useRef } from "react";
import { useReducedMotion } from "./useReducedMotion";

// Scroll parallax: moves the element by `speed` times its distance from the
// middle of the viewport (positive drifts with the scroll, negative against it),
// at most `max` px either way. Writes --parallax-y; the `.parallax` class turns
// it into movement. Off when the visitor asks for reduced motion.
export function useParallax<T extends HTMLElement>(speed: number, max = 60) {
  const ref = useRef<T>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    let frame = 0;
    let current = 0;

    const update = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      // measure where the element would be without its own offset
      const top = rect.top - current;
      const vh = window.innerHeight;
      if (top + rect.height < -vh / 2 || top > vh * 1.5) return;
      const fromCentre = top + rect.height / 2 - vh / 2;
      current = Math.max(-max, Math.min(max, fromCentre * speed));
      el.style.setProperty("--parallax-y", `${current.toFixed(1)}px`);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      el.style.removeProperty("--parallax-y");
    };
  }, [speed, max, reduce]);

  return ref;
}

// The same drift for every element matching `selector`, from one scroll
// listener, written straight to each element's `translate` (so it leaves
// `transform`, `scale` and opacity to hover and entrance motion). Picks up
// elements that appear later. Off under reduced motion.
export function useParallaxAll(selector: string, speed: number, max = 20) {
  const reduce = useReducedMotion();

  useEffect(() => {
    if (reduce) return;
    let frame = 0;
    const moved = new Map<HTMLElement, number>();

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        const rect = el.getBoundingClientRect();
        const top = rect.top - (moved.get(el) ?? 0);
        if (top + rect.height < -vh / 2 || top > vh * 1.5) return;
        const offset = Math.max(-max, Math.min(max, (top + rect.height / 2 - vh / 2) * speed));
        moved.set(el, offset);
        el.style.translate = `0 ${offset.toFixed(1)}px`;
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      moved.forEach((_, el) => el.style.removeProperty("translate"));
    };
  }, [selector, speed, max, reduce]);
}
