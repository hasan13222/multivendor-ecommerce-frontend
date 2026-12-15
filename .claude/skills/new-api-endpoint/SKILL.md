---
name: new-api-endpoint
description: Add or change an RTK Query endpoint (query or mutation) for a backend route in this repo. Use when wiring the frontend to a new or changed backend API.
---

Follow the existing pattern. `src/redux/features/category/categoryApi.ts` is a good reference.

1. **Pick the file.** Use `src/redux/features/<domain>/<domain>Api.ts`. If the domain is new, create the file:
   ```ts
   import { baseApi } from "../../api/baseApi";

   const fooApi = baseApi.injectEndpoints({
     endpoints: (builder) => ({
       getFoos: builder.query<TFoo[], void>({
         query: () => ({ url: "/foo", method: "GET" }),
         providesTags: ["foos"],
       }),
       updateFoo: builder.mutation<TFoo, { id: string; payload: Partial<TFoo> }>({
         query: (arg) => ({ url: `/foo/${arg.id}`, method: "PATCH", body: arg.payload }),
         invalidatesTags: ["foos"],
       }),
     }),
   });

   export const { useGetFoosQuery, useUpdateFooMutation } = fooApi;
   ```
2. **Type the endpoint.** Add the response and arg generics. Existing endpoints are untyped, but new ones must not add `any`. Put shared types in `src/types/` with a `T` prefix.
3. **Register new tags.** Add any new tag to `tagTypes` in `src/redux/api/baseApi.ts`. Change **only** `tagTypes` there and never `baseUrl`.
4. **Invalidate the right tags.** Mutations must invalidate every tag whose data they change, including tags owned by other domains (e.g. order mutations touching `MyOrder` and `MyShopOrder`).
5. **Use the hooks** in components:
   - Show loading with antd `Spin`.
   - Show errors with `toast.error((error as CustomError)?.data?.message)` from sonner.
6. **Finish** by running `/verify`.
