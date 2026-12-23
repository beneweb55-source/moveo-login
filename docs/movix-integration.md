# Intégration de Movix dans Moveo

Source : [movixstream/MovixOpenSource](https://github.com/movixstream/MovixOpenSource) @ `9eb5b80`.

## ⚠️ Licence : à décider avant mise en production

Movix est publié sous **CC BY-NC 4.0** : réutilisation autorisée avec attribution,
**usage non commercial uniquement** (ni publicité, ni abonnement, ni vente).
Voir `lib/movix/NOTICE.md`. Sont concernés : `lib/movix/`, `tests/movix-*`,
`tests/seekThumbnailFixtures.ts`, les préréglages sonores de `lib/player/audioGraph.ts`,
et le lecteur `components/player/` qui reprend les comportements de Movix.

Non repris volontairement : extracteurs d'hébergeurs, proxys, contournement DRM,
scripts d'injection (`API/proxiesembed`, `extension/`, `userscript/`), serveurs et clés privés.

## Comment ça s'articule

`PlayerSurface` (pages film et série) choisit :

1. **Lecteur Moveo** quand une source autorisée existe (table `media_sources`) ou quand
   le spectateur ouvre son propre fichier ;
2. sinon le **sélecteur de serveurs existant** (`VideoPlayer`, inchangé).

Les lecteurs externes sont des iframes d'un autre domaine : **aucune** fonction ci-dessous
(sous-titres, vitesse, reprise à la seconde, raccourcis…) ne peut s'y appliquer.
Les fonctions du lecteur Moveo ne valent donc que pour les sources autorisées.

### Mise en service

```bash
npx tsx scripts/migrate-media-sources.ts      # crée media_sources (DATABASE_URL)
```

Ajouter une source (compte administrateur) : `POST /api/media-sources`

```json
{ "tmdbId": 10378, "mediaType": "movie", "url": "https://…/master.m3u8", "label": "VF",
  "audioLang": "fr",
  "subtitles": [{ "url": "https://…/fr.vtt", "language": "fr", "label": "Français" }],
  "segments": [{ "kind": "intro", "start": 30, "end": 95 }, { "kind": "credits", "start": 5400, "end": null }] }
```

Les URL doivent être en `https` (ou un chemin du site). HLS et sous-titres distants
exigent que leur serveur envoie les en-têtes CORS.

Page `/lecteur` : lecture d'un fichier local ou d'un lien direct, sans compte ni catalogue.

## Correspondance des fonctionnalités

Test : **N** = navigateur réel (`scripts/e2e/player.mjs`), **U** = test unitaire,
**—** = non testé. Stratégie : *copié* = module Movix tel quel ; *adapté* = comportement
ou valeurs repris et réécrits ; *Moveo* = existant conservé.

### Lecteur

| Fonction | Dans Movix | Avant dans Moveo | Stratégie | Test |
|---|---|---|---|---|
| Lecture HLS / MP4 / WebM | `components/HLSPlayer.tsx` | iframes ; `CustomVideoPlayer` inutilisé (supprimé) | adapté (`useHlsEngine`) | N |
| Tampon adaptatif | `utils/hlsBufferBudget` | — | copié | U |
| Choix de qualité + auto | `utils/hlsQuality` | — | copié | N |
| Pistes audio + mémoire | `hlsQuality`, `nativeAudioTracks` | — | copié | N (HLS) ; pistes natives Safari — |
| Erreurs : reprise, qualité inférieure | `HLSPlayer`, `hlsQuality` | — | adapté (`errorPolicy`) | U, N |
| Bascule de source en gardant la position | `HLSServerSelector`, `sourceAutoSelect` | changement de serveur sans position | adapté | N |
| Réseau dégradé (400 kbit/s) | — | — | — | N |
| Vitesse 0,5–2×, appui long 2× | `HLSPlayer` | — | adapté | N (vitesse), appui long — |
| Raccourcis clavier | `HLSPlayer` | — | adapté | N |
| Gestes tactiles (double-tap, verrou) | `HLSPlayer` | — | adapté | N (double-tap, émulation) |
| Timeline + aperçus d'images | `HLSSeekBar`, `services/seekThumbnails`, worker | — | copié (moteur) + adapté (barre) | U, N |
| Plein écran (conservé entre épisodes) | `utils/playerFullscreenPersistence` | — | adapté | N (plein écran), persistance — |
| Image dans l'image | `HLSPlayer` | — | adapté (API navigateur) | — |
| Amplification, préréglages sonores | `HLSPlayer` | — | adapté | N |
| Format d'image, boucle, infos du flux | `HLSPlayerSettingsPanel` | — | adapté | — |
| Écran allumé, commandes système (MediaSession) | `localPlaybackAwake` | — | adapté (API navigateur) | — |

### Sous-titres

| Fonction | Dans Movix | Avant dans Moveo | Stratégie | Test |
|---|---|---|---|---|
| Fichiers fournis avec la source | `useExternalSubtitles` | — | adapté | N |
| Pistes intégrées au flux HLS | `utils/embeddedSubtitles` | — | adapté (hls.js) | — |
| Pistes intégrées MP4/MKV, sous-titres image | `embeddedSubtitles`, `bitmapSubtitles` | — | **non repris** | — |
| Recherche en ligne film/épisode (fr, ar, en) | `services/subtitles` | `lib/subtitleEngine` (Wyzie) sans interface | Moveo + interface + proxy | message « non configurée » seulement : **résultats réels non testés** (clé `WYZIE_API_KEY` requise) |
| Import .srt / .vtt / .ass, encodages anciens | `utils/subtitleDelivery` | — | copié + ajout ASS et windows-1252/1256 | U, N |
| Décalage, mémorisé par vidéo | `utils/subtitlePreferences` | — | copié | U, N |
| Synchro automatique sur les voix | `useSubtitleAutoSync`, `services/subtitles/autoSync` | — | copié | U, N (voix synthétiques) |
| Taille, couleur, fond, contour, police, position | `subtitlePreferences`, `subtitleFontLoader` | — | copié (logique) + adapté (panneau) | U, N |
| Police personnelle, glisser pour placer, aperçu | `subtitleCustomFont`, `components/subtitles` | — | module copié, **pas d'interface** | U |
| Traduction automatique | `services/subtitles/translate` | désactivée | **non reprise** | — |

### Enchaînement et suivi

| Fonction | Dans Movix | Avant dans Moveo | Stratégie | Test |
|---|---|---|---|---|
| Reprise automatique, multi-appareils | `useWatchStatus`, `services/historyService` | historique ; position reçue des iframes | Moveo (`historyManager`) + `useResume` | U, N |
| Passer intro / résumé / générique | `useMediaSegments`, `SkipSegmentPrompt`, `skipSegmentPrefs` | — | préférences copiées ; segments saisis par source | U, N |
| Bases communautaires de segments (AniSkip…), votes, studio | `API/Mainapi/services/mediaSegments`, `SegmentStudio` | — | **non repris** | — |
| Épisode suivant, lecture auto | `UpNextPanel`, `nextContentPrefs` | boutons précédent/suivant | copié (seuils) + adapté (carte) | N |
| Sélecteur saison/épisode dans le lecteur | `HLSPlayer` | sélecteur sur la page | Moveo | — |
| Signaler un problème | — (signalements génériques) | table `reports` sans écriture | ajout (`/api/playback-reports`) | U, N |

### Pas encore intégré

| Domaine | Dans Movix | Dans Moveo aujourd'hui |
|---|---|---|
| WatchParty | `API/watchpartyAPI`, `useWatchParty`, `watchpartySync` | absent (le serveur Movix ne tourne pas sur Cloudflare Workers) |
| Chromecast, AirPlay | `utils/castUtils`, `HLSPlayer` | absent |
| Salle cinéma 3D, filtres d'image | `components/player/cinemaRoom3d` | absent |
| Recommandations personnalisées | `services/recommendationService` | `lib/recommendationScoring`, à comparer |
| Calendrier, alertes, notifications | `CalendarPage`, `AlertsPage`, `calendarService` | absent |
| Fiches détaillées, recherche, filtres | `components/details`, `pages/Search` | existant, à comparer |
| Listes partagées, collections, profils multiples | `pages/SharedList*`, `Collections`, `Profile*` | listes et profil simples |
| Historique enrichi, Wrapped, roulette, Top 10 | pages dédiées | historique simple |

Les lignes de ce dernier tableau n'ont été que localisées, pas analysées en détail.

## Tests

```bash
npm test                                   # unitaires, dont les tests Movix portés
python3 scripts/e2e/make_media.py          # médias synthétiques (ffmpeg)
node scripts/e2e/seed.cjs                  # base PostgreSQL LOCALE uniquement
node scripts/e2e/player.mjs                # application lancée sur :3000
```

Limites : Chromium headless seulement. **Safari/iOS, Firefox, appareils réels et le
runtime Cloudflare Workers n'ont pas été testés.** La base de test locale a demandé des
colonnes `users` (`is_banned`, `ban_reason`, `twitter_url`, `instagram_url`,
`website_url`) que `schema.sql` et les scripts d'initialisation exécutés ne créaient pas
(écart antérieur à cette intégration).
