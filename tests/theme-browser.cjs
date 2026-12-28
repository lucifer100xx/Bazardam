const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const origin='http://127.0.0.1:8091';
(async()=>{
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
try{
const ctx=await b.newContext({viewport:{width:1440,height:950},deviceScaleFactor:1,serviceWorkers:'allow'});
const p=await ctx.newPage(),errors=[],broken=[];
p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith(origin))broken.push(r.status()+' '+r.url())});
await p.route('https://**/*',r=>r.abort());
await p.goto(origin,{waitUntil:'domcontentloaded'});await p.locator('.esscard').first().waitFor();await p.locator('#themeSelect').waitFor();
assert.equal(await p.locator('#themeSelect option').count(),2);assert.equal(await p.locator('html').getAttribute('data-theme'),'village');
const actual=await p.locator('.esscard').allTextContents();
const prices=await p.locator('#statCards').innerText();
const visibleWithin=async(w)=>{await p.setViewportSize({width:w,height:900});await p.waitForTimeout(60);const state=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,filter:document.querySelector('#filterBtn')?.getBoundingClientRect().right,theme:document.querySelector('#themeSelect').getBoundingClientRect().right}));assert(state.scroll<=w+1,JSON.stringify(state));assert(state.theme<=w+1,JSON.stringify(state));if(state.filter)assert(state.filter<=w+1,JSON.stringify(state));}
for(const theme of ['village','intelligence']){
 await p.locator('#themeSelect').selectOption(theme);
 await p.waitForFunction(t=>document.documentElement.dataset.theme===t,theme);
 await p.waitForFunction(()=>document.querySelector('.heroimg-art').complete&&document.querySelector('.heroimg-art').naturalWidth>0);
 assert.equal(await p.locator('.heroimg-art').getAttribute('src'),theme==='village'?'/assets/art/hero-village-haat.webp':'/assets/art/hero-market-intelligence.webp');
 assert.deepEqual(await p.locator('.esscard').allTextContents(),actual);assert.equal(await p.locator('#statCards').innerText(),prices);
 for(const w of [320,390,768,1024,1440]){
  await visibleWithin(w);
  if([390,1440].includes(w)&&process.env.BD_SHOTS){mkdirSync(process.env.BD_SHOTS,{recursive:true});await p.screenshot({path:process.env.BD_SHOTS+'/'+theme+'-'+w+'.png',animations:'disabled',fullPage:false})}
 }
 await p.locator('#q').fill('alu');await p.locator('#searchList .card').first().waitFor();assert((await p.locator('#searchList').innerText()).includes('আলু'));await p.locator('#clearFilter').click();
 for(const route of ['/weekly/','/ajker-bazar-dam/','/item/potato/']){
  await p.goto(origin+route,{waitUntil:'domcontentloaded'});await p.locator('#themeSelect').waitFor();
  assert.equal(await p.locator('html').getAttribute('data-theme'),theme);
  await visibleWithin(320);await visibleWithin(390);await visibleWithin(1440);
 }
 await p.goto(origin,{waitUntil:'domcontentloaded'});await p.locator('.esscard').first().waitFor();assert.equal(await p.locator('html').getAttribute('data-theme'),theme);
}
await p.reload();await p.locator('.esscard').first().waitFor();assert.equal(await p.locator('html').getAttribute('data-theme'),'intelligence');
await p.evaluate(async()=>{await navigator.serviceWorker.ready;if(!navigator.serviceWorker.controller)await new Promise(r=>navigator.serviceWorker.addEventListener('controllerchange',r,{once:true}))});
const cached=await p.evaluate(async()=>{const c=await caches.open('bazardam-art-themes-v1');return Promise.all(['/assets/art/hero-village-haat.webp','/assets/art/hero-market-intelligence.webp','/weekly/'].map(async path=>Boolean(await c.match(path))))});assert(cached.every(Boolean));
await ctx.setOffline(true);await p.reload({waitUntil:'domcontentloaded'});await p.locator('.esscard').first().waitFor();await p.locator('#themeSelect').selectOption('village');await p.waitForFunction(()=>document.querySelector('.heroimg-art').complete&&document.querySelector('.heroimg-art').naturalWidth>0);assert.equal(await p.locator('html').getAttribute('data-theme'),'village');await ctx.setOffline(false);
assert.deepEqual(errors,[]);assert.deepEqual(broken,[]);
console.log('Both themes: home and 3 detail/report routes, 320/390/768/1024/1440 responsiveness, actual unchanged price/summary, search, persistence, real offline artwork and cached page passed.');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
