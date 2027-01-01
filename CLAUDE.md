# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Ecohub: a multi-vendor e-commerce SPA built with Vite, React 18 and TypeScript, deployed to Vercel. `vercel.json` rewrites every path to `index.html`. The backend is a separate repo.

## Commands
- `npm run dev`, `npm run build` (`tsc -b && vite build`), `npm run lint`.
- `lint` runs with `--max-warnings 0` and blocks CI, so ESLint **warnings fail it**, including `no-explicit-any` and `react-refresh/only-export-components`.
- `tsconfig.app.json` is `strict` with `noUnusedLocals` and `noUnusedParameters`. Unused vars or params break `build`.
- There is no Prettier. Match the formatting of the surrounding file.

## Testing
- Unit and component tests use Vitest, React Testing Library and MSW. Run them with `npm test`.
  - One file: `npx vitest run tests/redux/cartSlice.test.ts`.
  - Type-check the tests: `npm run typecheck:test` (`tsconfig.test.json`). `npm run build` does not type-check them.
- **All tests live in the root `tests/` folder, which mirrors `src/`.** Never put test files inside `src/`. Vitest only picks up `tests/**/*.test.{ts,tsx}`.
- Test config lives in `vitest.config.ts`, not `vite.config.ts`. `tsconfig.node.json` sends `tsc -b` output to `node_modules/.tmp`, so no stale `vite.config.js` appears in the root.
- Render with `tests/utils/renderWithProviders.tsx`, which creates a fresh store and a `MemoryRouter`. Build JWTs with `tests/utils/makeToken.ts`.
- In Vitest tests, **mock HTTP only through MSW** (`tests/mocks/`). Unhandled requests fail the test. Override a handler with `server.use(...)` inside the test, and don't mock RTK Query hooks.
- `localStorage` is cleared after every test.
- `cartSlice` reads `localStorage` when its module loads. Use `vi.resetModules()` and re-import it, as `tests/redux/cartSlice.test.ts` does.
- Known bugs are recorded as `it.fails` or `it.todo`. When you fix one, flip the test.
- **E2E tests** use Playwright and live in `tests/e2e/*.spec.ts` (Vitest ignores them). Run them with `npm run test:e2e`; first time only, `npx playwright install chromium`.
  - `playwright.config.ts` starts the Vite dev server on port 4173 and runs Chromium at a desktop viewport.
  - The backend is **mocked in the browser**: use the `api` fixture from `tests/e2e/fixtures.ts` (`api.on(method, path, bodyOrHandler)`, `api.waitFor(...)`, `api.requests`). Every off-site request is blocked, so e2e tests never call production or Stripe. Unmatched API calls get `{ success: true, data: [] }`.
  - A handler can return `{ stream: chunks }` to answer like the Eco AI endpoint (`tests/e2e/assistant-agent.spec.ts`). In Vitest use `mockAgent` from `tests/mocks/agent.ts`.
  - Log in with the `loginAs(role)` fixture (seeds an unsigned JWT in `localStorage`), and build fake products with `makeProduct`.
  - Known bugs are recorded with `test.fail()`. When you fix one, remove it.
  - CI job `e2e` runs them on every PR and uploads the Playwright report when they fail.

## Architecture
- **Entry point:** `src/main.tsx` sets up the providers in this order: Redux `Provider`, antd `ConfigProvider` (theme in `src/theme/antdTheme.ts`), sonner `Toaster`, Stripe `Elements` (key from `VITE_PAYMENT_PK`), then `RouterProvider`.
- **Routing:** everything is in `src/routes/Routes.tsx`. There is one `createBrowserRouter` with flat children under `/`.
- **Dashboard routes** are wrapped as `<Guard><DashboardLayout><Page/></DashboardLayout></Guard>`. The guards live in `src/pages/` and all use `components/ui/RoleGuard.tsx`, which sends the user to `/login` with `state.from` so login can return them:
  - `ProtectedPage` allows any logged-in user.
  - `VendorProtected` requires `role === "Vendor"`.
  - `AdminProtected` requires `role === "Admin"`.
- **Server state** goes through RTK Query only.
  - The single API is `src/redux/api/baseApi.ts`.
  - Each feature adds endpoints from `src/redux/features/<domain>/<domain>Api.ts` via `baseApi.injectEndpoints`.
  - Every cache tag must be declared in `baseApi`'s `tagTypes`.
- **Client state** uses slices in `src/redux/features/*/<domain>Slice.ts`, registered in `src/redux/store.ts`. Use `useAppDispatch` and `useAppSelector` from `src/redux/hooks.ts`, not the raw hooks.
- **Auth:**
  - The JWT lives in `localStorage.token`, and `baseApi` attaches it as a Bearer header.
  - Read the user with `getStoredAuth()` / `hasRole()` from `src/utils/auth.ts` (they never throw and treat expired tokens as logged out), not `jwtDecode` directly. Roles are `"Customer"`, `"Vendor"` and `"Admin"`.
  - `baseApi` refreshes the access token with `localStorage.refreshToken` on a 401 and retries once; if that fails it clears the session and calls `sessionEvents.onExpired()` (goes to `/login`). A 403 means wrong role and doesn't log out.
  - Logout clears both tokens, the cart and the RTK Query cache.
- **Checkout:** the server prices orders. `CheckoutForm` shows totals from `POST /order/quote`, starts payment with `POST /order/checkout` (products and quantities only, never amounts), confirms the card with Stripe, then calls `POST /order/confirm-payment`.
- **Cart** is kept both in Redux (`cartSlice`) and in `localStorage.cartItems`. Change it only through `src/hooks/useCart.ts`, which updates both; the rules (one shop per cart, stock, whole quantities) are pure functions in `src/utils/cartRules.ts`. Clearing it after an order or on logout is done where it happens.
- **Eco AI** (`src/components/assistant/`) is a chat with tools, answered by the backend's `POST /assistant/chat` through the Vercel AI SDK (`useChat` in `useAssistantChat.ts`).
  - `EcoAssistant` stays mounted in `MainLayout`, so the conversation survives navigation; it is hidden on checkout, sign-in and dashboard pages, and `resetAssistant` clears it on logout. The panel and the SDK load on first open: don't import `AssistantPanel`, `ai` or `@ai-sdk/react` from code in the entry bundle (types are fine).
  - Search tools run on the server. Cart, checkout summary and navigation tools run here (`useBrowserTools.ts`, `useOpenPage.ts`), once per tool call id. The model can't replace a cart, pay, or open any page but the six in `useOpenPage`; keep it that way.
  - Tool outputs are typed and checked in `toolOutputs.ts`. The backend has the same shapes, and `tests/fixtures/assistant-tool-outputs.json` is the same file in both repos: change them together, and deploy the backend first.
  - Replies are drawn as plain text, never as HTML or Markdown.
  - Limits: 1,000 characters a message, the latest 30 messages are sent, 12 steps a reply. Card numbers are never sent. The backend also limits requests per visitor and in total per day.
  - When the backend answers 503 or 429, or can't be reached, `keywordAnswer.ts` answers with a plain product search.
  - **Rollback:** remove `GEMINI_API_KEY` from the backend's environment and redeploy it. The chat then answers with the keyword search; the frontend needs no change.
- **Navigation menus** in `Menu.tsx` and `DashboardLayout.tsx` are driven by `src/constants/menuItems.ts` (`access`: `"public"` or a role).
- **Image uploads** go straight to the imgbb API, not through RTK Query. New code uses `src/utils/uploadToImgbb.ts`, which reads the key from `VITE_IMGBB_KEY`. Everything else uses RTK Query.

## Conventions
- **UI:**
  - Use antd for complex widgets (Table, Modal, Spin, Card) and Tailwind for layout and styling.
  - The visual system is "River stones", documented in `DESIGN.md`. Use its theme colours from `tailwind.config.js` (`primary`, `slate`, `secondary`, `pebble`, `shell`, `bgColor`, `accentColor`, `accentDark`, `txtColor`, `muted`), not raw hex values.
  - Use the shared classes from `src/index.css` (`stone`, `stone-slate`, `pebble-*`, `btn-moss`, `btn-stone`, `field`, `chip`, …) rather than new one-off rectangles.
  - Don't add new DaisyUI-only patterns.
- **Feedback:** show it with `toast` from `sonner`. Show loading state with antd `Spin` and `content` from `components/ui/Loading`.
- **Forms:** use react-hook-form with inline `register` rules. Each form is a component in `src/components/form/<Name>Form.tsx`. Cast API errors to `CustomError` (`src/types/baseQueryApi.ts`).
- **File layout:**
  - Pages go in `src/pages/<feature>/`.
  - Page-specific parts go in `src/components/page/<Page>/`.
  - Reusable parts go in `src/components/ui/`.
  - Shared hooks go in `src/hooks/` (motion: `useReducedMotion`, `useInView`, `useParallax`, `usePoolScroll`). GSAP is loaded with dynamic `import()` so it stays out of the entry bundle.
- **Naming:**
  - Components and pages are PascalCase `.tsx` files with a **default export**.
  - API hooks and slice actions are named exports.
  - Types use a `T` prefix (`TCartItem`).
- **Imports:** relative paths only. There is no `@/` alias, so don't add one.
- **Misspelled names:** existing names like `OrderToRecieve` and the `my-order-to-recieve` route stay as they are. Don't "fix" them piecemeal.

## Workflow
- Branch off `main` and open a PR into `main`. Never commit directly to `main`.
- PR descriptions must follow `.github/pull_request_template.md`: `# Description`, `## Evidence` (screenshots for UI changes, otherwise test output), `# Type of change` with the matching box ticked. `gh pr create --body` skips the template, so fill it in yourself.
- Use Conventional Commits (`feat:`, `fix:`, `refactor:`, `chore:`, …). Older history is informal, so don't copy its style.
- Before you report work as done, `npm run lint`, `npm test` and `npm run build` must all pass. Use `/verify`.
- When you add or change behaviour, add or update tests in `tests/`.

## Guardrails
- **The API URL comes from `VITE_API_URL`** (falls back to `http://localhost:5000/api`). Don't hardcode a URL in `baseApi.ts`; set it in `.env` locally and in the Vercel project env for production. Tests pin it themselves (`vitest.config.ts`, `playwright.config.ts`). Adding to `tagTypes` is fine.
- **Never hardcode secrets or API keys.** Use `import.meta.env.VITE_*`.
- **Don't add new `any` or `as any`.** Type props, endpoint args and responses properly.
- **Don't add npm dependencies without asking first.**
- **Every new dashboard or role-specific route must be wrapped in the matching guard.** `tests/pages/guards.test.tsx` checks the existing ones.
- Demo login buttons come from `VITE_DEMO_*` env vars (see `.env.example`); never put real accounts in source.
