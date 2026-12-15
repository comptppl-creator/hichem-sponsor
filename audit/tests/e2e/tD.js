const {open,end}=require('./lib');
const A1='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // D1 typing in fClient during load
  let p=await open('s20-typing',{latency:150});
  await p.go();
  await p.click('#fClient');
  await p.keyboard.type('ven',{delay:120});
  console.log('D1 value',await p.$eval('#fClient',e=>e.value),'focused',await p.evaluate(()=>document.activeElement.id),'loading',await p.$eval('#refresh',e=>e.disabled));
  await p.waitDone(60000);
  await p.keyboard.type('om',{delay:50});
  console.log(' after load: value',await p.$eval('#fClient',e=>e.value),'focused',await p.evaluate(()=>document.activeElement.id));
  console.log(' view:',(await p.txt('#view')).slice(0,300).replace(/\n/g,' | '));
  await p.shot('typing');
  // fAccount select: does render reset it while focused?
  await p.selectOption('#fAccount',A1);
  await p.tab('sponsors');
  console.log(' account filter on sponsors',(await p.txt('#view')).match(/sponsor\(s\)/)?.input?.slice(0,100).replace(/\n/g,'|'));
  await p.close2();

  // D2 payments form typed values lost on deferred render
  const seed={billing:{[A1]:{opening:100,since:'2026-12-01'}}};
  p=await open('s21-formloss',{seed});
  await p.go();await p.waitDone();await p.tab('paiements');
  await p.click('details.box >> nth=0 >> summary');
  const amt=p.locator('details.box').first().locator('form').nth(1).locator('input[type=number]');
  await amt.fill('25');
  const note=p.locator('details.box').first().locator('form').nth(1).locator('input[type=text]');
  await note.fill('acompte client');
  await p.evaluate(()=>window.__emit('ops'));  // snapshot from another device while typing
  await sleep(100);
  console.log('D2 amount before blur:',await amt.inputValue(),'| note:',await note.inputValue());
  await p.click('h1');await sleep(500);   // user taps elsewhere
  const amt2=p.locator('details.box').first().locator('form').nth(1).locator('input[type=number]');
  const note2=p.locator('details.box').first().locator('form').nth(1).locator('input[type=text]');
  console.log(' after tap outside: amount=',JSON.stringify(await amt2.inputValue()),'note=',JSON.stringify(await note2.inputValue()));
  await p.shot('formloss');
  await p.close2();

  // D2b same without emit but with refresh loadAll running (more realistic: user typing while 'Actualiser' completes)
  p=await open('s21b-formloss2',{seed,latency:200});
  await p.go();await p.tab('paiements');
  await p.click('details.box >> nth=0 >> summary');
  const a3=p.locator('details.box').first().locator('form').nth(1).locator('input[type=number]');
  await a3.fill('40');
  await p.waitDone(60000);
  console.log('D2b amount after load finished (still focused):',await a3.inputValue());
  await p.click('h1');await sleep(500);
  console.log(' after tap outside:',JSON.stringify(await p.locator('details.box').first().locator('form').nth(1).locator('input[type=number]').inputValue()));
  await p.close2();

  // D3 detail details open + scroll
  p=await open('s22-detail',{});
  await p.go();await p.waitDone();await p.tab('sponsors');
  await p.locator('.sponsor',{hasText:'AG Sho'}).locator('button',{hasText:'Détail'}).click();await sleep(500);
  await p.shot('detail');
  console.log('D3 detail head:',(await p.txt('#view')).slice(0,300).replace(/\n/g,' | '));
  const dts=await p.$$('details.setup');console.log(' details count',dts.length,'open?',await Promise.all(dts.map(d=>d.evaluate(x=>x.open))));
  // preset hier
  await p.click('.tabs button >> nth=1');await sleep(400);
  console.log(' hier ok:',(await p.txt('#view')).slice(0,160).replace(/\n/g,' | '));
  await p.click('.tabs button >> nth=0');await sleep(200);
  // open Publicités if present, then trigger refresh
  const sm=p.locator('details.setup > summary');
  if(await sm.count()){await sm.first().click();await sleep(100);console.log(' opened pubs:',await p.$eval('details.setup',d=>d.open));}
  await p.click('#refresh');await p.waitDone();
  console.log(' after refresh: open?',await p.$$eval('details.setup',ds=>ds.map(d=>d.open)),'cache preset ok:',(await p.txt('#view')).slice(0,60).replace(/\n/g,'|'));
  console.log(' errs',p.errs);
  await p.close2();

  // D4 scroll retention on refresh
  p=await open('s23-scroll',{});
  await p.go();await p.waitDone();await p.tab('sponsors');
  await p.evaluate(()=>window.scrollTo(0,900));await sleep(100);
  const y0=await p.evaluate(()=>scrollY);
  await p.click('#refresh');await sleep(300);const y1=await p.evaluate(()=>scrollY);await p.waitDone();const y2=await p.evaluate(()=>scrollY);
  console.log('D4 scroll before/during/after refresh',y0,y1,y2);
  await p.close2();

  // D5 pixels search stale while loading
  p=await open('s24-pixels',{latency:700});
  await p.go();await p.waitDone(60000);
  await p.evaluate(()=>{});
  await p.tab('pixels');
  await p.click('.search input');
  await p.keyboard.type('pix',{delay:30});
  const t0=Date.now();
  let seen=[];
  for(let i=0;i<14;i++){seen.push((await p.txt('#view .mut')).split('\n')[0]);await sleep(500)}
  console.log('D5 pixel counter while input focused:',[...new Set(seen)]);
  await p.shot('pixels-focused');
  await p.click('h1');await sleep(500);
  console.log(' after blur:',(await p.txt('#view .mut')).split('\n')[0]);
  await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
