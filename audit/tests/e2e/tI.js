const {open,end}=require('./lib');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  let p=await open('s52-badstart',{mutate:[[1,0,{startRaw:'0000-00-00T00:00:00+0000'}]]});
  await p.go();await sleep(4000);
  console.log('I1 maj:',await p.txt('#maj'),'| refreshDisabled',await p.$eval('#refresh',e=>e.disabled),'| view len',(await p.txt('#view')).length);
  console.log(' errs',p.errs.slice(0,3));
  await p.shot('stuck');
  await p.close2();
  // persisted reload
  p=await open('s53-reload',{});
  await p.go();await p.waitDone();
  await p.reload();
  await sleep(30);
  console.log('I2 reload immediate maj:',await p.txt('#maj'),'| sponsors tab? view head',(await p.txt('#view')).replace(/\n/g,'|').slice(0,160));
  await p.shot('restored');
  await p.waitDone();
  console.log(' end',await p.txt('#maj'),p.errs);
  await p.close2();
  // retryable
  p=await open('s54-retry',{fail:{'1133314499468249':'retryable'}});
  await p.go();await p.waitDone(60000);
  console.log('I3 retryable fail: maj',await p.txt('#maj'),'| notes',(await p.txt('#notes')).slice(0,100));
  await p.close2();
  // string payload + account pages + other tz
  p=await open('s55-strings',{stringPayload:true,stringEntities:true,accPages:true},{tz:'America/Los_Angeles'});
  await p.go();await p.waitDone();
  console.log('I4 string payloads + LA tz: maj',await p.txt('#maj'),'badge',await p.txt('#badge'),'errs',p.errs);
  await p.close2();
  // time 03:00 Algiers & 00:10 for gap logic
  for(const t of ['2026-12-15T03:00:00+01:00','2026-12-15T07:30:00+01:00','2026-12-15T23:50:00+01:00']){
    p=await open('s56-time',{},{time:t});
    await p.go();await p.waitDone();
    console.log('I5',t,'badge',await p.txt('#badge'),'stop:',(await p.txt('#view')).match(/Ne consomme pas \((\d+)\)/)?.[1],'errs',p.errs.length);
    await p.close2();
  }
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
