import { screen } from "@testing-library/react";
import type { ComponentType, ReactNode } from "react";
import { describe, expect, it } from "vitest";
import AdminProtected from "../../src/pages/AdminProtected";
import ProtectedPage from "../../src/pages/ProtectedPage";
import VendorProtected from "../../src/pages/VendorProtected";
import { makeToken } from "../utils/makeToken";
import { renderWithProviders } from "../utils/renderWithProviders";

type TGuard = ComponentType<{ children: ReactNode }>;

const renderGuard = (Guard: TGuard) =>
  renderWithProviders(
    <Guard>
      <p>secret content</p>
    </Guard>,
    {
      route: "/dashboard",
      extraRoutes: [{ path: "/login", element: <p>login page</p> }],
    },
  );

const expectAllowed = async () => {
  expect(await screen.findByText("secret content")).toBeInTheDocument();
  expect(screen.queryByText("login page")).not.toBeInTheDocument();
};

const expectRedirected = async () => {
  expect(await screen.findByText("login page")).toBeInTheDocument();
  expect(screen.queryByText("secret content")).not.toBeInTheDocument();
};

describe("ProtectedPage", () => {
  it("redirects to /login without a token", async () => {
    renderGuard(ProtectedPage);
    await expectRedirected();
  });

  it("redirects to /login when the token is expired", async () => {
    localStorage.setItem("token", makeToken({ expiresIn: -60 }));
    renderGuard(ProtectedPage);
    await expectRedirected();
  });

  it.each(["Customer", "Vendor", "Admin"] as const)("allows a logged-in %s", async (role) => {
    localStorage.setItem("token", makeToken({ role }));
    renderGuard(ProtectedPage);
    await expectAllowed();
  });
});

describe.each([
  { name: "VendorProtected", Guard: VendorProtected, allowed: "Vendor", denied: ["Customer", "Admin"] },
  { name: "AdminProtected", Guard: AdminProtected, allowed: "Admin", denied: ["Customer", "Vendor"] },
] as const)("$name", ({ Guard, allowed, denied }) => {
  it("redirects to /login without a token", async () => {
    renderGuard(Guard);
    await expectRedirected();
  });

  it(`allows a ${allowed} with a valid token`, async () => {
    localStorage.setItem("token", makeToken({ role: allowed }));
    renderGuard(Guard);
    await expectAllowed();
  });

  it(`redirects a ${allowed} whose token is expired`, async () => {
    localStorage.setItem("token", makeToken({ role: allowed, expiresIn: -60 }));
    renderGuard(Guard);
    await expectRedirected();
  });

  it.each(denied)("redirects a %s", async (role) => {
    localStorage.setItem("token", makeToken({ role }));
    renderGuard(Guard);
    await expectRedirected();
  });
});

describe("dashboard route coverage", () => {
  it("guards every dashboard and account route", async () => {
    const { default: router } = await import("../../src/routes/Routes");
    const children = router.routes[0].children ?? [];
    const guardOf = (path: string) => {
      const route = children.find((r) => r.path === path) as { element?: { type?: { name?: string } } } | undefined;
      const element = route?.element;
      return element?.type?.name;
    };
    for (const path of ["my-shop-order", "my-shop-order-to-deliver", "my-shop-cancelled-order", "my-shop-transaction", "manage-shop", "my-shop"]) {
      expect(guardOf(path), path).toBe("VendorProtected");
    }
    for (const path of ["dashboard", "change-password", "my-order", "my-transaction", "checkout"]) {
      expect(guardOf(path), path).toBe("ProtectedPage");
    }
    // Importing the whole route table (every lazy page module) is slow on a cold cache.
  }, 20_000);
});

describe("a corrupted token", () => {
  it("counts as logged out instead of throwing", async () => {
    localStorage.setItem("token", "not-a-jwt");
    renderGuard(ProtectedPage);
    await expectRedirected();
  });
});
