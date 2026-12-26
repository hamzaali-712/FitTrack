# RBAC and JWT implementation review

Date: 2026-12-26. Branch: `feature/secure-jwt-rbac`. Changes are local; no deployment, push or pull request was performed.

## Architecture and boundaries

| Layer | Existing architecture and change |
| --- | --- |
| Client | Vite/React SPA, React Router, AuthContext and credentialed same-origin fetch. Existing pages and assets are retained. Added admin login, protected admin overview, role-aware routing and handling for expired-session API responses. |
| API | Express 5 routers for auth, profile, exercises, plans, workout sessions and analytics. Added a dedicated admin router with authentication followed by an admin-role guard. All API responses disable caching. |
| Persistence | Existing Mongoose/Atlas connection, schemas, startup indexes and transactional workout operations remain. User adds an enum role defaulting to user. AuthSession retains hashed tokens, CSRF hashes, TTL and revocation records. No cloud data migration is required. |
| Authorization | All private routers use shared session verification. Current user and role are loaded from MongoDB on each protected request. Plan/session/analytics queries continue to scope reads and writes to the authenticated user's ID. |
| Deployment | Existing Vercel-to-Render same-origin API proxy and environment loading remain. Production configuration still requires HTTPS and a private AUTH_HMAC_SECRET. |
| Assets | SVGs, GLB, source notices, theme and existing workout controls are preserved. Asset checks now measure current detailed artwork against explicit raw and gzip budgets. |
| Verification | Node tests cover API/database/configuration/calculations/assets. Playwright serves the production build with real Express routes and disposable MongoDB replica sets, separated per browser. |

## Access matrix

| Resource/action | Anonymous | User | Admin |
| --- | --- | --- | --- |
| Landing/login/registration | Allowed | Allowed | Allowed |
| CSRF bootstrap | Rate limited | Existing session | Existing session |
| Profile, catalog, workout pages/API | 401 / login redirect | Own data | Own data |
| Admin login | Credentials and admin role required | Generic denial | Allowed |
| Admin overview API | 401 | 403 | Aggregate counts only |
| Admin overview UI | Admin login redirect | Access-restricted page | Allowed |
| Set role through registration/profile | Rejected | Rejected | Rejected |
| Change another member's workout | Denied | Denied | Denied |

Public registration explicitly creates the user role and rejects unexpected fields. Profile updates keep their existing field allowlist. The API exposes no role assignment or account promotion endpoint. Admin provisioning is an operator-run command; it never resets or promotes existing accounts.

## Authentication design

- bcrypt cost 12 for new passwords, with explicit 72-byte UTF-8 validation. Existing Argon2 hashes verify normally and migrate on successful login when the password fits bcrypt. Longer legacy passwords retain their original hash.
- HS256 JWTs contain subject, unique token ID, issuer, audience, issue time and a 30-minute expiration. Verification pins the algorithm, issuer, audience and maximum age, checks required claims, then finds the unexpired, unrevoked token hash in MongoDB. Role claims supplied by clients are never used.
- The existing private AUTH_HMAC_SECRET derives separate JWT signing key material using a fixed HMAC domain label. No new cloud credential is required. Secret rotation invalidates JWTs.
- Cookies use HttpOnly, SameSite=Lax, Path=/ and Secure in production; no token is returned to browser JavaScript or stored in local/session storage. Existing origin checks and synchronizer CSRF tokens remain required for mutations and login.
- Pre-auth opaque sessions expire after 10 minutes, rotate on login/registration, and never authorize authenticated access. Old authenticated opaque sessions are intentionally rejected after deployment.
- Login throttling remains MongoDB-backed across instances. Logout revokes the session server-side and expires the browser cookie. MongoDB expiration is checked synchronously, without waiting for TTL cleanup.
- There is no refresh-token mechanism. After 30 minutes the user signs in again. Browser API 401 responses clear the React session; backend enforcement remains authoritative even if a tab displays stale UI.

## Account provisioning

The README documents default local demo User and Admin credentials. `npm run seed:accounts -- --demo` only accepts a non-production loopback MongoDB URI with an explicit port. It refuses Atlas and is never called at application startup. Browser fixtures provision demo accounts only inside disposable databases.

`npm run seed:accounts` requires private SEED_ADMIN_EMAIL/PASSWORD and SEED_USER_EMAIL/PASSWORD values; passwords must have at least 15 characters, fit the bcrypt limit, and differ from the published demo passwords. Emails must differ. `$setOnInsert` preserves existing hashes/roles and prevents promotion through seed-email collisions. Use fresh emails and remove seed secrets after provisioning.

## Verification evidence

- `npm run test:security`: 14/14 passed; tests cover password hashing, legacy migration, Unicode limits, required JWT claims, rejected algorithms, signature verification, expiration, unknown/revoked sessions, cookie flags, CSRF/origin rejection, role injection, current database roles, deleted users, admin-login denial, rate limits and safe seed behavior.
- `npm run test:all`: 65/65 passed across server, database, ownership/isolation, plans, workout logging/history/analytics, timers, deployment smoke helpers and assets.
- `npm run build`: passed. The existing optional Three.js viewer still produces a bundle-size advisory.
- `npm audit --audit-level=low`: passed with zero known vulnerabilities across production and development dependencies.
- Fresh connection and read-only `ping` against the user's updated MongoDB URI: passed. Automatic index creation was disabled for this connection; no application records were written.
- `npm run test:e2e`: **14/14 passed** in 1.1 minutes across Chromium desktop (1440x960) and WebKit mobile (320x720), using the production client build, real API and separate disposable MongoDB replica sets. The suite checks the actual SameSite=Lax Set-Cookie response header in both browsers because Windows WebKit reports SameSite=None in cookie metadata. HttpOnly isolation and logout replay denial also passed.

The browser scenarios cover administrator login and session hydration, aggregate overview, user/admin portal navigation, User denial from Admin UI/API, rejected profile role injection, protected-page return after login, expired-session redirection, and the existing complete workout flow (registration/login, catalog and plan selection, workout ordering, set persistence, timers, refresh recovery, completion/history/analytics, failure recovery, concurrent writes, static art fallback and stale-plan handling). Axe checks cover dark/light portal screens and existing workout screens; layouts are checked at desktop and 320px WebKit widths. Desktop and 320px Admin screenshots were also inspected visually.

The initial full test run exposed stale asset assertions: current static SVGs reach 18,939 bytes, movement SVGs reach 52,452 bytes, and some animate transforms instead of path coordinates. Updated tests preserve existing assets and require self-contained safe SVGs, distinct studies, repeating nonconstant poses, stationary reduced-motion views, and budgets of 20/55 KiB raw and 4/8 KiB gzip for static/motion assets respectively. No SVG was regenerated or modified.

## Limits and operational notes

These checks verify the local implementation, not an independent penetration test or a blanket compliance certification. No production accounts were seeded and no private Atlas data was changed. Live cloud connectivity passed a read-only ping; deployed application behavior remains separate from disposable-database regression tests. Actual production proxy/TLS settings must preserve Secure cookies and the configured allowed origin. Existing exercise/3D content-review gates remain outside this security change.

Ponytail was used. Requested Impeccable and UI UX Pro Max skills were not present in the local skill directories. Existing styles and accessibility checks were used for the new screens.

## Design references

- [OWASP authorization guidance](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html): least privilege, permission checks on every request, and authorization tests.
- [OWASP session guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html): cookie protection, expiration, session renewal at authentication and invalidation.
- [jsonwebtoken documentation](https://github.com/auth0/node-jsonwebtoken): algorithm, issuer, audience and expiry verification options.
- [bcrypt.js documentation](https://github.com/dcodeIO/bcrypt.js): UTF-8 input limits and truncation behavior.
