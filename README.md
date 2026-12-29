# বাজারদর (BazarDam)

**Live: https://bazardam.zerostudio.tech**

প্রতিদিনের বাজার দর — বাংলাদেশের ২২৩টি নিত্যপ্রয়োজনীয় পণ্যের দাম, source + date label সহ, আনুমানিক দাম হিসেবে চিহ্নিত। সম্পূর্ণ বাংলা UI, static site (কোনো build framework নেই), PWA + offline support।

## Features
- **২২৩টি পণ্য** (21 Dec 2026 scale-up): বাজার দর + সুপারশপ-মূল পণ্য (প্যাকেটজাত খাবার, ঘরোয়া পণ্য, দুধ, ফল, মাছ ইত্যাদি; `price_kind: supershop`, কার্ডে 🏪 চিহ্নিত — বাজারের দর বলে চালানো হয় না)
- **সুপারশপ রেফারেন্স দর** ১৯৬টি পণ্যে (`supershop` field: Shwapno ৭২টি / Meena Bazar / Unimart / Daily Shopping, shop + date label সহ); ঘরোয়া পণ্যের দর Shwapno official online listing থেকে, বাকি সুপারশপ দর অফিসিয়াল সুপারশপ সাইটের তালিকা থেকে (estimate নেওয়া হয় না)
- **বিভাগভিত্তিক দর** — ৮ বিভাগ (ময়মনসিংহ: DAM মেছুয়া বাজার ২৯ নভে ২০২৬, Smart Bazar BD পুনঃপ্রকাশ, ১৪টি পণ্য, পুরনো তারিখ label সহ); যে পণ্যের বিভাগীয় দর নেই সেটা ঢাকার দর বলে label করা থাকে, কখনো বিভাগীয় দর বলে চালানো হয় না
- **দর বাড়া/কমা alert**, **বাজার তালিকা + মোট খরচ**, **সাপ্তাহিক রিপোর্ট chart** (`weekly/`)
- Search, category filter, প্রতি পণ্যের আলাদা SEO page (`item/<slug>/`), দরের history chart
- **দর জানান** — user price report (+5 points, Supabase `bazardam_reports`, ledger-ready); এলাকা dropdown (ঢাকার ৮ এলাকা + ৭ বিভাগীয় শহর + অন্য) থেকে বাছতে হয়, `area_key`/`area_detail` সংরক্ষিত হয়
- **এলাকাভিত্তিক দাম** (`#area`) — এলাকা বেছে ব্যবহারকারীদের রিপোর্ট করা দর: পণ্য অনুযায়ী range/median, তারিখ ও রিপোর্ট সংখ্যা। নতুন রিপোর্ট `status='pending'` (⏳ যাচাই বাকি); অ্যাডমিন Supabase table editor-এ `status='approved'` করলেই ✅ যাচাই করা badge (public insert নিজে approve করতে পারে না, RLS-এ আটকানো; `rejected` public-এ দেখা যায় না)। কোনো এলাকার রিপোর্ট না থাকলে honest empty state — fake/seed local price নেই
- **বাজার vs সুপারশপ তুলনা** (`#compare`) — বাজার লিস্টের পরিমাণ ধরে ঢাকার বাজার মোট বনাম সুপারশপ (Shwapno/Meena Bazar/Unimart/Daily Shopping) মোট, সাশ্রয়, দোকান অনুযায়ী হিসাব, পণ্য অনুযায়ী কোথায় সস্তা। শুধু যেসব পণ্যের বাজার ও সুপারশপ দুই দরই আছে সেগুলোর উপর মোট; বাকিগুলো কারণসহ আলাদা তালিকায়
- **মাসিক পারিবারিক বাজেট** (`#budget`) — পরিবারের সদস্য সংখ্যা + ২০টি নিত্যপণ্যের editable মাসিক পরিমাণ (শুরুর অনুমান label সহ), বর্তমান দরে মাসিক খরচের range, জনপ্রতি/দিনপ্রতি হিসাব, share/copy; state localStorage-এ
- **রেসিপি খরচ ক্যালকুলেটর** (`#recipe`) — মুরগির বিরিয়ানি, খিচুড়ি, রুই মাছের ঝোল, মুরগি/গরুর মাংসের ঝোল, মসুর ডাল, মিশ্র সবজি, ডিমের ঝোল (৮টি); কয় জনের জন্য + প্রতি উপকরণের পরিমাণ (গ্রাম/মিলি/টি) editable, শুরুর অনুমান label সহ; মোট খরচ + জনপ্রতি খরচ, উপকরণের ছবি, share/copy। যে উপকরণের দাম তালিকায় নেই সেটা হিসাবে ধরা হয় না — আলাদা করে জানানো হয়; 🏪 চিহ্নিত উপকরণের দর সুপারশপ দর
- **আজকের অফার** (`#offers`) — শুধু সেসব সুপারশপ পণ্য যাদের তালিকায় নিয়মিত দাম (`supershop.regular_price`) ও অফার দাম দুটোই আছে: নিয়মিত vs অফার দাম, ছাড় %, সাশ্রয়, দোকান, যাচাইয়ের তারিখ। মেয়াদ (expiry) শুধু সূত্রে উল্লেখ থাকলেই (`supershop.offer_expires`) দেখানো হয়, নইলে নয়। 22 Dec 2026-এ ৫টি অফার (সব Shwapno, যাচাই 21 Dec 2026): হিমালয়া শ্যাম্পু ৫০%, ডোমেক্স ৩৬%, সার্ফ এক্সেল ২০%, বসুন্ধরা ডিটারজেন্ট ২০%, লাইফবয় হ্যান্ডওয়াশ ১৭% ছাড় — পুরনো যাচাইয়ের তারিখসহ label করা, অফার বদলাতে পারে বলে সতর্কবার্তা সহ
- **শেয়ার কার্ড** — হোমের টুল স্ট্রিপ থেকে canvas-এ তৈরি "আজকের বাজার দাম" PNG (1080×1350): ডেটার তারিখ, সবচেয়ে বেশি দাম-বদলানো ৩টি + নিত্যপণ্য মিলিয়ে ৮টি পণ্যের আসল দর, bazardam.zerostudio.tech; Web Share API (ছবিসহ) থাকলে শেয়ার, নইলে PNG ডাউনলোড
- **অ্যাকাউন্ট সিঙ্ক** (Phase C, 22 Dec 2026) — প্রোফাইলে ইমেইল+পাসওয়ার্ডে অ্যাকাউন্ট/লগইন (Supabase Auth, auto-confirm চালু আছে বলে signup-এই লগইন হয়ে যায়; পাসওয়ার্ড ভুললে ইমেইল লিংক)। ওয়াচলিস্ট, বাজার লিস্ট, পয়েন্ট ও রিপোর্ট সংখ্যা `bazardam_user_state`-এ সিঙ্ক হয় (RLS: নিজের row শুধু নিজে)। প্রথম লগইনে merge: ওয়াচলিস্ট union, লিস্ট union + পরিমাণ max(local, remote), পয়েন্ট/রিপোর্ট max — কখনো যোগ হয় না, তাই বারবার লগইনে দ্বিগুণ হয় না। লগআউটে ফোনের ডেটা থাকে। অ্যাকাউন্ট ঐচ্ছিক — ছাড়াও সব চলে। নোটিফিকেশন: অনুমতি + **সাইট খুললেই alert**; সার্ভার push sender নেই বলে ব্যাকগ্রাউন্ড পুশের দাবি করা হয় না (`notify_opt_in` ভবিষ্যতের জন্য সংরক্ষিত)
- **আজকের বাজার দাম SEO পেজ** (`/ajker-bazar-dam/`) — `tools/build.py` প্রতিবার বর্তমান data থেকে বানায়: তারিখসহ বাংলা title/meta, নিত্যপণ্যের দর, সবচেয়ে বেশি কমা/বাড়া, ক্যাটাগরি ও বিভাগের হিসাব (মোট ২২৩ মিলিয়ে), JSON-LD, sitemap-এ আছে। ডেটা পুরনো হলে পেজে ডেটার আসল তারিখই থাকে, "আজ" বলে চালানো হয় না
- **ভয়েস সার্চ** — সার্চ বাক্সে 🎤 বাটন, Web Speech API (`bn-BD`), শোনা নাম সরাসরি সার্চে যায়। ব্রাউজারে সাপোর্ট না থাকলে/অনুমতি না দিলে বাংলায় সৎ বার্তা; ভুয়া "শুনছি" state নেই
- **অ্যাডমিন প্যানেল** (`#admin`) — শুধু `bazardam_admins`-এ row থাকা অ্যাকাউন্টের জন্য (RLS দিয়ে): রিপোর্ট ✅ অনুমোদন/🚫 বাতিল/⏳ ফেরত, রিপোর্টের পয়েন্ট ও `payout_status`, ব্যবহারকারীদের পয়েন্ট ঠিক করা। অ্যাডমিন না হলে "আপনি অ্যাডমিন না" দেখায়; কেউ নিজে নিজেকে অ্যাডমিন করতে পারে না
- PWA install + offline (service worker `bazardam-v12`), প্রতি পণ্যের illustrated ছবি (SVG)

## Data sources
- **TCB** (Trading Corporation of Bangladesh) ও **DAM** (Department of Agricultural Marketing) — মূল বাজার দর
- বিভাগীয় দর: DAM জেলা/বিভাগীয় অফিসের daily ticker (`dam.<district>.gov.bd` / `dam.<division>div.gov.bd`); Chattogram CTG Seba-র DAM পুনঃপ্রকাশ থেকে
- সুপারশপ দর: অফিসিয়াল সুপারশপ সাইট থেকে (Shwapno shwapno.com, Agora agorasuperstores.com, Meena Bazar meenabazaronline.com, Daily Shopping dailyshoppingbd.com, Unimart unimart.online) — তৃতীয় পক্ষের aggregator-এর নাম/লিংক সাইটে থাকে না, estimate কখনো নেওয়া হয় না, শুধু shop-listed দর
- তেলাপিয়া যোগ হয়নি: 21 Dec-এ ঢাকার সরকারি/সুপারশপ দর listed source-এ ছিল না (শুধু estimate ছিল)

সব দরই আনুমানিক — বাজারে দর জায়গা ও সময় অনুযায়ী বদলায়। প্রতিটি দরের পাশে source ও তারিখ দেওয়া থাকে।

## Structure
- `index.html`, `css/style.css`, `js/app.js` — Bangla UI (Design 1, green market)
- `js/list.js` — বাজার তালিকা; `js/watch.js` — দর alert; `js/tools.js` — এলাকার দাম/তুলনা/বাজেট/রেসিপি/অফার/শেয়ার কার্ড; `js/config.js` — Supabase publishable (public) key
- `data/prices.json`, `data/history.json` — দরের data + daily snapshot
- `data/divisions.json` — বিভাগভিত্তিক দর (per-division source + date; Dhaka = `prices.json`)
- `js/data.js`, `item/<slug>/`, `sitemap.xml`, `manifest.webmanifest`, `sw.js` — generated, হাতে edit নয়
- `assets/items/<slug>.svg` — প্রতি পণ্যের ছবি, `tools/make_item_art.py` দিয়ে তৈরি
- `tools/build.py` — উপরের generated ফাইলগুলো আবার বানায়
- `tools/deploy.py` — Vercel project `bazardam`-এ manual deploy (git-link হলে push-এই auto-deploy হবে)
- `tools/reports.sql` — Supabase `bazardam_reports` table schema (status/area_key migration সহ, 22 Dec 2026-এ applied)
- `tools/account.sql` — Phase C schema: `bazardam_user_state`, `bazardam_admins`, `is_bazardam_admin()`, রিপোর্টে `user_id` + অ্যাডমিন RLS policy (22 Dec 2026-এ applied; Supabase প্রজেক্ট TechUnlock-এর সঙ্গে shared — auth user একই, BazarDam table আলাদা; redirect allow-list-এ `bazardam.zerostudio.tech/**` যোগ করা, site_url অপরিবর্তিত)
- `js/account.js` — অ্যাকাউন্ট/সিঙ্ক/অ্যাডমিন UI; `js/voice.js` — ভয়েস সার্চ; `ajker-bazar-dam/` — generated SEO পেজ
- `vercel.json` — `cleanUrls` + `trailingSlash`

## Daily update
1. সর্বশেষ TCB/DAM দর + অফিসিয়াল সুপারশপ রেফারেন্স + Shwapno official household/packaged দর `data/prices.json`-এ বসাও (`price_kind`/`supershop` label সৎ রাখো); বিভাগীয় দর `data/divisions.json`-এ refresh করো
1a. **বিভাগীয় দর refresh (প্রতিদিনের cron-এর কাজ):** DAM বিভাগীয় ticker থেকে `data/divisions.json` আপডেট করো (প্রতি বিভাগের source + data_date সৎ রাখো; ময়মনসিংহের মতো পুরনো হলে পুরনো তারিখই থাকবে, নতুন দর না পেলে বানাবে না)
1b. **অফার refresh (প্রতিদিনের cron-এর কাজ):** Shwapno (ও অন্য সুপারশপ) official listing-এ যেসব পণ্যে নিয়মিত দাম ও অফার দাম দুটোই দেখা যায়, শুধু সেগুলোর `supershop.regular_price` + `supershop.source_date` (যাচাইয়ের তারিখ) বসাও; অফার শেষ হলে `regular_price` সরিয়ে দাও। মেয়াদ শুধু listing-এ স্পষ্ট লেখা থাকলেই `supershop.offer_expires`-এ বসাবে — কখনো অনুমান করে মেয়াদ/ছাড় বানাবে না। যাচাই করা না গেলে পুরনো অফার পুরনো তারিখ label নিয়েই থাকবে
2. `data/history.json`-এ আজকের snapshot যোগ করো
3. `python3 tools/build.py` চালাও — এতে item পেজ, weekly, **`/ajker-bazar-dam/` SEO পেজ**, sitemap, SW সব নতুন data দিয়ে আবার তৈরি হয় (আলাদা করে SEO পেজ edit নয়)
4. Deploy: `python3 tools/deploy.py` (Vercel project `bazardam`; git-link এখনো হয়নি — repo তৈরি হলে push-এ auto-deploy হবে)
5. Deploy-এর পর live যাচাই: `/`, `/ajker-bazar-dam/` (তারিখ মিলিয়ে), `/sitemap.xml`

## অ্যাডমিন হওয়ার ধাপ (মালিকের জন্য)
1. সাইটে যাও → প্রোফাইল → নিজের ইমেইল + পাসওয়ার্ড দিয়ে "নতুন অ্যাকাউন্ট খুলুন" (auto-confirm, সাথে সাথে লগইন হবে)
2. Muse-কে বলো কোন ইমেইলে অ্যাকাউন্ট খুলেছ
3. Muse Supabase-এ `bazardam_admins`-এ ওই user-এর row যোগ করে দেবে — তারপর প্রোফাইলে "অ্যাডমিন" ব্যাজ ও `#admin` প্যানেল খুলবে

## Run locally
```bash
python3 -m http.server 8000
# http://localhost:8000
```

## Heritage V2 — visual refresh (review)
- Recovered all nine WebP paintings already served by the public BazarDam site and tracked them in `assets/art/`. They keep the existing illustration direction; they are not new source photographs. Seven original matching vector shortcut icons accompany them.
- Reworked all 224 existing catalog illustrations into a consistent heritage-colored SVG system, with explicit overrides for previously reused/misleading shapes; generated output contains 224 distinct files. These are illustrative depictions, not exact branded product photos.
- Fixed dashboard grid minimum-width causing right-edge controls to disappear, made category/division chips scroll within their own row, compacted search cards, adjusted hero cropping across sizes, and fixed small-screen layouts on generated report/detail pages.
- Clearly display the actual data date (Asia/Dhaka), an unknown-comparison card, and Dhaka fallback for essential prices outside Dhaka; no invented values. Existing data, reports, auth, shopping basket and alert functionality remain intact.
- Added focus states, reduced-motion support, and first-party art to PWA precache. Build regenerates SVGs and the service worker. Run `python3 tools/build.py` as usual after price updates.
- Artwork origin: pre-existing BazarDam site assets under `/assets/art/*.webp`; original vector artwork is generated locally from `tools/make_item_art.py` and `tools/make_heritage_icons.py`. No external third-party image source was added. Maintain existing owner art rights records before public release.
- Regression tests: `python3 -m unittest discover -s tests -p 'test_*.py'` for unique SVG and precache paths. Optional browser test: install Playwright locally (not committed), run `python3 -m http.server 8091` in a separate terminal, then `node tests/heritage-browser.cjs` (or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE`). Checks homepage, Banglish search, basket add and 3 generated page routes at 320/390/768/1024/1363/1440px. External service calls are blocked by this test; it does not validate live authentication or report submission.

### Appearance
The two selectable themes are **01 · Village Haat** (default) and **04 · Fresh Market Intelligence**. Choose the theme in the header; the same browser preference follows Home, item pages, weekly report and the daily-price page. Both use the same current market data, date/source and comparison rules. Hero illustrations are locally stored optimized WebP; both are precached for offline use. No account or database migration is required.
