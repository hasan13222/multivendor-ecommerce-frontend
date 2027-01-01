import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type {
  TProduct,
  TProductBase,
  TSingleProduct,
} from "../../../types/productType";

type TProductQuery = {
  searchTerm?: string;
  limit?: number;
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  page?: number;
  // "" keeps the server's default (most-followed shops first)
  sort?: string;
};

type TProductPayload = Pick<
  TProductBase,
  "shopId" | "categoryId" | "name" | "images" | "price" | "discount" | "stock"
> & {
  code?: string | null;
  description?: string | null;
  long_description?: string | null;
};

const productApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getProducts: builder.query<TResponse<TProduct[]>, TProductQuery>({
      query: ({
        searchTerm = "",
        limit = 10000,
        category = "",
        minPrice = 0,
        maxPrice = 100000000,
        page = 1,
        sort = "",
      }) => ({
        url: "/product",
        params: { limit, page, searchTerm, category, minPrice, maxPrice, sort },
        method: "GET",
      }),
      providesTags: ["products"],
    }),
    getShopProducts: builder.query<TResponse<TProduct[]>, { shopId: string; limit?: number }>({
      query: ({
        limit = 10000,
        shopId
      }) => ({
        url: `/product/shop/${shopId}?limit=${limit}`,
        method: "GET",
      }),
      providesTags: ["shopProduct"],
    }),
    addProduct: builder.mutation<TResponse<TProductBase>, TProductPayload>({
      query: (payload) => ({
        url: "/product",
        method: "POST",
        body: payload,
      }),
      // Shops carry their product count.
      invalidatesTags: ["products", "shopProduct", "allShop", "usershop", "followedShop"],
    }),
    deleteProduct: builder.mutation<TResponse<TProductBase>, string>({
      query: (productId) => ({
        url: `/product/${productId}`,
        method: "DELETE",
      }),
      invalidatesTags: (_result, _error, productId) => [
        { type: "singleProduct", id: productId },
        "products",
        "shopProduct",
        "cartProducts",
        "allShop",
        "usershop",
        "followedShop",
      ],
    }),
    updateProduct: builder.mutation<TResponse<TProductBase>, { productId: string; data: Partial<TProductPayload> }>({
      query: (payload) => {
        return ({
          url: `/product/${payload.productId}`,
          method: "PATCH",
          body: payload.data
        })
      },
      // Orders carry the product they are for.
      invalidatesTags: (_result, _error, { productId }) => [
        { type: "singleProduct", id: productId },
        "products",
        "shopProduct",
        "cartProducts",
        "MyOrder",
        "MyShopOrder",
      ],
    }),
    getSingleProduct: builder.query<TResponse<TSingleProduct | null>, string>({
      query: (productId) => ({
        url: `/product/${productId}`,
        method: "GET",
      }),
      providesTags: (_result, _error, productId) => [{ type: "singleProduct", id: productId }],
    }),
  }),
});

export const {
  useGetProductsQuery,
  useLazyGetProductsQuery,
  useGetShopProductsQuery,
  useAddProductMutation,
  useDeleteProductMutation,
  useGetSingleProductQuery,
  useUpdateProductMutation,
} = productApi;

export default productApi;
