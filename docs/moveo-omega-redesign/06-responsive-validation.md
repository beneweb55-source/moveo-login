# MOVEO OMEGA — responsive and browser validation

## Method

A headless Chromium 158 browser opened a production build (built from the current source in an isolated copy with a separate `.next-omega` output directory so the pre-existing port-3000 server and repository `.next` were not overwritten). It used locale `fr-FR`, `prefers-reduced-motion: reduce`, actual viewport sizes, screenshots, DOM width measurements, route responses, menu/search interactions and Axe Core WCAG 2.1 A/AA scans.

This validates the shell, fallback/error states and the new navigation components—not populated TMDB catalogues or a successful external media stream. `TMDB_API_KEY` and `DATABASE_URL` were absent. Every failed request and its count is in `browser-validation.json`.

## Home viewports measured

| Requested viewport | Page response | Document/body width | Hero height | Horizontal overflow |
|---|---:|---:|---:|---|
| 1920×1080 | 200 | 1920 / 1920 | 930px | No |
| 1440×1000 | 200 | 1440 / 1440 | 880px | No |
| 1280×800 | 200 | 1280 / 1280 | 704px | No |
| 768×1024 | 200 | 768 / 768 | 780px | No |
| 390×844 | 200 | 390 / 390 | 641px | No |
| 360×800 | 200 | 360 / 360 | 608px | No |

The home viewport screenshots are `screenshots/home-1920x1080.png`, `home-1440x1000.png`, `home-1280x800.png`, `home-768x1024.png`, `home-390x844.png`, and `home-360x800.png`. They show the honest featured-data failure fallback and category rail because the live service is unconfigured; they are not populated catalogue imagery.

## Route sizes and screenshots

At 1440×1000 and 390×844, route checks found no document-width overflow for films, series, anime, K-drama, Türkiye, movie/TV details, explore and search. Paired screenshots are provided as `screenshots/{films,series,animes,kdrama,turkiye,explore-movie,movie-detail,tv-detail,search}-{desktop,mobile}.png`. Detail captures intentionally show the live data error state, not fabricated title/player fixtures.

`mobile-menu-open.png` documents the mobile navigation drawer. Browser interaction results: menu opens with one dialog; Escape closes it after its exit animation; the desktop search Enter action navigates to `/search/Spider-Man`.

## Accessibility scan

Axe Core WCAG 2.1 A/AA scans on the homepage's API-error/fallback state reported **0 violations** at 1440×1000 (26 passes, 1 incomplete) and at 390×844 (24 passes, 1 incomplete). This is not a clean audit of populated catalogues, the player, or authenticated screens; they were unavailable to this unauthenticated/unconfigured browser run.

## Performance smoke check

The local production build recorded navigation timing on `/`, `/films` and `/movie/550` at 1440×1000. DOMContentLoaded was 224 ms, 56 ms and 65 ms respectively; `loadEventEnd` was 224 ms, 61 ms and 81 ms; measured layout-shift sums were 0.00113, 0.00167 and 0.00079. These are in-sandbox shell-only runs with API requests failing and do not predict live-data/provider performance. The production build reports 102 kB shared first-load JS and first-load totals of 219 kB for home, 200 kB for films, 215 kB for movie details and 219 kB for TV details. This was a smoke check, not Lighthouse and not a performance score.

## Visual evidence boundary

These are actual local MOVEO screenshots and DOM measurements. Reference-site browser screenshots/DOM/style/interaction evidence are unavailable because Playwright navigation to MIAW and MOVIX was closed at the network layer. No side-by-side or similarity score is claimed. Reference pages were researched separately as text-only public content, as recorded in `01-reference-analysis.md` and `docs/miaw-reverse-engineering/`.
