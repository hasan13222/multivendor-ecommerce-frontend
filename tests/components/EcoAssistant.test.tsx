import { act, fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import EcoAssistant from "../../src/components/assistant/EcoAssistant";
import { openAssistant } from "../../src/redux/features/assistant/assistantSlice";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { renderWithProviders } from "../utils/renderWithProviders";

const brush = { id: "p1", name: "Bamboo Brush", images: ["/b.png"], price: 12 };

// answers the product search, and records what was searched for
const mockSearch = (find: (params: URLSearchParams) => object[], total?: number) => {
  const searches: URLSearchParams[] = [];
  server.use(
    http.get(api("/product"), ({ request }) => {
      const params = new URL(request.url).searchParams;
      searches.push(params);
      const data = find(params);
      return HttpResponse.json({ success: true, data, meta: { page: 1, limit: 3, total: total ?? data.length } });
    })
  );
  return searches;
};

beforeEach(() => sessionStorage.setItem("ecohub-intro-seen", "1"));
afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

const launcher = () => screen.getByRole("button", { name: "Ask Eco AI" });

describe("the floating orb", () => {
  it("unfolds once by itself, folds back, and never opens the chat", () => {
    vi.useFakeTimers();
    renderWithProviders(<EcoAssistant />);
    expect(launcher()).toHaveAttribute("data-expanded", "false");
    act(() => void vi.advanceTimersByTime(4200));
    expect(launcher()).toHaveAttribute("data-expanded", "true");
    act(() => void vi.advanceTimersByTime(3700));
    expect(launcher()).toHaveAttribute("data-expanded", "false");
    act(() => void vi.advanceTimersByTime(60000));
    expect(launcher()).toHaveAttribute("data-expanded", "false");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not invite someone who has already opened the chat", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    renderWithProviders(<EcoAssistant />);
    fireEvent.click(launcher());
    fireEvent.click(await screen.findByRole("button", { name: "Close Eco AI" }));
    act(() => void vi.advanceTimersByTime(4500));
    expect(launcher()).toHaveAttribute("data-expanded", "false");
  });

  it.each(["/checkout", "/login", "/dashboard"])("stays away from %s", (route) => {
    renderWithProviders(<EcoAssistant />, { route });
    expect(screen.queryByRole("button", { name: "Ask Eco AI" })).not.toBeInTheDocument();
  });
});

describe("the chat without the language model", () => {
  it("opens with focus in the input; Escape closes it and returns focus", async () => {
    const user = userEvent.setup();
    renderWithProviders(<EcoAssistant />);
    await user.click(launcher());
    // the panel is downloaded on first open
    expect(await screen.findByRole("dialog", { name: "Eco AI" })).toBeVisible();
    expect(screen.getByRole("textbox", { name: "Ask Eco AI anything" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(launcher()).toHaveFocus();
  });

  it("answers with matching products, and carries the filters to the product page", async () => {
    const user = userEvent.setup();
    const searches = mockSearch(() => [brush], 9);
    const { store } = renderWithProviders(<EcoAssistant />, {
      extraRoutes: [{ path: "/products", element: <p>product page</p> }],
    });
    await user.click(launcher());
    await user.type(await screen.findByRole("textbox"), "bamboo brushes under $20{Enter}");

    expect(await screen.findByRole("link", { name: /Bamboo Brush/ })).toHaveAttribute("href", "/products/p1");
    expect(searches[0].get("searchTerm")).toBe("bamboo brush");
    expect(searches[0].get("maxPrice")).toBe("20");

    await user.click(screen.getByRole("button", { name: "See all 9" }));
    expect(screen.getByText("product page")).toBeInTheDocument();
    expect(store.getState().productQuery).toMatchObject({ searchTerm: "bamboo brush", maxPrice: 20, page: 1 });
  });

  it("says so when it only found something close", async () => {
    const user = userEvent.setup();
    mockSearch((params) => (params.get("searchTerm") === "brush" ? [brush] : []));
    renderWithProviders(<EcoAssistant />);
    await user.click(launcher());
    await user.type(await screen.findByRole("textbox"), "golden brush{Enter}");
    expect(await within(screen.getByRole("log")).findByText(/nothing for “golden brush”/)).toBeInTheDocument();
  });

  it("says so when the search fails, and can be asked again", async () => {
    const user = userEvent.setup();
    server.use(http.get(api("/product"), () => new HttpResponse(null, { status: 500 })));
    renderWithProviders(<EcoAssistant />);
    await user.click(launcher());
    await user.type(await screen.findByRole("textbox"), "soap{Enter}");
    expect(await within(screen.getByRole("log")).findByText(/couldn’t reach the shops/)).toBeInTheDocument();
    await user.type(screen.getByRole("textbox"), "soap");
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();
  });

  it("asks a question handed over from the hero search exactly once", async () => {
    const searches = mockSearch(() => [brush]);
    const { store } = renderWithProviders(<EcoAssistant />);
    act(() => void store.dispatch(openAssistant("brush")));
    expect(await screen.findByRole("link", { name: /Bamboo Brush/ })).toBeInTheDocument();
    await waitFor(() => expect(searches).toHaveLength(1));
  });
});
