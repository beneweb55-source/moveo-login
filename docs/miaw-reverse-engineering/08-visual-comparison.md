# Visual comparison and fidelity status

## Outcome: blocked; no side-by-side image comparison claimed

A faithful screenshot comparison requires contemporaneous browser screenshots of the reference and MOVEO at the same route/state/viewport. MIAW Chromium navigation failed with `net::ERR_CONNECTION_CLOSED`; no MIAW screenshot or CSS measurement was available. The Arena page-fetch service returned text and image URL references, not rendered viewport captures. Therefore this report does **not** include a fabricated MIAW screenshot, overlay, difference image, or pixel-error metric.

MOVEO's earlier browser screenshots exist at `../visual-qa/` (in the parent `docs/visual-qa/` directory, relative to `docs/miaw-reverse-engineering/` this path is `../visual-qa/`). They mostly record data/API failure states from a local environment without TMDB credentials and cannot be compared to MIAW's populated pages as if content were equivalent.

## Candidate route/state pairing for a later authorized browser pass

| MIAW reference | MOVEO candidate | Compare when data/browser are available |
|---|---|---|
| `/` | `/` | Header, feature title, editorial shelf sequence, carousel card behavior, footer. |
| `/movies` | `/films` | Intro/genre entry points, catalogue anchor, sorting/filtering and grid. |
| `/series` | `/series` | Genre browsing, TV shelf composition, catalogue controls. |
| `/animes` and `/animes/dessins-animes` | `/animes` | Type taxonomy and filters; MOVEO has no confirmed cartoon equivalent. |
| `/genres`, `/genres/28` | real MOVEO genre catalogue state | Mood tile/detail design only if equivalent real route/data exists. |
| `/collections`, `/collections/a24` | no confirmed equivalent | Treat as product gap, not an image/pixel comparison. |
| `/sagas`, `/sagas/harry-potter` | no confirmed equivalent | Do not invent a sample comparison. |
| `/film/clayface` | `/movie/{real TMDB id}` | Hero, facts, cast, review/gallery data and true watch/player route. |
| `/series/frenchie-shore` | `/tv/{real TMDB id}` | Season/episode controls, trailer, metadata and player flow. |

## Required comparison capture protocol

For each publicly accessible route: use a normal user-visible browser; capture full-page and viewport images at 1440×1000, 1280×800, 768×1024, 390×844 and 360×800 where the page supports the state; repeat with relevant hover, keyboard focus, open menus and selected filters. Use matching viewport, device scale, language and content snapshot. Record route, capture time and interaction state. Only compare layout/interface, not different artwork/content. Generate an overlay/diff from original captures and separately record measured DOM bounding rectangles/computed styles. Never infer a reference value from MOVEO's own screenshot.
