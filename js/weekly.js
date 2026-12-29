/* Interactive weekly report. Static summary remains available if JS fails. */
(function(){
"use strict";
const D=window.BD_DATA,A=window.BDAnalytics,root=document.getElementById("weeklyApp");
if(!root||!D||!A)return;
const snaps=A.snapList(D.history);if(!snaps.length)return;
const bn=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]),esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pct=v=>v==null?"—":(v>0?"+":"")+bn(v.toFixed(1))+"%",range=v=>"৳"+bn(v[0])+(v[0]===v[1]?"":"–"+bn(v[1]));
const cats={"chal-dal":"চাল-ডাল","tel-chini":"তেল-চিনি","sobji":"সবজি","mach-mangsho":"মাছ-মাংস","dim-dudh":"ডিম-দুধ","mosla":"মসলা","fol":"ফল","packaged":"প্যাকেটজাত","household":"ঘরোয়া","onnanno":"অন্যান্য"};
const labels={up:"দুই সীমা বেড়েছে",down:"দুই সীমা কমেছে",same:"অপরিবর্তিত","range-change":"পরিসর বদলেছে"};
const dates=snaps.map(s=>`<option value="${s.date}">${bn(s.date)}</option>`).join("");
root.innerHTML=`<div class="panel analytics-controls"><h3>রিপোর্টের সময় নির্বাচন</h3><div class="analytics-presets" role="group" aria-label="দিন"><button type="button" data-days="1">১ দিন</button><button type="button" data-days="7">৭ দিন</button><button type="button" data-days="30">৩০ দিন</button><button type="button" data-days="90">৯০ দিন</button></div><div class="analytics-fields"><label>শুরুর দর<select id="weeklyStart">${dates}</select></label><label>শেষের দর<select id="weeklyEnd">${dates}</select></label></div><p id="weeklyPeriod" class="sub" aria-live="polite"></p></div><div id="weeklySummary"></div><div class="panel"><h3>📈 নির্দিষ্ট ঝুড়ির খরচ (ঢাকা)</h3><p class="sub">৫ কেজি ব্রি ধান২৮ চাল + ১ কেজি মাঝারি মসুর ডাল। একই দিনের দুটো দর না থাকলে ফাঁক থাকবে। পুরোনো উৎস/গ্রেড যাচাই করা নয়।</p><div id="weeklyBasket"></div></div><div class="panel"><h3>পণ্য অনুযায়ী পরিবর্তন</h3><div class="analytics-fields"><label>খুঁজুন<input id="weeklySearch" type="search" placeholder="আলু / potato / alu"></label><label>ক্যাটাগরি<select id="weeklyCategory"><option value="">সব</option>${Object.entries(cats).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label><label>পরিবর্তন<select id="weeklySignal"><option value="">সব</option>${Object.entries(labels).map(([k,v])=>`<option value="${k}">${v}</option>`).join("")}</select></label></div><p class="sub" id="weeklyCount" aria-live="polite"></p><div id="weeklyRows"></div><button type="button" id="weeklyCopy">📋 রিপোর্ট কপি করুন</button><span id="weeklyCopyStatus" role="status"></span></div><div id="weeklyCategories"></div>`;
const el=id=>document.getElementById(id),start=el("weeklyStart"),end=el("weeklyEnd");
const dailyStatic=document.getElementById("daily-report");
if(dailyStatic){const ctl=root.querySelector(".analytics-controls");ctl.after(dailyStatic)}let days=1,current;
end.value=snaps.at(-1).date;
function preset(n){days=n;if(n===1){const i=snaps.findIndex(s=>s.date===end.value);start.value=(i>0?snaps[i-1]:snaps.at(-2)||snaps[0]).date}else{const win=A.windowFor(snaps,end.value,n);start.value=win[0]?.date||end.value}render()}
function render(){
 const a=start.value,b=end.value;
 const caption=document.querySelector(".wrap > p.sub"),header=document.querySelector("header.top .brand small");
 if(header)header.textContent="BazarDam • মূল্য বিশ্লেষণ";
 if(caption)caption.textContent="ঢাকার বাজার দর • নির্বাচিত তারিখ অনুযায়ী • আনুমানিক";
 current=A.compare(D.items,snaps,a,b);
 root.querySelectorAll("[data-days]").forEach(x=>x.setAttribute("aria-pressed",String(+x.dataset.days===days)));
 const c=current,valid=a<b;
 el("weeklyPeriod").textContent=!valid?"শেষের তারিখ শুরুর পরে হতে হবে।":days===1?`${bn(a)} → ${bn(b)} • ১ দিনের তুলনা (সর্বশেষ দুই দিনের দর)`:`${bn(a)} → ${bn(b)} • ${bn(c.samples)}টি সংরক্ষিত দিন${days&&c.span<days-1?" • পূর্ণ "+bn(days)+" দিনের তথ্য নেই":""}`;
 if(dailyStatic)dailyStatic.hidden=days!==1;
 const coverage=c.total?bn((100*c.rows.length/c.total).toFixed(1)):"০";
 const dUp=c.rows.filter(r=>r.middle>0).length,dDown=c.rows.filter(r=>r.middle<0).length,dFlat=c.rows.length-dUp-dDown;
 const cards=days===1?`<div class="stat"><b>${bn(c.rows.length)}</b><span>তুলনা করা পণ্য</span></div><div class="stat up"><b>${bn(dUp)}টি</b><span>দাম বাড়লো 🔺</span></div><div class="stat down"><b>${bn(dDown)}টি</b><span>দাম কমলো 🔻</span></div><div class="stat"><b>${bn(dFlat)}টি</b><span>অপরিবর্তিত</span></div><div class="stat"><b>${pct(c.avg)}</b><span>মাঝদরের সরল গড়</span></div>`
 :`<div class="stat"><b>${bn(c.rows.length)}</b><span>তুলনাযোগ্য প্রকাশিত দর</span></div><div class="stat up"><b>${bn(c.signals.up)}</b><span>দুই সীমা বেড়েছে</span></div><div class="stat down"><b>${bn(c.signals.down)}</b><span>দুই সীমা কমেছে</span></div><div class="stat"><b>${bn(c.signals["range-change"])}</b><span>পরিসর বদলেছে</span></div><div class="stat"><b>${pct(c.avg)}</b><span>মাঝদরের সরল গড়</span></div>`;
 el("weeklySummary").innerHTML=`<div class="note">ঢাকা • ${bn(c.rows.length)}/${bn(c.market)}টি তালিকাভুক্ত বাজার দর; পুরো ${bn(c.total)} পণ্যের ${coverage}%। ${bn(c.shop)}টি সুপারশপ দর বাদ। ${bn(c.missing.length)}টির একটি দর নেই; ${bn(c.mismatched.length)}টির উৎস/গ্রেড মেলে না।</div><div class="statgrid">${cards}</div><p class="sub">এটি মুদ্রাস্ফীতি বা সমমানের নিশ্চিত দাম বৃদ্ধি নয়। ${bn(c.legacy)}টি রেকর্ডের পুরোনো উৎস/গ্রেড/দরের ধরন অসম্পূর্ণ। অপরিবর্তিত: ${bn(c.signals.same)}টি।</p>`;
 const chartStart=days&&valid?new Date((A.dayNum(b)-days+1)*86400000).toISOString().slice(0,10):a;
 el("weeklyBasket").innerHTML=valid?A.basketChart(A.basketSeries(D.items,snaps,chartStart,b)):'<p class="sub">সঠিক তারিখ নির্বাচন করুন।</p>';
 el("weeklyCategories").innerHTML=`<div class="panel"><h3>ক্যাটাগরির মাঝদরের গড়</h3>${Object.entries(cats).map(([k,v])=>{const rows=c.rows.filter(r=>r.item.category===k),total=D.items.filter(i=>i.category===k&&i.price_kind!=="supershop").length;return `<div class="analytics-category"><span>${v} • ${bn(rows.length)}/${bn(total)}টি</span><b>${pct(rows.length?rows.reduce((x,r)=>x+r.middle,0)/rows.length:null)}</b></div>`}).join("")}</div>`;
 filter();
}
function filter(){
 const q=el("weeklySearch").value.trim().toLowerCase(),cat=el("weeklyCategory").value,signal=el("weeklySignal").value;
 const matched=q&&window.BDSearch?new Set(BDSearch.search(D.items,q).map(i=>i.slug)):null;
 const rows=current.rows.filter(r=>(!cat||r.item.category===cat)&&(!signal||r.signal===signal)&&(!q||[r.item.name_bn,r.item.name_en,r.item.slug,...(r.item.aliases||[])].some(v=>String(v).toLowerCase().includes(q))||(matched&&matched.has(r.item.slug)))).sort((a,b)=>Math.abs(b.middle)-Math.abs(a.middle));
 el("weeklyCount").textContent=bn(rows.length)+"টি ফলাফল";
 el("weeklyRows").innerHTML=rows.length?rows.map(r=>`<article class="analytics-row"><img src="/assets/items/${esc(r.item.slug)}.svg" loading="lazy" alt=""><div><a href="/item/${esc(r.item.slug)}/"><b>${esc(r.item.name_bn)}</b></a><small>${esc(r.item.unit)} • ${labels[r.signal]} • ${r.provenance==="verified"?"উৎস/গ্রেড মেলে":"পুরোনো উৎস/গ্রেড অজানা"}</small><span>${range(r.old)} → ${range(r.new)}</span><small>নিম্ন সীমা ${pct(r.low)} • উচ্চ সীমা ${pct(r.high)}</small></div><strong>${pct(r.middle)}<small>মাঝদর</small></strong><button class="watchbtn" type="button" data-watch="${esc(r.item.slug)}" aria-label="ওয়াচলিস্ট"><span class="wstar">☆</span></button></article>`).join(""):'<p class="sub">কোনো ফলাফল নেই।</p>';
 if(window.BDWatch)BDWatch.paint();
}
root.querySelectorAll("[data-days]").forEach(x=>x.onclick=()=>preset(+x.dataset.days));
start.onchange=end.onchange=()=>{days=0;render()};
["weeklySearch","weeklyCategory","weeklySignal"].forEach(id=>el(id).addEventListener(id==="weeklySearch"?"input":"change",filter));
el("weeklyCopy").onclick=async()=>{let c=current;try{await navigator.clipboard.writeText(`বাজারদর • ঢাকা • ${start.value} → ${end.value}\nতুলনা ${bn(c.rows.length)}/${bn(c.market)}টি বাজার দর • মাঝদরের গড় ${pct(c.avg)} (মুদ্রাস্ফীতি নয়) • পরিসর বদল ${bn(c.signals["range-change"])}টি\nhttps://bazardam.zerostudio.tech/weekly/`);el("weeklyCopyStatus").textContent=" কপি হয়েছে"}catch(e){el("weeklyCopyStatus").textContent=" কপি করা যায়নি"}};
preset(1);const fallback=document.getElementById("weeklyFallback");if(fallback)fallback.hidden=true;
})();
