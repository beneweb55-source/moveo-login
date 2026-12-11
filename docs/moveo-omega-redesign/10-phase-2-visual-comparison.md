# Phase 2 visual QA and before/after notes

Production browser captures were taken from the isolated Next.js production build with `prefers-reduced-motion` enabled. The full-page result images and measurements are in [`phase2-screenshots/`](phase2-screenshots/) and [`phase2-visual-validation.json`](phase2-visual-validation.json).

## Representative comparison

- **Previous catalogue:** [`../visual-qa/films-desktop-full.png`](../visual-qa/films-desktop-full.png) — the earlier shell shows a generic featured-title error hero above a conventional catalogue title/filters, plus the centered legacy footer. This is a real no-TMDB-data state.
- **Phase 2 catalogue:** [`phase2-screenshots/phase2-films-desktop-full.png`](phase2-screenshots/phase2-films-desktop-full.png) — removes the repeated home-style hero and replaces it with a route-specific catalogue header: breadcrumb, eyebrow, deliberately scaled title, short filter-oriented description and a direct “explore titles” jump. Filter controls and result summary form a separate toolbar; existing error/retry state remains honest. The footer now uses catalogue/explore link groups and a responsive editorial column layout.
- **Search:** [`phase2-screenshots/phase2-search-desktop-full.png`](phase2-screenshots/phase2-search-desktop-full.png) — query is the main heading with a warm accent; a result/context line leads into the error/retry state. The live results are unavailable, so no conclusion is drawn about result density or people/media grouping.
- **Home mobile:** [`phase2-screenshots/phase2-home-390x844.png`](phase2-screenshots/phase2-home-390x844.png) — captures the OMEGA hero fallback, mobile navigation and discover rail, not a populated featured title. Read the file at its full resolution; the full-page image is taller than one phone viewport.

The old and new examples are not identical content states: both show missing-data failures, but the page hierarchy and page framing are directly comparable. They establish the catalogue-shell reconstruction, **not** a populated-data design regression pass.

## Coverage

- Home viewport captures: 1920×1080, 1440×1000, 1280×800, 768×1024, 390×844 and 360×800.
- Full-page desktop and mobile captures: films, series, anime, K-Drama, Türkiye, explore/movie, explore/tv, search, movie detail, TV detail, library redirect and profile redirect, plus login.
- Details and player: movie/TV routes reach the real API failure state before mounting TMDB detail or `VideoPlayer`; no screenshot can substantiate the provider panel, controls, episode switch or a stream. The active player remains only statically examined and its CSS/player shell changes are not counted as browser-proven reconstruction.
- Mobile interactions: catalogue jump anchor, sort selection, navigation dialog open, Escape close/focus return; desktop search Enter. Sort-selection confirms the control is wired, but not that real results reorder because the upstream API is unavailable.
- Axe WCAG 2.1 A/AA scoped to fallback/error states: no reported violations for home (desktop/mobile), catalogue (desktop/mobile), search (desktop/mobile), explore (desktop) and login (mobile) after fixes. This does not establish conformance for populated catalogues, authenticated routes, detail data, or iframe providers.
- No horizontal overflow was observed on captured home sizes or the checked desktop/mobile route widths. Geometry is not treated as visual acceptance by itself.

## Active issues observed and corrected during this QA pass

Axe found two low-contrast footer text nodes and missing accessible names on the two explore selects. These were corrected; a final scan reported zero violations in each tested fallback state. The explore genre request also generated a browser-level unhandled rejection on a failed API response; a local catch was added, and the rerun recorded no page errors. The original media API/database failures remain expected environment blockers, not design fixtures.
