import { act, renderHook, waitFor } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import type { ReactNode } from "react";
import { Provider } from "react-redux";
import { describe, expect, it } from "vitest";
import {
  useCreateCategoryMutation,
  useGetCategoriesQuery,
} from "../../src/redux/features/category/categoryApi";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { makeStore } from "../utils/renderWithProviders";

const wrapperFor = (store = makeStore()) =>
  function Wrapper({ children }: { children: ReactNode }) {
    return <Provider store={store}>{children}</Provider>;
  };

describe("categoryApi", () => {
  it("getCategories fetches /category", async () => {
    const { result } = renderHook(() => useGetCategoriesQuery(undefined), { wrapper: wrapperFor() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual({ success: true, data: [{ _id: "c1", name: "Electronics" }] });
  });

  it("sends the token from localStorage as a Bearer header", async () => {
    let authHeader: string | null = null;
    server.use(
      http.get(api("/category"), ({ request }) => {
        authHeader = request.headers.get("Authorization");
        return HttpResponse.json({ success: true, data: [] });
      }),
    );
    localStorage.setItem("token", "abc.def.ghi");

    const { result } = renderHook(() => useGetCategoriesQuery(undefined), { wrapper: wrapperFor() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(authHeader).toBe("Bearer abc.def.ghi");
  });

  it("omits the Authorization header when logged out", async () => {
    let authHeader: string | null = "unset";
    server.use(
      http.get(api("/category"), ({ request }) => {
        authHeader = request.headers.get("Authorization");
        return HttpResponse.json({ success: true, data: [] });
      }),
    );

    const { result } = renderHook(() => useGetCategoriesQuery(undefined), { wrapper: wrapperFor() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(authHeader).toBeNull();
  });

  it("createCategory POSTs the payload and refetches the category list", async () => {
    let getCalls = 0;
    let postedBody: unknown;
    server.use(
      http.get(api("/category"), () => {
        getCalls += 1;
        return HttpResponse.json({ success: true, data: [] });
      }),
      http.post(api("/category"), async ({ request }) => {
        postedBody = await request.json();
        return HttpResponse.json({ success: true });
      }),
    );

    const { result } = renderHook(
      () => ({ list: useGetCategoriesQuery(undefined), create: useCreateCategoryMutation() }),
      { wrapper: wrapperFor() },
    );
    await waitFor(() => expect(result.current.list.isSuccess).toBe(true));
    expect(getCalls).toBe(1);

    await act(async () => {
      await result.current.create[0]({ name: "Books" });
    });
    expect(postedBody).toEqual({ name: "Books" });

    // invalidatesTags: ["categories"] should trigger a refetch of the active query.
    await waitFor(() => expect(getCalls).toBe(2));
  });

  it("exposes the server error payload on failure", async () => {
    server.use(
      http.get(api("/category"), () =>
        HttpResponse.json({ success: false, message: "boom" }, { status: 500 }),
      ),
    );
    const { result } = renderHook(() => useGetCategoriesQuery(undefined), { wrapper: wrapperFor() });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ status: 500, data: { message: "boom" } });
  });
});
