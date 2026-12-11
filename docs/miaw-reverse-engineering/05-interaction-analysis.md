# Interaction audit (observed vs untested)

## Method

A real browser session was attempted with Playwright/Chromium, but the reference request failed with `net::ERR_CONNECTION_CLOSED`. Arena's page-fetch tool exposed public text, route links and labels. The tool does not provide click automation or browser state. **No interaction below is marked runtime-tested unless a result is explicitly stated.** No form data was entered, no authentication was attempted, no challenge was bypassed, and no watch endpoint was opened.

## Interaction evidence table

| Surface | What public rendered text/links establish | Runtime result |
|---|---|---|
| Skip to content | Many inspected pages begin with “Aller au contenu” linking to `#content`. | Activation, focus target, focus ring and scroll offset untested. |
| Global navigation | Public route families are evident from cross-links and sitemap. The fetch representation does not expose header controls reliably. | Hover, active route, drop-down, scroll/sticky, mobile nav and keyboard interactions all untested. |
| Featured title / cards | “Voir la fiche” and item links point to film or series details. | Hover/focus overlays, card animation, click navigation, mobile tap all untested. |
| Home title rows | “Tout voir” links lead to catalogues; weekly ranking entries are numbered. | Carousel arrow semantics, scroll distance, edge state, touch/drag and animation untested. |
| Catalogue genre links | Category cards link to query-bearing routes such as `/movies?genre=878#catalogue`; series/anime similarly use genre query parameters. | Filter controls, selection states, reset, URL synchronization and result update untested. |
| Catalogue anchor | “Filtrer le catalogue” links to `#catalogue`. | Target offset, scroll animation and focus behavior untested. |
| Cartoon filters | Static extraction exposes Films/Séries, era and sort labels; a result count is visible. | Control type, selection, reset, updates, keyboard behavior and loading state untested. |
| Collection sort | Static text exposes “Notre ordre”, “Mieux notés”, “Plus récents”. | Whether options are clickable, sorting changes, URL persistence and loading/error behavior untested. |
| Saga primary action | “Commencer par le premier” points to the first film’s watch URL; save action is present with sign-in prompt. | Watch navigation, progress persistence, login gate and save action untested. |
| Film detail | Genre links, watch, “Ma liste”, watch-party, About/LetterMiaw content and rating login links appear in text. | Tabs, list action, watch-party auth, rating input and details interactions untested. |
| TV detail | Season links use `?saison=...`; episode and watch links are exposed. Episode selector/search helper text appears. | Season switching, episode input search, play/next episode and persisted progress untested. |
| Recommendation questionnaire | Five prompts/choice labels are exposed; copy explicitly instructs arrow keys and Enter. | No key was pressed; selection, validation, step transition, result/error/reset untested. |
| Search / title-memory | Home text contains a “Décrire mon souvenir” title-memory entry, linked to `/retrouver`. A dedicated global search route/control was not established by the inspected fetched content. | Suggestions, keyboard submission, results, empty/error state and title-memory output all untested. |
| Contact | Ticket, email, social and chat destinations appear. | Ticket flow, copy-to-clipboard, validation, external links and responsive behavior untested. |
| Login/register | Login methods and field labels are present; an anti-robot verification appears. | No credentials entered or submitted. Authentication, errors, focus order and redirect behavior untested. |

## Critical interaction work required with a browser-capable path

1. Inspect navigation at scroll top and after scrolling; record route-active styling and real open/close states.
2. Exercise carousel boundaries, arrow click/keyboard, trackpad/touch swipes and card focus/hover.
3. Change film/series/anime genre, animated type/era and collection sort; record URL, result count, empty/loading behavior and reset action.
4. Use the what-to-watch page's documented arrow/Enter controls; observe selection/step/result transitions.
5. Open a sample film and series, inspect tabs, list gate, season/episode search, episode navigation and trailer/gallery actions without playing unauthorized content.
6. Check login/register public forms without submitting, and account content only via a legitimately supplied test account if needed.
7. Repeat checks at each requested viewport and with `prefers-reduced-motion` both default and enabled.
