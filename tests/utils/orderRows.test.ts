import { describe, expect, it } from "vitest";
import type { TOrder } from "../../src/types/models";
import type { TProduct } from "../../src/types/productType";
import { toOrderRow } from "../../src/utils/orderRows";

const order: TOrder = {
  id: "o1",
  userId: "u1",
  productId: "p1",
  qty: 2,
  status: "Delivered",
  createdAt: "2026-12-01T10:00:00.000Z",
  product: { id: "p1", name: "Laptop Pro", code: "LP-1", price: 1200 } as TProduct,
};

describe("toOrderRow", () => {
  it("flattens an order and its product into a table row", () => {
    expect(toOrderRow(order)).toEqual({
      id: "o1",
      name: "Laptop Pro",
      code: "LP-1",
      price: 1200,
      qty: 2,
      status: "Delivered",
      date: "2026-12-01T10:00:00.000Z",
      productId: "p1",
    });
  });

  it("shows the price paid, not today's price, when the order recorded it", () => {
    expect(toOrderRow({ ...order, price: 999 }).price).toBe(999);
  });

  it("does not crash when the product is missing", () => {
    expect(toOrderRow({ ...order, product: undefined })).toMatchObject({ name: "", price: 0, code: undefined });
  });
});
