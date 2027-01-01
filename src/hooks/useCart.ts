import { useMemo } from "react";
import { useAppStore } from "../redux/hooks";
import cartApi from "../redux/features/cart/cartApi";
import { setCart } from "../redux/features/cart/cartSlice";
import {
  addItem,
  removeItem,
  replaceCart,
  setQty,
  TCartChange,
  TCartItem,
  TCartProduct,
} from "../utils/cartRules";

/**
 * Every change to the cart. Redux and localStorage always change together, and each change
 * starts from the cart as it is at that moment, not as it was when the component rendered.
 */
export function useCart() {
  const store = useAppStore();

  return useMemo(() => {
    const read = (): TCartItem[] => store.getState().cart.cartItems;

    const apply = (change: TCartChange) => {
      if (change.ok) {
        localStorage.setItem("cartItems", JSON.stringify(change.cart));
        store.dispatch(setCart(change.cart));
      }
      return change;
    };

    /** The shop of the products in the cart. Rejects when the server can't be reached. */
    const findShopId = async (cart: TCartItem[]) => {
      const ids = cart.map((item) => item.productId);
      const { data } = await store
        .dispatch(cartApi.endpoints.getCartProducts.initiate(ids, { subscribe: false }))
        .unwrap();
      return data[0]?.shopId;
    };

    const add = async (product: TCartProduct, qty: number): Promise<TCartChange> => {
      let cart = read();
      let shopId: string | undefined;
      // The cart can change during the lookup, so repeat it until it is about the current cart.
      while (cart.length > 0) {
        shopId = await findShopId(cart);
        if (read() === cart) break;
        cart = read();
      }
      return apply(addItem(cart, product, qty, shopId));
    };

    return {
      read,
      add,
      /** Only after the shopper confirmed that the other shop's products may go. */
      replaceWith: (product: TCartProduct, qty: number) => apply(replaceCart(product, qty)),
      setQty: (productId: string, qty: number, stock?: number) => apply(setQty(read(), productId, qty, stock)),
      remove: (productId: string) => apply(removeItem(read(), productId)),
    };
  }, [store]);
}
