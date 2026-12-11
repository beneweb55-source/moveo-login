# MOVEO — Rapport de refonte « CINÉMA DE MINUIT »

Mission : refonte complète, ultra créative, anti-slop — cinéma de minuit,
nuit d'hiver rouge et noire, verre dépoli, formes généreuses, Noël intégré,
**sans jamais basculer en thème clair ni en vert**.
Direction : [`03-direction-cinema-minuit.md`](./03-direction-cinema-minuit.md)

## 1. Ce qui a changé (transformation d'ensemble)

### Tokens & système (`app/globals.css`)
- **Rouge de marque rétabli** : `#E50914` identifié dans le code d'origine
  (10 usages historiques) → `--accent` + échelle `@theme` `red-*`/`rose-*`
  reteintée (plus aucune valeur `#e14425` résiduelle : grep 0).
- Nuit recalibrée : `--ink #0a0a0b`, charbon `#121216`/`#1d1d24`.
- **Rayons** : `--radius` 4 px → **16 px** (24 px pour les grandes
  surfaces) — cartes, champs, chips, panneaux legacy passent tous à des
  formes généreuses via la couche `!important`.
- Nouveaux tokens : `--accent-glow`, `--glass`, `--glass-strong`,
  `--glass-line`, `--radius-lg`.

### Surfaces, profondeur, lumière
- **Header en verre dépoli** (`blur(18px) saturate(1.4)`, filet blanc 9 %,
  ombre portée) + **ligne de guirlande lumineuse** sous la barre en saison.
- **Boutons pilule** : dégradé rouge, halo `rgba(229,9,20,.65)`, ombre
  interne crème ; variantes ghost en verre.
- **Hero** : halo radial rouge (écran), voile teinté rouge, étoiles de
  saison, titre serif agrandi (`clamp(3rem,6.6vw,6.4rem)`) + ombre de
  profondeur.
- **Cartes affiche** : ombre profonde, ring + halo rouge au survol,
  élévation −6 px.
- **Sections** : filet en dégradé rouge, indice mono à lueur, halos sur
  intro catalogue / CTA / détail / banni / profil / liste / admin.
- **Bande éditoriale « papier » → salle de projection** : plus aucun fond
  clair (grep `var(--paper)` en fond = 0 dans le TSX), halo rouge, cartes
  en verre.
- **7 déclarations CSS cassées réparées** (parenthèse orpheline
  `background: transparent 36%), …` héritée du code d'origine : liste,
  profil, auth, bibliothèque, banni, admin, états système — elles
  tombaient en déclaration invalide et laissaient un fond nu ; ce sont
  désormais des halos rouges explicites.
- **Panneau sources** : conteneur verre (`blur(16px)`), chips langue
  pilule, ligne active à halo rouge, badges pilule — logique providers
  (FRVIDOTOSRC/FRVIDEOSRC, VF/VOSTFR/VO, etc.) **toujours intacte**.
- **Chips de tags fiche** : forçées `2px` → pilule `999px` + hover rouge.
- **Boutons blancs** du lecteur et des fiches → rouge de marque (grep
  `bg-white text-black` = 0).
- **Turquie** : chip actif = pilule rouge lumineuse (fini le fond papier).

### Noël immergé (saison : 1 déc. → 6 jan. ou `MOVEO_SEASONAL`)
- `components/seasonal/Snowfall.tsx` : **neige en canvas** plein écran,
  décorative, montée dans `layout.tsx`, auto-désactivée hors saison,
  champ **statique** si `prefers-reduced-motion`.
- Étoiles `.mv-stars` (hero, CTA, intro catalogue, bande Noël).
- **Guirlandes** à 3 ampoules (or/rouge/givre) espacées sur le fil,
  respiration décalée — footer + bande Noël.
- **Bande Noël** : sombre (nuit + halos rouge/or) au lieu du crème
  d'origine ; sélection TMDB mots-clés réelle inchangée.
- Jamais de bascule claire : `html.is-seasonal` ne touche plus `--paper`.

### Propreté anti-slop (grep)
| Motif | Résidus |
|---|---|
| fond papier clair (`bg-[var(--paper)]`, `bg-[#e6dfd2]`) | **0** |
| `bg-white text-black` | **0** |
| `#e14425` / `rgba(225,68,37…)` | **0** |
| déclaration `background: …%)` cassée | **0** |
| `purple-*` | **0** |

## 2. Pages couvertes (toutes vérifiées en captures)

Accueil (hero, rayon, salle de projection, Top 10, mosaïque, niche, Noël,
CTA, footer) · films · séries · animes · k-drama · fiche film · fiche série ·
personne · explore (chip décennie) · recherche · Turquie · ma liste ·
profil · login · register · mot de passe oublié · banni · admin (fond) ·
panneau sources (déplié) · header/footer globaux.
Desktop 1440, tablette 768, mobile 390.

## 3. Vérifications effectuées

- **`npx tsc --noEmit`** : 0 erreur (après chaque lot d'édits).
- **`npm run lint`** : 0 problème (dont correction `set-state-in-effect`
  du composant neige → `useSyncExternalStore`).
- **`npm test`** : **720/720**.
- **`npm run build`** : exit 0 (dev arrêté pendant le build).
- **QA console** : 17 captures `v3*` — 14/15 sans erreur applicative
  (resterait un warning d'hydratation ponctuel sur `/my-list`, **non
  reproductible** dans deux probes dédiés, probablement un artefact de
  recompilation dev pendant la capture ; le composant est SSR-safe).
  Erreurs restantes = environnement (401 sans session, 500 sans
  `DATABASE_URL`, iframe externe sans réseau).
- **Captures** : `qa/v3*.jpg` (17), sections ciblées `qa/sec-*.jpg` (12),
  tablette, contact sheet **`qa/v3contact-sheet.jpg`** (avant interface
  d'origine / après refonte).
- Reproductible :
  - `LD_LIBRARY_PATH=/tmp/al2023/lib npx tsx scripts/qa-screenshots.ts [PREFIX]`
  - `… scripts/qa-sections.ts` (filtre `ONLY=nom`)
  - `… SHEET_PREFIX=v3 scripts/qa-contact-sheet.ts`
  - `… scripts/qa-full.ts` (pleine page — sensible à la mémoire)

## 4. Comportement préservé (non régressé)

Routes, liens, recherche, filtres (dont décennie), catalogue Turquie,
joueur + sélection de sources (tous intégrateurs, langues VF/VOSTFR/VO/AR/EN
vérifiées), auth OAuth/Google, liste, profil, admin, saison indépendante
désactivable, réduction des animations, navigation clavier (focus visible
givre 2 px).

## 5. Points restants / limites

- **Pas de `DATABASE_URL` en sandbox** : login réel, liste, profil,
  sections épinglées non testables ici — comportement non modifié.
- **Vercel OFF** : app connectée mais éteinte — à activer avant déploiement.
- Iframe lecteur blanche en sandbox (aucun réseau sortant) : en production
  le flux s'affiche ; le fond du conteneur est déjà nuit (`#030403`).
- Captures « avant » du contact sheet = états d'erreur de l'ancienne
  interface (exécution sans clé TMDB) : c'était l'état réel d'origine.
- Warning hydratation `/my-list` non reproductible — à re-vérifier en
  prod si jamais observé.
- `tsconfig.tsbuildinfo` suivi par le dépôt : mis à jour par les builds.
