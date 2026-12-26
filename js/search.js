/* BazarDam search: Bangla + English + Banglish (romanized), aliases, fuzzy.
   window.BDSearch.search(items, query) -> ranked items (best first)
   window.BDSearch.highlight(text, query) -> HTML with <mark> around literal match */
(function(){
"use strict";
/* ---------- normalization ---------- */
const BN_DIGITS={"০":"0","১":"1","২":"2","৩":"3","৪":"4","৫":"5","৬":"6","৭":"7","৮":"8","৯":"9"};
function norm(s){
  return String(s||"").toLowerCase()
    .replace(/[০-৯]/g,d=>BN_DIGITS[d])
    .replace(/[‌‍]/g,"")                 /* ZWNJ/ZWJ */
    .replace(/য়/g,"য").replace(/ড়/g,"ড").replace(/ঢ়/g,"ঢ")
    .replace(/[àáâä]/g,"a").replace(/[èéêë]/g,"e").replace(/[ìíîï]/g,"i")
    .replace(/[òóôö]/g,"o").replace(/[ùúûü]/g,"u")
    .replace(/[^a-z0-9\u0980-\u09FF]+/g," ")
    .trim().replace(/\s+/g," ");
}
/* roman spelling fold: peyaj/peaj/piyaj, shobji/sobji, mach/mas, tel/tail... */
function fold(w){
  return w
    .replace(/chh/g,"ch").replace(/sh/g,"s").replace(/zh/g,"j")
    .replace(/ph/g,"f").replace(/bh/g,"v").replace(/gh/g,"g")
    .replace(/kh/g,"k").replace(/th/g,"t").replace(/dh/g,"d")
    .replace(/jh/g,"j").replace(/ch/g,"c")
    .replace(/ee/g,"i").replace(/oo/g,"u").replace(/aa/g,"a")
    .replace(/iy/g,"e").replace(/ey/g,"e").replace(/ay/g,"e")
    .replace(/y/g,"i")
    .replace(/(.)\1+/g,"$1");
}
const tokens=s=>norm(s).split(" ").filter(Boolean);

/* ---------- Bangla -> roman transliteration (variant-generating) ---------- */
const CONS={"ক":"k","খ":"kh","গ":"g","ঘ":"gh","ঙ":"ng","চ":"ch","ছ":"chh","জ":"j","ঝ":"jh","ঞ":"n",
"ট":"t","ঠ":"th","ড":"d","ঢ":"dh","ণ":"n","ত":"t","থ":"th","দ":"d","ধ":"dh","ন":"n",
"প":"p","ফ":"f","ব":"b","ভ":"bh","ম":"m","য":"j","র":"r","ল":"l","শ":"sh","ষ":"sh","স":"s",
"হ":"h","ড়":"r","ঢ়":"rh","য়":"y","ৎ":"t","ং":"ng","ঃ":"h","ঁ":"n"};
const VOW={"অ":"o","আ":"a","ই":"i","ঈ":"i","উ":"u","ঊ":"u","ঋ":"ri","এ":"e","ঐ":"oi","ও":"o","ঔ":"ou"};
const SIGN={"া":"a","ি":"i","ী":"i","ু":"u","ূ":"u","ৃ":"ri","ে":"e","ৈ":"oi","ো":"o","ৌ":"ou"};
function romanVariants(word){
  /* returns a few roman spellings: inherent vowel dropped / o / a */
  const chars=[...word], outs=new Set();
  for(const inherent of ["","o","a"]){
    let out="",i=0;
    while(i<chars.length){
      const c=chars[i],next=chars[i+1];
      if(CONS[c]!==undefined){
        out+=CONS[c];
        if(next==="্"){i+=2;continue}                    /* hasanta: no vowel */
        if(SIGN[next]!==undefined){out+=SIGN[next];i+=2;continue}
        if(i<chars.length-1)out+=inherent;                /* medial inherent */
        i++;continue;
      }
      if(VOW[c]!==undefined){out+=VOW[c];i++;continue}
      if(SIGN[c]!==undefined){out+=SIGN[c];i++;continue}
      if(/[0-9]/.test(c))out+=c;
      i++;
    }
    if(out)outs.add(out);
  }
  return [...outs];
}

/* ---------- synonym groups: banglish <-> english <-> bangla core words ---------- */
const SYN=[
 ["chal","rice","চাল"],["dal","lentil","lentils","ডাল"],["tel","oil","তেল"],
 ["dim","egg","eggs","ডিম"],["alu","potato","আলু"],["peyaj","peaj","piyaj","onion","পেঁয়াজ"],
 ["rosun","roshun","garlic","রসুন"],["ada","ginger","আদা"],["holud","turmeric","হলুদ"],
 ["morich","moric","chilli","chili","pepper","মরিচ"],["jira","cumin","জিরা"],
 ["dhonia","dhone","coriander","ধনিয়া","ধনে"],["elach","elachi","cardamom","এলাচ"],
 ["daruchini","cinnamon","দারুচিনি"],["lobongo","cloves","clove","লবঙ্গ"],
 ["tej pata","tej pata","bay leaf","তেজপাতা"],["mach","mas","fish","মাছ"],
 ["mangsho","mangso","meat","মাংস"],["murgi","murgir","chicken","মুরগি"],
 ["goru","gorur","beef","cow","গরু"],["khasi","khasir","mutton","goat","খাসি"],
 ["dudh","milk","দুধ"],["doi","yogurt","yoghurt","curd","দই"],
 ["chini","sugar","চিনি"],["lobon","salt","লবণ"],["ata","flour","আটা"],
 ["moyda","maida","ময়দা"],["shobji","sobji","vegetable","vegetables","veggie","সবজি"],
 ["fol","fruit","fruits","ফল"],["moshla","mosla","masala","spice","spices","মসলা"],
 ["saban","soap","সাবান"],["shampoo","শ্যাম্পু"],["toothpaste","টুথপেস্ট"],
 ["detergent","ডিটারজেন্ট"],["biscuit","biscuits","cookie","cookies","বিস্কুট"],
 ["noodles","noodle","নুডলস"],["cha","tea","চা"],["coffee","কফি"],
 ["modhu","honey","মধু"],["ghee","ghi","ঘি"],["makhon","butter","মাখন"],
 ["lebu","lemon","lime","লেবু"],["kola","banana","কলা"],["apel","apple","আপেল"],
 ["komola","orange","malta","কমলা","মাল্টা"],["peyara","guava","পেয়ারা"],
 ["pepe","papaya","পেঁপে"],["anaros","pineapple","আনারস"],
 ["dalim","pomegranate","ডালিম"],["angur","grapes","grape","আঙুর"],
 ["khejur","dates","date","খেজুর"],["begun","brinjal","eggplant","aubergine","বেগুন"],
 ["shosa","sosa","cucumber","শসা"],["gajor","carrot","গাজর"],
 ["fulkopi","cauliflower","ফুলকপি"],["badhakopi","cabbage","বাঁধাকপি"],
 ["lau","gourd","লাউ"],["korola","bitter","করলা"],["jhinga","ঝিঙা"],
 ["mula","radish","মুলা"],["shim","bean","beans","শিম"],["borboti","বরবটি"],
 ["potol","পটল"],["tomato","টমেটো"],["capsicum","ক্যাপসিকাম"],
 ["mushroom","মাশরুম"],["chingri","prawn","shrimp","চিংড়ি"],
 ["ilisha","ilish","hilsa","ইলিশ"],["rui","rohu","রুই"],["katla","কাতলা"],
 ["pangas","পাঙ্গাস"],["soyabin","soybean","soya","সয়াবিন"],
 ["sorisha","sorishar","mustard","সরিষা"],["chola","chickpea","chickpeas","ছোলা"],
 ["mosur","masur","মসুর"],["mug","mung","মুগ"],["khesari","খেসারি"],
 ["chira","flattened","চিড়া"],["muri","puffed","মুড়ি"],["suji","semolina","সুজি"],
 ["semai","vermicelli","সেমাই"],["pasta","পাস্তা"],["oats","ওটস"],
 ["badam","nuts","nut","বাদাম"],["kaju","cashew","কাজু"],
 ["kathbadam","almonds","almond","কাঠবাদাম"],["akhrot","walnuts","walnut","আখরোট"],
 ["pesta","pistachio","পেস্তা"],["kishmish","raisins","raisin","কিশমিশ"],
 ["narkel","coconut","নারকেল"],["tetul","tamarind","তেঁতুল"],
 ["posto","poppy","পোস্ত"],["til","sesame","তিল"],["chia","চিয়া"],
 ["ponir","paneer","পনির"],["cheese","চিজ"],["cream","ক্রিম"],
 ["hans","duck","হাঁস"],["keema","kima","mince","কিমা"],["vuri","tripe","ভুঁড়ি"],
 ["kolija","liver","কলিজা"],["deshi","desi","local","native","দেশি"],
 ["amdani","imported","আমদানি"],["khola","loose","খোলা"],["packet","packaged","প্যাকেট"],
 ["gura","powder","গুঁড়া"],["shukna","sukna","dried","dry","শুকনা"],
 ["kacha","green","raw","কাঁচা"],["paka","ripe","পাকা"],["misti","sweet","মিষ্টি"],
 ["tok","sour","plain","টক"],["lal","red","লাল"],["boro","big","bold","বড়"],
 ["choto","small","ছোট"],["majhari","medium","মাঝারি"],["mota","coarse","মোটা"],
 ["lal cha","lal cha"],["ghoroya","household","home","ঘরোয়া"],
 ["packetjat","packaged","প্যাকেটজাত"],["onnanno","other","others","অন্যান্য"],
 ["handwash","hand wash","হ্যান্ডওয়াশ"],["tissue","টিস্যু"],
 ["cleaner","ক্লিনার"],["sauce","sos","সস"],["ketchup","কেচাপ"],
 ["juice","jus","drink","জুস"],["paratha","porota","পরোটা"],
 ["nuggets","nugget","নাগেটস"],["sausage","সসেজ"],["bun","বান"],
 ["tuna","টুনা"],["tofu","টফু"],["yeast","ইস্ট"],["vinegar","ভিনেগার"],
 ["mayonnaise","মেয়নেজ"],["kasundi","কাসুন্দি"],["honey","মধু"]
];
const SYN_MAP=new Map();
for(const g of SYN)for(const w of g){
  const k=norm(w);
  if(!SYN_MAP.has(k))SYN_MAP.set(k,new Set());
  for(const x of g)SYN_MAP.get(k).add(norm(x));
}
const CAT_ALIAS={
 "chal-dal":["chal","dal","rice","lentil","চাল","ডাল","চাল-ডাল"],
 "tel-chini":["tel","chini","oil","sugar","তেল","চিনি","তেল-চিনি"],
 "sobji":["sobji","shobji","vegetable","vegetables","সবজি"],
 "mach-mangsho":["mach","mangsho","fish","meat","মাছ","মাংস","মাছ-মাংস"],
 "dim-dudh":["dim","dudh","egg","milk","dairy","ডিম","দুধ","ডিম-দুধ"],
 "mosla":["mosla","moshla","spice","spices","masala","মসলা"],
 "fol":["fol","fruit","fruits","ফল"],
 "packaged":["packaged","packet","packetjat","প্যাকেটজাত","প্যাকেট"],
 "household":["household","ghoroya","home","ঘরোয়া"],
 "onnanno":["onnanno","other","অন্যান্য"]
};

/* ---------- per-item index (built lazily, cached by slug) ---------- */
const indexCache=new Map();
function itemIndex(i){
  if(indexCache.has(i.slug))return indexCache.get(i.slug);
  const words=new Set(),phrases=new Set();
  const addPhrase=s=>{const n=norm(s);if(n){phrases.add(n);n.split(" ").forEach(w=>words.add(w))}};
  addPhrase(i.name_bn);addPhrase(i.name_en);addPhrase(i.slug.replace(/-/g," "));
  if(i.supershop&&i.supershop.shop)addPhrase(i.supershop.shop);
  /* romanizations of every Bangla word in the name */
  for(const w of tokens(i.name_bn))
    if(/[\u0980-\u09FF]/.test(w))romanVariants(w).forEach(v=>words.add(v));
  /* synonyms of every indexed word/phrase */
  for(const w of [...words,...phrases]){
    const syn=SYN_MAP.get(w);
    if(syn)syn.forEach(s=>{phrases.add(s);s.split(" ").forEach(x=>words.add(x))});
  }
  /* category aliases (lower weight handled by caller via catWords) */
  const catWords=new Set();
  (CAT_ALIAS[i.category]||[]).forEach(a=>{catWords.add(norm(a));
    norm(a).split(" ").forEach(x=>catWords.add(x))});
  const namePhrases=new Set([norm(i.name_bn),norm(i.name_en),norm(i.slug.replace(/-/g," "))]);
  const idx={words,phrases,namePhrases,catWords,
    folded:new Set([...words].map(fold)),
    catFolded:new Set([...catWords].map(fold))};
  indexCache.set(i.slug,idx);
  return idx;
}

/* ---------- fuzzy ---------- */
function editDist(a,b,cap){
  if(Math.abs(a.length-b.length)>cap)return cap+1;
  let prev=Array.from({length:b.length+1},(_,j)=>j);
  for(let i=1;i<=a.length;i++){
    const cur=[i];let best=i;
    for(let j=1;j<=b.length;j++){
      cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));
      if(cur[j]<best)best=cur[j];
    }
    if(best>cap)return cap+1;
    prev=cur;
  }
  return prev[b.length];
}
const CAT_QUERY=new Set();
for(const k in CAT_ALIAS)CAT_ALIAS[k].forEach(a=>CAT_QUERY.add(norm(a)));
function wordScore(q,idx){
  /* {strict, fuzzy}: strict = exact/fold/prefix/substring/category-name;
     fuzzy = typo tolerance, only used when nothing strict matches */
  if(idx.words.has(q))return{strict:100,fuzzy:0};
  const fq=fold(q);
  if(idx.folded.has(fq))return{strict:92,fuzzy:0};
  let best=0;
  for(const w of idx.words){
    if(w.length>=2&&q.length>=2){
      if(w.startsWith(q)||(q.length>=3&&q.startsWith(w)))best=Math.max(best,78);
      else if(q.length>=4&&w.includes(q))best=Math.max(best,64);
    }
  }
  if(best)return{strict:best,fuzzy:0};
  for(const w of idx.folded){
    if(w.length>=2&&fq.length>=2&&w.startsWith(fq))return{strict:72,fuzzy:0};
  }
  /* category match only when the query IS a category name (shobji, mosla...) */
  if(CAT_QUERY.has(q)&&(idx.catWords.has(q)||idx.catFolded.has(fq)))
    return{strict:30,fuzzy:0};
  const cap=q.length<=4?1:q.length<=7?2:3;
  for(const w of idx.words){
    if(w[0]!==q[0]||Math.abs(w.length-q.length)>cap)continue;
    const d=editDist(q,w,cap);
    if(d<=cap)best=Math.max(best,58-d*8);
  }
  if(!best)for(const w of idx.folded){
    if(w[0]!==fq[0]||Math.abs(w.length-fq.length)>cap)continue;
    const d=editDist(fq,w,cap);
    if(d<=cap)best=Math.max(best,52-d*8);
  }
  return{strict:0,fuzzy:best};
}
/* everyday staples first when scores tie (chal -> miniket, dim -> farm eggs) */
const PRIORITY={"fine-rice-miniket":30,"onion-local":30,"potato":30,"farm-eggs":30,
 "broiler-chicken":28,"soybean-oil-loose":28,"red-lentils-medium-grain":24,"sugar":24,
 "iodised-salt-packaged":22,"garlic-local":22,"ginger-local":20,"green-chilli":20,
 "medium-rice-paijam":18,"wheat-flour-atta-packaged":18,"liquid-milk":18,"tomato":18,
 "rohu-rui-fish":16,"beef":16,"mutton-goat-meat":14,"banana-sagor":14,"lemon":12,
 "turmeric-local":12,"cumin":12,"mustard-oil":12,"hilsa":12,"tilapia-fish":12};
function nameBonus(i,qTokens){
  /* query word is the product's own name (not a synonym/variant):
     "dim" -> ডিম (ফার্ম) must beat নুডলস (egg stick) */
  const bn=tokens(i.name_bn),en=tokens(i.name_en),slug=i.slug.split("-");
  const romanFirst=bn.length?romanVariants(bn[0]).map(fold):[];
  const romanAll=bn.flatMap(w=>romanVariants(w).map(fold));
  const sing=w=>w.replace(/s$/,"");
  let best=0;
  for(const t of qTokens){
    const ft=fold(t),st=sing(t);
    if(bn[0]===t||sing(en[0]||"")===st||sing(slug[0]||"")===st||romanFirst.includes(ft))best=Math.max(best,70);
    else if(bn.includes(t)||en.map(sing).includes(st)||slug.map(sing).includes(st)||romanAll.includes(ft))best=Math.max(best,42);
  }
  return best;
}
function search(items,query){
  const q=norm(query);
  if(!q)return items.slice();
  const qTokens=q.split(" ").filter(Boolean);
  /* expand query tokens with synonyms (peyaj -> onion etc.), but a synonym
     match scores less than the word the user actually typed */
  const expanded=qTokens.map(t=>{
    const alts=[[t,1]];
    const syn=SYN_MAP.get(t);
    if(syn)syn.forEach(s=>s.split(" ").forEach(x=>{if(x!==t)alts.push([x,0.8])}));
    return alts;
  });
  const strictList=[],fuzzyList=[];
  items.forEach((i,order)=>{
    const idx=itemIndex(i);
    let sTotal=0,fTotal=0,sOk=true,fOk=true;
    for(const alts of expanded){
      let bs=0,bf=0;
      for(const [a,w] of alts){const r=wordScore(a,idx);
        bs=Math.max(bs,r.strict*w);bf=Math.max(bf,(r.strict||r.fuzzy)*w)}
      if(!bs)sOk=false; if(!bf)fOk=false;
      sTotal+=bs;fTotal+=bf;
    }
    let bonus=nameBonus(i,qTokens)+(PRIORITY[i.slug]||0);
    if(idx.namePhrases.has(q))bonus+=60;
    else if(idx.phrases.has(q))bonus+=28;
    else for(const p of idx.namePhrases)if(p.startsWith(q+" ")||p.includes(" "+q+" ")||p.endsWith(" "+q)){bonus+=35;break}
    const catKeep=qTokens.some(t=>(CAT_ALIAS[i.category]||[]).map(norm).includes(t));
    if(catKeep&&qTokens.length===1)bonus+=55;
    if(sOk)strictList.push({i,total:sTotal+bonus,order,catKeep});
    else if(fOk)fuzzyList.push({i,total:fTotal+bonus,order});
  });
  let list=strictList.length?strictList:fuzzyList;
  /* if exact-name matches exist, drop weak prefix/substring noise
     (keep category matches so "dim" still shows ডিম-দুধ items) */
  if(strictList.length&&qTokens.length===1){
    const top=Math.max(...strictList.map(s=>s.total));
    if(top>=92)list=strictList.filter(s=>s.total>=Math.max(92,top-85)||s.catKeep);
  }
  list.sort((a,b)=>b.total-a.total||a.order-b.order);
  return list.map(s=>s.i);
}

/* ---------- highlight literal match in displayed text ---------- */
function esc(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function highlight(text,query){
  const q=norm(query);if(!q)return esc(text);
  const hay=norm(text);
  const at=hay.indexOf(q.split(" ")[0]);
  if(at<0)return esc(text);
  /* norm() may shift offsets only via punctuation->space (same length class);
     fall back to case-insensitive raw search for exact slicing */
  const raw=String(text);
  const rawTok=String(query).trim().toLowerCase().split(/\s+/)[0];
  let rawAt=raw.toLowerCase().indexOf(rawTok),len=rawTok.length;
  if(rawAt<0){rawAt=raw.toLowerCase().indexOf(q.split(" ")[0]);len=q.split(" ")[0].length}
  if(rawAt<0)return esc(text);
  return esc(raw.slice(0,rawAt))+"<mark>"+esc(raw.slice(rawAt,rawAt+len))+"</mark>"+esc(raw.slice(rawAt+len));
}
window.BDSearch={search,highlight,norm,_index:itemIndex,_roman:romanVariants};
})();
