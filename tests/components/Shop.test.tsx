import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Shop from "../../src/components/ui/Shop";
import type { TShop } from "../../src/types/models";
import { renderWithProviders } from "../utils/renderWithProviders";

describe("Shop card", () => {
  it("shows the follower count the API sends", () => {
    const shop: TShop = { id: "s1", userId: "u1", name: "Gadgets", status: "White", _count: { followedShop: 3 } };
    renderWithProviders(<Shop item={shop} />);
    expect(screen.getByText("3 following")).toBeInTheDocument();
  });
});
