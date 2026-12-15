const num=m=>{const v=m&&typeof m==='object'?m.value:m;const n=parseFloat(v);return isNaN(n)?0:n};
const money=(v,cur='USD')=>{const s=(Math.round(v*100)/100).toLocaleString('fr-FR',{minimumFractionDigits:2,maximumFractionDigits:2});return s+' '+(cur==='USD'?'$':cur==='EUR'?'€':cur)};
const dayMinus=(day,n)=>new Date(Date.parse(day)-n*864e5).toISOString().slice(0,10);
const NEAR=.8;
const state={billing:{},ops:[],spendSince:new Map(),mcp:true,accounts:[],tt:[],limits:{},dbReady:true};
const WATCHED=[['1','ecom 1']];
const queryable=a=>a.tt||(a.status==='ACTIVE'&&a.mcp!==false);
const loads=[];
function loadSpend(a,since,force){const k=a.id+'|'+since;if(state.spendSince.has(k)&&!force)return;state.spendSince.set(k,{loading:true});loads.push({id:a.id,since,force});}
function balance(a){
  const b=state.billing[a.id];if(!b)return null;
  const mine=state.ops.filter(o=>o.account===a.id&&o.date>=b.since);
  const paid=mine.filter(o=>o.type==='paiement').reduce((t,o)=>t+o.amount,0);
  const fees=mine.filter(o=>o.type==='frais').reduce((t,o)=>t+o.amount,0);
  const s=state.spendSince.get(a.id+'|'+b.since);
  const manualOnly=!queryable(a);
  if(!s&&!manualOnly&&state.mcp)loadSpend(a,b.since);
  const spend=s&&s.value!==undefined?s.value:null;
  const known=spend!==null||manualOnly;
  return {since:b.since,start:b.opening,paid,fees,spend,manualOnly,error:s&&s.error,due:known?b.opening+(spend||0)+fees-paid:null};
}
function alertFor(a,th,b){ // copy of model() seuil block + thresholds
  const due=b?b.due:null, ratio=due===null?null:due/th;
  if(ratio===null||ratio<NEAR)return null;
  return {lvl:ratio>=1?'r':'o',detail:money(due,a.cur)+' dû sur '+money(th,a.cur)+' ('+Math.floor(ratio*100)+' %)'+(ratio<1?', reste '+money(th-due,a.cur):'')};
}
module.exports={num,money,dayMinus,balance,state,loads,alertFor,queryable,loadSpend};
