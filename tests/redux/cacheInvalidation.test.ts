import { http, HttpResponse } from "msw";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { baseApi } from "../../src/redux/api/baseApi";
import "../../src/redux/features/cart/cartApi";
import "../../src/redux/features/category/categoryApi";
import "../../src/redux/features/coupon/couponApi";
import "../../src/redux/features/order/orderApi";
import "../../src/redux/features/product/productApi";
import "../../src/redux/features/review/reviewApi";
import "../../src/redux/features/shop/shopApi";
import "../../src/redux/features/transaction/transactionApi";
import { API_URL, api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { makeStore, type TTestStore } from "../utils/renderWithProviders";

type TThunk = Parameters<TTestStore["dispatch"]>[0];
type TEndpoint = { initiate: (arg: unknown) => TThunk };

// injectEndpoints adds to baseApi at runtime, but its static type has no endpoints.
const endpoints = baseApi.endpoints as unknown as Record<string, TEndpoint>;

/** Every cached query, its argument, and the request it makes. */
const queries: Record<string, { arg?: unknown; request: string }> = {
  getProducts: { arg: {}, request: "GET /product" },
  getShopProducts: { arg: { shopId: "s1" }, request: "GET /product/shop/s1" },
  getSingleProduct: { arg: "p1", request: "GET /product/p1" },
  getCartProducts: { arg: ["p1"], request: "POST /product/cart" },
  getProductReview: { arg: "p1", request: "GET /review/p1" },
  getCategories: { request: "GET /category" },
  getAllCoupon: { request: "GET /coupon/all" },
  getMyOrder: { request: "GET /order/my-order" },
  getMyShopOrder: { request: "GET /order/my-shop-order" },
  getSingleShop: { arg: "s1", request: "GET /shop/s1" },
  getMyShop: { request: "GET /shop/shop/mine" },
  getAllShop: { request: "GET /shop" },
  checkShopFollow: { arg: "s1", request: "GET /shop/check-follow/s1" },
  getAllTransaction: { request: "GET /transaction" },
  getMyTransaction: { request: "GET /transaction/my-transaction" },
  getMyShopTransaction: { arg: "s1", request: "GET /transaction/my-shop-transaction/s1" },
};

const shops = ["getSingleShop", "getMyShop", "getAllShop"];
const productLists = ["getProducts", "getShopProducts"];
const transactions = ["getAllTransaction", "getMyTransaction", "getMyShopTransaction"];

const cases: { mutation: string; arg: unknown; refetches: string[] }[] = [
  { mutation: "createCoupon", arg: { name: "A", code: "A", discount: 5 }, refetches: ["getAllCoupon"] },
  { mutation: "updateCoupon", arg: { id: "x1", payload: { discount: 5 } }, refetches: ["getAllCoupon"] },
  { mutation: "deleteCoupon", arg: "x1", refetches: ["getAllCoupon"] },
  {
    mutation: "addReview",
    arg: { productId: "p1", orderId: "o1", rating: 5 },
    refetches: ["getProductReview", "getSingleProduct", ...productLists],
  },
  {
    mutation: "addReview",
    arg: { productId: "another", orderId: "o1", rating: 5 },
    refetches: productLists,
  },
  { mutation: "addProduct", arg: { name: "A" }, refetches: [...productLists, ...shops] },
  {
    mutation: "updateProduct",
    arg: { productId: "p1", data: { price: 5 } },
    refetches: [...productLists, "getSingleProduct", "getCartProducts", "getMyOrder", "getMyShopOrder"],
  },
  {
    mutation: "deleteProduct",
    arg: "p1",
    refetches: [...productLists, "getSingleProduct", "getCartProducts", ...shops],
  },
  {
    mutation: "updateCategory",
    arg: { id: "c1", payload: { name: "Books" } },
    refetches: ["getCategories", ...productLists, "getSingleProduct"],
  },
  {
    mutation: "confirmPayment",
    arg: { paymentIntentId: "pi_1" },
    refetches: [
      "getMyOrder",
      "getMyShopOrder",
      ...transactions,
      ...productLists,
      "getSingleProduct",
      "getCartProducts",
    ],
  },
  { mutation: "followShop", arg: "s1", refetches: [...shops, "checkShopFollow", "getProducts"] },
  { mutation: "unfollowShop", arg: "s1", refetches: [...shops, "checkShopFollow", "getProducts"] },
  { mutation: "createShop", arg: { name: "A" }, refetches: ["getMyShop", "getAllShop"] },
  {
    mutation: "updateShop",
    arg: { shopId: "s1", payload: { name: "A" } },
    refetches: [...shops, "getSingleProduct"],
  },
  {
    mutation: "changeShopStatus",
    arg: { shopId: "s1", status: "Black" },
    refetches: [...shops, ...productLists, "getSingleProduct", "getCartProducts"],
  },
];

describe("cache invalidation", () => {
  let requests: string[] = [];

  beforeEach(() => {
    requests = [];
    server.use(
      http.all(api("/*"), ({ request }) => {
        const path = new URL(request.url).pathname.replace(new URL(API_URL).pathname, "");
        requests.push(`${request.method} ${path}`);
        return HttpResponse.json({ success: true, data: [] });
      }),
    );
  });

  it.each(cases)("$mutation($arg) refetches exactly the queries it changes", async ({ mutation, arg, refetches }) => {
    const store = makeStore();
    // Unsubscribed queries would only be dropped from the cache, so keep them all subscribed.
    await Promise.all(Object.entries(queries).map(([name, q]) => store.dispatch(endpoints[name].initiate(q.arg))));
    expect(requests).toHaveLength(Object.keys(queries).length);
    requests = [];

    await store.dispatch(endpoints[mutation].initiate(arg));

    const expected = refetches.map((name) => queries[name].request).sort();
    // The first request is the mutation itself.
    await vi.waitFor(() => expect(requests.slice(1).sort()).toEqual(expected));
  });
});
