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
    // note the moment it starts: how many strips, and where its section is
    await page.evaluate(() => {
      const h = document.querySelector("#recommended")!;
      const header = document.querySelector<HTMLElement>("body header")!;
      const section = h.closest("section")!;
      const seen = new MutationObserver(() => {
        if (h.getAttribute("data-state") !== "in") return;
        seen.disconnect();
        (window as unknown as { titleStart: number[] }).titleStart = [
          h.querySelectorAll(".strip-reveal__strip").length,
          Math.round(section.getBoundingClientRect().top - (header.offsetHeight + 8)) + 0,
        ];
      });
      seen.observe(h, { attributes: true, childList: true, subtree: true });
    });
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(250);
    await expect(title).toHaveAttribute("data-state", "idle");
    await page.screenshot({ path: "test-results/strip-reveal-gliding.png" });
    // the moment it starts, the section is already in place and the strips are up
    const start = await page.waitForFunction(() => (window as unknown as { titleStart?: number[] }).titleStart);
    const [startStrips, offset] = (await start.jsonValue()) as number[];
    expect(startStrips).toBeGreaterThanOrEqual(8);
    // (the glide counts as arrived in its last few px of soft landing)
    expect(Math.abs(offset)).toBeLessThanOrEqual(4);
    await page.screenshot({ path: "test-results/strip-reveal-mid.png" });
    await page.waitForTimeout(650);
    await page.screenshot({ path: "test-results/strip-reveal-in.png" });
    await expect(title.locator(".strip-reveal__strips")).toHaveCount(0, { timeout: 3000 });
    await expect(title).toBeVisible();
  });
});

test.describe("section glide gestures", () => {
  test.beforeEach(async ({ page, api }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    mockHome(api);
    await skipIntro(page);
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Recommended For You" })).toBeAttached();
    await page.mouse.move(600, 400);
  });

  test("a flick the other way turns a running glide around", async ({ page }) => {
    await page.mouse.wheel(0, 100);
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(20);
    await page.mouse.wheel(0, -100);
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 3000 }).toBe(0);
  });

  test("trackpad momentum is swallowed, but a fresh flick inside it is not", async ({ page }) => {
    // a flick, then its momentum: ever smaller events, close together, for longer than the glide
    await page.mouse.wheel(0, 60);
    const start = Date.now();
    let delta = 50;
    while (Date.now() - start < 1500) {
      await page.mouse.wheel(0, Math.max(2, Math.round(delta)));
      delta *= 0.93;
      await page.waitForTimeout(25);
    }
    // momentum moved nothing past the first section
    expect(Math.abs(await sectionOffset(page, "why-ecohub"))).toBeLessThanOrEqual(1);
    // a new flick while the old momentum is still trickling in goes straight on
    await page.mouse.wheel(0, 70);
    await expect.poll(() => sectionOffset(page, "recommended"), { timeout: 2500 }).toBe(0);
  });
});

test.describe("section content", () => {
  // script animations only: product cards also run a CSS entrance on mount
  const revealAnimations = (el: Element) =>
    el.getAnimations().filter((a) => !(a instanceof CSSAnimation) && a.playState !== "finished");

  test("waits hidden while its section glides in, follows the title, and plays again on every visit", async ({ page, api }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    mockHome(api);
    await skipIntro(page);
    await page.goto("/");
    const cards = page.locator('section[aria-labelledby="recommended"] [data-reveal="card"]');
    await expect(cards).toHaveCount(4);
    // off screen: hidden, ready to play
    await expect(cards.first()).toHaveAttribute("data-reveal-hidden", "");
    // the hero's own content is shown
    await expect(page.locator(".hero p[data-reveal]")).not.toHaveAttribute("data-reveal-hidden", "");

    await page.mouse.move(600, 400);
    await page.keyboard.press("PageDown");
    await expect.poll(() => sectionOffset(page, "why-ecohub"), { timeout: 3000 }).toBe(0);
    await page.keyboard.press("PageDown");
    // still gliding: nothing has started
    await page.waitForTimeout(300);
    await expect(cards.first()).toHaveAttribute("data-reveal-hidden", "");

    await expect(page.locator("#recommended")).toHaveAttribute("data-state", "in");
    await expect(cards.first()).not.toHaveAttribute("data-reveal-hidden", "");
    // one after another, each 80-150ms after the last, the first once the title is under way
    const delays = await cards.evaluateAll((els) =>
      els.map((el) => {
        const a = el.getAnimations().find((x) => !(x instanceof CSSAnimation));
        return Number(a?.effect?.getTiming().delay ?? -1);
      })
    );
    expect(delays[0]).toBeGreaterThanOrEqual(150);
    delays.slice(1).forEach((d, i) => {
      expect(d - delays[i]).toBeGreaterThanOrEqual(80);
      expect(d - delays[i]).toBeLessThanOrEqual(150);
    });
    await page.screenshot({ path: "test-results/section-content-mid.png" });
    // at rest, fully there
    await expect.poll(() => cards.last().evaluate((el) => getComputedStyle(el).opacity), { timeout: 3000 }).toBe("1");
    await expect.poll(() => cards.last().evaluate(revealAnimations).then(() => true)).toBe(true);

    // back up to the top: the cards fade with their section as it leaves the
    // screen, and wait hidden (from the short band above, they stay in sight)
    await page.keyboard.press("PageUp");
    await expect.poll(() => sectionOffset(page, "why-ecohub"), { timeout: 3000 }).toBe(0);
    await expect(cards.first()).not.toHaveAttribute("data-reveal-hidden", "");
    await page.keyboard.press("PageUp");
    await expect.poll(() => page.evaluate(() => scrollY), { timeout: 3000 }).toBe(0);
    await expect(cards.first()).toHaveAttribute("data-reveal-hidden", "");
    // the hero's content came back in on the way up
    await expect(page.locator(".hero p[data-reveal]")).not.toHaveAttribute("data-reveal-hidden", "");

    // and down again: they play again
    await page.keyboard.press("PageDown");
    await expect.poll(() => sectionOffset(page, "why-ecohub"), { timeout: 3000 }).toBe(0);
    await page.keyboard.press("PageDown");
    await expect(cards.first()).not.toHaveAttribute("data-reveal-hidden", "", { timeout: 3000 });
    expect(await cards.first().evaluate((el) => el.getAnimations().some((a) => !(a instanceof CSSAnimation)))).toBe(true);
  });

  test("on a phone, scrolling stays native with a soft snap, and content still plays in", async ({ page, api }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    mockHome(api);
    await skipIntro(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/pool-snap/);
    const cards = page.locator('section[aria-labelledby="recommended"] [data-reveal="card"]');
    await expect(cards).toHaveCount(4);
    await expect(cards.first()).toHaveAttribute("data-reveal-hidden", "");
    await page.locator("#recommended").scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy(0, 200));
    await expect(cards.first()).not.toHaveAttribute("data-reveal-hidden", "");
    await expect.poll(() => cards.first().evaluate((el) => getComputedStyle(el).opacity), { timeout: 3000 }).toBe("1");
  });

  test("shows everything at once under reduced motion", async ({ page, api }) => {
    await page.setViewportSize({ width: 1440, height: 1000 });
    mockHome(api);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator('[data-reveal="card"]').first()).toBeAttached();
    await expect(page.locator("[data-reveal-hidden]")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveClass(/pool-snap/);
  });
});
