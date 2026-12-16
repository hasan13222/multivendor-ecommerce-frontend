import { createSlice } from "@reduxjs/toolkit";
import { TCartItem } from "../../../pages/products/SingleProduct";

// A corrupted cartItems value must not crash the app on load: start with an empty cart.
const readStoredCart = (): TCartItem[] => {
  try {
    const parsed = JSON.parse(localStorage.getItem("cartItems") ?? "[]");
    return Array.isArray(parsed)
      ? parsed.filter((item) => item && typeof item.productId === "string" && Number(item.qty) > 0)
      : [];
  } catch {
    return [];
  }
};
const parsedItems = readStoredCart();

const cartItemIds = parsedItems?.map((item: TCartItem) => item.productId);
const initialState = {
  cartItems: parsedItems,
  cartItemIds,
  singleProductId: "",
};

const cartSlice = createSlice({
  name: "cart",
  initialState,
  reducers: {
    setCart: (state, action) => {
      state.cartItems = action.payload;
      state.cartItemIds = action.payload.map((item: TCartItem) => item.productId);
    },
    setSingleProductId: (state, action) => {
      state.singleProductId = action.payload;
    },
    clearCart: (state) => {
      state.cartItems = [];
      state.cartItemIds = [];
      state.singleProductId = "";
    }
  },
});

export const { setCart, setSingleProductId, clearCart } = cartSlice.actions;
export default cartSlice.reducer;
