import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TFollowedShop, TShop } from "../../../types/models";

type TShopInput = { name: string; logo?: string; description?: string };

const shopApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getSingleShop: builder.query<TResponse<TShop | null>, string>({
      query: (shopId) => ({
        url: `/shop/${shopId}`,
        method: "GET",
      }),
      providesTags: ["followedShop"]
    }),
    getMyShop: builder.query<TResponse<TShop | null>, void>({
      query: () => ({
        url: `/shop/shop/mine`,
        method: "GET",
      }),
      providesTags: ["usershop"]
    }),
    getAllShop: builder.query<TResponse<TShop[]>, void>({
      query: () => ({
        url: `/shop`,
        method: "GET",
      }),
      providesTags: ["allShop"]
    }),
    checkShopFollow: builder.query<TResponse<TFollowedShop | null>, string>({
      query: (shopId) => ({
        url: `/shop/check-follow/${shopId}`,
        method: "GET",
      }),
      providesTags: ["checkFollowedShop"]
    }),
    followShop: builder.mutation<TResponse<TFollowedShop>, string>({
      query: (shopId) => {
        return {
          url: `/shop/follow/${shopId}`,
          method: "POST",
          body: {},
        };
      },
      // Shops carry their follower count, which also sets the default product order.
      invalidatesTags: ["followedShop", "checkFollowedShop", "allShop", "usershop", "products"],
    }),
    unfollowShop: builder.mutation<TResponse<{ count: number }>, string>({
      query: (shopId) => {
        return {
          url: `/shop/unfollow/${shopId}`,
          method: "DELETE",
          body: {},
        };
      },
      invalidatesTags: ["followedShop", "checkFollowedShop", "allShop", "usershop", "products"],
    }),
    createShop: builder.mutation<TResponse<TShop>, TShopInput>({
      query: (payload) => {
        return {
          url: `/shop`,
          method: "POST",
          body: payload,
        };
      },
      invalidatesTags: ["usershop", "allShop"],
    }),
    updateShop: builder.mutation<TResponse<TShop>, { shopId: string; payload: Partial<TShopInput> }>({
      query: (arg) => {
        return {
          url: `/shop/${arg.shopId}`,
          method: "PATCH",
          body: arg.payload,
        };
      },
      invalidatesTags: ["usershop", "allShop", "followedShop", "singleProduct"],
    }),
    changeShopStatus: builder.mutation<TResponse<TShop>, { shopId: string; status: TShop["status"] }>({
      query: (arg) => {
        return {
          url: `/shop/change-shop-status/${arg.shopId}`,
          method: "PATCH",
          body: {status: arg.status},
        };
      },
      // The API hides a blacklisted shop's products.
      invalidatesTags: [
        "allShop",
        "usershop",
        "followedShop",
        "products",
        "shopProduct",
        "singleProduct",
        "cartProducts",
      ],
    }),
  }),
});

export const { useGetSingleShopQuery,useChangeShopStatusMutation, useGetAllShopQuery,useUpdateShopMutation, useCreateShopMutation, useGetMyShopQuery, useFollowShopMutation, useCheckShopFollowQuery, useUnfollowShopMutation } = shopApi;
