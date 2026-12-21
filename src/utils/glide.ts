// Pure helpers behind section scrolling (src/hooks/usePoolScroll.ts): the
// glide's easing and length, and telling a new wheel flick from the momentum
// of the last one.

// CSS-style cubic-bezier(x1, y1, x2, y2) as an easing function of 0..1
export function cubicBezier(x1: number, y1: number, x2: number, y2: number) {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const sampleX = (s: number) => ((ax * s + bx) * s + cx) * s;
  const sampleY = (s: number) => ((ay * s + by) * s + cy) * s;
  const slopeX = (s: number) => (3 * ax * s + 2 * bx) * s + cx;

  // the curve parameter whose x is t: Newton first, bisection if it stalls
  const solve = (t: number) => {
    let s = t;
    for (let i = 0; i < 8; i++) {
      const err = sampleX(s) - t;
      if (Math.abs(err) < 1e-6) return s;
      const d = slopeX(s);
      if (Math.abs(d) < 1e-6) break;
      s -= err / d;
    }
    let lo = 0;
    let hi = 1;
    s = t;
    while (hi - lo > 1e-6) {
      if (sampleX(s) < t) lo = s;
      else hi = s;
      s = (lo + hi) / 2;
    }
    return s;
  };

  return (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : sampleY(solve(t)));
}

// Leaves at once but softly (no dead start after a flick), carries most of the
// way early, then lands on a long, gentle tail: no sudden stop.
export const glideEase = cubicBezier(0.3, 0.1, 0.1, 1);

// seconds for a glide of `distance` px on a screen `viewport` px tall:
// short hops stay brisk, a full screen takes a little over a second
export function glideDuration(distance: number, viewport: number) {
  const screens = Math.abs(distance) / Math.max(1, viewport);
  return Math.min(1.4, Math.max(0.8, 0.7 + screens * 0.45));
}

// A trackpad keeps firing wheel events for a second or more after the finger
// lifts (momentum), each smaller than the last. A new flick shows up as a
// pause (with an event no weaker than the last), a change of direction, or a
// sudden rise after that decay. Mouse wheel notches are all the same size and
// arrive with gaps, so each separate notch is its own flick.
export const WHEEL_GAP = 140;
export function createWheelGesture(gap = WHEEL_GAP) {
  let lastTime = -Infinity;
  let lastAbs = 0;
  let lastDir = 0;
  // the strongest event of the current gesture
  let peak = 0;
  // true when this event starts a new gesture
  return (deltaY: number, time: number) => {
    const abs = Math.abs(deltaY);
    const dir = Math.sign(deltaY);
    // well past its peak, the gesture is momentum; a jump from there is a finger
    const decaying = lastAbs <= peak * 0.6;
    const rise = decaying && abs > lastAbs * 1.5 && abs - lastAbs > 8;
    // after a pause, an event still smaller than the last is late momentum
    // (a busy page can drop frames), unless the pause was long
    const elapsed = time - lastTime;
    const paused = elapsed > gap && (abs >= lastAbs || elapsed > gap * 3);
    const fresh = paused || dir !== lastDir || rise;
    peak = fresh ? abs : Math.max(peak, abs);
    lastTime = time;
    lastAbs = abs;
    lastDir = dir;
    return fresh;
  };
}
