import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TCartItem } from "../../src/pages/products/SingleProduct";

// cartSlice reads localStorage when the module is first evaluated, so each test
// re-imports it after preparing localStorage.
const loadSlice = async () => {
  vi.resetModules();
  return import("../../src/redux/features/cart/cartSlice");
};

const item = (productId: string) => ({ productId, quantity: 1 }) as unknown as TCartItem;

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

  // Known bug: cartSlice is created with name "product", the same as productSlice.
  // Remove .fails once the slice is renamed to "cart".
  it.fails("uses its own action type prefix", async () => {
    const { clearCart } = await loadSlice();
    expect(clearCart.type).toBe("cart/clearCart");
  });
});
