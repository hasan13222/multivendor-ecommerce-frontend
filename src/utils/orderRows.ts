import type { TOrder, TOrderRow } from "../types/models";

/** Flattens an order (with its product included) into a row for the order tables. */
export const toOrderRow = (order: TOrder): TOrderRow => ({
  id: order.id,
  name: order.product?.name ?? "",
  status: order.status,
  // Prefer the price paid; older orders didn't record it, so fall back to today's price.
  price: order.price ?? order.product?.price ?? 0,
  qty: order.qty,
  code: order.product?.code,
  date: order.createdAt,
  productId: order.productId,
});
