const {open,end}=require('./lib');
const A1='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  const seed={billing:{[A1]:{opening:886.85,since:'2026-12-01'}},limits:{[A1]:{threshold:900,at:'2026-12-01'}}};
  const p=await open('s08-threshold',{seed});
  await p.go();await p.waitDone();
  await p.tab('alertes');
  console.log('98%: badge',await p.txt('#badge'),'tiles',await p.$$eval('.tile',t=>t.map(x=>x.querySelector('b').textContent)));
  console.log(' seuil alert:',(await p.txt('#view')).match(/Paiements à prévoir[\s\S]*?(?=Refusées|Erreurs|Ne consomme)/)?.[0].replace(/\n/g,' | '));
  await p.shot('98-alertes');
  await p.tab('paiements');
  await p.shot('98-paiements-closed');
  console.log(' pay top:',(await p.txt('#view')).slice(0,500).replace(/\n/g,' | '));
  // open ecom 1 details
  await p.click('details.box >> nth=0 >> summary');await sleep(200);
  await p.shot('98-paiements-open');
  // add frais 13.15
  const f=p.locator('details.box').first().locator('form').nth(1);
  await f.locator('select').selectOption('frais');
  await f.locator('input[type=number]').fill('13.15');
  await f.locator('input[type=text]').fill('taxe test');
  await f.locator('button.pri').click();await sleep(400);
  console.log(' after frais13.15: due=',(await p.txt('#view')).match(/\d[\d  ]*,\d\d \$/g)?.slice(0,3));
  console.log(' chips',await p.$$eval('.chip',c=>c.map(x=>x.textContent)));
  console.log(' meter text:',(await p.txt('details.box')).match(/Seuil[^\n]*/g));
  console.log(' ops in db:',JSON.stringify(await p.evaluate(()=>window.__db.ops)));
  await p.shot('100-paiements');
  await p.tab('alertes');
  console.log('100%: badge',await p.txt('#badge'),' | ',(await p.txt('#view')).match(/Seuil de paiement atteint[^\n]*\n[^\n]*/)?.[0]);
  await p.shot('100-alertes');
  // add negative payment
  await p.tab('paiements');
  const f2=p.locator('details.box').first().locator('form').nth(1);
  if(!(await p.locator('details.box').first().evaluate(d=>d.open)))await p.click('details.box >> nth=0 >> summary');
  await f2.locator('select').selectOption('paiement');
  await f2.locator('input[type=number]').fill('-50');
  await f2.locator('button.pri').click();await sleep(300);
  console.log(' negative payment accepted? ops:',JSON.stringify(await p.evaluate(()=>Object.values(window.__db.ops))));
  console.log(' top due after:',(await p.txt('#view')).match(/Dette estimée[\s\S]{0,60}/)?.[0].replace(/\n/g,' | '));
  // delete op
  await p.shot('neg-paiement');
  const del=p.locator('.ops button').first();
  console.log(' delete label1:',await del.innerText());await del.click();console.log(' label2:',await del.innerText());await del.click();await sleep(300);
  console.log(' ops after delete:',Object.keys(await p.evaluate(()=>window.__db.ops)).length);
  console.log('errs',p.errs);
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
