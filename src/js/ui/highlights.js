/* ===================== Highlights: a one-minute recap =====================
   Not the game squeezed into a minute: the plays that decided it. Every snap is rated on what happened (a touchdown, a
   turnover, a safety, an explosive gain, a fourth-down conversion or stop, a missed kick) and on what it did to the game
   (the swing in win probability it caused, a lead change, a tying or a game-winning score; garbage time counts for
   little). Touchdowns, turnovers and the defining play are the first in. Each drive offers its single best moment (a
   scoring drive may bring the big play that set it up), and a return for a score goes in on its own. Then the best of
   the rest by rating, but only plays that clear a bar: a quiet game ends early rather than being padded.
   The whole thing, from the opening frame to the final card, aims for 56 seconds and never runs past 70: the plan is timed
   exactly the way the live player runs it (the action at its real length, a short beat before each snap, a quick broadcast
   line between moments, a longer beat after the big ones), and the lowest-rated moments drop out until it fits (only plays
   that must be shown can stretch it past 56 seconds). Plays are
   the game's own, shown exactly as they happened: nothing is staged or changed. */
function hlPlan(g,base,fd){
  const P=g.plays,sides=[T(g.a),T(g.h)],b=base.map(x=>({...x}));
  const scB=i=>{for(let j=i-1;j>=0;j--)if(P[j].sc)return P[j].sc;return [0,0];};
  const fin=(()=>{for(let j=P.length-1;j>=0;j--)if(P[j].sc)return P[j].sc;return [0,0];})(),mF=fin[1]-fin[0],closeG=Math.abs(mF)<=8;
  const wp=[];for(let i=0;i<=P.length;i++)wp.push(liveWP(g,Math.min(i,P.length)));
  const qn=q=>q>=4?'OT':['1st','2nd','3rd','4th'][q],clkS=c=>`${Math.floor(c/60)}:${String(c%60).padStart(2,'0')}`;
  /* the last scoring play that put the eventual winner ahead for good */
  let winI=-1;if(mF!==0){for(let i=P.length-1;i>=0;i--){const p=P[i];if(!p.sc)continue;const m0=scB(i)[1]-scB(i)[0],m1=p.sc[1]-p.sc[0];if(m0!==m1&&Math.sign(m1)===Math.sign(mF)&&Math.sign(m0)!==Math.sign(mF)){winI=i;break;}}}
  const R=[];   /* rating of each play */
  P.forEach((p,i)=>{let w=0,must=false,why='';
    if(p.nul){R.push({w:p.nsc?3:0,must:false,why:'flag'});return;}
    if(p.type==='note'){if(p.ret){w=12;must=true;why='return';}R.push({w,must,why});return;}
    const t=p.type,gn=playGain(p)??0,sc0=scB(i),m0=sc0[1]-sc0[0],sc1=p.sc||sc0,m1=sc1[1]-sc1[0],q=(p.q||0)+1,clk=p.clk??900,late=q>=5||(q===4&&clk<=300),close0=Math.abs(m0)<=8,post=p.post||[p.pos,p.yl,p.down,p.togo];
    const to=t==='int'||t==='fum'||(post[0]!==p.pos&&!['punt','fg','miss','td','safety','kneel'].includes(t));
    if(t==='td'){w+=10;must=true;why='td';}
    else if(t==='fg'){w+=3;why='fg';}
    else if(t==='safety'){w+=8;must=true;why='safety';}
    else if(t==='miss'){w+=late&&close0?6:1.2;}
    if(t==='int'||t==='fum'){w+=8;must=true;why='to';}
    if((t==='pass'||t==='run')&&!to){if(gn>=40)w+=6;else if(gn>=25)w+=4;else if(gn>=15)w+=2.2;}
    if(p.down===4&&post[0]===p.pos&&(post[2]===1||t==='td')&&!['punt','fg','miss','kneel'].includes(t))w+=4;
    if(p.down===4&&to&&['pass','run','inc','sack'].includes(t)){w+=5;must=must||late;}
    if(t==='sack'&&p.down>=3)w+=1.5;
    w+=30*Math.abs((wp[i+1]??wp[i])-wp[i]);   /* what the play did to the game */
    if(m0!==m1){if(Math.sign(m1)!==Math.sign(m0)&&m1!==0)w+=late?10:6;else if(m1===0)w+=late?8:5;}
    if(i===winI){w+=8;must=true;why=why||'win';}
    if(Math.abs(m0)>=21&&q>=3)w*=t==='td'?.7:.45;   /* garbage time */
    if(t==='kneel'||t==='spike'||p.type==='note')w=0;
    R.push({w,must,why});});
  /* ---- a condensed highlight reel: only the plays that matter, at most one per drive ----
     Drives are read from the game's own log. Each drive is asked for its single best moment, and it is shown only if it
     is one worth showing: a score, a turnover, a safety, a big explosive play, a fourth-down conversion or stop, a game-
     turning swing, a late-game moment. The one exception is a scoring drive that got its start from a genuinely big play
     (a 25+ yard gain): that one setup play may be shown with the score. Everything else is skipped without being shown. */
  const PRE=500,CARD=1000,FINAL=1800,INTRO=g.neutral?3900:900,HOLD_BIG=1100,HOLD_STD=800,CAP=56000,HARD=70000;
  b.forEach((x,i)=>{x.ko=0;x.pat=0;x.show=0;x.card='';x.jump=null;x.sum=null;});
  const pat2=i=>{const pa=patOf(g,i);return pa&&pa.two&&closeG&&((P[i].q||0)+1)>=4;};
  /* drives */
  const drives=[];{let cur=null;P.forEach((p,i)=>{if(p.type==='note'||onsideOf(p))return;if(!cur||cur.pos!==p.pos||cur.end){cur={pos:p.pos,ps:[]};drives.push(cur);}cur.ps.push(i);const post=p.post||[p.pos];
      if((p.sc&&p.sc.some((v,k)=>v!==scB(i)[k]))||post[0]!==p.pos||['punt','fg','miss','int','fum','safety','td'].includes(p.type))cur.end=1;});}
  const isScore=i=>{const t=P[i].type;return t==='td'||t==='fg'||t==='safety';};
  const QUAL=5;   /* a drive's best play must reach this to be shown */
  const items=[];   /* {main, setup, w, must} */
  drives.forEach(d=>{
    const cand=d.ps.filter(i=>!['kneel','spike'].includes(P[i].type));if(!cand.length)return;
    let main=cand[0],bw=-1;cand.forEach(i=>{let w=R[i].w;if(P[i].type==='fg')w=Math.max(w,5.5);if(R[i].must)w+=100;if(w>bw){bw=w;main=i;}});
    const q=R[main].must||bw>=QUAL;if(!q)return;
    let setup=-1;
    /* a scoring drive that was made by one big play */
    if(isScore(main)&&P[main].type!=='safety'){let sw=-1;d.ps.forEach(i=>{if(i===main||i>main)return;const t=P[i].type;if(!(t==='pass'||t==='run'))return;const gn=P[i].nul?0:playGain(P[i])??0;if(gn>=30||(gn>=25&&R[i].w>=4)){const w=gn+R[i].w;if(w>sw){sw=w;setup=i;}}});}
    /* a return for a score after a turnover goes with the turnover */
    const nx=main+1,ret=P[nx]&&P[nx].type==='note'&&P[nx].ret?nx:-1;
    items.push({main,setup,ret,w:bw,must:R[main].must,d});});
  /* a return for a score whose drive had nothing else worth showing (a blocked punt, a kick return) still goes in on its own */
  P.forEach((p,i)=>{if(p.type==='note'&&p.ret&&!items.some(it=>it.ret===i))items.push({main:i,setup:-1,ret:-1,w:R[i].w+100,must:true,d:null});});
  /* cost of a set of shown plays, laid out the way the player runs it */
  const costOne=i=>{if(P[i].type==='note')return 2200;const x=base[i],fp=flyPath(P[i]);return PRE+(x.fly||0)+(fp&&fp.kick?(x.kick||420):0)+(R[i].must||R[i].w>=8?HOLD_BIG:HOLD_STD)+(pat2(i)?(base[i].pat||fd(i,2))+900:0);};
  const idxOf=its=>{const s=new Set();its.forEach(it=>{s.add(it.main);if(it.setup>=0)s.add(it.setup);if(it.ret>=0)s.add(it.ret);});return s;};
  const total=its=>{const L2=[...idxOf(its)].sort((x,y)=>x-y);let ms=INTRO,prev=-1;for(const i of L2){if(i!==prev+1)ms+=CARD;ms+=costOne(i);prev=i;}if(prev<P.length-1)ms+=FINAL;return ms;};
  let keep=items.slice();
  /* over a minute: the setup plays go first, then the lowest-rated moments (scores and turnovers last) */
  if(total(keep)>CAP){keep.filter(it=>it.setup>=0).sort((x,y)=>R[x.setup].w-R[y.setup].w).forEach(it=>{if(total(keep)>CAP)it.setup=-1;});}
  while(total(keep)>CAP&&keep.some(it=>!it.must)){const lo=keep.filter(it=>!it.must).sort((x,y)=>x.w-y.w)[0];keep=keep.filter(it=>it!==lo);}
  while(total(keep)>HARD&&keep.length>1){const lo=keep.slice().sort((x,y)=>(x.w-100*(x.must?1:0))-(y.w-100*(y.must?1:0)))[0];keep=keep.filter(it=>it!==lo);}
  const isS=idxOf(keep);
  [...isS].forEach(i=>{if(declTD(g,i+1))isS.add(i+1);});
  /* the broadcast line between highlights */
  const line=(j)=>{const pj=P[j],sc=scB(j),off=sides[pj.pos],parts=[];parts.push(`${qn(pj.q||0)} ${clkS(pj.clk??0)}`);parts.push(`${sides[0].abbr} ${sc[0]}, ${sides[1].abbr} ${sc[1]}`);
    if(pj.type!=='note'&&off){const goal=pj.togo>=100-pj.yl;parts.push(pj.type==='punt'||pj.type==='fg'||pj.type==='miss'?`${off.abbr} ${pj.type==='punt'?'punting':'kicking'}`:`${off.abbr} ball, ${ORD[pj.down]} & ${goal?'Goal':pj.togo}`);}
    return parts.join(' · ');};
  for(let i=0;i<P.length;){
    if(isS.has(i)&&P[i].type==='note'){const x=b[i],dt=declTD(g,i);x.card=base[i].card||(dt?'Flag — declined':'Return touchdown');x.pre=dt?1500:1300;x.fly=0;x.hold=dt?HOLD_BIG:900;x.hl=dt?'flag':'return';i++;continue;}
    if(isS.has(i)){const x=b[i],fp=flyPath(P[i]);x.pre=PRE;x.fly=base[i].fly||0;x.kick=fp&&fp.kick?(base[i].kick||420):0;x.hold=declTD(g,i+1)?560:(R[i].must||R[i].w>=8?HOLD_BIG:HOLD_STD);x.pat=pat2(i)?(base[i].pat||fd(i,2)):0;x.hl=R[i].why||1;i++;continue;}
    let j=i;while(j<P.length&&!isS.has(j))j++;
    b[i].jump=j;b[i].hold=j<P.length?CARD:FINAL;b[i].sum=j<P.length?line(j):`Final · ${sides[0].abbr} ${fin[0]}, ${sides[1].abbr} ${fin[1]}`;i=j;}
  return b;}
function tickLive(){
  const L=UI.live,g=liveGame();if(FV.cv&&FV.cv.style.opacity==='0'&&!(L&&L.ph==='jmp'))FV.cv.style.opacity='1';if(!L||!g||!L.playing)return;
  const P=g.plays,n=L.idx;if(n>=P.length){L.playing=false;L.ph=null;renderLive(true);return;}
  const pl=livePlan(g,L),s=pl[n],p=P[n];
  /* the Gridiron Bowl stops for its halftime show: after the second quarter, before the second-half kickoff, once */
  if(halfPend(g,L)){
    if(L.ph!=='half'){L.ph='half';const ms=pl[n-1].show||6000;renderLive(false);fvShowStart(g,ms);schedLive(ms);return;}
    L.halfDone=n;L.ph=null;FV.show=null;renderLive(false);schedLive(450);return;}
  /* a touchdown is followed by its try: the board holds at six until the kick (or the two-point play) is in */
  {const pa=patPend(g,L);
    if(pa&&!L.ph){L.ph='pat';const ms0=pl[pa.i].pat||1500,ms=fvRun(g,pa.i,2,ms0);schedLive(ms+(pa.two?120:380)/(L.speed===2?3:1));return;}
    if(L.ph==='pat'){const ti=tdIdxBefore(g,n),pa0=patOf(g,ti);L.patDone=ti;L.ph=null;renderLive(true);patTag(pa0);schedLive(L.speed===1?950:L.speed===2?330:600);return;}}
  if(s.jump!=null&&!L.ph&&L.speed===3&&FV.cv&&!L.fadeDone){L.ph='jmp';FV.cv.style.transition='opacity .35s ease';FV.cv.style.opacity='0';fvWxWipe(330);schedLive(380);return;}
  if(s.jump!=null&&(!L.ph||L.ph==='jmp')){L.ph=null;L.fadeDone=0;if(FV.cv){FV.cv.style.transition='opacity .5s ease';setTimeout(()=>{if(FV.cv)FV.cv.style.opacity='1';},120);}fvWxWipe(0);L.idx=s.jump;L.shown=L.idx-1;L.sum={at:L.idx,txt:s.sum};if(L.idx>=P.length)L.playing=false;renderLive(true);if(L.playing)schedLive(s.hold);return;}
  if(!L.ph&&s.ko>0&&L.koDone!==n&&!liveCalm()){L.ph='ko';const kms=fvRun(g,n,1,s.ko);schedLive(kms+80);return;}
  if(s.ko>0&&L.koDone!==n){const was=L.ph==='ko';L.koDone=n;
    if(was&&s.koPen!=null&&!liveCalm()){L.ph='kopen';renderLive(false);liveCard('',P[s.koPen]);schedLive(2100*(L.speed===3?.7:L.speed===2?.85:1));return;}
    L.ph=null;renderLive(false);if(was&&!(s.pre>0)){L.ph='pre';schedLive(L.speed===1?700:L.speed===2?240:420);return;}}
  if(L.ph==='kopen'){const kp=s.koPen!=null?P[s.koPen]:null;
    if(kp&&kp.pen&&!kp.decl&&!liveCalm()){const D=L.speed===2?700:L.speed===3?1000:1350;
      if(fvSpotStart(g,s.koPen,D)){L.ph='kospot';const c=document.querySelector('#lvMo .lv-card');if(c)c.classList.add('out');schedLive(D+(L.speed===2?120:260));return;}}
    {const mo=$('lvMo');if(mo&&mo.querySelector('.lv-card'))mo.innerHTML='';}
    L.ph=null;renderLive(false);if(s.pre>0){schedLive(L.speed===2?120:260);return;}L.ph='pre';schedLive(L.speed===1?700:L.speed===2?240:420);return;}
  if(L.ph==='kospot'){
    {const mo=$('lvMo');if(mo&&mo.querySelector('.lv-card'))mo.innerHTML='';}
    L.ph=null;renderLive(false);if(s.pre>0){schedLive(L.speed===2?120:260);return;}L.ph='pre';schedLive(L.speed===1?700:L.speed===2?240:420);return;}
  if(!L.ph&&s.pre>0){L.ph='pre';if(s.card||(p.type==='note'&&(p.pen||p.decl)&&p.pos!=null&&!p.kor&&!p.inj))liveCard(s.card,p);FV.idle=performance.now()+s.pre;fvKick();schedLive(s.pre);return;}
  if(L.ph!=='fly'&&s.fly>0&&!liveCalm()){L.ph='fly';const ms=liveFly(g,n,s);schedLive(ms);return;}
  if(L.ph==='pre'&&p.type==='note'&&((p.pen&&!p.decl&&(p.acc||p.retF||p.kF!=null)&&penInPlay(g,n))||penPre(g,n))&&!liveCalm()){const D=L.speed===2?700:L.speed===3?1000:1350;
    if(fvSpotStart(g,n,D)){L.ph='spot';const c=document.querySelector('#lvMo .lv-card');if(c)c.classList.add('out');schedLive(D+(L.speed===2?120:260));return;}}
  {const mo=$('lvMo');if(mo&&mo.querySelector('.lv-card'))mo.innerHTML='';}
  L.ph=null;L.sum=null;L.idx++;if(L.idx>=P.length)L.playing=false;
  FV.nb=s.hold+((pl[L.idx]&&pl[L.idx].pre)||0);
  renderLive(true);liveAfter(g,n);
  if(L.playing)schedLive(s.hold);
}
const fldX=v=>8.33+v*.8333;   /* field yards to % across the field graphic, end zones included */
/* a foul before the snap (false start, offside...): yards from the spot the teams lined up on to the enforced spot the next
   snap is played from (0 if there is nothing to move) */
function penPre(g,n){const P=g.plays,p=P[n];if(!p||p.type!=='note'||!p.pen||p.decl||p.pos==null||p.kor||p.inj||isKickFoul(p)||penInPlay(g,n))return 0;
  let k=n-1;while(k>=0&&!P[k].post)k--;if(k<0)return 0;const q=P[k].post;if(q[0]!==p.pos)return 0;return physAbs(q[0],q[1])-physAbs(p.pos,p.yl);}
/* the next snap's line-up moved dx yards down the field (a copy: the cached script is untouched) */
function fvShift(S,dx){const o=Object.assign(Object.create(Object.getPrototypeOf(S)),S),M=new Map();
  o.act=S.act.map(a=>{const c={...a,k:a.k.map(q=>({...q,x:q.x+dx}))};M.set(a,c);return c;});
  const sh=v=>Array.isArray(v)?[v[0]+dx,v[1]]:v;
  o.ball=(S.ball||[]).map(b=>({...b,A:sh(b.A),B:sh(b.B),...(b.a?{a:M.get(b.a)||b.a}:{}),...(b.from?{from:M.get(b.from)||b.from}:{}),...(b.to?{to:M.get(b.to)||b.to}:{})}));
  o.P0=S.P0+dx;o.fx=[];o.flag=null;return o;}
/* a flag that was thrown during a snap: the play is acted out first, then the penalty card, then the ball is re-spotted */
function penInPlay(g,i){const P=g.plays,p=P[i],v=P[i-1];return !!(p&&v&&p.type==='note'&&(p.pen||p.decl)&&p.pos!=null&&!p.kor&&!p.inj&&!isKickFoul(p)&&(v.nul||(v.m&&v.m.fl)||(v.type==='punt'&&(p.retF||p.kF!=null))));}
/* the penalty card: who fouled, what it was, how far, and the call: accepted (or enforced before the snap) or declined */
function penCard(g,p){
  const m=(p.txt||'').match(/^Flag: (.+?) on (\S+) (\S+) (.+?) — (?:accepted: )?(.*)$/);if(!m)return '';
  const what=m[1].replace(/\s*\(.*?\)\s*/g,' ').trim(),who=m[4].replace(/ on the return$/i,'').trim(),side=p.pt===1?1:0,t=T(side?g.h:g.a),pl=p.pid!=null?G.players.find(x=>x.id===p.pid):null,dec=!!p.decl;
  const yd=dec?'':(m[5].match(/^(\d+) yards?/)||[])[1],res=dec?(m[5].replace(/^declined,\s*/i,'').trim()||'The play stands'):m[5].replace(/^\d+ yards?(?: from the spot of the foul)?,\s*/,'');
  const flag=`<i class="mo-pf"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.4 1.6v13" stroke="#2A2A2A" stroke-width="1.5" stroke-linecap="round"/><path d="M4 2.2h9.2l-2.3 3.1 2.3 3.1H4z" fill="#FFD83A" stroke="#2A2A2A" stroke-width=".8" stroke-linejoin="round"/></svg></i>`;
  return `<div class="lv-card lv-pen" style="--tc:${t.color};--tc2:${t.c2||'#FFFFFF'}"><span class="mo-f">${pl?faceSVG(pl):logoSVG(t)}${flag}</span><div class="mo-t"><b>${what}</b><span>${who} · ${m[3]}${yd?` · ${yd} yard${yd==='1'?'':'s'}`:''}</span><span class="mo-r">${res.charAt(0).toUpperCase()+res.slice(1)}</span></div><em class="mo-v ${dec?'dec':'acc'}">${dec?'Declined':'Accepted'}</em></div>`;}
function liveCard(txt,p){const mo=$('lvMo');if(!mo)return;
  if(p&&p.type==='note'&&(p.pen||p.decl)&&!p.inj){const g0=liveGame(),h=g0?penCard(g0,p):'';if(h){mo.innerHTML=h;return;}}
  if(p&&p.type==='note'){const g0=liveGame();
    if(p.inj){const pl=G.players.find(x=>x.id===p.ip),t=pl&&g0&&(pl.tid===g0.h||pl.tid===g0.a)?T(pl.tid):null,what=(p.txt.match(/with an? (.*)$/)||[])[1]||'';
      mo.innerHTML=`<div class="lv-card" style="--tc:${t?t.color:'#3A1418'};--tc2:${t&&t.c2||'#FF8A8A'}">${pl?`<span class="mo-f">${faceSVG(pl)}</span>`:''}<div class="mo-t"><b>${txt}</b><span>${pl?`${pname(pl)} · ${pl.pos}${what?' · '+what:''}`:p.txt.replace(/^Injury: /,'')}</span></div></div>`;return;}
    if(p.ret&&g0){const t=T(p.pos?g0.h:g0.a);mo.innerHTML=`<div class="lv-card" style="--tc:${t.color};--tc2:${t.c2||'#FFFFFF'}"><span class="mo-l">${logoSVG(t)}</span><div class="mo-t"><b>${txt}</b><span>${t.city} ${t.name}</span></div></div>`;return;}
    mo.innerHTML=`<div class="lv-card" style="--tc:#1B2330;--tc2:#E2B44F"><span class="mo-l">${gflLogo()}</span><div class="mo-t"><b>${txt}</b><span>${p.q===1?'First half':'Fourth quarter'}</span></div></div>`;return;}
  const g=liveGame(),os=onsideOf(p),side=os?os.kicker:p.pos,t=g?T(side?g.h:g.a):null;
  mo.innerHTML=`<div class="lv-card" style="--tc:${t?t.color:'#E2B44F'};--tc2:${t&&t.c2||'#FFFFFF'}">${t?`<span class="mo-l">${logoSVG(t)}</span>`:''}<div class="mo-t"><b>${txt}</b><span>${os?'':`${ORD[4]} & ${p.togo>=100-p.yl?'Goal':p.togo} · `}${t?t.city:''}</span></div></div>`;}
/* beat two: the play is acted out on the field while the yardage counts up beside the ball carrier */
function liveFly(g,n,s){
  const mo=$('lvMo');if(mo&&mo.querySelector('.lv-card'))mo.querySelector('.lv-card').classList.add('out');
  const fp=flyPath(g.plays[n]);
  const fms=fvRun(g,n,0,s.fly);
  return fp&&fp.kick?fms+s.kick:fms;}
