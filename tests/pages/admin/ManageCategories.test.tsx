import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Toaster } from "sonner";
import { describe, expect, it } from "vitest";
import ManageCategories from "../../../src/pages/admin/ManageCategories";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../utils/renderWithProviders";

describe("ManageCategories", () => {
  it("shows each category's image, or the default when it has none", async () => {
    server.use(
      http.get(api("/category"), () =>
        HttpResponse.json({
          success: true,
          data: [
            { id: "c1", name: "Beauty", image: "https://i.ibb.co/x/beauty.png" },
            { id: "c2", name: "Sports", image: null },
          ],
        }),
      ),
    );
    renderWithProviders(<ManageCategories />);

    expect(await screen.findByAltText("Beauty")).toHaveAttribute("src", "https://i.ibb.co/x/beauty.png");
    expect(screen.getByAltText("Sports")).toHaveAttribute("src", "/category/default.svg");
  });

  it("shows the server's message when a category cannot be deleted", async () => {
    const message = 'Cannot delete "Beauty": 2 products still use this category. Move or delete them first.';
    server.use(
      http.get(api("/category"), () =>
        HttpResponse.json({ success: true, data: [{ id: "c1", name: "Beauty", image: null }] }),
      ),
      http.delete(api("/category/c1"), () =>
        HttpResponse.json({ success: false, message, errorSources: [] }, { status: 409 }),
      ),
    );
    renderWithProviders(
      <>
        <Toaster />
        <ManageCategories />
      </>,
    );

    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));

    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByText("Beauty")).toBeInTheDocument();
  });
});
