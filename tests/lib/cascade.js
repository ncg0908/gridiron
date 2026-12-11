/* A small, faithful CSS cascade for the screen snapshots. jsdom's own getComputedStyle ignores selector
   specificity, !important and media queries, so it can't tell whether a style clean-up changed anything.
   This one does: for every element on screen it works out which declaration wins for every property
   (by origin, !important, specificity, then order), at a given screen width and height, follows
   inheritance for the inherited properties and fills in var() values. Two snapshots that match mean every
   element ends up with the same style. */
'use strict';
const INHERITED=new Set(['color','font-variant-caps','font-family','font-size','font-style','font-variant','font-weight','font-stretch','font-feature-settings','font-variant-numeric','line-height','letter-spacing','word-spacing','text-align','text-indent','text-transform','text-shadow','white-space','visibility','cursor','direction','list-style','list-style-type','list-style-position','quotes','tab-size','word-break','overflow-wrap','hyphens','-webkit-text-size-adjust','text-size-adjust','-webkit-font-smoothing','-moz-osx-font-smoothing','font-kerning','text-rendering','caret-color','accent-color','color-scheme','-webkit-text-fill-color','-webkit-tap-highlight-color','user-select','-webkit-user-select','pointer-events','border-collapse','border-spacing','caption-side','empty-cells']);
/* shorthands become their longhands, so "font: …" followed by "font-family: …" resolves the way a browser does */
const SIDES=['top','right','bottom','left'];
function toks(v){const out=[];let d=0,cur='';for(const ch of v.trim()){if(ch==='(')d++;if(ch===')')d--;if(/\s/.test(ch)&&!d){if(cur)out.push(cur);cur='';}else cur+=ch;}if(cur)out.push(cur);return out;}
function commas(v){const out=[];let d=0,cur='';for(const ch of v){if(ch==='(')d++;if(ch===')')d--;if(ch===','&&!d){out.push(cur.trim());cur='';}else cur+=ch;}out.push(cur.trim());return out;}
const four=t=>[t[0],t[1]??t[0],t[2]??t[0],t[3]??t[1]??t[0]];
const isW=t=>/^(-?[\d.]+[a-z%]*|thin|medium|thick|calc\(.*\)|min\(.*\)|max\(.*\)|clamp\(.*\))$/i.test(t);
const isS=t=>/^(none|hidden|dotted|dashed|solid|double|groove|ridge|inset|outset)$/i.test(t);
const isImg=t=>/^(url|[\w-]*gradient|image-set|-webkit-image-set)\(/i.test(t);
const isCol=t=>/^(#[0-9a-f]{3,8}|rgba?\(.*|hsla?\(.*|transparent|currentcolor|[a-z]+)$/i.test(t)&&!/^(none|repeat|no-repeat|repeat-x|repeat-y|center|top|bottom|left|right|cover|contain|fixed|scroll|local|border-box|padding-box|content-box|auto|space|round)$/i.test(t);
function bw(v){let w='medium',st='none',c='currentcolor';for(const t of toks(v)){if(isS(t))st=t;else if(isW(t))w=t;else c=t;}return [w,st,c];}
const LONGS={margin:SIDES.map(x=>'margin-'+x),padding:SIDES.map(x=>'padding-'+x),inset:SIDES,border:SIDES.flatMap(x=>['width','style','color'].map(k=>'border-'+x+'-'+k)),
  'border-radius':['border-top-left-radius','border-top-right-radius','border-bottom-right-radius','border-bottom-left-radius'],outline:['outline-width','outline-style','outline-color'],gap:['row-gap','column-gap'],overflow:['overflow-x','overflow-y'],
  flex:['flex-grow','flex-shrink','flex-basis'],'flex-flow':['flex-direction','flex-wrap'],background:['background-color','background-image','background-position/size/repeat'],font:['font-style','font-variant','font-weight','font-stretch','font-size','line-height','font-family']};
for(const x of SIDES)LONGS['border-'+x]=['width','style','color'].map(k=>'border-'+x+'-'+k);for(const k of ['width','style','color'])LONGS['border-'+k]=SIDES.map(x=>'border-'+x+'-'+k);
function expandOne(p,v){
  if(/^(inherit|initial|unset|revert)$/.test(v.trim()))return LONGS[p]?LONGS[p].map(q=>[q,v.trim()]):null;
  if(/var\(/.test(v))return null;
  const t=toks(v);
  if(p==='margin'||p==='padding'){const f=four(t);return SIDES.map((s,i)=>[p+'-'+s,f[i]]);}
  if(p==='inset'){const f=four(t);return SIDES.map((s,i)=>[s,f[i]]);}
  if(p==='border-width'||p==='border-style'||p==='border-color'){const k=p.split('-')[1],f=four(t);return SIDES.map((s,i)=>['border-'+s+'-'+k,f[i]]);}
  if(p==='border'){const [w,st,c]=bw(v);return SIDES.flatMap(s=>[['border-'+s+'-width',w],['border-'+s+'-style',st],['border-'+s+'-color',c]]);}
  const bs=p.match(/^border-(top|right|bottom|left)$/);if(bs){const [w,st,c]=bw(v);return [['border-'+bs[1]+'-width',w],['border-'+bs[1]+'-style',st],['border-'+bs[1]+'-color',c]];}
  if(p==='outline'){const [w,st,c]=bw(v);return [['outline-width',w],['outline-style',st],['outline-color',c]];}
  if(p==='border-radius'){if(v.includes('/'))return null;const f=four(t);return [['border-top-left-radius',f[0]],['border-top-right-radius',f[1]],['border-bottom-right-radius',f[2]],['border-bottom-left-radius',f[3]]];}
  if(p==='gap'){return [['row-gap',t[0]],['column-gap',t[1]??t[0]]];}
  if(p==='overflow'){return [['overflow-x',t[0]],['overflow-y',t[1]??t[0]]];}
  if(p==='flex'){if(t[0]==='none')return [['flex-grow','0'],['flex-shrink','0'],['flex-basis','auto']];if(t[0]==='auto')return [['flex-grow','1'],['flex-shrink','1'],['flex-basis','auto']];
    if(t.length===1&&/^[\d.]+$/.test(t[0]))return [['flex-grow',t[0]],['flex-shrink','1'],['flex-basis','0%']];if(t.length===1)return [['flex-grow','1'],['flex-shrink','1'],['flex-basis',t[0]]];
    return [['flex-grow',t[0]],['flex-shrink',/^[\d.]+$/.test(t[1])?t[1]:'1'],['flex-basis',/^[\d.]+$/.test(t[1])?(t[2]??'0%'):t[1]]];}
  if(p==='flex-flow'){let d='row',w='nowrap';for(const x of t){if(/wrap/.test(x))w=x;else d=x;}return [['flex-direction',d],['flex-wrap',w]];}
  if(p==='background'){const L=commas(v);let col='transparent';const imgs=[],rest=[];L.forEach((layer,i)=>{const im=[],re=[];for(const x of toks(layer)){if(isImg(x))im.push(x);else if(i===L.length-1&&isCol(x))col=x;else re.push(x);}imgs.push(im.join(' ')||'none');rest.push(re.join(' '));});
    return [['background-color',col],['background-image',imgs.join(', ')],['background-position/size/repeat',rest.join(', ')]];}
  if(p==='font'){if(/^(caption|icon|menu|message-box|small-caption|status-bar|-apple-system[\w-]*)$/.test(v.trim()))return null;
    let st='normal',va='normal',we='normal',sr='normal',size=null,lh='normal',i=0;
    for(;i<t.length;i++){const x=t[i];if(/^(italic|oblique)$/.test(x))st=x;else if(x==='small-caps')va=x;else if(/^(bold|bolder|lighter|[1-9]00)$/.test(x))we=x;else if(/condensed|expanded/.test(x))sr=x;else if(x==='normal')continue;else break;}
    if(i>=t.length)return null;let sz=t[i++];if(sz.includes('/')){[sz,lh]=sz.split('/');if(!lh)lh=t[i++];}else if(t[i]&&t[i].startsWith('/')){lh=t[i].slice(1)||t[++i];i++;}
    const fam=t.slice(i).join(' ');if(!fam)return null;
    return [['font-style',st],['font-variant',va],['font-weight',we],['font-stretch',sr],['font-size',sz],['line-height',lh],['font-family',fam]];}
  return null;}
let CSD=null;try{CSD=require('cssstyle').CSSStyleDeclaration;}catch(e){}
const EXP=new Map();
function expandCached(p,v){const k=p+':'+v;let lh=EXP.get(k);if(lh===undefined){lh=expandOne(p,v);EXP.set(k,lh);}return lh;}
function expand(style){const out=[];for(let i=0;i<style.length;i++){const p=style[i],v=style.getPropertyValue(p),imp=style.getPropertyPriority(p)==='important';
  const k=p+':'+v;let lh=EXP.get(k);if(lh===undefined){lh=expandOne(p,v);EXP.set(k,lh);}
  if(lh){for(const [q,w] of lh)out.push([q,w,imp,i/1000]);continue;}
  out.push([p,v,imp,i/1000]);}return out;}
const DYN=/:(hover|active|focus-visible|focus-within|focus|visited)\b/g;
function specificity(sel){
  let s=sel.replace(/::?(before|after|first-line|first-letter|placeholder|selection|marker|backdrop|-webkit-[\w-]+)\b/g,m=>{return ' '+'\u0001';});
  let a=0,b=0,c=0;const pe=(s.match(/\u0001/g)||[]).length;c+=pe;s=s.replace(/\u0001/g,'');
  /* :not(x) and :is(x) count their argument; :where() counts nothing */
  s=s.replace(/:where\([^)]*\)/g,'');
  s=s.replace(/:(not|is|has)\(([^)]*)\)/g,(m,f,arg)=>{const sp=arg.split(',').map(x=>specificity(x.trim())).reduce((x,y)=>cmp(x,y)>0?x:y,[0,0,0]);a+=sp[0];b+=sp[1];c+=sp[2];return ' ';});
  a+=(s.match(/#[\w-]+/g)||[]).length;b+=(s.match(/\.[\w-]+/g)||[]).length+(s.match(/\[[^\]]*\]/g)||[]).length+(s.replace(/\[[^\]]*\]/g,'').match(/:(?!:)[\w-]+/g)||[]).length;
  c+=(s.replace(/\[[^\]]*\]|[#.:][\w-]+(\([^)]*\))?/g,' ').match(/(^|[\s>+~(])[a-zA-Z][\w-]*/g)||[]).length;
  return [a,b,c];
}
function cmp(x,y){for(let i=0;i<3;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;}
function mediaMatches(text,env){
  if(!text||/^\s*all\s*$/i.test(text))return true;
  return text.split(',').some(q=>{q=q.trim().toLowerCase();let neg=false;if(q.startsWith('not ')){neg=true;q=q.slice(4);}if(q.startsWith('only '))q=q.slice(5);
    let ok=true;for(const part of q.split(/\s+and\s+/)){const p=part.trim();if(p==='screen'||p==='all'){continue;}if(p==='print'){ok=false;continue;}
      const m=p.match(/^\(\s*([\w-]+)\s*(?::\s*([^)]+))?\)$/);if(!m){ok=false;continue;}const [,f,v]=m;const px=x=>parseFloat(x)*(/em/.test(x)?16:1);
      if(f==='max-width')ok=ok&&env.width<=px(v);else if(f==='min-width')ok=ok&&env.width>=px(v);else if(f==='max-height')ok=ok&&env.height<=px(v);else if(f==='min-height')ok=ok&&env.height>=px(v);
      else if(f==='orientation')ok=ok&&(v.trim()==='portrait')===(env.height>=env.width);else if(f==='hover')ok=ok&&v.trim()===(env.hover||'none');else if(f==='pointer')ok=ok&&v.trim()===(env.pointer||'coarse');
      else if(f==='prefers-reduced-motion')ok=ok&&v.trim()===(env.reducedMotion?'reduce':'no-preference');else if(f==='prefers-color-scheme')ok=ok&&v.trim()===(env.scheme||'dark');
      else if(f==='display-mode')ok=ok&&v.trim()===(env.displayMode||'browser');else if(f==='min-resolution'||f==='-webkit-min-device-pixel-ratio')ok=ok&&(env.dpr||3)>=parseFloat(v);else ok=false;}
    return neg?!ok:ok;});
}
function supports(text){return !/\bselector\(/.test(text)||true;}
/* collect style rules in order, flattening @media/@supports that apply */
function collect(doc,env){
  const rules=[],other=[];let order=0;
  const walk=(list,cond)=>{for(const r of list){
    if(r.type===1){for(const sel of splitSel(r.selectorText)){rules.push({sel,spec:specificity(sel),order:order,style:r.style,cond});}order++;}
    else if(r.type===4){if(mediaMatches(r.media.mediaText,env))walk(r.cssRules,cond);}
    else if(r.type===12){if(supports(r.conditionText))walk(r.cssRules,cond);}
    else other.push(r.cssText.replace(/\s+/g,' '));}};
  for(const sh of doc.styleSheets)walk(sh.cssRules,null);
  return {rules,other};
}
function splitSel(t){const out=[];let d=0,cur='';for(const ch of t){if(ch==='('||ch==='[')d++;if(ch===')'||ch===']')d--;if(ch===','&&!d){out.push(cur.trim());cur='';}else cur+=ch;}if(cur.trim())out.push(cur.trim());return out;}
function parseInline(t){const out=[];let d=0,q=null,cur='';for(const ch of (t||'')+';'){if(q){if(ch===q)q=null;cur+=ch;continue;}if(ch==='"'||ch==="'"){q=ch;cur+=ch;continue;}if(ch==='(')d++;if(ch===')')d--;if(ch===';'&&!d){const i=cur.indexOf(':');if(i>0){let v=cur.slice(i+1).trim(),imp=false;if(/!\s*important$/i.test(v)){imp=true;v=v.replace(/!\s*important$/i,'').trim();}out.push([cur.slice(0,i).trim().toLowerCase(),v,imp]);}cur='';continue;}cur+=ch;}return out;}
/* per element: winning declarations (pseudo '' for the element, '::before' etc for pseudo-elements, ':hover' etc for states) */
function snapshot(doc,env,root){
  const {rules,other}=collect(doc,env);const W=doc.defaultView;
  const cache=new Map();const matchSel=(el,sel)=>{try{return el.matches(sel);}catch(e){return false;}};
  const out=[];const top=root||doc.documentElement;const all=[top,...top.querySelectorAll('*')];
  const vis=el=>{for(let e=el;e;e=e.parentElement){if(e.hidden)return false;}return true;};
  const computed=new Map();const hits=new Map();
  /* one query per selector, rather than testing every selector against every element */
  for(const r of rules){let sel=r.sel,layer='';
    const pm=sel.match(/::?(before|after|placeholder|selection|marker|backdrop|first-line|first-letter|-webkit-[\w-]+)\s*$/);if(pm){layer='::'+pm[1];sel=sel.slice(0,pm.index)||'*';}
    const dyn=sel.match(DYN);if(dyn){layer=dyn.join('')+layer;sel=sel.replace(DYN,'')||'*';sel=sel.replace(/(^|[\s>+~])(?=$|[\s>+~])/g,'$1*');}
    let els;try{els=doc.querySelectorAll(sel);}catch(e){continue;}
    for(const el of els){let L=hits.get(el);if(!L)hits.set(el,L=[]);L.push([r,layer]);}}
  for(const el of all){if(/^(SCRIPT|STYLE|HEAD|META|LINK|TITLE|TEMPLATE)$/.test(el.tagName))continue;
    /* every declaration that applies, with its rank; var() is filled in before shorthands are split, as a browser does */
    const cands={};const add=(layer,p,v,imp,spec,order,inl)=>{(cands[layer]=cands[layer]||[]).push({p,v,imp,spec,order,inl});};
    for(const [r,layer] of (hits.get(el)||[]))for(let i=0;i<r.style.length;i++){const p=r.style[i];add(layer,p,r.style.getPropertyValue(p),r.style.getPropertyPriority(p)==='important',r.spec,r.order+i/1000,false);}
    parseInline(el.getAttribute('style')).forEach(([p,v,imp],i)=>add('',p,v,imp,[1e6,0,0],1e9+i/1000,true));
    const par=el.parentElement&&computed.get(el.parentElement)||{};const me={};
    for(const p in par)if(INHERITED.has(p)||p.startsWith('--'))me[p]=par[p];
    const win=(list)=>{const W={};for(const c of list){const cur=W[c.p];if(!cur||beats(c,cur))W[c.p]=c;}return W;};
    {const W=win((cands['']||[]).filter(c=>c.p.startsWith('--')));for(const p in W)me[p]=W[p].v==='inherit'?par[p]:W[p].v;}
    const sub=(v,ctx,depth=0)=>depth>8?v:String(v).replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]*(?:\([^()]*\))*[^()]*))?\)/g,(m,n,fb)=>ctx[n]!=null?sub(ctx[n],ctx,depth+1):(fb!=null?sub(fb.trim(),ctx,depth+1):'<unset '+n+'>'));
    const resolve=list=>{const out=[];for(const c of list){if(c.p.startsWith('--'))continue;const v=sub(c.v,me);const lh=expandCached(c.p,v);
      if(lh)lh.forEach(([q,w],j)=>out.push({...c,p:q,v:w,order:c.order+j/1e6}));else out.push({...c,v});}return win(out);};
    const W0=resolve(cands['']||[]);for(const p in W0)me[p]=W0[p].v==='inherit'?(par[p]||'initial'):W0[p].v;
    const res={};for(const p in me)if(!p.startsWith('--'))res[p]=me[p];
    computed.set(el,me);
    const extra={};for(const k in cands)if(k){const W=resolve(cands[k]);extra[k]={};for(const p of Object.keys(W).sort())extra[k][p]=W[p].v;}
    out.push({path:pathOf(el),text:(el.children.length?'':el.textContent.trim().slice(0,40)),hidden:!vis(el),style:sortObj(res),states:sortObj(extra)});
  }
  return {elements:out,atRules:other.sort()};
}
function beats(a,b){if(a.imp!==b.imp)return a.imp;if(a.inl!==b.inl)return a.imp?!a.inl:a.inl;const c=cmp(a.spec,b.spec);if(c)return c>0;return a.order>=b.order;}
function sortObj(o){const r={};for(const k of Object.keys(o).sort())r[k]=o[k];return r;}
function pathOf(el){const parts=[];for(let e=el;e&&e.nodeType===1;e=e.parentElement){let s=e.tagName.toLowerCase();if(e.id)s+='#'+e.id;const cl=[...e.classList].sort().join('.');if(cl)s+='.'+cl;if(e.dataset&&e.dataset.act)s+='[act='+e.dataset.act+']';const sib=e.parentElement?[...e.parentElement.children].indexOf(e):0;parts.unshift(s+':'+sib);}return parts.join('>');}
module.exports={snapshot,specificity,mediaMatches,splitSel,beats};
