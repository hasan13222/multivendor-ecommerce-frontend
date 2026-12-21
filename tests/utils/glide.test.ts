import { describe, expect, it } from "vitest";
import { createWheelGesture, cubicBezier, glideDuration, glideEase } from "../../src/utils/glide";

describe("cubicBezier", () => {
  it("matches the CSS keyword curves", () => {
    const ease = cubicBezier(0.25, 0.1, 0.25, 1);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    // CSS `ease` at its midpoint
    expect(ease(0.5)).toBeCloseTo(0.8024, 3);
    expect(cubicBezier(0, 0, 1, 1)(0.3)).toBeCloseTo(0.3, 5);
  });
});

describe("glideEase", () => {
  it("leaves softly, never goes backwards and lands without a jolt", () => {
    const samples = Array.from({ length: 101 }, (_, i) => glideEase(i / 100));
    samples.slice(1).forEach((v, i) => expect(v).toBeGreaterThanOrEqual(samples[i]));
    // moving from the first frame, but gently
    expect(samples[2]).toBeGreaterThan(0);
    expect(samples[2]).toBeLessThan(0.02);
    // most of the way there by the middle, then a long gentle tail
    expect(samples[50]).toBeGreaterThan(0.85);
    expect(samples[99] - samples[98]).toBeLessThan(0.001);
  });
});

describe("glideDuration", () => {
  it("keeps short hops brisk and long ones unhurried, within bounds", () => {
    expect(glideDuration(100, 1000)).toBe(0.8);
    expect(glideDuration(-1000, 1000)).toBeCloseTo(1.15);
    expect(glideDuration(5000, 1000)).toBe(1.4);
  });
});

describe("createWheelGesture", () => {
  // feed [deltaY, time] pairs, get back which ones started a gesture
  const run = (events: [number, number][]) => {
    const isFresh = createWheelGesture();
    return events.map(([d, t]) => isFresh(d, t));
  };

  it("treats a trackpad flick's momentum as one gesture", () => {
    const events: [number, number][] = [];
    let d = 60;
    for (let t = 0; t < 1500; t += 16) {
      events.push([Math.max(1, Math.round(d)), t]);
      d *= 0.95;
    }
    expect(run(events).filter(Boolean)).toHaveLength(1);
  });

  it("does not split a flick that ramps up as the finger moves", () => {
    expect(run([[2, 0], [5, 16], [4, 32], [14, 48], [40, 64], [70, 80]]).filter(Boolean)).toHaveLength(1);
  });

  it("still counts late, ever smaller momentum after dropped frames as the same gesture", () => {
    expect(run([[60, 0], [50, 200], [43, 400], [30, 600]])).toEqual([true, false, false, false]);
  });

  it("sees a new flick inside the old momentum", () => {
    expect(run([[60, 0], [30, 16], [12, 32], [5, 48], [70, 64]])).toEqual([true, false, false, false, true]);
  });

  it("sees a change of direction and every separate mouse wheel notch", () => {
    expect(run([[40, 0], [-40, 16]])).toEqual([true, true]);
    expect(run([[100, 0], [100, 60], [100, 260], [100, 900]])).toEqual([true, false, true, true]);
  });
});
