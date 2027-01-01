#!/usr/bin/env python3
"""Fetch DAM district retail prices from MoA agri-service API and merge
into data/divisions.json (8 division HQ districts).

Source: https://moa-services.com/agri-service (Ministry of Agriculture /
Department of Agricultural Marketing, keyless JSON; robots.txt allows all).
Polite: 1 dropdown fetch + <=8 district POSTs/day, 1s gap, own UA.
Validation: only low<=high, both present, sane vs Dhaka price (0.3x-3x);
anomalies are withheld, never corrected/invented. Avg field ignored
(upstream sometimes halves it). Barishal HQ may have no data -> old
labelled data kept as-is.
Daily cron: fetch_moa.py -> build.py -> deploy.py
"""
import json, pathlib, time, datetime, urllib.request
ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://moa-services.com/agri-service"
UA = {"User-Agent": "BazarDam/1.0 (bazardam.zerostudio.tech; daily price update)",
      "Content-Type": "application/json", "Accept": "application/json"}
HQ = {"chattogram": 8, "khulna": 27, "rajshahi": 15, "barishal": 33,
      "sylhet": 36, "rangpur": 59, "mymensingh": 62}  # dhaka = prices.json
# BazarDam slug -> MoA commodity ids in priority order (first present wins).
# Curated by English name from /common-all-dropdowns commodityNameList.
MAP = {
 "potato": [945, 944, 947, 943], "onion-local": [831],
 "fine-rice-miniket": [602, 1017], "fine-rice-nazirshail": [601],
 "medium-rice-paijam": [605, 603, 1016],
 "medium-rice-brri-dhan28": [603, 1016],
 "coarse-rice-swarna-china-irri": [604, 1015],
 "aromatic-polao-rice-loose": [740], "farm-eggs": [682, 683],
 "broiler-chicken": [2998], "sonali-chicken": [2999],
}
# name-pattern fallbacks resolved against dropdown English names
PATTERNS = {
 "garlic-local": ["garlic (local)", "garlic-local"],
 "ginger-local": ["ginger (local)", "ginger-local"],
 "green-chilli": ["green chilli", "green chili"],
 "turmeric-local": ["turmeric (local)", "turmeric-local"],
 "tomato": ["tomato"], "brinjal-aubergine": ["brinjal"],
 "cucumber": ["cucumber"], "cabbage": ["cabbage"],
 "cauliflower": ["cauliflower"], "carrot": ["carrot"],
 "bitter-gourd-korola": ["bitter gourd"], "pointed-gourd-potol": ["pointed gourd"],
 "bottle-gourd-lau": ["bottle gourd"], "ridge-gourd-jhinga": ["ridge gourd"],
 "snake-gourd-chichinga": ["snake gourd"], "sponge-gourd-dhundol": ["sponge gourd"],
 "ash-gourd-chal-kumra": ["ash gourd"], "hyacinth-bean-shim": ["hyacinth", "country bean", "shim", "bean (shim"],
 "yardlong-bean-borboti": ["yard long bean", "yardlong"],
 "radish-mula": ["radish"], "green-papaya": ["green papaya", "papaya (green)"],
 "sweet-pumpkin": ["sweet pumpkin", "pumpkin"], "sweet-potato": ["sweet potato"],
 "taro-stolon-kochur-loti": ["kochur loti"], "lemon": ["cagoji lemon", "kagoji lemon"], "banana-sagor": ["banana-sagor", "banana (sagor", "sagor banana"],
 "pineapple": ["pineapple"], "guava": ["guava"], "ripe-papaya": ["ripe papaya"],
 "beef": ["beef"], "mutton-goat-meat": ["mutton"],
 "rohu-rui-fish": ["rohu fish", "rui fish", "rohu (", "rui ("], "katla-fish": ["katla"],
 "tilapia-fish": ["tilapia"], "pangas-fish": ["pangas"],
 "hilsa": ["hilsha", "hilsa", "ilish"], "red-lentils-medium-grain": ["lentils - desi-broken", "red lentil"],
 "mung-dal": ["mung", "moog"], "chickpeas": ["chickpea", "chola"],
 "sugar": ["sugar (local)", "sugar (imported)"], "soybean-oil-loose": ["soybean oil"],
 "mustard-oil": ["mustard oil"], "liquid-milk": ["cow milk (liquid)", "milkvita (liquid)"],
 "wheat-flour-atta-loose": ["atta (", "atta -", "wheat flour"], "maida-refined-flour-loose": ["flour (loose)"],
 "iodised-salt-packaged": ["iodized salt", "iodised salt"], "dates-ordinary-grade": ["dates", "date ("],
 "coconut": ["coconut (", "coconut -"], "capsicum": ["capsicum"],
 "green-banana-kacha-kola": ["green banana"], "turnip-shalgom": ["turnip"],
 "deshi-native-chicken": ["deshi chicken", "native chicken", "chicken (local)", "local chicken", "chicken deshi"],
 "duck-meat": ["duck meat"],
}
def req(path, payload=None):
    # MoA server intermittently truncates chunked responses
    # (IncompleteRead, seen 2027-01-01); retry the same request
    # instead of treating a truncated read as "no data that date".
    last = None
    for attempt in range(5):
        r = urllib.request.Request(BASE + path,
            data=json.dumps(payload).encode() if payload else None, headers=UA)
        try:
            with urllib.request.urlopen(r, timeout=30) as resp:
                return json.loads(resp.read().decode())
        except Exception as e:
            last = e
            time.sleep(2 * (attempt + 1))
    raise last
def main():
    drop = req("/common-all-dropdowns")["data"]
    commodities = {c["value"]: c for c in drop["commodityNameList"]}
    by_name = {}
    for c in drop["commodityNameList"]:
        by_name.setdefault((c.get("text_en") or "").strip().lower(), c["value"])
    mapping = dict(MAP)
    for slug, pats in PATTERNS.items():
        ids = [v for name, v in by_name.items()
               if any(p in name for p in pats)]
        # shortest English name = most generic listing first
        ids.sort(key=lambda i: len(commodities[i].get("text_en") or ""))
        if ids: mapping[slug] = ids[:3]
    print("mapped slugs:", len(mapping))
    for slug, ids in sorted(mapping.items()):
        print(" ", slug, [(i, commodities[i].get("text_en")) for i in ids])
    prices = json.loads((ROOT / "data/prices.json").read_text())
    dhaka = {i["slug"]: i for i in prices["items"]}
    dv = json.loads((ROOT / "data/divisions.json").read_text())
    divs = {d["key"]: d for d in dv["divisions"]}
    today = datetime.date.today()
    for key, district_id in HQ.items():
        rows, used_date = None, None
        for back in range(0, 8):
            date = (today - datetime.timedelta(days=back)).isoformat()
            time.sleep(1)
            try:
                res = req("/crop-price-info/reports/price-report/market-daily-price-report",
                          {"division_id": [], "district_id": [district_id],
                           "upazila_id": [], "market_id": [],
                           "price_type_id": ["Retail", "Wholesale"],
                           "select_type": "Daily", "year": 0, "month_id": 0,
                           "week_id": 0, "price_date": date})
            except Exception as e:
                print(key, date, "fetch error", e); continue
            if res.get("success") and res.get("data"):
                rows, used_date = res["data"], date; break
        if not rows:
            print(key, "no MoA data in last 8 days; keeping",
                  divs[key]["data_date"], "labelled data"); continue
        by_id = {r["commodity_id"]: r for r in rows}
        items, withheld = {}, []
        for slug, ids in mapping.items():
            for cid in ids:
                r = by_id.get(cid)
                if not r: continue
                try:
                    lo, hi = float(r["r_lowestPrice"]), float(r["r_highestPrice"])
                except (TypeError, ValueError):
                    continue
                if not (0 < lo <= hi):
                    withheld.append((slug, lo, hi)); break
                ref = dhaka.get(slug)
                if ref:
                    mid = (ref["price_low"] + ref["price_high"]) / 2
                    if mid and not (0.3 * mid <= (lo + hi) / 2 <= 3 * mid):
                        withheld.append((slug, lo, hi)); break
                c = commodities.get(cid, {})
                unit = {2: "kg", 3: "litre", 5: "hali (4 pieces)"}.get(
                    r.get("unit_retail") or c.get("unit_retail"))
                entry = {"price_low": round(lo), "price_high": round(hi),
                         "source_item": (c.get("text_bn") or "").strip()}
                if unit and ref and unit != ref["unit"]:
                    entry["unit"] = unit
                items[slug] = entry
                break
        d = divs[key]
        # only replace when MoA data is at least as fresh as stored data
        if used_date >= str(d.get("data_date") or ""):
            d["items"] = items; d["data_date"] = used_date
            d["source"] = "DAM জেলা বাজার দর (কৃষি মন্ত্রণালয় API)"
            d["source_url"] = BASE
            d["note"] = "কৃষি বিপণন অধিদপ্তর (DAM)-এর জেলা বাজার জরিপের খুচরা দর।"
            print(key, used_date, len(items), "items, withheld", withheld)
        else:
            print(key, "MoA", used_date, "older than stored",
                  d["data_date"], "; kept stored")
    # Preserve division snapshots so the daily বাড়লো/কমলো report can
    # diff the last two states per division (never rewrite history).
    hist_file = ROOT / "data/divisions-history.json"
    try:
        entries = json.loads(hist_file.read_text())
    except Exception:
        entries = []
    state = {"recorded_at": datetime.datetime.now(
        datetime.timezone(datetime.timedelta(hours=6))).isoformat(timespec="seconds"),
        "divisions": [{"key": d["key"], "data_date": d.get("data_date"),
                       "items": d.get("items", {})} for d in dv["divisions"]]}
    sig = json.dumps(state["divisions"], sort_keys=True, ensure_ascii=False)
    if not entries or json.dumps(entries[-1].get("divisions"), sort_keys=True,
                                 ensure_ascii=False) != sig:
        entries.append(state)
        hist_file.write_text(json.dumps(entries, ensure_ascii=False, indent=1))
    dv["updated_at"] = datetime.datetime.now(
        datetime.timezone(datetime.timedelta(hours=6))).isoformat(timespec="seconds")
    (ROOT / "data/divisions.json").write_text(
        json.dumps(dv, ensure_ascii=False, indent=1))
if __name__ == "__main__":
    main()
