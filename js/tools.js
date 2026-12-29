/* BazarDam tools (Phase A): এলাকাভিত্তিক দাম, বাজার vs সুপারশপ তুলনা,
   মাসিক পারিবারিক বাজেট। Core prices stay on home; these live in their
   own views so home is not cluttered.
   Honesty rules: area prices come ONLY from real user reports in Supabase
   bazardam_reports (no seed/fake local prices); verified badge only for
   admin-approved reports (status='approved'), pending is labelled
   unverified. Supershop prices are Dhaka outlet prices, never presented
   as bazar prices; comparison totals cover only items that have BOTH a
   bazar price and a supershop price, missing items are listed. */
(function(){
"use strict";
const BN=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const money=n=>"৳"+BN(Math.round(n));
const rangeMoney=(lo,hi)=>Math.round(lo)===Math.round(hi)?money(lo):money(lo)+" - "+BN(Math.round(hi));
const bnDate=s=>{if(!s)return"";const d=String(s).slice(0,10).split("-");
  return d.length===3?BN(d[2])+"/"+BN(d[1])+"/"+BN(d[0]):BN(s)};
const unitBn=u=>({"kg":"প্রতি কেজি","kg (packet)":"প্রতি কেজি (প্যাকেট)","litre":"প্রতি লিটার",
  "hali (4 pieces)":"প্রতি হালি (৪টি)","piece":"প্রতি পিস"}[u]||"প্রতি "+u);

/* ---------------- 1. এলাকা (areas) ---------------- */
const AREAS=[
 {key:"mirpur",name_bn:"মিরপুর",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"uttara",name_bn:"উত্তরা",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"mohammadpur",name_bn:"মোহাম্মদপুর",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"dhanmondi",name_bn:"ধানমন্ডি",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"gulshan",name_bn:"গুলশান",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"motijheel",name_bn:"মতিঝিল",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"jatrabari",name_bn:"যাত্রাবাড়ী",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"keraniganj",name_bn:"কেরানীগঞ্জ",group:"ঢাকার এলাকা",division:"ঢাকা",divisionKey:"dhaka"},
 {key:"chattogram-city",name_bn:"চট্টগ্রাম শহর",group:"বিভাগীয় শহর",division:"চট্টগ্রাম",divisionKey:"chattogram"},
 {key:"khulna-city",name_bn:"খুলনা শহর",group:"বিভাগীয় শহর",division:"খুলনা",divisionKey:"khulna"},
 {key:"rajshahi-city",name_bn:"রাজশাহী শহর",group:"বিভাগীয় শহর",division:"রাজশাহী",divisionKey:"rajshahi"},
 {key:"barishal-city",name_bn:"বরিশাল শহর",group:"বিভাগীয় শহর",division:"বরিশাল",divisionKey:"barishal"},
 {key:"sylhet-city",name_bn:"সিলেট শহর",group:"বিভাগীয় শহর",division:"সিলেট",divisionKey:"sylhet"},
 {key:"rangpur-city",name_bn:"রংপুর শহর",group:"বিভাগীয় শহর",division:"রংপুর",divisionKey:"rangpur"},
 {key:"mymensingh-city",name_bn:"ময়মনসিংহ শহর",group:"বিভাগীয় শহর",division:"ময়মনসিংহ",divisionKey:"mymensingh"},
 {key:"other",name_bn:"অন্য এলাকা",group:"অন্যান্য",division:"ঢাকা",divisionKey:"dhaka"}
];
const areaByKey=k=>AREAS.find(a=>a.key===k)||AREAS[0];
function areaOptionsHtml(selected){
  const groups=[...new Set(AREAS.map(a=>a.group))];
  return groups.map(g=>`<optgroup label="${esc(g)}">`+
    AREAS.filter(a=>a.group===g).map(a=>
      `<option value="${a.key}"${a.key===selected?" selected":""}>${esc(a.name_bn)}${a.group==="ঢাকার এলাকা"?" (ঢাকা)":""}</option>`).join("")+
    `</optgroup>`).join("")}
/* Rows for one area: match area_key, or legacy free-text area name. */
function reportsForArea(rows,areaKey){
  const a=areaByKey(areaKey);
  return (rows||[]).filter(r=>r&&(r.area_key===areaKey||
    (!r.area_key&&String(r.area||"").trim()===a.name_bn)))}
function median(v){const s=v.slice().sort((x,y)=>x-y);if(!s.length)return null;
  const m=Math.floor(s.length/2);return s.length%2?s[m]:(s[m-1]+s[m])/2}
/* Group area reports by item. Counts always add up:
   total = approved + pending (rejected never reaches the client). */
function groupAreaReports(rows,areaKey){
  const mine=reportsForArea(rows,areaKey)
    .slice().sort((a,b)=>String(b.created_at).localeCompare(String(a.created_at)));
  const bySlug={};
  mine.forEach(r=>{
    const g=bySlug[r.item_slug]||(bySlug[r.item_slug]={slug:r.item_slug,
      name:r.item_name,unit:r.unit||"kg",reports:[],prices:[],
      approved:0,pending:0,latest:null,latestPrice:null});
    g.reports.push(r);g.prices.push(+r.price);
    if(r.status==="approved")g.approved++;else g.pending++;
    if(!g.latest||String(r.created_at)>String(g.latest)){
      g.latest=r.created_at;g.latestPrice=+r.price}});
  const groups=Object.values(bySlug).map(g=>({...g,
    count:g.reports.length,min:Math.min(...g.prices),max:Math.max(...g.prices),
    median:median(g.prices)}))
    .sort((a,b)=>String(b.latest).localeCompare(String(a.latest)));
  return {area:areaByKey(areaKey),total:mine.length,
    approved:mine.filter(r=>r.status==="approved").length,
    pending:mine.filter(r=>r.status!=="approved").length,
    groups,reports:mine}}

/* ---------------- 2. বাজার vs সুপারশপ ---------------- */
/* Supershop price is per shop.unit; convert to per item-unit.
   kg(packet) vs kg and N-litre bottle vs per-litre are convertible,
   anything else returns null (listed as not comparable, never guessed). */
function shopFactor(item,shop){return BDAnalytics.offerComparable(item,shop).factor}
/* All recorded shop prices for an item (Chaldal/Agora/Shwapno/Meena
   Bazar/Unimart/Daily Shopping), cheapest first. */
function shopsOf(item){
  const list=(item&&item.shops&&item.shops.length)?item.shops
    :(item&&item.supershop?[item.supershop]:[]);
  return list.slice().sort((a,b)=>(a.price_low+a.price_high)-(b.price_low+b.price_high))}
/* entries = [{slug,qty}] (bazar list). Bazar side = Dhaka bazar price
   (price_kind supershop items have none); shop side = the cheapest
   recorded shop price, with every shop shown per row. Per-shop totals
   cover the items that shop actually has a price for (count shown).
   Totals use midpoints over the comparable subset only. */
function compareList(data,entries){
  const bySlug={};(data.items||[]).forEach(i=>bySlug[i.slug]=i);
  const rows=[],noShop=[],noBazar=[],unitMismatch=[],gradeMismatch=[];
  (entries||[]).forEach(({slug,qty})=>{
    const item=bySlug[slug];if(!item)return;
    const hasBazar=item.price_kind!=="supershop";
    const candidates=shopsOf(item).map(s=>({shop:s,...BDAnalytics.offerComparable(item,s)}));
    const all=candidates
      .filter(x=>x.factor!=null)
      .map(x=>({...x,low:x.shop.price_low*x.factor,high:x.shop.price_high*x.factor,
        mid:(x.shop.price_low+x.shop.price_high)/2*x.factor}))
      .sort((a,b)=>a.mid-b.mid);
    const shop=all.length?all[0].shop:(item.supershop||null);
    if(!hasBazar){noBazar.push({slug,item,qty,shop});return}
    if(!shopsOf(item).length){noShop.push({slug,item,qty});return}
    if(!all.length){(candidates.some(x=>x.status.startsWith("grade"))?gradeMismatch:unitMismatch).push({slug,item,qty,shop});return}
    const f=all[0].factor;
    const bazarMid=(item.price_low+item.price_high)/2;
    const shopLow=all[0].low,shopHigh=all[0].high,shopMid=all[0].mid;
    rows.push({slug,item,qty,shop,factor:f,allShops:all,
      bazarLow:item.price_low,bazarHigh:item.price_high,bazarMid,
      shopLow,shopHigh,shopMid,
      bazarLine:bazarMid*qty,shopLine:shopMid*qty,
      saveLine:(bazarMid-shopMid)*qty,
      cheapest:bazarMid<shopMid?"bazar":shopMid<bazarMid?"shop":"equal"})});
  const bazarTotal=rows.reduce((s,r)=>s+r.bazarLine,0);
  const shopTotal=rows.reduce((s,r)=>s+r.shopLine,0);
  const bestMix=rows.reduce((s,r)=>s+Math.min(r.bazarLine,r.shopLine),0);
  const shops={};
  rows.forEach(r=>r.allShops.forEach(x=>{
    const s=shops[x.shop.shop]||(shops[x.shop.shop]={shop:x.shop.shop,
      count:0,bazarTotal:0,shopTotal:0});
    s.count++;s.bazarTotal+=r.bazarLine;s.shopTotal+=x.mid*r.qty}));
  Object.values(shops).forEach(s=>s.save=s.bazarTotal-s.shopTotal);
  const listCount=(entries||[]).filter(e=>bySlug[e.slug]).length;
  return {rows,noShop,noBazar,unitMismatch,gradeMismatch,listCount,
    comparable:rows.length,bazarTotal,shopTotal,
    save:bazarTotal-shopTotal,bestMix,
    shops:Object.values(shops).sort((a,b)=>b.count-a.count)}}
function compareShareText(data,entries){
  const c=compareList(data,entries);
  const lines=["🏪 বাজার vs সুপারশপ তুলনা (বাজারদর)",
    `তুলনা করা গেছে ${BN(c.comparable)}/${BN(c.listCount)}টি পণ্য (ঢাকার বাজার দর বনাম সুপারশপ দর, তারিখ ${BN(data.data_date||"")})`,""];
  c.rows.forEach(r=>lines.push(
    `• ${r.item.name_bn} — বাজার ≈ ${money(r.bazarLine)} / ${r.shop.shop} ≈ ${money(r.shopLine)} — `+
    (r.cheapest==="bazar"?"বাজারের তালিকায় কম":r.cheapest==="shop"?"সুপারশপের তালিকায় কম":"সমান")));
  if(c.comparable)lines.push("",`বাজার মোট ≈ ${money(c.bazarTotal)} • সুপারশপ মোট ≈ ${money(c.shopTotal)} • তালিকাভুক্ত দরের পার্থক্য ≈ ${money(Math.abs(c.save))}`);
  else lines.push("সমমান যাচাইযোগ্য বা একই এককের যথেষ্ট দর নেই; মোট দেখানো হয়নি।");
  lines.push("সমমান/গ্রেড নিশ্চিত নয়; এটি নিশ্চিত সাশ্রয় নয়। মাছ-মাংস ও অস্পষ্ট প্যাক বাদ।","bazardam.zerostudio.tech");
  return lines.join("\n")}

/* ---------------- 3. মাসিক বাজেট ---------------- */
/* Starting quantities are an editable assumption per person per month,
   labelled as such in the UI — not a dietary recommendation. */
const STAPLES=[
 {slug:"medium-rice-brri-dhan28",perPerson:12},
 {slug:"wheat-flour-atta-loose",perPerson:2},
 {slug:"soybean-oil-loose",perPerson:1},
 {slug:"red-lentils-medium-grain",perPerson:0.75},
 {slug:"sugar",perPerson:0.5},
 {slug:"iodised-salt-packaged",perPerson:0.25},
 {slug:"onion-local",perPerson:1.5},
 {slug:"potato",perPerson:3},
 {slug:"carrot",perPerson:1},
 {slug:"cabbage",perPerson:2},
 {slug:"farm-eggs",perPerson:4},
 {slug:"liquid-milk",perPerson:3},
 {slug:"broiler-chicken",perPerson:1.5},
 {slug:"rohu-rui-fish",perPerson:1},
 {slug:"beef",perPerson:0.5},
 {slug:"garlic-local",perPerson:0.25},
 {slug:"ginger-local",perPerson:0.25},
 {slug:"green-chilli",perPerson:0.25},
 {slug:"turmeric-local",perPerson:0.1},
 {slug:"tea-leaves",perPerson:0.1}
];
const round2=n=>Math.round(n*100)/100;
function defaultQty(family){const q={};
  STAPLES.forEach(s=>q[s.slug]=round2(s.perPerson*family));return q}
function budgetCalc(data,family,qtyMap){
  const bySlug={};(data.items||[]).forEach(i=>bySlug[i.slug]=i);
  const rows=STAPLES.map(s=>{
    const item=bySlug[s.slug];if(!item)return null;
    const qty=Math.max(0,+((qtyMap||{})[s.slug])||0);
    return {slug:s.slug,item,qty,perPerson:s.perPerson,
      low:item.price_low*qty,high:item.price_high*qty,
      mid:(item.price_low+item.price_high)/2*qty,
      kind:item.price_kind==="supershop"?"supershop":"bazar"}}).filter(Boolean);
  const totalLow=rows.reduce((s,r)=>s+r.low,0);
  const totalHigh=rows.reduce((s,r)=>s+r.high,0);
  const totalMid=rows.reduce((s,r)=>s+r.mid,0);
  const fam=Math.max(1,+family||1);
  return {rows,family:fam,totalLow,totalHigh,totalMid,
    perPersonMid:totalMid/fam,perDayMid:totalMid/30,
    included:rows.filter(r=>r.qty>0).length}}
function budgetShareText(data,family,qtyMap){
  const b=budgetCalc(data,family,qtyMap);
  const lines=[`🧮 মাসিক বাজার বাজেট (বাজারদর) — ${BN(b.family)} জনের পরিবার`,
    `দরের তারিখ: ${BN(data.data_date||"")} • আনুমানিক`,""];
  b.rows.filter(r=>r.qty>0).forEach(r=>lines.push(
    `• ${r.item.name_bn} — ${BN(r.qty)} ${unitLabel(r.item.unit)} — ${rangeMoney(r.low,r.high)}`));
  lines.push("",`মাসিক মোট ≈ ${rangeMoney(b.totalLow,b.totalHigh)} (মাঝামাঝি ${money(b.totalMid)})`,
    `জনপ্রতি ≈ ${money(b.perPersonMid)} • দিনে ≈ ${money(b.perDayMid)}`,
    "পরিমাণ নিজের পরিবার অনুযায়ী বদলানো যায়; দাম আনুমানিক, বাজারে ভিন্ন হতে পারে।",
    "bazardam.zerostudio.tech");
  return lines.join("\n")}
function unitLabel(u){return {"kg":"কেজি","kg (packet)":"কেজি (প্যাকেট)",
  "litre":"লিটার","hali (4 pieces)":"হালি","piece":"পিস"}[u]||u}
function qtyBn(q){return BN(String(round2(q)))}

/* ---------------- UI ---------------- */
const D=()=>window.BD_DATA||{items:[],divisions:[]};
let areaReportsCache=null,areaLoaded=false,budgetRendered=false;
function statusBadge(r){
  return r.status==="approved"
    ?`<span class="badge verified">✅ যাচাই করা</span>`
    :`<span class="badge pending">⏳ যাচাই বাকি</span>`}
async function fetchReports(){
  const c=window.BD_SUPABASE;if(!c)throw new Error("no config");
  const r=await fetch(c.url+"/rest/v1/bazardam_reports?select=item_slug,item_name,area,area_key,area_detail,division,price,unit,status,created_at&order=created_at.desc&limit=300",
    {headers:{apikey:c.publishableKey,Authorization:"Bearer "+c.publishableKey}});
  if(!r.ok)throw new Error(r.status);
  return r.json()}
function divisionContextHtml(area){
  const dv=(D().divisions||[]).find(x=>x.key===area.divisionKey);
  if(!dv)return"";
  if(area.divisionKey==="dhaka")
    return `<p class="sub">অফিসিয়াল দর: ঢাকার মূল তালিকা (${BN(D().items.length)}টি পণ্য, তারিখ ${bnDate(D().data_date)}, সূত্র TCB/DAM ও সুপারশপ) হোমে দেখুন। নিচের এলাকার দর শুধু ব্যবহারকারীদের রিপোর্ট থেকে।</p>`;
  const n=Object.keys(dv.items||{}).length;
  return `<p class="sub">অফিসিয়াল বিভাগীয় দর: ${esc(dv.name_bn)} বিভাগের ${BN(n)}টি পণ্যের দর (সূত্র: ${esc(dv.source)}, তারিখ ${bnDate(dv.data_date)}) হোমে বিভাগ বেছে দেখুন।${dv.note?" "+esc(dv.note):""} নিচের এলাকার দর শুধু ব্যবহারকারীদের রিপোর্ট থেকে।</p>`}
function renderArea(){
  const sel=document.getElementById("areaSelect"),box=document.getElementById("areaResults");
  if(!sel||!box)return;
  const areaKey=sel.value||"mirpur",area=areaByKey(areaKey);
  try{localStorage.setItem("bd_area",areaKey)}catch(e){}
  const ctx=document.getElementById("areaContext");
  if(ctx)ctx.innerHTML=divisionContextHtml(area);
  if(!areaLoaded){box.innerHTML=`<p class="sub">রিপোর্ট লোড হচ্ছে...</p>`;return}
  if(areaReportsCache===null){
    box.innerHTML=`<div class="emptybox"><div class="big">📍</div><h3>রিপোর্ট লোড করা যায়নি</h3>
      <p>ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন। অফিসিয়াল দর হোমে আছে।</p>
      <button class="primary" type="button" id="areaRetry">আবার চেষ্টা করুন</button></div>`;
    const rb=document.getElementById("areaRetry");
    if(rb)rb.onclick=()=>loadArea(true);
    return}
  const g=groupAreaReports(areaReportsCache,areaKey);
  if(!g.total){
    box.innerHTML=`<div class="emptybox"><div class="big">📍</div>
      <h3>${esc(area.name_bn)} এলাকার কোনো রিপোর্ট এখনো নেই</h3>
      <p>এই এলাকার দাম আমরা বানিয়ে দেখাই না — ব্যবহারকারীরা দাম জানালে এখানে তারিখ ও রিপোর্ট সংখ্যাসহ দেখাবে।
      প্রথম রিপোর্টটি আপনিই করুন, প্রতি রিপোর্টে ৫ পয়েন্ট।</p>
      <button class="primary" type="button" data-report-area="${area.key}">🏷️ ${esc(area.name_bn)}-এর দাম জানান</button></div>`;
    return}
  box.innerHTML=
   `<div class="panel totalpanel"><div class="meta">📍 ${esc(area.name_bn)} • ব্যবহারকারীদের রিপোর্ট</div>
     <div class="bigprice" style="font-size:30px">${BN(g.total)}টি রিপোর্ট</div>
     <p class="sub" style="margin:2px 0">✅ যাচাই করা (অ্যাডমিন অনুমোদিত) ${BN(g.approved)}টি • ⏳ যাচাই বাকি ${BN(g.pending)}টি • ${BN(g.groups.length)}টি পণ্য</p>
     <p class="sub" style="margin:2px 0">যাচাই বাকি রিপোর্টের দাম নিশ্চিত নয় — কেনার আগে যাচাই করুন।</p></div>`+
   g.groups.map(gr=>`<div class="card listcard"><div class="cardmain">
     <div class="thumb"><img src="/assets/items/${esc(gr.slug)}.svg" alt="${esc(gr.name)}" loading="lazy"></div>
     <div><h3>${esc(gr.name)}</h3>
       <div class="meta">${unitBn(gr.unit)} • ${BN(gr.count)}টি রিপোর্ট (✅ ${BN(gr.approved)} • ⏳ ${BN(gr.pending)})</div>
       <div class="meta">সর্বশেষ রিপোর্ট: ${bnDate(gr.latest)} • মাঝামাঝি (median) ৳${BN(gr.median)}</div></div>
     <div class="price"><b>${rangeMoney(gr.min,gr.max)}</b>
       <div class="meta">সর্বশেষ ৳${BN(gr.latestPrice)}</div></div></div></div>`).join("")+
   `<div class="sec"><h2>সাম্প্রতিক রিপোর্ট</h2></div>`+
   g.reports.slice(0,20).map(r=>`<div class="card">
     <div class="thumb"><img src="/assets/items/${esc(r.item_slug)}.svg" alt="" loading="lazy"></div>
     <div><h3>${esc(r.item_name)}</h3>
       <div class="meta">📍 ${esc(r.area)}${r.area_detail?" — "+esc(r.area_detail):""} • ${bnDate(r.created_at)}</div>
       ${statusBadge(r)}</div>
     <div class="price"><b>৳${BN(r.price)}</b><div class="meta">${unitBn(r.unit)}</div></div></div>`).join("")+
   `<button class="primary morebtn" type="button" data-report-area="${area.key}">🏷️ ${esc(area.name_bn)}-এর দাম জানান (+৫ পয়েন্ট)</button>`}
async function loadArea(force){
  if(areaLoaded&&!force){renderArea();return}
  areaLoaded=false;renderArea();
  try{areaReportsCache=await fetchReports()}
  catch(e){areaReportsCache=null}
  areaLoaded=true;renderArea()}

function renderCompare(){
  const box=document.getElementById("compareBox");if(!box)return;
  const entries=window.BDList?BDList.items():[];
  if(!entries.length){
    box.innerHTML=`<div class="emptybox"><div class="big">🏪</div><h3>বাজার লিস্ট খালি</h3>
      <p>আগে বাজার লিস্টে পণ্য ও পরিমাণ যোগ করুন — তারপর একই লিস্ট বাজারে কিনলে কত,
      সুপারশপে (Chaldal/Agora/Shwapno/Meena Bazar/Unimart/Daily Shopping) কিনলে কত, হিসাব দেখাবে।</p>
      <button class="primary" type="button" data-goto="bazarlist">🧾 বাজার লিস্ট বানান</button></div>`;
    return}
  const c=compareList(D(),entries);
  let h=`<div class="panel totalpanel">
    <div class="meta">তুলনা ${BN(c.comparable)}/${BN(c.listCount)}টি • ঢাকা • দর ${bnDate(D().data_date)}</div>
    ${c.comparable?`<div class="comparegrid"><div class="stat"><b>${money(c.bazarTotal)}</b><span>বাজার (মাঝদর)</span></div><div class="stat"><b>${money(c.shopTotal)}</b><span>সুপারশপ (মাঝদর)</span></div></div><p class="savelines">তালিকাভুক্ত দরের পার্থক্য ≈ <b>${money(Math.abs(c.save))}</b></p>`:"<p>তুলনার জন্য যথেষ্ট সমমান/এককের দর নেই। মোট হিসাব দেখানো হচ্ছে না।</p>"}
    <p class="sub">একক মিললেও গ্রেড ও আউটলেটভেদে পার্থক্য থাকতে পারে। নিশ্চিত সাশ্রয় নয়; মাছ-মাংস ও অস্পষ্ট প্যাকের দর সমমান যাচাই ছাড়া বাদ।</p></div>`;
  if(c.shops.length)h+=`<div class="panel"><h3>🏪 সুপারশপ অনুযায়ী</h3>
    <p class="sub">প্রতিটি দোকানের হিসাব শুধু সেই দোকানের দর থাকা পণ্যগুলোর উপর (পণ্যের সংখ্যা দেখানো আছে) — তাই দোকানভেদে মোট সরাসরি তুলনীয় নয়, বাজারের মোটের সঙ্গে পার্থক্য দেখুন।</p>
    <table class="divtable"><tr><th>সুপারশপ</th><th>পণ্য</th><th>বাজার ≈</th><th>সুপারশপ ≈</th><th>পার্থক্য</th></tr>`+
    c.shops.map(s=>`<tr><td><b>${esc(s.shop)}</b></td><td>${BN(s.count)}টি</td>
      <td class="dp">${money(s.bazarTotal)}</td><td class="dp">${money(s.shopTotal)}</td>
      <td>${s.save>0?"সুপারশপে "+money(s.save)+" পার্থক্য":s.save<0?"বাজারে "+money(-s.save)+" পার্থক্য":"সমান"}</td></tr>`).join("")+
    `</table></div>`;
  if(c.rows.length)h+=`<div class="sec"><h2>পণ্য অনুযায়ী তালিকাভুক্ত দরের পার্থক্য</h2></div>`+
    c.rows.map(r=>`<div class="card listcard"><div class="cardmain">
      <div class="thumb"><img src="/assets/items/${esc(r.slug)}.svg" alt="${esc(r.item.name_bn)}" loading="lazy"></div>
      <div><h3>${esc(r.item.name_bn)}</h3>
        <div class="meta">${window.BDList?BDList.qtyText(r.qty,r.item.unit):BN(r.qty)} • বাজার ${rangeMoney(r.bazarLow,r.bazarHigh)} ${unitBn(r.item.unit)}</div>
        <div class="meta shop">🏪 ${r.allShops.map((x,n)=>esc(x.shop.shop)+": "+rangeMoney(x.low,x.high)).join(" • ")} ${unitBn(r.item.unit)}</div>
        <span class="badge ${r.cheapest==="shop"?"down":r.cheapest==="bazar"?"flat":"flat"}">${r.cheapest==="shop"?"🏪 সুপারশপের তালিকায় কম":r.cheapest==="bazar"?"🧺 বাজারের তালিকায় কম":"সমান দাম"}${r.saveLine?" • পার্থক্য ≈ "+money(Math.abs(r.saveLine)):""}</span></div>
      <div class="price"><b>${money(Math.min(r.bazarLine,r.shopLine))}</b><div class="meta">কম তালিকাভুক্ত দর</div></div>
      </div></div>`).join("");
  const missing=[...c.noShop.map(r=>({...r,why:"সুপারশপ দর নেই"})),
                 ...c.noBazar.map(r=>({...r,why:"ঢাকার বাজার দর নেই (শুধু সুপারশপ দর)"})),
                 ...c.unitMismatch.map(r=>({...r,why:"একক মেলে না, তুলনা করা যায়নি"})),...c.gradeMismatch.map(r=>({...r,why:"গ্রেড বা প্যাকের সমমান নিশ্চিত নয়"}))];
  if(missing.length)h+=`<div class="panel"><h3>তুলনায় আসেনি (${BN(missing.length)}টি)</h3>
    <p class="sub">এগুলোর দর বানিয়ে ধরা হয়নি — মোট হিসাবের বাইরে রাখা হয়েছে।</p>`+
    missing.map(r=>`<div class="meta" style="margin:6px 0">• <b>${esc(r.item.name_bn)}</b> — ${esc(r.why)}</div>`).join("")+`</div>`;
  h+=`<div class="listactions">
    <button class="primary" type="button" id="compareShareBtn">📤 শেয়ার করুন</button>
    <button type="button" id="compareCopyBtn">📋 কপি করুন</button></div>`;
  box.innerHTML=h;
  const share=document.getElementById("compareShareBtn"),
        copy=document.getElementById("compareCopyBtn");
  if(share)share.onclick=()=>shareText(compareShareText(D(),entries),"বাজার vs সুপারশপ — বাজারদর");
  if(copy)copy.onclick=async()=>toast(await copyText(compareShareText(D(),entries))
    ?"📋 তুলনা কপি হয়েছে":"কপি করা যায়নি")}
async function copyText(text){
  try{await navigator.clipboard.writeText(text);return true}
  catch(e){const ta=document.createElement("textarea");ta.value=text;
    ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);
    ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(e2){}
    ta.remove();return ok}}
async function shareText(text,title){
  if(navigator.share){try{await navigator.share({title,text});return}
    catch(e){if(e&&e.name==="AbortError")return}}
  toast(await copyText(text)?"📋 কপি হয়েছে — যেখানে খুশি পেস্ট করুন":"কপি করা যায়নি")}
function toast(m){if(window.BDList)BDList.toast(m)}

/* budget state: {family, qty:{slug:qty}, edited:[slug]} in localStorage */
const BKEY="bd_budget";
function budgetState(){
  try{const v=JSON.parse(localStorage.getItem(BKEY)||"null");
    if(v&&v.qty)return {family:Math.max(1,+v.family||4),qty:v.qty,
      edited:Array.isArray(v.edited)?v.edited:[]}}catch(e){}
  return {family:4,qty:defaultQty(4),edited:[]}}
function saveBudget(st){try{localStorage.setItem(BKEY,JSON.stringify(st))}catch(e){}}
function renderBudget(){
  const box=document.getElementById("budgetBox");if(!box)return;
  const st=budgetState(),b=budgetCalc(D(),st.family,st.qty);
  box.innerHTML=`
   <div class="panel">
     <label class="budgetfamily">👨‍👩‍👧‍👦 পরিবারের সদস্য
       <input id="budgetFamily" type="number" min="1" max="30" step="1" value="${st.family}" inputmode="numeric"> জন</label>
     <p class="sub" style="margin:8px 0 0">নিচের পরিমাণগুলো <b>শুরুর অনুমান</b> (জনপ্রতি মাসিক পরিমাণ ধরে) — নিজের পরিবারের অভ্যাস অনুযায়ী প্রতিটি পরিমাণ বদলে নিন। সদস্য সংখ্যা বদলালে, নিজে বদলানো পরিমাণ ছাড়া বাকিগুলো অনুপাতে বদলে যাবে। দর: ${bnDate(D().data_date)}, আনুমানিক।</p>
   </div>
   <div id="budgetRows">`+
   b.rows.map(r=>`<div class="budgetrow">
     <div class="thumb"><img src="/assets/items/${esc(r.slug)}.svg" alt="" loading="lazy"></div>
     <div class="budgetmain"><h3>${esc(r.item.name_bn)}</h3>
       <div class="meta">${rangeMoney(r.item.price_low,r.item.price_high)} ${unitBn(r.item.unit)} • ${r.kind==="supershop"?"🏪 সুপারশপ দর":"🧺 বাজার দর"} • অনুমান: জনপ্রতি ${qtyBn(r.perPerson)} ${unitLabel(r.item.unit)}/মাস</div></div>
     <label class="budgetqty"><input type="number" min="0" step="any" inputmode="decimal"
       data-budget-qty="${esc(r.slug)}" value="${st.qty[r.slug]==null?"":st.qty[r.slug]}"
       aria-label="${esc(r.item.name_bn)} মাসিক পরিমাণ"> <span>${unitLabel(r.item.unit)}</span></label>
     <div class="price budgetline" id="budgetLine-${esc(r.slug)}"><b>${rangeMoney(r.low,r.high)}</b></div>
   </div>`).join("")+`</div>
   <div class="panel totalpanel" id="budgetTotal"></div>
   <div class="listactions">
     <button class="primary" type="button" id="budgetShareBtn">📤 শেয়ার করুন</button>
     <button type="button" id="budgetCopyBtn">📋 কপি করুন</button>
     <button type="button" id="budgetResetBtn">↺ অনুমানে ফিরুন</button>
   </div>
   <p class="sub">এই হিসাব শুধু উপরের ${BN(b.rows.length)}টি নিত্যপণ্যের — ভাড়া, গ্যাস, যাতায়াত বা অন্য খরচ এর মধ্যে নেই। পরিমাণ ০ দিলে পণ্যটি হিসাব থেকে বাদ যাবে।</p>`;
  budgetRendered=true;
  renderBudgetTotal();
  const fam=document.getElementById("budgetFamily");
  fam.addEventListener("change",()=>{
    const st2=budgetState();let n=Math.round(+fam.value)||1;
    n=Math.min(30,Math.max(1,n));fam.value=n;
    const old=st2.family;st2.family=n;
    STAPLES.forEach(s=>{if(!st2.edited.includes(s.slug))
      st2.qty[s.slug]=round2(s.perPerson*n)});
    saveBudget(st2);renderBudget()});
  box.querySelectorAll("[data-budget-qty]").forEach(inp=>{
    inp.addEventListener("input",()=>{
      const st2=budgetState(),slug=inp.getAttribute("data-budget-qty");
      st2.qty[slug]=Math.max(0,+inp.value||0);
      if(!st2.edited.includes(slug))st2.edited.push(slug);
      saveBudget(st2);renderBudgetTotal()})});
  document.getElementById("budgetShareBtn").onclick=()=>{
    const st2=budgetState();
    shareText(budgetShareText(D(),st2.family,st2.qty),"মাসিক বাজার বাজেট — বাজারদর")};
  document.getElementById("budgetCopyBtn").onclick=async()=>{
    const st2=budgetState();
    toast(await copyText(budgetShareText(D(),st2.family,st2.qty))
      ?"📋 বাজেট কপি হয়েছে":"কপি করা যায়নি")};
  document.getElementById("budgetResetBtn").onclick=()=>{
    const st2=budgetState();
    saveBudget({family:st2.family,qty:defaultQty(st2.family),edited:[]});
    renderBudget();toast("↺ শুরুর অনুমানে ফিরে গেছে")}}
function renderBudgetTotal(){
  const el=document.getElementById("budgetTotal");if(!el)return;
  const st=budgetState(),b=budgetCalc(D(),st.family,st.qty);
  b.rows.forEach(r=>{const line=document.getElementById("budgetLine-"+r.slug);
    if(line)line.innerHTML=`<b>${rangeMoney(r.low,r.high)}</b>`});
  el.innerHTML=`<div class="meta">মাসিক মোট • ${BN(b.family)} জনের পরিবার • ${BN(b.included)}/${BN(b.rows.length)}টি পণ্য হিসাবে আছে • দর ${bnDate(D().data_date)}</div>
    <div class="bigprice">${rangeMoney(b.totalLow,b.totalHigh)}</div>
    <p class="sub" style="margin:2px 0">মাঝামাঝি ধরলে ≈ <b>${money(b.totalMid)}</b> • জনপ্রতি ≈ ${money(b.perPersonMid)} • দিনে ≈ ${money(b.perDayMid)}</p>
    <p class="sub" style="margin:2px 0">আনুমানিক — বাজারে দাম ভিন্ন হতে পারে।</p>`}

/* ---------------- 4. রেসিপি খরচ (Phase B) ---------------- */
/* Base quantities are for baseServings people, in the catalogue item's own
   unit (kg / litre / hali / piece). They are a starting assumption the user
   can edit per ingredient — labelled as such. Cost uses the item's current
   recorded price (bazar, or 🏪 supershop where that is the only price);
   an ingredient with no catalogue price is listed as missing and left out
   of the total, never guessed. */
const RECIPES=[
 {key:"chicken-biryani",name_bn:"মুরগির বিরিয়ানি",icon:"🍗",baseServings:4,ing:[
  ["aromatic-polao-rice-loose",0.5],["broiler-chicken",0.8],["potato",0.3],
  ["onion-local",0.25],["soybean-oil-loose",0.1],["tok-doi",0.15],
  ["ginger-local",0.03],["garlic-local",0.03],["biryani-masala",0.02],
  ["ghee",0.03],["green-chilli",0.02],["lemon",0.5],["sugar",0.01],
  ["iodised-salt-packaged",0.015]]},
 {key:"khichuri",name_bn:"খিচুড়ি",icon:"🍲",baseServings:4,ing:[
  ["medium-rice-brri-dhan28",0.4],["mung-dal",0.15],["red-lentils-medium-grain",0.1],
  ["potato",0.25],["carrot",0.15],["onion-local",0.15],["soybean-oil-loose",0.06],
  ["ginger-local",0.02],["turmeric-local",0.01],["green-chilli",0.015],
  ["iodised-salt-packaged",0.012]]},
 {key:"fish-curry",name_bn:"রুই মাছের ঝোল",icon:"🐟",baseServings:4,ing:[
  ["rohu-rui-fish",0.6],["potato",0.25],["tomato",0.2],["onion-local",0.2],
  ["soybean-oil-loose",0.07],["turmeric-local",0.01],["dried-chilli-local",0.008],
  ["coriander-seed",0.01],["green-chilli",0.015],["iodised-salt-packaged",0.01]]},
 {key:"chicken-curry",name_bn:"মুরগির মাংসের ঝোল",icon:"🍗",baseServings:4,ing:[
  ["broiler-chicken",0.8],["potato",0.3],["onion-local",0.25],
  ["soybean-oil-loose",0.08],["ginger-local",0.03],["garlic-local",0.03],
  ["turmeric-local",0.01],["dried-chilli-local",0.01],["cumin",0.008],
  ["iodised-salt-packaged",0.012]]},
 {key:"beef-curry",name_bn:"গরুর মাংসের ঝোল",icon:"🥩",baseServings:4,ing:[
  ["beef",0.7],["potato",0.3],["onion-local",0.25],["soybean-oil-loose",0.08],
  ["ginger-local",0.03],["garlic-local",0.03],["turmeric-local",0.01],
  ["dried-chilli-local",0.01],["cumin",0.008],["cinnamon",0.005],
  ["iodised-salt-packaged",0.012]]},
 {key:"masoor-dal",name_bn:"মসুর ডাল",icon:"🍵",baseServings:4,ing:[
  ["red-lentils-medium-grain",0.2],["onion-local",0.08],["garlic-local",0.02],
  ["soybean-oil-loose",0.03],["turmeric-local",0.008],["dried-chilli-local",0.005],
  ["green-chilli",0.01],["iodised-salt-packaged",0.01]]},
 {key:"mixed-veg",name_bn:"মিশ্র সবজি ভাজি",icon:"🥦",baseServings:4,ing:[
  ["potato",0.3],["carrot",0.2],["cabbage",0.5],["cauliflower",0.5],
  ["yardlong-bean-borboti",0.15],["onion-local",0.1],["soybean-oil-loose",0.05],
  ["turmeric-local",0.008],["green-chilli",0.015],["iodised-salt-packaged",0.01]]},
 {key:"egg-curry",name_bn:"ডিমের ঝোল",icon:"🥚",baseServings:4,ing:[
  ["farm-eggs",2],["potato",0.25],["tomato",0.2],["onion-local",0.2],
  ["soybean-oil-loose",0.06],["ginger-local",0.015],["turmeric-local",0.01],
  ["dried-chilli-local",0.008],["iodised-salt-packaged",0.01]]}
];
const recipeByKey=k=>RECIPES.find(r=>r.key===k)||RECIPES[0];
/* qty overrides: {slug: qtyInCatalogueUnit} for the chosen servings.
   Without an override, qty scales linearly from the base recipe. */
function recipeCalc(data,key,servings,qtyOverrides){
  const rec=recipeByKey(key),bySlug={};
  (data.items||[]).forEach(i=>bySlug[i.slug]=i);
  const serv=Math.max(1,Math.min(50,+servings||rec.baseServings));
  const rows=[],missing=[];
  rec.ing.forEach(([slug,baseQty])=>{
    const item=bySlug[slug];
    const qty=(qtyOverrides&&qtyOverrides[slug]!=null)
      ?Math.max(0,+qtyOverrides[slug]||0)
      :baseQty*serv/rec.baseServings;
    if(!item||item.price_low==null){missing.push({slug,qty});return}
    rows.push({slug,item,qty,baseQty,
      low:item.price_low*qty,high:item.price_high*qty,
      mid:(item.price_low+item.price_high)/2*qty,
      kind:item.price_kind==="supershop"?"supershop":"bazar"})});
  const totalLow=rows.reduce((s,r)=>s+r.low,0);
  const totalHigh=rows.reduce((s,r)=>s+r.high,0);
  const totalMid=rows.reduce((s,r)=>s+r.mid,0);
  return {recipe:rec,servings:serv,rows,missing,totalLow,totalHigh,totalMid,
    perServingMid:totalMid/serv,perServingLow:totalLow/serv,
    perServingHigh:totalHigh/serv,
    ingredientCount:rec.ing.length,pricedCount:rows.length}}
/* Human quantity: grams/ml for kg/litre, pieces for hali. */
function qtyHuman(qty,unit){
  if(unit==="kg"||unit==="kg (packet)")
    return qty>=1?BN(round2(qty))+" কেজি":BN(Math.round(qty*1000))+" গ্রাম";
  if(unit==="litre")
    return qty>=1?BN(round2(qty))+" লিটার":BN(Math.round(qty*1000))+" মিলি";
  if(unit==="hali (4 pieces)")return BN(Math.round(qty*4))+"টি ("+BN(round2(qty))+" হালি)";
  if(unit==="piece")return BN(round2(qty))+" পিস";
  return BN(round2(qty))+" "+unit}
function qtyInputSpec(unit){ /* editable input unit + factor to catalogue unit */
  if(unit==="kg")return {label:"গ্রাম",factor:1000,step:250};
  if(unit==="litre")return {label:"মিলি",factor:1000,step:250};
  if(unit==="kg (packet)")return {label:"প্যাকেট",factor:1,step:1};
  if(unit==="hali (4 pieces)")return {label:"টি",factor:4,step:1};
  return {label:"পিস",factor:1,step:1}}
function recipeShareText(data,key,servings,qtyOverrides){
  const c=recipeCalc(data,key,servings,qtyOverrides);
  const lines=[`${c.recipe.icon} ${c.recipe.name_bn} — ${BN(c.servings)} জনের খরচ (বাজারদর)`,
    `দরের তারিখ: ${BN(data.data_date||"")} • আনুমানিক`,""];
  c.rows.forEach(r=>lines.push(
    `• ${r.item.name_bn} — ${qtyHuman(r.qty,r.item.unit)} — ${rangeMoney(r.low,r.high)}${r.kind==="supershop"?" (🏪 সুপারশপ দর)":""}`));
  if(c.missing.length)lines.push("",
    `দাম পাওয়া যায়নি বলে হিসাবে নেই: ${c.missing.map(m=>m.slug).join(", ")}`);
  lines.push("",`মোট খরচ ≈ ${rangeMoney(c.totalLow,c.totalHigh)} (মাঝামাঝি ${money(c.totalMid)})`,
    `জনপ্রতি ≈ ${money(c.perServingMid)}`,
    "পরিমাণ শুরুর অনুমান — নিজের মতো বদলানো যায়; দাম আনুমানিক, বাজারে ভিন্ন হতে পারে।",
    "bazardam.zerostudio.tech/#recipe");
  return lines.join("\n")}

/* ---------------- 5. আজকের অফার (Phase B) ---------------- */
/* Real offers only: a supershop listing whose recorded regular_price is
   above the recorded offer price. No regular price in the data = no offer
   shown (a low price alone is not an offer). Expiry is shown ONLY when the
   source stated one (supershop.offer_expires); otherwise no expiry line.
   The check date is always labelled so a stale offer reads as stale. */
function dhakaToday(){const p=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(x=>[x.type,x.value]));return p.year+"-"+p.month+"-"+p.day}
function offerLabel(o){return {recent:"সাম্প্রতিক তালিকা",stale:"পুরোনো তালিকা — পুনরায় যাচাই দরকার",expired:"মেয়াদ শেষ",unknown:"যাচাইয়ের তারিখ অজানা"}[o.status]+(!o.expires?" • মেয়াদ অজানা":"")}
function extractOffers(data,today=dhakaToday()){
  const out=[];
  (data.items||[]).forEach(i=>shopsOf(i).forEach(s=>{
    const regular=+s.regular_price||0;
    const offerLow=+s.price_low,offerHigh=+s.price_high;
    if(!(regular>0)||!(offerLow>0)||regular<=offerHigh)return;
    const offerMid=(offerLow+offerHigh)/2;
    out.push({slug:i.slug,item:i,shop:s.shop,unit:s.unit||i.unit,
      regular,offerLow,offerHigh,offerMid,
      save:regular-offerMid,
      discountPct:(regular-offerMid)/regular*100,
      sourceDate:s.source_date||null,
      expires:s.offer_expires||null,status:BDAnalytics.offerState(s.source_date,s.offer_expires,today)})}));
  return out.sort((a,b)=>b.discountPct-a.discountPct)}
function offersShareText(data){
  const offers=extractOffers(data);
  const lines=["🏷️ সর্বশেষ তালিকাভুক্ত অফার (বাজারদর) — বর্তমান কিনা নিশ্চিত নয়",""];
  offers.forEach(o=>lines.push(
    `• ${o.item.name_bn} (${o.shop}) — অফার ${rangeMoney(o.offerLow,o.offerHigh)}, নিয়মিত ${money(o.regular)} — ${BN(Math.round(o.discountPct))}% ছাড় (সাশ্রয় ≈ ${money(o.save)})${o.sourceDate?" • যাচাই "+BN(o.sourceDate):""}${o.expires?" • মেয়াদ "+BN(o.expires):""} • ${offerLabel(o)}`));
  lines.push("","অফার বদলে যেতে পারে — কেনার আগে দোকানে/ওয়েবসাইটে যাচাই করুন।",
    "bazardam.zerostudio.tech/#offers");
  return lines.join("\n")}

/* ---------------- 6. শেয়ার কার্ড (Phase B) ---------------- */
/* "আজকের বাজার দাম" PNG card from real recorded prices: biggest recorded
   changes first, then everyday staples, 8 rows. Date = the data date,
   never dressed up as fresher than it is. */
const CARD_STAPLES=["fine-rice-miniket","soybean-oil-loose","onion-local",
  "potato","farm-eggs","broiler-chicken","red-lentils-medium-grain","sugar",
  "medium-rice-brri-dhan28","beef"];
const BN_MONTHS=["জানুয়ারি","ফেব্রুয়ারি","মার্চ","এপ্রিল","মে","জুন",
  "জুলাই","আগস্ট","সেপ্টেম্বর","অক্টোবর","নভেম্বর","ডিসেম্বর"];
function bnLongDate(s){
  const p=String(s||"").split("-");
  if(p.length!==3)return BN(s||"");
  return BN(+p[2])+" "+BN_MONTHS[+p[1]-1]+" "+BN(p[0])}
function shareCardData(data){
  const items=data.items||[],bySlug={};
  items.forEach(i=>bySlug[i.slug]=i);
  const changed=items.filter(i=>i.change_percent)
    .sort((a,b)=>Math.abs(b.change_percent)-Math.abs(a.change_percent));
  const picked=[],seen=new Set();
  const take=i=>{if(i&&!seen.has(i.slug)&&picked.length<8){
    seen.add(i.slug);picked.push(i)}};
  changed.slice(0,3).forEach(take);
  CARD_STAPLES.forEach(slug=>take(bySlug[slug]));
  items.forEach(take);
  const rows=picked.map(i=>({slug:i.slug,name_bn:i.name_bn,unit:i.unit,
    priceText:rangeMoney(i.price_low,i.price_high),
    unitText:unitBn(i.unit),
    change:i.change_percent||0,
    changeText:i.change_percent
      ?(i.change_percent>0?"▲ +"+BN(i.change_percent)+"%":"▼ "+BN(i.change_percent)+"%")
      :"",
    kind:i.price_kind==="supershop"?"supershop":"bazar"}));
  return {title:"আজকের বাজার দাম",date:data.data_date||"",
    dateText:bnLongDate(data.data_date),
    subtitle:"ঢাকার বাজার দর • আনুমানিক — বাজারে ভিন্ন হতে পারে",
    rows,changedCount:changed.length,
    footer:"bazardam.zerostudio.tech",
    sourceText:"সূত্র: TCB, DAM ও সুপারশপ • 🏪 = সুপারশপ দর"}}
/* Pure layout: every text run with position/size, so tests can verify the
   card content without a real canvas. Canvas is 1080x1350. */
function shareCardLayout(card){
  const W=1080,H=1350,runs=[];
  const add=(text,x,y,size,weight,color,align)=>runs.push(
    {text,x,y,size,weight:weight||400,color:color||"#17301f",align:align||"left"});
  add("🧺 বাজারদর",64,108,54,700,"#ffffff");
  add(card.title,64,196,76,700,"#ffffff");
  add("📅 "+card.dateText,64,258,40,600,"#d9f2e2");
  add(card.subtitle,64,314,34,400,"#d9f2e2");
  card.rows.forEach((r,idx)=>{
    const y=430+idx*104;
    add((r.kind==="supershop"?"🏪 ":"")+r.name_bn,88,y,42,700);
    add(r.unitText,88,y+46,30,400,"#63796a");
    add(r.priceText,W-88,y,46,700,"#087443","right");
    if(r.changeText)add(r.changeText,W-88,y+46,30,700,
      r.change>0?"#d63d17":"#0a9a58","right")});
  add(card.sourceText,64,H-118,30,400,"#63796a");
  add(card.footer,64,H-58,40,700,"#087443");
  return {width:W,height:H,runs,
    rowYs:card.rows.map((_,idx)=>430+idx*104)}}
function drawShareCard(canvas,card){
  const L=shareCardLayout(card),ctx=canvas.getContext("2d");
  canvas.width=L.width;canvas.height=L.height;
  ctx.fillStyle="#f4faf6";ctx.fillRect(0,0,L.width,L.height);
  const grad=ctx.createLinearGradient(0,0,L.width,360);
  grad.addColorStop(0,"#0b8a4b");grad.addColorStop(1,"#005c3f");
  ctx.fillStyle=grad;ctx.fillRect(0,0,L.width,360);
  card.rows.forEach((_,idx)=>{
    ctx.fillStyle=idx%2?"#eef7f0":"#ffffff";
    ctx.fillRect(48,368+idx*104,L.width-96,96)});
  L.runs.forEach(r=>{
    ctx.font=`${r.weight} ${r.size}px "Hind Siliguri","Noto Sans Bengali",sans-serif`;
    ctx.fillStyle=r.color;ctx.textAlign=r.align;ctx.textBaseline="alphabetic";
    ctx.fillText(r.text,r.x,r.y)});
  return canvas}

/* ---------------- Phase B UI ---------------- */
let recipeRendered=false,offersRendered=false;
const RKEY="bd_recipe";
function recipeState(){
  try{const v=JSON.parse(localStorage.getItem(RKEY)||"null");
    if(v&&v.key)return {key:v.key,servings:Math.max(1,+v.servings||4),
      qty:v.qty||{}}}catch(e){}
  return {key:"chicken-biryani",servings:4,qty:{}}}
function saveRecipe(st){try{localStorage.setItem(RKEY,JSON.stringify(st))}catch(e){}}
function renderRecipe(){
  const box=document.getElementById("recipeBox");if(!box)return;
  const st=recipeState(),c=recipeCalc(D(),st.key,st.servings,st.qty[st.key]);
  box.innerHTML=`
   <div class="recipechips" role="tablist" aria-label="রেসিপি বাছুন">`+
   RECIPES.map(r=>`<button type="button" class="recipechip${r.key===st.key?" active":""}"
     data-recipe="${r.key}">${r.icon} ${esc(r.name_bn)}</button>`).join("")+`</div>
   <div class="panel">
     <label class="budgetfamily">👨‍👩‍👧‍👦 কয় জনের জন্য
       <input id="recipeServings" type="number" min="1" max="50" step="1"
         value="${st.servings}" inputmode="numeric"> জন</label>
     <p class="sub" style="margin:8px 0 0">পরিমাণগুলো <b>শুরুর অনুমান</b> (${BN(c.recipe.baseServings)} জনের রেসিপি ধরে) — প্রতিটি পরিমাণ নিজের মতো বদলে নিন। দর: ${bnDate(D().data_date)}, আনুমানিক; 🏪 চিহ্নিত পণ্যের দর সুপারশপ দর (বাজারের দর নয়)।</p>
   </div>
   <div id="recipeRows">`+
   c.rows.map(r=>{const spec=qtyInputSpec(r.item.unit);return `<div class="budgetrow">
     <div class="thumb"><img src="/assets/items/${esc(r.slug)}.svg" alt="" loading="lazy"></div>
     <div class="budgetmain"><h3>${esc(r.item.name_bn)}</h3>
       <div class="meta">${rangeMoney(r.item.price_low,r.item.price_high)} ${unitBn(r.item.unit)} • ${r.kind==="supershop"?"🏪 সুপারশপ দর":"🧺 বাজার দর"}</div></div>
     <label class="budgetqty"><input type="number" min="0" step="${spec.step}" inputmode="decimal"
       data-recipe-qty="${esc(r.slug)}" data-factor="${spec.factor}"
       value="${Math.round(r.qty*spec.factor*10)/10}"
       aria-label="${esc(r.item.name_bn)} পরিমাণ (${spec.label})"> <span>${spec.label}</span></label>
     <div class="price budgetline" id="recipeLine-${esc(r.slug)}"><b>${rangeMoney(r.low,r.high)}</b></div>
   </div>`}).join("")+`</div>`+
   (c.missing.length?`<div class="note">⚠️ এই উপকরণগুলোর দাম আমাদের তালিকায় নেই, তাই মোট খরচে ধরা হয়নি: ${c.missing.map(m=>esc(m.slug)).join(", ")}। মোট খরচ তাই আংশিক।</div>`:"")+`
   <div class="panel totalpanel" id="recipeTotal"></div>
   <div class="listactions">
     <button class="primary" type="button" id="recipeShareBtn">📤 শেয়ার করুন</button>
     <button type="button" id="recipeCopyBtn">📋 কপি করুন</button>
     <button type="button" id="recipeResetBtn">↺ অনুমানে ফিরুন</button>
   </div>`;
  recipeRendered=true;
  renderRecipeTotal();
  box.querySelectorAll("[data-recipe]").forEach(b=>b.onclick=()=>{
    const st2=recipeState();st2.key=b.getAttribute("data-recipe");
    saveRecipe(st2);renderRecipe()});
  const serv=document.getElementById("recipeServings");
  serv.addEventListener("change",()=>{
    const st2=recipeState();let n=Math.round(+serv.value)||1;
    n=Math.min(50,Math.max(1,n));st2.servings=n;
    /* servings change rescales the base recipe; drop manual qty edits
       for this recipe so quantities stay in proportion */
    delete st2.qty[st2.key];
    saveRecipe(st2);renderRecipe()});
  box.querySelectorAll("[data-recipe-qty]").forEach(inp=>{
    inp.addEventListener("input",()=>{
      const st2=recipeState(),slug=inp.getAttribute("data-recipe-qty");
      const factor=+inp.getAttribute("data-factor")||1;
      st2.qty[st2.key]=st2.qty[st2.key]||{};
      st2.qty[st2.key][slug]=Math.max(0,(+inp.value||0)/factor);
      saveRecipe(st2);renderRecipeTotal()})});
  document.getElementById("recipeShareBtn").onclick=()=>{
    const st2=recipeState();
    shareText(recipeShareText(D(),st2.key,st2.servings,st2.qty[st2.key]),
      "রেসিপি খরচ — বাজারদর")};
  document.getElementById("recipeCopyBtn").onclick=async()=>{
    const st2=recipeState();
    toast(await copyText(recipeShareText(D(),st2.key,st2.servings,st2.qty[st2.key]))
      ?"📋 রেসিপি খরচ কপি হয়েছে":"কপি করা যায়নি")};
  document.getElementById("recipeResetBtn").onclick=()=>{
    const st2=recipeState();delete st2.qty[st2.key];
    saveRecipe(st2);renderRecipe();toast("↺ শুরুর অনুমানে ফিরে গেছে")}}
function renderRecipeTotal(){
  const el=document.getElementById("recipeTotal");if(!el)return;
  const st=recipeState(),c=recipeCalc(D(),st.key,st.servings,st.qty[st.key]);
  c.rows.forEach(r=>{const line=document.getElementById("recipeLine-"+r.slug);
    if(line)line.innerHTML=`<b>${rangeMoney(r.low,r.high)}</b>`});
  el.innerHTML=`<div class="meta">${c.recipe.icon} ${esc(c.recipe.name_bn)} • ${BN(c.servings)} জন • ${BN(c.pricedCount)}/${BN(c.ingredientCount)}টি উপকরণের দাম হিসাবে আছে • দর ${bnDate(D().data_date)}</div>
    <div class="bigprice">${rangeMoney(c.totalLow,c.totalHigh)}</div>
    <p class="sub" style="margin:2px 0">মাঝামাঝি ধরলে ≈ <b>${money(c.totalMid)}</b> • জনপ্রতি ≈ <b>${money(c.perServingMid)}</b> (${rangeMoney(c.perServingLow,c.perServingHigh)})</p>
    <p class="sub" style="margin:2px 0">আনুমানিক — বাজারে দাম ভিন্ন হতে পারে। গ্যাস/জ্বালানি খরচ এর মধ্যে নেই।</p>`}

function renderOffers(){
  const box=document.getElementById("offersBox");if(!box)return;
  const offers=extractOffers(D());
  offersRendered=true;
  if(!offers.length){
    box.innerHTML=`<div class="emptybox"><div class="big">🏷️</div>
      <h3>কোনো তালিকাভুক্ত অফার নেই</h3>
      <p>শুধু সুপারশপের তালিকায় নিয়মিত দাম ও অফার দাম দুটোই থাকলেই এখানে অফার দেখাই — ছাড় বানিয়ে দেখাই না। প্রতিদিনের আপডেটে নতুন অফার এলে এখানে আসবে।</p></div>`;
    return}
  const dates=[...new Set(offers.map(o=>o.sourceDate).filter(Boolean))].sort();
  const latest=dates[dates.length-1];
  box.innerHTML=`
   <div class="panel totalpanel">
     <div class="meta">🏷️ সংরক্ষিত সুপারশপ অফার • ${BN(offers.length)}টি • সাম্প্রতিক ${BN(offers.filter(o=>o.status==="recent").length)}টি${latest?" • সর্বশেষ যাচাই: "+bnDate(latest):""}</div>
     <p class="sub" style="margin:4px 0">দর পূর্বে সুপারশপের অনলাইন তালিকায় দেখা গেছে; বাজারের দর নয়। অফার যেকোনো সময় বদলে/শেষ হয়ে যেতে পারে — কেনার আগে দোকানে বা ওয়েবসাইটে যাচাই করুন। পুরোনো, মেয়াদোত্তীর্ণ বা অজানা অফার ইতিহাস হিসেবে দেখানো হচ্ছে; সচল অফার হিসেবে নয়।</p>
   </div>`+
   offers.map(o=>`<div class="card listcard"><div class="cardmain">
     <div class="thumb"><img src="/assets/items/${esc(o.slug)}.svg" alt="${esc(o.item.name_bn)}" loading="lazy"></div>
     <div><h3>${esc(o.item.name_bn)}</h3>
       <div class="meta">🏪 ${esc(o.shop)} • ${unitBn(o.unit)}${o.sourceDate?" • যাচাই: "+bnDate(o.sourceDate):""}</div>
       <div class="meta">নিয়মিত দাম: <s>${money(o.regular)}</s>${o.expires?" • মেয়াদ: "+bnDate(o.expires):""}</div>
       <span class="badge flat">${offerLabel(o)}</span><br><span class="badge flat">${BN(Math.round(o.discountPct))}% তালিকাভুক্ত ছাড় • সাশ্রয় ≈ ${money(o.save)}</span></div>
     <div class="price"><b>${rangeMoney(o.offerLow,o.offerHigh)}</b>
       <div class="meta">অফার দাম</div></div>
     </div></div>`).join("")+`
   <div class="listactions">
     <button class="primary" type="button" id="offersShareBtn">📤 শেয়ার করুন</button>
     <button type="button" id="offersCopyBtn">📋 কপি করুন</button>
   </div>`;
  document.getElementById("offersShareBtn").onclick=()=>
    shareText(offersShareText(D()),"তালিকাভুক্ত অফার — বাজারদর");
  document.getElementById("offersCopyBtn").onclick=async()=>
    toast(await copyText(offersShareText(D()))
      ?"📋 অফার কপি হয়েছে":"কপি করা যায়নি")}

/* share card: generate PNG, preview, Web Share with file, download fallback */
let shareCardBlob=null,shareCardUrl=null;
async function makeShareCard(){
  const card=shareCardData(D());
  if(document.fonts&&document.fonts.load){
    try{await document.fonts.load('700 76px "Hind Siliguri"')}catch(e){}}
  const canvas=document.createElement("canvas");
  drawShareCard(canvas,card);
  return new Promise(res=>canvas.toBlob(b=>res(b),"image/png"))}
async function showShareCard(){
  const box=document.getElementById("shareCardBox");if(!box)return;
  box.hidden=false;
  box.innerHTML=`<div class="panel"><h3>🖼️ আজকের বাজার দাম — শেয়ার কার্ড</h3>
    <p class="sub">কার্ড তৈরি হচ্ছে...</p></div>`;
  box.scrollIntoView({behavior:"smooth",block:"center"});
  try{
    shareCardBlob=await makeShareCard();
    if(!shareCardBlob)throw new Error("no blob");
    if(shareCardUrl)URL.revokeObjectURL(shareCardUrl);
    shareCardUrl=URL.createObjectURL(shareCardBlob);
    const card=shareCardData(D());
    box.innerHTML=`<div class="panel"><h3>🖼️ আজকের বাজার দাম — শেয়ার কার্ড</h3>
      <p class="sub">${esc(card.dateText)}-এর দর • আনুমানিক। ছবিটা শেয়ার করুন বা ডাউনলোড করে পাঠান।</p>
      <img class="sharecardimg" src="${shareCardUrl}" alt="আজকের বাজার দাম কার্ড (${esc(card.dateText)})">
      <div class="listactions">
        <button class="primary" type="button" id="shareCardShareBtn">📤 ছবি শেয়ার করুন</button>
        <button type="button" id="shareCardDownloadBtn">⬇️ ডাউনলোড (PNG)</button>
      </div></div>`;
    document.getElementById("shareCardShareBtn").onclick=shareCardFile;
    document.getElementById("shareCardDownloadBtn").onclick=downloadShareCard;
  }catch(e){
    box.innerHTML=`<div class="panel"><h3>🖼️ শেয়ার কার্ড</h3>
      <p class="sub">এই ব্রাউজারে ছবি তৈরি করা যায়নি। দরগুলো হোমে দেখুন — bazardam.zerostudio.tech</p></div>`}}
async function shareCardFile(){
  if(!shareCardBlob)return;
  const card=shareCardData(D());
  const file=new File([shareCardBlob],
    "bazardam-"+(card.date||"ajker-dam")+".png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{await navigator.share({files:[file],
      title:"আজকের বাজার দাম — বাজারদর",
      text:"আজকের বাজার দাম ("+card.dateText+") — bazardam.zerostudio.tech"});
      return}catch(e){if(e&&e.name==="AbortError")return}}
  downloadShareCard();
  toast("⬇️ ছবি ডাউনলোড হয়েছে — যেখানে খুশি পাঠান")}
function downloadShareCard(){
  if(!shareCardUrl)return;
  const card=shareCardData(D());
  const a=document.createElement("a");
  a.href=shareCardUrl;
  a.download="bazardam-"+(card.date||"ajker-dam")+".png";
  document.body.appendChild(a);a.click();a.remove()}

function onShow(v){
  if(v==="area")loadArea(false);
  else if(v==="compare")renderCompare();
  else if(v==="budget"&&!budgetRendered)renderBudget();
  else if(v==="budget")renderBudgetTotal();
  else if(v==="recipe"&&!recipeRendered)renderRecipe();
  else if(v==="recipe")renderRecipeTotal();
  else if(v==="offers")renderOffers()}
function init(){
  const saved=(()=>{try{return localStorage.getItem("bd_area")}catch(e){return null}})();
  const sel=document.getElementById("areaSelect");
  if(sel){sel.innerHTML=areaOptionsHtml(saved&&AREAS.some(a=>a.key===saved)?saved:"mirpur");
    sel.onchange=()=>renderArea()}
  const refresh=document.getElementById("areaRefresh");
  if(refresh)refresh.onclick=()=>loadArea(true);
  /* report form area select uses the same area list */
  const rArea=document.getElementById("rArea");
  if(rArea&&rArea.tagName==="SELECT"){
    rArea.innerHTML=areaOptionsHtml(sel?sel.value:"mirpur");
    const sync=()=>{const a=areaByKey(rArea.value);
      const dEl=document.getElementById("rDivisionName");
      if(dEl)dEl.textContent=a.division+" বিভাগ";
      const det=document.getElementById("rAreaDetail");
      if(det)det.required=(a.key==="other")};
    rArea.onchange=sync;sync()}
  document.addEventListener("click",e=>{
    const go=e.target.closest("[data-goto]");
    if(go&&window.show){show(go.getAttribute("data-goto"));return}
    const ra=e.target.closest("[data-report-area]");
    if(ra){const key=ra.getAttribute("data-report-area");
      if(rArea)rArea.value=key;
      if(rArea&&rArea.onchange)rArea.onchange();
      if(window.show)show("report")}});
  document.addEventListener("click",e=>{
    if(e.target.closest("[data-sharecard]"))showShareCard()});
  document.addEventListener("bd-list-change",()=>{
    const v=document.getElementById("view-compare");
    if(v&&v.classList.contains("on"))renderCompare()});
  renderCompare();renderBudget()}
window.BDTools={AREAS,areaByKey,areaOptionsHtml,reportsForArea,groupAreaReports,
  shopFactor,compareList,compareShareText,STAPLES,defaultQty,budgetCalc,
  budgetShareText,onShow,renderArea,loadArea,renderCompare,renderBudget,
  statusBadge,esc,RECIPES,recipeByKey,recipeCalc,recipeShareText,qtyHuman,
  extractOffers,offersShareText,renderRecipe,renderOffers,shareCardData,
  shareCardLayout,drawShareCard,showShareCard,bnLongDate};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();
