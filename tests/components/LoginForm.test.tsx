import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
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

  it("shows and hides the password with the eye button", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.type(passwordInput(), "secret");

    await user.click(screen.getByRole("button", { name: "Show password" }));
    expect(passwordInput()).toHaveAttribute("type", "text");
    expect(passwordInput()).toHaveValue("secret");

    await user.click(screen.getByRole("button", { name: "Hide password" }));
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

  it.each([
    ["/my-order", "my orders page"],
    ["//evil.example", "home page"],
    ["/\\evil.example", "home page"],
  ])("after login, state.from %s lands on the %s", async (from, landing) => {
    server.use(
      http.post(api("/auth/login"), () =>
        HttpResponse.json({ success: true, data: { token: "t-1", refreshToken: "r-1" } }),
      ),
    );
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />, {
      route: "/login",
      state: { from },
      extraRoutes: [
        { path: "/", element: <p>home page</p> },
        { path: "/my-order", element: <p>my orders page</p> },
      ],
    });

    await user.type(emailInput(), "a@b.com");
    await user.type(passwordInput(), "secret");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText(landing)).toBeInTheDocument();
  });

  it("fills demo credentials from the role buttons set in env", async () => {
    vi.stubEnv("VITE_DEMO_PASSWORD", "Demo@123");
    vi.stubEnv("VITE_DEMO_CUSTOMER_EMAIL", "customer1@demo.com");
    const user = userEvent.setup();
    renderLogin();
    await user.click(screen.getByRole("button", { name: "Customer" }));
    expect(emailInput()).toHaveValue("customer1@demo.com");
    expect(passwordInput()).toHaveValue("Demo@123");
    // Only accounts that are configured get a button.
    expect(screen.queryByRole("button", { name: "Admin" })).not.toBeInTheDocument();
    vi.unstubAllEnvs();
  });

  it("shows no demo buttons when none are configured", () => {
    vi.stubEnv("VITE_DEMO_PASSWORD", "");
    renderLogin();
    expect(screen.queryByRole("button", { name: "Customer" })).not.toBeInTheDocument();
    vi.unstubAllEnvs();
  });
});
