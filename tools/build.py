#!/usr/bin/env python3
"""BazarDam build: data/prices.json -> js/data.js, item pages, sitemap, manifest, sw."""
import json, pathlib, html, shutil, datetime, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
data = json.loads((ROOT/"data/prices.json").read_text())
hist = json.loads((ROOT/"data/history.json").read_text()) if (ROOT/"data/history.json").exists() else []
items = data["items"]
# Regression guard (user rule 28 Dec 2026): no third-party aggregator
# name/link anywhere in published data; supershop links official only.
_blob=json.dumps(data,ensure_ascii=False).lower()
assert "bazar"+"plan" not in _blob, "aggregator name/link in prices.json - fix data before build"
divdata = json.loads((ROOT/"data/divisions.json").read_text()) if (ROOT/"data/divisions.json").exists() else {"divisions":[]}
data["divisions"] = divdata.get("divisions", [])
data["history"] = hist
try:
    if "--analytics-only" not in sys.argv:
        import make_item_art; make_item_art.main()
        import make_heritage_icons
except Exception as e:
    print("item art generation skipped:", e)
BN = lambda n: str(n).translate(str.maketrans("0123456789","০১২৩৪৫৬৭৮৯"))
CAT = {"chal-dal":"চাল-ডাল","tel-chini":"তেল-চিনি","sobji":"সবজি","mach-mangsho":"মাছ-মাংস",
       "dim-dudh":"ডিম-দুধ","mosla":"মসলা","fol":"ফল","packaged":"প্যাকেটজাত খাবার","household":"ঘরোয়া পণ্য","onnanno":"অন্যান্য"}
# Zero Conflict mother-company branding footer (all generated pages)
ZC_FOOTER = '<footer class="zcfoot"><a class="zcbrand" href="https://zeroconflict.tech" target="_blank" rel="noopener"><svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false"><rect width="28" height="28" rx="7" fill="#111"/><path d="M8.5 8.5h11l-11 11h11" fill="none" stroke="#fff" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Zero Conflict-এর একটি প্রোডাক্ট</span></a><div class="zcother"><span>আমাদের অন্য প্রোডাক্ট</span><nav aria-label="আমাদের অন্য প্রোডাক্ট"><a href="https://busbondhu.zerostudio.tech" target="_blank" rel="noopener">BusBondhu</a><a href="https://techunlock.tech" target="_blank" rel="noopener">TechUnlock</a><a href="https://pcbuilder.zerostudio.tech" target="_blank" rel="noopener">PC Builder</a><a href="https://researchdesk.zerostudio.tech" target="_blank" rel="noopener">ResearchDesk</a><a href="https://zerostudio.tech" target="_blank" rel="noopener">Explore our more products</a></nav></div></footer>'
ICON = {"chal-dal":"🍚","tel-chini":"🫙","sobji":"🥬","mach-mangsho":"🐟","dim-dudh":"🥚","mosla":"🌶️","fol":"🍋","packaged":"🍪","household":"🧴","onnanno":"🧂"}
def bottom_nav(active=""):
    def cls(k): return ' class="active" aria-current="page"' if k==active else ''
    ic=lambda p:f'<span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p}</svg></span>'
    return ('<nav class="bottom" aria-label="প্রধান নেভিগেশন">'
      f'<a{cls("home")} href="/">{ic("<path d=\'M4 11 12 4l8 7v9h-5v-6H9v6H4z\'/>")}হোম</a>'
      f'<a{cls("reports")} href="/weekly/#daily-report">{ic("<path d=\'M5 20V10M12 20V4M19 20v-8\'/>")}প্রতিবেদন</a>'
      f'<a{cls("basket")} href="/#bazarlist"><span class="navicon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 10h14l-1.6 9h-10.8Z"/><path d="M8.5 10 12 4l3.5 6M9 14v3M12 14v3M15 14v3"/></svg><i class="navbadge listbadge" hidden></i></span>ঝুড়ি</a>'
      f'<a{cls("favorites")} href="/#watch">{ic("<path d=\'M12 20s-7-4.6-9-9C1.6 7.6 4 4.5 7.3 4.5c2 0 3.7 1.1 4.7 2.7 1-1.6 2.7-2.7 4.7-2.7C20 4.5 22.4 7.6 21 11c-2 4.4-9 9-9 9Z\'/>")}পছন্দ</a>'
      f'<a{cls("more")} href="/#profile">{ic("<rect x=\'4\' y=\'4\' width=\'7\' height=\'7\' rx=\'1.5\'/><rect x=\'13\' y=\'4\' width=\'7\' height=\'7\' rx=\'1.5\'/><rect x=\'4\' y=\'13\' width=\'7\' height=\'7\' rx=\'1.5\'/><rect x=\'13\' y=\'13\' width=\'7\' height=\'7\' rx=\'1.5\'/>")}আরও</a></nav>')
def price(i): return f"৳{BN(i['price_low'])}" if i['price_low']==i['price_high'] else f"৳{BN(i['price_low'])} - {BN(i['price_high'])}"
def chart(slug):
    pts=[(h["date"],h["items"][slug]) for h in hist if slug in h.get("items",{})]
    if len(pts)<2: return "<p class='sub'>ইতিহাস তৈরি হচ্ছে — প্রতিদিনের আপডেটে চার্ট বড় হবে।</p>"
    vals=[(a+b)/2 for _,(a,b) in pts]; lo,hi=min(vals),max(vals); rng=(hi-lo) or 1
    W,H,L,R,T,B=360,120,64,12,10,18
    xy=[(L+k*(W-L-R)/(len(vals)-1), T+(hi-v)/rng*(H-T-B)) for k,v in enumerate(vals)]
    line=" ".join(f"{x:.0f},{y:.0f}" for x,y in xy)
    dots="".join(f"<circle cx='{x:.0f}' cy='{y:.0f}' r='4' fill='#064653'/>" for x,y in xy)
    labels="".join(f"<text x='{x:.0f}' y='{H-2}' font-size='9' text-anchor='middle' fill='#63796a'>{BN(d[5:])}</text>" for (d,_),(x,y) in zip(pts,xy))
    axis=""
    for v in sorted({hi,(hi+lo)/2,lo},reverse=True):
        y=T+(hi-v)/rng*(H-T-B)
        axis+=(f"<line x1='{L}' x2='{W-R}' y1='{y:.0f}' y2='{y:.0f}' stroke='#d8e2d5'/>"
               f"<text x='{L-4}' y='{y+3:.0f}' font-size='9' text-anchor='end' fill='#63796a'>৳{BN(round(v))}</text>")
    return f"<p class='sub'>সর্বনিম্ন মাঝামাঝি {range_txt((min(vals),min(vals)))} • সর্বোচ্চ {range_txt((max(vals),max(vals)))} • {BN(len(pts))}টি snapshot (অনুপস্থিত দিন বানানো হয়নি)</p><svg role='img' aria-label='দামের ইতিহাস চার্ট' viewBox='0 0 {W} {H}' width='100%'>{axis}<polyline points='{line}' fill='none' stroke='#064653' stroke-width='3'/>{dots}{labels}</svg>"
# ---- weekly report (সাপ্তাহিক বাজার রিপোর্ট) from history.json snapshots only ----
BN_MONTHS=["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন","জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"]
def bn_date(s):
    d=datetime.date.fromisoformat(str(s)); return f"{BN(d.day)} {BN_MONTHS[d.month-1]} {BN(d.year)}"
def bn_pct(v):
    from decimal import Decimal, ROUND_HALF_UP
    q=Decimal(str(abs(v))).quantize(Decimal("0.1"),rounding=ROUND_HALF_UP)
    sign="+" if v>0 else ("−" if v<0 else "")
    return sign+BN(str(q))+"%"
def range_txt(p): return f"৳{BN(p[0])}" if p[0]==p[1] else f"৳{BN(p[0])} - {BN(p[1])}"
def weekly_data():
    snaps=sorted([h for h in hist if h.get("date")],key=lambda h:str(h["date"]))
    if len(snaps)<2: return None
    last=snaps[-1]; last_d=datetime.date.fromisoformat(str(last["date"]))
    window=[h for h in snaps if datetime.date.fromisoformat(str(h["date"]))>=last_d-datetime.timedelta(days=6)]
    first=window[0]
    rows=[]; excl_shop=0; excl_missing=0
    for i in items:
        if i.get("price_kind")=="supershop": excl_shop+=1; continue
        a=first.get("items",{}).get(i["slug"]); b=last.get("items",{}).get(i["slug"])
        if not a or not b: excl_missing+=1; continue
        ma,mb=(a[0]+a[1])/2,(b[0]+b[1])/2
        if not ma: excl_missing+=1; continue
        rows.append({"item":i,"old":a,"new":b,"pct":(mb-ma)/ma*100})
    return {"window":window,"first":first,"last":last,"rows":rows,
            "excl_shop":excl_shop,"excl_missing":excl_missing,
            "span":(last_d-datetime.date.fromisoformat(str(first["date"]))).days}
def bar_row(label_html,pct,maxabs):
    w=max(2.0,abs(pct)/maxabs*50) if maxabs else 2.0
    cls="up" if pct>0 else ("down" if pct<0 else "flat")
    style=(f"left:50%;width:{w:.1f}%" if pct>0 else
           f"right:50%;width:{w:.1f}%" if pct<0 else "left:calc(50% - 2px);width:4px")
    return (f"<div class='bar-row'><div class='blabel'>{label_html}</div>"
            f"<div class='bartrack'><div class='barfill {cls}' style='{style}'></div></div>"
            f"<div class='bval {cls}'>{bn_pct(pct)}</div></div>")
def mover_card(r):
    i=r["item"]; cls="up" if r["pct"]>0 else "down"; arrow="▲" if r["pct"]>0 else "▼"
    return (f"<a class='card listcard' href='/item/{i['slug']}/'><div class='cardmain'>"
      f"<div class='thumb'><img src='/assets/items/{i['slug']}.svg' alt='{html.escape(i['name_bn'])}' loading='lazy'></div>"
      f"<div><h3>{html.escape(i['name_bn'])}</h3><div class='meta'>{CAT[i['category']]} • {html.escape(i['unit'])}</div>"
      f"<div class='moverprice'>{range_txt(r['old'])} → <b>{range_txt(r['new'])}</b></div></div>"
      f"<div class='price'><span class='badge {cls}'>{arrow} {bn_pct(r['pct'])}</span></div>"
      f"<button type='button' class='watchbtn' data-watch='{i['slug']}' aria-label='{html.escape(i['name_bn'])} ওয়াচলিস্টে রাখুন/সরান' aria-pressed='false'><span class='wstar'>☆</span></button></div>"
      f"<div class='cardfoot'><span data-listctl='{i['slug']}' data-unit='{html.escape(i['unit'])}' data-variant='card'></span></div></a>")
def division_daily_rows():
    f=ROOT/"data/divisions-history.json"
    if not f.exists(): return []
    try: entries=json.loads(f.read_text())
    except Exception: return []
    if len(entries)<2: return []
    by_slug={i["slug"]:i for i in items}; out=[]
    # latest state per division vs previous different-date state
    states={}
    for e in entries:
        for d in e.get("divisions",[]):
            states.setdefault(d["key"],[]).append(d)
    names={d["key"]:d.get("name_bn",d["key"]) for d in data["divisions"]}
    for key,ds in states.items():
        if key=="dhaka" or len(ds)<2: continue
        new=ds[-1]; old=None
        for d in reversed(ds[:-1]):
            if str(d.get("data_date"))<str(new.get("data_date")): old=d; break
        if not old: continue
        rows=[]
        for slug,p in (new.get("items") or {}).items():
            q=(old.get("items") or {}).get(slug)
            if not q: continue
            a=[q["price_low"],q["price_high"]]; b=[p["price_low"],p["price_high"]]
            ma,mb=(a[0]+a[1])/2,(b[0]+b[1])/2
            if ma and mb!=ma and slug in by_slug:
                rows.append((by_slug[slug],a,b,(mb-ma)/ma*100))
        if not rows: continue
        up=sorted([r for r in rows if r[3]>0],key=lambda r:-r[3])
        down=sorted([r for r in rows if r[3]<0],key=lambda r:r[3])
        def line(r):
            i,a,b,pct=r
            return (f"<li><a href='/item/{i['slug']}/'>{html.escape(i['name_bn'])}</a> "
                    f"{range_txt(a)} → <b>{range_txt(b)}</b> ({bn_pct(pct)})</li>")
        out.append({"key":key,"name":names.get(key,key),
                    "old_date":old["data_date"],"new_date":new["data_date"],
                    "up":up,"down":down})
    return out
def division_daily_html():
    out=[]
    for d in division_daily_rows():
        up,down=d["up"],d["down"]
        def line(r):
            i,a,b,pct=r
            return (f"<li><a href='/item/{i['slug']}/'>{html.escape(i['name_bn'])}</a> "
                    f"{range_txt(a)} → <b>{range_txt(b)}</b> ({bn_pct(pct)})</li>")
        out.append(f"<p class='sub'><b>{html.escape(d['name'])}</b> "
          f"({bn_date(d['old_date'])} → {bn_date(d['new_date'])}, DAM): "
          f"বাড়লো {BN(len(up))}টি, কমলো {BN(len(down))}টি।</p>"
          + (f"<ul>{''.join(line(r) for r in up[:4])}</ul>" if up else "")
          + (f"<ul>{''.join(line(r) for r in down[:4])}</ul>" if down else ""))
    return "".join(out)
def daily_dhaka():
    """Last two Dhaka snapshots diff — single source for weekly + homepage."""
    snaps=sorted(hist,key=lambda h:str(h.get("date","")))
    if len(snaps)<2: return None
    pa,pb=snaps[-2],snaps[-1]; drows=[]
    for i in items:
        if i.get("price_kind")=="supershop": continue
        a=pa.get("items",{}).get(i["slug"]); b=pb.get("items",{}).get(i["slug"])
        if not a or not b: continue
        ma,mb=(a[0]+a[1])/2,(b[0]+b[1])/2
        if ma and mb!=ma: drows.append((i,a,b,(mb-ma)/ma*100))
    return {"old_date":pa["date"],"new_date":pb["date"],
            "up":sorted([r for r in drows if r[3]>0],key=lambda r:-r[3]),
            "down":sorted([r for r in drows if r[3]<0],key=lambda r:r[3])}
def _daily_line(r):
    i,a,b,pct=r
    return (f"<li><a href='/item/{i['slug']}/'>{html.escape(i['name_bn'])}</a> "
            f"{range_txt(a)} → <b>{range_txt(b)}</b> ({bn_pct(pct)})</li>")
def homepage_daily_html():
    d=daily_dhaka()
    if not d: return ""
    divs=division_daily_rows()
    divline=""
    if divs:
        latest=max(str(x["new_date"]) for x in divs)
        parts=[f"{html.escape(x['name'])} বাড়লো {BN(len(x['up']))}টি/কমলো {BN(len(x['down']))}টি"
               for x in divs]
        divline=(f"<p class='sub'>বিভাগে (DAM, সর্বশেষ {bn_date(latest)}): "
                 + " • ".join(parts) + "</p>")
    return (f"<section class='panel dailyreport homeextra' id='daily-report' aria-label='আজকের দাম বাড়লো কমলো রিপোর্ট'>"
      f"<div class='dailyhead'><h2>📈 আজকের দাম বাড়লো / কমলো</h2>"
      f"<a class='go' href='/weekly/#daily-report'>পুরো প্রতিবেদন দেখুন →</a></div>"
      f"<p class='sub'>ঢাকার বাজার দর, {bn_date(d['old_date'])} → {bn_date(d['new_date'])}: "
      f"বাড়লো <b>{BN(len(d['up']))}টি</b>, কমলো <b>{BN(len(d['down']))}টি</b> (মাঝদর ধরে, আনুমানিক)।</p>"
      f"<div class='dailycols'>"
      + (f"<div><p><b>🔺 বাড়লো</b></p><ul>{''.join(_daily_line(r) for r in d['up'][:5])}</ul></div>" if d['up'] else "")
      + (f"<div><p><b>🔻 কমলো</b></p><ul>{''.join(_daily_line(r) for r in d['down'][:5])}</ul></div>" if d['down'] else "")
      + f"</div>{divline}</section>")
def inject_home_daily():
    """Homepage daily report generated from same data as weekly (cron-safe)."""
    f=ROOT/"index.html"; page=f.read_text()
    start="<!--DAILY-REPORT-START-->"; end="<!--DAILY-REPORT-END-->"
    if start not in page or end not in page:
        print("daily report markers missing in index.html"); return
    pre,rest=page.split(start,1); _,post=rest.split(end,1)
    f.write_text(pre+start+homepage_daily_html()+end+post)
def build_weekly():
    wd=weekly_data(); d=ROOT/"weekly"; d.mkdir(exist_ok=True)
    if not wd or not wd["rows"]:
        body=("<div class='emptybox'><div class='big'>📊</div><h3>এখনো যথেষ্ট তথ্য জমেনি</h3>"
              "<p>প্রতিদিনের দর আপডেট জমলে এখানে সাপ্তাহিক রিপোর্ট তৈরি হবে।</p></div>")
        period="তথ্য জমছে"; desc="বাজারদরের সাপ্তাহিক বাজার রিপোর্ট — তথ্য জমছে।"
    else:
        rows=wd["rows"]; first,last=wd["first"],wd["last"]
        up=sorted([r for r in rows if r["pct"]>0],key=lambda r:-r["pct"])
        down=sorted([r for r in rows if r["pct"]<0],key=lambda r:r["pct"])
        flat=[r for r in rows if r["pct"]==0]
        avg=sum(r["pct"] for r in rows)/len(rows)
        period=f"{bn_date(first['date'])} → {bn_date(last['date'])}"
        honest=("" if wd["span"]>=6 else
          f"<div class='note'>📌 এখনো পুরো ৭ দিনের তথ্য জমেনি — <b>যত দিনের তথ্য আছে</b> ({BN(len(wd['window']))}টি দিনের দর, {period}) তত দিনেরই হিসাব দেখানো হচ্ছে। প্রতিদিনের আপডেটে রিপোর্টটা বড় হবে, ৭ দিন জমলে পুরো সপ্তাহের তুলনা হবে।</div>")
        snapchips="".join(f"<span class='snapchip'>📅 {bn_date(h['date'])} • {BN(len(h.get('items',{})))}টি পণ্যের দর</span>" for h in wd["window"])
        stats=(f"<div class='statgrid'>"
          f"<div class='stat'><b>{BN(len(rows))}টি</b><span>তুলনা করা পণ্য</span></div>"
          f"<div class='stat up'><b>{BN(len(up))}টি</b><span>মাঝদর বেড়েছে ▲</span></div>"
          f"<div class='stat down'><b>{BN(len(down))}টি</b><span>মাঝদর কমেছে ▼</span></div>"
          f"<div class='stat'><b>{BN(len(flat))}টি</b><span>অপরিবর্তিত</span></div>"
          f"<div class='stat'><b>{bn_pct(avg)}</b><span>মাঝদরের গড় পরিবর্তন</span></div></div>")
        movers=(up[:5]+down[:5]); movers.sort(key=lambda r:-r["pct"])
        if movers:
            maxabs=max(abs(r["pct"]) for r in movers) or 1
            chart="".join(bar_row(f"<a href='/item/{r['item']['slug']}/'>{html.escape(r['item']['name_bn'])}</a>",r["pct"],maxabs) for r in movers)
            chart_html=(f"<div class='panel'><h3>📊 সবচেয়ে বেশি নড়াচড়া (শতাংশে)</h3><div class='barchart'>{chart}</div>"
              f"<p class='chartnote'>মাঝের দাগ = অপরিবর্তিত। ডানে লাল = মাঝদর বেড়েছে, বাঁয়ে সবুজ = মাঝদর কমেছে। শতাংশ দরের মাঝামাঝি মান ধরে হিসাব করা।</p></div>")
        else:
            chart_html=("<div class='panel'><h3>📊 সবচেয়ে বেশি নড়াচড়া</h3>"
              "<p class='sub'>এই সময়ে তুলনা করা কোনো পণ্যেরই দাম বদলায়নি — সব অপরিবর্তিত।</p></div>")
        risers=("".join(mover_card(r) for r in up[:5]) if up else
          f"<div class='emptybox'><div class='big'>🎉</div><h3>কোনো পণ্যের মাঝদর বাড়েনি</h3><p>তুলনা করা {BN(len(rows))}টি পণ্যের একটারও দাম এই সময়ে বাড়েনি।</p></div>")
        fallers=("".join(mover_card(r) for r in down[:5]) if down else
          f"<div class='emptybox'><div class='big'>📈</div><h3>কোনো পণ্যের দাম কমেনি</h3><p>তুলনা করা {BN(len(rows))}টি পণ্যের একটারও দাম এই সময়ে কমেনি।</p></div>")
        catrows=[]
        for k,name in CAT.items():
            cr=[r for r in rows if r["item"]["category"]==k]
            total=sum(1 for i in items if i["category"]==k)
            if cr:
                cavg=sum(r["pct"] for r in cr)/len(cr)
                cu=sum(1 for r in cr if r["pct"]>0); cd=sum(1 for r in cr if r["pct"]<0)
                catrows.append((k,name,cavg,len(cr),total,cu,cd))
            else:
                catrows.append((k,name,None,0,total,0,0))
        cmax=max([abs(c[2]) for c in catrows if c[2] is not None]+[0]) or 1
        catchart="".join(
          bar_row(f"{ICON[k]} {name}",cavg,cmax) if cavg is not None else
          f"<div class='bar-row'><div class='blabel'>{ICON[k]} {name}</div><div class='bartrack'></div><div class='bval flat'>তুলনা নেই</div></div>"
          for k,name,cavg,_,_,_,_ in catrows)
        cattable="".join(
          f"<tr><td><b>{ICON[k]} {name}</b></td><td class='dp'>{bn_pct(cavg) if cavg is not None else '—'}</td>"
          f"<td class='src'>তুলনা {BN(n)}/{BN(total)}টি • বেড়েছে {BN(cu)}টি • কমেছে {BN(cd)}টি</td></tr>"
          for k,name,cavg,n,total,cu,cd in catrows)
        cat_html=(f"<div class='panel'><h3>🗂️ ক্যাটাগরি অনুযায়ী মাঝদরের গড় পরিবর্তন</h3><div class='barchart'>{catchart}</div>"
          f"<table class='divtable'><tr><th>ক্যাটাগরি</th><th>গড়</th><th>বিবরণ</th></tr>{cattable}</table>"
          f"<p class='chartnote'>গড় = ওই ক্যাটাগরির তুলনা করা পণ্যগুলোর শতাংশ পরিবর্তনের সরল গড়।</p></div>")
        excl=wd["excl_shop"]+wd["excl_missing"]
        method=(f"<div class='panel'><h3>ℹ️ হিসাবটা কীভাবে করা</h3>"
          f"<p>ঢাকার বাজার দরের প্রতিদিনের সংরক্ষিত তথ্য (snapshot) থেকে হিসাব: <b>{period}</b>, মোট {BN(len(wd['window']))}টি দিনের দর। "
          f"মোট {BN(len(items))}টি পণ্যের মধ্যে <b>{BN(len(rows))}টির</b> তুলনা করা গেছে। "
          f"<b>{BN(excl)}টি বাদ</b> দেওয়া হয়েছে — {BN(wd['excl_shop'])}টি সুপারশপ-দরের পণ্য (বাজার দর নয় বলে সাপ্তাহিক তুলনায় রাখা হয়নি) "
          f"আর {BN(wd['excl_missing'])}টি পণ্যের শুরুর দিনের দর সংরক্ষিত তথ্যে নেই (নতুন যোগ হওয়া পণ্য)। "
          f"দর রেঞ্জ হলে মাঝামাঝি মান ধরে শতাংশ হিসাব করা। দাম আনুমানিক — বাজারে ভিন্ন হতে পারে।</p></div>")
        # Daily report FIRST (user rule 28 Dec): last two Dhaka snapshots
        # + latest division diffs from divisions-history.json when present.
        _dd=daily_dhaka()
        daily_html=""
        if _dd:
            dup,ddown=_dd["up"],_dd["down"]; dline=_daily_line
            daily_html=(f"<div class='panel' id='daily-report'><h3>📈 আজকের দাম বাড়লো / কমলো</h3>"
              f"<p class='sub'>ঢাকার বাজার দর, {bn_date(_dd['old_date'])} → {bn_date(_dd['new_date'])}: "
              f"বাড়লো <b>{BN(len(dup))}টি</b>, কমলো <b>{BN(len(ddown))}টি</b> (মাঝদর ধরে)।</p>"
              + (f"<p><b>🔺 বাড়লো</b></p><ul>{''.join(dline(r) for r in dup[:11])}</ul>" if dup else "")
              + (f"<p><b>🔻 কমলো</b></p><ul>{''.join(dline(r) for r in ddown[:11])}</ul>" if ddown else "")
              + division_daily_html() + "</div>")
        body=(f"{daily_html}<div class='sec'><h2>📊 সাপ্তাহিক রিপোর্ট</h2></div>{honest}<div class='snaptimeline'>{snapchips}</div>{stats}{chart_html}"
          f"<div class='sec'><h2>🔺 মাঝদর সবচেয়ে বেশি বেড়েছে</h2></div>{risers}"
          f"<div class='sec'><h2>🔻 মাঝদর সবচেয়ে বেশি কমেছে</h2></div>{fallers}"
          f"{cat_html}{method}")
        top_down=f"মাঝদর সবচেয়ে বেশি কমেছে {down[0]['item']['name_bn']} {bn_pct(down[0]['pct'])}। " if down else ""
        top_up=f"মাঝদর সবচেয়ে বেশি বেড়েছে {up[0]['item']['name_bn']} {bn_pct(up[0]['pct'])}। " if up else "কোনো পণ্যের মাঝদর বাড়েনি। "
        desc=(f"সাপ্তাহিক বাজার রিপোর্ট ({period}): {BN(len(rows))}টি পণ্যের তুলনায় মাঝদর কমেছে {BN(len(down))}টির, "
              f"বেড়েছে {BN(len(up))}টির, অপরিবর্তিত {BN(len(flat))}টি। {top_up}{top_down}আনুমানিক দর।")
    page=f"""<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>বাজার প্রতিবেদন — আজকের দাম বাড়লো / কমলো — বাজারদর (BazarDam)</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="https://bazardam.zerostudio.tech/weekly/">
<meta property="og:title" content="বাজার প্রতিবেদন — আজকের দাম বাড়লো / কমলো — বাজারদর">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="website"><meta property="og:url" content="https://bazardam.zerostudio.tech/weekly/">
<meta name="theme-color" content="#064653"><link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"WebPage","name":"বাজার প্রতিবেদন","url":"https://bazardam.zerostudio.tech/weekly/","inLanguage":"bn","description":"{html.escape(desc)}"}}</script>
</head><body><div class="wrap">
<header class="top"><a class="iconbtn" href="/" style="display:grid;place-items:center">←</a>
<div class="logo">📊</div><div class="brand"><h1 style="font-size:24px">বাজার প্রতিবেদন</h1>
<small>BazarDam • {period}</small></div></header>
<p class="sub">ঢাকার বাজার দর • {period} • আনুমানিক — বাজারে ভিন্ন হতে পারে</p>
<div id="weeklyApp"></div><div id="weeklyFallback"><p class="note">ঢাকার দরের মাঝামাঝি মানের পরিবর্তন; এটি মুদ্রাস্ফীতি নয়। পুরোনো দরগুলোর উৎস ও গ্রেডের সমমান নিশ্চিত নয়।</p>{body}</div>
<p class="source"><a href="/">← বাজারদর হোম</a> • সূত্র: TCB ও DAM-এর দৈনিক দর (সংরক্ষিত snapshot)</p>{ZC_FOOTER}</div>
{bottom_nav("reports")}
<script src="/js/data.js"></script><script src="/js/data2.js"></script><script src="/js/data3.js"></script><script src="/js/data4.js"></script><script src="/js/data5.js"></script><script src="/js/watch.js"></script><script src="/js/list.js"></script><script src="/js/search.js"></script><script src="/js/analytics.js"></script><script src="/js/weekly.js"></script>
</body></html>"""
    (d/"index.html").write_text(page)
    return wd
_sorted_hist=sorted(hist,key=lambda h:str(h.get("date","")))
_prev=[h for h in _sorted_hist if str(h.get("date",""))<str(data["data_date"])]
PREV=_prev[-1] if _prev else (_sorted_hist[-2] if len(_sorted_hist)>1 else None)
# Compact copy for the browser: drop fields the app never reads (notes,
# previous_*, supershop source text). Full data stays in data/*.json and in
# the generated item pages. Keeps js/data.js small enough for deploy upload.
import copy
web=copy.deepcopy(data)
for i in web["items"]:
    for k in ("note","previous_price","previous_date","source_url"): i.pop(k,None)
    i["source"]="DAM" if "DAM" in i.get("source","") else ("SHOP" if i.get("price_kind")=="supershop" else "TCB")
    # shops[] = every recorded supershop/online price for this item
    # (Chaldal/Agora/Shwapno/Meena Bazar/Unimart/Daily Shopping), cheapest
    # first. supershop stays as the cheapest entry for older code paths.
    def compact_shop(src):
        out={k:src[k] for k in ("price_low","price_high","unit","shop","source_item","comparison_key") if k in src}
        # offer fields: regular_price (an offer only when above the offer
        # price), its check date, expiry ONLY if the source stated one
        if src.get("regular_price"): out["regular_price"]=src["regular_price"]
        if src.get("source_date"): out["source_date"]=src["source_date"]
        if src.get("offer_expires"): out["offer_expires"]=src["offer_expires"]
        if src.get("pack"): out["pack"]=src["pack"]
        return out
    raw_shops=i.get("shops") or ([i["supershop"]] if i.get("supershop") else [])
    if raw_shops:
        i["shops"]=sorted((compact_shop(s) for s in raw_shops),
                           key=lambda s:(s["price_low"]+s["price_high"])/2)
        i["supershop"]=i["shops"][0]
    else:
        i.pop("shops",None)
# split items across 4 files: deploy upload passes file content as a
# CLI argument, so each chunk must stay well under the arg-length limit
_chunks=[web["items"][k::4] for k in range(4)]
web["items"]=_chunks[0]
_divisions=web.pop("divisions",[]); _history=web.pop("history",[])
(ROOT/"js/data.js").write_text("window.BD_DATA="+json.dumps(web,ensure_ascii=False,separators=(",",":"))+";")
for _n,_chunk in enumerate(_chunks[1:],2):
    (ROOT/f"js/data{_n}.js").write_text("window.BD_DATA.items.push(..."+json.dumps(_chunk,ensure_ascii=False,separators=(",",":"))+");")
# divisions+history in their own chunk: keeps every js/data*.js small
# enough for the manual deploy upload argument limit.
(ROOT/"js/data5.js").write_text(
  "window.BD_DATA.divisions="+json.dumps(_divisions,ensure_ascii=False,separators=(",",":"))+";"
  "window.BD_DATA.history="+json.dumps(_history,ensure_ascii=False,separators=(",",":"))+";")
if "--analytics-only" in sys.argv:
    build_weekly(); inject_home_daily()
    raise SystemExit(0)
itemdir = ROOT/"item"
if itemdir.exists(): shutil.rmtree(itemdir)
urls=["https://bazardam.zerostudio.tech/"]
for i in items:
    d=itemdir/i["slug"]; d.mkdir(parents=True)
    rel=[x for x in items if x["category"]==i["category"] and x["slug"]!=i["slug"]][:4]
    ch=i.get("change_percent")
    badge="" if ch is None else (f"<span class='badge up'>▲ +{BN(ch)}%</span>" if ch>0 else
          f"<span class='badge down'>▼ {BN(ch)}%</span>" if ch<0 else "<span class='badge flat'>— অপরিবর্তিত</span>")
    relhtml="".join(f"<a class='card listcard' href='/item/{r['slug']}/'><div class='cardmain'><div class='thumb'><img src='/assets/items/{r['slug']}.svg' alt='{html.escape(r['name_bn'])}' loading='lazy'></div><div><h3>{html.escape(r['name_bn'])}</h3><div class='meta'>{html.escape(r['name_en'])}</div></div><div class='price'><b>{price(r)}</b></div><button type='button' class='watchbtn' data-watch='{r['slug']}' aria-label='{html.escape(r['name_bn'])} ওয়াচলিস্টে রাখুন/সরান' aria-pressed='false'><span class='wstar'>☆</span></button></div><div class='cardfoot'><span data-listctl='{r['slug']}' data-unit='{html.escape(r['unit'])}' data-variant='card'></span></div></a>" for r in rel)
    def rng(p): return f"৳{BN(p['price_low'])}" if p['price_low']==p['price_high'] else f"৳{BN(p['price_low'])} - {BN(p['price_high'])}"
    divrows=""
    for dv in data["divisions"]:
        if dv["key"]=="dhaka":
            if i.get("price_kind")=="supershop":
                divrows+=f"<tr><td><b>ঢাকা</b></td><td class='src' colspan='2'>ঢাকার বাজার দর পাওয়া যায়নি — মূল দরটি সুপারশপ দর (উপরে)</td></tr>"
            else:
                divrows+=f"<tr><td><b>ঢাকা</b></td><td class='dp'>{price(i)}</td><td class='src'>{html.escape(i['source'])} • {i['source_date']}</td></tr>"
        elif i["slug"] in dv.get("items",{}):
            p=dv["items"][i["slug"]]
            divrows+=f"<tr><td><b>{dv['name_bn']}</b></td><td class='dp'>{rng(p)}</td><td class='src'>{html.escape(p.get('source_item',''))} • <a href='{html.escape(dv['source_url'])}' rel='noopener'>{html.escape(dv['source'])}</a> • {dv['data_date']}</td></tr>"
        else:
            divrows+=f"<tr><td><b>{dv['name_bn']}</b></td><td class='src' colspan='2'>এই বিভাগের দাম পাওয়া যায়নি</td></tr>"
    divpanel=f"<div class=\"panel\"><h3>বিভাগভিত্তিক বাজার দর</h3><table class='divtable'><tr><th>বিভাগ</th><th>দর</th><th>সূত্র ও তারিখ</th></tr>{divrows}</table><p class='sub'>আনুমানিক — বাজারে ভিন্ন হতে পারে। যে বিভাগের দর নেই, সেখানে ঢাকার দর বিভাগীয় দর হিসেবে দেখানো হয় না।</p></div>"
    # Every product page shows the same shop compare table: Shwapno, Agora,
    # Meena Bazar, Daily Shopping, Unimart. Verified price + date when we
    # have one; an honest "not found / verification pending" row otherwise.
    # Prices are never invented to fill a row.
    SHOPS=["Shwapno","Agora","Meena Bazar","Daily Shopping","Unimart"]
    shop_list=sorted(i.get("shops") or ([i["supershop"]] if i.get("supershop") else []),
                     key=lambda s:(s["price_low"]+s["price_high"])/2)
    by_shop={}
    for s in shop_list: by_shop.setdefault(s["shop"],s)
    bazar_row=(f"<tr class='bazarrow'><td><b>🧺 বাজার দর (ঢাকা)</b></td><td class='dp'>{price(i)}</td><td class='src'>{html.escape(i['source'])} • {i['source_date']}</td></tr>"
               if i.get("price_kind")!="supershop" else
               "<tr class='bazarrow'><td><b>🧺 বাজার দর (ঢাকা)</b></td><td class='src' colspan='2'>আজ পাওয়া যায়নি (TCB/DAM তালিকায় নেই)</td></tr>")
    shop_rows=""
    for name in SHOPS:
        s=by_shop.get(name)
        if s:
            shop_rows+=(f"<tr><td><b>🏪 {html.escape(name)}</b></td><td class='dp'>{rng(s)}</td>"
              f"<td class='src'>{html.escape(s.get('source_item',''))} • {html.escape(s.get('unit',''))}"
              + (f" • প্যাক: {html.escape(s['pack'])}" if s.get("pack") else "")
              + (f" • নিয়মিত ৳{BN(s['regular_price'])}" if s.get("regular_price") else "")
              + (f" • {html.escape(s['note'])}" if s.get("note") else "")
              + f" • <a href='{html.escape(s['source_url'])}' rel='noopener'>সূত্র</a> • {s['source_date']}</td></tr>")
        else:
            shop_rows+=(f"<tr class='shopmissing'><td><b>🏪 {html.escape(name)}</b></td>"
              f"<td class='src' colspan='2'>এই শপে পাওয়া যায়নি / দাম যাচাই বাকি</td></tr>")
    found=sum(1 for n in SHOPS if n in by_shop)
    shoppanel=(f"<div class=\"panel shopcompare\"><h3>🏪 তালিকাভুক্ত শপ দর (গ্রেড/প্যাক যাচাই বাকি)</h3>"
      f"<p class='sub'>Shwapno, Agora, Meena Bazar, Daily Shopping, Unimart — {BN(found)}/{BN(len(SHOPS))} শপের যাচাই করা দর আছে।</p>"
      f"<table class='divtable shoptable'><tr><th>কোথায়</th><th>দর</th><th>সূত্র ও তারিখ</th></tr>{bazar_row}{shop_rows}</table>"
      f"<p class='sub'>সুপারশপ/অনলাইন দর ঢাকার আউটলেটের তালিকাভুক্ত দর — বাজারের দর থেকে আলাদা, আউটলেটভেদে ভিন্ন হতে পারে। যে শপের দর যাচাই করা যায়নি, সেখানে দাম বানিয়ে ধরা হয় না। অফার থাকলে বদলাতে পারে, কেনার আগে যাচাই করুন।</p></div>")
    page=f"""<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(i['name_bn'])} দাম আজ — বাজারদর</title>
<meta name="description" content="আজ {html.escape(i['name_bn'])} ({html.escape(i['name_en'])}) দাম {price(i)} ({html.escape(i['unit'])}). সূত্র: {html.escape(i['source'])}, {i['source_date']}. আনুমানিক।">
<link rel="canonical" href="https://bazardam.zerostudio.tech/item/{i['slug']}/">
<meta property="og:title" content="{html.escape(i['name_bn'])} দাম আজ {price(i)}">
<meta property="og:description" content="বাজারদর — প্রতিদিনের বাজার দর। আনুমানিক, বাজারে ভিন্ন হতে পারে।">
<meta property="og:image" content="https://bazardam.zerostudio.tech/assets/items/{i['slug']}.svg">
<meta name="theme-color" content="#064653"><link rel="icon" href="/assets/icon.svg">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"Product","name":"{html.escape(i['name_bn'])}","offers":{{"@type":"Offer","priceCurrency":"BDT","price":"{i['price_low']}"}}}}</script>
</head><body><div class="wrap">
<header class="top"><a class="iconbtn" href="/" style="display:grid;place-items:center">←</a>
<div class="logo" style="overflow:hidden;padding:0"><img src="/assets/items/{i['slug']}.svg" alt="{html.escape(i['name_bn'])}" style="width:100%;height:100%;object-fit:cover"></div><div class="brand"><h1 style="font-size:24px">{html.escape(i['name_bn'])}</h1>
<small>{html.escape(i['name_en'])} • {CAT[i['category']]}</small></div></header>
<div class="panel itempanel"><div id="itemAlert" class="alertbanner" hidden data-slug="{i['slug']}" data-name="{html.escape(i['name_bn'])}" data-unit="{html.escape(i['unit'])}" data-new-low="{i['price_low']}" data-new-high="{i['price_high']}" data-prev-low="{PREV['items'][i['slug']][0] if PREV and i['slug'] in PREV.get('items',{}) else ''}" data-prev-high="{PREV['items'][i['slug']][1] if PREV and i['slug'] in PREV.get('items',{}) else ''}" data-prev-date="{PREV['date'] if PREV else ''}"></div><img class="heroimg itemart" width="360" height="360" src="/assets/items/{i['slug']}.svg" alt="{html.escape(i['name_bn'])} ছবি"><div class="bigprice">{price(i)}</div><p class="sub">{html.escape(i['unit'])} • {'🏪 ঢাকার সুপারশপ দর ('+html.escape(i['supershop']['shop'])+') — বাজারের দর নয়' if i.get('price_kind')=='supershop' and i.get('supershop') else 'ঢাকার বাজার দর'} {badge}</p>
<p>সূত্র: <a href="{html.escape(i['source_url'])}" rel="noopener">{html.escape(i['source'])}</a> • তারিখ: {i['source_date']}</p>
<div class="watchrow"><button type="button" class="watchbtn big" data-watch="{i['slug']}" aria-pressed="false"><span class="wstar">☆</span><span class="wlabel">ওয়াচলিস্টে রাখুন</span></button><span class="sub" style="margin:0">দাম বদলালে অ্যালার্ট পাবেন (ঢাকার দর)</span></div>
<div class="watchrow"><span data-listctl="{i['slug']}" data-unit="{html.escape(i['unit'])}" data-variant="big"></span></div>
<div class="note">আনুমানিক — বাজারে ভিন্ন হতে পারে। কেনার আগে যাচাই করুন।</div></div>
{shoppanel}
{divpanel}
<div class="panel"><h3>দামের ইতিহাস</h3>{chart(i['slug'])}</div>
<div class="sec"><h2>সম্পর্কিত পণ্য</h2></div>{relhtml}
<p class="source"><a href="/">← বাজারদর হোম</a></p>{ZC_FOOTER}</div>
{bottom_nav("home")}
<script src="/js/watch.js"></script><script src="/js/list.js"></script>
</body></html>"""
    (d/"index.html").write_text(page)
    urls.append(f"https://bazardam.zerostudio.tech/item/{i['slug']}/")

# ---- আজকের বাজার দাম SEO page (/ajker-bazar-dam/) ----
# Regenerated on every build from current data only: data_date is shown
# as-is (never relabelled as today when the data is older), counts add up
# to len(items), supershop-priced items are labelled, offers only from
# recorded regular_price. Daily cron: update data -> build -> deploy.
def build_today():
    d=ROOT/"ajker-bazar-dam"; d.mkdir(exist_ok=True)
    date_bn=bn_date(data["data_date"])
    up=[i for i in items if (i.get("change_percent") or 0)>0]
    down=[i for i in items if (i.get("change_percent") or 0)<0]
    flat=[i for i in items if i.get("change_percent")==0]
    nocmp=[i for i in items if i.get("change_percent") is None]
    shop=[i for i in items if i.get("price_kind")=="supershop"]
    bazar=[i for i in items if i.get("price_kind")!="supershop"]
    offers=[i for i in items if any(s.get("regular_price") and s["regular_price"]>s["price_high"]
            for s in (i.get("shops") or ([i["supershop"]] if i.get("supershop") else [])))]
    assert len(up)+len(down)+len(flat)+len(nocmp)==len(items)
    assert len(shop)+len(bazar)==len(items)
    def card(i,extra=""):
        kind="🏪 সুপারশপ দর" if i.get("price_kind")=="supershop" else "🧺 ঢাকার বাজার দর"
        return (f"<a class='card listcard' href='/item/{i['slug']}/'><div class='cardmain'>"
          f"<div class='thumb'><img src='/assets/items/{i['slug']}.svg' alt='{html.escape(i['name_bn'])}' loading='lazy'></div>"
          f"<div><h3>{html.escape(i['name_bn'])}</h3><div class='meta'>{CAT[i['category']]} • {html.escape(i['unit'])} • {kind}</div>{extra}</div>"
          f"<div class='price'><b>{price(i)}</b></div>"
          f"<button type='button' class='watchbtn' data-watch='{i['slug']}' aria-label='{html.escape(i['name_bn'])} ওয়াচলিস্টে রাখুন/সরান' aria-pressed='false'><span class='wstar'>☆</span></button></div>"
          f"<div class='cardfoot'><span data-listctl='{i['slug']}' data-unit='{html.escape(i['unit'])}' data-variant='card'></span></div></a>")
    def chg(i):
        c=i["change_percent"]; cls="up" if c>0 else "down"; arrow="▲" if c>0 else "▼"
        return f"<div class='meta'><span class='badge {cls}'>{arrow} {bn_pct(c)}</span> আগের দরের তুলনায়</div>"
    risers="".join(card(i,chg(i)) for i in sorted(up,key=lambda i:-i["change_percent"])[:5])
    fallers="".join(card(i,chg(i)) for i in sorted(down,key=lambda i:i["change_percent"])[:5])
    staple_slugs=["coarse-rice-swarna-china-irri","onion-local","potato","farm-eggs",
                  "broiler-chicken","soybean-oil-loose","sugar","red-lentils-medium-grain","garlic-local","green-chilli"]
    by_slug={i["slug"]:i for i in items}
    staples="".join(card(by_slug[s]) for s in staple_slugs if s in by_slug)
    catrows=""
    for k,name in CAT.items():
        ci=[i for i in items if i["category"]==k]
        cu=sum(1 for i in ci if (i.get("change_percent") or 0)>0)
        cd=sum(1 for i in ci if (i.get("change_percent") or 0)<0)
        catrows+=(f"<tr><td><b>{ICON[k]} {name}</b></td><td class='dp'>{BN(len(ci))}টি</td>"
          f"<td class='src'>বেড়েছে {BN(cu)}টি • কমেছে {BN(cd)}টি</td></tr>")
    divrows=""
    for dv in data["divisions"]:
        n=len(dv.get("items") or {})
        divrows+=(f"<tr><td><b>{dv['name_bn']}</b></td><td class='dp'>{BN(n)}টি পণ্যের দর</td>"
          f"<td class='src'>{html.escape(str(dv.get('source','')))} • {dv.get('data_date') or 'তারিখ পাওয়া যায়নি'}</td></tr>"
          if dv["key"]!="dhaka" else
          f"<tr><td><b>ঢাকা</b></td><td class='dp'>{BN(len(bazar))}টি বাজার দর + {BN(len(shop))}টি সুপারশপ দর</td>"
          f"<td class='src'>TCB, DAM ও সুপারশপ • {data['data_date']}</td></tr>")
    top_up=f"সবচেয়ে বেশি বেড়েছে {max(up,key=lambda i:i['change_percent'])['name_bn']}। " if up else ""
    top_down=f"সবচেয়ে বেশি কমেছে {min(down,key=lambda i:i['change_percent'])['name_bn']}। " if down else ""
    desc=(f"আজকের বাজার দাম ({date_bn}): {BN(len(items))}টি নিত্যপণ্যের দর — "
          f"কমেছে {BN(len(down))}টি, বেড়েছে {BN(len(up))}টি, অপরিবর্তিত {BN(len(flat))}টি। "
          f"{top_up}{top_down}চাল, পেঁয়াজ, আলু, ডিম, মুরগিসহ সব দর সূত্র ও তারিখসহ, আনুমানিক।")
    ld_items=",".join(
      '{"@type":"ListItem","position":%d,"url":"https://bazardam.zerostudio.tech/item/%s/","name":"%s"}'
      %(n+1,i["slug"],html.escape(i["name_bn"]))
      for n,i in enumerate([by_slug[s] for s in staple_slugs if s in by_slug]))
    page=f"""<!doctype html><html lang="bn"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>আজকের বাজার দাম — {date_bn} | বাজারদর (BazarDam)</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="https://bazardam.zerostudio.tech/ajker-bazar-dam/">
<meta property="og:title" content="আজকের বাজার দাম — {date_bn}">
<meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="website"><meta property="og:url" content="https://bazardam.zerostudio.tech/ajker-bazar-dam/">
<meta name="theme-color" content="#064653"><link rel="manifest" href="/manifest.webmanifest">
<link rel="icon" href="/assets/icon.svg" type="image/svg+xml">
<link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"WebPage","name":"আজকের বাজার দাম — {date_bn}","url":"https://bazardam.zerostudio.tech/ajker-bazar-dam/","inLanguage":"bn","dateModified":"{data['data_date']}","description":"{html.escape(desc)}"}}</script>
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"ItemList","name":"আজকের নিত্যপণ্যের দর","itemListElement":[{ld_items}]}}</script>
</head><body><div class="wrap">
<header class="top"><a class="iconbtn" href="/" style="display:grid;place-items:center">←</a>
<div class="logo">🧺</div><div class="brand"><h1 style="font-size:24px">আজকের বাজার দাম</h1>
<small>BazarDam • {date_bn}</small></div></header>
<p class="sub">সর্বশেষ আপডেট: {date_bn} ({BN(data['data_date'])}) • সূত্র: TCB, DAM ও সুপারশপ • আনুমানিক — বাজারে ভিন্ন হতে পারে</p>
<div class="statgrid">
<div class="stat"><b>{BN(len(items))}টি</b><span>মোট পণ্য</span></div>
<div class="stat down"><b>{BN(len(down))}টি</b><span>দাম কমেছে ▼</span></div>
<div class="stat up"><b>{BN(len(up))}টি</b><span>দাম বেড়েছে ▲</span></div>
<div class="stat"><b>{BN(len(flat))}টি</b><span>অপরিবর্তিত</span></div>
<div class="stat"><b>{BN(len(nocmp))}টি</b><span>তুলনা নেই</span></div></div>
<div class="note">মোট {BN(len(items))}টি পণ্যের মধ্যে {BN(len(bazar))}টির ঢাকার বাজার দর আর {BN(len(shop))}টির মূল দর সুপারশপ দর (🏪 চিহ্নিত, বাজারের দর নয়)। সুপারশপে এখন {BN(len(offers))}টি যাচাই করা অফার আছে — <a href="/#offers">আজকের অফার দেখুন</a>।</div>
<div class="sec"><h2>🧺 নিত্যপণ্যের আজকের দর</h2></div>
{staples}
<div class="sec"><h2>🔻 সবচেয়ে বেশি কমেছে</h2></div>
{fallers or "<p class='sub'>আজ কোনো পণ্যের দাম কমেনি (তুলনা থাকা পণ্যগুলোর মধ্যে)।</p>"}
<div class="sec"><h2>🔺 সবচেয়ে বেশি বেড়েছে</h2></div>
{risers or "<p class='sub'>আজ কোনো পণ্যের দাম বাড়েনি (তুলনা থাকা পণ্যগুলোর মধ্যে)।</p>"}
<div class="panel"><h3>🗂️ ক্যাটাগরি অনুযায়ী পণ্য</h3>
<table class="divtable"><tr><th>ক্যাটাগরি</th><th>পণ্য</th><th>দরের বদল</th></tr>{catrows}</table>
<p class="chartnote">সব ক্যাটাগরি মিলিয়ে মোট {BN(len(items))}টি পণ্য।</p></div>
<div class="panel"><h3>📍 বিভাগভিত্তিক দরের অবস্থা</h3>
<table class="divtable"><tr><th>বিভাগ</th><th>দর</th><th>সূত্র ও তারিখ</th></tr>{divrows}</table>
<p class="chartnote">যে বিভাগের দর পুরনো বা কম, সেটা তারিখসহই দেখানো হয় — ঢাকার দর বিভাগীয় দর বলে চালানো হয় না।</p></div>
<p class="source"><a href="/">← বাজারদর হোম (সব পণ্য)</a> • <a href="/weekly/">📊 সাপ্তাহিক বাজার রিপোর্ট</a> • <a href="/#offers">🏷️ আজকের অফার</a><br>
সূত্র: TCB ও DAM-এর দৈনিক দর, সুপারশপ/অনলাইন দর Chaldal/Agora/Shwapno/Meena Bazar/Unimart/Daily Shopping। দাম আনুমানিক — কেনার আগে যাচাই করুন।</p>{ZC_FOOTER}</div>
{bottom_nav("home")}
<script src="/js/watch.js"></script><script src="/js/list.js"></script>
</body></html>"""
    (d/"index.html").write_text(page)

build_weekly(); inject_home_daily()
build_today()
urls.append("https://bazardam.zerostudio.tech/ajker-bazar-dam/")
urls.append("https://bazardam.zerostudio.tech/weekly/")
(ROOT/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+
 "".join(f"<url><loc>{u}</loc><lastmod>{data['data_date']}</lastmod></url>\n" for u in urls)+"</urlset>\n")
(ROOT/"robots.txt").write_text("User-agent: *\nAllow: /\nSitemap: https://bazardam.zerostudio.tech/sitemap.xml\n")
(ROOT/"manifest.webmanifest").write_text(json.dumps({"name":"বাজারদর BazarDam","short_name":"বাজারদর","start_url":"/",
 "display":"standalone","background_color":"#F7EBD5","theme_color":"#064653","lang":"bn",
 "icons":[{"src":"/assets/icon.svg","sizes":"any","type":"image/svg+xml"}]},ensure_ascii=False))
(ROOT/"assets/icon.svg").write_text("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' rx='22' fill='#064653'/><text x='50' y='68' font-size='52' text-anchor='middle'>🧺</text></svg>")
precache=["/","/weekly/","/ajker-bazar-dam/","/css/style.css","/js/app.js","/js/search.js","/js/data.js","/js/data2.js","/js/data3.js","/js/data4.js","/js/data5.js","/js/config.js","/js/watch.js","/js/list.js","/js/tools.js","/js/analytics.js","/js/weekly.js","/js/account.js","/js/voice.js","/manifest.webmanifest","/assets/icon.svg"] + ["/assets/art/"+p.name for p in sorted((ROOT/"assets/art").glob("*")) if p.suffix in (".webp",".svg")]
(ROOT/"sw.js").write_text("const C='bazardam-analytics-v7',P="+json.dumps(precache)+
 ";self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(c=>c.addAll(P)).then(()=>self.skipWaiting())));"
 "self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('bazardam-')&&k!==C).map(k=>caches.delete(k)))).then(()=>clients.claim())));"
 "self.addEventListener('fetch',e=>{if(e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin)return;"
 "e.respondWith(fetch(e.request).then(r=>{if(r.ok){const cp=r.clone();caches.open(C).then(c=>c.put(e.request,cp))}return r})"
 ".catch(async()=>await caches.match(e.request)||new Response('Offline',{status:503})))});"
 "self.addEventListener('notificationclick',e=>{e.notification.close();"
 "e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{"
 "for(const c of cs){if('focus'in c){c.navigate('/#watch');return c.focus()}}"
 "return clients.openWindow('/#watch')}))});")
(ROOT/"vercel.json").write_text(json.dumps({"cleanUrls":True,"trailingSlash":True}))
print(f"built {len(items)} items, {len(urls)} urls, data_date={data['data_date']}")
