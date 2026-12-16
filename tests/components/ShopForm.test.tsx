import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Toaster } from "sonner";
import { afterEach, describe, expect, it, vi } from "vitest";
import ShopForm from "../../src/components/form/ShopForm";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { renderWithProviders } from "../utils/renderWithProviders";

const IMGBB = "https://api.imgbb.com/1/upload";

const renderForm = () => {
  const setShopModalOpen = vi.fn();
  renderWithProviders(
    <>
      <Toaster />
      <ShopForm setShopModalOpen={setShopModalOpen} />
    </>,
  );
  return { setShopModalOpen };
};

const nameInput = () => document.querySelector<HTMLInputElement>('input[name="name"]')!;
const logo = new File(["png"], "logo.png", { type: "image/png" });

/** No shop yet, so the form creates one; records the POSTed body. */
const captureCreate = () => {
  const sent: { body?: unknown } = {};
  server.use(
    http.get(api("/shop/shop/mine"), () => HttpResponse.json({ success: true, data: null })),
    http.post(api("/shop"), async ({ request }) => {
      sent.body = await request.json();
      return HttpResponse.json({ success: true, data: { id: "s1" } });
    }),
  );
  return sent;
};

afterEach(() => vi.unstubAllEnvs());

describe("ShopForm", () => {
  it("uploads the logo with the key from VITE_IMGBB_KEY and saves its URL", async () => {
    vi.stubEnv("VITE_IMGBB_KEY", "test-key");
    let key: string | null = null;
    server.use(
      http.post(IMGBB, ({ request }) => {
        key = new URL(request.url).searchParams.get("key");
        return HttpResponse.json({ data: { display_url: "https://i.ibb.co/l/logo.png" } });
      }),
    );
    const sent = captureCreate();
    const user = userEvent.setup();
    const { setShopModalOpen } = renderForm();

    await user.type(nameInput(), "TechNest");
    await user.upload(screen.getByLabelText("Shop Logo"), logo);
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(setShopModalOpen).toHaveBeenCalledWith(false));
    expect(key).toBe("test-key");
    expect(sent.body).toEqual({ name: "TechNest", description: "", logo: "https://i.ibb.co/l/logo.png" });
  });

  it("saves without calling imgbb when no logo is chosen", async () => {
    const sent = captureCreate();
    const user = userEvent.setup();
    const { setShopModalOpen } = renderForm();

    await user.type(nameInput(), "TechNest");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    await waitFor(() => expect(setShopModalOpen).toHaveBeenCalledWith(false));
    expect(sent.body).toEqual({ name: "TechNest", description: "" });
  });

  it("still saves the shop, with a warning, when the logo upload fails", async () => {
    vi.stubEnv("VITE_IMGBB_KEY", "test-key");
    server.use(http.post(IMGBB, () => HttpResponse.json({ error: "bad" }, { status: 400 })));
    const sent = captureCreate();
    const user = userEvent.setup();
    const { setShopModalOpen } = renderForm();

    await user.type(nameInput(), "TechNest");
    await user.upload(screen.getByLabelText("Shop Logo"), logo);
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText(/Image upload failed. Saving without the new logo./)).toBeInTheDocument();
    await waitFor(() => expect(setShopModalOpen).toHaveBeenCalledWith(false));
    expect(sent.body).toEqual({ name: "TechNest", description: "" });
  });
});
