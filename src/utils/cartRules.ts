// The rules of the cart, in one place for the product page, the cart page and Eco AI.
// Each function returns the next cart, or the reason there is none. Nothing is stored here:
// see hooks/useCart.ts.
export type TCartItem = {
  productId: string;
  qty: number;
};

/** What the rules need to know about a product. */
export type TCartProduct = { id: string; shopId: string; stock: number };

export type TCartReason = "invalid_qty" | "already_in_cart" | "other_shop" | "out_of_stock" | "not_in_cart";

export type TCartChange = { ok: true; cart: TCartItem[] } | { ok: false; reason: TCartReason };

const refuse = (reason: TCartReason): TCartChange => ({ ok: false, reason });
const isValidQty = (qty: number) => Number.isInteger(qty) && qty >= 1;

/** A cart holds one shop's products. `cartShopId` is the shop of the products already in it. */
export const addItem = (
  cart: TCartItem[],
  product: TCartProduct,
  qty: number,
  cartShopId: string | undefined,
): TCartChange => {
  if (!isValidQty(qty)) return refuse("invalid_qty");
  if (cart.some((item) => item.productId === product.id)) return refuse("already_in_cart");
  if (qty > product.stock) return refuse("out_of_stock");
  if (cart.length > 0 && cartShopId !== product.shopId) return refuse("other_shop");
  return { ok: true, cart: [...cart, { productId: product.id, qty }] };
};

/** Empties the cart in favour of one product, once the shopper has agreed to that. */
export const replaceCart = (product: TCartProduct, qty: number): TCartChange => addItem([], product, qty, undefined);

/**
 * Without `stock` the quantity has no upper bound: the cart page lets it pass the stock,
 * says so and blocks checkout.
 */
export const setQty = (cart: TCartItem[], productId: string, qty: number, stock = Infinity): TCartChange => {
  if (!cart.some((item) => item.productId === productId)) return refuse("not_in_cart");
  if (!isValidQty(qty)) return refuse("invalid_qty");
  if (qty > stock) return refuse("out_of_stock");
  return { ok: true, cart: cart.map((item) => (item.productId === productId ? { ...item, qty } : item)) };
};

export const removeItem = (cart: TCartItem[], productId: string): TCartChange =>
  cart.some((item) => item.productId === productId)
    ? { ok: true, cart: cart.filter((item) => item.productId !== productId) }
    : refuse("not_in_cart");
