import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import StripReveal from "../../src/components/ui/StripReveal";

const setReducedMotion = (reduce: boolean) =>
  vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("StripReveal", () => {
  it("keeps one real heading with its full name", () => {
    render(<StripReveal as="h1">Our Products</StripReveal>);
    const heading = screen.getByRole("heading", { level: 1, name: "Our Products" });
    expect(heading).toHaveClass("strip-reveal");
    // the text appears once: the strips are a mask, not copies of the words
    expect(screen.getAllByText("Our Products")).toHaveLength(1);
  });

  it("is a plain heading when the visitor asks for reduced motion", () => {
    setReducedMotion(true);
    render(<StripReveal id="t" className="section-title">Top Picks</StripReveal>);
    const heading = screen.getByRole("heading", { level: 2, name: "Top Picks" });
    expect(heading).not.toHaveClass("strip-reveal");
    expect(heading).toHaveClass("section-title");
    expect(heading).toHaveAttribute("id", "t");
  });

  it("waits hidden until it reaches the upper screen, slides in through full-title strips and out again", async () => {
    const animate = vi.fn(() => ({
      playState: "running",
      cancel: () => {},
      finished: new Promise(() => {}),
    }));
    Object.defineProperty(HTMLElement.prototype, "animate", { value: animate, configurable: true });
    try {
      vi.stubGlobal("innerHeight", 1000);
      // a long page, scrolled to the top
      Object.defineProperty(document.documentElement, "scrollHeight", { value: 5000, configurable: true });
      render(<StripReveal>Huge Discount</StripReveal>);
      const heading = screen.getByRole("heading", { name: "Huge Discount" });
      // where the heading sits on screen, then a scroll to make it look again
      const placeAt = async (top: number) => {
        vi.spyOn(heading, "getBoundingClientRect").mockReturnValue({
          top,
          bottom: top + 40,
          height: 40,
          left: 0,
          right: 300,
          width: 300,
        } as DOMRect);
        await act(async () => {
          window.dispatchEvent(new Event("scroll"));
          await new Promise((r) => requestAnimationFrame(() => r(null)));
        });
      };

      await placeAt(1200);
      expect(heading).toHaveAttribute("data-state", "idle");
      expect(heading).toHaveAttribute("data-hide");

      // peeking in at the bottom of the screen is not enough
      await placeAt(700);
      expect(heading).toHaveAttribute("data-state", "idle");
      expect(animate).not.toHaveBeenCalled();

      // in the upper part of the screen: every strip holds the whole title and moves
      await placeAt(200);
      expect(heading).toHaveAttribute("data-state", "in");
      const copies = heading.querySelectorAll(".strip-reveal__strip > .strip-reveal__copy");
      expect(copies.length).toBeGreaterThanOrEqual(8);
      copies.forEach((c) => expect(c).toHaveTextContent("Huge Discount"));
      expect(heading.querySelector(".strip-reveal__strips")).toHaveAttribute("aria-hidden", "true");
      const calls = animate.mock.calls as unknown as [Keyframe[], KeyframeAnimationOptions][];
      calls.forEach(([frames, timing]) => {
        expect(timing.duration).toBe(330);
        expect(timing.delay).toBeGreaterThanOrEqual(0);
        expect(timing.delay).toBeLessThanOrEqual(260);
        // no opacity fades: only transforms move
        frames.forEach((f) => expect(Object.keys(f)).toEqual(["transform"]));
      });

      // still on screen: stays; gone over the top: leaves
      await placeAt(-20);
      expect(heading).toHaveAttribute("data-state", "in");
      await placeAt(-80);
      expect(heading).toHaveAttribute("data-state", "out");
    } finally {
      delete (HTMLElement.prototype as { animate?: unknown }).animate;
      delete (document.documentElement as { scrollHeight?: number }).scrollHeight;
    }
  });
});
