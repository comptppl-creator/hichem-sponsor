const {open,end}=require('./lib');const A0='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const flat=s=>s.replace(/\n/g,'|');
(async()=>{
  const p=await open('n4',{seed:{billing:{[A0]:{opening:886.85,since:'2026-12-01'}},limits:{[A0]:{threshold:900,at:'2026-12-01'}}}});
  await p.go();await p.waitDone();
  console.log('header:',await p.txt('#usd'));
  await p.click('#usd');await sleep(300);
  // solde Bybit 1500, RedotPay 200
  for(const [n,v] of [['Bybit',1500],['RedotPay',200]]){
    const bx=p.locator('#view details.box',{has:p.locator(':scope > summary .card-h',{hasText:new RegExp('^'+n+'$')})});
    await bx.locator(':scope > summary').click();await bx.locator('form').first().locator('input').fill(String(v));await bx.locator('form').first().locator('button').click();await sleep(300);
  }
  console.log('header after:',await p.txt('#usd'));
  // recharge Binance impossible sans solde ; recharge RedotPay +50
  const rb=p.locator('#view details.box',{has:p.locator(':scope > summary .card-h',{hasText:/^RedotPay$/})});
  await rb.locator('form').nth(1).locator('input[type=number]').fill('50');await rb.locator('form').nth(1).locator('button').click();await sleep(300);
  console.log('header +50:',await p.txt('#usd'));
  // Meta a prélevé
  await p.tab('alertes');await p.getByRole('button',{name:'Meta a prélevé : enregistrer'}).click();await sleep(300);
  console.log('focus',await p.evaluate(()=>document.activeElement.id),'msg',flat(await p.txt('#view')).match(/Quelle carte[^|]*/)?.[0]);
  await p.locator('#amt'+A0).fill('900');await p.locator('#amt'+A0).press('Enter');await sleep(300);
  console.log('sans carte ->',flat(await p.txt('#view')).match(/Choisissez la carte[^|]*/)?.[0],'ops',Object.keys(await p.evaluate(()=>window.__db.ops)).length);
  await p.selectOption('#card'+A0,'bybit');await p.locator('#amt'+A0).fill('900');await p.locator('#amt'+A0).press('Enter');await sleep(400);
  console.log('ops',JSON.stringify(Object.values(await p.evaluate(()=>window.__db.ops))));
  console.log('header final:',await p.txt('#usd'));
  console.log('bybit:',flat(await p.txt('#view')).match(/Bybit\|[^]{0,120}/)?.[0]);
  console.log('errs',p.errs);await p.shot('cartes');await p.close2();await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
