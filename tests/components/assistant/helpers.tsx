import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import EcoAssistant from "../../../src/components/assistant/EcoAssistant";
import { setCart } from "../../../src/redux/features/cart/cartSlice";
import type { TCartItem } from "../../../src/utils/cartRules";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { makeStore, renderWithProviders } from "../../utils/renderWithProviders";
import Where from "./Where";

export const LOTION = "11111111-1111-4111-8111-111111111111"; // also linked in Where.tsx
export const SOAP = "22222222-2222-4222-8222-222222222222";
export const HAMMER = "33333333-3333-4333-8333-333333333333";

export type TShopProduct = { id: string; name: string; price: number; stock: number; shopId: string; images: string[] };

export const makeCatalog = (): Record<string, TShopProduct> => ({
  [LOTION]: { id: LOTION, name: "Body Lotion", price: 12, stock: 5, shopId: "glow", images: ["/l.png"] },
  [SOAP]: { id: SOAP, name: "Olive Soap", price: 4, stock: 9, shopId: "glow", images: [] },
  [HAMMER]: { id: HAMMER, name: "Claw Hammer", price: 20, stock: 3, shopId: "forge", images: [] },
});

/** What the model's search result says about a product. */
export const card = ({ id, name, price, stock, shopId, images }: TShopProduct) => ({
  id,
  name,
  price,
  stock,
  shopId,
  image: images[0] ?? null,
  category: "Care",
  rating: null,
  reviewCount: 0,
});

/** The shop's own endpoints, answering from a catalog the test can change. */
export const mockShop = (catalog = makeCatalog()) => {
  server.use(
    http.get(api("/product/:id"), ({ params }) => {
      const product = catalog[String(params.id)];
      return product
        ? HttpResponse.json({ success: true, data: product })
        : HttpResponse.json({ success: false, message: "Not found" }, { status: 404 });
    }),
    http.post(api("/product/cart"), async ({ request }) => {
      const ids = (await request.json()) as string[];
      return HttpResponse.json({ success: true, data: ids.map((id) => catalog[id]).filter(Boolean) });
    }),
  );
  return catalog;
};

type TChatOptions = { route?: string; cart?: TCartItem[]; extra?: React.ReactNode };

/** The assistant beside a page that says where we are, as in MainLayout, with the chat open. */
export const openChat = async ({ route = "/", cart = [], extra }: TChatOptions = {}) => {
  sessionStorage.setItem("ecohub-intro-seen", "1");
  const store = makeStore();
  if (cart.length > 0) localStorage.setItem("cartItems", JSON.stringify(cart));
  store.dispatch(setCart(cart));
  const user = userEvent.setup();
  renderWithProviders(
    <>
      <Where />
      {extra}
      <EcoAssistant />
    </>,
    { store, route, path: "*" },
  );
  await user.click(screen.getByRole("button", { name: "Ask Eco AI" }));
  const input = await screen.findByRole("textbox", { name: "Ask Eco AI anything" });
  return {
    store,
    user,
    input,
    ask: async (text: string) => {
      await user.type(input, `${text}{Enter}`);
    },
    cart: () => {
      const items = store.getState().cart.cartItems as TCartItem[];
      const stored = JSON.parse(localStorage.getItem("cartItems") ?? "[]");
      if (JSON.stringify(items) !== JSON.stringify(stored)) throw new Error("Redux and localStorage differ");
      return items.map(({ productId, qty }) => [productId, qty]);
    },
    path: () => screen.getByTestId("path").textContent,
  };
};
