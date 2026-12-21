import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { delay, http, HttpResponse } from "msw";
import { useLocation } from "react-router-dom";
import { Toaster } from "sonner";
import { beforeEach, describe, expect, it } from "vitest";
import ShopProducts from "../../../src/pages/products/ShopProducts";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { makeToken } from "../../utils/makeToken";
import { renderWithProviders } from "../../utils/renderWithProviders";

// Shows the page login will return to, as LoginForm reads it from state.from.
const LoginMarker = () => {
  const from = (useLocation().state as { from?: string } | null)?.from;
  return <p>login page, back to {from}</p>;
};

const renderShop = () => {
  // Its own root, so toasts stay visible after the page navigates to /login.
  render(<Toaster />);
  return renderWithProviders(<ShopProducts />, {
    route: "/products/shop/s1",
    path: "/products/shop/:shopId",
    extraRoutes: [{ path: "/login", element: <LoginMarker /> }],
  });
};

let followed = false;
let followerCount = 3;
let followCalls = 0;

beforeEach(() => {
  followed = false;
  followerCount = 3;
  followCalls = 0;
  server.use(
    http.get(api("/product/shop/s1"), () => HttpResponse.json({ success: true, data: [] })),
    http.get(api("/shop/s1"), () =>
      HttpResponse.json({
        success: true,
        data: { id: "s1", name: "River Shop", _count: { followedShop: followerCount } },
      }),
    ),
    http.get(api("/shop/check-follow/s1"), () =>
      HttpResponse.json({ success: true, data: followed ? { shopId: "s1" } : null }),
    ),
    http.post(api("/shop/follow/s1"), async () => {
      followCalls += 1;
      await delay(30);
      followed = true;
      followerCount += 1;
      return HttpResponse.json({ success: true, message: "Shop followed", data: {} });
    }),
  );
});

describe("ShopProducts follow button", () => {
  it("sends a guest to login without calling the API", async () => {
    renderShop();
    await screen.findByText("River Shop");

    await userEvent.click(screen.getByRole("button", { name: "Follow" }));

    expect(await screen.findByText("Please log in to follow this shop.")).toBeInTheDocument();
    expect(await screen.findByText("login page, back to /products/shop/s1")).toBeInTheDocument();
    expect(followCalls).toBe(0);
  });

  it("follows once, shows a loading state, then flips to Unfollow with the new count", async () => {
    localStorage.setItem("token", makeToken());
    renderShop();
    await screen.findByText("River Shop");
    const button = await screen.findByRole("button", { name: "Follow" });
    await waitFor(() => expect(button).toBeEnabled());

    await userEvent.click(button);
    expect(button).toBeDisabled();
    await userEvent.click(button);

    expect(await screen.findByText("Shop followed")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Unfollow" })).toBeEnabled();
    expect(screen.getByText("4 following")).toBeInTheDocument();
    expect(followCalls).toBe(1);
  });

  it("shows the server's message when following fails", async () => {
    localStorage.setItem("token", makeToken());
    server.use(
      http.post(api("/shop/follow/s1"), () =>
        HttpResponse.json({ success: false, message: "Shop is blocked" }, { status: 400 }),
      ),
    );
    renderShop();
    const button = await screen.findByRole("button", { name: "Follow" });
    await waitFor(() => expect(button).toBeEnabled());

    await userEvent.click(button);

    expect(await screen.findByText("Shop is blocked")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument();
  });

  it("asks for a new login when the server answers 401", async () => {
    localStorage.setItem("token", makeToken());
    server.use(
      http.post(api("/shop/follow/s1"), () =>
        HttpResponse.json({ success: false, message: "You are not authorized" }, { status: 401 }),
      ),
      http.post(api("/auth/refresh-token"), () =>
        HttpResponse.json({ success: false, message: "Invalid" }, { status: 401 }),
      ),
    );
    renderShop();
    const button = await screen.findByRole("button", { name: "Follow" });
    await waitFor(() => expect(button).toBeEnabled());

    await userEvent.click(button);

    expect(await screen.findByText("Your session has expired. Please log in again.")).toBeInTheDocument();
    expect(await screen.findByText("login page, back to /products/shop/s1")).toBeInTheDocument();
  });
});
