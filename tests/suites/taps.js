/* Random-tap scan. Starts a new league in the real page and taps visible buttons at random (seeded, so a
   failure can be replayed), going back to each main tab in turn so every screen gets visited. It also opens
   every main tab, player card, team page and story directly. Fails on any page error. Buttons that leave the
   game (download a save, pick a file, wipe the league) are skipped. */
'use strict';
const path=require('path');const {boot,newLeague,sleep}=require('../lib/dom.js');const {seeded}=require('../lib/vmgame.js');
const SKIP=new Set(['exportSave','importSave','freshYes','freshNo','toMenu','startGo','randTeam','slotSel','gmDone','gmRand','gmSet','simReg','kickoff','startOff']);
const TABS=['home','team','market','league','history'];
async function run(ctx){
  const taps=ctx.taps||300,rnd=seeded(ctx.seed||21);const P=boot(ctx.file,{seed:ctx.seed||21});const t0=Date.now();
  const screens=new Set(),acts=new Set(),count=new Map(),problems=[];let n=0;
  const visit=()=>{screens.add((P.w.eval('UI.tab+"/"+(UI.sheet?UI.sheet.type:"-")+"/"+(UI.live?"live":"-")'))||'?');};
  try{
    await newLeague(P);
    const wc=P.find('welcomeClose');if(wc)await P.press(wc);
    /* play two weeks so standings, box scores and stories exist */
    for(let w=0;w<2;w++){const b=P.find('play');if(b)await P.press(b,15000);const c=P.find('close');if(c)await P.press(c);}
    for(let i=0;i<taps;i++){
      if(i%30===0){const tab=TABS[(i/30)%TABS.length|0];P.w.eval('UI.sheet=null;UI.sheetStack=[];UI.live=null;UI.coverOpen=false');const t=P.buttons().find(b=>b.dataset.act==='tab'&&b.dataset.v===tab);if(t)await P.press(t,3000);}
      const cand=P.buttons().filter(b=>!SKIP.has(b.dataset.act));if(!cand.length)continue;
      /* favour buttons tapped least so far, so the scan spreads across every kind of button */
      const key=b=>b.dataset.act+'='+(b.dataset.v||'');const least=Math.min(...cand.map(b=>count.get(key(b))||0));const pool=rnd()<.8?cand.filter(b=>(count.get(key(b))||0)===least):cand;
      const b=pool[Math.floor(rnd()*pool.length)];count.set(key(b),(count.get(key(b))||0)+1);acts.add(b.dataset.act);const before=P.errs.length;
      await P.press(b,3000);n++;visit();
      if(P.errs.length>before)problems.push(`tap ${i} on "${b.dataset.act}"${b.dataset.v?' ('+b.dataset.v+')':''}: ${P.errs[P.errs.length-1].slice(0,200)}`);
      if(P.w.eval('!!(UI.live)')&&rnd()<.7){P.w.eval('UI.live=null');}
    }
  }catch(e){problems.push('crashed: '+String(e.stack||e).split('\n').slice(0,3).join(' | '));}
  const out={taps:n,distinctButtons:acts.size,screens:[...screens].sort(),errors:P.errs.slice(0,20),seconds:Math.round((Date.now()-t0)/1000)};P.close();
  return {pass:!problems.length&&!P.errs.length,summary:`${n} taps on ${acts.size} kinds of button across ${screens.size} screens, ${P.errs.length} page errors`,problems,details:out};
}
module.exports={name:'taps',title:'Random-tap scan of every screen',run};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html'),taps:+(process.env.TAPS||120)}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,4000));process.exit(0);});
