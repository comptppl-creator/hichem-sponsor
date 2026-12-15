const {open,end}=require('./lib');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  let p=await open('s60-chat',{sampleDelay:1500});
  await p.go();await p.waitDone();
  await p.click('#chatBtn');await sleep(200);await p.shot('empty');
  console.log('C1 title',await p.txt('#titre'),'| nav selected:',await p.$$eval('nav button',b=>b.map(x=>x.getAttribute('aria-selected')).join()),'chatBtn pressed',await p.getAttribute('#chatBtn','aria-pressed'));
  await p.click('.sugg button >> nth=0');await sleep(300);
  console.log(' busy:',(await p.txt('#view')).replace(/\n/g,'|').slice(-120));
  await p.shot('busy');
  await p.click('.ask input');await p.keyboard.type('autre question');
  await sleep(2500);
  console.log(' 2.5s later (input focused): last text',(await p.txt('#view')).replace(/\n/g,'|').slice(-160));
  console.log(' send btn label:',await p.$eval('.ask button',b=>b.textContent));
  await p.click('h1');await sleep(500);
  console.log(' after blur:',(await p.txt('#view')).replace(/\n/g,'|').slice(-160),'draft kept?',await p.$eval('.ask input',i=>i.value));
  await p.shot('answer');
  // back nav from chat: no nav tab selected. 
  // Analyser button
  await p.tab('sponsors');
  console.log(' Analyser buttons:',await p.$$eval('button',b=>b.filter(x=>/Analyser/.test(x.textContent)).length));
  const ab=p.locator('button:has-text("Analyser")').first();
  if(await ab.count()){await ab.click();await sleep(300);console.log(' analyse busy:',await p.$$eval('.ana',a=>a.map(x=>x.innerText)));await sleep(4000);console.log(' analyse done:',await p.$$eval('.ana',a=>a.map(x=>x.innerText.replace(/\n/g,'|'))));}
  console.log(' sample calls',await p.evaluate(()=>window.__sampleCalls),'errs',p.errs);
  await p.close2();
  // sample error code
  p=await open('s61-chaterr',{sampleErr:'rate_limited'});
  await p.go();await p.waitDone();await p.click('#chatBtn');await p.click('.sugg button >> nth=1');await sleep(500);
  console.log('C2 error note:',(await p.txt('#view')).replace(/\n/g,'|').slice(-200));
  await p.shot('err');
  await p.close2();
  await end();
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
