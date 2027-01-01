import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TCategory } from "../../../types/categoryType";

const categoryApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getCategories: builder.query<TResponse<TCategory[]>, void>({
      query: () => ({
        url: "/category",
        method: "GET",
      }),
      providesTags: ["categories"],
    }),
    updateCategory: builder.mutation<TResponse<TCategory>, { id: string; payload: { name?: string; image?: string | null } }>({
      query: (arg) => ({
        url: `/category/${arg.id}`,
        method: "PATCH",
        body: arg.payload
      }),
      // Products carry their category.
      invalidatesTags: ["categories", "products", "shopProduct", "singleProduct"],
    }),
    createCategory: builder.mutation<TResponse<TCategory>, { name: string; image?: string }>({
      query: (payload) => ({
        url: `/category`,
        method: "POST",
        body: payload
      }),
      invalidatesTags: ["categories"]
    }),
    deleteCategory: builder.mutation<TResponse<TCategory>, string>({
      query: (id) => ({
        url: `/category/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: ["categories"]
    }),
  }),
});

export const { useGetCategoriesQuery, useCreateCategoryMutation, useUpdateCategoryMutation, useDeleteCategoryMutation } = categoryApi;

export default categoryApi;
