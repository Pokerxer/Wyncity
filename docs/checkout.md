# Checkout and payment recovery

Updated 2026-10-08 (delivery map and dropdowns). Wyn City is an independent REST storefront. Private API
credentials stay on the Next.js server; DrinksHarbour owns tenant identity,
SubProduct/Size retail prices, shipping fees, stock reservations and Paystack.

## Customer journey

1. Sign in to a Wyn City tenant customer account before opening `/checkout`.
   Guests return to checkout after sign-in with their cart preserved.
2. Review bottles, quantities and contact details. Autofill only fills empty
   fields and preserves customer edits.
3. Choose pickup or delivery. Delivery requires address, city, state and Nigeria.
   State and LGA use searchable keyboard-accessible dropdowns. Alcoholic bottles require the existing 18+ confirmation placeholder.
4. Update total to receive a current tenant quote. Quotes do not require contact
   details. Cart, contact, delivery or age edits invalidate the current quote.
5. Continue to Paystack. A new attempt rechecks the quote. A changed or missing
   quote requires review and another click before creating the order.
6. Hosted Paystack collects payment. `/checkout/return` asks the server to verify
   payment; URL query parameters are never proof of payment.

## Recovery rules

- One attempt UUID persists in browser localStorage across refreshes and tabs.
  It stores a SHA-256 request fingerprint and minimal purchased quantities;
  names, email, phone, address and credentials are not stored in this record.
- Matching retries replay the same idempotency key directly, allowing recovery
  even after the order reserved stock. Ambiguous failures keep the attempt.
- Definitive 400/401/403/409 rejection of a newly issued key removes that key;
  existing-key replays retain it. A signed HttpOnly cookie also prevents a new
  key from replacing an unfinished browser checkout.
- Supported browsers serialize checkout submission and cleanup with Web Locks.
  Component submission guards also prevent rapid duplicate clicks. Backend
  transaction/idempotency guarantees remain authoritative.
- Pending/uncertain checkout: check again or cancel the abandoned checkout.
  Ready checkout: resume the validated hosted Paystack link.
- Paid: show order number and total, subtract only the originating quantities,
  preserve later additions and record cleanup to prevent duplicate subtraction.
- Cancelled: preserve the cart and allow another checkout. Needs-review payments
  instruct the customer to contact the store before ordering again.
- Missing browser cookie: show that no checkout is associated with this browser.
  If storage or the originating snapshot is unavailable, preserve the cart.

## Code map

- `src/components/checkout-form.tsx`: page composition and summary.
- `src/components/checkout/cart-items.tsx`: thumbnails and quantities.
- `src/components/checkout/use-checkout.ts`: quote context and attempt submission.
- `src/components/customer-fields.tsx`: contact autofill and delivery fields.
- `src/components/payment-status.tsx`: verified result and recovery controls.
- `src/lib/checkout-contract.ts`: response schemas, NGN arithmetic validation.
- `src/lib/checkout-attempt.ts`: safe attempt parsing, hashing, locks, payment URL.
- `src/lib/checkout-cart.ts`: purchased quantity reconciliation.
- `src/lib/checkout-session.ts`: signed checkout ID and originating attempt.
- `src/app/api/quote`, `checkout`, `checkout/status`: explicit server routes.

Quote responses must match submitted item IDs, sizes and quantities, have NGN
currency, finite positive prices, consistent item arithmetic and consistent
totals. Payment links require HTTPS, exactly checkout.paystack.com, no credentials
and no non-default port. Mutations require same-origin requests. Browser-supplied
prices, tenant IDs and payment status remain rejected by strict request schemas.

## Verification

Run `npm test`, `npm run typecheck`, `npm run build`, and `npm run test:e2e`.
The dedicated `tests/browser/checkout.spec.ts` uses
`tests/fixtures/checkout-api.mjs` on the isolated fixture server. Hosted payment
navigation is intercepted; no real orders, email or charges are created.

Production still needs the configured tenant API key with quote/checkout scopes,
HTTPS SITE_URL, stable SESSION_SECRET, and working backend Paystack settings.
Fixture tests verify storefront behavior; they do not exercise a live charge.


## Delivery location workflow

The platform checkout mapping workflow is adapted into small independent Wyn City
components: AddressSearch, DeliveryMap, DeliveryFields and SearchableSelect.
Select Delivery to use address suggestions, click the map, drag its pin or press
Use my location. GPS runs only after that button is pressed. Selecting an address
or map position fills street/city/state/postcode and coordinates; choose the LGA
explicitly. State changes clear the previous LGA and reload its list. Manual
street/city/state edits remove an outdated pin and postal code. Delivery/lookup
changes invalidate the tenant quote. Pending selected-location lookups prevent
checkout from using the previous address, and late responses cannot overwrite
manual edits. Map/suggestion/LGA failures keep manual address entry available.

The fixed `/api/delivery/[action]` route supports only autocomplete, details,
reverse, lgas and maps-script. It derives the backend host from the configured
DRINKSHARBOUR_API_URL; it does not expose tenant REST credentials, accept arbitrary
URLs, or forward browser authority. Geocoding responses require Nigerian country
and recognizable state, bounded coordinates and safe field lengths. The map SDK
uses the backend's existing Google Maps loader; that SDK includes its Google
browser key, so the provider key must support the storefront's authorized domains
and API restrictions. Backend Places/Geocoding configuration is shared with the
platform. No new Wyn City secret or public REST key is required.

Optional shipping fields: lga (max100), postalCode (max20), coordinates:
`{ latitude: number, longitude: number }`. Coordinates must be finite, paired and
within latitude[-90,90]/longitude[-180,180]. Extra coordinate/price fields are
rejected. The REST checkout saves coordinates to existing
Order.shippingAddress.coordinates and adds optional Order.shippingAddress.lga;
no data/index migration is needed. Delivery fees remain the tenant REST quote's
regional fees; map coordinates do not authorize client-calculated prices.

Provider implementation reference:
[Google Advanced Markers](https://developers.google.com/maps/documentation/javascript/reference/advanced-markers).
Tests use a local fake SDK and address API; the live map was separately loaded
in a fresh local browser without placing an order or sharing actual GPS.

Selected-address lookups finish even when focus moves away. Checkout waits while
a location lookup is pending; manual address/city/state/LGA edits cancel stale
responses. Verification:70 unit tests,20 checkout/auth/mapping browser tests,
types/build and backend full suite (3,463 passed,5 skipped) passed2026-10-08.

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


## Customer and issuing-key binding — 2026-10-26

The validated customer access token is forwarded server-to-server for quote,
checkout and recovery. Refresh remains in Route Handlers and persists the rotated
encrypted auth cookie before checkout. The signed checkout cookie now contains an
opaque binding to customer, tenant and issuing API key. Switching customer or key
cannot read, verify, cancel, replay or replace that browser's checkout.

Older checkout cookies without the binding fail closed with403. Do not silently
clear an outstanding attempt or start another charge to bypass this boundary;
reconcile it with the store. Another account using the same browser also needs
its own clean checkout context after the original obligation is resolved.
Automatic recovery under an old API key is not implemented: keep the issuing key
available until its accepted attempts are drained/reconciled, then rotate and
require sign-in. Restoring the original approved connection/account can recover
its bound cookie; do not share keys with the browser.

Local evidence comes from actual Wyn route/client/session/schema modules calling
the actual DrinksHarbour Express/Mongo API on a disposable29128 fixture. Only Next
request-cookie context and provider transport are replaced. This proves local
contracts, not hosted Next cookie transport or a hosted Paystack roundtrip.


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
