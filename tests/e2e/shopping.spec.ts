import { expect, makeProduct, ok, test, type MockApi, type TMockProduct } from "./fixtures";

const phone = makeProduct({ id: "p-phone", name: "Smart Phone", price: 200, stock: 5 });
const laptop = makeProduct({ id: "p-laptop", name: "Laptop Pro", price: 1000 });
const novel = makeProduct({
  id: "p-novel",
  name: "Mystery Novel",
  price: 20,
  category: { id: "cat-2", name: "Books" },
});
const catalog = [phone, laptop, novel];

/** A small fake catalog that honours searchTerm, category and the cart lookup. */
const mockCatalog = (api: MockApi, products: TMockProduct[] = catalog) => {
  api.on("GET", "/category", ok([{ id: "cat-1", name: "Electronics" }, { id: "cat-2", name: "Books" }]));
  api.on("GET", "/product", (_req, url) => {
    const term = (url.searchParams.get("searchTerm") ?? "").toLowerCase();
    const category = url.searchParams.get("category") ?? "";
    const found = products.filter(
      (p) => p.name.toLowerCase().includes(term) && (!category || p.category.name === category),
    );
    return { body: ok(found, { page: 1, total: found.length, limit: 6 }) };
  });
  api.on("POST", "/product/cart", (req) => {
    const ids = (req.postDataJSON() ?? []) as string[];
    return { body: ok(products.filter((p) => ids.includes(p.id))) };
  });
  for (const p of products) {
    api.on("GET", `/product/${p.id}`, ok(p));
    api.on("GET", `/review/${p.id}`, ok([]));
  }
};

test.describe("browsing products", () => {
  test("lists products from the API", async ({ page, api }) => {
    mockCatalog(api);
    await page.goto("/products");

    await expect(page.getByRole("heading", { name: "Our Products" })).toBeVisible();
    for (const p of catalog) {
      await expect(page.getByRole("heading", { name: p.name })).toBeVisible();
    }
    await expect(page.getByText("$1000")).toBeVisible();
  });

  test("searches by product name", async ({ page, api }) => {
    mockCatalog(api);
    await page.goto("/products");
    await expect(page.getByRole("heading", { name: "Smart Phone" })).toBeVisible();

    const search = page.getByRole("searchbox", { name: "Search products" });
    await search.fill("laptop");
    await search.press("Enter");

    await expect(page.getByRole("heading", { name: "Laptop Pro" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Smart Phone" })).toHaveCount(0);
    await api.waitFor("GET", "/product");
    expect(api.requests.some((r) => r.url.searchParams.get("searchTerm") === "laptop")).toBe(true);

    // the search shows as a chip; removing it brings every product back
    await page.getByRole("button", { name: "Remove filter: search laptop" }).click();
    await expect(page.getByRole("heading", { name: "Smart Phone" })).toBeVisible();
    await expect(search).toHaveValue("");
  });

  test("searches from the home page and lands on the results", async ({ page, api }) => {
    mockCatalog(api);
    await page.goto("/");

    await page.getByRole("searchbox", { name: "Search products" }).fill("laptop");
    await page.getByRole("button", { name: "Search", exact: true }).click();

    await expect(page).toHaveURL("/products");
    await expect(page.getByRole("heading", { name: "Laptop Pro" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Smart Phone" })).toHaveCount(0);
    // the term carries over into the search box
    await expect(page.getByRole("searchbox", { name: "Search products" })).toHaveValue("laptop");
  });

  test("shows a message when nothing matches",async ({ page, api }) => {
    mockCatalog(api, []);
    await page.goto("/products");
    await expect(page.getByText("No Product Found")).toBeVisible();
  });

  test("shows an error with a retry, not an empty store, when products fail to load", async ({ page, api }) => {
    mockCatalog(api);
    let failing = true;
    api.on("GET", "/product", () =>
      failing
        ? { status: 500, body: { success: false, message: "Server is down" } }
        : { body: ok([phone], { page: 1, total: 1, limit: 6 }) },
    );
    await page.goto("/products");

    await expect(page.getByText("We couldn't load the products.")).toBeVisible();
    await expect(page.getByText("No Product Found")).toHaveCount(0);

    failing = false;
    await page.getByRole("button", { name: "Try again" }).click();
    await expect(page.getByRole("heading", { name: "Smart Phone" })).toBeVisible();
  });

  test("opens a product's details from its card", async ({ page, api }) => {
    mockCatalog(api);
    await page.goto("/products");

    const card = page.locator(".card").filter({ hasText: "Smart Phone" });
    await card.getByRole("link", { name: "View details for Smart Phone" }).click();

    await expect(page).toHaveURL(`/products/${phone.id}`);
    await expect(page.getByText("Availability: 5 in Stock")).toBeVisible();
    await expect(page.getByRole("link", { name: "Gadget Shop" })).toBeVisible();
    await expect(page.getByText("No Review found for the product")).toBeVisible();
  });

  test("the product page stacks on a phone screen", async ({ page, api }) => {
    mockCatalog(api);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/products/${phone.id}`);
    await expect(page.getByText("Availability: 5 in Stock")).toBeVisible();

    // Image on top at full width, details and the buy button below it,
    // rather than two squeezed columns side by side.
    const image = (await page.locator(".singleProduct .big img").boundingBox())!;
    const buy = (await page.getByRole("button", { name: "ADD TO CART" }).boundingBox())!;
    expect(image.width).toBeGreaterThan(300);
    expect(buy.y).toBeGreaterThan(image.y + image.height);
  });

  test("a chosen thumbnail flies into the main image and the old one takes its place", async ({ page, api }) => {
    const lamp = makeProduct({
      id: "p-lamp",
      name: "Desk Lamp",
      images: ["/store.png", "/customer.png", "/discount.jpg", "/newsletter.jpg"],
    });
    mockCatalog(api, [lamp]);
    await page.goto(`/products/${lamp.id}`);

    const main = page.locator(".singleProduct .big img");
    const thumb = page.getByRole("button", { name: "Desk Lamp, view 3" });
    await expect(main).toHaveAttribute("src", "/store.png");
    const bigBox = page.locator(".singleProduct .big");
    // in page coordinates, so scrolling to the thumbnail does not count
    const place = () =>
      bigBox.evaluate((el) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height };
      });
    await thumb.scrollIntoViewIfNeeded();
    const before = await place();

    await thumb.click();
    // mid-flight: two stand-ins over the page, the real images hidden under them
    await expect(page.locator("[data-gallery-flight]")).toHaveCount(2);
    await expect(page.locator(".singleProduct .stone-shadow")).toHaveClass(/invisible/);

    await expect(page.locator("[data-gallery-flight]")).toHaveCount(0);
    await expect(main).toHaveAttribute("src", "/discount.jpg");
    await expect(page.getByRole("button", { name: "Desk Lamp, view 1" })).toBeVisible();
    // nothing moved: the swap is only of pictures, not of layout
    expect(await place()).toEqual(before);
  });
});

test.describe("cart and checkout", () => {
  test("adds a product to the cart and works out the totals", async ({ page, api }) => {
    mockCatalog(api);
    await page.goto(`/products/${phone.id}`);
    await expect(page.getByText("Availability: 5 in Stock")).toBeVisible();

    await page.locator(".addToCart input").fill("2");
    await page.getByRole("button", { name: "ADD TO CART" }).click();
    await expect(page.getByText("The Item added to the cart")).toBeVisible();
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("cartItems") ?? "[]"))).toEqual([
      { productId: phone.id, qty: 2 },
    ]);

    // Adding the same product again is refused.
    await page.getByRole("button", { name: "ADD TO CART" }).click();
    await expect(page.getByText("The Item is Already In Your Cart")).toBeVisible();

    // Reload on /cart to check the cart is restored from localStorage.
    await page.goto("/cart");
    const row = page.locator(`tr#${phone.id}`);
    await expect(row).toContainText("Smart Phone");
    await expect(row).toContainText("400");

    const summary = page.locator(".price_details");
    await expect(summary).toContainText("Subtotal$400");
    await expect(summary).toContainText("Vat (15%)$60.00");
    await expect(summary).toContainText("Total$460.00");

    await row.getByRole("button", { name: "Increase quantity of Smart Phone" }).click();
    await expect(summary).toContainText("Subtotal$600");
    await expect(summary).toContainText("Total$690.00");

    await row.getByRole("button", { name: "Decrease quantity of Smart Phone" }).click();
    await expect(summary).toContainText("Subtotal$400");
  });

  test("flags an item when the quantity is more than the stock", async ({ page, api }) => {
    mockCatalog(api);
    await page.addInitScript((id) => {
      localStorage.setItem("cartItems", JSON.stringify([{ productId: id, qty: 5 }]));
    }, phone.id);
    await page.goto("/cart");

    const row = page.locator(`tr#${phone.id}`);
    await expect(row).toContainText("Smart Phone");
    await row.getByRole("button", { name: "Increase quantity of Smart Phone" }).click();

    await expect(row.getByText("The Item is stock out")).toBeVisible();
    await expect(page.getByRole("button", { name: "Proceed to Checkout" })).toBeDisabled();
  });

  test("removes an item from the cart", async ({ page, api }) => {
    mockCatalog(api);
    await page.addInitScript((id) => {
      if (sessionStorage.getItem("cart-seeded")) return;
      sessionStorage.setItem("cart-seeded", "1");
      localStorage.setItem("cartItems", JSON.stringify([{ productId: id, qty: 1 }]));
    }, novel.id);
    await page.goto("/cart");
    await expect(page.locator(`tr#${novel.id}`)).toContainText("Mystery Novel");

    await page.locator(`tr#${novel.id}`).getByRole("button", { name: "Remove Mystery Novel from cart" }).click();

    await expect(page.getByText("You have no products in your cart.")).toBeVisible();
    expect(await page.evaluate(() => localStorage.getItem("cartItems"))).toBe("[]");
  });

  test("checkout asks a visitor to log in", async ({ page, api }) => {
    mockCatalog(api);
    await page.addInitScript((id) => {
      localStorage.setItem("cartItems", JSON.stringify([{ productId: id, qty: 1 }]));
    }, novel.id);
    await page.goto("/cart");

    await page.getByRole("button", { name: "Proceed to Checkout" }).click();
    await expect(page).toHaveURL("/login");
  });

  test("a logged-in customer reaches the checkout form", async ({ page, api, loginAs }) => {
    mockCatalog(api);
    await loginAs("Customer");
    await page.addInitScript((id) => {
      localStorage.setItem("cartItems", JSON.stringify([{ productId: id, qty: 1 }]));
    }, novel.id);
    await page.goto("/cart");

    await page.getByRole("button", { name: "Proceed to Checkout" }).click();
    await expect(page).toHaveURL("/checkout");
    await expect(page.getByRole("heading", { name: "Checkout" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Billing Details" })).toBeVisible();
  });

  test("checkout shows the server's totals and sends only products and quantities", async ({ page, api, loginAs }) => {
    mockCatalog(api);
    api.on("POST", "/order/quote", (req) => {
      const body = req.postDataJSON() as { couponCode?: string };
      const discount = body.couponCode === "B71" ? 5 : 0;
      return { body: ok({ items: [], subtotal: 15, vat: 2.25, discount, total: 17.25 - discount, couponCode: body.couponCode ?? null }) };
    });
    await loginAs("Customer");
    await page.addInitScript((id) => {
      localStorage.setItem("cartItems", JSON.stringify([{ productId: id, qty: 1 }]));
    }, novel.id);
    await page.goto("/checkout");

    const summary = page.locator(".order-summary");
    await expect(summary).toContainText("Total$17.25");

    await page.getByPlaceholder("Coupon code").fill("B71");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(summary).toContainText("Discount-$5.00");
    await expect(summary).toContainText("Total$12.25");

    const quote = api.requests.filter((r) => r.path === "/order/quote").at(-1);
    expect(quote?.body).toEqual({ items: [{ productId: novel.id, qty: 1 }], couponCode: "B71" });
  });
});
