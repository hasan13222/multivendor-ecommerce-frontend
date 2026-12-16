import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Toaster } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CategoryForm from "../../src/components/form/CategoryForm";
import type { TCategory } from "../../src/types/categoryType";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { renderWithProviders } from "../utils/renderWithProviders";

const IMGBB = "https://api.imgbb.com/1/upload";

const renderForm = (props: { formMode: "add" | "update"; category?: TCategory }) => {
  const setCatModalOpen = vi.fn();
  renderWithProviders(
    <>
      <Toaster />
      <CategoryForm {...props} setCatModalOpen={setCatModalOpen} />
    </>,
  );
  return { setCatModalOpen };
};

const nameInput = () => screen.getByLabelText("Category Name");
const urlInput = () => screen.getByLabelText("or paste an image URL");
const fileInput = () => screen.getByLabelText<HTMLInputElement>("Category Image");
const submit = () => screen.getByRole("button", { name: "Submit" });

beforeEach(() => {
  // jsdom has no object URLs; the form uses them for the upload preview.
  URL.createObjectURL = vi.fn(() => "blob:preview");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => vi.unstubAllEnvs());

describe("CategoryForm", () => {
  it("creates a category with a pasted image URL", async () => {
    let body: unknown;
    server.use(
      http.post(api("/category"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { id: "c9" } });
      }),
    );
    const user = userEvent.setup();
    const { setCatModalOpen } = renderForm({ formMode: "add" });

    await user.type(nameInput(), "Beauty");
    await user.type(urlInput(), "https://i.ibb.co/x/beauty.png");
    expect(screen.getByAltText("Category image preview")).toHaveAttribute("src", "https://i.ibb.co/x/beauty.png");
    await user.click(submit());

    await waitFor(() => expect(setCatModalOpen).toHaveBeenCalledWith(false));
    expect(body).toEqual({ name: "Beauty", image: "https://i.ibb.co/x/beauty.png" });
  });

  it("creates a category without an image", async () => {
    let body: unknown;
    server.use(
      http.post(api("/category"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { id: "c9" } });
      }),
    );
    const user = userEvent.setup();
    const { setCatModalOpen } = renderForm({ formMode: "add" });

    await user.type(nameInput(), "Sports");
    await user.click(submit());

    await waitFor(() => expect(setCatModalOpen).toHaveBeenCalledWith(false));
    expect(body).toEqual({ name: "Sports" });
  });

  it("uploads a chosen file to imgbb and saves its URL", async () => {
    vi.stubEnv("VITE_IMGBB_KEY", "test-key");
    let imgbbKey: string | null = null;
    let body: unknown;
    server.use(
      http.post(IMGBB, ({ request }) => {
        imgbbKey = new URL(request.url).searchParams.get("key");
        return HttpResponse.json({ data: { display_url: "https://i.ibb.co/up/toys.png" } });
      }),
      http.post(api("/category"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { id: "c9" } });
      }),
    );
    const user = userEvent.setup();
    const { setCatModalOpen } = renderForm({ formMode: "add" });

    await user.type(nameInput(), "Toys");
    await user.upload(fileInput(), new File(["png"], "toys.png", { type: "image/png" }));
    expect(screen.getByAltText("Category image preview")).toHaveAttribute("src", "blob:preview");
    await user.click(submit());

    await waitFor(() => expect(setCatModalOpen).toHaveBeenCalledWith(false));
    expect(imgbbKey).toBe("test-key");
    expect(body).toEqual({ name: "Toys", image: "https://i.ibb.co/up/toys.png" });
  });

  it("does not save when a file is chosen but upload is not configured", async () => {
    vi.stubEnv("VITE_IMGBB_KEY", "");
    const post = vi.fn();
    server.use(
      http.post(api("/category"), () => {
        post();
        return HttpResponse.json({ success: true, data: {} });
      }),
    );
    const user = userEvent.setup();
    const { setCatModalOpen } = renderForm({ formMode: "add" });

    await user.type(nameInput(), "Toys");
    await user.upload(fileInput(), new File(["png"], "toys.png", { type: "image/png" }));
    await user.click(submit());

    expect(await screen.findByText(/VITE_IMGBB_KEY is missing/)).toBeInTheDocument();
    expect(post).not.toHaveBeenCalled();
    expect(setCatModalOpen).not.toHaveBeenCalled();
  });

  it("starts from the edited category and can remove its image", async () => {
    let body: unknown;
    server.use(
      http.patch(api("/category/c1"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { id: "c1" } });
      }),
    );
    const user = userEvent.setup();
    const { setCatModalOpen } = renderForm({
      formMode: "update",
      category: { id: "c1", name: "Electronics", image: "https://i.ibb.co/x/old.png" },
    });

    expect(nameInput()).toHaveValue("Electronics");
    expect(urlInput()).toHaveValue("https://i.ibb.co/x/old.png");
    await user.click(screen.getByRole("button", { name: "Remove image" }));
    expect(screen.queryByAltText("Category image preview")).not.toBeInTheDocument();
    await user.click(submit());

    await waitFor(() => expect(setCatModalOpen).toHaveBeenCalledWith(false));
    expect(body).toEqual({ name: "Electronics", image: null });
  });

  it("shows the server message and stays open when saving fails", async () => {
    server.use(
      http.patch(api("/category/c1"), () =>
        HttpResponse.json({ success: false, message: "Image must be a valid URL" }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    const { setCatModalOpen } = renderForm({ formMode: "update", category: { id: "c1", name: "Electronics" } });

    await user.click(submit());

    expect(await screen.findByText("Image must be a valid URL")).toBeInTheDocument();
    expect(setCatModalOpen).not.toHaveBeenCalled();
  });
});
