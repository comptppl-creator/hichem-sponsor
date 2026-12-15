const {make}=require('./harness');
const today=()=>new Date().toISOString().slice(0,10);
function seed(t,names){
  const iso=new Date(Date.now()-3*864e5).toISOString();
  const mk=(id,nm,camp)=>({id,campaign_id:'c'+id,campaign:camp||nm,name:nm,status:'ACTIVE',spend:10,daily:20,lifetime:0,start:iso,end:'',delivery:{status:'active'},nr:2,cost:5,ind:'messaging'});
  const rows=names.map((n,i)=>mk('s'+i,n));
  t.state.data.set('1312737906459609',{id:'1312737906459609',label:'ecom 1',ok:true,total:50,life:new Map(rows.map(r=>[r.id,{nr:0,cost:null,spend:50,ind:''}])),hist:rows,today:rows,yesterday:rows,week:rows,bad:rows.map(r=>({id:'ad'+r.id,campaign_id:r.campaign_id,campaign:r.campaign,name:'AD '+r.name,status:'DISAPPROVED'}))});
}
(async()=>{
  const evil=['<img src=x onerror="window.PWNED=1">','"><script>window.PWNED=2</script>','<svg onload=window.PWNED=3>','x'.repeat(20000),'‮evil‭','a\u0000b\u0007c','javascript:alert(1)'];
  const h=await make();const {t,w,doc}=h;
  seed(t,evil);
  for(const tab of ['alertes','sponsors','clients','paiements','pixels','claude']){
    try{t.setTab(tab)}catch(e){console.log('THROW',tab,e.message)}
  }
  t.setTab('sponsors');
  const html=doc.getElementById('view').innerHTML;
  console.log('PWNED flag:',w.PWNED,'| injected <img>:',!!doc.querySelector('#view img'),'| <script> in view:',!!doc.querySelector('#view script'),'| svg onload attr:',!!doc.querySelector('[onload],[onerror]'));
  console.log('raw "<img" in innerHTML escaped:',html.includes('&lt;img'));
  console.log('errors:',h.errs);
  // snapshot content
  const s=t.snapshot();console.log('snapshot len',s.length,'contains evil name raw:',s.includes('onerror'));
})();
