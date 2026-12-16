import { expect, test } from "./fixtures";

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

  // Known gap (see CLAUDE.md): the vendor my-shop-* routes have no guard.
  // Remove test.fail once they are wrapped in VendorProtected.
  test("a visitor is sent to /login from the vendor's shop orders", async ({ page, api }) => {
    test.fail();
    void api;
    await page.goto("/my-shop-order");
    await expect(page).toHaveURL("/login", { timeout: 3_000 });
  });
});
