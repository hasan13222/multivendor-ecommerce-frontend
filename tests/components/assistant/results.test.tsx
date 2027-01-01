import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it } from "vitest";
import { call, mockAgent, openStream, say, step, type TChatRequest } from "../../mocks/agent";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { card, HAMMER, LOTION, makeCatalog, mockShop, openChat, SOAP } from "./helpers";

afterEach(() => sessionStorage.clear());

const catalog = makeCatalog();
const found = (products: object[], total = products.length, filters = {}) => ({ products, total, filters });
const search = (output: unknown) => [...step(...call("searchProducts", {}, output)), ...step(...say("Here you go."))];
const inChat = (text: string) => within(screen.getByRole("log")).findByText(text);
const done = () => inChat("Here you go.");

describe("product cards", () => {
  it("show price, stock and a link, and stand in for a missing or broken image", async () => {
    mockAgent(search(found([{ ...card(catalog[LOTION]), rating: 4.5, reviewCount: 2 }, card(catalog[SOAP])])));
    const { ask } = await openChat();
    await ask("lotion");
    const [lotion, soap] = await screen.findAllByRole("listitem");
    expect(within(lotion).getByRole("link", { name: "Body Lotion" })).toHaveAttribute("href", `/products/${LOTION}`);
    expect(lotion).toHaveTextContent("$12");
    expect(lotion).toHaveTextContent("5 in stock");
    expect(lotion).toHaveTextContent("Rated 4.5");
    expect(within(soap).getByTestId("image-placeholder")).toBeInTheDocument();
    expect(within(lotion).queryByTestId("image-placeholder")).not.toBeInTheDocument();
    fireEvent.error(lotion.querySelector("img")!);
    expect(within(lotion).getByTestId("image-placeholder")).toBeInTheDocument();
  });

  it("say what is happening while the search runs", async () => {
    const stream = openStream();
    mockAgent(() => stream.response);
    const { ask } = await openChat();
    await ask("lotion");
    stream.send({ type: "start" }, { type: "start-step" }, ...call("searchProducts", {}, undefined, "s1"));
    expect(await screen.findByText("Looking through the shops…")).toBeInTheDocument();
    stream.send({ type: "tool-output-error", toolCallId: "s1", errorText: "failed" });
    expect(await screen.findByText("That step didn’t work.")).toBeInTheDocument();
    stream.close();
  });

  it("say when nothing matched, and hide a first try that a later search replaced", async () => {
    mockAgent(search(found([])), [
      ...step(...call("searchProducts", { searchTerm: "golden lotion" }, found([]))),
      ...search(found([card(catalog[LOTION])])),
    ]);
    const { ask } = await openChat();
    await ask("unicorn");
    expect(await screen.findByText("No matching products.")).toBeInTheDocument();
    await done();
    await ask("golden lotion");
    expect(await screen.findByRole("link", { name: "Body Lotion" })).toBeInTheDocument();
    expect(screen.getAllByText("No matching products.")).toHaveLength(1);
  });

  it("draw nothing from a result that isn't shaped as agreed", async () => {
    mockAgent(search({ items: [] }));
    const { ask } = await openChat();
    await ask("lotion");
    await done();
    expect(screen.queryByRole("list", { name: "Products" })).not.toBeInTheDocument();
  });

  it("add one unit without the model, and follow the cart's rules", async () => {
    const live = mockShop();
    const requests = mockAgent(
      search(found([card(catalog[LOTION]), card(catalog[HAMMER]), { ...card(catalog[SOAP]), stock: 0 }])),
    );
    const { ask, user, cart } = await openChat();
    await ask("things");
    expect(await screen.findByRole("button", { name: "Olive Soap is out of stock" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Add Body Lotion to cart" }));
    await waitFor(() => expect(cart()).toEqual([[LOTION, 1]]));
    // another shop's product asks first
    await user.click(await screen.findByRole("button", { name: "Add Claw Hammer to cart" }));
    await user.click(await screen.findByRole("button", { name: "Keep my cart" }));
    expect(cart()).toEqual([[LOTION, 1]]);
    await user.click(screen.getByRole("button", { name: "Add Claw Hammer to cart" }));
    await user.click(await screen.findByRole("button", { name: "Replace cart" }));
    await waitFor(() => expect(cart()).toEqual([[HAMMER, 1]]));
    // stock counts as it is now, not as the card says
    await user.click(screen.getByRole("link", { name: "go /cart" }));
    live[LOTION].stock = 0;
    await user.click(screen.getByRole("button", { name: "Add Body Lotion to cart" }));
    await waitFor(() => expect(screen.getByRole("button", { name: "Add Body Lotion to cart" })).toBeEnabled());
    expect(cart()).toEqual([[HAMMER, 1]]);
    expect(requests).toHaveLength(1);
  });

  it("'See all' opens the product page with the same filters", async () => {
    mockAgent(search(found([card(catalog[LOTION])], 12, { searchTerm: "lotion", category: "Care", maxPrice: 20, sort: "price_asc" })));
    const { ask, user, store, path } = await openChat();
    await ask("lotion");
    await user.click(await screen.findByRole("button", { name: "See all 12" }));
    expect(path()).toBe("/products");
    expect(store.getState().productQuery).toMatchObject({
      searchTerm: "lotion",
      category: "Care",
      minPrice: 0,
      maxPrice: 20,
      sort: "price_asc",
      page: 1,
    });
  });
});

describe("other results", () => {
  it("compares products in a table that the keyboard can scroll", async () => {
    const products = [LOTION, SOAP].map((id) => ({ ...card(catalog[id]), shopName: "Glow Shop" }));
    mockAgent([...step(...call("compareProducts", {}, { products })), ...step(...say("Here you go."))]);
    const { ask, user } = await openChat();
    await ask("compare");
    await done();
    const region = screen.getByRole("region", { name: "Product comparison" });
    expect(within(region).getByRole("columnheader", { name: /Body Lotion/ })).toBeInTheDocument();
    expect(within(region).getByRole("row", { name: /Price/ })).toHaveTextContent("$12$4");
    expect(within(region).getByRole("row", { name: /Rating/ })).toHaveTextContent("No reviews");
    region.focus();
    expect(region).toHaveFocus();
    await user.tab();
    expect(within(region).getByRole("link", { name: "Body Lotion" })).toHaveFocus();
  });

  it("shows a product's details and a shop", async () => {
    const shop = { id: "glow", name: "Glow Shop", logo: null, description: "Skincare", productCount: 1, followerCount: 3 };
    mockAgent([
      ...step(
        ...call("getProductDetails", {}, {
          product: { ...card(catalog[LOTION]), shopName: "Glow Shop", description: "Light <b>lotion</b>" },
        }),
        ...call("getShopDetails", {}, { shop }),
      ),
      ...step(...say("Here you go.")),
    ]);
    const { ask } = await openChat();
    await ask("tell me more");
    await done();
    expect(screen.getByText("Light <b>lotion</b>")).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "Glow Shop" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/products/shop/glow", "/products/shop/glow"]);
    expect(screen.getByText("1 product, 3 followers")).toBeInTheDocument();
  });
});

describe("openPage", () => {
  const open = (input: object) => step(...call("openPage", input, undefined, "open"));
  const outputOf = (request: TChatRequest) =>
    request.messages[1].parts.find((part) => part.toolCallId === "open")?.output;

  it.each([
    [{ page: "product", id: LOTION }, `/products/${LOTION}`],
    [{ page: "shop", id: "glow" }, "/products/shop/glow"],
    [{ page: "products", searchTerm: "soap" }, "/products"],
    [{ page: "cart" }, "/cart"],
    [{ page: "shops" }, "/shops"],
    [{ page: "checkout" }, "/checkout"],
  ])("opens %o", async (input, expected) => {
    const requests = mockAgent(open(input), step(...say("Done.")));
    const { ask, path } = await openChat();
    await ask("open it");
    await waitFor(() => expect(path()).toBe(expected));
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(outputOf(requests[1])).toEqual({ status: "opened", page: input.page });
  });

  it.each([
    [{ page: "dashboard" }, "invalid_page"],
    [{ page: "https://evil.example" }, "invalid_page"],
    [{ page: "product" }, "invalid_id"],
    [{ page: "product", id: "../checkout" }, "invalid_id"],
    [{ page: "shop", id: "a/b?c" }, "invalid_id"],
    [{ page: "shop", id: 7 }, "invalid_id"],
  ])("refuses %o", async (input, error) => {
    const requests = mockAgent(open(input), step(...say("I can't.")));
    const { ask, path } = await openChat();
    await ask("open it");
    await inChat("I can't.");
    expect(path()).toBe("/");
    expect(outputOf(requests[1])).toMatchObject({ error });
  });
});

it("keeps working when the category list can't be loaded", async () => {
  server.use(http.get(api("/category"), () => new HttpResponse(null, { status: 500 })));
  await openChat();
  expect(screen.getByRole("button", { name: "Popular products" })).toBeInTheDocument();
});
