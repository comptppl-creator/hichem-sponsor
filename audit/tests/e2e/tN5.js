/* Vérifie les corrections des 3 experts (paiements, cartes USD, robustesse). node tN5.js [S1 S2 …] */
const {open,end}=require('./lib');
const A0='1312737906459609',TT2='7002',NOW=Date.parse('2026-12-15T14:00:00+01:00'),H=36e5;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const flat=s=>s.replace(/\n/g,'|');
const only=process.argv.slice(2);let fails=0;
const ok=(name,cond,info)=>{console.log((cond?'  OK   ':'  FAIL ')+name+(info!==undefined?' → '+info:''));if(!cond)fails++};
const base={billing:{[A0]:{opening:886.85,since:'2026-12-01'}},limits:{[A0]:{threshold:900,at:'2026-12-01'}}};
async function boot(name,cfg){const p=await open('n5'+name,cfg);await p.go();await p.waitDone();await sleep(250);
  p.usd=()=>p.txt('#usd');p.db=c=>p.evaluate(c=>Object.values(window.__db[c]),c);
  p.tile=async n=>{await p.locator('.cardtile',{has:p.locator('.k',{hasText:new RegExp('^'+n+'$')})}).click();await sleep(200)};
  p.acc=()=>p.locator('#view details.box',{has:p.locator(':scope > summary .card-h',{hasText:/^ecom 1$/})});
  return p}
const T={};
T.S1=async()=>{ // relevé saisi après le prélèvement réel : pas de double déduction
  const p=await boot('s1',{spendSince:13.15,seed:{...base,cards:{bybit:{name:'Bybit',opening:1000,since:'2026-12-15',at:NOW-H}}}});
  await p.tab('alertes');await p.getByRole('button',{name:'Meta a prélevé'}).click();await sleep(300);
  ok('S1 montant prérempli = min(dû, seuil)',await p.inputValue('#amt'+A0)==='900',await p.inputValue('#amt'+A0));
  await p.selectOption('#card'+A0,'bybit');await sleep(100);
  const q=await p.locator('#view label',{hasText:'inclut-il déjà ce paiement'}).count();ok('S1 question « déjà dans le solde ? » affichée',q===1);
  await p.locator('#amt'+A0).press('Enter');await sleep(300);
  ok('S1 refus sans réponse',(await p.db('ops')).length===0);
  await p.locator('#view label',{hasText:'inclut-il déjà'}).locator('select').selectOption('oui');
  await p.locator('#amt'+A0).press('Enter');await sleep(500);
  const ops=await p.db('ops');ok('S1 paiement enregistré avec cardIn',ops.length===1&&ops[0].cardIn===true&&ops[0].cur==='USD',JSON.stringify(ops));
  ok('S1 carte inchangée (1 000 $)',/1.000,00/.test(await p.usd()),await p.usd());
  ok('S1 dette réduite',/À payer[^]{0,40}0,00 \$/.test(flat(await p.txt('#view'))));
  ok('S1 toast avec Annuler',await p.locator('#toast button',{hasText:'Annuler'}).count()===1,await p.txt('#toast'));
  await p.locator('#toast button').click();await sleep(400);
  ok('S1 Annuler → suppression douce',(await p.db('ops'))[0].deleted===true);
  ok('S1 erreurs console',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.S2=async()=>{ // « non » → déduit ; paiement antérieur au relevé → non déduit automatiquement
  const p=await boot('s2',{spendSince:13.15,seed:{...base,cards:{bybit:{name:'Bybit',opening:1000,since:'2026-12-15',at:NOW-H}}}});
  await p.tab('paiements');await p.acc().locator(':scope > summary').click();
  await p.selectOption('#card'+A0,'bybit');await p.locator('#view label',{hasText:'inclut-il déjà'}).locator('select').selectOption('non');
  await p.fill('#amt'+A0,'100');await p.locator('#amt'+A0).press('Enter');await sleep(500);
  ok('S2 « non » → déduit (900 $)',/900,00/.test(await p.usd()),await p.usd());
  await p.selectOption('#card'+A0,'bybit');await p.fill('#amt'+A0,'50');
  await p.acc().locator('input[type=date]').first().fill('2026-12-14');await p.locator('#amt'+A0).press('Enter');await sleep(500);
  const ops=(await p.db('ops')).sort((a,b)=>a.amount-b.amount);ok('S2 antérieur au relevé → cardIn auto, non déduit',ops[0].amount===50&&ops[0].cardIn===true&&/900,00/.test(await p.usd()),await p.usd());
  ok('S2 libellé « déjà dans le solde relevé »',flat(await p.txt('#view')).includes('déjà dans le solde relevé'));
  await p.close2();
};
T.S3=async()=>{ // journal refusé : pas de « Non enregistré », pas de doublon
  const p=await boot('s3',{spendSince:13.15,writeFailColl:['audit'],seed:{...base,cards:{bybit:{name:'Bybit',opening:2000,since:'2026-12-14',at:NOW-30*H}}}});
  await p.tab('paiements');await p.acc().locator(':scope > summary').click();
  await p.selectOption('#card'+A0,'bybit');await p.fill('#amt'+A0,'900');await p.locator('#amt'+A0).press('Enter');await sleep(500);
  const v=flat(await p.txt('#view'));ok('S3 pas de « Non enregistré »',!v.includes('Non enregistré'));ok('S3 un seul paiement',(await p.db('ops')).length===1);
  ok('S3 note « non tracée »',v.includes('non tracée'));await p.close2();
};
T.S4=async()=>{ // double appui (écriture lente)
  const p=await boot('s4',{writeDelay:800,seed:{cards:{bybit:{name:'Bybit',opening:100,since:'2026-12-14',at:NOW-30*H}}}});
  await p.click('#usd');await sleep(300);await p.tile('Bybit');
  await p.locator('#cardpanel form').first().locator('input[type=number]').first().fill('50');
  const b=p.locator('#cardpanel form').first().locator('button.pri');await b.click();await b.click({force:true}).catch(()=>{});await sleep(1200);
  ok('S4 une seule recharge',(await p.db('cardops')).length===1,(await p.db('cardops')).length);
  ok('S4 solde 150',/150,00/.test(await p.usd()),await p.usd());await p.close2();
};
T.S5=async()=>{ // lecture des cartes en échec / en retard
  let p=await boot('s5a',{failColl:['cardops'],seed:{cards:{bybit:{name:'Bybit',opening:600,since:'2026-12-14',at:1}}}});
  ok('S5 en-tête « cartes non lues »',/non lues/.test(await p.usd()),await p.usd());
  await p.click('#usd');await sleep(300);const v=flat(await p.txt('#view'));
  ok('S5 note et pas de formulaire',v.includes('Cartes non lues')&&await p.locator('.cardtile').count()===0);await p.close2();
  p=await open('n5s5b',{collDelay:{cards:4000},seed:{cards:{bybit:{name:'Bybit',opening:600,since:'2026-12-14',at:1}}}});await p.go();await sleep(1500);
  ok('S5 « lecture… » pendant le chargement',/lecture/.test(await p.txt('#usd')),await p.txt('#usd'));await sleep(3500);
  ok('S5 puis solde',/600,00/.test(await p.txt('#usd')),await p.txt('#usd'));await p.close2();
};
T.S6=async()=>{ // garde-fou solde négatif
  const p=await boot('s6',{spendSince:13.15,seed:{...base,cards:{redotpay:{name:'RedotPay',opening:85.5,since:'2026-12-10',at:1}}}});
  await p.tab('paiements');await p.acc().locator(':scope > summary').click();
  await p.selectOption('#card'+A0,'redotpay');await p.fill('#amt'+A0,'905.40');
  ok('S6 aperçu du solde après paiement',flat(await p.txt('#view')).includes('après ce paiement'));
  await p.locator('#amt'+A0).press('Enter');await sleep(300);
  ok('S6 avertissement',flat(await p.txt('#view')).includes('n\'a que 85,50')&&(await p.db('ops')).length===0);
  await p.locator('#amt'+A0).press('Enter');await sleep(500);
  ok('S6 2e appui confirme',(await p.db('ops')).length===1);
  ok('S6 en-tête signale carte négative',/carte négative/.test(await p.usd()),await p.usd());
  await p.tab('alertes');ok('S6 alerte « Carte en solde négatif »',flat(await p.txt('#view')).includes('Carte en solde négatif'));await p.close2();
};
T.S7=async()=>{ // ajustement garde l'historique ; confirmation liée à la valeur
  const p=await boot('s7',{seed:{cards:{bybit:{name:'Bybit',opening:600,since:'2026-12-14',at:1}},cardops:{r1:{card:'bybit',date:'2026-12-14',amount:50,note:'r',createdAt:2}}}});
  await p.click('#usd');await sleep(300);await p.tile('Bybit');
  await p.getByText('Corriger avec mon relevé').click();const inp=p.locator('#cardpanel details.setup:has-text("Corriger") form input');
  await inp.fill('900');await inp.press('Enter');await sleep(200);
  await inp.fill('700');await inp.press('Enter');await sleep(300);
  ok('S7 confirmation liée à la valeur (rien écrit)',(await p.db('cardops')).length===1);
  await p.locator('#cardpanel details.setup:has-text("Corriger") form input').press('Enter');await sleep(500);
  const co=await p.db('cardops');ok('S7 ajustement +50 noté, historique gardé',co.length===2&&co.some(o=>o.adj&&o.amount===50),JSON.stringify(co));
  ok('S7 solde 700',/700,00/.test(await p.usd()),await p.usd());await p.close2();
};
T.S8=async()=>{ // transfert entre cartes, suppression et restauration en bloc
  const p=await boot('s8',{seed:{cards:{bybit:{name:'Bybit',opening:600,since:'2026-12-14',at:1},bybit_mom:{name:'Bybit mom',opening:0,since:'2026-12-14',at:1}}}});
  await p.click('#usd');await sleep(300);await p.tile('Bybit');const f=p.locator('#cardpanel form').first();
  await f.locator('select').selectOption('x:bybit_mom');await f.locator('input[type=number]').nth(0).fill('100');await f.locator('input[type=number]').nth(1).fill('1');await f.locator('button.pri').click();await sleep(500);
  ok('S8 transfert : 499 + 100',/599,00/.test(await p.usd())&&(await p.db('cardops')).length===2,await p.usd());
  const del=p.locator('#cardpanel .ops button:not(.seen)').first();await del.click();await del.click();await sleep(500);
  ok('S8 suppression des deux jambes',(await p.db('cardops')).every(o=>o.deleted),await p.usd());
  await p.getByText(/^Supprimés/).click();await p.locator('#cardpanel').getByRole('button',{name:/Restaurer/}).first().click();await sleep(500);
  ok('S8 restauration des deux',(await p.db('cardops')).every(o=>!o.deleted)&&/599,00/.test(await p.usd()),await p.usd());await p.close2();
};
T.S9=async()=>{ // TikTok EUR : libellé TikTok, devise stockée, non déduit en USD
  const p=await boot('s9',{seed:{billing:{[TT2]:{opening:50,since:'2026-12-01'}},cards:{bybit:{name:'Bybit',opening:600,since:'2026-12-10',at:1}}}});
  await p.tab('paiements');const acc=p.locator('#view details.box',{has:p.locator(':scope > summary .card-h',{hasText:/TT Shop B/})});await acc.locator(':scope > summary').click();
  ok('S9 bouton « TikTok a prélevé »',await acc.getByRole('button',{name:'TikTok a prélevé ma carte'}).count()===1);
  await acc.getByRole('button',{name:'TikTok a prélevé ma carte'}).click();await sleep(300);
  await p.selectOption('#card'+TT2,'bybit');await p.locator('#amt'+TT2).press('Enter');await sleep(500);
  const o=(await p.db('ops'))[0];ok('S9 devise EUR stockée',o&&o.cur==='EUR'&&o.note==='Prélevé par TikTok',JSON.stringify(o));
  ok('S9 carte non déduite (600)',/600,00/.test(await p.usd()),await p.usd());await p.close2();
};
T.S10=async()=>{ // brouillons Bybit / Bybit mom indépendants ; carte habituelle présélectionnée
  const p=await boot('s10',{spendSince:13.15,seed:{...base,ops:{o1:{account:A0,date:'2026-12-10',type:'paiement',amount:10,card:'binance',createdAt:5}}}});
  await p.click('#usd');await sleep(300);await p.tile('Bybit mom');await p.locator('#cardpanel form input').fill('77');
  await p.tile('Bybit');await p.locator('#cardpanel form input').fill('500');await p.locator('#cardpanel form input').press('Enter');await sleep(500);
  await p.tile('Bybit mom');ok('S10 brouillon Bybit mom gardé',await p.locator('#cardpanel form input').inputValue()==='77');
  await p.tab('alertes');await p.getByRole('button',{name:'Meta a prélevé'}).click();await sleep(300);
  ok('S10 carte habituelle présélectionnée (Binance)',await p.inputValue('#card'+A0)==='binance');await p.close2();
};
T.S11=async()=>{ // outil Claude lire_cartes ; lire_operations avec carte
  const p=await boot('s11',{seed:{...base,cards:{bybit:{name:'Bybit',opening:600,since:'2026-12-10',at:1}},cardops:{r:{card:'bybit',date:'2026-12-12',amount:40,createdAt:3}},ops:{o:{account:A0,date:'2026-12-13',type:'paiement',amount:100,card:'bybit',createdAt:4,cur:'USD'}}},toolCalls:[['lire_cartes'],['lire_operations',{compte:'ecom 1'}]]});
  await p.click('#chatBtn');await sleep(200);await p.fill('#view form.ask input','cartes ?');await p.click('#chatGo');await sleep(2500);
  const out=await p.evaluate(()=>window.__toolOut);console.log(out.join('\n----\n'));
  ok('S11 lire_cartes : solde 540 et mouvements datés',/Bybit\|540/.test(out[0])&&/2026-12-13\|Bybit\|paiement pub\|-100/.test(out[0]));
  ok('S11 lire_operations : colonne carte',/\|Bybit\|/.test(out[1]));await p.close2();
};
T.S12=async()=>{ // solde de départ recopié aujourd'hui : dépense du jour non recomptée ; prévision
  const p=await boot('s12',{spendSince:20,seed:{limits:{[A0]:{threshold:900,at:'2026-12-01'}}}});
  await p.tab('paiements');await p.acc().locator(':scope > summary').click();await p.acc().locator('details.setup > summary',{hasText:/^Solde de départ$/}).click();
  const f=p.acc().locator('details.setup',{hasText:'Solde de départ'}).locator('form');
  await f.locator('input[type=number]').fill('300');await f.locator('input[type=checkbox]').check();await f.locator('button').click();await sleep(600);
  const b=(await p.db('billing'))[0];ok('S12 base = dépense du jour enregistrée',b&&b.base>0,JSON.stringify(b));
  const v=flat(await p.txt('#view'));ok('S12 dette = 300 (pas 300 + dépense du jour)',/ecom 1\|300,00 \$/.test(v),v.match(/ecom 1\|[^|]*/)?.[0]);
  ok('S12 prévision affichée',/Prélèvement estimé/.test(v));await p.close2();
};
T.S13=async()=>{ // alerte « Cartes USD à recharger »
  const p=await boot('s13',{spendSince:13.15,seed:{...base,cards:{bybit:{name:'Bybit',opening:100,since:'2026-12-10',at:1}}}});
  ok('S13 en-tête « à recharger »',/à recharger/.test(await p.usd()),await p.usd());
  ok('S13 alerte',flat(await p.txt('#view')).includes('Cartes USD à recharger'));await p.close2();
};
(async()=>{for(const k of Object.keys(T)){if(only.length&&!only.includes(k))continue;console.log('== '+k);try{await T[k]()}catch(e){fails++;console.log('  FAIL exception',String(e.message).split('\n')[0])}}
  await end();console.log(fails?fails+' échec(s)':'TOUT OK');process.exit(fails?1:0)})();
