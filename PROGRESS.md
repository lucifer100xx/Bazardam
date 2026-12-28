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

## V5 — Village Haat and Fresh Market Intelligence (28 Dec 2026)
- Owner selected mockups 01 and 04 only, removing the prior visible theme. Village Haat is the default, with original rural Bangladesh watercolor market hero, cream paper and green accents; Fresh Market Intelligence has original botanical grocery/river artwork, forest-green navigation, clean sage/ivory surfaces and a comparison-first desktop layout with basket/weekly chart beside essentials. Real Bengali interface, product illustrations and actual price/date/source data retained. No sample mockup figures used.
- Theme selection on home, static item, daily-price and weekly report pages uses only a local appearance preference and works offline. Mobile 2-column essentials, compact hero/source card, five-item bottom navigation and scrollable categories; desktop top navigation, account and location controls. Reduced-motion behavior preserved.
- Original source visual mockups used to generate two standalone, text-free hero assets; optimized local WebP 1800×600. No external requests for the artwork. Previous artwork files retained for compatibility but their former dashboard theme is not exposed.
- Fixed pre-existing PWA/weekly missing js/weekly.js reference: weekly report is already server-generated static HTML. Precache contains both new artwork variants; cache only successful same-origin responses, retain unrelated caches, and recover gracefully if offline. Updated generator so daily builds retain the theme behavior and valid worker paths.
- Verified: both Python catalog/SW asset tests (all 224 distinct product illustrations), all original browser cases at 320/390/768/1024/1363/1440 including search, add-to-basket, item/weekly/day pages; new actual Chromium theme tests at five responsive widths across home and three standalone routes, unchanged price summaries, search/persistence and verified offline asset switching after reload. Desktop/mobile screenshots visually checked. No production deployment, account or price data changes.

## V6 — Transparent price intelligence (28 Dec 2026)
- Home separates 69 market-priced and 155 supershop-priced products. Regional browsing shows actual regional coverage; historical summary and fixed basket are explicitly Dhaka-only. No invented regional history or mixed-unit average.
- Weekly interactive periods (7/30/90 days and actual snapshot date selectors), search, category/change filters, lower/upper/midpoint observations, category coverage, watchlist controls, copyable report. Fixed basket uses 5 kg BRRI dhan28 rice + 1 kg medium red lentils; missing days are gaps, never interpolation. 68/69 market rows (68/224 catalog) for the latest week, midpoint arithmetic mean +10.3%; this is **not inflation**. Legacy records lack grade/source/basis provenance; range width changes are distinguished from both bounds moving.
- Compare: require equal units, exclude fish/meat and ambiguous packs unless explicit matching comparison key. Generic same-unit figures remain indicative, not guaranteed savings. No winner badges on product cards. Offers distinguish stale, expired, unknown and recent recorded listings, with expiry unknown where not supplied.
- Signup/reset require at least 8 characters in browser and application action; sign-in still accepts valid existing shorter passwords. Auth/RLS SQL reviewed, not a live security audit. **Supabase server minimum must be set to 8 by the project owner**, after checking the shared TechUnlock project impact; do not forcibly reset existing passwords or change auto-confirm settings without separate approval. Enable MFA for admin accounts and test actual authenticated authorization before public launch. No production settings, accounts or price data changed.
- Prospective snapshot helper `python tools/record_snapshot.py` previews a new same-day snapshot; `--append` appends only a newer date and preserves existing historical rows. Supply verified `source_date`, `source`, `market`, `unit`, `grade`, `price_kind`, and `price_basis` at ingestion; missing fields stay missing. `comparison_key` must describe a source-verified matching grade/weight/pack, not be inferred from a slug. `python tools/build.py --analytics-only` rebuilds browser data and weekly report without regenerating the rest of the static catalog.
- Verification: 6/6 analytics tests, 3/3 Python tests (includes all 224 distinct illustrations, SW assets and append-only history), Chromium original six-width regression 320–1440, both themes and real offline reload, focused V6 browser checks for Chattogram scope, fixed basket, fish grade exclusion, stale offers, short signup rejection without sending a real request, weekly periods/category/search/signal and 320/390/768/1440 widths. No actual price/history/division JSON changed. Physical Android and live post-deploy checks remain separate.
- Recovery-link regression also fixed: the URL hash replacement now opens Profile directly. Mocked recovery user verifies 7-character submission does not reach Auth, while 8-character submission reaches the mocked endpoint; no live Auth requests.
