import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import LoginForm from "../../src/components/form/LoginForm";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { renderWithProviders } from "../utils/renderWithProviders";

const renderLogin = () =>
  renderWithProviders(<LoginForm />, {
    route: "/login",
    extraRoutes: [{ path: "/", element: <p>home page</p> }],
  });

const emailInput = () => screen.getByLabelText("Email");
const passwordInput = () => screen.getByLabelText("Password");

describe("LoginForm", () => {
  it("shows required errors when submitted empty", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(await screen.findAllByText("This field is required")).toHaveLength(2);
    // errors are announced and the fields are flagged for assistive tech
    expect(screen.getAllByRole("alert")).toHaveLength(2);
    expect(emailInput()).toHaveAttribute("aria-invalid", "true");
    expect(passwordInput()).toHaveAttribute("aria-invalid", "true");
  });

  it("links each label to its input", () => {
    renderLogin();
    expect(emailInput()).toHaveAttribute("name", "email");
    expect(passwordInput()).toHaveAttribute("type", "password");
  });

  it("stores tokens and navigates home on success", async () => {
    let body: unknown;
    server.use(
      http.post(api("/auth/login"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { token: "t-123", refreshToken: "r-456" } });
      }),
    );
    const user = userEvent.setup();
    renderLogin();

    await user.type(emailInput(), "a@b.com");
    await user.type(passwordInput(), "secret");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("home page")).toBeInTheDocument();
    expect(body).toEqual({ email: "a@b.com", password: "secret" });
    expect(localStorage.getItem("token")).toBe("t-123");
    expect(localStorage.getItem("refreshToken")).toBe("r-456");
  });

  it("shows the server message and stores nothing on failure", async () => {
    server.use(
      http.post(api("/auth/login"), () =>
        HttpResponse.json({ success: false, message: "Invalid credentials" }, { status: 401 }),
      ),
    );
    const user = userEvent.setup();
    renderLogin();

    await user.type(emailInput(), "a@b.com");
    await user.type(passwordInput(), "wrong");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Invalid credentials")).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("fills demo credentials from the role buttons", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole("button", { name: "Customer" }));
    expect(emailInput()).toHaveValue("customer@gmail.com");
  });
});
