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

## Phase 4.3 update — discovery and rights screening (2026-12-05 UTC)

This update supplements Phase 4.2; it does not change the admission gate. The exact classification vocabulary for this campaign is: **TRILINGUE AUTORISÉ ET CONFIRMÉ; PARTIEL; LANGUES ANNONCÉES NON TESTÉES; NON COMPATIBLE; NON AUTORISÉ; NON VÉRIFIABLE.** No candidate qualifies as TRILINGUE AUTORISÉ ET CONFIRMÉ.

| Candidate / lead | Phase 4.3 classification | New evidence and exclusion/next step |
|---|---|---|
| DiziTurkish / TurkishSerie Player | LANGUES ANNONCÉES NON TESTÉES | Existing player language menu and player page remain discovery clues only. A fetched Yeraltı episode page displayed “Finding your episode…”; no playback or subtitle rendering. No re-embedding authorization. |
| 3isk / قصة عشق | NON VÉRIFIABLE | Public listings from prior discovery; no permitted player test, language-track proof, or embed grant. |
| AlooyTV | LANGUES ANNONCÉES NON TESTÉES | Site claims translated/dubbed Turkish content; not same-episode subtitle evidence, no embed grant. |
| CimaLight | NON VÉRIFIABLE | Inspected domain returned a parked-domain page. |
| LodyNet | NON VÉRIFIABLE | Prior public listing observation only; no qualifying evidence. |
| Krmzy | NON VÉRIFIABLE | Prior public listing observation only; no qualifying evidence. |
| Eseek | NON VÉRIFIABLE | No qualifying catalogue/player/rights evidence located. |
| OscarTV | NON VÉRIFIABLE | `oscartv.com` returned a domain-for-sale page. |
| Turkish123 | NON AUTORISÉ | Catalogue/subtitle marketing is not authority. The previously inspected community integration describes scraping, extraction and proxying (out of scope); no rights-holder permission for Moveo. Lawful direct licensing enquiry only. |
| FNTV (new lead) | NON AUTORISÉ | Terms limit use to personal/non-commercial use; other use requires request to support. No Moveo commercial embed/distribution permission was found. Source: https://www.fn-tv.com/terms |
| TurkFlix (new lead) | NON AUTORISÉ | Terms expressly say TurkFlix does not own video rights and permission to reproduce must come from the copyright holder. No Moveo permission. Source: https://turk-flix.com/terms |
| KayiFamily | LANGUES ANNONCÉES NON TESTÉES | Catalogue and language-channel claims observed previously, but no same-episode FR/AR/EN rendering or embed authorization. |
| tabii / TRT (specialized official service lead) | PARTIEL | Corporate FAQ describes Turkish originals and Turkish/English/Urdu/Arabic/Spanish options and web/app availability limited to Türkiye and Qatar. French is not listed; no external embed authorization or episode-level test. Source: https://corporate.tabii.com/contact |
| Merzigo / Medyapım (rights/distribution lead) | PARTIEL | Merzigo describes monetization/distribution/localization services; Key Networks reports a Medyapım global monetization deal with 20+ language options. This is a business lead, not a public player/API or Moveo embed grant. Sources: https://merzigo.com/services/ and https://keynetworksgroup.com/merzigomedyapim/ |
| WatchTurks | NON COMPATIBLE | Observed offering is subtitling/captioning services, not an authorized consumer Turkish catalogue/player. |
| GoQuest Media, Eccho Rights, SPI/Dizi, Kanal D International | PARTIEL | Distribution/catalogue leads only; no publicly documented Moveo player integration or authorization located. |

No newly discovered lead meets the campaign gate. No video, player source, stream, or subtitle file was extracted; no access restriction was bypassed. “NON AUTORISÉ” here means no permission for this integration was established (or terms expressly constrain use), not a legal conclusion about the provider's general operation.

## Périmètre révisé Phase 4.3 — fournisseurs publics uniquement

À la demande du produit, la recherche de cette phase porte uniquement sur les agrégateurs/lecteurs accessibles publiquement, les documentations et APIs publiques et les projets publics. Les démarches commerciales, distributeurs privés, négociations de licence et APIs partenaires privées sont suspendus; les anciens noms Merzigo/Medyapım, GoQuest Media, Eccho Rights, SPI/Dizi et Kanal D International restent archivés comme pistes futures seulement, sans recherche ni démarche dans le périmètre courant.

### Nouveau candidat : FRVIDEOSRC

| Site public | Documentation | Catalogue turc | Films | Séries/saisons/épisodes | Iframe/API | FR / AR / EN | Même épisode | Conditions et statut |
|---|---|---|---|---|---|---|---|---|
| https://frvideosrc.co/ | Page d'accueil décrit des routes `/movie/{id}`, `/serial/{id}`, `/custom/serial/{id}/{season}/{episode}` et un iframe à copier; aucune API JSON publique détaillée ni conditions d'utilisation distinctes n'ont été trouvées lors de cette vérification. | Non établi comme spécialiste turc; page annonce agrégat général (20,645 films, 141 séries, 3,372 épisodes au moment de la consultation), sans inventaire turc audité. | Général, quantité annoncée; aucune liste de films turcs vérifiée. | Séries/épisodes annoncés avec saisons/descriptions; aucune série turque vérifiée. | Iframe documenté par la page, techniquement oui. | Non établi / Non établi / Non établi. | Non testé. | La page indique un « scraping automatisé de sources multiples » et des hébergeurs tiers (Dropload, Supervideo, Doodstream, Mixdrop) et prétend que les URLs peuvent être intégrées « sur n'importe quel site ». Cela ne prouve pas les droits des sources ni une autorisation du titulaire de droits à redistribuer. Classement: NON VÉRIFIABLE; pas d'intégration ou d'essai de flux. Ne pas traiter la formulation d'intégration comme licence. |

Cette page a été examinée après la question de l'utilisateur sur frvideosrc.co. L'examen était documentaire seulement: aucun iframe, flux, téléchargement, page de titre ni lecteur vidéo n'a été ouvert/testé. Aucune opération de scraping, extraction ou proxy n'a été effectuée.

### Nouvelles pistes publiques trouvées

| Candidat | Public / intégration | Catalogue et langues | Statut / limite |
|---|---|---|---|
| Bölüm (`https://github.com/srbinzaprimer/analiza`) | Projet public GitHub décrivant un catalogue alimenté par YouTube Data API, avec player YouTube officiel intégré et addon Stremio; liste manuelle de chaînes officielles. | Séries/épisodes d'éditeurs turcs; correspondance TMDB et versions officielles; sous-titres de la chaîne ou traduction automatique YouTube. Films turcs et couverture FR/AR/EN sur le même épisode non prouvés. | PARTIEL; piste prometteuse pour découverte de vidéos officielles, mais le dépôt dit que son module captions est non officiellement documenté. Aucun test dans l'interface, aucun déploiement d'addon, aucun résultat trilingue reproductible effectué. Le player YouTube officiel est distinct d'une autorisation générale à réutiliser le projet/catalogue. |
| DiziMagic (`https://dizimagic.com/`) | Catalogue public avec pages d'épisodes et bouton Play Now; aucune doc d'API/iframe publique ni permission trouvée. | Séries turques et épisodes listés; la page liste parfois English/Arabic/etc. Films turcs non établis dans l'échantillon observé. | LANGUES ANNONCÉES NON TESTÉES; aucune preuve d'intégration autorisée ou de sous-titres sélectionnables. Aucun lecteur ouvert. |
| Chaînes YouTube officielles des diffuseurs (piste publique, non agrégateur autonome) | Lecteur iframe YouTube officiellement disponible; intégration selon les règles YouTube. Projet Bölüm indique une sélection de chaînes vérifiées manuellement. | Séries turques disponibles selon chaîne/territoire; aucun catalogue unifié de films turcs trilingues démontré. Les observations de presse sur certains épisodes citent souvent uniquement les sous-titres turcs automatiques; traduction automatique varie par vidéo et ne vaut pas trois pistes natives. | PARTIEL; candidat à une étude d'API YouTube officielle, pas fournisseur déjà qualifié. Aucune campagne même épisode FR/AR/EN dans cette phase. |

Découverte négative: la recherche ciblée de catalogues publics, GitHub et APIs ouvertes n'a pas fait émerger de nouvel agrégateur turc disposant d'une autorisation publique claire d'embed et d'un player vérifié FR+AR+EN. Les listes SEO de sites de visionnage ne sont pas considérées comme preuve de droits ou d'intégration.

## Phase 4.4 disposition (2026-12-06 UTC)

The old Phase 4.3 strict *three languages on one episode* admission threshold is superseded by an any-one-of-FR/AR/EN threshold per exact movie or episode. This modifies the product's admission rule, not the evidence: no previous provider observations become qualifying proof as a result. The candidate set and rights findings remain unchanged. Publicly accessible pages/language menus are still not authorization; no provider was added. Current candidates with unestablished rights/integration remain non-production. Current discovery yielded zero providers with a sufficiently documented public, authorized integration and actual FR, AR, or EN subtitle rendering evidence on an exact Turkish title/episode.

## Phase 4.5 audit and empty-state diagnostic (2026-12-05)

Pipeline finding: the API's zero is a successful empty result, not a failed request or stale-cache symptom. `TURKISH_PROVIDER_CATALOG` is hard-coded to an empty array; there are 0 catalogue rows and therefore 0 eligible titles (0 films, 0 series), 0 integrated providers and 0 verified exact episodes/tracks. TMDB enrichment is not a discovery source in this endpoint. The page's poster requirement is a secondary display filter only and is not the root cause. The API now returns explicit row/eligibility/provider counts, and `/turkiye` distinguishes a request error from a successful but empty verified catalogue and from active filters producing no matches.

The Phase 4.5 public-source review was non-exhaustive: public listing/episode pages were observed on TurkishSerie, 3isk, Qeseh, Krmzy, LodyNet, DiziMagic, ShoofLive and AlooyTV, with TopCinema and the Bölüm project noted as discovery leads. These observations are not a complete listing census, do not establish reuse rights or exact-unit subtitle playback, and do not change the zero production-qualified count. 3isk terms expressly prohibit data extraction/republication; it is excluded. No player was opened and no subtitle/stream was tested or extracted. No records or invented counts were added. Synthetic tests cover the successful-empty API diagnostic; they are not real title evidence.

## Phase 4.6 candidate follow-up (2026-12-05 UTC)

See `docs/turkish-provider-implementation-report.md` for the detailed candidate matrix and evidence. DiziTurkish now publicly documents iframe URL patterns by series slug or TMDB + season + episode, but this does not itself establish underlying content rights. Its guide says subtitle languages vary by episode and that additional translations are prepared on demand. The page's “Translate” language menu and its advertised 445 series / 17,259 episode listings are not evidence of native/selectable FR/AR/EN tracks for a particular episode. A fetched Eşref Rüya S1E1 preview returned a player error (“video could not be loaded”); this was not an actual browser playback test. No terms or rights grant for Moveo embedding was found, so it is not activated.

3isk's public pages currently list Turkish titles and episode numbers, but previously reviewed 3isk terms prohibit extraction, republication, sublicensing/commercialization and public showing. No use is made of its listings. AlooyTV, CimaLight, LodyNet, Krmzy, Eseek and OscarTV did not yield verified public integration permission plus exact-unit track evidence in this pass. Community plugin code is not provider authorization. tabii is a licensed TRT service but its subscription and lack of a verified free public embed/API do not meet this phase's integration scope.

No provider passed the gates: integrated 0; eligible titles 0; films 0; series 0; verified episodes 0; confirmed FR/AR/EN tracks 0 each. The registry remains intentionally empty rather than being populated with unsupported rights/language assertions. No scraper or stream extraction was built. No browser/player test occurred; no claims of actual playback are made.
