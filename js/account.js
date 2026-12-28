/* BazarDam Phase C: account sync + admin panel.
   Supabase Auth (email + password) against the same project as
   bazardam_reports. Synced state lives in bazardam_user_state (RLS:
   own row only; admins may read/adjust points). Merge rule on login:
   watchlist = union; bazar list = union of items with qty =
   max(local, remote) per item; points / my_reports = max(local, remote).
   Nothing is ever summed, so logging in again can never double counts.
   Logout keeps all local data. Admin = a row in bazardam_admins
   (inserted only by Muse/service role — nobody can self-promote);
   admin actions run through RLS policies, never the anon key alone.
   Notifications stay honest: permission + on-open alerts only
   ("site khulle alert"); there is no server push sender, so no
   background push is claimed. notify_opt_in is stored for the future. */
(function(){
"use strict";
const BN=n=>String(n).replace(/\d/g,d=>"০১২৩৪৫৬৭৮৯"[d]);
const esc=s=>String(s==null?"":s).replace(/[&<>\"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const SKEY="bd_session";
let session=null,isAdmin=false,adminChecked=false,syncing=false,pushTimer=null;

function cfg(){return window.BD_SUPABASE||null}
function loadSession(){try{const v=JSON.parse(localStorage.getItem(SKEY)||"null");
  if(v&&v.access_token&&v.user&&v.user.id)return v}catch(e){}return null}
function saveSession(v){session=v;
  try{if(v)localStorage.setItem(SKEY,JSON.stringify(v));
      else localStorage.removeItem(SKEY)}catch(e){}}
function user(){return session?session.user:null}
function userId(){return session?session.user.id:null}
function email(){return session?(session.user.email||""):""}

/* ---- local state (same keys app.js / watch.js / list.js use) ---- */
function localState(){
  let watch=[],list=[];
  try{watch=JSON.parse(localStorage.getItem("bd_watchlist")||"[]")}catch(e){}
  try{list=JSON.parse(localStorage.getItem("bd_bazar_list")||"[]")}catch(e){}
  return {watchlist:Array.isArray(watch)?watch.filter(s=>typeof s==="string"):[],
    bazar_list:Array.isArray(list)?list.filter(x=>x&&typeof x.slug==="string"&&+x.qty>0)
      .map(x=>({slug:x.slug,qty:+x.qty})):[],
    points:+localStorage.getItem("bd_points")||0,
    my_reports:+localStorage.getItem("bd_myreports")||0,
    notify_opt_in:("Notification"in window)&&Notification.permission==="granted"}}
function writeLocal(st){
  try{localStorage.setItem("bd_watchlist",JSON.stringify(st.watchlist));
      localStorage.setItem("bd_bazar_list",JSON.stringify(st.bazar_list));
      localStorage.setItem("bd_points",String(st.points));
      localStorage.setItem("bd_myreports",String(st.my_reports))}catch(e){}
  if(window.BDWatch)BDWatch.paint();
  if(window.BDList)BDList.paint();
  document.dispatchEvent(new CustomEvent("bd-account-synced",{detail:{state:st}}))}

/* Merge local + remote. Pure + exported for tests. Never sums. */
function mergeState(local,remote){
  const watch=[...new Set([...(local.watchlist||[]),...(remote.watchlist||[])])];
  const bySlug={};
  (remote.bazar_list||[]).forEach(x=>{if(x&&x.slug)bySlug[x.slug]=+x.qty||0});
  (local.bazar_list||[]).forEach(x=>{if(x&&x.slug)
    bySlug[x.slug]=Math.max(bySlug[x.slug]||0,+x.qty||0)});
  const list=Object.keys(bySlug).filter(s=>bySlug[s]>0)
    .map(s=>({slug:s,qty:bySlug[s]}));
  return {watchlist:watch,bazar_list:list,
    points:Math.max(+local.points||0,+remote.points||0),
    my_reports:Math.max(+local.my_reports||0,+remote.my_reports||0),
    notify_opt_in:!!(local.notify_opt_in||remote.notify_opt_in)}}

/* ---- Supabase REST / Auth (fetch only, no SDK) ---- */
async function authFetch(path,opts){
  const c=cfg();if(!c)throw new Error("no-config");
  const r=await fetch(c.url+"/auth/v1/"+path,{...(opts||{}),
    headers:{apikey:c.publishableKey,"Content-Type":"application/json",
      ...((opts&&opts.headers)||{})}});
  const body=r.status===204?null:await r.json().catch(()=>null);
  if(!r.ok)throw new Error((body&&(body.msg||body.message||body.error_description))||("HTTP "+r.status));
  return body}
async function rest(path,opts){
  const c=cfg();if(!c)throw new Error("no-config");
  const tok=session?session.access_token:c.publishableKey;
  const r=await fetch(c.url+"/rest/v1/"+path,{...(opts||{}),
    headers:{apikey:c.publishableKey,Authorization:"Bearer "+tok,
      "Content-Type":"application/json",...((opts&&opts.headers)||{})}});
  if(r.status===401&&session){ /* expired: one refresh, then retry once */
    if(await refresh())return rest(path,opts);
    saveSession(null);isAdmin=false;adminChecked=false;renderAccount()}
  const body=r.status===204?null:await r.json().catch(()=>null);
  if(!r.ok)throw new Error((body&&(body.message||body.hint))||("HTTP "+r.status));
  return body}
function adoptSession(body){
  if(!body||!body.access_token)return null;
  const s={access_token:body.access_token,refresh_token:body.refresh_token,
    expires_at:body.expires_at||(Math.floor(Date.now()/1000)+(body.expires_in||3600)),
    user:{id:body.user.id,email:body.user.email||""}};
  saveSession(s);return s}
async function refresh(){
  if(!session||!session.refresh_token)return false;
  try{const b=await authFetch("token?grant_type=refresh_token",
    {method:"POST",body:JSON.stringify({refresh_token:session.refresh_token})});
    return !!adoptSession(b)}catch(e){return false}}
async function ensureFresh(){
  if(session&&session.expires_at&&session.expires_at<Math.floor(Date.now()/1000)+60)
    await refresh()}

/* ---- sync ---- */
async function pullRemote(){
  const rows=await rest("bazardam_user_state?select=*&user_id=eq."+userId());
  return rows&&rows.length?rows[0]:null}
async function pushState(st){
  if(!session)return;
  const row={user_id:userId(),watchlist:st.watchlist,bazar_list:st.bazar_list,
    points:st.points,my_reports:st.my_reports,
    notify_opt_in:!!st.notify_opt_in,updated_at:new Date().toISOString()};
  await rest("bazardam_user_state?on_conflict=user_id",{method:"POST",
    headers:{Prefer:"resolution=merge-duplicates,return=minimal"},
    body:JSON.stringify(row)})}
async function syncNow(){
  if(!session||syncing)return null;
  syncing=true;
  try{await ensureFresh();
    const remote=await pullRemote();
    const merged=mergeState(localState(),remote||{});
    writeLocal(merged);
    await pushState(merged);
    return merged}
  finally{syncing=false}}
function pushSoon(){
  if(!session)return;
  clearTimeout(pushTimer);
  pushTimer=setTimeout(()=>{pushState(localState()).catch(()=>{})},800)}
async function checkAdmin(){
  isAdmin=false;adminChecked=true;
  if(!session)return false;
  try{const rows=await rest("bazardam_admins?select=user_id&user_id=eq."+userId());
    isAdmin=!!(rows&&rows.length)}catch(e){isAdmin=false}
  return isAdmin}

/* ---- auth actions ---- */
async function signUp(em,pw){
  if(typeof pw!=="string"||pw.length<8)throw new Error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
  const b=await authFetch("signup",{method:"POST",
    body:JSON.stringify({email:em,password:pw})});
  if(b&&b.access_token){adoptSession(b);await afterLogin();return {session:true}}
  /* project currently auto-confirms; if that ever changes, say so honestly */
  return {session:false,needsConfirm:true}}
async function signIn(em,pw){
  const b=await authFetch("token?grant_type=password",{method:"POST",
    body:JSON.stringify({email:em,password:pw})});
  adoptSession(b);await afterLogin();return {session:true}}
async function signOut(){
  const tok=session?session.access_token:null;
  saveSession(null);isAdmin=false;adminChecked=false;
  if(tok){const c=cfg();
    try{await fetch(c.url+"/auth/v1/logout",{method:"POST",
      headers:{apikey:c.publishableKey,Authorization:"Bearer "+tok}})}catch(e){}}
  renderAccount();renderAdmin()}
async function recover(em){
  await authFetch("recover?redirect_to="+
    encodeURIComponent(location.origin+"/#profile"),
    {method:"POST",body:JSON.stringify({email:em})})}
async function setPassword(pw){
  if(typeof pw!=="string"||pw.length<8)throw new Error("পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।");
  const c=cfg();
  const r=await fetch(c.url+"/auth/v1/user",{method:"PUT",
    headers:{apikey:c.publishableKey,Authorization:"Bearer "+session.access_token,
      "Content-Type":"application/json"},
    body:JSON.stringify({password:pw})});
  if(!r.ok){const b=await r.json().catch(()=>null);
    throw new Error((b&&(b.msg||b.message))||("HTTP "+r.status))}}
async function afterLogin(){
  await syncNow().catch(()=>{});
  await checkAdmin();
  renderAccount();renderAdmin()}

/* Recovery / confirmation links land with tokens in the hash. */
let recoveryPending=false;
function consumeHashTokens(){
  if(!location.hash||location.hash.indexOf("access_token=")<0)return false;
  const p=new URLSearchParams(location.hash.slice(1));
  const tok=p.get("access_token");if(!tok)return false;
  saveSession({access_token:tok,refresh_token:p.get("refresh_token")||"",
    expires_at:Math.floor(Date.now()/1000)+(+p.get("expires_in")||3600),
    user:{id:"",email:""}});
  recoveryPending=p.get("type")==="recovery";
  history.replaceState(null,"",location.pathname+"#profile");
  // replaceState does not fire hashchange; open the reset form explicitly.
  if(typeof window.show==="function")window.show("profile");
  /* fill user id/email, then sync */
  const c=cfg();
  fetch(c.url+"/auth/v1/user",{headers:{apikey:c.publishableKey,
    Authorization:"Bearer "+tok}})
    .then(r=>r.json()).then(u=>{
      if(u&&u.id){session.user={id:u.id,email:u.email||""};saveSession(session);
        afterLogin()}}).catch(()=>{});
  return true}

/* ---- profile account UI ---- */
function authErrorBn(msg){
  const m=String(msg||"");
  if(/invalid login credentials/i.test(m))return "ইমেইল বা পাসওয়ার্ড মেলেনি। আবার চেষ্টা করুন।";
  if(/already registered|already exists/i.test(m))return "এই ইমেইলে আগেই অ্যাকাউন্ট আছে — লগইন করুন।";
  if(/password/i.test(m)&&/6|8|short|least/i.test(m))return "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে।";
  if(/valid email|invalid.*email/i.test(m))return "সঠিক ইমেইল ঠিকানা দিন।";
  if(/rate limit|too many/i.test(m))return "অনেকবার চেষ্টা হয়েছে — কিছুক্ষণ পরে আবার চেষ্টা করুন।";
  return "কাজটা হয়নি ("+esc(m)+")। আবার চেষ্টা করুন।"}
function renderAccount(){
  const box=document.getElementById("accountBox");if(!box)return;
  if(session&&session.user.id){
    const st=localState();
    box.innerHTML=`<h3>👤 আমার অ্যাকাউন্ট</h3>
     <p>লগইন করা: <b>${esc(email())}</b>${isAdmin?' <span class="badge verified">অ্যাডমিন</span>':""}</p>
     <p class="sub">ওয়াচলিস্ট (${BN(st.watchlist.length)}টি), বাজার লিস্ট (${BN(st.bazar_list.length)}টি) আর পয়েন্ট (${BN(st.points)}) এই অ্যাকাউন্টে সিঙ্ক হয় — অন্য ফোন/ব্রাউজারে একই ইমেইলে লগইন করলেই পেয়ে যাবেন। লগআউট করলেও এই ফোনের ডেটা মুছবে না।</p>
     <div id="accountMsg"></div>
     ${recoveryPending?`<form id="newPwForm" class="authform">
       <label>নতুন পাসওয়ার্ড<input id="newPw" type="password" required minlength="8" autocomplete="new-password"></label>
       <button class="primary" type="submit">পাসওয়ার্ড বসান</button></form>`:""}
     <div class="listactions">
       <button class="primary" type="button" id="syncNowBtn">↻ এখনই সিঙ্ক করুন</button>
       <button type="button" id="signOutBtn">লগআউট</button>
     </div>
     ${isAdmin?`<button type="button" class="profilelink" data-goto="admin"><span>🛡️ অ্যাডমিন প্যানেল — রিপোর্ট যাচাই</span><span class="go">খুলুন ›</span></button>`:""}`;
    document.getElementById("signOutBtn").onclick=async()=>{
      await signOut();
      const m=document.getElementById("accountMsg");
      if(m)m.innerHTML=`<div class="note">লগআউট হয়েছে। এই ফোনের ওয়াচলিস্ট, লিস্ট আর পয়েন্ট রয়ে গেছে।</div>`};
    document.getElementById("syncNowBtn").onclick=async e=>{
      e.target.disabled=true;
      const m=document.getElementById("accountMsg");
      try{await syncNow();renderAccount();
        const m2=document.getElementById("accountMsg");
        if(m2)m2.innerHTML=`<div class="note">✅ সিঙ্ক হয়েছে।</div>`}
      catch(err){if(m)m.innerHTML=`<div class="note">সিঙ্ক হয়নি — ইন্টারনেট চেক করে আবার চেষ্টা করুন।</div>`;
        e.target.disabled=false}};
    const np=document.getElementById("newPwForm");
    if(np)np.onsubmit=async e=>{e.preventDefault();
      try{await setPassword(document.getElementById("newPw").value);
        recoveryPending=false;renderAccount();
        const m=document.getElementById("accountMsg");
        if(m)m.innerHTML=`<div class="note">✅ নতুন পাসওয়ার্ড বসেছে।</div>`}
      catch(err){const m=document.getElementById("accountMsg");
        if(m)m.innerHTML=`<div class="note">${authErrorBn(err.message)}</div>`}};
    return}
  box.innerHTML=`<h3>👤 অ্যাকাউন্ট (ঐচ্ছিক)</h3>
   <p class="sub">অ্যাকাউন্ট খুললে ওয়াচলিস্ট, বাজার লিস্ট আর পয়েন্ট অন্য ফোন/ব্রাউজারেও সিঙ্ক হবে। অ্যাকাউন্ট ছাড়াও সব চলবে — তখন ডেটা শুধু এই ফোনেই থাকে। প্রথম লগইনে এই ফোনের ডেটা আর অ্যাকাউন্টের ডেটা মিলিয়ে নেওয়া হয় (কিছু হারায় না, দ্বিগুণও হয় না)।</p>
   <form id="authForm" class="authform">
    <label>ইমেইল<input id="authEmail" type="email" required autocomplete="email" placeholder="you@example.com"></label>
    <label>পাসওয়ার্ড<input id="authPw" type="password" required autocomplete="current-password" placeholder="নতুন অ্যাকাউন্ট: কমপক্ষে ৮ অক্ষর"></label>
    <div id="accountMsg"></div>
    <div class="listactions">
      <button class="primary" type="submit" id="signInBtn">লগইন করুন</button>
      <button type="button" id="signUpBtn">নতুন অ্যাকাউন্ট খুলুন</button>
    </div>
    <button type="button" class="linkbtn" id="recoverBtn">পাসওয়ার্ড ভুলে গেছেন?</button>
   </form>`;
  const msg=t=>{const m=document.getElementById("accountMsg");
    if(m)m.innerHTML=t?`<div class="note">${t}</div>`:""};
  const creds=()=>({em:document.getElementById("authEmail").value.trim(),
    pw:document.getElementById("authPw").value});
  document.getElementById("authForm").onsubmit=async e=>{
    e.preventDefault();const{em,pw}=creds();msg("লগইন হচ্ছে...");
    try{await signIn(em,pw);msg("")}
    catch(err){msg(authErrorBn(err.message))}};
  document.getElementById("signUpBtn").onclick=async()=>{
    const{em,pw}=creds();
    if(!em||pw.length<8){msg("ইমেইল দিন আর কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন।");return}
    msg("অ্যাকাউন্ট খোলা হচ্ছে...");
    try{const r=await signUp(em,pw);
      if(r.needsConfirm)msg("অ্যাকাউন্ট খুলেছে — ইমেইলে পাঠানো লিংকে ক্লিক করে নিশ্চিত করুন, তারপর লগইন করুন।");
      else msg("")}
    catch(err){msg(authErrorBn(err.message))}};
  document.getElementById("recoverBtn").onclick=async()=>{
    const{em}=creds();
    if(!em){msg("আগে ইমেইলটা লিখুন, তারপর এই বাটনে চাপুন।");return}
    try{await recover(em);
      msg("পাসওয়ার্ড বদলানোর লিংক ইমেইলে পাঠানো হয়েছে (আসতে দেরি হতে পারে)। লিংকে ক্লিক করলে এখানেই নতুন পাসওয়ার্ড বসাতে পারবেন।")}
    catch(err){msg(authErrorBn(err.message))}}}

/* ---- admin panel ---- */
const bnDate=s=>{if(!s)return"";const d=String(s).slice(0,10).split("-");
  return d.length===3?BN(d[2])+"/"+BN(d[1])+"/"+BN(d[0]):BN(s)};
function statusBn(s){return s==="approved"?"✅ যাচাই করা":
  s==="rejected"?"🚫 বাতিল":"⏳ যাচাই বাকি"}
async function renderAdmin(){
  const box=document.getElementById("adminBox");if(!box)return;
  if(!session||!session.user.id){
    box.innerHTML=`<div class="emptybox"><div class="big">🛡️</div>
     <h3>অ্যাডমিন প্যানেল</h3>
     <p>আপনি লগইন করেননি। অ্যাডমিন হলে প্রোফাইলে গিয়ে লগইন করে আবার আসুন।</p>
     <button class="primary" type="button" data-goto="profile">প্রোফাইলে যান</button></div>`;
    return}
  if(!adminChecked)await checkAdmin();
  if(!isAdmin){
    box.innerHTML=`<div class="emptybox"><div class="big">🛡️</div>
     <h3>আপনি অ্যাডমিন না</h3>
     <p>${esc(email())} — এই অ্যাকাউন্টে অ্যাডমিন অধিকার নেই, তাই রিপোর্ট যাচাই করা যাবে না। অ্যাডমিন হতে হলে সাইটের মালিককে বলুন এই ইমেইলটা অ্যাডমিন হিসেবে যোগ করতে।</p></div>`;
    return}
  box.innerHTML=`<p class="sub">লোড হচ্ছে...</p>`;
  try{
    const [reports,states]=await Promise.all([
      rest("bazardam_reports?select=id,item_slug,item_name,area,area_detail,division,price,unit,reporter_name,points,payout_status,status,created_at&order=created_at.desc&limit=50"),
      rest("bazardam_user_state?select=user_id,points,my_reports,updated_at&order=updated_at.desc&limit=50")]);
    const pend=(reports||[]).filter(r=>r.status==="pending").length;
    const appr=(reports||[]).filter(r=>r.status==="approved").length;
    const rej=(reports||[]).filter(r=>r.status==="rejected").length;
    box.innerHTML=`
     <div class="panel totalpanel"><div class="meta">🛡️ অ্যাডমিন • ${esc(email())}</div>
      <p class="sub" style="margin:4px 0">সাম্প্রতিক ${BN((reports||[]).length)}টি রিপোর্ট: ⏳ যাচাই বাকি ${BN(pend)}টি • ✅ যাচাই করা ${BN(appr)}টি • 🚫 বাতিল ${BN(rej)}টি। অনুমোদন করলে রিপোর্টে “✅ যাচাই করা” ব্যাজ দেখাবে; বাতিল করলে সবার কাছ থেকে লুকিয়ে যাবে।</p>
      <div id="adminMsg"></div></div>
     ${(reports||[]).length?(reports||[]).map(r=>`
      <div class="card adminrow" data-report="${esc(r.id)}">
       <div class="thumb"><img src="/assets/items/${esc(r.item_slug)}.svg" alt="" loading="lazy"></div>
       <div class="adminmain"><h3>${esc(r.item_name)} — ৳${BN(r.price)} <span class="meta">${esc(r.unit)}</span></h3>
        <div class="meta">📍 ${esc(r.area)}${r.area_detail?" — "+esc(r.area_detail):""}, ${esc(r.division||"")} • ${bnDate(r.created_at)}${r.reporter_name?" • "+esc(r.reporter_name):""}</div>
        <div class="meta">${statusBn(r.status)} • পয়েন্ট: ${BN(r.points)} • পেমেন্ট: ${esc(r.payout_status)}</div>
        <div class="adminactions">
         ${r.status!=="approved"?`<button type="button" class="adminbtn ok" data-admin-status="approved">✅ অনুমোদন</button>`:""}
         ${r.status!=="rejected"?`<button type="button" class="adminbtn danger" data-admin-status="rejected">🚫 বাতিল</button>`:""}
         ${r.status!=="pending"?`<button type="button" class="adminbtn" data-admin-status="pending">⏳ যাচাই বাকি করুন</button>`:""}
         <label class="meta">পেমেন্ট <select data-admin-payout>
           ${["unpaid","paid","void"].map(p=>`<option value="${p}"${r.payout_status===p?" selected":""}>${p}</option>`).join("")}
         </select></label>
         <label class="meta">পয়েন্ট <input type="number" min="0" max="10000" value="${r.points}" data-admin-points style="width:70px"></label>
         <button type="button" class="adminbtn" data-admin-save>সংরক্ষণ</button>
        </div></div></div>`).join("")
      :`<div class="emptybox"><div class="big">🏷️</div><h3>এখনো কোনো রিপোর্ট নেই</h3><p>ব্যবহারকারীরা দাম জানালে এখানে যাচাইয়ের জন্য আসবে।</p></div>`}
     <div class="panel"><h3>👥 ব্যবহারকারীদের পয়েন্ট</h3>
      ${(states||[]).length?(states||[]).map(s=>`
       <div class="adminuserrow" data-state="${esc(s.user_id)}">
        <span class="meta">${esc(String(s.user_id).slice(0,8))}… • রিপোর্ট ${BN(s.my_reports)}টি • আপডেট ${bnDate(s.updated_at)}</span>
        <label class="meta">পয়েন্ট <input type="number" min="0" max="999999" value="${s.points}" data-state-points style="width:90px"></label>
        <button type="button" class="adminbtn" data-state-save>সংরক্ষণ</button>
       </div>`).join("")
      :`<p class="sub">এখনো কেউ অ্যাকাউন্ট খুলে সিঙ্ক করেনি।</p>`}
     </div>`;
    const amsg=t=>{const m=document.getElementById("adminMsg");
      if(m)m.innerHTML=t?`<div class="note">${t}</div>`:""};
    box.querySelectorAll("[data-report]").forEach(row=>{
      const id=row.getAttribute("data-report");
      row.querySelectorAll("[data-admin-status]").forEach(b=>b.onclick=async()=>{
        b.disabled=true;
        try{await rest("bazardam_reports?id=eq."+id,{method:"PATCH",
            headers:{Prefer:"return=minimal"},
            body:JSON.stringify({status:b.getAttribute("data-admin-status")})});
          renderAdmin()}
        catch(e){amsg("হয়নি: "+esc(e.message));b.disabled=false}});
      const save=row.querySelector("[data-admin-save]");
      if(save)save.onclick=async()=>{save.disabled=true;
        try{await rest("bazardam_reports?id=eq."+id,{method:"PATCH",
            headers:{Prefer:"return=minimal"},
            body:JSON.stringify({
              payout_status:row.querySelector("[data-admin-payout]").value,
              points:Math.max(0,Math.round(+row.querySelector("[data-admin-points]").value||0))})});
          renderAdmin()}
        catch(e){amsg("হয়নি: "+esc(e.message));save.disabled=false}}});
    box.querySelectorAll("[data-state]").forEach(row=>{
      const uid=row.getAttribute("data-state");
      row.querySelector("[data-state-save]").onclick=async e=>{
        e.target.disabled=true;
        try{await rest("bazardam_user_state?user_id=eq."+uid,{method:"PATCH",
            headers:{Prefer:"return=minimal"},
            body:JSON.stringify({points:Math.max(0,
              Math.round(+row.querySelector("[data-state-points]").value||0)),
              updated_at:new Date().toISOString()})});
          amsg("✅ পয়েন্ট সংরক্ষণ হয়েছে।");e.target.disabled=false}
        catch(err){amsg("হয়নি: "+esc(err.message));e.target.disabled=false}}});
  }catch(e){
    box.innerHTML=`<div class="note">অ্যাডমিন তথ্য লোড হয়নি (${esc(e.message)})। আবার চেষ্টা করুন।</div>`}}

function onShow(v){
  if(v==="profile")renderAccount();
  if(v==="admin")renderAdmin()}

function init(){
  session=loadSession();
  consumeHashTokens();
  renderAccount();
  if(session&&session.user.id){
    ensureFresh().then(()=>syncNow()).then(()=>checkAdmin())
      .then(()=>{renderAccount()}).catch(()=>{})}
  document.addEventListener("bd-watch-change",pushSoon);
  document.addEventListener("bd-list-change",pushSoon);
  document.addEventListener("bd-points-change",pushSoon);
  document.addEventListener("bd-notify-optin",pushSoon)}
window.BDAuth={user,userId,email,signUp,signIn,signOut,recover,syncNow,
  pushSoon,mergeState,localState,checkAdmin,
  isAdmin:()=>isAdmin,renderAccount,renderAdmin,onShow,authErrorBn};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();
