import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import PriceOdometer from "../../src/components/ui/PriceOdometer";

afterEach(() => vi.restoreAllMocks());

describe("PriceOdometer", () => {
  it("carries the real price as its only text", () => {
    render(<PriceOdometer value={1049.5} className="price" />);
    const price = screen.getByText("$1049.5");
    // the rolling digits are drawn by CSS and hidden from assistive tech
    expect(price.closest("p")).toHaveTextContent(/^\$1049\.5$/);
    expect(price.closest("p")?.querySelector("[aria-hidden='true']")).toBeInTheDocument();
  });

  it("rolls each digit to its own place", () => {
    const { container } = render(<PriceOdometer value={205} />);
    const digits = [...container.querySelectorAll<HTMLElement>(".odometer-digit")];
    expect(digits.map((d) => d.style.getPropertyValue("--digit"))).toEqual(["2", "0", "5"]);
  });

  it("is plain text under reduced motion", () => {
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
    const { container } = render(<PriceOdometer value={20} className="price" />);
    expect(container.querySelector(".odometer")).toBeNull();
    expect(screen.getByText("$20")).toHaveClass("price");
  });
});
