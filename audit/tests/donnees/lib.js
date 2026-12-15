// Copie fidèle des fonctions auditées (index.html), avec stubs DOM
const store={};global.localStorage={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{if(global.QUOTA&&v.length>global.QUOTA)throw new Error('QuotaExceeded');store[k]=v}};
const CID='x',SERVER='meta ads',TT='TikTok for Business',TZ='Africa/Algiers';
const WATCHED=[['1','ecom 1'],['2','la marque'],['3','yasser']];
const state={mcp:undefined,data:new Map(),fresh:new Set(),loading:false,done:0,accounts:[],accountsError:'',tt:[],ttError:'',spendSince:new Map(),stamp:null,pix:{key:null},detail:null,tab:'alertes',stampNew:null};
const refresh={disabled:false};const $=id=>id==='refresh'?refresh:{};
let renderHook=()=>{};const setRender=f=>renderHook=f;const render=()=>renderHook();
const watched=()=>[...WATCHED,...state.tt.map(a=>[a.id,a.name])];
const isTT=id=>state.tt.some(a=>a.id===id);
const num=m=>{const v=m&&typeof m==='object'?m.value:m;const n=parseFloat(v);return isNaN(n)?0:n};
function parts(tz,date=new Date()){const f=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});const o={};for(const p of f.formatToParts(date))o[p.type]=p.value;return {day:o.year+'-'+o.month+'-'+o.day,hour:+o.hour+ +o.minute/60}}
const offsetHours=tz=>{const n=new Date(),a=parts(tz,n),b=parts(TZ,n);return Math.round((b.hour-a.hour)+(Date.parse(b.day)-Date.parse(a.day))/36e5)};
function friendly(e,server=SERVER){const c=e&&e.code;if(c==='server_not_connected'||c==='selection_required')return 'Le connecteur « '+server+' » n\'est pas connecté.';const m=String(e&&e.message||e);return m.slice(0,160)}
async function call(tool,args,force,server=SERVER,ttl=600000){
  const opts={cache:force?{refresh:true,staleTime:0}:{staleTime:ttl,gcTime:3600000}};let r;
  for(let n=0;;n++){try{r=await state.mcp.callTool(server,tool,args,opts);break}catch(e){if(!e||!e.retryable||n>=3)throw e;await new Promise(ok=>setTimeout(ok,Math.min((e.retryAfterMs||1500)*(n+1),15000)+Math.random()*500))}}
  state.done++;const at=r.cache?r.cache.storedAt:Date.now();
  if(tool!=='ads_get_ad_accounts'&&ttl<=60000&&(!state.stampNew||at<state.stampNew))state.stampNew=at;
  if(server===TT&&(!state.stampNew||at<state.stampNew))state.stampNew=at;
  let p=r.payload!==undefined?r.payload:r.structuredContent;if(typeof p==='string')p=JSON.parse(p);return p}
async function entities(account,args,force,ttl){
  const {stopZero,...rest}=args;
  const base={ad_account_id:account,client_conversation_id:CID,include_additional_context:false,limit:stopZero?100:500,...(stopZero?{sort:'amount_spent_descending'}:{}),...rest};
  const rows=[];let cursor,truncated=false;
  for(let page=0;page<8;page++){
    const p=await call('ads_get_ad_entities',cursor?{...base,cursor}:base,force,SERVER,ttl);
    if(p.ad_entities===undefined)throw new Error(p.error&&p.error.message||p.error||'Réponse Meta inattendue');
    const pg=typeof p.ad_entities==='string'?JSON.parse(p.ad_entities):p.ad_entities;rows.push(...pg);
    cursor=p.pagination&&p.pagination.next_cursor;if(!cursor)break;
    if(stopZero&&pg.length&&!(num(pg[pg.length-1].amount_spent)>0))break;
    if(page===7)truncated=true;}
  rows.truncated=truncated;return rows}
const ATTR=['name','campaign_id','campaign_name','effective_status','amount_spent','daily_budget','lifetime_budget','start_time','end_time','delivery','results','cost_per_result'];
const spent=[{field:'adset.amount_spent',operator:'GREATER_THAN',value:['0']}];const SPENT0=undefined;
function res(e){const f=v=>{const n=parseFloat(v);return isNaN(n)?null:n};const r=e.results,c=e.cost_per_result;return {nr:r&&r.values&&r.values[0]?f(r.values[0].value):null,cost:c?f(c.value):null,ind:r&&r.indicator||''}}
const stopped=d=>!!d&&['inactive','completed','off'].includes(d.status);
const row=e=>({id:String(e.id),campaign_id:String(e.campaign_id||e.id),campaign:e.campaign_name||e.name||'',name:e.name||'',status:e.effective_status||'',spend:num(e.amount_spent),daily:num(e.daily_budget),lifetime:num(e.lifetime_budget),start:e.start_time||'',end:e.end_time||'',delivery:e.delivery||null,...res(e)});
const running=e=>e.effective_status==='ACTIVE';
const dayMinus=(day,n)=>new Date(Date.parse(day)-n*864e5).toISOString().slice(0,10);
async function loadAccount([id,label],force,prev){
  const out={id,label,ok:false,error:'',hours:null,hoursError:'',restError:'',total:0,life:prev&&prev.life||new Map(),hist:prev&&prev.hist||[],bad:prev&&prev.bad||[]};
  const q=(level,date_preset,fields,filtering,ttl)=>entities(id,{level,date_preset,fields,filtering,stopZero:level==='adset'},force,ttl);
  try{
    const tot=await q('ad_account','today',['amount_spent','timezone_name'],undefined,60000);
    const keep=r=>{const k=r.filter(e=>num(e.amount_spent)>0);k.truncated=r.truncated;return k};
    const t=keep(await q('adset','today',ATTR,SPENT0,60000));
    const y=keep(await q('adset','yesterday',ATTR,SPENT0));
    let week=[],fresh=[];
    try{week=keep(await q('adset','last_7d',ATTR,SPENT0))}catch(e){out.restError='7 derniers jours non lus. '+friendly(e)}
    out.tz=tot[0]&&tot[0].timezone_name||prev&&prev.tz||TZ;out.total=tot[0]?num(tot[0].amount_spent):0;
    const today=new Map();
    for(const e of [...week.filter(running),...fresh])today.set(String(e.id),{...row(e),spend:0});
    for(const e of t)if(running(e))today.set(String(e.id),row(e));
    out.today=[...today.values()];out.yesterday=y.filter(running).map(row);out.week=week.map(row);
    out.truncated=[y,t,week,fresh].some(x=>x.truncated);out.ok=true;
  }catch(e){out.error=friendly(e)}
  return out}
async function loadRest(a,force){
  const q=(level,date_preset,fields,filtering,extra)=>entities(a.id,{level,date_preset,fields,filtering,...extra},force,3600000);
  try{
    const ids=a.today.map(x=>x.id).sort(),chunks=[];for(let i=0;i<ids.length;i+=400)chunks.push(ids.slice(i,i+400));
    const [hist,bad,...life]=await Promise.all([
      q('adset','last_90d',ATTR,undefined,{stopZero:true}),
      q('ad','last_7d',['name','campaign_id','campaign_name','effective_status','amount_spent'],[{field:'ad.effective_status',operator:'IN',value:['DISAPPROVED','WITH_ISSUES']}]),
      ...chunks.map(c=>q('adset','maximum',['name','amount_spent','results','cost_per_result'],undefined,{object_ids:c}))]);
    a.life=new Map(life.flat().map(e=>[String(e.id),{...res(e),spend:num(e.amount_spent)}]));
    a.hist=hist.map(row);
    a.bad=bad.map(e=>({id:String(e.id),campaign_id:String(e.campaign_id),campaign:e.campaign_name||'',name:e.name||'',status:e.effective_status||''}));
    if(hist.truncated||bad.truncated)a.truncated=true;
  }catch(e){a.restError='historique, résultats et refus non actualisés. '+friendly(e)}}
async function loadHours(a,force){
  try{
    const h=await entities(a.id,{level:'adset',date_preset:'today',fields:['name','amount_spent'],filtering:spent,breakdowns:['hourly_stats_aggregated_by_advertiser_time_zone']},force,60000);
    const off=offsetHours(a.tz),map=new Map();
    for(const e of h){if(!num(e.amount_spent))continue;const hr=parseInt(e.hourly_stats_aggregated_by_advertiser_time_zone,10)+off,k=String(e.id);map.set(k,Math.max(map.has(k)?map.get(k):-99,hr))}
    if(h.truncated)a.hoursError='détail heure par heure incomplet';else a.hours=map;
  }catch(e){a.hoursError='arrêts en cours de journée non vérifiés. '+friendly(e)}}
async function ttGet(tool,args,force){const p=await call(tool,args,force,TT);if(!p||p.code!==0||!p.data)throw new Error(p&&p.message||'Réponse TikTok inattendue');return p.data}
async function ttList(tool,args,force){const rows=[];for(let page=1;page<=8;page++){const d=await ttGet(tool,{...args,page,page_size:1000},force);rows.push(...(d.list||[]));if(page>=(d.page_info&&d.page_info.total_page||0))return rows}rows.truncated=true;return rows}
const ttReport=(id,extra,force)=>ttList('report_integrated_get',{advertiser_id:id,report_type:'BASIC',data_level:'AUCTION_ADGROUP',dimensions:['adgroup_id'],metrics:['spend'],...extra},force);
function ttDate(v){if(!v)return '';const d=new Date(v.replace(' ','T')+'Z'),p=parts(TZ,d),m=Math.round(p.hour*60);return p.day+'T'+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+':00+01:00'}
function ttDelivery(g){const s=String(g.secondary_status||'');if(g.operation_status==='DISABLE'||/DISABLE|TIME_DONE|DELETE/.test(s))return {status:'off'};if(/DENY|REJECT|PUNISH|BALANCE_EXCEED|FAIL/.test(s))return {status:'error'};return {status:/DELIVERY_OK|BUDGET_EXCEED|CAMPAIGN_EXCEED/.test(s)?'active':'pending'}}
function ttRow(g,spend){const start=ttDate(g.schedule_start_time);let end=ttDate(g.schedule_end_time);if(end&&Date.parse(end)-Date.now()>5*365*864e5)end='';const total=g.budget_mode==='BUDGET_MODE_TOTAL',b=Number(g.budget)||0,id=String(g.adgroup_id);return {id,campaign_id:String(g.campaign_id||id),campaign:g.campaign_name||g.adgroup_name||'',name:g.adgroup_name||'',status:g.secondary_status||'',spend,daily:total?0:b,lifetime:total?b:0,start,end,delivery:ttDelivery(g),nr:null,cost:null,ind:''}}
async function loadTikTok(acc,force){
  const out={id:acc.id,label:acc.name,tz:acc.tz,ok:false,error:'',hours:null,hoursError:'',life:new Map(),yesterday:[],today:[],hist:[],week:[],bad:[]};
  try{
    const groups=await ttList('smart_plus_adgroup_get',{advertiser_id:acc.id,fields:['adgroup_id']},force);
    const today=parts(acc.tz).day;const between=(start_date,end_date)=>ttReport(acc.id,{start_date,end_date},force);
    const [y,t,week,hist,life]=await Promise.all([between(dayMinus(today,1),dayMinus(today,1)),between(today,today),between(dayMinus(today,6),today),between(dayMinus(today,89),today),ttReport(acc.id,{query_lifetime:true,metrics:['spend','result','cost_per_result']},force)]);
    const spendOf=rows=>new Map(rows.map(r=>[String(r.dimensions.adgroup_id),num(r.metrics.spend)]));
    const sy=spendOf(y),st=spendOf(t),sw=spendOf(week),sh=spendOf(hist);
    out.total=[...st.values()].reduce((x,v)=>x+v,0);
    for(const g of groups){const id=String(g.adgroup_id);out.today.push(ttRow(g,st.get(id)||0));if(sy.has(id))out.yesterday.push(ttRow(g,sy.get(id)));if(sh.get(id))out.hist.push(ttRow(g,sh.get(id)));if(sw.get(id))out.week.push(ttRow(g,sw.get(id)))}
    for(const r of life){const n=parseFloat(r.metrics.result),c=parseFloat(r.metrics.cost_per_result);out.life.set(String(r.dimensions.adgroup_id),{nr:isNaN(n)?null:n,cost:n>0&&!isNaN(c)?c:null,ind:'',spend:num(r.metrics.spend)})}
    const known=new Set(groups.map(g=>String(g.adgroup_id)));out.unknown=[...sw].filter(([id,v])=>v&&!known.has(id)).length;
    out.truncated=[groups,y,t,week,hist,life].some(x=>x.truncated);out.ok=true;
  }catch(e){out.error=friendly(e,TT)}return out}
async function loadTikTokAll(force){
  try{const list=(await ttGet('auth_advertiser_get',{},force)).list||[];
    const info=list.length?(await ttGet('advertiser_info_get',{advertiser_ids:list.map(a=>String(a.advertiser_id))},force)).list||[]:[];
    const by=new Map(info.map(i=>[String(i.advertiser_id),i]));
    state.tt=list.map(a=>{const i=by.get(String(a.advertiser_id))||{};return {id:String(a.advertiser_id),name:'TikTok · '+(i.name||a.advertiser_name),cur:i.currency||'USD',tz:i.timezone||TZ,off:!!i.status&&i.status!=='STATUS_ENABLE'}});
    state.ttError='';render();
  }catch(e){state.tt=[];state.ttError=friendly(e,TT);return}
  for(const acc of state.tt){const r=await loadTikTok(acc,force);state.data.set(r.id,r);state.fresh.add(r.id);render()}}
async function loadTikTokHours(a,force){a.hoursCalled=true}
async function loadAll(force){
  if(!state.mcp||state.loading)return;
  state.loading=true;state.fresh=new Set();state.done=0;$('refresh').disabled=true;state.ttError='';render();
  try{const list=[];let cursor;do{const p=await call('ads_get_ad_accounts',cursor?{client_conversation_id:CID,cursor}:{client_conversation_id:CID},force);list.push(...(p.ad_accounts||[]));cursor=p.next_cursor}while(cursor&&list.length<200);state.accounts=list;state.accountsError=''}catch(e){state.accountsError=friendly(e)}
  state.stampNew=null;
  await Promise.all([...WATCHED.map(async w=>{const r=await loadAccount(w,force,state.data.get(w[0]));state.data.set(r.id,r);state.fresh.add(r.id);render()}),loadTikTokAll(force)]);
  state.stamp=state.stampNew;render();save();
  await Promise.all([...state.data.values()].filter(a=>a.ok).map(async a=>{await Promise.all([(isTT(a.id)?loadTikTokHours:loadHours)(a,force),isTT(a.id)?null:loadRest(a,force)]);render()}));
  save();state.loading=false;$('refresh').disabled=false;render()}
const SNAP='s';
function save(){try{localStorage.setItem(SNAP,JSON.stringify({day:parts(TZ).day,stamp:state.stamp,tt:state.tt,accounts:state.accounts,data:[...state.data.values()].filter(a=>a.ok)},(k,v)=>v instanceof Map?{map:[...v]}:v))}catch(e){}}
function restore(){try{const s=JSON.parse(localStorage.getItem(SNAP),(k,v)=>v&&Array.isArray(v.map)?new Map(v.map):v);if(!s||s.day!==parts(TZ).day)return;state.stamp=s.stamp;state.tt=s.tt||[];state.accounts=s.accounts||[];for(const a of s.data)state.data.set(a.id,{...a,hours:null,hoursError:''})}catch(e){}}
function key(n){
  let s=String(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/0(?=[a-z])|(?<=[a-z])0/g,'o').replace(/[_.\-–,\/]+/g,' ');
  s=s.replace(/\b(new|msg|messages|trafic|site|face|relance|jours?|ntp)\b/g,' ').replace(/(?<=[a-z]{2})\d+\b/g,' ').replace(/\b\d+\b/g,' ').replace(/([a-z؀-ۿ])\1+/g,'$1').replace(/\s+/g,' ').trim();
  const p=['3amo','ag sho','venom','vatrador','vartador','boutique luna','royal wear','mn shop','arche design','anes','myry','chic sac','safiracouture','mena colection','rim lux','houssem camera'].find(x=>s.replace(/ /g,'').startsWith(x.replace(/ /g,'')));
  return p==='vartador'?'vatrador':p||s||String(n)}
module.exports={state,call,entities,loadAccount,loadRest,loadHours,loadTikTok,loadTikTokAll,loadAll,save,restore,key,setRender,store,ttDate,ttDelivery,ttList,row,res,num,friendly,parts,isTT,refresh,stopped,dayMinus,WATCHED};
