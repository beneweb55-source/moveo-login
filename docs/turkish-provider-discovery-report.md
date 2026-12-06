# Turkish provider discovery — Phase 4.2 (updated 2026-12-05)

Date: 2026-12-05 (UTC)

Status vocabulary: CONFIRMÉ means directly observed on the source in this limited audit; PARTIEL means some feature/page/interface was observed but not exhaustively tested; NON VÉRIFIÉ means not established; NON DISPONIBLE means the inspected interface reports unavailable; NON INTÉGRABLE means not appropriate to activate under the project's rights/security constraints. A provider's own marketing is not independent playback or rights evidence.

| Fournisseur | Films turcs | Séries turques | FR | AR | EN | TMDB | Embed |
|---|---|---|---|---|---|---|---|
| DiziTurkish / TurkishSerie Player | NON VÉRIFIÉ | CONFIRMÉ (catalog page advertises 445 series) | PARTIEL (language choice shown, episode-specific availability unverified) | PARTIEL (choice shown, episode-specific availability unverified) | PARTIEL (choice shown, episode-specific availability unverified) | PARTIEL (TMDB embed path and mapping disclaimer documented) | PARTIEL (official player page provides generated iframe code; authorization/rights unresolved) |
| Turkish123 Stremio plugin | NON VÉRIFIÉ | PARTIEL (community repository claims series catalog) | NON VÉRIFIÉ | NON VÉRIFIÉ | PARTIEL (repository describes English subtitles) | NON VÉRIFIÉ | NON INTÉGRABLE (community addon extracts/proxies streams; prohibited scope) |
| 3isk / قصة عشق | NON VÉRIFIÉ | PARTIEL (current public homepage shows Turkish series/episode listings) | NON VÉRIFIÉ | PARTIEL (Arabic site text/listing; subtitle track not established) | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ; no documented authorized embed/API established |
| AlooyTV | NON VÉRIFIÉ | PARTIEL (site advertises dubbed/translated Turkish series) | NON VÉRIFIÉ | PARTIEL (site claims Turkish titles dubbed/translated to Arabic; not proof of subtitles) | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ; rights/technical interface unresolved |
| CimaLight | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ |
| LodyNet | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ |
| Krmzy | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ |
| Eseek | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ |
| OscarTV | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ |
| Viu | NON VÉRIFIÉ (catalog not assessed) | NON VÉRIFIÉ (catalog not assessed) | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ | NON VÉRIFIÉ |
| SubDL (subtitle metadata only) | PARTIEL (TMDB search parameter documented) | PARTIEL (season/episode parameters documented) | PARTIEL (FR code accepted) | PARTIEL (language list/API supports language filters; AR availability for Turkish titles untested) | PARTIEL (EN code accepted) | PARTIEL (TMDB ID parameter documented) | NON APPLICABLE (subtitle search, not a player) |

## Findings and activation decision

- **DiziTurkish / TurkishSerie Player** was the strongest technical lead. Its live player page exposes an episode player configuration with subtitle choices English, Français, العربية and other languages; it states 445 catalogued series and 17,256 listed episodes; offers a generated embed and documents `lang=` selection. It documents a `/embed/tv/{tmdbId}/{season}/{episode}` pattern only for mapped titles and warns source/original subtitle languages vary by episode and translations may be prepared on demand. This does not establish that a given episode actually has FR/AR/EN tracks, catalog movie support, the right to re-embed content, or successful playback. It is DISCOVERY ONLY pending authorized embed terms and title/episode-level track evidence. No Moveo registry/CSP entry was added.
- **Turkish123**'s GitHub project is active in the source page inspected (latest commit shown Aug 8, 2026). Repository content explicitly describes scraping a catalog and stream extraction using third-party hosts, plus an HLS proxy/rewrite. This is technical context only; those extraction/proxy mechanisms are out of scope and were not copied or run. No rights were established.
- **3isk** public homepage presented Turkish series and numbered episode links in Arabic. This does not validate subtitle tracks, provider terms or an official player integration. No scraping, playback or stream access was attempted.
- **AlooyTV** publicly describes Turkish series as dubbed and translated and has a Turkish-series category. That is not evidence of subtitle tracks (especially not FR/EN) and no official embed/API was established.
- **CimaLight, LodyNet, Krmzy, Eseek, OscarTV** were supplied as leads via Arabic-Nuvio; their individual capabilities/terms have not been independently established. Updated spot checks: 3isk, Krmzy and LodyNet (resolved to lodynet.top) showed public series/episode listings only; CimaLight's inspected domain was parked; oscartv.com was for sale; Eseek remains unestablished. No rights, integration, track, or playback evidence follows from these observations. They remain NON VÉRIFIÉ.
- **Viu** home URL returned a “service not available in your country” landing page in the retrieval environment. That alone does not establish catalog absence or lawful integration. It is not used and no geo restriction was bypassed.
- **Izlemeli/Nuvio** documents separate Turkish Movies and Turkish TV collections, but says it is a catalog/collection addon rather than playback. It is a useful classification lead only; no dependency or community code was imported.
- **Dizibase** displays a specialized Turkish-series catalog with broadcaster, status, type, genre and distribution metadata. Its site advertises Pro-only extended filters. No public API or reuse license was established; no data was copied or integrated.
- **SubDL** current API docs require an API key and document TMDB/IMDb search, media type, season/episode, and language filters (e.g. `EN,FR`). It is metadata/search, not a player. Docs also include download endpoints. The Moveo workspace has no supplied SubDL key, and license/redistribution rights for subtitle files were not established. No API key, downloads, subtitle injection, or production adapter were added. Future lookup should be gated on approved key/terms; only availability metadata should be shown, and only when returned for the exact title/episode.

## Sources inspected

- https://player.turkishserie.net/ — player UI, generated iframe, sample TMDB embed route, language menu and caveat that language/source varies by episode.
- https://diziturkish.com/ — series catalog and episodes.
- https://github.com/ferris786/turkish123_stremio_plugin — repository file overview/commit summary; no code was imported or executed.
- https://3isk.biz/ (redirected page content identified as 3iskk.xyz) — Arabic homepage and episode listings.
- https://alooytv.tv/ — catalog/category and site-described dubbed/translated series.
- https://dizibase.com/ — series catalog and commercial filters.
- https://github.com/izlemeli/nuvio — catalog-only scope and separate Turkish collections.
- https://github.com/SafaaSalam/Arabic-Nuvio — supplied community discovery source; not treated as an authority for rights.
- https://www.viu.com/ott/no-service/ — unavailable-in-location landing page only.
- https://subdl.com/api-doc — current API request parameters, required API key, subtitle search response and download details.
- https://kayifamily.com/ and https://kayifamily.com/kayifamily-tv-english-spanish-french-arabic-channels-subtitles/ — current series/episode listings and separate language channel taxonomy; not proof of one episode with three selectable tracks.
- https://www.tabii.com/ — official Turkish service public catalog lead; no Moveo embed/three-language qualification established.
- https://subloapp.com/blog/turkish-series-english-subtitles — secondary discovery lead about official broadcaster YouTube uploads and episode-specific subtitle variation; not used as provider integration or authorization evidence.

## Strict FR / AR / EN qualification (requested gate)

| Candidate | Strict classification | Reason |
|---|---|---|
| DiziTurkish / TurkishSerie Player | ANNONCÉ MAIS NON TESTÉ | UI lists FR/AR/EN options and a mapped episode embed pattern, but no same-episode rendered-track test, repeated episode check, or authorized embed terms. |
| KayiFamily (new discovery) | ANNONCÉ MAIS NON TESTÉ | Episode listings and language-specific channel/category page observed; no proof FR+AR+EN exist together on one episode, no authorized Moveo embed identified. |
| Turkish123 | NON VÉRIFIÉ / NON INTÉGRABLE under scope | No same-episode three-language verification; repository summary indicates scraping, third-party extraction and proxy behavior expressly out of scope. |
| 3isk / قصة عشق | NON VÉRIFIÉ | Episode listings observed, but no player language tests or authorized embed/API evidence. |
| AlooyTV | NON VÉRIFIÉ | Turkish series are described as dubbed/translated; that does not establish subtitle tracks or all three languages. |
| CimaLight, LodyNet, Krmzy, Eseek, OscarTV | NON VÉRIFIÉ | No qualifying test evidence gathered. |
| tabii (official service; additional lead) | NON VÉRIFIÉ | Public catalog surfaced, but no same-episode FR/AR/EN test and no permitted external embed documented. |
| Viu | NON VÉRIFIÉ | No qualifying catalog/player/language evidence. |
| SubDL | NON COMPATIBLE as a player | Metadata API only; no player or playback, API key/terms not established. |

The expanded candidate search found no provider meeting the strict gate. **No provider is TRILINGUE CONFIRMÉ and none is fully compatible in Moveo.** The interface must not imply otherwise. Language choices visible in a generic menu and separate language-specific catalog pages are discovery clues only. Exact-episode FR/AR/EN subtitle rendering and lawful integration remain unverified for every candidate.

## Decision

No new video provider is activated. Public player features and technical URL forms do not prove authority to redistribute or embed underlying works. There is no verified per-episode FR/AR/EN matrix or authorized provider agreement in the workspace. Activating candidate URLs or adding their hosts would violate the project's conservative integration requirement. The existing Moveo player and registry remain unchanged.
