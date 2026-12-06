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
