import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import RegisterForm from "../../src/components/form/RegisterForm";
import { api } from "../mocks/handlers";
import { server } from "../mocks/server";
import { renderWithProviders } from "../utils/renderWithProviders";

const renderRegister = () =>
  renderWithProviders(<RegisterForm />, {
    route: "/register",
    extraRoutes: [{ path: "/login", element: <p>login page</p> }],
  });

const passwordInput = () => screen.getByLabelText("Password");
const confirmInput = () => screen.getByLabelText("Confirm Password");

const fillForm = async (user: ReturnType<typeof userEvent.setup>, password = "Stone#123", confirm = password) => {
  await user.type(screen.getByLabelText("Name"), "Vera");
  await user.type(screen.getByLabelText("Email"), "vera@example.com");
  await user.type(passwordInput(), password);
  await user.type(confirmInput(), confirm);
};

describe("RegisterForm", () => {
  it("shows the password format and ticks rules off as the user types", async () => {
    const user = userEvent.setup();
    renderRegister();
    const rules = screen.getByRole("list", { name: "Password must contain" });
    expect(within(rules).getAllByText("(missing)")).toHaveLength(4);
    expect(passwordInput()).toHaveAttribute("aria-describedby", rules.id);

    await user.type(passwordInput(), "abc1");
    expect(within(rules).getAllByText("(done)")).toHaveLength(2);

    await user.type(passwordInput(), "!xyz");
    expect(within(rules).getAllByText("(done)")).toHaveLength(4);
  });

  it("blocks a weak password without calling the API", async () => {
    let called = false;
    server.use(http.post(api("/auth/register"), () => ((called = true), HttpResponse.json({}))));
    const user = userEvent.setup();
    renderRegister();
    await fillForm(user, "abcdefgh1");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Password must contain at least one special character")).toBeInTheDocument();
    expect(called).toBe(false);
  });

  it("requires the confirm password to match", async () => {
    const user = userEvent.setup();
    renderRegister();
    await fillForm(user, "Stone#123", "Stone#124");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Passwords do not match")).toBeInTheDocument();
    expect(confirmInput()).toHaveAttribute("aria-invalid", "true");
  });

  it("has an eye button on both password boxes", async () => {
    const user = userEvent.setup();
    renderRegister();
    const [first, second] = screen.getAllByRole("button", { name: "Show password" });
    await user.click(first);
    expect(passwordInput()).toHaveAttribute("type", "text");
    expect(confirmInput()).toHaveAttribute("type", "password");
    await user.click(second);
    expect(confirmInput()).toHaveAttribute("type", "text");
  });

  it("sends the account without confirmPassword and goes to login", async () => {
    let body: unknown;
    server.use(
      http.post(api("/auth/register"), async ({ request }) => {
        body = await request.json();
        return HttpResponse.json({ success: true, data: { id: "u1" } }, { status: 201 });
      }),
    );
    const user = userEvent.setup();
    renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(body).toEqual({ name: "Vera", role: "Customer", email: "vera@example.com", password: "Stone#123" });
  });

  it("shows a taken email under the email field", async () => {
    server.use(
      http.post(api("/auth/register"), () =>
        HttpResponse.json(
          {
            success: false,
            message: "An account with this email already exists",
            errorSources: [{ path: "", message: "An account with this email already exists" }],
          },
          { status: 409 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("An account with this email already exists")).toBeInTheDocument();
    expect(screen.getByLabelText("Email")).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByText("login page")).not.toBeInTheDocument();
  });

  it("shows server validation messages under their fields", async () => {
    server.use(
      http.post(api("/auth/register"), () =>
        HttpResponse.json(
          {
            success: false,
            message: "Validation error",
            errorSources: [{ path: "password", message: "Password is too common" }],
          },
          { status: 400 },
        ),
      ),
    );
    const user = userEvent.setup();
    renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Password is too common")).toBeInTheDocument();
  });

  it("shows any other server error above Submit", async () => {
    server.use(
      http.post(api("/auth/register"), () =>
        HttpResponse.json({ success: false, message: "Server is down", errorSources: [] }, { status: 500 }),
      ),
    );
    const user = userEvent.setup();
    renderRegister();
    await fillForm(user);
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("Server is down")).toBeInTheDocument();
  });
});
