import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { baseApi } from "../../src/redux/api/baseApi";
import { sessionEvents } from "../../src/utils/auth";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { makeStore } from "../utils/renderWithProviders";

// A tiny endpoint to drive the base query with.
const testApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMine: builder.query<{ data: string }, void>({ query: () => "/order/my-order" }),
  }),
});

const fetchMine = (store = makeStore()) => store.dispatch(testApi.endpoints.getMine.initiate());

afterEach(() => vi.restoreAllMocks());

describe("baseApi session handling", () => {
  it("refreshes an expired access token once and retries the request", async () => {
    localStorage.setItem("token", "old-token");
    localStorage.setItem("refreshToken", "refresh-1");
    const seen: (string | null)[] = [];
    server.use(
      http.get(api("/order/my-order"), ({ request }) => {
        const auth = request.headers.get("Authorization");
        seen.push(auth);
        return auth === "Bearer new-token"
          ? HttpResponse.json({ data: "orders" })
          : HttpResponse.json({ success: false }, { status: 401 });
      }),
      http.post(api("/auth/refresh-token"), async ({ request }) => {
        expect(await request.json()).toEqual({ refresh_token: "refresh-1" });
        return HttpResponse.json({ success: true, data: { token: "new-token" } });
      }),
    );

    const result = await fetchMine();
    expect(result.data).toEqual({ data: "orders" });
    expect(seen).toEqual(["Bearer old-token", "Bearer new-token"]);
    expect(localStorage.getItem("token")).toBe("new-token");
  });

  it("ends the session when the refresh token is refused", async () => {
    localStorage.setItem("token", "old-token");
    localStorage.setItem("refreshToken", "refresh-1");
    const expired = vi.spyOn(sessionEvents, "onExpired").mockImplementation(() => undefined);
    server.use(
      http.get(api("/order/my-order"), () => HttpResponse.json({ success: false }, { status: 401 })),
      http.post(api("/auth/refresh-token"), () => HttpResponse.json({ success: false }, { status: 403 })),
    );

    const result = await fetchMine();
    expect(result.error).toMatchObject({ status: 401 });
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem("refreshToken")).toBeNull();
    expect(expired).toHaveBeenCalledTimes(1);
  });

  it("leaves a visitor without a token alone", async () => {
    const expired = vi.spyOn(sessionEvents, "onExpired");
    server.use(http.get(api("/order/my-order"), () => HttpResponse.json({ success: false }, { status: 401 })));

    const result = await fetchMine();
    expect(result.error).toMatchObject({ status: 401 });
    expect(expired).not.toHaveBeenCalled();
  });

  it("doesn't treat a 403 (wrong role) as an expired session", async () => {
    localStorage.setItem("token", "t");
    const expired = vi.spyOn(sessionEvents, "onExpired");
    server.use(http.get(api("/order/my-order"), () => HttpResponse.json({ success: false }, { status: 403 })));

    await fetchMine();
    expect(localStorage.getItem("token")).toBe("t");
    expect(expired).not.toHaveBeenCalled();
  });
});
