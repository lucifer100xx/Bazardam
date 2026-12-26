/* BazarDam Phase C: voice search (Web Speech API, bn-BD).
   Transcript feeds the existing search box (#q) and its input event, so
   Bangla/Banglish fuzzy search handles it unchanged. No fake listening
   state: the button only shows "শুনছি..." after recognition actually
   starts, and unsupported/denied cases get an honest Bangla message. */
(function(){
"use strict";
function recognitionCtor(){
  return window.SpeechRecognition||window.webkitSpeechRecognition||null}
function supported(){return !!recognitionCtor()}
function errorBn(code){
  switch(String(code||"")){
    case "not-allowed":case "service-not-allowed":
      return "মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজার সেটিংস থেকে অনুমতি দিন, অথবা লিখে খুঁজুন।";
    case "no-speech":
      return "কিছু শোনা যায়নি। আবার মাইক বাটনে চেপে পণ্যের নাম বলুন।";
    case "audio-capture":
      return "মাইক্রোফোন পাওয়া যাচ্ছে না। লিখে খুঁজুন।";
    case "network":
      return "ভয়েস সার্ভিসে যোগাযোগ হয়নি (ইন্টারনেট লাগতে পারে)। লিখে খুঁজুন।";
    case "aborted":
      return "";
    default:
      return "ভয়েস সার্চ চলেনি। লিখে খুঁজুন — যেমন: পেঁয়াজ, peyaj, onion।"}}
let rec=null,listening=false;
function setBtn(state){
  const btn=document.getElementById("voiceBtn");if(!btn)return;
  btn.classList.toggle("listening",state==="listening");
  btn.textContent=state==="listening"?"🔴":"🎤";
  btn.setAttribute("aria-label",state==="listening"
    ?"শুনছি — থামাতে চাপুন":"ভয়েসে পণ্য খুঁজুন");
  btn.title=state==="listening"?"শুনছি... পণ্যের নাম বলুন":"ভয়েসে খুঁজুন (বাংলায় বলুন)"}
function setMsg(t){
  const el=document.getElementById("voiceMsg");if(!el)return;
  el.textContent=t||"";el.hidden=!t}
function applyTranscript(text){
  const q=document.getElementById("q");if(!q)return;
  q.value=String(text||"").trim();
  q.dispatchEvent(new Event("input",{bubbles:true}))}
function start(){
  const Ctor=recognitionCtor();
  if(!Ctor){
    setMsg("এই ব্রাউজারে ভয়েস সার্চ নেই। লিখে খুঁজুন — যেমন: পেঁয়াজ, peyaj, onion। (Chrome-এ ভয়েস সার্চ চলে।)");
    return}
  if(listening&&rec){try{rec.stop()}catch(e){}return}
  rec=new Ctor();
  rec.lang="bn-BD";
  rec.interimResults=false;
  rec.maxAlternatives=1;
  rec.onstart=()=>{listening=true;setBtn("listening");
    setMsg("🎤 শুনছি... পণ্যের নাম বলুন (যেমন: পেঁয়াজ)")};
  rec.onresult=e=>{
    const t=e.results&&e.results[0]&&e.results[0][0]
      ?e.results[0][0].transcript:"";
    if(t){applyTranscript(t);setMsg("🎤 শুনেছি: “"+t.trim()+"”")}
    else setMsg(errorBn("no-speech"))};
  rec.onerror=e=>{setMsg(errorBn(e&&e.error))};
  rec.onend=()=>{listening=false;setBtn("idle")};
  try{rec.start()}
  catch(e){listening=false;setBtn("idle");
    setMsg("ভয়েস সার্চ শুরু হয়নি। আবার চেষ্টা করুন, অথবা লিখে খুঁজুন।")}}
function init(){
  const btn=document.getElementById("voiceBtn");if(!btn)return;
  if(!supported()){
    btn.classList.add("unsupported");
    btn.title="এই ব্রাউজারে ভয়েস সার্চ নেই";}
  btn.addEventListener("click",start)}
window.BDVoice={supported,errorBn,applyTranscript,start,
  isListening:()=>listening};
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);
else init();
})();
