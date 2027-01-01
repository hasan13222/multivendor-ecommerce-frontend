import { useMemo } from "react";
import { useAppDispatch } from "../../redux/hooks";
import productApi from "../../redux/features/product/productApi";
import { useCart } from "../../hooks/useCart";
import type { TCartChange, TCartProduct } from "../../utils/cartRules";

export type TAddResult =
  | { status: "done"; change: TCartChange; product: TCartProduct & { name: string }; replaced: boolean }
  | { status: "not_found" };

/** Adds by id, with the product's current stock and shop rather than what a card once showed. */
export function useAddToCart() {
  const dispatch = useAppDispatch();
  const cart = useCart();

  return useMemo(() => {
    /** The product as it is now, or null when it is no longer sold. Rejects on other failures. */
    const findProduct = async (productId: string) => {
      try {
        const { data } = await dispatch(
          productApi.endpoints.getSingleProduct.initiate(productId, { subscribe: false, forceRefetch: true }),
        ).unwrap();
        return data;
      } catch (error) {
        if ((error as { status?: unknown }).status === 404) return null;
        throw error;
      }
    };

    /** `mayReplace` only after the shopper pressed "Replace cart". The rules run again either way. */
    const add = async (productId: string, qty: number, mayReplace = false): Promise<TAddResult> => {
      const product = await findProduct(productId);
      if (!product) return { status: "not_found" };
      const change = await cart.add(product, qty);
      if (mayReplace && !change.ok && change.reason === "other_shop") {
        return { status: "done", change: cart.replaceWith(product, qty), product, replaced: true };
      }
      return { status: "done", change, product, replaced: false };
    };

    return { findProduct, add };
  }, [dispatch, cart]);
}
