// Outlines as closed runs of cubic Bézier segments in a unit box (0..1 on
// both axes), so one outline can be morphed into another and drawn at any
// size as a CSS `clip-path: path(...)`.

export type TPoint = [number, number];
export type TSegment = [TPoint, TPoint, TPoint, TPoint];
export type TShape = TSegment[];

// Control-point distance that makes a cubic look like a quarter ellipse.
const KAPPA = 0.5523;

const line = (a: TPoint, b: TPoint): TSegment => [
  a,
  [a[0] + (b[0] - a[0]) / 3, a[1] + (b[1] - a[1]) / 3],
  [a[0] + ((b[0] - a[0]) * 2) / 3, a[1] + ((b[1] - a[1]) * 2) / 3],
  b,
];

/** A rounded box from its four corner radii, each [horizontal, vertical] as fractions of the box. */
export function roundedRectShape(
  tl: TPoint,
  tr: TPoint,
  br: TPoint,
  bl: TPoint,
): TShape {
  // CSS shrinks every radius by the same factor when adjacent ones overlap.
  const f = Math.min(
    1,
    1 / (tl[0] + tr[0] || 1),
    1 / (bl[0] + br[0] || 1),
    1 / (tl[1] + bl[1] || 1),
    1 / (tr[1] + br[1] || 1),
  );
  const [tlh, tlv] = [tl[0] * f, tl[1] * f];
  const [trh, trv] = [tr[0] * f, tr[1] * f];
  const [brh, brv] = [br[0] * f, br[1] * f];
  const [blh, blv] = [bl[0] * f, bl[1] * f];
  const k = 1 - KAPPA;

  // Clockwise from the left edge, the same way round as the stone paths.
  return [
    [[0, tlv], [0, tlv * k], [tlh * k, 0], [tlh, 0]],
    line([tlh, 0], [1 - trh, 0]),
    [[1 - trh, 0], [1 - trh * k, 0], [1, trv * k], [1, trv]],
    line([1, trv], [1, 1 - brv]),
    [[1, 1 - brv], [1, 1 - brv * k], [1 - brh * k, 1], [1 - brh, 1]],
    line([1 - brh, 1], [blh, 1]),
    [[blh, 1], [blh * k, 1], [0, 1 - blv * k], [0, 1 - blv]],
    line([0, 1 - blv], [0, tlv]),
  ];
}

/** Reads an SVG path made only of M, C and Z commands (as the stone clips are). */
export function parseCubicPath(d: string): TShape | null {
  const tokens = d.match(/[MCZmcz]|-?\d*\.?\d+(?:e-?\d+)?/g);
  if (!tokens || tokens[0].toUpperCase() !== "M") return null;
  const nums: number[] = [];
  const shape: TShape = [];
  // `as` keeps TS from narrowing these to null: they are set inside flush().
  let start = null as TPoint | null;
  let current = null as TPoint | null;
  let command = "";

  const flush = () => {
    if (command === "M" && nums.length >= 2) {
      start = current = [nums[0], nums[1]];
    } else if (command === "C" && current) {
      for (let i = 0; i + 5 < nums.length; i += 6) {
        const seg: TSegment = [
          current,
          [nums[i], nums[i + 1]],
          [nums[i + 2], nums[i + 3]],
          [nums[i + 4], nums[i + 5]],
        ];
        shape.push(seg);
        current = seg[3];
      }
    }
    nums.length = 0;
  };

  for (const token of tokens) {
    if (/^[A-Za-z]$/.test(token)) {
      if (token === "m" || token === "c") return null; // relative commands are not used
      flush();
      command = token.toUpperCase();
      if (command === "Z" && current && start) {
        const [cx, cy] = current;
        if (Math.hypot(cx - start[0], cy - start[1]) > 1e-6) shape.push(line(current, start));
        current = start;
      }
    } else {
      nums.push(Number(token));
    }
  }
  flush();
  return shape.length ? shape : null;
}

const mid = (a: TPoint, b: TPoint): TPoint => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

function split([p0, p1, p2, p3]: TSegment): [TSegment, TSegment] {
  const a = mid(p0, p1);
  const b = mid(p1, p2);
  const c = mid(p2, p3);
  const ab = mid(a, b);
  const bc = mid(b, c);
  const m = mid(ab, bc);
  return [
    [p0, a, ab, m],
    [m, bc, c, p3],
  ];
}

const chord = ([p0, , , p3]: TSegment) => Math.hypot(p3[0] - p0[0], p3[1] - p0[1]);

/** Splits the longest segments until the shape has `count` of them. */
function withSegments(shape: TShape, count: number): TShape {
  const out = shape.slice();
  while (out.length < count) {
    let longest = 0;
    for (let i = 1; i < out.length; i++) if (chord(out[i]) > chord(out[longest])) longest = i;
    out.splice(longest, 1, ...split(out[longest]));
  }
  return out;
}

/**
 * Gives two outlines the same number of segments, and turns the second so
 * each of its segments starts near the matching one of the first, so a
 * point-by-point blend between them does not twist.
 */
export function matchShapes(from: TShape, to: TShape): [TShape, TShape] {
  const count = Math.max(from.length, to.length);
  const a = withSegments(from, count);
  const b = withSegments(to, count);
  let best = 0;
  let bestCost = Infinity;
  for (let shift = 0; shift < count; shift++) {
    let cost = 0;
    for (let i = 0; i < count; i++) {
      const p = a[i][0];
      const q = b[(i + shift) % count][0];
      cost += (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    }
    if (cost < bestCost) {
      bestCost = cost;
      best = shift;
    }
  }
  return [a, b.slice(best).concat(b.slice(0, best))];
}

const r = (n: number) => Math.round(n * 100) / 100;

/** The blend of two matched shapes at `t` (0..1), as a CSS path() for a `width` × `height` box. */
export function cssPath(from: TShape, to: TShape, t: number, width: number, height: number): string {
  const at = (p: TPoint, q: TPoint) =>
    `${r((p[0] + (q[0] - p[0]) * t) * width)} ${r((p[1] + (q[1] - p[1]) * t) * height)}`;
  let d = `M ${at(from[0][0], to[0][0])}`;
  for (let i = 0; i < from.length; i++) {
    d += ` C ${at(from[i][1], to[i][1])} ${at(from[i][2], to[i][2])} ${at(from[i][3], to[i][3])}`;
  }
  return `path("${d} Z")`;
}
