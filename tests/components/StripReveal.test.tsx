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

  it("waits hidden until seen, rises in view and sinks when it leaves", () => {
    let callback: IntersectionObserverCallback = () => {};
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(cb: IntersectionObserverCallback) {
          callback = cb;
        }
        observe() {}
        disconnect() {}
      }
    );
    render(<StripReveal>Huge Discount</StripReveal>);
    const heading = screen.getByRole("heading", { name: "Huge Discount" });
    const fire = (isIntersecting: boolean) =>
      act(() =>
        callback([{ isIntersecting } as IntersectionObserverEntry], {} as IntersectionObserver)
      );

    expect(heading).toHaveClass("is-idle");
    fire(true);
    expect(heading).toHaveClass("is-in");
    fire(false);
    expect(heading).toHaveClass("is-out");
  });
});
