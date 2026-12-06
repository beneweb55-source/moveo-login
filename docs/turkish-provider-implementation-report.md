# Phase 4.6 — Turkish provider implementation decision

Date: 2026-12-05 UTC
Branch: `arena/2fd93829-moveo-login`
Base preserved: `2a31ce9` — Phase 4.5 diagnosis and empty-state diagnostics remain present.

## Outcome

No provider was activated and no catalogue records were inserted. The requested implementation gates require an authorized integration plus a specific real title/episode whose FR, AR or EN subtitle track is verified. Public listings, embed instructions, language menus, and community plugins do not by themselves establish content rights or exact-episode playback. No candidate in the research completed all those gates. Adding a provider adapter with guessed rights, asserted language flags, fabricated records, or links that are not validated would violate the existing catalog admission rules.

The centralized path remains:

`TURKISH_PROVIDER_CATALOG` (`lib/turkishCatalog.ts`) → `filterTurkishCatalog` → `/api/turkish-catalog` → `/turkiye`.

The registry is empty explicitly at `lib/turkishCatalog.ts`; the API consumes it synchronously and applies qualification filtering. It has no remote fetch, scheduled ingestion, or separate cache/sync layer. Phase 4.5 diagnostics remain in the API and page. No Phase 4.6 runtime code was changed because no candidate passed the admission gates.

## Candidate findings

| Provider | Public evidence observed | Integration / rights / language finding | Status |
|---|---|---|---|
| DiziTurkish / TurkishSerie Player | `https://player.turkishserie.net/` publishes iframe recipes by series slug and by TMDB ID, season, episode, with `lang` parameter; player page advertises 445 series, 17,259 listed episodes, and 26 language choices. `turkishserie.net` redirects visitors to TurkishSerie.org, which directs users to DiziTurkish for episode viewing. | Player guide says original subtitle languages and translated languages vary by episode and translations can be prepared on demand. The UI exposes English, French, Arabic “Translate” choices, not evidence of available native tracks. The exact public Eşref Rüya S1E1 preview was fetched and returned “video could not be loaded”; this is a failed page-fetch preview, not a browser playback test. No provider terms or rights grant for third-party embedding / content distribution was located. No episode language or content rights verified. | Public embed instructions; NOT VERIFIED for rights, reliable playback, and exact-unit subtitles. Not activated. |
| 3isk / قصة عشق | `https://3isk.lol/` currently exposes Turkish series and episode pages (examples observed: Gönül Dağı episode 234, Başkalarının Hayatı episode 10). | Earlier public terms at `https://3iskk.xyz/terms-and-conditions/` specifically restrict usage to viewing and prohibit republication, sublicensing/commercialization, public showing, and data extraction. Domain/brand variation does not establish a current license. No integration authorization or exact FR/AR/EN track confirmed. | NON INTÉGRABLE from the explicit terms evidence for the reviewed 3isk terms; no scraping or embedding. Current `.lol` terms not independently established. |
| AlooyTV | `https://alooytv.tv/` terms describe a guide that links to a platform and does not host video; the Turkish page advertises dubbed and subtitled series by season/episode. | No public integration API/iframe instructions, content-rights grant, or exact selected subtitle tracks verified. “Dubbed” is audio, not subtitles. | NOT VERIFIED; not activated. |
| CimaLight | Public category pages list Turkish series with translated and dubbed labels. | No official API/embed authorization or exact-player track checks established. “Translated” listing labels alone do not confirm track language. | NOT VERIFIED; not activated. |
| LodyNet | Public Turkish category page lists series/season entries labelled translated; prior Phase 4.5 observations also noted episode listings. | No authorized integration method or exact reader track verification. | NOT VERIFIED; not activated. |
| Krmzy | Community plugin documentation identifies it as a Turkish-series source; site listings have previously been observed. | Community integration code is not provider authorization; no provider-approved public API/embed terms or exact track evidence established. | NOT VERIFIED; not activated. |
| Eseek | Search surfaced current Turkish series/episode brand and third-party app listings. | No official catalog API, approved iframe, rights statement, or exact FR/AR/EN playback evidence found. | NOT VERIFIED; not activated. |
| OscarTV | No sufficiently attributable first-party Turkish provider, integration documentation, or rights evidence located during this pass. | No verified catalog/player/track evidence. | NOT VERIFIED; not activated. |
| Official TRT / tabii | tabii is the TRT streaming service and advertises Turkish content with subtitle/dubbing options; its service offers subscription tiers and regional availability. | Not a public free integration/API/iframe provider. General subtitle availability does not establish a free, third-party embeddable exact episode. | NON COMPATIBLE with this phase’s free public integration requirement; do not proxy or embed. |
| Bölüm community project | Third-party project claims a catalog from official YouTube channels and uses official YouTube embeds. | Public code is not a license to republish its data; no independently validated video-to-episode mapping or exact captions campaign in this pass. | Discovery lead only; NOT VERIFIED. |

## Counts and validation boundary

- Qualified integrated providers: 0.
- Verified title records / eligible films / eligible series: 0 / 0 / 0.
- Verified episode references and exact FR/AR/EN subtitle tracks: 0.
- Provider playback tested in an actual browser: 0. No browser test is claimed. A fetched preview’s “video could not be loaded” message is not evidence of actual playback.
- No streams, captions, private endpoints, or protected resources were extracted; no automated scraping was implemented.
- Search and page checks are non-exhaustive and do not certify a provider’s entire catalogue or legal status.

## Why no adapter was added

The existing provider offer model makes rights and exact-unit subtitle evidence mandatory. DiziTurkish is the closest technical lead because it documents embed URL shapes, but the page explicitly describes per-episode variation / on-demand translation, the preview did not load in the page inspection, and no terms or rights grant for embedding/distributing the underlying episodes was located. Thus it is not safe to set `rightsAuthorized`, `embedIntegrationVerified`, or any `CONFIRMED` language evidence. The other listed sources are missing at least those same gates; 3isk’s reviewed terms expressly prohibit the proposed harvesting/republication/public display. A fake “integrated” record would make `/turkiye` less truthful, not operational.

Next qualifying step is first-party written/public documentation that grants a usable integration for Moveo plus an exact provider episode reference and a successful permitted player test with a selectable FR, AR or EN track. Once supplied or discovered, implement an independent adapter and tests without relaxing `lib/turkishCatalog.ts` admission policy.

## Phase 4.7 follow-up (2026-12-05)

A DiziTurkish adapter contract now exists in `lib/diziTurkishAdapter.ts`, using the documented TMDB/season/episode form, but its verified mapping set is intentionally empty and separate feature/right flags default off. Individual fetch inspection of the official Eşref Rüya S1E1 embed with FR, AR and EN showed a player-load failure for all three requests; FR and AR displayed translation progress, while EN selected English. These controls are not evidence of rendered captions or content rights. No source is activated.

Wyzie's documented server-side adapter and `POST /api/subtitles/search` are implemented in `lib/subtitleEngine.ts` and the API route. The public `/sources` data is read dynamically (not hard-coded), authenticated daily usage is checked before billing searches, matching lookups cache/coalesce, and external subtitle URLs are returned without proxying/rehosting file bytes. Missing key returns a graceful disabled response. No key was available for a real authenticated API test. AI translations remain server-flagged off by default pending rights review. The detailed provider/quota/testing boundaries are in `docs/turkish-playback-engine-report.md` and `docs/turkish-subtitle-provider-report.md`.
