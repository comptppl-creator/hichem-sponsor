const H=require('./h.js');const {money,state,balance,alertFor,loads}=H;
const p=(...a)=>console.log(...a);
p('--1 money rounding');
for(const v of [1.005,2.675,0.285,1.255,-0.001,-0.004,1e-14,886.845])p(v,'->',JSON.stringify(money(v)));
p('--2 floor(ratio*100)');
for(const [d,t] of [[29,100],[57,100],[58,100],[0.29,1],[886.85,900],[899.996,900],[1.4,2]])p(d,t,'ratio*100=',d/t*100,'floor=',Math.floor(d/t*100),'exact=',Math.floor(100*d/t));
let m1=0,m2=0,m3=0,N=0;
for(let i=0;i<200000;i++){const t=100+Math.floor(Math.random()*500000),d=Math.floor(Math.random()*t*1.2);N++;
 if((d/t>=.8)!==(5*d>=4*t))m1++; if(Math.floor(d/t*100)!==Math.floor(100*d/t))m2++;}
p('sweep cents: NEAR mismatch',m1,'floor% mismatch',m2,'of',N);
p('--3 sums vs threshold (cents-exact reaching th)');
let bad=0,ex=[];for(let i=0;i<100000;i++){const o=Math.floor(Math.random()*20000),s=Math.floor(Math.random()*90000),f=Math.floor(Math.random()*5000),pd=Math.floor(Math.random()*20000);
 const exact=o+s+f-pd; const fl=o/100+s/100+f/100-pd/100; if(exact<=0)continue; const th=exact/100; // threshold == exact due
 if(!(fl/th>=1)){bad++;if(ex.length<2)ex.push([o,s,f,pd,fl,th])}}
p('due==th exact but ratio<1 (alert not "atteint"):',bad,'/100000',JSON.stringify(ex));
p('0.1+0.2-0.3 =',0.1+0.2-0.3,'->',money(0.1+0.2-0.3));
state.billing.x={opening:0.1,since:'2026-12-01'};state.ops=[{account:'x',date:'2026-12-02',type:'frais',amount:0.2},{account:'x',date:'2026-12-02',type:'paiement',amount:0.3}];
state.spendSince.set('x|2026-12-01',{value:0});
const b=balance({id:'x',cur:'USD',tt:true});p('due',b.due,'label',b.due>0?'Reste dû':b.due<0?'Trop-perçu':'Soldé','display',money(b.due));
p('--4 NaN opening');state.billing.n={opening:undefined,since:'2026-12-01'};state.spendSince.set('n|2026-12-01',{value:5});
const bn=balance({id:'n',cur:'USD',tt:true});p(bn.due,JSON.stringify(alertFor({cur:'USD'},900,bn)));
p('--5 manualOnly when accounts list missing / disabled');
state.billing.m={opening:100,since:'2026-12-01'};
for(const a of [{id:'m',cur:'USD',status:'',mcp:undefined},{id:'m',cur:'USD',status:'DISABLED',mcp:true},{id:'m',cur:'USD',status:'UNSETTLED'}]){const bb=balance(a);p(a.status||'(liste non chargée)',JSON.stringify({manualOnly:bb.manualOnly,due:bb.due}), JSON.stringify(alertFor(a,120,bb)))}
p('--6 loadSpend force flag after refresh clear');
state.spendSince.clear();loads.length=0;balance({id:'m',cur:'USD',status:'ACTIVE',mcp:true});p(JSON.stringify(loads));
p('--7 ops before since ignored silently');
state.billing.o={opening:0,since:'2026-12-10'};state.spendSince.set('o|2026-12-10',{value:50});
state.ops=[{account:'o',date:'2026-12-05',type:'paiement',amount:500},{account:'o',date:'2026-12-10',type:'paiement',amount:10}];
p('due',balance({id:'o',tt:true}).due,'(ops listées: 2, comptées: 1)');
p('--8 paiement négatif');state.ops=[{account:'o',date:'2026-12-11',type:'paiement',amount:-500}];p('due',balance({id:'o',tt:true}).due);
p('--9 TikTok loop windows');
const win=(since,until)=>{const w=[];for(let from=since;from<=until;from=H.dayMinus(from,-365)){const end=H.dayMinus(from,-364);w.push([from,end<until?end:until])}return w};
p(JSON.stringify(win('2025-12-15','2026-12-15')));p('typo 0202-01-01 -> windows:',win('0202-01-01','2026-12-15').length);p('future since:',JSON.stringify(win('2027-01-01','2027-01-01')));
p('--10 tz window');
const parts=(tz,d)=>{const f=new Intl.DateTimeFormat('en-GB',{timeZone:tz,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});const o={};for(const x of f.formatToParts(d))o[x.type]=x.value;return o.year+'-'+o.month+'-'+o.day+' '+o.hour+'h'};
const t=new Date('2026-12-15T22:30:00Z');for(const tz of ['Africa/Algiers','Asia/Dubai','America/Los_Angeles','Europe/Paris'])p(tz,parts(tz,t));
p('--11 totals net advance');
const totals={};for(const d of [500,-200])totals.USD=(totals.USD||0)+d;p(JSON.stringify(totals));
p('--12 ISO id',Date.now().toString(36)+Math.random().toString(36).slice(2,6));
