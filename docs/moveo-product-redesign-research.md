# MOVEO product redesign — research and implementation notes

Date: 2026-12-10 (UTC)

## Research method and confidence

- The live pages were fetched as rendered page content through the available page-inspection tool. This exposed real titles, routes, metadata labels and link relationships.
- This environment did not provide a browser automation session or a screenshot capture API for external pages. Therefore **no MIAW or production MOVEO screenshots, viewport measurements, hover states, or pixel-level CSS values are claimed as observed**. Desktop/tablet/mobile behavior below is a source audit and design recommendation unless explicitly marked otherwise.
- MIAW is treated as a research reference only. No MIAW code, logos, copy or graphics were reused.

## MIAW pages independently inspected

| Page | Observed structure and discovery behavior |
|---|---|
| `/` | A lead feature with title, media type, year, runtime, TMDB rating and synopsis; direct detail links; a weekly Top 10 films row; seasonal collection rows; editorial tools (watch suggestions and member ratings); community/Discord promotion. |
| `/movies` | Editorial intro and jump-to-catalogue action; a genre directory with title counts and artwork; weekly trends; additional thematic/discovery content below the fold. Genre links preserve a filter query and catalogue anchor. |
| `/series` | Similar category-specific intro; genre discovery; “current” and recently-added series sections; ongoing/completed status is part of the page’s stated proposition. Links connect back to genre-filtered series discovery. |
| `/animes` | A useful distinction between animated series, animated films and cartoons; origin/language is described; genre discovery and separate type links make anime a dedicated taxonomy rather than a generic animation genre. |
| `/sagas` | Franchise cards communicate title, film count and chronology range; trilogies are grouped; each card routes to a saga detail. Viewing order is explicit in the page introduction. |
| `/collections` | Curated groupings are arranged by theme/studio and preview artwork; each collection has a short description, title count and a detail route. |
| `/genres` | Genre tiles pair an editorial line with representative titles and a route to a genre-specific page. This adds mood-oriented discovery on top of database filters. |
| `/film/heart-of-the-beast` | Cinematic backdrop/poster, genre links, year/runtime/TMDB score/classification, synopsis, watch/list actions, rating/community prompt, similar titles, director/cast, structured facts, other works by director, stills and fan art. |
| `/collections/a24` | Collection detail includes backdrop, collection description, a movie/series count, sortable catalogue (`Notre ordre`, rating, recency) and title cards linking to details. |
| `/sagas/harry-potter` | Saga detail exposes eight films in explicit order, total runtime, story synopsis, “start with the first” action and a sign-in gate for saved position; each film has a direct watch route. |
| `/film/heart-of-the-beast/regarder` | Watch route contains a title/year, a player-loading message with a stated wait ceiling, source grouping, language choices (VF/VOSTFR/VO), multiple named reader choices, download grouping and an unavailable-reader fallback notice. This is the site's actual offered source list, not a MOVEO recommendation. |
| `/login` | Email/username and password form, password recovery, registration route, and Google/Discord/Telegram sign-in alternatives are present. |
| Personal list | The guessed `/ma-liste` URL could not be fetched; no personal-list behavior is claimed from it. |
| Search | `/search?q=heart` could not be fetched; search behavior is therefore not claimed as observed. |

### MIAW information architecture (observed routes and links)

```text
Home ── featured title ──> Film / Series details ──> Watch
  ├── Top films ──> Movies catalogue ──> Genre-filtered catalogue
  ├── Editorial collection ──> Collection detail ──> Titles
  ├── Genres ──> Genre page ──> Movies / Series / Anime
  ├── Series catalogue ──> Series detail
  ├── Anime catalogue ──> animated series / animated films / cartoons
  └── Sagas ──> Saga detail ──> films in viewing order
```

### Component inventory — findings and implications

| Pattern | Observed purpose | MOVEO implication |
|---|---|---|
| Featured title | Leads with a single title and practical metadata plus synopsis and detail action. | Keep the main editorial spotlight, make metadata conditional on real data and ensure the primary action routes to the existing title/player flow. |
| Genre directory | Adds browsable visual entry points and connects directly to filtered results. | Prefer functional, query-backed genre controls over decorative genre chips. |
| Themed shelves | Makes broad catalogues feel editorial and gives users an “idea” when they do not have a title in mind. | Use only available catalogue data; do not create fictional collection names or counts. |
| Poster cards | Scannable artwork with title/year/rating and a clear detail route. | Preserve TMDB metadata, avoid synthetic artwork and hide unavailable year/rating rather than rendering “N/A”. |
| Detail page | Layers immediate watch/list actions above secondary facts, cast and related titles. | Retain the working player/provider stack; prioritize title, synopsis and playback, then supporting data. |
| Franchise browsing | Turns film order into a sequence rather than a flat list. | MOVEO has no verified saga/collection data route in this checkout, so no new saga pages were fabricated. |
| Responsive states / hover / pagination | Not verifiable from extracted page content alone. | Do not state pixel-level findings; implement touch-friendly controls and reduced-motion support in MOVEO and validate in the available runtime. |

## MOVEO repository and live audit

### Technical architecture

- Next.js App Router; package declares Next `^15.4.9`, React 19 and TypeScript 5.9.
- Tailwind CSS 4 with a global CSS layer, `motion/react`, Redux Toolkit, plus local React state. No new UI dependency was added.
- TMDB calls are routed through the same-origin `/api/tmdb-proxy`; `utils/api.ts` owns this client contract. API route reads server-side `TMDB_API_KEY` or the existing `NEXT_PUBLIC_TMDB_API_KEY` fallback.
- Movie/TV detail routes are `app/movie/[id]` and `app/tv/[id]`; existing episode state, history, player, provider registry, subtitles and provider policy files were left intact.
- Existing account/profile/list APIs, history synchronization, admin configuration and public home settings were retained.
- Existing content routes include `/`, `/films`, `/series`, `/animes`, `/kdrama`, `/turkiye`, `/explore/[mediaType]`, `/search/[query]`, `/movie/[id]`, `/tv/[id]`, `/person/[id]`, `/my-list`, profile and auth pages. API routes include TMDB proxy, AI search/recommendations, auth, lists and watch time.
- `next.config.ts` contains the image allowlist, security headers and CSP/provider-origin protections; none were loosened.

### Current live route checks (content extraction)

- `moveo.blog/films`, `/series`, `/animes` and `/kdrama` returned populated TMDB catalogue entries during this audit.
- `/movie/1263337` returned a populated detail page including cast, synopsis, related works and the existing player/source area.
- `/search/heart` returned multiple matching records and valid title links.
- These observations show that the user-reported empty catalogue states were **not reproducible in the inspected live snapshot**. The source also contains active TMDB filters and the real proxy; it does not justify replacing these with fixture data. API-key/deployment failures can still produce a real outage, so the UI now reports homepage catalogue-load failure and offers a deliberate retry instead of presenting empty shelves as success.
- No live login, provider-source switch, playback completion, or logged-in personal-list flow was exercised.

### Source-level findings behind visible “N/A” and empty states

- `MovieCard` and the hero emitted literal `N/A` when dates were absent. This was a rendering fallback, not evidence that a catalogue result was empty. The redesigned cards and hero omit unavailable year/rating data.
- Poster/featured components used `picsum.photos` as a stand-in when catalogue art was missing or failed. This looked like real catalogue imagery despite not belonging to the title. Those paths now use a neutral, non-content placeholder; TMDB artwork remains the sole artwork source.
- Catalogue route code uses TMDB discover with real language/genre/type filters and an infinite-scroll data flow. The live results demonstrate those paths can return entries. No data/API contract or provider registry was rewritten.
- The home route previously logged a failed grouped catalogue request and silently removed its loading state. It now displays a recoverable, truthful error panel. Empty shelves are omitted after loading when there is no actual content.

## MOVEO design direction implemented

A restrained MOVEO-specific direction built around the existing red/white identity: ink-black and charcoal surfaces, softened warm-white type, a controlled red accent, restrained brass rating emphasis, editorial spacing, image-led cards and square-to-small-radius controls. The tokens are centralized in `app/globals.css`; responsive behavior is expressed at tablet/mobile breakpoints and respects reduced motion.

The strongest reusable idea from MIAW is its multi-entry discovery architecture (genre, theme, ranking, saga, and title relationships), not its exact presentation. MOVEO currently has reliable TMDB shelves and category routes but no verified collections/sagas backend, so this pass strengthens the real shelves, adds functional See All destinations, and keeps unsupported collection claims out of the UI.
