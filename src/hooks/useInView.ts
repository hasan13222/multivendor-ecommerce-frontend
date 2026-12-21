import { useEffect, useRef, useState } from "react";

// "idle": not seen yet. "in": in view. "out": was in view, has left it.
export type TViewState = "idle" | "in" | "out";

type TInViewOptions = {
  rootMargin?: string;
  threshold?: number;
  // stop watching after the first time the element is seen
  once?: boolean;
};

// Watches an element entering and leaving the viewport.
// Where IntersectionObserver is missing it reports "in" straight away,
// so content is never left hidden.
export function useInView<T extends Element>({
  rootMargin = "0px",
  threshold = 0,
  once = false,
}: TInViewOptions = {}) {
  const ref = useRef<T>(null);
  const supported = typeof IntersectionObserver !== "undefined";
  const [state, setState] = useState<TViewState>(supported ? "idle" : "in");

  useEffect(() => {
    const el = ref.current;
    if (!el || !supported) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("in");
          if (once) observer.disconnect();
        } else {
          setState((prev) => (prev === "in" ? "out" : prev));
        }
      },
      { rootMargin, threshold }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin, threshold, once, supported]);

  return [ref, state] as const;
}
