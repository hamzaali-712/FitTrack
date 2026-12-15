# FitTrack — Module 10 Quality Verification Report

**Run date:** 2026-11-20
**Status:** Partial — recorded QA checks passed, but release acceptance remains blocked by unrun audits and the unresolved 3D asset gate.
**Repository base revision:** `4b1ea98` (`main`); the tested source also includes the uncommitted responsive CSS fix noted below.
**Environment:** Windows; Node.js `v24.22.0`; npm `11.19.1`; Vite `8.3.8`; disposable MongoDB replica set (`mongodb-memory-server`); integrated browser/Playwright runner (browser build/version not exposed).
**Data:** A disposable test account and a freshly seeded 32-exercise catalog. No production or real-user records were used.

## Automated checks

| Command | Result |
|---|---:|
| `npm test` | PASS — 9/9 |
| `npm run test:auth` | PASS — 7/7 |
| `npm run test:exercises` | PASS — 7/7 |
| `npm run test:plans` | PASS — 4/4 |
| `npm run test:sessions` | PASS — 7/7 |
| `npm run test:db` | PASS — 1/1 |
| `npm run test:analytics` | PASS — 4/4 |
| `npm run test:3d-asset` | PASS — 2/2 |
| `npm run test:exercise-svg` | PASS — 1/1 |
| `npm run build` | PASS |

Total automated tests reported by these suites: **42 passed, 0 failed**.

The production build continues to warn that the lazy 3D viewer chunk is 969.89 KB raw / 257.58 KB gzip, above Vite's 500 KB advisory threshold. This report does not include a performance benchmark or resolve that warning.

## Browser checks

The integrated browser was connected to a disposable API backed by a temporary replica set and the catalog seed. The manual end-to-end flow:

1. Registered and signed in with a disposable test account.
2. Created a plan, added the first seeded catalog exercise, and saved it.
3. Started a workout, recorded 8 reps at 60 kg, marked the set complete, saved, and refreshed.
4. Confirmed the values persisted; completed the workout and verified its completed history detail contains the same actual performed set.
5. Verified the dashboard reports the completed session and progress reports **480 kg·reps**.
6. Started another session, resolved `/workout/active` to that session, and abandoned it.
7. Intercepted a set-save request with HTTP 503; the UI displayed `Save uncertain` and the error message, with no `Saved`/`Confirmed by server` success status.
8. Exercised sign-out and sign-in in the same disposable environment.

Responsive and keyboard smoke checks:

- Landing page widths 320, 360, 375, 768, 1024, and 1440 CSS pixels: no horizontal overflow.
- Profile, exercise library, plans, plan detail, workout, history, history detail, dashboard, and progress at 320 CSS pixels: no horizontal overflow.
- The initial 320px profile check found a 668px document width caused by the profile header links. Mobile profile header wrapping and mobile touch target sizing were adjusted in `client/src/index.css`; all nine authenticated screens then passed the 320px overflow recheck.
- Selected mobile controls in profile, workout, and progress were measured at or above 44 CSS pixels, including checkbox labels. The progress data-table disclosure summary is 44px.
- Actual browser zoom was raised to 200% from a 1280px desktop viewport (resulting in a 640 CSS-pixel layout viewport and 2x device pixel ratio). The landing page and all nine authenticated screens had no horizontal overflow at that zoom.
- Keyboard tab reaches the landing skip link with a visible focus outline. The mobile navigation button opens and closes its menu and exposes its expanded state. Reduced-motion preference was active during a smoke check; decorative animation duration resolves to a near-zero value.
- The progress chart includes a data-table alternative, and profile form controls were checked for associated labels.

These are focused manual browser checks, not a Playwright CLI suite or a complete WCAG conformance audit. No screen reader, axe scan, Safari/Firefox/Edge, landscape-device, or production deployment test was run.

## Acceptance status and remaining gates

| Area | Status |
|---|---|
| Existing automated API, persistence, ownership, business-rule, and asset suites | PASS |
| Production client build | PASS, with the noted 3D chunk advisory |
| Main account → plan → performed workout → history/analytics browser flow | PASS against a disposable local database |
| 320px layout and selected touch targets | PASS after the profile-header correction |
| Save failure is not presented as confirmed success | PASS with simulated 503 |
| Actual 200% browser zoom, landing and nine authenticated screens | PASS |
| Full automated/manual accessibility audit | NOT RUN |
| Cross-browser matrix | NOT RUN |
| Verified, independently reviewed 3D animation required by the release plan | BLOCKED; Module 05 asset rights and movement review remain unresolved |
| Configured MongoDB Atlas deployment | NOT VERIFIED in this run |

The full deferred-work list is maintained in the repository-root `future_pendings` file. Module 10 browser/test results do not imply production readiness or clear the outstanding 3D release gate.

## FP-02 Accessibility and Cross-Browser QA

Verification ran on 2026-12-14 using Playwright 1.61.1, axe-core 4.14.1, and a loopback Vite/Express app backed by a disposable MongoDB `rs0` replica set with the 32-exercise seed. The final 320px matrix used local fallback fonts so that third-party font availability did not affect the results.

| Verification | Passed | Failed |
|---|---:|---:|
| Existing backend tests, Node test runner with `--test-concurrency=1` | 36 | 0 |
| Frontend production build, `npm run build` | 1 | 0 |
| FP-01 acceptance regressions, Chromium | 9 | 0 |
| Chromium 149.0.7827.55 keyboard and workflow checks | 20 | 0 |
| Playwright WebKit 26.5 keyboard and workflow checks, including the corrected skip-link retest | 18 | 0 |
| Layout checks at 320px, 14 per browser | 28 | 0 |
| Chromium browser zoom at 200%, from a 1280px viewport to 640 layout CSS pixels | 14 | 0 |
| Chromium axe page/theme states, confirmed after reruns | 42 | 0 |
| WebKit axe page/theme states, confirmed after reruns | 38 | 0 |

Firefox 151.0 was installed, but the headless Windows runner timed out before opening a page. Default launch and graphics configuration retries produced `RenderCompositorSWGL failed mapping default framebuffer`. No Firefox workflow or axe result was recorded. WebKit here is Playwright's Windows build. [Mozilla compositor issue](https://bugzilla.mozilla.org/show_bug.cgi?id=1693011)

**Coverage.** The browser journeys exercised registration, login rejection and recovery, profile save, catalog search and detail, plan editing and the picker, workout start and set save, refresh and active-session resume, completion and abandonment, completed history and actual performed sets, and dashboard/progress. A simulated workout-save 503 verified that the alert appeared, the edit stayed available, and retry succeeded. The chart check verified keyboard scrolling, 26-week label spacing, and a captioned table whose counts matched the completed-workout totals. Keyboard checks covered skip-link focus and landing position, mobile menu focus and Escape, route transitions, form errors, picker entry, and the completed-workout focus target. Announcement semantics were checked through browser automation, including accessible names, descriptions, live-region roles, and the table's accessibility snapshot.

**Findings and fixes.** The Chromium baseline run returned 9 workflow checks passed and 9 failed, with 11 of 42 axe states reporting issues. Fixes included the landing menu's visible and accessible name, the skip-link and route focus behavior, error associations and invalid-field focus, reduced-motion scrolling, plan editor heading and picker focus, workout outcome focus and set grouping, and the keyboard-scrollable chart and captioned table. Theme-aware text, form boundaries, errors, and focus colors corrected measured contrast failures. For example, the previous light-theme error text measured 1.38:1 and the primary button label measured 2.77:1. In the final computed-color sample, the progress control boundary measured 4.23:1 in dark mode and 3.73:1 in light mode. Its keyboard focus outline measured 6.52:1 and 7.08:1. [WCAG 2.2 contrast criteria](https://www.w3.org/TR/WCAG22/#contrast-minimum)

**Axe interpretation.** Fourteen initial post-fix scans reported dark foreground colors with light backgrounds, or the reverse, while the harness switched themes in the same page. Each flagged state was rerun in a fresh context initialized to its target theme. All 14 fixed-theme rescans returned zero violations. Axe still marked 885 Chromium and 792 WebKit element occurrences for contrast review across the final scans. These counts include repeated elements across states and themes.

**Remaining verification.** Hands-on screen-reader testing, the contrast cases axe marked for review, Firefox coverage, and actual browser zoom outside Chromium remain open. The build still reports the existing lazy 3D bundle size advisory.

## FP-03B Exercise Illustration Integration

Verification ran on 2026-12-15 with Node.js 24.17.0, npm 11.13.0, Vite 8.3.8, Playwright Chromium 149.0.7827.55, Playwright WebKit 26.5, and axe-core 4.14.1. The browser tests used the production client build on loopback with the Express API, a disposable MongoDB replica set, and the seeded 32-exercise catalog. Browser contexts used local fallback fonts and reduced motion.

| Check | Passed | Failed |
|---|---:|---:|
| Existing backend tests via `node --test --test-concurrency=1 'server/test/*.test.js'` | 36 | 0 |
| Existing exercise study, SVG accessibility, and 3D asset tests | 5 | 0 |
| New coverage and static SVG checks in `scripts/exercise-illustrations.test.mjs` | 2 | 0 |
| XML parsing across landing, supplemental studies, and catalog illustrations | 66 files | 0 |
| Catalog inventory comparison against the seed and existing study filenames | 1 | 0 |
| Deterministic SVG regeneration | 32 files | 0 |
| Existing FP-01 browser regression checks in Chromium | 9 | 0 |
| Catalog browser behavior and layout checks | 18 (9 per browser) | 0 |
| axe scans of library, Push-Up detail, and plan picker in light and dark themes at 320px | 12 (6 per browser) | 0 |
| Production client build via `npm.cmd run build` | 1 | 0 |

Browser coverage exercised all three library pages, the 32 detail pages, and the 32 picker rows at 320px. It included search, combined filters, relevance ordering, 1280px library and detail framing, descriptive alt text, decorative thumbnails, and keyboard focus on picker open and Escape. Simulated missing SVGs, an unmapped slug, and a broken API reference image exercised the fallback paths. The Push-Up API still returned unverified media flags, the app deferred the 3D viewer request until activation, and the existing poster appeared when WebGL was unavailable. The static artwork was also inspected in a contact sheet and in screenshots of the 320px layouts.

Initial browser runs hit four test setup and timing failures. The SVG decode check assumed fixed intrinsic pixel dimensions for SVGs with only a viewBox. The filter and pagination checks sampled cards while requests were replacing the results. Repeated test-account creation reached the local fixture's registration limit. The passing runs checked aspect ratio and decoding, waited for the exact catalog response and corresponding cards, and used a fresh disposable database.

The axe scans produced zero confirmed automated violations. Each browser flagged 326 element occurrences for manual contrast review, including repeats across states. The 32 catalog SVGs total 45,670 bytes. Vite still reports the existing 969.26 kB minified lazy 3D chunk advisory.

Independent 3D rights and movement review, qualified review of exercise content, manual contrast review, hands-on screen-reader testing, and Firefox coverage remain open. [FP-03B asset inventory](./ASSET-REGISTER.md#8-fp-03b-catalog-illustration-inventory)

## FP-04 Final Sprint Verification

The 2026-12-15 run used Windows, Node.js 24.17.0, npm 11.13.0, Vite 8.3.8, and isolated loopback fixtures with a disposable MongoDB replica set. The browser fixtures used the production build and a 32-exercise seed. Live deployment, managed MongoDB access, and production smoke checks were outside the sprint.

Catalog pages now show a loading status while a new query is pending and draw the page number, count, and cards from the same response. Typing a new search from a later page starts at page one when the debounce completes. The landing menu names the static anatomy preview, and the exercise detail labels instructions as draft content awaiting qualified review. Reduced-motion settings now eliminate CSS transitions, and the skip link shows its focus outline immediately. Client-side navigation moves focus to the new main content before paint.

| Automated command or check | Passed | Failed |
|---|---:|---:|
| `npm test` (API/config) | 10 | 0 |
| `npm run test:auth` | 7 | 0 |
| `npm run test:exercises` | 7 | 0 |
| `npm run test:plans` | 4 | 0 |
| `npm run test:sessions` (sessions, history, analytics) | 7 | 0 |
| `npm run test:db` | 1 | 0 |
| `npm run test:analytics` | 4 | 0 |
| `npm run test:exercise-svg` | 1 | 0 |
| `npm run test:3d-asset` | 2 | 0 |
| `npm run test:deployment-smoke` (local fixture) | 6 | 0 |
| SVG accessibility and catalog mapping tests | 4 | 0 |
| Standalone SVG XML parsing | 66 files | 0 |
| `npm audit` (full workspace) | 1 | 0 |

The integration commands ran in sequence. All 53 automated tests passed. The first audit attempt could not reach the registry from the sandbox. The approved retry returned zero advisories, including zero high or critical findings. No dependency changes were needed for this run.

### Local performance and content consistency

On Windows build 26300 with an Intel Core i5-8250U, 8 GB RAM, and Chromium 149.0.7827.55 at 320px, the unthrottled loopback landing page reached DOM content loaded in 221 ms in one fresh context. It requested 349,687 bytes of JavaScript and 53,914 bytes of CSS on the uncompressed fixture. No viewer JavaScript or GLB request was made on landing. The production build passed with the existing 969.26 kB minified viewer advisory (257.48 kB build gzip). Representative mobile and network measurements remain open.

Authenticated API reads ran sequentially, with three warmups and 20 measured reads per endpoint against one local test account and the seeded replica set. The timings include receiving the response body.

| API read | p50 | p95 |
|---|---:|---:|
| Catalog page | 21.5 ms | 24.8 ms |
| Exercise detail | 14.9 ms | 17.2 ms |
| Plan list | 15.3 ms | 17.2 ms |
| Dashboard summary | 19.6 ms | 22.8 ms |

FP-04's six browser checks passed. They verified the static anatomy label, absence of eager viewer requests, catalog loading without stale rows, a single request when searching from page two, retry of the active query after a simulated 503, draft instructions, and the unreviewed Push-Up API status. The existing structural/mapping tests confirmed that all 32 concept illustrations still match the seed. No exercise instruction was approved or changed.

### Browser accessibility and media

| Browser check | Passed | Failed |
|---|---:|---:|
| FP-01 workout-plan regressions, Chromium | 9 | 0 |
| FP-02 workflows, Chromium and WebKit | 38 (20 + 18) | 0 |
| FP-02 320px layouts, Chromium and WebKit | 28 (14 per browser) | 0 |
| FP-02 source-build axe scans, Chromium and WebKit | 80 (42 + 38) | 0 |
| FP-03 technical media and fallback checks, Chromium | 14 | 0 |
| FP-03B catalog and picker behavior, Chromium and WebKit | 18 | 0 |
| FP-03B production axe scans, Chromium and WebKit | 12 | 0 |
| Production skip-link and rendered contrast checks, Chromium and WebKit | 8 | 0 |
| FP-04 catalog, content, and performance checks, Chromium | 6 | 0 |

The Chromium FP-02 scanner reported zero axe violations across 42 production page and theme states after the motion fix. Its numerical contrast helper could not parse the production build's three-digit light surface color (`#fff`). The unchanged FP-02 suite passed in both browsers against Vite's source build, and an independent production check measured a minimum 4.23:1 control-border and 6.52:1 focus-outline contrast in dark mode, and 3.73:1 and 7.08:1 respectively in light mode. Those same four production contexts passed keyboard skip-link visibility and focus transfer. Full manual contrast and screen-reader review remain open.

Earlier browser attempts surfaced transition and focus issues, the three-digit contrast parser limitation, slow external font requests, and disposable-account rate limits. The final runs used an isolated database per lane and local fallback fonts. The FP-01 rerun passed its two previously timed-out cases, and the final WebKit run passed the previously failing client-navigation focus check. Existing test sources were preserved.

The Firefox retry timed out during headless launch after the Windows software compositor failed to map its framebuffer. It produced zero application, layout, or axe results. Chromium and WebKit results cover their respective engines.

The FP-03 media harness passed all 14 checks. SwiftShader rendered the viewport at 1280px in a median 1,337 ms from activation to controls (three runs), and in 1,039 ms in one 320px run. The viewer and GLB transferred 3,655,346 bytes of uncompressed response bodies after activation. The poster fallback passed with WebGL disabled, a lost context, a failed GLB request, and a failed viewer import. Those checks verify playback and recovery. Independent export provenance, license-chain and movement approval, and qualified review of the exercise instructions are separate release gates. [Asset register](./ASSET-REGISTER.md)

### Verification after merging main

Merge commit `2c2b46b` incorporates `7b97a59` and `ee5b5c0`. The Vercel configuration, ignore rules, and MongoDB connection timeout match the incoming main branch byte for byte. The README retains the public endpoint section from main. Local checks verified the Vercel build settings, API rewrite order, and SPA fallback. The same 53 automated tests passed serially after the merge, the production build passed with the existing viewer chunk advisory, and the repeated full-workspace npm audit returned zero advisories. The checks used local fixtures and did not contact the hosting endpoints.

The merged production build passed all 53 targeted browser checks across the FP-01 plan workflows (9), FP-04 catalog and performance checks (6), skip-link and contrast checks (8), catalog and picker behavior (18), and library, detail, and picker axe scans (12). The axe scans found zero automated violations. The four authenticated API samples had p95 times of 16.8–38.7 ms on loopback. There were zero eager viewer requests.

## Catalog motion and workout timer

The catalog has 32 animated SVGs with their own exercise slugs, accessible names, and reduced-motion fallback art. The 3D Push-Up candidate retains its separate review status. The workout timer runs on the existing persisted session route. Saving a plan and starting training captures the selected exercises and targets. Starting today’s goal uses the selected stored plan day. The current exercise and countdown state are retained in the current tab, while performed sets and completion still use the existing server APIs.

The serial test run passed 56 tests against disposable MongoDB fixtures. XML validation parsed all 98 SVGs. The full npm audit returned zero advisories. On the live site, the read-only smoke command passed the SPA root, API liveness, MongoDB readiness exposed by the API, and anonymous session denial. The updated local environment passed the application configuration validator. Its separate read-only MongoDB connection attempt returned `ECONNREFUSED`; credentials and configuration values were excluded from the run output.

The production build passed with the existing lazy 3D viewer chunk advisory. Chromium 149 and Playwright WebKit 26.5 each rendered and measured motion on all 32 catalog SVGs. Both engines passed the plan-to-timer flow, the dashboard’s today and resume actions, timer persistence and expiry, saved-set progress, reduced-motion behavior, and recovery from a missing motion SVG. Four axe scans of the workout and dashboard at 320px reported zero violations. The timer panel was also inspected at 320px and 1280px. Manual screen-reader and independent exercise review remain open.

The nine existing FP-01 plan editor browser regressions passed on the final isolated run. A prior run timed out in the save check for the 20-exercise plan. No existing test source was changed.
