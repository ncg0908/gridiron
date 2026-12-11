/* Live-game field audit. Builds the on-field animation for every play of several simulated games, exactly
   as the live game view does (fvScript, the same code), samples every player 60 times a second and checks:
   - impossible speeds: anyone faster than 11 yards a second (the fastest pro players top out near 10.5)
   - jolts: anyone whose speed changes faster than 40 yards a second every second (about three times what a sprinter's
     legs can do), which shows as a jerk or a snap on screen
   - overlaps: teammates' centres closer than half a yard, or opponents' closer than 0.3 yard (bodies inside
     each other; blockers and tacklers touch at about 0.5-0.8), for longer than a quarter second
   - tackles from too far away: the tackler more than 1.5 yards from the ball carrier at the moment of the tackle
   - overshoots: the ball carrier is downed more than 1 yard away from the spot the play-by-play gives
   - wrong returners: a punt or kick caught by someone other than the player the box score credits
   - preparation time: how long building each play's animation takes (the pause before a play starts)
   Counts are compared with the baseline: more problems than the baseline fails the suite. */
'use strict';
const path=require('path');
const {loadGame}=require('../lib/vmgame.js');
const DT=1000/60,VMAX=11,AMAX=40,OVR=0.5,OVR_OPP=0.3,OVR_MS=250,TK=1.5,OVS=1.0;
function yardsOf(p){const t=p.txt||'';let m=t.match(/for (-?\d+) yds?\b/);if(m)return +m[1];m=t.match(/for a loss of (\d+)/);if(m)return -m[1];if(/for no gain/.test(t))return 0;return null;}
function auditScene(S,fvAt,R,ctx){
  const dur=S.rt?S.rdur:S.dur;const N=Math.floor(dur/DT);if(N<2)return;
  const tOf=j=>S.inv?S.inv(j*DT):j*DT;const A=S.act;const P=A.map(a=>{const q=new Array(N+1);for(let j=0;j<=N;j++)q[j]=fvAt(a.k,tOf(j));return q;});
  R.plays++;R.actorFrames+=A.length*(N+1);
  /* speeds, smoothed over 5 frames */
  for(let ai=0;ai<A.length;ai++){const q=P[ai];let worst=0;for(let j=2;j<=N-2;j++){const v=Math.hypot(q[j+2][0]-q[j-2][0],q[j+2][1]-q[j-2][1])/(4*DT)*1000;if(v>worst)worst=v;}
    if(worst>R.maxSpeed)R.maxSpeed=+worst.toFixed(2);if(worst>VMAX){R.speed++;if(R.ex.speed.length<5)R.ex.speed.push({...ctx,who:A[ai].key,yps:+worst.toFixed(1)});}
    /* jolts: the change of that smoothed speed, over the same span */
    let ja=0;for(let j=4;j<=N-4;j++){const vx0=(q[j][0]-q[j-4][0]),vy0=(q[j][1]-q[j-4][1]),vx1=(q[j+4][0]-q[j][0]),vy1=(q[j+4][1]-q[j][1]),a=Math.hypot(vx1-vx0,vy1-vy0)/((4*DT)*(4*DT))*1e6;if(a>ja)ja=a;}
    if(ja>AMAX){R.jolt++;if(R.ex.jolt.length<5)R.ex.jolt.push({...ctx,who:A[ai].key,ypss:Math.round(ja)});}}
  /* overlaps */
  const need=Math.ceil(OVR_MS/DT);
  for(let a=0;a<A.length;a++)for(let b=a+1;b<A.length;b++){const lim=A[a].tm===A[b].tm?OVR:OVR_OPP;let run=0,hit=false;for(let j=0;j<=N&&!hit;j++){const d=Math.hypot(P[a][j][0]-P[b][j][0],P[a][j][1]-P[b][j][1]);if(d<lim){if(++run>=need)hit=true;}else run=0;}
    if(hit){const same=A[a].tm===A[b].tm;R[same?'overlapSameTeam':'overlapOpponents']++;const k=same?'overlapSameTeam':'overlapOpponents';if(R.ex[k].length<5)R.ex[k].push({...ctx,who:A[a].key+'+'+A[b].key});}}
  /* tackles: distance from tackler to the man holding the ball, at the moment of the tackle */
  const hold=(S.ball||[]).filter(b=>b.k==='h'&&b.a);
  for(const f of (S.fx||[])){if(!f.a)continue;const h=hold.find(b=>f.t>=b.t0-1&&f.t<=b.t1+1&&b.a.tm!==f.a.tm);if(!h)continue;R.tackles++;
    const x=fvAt(f.a.k,f.t),y=fvAt(h.a.k,f.t),d=Math.hypot(x[0]-y[0],x[1]-y[1]);if(d>R.maxTackleDist)R.maxTackleDist=+d.toFixed(2);
    if(d>TK){R.tackleFar++;if(R.ex.tackleFar.length<5)R.ex.tackleFar.push({...ctx,tackler:f.a.key,carrier:h.a.key,yds:+d.toFixed(2)});}}
  return hold;
}
async function run(ctx){
  const games=ctx.games||4,G=loadGame(ctx.file,ctx.seed||5),E=G.E;
  E('generateLeague()');const fvScript=E('fvScript'),fvAt=E('fvAt'),livePlan=E('livePlan');
  const R={games:0,plays:0,actorFrames:0,speed:0,maxSpeed:0,jolt:0,overlapSameTeam:0,overlapOpponents:0,tackles:0,tackleFar:0,maxTackleDist:0,spots:0,overshoot:0,returns:0,wrongReturner:0,errors:0,prepMs:[],ex:{speed:[],jolt:[],overlapSameTeam:[],overlapOpponents:[],tackleFar:[],overshoot:[],wrongReturner:[],errors:[]}};
  for(let gi=0;gi<games;gi++){
    const g=E(`G.sched[${Math.floor(gi/9)}][${gi%9}]`);G.__g=g;E('G.user=__g.h');E('simGame(__g)');E('UI.live={gid:__g.id}');R.games++;
    let pl=null;try{pl=livePlan(g,{gid:g.id,speed:1,idx:0});}catch(e){R.errors++;R.ex.errors.length<5&&R.ex.errors.push('livePlan: '+e.message);}
    for(let i=0;i<g.plays.length;i++){const p=g.plays[i];
      const scenes=[[0,'play']];if(pl&&pl[i]&&pl[i].ko>0)scenes.unshift([1,'kickoff']);
      for(const [ko,kind] of scenes){
        let S;const t0=process.hrtime.bigint();
        try{S=fvScript(g,i,ko,true);}catch(e){R.errors++;if(R.ex.errors.length<5)R.ex.errors.push(`game ${gi} play ${i} ${kind}: ${e.message}`);continue;}
        const ms=Number(process.hrtime.bigint()-t0)/1e6;
        if(!S||S.bad||!S.act||!S.act.length)continue;R.prepMs.push(ms);
        const c={game:gi,play:i,kind,type:p.type};const hold=auditScene(S,fvAt,R,c)||[];
        /* returners */
        const stat=ko?[g.plays[i-1],p].map(q=>q&&(q.d||[]).find(d=>d[1]==='kr')).find(Boolean):(p.d||[]).find(d=>d[1]==='prt'||d[1]==='prY');
        if(stat||ko){const kt=(A=>{const k=A.find(a=>/K$/.test(a.key));return k?k.tm:null;})(S.act);const rec=kt==null?null:hold.filter(b=>b.a.tm!==kt)[0];
          if(rec&&stat){R.returns++;const pid=rec.a.pl&&rec.a.pl.id;if(pid!==stat[0]){R.wrongReturner++;if(R.ex.wrongReturner.length<5)R.ex.wrongReturner.push({...c,shown:pid,credited:stat[0]});}}}
        /* the spot where the carrier is downed */
        if(!ko&&/^(run|pass)$/.test(p.type)&&!/TOUCHDOWN|fumble|FUMBLE|lateral|penalty|Flag/i.test(p.txt)){const y=yardsOf(p);const last=hold[hold.length-1];
          if(y!=null&&last&&last.down&&S.P0!=null&&S.dir){const e=fvAt(last.a.k,last.t1)[0],want=S.P0+S.dir*y;R.spots++;
            if(Math.abs(e-want)>OVS){R.overshoot++;if(R.ex.overshoot.length<5)R.ex.overshoot.push({...c,downedAt:+e.toFixed(1),spot:want});}}}
      }}
    ctx.log&&ctx.log(`  game ${gi+1}/${games}: ${R.plays} scenes so far`);
  }
  const pm=R.prepMs.sort((a,b)=>a-b),q=f=>+pm[Math.min(pm.length-1,Math.floor(pm.length*f))].toFixed(1);
  R.prep={scenes:pm.length,medianMs:q(.5),p90Ms:q(.9),maxMs:+pm[pm.length-1].toFixed(1),meanMs:+(pm.reduce((a,b)=>a+b,0)/pm.length).toFixed(1)};delete R.prepMs;
  const counts=['speed','jolt','overlapSameTeam','overlapOpponents','tackleFar','overshoot','wrongReturner','errors'];
  const fails=[];const base=ctx.baseline&&ctx.baseline.details;
  for(const k of counts){
    if(k==='errors'&&R[k]){fails.push('errors: '+R[k]);continue;}if(!base)continue;
    /* same number of games as the baseline: counts may not go up. A shorter run (--quick) is compared per 1,000 plays, with 10% leeway */
    if(base[k]==null)continue;if(base.games===R.games){if(R[k]>base[k])fails.push(`${k}: ${R[k]} (baseline ${base[k]})`);}
    else{const a=R[k]/R.plays*1000,b=base[k]/base.plays*1000;if(a>b*1.1+0.5)fails.push(`${k}: ${a.toFixed(1)} per 1,000 plays (baseline ${b.toFixed(1)})`);}}
  if(base&&base.prep&&ctx.maxPrepMedianMs&&R.prep.medianMs>ctx.maxPrepMedianMs)fails.push(`play preparation median ${R.prep.medianMs} ms (limit ${ctx.maxPrepMedianMs})`);
  return {pass:!fails.length,summary:`${R.plays} scenes in ${R.games} games: speed ${R.speed}, jolts ${R.jolt}, overlaps ${R.overlapSameTeam}+${R.overlapOpponents}, far tackles ${R.tackleFar}/${R.tackles}, spot misses ${R.overshoot}/${R.spots}, wrong returners ${R.wrongReturner}/${R.returns}, prep median ${R.prep.medianMs} ms`,problems:fails,details:R};
}
module.exports={name:'live',title:'Live-game field audit',run,compare:true};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html'),games:+(process.env.GAMES||2),log:console.log}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,5000));});
