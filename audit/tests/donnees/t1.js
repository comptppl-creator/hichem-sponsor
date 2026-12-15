const L=require('./lib.js');const {state}=L;
const log=(...a)=>console.log(...a);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
// ---- T1 save/restore Map
{
  const a={id:'1',ok:true,label:'x',hours:new Map([['a',5]]),life:new Map([['a',{nr:3,cost:1.5,spend:5,ind:'messaging'}]]),today:[{id:'a'}],hist:[],bad:[],week:[],yesterday:[]};
  state.data.set('1',a);state.stamp=123;L.save();
  state.data.clear();L.restore();
  const r=state.data.get('1');
  log('T1 life Map restored:',r.life instanceof Map,JSON.stringify([...r.life]),'hours:',r.hours);
}
// ---- T1b quota
{
  const big=[];for(let i=0;i<800;i++)big.push({id:''+i,name:'Adset '+i+' campagne long nom',campaign:'camp '+i,campaign_id:''+i,status:'ACTIVE',spend:12.5,daily:10,lifetime:0,start:'2026-12-01T10:00:00+0100',end:'',delivery:null,nr:3,cost:2.1,ind:'messaging'});
  const mk=id=>({id,ok:true,label:id,today:big,yesterday:big,week:big,hist:big,bad:[],life:new Map(big.map(b=>[b.id,{nr:3,cost:2,spend:5,ind:'x'}])),hours:null});
  for(const i of ['1','2','3'])state.data.set(i,mk(i));
  const s=JSON.stringify({data:[...state.data.values()]},(k,v)=>v instanceof Map?{map:[...v]}:v);
  log('T1b snapshot size 3 comptes pleins (chars):',s.length,'=> ~',(s.length*2/1e6).toFixed(1),'MB UTF-16; quota typique 5M chars/10MB');
  state.data.clear();
}
// ---- T2 stuck: hang
(async()=>{
  state.tt=[];
  state.mcp={callTool:()=>new Promise(()=>{})};
  L.loadAll(true);await sleep(300);
  log('T2 hang: loading=',state.loading,'refresh.disabled=',L.refresh.disabled,'; second loadAll ignored ->',await Promise.race([L.loadAll(true).then(()=>'returned'),sleep(100).then(()=>'-')]));
})();
