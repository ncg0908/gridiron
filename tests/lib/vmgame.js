/* Loads the game's script into a plain Node sandbox (no page), with a seeded Math.random.
   Fast and fully repeatable: used for simulation-level checks (results, box scores, live field). */
'use strict';
const fs=require('fs'),vm=require('vm');
function seeded(seed){let s=seed|0;return()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function gameScript(html){
  /* the game is the last <script> block of the page */
  const a=html.lastIndexOf('<script>'),b=html.lastIndexOf('</script>');
  if(a<0||b<a)throw new Error('no game script found');
  let js=html.slice(a+8,b);
  /* no page here: skip the boot that draws the first screen */
  const BOOT="if(typeof document!=='undefined'){\n  const h=window.claude";
  if(!js.includes(BOOT))throw new Error('boot block not found');
  return js.replace(BOOT,"if(false){\n  const h=window.claude");
}
function loadGame(file,seed=12345){
  const js=gameScript(fs.readFileSync(file,'utf8'));
  const store={},M=Object.create(Math);M.random=seeded(seed);
  const noop=()=>{};
  const deep=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>'':k==='then'?undefined:deep,apply:()=>deep,construct:()=>deep});
  const ctx={console,Math:M,Date,JSON,setTimeout:()=>0,clearTimeout:noop,setInterval:()=>0,clearInterval:noop,
    localStorage:{getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];},key:i=>Object.keys(store)[i],get length(){return Object.keys(store).length;}},
    navigator:{userAgent:'node'},performance:{now:()=>Date.now()},requestAnimationFrame:()=>0,cancelAnimationFrame:noop,
    innerWidth:390,innerHeight:844,matchMedia:()=>({matches:false,addEventListener:noop,removeEventListener:noop}),addEventListener:noop,removeEventListener:noop,
    TextEncoder,TextDecoder,structuredClone,Intl,Map,Set,WeakMap,Promise,Uint8Array,Array,Object,Number,String,Symbol,Error,RegExp,Proxy,Reflect,isNaN,isFinite,parseInt,parseFloat};
  ctx.document={addEventListener:noop,removeEventListener:noop,hidden:true,getElementById:()=>null,querySelector:()=>null,querySelectorAll:()=>[],createElement:()=>deep,body:deep,documentElement:deep,fonts:null,head:deep};
  ctx.window=ctx;ctx.globalThis=ctx;ctx.self=ctx;
  vm.createContext(ctx);
  vm.runInContext(js+'\n;globalThis.__get=n=>eval(n);',ctx,{filename:'game.js'});
  ctx.E=s=>ctx.__get(s);ctx.store=store;
  return ctx;
}
/* one number that changes if any season result, standing or team history changes */
function resultsHash(c){return c.E(`(()=>{const x=JSON.stringify([G.history,G.teams.map(t=>[t.hist,t.w,t.l,t.pf,t.pa])]);let h=0;for(let i=0;i<x.length;i++)h=(h*31+x.charCodeAt(i))|0;return h;})()`);}
/* plays seasons with the same calls the menus make; returns errors thrown along the way */
function playSeasons(c,n,onSeason){
  const errs=[];const step=(name,code)=>{try{c.E(code);}catch(e){errs.push(name+': '+String(e&&e.stack||e).split('\n').slice(0,3).join(' | '));}};
  for(let s=0;s<n;s++){
    step('regular',`{let n=0;while(G.phase==='regular'&&n++<60){if(playWeek()===false){aiManage(G.user);fillReq(G.user);}}}`);
    step('playoffs',`{let n=0;while(G.phase==='playoffs'&&n++<12){if(awardsPending())finishAwards();if(poBlocked())fillReq(G.user);playRound();}}`);
    if(onSeason)onSeason(c,s);
    step('offseason',`startOffseason();`);
    step('resign',`roster(G.user).filter(p=>p.yrs<=0).forEach(p=>toFA(p));afterResign();`);
    step('fa',`if(G.phase==='fa'){if(G.fae&&G.fae.stage==='offer')resolveFA();goToDraft();}`);
    step('draft',`autoDraftAll();`);
    step('kickoff',`if(G.phase==='final'){aiManage(G.user,true);fillReq(G.user);kickoff();}`);
    if(c.E('G.phase')!=='regular'){errs.push('season '+s+' ended in phase '+c.E('G.phase'));break;}
  }
  return errs;
}
module.exports={loadGame,resultsHash,playSeasons,seeded};
