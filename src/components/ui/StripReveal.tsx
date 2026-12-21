import { ReactNode, useEffect, useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { POOL_GLIDE, POOL_SETTLE, TPoolGlideDetail, activePool } from "../../hooks/usePoolScroll";

// per strip: 330ms of travel after a random wait of 0–260ms
const DURATION = 330;
const STAGGER = 260;
// strips are roughly this many em wide
const STRIP_EM = 0.42;
const MIN_STRIPS = 8;
const MAX_STRIPS = 72;
const EASE_IN = "cubic-bezier(0.22, 1, 0.36, 1)";
const EASE_OUT = "cubic-bezier(0.55, 0, 0.8, 0.2)";
// A title plays in once its section is the one being read: with section
// scrolling on, once its own section has glided into place; otherwise once it
// reaches the upper part of the screen. At the very end of the page any title
// on screen plays. It plays out only after leaving the screen.
const FOCUS = 0.55;
const NEAR = 0.9;

type TState = "idle" | "in" | "out";
// 1: the text travels upward (scrolling forward), -1: downward (scrolling back)
type TDir = 1 | -1;

type TStripRevealProps = {
  as?: "h1" | "h2" | "h3";
  id?: string;
  className?: string;
  // extra wait before the strips start rising, in ms
  delay?: number;
  // keep the heading hidden (for example while the home intro plays)
  hold?: boolean;
  children: ReactNode;
};

const translateY = (el: HTMLElement) => {
  const t = getComputedStyle(el).transform;
  return t && t !== "none" && typeof DOMMatrixReadOnly !== "undefined" ? new DOMMatrixReadOnly(t).m42 : 0;
};

// A heading that slides into view through narrow vertical strips. Every strip
// is a fixed, overflow-hidden window holding the whole title, offset so the
// strips together read as one seamless line; only the text inside each window
// moves. Strips rise into place on entry (each after its own random wait) and
// slide on upward behind their masks on exit; scrolling back reverses both.
// The real heading stays in the DOM for layout and assistive tech, and is what
// shows at rest. Plain heading under reduced motion.
const StripReveal = ({
  as: Tag = "h2",
  id,
  className = "",
  delay = 0,
  hold = false,
  children,
}: TStripRevealProps) => {
  const reduce = useReducedMotion();
  const headRef = useRef<HTMLHeadingElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const holdRef = useRef(hold);
  const delayRef = useRef(delay);
  // what was last played
  const shown = useRef<TState>("idle");
  const evaluate = useRef<() => void>(() => {});
  delayRef.current = delay;

  // the whole engine lives in one effect: the strips are plain DOM nodes,
  // driven by the Web Animations API, and never touched by React
  useLayoutEffect(() => {
    const head = headRef.current;
    const text = textRef.current;
    if (reduce || !head || !text) return;
    const canAnimate = typeof head.animate === "function";

    let layer: HTMLSpanElement | null = null;
    let copies: HTMLElement[] = [];
    let running: Animation[] = [];
    let token = 0;
    let gliding = false;

    const setState = (state: TState) => {
      shown.current = state;
      head.dataset.state = state;
    };
    if (canAnimate) head.dataset.hide = "";
    setState("idle");

    const removeLayer = () => {
      layer?.remove();
      layer = null;
      copies = [];
    };

    // cut the heading into strips, each one a window onto a full copy of it
    const build = () => {
      removeLayer();
      const box = head.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(text);
      const rects = typeof range.getClientRects === "function" ? [...range.getClientRects()].filter((r) => r.width > 1) : [];
      const left = rects.length ? Math.min(...rects.map((r) => r.left)) - box.left : 0;
      const right = rects.length ? Math.max(...rects.map((r) => r.right)) - box.left : box.width;
      // a little air either side for overhanging glyphs
      const x0 = Math.max(0, Math.floor(left - 4));
      const x1 = Math.min(Math.ceil(box.width), Math.ceil(right + 4));
      const fontSize = parseFloat(getComputedStyle(head).fontSize) || 16;
      const count = Math.min(MAX_STRIPS, Math.max(MIN_STRIPS, Math.round((x1 - x0) / (fontSize * STRIP_EM))));
      const style = getComputedStyle(head);
      const padding = `${style.paddingTop} ${style.paddingRight} ${style.paddingBottom} ${style.paddingLeft}`;

      layer = document.createElement("span");
      layer.className = "strip-reveal__strips";
      layer.setAttribute("aria-hidden", "true");
      for (let i = 0; i < count; i++) {
        const a = x0 + Math.round(((x1 - x0) * i) / count);
        const b = x0 + Math.round(((x1 - x0) * (i + 1)) / count);
        const strip = document.createElement("span");
        strip.className = "strip-reveal__strip";
        strip.style.left = `${a}px`;
        strip.style.width = `${b - a}px`;
        const copy = document.createElement("span");
        copy.className = "strip-reveal__copy";
        copy.style.left = `${-a}px`;
        copy.style.width = `${head.clientWidth}px`;
        copy.style.padding = padding;
        copy.append(...[...text.childNodes].map((n) => n.cloneNode(true)));
        strip.append(copy);
        layer.append(strip);
        copies.push(copy);
      }
      head.append(layer);
    };

    const play = (state: "in" | "out", dir: TDir, extraDelay: number) => {
      const from = shown.current;
      setState(state);
      if (!canAnimate) return;
      const id = ++token;
      // mid-flight: carry on from wherever each strip is now
      const resume = running.some((a) => a.playState === "running") && copies.length > 0;
      const starts = resume ? copies.map(translateY) : null;
      running.forEach((a) => a.cancel());
      running = [];
      if (!resume) {
        if (state === "out" && from !== "in") return; // never shown: nothing to hide
        build();
      }
      head.dataset.hide = "";
      const h = layer?.offsetHeight || head.offsetHeight;
      // entering: from below the mask (or above it, scrolling back) to rest;
      // leaving: from rest out over the top (or the bottom, scrolling back)
      const restY = 0;
      const awayY = state === "in" ? dir * h : -dir * h;
      running = copies.map((copy, i) => {
        const fromY = starts ? starts[i] : state === "in" ? awayY : restY;
        const toY = state === "in" ? restY : awayY;
        return copy.animate(
          [{ transform: `translate3d(0, ${fromY}px, 0)` }, { transform: `translate3d(0, ${toY}px, 0)` }],
          {
            duration: DURATION,
            delay: extraDelay + Math.random() * STAGGER,
            easing: state === "in" ? EASE_IN : EASE_OUT,
            fill: "both",
          }
        );
      });
      Promise.all(running.map((a) => a.finished)).then(
        () => {
          if (id !== token) return;
          running = [];
          // at rest the real heading shows: selectable, nothing clipped
          if (state === "in") {
            removeLayer();
            delete head.dataset.hide;
          }
        },
        () => {} // cancelled by a newer move
      );
    };

    // bring what is shown in line with where the heading is now
    let lastTop: number | null = null;
    let frame = 0;
    evaluate.current = () => {
      if (holdRef.current || gliding) return;
      const box = head.getBoundingClientRect();
      const vh = window.innerHeight;
      const atEnd = window.scrollY >= document.documentElement.scrollHeight - vh - 4;
      const onScreen = box.bottom > 0 && box.height > 0;
      const near = onScreen && box.top < vh * NEAR;
      const section = head.closest<HTMLElement>("[data-pool]");
      const pool = section ? activePool() : null;
      const focus = onScreen && (pool ? pool === section : box.top < vh * FOCUS);
      // moving down the screen means the visitor is scrolling back
      const dir: TDir = lastTop !== null && box.top > lastTop ? -1 : 1;
      lastTop = box.top;
      if (focus || (near && atEnd)) {
        if (shown.current !== "in") play("in", dir, delayRef.current);
      } else if (!near && shown.current === "in") {
        play("out", box.top < 0 ? 1 : -1, 0);
      }
    };
    const onScroll = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          evaluate.current();
        });
    };
    onScroll();

    // a section glide (usePoolScroll): a title that is about to leave the
    // screen goes as its section starts to move; the destination's title waits,
    // hidden, and only starts rising once the glide has come to rest
    const onGlide = (e: Event) => {
      const { y } = (e as CustomEvent<TPoolGlideDetail>).detail;
      const shift = y - window.scrollY;
      if (shift === 0) return;
      gliding = true;
      const box = head.getBoundingClientRect();
      const stays = box.bottom - shift > 0 && box.top - shift < window.innerHeight * NEAR;
      if (!holdRef.current && !stays && shown.current === "in") play("out", shift > 0 ? 1 : -1, 0);
    };
    const onSettle = () => {
      gliding = false;
      evaluate.current();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener(POOL_GLIDE, onGlide);
    window.addEventListener(POOL_SETTLE, onSettle);

    return () => {
      token++;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener(POOL_GLIDE, onGlide);
      window.removeEventListener(POOL_SETTLE, onSettle);
      running.forEach((a) => a.cancel());
      removeLayer();
      delete head.dataset.hide;
      delete head.dataset.state;
      evaluate.current = () => {};
    };
  }, [reduce]);

  // releasing the hold plays whatever the viewport asks for
  useEffect(() => {
    holdRef.current = hold;
    if (!hold) evaluate.current();
  }, [hold]);

  if (reduce) {
    return (
      <Tag id={id} className={className}>
        {children}
      </Tag>
    );
  }

  return (
    <Tag ref={headRef} id={id} className={`strip-reveal ${className}`}>
      <span ref={textRef} className="strip-reveal__text">
        {children}
      </span>
    </Tag>
  );
};

export default StripReveal;
