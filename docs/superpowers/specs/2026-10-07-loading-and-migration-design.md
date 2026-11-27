# Loading functionality + Tailwind/Redux migration — design

Date: 2026-10-07. Status: approved by user (sections 1–3), pending spec review.

## Problem

The product detail page has no dedicated loading state: navigating there shows
the root `loading.tsx` — a bare text line — while both `loadOffer` and
`loadRelated` block before anything renders. Loading is otherwise uneven:
`shop/loading.tsx` has a real skeleton, the checkout cart-recovery branch is
inline, and there is no `error.tsx` or `Suspense` anywhere in the app.

Separately, the project uses plain CSS (12 files, 2,320 lines, 207 selectors,
all `@import`ed via `globals.css`) and React Context (`cart-provider.tsx`,
mounted in `layout.tsx`, with 8 consumer call sites). The user wants
**Tailwind** for styling and **Redux** for state as a full migration before the
loading work lands.

A live regression was found and fixed during design: `globals.css` silently
lost the `@import` for `product-detail.css` and `cart.css`, leaving the detail
page and cart modal completely unstyled in the running app while e2e passed
because it reused stale builds. This spec bakes in the safety nets that caught
it (computed-style probes, fresh e2e builds) so it cannot recur quietly.

## Decisions (from Q&A)

1. **Full migration first** — both Tailwind and Redux become the conventions;
   the loading work lands after the surfaces it depends on are migrated.
2. **Keep the 101 semantic class names as stable hooks.** Tests keep selecting
   `.shop-grid`, `.related-dot`, etc. Position/visual declarations move to
   Tailwind utilities; class names stay on the elements they test.
3. **Approach B, executed incrementally.** Commit fully to both tools — no
   `useCart()` context shim survives, no legacy stylesheet remains imported —
   but work proceeds surface by surface so the app stays green and each chunk
   is revertable.
4. **Loading scope is all four:** perceived (skeleton + streamed related),
   real (parallel + shared advisory cache), resilience (`error.tsx` + retry),
   consistency (one system app-wide).

## Tailwind v4 and Redux Toolkit (Section 1 — approved)

### Tooling

- `tailwindcss` (v4, CSS-first — no `tailwind.config.js`), `@tailwindcss/postcss`,
  `@reduxjs/toolkit`, `react-redux`, `redux`.
- `postcss.config.mjs` with `@tailwindcss/postcss`.
- `globals.css` gains `@import "tailwindcss"` plus `@theme` blocks.
- New `src/store/`: `store.ts`, `cartSlice.ts`, custom hooks.

### Token parity

- `@theme` maps the existing palette one-to-one:
  `--color-primary: var(--primary)`, `--color-surface-muted`, `--color-ink`,
  `--color-border`, status ramp (in/low/out), `--header-h`, radii, motion
  tokens (`--dur-*`, `--ease-*`). `text-ink`, `bg-primary-soft`,
  `border-border` compile to the identical computed colors.
- Existing `:root` vars are deleted only when no rule references them.
- Screenshots must be indistinguishable at each step (color drift = `@theme`
  mapping error).

### Redux cart (no shim survives)

- `cartSlice` owns the state context owns today: `cart`, `ready`, `isOpen`,
  stock notice/limits — plus the side effects currently in effect hooks:
  localStorage persistence, cross-tab `storage` sync, focus refresh, and
  `/api/cart-state` stock reconciliation.
- Consumers switch to real Redux: `useSelector` for derived values (`count`,
  `subtotal`, `canIncrease`, `stockLimit`), `useDispatch` for actions. A
  `useCart()` custom hook may exist as idiomatic selector wrappers, but the
  `CartProvider` component is deleted and no element consumes Context.
- The signed HttpOnly cookie is untouched. Redux manages only the client
  mirror, exactly as the context it replaces.

### Migration order (each chunk lands green)

| Phase | Survives | Deletes |
|---|---|---|
| 0 | Tooling + tokens + store; nothing visual changes | — |
| 1 | Cart modal (`cart.css`) | legacy cart rules → utilities |
| 2 | Product detail + related-products (`product-detail.css`) | — |
| 3 | Cards + shop grid (`product-cards.css`) | — |
| 4 | Shop page + filters (`shop.css`, `shop-filters.css`) | — |
| 5 | Nav/header, home, banner, checkout | — |
| 6 | Cart: swap provider → slice, delete `cart-provider.tsx` | provider |
| 7 | Loading: skeleton, Suspense, error.tsx, shared catalogue | — |

Rationale: cart modal first proves Redux fit + Tailwind conversion on the
smallest surface; detail page next (it is both the loading target and a small,
self-contained surface); shop after cards it builds on; loading last because it
depends on the converted detail surface and the Redux cart, since the
purchase controls on that surface (`product-purchase.tsx`, cards) consume the
Redux hooks once phase 6 lands.

## Loading design (Section 2 — approved)

Two distinct loading states, solving different waits.

### 2a. Route-level skeleton — `src/app/product/[id]/loading.tsx`

Covers the one blocking fetch, `loadOffer`. Tailwind mirror of the real detail
layout (`product-detail.css`) column-for-column:
- back-to-shop link bar, demo note in demo mode
- left: gallery image stage (aspect 5/6, rounded-24)
- right: eyebrow, title, price, stock pill, size radios, quantity stepper,
  Add-to-cart button

Built from shared skeleton primitives (the existing `@keyframes shop-skeleton`
shimmer, expressed as Tailwind utilities), with `aria-busy`, `role="status"`,
sr-only copy, and `prefers-reduced-motion` honored — the same pattern as
`shop/loading.tsx`.

### 2b. Streamed related products

Today the page awaits `loadOffer` then `loadRelated` sequentially — the full
catalogue walk sits in the critical path before anything renders.

After: page awaits only `loadOffer`, renders product + price + Add-to-cart, and
wraps a new async server component `RelatedSection` in `<Suspense>`:

```tsx
<Suspense fallback={<RelatedSkeleton />}>
  <RelatedSection offer={offer} {...} />
</Suspense>
```

`RelatedSection` (server) fetches the catalogue, ranks, and renders the
existing client `RelatedProducts` carousel. Bottle UI renders instantly;
suggestions stream behind a compact skeleton strip. The product never waits on
advisory content. `loading.tsx` covers the offer fetch; `RelatedSkeleton`
covers the stream; both share primitives.

### 2c. Real perf — parallel + advisory-only cache

- The page's fetches become parallel: `Promise.all` over the offer fetch and
  the catalogue fetch, kicked off together. (The current `loadRelated` comment
  claims `Promise.all` already exists; the code does two sequential awaits.)
- The catalogue — used **only** for advisory suggestions — gets a short
  `revalidate: 60` cache so rapid shop→detail hops stop refiring the whole
  walk. **Prices, stock, and the offer itself stay `no-store`.** AGENTS.md:
  server owns prices/stock/payment/tenant. Nothing advisory touches a payment
  path; live never falls back to demo.

### 2d. Resilience — `src/app/product/[id]/error.tsx` with retry

Catches the 20s timeout / 503 / unparseable payload paths that currently
surface Next's default error screen:
- "We couldn't load this bottle." + `Try again` button that resets the
  boundary and refetches.
- Keeps `.product-page` chrome (back-to-shop) so retry doesn't strand the
  customer.
- `notFound()` stays — a 404 is a correct answer, not an error.
- `loadRelated` already never rejects; `offer === undefined` keeps its
  "This bottle is temporarily unavailable" branch.

### 2e. General loading consistency

- Root `loading.tsx` gets the same skeleton treatment as the shop one,
  replacing the bare text line.
- Checkout `if (!ready)` inline state reuses the primitives visually (it is
  hydration-gated, not fetch-gated).
- `.skeleton` rules move from `shop.css` into the Tailwind system; every
  `aria-busy` / `role="status"` / sr-only string is consistent across shop,
  detail, related, checkout.
- Reduced-motion, staged entrance, and container queries behave as today; the
  skeleton must not disturb `RelatedProducts` geometry (`--related-pages`
  measurement unchanged).

## Verification and definition of done (Section 3 — approved)

### 3a. Computed-style safety net (new)

Each migrated surface gains a computed-style probe test in **both** demo and
live projects, asserting the invariants that would have caught the
unstyled-page bug:
- detail: `.product-detail` is a real 2-col grid, `.product-page` max-width
  1400, `.detail-image-stage` relative with aspect-ratio
- shop: `.shop-page` layout, card grid columns at the 5-col and 2-col
  breakpoints
- cart modal: `position: fixed`, closed = `display: none`, open = flex column
- carousel: track scrollable, partial-last-page clamp holds

### 3b. Screenshot comparison per phase

Baseline full-page captures into `test-results/` before each phase; overlay
pixel-diff after on migrated surfaces at 1440 / 390 / 320.

### 3c. Whole-suite gate per phase

`npm test` (40) → `npm run typecheck` → `npm run build` → 26 e2e (demo + live)
from **fresh** `.next-e2e` builds, never reused (the trap that hid the CSS
bug). Manual pass over both dev servers.

### 3d. Guardrails from AGENTS.md held throughout

- Single agent unless requested; components under 300 lines.
- Server owns prices/stock/payment/tenant; Redux only mirrors client state.
- Live never falls back to demo; the 60s cache is suggestions-only.
- Checkout handles stay bound to the signed cookie; payment return URLs never
  trusted. Untouched by this work but pins the Redux boundary.
- `docs/RESUME.md` updated at each phase, not just at the end.
- No commit/push/deploy without explicit ask. (This repo is not under git.)

### 3e. Definition of done

1. All 207 selectors' **declarations** live in Tailwind utilities (the 101
   semantic class names used by tests remain as hooks on the elements, per
   decision 2 — only their positioning/visual rules move to utilities); migrated
   stylesheets are removed from the `globals.css` `@import` list (that list
   was the point of silent failure).
2. `cart-provider.tsx` deleted; all 8 consumer call sites (plus its mount in layout.tsx) on Redux hooks; cart behavior
   byte-identical (storage, cross-tab, reconciliation, limits).
3. Detail page: skeleton, streamed related, error + retry all live; prices/
   stock `no-store`, catalogue advisory-only cached.
4. Computed-style probes in both projects, all green.
5. Root `loading.tsx` no longer a bare text line.
6. 26 e2e + 40 unit + typecheck + build green, from fresh builds, at every
   phase.
7. `docs/RESUME.md` current.

## Non-goals

- No new product features beyond loading behavior.
- No payment, tenant, or server-side pricing changes.
- No migration of the demo data set or REST client to Redux/Tailwind.
- Tailwind utilities do not replace the semantic class hooks used by tests.