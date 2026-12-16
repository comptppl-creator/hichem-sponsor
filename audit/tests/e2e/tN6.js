/* Les 8 options : facturation clients, taux DA, brief, saisie rapide, pointage, frais % carte, export, rappels. node tN6.js [O1 …] */
const {open,end}=require('./lib');
const A0='1312737906459609',NOW=Date.parse('2026-12-15T14:00:00+01:00');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const flat=s=>s.replace(/\n/g,'|');
const only=process.argv.slice(2);let fails=0;
const ok=(n,c,i)=>{console.log((c?'  OK   ':'  FAIL ')+n+(i!==undefined?' → '+i:''));if(!c)fails++};
const base={billing:{[A0]:{opening:886.85,since:'2026-12-01'}},limits:{[A0]:{threshold:900,at:'2026-12-01'}}};
async function boot(n,cfg){const p=await open('n6'+n,cfg);await p.go();await p.waitDone();await sleep(300);p.db=c=>p.evaluate(c=>Object.values(window.__db[c]),c);return p}
const T={};
T.O1=async()=>{ // taux du dollar + DA partout
  const p=await boot('o1',{spendSince:13.15,seed:{...base,cards:{bybit:{name:'Bybit',opening:1000,since:'2026-12-10',at:1}}}});
  await p.tab('paiements');const f=p.locator('#view details.setup',{hasText:'Taux du dollar'}).locator('form');
  await f.locator('input').first().fill('250');await f.locator('button').click();await sleep(400);
  ok('O1 taux enregistré',(await p.db('settings'))[0]?.rate===250,JSON.stringify(await p.db('settings')));
  const v=flat(await p.txt('#view'));ok('O1 dette en DA',/≈ 225.000 DA/.test(v),v.match(/À payer[^]{0,80}/)?.[0]);ok('O1 cartes en DA',/\(≈ 250.000 DA\)/.test(v));
  await p.tab('alertes');ok('O1 brief en DA',/250.000 DA/.test(flat(await p.txt('#view'))));
  ok('O1 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.O2=async()=>{ // facturation client : réglage, dépense depuis date, marge, encaissement DA, reste
  const p=await boot('o2',{seed:{settings:{main:{rate:250}},pagemap:{p828:{kind:'page',pid:'828',client:'mn shop',label:'Mn Shop',at:1}}}});
  await p.tab('clients');const d=p.locator('#view details.box[data-client]',{hasText:'MN Shop msg'}).first();await d.locator(':scope > summary').click();await sleep(200);
  const f=d.locator('details.setup',{hasText:'Suivre la facturation'}).locator('form');
  await f.locator('input[type=date]').fill('2026-12-01');await f.locator('input[type=number]').fill('20');await f.locator('button').click();await sleep(1500);await p.keyboard.press('Escape');await sleep(200);
  const cb=await p.db('clientbill');ok('O2 réglage enregistré',cb.length===1&&cb[0].marge===20&&cb[0].since==='2026-12-01',JSON.stringify(cb));
  const txt=flat(await d.innerText());console.log('   ',txt.match(/Facturation[^]{0,220}/)?.[0]);
  ok('O2 calcul affiché',/Dépense .* \+ marge 20 % = /.test(txt));
  const spend=Number((txt.match(/Dépense ([\d\s ]+,\d\d)/)||[])[1]?.replace(/\s| | /g,'').replace(',','.'));
  ok('O2 dépense lue depuis la date (campagnes MN Shop)',spend>0,spend);
  await d.locator('form[id^=rcf] input[type=number]').fill('25000');await d.locator('form[id^=rcf] button.pri').click();await sleep(500);
  const r=await p.db('receipts');ok('O2 encaissement DA avec taux',r.length===1&&r[0].cur==='DZD'&&r[0].rate===250,JSON.stringify(r));
  const txt2=flat(await d.innerText());const left=Number((txt2.match(/Reste à encaisser\|([\d\s ]+,\d\d)/)||[])[1]?.replace(/\s| | /g,'').replace(',','.'));
  ok('O2 reste = dépense × 1,2 − 100 $',Math.abs(left-(spend*1.2-100))<0.02,left+' vs '+(spend*1.2-100));
  ok('O2 boîte « Facturation clients » en haut',flat(await p.txt('#view')).startsWith('Facturation clients'));
  ok('O2 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.O3=async()=>{ // brief + copie + rappels
  const p=await boot('o3',{spendSince:13.15,seed:{...base,reminders:{r1:{text:'Relancer Venom',date:'2026-12-14',done:false,createdAt:1}}}});
  const v=flat(await p.txt('#view'));ok('O3 brief en tête',v.startsWith('Aujourd\'hui'));ok('O3 rappel en retard affiché',v.includes('Rappel (en retard, 2026-12-14) : Relancer Venom'));
  ok('O3 seuil dans le brief',v.includes('À payer : ecom 1'));
  await p.getByRole('button',{name:/^Fait : Relancer Venom/}).click();await sleep(400);
  ok('O3 rappel marqué fait',(await p.db('reminders'))[0].done===true);
  await p.getByText(/^Rappels/).click();const f=p.locator('#view details.setup',{hasText:'Rappels'}).locator('form');
  await f.locator('input[type=text]').fill('Payer RedotPay');await f.locator('input[type=date]').fill('2026-12-17');await f.locator('button').click();await sleep(400);
  ok('O3 rappel futur ajouté',(await p.db('reminders')).some(r=>r.text==='Payer RedotPay'&&r.date==='2026-12-17'));
  ok('O3 « 1 à venir »',flat(await p.txt('#view')).includes('Rappels (1 à venir)'));
  ok('O3 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.O4=async()=>{ // saisie rapide : paiement, recharge, transfert, encaissement, erreur
  const p=await boot('o4',{spendSince:13.15,seed:{...base,settings:{main:{rate:250}},cards:{bybit:{name:'Bybit',opening:1000,since:'2026-12-10',at:1},binance:{name:'Binance',opening:300,since:'2026-12-10',at:1}},clientbill:{x:{key:'mn shop',name:'MN Shop msg',since:'2026-12-01',marge:10,at:1}}}});
  const q=async t=>{await p.tab('alertes');const f=p.locator('#view form.quick');await f.locator('input').fill(t);await f.locator('input').press('Enter');await sleep(400)};
  await q('bybit 900 ecom 1');ok('O4 paiement → onglet Paiements, carte et montant',await p.inputValue('#amt'+A0)==='900'&&await p.inputValue('#card'+A0)==='bybit');
  await q('ecom 1 khlast 450,5 bybit');ok('O4 chiffre du nom ignoré, virgule décimale',await p.inputValue('#amt'+A0)==='450.5',await p.inputValue('#amt'+A0));
  await q('recharge binance 200');const f1=p.locator('#cardpanel form').first();
  ok('O4 recharge préparée',await f1.locator('select').inputValue()==='in'&&await f1.locator('input[type=number]').first().inputValue()==='200');
  await q('7awel binance bybit 100 frais 1');const f2=p.locator('#cardpanel form').first();
  ok('O4 transfert préparé',await f2.locator('select').inputValue()==='x:bybit'&&await f2.locator('input[type=number]').nth(1).inputValue()==='1');
  await f2.locator('button.pri').click();await sleep(500);ok('O4 transfert enregistré',(await p.db('cardops')).length===2);
  await q('mn shop 50000 da');ok('O4 encaissement préparé (onglet Clients)',await p.locator('#view form[id^=rcf] input[type=number]').first().inputValue()==='50000');
  await q('bonjour');ok('O4 message d\'aide',flat(await p.txt('#view')).includes('Exemples'));
  ok('O4 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.O5=async()=>{ // pointage relevé
  const p=await boot('o5',{spendSince:13.15,seed:{...base,cards:{bybit:{name:'Bybit',opening:1000,since:'2026-12-10',at:1}},ops:{o1:{account:A0,date:'2026-12-12',type:'paiement',amount:100,card:'bybit',cur:'USD',createdAt:5}}}});
  ok('O5 brief : 1 à pointer',flat(await p.txt('#view')).includes('1 paiement(s)/mouvement(s) à pointer'));
  await p.tab('paiements');await p.evaluate(id=>{document.getElementById('opf'+id).closest('details').open=true},A0);
  await p.locator('#view .ops button.seen').first().click();await sleep(400);
  ok('O5 paiement pointé',(await p.db('ops'))[0].seen===true);
  ok('O5 bouton « ✓ Relevé »',await p.locator('#view .ops button.seen.on').count()>=1);
  await p.tab('alertes');ok('O5 plus rien à pointer',!flat(await p.txt('#view')).includes('à pointer'));await p.close2();
};
T.O6=async()=>{ // frais % de carte
  const p=await boot('o6',{spendSince:13.15,seed:{...base,cards:{bybit:{name:'Bybit',opening:1000,since:'2026-12-10',at:1}}}});
  await p.click('#usd');await sleep(300);await p.locator('.cardtile').first().click();await sleep(200);
  await p.getByText(/^Frais de paiement/).click();const f=p.locator('#cardpanel details.setup',{hasText:'Frais de paiement'}).locator('form');
  await f.locator('input').fill('2');await f.locator('button').click();await sleep(400);
  const c=(await p.db('cards'))[0];ok('O6 frais enregistrés, solde gardé',c.feePct===2&&c.opening===1000&&c.since==='2026-12-10',JSON.stringify(c));
  await p.evaluate(id=>{document.getElementById('opf'+id).closest('details').open=true},A0);
  await p.selectOption('#card'+A0,'bybit');await p.fill('#amt'+A0,'900');
  ok('O6 aperçu avec frais',flat(await p.txt('#view')).includes('frais 2 % : 18,00 $'));
  await p.locator('#amt'+A0).press('Enter');await sleep(500);
  const o=(await p.db('ops'))[0];ok('O6 cardFee stocké',o.cardFee===18,JSON.stringify(o));
  ok('O6 carte : 1000 − 918 = 82',/82,00/.test(await p.txt('#usd')),await p.txt('#usd'));
  ok('O6 dette : paiement 900 seulement',/À payer[^]{0,60}0,00 \$/.test(flat(await p.txt('#view'))));await p.close2();
};
T.O7=async()=>{ // export CSV
  const p=await boot('o7',{seed:{...base,cards:{bybit:{name:'Bybit',opening:1000,since:'2026-12-01',at:1}},cardops:{c1:{card:'bybit',date:'2026-12-05',amount:50,note:'recharge; "test"',createdAt:2}},ops:{o1:{account:A0,date:'2026-12-12',type:'paiement',amount:100.5,card:'bybit',cur:'USD',createdAt:5,seen:true},o2:{account:A0,date:'2026-11-20',type:'frais',amount:3,cur:'USD',createdAt:1}},receipts:{r1:{client:'mn shop',name:'MN Shop msg',date:'2026-12-03',amount:25000,cur:'DZD',rate:250,createdAt:3}}}});
  await p.tab('paiements');await p.getByText(/^Exporter un mois/).click();
  const csv=await p.evaluate(()=>[...document.querySelectorAll('#view code')].map(c=>c.textContent).find(t=>t.startsWith('type;')));
  console.log(csv);
  ok('O7 en-tête + 3 lignes du mois (frais de novembre exclu)',csv&&csv.split('\r\n').length===4);
  ok('O7 décimale à virgule et guillemets échappés',csv.includes(';100,5;')&&csv.includes('"recharge; ""test"""'));
  await p.getByRole('button',{name:'Télécharger CSV'}).click();await sleep(300);const sv=await p.evaluate(()=>window.__saved||[]);
  ok('O7 téléchargement via downloads.save',sv.length===1&&sv[0].filename==='paiements-2026-12.csv'&&sv[0].data.startsWith('\ufeff'),JSON.stringify(sv.map(x=>x.filename)));await p.close2();
};
T.O7b=async()=>{ // pas de downloads : bouton caché ; erreur hôte : copie
  let p=await boot('o7b',{seed:{...base},noDownloads:true});await p.tab('paiements');await p.getByText(/^Exporter un mois/).click();
  ok('O7b sans downloads : bouton caché',!(await p.getByRole('button',{name:'Télécharger CSV'}).isVisible()));ok('O7b Copier visible',await p.getByRole('button',{name:'Copier'}).last().isVisible());await p.close2();
  p=await boot('o7c',{seed:{...base},saveErr:'host_unavailable'});await p.tab('paiements');await p.getByText(/^Exporter un mois/).click();
  await p.getByRole('button',{name:'Télécharger CSV'}).click();await sleep(400);
  ok('O7b erreur hôte : message copie + bouton retiré',/CSV est copié/.test(await p.txt('#toast'))&&!(await p.getByRole('button',{name:'Télécharger CSV'}).isVisible()),await p.txt('#toast'));await p.close2();
};
T.O8=async()=>{ // outils Claude
  const p=await boot('o8',{seed:{settings:{main:{rate:250}},clientbill:{x:{key:'mn shop',name:'MN Shop msg',since:'2026-12-01',marge:10,at:1}}},toolCalls:[['lire_facturation']]});
  await p.tab('clients');await sleep(1200);await p.keyboard.press('Escape');await sleep(200);
  await p.click('#chatBtn');await sleep(200);await p.fill('#view form.ask input','facturation ?');await p.click('#chatGo');await sleep(2500);
  const r=await p.evaluate(()=>({out:window.__toolOut,first:String(window.__sampleMsgs[0].content)}));console.log(r.out[0]);
  ok('O8 lire_facturation',/MN Shop msg\|2026-12-01\|10\|/.test(r.out[0]));ok('O8 brief dans le résumé',r.first.includes('#brief du jour')&&r.first.includes('taux 1 $ = 250 DA'));await p.close2();
};
(async()=>{for(const k of Object.keys(T)){if(only.length&&!only.includes(k))continue;console.log('== '+k);try{await T[k]()}catch(e){fails++;console.log('  FAIL exception',String(e.message).split('\n')[0])}}
  await end();console.log(fails?fails+' échec(s)':'TOUT OK');process.exit(fails?1:0)})();
