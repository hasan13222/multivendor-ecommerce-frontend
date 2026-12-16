import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TCartItem } from "../../src/pages/products/SingleProduct";

// cartSlice reads localStorage when the module is first evaluated, so each test
// re-imports it after preparing localStorage.
const loadSlice = async () => {
  vi.resetModules();
  return import("../../src/redux/features/cart/cartSlice");
};

const item = (productId: string): TCartItem => ({ productId, qty: 1 });

describe("cartSlice", () => {
  beforeEach(() => localStorage.clear());

  it("starts empty when localStorage has no cart", async () => {
    const { default: reducer } = await loadSlice();
    expect(reducer(undefined, { type: "@@init" })).toEqual({
      cartItems: [],
      cartItemIds: [],
      singleProductId: "",
    });
  });

  it("hydrates items and ids from localStorage.cartItems", async () => {
    localStorage.setItem("cartItems", JSON.stringify([item("p1"), item("p2")]));
    const { default: reducer } = await loadSlice();
    const state = reducer(undefined, { type: "@@init" });
    expect(state.cartItems).toHaveLength(2);
    expect(state.cartItemIds).toEqual(["p1", "p2"]);
  });

  it("setCart replaces items and derives ids", async () => {
    const { default: reducer, setCart } = await loadSlice();
    const state = reducer(undefined, setCart([item("a"), item("b")]));
    expect(state.cartItemIds).toEqual(["a", "b"]);
    expect(state.cartItems).toHaveLength(2);
  });

  it("setSingleProductId stores the id", async () => {
    const { default: reducer, setSingleProductId } = await loadSlice();
    expect(reducer(undefined, setSingleProductId("p9")).singleProductId).toBe("p9");
  });

  it("clearCart resets everything", async () => {
    const { default: reducer, setCart, setSingleProductId, clearCart } = await loadSlice();
    let state = reducer(undefined, setCart([item("a")]));
    state = reducer(state, setSingleProductId("a"));
    expect(reducer(state, clearCart())).toEqual({
      cartItems: [],
      cartItemIds: [],
      singleProductId: "",
    });
  });

  it("uses its own action type prefix", async () => {
    const { clearCart } = await loadSlice();
    expect(clearCart.type).toBe("cart/clearCart");
  });

  it("ignores a corrupted stored cart instead of crashing", async () => {
    localStorage.setItem("cartItems", "{not json");
    const { default: reducer } = await loadSlice();
    expect(reducer(undefined, { type: "init" }).cartItems).toEqual([]);

    localStorage.setItem("cartItems", JSON.stringify([null, { productId: "a", qty: 2 }]));
    const { default: reducer2 } = await loadSlice();
    expect(reducer2(undefined, { type: "init" }).cartItems).toEqual([{ productId: "a", qty: 2 }]);
  });
});
