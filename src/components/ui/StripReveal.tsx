import { AnimationEvent, CSSProperties, ReactNode, useId, useMemo, useState } from "react";
import { useInView } from "../../hooks/useInView";
import { useReducedMotion } from "../../hooks/useReducedMotion";

// Must match the eight --s0…--s7 strips declared in index.css.
const STRIPS = 8;

type TStripRevealProps = {
  as?: "h1" | "h2" | "h3";
  id?: string;
  className?: string;
  // extra wait before the first strip, in ms
  delay?: number;
  // keep the heading hidden (for example while the home intro plays)
  hold?: boolean;
  children: ReactNode;
};

// A small seeded random, so each heading keeps its own strip order between renders.
function seededRandom(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

// A heading that rises into view through eight vertical strips, each at its own
// random moment, like light breaking on water, and sinks away again when it
// leaves the bottom of the screen. Only a CSS mask moves: the text itself stays
// one real, readable, selectable heading. Plain heading under reduced motion.
const StripReveal = ({
  as: Tag = "h2",
  id,
  className = "",
  delay = 0,
  hold = false,
  children,
}: TStripRevealProps) => {
  const reduce = useReducedMotion();
  const seed = useId();
  const [ref, seen] = useInView<HTMLHeadingElement>({ rootMargin: "0px 0px -10% 0px" });
  const view = hold ? "idle" : seen;
  const [settled, setSettled] = useState(false);

  const { inDelays, outDelays, lastIn } = useMemo(() => {
    const rand = seededRandom(seed);
    const ins = Array.from({ length: STRIPS }, () => delay + Math.round(rand() * 420));
    const outs = Array.from({ length: STRIPS }, () => Math.round(rand() * 220));
    return {
      inDelays: ins.map((d) => `${d}ms`).join(", "),
      outDelays: outs.map((d) => `${d}ms`).join(", "),
      lastIn: `strip-in-${ins.indexOf(Math.max(...ins))}`,
    };
  }, [seed, delay]);

  if (reduce) {
    return (
      <Tag id={id} className={className}>
        {children}
      </Tag>
    );
  }

  // once every strip has risen, drop the mask so nothing (descenders, focus) is clipped
  const stateClass = view === "in" ? (settled ? "is-settled" : "is-in") : view === "out" ? "is-out" : "is-idle";
  const style: CSSProperties | undefined =
    view === "in" ? { animationDelay: inDelays } : view === "out" ? { animationDelay: outDelays } : undefined;

  const onAnimationEnd = (e: AnimationEvent<HTMLHeadingElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.animationName === lastIn) setSettled(true);
    if (e.animationName.startsWith("strip-out")) setSettled(false);
  };

  return (
    <Tag
      ref={ref}
      id={id}
      className={`strip-reveal ${stateClass} ${className}`}
      style={style}
      onAnimationEnd={onAnimationEnd}
    >
      {children}
    </Tag>
  );
};

export default StripReveal;
