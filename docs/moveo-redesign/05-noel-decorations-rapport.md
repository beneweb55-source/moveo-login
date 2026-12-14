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

## 9. Phase 3 — réalisme visuel & direction artistique des décorations

### 9.1 Inspection d'abord (avant toute correction)

Douze captures rapprochées (`scripts/qa-inspect.ts`, préfixe `s4-insp-`) ont été prises avant
tout travail, puis analysées. Défauts retenus :

| Élément | Défaut constaté (AVANT) |
| --- | --- |
| Pellicule-lumière | ampoules = points plats identiques, aucun matériau |
| Guirlande du pied de page | règle CSS + « points » en gradient : guirlande ligne+pastilles |
| Branches de sapin | trait blanc « givré », pas de vert, pas d'aiguilles |
| Corniche de neige | ruban blanc régulier, quasi plat, grain invisible |
| Ornaments suspendus | dessin au trait (line-art), pas de matière |
| Ruban cadeau | aplat rouge, pas de satin |
| Givre du hero | croisillons fragiles, effet dégradé |
| Neige en chute | points tous identiques, une seule taille |

### 9.2 Choix technique : SVG inline dessiné à la main

Pillow n'est pas disponible et le réseau sortant est limité : aucune texture raster
importable. Tous les visuels sont donc **dessinés dans le projet** (SVG + dégradés +
`feTurbulence` pour le grain), ce qui garantit l'originalité (aucun clipart, aucun emoji),
la netteté à tous les DPR et un poids quasi nul.

### 9.3 Refonte matière par matière (`components/seasonal/Deco.tsx`)

- **Ornaments suspendus** — 5 objets réels : boule laquée (dégradé + spéculaire + bouchon
  laiton), bobine de film (cerclage laiton, moyeu rouge, flocon posé), étoile dorée,
  ampoule verre ambré (filament + halo + nappe chaude au sol via `LightPool`), cloche
  (bande argentée, battant). Fils avec nœud laiton, balancement 5,8–7,6 s.
- **Pellicule-lumière** — fond papier photo (ciselures + dégradé + `box-shadow` inset),
  ampoules **goutte de verre** (radial chaud/rouge/givre + douille laiton `::before` +
  halos), masque de perforations conservé. La poudre de neige (`SnowDust`) est placée
  **hors** de l'élément masqué (wrapper `.mv-filmstrip-wrap`), sinon le masque la découpait.
- **Guirlande** (`GarlandLights`) — chaînette quadratique réelle (P0/C/P1) avec câble
  métallique + reflet + crochets laiton, 5 ampoules verre/laiton (radial + filament +
  reflet spéculaire + halo), mottes de neige posées sur le câble, éclairage séquencé
  (`g1..g5`, délais décalés). Nappes de lumière réduites au second cycle (blanc plat).
- **Corniche de neige** (`SnowEdge`) — masse calculée : courbe haute (attachement) et
  courbe basse **festonnée avec langues pendantes** indépendantes, dégradé blanc → bleu
  froid, creux intérieurs ombrés, grain `feTurbulence`, couronne lumineuse, ombre de
  contact, éclats. Hauteur CSS 52 px.
- **Sapin** (`FirSprig`) — 20 nœuds × 3 couches d'aiguilles courbes verts (3 verts par
  couche), tige dégradée, flocons posés ombrés, baies rouges sphériques + reflets,
  `feDropShadow`. Plus aucun trait blanc.
- **Ruban & nœud** — satin : reflet large + tissage `repeating-linear-gradient` + bords
  dorés + ombre portée des deux côtés ; nœud en SVG (boucles dégradées, plis, spéculaires).
- **Ticket** — grain de papier (tuile turbulence en data-URI), dorure sur l'étoile du talon,
  embossage.
- **Givre** — axes effilés dégradés + poussière + étoiles à 4 branches.
- **Marques de section** — étoiles bicolore or/blanc (data-URI), losange doré dégradé.

### 9.4 Neige (priorité du lot)

- **Chute** (`Snowfall`) réécrite : trois profondeurs — poussière lente lointaine
  (scintillement à peine perceptible), cristaux à 6 branches moyens (sprite dessiné une
  fois, rotation lente), gros flocons proches doux et flous (sprite radiaire), vitesses et
  amplitudes de balancement toutes différentes, aléa reproductible. Budget alpha contenu :
  les textes et affiches restent lisibles.
- **Corniche** : voir 9.3 (masse organique, deux courbes, langues, grain, ombrage).
- **Poudre** sur la pellicule : fine ligne de neige au-dessus de la bande, hors masque.
- **Neige posée** : mottes sur le câble de guirlande, flocons sur bobine/sapin/boule.

### 9.5 Cycles de correction (avant → après réels)

| Cycle | Captures | Corrections apportées |
| --- | --- | --- |
| AVANT | `s4-insp-*` | constat des défauts (9.1) |
| Après 1 | `s4-after1-*` | toutes les matières posées ; planche : nappes blanches de la guirlande trop visibles, corniche encore ruban, flocons du sapin plats |
| Après 2 | `s4-after2-*` | nappes de guirlande réduites (opacity .32, rx17), corniche : deux courbes indépendantes + ombrage intérieur, flocons du sapin en dégradé |
| Après 3 | `s4-after3-*` | corniche : hauteur 52 px, langues pendantes, grain renforcé (0.7), couronne ; capture « bobine » figée via `reducedMotion` (timeout dû au balancement) |

Planches contact finales : `qa/_sheet-A.png` (ornements, pellicule, corniche, bobine,
guirlande, sapin) et `qa/_sheet-B.png` (nœud, ticket, givre, corniche de pied, sapin
inline, mobile). Revue visuelle : chaque élément montre une matière identifiable, une
profondeur et une lumière ; aucune prohibition du brief n'est violée.

### 9.6 Performance & accessibilité

- Sprites de neige pré-rendus (3 canvases), sans `deviceAnimationFrame` coûteux ni DPR ;
  `pointer-events: none`, `aria-hidden` partout ; régénération du champ uniquement au
  redimensionnement (debounce 220 ms).
- `prefers-reduced-motion` : canvas neige figé sur une image statique, `animation: none`
  sur toutes les décorations (`@media (prefers-reduced-motion: reduce)` en fin de
  `globals.css`).
- Aucune nouvelle dépendance, aucun asset externe.

### 9.7 Portes (phase 3) — toutes vertes

`eslint` 0 · `tsc --noEmit` 0 · tests **720/720** · `next build` 0 · dev redémarré (HTTP 200).

### 9.8 Fichiers touchés (phase 3)

`components/seasonal/Deco.tsx` (refonte complète), `components/seasonal/Snowfall.tsx`
(3 profondeurs), `app/globals.css` (matières, mouvement réduit), `components/Footer.tsx`
(guirlande SVG), `scripts/qa-inspect.ts` (nouveau, + freeze reel), `scripts/_sheet.ts`
(planches contact), `docs/moveo-redesign/qa/s4-*` (AVANT/après).

## 10. Phase 4 — expérience immersive : bande-son, entrée automatique, univers narratif

### 10.1 Concept retenu

**« The December Movie Club »** — pendant tout décembre, Moveo devient un cinéma
magique : chaque soirée, une porte s'ouvre sur un film. Le concept irrigue deux
nouvelles pièces (calendrier + cadeau de minuit) et donne son nom à la identité
sonore, **Moveo Winter Radio**. Correction de mission appliquée : **aucun écran
d'entrée, aucun bouton « Commencer »** — l'expérience démarre dès l'ouverture.

### 10.2 Bande-son originale — `components/audio/winterSoundtrack.ts`

- **Composition générée en direct** par Web Audio : progression de 16 mesures en
  Fa majeur (phrase A puis phrase B), 66 BPM, boucle sans couture — l'horloge
  replanifie les mesures en permanence, la variation est déterministe par cycle
  (mulberry32) : jamais identique deux fois, jamais de reprise perceptible.
- **Cinq voix** : piano feutré (triangle + octave, filtre doux), celesta
  (partielle ×4, arpèges ténu), cordes (3 scies désaccordées, entrée 1 s),
  conterbasse (fondation), glockenspiel (partielles 2,76 / 5,4, accents rares),
  + souffle de cinéma (bruit filtré en montée) aux frontières de phrase.
- **Traitement** : réverbération à convolution (impulsion générée, 2,7 s),
  compression de sécurité, panoramique par voix, envois différenciés.
- **Licence** : composition et synthèse intégralement originales, générées dans
  le navigateur — **aucun fichier audio externe, aucun droit tiers à vérifier**.
  Pas de voix, pas de paroles, pas de mélodie empruntée.
- **Silence total garanti** : rien ne démarre sans la politique d'autoplay du
  navigateur ; aucun son imposé (le widget reste en « lecture » même si le
  contexte reste suspendu, sans blocage ni popup).

### 10.3 Entrée automatique & préférences (correction « zero entry buttons »)

1. Au chargement : tentative immédiate de `AudioContext.resume()` + fondu 2,6 s.
2. Refus du navigateur → état `blocked`, écoute du **premier geste naturel**
   (clic / touche) → démarrage discret, sans bouton musical particulier.
3. Garde-fou `setTimeout`1,4 s pour les navigateurs qui laissent `resume()`
   indéfiniment en suspens.
4. **Mémorisation** `moveo.audio.enabled` (défaut «1 ») + `moveo.audio.vol`
   (défaut0,5) : la pause du widget = désactivation persistée, respectée au
   rechargement et à la visite suivante ; la réactivation remet tout en route.
5. `visibilitychange` : suspend le contexte en arrière-plan (CPU/batterie),
   reprise en fondu au retour. Fermeture propre (`dispose`).
6. **Garde-film** : un `MutationObserver` surveille `video` / iframes
   (YouTube, Sibnet, Vimeo) — lecture détectée → sourdine0,6 s ; disparition →
   retour en1,4 s. La préférence n'est jamais modifiée par cette coupure.

### 10.4 Moveo Winter Radio — `components/audio/WinterRadio.tsx`

Pastille fixe (bas droite, z-90 sous les lecteurs vidéo) : lecture/pause,
mute + curseur de volume natifs (clavier, `aria-label` FR, `aria-pressed`),
titre de piste (« Neige sur pellicule » / « Snow on Film »), pastille « live »
et équaliseur4 barres (figés en `prefers-reduced-motion`). État piloté par
`useSyncExternalStore` — pas d'effet de rendu, aucun décalage d'hydration.
Montage unique dans `app/layout.tsx`, rendu seulement en saison.

### 10.5 Sound design (discret, intentionnel)

| Son | Déclencheur | Intention |
| --- | --- | --- |
| `chime` (signature) | premier démarrage de la piste, une fois par session | « tu entres dans l'univers Moveo » |
| `bell` | porte du jour du club | la soirée commence |
| `paper` (froissement) | ouverture du cadeau de minuit | le papier cadeau se déchire |
| `tick` | pincement d'ornement, porte déjà ouverte | micro-retour tactile |

Chaque son passe par un bus `sfx` lié au volume global, muet hors lecture.
Ambiance de cheminée **non retenue** : trop envahissante pour une session longue,
la discrétion prime (brief : « ne transforme pas le site en jeu vidéo »).

### 10.6 Interactions & surprises

- **Ornements suspendus** : clic/tap = « pincement » — oscillation physique
  amortie (rotate7,5° → -5,4° → …) + `tick`. Zone de clic réduite au svg
  (`pointer-events` réactivé localement), le hero reste cliquable ailleurs.
- **Guirlande du pied de page** : clic = vague d'allumage séquencée
  (`mv-gar-wave`, délais0,15 s par ampoule), sans son.
- **Cadeau de minuit** (footer) : paquet satiné + nœud ; ouverture = froissement
  de papier + billet de séance (ticket à grain, étoile dorée) tirant un film
  aléatoire du catalogue (jamais deux fois de suite), lien « Regarder ».
- **The December Movie Club** (`components/home/DecemberClub.tsx`) :24 portes
  de papier — jours passés entrouverts (affiche en w92), porte du jour cerclée
  d'or pulsante, portes à venir givrées (flocon, `disabled`, `aria-label`
  daté). Clic = clochette + porte qui pivote (`rotateY`) + panneau latéral
  collant avec affiche w342, métadonnées et CTA « Regarder ». Hors saison ou
  catalogue vide : la rubrique s'efface.

### 10.7 Tests — `scripts/qa-immersive.ts` (22/22)

Politique permissive : pas d'écran d'entrée · catalogue visible à la première
peinture · décorations + neige · autoplay → lecture · pause → `paused` +
`enabled=0` mémorisé · rechargement → désactivation respectée · réactivation
widget · volume0,73 persisté · navigation SPA sans rechargement → musique
conservée · retour accueil → reprise · `<video>` injecté → sourdine, retrait →
restauration · cadeau → billet · porte du jour → film révélé · portes à venir
inertes · zéro erreur JS · mobile (390×844) lecture + pause.

Politique stricte (refus déterministe de `resume()` via script d'init en
**chaîne littérale** — esbuild injecte `__name` dans les fonctions sérialisées,
 piège documenté) : pas de lecture forcée → `blocked` ; premier geste →
démarrage discret.

Captures : `qa/s4p4-{home,club,gift,radio,mobile}.jpg` + planche
`qa/_sheet-phase4.png`.

### 10.8 Portes (phase 4) — toutes vertes

`eslint` 0 · `tsc --noEmit` 0 · tests **720/720** · `next build` 0 ·
QA immersive **22/22** · dev redémarré (HTTP 200).

### 10.9 Fichiers touchés (phase 4)

`components/audio/winterSoundtrack.ts` (nouveau — moteur),
`components/audio/WinterRadio.tsx` (nouveau — widget),
`components/home/DecemberClub.tsx` (nouveau — calendrier),
`components/seasonal/MidnightGift.tsx` (nouveau — surprise),
`app/layout.tsx` (montage radio), `app/page.tsx` (montage club),
`components/Footer.tsx` (cadeau), `components/seasonal/Deco.tsx`
(pincement + vague), `app/globals.css` (radio, portes, cadeau,
interactions, mouvement réduit),
`scripts/qa-immersive.ts` + `scripts/qa-immersive-shots.ts` (nouveaux).

---

## 11. Phase 5 — récupération artistique (« MOVEO — CREATIVE ART DIRECTION RECOVERY »)

### 11.1 Diagnostic (vraie capture navigateur, closeups `qa/s5-diag-*`)

Ce qui criait « slop IA » une fois isolé au pixel près :

- **Éléments collés** : nœuds et rubans rouges identiques posés sur les
  affiches (aucun lien physique avec le décor), ornement de pellicule flottant,
  guirlande + ampoules « ligne + cercles ».
- **Effets répétitifs** : champ cristallin uniforme par-dessus tout le texte
  (bande, CTA, pied de page), champs d'étoiles qui clignotent (3 couches
  `mv-twinkle`), neige de bord en « trait blanc », marques génériques.
- **Aucune profondeur** : décorations en 2D plaquée, ni ombres cohérentes, ni
  matière identifiable, ni composition (tout réparti uniformément).

### 11.2 Récupération sélective (pas de reset global)

**Supprimé** (montages + CSS, par parseur de blocs à braces) :
`SnowEdge`, `GarlandLights`, `HangingOrnaments`, `FrostCorner`,
`FilmStripLights`, `ReelOrnament`, `GiftBow` (après remplacement),
champs d'étoiles `::after` de la bande et du voile hero + `.mv-stars`
(CTA, intro catalogue) + `mv-twinkle`, ruban `.mv-gift::before`,
marques d'étoiles d'en-tête (CSS seul).

**Conservé (délibéré)** : `FirSprig` (pied de page + séance), `TicketStub`,
les faisceaux coniques `.mv-seasonal-band::before`, l'index de section,
la radio, la fonctionnalité « cadeau » du trio, la gate saison.

### 11.3 Les trois concepts — et le choisi

- **A « The Last Cinema Before Christmas »** — la lumière est la matière :
  le dernier cinéma encore ouvert avant Noël. Faisceaux de projecteurs,
  poussière chaude qui danse dedans, enseigne qui s'allume une fois, givre
  sur la vitre du hall. Les objets disparaissent, la lumière raconte.
- **B « The Enchanted Winter Film Atelier »** — l'atelier de fabrication
  des films d'hiver : établis, bobines, outils, poussière de bois givrée.
- **C « A Christmas Film Journal »** — le journal de bord cinéphile de
  décembre : papier, coupures, marges, annotations manuscrites.

**Choix : A.** C'est le seul qui s'installe dans le cinéma *même* (le lieu
que Moveo est), au lieu d'y poser un décor de Noël par-dessus ; il transforme
l'existant (faisceaux déjà présents, hero, bande) plutôt que d'ajouter des
objets ; il offre le plus fort contraste richesse/vide (bande riche,
catalogue silencieux) et sa signature — *la lumière comme unique matériau* —
n'est pas reproductible par un générateur de landing page « Christmas
streaming website ».

### 11.4 Créé / réécrit (signature A)

- **`Snowfall` v3 — « la fenêtre du cinéma »** : trois bandes de profondeur
  (paneau r4–30 flou bord-biaisé, dérive r4–9, grain r1–2.4 dont 1/3 chaud),
  zéro cristal bitmap, zéro scintillement ; mobile2/4/8 ; statique en
  mouvement réduit ; ré-init au resize (220 ms).
- **`FrostPane` (nouveau)** — givre de vitre semé : cristallisation
  branchée déterministe (mulberry32, SVG `line` progressives + barbiches)
  qui pousse du coin haut-gauche du hero + texture photo `public/xmas/frost.jpg`
  (screen, masque elliptique). Aucune forme géométrique, jamais les mêmes
  branches.
- **Enseigne de bande** : allumage unique au chargement
  (`mv-sign-on`,2,6 s, une seule fois — pas de clignotement permanent),
  eyebrow mono ambre, halo rouge au repos.
- **Poussière chaude** :14 motes dans les faisceaux coniques existants
  (positions/durées/délais déterministes), plus de champ d'étoiles.
- **Étiquette kraft « OFFERT »** (trio) : papier `kraft.jpg`, trou perforé,
  ficelle, cachet de cire « M » — remplace les nœuds rouges. Le ruban
  vertical `.mv-gift::before` a disparu.
- **Portes du club → billets** : encoches perforées (mask radial composé
  à58 %), ligne de déchirure pointillée, microtexte mono « ENTRÉE / ADMIT
  ONE », pulse du jour en glow interne (l'ombre externe était masquée).
- **`TicketStub`** : encoches de perforation au droit du talon.
- **Cadeau de minuit → colis kraft** : papier `kraft.jpg`, ficelle en croix,
  cachet de cire ; la levière du couvercle est conservée, le cachet « se
  casse » à l'ouverture. `GiftBow` supprimé du code (plus monté nulle part).
- **Textures générées** : `public/xmas/kraft.jpg`, `public/xmas/frost.jpg`.

### 11.5 QA (captures réelles)

Planche `qa/_sheet-phase5.png` + closeups `qa/p5-{hero,frost-close,band,tag,doors,parcel,band-mobile}.jpg`.
Deux défauts vus en capture et corrigés : l'étiquette masquait la note ★ de
chaque carte (repositionnée sur l'affiche) ; les fixtures d'affiches
n'affichaient pas les titres (lookup du pathname `/t/p/…`).
Script : `scripts/_phase5-shots.ts` (filirable par nom d'écran).

### 11.6 Portes (phase 5) — toutes vertes

`eslint` 0 (repo entier) · `tsc --noEmit` 0 · tests **720/720** ·
`next build` 0 · QA immersive **22/22** · dev redémarré (HTTP 200).

### 11.7 Fichiers touchés (phase 5)

`components/seasonal/FrostPane.tsx` (nouveau),
`components/seasonal/Snowfall.tsx` (réécrit), `components/seasonal/Deco.tsx`
(élagage + suppression `GiftBow`), `components/seasonal/MidnightGift.tsx`
(colis kraft), `components/home/SeasonalNoel.tsx` (enseigne, poussière,
étiquettes), `components/home/DecemberClub.tsx` (microtexte billet),
`components/HeroBanner.tsx` (givre), `components/CTA.tsx`,
`components/CatalogPageIntro.tsx`, `components/DiscoveryRail.tsx`,
`components/Footer.tsx` (démontages), `app/globals.css` (récupération +
nouveaux styles), `scripts/qa-immersive.ts` (sélecteur décor),
`scripts/_phase5-shots.ts` (nouveau), `public/xmas/{kraft,frost}.jpg`.

**Statut §12 : travail NON commité — en attente d'autorisation.**

---

## 12. Détail de saison — bonnet de Père Noël sur le M du logo

### 12.1 Mesure réelle du M (pas de supposition)

`scripts/_logo-geometry.ts` (scan de pixels chromium sur `public/logo.png`,
2000×375) : **M = x[515..761] y[80..277]** → en fraction de l'image
**x 25,75 % → 38,05 %, y 21,33 % → 73,87 %**. Le M est rouge, le O suivant
est un bouton play — le bonnet ne doit donc pas déborder à droite (le cercle
commence à 38,15 % ; à la hauteur de la fourrure, l'arc n'apparaît qu'à
x≈811/2000, ce qui laisse la place).

### 12.2 Intégration

- **`components/seasonal/SantaHat.tsx`** (nouveau) : SVG original — velours
  dégradé (lumière haut-gauche), trois plis + reflet d'arête, fourrure à
  bords mouchetés et mèches sculptées (jamais un rectangle), pompon à
  contour irrégulier avec highlight et courbure d'ombre, ellipse d'ombre de
  contact floutée sous la fourrure. Ids de dégradés uniques via `useId`.
- **`components/Logo.tsx`** : une `.mv-logo-zone` calquée sur l'image
  contenue (`aspect-ratio:16/3`) — le bonnet est positionné en % du M
  mesuré (left 23,6 %, top −18,5 %, width 15,6 %), donc fidèle en desktop
  comme en mobile, net à toutes les résolutions (vectoriel), sans déformer
  le logo. Instances : en-tête (desktop + tiroir mobile) et pied de page.
- **Wordmarks texte** (login, register, forgot/reset-password,
  verify-email) : le M est enveloppé dans `.mv-wm` (inline-block) et le
  bonnet se pose dessus en % de cette boîte (left −13 %, top −27 %,
  width 126 %) — même accessoire, positionnement recalé sur la géométrie
  du texte.
- **Désactivation** : pur CSS sur `html.is-seasonal` (`.mv-logo-hat`,
  `.mv-wm-hat` en `display:none` hors saison) — aucun script, aucun état,
  aucune animation ; `pointer-events:none` pour ne jamais gêner la
  navigation ; `aria-hidden`.

### 12.3 QA (captures taille réelle)

`qa/hat-{header,header-full,header-mobile,footer,login,login-gradient}.jpg`
+ planches `qa/_sheet-hat*.jpg` : bonnet posé sur le M (fourrure en contact
du sommet, pompon à gauche dans le vide, M intégralement lisible), nav
intacte, mobile identique, pages d'auth coiffées, extinction hors saison
vérifiée (`display:none`), zéro erreur JS.

### 12.4 Portes — toutes vertes

`eslint` 0 · `tsc --noEmit` 0 · tests **720/720** · `next build` 0 ·
QA immersive **22/22** · dev relancé (HTTP 200).

### 12.5 Fichiers touchés

`components/seasonal/SantaHat.tsx` (nouveau), `components/Logo.tsx`,
`app/globals.css`, `app/{login,register,forgot-password,reset-password,verify-email}/page.tsx`,
`scripts/_logo-geometry.ts` + `scripts/_hat-shots.ts` (nouveaux),
captures `qa/hat-*`, `qa/_sheet-hat*`.

**Statut : travail NON commité — en attente d'autorisation.**

---

## 13. December Movie Club — « une visite, une porte, un film »

### 13.1 Concept retenu

La grille de24 portes, le panneau latéral et les répétitions d'affiches ont
été **supprimés**. Remplacés par une seule porte de bois et de laiton, une
seule alcôve éclairée, un seul film révélé par session de visite — puis un
état final éditorial après la porte24. Zéro bouton d'entrée : la surprise
se joue toute seule au chargement, sans jamais bloquer le reste du site.

### 13.2 Persistance (fiable, sans compte)

`components/seasonal/clubReveal.ts` :
- **localStorage `moveo.club.state`** `{next, history:[{d,id}]}` — progression
  durable, survit à la fermeture du navigateur ;
- **sessionStorage `moveo.club.session`** `{v, door}` — marque la session :
  un refresh (même onglet) ou une navigation interne ne débloque **jamais**
  une porte supplémentaire ; une session sans marqueur = une visite = **une**
  seule porte ;
- plan calculé **une fois par contexte JS** (garde module + microtask) :
  double effet React StrictMode et remontages sans effet ;
- plafond24 ; au-delà (ou catalogue épuisé avant24) → état final, **jamais**
  de redémarrage automatique ;
- film tiré du pool éligible **hors historique** (jamais de doublon), rebind
  propre si le catalogue change, `null` si plus rien n'est dispo (aucun film
  fabriqué) ; stockage indisponible → repli mémoire.

### 13.3 Composition & matière

- **La porte** : bois sombre (dégradés + grain vertical), galandage à la
  moulure dorée, plaque de laiton gravée (« DÉCEMBRE » + numéro en serif),
  poignée, dos plus sombre. Ouverture `rotateY(-84°)` sur charnière gauche
  (battant visible en perspective, jamais de débordement de colonne/mobile),
  arête libre qui accroche la lumière de l'alcôve.
- **L'alcôve** : lueur chaude interne (radial screen) + affiche TMDB réelle
  qui apparaît en fondu-échelle après l'ouverture.
- **Le billet** : information du film en billet de séance (talon ★, masque
  d'encoches, bruit papier, bord pointillé) — eyebrow mono ambre, titre en
  Instrument Serif, méta mono, CTA « Regarder » → `/movie/{id}`.
- **Progression discrète** : « PORTE 03 · SUR 24 » + filet or pleine largeur.
- **Porte24** : plaque en halo doré + eyebrow « Dernière porte · ce soir ».
- **Finale** : porte fermée plaque ★, texte éditorial (« Le club referme ses
  portes. ») + lien « Tout le programme de fêtes » — pas d'affiches, pas de
  redémarrage.
- **Détail végétal** : `FirSprig` (berries off) sous le billet.

### 13.4 Animation & accessibilité

Porte visible fermée ~420 ms → ouverture1,15 s (courbe amortie) → lueur à
0,3 s → affiche à0,5 s → billet à0,95 s. SFX « paper » unique, garanti par
le moteur audio (jamais avant un geste, jamais en lecture de film).
`prefers-reduced-motion` : état final immédiat, transitions neutralisées.

### 13.5 Validation réelle (navigateur, `scripts/_club-shots.ts`)

Scénarios joués et journalisés : visite1 (porte01, film A) · refresh (état +
film identiques, `next` inchangé) · navigation interne `/films` (état
inchangé) · visite2 (porte02, film B ≠ A) · visite3 (porte03, film C
distinct) · porte24 (seed `next:24` → révélation « Klaus », plaque dorée) ·
finale (seed `next:25` → texte final, aucun billet) · mouvement réduit
(ouverture instantanée) · mobile390×844. **Zéro erreur JS.**

Captures : `qa/club-{v1,v2,v3,refresh,door24,finale,rm,mobile}.jpg` +
planches `qa/_sheet-club*.jpg`.

### 13.6 Portes — toutes vertes

`eslint` 0 · `tsc --noEmit` 0 · tests **720/720** · `next build` 0 ·
QA immersive **22/22** (les2 contrôles club : « une porte s'ouvre, un film
révélé » + « refresh sans nouvelle porte ») · dev relancé (HTTP 200).

### 13.7 Fichiers touchés

`components/home/DecemberClub.tsx` (réécrit), `components/seasonal/clubReveal.ts`
(nouveau), `app/globals.css` (bloc club remplacé), `scripts/qa-immersive.ts`
+ `scripts/qa-immersive-shots.ts` (contrôles adaptés),
`scripts/_club-shots.ts` (nouveau), captures `qa/club-*`, `qa/_sheet-club*`.

---

## 14. Hero — « LESS TEXT · MORE CINEMA » (hierarchie & sobriete)

### Texte — chaque ligne passe la question « l'utilisateur en a-t-il besoin pour decider ? »
| Avant | Apres | Pourquoi |
|---|---|---|
| Label + date + `/` + type (`Film a la une / 2025-12-20 / Film`) | `● NOEL A L'AFFICHE` (point + label, sans date ni type) | la date et le type n'aident pas a choisir un film |
| Meta `Film · 1992 · ★ 6.8 · Comedy, Family` (4 infos + 2 separateurs de role) | `1992 — ★ 6.8 — Comedie · Famille` | le role « Film » est redondant avec l'image ; memes donnees, une seule ligne compacte |
| Synopsis long (3 lignes desktop, tronque en mobile) | **2 lignes desktop max / 1 phrase complete en mobile** | `shortSynopsis()` coupe **frontiere de phrase** (sinon de mot + `…`) — jamais au hasard : mobile = « …part a Miami pour Noël. » (phrase entiere, sens intact) ; desktop = les 2 phrases complettes (124c ≤ 130) |
| Loading = 3 lignes (label + titre + synopsis placeholders) | 1 ligne mono `Preparation du programme…` | pas de faux contenu qui se remplit |
| Fallback erreur = 3 lignes | Titre court + action | sobriete |
- **Conserves** (fonctionnalites, pas du remplissage) : le `greeting` profil (`AFTER MIDNIGHT`, couleur editable), les2 boutons `Regarder` / `Plus d'infos`, le kicker live.

### Image — le visuel reste le protagoniste
- Titre ramene a `clamp(2.7rem, 5.6vw, 5.4rem)` : expressif sans gigantisme, la colonne de texte n'ecrase plus le backdrop (le cote droit reste un champ clair pour l'affiche).
- Le texte se lit sur la zone sombre du gradient ; le synopsis tapote le titre fantome du backdrop mais reste parfaitement lisible (blanc sur noir profond).
- Mobile : genres masques (`sm:inline`), synopsis reduit a une phrase — **pas un mini-desktop**.

### Preuves (navigateur reel, `scripts/_hero-shots.ts`)
- Desktop1440x900 + mobile 390x844, audit DOM : hiarchie conforme, `synopsisLines:2` (desktop & mobile), `pageerrors: none`.
- Captures : `qa/hero-desktop.jpg`, `qa/hero-mobile.jpg`.

### Portes
eslint 0 · tsc 0 · tests 720/720 · build 0 · qa-immersive 22/22 (TOUS LES TESTS PASSENT).

**Changement :** `components/HeroBanner.tsx` (label, meta, synopsis court, fallbacks), `app/globals.css` (titre, clamp synopsis, meta, ligne de chargement), `scripts/_hero-shots.ts` (audit + captures). Non push — en attente de validation.

---

## 15. Retour complet des décorations (neige, flocons, ornements, guirlande)

La phase 5 avait allégé le décor (« la lumière comme matière ») en retirant
plusieurs pièces. Demande explicite : **remettre toutes les décorations**,
sans pour autant défaire la DA actuelle.

### Restauré (composants + CSS + montages)
| Pièce | Où |
|---|---|
| `<HangingOrnaments>` — 5 ornements suspendus (verre, laiton, étoile, cloche, bauble), interaction « pincement » + sfx discret | hero |
| `<FrostCorner className="mv-frost-hero">` | coin haut-gauche du hero |
| `<SnowEdge>` — corniche de neige festonnée | CTA, pied de page, bande « Séance de minuit » |
| `<GarlandLights>` + `.mv-garland` — chaînette + ampoules verre/laiton (interaction « vague ») | colonne logo du pied de page |
| `<FilmStripLights>` — pellicule photo + ampoules | nav « Le programme » |
| `<ReelOrnament>` — bobine de film | bande « Séance de minuit » |
| `<GiftBow>` — ruban satin | cartes seance, cadeau de minuit |
| champ d'étoiles `.mv-stars` + étoiles du voile hero (`html.is-seasonal .moveo-hero-veil::after`) | CTA, intro catalogue, hero |
| CSS associé (keyframes mv-sway/mv-pool/mv-pluck/mv-gar-wave/mv-twinkle…, breakpoints, `prefers-reduced-motion`) | globals.css |

### Neige renforcée
`Snowfall.tsx` : densité ×2,5 (desktop pane7 / drift16 / speck40 ; mobile 3/9/20),
alpha remontés (pane .06–.12, drift .12–.22, speck .28–.52) — la neige se **voit**
sans couvrir le catalogue. `prefers-reduced-motion` → image figée inchangée.

### Garde-fous préservés
- Tout reste conditionné à `is-seasonal` (1 déc. → 6 jan. ou MOVEO_SEASONAL) ;
- aucune réintroduction d'emoji/clipart (SVG originaux) ;
- la hiérarchie « moins de texte » du hero (§14) est intacte : les ornements
  vivent dans le champ sombre droit, jamais sur le titre ;
- zéro bouton d'entrée, aucune sonnerie permanente (le pincement d'ornement
  émet un `tick` discret uniquement au clic).

### Portes
eslint 0 · tsc 0 · tests 720/720 · build 0 · qa-immersive 22/22 ·
inventaire DOM : snow ✓ frostPane ✓ frost×2 ✓ fir×3 ✓ tickets×8 ✓ band ✓ club ✓
(`pageerrors: none`), captures `qa/deco-home.jpg`, `deco-mid.jpg`,
`deco-footer.jpg`, `deco-mobile.jpg`.
