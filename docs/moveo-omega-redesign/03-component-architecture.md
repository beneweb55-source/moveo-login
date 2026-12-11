# MOVEO OMEGA — component architecture

## Rendering and data boundary

The redesign keeps the existing Next.js App Router and data contracts. `HeroBanner`, catalogue pages and details continue to call the existing local `/api/tmdb-proxy` and actual application endpoints; the client was not populated with static/reference-site fixtures. `Header` still owns navigation, sign-in state, mobile modal menu/search and live search. Existing API, auth, list, history and provider code remain in place.

## Updated UI components

### `components/DiscoveryRail.tsx`

A narrow homepage route rail. It links only to routes already present in this checkout: `/explore/movie`, `/films`, `/series`, `/animes`, `/kdrama`, `/turkiye`. Copy is localized FR/EN. It adds no mock catalogue items, counts, platform claims or collection routes.

### `components/HeroBanner.tsx`

The existing dynamic feature hero still renders a title only when the API supplies one. When the request is pending or fails, the new responsive fallback has an explicit state heading and offers retry plus real existing film/series routes. It does not synthesize a title, poster, rating, or provider.

### `components/FeaturedGrid.tsx`

The featured carousel continues to use its data prop. The selected title and primary action are now real route links (rather than a clickable `div` containing nested buttons); previous/next and slide selectors are real, named buttons. Keyboard focus is visible, labels localize, and autoplay honors `prefers-reduced-motion` while exposing an explicit pause/resume control. This path cannot be exercised with actual title data in the current environment because the TMDB key is absent.

### `components/MovieCard.tsx` and `components/Carousel.tsx`

Cards now keep title height consistent, expose the rating at small and large breakpoints, show the returned genre chips without requiring hover, and use the shared focus/accent tokens. Carousel navigation controls have localized accessible names. The existing `data`, endpoint and href contracts are unchanged.

### `components/VideoPlayer.tsx`

This is the active watch-flow player (used by both film and TV detail routes). It was not replaced: it owns provider resolution, persisted manual preference, availability, Sibnet VF/VOSTFR discovery, iframe watchdog/error states, verified progress handling, language-aware ranking, request states and TV episode navigation. Its existing collapsed current-source summary, on-demand source library and honest loading/unverified/error states remain the interaction model. This change localizes the source-panel labels and availability explanations in French and English using the existing translation contract, without modifying provider URLs, order, ranking, or media lifecycle.

`CustomVideoPlayer.tsx` has no imports/call sites in the active application; the main watch routes import `VideoPlayer.tsx`. Its quality menu was therefore not represented as an active player feature or changed in this scope.

## Dependency graph

- Home: `HeroBanner` → `DiscoveryRail` → `HistorySection` → data-backed `FeaturedGrid` → `Carousel`/`MovieCard` → existing API helpers.
- Film detail: TMDB detail payload → existing `ActionButtons`/trailer → `VideoPlayer` → provider registry/API → watch-time/history handlers.
- TV detail: TMDB detail + season/episode state → existing season/episode controls → `VideoPlayer` → same provider/watch-history contracts.
- The redesign layer is CSS tokens/utilities in `app/globals.css`, applied to the above existing surfaces; it does not bypass source ownership or authentication.
