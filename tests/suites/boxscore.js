/* Box score vs play-by-play. Simulates games and rebuilds every player's box-score line from the plays
   alone (each play lists the stat changes it caused), then compares it with the box score the game shows:
   totals must match exactly, "long" stats must equal the best single play, a field goal's long must match
   the longest good kick in the text, and the final score must equal the score after the last play. */
'use strict';
const path=require('path');const {loadGame}=require('../lib/vmgame.js');
const LONG={rL:'rY',cL:'cY',pL:'pY',pnL:'pnY'};const IGNORE=new Set(['krL','prL']);
async function run(ctx){
  const games=ctx.games||18,G=loadGame(ctx.file,ctx.seed||9),E=G.E;E('generateLeague()');
  const bad=[];let stats=0,n=0,plays=0;
  for(let gi=0;gi<games;gi++){
    const g=E(`G.sched[${Math.floor(gi/9)}][${gi%9}]`);G.__g=g;E('G.user=__g.h');E('simGame(__g)');n++;plays+=g.plays.length;
    const S=new Map(),L=new Map(),FG=new Map();
    for(const p of g.plays){const per=new Map();
      for(const [pid,k,v] of (p.d||[])){const key=pid+'|'+k;S.set(key,(S.get(key)||0)+v);per.set(key,(per.get(key)||0)+v);}
      for(const [key,v] of per){const [pid,k]=key.split('|');for(const l in LONG)if(LONG[l]===k){const lk=pid+'|'+l;L.set(lk,Math.max(L.has(lk)?L.get(lk):0,v));}}
      const m=(p.txt||'').match(/(\d+)-yd field goal is GOOD/);if(m){const k=(p.d||[]).find(d=>d[1]==='fg');if(k)FG.set(k[0]+'|fgL',Math.max(FG.get(k[0]+'|fgL')||0,+m[1]));}}
    for(const [k,v] of L)S.set(k,v);for(const [k,v] of FG)S.set(k,v);
    const B=new Map();for(const [pid,side,st] of g.box)for(const k in st)B.set(pid+'|'+k,st[k]);
    for(const [k,v] of B){const stat=k.split('|')[1];if(IGNORE.has(stat)&&!S.has(k))continue;stats++;const s=S.get(k)||0;if(Math.abs(s-v)>1e-6)bad.push({game:gi,stat:k,box:v,plays:s});}
    for(const [k,v] of S){if(!B.has(k)&&v!==0&&!IGNORE.has(k.split('|')[1]))bad.push({game:gi,stat:k,box:0,plays:v});}
    const last=g.plays[g.plays.length-1].sc;if(last[0]!==g.as||last[1]!==g.hs)bad.push({game:gi,stat:'final score',box:[g.as,g.hs],plays:last});
  }
  return {pass:!bad.length,summary:`${n} games, ${plays} plays, ${stats} box-score numbers checked, ${bad.length} mismatches`,problems:bad.slice(0,20).map(b=>JSON.stringify(b)),details:{games:n,plays,stats,mismatches:bad.length,examples:bad.slice(0,20)}};
}
module.exports={name:'boxscore',title:'Box score matches play-by-play',run};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html')}).then(r=>console.log(JSON.stringify(r,null,1).slice(0,4000)));
