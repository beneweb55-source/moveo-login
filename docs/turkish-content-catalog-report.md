# Turkish content catalog — Phase 4.2

Date: 2026-12-05 (UTC)

## Admission policy and implementation

- `/turkiye` no longer queries TMDB discover/search or displays TMDB-only titles. It requests `/api/turkish-catalog`, which admits only records referenced by a Turkish-provider offer passing the strict legal authorization, documented embed integration, exact listing, and FR/AR/EN same-unit evidence gates.
- TMDB IDs and metadata are optional enrichment on an already qualified provider record. Matching is only by exact supplied TMDB identity; otherwise identity remains provider-scoped. Duplicate qualified offers for an exact TMDB match are merged.
- The current verified provider feed is intentionally empty: no candidate provider passed rights, integration and actual playback/subtitle verification. Thus the catalog correctly shows no titles instead of promoting unverified listings. No fabricated 20-film/20-series quota.
- New API is paginated, cached briefly, and supports type, search, genre and sort. No provider scraping, stream extraction, proxy, DRM circumvention, subtitle file downloads, or parallel player was added. Existing detail/player features are untouched.

## Audit findings

Public pages observed current series/episode listings on 3isk, Krmzy and LodyNet (resolved to lodynet.top). CimaLight's inspected domain was parked; oscartv.com was listed for sale. These observations do not establish lawful availability, authorized embedding, accessible episodes, subtitle tracks or playback. Eseek remains unestablished. See `turkish-provider-discovery-report.md` and `turkish-provider-validation-report.md`.

## Verification and explicit limitations

Automated unit tests cover empty/TMDB-only admission, evidence on the same episode, authorization gates, exact-ID deduplication and missing episode identity. Automated checks do not prove provider access. No live iframe/player, real playback, episode subtitle rendering, 20-film/20-series campaign, or title/season/episode coverage was completed. Zero providers are TRILINGUAL CONFIRMED. Exact-title language claims remain absent until evidence exists.

## Related reports

- `docs/turkish-provider-discovery-report.md`
- `docs/turkish-provider-validation-report.md`
- `docs/turkish-provider-coverage-report.md`

## Phase 4.4 — admission corrected to one-or-more confirmed subtitle languages

Date: 2026-12-06 (UTC)

The previous same-unit FR+AR+EN requirement is superseded. A verified movie or individual episode is now eligible if it has **at least one** confirmed subtitle language from FR, AR, EN, and also passes the authorized-rights, embed-integration, provider-listing, and identity gates. Additional confirmed languages are represented independently. A Turkish series listing is not admitted solely from TMDB; a TV offer must identify the exact verified episode and carry a reviewed exact TMDB match. Episode language evidence is never carried to another episode or to the season.

`lib/turkishCatalog.ts` keeps a provider offer at movie/episode granularity, filters by optional `lang=fr|ar|en`, and merges title-level duplicates only on exact verified TMDB identity (or keeps unmatched offers provider-scoped). The API returns language summaries and per-provider episode language records. `/turkiye` has a subtitle-language filter for all / FR / AR / EN and displays per-episode language chips for the verified episode references returned. TMDB remains metadata enrichment only.

No actual provider record is inserted: after the existing audit, there is still no public provider with verified rights and allowed playback plus at least one title/episode with rendered FR/AR/EN subtitles. Consequently current counts remain 0 eligible films, 0 eligible series, 0 checked episodes, 0 integrated qualified providers. This is a blocker from evidence, not the old three-language rule. No catalog titles have been fabricated.

Automated tests use synthetic fixtures solely to exercise the admission logic, including each singleton language, all pairs, all three, no language, episode isolation, movie evidence, rights/integration/listing gates, and deduplication. They are not provider playback tests or real title evidence. The full suite now reports 713 passing tests (0 failing), including these added cases. TypeScript, targeted ESLint on changed TypeScript files, and the production build pass. A local HTTP smoke check returned `/turkiye` 200 and the expected empty catalog API response. No interactive browser was available, so that is not a genuine browser/visual test. See provider validation and coverage reports for exact limits.

## Phase 4.5 audit and empty-state diagnostic (2026-12-05)

Pipeline finding: the API's zero is a successful empty result, not a failed request or stale-cache symptom. `TURKISH_PROVIDER_CATALOG` is hard-coded to an empty array; there are 0 catalogue rows and therefore 0 eligible titles (0 films, 0 series), 0 integrated providers and 0 verified exact episodes/tracks. TMDB enrichment is not a discovery source in this endpoint. The page's poster requirement is a secondary display filter only and is not the root cause. The API now returns explicit row/eligibility/provider counts, and `/turkiye` distinguishes a request error from a successful but empty verified catalogue and from active filters producing no matches.

The Phase 4.5 public-source review was non-exhaustive: public listing/episode pages were observed on TurkishSerie, 3isk, Qeseh, Krmzy, LodyNet, DiziMagic, ShoofLive and AlooyTV, with TopCinema and the Bölüm project noted as discovery leads. These observations are not a complete listing census, do not establish reuse rights or exact-unit subtitle playback, and do not change the zero production-qualified count. 3isk terms expressly prohibit data extraction/republication; it is excluded. No player was opened and no subtitle/stream was tested or extracted. No records or invented counts were added. Synthetic tests cover the successful-empty API diagnostic; they are not real title evidence.

## Phase 4.6 candidate follow-up (2026-12-05 UTC)

See `docs/turkish-provider-implementation-report.md` for the detailed candidate matrix and evidence. DiziTurkish now publicly documents iframe URL patterns by series slug or TMDB + season + episode, but this does not itself establish underlying content rights. Its guide says subtitle languages vary by episode and that additional translations are prepared on demand. The page's “Translate” language menu and its advertised 445 series / 17,259 episode listings are not evidence of native/selectable FR/AR/EN tracks for a particular episode. A fetched Eşref Rüya S1E1 preview returned a player error (“video could not be loaded”); this was not an actual browser playback test. No terms or rights grant for Moveo embedding was found, so it is not activated.

3isk's public pages currently list Turkish titles and episode numbers, but previously reviewed 3isk terms prohibit extraction, republication, sublicensing/commercialization and public showing. No use is made of its listings. AlooyTV, CimaLight, LodyNet, Krmzy, Eseek and OscarTV did not yield verified public integration permission plus exact-unit track evidence in this pass. Community plugin code is not provider authorization. tabii is a licensed TRT service but its subscription and lack of a verified free public embed/API do not meet this phase's integration scope.

No provider passed the gates: integrated 0; eligible titles 0; films 0; series 0; verified episodes 0; confirmed FR/AR/EN tracks 0 each. The registry remains intentionally empty rather than being populated with unsupported rights/language assertions. No scraper or stream extraction was built. No browser/player test occurred; no claims of actual playback are made.
