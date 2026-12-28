/* Shared local appearance: loaded on every existing static route. No financial data
   or account preferences are written by theme changes. */
(function(){
 "use strict";
 const KEY="bd_theme", themes={
  village:{label:"01 · Village Haat",art:"/assets/art/hero-village-haat.webp",color:"#f7eedc"},
  intelligence:{label:"04 · Fresh Market Intelligence",art:"/assets/art/hero-market-intelligence.webp",color:"#174634"}
 };
 function current(){try{const v=localStorage.getItem(KEY);return Object.hasOwn(themes,v)?v:"village"}catch(_){return "village"}}
 function apply(v,save=false){v=Object.hasOwn(themes,v)?v:"village";const t=themes[v];document.documentElement.dataset.theme=v;
  const hero=document.querySelector(".theme-hero .heroimg-art");if(hero&&hero.getAttribute("src")!==t.art)hero.src=t.art;
  const meta=document.querySelector('meta[name="theme-color"]');if(meta)meta.content=t.color;
  const sel=document.getElementById("themeSelect");if(sel)sel.value=v;
  if(save)try{localStorage.setItem(KEY,v)}catch(_){}
 }
 apply(current());
 function mount(){const head=document.querySelector("header.top");if(!head||document.getElementById("themeSelect"))return;
  const row=document.createElement("div");row.className="themebar noprint";
  const label=document.createElement("label");label.htmlFor="themeSelect";label.textContent="থিম";
  const select=document.createElement("select");select.id="themeSelect";select.setAttribute("aria-label","থিম নির্বাচন");
  Object.entries(themes).forEach(([key,t])=>select.add(new Option(t.label,key)));
  row.append(label,select);head.after(row);select.addEventListener("change",()=>apply(select.value,true));apply(current());
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",mount,{once:true});else mount();
 addEventListener("storage",e=>{if(e.key===KEY||e.key===null)apply(current())});
})();
/* BazarDam watchlist + price alerts.
   Watchlist lives in localStorage only (bd_watchlist) — there is no account
   system yet, so it does not sync between devices.
   Alerts compare the current main (Dhaka) price against the previous
   snapshot in data/history.json. No push server: alerts are checked when
   the site is opened / price data changes. */
(function(){
"use strict";
const KEY="bd_watchlist";
const BN=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
function list(){try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");return Array.isArray(v)?v.filter(s=>typeof s==="string"):[]}catch(e){return[]}}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
function has(slug){return list().includes(slug)}
function toggle(slug){let v=list();const on=!v.includes(slug);
  v=on?v.concat(slug):v.filter(s=>s!==slug);save(v);paint();return on}
function rangeTxt(lo,hi){return lo===hi?`৳${BN(lo)}`:`৳${BN(lo)} - ${BN(hi)}`}
/* Previous snapshot = latest history entry dated before the current data_date
   (falls back to the second-to-last entry). Returns {date, items} or null. */
function prevSnapshot(history,dataDate){
  if(!Array.isArray(history)||!history.length)return null;
  const sorted=history.slice().sort((a,b)=>String(a.date).localeCompare(String(b.date)));
  const before=sorted.filter(h=>!dataDate||String(h.date)<String(dataDate));
  return before.length?before[before.length-1]:(sorted.length>1?sorted[sorted.length-2]:null)}
/* Alert for one item vs previous snapshot range [lo,hi]; null if unchanged/unknown. */
function alertFor(item,prev){
  if(!item||!prev||!prev.items||!(item.slug in prev.items))return null;
  const p=prev.items[item.slug];if(!Array.isArray(p)||p.length<2)return null;
  const curMid=(item.price_low+item.price_high)/2,prevMid=(p[0]+p[1])/2;
  if(!prevMid||curMid===prevMid)return null;
  const pct=Math.round((curMid-prevMid)/prevMid*1000)/10;
  if(pct===0)return null;
  return {slug:item.slug,name_bn:item.name_bn,unit:item.unit,
    oldLow:p[0],oldHigh:p[1],newLow:item.price_low,newHigh:item.price_high,
    pct,dir:pct<0?"down":"up",prevDate:prev.date}}
function computeAlerts(items,history,dataDate,watchlist){
  const prev=prevSnapshot(history,dataDate);if(!prev)return{prev:null,alerts:[]};
  const watched=new Set(watchlist||list());
  const alerts=(items||[]).filter(i=>watched.has(i.slug))
    .map(i=>alertFor(i,prev)).filter(Boolean)
    .sort((a,b)=>(a.dir===b.dir?Math.abs(b.pct)-Math.abs(a.pct):a.dir==="down"?-1:1));
  return{prev,alerts}}
function alertText(a){
  const arrow=a.dir==="down"?"▼":"▲";
  return `${a.dir==="down"?"তালিকাভুক্ত মাঝদর কমেছে":"তালিকাভুক্ত মাঝদর বেড়েছে"}: ${a.name_bn} ${rangeTxt(a.oldLow,a.oldHigh)} → ${rangeTxt(a.newLow,a.newHigh)} (${arrow} ${BN(Math.abs(a.pct))}%)`}
/* Paint every [data-watch] toggle on the page to match stored state. */
function paint(){
  document.querySelectorAll("[data-watch]").forEach(btn=>{
    const on=has(btn.getAttribute("data-watch"));
    btn.classList.toggle("on",on);
    btn.setAttribute("aria-pressed",on?"true":"false");
    const star=btn.querySelector(".wstar");if(star)star.textContent=on?"★":"☆";
    const label=btn.querySelector(".wlabel");
    if(label)label.textContent=on?"ওয়াচলিস্টে আছে":"ওয়াচলিস্টে রাখুন";
    btn.title=on?"ওয়াচলিস্ট থেকে সরান":"দাম বদলালে জানতে ওয়াচলিস্টে রাখুন"});
  paintItemAlert()}
/* Item page: show this item's alert banner only while it is watched. */
function paintItemAlert(){
  const el=document.getElementById("itemAlert");if(!el)return;
  const d=el.dataset;
  if(!has(d.slug)||d.prevLow===undefined||d.prevLow===""){el.hidden=true;return}
  const a=alertFor({slug:d.slug,name_bn:d.name,unit:d.unit,
    price_low:+d.newLow,price_high:+d.newHigh},
    {date:d.prevDate,items:{[d.slug]:[+d.prevLow,+d.prevHigh]}});
  if(!a){el.hidden=true;return}
  el.hidden=false;
  el.className="alertbanner "+a.dir;
  el.innerHTML=`<b>${a.dir==="down"?"তালিকাভুক্ত মাঝদর কমেছে":"তালিকাভুক্ত মাঝদর বেড়েছে"}</b><br>`+
    `${a.name_bn}: ${rangeTxt(a.oldLow,a.oldHigh)} → <b>${rangeTxt(a.newLow,a.newHigh)}</b> `+
    `(${a.dir==="down"?"▼":"▲"} ${BN(Math.abs(a.pct))}%)<br>`+
    `<small>ঢাকার দর • আগের দর ${BN(a.prevDate)} • গ্রেড/উৎস সমমান নিশ্চিত নয়</small>`}
document.addEventListener("click",e=>{
  const btn=e.target.closest("[data-watch]");if(!btn)return;
  e.preventDefault();e.stopPropagation();
  const on=toggle(btn.getAttribute("data-watch"));
  document.dispatchEvent(new CustomEvent("bd-watch-change",
    {detail:{slug:btn.getAttribute("data-watch"),on,list:list()}}))});
window.BDWatch={list,has,toggle,paint,prevSnapshot,alertFor,computeAlerts,alertText,rangeTxt,BN};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",paint);
else paint();
})();

/* Existing generated item pages: avoid implying same grade/pack availability. */
(function(){let box=document.querySelector(".shopcompare");if(!box)return;
 box.querySelectorAll(".cheapbadge").forEach(n=>n.remove());box.querySelectorAll(".cheapest").forEach(n=>n.classList.remove("cheapest"));
 const p=document.createElement("p");p.className="note";p.textContent="তালিকাভুক্ত দর মাত্র; সমমানের গ্রেড, আকার, প্যাক ও তারিখ মিলিয়ে কিনুন। নিশ্চিত সবচেয়ে সস্তা দাবি নয়।";box.insertBefore(p,box.firstElementChild?.nextSibling||null);
})();
