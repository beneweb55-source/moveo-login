# Phase 2 product audit — current branch

**Branch:** `arena/0c791c2d-moveo-login` (active). No commit or push. This document distinguishes repository evidence from a design-completion claim.

## Baseline review

The pre-phase-2 work did not replace every route. It added the OMEGA tokens, homepage discovery rail and hero fallback, carousel/card refinements, and some player copy. The app is an App Router application: its real visual routes live under `app/`; the API routes are not pages. Catalogue/detail routes are client-rendered and depend on the existing same-origin TMDB proxy. The current local runtime has neither `TMDB_API_KEY` nor `DATABASE_URL`, so previous captures mostly show genuine error/empty states, not populated product flows.

This phase continues that implementation. The four standard catalogues now replace the reused, tall general hero with a purpose-built editorial catalogue introduction and a direct jump to the actual result/filter region. Existing filters, sorting, result counts, error/retry and infinite-scroll contracts remain in the route components. Shared route-specific presentation has also been extended to search, detail/player surroundings, library/profile, auth, header/footer and the poster-card system.

## Route-by-route completion matrix

`Substantive redesign` requires a changed layout/hierarchy and route-specific components or interactions, not token inheritance. Statuses below remain conservative.

| Route | Existing structure / Phase 2 change | Status |
|---|---|---|
| `/` | Featured TMDB-backed hero, discovery entry points, resume history, featured grid and content carousels. Existing OMEGA work changed composition and fallback. No live catalogue data is available in this runtime. | **Partially reconstructed** — important work already exists; populated-data visual validation and further editorial hierarchy still pending. |
| `/films` | Replaced generic full-height featured hero with new catalogue title/intro; retained genre/sort controls, count, active genre clear, skeleton/error/retry, grid and infinite scrolling. | **Substantially reconstructed, data validation blocked** — the catalogue-specific page hierarchy changed; real result density and filter behavior must be rechecked with TMDB. |
| `/series` | Same route-specific catalogue introduction; existing TV filtering/sorting/result/error/pagination remains. | **Substantially reconstructed, data validation blocked**. |
| `/animes` | Dedicated intro, preserved movie/TV switch and genre/sort controls, results and retry states. | **Substantially reconstructed, data validation blocked**. |
| `/kdrama` | Dedicated intro, preserved format switch and Korean-language discovery/filter flow. | **Substantially reconstructed, data validation blocked**. |
| `/turkiye` | Already had a dedicated verified-catalogue composition, subtitle filters and evidence-qualified empty state; retained rather than replacing those data/rights rules. | **Route has a distinct design; interaction and populated visual validation pending**. |
| `/explore/movie`, `/explore/tv` | Reconstructed editorial title/description, result count, genre chip clear action, compact sorting/filter controls and explicit retry panel for initial data failure; existing TMDB request and pagination contract preserved. | **Partially reconstructed** — full filter interactions need live-data browser validation; hierarchy is now changed but not yet complete. |
| `/search/[query]` | Reconstructed the search-results heading, query emphasis and count/context hierarchy; existing people rail, media grid and pagination remain. | **Partially reconstructed** — result grouping/filter controls and full result interaction pass remain. |
| `/movie/[id]` | Existing custom TMDB detail layout, cast, trailer and active player region; Phase 2 added detail/player visual treatment only. It is not counted as a complete reconstruction. | **Partial / pending major layout work**. |
| `/tv/[id]` | Existing custom detail, seasons/episodes, watch history and active player; Phase 2 styling only so far. | **Partial / pending major layout work**. |
| `/person/[id]` | Existing person route uses detail visual treatment; no route-specific Phase 2 redesign. | **Pending**. |
| `/my-list` | Existing account-backed grid and empty state; shared page styling only. | **Pending**. |
| `/profile` | Existing account tabs, settings, security and media lists; shared styling only. | **Pending**. |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email` | Existing authentication flows retained; shared auth visual surface treatment only. | **Partial / pending route-specific form redesign and interaction QA**. |
| `/banned` | Existing state page; no Phase 2 reconstruction. | **Pending**. |
| `/admin` | Existing dashboard and managers; no Phase 2 reconstruction. | **Pending**. |

API route families (`/api/auth/*`, `/api/tmdb-proxy`, `/api/settings`, `/api/user/*`, `/api/lists/*`, `/api/watch-time/*`, `/api/admin/*`, subtitle/provider/search endpoints) have no page composition and were not altered for appearance. Their data/auth contracts are intentionally preserved.

## Global and component audit

- **Header/navigation:** Existing fixed responsive header already has category links, search suggestions, mobile dialog focus management, profile menu and language toggle. Shared typography/active/focus surface refinements continue it; a full information-architecture rethink is still open.
- **Footer:** Reconstructed into a responsive three-column footer with working links to existing catalogue/explore/library routes. Labels without routes are presented as plain text, not misleading click targets.
- **Catalogues:** New reusable `CatalogPageIntro`; standard route controls/data behavior are preserved. This is now more than a palette override, but route-level filter chips and mobile filter-sheet treatment remain possible follow-up work.
- **Cards:** Existing TMDB poster card gained a persistent rating treatment and accessible link name; card crop/interaction retains its poster-first semantics.
- **Movie/TV details:** The actual page components already have bespoke TMDB-backed layouts, credits, trailer, recommendations and episode selection. This phase has not yet replaced those information hierarchies; shared style treatment is not counted as completion.
- **Active player:** The actual integrated player is `components/VideoPlayer.tsx`, mounted by `app/movie/[id]/page.tsx` and `app/tv/[id]/page.tsx`. `CustomVideoPlayer.tsx` has no active route call site. The active player includes reducer-managed provider selection, content-specific strategy, provider availability badges, iframe load/playback observation, retry/fallback, watch-progress, language preference and series previous/next episode controls. This phase styles its existing source console and the surrounding section; it has **not** introduced native timeline/volume/fullscreen/quality/subtitle controls, because the third-party iframe contract does not expose those controls. Do not claim those unsupported capabilities or playback success.

## Reference evidence

No new browser attempt was made. The recorded browser attempts to MIAW and MOVIX failed with `ERR_CONNECTION_CLOSED`; the browser connector was unsupported. Existing fetched page text, sitemap/robots and route text are not evidence of visual layout, computed CSS or interaction. No similarity score is available. Continue with an original MOVEO design unless reference access changes.

## Runtime configuration investigation

Checked environment variable **presence only** (never values): `TMDB_API_KEY`, legacy `NEXT_PUBLIC_TMDB_API_KEY`, and `DATABASE_URL` are absent. `.env.local` and `.dev.vars` do not exist or contain no authorized values; neither file is tracked. `.env.example` contains placeholders, not credentials. `wrangler.jsonc` declares no `vars`, D1, Hyperdrive or environment bindings. The repository's Cloudflare deployment notes require runtime secrets/Hyperdrive bindings. No authorized alternate secret store was available in the workspace. I did not fabricate, print or search for credential values.

The backend accepts `TMDB_API_KEY` preferentially and still supports the older `NEXT_PUBLIC_TMDB_API_KEY` for compatibility. `.env.example` now recommends the server-only `TMDB_API_KEY` variable; do not configure the `NEXT_PUBLIC_` fallback for a secret. A live preview additionally needs a valid `DATABASE_URL`, or Cloudflare `HYPERDRIVE` binding; configure `SCRAPER_DATABASE_URL` / `SCRAPER_HYPERDRIVE` only if that separate film-request database is used. The checked-in Cloudflare deployment guide says Worker secrets/bindings must be configured independently for preview/staging and production, and bindings do not copy automatically from Vercel. The Vercel integration is connected but turned off for this conversation, so I did not inspect live deployment environment bindings; enable it if deployment-level inspection is needed. Credentials must be set in the authorized runtime secret manager, not in client code, `wrangler.jsonc`, reports, or chat.

## Visual validation limitations and artifacts

The existing 25 files under `screenshots/` are the previous QA capture set. Their route names cover home, standard catalogues, Türkiye, search, two detail shells, explore and mobile menu, but all data-dependent results must be interpreted with the API failures recorded in `browser-validation.json`. They are not proof of the Phase 2 route changes. Phase 2 must recapture at all six target viewport sizes and compare with the prior set after a clean production build; desktop/mobile capture filenames alone do not establish full-page visual acceptance.

**Phase 2 remains active.** The most important outstanding work is the search and explore composition, major detail-page layout changes, full route-level account/admin/auth work, and populated-data visual QA. This matrix must be updated after those reconstructions and their browser evidence exist; no app-wide completion claim is made here.
