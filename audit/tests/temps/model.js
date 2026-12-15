const NEAR=.8;
const kindKey=s=>(s.life&&kindOfResult(s.life.ind||''))||'';
const peersOf=(s,m)=>m.sponsors.filter(p=>p!==s&&p.life&&p.life.cost>0&&p.life.nr>=1&&isTT(p.account)===isTT(s.account)&&kindKey(p)===kindKey(s)).map(p=>p.life.cost);
function good(s,m){
  const L=s.life;if(!L||!(L.cost>0)||!(L.nr>=3))return '';
  const cur=curOf(s.account),p=peersOf(s,m);
  if(p.length>=3){const med=median(p);return L.cost<=med?'coût '+costTxt(L.cost,cur)+', médiane des autres '+costTxt(med,cur):''}
  return L.nr>=5?fmtn(L.nr)+' résultats à '+costTxt(L.cost,cur):'';
}
function endingSoon(m){
  const now=Date.now(),out=[];
  for(const s of m.sponsors){
    const left=s.end?new Date(s.end)-now:0;
    if(!(left>0&&left<=48*36e5))continue;
    const why=good(s,m);if(why)out.push({s,left,why});
  }
  return out.sort((a,b)=>a.left-b.left);
}
function bad(s,m){
  const L=s.life;if(!L)return '';
  const old=s.start&&Date.now()-new Date(s.start)>864e5;
  if(old&&(L.nr===null||L.nr===0)&&L.spend>=5)return 'aucun résultat pour '+money(L.spend,curOf(s.account));
  if(L.cost===null||!(L.nr>=1)||L.spend<5)return '';
  const p=peersOf(s,m);if(p.length<3)return '';
  const med=median(p);
  return L.cost>=med*1.5?'coût '+costTxt(L.cost,curOf(s.account))+', médiane des autres '+costTxt(med,curOf(s.account)):'';
}
function model(){
  const clients=new Map(),sponsors=[],alerts=[],hidden=[];
  const add_=(al,list)=>{const r=al.key&&state.resolved[al.key];if(r&&al.ids.every(x=>(r.ids||[]).includes(x))){hidden.push(al);return}alerts.push(al);list.forEach(s=>s.alerts.push(al))};
  const client=name=>{const k=key(name);let c=clients.get(k);if(!c)clients.set(k,c={key:k,name,hist:[],accounts:new Set()});if(name.length<c.name.length)c.name=name;return c};
  const loaded=[...state.data.values()].filter(a=>a.ok);
  for(const a of loaded)for(const x of a.hist){const c=client(x.campaign);c.accounts.add(a.id);c.hist.push({...x,account:a.id,tt:isTT(a.id),perDay:perDay(x)})}
  const nowMs=Date.now(),nowAlg=parts(TZ),now=nowAlg.hour;
  for(const a of loaded){
    const tod=new Map(a.today.map(x=>[x.id,x])),yes=new Map(a.yesterday.map(x=>[x.id,x]));
    const week=new Map();for(const x of a.week)week.set(x.campaign_id,(week.get(x.campaign_id)||0)+x.spend);
    const known=new Set();
    for(const id of new Set([...yes.keys(),...tod.keys()])){
      const b=tod.get(id)||yes.get(id);
      if(b.end&&new Date(b.end)<nowMs)continue;
      const start=b.start?new Date(b.start):null;
      if(start&&start>nowMs)continue;
      if(stopped(b.delivery))continue;
      const age=start?(nowMs-start)/36e5:999;
      const sToday=tod.has(id)?tod.get(id).spend:0,sYes=yes.has(id)?yes.get(id).spend:0;
      const isNew=age<=14*24;
      if(!isNew&&!week.get(b.campaign_id)&&!sToday)continue;
      const d=perDay(b),c=client(b.campaign);c.accounts.add(a.id);known.add(b.campaign_id);
      const last=a.hours&&a.hours.has(id)?a.hours.get(id):null;
      const sp={raw:b,life:a.life.get(id)||null,trend:'new',usual:0,account:a.id,accountName:a.label,client:c,id,campaign:b.campaign,name:b.name,daily:d,today:sToday,yesterday:sYes,last,start:b.start,end:b.end,alerts:[]};
      sponsors.push(sp);
      const push=(level,kind,title,detail)=>{const al={level,kind,title,detail,sp,client:c,account:a.id,accountName:a.label};alerts.push(al);sp.alerts.push(al)};
      const prev=c.hist.filter(h=>h.campaign_id!==b.campaign_id&&h.tt===isTT(a.id)&&h.perDay).map(h=>h.perDay);
      if(d&&prev.length>=2){
        const u=median(prev);sp.usual=u;
        sp.trend=d>=u*1.5&&d-u>=1?'up':d<=u*.5&&u-d>=1?'down':'same';
        if(d>=u*1.5&&d-u>=1)push('dn','budget','Budget plus élevé que d\'habitude',money(d)+' par jour, habituel '+money(u));
        else if(d<=u*.5&&u-d>=1)push('dn','budget','Budget plus bas que d\'habitude',money(d)+' par jour, habituel '+money(u));
      }
      const startDay=start?parts(TZ,start).day:'';
      const startedToday=startDay===nowAlg.day;
      const beforeYesterday=start&&(Date.parse(nowAlg.day)-Date.parse(startDay))/864e5>=2;
      if(sToday===0&&sYes===0&&!beforeYesterday&&age>=minGap(now-age,now)){
        push('o','stop','Nouveau, ne consomme pas','Rien dépensé depuis son démarrage, il y a '+Math.floor(age)+' h');
      }else if(a.hours&&!startedToday&&d&&sYes>=d*.7&&sToday<d*.95){
        const from=last===null?0:Math.min(now,last+1);
        if(now-from>=minGap(from,now))push('o','stop','Arrêt de la dépense','Rien depuis '+hhmm(from)+'. Hier '+money(sYes)+', aujourd\'hui '+money(sToday));
      }else if(beforeYesterday&&d&&sYes<d*.2&&sToday===0){
        push('o','stop','Ne consomme pas','Hier '+money(sYes)+' pour '+money(d)+' par jour, rien aujourd\'hui');
      }
    }
  }
  return {clients:[...clients.values()],sponsors,alerts,hidden};
}
