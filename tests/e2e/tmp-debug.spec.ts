import { makeProduct, ok, test } from "./fixtures";
const products = Array.from({ length: 12 }, (_, i) => makeProduct({ id: `p-${i}`, name: `Product ${i}`, price: 10 + i }));
test("debug", async ({ page, api }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  api.on("GET", "/category", ok([{ id: "cat-1", name: "Electronics" }]));
  api.on("GET", "/product", ok(products, { page: 1, total: 12, limit: 12 }));
  await page.addInitScript(() => sessionStorage.setItem("ecohub-intro-seen", "1"));
  await page.goto("/");
  await page.getByRole("heading", { name: "Recommended For You" }).waitFor({ state: "attached" });
  await page.evaluate(() => {
    (window as unknown as { log: string[] }).log = [];
    const log = (window as unknown as { log: string[] }).log;
    window.addEventListener("wheel", (e) => log.push(`w ${e.deltaY} t${Math.round(e.timeStamp)} c${e.cancelable} p${e.defaultPrevented} y${Math.round(scrollY)}`), { passive: true });
    window.addEventListener("pool:glide", (e) => log.push(`glide ${JSON.stringify((e as CustomEvent).detail)} y${Math.round(scrollY)}`));
    window.addEventListener("pool:settle", () => log.push(`settle y${Math.round(scrollY)}`));
  });
  await page.mouse.move(600, 400);
  await page.mouse.wheel(0, 60);
  const start = Date.now();
  let delta = 50;
  while (Date.now() - start < 1500) {
    await page.mouse.wheel(0, Math.max(2, Math.round(delta)));
    delta *= 0.93;
    await page.waitForTimeout(25);
  }
  console.log((await page.evaluate(() => (window as unknown as { log: string[] }).log)).join("\n"));
});
