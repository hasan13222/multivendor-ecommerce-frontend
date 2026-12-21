import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import ResetPassword from "../../../src/pages/login/ResetPassword";
import { api } from "../../mocks/handlers";
import { server } from "../../mocks/server";
import { renderWithProviders } from "../../utils/renderWithProviders";

const renderAt = (route: string) =>
  renderWithProviders(<ResetPassword />, {
    route,
    extraRoutes: [{ path: "/login", element: <p>login page</p> }],
  });

describe("ResetPassword", () => {
  it("sends the link's token as the bearer token, without storing it as the login token", async () => {
    localStorage.setItem("token", "my-login-token");
    let auth: string | null = null;
    let body: unknown;
    server.use(
      http.post(api("/auth/reset-password"), async ({ request }) => {
        auth = request.headers.get("Authorization");
        body = await request.json();
        return HttpResponse.json({ success: true, data: { id: "u1" } });
      }),
    );

    const user = userEvent.setup();
    renderWithProviders(<ResetPassword />, {
      route: "/reset-password?token=reset-abc",
      extraRoutes: [{ path: "/login", element: <p>login page</p> }],
    });
    await user.type(screen.getByLabelText("New Password"), "new-secret-1!");
    await user.click(screen.getByRole("button", { name: "Submit" }));

    expect(await screen.findByText("login page")).toBeInTheDocument();
    expect(auth).toBe("Bearer reset-abc");
    expect(body).toEqual({ newPassword: "new-secret-1!" });
    expect(localStorage.getItem("token")).toBe("my-login-token");
  });

  it("explains when the link has no token", () => {
    renderAt("/reset-password");
    expect(screen.getByRole("alert")).toHaveTextContent("missing its token");
  });

  it("requires at least 8 characters", async () => {
    const user = userEvent.setup();
    renderAt("/reset-password?token=t");
    await user.type(screen.getByLabelText("New Password"), "abc");
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(await screen.findByText("Password must be at least 8 characters")).toBeInTheDocument();
  });
});
