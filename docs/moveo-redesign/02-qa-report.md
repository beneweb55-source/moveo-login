# MOVEO — Rapport de QA visuelle & livraison « LE PROGRAMME »

> Direction artistique : [`01-art-direction.md`](./01-art-direction.md)
> Date : 2026-12-11 · Branche : `arena/624eeebb-moveo-login`

## 1. Ce qui a été livré

### Direction artistique
Trois directions ont été étudiées (Movix, MIAW, MUBI + références dans `image-search/`),
une seule retenue : **« LE PROGRAMME »** — maison de cinéma numérique.
Encre noir chaud (#0C0B0A) alternant avec bandes papier ivoire (#F1ECE2),
vermillon unique (#E14425), serif éditorial *Instrument Serif*, grotesque
d'interface *Archivo Variable*, mono *IBM Plex Mono* pour les indices.
Rayon 4 px, gouttière `clamp(1.1rem, 4.2vw, 4rem)`, contenu max 1520 px.

### Pages & composants reconstruits
- **Accueil** (`app/page.tsx`) : hero « À l'affiche » → bande programme →
  sélection éditoriale papier (idx 00) → rayons indexés (01) → Top 10 en
  chiffres évidés (02) → mosaïque univers & sagas (03, tuile réalisateur
  spotlight) → rayons de niche → module Noël optionnel → invitation.
- **Catalogues** films/séries/animes/kdrama + intro éditoriale partagée.
- **Fiches** film/série/personne : hero photo, tags mono, synopsis, casting,
  joueur + panneau sources (logique intacte, habillage CSS uniquement).
- **Recherche**, **explore** (filtres + chip décennie cliquable),
  **Turquie** (habillage aligné, logique catalogue vérifié intacte),
  **profil / mot de passe / login / register / verify / banned**.
- **Navigation** (Header, DiscoveryRail), **Footer** éditorial, **Logo**.
- **Couche saisonnière** indépendante : classe `is-seasonal` sur `<html>`
  (1 déc. → 6 jan. ou `MOVEO_SEASONAL`), bande « Noël au programme » optionnelle,
  désactivable sans toucher à l'identité principale.

### Propreté anti-« AI-slop » (vérifié par grep)
| Motif | Résidus |
|---|---|
| `radial-gradient` (TSX) | **0** (5 vignettes auth remplacées par un voile linéaire) |
| `purple-*` | **0** |
| `#E50914` / `bg-[#0A0A0A]` | **0** |
| `red-*` / `rose-*` hors palette | reteintés via `@theme` → vermillon MOVEO (voir `app/globals.css`) |

## 2. QA méthodologie (sandbox sans clé TMDB ni réseau sortant)

- **Fixtures dev** : `lib/tmdb-fixtures.ts` (titres, années, notes, synopsis
  **réels** ; identifiants TMDB réels quand fiables) servi par
  `app/api/tmdb-proxy/route.ts` **uniquement si `MOVEO_FIXTURES=1`**
  (`.env.local`, gitignored — absent de production). Couvre
  configuration, genres, trending, discover (genres/langues/décennies/
  mots-clés/réalisateur), search, détails, saisons, personnes, collections.
- **Captures** : `scripts/qa-screenshots.ts` (playwright-core +
  @sparticuz/chromium) — 12 pages en 1440×900 et 390×844, images
  TMDB interceptées → placeholders SVG déterministes portant les vrais
  titres. Sortie : `docs/moveo-redesign/qa/*.jpg` + `report.json`.
- **Contact sheet avant/après** : `scripts/qa-contact-sheet.ts` →
  [`qa/contact-sheet.jpg`](./qa/contact-sheet.jpg) (6 paires :
  accueil, films, fiche film, recherche, séries, fiche série).

## 3. Portes de contrôle (toutes exécutées sur cette branche)

| Commande | Résultat |
|---|---|
| `npx tsc --noEmit` | **0 erreur** |
| `npm run lint` | **0 problème** |
| `npm test` | **720 tests, 720 pass, 0 fail** |
| `npm run build` | **exit 0** (toutes routes compilées) |
| QA console (12 pages) | **12/12 sans erreur applicative** — restent uniquement des erreurs d'environnement : `401` auth, `500` `/api/ping|settings|admin` (pas de `DATABASE_URL`), échec réseau externe (`sibnet`, YouTube) attendu en sandbox |

Vérifications structurelles supplémentaires (DOM + styles calculés, chromium) :
- mosaïque = 12 cellules exactes (5 sagas + 4 décennies, tuile 2×2) → aucun trou ;
- chip décennie : affiché avec `?from=&to=`, retrait = URL nettoyée + refetch ;
- mobile 390 px : **0 px de débordement horizontal** sur accueil/film/films/explore/Turquie ;
- Turquie : h1 Instrument Serif 72 px, aucun dégradé de texte, rayons 3-4 px, accent #E14425 ;
- panneau sources : rendu conforme (œillet mono, panneau plat, bouton pilule) ;
- fixtures : bornes de dates vérifiées (90s → 1991-1997 uniquement).

## 4. Captures finales (`docs/moveo-redesign/qa/`)

`home.jpg` · `home-full.jpg` · `home-mobile.jpg` · `films.jpg` · `series.jpg` ·
`animes.jpg` · `movie-detail.jpg` · `movie-detail-full.jpg` ·
`movie-detail-mobile.jpg` · `tv-detail.jpg` · `explore-90s.jpg` ·
`search.jpg` · `turkiye.jpg` · `login.jpg` · `contact-sheet.jpg` · `report.json`

Anciennes captures (design précédent) : `docs/visual-qa/`.

## 5. Corrections de bugs rencontrées en route

1. `/configuration` absente des fixtures → 500 en boucle sur chaque page (corrigé).
2. Paramètre `path=` non accepté par la branche fixtures (corrigé).
3. Pool discover vide selon le profil-hôte → hero/rayons vides (filet ajouté).
4. Login : backdrop envoyé en chemin brut → 404 sur l'origine propre
   (URL TMDB complète désormais).
5. `SeasonalNoel` : `setState` synchron dans un effet → `useSyncExternalStore`
   sur la classe `is-seasonal` (lint propre, réagit aux bascules).
6. Code mort supprimé : `components/FeaturedGrid.tsx`,
   `components/DetailsBanner.tsx` (aucun import dans aucune route/test).

## 6. Points restants / limites connues

- **Pas de `DATABASE_URL` en sandbox** : login réel, profil, liste,
  sections épinglées, catalogue Turquie réel non testables ici — comportement
  non modifié, à revérifier en environnement avec base.
- **Vercel** : app connectée mais OFF — à activer avant tout déploiement ;
  `MOVEO_FIXTURES` n'existe pas côté prod (branche fixtures inerte).
- Éléments non revus en pixels mais non modifiés : admin (interne),
  `app/my-list`, `verify-email`, `banned` (habillage palette via `@theme` seul).
- Les captures `docs/visual-qa/*-before` datent d'une exécution sans clé
  TMDB : la colonne « avant » du contact sheet montre surtout des états
  d'erreur — c'était l'état réel du produit avant refonte.
- `tsconfig.tsbuildinfo` suivi par le dépôt : mis à jour par les builds.
