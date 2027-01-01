import { configureStore } from "@reduxjs/toolkit";
import { render, type RenderOptions } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { Provider } from "react-redux";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { baseApi } from "../../src/redux/api/baseApi";
import assistantReducer from "../../src/redux/features/assistant/assistantSlice";
import cartReducer from "../../src/redux/features/cart/cartSlice";
import productQueryReducer from "../../src/redux/features/product/productQuerySlice";
import productReducer from "../../src/redux/features/product/productSlice";

/** Same reducers and middleware as src/redux/store.ts, but a fresh instance per test. */
export const makeStore = () =>
  configureStore({
    reducer: {
      [baseApi.reducerPath]: baseApi.reducer,
      product: productReducer,
      productQuery: productQueryReducer,
      cart: cartReducer,
      assistant: assistantReducer,
    },
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });

export type TTestStore = ReturnType<typeof makeStore>;

type TOptions = Omit<RenderOptions, "wrapper"> & {
  store?: TTestStore;
  /** Starting URL for the MemoryRouter. */
  route?: string;
  /** Route pattern for the UI, e.g. "/products/shop/:shopId" so useParams works. Defaults to the route's path. */
  path?: string;
  /** Extra routes rendered beside the UI, e.g. a "/login" marker for redirect assertions. */
  extraRoutes?: { path: string; element: ReactNode }[];
  /** history.state for the starting URL, e.g. { from: "/my-order" } as a guard sets it. */
  state?: unknown;
};

export const renderWithProviders = (
  ui: ReactElement,
  { store = makeStore(), route = "/", path, extraRoutes = [], state, ...options }: TOptions = {},
) => {
  const result = render(
    <Provider store={store}>
      <MemoryRouter
        initialEntries={[
          state === undefined
            ? route
            : { pathname: route.split("?")[0], search: route.includes("?") ? `?${route.split("?")[1]}` : "", state },
        ]}
      >
        <Routes>
          {/* Route paths never include the query string. */}
          <Route path={path ?? route.split("?")[0]} element={ui} />
          {extraRoutes.map((r) => (
            <Route key={r.path} path={r.path} element={r.element} />
          ))}
        </Routes>
      </MemoryRouter>
    </Provider>,
    options,
  );
  return { store, ...result };
};
