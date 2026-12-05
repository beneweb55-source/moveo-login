# Recherche et audit des fournisseurs francophones — Phase 3.1

Date de consultation : 2026-12-05. Les descriptions de catalogue et de langue d'un opérateur sont des déclarations du site, pas une preuve de licence. Ce rapport sépare les capacités techniques publiquement décrites des autorisations de distribution, qui n'ont pu être établies pour les agrégateurs tiers examinés.

## Synthèse / classement

- **Catégorie A — agrégateur avec endpoints/API documentés** : Frembed (déjà intégré); Vidzy (documentation/API publique découverte, non intégré); FRVIDEOSRC (embeds documentés, non intégré); WWEmbed (API/embed documentés, non intégré).
- **Catégorie B — lecteur francophone** : VF-PLAYER (embed TMDB annoncé, non intégré).
- **Catégorie C — communautaire/catalogue** : CloudStream French-Stream/Movix et add-on Stremio French Stream Public. Ni l'un ni l'autre n'est un iframe player fourni à Moveo.
- **Catégorie D — pistes non intégrables** : les sites/labels French Stream, Movix, Wiflix, PapaDuStream, VoirSeries, HDSS, Sokroflix, VFStreaming, Novaflix, Filmstoon, K-Streaming, Choupox et Vostfree lorsqu'il n'existe pas d'API d'intégration autorisée et vérifiable. Aucun scraper/résolveur n'a été ajouté.

Le mot « API » décrit une interface technique, pas une autorisation des droits audiovisuels. Les pages publiques examinées de plusieurs candidats parlent de scraping, de sources tierces ou de liens de téléchargement; aucune preuve de licences de distribution du catalogue n'a été trouvée. En vertu de la condition d'activation demandée, aucun nouveau lecteur de ces services n'est mis en production dans cette phase. Un accord écrit/licence vérifiable est nécessaire pour aller plus loin.

## Inventaire des candidats ciblés

| Nom | Classe / état | Films / séries / anime | API, ID et langues indiqués par les sources publiques | Décision Moveo |
|---|---|---|---|---|
| FRVIDEOSRC | A — candidat technique, non intégré | Films et séries, lecteur standard + custom | Page décrit `/movie/{id}`, `/serial/{id}`, `/custom/movie/{id}`, `/custom/serial/{id}/{season}/{episode}` et des hébergeurs; texte de la page se contredit sur IMDb/TMDB et ne documente pas de réponse JSON de disponibilité/langue | Non intégré : pas de schéma/API de disponibilité vérifié; droits de distribution non établis; la page décrit aussi téléchargements et hébergeurs tiers. Sources : [site/docs](https://frvideosrc.co/) |
| Frembed | A — déjà intégré; API disponibilité ajoutée | Films, séries par épisode, animés selon type | API officielle JSON, TMDB ou IMDb; `/api/domain`; `/api/public/v1/movies/{id}`; `/api/public/v1/tv/{id}?sa=&epi=`. Champs `version`: `French`, `TrueFrench`, `VostFR`, `VF`, `VOSTFR`, `VF_VOSTFR` documentés. Domaine courant obtenu depuis `/api/domain` | Conservation; API de disponibilité/langue ajoutée au normaliseur pour titre/épisode. Domaine reste le host existant `frembed.rest`; le resolver ne suit pas de host dynamique non allowlisté. Les droits du catalogue restent non établis. Sources : [API docs](https://frembed.rest/api-docs), [domain API](https://frembed.rest/api/domain) |
| Moviez | A — déjà intégré | Film et série | `/api/check/{tmdbId}`, `languages`; sample officiel `multi` observé (pas une preuve VF) | Préservé; `multi` reste non confirmé comme français |
| Vidzy | A — candidat technique, non intégré | Film et série annoncés | Documentation publique : `/api/{tmdbId}`, `/movie/{tmdbId}`, `/serie/{tmdbId}/{season}/{episode}`; exemple API public contient `languages:["vf"]` et embed `vidzy.org/movie/{id}` | Candidate valide pour la technique, pas activée: aucun droit/licence vérifiable trouvé; iframe de démo déclenche une demande « disable adblock / allow pop-ups » et une limite/upgrade premium, risques UX/sécurité. API sample consulté mais aucun film nouvellement intégré. Sources : [API docs](https://api.vidzy.org/) |
| AniCloud | A — déjà intégré | Film, série et anime | Embed et API d'épisode; JSON réellement documenté `available`, `vf:{available,playerCount}`, `vo:{available,playerCount}` | Préservé; parseur testé et compteur de lecteurs affiché |
| Nyxora | A — déjà intégré | Film, série/anime | TMDB URL; VF auto prioritaire annoncée, pas de confirmation API titre/épisode dans docs examinées | Préservé; badge reste VF PRIORITAIRE, jamais FRANÇAIS sans signal par titre |
| VidRift | B — déjà intégré | Film/TV/anime | Embed avec sous-titres et serveurs annoncés, sans endpoint public de disponibilité/langue trouvé | Préservé; aucune déduction de VF depuis les sous-titres |
| Viduki | B — déjà intégré | Films et TV | Quatre chemins d'embed; événement `viduki:all-servers-failed` documenté | Préservé; handler garde validation d'origine/payload/content |
| VF-PLAYER | B — candidat lecteur, non intégré | Site annonce films TMDB VF; aucun endpoint série n'a été établi dans la page consultée | `/player?tmdb={id}` affiché; aucune API de disponibilité/langue détaillée | Non intégré : déclaration VF auto-publiée non vérifiée titre par titre, droits non établis, pas de documentation d'API/catalogue suffisante. Source : [site](https://player.vfstream.eu.cc/) |
| WWEmbed | A/B — candidat technique non intégré | Film/TV, endpoints utilisent `ww-movie-{tmdb}` / `ww-tv-{tmdb}-s{season}-e{episode}` | Docs décrivent `/api/v1/streaming/{ww_id}` et pages de téléchargement, mais aucune confirmation audio FR par contenu | Non intégré : droits non établis; documentation montre aussi download et catalogue multi-catégorie. Source : [docs](https://wwembed.wavewatch.cc/docs) |

### Éléments réels consultés

Avec les identifiants d'exemple explicitement utilisés par la documentation ou la page officielle (pas inventés par Moveo) :

- Frembed `/api/public/v1/movies/27205` renvoie Inception, `version: TrueFrench`, et un `link` Frembed.
- Frembed `/api/public/v1/tv/1396?sa=1&epi=1` renvoie Breaking Bad S1E1, `version: VF`.
- Frembed `/api/domain` annonce `frembed.rest`, `status: active` lors de la consultation.
- Vidzy `/api/35` renvoie « Les Simpson, le film », `available:true`, `languages:["vf"]`, et `/movie/35`.
- Ces requêtes sont une lecture ponctuelle des endpoints publics via la consultation de page, non un benchmark client navigateur, non une vérification de lecture, et ne prouvent aucun droit de distribution.

## Sources communautaires

| Projet | Nature vérifiée | Pourquoi pas un player Moveo |
|---|---|---|
| [Nikola17/cloudstream-frenchstream](https://github.com/Nikola17/cloudstream-frenchstream) | Dépôt CloudStream actif au moment de la consultation; contient providers Android/Kotlin FrenchStream, Movix, FrenchManga; documentation décrit choix VF/VOSTFR et dépendances de domaines changeants | Add-on/plugin CloudStream, pas une API publique stable ni une iframe contractuelle. README/code documente des résolveurs d'hébergeurs et scraping/résolution de liens. Ne pas exécuter/importer ces techniques dans Moveo. |
| [French Stream Public manifest](https://addon-stremio-fs-public.stremio-fs-public.workers.dev/manifest.json) | Manifest réellement consulté : resources `catalog` et `meta`, types movie/series, prefixes `tt` et `fs:`; exige une clé TMDB pour config avancée | Ce manifest expose catalogue/métadonnées, pas une ressource stream; n'est pas un player/embed. Usage des catalogues ne permet pas de conclure à des droits ni à une piste audio. |
| [Aerya Docker fork](https://github.com/Aerya/Stremio-French-Stream-Docker) | Projet archivé le 7 juillet 2026 selon GitHub | Statut archivé et extension Stremio non player iframe; pas retenu. |

## Autres pistes demandées

| Nom | État de recherche | Décision |
|---|---|---|
| French Stream | Plusieurs miroirs/identités et projets communautaires; le dépôt CloudStream est distinct du site. Aucun contrat d'intégration/licence ni API player stable établie. | Catégorie D, pas de scraping ni de miroir |
| Movix | Dépôt CloudStream documente une app/API interne changeant de domaines et résolveurs; pas de docs publiques stables pour un intégrateur tiers. | Catégorie C/D, pas de reverse engineering d'app ni de proxy |
| Wiflix | Les résultats disponibles décrivent sites/mirrors, pas API officielle avec intégration autorisée. | D |
| PapaDuStream | Site orienté séries; aucune API officielle d'embed documentée trouvée. Recherches remontent des miroirs/risques d'absence de droits. | D |
| VoirSeries | Sites de catalogue streaming décrivent des hébergeurs externes, pas une API publique autorisée. | D |
| HDSS | Aucun endpoint officiel de player/API identifié; sites homonymes/mirrors rendent l'identité incertaine. | D |
| Sokroflix | Catalogue francophone de streaming trouvé, pas d'API/documentation; aucune autorisation établie. | D |
| VFStreaming | Résultats principalement sites/blogs historiques, pas d'API d'intégration valide. | D |
| Novaflix | Résultats mélangent applications TMDB, démos et sites de streaming; aucune API autorisée et stable identifiée. | D |
| Filmstoon | Pas d'API/documentation officielle d'intégration vérifiée dans cette recherche. | D |
| K-Streaming | Site/piste de découverte, pas d'API officielle trouvée; source actuelle non validée. | D |
| Choupox | Résultats contradictoires sur état actuel, pas d'API documentée; clones/domaines confus. | D |
| Vostfree | Anime VF/VOSTFR annoncé mais aucun API player officielle documentée; résultats historiques et miroirs. | D |

« D » signifie non intégrable sur les preuves accessibles à cette date, pas nécessairement service fermé. Aucun endpoint n'a été deviné ni ajouté pour ces noms.

## Nouvelle piste découverte — choix

Vidzy est le candidat supplémentaire le plus utile techniquement parmi ceux découverts: API TMDB, disponibilité JSON et liste de langue déclarée. Il n'est pas ajouté au registre tant que les droits et conditions de distribution du catalogue ne sont pas établis. Les options de découverte légale à étudier pour la disponibilité régionale sont TMDB Watch Providers / services licenciés; ils fournissent des offres et liens sortants plutôt que des iframes, donc ne rentrent pas dans le registre des players sans un contrat/SDK autorisé. Les APIs commercialisées explicitement pour œuvres domaine public/licence ouverte peuvent être étudiées séparément, mais ne ciblent pas spécifiquement le catalogue VF de Moveo.
