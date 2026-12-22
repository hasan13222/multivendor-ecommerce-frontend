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
      providesTags: (_result, _error, productId) => [{ type: "reviews", id: productId }],
    }),
    addReview: builder.mutation<TResponse<TReview>, { productId: string; orderId: string; rating: number; description?: string }>({
      query: (payload) => ({
        url: `/review`,
        method: "POST",
        body: payload,
      }),
      // Products carry their review ratings.
      invalidatesTags: (_result, _error, { productId }) => [
        { type: "reviews", id: productId },
        { type: "singleProduct", id: productId },
        "products",
        "shopProduct",
      ],
    }),
  }),
});

export const { useGetProductReviewQuery, useAddReviewMutation } = reviewApi;
