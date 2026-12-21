import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import Products from "../../../src/pages/products/Products";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../utils/renderWithProviders";

const makeProducts = (page: number) =>
  Array.from({ length: 6 }, (_, i) => ({
    id: `p${page}-${i}`,
    name: `Product ${page}-${i}`,
    price: 10,
    stock: 5,
    description: "A product",
    images: ["https://example.com/a.png"],
    Reviews: [],
  }));

describe("Products", () => {
  it("sweeps light over the current products while the next page loads", async () => {
    let releasePage2: () => void = () => {};
    const page2Gate = new Promise<void>((resolve) => {
      releasePage2 = resolve;
    });
    server.use(
      http.get(api("/product"), async ({ request }) => {
        const page = Number(new URL(request.url).searchParams.get("page"));
        if (page === 2) await page2Gate;
        else await delay(0);
        return HttpResponse.json({
          success: true,
          meta: { page, limit: 6, total: 12 },
          data: makeProducts(page),
        });
      }),
    );
    const { container } = renderWithProviders(<Products />);
    const grid = () => container.querySelector(".light-sweep") as HTMLElement;

    await screen.findByText("Product 1-0");
    expect(grid()).toHaveAttribute("aria-busy", "false");

    await userEvent.click(screen.getByTitle("2"));

    // old stones stay on screen, swept by light, until page 2 arrives
    await waitFor(() => expect(grid()).toHaveAttribute("aria-busy", "true"));
    expect(screen.getByText("Product 1-0")).toBeInTheDocument();

    releasePage2();
    await screen.findByText("Product 2-0");
    expect(grid()).toHaveAttribute("aria-busy", "false");
  });
});
