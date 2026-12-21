import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { API_URL } from "./tests/mocks/handlers";

// Separate from vite.config.ts so test settings stay out of the production build config.
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    // baseApi reads its URL from VITE_API_URL; pin it so tests never depend on .env
    // and MSW (tests/mocks/handlers.ts) catches every call
    env: { VITE_API_URL: API_URL },
    css: false,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      reporter: ["text", "html"],
    },
  },
});
