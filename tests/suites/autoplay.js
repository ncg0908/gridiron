/* Multi-season autoplay through the real menus: start a dynasty, then play every season by tapping the
   same buttons a player would (sim the regular season, playoffs, awards, offseason, re-signing, free
   agency, the draft, kickoff). Fails on any page error, a stuck screen, or a season that doesn't advance. */
'use strict';
const {boot,newLeague,sleep}=require('../lib/dom.js');
const ORDER=['welcomeClose','close','simReg','playRound','awSkipAll','asgSim','startOff','lotSkip','lotGo','lotDone','letgo','faSubmit','faDone','autoDraft','simToPick','draftRecapDone','kickoff','menuContinue'];
const CONFIRM=/^(autoDraft|faDone|startOff|kickoff|simToPick)$/;
/* a stuck run leaves its save in tests/results/, so the screen it stopped on can be opened again */
function dump(P,tag){try{const fs=require('fs'),path=require('path');const d=path.join(__dirname,'../results');fs.mkdirSync(d,{recursive:true});fs.writeFileSync(path.join(d,'autoplay-'+tag+'.json'),JSON.stringify(P.storage()));}catch(e){console.error('autoplay: could not save the stuck run: '+e.message);}}
const tabBtn=(P,v)=>P.buttons().find(b=>b.dataset.act==='tab'&&b.dataset.v===v);
/* The game stops you from playing when your roster is short at a position, too big or over the cap, and
   shows a "fixRoster" button. A player fixes it the same way: sign a free agent at the missing position
   from Market, or open the roster and release the weakest player. Returns the number of moves made. */
async function fixRoster(P,log){
  let moves=0;
  for(let n=0;n<8;n++){
    const fx=P.buttons().filter(b=>b.dataset.act==='fixRoster');if(!fx.length)break;
    const pos=fx.map(b=>b.dataset.v).find(Boolean);
    if(pos){await P.press(fx.find(b=>b.dataset.v===pos),4000);
      const offers=P.buttons().filter(b=>b.dataset.act==='negOpen'&&/^Negotiate$/.test(b.textContent.trim()));
      let signed=false;
      for(const o of offers.slice(0,4)){if(!o.isConnected)continue;await P.press(o,3000);const sub=P.find('negSubmit');if(!sub){const c=P.find('close');if(c)await P.press(c,2000);continue;}
        await P.press(sub,4000,1900);moves++;if(log)log('  signed a free agent at '+pos);signed=true;break;}
      if(!signed)break;}
    else{await P.press(fx[0],4000);
      const rows=P.buttons().filter(b=>b.dataset.act==='player');
      const ovr=b=>{const o=b.querySelector('.ovr');return o?parseInt(o.textContent,10)||99:99;};
      const weak=rows.sort((a,b)=>ovr(a)-ovr(b))[0];if(!weak)break;
      await P.press(weak,3000);const r=P.find('release');if(!r)break;await P.press(r,3000);const y=P.find('releaseYes');if(!y)break;await P.press(y,3000);moves++;if(log)log('  released a player');}
    const h=tabBtn(P,'home');if(h)await P.press(h,3000);
  }
  const h=tabBtn(P,'home');if(h)await P.press(h,3000);
  return moves;
}
async function run(ctx){
  const seasons=ctx.seasons||10,file=ctx.file;const t0=Date.now();
  const out={seasons:0,steps:0,reloads:0,errors:[],problems:[],perSeason:[]};
  /* Each season runs in a fresh page opened from the previous season's save (like closing and reopening
     the app), which also proves every season's save loads. One long-lived jsdom page grows by about
     45 MB of memory per simulated week, so a single page cannot hold ten seasons here. */
  let storage=ctx.storage||null,P=null,y0=null;
  try{
    for(let s=0;s<seasons;s++){
      P=boot(file,{seed:(ctx.seed||11)+s,storage});
      if(!storage){await newLeague(P);y0=P.w.eval('G.year');}
      else{await sleep(1500);const c=P.find('menuContinue');if(c)await P.press(c);out.reloads++;if(y0==null)y0=P.w.eval('G.year');
        if(P.w.eval('G.year')!==y0+s)out.problems.push('reopened save is in '+P.w.eval('G.year')+', expected '+(y0+s));}
      const ys=Date.now();let last='',same=0,done=false;
      for(let i=0;i<150&&!done;i++){
        let acts=P.acts();
        if(acts.includes('fixRoster')){out.rosterMoves=(out.rosterMoves||0)+await fixRoster(P,process.env.V&&console.log);acts=P.acts();}
        const pick=ORDER.find(a=>acts.includes(a))||acts.find(a=>/(Done|Finish|Close|Skip|Next)$/.test(a||''));
        const st=P.state();
        if(!pick){out.problems.push('no way forward at '+st+' (buttons: '+[...new Set(acts)].join(',')+')');break;}
        if(st+pick===last){if(++same>40){out.problems.push('stuck at '+st+' pressing '+pick+' (buttons: '+[...new Set(acts)].join(',')+')');dump(P,'stuck');break;}}else same=0;last=st+pick;
        if(process.env.V)console.log(i,st,pick);
        let el=P.find(pick);await P.press(el,8000);out.steps++;
        if(CONFIRM.test(pick)){el=P.find(pick);if(el&&(el.classList.contains('cfm')||/confirm/i.test(el.textContent)))await P.press(el,8000);}
        if(P.w.eval('G.year')>y0+s&&P.w.eval('G.phase')==='regular'){done=true;
          const champ=P.w.eval('(()=>{const h=(G.history||[]).find(x=>x.year==='+(y0+s)+');return h&&h.champ!=null&&G.teams[h.champ]?G.teams[h.champ].abbr:"?"})()');
          out.perSeason.push({year:y0+s,seconds:Math.round((Date.now()-ys)/1000),champion:champ,taps:i+1});out.seasons++;ctx.log&&ctx.log(`  season ${out.seasons} (${y0+s}) done, champion ${champ}`);
          await sleep(1500);if(!/regular/.test(P.state()))out.problems.push('new season did not start in the regular season: '+P.state());}
      }
      out.errors.push(...P.errs.map(e=>'season '+(s+1)+': '+e));
      storage=P.storage();await sleep(300);P.close();P=null;
      if(!done)break;
    }
    if(out.seasons<seasons)out.problems.push('only '+out.seasons+' of '+seasons+' seasons completed');
    out.saveBytes=storage?Math.max(0,...Object.values(storage).map(v=>v.length)):0;
  }catch(e){out.problems.push('crashed: '+String(e.stack||e).split('\n').slice(0,3).join(' | '));if(P){out.errors.push(...P.errs);P.close();}}
  out.seconds=Math.round((Date.now()-t0)/1000);
  return {pass:!out.problems.length&&!out.errors.length,summary:`${out.seasons} seasons through the menus, ${out.steps} taps, ${out.reloads} save reopens, ${out.errors.length} page errors, ${out.seconds}s`,problems:out.problems,details:out};
}
module.exports={name:'autoplay',title:'Multi-season autoplay through the real menus',run};
if(require.main===module)run({file:process.argv[2]||require('path').join(__dirname,'../../index.html'),seasons:+(process.env.SEASONS||10),log:console.log,storage:process.env.FROM_SAVE?JSON.parse(require('fs').readFileSync(process.env.FROM_SAVE,'utf8')):null}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,3000));process.exit(r.pass?0:1);});
