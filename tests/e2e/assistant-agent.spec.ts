import type { Page } from "@playwright/test";
import type { UIMessageChunk } from "ai";
import { expect, makeProduct, MockApi, ok, test } from "./fixtures";

const lotion = makeProduct({ id: "lotion-1", name: "Body Lotion", price: 10, stock: 5 });

const step = (...chunks: UIMessageChunk[]): UIMessageChunk[] => [{ type: "start-step" }, ...chunks, { type: "finish-step" }];
const say = (delta: string): UIMessageChunk[] => [
  { type: "text-start", id: "t" },
  { type: "text-delta", id: "t", delta },
  { type: "text-end", id: "t" },
];
const call = (toolCallId: string, toolName: string, input: object, output?: object): UIMessageChunk[] => [
  { type: "tool-input-available", toolCallId, toolName, input },
  ...(output ? [{ type: "tool-output-available" as const, toolCallId, output }] : []),
];

const card = {
  id: lotion.id,
  name: lotion.name,
  price: lotion.price,
  stock: lotion.stock,
  image: lotion.images[0],
  category: "Skincare",
  shopId: lotion.shopId,
  rating: 4.5,
  reviewCount: 2,
};

/** A shop whose prices the test can change, and an agent that answers with the given replies in turn. */
const mockShop = (api: MockApi, replies: UIMessageChunk[][]) => {
  const shop = { price: lotion.price };
  const now = () => ({ ...lotion, price: shop.price });
  let turn = 0;
  api.on("GET", "/category", ok([{ id: "cat-1", name: "Skincare" }]));
  api.on("GET", `/product/${lotion.id}`, () => ({ body: ok(now()) }));
  api.on("POST", "/product/cart", () => ({ body: ok([now()]) }));
  api.on("POST", "/order/quote", (req) => {
    const { items, couponCode } = req.postDataJSON() as { items: { productId: string; qty: number }[]; couponCode?: string };
    const subtotal = items.reduce((sum, { qty }) => sum + qty * shop.price, 0);
    const vat = subtotal * 0.15;
    const discount = couponCode ? 1 : 0;
    const priced = items.map((item) => ({ ...item, name: lotion.name, price: shop.price }));
    return { body: ok({ items: priced, subtotal, vat, discount, total: subtotal + vat - discount, couponCode: couponCode ?? null }) };
  });
  api.on("POST", "/assistant/chat", () => {
    const reply = replies[turn];
    turn += 1;
    return { stream: [{ type: "start" }, ...(reply ?? step(...say("Anything else?"))), { type: "finish" }] };
  });
  return shop;
};

/** Just enough of Stripe.js for the form to load and its card to be declined. Nothing leaves the browser. */
const stubStripe = (page: Page) =>
  page.route("https://js.stripe.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.Stripe = () => {
        const card = { mount() {}, on() {}, off() {}, once() {}, update() {}, destroy() {}, unmount() {} };
        return {
          elements: () => ({ create: () => card, getElement: () => card, update() {} }),
          createToken: async () => ({}),
          createPaymentMethod: async () => ({}),
          confirmCardPayment: async () => ({ error: { message: "Test card declined" } }),
          registerAppInfo() {},
          _registerWrapper() {},
        };
      };`,
    }),
  );

const openChat = async (page: Page) => {
  await page.getByRole("button", { name: "Ask Eco AI" }).click();
  const chat = page.getByRole("dialog", { name: "Eco AI" });
  const ask = async (text: string) => {
    await chat.getByRole("textbox").fill(text);
    await chat.getByRole("button", { name: "Send" }).click();
  };
  return { chat, ask };
};

const found = [...step(...call("s1", "searchProducts", { searchTerm: "lotion" }, { products: [card], total: 1, filters: { searchTerm: "lotion" } })), ...step(...say("This one fits."))];

// `api` first: its catch-all route blocks Stripe, and the latest route wins
test.beforeEach(async ({ page, api }) => {
  void api;
  await page.addInitScript(() => sessionStorage.setItem("ecohub-intro-seen", "1"));
  await stubStripe(page);
});

test("from a question to a placed order, paying only on the checkout page", async ({ page, api, loginAs }) => {
  const shop = mockShop(api, [
    found,
    step(...call("c1", "addToCart", { productId: lotion.id, quantity: 2 })),
    step(...say("Two are in your cart.")),
    step(...call("p1", "prepareCheckout", { couponCode: "ECO1" })),
    step(...say("Here is your total.")),
  ]);
  const checkouts = () => api.requests.filter((r) => r.path === "/order/checkout");
  api.on("POST", "/order/checkout", ok({ clientSecret: "secret", paymentIntentId: "pi_1" }));
  await loginAs("Customer");
  await page.goto("/products");

  const { chat, ask } = await openChat(page);
  await ask("a lotion under $20");
  await expect(chat.getByRole("link", { name: "Body Lotion" })).toBeVisible();

  await ask("add two");
  await expect(chat.getByRole("log").getByText("Two are in your cart.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Cart, 1 item" })).toBeVisible();

  await ask("check out with ECO1");
  const summary = chat.getByRole("group", { name: "Checkout summary" });
  await expect(summary).toContainText("Total$22.00");

  // the price changes between the chat's summary and the checkout page
  shop.price = 11;
  await summary.getByRole("link", { name: "Go to checkout" }).click();
  await expect(page).toHaveURL("/checkout");
  await expect(chat).toHaveCount(0);
  const totals = page.locator(".order-summary");
  await expect(totals).toContainText("Total$24.30");
  await expect(page.getByPlaceholder("Coupon code")).toHaveValue("ECO1");

  await page.getByLabel("Full Name").fill("Test Shopper");
  await page.getByLabel("Email").fill("shopper@e2e.test");
  await page.getByLabel(/Phone/).fill("01700000000");
  await page.getByLabel("City").fill("Dhaka");
  await page.getByLabel("Delivery Address").fill("1 Test Road");
  expect(checkouts()).toHaveLength(0);

  await page.getByRole("button", { name: "Place Order" }).click();
  await api.waitFor("POST", "/order/checkout");
  expect(checkouts()).toHaveLength(1);
  expect(checkouts()[0].body).toMatchObject({ items: [{ productId: lotion.id, qty: 2 }], couponCode: "ECO1" });
});

test("Place Order waits for a fresh price", async ({ page, api, loginAs }) => {
  const shop = mockShop(api, [step(...call("p1", "prepareCheckout", {})), step(...say("Here is your total."))]);
  await loginAs("Customer");
  await page.addInitScript((id) => localStorage.setItem("cartItems", JSON.stringify([{ productId: id, qty: 1 }])), lotion.id);
  await page.goto("/cart");
  const { chat, ask } = await openChat(page);
  await ask("check out");
  await expect(chat.getByRole("group", { name: "Checkout summary" })).toContainText("Total$11.50");

  shop.price = 20;
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  api.on("POST", "/order/quote", async () => {
    await held;
    return { body: ok({ items: [], subtotal: 20, vat: 3, discount: 0, total: 23, couponCode: null }) };
  });
  await chat.getByRole("link", { name: "Go to checkout" }).click();
  const placeOrder = page.getByRole("button", { name: "Place Order" });
  await expect(placeOrder).toBeDisabled();
  release();
  await expect(page.locator(".order-summary")).toContainText("Total$23.00");
  await expect(placeOrder).toBeEnabled();
});

test("logging out clears the conversation", async ({ page, api, loginAs }) => {
  mockShop(api, [found]);
  await loginAs("Customer");
  await page.goto("/");
  const { chat, ask } = await openChat(page);
  await ask("a lotion");
  await expect(chat.getByRole("log").getByText("This one fits.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page.getByText("Logged out successfully")).toBeVisible();
  await page.goto("/");
  await openChat(page);
  await expect(chat.getByText("How can I help you today?")).toBeVisible();
  await expect(chat.getByRole("log").getByText("This one fits.")).toHaveCount(0);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test("cards fit the screen, and following a link closes the chat", async ({ page, api }) => {
    const compared = ["a", "b", "c", "d"].map((id) => ({ ...card, id, name: `Body Lotion with a long name ${id}`, shopName: "Gadget Shop" }));
    mockShop(api, [
      [
        ...step(
          ...call("c", "compareProducts", {}, { products: compared }),
          ...call("s", "searchProducts", {}, { products: [card], total: 9, filters: {} }),
          ...call("d", "getProductDetails", {}, { product: { ...card, shopName: "Gadget Shop", description: "Light." } }),
        ),
        ...step(...say("Here they are.")),
      ],
    ]);
    await page.goto("/products");
    const { chat, ask } = await openChat(page);
    await ask("compare lotions");
    await expect(chat.getByRole("log").getByText("Here they are.")).toBeVisible();

    const log = chat.getByRole("log");
    expect(await log.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    const table = chat.getByRole("region", { name: "Product comparison" });
    expect(await table.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
    await table.focus();
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => table.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);

    await chat.getByRole("list", { name: "Products" }).getByRole("link", { name: "Body Lotion" }).click();
    await expect(page).toHaveURL(`/products/${lotion.id}`);
    await expect(chat).toHaveCount(0);
  });
});
