import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import ManageShops from "../../../src/pages/admin/ManageShops";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../utils/renderWithProviders";

const shops = [
  { id: "s1", userId: "u1", name: "Good Shop", logo: null, status: "White" },
  { id: "s2", userId: "u2", name: "Bad Shop", logo: null, status: "Black" },
];

// Renders the page and returns the body sent when the given shop's button is clicked.
const clickStatusButton = async (shopId: string, buttonName: string) => {
  let sentBody: unknown;
  server.use(
    http.get(api("/shop"), () => HttpResponse.json({ success: true, data: shops })),
    http.patch(api(`/shop/change-shop-status/${shopId}`), async ({ request }) => {
      sentBody = await request.json();
      return HttpResponse.json({ success: true, data: { ...shops[0], id: shopId } });
    }),
  );
  renderWithProviders(<ManageShops />);

  await userEvent.click(await screen.findByRole("button", { name: buttonName }));
  await waitFor(() => expect(sentBody).toBeDefined());
  return sentBody;
};

describe("ManageShops", () => {
  it("blacklists a White shop by sending status Black", async () => {
    expect(await clickStatusButton("s1", "Blacklist")).toEqual({ status: "Black" });
  });

  it('unblocks a Black shop by sending "White" with the exact enum casing', async () => {
    expect(await clickStatusButton("s2", "Unblock")).toEqual({ status: "White" });
  });
});
