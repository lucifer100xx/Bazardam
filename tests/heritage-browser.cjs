const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox']});
for(const width of [320,390,768,1024,1363,1440]){
 const p=await b.newPage({viewport:{width,height:900},deviceScaleFactor:1,serviceWorkers:'block'});const errors=[],broken=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://127.0.0.1:8091/'))broken.push(r.status()+' '+r.url())});
 await p.route('https://**/*',r=>r.abort());
 await p.goto('http://127.0.0.1:8091/',{waitUntil:'domcontentloaded'});await p.locator('.esscard').first().waitFor();
 const info=await p.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,stats:document.querySelectorAll('.statcard').length,ess:document.querySelectorAll('.esscard').length,search:document.querySelector('#q').getBoundingClientRect().right,filter:document.querySelector('#filterBtn').getBoundingClientRect().right,hero:document.querySelector('.heroimg-art').naturalWidth,broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)}));
 console.log(width,info,errors,broken.slice(0,5));assert(info.scroll<=width+1,'overflow home '+width);assert(info.filter<=width+1);assert(info.stats===4);assert(info.hero>0);assert(!errors.length);assert(!broken.length);
 await p.locator('#q').fill('alu');await p.locator('#searchList .card').first().waitFor();assert((await p.locator('#searchList').innerText()).includes('আলু'));
 const qSize=await p.evaluate(()=>document.documentElement.scrollWidth);assert(qSize<=width+1,'overflow search '+width);
 await p.locator('#clearFilter').click();await p.locator('.esscard').first().waitFor();
 if(width===390||width===1363)await p.screenshot({path:require('node:os').tmpdir()+'/bazar-'+width+'.png',animations:'disabled'});
 if(width===390){
  await p.locator('#q').fill('alu');await p.locator('#searchList .card').first().waitFor();
  const card=p.locator('#searchList .card').filter({hasText:'আলু'}).first();
  const add=card.locator('button.listadd'); await add.click();await p.locator('nav.bottom button[data-view=bazarlist]').click();await p.locator('#view-bazarlist.on').waitFor();assert((await p.locator('#bazarListItems').innerText()).includes('আলু'));console.log('basket add verified');
 }
 for(const route of ['/item/potato/','/weekly/','/ajker-bazar-dam/']){
  await p.goto('http://127.0.0.1:8091'+route,{waitUntil:'domcontentloaded'});
  const sw=await p.evaluate(()=>document.documentElement.scrollWidth);assert(sw<=width+1,'overflow '+route+' '+width+' '+sw);
 }
 assert(!errors.length,errors.join(';'));assert(!broken.length,broken.join(';'));await p.close();
}
await b.close();console.log('ALL PASSED')
})().catch(e=>{console.error(e);process.exit(1)});
