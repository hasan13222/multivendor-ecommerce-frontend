import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TTransaction } from "../../../types/models";

const transactionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllTransaction: builder.query<TResponse<TTransaction[]>, void>({
      query: () => {
        return {
          url: "/transaction",
          method: "GET",
        };
      },
    }),
    getMyTransaction: builder.query<TResponse<TTransaction[]>, void>({
      query: () => {
        return {
          url: "/transaction/my-transaction",
          method: "GET",
        };
      },
    }),
    getMyShopTransaction: builder.query<TResponse<TTransaction[]>, string>({
      query: (shopId) => {
        return {
          url: `/transaction/my-shop-transaction/${shopId}`,
          method: "GET",
        };
      },
    }),
  }),
});

export const {
  useGetMyTransactionQuery,
  useGetMyShopTransactionQuery,
  useGetAllTransactionQuery,
} = transactionApi;
