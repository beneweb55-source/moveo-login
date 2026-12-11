# Operation MIAW — investigation status report

**Audit date:** 2026-12-10 UTC
**Target reference:** https://miaw.tv/
**Target application:** https://moveo.blog/
**Current branch:** `arena/0c791c2d-moveo-login`
**Work status:** documentation added in this turn; no application source changes; no commit or push.

## A. Reverse engineering

### Routes inspected

Public rendered text was fetched for `/`, `/movies`, `/series`, `/animes`, `/animes/dessins-animes`, `/genres`, `/genres/28`, `/collections`, `/collections/a24`, `/sagas`, `/sagas/harry-potter`, `/film/clayface`, `/series/frenchie-shore`, `/documentaires`, `/prochainement`, `/mieux-notes`, `/plateformes`, `/quoi-regarder`, `/contact`, `/login` and `/register`. The homepage link corpus was read through all four parser chunks. `robots.txt` was inspected. The first sitemap parser chunk lists principal page families; the full sitemap represents 274 chunks and was not exhausted. See `01-routes.md` for route purpose, links, caveats and robots-disallowed paths.

### DOM, CSS, typography and design tokens

**Not measured.** Although Playwright Core 1.65.2 and Chromium 158 were available and launched, a direct Chromium navigation to MIAW failed with `net::ERR_CONNECTION_CLOSED` in 28 ms. The page-fetch alternative returns parsed text/links but not raw DOM, stylesheet resources, viewport rendering, computed styles or pseudo-elements. `04-design-tokens.json` records unavailable properties as `null` rather than making up values. No font family, hex colors, dimensions, spacing, crop, breakpoints, shadow/radius, z-index or motion duration is claimed.

### Component and interaction observations

The rendered text/link evidence reveals editorial shelf categories, title card metadata, genre-linked catalogue URLs, collection/saga route structure, movie facts/cast/gallery/reviews content, series seasons/episodes/trailer content, contact/account sections and explicit keyboard instructions for the recommendation questionnaire. The static presence of a control is not proof it functions. Hover, menus, carousels, filters, modal states, keyboard handling and responsive transitions were not runtime-tested against MIAW. Details are split across `02-visual-analysis.md`, `03-component-analysis.md` and `05-interaction-analysis.md`.

### Responsive behavior and screenshot evidence

Not captured or measured. Requested widths are enumerated in `06-responsive-analysis.md`; all values remain unknown. `07-screenshots/README.md` records why the directory contains no claimed reference screenshots. MOVEO screenshots from the earlier QA are separate artifacts and are not MIAW evidence.

## B. MOVEO reconstruction

No new application frontend code was changed in this turn. The task explicitly requires measured reference evidence before a substantial reconstruction; proceeding with guessed values would not satisfy it. The earlier MOVEO redesign remains in the merged base commit and is not presented as a MIAW-matched rebuild. The data-backed gaps and safe feature constraints are recorded in `moveo-gap-analysis.md`.

## C. Visual comparison

**Not performed:** no pair of same-route/state/viewport MIAW and MOVEO browser captures exists. No overlay or difference image was fabricated. Candidate route pairings and a future comparison protocol are in `08-visual-comparison.md`.

## D. Technical validation

This turn changes investigation documentation only; app source, dependencies and build configuration were not changed. Prior merged work had passed production build, TypeScript, lint, 720/720 tests, Axe on four representative MOVEO error states and local browser interactions (as documented in `docs/moveo-visual-qa-report.md`). Those are prior MOVEO results, not validation of MIAW behavior or a new visual reconstruction. The existing local environment had no `TMDB_API_KEY` or `DATABASE_URL`, so successful catalogue/player flows remain unverified.

## E. Remaining blockers and next steps

1. Provide an authorized browser path that can reach `miaw.tv` (or a user-provided browser capture/remote DevTools session). Do not bypass challenges or authentication. The shell's external browser connection is closed; only `github.com`, `codeload.github.com`, `api.github.com`, `registry.npmjs.org`, `pypi.org` and `files.pythonhosted.org` are available to repository shell egress.
2. Once available, inspect visible navigation and representative pages, capture the requested viewport matrix, measure computed styles/fonts/layout and execute documented interactions. Complete the route inventory by following public navigation and appropriate sitemap sections.
3. Fill actual measured token values with evidence; replace nulls only after capture.
4. Compare current MOVEO against same-state, real-data references; implement the validated gaps while preserving TMDB, authentication, provider registry and playback/episode logic.
5. Re-run real-data browser QA, accessibility and all regressions before claiming the reconstruction is complete.

**Conclusion:** a meaningful public-content/route-family reconnaissance was completed through the text-fetch alternative, but the requested direct visual reverse engineering and full MOVEO reconstruction are **blocked and incomplete**. No false completion claim is made.
