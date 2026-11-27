# Wyn City customer accounts

/sign-in, /sign-up, /account, /verify-email, /forgot-password and /reset-password
use independent Wyn City customer accounts. An account registered at another
DrinksHarbour tenant or on the platform cannot sign in here. The same email can
have independent passwords at multiple stores. Live checkout requires a signed-in tenant customer session; the cart survives sign-in.

## Private connection

Customer operations use DRINKSHARBOUR_API_URL + /customers with the configured
private DRINKSHARBOUR_API_KEY. The backend key selects the tenant; no visitor
supplies a tenant ID or role. There is no shared /api/users fallback or separate
DRINKSHARBOUR_AUTH_URL override. Tokens use a separate customer signing domain.

SESSION_SECRET must stay private and stable, at least 32 characters. Host-only
HttpOnly cookies encrypt access, refresh, tenant ID and pending MFA credentials.
The encryption is also bound to the store key, so switching/rotating that key or
using an old shared-account cookie requires a fresh sign-in. Cookies are Secure
in production and SameSite=Lax. Tokens never enter browser storage or responses.
Writes require the same website origin; responses disable caching.

/me validates the active account, tenant, password version and session revocation.
Refresh rotates once and returns tokens without a profile; the website fetches /me
again. Logout revokes the backend session and clears the cookie. Pending MFA has
five minutes and survives ordinary visibility/session checks.

## Verification and password recovery

Email codes and reset links belong only to the issuing tenant, persist on the
backend and are single use. Password reset revokes sessions and pending MFA.
The website sends its own origin for recovery; the backend must allow that origin:

TENANT_CUSTOMER_ORIGINS={"ACTUAL_TENANT_SLUG":["https://YOUR_STORE_DOMAIN"]}

Without a custom origin the backend uses the tenant DrinksHarbour subdomain.
Local localhost:3002 is allowed outside production. Do not change the platform
email origin for one store. No live emails or registrations are used by tests.

## Existing accounts

The backend migration derives namespaces from existing role/tenant ownership.
It does not assign platform users to Wyn City by email. Existing unscoped platform
accounts must register separately here. Staff identities remain platform-scoped.
Customer forms cannot request staff roles or another store's tenant.

Safe local sign-in return paths preserve shop filters. Signed-in profile details
fill only empty checkout fields. Matching a guest order email never grants account
ownership or history. Prices and stock remain owned by Wyn City SubProducts.

## Checks

npm test, npm run typecheck, npm run build and npm run test:e2e.
Browser tests use isolated REST fixtures; backend tests additionally exercise two
real local Mongo tenant accounts with the same email and different passwords,
cross-store token/code/reset/MFA rejection, session rotation and migration safety.


## Checkout identity correction — 2026-10-26

Quote, checkout and recovery requests forward only the access token obtained from
validating the encrypted customer session, including a freshly rotated token.
No incoming browser token, supplied email or customer ID determines backend order
ownership. Tokens remain server-only; order history uses the resulting backend
customer linkage.
