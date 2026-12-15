const {make}=require('./harness');const ID='1312737906459609';
(async()=>{const h=await make();const {t,doc,w}=h;
h.store.billing={[ID]:{opening:100,since:'2025-01-01'}};h.fire('billing');t.state.spendSince.set(ID+'|2025-01-01',{value:0});t.setTab('paiements');
const f=[...doc.querySelectorAll('details.box')][0];const form=[...f.querySelectorAll('form')][1];
const [amt,date,note]=[...form.querySelectorAll('input')];amt.value='1e400';date.value='2025-03-04';note.value='n';
form.dispatchEvent(new w.Event('submit',{cancelable:true}));await new Promise(r=>setTimeout(r,30));
console.log('Infinity amount ->',JSON.stringify(Object.values(h.store.ops||{})), '| formMsg view:',doc.getElementById('view').textContent.includes('Non enregistré'));
// failing db write feedback
const h2=await make({dbFail:true});h2.store.billing={[ID]:{opening:100,since:'2025-01-01'}};h2.fire('billing');h2.t.state.spendSince.set(ID+'|2025-01-01',{value:0});h2.t.setTab('paiements');
const fm=[...h2.doc.querySelectorAll('details.box')][0];const fo=[...fm.querySelectorAll('form')][1];const [a2,d2]=[...fo.querySelectorAll('input')];a2.value='50';d2.value='2025-03-04';
fo.dispatchEvent(new h2.w.Event('submit',{cancelable:true}));await new Promise(r=>setTimeout(r,30));
console.log('db failure shows:',h2.doc.getElementById('view').textContent.match(/Non enregistré[^.]*/)?.[0]);
})();
