import { http, HttpResponse } from "msw";

// vitest.config.ts sets VITE_API_URL to this, so baseApi calls land on these handlers.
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
  // Eco AI without a key: the chat falls back to the keyword search
  http.post(api("/assistant/chat"), () => HttpResponse.json({ success: false, message: "off" }, { status: 503 })),
];
