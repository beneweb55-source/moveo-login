# MOVEO OMEGA — design system

Status: implementation in progress. Values are implementation tokens, not measurements copied from MIAW/MOVIX.

## Principles

- **Editorial, not noisy:** large cinematic artwork, restrained metadata, legible hierarchy, and purposeful negative space.
- **Honest states:** catalogue data, provider availability, language badges and player playback state are only shown when backed by existing APIs/signals.
- **One system across routes:** dark ink surfaces, warm coral accent, soft neutral text, consistent radii, borders and focus rings.
- **Touch-first:** compact but readable catalogue controls, horizontal shelves that support swipe, 44px minimum actionable controls where practical.
- **Motion is optional:** reduced-motion users do not receive carousel autoplay; transitions remain progressive enhancement.

## Tokens

Defined in `app/globals.css` as `--moveo-*` custom properties:

| Token | Current value | Use |
|---|---|---|
| `--moveo-bg` | `#090b0a` | App canvas |
| `--moveo-surface` | `#111412` | Cards, controls |
| `--moveo-surface-raised` | `#191d1a` | Elevated surfaces |
| `--moveo-text` | `#f3f2ed` | Primary text |
| `--moveo-muted` | `#a4a69f` | Secondary text |
| `--moveo-dim` | `#747870` | Tertiary text |
| `--moveo-line` | `rgba(244,241,231,.11)` | Dividers and borders |
| `--moveo-accent` | `#b64b34` | Contrast-checked warm terracotta action accent |
| `--moveo-gold` | `#d8b982` | Ratings/highlights |
| `--moveo-content` | `1480px` | Main content measure |

## Components

- Shared `Header`, catalogue `MovieCard` and `Carousel` remain the global navigation/card primitives.
- `DiscoveryRail` adds a responsive homepage shortcut rail to existing, backed routes only.
- `FeaturedGrid` is a data-driven featured title navigator; CTA/title are links, thumbnail selectors and controls are buttons, and autoplay is reduced-motion aware.
- `VideoPlayer` remains the playback integration owner. Provider choice, request states, episode navigation, title-specific badges and iframe error/unknown states are not replaced with a decorative mock player.

## Responsive approach

- Content uses `clamp()` and the existing shared gutter.
- Catalogue grids retain two columns at narrow phone widths; carousels are swipeable.
- Header changes to its existing accessible modal menu/search at tablet/mobile widths.
- Player and title-detail layouts stack on small screens; provider source cards can wrap instead of forcing a wide desktop row.

## Accessibility contract

- `:focus-visible` stays visible globally; new carousel controls are keyboard-operable and named.
- Motion-sensitive users are not auto-advanced through featured titles.
- UI copy distinguishes the player loading/failure/advisory states and does not assert playback from iframe load.
- Catalog titles retain text labels, not image-only actions.
