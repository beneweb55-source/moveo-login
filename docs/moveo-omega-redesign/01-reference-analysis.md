# MOVEO OMEGA — reference analysis (evidence-bounded)

## Scope and confidence

The references are MIAW (`miaw.tv`) and MOVIX (`movix.fun`, whose fetched robots/sitemap files identify canonical routes on `movix.ninja`). Research was performed independently for each reference. Public text pages could be fetched. Direct Playwright navigation to both sites ended in `net::ERR_CONNECTION_CLOSED`, and no browser connector is available in this session. Therefore **no reference screenshot, DOM inspection, computed-style measurement, hover test, or control interaction is claimed**. All visual conclusions are unmeasured and must not be treated as a pixel/fidelity specification.

The currently preserved MIAW-only notes and route inventory are in `docs/miaw-reverse-engineering/`. This document records MOVIX and cross-reference product observations from fetched public page text, not visual observation.

## Independent reference observations

### MIAW — public-page text and route inventory

Earlier public text/sitemap fetching exposed a broad editorial catalogue and many named content routes, including film/series/anime discovery, themed shelves and title/person details. MIAW's robots file disallows crawler access to `/settings`, `/history`, and `/list`; these private routes were not inspected. The detailed evidence boundary and per-route notes are preserved in the existing MIAW research folder. No private account state or access control was bypassed.

### MOVIX — public-page text and route inventory

Fetched public pages show distinct product surfaces beyond a generic home/catalogue:

- Discovery: `/movies`, `/tv-shows`, `/anime/catalogue`, `/search`, provider hubs, and a home page with featured/title shelves.
- Release and ranking: `/calendar` presents day/week/month totals and a date/agenda view; `/top10` describes its rankings as account-derived and offers content-type, time-period and metric choices. Those metrics belong to MOVIX and are not MOVEO data.
- Franchise and details: `/collections` and `/collection/{id}` present ordered saga titles, runtime/rating aggregates, watchlist context and related collections. Film/TV pages expose facts, cast/crew, trailers and related content; one TV page showed season/episode navigation.
- Other product routes: `/roulette`, `/suggestion`, `/list-catalog`, `/cinegraph`, `/4k`, `/live-tv`, `/watchparty/list`, `/wishboard`, `/debrid`, `/vip`, `/app` and `/app-tv`.
- The fetched `/debrid`, `/live-tv`, `/watchparty/list` and VIP pages describe different third-party services, member benefits, streams or community features. None of those are evidence that MOVEO has equivalent capabilities, and none is being represented as available in MOVEO.
- The public TV-app page included unedited image URLs and described remote/TV screens; that is a separate app surface and not a substitute for observing the web app in-browser.

The reference site's fetched copy itself cautions that its Top 10 is based on logged-in account activity. MOVEO does not currently have that equivalent metric contract, so this redesign will not add a MOVIX-style popularity ranking or invented counts.

## Design implications for MOVEO

1. Make already-backed catalogue routes easier to enter (films, series, anime, K-drama and Türkiye) without implying new datasets.
2. Preserve MOVEO's own provider registry, title-specific availability signals, external iframe playback, episode selection, watch history and request behavior. A new visual treatment must not turn uncertain third-party playback into a success claim.
3. Use TMDB/API-backed metadata only. Do not copy MOVIX user metrics, memberships, providers, collections, 4K labels or live services into MOVEO.
4. Keep mobile navigation and discovery within reachable touch targets, and make the feature carousel pause/reduced-motion behavior explicit.
5. Treat all MIAW-specific visual fidelity requirements as blocked until a real browser can inspect and capture the public reference. Do not assign a similarity score in this report.

## Implementation decisions already started

- Added a compact homepage entry rail linking only to existing MOVEO routes.
- Reworked the home featured carousel's interaction semantics so the title/action are real links, slide selectors are buttons, controls are named, and autoplay observes the reduced-motion preference.
- The shared redesign retains the existing dark editorial MOVEO tokens and data paths rather than copying unobserved styling from either reference.
