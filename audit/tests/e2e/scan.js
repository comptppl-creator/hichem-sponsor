module.exports=function(){
  const out={overflow:[],small:[],contrast:[],docW:document.documentElement.scrollWidth,winW:innerWidth};
  const vis=e=>{const r=e.getBoundingClientRect(),cs=getComputedStyle(e);return r.width>0&&r.height>0&&cs.visibility!=='hidden'&&cs.display!=='none'};
  const desc=e=>e.tagName.toLowerCase()+(e.id?'#'+e.id:'')+(e.className&&typeof e.className==='string'?'.'+e.className.trim().split(/\s+/).join('.'):'')+' "'+(e.innerText||e.value||e.getAttribute('aria-label')||'').trim().slice(0,28).replace(/\n/g,' ')+'"';
  for(const e of document.querySelectorAll('body *')){
    if(!vis(e))continue;
    const r=e.getBoundingClientRect();
    if(r.right>innerWidth+1&&!e.closest('svg'))out.overflow.push(desc(e)+' right='+Math.round(r.right));
    if(e.scrollWidth>e.clientWidth+1&&e.clientWidth>0&&getComputedStyle(e).overflowX!=='visible'&&e.tagName!=='INPUT')out.overflow.push('clipped '+desc(e)+' '+e.scrollWidth+'>'+e.clientWidth);
    if(['BUTTON','SELECT','INPUT','SUMMARY'].includes(e.tagName)&&(r.width<44||r.height<44))out.small.push(desc(e)+' '+Math.round(r.width)+'x'+Math.round(r.height));
  }
  const parse=c=>{const m=c.match(/rgba?\(([^)]+)\)/);if(!m)return null;const p=m[1].split(/[ ,\/]+/).map(Number);return {r:p[0],g:p[1],b:p[2],a:p[3]===undefined?1:p[3]}};
  const lum=c=>{const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)};return .2126*f(c.r)+.7152*f(c.g)+.0722*f(c.b)};
  const blend=(f,b)=>({r:f.r*f.a+b.r*(1-f.a),g:f.g*f.a+b.g*(1-f.a),b:f.b*f.a+b.b*(1-f.a),a:1});
  const bgOf=e=>{const stack=[];for(let n=e;n;n=n.parentElement){const c=parse(getComputedStyle(n).backgroundColor);if(c&&c.a>0){stack.push(c);if(c.a===1)break}}let b={r:255,g:255,b:255,a:1};for(const c of stack.reverse())b=blend(c,b);return b};
  const seen=new Set();
  for(const e of document.querySelectorAll('body *')){
    if(!vis(e))continue;
    const own=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());
    if(!own)continue;
    const cs=getComputedStyle(e);let fg=parse(cs.color);const bg=bgOf(e);fg=blend({...fg,a:fg.a*(+cs.opacity||1)},bg);
    const L1=lum(fg),L2=lum(bg),ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);
    const px=parseFloat(cs.fontSize),bold=+cs.fontWeight>=700,large=px>=24||(px>=18.66&&bold);
    if(ratio<(large?3:4.5)){const k=desc(e)+' '+ratio.toFixed(2)+' '+cs.color+' on '+cs.backgroundColor;if(!seen.has(k)){seen.add(k);out.contrast.push(k+' ('+px+'px)')}}
  }
  out.small=[...new Set(out.small)];out.overflow=[...new Set(out.overflow)];
  return out;
};
