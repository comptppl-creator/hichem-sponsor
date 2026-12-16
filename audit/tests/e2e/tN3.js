const {open,end}=require('./lib');const A0='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const flat=s=>s.replace(/\n/g,'|');
(async()=>{
  const p=await open('n3',{seed:{billing:{[A0]:{opening:886.85,since:'2026-12-01'}},limits:{[A0]:{threshold:900,at:'2026-12-01'}}}});
  await p.go();await p.waitDone();
  console.log('alerte:',flat(await p.txt('#view')).match(/Seuil de paiement[^]{0,140}/)?.[0]);
  await p.getByRole('button',{name:'Meta a prélevé : enregistrer'}).click();await sleep(300);
  console.log('tab',await p.evaluate(()=>document.querySelector('nav [aria-selected=true]').dataset.tab),'focus',await p.evaluate(()=>document.activeElement.id),'val',await p.inputValue('#amt'+A0));
  await p.fill('#amt'+A0,'905.40');await p.locator('#amt'+A0).press('Enter');await sleep(500);
  console.log('ops',JSON.stringify(await p.evaluate(()=>Object.values(window.__db.ops))));
  console.log('box:',flat(await p.txt('#view')).match(/Comptes suivis[^]{0,160}/)?.[0]);
  await p.tab('alertes');console.log('seuil alert left?',flat(await p.txt('#view')).includes('Seuil de paiement'),'| errs',p.errs);
  await p.shot('apres');await p.close2();await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
