const {open,end}=require('./lib');
const A1='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // D4 redo
  let p=await open('s23-scroll',{});
  await p.go();await p.waitDone();await p.tab('sponsors');
  await p.evaluate(()=>window.scrollTo(0,900));await sleep(100);
  const y0=await p.evaluate(()=>scrollY);
  await p.evaluate(()=>document.getElementById('refresh').click());await sleep(300);const y1=await p.evaluate(()=>scrollY);await p.waitDone();const y2=await p.evaluate(()=>scrollY);
  console.log('D4 scroll before/during/after refresh',y0,y1,y2);
  await p.close2();

  // float display 29/100
  p=await open('s25-float',{seed:{billing:{[A1]:{opening:29,since:'2026-12-01'}},limits:{[A1]:{threshold:100,at:'2026-12-01'}}}});
  await p.go();await p.waitDone();await p.tab('paiements');
  console.log('F1 29/100 ->',(await p.txt('#view')).match(/Seuil 100,00 \$[^\n]*/)?.[0]);
  await p.close2();
  p=await open('s25b-float',{seed:{billing:{[A1]:{opening:0.2,since:'2026-12-01'}},limits:{[A1]:{threshold:0.9,at:'2026-12-01'}},ops:{x:{account:A1,date:'2026-12-02',type:'frais',amount:0.7,note:''}}}});
  await p.go();await p.waitDone();await p.tab('alertes');
  console.log('F2 0.2+0.7 on th 0.9 -> alert:',(await p.txt('#view')).match(/(Proche du seuil|Seuil de paiement atteint)[^\n]*\n[^\n]*/)?.[0]);
  await p.close2();

  // resolved flow
  p=await open('s26-resolved',{disapproved:[{acct:A1,idx:0,name:'Ad X',id:'1'}]});
  await p.go();await p.waitDone();
  console.log('R1 before: badge',await p.txt('#badge'));
  await p.locator('.alert',{hasText:'Annonce refusée'}).locator('button.fix').click();await sleep(300);
  console.log(' after resolve: badge',await p.txt('#badge'),'hidden section:',(await p.txt('#view')).includes('Marquées réglées'),'tiles',await p.$$eval('.tile b',t=>t.map(x=>x.textContent)));
  await p.shot('resolved');
  await p.click('summary:has-text("Marquées réglées")');await sleep(100);
  await p.click('button:has-text("Réafficher")');await sleep(300);
  console.log(' after reafficher badge',await p.txt('#badge'));
  // write failing
  await p.close2();
  p=await open('s26b-writefail',{disapproved:[{acct:A1,idx:0,name:'Ad X',id:'1'}],writeFail:true});
  await p.go();await p.waitDone();
  await p.locator('.alert',{hasText:'Annonce refusée'}).locator('button.fix').click();await sleep(300);
  console.log('R2 write fail: note=',(await p.txt('#view')).match(/Non enregistré[^\n]*/)?.[0],'| button enabled again:',await p.locator('.alert',{hasText:'Annonce refusée'}).locator('button.fix').isEnabled());
  await p.close2();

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
