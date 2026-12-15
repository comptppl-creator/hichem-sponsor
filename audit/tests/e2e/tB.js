const {open,end}=require('./lib');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  for(const [nm,cfg] of [['s05a-big-zero',{big:true}],['s05b-big-allspent',{big:true,bigAllSpent:true}]]){
    const p=await open(nm,cfg);
    const t0=Date.now();
    await p.go();await p.waitDone(90000);
    const dt=Date.now()-t0;
    await p.tab('alertes');
    const calls=await p.evaluate(()=>window.__LOG.length);
    const byLevel=await p.evaluate(()=>{const o={};window.__LOG.filter(l=>l.acct==='1312737906459609').forEach(l=>{const k=l.level+'/'+l.preset;o[k]=(o[k]||0)+1});return o});
    console.log(nm,'load ms',dt,'calls',calls,JSON.stringify(byLevel));
    console.log(' maj:',await p.txt('#maj'),'| badge',await p.txt('#badge'));
    console.log(' notes:',(await p.txt('#notes')).slice(0,300).replace(/\n/g,' | '));
    const t1=Date.now();
    await p.tab('sponsors');
    console.log(' sponsors tab render ms',Date.now()-t1,'cards',await p.$$eval('.sponsor',e=>e.length),'DOM nodes',await p.evaluate(()=>document.querySelectorAll('*').length));
    await p.shot('sponsors');
    const t2=Date.now();await p.tab('clients');console.log(' clients render ms',Date.now()-t2,'details',await p.$$eval('details.box',e=>e.length));
    console.log(' coverage chips:',await p.$$eval('.chip',c=>[...new Set(c.map(x=>x.textContent))].join(' / ')));
    const ls=await p.evaluate(()=>{const v=localStorage.getItem('sponsors-snap-2');return v?v.length:0});
    console.log(' localStorage snap bytes',ls);
    console.log(' errs',p.errs.slice(0,3));
    await p.close2();
  }
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
