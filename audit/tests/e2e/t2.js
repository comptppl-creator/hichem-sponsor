const {open,end}=require('./lib');
const A1='1312737906459609';
(async()=>{
  const p=await open('s02-14h',{disapproved:[{acct:A1,idx:0,name:'Ad refusée X',id:'1'},{acct:A1,idx:0,name:'Ad 2',id:'2'}]});
  await p.go();await p.waitDone();
  console.log('maj:',await p.txt('#maj'),'| badge',await p.txt('#badge'));
  console.log(await p.txt('#view'));
  await p.shot('alertes');
  // tiles vs list counts
  const tiles=await p.$$eval('.tile',ts=>ts.map(t=>t.dataset.kind+':'+t.querySelector('b').textContent));
  const groups=await p.$$eval('#view h2',hs=>hs.map(h=>h.textContent));
  console.log('tiles',tiles,'h2',groups);
  console.log('errs',p.errs);
  await end();
})();
