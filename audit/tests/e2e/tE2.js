const {open,end}=require('./lib');
const A1='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // filters
  p=await open('s30-filters',{});
  await p.go();await p.waitDone();
  await p.selectOption('#fAccount','p:tt');
  console.log('FL1 alertes p:tt:',(await p.txt('#view')).match(/Dépensé aujourd'hui[\s\S]{0,140}/)?.[0].replace(/\n/g,'|'),'tiles',await p.$$eval('.tile b',t=>t.map(x=>x.textContent)),'badge',await p.txt('#badge'));
  await p.tab('sponsors');
  console.log(' sponsors p:tt count:',await p.$$eval('.sponsor',e=>e.length),'hero',(await p.txt('#view')).slice(0,120).replace(/\n/g,'|'));
  await p.tab('clients');console.log(' clients p:tt:',await p.$$eval('#view details.box',e=>e.length));
  await p.tab('paiements');console.log(' paiements p:tt rows:',await p.$$eval('#view details.box',e=>e.length));
  await p.selectOption('#fAccount','');
  await p.tab('alertes');
  await p.fill('#fClient','venom');
  for(const t of ['alertes','sponsors','clients']){await p.tab(t);console.log(' client=venom',t,(await p.txt('#view')).replace(/\n/g,'|').slice(0,260));}
  await p.fill('#fClient','zzzz');
  for(const t of ['alertes','sponsors','clients']){await p.tab(t);console.log(' client=zzzz',t,(await p.txt('#view')).replace(/\n/g,'|').slice(0,200));}
  await p.fill('#fClient','');
  await p.tab('sponsors');await p.selectOption('#fKind','stop');
  console.log(' kind=stop sponsors',await p.$$eval('.sponsor',e=>e.length),'hero',(await p.txt('#view')).slice(0,150).replace(/\n/g,'|'));
  await p.tab('clients');console.log(' kind=stop clients:',await p.$$eval('#view details.box',e=>e.length));
  await p.tab('alertes');
  await p.click('.tile[data-kind=budget]');
  console.log(' tile budget click -> fKind',await p.$eval('#fKind',e=>e.value),'focus kept',await p.evaluate(()=>document.activeElement.dataset.kind),'groups',await p.$$eval('#view h2',h=>h.map(x=>x.textContent)));
  await p.shot('tile-filter');
  await p.tab('sponsors');
  console.log(' sponsors with kind=budget:',await p.$$eval('.sponsor',e=>e.length));
  await p.tab('paiements');await p.tab('alertes');
  console.log(' persisted kind after tab round trip:',await p.$eval('#fKind',e=>e.value),'| hidden select on alertes:',await p.$eval('#fKind',e=>e.hidden));
  console.log(' errs',p.errs);
  await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
