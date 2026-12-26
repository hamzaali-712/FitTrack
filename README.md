# FitTrack

FitTrack is a personal workout-tracking web application built with React, Vite, Tailwind CSS, React Router, Node.js, Express, MongoDB, and Mongoose.

## Live Deployment

- **Frontend (Vercel SPA):** https://fittrack-xi-black.vercel.app
- **Backend API (Render):** https://fittrack-api-608p.onrender.com
- **Health / Readiness (same-origin via Vercel):** `https://fittrack-xi-black.vercel.app/api/v1/health` · `https://fittrack-xi-black.vercel.app/api/v1/ready`

The project specifications are in [FitTrack-Professional-Docs/docs](./FitTrack-Professional-Docs/docs). They are the planning baseline; implementation and verification status is recorded here as work is completed.

## Requirements

- Node.js `24.22.0` (see `.nvmrc`; the packages require Node.js `20.19.0` or newer)
- npm `10.8.0` or newer
- A reachable MongoDB instance

## Local setup

1. Copy `.env.example` to `.env` and set `MONGODB_URI` to a reachable development database.
2. Install dependencies from the project root:

   ```powershell
   npm install
   ```
3. Start the API and client in separate terminals:

   ```powershell
   npm run dev:server
   npm run dev:client
   ```
4. Open the Vite URL printed in the client terminal. The client proxies `/api/v1` to the Express API.

After configuring a development MongoDB instance, seed the curated exercise catalog once or rerun it safely:

```powershell
npm run seed:exercises
```

Exercise discovery requires an authenticated user. Registration and profile routes are available at `/register`, `/login`, and `/profile`; the exercise library and details are at `/exercises` and `/exercises/:exerciseId`.

The API connects to MongoDB and awaits registered model indexes before listening. Startup reports a configuration, connection, or index-initialization failure and exits nonzero rather than serving an application that cannot persist data safely. `HOST` defaults to `127.0.0.1`; set it to a platform-required IPv4/IPv6 bind address only when appropriate. `GET /api/v1/health` is the API liveness check; `GET /api/v1/ready` reports whether MongoDB is connected.

## Authentication and portals

User sign-in is at `/login`; registration creates only the `user` role. The existing profile, plans, workouts, history, dashboard and exercise pages form the User portal. Administrator sign-in is at `/admin/login`, with an aggregate application overview at `/admin`. Admins can open their own User portal too. The backend independently protects `/api/v1/admin/*`. Admin access does not grant access to another member's workout records.

New passwords use bcrypt with cost 12 and a 72-byte UTF-8 limit. Existing Argon2 accounts still sign in and migrate to bcrypt on successful login when their password fits that limit; longer legacy passwords retain Argon2 verification without truncation. Existing accounts without a role behave as users.

JWTs expire after **30 minutes**, have fixed HS256, issuer and audience checks, and stay in HttpOnly, SameSite=Lax cookies (Secure in production). MongoDB stores only the token hash, CSRF hash, expiry and revocation state. Requests require both a verified JWT and a live MongoDB session. Logout revokes replay immediately. There is no silent refresh: sign in again after expiration. Pre-auth cookies remain short-lived opaque CSRF sessions and cannot authorize access.

The JWT signing key is domain-separated from the existing `AUTH_HMAC_SECRET`; keep that production secret private, random and at least 32 characters. Rotating it invalidates existing JWTs. **Deployment signs out old opaque authenticated sessions**; accounts and workout data remain intact. The Atlas URI, environment file, SVGs and deployment configuration are unchanged.

### Private Admin setup

For a real database, create a private Admin account with:

```powershell
npm run provision:admin
```

This explicit operator command uses the configured `MONGODB_URI`, generates a private password, and saves it to the git-ignored `.env.admin.local` file. It never runs at startup and never promotes or resets a conflicting existing account. Rerunning it reuses that private credential file. `ADMIN_EMAIL` and `ADMIN_PASSWORD` can be supplied for the first run; custom passwords must have at least 15 characters. Keep `.env.admin.local` private and store its credentials in your password manager.

Changing the workspace `.env` does **not** change Render. For the deployed backend, update `MONGODB_URI` under the service's **Environment** settings and choose **Save and deploy**. Do not change `AUTH_HMAC_SECRET` or `APP_ORIGIN` as part of a database URI update. A different database does not automatically contain accounts or workout records from the previous database; preserve the old database if records need to be migrated. [Render environment-variable instructions](https://render.com/docs/configure-environment-variables)

### Default demo logins

These public credentials are for an **explicitly seeded local demo only**. They are never installed automatically.

| Portal | Login username (email) | Password |
| --- | --- | --- |
| User | `user@fittrack.example` | `FitTrack-User-Demo-2026!` |
| Admin | `admin@fittrack.example` | `FitTrack-Admin-Demo-2026!` |

With `NODE_ENV=development` and a local MongoDB URI such as `mongodb://127.0.0.1:27017/fittrack_demo`, run:

```powershell
npm run seed:accounts -- --demo
```

The demo command refuses production and non-loopback MongoDB URIs, including Atlas. Use a separate demo environment; keep your cloud configuration intact.

For your existing cloud database, set private `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`, `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` in the process environment (or your untracked `.env`), then run `npm run seed:accounts`. Private seed passwords must have at least 15 characters, fit within 72 UTF-8 bytes, and differ from the public demo passwords. Use distinct, previously unused emails. Provisioning never changes an existing account's password or role, so rerunning it cannot promote an account that previously registered with a seed email. Remove seed variables after provisioning. There is no public role-assignment endpoint.

Browser tests use disposable local MongoDB replica sets and never seed the configured cloud database. See the [security implementation and verification report](./FitTrack-Professional-Docs/docs/RBAC-JWT-VERIFICATION.md) for architecture, coverage and limitations.

## User workspace

The authenticated pages share a responsive workspace with navigation for overview, workout plans, the exercise library, workout history, progress and profile. Profile settings are grouped into sections; plan rows show exercise artwork and aligned targets. Mobile navigation supports Escape and keyboard focus restoration. The workspace includes dark/light theme controls.

Workout clocks stop accruing a single uninterrupted run after four hours. **Reset workout clock** clears only elapsed time and pauses the timer after confirmation; exercises and saved sets stay intact. Existing completed history is unchanged. See the [portal design and verification report](./FitTrack-Professional-Docs/docs/USER-PORTAL-VERIFICATION.md).

## Checks

```powershell
npm test
npm run test:auth
npm run test:security
npm run test:all
npm run test:exercises
npm run test:deployment-smoke
npm run test:db
npm run build
```

The full Node suite runs database fixtures sequentially to limit memory use. For a low-memory Windows machine, run browser checks with `npm run test:e2e -- --workers=1`.

`npm run test:db` starts an ephemeral MongoDB replica set through `mongodb-memory-server` and verifies critical indexes, connection, and a temporary document write. Its first run downloads a MongoDB binary to the local package cache. `npm run test:auth` tests authentication/profile endpoints and `npm run test:exercises` tests catalog seed, search, filters, and details, each against an ephemeral replica set. These checks do not verify production Atlas access. `npm run smoke:deployment` makes read-only checks against `FITTRACK_DEPLOYMENT_URL` (SPA root, liveness, readiness, and anonymous session denial); it requires an HTTPS origin except for loopback testing and does not create user data.

## Current implementation status

**Module 01 — Foundation and Feasibility:** the client/server scaffold, design tokens, environment validation, API liveness/readiness routes, and baseline tests are implemented. The current API/config test suite passes (9/9), the production client build passes, and the Mongoose replica-set persistence test passes (1/1) against a temporary local MongoDB instance. A prior connection attempt using the local `.env` did not reach an Atlas primary (Mongoose server-selection failure with network errors); no persistent local MongoDB service is installed.

A licensed 3D feasibility candidate has been identified: [Open Anatomy 3D](https://github.com/MervinR07/open-anatomy-3d/tree/c050aa7b1bc56ceed668199b01ea017341928d7b) publishes male/female static GLB anatomy models and declares them CC BY 4.0 with required attribution ([model license](https://github.com/MervinR07/open-anatomy-3d/blob/c050aa7b1bc56ceed668199b01ea017341928d7b/LICENSE-MODELS.md), [attribution](https://github.com/MervinR07/open-anatomy-3d/blob/c050aa7b1bc56ceed668199b01ea017341928d7b/ATTRIBUTION.md)). The upstream project describes about 1M triangles and 147 named structures per model. The candidate is in a static relaxed pose and provides no exercise rig or animation, so it is not integrated and does not meet the P0 exercise-animation requirement. A rights-chain check and independent movement review are also still required before use.

[OpenGym3D](https://github.com/AssiamahS/opengym3d/tree/ea3a60130fdcfb3c4771e44d09f84ebab4ee9bae) is a second research lead: its pinned repository includes a 24-exercise GLB pack whose README and included license state MIT; its asset registry identifies the generated MPFB2 human and Mesh2Motion Pushup motion as CC0-1.0. The pack's Push-Up model/clip is now bundled as an explicitly unreviewed technical preview; the upstream rights chain and movement review are not independently verified. The public demo's model cards rendered blank during inspection, so the local preview is separately tested before use.

**Module 02 — Landing Page:** Implemented a responsive FitTrack landing page with feature, anatomy-preview, catalog-concept, illustrative progress, workflow, and closing sections. Navigation uses working in-page anchors, with account links now connected to Module 03. The landing page includes two simplified static SVG anatomy interpretations with visible Open Anatomy attribution in [client/public/assets/landing](./client/public/assets/landing). These are not mesh exports, 3D viewer content, exercise animations, or anatomy guidance. The source project declares CC BY 4.0, but its upstream rights chain has not been independently audited. Client production build, SVG XML parsing, image loading, in-page links, mobile navigation, reduced-motion behavior, and responsive widths from 320px to 1440px were checked. No new runtime dependencies were added.

**Module 03 — Authentication, Roles and Profile:** Implemented bcrypt cost-12 hashing with legacy Argon2 compatibility, normalized email registration, generic login errors, expiring and revocable MongoDB-backed JWT HttpOnly sessions, pre-auth CSRF rotation, origin/CSRF checks, shared login limits, User and Admin portals, backend role authorization, privilege-escalation rejection, protected profile editing, and safe operator-run account provisioning. The updated cloud URI passed a read-only connection check. See the [current security verification report](./FitTrack-Professional-Docs/docs/RBAC-JWT-VERIFICATION.md) for architecture, test evidence and operational limits.

**Module 04 — Exercise Catalog:** Implemented a unique-slug Mongoose catalog, an idempotent seed for 32 exercises, authenticated search, filters, pagination, and detail endpoints, and goal-based relevance ordering. The library and detail pages use the same catalog as the Module 06 workout-plan picker. The exercise integration suite passes 7/7 against a temporary MongoDB replica set. Seed verification on the managed database and qualified review of the draft instructions remain open. [Future pendings](./future_pendings)

**Module 05 — 3D Anatomical System:** Implemented a lazy-loaded Three.js/React Three Fiber viewer for the OpenGym3D Push-Up model, with the local GLB and poster, paused-by-default playback, play/pause/replay/speed controls, manual start, accessible status, and a poster fallback for unsupported WebGL or load failure. The UI explicitly labels this asset illustrative and not independently reviewed; it is not exposed as verified media through the API. The package license and upstream CC0 component claims are preserved in the asset attribution and register, but rights-chain and independent movement review remain pending, so P0 approval is not complete. Verification: production build passed (the lazy viewer chunk is 969.89 KB raw / 257.58 KB gzip, triggering Vite's 500 KB advisory); focused asset integrity tests passed (2/2); exercise API integration tests passed (7/7). Browser verification used mocked authentication/catalog responses and the actual local GLB: model loaded and rendered, starts paused in a push-up pose, playback/replay/speed controls worked, simulated WebGL failure showed the poster with controls hidden, and the 320px layout had no horizontal overflow. See [future_pendings](./future_pendings).

**Module 06 — Workout Plans:** Implemented strict MongoDB workout-plan records, paginated owner-scoped plan listing, create/detail/update/archive APIs, stable nested day/exercise IDs, contiguous positions, tracking-type validation, transactional 24-hour idempotency replay, and version compare-and-swap edits. The React editor supports searchable, muscle-group-filtered exercise selection, the exercise-library shortcut, up/down reorder, removal, and tracking-specific targets. FP-01 browser checks verified pagination, duplicate and capacity guards, saved edits after refresh, and both choices for recovering from a stale save against a disposable local MongoDB replica set.

**Module 07 — Workout Sessions:** Implemented owner-scoped MongoDB session snapshots, the one-active-session partial unique index, transactional/24-hour session start replay, exact plan/day snapshots, server-created performed sets, set-value CAS writes, terminal completion/abandon transitions, history/list reads, and React workout logging/resume UI. Module 10’s disposable-database browser flow verified start, save, refresh persistence, completion, active-session resume, abandon, and safe handling of a simulated 503; 320px and actual 200% zoom layouts also passed. See the [quality verification report](./FitTrack-Professional-Docs/docs/QUALITY-VERIFICATION-REPORT.md) and the [current workout verification report](./FitTrack-Professional-Docs/docs/WORKOUT-EXPERIENCE-VERIFICATION.md).

**Module 08 — Workout History:** Implemented paginated completed-session history and read-only session-detail UI. History remains owner-scoped, archived source plans do not hide completed snapshots, and detail responses preserve actual sets and exercise names. Verification: the session suite passed 7/7, including history pagination, cross-user detail isolation, invalid status filtering, and archived-plan snapshot readability. The Module 10 browser flow confirmed the performed set appears in history detail; 320px and actual 200% zoom layouts also passed. Cross-browser checks remain pending in `future_pendings`.

**Module 09 — Dashboard and Analytics:** Implemented authenticated, completed-only dashboard and progress summaries. The API validates IANA timezones, defaults to UTC, computes Monday-start local week boundaries, returns exactly bounded zero-filled week series, calculates completed sets and external-load volume from actual persisted sets, and excludes abandoned/in-progress workouts. Unit tests passed for the 1,330 kg·reps benchmark, duration-only volume exclusion, clock inconsistency, and timezone/Monday boundaries; integration tests passed for dashboard/progress, invalid timezone/weeks, cross-user isolation, and completed-only metrics. Dashboard/progress React routes and accessible chart/table equivalents are implemented. Module 10’s browser flow checked persisted workout totals (including 480 kg·reps) and the chart’s data-table alternative at 320px and actual 200% browser zoom; screen-reader chart review and cross-browser checks remain in `future_pendings`.

**Module 10 — Quality Engineering (verification performed; release gates remain blocked):** The current API/config, auth, catalog, plans, sessions/history/analytics, MongoDB, calculation, and asset suites passed (42 automated tests total); the production build passed. Browser E2E used a disposable MongoDB replica set and seeded test catalog to exercise registration/login, plan creation, performed-set save and reload, completion, history detail, dashboard, progress, active-session resume, abandon, and a simulated 503 save failure. The first 320px profile check found horizontal overflow; responsive navigation wrapping was corrected, then all nine authenticated screens passed the 320px no-horizontal-overflow check. Landing widths 320–1440px, plus landing and all nine authenticated screens at actual 200% browser zoom, showed no horizontal overflow. Mobile menu/skip-link keyboard smoke tests, reduced-motion preference, and selected 44px touch targets were checked. Full WCAG/axe and screen-reader audits and cross-browser runs remain outstanding. See the [quality verification report](./FitTrack-Professional-Docs/docs/QUALITY-VERIFICATION-REPORT.md). This does not clear the unreviewed 3D asset release gate.

**Module 11 — Deployment and Handoff:** The repository includes configurable API binding, startup index initialization, a read-only deployment smoke command, and the Vercel same-origin `/api/v1` proxy to Render. The public endpoints are listed above. The final sprint verified the integration locally. Live health, managed MongoDB readiness, provider settings, and release approvals remain separate checks. [Deployment verification report](./FitTrack-Professional-Docs/docs/DEPLOYMENT-VERIFICATION-REPORT.md)

See the consolidated [module status and remaining work](./FitTrack-Professional-Docs/docs/MODULE-STATUS-AND-REMAINING-WORK.md) before resuming development or deployment.

The static anatomy preview is a fallback, not the required verified 3D exercise demonstration. Module 01 remains incomplete: Atlas did not reach a primary, the Open Anatomy assets have no exercise rig/animation, rights-chain review is outstanding, and no movement clip has received independent review.

FP-03B adds 32 static SVG concept illustrations to the exercise library, detail pages, and plan picker. The app selects them by catalog slug. They are unreviewed concept art. Regenerate with `node scripts/generate-exercise-illustrations.mjs` and verify coverage with `node --test scripts/exercise-illustrations.test.mjs`. [Catalog illustration inventory](./FitTrack-Professional-Docs/docs/ASSET-REGISTER.md#8-fp-03b-catalog-illustration-inventory)

Every catalog exercise has a local SVG movement study. Use **Play movement** on the exercise detail page or for the current exercise in a workout. You can pause the demonstration and resume from the same frame. Playback is opt-in, pauses when the illustration leaves view or the tab is hidden, and uses a static image for reduced motion and asset failures. The movements are illustrative and await qualified review. `node --test scripts/exercise-motion.test.mjs` checks all 32 animations.

Start a day from the plan editor or choose a saved plan and day in **Today’s training** on the dashboard. The editor saves pending changes first. The server snapshots the selected day’s order and prescriptions from the reviewed plan version. If that version of the day is already active, FitTrack opens it again. If a different workout is active, FitTrack offers a link to resume it.

Set a daily target from **60 to 90 minutes**. The workout clock starts with the session, counts active workout time, and keeps its target and pause state after refresh. The last confirmed target becomes the default for new workouts on the same account and browser. Rest and timed-set countdowns have independent controls and recover in the same tab after a refresh. Reaching the target leaves the workout open for logging and completion.

Pick an exercise from the workout list or use **Previous** and **Next**. **Use targets** copies the prescription into a set’s fields. Confirm the actual values, mark the set complete, and select **Save set**. Workout progress uses server-confirmed sets. Unsaved edits stay in the open page across exercise navigation and can be reset to the confirmed values. Completed history and dashboard duration exclude paused intervals for timed sessions. Older completed sessions keep their recorded timestamp-based duration.

Run `npx playwright install chromium webkit` once, then `npm run test:e2e`. Playwright builds the production client and runs it with the real API and disposable MongoDB replica sets. The suite covers Chromium desktop and 320 px WebKit with axe and keyboard checks. See the [workout verification report](./FitTrack-Professional-Docs/docs/WORKOUT-EXPERIENCE-VERIFICATION.md) for results and reproduction commands.

The 25 [animated exercise studies](./client/public/assets/exercise-studies) remain a supplemental concept-art collection. Its 24 published exercise names and the Kettlebell Swing draft name are credited in the local study sources. Regenerate and test that set with `npm run generate:exercise-svg` and `npm run test:exercise-svg`.

The final-sprint full-workspace `npm audit` returned zero advisories on 2026-12-15. The existing dependency updates were retained. Vite's development and preview servers bind to loopback.

FP-04 keeps catalog results and pagination tied to the same response. Searching from a later page now sends one debounced request for page one. The landing page labels its static anatomy preview, and exercise detail pages identify the instructions as drafts awaiting qualified review. See the final-sprint report for local performance and regression results, plus the open Firefox, accessibility, content, and media review gates. Live deployment is outside this sprint. [Quality verification report](./FitTrack-Professional-Docs/docs/QUALITY-VERIFICATION-REPORT.md#fp-04-final-sprint-verification)
