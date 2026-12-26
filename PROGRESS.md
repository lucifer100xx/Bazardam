# BazarDam V3 — Market Intelligence & Mobile UX (review branch)

Status: review only. Production (main / bazardam.zerostudio.tech) not overwritten, not merged.

## Bug references reproduced from screenshots
- Home empty basket: basket.webp stretched tall (flex card height drove image height).
- Item page (semolina-suji): 6-tab emoji bottom nav wrapped profile into a second row; oversized duplicated artwork pushed price down.

## Phase 1 — Mobile
- Unified 5-tab bottom nav (হোম, প্রতিবেদন, ঝুড়ি, পছন্দ, আরও) with inline SVG icons, `repeat(5,minmax(0,1fr))`, nowrap, safe-area padding, active state, generated pages (weekly/item/ajker) share `bottom_nav()` in tools/build.py; home keeps its 5 view buttons.
- Basket illustration: `object-fit:contain`, max-height 120px mobile / 180px desktop, compact horizontal card.
- Item artwork capped 150px (max 180px) on phones; price above fold; 16px gutters; tables/chips scroll inside own container; 44px targets; visible focus; prefers-reduced-motion; print hides nav.

## Phase 2 — Weekly intelligence (/weekly/, js/weekly.js)
- 7/30/90-day + custom range, previous/next week; dynamic comparable count + coverage % (not hardcoded), up/down/flat, median + average midpoint change, explicit "not nationwide inflation".
- Snapshot date vs original source date distinguished; supershop-kind excluded and counted; missing snapshot excluded and counted; range-width uncertainty noted.
- Category breakdown, searchable/filterable/sortable comparable table with sparklines, watchlist report, household basket same-quantity comparison with coverage, CSV export, print/PDF, shareable Bengali report PNG (Web Share or download).

## Phase 3 — Product detail
- Compact artwork, existing shop comparison/source dates/related/watchlist/basket controls preserved; history chart now shows min/max midpoint + snapshot count, missing days not invented.

## Phase 4 — Quality
- `python3 tools/build.py` OK (224 items, 227 urls, data_date 2026-12-26).
- `python3 -m unittest discover -s tests` — 6/6 pass incl. new tests/test_v3.py (5-tab nav, CSS guards, coverage math, weekly features).
- `node --check js/weekly.js` OK.
- Limitation: Playwright/Chromium could not be installed in this environment (pip externally-managed; venv browser download failed), so before/after screenshots at 390x844 and width matrix were NOT captured. CSS/DOM assertions cover nav-wrap and image-distortion guards; visual verification still needed before merge.
- History currently spans 2026-12-20..26 (7 snapshots), so 30/90-day views honestly fall back to available snapshots.

## Data methodology
History snapshots only; identical slug/unit; midpoint percent; official market vs supershop never mixed silently; no invented prices.
