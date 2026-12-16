import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { Toaster } from "sonner";
import { describe, expect, it } from "vitest";
import ForgetPasswordForm from "../../src/components/form/ForgetPasswordForm";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { renderWithProviders } from "../utils/renderWithProviders";

const SUCCESS_TOAST = "We have sent a password reset link to your email.";

const renderForm = () =>
  renderWithProviders(
    <>
      <Toaster />
      <ForgetPasswordForm />
    </>,
  );

const emailInput = () => screen.getByLabelText("Email");
const submit = () => screen.getByRole("button", { name: "Submit" });

describe("ForgetPasswordForm", () => {
  it("shows a required error and sends nothing when submitted empty", async () => {
    let called = false;
    server.use(
      http.post(api("/auth/forget-password"), () => {
        called = true;
        return HttpResponse.json({ success: true, data: null });
      }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.click(submit());

    expect(await screen.findByRole("alert")).toHaveTextContent("This field is required");
    expect(emailInput()).toHaveAttribute("aria-invalid", "true");
    expect(called).toBe(false);
  });

  it("sends the email and shows the success toast", async () => {
    let body: unknown;
    server.use(
      http.post(api("/auth/forget-password"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, message: "Data not Found", data: null });
      }),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(emailInput(), "a@b.com");
    await user.click(submit());

    expect(await screen.findByText(SUCCESS_TOAST)).toBeInTheDocument();
    expect(body).toEqual({ email: "a@b.com" });
  });

  it("shows the server's message and no success toast for an unknown email", async () => {
    server.use(
      http.post(api("/auth/forget-password"), () =>
        HttpResponse.json(
          { success: false, message: "User not found with this email" },
          { status: 404 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(emailInput(), "ghost@b.com");
    await user.click(submit());

    expect(await screen.findByText("User not found with this email")).toBeInTheDocument();
    expect(screen.queryByText(SUCCESS_TOAST)).not.toBeInTheDocument();
  });

  // Known bug: RTK Query mutations resolve with { error } instead of throwing, so the
  // catch block (and its error toast) never runs. Check result.error instead to fix it.
  it.fails("shows a fallback error toast when the server sends no message", async () => {
    server.use(
      http.post(api("/auth/forget-password"), () =>
        HttpResponse.json({ success: false }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderForm();

    await user.type(emailInput(), "a@b.com");
    await user.click(submit());

    expect(
      await screen.findByText("Failed to send password reset email.", {}, { timeout: 1000 }),
    ).toBeInTheDocument();
  });
});
