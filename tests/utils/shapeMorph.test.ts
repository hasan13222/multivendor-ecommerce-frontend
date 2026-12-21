import { describe, expect, it } from "vitest";
import {
  cssPath,
  matchShapes,
  parseCubicPath,
  roundedRectShape,
} from "../../src/utils/shapeMorph";

const STONE_2 =
  "M0.04,0.5 C0.02,0.24 0.2,0.04 0.47,0.02 C0.72,0 0.95,0.12 0.98,0.38 C1.01,0.62 0.9,0.86 0.66,0.95 C0.42,1.03 0.14,0.94 0.06,0.74 C0.03,0.66 0.04,0.58 0.04,0.5 Z";

describe("shapeMorph", () => {
  it("reads a closed cubic path into connected segments", () => {
    const shape = parseCubicPath(STONE_2)!;
    expect(shape).toHaveLength(5);
    expect(shape[0][0]).toEqual([0.04, 0.5]);
    shape.forEach((seg, i) => expect(seg[0]).toEqual(shape[(i + shape.length - 1) % shape.length][3]));
  });

  it("refuses paths it cannot morph", () => {
    expect(parseCubicPath("m0,0 c1,1 1,1 1,1 z")).toBeNull();
    expect(parseCubicPath("")).toBeNull();
  });

  it("builds a rounded box that touches all four edges", () => {
    const shape = roundedRectShape([0.5, 0.5], [0.5, 0.5], [0.5, 0.5], [0.5, 0.5]);
    const xs = shape.flatMap((s) => s.map((p) => p[0]));
    const ys = shape.flatMap((s) => s.map((p) => p[1]));
    expect(Math.min(...xs)).toBe(0);
    expect(Math.max(...xs)).toBe(1);
    expect(Math.min(...ys)).toBe(0);
    expect(Math.max(...ys)).toBe(1);
  });

  it("shrinks overlapping radii the way CSS does", () => {
    const shape = roundedRectShape([1, 0], [1, 0], [0, 0], [0, 0]);
    // the top edge ends meet in the middle instead of crossing
    expect(shape[0][3][0]).toBeCloseTo(0.5);
    expect(shape[2][0][0]).toBeCloseTo(0.5);
  });

  it("matches two outlines segment for segment and blends between them", () => {
    const stone = parseCubicPath(STONE_2)!;
    const pebble = roundedRectShape([0.52, 0.6], [0.48, 0.52], [0.4, 0.48], [0.6, 0.4]);
    const [a, b] = matchShapes(stone, pebble);
    expect(a).toHaveLength(b.length);
    expect(cssPath(a, b, 0, 100, 50)).toBe(cssPath(a, a, 1, 100, 50));
    expect(cssPath(a, b, 1, 100, 50)).toBe(cssPath(b, b, 0, 100, 50));
    expect(cssPath(a, b, 0.5, 200, 100)).toMatch(/^path\("M [\d. -]+( C [\d. -]+)+ Z"\)$/);
  });
});
