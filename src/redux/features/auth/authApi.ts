import { baseApi } from "../../api/baseApi";
import type { TResponse } from "../../../types/baseQueryApi";
import type { TLoginResult, TRole, TUser } from "../../../types/models";

type TLoginInput = { email: string; password: string };
type TRegisterInput = TLoginInput & { name: string; role: Exclude<TRole, "Admin"> };

const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    login: builder.mutation<TResponse<TLoginResult>, TLoginInput>({
      query: (payload) => {
        return {
          url: `/auth/login`,
          method: "POST",
          body: payload,
        };
      },
    }),
    register: builder.mutation<TResponse<TUser>, TRegisterInput>({
      query: (payload) => {
        return {
          url: `/auth/register`,
          method: "POST",
          body: payload,
        };
      },
    }),
    getAllUser: builder.query<TResponse<TUser[]>, void>({
      query: () => {
        return {
          url: `/auth`,
          method: "GET",
        };
      },
      providesTags: ["allUsers"]
    }),
    changeStatus: builder.mutation<TResponse<TUser>, { id: string; data: { status: TUser["status"] } }>({
      query: (payload) => {
        return {
          url: `/auth/change-account-status/${payload.id}`,
          method: "POST",
          body: payload.data,
        };
      },
      invalidatesTags: ["allUsers"]
    }),
    deleteAccount: builder.mutation<TResponse<TUser>, string>({
      query: (id) => {
        return {
          url: `/auth/delete-account/${id}`,
          method: "POST",
          body: {},
        };
      },
      invalidatesTags: ["allUsers"]
    }),
    changePassword: builder.mutation<TResponse<TUser>, { oldPassword: string; newPassword: string }>({
      query: (payload) => {
        return {
          url: `/auth/change-password`,
          method: "POST",
          body: payload,
        };
      },
    }),
    forgetPassword: builder.mutation<TResponse<null>, { email: string }>({
      query: (payload) => {
        return {
          url: `/auth/forget-password`,
          method: "POST",
          body: payload,
        };
      },
    }),
    // The emailed reset token is sent only with this request; it is never stored as the login token.
    resetPassword: builder.mutation<TResponse<TUser>, { newPassword: string; token: string }>({
      query: ({ newPassword, token }) => {
        return {
          url: `/auth/reset-password`,
          method: "POST",
          body: { newPassword },
          headers: { Authorization: `Bearer ${token}` },
        };
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useChangeStatusMutation,
  useDeleteAccountMutation,
  useRegisterMutation,
  useChangePasswordMutation,
  useForgetPasswordMutation,
  useResetPasswordMutation,
  useGetAllUserQuery,
} = authApi;
