# User portal redesign and recovery fixes

## Scope

The screenshots showed inconsistent navigation, oversized account forms, weak heading hierarchy, widely spaced plan actions, and a workout clock that had accumulated days of elapsed time. The Admin demo login had never been provisioned in the configured cloud database.

The updated User portal has one protected workspace with consistent navigation for overview, plans, exercise library, history, progress and profile. Desktop uses a persistent sidebar; smaller screens use an accessible menu with Escape-to-close and focus restoration. A shared top bar handles theme, account access and logout errors. The public landing page, original exercise SVG/GLB assets, API ownership rules and authentication protections remain intact.

## Design decisions

- Group profile fields into personal information, training preferences and optional measurements; keep the save action compact and explicit.
- Use a consistent page heading scale, spacing, card borders, control heights and action styling across all authenticated screens. Theme colors are scoped to the workspace.
- Give plan exercises stable columns, thumbnails, clear targets and smaller reorder controls. Plan names, descriptions, choosing exercises, CAS conflict handling and save-before-start behavior remain.
- Keep desktop workout tools beside the active exercise. On mobile, use a compact timer and horizontally scrollable exercise queue so the active exercise is reachable sooner. Set inputs and save actions remain explicit.
- Continue to label exercise illustrations/instructions according to their existing review status. No new fitness claims or invented analytics are introduced.

Research informed these choices; the implementation uses FitTrack's own components, palette and assets:

- [Hevy workout logging](https://www.hevyapp.com/features/track-workouts/): routines, targets and clearly recorded performed sets.
- [Hevy routine creation](https://www.hevyapp.com/features/gym-routines/): a reusable routine with an ordered exercise list and training variables.
- [Fitbod's workout-tab redesign](https://fitbod.me/blog/a-better-workout-tab/): prominent workout duration and focused exercise actions.
- [Strong](https://www.strong.app/): a training log centered on planning and recording workouts.

## Clock recovery

An unfinished running clock previously kept counting across days and could persist an inflated duration when paused. Each uninterrupted running interval now stops accruing after four hours on both server and client. The workout stays open, and the UI explains how to recover. Long elapsed values use hours/minutes/seconds.

An explicit, confirmed **Reset workout clock** operation sets elapsed time to zero and pauses it. Exercises, performed sets, plan references and the daily target remain unchanged. The API requires the owner, a valid session and CSRF token, the current version, and exactly one valid timer action. It rejects foreign access, invalid actions and stale writes. Completed historical records are not rewritten.

## Updated database and Admin access

The workspace URI points to the user's updated database. A separate Admin was provisioned with a generated private password; its real API login returned 200 with the admin role, and the overview authorization returned 200. The verification session was signed out. The curated catalog was seeded idempotently and reports 32 active exercises, four per required group.

The private credentials live in `.env.admin.local`, which is ignored by Git. `npm run provision:admin` creates or verifies that account without resetting/promoting conflicting existing accounts. Public demo passwords remain restricted to explicit local demo provisioning.

Updating a local `.env` does not update Render. The live site rejected the new Admin because its deployment still uses a different database configuration; the existing screenshot account is absent from the newly configured database. Deployment environment access is required to align the live URI. Existing records in the old database have not been deleted or migrated. See [Render's environment-variable instructions](https://render.com/docs/configure-environment-variables).

## Verification

- Production client build: passed.
- `npm run test:all`: 67/67 passed, including auth/RBAC, per-user ownership, plans, timer recovery/reset, sessions/history/analytics, configuration and asset checks.
- `npm run test:e2e -- --workers=1`: 18/18 passed in 1.4 minutes across Chromium desktop and 320px WebKit. All six User workspace screens passed axe checks in both themes. Responsive checks include 320, 768, 1024 and 1440px widths.
- The delayed-profile-response regression verifies that editing waits for loading and saved preferences survive refresh. Mobile menu Escape/focus behavior, both portal authorization flows and clock-reset persistence also passed.
- Desktop and 320px profile and workout screenshots were inspected visually. The plan editor is also captured by the recovery browser test.
- MongoDB test fixtures run sequentially in the full Node suite and allow 60 seconds for local process startup. This addresses Windows startup/resource failures without weakening API assertions.

The browser suite checks the real production build and API against disposable databases. It covers both portals, all User workspace screens, dark/light axe checks, mobile menu keyboard behavior, profile persistence, responsive widths, workout planning/logging/timers/history, concurrency/failure recovery, and preservation of saved sets after clock reset. This is automated regression and accessibility testing, not an independent certification or a full assistive-technology audit.
