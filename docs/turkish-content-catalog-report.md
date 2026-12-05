# Turkish content catalog — Phase 4

Date: 2026-12-05 (UTC)

## Implementation

- New first-class `/turkiye` page linked from desktop and mobile navigation. It has separate Turkish TV and movie modes, a TMDB-backed featured backdrop, original-title line, poster grid, rating/year, genre selector, popularity/rating/recency sort, title search, and paged “Charger plus”.
- Catalog requests use Moveo's existing `/api/tmdb-proxy` and existing TMDB credentials through `fetchDataFromApi`; no second API key or copied title dataset is introduced.
- Discover searches `with_original_language=tr` and `with_origin_country=TR` separately and merges/deduplicates by TMDB id. The search mode uses official TMDB `/search/multi`, preserves localized search behavior, and only retains movie/TV results whose source metadata says `original_language=tr` or `origin_country` contains `TR`. A Turkish translation alone does not qualify.
- French TMDB localization is requested when Moveo is in French, otherwise English. TMDB's translated `title`/`name` remains primary while original Turkish title is displayed separately by the existing card; existing movie/TV detail routes, metadata, seasons/episodes, credits, trailer, watch history and VideoPlayer remain the destination.
- Genre list is fetched from TMDB by media type. Browse calls request one page from each discovery predicate at a time, merge/dedupe IDs, and lazy-load subsequent pages on user action. No full seasons/episodes are loaded on the catalog page.
- Images remain remote TMDB image URLs and use Next Image, matching existing image usage; no poster bulk-download/storage.

## Scope / count evidence

The catalog is live/query-driven; no static title count is asserted. No TMDB credentials are available to this report writer for a reproducible measured count of all results. Each response's `total_pages` is retained for pagination; the current UI shows the number of unique poster-bearing titles currently loaded, not a fabricated total. The live API is not sampled from the browser in this turn.

## Explicit limitations

- Dedicated facets such as classics, popular, currently airing, ended, and every genre are represented through sort, genre selector, and TMDB metadata—not separately preloaded rows in this first implementation. Search is a query-first interface.
- Subtitle-language filters are intentionally absent for now: no audited provider currently supplies title/episode-specific, independently verified FR/AR/EN subtitle evidence. The catalogue does not label whole rows with unsupported language claims.
- Detail pages already expose TMDB season/episode IDs and the existing player. They were reused rather than forked. Per-episode provider resolution for the new Turkish candidate is not activated (see discovery report).

## Source

TMDB discover/search/details through Moveo's pre-existing proxy. Refer to [TMDB finding data](https://developer.themoviedb.org/docs/finding-data), [Discover Movie](https://developer.themoviedb.org/reference/discover-movie), and [Discover TV](https://developer.themoviedb.org/reference/discover-tv). TMDB is the metadata source, not proof of a streaming license.
