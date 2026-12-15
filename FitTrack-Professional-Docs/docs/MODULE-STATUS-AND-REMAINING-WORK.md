# FitTrack — Module Status and Remaining Work

**Updated:** 2026-12-15

**Scope:** Modules 01–11 and their known deferred acceptance work.  
**Status:** FP-04 covers the technically actionable pre-deployment work. Live deployment is outside the final sprint.

This is the consolidated handoff for work still open in modules already started. “Implemented” does not mean production-ready: the verified 3D exercise gate, production database, accessibility, browser coverage, and deployment gates remain outstanding. The itemized deferred-work tracker remains in [`../../future_pendings`](../../future_pendings).

## Overall status

- The core application modules and Module 10 quality checks are implemented. Module 11 includes provider-neutral operations guidance and the Vercel routing configuration.
- The main authenticated flow was exercised against a disposable MongoDB replica set; this does not verify Atlas or production data.
- The P0 realistic, licensed, independently reviewed 3D exercise demonstration is still blocked. The current push-up clip is explicitly illustrative and unreviewed.
- The repository records the **Render API** and **Vercel SPA** URLs and the same-origin API proxy. Live endpoint and provider checks are outside this sprint. [Public endpoints](../../README.md#live-deployment)
- Production MongoDB readiness is unknown. A credential previously exposed in the conversation must be rotated and stored only in Render's secret settings; do not reuse it or paste a connection URI into chat.
- Module 11 preparation is limited to operations guidance, startup checks, and a read-only smoke command. Live provisioning and deployment require a separate release decision.

## Module-by-module status

| Module | Delivered | Work still open |
|---|---|---|
| **01 — Foundation and Feasibility** | MERN foundation, design tokens, environment validation, API liveness/readiness, baseline tests, and 3D feasibility investigation. | Verify connectivity to a private, rotated MongoDB deployment; no persistent local MongoDB was available and the prior Atlas attempt did not reach a primary. Complete the 3D source-rights review and obtain a realistic rigged model with at least one independently reviewed exercise animation. Static anatomy assets do not satisfy this gate. |
| **02 — Landing Page** | Responsive landing page with navigation, features, anatomy artwork, and analytics preview. FP-03 corrected the static SVG gradients, sizing, descriptions and source credits. | Complete independent source-rights review and replace the static preview when a licensed exercise animation passes independent movement review. |
| **03 — Authentication and Profile** | Registration, login, logout, server-backed sessions, CSRF/origin protection, rate limits, profile routes, and protected client flows. FP-02 verified labeled fields, validation feedback, focus, and automated axe checks in Chromium and Playwright WebKit. | Complete hands-on screen-reader and remaining contrast review. |
| **04 — Exercise Catalog** | Search/filter/detail APIs and a deterministic 32-exercise seed covering the eight required groups. FP-03B matched 32 static concept illustrations to catalog slugs and integrated them into library cards and detail pages. [FP-03B inventory](./ASSET-REGISTER.md#8-fp-03b-catalog-illustration-inventory) | Run and verify the seed against the configured managed database. Have a qualified reviewer validate exercise instructions, difficulty, equipment, and safety notes. The exercise text and concept art remain unreviewed. |
| **05 — 3D Anatomical System** | Lazy-loaded Three.js/R3F Push-Up illustration. FP-03 verified controls, focus, on-demand rendering while paused, and poster fallbacks for WebGL, context, model and module failures. See [`ASSET-REGISTER.md`](./ASSET-REGISTER.md#7-fp-03-technical-verification-and-performance). | Verify the exact pack export and obtain independent rights and movement approvals. Approved exercise media remains a P0 release gate. |
| **06 — Workout Plans** | Owner-scoped create/edit/archive flows, searchable catalog picker, up/down reorder, stable nested IDs, and stale-version recovery. FP-01 verified these workflows against a disposable local MongoDB replica set. FP-03B added catalog thumbnails to the picker. | None for FP-01 or the FP-03B picker integration. |
| **07 — Workout Sessions** | Persisted session snapshots, performed-set logging, recovery, completion/abandonment, concurrency and idempotency protections. FP-02 verified start, save, resume, complete, abandon, and simulated save-failure recovery in Chromium and Playwright WebKit. | Run the Firefox workflow checks. |
| **08 — Workout History** | Owner-scoped, paginated history and read-only completed-session detail. FP-02 verified the list and performed-set detail in Chromium and Playwright WebKit. | Run the Firefox history checks. |
| **09 — Dashboard and Analytics** | Completed-only dashboard/progress, documented calculations, timezone validation, and chart/table alternative. FP-02 verified chart and table semantics, keyboard access, and completed totals in Chromium and Playwright WebKit. | Perform hands-on screen-reader testing, run Firefox checks, and obtain product approval before changing the current UTC default timezone. |
| **10 — Quality Engineering** | Automated suites and disposable-database browser flows. FP-02 covered Chromium and Playwright WebKit at 320px, Chromium at actual 200% zoom, reduced motion, and keyboard navigation. The FP-04 full-workspace npm audit returned zero findings. [Final-sprint verification](./QUALITY-VERIFICATION-REPORT.md#fp-04-final-sprint-verification) | Complete the Firefox lane, remaining manual contrast and assistive-technology testing, and performance verification on representative hardware. The lazy 3D viewer remains 969.26 kB minified and triggers Vite's 500 kB advisory. |
| **11 — Deployment and Handoff** | Configurable bind host, startup index initialization, tested read-only smoke command, documented Vercel and Render URLs, and a Vercel rewrite for same-origin `/api/v1` requests. [Deployment verification report](./DEPLOYMENT-VERIFICATION-REPORT.md) | Verify provider access, deployed routing, Render's allowed origin and trusted-proxy settings, and the managed replica set. In an authorized release check, confirm seed/index behavior, backups and restore, monitoring, staging smoke, authenticated staging flows, and provider rollback. |

## Cross-cutting release gates

Before calling the product production-ready:

1. **3D P0:** Finish rights-chain and independent movement review; publish only approved media and preserve an accessible fallback.
2. **Data and security:** Verify the managed replica set, rotated private credentials, owner isolation, indexes, backups/restore, and production HTTPS/session/CSRF configuration.
3. **Accessibility and compatibility:** Complete the full screen-reader/axe review and supported-browser matrix.
4. **Deployment evidence:** Deploy to staging, run the read-only smoke command and authenticated scenarios, record results, and rehearse the selected provider's rollback process.
5. **Performance:** Measure the landing page and 3D viewer on representative mobile hardware and networks. The current measurements use a local development machine and a disposable database.
6. **Approvals:** The product, technical, 3D media, and release sign-offs in the master plan are still unsigned.

## Verification snapshot

Module 10 recorded **42 passing automated tests** and its browser checks in [`QUALITY-VERIFICATION-REPORT.md`](./QUALITY-VERIFICATION-REPORT.md). Module 11 validation subsequently passed the API/config (10), database (1), auth (7), exercise (7), plan (4), session/history/analytics integration (7), analytics calculation (4), and deployment-smoke (6) test commands; the production client build passed with the known 3D chunk warning. The smoke harness used mocked responses and a loopback HTTP fixture—not a deployed FitTrack URL or production database.

## Optional scope, not core completion claims

The master plan lists the larger 80–120-exercise catalog, 6–10 verified clips, sub-muscle heatmaps, body-metric history, advanced PR analytics, light mode, password recovery, custom exercises, and starter plans as P1/stretch work. The rest timer is implemented on the workout session page. The catalog supplies static concept illustrations and optional motion studies for all 32 exercises. Independent movement and rights reviews remain required for verified animations.

## Timed training and catalog motion

The plan editor saves pending edits before starting a workout. Today’s training on the dashboard starts the chosen saved plan day. Both open the same session timer, with all selected exercises, a current exercise, elapsed session time, and a resumable countdown. The countdown stays separate from performed sets. Server confirmation remains the source of saved completion.

The live smoke check verified the public SPA, liveness, readiness, and same-origin anonymous session denial. Verification of deployed proxy trust settings and managed database operations remains open.
