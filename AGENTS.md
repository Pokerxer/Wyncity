# Wyn City storefront

Read README.md and docs/RESUME.md before changing this app. This is an independent
Next.js frontend that consumes DrinksHarbour REST; do not connect directly to its
MongoDB or import files from its repository. Single agent unless user requests more.
Keep components focused and below 300 lines. Private API credentials stay server-side.
Live mode never falls back to demo. Server owns prices, stock, payment and tenant.
Keep customer checkout handles bound to their signed HttpOnly cookie. Never trust
payment return URL claims. Live checkout pages and quote/checkout/status APIs must
validate a tenant customer session; do not reintroduce guest live checkout. Keep
cart-preserving sign-in and refresh cookie persistence in Route Handlers. Run npm test, npm run typecheck and npm run build.
Update docs/RESUME.md after meaningful changes. Do not commit/push/deploy unless asked.

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
