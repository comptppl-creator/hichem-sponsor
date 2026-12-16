const {open,end}=require('./lib');
const A=['1312737906459609','1133314499468249','1896346284186228','3654513594703565','683378077558591'];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const flat=s=>s.replace(/\n/g,'|');
(async()=>{
  // N2a : nouveau à 0 $, date invalide, compte stale
  let p=await open('n2a',{mutate:[[0,1,{startRaw:'pas une date'}],[1,0,{startRaw:'2026-12-15T09:00:00+0100'}]]});
  await p.go();await p.waitDone();
  const al=flat(await p.txt('#view'));
  console.log('A royal in alertes:',al.includes('Royal wear new'),'| NaN?',/NaN|Invalid/.test(al),'| fresh calls',await p.evaluate(()=>window.__fresh));
  await p.tab('sponsors');const sp=flat(await p.txt('#view'));
  console.log('A royal in sponsors:',sp.includes('Royal wear new'),'| NaN?',/NaN|Invalid|undefined/.test(sp));
  console.log('A royal snippet:',sp.match(/Royal wear new[^]{0,160}/)?.[0]);
  await p.evaluate(A1=>{window.__CFG.fail={[A1]:'error'}},A[0]);
  await p.click('#refresh');await p.waitDone();
  console.log('A stale maj:',await p.txt('#maj'),'| notes:',flat(await p.txt('#notes')));
  console.log('A ecom still shown:',flat(await p.txt('#view')).includes('AG Sho'));
  console.log('A errs',p.errs);await p.close2();
  // N2b : filtre start_time refusé -> repli
  p=await open('n2b',{freshReject:true});await p.go();await p.waitDone();
  await p.tab('sponsors');console.log('B fallback royal:',flat(await p.txt('#view')).includes('Royal wear new'),'| notes',flat(await p.txt('#notes')),'| errs',p.errs);await p.close2();
  // N2c : chat par outils
  p=await open('n2c',{toolCalls:[['lire_alertes'],['lire_sponsors',{tri:'depense',limite:5}],['lire_clients'],['lire_historique_client',{client:'venom'}],['lire_paiements'],['lire_operations'],['lire_detail_sponsor',{sponsor:'AG Sho'}],['lire_pixels'],['inconnu']]});
  await p.go();await p.waitDone();
  await p.click('#chatBtn');await sleep(200);
  await p.fill('#view form.ask input','Quels sponsors ne consomment pas ?');await p.click('#chatGo');await sleep(4000);
  const r=await p.evaluate(()=>({tools:window.__sampleTools,msgs:window.__sampleMsgs.map(m=>[m.role,(typeof m.content==='string'?m.content:JSON.stringify(m.content)).length]),first:String(window.__sampleMsgs[0].content).slice(0,900),out:window.__toolOut.map(o=>o.slice(0,260))}));
  console.log('C tools',r.tools);console.log('C msgs',r.msgs);console.log('C first:\n'+r.first);
  r.out.forEach((o,i)=>console.log('C out',i,'::',o.replace(/\n/g,' ⏎ ')));
  console.log('C view tail:',flat(await p.txt('#view')).slice(-200),'| errs',p.errs);await p.close2();
  // N2d : paiements : brouillon, suppression douce, restauration, audit
  p=await open('n2d',{seed:{billing:{[A[0]]:{since:'2026-12-01',opening:100}}},spendSince:50});
  await p.go();await p.waitDone();await p.tab('paiements');
  const box=()=>p.locator('#view details.box',{hasText:'ecom 1'}).first();if(!(await box().evaluate(d=>d.open)))await box().locator(':scope > summary').click();
  const f=p.locator('#opf'+A[0]);console.log('D forms',await box().locator('form').count());
  await f.locator('input[type=number]').fill('30');
  await p.tab('alertes');await p.tab('paiements');
  console.log('D draft kept:',await p.locator('#opf'+A[0]).locator('input[type=number]').inputValue());
  await p.selectOption('#card'+A[0],'autre');await p.locator('#opf'+A[0]).locator('button.pri').click();await sleep(400);
  console.log('D due:',flat(await p.txt('#view')).match(/À payer[^]{0,50}/)?.[0]);
  const del=box().locator('.ops button:not(.seen)').first();await del.click();await del.click();await sleep(400);
  console.log('D ops:',JSON.stringify(await p.evaluate(()=>Object.values(window.__db.ops).map(o=>[o.amount,o.deleted]))),'| due',flat(await p.txt('#view')).match(/À payer[^]{0,50}/)?.[0]);
  await p.getByText(/^Supprimées/).click();await sleep(200);const rest=p.getByRole('button',{name:/Restaurer/}).first();console.log('D restore btn:',await rest.count());
  if(await rest.count()){await rest.click();await sleep(400)}
  console.log('D after restore:',JSON.stringify(await p.evaluate(()=>Object.values(window.__db.ops).map(o=>[o.amount,o.deleted]))),'| audit n',await p.evaluate(()=>Object.keys(window.__db.audit).length));
  console.log('D hist:',flat(await p.txt('#view')).match(/Historique des modifications[^]{0,200}/)?.[0]);
  console.log('D errs',p.errs);await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
