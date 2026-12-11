/* Loads the real page (index.html) in jsdom: the same HTML, CSS and script the phone runs, with taps sent
   as real pointer/click events to the real buttons. jsdom has no layout engine, so sizes and overlaps on
   screen can't be measured here; everything else (menus, text, errors, saving) is the real thing. */
'use strict';
const fs=require('fs');
let JSDOM,VirtualConsole;
try{({JSDOM,VirtualConsole}=require('jsdom'));}catch(e){throw new Error('jsdom is missing: run "npm install" in the repo first');}
const {seeded}=require('./vmgame.js');const C=require('./cascade.js');
const TINY='data:image/webp;base64,UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function boot(file,opts={}){
  let html=typeof opts.html==='string'?opts.html:fs.readFileSync(file,'utf8');
  /* The 37 embedded logos are about 5 MB of image data that jsdom copies every time a screen shows them,
     which makes a long run use many gigabytes. Except where a test asks for the real ones (the load test
     does), each logo is swapped for the same tiny image; nothing else in the page changes. */
  if(!opts.realLogos)html=html.replace(/("[_A-Z]{1,4}":)"data:image\/webp;base64,[A-Za-z0-9+\/=]+"/g,'$1"'+TINY+'"');
  const vc=new VirtualConsole(),errs=[],logs=[];
  vc.on('jsdomError',e=>errs.push(String(e&&e.detail&&e.detail.stack||e&&e.message||e).split('\n').slice(0,4).join(' | ').slice(0,500)));
  vc.on('error',(...a)=>errs.push('console.error: '+a.map(x=>x&&x.stack||String(x)).join(' ').split('\n').slice(0,4).join(' | ').slice(0,500)));
  vc.on('warn',(...a)=>logs.push('warn: '+a.map(String).join(' ').slice(0,300)));
  const rnd=seeded(opts.seed||1);
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,url:'https://ncg0908.github.io/gridiron/',
    beforeParse(w){
      w.Math.random=rnd;
      w.HTMLCanvasElement.prototype.getContext=function(){return null;};
      w.matchMedia=q=>({matches:/max-width|portrait/.test(q)&&!/min-width/.test(q),media:q,addEventListener(){},removeEventListener(){},addListener(){},removeListener(){}});
      w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};w.Element.prototype.scrollTo=function(){};w.Element.prototype.scrollBy=function(){};
      Object.defineProperty(w,'innerWidth',{value:opts.width||390,configurable:true});Object.defineProperty(w,'innerHeight',{value:opts.height||844,configurable:true});
      if(opts.storage)for(const k in opts.storage)w.localStorage.setItem(k,opts.storage[k]);
      /* compressed saves: lend the page Node's own streams (jsdom has none), as Safari and Chrome provide them */
      if(opts.compress){w.CompressionStream=CompressionStream;w.DecompressionStream=DecompressionStream;w.Blob=Blob;w.Response=Response;}
      if(opts.beforeParse)opts.beforeParse(w);
      w.addEventListener('error',e=>errs.push('window error: '+String(e.error&&e.error.stack||e.message).split('\n').slice(0,4).join(' | ')));
      w.addEventListener('unhandledrejection',e=>errs.push('unhandled rejection: '+String(e.reason&&e.reason.stack||e.reason).split('\n').slice(0,3).join(' | ')));
    }});
  const w=dom.window,d=w.document;
  /* Is an element on screen? jsdom's getComputedStyle takes seconds on a big screen and ignores specificity
     and media queries, so this looks only at the rules that set display or visibility, with the same
     cascade as lib/cascade.js, for the element and its parents. */
  let HIDE=null;const hideRules=()=>{if(HIDE)return HIDE;HIDE=[];let order=0;const env={width:w.innerWidth,height:w.innerHeight};
    const walk=list=>{for(const r of list){if(r.type===1){const v=r.style.getPropertyValue('display'),vi=r.style.getPropertyValue('visibility');if(v||vi)for(const sel of C.splitSel(r.selectorText)){if(/:(hover|active|focus)|::/.test(sel))continue;HIDE.push({sel,spec:C.specificity(sel),order,disp:v,vis:vi,imp:r.style.getPropertyPriority('display')==='important'});}order++;}
      else if(r.type===4){if(C.mediaMatches(r.media.mediaText,env))walk(r.cssRules);}else if(r.type===12)walk(r.cssRules);}};
    for(const sh of d.styleSheets)walk(sh.cssRules);return HIDE;};
  const shown=e=>{if(e.hidden)return false;const st=(e.getAttribute('style')||'').replace(/\s+/g,'');if(/display:none/.test(st))return false;if(/visibility:hidden/.test(st))return false;
    let best=null,bv=null;for(const r of hideRules()){let m=false;try{m=e.matches(r.sel);}catch(x){}if(!m)continue;
      if(r.disp&&(!best||C.beats(r,best)))best=r;if(r.vis&&(!bv||C.beats(r,bv)))bv=r;}
    if(/display:(block|flex|grid|inline)/.test(st))best=null;return !(best&&best.disp==='none')&&!(bv&&bv.vis==='hidden');};
  let MEMO=null;const visible=el=>{const memo=MEMO||new Map();for(let e=el;e&&e!==d.documentElement;e=e.parentElement){let v=memo.get(e);if(v===undefined){v=shown(e);memo.set(e,v);}if(!v)return false;}return true;};
  const buttons=()=>{MEMO=new Map();try{return [...d.querySelectorAll('[data-act]')].filter(visible);}finally{MEMO=null;}};
  const acts=()=>buttons().map(b=>b.dataset.act);
  const tap=el=>{const o={bubbles:true,cancelable:true};for(const t of ['pointerdown','mousedown','pointerup','mouseup'])el.dispatchEvent(new w.MouseEvent(t,o));el.click();};
  const find=a=>buttons().find(b=>b.dataset.act===a);
  const state=()=>{try{return w.eval('G&&G.year+"|"+G.phase+"|"+G.week')}catch(e){return '?';}};
  const sig=()=>state()+'#'+acts().join(',')+'#'+(d.getElementById('main')||d.body).textContent.length;
  const why=()=>({state:state(),acts:acts().join(','),len:(d.getElementById('main')||d.body).textContent.length,ov:!!d.querySelector('.pg-ov')});
  /* tap, then wait until the screen stops changing (animations and week-by-week sims finish) */
  async function press(el,maxMs=6000,minMs=0){
    const b4=sig();tap(el);if(minMs)await sleep(minMs);let last=sig(),stable=0,t=0;
    while(t<maxMs){await sleep(60);t+=60;const s=sig();if(d.querySelector('.pg-ov')){stable=0;last=s;continue;}if(s===last){stable+=60;if(stable>=360&&(s!==b4||t>=900))break;}else{stable=0;last=s;}}
    if(process.env.DEBUG_PRESS&&t>=maxMs)console.log('press timed out',el.dataset&&el.dataset.act,JSON.stringify(why()).slice(0,300));
  }
  const typeInto=(vals)=>{[...d.querySelectorAll('input')].filter(visible).forEach((i,j)=>{if(vals[j]==null)return;i.value=vals[j];i.dispatchEvent(new w.Event('input',{bubbles:true}));i.dispatchEvent(new w.Event('change',{bubbles:true}));});};
  const storage=()=>{const o={};for(let j=0;j<w.localStorage.length;j++){const k=w.localStorage.key(j);o[k]=w.localStorage.getItem(k);}return o;};
  const text=()=>(d.getElementById('main')||d.body).textContent;
  const close=()=>{try{w.close();}catch(e){}};
  return {why,dom,w,d,errs,logs,visible,buttons,acts,tap,find,press,state,typeInto,storage,text,close};
}
/* from the title screen to week 1 of a new league, through the real start menus */
async function newLeague(P){
  await sleep(1200);
  let b=P.buttons().find(x=>/Start your dynasty/i.test(x.textContent));if(!b)throw new Error('no "Start your dynasty" button');
  await P.press(b);P.typeInto(['Test','Owner']);
  b=P.find('gmDone');if(!b)throw new Error('no GM Continue button');await P.press(b);
  b=P.find('randTeam');if(!b)throw new Error('no franchise slot lever');await P.press(b,6000,8000);
  for(let i=0;i<2;i++){b=P.find('slotSel');if(!b)break;await P.press(b,6000);}
  if(!/regular/.test(P.state()))throw new Error('new league did not reach the regular season: '+P.state());
}
module.exports={boot,newLeague,sleep};
