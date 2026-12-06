# Turkish provider validation — strict FR / AR / EN qualification (updated 2026-12-05)

Date: 2026-12-05 (UTC)

## Non-negotiable admission rule

Moveo may label a provider **TRILINGUE CONFIRMÉ / fully compatible** only after FR, AR and EN subtitles are each selected and visibly rendered on the **same real episode**, repeated on multiple episodes, through an officially documented/authorized integration, with episode-level availability. Marketing language counts, language menus, captions on a different title, an embed page, and iframe load are not successful subtitle tests.

## Qualification outcomes

| Candidate | Classification under requested rubric | Same real episode tested FR + AR + EN? | Multi-episode test? | Authorized integration established? | Moveo fully compatible? |
|---|---|---:|---:|---:|---:|
| TurkishSerie Player / DiziTurkish | ANNONCÉ MAIS NON TESTÉ | No | No | No | No |
| KayiFamily | ANNONCÉ MAIS NON TESTÉ (site lists language-specific channels/categories, not a same-episode 3-track proof) | No | No | No | No |
| Turkish123 Stremio plugin | NON VÉRIFIÉ; NON INTÉGRABLE under current scope (repository documents scraping/stream extraction/proxy) | No | No | No | No |
| 3isk / قصة عشق | NON VÉRIFIÉ | No | No | No | No |
| AlooyTV | NON VÉRIFIÉ (Arabic dubbing/translation claims are not subtitle-track verification) | No | No | No | No |
| CimaLight, LodyNet, Krmzy, Eseek, OscarTV | NON VÉRIFIÉ | No | No | No | No |
| tabii (official TRT service; additional lead) | NON VÉRIFIÉ for this exact requirement (official service/catalog surfaced; no eligible external embed + same-episode FR/AR/EN evidence) | No | No | No external embedding permission established | No |
| Viu | NON VÉRIFIÉ | No | No | No | No |
| SubDL (subtitle metadata only) | NON COMPATIBLE as a player/provider; API may be metadata lead only | No playback | N/A | API key/usage terms not established in this workspace | No |

**Number of TRILINGUE CONFIRMÉ providers: 0.** None has been admitted to Moveo's provider registry or advertised as fully compatible. All language-specific reports remain discovery-only and do not imply actual playback.

## Required test campaign (not performed)

The mandated sequence for each candidate is: choose a real Turkish series and episode; open an authorized player; choose FR, verify visible subtitle rendering; choose AR and verify; choose EN and verify; repeat across multiple episodes and series; test Turkish films only if the provider supports them. Record episode identity, date, player/menu evidence and track outcome for each language. No such authorized browser/player campaign was available here. Therefore there are **zero** observed subtitle renderings, including FR, AR and EN individually; there is no negative claim that the tracks are absent, only that they are unverified.

| Check | Live observations in this run |
|---|---:|
| Candidate page / public documentation reviewed | TurkishSerie Player, DiziTurkish, KayiFamily, Turkish123 repository overview, 3isk homepage, AlooyTV, SubDL API docs, tabii public catalogue, Viu landing page |
| Real series episodes opened in player | 0 |
| Same-episode FR rendered | 0 |
| Same-episode AR rendered | 0 |
| Same-episode EN rendered | 0 |
| Multi-episode multilingual trials | 0 |
| Iframe loads | 0 |
| Actual playback confirmations | 0 |
| Authorized catalog campaign (20 films + 20 series) | Not run |

## Notes on additional leads

- **KayiFamily** was found during expanded discovery. Its site shows episode-level Turkish series listings and a page categorized as English, Spanish, French and Arabic subtitle channels. Those are separate channel/category claims; they do not prove all three tracks on the same episode, an embeddable player, or authorization. Do not mark compatible.
- **tabii** is an official Turkish content service and its public site advertises series and films, but no allowed external iframe integration and no same-episode FR/AR/EN test were established. It is not a compatible Moveo provider based on this evidence.
- Search results also surfaced official YouTube/broadcaster content and licensed VOD platforms; not treated as specialized aggregators with authorized Moveo player embeds. Automatic translation tools are not native verified subtitle tracks and do not meet this requirement.

## Phase 4.2 catalog gate implementation

`/turkiye` now calls only the internal verified-provider catalog API. Its feed currently contains zero records because no provider has passed the legal authorization, embed integration, exact listing, and real same-episode FR/AR/EN evidence requirements. TMDB is optional metadata enrichment only and cannot seed admission. See `docs/turkish-content-catalog-report.md` and `docs/turkish-provider-coverage-report.md`.

## Automated code validation (not provider playback)

- `npx tsc --noEmit`: passed.
- Targeted ESLint: passed.
- `npm test`: 705 passed, 0 failed; existing automated suite only, no live Turkish provider tests.
- `npm run build`: passed; `/turkiye` built.
- `git diff --check`: passed.

These are code checks, not tests of external player subtitles.

## Gate for future admission

Before a candidate is ever called compatible, archive evidence for: (1) rights holder/provider terms permitting the exact integration; (2) official documented player/embed/interface; (3) real Turkish catalog and mapping; (4) selected TMDB or documented external series/season/episode identity; (5) FR, AR and EN individually selected and visibly rendered on that same episode; (6) repeat on multiple episodes; (7) a per-episode availability mechanism or verified per-episode checks. Keep unsupported values UNKNOWN. Until all gates pass, do not add a registry entry, iframe host, language badge, or compatible-provider claim.

## Phase 4.3 update — candidate outcomes and observed evidence (2026-12-05 UTC)

Use exactly these campaign outcomes: **TRILINGUE AUTORISÉ ET CONFIRMÉ; PARTIEL; LANGUES ANNONCÉES NON TESTÉES; NON COMPATIBLE; NON AUTORISÉ; NON VÉRIFIABLE.** This exact rubric supersedes legacy shorthand in earlier tables for current campaign reporting.

| Candidate | Classification | Real episode / languages rendered | Authorization / errors |
|---|---|---|---|
| DiziTurkish / TurkishSerie Player | LANGUES ANNONCÉES NON TESTÉES | None. Yeraltı page `/watch/yeralti/25` fetched; player showed “Finding your episode…” placeholder. FR/AR/EN selection/rendering not tested. | No embed permission established. Error/outcome: playback unresolved, not a confirmed failure. |
| 3isk, LodyNet, Krmzy, Eseek | NON VÉRIFIABLE | None | No player testing or authorization evidence. |
| AlooyTV, KayiFamily | LANGUES ANNONCÉES NON TESTÉES | None; marketing/category claims only | No embed permission established. |
| CimaLight, OscarTV | NON VÉRIFIABLE | None | CimaLight domain parked; oscartv.com for sale. |
| Turkish123 | NON AUTORISÉ | None | No rights evidence; community extraction/proxy approach is excluded. |
| FNTV | NON AUTORISÉ | None | Terms reserve content rights and permit personal, non-commercial use only; request needed for other use. No commercial Moveo embed grant. |
| TurkFlix | NON AUTORISÉ | None | Terms disclaim ownership of video rights and require permission from copyright holder to reproduce material. |
| tabii | PARTIEL | No episode-level tests; official FAQ lists Turkish, English, Urdu, Arabic, Spanish, not French | No external embed permission found; availability described for Türkiye and Qatar. |
| Merzigo / Medyapım, GoQuest, Eccho Rights, SPI/Dizi, Kanal D International | PARTIEL | No player/episode tests | Distribution/rights enquiry leads only, not integration approval. |
| WatchTurks | NON COMPATIBLE | No streaming episode tested | Subtitle-service offer, not a player/catalogue supply for this requirement. |

**TRILINGUE AUTORISÉ ET CONFIRMÉ: 0.** Tests performed in this phase: 0 successful episode playbacks; 0 FR subtitle renderings; 0 AR subtitle renderings; 0 EN subtitle renderings; 0 multi-episode or film trials. No title/TMDB ID/provider-approved embed URL can be recorded as tested. No test was undertaken without lawful access. The Yeraltı page observation is a page-level discovery record only, not an episode playback result.

## Scope revision and public-candidate screening (Phase 4.3)

Commercial/rights-holder outreach and private distribution leads are out of scope for the current phase. Merzigo/Medyapım, GoQuest Media, Eccho Rights, SPI/Dizi and Kanal D International are retained only as future-phase notes; no further work is recorded here.

| Public candidate | Site/docs/catalogue | Films / series | Iframe/API and integration conditions | FR / AR / EN same episode | Final status |
|---|---|---|---|---|---|
| FRVIDEOSRC | Public page claims general streaming embed service and 20,645 films, 141 series, 3,372 episodes; no Turkish catalogue audit or separately located ToS/API schema. | Turkish titles/films not established; broad series/episode catalog claims only. | Page documents iframe routes and says automated scraping of multiple sources; lists third-party hosts. No underlying rights evidence. No embed loaded. | Not tested or documented. | NON VÉRIFIABLE; no integration. Public embed instructions are not proof of rights. |
| Bölüm public GitHub project | `https://github.com/srbinzaprimer/analiza`; describes curated official broadcaster/producer YouTube channels, YouTube Data API refresh, TMDB metadata, series and episode organization. | Turkish series from official channels; Turkish films not established. | Official YouTube iframe player described; catalog is a public project. Its own documentation notes caption selection uses an undocumented YouTube captions module with fallback. No deployment/API test performed. | Not tested. Docs describe channel captions or automatic translation, not verified FR/AR/EN rendering together on one episode. | PARTIEL; discovery/metadata lead only, not admitted. |
| DiziMagic | `https://dizimagic.com/` public series/episode pages; no public integration documentation located. | Series and episode pages observed, e.g. Kızılcık Şerbeti ep.149 and Yeraltı ep.25. No films verified. | Play Now page link observed, but player not opened; no iframe/API permission evidence. | Homepage lists language names on some episode cards, without title-specific FR, no same-episode player test. | LANGUES ANNONCÉES NON TESTÉES |
| Official broadcaster YouTube channels | Public official channels and YouTube iframe documentation available. | Series episodes; film coverage not assessed/established. | YouTube's own embed mechanism only; channel authorization and territorial availability are title-specific. | No tests in this phase; automatic translation, if present, is not evidence of three native selectable tracks. | PARTIEL |

No provider passed. Specifically, this phase opened no video player for FRVIDEOSRC or DiziMagic, and did not test or extract any source. FRVIDEOSRC is not categorized NON INTÉGRABLE because no explicit prohibition in terms was established; it is NON VÉRIFIABLE due to absent underlying content-rights evidence and its stated multi-source scraping model. If a provider's terms explicitly prohibit embedding, record NON INTÉGRABLE (not established for these candidates).

## Phase 4.4 — revised per-unit language rule and results (2026-12-06 UTC)

The prior three-language conjunction is retired. The current admission rule accepts one or more individually confirmed subtitle languages (FR, AR, EN) on the same exact movie or episode; subtitles remain distinct from dubbed audio. For series, each offer is episode-scoped and requires a verified episode ID and reviewed exact TMDB match. Language support is stored per offer; a season or neighboring episode cannot inherit a language assertion. Integration, rights, catalog listing and title/episode identity gates remain mandatory.

Code/test coverage now includes FR-only, AR-only, EN-only, FR+AR, FR+EN, AR+EN, all three, and none; film-level unit evidence; episode isolation; mismatched episode evidence; rights/integration/listing failures; and dedupe across providers while retaining episode-level offers. All test data is synthetic and must not be mistaken for real provider validation.

Real campaign results remain: 0 films, 0 series, 0 episode playback tests, 0 FR/AR/EN rendered tracks, 0 authorized qualified providers. No candidate in the earlier audit established a permitted player, rights, and actual track rendering. No 20+20 campaign can responsibly be performed against candidates lacking lawful integration evidence. `/turkiye` therefore remains empty until a real authorized provider supplies qualifying offers; changing from all-three to at-least-one does not itself create catalog data.

A local development-server smoke check returned HTTP 200 for `/turkiye` and returned the expected empty JSON (`total: 0`, `catalogSource: verified-turkish-aggregator-offers`) for `/api/turkish-catalog?type=tv&lang=fr`. This validates route response only. No interactive browser, visual, subtitle-rendering, or playback test was available/performed.

## Phase 4.5 audit and empty-state diagnostic (2026-12-05)

Pipeline finding: the API's zero is a successful empty result, not a failed request or stale-cache symptom. `TURKISH_PROVIDER_CATALOG` is hard-coded to an empty array; there are 0 catalogue rows and therefore 0 eligible titles (0 films, 0 series), 0 integrated providers and 0 verified exact episodes/tracks. TMDB enrichment is not a discovery source in this endpoint. The page's poster requirement is a secondary display filter only and is not the root cause. The API now returns explicit row/eligibility/provider counts, and `/turkiye` distinguishes a request error from a successful but empty verified catalogue and from active filters producing no matches.

The Phase 4.5 public-source review was non-exhaustive: public listing/episode pages were observed on TurkishSerie, 3isk, Qeseh, Krmzy, LodyNet, DiziMagic, ShoofLive and AlooyTV, with TopCinema and the Bölüm project noted as discovery leads. These observations are not a complete listing census, do not establish reuse rights or exact-unit subtitle playback, and do not change the zero production-qualified count. 3isk terms expressly prohibit data extraction/republication; it is excluded. No player was opened and no subtitle/stream was tested or extracted. No records or invented counts were added. Synthetic tests cover the successful-empty API diagnostic; they are not real title evidence.

## Phase 4.6 candidate follow-up (2026-12-05 UTC)

See `docs/turkish-provider-implementation-report.md` for the detailed candidate matrix and evidence. DiziTurkish now publicly documents iframe URL patterns by series slug or TMDB + season + episode, but this does not itself establish underlying content rights. Its guide says subtitle languages vary by episode and that additional translations are prepared on demand. The page's “Translate” language menu and its advertised 445 series / 17,259 episode listings are not evidence of native/selectable FR/AR/EN tracks for a particular episode. A fetched Eşref Rüya S1E1 preview returned a player error (“video could not be loaded”); this was not an actual browser playback test. No terms or rights grant for Moveo embedding was found, so it is not activated.

3isk's public pages currently list Turkish titles and episode numbers, but previously reviewed 3isk terms prohibit extraction, republication, sublicensing/commercialization and public showing. No use is made of its listings. AlooyTV, CimaLight, LodyNet, Krmzy, Eseek and OscarTV did not yield verified public integration permission plus exact-unit track evidence in this pass. Community plugin code is not provider authorization. tabii is a licensed TRT service but its subscription and lack of a verified free public embed/API do not meet this phase's integration scope.

No provider passed the gates: integrated 0; eligible titles 0; films 0; series 0; verified episodes 0; confirmed FR/AR/EN tracks 0 each. The registry remains intentionally empty rather than being populated with unsupported rights/language assertions. No scraper or stream extraction was built. No browser/player test occurred; no claims of actual playback are made.
