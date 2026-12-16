import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TNewsletter } from "../../../types/models";

const newsletterApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createNewsletter: builder.mutation<TResponse<TNewsletter>, { email: string }>({
      query: (payload) => ({
        url: `/newsletter`,
        method: "POST",
        body: payload,
      }),
    }),
  }),
});

export const { useCreateNewsletterMutation } = newsletterApi;
