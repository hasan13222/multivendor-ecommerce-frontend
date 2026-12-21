import { screen, waitFor, within } from "@testing-library/react";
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

describe("Products filter toolbar", () => {
  // answers every listing and records its query string
  const recordRequests = () => {
    const requests: URLSearchParams[] = [];
    server.use(
      http.get(api("/product"), ({ request }) => {
        const params = new URL(request.url).searchParams;
        requests.push(params);
        const page = Number(params.get("page"));
        return HttpResponse.json({
          success: true,
          meta: { page, limit: 12, total: 30 },
          data: makeProducts(page),
        });
      }),
    );
    const last = () => requests[requests.length - 1];
    return { requests, last };
  };

  it("filters by category, shows it as a chip, and the chip removes it", async () => {
    const { last } = recordRequests();
    renderWithProviders(<Products />);
    await screen.findByText("Product 1-0");

    await userEvent.click(screen.getByRole("button", { name: "Category" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Electronics" }));

    await waitFor(() => expect(last().get("category")).toBe("Electronics"));
    const chip = screen.getByRole("button", { name: "Remove filter: category Electronics" });
    expect(screen.getByRole("button", { name: "Category: Electronics" })).toBeInTheDocument();

    // back to the unfiltered list (served from cache, so no new request)
    await userEvent.click(chip);
    expect(await screen.findByRole("button", { name: "Category" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Remove filter/ })).not.toBeInTheDocument();
  });

  it("sends the chosen sort order", async () => {
    const { last } = recordRequests();
    renderWithProviders(<Products />);
    await screen.findByText("Product 1-0");

    await userEvent.click(screen.getByRole("button", { name: "Sort by" }));
    await userEvent.click(await screen.findByRole("menuitem", { name: "Price: high to low" }));

    await waitFor(() => expect(last().get("sort")).toBe("price_desc"));
  });

  it("applies a price range from the popover and refuses a max below the min", async () => {
    const { last } = recordRequests();
    renderWithProviders(<Products />);
    await screen.findByText("Product 1-0");

    await userEvent.click(screen.getByRole("button", { name: "Price range" }));
    const min = await screen.findByLabelText("Min");
    const max = screen.getByLabelText("Max");
    await userEvent.type(min, "50");
    await userEvent.type(max, "20");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Max must be at least the min price");

    await userEvent.clear(max);
    await userEvent.type(max, "200");
    await userEvent.click(screen.getByRole("button", { name: "Apply" }));

    await waitFor(() => {
      expect(last().get("minPrice")).toBe("50");
      expect(last().get("maxPrice")).toBe("200");
    });
    expect(screen.getByRole("button", { name: "Remove filter: price $50 – $200" })).toBeInTheDocument();
  });

  it("searches on Enter and goes back to page 1 when the search changes", async () => {
    const { last } = recordRequests();
    renderWithProviders(<Products />);
    await screen.findByText("Product 1-0");

    await userEvent.click(screen.getByTitle("2"));
    await waitFor(() => expect(last().get("page")).toBe("2"));

    const [search] = screen.getAllByRole("searchbox", { name: "Search products" });
    await userEvent.type(search, "bamboo{Enter}");

    await waitFor(() => {
      expect(last().get("searchTerm")).toBe("bamboo");
      expect(last().get("page")).toBe("1");
    });
    expect(screen.getByRole("button", { name: "Remove filter: search bamboo" })).toBeInTheDocument();
  });

  it("applies category, price and sort together from the mobile sheet", async () => {
    const { last } = recordRequests();
    renderWithProviders(<Products />);
    await screen.findByText("Product 1-0");

    await userEvent.click(screen.getByRole("button", { name: "Filters" }));
    const sheet = await screen.findByRole("dialog");
    await userEvent.click(within(sheet).getByLabelText("Electronics"));
    await userEvent.type(within(sheet).getByLabelText("Max"), "80");
    await userEvent.click(within(sheet).getByLabelText("Price: low to high"));
    await userEvent.click(within(sheet).getByRole("button", { name: "Show products" }));

    await waitFor(() => {
      expect(last().get("category")).toBe("Electronics");
      expect(last().get("maxPrice")).toBe("80");
      expect(last().get("sort")).toBe("price_asc");
    });
    expect(screen.getByRole("button", { name: "Filters, 3 applied" })).toBeInTheDocument();
  });
});
