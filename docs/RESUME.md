# Wyn City storefront — resume

Created 2026-10-05 at `/Users/mac/Documents/wyn-city-storefront`, outside the
DrinksHarbour monorepo. Standalone package and lockfile, Next.js 16.3.8,
React 19.3.0, TypeScript, App Router and CSS; no shared source/dependency symlinks.
No commit, deployment, live API-key creation or live payment performed.

## Current state

Applied the latest user-selected Color Hunt palette: #8b2626 burgundy,
#ef6905 orange, #f1e5a1 pale yellow and #486c2f olive green, with white main
and raised backgrounds. Shared tokens drive navigation, shop, filters, cards,
checkout and artwork. Burgundy anchors actions/headings, orange accents controls,
pale yellow highlights selections, and olive marks available stock. Neutral
text and derived shades maintain readability. Rubik + Nunito Sans typography
and existing responsive behavior are retained.

Local preview responds 200 at http://localhost:3002. `npm run dev` uses port 3002;
if a preview is already running, use it rather than launching a duplicate.
Private `.env.local` now uses live mode with the existing Wyn City tenant
credential, generated session secret and loopback REST API URL. Never expose
that file or its secret. No real checkout or payment was created during checks.

Sticky responsive navigation with Home, Collection and Occasions links, current
page/anchor styling, persistent bag count and mobile disclosure menu. Mobile menu
focuses its first link, closes on Escape (returning focus), outside click, focus
leaving the header, navigation and desktop resize. Dedicated navigation styles
live in `src/app/navigation.css`; section anchors clear the sticky header.

Image-only API hero slider loads published `home_hero` banners from `/banners`,
ordered by displayOrder. The hero is full-width with no outer margin or padding
on desktop or mobile, flush against the header. Images link to validated API ctaLink destinations.
Manual arrows, dots, left/right keyboard navigation and swipe wrap through slides;
controls hide for a single banner. Mobile images and device targeting are honored.
Automatic advance every five seconds with hover/focus pause and a pause button;
reduced motion disables autoplay. No text/call-to-action overlays. Image failures show a neutral notice,
never demo bottle artwork. API errors remain visible. Credentials remain private
and were removed from `.env.example`. The current API publishes one hero banner.

Catalogue cards now follow DrinksHarbour platform Product/Card/index.tsx:
16px rounded square pale-gray images, compact two-line titles, small ABV/origin
metadata, bold dark Naira prices and restrained hover image zoom/shadow. Four
columns on desktop, three on intermediate widths, two on mobile. Burgundy pill
cart controls and visible size selectors retain stock limits and bag feedback.
Styles isolated in src/app/product-cards.css. No ratings, sale counters, discounts
or unimplemented platform action buttons are invented.

Platform-card verification 2026-10-05: 10 unit tests, strict typecheck and
production build passed; all 9 Playwright tests passed using isolated fixtures.
Desktop and mobile screenshots visually inspected: compact grid, readable prices,
size selectors and add controls; mobile has no horizontal overflow. Existing
port-3002 live preview retained; no live checkout/payment or database mutation.

Redesigned catalogue cards with real API photos, stock badges, size selectors
and accessible add-to-bag feedback. Search normalizes accents and combines words
across names, origins, descriptions, flavour notes, types and sizes. Category
counts, available-first/price/name sorting, in-stock filtering, reset and 12-item
progressive display cover the full catalogue. All REST pages are validated;
long unused descriptions are stripped before sending product data to the browser.
The API currently returns 619 products, 373 with a purchasable option.
Default size skips unavailable variants; card additions stop at the selected
stock/order cap, including items already in the bag. Missing live images show a
neutral placeholder rather than demo artwork. Live and demo bags are separate.

Variants; stock-limited persistent cart; pickup/delivery fields;
adult confirmation; authoritative quote/checkout proxy; payment return,
verification and abandoned-checkout cancellation screens. Brand tokens and
copy are editable separately. Only demo-mode samples/prices are labelled demo.
Demo cannot quote or take payment. Live errors never switch to sample data.

Server-only REST credentials, strict request allowlist, same-origin mutations,
signed HttpOnly checkout handle, persisted retry attempt UUID, exact Paystack
host validation. Checkout prices and tenant membership remain backend authority.
A failed 400/401/403 checkout clears the local attempt, allowing corrected input;
uncertain attempts retain it. Payment-return query strings do not confirm payment.

## Verification

- Unit tests: 10 passed (cart identity/caps/payload, input tampering, origin,
  session signature/expiry, catalogue search/sort/variant rules and complete
  pagination/failure handling).
- Actual port-3002 homepage verified HTTP 200 with live product names,
  “Showing 12 of 619 bottles” and no demo catalogue notice.
- Strict TypeScript: passed.
- Production build: passed, including pages and three API routes.
- Playwright: 9 passed on isolated ports 3003/3005 with separate build directories;
  search/categories, cart refresh/quantity/removal, age field, disabled demo
  payment, mobile overflow, fake callback claim, foreign-origin rejection,
  forged session rejection and desktop/mobile screenshots. Navigation checks
  cover mobile visibility, Escape/focus, outside dismissal, active anchor state,
  breakpoint changes, 320px overflow, bag access and cross-page section links.
  Banner fixtures cover responsive image selection, failure behavior, slider
  wrapping, keyboard/dot navigation, mobile swiping and clickable images.
  Live-mode fixture checks cover products beyond page one, load-more, sorting,
  accent-insensitive search, unavailable sizes, stock filtering, cart limits and
  reload persistence, mobile overflow and explicit API failure without demo fallback.
- Desktop and 320px mobile navigation screenshots inspected; product grid, hero and readable demo notice
  render correctly. Screenshots in ignored `test-results/` use API fixtures. The real API endpoint
  returned the published banner; the Cloudinary image responded HTTP 200, but
  headless browser requests to the remote image timed out during inspection.
- Initial browser run collided with an existing port-3002 dev server; isolated
  test distDir fixed it without stopping the user's preview. A later screenshot
  raced hydration because Playwright hides the input caret; it now waits for an
  actual search interaction before capture.

## Connect and launch later

See README.md. Obtain a Wyn City tenant key with storefront:read/checkout:write;
set live mode, private API URL/key, stable session secret and exact SITE_URL.
Confirm the key belongs to Wyn City, catalogue publication/stock, actual
product photos and brand identity. Catalogue loading follows every API page in bounded batches of four. For much
larger catalogues, move filters and pagination into a dedicated REST query flow
to reduce initial payload and API round trips. Verify hosted
Paystack test-mode and webhook delivery before live charges. Add real contact,
pickup location and legal/privacy information and hosting edge rate limiting.
No hosted-payment success is claimed from this demo setup.

## Card icon and product pages — 2026-10-05

Cards have no size selector or bottom add button. A 44px circular cart icon sits
at top-right opposite the stock badge; image/title link to /product/[id].
Variant offers open details to choose a size; single-unit offers add directly
with existing stock limits. Disabled stock remains disabled. Shop navigation
links to /shop; its catalogue retains filters/search/sorting. Product details
use private server REST GET /products/:id, validate the response and show full
description, artwork, ABV/origin, price and size/cart controls. Missing IDs
render the existing custom not-found page (streaming may return HTTP 200); failed requests
show an explicit retry state, with no demo fallback.

Required unit suite 10/10, strict typecheck and production build passed with
/shop and /product/[id]. Final browser count is recorded below. Mobile card
and details screenshots inspected; no overflow. Initial test double-clicked
before navigation; now it waits for the details URL. Missing-product check
asserts rendered not-found state rather than a streamed HTTP status.

Final verification: all 10 Playwright tests passed, including shop icon position,
selector-free cards, linked details, description/size controls and missing IDs.
Unit 10/10, typecheck and production build passed; mobile screenshots inspected.

## Dedicated shop — 2026-10-05

Catalogue removed entirely from homepage; /shop is the single product listing
with search/filter/sort and heading Shop. Homepage loads hero banners only,
plus occasions; no catalogue REST paging or catalogue controls there. Header
contains Home, Shop and Occasions. Footer/checkout/payment shopping links and
occasion CTA point to /shop. Legacy banner /#collection URLs resolve to /shop
in the frontend without changing any tenant API records. Shop navigation active
state covers product details as well. Unit 10/10, typecheck and build passed.
Final browser result recorded below. No live payment or deployment.

Final dedicated-shop verification: all 11 Playwright browser tests passed,
including no homepage catalogue, shopping CTA navigation and mobile cart flow.

2026-10-05: Main body background changed to white (#ffffff) in globals.css.
Component accent surfaces remain. Verification recorded below.
White-background verification: 10 unit tests, typecheck and production build passed.

## Platform shop filter adaptation — 2026-10-05

Reference: DrinksHarbour Shop/FilterHeader.tsx, FilterSidebar.tsx, ActiveFilters.tsx.
Independent new shop-filter-toolbar, shop-filter-drawer and shop-filters modules,
plus shop-filters.css. Burgundy filter button with active count, grid controls,
search/sort, removable chips and reset. Left modal drawer has collapsible type,
origin, flavour, size, ABV, price and availability sections, actual catalogue
option counts, option search, price presets/numeric inputs and pending selection.
Show N bottles applies together; Escape/close discards edits. Native dialog
traps focus, restores it to the opener, and locks/restores body scrolling.

Filter semantics: OR across selected options in one facet, AND across facets;
accent-insensitive catalogue search and existing available-variant price logic
retained. Price bounds inclusive; no-price records excluded by price filters.
Highest price preset reaches real catalogue maximum. Invalid reversed price
interval disables apply. Applying/resetting/removing filters resets pagination.
Quick drink categories and stock toggle retained. Grid controls work from 701px;
small mobile keeps two columns. No fake brand/rating/discount options: those
fields are unavailable in the current REST contract.

12 unit tests and strict typecheck passed; final build/browser results below.
First browser run found facet labels combined with count text; explicit checkbox
labels corrected this. No live mutations, payments, deployment or monorepo UI edits.

Final filter verification: 12/12 unit tests, strict typecheck, production build
and 12/12 Playwright browser tests passed. Drawer screenshot and mobile shop
visually inspected. Browser regression caught focus restoration on unmount;
explicit saved-opener focus restoration fixed it. Tests now cover apply/cancel,
price validation, chips/reset, layout switching and mobile drawer focus/overflow.

## Shop experience redesign — 2026-10-05

Re-tokenised the shop onto the shared brand palette and rebuilt the browsing
experience around shareable URLs and purposeful motion. New/changed: `src/app/shop.css`,
rewritten `product-cards.css` and `shop-filters.css`, tokenized
`collection.css` / `navigation.css`, `src/app/shop/loading.tsx`, and
`src/lib/shop-url.ts` (parse/serialize shop state) with unit tests.

Components: `shop-filter-toolbar` (sticky, search with clear button and `/`
hint, in-stock switch, sort, grid controls, chips, reset), `shop-filter-drawer`
(slides in), `shop-results`, `shop-category-rail`, `product-card` (status badge,
in-bag count, pointer parallax, card lifts and reveals its cart button on
hover), `catalogue` (URL sync, deferred filtering, unified Reset, popstate).

Server: `shop/page.tsx` renders an `h1` masthead (eyebrow, lede, live counts,
animated aurora, demo notice) and reads `searchParams` so shared URLs arrive
pre-filtered. `loading.tsx` shows a skeleton matching the final layout.

Behaviour: search typing uses `replaceState` so history is not spammed; facet
and sort changes use `pushState`; `popstate` restores state. `/` focuses search,
Escape clears it. Sticky toolbar sits at `--header-h`. Drawer traps focus and
restores body scroll. Global `prefers-reduced-motion` block collapses all motion.

Gotchas that broke the browser suite and are now load-bearing (also recorded in
docs/design.md): a card's cart control must stay a `<button>` that always
navigates to the detail page, the filter opener's accessible name is exactly
"Open filters sidebar", the stock checkbox input must overlay its visual track,
and `responsive.css` (imported last) owns every mobile override for classes
defined in `globals.css`.

Verification: 20 unit tests, strict typecheck, production build and 12/12
Playwright tests pass. Additionally ran two throwaway probes: a contrast audit
that composites every translucent layer and asserts WCAG AA against computed
styles (0 failures across masthead, stats, toolbar, chips, cards, badges), and a
50-check behaviour probe (URL sharing, `/`, Escape, reset, drawer animation and
focus, grid control, sticky offsets at 1440/820/390px, hover reveal, parallax
values, reduced motion, mobile overflow, empty state). The loading skeleton was
confirmed against a deliberately delayed live API: 38 skeleton nodes with
`aria-busy="true"` during the delay, cleaned up afterwards, live data only, no
demo fallback. No live mutations, payments, deployment or monorepo edits.


## Live shop and filter refinement — 2026-10-05

Shop keeps loading every validated REST product page, with no live-to-demo fallback.
Restarted the existing port-3002 preview in explicit live mode after finding its
old process still served demo products despite .env.local being configured live.
The configured localhost:5001 DrinksHarbour API currently refuses connections
(ECONNREFUSED), so the real preview correctly shows shop unavailable. No private
credentials were exposed or changed; no backend/database changes were made.

Refined the filter drawer with a wider desktop layout, full-width mobile panel,
readable 44px options, selected-row highlighting, collapsible sections, option
search with accent normalization and explicit empty states, and a fixed footer
with a matching-product count. Contextual facet counts now respect search and
other facets; unchecked options with zero matches are disabled, selected options
stay removable. Extracted ShopFacetSection to keep the drawer below 300 lines.
Price, size and in-stock constraints must match the same variant, rather than
combining a cheap size with another in-stock size. Price presets cover the
highest variant price. Search now has an explicit accessible input name and
filter opener announces a dialog. Shop introduction describes browsing without
claiming every product is available. Main app surface restored to white.

Verification: 22 unit tests, strict typecheck and production build passed.
Browser verification recorded below. Live product availability remains blocked
only by the stopped external REST API; fixture checks do not establish that the
actual backend is available. No checkout, payment, commit or deployment.

Final filter-refinement verification: all 13 Playwright tests passed, including
contextual counts, disabled zero-result options, option-search empty states and
applied filters restored on reload. Mobile screenshot capture now waits for the
slide-in animation to finish before visual inspection.


## Color Hunt palette update — 2026-10-05

Applied https://colorhunt.co/palette/8b2626ef6905f1e5a1486c2f throughout
shared tokens, shop masthead gradients, navigation shadows, filter overlays,
stock borders and favicon. Main body and raised backgrounds remain #ffffff.
Orange-filled controls use dark text; burgundy actions use white. No data,
filter logic or server configuration changes. Verification recorded below.

Palette verification: 22 unit tests, strict typecheck and production build
passed. Desktop preview and mobile drawer browser checks both passed; screenshots
visually inspected with white page surfaces and the new palette. Test screenshots
use isolated fixtures. The actual live API availability limitation is unchanged.


## Cloudinary image configuration fix — 2026-10-05

ProductCard now uses next/image, so live JPEG URLs need an explicit remotePatterns
allowlist. Added HTTPS image/upload paths for the storefront's observed
Cloudinary accounts ds1sacenk and dpydlvp2h in next.config.ts, with no custom ports
or query strings. Other hosts/accounts remain blocked. Added regression coverage
using Next's own remote-pattern matcher and the exact failing product URL.

Verification: 23 unit tests, strict typecheck and production build passed. The
existing port-3002 preview reloaded configuration and /shop rendered live
Cloudinary products without Invalid src prop or an unavailable state. The REST
API is available again at verification time. An initial unit-test approval review
timed out; its permitted retry succeeded. No checkout/payment or deployment.


## Earlier card style restored — 2026-10-05

Restored the user's earlier screenshot direction: borderless white cards,
large square pale-gray image panels with 24px corners, natural contained
artwork, unclipped larger sans-serif titles, ABV followed by origin, generous
spacing and bold dark Naira prices with two decimal places. Default desktop
layout is three columns; mobile at 600px and below shows one large card per row.
Existing desktop grid switches remain supported. Removed pointer parallax,
hover zoom/lift and hidden cart controls; the circular cart icon stays visible
opposite the stock badge and links to product details. The current Color Hunt
palette, live data and filters remain intact. Missing/failed live images show
a neutral unavailable notice instead of demo bottle artwork. No invented ratings
or trending labels. Mobile fixture card screenshot visually inspected.

23 unit tests and strict typecheck passed. Final build/browser result below.
Reload regression checks initially observed duplicate streamed result nodes
before Next finished replacing the loading view. The check now waits for a
single result node before asserting restored filter counts.

Final restored-card verification: production build passed, along with 23 unit
tests, strict typecheck and all five live-mode browser tests. Card metadata,
product links, stock controls, filter application/persistence and mobile overflow
remain working. Browser screenshots use API fixtures; no live transactions.


## API shop banner — 2026-10-05

Shop renders the shared image-only Hero slider above its constrained page
container, full-width and flush with the header. Same manual arrows/dots,
keyboard/swipe, device targeting, responsive artwork and validated API CTA links
as home. Published /banners data is loaded with private server credentials.
Dedicated shop_hero banners take priority in the frontend; the current API only
publishes one home_hero banner, so shop explicitly reuses that real published
artwork until dedicated shop artwork is available. No demo banner fallback or
API record mutations. The shop heading/statistics become a compact white section
beneath the banner. Banner-request errors show a separate notice and leave the
live catalogue usable; product failures still show the shop failure screen.

Tests cover placement priority/shared artwork, independent home/shop fixture
slides, link destinations, full-width rendering, responsive images and filtering
via banner links. 24 unit tests, strict typecheck and all 14 browser tests passed.
Live port-3002 HTML verified the published Cloudinary artwork, shop carousel,
compact heading and catalogue. Desktop fixture screenshot visually inspected.
Final production build result below. No checkout, payment, commit or deployment.

Final API-shop-banner production build passed.


## Exact shop banner placement — 2026-10-05

User corrected the placement contract: shop slider now selects only banners
whose placement is exactly shop. Removed shop_hero selection and all homepage
artwork reuse. Empty shop selections render no carousel. Published home banners
continue to appear only on home. Updated fixtures, README and selection regression
coverage to verify exact placement, order, disabled devices and no fallback.
24 unit tests and strict typecheck passed; final build/browser result below.

Exact-placement verification: production build and shop-banner browser check passed.


## Search moved into navigation — 2026-10-05

Removed the inline search from the shop toolbar and its catalogue-only keyboard
handler. A shared NavSearch component adds a search icon/button beside Bag in
the header on every page. It opens a white native-dialog modal with a labelled
search field, submit and close buttons, focus trapping, body-scroll lock,
Escape/backdrop dismissal and focus restoration. `/` opens the modal outside
editable fields or other dialogs. Mobile retains search beside Bag and Menu,
with reduced control spacing at 320px. Current shop query pre-fills on opening;
submitting preserves current URL facets/sort and navigates to /shop#collection.
Catalogue is keyed by its parsed URL state so same-page query navigation updates
results and resets paging. Existing removable search chips and Reset remain.
Private live products are still loaded by the shop server, never the header.

24 unit tests and strict typecheck passed. Build and browser verification below.

Final navigation-search verification: production build and all 15 browser tests
passed, including home-to-shop search, same-page searches, preservation of Wine
filter, prefilled query, keyboard shortcut/Escape focus restoration and 320px
header/modal overflow checks. Mobile modal screenshot visually inspected.
No API/database writes, checkout, payment, commit or deployment.


## Automatic heroes and overlaid navigation — 2026-10-05

Both home and shop use the shared autoplay hook: multiple published slides
advance every five seconds and wrap. Hover, keyboard focus and explicit Pause
stop automatic changes; background tabs and reduced-motion preferences stop the
timer too. Single-banner sliders retain no controls. Manual arrows/dots/swipe
remain available. Automatic announcements are silenced while running.

On pages containing an actual hero slider, the sticky navigation occupies the
same vertical space as the image using a negative bottom margin equal to header
height, with translucent white and backdrop blur for contrast. Desktop/mobile
heights remain 95/81px including the border. Pages without a banner retain the
normal header layout. Search/menu/bag stay available above the artwork.
24 unit tests and strict typecheck passed; final build/browser result below.

Autoplay regression initially caught a reduced-motion change racing a scheduled
timer. Each tick now checks the current motion preference and document visibility
before advancing, in addition to stopping/restarting on their change events.
The other 15 browser cases passed; final targeted regression/build result below.

Final autoplay/overlay verification: targeted autoplay/pause/reduced-motion and
desktop/mobile overlap check passed after the guard fix; all 16 browser cases
verified across the full run and targeted rerun. Final production build passed.
No API mutations, checkout, payment, commit or deployment.

## Navbar redesign — 2026-10-05

Direction confirmed by the user: refined floating glass over hero artwork, plus
a true centre nav. No markup change — `header.tsx` is untouched; the work is
`src/app/navigation.css`, three new tokens in `globals.css`, and the two
`--header-h` overrides folded into one.

Changes: three-track grid centres the links above 700px (offset measured 0px at
1440/1024/820); wordmark moved to the display font (Rubik) and the tagline from
7px to 9px; mobile menu links dropped their hardcoded `Georgia` for `var(--head)`;
nav links 13px → 14px with weight on the current page; search, bag and menu
toggle share one control treatment so they read as a group; underlining grows
from centre. The bar's edge is an inset box-shadow and the hero overlap is
`calc(var(--header-h) * -1)`, so no height is written twice.

Two defects found by measuring rather than looking: `--rose` had been aliased to
`--surface-muted`, putting every `--rose` outline at 1.06:1 (bag button looked
like plain text) — now `--border-strong` at 1.69:1, which also repairs four
outlines in `checkout.css` and `collection.css`. And the hero artwork behind the
bar is genuinely dark (luminance 0.0–0.07), so the flat 0.72 white fill left nav
text at ~4.3:1; the fill is now a top-weighted gradient (0.96 → 0.78) with blur
confined to `@supports`.

Verification: typecheck, 24 unit tests, production build and 16/16 Playwright
tests pass (the suite has grown from 12 to 16, including hero/navbar overlap and
nav-search tests added separately). Separately, a navbar contrast harness
screenshots the artwork with the bar hidden, composites the glass gradient per
row and takes the darkest pixel under each element: 0 failures across wordmark,
tagline, idle/active links, search, bag and badge on both `/` and `/shop`. This
is what caught the 4.26:1 active link and the 2.9:1 tagline, both since fixed.
Geometry verified at 1440/1024/820/700/480/390/320px: measured bar height equals
`--header-h` at every width, nav offset 0px, no horizontal overflow, mobile menu
flush under the bar with 60px link targets. Dev preview is back on port 3002.

## Search console — 2026-10-05

User choices: live suggestions (not just a form), inline docked submit button.

Build: `src/components/nav-search.tsx` rewritten. Native `searchbox` role kept
(intentionally not `combobox`, which would break the existing Playwright tests
that call `getByRole('searchbox')`); `aria-expanded`, `aria-controls`,
`aria-autocomplete` and `aria-activedescendant` give combobox semantics without
shadowing that role. Submit button accessible name stays "Search bottles" via
`aria-label` with visible text "Search" (WCAG 2.5.3 label-in-name satisfied).

New: `src/lib/search-index.ts` (ranking — prefix > word-start > substring,
bottles before types at equal quality), `src/lib/recent-searches.ts`
(localStorage, 6 entries, fold-aware dedupe, quota-safe), and
`src/app/api/search-index/route.ts` (read-only, names + types only, no prices).
The route checks `Sec-Fetch-Site` not `Origin` because browsers don't send
Origin on same-origin GETs; cross-site reads are still rejected.

CSS: inline docked button replaces the stacked layout. Removed dead
`.filter-search*` CSS from `shop.css` (69 lines) and `responsive.css` — search
moved to the navbar, those rules were orphaned. Global `::placeholder` set to
`var(--ink-muted)` (the browser default grey fails AA at 4.33:1).

Verification: typecheck, 32 unit tests (+8), production build and 16/16
Playwright all pass. Live checks: entrance animation fires; typing "mer" returns
"Carillonade Merlot" (Bottle); ↑/↓ navigation and Enter selection work; recents
persist and dedupe; `/` shortcut opens on any page; `?q=` prefill works; all
console text meets ≥ 4.5:1; option rows are 44px; dialog fits at 390 and 320px
with no horizontal overflow; pending spinner appears during navigation and
clears on arrival.


## Live product preview restored — 2026-10-05

User requested real products. .env.local was already live with private API URL
and credential, but port-3002 ran a stale demo preview. Restarted only that
identified preview process with STOREFRONT_MODE=live. REST /products returned
619 products; shop HTML verified Showing 12 of 619 bottles, actual name
19 Crimes The Uprising Chardonnay, Cloudinary product URLs and no demo notice
or shop unavailable state. No app/data changes or API mutations were needed.
32 unit tests, strict typecheck and production build passed. Preview remains
running on port 3002 in live mode; no checkout/payment/commit/deployment.


## Shop introduction removed and full-width grid — 2026-10-05

Removed the screenshot's shop introduction, description and statistics from the
shop page, deleted ShopMasthead and removed its main/compact/responsive styles.
Removed the corresponding loading skeleton. A visually hidden Shop h1 preserves
the page heading and catalogue label; demo notice remains only in demo mode.

Shop container now uses the entire viewport with zero horizontal margin/padding
and no max-width. Default grid is five cards at 1400px+, four at 901–1399px,
three at 601–900px and two at phone widths (600px and below). Added a five-column
layout control; desktop user-selected layouts remain supported. Phone titles,
metadata, prices, badges and icon spacing are scaled for two columns at 320px.
Loading grid follows the same layout. Live products, banner placement, autoplay,
nav search and filters remain intact. 32 unit tests and strict typecheck passed;
final build/browser and visual verification recorded below.

Production build and all 17 browser tests passed. Added responsive coverage for
five edge-to-edge columns at 1920px and two columns without horizontal overflow
at 390px and 320px. Inspected desktop and phone screenshots: titles, prices,
stock badges and bag buttons fit correctly. No commit, push or deployment.

## Card typography refined — 2026-10-05

Product names and prices now use the existing Rubik font at its loaded 500/600
weights, replacing the previous body-font title and synthetic 800 price weight.
Card-width-based type scales keep names at 15–22px and prices at 18–26px across
all grid choices. Nunito Sans metadata stays at least 12px, including narrow
phones, with clearer 600 weight. Tightened title tracking, balanced wrapping,
line heights and spacing improve hierarchy without truncating product names.
Removed breakpoint font overrides so sizing follows the card itself.

Verification: 32 unit tests, strict typecheck and production build passed;
two relevant browser checks passed for card controls, five desktop columns and
two phone columns without overflow at 390/320px. Inspected the 320px screenshot.
No new font download, data changes, commit, push or deployment.

## Cart context and drawer — 2026-10-05

Renamed Bag to Cart throughout navigation, product buttons/feedback, checkout,
payment-return copy and card badges. Navigation now opens a native dialog cart
drawer instead of linking directly to checkout. It has an empty state, product
links, variant labels/unit prices, line totals, stock-limited quantity controls,
explicit removal, estimated subtotal, continue shopping and checkout actions.
Drawer fills narrow phones; on desktop it occupies the right 480px. Native
modal focus containment, Escape/backdrop/close dismissal, focus restoration,
scroll lock and route dismissal are implemented. Product detail includes View
cart after an addition. Existing variant selection remains on product details.

Context centralizes readiness, item count, subtotal and modal state. Hydration
validates saved records, merges duplicate product/size entries, clamps stock
limits and caps carts at 50 lines. Storage failures preserve an in-memory cart;
storage events sync changes across tabs without echo writes. Existing live/demo
storage keys are retained so customers keep their previous carts. Add controls
wait for restoration. Invalid/non-finite cart updates are rejected.

Checkout waits for cart restoration, invalidates quotes on every cart change
(including other tabs), and discards quote responses for an edited cart. Private
REST, server stock/prices, checkout cookie binding and payment verification are
unchanged; browser totals remain estimates.

Verification: 33 unit tests, typecheck and production build passed. All 18
browser scenarios passed across the suite and corrected new-test rerun. The
new drawer test covers 320px layout, totals, decrement minimum, removal, refresh,
cross-tab sync, Escape and focus restoration. Inspected cart-mobile screenshot.
No real checkout/payment, API mutation, commit, push or deployment.

## Product-card size-aware additions — 2026-10-05

Card cart buttons now add directly rather than navigating to product details.
Products with one required variant add that exact sizeId, label and sellingPrice;
products without required variants add their single-unit purchase option. With
multiple variants, a native dialog asks the customer to explicitly select a size,
showing each size's price and stock status. Unavailable sizes and size-specific
cart limits are disabled. Successful addition closes the picker and displays a
brief confirmation on the card. Image/title links still open product details.

Focused CardCartControl owns selection, dialog focus/scroll handling and feedback.
Shared purchaseOption and cart context enforce the same variant stock/order
limits as details and checkout. Controls wait for saved-cart restoration and
respect the 50-line cart cap. Backend still validates final stock/prices.

Verification: 33 unit tests, typecheck, production build and all 19 browser tests
passed. New live-fixture coverage verifies a single-size card's stored sizeId,
label, price and quantity; multiple-size selection, unavailable size disabling,
selected variant data, per-size order limits, focus return and no overflow at
320px. Inspected the phone size-picker screenshot. No API mutations, real
payment, commit, push or deployment.

## Cart drawer imagery and motion — 2026-10-05

Redesigned the cart drawer with a softly tinted header, product-image thumbnails,
clearer item/price hierarchy, rounded quantity controls, a stronger subtotal and
rounded checkout button. Desktop drawer is 520px; phones retain full width with
64px thumbnails at narrow widths. Empty state uses a matching cart outline icon.

New cart additions store optional imageUrl metadata. Safe http/https image URLs
are retained on restoration and excluded from checkout payloads. Older cart lines
without image metadata resolve product images through read-only /api/cart-images,
which filters the current tenant REST catalogue and keeps credentials server-side.
Unavailable/failed images render a neutral bottle outline; live data never falls
back to demo. Quantity, stock limits and server checkout rules are unchanged.

useCartDialog owns a 320ms slide-in and 220ms slide-out, with backdrop fade/blur.
The dialog stays modal and keeps scroll locked until exit finishes, then restores
focus. Reopening cancels an in-progress animation. Reduced-motion users receive
immediate opening/closing without backdrop or button motion.

Verification: 34 unit tests, typecheck and production build passed. All 20 browser
scenarios passed across the suite and targeted reruns; checkout tests now wait for
the exit animation. New coverage checks image decoding, restoration of older
cart images, failed-image fallback, reduced motion, close/focus and scroll release.
Desktop/320px screenshot inspection completed. No real checkout, API mutations,
commit, push or deployment.

## Cart image bounds and current stock limits — 2026-10-05

Cart thumbnails now have explicit 84×112px desktop and 64×88px narrow-phone
frames. Images sit absolutely within six-pixel insets with object-fit contain,
removing percentage-height ambiguity and preventing intrinsic image overflow.

Cart context now refreshes images, per-size availability/order limits and prices
from read-only /api/cart-state on restoration, membership changes, drawer opens
and window focus. REST credentials remain server-side. Saved quantities clamp to
current size limits, unavailable/missing sizes are removed with a visible notice,
and stale image URLs are replaced with current catalogue images. Additions and
increases are blocked while checking or after a failed check; removal/decreases
remain available. Snapshot limits also drive card and detail add controls, so
stale catalogue props cannot raise a refreshed limit. Checkout actions wait for
availability confirmation; backend still owns final prices/stock/payment.

Card triggers retain keyboard focus while background checks run, with aria-disabled
and an action guard; actual unavailable/order-limited options stay natively disabled.

Verification: 35 unit tests, strict typecheck and production build passed. All 21
browser scenarios passed across the suite and targeted reruns (one filter run
was interrupted by development refresh). New coverage restores an inflated saved
quantity/limit, verifies server correction to two units, disabled increases and
card additions, and checks thumbnail image bounds at 320px and 1440px. No real
checkout/payment, API mutation, commit, push or deployment.

## Hero arrows on image sides — 2026-10-06

Home and shop hero previous/next buttons now overlay the image's left and right
edges, vertically centered in a dedicated hero-frame. Replaced text arrows with
chevrons in white circular controls, with burgundy hover and visible focus.
Desktop targets are 52px; phone targets stay 44px with ten-pixel edge insets.
Dots and autoplay pause remain beneath the image. Image links, swipe, keyboard
navigation, automatic scrolling and exact banner placement are preserved.

Verification: 35 unit tests, typecheck and production build passed. Three relevant
browser checks passed for slider navigation, autoplay and shop banners. Geometry
assertions verify both arrows remain within the image and vertically centered at
1440px, 390px and 320px. No commit, push or deployment.

## Hero dots and pause over image — 2026-10-06

Moved dots and autoplay pause inside hero-frame, centered at the image's bottom
in a small white pill with shadow. Desktop bottom inset is 20px, phone inset
12px. Controls have bounded width with scrollable dots for longer banner lists;
pause remains a 44px target. No control row or extra space below the banner.
Applies to both homepage and shop sliders; side arrows and autoplay are retained.

Verification: 35 unit tests, typecheck and production build passed. Slider,
autoplay and shop-banner browser checks passed across targeted runs. Geometry
checks confirm the bottom controls fit inside the image at 1440px, 390px and
320px. Overlay test explicitly returns to page top after viewport resize.
No commit, push or deployment.

## Opaque hero controls and navbar above banners — 2026-10-06

User explicitly chose navigation above the banner so all artwork is visible.
Removed the hero-specific negative navbar margin, translucent gradient and blur
rules. The sticky navbar now keeps its normal white background and occupies its
own space directly above both home/shop heroes. Slider controls remain on images.
Arrow and dots/pause-pill backgrounds and arrow borders are now fully opaque white.

Verification: 35 unit tests, typecheck and production build passed. Four browser
checks passed for responsive navigation, hero controls, autoplay and shop banners.
Updated geometry checks verify artwork starts at the navbar bottom on desktop
and phone. README reflects the selected layout. No commit, push or deployment.

## Transparent banner controls — 2026-10-06

Removed white fills from hero arrows, the dots/pause container and pause button.
Removed container shadows and white arrow borders; burgundy icons, selected dots,
focus states and burgundy hover treatment remain. Placement on the image and
navbar above the hero are retained for both home and shop.
35 unit tests, typecheck, production build and three relevant slider/autoplay/shop
browser checks passed. No commit, push or deployment.

## Filter toolbar collapses on scroll — 2026-10-06

Full filter/sort/reset bar now stays in normal document flow. Once its sentinel
passes the navbar bottom, the bar fades/shrinks and becomes inert while a 56px
filter icon button slides/scales into the lower right side. It retains the active
filter count and opens the same drawer. Returning above the threshold restores
full controls. Space is retained to avoid scroll jumps, and below-viewport
sentinels do not incorrectly trigger compaction. Resize updates the threshold
from the actual navbar height. Motion is suppressed under reduced-motion settings.

Verification: 35 unit tests, typecheck and production build passed. Filter drawer
and facet tests passed; new scroll test passed after awaiting stream/animation
completion and using the app's reduced-motion duration. It checks compact size,
right-side bounds, drawer opening, Escape/focus return and restoration on scroll up.
No API logic changes, commit, push or deployment.

## Product detail redesign — 2026-10-06

Added a responsive two-column product layout that stacks on phones, with clearer
typography, selected-size pricing, availability, API descriptions, origin/ABV
facts and flavor notes. A focused gallery component provides thumbnails, wrapping
arrows and a native zoom dialog with Escape dismissal, scroll lock and focus
return. Images retain their proportions and live failures use neutral placeholders.
Entrance, image, price and zoom transitions respect reduced-motion preferences.

Quantity controls account for the selected size's remaining allowance and existing
cart quantity, using the cart's refreshed stock limits. Size changes reset quantity
and confirmation. Adding sends the exact selected size and requested quantity,
with confirmation and a direct cart action; unavailable sizes and reached limits
disable additions. Server-owned prices, stock and checkout validation are retained.

Verification: 35 unit tests, typecheck, production build and all 23 browser checks
passed. New browser coverage verifies size changes, unavailable variants, bounded
quantity, cart addition, gallery image decoding, zoom/Escape/focus and mobile
overflow. Reviewed mobile screenshot; desktop screenshot also saved in test-results.
Corrected the test image endpoint to support a second view URL and made the hero
geometry assertion wait for responsive artwork to settle. No commit, push or deployment.

## Reference-style size cards — 2026-10-06

Styled the product size picker to match the supplied reference: pale rounded panel,
ruler icon and Select Size heading, stacked size/price text, dark selected card
with a green checkmark and subtle shadow. Cards wrap on smaller screens and use
native radio inputs for keyboard selection and checked state. Selecting a size
still resets quantity and confirmation; unavailable sizes remain marked and
cannot be added. Motion respects reduced-motion settings. No discount badge is
invented because the variant API does not provide a discount.

Updated existing detail browser checks for radio selection. All 35 unit tests,
typecheck, production build and three relevant browser checks passed. Reviewed
the mobile screenshot. No commit, push or deployment.

## Compact size cards in site colors — 2026-10-06

Reduced size card width from 150px to 116px, minimum height from 112px to 82px,
padding, heading/icon and price type sizes. Selected cards now use the site's
burgundy, checkmarks use orange, and the surrounding panel uses the existing
muted cream surface. Unselected cards retain white backgrounds. Native size
selection and purchase logic remain intact. All 35 unit tests, typecheck,
production build and the product detail browser check passed.

## Related products on the detail page — 2026-10-06

Product pages now suggest sibling bottles under the description. Ranking lives in
`relatedOffers` in `src/lib/catalogue.ts` and scores only fields the REST
contract actually returns: same drink type (40, plus a strength-proximity term
that decays with ABV distance), same origin (18), shared flavour notes (6 each),
shared size (3). Origin, type or a shared flavour note must match for a bottle to
qualify at all — a shared 75cl alone is not similarity, since almost everything is
sold in 75cl. Purchasability breaks exact ties so a buyable bottle outranks an
identical sold-out one regardless of catalogue order.

`loadRelated` in `src/lib/drinks.ts` reads the same validated full catalogue the
shop uses, in demo mode or live mode with no cross-fallback. It never rejects:
a failed lookup yields an empty list so the product page still renders, and live
pages never gain demo suggestions. It takes eight ranked offers (the page passes
8 explicitly) so the carousel has two pages on desktop. It reuses the existing
`ProductCard`, keeping stock badges, size-aware add controls and live-image
fallbacks identical to the shop. No ratings, discounts or pairing claims are
invented.

## Related products carousel — 2026-10-06

`RelatedProducts` is a client component driving a horizontal scroll-snap track
instead of a static four-column grid, so eight bottles page across screens while
staying side by side for comparison. Native scrolling supplies swiping and
trackpad flicks; arrows, dots and arrow keys only scroll that same track, so
there is a single source of truth for position rather than an index fighting a
scroll offset.

Page geometry is measured from the rendered track, never from a breakpoint
constant: `readTrack` derives bottles-per-screen from child offsets and the gap,
then clamps each page anchor to the reachable scroll range. The clamp matters
because the last page is often partial — eight items in three columns leaves
two, and that page's first item sits beyond max scroll. Without it, selecting
the final page snapped the active dot back to the previous one (the scroll
settled at max, whose arithmetic landed a page early), leaving Next enabled so
the same click had to be pressed twice. A scroll listener reads position back so
swipes move the dots and arrows too, matching against the nearest clamped anchor
rather than the nearest item. When the track has no geometry yet (streaming,
zero width) `readTrack` returns null and the component leaves its controls alone,
instead of committing a bogus page count that a later resize might never fire.

Column counts live in CSS as `--related-pages` (4, then 3/2/1 at 1100/800/420px)
and the JS measures the result, so arrow and dot counts always match what is on
screen. Cards keep their container queries, the entrance stagger caps at the
first four cards, and reduced-motion switches smooth scrolling to auto.

Because Next.js keeps the outgoing route mounted while the next one streams in,
two tracks can briefly coexist, one hidden. Browser assertions therefore scope to
`:visible`, and `settleTrack` waits for real geometry (non-zero dots and width)
before measuring anything.

Verification: 40 unit tests (+1 covering the eight-item limit and its ranking),
strict typecheck, production build, all 10 demo browser checks and all 16 live
browser checks — including three new carousel tests covering measured page counts
at five widths, the partial-last-page regression (dots walk 0 to 1 to 2 with no
snap-back), and no page-level horizontal overflow at 1440/1000/800/390/320px.
Also fixed a pre-existing live flake: the shop grid assertion now excludes the
`aria-hidden` streaming skeleton in `src/app/shop/loading.tsx`, which shares the
`.shop-grid` class and caused a strict-mode violation whenever both mounted.
Screenshots in test-results. No commit, push or deployment.

## Loading and framework migration — 2026-10-07

Implementing docs/superpowers/specs/2026-10-07-loading-and-migration-design.md.
Baseline: existing 40 unit/26 browser scenarios plus new parity probes. Captured
30 full-page baseline images (home, shop, detail, cart, checkout at 1440/390/320
in both modes). Fresh test runs delete both isolated Next build directories.

Phase 0 completed: installed Tailwind v4 and Redux Toolkit/React Redux; introduced
palette/radius/font/motion theme tokens, foundational complex utilities and a
per-provider Redux store, slice, typed selectors and listener middleware (not yet
mounted). Three reducer tests add restoration, reconciliation, stale-limit and
blocked-increase coverage. All 43 unit tests, typecheck, production build and 28
fresh browser checks passed, including all 30 pixel comparisons.

Parity adjustments: import Tailwind theme and utilities without Preflight so
browser defaults remain unchanged. Disable Tailwind asset URL rewriting because
Next 16.3.8's generated font URLs otherwise break. Keep separate ui-* utility
classes and original semantic hooks; the hooks have no migrated visual rules.
The existing global .button rule won over .detail-add by source order; its actual
12px text size is carried into the detail utility, avoiding a 2px layout drift.
Browser tests scope selectors to visible streamed routes. No deployment or payment.

### Migration phase 1: Cart modal and size picker — 2026-10-07

Moved the surface declarations into Tailwind v4 complex utilities, preserving
semantic test hooks, responsive behavior and existing colors. All 43 unit tests,
typecheck, production build and 28 fresh browser checks passed, including computed
style probes and pixel comparisons at 1440/390/320px in demo and live modes.

### Migration phase 2: Product detail and related carousel — 2026-10-07

Moved the surface declarations into Tailwind v4 complex utilities, preserving
semantic test hooks, responsive behavior and existing colors. All 43 unit tests,
typecheck, production build and 28 fresh browser checks passed, including computed
style probes and pixel comparisons at 1440/390/320px in demo and live modes.

### Migration phase 3: Product cards and responsive grids — 2026-10-07

Moved the surface declarations into Tailwind v4 complex utilities, preserving
semantic test hooks, responsive behavior and existing colors. All 43 unit tests,
typecheck, production build and 28 fresh browser checks passed, including computed
style probes and pixel comparisons at 1440/390/320px in demo and live modes.

### Migration phase 4: Shop and filter surfaces — 2026-10-07

Moved the surface declarations into Tailwind v4 complex utilities, preserving
semantic test hooks, responsive behavior and existing colors. All 43 unit tests,
typecheck, production build and 28 fresh browser checks passed, including computed
style probes and pixel comparisons at 1440/390/320px in demo and live modes.

### Migration phase 5: Navigation, home, banners and checkout — 2026-10-07

All remaining surface declarations now live in Tailwind utilities; no legacy
stylesheet is imported. All 43 unit tests, typecheck, production build and 28
fresh browser checks passed, including all 30 original pixel comparisons.
Corrected four utility names adjacent to template expressions so Tailwind can
scan them statically, and preserved the demo notice's effective 20px vertical
margin (previously established by stylesheet order). Mobile overflow checks
caught the missing navigation/banner classes before progressing.

### Migration phase 6: Redux cart replacement — 2026-10-07

Deleted cart-provider.tsx and switched every consumer to typed Redux selectors
and actions. StoreProvider creates a per-mount store, keyed by demo/live storage
namespace. Listener middleware owns persistence, storage events, focus refresh,
cart-open refresh, request cancellation and authoritative stock reconciliation.
No checkout/session/payment authority moved into client state. Removed all legacy
app CSS files; the root imports only the Tailwind entrypoint.

All 45 unit tests, typecheck, production build and 28 fresh browser checks passed,
including original pixel comparisons. Fixed deferred streaming hydration by
passing a stable initial serverState to React Redux Provider; without it, cards
could hydrate after restoration with a mismatching disabled attribute. Strict-mode
runtime restart also refreshes any canceled stock check. Source guards enforce
absence of the legacy provider and critical style imports/component size limits.

### Migration phase 7: Loading, streaming, resilience and advisory cache — 2026-10-07

Shared Tailwind skeleton primitives now cover root/shop navigation, product details,
related content and checkout/cart hydration. Wrappers consistently expose status,
aria-busy and screen-reader copy; decorative shapes stay hidden from assistive
technology and shimmer stops under reduced motion. The detail route starts the
no-store offer and advisory catalogue together, awaits only the offer, and streams
RelatedSection under Suspense. Awaiting Promise.all at page level would recreate
the original blocking problem. Removed force-dynamic from that route because it
would suppress the explicit advisory fetch cache; the no-store offer keeps it dynamic.

Only suggestion catalogue requests use revalidate:60 with authenticated fetch
keys and per-render React cache. Ranked offers are re-read without caching before
rendering related cards, keeping displayed prices/stock fresh. Main offers, shop,
cart, quote, payment and tenant authority remain no-store and server-owned.
Advisory failures return no recommendations, with no live-to-demo fallback.

The dedicated product error boundary uses this installed Next version's retry
callback. Tests cover slow offer/suggestion fetches, controls available before
related content, cache hits with changed fresh prices, 503/malformed payload
recovery, 404 and the real 20-second request timeout. Playwright screenshots now
retain the initial caret so they cannot inject input attributes during hydration.

Final verification: 45 unit tests, typecheck, production build and all 34 fresh
browser scenarios passed, including 30 original full-page pixel comparisons and
computed-style probes in both demo and live projects. The real port-3002 preview
loaded Aman Tequila Anejo with live data on a 390px screen, a fixed cart modal and
no page overflow. One-time migration scripts removed; repeatable clean e2e runner
and styling/state documentation retained. No commit, push, deployment or payment.

### Missing card prices — 2026-10-07

Verified the live REST list and detail for MODAelsueno Pineapple Tequila:
sellingPrice/baseSellingPrice are both null, variants are empty and availability
is false. The frontend cannot provide a numeric price for that product until the
API publishes one. Cards now show “Currently unavailable” rather than implying
there is a price-request service. startingPrice retains valid variant precedence
and falls back to a positive API catalogue price when no valid variant price is
present. This display fallback never changes purchaseOption or enables a missing
size. Price sorting, price filters and filter price limits use the published
catalogue price for bottles with no sizes; size/in-stock filters still exclude them.

Validation: 47 unit tests, typecheck and production build passed. The targeted
live browser catalogue test passed, including an unavailable bottle displaying
its published ₦1,100 price while its cart button remains disabled.

## REST catalogue price repair — 2026-10-07

Backend now accepts active legacy Size `in_stock`; active sold-out variants show
saved prices with public stock zero but remain excluded from cart queries.
Fixed shared escapeRegex import for REST search. Real local API/browser confirmed
MODAelsueno Pineapple price ₦115,300 with stock 11. Backend 3,405 passed,
0 failed, 2 skipped; no data writes/deployment or storefront code changes.
Handoff: /Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-rest-legacy-size-prices.md.

### Product WhatsApp ordering — 2026-10-07

Added an olive outlined “Order from WhatsApp” action below product Add to cart,
with chat icon, hover/focus/reduced-motion states and an alternate-contact link.
User supplied primary +2348181000035 and alternate +2348127783605; both are
configured in local WHATSAPP_NUMBER / WHATSAPP_ALTERNATE_NUMBER. Server passes
only these public contacts and SITE_URL to the product controls; private API
credentials remain server-side. README and example environment document setup.

Click-to-chat drafts include the actual selected size, bounded quantity, listed
unit price, estimated total and canonical product URL, excluding browser query
parameters. Unknown sizes/prices are not invented. Unavailable selections ask
the store to confirm availability, and all drafts request final pricing/delivery.
Opening a link does not send a message, modify the cart, create checkout or mark
payment. Missing/invalid configuration disables the action; demo prevents real
orders. Shared URL builder validates international numbers and HTTP(S) site URLs.

The live browser check passed for button placement, mobile width, selection and
quantity updates, both contact destinations and unchanged empty cart. Real local
preview verified both supplied numbers and MODAelsueno Pineapple Tequila's draft,
with no mobile overflow. Unit coverage includes URL encoding, stock caps, missing
sizes/prices and invalid configuration. No WhatsApp messages were sent.
Final verification: 50 unit tests, targeted live browser test, typecheck and
production build passed.

### Faster Add to cart availability checks — 2026-10-07

The cart-state endpoint previously called loadShop and walked every catalogue
page for each stock refresh. It now deduplicates requested product IDs and loads
only those offers through fresh, no-store detail reads, with at most five reads
in parallel. Missing products reconcile out of the cart; API errors still fail
closed. Prices, stock, images and per-size order limits remain server-owned.
Closing the cart no longer restarts/cancels its stock request; restore, membership
changes, opening and window focus still refresh. Existing checking/error gates
and quantity caps are retained, with no stock cache or optimistic stock claims.

Validation: 51 unit tests, typecheck and production build passed. Three live
browser checks passed for focused reads (zero catalogue requests, duplicate ID
deduplication, changing prices, missing products and detail failures), product
additions and saved-cart stock reconciliation. Listener test confirms closing
does not restart or cancel an active check, while opening/focus still refresh.
Read-only local live check returned the tequila's current 75cl maximum of 11;
warm endpoint response took about 1.1 seconds (development cold request 4.5s).

### Search modal design and functionality — 2026-10-07

Redesigned the navigation search dialog with a blurred backdrop, roomier desktop
layout, compact 320px mobile layout, product image previews and type/origin/size
metadata. Added explicit clear control, live drink-type shortcuts, all-results
action, loading/error/retry/no-match feedback and an animated close with reduced
motion support. Arrow selection scrolls into view; IME composition no longer
submits accidentally. Native dialog focus trapping, Escape, backdrop dismiss,
focus return, recent-search persistence and current shop filters are preserved.

Suggestions now match multiple words across names, origins, flavours and sizes.
Names still outrank weaker metadata matches. New focused components own index
loading and suggestion rendering, keeping components below 300 lines. The index
is validated in the browser and expires after one minute, rather than lasting
the whole session; closed requests are cancelled and failures remain retryable.
The endpoint returns only public advisory metadata, uses private browser caching
and the existing 60-second authenticated advisory catalogue cache. Removed
force-dynamic from this endpoint so it cannot disable explicit advisory fetch
caching. No prices or stock authority are cached in search. Normal catalogue,
cart and checkout reads remain fresh. Free-text submission never waits for hints.

Validation: 52 unit tests, typecheck and production build passed. Three live
browser tests passed for metadata caching (no repeat backend catalogue requests),
missing price/stock authority, error recovery, thumbnails, 320px width, clear,
keyboard selection, recents, animated focus restoration and filter preservation.
The real local preview returned 620 names/products and showed pineapple tequila
matches with live metadata. Its cold catalogue request can be slow (observed
about 18s), so suggestion loading allows 30 seconds, then offers retry while
ordinary search remains usable. Short-lived caching avoids repeating this walk.

### Homepage sections — 2026-10-07

Expanded the homepage beyond its banner/occasions teaser. Added a brand intro,
six category links/counts derived from the full live catalogue, and up to ten
available products using the existing size-aware cart cards. Selection introduces
distinct drink types before filling in API order; it does not claim popularity,
newness, discounts or sales data. Prices and stock use authoritative no-store
loadShop data. The product grid is edge-to-edge, five columns at 1400px and above,
two at phone widths. Category links preserve the real shop query format.

Added four occasion shortcuts, three ordering steps, both configured WhatsApp
contacts and native disclosure FAQ for sizes, ordering, delivery and age policy.
No unverified delivery promises, ratings, testimonials or subscription form.
HomeCollection streams under a shared category/product skeleton; a catalogue
failure shows a retry section while banner, guide, contact and FAQ stay visible.
Banner failures no longer remove the entire homepage. Demo remains explicit.
Focused server components and Tailwind home.utilities.css retain white background
and the existing burgundy/orange/cream/olive palette; reduced motion is respected.

Validation: 54 unit tests, typecheck and production build passed. Demo/live
homepage browser checks passed for live counts and product selection, category
navigation, five/two columns, 320/390px overflow, FAQ disclosure, WhatsApp links
and isolated catalogue failure. Updated the previous no-home-products test to
reflect the new requirement. Real local preview displayed ten live products and
six categories at 1440px and had no overflow at 390px. No messages or orders sent.

### Homepage products require images — 2026-10-07

Live homepage selection now excludes products with no usable HTTP(S) image URL
before choosing its ten available products. Homepage cards try another gallery
image if loading fails, then hide when no image remains, rather than displaying
an image-unavailable placeholder. This is scoped to the homepage; demo keeps its
explicit illustrations. Category counts continue to describe the full catalogue.
Unit coverage verifies missing/invalid images are excluded before filling slots.
55 unit tests, typecheck and production build passed.
Three homepage browser checks also passed, including failed-image card removal.

### Drink-type category photos — 2026-10-07

Replaced numbered text tiles with product-photo category cards. Representative
images come only from products of that category, with available offers preferred,
safe URLs deduplicated and up to twelve gallery/product alternatives retained.
Counts still reflect the full catalogue. Live categories without images are
omitted; failed photos try the next candidate and hide the tile if none remain.
Demo retains explicitly illustrative bottle artwork. Category photos use contained
4:5 frames with padding, a loading shape and fade-in; labels/counts sit below,
with a clear arrow, hover/focus states and a two-column phone layout.

HomeCategory handles images which finish before streaming hydration attaches
load/error handlers, avoiding permanently transparent photos. Category links
still open the correct type filter. Images are decorative within clearly named
category links. Components remain below 300 lines; Tailwind styles remain scoped.

Validation: 56 unit tests, typecheck and production build passed. Three homepage
browser checks passed, including loaded/contained category images at 320/390px,
working links/counts, demo cards and failed-image removal. A transient development
font compiler error cleared after restarting the isolated checks; production
builds succeeded.
The actual port-3002 preview timed out during the final visual check (25s HTTP
timeout / 45s category wait), so real-preview screenshot validation could not
complete; isolated live-mode fixture image/layout checks succeeded.

### Drink-type category slider — 2026-10-07

Shop by drink type now uses a horizontal scroll-snap slider with side arrows,
native touch swiping, keyboard Arrow/Home/End navigation and a visible category
range. Four cards fit wide screens, three fit tablets and two fit phones. All
catalogue categories can appear instead of limiting selection to six. Controls
stop at each end, including the final partial group. Reduced motion disables
smooth scrolling. Resize and failed-image tile removal update the controls and
range; existing live images, fallbacks, counts and filtered shop links remain.

Validation: 57 unit tests, typecheck and production build passed. Three focused browser checks
passed for arrow/keyboard/native scrolling, desktop/mobile layout, live category
photos and links, failed-image removal and catalogue failure recovery.

### Shared footer redesign — 2026-10-07

Extracted the footer into a focused server component shared across pages. White
background, a burgundy collection invitation with cream CTA, Wyn City mark,
collection shortcuts, ordering/FAQ links, configured WhatsApp and tap-to-call
contacts, responsibility copy and back-to-top navigation. Four desktop columns
become two navigation columns with full-width brand/contact sections on phones.
Hover motion respects the existing reduced-motion rules; links have comfortable
touch targets. No invented social accounts, addresses, policies or newsletter.
Demo omits real contacts. Contact configuration stays server-side.

Added ordering/FAQ section IDs. Footer section links use native navigation;
HomeAnchorRecovery realigns their initial fragment after the streamed document
finishes, avoiding catalogue-driven layout shifts. Visitor interaction cancels
the correction. The shop's floating filter hides while the footer is visible,
preventing it from covering contact/back-to-top links.

Validation: 57 unit tests, typecheck and production build passed. Three browser
checks passed for demo/live footer links and contacts, FAQ/back-to-top scrolling,
four desktop columns, 390/320px layouts and touch targets without overflow, plus
the existing compact filter navigation regression. Desktop/mobile fixture
screenshots inspected. No messages, orders, commits or deployment performed.

### Customer accounts — 2026-10-07

Added /sign-in, /sign-up, /account, /verify-email, /forgot-password and
/reset-password using existing /api/users customer identities. Encrypted
HttpOnly session cookie, MFA, refresh, sign-out, safe return paths, strict fields,
origin guards, account navigation and checkout autofill; guest checkout retained.
Pending MFA survives session/visibility checks. Guide: docs/customer-accounts.md.
62 unit tests, typecheck, production build and 49 browser tests passed. Actual
local desktop/phone pages checked. Invalid credentials correctly rejected by real
backend. No real accounts/emails/payments created. Recovery emails retain the
backend shared account origin. Updated an obsolete demo homepage assertion.
Handoff: /Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-wyn-city-customer-auth.md.

2026-10-08: User requires tenant-only customer credentials. Shared identities
are superseded as the intended design; current implementation still uses global
/api/users. Isolation investigation is recorded in
/Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-tenant-customer-auth-isolation.md.
No live data/index changes or authentication implementation performed in this investigation.

2026-10-08: tenant-only customer authentication supersedes shared-account auth.
See RESUME-tenant-customer-auth.md for implementation, migration and verification.

2026-10-08 checkout request: read-only review completed;63 unit baseline passed.
Proposed improvements awaiting design approval; no checkout code changed yet.
Findings: /Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-wyn-city-checkout.md.


### Approved checkout implementation — 2026-10-08

The pending approval note above is superseded: user approved and checkout was
implemented. Grouped responsive review/contact/delivery sections, bottle
thumbnails, confirmed tenant totals, guest checkout and tenant account autofill.
Quote context invalidation rejects stale late responses; contact is optional for
quotes. Changed totals require review before creating a new order.

Attempt storage uses UUID + request hash + purchased quantities, with no contact
PII. Same-key retries recover reserved orders, Web Locks coordinate tabs,
signed browser cookie protects unfinished checkout, and ambiguous failures retain
the attempt. Return page provides resume/check/cancel, verified order total and
number, missing/review states, and purchased-only idempotent cart subtraction.
Strict request/response schemas enforce delivery/contact validation, matching
quote items/NGN arithmetic and hosted Paystack URLs. No backend changes.

Guide: docs/checkout.md. Handoff:
/Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-wyn-city-checkout.md.
Final verification 2026-10-08:68 unit tests passed; typecheck and final production
build passed.13 focused checkout/auth cases passed. Full56-case browser run had54
passes and2 failures: obsolete cart Remove selector and existing timing-sensitive
product timeout boundary. Updated only the selector; isolated rerun passed all4
selected checks (both failures plus delivery/quote regressions). All56 scenarios
are therefore covered by passing results; full run was not a single green batch.
Desktop and320/390px screenshots inspected. Preview3002/checkout returned200.
No real payment/order/email, backend code change, commit or deployment.


### Checkout dropdowns and delivery mapping — 2026-10-08

Requested platform checkout mapping behavior adapted into independent Wyn City
components: searchable keyboard-accessible state/LGA controls, debounced address
suggestions, click/drag map pin, explicit GPS, reverse geocoding and manual fallback.
Location edits invalidate quotes and discard stale coordinates. REST shipping now
accepts validated coordinates/LGA/postcode; backend saves the pin and optional LGA
with the order. Private API credentials stay server-side; fixed delivery lookup
routes reuse existing places/shipping services. Manual entry works when providers
fail. Guide: docs/checkout.md; repo handoff RESUME-wyn-city-checkout-mapping.md.
Final:70 unit tests and20 checkout/auth/mapping browser tests passed; types and
production build passed. Backend full suite3,463 passed/5 skipped/0 failed.
Desktop and320/390px layouts inspected; actual Google map and read-only address
lookup loaded locally. No real location sharing, orders, charges or emails.
Selected-address details survive focus moving to checkout summary; manual edits
cancel stale details. Quote/payment waits while address/map lookups are pending.

## Delivery pricing update — 2026-10-08
REST delivery now uses the platform's distance tiers from the authenticated
tenant's saved coordinates, or complete saved street/city/state address if pin
missing, to the customer pin via Google road distance. Never use a browser origin
or another tenant/warehouse. Pickup free; existing free thresholds retained.
Routing failures/no destination pin/missing origin use State/LGA zone estimates.
Summary shows road km and days or explicitly area estimate. Fees recomputed by
shared cart.quoteCart at payment; no client fee fields accepted. No schema change.

Actual Wyn City saved address39 Gana Street, Maitama, Abuja has no saved location.
Address routing fixes that without changing DB. Live read-only quote to synthetic
Abuja coordinates returned source google,~15km,fee₦5,000. No real GPS/order/payment.
70 storefront units, types/build and15 checkout/mapping browser checks passed.
23 focused backend tests passed. Full final backend suite:3,471 passed,5 skipped,0 failed (3,476 total).
Google service timeout8s; invalid/nonfinite/negative distances fall back safely.
Platform callers retain their default warehouse origin.

## Automatic totals — 2026-10-08
Selecting an address via suggestions/map/GPS, or editing complete delivery fields,
now refreshes the server quote after450ms. Shared delivery-payload builds the same
shipping input for manual quote/payment and use-automatic-quote. Pending geocode,
incomplete fields, demo mode and missing alcohol confirmation do not send a quote.
Quote requests abort on subsequent edits, old responses cannot replace totals.
Address remains editable while calculating; payment/update disabled during active
automatic request. No automatic order or payment. Failures retain manual retry.
Confirmed quote avoids duplicate refreshes until inputs are invalidated.

No backend changes. Existing REST road-distance fee and tenant authority retained.
Final:70 unit tests and17 checkout/delivery browser cases passed; typecheck and production build passed; no real orders, payments, GPS or emails.

## Effect dependency console error — 2026-10-08
Reported changed-length useEffect array came from hot reload retaining the old
array when quote was added during development. Current source has a fixed literal
dependency array. Added Next-supported // @refresh reset in use-automatic-quote
to remount during future edits. Production behavior unchanged. Browser automation
connection to user's tab unavailable; one manual reload may clear historical
console entry. Verified fresh live browser and focused automation results below.

Refresh verification:2 automatic-total browser cases passed. Fresh live checkout load/reload reported0 effect-dependency console errors.

### Checkout unavailable recovery — 2026-10-08
The local running backend returned500 even for a nonexistent product before any
stock/order changes. Identical safe probe returned404 after backend refresh.
Read-only delivery quoting remains healthy. Source/model/service validation and
23 focused backend checks passed; no speculative behavior change. Original500
stack was not recovered. Real committed diagnostic rejected by approval review
and not run; safe writes were transactionally rolled back and gateway blocked.
No persistent test orders/charges/stock changes. Existing checkout attempt kept.
Handoff: drinksharbour/docs/superpowers/specs/RESUME-wyn-city-checkout-unavailable.md.


## Multi-product quote recovery — 2026-10-09

REST normalizes cart lines by sorting and merging product/size identities. The
storefront quote route previously compared by array index, causing valid carts
to return502. `src/lib/quote-cart.ts` now matches lowercase SubProduct+size and
summed requested quantity. Missing, changed, extra and duplicate returned lines
remain rejected; the existing NGN arithmetic schema still validates totals.
Tenant prices, stock and delivery fees remain exclusively REST-authoritative.

Live reversed two-product quote returned502 before and200 after (NGN356,200).
Pasted five-product cart-state request returned200 after restoring stopped local
backend5001. No backend source change; no real orders/payments or persistent stock
writes.74 unit tests,18 checkout/delivery browser cases, typecheck and production
build passed. One initial cancellation assertion failure passed isolated and in
the final full rerun; no cancellation source change. Handoff:
/Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-wyn-city-quote-order.md.
Fixture quote sorting and a reversed-cart browser case prevent regression.
Local storefront3002 and backend5001 remain running. Changes uncommitted.


## Checkout requires customer login — 2026-10-09

Live /checkout and /checkout/return validate the store-bound customer cookie with
REST /customers/me before rendering. Guests go to /sign-in with checkout next;
sign-in/signup preserves the cart and return destination. Staff, other-tenant,
revoked/forged sessions and incomplete MFA cannot access checkout. Expired access
refreshes in /api/auth/continue with allowlisted checkout destinations; rotated
cookies are saved by a Route Handler. Auth availability errors fail closed.
Live /api/quote, /api/checkout and checkout status handlers also validate sessions
before invoking REST. Session refresh remains private/HttpOnly. Isolated demo
keeps its nonpaying design preview. REST integration policy for other tenant
clients is unchanged; this restriction is enforced by Wyn City's server.

Auth forms wait for provider readiness/hydration and use POST to prevent native
GET password submission. Checkout-directed sign-in explains that the cart is saved.
Checkout/delivery test fixtures now authenticate. Browser tests use webpack dev
to avoid the observed Turbopack Google-font import-map error; production still
builds with Turbopack. No real orders/payments or backend source changes.
Handoff and final test evidence:
/Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-wyn-city-checkout-auth.md.


Verification:74 unit tests, typecheck and production build passed.30 distinct
impacted browser cases passed across development batches and targeted reruns;
see central handoff for initial failures and their resolutions. Live anonymous
quote/checkout/status calls returned401. Production HTTP browser probing was
rejected by required HTTPS origins; no HTTPS production payment run was made.
PaymentStatus starts busy until initial verification completes, preventing an
early cancellation click from being ignored. Actions also wait for cart readiness.
No real orders, payments, stock changes, commits, pushes or deployments.


## Phase C local integration correction — 2026-10-26

The actual checkout Route Handler validated the customer but omitted its access
token on the REST checkout call, creating guest/unlinked backend orders. It also
allowed a second signed-in customer in the same browser to inspect the first
customer's signed checkout handle. Both failures were reproduced through actual
route modules against an isolated synthetic DrinksHarbour HTTP/Mongo fixture.

Corrected six focused server modules: drinks REST client, checkout-customer,
checkout-session and quote/create/status Route Handlers. Only post-validation
(and post-refresh) access tokens are forwarded server-to-server; the signed
checkout cookie binds customer, tenant and issuing key. Browser responses expose
no tokens. New unit coverage checks owner binding. Legacy unbound checkout cookies
and customer/key changes reject403 rather than silently create another charge.
Drain/reconcile old attempts before key replacement; transparent old-key recovery
is not implemented. See docs/checkout.md for this migration limit.

Before external application, staged patch actual-module pilot5/5 passed: linked
order/history and one provider initialization/order across retry; expired access
refresh persisted encrypted cookie and forwarded fresh token; cross-customer
create/status/cancel denied; legacy/key mismatch denied; channel withdrawal
blocked new quotes while accepted status/retry recovered. Final applied-source
pilot and required external units/types/build results will be appended after
verification. No private env file, real provider, application data, messages,
commit, push or deployment was used.


### Final applied-source local verification — 2026-10-26

Required external full units75/75 passed, strict typecheck exit0 and complete
Next16.3.8/Turbopack production build exit0. Actual applied source route modules
against the real local backend/isolated Mongo fixture passed7/7: customer linkage,
rotated token cookie persistence/forwarding, same-attempt once-only order/provider,
customer/key/legacy-cookie isolation, current channel withdrawal versus accepted
recovery, paid website report and signed late callback without stock reacquisition.
The focused actual Next/Playwright checkout suite passed8/8 in1.7m against its
independent synthetic API fixture, proving ordinary Next cookie transport.

Build/browser used a verification-only external preload to provide synthetic
configuration and prevent private dotenv contents reads; every process reported
private-dotenv-read-attempts=0. Normal app scripts/configuration and all source/type
checks remained intact. No private env, live provider, application database,
customer message, dependency install, commit/push or deployment was used.

Detailed cross-project commands/evidence and explicit hosted-production gates:
`/Users/mac/Documents/drinksharbour/docs/superpowers/plans/global-phases/phase-c-local-pilot.md`.
This is local compatibility evidence, not provider certification or approval to
activate the production country/channel. Automatic old-key recovery is not
implemented; drain/reconcile obligations before key replacement. Legacy unbound
checkout cookies fail403 and require store reconciliation.

## Initial git publication — 2026-11-27

Created the first local repository and pushed `main` to
`https://github.com/Pokerxer/Wyncity.git`. The first commit contained only
README.md; a second commit adds the standalone app source, docs, tests and
configuration. `.env.local`, build output, test output and `.DS_Store` stay
untracked/ignored; `.env.example` is tracked with empty credential values.
Verification before the second commit: 75/75 unit tests, strict typecheck and
production build passed. No deployment or live payment.
