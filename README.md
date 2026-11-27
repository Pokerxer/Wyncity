# Wyn City storefront

Independent Next.js app for designing Wyn City's beverage store. No DrinksHarbour
source imports, shared node_modules, database connection or admin credentials.

## Start

`npm install`, then `npm run dev` → http://localhost:3002.
The local preview is configured for Wyn City live REST data. The example config
contains no private credentials. Demo mode remains available for isolated design
checks with clearly marked illustrative prices.
Demo checkout cannot take payments. When a private API key is configured, demo
mode can still load published hero banners from `/banners`; catalogue and
payments remain demo. Without a key, the banner slider is omitted.

## Connect Wyn City

Copy `.env.example` to `.env.local`. Set `STOREFRONT_MODE=live`, the full
`DRINKSHARBOUR_API_URL` ending `/api/integrations/v1`, and a Wyn City API key
created in DrinksHarbour settings with `storefront:read` and `checkout:write`.
Set `SESSION_SECRET` to a random 32+ character secret and `SITE_URL` to the exact
public website origin (HTTPS in production). Restart the app after editing env.
Never prefix the key with NEXT_PUBLIC. The key controls tenant isolation.
Live failures show an error; they never silently switch to demo data.

For product WhatsApp orders, set `WHATSAPP_NUMBER` to the store's international
number (country code included), and optionally `WHATSAPP_ALTERNATE_NUMBER` for a
second contact. `SITE_URL` supplies the canonical product link in the draft.
The button below Add to cart opens a chat with the selected size, quantity and
listed price; the customer sends the draft and the store confirms price,
availability and delivery. This does not create a checkout or mark an order paid.
Unconfigured contacts disable the button; design preview disables real orders.

## Pages

`/` displays the banner slider, live drink categories and available product
selection, occasion shortcuts, ordering guide, WhatsApp contacts and FAQ.
The shared footer includes collection shortcuts, ordering/FAQ links, configured
WhatsApp and phone contacts, and a back-to-top link. Demo omits real contacts.
Category links open filtered shop views. Product content streams independently;
catalogue failures leave the rest of the homepage usable and never show demo
products in live mode. `/shop` displays API banners
above catalogue browsing and filters. Only banners with placement `shop` appear on the shop; homepage artwork is
not used there. Both hero sliders advance every five seconds when there are
multiple banners, with hover/focus pause and a pause control. Navigation sits above
the banner so the full artwork remains visible. `/product/[id]` displays bottle details and size/cart controls, with a dedicated
skeleton and retry boundary. Related bottles stream separately; their catalogue
metadata is advisory-cached for 60 seconds, while displayed offers, prices and
stock are read fresh. Root, shop and cart recovery share loading primitives.

## Customer accounts

`/sign-in` and `/sign-up` use independent tenant customer accounts through
the private Wyn City REST API key. Accounts from other stores cannot sign in here. `/account` shows the customer profile and sign-out. Email verification,
password recovery and encrypted HttpOnly sessions are included. Empty checkout
fields can use the signed-in customer's details. Live checkout requires a verified
tenant customer session; guests are redirected to sign-in with their cart saved.
See `docs/customer-accounts.md` for connection, email-link behavior and verification;
`docs/RESUME-tenant-customer-auth.md` records the final isolation checks.

## Design

`src/app/globals.css` and `src/styles/`: Tailwind v4 tokens and utilities.
`src/store/`: Redux cart mirror, typed hooks and browser listener middleware.
`docs/styling-and-state.md`: styling, state, loading and verification conventions.
`src/config/brand.ts`: storefront name and editorial copy.
`src/components/`: header, API banner slider, catalogue, cart and checkout components.
`src/lib/demo.ts`: illustrative catalogue, isolated from live requests.
`src/lib/drinks.ts`: server-only REST client.
`docs/design.md`: design brief and architecture.
`docs/RESUME.md`: latest verification and remaining setup.

Cart contents are stored in this browser. Prices are estimates until the server
quotes the cart. Checkout IDs are bound to a signed HttpOnly website cookie.
This app exposes specific storefront operations, not an unrestricted API proxy.
Verify payment through the server after Paystack returns; query parameters do
not establish payment. Failed/abandoned payments may be cancelled from the
return page. Keep attempt IDs across retries. Outstanding attempts remain bound
to their original DrinksHarbour key. Drain or reconcile outstanding attempts before replacing that key: automatic old-key recovery is not implemented, and a replacement key requires a fresh sign-in.

## Check

`npm test`, `npm run typecheck`, `npm run build`.
`npm run test:e2e` checks demo and live-mode websites against local API fixtures
on isolated ports (3003 and 3005), without creating real checkouts.

The catalogue validates and loads every REST product page, then shows 12 products
at a time. Search spans names, origins, flavour notes, drink types and sizes;
category, in-stock and price/name sorting apply to the complete catalogue.
The navigation search button opens a modal on every page; submitted searches
open the shop and preserve any current shop filters. `/` opens search, and
Escape closes it.
The search modal includes product thumbnails and metadata suggestions, recent
searches, drink-type shortcuts and a clear control. Suggestions match names,
origins, flavours and sizes, with loading/retry/no-match feedback; free-text
search remains usable if suggestions fail. Client suggestions expire after one
minute and never supply authoritative prices or stock.
The navigation Cart button opens a responsive cart drawer with quantity and
removal controls, product thumbnails, estimated subtotal and a link to checkout.
The drawer slides in and out, respecting reduced-motion preferences. Product-card cart
buttons add single sizes directly and open a size picker for multiple sizes.
Saved carts sync
across tabs. Demo and live browser carts use separate storage keys.

Before public launch: configure the backend Paystack webhook, test real hosted
Paystack with test credentials, confirm Wyn City branding/catalogue, add contact
and legal details, and place rate limiting at the hosting edge. No live payments
or production deployment are performed by this setup.

Checkout and recovery guide: [docs/checkout.md](docs/checkout.md).
# Wyncity
