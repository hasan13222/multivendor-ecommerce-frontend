import { RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "./useReducedMotion";

const DURATION = 600;
const EASE_SETTLE = "cubic-bezier(0.22, 1, 0.36, 1)";

type TPos = { x: number; y: number };

// Layout transition for a reflowing grid. Children marked `data-flip-id` that
// survive a change of `key` glide from where they were to where they now sit
// (first, last, invert, play), so a filter feels like stones settling rather
// than a page swap. New children run their own arrival (`.surface`). The
// container must be the children's offsetParent (position: relative).
export function useFlipGrid(container: RefObject<HTMLElement>, key: string) {
  const positions = useRef(new Map<string, TPos>());
  const reduced = useReducedMotion();

  const measure = () => {
    const next = new Map<string, TPos>();
    container.current
      ?.querySelectorAll<HTMLElement>(":scope > [data-flip-id]")
      .forEach((node) => {
        next.set(node.dataset.flipId as string, { x: node.offsetLeft, y: node.offsetTop });
      });
    return next;
  };

  useLayoutEffect(() => {
    const el = container.current;
    if (!el) return;
    const next = measure();
    if (!reduced) {
      el.querySelectorAll<HTMLElement>(":scope > [data-flip-id]").forEach((node) => {
        const prev = positions.current.get(node.dataset.flipId as string);
        const now = next.get(node.dataset.flipId as string);
        if (!prev || !now) return;
        const dx = prev.x - now.x;
        const dy = prev.y - now.y;
        if (!dx && !dy) return;
        node.animate?.(
          [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
          { duration: DURATION, easing: EASE_SETTLE, composite: "add" }
        );
      });
    }
    positions.current = next;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reduced]);

  // a resize moves everything without a filter change: remember the new spots
  // so the next change starts from where the stones really are
  useEffect(() => {
    const el = container.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => {
      positions.current = measure();
    });
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
