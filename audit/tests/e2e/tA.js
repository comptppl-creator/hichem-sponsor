const {open,end}=require('./lib');
const A=['1312737906459609','1133314499468249','1896346284186228','3654513594703565','683378077558591'];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  // S3 not enabled
  let p=await open('s03-notenabled',{fail:{[A[1]]:'notenabled'},disabled:[A[2]]});
  await p.go();await p.waitDone();
  console.log('S3 maj:',await p.txt('#maj'));
  console.log('S3 notes:',await p.txt('#notes'));
  await p.shot('alertes');
  console.log('S3 badge',await p.txt('#badge'));
  console.log('S3 disabled-alert:',(await p.txt('#view')).includes('Compte désactivé'));
  await p.tab('sponsors');await p.shot('sponsors');
  console.log('S3 sponsors head:',(await p.txt('#view')).slice(0,400).replace(/\n/g,' | '));
  await p.tab('paiements');await p.shot('paiements');
  console.log('S3 errs',p.errs);
  await p.close2();

  // S4 slow account + progress
  p=await open('s04-slow',{slow:{[A[3]]:4000},fail:{[A[4]]:'error'}});
  await p.go();
  const seen=new Set();
  for(let i=0;i<14;i++){seen.add(await p.txt('#maj')+' | refreshDisabled='+await p.$eval('#refresh',e=>e.disabled));await sleep(400)}
  console.log('S4 progress states:',[...seen]);
  await p.shot('during');
  await p.waitDone();
  console.log('S4 end maj:',await p.txt('#maj'));
  console.log('S4 notes:',await p.txt('#notes'));
  await p.shot('after');
  await p.close2();

  // S4b hang forever
  p=await open('s04b-hang',{slow:{[A[3]]:1e9}});
  await p.go();await sleep(8000);
  console.log('S4b maj after 8s:',await p.txt('#maj'),'| refresh disabled',await p.$eval('#refresh',e=>e.disabled));
  console.log('S4b view head:',(await p.txt('#view')).slice(0,200).replace(/\n/g,' | '));
  await p.shot('stuck');
  await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
