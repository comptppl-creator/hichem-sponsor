/* Facturation par page Facebook confirmée (fenêtre) et en $ / €. node tN7.js [P1 …] */
const {open,end}=require('./lib');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));const flat=s=>s.replace(/\n/g,'|');
const only=process.argv.slice(2);let fails=0;
const ok=(n,c,i)=>{console.log((c?'  OK   ':'  FAIL ')+n+(i!==undefined?' → '+i:''));if(!c)fails++};
const num=t=>Number(String(t).replace(/[^\d,.-]/g,'').replace(/\./g,'').replace(',','.'));
async function boot(n,cfg){const p=await open('n7'+n,cfg);await p.go();await p.waitDone();await sleep(300);p.db=c=>p.evaluate(c=>Object.values(window.__db[c]),c);
  p.dlg=()=>p.locator('#mapdlg');p.item=t=>p.locator('#mapdlg .mapitem',{hasText:t}).first();p.isOpen=()=>p.evaluate(()=>!!document.getElementById('mapdlg')&&document.getElementById('mapdlg').open);return p}
const MN={x:{key:'mn shop',name:'MN Shop msg',since:'2026-12-01',marge:20,at:1}};
const T={};
T.P1=async()=>{ // fenêtre ouverte toute seule, propositions page/campagne, rien facturé avant confirmation
  const p=await boot('p1',{seed:{settings:{main:{rate:250}},clientbill:MN}});
  await p.tab('clients');await sleep(1500);
  ok('P1 fenêtre ouverte automatiquement',await p.isOpen());
  const mn=flat(await p.item('Page : Mn Shop').innerText());
  ok('P1 Mn Shop : page et campagne concordent',/✓ Page et campagne indiquent le même client : MN Shop/.test(mn),mn);
  ok('P1 Mn Shop : client présélectionné',await p.item('Page : Mn Shop').locator('select').inputValue()==='mn shop');
  ok('P1 Mn Shop : dépense 1 075 $',/1.075,00.\$/.test(mn),mn);
  const ag=flat(await p.item('Page : wirtze gym shop').innerText());
  ok('P1 AG Sho sur une autre page : alerte',/⚠ Nom de page non reconnu ; la campagne indique AG Sho/.test(ag),ag);
  const hs=flat(await p.item('Page : Hichem bendjeddou sponsor').innerText());
  ok('P1 page agence : plusieurs clients possibles',/⚠ Plusieurs clients possibles/.test(hs)&&await p.item('Page : Hichem bendjeddou sponsor').locator('select').inputValue()==='',hs);
  ok('P1 page partagée proposée',await p.item('Page : Hichem bendjeddou sponsor').locator('select option[value="*"]').count()===1);
  await p.keyboard.press('Escape');await sleep(200);
  ok('P1 fenêtre fermée et pas rouverte',!(await p.isOpen()));
  const d=p.locator('#view details.box[data-client]',{hasText:'MN Shop msg'}).first();if(!(await d.evaluate(x=>x.open)))await d.locator(':scope > summary').click();await sleep(300);
  const t=flat(await d.innerText());
  ok('P1 rien facturé avant confirmation',/Aucune dépense confirmée/.test(t)&&/À confirmer : /.test(t),t.match(/Facturation[^]{0,200}/)?.[0]);
  await p.tab('alertes');ok('P1 brief : pages à confirmer',/page\(s\)\/campagne\(s\) à confirmer/.test(flat(await p.txt('#view'))));
  ok('P1 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.P2=async()=>{ // confirmer → facturé ; « Pas à facturer » ; tout confirmer les concordantes ; modifier
  const p=await boot('p2',{seed:{settings:{main:{rate:250}},clientbill:MN}});
  await p.tab('clients');await sleep(1500);
  await p.item('Page : Mn Shop').locator('button.pri').click();await sleep(500);
  const pm=await p.db('pagemap');ok('P2 correspondance enregistrée',pm.some(x=>x.pid==='828'&&x.client==='mn shop'&&x.label==='Mn Shop'),JSON.stringify(pm));
  ok('P2 Mn Shop retiré de la liste',await p.locator('#mapdlg .mapitem',{hasText:'Page : Mn Shop'}).count()===0);
  await p.item('Page : wirtze gym shop').locator('select').selectOption('-');await p.item('Page : wirtze gym shop').locator('button.pri').click();await sleep(500);
  ok('P2 « Pas à facturer » enregistré',(await p.db('pagemap')).some(x=>x.pid==='512'&&x.client===''));
  const au=await p.db('audit');ok('P2 journal',au.filter(a=>a.what==='correspondance'||JSON.stringify(a).includes('correspondance')).length>=2,au.length);
  await p.keyboard.press('Escape');await sleep(300);
  const d=p.locator('#view details.box[data-client]',{hasText:'MN Shop msg'}).first();if(!(await d.evaluate(x=>x.open)))await d.locator(':scope > summary').click();await sleep(300);
  const t=flat(await d.innerText());
  ok('P2 facturé : 1 075 × 1,2 = 1 290 $',/Dépense 1.075,00.\$ \+ marge 20 % = 1.290,00.\$/.test(t),t.match(/Dépense[^|]*/)?.[0]);
  ok('P2 pages comptées affichées',/Pages et campagnes comptées : Mn Shop/.test(t));
  /* modifier une page déjà confirmée */
  await p.getByRole('button',{name:'Pages des clients'}).count()||await p.locator('#view button',{hasText:/Confirmer \d+ page/}).first().click();
  if(!(await p.isOpen()))await p.locator('#view button',{hasText:/Pages des clients|Confirmer \d+ page/}).first().click();
  await sleep(300);await p.locator('#mapdlg button',{hasText:'Voir aussi les pages déjà confirmées'}).click();await sleep(300);
  ok('P2 page confirmée visible en mode « toutes »',await p.locator('#mapdlg .mapitem',{hasText:'Page : Mn Shop'}).count()===1);
  await p.item('Page : Mn Shop').locator('select').selectOption('-');await p.item('Page : Mn Shop').locator('button.pri').click();await sleep(500);
  ok('P2 modification enregistrée',(await p.db('pagemap')).some(x=>x.pid==='828'&&x.client===''));
  await p.keyboard.press('Escape');await sleep(300);
  ok('P2 plus rien facturé après modification',/Aucune dépense confirmée/.test(flat(await d.innerText())));
  ok('P2 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.P3=async()=>{ // page partagée → choix par campagne
  const p=await boot('p3',{seed:{clientbill:{x:{key:'anes',name:'Anes site',since:'2026-12-01',marge:10,at:1}}}});
  await p.tab('clients');await sleep(1500);
  await p.item('Page : Hichem bendjeddou sponsor').locator('select').selectOption('*');await p.item('Page : Hichem bendjeddou sponsor').locator('button.pri').click();await sleep(600);
  ok('P3 page partagée enregistrée',(await p.db('pagemap')).some(x=>x.pid==='1376'&&x.client==='*'));
  const n=await p.locator('#mapdlg .mapitem',{hasText:'Campagne (page partagée)'}).count();
  ok('P3 chaque campagne demandée',n>=5,n);
  const a=p.item('Campagne (page partagée) : Anes site');ok('P3 Anes site reconnu par la campagne',/Client reconnu par le nom de campagne : Anes/.test(flat(await a.innerText())));
  await a.locator('button.pri').click();await sleep(500);
  await p.keyboard.press('Escape');await sleep(300);
  const d=p.locator('#view details.box[data-client="anes"]').first();if(!(await d.evaluate(x=>x.open)))await d.locator(':scope > summary').click();await sleep(300);
  const t=flat(await d.innerText());console.log(t.slice(0,300));ok('P3 seule la campagne confirmée est facturée (6+14×10 = 146 $)',/Dépense 146,00.\$/.test(t),t.match(/Dépense[^|]*/)?.[0]);
  ok('P3 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.P4=async()=>{ // euro : compte TikTok en EUR, encaissement € et DA → €
  const p=await boot('p4',{seed:{settings:{main:{rate:250,rateEur:270}}}});
  await p.tab('clients');
  const d=p.locator('#view details.box[data-client]',{hasText:'TT B campaign'}).first();await d.locator(':scope > summary').click();await sleep(200);
  const f=d.locator('details.setup',{hasText:'Suivre la facturation'}).locator('form');
  await f.locator('input[type=date]').fill('2026-12-01');await f.locator('input[type=number]').fill('10');await f.locator('button').click();await sleep(1800);
  ok('P4 fenêtre ouverte',await p.isOpen());
  const it=p.item('Campagne TikTok : TT B campaign');ok('P4 campagne TikTok en €',/10,00.€/.test(flat(await it.innerText())),flat(await it.innerText()));
  await it.locator('button.pri').click();await sleep(500);await p.keyboard.press('Escape');await sleep(300);
  let t=flat(await d.innerText());
  ok('P4 facturé en euros : 10 € × 1,1 = 11 €',/Dépense 10,00.€ \+ marge 10 % = 11,00.€/.test(t),t.match(/Dépense[^|]*/)?.[0]);
  ok('P4 aucune ligne en $',!/Dépense [\d .,]+\$/.test(t));
  ok('P4 DA au taux de l\'euro (11 × 270 = 2 970)',/≈ 2.970 DA/.test(t));
  const rf=d.locator('form[id^=rcf]');
  await rf.locator('select').first().selectOption('DZD');
  ok('P4 DA → déduit en € par défaut',await rf.locator('select').nth(1).inputValue()==='EUR');
  await rf.locator('input[type=number]').fill('1350');await rf.locator('button.pri').click();await sleep(500);
  let r=await p.db('receipts');ok('P4 encaissement DA converti en € au taux 270',r.length===1&&r[0].to==='EUR'&&r[0].rate===270,JSON.stringify(r));
  await rf.locator('select').first().selectOption('EUR');await rf.locator('input[type=number]').fill('2');await rf.locator('button.pri').click();await sleep(500);
  t=flat(await d.innerText());ok('P4 reste 11 − 5 − 2 = 4 €',/Reste à encaisser\|4,00.€/.test(t),t.match(/Reste à encaisser[^]{0,20}/)?.[0]);
  ok('P4 libellé encaissement DA → €',/1.350 DA → €/.test(t));
  const top=flat(await p.txt('#view'));ok('P4 boîte du haut en €',/Facturation clients\|4,00.€/.test(top),top.slice(0,80));
  ok('P4 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.P5=async()=>{ // $ et € pour un même client ; taux euro ; Claude
  const p=await boot('p5',{seed:{settings:{main:{rate:250}},clientbill:{x:{key:'mn shop',name:'MN Shop msg',since:'2026-12-01',marge:0,at:1}},
    pagemap:{p828:{kind:'page',pid:'828',client:'mn shop',label:'Mn Shop',at:1},c7002_tc3:{kind:'camp',acc:'7002',cid:'tc3',client:'mn shop',label:'TT B campaign',at:1}}},toolCalls:[['lire_facturation']]});
  await p.tab('clients');await sleep(1500);if(await p.isOpen()){await p.keyboard.press('Escape');await sleep(200)}
  const d=p.locator('#view details.box[data-client]',{hasText:'MN Shop msg'}).first();if(!(await d.evaluate(x=>x.open)))await d.locator(':scope > summary').click();await sleep(300);
  const t=flat(await d.innerText());
  ok('P5 deux lignes : $ et €',/Reste à encaisser \(USD\)\|1.075,00.\$/.test(t)&&/Reste à encaisser \(EUR\)\|10,00.€/.test(t),t.match(/Facturation[^]{0,260}/)?.[0]);
  ok('P5 pas de DA pour € sans taux euro',!/10,00.€ · encaissé 0,00.€ \(≈/.test(t));
  await p.tab('paiements');const f=p.locator('#view details.setup',{hasText:'Taux'}).locator('form');await p.evaluate(()=>document.querySelectorAll('#view details.setup').forEach(x=>x.open=true));
  await f.locator('input').nth(1).fill('270');await f.locator('button').click();await sleep(400);
  const s=(await p.db('settings'))[0];ok('P5 taux euro enregistré (taux $ gardé)',s.rate===250&&s.rateEur===270,JSON.stringify(s));
  await p.tab('clients');await sleep(300);ok('P5 total DA $ + € en haut (1 075×250 + 10×270)',/≈ 271.450 DA/.test(flat(await p.txt('#view'))),flat(await p.txt('#view')).slice(0,160));
  await p.click('#chatBtn');await sleep(200);await p.fill('#view form.ask input','facturation ?');await p.click('#chatGo');await sleep(2500);
  const out=await p.evaluate(()=>window.__toolOut[0]);console.log(out);
  ok('P5 Claude : une ligne par devise',/MN Shop msg\|2026-12-01\|0\|USD\|1075\|1075\|0\|1075\|268750/.test(out)&&/\|EUR\|10\|10\|0\|10\|2700/.test(out));
  ok('P5 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.P6=async()=>{ // pannes : pages illisibles → « Page 828 » ; créas illisibles → compte en erreur
  let p=await boot('p6',{pagesFail:true,seed:{clientbill:MN}});
  await p.tab('clients');await sleep(1500);
  ok('P6 pages illisibles : identifiant de page affiché',await p.locator('#mapdlg .mapitem',{hasText:'Page : Page 828'}).count()===1);
  ok('P6 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
  p=await boot('p6b',{creativeFail:true,seed:{clientbill:MN}});
  await p.tab('clients');await sleep(1500);if(await p.isOpen()){await p.keyboard.press('Escape');await sleep(200)}
  const d=p.locator('#view details.box[data-client]',{hasText:'MN Shop msg'}).first();if(!(await d.evaluate(x=>x.open)))await d.locator(':scope > summary').click();await sleep(300);
  ok('P6 créas illisibles : compte signalé',/Comptes non lus : ecom 1/.test(flat(await d.innerText())),flat(await d.innerText()).slice(0,300));
  ok('P6b erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
T.P7=async()=>{ // saisie rapide en euros ; export
  const p=await boot('p7',{seed:{settings:{main:{rate:250,rateEur:270}},clientbill:{x:{key:'venom',name:'Venom 2 trafic',since:'2026-12-01',marge:10,at:1}}}});
  const f=p.locator('#view form.quick');await f.locator('input').fill('venom 40 €');await f.locator('input').press('Enter');await sleep(500);
  ok('P7 pas de fenêtre par-dessus la saisie',!(await p.isOpen()));
  const rf=p.locator('#view form[id^=rcf]').first();
  ok('P7 devise € préparée',await rf.locator('select').first().inputValue()==='EUR'&&await rf.locator('input[type=number]').inputValue()==='40');
  await rf.locator('button.pri').click();await sleep(500);
  const r=await p.db('receipts');ok('P7 encaissement 40 €',r.length===1&&r[0].cur==='EUR'&&r[0].amount===40,JSON.stringify(r));
  await p.tab('paiements');await p.getByText(/^Exporter un mois/).click();
  const csv=await p.evaluate(()=>[...document.querySelectorAll('#view code')].map(c=>c.textContent).find(t=>t.startsWith('type;')));
  ok('P7 export : encaissement en EUR',/encaissement client;2026-12-15;Venom 2 trafic;40;EUR/.test(csv),csv);
  ok('P7 erreurs',p.errs.length===0,p.errs.join(';'));await p.close2();
};
(async()=>{for(const [n,f] of Object.entries(T)){if(only.length&&!only.includes(n))continue;console.log('== '+n);try{await f()}catch(e){ok('exception',false,String(e).slice(0,300))}}
  await end();console.log(fails?fails+' échec(s)':'TOUT OK');process.exit(fails?1:0)})();
