const P=(...a)=>console.log(...a);
const mk=(o)=>({id:'1',campaign_id:'c1',campaign:'Client A',name:'as1',status:'ACTIVE',spend:0,daily:20,lifetime:0,start:'2026-12-01T00:00:00+0100',end:'',delivery:{status:'active'},nr:null,cost:null,ind:'',...o});
function runAcc({tz='Africa/Algiers',today=[],yesterday=[],week=[],hours=null,hist=[],life=new Map()}){
  state.data=new Map([['A',{id:'A',label:'acc',tz,ok:true,today,yesterday,week,hours,hist,life,bad:[]}]]);
  return model();
}
const titles=m=>m.alerts.map(a=>a.title+' | '+a.detail);
P('== 1. offsetHours demi-heure / DST');
setNow('2026-12-15','10:00');
for(const z of ['Asia/Kolkata','Asia/Kathmandu','Asia/Dubai','America/Los_Angeles','Europe/Paris','Asia/Shanghai'])P(z,offsetHours(z));
setNow('2026-12-15','22:30');P('Dubai @Alger 22:30 (jour Dubai different)',offsetHours('Asia/Dubai'),parts('Asia/Dubai'),parts(TZ));
setNow('2026-03-08','12:00');P('LA le jour du DST (apres passage, off courant)',offsetHours('America/Los_Angeles'),'; heure LA 01h PST = Alger', 1+9,'h reel, code donne',1+offsetHours('America/Los_Angeles'));
console.log('== 2. FAUX POSITIF compte Dubai (+4) entre 21h et 24h Alger');
setNow('2026-12-15','22:30');
{const off=offsetHours('Asia/Dubai');const last=1+off; // depense reelle a l'heure Dubai 01h = 22h Alger => en cours
 const m=runAcc({tz:'Asia/Dubai',today:[mk({spend:1.5})],yesterday:[mk({spend:20})],week:[mk({spend:20})],hours:new Map([['1',last]])});
 P('off',off,'last',last,'alertes:',titles(m));
 const m2=runAcc({tz:'Asia/Dubai',today:[mk({spend:0})],yesterday:[mk({spend:20})],week:[mk({spend:20})],hours:new Map()});
 P('Dubai, jour vient de commencer, hours vide:',titles(m2));}
console.log('== 3. FAUX NEGATIF compte LA (-8) entre 00h et 09h Alger');
setNow('2026-12-15','03:00');
{const off=offsetHours('America/Los_Angeles');const last=9+off;// derniere depense 09h LA = 18h Alger veille => 9h de silence
 const m=runAcc({tz:'America/Los_Angeles',today:[mk({spend:10})],yesterday:[mk({spend:20})],week:[mk({spend:20})],hours:new Map([['1',last]])});
 P('off',off,'last',last,'alertes:',titles(m),'(attendu: Arret de la depense, silence 9h)');
 setNow('2026-12-15','09:30'); 
}
console.log('== 4. minGap');
for(const [f,t] of [[0,4],[0,6],[5.9,10],[6,10],[1,1.5],[-3,3],[22,26],[23,29],[0.5,5.9],[10,24],[24,30]])P('minGap',f,t,minGap(f,t));
console.log('== 5. hhmm');
P(hhmm(-1),hhmm(24),hhmm(25.5),hhmm(-0.5),hhmm(NaN),hhmm(null));
{let bad=[];for(let h=0;h<24;h++)for(let m=0;m<60;m++){const x=h+m/60;if(hhmm(x)!==String(h).padStart(2,'0')+'h'+String(m).padStart(2,'0'))bad.push([h,m,hhmm(x)])}P('hhmm minutes fausses',bad.length,bad.slice(0,6).map(b=>b.join(':')).join(' '))}
{let bad=0;for(let h=0;h<24;h++)for(let m=0;m<60;m++){const p=parts(TZ,new Date(RealDate.UTC(2026,11,15,h,m)));/*alger=utc+1*/ const exp=((h+1)%24);const str=String(Math.floor(p.hour)).padStart(2,'0');if(hhmm(p.hour).slice(3)!==String(m).padStart(2,'0'))bad++}P('hhmm(parts().hour) minutes fausses sur 1440:',bad)}
console.log('== 6. NOUVEAU ne consomme pas : assemblage loadAccount (copie) avec ad set neuf a 0 depense');
{
 const running=e=>e.effective_status==='ACTIVE';
 const keep=r=>r.filter(e=>num(e.amount_spent)>0);
 const apiToday=[{id:'9',effective_status:'ACTIVE',amount_spent:'0'}],apiYes=[{id:'9',effective_status:'ACTIVE',amount_spent:'0'}],apiWeek=[{id:'9',effective_status:'ACTIVE',amount_spent:'0'}];
 const t=keep(apiToday),y=keep(apiYes),week=keep(apiWeek),fresh=[];
 const today=new Map();for(const e of [...week.filter(running),...fresh])today.set(String(e.id),e);for(const e of t)if(running(e))today.set(String(e.id),e);
 P('ad set neuf ACTIVE a 0$ present dans a.today ?',today.size>0,'yesterday',y.filter(running).length);
}
console.log('== 6b. Meme sponsor TikTok (toutes les groupes ajoutes): alerte');
setNow('2026-12-15','14:00');
{let m=runAcc({today:[mk({spend:0,start:'2026-12-15T08:00:00+01:00'})],yesterday:[],week:[]});P('TikTok-like new 6h:',titles(m));
 m=runAcc({today:[mk({spend:0,start:'2026-12-14T08:00:00+01:00'})],yesterday:[],week:[]});P('new started yesterday, 30h:',titles(m));}
console.log('== 7. FAUX NEGATIFS : demarre aujourd hui/hier, depense un peu puis plus rien');
setNow('2026-12-15','18:00');
{const hrs=new Map([['1',9]]);
 let m=runAcc({hours:hrs,today:[mk({spend:0.4,start:'2026-12-15T08:00:00+01:00'})],yesterday:[],week:[]});P('demarre auj 08h, 0.4$ a 09h, rien depuis 9h:',titles(m));
 m=runAcc({hours:new Map(),today:[mk({spend:0,start:'2026-12-14T10:00:00+01:00'})],yesterday:[mk({spend:8,start:'2026-12-14T10:00:00+01:00'})],week:[mk({spend:8})]});P('demarre hier 10h, 8$/20 hier (<70%), 0 auj a 18h:',titles(m));
 m=runAcc({hours:new Map(),today:[mk({spend:0,start:'2026-12-14T10:00:00+01:00'})],yesterday:[mk({spend:15,start:'2026-12-14T10:00:00+01:00'})],week:[mk({spend:15})]});P('hier 15$ (75%), 0 auj, 18h, hours vide:',titles(m));
 m=runAcc({hours:null,today:[mk({spend:0,start:'2026-12-10T10:00:00+01:00'})],yesterday:[mk({spend:20,start:'2026-12-10T10:00:00+01:00'})],week:[mk({spend:20})]});P('hours indisponibles (null) et sponsor a 20$ hier, 0 auj:',titles(m));
}
console.log('== 8. sponsor >14j sans depense 8 jours (absent de week)');
{let m=runAcc({hours:new Map(),today:[mk({spend:0,start:'2026-11-01T10:00:00+01:00'})],yesterday:[],week:[]});P('sponsors:',m.sponsors.length,'alertes:',titles(m));
 m=runAcc({hours:new Map(),today:[mk({spend:0,start:'2026-11-01T10:00:00+01:00'})],yesterday:[],week:[mk({spend:5})]});P('avec 5$ dans la semaine:',m.sponsors.length,titles(m));}
console.log('== 9. budget campagne (daily=0, lifetime=0)');
setNow('2026-12-15','18:00');
{let m=runAcc({hours:new Map([['1',9]]),today:[mk({spend:3,daily:0,start:'2026-12-01T10:00:00+01:00'})],yesterday:[mk({spend:40,daily:0})],week:[mk({spend:40,daily:0})]});P('CBO ad set arrete depuis 9h (hier 40$):',titles(m),'sponsor.daily',m.sponsors[0].daily);}
console.log('== 10. horloge qui avance sur donnees figees (pas de rafraichissement auto)');
{const data=()=>({hours:new Map([['1',9]]),today:[mk({spend:19.5})],yesterday:[mk({spend:20})],week:[mk({spend:20})]});
 for(const t of ['10:30','12:00','15:00','21:00']){setNow('2026-12-15',t);P('now',t,titles(runAcc(data())))}}
console.log('== 11. perDay');
const D=(a,b)=>new FDate(a).toISOString();
for(const [lt,s,e] of [[100,'2026-12-01T00:00:00Z','2026-12-11T00:00:00Z'],[100,'2026-12-11T00:00:00Z','2026-12-01T00:00:00Z'],[100,'2026-12-01T00:00:00Z','2026-12-01T00:00:00Z'],[100,'2026-12-01T00:00:00Z','2026-12-01T05:00:00Z'],[100,'2026-12-01T00:00:00Z','2026-12-02T12:00:00Z'],[100,'2026-12-01T00:00:00Z','2026-12-01T23:59:59Z'],[100,'2026-12-01T00:00:00Z','garbage'],[100,'','2026-12-01']])
 P('lifetime',lt,s,'->',e,'perDay=',perDay({daily:0,lifetime:lt,start:s,end:e}));
console.log('== 12. seuils budget & median');
{const c=(d,hist)=>{state.data=new Map();const h=hist.map((v,i)=>mk({id:'h'+i,campaign_id:'hc'+i,daily:v,spend:5,start:'2026-10-01T00:00:00+01:00'}));
  const m=runAcc({hours:null,hist:h,today:[mk({spend:5,daily:d})],yesterday:[mk({spend:5,daily:d})],week:[mk({spend:5})]});return m.sponsors[0].trend+' '+m.sponsors[0].usual}
 P('u=10 d=15',c(15,[10,10]),'d=14.99',c(14.99,[10,10]),'d=5',c(5,[10,10]),'d=5.01',c(5.01,[10,10]),'u=1.5 d=0.5',c(.5,[1.5,1.5]),'u=1 d=1.5',c(1.5,[1,1]),'1 hist',c(30,[10]));
 P('median []',median([]),'[3]',median([3]),'[1,2]',median([1,2]),'[3,1,2]',median([3,1,2]),'[NaN,1,2]',median([NaN,1,2]),'[10,9,100]',median([10,9,100]))}
console.log('== 13. endingSoon / leftTxt / good / bad');
{setNow('2026-12-15','12:00');
 const mkL=(cost,nr,spend,id)=>({nr,cost,spend,ind:''});
 const peers=[1,2,3,4].map((c,i)=>({id:'p'+i,campaign_id:'pc'+i,spend:30,today:0,yesterday:0,end:'',life:mkL(c,5,30)}));
 const sp=(end,cost,nr)=>({account:'A',start:'2026-12-01T00:00:00+01:00',end,life:mkL(cost,nr,50)});
 const m={sponsors:peers.map(p=>({...p,account:'A'}))};
 const T=(s)=>{m.sponsors.push(s);const r=[good(s,m),bad(s,m)];m.sponsors.pop();return r};
 P('good cost=med(2.5)',T(sp('',2.5,3)),'cost 2.51',T(sp('',2.51,3)));
 P('bad cost=3.75 (1.5*2.5)',T(sp('',3.75,3)),'3.74',T(sp('',3.74,3)));
 P('nr=2 cost 1 (pas good)',T(sp('',1,2)),'spend 4.99 nr0',T({...sp('',null,0),life:{nr:0,cost:null,spend:4.99}}),'spend 5 nr0',T({...sp('',null,0),life:{nr:0,cost:null,spend:5}}));
 P('start 23h ago nr null spend 9',bad({account:'A',start:new FDate(NOW-23*36e5).toISOString(),life:{nr:null,cost:null,spend:9}},m),'| 25h',bad({account:'A',start:new FDate(NOW-25*36e5).toISOString(),life:{nr:null,cost:null,spend:9}},m));
 for(const h of [47.6,48,48.01,23.6,24.4,0.2,36]){P('left',h,'h ->',leftTxt(h*36e5))}
 const e48=new FDate(NOW+48*36e5).toISOString(),e481=new FDate(NOW+48*36e5+1).toISOString();
 const mm={sponsors:[...peers.map(p=>({...p,account:'A'})),{...sp(e48,2,3),account:'A'},{...sp(e481,2,3),account:'A'}]};
 P('endingSoon 48h/48h+1ms',endingSoon(mm).length);}
console.log('== 14. ttDate');
for(const v of ['2026-12-15 23:30:00','2026-12-31 23:59:59','2026-12-15 00:00:00','2026-12-15T22:00:00Z','2026-12-15T22:00:00','0000-00-00 00:00:00','','1970-01-01 00:00:00'])
 {try{P(JSON.stringify(v),'->',ttDate(v))}catch(e){P(JSON.stringify(v),'THROWS',e.name+': '+e.message)}}
console.log('== 15. date de debut illisible (ex Safari +0100) => model() plante ?');
setNow('2026-12-15','14:00');
{try{const m=runAcc({hours:new Map(),today:[mk({spend:3,start:'2026-12-01 garbage'})],yesterday:[],week:[mk({spend:3})]});P('ok',titles(m))}catch(e){P('model() THROWS',e.name,e.message)}
 P('V8 parse +0100:',new RealDate('2026-12-01T10:00:00+0100').toString());}
console.log('== 16. ttDelivery');
for(const g of [{secondary_status:'ADGROUP_STATUS_NOT_START'},{secondary_status:'ADGROUP_STATUS_BUDGET_EXCEED'},{secondary_status:'ADGROUP_STATUS_BALANCE_EXCEED'},{secondary_status:'ADGROUP_STATUS_CAMPAIGN_DISABLE'},{secondary_status:'ADGROUP_STATUS_DELIVERY_OK'},{secondary_status:'ADGROUP_STATUS_AUDIT'}])P(g.secondary_status,ttDelivery(g).status);
console.log('== 17. start sans date');
setNow('2026-12-15','14:00');
{const m=runAcc({hours:new Map(),today:[mk({spend:0,start:''})],yesterday:[],week:[mk({spend:3})]});P(titles(m))}
console.log('== 18. dayMinus');
P(dayMinus('2026-03-29',1),dayMinus('2026-12-31',-1),dayMinus('2026-12-15',-365));try{dayMinus('',1)}catch(e){P('dayMinus("") throws',e.message)}
