# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Customers** browse eco-friendly products from many independent shops, filter by category and price, follow shops, review products, check out with Stripe and track their orders and transactions.
- **Vendors** run one shop on EcoHub: shop profile (name, logo, description), product catalogue, orders to deliver, cancellations and transactions.
- **Admins** moderate the marketplace: categories, coupons, users, shops and products.

## Product Purpose

EcoHub is a multi-vendor marketplace for eco-friendly products. It lets independent sellers reach shoppers from one storefront, where shoppers browse and search every shop's products together.

## Positioning

One storefront over many small eco-focused shops, where shoppers can follow the shops they like.

## Operating Context

Vite + React 18 SPA on Vercel, talking to a separate backend. The server prices every order (`/order/quote`, `/order/checkout`, `/order/confirm-payment`); payment is Stripe Elements. Product images are hosted on imgbb.

## Capabilities and Constraints

- Roles: Customer, Vendor, Admin. Dashboard routes are role-guarded.
- The cart holds products from one shop at a time; adding another shop's product asks to replace the cart.
- Coupons at checkout; shop following; reviews and ratings; newsletter signup; contact form.
- UI stack: antd for complex widgets, Tailwind for layout; no new npm dependencies without asking.
- Existing misspelled route names (`my-order-to-recieve`) stay as they are.

## Brand Commitments

- Name: **EcoHub**.
- The December 2026 redesign replaces the old violet and pink identity entirely with an organic, biomorphic, earthy world (user decision, 2026-12-21).

## Evidence on Hand

- Real content: product, shop and category data from the API; copy on About, Contact and the home page (service promises, coupon B71 promotion, newsletter).
- Imagery in `public/` (slider images, category icons, team photos, promo backgrounds, auth illustrations).
- No testimonials, press, or sales figures: do not invent them.

## Product Principles

1. The server is the source of truth for prices; the UI never computes what a customer pays.
2. Every shop is a real small seller: show who sells what.
3. Failed loads never look like an empty store.
4. Shopping stays accessible: keyboard, screen reader, reduced motion and contrast are part of done.

## Accessibility & Inclusion

WCAG 2.1 AA: contrast, labelled form fields, keyboard access, pausable motion, `prefers-reduced-motion` respected.
