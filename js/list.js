/* BazarDam bazar (shopping) list.
   List lives in localStorage only (bd_bazar_list: [{slug, qty}]) — no account
   system yet, so it does not sync between devices. Share/copy is how a list
   moves to another phone.
   Card / item-page controls are <div data-listctl="slug" data-unit="kg"
   data-variant="card|big"> placeholders painted from stored state, the same
   pattern as watch.js [data-watch] toggles. Prices/totals are computed from
   window.BD_DATA (home) — see compute() — using the selected division price
   where available, else the Dhaka price, always labelled. */
(function(){
"use strict";
const KEY="bd_bazar_list";
const BN=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
/* Unit-aware quantity rules (user rule 28 Dec): kg/litre step by 0.25
   (250 গ্রাম/মিলি থেকে, ১-এর নিচে গ্রাম/মিলি label); kg packet, hali,
   piece and bottle are whole units. */
function unitInfo(unit){
  const u=String(unit||"");
  if(u==="kg")return{step:0.25,min:0.25,def:1,label:"কেজি",per:"প্রতি কেজি",sub:"গ্রাম"};
  if(u==="litre")return{step:0.25,min:0.25,def:1,label:"লিটার",per:"প্রতি লিটার",sub:"মিলি"};
  if(u.startsWith("kg"))return{step:1,min:1,def:1,label:"প্যাকেট",per:"প্রতি প্যাকেট"};
  if(u.startsWith("hali"))return{step:1,min:1,def:1,label:"হালি",per:"প্রতি হালি (৪টি)"};
  if(u==="piece")return{step:1,min:1,def:1,label:"পিস",per:"প্রতি পিস"};
  const m=u.match(/^(\d+)-litre bottle$/);
  if(m)return{step:1,min:1,def:1,label:"বোতল",per:`${BN(m[1])} লিটারের বোতল`};
  return{step:1,min:1,def:1,label:u,per:"প্রতি "+u}}
function qtyText(qty,unit){
  const ui=unitInfo(unit);
  if(ui.sub&&qty<1)return BN(Math.round(qty*1000))+" "+ui.sub;
  const n=Number.isInteger(qty)?String(qty):String(qty).replace(".",",");
  return BN(n).replace(",",".")+" "+ui.label}
function money(n){return "৳"+BN(Math.round(n))}
function rangeMoney(lo,hi){return Math.round(lo)===Math.round(hi)?money(lo):money(lo)+" - "+BN(Math.round(hi))}
function items(){try{const v=JSON.parse(localStorage.getItem(KEY)||"[]");
  return Array.isArray(v)?v.filter(x=>x&&typeof x.slug==="string"&&+x.qty>0)
    .map(x=>({slug:x.slug,qty:+x.qty})):[]}catch(e){return[]}}
function save(v){try{localStorage.setItem(KEY,JSON.stringify(v))}catch(e){}}
function qtyOf(slug){const f=items().find(x=>x.slug===slug);return f?f.qty:0}
function count(){return items().length}
function changed(slug){paint();
  document.dispatchEvent(new CustomEvent("bd-list-change",
    {detail:{slug:slug||null,items:items()}}))}
function setQty(slug,qty,unit){
  const ui=unitInfo(unit);
  qty=Math.round(qty/ui.step)*ui.step; /* keep on the step grid */
  let v=items().filter(x=>x.slug!==slug);
  if(qty>=ui.min)v=v.concat({slug,qty:Math.min(qty,999)});
  save(v);changed(slug);return qtyOf(slug)}
function add(slug,unit,qty){
  const ui=unitInfo(unit),cur=qtyOf(slug);
  return setQty(slug,cur+(qty||ui.def),unit)}
function remove(slug){save(items().filter(x=>x.slug!==slug));changed(slug)}
function clear(){save([]);changed(null)}
/* Price rows + totals for the stored list.
   data = window.BD_DATA, divisionKey = selected division ("dhaka" default).
   Each row: {slug,item,qty,unit,low,high,lineLow,lineHigh,lineMid,
   priceFrom:"division"|"dhaka",fallback:bool}
   fallback=true means a non-Dhaka division was selected but has no price for
   this item, so the Dhaka price is used and must be labelled as such. */
function compute(data,divisionKey){
  const bySlug={};(data.items||[]).forEach(i=>bySlug[i.slug]=i);
  const div=(data.divisions||[]).find(d=>d.key===divisionKey)||null;
  const rows=items().map(({slug,qty})=>{
    const item=bySlug[slug];if(!item)return null;
    const dp=(div&&divisionKey!=="dhaka"&&div.items)?div.items[slug]:null;
    const low=dp?dp.price_low:item.price_low,high=dp?dp.price_high:item.price_high;
    return{slug,item,qty,unit:(dp&&dp.unit)||item.unit,low,high,
      lineLow:low*qty,lineHigh:high*qty,lineMid:(low+high)/2*qty,
      priceFrom:dp?"division":"dhaka",
      fallback:!!(div&&divisionKey!=="dhaka"&&!dp)}}).filter(Boolean);
  const totalLow=rows.reduce((s,r)=>s+r.lineLow,0);
  const totalHigh=rows.reduce((s,r)=>s+r.lineHigh,0);
  return{rows,totalLow,totalHigh,totalMid:(totalLow+totalHigh)/2,
    division:div,divisionKey:divisionKey||"dhaka"}}
function shareText(data,divisionKey){
  const c=compute(data,divisionKey);
  const divName=c.division?c.division.name_bn:"ঢাকা";
  const lines=[`🧾 আমার বাজার লিস্ট (বাজারদর)`,
    `📍 বিভাগ: ${divName} • দরের তারিখ: ${BN(data.data_date||"")}`,""];
  c.rows.forEach(r=>{
    lines.push(`• ${r.item.name_bn} — ${qtyText(r.qty,r.unit)} — ${rangeMoney(r.lineLow,r.lineHigh)}`+
      (r.fallback?" (ঢাকার দরে হিসাব)":""))});
  lines.push("",`মোট আনুমানিক খরচ: ${rangeMoney(c.totalLow,c.totalHigh)}`+
    (Math.round(c.totalLow)!==Math.round(c.totalHigh)?` (মাঝামাঝি ধরলে ≈ ${money(c.totalMid)})`:""),
    "দাম আনুমানিক — বাজারে ভিন্ন হতে পারে।",
    "bazardam.zerostudio.tech");
  return lines.join("\n")}
/* ---- toast ---- */
let toastTimer=null;
function toast(msg){
  let el=document.getElementById("bdToast");
  if(!el){el=document.createElement("div");el.id="bdToast";el.className="bdtoast";
    el.setAttribute("role","status");document.body.appendChild(el)}
  el.textContent=msg;el.classList.add("on");
  clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("on"),2600)}
/* ---- paint card / item-page controls + nav badge ---- */
function controlHtml(slug,unit,variant){
  const ui=unitInfo(unit),qty=qtyOf(slug);
  if(!qty)return variant==="big"
    ?`<button type="button" class="listadd big" data-list-add="${slug}" data-unit="${unit}">🧾 বাজার লিস্টে যোগ করুন</button>`
    :`<button type="button" class="listadd" data-list-add="${slug}" data-unit="${unit}">＋ লিস্টে যোগ করুন</button>`;
  const minusLabel=qty-ui.step<ui.min?"লিস্ট থেকে সরান":"পরিমাণ কমান";
  return`<span class="stepper${variant==="big"?" big":""}" role="group" aria-label="বাজার লিস্টে পরিমাণ">
    <button type="button" data-list-dec="${slug}" data-unit="${unit}" aria-label="${minusLabel}">−</button>
    <span class="stepqty">✓ ${qtyText(qty,unit)}</span>
    <button type="button" data-list-inc="${slug}" data-unit="${unit}" aria-label="পরিমাণ বাড়ান">＋</button></span>`+
    (variant==="big"?`<span class="sub" style="margin:0">বাজার লিস্টে আছে — পরিমাণ বদলাতে − / ＋ চাপুন</span>`:"")}
function paint(){
  document.querySelectorAll("[data-listctl]").forEach(el=>{
    el.innerHTML=controlHtml(el.getAttribute("data-listctl"),
      el.getAttribute("data-unit")||"",el.getAttribute("data-variant")||"card")});
  const n=count();
  document.querySelectorAll(".listbadge").forEach(el=>{
    el.hidden=!n;el.textContent=BN(n)})}
document.addEventListener("click",e=>{
  const addBtn=e.target.closest("[data-list-add]");
  const incBtn=e.target.closest("[data-list-inc]");
  const decBtn=e.target.closest("[data-list-dec]");
  const btn=addBtn||incBtn||decBtn;
  if(!btn){/* taps on the stepper frame/qty inside a card link must not navigate */
    if(e.target.closest("[data-listctl]")){e.preventDefault();e.stopPropagation()}
    return}
  e.preventDefault();e.stopPropagation();
  const slug=btn.getAttribute("data-list-add")||btn.getAttribute("data-list-inc")||
    btn.getAttribute("data-list-dec");
  const unit=btn.getAttribute("data-unit")||"",ui=unitInfo(unit);
  if(addBtn){add(slug,unit);toast(`🧾 বাজার লিস্টে যোগ হয়েছে (${qtyText(qtyOf(slug),unit)})`)}
  else if(incBtn)setQty(slug,qtyOf(slug)+ui.step,unit);
  else{const next=qtyOf(slug)-ui.step;
    if(next<ui.min){remove(slug);toast("বাজার লিস্ট থেকে সরানো হয়েছে")}
    else setQty(slug,next,unit)}});
window.BDList={items,qtyOf,count,add,setQty,remove,clear,paint,toast,
  unitInfo,qtyText,money,rangeMoney,compute,shareText,BN};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",paint);
else paint();
})();
