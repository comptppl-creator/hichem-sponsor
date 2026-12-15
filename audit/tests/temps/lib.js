// fonctions copiées verbatim de l'artifact (+ stubs)
const TZ='Africa/Algiers';
const RealDate=Date;let NOW=RealDate.now();
class FDate extends RealDate{constructor(...a){if(a.length===0)super(NOW);else super(...a)}static now(){return NOW}}
global.Date=FDate;
const setNow=(day,hhmm)=>{const[h,m]=hhmm.split(':').map(Number);NOW=RealDate.parse(day+'T00:00:00Z')+(h-1)*36e5+m*6e4}; // Algiers=UTC+1
function parts(tz,date=new Date()){
  const f=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const o={};for(const p of f.formatToParts(date))o[p.type]=p.value;
  return {day:o.year+'-'+o.month+'-'+o.day,hour:+o.hour+ +o.minute/60};
}
const offsetHours=tz=>{const n=new Date(),a=parts(tz,n),b=parts(TZ,n);return Math.round((b.hour-a.hour)+(Date.parse(b.day)-Date.parse(a.day))/36e5)};
function minGap(from,to){
  for(let d=Math.floor(from/24)-1;d<=Math.ceil(to/24);d++){if(from<d*24+6&&to>d*24+1)return 6}
  return 4;
}
const hhmm=h=>{const x=((h%24)+24)%24;return String(Math.floor(x)).padStart(2,'0')+'h'+String(Math.floor((x%1)*60)).padStart(2,'0')};
const dayMinus=(day,n)=>new Date(Date.parse(day)-n*864e5).toISOString().slice(0,10);
function ttDate(v){
  if(!v)return '';
  const d=new Date(v.replace(' ','T')+'Z'),p=parts(TZ,d),m=Math.round(p.hour*60);
  return p.day+'T'+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+':00+01:00';
}
function ttDelivery(g){
  const s=String(g.secondary_status||'');
  if(g.operation_status==='DISABLE'||/DISABLE|TIME_DONE|DELETE/.test(s))return {status:'off'};
  if(/DENY|REJECT|PUNISH|BALANCE_EXCEED|FAIL/.test(s))return {status:'error'};
  return {status:/DELIVERY_OK|BUDGET_EXCEED|CAMPAIGN_EXCEED/.test(s)?'active':'pending'};
}
const median=a=>{if(!a.length)return 0;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const perDay=x=>x.daily>0?x.daily:x.lifetime>0&&x.start&&x.end?x.lifetime/Math.max(1,Math.round((new Date(x.end)-new Date(x.start))/864e5)):0;
const num=m=>{const v=m&&typeof m==='object'?m.value:m;const n=parseFloat(v);return isNaN(n)?0:n};
const stopped=d=>!!d&&['inactive','completed','off'].includes(d.status);
const money=(v)=>v.toFixed(2)+'$';
const leftTxt=ms=>{const h=Math.max(1,Math.round(ms/36e5));return h<24?h+' h':Math.floor(h/24)+' j'+(h%24?' '+(h%24)+' h':'')};
const state={data:new Map(),tt:[],resolved:{},accounts:[],limits:{},dbReady:false};
const isTT=id=>state.tt.some(a=>a.id===id);
const curOf=id=>'USD';
const kindOfResult=i=>'';
const costTxt=(c)=>String(c);const fmtn=v=>String(Math.round(v));
function key(n){
  let s=String(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/0(?=[a-z])|(?<=[a-z])0/g,'o').replace(/[_.\-–,\/]+/g,' ');
  s=s.replace(/\b(new|msg|messages|trafic|site|face|relance|jours?|ntp)\b/g,' ').replace(/(?<=[a-z]{2})\d+\b/g,' ').replace(/\b\d+\b/g,' ').replace(/([a-z؀-ۿ])\1+/g,'$1').replace(/\s+/g,' ').trim();
  return s||String(n);
}
const WATCHED=[];const thresholds=()=>[];const allAccounts=()=>[];
