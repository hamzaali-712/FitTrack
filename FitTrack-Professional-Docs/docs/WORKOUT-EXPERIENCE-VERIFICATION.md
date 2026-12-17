# Workout experience verification

The feature was developed on `feature/fittrack-motion-timer` from GitHub `main` at `6929d49`. Browser tests serve the production build against the Express API and seed all 32 exercises into disposable MongoDB replica sets. Each browser project has its own database so the real authentication rate limits apply independently.

## Findings and changes

| Finding on `main` | Change |
| --- | --- |
| Plan save and workout start had separate client locking, and session creation accepted whichever plan version the server read. | One editor action saves the draft, then starts the selected day with the confirmed plan version. A stale version opens the existing conflict review. |
| Duplicate starts relied on an active-session check, and duplicate-key recovery tried to read inside the aborted transaction. | The one-active-session database index stays authoritative. Recovery looks up the winning record outside the transaction. The client reopens only a matching active snapshot automatically. |
| The main elapsed display counted wall-clock time. The pausable clock was the set/rest countdown. | The server tracks elapsed running time, a 60–90 minute target, and pause state. History and dashboard duration use the confirmed active time. Legacy history still derives duration from the original timestamps. |
| Set drafts lived directly in the rendered session, and concurrent writes could lose edits or leave misleading save labels. | A single mutation runs at a time. Confirmed set values drive progress, and the form keeps draft fields separate when it reconciles after a conflict or ambiguous response. |
| Exercise selection, illustration, and logging were split across the timer and an all-exercise form. | The selected exercise has one panel for its prescription, review-labeled illustration and instructions, countdown, and performed sets. The ordered exercise list shows confirmed progress for every exercise. |

New sessions use a 60-minute default, or the last target this account confirmed in the current browser. Pausing the workout has no effect on rest or set countdowns. Workout time and completed sets recover from the API. Countdown and exercise selection recover from the same browser tab. Unsaved set edits live in the open page.

## Reproduce locally

```sh
npm ci
npx playwright install chromium webkit
npm run test:e2e
node --test scripts/*.test.mjs server/test/app.test.js server/test/env.test.js
node --test --test-concurrency=1 server/test/*.integration.test.js
npm audit --json
npm audit --omit=dev --json
```

The browser suite covers registration, sign-in, plan creation and reordering, versioned starts, duplicate clicks, timed and weighted sets, exercise navigation, movement playback, static fallback, target validation, elapsed and countdown recovery, and completion through history and analytics. It also exercises a failed plan save, a successful start with a lost response, a conflicting active session, a failed set save, and a concurrent set update. Accessibility coverage combines axe WCAG A/AA checks in both themes with keyboard activation and focus assertions.

## Results

| Check | Result |
| --- | --- |
| Chromium desktop, 1440 × 960 | 4 passed |
| WebKit mobile emulation, 320 × 720 | 4 passed |
| Axe on the plan editor and active workout in light and dark modes | 0 violations in either browser |
| Unit and app smoke tests | 32 passed, including coverage for all 32 exercise animation assets |
| Existing database integration tests | 26 passed |
| Production build | Passed. Vite warned that the existing 3D exercise viewer chunk is 969.26 kB before gzip. |
| Full and production-only npm audits | 0 reported vulnerabilities |

The full browser journey confirmed one completed workout, two completed sets, and 480 kg·reps of resistance volume. Tests used desktop Chromium and mobile-emulated WebKit on Windows with disposable test data. The test fixture uses system fallback fonts so browser runs are independent of external font services.
