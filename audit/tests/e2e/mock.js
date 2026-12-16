/* injected before page load; window.__CFG set by harness */
(()=>{
const CFG=window.__CFG||{};
const TZ='Africa/Algiers';
const parts=(d=new Date())=>{const f=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});const o={};for(const p of f.formatToParts(d))o[p.type]=p.value;return {day:o.year+'-'+o.month+'-'+o.day,hour:+o.hour+ +o.minute/60}};
const iso=ms=>{const d=new Date(ms),p=parts(d),m=Math.round(p.hour*60);return p.day+'T'+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+':00+01:00'};
const H=36e5,D=864e5,NOW=Date.now();
const log=window.__LOG=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const IDS=['1312737906459609','1133314499468249','1896346284186228','3654513594703565','683378077558591'];
const mk=(id,name,campaign,o)=>({id,name,campaign_id:'c'+id,campaign_name:campaign,effective_status:'ACTIVE',daily:30,today:10,yest:28,startAgo:20*D,endIn:null,nr:12,cost:2.5,ind:'messaging_conversation_started',delivery:{status:'active'},lastHour:null,...o});
let n=1;const I=()=>String(100000+n++);
/* base sponsors per account */
const base={
 [IDS[0]]:[
  mk(I(),'AG Sho - new msg','AG Sho - new msg',{daily:50,today:20,yest:48,nr:30,cost:1.6,lastHour:10}),
  mk(I(),'Venom 2 trafic','Venom 2 trafic',{daily:30,today:0,yest:29,lastHour:1,nr:5,cost:6}),
  mk(I(),'Royal wear new','Royal wear new',{daily:20,today:0,yest:0,startAgo:10*H,nr:null,cost:null}),
  mk(I(),'MN Shop msg','MN Shop msg',{daily:60,today:25,yest:55,lastHour:11}),
  mk(I(),'Bad cost','Anes site',{daily:15,today:6,yest:14,nr:2,cost:40,lastHour:11}),
  mk(I(),'Ends soon','Chic Sac 1',{daily:15,today:6,yest:14,nr:20,cost:0.9,endIn:20*H,lastHour:11}),
 ],
 [IDS[1]]:[mk(I(),'LM 1','la marque 1',{daily:25,today:9,yest:24,lastHour:11}),mk(I(),'LM no budget','la marque 2',{daily:0,today:3,yest:4,lastHour:11})],
 [IDS[2]]:[mk(I(),'YC 1','yasser carenzo 1',{daily:40,today:15,yest:38,lastHour:11})],
 [IDS[3]]:[mk(I(),'Gen 1','general a',{daily:10,today:4,yest:9,lastHour:11})],
 [IDS[4]]:[mk(I(),'Loup 1','loupinou 1',{daily:12,today:5,yest:11,lastHour:11})],
};
/* history (older campaigns) for client medians */
const hist={[IDS[0]]:[
  mk(I(),'MN Shop old1','MN Shop old1',{daily:10,today:0,yest:0,startAgo:60*D,endIn:-30*D,spend90:200}),
  mk(I(),'MN Shop old2','MN Shop old2',{daily:12,today:0,yest:0,startAgo:50*D,endIn:-20*D,spend90:300}),
  mk(I(),'Anes old','Anes old',{daily:8,today:0,yest:0,startAgo:45*D,endIn:-20*D,spend90:150}),
]};
for(const k of IDS)for(let i=0;i<4;i++)(base[k+'_peer']=base[k+'_peer']||[]);
/* peers for cost comparison: add extra sponsors to account 0 with cost ~2 */
for(let i=0;i<4;i++)base[IDS[0]].push(mk(I(),'Peer '+i,'peerclient'+i,{daily:20,today:8,yest:19,nr:20,cost:2+i*.1,lastHour:11}));
if(CFG.big){ // 2000 adsets in ecom 1
  const arr=base[IDS[0]];
  for(let i=0;i<2000;i++)arr.push(mk(I(),'bulk '+i,'bulk campaign '+i,{daily:5,today:CFG.bigAllSpent?1+(i%7):0,yest:CFG.bigAllSpent?1:0,effective_status:'ACTIVE',lastHour:11,nr:null,cost:null,startAgo:100*D}));
}
if(CFG.mutate)CFG.mutate.forEach(([acct,idx,patch])=>Object.assign(base[IDS[acct]][idx],patch));
const asRow=(s,preset)=>{
  let spend=preset==='today'?s.today:preset==='yesterday'?s.yest:preset==='maximum'?(s.today+s.yest+s.nr*s.cost*0+ (s.spend90||50)):(s.today+s.yest*6);
  if(preset==='last_90d')spend=(s.spend90||s.today+s.yest*20+50);
  const r={id:s.id,name:s.name,campaign_id:s.campaign_id,campaign_name:s.campaign_name,effective_status:s.effective_status,amount_spent:{value:String(spend)},daily_budget:{value:String(s.daily)},lifetime_budget:{value:'0'},start_time:s.startRaw!==undefined?s.startRaw:iso(NOW-s.startAgo),end_time:s.endIn===null?'':iso(NOW+s.endIn),delivery:s.delivery};
  if(s.nr!==null)r.results={indicator:s.ind,values:[{value:String(s.nr)}]};
  if(s.cost!==null)r.cost_per_result={value:String(s.cost)};
  r.impressions={value:'1200'};r.reach={value:'900'};r.frequency={value:'1.3'};
  return r;
};
const all=a=>[...(base[a]||[]),...(hist[a]||[])];
const err=(m,extra)=>Object.assign(new Error(m),extra||{});
const nowH=parts().hour;
/* page Facebook de chaque pub (via la créa) */
const PAGES=Object.assign({'MN Shop':['828','Mn Shop'],'AG Sho':['512','wirtze gym shop'],'Venom':['1056','Ve Nom 09'],'Royal':['995','Royal wear '],'Anes':['1376','Hichem bendjeddou sponsor'],'peerclient':['1376','Hichem bendjeddou sponsor'],'Chic Sac':['643','Chic sac']},CFG.pages||{});
const pageOf=s=>{const k=Object.keys(PAGES).find(k=>s.campaign_name.startsWith(k));return k?PAGES[k]:['9'+s.id,s.campaign_name]};
const metaTool=async(tool,args)=>{
  const a=args.ad_account_id;
  const bad=CFG.fail&&CFG.fail[a];
  if(bad==='notenabled')throw err('Account is not enabled for the Ads MCP');
  if(bad==='error')throw err('Boom 500 internal');
  if(bad==='retryable'){throw err('rate limit',{retryable:true,retryAfterMs:50})}
  if(CFG.slow&&CFG.slow[a])await sleep(CFG.slow[a]);
  if(tool==='ads_get_ad_accounts'){
    const names=['ecom 1','la marque','yasser carenzo','general','loupinou'];
    const list=IDS.map((id,i)=>({ad_account_id:id,ad_account_name:names[i],currency:'USD',account_status:CFG.disabled&&CFG.disabled.includes(id)?'DISABLED':'ACTIVE',is_ads_mcp_enabled:!(CFG.fail&&CFG.fail[id]==='notenabled'),not_queryable_reason:CFG.disabled&&CFG.disabled.includes(id)?'Compte désactivé par Meta':''}));
    if(CFG.accPages){ if(!args.cursor)return {ad_accounts:list.slice(0,2),next_cursor:'x'}; return {ad_accounts:list.slice(2)} }
    return {ad_accounts:list};
  }
  if(tool==='ads_get_datasets'){
    if(CFG.pixFail)throw err('pixel read failed');
    return {datasets:[{dataset_id:'9'+a.slice(0,5),name:'Pixel '+a.slice(0,4),is_active:true,last_fired_time:'2026-12-14T10:00:00+0100'}],page_info:{has_next_page:false}};
  }
  if(tool==='ads_get_creatives'){
    window.__crCalls=(window.__crCalls||0)+1;if(CFG.creativeFail)throw err('creative read failed');
    return {ad_creatives:(args.creative_ids||[]).map(c=>{const s=Object.values(base).flat().concat(Object.values(hist).flat()).find(x=>'cr'+x.id===c);const pg=s&&pageOf(s);return pg?{id:c,page_id:pg[0]}:{id:c}})};
  }
  if(tool==='ads_get_ad_account_pages'){
    if(CFG.pagesFail)throw err('pages read failed');
    const seen=new Map();for(const s of all(a)){const pg=pageOf(s);if(pg)seen.set(pg[0],pg[1])}
    return {pages:[...seen].map(([page_id,page_name])=>({page_id,page_name}))};
  }
  if(tool==='ads_get_ad_entities'){
    const lv=args.level,dp=args.date_preset;
    if(lv==='ad_account'){
      if(args.time_range){return {ad_entities:[{amount_spent:{value:String(CFG.spendSince??0)}}]}}
      const tot=all(a).reduce((t,s)=>t+(dp==='today'?s.today:0),0);
      return {ad_entities:[{amount_spent:{value:String(tot)},timezone_name:TZ}]};
    }
    if(args.breakdowns){
      const rows=[];
      for(const s of all(a)){if(!s.today)continue;const lh=s.lastHour??Math.floor(nowH)-1;for(let h=Math.max(0,lh-1);h<=lh;h++)rows.push({id:s.id,name:s.name,amount_spent:{value:'1'},hourly_stats_aggregated_by_advertiser_time_zone:String(h).padStart(2,'0')+':00:00 - '+String(h).padStart(2,'0')+':59:59'})}
      return {ad_entities:rows};
    }
    let rows;
    if(lv==='ad'&&args.time_range){
      rows=all(a).map(s=>({id:s.id+'a1',campaign_id:s.campaign_id,campaign_name:s.campaign_name,creative_id:'cr'+s.id,amount_spent:{value:String(s.spend90&&!s.today?s.spend90:s.today+s.yest*10)}}))
        .sort((x,y)=>parseFloat(y.amount_spent.value)-parseFloat(x.amount_spent.value));window.__adCalls=(window.__adCalls||0)+1;
    }else if(lv==='ad'){
      const f=args.filtering&&args.filtering[0];
      if(f&&/DISAPPROVED/.test(JSON.stringify(f))){
        rows=(CFG.disapproved||[]).filter(x=>x.acct===a).map(x=>({id:'ad'+x.id,name:x.name,campaign_id:'c'+base[a][x.idx].id,campaign_name:base[a][x.idx].campaign_name,effective_status:x.status||'DISAPPROVED',amount_spent:{value:'2'}}));
      }else{
        const f2=args.filtering&&args.filtering[0],cid=f2&&f2.value[0];
        rows=all(a).filter(s=>s.campaign_id===cid).flatMap(s=>[1,2].map(k=>({...asRow(s,dp),id:s.id+'a'+k,name:'Ad '+k,adset_id:s.id,adset_name:s.name})));
      }
    }else if(lv==='campaign'){
      if(args.time_range){const seen=new Set();rows=all(a).filter(s=>!seen.has(s.campaign_id)&&seen.add(s.campaign_id)).map(s=>({id:s.campaign_id,name:s.campaign_name,amount_spent:{value:String(s.today+s.yest*10)}})).sort((x,y)=>parseFloat(y.amount_spent.value)-parseFloat(x.amount_spent.value));window.__campCalls=(window.__campCalls||0)+1}
      else rows=all(a).filter(s=>(args.object_ids||[]).includes(s.campaign_id)).map(s=>asRow(s,dp)).slice(0,1);
    }else{
      rows=all(a);
      if(args.object_ids)rows=rows.filter(s=>args.object_ids.includes(s.id));
      const fs=JSON.stringify(args.filtering||[]);window.__fresh=(window.__fresh||0)+(/start_time/.test(fs)?1:0);
      if(/start_time/.test(fs)){if(CFG.freshReject)throw err('Invalid filter field adset.start_time');const st=(args.filtering||[]).find(f=>f.field==='adset.start_time');rows=rows.filter(s=>NOW-s.startAgo>=+st.value[0]*1000&&(!s.endIn||s.endIn>0))}
      else if(args.filtering&&args.filtering[0]&&args.filtering[0].field==='campaign.id')rows=rows.filter(s=>s.campaign_id===args.filtering[0].value[0]);
      rows=rows.map(s=>asRow(s,dp));
      if(args.sort==='amount_spent_descending')rows.sort((x,y)=>parseFloat(y.amount_spent.value)-parseFloat(x.amount_spent.value));
      if(!args.object_ids&&dp==='today')rows=rows;
    }
    const lim=args.limit||500,start=args.cursor?+args.cursor:0,pg=rows.slice(start,start+lim);
    const next=start+lim<rows.length?String(start+lim):undefined;
    const out={ad_entities:CFG.stringEntities?JSON.stringify(pg):pg};
    if(next)out.pagination={next_cursor:next};
    return out;
  }
  throw err('unknown meta tool '+tool);
};
/* TikTok */
const TTA=[['7001','TT Shop A'],['7002','TT Shop B'],['7003','TT Shop C'],['7004','TT Shop D']];
const ttGroups={'7001':[
  {adgroup_id:'g1',adgroup_name:'TT AG1',campaign_id:'tc1',campaign_name:'TT Venom',operation_status:'ENABLE',secondary_status:'ADGROUP_STATUS_DELIVERY_OK',budget:30,budget_mode:'BUDGET_MODE_DAY',schedule_start_time:new Date(NOW-10*D).toISOString().slice(0,19).replace('T',' '),schedule_end_time:'2036-01-01 00:00:00',spend:12,ySpend:25},
  {adgroup_id:'g2',adgroup_name:'TT AG2 deny',campaign_id:'tc2',campaign_name:'TT Anes',operation_status:'ENABLE',secondary_status:'ADGROUP_STATUS_REJECT',budget:20,budget_mode:'BUDGET_MODE_DAY',schedule_start_time:new Date(NOW-10*D).toISOString().slice(0,19).replace('T',' '),schedule_end_time:'',spend:0,ySpend:3},
],'7002':[{adgroup_id:'g3',adgroup_name:'TT B1',campaign_id:'tc3',campaign_name:'TT B campaign',operation_status:'ENABLE',secondary_status:'ADGROUP_STATUS_DELIVERY_OK',budget:10,budget_mode:'BUDGET_MODE_DAY',schedule_start_time:new Date(NOW-10*D).toISOString().slice(0,19).replace('T',' '),schedule_end_time:'',spend:4,ySpend:9}],'7003':[],'7004':[]};
const ttTool=async(tool,args)=>{
  if(CFG.ttFail==='all')throw err('TikTok down');
  const ok=data=>({code:0,message:'OK',data});
  const id=args.advertiser_id;
  if(CFG.ttSlow&&CFG.ttSlow[id])await sleep(CFG.ttSlow[id]);
  if(CFG.ttFailAcc&&CFG.ttFailAcc===id&&tool!=='auth_advertiser_get'&&tool!=='advertiser_info_get')throw err('TikTok account error');
  if(tool==='auth_advertiser_get')return ok({list:TTA.map(([i,n])=>({advertiser_id:i,advertiser_name:n}))});
  if(tool==='advertiser_info_get')return ok({list:TTA.map(([i,n])=>({advertiser_id:i,name:n,currency:i==='7002'?'EUR':'USD',timezone:'Africa/Algiers',status:CFG.ttOff===i?'STATUS_DISABLE':'STATUS_ENABLE'}))});
  if(tool==='smart_plus_adgroup_get')return ok({list:(ttGroups[id]||[]).map(({spend,ySpend,...g})=>g),page_info:{total_page:1}});
  if(tool==='report_integrated_get'){
    const gs=ttGroups[id]||[];
    if(args.data_level==='AUCTION_ADVERTISER')return ok({list:[{metrics:{spend:'55.5'}}],page_info:{total_page:1}});
    if(args.dimensions&&args.dimensions.includes('stat_time_hour'))return ok({list:gs.filter(g=>g.spend).map(g=>({dimensions:{adgroup_id:g.adgroup_id,stat_time_hour:'2026-12-15 0'+Math.min(9,Math.floor(nowH))+':00:00'},metrics:{spend:'1'}})),page_info:{total_page:1}});
    if(args.query_lifetime)return ok({list:gs.map(g=>({dimensions:{adgroup_id:g.adgroup_id},metrics:{spend:'100',result:'10',cost_per_result:'10'}})),page_info:{total_page:1}});
    const sd=args.start_date,ed=args.end_date,t=parts().day;
    const y=new Date(Date.parse(t)-D).toISOString().slice(0,10);
    let f;
    if(sd===t&&ed===t)f=g=>g.spend;else if(sd===y&&ed===y)f=g=>g.ySpend;else f=g=>g.spend+g.ySpend*6+50;
    /* comme TikTok réel : au niveau campagne, result et cost_per_result valent 0 */
    const fc=(args.filtering||[]).find(x=>x.field_name==='campaign_ids'),only=fc?JSON.parse(fc.filter_value):null;if(fc)window.__ttFilter=(window.__ttFilter||0)+1;
    const gsf=only?gs.filter(g=>only.includes(g.campaign_id)):gs;
    if(args.data_level==='AUCTION_CAMPAIGN')return ok({list:gs.map(g=>({dimensions:{campaign_id:g.campaign_id},metrics:{spend:'10',impressions:'1000',reach:'800',frequency:'1.2',result:CFG.ttCampResult||'0',cost_per_result:'0'}})),page_info:{total_page:1}});
    if(args.data_level==='AUCTION_AD')return ok({list:gsf.flatMap(g=>[[1,'5','2','2.5'],[2,'3','1','3'],[3,'0','0','0'],[4,'0','0','0']].map(([k,sp,r,c])=>({dimensions:{ad_id:'ad'+k+g.adgroup_id},metrics:{spend:sp,impressions:'500',reach:'400',frequency:'1.1',result:r,cost_per_result:c,ad_name:'TT ad '+k,adgroup_id:g.adgroup_id,campaign_id:g.campaign_id}}))),page_info:{total_page:1}});
    if(args.data_level==='AUCTION_ADGROUP'&&(args.metrics||[]).includes('result'))return ok({list:gsf.map(g=>({dimensions:{adgroup_id:g.adgroup_id},metrics:{spend:'8',impressions:'1000',reach:'700',frequency:'1.3',result:'3',cost_per_result:'2.67',adgroup_name:g.adgroup_name,campaign_id:g.campaign_id}})),page_info:{total_page:1}});
    return ok({list:gs.filter(f).map(g=>({dimensions:{adgroup_id:g.adgroup_id},metrics:{spend:String(sd===t&&ed===t?g.spend:sd===y&&ed===y?g.ySpend:g.spend+g.ySpend*6+50)}})),page_info:{total_page:1}});
  }
  if(tool==='smart_plus_campaign_get')return ok({list:(ttGroups[id]||[]).map(g=>({campaign_id:g.campaign_id,budget:g.cbudget||0,budget_mode:'BUDGET_MODE_DAY'})),page_info:{total_page:1}});
  if(tool==='pixel_list_get')return ok({pixels:[{pixel_id:'555'+id,pixel_code:'CODE'+id,pixel_name:'TT Pixel '+id,activity_status:'ACTIVE'}],page_info:{total_page:1}});
  throw err('unknown tt tool '+tool);
};
const mcp={callTool:async(server,tool,args,opts)=>{
  log.push({t:Date.now(),server,tool,level:args.level,preset:args.date_preset,acct:args.ad_account_id||args.advertiser_id,refresh:!!(opts&&opts.cache&&opts.cache.refresh)});
  if(CFG.latency)await sleep(CFG.latency);
  const p=server==='meta ads'?await metaTool(tool,args):await ttTool(tool,args);
  return {payload:CFG.stringPayload?JSON.stringify(p):p,cache:{storedAt:Date.now()}};
}};
/* fake db */
const store={billing:{},limits:{},resolved:{},ops:{},audit:{},cards:{},cardops:{},settings:{},clientbill:{},receipts:{},reminders:{},pagemap:{}};
if(CFG.seed){for(const [c,v] of Object.entries(CFG.seed))Object.assign(store[c],JSON.parse(JSON.stringify(v)))}
const subs={};
const emit=c=>(subs[c]||[]).forEach(cb=>cb({docs:Object.entries(store[c]).map(([id,d])=>({id,data:()=>d}))}));
window.__db=store;window.__emit=emit;
const db={collection:c=>({onSnapshot:(cb,errcb)=>{(subs[c]=subs[c]||[]).push(cb);if(CFG.dbFail||(CFG.failColl&&CFG.failColl.includes(c))){setTimeout(()=>errcb&&errcb(new Error('permission denied')),20);return}setTimeout(()=>emit(c),(CFG.collDelay&&CFG.collDelay[c])||10);return()=>{}},doc:id=>({set:async d=>{window.__writes=(window.__writes||[]);window.__writes.push(c);if(CFG.writeFail||(CFG.writeFailColl&&CFG.writeFailColl.includes(c)))throw new Error('write refused '+c);await sleep(CFG.writeDelay||5);store[c][id]=d;emit(c)},delete:async()=>{await sleep(5);delete store[c][id];emit(c)}})})};
const sample=async(msgs,o)=>{window.__sampleCalls=(window.__sampleCalls||0)+1;window.__sampleMsgs=msgs;window.__sampleTools=o&&o.tools?o.tools.map(t=>t.name):null;
  if(o&&o.tools&&CFG.toolCalls){window.__toolOut=[];for(const [n,a] of CFG.toolCalls){const t=o.tools.find(x=>x.name===n);window.__toolOut.push(t?String(await t.execute(a||{})):'MISSING '+n)}}await sleep(CFG.sampleDelay||50);if(o&&o.onText)o.onText({text:'partiel...'});if(CFG.sampleErr)throw Object.assign(new Error('x'),{code:CFG.sampleErr});return {text:'Réponse simulée.'}};
const dls=Object.freeze({save:async r=>{window.__saved=window.__saved||[];if(CFG.saveErr)throw {code:CFG.saveErr,message:'x'};window.__saved.push({filename:r.filename,data:String(r.data)});return {status:'saved'}}});
if(!CFG.noClaude)window.claude={use:async k=>{if(CFG.useReject===k)throw new Error('use('+k+') rejected');return k==='mcp'?mcp:k==='db'?(CFG.noDb?null:db):k==='sample'?(CFG.noSample?null:sample):k==='downloads'?(CFG.noDownloads?null:dls):null}};
})();
