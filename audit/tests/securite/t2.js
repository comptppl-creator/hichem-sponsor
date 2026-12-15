const {make}=require('./harness');
const ID='1312737906459609';
async function tryRender(label,mut,tabs=['alertes','sponsors','clients','paiements']){
  const h=await make();const {t,doc}=h;
  const iso=new Date(Date.now()-3*864e5).toISOString();
  const r={id:'s1',campaign_id:'c1',campaign:'Camp',name:'Set',status:'ACTIVE',spend:10,daily:20,lifetime:0,start:iso,end:'',delivery:{status:'active'},nr:2,cost:5,ind:''};
  const a={id:ID,label:'ecom 1',ok:true,total:50,life:new Map(),hist:[r],today:[r],yesterday:[r],week:[r],bad:[]};
  t.state.data.set(ID,a);
  mut(t,a,r,h);
  const res=[];
  for(const tab of tabs){try{t.setTab(tab);res.push(tab+':ok len='+doc.getElementById('view').textContent.length)}catch(e){res.push(tab+':THROW '+e.constructor.name+' '+e.message.slice(0,60))}}
  console.log(label.padEnd(34),res.join(' | '));
  return h;
}
(async()=>{
  await tryRender('baseline',()=>{});
  await tryRender('start invalid date',(t,a,r)=>{r.start='garbage'});
  await tryRender('start numeric',(t,a,r)=>{r.start=1700000000000});
  await tryRender('end invalid',(t,a,r)=>{r.end='nope'});
  await tryRender('campaign name null->""',(t,a,r)=>{r.campaign=null});
  await tryRender('ops w/o date (db doc)',(t,a,r,h)=>{t.state.billing[ID]={opening:0,since:'2025-01-01'};t.state.dbReady=true;t.state.db={};t.state.ops=[{id:'x',account:ID,type:'frais',amount:5}]},['paiements']);
  await tryRender('ops date number',(t,a,r,h)=>{t.state.billing[ID]={opening:0,since:'2025-01-01'};t.state.dbReady=true;t.state.db={};t.state.ops=[{id:'x',account:ID,date:20250101,type:'frais',amount:5}]},['paiements']);
  await tryRender('billing since missing',(t,a,r,h)=>{t.state.billing[ID]={opening:5};t.state.dbReady=true;t.state.db={}},['paiements','alertes']);
  await tryRender('billing opening string "1e999"',(t,a,r,h)=>{t.state.billing[ID]={opening:'abc',since:'2025-01-01'};t.state.dbReady=true;t.state.db={};t.state.limits[ID]={threshold:100}},['paiements','alertes']);
  await tryRender('limits threshold string',(t,a,r,h)=>{t.state.billing[ID]={opening:5,since:'2025-01-01'};t.state.dbReady=true;t.state.db={};t.state.limits[ID]={threshold:'500'}},['paiements','alertes']);
  await tryRender('resolved doc without ids',(t,a,r,h)=>{r.status='ACTIVE';a.bad=[{id:'ad1',campaign_id:'c1',campaign:'Camp',name:'x',status:'DISAPPROVED'}];t.state.resolved['refus_'+ID+'_c1']={}},['alertes']);
  await tryRender('resolved ids not array',(t,a,r,h)=>{a.bad=[{id:'ad1',campaign_id:'c1',campaign:'Camp',name:'x',status:'DISAPPROVED'}];t.state.resolved['refus_'+ID+'_c1']={ids:'ad1'}},['alertes']);
  await tryRender('delivery weird',(t,a,r,h)=>{r.delivery='x'},['sponsors']);
  await tryRender('pixel fired invalid',(t,a,r,h)=>{t.state.pix.list=[{plat:'Meta',name:'p',id:'1',num:'',on:true,fired:'garbage',accounts:['a']}];t.state.pix.key=''},['pixels']);
  await tryRender('pixel name null in list sort',(t,a,r,h)=>{},['pixels']);
})();
