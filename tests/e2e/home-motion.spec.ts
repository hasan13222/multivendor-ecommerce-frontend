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

test.describe("section titles", () => {
  test("slide in through full-title strips with the section glide, then rest as one heading", async ({ page, api }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    mockHome(api);
    await skipIntro(page);
    await page.goto("/");
    const hero = page.getByRole("heading", { level: 1, name: /Eco-friendly products/ });
    await expect(hero).toHaveAttribute("data-state", "in");
    // at rest: the real heading shows and the strips are gone
    await expect(hero.locator(".strip-reveal__strips")).toHaveCount(0);
    await expect(hero).not.toHaveAttribute("data-hide");

    const title = page.locator("#recommended");
    await expect(title).toHaveAttribute("data-state", "idle");
    await page.mouse.move(600, 400);
    await page.mouse.wheel(0, 100);

    // the hero title leaves with its section: its strips slide up, nothing fades
    await expect(hero).toHaveAttribute("data-state", "out");
    const strips = hero.locator(".strip-reveal__strip");
    expect(await strips.count()).toBeGreaterThanOrEqual(8);
    const frames = await hero.evaluate((h) =>
      h
        .querySelector(".strip-reveal__copy")!
        .getAnimations()
        .map((a) => (a.effect as KeyframeEffect).getKeyframes().map((k) => Object.keys(k).filter((p) => !["offset", "easing", "composite", "computedOffset"].includes(p))))
    );
    expect(frames.flat(2)).toEqual(["transform", "transform"]);
    await page.screenshot({ path: "test-results/strip-reveal-out.png" });

    // the next glide brings the products; their title stays hidden while the
    // section travels and only starts rising once it has come to rest
    await page.waitForTimeout(1400);
    // peeking in below the current section is not enough to play
    await expect(title).toHaveAttribute("data-state", "idle");
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(500);
    await expect(title).toHaveAttribute("data-state", "idle");
    await page.screenshot({ path: "test-results/strip-reveal-gliding.png" });
    // the moment it starts, the section is already in place and the strips are up
    const start = await page.waitForFunction(() => {
      const h = document.querySelector("#recommended");
      return h?.getAttribute("data-state") === "in" && h.querySelectorAll(".strip-reveal__strip").length;
    });
    expect(await start.jsonValue()).toBeGreaterThanOrEqual(8);
    expect(await sectionOffset(page, "recommended")).toBe(0);
    await page.screenshot({ path: "test-results/strip-reveal-mid.png" });
    await page.waitForTimeout(650);
    await page.screenshot({ path: "test-results/strip-reveal-in.png" });
    await expect(title.locator(".strip-reveal__strips")).toHaveCount(0, { timeout: 3000 });
    await expect(title).toBeVisible();
  });
});
