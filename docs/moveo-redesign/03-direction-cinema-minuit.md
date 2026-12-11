# MOVEO — Direction artistique « CINÉMA DE MINUIT »

> Supplante [`01-art-direction.md`](./01-art-direction.md) (« LE PROGRAMME »,
> édition papier) suite à la mission de refonte complète : *cinéma de minuit
> plongé dans une nuit d'hiver rouge et noire*.
> Rapport de mission : [`04-refonte-nuit-rouge-rapport.md`](./04-refonte-nuit-rouge-rapport.md)

## Concept

Une salle de cinéma à minuit en décembre : noir profond, écrans qui
rougeoient, verre dépoli des cabines, guirlandes discrètes. Le site ne
quitte **jamais** la nuit — aucune section claire, aucun fond blanc ou
gris pâle, aucun virage vert. Noël s'invite en lumières (flocons,
étoiles, guirlandes) sans jamais recouvrir le contenu.

## Palette

| Rôle | Valeur | Usage |
|---|---|---|
| Nuit (encre) | `#0a0a0b` | fond global `--ink` |
| Charbon | `#121216` | surfaces `--ink-2` |
| Charbon levé | `#1d1d24` | cartes, placeholders |
| Givre | `#f5f1e8` | texte/focus `--paper` (**jamais un fond**) |
| **Rouge MOVEO** | **`#e50914`** | accent `--accent` — **rouge de marque identifié dans le code historique (10 usages dans `globals.css` d'origine)** |
| Rouge profond | `#c40710` | survols, dégradés |
| Halo | `rgba(229,9,20,…)` | rayons, ombres teintées |
| Or | `#e8a33d` | notes ★, ampoules |

`@theme` Tailwind reteinte tout le registre `red-*`/`rose-*` vers cette
échelle : états d'erreur, badges et panneaux bannis héritent du rouge de
marque sans une seule valeur arbitraire dans le JSX.

## Typographie (inchangée, poussée en contraste)

- **Instrument Serif** — titres éditoriaux, jusqu'à `clamp(3rem, 6.6vw, 6.4rem)`
  dans le hero, avec `text-shadow` de profondeur.
- **Archivo Variable** — interface, mots de recherche en `font-black`
  géant (page recherche), chiffres Top 10 en contour.
- **IBM Plex Mono** — eyebrows `.18em`, métadonnées, indices de section.

## Formes & surfaces

- `--radius: 16px`, `--radius-lg: 24px` — **partout**, forcé par la
  couche de compatibilité legacy (`!important`) : cartes, champs, panneaux.
- Boutons **pilule** (`999px`) avec dégradé rouge et halo :
  `box-shadow: 0 10px 30px -10px rgba(229,9,20,.65)`.
- **Verre dépoli** (`.mv-glass`, header, carte auth, panneau sources) :
  `backdrop-filter: blur(18px) saturate(1.4)` + filet `rgba(255,255,255,.09)`.
- **Halos** : dégradés radiaux rouges maîtrisés dans le CSS (hero, intro
  catalogue, CTA, fiche, banni, profil, liste, admin) — jamais de « néon »
  gratuit : un halo sert la profondeur ou la lisibilité.
- Cartes affiche : ombre portée profonde + **ring rouge + halo au survol**,
  `translateY(-6px)`.

## Couches de Noël (saison : 1 déc. → 6 jan., ou `MOVEO_SEASONAL=0/1`)

1. **Neige** — `components/seasonal/Snowfall.tsx`, canvas plein écran
   `pointer-events:none` (`z-index:45`, sous le header), 40–90 flocons
   lents, jauge de `deviceMemory` non nécessaire ; `prefers-reduced-motion`
   → champ statique redessiné une fois.
2. **Étoiles** — `.mv-stars` (hero, CTA, intro catalogue, bande Noël),
   points blancs/or qui scintillent (5 s), masqués hors saison.
3. **Guirlande** — `.mv-garland` : fil + 3 ampoules (or, rouge, givre)
   espacées `space-between`, respiration 3,4 s décalée. Footer + bande Noël.
4. **Lumière du header** — `html.is-seasonal .moveo-header::after` :
   ligne de points crème/rouge qui pulse sous la barre.
5. **Bande « Noël au programme »** — sombre (dégradé nuit + halos rouge/or),
   titres serif, cartes affiche ; logique TMDB inchangée (mots-clés réels).

## Garde-fous

- `prefers-reduced-motion` : animation globale à 0,01 ms + neige statique.
- Contraste : texte givre sur nuit ≥ 12:1 ; focus `2px var(--paper)` partout.
- La règle absolue : **aucune surface claire ne réintroduit** — la seule
  variable `--paper` sert au texte et aux contours.
