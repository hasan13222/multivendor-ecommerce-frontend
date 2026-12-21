import { useEffect, useRef } from "react";
import { useReducedMotion } from "./useReducedMotion";
import { POOL_GLIDE, POOL_SETTLE, TPoolGlideDetail, activePool } from "./usePoolScroll";

// Entrance motion for the content of each section (data-pool), played every
// time the section becomes the one being read, in either direction. Mark an
// element with data-reveal:
//   "rise"  descriptions, buttons, forms: drift up a little and fade in
//   "card"  cards: rise further and grow from just under full size
//   "image" pictures: fade in while settling from a slight zoom
// Images start with the section's title; the rest follow once the title's
// strips are on their way, one after another. With section scrolling on,
// nothing starts until the glide has arrived (in step with StripReveal), and
// content of a section that is gliding away fades out with it. Content is
// reset, unseen, once its section has left the screen, so it plays again on
// the way back. Only opacity, translate and scale move: no layout work, and
// the `transform` that hover and parallax effects use is left alone.
// A section may set data-reveal-lead (ms) to say when its title gets going.
// Does nothing under reduced motion or without the Web Animations API.
type TKind = "rise" | "card" | "image";
type TState = "idle" | "in" | "hidden";

const STAGGER = 110;
// content waits this long after the title starts, so the title leads
const TITLE_LEAD = 200;
// the stagger stops growing after this many items, so long rows don't drag
const MAX_STEPS = 7;
// with section scrolling off: a section plays once its top passes this line
// (as its title does), at the end of the page once it is on screen at all
const FOCUS = 0.55;
const NEAR = 0.9;
// an element waits until it is this far up the screen
const IN_VIEW = 0.96;
const EASE_IN = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_OUT = "cubic-bezier(0.55, 0, 0.8, 0.2)";

const MOTION: Record<TKind, { distance: number; scale: number; duration: number }> = {
  rise: { distance: 26, scale: 1, duration: 800 },
  card: { distance: 46, scale: 0.965, duration: 950 },
  image: { distance: 0, scale: 1.1, duration: 1300 },
};

const kindOf = (el: HTMLElement): TKind => {
  const kind = el.dataset.reveal;
  return kind === "card" || kind === "image" ? kind : "rise";
};

// the element's own `scale` at rest, so a zoom is relative to it
const baseScale = (el: HTMLElement) => {
  const value = parseFloat(getComputedStyle(el).scale);
  return Number.isFinite(value) ? value : 1;
};

export function useSectionReveal({ hold = false, quietStart = false } = {}) {
  const reduce = useReducedMotion();
  const holdRef = useRef(hold);
  const quietRef = useRef(quietStart);
  const evaluate = useRef<() => void>(() => {});

  useEffect(() => {
    if (reduce || typeof HTMLElement === "undefined" || typeof HTMLElement.prototype.animate !== "function") return;

    const states = new WeakMap<HTMLElement, TState>();
    const running = new Map<HTMLElement, Animation>();
    const activeSections = new WeakMap<HTMLElement, boolean>();
    let quiet = quietRef.current;
    let gliding = false;
    let dir: 1 | -1 = 1;
    let lastY = window.scrollY;

    const stateOf = (el: HTMLElement) => states.get(el) ?? "idle";
    const cancel = (el: HTMLElement) => {
      running.get(el)?.cancel();
      running.delete(el);
    };
    const hide = (el: HTMLElement) => {
      cancel(el);
      states.set(el, "hidden");
      el.dataset.revealHidden = "";
    };
    const rest = (el: HTMLElement) => {
      cancel(el);
      states.set(el, "in");
      delete el.dataset.revealHidden;
    };

    const show = (el: HTMLElement, delay: number) => {
      cancel(el);
      const kind = kindOf(el);
      const m = MOTION[kind];
      const scale = baseScale(el);
      const from: Keyframe = { opacity: 0 };
      const to: Keyframe = { opacity: 1 };
      if (m.distance) {
        from.translate = `0 ${m.distance * dir}px`;
        to.translate = "0 0";
      }
      if (m.scale !== 1) {
        from.scale = `${scale * m.scale}`;
        to.scale = `${scale}`;
      }
      states.set(el, "in");
      delete el.dataset.revealHidden;
      // "backwards" holds the hidden pose through the delay
      const anim = el.animate([from, to], { duration: m.duration, delay, easing: EASE_IN, fill: "backwards" });
      running.set(el, anim);
      anim.finished.then(
        () => running.get(el) === anim && running.delete(el),
        () => {}
      );
    };

    // drift out with a section that is gliding away (toward the top when moving forward)
    const leave = (el: HTMLElement, i: number) => {
      cancel(el);
      const to: Keyframe = { opacity: 0 };
      if (kindOf(el) !== "image") to.translate = `0 ${-18 * dir}px`;
      states.set(el, "hidden");
      const anim = el.animate([{ opacity: 1 }, to], {
        duration: 420,
        delay: Math.min(i, MAX_STEPS) * 35,
        easing: EASE_OUT,
        fill: "forwards",
      });
      running.set(el, anim);
      anim.finished.then(
        () => {
          if (running.get(el) !== anim) return;
          // the attribute takes over from the animation's last frame
          el.dataset.revealHidden = "";
          anim.cancel();
          running.delete(el);
        },
        () => {}
      );
    };

    const sectionOf = (el: HTMLElement) => el.closest<HTMLElement>("[data-pool]") ?? el.parentElement ?? el;
    const groups = () => {
      const map = new Map<HTMLElement, HTMLElement[]>();
      document.querySelectorAll<HTMLElement>("[data-reveal]").forEach((el) => {
        const section = sectionOf(el);
        const list = map.get(section);
        if (list) list.push(el);
        else map.set(section, [el]);
      });
      return map;
    };

    // bring every section's content in line with where the page is now
    evaluate.current = () => {
      if (holdRef.current || gliding) return;
      const vh = window.innerHeight;
      const atEnd = window.scrollY >= document.documentElement.scrollHeight - vh - 4;
      const pool = activePool();
      groups().forEach((els, section) => {
        const box = section.getBoundingClientRect();
        const onScreen = box.bottom > 0 && box.top < vh && box.height > 0;
        const near = onScreen && box.top < vh * NEAR;
        const isPool = section.hasAttribute("data-pool");
        const focus = onScreen && (pool && isPool ? pool === section : box.top < vh * FOCUS);
        const active = focus || (near && atEnd);
        const wasActive = activeSections.get(section) ?? false;
        activeSections.set(section, active);

        if (active && quiet) {
          // the page opened with something else showing this content (the intro)
          els.forEach(rest);
          return;
        }

        const lead = wasActive
          ? 0
          : Number(section.dataset.revealLead ?? (section.querySelector(".strip-reveal") ? TITLE_LEAD : 0));
        let step = 0;
        let imageStep = 0;
        const delays = new Map<HTMLElement, number>();
        els.forEach((el) => {
          const state = stateOf(el);
          const r = el.getBoundingClientRect();
          const visible = r.bottom > 0 && r.top < vh;
          if (active && state !== "in") {
            if (r.top < vh * IN_VIEW && r.bottom > 0) {
              const parent = el.parentElement?.closest<HTMLElement>("[data-reveal]");
              const parentDelay = parent ? delays.get(parent) : undefined;
              const delay =
                parentDelay !== undefined
                  ? parentDelay + 80
                  : kindOf(el) === "image"
                    ? Math.min(imageStep++, MAX_STEPS) * STAGGER
                    : lead + Math.min(step++, MAX_STEPS) * STAGGER;
              delays.set(el, delay);
              show(el, delay);
            } else if (state === "idle") {
              hide(el);
            }
          } else if (!active && state === "idle") {
            hide(el);
          } else if (!active && state === "in" && !visible) {
            hide(el);
          }
        });
      });
      quiet = false;
    };

    let frame = 0;
    const schedule = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          evaluate.current();
        });
    };
    const onScroll = () => {
      const y = window.scrollY;
      if (y !== lastY) dir = y > lastY ? 1 : -1;
      lastY = y;
      schedule();
    };

    // a section glide: content of a section about to leave the screen goes as
    // it starts to move; the destination waits, hidden, until the glide arrives
    const onGlide = (e: Event) => {
      const { y } = (e as CustomEvent<TPoolGlideDetail>).detail;
      const shift = y - window.scrollY;
      if (shift === 0 || holdRef.current) return;
      gliding = true;
      dir = shift > 0 ? 1 : -1;
      const vh = window.innerHeight;
      groups().forEach((els, section) => {
        const box = section.getBoundingClientRect();
        const stays = box.bottom - shift > 0 && box.top - shift < vh * NEAR;
        if (stays) return;
        activeSections.set(section, false);
        let i = 0;
        els.forEach((el) => {
          const r = el.getBoundingClientRect();
          if (stateOf(el) === "in" && r.bottom > 0 && r.top < vh) leave(el, i++);
        });
      });
    };
    const onSettle = () => {
      gliding = false;
      evaluate.current();
    };

    // keyboard focus never lands on something invisible
    const onFocus = (e: FocusEvent) => {
      const el = (e.target as Element | null)?.closest?.<HTMLElement>("[data-reveal]");
      if (el && stateOf(el) !== "in") rest(el);
    };

    // sections and cards arrive with their data: settle them before they paint
    let queued = false;
    const observer = new MutationObserver(() => {
      if (queued) return;
      queued = true;
      queueMicrotask(() => {
        queued = false;
        evaluate.current();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    evaluate.current();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", schedule);
    window.addEventListener(POOL_GLIDE, onGlide);
    window.addEventListener(POOL_SETTLE, onSettle);
    document.addEventListener("focusin", onFocus);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", schedule);
      window.removeEventListener(POOL_GLIDE, onGlide);
      window.removeEventListener(POOL_SETTLE, onSettle);
      document.removeEventListener("focusin", onFocus);
      running.forEach((a) => a.cancel());
      running.clear();
      document.querySelectorAll<HTMLElement>("[data-reveal-hidden]").forEach((el) => {
        delete el.dataset.revealHidden;
      });
      evaluate.current = () => {};
    };
  }, [reduce]);

  // releasing the hold plays whatever the viewport asks for
  useEffect(() => {
    holdRef.current = hold;
    if (!hold) evaluate.current();
  }, [hold]);
}
