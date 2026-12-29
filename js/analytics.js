/* Pure, deterministic analytics. Historical snapshots without metadata are
   observations of posted bounds, not proof of same-grade inflation. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;if(root)root.BDAnalytics=api})(typeof window!=='undefined'?window:null,function(){
"use strict";
const DAY=86400000, BASKET=[{slug:'medium-rice-brri-dhan28',qty:5,unit:'kg'},{slug:'red-lentils-medium-grain',qty:1,unit:'kg'}];
const valid=b=>Array.isArray(b)&&b.length>=2&&Number.isFinite(+b[0])&&Number.isFinite(+b[1])&&+b[0]>0&&+b[1]>=+b[0];
const mid=b=>(+b[0]+ +b[1])/2, pct=(a,b)=>(b-a)/a*100;
const dayNum=s=>Date.parse(String(s)+'T00:00:00Z')/DAY;
const snapList=hist=>[...new Map((hist||[]).filter(s=>s&&/^\d{4}-\d\d-\d\d$/.test(s.date)&&Number.isFinite(dayNum(s.date))).map(s=>[s.date,s])).values()].sort((a,b)=>a.date.localeCompare(b.date));
const metadata=(snapshot,slug)=>snapshot?.provenance?.[slug]||null;
function comparableMetadata(a,b,item){
 if([a,b].some(m=>m&&(m.unit&&m.unit!==item.unit||m.price_kind&&m.price_kind!=='bazar'||m.market&&m.market!=='Dhaka')))return 'mismatch';
 if(!a||!b)return 'legacy-unverified';
 const fields=['source','market','unit','grade','price_kind','price_basis'];
 if(fields.some(k=>a[k]&&b[k]&&a[k]!==b[k]))return 'mismatch';
 if(fields.some(k=>!a[k]||!b[k]))return 'legacy-unverified';
 if(fields.some(k=>a[k]!==b[k])||a.unit!==item.unit||b.price_kind!=='bazar')return 'mismatch';
 return 'verified';
}
function observation(old,b,provenance='legacy-unverified'){
 if(!valid(old)||!valid(b))return null;
 const low=pct(+old[0],+b[0]),high=pct(+old[1],+b[1]),middle=pct(mid(old),mid(b));
 const oldWidth=+old[1]-+old[0],newWidth=+b[1]-+b[0];
 let signal='same';
 if(oldWidth!==newWidth)signal='range-change';
 else if(low!==0&&high!==0&&Math.sign(low)===Math.sign(high))signal=low>0?'up':'down';
 else if(low!==0||high!==0)signal='range-change';
 if(provenance==='mismatch')signal='incomparable';
 // Without matching historical metadata, use "posted midpoint" only.
 return {old:[+old[0],+old[1]],new:[+b[0],+b[1]],low,high,middle,signal,provenance,oldWidth,newWidth};
}
function windowFor(hist,end,days){
 const snaps=snapList(hist);if(!snaps.length)return [];
 const last=end||snaps.at(-1).date;const floor=dayNum(last)-Math.max(1,days)+1;
 return snaps.filter(s=>s.date<=last&&dayNum(s.date)>=floor)
}
function compare(items,hist,start,end){
 const snaps=snapList(hist),first=snaps.find(s=>s.date===start),last=snaps.find(s=>s.date===end);
 const market=(items||[]).filter(i=>i.price_kind!=='supershop'),rows=[],missing=[],mismatched=[];
 if(!first||!last||start>=end)return {rows,missing:market.map(i=>i.slug),mismatched,first,last,market:market.length,total:(items||[]).length,shop:(items||[]).length-market.length,span:0,samples:0,avg:null,signals:{up:0,down:0,same:0,'range-change':0},legacy:0};
 for(const item of market){
  const a=first.items?.[item.slug],b=last.items?.[item.slug];
  if(!valid(a)||!valid(b)){missing.push(item.slug);continue}
  const prov=comparableMetadata(metadata(first,item.slug),metadata(last,item.slug),item);
  if(prov==='mismatch'){mismatched.push(item.slug);continue}
  const obs=observation(a,b,prov);rows.push({item,...obs})
 }
 const signals={up:0,down:0,same:0,'range-change':0};
 for(const r of rows)signals[r.signal]++;
 return {rows,missing,mismatched,first,last,market:market.length,total:items.length,shop:items.length-market.length,
 span:dayNum(end)-dayNum(start),samples:snaps.filter(s=>s.date>=start&&s.date<=end).length,avg:rows.length?rows.reduce((s,r)=>s+r.middle,0)/rows.length:null,signals,legacy:rows.filter(r=>r.provenance==='legacy-unverified').length}
}
function basketSeries(items,hist,start,end){
 const idx=new Map((items||[]).map(i=>[i.slug,i])),snaps=new Map(snapList(hist).map(s=>[s.date,s]));
 if(!start||!end||dayNum(end)<dayNum(start)||dayNum(end)-dayNum(start)>370)return [];
 const result=[];
 for(let d=dayNum(start);d<=dayNum(end);d++){
  const date=new Date(d*DAY).toISOString().slice(0,10),s=snaps.get(date);
  let low=0,high=0,legacy=false,missing=[];
  for(const x of BASKET){
   const i=idx.get(x.slug),bounds=s?.items?.[x.slug],m=metadata(s,x.slug);
   if(!i||i.price_kind==='supershop'||i.unit!==x.unit||!valid(bounds)||m&&(m.unit&&m.unit!==x.unit||m.price_kind&&m.price_kind!=='bazar'||m.market&&m.market!=='Dhaka')){missing.push(x.slug);continue}
   if(!m||!m.grade||!m.price_basis||!m.source||!m.unit||!m.market||!m.price_kind)legacy=true;
   low+=+bounds[0]*x.qty;high+=+bounds[1]*x.qty
  }
  result.push({date,low:missing.length?null:low,high:missing.length?null:high,mid:missing.length?null:(low+high)/2,missing,legacy})
 }
 return result
}
function scope(items){const count=(items||[]).length,market=(items||[]).filter(x=>x.price_kind!=='supershop').length;return {count,market,shop:count-market}}
function offerState(sourceDate,expires,today){
 const t=dayNum(today),s=dayNum(sourceDate),e=dayNum(expires);
 if(Number.isFinite(e)&&e<t)return 'expired';
 if(!Number.isFinite(s)||!Number.isFinite(t)||s>t)return 'unknown';
 if(t-s>1)return 'stale'; // even listed expiry cannot establish live availability
 return 'recent'
}
function offerComparable(item,shop){
 if(!item||!shop||!shop.unit)return {factor:null,status:'unit-mismatch'};
 // Convert physical units only if the recorded specification really supports
 // the same packaging; loose / packaged cannot be equated just by unit.
 if(item.unit!==shop.unit)return {factor:null,status:'unit-mismatch'};
 if(!shop.price_low||!shop.price_high)return {factor:null,status:'invalid'};
 // Explicit, source-verified grade/size key must match both sides to call a
 // price like-for-like. Historic rows never fabricate such a key.
 if(item.comparison_key&&shop.comparison_key&&item.comparison_key!==shop.comparison_key)return {factor:null,status:'grade-mismatch'};
 if(item.comparison_key&&shop.comparison_key&&item.comparison_key===shop.comparison_key)return {factor:1,status:'verified'};
 // Unspecified grade of fish/meat or pack-specific goods is particularly risky.
 if(item.category==='mach-mangsho'||item.slug==='potato'&&/old|new|holand|নতুন|পুরাতন/i.test(shop.pack||'')||String(item.unit||'').includes('packet')||String(item.unit||'').includes('bottle'))return {factor:null,status:'grade-unverified'};
 return {factor:1,status:'indicative'};
}
function basketChart(points){
 const bn=v=>String(v).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]),ok=points.filter(p=>p.mid!==null);
 if(!ok.length)return '<p class="sub">দুটি উপকরণের একই দিনের দর নেই।</p>';
 const W=560,H=196,L=86,R=24,T=22,B=32,lo=Math.min(...ok.map(p=>p.low)),hi=Math.max(...ok.map(p=>p.high)),pad=Math.max(5,(hi-lo)*.12),min=lo-pad,max=hi+pad;
 const X=i=>L+i*(W-L-R)/Math.max(1,points.length-1),Y=v=>T+(max-v)/(max-min)*(H-T-B);
 let segments=[],line=[];points.forEach((p,i)=>{if(p.mid===null){if(line.length)segments.push(line);line=[]}else line.push(X(i)+","+Y(p.mid))});if(line.length)segments.push(line);
 const last=ok.at(-1),ticks=[...new Set([0,Math.floor((points.length-1)/2),points.length-1])];
 return `<svg class="chartsvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="স্থির ঝুড়ির তালিকাভুক্ত খরচ"><title>ঢাকার স্থির ঝুড়ি; তথ্য না থাকলে ফাঁক</title>${[0,.5,1].map(f=>{let v=min+(max-min)*f,y=Y(v);return `<line class="gridline" x1="${L}" x2="${W-R}" y1="${y}" y2="${y}"/><text class="axis" x="${L-4}" y="${y+4}" text-anchor="end">৳${bn(Math.round(v))}</text>`}).join("")}${segments.map(s=>`<polyline class="chartline" points="${s.join(" ")}"/>`).join("")}${points.map((p,i)=>p.mid===null?"":`<line x1="${X(i)}" x2="${X(i)}" y1="${Y(p.low)}" y2="${Y(p.high)}" stroke="currentColor" opacity=".4"/><circle class="chartdot" cx="${X(i)}" cy="${Y(p.mid)}" r="3"><title>${p.date}: ৳${p.low}–${p.high}</title></circle>`).join("")}${ticks.map(i=>`<text class="axis" x="${X(i)}" y="${H-8}" text-anchor="middle">${bn(points[i].date.slice(5))}</text>`).join("")}</svg><p class="sub">সর্বশেষ পূর্ণ ঝুড়ি (${bn(last.date)}): <b>৳${bn(last.low)}–${bn(last.high)}</b> • ${bn(ok.length)}/${bn(points.length)} দিনের দর • ফাঁক = তথ্য নেই।</p>`;
}
return {basketChart,BASKET,valid,mid,pct,dayNum,snapList,observation,windowFor,compare,basketSeries,scope,offerState,offerComparable}
});
