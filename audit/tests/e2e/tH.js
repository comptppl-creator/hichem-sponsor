const {open,end}=require('./lib');
const A1='1312737906459609';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // claude absent
  let p=await open('s50-noclaude',{noClaude:true});
  await p.go();await sleep(800);
  console.log('H1 maj:',await p.txt('#maj'),'| notes:',(await p.txt('#notes')).slice(0,120),'| view:',(await p.txt('#view')).replace(/\n/g,'|').slice(0,200));
  await p.shot('alertes');
  console.log(' refresh disabled:',await p.$eval('#refresh',e=>e.disabled),'chatBtn hidden',await p.$eval('#chatBtn',e=>e.hidden));
  await p.click('#refresh');await sleep(200);console.log(' after refresh click maj:',await p.txt('#maj'));
  for(const t of ['sponsors','clients','paiements','pixels']){await p.tab(t);console.log(' ',t,'->',(await p.txt('#view')).replace(/\n/g,'|').slice(0,130));}
  console.log(' errs',p.errs);
  await p.close2();
  // use('mcp') rejects
  for(const k of ['mcp','db','sample']){
    p=await open('s51-reject-'+k,{useReject:k});
    await p.go();await sleep(1200);
    console.log('H2 use('+k+') rejects: maj=',await p.txt('#maj'),'| refreshDisabled',await p.$eval('#refresh',e=>e.disabled),'| errs',p.errs.slice(0,2));
    if(k==='db'){await p.tab('paiements');console.log('   paiements:',(await p.txt('#view')).slice(0,80));}
    await p.shot('state');
    await p.close2();
  }
  // invalid start_time -> render throw -> stuck?
  p=await open('s52-badstart',{mutate:[[1,0,{__badstart:1}]]});
  await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
