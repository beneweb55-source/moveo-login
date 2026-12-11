# Component reconstruction map (rendered-content evidence)

The page-fetch service returns semantic-like content, headings, image links and route links, but not a DOM tree or source. Names below describe **observed content roles**, not MIAW's React/framework component names. No source-code inspection or private endpoints were used.

| Reconstructed role | Evidence / structure visible in fetched page | Link or data contract visible | Runtime/DOM fact not established |
|---|---|---|---|
| Skip-to-content link | “Aller au contenu” appears first on many pages and points to `#content`. | Fragment destination `#content`. | Focus style, target element semantics, keyboard activation and whether sticky header overlaps target. |
| Global header/navigation | Not sufficiently exposed in page text extraction to enumerate controls. | Section pages and sitemap reveal public information architecture. | DOM grouping, logo sizing, menu/dropdowns, sticky/scroll states, search component, mobile drawer. |
| Featured-title lead | Homepage lead carries type, title, year/runtime/rating/synopsis and a “Voir la fiche” link, with multiple large image resources. | Direct `/film/{slug}` or `/series/{slug}` detail route. | Image composition, title overlay, buttons, carousel switching, hero dimensions and transitions. |
| Shelf / title row | Headings such as weekly Top 10, recently added, anime, saga and popular titles; cards expose poster, title, year/type/rating and route. | “Tout voir” links and direct title routes. | Carousel viewport, number of visible cards, arrow controls, scroll delta, touch snapping, image ratio and hover treatment. |
| Weekly ranking | Numbered 1–10 entries, poster, rating and detail route. | `/movies` or `/series` destinations. | Rank badge placement, responsive presentation. |
| Genre-directory tile | Genre name, count, three artwork resources, query link on catalogues; genre index adds an editorial phrase and backdrop. | `/movies?genre={id}#catalogue`, `/series?genre={id}#catalogue`, `/animes?genre={id}#catalogue`, `/genres/{id}`. | Grid dimensions, crop, overlay, hover and tile transitions. |
| Catalogue jump link | “Filtrer le catalogue” points to `#catalogue`. | In-page anchor. | Actual filter form DOM, sticky offset, update/pagination implementation. |
| Catalogue filters | Cartoon page shows Films/Séries, era and sort labels; A24 detail shows three sort choices; query strings encode genre/type/sort/runtime examples. | Query-backed catalogue routes. | Select vs segmented controls, multi-select behavior, reset UI, URL/state synchronization, result-loading visuals. |
| Animated-content switcher | “Films et séries / Films / Séries” is exposed on `/animes/dessins-animes`. | Implied catalogue mode selection. | Whether buttons/tabs, exact active state, results update and keyboard semantics. |
| Collection feature card | Large image, smaller poster previews, label (“Thème”, “Réalisateur”, etc.), title, description/count. | `/collections/{slug}`. | Grid/overlay layout, responsive art arrangement, hover. |
| Collection detail header and sorter | Back-link, cover, title, description, share, counts, poster previews and `Notre ordre / Mieux notés / Plus récents`. | Sortable catalogue. | Share action, sort behavior, filters, actual control semantics. |
| Saga card and sequence | Saga index cover/title/count/date span; detail ordered numbers, synopses and watch routes. | `/sagas/{slug}` to `/film/{slug}` and `/regarder`. | Whether timeline, vertical list, accordion or cards; animation and completion/save interactions. |
| Movie detail hero / metadata | Poster/backdrop resources, title, genres, date/runtime/rating/classification, synopsis and watch/list/watch-party actions. | Film detail, watch, login redirect for watch party. | Positioning, backdrop gradients, tab state, poster size and actual click effects. |
| Series seasons/episodes | Season thumbnail cards with year/episode count, episode selector/search labels, episode rows and next-watch routes. | Query `?saison=n` and `/episode/{n}/saison/{n}`. | Dropdown behavior, season fetch, episode grid/list layout, focus and keyboard behavior. |
| Cast, crew, recommendations | Portrait/title/name/role links and filmography/recommendation shelves. | `/person/{id}-{slug}` or content detail route. | Horizontal scrolling, card geometry and interactions. |
| Stills/fanart/gallery | Counts, TMDB-sized still images, “plus d’images”, fanart attribution. | Image assets / attribution. | Lightbox/modal, keyboard navigation, loaded image behavior. |
| Rating / LetterMiaw panel | “Ta note” and login/register prompts; `/notes` public fetch becomes login. | Authentication redirect preserving `next` route. | Star input, tab state, post-login continuity. No login done. |
| Recommendation questionnaire | Five numbered prompts and choices; arrows/Enter instructions. | `/quoi-regarder`. | Actual transitions, result generation, animation, reset. |
| Title memory search | Prompt about describing a scene/actor/mood and “Décrire mon souvenir”. | `/retrouver`. | Input semantics, AI submission/response and error states. |
| Demand voting | Missing-title copy, vote totals and “Demander un titre”. | `/demandes`. | Voting state, authorization and request flow. |
| Contact/support cards | Ticket, Telegram, WhatsApp/SMS, email and social destinations. | `/support/nouveau`, off-site contacts. | Copy-to-clipboard and form validation behavior. |
| Footer | Sitemap lists legal/info links; homepage has “Remonter” in lower sections. | Public routes in sitemap. | Actual footer groups, layout, icon links, hover and mobile behavior. |

## Public architecture implications for MOVEO

MIAW's text-visible product model links more than generic film rows: editorial shelves, genre mood entries, sortable catalogues, collections, saga chronology, title-to-person relationships, series season/episode continuity, film stills/reviews, recommendation entry points and support/legal surfaces. MOVEO should only adopt a route family when its own source/data provides a real, truthful implementation. The previous MOVEO checkout has no verified collections/saga backend; rendering those as populated copy without that data would be fabrication. The table is a discovery model, not evidence that MIAW's internal DOM has these exact component boundaries.
