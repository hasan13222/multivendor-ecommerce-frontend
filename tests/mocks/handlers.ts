import { http, HttpResponse } from "msw";

// Must match baseUrl in src/redux/api/baseApi.ts.
export const API_URL = "https://multivendor-ecommerce-server.vercel.app/api";

export const api = (path: string) => `${API_URL}${path}`;

// Default handlers shared by all tests. Override per test with server.use(...).
export const handlers = [
  http.get(api("/category"), () =>
    HttpResponse.json({
      success: true,
      data: [{ _id: "c1", name: "Electronics" }],
    }),
  ),
];
