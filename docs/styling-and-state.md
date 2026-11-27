# Styling and client state

Tailwind v4 is CSS-first (`postcss.config.mjs`, `src/styles/theme.css`). The existing
palette maps through `@theme inline`; brand variables still referenced by complex
utilities are retained in the base layer. Preflight is intentionally omitted to
preserve browser defaults and the reviewed design. Next owns font asset URLs.

Use standard utilities for new simple layout, spacing and typography. Existing
surfaces use focused `@utility ui-*` definitions in `src/styles/*.utilities.css`
for their nested states, descendant styling, container queries and exact animation
geometry. Add the utility class explicitly in JSX. Original semantic classes are
stable DOM/test hooks; they do not provide visual styles. Keep complete literal
utility names separate from template expressions so the Tailwind scanner sees them.
Only `src/app/globals.css` is imported by the root layout; it imports theme and
utility definitions. There is no legacy stylesheet import chain.

Redux Toolkit owns the client cart mirror. `StoreProvider` creates a store per
mount/request, and `src/store/hooks.ts` provides typed selector/action bindings.
The slice stays pure. Listener middleware owns persistence, cross-tab sync,
focus/open refresh and aborted stock requests. Storage keys and normalized saved
cart format are unchanged. There is no application cart Context or provider shim.
Do not put credentials, checkout handles or payment authority in Redux.

The detail route starts its authoritative offer fetch and advisory catalogue
fetch concurrently. It awaits only the offer and streams related content through
Suspense. Awaiting `Promise.all` at page level would block the purchase UI again.
Only advisory catalogue reads use `revalidate: 60`; related cards re-read their
ranked offers without caching, so displayed price and stock are fresh. Ordinary
shop, cart, quotes, payments and offer reads remain `no-store`. Fetch cache keys
include the private tenant authorization header; no process-global catalogue map.
The route relies on its no-store offer for dynamic rendering, rather than
`force-dynamic`, which would also disable the advisory cache.

Shared loading primitives live in `src/components/loading/`. Status wrappers
use `role="status"`, `aria-busy` and screen-reader copy; decorative skeletons
are hidden from assistive technology. Reduced-motion disables the shared shimmer.
The product error boundary uses Next 16.3.8's `retry` callback (not `reset`).
404s retain the not-found page. Advisory failures omit recommendations.

`npm run test:e2e` clears both isolated Next build directories before starting.
Computed-style probes run in demo and live, with full-page captures at 1440,
390 and 320. Migration baseline captures live in ignored `.migration-baselines/`;
`MIGRATION_BASELINE=1` creates them, and `MIGRATION_COMPARE=1` compares each
surface with them. Comparisons attach a pixel diff and allow only 0.2% rendering
noise. Default runs use geometry/color invariants without requiring private,
ignored baseline files on another checkout. Never refresh baselines to hide drift.
