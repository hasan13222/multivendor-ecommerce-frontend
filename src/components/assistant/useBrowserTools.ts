import { useRef } from "react";
import { useAppDispatch } from "../../redux/hooks";
import cartApi from "../../redux/features/cart/cartApi";
import orderApi from "../../redux/features/order/orderApi";
import { useCart } from "../../hooks/useCart";
import { getStoredAuth } from "../../utils/auth";
import type { TCartReason } from "../../utils/cartRules";
import { getErrorMessage } from "../../utils/getErrorMessage";
import type { TBrowserTool, TToolOutput } from "./toolOutputs";
import { useAddToCart, type TAddResult } from "./useAddToCart";
import { isId } from "./useOpenPage";

type TInput = Record<string, unknown>;
type TOpenPage = (input: TInput) => TToolOutput<"openPage">;
export type TBrowserOutput = TToolOutput<TBrowserTool>;
/** "confirm" means: nothing happened yet, the shopper has to press a button first. */
export type TRunResult = TBrowserOutput | "confirm";

const asInput = (input: unknown): TInput => (typeof input === "object" && input !== null ? { ...input } : {});
// The model may leave the quantity out. Anything else that is not a number becomes NaN, which the rules refuse.
const asQuantity = (value: unknown) => (value === undefined ? 1 : typeof value === "number" ? value : NaN);

const notFound = { error: "not_found", message: "This product is no longer available." } as const;

const refusal = (reason: TCartReason, facts: { stock?: number; quantity?: number }) => {
  const messages: Record<TCartReason, string> = {
    already_in_cart: "This product is already in the cart. Its quantity did not change.",
    other_shop: "The cart holds another shop's products.",
    out_of_stock: facts.stock ? `Only ${facts.stock} in stock.` : "This product is out of stock.",
    invalid_qty: "The quantity must be a whole number of at least 1.",
    not_in_cart: "This product is not in the cart.",
  };
  return {
    error: reason,
    message: messages[reason],
    ...(reason === "out_of_stock" ? { available: facts.stock ?? 0 } : {}),
    ...(reason === "already_in_cart" ? { quantity: facts.quantity } : {}),
  };
};

/** The tools that run in the browser: the cart, the checkout summary and navigation. */
export function useBrowserTools(openPage: TOpenPage) {
  const dispatch = useAppDispatch();
  const cart = useCart();
  const { add, findProduct } = useAddToCart();
  // One run per call id: a replayed or retried call gets the first run's result.
  const calls = useRef(new Map<string, Promise<TRunResult>>());

  const quantityInCart = (productId: string) => cart.read().find((item) => item.productId === productId)?.qty;

  const addOutput = (result: TAddResult, productId: string, quantity: number): TToolOutput<"addToCart"> => {
    if (result.status === "not_found") return notFound;
    const { change, product, replaced } = result;
    if (!change.ok) {
      return refusal(change.reason, { stock: product.stock, quantity: quantityInCart(productId) });
    }
    return { status: replaced ? "replaced" : "added", productId, name: product.name, quantity };
  };

  const getCart = async (): Promise<TToolOutput<"getCart">> => {
    const items = cart.read();
    if (items.length === 0) return { items: [] };
    const { data } = await dispatch(
      cartApi.endpoints.getCartProducts.initiate(
        items.map((item) => item.productId),
        { subscribe: false, forceRefetch: true },
      ),
    ).unwrap();
    return {
      items: data.map(({ id, name, price, stock }) => ({
        productId: id,
        name,
        price,
        stock,
        quantity: quantityInCart(id) ?? 0,
      })),
    };
  };

  const addToCart = async (input: TInput): Promise<TRunResult> => {
    if (!isId(input.productId)) return notFound;
    const quantity = asQuantity(input.quantity);
    const result = await add(input.productId, quantity);
    if (result.status === "done" && !result.change.ok && result.change.reason === "other_shop") return "confirm";
    return addOutput(result, input.productId, quantity);
  };

  const updateCartQuantity = async (input: TInput): Promise<TToolOutput<"updateCartQuantity">> => {
    const { productId } = input;
    if (!isId(productId) || quantityInCart(productId) === undefined) return refusal("not_in_cart", {});
    const quantity = typeof input.quantity === "number" ? input.quantity : NaN;
    const product = await findProduct(productId);
    if (!product) return notFound;
    const change = cart.setQty(productId, quantity, product.stock);
    return change.ok
      ? { status: "updated", productId, name: product.name, quantity }
      : refusal(change.reason, { stock: product.stock });
  };

  const removeFromCart = (input: TInput): TToolOutput<"removeFromCart"> => {
    const { productId } = input;
    if (!isId(productId)) return refusal("not_in_cart", {});
    const change = cart.remove(productId);
    return change.ok ? { status: "removed", productId, quantity: 0 } : refusal(change.reason, {});
  };

  const prepareCheckout = async (input: TInput): Promise<TToolOutput<"prepareCheckout">> => {
    // what is bought comes from the cart, never from the model
    const items = cart.read().map(({ productId, qty }) => ({ productId, qty }));
    if (items.length === 0) return { error: "empty_cart", message: "The cart is empty." };
    if (!getStoredAuth()) {
      return { error: "login_required", message: "Log in to see the total and check out. Your cart is kept." };
    }
    const couponCode = typeof input.couponCode === "string" ? input.couponCode.trim() || undefined : undefined;
    try {
      const { data: quote } = await dispatch(
        orderApi.endpoints.getQuote.initiate({ items, couponCode }, { subscribe: false, forceRefetch: true }),
      ).unwrap();
      return {
        status: "ready",
        items: quote.items.map(({ productId, name, qty, price }) => ({ productId, name, quantity: qty, price })),
        subtotal: quote.subtotal,
        vat: quote.vat,
        discount: quote.discount,
        total: quote.total,
        couponCode: quote.couponCode,
      };
    } catch (error) {
      const { status } = error as { status?: unknown };
      const message = getErrorMessage(error, "The cart could not be priced.").slice(0, 500);
      if (status === 401) return { error: "login_required", message: "Log in again to check out." };
      if (status === 404) return { error: "unavailable", message };
      if (status === 409) return { error: "out_of_stock", message };
      if (status === 400 && couponCode && /coupon/i.test(message)) return { error: "invalid_coupon", message };
      return { error: "failed", message };
    }
  };

  const start = async (name: TBrowserTool, input: TInput): Promise<TRunResult> => {
    switch (name) {
      case "getCart":
        return getCart();
      case "addToCart":
        return addToCart(input);
      case "updateCartQuantity":
        return updateCartQuantity(input);
      case "removeFromCart":
        return removeFromCart(input);
      case "prepareCheckout":
        return prepareCheckout(input);
      case "openPage":
        return openPage(input);
    }
  };

  const once = (key: string, work: () => Promise<TRunResult>) => {
    const running =
      calls.current.get(key) ??
      work().catch((): TRunResult => ({ error: "failed", message: "This could not be done just now. Nothing changed." }));
    calls.current.set(key, running);
    return running;
  };

  return {
    run: (toolCallId: string, name: TBrowserTool, input: unknown) =>
      once(toolCallId, () => start(name, asInput(input))),

    /** The shopper's answer to "Replace cart?". The rules are checked against the cart as it is now. */
    answerReplace: (toolCallId: string, rawInput: unknown, replace: boolean) =>
      once(`${toolCallId}:answer`, async () => {
        const input = asInput(rawInput);
        const productId = String(input.productId);
        const quantity = asQuantity(input.quantity);
        if (!replace) return { status: "declined", productId, quantity };
        return addOutput(await add(productId, quantity, true), productId, quantity);
      }),
  };
}
