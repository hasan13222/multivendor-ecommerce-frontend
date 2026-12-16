import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TContact } from "../../../types/models";

const contactApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    createContact: builder.mutation<TResponse<TContact>, Pick<TContact, "name" | "email" | "message">>({
      query: (payload) => ({
        url: `/contact`,
        method: "POST",
        body: payload,
      }),
    }),
  }),
});

export const { useCreateContactMutation } = contactApi;
