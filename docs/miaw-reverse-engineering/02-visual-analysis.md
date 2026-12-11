# Visual analysis from public rendered content

## Evidence boundary

This file records what the public-page fetch actually exposed as rendered text, linked images and page titles. It is **not** a pixel inspection. Chromium 158 / Playwright 1.65.2 was installed temporarily under `/tmp/moveo-browserqa` and launched successfully, but `page.goto('https://miaw.tv/')` failed with `net::ERR_CONNECTION_CLOSED` in 28 ms. Therefore there is no MIAW viewport screenshot, rendered DOM tree, bounding box, computed CSS or style-state capture in this workspace. Do not interpret inferred image roles or content hierarchy as measured layout.

## Pages inspected via rendered-text fetch

### Home `/`

Observed editorial order across fetched homepage chunks: skip-to-content; featured lead; several film cards; Discord promotion; “Top 10 films de la semaine”; watch-idea questionnaire; LetterMiaw/rating promotion; seasonal Christmas shelf; recently added titles; social/profile promotion; new episodes; “Top 10 séries de la semaine”; platform/product promotion; saga shelf and trilogy shelf; anime shelf; AI “retrouver” title-memory panel; top rated films/series; collection shelf; short-runtime shelf; demand voting; classics and popular movies; return-to-top. The homepage is content-dense and deliberately varies shelf type instead of presenting one undifferentiated stream. The extraction does not establish actual visual order of elements omitted or lazy-loaded by the page parser beyond its text sequence.

The hero copy exposes title, media type, year/runtime/rating and synopsis with a “Voir la fiche” action. Other top titles likewise carry type, year/runtime or seasons, and TMDB score when present. Artwork URL renditions in fetched markup include TMDB `w780` hero/backdrop and `w500`/`w342`/`w185`/`w154`/`w300` resources. These are CDN rendition names, **not measured CSS dimensions or card ratios**.

### Film catalogue `/movies`

Observed first viewport/page sequence from text: H1 “Films”, a concise editorial intro, catalogue jump link, “Explorer par genre” with “Tout voir”, genre tiles including title counts and three poster images, then trend and recent-title shelves. Genre tile URLs carry a TMDB genre parameter and catalogue anchor (`?genre=878#catalogue`, etc.). The page is an editorial discovery landing page plus a catalogue, not just a filter row above a grid. Text extraction confirms variety and data connections, not what is above/below the actual fold.

### Series catalogue `/series`

Analogous editorial catalogue structure with genre directory and current/recent series shelves. Copy distinguishes ongoing and concluded shows and mentions seasons. Genre taxonomy is series-specific (e.g. “Science-Fiction & Fantastique”, “Action & Adventure”, “War & Politics”, “Kids”, “Reality”); exact count values are dynamic snapshot data and are not reusable design tokens.

### Anime `/animes` and `/animes/dessins-animes`

The main anime page expressly distinguishes Japan/Korea/China content and animated films/series; it links separately to cartoons. The cartoons page reports separate film/series counts, presents a Film/Series toggle, era control, sort control, aggregate count and mixed media cards. This is a specific taxonomy, not simply a renamed general TV catalogue.

### Genre `/genres` and `/genres/28`

Genre index card content combines a wide backdrop rendition, a short editorial slogan, three sample posters and a title-specific route. Genre detail has “Tous les genres”, a category heading, a short phrase and data-backed items. The page labels shown for Action include “Le cœur qui s'accélère”. This reveals copy/art relationship and hierarchy, not card placement, crop, shadow or spacing.

### Collection `/collections` and `/collections/a24`

Index reports collection/title counts and represents each collection with large cover art, multiple poster previews, a type/category, description/title and count. Detail places collection navigation, cover, name, description, share action, film/series counts and preview art before “Dans cette collection” and a three-option sort label. The rendered-text fetch cannot establish whether the cover is a hero background, overlay, side-by-side block or responsive rearrangement.

### Saga `/sagas` and `/sagas/harry-potter`

Index groups “Les grandes sagas” and “Trilogies”, with cover, explicit film count and year range. Detail exposes ordered numbered titles, total film count/range/runtime, synopsis, primary “Commencer par le premier” route, save-list action, login prompt, and per-film poster/title/date/runtime/rating/synopsis/watch link. This is a genuine ordered collection and progression pattern.

### Film details `/film/clayface`

The fetched page shows a backdrop resource and portrait poster, genre links, title, year/runtime/TMDB score/vote count/classification, synopsis, watch/list/watch-party actions, “À propos” and “LetterMiaw” tabs/sections, sign-in/rating gate, similar films, crew/cast links with portraits and roles, fact table (release, duration, budget, genres, classification, country, original language, keywords), director filmography, 30 images, 6 fanarts and member reviews. Exact visible treatment of the two imagery layers, tabs, card shapes and page width remains unknown.

### Series detail `/series/frenchie-shore`

Observed backdrop/poster resources, genre, name, year/status, network image, rating/classification, synopsis, play-first-episode, list/watch-party actions, tabs, season cards, episode control/search prompt, episode synopsis/runtime list, cast, structured info, trailer and recommendations. A text fallback “Aucun épisode trouvé” coexists with episode cards in the extracted snapshot; this may reflect an interactive search/status region, but the parsing alone does not identify why. Do not claim it as a runtime defect without browser reproduction.

### Collections, account, support, empty states

- `/prochainement`: heading, explanatory text and a truthful “Rien d'annoncé pour l'instant” empty state plus home link.
- `/quoi-regarder`: five-question, one-minute recommender; fetched state says arrow keys select and Enter validates. Actual transitions were not executed.
- `/contact`: ticket CTA, Telegram, WhatsApp/SMS hours, social links, email categories and team information.
- `/login` and `/register`: visible authentication methods include Google, Discord, Telegram, and email/username; password recovery and links between registration/login appear. Form requirements and an anti-robot verification text are present. No values were entered and no form submitted.
- `/notes` resolved to sign-in in the fetch result. No logged-in library/settings/history view was accessed.

## What cannot be responsibly specified from these observations

The following requested properties are **unmeasured**, not implicitly estimated: MIAW palette/hex codes; font family or loaded font files; font metrics; maximum container width; header/hero heights; card width/height/aspect ratio; gap/padding/margins; computed colors; borders/radii/shadows; gradients; image `object-fit`/position; grid columns; breakpoints; sticky/scroll behavior; hover/focus/active styles; pseudo-elements; z-index; transitions, easing/durations, animations; responsive reflow; footer geometry. The current evidence cannot support CSS declarations or a pixel-level visual reconstruction based on MIAW.
