# MOVEO visual validation, interaction QA and polish report

**Date:** 2026-12-10 (UTC)
**Branch:** `arena/0c791c2d-moveo-login`
**Scope:** independent validation and safe refinement of the existing MOVEO redesign. All changes remain uncommitted.

## Executive summary

The production build and browser route shell are healthy, the specified responsive widths have no horizontal overflow, and exercised navigation/search/menu/sort/retry interactions behaved as expected. Accessibility checks that ran after fixes reported **zero Axe violations** in four representative states. This is not a full-data or end-to-end streaming sign-off: the local runtime has no `TMDB_API_KEY` or `DATABASE_URL`. TMDB-backed content returns HTTP 500, authenticated routes lead to login, and title/player/provider flows cannot be validated with real title data. No catalogue fixtures or substitute metadata were added to conceal that limitation.

The most consequential verified repair is explicit, retryable failure UI for initial homepage, catalogue, search and detail loads, plus the removal of misleading placeholder artwork/metadata. Browser QA confirmed the retry controls trigger another request while preserving the truthful failure state when the service remains unavailable. Existing provider registry and player integrations were not replaced.

## Environment and method

- Built the optimized Next.js production bundle and ran it locally with `next start`; browser QA and Lighthouse used that production server.
- Used temporary Playwright Core 1.65.2, Sparticuz Chromium 158 and Axe/Lighthouse tooling under `/tmp/moveo-browserqa`; no permanent project dependency was introduced.
- Captured viewport and full-page PNGs with Chromium; inspected the current mobile homepage screenshot directly. Screenshots depict the real missing-data/error state, not fabricated populated content.
- Inspected the full current working diff, package/build configuration, route architecture, previous research notes, and the runtime logs. `/docs/moveo-product-redesign-research.md` records the earlier research, including its MIAW/live-site caveats.
- An initial external MIAW browser attempt was blocked (`ERR_CONNECTION_CLOSED`); fetched page text is documented in the research notes. Therefore no claim of a pixel-by-pixel MIAW comparison is made.

## Responsive route and visual checks

The homepage was captured at all five requested dimensions. Ten distinct routes were smoke-visited, including the principal catalogue, search, movie/TV detail and account/list routes. The browser recorded HTTP 200 for page document responses. In all **18 measured route/viewport observations**, `scrollWidth` equalled viewport width (no horizontal overflow).

| Viewport | Homepage capture | Result |
|---|---|---|
| 1440 × 1000 | `home-desktop-viewport.png`, `home-desktop-full.png` | Pass: document width 1440; no horizontal overflow |
| 1280 × 800 | `home-laptop-viewport.png`, `home-laptop-full.png` | Pass: document width 1280; no horizontal overflow |
| 768 × 1024 | `home-tablet-viewport.png`, `home-tablet-full.png` | Pass: document width 768; no horizontal overflow |
| 390 × 844 | `home-mobile-viewport.png`, `home-mobile-full.png` | Pass: document width 390; no horizontal overflow |
| 360 × 800 | `home-small-mobile-viewport.png`, `home-small-mobile-full.png` | Pass: document width 360; no horizontal overflow |

Desktop and mobile/full-page screenshots for catalogue pages (`/films`, `/series`, `/animes`, `/kdrama`), search, movie/TV detail, list and profile/login states are in `docs/visual-qa/`. Overlay states are `mobile-menu-open.png` and `mobile-search-open.png`. The requested viewport matrix applies to the homepage; other route captures use desktop 1440 × 1000 and mobile 390 × 844 where recorded.

**Observed content limitation:** no cards rendered in this local environment because catalogue requests failed; the homepage shows a featured-title error and catalogue retry panel. Category pages show disabled genre controls labelled unavailable, an explicit catalogue error, and a retry. Search and detail routes show explicit failure. Detail screenshots therefore do not show the actual episode selector, provider list or player. These are environment-blocked visuals, not validated normal-data layouts.

## Interaction checks actually executed

Playwright exercised and recorded the following actions (all passed unless noted):

- MOVEO logo navigates home; desktop TV navigation works; active desktop route indicator is present.
- Browser back and forward restore the expected route.
- Desktop search suggestions surface the service failure honestly; Enter submits to `/search/Heart%20of%20the%20Beast` and the search page displays its failure alert.
- Mobile search opens and submits to `/search/Heart`; its failure alert appears.
- Mobile navigation drawer opens, closes, and closes after choosing Movies; the route changes to `/films`.
- Catalogue sort changes from `popularity.desc` to `vote_average.desc`. The explicit catalogue retry control was clicked and a subsequent failed request returned to the same error state.
- Movie `/movie/1263337` and TV `/tv/66732` detail error states were observed; both retry controls were clicked and the error state returned after the failed request.
- Initial keyboard focus lands on the home link with a visible outline.

**Not verified:** successful populated catalogue/search/detail flows, login, authenticated list/profile behavior, working video playback, provider/source switching, episode selection, and any playback completion or subtitle behavior. `/my-list` and `/profile` were observed to resolve to the sign-in page while unauthenticated. The footer contains its home/logo destination; the decorative social icons no longer pretend to be working `#` links.

## Accessibility and performance checks

- Axe ran on home desktop, catalogue mobile, search mobile, and detail mobile failure states: **0 violations** in each. Axe recorded 39–42 passing rules per state and up to one incomplete/manual-review item; the report does not represent a complete WCAG audit.
- Lighthouse accessibility score: **100 desktop and mobile**, on the same error-state homepage. This does not substitute for keyboard/screen-reader testing across the populated application.
- Lighthouse performance lab score: **100 desktop**, **74 mobile**. Mobile LCP was 4.0 s and Total Blocking Time 530 ms; desktop LCP 0.6 s and TBT 0 ms. The tested homepage has no catalogue images, and Lighthouse estimated about 143–145 KiB of image-delivery savings and ~22 KiB of unused JavaScript. These are diagnostic lab results from the local error-state page, not field metrics or a representative populated-content performance guarantee. Full raw results are in `docs/visual-qa/lighthouse-desktop.json` and `lighthouse-mobile.json`.
- Browser result JSON recorded 40 console error/resource entries, chiefly expected 401/403 auth/network responses and repeated TMDB proxy 500s due to missing local configuration. The production-qa run recorded no uncaught page runtime errors. These expected API errors are disclosed, not counted as application success.

## Verified defects addressed

- Added explicit load-failure and user-triggered retry states for home featured/catalogue requests, all four catalogue routes, search and movie/TV details; stopped failed requests from masquerading as a legitimate empty result or a removed title.
- Added guarded TMDB image configuration and genre initialization error handling. Category genre controls are disabled and labelled unavailable when taxonomy cannot load; real endpoints/data remain the source of truth.
- Removed generated `picsum.photos` artwork substitutions and misleading missing-date/rating defaults in the audited card/hero/detail/profile surfaces. Missing metadata/art now stays absent or uses a neutral icon/placeholder.
- Added search-results H1, accessible labels for sort/genre controls, alert semantics for errors, current-route indication, and keyboard focus containment/Escape/return-focus behavior for mobile search/menu overlays.
- Removed nested main landmarks on affected pages, improved low-contrast error/footer copy, and replaced placeholder social `href="#"` links with noninteractive decorative icons.
- Kept existing TMDB requests, player/provider registry, provider integrations, authentication/data contracts and genuine service behavior intact.

## Independent regression checks

| Check | Result |
|---|---|
| `npm run build` | Pass; Next.js 15.5.29 generated all 57 static pages. Existing stale Browserslist data warning only. |
| `npx tsc --noEmit` | Pass |
| `npm run lint` | Pass |
| `npm test` | Pass: 720 tests, 0 failed |
| `git diff --check` | Pass |
| Browser production route smoke | Pass for the 10 visited route paths; page document responses were 200. Personal routes resolve to sign-in when unauthenticated. |
| Specified viewport horizontal overflow | Pass for all measured observations at the requested widths. |

## Limitations and next verification

The local environment does not provide `TMDB_API_KEY` or `DATABASE_URL`. TMDB catalogue/detail/search/config/genre requests return HTTP 500; unauthenticated endpoints can also return 401. As a result, no actual title content, provider list, episode data, streaming playback, or authenticated profile/list behavior could be tested. The MIAW visual comparison was blocked by direct-browser connectivity; only fetched textual references and the earlier source/research notes were available. The generated page screenshots chiefly document failure-state UI, not successful catalogues. Before release, repeat this matrix with deployment-equivalent TMDB/database configuration and a permitted test account, then exercise real movie/series data through provider selection and playback.

## Evidence index

- `docs/visual-qa/browser-qa-results.json` — 52 screenshot filenames, 18 route/viewport observations, executed interactions, Axe results, browser/network errors and local load observations.
- `docs/visual-qa/*.png` — viewport/full-page captures and overlay states.
- `docs/visual-qa/lighthouse-desktop.json`, `docs/visual-qa/lighthouse-mobile.json` — raw Lighthouse category/audit artifacts.
- `docs/moveo-product-redesign-research.md` — MIAW/MOVEO textual research, architecture audit and design rationale.
