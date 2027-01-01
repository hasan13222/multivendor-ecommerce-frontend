import { expect, makeProduct, ok, test } from "./fixtures";

const products = Array.from({ length: 12 }, (_, i) =>
  makeProduct({ id: `p-${i}`, name: `Bamboo Brush ${i}`, price: 10 + i }),
);

test.beforeEach(async ({ page, api }) => {
  await page.addInitScript(() => sessionStorage.setItem("ecohub-intro-seen", "1"));
  api.on("GET", "/category", ok([{ id: "cat-1", name: "Kitchen" }]));
  api.on("GET", "/product", (_req, url) => {
    const limit = Number(url.searchParams.get("limit"));
    return { body: ok(products.slice(0, limit), { page: 1, total: products.length, limit }) };
  });
});

test("the orb unfolds into a pill by itself, folds back, and unfolds on hover", async ({ page }) => {
  await page.goto("/");
  const orb = page.getByRole("button", { name: "Ask Eco AI" });
  const width = async () => (await orb.boundingBox())!.width;
  await expect.poll(width).toBeLessThan(70);
  await expect.poll(width, { timeout: 8000 }).toBeGreaterThan(150);
  await expect.poll(width, { timeout: 8000 }).toBeLessThan(70);
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await orb.hover();
  await expect.poll(width).toBeGreaterThan(150);
});

test("the hero search hands its text to Eco AI", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Search products" }).fill("brush under $30");
  await page.getByRole("button", { name: "Ask AI" }).click();
  const chat = page.getByRole("dialog", { name: "Eco AI" });
  await expect(chat.getByRole("link", { name: /Bamboo Brush 0/ })).toBeVisible();
  await expect(chat.getByRole("textbox")).toBeFocused();

  // scrolling over the chat leaves the page's section glide alone
  // (clicking the animated button above may itself have scrolled the page a little)
  await chat.getByRole("log").hover();
  const before = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.scrollY)).toBe(before);

  await page.keyboard.press("Escape");
  await expect(chat).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ask AI" })).toBeFocused();
});

test("scrolling over a short conversation leaves the page alone", async ({ page }) => {
  await page.goto("/products");
  await page.getByRole("button", { name: "Ask Eco AI" }).click();
  await page.getByRole("log", { name: "Conversation" }).hover();
  await page.mouse.wheel(0, 300);
  await page.waitForTimeout(400);
  expect(await page.evaluate(() => window.scrollY)).toBe(0);
});
