const {make}=require('./harness');
const ID='1312737906459609';
(async()=>{
  // 1. two ops, one with no date -> sort throws
  let h=await make();let {t,doc}=h;
  t.state.db={};t.state.dbReady=true;t.state.billing[ID]={opening:100,since:'2025-01-01'};
  t.state.spendSince.set(ID+'|2025-01-01',{value:0});
  t.state.ops=[{id:'a',account:ID,date:'2025-02-01',type:'paiement',amount:10},{id:'b',account:ID,type:'frais',amount:5}];
  try{t.setTab('paiements');console.log('1 no throw')}catch(e){console.log('1 two ops, one missing date -> THROW',e.message)}
  // 2. amount as string in db -> string concat
  h=await make();t=h.t;doc=h.doc;
  t.state.db={};t.state.dbReady=true;t.state.billing[ID]={opening:100,since:'2025-01-01'};
  t.state.spendSince.set(ID+'|2025-01-01',{value:0});
  t.state.ops=[{id:'a',account:ID,date:'2025-02-01',type:'paiement',amount:'10'},{id:'b',account:ID,date:'2025-02-02',type:'paiement',amount:'5'}];
  t.setTab('paiements');console.log('2 paid="10"+"5" -> due text:',doc.querySelector('.big').textContent, '| balance:',JSON.stringify(t.balance({id:ID,cur:'USD',status:'ACTIVE'})));
  // 3. huge amount / NaN / Infinity via client-side form
  h=await make();t=h.t;doc=h.doc;
  t.state.db=null;
  const {JSDOM}=require('jsdom');
  // use real flow through fake db so form submit path is exercised
  h=await make();t=h.t;doc=h.doc;
  await new Promise(r=>setTimeout(r,50));
  h.store.billing={[ID]:{opening:100,since:'2025-01-01'}};h.fire('billing');
  t.state.spendSince.set(ID+'|2025-01-01',{value:0});
  t.setTab('paiements');
  const forms=[...doc.querySelectorAll('details.box')][0];
  const opsForm=[...forms.querySelectorAll('form')][1];
  const ins=opsForm.querySelectorAll('input'),sel=opsForm.querySelector('select');
  async function submit(amount,date,note,type='paiement'){
    sel.value=type;ins[0].value=date; // date first input? check order
    return 0;
  }
  console.log('ops form inputs:',[...opsForm.querySelectorAll('input,select')].map(x=>x.tagName+':'+x.type+':'+(x.maxLength>0?x.maxLength:'')).join(' '));
  const [amt,date,note]=[...opsForm.querySelectorAll('input')].filter(i=>i.type==='number'||i.type==='date'||i.type==='text');
  async function go(a,d,n,ty){amt.value=a;date.value=d;note.value=n;opsForm.querySelector('select').value=ty||'paiement';opsForm.dispatchEvent(new h.w.Event('submit',{cancelable:true,bubbles:true}));await new Promise(r=>setTimeout(r,20));}
  await go('1e308','2025-03-01','x'.repeat(5000),'paiement');
  await go('1e308','2025-03-02','n','paiement');
  await go('-5','2025-03-03','n','paiement');   // negative payment
  await go('1e400','2025-03-04','inf','paiement');
  await go('12abc','2025-03-04','trail','frais');
  await go('5','9999-12-31','future','paiement');
  await go('5','not-a-date','fmt','paiement');
  console.log('stored ops:',JSON.stringify(Object.values(h.store.ops||{}).map(o=>({d:o.date,t:o.type,a:o.amount,nl:o.note.length}))));
  console.log('ids sample:',Object.keys(h.store.ops||{}));
  t.setTab('paiements');console.log('due display:',doc.querySelector('.big').textContent);
  // delete: single double-click removes w/o server
  const del=[...doc.querySelectorAll('.ops button')][0];del.click();del.click();await new Promise(r=>setTimeout(r,20));
  console.log('ops after 2 clicks on first delete:',Object.keys(h.store.ops).length,'(was 5ish)');
  // opening absurd, since format free
  const set=doc.querySelectorAll('details.setup form')[0];
  const [sd,op]=set.querySelectorAll('input');sd.value='2099-01-01';op.value='-1e9';set.dispatchEvent(new h.w.Event('submit',{cancelable:true,bubbles:true}));await new Promise(r=>setTimeout(r,20));
  console.log('billing after overwrite (no confirm, no history):',JSON.stringify(h.store.billing[ID]));
  // collision of ids
  const ids=new Set();const orig=Date.now;for(let i=0;i<20000;i++){ids.add(orig().toString(36)+Math.random().toString(36).slice(2,6))}
  console.log('id collisions same-ms (20000 gen):',20000-ids.size);
})();
