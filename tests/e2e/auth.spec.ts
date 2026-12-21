import { expect, makeToken, ok, test } from "./fixtures";

test.describe("login", () => {
  test("logs in, stores the tokens and returns to the home page", async ({ page, api }) => {
    const token = makeToken("Customer");
    api.on("POST", "/auth/login", ok({ user: { id: "u1" }, token, refreshToken: "refresh-1" }));

    await page.goto("/login");
    await page.locator('input[name="email"]').fill("customer@e2e.test");
    await page.locator('input[name="password"]').fill("secret");
    await page.getByRole("button", { name: "Submit" }).click();

    await expect(page).toHaveURL("/");
    const login = await api.waitFor("POST", "/auth/login");
    expect(login.body).toEqual({ email: "customer@e2e.test", password: "secret" });
    expect(await page.evaluate(() => localStorage.getItem("token"))).toBe(token);
    expect(await page.evaluate(() => localStorage.getItem("refreshToken"))).toBe("refresh-1");

    // The header swaps Login/Register for the user menu.
    await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Login", exact: true })).toHaveCount(0);
  });

  test("shows the server's error and stays on the page when login fails", async ({ page, api }) => {
    api.on("POST", "/auth/login", () => ({
      status: 500,
      body: { success: false, message: "Password not matched", errorSources: [] },
    }));

    await page.goto("/login");
    await page.locator('input[name="email"]').fill("customer@e2e.test");
    await page.locator('input[name="password"]').fill("wrong");
    await page.getByRole("button", { name: "Submit" }).click();

    await expect(page.getByText("Password not matched")).toBeVisible();
    await expect(page).toHaveURL("/login");
    expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();
  });

  test("requires email and password before calling the API", async ({ page, api }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: "Submit" }).click();

    await expect(page.getByText("This field is required")).toHaveCount(2);
    expect(api.requests.filter((r) => r.path === "/auth/login")).toHaveLength(0);
  });
});

test("registers a vendor and goes to the login page", async ({ page, api }) => {
  api.on("POST", "/auth/register", () => ({ status: 201, body: ok({ id: "new-user" }) }));

  await page.goto("/register");
  await page.locator('input[name="name"]').fill("Vera Vendor");
  await page.locator('select[name="role"]').selectOption("Vendor");
  await page.locator('input[name="email"]').fill("vera@e2e.test");
  await page.locator('input[name="password"]').fill("Stone#123");
  await page.locator('input[name="confirmPassword"]').fill("Stone#123");
  await page.getByRole("button", { name: "Submit" }).click();

  await expect(page).toHaveURL("/login");
  const register = await api.waitFor("POST", "/auth/register");
  expect(register.body).toEqual({ name: "Vera Vendor", role: "Vendor", email: "vera@e2e.test", password: "Stone#123" });
});

test("shows the server's error when registration fails", async ({ page, api }) => {
  api.on("POST", "/auth/register", () => ({
    status: 409,
    body: {
      success: false,
      message: "An account with this email already exists",
      errorSources: [{ path: "", message: "An account with this email already exists" }],
    },
  }));

  await page.goto("/register");
  await page.locator('input[name="name"]').fill("Vera Vendor");
  await page.locator('input[name="email"]').fill("vera@e2e.test");
  await page.locator('input[name="password"]').fill("Stone#123");
  await page.locator('input[name="confirmPassword"]').fill("Stone#123");
  await page.getByRole("button", { name: "Submit" }).click();

  await expect(page.getByText("An account with this email already exists")).toBeVisible();
  await expect(page).toHaveURL("/register");
});

test("logs out from the user menu", async ({ page, api, loginAs }) => {
  void api;
  await loginAs("Customer");
  await page.goto("/");

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Logout" }).click();

  await expect(page).toHaveURL("/login");
  expect(await page.evaluate(() => localStorage.getItem("token"))).toBeNull();

  // Still logged out after a full reload: protected pages bounce to /login.
  await page.goto("/my-order");
  await expect(page).toHaveURL("/login");
});
