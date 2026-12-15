const {open,end}=require('./lib');
const scan=require('./scan');
const A1='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const seed={billing:{[A1]:{opening:886.85,since:'2026-12-01'},'7001':{opening:20,since:'2026-12-01'}},limits:{[A1]:{threshold:900,at:'2026-12-01'}},ops:{a:{account:A1,date:'2026-12-05',type:'paiement',amount:100,note:'une note assez longue pour tester le debordement dans la liste des operations enregistrees'}}};
const cfg={seed,disapproved:[{acct:A1,idx:0,name:'Ad X avec un nom vraiment tres long pour tester les debordements sur petit ecran 360',id:'1'}],fail:{'1133314499468249':'notenabled'},mutate:[[0,0,{campaign_name:'AG Sho - nom de campagne extrêmement long pour tester le retour à la ligne WWWWWWWWWWWWWWWWWWWWWWWWWWWWW',name:'AdSet_nom_sans_espace_ultra_long_ultra_long_ultra_long_ultra_long'}]]};
(async()=>{
  const res={};
  for(const [theme,dark] of [['light',false],['dark',true]])for(const w of [390,360,320]){
    if(w===320&&dark)continue;
    const p=await open('s40-'+theme+'-'+w,cfg,{w,dark});
    await p.go();await p.waitDone();
    for(const t of ['alertes','sponsors','clients','paiements','pixels','claude']){
      if(t==='claude'){await p.click('#chatBtn');await sleep(200)}else await p.tab(t);
      if(t==='paiements'){await p.click('details.box >> nth=0 >> summary').catch(()=>{});await p.evaluate(()=>document.querySelectorAll('details.setup').forEach(d=>d.open=true));}
      if(t==='clients'){await p.evaluate(()=>document.querySelectorAll('#view details.box').forEach(d=>d.open=true));}
      if(t==='pixels'||t==='claude')await sleep(800);
      await p.shot(t);
      const r=await p.evaluate(scan);
      res[theme+w+':'+t]=r;
    }
    // detail
    await p.tab('sponsors');await p.locator('.sponsor button:has-text("Détail")').first().click();await sleep(600);await p.shot('detail');
    res[theme+w+':detail']=await p.evaluate(scan);
    if(p.errs.length)console.log('ERRS',theme,w,p.errs);
    await p.close2();
  }
  const agg={};
  for(const [k,r] of Object.entries(res)){
    const [cfgk,tab]=k.split(':');
    for(const t of ['overflow','small','contrast'])for(const x of r[t]){const kk=t+'|'+x.replace(/ right=\d+/,'').replace(/\d+x\d+$/,m=>m);(agg[kk]=agg[kk]||new Set()).add(cfgk+':'+tab)}
    if(r.docW>r.winW)(agg['DOC overflow '+r.docW+'>'+r.winW]=agg['DOC overflow '+r.docW+'>'+r.winW]||new Set()).add(k);
  }
  for(const [k,v] of Object.entries(agg))console.log(k,'  <-',[...v].slice(0,4).join(', '),v.size>4?'(+'+(v.size-4)+')':'');
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
