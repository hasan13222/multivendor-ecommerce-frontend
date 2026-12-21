import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useSectionReveal } from "../../src/hooks/useSectionReveal";

type TCall = { el: HTMLElement; keyframes: Keyframe[]; options: KeyframeAnimationOptions };
let calls: TCall[] = [];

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

const Page = ({ hold = false, quietStart = false }) => {
  useSectionReveal({ hold, quietStart });
  return (
    <section data-pool data-testid="section">
      <h2 className="strip-reveal">Recommended</h2>
      <div data-reveal="card" data-testid="card-1">
        <img data-reveal="image" data-testid="img-1" alt="" />
      </div>
      <div data-reveal="card" data-testid="card-2" />
      <p data-reveal data-testid="text">
        <a href="/x">More</a>
      </p>
    </section>
  );
};

const rect = (top: number, height: number) =>
  ({ top, bottom: top + height, height, left: 0, right: 100, width: 100 }) as DOMRect;

// put the section (and everything in it) `top` px down the screen, then scroll
const placeAt = async (top: number) => {
  vi.spyOn(screen.getByTestId("section"), "getBoundingClientRect").mockReturnValue(rect(top, 600));
  // scrolling down moves the section up the screen
  vi.stubGlobal("scrollY", 1500 - top);
  ["card-1", "img-1", "card-2", "text"].forEach((id, i) =>
    vi.spyOn(screen.getByTestId(id), "getBoundingClientRect").mockReturnValue(rect(top + 80 + i * 40, 40))
  );
  await act(async () => {
    window.dispatchEvent(new Event("scroll"));
    await new Promise((r) => requestAnimationFrame(() => r(null)));
  });
};

const delayOf = (id: string) => {
  const call = [...calls].reverse().find((c) => c.el === screen.getByTestId(id));
  return call?.options.delay;
};

beforeEach(() => {
  calls = [];
  // a phone-like page: no section scrolling, so sections play from the focus line
  setReducedMotion(false);
  vi.stubGlobal("innerHeight", 1000);
  Object.defineProperty(document.documentElement, "scrollHeight", { value: 5000, configurable: true });
  Object.defineProperty(HTMLElement.prototype, "animate", {
    configurable: true,
    value: function (this: HTMLElement, keyframes: Keyframe[], options: KeyframeAnimationOptions) {
      calls.push({ el: this, keyframes, options });
      return { cancel: () => {}, finished: new Promise(() => {}) };
    },
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  delete (HTMLElement.prototype as { animate?: unknown }).animate;
});

describe("useSectionReveal", () => {
  it("hides a section's content off screen and plays it in, title first, one after another", async () => {
    render(<Page />);
    await placeAt(1200);
    expect(screen.getByTestId("card-1")).toHaveAttribute("data-reveal-hidden");
    expect(calls).toHaveLength(0);

    // peeking in at the bottom is not enough
    await placeAt(700);
    expect(calls).toHaveLength(0);

    await placeAt(100);
    expect(screen.getByTestId("card-1")).not.toHaveAttribute("data-reveal-hidden");
    // cards and text wait for the title, then follow 110ms apart
    expect(delayOf("card-1")).toBe(200);
    expect(delayOf("card-2")).toBe(310);
    expect(delayOf("text")).toBe(420);
    // a picture inside a card settles with its card
    expect(delayOf("img-1")).toBe(280);
    // only opacity, translate and scale move; the hidden pose holds through the delay
    const card = calls.find((c) => c.el === screen.getByTestId("card-1"))!;
    expect(card.options.fill).toBe("backwards");
    expect(Object.keys(card.keyframes[0]).sort()).toEqual(["opacity", "scale", "translate"]);
    expect(card.keyframes[0].translate).toBe("0 46px");
  });

  it("resets once the section has left the screen and plays again on the way back, from above", async () => {
    render(<Page />);
    await placeAt(100);
    const first = calls.length;
    // still on screen above the focus line: nothing changes
    await placeAt(-100);
    expect(calls).toHaveLength(first);
    await placeAt(-2000);
    expect(screen.getByTestId("card-1")).toHaveAttribute("data-reveal-hidden");
    await placeAt(100);
    expect(calls.length).toBeGreaterThan(first);
    // scrolling back up, the content comes down into place
    const again = [...calls].reverse().find((c) => c.el === screen.getByTestId("card-1"))!;
    expect(again.keyframes[0].translate).toBe("0 -46px");
  });

  it("never leaves focused content invisible", async () => {
    render(<Page />);
    await placeAt(1200);
    const text = screen.getByTestId("text");
    expect(text).toHaveAttribute("data-reveal-hidden");
    act(() => screen.getByRole("link", { name: "More" }).focus());
    expect(text).not.toHaveAttribute("data-reveal-hidden");
  });

  it("shows what the intro already brought in without playing it twice", async () => {
    const { rerender } = render(<Page hold quietStart />);
    await placeAt(100);
    expect(calls).toHaveLength(0);
    expect(screen.getByTestId("card-1")).not.toHaveAttribute("data-reveal-hidden");
    rerender(<Page hold={false} quietStart />);
    await placeAt(100);
    expect(calls).toHaveLength(0);
    expect(screen.getByTestId("card-1")).not.toHaveAttribute("data-reveal-hidden");
  });

  it("does nothing under reduced motion", async () => {
    setReducedMotion(true);
    render(<Page />);
    await placeAt(1200);
    expect(screen.getByTestId("card-1")).not.toHaveAttribute("data-reveal-hidden");
    expect(calls).toHaveLength(0);
  });
});
