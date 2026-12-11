# MOVEO OMEGA — foundation implementation report (Phase 1)

> This documents the earlier OMEGA foundation, not product-wide completion. The active Phase 2 route matrix, current source changes, screenshots and acceptance gaps are in [09-phase-2-audit.md](09-phase-2-audit.md) and [10-phase-2-visual-comparison.md](10-phase-2-visual-comparison.md).

## What changed

This turn moved from research into the actual MOVEO frontend while preserving the earlier untracked `docs/miaw-reverse-engineering/` work.

- **Homepage discovery:** `DiscoveryRail` provides six quick links into MOVEO's existing catalogue routes, not newly invented features or result counts.
- **Failure-safe featured hero:** `HeroBanner` keeps title/poster/rating data API-only; while waiting it shows a neutral loading frame, and on service failure it gives a retry plus actual film/series navigation. This avoids a blank cinema stage without fabricating a film.
- **Featured shelf interactions:** `FeaturedGrid` uses route links for the selected title, actual buttons for slide selection/navigation, accessible names and focus styles. Autoplay now respects reduced-motion, has explicit persistent pause/resume, and hover pause no longer accidentally cancels a manual pause.
- **Catalogue cards and carousels:** `MovieCard` keeps title heights steady, keeps real returned genres visible without hover, and maintains responsive ratings; carousel arrows now have localized accessible names.
- **Player/provider UX:** retained the existing active provider/orchestration state machine and its provider/data/security boundaries; localized the active source selector, language-preference and availability/status copy in French/English. This did not fabricate playback or test a non-existent custom-player integration.
- **Shared system:** added responsive design tokens and styles for the hero fallback, discovery rail, cards, focus states and player surfaces. Legacy hard-coded red utility classes are mapped to one contrast-checked OMEGA accent.
- **Documentation and evidence:** recorded independent text-only reference analysis, the route/product map, source architecture, player boundary, actual local screenshots, browser observations, performance smoke numbers and test outcomes.

## What was not changed

No API, TMDB client, database, authentication, provider registry/order, iframe URL, watch-history contract, episode data or source availability rule was replaced. No third-party member feature, MOVIX-only dataset, static mock title, fake playback UI, fake rankings, or made-up availability is included.

## Evidence and limits

- MIAW and MOVIX were independently researched from public text fetches. Browser navigation to both references failed with `net::ERR_CONNECTION_CLOSED`; no reference screenshot, DOM/style measurement or interaction evidence exists.
- The local production build and browser screenshots are real MOVEO. TMDB/database secrets were absent, so the hero/catalogue service returned 500 and private APIs returned expected 401s. Movie/TV detail routes reached their error screen and never mounted `VideoPlayer`; normal player/provider/episode browser validation remains unverified.
- Axe found no WCAG 2.1 A/AA violations on the homepage fallback state at desktop and mobile widths. This does not certify the inaccessible live-data or authenticated states.

## Decisions still gated on a configured runtime

The following must be completed once a legitimate browser route to both references and a configured MOVEO TMDB/database runtime exist: reference screenshot/DOM/computed-style/interactions at all six required viewports; visual difference assessment; populated catalogue/card/search/detail captures; genuine player/provider/episode tests; and accessibility/performance evaluation of those real-data states. No visual similarity score is supplied in the absence of this evidence.
