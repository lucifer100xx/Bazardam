#!/usr/bin/env python3
"""Merge verified shop prices into data/prices.json shops[].

Input: tools/shop_prices_YYYY-MM-DD.json  {items: {slug: [entry, ...]}}
entry: {shop, price_per_unit, unit, pack, source_url, date, stale?}
Rules: stale entries are NEVER published; unit-unstated packs skipped;
existing supershop entry is kept as a shops[] member; one entry per shop
(newest wins); supershop = cheapest shops[] entry (back-compat).
Daily cron: collect -> merge_shops.py -> build.py -> deploy.py
"""
import json, pathlib, sys, re
ROOT = pathlib.Path(__file__).resolve().parent.parent
src = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else \
    sorted((ROOT / "tools").glob("shop_prices_*.json"))[-1]
collected = json.loads(src.read_text())
data = json.loads((ROOT / "data/prices.json").read_text())
items = {i["slug"]: i for i in data["items"]}
added = skipped = 0
for slug, entries in collected.get("items", {}).items():
    item = items.get(slug)
    if not item:
        print("skip unknown slug", slug); skipped += 1; continue
    shops = {s["shop"]: s for s in (item.get("shops") or
             ([item["supershop"]] if item.get("supershop") else []))}
    for e in entries:
        if e.get("stale"):
            print("skip stale", slug, e["shop"], e.get("date")); skipped += 1; continue
        if "unit unstated" in (e.get("pack") or ""):
            print("skip unit-unstated", slug, e["shop"]); skipped += 1; continue
        # Official-link guard (user rule 28 Dec): aggregator URLs never
        # reach the site; known shops link to their official store only.
        OFFICIAL = {"Shwapno": "https://shwapno.com/",
                    "Agora": "https://agorasuperstores.com/",
                    "Meena Bazar": "https://meenabazaronline.com/",
                    "Daily Shopping": "https://dailyshoppingbd.com/",
                    "Unimart": "https://unimart.online/",
                    "Chaldal": "https://chaldal.com/"}
        url = str(e.get("source_url", ""))
        if "bazar"+"plan" in url.lower() or not url.startswith("https://"):
            url = OFFICIAL.get(e["shop"], "")
            if not url:
                print("skip non-official url", slug, e["shop"]); skipped += 1; continue
        e = dict(e, source_url=url)
        m = re.search(r"\d{4}-\d{2}-\d{2}", str(e.get("date", "")))
        price = round(float(e["price_per_unit"]))
        shops[e["shop"]] = {
            "price_low": price, "price_high": price, "unit": e["unit"],
            "shop": e["shop"],
            "source": f"সুপারশপ/অনলাইন দর — {e['shop']} (তালিকাভুক্ত দর)",
            "source_url": e["source_url"],
            "source_date": m.group(0) if m else data["data_date"],
            "source_item": item["name_bn"], "pack": e.get("pack", "")}
        added += 1
    if shops:
        item["shops"] = sorted(shops.values(),
                               key=lambda s: (s["price_low"] + s["price_high"]) / 2)
        item["supershop"] = item["shops"][0]
# every item with a supershop gets shops[] so UI/compare see one shape
for item in data["items"]:
    if item.get("supershop") and not item.get("shops"):
        item["shops"] = [item["supershop"]]
(ROOT / "data/prices.json").write_text(
    json.dumps(data, ensure_ascii=False, indent=1))
multi = sum(1 for i in data["items"] if len(i.get("shops") or []) > 1)
by_shop = {}
for i in data["items"]:
    for s in i.get("shops") or []:
        by_shop[s["shop"]] = by_shop.get(s["shop"], 0) + 1
print(f"merged {added} entries from {src.name}, skipped {skipped}, "
      f"multi-shop items {multi}, coverage {by_shop}")
