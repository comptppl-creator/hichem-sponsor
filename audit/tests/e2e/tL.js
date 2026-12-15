const {open,end}=require('./lib');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  let p=await open('s80-select',{latency:200});
  await p.go();await sleep(600);
  await p.focus('#fAccount');
  await p.evaluate(()=>{window.__o=document.querySelector('#fAccount option:nth-child(2)');window.__n=0;new MutationObserver(m=>window.__n+=m.length).observe(document.getElementById('fAccount'),{childList:true})});
  await sleep(3000);
  console.log('L1 select focused:',await p.evaluate(()=>document.activeElement.id),'| option node replaced:',await p.evaluate(()=>window.__o!==document.querySelector('#fAccount option:nth-child(2)')),'| childList mutations during load:',await p.evaluate(()=>window.__n));
  // a11y static
  await p.waitDone(60000);
  console.log('L2 roles:',await p.evaluate(()=>({tabs:[...document.querySelectorAll('[role=tab]')].map(t=>[t.getAttribute('aria-controls'),t.getAttribute('tabindex')]),panel:document.querySelectorAll('[role=tabpanel]').length,main:document.querySelectorAll('main').length,liveMaj:document.getElementById('maj').getAttribute('aria-live')})));
  // tab keyboard: arrow key on tab
  await p.focus('nav [data-tab=alertes]');await p.keyboard.press('ArrowRight');
  console.log(' after ArrowRight focus on:',await p.evaluate(()=>document.activeElement.dataset.tab||document.activeElement.id));
  await p.close2();await end();
})();
