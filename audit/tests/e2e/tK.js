const {open,end}=require('./lib');
const A1='1312737906459609',A2='1133314499468249';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const seed={billing:{[A1]:{opening:100,since:'2026-12-01'},[A2]:{opening:50,since:'2026-12-01'},'7002':{opening:10,since:'2026-12-01'}}};
  let p=await open('s70-refreshspend',{seed,spendSince:0,fail:{[A2]:'notenabled'}});
  await p.go();await p.waitDone();await p.tab('paiements');await sleep(300);
  await p.evaluate(()=>{window.__LOG.length=0});
  await p.evaluate(()=>document.getElementById('refresh').click());await sleep(200);await p.waitDone();await sleep(500);
  const spendCalls=await p.evaluate(()=>window.__LOG.filter(l=>(l.level==='ad_account'&&l.preset===undefined)||(l.tool==='report_integrated_get'&&l.level===undefined&&false)).map(l=>l.acct+' refresh='+l.refresh));
  const all=await p.evaluate(()=>window.__LOG.map(l=>l.tool+'/'+l.level+'/'+l.preset+'/'+l.acct+' r='+l.refresh));
  console.log('K1 spend-since calls after forced refresh:',spendCalls);
  console.log(' other calls with refresh=false:',all.filter(x=>x.endsWith('r=false')).length,'of',all.length);
  console.log(' not-enabled acct payments chips:',await p.$$eval('#view .chip',c=>c.map(x=>x.textContent)));
  console.log(' top:',(await p.txt('#view')).replace(/\n/g,'|').slice(0,330));
  await p.shot('pay-manual');
  // currency
  await p.tab('sponsors');
  const ttb=await p.locator('.sponsor',{hasText:'TT B1'}).innerText();
  console.log('K2 EUR account sponsor text:',ttb.replace(/\n/g,'|').slice(0,160));
  await p.tab('paiements');
  console.log(' payments EUR row:',(await p.txt('#view')).match(/TikTok · TT Shop B[^\n]*\n[^\n]*/)?.[0]);
  await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
