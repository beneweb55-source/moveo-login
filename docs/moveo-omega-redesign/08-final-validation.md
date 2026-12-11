# MOVEO OMEGA — Phase 1 validation ledger (historical)

> The checks below describe the earlier OMEGA foundation run; do not treat this as Phase 2 completion evidence. The current Phase 2 production-browser captures, route checks, interactions and Axe results are in [phase2-visual-validation.json](phase2-visual-validation.json) and their comparison in [10-phase-2-visual-comparison.md](10-phase-2-visual-comparison.md). The current route-by-route completion gate is [09-phase-2-audit.md](09-phase-2-audit.md).

| Check | Result | Evidence / caveat |
|---|---|---|
| Production build | Pass | Next.js compiled successfully and statically generated 57 pages in an isolated source copy using `.next-omega` so the pre-existing repository `.next`/port-3000 server were not touched. The source copy only overrides `distDir` to isolate the build output. |
| TypeScript | Pass | `npx tsc --noEmit`; final source also passed Next build's type check. |
| ESLint | Pass | `npm run lint`, no warnings in the final run. |
| Full test suite | Pass | 720 tests, 149 suites, 0 failures. |
| Whitespace | Pass | `git diff --check`. |
| Browser home widths | Pass for shell geometry | 1920×1080, 1440×1000, 1280×800, 768×1024, 390×844 and 360×800; all document widths exactly match viewport. Screenshots in `screenshots/`. |
| Browser route smoke | Shell pass / data blocked | 18 checks across 9 public routes × desktop/mobile returned page HTTP 200 with no horizontal overflow. TMDB requests failed with 500 because `TMDB_API_KEY` was not configured. |
| Mobile menu | Pass | Opens a single dialog; Escape closes after exit animation. |
| Header search | Pass for route transition | Enter routes to `/search/Spider-Man`; suggestion/results were unavailable because TMDB proxy is not configured. |
| Axe Core | Pass for tested state only | Zero WCAG 2.1 A/AA violations at desktop and mobile on home fallback. One incomplete check at each width; catalogue/player/auth screens with actual data were not audited. |
| Performance smoke | Recorded, not scored | Local production shell navigation/resource/layout-shift measurements and build bundle sizes are in `browser-validation.json`; APIs were failing, so these are not live-data performance claims or a Lighthouse score. |
| Real title / player / episode flow | Blocked | `/movie/550` and `/tv/1396` explicitly render “Impossible de charger ce titre”; TMDB proxy has no key. No real source/episode was available in this run. |
| Reference screenshots / DOM / styles | Blocked | Browser egress to MIAW and MOVIX closed. Fetched text research cannot substitute for direct visual evidence. |

## API responses observed in the production smoke

Counts reflect repeated browser checks, not distinct endpoint defects: `/api/tmdb-proxy` 500 (303), `/api/settings` 500 (10), `/api/admin/sections` 500 (10), `/api/auth/me` 401 (57), `/api/user/list` 401 (13), `/api/ping` 403 (29). Database configuration was missing; the unauthenticated list/profile paths redirected to login. The browser surfaced the explore request's Axios 500 as a page error; this is tied to the missing TMDB service configuration, not a successful catalogue result.

## Overall acceptance status

Source, build, tests and local shell responsiveness are validated. The user-required reference visual comparison and genuine populated MOVEO catalogue/player visual/interaction validation remain **incomplete**, not waived. A real score is deliberately withheld. Do not interpret this ledger as proof of MIAW/MOVIX visual fidelity or working streamed media.
