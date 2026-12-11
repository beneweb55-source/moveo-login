# MIAW public route inventory (evidence-limited)

**Audit date:** 2026-12-10 UTC. **Reference:** `https://miaw.tv/`.

## Method and completeness

The homepage, `robots.txt`, `sitemap.xml` (index excerpt), and representative public pages were read through Arena's page-fetch service. This yields rendered-text/link content and page titles, not browser DOM, headers, click behavior or hidden navigation. A real Chromium/Playwright attempt to open `https://miaw.tv/` failed immediately with `net::ERR_CONNECTION_CLOSED`. No authentication, challenge or access control was bypassed. The sitemap parser reports 274 content chunks; only its initial chunk was inspected. Therefore this is a **discovered route-family inventory, not a complete enumeration of every sitemap URL**.

## Discovered public routes and families

| Route / pattern | Purpose and observations | Entry point / relationship | Evidence state |
|---|---|---|---|
| `/` | Editorial home: featured film, weekly Top 10, seasonal collection, recent additions, top series, anime, sagas, ratings, short-runtime shelf, demand voting, social/profile promotions and new episodes. | Root; multiple direct links into title, collection, saga, category and community surfaces. | Rendered-text inspection, homepage chunks 0–3; not visually inspected. |
| `/movies` | Film discovery and catalogue. Intro, “Filtrer le catalogue” anchor, genre directory with linked counts/art previews, weekly trends and recently added shelves; links use `?genre=<id>#catalogue`, sort/runtime filters are linked elsewhere. | Home/nav link “Tout voir”; genre links return to filtered catalogue. | Rendered-text inspection. |
| `/series` | TV-series discovery; genre directory, current series, recent additions, top charts. Intro explicitly differentiates ongoing and completed series/seasons. | Home/nav; series title cards. | Rendered-text inspection. |
| `/animes` | Anime discovery. Separate “Séries animées” and films/série concepts, genre filter URLs; a dedicated dessins-animés route. Page copy mentions Japanese, Korean, Chinese animation and VF/VOSTFR. | Home/nav; cross-links to `/animes/dessins-animes`, `/series/{slug}` and catalogue filters. | Rendered-text inspection. |
| `/animes/dessins-animes` | Combined animated films/series destination; observed “Films et séries” and Films/Séries controls, era and sort labels, item count and poster list. | Explicit link from `/animes`; result cards route to film/series details. | Rendered-text inspection. |
| `/documentaires` | Combined documentary film and series results with a count and title list. | Sitemap / category link evidence. | Rendered-text inspection. |
| `/spectacles` | Listed as public sitemap section. Purpose/page details not fetched. | Sitemap. | Route discovered only. |
| `/genres` | Editorial genre directory with backdrop, poster collage, short mood-oriented descriptor and links to `/genres/{id}`. | Home and catalogue “Tout voir”. | Rendered-text inspection. |
| `/genres/{id}` | Genre detail: title, editorial strapline, poster backdrop/collage and title results linking to detail routes. | Genre cards and title metadata. | `/genres/28` inspected as a representative. |
| `/collections` | Collection index. Observed 77 collections / 2,092 titles in the current fetched snapshot; theme, studio, director, period, country organization, artwork and summaries. | Home shelf and sitemap. | Rendered-text inspection. |
| `/collections/{slug}` | Collection detail with cover, “Toutes les collections”, description, film/series counts, several preview posters and sortable list (“Notre ordre”, “Mieux notés”, “Plus récents”). | Collection index; cards link to film/series routes. | `/collections/a24` inspected. |
| `/sagas` | Saga index with 1,168 sagas / 3,347 films reported in the fetched snapshot; highlighted “grandes sagas” and trilogy groups. | Home shelf and sitemap. | Rendered-text inspection. |
| `/sagas/{slug}` | Ordered franchise overview, years, total runtime, synopsis, start-first-film and list/save action, followed by individually numbered films with synopsis, metadata and watch links. | Saga index to saga detail to title/watch routes. | `/sagas/harry-potter` inspected. |
| `/mieux-notes` | Ranked list with reported count, numbered top entries and lower-ranked title links. | Sitemap; homepage “Les mieux notés” shelf. | Rendered-text inspection. |
| `/prochainement` | Upcoming releases; explicit data-dependent empty state when none are announced and a home return link. | Sitemap. | Rendered-text inspection. |
| `/enfants` | Listed in sitemap; page details not fetched. | Sitemap. | Route discovered only. |
| `/hd` | Listed in sitemap; page details not fetched. | Sitemap. | Route discovered only. |
| `/plateformes` and `/plateformes/{slug}` | Streaming-platform directory and provider-specific catalogue; logos, five-title visual previews and title counts appear in text extraction. | Sitemap and titles’ provider metadata. | Index inspected; detail route family derived from its links. |
| `/acteurs` | Listed in sitemap; page details not fetched. | Sitemap. | Route discovered only. |
| `/quoi-regarder` | Five-question recommender. Fetched output exposes numbered answer choices and “flèches”/Enter keyboard instructions. | Home “Trouver une idée” entry. | Static rendered-text inspection; no answers submitted. |
| `/retrouver` | “Describe a scene/actor/ambiance” title-memory discovery. | Home section link. | Route observed in homepage links; route itself not fetched. |
| `/notes` | LetterMiaw ratings/listing feature. A direct fetch resolved to sign-in, so the protected state is the only observed output. | Home promotional module. | Sign-in redirect/state observed; no account used. |
| `/demandes` | Requests/voting for missing titles; home shows a vote count and “Demander un titre”. | Home section. | Route observed in links; page not fetched. |
| `/film/{slug}` | Film detail with imagery, genre links, TMDB rating and vote count, classification, synopsis, watch/list/watch-party actions, tabs, similar films, crew/cast, structured facts, director filmography, stills/fanart and reviews. | Cards, genre lists, saga/collection results. | `/film/clayface` inspected. |
| `/film/{slug}/regarder` | Watch route family linked by title and saga CTAs. Playback implementation not interacted with. | Film details and saga action. | URL discovered in public links, runtime behavior unverified. |
| `/series/{slug}` | Series detail with artwork, metadata, watch action, season selection, episodes, cast, trailer, recommendations and structured info. | Series cards and anime/cartoon lists. | `/series/frenchie-shore` inspected. |
| `/series/{slug}/episode/{episode}/saison/{season}` | Direct episode destinations, including title cards and episode links. | Series detail season/episode list. | Route shape observed in links; playback not opened. |
| `/person/{id}-{slug}` | Person/crew destinations linked from title details. | Cast/crew. | Route shape observed from film page links; page not fetched. |
| `/contact` | Contact channels, ticket CTA, support/social/e-mail paths and team contacts. | Sitemap/footer. | Rendered-text inspection. |
| `/support/nouveau` | Ticket creation route discovered from contact link. | `/contact`. | Route discovered; no ticket created. |
| `/login`, `/register`, `/forgot-password` | Login/register text forms and social-provider links; registration requirements shown. A robot verification is present. | Protected actions, notes, account flows. | Login/register rendered-text inspection; forms were not submitted. |
| `/conditions`, `/confidentialite`, `/donnees`, `/dmca`, `/bloquer-les-pubs`, `/valeurs` | Legal, data and site-information routes listed in sitemap. | Sitemap/footer. | Route families discovered only. |
| `/search` | No public search URL was present in the homepage text extraction or inspected sitemap excerpt. A global search may exist but route/interaction was **not established**. | Unknown. | Unverified; no route invented. |

## Restricted or deliberately unvisited

MIAW `robots.txt` explicitly disallows crawling `/settings`, `/history`, `/list`, `/diary`, `/watch`, `/api/`, `/admin`, `/auth/`, and other routes. Account-specific library/settings/history pages were not probed; login state was not bypassed. `/watch` is not opened. Listed paths are recorded only to explain scope; no protected/private page content is claimed.

## Route graph (observed links)

```text
Home
├─ Movies / Series / Anime ── Genre directory ── Genre detail ── Catalogue query
├─ Collections ── Collection detail ── Film / Series detail
├─ Sagas ── Saga detail ── ordered film detail ── Watch CTA
├─ Top / new / themed shelves ── Film or Series detail
├─ Anime ── Dessins animés / Series detail / genre-filtered catalogue
├─ Title details ── related titles / person / reviews / images / watch
├─ Series detail ── season query ── episode route
├─ What-to-watch questionnaire / title memory / demand voting
└─ Contact ── support ticket; profile/list actions lead to login when signed out
```
