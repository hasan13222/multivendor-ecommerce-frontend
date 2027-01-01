import type { UIMessageChunk } from "ai";
import { test as base, expect, type Page, type Request } from "@playwright/test";

// The app is started with VITE_API_URL set to this (playwright.config.ts), so every
// API call lands here and is answered by the mocks below.
export const API_URL = "https://multivendor-ecommerce-server.vercel.app/api";

type TRole = "Customer" | "Vendor" | "Admin";

const base64Url = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");

/** An unsigned JWT the app accepts: it only decodes tokens, never verifies them. */
export const makeToken = (role: TRole = "Customer", expiresIn = 3600) =>
  [
    base64Url({ alg: "HS256", typ: "JWT" }),
    base64Url({ role, email: `${role.toLowerCase()}@e2e.test`, exp: Math.floor(Date.now() / 1000) + expiresIn }),
    "signature",
  ].join(".");

export const ok = <T>(data: T, meta: unknown = null) => ({
  success: true,
  status: 200,
  message: "ok",
  data,
  meta,
});

export type TMockProduct = {
  id: string;
  shopId: string;
  categoryId: string;
  name: string;
  description: string;
  long_description: string;
  code: string;
  images: string[];
  price: number;
  discount: number;
  stock: number;
  category: { id: string; name: string };
  shop: { id: string; name: string };
  Reviews: { rating: number }[];
};

export const makeProduct = (overrides: Partial<TMockProduct> & Pick<TMockProduct, "id" | "name">): TMockProduct => ({
  shopId: "shop-1",
  categoryId: "cat-1",
  description: `${overrides.name} — a very good product that everybody should buy today.`,
  long_description: "<p>Long description</p>",
  code: `CODE-${overrides.id}`,
  images: ["/user.png"],
  price: 100,
  discount: 0,
  stock: 10,
  category: { id: "cat-1", name: "Electronics" },
  shop: { id: "shop-1", name: "Gadget Shop" },
  Reviews: [],
  ...overrides,
});

// `stream` answers like the Eco AI endpoint: a server-sent event per chunk
type THandlerResult = { status?: number; body: unknown } | { stream: UIMessageChunk[] };
type THandler = (req: Request, url: URL) => THandlerResult | Promise<THandlerResult>;
type TRoute = { method: string; path: string | RegExp; handler: THandler };

/**
 * A tiny in-test backend. Register handlers with `on(method, path, handler)`; the latest
 * matching handler wins. Unmatched API calls get an empty success response and are
 * recorded in `unhandled`. `requests` records every API call for assertions.
 */
export class MockApi {
  private routes: TRoute[] = [];
  readonly requests: { method: string; path: string; url: URL; body: unknown }[] = [];
  readonly unhandled: string[] = [];

  /** Answer with a function of the request, or with a fixed JSON body (status 200). */
  on(method: string, path: string | RegExp, handler: THandler): this;
  on(method: string, path: string | RegExp, body: object): this;
  on(method: string, path: string | RegExp, handler: THandler | object) {
    const fn: THandler = typeof handler === "function" ? (handler as THandler) : () => ({ body: handler });
    this.routes.unshift({ method: method.toUpperCase(), path, handler: fn });
    return this;
  }

  /** Waits until a request matching method and path has been made, then returns it. */
  async waitFor(method: string, path: string | RegExp) {
    let found: MockApi["requests"][number] | undefined;
    await expect
      .poll(() => {
        found = this.requests.find((r) => r.method === method.toUpperCase() && matches(path, r.path));
        return !!found;
      }, { message: `expected a ${method} ${path} request` })
      .toBe(true);
    return found!;
  }

  async install(page: Page) {
    await page.route("**/*", async (route) => {
      const req = route.request();
      const url = new URL(req.url());

      if (req.url().startsWith(API_URL)) {
        const path = url.pathname.replace(/^\/api/, "");
        const method = req.method();
        let body: unknown = null;
        try {
          body = req.postDataJSON();
        } catch {
          body = req.postData();
        }
        this.requests.push({ method, path, url, body });

        if (method === "OPTIONS") return route.fulfill({ status: 204, headers: corsHeaders });
        const match = this.routes.find((r) => r.method === method && matches(r.path, path));
        if (!match) this.unhandled.push(`${method} ${path}`);
        const result = match ? await match.handler(req, url) : { body: ok([]) };
        if ("stream" in result) {
          return route.fulfill({
            status: 200,
            contentType: "text/event-stream",
            headers: corsHeaders,
            body: result.stream.map((chunk) => `data: ${JSON.stringify(chunk)}\n\n`).join(""),
          });
        }
        return route.fulfill({
          status: result.status ?? 200,
          contentType: "application/json",
          headers: corsHeaders,
          body: JSON.stringify(result.body),
        });
      }

      // The app itself (Vite dev server) loads normally; everything else off-site is blocked.
      if (url.hostname === "localhost" || url.hostname === "127.0.0.1") return route.continue();
      return route.abort();
    });
  }
}

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers": "*",
  "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS",
};

const matches = (pattern: string | RegExp, path: string) =>
  typeof pattern === "string" ? pattern === path : pattern.test(path);

type TFixtures = {
  api: MockApi;
  /** Logs in as `role` by putting a token in localStorage before the app loads. */
  loginAs: (role: TRole, opts?: { expiresIn?: number }) => Promise<string>;
};

export const test = base.extend<TFixtures>({
  api: async ({ page }, use) => {
    const api = new MockApi();
    await api.install(page);
    await use(api);
  },
  loginAs: async ({ page }, use) => {
    await use(async (role, opts = {}) => {
      const token = makeToken(role, opts.expiresIn);
      // Seed once per tab, so a later logout + reload really stays logged out.
      await page.addInitScript((t) => {
        if (window.sessionStorage.getItem("e2e-seeded")) return;
        window.sessionStorage.setItem("e2e-seeded", "1");
        window.localStorage.setItem("token", t);
      }, token);
      return token;
    });
  },
});

export { expect };
