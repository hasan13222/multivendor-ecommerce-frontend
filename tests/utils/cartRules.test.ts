import { describe, expect, it } from "vitest";
import { addItem, removeItem, replaceCart, setQty } from "../../src/utils/cartRules";

const lotion = { id: "lotion", shopId: "glow", stock: 5 };
const cart = [{ productId: "soap", qty: 1 }];

describe("addItem", () => {
  it("adds to an empty cart and to a cart of the same shop", () => {
    expect(addItem([], lotion, 2, undefined)).toEqual({ ok: true, cart: [{ productId: "lotion", qty: 2 }] });
    expect(addItem(cart, lotion, 5, "glow")).toEqual({ ok: true, cart: [...cart, { productId: "lotion", qty: 5 }] });
  });

  it("refuses a product that is already in the cart", () => {
    expect(addItem([{ productId: "lotion", qty: 1 }], lotion, 2, "glow")).toEqual({ ok: false, reason: "already_in_cart" });
  });

  it("refuses another shop's product, and when the cart's shop is unknown", () => {
    expect(addItem(cart, lotion, 1, "forge")).toEqual({ ok: false, reason: "other_shop" });
    expect(addItem(cart, lotion, 1, undefined)).toEqual({ ok: false, reason: "other_shop" });
  });

  it("refuses more than the stock", () => {
    expect(addItem([], lotion, 6, undefined)).toEqual({ ok: false, reason: "out_of_stock" });
  });

  it.each([0, -1, 1.5, NaN, Infinity])("refuses a quantity of %s", (qty) => {
    expect(addItem([], lotion, qty, undefined)).toEqual({ ok: false, reason: "invalid_qty" });
    expect(setQty(cart, "soap", qty)).toEqual({ ok: false, reason: "invalid_qty" });
  });
});

it("replaceCart keeps only the new product, under the same rules", () => {
  expect(replaceCart(lotion, 1)).toEqual({ ok: true, cart: [{ productId: "lotion", qty: 1 }] });
  expect(replaceCart(lotion, 9)).toEqual({ ok: false, reason: "out_of_stock" });
});

it("setQty sets the amount, up to the stock when that is given", () => {
  expect(setQty(cart, "soap", 3, 3)).toEqual({ ok: true, cart: [{ productId: "soap", qty: 3 }] });
  expect(setQty(cart, "soap", 4, 3)).toEqual({ ok: false, reason: "out_of_stock" });
  expect(setQty(cart, "soap", 99).ok).toBe(true);
  expect(setQty(cart, "lotion", 1)).toEqual({ ok: false, reason: "not_in_cart" });
});

it("removeItem removes, or says the item was not there", () => {
  expect(removeItem(cart, "soap")).toEqual({ ok: true, cart: [] });
  expect(removeItem(cart, "lotion")).toEqual({ ok: false, reason: "not_in_cart" });
});
