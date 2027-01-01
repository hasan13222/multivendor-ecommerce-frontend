# EcoHub design system: River stones

EcoHub is a riverbed. Every product, shop and form rests on a water-smoothed stone, never in a rectangular card. Regions are joined by soft current lines, not hard rules.

## Colour

Tokens live in `tailwind.config.js` (`brand`) and are mirrored in `src/constants/brandColors.ts` for antd, recharts and Stripe. Never use raw hex in components.

| Token | Hex | Role |
|---|---|---|
| `bgColor` | `#e6eae1` | Mist: the page ground, with a faint grain overlay |
| `shell` | `#f4f3ee` | The surface of a stone (cards, fields, nav) |
| `primary` | `#2f4a2e` | Moss: every action, the promises band, the newsletter pool |
| `slate` | `#4f6457` | Wet slate: big stones that own regions (hero, summaries, sidebars) |
| `secondary` | `#d4ccbb` | Sandstone: chips, image beds, secondary buttons. Light: `txtColor` on it |
| `pebble` | `#b8b1a2` | Field borders, dividers, small stones |
| `accentColor` | `#d6a943` | Lichen: coupon codes, the cart count, the final action on slate. Light: `txtColor` on it |
| `accentDark` | `#74510f` | Lichen as text: ratings, stock |
| `txtColor` | `#1d2620` | Riverbed ink: body text |
| `muted` | `#56625a` | Secondary text and placeholders (passes 4.5:1 on shell and mist) |
| `riverbed` | `#17201a` | Footer ground |
| `danger` / `positive` | `#a1361f` / `#2f6b3a` | Errors, destructive actions / success |

On slate or moss, use `shell` for headings and `secondary` for body text, never grey.

## Type

- Display: **Bricolage Grotesque** (800 for page titles, 700 for sections), tracking -0.02 to -0.035em.
- Body: **Figtree**, 16px, line-height 1.6.
- Both are self-hosted variable fonts in `public/fonts/`, declared in `src/index.css`.
- Classes: `page-title` (clamp 2.25–3.75rem), `dash-title` (dashboards), `section-title`.
- Money and counts use tabular figures (`price`, `tabular`, and every `table`).

## Shape

- `stone`: shell surface with irregular radii, a top light edge and a soft offset shadow. Use it for anything that carries text.
- `stone-slate`: the large slate stone that owns a region.
- `pebble-a` to `pebble-d`: strong irregular radii for images and small masses. `pebbleShape(key)` (`src/utils/pebbleShape.ts`) picks one steadily from an id.
- `clip-stone-1` to `clip-stone-3`: true organic silhouettes for big photographs (SVG paths in `src/components/ui/StoneClips.tsx`, rendered once by `MainLayout`). Clipped elements lose `box-shadow`, so wrap them in `stone-shadow`.
- `CurrentEdge`: the soft bank between regions. Paint it with `text-<colour of the region below>`.
- No perfect circles, no sharp rectangles, no hairline borders as structure.

## Controls

- `btn-moss` (primary), `btn-stone` (secondary; add `bg-accentColor` for the final action on slate), `btn-ghost-stone` (tertiary), `btn-danger-stone`.
- `field` for every input, select and textarea; `field-label` for its label. Invalid fields get `aria-invalid`.
- `chip` for categories and counts.
- Filter dock (`/products`): a long, low stone (`stone toolbar-shell`) that sticks 12px under the navbar and deepens its shadow once stuck. Inside: `toolbar-search`, `toolbar-trigger` (field-shaped buttons for antd Dropdown/Popover; `data-active` tints them moss), `toolbar-clear`. Active filters below as removable `filter-chip`s. On mobile: search plus a Filters trigger that opens a bottom-sheet Drawer (`filter-sheet`) with `choice-chip` radios.
- antd widgets take the theme from `src/theme/antdTheme.ts` through the `ConfigProvider` in `main.tsx`. Inside dashboards, `src/styles/dashboard.css` turns antd Cards and Tables into stones.

## Layout

- Fluid and asymmetric: product grids stagger alternate stones (`/products`: middle column at three columns, even columns at four, from `xl`). The hero pairs one large slate stone with three featured products of different sizes. About sections step downstream with offsets.
- `container mx-auto px-5`, with generous vertical rhythm (`py-10` and up) and more space above a heading than below it.

## Motion

- One motion, **settle** (`ease-settle`, `cubic-bezier(0.22, 1, 0.36, 1)`): on hover, stones lift (`settle-hover`) and their pebble images ease rounder (`morph`); buttons reshape their radii.
- **surface**: content rises and sharpens into place once on arrival.
- **Strip reveal** (`StripReveal`): big headings are cut into narrow vertical strips, each an `overflow: hidden` window onto a full copy of the title. On entry the text inside every strip slides up into place (330ms, random 0–260ms stagger); on exit it slides on upward behind its mask. Scrolling back reverses both, and section glides (`usePoolScroll`'s `pool:glide` / `pool:settle` events) time them to the transition. No fades. The real heading stays in the DOM and shows at rest.
- **Regroup** (`useFlipGrid`): when filters change the product grid, stones that stay glide to their new place (600ms settle); new ones surface one after another (45ms apart, at most 360ms).
- **Spec rise** (`spec-rise`): the product page's details surface one after another.
- **Odometer** (`PriceOdometer`): the product price rolls into place once. The digits are drawn by CSS; the element's only text is the real price.
- **Parallax** (`parallax`, `useParallax`): the hero stones and the discount banner drift at their own depth with scroll, and the hero stones lean toward the mouse.
- **River loader** (`RiverLoader`, and its copy in `index.html`): a leaf afloat on three currents is every loading state.
- **Home intro** (`components/page/Home/Intro.tsx`, GSAP): once per session that starts on home, about 2.5s. The EcoHub letters drift in, a slate pebble grows into the hero stone, the featured stones drop in with ripples, the menu surfaces. Any input skips it; the page underneath stays usable.
- **Eco AI orb** (`components/assistant`): the floating assistant springs in once, unfolds into the "Ask Eco AI" pill once after about 3.5s, then folds back; after that only hover or keyboard focus unfolds it. At rest its halo breathes over 7s and its outline shifts over 14s. It never pulses, bounces or opens the chat by itself. `EcoOrb` is also the mark inside the hero search's "Ask AI" button.
- **Section glide** (`usePoolScroll`, GSAP): on the home page, at 1024px and wider with a mouse or trackpad, one flick or Arrow/Page/Space glides about 1s to the next `data-pool` section. Taller sections scroll natively inside first. Every other page scrolls natively.
- Everything collapses under `prefers-reduced-motion`: no intro, no glide, no parallax, plain headings and price.

## Eco AI replies

In the conversation the shopper's words sit in a moss bubble and the assistant's in a shell one, always as plain text. What a reply found or did is an `assistant-card`: a small shell stone the width of the conversation, never nested in another card (`components/assistant/cards`).

- **Product row** (`ProductRow`, `ProductGrid`): pebble picture, name, price, stock, rating and one "Add to cart" `btn-stone`. Out of stock disables the button and says so. A missing or broken picture leaves a sandstone pebble (`ProductImage`).
- **Comparison** (`ProductComparison`): a real table that scrolls sideways inside its card, by keyboard too.
- **Cart** (`CartCard`): always the live cart, with the cart page's stepper and remove stones at 44px.
- **Checkout summary** (`CheckoutCard`): the server's amounts and one `btn-moss`, "Go to checkout". It never offers to pay.
- **Replace cart** (`ReplaceCart`): "Replace cart" is `btn-moss`, "Keep my cart" is `btn-ghost-stone`. Nothing changes until one is pressed.
- Work in progress is one muted line of text. Nothing in the conversation moves except the small orb beside "One moment…", and that stops under `prefers-reduced-motion`.

## Accessibility

Keyboard focus is a 2px moss ring. Every image-only link carries a label, and decorative stones are `aria-hidden`. Body text is 4.5:1 or better on every ground. Eco AI announces a finished reply once instead of every streamed piece.
