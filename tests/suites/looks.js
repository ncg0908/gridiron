/* Small look checks that once slipped through (each was a real bug found on an iPhone):
   - every draft grade badge gets its grade colour, in every place the badges are shown (a plain .ar-g rule that comes later
     must not paint over it), worked out with the same cascade as the screen snapshots;
   - in a live game the two sides always wear clearly different colours (scoreboard, win-probability line, team stats and the
     dots on the field all use the same pair), for every pairing of teams. */
'use strict';
const path=require('path');const {boot,sleep}=require('../lib/dom.js');const {snapshot}=require('../lib/cascade.js');const {loadGame}=require('../lib/vmgame.js');
const GRADES=['A+','A','A-','B+','B','B-','C+','C','D'];
const PLACES=['','ax-ggrid','fx-pk','ax-bigg','ax-frdv','fx-card fx-room ax-dnm'];
function lab(hex){const n=parseInt(String(hex).replace('#',''),16);let c=[n>>16&255,n>>8&255,n&255].map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});
  const [r,g,b]=c,X=(r*.4124+g*.3576+b*.1805)/.95047,Y=r*.2126+g*.7152+b*.0722,Z=(r*.0193+g*.1192+b*.9505)/1.08883,f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
  return [116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];}
const dE=(p,q)=>{const a=lab(p),b=lab(q);return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);};
async function run(ctx){
  const problems=[],out={grades:0,pairs:0,minDistance:null};
  /* 1. grade badges */
  const P=boot(ctx.file,{seed:3});
  try{await sleep(800);const d=P.d,gc=P.w.eval('axGradeC');const box=d.createElement('div');box.id='looks-fixture';
    box.innerHTML=PLACES.map(pl=>`<div class="${pl}">${GRADES.map(g=>`<div class="ar-g ${gc(g)}">${g}</div>`).join('')}</div>`).join('');d.body.appendChild(box);
    for(const env of [{width:375,height:667},{width:430,height:932}]){const s=snapshot(d,env);
      for(const e of s.elements){if(!e.path.includes('#looks-fixture'))continue;const m=/ar-g\.(qb\d)/.exec(e.path);if(!m)continue;out.grades++;const bg=String(e.style['background-color']||'');
        /* the cascade fills in var(): the badge must end up with the colour its grade variable holds */
        const v=String(P.w.eval(`getComputedStyle(document.documentElement).getPropertyValue('--q${m[1].slice(2)}')`)).trim();
        if(!v||bg.toLowerCase()!==v.toLowerCase())problems.push(`grade badge ${e.text} (${m[1]}) in "${e.path.split('>').slice(-2,-1)[0]}" at ${env.width}px is painted ${bg||'nothing'}, not its grade colour`);}}
  }catch(e){problems.push('grade check crashed: '+String(e.message||e));}finally{P.close();}
  /* 2. the two sides' colours in a live game */
  try{const c=loadGame(ctx.file,7),E=c.E;E('generateLeague()');const N=E('G.teams.length');let min=1e9,worst='';
    for(const user of [0,-1]){E(`G.user=${user}`);for(let a=0;a<N;a++)for(let h=0;h<N;h++){if(a===h)continue;const [ca,ch]=E(`sideCols({id:'looks${a}_${h}_${user}',a:${a},h:${h}})`);out.pairs++;
      const x=dE(ca,ch);if(x<min){min=x;worst=`${E(`G.teams[${a}].abbr`)} at ${E(`G.teams[${h}].abbr`)}: ${ca} and ${ch}`;}
      if(x<25&&problems.length<20)problems.push(`live game ${E(`G.teams[${a}].abbr`)} at ${E(`G.teams[${h}].abbr`)}: the two sides wear ${ca} and ${ch}, too close to tell apart`);}}
    out.minDistance=+min.toFixed(1);out.closest=worst;
  }catch(e){problems.push('side colour check crashed: '+String(e.message||e));}
  return {pass:!problems.length,summary:`${out.grades} grade badges checked in ${PLACES.length} places, ${out.pairs} live-game pairings: closest pair ${out.minDistance} apart (${out.closest})`,problems,details:out};
}
module.exports={name:'looks',title:'Look checks: grade colours, the two sides in a live game',run};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html')}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,4000));process.exit(0);});
