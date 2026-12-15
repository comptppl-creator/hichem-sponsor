const P=(...a)=>console.log(...a);
const mk=(o)=>({id:'1',campaign_id:'c1',campaign:'Client A',name:'as1',status:'ACTIVE',spend:0,daily:20,lifetime:0,start:'2026-12-01T00:00:00+0100',end:'',delivery:{status:'active'},nr:null,cost:null,ind:'',...o});
function runAcc({tz='Africa/Algiers',today=[],yesterday=[],week=[],hours=null}){
  state.data=new Map([['A',{id:'A',label:'acc',tz,ok:true,today,yesterday,week,hours,hist:[],life:new Map(),bad:[]}]]);return model();}
// sponsor sain: depense en continu, derniere depense = heure courante du compte
for(const tz of ['Africa/Algiers','Europe/Paris','Asia/Dubai','Asia/Shanghai','America/Los_Angeles']){
  const fp=[];
  for(let h=0;h<24;h++)for(const mn of ['00','30']){
    setNow('2026-12-15',String(h).padStart(2,'0')+':'+mn);
    const a=parts(tz),off=offsetHours(tz),ah=Math.floor(a.hour);
    const m=runAcc({tz,hours:new Map([['1',ah+off]]),today:[mk({spend:20*a.hour/24})],yesterday:[mk({spend:20})],week:[mk({spend:20})]});
    if(m.alerts.length)fp.push(String(h).padStart(2,'0')+':'+mn);
  }
  P(tz,'faux positifs (sponsor sain) aux heures Alger:',fp.length?fp[0]+' .. '+fp[fp.length-1]+' ('+fp.length+' creneaux de 30 min)':'aucun');
}
// sponsor reellement arrete depuis 8h (derniere depense heure compte = H-8)
for(const tz of ['Africa/Algiers','America/Los_Angeles']){
  const fn=[];
  for(let h=0;h<24;h++){
    setNow('2026-12-15',String(h).padStart(2,'0')+':15');
    const a=parts(tz),off=offsetHours(tz);
    const lastAcc=Math.floor(a.hour)-8; if(lastAcc<0)continue; // stoppe 8h plus tot, meme jour compte
    const m=runAcc({tz,hours:new Map([['1',lastAcc+off]]),today:[mk({spend:8})],yesterday:[mk({spend:20})],week:[mk({spend:20})]});
    if(!m.alerts.length)fn.push(h);
  }
  P(tz,'faux negatifs (arret depuis 8h non signale) aux heures Alger:',fn.join(','));
}
console.log('== 10 bis horloge avance, donnees figees (charge a 10:30, dernier spend 09h, 10$/20)');
for(const t of ['10:30','12:00','15:00','21:00']){setNow('2026-12-15',t);P('now',t,runAcc({hours:new Map([['1',9]]),today:[mk({spend:10})],yesterday:[mk({spend:20})],week:[mk({spend:20})]}).alerts.map(a=>a.detail))}
