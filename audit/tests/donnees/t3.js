const L=require('./lib.js');const {state}=L;const log=console.log;
const iso=h=>new Date(Date.now()-h*36e5).toISOString().replace('Z','+0000');
(async()=>{
// T8 adset neuf, ACTIVE, 0 dépense : invisible
const mk=(o)=>({callTool:async(s,t,a)=>{if(t==='ads_get_ad_accounts')return {payload:{ad_accounts:[]}};
 if(a.level==='ad_account')return {payload:{ad_entities:[{amount_spent:'0',timezone_name:'Africa/Algiers'}]}};
 // serveur fidèle au tri/spend : renvoie toutes les lignes (dépense 0 incluse), triées desc
 const all=o.rows;const p=a.date_preset;return {payload:{ad_entities:all.filter(()=>true).sort((x,y)=>(+y.amount_spent)-(+x.amount_spent))}}}});
state.mcp=mk({rows:[
 {id:'n1',name:'Neuf',campaign_id:'c9',campaign_name:'Nouveau client',effective_status:'ACTIVE',amount_spent:'0',daily_budget:'20',start_time:iso(6)},
 {id:'w1',name:'Issues',campaign_id:'c8',campaign_name:'Autre',effective_status:'WITH_ISSUES',amount_spent:'12',daily_budget:'20',start_time:iso(500)},
 {id:'i1',name:'Review',campaign_id:'c7',campaign_name:'Rev',effective_status:'IN_PROCESS',amount_spent:'3',daily_budget:'20',start_time:iso(500)}]});
const r=await L.loadAccount(['1','ecom 1'],true);
log('T8 today ids:',r.today.map(x=>x.id),'week:',r.week.map(x=>x.id),'(n1 ACTIVE 0$ créé il y a 6h, w1 WITH_ISSUES 12$, i1 IN_PROCESS 3$) => seul visible:',r.today.length?'':'AUCUN');
// T9 hours NaN
state.mcp={callTool:async()=>({payload:{ad_entities:[{id:'a',amount_spent:'3'},{id:'b',amount_spent:'2',hourly_stats_aggregated_by_advertiser_time_zone:'10:00:00 - 10:59:59'}]}})};
const a={id:'1',tz:'Africa/Algiers'};await L.loadHours(a,true);log('T9 hours map (id a sans champ horaire):',JSON.stringify([...a.hours]),' -> NaN => aucune alerte "Arrêt", Math.min(now,NaN)=',Math.min(10,NaN+1));
// T10 ttDate
for(const v of ['2026-12-01 10:00:00','2026-12-01','0000-00-00 00:00:00','2026-12-01T10:00:00']){try{log('T10 ttDate',JSON.stringify(v),'->',L.ttDate(v))}catch(e){log('T10 ttDate',JSON.stringify(v),'THROW',e.message)}}
// T11 TT: page_info absent, unknown groups, hist exclusion, zero rows yesterday
const rep=(rows)=>({payload:{code:0,data:{list:rows.map(([id,s])=>({dimensions:{adgroup_id:id},metrics:{spend:s,result:'2',cost_per_result:'3'}})),page_info:{total_page:1}}}});
state.mcp={callTool:async(s,t,a)=>{
 if(t==='smart_plus_adgroup_get')return {payload:{code:0,data:{list:[{adgroup_id:'g1',campaign_id:'c1',campaign_name:'Smart',adgroup_name:'S1',secondary_status:'ADGROUP_STATUS_DELIVERY_OK',budget:'0',budget_mode:'BUDGET_MODE_DYNAMIC_DAILY_BUDGET'}]}}};
 if(a.query_lifetime)return rep([['g1','50'],['n9','80']]);
 return rep([['g1','5'],['n9','40']])}};
const tt=await L.loadTikTok({id:'T',name:'TikTok · T',tz:'Africa/Algiers'},true);
log('T11 ok',tt.ok,'err',tt.error,'groups today:',tt.today.length,'| total (inclut non-Smart+):',tt.total,'| hist 90j ids:',tt.hist.map(h=>h.id),'| unknown:',tt.unknown,'| budget g1:',tt.today[0].daily);
// T11b page_info absent with list>page
// T12 ttDelivery
for(const s of ['ADGROUP_STATUS_DELIVERY_OK','ADGROUP_STATUS_NOT_START','ADGROUP_STATUS_BUDGET_EXCEED','ADGROUP_STATUS_BALANCE_EXCEED','ADGROUP_STATUS_AUDIT','ADGROUP_STATUS_AUDIT_DENY','ADGROUP_STATUS_CAMPAIGN_DISABLE','ADGROUP_STATUS_FROZEN','ADGROUP_STATUS_NO_SCHEDULE'])log('T12',s,L.ttDelivery({secondary_status:s}).status);
// T13 truncated + stopZero
let page=0;state.mcp={callTool:async(s,t,a)=>{page++;return {payload:{ad_entities:Array.from({length:100},(_,i)=>({id:page+'-'+i,amount_spent:'5'})),pagination:{next_cursor:'c'+page}}}}};
const e=await L.entities('1',{level:'adset',stopZero:true},true);log('T13 stopZero 8 pages:',e.length,'truncated=',e.truncated);
// keep conserve truncated ?
// T14 pages avec zero dans le milieu
page=0;state.mcp={callTool:async()=>{page++;return {payload:{ad_entities:[{id:'a'+page,amount_spent:page<3?'5':'0'}],pagination:{next_cursor:'x'}}}}};
const e2=await L.entities('1',{level:'adset',stopZero:true},true);log('T14 stopZero stops at page',page,'rows',e2.length,'truncated',e2.truncated);
// T15 num formatting
log('T15 num("1,234.50")=',L.num('1,234.50'),' num("1.234,50")=',L.num('1.234,50'),' res cost "1,5"=',L.res({cost_per_result:{value:'1,5'}}).cost);
})();
