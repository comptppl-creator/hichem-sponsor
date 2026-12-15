const {chromium}=require('playwright');
const fs=require('fs');
const DIR=__dirname+'/';
const MOCK=fs.readFileSync(DIR+'mock.js','utf8');
let browser;
async function open(name,cfg={},opts={}){
  browser=browser||await chromium.launch();
  const ctx=await browser.newContext({viewport:{width:opts.w||390,height:844},deviceScaleFactor:1,colorScheme:opts.dark?'dark':'light',locale:'fr-FR',timezoneId:opts.tz||'Africa/Algiers'});
  const page=await ctx.newPage();
  if(opts.time!==false)await page.clock.setFixedTime(new Date(opts.time||'2026-12-15T14:00:00+01:00'));
  const errs=[];page.errs=errs;
  page.on('pageerror',e=>errs.push('PAGEERROR '+e.message));
  page.on('console',m=>{if(['error','warning'].includes(m.type()))errs.push('CONSOLE '+m.type()+' '+m.text())});
  await page.addInitScript('window.__CFG='+JSON.stringify(cfg)+';');
  await page.addInitScript(MOCK);
  page.shot=async n=>{await page.screenshot({path:DIR+name+'-'+n+'.png'})};
  page.go=async()=>{await page.goto('file://'+DIR+'artifact.html')};
  page.tab=async t=>{await page.click('nav [data-tab='+t+']');await page.waitForTimeout(150)};
  page.waitDone=async(ms=20000)=>{await page.waitForFunction(()=>!document.getElementById('refresh').disabled,null,{timeout:ms})};
  page.txt=async s=>page.$eval(s,e=>e.innerText);
  page.close2=async()=>{await ctx.close()};
  return page;
}
async function end(){if(browser)await browser.close();browser=null}
module.exports={open,end,DIR};
