import { expect, makeProduct, ok, test, type MockApi } from "./fixtures";

const products = Array.from({ length: 12 }, (_, i) =>
  makeProduct({ id: `p-${i}`, name: `Product ${i}`, price: 10 + i }),
);

const mockHome = (api: MockApi) => {
  api.on("GET", "/category", ok([{ id: "cat-1", name: "Electronics" }]));
  api.on("GET", "/product", ok(products, { page: 1, total: products.length, limit: 12 }));
};

const skipIntro = (page: import("@playwright/test").Page) =>
  page.addInitScript(() => sessionStorage.setItem("ecohub-intro-seen", "1"));

// where a section's top should land after a glide: just under the sticky menu
const sectionOffset = (page: import("@playwright/test").Page, labelId: string) =>
  page.evaluate((id) => {
    const header = document.querySelector<HTMLElement>("body header")!;
    const section = document.querySelector(`section[aria-labelledby="${id}"]`)!;
    // + 0 turns -0 into 0
    return Math.round(section.getBoundingClientRect().top - (header.offsetHeight + 8)) + 0;
  }, labelId);

test.describe("home intro", () => {
  test("plays once per session, and any key skips it", async ({ page, api }) => {
    mockHome(api);
    await page.goto("/");
    const intro = page.locator(".intro");
    await expect(intro).toBeAttached();

    // the page underneath stays usable while it plays
    await page.getByRole("searchbox", { name: "Search products" }).fill("soap");
    await page.keyboard.press("Escape");
    await expect(intro).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: /Eco-friendly products/ })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: /Eco-friendly products/ })).toBeVisible();
    await expect(intro).toHaveCount(0);
  });

  test("finishes on its own and leaves the page untouched", async ({ page, api }) => {
    mockHome(api);
    await page.goto("/");
    await expect(page.locator(".intro")).toHaveCount(0, { timeout: 6000 });
    await expect(page.locator("html")).not.toHaveClass(/intro-drop-wait/);
    await expect(page.locator("body header")).not.toHaveAttribute("style", /opacity/);
  });

  test("does not play for visitors who ask for reduced motion", async ({ page, api }) => {
    mockHome(api);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1, name: /Eco-friendly products/ })).toBeVisible();
    await expect(page.locator(".intro")).toHaveCount(0);
  });

  test("does not play when the session starts on another page", async ({ page, api }) => {
    mockHome(api);
    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "Our Products" })).toBeVisible();
    await page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Home", exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: /Eco-friendly products/ })).toBeVisible();
    await expect(page.locator(".intro")).toHaveCount(0);
  });
});

test.describe("home section scrolling", () => {
  test("one wheel flick glides to the next section", async ({ page, api }) => {
    // tall enough that the hero fits; a taller hero first scrolls natively
    await page.setViewportSize({ width: 1440, height: 1000 });
    mockHome(api);
    await skipIntro(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Recommended For You" })).toBeAttached();
    await page.mouse.move(600, 400);

    await page.mouse.wheel(0, 100);
    await expect.poll(() => sectionOffset(page, "why-ecohub"), { timeout: 3000 }).toBe(0);
    // let the glide's momentum window close before the next flick
    await page.waitForTimeout(400);
    await page.mouse.wheel(0, 100);
    await expect.poll(() => sectionOffset(page, "recommended"), { timeout: 3000 }).toBe(0);

    await page.waitForTimeout(400);
    await page.keyboard.press("PageUp");
    await expect.poll(() => sectionOffset(page, "why-ecohub"), { timeout: 3000 }).toBe(0);
  });

  test("leaves the search box's keys alone", async ({ page, api }) => {
    mockHome(api);
    await skipIntro(page);
    await page.goto("/");
    const search = page.getByRole("searchbox", { name: "Search products" });
    await search.fill("soap");
    await search.press("ArrowDown");
    await search.press(" ");
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(search).toHaveValue("soap ");
  });

  test("scrolls natively under reduced motion", async ({ page, api }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    mockHome(api);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Recommended For You" })).toBeAttached();
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 100);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    expect(await page.evaluate(() => scrollY)).toBeLessThanOrEqual(120);
  });
});
