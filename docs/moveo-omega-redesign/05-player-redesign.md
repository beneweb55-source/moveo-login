# MOVEO OMEGA — player and provider UX

## Boundary

The active watch path imports `components/VideoPlayer.tsx` from both film and TV detail routes. It is an external-provider iframe orchestrator, not a self-hosted `<video>` player. `components/CustomVideoPlayer.tsx` has no imports/call sites; its visual quality selector is not part of the active player and was not presented as such.

The active player was reviewed before styling changes. Existing functionality includes provider registry selection, strategy-aware ordering, persisted manual choice, title-specific availability checks, Sibnet VF/VOSTFR discovery, watch-progress validation/persistence, language preference ranking, retry/failure states, request handling and TV episode navigation. The OMEGA work retains those boundaries and did not rewrite endpoint URLs, choose fake provider sources, remove FRVIDEOSRC, imply a provider playback guarantee, or bypass the iframe security model.

## Visible player refinements

- Shared detail/player surfaces now use the OMEGA shared canvas, surface, border and focus tokens.
- The active player source panel's labels are localized in both languages: current source, language preference, loading/check text, recommended/available/unknown groups, reader counts, availability explanations, and the retry/open-panel wording.
- The current source remains named explicitly; a language/availability badge is shown only from the existing title-aware provider-language result, otherwise the copy says it is unverified.
- The source selector stays collapsed by default to keep the viewing area primary; its existing `aria-expanded` toggle opens the detailed provider library. Provider controls continue to use actual `aria-pressed` selection state and wrapped touch targets.
- Loading, iframe failure, unavailable-source and unverified-playback are kept distinct. A document load is not described as successful playback, and an unknown third-party stream is not labeled as available.
- Existing retry/source-switch/request actions and TV previous/next controls stay connected to the underlying state machine.

## Validation and limitation

The production route smoke test visited `/movie/550` and `/tv/1396` at desktop and narrow-mobile sizes. Both route shells responded with HTTP 200, but the app's TMDB proxy returned HTTP 500 because `TMDB_API_KEY` is not configured, so each page displayed “Impossible de charger ce titre.” The active player and its real provider/episode interactions were consequently not mounted in that run. **No successful media play, provider availability, episode switch, title state, or visual player screenshot is claimed.**

The player UI is therefore source-reviewed and contract-preserved but remains blocked for real-data browser acceptance. A configured TMDB/database environment is required to finish normal title/player visual and interaction validation.
