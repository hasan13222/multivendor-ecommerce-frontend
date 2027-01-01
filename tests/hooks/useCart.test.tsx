import { renderHook } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { Provider } from "react-redux";
import { beforeEach, describe, expect, it } from "vitest";
import { useCart } from "../../src/hooks/useCart";
import { setCart } from "../../src/redux/features/cart/cartSlice";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { makeStore } from "../utils/renderWithProviders";

const shops: Record<string, string> = { lotion: "glow", soap: "glow", hammer: "forge" };
const product = (id: string, stock = 5) => ({ id, shopId: shops[id], stock });

const setup = () => {
  const store = makeStore();
  const { result } = renderHook(() => useCart(), {
    wrapper: ({ children }) => <Provider store={store}>{children}</Provider>,
  });
  const expectCart = (...cart: [string, number][]) => {
    const items = cart.map(([productId, qty]) => ({ productId, qty }));
    expect(store.getState().cart.cartItems).toEqual(items);
    expect(store.getState().cart.cartItemIds).toEqual(items.map((item) => item.productId));
    expect(JSON.parse(localStorage.getItem("cartItems") ?? "[]")).toEqual(items);
  };
  return { store, cart: result.current, expectCart };
};

beforeEach(() =>
  server.use(
    http.post(api("/product/cart"), async ({ request }) => {
      const ids = (await request.json()) as string[];
      return HttpResponse.json({ success: true, data: ids.map((id) => product(id)) });
    }),
  ),
);

describe("useCart", () => {
  it("keeps Redux and localStorage equal through every change", async () => {
    const { cart, expectCart } = setup();
    await cart.add(product("lotion"), 2);
    expectCart(["lotion", 2]);
    await cart.add(product("soap"), 1);
    expectCart(["lotion", 2], ["soap", 1]);
    cart.setQty("lotion", 3, 5);
    expectCart(["lotion", 3], ["soap", 1]);
    cart.remove("lotion");
    expectCart(["soap", 1]);
    cart.replaceWith(product("hammer"), 1);
    expectCart(["hammer", 1]);
  });

  it("changes nothing when a rule refuses", async () => {
    const { cart, expectCart } = setup();
    await cart.add(product("lotion"), 1);
    expect(await cart.add(product("lotion"), 4)).toEqual({ ok: false, reason: "already_in_cart" });
    expect(await cart.add(product("hammer"), 1)).toEqual({ ok: false, reason: "other_shop" });
    expect(await cart.add(product("soap"), 6)).toEqual({ ok: false, reason: "out_of_stock" });
    expect(cart.setQty("lotion", 0)).toEqual({ ok: false, reason: "invalid_qty" });
    expect(cart.remove("soap")).toEqual({ ok: false, reason: "not_in_cart" });
    expectCart(["lotion", 1]);
  });

  it("applies the rules to the cart as it is after the lookup", async () => {
    const { store, cart, expectCart } = setup();
    await cart.add(product("lotion"), 1);
    const adding = cart.add(product("hammer"), 1);
    store.dispatch(setCart([]));
    localStorage.setItem("cartItems", "[]");
    expect((await adding).ok).toBe(true);
    expectCart(["hammer", 1]);
  });

  it("lets two additions at once both through", async () => {
    const { cart, expectCart } = setup();
    await Promise.all([cart.add(product("lotion"), 1), cart.add(product("soap"), 1)]);
    expectCart(["lotion", 1], ["soap", 1]);
  });
});
