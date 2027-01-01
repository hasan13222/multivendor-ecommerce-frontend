import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type {
  TCheckoutItem,
  TCheckoutResult,
  TConfirmPaymentResult,
  TOrder,
  TOrderStatus,
  TQuote,
} from "../../../types/models";

type TQuoteInput = { items: TCheckoutItem[]; couponCode?: string };
type TCheckoutInput = TQuoteInput & {
  shipping?: { name: string; phone?: string; city?: string; address?: string };
};

// The server prices every order: the client sends products and quantities, never amounts.
const orderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getQuote: builder.query<TResponse<TQuote>, TQuoteInput>({
      query: (payload) => ({
        url: "/order/quote",
        method: "POST",
        body: payload,
      }),
    }),
    checkout: builder.mutation<TResponse<TCheckoutResult>, TCheckoutInput>({
      query: (payload) => ({
        url: "/order/checkout",
        method: "POST",
        body: payload,
      }),
    }),
    confirmPayment: builder.mutation<TResponse<TConfirmPaymentResult>, { paymentIntentId: string }>({
      query: (payload) => ({
        url: "/order/confirm-payment",
        method: "POST",
        body: payload,
      }),
      // A paid order takes stock and records a transaction.
      invalidatesTags: [
        "MyOrder",
        "MyShopOrder",
        "transactions",
        "products",
        "shopProduct",
        "singleProduct",
        "cartProducts",
      ],
    }),
    getMyOrder: builder.query<TResponse<TOrder[]>, void>({
      query: () => {
        return {
          url: "/order/my-order",
          method: "GET",
        };
      },
      providesTags: ["MyOrder"]
    }),
    getMyShopOrder: builder.query<TResponse<TOrder[]>, void>({
      query: () => {
        return {
          url: "/order/my-shop-order",
          method: "GET",
        };
      },
      providesTags: ["MyShopOrder"]
    }),
    changeOrderStatus: builder.mutation<TResponse<TOrder>, { id: string; body: { status: TOrderStatus } }>({
      query: (payload) => ({
        url: `/order/${payload.id}`,
        method: "PATCH",
        body: payload.body
      }),
      invalidatesTags: ["MyOrder", "MyShopOrder"]
    })
  }),
});

export const {
  useGetQuoteQuery,
  useCheckoutMutation,
  useConfirmPaymentMutation,
  useChangeOrderStatusMutation,
  useGetMyOrderQuery,
  useGetMyShopOrderQuery,
} = orderApi;

export default orderApi;
