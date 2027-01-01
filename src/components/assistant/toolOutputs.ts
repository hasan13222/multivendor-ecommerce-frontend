// What Eco AI's tools return. The backend declares the same shapes (modules/assistant/tools/
// outputs.ts) and both repos test theirs against the same fixture, so change them together.
// The checks also run before a result is drawn: the two sides are deployed separately.

type TCheck<T> = (value: unknown, strict?: boolean) => value is T;
type TInfer<C> = C extends (value: unknown, strict?: boolean) => value is infer T ? T : never;
type TShape = Record<string, TCheck<unknown>>;
type TOptionalKeys<S> = { [K in keyof S]: undefined extends TInfer<S[K]> ? K : never }[keyof S];
type TObject<S> = { [K in Exclude<keyof S, TOptionalKeys<S>>]: TInfer<S[K]> } & {
  [K in TOptionalKeys<S>]?: TInfer<S[K]>;
};

const text: TCheck<string> = (value): value is string => typeof value === "string";
const number: TCheck<number> = (value): value is number => typeof value === "number" && Number.isFinite(value);
const nullable =
  <T>(check: TCheck<T>): TCheck<T | null> =>
  (value, strict): value is T | null =>
    value === null || check(value, strict);
const optional =
  <T>(check: TCheck<T>): TCheck<T | undefined> =>
  (value, strict): value is T | undefined =>
    value === undefined || check(value, strict);
const oneOf =
  <const T extends string>(...options: T[]): TCheck<T> =>
  (value): value is T =>
    (options as unknown[]).includes(value);
const list =
  <T>(check: TCheck<T>): TCheck<T[]> =>
  (value, strict): value is T[] =>
    Array.isArray(value) && value.every((item) => check(item, strict));
// Extra fields are fine in the browser (a newer server may send them), but not in tests.
const object =
  <S extends TShape>(shape: S): TCheck<TObject<S>> =>
  (value, strict): value is TObject<S> =>
    typeof value === "object" &&
    value !== null &&
    Object.entries(shape).every(([key, check]) => check((value as Record<string, unknown>)[key], strict)) &&
    (!strict || Object.keys(value).every((key) => key in shape));
const either =
  <A, B>(a: TCheck<A>, b: TCheck<B>): TCheck<A | B> =>
  (value, strict): value is A | B =>
    a(value, strict) || b(value, strict);
const failure = <const T extends string>(...codes: T[]) => object({ error: oneOf(...codes), message: text });

const productShape = {
  id: text,
  name: text,
  price: number,
  stock: number,
  image: nullable(text),
  category: text,
  shopId: text,
  rating: nullable(number),
  reviewCount: number,
};
const product = object(productShape);
const comparedProduct = object({ ...productShape, shopName: text });
const productDetails = object({ ...productShape, shopName: text, description: text });
const shop = object({
  id: text,
  name: text,
  logo: nullable(text),
  description: text,
  productCount: number,
  followerCount: number,
});
const filters = object({
  searchTerm: optional(text),
  category: optional(text),
  minPrice: optional(number),
  maxPrice: optional(number),
  sort: optional(oneOf("popular", "price_asc", "price_desc")),
});
const cartChange = <const T extends string>(...statuses: T[]) =>
  object({ status: oneOf(...statuses), productId: text, name: optional(text), quantity: number });
const cartFailure = object({
  error: oneOf(
    "already_in_cart",
    "other_shop",
    "out_of_stock",
    "invalid_qty",
    "not_in_cart",
    "not_found",
    "failed",
  ),
  message: text,
  available: optional(number),
  quantity: optional(number),
});

const outputs = {
  searchProducts: either(
    object({ products: list(product), total: number, filters }),
    failure("unknown_category"),
  ),
  getProductDetails: either(object({ product: productDetails }), failure("not_found")),
  compareProducts: either(
    object({ products: list(comparedProduct) }),
    failure("too_many_products", "too_few_products", "not_found"),
  ),
  getCategories: object({ categories: list(text) }),
  searchShops: object({ shops: list(shop), total: number }),
  getShopDetails: either(object({ shop }), failure("not_found")),
  getCart: either(
    object({
      items: list(object({ productId: text, name: text, price: number, stock: number, quantity: number })),
    }),
    failure("failed"),
  ),
  addToCart: either(cartChange("added", "replaced", "declined"), cartFailure),
  updateCartQuantity: either(cartChange("updated"), cartFailure),
  removeFromCart: either(cartChange("removed"), cartFailure),
  prepareCheckout: either(
    object({
      status: oneOf("ready"),
      items: list(object({ productId: text, name: text, quantity: number, price: number })),
      subtotal: number,
      vat: number,
      discount: number,
      total: number,
      couponCode: nullable(text),
    }),
    failure("login_required", "empty_cart", "out_of_stock", "unavailable", "invalid_coupon", "failed"),
  ),
  openPage: either(
    object({
      status: oneOf("opened"),
      page: oneOf("product", "shop", "products", "shops", "cart", "checkout"),
    }),
    failure("invalid_page", "invalid_id"),
  ),
};

export type TToolName = keyof typeof outputs;
export type TToolOutput<T extends TToolName> = TInfer<(typeof outputs)[T]>;
export type TProductCard = TInfer<typeof product>;
export type TComparedProduct = TInfer<typeof comparedProduct>;
export type TProductDetails = TInfer<typeof productDetails>;
export type TShopCard = TInfer<typeof shop>;
export type TProductFilters = TInfer<typeof filters>;

export const isToolName = (name: string): name is TToolName => Object.prototype.hasOwnProperty.call(outputs, name);

/** `strict` also rejects fields that are not declared here. */
export const isToolOutput = <T extends TToolName>(name: T, value: unknown, strict = false): value is TToolOutput<T> =>
  outputs[name](value, strict);

const BROWSER_TOOLS = [
  "getCart",
  "addToCart",
  "updateCartQuantity",
  "removeFromCart",
  "prepareCheckout",
  "openPage",
] as const;
export type TBrowserTool = (typeof BROWSER_TOOLS)[number];

export const isBrowserTool = (name: string): name is TBrowserTool =>
  (BROWSER_TOOLS as readonly string[]).includes(name);
