# 05 · Rapport phase 2 — Décorations « CINÉMA × NOËL » et rubrique « LA SÉANCE DE MINUIT »

> Branche `arena/624eeebb-moveo-login` · décembre 2026
> Couche décorative ajoutée **par-dessus** la refonte validée « CINÉMA DE MINUIT »
> (PR #15, `main` = `c02ac9b`). Aucune structure, navigation, fonctionnalité
> ni règle de la phase 1 n'ont été modifiées.

## 1. Intention

Faire de MOVEO un site qu'on **reconnaît aux fêtes** : cinéma + magie de
Noël + soirées d'hiver + lumières chaudes + cadeaux + artisanat + neige +
salles décorées. Chaque décor a une place, une raison d'être, une hiérarchie —
le tout reste **MOVEO**, pas un thème téléchargé.

## 2. Ce qui a été ajouté

### 2.1 Nouvelle bibliothèque de composants — `components/seasonal/Deco.tsx`

Huit décorations SVG originales + le hook `useSeasonal()` (lecture
`useSyncExternalStore` sur `html.is-seasonal` — se montent et se démontent
seules avec la saison) :

| Composant | Rôle | Niveau |
|---|---|---|
| `HangingOrnaments` | 4 ornements suspendus du hero (bobine, étoile, ampoule, cloche) sur fil, balançoire lente | primaire |
| `FilmStripLights` | Bandeau perforé type pellicule + 24 ampoules variées (or / rouge / givre) sous l'en-tête, sur « Le programme » | primaire |
| `SnowEdge` | Corniche de neige en festons (SVG unifié, bords hauts de sections) | secondaire |
| `FirSprig` | Branche de sapin givrée à baies rouges (vert = givre, jamais vert saturé) | secondaire |
| `ReelOrnament` | Bobine dorée suspendue (coin de la grande séance) | secondaire |
| `GiftBow` | Nœud de ruban rouge cerclé d'or | secondaire |
| `TicketStub` | Ticket de séance en pointillés (libellés fr/en) | secondaire |
| `FrostCorner` | Coin de givre — détail caché du hero | micro |

Palette : or `#e8a33d`, givre `#eef2f8`, rouge `#e50914` / `#c40710`,
**zéro vert saturé, zéro emoji, zéro clipart**.

### 2.2 Montages existants (relooking léger uniquement)

- **Hero** (`HeroBanner`) : ornements suspendus + coin de givre.
- **Bande programme** (`DiscoveryRail`) : pellicule-lumière en tête.
- **Pied de page** (`Footer`) : corniche de neige, guirlande passée de 3 à
  **5 ampoules variées** (rond / goutte / losange, allumage en séquence,
  scintillement déphasé), branche de sapin givrée près de « Le programme
  continue. », halo chaud + étoile rouge sur les titres de colonnes.
- **CTA** : corniche de neige en tête.
- **Marques d'en-tête (systémiques, CSS only)** : petit losange doré après
  le numéro de section, losange d'or au centre des filets — sous
  `html.is-seasonal` uniquement.

### 2.3 Rubrique de fêtes — `components/home/SeasonalNoel.tsx`

**« LA SÉANCE DE MINUIT »** (titre original, personnalité éditoriale) :

- Bandeau : surtitre « Noël chez Moveo · 24 déc. → 6 jan. », titre sérif
  avec *DE MINUIT* en italique doré, chapô, **ticket Hall 01 · 24 déc ·
  00:30**, bobine suspendue, faisceaux de projecteurs (CSS conic-gradient),
  corniche de neige.
- **Trois films-offerts en ruban** : ruban vertical fin cerclé d'or +
  nœud posé sur le bord haut, note « Ordre du soir · N° 0X », étoile de
  note réelle, note éditoriale tournante. Survole : le nœud grandit
  légèrement.
- **Sous-rubriques réelles** (dérivées des titres TMDB chargés, jamais
  inventées) : *Les hors-séance*, *Le programme des petits matins*,
  *Coffrets à ouvrir* — listes à points de conduite + notes réelles ;
  grille adaptative (1 / 2 / 3 colonnes selon le nombre de rubriques
  réellement disponibles).
- Pied : « Tout le programme de fêtes » + « séance suivante : demain 00:30 ».
- Données : recherche mots-clés TMDB « noël » / `christmas` → discover —
  **si TMDB ne répond pas, le module s'efface** (aucune sélection fabriquée).

### 2.4 Neige — `components/seasonal/Snowfall.tsx`

Trois formes et trois vitesses : rondelettes (62 %), étoiles à six branches
qui scintillent doucement (24 %), **motes dorées** lentes — poussière de
projecteur (14 %). `prefers-reduced-motion` : champ statique.

### 2.5 CSS — `app/globals.css` (bloc « Décorations CINÉMA × NOËL »)

Balancements (`transform`/`opacity` uniquement), allumage progressif des
ampoules, masque de pellicule en data-URI SVG, rubans de cadeau,
marques d'en-tête, faisceaux, halos du pied de page — **toutes les règles
découpeées sous `is-seasonal`** : hors saison, le site est identique à la
phase 1.

## 3. Désactivation (après les fêtes)

- Suppression de `is-seasonal` sur `<html>` (décision serveur : 1 déc → 6 jan)
  ou `MOVEO_SEASONAL=0` en environnement — **aucune autre modification
  nécessaire** : ornements, neige, guirlande, ticket, rubans, sapins et
  marques d'or disparaissent, la refonte « CINÉMA DE MINUIT » reste intacte.

## 4. Animations & accessibilité

- Tout est `transform` / `opacity` / `filter: brightness` (pas de layout
  thrash) ; balancements lents (6–8 s), scintillements déphasés, neige à
  vitesses variées.
- `prefers-reduced-motion: reduce` : neige figée, aucune animation forcée.
- Décorations en `aria-hidden` / `pointer-events: none` ; aucun texte,
  bouton ou affiche n'est masqué (largeur du ruban : 12 px au centre des
  cartes-offertes uniquement).
- Rien d'interactif n'a été déplacé : grilles, rails, lecteurs, auth,
  navigations et structure de page inchangés.

## 5. QA effectuée (vraie capture navigateur)

Nouveau harnais `scripts/qa-seasonal.ts` (10 cibles, fr-FR, intercepteur
d'affiches TMDB) → `docs/moveo-redesign/qa/s2d-*.jpg` :
hero, bande programme, édito, séance, rubriques, pied de page, films —
desktop 1440 et mobile 390.

Méthode complémentaire (lectures d'image peu fiables en chaîne) :

- **Sondes DOM** : 4 ornements (2 en mobile), 24 ampoules de pellicule,
  5 ampoules de guirlande, 3 nœuds de ruban (largeur ::before = 12 px),
  ticket, bobine, sapin du pied, 3 corniches de neige aux bons endroits,
  rubrique adaptative (1 colonne / 768 px avec le jeu de données actuel),
  **`overflow-x = 0` en desktop comme en mobile**.
- **Analyse pigmentaire des JPEG** : bandes de neige uniques (jamais
  doublées — un doublon bande/CTA observé en cours de route a été corrigé
  en retirant la corniche basse de la séance), pixels rouges (rubans) et
  dorés (titre, bobine, nœuds) bien présents sur la séance.

Itérations corrigées en cours de route : croix de ruban trop lourde →
ruban vertical + nœud ; neige doublée bande/CTA → corniche basse retirée ;
grille de rubriques vide sur 3 colonnes → colonnes adaptatives ;
ancrages de captures qui dérivent pendant le chargement → double
ancrage après stabilisation du contenu.

## 6. Portes de validation (toutes vertes)

| Porte | Résultat |
|---|---|
| `eslint .` | 0 |
| `tsc --noEmit` | 0 |
| Tests | **720 / 720** |
| `next build` | 0 |

Erreurs console QA : uniquement les attendues en environnement (401 auth,
500 `/api/ping|settings|admin`, réseau sibnet/YouTube, TMDB 404 avec
fixtures).

## 7. Fichiers touchés

- **Ajoutés** : `components/seasonal/Deco.tsx`, `scripts/qa-seasonal.ts`,
  `docs/moveo-redesign/05-noel-decorations-rapport.md`,
  `docs/moveo-redesign/qa/s2d-*.jpg` (10).
- **Modifiés** : `app/globals.css`, `components/HeroBanner.tsx`,
  `components/DiscoveryRail.tsx`, `components/Footer.tsx`,
  `components/CTA.tsx`, `components/home/SeasonalNoel.tsx`,
  `components/seasonal/Snowfall.tsx`.
- **Inchangés** : Header, lecteurs, auth, profils, catalogues, admin,
  API, modèles, tests (720 inchangés).

---

## 8. Suite — mise en avant des films de Noël (décision « tout combiner »)

Après livraison, demande d'aller plus loin : **hero de Noël + rail en haut +
séance remontée** — impact maximal, en veillant à ne pas noyer la page.

### 8.1 Nouveau : catalog partagé `components/seasonal/useChristmasCatalog.ts`

- Source **unique** pour le hero, la séance et le rail : recherche de
  mots-clés TMDB réels → discover (popularité, votes ≥ 40, dates passées),
  **cache par langue pour la session** (une seule paire de requêtes pour
  toute la page ; le hero consomme le même cache que la rubrique).
- Repli gracieux : catalogue vide ⇒ hero sur le flux normal, rail et séance
  s'effacent — jamais de titre fabriqué.
- `useSeasonal()`/`is-seasonal` : hors saison, aucune requête, aucun rendu.

### 8.2 Hero de Noël (`components/HeroBanner.tsx`)

- En saison, la une est **un film de Noël du catalogue** (repli sur le flux
  normal si le catalogue est vide ; un éventuel `hero_movie` d'admin reste
  prioritaire).
- Kicker : « **NOËL À L'AFFICHE** » (EN : *Christmas now showing*).
- Captures : « Maman, j'ai encore raté l'avion ! » (1992, ★6.8) en vedette,
  ornements + pellicule déjà en place.

### 8.3 Rail « Films de Noël » (`components/home/ChristmasRail.tsx`)

- Juste après la séance : le composant `Carousel` de la maison **sans index**
  (aucune numérotation éditoriale déplacée — l'édito reste « 00 »), titre +
  sous-titre italique + filet à losange d'or + « Tout voir ».
- Données : même catalog partagé (6 titres réels en fixtures : Home Alone 1
  et 2, Super Noël, Ce Noël-là, Red One, Klaus ;20 en production).

### 8.4 Ordre de la page (avant → après)

| Avant | Après (saison) |
|---|---|
| hero → programme → reprise → édito(00) → rails(01–07) → **séance** → CTA | hero (**film de Noël**) → programme (pellicule) → **séance** (2e temps) → **rail Films de Noël** → reprise → édito(00) → rails → CTA |

Hors saison : ni séance ni rail ni hero de Noël — ordre identique à la
phase 1 (les deux composants rendent `null`).

### 8.5 QA de la suite

- Captures `qa/s3-*.jpg` (11) : hero (« NOËL À L'AFFICHE » + titre de Noël),
  bande (neige collée à la pellicule), séance, rail, rubriques, pied, mobile.
- Sondes DOM : hero = film de Noël, kicker FR, **ordre programme → séance →
  rail → édito** (838 → 917 → 2009 → 2730 px), rail = 6 cartes, sans index,
  `overflow-x = 0`.
- Élément capture du rail :1440×502, en-tête + 6 colonnes d'affiches +
  lignes de métadonnées (vérifié par grille de luminance).
- Console : uniquement le bruit attendu en dev (401/500, images TMDB sans
  interception dans les sondes brutes).

### 8.6 Portes (suite)

eslint 0 · tsc 0 · **720/720 tests** · `next build` 0.
