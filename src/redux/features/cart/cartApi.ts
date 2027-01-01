import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TProductBase } from "../../../types/productType";

const cartApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCartProducts: builder.query<TResponse<TProductBase[]>, string[]>({
      query: (ids) => ({
        url: `/product/cart`,
        method: "POST",
        body: ids,
      }),
      providesTags: ["cartProducts"],
    }),
  }),
});

export const { useGetCartProductsQuery } = cartApi;
export default cartApi;
