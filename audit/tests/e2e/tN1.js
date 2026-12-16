const {open,end}=require('./lib');
const A=['1312737906459609','1133314499468249','1896346284186228','3654513594703565','683378077558591'];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  let p=await open('n1-hang',{slow:{[A[3]]:1e9}});
  await p.go();await sleep(80000);
  console.log('HANG after 50s:',await p.txt('#maj'),'| disabled',await p.$eval('#refresh',e=>e.disabled));
  console.log('HANG notes:',await p.txt('#notes'));
  console.log('errs',p.errs);await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
