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
   - return tacklers: on a punt, kick or fumble return, the man the game credits with the tackle more than 1.5 yards from the
     returner when he goes down
   - loose balls: on a muff or fumble, the ball coming loose more than a yard from the play-by-play's spot, or the man who ends up
     with it more than a yard from the game's spot after the play
   - frozen defenders: after a touchdown, a defender on his feet standing dead still (under 0.15 yards a second for half a second)
   - players closer than 0.75 yard, centre to centre, for more than a quarter second, both on their feet, except a handoff, a pass
     and its catcher, a tackler wrapped around his runner and two men both going up for a ball
   - preparation time: how long building each play's animation takes (the pause before a play starts)
   Returns, loose balls and touchdowns come up only a few times a game, so for those three checks 24 more games are played
   and only those plays are built.
   Counts are compared with the baseline: more problems than the baseline fails the suite. */
'use strict';
const path=require('path');
const {loadGame}=require('../lib/vmgame.js');
const DT=1000/60,VMAX=11,AMAX=40,OVR=0.5,OVR_OPP=0.3,OVR_MS=250,TK=1.5,OVS=1.0,CLOSE=0.75,FROZEN_V=0.15,FROZEN_MS=500;
function yardsOf(p){const t=p.txt||'';let m=t.match(/for (-?\d+) yds?\b/);if(m)return +m[1];m=t.match(/for a loss of (\d+)/);if(m)return -m[1];if(/for no gain/.test(t))return 0;return null;}
function auditScene(S,fvAt,R,ctx,rare,play){
  const dur=S.rt?S.rdur:S.dur;const N=Math.floor(dur/DT);if(N<2)return;
  const tOf=j=>S.inv?S.inv(j*DT):j*DT;const A=S.act;const P=A.map(a=>{const q=new Array(N+1);for(let j=0;j<=N;j++)q[j]=fvAt(a.k,tOf(j));return q;});
  if(!rare){R.plays++;R.actorFrames+=A.length*(N+1);}
  const hold=(S.ball||[]).filter(b=>b.k==='h'&&b.a),need=Math.ceil(OVR_MS/DT);
  if(!rare){
  /* speeds, smoothed over 5 frames */
  for(let ai=0;ai<A.length;ai++){const q=P[ai];let worst=0;for(let j=2;j<=N-2;j++){const v=Math.hypot(q[j+2][0]-q[j-2][0],q[j+2][1]-q[j-2][1])/(4*DT)*1000;if(v>worst)worst=v;}
    if(worst>R.maxSpeed)R.maxSpeed=+worst.toFixed(2);if(worst>VMAX){R.speed++;if(R.ex.speed.length<5)R.ex.speed.push({...ctx,who:A[ai].key,yps:+worst.toFixed(1)});}
    /* jolts: the change of that smoothed speed, over the same span */
    let ja=0;for(let j=4;j<=N-4;j++){const vx0=(q[j][0]-q[j-4][0]),vy0=(q[j][1]-q[j-4][1]),vx1=(q[j+4][0]-q[j][0]),vy1=(q[j+4][1]-q[j][1]),a=Math.hypot(vx1-vx0,vy1-vy0)/((4*DT)*(4*DT))*1e6;if(a>ja)ja=a;}
    if(ja>AMAX){R.jolt++;if(R.ex.jolt.length<5)R.ex.jolt.push({...ctx,who:A[ai].key,ypss:Math.round(ja)});}}
  /* overlaps */
  for(let a=0;a<A.length;a++)for(let b=a+1;b<A.length;b++){const lim=A[a].tm===A[b].tm?OVR:OVR_OPP;let run=0,hit=false;for(let j=0;j<=N&&!hit;j++){const d=Math.hypot(P[a][j][0]-P[b][j][0],P[a][j][1]-P[b][j][1]);if(d<lim){if(++run>=need)hit=true;}else run=0;}
    if(hit){const same=A[a].tm===A[b].tm;R[same?'overlapSameTeam':'overlapOpponents']++;const k=same?'overlapSameTeam':'overlapOpponents';if(R.ex[k].length<5)R.ex[k].push({...ctx,who:A[a].key+'+'+A[b].key});}}
  /* tackles: distance from tackler to the man holding the ball, at the moment of the tackle */
  for(const f of (S.fx||[])){if(!f.a)continue;const h=hold.find(b=>f.t>=b.t0-1&&f.t<=b.t1+1&&b.a.tm!==f.a.tm);if(!h)continue;R.tackles++;
    const x=fvAt(f.a.k,f.t),y=fvAt(h.a.k,f.t),d=Math.hypot(x[0]-y[0],x[1]-y[1]);if(d>R.maxTackleDist)R.maxTackleDist=+d.toFixed(2);
    if(d>TK){R.tackleFar++;if(R.ex.tackleFar.length<5)R.ex.tackleFar.push({...ctx,tackler:f.a.key,carrier:h.a.key,yds:+d.toFixed(2)});}}
  }
  /* players closer than 0.75 yard (centre to centre) for more than a quarter second, both on their feet. Men allowed to be that
     close: a handoff or pitch, a pass and its catcher, a tackler wrapping up his runner (or the tackler the
     game credits, at the moment he brings him down), two men going up for the same ball */
  {const tS=j=>tOf(j),ex=new Map(),key=(a,b)=>a<b?a+'|'+b:b+'|'+a,I=new Map(A.map((a,x)=>[a,x]));
    const exAdd=(a,b,t0,t1)=>{if(!I.has(a)||!I.has(b)||a===b)return;const k=key(I.get(a),I.get(b));(ex.get(k)||ex.set(k,[]).get(k)).push([t0,t1]);};
    const B=S.ball||[],rcv=b=>b.to||(hold.find(h=>Math.abs(h.t0-b.t1)<5)||{}).a;
    for(let j=1;j<B.length;j++){const p=B[j-1],q=B[j];if(p.k==='h'&&q.k==='h'&&p.a&&q.a&&p.a!==q.a)exAdd(p.a,q.a,p.t1-600,q.t0+450);}
    B.forEach(b=>{if(b.k==='a'&&b.from){const to=rcv(b);if(to)exAdd(b.from,to,b.t0-200,b.t1+300);}});
    (S.fx||[]).forEach(f=>{if(!f.a)return;const h=hold.find(b=>f.t>=b.t0-1&&f.t<=b.t1+1&&b.a.tm!==f.a.tm)||hold.find(b=>b.down&&b.t0>=f.t-1&&b.t0<=f.t+800);if(h)exAdd(f.a,h.a,f.t-150,f.t+900);});
    {const dI=B.findIndex(b=>b.k==='h'&&b.down&&b.a),d=B[dI];   /* the tackler the game credits, wrapping up the man he brought down (not after a loose ball someone else picked up) */
      if(play&&d&&!(dI>0&&B[dI-1].k==='a'&&B[dI-1].sp==='g')){const ids=new Set((play.d||[]).filter(e=>e[1]==='tk'||e[1]==='sk').map(e=>e[0]));if(play.m&&play.m.ti!=null)ids.add(play.m.ti);
        A.forEach(a=>{if(a.pl&&ids.has(a.pl.id)&&a.tm!==d.a.tm)exAdd(a,d.a,d.t0-250,d.t0+400);});}}
    const lifts=(S.mv||[]).filter(m=>m.kind==='lift'&&m.a);for(const m of lifts)for(const o of lifts)if(o!==m&&o.a.tm!==m.a.tm&&Math.abs(o.t0-m.t0)<300)exAdd(m.a,o.a,Math.min(m.t0,o.t0)-150,Math.max(m.t1,o.t1)+300);
    const down=A.map(()=>[]);(S.mv||[]).forEach(m=>{if(m.kind==='down'&&I.has(m.a))down[I.get(m.a)].push([m.t0-60,m.t1+150]);});
    const dn=hold.find(b=>b.down);if(dn&&I.has(dn.a))down[I.get(dn.a)].push([dn.t0,1e9]);
    const isDown=(x,t)=>down[x].some(([a,b])=>t>=a&&t<=b);
    for(let a=0;a<A.length;a++)for(let b=a+1;b<A.length;b++){const E2=ex.get(key(a,b))||[];let run=0,hit=false,minD=9,jh=0;
      for(let j=0;j<=N&&!hit;j++){jh=j;const dx=P[a][j][0]-P[b][j][0];if(dx>CLOSE||dx<-CLOSE){run=0;continue;}const d=Math.hypot(dx,P[a][j][1]-P[b][j][1]);
        if(d>=CLOSE){run=0;continue;}const t=tS(j);if(isDown(a,t)||isDown(b,t)||E2.some(([t0,t1])=>t>=t0&&t<=t1)){run=0;continue;}
        if(d<minD)minD=d;if(++run>=need)hit=true;}
      if(hit){R.close++;if(R.ex.close.length<(R.exMax||5))R.ex.close.push({...ctx,who:A[a].key+'+'+A[b].key,yds:+minD.toFixed(2),atMs:Math.round(jh*DT),whistleMs:dn?Math.round(S.fwd?S.fwd(dn.t0):dn.t0):null});}}}
  /* after a touchdown: defenders standing dead still. The moment of the score is when the man with the ball crosses the goal line he is going for;
     a defender on his feet who stops dead after it (under 0.15 yards a second for half a second or more) is frozen: real players brake,
     then jog or walk (time a man spends on the ground, and getting up, is not counted) */
  {let jTD=-1,car=null;for(const h of hold){if(h.down)continue;const dC=h.a.tm===S.ot?S.dir:-S.dir,g0=dC>0?100:0,gx=x=>dC*(x-g0)>=0,ai=A.indexOf(h.a);if(ai<0||gx(fvAt(h.a.k,h.t0)[0]))continue;
    for(let j=0;j<=N;j++){const t=tOf(j);if(t<h.t0||t>h.t1)continue;if(gx(P[ai][j][0])){jTD=j;car=h.a;break;}}if(jTD>=0)break;}
    if(jTD>=0&&(N-jTD)*DT>=1000){R.scores++;const j0=jTD,need2=Math.round(FROZEN_MS/DT),w=3;
      const downAt=(a,t)=>(S.mv||[]).some(m=>m.kind==='down'&&m.a===a&&t>=m.t0-60&&t<=m.t1+150);
      for(let ai=0;ai<A.length;ai++){if(A[ai].tm===car.tm)continue;const q=P[ai];let run=0,hit=false;
        for(let j=j0;j<=N-w&&!hit;j++){if(downAt(A[ai],tOf(j))){run=0;continue;}const v=Math.hypot(q[j+w][0]-q[j][0],q[j+w][1]-q[j][1])/(w*DT)*1000;if(v<FROZEN_V){if(++run>=need2)hit=true;}else run=0;}
        if(hit){R.frozen++;if(R.ex.frozen.length<5)R.ex.frozen.push({...ctx,who:A[ai].key});}}}}
  return hold;
}
async function run(ctx){
  const games=ctx.games||4,G=loadGame(ctx.file,ctx.seed||5),E=G.E;
  E('generateLeague()');const fvScript=E('fvScript'),fvAt=E('fvAt'),livePlan=E('livePlan');
  const R={exMax:ctx.exMax,games:0,plays:0,actorFrames:0,speed:0,maxSpeed:0,jolt:0,overlapSameTeam:0,overlapOpponents:0,tackles:0,tackleFar:0,maxTackleDist:0,spots:0,overshoot:0,returns:0,wrongReturner:0,close:0,scores:0,frozen:0,retTackles:0,retTackleFar:0,maxRetTackleDist:0,looseSpots:0,looseMiss:0,errors:0,prepMs:[],ex:{close:[],frozen:[],retTackleFar:[],looseMiss:[],speed:[],jolt:[],overlapSameTeam:[],overlapOpponents:[],tackleFar:[],overshoot:[],wrongReturner:[],errors:[]}};
  /* the rarer moments (returns, muffs and fumbles, touchdowns) come up only a few times a game: after the full games, more games are
     played and only those plays are built, for the four checks that are about them */
  const rareGames=ctx.rareGames!=null?ctx.rareGames:24;R.rareGames=rareGames;
  const isRare=(g,i)=>{const p=g.plays[i];if(!p||p.type==='note')return false;return /TOUCHDOWN|fumble|FUMBLE|MUFFED/.test(p.txt)||p.m&&p.m.ti!=null||(p.d||[]).some(d=>d[1]==='prt');};
  for(let gi=0;gi<games+rareGames;gi++){const rare=gi>=games;
    const g=E(`G.sched[${Math.floor(gi/9)}][${gi%9}]`);G.__g=g;E('G.user=__g.h');E('simGame(__g)');E('UI.live={gid:__g.id}');if(!rare)R.games++;
    let pl=null;try{pl=livePlan(g,{gid:g.id,speed:1,idx:0});}catch(e){R.errors++;R.ex.errors.length<5&&R.ex.errors.push('livePlan: '+e.message);}
    for(let i=0;i<g.plays.length;i++){const p=g.plays[i];if(rare&&!isRare(g,i))continue;
      const scenes=[[0,'play']];if(!rare&&pl&&pl[i]&&pl[i].ko>0)scenes.unshift([1,'kickoff']);
      for(const [ko,kind] of scenes){
        let S;const t0=process.hrtime.bigint();
        try{S=fvScript(g,i,ko,true);}catch(e){R.errors++;if(R.ex.errors.length<5)R.ex.errors.push(`game ${gi} play ${i} ${kind}: ${e.message}`);continue;}
        const ms=Number(process.hrtime.bigint()-t0)/1e6;
        if(!S||S.bad||!S.act||!S.act.length)continue;if(!rare)R.prepMs.push(ms);
        const c={game:gi,play:i,kind,type:p.type};const hold=auditScene(S,fvAt,R,c,rare,ko?null:p)||[];
        /* returners */
        const stat=ko?[g.plays[i-1],p].map(q=>q&&(q.d||[]).find(d=>d[1]==='kr')).find(Boolean):(p.d||[]).find(d=>d[1]==='prt'||d[1]==='prY');
        if(!rare&&(stat||ko)){const kt=(A=>{const k=A.find(a=>/K$/.test(a.key));return k?k.tm:null;})(S.act);const rec=kt==null?null:hold.filter(b=>b.a.tm!==kt)[0];
          if(rec&&stat){R.returns++;const pid=rec.a.pl&&rec.a.pl.id;if(pid!==stat[0]){R.wrongReturner++;if(R.ex.wrongReturner.length<5)R.ex.wrongReturner.push({...c,shown:pid,credited:stat[0]});}}}
        /* the spot where the carrier is downed */
        if(!rare&&!ko&&/^(run|pass)$/.test(p.type)&&!/TOUCHDOWN|fumble|FUMBLE|lateral|penalty|Flag/i.test(p.txt)){const y=yardsOf(p);const last=hold[hold.length-1];
          if(y!=null&&last&&last.down&&S.P0!=null&&S.dir){const e=fvAt(last.a.k,last.t1)[0],want=S.P0+S.dir*y;R.spots++;
            if(Math.abs(e-want)>OVS){R.overshoot++;if(R.ex.overshoot.length<5)R.ex.overshoot.push({...c,downedAt:+e.toFixed(1),spot:want});}}}
        /* returns: the man the game credits with the tackle has to be within 1.5 yards of the returner when he is brought down */
        {const dn=hold.find(b=>b.down&&b.a),m=p.m||{},kt=(S.act.find(a=>/K$/.test(a.key))||{}).tm,ot=S.ot!=null?S.ot:null;
          const ret=dn&&(ko?(kt!=null&&dn.a.tm!==kt):((ot!=null&&dn.a.tm!==ot)||(p.type==='punt'&&kt!=null&&dn.a.tm!==kt)));
          if(ret){const ids=m.ti!=null?[m.ti]:ko?[]:(p.d||[]).filter(e=>e[1]==='tk').map(e=>e[0]);
            for(const id of ids){const t=S.act.find(a=>a.pl&&a.pl.id===id&&a.tm!==dn.a.tm);if(!t)continue;R.retTackles++;
              const x=fvAt(t.k,dn.t0),y=fvAt(dn.a.k,dn.t0),d=Math.hypot(x[0]-y[0],x[1]-y[1]);if(d>R.maxRetTackleDist)R.maxRetTackleDist=+d.toFixed(2);
              if(d>TK){R.retTackleFar++;if(R.ex.retTackleFar.length<5)R.ex.retTackleFar.push({...c,tackler:t.key,carrier:dn.a.key,yds:+d.toFixed(2)});}}}}
        /* muffs and fumbles: the ball comes loose where the play-by-play says, and the man who has it at the end is where the game spots it */
        if(!ko&&(/fumble|FUMBLE|MUFFED/.test(p.txt))&&!/TOUCHDOWN|Flag|penalty|lateral/i.test(p.txt)&&S.P0!=null&&S.dir){
          const m=p.m||{},B=S.ball||[],miss=[];
          const firstLoose=B.findIndex(b=>b.k==='a'&&(b.sp==='boot'||b.sp==='g')&&b.t0>0&&B.indexOf(b)>1);
          if(m.fa!=null&&firstLoose>0){const b=B[firstLoose],want=S.P0+S.dir*(m.fa-p.yl);if(b.A&&Math.abs(b.A[0]-want)>OVS)miss.push(`comes loose at ${b.A[0].toFixed(1)}, play-by-play ${want}`);}
          /* where the play leaves the ball (the game's own spot after the play), against where the man with it ends up */
          const last=B[B.length-1];let end=null;if(last){if(last.k==='h'&&last.a)end=fvAt(last.a.k,last.t1)[0];else if(last.B)end=last.B[0];}
          if(p.post&&end!=null&&S.ot!=null&&!/touchback/.test(p.txt)){const want=S.P0+S.dir*((p.post[0]===S.ot?p.post[1]:100-p.post[1])-p.yl);
            if(Math.abs(end-want)>OVS)miss.push(`ends at ${end.toFixed(1)}, game's spot ${want}`);}
          R.looseSpots++;if(miss.length){R.looseMiss++;if(R.ex.looseMiss.length<5)R.ex.looseMiss.push({...c,txt:p.txt.slice(0,60),miss});}}
      }}
    ctx.log&&(gi<games||gi%8===7)&&ctx.log(rare?`  more games ${gi-games+1}/${rareGames}: returns, loose balls, scores`:`  game ${gi+1}/${games}: ${R.plays} scenes so far`);
  }
  const pm=R.prepMs.sort((a,b)=>a-b),q=f=>+pm[Math.min(pm.length-1,Math.floor(pm.length*f))].toFixed(1);
  R.prep={scenes:pm.length,medianMs:q(.5),p90Ms:q(.9),maxMs:+pm[pm.length-1].toFixed(1),meanMs:+(pm.reduce((a,b)=>a+b,0)/pm.length).toFixed(1)};delete R.prepMs;
  const counts=['speed','jolt','overlapSameTeam','overlapOpponents','tackleFar','overshoot','wrongReturner','close','frozen','retTackleFar','looseMiss','errors'];
  const fails=[];const base=ctx.baseline&&ctx.baseline.details;
  for(const k of counts){
    if(k==='errors'&&R[k]){fails.push('errors: '+R[k]);continue;}if(!base)continue;
    /* same number of games as the baseline: counts may not go up. A shorter run (--quick) is compared per 1,000 plays, with 10% leeway */
    if(base[k]==null)continue;if(base.games===R.games){if(R[k]>base[k])fails.push(`${k}: ${R[k]} (baseline ${base[k]})`);}
    else{const a=R[k]/R.plays*1000,b=base[k]/base.plays*1000;if(a>b*1.1+0.5)fails.push(`${k}: ${a.toFixed(1)} per 1,000 plays (baseline ${b.toFixed(1)})`);}}
  /* the four checks added in round 2 are held to fixed ceilings (what the field reaches now), whatever the baseline holds */
  const CEIL={retTackleFar:0,looseMiss:0,frozen:0,close:4};for(const k in CEIL)if(R[k]>CEIL[k]&&!fails.some(f=>f.startsWith(k+':')))fails.push(`${k}: ${R[k]} (allowed ${CEIL[k]})`);
  if(base&&base.prep&&ctx.maxPrepMedianMs&&R.prep.medianMs>ctx.maxPrepMedianMs)fails.push(`play preparation median ${R.prep.medianMs} ms (limit ${ctx.maxPrepMedianMs})`);
  return {pass:!fails.length,summary:`${R.plays} scenes in ${R.games} games: speed ${R.speed}, jolts ${R.jolt}, overlaps ${R.overlapSameTeam}+${R.overlapOpponents}, far tackles ${R.tackleFar}/${R.tackles}, spot misses ${R.overshoot}/${R.spots}, wrong returners ${R.wrongReturner}/${R.returns}, return tacklers far ${R.retTackleFar}/${R.retTackles}, loose-ball spots off ${R.looseMiss}/${R.looseSpots}, frozen defenders ${R.frozen} in ${R.scores} scores, closer than 0.75 yd ${R.close} (+${rareGames} games of returns, loose balls and scores), prep median ${R.prep.medianMs} ms`,problems:fails,details:R};
}
module.exports={name:'live',title:'Live-game field audit',run,compare:true};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html'),games:+(process.env.GAMES||2),exMax:+(process.env.EXMAX||5),rareGames:process.env.RARE!=null?+process.env.RARE:undefined,log:console.log}).then(r=>{console.log(r.summary);if(process.env.OUT)require("fs").writeFileSync(process.env.OUT,JSON.stringify(r,null,1));else console.log(JSON.stringify(r,null,1).slice(0,5000));});
