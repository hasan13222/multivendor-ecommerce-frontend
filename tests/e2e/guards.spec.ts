import { expect, makeToken, ok, test } from "./fixtures";

// Every test uses the `api` fixture so dashboard pages get mocked (empty) data
// instead of calling the real backend.

test.describe("route guards in a real browser", () => {
  test("a visitor is sent to /login from a customer page", async ({ page, api }) => {
    void api;
    await page.goto("/my-order");
    await expect(page).toHaveURL("/login");
    await expect(page.getByRole("heading", { name: "Login" })).toBeVisible();
  });

  test("an expired token counts as logged out", async ({ page, api, loginAs }) => {
    void api;
    await loginAs("Customer", { expiresIn: -60 });
    await page.goto("/my-order");
    await expect(page).toHaveURL("/login");
  });

  test("a customer reaches their orders", async ({ page, api, loginAs }) => {
    void api;
    await loginAs("Customer");
    await page.goto("/my-order");
    await expect(page).toHaveURL("/my-order");
    await expect(page.getByRole("heading", { name: "My Order", exact: true })).toBeVisible();
  });

  test("a customer cannot open vendor or admin pages", async ({ page, api, loginAs }) => {
    void api;
    await loginAs("Customer");

    await page.goto("/manage-shop");
    await expect(page).toHaveURL("/login");

    await page.goto("/manage-users");
    await expect(page).toHaveURL("/login");
  });

  test("a vendor reaches Manage Shop but not admin pages", async ({ page, api, loginAs }) => {
    void api;
    await loginAs("Vendor");

    await page.goto("/manage-shop");
    await expect(page.getByRole("heading", { name: "My Shop Products" })).toBeVisible();

    await page.goto("/manage-users");
    await expect(page).toHaveURL("/login");
  });

  test("an admin reaches Manage Users", async ({ page, api, loginAs }) => {
    void api;
    await loginAs("Admin");
    await page.goto("/manage-users");
    await expect(page.getByRole("heading", { name: "Manage Users" })).toBeVisible();
  });

  test("a visitor is sent to /login from the vendor's shop orders", async ({ page, api }) => {
    void api;
    await page.goto("/my-shop-order");
    await expect(page).toHaveURL("/login", { timeout: 3_000 });
  });

  test("a customer can't open the vendor's shop pages", async ({ page, api, loginAs }) => {
    void api;
    await loginAs("Customer");
    for (const path of ["/my-shop-order", "/my-shop-order-to-deliver", "/my-shop-cancelled-order", "/my-shop-transaction"]) {
      await page.goto(path);
      await expect(page).toHaveURL("/login");
    }
  });

  test("a visitor is sent to /login from the dashboard and change-password", async ({ page, api }) => {
    void api;
    await page.goto("/dashboard");
    await expect(page).toHaveURL("/login");
    await page.goto("/change-password");
    await expect(page).toHaveURL("/login");
  });

  test("a corrupted token doesn't crash the site", async ({ page, api }) => {
    void api;
    await page.addInitScript(() => localStorage.setItem("token", "not-a-jwt"));
    await page.goto("/");
    await expect(page.getByRole("button", { name: "Login" }).first()).toBeVisible();
  });

  test("after logging in, the user lands on the page they asked for", async ({ page, api }) => {
    api.on("POST", "/auth/login", ok({ token: makeToken("Customer"), refreshToken: "r", user: {} }));
    await page.goto("/my-order");
    await expect(page).toHaveURL("/login");

    await page.getByLabel("Email").fill("c@e2e.test");
    await page.getByLabel("Password", { exact: true }).fill("secret-1");
    await page.getByRole("button", { name: "Submit" }).click();
    await expect(page).toHaveURL("/my-order");
  });
});
