import assert from "node:assert/strict";
import { chromium } from "playwright";

const origin="http://127.0.0.1:4173";
const browser=await chromium.launch({headless:true});
const context=await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"allow"});
await context.addInitScript(()=>{
  sessionStorage.setItem("final-sbas-access-unlocked-v1","1");
});
const page=await context.newPage();
const errors=[];
page.on("pageerror",error=>errors.push(error.message));
try{
  await page.goto(origin+"/",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__FINAL_SBAS_BANK_READY__===true&&document.querySelector("[data-search]"),null,{timeout:60000});
  console.log("Application shell and reader loaded");
  const count=await page.evaluate(()=>window.__FINAL_SBAS_QUESTIONS__?.length);
  assert.equal(count,1187,"Question bank did not load");

  console.log("Testing search and discussion route");
  await page.locator("[data-search]").click();
  await page.locator("#reader-query").fill("atrial fibrillation");
  await page.locator("#reader-results li button").first().waitFor({timeout:15000});
  const matches=await page.locator("#reader-results li").count();
  assert.ok(matches>0,"Full text search returned no results");
  await page.locator("#reader-results li button").first().click();
  await page.waitForURL(/#\/discussion\/\d+/,{timeout:15000});
  await page.locator(".discussion-source-answer").waitFor({timeout:15000});
  assert.ok((await page.locator(".discussion-explanation-prose").innerText()).length>30,"Discussion explanation absent");
  assert.ok((await page.locator(".discussion-correct-answer").innerText()).includes("Answer"),"Answer absent");

  await page.locator("[data-theme]").click();
  assert.equal(await page.evaluate(()=>document.documentElement.dataset.readerTheme),"dark");
  await page.locator("[data-large]").click();
  assert.equal(await page.evaluate(()=>document.documentElement.style.getPropertyValue("--reader-font-size")),"17px");

  console.log("Testing figure zoom");
  await page.goto(origin+"/#/discussion/24",{waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>document.querySelector("#discussion-question-24 .question-visual img")&&document.querySelector("[data-lightbox]"),null,{timeout:60000});
  await page.evaluate(()=>document.querySelector("#discussion-question-24 .question-visual img").click());
  assert.equal(await page.locator("[data-lightbox]").isVisible(),true,"Figure lightbox did not open");
  await page.locator("[data-lightbox-close]").click();
  assert.equal(await page.locator("[data-lightbox]").isVisible(),false,"Figure lightbox did not close");

  console.log("Checking service worker installation and offline cache");
  await page.waitForFunction(async()=>Boolean((await navigator.serviceWorker?.getRegistration())?.active),null,{timeout:20000});
  await page.waitForFunction(()=>!!navigator.serviceWorker?.controller,null,{timeout:20000});
  await context.setOffline(true);
  await page.reload({waitUntil:"domcontentloaded"});
  await page.waitForFunction(()=>window.__FINAL_SBAS_BANK_READY__===true,null,{timeout:45000});
  assert.equal(await page.evaluate(()=>window.__FINAL_SBAS_QUESTIONS__?.length),1187,"Offline bank failed");

  const relevantErrors=errors.filter(e=>/ReferenceError|SyntaxError|TypeError|Failed to fetch dynamically imported module|is not defined/i.test(e));
  assert.deepEqual(relevantErrors,[],"Browser errors: "+relevantErrors.join(" | "));
  console.log("PASS: mobile unlock, full bank, full-text search, discussion answer/explanation, theme, text size, figure zoom, offline reload.");
}finally{await browser.close();}
