import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TReview } from "../../../types/models";

const reviewApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProductReview: builder.query<TResponse<TReview[]>, string>({
      query: (productId) => ({
        url: `/review/${productId}`,
        method: "GET",
      }),
    }),
    addReview: builder.mutation<TResponse<TReview>, { productId: string; orderId: string; rating: number; description?: string }>({
      query: (payload) => ({
        url: `/review`,
        method: "POST",
        body: payload,
      }),
    }),
  }),
});

export const { useGetProductReviewQuery, useAddReviewMutation } = reviewApi;
