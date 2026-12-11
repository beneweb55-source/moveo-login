# MOVEO OMEGA redesign

An active, evidence-bounded redesign of MOVEO. The OMEGA foundation is in place, but the product-wide reconstruction remains in progress; route completion status is tracked explicitly rather than inferred from shared styling.

## Deliverables

1. [Reference analysis and access limits](01-reference-analysis.md) — independent MIAW/MOVIX text research; browser evidence clearly bounded.
2. [Design system](02-design-system.md) — shared tokens, component and accessibility principles.
3. [Component architecture](03-component-architecture.md) — modified and preserved source surfaces.
4. [Route reconstruction](04-route-reconstruction.md) — existing route map and no-fabrication decisions.
5. [Player/provider UX](05-player-redesign.md) — active player boundary, localized source-panel treatment and validation blocker.
6. [Responsive/browser validation](06-responsive-validation.md) — six widths, responsive routes, Axe and performance smoke scope.
7. [Implementation report](07-implementation-report.md).
8. [Final validation ledger](08-final-validation.md).
9. [Phase 2 route-by-route implementation audit](09-phase-2-audit.md) — conservative completion matrix, actual player integration, configuration investigation, and remaining acceptance gates.
10. [Phase 2 visual QA and comparison](10-phase-2-visual-comparison.md) — prior/new representative screenshot observations, full-page capture scope, interactions, Axe and evidence limits.
11. Actual MOVEO browser screenshots: [`screenshots/`](screenshots/); machine-readable measurements/results: [`browser-validation.json`](browser-validation.json); Phase 2 captures: [`phase2-screenshots/`](phase2-screenshots/) and [`phase2-visual-validation.json`](phase2-visual-validation.json).
12. Phase 2.1 continuation: current whole-app route states, bug fixes, implementation scope and evidence in the final section of [09-phase-2-audit.md](09-phase-2-audit.md); 60 updated screenshots and browser metrics in [`phase2.1-screenshots/`](phase2.1-screenshots/) and [`phase2.1-visual-validation.json`](phase2.1-visual-validation.json).

MIAW-specific text research and its no-screenshot limitation remain in [`../miaw-reverse-engineering/`](../miaw-reverse-engineering/).

## Status

Phase 2.1 continues on the current active branch. This pass corrected global text-selection and failure-state bugs, improved the detail/person/list/error-route shells, added a branded 404 and route error boundary, and produced a new route-by-route browser evidence set. It is still not a complete reconstruction: the admin dashboard, populated home/search/catalogues, account settings and active player/episode behavior have not been fully rebuilt and verified. This runtime has no `TMDB_API_KEY` or `DATABASE_URL`; the reference sites still have no browser-observed visual evidence. Do not infer app-wide completion, populated-data behavior, provider availability, playback success or a similarity score. See the final section of [the Phase 2 audit](09-phase-2-audit.md) for current route status and limits.
