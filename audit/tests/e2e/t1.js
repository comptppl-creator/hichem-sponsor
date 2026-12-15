const {open,end}=require('./lib');
(async()=>{
  const p=await open('s01-normal',{disapproved:[{acct:'1312737906459609',idx:0,name:'Ad refusée X',id:'1'}]});
  await p.go();
  await p.waitDone();
  console.log('maj:',await p.txt('#maj'));
  console.log('badge:',await p.txt('#badge'));
  await p.shot('alertes');
  console.log('ALERTES:\n'+await p.txt('#view'));
  for(const t of ['sponsors','clients','paiements','pixels']){await p.tab(t);await p.shot(t);console.log('---',t,(await p.txt('#view')).slice(0,1500));}
  console.log('errs',p.errs);
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
