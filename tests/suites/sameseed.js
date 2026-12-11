/* Same seed, same league. Plays two full seasons (regular season, playoffs, offseason, draft) twice from
   the same random seed and checks the results are identical, then compares them with the results saved in
   the baseline. When the code is reorganised (step 2) this is the proof that the game behaves exactly as
   before: every score, standing, award and draft pick comes out the same. */
'use strict';
const path=require('path');const {loadGame,playSeasons,resultsHash}=require('../lib/vmgame.js');
function fingerprint(c){return c.E(`(()=>{const x=JSON.stringify([G.history,G.teams.map(t=>[t.hist,t.w,t.l,t.pf,t.pa]),G.players.map(p=>[p.id,p.ovr,p.pot,p.tid,p.age]).slice(0,4000),G.sched.flat().map(g=>[g.h,g.a,g.hs,g.as])]);let h=0;for(let i=0;i<x.length;i++)h=(h*31+x.charCodeAt(i))|0;return h;})()`);}
async function run(ctx){
  const seeds=ctx.seeds||[7,2024],seasons=ctx.sameSeedSeasons||2,res={},problems=[];
  for(const seed of seeds){const hs=[];
    for(let k=0;k<2;k++){const c=loadGame(ctx.file,seed);c.E('generateLeague()');c.E('G.user=0');const errs=playSeasons(c,seasons);if(errs.length)problems.push(`seed ${seed}: ${errs[0]}`);
      /* errors the game caught and logged on the way (softErr): a season of play should log none */
      const soft=c.E(`typeof softErr==='function'?(softErr.log||[]).map(x=>x.where+': '+x.msg):[]`);if(soft.length)problems.push(`seed ${seed}: caught errors logged: ${soft.slice(0,3).join('; ')}`);hs.push([resultsHash(c),fingerprint(c)]);}
    res[seed]={results:hs[0][0],full:hs[0][1]};
    if(JSON.stringify(hs[0])!==JSON.stringify(hs[1]))problems.push(`seed ${seed}: two runs gave different leagues`);
    const b=ctx.baseline&&ctx.baseline.details&&ctx.baseline.details.seeds&&ctx.baseline.details.seeds[seed];
    if(b&&(b.results!==res[seed].results||b.full!==res[seed].full))problems.push(`seed ${seed}: results differ from the baseline (${b.full} before, ${res[seed].full} now)`);}
  return {pass:!problems.length,summary:`${seeds.length} seeds × ${seasons} seasons, repeatable${ctx.baseline?', '+(problems.length?'DIFFERENT from':'identical to')+' the baseline':''}`,problems,details:{seasons,seeds:res}};
}
module.exports={name:'sameseed',title:'Same seed gives the same league',run,compare:true};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html')}).then(r=>console.log(JSON.stringify(r,null,1)));
