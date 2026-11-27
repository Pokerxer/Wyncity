# Tenant customer accounts — completed 2026-10-08

Wyn City now uses /api/integrations/v1/customers with its private store API key.
No /api/users fallback. Signup/login, verification, recovery, MFA and sessions
belong only to the selected tenant. The same email can have different passwords
at different stores; platform/staff credentials are separate.

Encrypted HttpOnly cookies carry tenant identity and bind to the current store
key. Old shared cookies and key changes require sign-in. Accepted login revalidates
/me and refreshes an expired returned access token. Refresh responses contain only
tokens; /me is read afterward. No customer tokens are exposed to browser storage.
Guest checkout and customer-edited checkout fields remain supported.

Backend migration applied safely: 541 existing platform accounts preserved, zero
accounts reassigned. These users must register independently for Wyn City.
Recovery requires the actual tenant slug's custom origin allowlist on the backend;
local3002 is allowed outside production. See docs/customer-accounts.md.

Checks: 63 units, typecheck and final build passed. Full browser suite had48 passes;
its expired-login-token case was fixed, and all6 account journeys passed on rerun.
Backend full suite3454 passed (5 optional skipped), real isolated database/HTTP/
migration8 passed, API documentation3 passed. Actual local BFF invalid login401
verified without live registrations, emails or payments.

Main handoff: /Users/mac/Documents/drinksharbour/docs/superpowers/specs/RESUME-tenant-customer-auth-isolation.md.
Local preview remains localhost3002; backend localhost5001. No deployment/commit.
