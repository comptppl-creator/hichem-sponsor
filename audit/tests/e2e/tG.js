const {open,end}=require('./lib');const scan=require('./scan');
(async()=>{
 const p=await open('dbg',{});await p.go();await p.waitDone();
 await p.evaluate(()=>{const b=document.createElement('button');b.textContent='x';b.style.cssText='width:20px;height:20px;min-height:0;color:#aaa;background:#fff';document.getElementById('view').append(b)});
 const r=await p.evaluate(scan);console.log(JSON.stringify(r).slice(0,600));
 await end();})();
