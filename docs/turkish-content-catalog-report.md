# Turkish content catalog — Phase 4.2

Date: 2026-12-05 (UTC)

## Admission policy and implementation

- `/turkiye` no longer queries TMDB discover/search or displays TMDB-only titles. It requests `/api/turkish-catalog`, which admits only records referenced by a Turkish-provider offer passing the strict legal authorization, documented embed integration, exact listing, and FR/AR/EN same-unit evidence gates.
- TMDB IDs and metadata are optional enrichment on an already qualified provider record. Matching is only by exact supplied TMDB identity; otherwise identity remains provider-scoped. Duplicate qualified offers for an exact TMDB match are merged.
- The current verified provider feed is intentionally empty: no candidate provider passed rights, integration and actual playback/subtitle verification. Thus the catalog correctly shows no titles instead of promoting unverified listings. No fabricated 20-film/20-series quota.
- New API is paginated, cached briefly, and supports type, search, genre and sort. No provider scraping, stream extraction, proxy, DRM circumvention, subtitle file downloads, or parallel player was added. Existing detail/player features are untouched.

## Audit findings

Public pages observed current series/episode listings on 3isk, Krmzy and LodyNet (resolved to lodynet.top). CimaLight's inspected domain was parked; oscartv.com was listed for sale. These observations do not establish lawful availability, authorized embedding, accessible episodes, subtitle tracks or playback. Eseek remains unestablished. See `turkish-provider-discovery-report.md` and `turkish-provider-validation-report.md`.

## Verification and explicit limitations

Automated unit tests cover empty/TMDB-only admission, evidence on the same episode, authorization gates, exact-ID deduplication and missing episode identity. Automated checks do not prove provider access. No live iframe/player, real playback, episode subtitle rendering, 20-film/20-series campaign, or title/season/episode coverage was completed. Zero providers are TRILINGUAL CONFIRMED. Exact-title language claims remain absent until evidence exists.

## Related reports

- `docs/turkish-provider-discovery-report.md`
- `docs/turkish-provider-validation-report.md`
- `docs/turkish-provider-coverage-report.md`
