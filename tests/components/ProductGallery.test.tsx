import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import ProductGallery from "../../src/components/page/SingleProduct/ProductGallery";

const images = ["/a.png", "/b.png", "/c.png", "/d.png", "/e.png"];

const mainSrc = () => screen.getByRole("img", { name: "Lamp" }).getAttribute("src");
const thumbs = () => screen.getAllByRole("button");

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("ProductGallery", () => {
  it("shows the first image large and up to three thumbnails", () => {
    render(<ProductGallery images={images} name="Lamp" />);
    expect(mainSrc()).toBe("/a.png");
    expect(thumbs()).toHaveLength(3);
    expect(within(thumbs()[0]).getByRole("img")).toHaveAccessibleName("Lamp, view 2");
  });

  it("swaps a chosen thumbnail with the main image", async () => {
    render(<ProductGallery images={images} name="Lamp" />);
    await userEvent.click(thumbs()[1]);
    expect(mainSrc()).toBe("/c.png");
    // the old main image takes the chosen thumbnail's place, the rest stay put
    const srcs = thumbs().map((t) => within(t).getByRole("img").getAttribute("src"));
    expect(srcs).toEqual(["/b.png", "/a.png", "/d.png"]);
    expect(within(thumbs()[1]).getByRole("img")).toHaveAccessibleName("Lamp, view 1");

    await userEvent.click(thumbs()[1]);
    expect(mainSrc()).toBe("/a.png");
  });

  it("flies stand-ins between the two places, then removes them", async () => {
    // The flight runs on requestAnimationFrame for 600 ms. Drive the clock by
    // hand so a busy machine can't make the test time out.
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame", "performance"] });
    const user = userEvent.setup({ delay: null });
    const box = (x: number, y: number, w: number, h: number) =>
      ({ x, y, left: x, top: y, width: w, height: h, right: x + w, bottom: y + h, toJSON: () => ({}) }) as DOMRect;
    render(<ProductGallery images={images} name="Lamp" />);
    vi.spyOn(screen.getByRole("img", { name: "Lamp" }).parentElement!, "getBoundingClientRect").mockReturnValue(box(0, 0, 600, 490));
    vi.spyOn(thumbs()[0], "getBoundingClientRect").mockReturnValue(box(16, 510, 180, 100));

    await user.click(thumbs()[0]);
    const flights = document.querySelectorAll<HTMLElement>("[data-gallery-flight]");
    expect(flights).toHaveLength(2);
    expect(flights[1].querySelector("img")).toHaveAttribute("src", "/b.png");
    expect(mainSrc()).toBe("/b.png");
    // the real images stay hidden under the stand-ins until they land
    expect(thumbs()[0]).toHaveClass("invisible");
    // a click mid-flight is ignored
    await user.click(thumbs()[1]);
    expect(mainSrc()).toBe("/b.png");

    // still in flight halfway through
    await act(() => vi.advanceTimersByTimeAsync(300));
    expect(document.querySelectorAll("[data-gallery-flight]")).toHaveLength(2);

    await act(() => vi.advanceTimersByTimeAsync(400));
    expect(document.querySelectorAll("[data-gallery-flight]")).toHaveLength(0);
    expect(thumbs()[0]).not.toHaveClass("invisible");
  });

  it("swaps at once when the visitor prefers less motion", async () => {
    vi.spyOn(window, "matchMedia").mockImplementation((query: string) => ({
      matches: query.includes("reduce"),
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }));
    render(<ProductGallery images={images} name="Lamp" />);
    await userEvent.click(thumbs()[2]);
    expect(mainSrc()).toBe("/d.png");
    expect(document.querySelectorAll("[data-gallery-flight]")).toHaveLength(0);
  });

  it("has no thumbnails for a single image", () => {
    render(<ProductGallery images={["/a.png"]} name="Lamp" />);
    expect(screen.queryByRole("button")).toBeNull();
  });
});
