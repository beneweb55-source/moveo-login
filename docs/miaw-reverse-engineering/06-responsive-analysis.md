# Responsive analysis

## Status: not measured

Requested viewports: desktop **1440 × 1000**, laptop **1280 × 800**, tablet **768 × 1024**, mobile **390 × 844**, small mobile **360 × 800**. None were loaded in the MIAW browser because Chromium navigation to the public origin fails with `net::ERR_CONNECTION_CLOSED`. The page-fetch service supplies a single text representation without a viewport or device scale. It cannot answer layout measurements.

| Property | Desktop | Laptop | Tablet | Mobile | Small mobile |
|---|---|---|---|---|---|
| Browser capture / screenshot | Blocked | Blocked | Blocked | Blocked | Blocked |
| Header / nav transformation | Unknown | Unknown | Unknown | Unknown | Unknown |
| Hero dimensions / image crop | Unknown | Unknown | Unknown | Unknown | Unknown |
| Poster size / grid columns | Unknown | Unknown | Unknown | Unknown | Unknown |
| Card rows / carousel cards visible | Unknown | Unknown | Unknown | Unknown | Unknown |
| Text wrapping / button placement | Unknown | Unknown | Unknown | Unknown | Unknown |
| Footer columns / ordering | Unknown | Unknown | Unknown | Unknown | Unknown |
| Breakpoint thresholds | Unknown | Unknown | Unknown | Unknown | Unknown |
| Overflow / sticky behavior | Unknown | Unknown | Unknown | Unknown | Unknown |

## Content-level responsive implications (not measured behavior)

The fetched text contains navigation-oriented links, image-heavy horizontal-shelf-like content, long lists, synopsis text, multiple controls and interactive seasons/episodes. That tells us which content needs responsive treatment in a reconstruction, but does **not** prove whether MIAW switches to carousels, changes column counts, hides metadata, makes a drawer, or changes hero size. Do not convert these implications into claimed breakpoints.

## MOVEO notes

The previous MOVEO QA measured its own homepage at all five target viewports and found no horizontal overflow. Those measurements are evidence about MOVEO only and are stored in `docs/visual-qa/browser-qa-results.json`; they cannot serve as a MIAW responsive comparison. A real MIAW viewport session is a hard prerequisite before claiming responsive reverse engineering or fidelity.
