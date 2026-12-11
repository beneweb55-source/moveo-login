# MOVEO OMEGA — route reconstruction map

## Existing public and protected routes retained

| Route | Existing product surface | OMEGA treatment / verified boundary |
|---|---|---|
| `/` | Featured home, continuation/history, trending and catalogue shelves | Added the six-link discovery rail, fixed the feature carousel interaction semantics/reduced-motion behavior, and added a data-free but actionable featured-load fallback. |
| `/films`, `/series` | TMDB-backed editorial/catalogue grids with filters/sorts and paging | Shared catalogue tokens/cards remain data-driven; browser returned HTTP 200 but catalogue payloads could not load without TMDB credentials. |
| `/animes`, `/kdrama`, `/turkiye` | Existing themed discovery routes | Linked directly from the new homepage rail; no additional unsupported data sources introduced. |
| `/explore/[mediaType]` | Existing general explore/filter route | Preserved; checked `/explore/movie` route response and responsive width in its API-error state. |
| `/search/[query]` | Existing title/person search results | Preserved query routing and tested header search submit to `/search/Spider-Man`; TMDB requests failed in this environment. |
| `/movie/[id]`, `/tv/[id]` | Details, watch actions, trailer/cast/recommendations, player; TV adds season/episode selection | Retained all data/player wiring and styled the details/player surfaces. Both routes rendered their explicit data-load failure state because the TMDB proxy was unconfigured; normal title/player states were not reached. |
| `/person/[id]` | Person bio/filmography | Existing route, not changed. |
| `/my-list`, `/profile` | Account-owned lists and profile settings | Existing auth boundary retained. Unauthenticated browser was redirected to `/login`; private content was not accessed. |
| `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/banned` | Existing authentication, recovery and account-status routes | No auth/API contract changes. |
| `/admin` | Permission-guarded CMS/operations route | No changes. No protected admin account or data was used for the redesign. |

## Deliberately not added

MOVIX has product routes such as `/calendar`, `/top10`, `/collection/{id}`, `/4k`, `/live-tv`, `/watchparty/list` and `/cinegraph`; MIAW has its own editorial routes. They are not MOVEO routes and no equivalent live MOVEO data contracts were established in this checkout. This implementation therefore does not create fake route shells, fictional rankings/counts, collection metadata, availability labels, playback sources, or membership/live features.

## Browser route matrix

The production browser run visited `/films`, `/series`, `/animes`, `/kdrama`, `/turkiye`, `/explore/movie`, `/movie/550`, `/tv/1396`, and `/search/heart` at 1440×1000 and 390×844. All page document responses were HTTP 200 and none exceeded viewport width. The two detail pages displayed a truthful fetch error, not a title or player; private `/my-list` and `/profile` redirects to `/login` were also observed in the earlier route pass.

The machine-readable observations and actual screenshots are in `browser-validation.json` and `screenshots/`. They document the configured-service failures separately from route-shell status.
