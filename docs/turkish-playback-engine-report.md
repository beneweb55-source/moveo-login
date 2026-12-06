# Phase 4.7 — Smart Turkish playback & subtitle engine

Date: 2026-12-05 UTC. Branch `arena/2fd93829-moveo-login`.

## Existing implementation audit

The codebase has one established shared player (`components/VideoPlayer.tsx`) backed by `lib/providers.ts`; its selectable sources are third-party iframes. `/turkiye` uses a separate verified-offer registry and has no qualifying video records. No current Turkish entry can legally enter that player. A cross-origin iframe cannot accept Wyzie WebVTT tracks, and this work deliberately does not inject tracks into it, proxy media, or scrape source pages.

Phase 4.7 adds a server-only subtitle search API and a pure playback decision helper. It does not replace the shared player or redesign `/turkiye`. DiziTurkish's provider adapter is fail-closed; no exact episode mapping or rights confirmation was established, so there is no enabled Turkish source and no claim of completed viewing.

## Components added

- `lib/subtitleEngine.ts`: `SubtitleProvider`, Wyzie adapter, `SubtitleResolver`, strict episode/language validation, URL-host validation, source discovery from the live `/sources` response, usage/balance checks, per-runtime request de-duplication/cache, 8s timeouts, and quota reservation.
- `app/api/subtitles/search/route.ts`: authenticated, rate-limited POST backend. It accepts a TMDB/IMDb ID, movie/TV coordinates and `fr|ar|en`; only Wyzie result references (never subtitle bytes) are returned. The Wyzie key is read only server-side and never sent to the browser.
- `lib/diziTurkishAdapter.ts`: DiziTurkish VideoProvider boundary, exact-unit mapping schema, official embed URL construction, and separate `DIZITURKISH_ENABLED` / `DIZITURKISH_RIGHTS_CONFIRMED` gates. The mapping array is empty.
- `lib/playbackCoordinator.ts`: FR-first preference normalization, provider eligibility, native-track preference, human-subtitle fallback before AI, explicit fallback reporting, and a hard rule that subtitle tracks are not returned for iframes.
- `.env.example`: empty `WYZIE_API_KEY`; DiziTurkish and AI-translation flags default false.

## Provider/terms findings

### Wyzie Subs

Official documentation says every request requires a key; the free key has a 1,000 request/day limit. Search cost is per source. The live `/sources` endpoint returned 4 free source keys and 11 paid keys (15 total listed at check time; dynamic and not hard-coded). The live `/usage` route is queried before searches; if its free-tier usage response cannot be checked, searching fails closed. The engine subtracts a 50-request safety margin and reserves the estimated cost before issuing concurrent searches in the current server runtime. Source and usage metadata are cached 60 minutes and one minute respectively; search results are cached one hour, keyed by exact title/episode/language, and in-flight identical lookups are joined. Cache/limiter state is per runtime, not globally shared across Vercel/Cloudflare instances; the provider's own key limits remain the ultimate global cap. The route's 12/min/IP limiter is best-effort friction, not a global quota system.

The docs explicitly say keep ordinary keys off client devices, keep download links at Wyzie's official URL, do not rehost subtitle files, and count each source search/download against allowance. The acceptable-use policy requires lawful use and prohibits infringing public display/redistribution. This integration returns no file bytes and AI translations are disabled by default (`WYZIE_ALLOW_AI_TRANSLATION=false`); enable only after rights/legal review. If enabled, API AI rows are explicitly marked “Traduction automatique” and ranked after non-AI results. No user-provided API key or actual query was available in this workspace, so authenticated `/search`, `/usage`, and live subtitle results were not tested.

### DiziTurkish

The official player UI documents a series-slug and a TMDB/season/episode embed form. Fetch-based inspections of the same Eşref Rüya S1E1 URL with `lang=fr`, `lang=ar`, and `lang=en` returned the same player error, “video could not be loaded.” FR and AR pages showed translation-progress UI (FR 8/1600 at fetch time; AR 0/1600); EN selected English without the same translation-progress status. These are page-rendered controls, not verified rendering during video playback. They do not establish native subtitle tracks or reliable operation. Separate rights over third-party videos and terms authorizing Moveo's public use remain unresolved. Thus there are no verified mappings/languages and both adapter flags remain false. The CSP does not allow the DiziTurkish origin yet, because it is not registered/activated; adding it is deferred until the exact provider registration and rights gates pass.

### Other options

- OpenSubtitles: official documentation covers the current REST API and published 5/day anonymous or 20/day free-account downloads, with professional plans for higher-volume/platform use. No Moveo-wide key/terms approval was available; not connected.
- SubDL: current docs show a free API key and quotas, but it is deliberately not integrated as a shared production key per the task's stated policy constraint. BYOK is not added.
- SubtitleCenter: its current API docs state all `/api/v1` calls return 503 while paused. Not connected.
- Taab: public pages checked do not provide enough first-party API documentation, terms, and free access conditions to justify automation. Not connected.

## Validation and non-claims

Automated tests cover supported FR/AR/EN inputs, exact movie/episode coordinates, no-key graceful disablement, dynamic free source selection, secret non-disclosure, official URL allowlisting, caching/deduplication, 404/no-match, quota exhaustion, usage/source failures, timeout handling, DiziTurkish gating, preference fallback, native/human/AI ordering, and iframe external-track prohibition. They are synthetic contract tests and do not establish real provider playback or subtitle rendering. Full test suite: 720 passed, 0 failed; TypeScript, targeted ESLint for changed TypeScript, and production build passed. Full-repository ESLint was not rerun; the previous Phase 4.5 run found generated `.open-next` lint diagnostics and a pre-existing `StartedEpisodes.tsx` lint error.

No configured WYZIE key was present during implementation; do not expose or infer any key. No browser automation/player test was performed. The DiziTurkish fetch inspection is not playback validation. Moveo currently has no eligible legally approved Turkish video source and thus cannot deliver the requested end-to-end zero-friction Turkish playback flow yet.

## Remaining blockers

1. Obtain verified content rights / first-party authorization for any DiziTurkish episodes and test exact episode playback and subtitle display in a real browser.
2. Provision a server-side Wyzie key in deployment secrets and approve use of the underlying subtitle data; then test authenticated API responses and quota behavior.
3. Connect `SubtitleResolver` only to a player that Moveo controls and to a media source legally authorized for such playback. Never pass resolved Wyzie tracks to an iframe.
4. Persist `preferredSubtitleLanguage` in the account profile only after the app's user-profile schema/API is explicitly extended; current helper defaults to FR but no profile field or UI is wired in this phase.
