import { act, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { removeItem } from "../../../src/utils/cartRules";
import { setCart } from "../../../src/redux/features/cart/cartSlice";
import Cart from "../../../src/pages/cart/Cart";
import { call, mockAgent, openStream, say, step, type TChatRequest } from "../../mocks/agent";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { makeToken } from "../../utils/makeToken";
import { HAMMER, LOTION, mockShop, openChat, SOAP } from "./helpers";

afterEach(() => sessionStorage.clear());

const log = () => within(screen.getByRole("log"));
/** What the browser told the model about a tool call. */
const outputOf = (request: TChatRequest, toolCallId = "t1") =>
  request.messages.flatMap(({ parts }) => parts).find((part) => part.toolCallId === toolCallId)?.output;
const use = (tool: string, input: object, id = "t1") => step(...call(tool, input, undefined, id));
const ok = () => step(...say("Done."));

describe("cart tools", () => {
  it("report the cart with live prices and stock", async () => {
    mockShop();
    const requests = mockAgent(use("getCart", {}), ok());
    const { ask } = await openChat({ cart: [{ productId: LOTION, qty: 2 }] });
    await ask("my cart");
    await log().findByText("Done.");
    expect(outputOf(requests[1])).toEqual({
      items: [{ productId: LOTION, name: "Body Lotion", price: 12, stock: 5, quantity: 2 }],
    });
  });

  it("add, change and remove", async () => {
    mockShop();
    const requests = mockAgent(
      use("addToCart", { productId: LOTION }, "a"), ok(),
      use("updateCartQuantity", { productId: LOTION, quantity: 4 }, "b"), ok(),
      use("removeFromCart", { productId: LOTION }, "c"), ok(),
    );
    const { ask, cart } = await openChat();
    await ask("add");
    await log().findByText("Added 1 × Body Lotion.");
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(cart()).toEqual([[LOTION, 1]]);
    await screen.findByRole("button", { name: "Send" });
    await ask("four");
    await log().findByText("Updated: 4 × Body Lotion.");
    await waitFor(() => expect(requests).toHaveLength(4));
    expect(cart()).toEqual([[LOTION, 4]]);
    await screen.findByRole("button", { name: "Send" });
    await ask("remove");
    await waitFor(() => expect(requests).toHaveLength(6));
    expect(cart()).toEqual([]);
    expect(outputOf(requests[1], "a")).toEqual({ status: "added", productId: LOTION, name: "Body Lotion", quantity: 1 });
    expect(outputOf(requests[5], "c")).toEqual({ status: "removed", productId: LOTION, quantity: 0 });
  });

  it.each([
    ["addToCart", { productId: LOTION, quantity: 1 }, { error: "already_in_cart", quantity: 2 }],
    ["addToCart", { productId: SOAP, quantity: 10 }, { error: "out_of_stock", available: 9 }],
    ["addToCart", { productId: SOAP, quantity: 0 }, { error: "invalid_qty" }],
    ["addToCart", { productId: SOAP, quantity: 1.5 }, { error: "invalid_qty" }],
    ["addToCart", { productId: SOAP, quantity: "2" }, { error: "invalid_qty" }],
    ["addToCart", { productId: "gone" }, { error: "not_found" }],
    ["addToCart", { productId: "../cart" }, { error: "not_found" }],
    ["updateCartQuantity", { productId: LOTION, quantity: 6 }, { error: "out_of_stock", available: 5 }],
    ["updateCartQuantity", { productId: SOAP, quantity: 1 }, { error: "not_in_cart" }],
    ["removeFromCart", { productId: SOAP }, { error: "not_in_cart" }],
  ])("%s %o is refused and changes nothing", async (tool, input, expected) => {
    mockShop();
    const requests = mockAgent(use(tool, input), ok());
    const { ask, cart } = await openChat({ cart: [{ productId: LOTION, qty: 2 }] });
    await ask("do it");
    await log().findByText("Done.");
    expect(outputOf(requests[1])).toMatchObject(expected);
    expect(cart()).toEqual([[LOTION, 2]]);
  });

  it("say so when the shop can't be reached", async () => {
    server.use(http.get(api("/product/:id"), () => new HttpResponse(null, { status: 500 })));
    const requests = mockAgent(use("addToCart", { productId: LOTION }), ok());
    const { ask, cart } = await openChat();
    await ask("add");
    await log().findByText("Done.");
    expect(outputOf(requests[1])).toMatchObject({ error: "failed" });
    expect(cart()).toEqual([]);
  });

  it("run once, when a call is replayed and when the reply after it is tried again", async () => {
    mockShop();
    const broken = openStream();
    const add = call("addToCart", { productId: LOTION, quantity: 2 }, undefined, "t1");
    const requests = mockAgent(step(...add, ...add), () => broken.response, ok());
    const { ask, user, cart } = await openChat();
    await ask("add two");
    await waitFor(() => expect(requests).toHaveLength(2));
    broken.send({ type: "start" }, { type: "start-step" }, { type: "text-start", id: "x" });
    broken.send({ type: "text-delta", id: "x", delta: "I have add" });
    await log().findByText("I have add");
    broken.fail();
    // a second run would have reported already_in_cart
    await user.click(await screen.findByRole("button", { name: "Try again" }));
    await log().findByText("Done.");
    expect(cart()).toEqual([[LOTION, 2]]);
    expect(outputOf(requests[2])).toMatchObject({ status: "added", quantity: 2 });
    expect(JSON.stringify(requests[2])).not.toContain("I have add");
  });
});

describe("another shop's product", () => {
  const start = async (...more: Parameters<typeof mockAgent>) => {
    const catalog = mockShop();
    const requests = mockAgent(use("addToCart", { productId: HAMMER, quantity: 2 }), ...more);
    const chat = await openChat({ cart: [{ productId: LOTION, qty: 1 }] });
    await chat.ask("add the hammer");
    await screen.findByRole("group", { name: "Replace your cart?" });
    expect(chat.cart()).toEqual([[LOTION, 1]]);
    expect(requests).toHaveLength(1);
    return { ...chat, requests, catalog };
  };

  it("replaces the cart only when the shopper says so", async () => {
    const { user, cart, requests } = await start(ok());
    await user.click(screen.getByRole("button", { name: "Replace cart" }));
    await log().findByText("Done.");
    expect(cart()).toEqual([[HAMMER, 2]]);
    expect(outputOf(requests[1])).toEqual({ status: "replaced", productId: HAMMER, name: "Claw Hammer", quantity: 2 });
    expect(screen.queryByRole("button", { name: "Replace cart" })).not.toBeInTheDocument();
  });

  it("keeps the cart on 'Keep my cart'", async () => {
    const { user, cart, requests } = await start(ok());
    await user.click(screen.getByRole("button", { name: "Keep my cart" }));
    await log().findByText("Done.");
    expect(cart()).toEqual([[LOTION, 1]]);
    expect(outputOf(requests[1])).toMatchObject({ status: "declined" });
  });

  it("takes a new message as a no", async () => {
    const { ask, cart, requests } = await start(ok());
    await ask("yes replace it");
    await log().findByText("Done.");
    expect(cart()).toEqual([[LOTION, 1]]);
    expect(requests).toHaveLength(2);
    expect(outputOf(requests[1])).toMatchObject({ status: "declined", productId: HAMMER });
    expect(requests[1].messages.map(({ role }) => role)).toEqual(["user", "assistant", "user"]);
    expect(screen.queryByRole("button", { name: "Replace cart" })).not.toBeInTheDocument();
  });

  it("checks the rules again when the button is pressed", async () => {
    const { user, cart, requests, catalog } = await start(ok());
    catalog[HAMMER].stock = 1;
    await user.click(screen.getByRole("button", { name: "Replace cart" }));
    await log().findByText("Done.");
    expect(cart()).toEqual([[LOTION, 1]]);
    expect(outputOf(requests[1])).toMatchObject({ error: "out_of_stock", available: 1 });
  });

  it("just adds when the cart was emptied meanwhile", async () => {
    const { user, store, cart, requests } = await start(ok());
    const emptied = removeItem(store.getState().cart.cartItems, LOTION);
    act(() => {
      localStorage.setItem("cartItems", "[]");
      store.dispatch(setCart(emptied.ok ? emptied.cart : []));
    });
    await user.click(screen.getByRole("button", { name: "Replace cart" }));
    await log().findByText("Done.");
    expect(cart()).toEqual([[HAMMER, 2]]);
    expect(outputOf(requests[1])).toMatchObject({ status: "added" });
  });
});

it("the cart card and the cart page follow each other", async () => {
  mockShop();
  mockAgent(use("getCart", {}), ok());
  const { ask, user, cart } = await openChat({
    route: "/cart",
    cart: [{ productId: LOTION, qty: 2 }, { productId: SOAP, qty: 1 }],
    extra: <div data-testid="page"><Cart /></div>,
  });
  await ask("my cart");
  const list = within(await screen.findByRole("list", { name: "Your cart" }));
  const page = within(screen.getByTestId("page"));
  expect(list.getByLabelText("Quantity 2")).toBeInTheDocument();

  await user.click(list.getByRole("button", { name: "Increase quantity of Body Lotion" }));
  expect(cart()).toEqual([[LOTION, 3], [SOAP, 1]]);
  await user.click(page.getByRole("button", { name: /decrease.*body lotion/i }));
  expect(await list.findByLabelText("Quantity 2")).toBeInTheDocument();
  await user.click(list.getByRole("button", { name: "Remove Olive Soap from cart" }));
  await waitFor(() => expect(page.queryByText("Olive Soap")).not.toBeInTheDocument());
  expect(cart()).toEqual([[LOTION, 2]]);
});

describe("prepareCheckout", () => {
  const quote = {
    shopId: "glow",
    items: [{ productId: LOTION, name: "Body Lotion", qty: 2, price: 12.5 }],
    subtotal: 25,
    vat: 3.75,
    discount: 2.5,
    total: 26.25,
    couponCode: "ECO10",
  };
  const answer = (status: number, body: object) => {
    const bodies: unknown[] = [];
    server.use(
      http.post(api("/order/quote"), async ({ request }) => {
        bodies.push(await request.json());
        return HttpResponse.json(body, { status });
      }),
    );
    return bodies;
  };
  const cart = [{ productId: LOTION, qty: 2 }];
  const logIn = () => localStorage.setItem("token", makeToken({ role: "Customer" }));

  it("shows the server's amounts and hands the coupon to the checkout page", async () => {
    mockShop();
    logIn();
    const bodies = answer(200, { success: true, data: quote });
    const requests = mockAgent(use("prepareCheckout", { couponCode: " ECO10 ", items: [{ productId: HAMMER, qty: 9 }] }), ok());
    const { ask, user, path } = await openChat({ cart });
    await ask("check out with ECO10");
    const summary = await screen.findByRole("group", { name: "Checkout summary" });
    for (const text of ["2 × Body Lotion", "$25.00", "$3.75", "-$2.50", "$26.25", "Discount (ECO10)"]) {
      expect(summary).toHaveTextContent(text);
    }
    expect(bodies).toEqual([{ items: cart, couponCode: "ECO10" }]);
    await log().findByText("Done.");
    expect(outputOf(requests[1])).toMatchObject({ status: "ready", total: 26.25, couponCode: "ECO10" });
    await user.click(within(summary).getByRole("link", { name: "Go to checkout" }));
    expect(path()).toBe("/checkout");
    expect(screen.getByTestId("state")).toHaveTextContent('{"couponCode":"ECO10"}');
  });

  it("asks a visitor to log in, without asking for a price", async () => {
    mockShop();
    const bodies = answer(200, { success: true, data: quote });
    const requests = mockAgent(use("prepareCheckout", {}), ok());
    const { ask } = await openChat({ cart });
    await ask("check out");
    expect(await screen.findByRole("link", { name: "Log in to check out" })).toHaveAttribute("href", "/checkout");
    await log().findByText("Done.");
    expect(outputOf(requests[1])).toMatchObject({ error: "login_required" });
    expect(bodies).toEqual([]);
  });

  it("says when the cart is empty", async () => {
    logIn();
    const requests = mockAgent(use("prepareCheckout", {}), ok());
    const { ask } = await openChat();
    await ask("check out");
    expect(await screen.findByText("The cart is empty.")).toBeInTheDocument();
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(outputOf(requests[1])).toMatchObject({ error: "empty_cart" });
  });

  it.each([
    [409, "Body Lotion is out of stock", undefined, "out_of_stock"],
    [404, "A product is no longer available", undefined, "unavailable"],
    [400, "Coupon code is not valid", "NOPE", "invalid_coupon"],
    [400, "Order total is below the minimum charge", "ECO10", "failed"],
    [500, "Something went wrong", undefined, "failed"],
  ])("passes on a %i: %s", async (status, message, couponCode, error) => {
    mockShop();
    logIn();
    answer(status, { success: false, message });
    const requests = mockAgent(use("prepareCheckout", { couponCode }), ok());
    const { ask } = await openChat({ cart });
    await ask("check out");
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Go to checkout" })).not.toBeInTheDocument();
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(outputOf(requests[1])).toMatchObject({ error, message });
  });
});
