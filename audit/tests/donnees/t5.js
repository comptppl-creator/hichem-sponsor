const L=require('./lib.js');const {state}=L;
(async()=>{
let pages=0;state.mcp={callTool:async(s,t,a)=>{pages++;return {payload:{code:0,data:{list:Array.from({length:1000},(_,i)=>({adgroup_id:a.page+'-'+i}))}}}}};
const r=await L.ttList('smart_plus_adgroup_get',{},true);console.log('page_info absent: pages lus',pages,'rows',r.length,'truncated',r.truncated);
// call(null error)
state.mcp={callTool:async()=>{throw null}};try{await L.call('x',{},true)}catch(e){console.log('throw null ->',e,'friendly=',L.friendly(e))}
// retry duration retryable x4
let n=0;state.mcp={callTool:async()=>{n++;throw Object.assign(new Error('429'),{retryable:true,retryAfterMs:5000})}};
const t0=Date.now();const p=L.call('x',{},true);const to=setTimeout(()=>{},0);
// ne pas attendre : calcul théorique 5000*(1+2+3)=30s plafonné 15s/essai
console.log('retry max théorique avec retryAfterMs=5000: ',Math.min(5000,15000)+Math.min(10000,15000)+Math.min(15000,15000),'ms par appel, x séquentiel par page/entité');
process.exit(0)})();
