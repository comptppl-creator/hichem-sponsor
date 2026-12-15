const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(__dirname+'/page.html','utf8'),code=fs.readFileSync(__dirname+'/app.js','utf8');
exports.make=async function(opts={}){
  const dom=new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://x.test/'});
  const w=dom.window;w.scrollTo=()=>{};
  const store={}; const listeners={};
  const db={collection:n=>({
    onSnapshot(ok,err){(listeners[n]??=[]).push(ok);ok(snap(n))},
    doc:id=>({set:async v=>{if(opts.dbFail)throw new Error('denied');(store[n]??={})[id]=JSON.parse(JSON.stringify(v));fire(n)},delete:async()=>{delete (store[n]??={})[id];fire(n)}})
  })};
  const snap=n=>({docs:Object.entries(store[n]||{}).map(([id,v])=>({id,data:()=>v}))});
  const fire=n=>(listeners[n]||[]).forEach(f=>f(snap(n)));
  const samples=[];
  if(!opts.noClaude)w.claude={use:async k=>{
    if(k==='db')return opts.noDb?null:db;
    if(k==='sample')return opts.noSample?null:async(msgs,o)=>{samples.push(msgs);return opts.sampleImpl?opts.sampleImpl(msgs,samples.length):{text:'OK'}};
    if(k==='mcp')return opts.mcp||{callTool:async()=>{throw {code:'server_not_connected'}}};
  }};
  const errs=[];w.addEventListener('error',e=>errs.push(e.message));
  w.eval(code);
  await new Promise(r=>setTimeout(r,50));
  return {w,dom,store,samples,fire,errs,t:w.__t,doc:w.document};
};
