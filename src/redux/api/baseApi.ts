import {
  createApi,
  fetchBaseQuery,
  type BaseQueryFn,
  type FetchArgs,
  type FetchBaseQueryError,
} from "@reduxjs/toolkit/query/react";
import { clearStoredAuth, sessionEvents } from "../../utils/auth";

export const API_URL: string = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const rawBaseQuery = fetchBaseQuery({
  baseUrl: API_URL,
  prepareHeaders: (headers) => {
    // Get the token from your state (e.g., Redux store)
    const token = localStorage.getItem("token") || "";

    // Add the token to the Authorization header if it exists
    // An endpoint may send its own token (e.g. the password-reset link's): keep it.
    if (token && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${token}`);
    }

    // You can set other headers too
    headers.set("Content-Type", "application/json");
    return headers;
  },
});

// Requests whose 401 means "wrong credentials", not "session expired".
const NO_REFRESH_PATHS = ["/auth/login", "/auth/register", "/auth/refresh-token", "/auth/reset-password"];

// Shared by every request that hits a 401 at the same time, so the token is refreshed once.
let refreshing: Promise<string | null> | null = null;

type TApi = Parameters<BaseQueryFn>[1];

const refreshAccessToken = async (api: TApi, extraOptions: object): Promise<string | null> => {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) return null;
  const res = await rawBaseQuery(
    { url: "/auth/refresh-token", method: "POST", body: { refresh_token: refreshToken } },
    api,
    extraOptions,
  );
  const token = (res.data as { data?: { token?: string } } | undefined)?.data?.token;
  if (!token) return null;
  localStorage.setItem("token", token);
  return token;
};

/**
 * On a 401 from a logged-in request, swap the refresh token for a new access token and
 * retry once. If that fails, the session is over: clear it and go to the login page.
 */
const baseQueryWithReauth: BaseQueryFn<string | FetchArgs, unknown, FetchBaseQueryError> = async (
  args,
  api,
  extraOptions,
) => {
  let result = await rawBaseQuery(args, api, extraOptions);
  const url = typeof args === "string" ? args : args.url;

  if (
    result.error?.status === 401 &&
    localStorage.getItem("token") &&
    !NO_REFRESH_PATHS.some((path) => url.startsWith(path))
  ) {
    refreshing ??= refreshAccessToken(api, extraOptions).finally(() => {
      refreshing = null;
    });
    const token = await refreshing;
    if (token) {
      result = await rawBaseQuery(args, api, extraOptions);
    } else {
      clearStoredAuth();
      sessionEvents.onExpired();
    }
  }
  return result;
};

export const baseApi = createApi({
  reducerPath: "baseApi",
  baseQuery: baseQueryWithReauth,
  tagTypes: ["products", "shopProduct", "MyOrder", "MyShopOrder","cartProducts", "categories", "followedShop", "checkFollowedShop", "usershop", "allUsers", "allShop", "singleProduct", "reviews", "coupons", "transactions"],
  endpoints: () => ({}),
});
