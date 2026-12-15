const L=require('./lib.js');const {state}=L;const log=console.log;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const now=Date.now();
function mock(over={}){return {callTool:async(server,tool,args)=>{
  if(over.fn){const x=await over.fn(server,tool,args);if(x!==undefined)return x}
  if(tool==='ads_get_ad_accounts')return {payload:{ad_accounts:[]}};
  if(server==='meta ads'){const lv=args.level;let rows=[];
    if(lv==='ad_account')rows=[{amount_spent:'10',timezone_name:'Africa/Algiers'}];
    if(lv==='adset'&&args.date_preset==='today'&&!args.breakdowns)rows=over.today||[];
    if(lv==='adset'&&args.date_preset==='yesterday')rows=over.yest||[];
    if(lv==='adset'&&args.date_preset==='last_7d')rows=over.week||[];
    return {payload:{ad_entities:rows}}}
  return {payload:{code:0,data:{list:[],page_info:{total_page:1}}}}}}}
(async()=>{
// T3 render throws -> loading stuck
let n=0;L.setRender(()=>{n++;if(state.loading&&n===4)throw new Error('render boom')});
state.mcp=mock();
await L.loadAll(true).catch(e=>log('T3 loadAll rejected:',e.message));
log('T3 after exception in render: loading=',state.loading,'refresh.disabled=',L.refresh.disabled);
L.setRender(()=>{});state.loading=false;L.refresh.disabled=false;
// T4 TT list transient failure wipes state.tt
state.tt=[{id:'T1',name:'TikTok · A',cur:'USD',tz:'Asia/Shanghai'}];
state.data.set('T1',{id:'T1',label:'TikTok · A',ok:true,tz:'Asia/Shanghai',today:[],yesterday:[],week:[],hist:[],bad:[],life:new Map(),hours:null});
const calls=[];
state.mcp=mock({fn:async(s,t,a)=>{calls.push(s+':'+t+':'+(a.ad_account_id||a.advertiser_id||''));if(t==='auth_advertiser_get')throw Object.assign(new Error('TikTok timeout'),{})}});
await L.loadAll(true);
log('T4 state.tt after TT auth failure:',state.tt.length,'isTT(T1)=',L.isTT('T1'),'; TT data still in state.data ok=',state.data.get('T1').ok);
log('T4 appels Meta faits sur id TikTok T1:',calls.filter(c=>c.startsWith('meta ads')&&c.includes('T1')).length,'->',[...new Set(calls.filter(c=>c.includes(':T1')).map(c=>c.split(':').slice(0,2).join(':')))]);
state.tt=[];state.data.delete('T1');
// T5 pagination: infinite accounts cursor
let k=0;state.mcp=mock({fn:async(s,t)=>{if(t==='ads_get_ad_accounts'){k++;if(k>5000)throw new Error('STOP-test');return {payload:{ad_accounts:[],next_cursor:'same'}}}}});
await L.loadAll(true);log('T5 ads_get_ad_accounts avec curseur constant: appels=',k,'(limite test 5000, aucune borne dans le code) accountsError=',state.accountsError);
// T6 retry: payload-level rate limit not retried; retryable thrown retried 4x
let c6=0;state.mcp=mock({fn:async(s,t,a)=>{if(s==='meta ads'&&a.level==='ad_account'){c6++;return {payload:{error:{message:'rate limit (#17)'}}}}}});
await L.loadAll(true);log('T6 erreur de débit dans payload: tentatives=',c6,'; compte 1 =',JSON.stringify({ok:state.data.get('1').ok,err:state.data.get('1').error}));
// T7 transient fail wipes earlier good data
state.mcp=mock({today:[{id:'a1',name:'A',campaign_id:'c1',campaign_name:'Camp',effective_status:'ACTIVE',amount_spent:'5',daily_budget:'10',start_time:'2026-12-01T10:00:00+0100'}],week:[{id:'a1',name:'A',campaign_id:'c1',campaign_name:'Camp',effective_status:'ACTIVE',amount_spent:'5'}]});
await L.loadAll(true);const before=state.data.get('1');
state.mcp=mock({fn:async(s,t,a)=>{if(s==='meta ads'&&a.level==='adset'&&a.date_preset==='yesterday')throw new Error('Meta 500')}});
await L.loadAll(true);const after=state.data.get('1');
log('T7 avant: ok=',before.ok,'today=',before.today.length,' après échec ponctuel hier: ok=',after.ok,'today=',after.today&&after.today.length,'err=',after.error);
log('T7 snapshot enregistré garde le compte 1 ?',JSON.parse(L.store.s).data.some(d=>d.id==='1'));
})();
