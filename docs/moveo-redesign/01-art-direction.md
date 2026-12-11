# MOVEO — Direction artistique « LE PROGRAMME »

> **SUPERSEDÉE** par [`03-direction-cinema-minuit.md`](./03-direction-cinema-minuit.md)
> — la mission de refonte complète a remplacé l'édition papier par la nuit
> rouge et noire « CINÉMA DE MINUIT » (voir
> [`04-refonte-nuit-rouge-rapport.md`](./04-refonte-nuit-rouge-rapport.md)).

Date : 2026-12-11 · Branche : `arena/624eeebb-moveo-login`
Statut : **direction retenue, en cours d'implémentation**

---

## 1. Méthode et limites d'accès

| Source | Mode d'accès | Ce qui a été observé |
|---|---|---|
| movix.fun | fetch de page rendue (13 chunks) + captures d'écran tierces trouvées via recherche d'images | Structure complète de l'accueil : hero carousel arrondi, bande « Streaming Platforms », « Christmas Special » éditorial avec compte à rebours, rails d'affiches denses, typo mono/condensée, accent rouge |
| miaw.tv | fetch de page rendue (5 chunks) + recherche d'images | À la une éditoriale (film + synopsis + « Voir la fiche »), Top 10 hebdo numéroté, rayon « Noël », « Ajoutés récemment », rayons type (séries en cours), pages genres/collections/sagas très éditoriales |
| mubi.com | captures d'écran (godly.design, johnryansullivan) + recherche | Bandeau blanc, « Film of the day » pleine largeur, typographie éditoriale, filmstrip des jours précédents, retenue absolue |
| netflix.com / tv.apple.com | connaissances générales + recherche d'images | Hiérarchisation de recommandations, hover boxart, compositions plein écran, minimalisme maîtrisé |
| MOVEO actuel | code source + captures `docs/visual-qa/` | Template noir/rouge #E50914, cartes arrondies identiques, titres `font-black uppercase`, halo rouge au survol, badges pills — **direction rejetée** (« OMEGA » terracotta/vert + héritage rouge Netflix) |

**Limitation honnête** : aucun navigateur sortant n'est disponible dans la sandbox (CDN Playwright bloqué, accès réseau limité à npm/GitHub). Les références ont été analysées en page rendue + captures d'écran tierces, pas par inspection pixel live. Le navigateur local (Chromium via npm) sert uniquement à la QA du site MOVEO lui-même.

---

## 2. Matrice comparative — ce que chaque référence apporte

| Dimension | Movix | MIAW | MUBI | Netflix | Apple TV | **Moveo doit prendre…** |
|---|---|---|---|---|---|---|
| Identité | Rouge/noir, mono, énergie | Sobre, encyclopédique, chaleureux | Blanc, éditorial, pur | Rouge, utilitaire | Neutre, cinématographique | **Sa propre identité : encre + papier + vermillon, serif éditorial** |
| Composition | Hero carte + rails denses | Alternance de types de rayons | Bandeau + filmstrip | Hero + rangées | Plein écran, plans larges | **Alternance rythmée : encre / bande papier / mosaïque / rails** |
| Navigation | Barre simple, recherche | Profondeur (genres, sagas, collections) | Minimaliste | Continue | Fluide | **Programme : rails + bandes éditoriales + lien « Tout voir » systématique** |
| Catalogue | Affiches 2:3 denses | Cartes année·type·note | Peu d'affiches | Boxart | Grandes images | **Affiches crades (radius 4px), méta discrète, sans pills** |
| Découverte | Plateformes, sagas, Noël | Collections, sagas, décennies, réalisateurs, Top 10 | Film of the day, notebook | Recommandations | Sélections | **Collections, décennies, réalisateurs, Top 10, sélections saisonnières — données réelles TMDB** |
| Détails | Fiche classique | Fiche riche (filmographie, stills) | Editorial | Fiche + épisodes | Fiche immersive | **Backdrop plein, titre serif, règle de métadonnées, faits en liste filetée** |
| Mobile | Responsive classique | Dense mais lisible | Bon | Bon | Excellent | **Cible 390 px validée en capture** |
| Personnalité | « plateforme de streaming FR » | « le cinéphile bienveillant » | « l'auteur » | « le utilitaire » | « le luxe discret » | **« la maison de cinéma » : MOVEO programme des films, il ne liste pas une base de données** |

**Ne pas reproduire** : le rouge Netflix + halo, les cartes arrondies interchangeables, les pills badges partout, les titres `font-black uppercase tracking-tighter`, les blobs/orbites décoratives (le « orbit » du catalogue actuel part), le glassmorphism, la symétrie automatique.

---

## 3. Trois directions explorées

### A. « Cinémathèque » — noir éditorial
Encre profonde, serif haut de gamme, filets et indices numérotés, tout en sombre.
**+** cohérent, premium. **−** reste dans le « dark streaming » ; manque de respiration.

### B. « Signal » — modernisme broadcast
Graphite froid, grotesque unique, images plein écran, aucune décoration, échelle typographique extrême.
**+** très propre, très Apple. **−** distante, peu accueillante, peu de personnalité « maison ».

### C. « LE PROGRAMME » — maison de cinéma numérique ✅ **retenue**
Un programme imprimé de salle de cinéma transposé au web : **l'encre (canvas noir chaud) alterne avec le papier (bandes ivoire)**, la typographie sépare la voix éditoriale (serif) de l'interface (grotesque), et chaque section a une composition dédiée plutôt qu'un rayon générique.

**Pourquoi elle gagne** : elle combine la densité découverte de Movix/MIAW, la retenue éditoriale de MUBI, la qualité de composition d'Apple TV — avec un mécanisme rythmique propre (encre/papier) qui rend Moveo immédiatement reconnaissable et impossible à confondre avec un template générique. Elle fonctionne en décembre comme en juillet (le papier n'est pas « Noël », l'encre n'est pas « Halloween »).

---

## 4. Système visuel (tokens)

### Couleurs
| Token | Valeur | Usage |
|---|---|---|
| `--ink` | `#0C0B0A` | Canvas principal (noir chaud) |
| `--ink-2` | `#161311` | Surface relevée |
| `--ink-3` | `#211D1A` | Surface interactive |
| `--paper` | `#F1ECE2` | Bandes éditoriales (papier) |
| `--paper-2` | `#E6DFD2` | Variante papier |
| `--text` | `#EDE7DC` | Texte sur encre |
| `--text-ink` | `#17130F` | Texte sur papier |
| `--muted` | `#9A9287` | Secondaire sur encre |
| `--muted-ink` | `#6B6357` | Secondaire sur papier |
| `--line` | `rgba(237,231,220,.14)` | Filets sur encre |
| `--line-ink` | `rgba(23,19,15,.16)` | Filets sur papier |
| `--accent` | `#E14425` | Vermillon — actions, élements actifs (raccord au logo MOVEO) |
| `--accent-deep` | `#C2371C` | Hover accent |
| `--amber` | `#E8A33D` | Note / étoile (usage minimal) |

Pas de dégradé violet/bleu, pas de halo, pas de verre. Le seul dégradé autorisé : les voiles de lisibilité sur les images (noir → transparent).

### Typographie
| Rôle | Police | Package |
|---|---|---|
| Display éditorial, titres hero, titres de sections éditoriales | **Instrument Serif** (400 + italic) | `@fontsource/instrument-serif` |
| Interface, titres de rails, corps, gros condensés (Top 10) | **Archivo Variable** (wght + wdth) | `@fontsource-variable/archivo` |
| Indices, années, chiffres, eyebrows mono | **IBM Plex Mono** (400/500) | `@fontsource/ibm-plex-mono` |

Échelle : hero `clamp(2.6rem, 5.5vw, 5.2rem)` serif ; sections `clamp(1.5rem, 2.4vw, 2.4rem)` Archivo 600 sentence-case ; eyebrows mono 11px `letter-spacing .16em` uppercase ; corps 15-16px.

### Formes & espacement
- Radius : `4px` affiches/boutons, `2px` chips rares, `0` pour les bandes. **Pas de cartes pill.**
- Gouttière : `clamp(1.1rem, 4.2vw, 4rem)` ; measure contenu `1520px`.
- Filets `1px` comme unique séparateur ; aucune ombre portée décorative (ombre image uniquement : `0 24px 60px rgba(0,0,0,.45)`).
- Mouvement : 160-220 ms, `cubic-bezier(.2,.7,.2,1)` ; `prefers-reduced-motion` respecté (pas d'autoplay).

### Composants
- **Bouton primaire** : rectangulaire vermillon, texte ivoire, 46px min.
- **Bouton secondaire** : filet 1px `--line`, texte ivoire.
- **Carte affiche** : 2:3, radius 4px, méta sous l'affiche (titre Archivo 500 + année mono + note), hover = lift 3px + vermillon sur le titre + léger zoom image (1.04). Aucun halo.
- **En-tête de rayon** : index mono (`01`), titre sentence-case, filet horizontal qui remplit, lien « Tout voir → ».
- **Bande éditoriale** : fond papier, texte encre, cartes 16:9 avec légende serif.
- **Top 10** : chiffres Archivo wdth 75 géants en contour (`-webkit-text-stroke`), affiches par-dessus.
- **Mosaïque collections** : tuiles asymétriques (2×2, 2×1, 1×1) avec collage d'affiches + titre serif.
- **Header** : 64px, encre opaque + filet, recherche en champ fileté (pas de pill glass), nav 13px Archivo 500.

### Saison (Noël) — déclinaison indépendante
- Activée du 1er déc. au 6 jan. (ou `MOVEO_SEASONAL=1|0`), via classe `is-seasonal` sur `<html>`.
- Contenu : un module « Noël au programme » (vraies données TMDB via keyword search), une bascule de température du papier (ivoire → crème), un filet décoratif de guirlande très discret en footer. **Aucun vert/rouge imposé, aucun flocon, désactivable en une variable.**

---

## 5. Composition de l'accueil (ordre et raison d'être)

1. **Hero « À l'affiche »** — panneau image plein cadre à droite, colonne encre à gauche (titre serif, règle métadonnées, synopsis court, 2 actions). L'image est un *plan*, pas un fond.
2. **Bande Programme** — rail de navigation dense (Explorer, Films, Séries, Anime, K-Drama, Türkiye + titres du jour) : hérite du DiscoveryRail, devient une ligne de programme.
3. **Bande papier « Sélection »** — rupture de rythme : 1 grand article + 2 secondaires, fond ivoire, textes encre.
4. **Tendances de la semaine** — rail d'affiches dense, en-tête indexé.
5. **Top 10 France** — numéros géants en contour (référence Movix/MIAW, exécuté autrement).
6. **Univers & sagas** — mosaïque : sagas (collections TMDB réelles), décennies (liens filtrés), réalisateurs (spotlight large).
7. **Séries à suivre** — rail tv.
8. **Anime / K-Drama / Türkiye** — rails jumeaux mais eyebrow distincts.
9. **Noël au programme** (saison) — bande crème, titres réels.
10. **CTA** — invitation serif sobre, bouton vermillon.

Chaque section a : une raison d'être, une composition propre, des données réelles, un lien « Tout voir » quand il y a catalogue.

---

## 6. Garde-fous techniques

- Aucune logique de données modifiée : TMDB proxy, règles d'admission (dont catalogue turc), providers, FRVIDEOSRC, langues vérifiées intactes.
- Mode fixtures **dev uniquement** (`MOVEO_FIXTURES=1`) pour la QA sans clé TMDB : réponses réelles figées, jamais en production, jamais de contenu inventé dans le produit.
- Les badges VF/FR/VOSTFR/AR/EN restent adossés aux signaux existants du lecteur.
- Tests, lint, typecheck, build exécutés en fin de cycle ; captures 1440 px et 390 px avant/après.
