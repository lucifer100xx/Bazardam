const D=window.BD_DATA,items=D.items;
window.BD_PAINT={"fine-rice-miniket":"rice","onion-local":"onion","potato":"potato","farm-eggs":"eggs","broiler-chicken":"chicken","soybean-oil-loose":"oil"};
const CATS=[["all","সব","▦"],["chal-dal","চাল-ডাল","🍚"],["tel-chini","তেল-চিনি","🫙"],["sobji","সবজি","🥬"],["mach-mangsho","মাছ-মাংস","🐟"],["dim-dudh","ডিম-দুধ","🥚"],["mosla","মসলা","🌶️"],["fol","ফল","🍋"],["packaged","প্যাকেটজাত","🍪"],["household","ঘরোয়া","🧴"],["onnanno","অন্যান্য","🧂"]];
const partsToday=Object.fromEntries(new Intl.DateTimeFormat("en-CA",{timeZone:"Asia/Dhaka",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date()).map(p=>[p.type,p.value]));
const dataToday=partsToday.year+"-"+partsToday.month+"-"+partsToday.day;
const isCurrentData=D.data_date===dataToday;
const ICON={"chal-dal":"🍚","tel-chini":"🫙","sobji":"🥬","mach-mangsho":"🐟","dim-dudh":"🥚","mosla":"🌶️","fol":"🍋","packaged":"🍪","household":"🧴","onnanno":"🧂"};
const BN=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
const unitBn=u=>({"kg":"প্রতি কেজি","kg (packet)":"প্রতি কেজি (প্যাকেট)","litre":"প্রতি লিটার","hali (4 pieces)":"প্রতি হালি","piece":"প্রতি পিস"}[u]||"প্রতি "+u);
let cat="all",q="",shown=48;
const DIVS=D.divisions||[];
let division=localStorage.getItem("bd_division")||"dhaka";
if(!DIVS.some(d=>d.key===division))division="dhaka";
const curDiv=()=>DIVS.find(d=>d.key===division)||DIVS[0];
const bnDate=s=>s?BN(s.split("-").reverse().join("/")):"";
function divPrice(i){if(division==="dhaka")return null;const d=curDiv();return d&&d.items?d.items[i.slug]||null:null}
function setDivision(d){division=d;localStorage.setItem("bd_division",division);
 renderDivChips();renderList();renderDivInfo();renderBazarList();if(window.renderEssentials)window.renderEssentials()}
function renderDivChips(){const el=document.getElementById("divChips");if(!el)return;
 el.innerHTML=DIVS.map(d=>`<button class="divchip ${division===d.key?"active":""}" data-div="${d.key}">${d.name_bn}</button>`).join("");
 el.querySelectorAll(".divchip").forEach(b=>b.onclick=()=>setDivision(b.dataset.div));
 const loc=document.getElementById("locBtn");if(loc){const sp=loc.querySelector("span");if(sp)sp.textContent=curDiv().name_bn}}
function renderDivInfo(){const d=curDiv(),note=document.getElementById("divNote"),sub=document.getElementById("listSub");
 if(division==="dhaka"){note.textContent="";sub.textContent="ঢাকা মহানগর বাজার • সর্বশেষ আপডেট • আনুমানিক — বাজারে ভিন্ন হতে পারে";
  document.getElementById("sourceLine").textContent=`সূত্র: TCB, DAM ও সুপারশপ (Chaldal/Agora/Shwapno/Meena/Unimart/Daily Shopping) • ডেটা তারিখ: ${D.data_date} • আনুমানিক — বাজারে ভিন্ন হতে পারে`;return}
 const n=Object.keys(d.items||{}).length;
 note.innerHTML=n?`📍 <b>${d.name_bn} বিভাগ</b> • ${BN(n)}টি পণ্যের বিভাগীয় দর • সূত্র: <a href="${d.source_url}" rel="noopener">${d.source}</a> • তারিখ: ${bnDate(d.data_date)}${d.note?` • ${d.note}`:""}<br>যে পণ্যের বিভাগীয় দর পাওয়া যায়নি, সেখানে ঢাকার দাম আলাদা করে চিহ্নিত করে দেখানো হচ্ছে।`
  :`📍 <b>${d.name_bn} বিভাগ</b> • এই বিভাগের সর্বশেষ বিভাগীয় দর এখনো পাওয়া যায়নি — নিচে ঢাকার দাম দেখানো হচ্ছে, প্রতিটি কার্ডে চিহ্নিত।`;
 sub.textContent=`${d.name_bn} বিভাগের বাজার • আনুমানিক — বাজারে ভিন্ন হতে পারে`;
 document.getElementById("sourceLine").textContent=`সূত্র: ${d.source} • ডেটা তারিখ: ${d.data_date||"পাওয়া যায়নি"} • আনুমানিক — বাজারে ভিন্ন হতে পারে`}
function badge(i){const c=i.change_percent;if(c==null)return"";
 if(c>0)return`<span class="badge up">▲ +${BN(c)}%</span>`;
 if(c<0)return`<span class="badge down">▼ ${BN(c)}%</span>`;
 return`<span class="badge flat">— অপরিবর্তিত</span>`}
function priceTxt(i){return i.price_low===i.price_high?`৳${BN(i.price_low)}`:`৳${BN(i.price_low)} - ${BN(i.price_high)}`}
function rangeTxt(p){return p.price_low===p.price_high?`৳${BN(p.price_low)}`:`৳${BN(p.price_low)} - ${BN(p.price_high)}`}
const CAT_REP={"chal-dal":"fine-rice-miniket","tel-chini":"soybean-oil-loose","sobji":"tomato",
 "mach-mangsho":"rohu-rui-fish","dim-dudh":"farm-eggs","mosla":"green-chilli","fol":"malta-orange",
 "packaged":"maggi-noodles-8pack","household":"lux-soap-150g","onnanno":"honey"};
function categoryArt(k) {
 if(k==="all")return "/assets/art/tool-basket.svg";
 const representative=items.find(i=>i.slug===CAT_REP[k])||items.find(i=>i.category===k);
 return representative?"/assets/items/"+representative.slug+".svg":"/assets/art/tool-basket.svg";
}
function renderChips(){document.getElementById("chips").innerHTML=CATS.map(([k,n,ic])=>{
 const c=k==="all"?items.length:items.filter(i=>i.category===k).length;
 return `<button type="button" role="tab" aria-selected="${cat===k}" class="chip ${cat===k?"active":""}" data-cat="${k}"><span class="chipic"><img src="${categoryArt(k)}" width="32" height="32" alt=""></span><span class="chipname">${n}</span><small>${BN(c)}টি</small></button>`}).join("");
 document.querySelectorAll(".chip").forEach(b=>b.onclick=()=>{
  cat=b.dataset.cat;shown=48;renderChips();renderList();
  if(cat!=="all")scrollToSearch()});
 const act=document.querySelector(".chip.active"),row=document.getElementById("chips");
 if(act&&row)row.scrollLeft=act.offsetLeft-row.clientWidth/2+act.clientWidth/2}
function scrollToSearch(){const el=document.querySelector(".titlerow");
 if(el)window.scrollTo({top:el.getBoundingClientRect().top+window.scrollY-8,behavior:"smooth"})}
function clearFilters(scroll){cat="all";q="";shown=48;
 const inp=document.getElementById("q");if(inp)inp.value="";
 renderChips();renderList();if(scroll)scrollToSearch()}
function watchBtn(i){return `<button type="button" class="watchbtn" data-watch="${i.slug}" aria-label="${i.name_bn} ওয়াচলিস্টে রাখুন/সরান" aria-pressed="false"><span class="wstar">☆</span></button>`}
function shopList(i){
 const list=(i.shops&&i.shops.length)?i.shops:(i.supershop?[i.supershop]:[]);
 return list.slice().sort((a,b)=>(a.price_low+a.price_high)-(b.price_low+b.price_high))}
function shopLine(i){
 const list=shopList(i);
 const su={"kg":"/কেজি","litre":"/লিটার","hali (4 pieces)":"/হালি","piece":"/পিস"}[(list[0]&&list[0].unit)||i.unit]||"";
 const ALL=["Shwapno","Agora","Meena Bazar","Daily Shopping","Unimart"];
 const by={};list.forEach(s=>{if(!by[s.shop])by[s.shop]=s});
 const parts=ALL.map(name=>by[name]?`${list.length>1&&list[0].shop===name?"✅ ":""}${name} <b>${rangeTxt(by[name])}</b>`:`<span class="shopna">${name} —</span>`).join(" • ");
 return`<div class="meta shop">🏪 ${parts}${su}</div>`}
function hl(s){return q&&window.BDSearch?BDSearch.highlight(s,q):s}
function cardHtml(i){
 const dp=divPrice(i),d=curDiv();
 let main,cls="card listcard";
 if(dp)main=`
 <div class="thumb"><img src="/assets/items/${i.slug}.svg" alt="${i.name_bn}" loading="lazy"></div>
 <div><h3>${hl(i.name_bn)}</h3><div class="meta">${unitBn(dp.unit||i.unit)} • ${hl(i.name_en)}</div>
 <div class="meta">📍 ${d.name_bn} বাজার • সূত্র: DAM • ${bnDate(d.data_date)}</div>${shopLine(i)}</div>
 <div class="price"><b>${rangeTxt(dp)}</b></div>${watchBtn(i)}`;
 else if(division!=="dhaka"){cls="card listcard fallback";main=`
 <div class="thumb"><img src="/assets/items/${i.slug}.svg" alt="${i.name_bn}" loading="lazy"></div>
 <div><h3>${hl(i.name_bn)}</h3><div class="meta">${unitBn(i.unit)} • ${hl(i.name_en)}</div>
 <div class="meta warn">⚠️ ${d.name_bn} বিভাগের বাজার দাম পাওয়া যায়নি — ${i.price_kind==="supershop"?"ঢাকার সুপারশপ দর":"ঢাকার দাম"} দেখানো হচ্ছে</div>${shopLine(i)}</div>
 <div class="price"><b>${priceTxt(i)}</b><br><span class="badge flat">${i.price_kind==="supershop"?"ঢাকার সুপারশপ দর":"ঢাকার দর"}</span></div>${watchBtn(i)}`}
 else if(i.price_kind==="supershop")main=`
 <div class="thumb"><img src="/assets/items/${i.slug}.svg" alt="${i.name_bn}" loading="lazy"></div>
 <div><h3>${hl(i.name_bn)}</h3><div class="meta">${unitBn(i.unit)} • ${hl(i.name_en)}</div>
 <div class="meta shop">🏪 সুপারশপ দর • বাজার দর নেই</div>${shopLine(i)}</div>
 <div class="price"><b>${priceTxt(i)}</b><br><span class="badge flat">সুপারশপ দর</span></div>${watchBtn(i)}`;
 else main=`
 <div class="thumb"><img src="/assets/items/${i.slug}.svg" alt="${i.name_bn}" loading="lazy"></div>
 <div><h3>${hl(i.name_bn)}</h3><div class="meta">${unitBn(i.unit)} • ${hl(i.name_en)}</div>
 <div class="meta">📍 ঢাকা বাজার • সূত্র: ${i.source.includes("DAM")?"DAM":"TCB"}</div>${shopLine(i)}</div>
 <div class="price"><b>${priceTxt(i)}</b><br>${badge(i)}</div>${watchBtn(i)}`;
 return `<a class="${cls}" href="/item/${i.slug}/"><div class="cardmain">${main}</div>
 <div class="cardfoot"><span data-listctl="${i.slug}" data-unit="${i.unit}" data-variant="card"></span></div></a>`}
function renderList(){const base=cat==="all"?items:items.filter(i=>i.category===cat);
 const list=q&&window.BDSearch?BDSearch.search(base,q)
  :base.filter(i=>!q||(i.name_bn+" "+i.name_en+" "+i.slug).toLowerCase().includes(q));
 const filtering=!!q||cat!=="all";
 const home=document.getElementById("view-home");
 if(home)home.classList.toggle("filtering",filtering);
 const clearBtn=document.getElementById("clearSearch");
 if(clearBtn)clearBtn.hidden=!q;
 const page=list.slice(0,shown);
 const html=list.length?page.map(cardHtml).join("")+
 (list.length>shown?`<button type="button" class="primary morebtn" id="moreBtn">আরো দেখুন (${BN(list.length-shown)}টি বাকি)</button>`:"")
 :`<div class="emptysearch"><div class="big">🔍</div><h3>কোনো পণ্য পাওয়া যায়নি</h3>
   <p>বাংলা, English বা Banglish-এ খুঁজুন। জনপ্রিয় খোঁজ:</p>
   <div class="suggestrow">${["পেঁয়াজ","chal","dim","alu","tel","murgi"].map(w=>
    `<button type="button" class="suggestchip" data-suggest="${w}">${w}</button>`).join("")}</div></div>`;
 /* filtered results go directly under the search bar, not far down the page */
 const resBox=document.getElementById("searchResults");
 if(resBox){
  resBox.hidden=!filtering;
  if(filtering){
   const catName=(CATS.find(c=>c[0]===cat)||[])[1];
   document.getElementById("resultTitle").textContent=
    q?`“${document.getElementById("q").value.trim()}” — ${BN(list.length)}টি পণ্য`
     :`${catName} — ${BN(list.length)}টি পণ্য`;
   document.getElementById("resultSub").textContent=
    `${curDiv().name_bn} বিভাগের দর • সবচেয়ে মিল থাকা পণ্য সবার আগে • আনুমানিক — বাজারে ভিন্ন হতে পারে`;
   document.getElementById("searchList").innerHTML=html;
  }else document.getElementById("searchList").innerHTML="";
 }
 document.getElementById("list").innerHTML=filtering?"":html;
 const mb=document.getElementById("moreBtn");if(mb)mb.onclick=()=>{shown+=48;renderList()};
 document.querySelectorAll("[data-suggest]").forEach(b=>b.onclick=()=>{
  const inp=document.getElementById("q");inp.value=b.dataset.suggest;
  inp.dispatchEvent(new Event("input",{bubbles:true}));inp.focus()});
 if(window.BDWatch)BDWatch.paint();if(window.BDList)BDList.paint()}
/* ---- watchlist + price alerts (ঢাকার মূল দর vs আগের স্ন্যাপশট) ---- */
function currentAlerts(){return window.BDWatch?BDWatch.computeAlerts(items,D.history||[],D.data_date):{prev:null,alerts:[]}}
function renderAlerts(){
 const {prev,alerts}=currentAlerts(),watched=window.BDWatch?BDWatch.list():[];
 const n=alerts.length;
 [["bellBadge"],["navBadge"]].forEach(([id])=>{const el=document.getElementById(id);
  if(el){el.hidden=!n;el.textContent=BN(n)}});
 const home=document.getElementById("homeAlerts");
 if(home)home.innerHTML=n?`<button type="button" class="alertstrip" id="homeAlertBtn"><span>${alerts.some(a=>a.dir==="down")?"🎉":"⚠️"}</span><span>ওয়াচলিস্টের ${BN(n)}টি পণ্যের দাম বদলেছে${alerts.some(a=>a.dir==="down")?" — সুখবরও আছে!":""}</span><span class="go">দেখুন ›</span></button>`:"";
 const hb=document.getElementById("homeAlertBtn");if(hb)hb.onclick=()=>show("watch");
 const al=document.getElementById("alertList");
 if(al){
  if(!watched.length)al.innerHTML="";
  else if(!prev)al.innerHTML=`<div class="note">আগের দরের ইতিহাস এখনো তৈরি হয়নি — প্রতিদিনের আপডেট জমলে দাম বদলের অ্যালার্ট দেখাবে।</div>`;
  else if(!n)al.innerHTML=`<div class="note">✅ ওয়াচলিস্টের পণ্যগুলোর দাম আগের দর (${bnDate(prev.date)}) থেকে বদলায়নি। দাম বদলালে এখানে অ্যালার্ট আসবে।</div>`;
  else al.innerHTML=`<div class="sec"><h2>🔔 দামের অ্যালার্ট</h2></div>
   <p class="sub">ঢাকার দর • আগের দর ${bnDate(prev.date)} → আজ ${bnDate(D.data_date)} • আনুমানিক</p>`+
   alerts.map(a=>`<a class="alertcard ${a.dir}" href="/item/${a.slug}/">
    <div class="aicon">${a.dir==="down"?"🎉":"⚠️"}</div>
    <div><h3>${a.dir==="down"?"সুখবর, দাম কমেছে":"সতর্ক, দাম বেড়েছে"} — ${a.name_bn}</h3>
    <div class="ameta">${BDWatch.rangeTxt(a.oldLow,a.oldHigh)} → <b>${BDWatch.rangeTxt(a.newLow,a.newHigh)}</b> • ${unitBn(a.unit)}</div></div>
    <div class="apct">${a.dir==="down"?"▼":"▲"} ${BN(Math.abs(a.pct))}%</div></a>`).join("")}
 const wl=document.getElementById("watchList");
 if(wl){const mine=watched.map(slug=>items.find(i=>i.slug===slug)).filter(Boolean);
  wl.innerHTML=mine.length?mine.map(cardHtml).join("")
   :`<div class="emptywatch"><div class="big">⭐</div><h3>ওয়াচলিস্ট খালি</h3>
     <p>যে পণ্যের দামে নজর রাখতে চান, তার কার্ডে ☆ তারা চাপুন।<br>দাম কমলে বা বাড়লে এখানে অ্যালার্ট দেখাবে।</p>
     <button class="primary" type="button" onclick="show('home')">পণ্য দেখুন</button></div>`}
 const pw=document.getElementById("profileWatchLine");
 if(pw)pw.innerHTML=`⭐ ওয়াচলিস্টে <b>${BN(watched.length)}টি</b> পণ্য${n?` • 🔔 <b>${BN(n)}টি</b> দামের অ্যালার্ট`:""} — <a href="#watch" onclick="show('watch');return false" style="color:#087443;font-weight:700">দেখুন ›</a>`;
 if(window.BDWatch)BDWatch.paint();if(window.BDList)BDList.paint();
 return alerts}
function notifyAlerts(alerts,force){
 if(!alerts.length||!("Notification"in window)||Notification.permission!=="granted")return;
 const sig=D.data_date+"|"+alerts.map(a=>a.slug+":"+a.pct).join(",");
 if(!force&&localStorage.getItem("bd_notified")===sig)return;
 localStorage.setItem("bd_notified",sig);
 const title=alerts.some(a=>a.dir==="down")?"🎉 বাজারদর — সুখবর, দাম কমেছে!":"⚠️ বাজারদর — দাম বেড়েছে";
 const body=alerts.slice(0,3).map(a=>BDWatch.alertText(a)).join("\n")+
   (alerts.length>3?`\nআরও ${BN(alerts.length-3)}টি অ্যালার্ট সাইটে দেখুন`:"");
 const opts={body,icon:"/assets/icon.svg",badge:"/assets/icon.svg",tag:"bazardam-price-alert",lang:"bn"};
 if(navigator.serviceWorker&&navigator.serviceWorker.ready)
  navigator.serviceWorker.ready.then(reg=>reg.showNotification(title,opts)).catch(()=>{try{new Notification(title,opts)}catch(e){}});
 else try{new Notification(title,opts)}catch(e){}}
function renderNotifyBtn(){
 const btn=document.getElementById("notifyBtn"),txt=document.getElementById("notifyText");
 if(!btn)return;
 if(!("Notification"in window)){btn.disabled=true;btn.textContent="এই ব্রাউজারে নোটিফিকেশন নেই";
  txt.textContent="এই ব্রাউজারে নোটিফিকেশন সাপোর্ট নেই। তবে সাইট খুললেই ওয়াচলিস্টে দামের অ্যালার্ট দেখতে পাবেন।";return}
 if(Notification.permission==="granted"){btn.disabled=true;btn.textContent="✅ নোটিফিকেশন চালু আছে"}
 else if(Notification.permission==="denied"){btn.disabled=true;btn.textContent="নোটিফিকেশন বন্ধ করা আছে";
  txt.textContent="ব্রাউজারের সেটিংসে এই সাইটের নোটিফিকেশন বন্ধ করা আছে। চালু করতে ব্রাউজার সেটিংস থেকে অনুমতি দিন। সাইট খুললেই অ্যালার্ট এখানে দেখা যাবে।"}
 else{btn.disabled=false;btn.textContent="নোটিফিকেশন চালু করুন"}}
document.addEventListener("bd-watch-change",()=>{renderAlerts()});
document.addEventListener("bd-account-synced",()=>{renderAlerts();renderBazarList();renderProfile()});


/* ---- বাজার লিস্ট (shopping list + আনুমানিক মোট খরচ) ---- */
function listCompute(){return window.BDList?BDList.compute(D,division)
 :{rows:[],totalLow:0,totalHigh:0,totalMid:0,division:curDiv(),divisionKey:division}}
function renderBazarList(){
 const box=document.getElementById("bazarListItems");if(!box||!window.BDList)return;
 const sel=document.getElementById("listDivision");
 if(sel){if(!sel.options.length)sel.innerHTML=DIVS.map(d=>
   `<option value="${d.key}">${d.name_bn} বিভাগ</option>`).join("");
  sel.value=division}
 const c=listCompute(),d=curDiv();
 const fb=c.rows.filter(r=>r.fallback).length;
 const note=document.getElementById("listDivNote");
 if(note)note.innerHTML=division==="dhaka"
  ?`📍 হিসাব <b>ঢাকার দরে</b> • দরের তারিখ: ${bnDate(D.data_date)} • আনুমানিক — বাজারে ভিন্ন হতে পারে`
  :`📍 হিসাব <b>${d.name_bn} বিভাগের দরে</b>${fb?` • ${BN(fb)}টি পণ্যের ${d.name_bn} বিভাগের দাম পাওয়া যায়নি, সেগুলো <b>ঢাকার দরে</b> হিসাব করা হয়েছে (কার্ডে চিহ্নিত)`:""} • আনুমানিক — বাজারে ভিন্ন হতে পারে`;
 const pm=document.getElementById("printMeta");
 if(pm)pm.textContent=`বিভাগ: ${d.name_bn} • দরের তারিখ: ${D.data_date} • আনুমানিক খরচ — বাজারে ভিন্ন হতে পারে • bazardam.zerostudio.tech`;
 const actions=document.getElementById("listActions");
 const total=document.getElementById("bazarListTotal");
 if(!c.rows.length){
  box.innerHTML=`<div class="emptywatch"><div class="big">🧺</div><h3>বাজার লিস্ট খালি</h3>
   <p>পণ্যের কার্ডে “＋ লিস্টে যোগ করুন” চাপুন, অথবা উপরে খুঁজে যোগ করুন।<br>
   পরিমাণ দিলেই মোট আনুমানিক খরচ হিসাব হয়ে যাবে।</p>
   <button class="primary" type="button" onclick="show('home')">পণ্য দেখুন</button></div>`;
  total.innerHTML="";if(actions)actions.hidden=true;renderProfileListLine();return}
 box.innerHTML=c.rows.map(r=>{const ui=BDList.unitInfo(r.unit);
  return`<div class="listrow">
   <a class="thumb" href="/item/${r.slug}/"><img src="/assets/items/${r.slug}.svg" alt="${r.item.name_bn}" loading="lazy"></a>
   <div class="listrowmain">
    <h3><a href="/item/${r.slug}/">${r.item.name_bn}</a></h3>
    <div class="meta">${BDList.rangeMoney(r.low,r.high)} ${ui.per} • ${
      r.priceFrom==="division"?`📍 ${d.name_bn} বিভাগের দর`
      :r.fallback?`<span class="warntext">ঢাকার দর (${d.name_bn} বিভাগের দাম নেই)</span>`:"ঢাকার দর"}</div>
    <div class="listrowctl">
     <span class="stepper" role="group" aria-label="${r.item.name_bn} পরিমাণ">
      <button type="button" data-list-dec="${r.slug}" data-unit="${r.item.unit}" aria-label="পরিমাণ কমান">−</button>
      <span class="stepqty">${BDList.qtyText(r.qty,r.unit)}</span>
      <button type="button" data-list-inc="${r.slug}" data-unit="${r.item.unit}" aria-label="পরিমাণ বাড়ান">＋</button></span>
     <button type="button" class="removebtn noprint" data-list-remove="${r.slug}" aria-label="${r.item.name_bn} লিস্ট থেকে সরান">🗑️ সরান</button>
    </div>
   </div>
   <div class="price listrowprice"><b>${BDList.rangeMoney(r.lineLow,r.lineHigh)}</b>
    ${Math.round(r.lineLow)!==Math.round(r.lineHigh)?`<div class="meta">মাঝামাঝি ≈ ${BDList.money(r.lineMid)}</div>`:""}
    <div class="meta">আনুমানিক</div></div>
  </div>`}).join("");
 total.innerHTML=`<div class="panel totalpanel">
  <div class="meta">মোট আনুমানিক খরচ • ${BN(c.rows.length)}টি পণ্য • ${d.name_bn} বিভাগের দরে${fb?" (কিছু পণ্য ঢাকার দরে)":""}</div>
  <div class="bigprice">${BDList.rangeMoney(c.totalLow,c.totalHigh)}</div>
  ${Math.round(c.totalLow)!==Math.round(c.totalHigh)
    ?`<p class="sub" style="margin:2px 0">মাঝামাঝি ধরলে ≈ <b>${BDList.money(c.totalMid)}</b></p>`:""}
  <p class="sub" style="margin:2px 0">আনুমানিক — বাজারে দাম ভিন্ন হতে পারে, কিছুটা বেশি টাকা সঙ্গে রাখুন।</p></div>`;
 if(actions)actions.hidden=false;
 renderProfileListLine()}
function renderProfileListLine(){
 const el=document.getElementById("profileListLine");if(!el||!window.BDList)return;
 const c=listCompute();
 el.innerHTML=c.rows.length
  ?`🧾 বাজার লিস্টে <b>${BN(c.rows.length)}টি</b> পণ্য • আনুমানিক মোট <b>${BDList.rangeMoney(c.totalLow,c.totalHigh)}</b> — <a href="#bazarlist" onclick="show('bazarlist');return false" style="color:#087443;font-weight:700">দেখুন ›</a>`
  :`🧾 বাজার লিস্ট খালি — <a href="#bazarlist" onclick="show('bazarlist');return false" style="color:#087443;font-weight:700">লিস্ট বানান ›</a>`}
function listShareText(){return BDList.shareText(D,division)}
async function copyListText(){
 const text=listShareText();
 try{await navigator.clipboard.writeText(text);return true}
 catch(e){const ta=document.createElement("textarea");ta.value=text;
  ta.style.position="fixed";ta.style.opacity="0";document.body.appendChild(ta);
  ta.select();let ok=false;try{ok=document.execCommand("copy")}catch(e2){}
  ta.remove();return ok}}
document.addEventListener("bd-list-change",()=>{renderBazarList()});
document.addEventListener("click",e=>{
 const rm=e.target.closest("[data-list-remove]");if(!rm)return;
 e.preventDefault();BDList.remove(rm.getAttribute("data-list-remove"));
 BDList.toast("বাজার লিস্ট থেকে সরানো হয়েছে")});
window.BDListView={render:renderBazarList,compute:listCompute,shareText:listShareText};

function renderCats(){document.getElementById("catGrid").innerHTML=CATS.slice(1).map(([k,n,ic])=>{
 const inCat=items.filter(i=>i.category===k);
 const rep=items.find(i=>i.slug===CAT_REP[k])||inCat[0];
 const img=categoryArt(k);
 const examples=inCat.slice(0,3).map(i=>i.name_bn.replace(/\s*\(.*\)$/,"")).join(" • ");
 return`<button type="button" class="catcard" data-cat="${k}">
  <span class="catthumb"><img src="${img}" alt="${n}" loading="lazy"></span>
  <span class="catbody"><h3>${n}</h3><p class="catex">${examples}</p>
  <p class="catcount">${BN(inCat.length)}টি পণ্য <span class="catgo">দর দেখুন →</span></p></span></button>`}).join("");
 document.querySelectorAll(".catcard").forEach(el=>el.onclick=()=>{
  cat=el.dataset.cat;shown=48;show("home");renderChips();renderList();scrollToSearch()})}
function show(v){document.querySelectorAll(".view").forEach(x=>x.classList.remove("on"));
 document.getElementById("view-"+v).classList.add("on");
 document.querySelectorAll("nav.bottom button,.themenav button").forEach(b=>{b.classList.toggle("active",b.dataset.view===v);if(b.dataset.view===v)b.setAttribute("aria-current","page");else b.removeAttribute("aria-current");});
 window.scrollTo({top:0});if(v==="report")loadReports();if(v==="profile")renderProfile();if(v==="watch"){renderAlerts();renderNotifyBtn()}if(v==="bazarlist")renderBazarList();if(window.BDTools)BDTools.onShow(v);if(window.BDAuth)BDAuth.onShow(v)}
document.querySelectorAll("nav.bottom button,.themenav button").forEach(b=>b.onclick=()=>show(b.dataset.view));
document.getElementById("q").addEventListener("input",e=>{q=e.target.value.trim().toLowerCase();shown=48;renderList()});
document.getElementById("seeAll").onclick=e=>{e.preventDefault();clearFilters(false);
 const el=document.getElementById("allSec");
 if(el)el.scrollIntoView({behavior:"smooth",block:"start"})};
const clearSearchBtn=document.getElementById("clearSearch");
if(clearSearchBtn)clearSearchBtn.onclick=()=>{q="";shown=48;
 document.getElementById("q").value="";renderList();
 document.getElementById("q").focus()};
const clearFilterBtn=document.getElementById("clearFilter");
if(clearFilterBtn)clearFilterBtn.onclick=()=>clearFilters(true);
const up=items.filter(i=>i.change_percent>0).length,down=items.filter(i=>i.change_percent<0).length,
 flat=items.filter(i=>i.change_percent===0).length,
 nocmp=items.filter(i=>i.change_percent==null).length;
document.getElementById("summaryLine").textContent=
 `মোট ${BN(items.length)}টি পণ্য • দাম কমেছে ${BN(down)}টি, বেড়েছে ${BN(up)}টি, অপরিবর্তিত ${BN(flat)}টি`+
 (nocmp?`, আগের দরের তুলনা নেই ${BN(nocmp)}টি`:"");
const dt=new Date(D.data_date+"T12:00:00+06:00");
const dateLabel=dt.toLocaleDateString("bn-BD",{day:"numeric",month:"long",year:"numeric",timeZone:"Asia/Dhaka"});
document.getElementById("todayLine").textContent=(isCurrentData?"আজ, ":"ডেটার তারিখ: ")+dateLabel;
const fresh=document.getElementById("freshness");
if(fresh){fresh.classList.toggle("stale",!isCurrentData);fresh.innerHTML='<span class="freshdot" aria-hidden="true"></span><div><b>'+(isCurrentData?"আজকের ডেটা":"সর্বশেষ পাওয়া ডেটা")+'</b><small>'+dateLabel+' · TCB / DAM / সুপারশপ</small></div>';}
if(!isCurrentData){document.querySelector(".pagetitle").innerHTML='<span class="floret">❀</span> সর্বশেষ বাজারদর <span class="floret">❀</span>';document.querySelector(".essec h2").textContent="নিত্যপ্রয়োজনীয় পণ্যের সর্বশেষ দর";}
document.getElementById("updateLine").textContent="সর্বশেষ আপডেট: "+D.data_date+" • সূত্র: TCB, DAM ও সুপারশপ";
document.getElementById("sourceLine").textContent=`সূত্র: TCB, DAM ও সুপারশপ (Chaldal/Agora/Shwapno/Meena/Unimart/Daily Shopping) • ডেটা তারিখ: ${D.data_date} • আনুমানিক — বাজারে ভিন্ন হতে পারে`;
const sel=document.getElementById("rItem");
sel.innerHTML=items.map(i=>`<option value="${i.slug}">${i.name_bn} (${unitBn(i.unit)})</option>`).join("");
function deviceId(){let d=localStorage.getItem("bd_device");if(!d){d="dev-"+Math.random().toString(36).slice(2,12);localStorage.setItem("bd_device",d)}return d}
function myPoints(){return +localStorage.getItem("bd_points")||0}
function renderProfile(){document.getElementById("pointsLine").textContent=BN(myPoints())+" পয়েন্ট";
 document.getElementById("myReportsLine").textContent="আমার রিপোর্ট: "+BN(+localStorage.getItem("bd_myreports")||0)+"টি"}
async function sb(path,opts={}){const c=window.BD_SUPABASE;if(!c)return null;
 const r=await fetch(c.url+"/rest/v1/"+path,{...opts,headers:{apikey:c.publishableKey,Authorization:"Bearer "+c.publishableKey,"Content-Type":"application/json",...(opts.headers||{})}});
 if(!r.ok)throw new Error(r.status);return r.status===204?null:r.json()}
async function loadReports(){const el=document.getElementById("recentReports");
 try{const rows=await sb("bazardam_reports?select=item_slug,item_name,area,area_detail,division,price,unit,status,created_at&order=created_at.desc&limit=10");
  const esc=window.BDTools?BDTools.esc:(x=>String(x==null?"":x));
  el.innerHTML=rows&&rows.length?rows.map(r=>`<div class="card"><div class="thumb">${r.item_slug?`<img src="/assets/items/${esc(r.item_slug)}.svg" alt="" loading="lazy">`:"🏷️"}</div><div><h3>${esc(r.item_name)}</h3><div class="meta">📍 ${esc(r.area)}${r.area_detail?" — "+esc(r.area_detail):""}, ${esc(r.division||"")} • ${bnDate(r.created_at)}</div>${window.BDTools?BDTools.statusBadge(r):""}</div><div class="price"><b>৳${BN(r.price)}</b><div class="meta">${esc(r.unit)}</div></div></div>`).join("")
  :`<p class="sub">এখনো কোনো রিপোর্ট নেই। প্রথম রিপোর্টটি আপনিই করুন!</p>`;
 }catch(e){el.innerHTML=`<p class="sub">রিপোর্ট লোড করা যায়নি।</p>`}}
document.getElementById("reportForm").addEventListener("submit",async e=>{e.preventDefault();
 const it=items.find(i=>i.slug===sel.value),msg=document.getElementById("reportMsg");
 const areaKey=document.getElementById("rArea").value;
 const area=window.BDTools?BDTools.areaByKey(areaKey):{name_bn:areaKey,division:"ঢাকা"};
 const detail=document.getElementById("rAreaDetail").value.trim();
 const body={item_slug:it.slug,item_name:it.name_bn,area:area.name_bn,area_key:area.key,
  area_detail:detail||null,division:area.division,price:+document.getElementById("rPrice").value,
  unit:it.unit,reporter_name:document.getElementById("rName").value.trim()||null,device_id:deviceId(),points:5,status:"pending",user_id:window.BDAuth?BDAuth.userId():null};
 try{await sb("bazardam_reports",{method:"POST",headers:{Prefer:"return=minimal"},body:JSON.stringify(body)});
  localStorage.setItem("bd_points",myPoints()+5);
  localStorage.setItem("bd_myreports",(+localStorage.getItem("bd_myreports")||0)+1);
  document.dispatchEvent(new CustomEvent("bd-points-change"));
  msg.innerHTML=`<div class="note">✅ ধন্যবাদ! রিপোর্ট জমা হয়েছে, +৫ পয়েন্ট পেয়েছেন। রিপোর্টটি এখন “⏳ যাচাই বাকি” — অ্যাডমিন যাচাই করলে “✅ যাচাই করা” ব্যাজ পাবে।</div>`;e.target.reset();
  const ra=document.getElementById("rArea");if(ra){ra.value=areaKey;if(ra.onchange)ra.onchange()}loadReports();
 }catch(err){msg.innerHTML=`<div class="note">রিপোর্ট জমা হয়নি, আবার চেষ্টা করুন।</div>`}});
const locBtn=document.getElementById("locBtn");
if(locBtn)locBtn.onclick=()=>{show("home");document.getElementById("divChips").scrollIntoView({behavior:"smooth",block:"center"})};
renderDivChips();renderDivInfo();renderChips();renderList();renderCats();renderProfile();
const initialAlerts=renderAlerts();renderNotifyBtn();
const bell=document.getElementById("bellBtn");if(bell)bell.onclick=()=>show("watch");
const notifyBtn=document.getElementById("notifyBtn");
if(notifyBtn)notifyBtn.onclick=async()=>{if(!("Notification"in window))return;
 try{const perm=await Notification.requestPermission();renderNotifyBtn();
  if(perm==="granted"){document.dispatchEvent(new CustomEvent("bd-notify-optin"));notifyAlerts(currentAlerts().alerts,true)}}catch(e){renderNotifyBtn()}};
notifyAlerts(initialAlerts,false);
const listDivSel=document.getElementById("listDivision");
if(listDivSel)listDivSel.onchange=()=>setDivision(listDivSel.value);
const listSearch=document.getElementById("listSearch"),
      listResults=document.getElementById("listSearchResults");
function renderListSearch(){
 const q=listSearch.value.trim().toLowerCase();
 if(!q){listResults.hidden=true;listResults.innerHTML="";return}
 const found=(window.BDSearch?BDSearch.search(items,q)
   :items.filter(i=>(i.name_bn+" "+i.name_en+" "+i.slug).toLowerCase().includes(q))).slice(0,8);
 listResults.hidden=false;
 listResults.innerHTML=found.length?found.map(i=>{
   const inList=BDList.qtyOf(i.slug);
   return`<button type="button" class="searchrow" data-list-search-add="${i.slug}" data-unit="${i.unit}">
    <span class="searchthumb"><img src="/assets/items/${i.slug}.svg" alt="" loading="lazy"></span>
    <span class="searchmain"><b>${window.BDSearch?BDSearch.highlight(i.name_bn,q):i.name_bn}</b><small>${unitBn(i.unit)} • ${priceTxt(i)}${inList?` • লিস্টে আছে: ${BDList.qtyText(inList,i.unit)}`:""}</small></span>
    <span class="searchadd">${inList?"＋ আরও":"＋ যোগ করুন"}</span></button>`}).join("")
  :`<p class="sub" style="margin:10px 14px">কোনো পণ্য পাওয়া যায়নি। অন্য নামে খুঁজুন।</p>`}
if(listSearch){listSearch.addEventListener("input",renderListSearch);
 listResults.addEventListener("click",e=>{
  const b=e.target.closest("[data-list-search-add]");if(!b)return;
  const slug=b.getAttribute("data-list-search-add"),unit=b.getAttribute("data-unit");
  BDList.add(slug,unit);
  const it=items.find(i=>i.slug===slug);
  BDList.toast(`🧾 ${it?it.name_bn:"পণ্য"} লিস্টে যোগ হয়েছে (${BDList.qtyText(BDList.qtyOf(slug),unit)})`);
  listSearch.value="";renderListSearch()})}
const shareBtn=document.getElementById("listShareBtn");
if(shareBtn)shareBtn.onclick=async()=>{
 const text=listShareText();
 if(navigator.share){try{await navigator.share({title:"আমার বাজার লিস্ট — বাজারদর",text});return}
  catch(e){if(e&&e.name==="AbortError")return}}
 BDList.toast(await copyListText()?"📋 লিস্ট কপি হয়েছে — যেখানে খুশি পেস্ট করুন":"কপি করা যায়নি")};
const copyBtn=document.getElementById("listCopyBtn");
if(copyBtn)copyBtn.onclick=async()=>
 BDList.toast(await copyListText()?"📋 লিস্ট কপি হয়েছে":"কপি করা যায়নি, আবার চেষ্টা করুন");
const printBtn=document.getElementById("listPrintBtn");
if(printBtn)printBtn.onclick=()=>window.print();
const clearBtn=document.getElementById("listClearBtn");
if(clearBtn)clearBtn.onclick=()=>{
 if(confirm("পুরো বাজার লিস্ট খালি করে ফেলবেন?")){BDList.clear();
  BDList.toast("বাজার লিস্ট খালি করা হয়েছে")}};
renderBazarList();
function showFromHash(){if(location.hash==="#watch")show("watch");
 if(location.hash==="#bazarlist")show("bazarlist");
 if(location.hash==="#area")show("area");
 if(location.hash==="#compare")show("compare");
 if(location.hash==="#budget")show("budget");
 if(location.hash==="#recipe")show("recipe");
 if(location.hash==="#offers")show("offers");
 if(location.hash==="#admin")show("admin");
 if(location.hash==="#profile")show("profile")}
window.addEventListener("hashchange",showFromHash);showFromHash();
if("serviceWorker"in navigator)navigator.serviceWorker.register("/sw.js").catch(()=>{});

/* ---- সাপ্তাহিক রিপোর্ট টিজার (history snapshot থেকে, /weekly/ পেজের একই হিসাব) ---- */
(function renderWeeklyTeaser(){
 const el=document.getElementById("weeklyTeaser");if(!el)return;
 const snaps=(D.history||[]).filter(h=>h&&h.date).sort((a,b)=>a.date<b.date?-1:1);
 if(snaps.length<2)return;
 const last=snaps[snaps.length-1],lastT=new Date(last.date+"T12:00:00+06:00").getTime();
 const win=snaps.filter(h=>new Date(h.date+"T12:00:00+06:00").getTime()>=lastT-6*864e5);
 const first=win[0],rows=[];
 for(const i of items){
  if(i.price_kind==="supershop")continue;
  const a=first.items&&first.items[i.slug],b=last.items&&last.items[i.slug];
  if(!a||!b)continue;
  const ma=(a[0]+a[1])/2,mb=(b[0]+b[1])/2;
  if(ma)rows.push({i,pct:(mb-ma)/ma*100})}
 if(!rows.length)return;
 const up=rows.filter(r=>r.pct>0).sort((x,y)=>y.pct-x.pct),
       down=rows.filter(r=>r.pct<0).sort((x,y)=>x.pct-y.pct),
       flat=rows.length-up.length-down.length;
 const pct=v=>(v>0?"+":v<0?"−":"")+BN(Math.abs(v).toFixed(1))+"%";
 const spanDays=Math.round((lastT-new Date(first.date+"T12:00:00+06:00").getTime())/864e5);
 el.textContent=`${bnDate(first.date)} → ${bnDate(last.date)}${spanDays<6?" (যত দিনের তথ্য আছে)":""} • তুলনা ${BN(rows.length)}টি পণ্য: দাম কমেছে ${BN(down.length)}টি, বেড়েছে ${BN(up.length)}টি, অপরিবর্তিত ${BN(flat)}টি।`+
  (down.length?` সবচেয়ে বেশি কমেছে ${down[0].i.name_bn} (${pct(down[0].pct)})।`:"")+
  (up.length?` সবচেয়ে বেশি বেড়েছে ${up[0].i.name_bn} (${pct(up[0].pct)})।`:" কোনো পণ্যের দাম বাড়েনি।");
})();

/* Bazar Stories: stat cards + sidebar nav sync (real counts from data) */
(function(){
 const el=document.getElementById("statCards");
 if(el){const avg=a=>a.length?Math.abs(a.reduce((s,i)=>s+i.change_percent,0)/a.length):0;
  const ups=items.filter(i=>i.change_percent>0),downs=items.filter(i=>i.change_percent<0),flats=items.filter(i=>i.change_percent===0);
  const pct=v=>BN(v.toFixed(1))+"%";
  el.innerHTML=
   `<div class="statcard up"><small>↑ ${BN(ups.length)}টি পণ্যের দাম বেড়েছে</small><b>+${pct(avg(ups))}</b><small>গড়ে, আগের দরের তুলনায়</small></div>`+
   `<div class="statcard down"><small>↓ ${BN(downs.length)}টি পণ্যের দাম কমেছে</small><b>−${pct(avg(downs))}</b><small>গড়ে, আগের দরের তুলনায়</small></div>`+
   `<div class="statcard flat"><small>= ${BN(flats.length)}টি পণ্যের দাম অপরিবর্তিত</small><b>০.০%</b><small>মোট ${BN(items.length)}টি পণ্য</small></div>`+
   `<div class="statcard unknown"><small>◇ আগের দরের তুলনা নেই</small><b>${BN(items.filter(i=>i.change_percent==null).length)}টি</b><small>পরিবর্তন অজানা</small></div>`}
 document.querySelectorAll(".sidenav button[data-view]").forEach(b=>b.onclick=()=>show(b.dataset.view));
 const origShow=show;
 window.show=function(v){origShow(v);
  document.querySelectorAll(".sidenav button").forEach(b=>b.classList.toggle("active",b.dataset.view===v))};
})();

/* Bazar Stories artwork: essential cards, chart, basket summary */
(function(){
 const PAINT={"fine-rice-miniket":"rice","onion-local":"onion","potato":"potato","farm-eggs":"eggs","broiler-chicken":"chicken","soybean-oil-loose":"oil"};
 window.BD_PAINT=PAINT;
 const ESS=[["fine-rice-miniket","চাল","(মিনিকেট)"],["onion-local","পেঁয়াজ","(দেশি)"],["potato","আলু",""],["farm-eggs","ডিম","(ফার্ম)"],["broiler-chicken","মুরগির মাংস","(ব্রয়লার)"],["soybean-oil-loose","সয়াবিন তেল","(খোলা)"]];
 const unitShort=u=>({"kg":"/কেজি","litre":"/লিটার","hali (4 pieces)":"/হালি","piece":"/পিস"}[u]||"");
 const grid=document.getElementById("essentialGrid");
 function renderEssentials(){if(grid)grid.innerHTML=ESS.map(([slug,name,sub])=>{
  const i=items.find(x=>x.slug===slug);if(!i)return"";
  const dp=divPrice(i),p=dp||i;
  return `<a class="esscard" href="/item/${i.slug}/"><img src="/assets/art/product-${PAINT[slug]}.webp" alt="${name} হাতে আঁকা ছবি" loading="lazy"><div class="essbody">
   <h3>${name}${sub?` <small>${sub}</small>`:""}</h3>
   <div class="essprice">${rangeTxt(p)} <small>${unitShort(p.unit||i.unit)}</small></div>
   ${dp?`<span class="badge flat">${curDiv().name_bn} বাজার</span>`:division!=="dhaka"?`<span class="badge flat">ঢাকার দর</span>`:badge(i)||`<span class="badge flat">তুলনা নেই</span>`}</div></a>`}).join("");}
 window.renderEssentials=renderEssentials;renderEssentials();
 /* chart from history snapshots: average mid price, last 7 snapshots */
 const chart=document.getElementById("priceChart");
 if(chart){
  const snaps=(D.history||[]).filter(h=>h&&h.date&&h.items).sort((a,b)=>a.date<b.date?-1:1).slice(-7);
  const CHART_SLUGS=["fine-rice-miniket","onion-local","potato","farm-eggs","broiler-chicken","soybean-oil-loose","red-lentils-medium-grain","iodised-salt-packaged","sugar","garlic-local"];
  const pts=snaps.map(h=>{const vals=CHART_SLUGS.map(k=>h.items[k]).filter(Boolean).map(v=>(v[0]+v[1])/2).filter(v=>v>0);
   return{date:h.date,avg:vals.reduce((a,b)=>a+b,0)/vals.length,n:vals.length}}).filter(p=>p.n>=9);
  if(pts.length>=2){
   const W=560,H=210,padL=44,padR=54,padT=18,padB=30;
   let min=Math.min(...pts.map(p=>p.avg)),max=Math.max(...pts.map(p=>p.avg));const padD=((max-min)||1)*.55;min-=padD;max+=padD;const span=max-min;
   const X=i=>padL+i*(W-padL-padR)/(pts.length-1),Y=v=>padT+(max-v)/span*(H-padT-padB);
   const line=pts.map((p,i)=>`${X(i)},${Y(p.avg)}`).join(" ");
   const months=["জানু","ফেব্রু","মার্চ","এপ্রি","মে","জুন","জুলাই","আগস্ট","সেপ্টে","অক্টো","নভে","ডিসে"];
   const dlabel=s=>{const d=new Date(s+"T12:00:00+06:00");return BN(d.getDate())+" "+months[d.getMonth()]};
   chart.innerHTML=`<svg viewBox="0 0 ${W} ${H}" class="chartsvg" role="img" aria-label="গত ${BN(pts.length)} দিনের গড় দামের গ্রাফ">
    ${[0,.5,1].map(f=>{const v=min+span*f,y=Y(v);return `<line x1="${padL}" y1="${y}" x2="${W-padR+18}" y2="${y}" class="gridline"/><text x="${padL-6}" y="${y+4}" text-anchor="end" class="axis">৳${BN(Math.round(v))}</text>`}).join("")}
    <polyline points="${line}" class="chartline"/>
    ${pts.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p.avg)}" r="4.5" class="chartdot"/><text x="${X(i)}" y="${H-8}" text-anchor="middle" class="axis">${dlabel(p.date)}</text>`).join("")}
    <g transform="translate(${X(pts.length-1)-66},${Math.max(2,Y(pts[pts.length-1].avg)-44)})"><rect width="72" height="36" rx="9" class="charttag"/><text x="36" y="16" text-anchor="middle" class="charttagtext">৳${BN(pts[pts.length-1].avg.toFixed(1))}</text><text x="36" y="30" text-anchor="middle" class="charttagtext small">(সর্বশেষ)</text></g>
   </svg>`;
   const sub=document.getElementById("chartSub");
   if(sub)sub.textContent=`নিত্যপ্রয়োজনীয় ${BN(pts[pts.length-1].n)}টি পণ্যের গড় দাম (টাকা)`;
  }else chart.innerHTML=`<p class="sub">ইতিহাস জমলে এখানে দামের গ্রাফ দেখাবে।</p>`;
 }
 function renderBasketSummary(){
  const el=document.getElementById("basketSummary");if(!el||!window.BDList)return;
  const c=listCompute();
  el.innerHTML=c.rows.length
   ?`<div class="meta">নির্বাচিত ${BN(c.rows.length)}টি পণ্য</div><div class="basketotal">${BDList.rangeMoney(c.totalLow,c.totalHigh)}</div><div class="meta">আনুমানিক মোট খরচ</div>`
   :`<div class="meta">ঝুড়ি এখনো খালি</div><div class="basketotal">৳০</div><div class="meta">পণ্য যোগ করলেই মোট খরচ দেখাবে</div>`;
 }
 renderBasketSummary();
 document.addEventListener("bd-list-change",renderBasketSummary);
 const mb=document.getElementById("menuBtn");if(mb)mb.onclick=()=>show("categories");
 const pb=document.getElementById("profileBtn");if(pb)pb.onclick=()=>show("profile");
 const fb=document.getElementById("filterBtn");if(fb)fb.onclick=()=>{scrollToSearch();
  const c=document.getElementById("chips");
  if(c){c.classList.remove("flash");void c.offsetWidth;c.classList.add("flash")}};
 document.querySelectorAll("[data-goto]").forEach(b=>{if(!b.onclick)b.addEventListener("click",()=>show(b.dataset.goto))});
})();
