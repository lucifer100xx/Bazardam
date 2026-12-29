const {chromium}=require("playwright"),assert=require("node:assert/strict");
(async()=>{
const b=await chromium.launch({executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,headless:true,args:["--no-sandbox"]});
try{
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:"block"}),errors=[],authRequests=[],puts=[];
 p.on("pageerror",e=>errors.push(e.message));
 await p.route("https://**/*",async r=>{if(r.request().url().includes("/auth/v1/user")){if(r.request().method()==="PUT")puts.push(r.request().postDataJSON());await r.fulfill({json:{id:"test-user",email:"qa@example.invalid"}})}else if(r.request().url().includes("/rest/v1/")){await r.fulfill({json:[]})}else if(r.request().url().includes("/auth/v1/")){authRequests.push(r.request().url());await r.fulfill({status:400,contentType:"application/json",body:'{"msg":"Test only"}'})}else await r.abort()});
 const url="http://127.0.0.1:8091";
 await p.goto(url);await p.locator("#priceScope").waitFor();
 assert.match(await p.locator("#priceScope").innerText(),/৬৯.*১৫৫/);
 await p.locator('[data-div="chattogram"]').click();
 assert.match(await p.locator("#priceScope").innerText(),/৩৩.*শুধু ঢাকার/);
 assert.match(await p.locator("#chartSub").innerText(),/৫ কেজি.*১ কেজি/);
 await p.locator('[data-div="dhaka"]').click();
 const compare=await p.evaluate(()=>{let a=BD_DATA.items.find(i=>i.category==="mach-mangsho"&&i.price_kind!=="supershop"&&i.shops?.length);return {a:a?.slug,c:BDTools.compareList(BD_DATA,[{slug:a?.slug,qty:1}])}});
 assert(compare.a);assert.equal(compare.c.comparable,0);assert(compare.c.gradeMismatch.length||compare.c.unitMismatch.length);
 const offers=await p.evaluate(()=>BDTools.extractOffers(BD_DATA,"2026-12-28"));
 assert(offers.length>=4);assert(offers.every(o=>o.status==="stale"||o.status==="expired"||o.status==="unknown"));
 await p.evaluate(()=>show("offers"));assert.match(await p.locator("#offersBox").innerText(),/পুরোনো তালিকা/);
 await p.evaluate(()=>show("profile"));await p.locator("#authEmail").fill("qa@example.invalid");await p.locator("#authPw").fill("1234567");await p.locator("#signUpBtn").click();assert.match(await p.locator("#accountMsg").innerText(),/৮ অক্ষর/);assert.equal(authRequests.length,0);
 assert.equal(await p.evaluate(async()=>{try{await BDAuth.signUp("qa@example.invalid","short");return false}catch(e){return e.message.includes("৮")}}),true);
 await p.goto(url+"/weekly/");await p.locator("#weeklyStart").waitFor();assert.equal(await p.locator("#weeklyFallback").isVisible(),false);
 assert.equal(await p.locator('[data-days="1"]').getAttribute("aria-pressed"),"true");
 assert.equal(await p.locator("#daily-report").isVisible(),true);
 assert.match(await p.locator("#daily-report").innerText(),/আজকের দাম বাড়লো \/ কমলো/);
 assert.match(await p.locator("#weeklySummary").innerText(),/দাম বাড়লো/);
 assert.equal(await p.locator("#weeklyStart").inputValue(),"2026-12-26");assert.equal(await p.locator("#weeklyEnd").inputValue(),"2026-12-27");
 await p.locator('[data-days="7"]').click();assert.equal(await p.locator("#daily-report").isVisible(),false);
 assert.match(await p.locator("#weeklySummary").innerText(),/৬৮\/৬৯/);assert.match(await p.locator("#weeklySummary").innerText(),/১০.৩%/);
 await p.locator('[data-days="90"]').click();assert.match(await p.locator("#weeklyPeriod").innerText(),/পূর্ণ ৯০/);assert.match(await p.locator("#weeklyBasket").innerText(),/৯০ দিনের দর/);
 await p.locator('[data-days="7"]').click();await p.locator("#weeklySearch").fill("alu");assert.match(await p.locator("#weeklyRows").innerText(),/আলু/);
 await p.locator("#weeklySearch").fill("");await p.locator("#weeklyCategory").selectOption("mach-mangsho");
 assert(await p.locator(".analytics-row").count()>0);await p.locator("#weeklySignal").selectOption("range-change");
 assert(await p.locator(".analytics-row").count()>0);
 await p.locator("#weeklyStart").selectOption(await p.locator("#weeklyEnd").inputValue());assert.match(await p.locator("#weeklyPeriod").innerText(),/শেষের তারিখ/);
 for(const theme of ["village","intelligence"]){await p.locator("#themeSelect").selectOption(theme);await p.locator('[data-days="7"]').click();for(const w of [320,390,768,1440]){await p.setViewportSize({width:w,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),theme+" overflow "+w)}}
 await p.goto(url+"/item/potato/");assert.equal(await p.locator(".cheapbadge").count(),0);assert.match(await p.locator(".shopcompare").innerText(),/সমমানের গ্রেড/);
 await p.goto(url+"/#access_token=mock-only&refresh_token=mock-only&type=recovery&expires_in=3600");
 await p.locator("#newPw").waitFor();assert.equal(await p.locator("#newPw").getAttribute("minlength"),"8");
 await p.locator("#newPw").fill("1234567");await p.evaluate(()=>document.getElementById("newPwForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));assert.equal(puts.length,0);
 await p.locator("#newPw").fill("abcdefgh");await p.evaluate(()=>document.getElementById("newPwForm").dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));await p.waitForFunction(()=>!document.querySelector("#newPw"));assert.equal(puts.length,1);assert.equal(puts[0].password,"abcdefgh");
 assert.deepEqual(errors,[]);console.log("V6 browser: regional scope, fixed basket, fish-grade exclusion, stale offers, 7-char signup guard and mocked recovery 7/8-character validation, weekly presets and filters, 2 themes × 4 widths, item comparison disclaimer passed");
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exit(1)});
