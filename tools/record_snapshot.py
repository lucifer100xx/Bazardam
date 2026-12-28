#!/usr/bin/env python3
"""Append a new day of posted bounds; never rewrite history.
Explicit quote metadata only; do not infer grade or price basis from a name.
Run after verified daily data ingestion: python tools/record_snapshot.py --append
"""
import argparse, datetime, json, pathlib, tempfile, os
ROOT=pathlib.Path(__file__).resolve().parent.parent

def append_snapshot(data, history):
    day=data["data_date"]
    datetime.date.fromisoformat(day)
    if any(x["date"]>=day for x in history):
        raise ValueError("Snapshot date must be newer than all saved dates")
    rows, provenance={},{}
    for item in data["items"]:
        if item.get("source_date")!=day: continue
        lo,hi=item.get("price_low"),item.get("price_high")
        if not isinstance(lo,(int,float)) or not isinstance(hi,(int,float)) or not 0<lo<=hi: continue
        slug=item["slug"]
        rows[slug]=[lo,hi]
        meta={k:item[k] for k in ("source","unit","grade","price_basis","price_kind") if item.get(k)}
        # The input must explicitly record market; a shop listing isn't a bazar observation.
        if item.get("market"): meta["market"]=item["market"]
        if item.get("source_url"):meta["source_url"]=item["source_url"]
        provenance[slug]=meta
    if not rows: raise ValueError("No same-day observations")
    return history+[{"date":day,"items":rows,"provenance":provenance}]

if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("--append",action="store_true");args=p.parse_args()
    file=ROOT/"data/history.json"
    result=append_snapshot(json.loads((ROOT/"data/prices.json").read_text()),json.loads(file.read_text()))
    print(result[-1]["date"],len(result[-1]["items"]),"same-day observations")
    if args.append:
        with tempfile.NamedTemporaryFile(mode="w",dir=file.parent,delete=False,encoding="utf8") as f:
            json.dump(result,f,ensure_ascii=False,separators=(",",":"));f.write("\n")
        os.replace(f.name,file)
