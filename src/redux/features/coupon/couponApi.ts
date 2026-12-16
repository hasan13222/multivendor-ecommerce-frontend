import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TCoupon } from "../../../types/models";

type TCouponInput = Pick<TCoupon, "name" | "code" | "discount">;

const couponApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCoupon: builder.query<TResponse<TCoupon | null>, string>({
      query: (code) => ({
        url: `/coupon/?code=${code}`,
        method: "GET",
      }),
    }),
    getAllCoupon: builder.query<TResponse<TCoupon[]>, void>({
      query: () => ({
        url: `/coupon/all`,
        method: "GET",
      }),
    }),
    createCoupon: builder.mutation<TResponse<TCoupon>, TCouponInput>({
      query: (payload) => ({
        url: `/coupon`,
        method: "POST",
        body: payload,
      }),
    }),
    updateCoupon: builder.mutation<TResponse<TCoupon>, { id: string; payload: Partial<TCouponInput> }>({
      query: (arg) => ({
        url: `/coupon/${arg.id}`,
        method: "PATCH",
        body: arg.payload,
      }),
    }),
    deleteCoupon: builder.mutation<TResponse<TCoupon>, string>({
      query: (id) => ({
        url: `/coupon/${id}`,
        method: "DELETE",
      }),
    }),
  }),
});

export const {
  useLazyGetCouponQuery,
  useGetAllCouponQuery,
  useCreateCouponMutation,
  useUpdateCouponMutation,
  useDeleteCouponMutation,
} = couponApi;
