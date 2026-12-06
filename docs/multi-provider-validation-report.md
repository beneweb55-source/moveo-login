# Moveo multi-provider validation report — Phase 2

Date: 2026-12-05 (UTC)

## Scope and constraints

The existing registry and player were retained. No 20-film/10-series playback panel was run: this checkout contains no approved list of rights-cleared test assets, and TMDB presence is not evidence of a distribution licence. No player media was fetched or extracted. Official docs/sample endpoints were inspected where public page retrieval allowed it. This is not equivalent to an authorized playback campaign.

The sandbox does not include Playwright/Puppeteer in the repository's declared dependencies and no browser automation setup is present. A browser was therefore not launched. Provider iframe playback, mobile behavior, keyboard navigation and true media-element playback remain unverified. Iframe `load` would not establish playback in any case.

## Validation matrix

Status meanings: CONFIRMÉ = directly observed in the limited validation described; PARTIEL = some documented/code-path aspect checked; NON VÉRIFIÉ = no real validation; NON DISPONIBLE = a documented/observed negative. These cells are not interchangeable.

| Provider | Film endpoint | Series endpoint | Title availability API | French audio | VOSTFR / subtitles | Iframe loaded | Actual playback | Fallback |
|---|---|---|---|---|---|---|---|---|
| Moviez | PARTIEL — URL builder and public check example | PARTIEL — documented URL builder; no episode-level API check documented | CONFIRMÉ — one official check response read | NON VÉRIFIÉ for sample (`languages:["multi"]`; no VF claim) | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | Manual selector only |
| Nyxora | PARTIEL — documented builder | PARTIEL — documented builder | NON VÉRIFIÉ / no per-title endpoint published in docs reviewed | NON VÉRIFIÉ; VF priority is marketing/default policy, not confirmation | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | Manual selector only |
| AniCloud | PARTIEL — builder + one official availability response | PARTIEL — builder and episode query support, no real series response queried | CONFIRMÉ — one official movie response read | CONFIRMÉ for official sample (`vf.available:true`, 2 players) only | NON VÉRIFIÉ for French subtitles; VO availability reported separately | NON VÉRIFIÉ | NON VÉRIFIÉ | Manual selector only |
| VidRift | PARTIEL — documented builder | PARTIEL — documented builder | NON VÉRIFIÉ / no availability endpoint in docs reviewed | NON VÉRIFIÉ | NON VÉRIFIÉ (docs describe subtitle support, not per-title response inspected) | NON VÉRIFIÉ | NON VÉRIFIÉ | Provider internal source failover documented; Moveo fallback unverified |
| Viduki | PARTIEL — documented API 1 builder | PARTIEL — documented API 1 builder | NON VÉRIFIÉ / no content availability response endpoint in docs reviewed | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | PARTIEL — strict payload guard code + simulated tests; no real event observed |
| Frembed | Existing registry retained; official catalog API observed | Existing registry retained; episode API observed | CONFIRMÉ — per-film and S1E1 response | CONFIRMÉ for observed Inception `TrueFrench`; Breaking Bad S1E1 reports `VF` | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | Existing player controls retained |
| Other existing providers | Retained | Retained | NON VÉRIFIÉ in this phase | NON VÉRIFIÉ in this phase | NON VÉRIFIÉ in this phase | NON VÉRIFIÉ in this phase | NON VÉRIFIÉ in this phase | Existing player controls retained |

Official sample responses inspected through page retrieval: Moviez `/api/check/1591961` returned `available:true`, detected type `movie`, languages `multi`; AniCloud availability for TMDB `372058` returned `available:true`, `vf.available:true` with playerCount 2, and `vo.available:false`; Frembed `/api/public/v1/movies/27205` returned `TrueFrench`, `/api/public/v1/tv/1396?sa=1&epi=1` returned `VF`, and `/api/domain` returned `frembed.rest`; Vidzy `/api/35` returned `available:true` and `languages:["vf"]`. The French Stream Public Stremio manifest was also read and advertised only `catalog` and `meta` resources, not streams/player. Those are observations of one provider sample response each, not repeatable HTTP latency measurements, not a rights determination, and not proof of the embed playing. AniCloud's public docs identify TMDB 372058 as *Your Name.*; Moviez docs expose the sample id 1591961. These were not selected as rights-cleared playback assets.

## Counts and metrics

- Real assets in campaign: 0 (no approved rights-cleared panel supplied).
- Real provider API JSON responses inspected: 6 total (Moviez 1, AniCloud 1, Frembed 3 including domain status, Vidzy 1); additionally 1 Stremio manifest. No full endpoint matrix.
- Real iframe/browser loads: 0.
- Real video playback confirmations: 0.
- Measured response latency, mean/P95: not available from the page retrieval interface; not fabricated.
- Sample API item responses: 5 title records across Moviez, AniCloud, Frembed movie, Frembed episode, and Vidzy. 5/5 responses reported an available item; 4/5 explicitly reported French audio/version (Frembed `TrueFrench`, Frembed `VF`, AniCloud VF true, Vidzy `vf`); Moviez `multi` did not confirm French. 0 VOSTFR-only item responses were sampled. These small, non-random API samples are not catalog success rates and do not imply playback or rights.
- Real fallback success rate: not measured.
- Automated tests: 705 passed, 0 failed (including simulated fixtures); they are reported separately from API observations.
- In-memory counters for cache hits/misses, in-flight deduplication, external requests, errors, mean and P95 were added. No production browser session was measured, so hit ratio, deduplication savings, latency percentiles and provider error rates have no runtime sample and are not reported as metrics.

## Phase 3.1 additions and decisions

- Frembed's official public API sample endpoints were fetched and their real response shapes reviewed. Its existing provider is now availability-checked per film/episode, `version` normalizes `TrueFrench` separately from `VF`/`VOSTFR`, and episode results must match the requested season/episode. The domain API currently reports `frembed.rest`; no arbitrary dynamic host is trusted.
- Discovery report: `docs/french-provider-discovery-report.md`. FRVIDEOSRC, Vidzy, VF-PLAYER and WWEmbed were technically investigated but not added to production registry: public embed/API documentation was not accompanied by verifiable distribution rights/authorization, and some public pages expose download/third-party-source behaviors. Community addons are not treated as player APIs.
- The public Vidzy API sample explicitly reports `languages:["vf"]`; this is reported as the provider's sample declaration only. Vidzy was not activated because usage/rights terms could not be established.
- Removed `next/font/google` from the root layout. Using Tailwind's built-in system sans font stack removes the build-time dependency on Google Fonts. This fixed the previous production-build failure without adding a dependency.
- New automated coverage covers Frembed API parsing and episode freshness, TrueFrench ranking, and strict Viduki event shape validation.

## Issues addressed

1. **AniCloud documented response parsing did not match its actual documented JSON.** Original normalizer expected booleans at `vf`/`vo`. Official sample response and docs show nested objects with `available` and `playerCount`. Updated the adapter to parse that shape; added simulated regression cases for positive VF and VO-only. Residual: one official response only; malformed/inconsistent variants still need additional fixtures and live confirmation.
2. **Ranking existed only as a fixed order and no explicit scoring helper.** Added `lib/providerRanking.ts` with separate availability, language, reliability and latency dimensions, explicit weights, and transparent output. Reliability/latency do not create language evidence. It is intentionally not wired into first-load strategy before operational measurements exist. Residual: production selection remains the established strategy order.
3. **Viduki event integration.** Existing code checks exact origin, event type/source/status, TMDB ID, type and TV season/episode before switching to a different provider. Generic trusted-message allowlist remains unchanged. Residual: strict payload/origin checks cannot establish that the event came from the current iframe's WindowProxy under the current codebase's no-cross-frame-reference test constraint; this leaves a narrower spoofing concern from same-origin scripts. No real provider event was observed.

## Security, terms and external constraints

- No DRM bypass, stream extraction, video download or proxy was performed.
- Frame origins remain explicit CSP origins; no wildcard was added.
- The availability calls are direct browser fetches to external services. Whether cross-origin requests succeed depends on provider CORS behavior; no production browser CORS behavior was tested.
- Rights/terms for distribution or embedding were not established. All providers should remain subject to legal/terms review before production use.

## Completion levels

1. Code integrated: YES (registry, availability parser, ranking helper, regression tests, docs).
2. TypeScript compiled: YES (`npx tsc --noEmit`). Optimized Next production build: YES after removing the mandatory Google Fonts network fetch and using Tailwind's system sans stack; `npm run build` completed all 54 static pages. Browserslist emitted only a stale-data warning.
3. Automated tests: YES — 705 passed, 0 failed (unit/regression suite; simulated cases are not counted as real provider checks).
4. APIs actually queried: PARTIAL — two official sample availability responses inspected.
5. API responses actually analyzed: PARTIAL — the two responses listed above; not a broad content/episode sample.
6. Iframes actually loaded: NO.
7. Players actually tested in a browser: NO.
8. Video playback confirmed: NO.
9. Rights/terms verified: NO.

Further live verification requires a rights-cleared content list and an authorized browser test environment with access to the provider frames and APIs.

## Phase 5 validation supplement — FRVIDEOSRC and UX selection panel (2026-12-05)

| Check | Result |
|---|---|
| Public documentation page fetched | Yes: `https://frvideosrc.co/` and `/download/`; latter returned the same player/API description |
| Claimed ID type | IMDb IDs stated in page prose; numeric sample route conflicts with that; unresolved |
| Standard/custom movie/series routes | Documented by the page, not runtime-tested |
| Season/episode UI | Claimed for standard series; custom route includes season and episode; not runtime-tested |
| Third-party servers | Four names listed in demo; no per-content data/playback test |
| FR/AR/EN or VF | No evidence; not tested |
| Terms/rights | No underlying content rights or Moveo permission established |
| Production registry/CSP | Not changed for FRVIDEOSRC; correctly not activated |
| Iframe loaded / playback confirmed | No / No |
| API schema and IMDb↔TMDB mapping | Not documented/verified sufficiently; no endpoint invented |

UX patch: the existing provider picker was reorganized in the existing `VideoPlayer`, not a parallel player. `npx tsc --noEmit`, targeted ESLint (`components/VideoPlayer.tsx`), `npm test` (710 passed, 0 failed) and `npm run build` passed. `npm run lint` global was attempted and ended in Node out-of-memory while ESLint traversed the generated `.open-next` bundle; targeted lint on the modified component passes. No browser automation package exists in declared project dependencies or node_modules (`playwright`, `@playwright`, `puppeteer` absent); no desktop/mobile screenshots or visual browser results are claimed. Existing integrations and iframe lazy selection were not intentionally removed. See `docs/player-ux-redesign-report.md` for audit and implementation summary.
