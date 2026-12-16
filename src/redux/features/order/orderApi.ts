import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type {
  TCreateManyResult,
  TOrder,
  TOrderStatus,
  TPaymentResult,
} from "../../../types/models";

// The billing form's fields are sent along too; the server reads name, amount and productId.
type TPaymentInput = { name: string; amount: number; productId: string } & Record<string, unknown>;

const orderApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    orderPayment: builder.mutation<TResponse<TPaymentResult>, TPaymentInput>({
      query: (payload) => ({
        url: "/order/payment",
        method: "POST",
        body: payload,
      }),
    }),
    placeOrder: builder.mutation<TResponse<TCreateManyResult>, { productId: string; qty: number }[]>({
      query: (payload) => {
        return {
          url: "/order",
          method: "POST",
          body: payload,
        };
      },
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

export const { useOrderPaymentMutation,useChangeOrderStatusMutation, usePlaceOrderMutation, useGetMyOrderQuery, useGetMyShopOrderQuery} = orderApi;
