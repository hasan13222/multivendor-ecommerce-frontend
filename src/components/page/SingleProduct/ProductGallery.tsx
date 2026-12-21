import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import {
  TPoint,
  TShape,
  cssPath,
  matchShapes,
  parseCubicPath,
  roundedRectShape,
} from "../../../utils/shapeMorph";

type TProductGalleryProps = {
  images: string[];
  name: string;
};

// Where an image sits and how it is drawn there, for one end of a flight.
type TPlace = {
  x: number;
  y: number;
  w: number;
  h: number;
  pad: number;
  shape: TShape;
  shadow: number; // 1 = the main image's .stone-shadow, 0 = none
};

type TFlight = {
  outer: HTMLDivElement;
  inner: HTMLDivElement;
  img: HTMLImageElement;
  from: TPlace;
  to: TPlace;
};

const DURATION = 600;
const PEBBLES = ["pebble-c", "pebble-d", "pebble-b"];

const easeInOut = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function radius(value: string, w: number, h: number): TPoint {
  const [hr, vr = hr] = value.split(" ");
  const part = (v: string, size: number) =>
    v.endsWith("%") ? parseFloat(v) / 100 : (parseFloat(v) || 0) / size;
  return [part(hr, w), part(vr, h)];
}

// The outline an element is drawn in: its SVG clip if it has one, otherwise
// its rounded corners.
function outlineOf(el: HTMLElement, w: number, h: number): TShape {
  const style = getComputedStyle(el);
  const clipId = style.clipPath.match(/url\("?#([^")]+)"?\)/)?.[1];
  if (clipId) {
    const clip = document.getElementById(clipId);
    const d = clip?.querySelector("path")?.getAttribute("d");
    const shape =
      d && clip?.getAttribute("clipPathUnits") === "objectBoundingBox" ? parseCubicPath(d) : null;
    if (shape) return shape;
  }
  return roundedRectShape(
    radius(style.borderTopLeftRadius, w, h),
    radius(style.borderTopRightRadius, w, h),
    radius(style.borderBottomRightRadius, w, h),
    radius(style.borderBottomLeftRadius, w, h),
  );
}

function placeOf(box: HTMLElement, img: HTMLImageElement, shadow: number): TPlace | null {
  const rect = box.getBoundingClientRect();
  if (!rect.width || !rect.height) return null;
  return {
    x: rect.left + window.scrollX,
    y: rect.top + window.scrollY,
    w: rect.width,
    h: rect.height,
    pad: parseFloat(getComputedStyle(img).paddingTop) || 0,
    shape: outlineOf(box, rect.width, rect.height),
    shadow,
  };
}

// A stand-in for an image in flight, laid over the page in document
// coordinates so scrolling mid-flight keeps it in place.
function launch(src: string, from: TPlace, to: TPlace): TFlight {
  const outer = document.createElement("div");
  outer.setAttribute("aria-hidden", "true");
  outer.dataset.galleryFlight = "";
  Object.assign(outer.style, {
    position: "absolute",
    left: "0",
    top: "0",
    zIndex: "20",
    pointerEvents: "none",
    willChange: "transform, width, height",
  });
  const inner = document.createElement("div");
  inner.className = "bg-shell";
  Object.assign(inner.style, { width: "100%", height: "100%", overflow: "hidden" });
  const img = document.createElement("img");
  img.src = src;
  img.alt = "";
  Object.assign(img.style, {
    display: "block",
    width: "100%",
    height: "100%",
    objectFit: "contain",
    boxSizing: "border-box",
  });
  inner.appendChild(img);
  outer.appendChild(inner);
  const [a, b] = matchShapes(from.shape, to.shape);
  const flight = { outer, inner, img, from: { ...from, shape: a }, to: { ...to, shape: b } };
  draw(flight, 0);
  document.body.appendChild(outer);
  return flight;
}

function draw({ outer, inner, img, from, to }: TFlight, t: number) {
  const w = lerp(from.w, to.w, t);
  const h = lerp(from.h, to.h, t);
  outer.style.transform = `translate(${lerp(from.x, to.x, t)}px, ${lerp(from.y, to.y, t)}px)`;
  outer.style.width = `${w}px`;
  outer.style.height = `${h}px`;
  // Matches .stone-shadow in index.css, faded in or out on the way.
  const s = lerp(from.shadow, to.shadow, t);
  outer.style.filter =
    s > 0.001 ? `drop-shadow(0 ${26 * s}px ${26 * s}px rgb(23 32 26 / ${0.28 * s}))` : "none";
  inner.style.clipPath = cssPath(from.shape, to.shape, t, w, h);
  img.style.padding = `${lerp(from.pad, to.pad, t)}px`;
}

const settled = (img: HTMLImageElement | null) =>
  img && typeof img.decode === "function" ? img.decode().catch(() => undefined) : Promise.resolve();

// The main image and its thumbnails. Choosing a thumbnail swaps it with the
// main image: each flies to the other's place, changing size and outline
// on the way, rather than the pictures being replaced in place.
const ProductGallery = ({ images, name }: TProductGalleryProps) => {
  const [order, setOrder] = useState(images);
  const [flyingSlot, setFlyingSlot] = useState<number | null>(null);
  const reduceMotion = useReducedMotion();

  const mainBox = useRef<HTMLDivElement>(null);
  const mainImg = useRef<HTMLImageElement>(null);
  const thumbBoxes = useRef<(HTMLButtonElement | null)[]>([]);
  const thumbImgs = useRef<(HTMLImageElement | null)[]>([]);
  const frame = useRef(0);
  const flights = useRef<TFlight[]>([]);

  const land = () => {
    cancelAnimationFrame(frame.current);
    flights.current.forEach((f) => f.outer.remove());
    flights.current = [];
  };

  useEffect(() => land, []);

  const select = (slot: number) => {
    if (flyingSlot !== null) return;
    const next = order.slice();
    [next[0], next[slot + 1]] = [next[slot + 1], next[0]];

    const thumbBox = thumbBoxes.current[slot];
    const thumbImg = thumbImgs.current[slot];
    const mainPlace = !reduceMotion && mainBox.current && mainImg.current
      ? placeOf(mainBox.current, mainImg.current, 1)
      : null;
    const thumbPlace = mainPlace && thumbBox && thumbImg ? placeOf(thumbBox, thumbImg, 0) : null;
    if (!mainPlace || !thumbPlace) {
      setOrder(next);
      return;
    }

    // The outgoing main image goes underneath, so the chosen one travels on top.
    flights.current = [
      launch(order[0], mainPlace, thumbPlace),
      launch(order[slot + 1], thumbPlace, mainPlace),
    ];
    // Swap and hide the real images under the stand-ins in the same paint.
    flushSync(() => {
      setOrder(next);
      setFlyingSlot(slot);
    });

    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION);
      const eased = easeInOut(t);
      flights.current.forEach((f) => draw(f, eased));
      if (t < 1) {
        frame.current = requestAnimationFrame(tick);
        return;
      }
      // Only uncover the real images once they are ready to paint.
      Promise.all([settled(mainImg.current), settled(thumbImgs.current[slot])]).then(() => {
        land();
        setFlyingSlot(null);
      });
    };
    frame.current = requestAnimationFrame(tick);
  };

  const hidden = (isHidden: boolean) => (isHidden ? "invisible" : "");

  return (
    <div className="img_wrapper surface w-full lg:w-1/2 lg:max-w-[600px] shrink-0">
      <div className={`stone-shadow ${hidden(flyingSlot !== null)}`}>
        <div ref={mainBox} className="big clip-stone-2 overflow-hidden bg-shell">
          <img
            ref={mainImg}
            className="w-full aspect-[11/9] object-contain p-4 sm:p-8"
            width={600}
            height={490}
            src={order[0]}
            alt={name}
          />
        </div>
      </div>
      {order.length > 1 && (
        <div className="mt-5 flex gap-4 px-4">
          {order.slice(1, 4).map((src, i) => (
            <button
              type="button"
              key={i}
              ref={(el) => {
                thumbBoxes.current[i] = el;
              }}
              onClick={() => select(i)}
              className={`flex-1 overflow-hidden bg-shell ${PEBBLES[i]} ${i === 1 ? "mt-4" : ""} focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary ${hidden(flyingSlot === i)}`}
            >
              <img
                ref={(el) => {
                  thumbImgs.current[i] = el;
                }}
                className="w-full h-[100px] object-contain p-2"
                src={src}
                alt={`${name}, view ${images.indexOf(src) + 1}`}
                loading="lazy"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

export default ProductGallery;
