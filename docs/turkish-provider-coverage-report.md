# Turkish provider coverage — Phase 4.2

Date: 2026-12-05 (UTC)

## Coverage disposition

| Scope | Required | Verified/implemented | Status |
|---|---:|---:|---|
| Qualified specialized Turkish providers | At least one, with authorization and integration evidence | 0 | Not met; no candidates admitted |
| Films with a qualified provider listing | 20 desired | 0 | Not run; no approved provider feed |
| Series with a qualified provider listing | 20 desired | 0 | Not run; no approved provider feed |
| Multiple seasons and 2 episodes per series | Desired campaign | 0 | Not run; no lawful player tests available |
| Same real episode with FR, AR, EN visible | Required for trilingual confirmation | 0 | Not verified |
| Repeat across episodes/series | Required | 0 | Not verified |
| Actual iframe load/playback | Required for integration validation | 0 | Not tested |

## Coverage rules

Public catalog presence is not episode accessibility. A language option/menu is not a selected, visible subtitle track. Iframe load is not playback. No candidate may be represented as compatible or trilingual without exact-unit evidence and authorized integration terms. TMDB may enrich only a provider-qualified item; TMDB discovery/search is not an admission path.

## Evidence and next gate

3isk, Krmzy and LodyNet were observed to show public Turkish series/episode listings, but not accessible playback or FR/AR/EN tracks. CimaLight was parked at the inspected address; oscartv.com was for sale; Eseek remains unestablished. These are discovery observations only. Next coverage run requires an identified provider with documented lawful embedding, a documented interface, provider item/episode mappings, and a permitted live test environment. Record title/episode identity, date, selected language and visible rendering evidence independently for each language. Do not fill missing quotas with TMDB-only records or inferred data.

## Phase 4.3 coverage update (2026-12-05 UTC)

Campaign classification vocabulary: **TRILINGUE AUTORISÉ ET CONFIRMÉ; PARTIEL; LANGUES ANNONCÉES NON TESTÉES; NON COMPATIBLE; NON AUTORISÉ; NON VÉRIFIABLE.**

| Coverage measure | Target | Phase 4.3 verified | Status |
|---|---:|---:|---|
| Providers classified TRILINGUE AUTORISÉ ET CONFIRMÉ | At least 1 | 0 | Not met |
| Turkish films with authorized provider listing and validated playback | 20 | 0 | Not met; no lawful playback campaign |
| Turkish series with authorized provider listing and validated playback | 20 | 0 | Not met |
| Multiple episodes per series with repeated subtitle tests | Multiple | 0 | Not met |
| Same episode visibly rendering FR, AR and EN | Required | 0 | Not met |
| Tested title records with TMDB ID + approved embed URL + authorization evidence | All tested titles | 0 | No title was tested; no values inferred |

New screening observations: FNTV terms restrict use to personal/non-commercial use and direct other-use requests to support; TurkFlix states it does not own video rights and reproduction permission must come from the copyright holder. Neither constitutes Moveo permission. tabii is an official service and its FAQ lists Turkish, English, Urdu, Arabic and Spanish, but not French, and describes limited country availability; no episode test or external embed right was established. Merzigo/Medyapım and other distributors are enquiry leads only. These observations do not increase verified coverage.

The only page-level player observation this phase was DiziTurkish's Yeraltı episode page, which remained at a loading placeholder. Actual play result is unresolved; subtitles were not tested. Therefore the mandatory per-title fields (title/TMDB ID/provider-authorized embed URL/episodes/languages tested/play result/authorization evidence/errors) have no qualifying test rows. Do not fabricate rows or treat a page URL as an approved embed. Quotas remain unmet; no code, registry, or admission-rule change was made.

## Public-only scope revision and newly screened candidates

Phase 4.3 now excludes commercial distribution research and outreach. Merzigo/Medyapım, GoQuest Media, Eccho Rights, SPI/Dizi and Kanal D International are retained solely as a future-phase note; they do not count toward current discovery or coverage.

| Candidate | Turkish series catalog | Turkish films | Public embed/API docs | FR/AR/EN on same episode | Authorization evidence | Coverage result |
|---|---|---|---|---|---|---|
| FRVIDEOSRC | Not verified (general catalog stats only) | Not verified | Iframe routes described on public homepage; no detailed public API schema or separate terms located | None | No underlying rights evidence; page itself describes automated multi-source scraping and third-party hosts | NON VÉRIFIABLE; not counted |
| Bölüm public GitHub project | Curated official-channel series and episodes claimed | Not established | YouTube embed; public code and documented YouTube Data API refresh; subtitle module relies in part on undocumented player API | None tested | Official channels are claimed to be curated; no Moveo validation/reuse audit | PARTIEL; not counted |
| DiziMagic | Public episode catalog observed | Not established | Play Now links; no public iframe/API permission located | Only language labels in listing, no actual player test | Not established | LANGUES ANNONCÉES NON TESTÉES; not counted |
| Official YouTube channels | Individual broadcaster/series channels, not one verified aggregator catalog | Not established in this audit | Official YouTube iframe is public | None tested in this phase | Channel-level official provenance must be verified per item; no generic Turkish catalog permission | PARTIEL; not counted |

Verified coverage remains unchanged: 0 authorized trilingual providers, 0 validated Turkish films, 0 validated Turkish series, 0 multi-episode trials, and 0 tested title records with an authorized embed URL. No player/stream was opened in this research-only pass; no candidate adds entries to `/turkiye`.

## Phase 4.4 revised criteria and verified coverage (2026-12-06 UTC)

The requirement for FR+AR+EN together has been removed. One confirmed language (FR **or** AR **or** EN) on an exact listed movie/episode is sufficient, subject to rights, authorized integration, real provider listing, and identity validation. For series, language checks are episode-scoped; no season-wide propagation. TMDB is enrichment and matching only, never a source of availability. `/turkiye` provides all / FR / AR / EN subtitle filters and reports language evidence per provider episode.

| Measure | Result after criteria change |
|---|---:|
| Eligible Turkish films | 0 |
| Eligible Turkish series | 0 |
| Exact episodes tested in a permitted player | 0 |
| FR-confirmed films/episodes | 0 |
| AR-confirmed films/episodes | 0 |
| EN-confirmed films/episodes | 0 |
| Providers integrated with rights + actual playback evidence | 0 |
| Synthetic admission combinations tested | 8 (FR, AR, EN, FR+AR, FR+EN, AR+EN, all, none) |
| Real title quota progress | 0/20 films; 0/20 series |

The empty result is not caused by a simultaneous-trilingual gate anymore. There is simply no verified source record in the audit that meets the remaining lawful integration, listing, identity and actual subtitle-rendering evidence. The tests above exercise policy only; they are not real content or player tests.
