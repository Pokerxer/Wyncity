# Wyn City design and REST integration

User goal: a separate Next.js project to design the Wyn City tenant website,
continuing the full ecommerce REST API work. Create a sibling project at
`/Users/mac/Documents/wyn-city-storefront`; single agent, no commit/push/deploy.

## Design

A beverage store for browsing and buying bottles. Brand palette is burgundy,
orange, pale yellow and olive on white (Color Hunt
8b2626/ef6905/f1e5a1/486c2f): #8b2626 is primary, #6f1e1e the strong/hover
shade, #f1e5a1 the soft tint; #ef6905 is the accent; #486c2f the secondary and
olive status shade. Main and raised backgrounds are #ffffff with #faf8ee for
muted surfaces; ink is #321f19 with #75625a for secondary text and #e5dccb for
borders. Orange-filled controls take dark text, burgundy actions take white. A
three-step functional status ramp (in/low/out) always pairs colour with text so
meaning never rests on hue alone. Typography pairs Rubik for display and
headings with Nunito Sans for body and UI, both self-hosted through
`next/font/google`; prices are tabular. Supporting
neutral ink and muted text remain for readability; borders and product surfaces
mix the palette colors. Published API artwork fills an image-only hero slider,
with linked images and restrained arrows/dots. No editorial copy is layered over
or below the artwork. A quiet practical catalogue follows. Mobile layout stacks
the hero and uses two product columns; keyboard focus, visible errors and
age-confirmation controls are mandatory. Branding is provisional: no verified
logo or marketing claims available. Illustrative sample catalogue clearly says
demo. No invented delivery promises.

Motion tokens (`--dur-fast/slow`, `--ease-out`, `--ease-pop`) drive a small
expressive set: an aurora drift behind the shop masthead, a staggered card
entrance, a drawer slide-in and pointer-tracked card parallax. A global
`prefers-reduced-motion` block in `responsive.css` collapses every animation and
transition to 0.01ms.

Palette source: https://colorhunt.co/palette/8b2626ef6905f1e5a1486c2f

## Structure

App Router pages compose small components. Server renders catalogue; browser
handles accent-insensitive search, drink types, availability filters,
price/name sorting, progressive display, variants and local cart. Server follows
all catalogue REST pages and validates product data before rendering. Live and
demo carts use separate browser storage. Narrow server routes quote,
create, read, verify and cancel checkout using the private tenant key. Client
prices never reach the commerce backend. Signed HttpOnly cookies bind checkout
handles to the visitor. Same-origin checks protect mutations. Checkout keeps an
attempt UUID across uncertain retries; 202 is never payment success.

## Plan

- [x] Write tests for cart identity, quantities, request allowlisting, session signatures.
- [x] Implement typed models, isolated demo data and private REST adapter.
- [x] Build responsive catalogue, cart, checkout and return/recovery pages.
- [x] Install independent dependencies and verify tests/typecheck/production build.
- [x] Start on port 3002, verify browser journey and record resume instructions.

## Platform card alignment — 2026-10-05

Match DrinksHarbour `client/apps/platform/src/components/Product/Card/index.tsx`:
square pale-gray image panels with 16px corners, compact two-line product names,
small ABV/origin metadata, bold Naira prices and gentle image zoom/shadow on hover.
Use a denser four-column desktop grid and two-column mobile grid. Preserve Wyn
City burgundy controls and all REST-backed size/stock/cart behavior. Keep controls
visible to touch and keyboard users. Do not add unprovided ratings, discounts,
sales counters or nonfunctional wishlist/quick-view buttons.

Structure: isolate card styles in `src/app/product-cards.css`, imported by the
shared stylesheet; retain focused product-card/image components. Verify unit,
typecheck, production build and browser journeys plus desktop/mobile screenshots.

## Shop and detail purchase flow — 2026-10-05

Cards show image, stock, name, metadata, price and a cart icon at the top-right
opposite the stock badge. Remove size selectors and bottom purchase buttons.
Image/name link to /product/[id]. Variant products send the cart icon to details
for explicit size choice; single-unit offers add directly with stock limits.
/shop reuses catalogue filters; details load the tenant REST product endpoint,
show image/description and own size/cart controls. Keep API secrets server-side.

## Catalogue location — 2026-10-05

Homepage contains API hero and occasions only; catalogue is exclusively /shop.
Homepage loads banners without product/catalogue requests. Navigation and all
collection CTAs point to /shop. Legacy API banner /#collection destinations map
to /shop locally without changing tenant records. Retain shop filters and details.

2026-10-05: Main app/page background is white (#ffffff); existing burgundy,
cream and sand accents remain in their component surfaces.

## Platform shop filters — 2026-10-05

Adapt platform Shop/FilterHeader, FilterSidebar and ActiveFilters into independent
small components: filter toolbar, modal sidebar with collapsible sections and
pending/apply state, active removable chips, grid controls and sort. Multi-select
within a facet uses OR; different facets combine with AND. Use actual REST
type/origin/flavour/size values, ABV and catalogue price bounds; no invented
brand/rating/sale facets absent from the contract. Price uses sellable variant
startingPrice; upper presets reach the actual maximum. Reset restores defaults
and pagination resets on every applied filter. Native dialog traps focus, Escape
and backdrop dismiss discard pending edits, and body scroll restores on close.

## Shop experience redesign — 2026-10-05

Re-skin the shop onto the shared token palette and rebuild the browsing
experience around shareable URLs and motion that carries meaning. Cards, toolbar, drawer and page chrome are all driven by semantic
tokens so the palette can change in one place (`src/app/globals.css`).

### Contracts worth preserving

These are load-bearing and easy to break by eye — the browser suite asserts them:

- A card's cart control is a `<button>` named `Add <name> to bag` that always
  **navigates to `/product/[id]`**. It never adds directly: even a single-variant
  offer routes to the detail page, which owns size choice and stock limits. Sold
  out or unavailable offers render it `disabled` (it must stay a button, not a
  link, because the suite locates it by role).
- The filter opener's accessible name is exactly `Open filters sidebar`, even
  though a live count badge sits inside it.
- The drawer's stock checkbox is visually hidden but its real input overlays the
  46x26 track at `z-index: 2`, because Playwright `.check()` must hit the input.
- `responsive.css` is imported after `globals.css`, so every mobile override for
  a class defined in `globals.css` belongs in `responsive.css`. Same-specificity
  rules resolve by import order — an override left in an earlier file silently
  loses.

### URL state

`src/lib/shop-url.ts` is the single parser/serializer for shop state. Search
typing uses `replaceState` (no history spam), deliberate facet and sort changes
use `pushState` (back undoes the last one), and `popstate` restores filters,
search, sort and pagination. `/` focuses search, Escape clears it. A bare
`/shop` with no query means defaults, so Reset can navigate back to it.

### Verification

Contrast is not eyeballed: an audit script composites every translucent layer
from the document root and asserts WCAG AA against computed styles. Current
result is 0 failures across masthead, stats, toolbar, chips, cards and badges.
`--header-h` is the single source for the sticky toolbar's offset and must track
the header's own shrink breakpoint (700px), not the layout breakpoint (900px).

## Navbar redesign — 2026-10-05

Direction: keep the bar floating over hero artwork, but make it legible and
refine it; true centre nav. Markup is unchanged (only `header.tsx` classes), so
the work is in `src/app/navigation.css` and three tokens in `globals.css`.

### Three fixes that are easy to regress

- **`--header-h` is the only place a height is written.** The bar, the hero
  overlap (`margin-bottom: calc(var(--header-h) * -1)`) and the shop sticky
  toolbar all derive from it. The bar's edge is an *inset box-shadow*, never a
  border, because a border would add a pixel and break that arithmetic.
- **`--rose` is a border token.** It had been aliased to `--surface-muted`
  (#faf8ee), which put every `--rose` outline at 1.06:1 on white — the bag
  button looked like plain text. It now aliases to `--border-strong` (1.69:1).
  `--rose` is only ever used for outlines, never as a surface.
- **The glass fill is a top-weighted gradient, not flat alpha.** Hero artwork
  behind the bar measures as dark as luminance 0.0–0.07, so a flat 0.72 white
  fill put nav text at ~4.3:1. The gradient is 0.96 → 0.95 → 0.78: strong where
  the wordmark, links and controls sit, easing off at the bottom edge so the
  photography still reads. Blur is applied only inside `@supports`, so the
  default fill stands alone where `backdrop-filter` is dropped.

### Why idle links are dark

Nav links use `--ink`, not `--ink-muted`, and the current page uses
`--primary-strong`. Over the real artwork `--ink-muted` measured 2.9–3.3:1 and
`--primary` 4.26:1 at 14px. The active page is still marked by weight, the
orange underline and colour, so hierarchy survives the darker ink.

### Verification

Navbar contrast is measured, not eyeballed: screenshot the artwork with the bar
hidden, screenshot the glass gradient's alpha per row, composite, and take the
*darkest* pixel under each element. Current result is 0 failures across wordmark,
tagline, idle/active links, search, bag and badge on both `/` and `/shop`.
Geometry is checked at 1440/1024/820/700/480/390/320px: header height equals
`--header-h` exactly, nav offset is 0px, no horizontal overflow.

### Centre nav

Above 700px `.header-inner` is a three-track grid (`1fr auto 1fr`) with the
wordmark, links and actions pinned to tracks 1/2/3, so the links stay optically
centred regardless of how many there are. Below 700px it falls back to flex,
because the nav is absolutely positioned there and grid would strand it in the
wrong column.

## Search console — 2026-10-05

A single, site-wide search surface replacing the shop toolbar's field. The
console (`src/components/nav-search.tsx`) opens from `/` or `/shop`, prefills
from `?q=`, and lands on `/shop?q=…#collection`.

### Behaviour
- **Input:** native `searchbox` role with `aria-expanded`, `aria-controls`,
  `aria-autocomplete="list"` and `aria-activedescendant` so it behaves as a
  combobox without masking the role the Playwright tests pin.
- **Typeahead:** names and drink types only, ranked (prefix → word start →
  substring) with bottles before drink types at equal quality. No prices, stock
  or availability leave the server; suggestions are hints, not offers.
- **Recent searches:** stored in `localStorage` (key `wyn-city:recent-searches`),
  capped at 6, deduped with the same `foldText` the server uses so “Rosé” and
  “ROSE” are treated as the same term. “Clear” wipes the list.
- **Keyboard:** `/` opens anywhere except inside an editable; `↑/↓` navigates
  (with wrap), `Enter` on a highlighted row picks it; `Escape` closes.
- **Pending state:** a spinner replaces the magnifier in the trigger button
  (`aria-busy`) during the router transition, so the wait is visible but the
  trigger keeps its label and focus.
- **Entrance animation:** `nav-console-in` / `nav-console-backdrop-in` (reusing
  the existing `--dur` and `--ease-out` tokens).

### API
`GET /api/search-index` returns `{ names: string[]; types: string[] }` with a
60s cache and 10min stale-while-revalidate. The route checks
`Sec-Fetch-Site` instead of `Origin`, so same-origin GETs pass while cross-site
reads are rejected; no CORS headers are set.

### Contrast
Every text element on the white dialog measures ≥ 4.5:1 on the project palette
(placeholder is `var(--ink-muted)` now, not the browser default). Option rows
are ≥ 44px tall.

### Files
- `src/components/nav-search.tsx` — component (140 lines)
- `src/lib/search-index.ts` — ranking logic + `suggestionRows`
- `src/lib/recent-searches.ts` — localStorage with folding and quota safety
- `src/app/api/search-index/route.ts` — read-only server index
- `src/app/navigation.css` — console styles, animations, pending spinner
- `tests/search-index.test.ts` + `tests/recent-searches.test.ts`
