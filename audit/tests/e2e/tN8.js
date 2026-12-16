/* « C'est réglé » partout, relire un seul compte, résultats TikTok. node tN8.js [A1 …] */
const {open,end}=require('./lib');
const A0='1312737906459609',A1='1133314499468249';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const flat=s=>s.replace(/\n/g,'|');
const only=process.argv.slice(2);let fails=0;
const ok=(n,c,i)=>{console.log((c?'  OK   ':'  FAIL ')+n+(i!==undefined?' → '+i:''));if(!c)fails++};
async function boot(n,cfg){const p=await open('n8'+n,cfg);await p.go();await p.waitDone();await sleep(400);p.db=c=>p.evaluate(c=>Object.values(window.__db[c]||{}),c);
  p.alert=t=>p.locator('#view .alert',{hasText:t}).first();p.kinds=()=>p.evaluate(()=>[...document.querySelectorAll('#view .alert')].map(a=>a.querySelector('div > div:nth-child(2)')?.textContent));return p}
const T={};
T.A1=async()=>{ // chaque alerte a « C'est réglé »
  const p=await boot('a1',{seed:{billing:{[A0]:{opening:886.85,since:'2026-12-01'}},limits:{[A0]:{threshold:900,at:'2026-12-01'}},cards:{bybit:{name:'Bybit',opening:10,since:'2026-12-14',at:1}}},spendSince:13.15});
  const all=await p.locator('#view .alert').count(),withBtn=await p.locator('#view .alert:has(button:has-text("C\'est réglé"))').count();
  console.log('   alertes :',(await p.kinds()).join(' / '));
  ok('A1 toutes les alertes ont « C\'est réglé »',all>0&&all===withBtn,withBtn+'/'+all);
  ok('A1 seuil : « Meta a prélevé » gardé',await p.alert('Seuil de paiement').locator('button',{hasText:'a prélevé'}).count()===1);
  ok('A1 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.A2=async()=>{ // régler un arrêt, un budget, un seuil, une carte ; réafficher
  const p=await boot('a2',{seed:{billing:{[A0]:{opening:886.85,since:'2026-12-01'}},limits:{[A0]:{threshold:900,at:'2026-12-01'}},cards:{bybit:{name:'Bybit',opening:10,since:'2026-12-14',at:1}}},spendSince:13.15});
  const before=await p.locator('#view .alert').count();
  for(const t of ['Ne consomme pas','Seuil de paiement','Cartes USD à recharger']){
    const a=p.alert(t);if(!(await a.count())){ok('A2 alerte présente : '+t,false);continue}
    await a.locator('button',{hasText:"C'est réglé"}).click();await sleep(500);
  }
  const res=await p.db('resolved');console.log('   réglées :',res.length,JSON.stringify(Object.keys(await p.evaluate(()=>window.__db.resolved))));
  ok('A2 trois alertes enregistrées comme réglées',res.length===3);
  ok('A2 trois alertes masquées',await p.locator('#view .alert').count()===before-3,before+' → '+(await p.locator('#view .alert').count()));
  const keys=Object.keys(await p.evaluate(()=>window.__db.resolved));
  ok('A2 clés stables (arrêt du jour, seuil, cartes)',keys.some(k=>k.startsWith('stop_'))&&keys.includes('th_'+A0)&&keys.includes('cards_low'),keys.join(','));
  const gone=p.locator('#view details',{hasText:'Marquées réglées'});ok('A2 listées dans « Marquées réglées (3) »',/Marquées réglées \(3\)/.test(await gone.innerText()));
  await gone.locator('summary').click();await gone.locator('button',{hasText:'Réafficher'}).first().click();await sleep(500);
  ok('A2 réafficher',(await p.db('resolved')).length===2&&await p.locator('#view .alert').count()===before-2);
  ok('A2 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.A3=async()=>{ // un seuil réglé revient quand il passe de « proche » à « atteint »
  const p=await boot('a3',{seed:{billing:{[A0]:{opening:886.85,since:'2026-12-01'}},limits:{[A0]:{threshold:900,at:'2026-12-01'}},resolved:{['th_'+A0]:{ids:[A0],at:Date.now(),day:'2026-12-15',sig:'near|900'}}},spendSince:13.15});
  ok('A3 réglé quand « proche » mais revenu car « atteint »',await p.alert('Seuil de paiement atteint').count()===1);
  ok('A3 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.A4=async()=>{ // budget inhabituel (onglet Sponsors masque les chips budget, mais l'alerte existe) + fin proche
  const p=await boot('a4',{});
  const fin=p.locator('#view h2',{hasText:'Fin proche'});
  if(await fin.count()){const it=p.locator('#view .alert',{hasText:'proposer le renouvellement'}).first();
    ok('A4 fin proche : bouton',await it.locator('button',{hasText:"C'est réglé"}).count()===1);
    await it.locator('button',{hasText:"C'est réglé"}).click();await sleep(500);
    ok('A4 fin proche masquée',await p.locator('#view .alert',{hasText:'proposer le renouvellement'}).count()===0&&Object.keys(await p.evaluate(()=>window.__db.resolved)).some(k=>k.startsWith('end_')));
  }else console.log('   (pas de fin proche dans ces données)');
  const bud=p.alert('que d\'habitude');
  if(await bud.count()){await bud.locator('button',{hasText:"C'est réglé"}).click();await sleep(500);ok('A4 budget réglé',Object.keys(await p.evaluate(()=>window.__db.resolved)).some(k=>k.startsWith('bud_')))}
  else console.log('   (pas d\'alerte budget dans ces données)');
  ok('A4 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.R1=async()=>{ // compte Meta en erreur : relire seulement lui
  const p=await boot('r1',{fail:{[A1]:'error'}});
  const n=p.locator('#notes .note',{hasText:'la marque'});
  ok('R1 compte non lu signalé avec bouton',await n.locator('button',{hasText:'Relire ce compte'}).count()===1,flat(await p.txt('#notes')));
  await p.evaluate(()=>{window.__CFG.fail={};window.__LOG.length=0});
  await n.locator('button',{hasText:'Relire ce compte'}).click();await sleep(2500);
  const log=await p.evaluate(()=>window.__LOG.map(l=>l.acct+'|'+l.tool));
  const others=log.filter(l=>!l.startsWith(A1+'|'));
  ok('R1 seul ce compte est relu',log.length>0&&others.length===0,others.slice(0,5).join(','));
  ok('R1 compte maintenant lu',await p.evaluate(id=>!document.getElementById('notes').textContent.includes('la marque : non lu'),A1));
  ok('R1 message',/✓ la marque relu/.test(await p.txt('#toast')),await p.txt('#toast'));
  ok('R1 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.R2=async()=>{ // compte TikTok en erreur ; liste TikTok en erreur
  let p=await boot('r2',{ttFailAcc:'7002'});
  const n=p.locator('#notes .note',{hasText:'TT Shop B'});
  ok('R2 TikTok non lu signalé',await n.locator('button',{hasText:'Relire ce compte'}).count()===1,flat(await p.txt('#notes')));
  await p.evaluate(()=>{window.__CFG.ttFailAcc=null;window.__LOG.length=0});
  await n.locator('button').click();await sleep(2500);
  const log=await p.evaluate(()=>window.__LOG.map(l=>l.acct+'|'+l.tool));
  ok('R2 seul ce compte TikTok relu',log.length>0&&log.every(l=>l.startsWith('7002|')),log.slice(0,6).join(','));
  ok('R2 lu',!(await p.txt('#notes')).includes('TT Shop B'));
  ok('R2 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
  p=await boot('r2b',{ttFail:'all'});
  const t=p.locator('#notes .note',{hasText:'TikTok non lu'});
  ok('R2b liste TikTok non lue : « Relire TikTok »',await t.locator('button',{hasText:'Relire TikTok'}).count()===1);
  await p.evaluate(()=>{window.__CFG.ttFail=null;window.__LOG.length=0});
  await t.locator('button').click();await sleep(3000);
  const log2=await p.evaluate(()=>window.__LOG.map(l=>l.server+'|'+l.tool));
  ok('R2b seul TikTok relu (aucun appel Meta)',log2.length>0&&log2.every(l=>!l.startsWith('meta')),log2.filter(l=>l.startsWith('meta')).slice(0,3).join(','));
  ok('R2b TikTok lu',!(await p.txt('#notes')).includes('TikTok non lu')&&(await p.evaluate(()=>document.getElementById('maj').textContent)).includes('9/9'),await p.evaluate(()=>document.getElementById('maj').textContent));
  ok('R2b erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.R3=async()=>{ // pendant une relecture, le bouton est désactivé ; barre « Par compte » a aussi le bouton
  const p=await boot('r3',{fail:{[A1]:'error'},slow:{[A1]:1500}});
  await p.evaluate(()=>{window.__CFG.fail={}});
  const b=p.locator('#notes .note',{hasText:'la marque'}).locator('button');await b.click();await sleep(300);
  ok('R3 bouton « Lecture… » désactivé',await p.locator('#notes button[data-retry="'+A1+'"]').isDisabled()&&/Lecture…/.test(await p.locator('#notes button[data-retry="'+A1+'"]').innerText()));
  await sleep(3500);await p.tab('sponsors');
  ok('R3 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.T1=async()=>{ // détail TikTok : résultats de la campagne = somme des ad groups (TikTok renvoie 0 au niveau campagne), pubs sans dépense masquées
  const p=await boot('t1',{});
  await p.tab('sponsors');await p.locator('.sponsor',{hasText:'TT Venom'}).locator('button',{hasText:'Détail'}).click();await sleep(1200);
  const v=flat(await p.txt('#view'));console.log('   ',v.slice(0,420));
  const kp=await p.evaluate(()=>[...document.querySelectorAll('#view .kp > div')].map(d=>d.textContent));
  ok('T1 résultats campagne = 3 (et non 0)',kp[0]&&/^3/.test(kp[0]),kp.join(' | '));
  ok('T1 coût par résultat = 10 / 3 = 3,33',kp[1]&&/3,33/.test(kp[1]),kp[1]);
  ok('T1 2 pubs affichées sur 4 (2 sans dépense)',/2 pub\(s\)/.test(kp[5]||'')&&/2 pub\(s\) sans dépense sur la période non affichée/.test(v),kp[5]);
  ok('T1 lecture filtrée sur la campagne',await p.evaluate(()=>window.__ttFilter>=2));
  ok('T1 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
(async()=>{for(const [n,f] of Object.entries(T)){if(only.length&&!only.includes(n))continue;console.log('== '+n);try{await f()}catch(e){ok('exception',false,String(e).slice(0,300))}}
  await end();console.log(fails?fails+' échec(s)':'TOUT OK');process.exit(fails?1:0)})();
