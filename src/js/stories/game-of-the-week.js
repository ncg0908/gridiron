/* ===================== Gridiron's Game of the Week =====================
   Every regular-season week (1-15) the Wire picks one game: the best, closest, most consequential matchup on the board.
   It is chosen when the week before is written up (week 1 at kickoff), stored in G.gotw.g[week] = game id, and gets the
   headline: a preview built from structured data (x.fx) and a layout (x.lay), the same way the playoff features are,
   so it reads as visuals first: the matchup, the reasons, the stakes, the tape, the duel, the form, the line and the pick. */
/* the team's own color, unless it is close to black (then its second color) */
const gwCol=t=>lumOf(t.color)<.025?(t.c2||'#8A97A6'):t.color;
const gwHex=h=>{const n=parseInt(String(h).slice(1),16);return [n>>16&255,n>>8&255,n&255];};
const gwDist=(a,b)=>{const x=gwHex(a),y=gwHex(b);return Math.sqrt((x[0]-y[0])**2+(x[1]-y[1])**2+(x[2]-y[2])**2);};
/* the two sides of a cover: each team's color, unless they clash, in which case home wears its other color */
function gwPair(A,H){let ca=gwCol(A),ch=gwCol(H);if(gwDist(ca,ch)<90){const alt=[H.color,H.c2].filter(Boolean).find(c=>gwDist(ca,c)>=90);if(alt)ch=alt;else{const aa=[A.color,A.c2].filter(Boolean).find(c=>gwDist(c,ch)>=90);if(aa)ca=aa;}}return [ca,ch];}
function gotwStore(){if(!G.gotw||G.gotw.y!==G.year)G.gotw={y:G.year,g:{},t:{},s1:null};return G.gotw;}
/* ---- the head-to-head archive ----
   Every finished season's games, kept compactly in G.gl as [year, week (1-15) or 100+playoff round, home, away, home score, away score].
   Playoff games are kept for good; regular-season games for the last GL_KEEP seasons. Game of the Week reads it for rematches,
   series and history. A save from before the archive starts it from the season it still holds. */
const GL_KEEP=6;
function glArchive(y){
  if(!G.gl)G.gl=[];if(G.glY!=null&&G.glY>=y)return;
  (G.sched||[]).forEach((wk,i)=>wk.forEach(g=>{if(g.played&&!g.asg)G.gl.push([y,i+1,g.h,g.a,g.hs,g.as]);}));
  if(G.po)(G.po.rounds||[]).forEach((rd,i)=>rd.forEach(g=>{if(g.played)G.gl.push([y,100+i,g.h,g.a,g.hs,g.as]);}));
  G.gl=G.gl.filter(e=>e[1]>=100||e[0]>y-GL_KEEP);G.glY=y;}
/* every archived meeting of two teams, oldest first, from a's side: {y, wk, po (round or -1), w (a won), pf, pa, h (a was home)} */
function glMeets(a,b){return (G.gl||[]).filter(e=>(e[2]===a&&e[3]===b)||(e[2]===b&&e[3]===a)).map(e=>{const ah=e[2]===a,pf=ah?e[4]:e[5],pa=ah?e[5]:e[4];
  return {y:e[0],wk:e[1]<100?e[1]:null,po:e[1]>=100?e[1]-100:-1,w:pf>pa,pf,pa,h:ah};});}
const poRoundName=(rd,conf)=>rd===3?CUP:rd===2?`${CONF_S[conf]} Championship`:rd===1?'divisional round':'wild card round';
const poRoundShort=(rd,conf)=>rd===3?CUP:rd===2?`${CONF_S[conf]} title game`:rd===1?'divisional round':'wild card round';
const isGotw=g=>!!g&&Object.values((G.gotw&&G.gotw.y===G.year&&G.gotw.g)||{}).includes(g.id);
/* longest current run of wins (+) or losses (-) */
function gwStreak(tid){const R=wxRes(tid);if(!R.length)return 0;const w=R[R.length-1].w;let n=0;for(let i=R.length-1;i>=0&&R[i].w===w;i--)n++;return w?n:-n;}
const gwLast=t=>(t.hist||[]).filter(h=>h.y===G.year-1).slice(-1)[0]||null;
const gwPct=t=>t.w+t.l?t.w/(t.w+t.l):0;
const gwDivRank=t=>G.teams.filter(x=>x.conf===t.conf&&x.div===t.div).sort((a,b)=>gwPct(b)-gwPct(a)||(b.pf-b.pa)-(a.pf-a.pa)).indexOf(t)+1;
const gwGB=(t,lead)=>((lead.w-t.w)+(t.l-lead.l))/2;
/* how much a game matters, and why. Higher is better. */
function gotwRate(g,wk,C){
  const H=T(g.h),A=T(g.a),gp=wk-1,hooks=[],add=(k,w,o)=>hooks.push({k,w,...o}),has0=k=>hooks.some(x=>x.k===k);
  const wp=fxWP(C.Rt,g.h,g.a,!!g.neutral),q=(C.Rt[g.h]+C.Rt[g.a])/2-C.mean,qMin=Math.min(C.Rt[g.h],C.Rt[g.a])-C.mean,lop=Math.abs(wp-.5);
  let v=q*1.4+qMin*1.6+(1-lop*2)*12-Math.max(0,lop-.22)*40;   /* a mismatch is not a big game, however good the favorite is */
  const rH=C.rank[g.h],rA=C.rank[g.a];
  if(gp>=2){const lo=Math.min(gwPct(H),gwPct(A)),k=Math.min(1,gp/4);v+=(lo*26+(gwPct(H)+gwPct(A))*4)*k;if(lo>.5)v+=5;if(gp>=4&&lo<.56)v-=(.56-lo)*70*k;}
  /* unbeaten: the fewer teams left without a loss, the bigger it is (2-0 against 2-0 in Week 3 is common; the last two unbeatens in Week 9 is not) */
  const nU=C.unb;
  if(gp>=2&&!H.l&&!A.l){const w=nU<=2?104:nU<=4?96:gp>=5?88:66;v+=nU<=4||gp>=5?14:6;add('unb2',w,{n:nU});}
  else if(gp>=3&&(!H.l||!A.l)&&gwPct(!H.l?A:H)>=.6){v+=5;add('unb1',nU<=2?78:62,{t:!H.l?H.id:A.id,n:nU});}
  /* the two best records (not just the two highest-rated teams) */
  if(gp>=4&&!has0('unb2')&&C.best2&&C.best2.includes(g.h)&&C.best2.includes(g.a)){v+=7;add('bestrec',90,{});}
  /* the race for the conference's No. 1 seed (the bye) */
  if(gp>=7&&H.conf===A.conf&&C.seedTop[H.conf]&&C.seedTop[H.conf].includes(g.h)&&C.seedTop[H.conf].includes(g.a)){v+=6+gp*.3;add('seed1',84+gp*.6,{c:H.conf});}
  if(Math.min(rH,rA)===1&&Math.max(rH,rA)===2){v+=9;add('top2',92,{});}
  else if(rH<=5&&rA<=5){v+=6;add('top5',70,{});}
  const sameDiv=H.conf===A.conf&&H.div===A.div;
  if(sameDiv){v+=3;const dH=gwDivRank(H),dA=gwDivRank(A),gap=Math.abs((H.w-H.l)-(A.w-A.l))/2;
    if(gp>=3&&dH<=2&&dA<=2&&gap<=1){v+=6+wk*.4;add('divlead',80+wk,{});}else add('div',30,{});}
  if(gp>=5&&C.od){const u=[g.h,g.a].map(id=>{const o=C.od[id];return o&&!o.lock?o.p*(1-o.p):0;});const un=u[0]+u[1];
    if(Math.min(u[0],u[1])>.12){v+=un*6*(wk/8);add('bubble',55+wk*2.5,{});}}
  const lb=C.bowl;if(lb&&[lb.champ,lb.ru].includes(g.h)&&[lb.champ,lb.ru].includes(g.a)&&!C.seenRematch){v+=wk===1?12:7;add('rematch',97,{no:C.bowlNo,sc:lb.sc,champ:lb.champ,ru:lb.ru});}
  else if(lb&&(g.h===lb.champ||g.a===lb.champ)){v+=wk===1?6:1;add('champ',wk===1?75:28,{t:lb.champ});}
  /* history from the archive: last season's playoff meeting (a conference title game is nearly as big as a Bowl rematch), last season's
     regular-season meetings, one side's run of wins in the series, and a long playoff history */
  const M=glMeets(g.h,g.a),seen=Object.values(C.S.t).some(tt=>tt.includes(g.h)&&tt.includes(g.a));
  {const po=M.filter(m=>m.po>=0&&m.po<3&&m.y===G.year-1).slice(-1)[0];
    if(po&&!seen){v+=[4,6,10][po.po]*(wk<=3?1.4:1);add('porematch',[70,82,95][po.po],{rd:po.po,c:H.conf,win:po.w?g.h:g.a,los:po.w?g.a:g.h,sc:`${Math.max(po.pf,po.pa)}–${Math.min(po.pf,po.pa)}`});}}
  {const ly=M.filter(m=>m.y===G.year-1&&m.po<0);if(ly.length&&!has0('porematch')&&!has0('rematch')&&!wxMeets(g.h,g.a).length){const hw=ly.filter(m=>m.w).length;v+=ly.length>=2&&(hw===0||hw===ly.length)?2:1;add('lastyr',40+(ly.length>=2&&(hw===0||hw===ly.length)?8:0),{n:ly.length,hw,m:ly});}}
  {const all=M.concat(wxMeets(g.h,g.a).map(x=>({y:G.year,po:-1,w:x.w,pf:x.pf,pa:x.pa}))),last=all.length?all[all.length-1].w:null;let n=0;for(let i=all.length-1;i>=0&&all[i].w===last;i--)n++;
    if(n>=4)add('series',44+Math.min(10,n*1.5),{t:last?g.h:g.a,o:last?g.a:g.h,n});
    const nPo=M.filter(m=>m.po>=0).length;if(nPo>=2&&!has0('porematch')&&!has0('rematch')){v+=2;add('pohist',56+nPo*3,{n:nPo,yrs:G.year-Math.min(...M.filter(m=>m.po>=0).map(m=>m.y))});}}
  /* a star facing the team he played for last season */
  {const ru=C.reun[g.h+'|'+g.a]||C.reun[g.a+'|'+g.h];if(ru){v+=2;add('reunion',58+Math.max(0,ru.ovr-82),{pid:ru.id,t:ru.tid,o:ru.from});}}
  const qh=C.stars[g.h].qb,qa=C.stars[g.a].qb;if(qh&&qa&&qh.ovr>=86&&qa.ovr>=86){v+=4+(qh.ovr+qa.ovr-172)*.3;add('qbduel',58+(qh.ovr+qa.ovr-172),{});}
  [H,A].forEach(t=>{const s=gwStreak(t.id),o=t===H?A:H;if(s>=4&&gwPct(o)>=.55&&!(!t.l&&has0('unb1')))add('streak',50+s*3,{t:t.id,n:s,best:s>=C.maxStreak});});
  if(gp>=3){const ro=C.rk.o,rd=C.rk.d;if(ro(g.a)<=3&&rd(g.h)<=3)add('offdef',57,{o:g.a,d:g.h});else if(ro(g.h)<=3&&rd(g.a)<=3)add('offdef',57,{o:g.h,d:g.a});}
  if(Math.abs(wp-.5)<.06&&q>-1)add('coin',44,{});
  const met=wxMeets(g.h,g.a);if(met.length){v+=2;add('again',52,{m:met[met.length-1]});}
  [H,A].forEach(t=>{const ls=gwLast(t);if(ls&&ls.w<=6&&gp>=3&&gwPct(t)>=.66){v+=3;add('turn',60,{t:t.id,lw:ls.w,ll:ls.l});}});
  if(gp>=6)[H,A].forEach(t=>{const p0=gwPct(t);if(p0<.45)v-=(.45-p0)*40;});
  if(g.h===G.user||g.a===G.user)v+=1;
  /* the same teams every week gets old: anyone in a recent Game of the Week counts for less */
  [g.h,g.a].forEach(id=>{for(let k=1;k<=3;k++){const tt=C.S.t[wk-k];if(tt&&tt.includes(id))v-=k===1?7:k===2?5:3;}});
  if(Object.values(C.S.t).some(tt=>tt.includes(g.h)&&tt.includes(g.a)))v-=10;
  if(!hooks.length||q>1.5)add('class',q>1.5?40:20,{});
  hooks.forEach(x=>{const t=x.t!=null?x.t:null,U=(C.S.u||[]).filter(u=>u[0]===x.k);if(U.some(u=>t==null||u[1]===t||u[1]==null))x.w-=45;x.w-=U.length*14;});
  hooks.sort((a,b)=>b.w-a.w);
  return {g,v:v+C.r()*2.5,hooks,wp};
}
function gotwPickWeek(wk){
  const S=gotwStore(),games=(G.sched[wk-1]||[]).filter(g=>!g.played);if(!games.length)return null;
  const Rt=fxRate(),ids=G.teams.map(t=>t.id),mean=ids.reduce((a,id)=>a+Rt[id],0)/ids.length,pr=powerRank(),rank={};pr.forEach((t,i)=>rank[t.id]=i+1);
  let od=null;if(wk>=6)try{od=playoffOdds();}catch(e){od=null;}
  const lb=(G.history||[]).find(x=>x.year===G.year-1),stars={};G.teams.forEach(t=>stars[t.id]=fxStars(t.id));
  const C={maxStreak:Math.max(0,...G.teams.map(t=>gwStreak(t.id))),Rt,mean,rank,od,rk:fxRanks(),bowl:lb,bowlNo:(G.history||[]).filter(x=>x.year<G.year).length,stars,S,r:seeded(G.year*733+wk*97+11),
    seenRematch:lb&&Object.values(S.t).some(tt=>tt.includes(lb.champ)&&tt.includes(lb.ru))};
  C.unb=G.teams.filter(t=>t.w>0&&!t.l).length;
  {const byRec=G.teams.slice().sort((a,b)=>gwPct(b)-gwPct(a)||(b.pf-b.pa)-(a.pf-a.pa));const p2=gwPct(byRec[1]);C.best2=gwPct(byRec[2])<p2?[byRec[0].id,byRec[1].id]:null;}
  C.seedTop={};[0,1].forEach(c=>{try{const o=seedOrder(c);if(o.length>=3&&gwPct(o[2])<gwPct(o[1]))C.seedTop[c]=[o[0].id,o[1].id];}catch(e){softErr('seedOrder',e);}});
  C.reun={};{const st=new Set();G.teams.forEach(t=>starterIds(t.id).forEach(id=>st.add(id)));
    G.players.forEach(p=>{if(p.tid==null||p.ovr<80||!st.has(p.id))return;const h=(p.hist||[]).filter(x=>x.y===G.year-1).slice(-1)[0];if(!h)return;const ab=(h.tm||h.t||'').split('/').pop(),from=G.teams.find(t=>t.abbr===ab);
      if(from&&from.id!==p.tid){const k=p.tid+'|'+from.id,o=C.reun[k];if(!o||o.ovr<p.ovr)C.reun[k]={id:p.id,ovr:p.ovr,tid:p.tid,from:from.id};}});}
  const all=games.map(g=>gotwRate(g,wk,C)).sort((a,b)=>b.v-a.v);
  const best=all[0];S.g[wk]=best.g.id;S.t[wk]=[best.g.a,best.g.h];(S.u=S.u||[]).push([best.hooks[0].k,best.hooks[0].t!=null?best.hooks[0].t:null]);
  return {...best,C,runner:all[1]||null};
}
/* playoff odds for both teams with this game's result fixed, using the same model as playoffOdds */
function gotwOdds(g,wk){
  /* Monte Carlo playoff odds with and without this game: 2 x 520 simulated rest-of-seasons. Typed arrays and precomputed
     conference/division tables keep it fast; the random draws happen in exactly the same order as before. */
  const NT=G.teams.length,ids=G.teams.map(t=>t.id),bR=new Float64Array(NT),bW=new Float64Array(NT),bP=new Float64Array(NT);
  {const Rt0=fxRate();G.teams.forEach(t=>{bR[t.id]=Rt0[t.id];bW[t.id]=t.w;bP[t.id]=t.pf-t.pa;});}
  const games=G.sched.slice(wk-1).flat().filter(x=>!x.played&&x.id!==g.id).map(x=>[x.h,x.a,!!x.neutral]);
  const N=520,rs=seeded(G.year*271+wk*41+g.id),gn=()=>{let u=0;for(let i=0;i<6;i++)u+=rs();return (u-3)*1.414;},unc=3.2*Math.sqrt((games.length+1)/Math.max(1,G.teams.length*7.5));
  const out={};[g.h,g.a].forEach(id=>out[id]={win:0,loss:0});
  const confs=[T(g.h).conf,T(g.a).conf].filter((c,i,a)=>a.indexOf(c)===i),cIds={},div=new Int8Array(NT),conf=new Int8Array(NT);
  G.teams.forEach(t=>{div[t.id]=t.div;conf[t.id]=t.conf;});confs.forEach(c=>cIds[c]=G.teams.filter(t=>t.conf===c).map(t=>t.id));
  const w=new Float64Array(NT),pd=new Float64Array(NT),rr=new Float64Array(NT),cmp=(x,y)=>w[y]-w[x]||pd[y]-pd[x]||rs()-.5;
  for(const winner of [g.h,g.a])for(let n=0;n<N;n++){for(const id of ids){w[id]=bW[id];pd[id]=bP[id];rr[id]=bR[id]+gn()*unc;}
    w[winner]++;pd[winner]+=7;pd[winner===g.h?g.a:g.h]-=7;
    for(const [h,a,neu] of games){const m=(rr[h]-rr[a])*PPO+(neu?0:2)+gn()*14.5,d=Math.round(m)||(rs()<.5?1:-1);if(d>0)w[h]++;else w[a]++;pd[h]+=d;pd[a]-=d;}
    for(const c of confs){const o=cIds[c].slice().sort(cmp),dw=[0,1,2,3].map(d=>o.find(id=>div[id]===d)),inn=new Set(dw.concat(o.filter(id=>!dw.includes(id)).slice(0,3)));
      for(const id of [g.h,g.a])if(conf[id]===c&&inn.has(id))out[id][id===winner?'win':'loss']++;}}
  Object.values(out).forEach(o=>{o.win/=N;o.loss/=N;});return out;
}
function gotwStory(wk,P){
  const g=P.g,H=T(g.h),A=T(g.a),C=P.C,me=G.user,meT=T(me),gp=wk-1,wk1=wk===1;
  const r=seeded(G.year*977+wk*131+g.id*7),Pk=a=>pickS(r,a.filter(Boolean)),rot=fxRot(r),L=fxLay(),rk=C.rk,top=P.hooks[0],has=k=>P.hooks.find(h=>h.k===k);
  const wpH=P.wp,fav=wpH>=.5?H:A,dog=fav===H?A:H,fpv=Math.max(wpH,1-wpH),SH=C.stars[g.h],SA=C.stars[g.a],bk=(()=>{try{return bookOf(g);}catch(e){return null;}})();
  const day=Pk(['Sunday','this weekend','on Sunday']);
  const ppg=t=>gp?(t.pf/fxGP(t)).toFixed(1):'—',pag=t=>gp?(t.pa/fxGP(t)).toFixed(1):'—';
  const wx=(()=>{try{return wxOf(g);}catch(e){return {k:'clear',t:70};}})();
  /* ---- headline: from the strongest reason this game was picked ---- */
  const Hd={unb2:()=>[`Somebody's perfect start ends ${day}: ${cn(A)} at ${cn(H)}`,`Unbeaten no more: ${cn(A)} and ${cn(H)} collide`,`${recStr(A)} meets ${recStr(H)}. Only one stays perfect`],
    unb1:()=>[`Can anyone beat ${cn(T(top.t))}? ${cn(T(top.t)===H?A:H)} ${vb(T(top.t)===H?A:H,'gets','get')} the next shot`,`${cn(T(top.t))} ${vb(T(top.t),'puts','put')} a perfect record on the line`],
    top2:()=>wk1?[`The two best teams on paper open against each other`,`No. 1 vs. No. 2, right out of the gate`,`${cn(A)} at ${cn(H)}: the season starts with a heavyweight fight`]:[`No. 1 vs. No. 2: ${cn(A)} ${tv(cn(A),'visits')} ${cn(H)}`,`The two best teams in football, one field`,G.week>=5?`${cn(A)} at ${cn(H)} ${tv(cn(H),'is')} the game of the year so far`:`${cn(A)} at ${cn(H)}: an early-season heavyweight fight`],
    top5:()=>[`Heavyweights: ${cn(A)} at ${cn(H)}`,`A top-five showdown in ${H.city}`,wk1?`Two contenders, Week 1: ${cn(A)} at ${cn(H)}`:`${cn(A)} at ${cn(H)}: a playoff preview in Week ${wk}`],
    divlead:()=>[`The ${divName(H)} goes through ${H.city} this week`,`First place on the line: ${cn(A)} at ${cn(H)}`,`${cn(A)} and ${cn(H)} play for the ${divName(H)} lead`],
    div:()=>[`${cn(A)} at ${cn(H)}: ${aOf(divName(H))} ${divName(H)} grudge match`,wxMeets(g.h,g.a).length?`Rivals: ${cn(A)} and ${cn(H)} meet again`:`Rivals: ${cn(A)} at ${cn(H)}`,`Bad blood in the ${divName(H)}`],
    bubble:()=>[`${cn(A)} and ${cn(H)} play for their playoff lives`,`Lose and you might be done: ${cn(A)} at ${cn(H)}`,`A playoff race decided in ${H.city}`],
    rematch:()=>[`The ${CUP} rematch: ${cn(A)} at ${cn(H)}`,`${cn(T(top.ru??g.a))} ${vb(T(top.ru??g.a),'gets','get')} ${G.teams[top.ru]?'its':'a'} rematch with the champs`,`${CUP} ${roman(Math.max(1,top.no||1))}, part two`],
    champ:()=>[`The champs ${wk1?'open':'roll'} in ${(T(top.t)===H?H:A).city}`,`${cn(T(top.t))} ${vb(T(top.t),'starts','start')} the title defense`],
    qbduel:()=>SH.qb&&SA.qb?[`${SA.qb.l} vs. ${SH.qb.l}: the quarterback duel of the ${wk1?'opening weekend':'week'}`,`Two of the best arms in football: ${cn(A)} at ${cn(H)}`]:[],
    streak:()=>[`${cn(T(top.t))} ${vb(T(top.t),'has','have')} won ${nWord(top.n)} straight. Can ${cn(T(top.t)===H?A:H)} stop it?`,top.best?`The hottest team in football meets its toughest test`:`${cap1(nWord(top.n))} in a row for ${cn(T(top.t))}. Here comes the real test`,`${cn(T(top.t)===H?A:H)} ${vb(T(top.t)===H?A:H,'gets','get')} a shot at the ${nWord(top.n)}-game streak`,`Streak on the line: ${cn(A)} at ${cn(H)}`],
    offdef:()=>[`Unstoppable force, immovable object: ${cn(A)} at ${cn(H)}`,`The league's best offense meets one of its best defenses`],
    coin:()=>[`Pick a side: ${cn(A)} at ${cn(H)} ${tv(cn(H),'is')} a coin flip`,`Nobody can split ${cn(A)} and ${cn(H)}. Good.`],
    again:()=>[`Round two: ${cn(A)} and ${cn(H)} meet again`,`${cn(A)} and ${cn(H)}, the rematch`],
    turn:()=>[`${possT(T(top.t))} turnaround meets its biggest test`,`${cap1(cn(T(top.t)))} won ${nWord(top.lw||0)} game${(top.lw||0)===1?'':'s'} last year. ${vb(T(top.t),'Is it','Are they')} for real?`,`From ${plz(top.lw,'win')} to ${recStr(T(top.t))}: ${cn(T(top.t))} ${vb(T(top.t),'gets','get')} a real test`],
    class:()=>[`${cn(A)} at ${cn(H)} ${tv(cn(H),'is')} the game to watch`,`The best matchup on the board: ${cn(A)} at ${cn(H)}`],
    porematch:()=>{const W=T(top.win),Lt=T(top.los),rn=poRoundName(top.rd,top.c);return [`${cap1(rn)} rematch: ${cn(A)} at ${cn(H)}`,`${cn(Lt)} ${vb(Lt,'gets','get')} another shot at ${cn(W)}`,`${cn(W)} ended ${possT(Lt)} season last year. ${cn(Lt)} ${vb(Lt,'hasn\'t','haven\'t')} forgotten`,top.rd===2?`A rematch of last year's ${rn}`:`${cn(Lt)} ${vb(Lt,'wants','want')} payback for the ${rn}`];},
    bestrec:()=>[`The two best records in football meet in ${H.city}`,`${recStr(A)} vs. ${recStr(H)}: the league's best, head to head`,`Best against best: ${cn(A)} at ${cn(H)}`],
    seed1:()=>[`The ${possN(CONF_S[top.c])} No. 1 seed runs through this game`,`${cn(A)} at ${cn(H)}: the race for the ${CONF_S[top.c]} bye`,`Home field on the line: ${cn(A)} at ${cn(H)}`],
    series:()=>{const W=T(top.t),O=T(top.o);return [`${cn(W)} ${vb(W,'has','have')} won ${nWord(top.n)} straight against ${cn(O)}. ${cap1(vb(O,'Can it','Can they'))} finally end it?`,`${cap1(nWord(top.n))} in a row: ${cn(O)} ${vb(O,'tries','try')} again against ${cn(W)}`];},
    pohist:()=>[`${cn(A)} and ${cn(H)}: a rivalry built in January`,`${cap1(nWord(top.n))} playoff meetings in ${top.yrs} years. Here they go again`],
    reunion:()=>{const p=anyP(top.pid),O=T(top.o);return p?[`${fname(p)} faces ${cn(O)}, the team he left`,`${p.l} returns to face ${cn(O)}`,`${fname(p)} against his old team: ${cn(A)} at ${cn(H)}`]:[];},
    lastyr:()=>{const W=top.hw===top.n?H:top.hw===0?A:null,O=W===H?A:H;return W?[`${cn(O)} ${vb(O,'gets','get')} another crack at ${cn(W)}`,`${cn(W)} owned this matchup last year. ${cn(O)} ${vb(O,'wants','want')} it back`]:[`${cn(A)} and ${cn(H)} split last year. Time to break the tie`];}};
  const S0=gotwStore(),hp0=((Hd[top.k]||Hd.class)()||[]).filter(Boolean),hp=hp0.length?hp0:Hd.class(),fresh=hp.filter(x=>!(S0.hl||[]).includes(x)),h=Pk(fresh.length?fresh:hp);(S0.hl=S0.hl||[]).push(h);
  /* ---- reasons: the tiles under the hero ---- */
  const why=P.hooks.slice(0,5).map(x=>{const t=x.t!=null?T(x.t):null;
    switch(x.k){
      case 'unb2':return ['unb','Unbeaten vs. unbeaten',`${recStr(A)} against ${recStr(H)}${x.n<=2?': the last two unbeaten teams in football':x.n<=4?`, two of the last ${nWord(x.n)} unbeaten teams`:''}. One perfect start ends.`];
      case 'unb1':return ['unb','A perfect record on the line',`${cn(t)} ${vb(t,'is','are')} ${recStr(t)}.`];
      case 'top2':return ['rank','No. 1 vs. No. 2',wk1?`The top two teams in our preseason rankings.`:`The top two teams in the power rankings.`];
      case 'top5':return ['rank','Top-five showdown',`No. ${C.rank[g.a]} ${A.abbr} vs. No. ${C.rank[g.h]} ${H.abbr} in the power rankings.`];
      case 'divlead':{const ld=[H,A].sort((a,b)=>gwPct(b)-gwPct(a))[0],gb=gwGB(ld===H?A:H,ld);return ['div','Division lead on the line',gb>0?`${cn(ld)} ${vb(ld,'leads','lead')} the ${divName(H)} by ${gb===1?'one game':gb===.5?'half a game':gb+' games'}.`:`They are tied atop the ${divName(H)}.`];}
      case 'div':return ['div','Division rivals',`${divName(H)} games count double in the standings.`];
      case 'bubble':{const o=C.od||{};return ['stakes','Playoff lives on the line',`${A.abbr} ${fxPct(o[g.a]?o[g.a].p:0)} · ${H.abbr} ${fxPct(o[g.h]?o[g.h].p:0)} to make it.`];}
      case 'rematch':return ['cup',`${CUP} rematch`,`${cn(T(x.champ))} beat ${cn(T(x.ru))} ${x.sc||''} in ${CUP} ${roman(Math.max(1,x.no||1))}.`];
      case 'champ':return ['cup','The defending champions',`${cn(t)} won it all last season.`];
      case 'qbduel':return ['qb','Quarterback duel',`${SA.qb.l} (${SA.qb.ovr}) vs. ${SH.qb.l} (${SH.qb.ovr}).`];
      case 'streak':return ['fire',`${cap1(nWord(x.n))} straight wins`,gp-x.n>=1?`${cn(t)} ${vb(t,'has','have')} not lost since Week ${gp-x.n}.`:`${cn(t)} ${vb(t,'has','have')} not lost all season.`];
      case 'offdef':return ['shield','Offense vs. defense',`No. ${rk.o(x.o)} scoring offense (${T(x.o).abbr}) vs. No. ${rk.d(x.d)} defense (${T(x.d).abbr}).`];
      case 'coin':return ['coin','A true coin flip',`Our model: ${fxPct(1-wpH)} to ${fxPct(wpH)}.`];
      case 'again':{const m=x.m,wn=m.w?H:A;return ['again','Round two',`${cn(wn)} won the first meeting ${Math.max(m.pf,m.pa)}–${Math.min(m.pf,m.pa)} in Week ${m.wk}.`];}
      case 'turn':return ['up','From bottom to top',`${cn(t)}: ${x.lw}–${x.ll} last year, ${recStr(t)} now.`];
      case 'porematch':return ['cup',`${cap1(poRoundName(x.rd,x.c))} rematch`,`${cn(T(x.win))} beat ${cn(T(x.los))} ${x.sc} in last season's ${poRoundName(x.rd,x.c)}.`];
      case 'bestrec':return ['rank','The two best records',`${recStr(A)} and ${recStr(H)}: nobody in the league has done better.`];
      case 'seed1':return ['stakes',`The ${possN(CONF_S[x.c])} No. 1 seed`,`The top two teams in the ${CONF_S[x.c]}. The winner leads the race for the bye.`];
      case 'series':return ['again',`${cap1(nWord(x.n))} straight in the series`,`${cn(T(x.t))} ${vb(T(x.t),'has','have')} won the last ${nWord(x.n)} meetings with ${cn(T(x.o))}.`];
      case 'pohist':return ['cup','Playoff history',`${cap1(nWord(x.n))} playoff meetings in the last ${x.yrs} years.`];
      case 'reunion':{const p=anyP(x.pid);return p?['up','Facing his old team',`${fname(p)} (${p.ovr}) played for ${cn(T(x.o))} last season.`]:null;}
      case 'lastyr':{const W=x.hw===x.n?H:x.hw===0?A:null;return ['again','Last year',W?`${cn(W)} won ${x.n>=2?`both meetings`:'the only meeting'}.`:`They split the season series last year.`];}
      default:return ['star','The best on the board',`The highest-rated matchup of Week ${wk}.`];}}).filter(x=>x&&x[2]).filter((x,i,a)=>a.findIndex(y=>y[1]===x[1])===i).filter((x,i,a)=>!(x[1]==='The best on the board'&&a.length>2)).slice(0,3);
  /* ---- stakes ---- */
  let odds=null;if(wk>=5)try{odds=gotwOdds(g,wk);}catch(e){odds=null;}
  const now=C.od||(wk>=5?(()=>{try{return playoffOdds();}catch(e){return null;}})():null);
  let st=odds?[A,H].map(t=>[t.id,now&&now[t.id]?now[t.id].p:null,odds[t.id].win,odds[t.id].loss]):null;
  /* only worth a chart when the result moves somebody's odds; two teams already in (or out) are playing for seeding */
  const swing=st?Math.max(...st.map(x=>x[2]-x[3])):0,safe=st&&st.every(x=>x[3]>=.9),gone=st&&st.every(x=>x[2]<=.1);if(swing<.08)st=null;
  const race=H.conf===A.conf&&H.div===A.div&&gp>=2?G.teams.filter(x=>x.conf===H.conf&&x.div===H.div).sort((a,b)=>gwPct(b)-gwPct(a)||(b.pf-b.pa)-(a.pf-a.pa)).map(t=>t.id):null;
  /* ---- the duel ---- */
  const qbD=SA.qb&&SH.qb&&(has('qbduel')||r()<.55);
  const pd=p=>{if(!p)return null;const s=gp?p.s||{}:((p.hist||[]).find(h=>h.y===G.year-1)||{}).s||{},z=k=>s[k]||0;
    if(!Object.values(s).some(v=>v))return [[`Overall`,p.ovr],[`Age`,p.age,1],[`Seasons`,(p.hist||[]).length]];
    return p.pos==='QB'?[[`Pass yds`,z('pY')],[`TD`,z('pT')],[`INT`,z('pI'),1]]:['RB'].includes(p.pos)?[[`Rush yds`,z('rY')],[`TD`,z('rT')],[`Carries`,z('car')]]:['WR','TE'].includes(p.pos)?[[`Rec`,z('c')],[`Yds`,z('cY')],[`TD`,z('cT')]]:[[`Tackles`,z('tk')],[`Sacks`,z('sk')],[`INT`,z('dI')]];};
  const duel=qbD?[SA.qb,SH.qb]:(()=>{const o=r()<.5,x=o?SA.sk:SH.sk,y=o?SH.df:SA.df;return x&&y?[x,y]:SA.qb&&SH.qb?[SA.qb,SH.qb]:null;})();
  /* ---- the Wire's pick ---- */
  const ea=gp?(A.pf/fxGP(A)+H.pa/fxGP(H))/2:22,eh=gp?(H.pf/fxGP(H)+A.pa/fxGP(A))/2:22,mid=(ea+eh)/2,d=(C.Rt[g.h]-C.Rt[g.a])*PPO+2;
  let pkT=fpv<.57&&r()<.3?dog:fav,sh=Math.round(mid+d/2+(r()-.5)*6),sa=Math.round(mid-d/2+(r()-.5)*6);
  {let hi=Math.max(sh,sa,17),lo=Math.max(6,Math.min(sh,sa));if(hi-lo<1)hi=lo+3;if(hi-lo===1)hi+=2;sh=pkT===H?hi:lo;sa=pkT===H?lo:hi;}
  /* ---- the writing ---- */
  const nU=C.unb,unbS=nU<=2?`They are the last two unbeaten teams in football, and they meet in ${H.city} ${day}.`:nU<=4?`Only ${nWord(nU)} teams are still unbeaten, and two of them meet in ${H.city} ${day}.`:`${cap1(nWord(nU))} teams are still unbeaten through Week ${gp}. Two of them meet in ${H.city} ${day}.`;
  const lede={unb2:()=>[`${unbS} ${cn(A)} ${vb(A,'comes','come')} in ${recStr(A)}. ${cn(H)} ${vb(H,'is','are')} ${recStr(H)}. By Monday, one of them will know what losing feels like.`,
      `${recStr(A)} at ${recStr(H)}. ${cn(A)} and ${cn(H)} have not lost a game between them, and something has to give.${nU<=2?' Whoever wins is the last unbeaten team standing.':''}`],
    porematch:()=>{const W=T(top.win),Lt=T(top.los),rn=poRoundName(top.rd,top.c);return [`The last time these two met, it was the ${rn}, and ${cn(W)} won it ${top.sc} to end ${possT(Lt)} season. ${wxMeets(g.h,g.a).length?`${cn(Lt)} already got one crack at revenge this season. ${cap1(day==='Sunday'?'on Sunday':day)} ${vb(Lt,'it gets','they get')} another.`:`${cn(Lt)} ${vb(Lt,'has','have')} had a full offseason to think about that game. ${cap1(day==='Sunday'?'on Sunday':day)}, ${vb(Lt,'it gets','they get')} another shot.`}`,
      `${cap1(cn(Lt))} ${vb(Lt,'was','were')} one step from ${top.rd===2?`the ${CUP}`:'the next round'} last season when ${cn(W)} beat ${vb(Lt,'it','them')} ${top.sc} in the ${rn}. ${wxMeets(g.h,g.a).length?'They have already met once this season. This is the rematch that counts.':'This is the first time they have seen each other since.'}`];},
    bestrec:()=>[`Nobody in football has a better record than ${cn(A)} (${recStr(A)}) or ${cn(H)} (${recStr(H)}). ${cap1(day==='Sunday'?'on Sunday':day)} only one of them can keep it.`],
    seed1:()=>[`The ${CONF_S[top.c]} has two teams above the rest, and the bye that goes with the No. 1 seed is likely to belong to the winner of this game. ${cn(A)} ${vb(A,'is','are')} ${recStr(A)}. ${cn(H)} ${vb(H,'is','are')} ${recStr(H)}.`],
    series:()=>{const W=T(top.t),O=T(top.o);return [`${cn(W)} ${vb(W,'has','have')} beaten ${cn(O)} ${nWord(top.n)} straight times. At some point a streak like that stops being a coincidence. ${cn(O)} would like to make it stop being a streak.`];},
    pohist:()=>[`These two keep finding each other in January: ${nWord(top.n)} playoff meetings in the last ${top.yrs} years. Every regular-season game between them feels like a preview.`],
    reunion:()=>{const p=anyP(top.pid),O=T(top.o),N=T(top.t);return p?[`A year ago, ${fname(p)} was playing for ${cn(O)}. ${cap1(day==='Sunday'?'on Sunday':day)} he lines up against them for ${cn(N)}, and everyone in both buildings knows it.`]:[];},
    lastyr:()=>[`${cn(A)} and ${cn(H)} know each other. ${(()=>{const x=top,W=x.hw===x.n?H:x.hw===0?A:null;return W?`${cn(W)} won ${x.n>=2?'both meetings':'their meeting'} last season.`:'They split their two games last season.';})()} This is the first chance to settle the score.`],
    top2:()=>wk1?[`Our preseason rankings put ${cn(T(pr1(C)))} first and ${cn(T(pr2(C)))} second. The schedule makers put them on the same field in Week 1. Somebody has a sense of humor.`]:[`The power rankings have had ${cn(T(pr1(C)))} and ${cn(T(pr2(C)))} at the top for a reason. ${day==='Sunday'?'On Sunday':'This weekend'} they settle it on the field.`,`If you only watch one game this week, it is this one: the No. 1 and No. 2 teams in the league, in ${H.city}.`],
    divlead:()=>[`Nobody in the ${divName(H)} has been able to separate. That changes ${day}. ${cn(A)} (${recStr(A)}) visits ${cn(H)} (${recStr(H)}) with first place in the division on the line.`,`The ${divName(H)} race has been a two-team fight all year, and the two teams in it meet in ${H.city}.`],
    bubble:()=>wk<G.sched.length-5?[`It is only Week ${wk}, but ${cn(A)} (${recStr(A)}) and ${cn(H)} (${recStr(H)}) are already fighting to stay near the playoff line. The loser falls behind the pack.`,`Neither ${cn(A)} nor ${cn(H)} can afford to slip further. Both sit near the playoff line, and only one of them leaves ${H.city} closer to it.`]:[`It is Week ${wk}, and the margin for error is gone. ${cn(A)} and ${cn(H)} are both on the playoff bubble, and only one of them can win this game.`,`There is still football left after Week ${wk}, but not much. For ${cn(A)} and ${cn(H)}, this is as close to a playoff game as the regular season gets.`],
    rematch:()=>[`Last time these two shared a field, there was confetti at the end of it. ${cn(T(top.champ))} beat ${cn(T(top.ru))} ${top.sc||''} in ${CUP} ${roman(Math.max(1,top.no||1))}, and ${cn(T(top.ru))} ${vb(T(top.ru),'has','have')} had a long offseason to think about it.`,`The schedule makers knew what they were doing. ${wk1?'Week 1':'Week '+wk} brings the ${CUP} rematch: ${cn(A)} at ${cn(H)}.`],
    champ:()=>[`The defending champions start ${wk1?'their title defense':'another week'} against ${cn(T(top.t)===H?A:H)}, and nobody in the league would rather see them stumble.`],
    qbduel:()=>SA.qb&&SH.qb?[`Forget the rest of the roster for a second. ${fname(SA.qb)} and ${fname(SH.qb)} are two of the best quarterbacks in football, and ${day} they share a field.`]:[],
    streak:()=>[`${cn(T(top.t))} ${vb(T(top.t),'has','have')} won ${nWord(top.n)} in a row. ${cn(T(top.t)===H?A:H)} (${recStr(T(top.t)===H?A:H)}) ${vb(T(top.t)===H?A:H,'is','are')} next in line to try to end it.`],
    offdef:()=>[`One team scores more than almost anyone. The other gives up less than almost anyone. Something has to give in ${H.city}.`],
    coin:()=>[`Our model cannot pick a side, the oddsmakers cannot either, and that is exactly why this is the game of the week.`],
    again:()=>[`They have already played once this season. ${(()=>{const m=has('again').m,wn=m.w?H:A;return `${cn(wn)} won it ${Math.max(m.pf,m.pa)}–${Math.min(m.pf,m.pa)} in Week ${m.wk}.`;})()} The loser has been waiting for this one.`],
    turn:()=>[`${cap1(cn(T(top.t)))} went ${top.lw}–${top.ll} last season. ${vb(T(top.t),'It is','They are')} ${recStr(T(top.t))} now, and ${day} ${vb(T(top.t),'it gets','they get')} the kind of test that tells you whether a turnaround is real.`],
    class:()=>[`There are bigger rivalries and bigger markets, but there is no better matchup on the Week ${wk} schedule than ${cn(A)} at ${cn(H)}.`,`${cn(A)} at ${cn(H)} ${tv(cn(H),'has')} everything you want: two good teams, a close line and real consequences.`]};
  function pr1(C){return Object.keys(C.rank).find(id=>C.rank[id]===1);} function pr2(C){return Object.keys(C.rank).find(id=>C.rank[id]===2);}
  const av=gvPick(G.year,wk);
  L.b('hero');
  /* the lede comes from the main reason; any other big storyline gets its own sentence right after it, so nothing important goes unsaid */
  const also=k=>{const x=P.hooks.find(h=>h.k===k);if(!x||x===top)return '';switch(k){
    case 'rematch':return `It is also a rematch of ${CUP} ${roman(Math.max(1,x.no||1))}, which ${cn(T(x.champ))} won ${x.sc||''}.`;
    case 'porematch':return `It is also a rematch of last season's ${poRoundName(x.rd,x.c)}, which ${cn(T(x.win))} won ${x.sc}.`;
    case 'unb2':return x.n<=4?`Neither team has lost yet${x.n<=2?': they are the last two unbeatens in the league':''}.`:'';
    case 'divlead':return `First place in the ${divName(H)} is on the line, too.`;
    case 'seed1':return `The ${possN(CONF_S[x.c])} No. 1 seed is at stake as well.`;
    case 'bestrec':return `They also have the two best records in football.`;
    case 'top2':return `They are No. 1 and No. 2 in our power rankings.`;
    case 'reunion':{const p=anyP(x.pid);return p?`And ${fname(p)} gets his first shot at ${cn(T(x.o))}, the team he played for last season.`:'';}
    default:return '';}};
  {const lp=(lede[top.k]||lede.class)();const extra=['rematch','porematch','unb2','seed1','divlead','bestrec','top2','reunion'].map(also).filter(Boolean).slice(0,2).join(' ');
    L.p(Pk(lp&&lp.length?lp:lede.class())+(extra?' '+extra:''));}
  L.b('why');
  /* the history between them: last season's playoff meeting, the season series, streaks, playoff meetings, reunions */
  {const M=glMeets(g.h,g.a),Hs=[],ly=M.filter(m=>m.y===G.year-1),po=M.filter(m=>m.po>=0),cur=wxMeets(g.h,g.a);
    const fs=m=>`${cn(m.w?H:A)} won ${Math.max(m.pf,m.pa)}–${Math.min(m.pf,m.pa)}`;
    const lyPo=ly.filter(m=>m.po>=0).slice(-1)[0];if(lyPo&&top.k!=='porematch')Hs.push(`Last season they met in the ${poRoundName(lyPo.po,H.conf)}: ${fs(lyPo)}.`);
    const lyR=ly.filter(m=>m.po<0);if(lyR.length&&top.k!=='lastyr')Hs.push(lyR.length===1?`In the regular season last year, ${fs(lyR[0])} in Week ${lyR[0].wk}.`:`${lpick(seeded(lyR[0].wk*31+lyR.length),[`They met ${lyR.length===2?'twice':nWord(lyR.length)+' times'} in the regular season last year`,`Last year's regular season had them meet ${lyR.length===2?'twice':nWord(lyR.length)+' times'}`,`They played ${lyR.length===2?'twice':nWord(lyR.length)+' times'} last regular season`])}: ${lyR.map(m=>`${cn(m.w?H:A)} ${Math.max(m.pf,m.pa)}–${Math.min(m.pf,m.pa)} in Week ${m.wk}`).join(', ')}.`);
    if(cur.length&&top.k!=='again'){const m=cur[cur.length-1];Hs.push(`They already played this season: ${cn(m.w?H:A)} won ${Math.max(m.pf,m.pa)}–${Math.min(m.pf,m.pa)} in Week ${m.wk}.`);}
    const older=po.filter(m=>m.y<G.year-1);if(older.length)Hs.push(`Their playoff history goes back further: ${older.slice(-3).map(m=>`${m.y} ${poRoundShort(m.po,H.conf)} (${cn(m.w?H:A)})`).join(', ')}.`);
    const sr=P.hooks.find(x=>x.k==='series');if(sr){if(top.k!=='series')Hs.push(`${cn(T(sr.t))} ${vb(T(sr.t),'has','have')} won the last ${nWord(sr.n)} meetings.`);}
    else if(M.length+cur.length>=3){const all=M.concat(cur.map(x=>({w:x.w}))),hw=all.filter(m=>m.w).length;Hs.push(`Over the last ${G.year-Math.min(...M.map(m=>m.y),G.year)+1} seasons, ${hw===all.length-hw?`the series is even at ${hw}–${hw}`:`${cn(hw>all.length-hw?H:A)} ${vb(hw>all.length-hw?H:A,'leads','lead')} the series ${Math.max(hw,all.length-hw)}–${Math.min(hw,all.length-hw)}`}.`);}
    const ru=P.hooks.find(x=>x.k==='reunion');if(ru&&top.k!=='reunion'){const p=anyP(ru.pid);if(p)Hs.push(`${fname(p)} spent last season with ${cn(T(ru.o))}. Now he is on the other side.`);}
    if(Hs.length&&!(Hs.length===1&&(top.k==='porematch'||top.k==='lastyr'||top.k==='again'))){L.h(rot('hh',[`The history`,`Between these two`,`The backstory`]));L.p(Hs.slice(0,4).join(' '));}}
  /* the two teams, in a sentence or two each */
  const blurb=t=>{const s=C.stars[t.id],ls=gwLast(t),sk=gwStreak(t.id),lastG=wxRes(t.id).slice(-1)[0],miss=wxMissing(t.id),mq=wxMissingQB(t.id),mv=s.qb&&gp>=4?wxPlayerPulse(s.qb,t):null;
    const injNote=mq?` Starting quarterback ${fname(mq)} is out (${mq.inj&&mq.inj.wks>0?`${mq.inj.t}, ${mq.inj.wks>=99?'out for the season':plz(mq.inj.wks,'week')}`:`suspended, ${plz((mq.sus&&mq.sus.g)||1,'game')}`}), leaving the offense in backup hands.`:miss.length?` ${cn(t)} ${vb(t,'is','are')} also without ${miss.slice(0,2).map(p=>`${posW(p.pos)} ${fname(p)}`).join(' and ')}.`:'';
    if(wk1){const r0=C.rank[t.id],tr=teamRatings(t.id);return `${cn(t)} ${ls?`went ${ls.w}–${ls.l} last season${ls.seed?` and made the playoffs as the No. ${ls.seed} seed`:ls.w<=5?', and nobody in the building wants to talk about it':''}. ${vb(t,'It opens','They open')}`:vb(t,'opens','open')} the year ${r0>=25?`at No. ${r0} in our rankings, with a lot to prove`:`at No. ${r0} in our preseason rankings`}, with ${tr.off>=tr.def+3?`an offense (${Math.round(tr.off)}) that should carry ${vb(t,'it','them')}`:tr.def>=tr.off+3?`a defense (${Math.round(tr.def)}) that should carry ${vb(t,'it','them')}`:`a balanced roster: ${Math.round(tr.off)} on offense, ${Math.round(tr.def)} on defense`}.${s.qb?` ${fname(s.qb)} (${s.qb.ovr}) is the quarterback.`:''}${injNote}`;}
    /* one team in three short beats, built from what stands out about it this week (the graphic below already lists points for and against) */
    const N=G.teams.length,oR=rk.o(t.id),dR=rk.d(t.id),gpT=t.w+t.l,pr=vb(t,'it','they'),Pr=cap1(pr),cnt=x=>x===1?'most':`${ordW(x)}-most`,few=x=>x===1?'fewest':`${ordW(x)}-fewest`;
    const idS=sk>=3&&gpT>sk?lpick(r,[`${cn(t)} ${vb(t,'has','have')} won ${nWord(sk)} straight to get to ${recStr(t)}.`,`${cn(t)} (${recStr(t)}) ${vb(t,'arrives','arrive')} on ${aOf(nWord(sk))} ${nWord(sk)}-game winning streak.`])
      :sk>=3?`${cn(t)} ${vb(t,'is','are')} still unbeaten at ${recStr(t)}.`
      :sk<=-3&&gpT>-sk?lpick(r,[`${cn(t)} ${vb(t,'has','have')} lost ${nWord(-sk)} in a row and ${vb(t,'sits','sit')} at ${recStr(t)}.`,`${cn(t)} (${recStr(t)}) ${vb(t,'needs','need')} something after ${nWord(-sk)} straight losses.`])
      :oR<=3?lpick(r,[`${cn(t)} (${recStr(t)}) ${vb(t,'scores','score')} ${ppg(t)} points a game, the ${cnt(oR)} in the league.`,oR===1?`Nobody scores more than ${cn(t)} (${recStr(t)}), at ${ppg(t)} points a game.`:''])
      :dR<=3?lpick(r,[`${cn(t)} (${recStr(t)}) ${vb(t,'allows','allow')} ${pag(t)} points a game, the ${few(dR)} in the league.`,`Defense has carried ${cn(t)} to ${recStr(t)}: ${pag(t)} points allowed a game, ${few(dR)} in the league.`])
      :dR>=N-2?`${cn(t)} ${vb(t,'is','are')} ${recStr(t)} despite allowing ${pag(t)} points a game, ${ordW(N-dR+1)}-most in the league.`
      :lpick(r,[`${cn(t)} ${vb(t,'is','are')} ${recStr(t)}.`,`${cn(t)} ${vb(t,'comes','come')} in at ${recStr(t)}.`,`At ${recStr(t)}, ${cn(t)} ${vb(t,'is','are')} ${t.w>t.l?'in the hunt':t.w<t.l?'running out of room':'right in the middle of the pack'}.`]);
    const lsc=lastG?`${Math.max(lastG.pf,lastG.pa)}–${Math.min(lastG.pf,lastG.pa)}`:'',lop=lastG?cn(T(lastG.opp)):'',lhome=lastG&&lastG.g.h===t.id;
    const plain=!(sk>=3||(sk<=-3&&gpT>-sk)||oR<=3||dR<=3||dR>=N-2),lm=lastG?Math.abs(lastG.pf-lastG.pa):0,lgS=!lastG||sk>=3||sk<=-3||(!plain&&lm>3&&lm<14)?'':lastG.w?lpick(r,[`${Pr} beat ${lop} ${lsc} last time out.`,`${Pr} ${vb(t,'is','are')} coming off ${aOf(lsc)} ${lsc} win ${lhome?'over':'at'} ${lop}.`,`The last game was ${aOf(lsc)} ${lsc} win ${lhome?'over':'at'} ${lop}.`])
      :lpick(r,[`${Pr} lost ${lsc} to ${lop} last time out.`,`${Pr} ${vb(t,'is','are')} coming off ${aOf(lsc)} ${lsc} loss ${lhome?'to':'at'} ${lop}.`,`The last game was ${aOf(lsc)} ${lsc} loss ${lhome?'to':'at'} ${lop}.`]);
    const q=s.qb,qs=q&&q.s||{},mvp=mv&&mv.mvpRk>0&&mv.mvpRk<=3?mv.mvpRk:0;
    const qbS=!q||!gp||(!mvp&&!plain&&lgS&&r()<.5)?'':duel&&duel.some(d=>d&&d.id===q.id)?(mvp?`${fname(q)} is No. ${mvp} on the MVP ladder.`:'')
      :lpick(r,[`${fname(q)} has thrown for ${wxNum(qs.pY||0)} yards and ${plz(qs.pT||0,'touchdown')}${mvp?`, good for No. ${mvp} on the MVP ladder`:''}.`,`${fname(q)} has ${plz(qs.pT||0,'touchdown pass','touchdown passes')} against ${plz(qs.pI||0,'interception')}${mvp?` and sits No. ${mvp} on the MVP ladder`:''}.`]);
    return [idS,lgS,qbS].filter(Boolean).join(' ')+injNote;};
  L.h(rot('h1',[`The matchup`,`Who they are`,`Meet the teams`]));
  L.p(blurb(A));L.p(blurb(H));
  if(wx&&(wx.k==='snow'||wx.k==='rain'))L.p(wx.k==='snow'?`Weather could have a say in ${H.city}: the forecast calls for snow at kickoff, the kind of afternoon that shrinks a passing game.`:`Keep an eye on the sky in ${H.city}: rain is in the forecast, which puts ball security front and center.`);
  const order=r()<.5?['tape','form']:['form','tape'];
  if(!st&&(safe||gone)&&!race){L.h(rot('h2',[`What's at stake`,`Why it matters`,`The stakes`]));
    L.p(safe?Pk([`Both teams are all but in already. This one is about seeding: the bye, home field, and who gets to stay home in January.`,`Nobody's season is on the line here. The No. 1 seed might be.`,`The playoff spots are as good as booked. What's left is the order, and the order matters.`]):Pk([`Neither team is going to the playoffs. That has never stopped a game like this from mattering to the people in it.`,`Pride, mostly. And jobs. Every snap is an audition for next year.`]));}
  if(st||race){L.h(rot('h2',[`What's at stake`,`Why it matters`,`The stakes`]));
    if(st){const one=x=>{const t=T(x[0]),sw=x[2]-x[3];return sw<.03?(x[3]>=.9?`${cn(t)} ${vb(t,'is','are')} in either way.`:x[2]<=.1?`${cn(t)} ${vb(t,'is','are')} out either way.`:`It barely moves ${possT(t)} odds.`):lpick(r,[`A win puts ${cn(t)} at ${fxPct(x[2])} to make the playoffs; a loss drops ${vb(t,'it','them')} to ${fxPct(x[3])}.`,`${cn(t)} ${vb(t,'goes','go')} to ${fxPct(x[2])} playoff odds with a win and ${fxPct(x[3])} with a loss.`,`With a win, ${cn(t)} ${vb(t,'is','are')} ${fxPct(x[2])} to reach the playoffs. With a loss, ${fxPct(x[3])}.`]);};
      L.p(`${lpick(r,[`The math is simple enough.`,`Here is what one game is worth.`,`Run the season a few thousand times and see what this game does.`,`Here is how much the outcome swings things.`,`Our playoff odds, both ways:`,''])} ${one(st[0])} ${one(st[1]).replace(/^A win puts (.+?) at (\d+%) to make the playoffs; a loss drops (?:it|them) to (\d+%)\./,(m,t,w,l)=>lpick(r,[`For ${t}, it is ${w} with a win and ${l} with a loss.`,`${t}: ${w} with a win, ${l} without one.`,`${t} swings from ${w} to ${l} on the result.`]))}`);L.b('stakes');}
    if(race){L.p(`${Pk([`The ${divName(H)} standings, as of this week:`,`Where the ${divName(H)} stands:`])}`);L.b('race');}}
  const gfxH=(k,n)=>k==='tape'?rot('ht'+n,[`On paper`,`How they stack up`,`By the numbers`]):rot('hf'+n,[`Recent form`,`The last five`,`How they got here`]);   /* (one graphic to a section: never two in a row) */
  if(order[0]==='tape'||gp){L.h(gfxH(order[0],0));L.b(order[0]);}
  if(duel){const [x,y]=duel,same=x.pos===y.pos;
    L.h(same?rot('h3',[`The quarterbacks`,`Under center`,`The duel`]):rot('h3',[`The matchup inside the matchup`,`Watch this one`,`The key battle`]));
    const ly=p=>((p.hist||[]).find(h=>h.y===G.year-1)||{}).s,lyY=p=>(ly(p)||{}).pY||0;
    L.p(same?((wk1&&!(lyY(x)&&lyY(y)))||(!wk1&&A.w+A.l<=1&&H.w+H.l<=1)?`${fname(x)} (${x.ovr} overall) against ${fname(y)} (${y.ovr}). ${x.ovr===y.ovr?'Dead even on paper.':`${(x.ovr>y.ovr?x:y).l} has the edge on paper, for whatever paper is worth ${wk1?'in Week 1':'this early'}.`}`:wk1?`${fname(x)} threw for ${wxNum(lyY(x))} yards last season. ${fname(y)} threw for ${wxNum(lyY(y))}.`:(()=>{const dq=p=>{const z=p.s||{},pc=z.att?Math.round(z.cmp/z.att*100):0;return p.pos==='QB'?lpick(r,[`${fname(p)} has thrown for ${wxNum(z.pY||0)} yards, ${plz(z.pT||0,'touchdown')} and ${plz(z.pI||0,'interception')}`,`${fname(p)} is completing ${pc}% of his passes, with ${plz(z.pT||0,'touchdown')} and ${plz(z.pI||0,'interception')}`,`${fname(p)} has ${wxNum(z.pY||0)} passing yards and ${aOf(z.pT||0)} ${z.pT||0}-to-${z.pI||0} touchdown-to-interception ratio`,`${fname(p)} has ${plz(z.pT||0,'touchdown pass','touchdown passes')} against ${plz(z.pI||0,'interception')} this season`]):`${fname(p)} has ${fxSeas(p)}`;};return lpick(r,[`${dq(x)}. ${dq(y)}.`,`${dq(x)}. On the other side, ${dq(y)}.`,`Start with the numbers: ${dq(x)}, and ${dq(y)}.`]);})())+` ${lpick(r,[`Whoever blinks first loses.`,`It might come down to who has the ball last.`,`Expect points.`,wk1?`One of them will spend Monday answering questions.`:`Neither defense has stopped a quarterback like this all year.`,`Protect the ball and you probably win.`,`The quarterback who makes fewer mistakes should win it.`,`Whichever defense gets home first will set the tone.`])}`
      :`${cn(T(x.tid))} ${vb(T(x.tid),'goes','go')} through ${fname(x)} (${x.pos}, ${x.ovr}). ${cn(T(y.tid))} ${vb(T(y.tid),'has','have')} ${fname(y)} (${y.pos}, ${y.ovr}), and ${lpick(seeded(x.id*13+y.id),[`his job ${day} is to make sure that does not work.`,`he is the one who has to slow that down ${day}.`,`stopping that is his assignment ${day}.`])}`);
    L.b('duel');}
  L.b('q0');
  if(order[1]==='tape'||gp){L.h(gfxH(order[1],1));L.b(order[1]);}
  L.h(rot('h4',[`The pick`,`Who wins`,`Our call`]));
  const line=bk?(bk.sp>0?`${H.abbr} −${Math.abs(bk.sp)}`:bk.sp<0?`${A.abbr} −${Math.abs(bk.sp)}`:'Pick\'em'):'';
  {const fin=`${cn(pkT)} ${Math.max(sh,sa)}, ${cn(pkT===H?A:H)} ${Math.min(sh,sa)}.`,mk=bk?lpick(r,[`The line opened at ${line}, total ${bk.tot}.`,`The books have it ${line}, with a total of ${bk.tot}.`,`Oddsmakers set it at ${line} and ${bk.tot} total points.`]):'';
    const close=fpv<.56,mdl=close?lpick(r,[`Our model calls it close to a coin flip, ${fxPct(fpv)} for ${cn(fav)}.`,`The model barely leans ${cn(fav)}, ${fxPct(fpv)} to ${fxPct(1-fpv)}.`]):lpick(r,[`Our model makes ${cn(fav)} ${aOf(Math.round(fpv*100))} ${fxPct(fpv)} favorite.`,`The model gives ${cn(fav)} ${aOf(Math.round(fpv*100))} ${fxPct(fpv)} chance.`,`${cn(fav)} ${vb(fav,'wins','win')} this ${fxPct(fpv)} of the time in our simulations.`,`The numbers favor ${cn(fav)}, ${fxPct(fpv)} to ${fxPct(1-fpv)}.`]);
    const why=pkT===fav?(close?lpick(r,[`We will take ${cn(fav)}${fav===H?' at home':''}.`,`Give us ${cn(fav)}, barely.`,`One or two plays will decide it, and we lean ${cn(fav)}.`]):lpick(r,[`We see no reason to fight it.`,`We agree.`,`No upset special here.`,`Take the better team.`,`We will not argue with that.`,`The favorite is the pick.`])):lpick(r,[`We are going the other way.`,`Give us the underdog.`,`We like ${cn(dog)} to pull it off.`,`Call it a hunch: ${cn(dog)}.`]);
    L.p(`${mk?mk+' ':''}${mdl} ${why} ${fin}`);}
  L.b('pick');
  L.b('q1');
  if(me===g.h||me===g.a)L.p(Pk([`For ${cn(meT)}, it does not get bigger than this before January. The whole league is watching.`,`${cap1(cn(meT))} ${vb(meT,'gets','get')} the national spotlight this week. Make it count.`]));
  else if(meT&&(meT.conf===H.conf&&meT.div===H.div||meT.conf===A.conf&&meT.div===A.div)){const inD=t=>t.conf===meT.conf&&t.div===meT.div,both=inD(H)&&inD(A),d=inD(H)?H:A,o=d===H?A:H,gb=((d.w-meT.w)+(meT.l-d.l))/2,gs=x=>`${x%1?x:nWord(x)} game${x===1?'':'s'}`;
    L.p(wk1?'':both?`Both teams are ${divName(meT)} rivals of ${cn(meT)} (${recStr(meT)}), so one of them takes a loss ${day} no matter what.`
      :`${cn(meT)} ${vb(meT,'is','are')} ${recStr(meT)}, ${gb>0?`${gs(gb)} behind ${cn(d)}`:gb<0?`${gs(-gb)} ahead of ${cn(d)}`:`level with ${cn(d)}`} in the ${divName(meT)}. ${cap1(aOf(cn(o)))} ${cn(o)} win helps.`);}
  const missA=wxMissing(A.id)[0],missH=wxMissing(H.id)[0];
  const quotes=[[coachN(A),`${cn(A)} general manager`,qpick(r,[`Walking into ${H.city} to face the ${H.name} tells you where your roster really stands.`,race?`Everything in the ${divName(H)} goes through games like this. Our guys know what's on the line.`:'',missA?`We're down ${missA.l}, sure, but ${cn(H)} ${tv(cn(H),"isn't")} going to feel sorry for us and neither will we.`:'',`Everybody circled ${H.city} when the schedule came out. So did we.`,`You want to play teams like ${cn(H)} in a loud building. Here we go.`,wk>=10?`It's December football, basically. Every snap against ${cn(H)} matters.`:'',`We don't care who's watching. We care about leaving ${H.city} with ${A.w?`win No. ${A.w+1}`:'our first win'}.`])],
    [coachN(H),`${cn(H)} general manager`,qpick(r,[`Our building in ${H.city} will be loud for ${cn(A)}. That matters.`,SH.qb&&SA.qb?`When ${SA.qb.l} comes to town, you don't get to take a snap off on defense.`:'',missH?`We're missing ${missH.l}, so everybody else has to raise their level against ${cn(A)}.`:'',`We respect ${cn(A)}. We're not afraid of them.`,race?`Protecting home field in the ${divName(H)} is non-negotiable.`:'',`They're good. We think we're better. Let's find out in ${H.city}.`,`Nobody in our locker room needed a speech once ${cn(A)} popped up on the schedule.`])]];
  const tape=[...(wk1?[]:[['Record',recStr(A),recStr(H),gwPct(A)>gwPct(H)?1:gwPct(H)>gwPct(A)?2:0]]),['Power rank',`#${C.rank[g.a]}`,`#${C.rank[g.h]}`,C.rank[g.a]<C.rank[g.h]?1:2],
    ...(gp?[['Points per game',ppg(A),ppg(H),+ppg(A)>+ppg(H)?1:2],['Points allowed',pag(A),pag(H),+pag(A)<+pag(H)?1:2]]:gwLast(A)||gwLast(H)?[['Last season',gwLast(A)?`${gwLast(A).w}–${gwLast(A).l}`:'—',gwLast(H)?`${gwLast(H).w}–${gwLast(H).l}`:'—',0]]:[]),
    ...[['Offense','off'],['Defense','def']].map(([l,k])=>{const a=Math.round(teamRatings(g.a)[k]),n=Math.round(teamRatings(g.h)[k]);return [l,a,n,a>n?1:n>a?2:0];}),
    ...(gp?[['Streak',(s=>s>0?`W${s}`:s<0?`L${-s}`:'—')(gwStreak(g.a)),(s=>s>0?`W${s}`:s<0?`L${-s}`:'—')(gwStreak(g.h)),0]]:[])];
  const form=gp?[A,H].map(t=>wxRes(t.id).slice(-5).map(x=>[x.w?1:0,x.opp,x.pf,x.pa,x.g.h===t.id?0:1,x.g.id])):null;
  return mkStory({k:'gotw',tag:'Game of the Week',s:200,wk,h,
    dek:wk1?lpick(r,[`Why it's the game of the week, what's at stake and who wins.`,`Everything you need before kickoff in ${H.city}.`]):lpick(r,[`${cn(A)} (${recStr(A)}) at ${cn(H)} (${recStr(H)}): what's at stake, and our pick.`,`${cn(A)} ${tv(cn(A),'visits')} ${cn(H)} with ${A.w+H.w===1?'one win':`${nWord(A.w+H.w)} wins`} between them. Here is who we like.`,`${recStr(A)} against ${recStr(H)}. The case for each side, and our call.`,`${cn(H)} ${vb(H,'hosts','host')} ${cn(A)} in the best matchup of Week ${wk}.`,`${cn(A)} and ${cn(H)} have ${A.w+H.w===1?'one win':`${nWord(A.w+H.w)} wins`} between them. Who gets the next one?`,`${cn(A)} at ${cn(H)}: what the game means for each side, and who we think wins it.`,`Week ${wk} turns on ${cn(A)} at ${cn(H)}. Our preview and our pick.`]),
    body:L.body,lay:L.lay,quotes,tids:[g.a,g.h],gid:g.id,
    fx:{a:g.a,h:g.h,gid:g.id,wk,wp:wpH,av,why,tape,form,st,race:race?race.map(id=>{const t=T(id);return [id,t.w,t.l];}):null,duel:duel?[duel[0].id,duel[1].id,pd(duel[0]),pd(duel[1]),wk1?1:0]:null,
      pick:[pkT.id,sa,sh],line:bk?[line,bk.tot,bk.ml]:null,wx:[wx.k,wx.t],rank:[C.rank[g.a],C.rank[g.h]],rec:[wk1?(gwLast(A)?`${gwLast(A).w}–${gwLast(A).l}`:''):recStr(A),wk1?(gwLast(H)?`${gwLast(H).w}–${gwLast(H).l}`:''):recStr(H)],
      div:H.conf===A.conf&&H.div===A.div?divName(H):'',top:top.k}});
}
/* weeks 2-15: chosen when the week before is written up, and set at the top of that week's Wire */
function gotwFeature(wk){
  if(G.user<0||wk<1||wk>G.sched.length)return null;gotwStore();
  const R0=(G.recaps||[])[(G.recaps||[]).length-1];if(!R0||R0.stories.some(x=>x.k==='gotw'&&x.wk===wk&&x.y===G.year))return null;
  const P=gotwPickWeek(wk);if(!P)return null;const st=gotwStory(wk,P);
  const ch=R0.stories.filter(x=>x.k==='choice');R0.stories=ch.concat([st],R0.stories.filter(x=>x.k!=='choice'));return st;
}
/* week 1: chosen at kickoff, shown with the cover and Gridiron IQ */
function gotwW1(){
  const S=gotwStore();if(S.s1&&S.s1.y===G.year)return S.s1;if(G.user<0||G.phase!=='regular'||G.week!==0)return null;
  const P=gotwPickWeek(1);if(!P)return null;S.s1=gotwStory(1,P);return S.s1;
}
/* the game a week's spotlight is on (week 1 is picked the moment anyone asks) */
function gotwOf(wk){const S=gotwStore();if(S.g[wk]==null&&wk===1&&G.phase==='regular'&&G.week===0&&G.user>=0)try{gotwW1();}catch(e){console.error(e);}return S.g[wk];}
/* ---- the pictures ---- */
const GW_IC={unb:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z"/>',rank:'<path d="M4 20V10h4v10M10 20V4h4v16M16 20v-7h4v7"/>',div:'<path d="M5 4h14v6l-7 10L5 10z"/><path d="M9 9h6"/>',
  stakes:'<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',cup:'<path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 20h8"/>',qb:'<ellipse cx="12" cy="12" rx="9" ry="5.5" transform="rotate(-35 12 12)"/><path d="M9.5 14.5l5-5M10.5 11l2.5 2.5M12 9.5l2.5 2.5"/>',
  fire:'<path d="M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-3 2-4 2-6 2 1 3 3 3 5 1-2 0-5 0-9z"/>',shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  coin:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 9.5c0-1.4 1.3-2 3-2s3 .7 3 2-1.4 1.8-3 2.5-3 1.1-3 2.5 1.3 2 3 2 3-.6 3-2"/>',again:'<path d="M4 12a8 8 0 0114-5l2-2v6h-6l2.2-2.2A5.5 5.5 0 006.5 12M20 12a8 8 0 01-14 5l-2 2v-6h6l-2.2 2.2A5.5 5.5 0 0017.5 12"/>',
  up:'<path d="M4 17l6-6 4 4 6-7"/><path d="M15 8h5v5"/>',star:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.4 6.6 19.4l1.3-6L3.4 9.3l6-.7z"/>'};
const gwIc=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${GW_IC[k]||GW_IC.star}</svg>`;
/* the wordmark: a ribbon with a star, in the league's red, white and blue */
function gwMark(cls){return uniqSVG(`<span class="gw-mark ${cls||''}"><svg viewBox="0 0 220 64" aria-label="Gridiron's Game of the Week"><defs><linearGradient id="gwr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#16306E"/><stop offset=".5" stop-color="#1D3E8A"/><stop offset="1" stop-color="#16306E"/></linearGradient><linearGradient id="gwd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#D6283E"/><stop offset="1" stop-color="#A4122A"/></linearGradient></defs>
  <path d="M8 18H212l-8 14 8 14H8l8-14z" fill="url(#gwd)"/><path d="M20 12H200V52H20z" fill="url(#gwr)" stroke="#FFFFFF" stroke-width="2.5"/>
  <path d="M110 2l3.4 7 7.6.9-5.6 5.2 1.5 7.5L110 18.8l-6.9 3.8 1.5-7.5L99 9.9l7.6-.9z" fill="#FFFFFF" stroke="#16306E" stroke-width="1.5"/>
  <text x="110" y="31" text-anchor="middle" style="font:800 8.5px var(--display);letter-spacing:.32em" fill="#C9D6F2">GRIDIRON'S</text>
  <text x="110" y="46" text-anchor="middle" textLength="160" lengthAdjust="spacingAndGlyphs" style="font:800 15px var(--display)" fill="#FFFFFF">GAME OF THE WEEK</text></svg></span>`);}
/* ---- Game of the Week covers: a rotating set of designs, dealt once a season so no two weeks in a row look alike ---- */
/* the designs in rotation: 2 ticket, 35 press credential, 40 parking pass, 41 pennants, 42 scarf, 43 fridge calendar,
   44 bumper sticker, 45 souvenir cup */
const GV_KEEP=[2,35,40,41,42,43,44,45],GV_N=GV_KEEP.length;
function gvDeck(y){const r=seeded(y*7919+313),d=GV_KEEP.slice();for(let i=d.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[d[i],d[j]]=[d[j],d[i]];}
  const prev=(()=>{const r0=seeded((y-1)*7919+313),p=GV_KEEP.slice();for(let i=p.length-1;i>0;i--){const j=Math.floor(r0()*(i+1));[p[i],p[j]]=[p[j],p[i]];}return p[14%GV_N];})();
  if(d[0]===prev){[d[0],d[1]]=[d[1],d[0]];}return d;}
const gvPick=(y,wk)=>gvDeck(y)[(wk-1)%GV_N];
/* ---- Game of the Week covers, full scenes drawn in one SVG (360 x 170; the story header crops ~7px top and bottom) ---- */
const gvL=(t,x,y,s,op)=>logoSVG(t).replace('<svg ',`<svg x="${x}" y="${y}" width="${s}" height="${s}"${op!=null?` opacity="${op}"`:''} `);
const gvEsc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
/* a line of display type that never runs past max (squeezes only when it has to) */
function gvT(str,x,y,fs,{max=0,w=800,ls=.04,fill='#FFFFFF',anchor='middle',cw=.6,extra=''}={}){
  const s=gvEsc(str),est=s.length*fs*(cw+ls);
  return `<text x="${x}" y="${y}" text-anchor="${anchor}"${max&&est>max?` textLength="${max}" lengthAdjust="spacingAndGlyphs"`:''} fill="${fill}" style="font:${w} ${fs}px var(--display);letter-spacing:${ls}em" ${extra}>${s}</text>`;}
const gvShade=(h,f)=>{const [r,g,b]=gwHex(h);const m=v=>Math.round(f<0?v*(1+f):v+(255-v)*f);return '#'+[m(r),m(g),m(b)].map(v=>v.toString(16).padStart(2,'0')).join('');};
const gvSvg=(cls,inner,st)=>uniqSVG(`<span class="sx gw-art gv2 ${cls}"${st?` style="${st}"`:''}><svg viewBox="0 0 360 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${inner}</svg></span>`);
function gvKick(F){const g=F.gid||0,hr=[1,1,4,4,8][g%5],mn=['00','05','25','30','20'][(g>>2)%5];return `${hr}:${mn} PM`;}

/* 35 — press credential: a laminated all-access pass hanging from a lanyard in both teams' colors */
function gvPass(F,A,H,ca,ch){
  const dk=(c,t)=>lumOf(c)<=.25?c:lumOf(t.color)<=.25?t.color:gvShade(c,-.6);ca=dk(ca,A);ch=dk(ch,H);
  const wk=F.wk,y=F.y||G.year,rs=seeded((F.gid||1)*53);let bars='';let bx=0;while(bx<54){const w=rs()<.5?1.2:rs()<.6?2.4:3.4;if(rs()<.75)bars+=`<rect x="${(234+bx).toFixed(1)}" y="128" width="${w}" height="16" fill="#10131A"/>`;bx+=w+1;}
  const fab='#3E4757',fd='#2C333F';
  const strap=(x0,c,dir)=>`<path d="M${x0} -6 L${x0+dir*8} -6 L${180+dir*5} 30 L${180+dir*-1} 30Z" fill="${c}"/><path d="M${x0+dir*1.5} -6 L${180+dir*1} 30" stroke="#FFFFFF" stroke-width="1" opacity=".35"/>`;
  return gvSvg('gv-pass',`<defs>
      <pattern id="gvpbg" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="${fab}"/><path d="M0 0 L5 5 M-1 4 L1 6 M4 -1 L6 1" stroke="#000" stroke-opacity=".14" stroke-width=".9"/><path d="M0 2.5 L2.5 5" stroke="#FFF" stroke-opacity=".05" stroke-width=".7"/></pattern>
      <radialGradient id="gvpfold" cx=".5" cy=".2" r=".9"><stop offset="0" stop-color="#FFF" stop-opacity=".08"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></radialGradient>
      <linearGradient id="gvlam" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".55"/><stop offset=".25" stop-color="#FFFFFF" stop-opacity="0"/><stop offset=".7" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#FFFFFF" stop-opacity=".18"/></linearGradient>
      <linearGradient id="gvhdr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${ca}"/><stop offset=".5" stop-color="${ca}"/><stop offset=".5" stop-color="${ch}"/><stop offset="1" stop-color="${ch}"/></linearGradient>
      </defs>
    <rect width="360" height="170" fill="url(#gvpbg)"/>
    <path d="M30 170 C60 120 50 70 80 30 M330 170 C300 120 310 70 280 30" fill="none" stroke="#000" stroke-opacity=".12" stroke-width="10"/>
    <path d="M118 -4 C150 18 165 26 180 30 C195 26 210 18 242 -4Z" fill="${fd}"/>
    <path d="M118 -4 C150 18 165 26 180 30 C195 26 210 18 242 -4" fill="none" stroke="#545E70" stroke-width="2"/>
    <path d="M180 30 V170" stroke="#1E232C" stroke-width="3"/><path d="M180 30 V170" stroke="#6B7586" stroke-width="1" stroke-dasharray="1.6 1.6"/>
    <rect x="176" y="30" width="8" height="12" rx="2" fill="#9AA3B1"/><rect x="177.5" y="40" width="5" height="9" rx="2" fill="#7D8694"/>
    <rect width="360" height="170" fill="url(#gvpfold)"/>
    ${strap(140,ca,1)}${strap(220,ch,-1)}
    <rect x="171" y="26" width="18" height="12" rx="2" fill="#B9C0CA" stroke="#5B6575" stroke-width="1.2"/><rect x="177" y="35" width="6" height="8" fill="#8B94A2"/>
    <g transform="rotate(-3 180 100)"><rect x="63" y="47" width="240" height="122" rx="9" fill="#000000" opacity=".35"/><rect x="61" y="44" width="240" height="122" rx="9" fill="#000000" opacity=".25"/>
      <rect x="60" y="40" width="240" height="122" rx="9" fill="#F7F8FA"/>
      <rect x="60" y="40" width="240" height="30" rx="9" fill="url(#gvhdr)"/><rect x="60" y="58" width="240" height="12" fill="url(#gvhdr)"/>
      <rect x="168" y="45" width="24" height="7" rx="3.5" fill="#F7F8FA" opacity=".9"/>
      ${gvT('ALL ACCESS',180,66,11,{ls:.34,w:900,fill:'#FFFFFF'})}
            <rect x="70" y="76" width="46" height="46" rx="4" fill="${ca}"/>${gvL(A,73,79,40)}
      <rect x="70" y="76" width="46" height="46" rx="4" fill="none" stroke="#10131A" stroke-width="1"/>
      <rect x="244" y="76" width="46" height="46" rx="4" fill="${ch}"/>${gvL(H,247,79,40)}
      <rect x="244" y="76" width="46" height="46" rx="4" fill="none" stroke="#10131A" stroke-width="1"/>
      ${gvT("GRIDIRON'S GAME OF THE WEEK",180,86,7,{ls:.18,w:800,fill:'#B3122E',max:118})}
      ${gvT(`${A.abbr} AT ${H.abbr}`,180,107,19,{ls:.06,w:900,fill:'#10131A',max:118})}
      ${gvT(`WEEK ${wk} · ${y}`,180,119,7.5,{ls:.2,w:700,fill:'#5A6575'})}
      <line x1="70" y1="128" x2="226" y2="128" stroke="#D5DAE2" stroke-width="1"/>
      ${gvT('MEDIA · FIELD LEVEL',72,140,7.5,{anchor:'start',ls:.16,w:800,fill:'#10131A'})}
      ${gvT(`NO. ${String((F.gid||0)*37%9000+1000)}`,72,151,7,{anchor:'start',ls:.16,w:700,fill:'#5A6575'})}
      <rect x="190" y="133" width="30" height="14" rx="2" fill="#B3122E"/>${gvT(H.abbr,205,143.5,8,{ls:.08,w:900})}
      ${bars}
      <rect x="60" y="40" width="240" height="122" rx="9" fill="url(#gvlam)"/>
      <rect x="60.5" y="40.5" width="239" height="121" rx="8.5" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".6"/></g>`);}

/* fan memorabilia covers: things a fan would actually carry into the stadium or pin to a bedroom wall */
const gvDk=(c,t,l=.3)=>lumOf(c)<=l?c:lumOf(t.color)<=l?t.color:gvShade(c,-.55);
const gvInk=c=>lumOf(c)>.42?'#14161C':'#FFFFFF';

/* 40 — game-day parking pass: a hang tag lying on the lot, stall lines underneath */
function gvParking(F,A,H,ca,ch){
  ch=gvDk(ch,H);
  const wk=F.wk,y=F.y||G.year,g=F.gid||3,lot='ABCDEFGHJKLM'[(g*5)%12],no=String(10000+(g*4241)%90000);
  const P='M30 30 H314 a10 10 0 0 1 10 10 V138 a10 10 0 0 1 -10 10 H30 a10 10 0 0 1 -10 -10 V40 a10 10 0 0 1 10 -10 Z';
  return gvSvg('gv-park',`<defs>
      <pattern id="gvasf" width="23" height="19" patternUnits="userSpaceOnUse"><rect width="23" height="19" fill="#24272D"/><circle cx="3" cy="4" r=".9" fill="#3A3E46"/><circle cx="14" cy="2" r=".7" fill="#191B20"/><circle cx="9" cy="11" r="1.1" fill="#33373E"/><circle cx="19" cy="9" r=".8" fill="#3E424A"/><circle cx="5" cy="16" r=".7" fill="#18191E"/><circle cx="17" cy="16" r="1" fill="#30343B"/></pattern>
      <clipPath id="gvpkc"><path d="${P}"/></clipPath>
      <linearGradient id="gvpksh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".4"/><stop offset=".3" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs>
    <rect width="360" height="170" fill="url(#gvasf)"/>
    <path d="M-20 170 L70 -10 M150 180 L240 -10 M320 180 L400 10" stroke="#E2B53A" stroke-width="7" opacity=".85"/>
    <g transform="rotate(-3 172 89)">
      <path d="${P}" fill="#000" opacity=".45" transform="translate(4 6)"/>
      <path d="${P}" fill="#F4F5F0"/>
      <g clip-path="url(#gvpkc)">
        <rect x="20" y="30" width="96" height="118" fill="${ch}"/>
        <rect x="116" y="30" width="208" height="24" fill="#14161C"/>
        <rect x="116" y="134" width="208" height="14" fill="#14161C"/>
        <rect x="20" y="30" width="304" height="118" fill="url(#gvpksh)"/></g>
      <rect x="64.5" y="27" width="7" height="20" fill="#24272D"/><circle cx="68" cy="47" r="7.5" fill="#24272D"/>
      <rect x="36" y="64" width="64" height="58" rx="10" fill="none" stroke="#FFFFFF" stroke-width="4"/>
      ${gvT('P',68,113,52,{w:900,ls:0})}
      ${gvT(`LOT ${lot}`,68,139,11,{w:900,ls:.24})}
      ${gvT('GAME DAY PARKING',220,46,11,{w:900,ls:.26,max:190})}
      ${gvT("GRIDIRON'S GAME OF THE WEEK",220,68,7.5,{w:800,ls:.2,fill:'#B3122E',max:190})}
      ${gvL(A,134,72,38)}${gvL(H,268,72,38)}
      ${gvT(`${A.abbr} AT ${H.abbr}`,220,96,14,{w:900,ls:.06,fill:'#14161C',max:80})}
      <line x1="128" y1="116" x2="312" y2="116" stroke="#14161C" stroke-width=".8" opacity=".35"/>
      ${gvT(`VALID WEEK ${wk} · ${y} · ${gvKick(F)}`,128,127,6.5,{anchor:'start',w:800,ls:.14,fill:'#4A4F59',max:124})}
      ${gvT(`NO. ${no}`,312,127,6.5,{anchor:'end',w:800,ls:.14,fill:'#4A4F59'})}
      ${gvT('TAILGATING PERMITTED · HANG FROM MIRROR',220,143.5,6.2,{w:900,ls:.16,fill:'#FFFFFF',max:184})}
    </g>`);}

/* a felt championship banner on a dowel, gold cord and tassels, fringe along the point */
function gvBanner(wk){
  const x0=286,x1=342,cx=(x0+x1)/2,yT=22,yS=126,yP=146,B=`M${x0} ${yT} H${x1} V${yS} L${cx} ${yP} L${x0} ${yS}Z`;
  const fr=[];for(let k=0;k<=12;k++){const t=k/12;fr.push([x0+(cx-x0)*t,yS+(yP-yS)*t],[x1-(x1-cx)*t,yS+(yP-yS)*t]);}
  const tassel=x=>`<path d="M${x} 20 V27" stroke="#C9A13B" stroke-width="1.2"/><rect x="${x-2.6}" y="26" width="5.2" height="4" rx="1.6" fill="#E3BC4E"/>${[-2,-1,0,1,2].map(d=>`<path d="M${x+d*.9} 30 L${x+d*1.4} 44" stroke="${d%2?'#C9A13B':'#E9C766'}" stroke-width="1"/>`).join('')}`;
  return `<defs><linearGradient id="gvfelt" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#0F2352"/><stop offset=".3" stop-color="#1B3A80"/><stop offset=".55" stop-color="#16306E"/><stop offset="1" stop-color="#0D1E47"/></linearGradient>
      <linearGradient id="gvfeltr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8E0F22"/><stop offset=".3" stop-color="#C21A33"/><stop offset="1" stop-color="#8A0E20"/></linearGradient></defs>
    <path d="M${cx} 3 L${x0-8} 18 M${cx} 3 L${x1+8} 18" stroke="#D8B24A" stroke-width="1.4"/><circle cx="${cx}" cy="3" r="2.6" fill="#A5A7AD"/>
    <path d="${B}" fill="#000" opacity=".35" transform="translate(3 4)"/>
    <path d="${B}" fill="url(#gvfelt)"/>
    <rect x="${x0}" y="${yT}" width="${x1-x0}" height="22" fill="url(#gvfeltr)"/>
    <rect x="${x0}" y="${yT}" width="${x1-x0}" height="5" fill="#000" opacity=".25"/>
    <path d="M${x0+4} ${yT+26} H${x1-4} V${yS-2} L${cx} ${yP-6} L${x0+4} ${yS-2}Z" fill="none" stroke="#E3BC4E" stroke-width="1" stroke-dasharray="2.4 1.6"/>
    <path d="M${x0+4} ${yT+6} H${x1-4}" stroke="#E3BC4E" stroke-width=".8" stroke-dasharray="2 1.4" opacity=".8"/>
    ${gvT(`WEEK ${wk}`,cx,yT+17,8,{w:900,ls:.22,fill:'#F4D46A'})}
    ${gvT("GRIDIRON'S",cx,yT+38,7.4,{w:900,ls:.12,max:48})}
    ${gvT('GAME',cx,yT+56,15,{w:900,ls:.04,max:48})}
    ${gvT('OF THE',cx,yT+68,7.4,{w:900,ls:.2,max:48})}
    ${gvT('WEEK',cx,yT+85,15,{w:900,ls:.04,max:48})}
    <path d="M${cx} ${yT+92} l2.6 5.4 5.9 .8 -4.3 4.1 1 5.8 -5.2 -2.8 -5.2 2.8 1 -5.8 -4.3 -4.1 5.9 -.8Z" fill="#E3BC4E"/>
    ${fr.map(([x,y])=>`<path d="M${x.toFixed(1)} ${y.toFixed(1)} l0 5" stroke="#E3BC4E" stroke-width="1.3"/>`).join('')}
    <rect x="${x0-10}" y="16" width="${x1-x0+20}" height="6" rx="3" fill="#7A5631"/><rect x="${x0-10}" y="16.8" width="${x1-x0+20}" height="1.6" rx=".8" fill="#A47B4A"/>
    <circle cx="${x0-11}" cy="19" r="3.8" fill="#C9A13B"/><circle cx="${x1+11}" cy="19" r="3.8" fill="#C9A13B"/>
    ${tassel(x0-4)}${tassel(x1+4)}`;}

/* 41 — felt pennants pinned to a bedroom wall, with a pinback button */
function gvPennant(F,A,H,ca,ch){
  const wk=F.wk;
  const pen=(t,c,x0,y0,len,ht,rot)=>{const ink=gvInk(c),trim=t.c2&&gwDist(t.c2,c)>=90?t.c2:ink,cy=y0+ht/2,tip=x0+len;
    return `<g transform="rotate(${rot} ${x0} ${cy})">
      <path d="M${x0+3} ${y0+4} L${tip+3} ${cy+4} L${x0+3} ${y0+ht+4}Z" fill="#000" opacity=".35"/>
      <path d="M${x0} ${y0} L${tip} ${cy} L${x0} ${y0+ht}Z" fill="${c}"/>
      <path d="M${x0+20} ${y0+4.5} L${tip-14} ${cy} L${x0+20} ${y0+ht-4.5}" fill="none" stroke="${trim}" stroke-width="1.6" opacity=".9"/>
      <rect x="${x0-14}" y="${y0-2}" width="16" height="${ht+4}" rx="2" fill="#F3EEE2"/>
      <path d="M${x0-2} ${y0+1} V${y0+ht-1}" stroke="#B7AE98" stroke-width=".9" stroke-dasharray="2.5 2"/>
      <circle cx="${x0-6}" cy="${y0+7}" r="4" fill="#C9302C"/><circle cx="${x0-7}" cy="${y0+6}" r="1.4" fill="#FFFFFF" opacity=".7"/>
      <circle cx="${x0+28}" cy="${cy}" r="${ht*.36}" fill="${trim}"/>${gvL(t,x0+28-ht*.3,cy-ht*.3,ht*.6)}
      ${gvT(t.city.toUpperCase(),x0+56,cy+ht*.11,ht*.3,{anchor:'start',w:900,ls:.06,fill:trim,max:len*.4})}</g>`;};
  return gvSvg('gv-pen',`<defs><pattern id="gvwood" width="30" height="170" patternUnits="userSpaceOnUse"><rect width="30" height="170" fill="#4A3527"/><rect width="1.4" height="170" fill="#2E2018"/><path d="M9 0 C11 50 7 90 10 170 M20 0 C18 60 22 110 19 170" stroke="#3E2C20" stroke-width="1.2" fill="none"/></pattern>
      <radialGradient id="gvlamp" cx=".45" cy=".35" r=".8"><stop offset="0" stop-color="#FFE3B0" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient></defs>
    <rect width="360" height="170" fill="url(#gvwood)"/><rect width="360" height="170" fill="url(#gvlamp)"/>
    ${pen(A,ca,34,22,232,62,-4)}
    ${pen(H,ch,34,92,232,62,3)}
    ${gvBanner(wk)}`);}

/* 5×7 letters for knit lettering: each row is five stitches, 1 = contrast yarn */
const GV_PX={A:'01110,10001,10001,11111,10001,10001,10001',B:'11110,10001,10001,11110,10001,10001,11110',C:'01111,10000,10000,10000,10000,10000,01111',D:'11110,10001,10001,10001,10001,10001,11110',E:'11111,10000,10000,11110,10000,10000,11111',F:'11111,10000,10000,11110,10000,10000,10000',G:'01111,10000,10000,10011,10001,10001,01111',H:'10001,10001,10001,11111,10001,10001,10001',I:'11111,00100,00100,00100,00100,00100,11111',J:'00111,00010,00010,00010,00010,10010,01100',K:'10001,10010,10100,11000,10100,10010,10001',L:'10000,10000,10000,10000,10000,10000,11111',M:'10001,11011,10101,10101,10001,10001,10001',N:'10001,11001,10101,10011,10001,10001,10001',O:'01110,10001,10001,10001,10001,10001,01110',P:'11110,10001,10001,11110,10000,10000,10000',Q:'01110,10001,10001,10001,10101,10010,01101',R:'11110,10001,10001,11110,10100,10010,10001',S:'01111,10000,10000,01110,00001,00001,11110',T:'11111,00100,00100,00100,00100,00100,00100',U:'10001,10001,10001,10001,10001,10001,01110',V:'10001,10001,10001,10001,10001,01010,00100',W:'10001,10001,10001,10101,10101,10101,01010',X:'10001,10001,01010,00100,01010,10001,10001',Y:'10001,10001,01010,00100,00100,00100,00100',Z:'11111,00001,00010,00100,01000,10000,11111'};
const gvKnitTxt=(str,x,y,c,cell)=>{let o='',cx=x;for(const ch of String(str).toUpperCase()){const g=GV_PX[ch];if(g){g.split(',').forEach((row,ry)=>[...row].forEach((b,rx)=>{if(b==='1')o+=`<rect x="${(cx+rx*cell).toFixed(2)}" y="${(y+ry*cell).toFixed(2)}" width="${cell}" height="${cell}" fill="${c}"/>`;}));}cx+=6*cell;}return o;};
const gvKnitW=(str,cell)=>String(str).length*6*cell-cell;

/* 42 — a half-and-half fan scarf still on the needles: one team finished, the other being knit */
function gvScarf(F,A,H,ca,ch){
  const wk=F.wk,y=F.y||G.year,C=4;
  const ia=gvInk(ca),ih=gvInk(ch),ta=A.c2&&gwDist(A.c2,ca)>=90?A.c2:ia,th=H.c2&&gwDist(H.c2,ch)>=90?H.c2:ih;
  const X0=34,XM=162,X1=290,Y0=62,Y1=118,mid=(Y0+Y1)/2,wA=gvKnitW(A.abbr,C);
  const patch=(t,x)=>`<rect x="${x}" y="${mid-17}" width="34" height="34" rx="5" fill="#F4F1E8"/><rect x="${x+2.5}" y="${mid-14.5}" width="29" height="29" rx="3.5" fill="none" stroke="#B7AE98" stroke-width=".8" stroke-dasharray="2 1.6"/>${gvL(t,x+4,mid-13,26)}`;
  const fringe=[...Array(9)].map((_,i)=>{const yy=Y0+3+i*6.4,len=13+((i*5)%4);return `<path d="M${X0+1} ${yy} q${-len*.5} ${i%2?1.6:-1.6} ${-len} ${(i%3)-1}" stroke="${i%2?ca:ta}" stroke-width="3" stroke-linecap="round" fill="none"/>`;}).join('');
  const live=[...Array(14)].map((_,i)=>`<path d="M${X1-3} ${Y0+i*C+.4} q5 ${C/2} 0 ${C-.8}" fill="none" stroke="${ch}" stroke-width="2.2"/>`).join('');
  const ball=(cx,cy,r,c)=>{const d=gvShade(c,-.28),l=gvShade(c,.22);return `<circle cx="${cx+2}" cy="${cy+4}" r="${r}" fill="#000" opacity=".3"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="${c}"/>
      ${[0,1,2,3,4].map(k=>`<path d="M${cx-r*.92} ${cy-r*.3+k*r*.17} Q${cx} ${cy-r*.95+k*r*.38} ${cx+r*.92} ${cy-r*.1+k*r*.12}" fill="none" stroke="${k%2?d:l}" stroke-width="1.5" opacity=".8"/>`).join('')}
      ${[0,1,2].map(k=>`<path d="M${cx-r*.5+k*r*.22} ${cy-r*.85} Q${cx+r*.2} ${cy} ${cx-r*.1+k*r*.3} ${cy+r*.9}" fill="none" stroke="${d}" stroke-width="1.3" opacity=".6"/>`).join('')}`;};
  return gvSvg('gv-scarf',`<defs>
      <pattern id="gvwd" width="44" height="44" patternUnits="userSpaceOnUse"><rect width="44" height="44" fill="#4A5260"/><rect y="14" width="44" height="12" fill="#3C434F" opacity=".9"/><rect x="14" width="12" height="44" fill="#3C434F" opacity=".7"/><rect y="34" width="44" height="2" fill="#8C8070" opacity=".7"/><rect x="34" width="2" height="44" fill="#8C8070" opacity=".6"/><path d="M0 0 L44 44 M-22 22 L22 66 M22 -22 L66 22" stroke="#FFF" stroke-opacity=".04" stroke-width="3"/></pattern>
      <radialGradient id="gvlmp" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#FFD9A0" stop-opacity=".2"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></radialGradient>
      <pattern id="gvst" width="${C}" height="${C}" patternUnits="userSpaceOnUse"><path d="M.5 .3 Q1 ${C-.6} ${C/2} ${C-.2} M${C-.5} .3 Q${C-1} ${C-.6} ${C/2} ${C-.2}" fill="none" stroke="#000" stroke-opacity=".28" stroke-width=".8"/><path d="M.9 .4 Q1.3 ${C-1.4} ${C/2-.3} ${C-.9}" fill="none" stroke="#FFF" stroke-opacity=".18" stroke-width=".55"/></pattern>
      <linearGradient id="gvscsh" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF" stop-opacity=".14"/><stop offset=".5" stop-color="#FFF" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs>
    <rect width="360" height="170" fill="url(#gvwd)"/><rect width="360" height="170" fill="url(#gvlmp)"/>
    <g transform="rotate(-5 84 28)">
      <rect x="20" y="6" width="134" height="44" fill="#000" opacity=".3" transform="translate(2 3)"/>
      <rect x="20" y="6" width="134" height="44" fill="#F3EEE2"/>
      ${gvT('KNITTING PATTERN · NO. '+wk,28,17,5.6,{anchor:'start',w:800,ls:.18,fill:'#8A7E66'})}
      ${gvT("GRIDIRON'S GAME OF THE WEEK",28,30,8,{anchor:'start',w:900,ls:.06,fill:'#16306E',max:118})}
      ${gvT(`${A.abbr} AT ${H.abbr} · WEEK ${wk} · ${y}`,28,42,6,{anchor:'start',w:800,ls:.14,fill:'#B3122E',max:118})}</g>
    ${ball(60,150,15,ca)}<path d="M74 146 Q90 140 96 152" fill="none" stroke="${ca}" stroke-width="1.6"/>
    <path d="M${X1} ${mid+10} C306 120 300 140 312 144" fill="none" stroke="${ch}" stroke-width="2"/>
    ${ball(326,140,22,ch)}
    <g transform="rotate(-4 180 90)">
      <rect x="${X0+3}" y="${Y0+4}" width="${X1-X0}" height="${Y1-Y0}" fill="#000" opacity=".35"/>
      ${fringe}
      <rect x="${X0}" y="${Y0}" width="${XM-X0}" height="${Y1-Y0}" fill="${ca}"/><rect x="${XM}" y="${Y0}" width="${X1-XM}" height="${Y1-Y0}" fill="${ch}"/>
      <rect x="${X0}" y="${Y0+C}" width="${XM-X0}" height="${C}" fill="${ta}"/><rect x="${X0}" y="${Y1-2*C}" width="${XM-X0}" height="${C}" fill="${ta}"/>
      <rect x="${XM}" y="${Y0+C}" width="${X1-XM}" height="${C}" fill="${th}"/><rect x="${XM}" y="${Y1-2*C}" width="${X1-XM}" height="${C}" fill="${th}"/>
      ${gvKnitTxt(A.abbr,XM-12-wA,mid-14,ta,C)}${gvKnitTxt(H.abbr,XM+12,mid-14,th,C)}
      <rect x="${X0}" y="${Y0}" width="${X1-X0}" height="${Y1-Y0}" fill="url(#gvst)"/>
      <rect x="${X0}" y="${Y0}" width="${X1-X0}" height="${Y1-Y0}" fill="url(#gvscsh)"/>
      ${patch(A,X0+4)}${patch(H,X1-40)}
      <path d="M${X1+1} ${Y0-16} L${X1-2} ${Y1+20}" stroke="#C9A46A" stroke-width="3" stroke-linecap="round"/><circle cx="${X1+1.2}" cy="${Y0-18}" r="4" fill="#8E6A3A"/>
      ${live}
      <path d="M${X1+1.5} ${Y0-14} L${X1-1.5} ${Y1+18}" stroke="#FFF" stroke-opacity=".35" stroke-width=".8"/></g>`);}

/* game-day snacks on the table around the ticket, seen from above */
function gvSnacks(g){
  const r=seeded(g*13+7),px=6,py=172,pop=[];for(let i=0;i<46;i++){const a=r()*Math.PI*2,d=Math.sqrt(r())*38;pop.push([px+Math.cos(a)*d,py+Math.sin(a)*d,3+r()*2.6]);}
  const f=v=>+v.toFixed(1),kern=(x,y,s)=>`<circle cx="${x}" cy="${y}" r="${s}" fill="#FBF3DC"/><circle cx="${f(x+s*.35)}" cy="${f(y-s*.2)}" r="${f(s*.55)}" fill="#FFFDF5"/><circle cx="${f(x-s*.4)}" cy="${f(y+s*.35)}" r="${f(s*.35)}" fill="#E9C46A"/>`;
  return `<g transform="rotate(14 330 16)"><rect x="288" y="-6" width="90" height="38" rx="3" fill="#000" opacity=".3" transform="translate(2 3)"/><rect x="288" y="-6" width="90" height="38" rx="3" fill="url(#gvchk)"/>
      <rect x="294" y="0" width="78" height="26" rx="13" fill="#D9A05B"/><rect x="290" y="7" width="86" height="12" rx="6" fill="#A8432C"/><rect x="292" y="8.5" width="80" height="3" rx="1.5" fill="#C9634A" opacity=".7"/>
      <path d="M296 13 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3 l5 -3 l5 3" fill="none" stroke="#F2C230" stroke-width="2" stroke-linejoin="round"/></g>
    <circle cx="${px}" cy="${py}" r="50" fill="#000" opacity=".3" transform="translate(3 -2)"/>
    ${[...Array(20)].map((_,i)=>{const a0=i/20*Math.PI*2,a1=(i+1)/20*Math.PI*2,R=50;return `<path d="M${px} ${py} L${(px+Math.cos(a0)*R).toFixed(1)} ${(py+Math.sin(a0)*R).toFixed(1)} A${R} ${R} 0 0 1 ${(px+Math.cos(a1)*R).toFixed(1)} ${(py+Math.sin(a1)*R).toFixed(1)}Z" fill="${i%2?'#FFFFFF':'#D2232A'}"/>`;}).join('')}
    <circle cx="${px}" cy="${py}" r="43" fill="#F2E3B5"/>
    ${pop.map(([x,y,s])=>kern(+x.toFixed(1),+y.toFixed(1),+s.toFixed(1))).join('')}
    ${kern(70,154,3.2)}${kern(52,108,2.8)}`;}

/* 43 — a wall calendar on the fridge, game day circled in marker */
function gvFridge(F,A,H,ca,ch){
  const wk=F.wk,y=F.y||G.year;
  /* game day: the Sunday of that week, counting from the first Sunday after Labor Day */
  const d0=new Date(y,8,1);while(d0.getDay()!==1)d0.setDate(d0.getDate()+1);d0.setDate(d0.getDate()+6+(wk-1)*7);
  const mo=d0.getMonth(),day=d0.getDate(),first=new Date(d0.getFullYear(),mo,1).getDay(),dim=new Date(d0.getFullYear(),mo+1,0).getDate();
  const MN=['JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'][mo];
  const X=44,Y=40,cw=26,rows=Math.ceil((first+dim)/7),rH=Math.min(22,112/rows);
  let cells='';for(let d=1;d<=dim;d++){const k=first+d-1,c=k%7,r=Math.floor(k/7),cx=X+c*cw,cy=Y+12+r*rH;
    cells+=`<text x="${cx+2.5}" y="${cy+6.5}" style="font:700 5.6px var(--display)" fill="${c===0?'#B3122E':'#4A4F59'}">${d}</text>`;
    if(d===day)cells+=`${gvL(A,cx+2,cy+7.5,10)}${gvL(H,cx+13.5,cy+7.5,10)}<ellipse cx="${cx+cw/2}" cy="${cy+rH/2}" rx="${cw*.56}" ry="${rH*.58}" fill="none" stroke="#D2232A" stroke-width="2" transform="rotate(-8 ${cx+cw/2} ${cy+rH/2})"/>`;}
  const grid=[...Array(8)].map((_,i)=>`<line x1="${X+i*cw}" y1="${Y+12}" x2="${X+i*cw}" y2="${Y+12+rows*rH}" stroke="#D6D2C6" stroke-width=".7"/>`).join('')+[...Array(rows+1)].map((_,i)=>`<line x1="${X}" y1="${Y+12+i*rH}" x2="${X+7*cw}" y2="${Y+12+i*rH}" stroke="#D6D2C6" stroke-width=".7"/>`).join('');
  const mag=(t,cx,cy,r)=>`<circle cx="${cx+1.5}" cy="${cy+2.5}" r="${r}" fill="#000" opacity=".3"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="#F7F7F5"/>${gvL(t,cx-r*.78,cy-r*.78,r*1.56)}<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".7"/>`;
  return gvSvg('gv-fridge',`<defs>
      <linearGradient id="gvfr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C9CED4"/><stop offset=".45" stop-color="#E9ECEF"/><stop offset="1" stop-color="#B9BFC7"/></linearGradient>
      <pattern id="gvbr" width="360" height="3" patternUnits="userSpaceOnUse"><rect width="360" height="1" fill="#FFFFFF" opacity=".25"/></pattern></defs>
    <rect width="360" height="170" fill="url(#gvfr)"/><rect width="360" height="170" fill="url(#gvbr)"/>
    <rect x="342" y="-4" width="10" height="178" rx="5" fill="#9AA1AA"/><rect x="344" y="-4" width="3" height="178" fill="#FFFFFF" opacity=".5"/>
    <g transform="rotate(-2.5 135 88)">
      <rect x="${X-10+3}" y="${Y-28+4}" width="${7*cw+20}" height="${rows*rH+48}" fill="#000" opacity=".22"/>
      <rect x="${X-10}" y="${Y-28}" width="${7*cw+20}" height="${rows*rH+48}" fill="#FBFAF6"/>
      <rect x="${X-10}" y="${Y-28}" width="${7*cw+20}" height="26" fill="${ch}"/>
      ${gvT(`${MN} ${d0.getFullYear()}`,X+3.5*cw,Y-10.5,10,{w:900,ls:.24,fill:gvInk(ch)})}
      ${['S','M','T','W','T','F','S'].map((l,i)=>gvT(l,X+i*cw+cw/2,Y+7,5.5,{w:900,ls:.1,fill:i?'#7A7F89':'#B3122E'})).join('')}
      ${grid}${cells}</g>
    ${mag(A,62,16,10)}${mag(H,212,13,10)}
    <g transform="rotate(5 290 70)">
      <rect x="252" y="26" width="80" height="80" fill="#000" opacity=".2" transform="translate(2 3)"/>
      <rect x="252" y="26" width="80" height="80" fill="#FFE27A"/><rect x="252" y="26" width="80" height="12" fill="#F5D45C"/>
      ${gvT("GRIDIRON'S",292,54,8,{w:900,ls:.1,fill:'#16306E'})}
      ${gvT('GAME OF',292,68,11,{w:900,ls:.04,fill:'#16306E'})}
      ${gvT('THE WEEK!',292,81,11,{w:900,ls:.04,fill:'#16306E'})}
      <path d="M262 89 Q292 84 322 89" fill="none" stroke="#D2232A" stroke-width="1.6"/>
      ${gvT(`${A.abbr} AT ${H.abbr} · ${gvKick(F)}`,292,99,6,{w:800,ls:.12,fill:'#B3122E',max:68})}</g>
    <circle cx="292" cy="22" r="6" fill="#D2232A"/><circle cx="290.5" cy="20.5" r="2" fill="#FFFFFF" opacity=".5"/>`);}

/* 44 — a bumper sticker on glossy car paint, one tail light at the edge */
function gvBumper(F,A,H,ca,ch){
  const wk=F.wk,g=F.gid||1,paint=['#8C1F28','#1F3A5F','#4F5864','#1F4A3A','#2B2B30'][g%5],pd=gvShade(paint,-.45),pl=gvShade(paint,.28);
  const SX=40,SY=74,SW=280,SH=74,NW=92;
  const S=`M${SX+8} ${SY} H${SX+SW-8} a8 8 0 0 1 8 8 V${SY+SH-14} L${SX+SW-14} ${SY+SH} H${SX+8} a8 8 0 0 1 -8 -8 V${SY+8} a8 8 0 0 1 8 -8Z`;
  const rx=SX+NW,rw=SW-NW,mid=rx+rw/2;
  return gvSvg('gv-bump',`<defs>
      <linearGradient id="gvcar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${pl}"/><stop offset=".35" stop-color="${paint}"/><stop offset="1" stop-color="${pd}"/></linearGradient>
      <linearGradient id="gvrefl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFF" stop-opacity="0"/><stop offset=".5" stop-color="#FFF" stop-opacity=".16"/><stop offset="1" stop-color="#FFF" stop-opacity="0"/></linearGradient>
      <linearGradient id="gvlens" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6E0B12"/><stop offset=".5" stop-color="#C21824"/><stop offset="1" stop-color="#7A0D15"/></linearGradient>
      <linearGradient id="gvstk" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF" stop-opacity=".45"/><stop offset=".22" stop-color="#FFF" stop-opacity="0"/><stop offset=".8" stop-color="#FFF" stop-opacity="0"/><stop offset="1" stop-color="#FFF" stop-opacity=".12"/></linearGradient>
      <clipPath id="gvstkc"><path d="${S}"/></clipPath></defs>
    <rect width="360" height="170" fill="url(#gvcar)"/>
    <path d="M-10 0 L60 0 L-10 120Z M130 0 L230 0 L60 170 L-20 170Z" fill="url(#gvrefl)"/>
    <path d="M-10 46 C100 38 260 38 370 46" fill="none" stroke="${pd}" stroke-width="2.4"/>
    <path d="M-10 48.5 C100 40.5 260 40.5 370 48.5" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".25"/>
    <path d="M300 -4 H372 V40 Q330 44 300 36Z" fill="#1A0306"/><path d="M304 0 H372 V35 Q332 39 304 32Z" fill="url(#gvlens)"/>
    ${[0,1,2,3].map(i=>`<path d="M${312+i*14} 3 V30" stroke="#FFFFFF" stroke-opacity=".14" stroke-width="5"/>`).join('')}
    <path d="M308 4 H372" stroke="#FFFFFF" stroke-opacity=".35" stroke-width="1.4"/>
    <path d="M-10 160 C100 154 260 154 370 160 V170 H-10Z" fill="${pd}"/>
    <g transform="rotate(-2 180 111)">
      <path d="${S}" fill="#000" opacity=".35" transform="translate(2 3)"/>
      <path d="${S}" fill="#FFFFFF"/>
      <g clip-path="url(#gvstkc)">
        <rect x="${SX}" y="${SY}" width="${NW}" height="${SH}" fill="#16306E"/>
        <rect x="${SX+NW-4}" y="${SY}" width="4" height="${SH}" fill="#B3122E"/>
        ${gvT('★ ★ ★',SX+NW/2-2,SY+18,7,{w:900,ls:.2,fill:'#F2C230'})}
        ${gvT("GRIDIRON'S",SX+NW/2-2,SY+33,8,{w:900,ls:.12})}
        ${gvT('GAME OF',SX+NW/2-2,SY+48,13,{w:900,ls:.02,max:76})}
        ${gvT('THE WEEK',SX+NW/2-2,SY+62,13,{w:900,ls:.02,max:76})}
        ${gvL(A,rx+10,SY+9,36)}${gvL(H,rx+rw-46,SY+9,36)}
        ${gvT(A.abbr,mid-10,SY+35,17,{anchor:'end',w:900,ls:.02,fill:'#14161C'})}
        ${gvT('AT',mid,SY+33,7,{w:900,ls:.06,fill:'#B3122E'})}
        ${gvT(H.abbr,mid+10,SY+35,17,{anchor:'start',w:900,ls:.02,fill:'#14161C'})}
        <path d="M${rx+12} ${SY+52} H${SX+SW-12}" stroke="#E2E4E8" stroke-width="1"/>
        ${gvT(`WEEK ${wk} · KICKOFF ${gvKick(F)} · ${H.city.toUpperCase()}`,mid,SY+64,6,{w:800,ls:.16,fill:'#B3122E',max:rw-24})}
        <rect x="${SX}" y="${SY}" width="${SW}" height="${SH}" fill="url(#gvstk)"/></g>
      <path d="${S}" fill="none" stroke="#FFFFFF" stroke-width="2.4" opacity=".9"/>
      <path d="M${SX+SW} ${SY+SH-14} L${SX+SW-14} ${SY+SH} L${SX+SW-11} ${SY+SH-11}Z" fill="#DEDFDB"/>
      <path d="M${SX+SW-14} ${SY+SH} L${SX+SW} ${SY+SH-14}" stroke="#BDBEB8" stroke-width=".8"/>
      <circle cx="${SX+150}" cy="${SY+12}" r="1.4" fill="#FFFFFF" opacity=".8"/><circle cx="${SX+210}" cy="${SY+60}" r="1" fill="#FFFFFF" opacity=".7"/></g>`);}

/* 45 — a souvenir cup in the holder on the seat back in front, looking down the rows to the field */
function gvCup(F,A,H,ca,ch){
  const wk=F.wk,y=F.y||G.year,seat=gvDk(ch,H,.22),sl=gvShade(seat,.22),sd=gvShade(seat,-.35);
  const back=(x,yy,w,h)=>{const r=w*.2;return `<rect x="${x+1.5}" y="${yy+3}" width="${w}" height="${h}" rx="${r}" fill="#000" opacity=".35"/>
      <rect x="${x}" y="${yy}" width="${w}" height="${h}" rx="${r}" fill="url(#gvsb)"/>
      <rect x="${x+w*.1}" y="${yy+h*.16}" width="${w*.8}" height="${h*.9}" rx="${r*.7}" fill="none" stroke="${sd}" stroke-width="${Math.max(.8,w*.025)}" opacity=".7"/>
      <path d="M${x+r} ${yy+1.2} H${x+w-r}" stroke="#FFFFFF" stroke-opacity=".3" stroke-width="${Math.max(.8,w*.02)}"/>
`;};
  const L=134,R=226,T=22,rc=124,B=rc+8,bl=L+(R-L)*.1,br=R-(R-L)*.1;
  const cupP=`M${L} ${T} H${R} L${br} ${B} H${bl}Z`;
  return gvSvg('gv-cup',`<defs>
      <linearGradient id="gvfld" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2E7A3D"/><stop offset="1" stop-color="#3E9150"/></linearGradient>
      <linearGradient id="gvsb" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sl}"/><stop offset=".4" stop-color="${seat}"/><stop offset="1" stop-color="${sd}"/></linearGradient>
      <clipPath id="gvcupc"><path d="${cupP}"/></clipPath>
      <linearGradient id="gvcsh" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".28"/><stop offset=".25" stop-color="#FFF" stop-opacity=".22"/><stop offset=".45" stop-color="#FFF" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient></defs>
    <rect width="360" height="60" fill="url(#gvfld)"/>
    ${[0,1,2,3,4,5,6,7,8].map(i=>`<path d="M${-60+i*60} 60 L${-10+i*48} 0 L${14+i*48} 0 L${-30+i*60} 60Z" fill="#FFFFFF" opacity="${i%2?.05:0}"/>`).join('')}
    ${[0,1,2,3,4,5,6,7].map(i=>`<path d="M${-40+i*60} 60 L${2+i*48} 0" stroke="#FFFFFF" stroke-width="1.6" opacity=".55"/>`).join('')}
    <rect y="46" width="360" height="5" fill="#FFFFFF" opacity=".75"/><rect y="51" width="360" height="12" fill="#5E6B4F"/>
    <rect y="58" width="360" height="112" fill="#1D2026"/>
    ${[...Array(15)].map((_,i)=>back(-8+i*26,60,22,22)).join('')}
    <rect y="80" width="360" height="6" fill="#2A2E35"/>
    ${[...Array(9)].map((_,i)=>back(-30+i*44,80,38,34)).join('')}
    <rect y="112" width="360" height="8" fill="#2A2E35"/>
    ${back(-60,104,124,90)}${back(118,104,124,90)}${back(296,104,124,90)}
    <path d="M${180-50} ${rc} a50 10 0 0 1 100 0" fill="#0C0E11"/><path d="M${180-50} ${rc} a50 10 0 0 1 100 0" fill="none" stroke="#33373F" stroke-width="1.2"/>
    <path d="${cupP}" fill="#F7F8FA"/>
    <g clip-path="url(#gvcupc)">
      <rect x="${L-10}" y="${T}" width="${R-L+20}" height="18" fill="#16306E"/>
      <rect x="${L-10}" y="${T+18}" width="${(R-L)/2+10}" height="5" fill="${ca}"/><rect x="180" y="${T+18}" width="${(R-L)/2+10}" height="5" fill="${ch}"/>
      ${gvT("GRIDIRON'S GAME OF THE WEEK",180,T+12,6.2,{w:900,ls:.12,max:80})}
      ${gvL(A,144,T+30,32)}${gvL(H,184,T+30,32)}
      ${gvT(`${A.abbr} AT ${H.abbr}`,180,T+78,12,{w:900,ls:.06,fill:'#14161C',max:70})}
      ${gvT(`WEEK ${wk} · ${y}`,180,T+89,5.6,{w:800,ls:.2,fill:'#5A6575'})}
      <path d="${cupP}" fill="url(#gvcsh)"/></g>
    <rect x="${L-5}" y="${T-8}" width="${R-L+10}" height="10" rx="4" fill="#E9ECEF"/><rect x="${L-5}" y="${T-8}" width="${R-L+10}" height="3" rx="1.5" fill="#FFFFFF"/>
    <rect x="${L-5}" y="${T-8}" width="${R-L+10}" height="10" rx="4" fill="url(#gvcsh)"/>
    <path d="M196 ${T-6} L210 -6" stroke="#D2232A" stroke-width="6" stroke-linecap="round"/><path d="M196 ${T-6} L210 -6" stroke="#FFFFFF" stroke-width="6" stroke-dasharray="4 4"/>
    <rect x="160" y="${rc+4}" width="40" height="30" rx="4" fill="#16181C"/><circle cx="168" cy="${rc+26}" r="2" fill="#5A606A"/><circle cx="192" cy="${rc+26}" r="2" fill="#5A606A"/>
    <path d="M${180-50} ${rc} a50 10 0 0 0 100 0 V${rc+7} a50 10 0 0 1 -100 0Z" fill="#16181C"/>
    <path d="M${180-50} ${rc} a50 10 0 0 0 100 0" fill="none" stroke="#5A606A" stroke-width="1.4"/>
    <path d="M${180-38} ${rc+13} Q180 ${rc+18} ${180+38} ${rc+13}" fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".18"/>`);}

/* 2 — the ticket: a real stub, with a torn-off perforation, notches, seat block and barcode */
function gvTicket(F,A,H,ca,ch,yr){
  const wk=F.wk,g=F.gid||7,sec=100+(g*13)%240,row='ABCDEFGHJKLMN'[(g*7)%13],seat=1+(g*11)%28,ser=String(100000+(g*7919)%900000),rs=seeded(g*41);
  let bars='';let by=0;while(by<64){const w=rs()<.5?1:rs()<.6?2:3;if(rs()<.72)bars+=`<rect x="300" y="${(62+by).toFixed(1)}" width="26" height="${w}" fill="#1A1D24"/>`;by+=w+1;}
  const dkc=(c,t)=>lumOf(c)<=.3?c:lumOf(t.color)<=.3?t.color:gvShade(c,-.55);ca=dkc(ca,A);ch=dkc(ch,H);
  const P='M14 22 H272 a8 8 0 0 0 16 0 H346 V148 H288 a8 8 0 0 0 -16 0 H14 Z';
  return gvSvg('gv-tix',`<defs>
      <pattern id="gvtbg" width="360" height="30" patternUnits="userSpaceOnUse"><rect width="360" height="30" fill="#9C6B3F"/><rect width="360" height="1.2" fill="#6B4425"/><path d="M0 8 C90 5 200 12 360 7 M0 19 C100 23 250 15 360 21" stroke="#8A5B33" stroke-width="1.3" fill="none"/><path d="M40 14 q14 -4 28 0 q-14 4 -28 0Z" fill="#7E5230" opacity=".5"/></pattern>
      <radialGradient id="gvtlt" cx=".5" cy=".45" r=".75"><stop offset="0" stop-color="#FFE7BF" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".38"/></radialGradient>
      <pattern id="gvchk" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#FFFFFF"/><rect width="4" height="4" fill="#D23A3A"/><rect x="4" y="4" width="4" height="4" fill="#D23A3A"/></pattern>
      <pattern id="gvgui" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="5" fill="none" stroke="#D9CCAA" stroke-width=".5"/></pattern>
      <clipPath id="gvtc"><path d="${P}"/></clipPath>
      <linearGradient id="gvtsh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".35"/><stop offset=".35" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient></defs>
    <rect width="360" height="170" fill="url(#gvtbg)"/><rect width="360" height="170" fill="url(#gvtlt)"/>
    ${gvSnacks(g)}
    <g transform="translate(188 86) scale(.74) translate(-180 -85)"><g transform="rotate(-2.5 180 85)">
      <path d="${P}" fill="#000" opacity=".4" transform="translate(3 5)"/>
      <path d="${P}" fill="#F5EEDC"/>
      <g clip-path="url(#gvtc)">
        <rect x="14" y="22" width="274" height="126" fill="url(#gvgui)" opacity=".55"/>
        <rect x="14" y="22" width="137" height="22" fill="${ca}"/><rect x="151" y="22" width="137" height="22" fill="${ch}"/>
        <rect x="280" y="22" width="66" height="126" fill="${ch}"/>
        <rect x="14" y="22" width="332" height="126" fill="url(#gvtsh)"/></g>
      ${gvT("GRIDIRON'S GAME OF THE WEEK",151,37,9,{ls:.24,w:900,max:236})}
      <line x1="280" y1="32" x2="280" y2="138" stroke="#8C7F62" stroke-width="1.2" stroke-dasharray="3 3"/>
      <rect x="26" y="54" width="52" height="52" rx="6" fill="${ca}"/>${gvL(A,30,58,44)}
      <rect x="224" y="54" width="52" height="52" rx="6" fill="${ch}"/>${gvL(H,228,58,44)}
      ${gvT(`WEEK ${wk} · ${yr}`,151,62,8,{ls:.28,w:800,fill:'#7A6A48'})}
      ${gvT(`${A.abbr}  AT  ${H.abbr}`,151,88,23,{ls:.04,w:900,fill:'#1A1D24',max:136})}
      ${gvT(`${H.city.toUpperCase()} · ${gvKick(F)}`,151,102,7.5,{ls:.16,w:700,fill:'#5A5446',max:136})}
      <line x1="26" y1="114" x2="276" y2="114" stroke="#1A1D24" stroke-width=".8" opacity=".5"/>
      ${[['SECTION',sec,56],['ROW',row,118],['SEAT',seat,180],['GATE',String.fromCharCode(65+g%6),242]].map(([l,v,x])=>gvT(l,x,124,6,{ls:.24,w:700,fill:'#7A6A48'})+gvT(String(v),x,140,14,{w:900,fill:'#1A1D24',ls:.02})).join('')}
      ${gvT('ADMIT ONE',291,85,9,{ls:.3,w:900,extra:'transform="rotate(-90 291 85)"'})}
      <rect x="296" y="58" width="34" height="72" rx="2" fill="#F5EEDC"/>${bars}
      ${gvT('NO. '+ser,313,142,6,{ls:.12,w:700})}
      ${gvT(`${sec}·${row}·${seat}`,313,50,7,{ls:.1,w:800})}</g></g>`);}
function gvArt(x){const F=x.fx||{},A=T(F.a),H=T(F.h),[ca,ch]=gwPair(A,H);
  switch(F.av||0){
  case 2:return gvTicket(F,A,H,ca,ch,x.y||G.year);
  case 35:return gvPass({...F,y:x.y},A,H,ca,ch);
  case 40:return gvParking({...F,y:x.y},A,H,ca,ch);
  case 41:return gvPennant(F,A,H,ca,ch);
  case 42:return gvScarf({...F,y:x.y},A,H,ca,ch);
  case 43:return gvFridge({...F,y:x.y},A,H,ca,ch);
  case 44:return gvBumper(F,A,H,ca,ch);
  case 45:return gvCup({...F,y:x.y},A,H,ca,ch);
  }
  return null;}
function gotwArt(x,big){const F=x.fx||{},A=T(F.a),H=T(F.h),[ca,ch]=gwPair(A,H),v0=F.av||0,v=GV_KEEP.includes(v0)?v0:GV_KEEP[(v0*5+(F.wk||0))%GV_N];
  if(!big)return `<span class="sx sx-th gw-th" style="--ca:${ca};--ch:${ch}"><i class="gw-thl">${logoSVG(A)}</i><i class="gw-thr">${logoSVG(H)}</i><i class="gw-ths">${gwIc('star')}</i></span>`;
  return gvArt(v===v0?x:{...x,fx:{...F,av:v}});}
/* postseason headliners: just the cover, alive like the Game of the Week tile. Each kind moves in its own way:
   the preview's seeds breathe, a recap's winners rise into frame, the title game's two clubs square up under the lights,
   the champions get confetti and flashbulbs, honors night gets a spotlight */
const PCV_SEEN=new Set(),PCV_KINDS=['popreview','porecap','gbpreview','champ','fapreview','farecap','mock','draftgrades','giq'];
/* the moving cover itself; key keeps the feed tile and the opened story's entrances separate */
function pcvParts(x,key){let art='';const K=key+x.id,seen=PCV_SEEN.has(K);if(!seen&&!PCV_SEEN.has('t'+K)){PCV_SEEN.add('t'+K);setTimeout(()=>PCV_SEEN.add(K),1600);}try{art=storyArt(x,true);}catch(e){console.error(e);}if(!art||!/class="sx/.test(art))return null;
  const fl0=['gbpreview','champ','awards','draftgrades'].includes(x.k)?[[8,20,.3],[22,64,1.6],[78,18,.9],[90,58,2.4],[50,12,3.3],[64,74,4.1]].map(([l,t,d])=>`<i class="gw-fl" style="left:${l}%;top:${t}%;animation-delay:${d}s"></i>`).join(''):'';
  let cf='';if(x.k==='champ'){const t0=(x.tids||[])[0],t=t0!=null&&G.teams[t0]?T(t0):null,cols=['#F7DE8E','#FFFFFF',t?teamPop(t):'#E2B44F',t&&t.c2||'#F7DE8E'];
    cf=`<span class="pcv-cf">${Array.from({length:26},(_,k)=>{const r=seeded(k*53+11);return `<i style="left:${(r()*100).toFixed(1)}%;background:${cols[k%cols.length]};animation-duration:${(3.4+r()*3).toFixed(2)}s;animation-delay:-${(r()*6).toFixed(2)}s;--sw:${Math.round(r()*40-20)}px"></i>`;}).join('')}</span>`;}
  return {cls:`po-cv pcv-${x.k}${seen?' seen':''}`,inner:`<span class="nw-art${x.k==='gotw'?' gw':''}">${art}${cf}${fl0}<span class="pcv-gl"></span></span>`};}
function poCover(x){const c=pcvParts(x,'f');if(!c)return storyCard(x,true);const esc=v=>String(v||'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  return `<button class="nw-lead ${c.cls}" data-act="story" data-v="${x.id}" aria-label="${esc(x.h)}" style="--tc:${storyTeamColor(x)}">${c.inner}</button>`;}
/* Game of the Week on the home feed: just the matchup picture, alive. Tap anywhere on it to read the preview */
function gotwFeed(x){const F=x.fx||{};if(F.a==null||F.h==null||!G.teams[F.a]||!G.teams[F.h])return storyCard(x,true);
  let h=gotwBlock(x,'hero');if(!h)return storyCard(x,true);
  h=h.replace(/<button data-act="team" data-v="\d+">/g,'<span class="gw-side">').replace(/<\/button>/g,'</span>');
  const flashes=[[8,22,.05],[18,70,.9],[30,12,1.8],[70,16,.35],[84,64,1.3],[92,28,2.6],[60,82,3.4],[40,88,.6]].map(([l,t,d])=>`<i class="gw-fl" style="left:${l}%;top:${t}%;animation-delay:${d}s"></i>`).join('');
  h=h.replace('<div class="gw-hero"','<div class="gw-hero gw-live"').replace('<i class="gw-hsh"></i>','<i class="gw-hsh"></i>'+flashes);
  return `<div class="gw-feed" role="button" tabindex="0" data-act="story" data-v="${x.id}" aria-label="${String(x.h).replace(/"/g,'&quot;')}">${h}</div>`;}
function gotwBlock(x,k){const F=x.fx||{},A=T(F.a),H=T(F.h),ca=gwCol(A),ch=gwCol(H);
  if(k==='hero'){const wx=F.wx&&F.wx[0]!=='clear'?wxTag(F.wx[0]):'';
    return `<div class="gw-hero" style="--ca:${ca};--ch:${ch}"><i class="gw-hsa"></i><i class="gw-hsh"></i>${gwMark('gw-mh')}
      <div class="gw-hmu">${[A,H].map((t,i)=>`<button data-act="team" data-v="${t.id}"><span class="gw-hl">${logoSVG(t)}</span><b>${t.city}</b><span class="gw-hn">${t.name}</span><small>${F.rec&&F.rec[i]?`${F.rec[i]}${F.wk===1?' last year':''} · `:''}#${F.rank[i]} power</small></button>${i?'':'<em>at</em>'}`).join('')}</div>
      <div class="gw-hft">${F.div?`<span>${F.div}</span>`:''}<span>Week ${F.wk}</span>${wx}${F.line?`<span>${F.line[0]} · O/U ${F.line[1]}</span>`:''}</div></div>`;}
  if(k==='why'&&F.why&&F.why.length)return `<div class="fx-card gw-why"><div class="fx-eb"><span>Why it's the game of the week</span></div>${F.why.slice(0,3).map(([ic,t,d])=>`<div class="gw-y"><i>${gwIc(ic)}</i><span><b>${t}</b><small>${d}</small></span></div>`).join('')}</div>`;
  if(k==='stakes'&&F.st){return `<div class="fx-card gw-st"><div class="fx-eb"><span>Playoff odds</span></div>${F.st.map(([id,now,w,l])=>{const t=T(id),c=gwCol(t),pc=v=>Math.round(v*100);
      return `<button class="gw-sr" data-act="team" data-v="${id}" style="--tc:${c}">${badge(t,'sm')}<span class="gw-sb"><span class="gw-sbar"><i class="l" style="left:${pc(l)}%"></i><i class="r" style="left:${pc(l)}%;width:${Math.max(0,pc(w)-pc(l))}%"></i>${now!=null?`<i class="n" style="left:${pc(now)}%"></i>`:''}<i class="w" style="left:${pc(w)}%"></i></span><span class="gw-sl"><small>Loss <b>${fxPct(l)}</b></small>${now!=null?`<small>Now <b>${fxPct(now)}</b></small>`:''}<small>Win <b>${fxPct(w)}</b></small></span></span></button>`;}).join('')}
      <div class="gw-swing">${F.st.map(([id,,w,l])=>`<span><b>${Math.round((w-l)*100)}</b> point swing for ${T(id).abbr}</span>`).join('')}</div></div>`;}
  /* the standings as they were the week it was written (older saves kept only the order, and fall back to today's records) */
  if(k==='race'&&F.race){const L=F.race.map(e=>{const t=T(Array.isArray(e)?e[0]:e);return Array.isArray(e)?{t,w:e[1],l:e[2]}:{t,w:t.w,l:t.l};}),ld=L[0];
    return `<div class="fx-card gw-race"><div class="fx-eb"><span>${F.div||'Division'}</span></div>${L.map(({t,w,l},i)=>{const gb=((ld.w-w)+(l-ld.l))/2,on=t.id===F.a||t.id===F.h;
      return `<button class="gw-rr${on?' on':''}" data-act="team" data-v="${t.id}" style="--tc:${gwCol(t)}"><i>${i+1}</i>${badge(t,'sm')}<b>${cn(t)}</b><span>${w}–${l}</span><em>${gb?gb:'—'}</em></button>`;}).join('')}</div>`;}
  if(k==='tape'&&F.tape)return `<div class="fx-card fx-tape" style="--ca:${ca};--cn:${ch}"><div class="fx-th"><button data-act="team" data-v="${A.id}">${badge(A,'lg')}<b>${cn(A)}</b></button><span>Tale of the tape</span><button data-act="team" data-v="${H.id}">${badge(H,'lg')}<b>${cn(H)}</b></button></div>
      ${F.tape.map(([l,a,n,w])=>`<div class="fx-tr"><b class="${w===1?'w':''}">${a}</b><span>${l}</span><b class="${w===2?'w':''}">${n}</b></div>`).join('')}</div>`;
  if(k==='form'&&F.form&&F.form.some(f=>f.length))return `<div class="fx-card gw-form"><div class="fx-eb"><span>Recent form</span></div>${[A,H].map((t,i)=>`<div class="gw-fr"><span class="gw-ft">${badge(t,'sm')}<b>${t.abbr}</b></span><span class="gw-fg">${F.form[i].map(([w,opp,pf,pa,away,gid])=>`<button class="gw-fc ${w?'w':'l'}" data-act="game" data-v="${gid}"><i>${w?'W':'L'}</i><span>${logoSVG(T(opp))}</span><small>${pf}–${pa}</small></button>`).join('')}</span></div>`).join('')}</div>`;
  if(k==='duel'&&F.duel){const [xi,yi,xs,ys]=F.duel,X=anyP(xi),Y=anyP(yi);if(!X||!Y)return '';const tmOf=(p,dflt)=>p.tid!=null&&G.teams[p.tid]?T(p.tid):dflt;
    const rows=(xs||[]).map((r0,i)=>{const a=r0[1]||0,b=((ys||[])[i]||[])[1]||0,same=(ys||[])[i]&&r0[0]===ys[i][0],lowW=r0[2],mx=Math.max(1,a,b),win=same?(lowW?(a<b?1:b<a?2:0):(a>b?1:b>a?2:0)):0;
      return same?`<div class="gw-dr"><b class="${win===1?'w':''}">${wxNum(a)}</b><span><i style="width:${a/mx*100}%;background:${gwCol(tmOf(X,A))}"></i></span><em>${r0[0]}</em><span class="r"><i style="width:${b/mx*100}%;background:${gwCol(tmOf(Y,H))}"></i></span><b class="${win===2?'w':''}">${wxNum(b)}</b></div>`:'';}).join('');
    const card=(p,i)=>{const t=tmOf(p,i?H:A);return `<button class="gw-dp" data-act="player" data-v="${p.id}" style="--tc:${gwCol(t)}"><span class="gw-df">${faceSVG(p)}</span><b>${fname(p)}</b><small>${p.pos} · ${t.abbr}</small><i>${p.ovr}</i></button>`;};
    return `<div class="fx-card gw-duel"><div class="fx-eb"><span>${X.pos===Y.pos?'The duel':'Key matchup'}</span></div><div class="gw-dh">${card(X,0)}<em>vs</em>${card(Y,1)}</div>${rows}${X.pos===Y.pos?'':`<div class="gw-dn">${(xs||[]).map(r0=>`${r0[0]} ${wxNum(r0[1]||0)}`).join(' · ')} <i>|</i> ${(ys||[]).map(r0=>`${r0[0]} ${wxNum(r0[1]||0)}`).join(' · ')}</div>`}</div>`;}
  if(k==='pick'&&F.pick){const hp=Math.round(F.wp*100),pt=T(F.pick[0]),sa=F.pick[1],sh=F.pick[2];
    return `<div class="fx-card fx-pick" style="--ca:${ca};--cn:${ch}"><div class="fx-eb"><span>The Wire's pick</span></div><div class="fx-ps"><span>${badge(A,'lg')}<b class="${pt===A?'w':''}">${sa}</b></span><em>${pt.abbr} by ${Math.abs(sa-sh)}</em><span><b class="${pt===H?'w':''}">${sh}</b>${badge(H,'lg')}</span></div>
      <div class="fx-wp"><i style="width:${100-hp}%;background:var(--ca)"></i><i style="width:${hp}%;background:var(--cn)"></i></div><div class="fx-wl"><b>${100-hp}%</b><span>Win probability</span><b>${hp}%</b></div></div>`;}
  return '';}

/* ---------- playoff preview: after the final week ---------- */
function previewFeature(fw,wk){
  const P=G.po,R0=(G.recaps||[])[(G.recaps||[]).length-1];if(!P||!R0)return;
  R0.stories=(R0.stories||[]).filter(x=>x.k!=='race');
  const r=seeded(G.year*811+17),Pk=a=>pickS(r,a.filter(Boolean)),rot=fxRot(r),od=fxOdds(),rk=fxRanks(),Rt=fxRate(),L=fxLay(),me=G.user,meT=T(me),NW=G.sched.length;
  const field=P.seeds.flat(),inF=id=>field.includes(id),sd=fxSd;
  const mv=[];
  if(fw)G.teams.forEach(t=>{const o=fw.od[t.id],g=wk.find(x=>x.h===t.id||x.a===t.id);if(!o||!g)return;
    const won=(g.h===t.id)===(g.hs>g.as),seed=sd(t.id),ps=fw.sd[t.id],opp=T(g.h===t.id?g.a:g.h);
    const m={t,won,seed,pp:Math.round(o.p*100),opp,sc:fxSc(g),inn:!!seed&&o.lock!=='in',div:!!seed&&seed<=4&&o.div<1,bye:seed===1&&ps!==1,out:!seed&&o.lock!=='out'&&o.p>=.02};
    if(m.inn||m.div||m.bye||m.out)mv.push(m);});
  const ins=mv.filter(m=>m.inn).sort((a,b)=>a.pp-b.pp),outs=mv.filter(m=>m.out).sort((a,b)=>b.pp-a.pp),divs=mv.filter(m=>m.div&&!m.inn),byes=mv.filter(m=>m.bye&&!m.inn&&!m.div);
  const rank=field.slice().sort((a,b)=>(od.t[b]||0)-(od.t[a]||0)),tp=id=>od.t[id]||0,fav=T(rank[0]),fp=tp(rank[0]),sec=T(rank[1]);
  const pg=wxGB(G.year-1),champ=pg&&G.teams[pg.champ]?T(pg.champ):null,champIn=!!champ&&inF(champ.id);
  const fresh=field.filter(id=>{const h=wxLastSeason(T(id));return h&&!h.seed;});
  const slp=field.filter(id=>sd(id)>=5).sort((a,b)=>(od.c[b]||0)-(od.c[a]||0))[0],sleeper=slp!=null?T(slp):null,long=T(rank[rank.length-1]),drama=ins.length+outs.length;
  const H=[];
  if(drama>=6)H.push(pickS(r,[`a wild final day sets the field`,`the bracket is set after a frantic Week ${NW}`,`${nWord(ins.length)} teams clinch on the last day`]));

  if(fp>=.3)H.push(`${cn(fav)} ${vb(fav,'is','are')} the team to beat`,`it's ${cn(fav)} and everybody else`);
  else if(fp<.19)H.push(`14 teams, no clear favorite`,`this thing is wide open`);
  else H.push(`${cn(fav)} ${vb(fav,'leads','lead')} a crowded field`,`who can catch ${cn(fav)}?`);
  if(champIn)H.push(gbTitleStreak(champ.id)>=2?`can anyone stop ${cn(champ)}?`:`${cn(champ)} ${vb(champ,'starts','start')} the title defense`);
  if(champ&&!champIn)H.push(`a new champion is guaranteed`,`the champs are out and the door is open`);
  if(fresh.length>=4)H.push(`${nWord(fresh.length)} new teams crash the bracket`);
  if(inF(me))H.push(`${cn(meT)} ${vb(meT,'is','are')} in. Here's the road ahead`);
  if(H.length<3)H.push(`${nWord(field.length)} teams, one ${CUP}`);
  const h=`Playoff preview: ${Pk(H)}`;
  /* lede */
  L.p(Pk([`The regular season is over and ${nWord(field.length)} teams are still playing. ${cn(fav)} ${vb(fav,'enters','enter')} as the favorite at ${fxPct(fp)} to win the ${CUP}, but ${fp<.25?'nobody is running away with this':'the bracket has a way of humbling favorites'}.`,
    `Fourteen teams. Thirteen games. One ${CUP}. The ${G.year} playoffs start now, and our projections like ${cn(fav)} (${fxPct(fp)}) and ${cn(sec)} (${fxPct(tp(sec.id))}) more than anyone else.`,
    drama>=2?`It took all ${NW} weeks to sort out. ${ins.length?`${cap1(nWord(ins.length))} team${ins.length===1?'':'s'} played ${ins.length===1?'its':'their'} way in on the final day`:'The last spots were not settled until the final day'}${outs.length?`, ${nWord(outs.length)} more ${outs.length===1?'was':'were'} sent home`:''}, and now the real season begins with ${cn(fav)} as the ${fxPct(fp)} favorite.`:'',
    `Forget the last ${NW} weeks. Everybody is 0–0 again, and the only number that matters is how many wins are left: ${cn(T(P.seeds[0][0]))} and ${cn(T(P.seeds[1][0]))} need three, everyone else needs four.`]));
  L.p([champIn?Pk([`${cn(champ)}, last year's champion${vb(champ,'','s')}, ${vb(champ,'is','are')} back as the No. ${sd(champ.id)} seed in the ${CONF_S[champ.conf]} with ${aOf(Math.round(tp(champ.id)*100))} ${fxPct(tp(champ.id))} chance to do it again.`,`The defending champion${vb(champ,'','s')} ${vb(champ,'is','are')} still here. ${cn(champ)} ${vb(champ,'starts','start')} the defense from the No. ${sd(champ.id)} seed.`]):champ?Pk([`There will be a new champion. ${cn(champ)}, ${vb(champ,'which','who')} won it all a year ago, did not make the field.`,`Last year's champion is watching from home: ${cn(champ)} missed the playoffs at ${recStr(champ)}.`]):'',
    fresh.length?`${fresh.length===1?`One team is here that was not a year ago: ${cn(T(fresh[0]))}.`:`${cap1(nWord(fresh.length))} teams are here that were not a year ago: ${andList(fresh.map(id=>cn(T(id))))}.`}`:lgAge()?`It is the same ${field.length} teams as a year ago. Familiar faces everywhere.`:''].filter(Boolean).join(' '));
  const oddsFirst=r()<.5;
  if(oddsFirst)L.b('odds');
  L.b('q0');
  /* the final day */
  L.h(Pk([`How the field was set`,`The final day`,`Week ${NW}, sorted out`]));
  if(!mv.length)L.p(Pk([`There was no final-day drama this year. All ${field.length} spots, every division and both byes were locked up before Week ${NW} kicked off.`,`For once the last week was a formality. The field was set early, and Week ${NW} only gave the starters a chance to rest.`]));
  else{
    const a=[];
    ins.slice(0,4).forEach(m=>a.push(m.won?rot('in',[`${cn(m.t)} took care of business, ${m.sc} over ${cn(m.opp)}, and locked up the No. ${m.seed} seed.`,`${cn(m.t)} started the week at ${m.pp}% and finished it in the bracket after beating ${cn(m.opp)} ${m.sc}.`,`Win and in: ${cn(m.t)} took care of ${cn(m.opp)} ${m.sc} and claimed the No. ${m.seed} seed.`,`${cn(m.t)} left nothing to chance, beating ${cn(m.opp)} ${m.sc} to clinch.`])
      :rot('back',[`${cn(m.t)} lost ${m.sc} to ${cn(m.opp)} and got in anyway when the help arrived.`,`${cn(m.t)} backed in: ${aOf(m.sc)} ${m.sc} loss, then good news from the out-of-town scoreboard.`,`${cap1(aOf(m.sc))} ${m.sc} loss to ${cn(m.opp)} should have ended it for ${cn(m.t)}. Other results saved the season.`])));
    if(ins.length>4)a.push(`Also clinching on the last day: ${andList(ins.slice(4).map(m=>cn(m.t)))}.`);
    divs.slice(0,2).forEach(m=>a.push(rot('div',[`${cn(m.t)} won the ${divName(m.t)} on the last day, which means a home playoff game.`,`The ${divName(m.t)} went down to the wire, and ${cn(m.t)} took it.`])));
    byes.slice(0,2).forEach(m=>a.push(rot('bye',[`${cn(m.t)} grabbed the No. 1 seed in the ${CONF_S[m.t.conf]} and the week off that comes with it.`,`The ${CONF_S[m.t.conf]} bye changed hands on the final day and landed with ${cn(m.t)}.`])));
    if(a.length)L.p(a.join(' '));
    const b=[];
    const toldG=new Set();outs.slice(0,3).forEach(m=>{const gk=[m.t.id,m.opp.id].sort().join('-');if(toldG.has(gk)){b.push(`${cn(m.t)}, the ${m.won?'winner':'loser'} of that game, went home too.`);return;}toldG.add(gk);b.push(m.won?rot('help',[`${cn(m.t)} beat ${cn(m.opp)} ${m.sc} and still went home. The results elsewhere never broke the right way.`,`${cn(m.t)} did the job, ${m.sc} over ${cn(m.opp)}, then watched the scoreboard deliver bad news.`])
      :rot('out',[`${cn(m.t)} had ${aOf(m.pp)} ${m.pp}% chance entering the week. ${cap1(aOf(m.sc))} ${m.sc} loss to ${cn(m.opp)} ended it.`,`${cn(m.t)} went into the final week still alive. ${cn(m.opp)} ended that, ${m.sc}.`,`${cn(m.t)} had a shot on the last day and lost ${m.sc} to ${cn(m.opp)}. Season over at ${recStr(m.t)}.`]));});
    if(outs.length>3)b.push(`${outs.slice(3).map(m=>cn(m.t)).join(', ')} also fell short on the last day.`);
    if(b.length)L.p((a.length?Pk([`Not everyone got good news.`,`Then there is the other side of it.`,`The heartbreak:`])+' ':'')+b.join(' '));
    if(ins.length||outs.length)L.b('day');
    if(ins[0])L.b('q1');
  }
  /* conference by conference */
  const order=inF(me)?[meT.conf,1-meT.conf]:r()<.5?[0,1]:[1,0];
  order.forEach(c=>{const one=T(P.seeds[c][0]),gs=P.rounds[0].filter(g=>g.conf===c).map(g=>({g,H:T(g.h),A:T(g.a),wp:fxWP(Rt,g.h,g.a,false)}));
    L.h(`${CONF_L[c]} bracket`);
    const close=gs.slice().sort((a,b)=>Math.abs(a.wp-.5)-Math.abs(b.wp-.5))[0],big=gs.slice().sort((a,b)=>Math.abs(b.wp-.5)-Math.abs(a.wp-.5))[0],parts=[];
    parts.push(rot('one',[`${cn(one)} (${recStr(one)}) ${vb(one,'has','have')} the bye and home field through the ${CONF_S[c]} title game after finishing ${ordW(rk.o(one.id))} in scoring and ${ordW(rk.d(one.id))} in points allowed.`,`The road runs through ${one.city}. ${cn(one)} went ${recStr(one)}, earned the week off, and will host the lowest seed left standing.`]));
    if(close){const met=wxMeetLine(close.H.id,close.A.id);
      parts.push(`${rot('cl',[`The game to circle:`,`The best game of the weekend might be`,`The toss-up:`])} No. ${sd(close.A.id)} ${cn(close.A)} at No. ${sd(close.H.id)} ${cn(close.H)}. We make it ${fxPct(close.wp)} for the home team${met?`, and ${met}`:''}.`);}
    if(big&&big!==close&&Math.max(big.wp,1-big.wp)>=.66){const f=big.wp>=.5?big.H:big.A,u=f===big.H?big.A:big.H;parts.push(rot('bg',[`${cn(f)} ${vb(f,'is','are')} the heaviest favorite of the round at ${fxPct(Math.max(big.wp,1-big.wp))} over ${cn(u)}.`,`${cn(u)} ${vb(u,'has','have')} the hardest job of the weekend: ${fxPct(Math.min(big.wp,1-big.wp))} to get past ${cn(f)}.`]));}
    {const rest=gs.filter(x=>x!==close&&!(x===big&&Math.max(big.wp,1-big.wp)>=.66));   /* every game the paragraph has not named yet */
      if(rest.length===1)parts.push(`${cn(rest[0].A)} ${vb(rest[0].A,'travels','travel')} to ${rest[0].H.city} in the other game.`);
      else if(rest.length)parts.push(`Also on the card: ${rest.map(x=>`No. ${sd(x.A.id)} ${cn(x.A)} at No. ${sd(x.H.id)} ${cn(x.H)}`).join(' and ')}.`);}
    L.p(parts.join(' '));L.b('field'+c);L.b('mu'+c);});
  /* contenders */
  L.h(Pk([`Who wins it all`,`Three teams to know`,`The favorite, the sleeper, the long shot`]));
  {const qb=fxStars(fav.id).qb;
    L.p(`The favorite: ${cn(fav)}. ${fxPct(fp)} to win it all, ${ordW(rk.o(fav.id))} in scoring, ${ordW(rk.d(fav.id))} in points allowed${qb?`, with ${fname(qb)} (${fxSeas(qb)}) running the offense`:''}. ${Pk([`Everything is set up for them. That is usually when it gets hard.`,`Anything short of the ${CUP} will feel like a failure.`,`The path is as friendly as it gets.`])}`);
    if(sleeper&&sleeper!==fav)L.p(`The sleeper: ${cn(sleeper)}. The No. ${sd(sleeper.id)} seed in the ${CONF_S[sleeper.conf]} has ${aOf(Math.round((od.c[sleeper.id]||0)*100))} ${fxPct(od.c[sleeper.id]||0)} chance to reach the ${CUP}, the best of any team without a home game. ${Pk([`Nobody with a home game wants to see them.`,`Three road wins is a lot to ask. It is not impossible.`,`They were ${ordW(rk.o(sleeper.id))} in scoring this year. That travels.`])}`);
    if(long!==fav&&long!==sleeper)L.p(`The long shot: ${cn(long)} at ${fxPct(tp(long.id))}. ${Pk([`Stranger things have happened. Not many, but some.`,`They are playing with house money, which makes them dangerous for exactly one week.`,`Getting in was the hard part. Staying in will be harder.`])}`);}
  if(!oddsFirst)L.b('odds');
  if(inF(me)){const s=sd(me),g=P.rounds[0].find(x=>x.h===me||x.a===me),o=g?T(g.h===me?g.a:g.h):null;
    L.p(`And ${cn(meT)}? You are the No. ${s} seed in the ${CONF_S[meT.conf]} with ${aOf(Math.round(tp(me)*100))} ${fxPct(tp(me))} shot at the title. ${s===1?'Enjoy the week off. You host the lowest seed left in the divisional round.':o?`First up: ${g.h===me?'a home game against':'a trip to'} ${cn(o)} (${recStr(o)}).`:''}`);}
  else if(meT)L.p(Pk([`As for ${cn(meT)}: ${recStr(meT)} was not enough this year. The draft board, not the bracket, is next.`,`${cn(meT)} will watch from home after finishing ${recStr(meT)}. The offseason starts as soon as the ${CUP} ends.`]));
  const quotes=[[coachN(fav),`${cn(fav)} general manager`,qpick(r,[lgAge()>=5?`Being the favorite gets you nothing. Ask the last five favorites.`:'',`We earned a good seat. Now we have to earn everything else.`,`Nobody in our building is looking past the first game.`,`The record goes in the trash. It's a new season.`])]];
  if(ins[0])quotes.push([coachN(ins[0].t),`${cn(ins[0].t)} general manager`,qpick(r,[`We've been playing playoff games for a month. What's one more?`,`Get in and anything can happen. We're in.`,ins[0].won?`We had to win and we won. I like teams that can do that.`:`I'll send some thank-you notes. Then we get to work.`,`Nobody wants to see a team with nothing to lose.`])]);

  const st=mkStory({k:'popreview',tag:'Playoffs',s:130,h,dek:Pk([`All 14 teams, every wild card matchup, and who actually has a chance to win the ${CUP}.`,`Who got in, who fell short, and the odds for every team still playing.`,`The field, the matchups and the title odds, team by team.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{odds:rank.map(id=>[id,sd(id),tp(id),od.c[id]||0]),conf:[0,1].map(c=>P.seeds[c].map((id,i)=>{const m=mv.find(x=>x.t.id===id);return [id,i+1,m&&m.inn?'in':m&&m.div?'div':m&&m.bye?'bye':''];})),
      mu:P.rounds[0].map(g=>[g.h,g.a,g.conf,fxWP(Rt,g.h,g.a,false),wxMeetNote(g.h,g.a)]),
      day:[...ins.map(m=>[m.t.id,1,`${m.won?'W':'L'} ${m.sc}`]),...outs.map(m=>[m.t.id,0,`${m.won?'W':'L'} ${m.sc}`])],av:Math.floor(r()*3)},

    facts:[['Favorite',fav.abbr],['Title odds',fxPct(fp)],['New to the field',fresh.length],['Clinched late',ins.length]],tids:[fav.id],act:null});
  R0.stories.unshift(st);
}

/* ---------- a playoff game, written from what actually happened in it ----------
   Reads the scoring log, the box score and the team totals: the lead changes, the deficit the winner came back from,
   the score that won it and when, both quarterbacks, the turnovers, the yards, the weather, records and what it means. */
const PW_Q=['first quarter','second quarter','third quarter','fourth quarter','overtime'];
const pwClk=c=>`${Math.floor(c/60)}:${String(c%60).padStart(2,'0')}`;
function pwFacts(g){
  const wS=g.w===g.h?1:0,lS=1-wS,W=T(g.w),L=T(g.l),log=(g.log||[]).slice().sort((a,b)=>a.q-b.q||b.c-a.c);
  const pm=new Map();(g.box||[]).forEach(([pid,sd,o])=>{const p=anyP(pid);if(p)pm.set(pid,{p,sd,o});});
  const nm=new Map();pm.forEach(({p})=>nm.set(`${p.f[0]}. ${p.l}`,fname(p)));const N=s=>nm.get(s)||s;
  const play=e=>{if(!e)return null;const t=(e.txt||'').replace(/^.+? rolls out, /,'').replace(/^Under pressure, /,'');let m;
    if((m=/^(.+?) (?:deep )?pass complete to (.+?) for (\d+) yds? — TOUCHDOWN/.exec(t)))return {k:'pass',a:N(m[1]),b:N(m[2]),y:+m[3]};
    if((m=/^(.+?) intercepted by (.+?) — returned for a TOUCHDOWN/.exec(t)))return {k:'pick6',a:N(m[1]),b:N(m[2])};
    if((m=/scooped up by (.+?) and returned for a TOUCHDOWN/.exec(t)))return {k:'fumtd',b:N(m[1])};
    if((m=/^(.+?) returns the (kickoff|punt|blocked punt) (\d+) yards for a TOUCHDOWN/.exec(t)))return {k:'rettd',a:N(m[1]),what:m[2],y:+m[3]};
    if(/— SAFETY/.test(t))return {k:'safety'};
    if((m=/^(.+?) (runs|keeps it) for (\d+) yds? — TOUCHDOWN/.exec(t)))return {k:'run',a:N(m[1]),y:+m[3]};
    if((m=/^(.+?) (?:(\d+)-yd )?field goal is GOOD/.exec(t)))return {k:'fg',a:N(m[1]),y:m[2]?+m[2]:null};
    return /TOUCHDOWN/.test(t)?{k:'td'}:{k:'other'};};
  const pStr=P=>!P?'':P.k==='pass'?`${possN(P.a)} ${P.y}-yard touchdown pass to ${P.b}`:P.k==='run'?`${possN(P.a)} ${P.y}-yard touchdown run`:P.k==='fg'?(P.y?`${possN(P.a)} ${P.y}-yard field goal`:`${possN(P.a)} game-winning field goal`):P.k==='pick6'?`${possN(P.b)} interception return for a touchdown`:P.k==='fumtd'?`${possN(P.b)} fumble return for a touchdown`:P.k==='rettd'?`${possN(P.a)} ${P.y}-yard ${P.what} return touchdown`:P.k==='safety'?'a safety':P.k==='td'?'a touchdown':'a score';
  /* walk the log from the winner's side */
  let lc=0,ties=0,last=null,wMin=0,wMinE=null,ahead=null,prevM=0;
  log.forEach(e=>{const m=e.sc[wS]-e.sc[lS],ld=m>0?'W':m<0?'L':null;
    if(ld&&last&&ld!==last)lc++;if(ld)last=ld;else ties++;
    if(m<wMin){wMin=m;wMinE=e;}
    if(m>0&&prevM<=0)ahead=e;prevM=m;});
  const fin=log[log.length-1]||null,decLate=ahead&&(ahead.q===4||(ahead.q===3&&ahead.c<=180));
  /* the score that sent it to overtime */
  let tie=null;if(g.ot){const reg=log.filter(e=>e.q<=3);const e=reg[reg.length-1];if(e&&e.sc[0]===e.sc[1])tie=e;}
  const half=[0,1].map(s=>(g.lines[s]||[]).slice(0,2).reduce((a,b)=>a+b,0)),q4=[0,1].map(s=>(g.lines[s]||[])[3]||0);
  const tt=g.tt||[{},{}],yds=s=>(tt[s].pY||0)+(tt[s].rY||0),to=s=>tt[s].to||0;
  const qb=s=>{let b=null;pm.forEach(x=>{if(x.sd===s&&(x.o.att||0)>(b?b.o.att:0))b=x;});return b;};
  const best=(s,f)=>{let b=null;pm.forEach(x=>{if(x.sd===s&&f(x.o)>(b?f(b.o):0))b=x;});return b;};
  const R=(G.rec||{}).game||{},rec=[];Object.keys(R).forEach(k=>{const e=R[k][0];if(e&&e.y===G.year&&pm.has(e.pid)&&pm.get(e.pid).o[k]===e.v&&R[k].length>1)rec.push({k,e,p:pm.get(e.pid).p});});
  const hiP=wxGameHighlights(g),bkW=wxBackupQBIn(g,W.id),missL=wxMissing(L.id).filter(p=>!pm.has(p.id));   /* hurt in this game is not 'without him' */
  return {g,W,L,wS,lS,log,lc,ties,wMin,wMinE,ahead,decLate,fin,tie,half,q4,yds,to,qbW:qb(wS),qbL:qb(lS),rcvW:best(wS,o=>o.cY||0),rcvL:best(lS,o=>o.cY||0),rbW:best(wS,o=>o.rY||0),rbL:best(lS,o=>o.rY||0),
    defW:best(wS,o=>(o.dI||0)*2+(o.sk||0)),play,pStr,tot:g.hs+g.as,hi:Math.max(g.hs,g.as),lo:Math.min(g.hs,g.as),rec,wx:g.wx||null,hiP,bkW,missL};
}
/* franchise context: how many playoff games a season's result means it won */
const pwWins=h=>{const s=h.seed||0;return h.res==='Won Cup'?(s===1?3:4):h.res==='Lost title game'?(s===1?2:3):h.res==='Lost conf. final'?(s===1?1:2):h.res==='Lost divisional'?(s===1?0:1):0;};
function pwMilestone(t,rd){
  const Hh=(t.hist||[]).filter(h=>h.y<G.year),n=Hh.length;if(n<8||!(rd>=0&&rd<=2))return '';   /* playoff rounds only: a regular-season game (rd undefined) is no milestone */
  const reach=rd===0?h=>pwWins(h)>=1:rd===1?h=>['Lost conf. final','Lost title game','Won Cup'].includes(h.res):h=>['Lost title game','Won Cup'].includes(h.res);
  const prev=Hh.filter(reach),lastY=prev.length?prev[prev.length-1].y:null,what=rd===0?'playoff win':rd===1?`trip to the ${CONF_S[t.conf]} title game`:`${CUP} appearance`;
  if(!prev.length)return `It is the first ${what} in franchise history.`;
  if(G.year-lastY>=5)return `It is ${possT(t)} first ${what} since ${lastY}.`;
  if(rd===2&&prev.length>=2&&G.year-lastY<=1){let k=1;for(let y=G.year-1;Hh.some(h=>h.y===y&&reach(h));y--)k++;if(k>=2)return `That is ${NUMW[k]||k} straight ${CUP} trips.`;}
  return '';
}
function pwWrite(x,rd,next,r,big,rot){
  const F=pwFacts(x.g),{g,W,L,wS,lS}=F,P=a=>pickS(r,a.filter(Boolean)),R=(k,a)=>rot?rot(k,a.filter(Boolean)):P(a),times=n=>n===2?'twice':`${nW(n)} times`,sc=fxSc(g),cW=cn(W),cL=cn(L),nW=n=>NUMW[n]||n;
  const s=[],used=new Set(),say=(k,t)=>{if(x.noLead&&k==='lead')return;if(t&&!used.has(k)){used.add(k);s.push(t);}};   /* noLead: the champion story opens with the result itself */
  const shoot=(F.lo>=31||F.tot>=72)&&x.m<=17,duel=F.qbW&&F.qbL&&(F.qbW.o.pY||0)>=300&&(F.qbL.o.pY||0)>=300,cb=-F.wMin,lateP=F.ahead&&F.decLate?F.play(F.ahead):null;
  const yd=s=>F.yds(s).toLocaleString();
  /* 1: what kind of game it was */
  if(g.ot){const op=F.play(F.fin),tp=F.tie?F.play(F.tie):null;
    say('lead',`${cW} beat ${cL} ${sc} in overtime${op?`, and it ended on ${F.pStr(op)}`:''}.`);
    if(tp&&F.tie.q===3)say('tie',`${T(F.tie.tid).id===W.id?cW:cL} had forced the extra period on ${F.pStr(tp)}, with ${pwClk(F.tie.c)} left in regulation.`);}
  else if(shoot)say('lead',P([`This one was a shootout: ${F.tot} points and ${(F.yds(0)+F.yds(1)).toLocaleString()} yards, and ${cW} had the last answer, ${sc} over ${cL}.`,`${cW} ${F.hi}, ${cL} ${F.lo}: ${F.tot} points and ${(F.yds(0)+F.yds(1)).toLocaleString()} yards of offense, and neither defense had an answer for long.`]));
  else if(cb>=10&&F.wMinE&&x.m<=14)say('lead',R('pwcb',[`${cW} trailed ${F.wMinE.sc[lS]}–${F.wMinE.sc[wS]} in the ${PW_Q[F.wMinE.q]} and won ${sc}.`,`${cL} led ${F.wMinE.sc[lS]}–${F.wMinE.sc[wS]} in the ${PW_Q[F.wMinE.q]}. ${cW} won ${sc}.`]));
  else if(lateP&&x.m<=8)say('lead',`${cap1(F.pStr(lateP))} with ${pwClk(F.ahead.c)} left won it for ${cW}, ${sc} over ${cL}.`);
  else if(x.sW-x.sL>=3&&!g.neutral)say('lead',R('pwups',[`No. ${x.sW} ${cW} beat No. ${x.sL} ${cL} ${sc} on the road.`,`The upset: No. ${x.sW} ${cW} ${sc} over No. ${x.sL} ${cL}, on ${possT(L)} field.`]));
  else if(x.m>=17)say('lead',cb>=7&&F.wMinE?`${cW} fell behind ${F.wMinE.sc[lS]}–${F.wMinE.sc[wS]} in the ${PW_Q[F.wMinE.q]}, then took over. Final: ${sc}.`:F.half[wS]-F.half[lS]>=14?R('pwrout',[`${cW} led ${F.half[wS]}–${F.half[lS]} at halftime and beat ${cL} ${sc}. It was never close.`,`${cW} beat ${cL} ${sc}, and it was ${F.half[wS]}–${F.half[lS]} by halftime.`,`It was over by halftime: ${cW} led ${F.half[wS]}–${F.half[lS]} and won ${sc} over ${cL}.`]):`${cW} beat ${cL} ${sc}. It was ${F.half[wS]}–${F.half[lS]} at the break${F.half[wS]<F.half[lS]?`, with ${cL} ahead`:''}, and ${cW} ran away with the second half.`);
  else if(F.tot<=30)say('lead',P([`Points were hard to come by. ${cW} won ${sc}, a game decided by a handful of plays.`,`A defensive game, and ${cW} made the fewer mistakes: ${sc} over ${cL}.`]));
  else say('lead',P([`${cW} beat ${cL} ${sc}${x.road?` on the road`:''}.`,rd>=0?`${cW} moved on with ${aOf(sc)} ${sc} win over ${cL}.`:`${cW} handled ${cL}, ${sc}.`]));
  /* 2: how it went */
  if(F.lc>=3)say('lc',lpick(r,[`The lead changed hands ${times(F.lc)}${F.ties>=2?`, and the score was tied ${times(F.ties)}`:''}.`,`Neither team could hold a lead: it changed hands ${times(F.lc)}${F.ties>=2?` and the score was tied ${times(F.ties)}`:''}.`,`${cap1(nW(F.lc))} lead changes${F.ties>=2?` and ${nW(F.ties)} ties`:''} kept it in doubt all day.`]));
  if(cb>=10&&F.wMinE&&!(s[0]||'').includes(`${F.wMinE.sc[lS]}–${F.wMinE.sc[wS]}`))say('cb',R('cbk',[`${cW} ${tv(cW,'was')} down ${cb} in the ${PW_Q[F.wMinE.q]} and came all the way back.`,`${cW} trailed by ${cb} in the ${PW_Q[F.wMinE.q]} and still won.`,`${cap1(aOf(cb))} ${cb}-point hole in the ${PW_Q[F.wMinE.q]} wasn't enough to stop ${cW}.`]));
  if(lateP&&!s.join(' ').includes(pwClk(F.ahead.c))&&!g.ot)say('late',`The go-ahead score was ${F.pStr(lateP)} with ${pwClk(F.ahead.c)} left.`);
  if(!g.ot&&cb>=7&&cb<10&&x.m<=7)say('lmax',`${cL} led by as many as ${numW(cb)}.`);   /* the loser's biggest lead is the winner's deficit */
  if(x.m<17&&F.q4[wS]-F.q4[lS]>=10)say('q4',lpick(r,[`${cW} outscored ${cL} ${F.q4[wS]}–${F.q4[lS]} in the fourth quarter.`,`The fourth quarter belonged to ${cW}, ${F.q4[wS]}–${F.q4[lS]}.`,`${cW} won the final quarter ${F.q4[wS]}–${F.q4[lS]}.`]));
  {const dtd=(F.hiP.defTD||[]).concat(F.hiP.retTD||[]).find(z=>z.tid===W.id),btd=(F.hiP.bigTD||[]).find(z=>z.tid===W.id&&z.y>=45);
    if(dtd&&!s.join(' ').includes(dtd.who))say('swing',dtd.k==='pick6'?(x.m>=17&&dtd.q>=3?`${dtd.who} added a pick-six in the ${PW_Q[dtd.q]}.`:lpick(seeded((dtd.who||"").length*31+dtd.q*7+(x.m||0)),[`${dtd.who} flipped the game with a pick-six in the ${PW_Q[dtd.q]}.`,`The turning point was ${possN(dtd.who)} pick-six in the ${PW_Q[dtd.q]}.`,`${dtd.who} took an interception back for a touchdown in the ${PW_Q[dtd.q]}, and the game turned.`])):dtd.k==='fumTD'?`${dtd.who} swung the momentum with a fumble-return touchdown in the ${PW_Q[dtd.q]}.`:`${dtd.who} broke it open with ${aOf(dtd.y)} ${dtd.y}-yard ${dtd.what} return touchdown.`);
    else if(btd&&!s.join(' ').includes(`${btd.y}-yard`))say('swing',btd.k==='pass'?`The knockout blow was a ${btd.y}-yard touchdown strike from ${btd.a} to ${btd.b}.`:`The backbreaker was a ${btd.y}-yard touchdown burst from ${btd.a}.`);}
  /* 3: the players */
  const ln=(z,pos)=>fxLine(z.o,pos||z.p.pos),nm=p=>s.join(' ').includes(fname(p))?p.l:fname(p);   /* second reference: last name only */
  if(F.bkW)say('bk',`${nm(F.bkW.bk)===F.bkW.bk.l?F.bkW.bk.l:`Backup quarterback ${fname(F.bkW.bk)}`}${F.qbW&&!duel?` (${ln(F.qbW,'QB')})`:''} stepped in for ${fname(F.bkW.st)} and kept ${possT(W)} ${rd>=0?'postseason alive':'offense rolling'}.`);
  if(duel)say('duel',P([`${nm(F.qbW.p)} threw for ${F.qbW.o.pY} yards and ${F.qbW.o.pT||0} touchdown${F.qbW.o.pT===1?'':'s'}. ${nm(F.qbL.p)} was every bit as good for ${cL}: ${F.qbL.o.pY} yards and ${F.qbL.o.pT||0} touchdown${F.qbL.o.pT===1?'':'s'}.`,
    `Two quarterbacks, ${(F.qbW.o.pY+F.qbL.o.pY).toLocaleString()} passing yards: ${nm(F.qbW.p)} (${ln(F.qbW,'QB')}) for ${cW}, ${nm(F.qbL.p)} (${ln(F.qbL,'QB')}) for ${cL}.`]));
  else if(x.hero&&(!F.bkW||x.hero.p.id!==F.bkW.bk.id))say('hero',R('pwhero',[`${nm(x.hero.p)} (${ln(x.hero)}) was the best player on the field.`,`${nm(x.hero.p)} led ${cW} with ${ln(x.hero)}.`,`${nm(x.hero.p)} did the most damage: ${ln(x.hero)}.`,`${cW} leaned on ${nm(x.hero.p)}, who finished with ${ln(x.hero)}.`,`The difference was ${nm(x.hero.p)}: ${ln(x.hero)}.`,`${nm(x.hero.p)} put up ${ln(x.hero)}, and ${cL} had no answer.`,`${cW} got ${ln(x.hero)} from ${nm(x.hero.p)}.`,`${nm(x.hero.p)} was everywhere: ${ln(x.hero)}.`,`It was ${possN(nm(x.hero.p))} game: ${ln(x.hero)}.`]));
  {const rc=[F.rcvW,F.rcvL].filter(z=>z&&((z.o.cY||0)>=140||(z.o.cT||0)>=3)&&(!x.hero||z.p!==x.hero.p))[0];if(rc)say('rcv',`${nm(rc.p)} caught ${rc.o.c} pass${rc.o.c===1?'':'es'} for ${rc.o.cY} yard${rc.o.cY===1?'':'s'}${rc.o.cT?` and ${rc.o.cT} touchdown${rc.o.cT===1?'':'s'}`:''}${rc.sd===lS?` for ${cL}`:''}.`);}
  {const rb=[F.rbW,F.rbL].filter(z=>z&&(z.o.rY||0)>=130&&(!x.hero||z.p!==x.hero.p))[0];if(rb)say('rb',`${nm(rb.p)} ran for ${rb.o.rY} yard${Math.abs(rb.o.rY)===1?'':'s'}${rb.sd===lS?` for ${cL}`:''}.`);}
  if(F.defW&&((F.defW.o.dI||0)>=2||(F.defW.o.sk||0)>=3))say('def',`${nm(F.defW.p)} had ${[F.defW.o.dI?`${F.defW.o.dI} interception${F.defW.o.dI===1?'':'s'}`:'',F.defW.o.sk>=1?`${F.defW.o.sk} sack${F.defW.o.sk===1?'':'s'}`:''].filter(Boolean).join(' and ')} for the ${W.name} defense.`);
  if(!duel&&x.lh&&(x.lh.v>=24)&&!s.join(' ').includes(fname(x.lh.p)))say('lh',lpick(r,[`${cL} got ${ln(x.lh)} from ${fname(x.lh.p)}. It was not enough.`,`${fname(x.lh.p)} did his part for ${cL} with ${ln(x.lh)}.`,`On the losing side, ${fname(x.lh.p)} finished with ${ln(x.lh)}.`]));
  if(F.missL.length&&rd<3)say('miss',`Playing without ${posW(F.missL[0].pos)} ${fname(F.missL[0])} finally caught up to ${cL}.`);
  /* 4: the numbers that swung it */
  if(F.to(lS)-F.to(wS)>=2)say('to',lpick(r,[`${cL} turned it over ${times(F.to(lS))}${F.to(wS)===0?`; ${cW} did not turn it over once`:''}.`,`${cW} won the turnover battle ${F.to(lS)}–${F.to(wS)}.`,`${cL} gave the ball away ${times(F.to(lS))}${F.to(wS)===0?`, and ${cW} never did`:''}.`,`Turnovers decided a lot of it: ${cL} ${F.to(lS)}, ${cW} ${F.to(wS)}.`,`${cW} cashed in on ${nWord(F.to(lS))} ${cL} turnovers.`]));
  else if(F.yds(lS)-F.yds(wS)>=60)say('yds',lpick(r,[`${cL} outgained ${cW} ${yd(lS)} yards to ${yd(wS)} and still lost.`,`${cL} won the yardage battle, ${yd(lS)} to ${yd(wS)}, and lost anyway.`,`The yardage favored ${cL}, ${yd(lS)} to ${yd(wS)}. The scoreboard did not.`]));
  if(F.wx&&(F.wx[0]==='snow'||F.wx[0]==='rain'))say('wx',F.wx[0]==='snow'?R('pwsnow',[`It was snowing at kickoff.`,`They played it in the snow.`,`Snow fell for most of the afternoon.`,`The snow never let up.`]):R('pwrain',[`It rained all game.`,`They played it in a steady rain.`,`The rain never stopped.`,`It was a wet one from start to finish.`]));
  /* a single-game record only means something once the book has a season behind it */
  if(lgAge()>=1)F.rec.slice(0,1).forEach(z=>{const lb={pY:'passing yards',pT:'touchdown passes',rY:'rushing yards',rT:'rushing touchdowns',c:'catches',cY:'receiving yards',cT:'touchdown catches',sk:'sacks',dI:'interceptions',tk:'tackles',fg:'field goals'}[z.k]||RSHORT[z.k];say('rec',lpick(r,[`${possN(fname(z.p))} ${z.e.v} ${lb} are a league single-game record.`,`Nobody in league history has had more ${lb} in a game than ${possN(fname(z.p))} ${z.e.v}.`,`${fname(z.p)} set the league's single-game mark with ${z.e.v} ${lb}.`]));});
  if(g.sgm&&G.year-(G.scorY||G.recStart)>=5)say('sgm',`No game in league history had ever ended ${sc}.`);
  /* 5: what it means */
  const nx=(next||[]).find(n=>n.h===W.id||n.a===W.id),op=nx?T(nx.h===W.id?nx.a:nx.h):null,nxl=rd===0?'divisional round':rd===1?`${CONF_S[W.conf]} title game`:CUP;
  const ms=pwMilestone(W,rd);
  if(rd===2)say('next',`${cW} ${vb(W,'is','are')} going to the ${CUP}.${ms?' '+ms:''}`);
  else if(op)say('next',`${cW} ${nx.h===W.id?vb(W,'hosts','host'):vb(W,'visits','visit')} ${cn(op)} in the ${nxl}.${ms?' '+ms:''}`);
  else if(ms)say('next',ms);
  if(rd<3)say('end',rd===1&&x.sL===1?`${cL} earned the bye and the home field and ${vb(L,'is','are')} out after one game, at ${recStr(L)}.`:R('pwend',[`${possT(L)} season ends at ${recStr(L)}.`,`${cL} ${vb(L,'finishes','finish')} ${recStr(L)}.`]));
  if(!big)return [s.join(' ')];
  const cut=Math.min(s.length-2,Math.max(2,Math.ceil(s.length/2)));return [s.slice(0,cut).join(' '),s.slice(cut).join(' ')];
}

/* ---------- after each playoff round: one combined headline ---------- */
function roundFeature(rd){
  const P=G.po,R0=(G.recaps||[])[(G.recaps||[]).length-1];if(!P||!R0||rd>2)return;
  const ids=new Set((P.rounds[rd]||[]).map(g=>g.id));
  const st=roundRecap(rd);if(!st)return;   /* the Gridiron Bowl preview now arrives after the team introductions */
  R0.stories=[st,...(R0.stories||[]).filter(x=>!(x.k==='po'||(['perf','comeback','upset'].includes(x.k)&&ids.has(x.gid))))];
}
function roundRecap(rd){
  const P=G.po,games=P.rounds[rd]||[],next=P.rounds[rd+1]||[];if(!games.length)return null;
  const r=seeded(G.year*613+rd*71+3),Pk=a=>pickS(r,a.filter(Boolean)),rot=fxRot(r),L=fxLay(),me=G.user,meT=T(me),sd=fxSd,od=fxOdds(),Rt=fxRate();
  const rdl=rd===0?'wild card round':rd===1?'divisional round':'conference championship round',nxl=rd===0?'divisional round':rd===1?'conference championships':CUP,ttl=rd===0?'Wild card':rd===1?'Divisional':'Conference championship';
  const X=games.map(g=>{const W=T(g.w),Lz=T(g.l),side=g.w===g.h?1:0,hero=(topOf(g,side)||[])[0]||null,lh=(topOf(g,1-side)||[])[0]||null,m=Math.abs(g.hs-g.as),sW=sd(W.id),sL=sd(Lz.id),cb=g.cb||0;
    const tags=[g.ot?'OT':m<=3?'Thriller':'',sW-sL>=3?'Upset':'',cb>=14?'Comeback':'',m>=17?'Rout':''].filter(Boolean);
    const type=g.ot||m<=3?'thr':sW-sL>=3?'ups':cb>=14?'cb':m>=17?'rout':'std';
    return {g,W,L:Lz,m,sW,sL,cb,road:g.w===g.a,hero,lh,tags,type,sc:fxSc(g),ht:hero?`${fname(hero.p)} (${fxLine(hero.o,hero.p.pos)})`:'',hs:hero?`${fname(hero.p)} · ${shortLine(hero.o,hero.p.pos)}`:'',d:(g.ot?30:0)+Math.max(0,20-m)+(sW-sL>=3?18:0)+(cb>=14?15:0)+(W.id===me||Lz.id===me?40:0)+r()*6};});
  const S=X.slice().sort((a,b)=>b.d-a.d),n=X.length,rc=X.filter(x=>x.road).length,ups=X.filter(x=>x.sW-x.sL>=3),top=S[0],mine=X.find(x=>x.W.id===me||x.L.id===me);
  const alive=[...new Set(next.flatMap(g=>[g.h,g.a]))],rank=alive.slice().sort((a,b)=>(od.t[b]||0)-(od.t[a]||0)),fav=T(rank[0]);
  const H=[];
  if(mine&&(rd===2||r()<.6))H.push(mine.W.id===me?(rd===2?`${cn(meT)} ${vb(meT,'is','are')} going to the ${CUP}`:`${cn(meT)} ${vb(meT,'survives','survive')} and ${vb(meT,'advances','advance')}`):`the run ends for ${cn(meT)}`);
  if(rd===2&&next[0])H.push(`${cn(T(next[0].h))} and ${cn(T(next[0].a))} will play for the title`,`the ${CUP} is set`);
  if(ups.length>=2)H.push(`${nWord(ups.length)} upsets blow up the bracket`,`so much for seeding`);
  else if(ups.length===1)H.push(`No. ${ups[0].sW} ${cn(ups[0].W)} ${vb(ups[0].W,'stuns','stun')} No. ${ups[0].sL} ${cn(ups[0].L)}`,`${cn(ups[0].W)} ${vb(ups[0].W,'crashes','crash')} the party`);
  if(!ups.length&&!rc)H.push(`home field holds everywhere`,`the favorites take care of business`);
  if(rc>n/2)H.push(`road teams take over`);
  {const bh=X.filter(x=>x.hero).sort((a,b)=>b.hero.v-a.hero.v)[0];if(bh)H.push(`${fname(bh.hero.p)} puts ${cn(bh.W)} on his back`);}
  if(top.type==='thr')H.push(`${cn(top.W)} ${vb(top.W,'survives','survive')} ${cn(top.L)}${top.g.ot?' in overtime':''}`,`a classic in ${T(top.g.h).city}`);
  const big=X.slice().sort((a,b)=>b.m-a.m)[0];
  if(big.m>=17)H.push(`${cn(big.W)} ${vb(big.W,'sends','send')} a message`);
  if(!H.length)H.push(`${nWord(n)} games, ${nWord(n)} teams sent home`);
  const h=`${ttl} recap: ${Pk(H)}`;
  /* lede */
  L.p((ups.length>=2?Pk([`So much for seeding. ${cap1(nWord(ups.length))} lower seeds won in the ${rdl}, and the ${nxl} will look nothing like the bracket predicted.`,`The ${rdl} had ${nWord(ups.length)} upsets, and the top of the bracket is thinner than it was a week ago.`])
    :!ups.length&&!rc?Pk([`Home field held. All ${nWord(n)} hosts won in the ${rdl}, and the top of the bracket is intact heading into the ${nxl}.`,`No surprises this time. The ${nWord(n)} home teams all moved on from the ${rdl}.`])
    :rc>n/2?Pk([`${cap1(nWord(rc))} road teams won in the ${rdl}. The teams that earned home games are finding out how little that guarantees.`,`Home field was worth very little in the ${rdl}: ${nWord(rc)} of ${nWord(n)} visitors won.`])
    :Pk([`The ${rdl} is done: ${nWord(n)} games, ${nWord(n)} seasons ended, and ${nWord(alive.length)} teams still standing.`,`${cap1(nWord(n))} games down. ${cap1(nWord(alive.length))} teams are left, and the ${nxl} ${rd!==1?'is':'are'} next.`]))
    +' '+Pk([`The headline was ${cn(top.W)} ${top.sc} over ${cn(top.L)}${top.g.ot?' in overtime':''}.`,`Start with ${cn(top.W)} and ${cn(top.L)}, the game everyone will still be talking about next week.`,`Here is how every game went, and what it sets up.`]));
  const scoreFirst=r()<.5;
  if(scoreFirst)L.b('scores');
  L.h(Pk([`Game by game`,`How it happened`,`Every game, in order of drama`]));
  S.forEach((x,i)=>{pwWrite(x,rd,next,r,i===0&&x.d>=20,rot).forEach(t=>L.p(t));if(i===0)L.b('q0');});
  if(!scoreFirst)L.b('scores');
  L.b('out');
  /* what's next */
  L.h(Pk([`What comes next`,`The ${nxl}`,`Who is left`]));
  [0,1].forEach(c=>{const gs=next.filter(g=>g.conf===c);if(!gs.length)return;
    L.p(`${rd===1?`${CONF_S[c]} championship:`:`In the ${CONF_S[c]}:`} `+gs.map(g=>{const H2=T(g.h),A2=T(g.a),wp=fxWP(Rt,g.h,g.a,false),met=wxMeetLine(g.h,g.a);
      return `No. ${sd(A2.id)} ${cn(A2)} at No. ${sd(H2.id)} ${cn(H2)}, where we give the home team ${aOf(Math.round(wp*100))} ${fxPct(wp)} chance${met?` (${met})`:''}`;}).join('; ')+'.');});
  if(rd===2&&next[0]){const g=next[0],H2=T(g.h),A2=T(g.a),wp=fxWP(Rt,g.h,g.a,true),fv=wp>=.5?H2:A2,met=wxMeetLine(g.h,g.a);
    L.p(`${Pk([`So it is ${cn(A2)} against ${cn(H2)} for the ${G.year} ${CUP}, on a neutral field.`,`The ${CUP} is set: ${cn(A2)}, champions of the ${CONF_S[A2.conf]}, against ${cn(H2)}, champions of the ${CONF_S[H2.conf]}.`])} We make ${cn(fv)} ${aOf(Math.round(Math.max(wp,1-wp)*100))} ${fxPct(Math.max(wp,1-wp))} favorite${met?` (${met})`:''}. ${Pk([`A full preview comes once the teams have been introduced.`,`The full preview lands when the two teams take the stage.`,`We will break the whole thing down before kickoff.`])}`);}
  L.b('next');
  L.p(Pk([`${cn(fav)} ${vb(fav,'is','are')} now the title favorite at ${fxPct(od.t[fav.id]||0)}.`,`The new odds have ${cn(fav)} on top at ${fxPct(od.t[fav.id]||0)}${rank[1]!=null?`, with ${cn(T(rank[1]))} next at ${fxPct(od.t[rank[1]]||0)}`:''}.`]));
  L.b('alive');
  const missNext=alive.map(id=>({t:T(id),m:wxMissing(id)})).filter(x=>x.m.length);
  if(missNext.length)L.p(`Health check heading into the ${nxl}: ${missNext.slice(0,2).map(x=>`${cn(x.t)} ${vb(x.t,'is','are')} still missing ${posW(x.m[0].pos)} ${fname(x.m[0])}`).join('; ')}.`);
  if(mine)L.p(mine.W.id===me?Pk([`For ${cn(meT)}, ${nWord(3-rd)} more win${3-rd===1?'':'s'} and it is a championship.`,`${cn(meT)} ${vb(meT,'is','are')} still alive, and that is all that matters this time of year.`]):`For ${cn(meT)}, the offseason starts when the ${CUP} is over.`);
  else if(alive.includes(me))L.p(`${cn(meT)} had the week off. The wait is over now.`);
  L.b('q1');
  const quotes=[[coachN(top.W),`${cn(top.W)} general manager`,qpick(r,[`Beating ${cn(top.L)} in ${top.g.ot?'overtime':`the ${rdl}`} takes everything you've got. We're still standing.`,`Survive and advance. Getting past ${cn(top.L)} ${tv(cn(top.L),'was')} the whole job this week.`,top.road?`Winning in ${top.L.city} in January tells you who this locker room is.`:`Our guys didn't blink when ${cn(top.L)} pushed back. Now we get ready for the ${nxl}.`])],
    ...(top.hero?[[fname(top.hero.p),`${top.hero.p.pos}, ${cn(top.W)}`,qpick(r,[`In January you empty the tank. ${cn(top.L)} made us earn every yard of that ${top.sc} win.`,`We didn't come this far to go home in the ${rdl}. Onto the ${nxl}.`,`When the lights get bright, that's when you want the ball.`])]]:[[coachN(top.L),`${cn(top.L)} general manager`,qpick(r,[`Credit ${cn(top.W)}. They made the plays that mattered and our season is over.`,`This locker room deserved a better ending than ${top.sc}. That's going to sting all spring.`])]])];
  return mkStory({k:'porecap',tag:'Playoffs',s:130,h,dek:Pk([`All ${nWord(n)} games, the players who decided them, and the matchups they set up.`,`Every score, every exit, and the new title odds.`,`Who moved on, who went home, and what the ${nxl} look${rd!==1?'s':''} like.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{rd,scores:X.map(x=>[x.g.id,x.tags,x.hs]),out:X.map(x=>x.L.id),next:next.map(g=>[g.h,g.a,g.conf,fxWP(Rt,g.h,g.a,rd===2),wxMeetNote(g.h,g.a)]),odds:rank.map(id=>[id,sd(id),od.t[id]||0,od.c[id]||0]),win:S.map(x=>[x.W.id,x.sc]),av:Math.floor(r()*3)},

    facts:[['Road wins',rc],['Upsets',ups.length],['Closest',S.slice().sort((a,b)=>a.m-b.m)[0].sc],['Favorite',fav.abbr]],tids:[top.W.id],act:null});
}

/* ---------- Gridiron Bowl preview: after the conference championships ---------- */
/* once the teams have been introduced (or the intros skipped), the preview becomes the headline */
function bowlFeature(){try{const R0=(G.recaps||[])[(G.recaps||[]).length-1];if(!R0||!G.po||G.po.round!==3)return;
  if((R0.stories||[]).some(x=>x.k==='gbpreview'&&x.y===G.year))return;const st=bowlPreview();if(st)R0.stories=[st,...(R0.stories||[])];UI.homeTab='news';}catch(e){console.error(e);}}
const roman=n=>{const M=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let o='';M.forEach(([v,c])=>{while(n>=v){o+=c;n-=v;}});return o;};
/* Every Gridiron Bowl has its own logo, built from its number: tall block numerals with depth, and a scene painted inside
   them (a skyline, mountains, palms, desert buttes, surf or pines) in one of eight color schemes, under the wordmark. The same
   number always draws the same logo wherever it appears (the Bowls list, the preview story and its cover).
   No filters: Safari drops filtered art inside story sheets. */
const GBL_GLY={I:[16,'M0 0H16V80H0Z'],V:[52,'M0 0H17L26 52L35 0H52L34 80H18Z'],X:[54,'M0 0H17L27 28L37 0H54L36 40L54 80H37L27 52L17 80H0L18 40Z'],L:[40,'M0 0H16V64H40V80H0Z'],C:[46,'M0 0H46V16H16V64H46V80H0Z'],D:[48,'M0 0H34L48 14V66L34 80H0ZM16 16V64H30L32 62V18L30 16Z'],M:[66,'M0 0H17L33 34L49 0H66V80H50V30L33 62L16 30V80H0Z']};
/* sky top, sky bottom, front silhouette, back silhouette, depth, sun */
const GBL_PAL=[['#E8452C','#FBC66A','#7A1430','#C23A48','#4E0D1E','#FFE9A8'],['#17968C','#9BE6AE','#B3206A','#E5523F','#0A4F56','#F4FBD0'],['#E0457A','#8B5FD0','#2B1764','#6A3FB8','#1A0D40','#FFD0E4'],['#2A5BD0','#8ED8F5','#0E2A6B','#2C55B5','#081A47','#FFFFFF'],['#1C8F58','#DDEB72','#0B4A2E','#1C7A4B','#073220','#FFFBD0'],['#F07B1E','#FBE08A','#7A2A0A','#BF5216','#4F1905','#FFF6D0'],['#55779C','#DCEBF7','#1F3550','#46668C','#132235','#FFFFFF'],['#1B1B5E','#C43A8E','#0A0A30','#43197C','#060620','#FFD9F0']];
function bowlLogo(no,mini,tight){   /* tight: crop the empty sides, for spots where the logo should fill the height */
  no=Math.max(1,no|0);const R=roman(no),P=GBL_PAL[(no*3)%8],scene=(no-1)%6,deco=(no+Math.floor((no-1)/6))%4;
  let sd=no*9301+49297;const rnd=()=>{sd=(sd*233280+12345)%2147483647;return (sd%10007)/10007;},f=n=>(+n).toFixed(1);
  /* the numerals, laid out on a row 80 tall */
  let W=0,d='';[...R].forEach((ch,k)=>{const g=GBL_GLY[ch]||GBL_GLY.I;if(k)W+=5;d+=g[1].replace(/([MLHV])([-\d.]+)(?: ([-\d.]+))?/g,(m,c,a,b)=>c==='V'?c+a:c==='H'?c+f(+a+W):c+f(+a+W)+' '+b);W+=g[0];});
  const sc=Math.min(1,212/W),x0=120-W*sc/2,y0=76-40*sc;
  /* the scene behind them, W wide and 80 tall, clipped to the numerals */
  const [st,sb,s1,s2,dp,sun]=P,sx=W*(.25+.5*rnd()),L=[];
  if(deco===1)L.push(`<g stroke="${sun}" stroke-width="2.4" opacity=".3">${[...Array(11)].map((_,q)=>{const a=Math.PI*(q+.5)/11;return `<path d="M${f(sx)} 58L${f(sx-200*Math.cos(a))} ${f(58-200*Math.sin(a))}"/>`;}).join('')}</g>`);
  if(deco===2)L.push(`<g fill="${sun}" opacity=".22"><path d="M0 14H${f(W)}V20H0Z"/><path d="M0 28H${f(W)}V32H0Z"/><path d="M0 40H${f(W)}V42H0Z"/></g>`);
  if(deco===3)L.push(`<g fill="${sun}">${[...Array(Math.ceil(W/9))].map(()=>`<circle cx="${f(W*rnd())}" cy="${f(4+34*rnd())}" r="${f(.5+.6*rnd())}"/>`).join('')}</g>`);
  L.push(`<circle cx="${f(sx)}" cy="${scene===4?52:46}" r="${deco===3?9:15}" fill="${sun}" opacity="${deco===3?1:.92}"/>`);
  const strip=(fn,step)=>{let o='',x=-4;while(x<W+4){const w=step*(.7+.6*rnd());o+=fn(x,w);x+=w;}return o;};
  if(scene===0){   /* skyline */
    L.push(`<g fill="${s2}">${strip((x,w)=>`<path d="M${f(x)} 80V${f(34+20*rnd())}H${f(x+w)}V80Z"/>`,9)}</g>`);
    L.push(`<g fill="${s1}">${strip((x,w)=>{const h=22+34*rnd(),sp=rnd()<.25;return `<path d="M${f(x)} 80V${f(80-h)}H${f(x+w-1.2)}V80Z"/>${sp?`<path d="M${f(x+w/2-.9)} ${f(80-h)}V${f(70-h)}H${f(x+w/2+.3)}V${f(80-h)}Z"/>`:''}`;},8)}</g>`);
    L.push(`<g fill="${sun}" opacity=".75">${[...Array(Math.ceil(W/5))].map(()=>`<path d="M${f(W*rnd())} ${f(60+16*rnd())}h1.4v1.8h-1.4z"/>`).join('')}</g>`);}
  else if(scene===1){   /* mountains */
    const ridge=(base,amp,step,col,snow)=>{let pts=`M-4 80L-4 ${f(base)}`,caps='',x=-4;while(x<W+4){const w=step*(.7+.6*rnd()),h=amp*(.55+.45*rnd()),px=x+w/2,py=base-h;pts+=`L${f(px)} ${f(py)}L${f(x+w)} ${f(base-amp*.15*rnd())}`;if(snow)caps+=`<path d="M${f(px)} ${f(py)}L${f(px+w*.16)} ${f(py+h*.3)}L${f(px+w*.04)} ${f(py+h*.22)}L${f(px-w*.07)} ${f(py+h*.32)}L${f(px-w*.16)} ${f(py+h*.3)}Z" fill="#FFFFFF" opacity=".9"/>`;x+=w;}return `<path d="${pts}L${f(W+4)} 80Z" fill="${col}"/>${caps}`;};
    L.push(ridge(58,34,30,s2,true),ridge(72,22,22,s1,false));}
  else if(scene===2){   /* palms */
    L.push(`<path d="M-4 80V70Q${f(W/2)} 62 ${f(W+4)} 70V80Z" fill="${s2}"/>`);
    L.push(`<g stroke="${s1}" fill="none" stroke-linecap="round">${strip((x,w)=>{const h=30+26*rnd(),bx=x+w/2,tx=bx+(rnd()-.5)*8,ty=76-h;let o=`<path d="M${f(bx)} 80Q${f(bx+(tx-bx)*.2)} ${f(ty+h*.5)} ${f(tx)} ${f(ty)}" stroke-width="2"/>`;for(let q=0;q<7;q++){const a=Math.PI*(1.05+.9*q/6+.06*(rnd()-.5)),l=9+4*rnd();o+=`<path d="M${f(tx)} ${f(ty)}Q${f(tx+l*.6*Math.cos(a))} ${f(ty+l*.9*Math.sin(a)-2)} ${f(tx+l*Math.cos(a))} ${f(ty+l*.5*Math.sin(a)+5)}" stroke-width="1.7"/>`;}return o;},20)}</g>`);}
  else if(scene===3){   /* desert buttes */
    const butte=(col,lo,hi,step)=>`<g fill="${col}">${strip((x,w)=>{const h=lo+(hi-lo)*rnd(),t=80-h,a=w*.14,g=w*.3*rnd();return `<path d="M${f(x)} 80L${f(x+a*.4)} ${f(t+h*.45)}L${f(x+a)} ${f(t+h*.4)}L${f(x+a*1.3)} ${f(t)}H${f(x+w-g-a*1.3)}L${f(x+w-g-a)} ${f(t+h*.4)}L${f(x+w-g-a*.4)} ${f(t+h*.45)}L${f(x+w-g)} 80Z"/>`;},step)}</g>`;
    L.push(butte(s2,22,46,26),`<path d="M-4 80V72H${f(W+4)}V80Z" fill="${s1}"/>`,butte(s1,10,26,18));}
  else if(scene===4){   /* surf */
    const wave=(y,amp,len,col,op)=>{let o=`M-6 80V${f(y)}`,x=-6,up=true;while(x<W+6){o+=`Q${f(x+len/2)} ${f(y+(up?-amp:amp))} ${f(x+len)} ${f(y)}`;x+=len;up=!up;}return `<path d="${o}V80Z" fill="${col}" opacity="${op}"/>`;};
    L.push(wave(52,3,16,s2,.9),wave(60,4,20,s1,.75),wave(68,4,14,s2,1),wave(74,3,18,s1,1));
    const bx=W*(.2+.6*rnd());L.push(`<path d="M${f(bx)} 50V32L${f(bx+10)} 50ZM${f(bx-1.5)} 50V36L${f(bx-8)} 50Z" fill="#FFFFFF"/><path d="M${f(bx-9)} 51.5H${f(bx+11)}L${f(bx+8)} 55H${f(bx-6)}Z" fill="${dp}"/>`);}
  else{   /* pines */
    const row=(col,lo,hi,step,base)=>`<g fill="${col}">${strip((x,w)=>{const h=lo+(hi-lo)*rnd(),c=x+w/2,t=base-h;return `<path d="M${f(c)} ${f(t)}L${f(c+w*.34)} ${f(t+h*.38)}H${f(c+w*.16)}L${f(c+w*.46)} ${f(t+h*.7)}H${f(c+w*.2)}L${f(c+w*.56)} ${f(base)}H${f(c-w*.56)}L${f(c-w*.2)} ${f(t+h*.7)}H${f(c-w*.46)}L${f(c-w*.16)} ${f(t+h*.38)}H${f(c-w*.34)}Z"/>`;},step)}<path d="M-4 ${base}H${f(W+4)}V80H-4Z"/></g>`;
    L.push(row(s2,30,52,13,74),row(s1,18,36,11,80));}
  /* mini: the numerals alone, cropped tight, for small spots like the preview's last-five table */
  const vb=mini?`${f(x0-3)} ${f(y0-3)} ${f(W*sc+12)} ${f(80*sc+12)}`:tight?'40 2 160 122':'0 0 240 128';
  return uniqSVG(`<svg class="gblogo${mini?' mini':''}" viewBox="${vb}" role="img" aria-label="${CUP} ${R}"><defs><linearGradient id="gbg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".45" stop-color="#E4E8EE"/><stop offset=".72" stop-color="#9AA3AF"/><stop offset="1" stop-color="#F4F6F9"/></linearGradient><linearGradient id="gbs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${st}"/><stop offset="1" stop-color="${sb}"/></linearGradient><linearGradient id="gbh" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".5"/><stop offset=".4" stop-color="#FFFFFF" stop-opacity="0"/></linearGradient><clipPath id="gbc"><path d="${d}"/></clipPath></defs>
${mini?'':`<text x="120" y="19" text-anchor="middle" textLength="150" lengthAdjust="spacingAndGlyphs" style="font:800 15px var(--display)" fill="#F4F6F9">GRIDIRON BOWL</text>
`}<g transform="translate(${f(x0)} ${f(y0)}) scale(${sc.toFixed(3)})">${[6,5,4,3,2,1].map(q=>`<path d="${d}" transform="translate(${f(q*.9)} ${f(q*.9)})" fill="${q===6?'#05070A':dp}" stroke="${q===6?'#05070A':dp}" stroke-width="${q===6?2.4:1}" stroke-linejoin="round"/>`).join('')}
<path d="${d}" fill="url(#gbs)"/><g clip-path="url(#gbc)">${L.join('')}<path d="M-4 0H${f(W+4)}V80H-4Z" fill="url(#gbh)"/></g><path d="${d}" fill="none" stroke="url(#gbg)" stroke-width="2.2" stroke-linejoin="round"/></g>
</svg>`);}
/* History > Awards > Bowls: every Gridiron Bowl, newest first. AGC team on the left, NGC on the right, the numeral lockup between
   them, the loser's logo grayed out. Panels carry their own dark colors so the gold numeral reads the same in both themes. */
function bowlList(){
  const H=(G.history||[]).filter(h=>h&&G.teams[h.champ]).slice().sort((a,b)=>b.year-a.year),n=H.length;
  if(!n)return `<div class="card"><div class="card-h"><h3>${CUP}s</h3></div><div class="empty">The first ${CUP} has not been played yet.</div></div>`;
  /* a bowl trip is a conference title, so a team's count at the time is its bowl appearances up to that year */
  const nth=(t,y)=>ordW(H.filter(x=>x.year<=y&&(x.champ===t.id||x.ru===t.id)).length);
  const side=(t,won,pts,cf,y)=>t?`<div class="gbl-s${won?' w':' l'}${t.id===G.user?' me':''}"><small>${nth(t,y)} ${CONF_S[cf]} title</small>${badge(t,'lg')}<b>${t.abbr}</b><em>${pts}</em>${won?`<u>${H.filter(x=>x.year<=y&&x.champ===t.id).length}× Champion</u>`:''}</div>`:`<div class="gbl-s l"><small>${CONF_S[cf]}</small></div>`;
  return `<div class="gbl">${H.map((h,i)=>{
    const W=T(h.champ),L=G.teams[h.ru]||null,m=/^(\d+)\D+(\d+)(.*)$/.exec(h.sc||''),ws=m?m[1]:'',ls=m?m[2]:'',ot=m&&/OT/.test(m[3]);
    /* the winner takes his own conference's side; the loser takes the other */
    const wl=W.conf===0,A=wl?W:L,N=wl?L:W;
    return `<div class="gbl-r" style="--ca:${A?fxCol(A):'#2A3442'};--cn:${N?fxCol(N):'#2A3442'}"><i class="gbl-bg ${wl?'a':'n'}"></i>${side(A,wl,wl?ws:ls,0,h.year)}<div class="gbl-m">${bowlLogo(n-i)}<span>${h.year}${ot?' · OT':''}</span></div>${side(N,!wl,wl?ls:ws,1,h.year)}</div>`;}).join('')}</div>`;}
function bowlPreview(){
  const P=G.po,g=(P.rounds[3]||[])[0],cg=P.rounds[2]||[];if(!g)return null;
  const A=T(g.h).conf===0?T(g.h):T(g.a),N=A.id===g.h?T(g.a):T(g.h),me=G.user,meT=T(me);
  const r=seeded(G.year*457+29),Pk=a=>pickS(r,a.filter(Boolean)),rot=fxRot(r),L=fxLay(),sd=fxSd,rk=fxRanks(),Rt=fxRate();
  const wpA=fxWP(Rt,A.id,N.id,true),fav=wpA>=.5?A:N,dog=fav===A?N:A,fpv=Math.max(wpA,1-wpA);
  const path=t=>[0,1,2].map(i=>{const x=(P.rounds[i]||[]).find(q=>q.h===t.id||q.a===t.id);return x?[RNAMES[i].replace(' round','').replace('Conference championships','Conf. title'),x.h===t.id?x.a:x.h,`${x.w===t.id?'W':'L'} ${fxSc(x)}${x.ot?' OT':''}`,x.id,x.h===t.id?0:1]:[RNAMES[i].replace(' round',''),null,'Bye',null,0];});
  const SA=fxStars(A.id),SN=fxStars(N.id),ra=teamRatings(A.id),rn=teamRatings(N.id);
  const pg=wxGB(G.year-1),st=gbStreak(A.id,N.id),meets=gbMeets(A.id,N.id),titles=t=>wxTitles(t.id),apps=t=>wxGBApps(t.id).length,defend=pg?[A,N].find(t=>t.id===pg.champ):null;
  const met=wxRes(A.id).find(x=>x.opp===N.id);
  /* the Wire's pick */
  const ea=(A.pf/fxGP(A)+N.pa/fxGP(N))/2,en=(N.pf/fxGP(N)+A.pa/fxGP(A))/2,mid=(ea+en)/2,d=(Rt[A.id]-Rt[N.id])*PPO;
  let pkT=fpv<.58&&r()<.35?dog:fav,sa=Math.round(mid+d/2+(r()-.5)*6),sn=Math.round(mid-d/2+(r()-.5)*6);
  {let hi=Math.max(sa,sn,17),lo=Math.max(6,Math.min(sa,sn));if(hi-lo<1)hi=lo+3;if(hi-lo===1)hi+=2;sa=pkT===A?hi:lo;sn=pkT===A?lo:hi;}
  const H=[];
  if(st>=1)H.push(`a rematch a year in the making`,`${cn(A)} and ${cn(N)}, again`);
  if(defend)H.push(`${cn(defend)} ${vb(defend,'is','are')} one win from ${gbTitleStreak(defend.id)>=2?'another title':'a repeat'}`);
  if(!titles(A)&&!titles(N)&&lgAge()>=2)H.push(`somebody is getting a first ring`);
  if(sd(A.id)===1&&sd(N.id)===1)H.push(`the two best teams all year, one game left`);
  if(sd(dog.id)>=5)H.push(`can No. ${sd(dog.id)} ${cn(dog)} finish the run?`);
  if(rk.o(A.id)<=3&&rk.d(N.id)<=3)H.push(`${possT(A)} offense meets ${possT(N)} defense`);
  else if(rk.o(N.id)<=3&&rk.d(A.id)<=3)H.push(`${possT(N)} offense meets ${possT(A)} defense`);
  if(fpv<.56)H.push(`a coin flip for the title`);
  if(me===A.id||me===N.id)H.push(`${cn(meT)} ${vb(meT,'is','are')} one win from a title`);
  if(H.length<2)H.push(`${cn(A)} vs. ${cn(N)}, and everything you need to know`,`one game for everything`);
  const h=`${CUP} preview: ${Pk(H)}`;
  L.p(Pk([`It is ${cn(A)} against ${cn(N)} for the ${G.year} ${CUP}. ${cn(A)} went ${recStr(A)} and won the ${CONF_S[0]} as the No. ${sd(A.id)} seed. ${cn(N)} went ${recStr(N)} and came out of the ${CONF_S[1]} as the No. ${sd(N.id)} seed.`,
    `One game left. ${cn(A)} (${recStr(A)}) and ${cn(N)} (${recStr(N)}) are the last two teams standing, and we make ${cn(fav)} ${aOf(Math.round(fpv*100))} ${fxPct(fpv)} favorite on a neutral field.`,
    `${cap1(nWord(G.teams.length))} teams started in Week 1. Two are left: ${cn(A)}, champions of the ${CONF_S[0]}, and ${cn(N)}, champions of the ${CONF_S[1]}.`]));
  L.p([st>=1?`It is a rematch. These two met in last year's ${CUP}, and ${cn(T(pg.champ))} won ${pg.sc}.`:meets.length?`They have met on this stage before, most recently in ${meets[0].year}, ${aOf(meets[0].sc)} ${meets[0].sc} win for ${cn(T(meets[0].champ))}.`:'',
    defend&&st<1?`${cn(defend)} ${vb(defend,'is','are')} the defending champion${vb(defend,'','s')}.`:'',
    [A,N].map(t=>!apps(t)&&lgAge()>=2?`It is the first ${CUP} trip for ${cn(t)}.`:titles(t)?`${cn(t)} ${vb(t,'has','have')} won it ${titles(t)===1?'once':nWord(titles(t))+' times'} before.`:apps(t)?`${cn(t)} ${vb(t,'has','have')} been here before and lost.`:'').filter(Boolean).join(' '),
    met?`They also played in Week ${met.wk}: ${met.w?cn(A):cn(N)} won ${Math.max(met.pf,met.pa)}–${Math.min(met.pf,met.pa)}.`:`They did not meet in the regular season.`].filter(Boolean).join(' '));
  const tapeFirst=r()<.5;
  L.b(tapeFirst?'tape':'road');L.b('q0');
  L.h(Pk([`How they got here`,`The conference championships`,`Two title games, two winners`]));
  (r()<.5?[A,N]:[N,A]).forEach(t=>{const x=cg.find(q=>q.w===t.id);if(!x)return;const Lz=T(x.l),side=x.w===x.h?1:0,hero=(topOf(x,side)||[])[0],m=Math.abs(x.hs-x.as),ht=hero?`${fname(hero.p)} (${fxLine(hero.o,hero.p.pos)})`:'';
    L.p(`${Pk([`${cn(t)} won the ${CONF_S[t.conf]} with ${aOf(fxSc(x))} ${fxSc(x)} ${m>=17?'rout of':m<=3||x.ot?'escape against':'win over'} ${cn(Lz)}${x.ot?' in overtime':''}.`,`In the ${CONF_S[t.conf]} title game, ${cn(t)} beat ${cn(Lz)} ${fxSc(x)}${x.ot?' in overtime':''}.`])}${ht?` ${ht} ${Pk(['was the difference.','did the damage.','carried them there.'])}`:''} ${sd(t.id)===1?rot('one',[`The No. 1 seed did what No. 1 seeds are supposed to do.`,`Home field all the way, and they used every bit of it.`]):sd(t.id)>=5?`Three road wins as a No. ${sd(t.id)} seed. Nobody saw this coming.`:`${possT(Lz)} season ends one game short at ${recStr(Lz)}.`}`);});
  L.b(tapeFirst?'road':'tape');
  const ball=(O,D,so)=>{const q=so.qb,sk=so.sk,oR=rk.o(O.id),dR=rk.d(D.id),edge=oR+2<dR?`Edge: ${cn(O)}.`:dR+2<oR?`Edge: ${cn(D)}.`:`Call it even.`,mq=wxMissingQB(O.id),missO=wxMissing(O.id),mv=q?wxPlayerPulse(q,O):null;
    L.h(`When ${cn(O)} ${vb(O,'has','have')} the ball`);
    L.p(`${cn(O)} averaged ${(O.pf/fxGP(O)).toFixed(1)} points a game, ${ordW(oR)} in the league. ${q?`${fname(q)} (${fxSeas(q)}${mv&&mv.mvpRk===1?`, the regular-season MVP frontrunner`:mv&&mv.mvpRk>1&&mv.mvpRk<=3?`, No. ${mv.mvpRk} on the MVP board`:''}) runs it${mq?` with starter ${fname(mq)} sidelined`:''}`:''}${q&&sk?`, and ${fname(sk)} (${fxSeas(sk)}) is the player ${cn(D)} ${vb(D,'has','have')} to find on every snap`:''}${q?'. ':''}${missO.length&&!mq?`They are doing it without ${posW(missO[0].pos)} ${fname(missO[0])}. `:''}${cn(D)} allowed ${(D.pa/fxGP(D)).toFixed(1)} a game, ${ordW(dR)} in the league. ${edge}`);};
  if(r()<.5){ball(A,N,SA);ball(N,A,SN);}else{ball(N,A,SN);ball(A,N,SA);}
  L.h(Pk([`Players to watch`,`Six names to know`,`The stars`]));L.b('stars');
  {const xf=fxStars(dog.id).df||fxStars(dog.id).sk;if(xf)L.p(`${Pk(['The X-factor:','Keep an eye on','One name to remember:'])} ${fname(xf)}. ${cn(dog)} ${vb(dog,'needs','need')} a big game from the ${xf.pos} (${fxSeas(xf)}) to ${fpv>=.58?'pull the upset':'tip a game this close'}.`);}
  L.h(Pk([`The pick`,`Who wins`,`Our call`]));
  L.p(`${Pk([`The numbers say ${cn(fav)}, ${fxPct(fpv)} to ${fxPct(1-fpv)}.`,`Our model gives ${cn(fav)} ${aOf(Math.round(fpv*100))} ${fxPct(fpv)} chance.`])} ${pkT===fav?Pk([`We are not going to overthink it.`,`We agree with the numbers.`,`Sometimes the better team just wins.`]):Pk([`We are going the other way.`,`We do not buy it.`,`This is the year the underdog gets it done.`])} ${cn(pkT)} ${Math.max(sa,sn)}, ${cn(pkT===A?N:A)} ${Math.min(sa,sn)}.`);
  L.b('pick');
  /* ---- the rest of the show: the panel, the prop sheet, the MVP board, the history ---- */
  const no=(G.history||[]).filter(x=>x.year<G.year).length+1,SF=fav===A?SA:SN,SD=fav===A?SN:SA,sh=a=>a.map(v=>({v,z:r()})).sort((x,y)=>x.z-y.z).map(x=>x.v);
  const panel=sh(REPORTERS).slice(0,5).map(nm=>{const t=r()<clamp(fpv+.08,.5,.88)?fav:dog,w=Math.max(17,Math.round(mid+3+(r()-.5)*12)),m=1+Math.floor(r()*r()*17),l=Math.max(3,w-m),q=(t===A?SA:SN).qb,df=(t===A?SA:SN).df;
    return [nm,t.id,w,l,rot('pan',[q?`Too much ${q.l}.`:'',df?`${df.l} wrecks the game plan.`:'',`I trust the better line of scrimmage.`,t===dog?`Give me the underdog and the points. All of them.`:`The better team wins. It is not complicated.`,`It is close for a half. Then it is not.`,`Whoever has the ball last wins, and I think that is ${t.abbr}.`,t===dog?`Nobody believes in ${t.city}. I do.`:`${t.city} has been the best team since October.`,`One turnover decides it.`])];});
  const tally=[panel.filter(x=>x[1]===A.id).length,panel.filter(x=>x[1]===N.id).length];
  L.h(Pk([`The panel`,`What the Wire staff thinks`,`Five picks, five opinions`]));
  L.p(tally[0]===5||tally[1]===5?`It is unanimous. All five of our writers took ${cn(tally[0]===5?A:N)}, which is usually when the other team wins.`:`${Pk([`We asked five of our writers.`,`Five Wire writers, five picks.`])} ${cap1(nWord(Math.max(...tally)))} took ${cn(tally[0]>=tally[1]?A:N)} and ${nWord(Math.min(...tally))} took ${cn(tally[0]>=tally[1]?N:A)}.`);
  L.b('panel');L.b('q1');
  const asec=106+Math.floor(r()*16),anthem=`${Math.floor(asec/60)}:${String(asec%60).padStart(2,'0')}`,ypg=q=>q&&q.s&&q.s.gp?Math.round((q.s.pY||0)/q.s.gp/5)*5+.5:0;
  const drinks=sh(['Orange','Blue','Yellow','Purple','Clear','Red','Green']).slice(0,4).map((c,i)=>[c,['+175','+250','+400','+900'][i]]);
  /* a deep pool of oddities; each year's sheet draws a different handful, so no two title games read the same */
  const qA=SA.qb,qN=SN.qb,gA=coachN(A),gN=coachN(N),o2=(y,n)=>[['Yes',y],['No',n]],ou=(ln,o,u)=>[[`Over ${ln}`,o||'−110'],[`Under ${ln}`,u||'−110']],pgC=(wxGB(G.year-1)||{}).champ;
  const pool=[
    ['Coin toss',[['Heads','−105'],['Tails','−105']],'The only fair bet on the board.'],
    ['Anthem length',[[`Over ${anthem}`,'−120'],[`Under ${anthem}`,'+100']],Pk(['Hold the last note and the over cashes.','People have studied the rehearsal tape. Really.'])],
    ['Color of the drink dumped on the winning GM',drinks,Pk(['Somebody is ruining a very expensive jacket.','The equipment managers know. They are not talking.'])],
    ['First score of the game',[['Touchdown','−170'],['Field goal','+135'],['Safety','+6000']],''],
    ['Overtime',o2('+850','−1600'),fpv<.56?'In a game this close, the yes is tempting.':''],
    ['Longest field goal',ou(`${46+Math.floor(r()*5)}.5 yards`),''],
    qA&&ypg(qA)?[`${fname(qA)} passing yards`,ou(ypg(qA),'−115','−105'),'']:null,
    qN&&ypg(qN)?[`${fname(qN)} passing yards`,ou(ypg(qN)),'']:null,
    [`Times the broadcast says ${cn(dog)} “${vb(dog,'was','were')} counted out”`,ou('6.5','−140','+115'),''],
    ['A lineman scores a touchdown',o2('+1400','−4000'),'Somebody takes it every year.'],
    ['Winning GM cries on camera',o2('+220','−280'),''],
    ['A fan runs onto the field',o2('+500','−800'),''],
    ['Punts in the first quarter',ou('2.5','+105','−125'),''],
    ['The trophy gets dropped',o2('+7500','−20000'),'It has to happen eventually.'],
    ['First commercial after kickoff is for',[['A pickup truck','+150'],['Light beer','+200'],['A phone','+350'],['Insurance','+400']],'The networks sold these spots two years ago.'],
    ['First word of the MVP’s postgame interview',[['“Man”','+250'],['“First”','+300'],['“We”','+350'],['Anything else','−150']],Pk(['Our money is on a long exhale.','He will be out of breath. Bet accordingly.'])],
    ['Who the MVP thanks first',[['His teammates','+120'],['His family','+180'],['The fans','+600'],['His offensive line','+900']],''],
    ['Celebrity shown first in the crowd',[['An actor','+140'],['A musician','+170'],['A retired player','+260'],['A politician','+1200']],''],
    ['A marriage proposal on the stadium screen',o2('+260','−340'),'The answer is yes, presumably.'],
    ['A kick hits the upright',o2('+600','−900'),''],
    ['A missed extra point',o2('+330','−450'),''],
    ['Opening kickoff is a touchback',o2('−165','+135'),''],
    ['Highest-scoring quarter',[['1st','+400'],['2nd','+150'],['3rd','+350'],['4th','+180']],'The second quarter usually wins. Usually.'],
    ['Team to score last',[[A.abbr,fav===A?'−125':'+105'],[N.abbr,fav===N?'−125':'+105']],''],
    ['Total sacks, both teams',ou('4.5'),''],
    ['Longest touchdown of the night',ou(`${34+Math.floor(r()*10)}.5 yards`),''],
    ['Halftime show runs long',ou('13:30','−130','+105'),Pk(['It always runs long.','The producers swear it will not. It will.'])],
    [`Broadcast cuts to ${gA} in the suite`,ou(`${4+Math.floor(r()*4)}.5`,'+100','−120'),''],
    [`Broadcast cuts to ${gN} in the suite`,ou(`${4+Math.floor(r()*4)}.5`,'−105','−115'),''],
    ['Losing GM congratulates the winner within one minute',o2('−180','+150'),'Some losses take a little longer.'],
    ['Confetti color when the game ends',[[`${A.city} colors`,fav===A?'−130':'+110'],[`${N.city} colors`,fav===N?'−130':'+110'],['Silver and gold','+2500']],'The league prints both. One batch gets thrown away.'],
    [`The ${A.name} mascot falls over on camera`,o2('+1100','−3000'),''],
    [`The ${N.name} mascot falls over on camera`,o2('+1100','−3000'),''],
    ['A player is shown crying during the anthem',o2('−150','+120'),''],
    ['The announcers mention the weather',ou('3.5','−125','+100'),''],
    ['A challenge flag is thrown',o2('−400','+300'),''],
    ['Someone in the broadcast booth says “dynasty”',pgC!=null&&(pgC===A.id||pgC===N.id)?o2('−600','+400'):o2('+140','−170'),'']];
  const bets=sh(pool.filter(Boolean)).slice(0,5+Math.floor(r()*2));
  const mvp=[[SF.qb,'+110'],[SD.qb,fpv>=.6?'+320':'+210'],[SF.sk,'+750'],[SD.sk,'+1200'],[SF.df,'+2800'],[SD.df,'+3500']].filter(x=>x[0]).map(([p,o])=>[p.id,o]);
  L.h(Pk([`The prop sheet`,`Weird bets`,`Things you can somehow bet on`]));
  L.p(Pk([`The game is one thing. The prop sheet is another, and this year it runs to several pages. A few favorites.`,`You can bet on the game. You can also bet on things that have nothing to do with it.`,`Nobody watches the ${CUP} just for the football. The oddsmakers know it.`,`Every year the oddsmakers get a little more creative. This year's highlights.`]));
  L.b('bets');L.b('mvp');
  const past=(G.history||[]).filter(x=>x.year<G.year&&G.teams[x.champ]).sort((a,b)=>b.year-a.year).slice(0,5).map(x=>[x.year,x.champ,x.ru,x.sc||'',no-(G.year-x.year)]);
  const most=G.teams.map(t=>[t.id,wxTitles(t.id)]).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,4);
  if(past.length){L.h(Pk([`The history`,`Where this one fits`,`The record book`]));
    L.p(`${Pk([`This is ${CUP} ${roman(no)}.`,`It is the ${ordW(no)} ${CUP}.`])} ${most.length?(most.length>1&&most[1][1]===most[0][1]?(most[0][1]===1?`Nobody has won it more than once.`:`${most.filter(x=>x[1]===most[0][1]).map(x=>cn(T(x[0]))).join(' and ')} share the record with ${nWord(most[0][1])} titles each.`):(most[0][1]===1?`${cn(T(most[0][0]))} won the first one.`:`${cn(T(most[0][0]))} ${vb(T(most[0][0]),'has','have')} won it more than anyone, ${nWord(most[0][1])} times.`)):''} ${[A,N].map(t=>titles(t)?`A win would be title No. ${titles(t)+1} for ${cn(t)}.`:`${cn(t)} ${vb(t,'is','are')} playing for a first.`).join(' ')}`);
    L.b('hist');}
  if(me===A.id||me===N.id)L.p(`For ${cn(meT)}, this is the game the whole season was built for. One more.`);
  const quotes=[[coachN(A),`${cn(A)} general manager`,qpick(r,[`One more against ${cn(N)}. That's all anybody in ${A.city} is talking about.`,defend===A?`Everybody's been gunning for us since Week 1. Sixty minutes from doing it again.`:!titles(A)?`This city has waited long enough for a ${CUP}. We're not leaving empty-handed.`:'',`We've earned the right to share a field with ${cn(N)}. Now we have to earn the trophy.`,SN.qb?`Stopping ${SN.qb.l} for four quarters is the test. Our defense is ready for it.`:`Nobody remembers who lost the ${CUP}.`])],
    [coachN(N),`${cn(N)} general manager`,qpick(r,[`We respect ${cn(A)}. We're not afraid of them.`,defend===N?`Defending a title is harder than winning the first one, and we're sixty minutes away.`:sd(N.id)>=5?`They counted us out as a No. ${sd(N.id)} seed every round. Fine by us.`:!titles(N)?`Bringing the first ${CUP} back to ${N.city} would mean everything to this building.`:'',SA.qb?`${SA.qb.l} makes you pay for every mistake. We have to play our cleanest game of the year.`:`It's the same game we've played all season. Just louder.`])]];

  const star=so=>[so.qb,so.sk,so.df].filter(Boolean).map(p=>[p.id,fxSeas(p)]);
  return mkStory({k:'gbpreview',tag:'Playoffs',s:130,h,dek:Pk([`The matchup, the stars, the prop sheet and our pick.`,`Everything you need before kickoff: the tape, the bets and who wins.`,`How they got here, who the panel likes, and what you can somehow bet on.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{a:A.id,n:N.id,wp:wpA,pick:[pkT.id,sa,sn],path:[path(A),path(N)],stars:[star(SA),star(SN)],no,panel,tally,bets,mvp,past,most,
      tape:[['Record',recStr(A),recStr(N),0],['Seed',`No. ${sd(A.id)}`,`No. ${sd(N.id)}`,sd(A.id)<sd(N.id)?1:sd(N.id)<sd(A.id)?2:0],['Points per game',(A.pf/fxGP(A)).toFixed(1),(N.pf/fxGP(N)).toFixed(1),A.pf/fxGP(A)>N.pf/fxGP(N)?1:N.pf/fxGP(N)>A.pf/fxGP(A)?2:0],['Points allowed',(A.pa/fxGP(A)).toFixed(1),(N.pa/fxGP(N)).toFixed(1),A.pa/fxGP(A)<N.pa/fxGP(N)?1:N.pa/fxGP(N)<A.pa/fxGP(A)?2:0],
        ...[['Offense','off'],['Defense','def'],['Overall','ovr']].map(([l,k])=>{const a=Math.round(ra[k]),n=Math.round(rn[k]);return [l,a,n,a>n?1:n>a?2:0];}),['Titles',titles(A),titles(N),0]],av:Math.floor(r()*3)},

    facts:[['Favorite',fav.abbr],['Win odds',fxPct(fpv)],['Wire pick',`${pkT.abbr} ${Math.max(sa,sn)}–${Math.min(sa,sn)}`]],tids:[A.id,N.id],act:null});
}

/* ---------- mock draft: the headline of the re-signing period ---------- */
function ensureMock(){
  if(G.phase!=='resign')return null;
  let st=(G.offNews||[]).find(x=>x.k==='mock'&&x.y===G.year);if(st)return st;
  if(!(G.dclass&&G.dclass.y===G.year&&G.dclass.pros&&G.dclass.pros.length))G.dclass={y:G.year,pros:genDraftClass()};
  st=mockStory();if(st){st.ph='resign';(G.offNews=G.offNews||[]).push(st);}
  return st;
}
function mockStory(){
  const pros=prosNow();if(!pros.length)return null;const me=G.user,meT=T(me);if(me==null||me<0||!meT)return null;try{ensurePicks();}catch(e){softErr('ensurePicks',e);}
  const ord=draftOrd(),NT=G.teams.length,r=seeded(G.year*523+11),Pk=a=>pickS(r,a.filter(Boolean)),rot=fxRot(r),L=fxLay();
  const own=(rd,orig)=>{const pk=(G.picks||[]).find(p=>p.y===G.year&&p.rd===rd&&p.orig===orig);return pk?pk.own:orig;};
  const val=p=>(p.lo+p.hi)/2*.55+scout(p).mid*.45-((p.pos==='K'||p.pos==='P')?40:0);
  const pool=pros.slice(),taken={},picks=[];
  ord.forEach((orig,i)=>{const tid=own(1,orig),nd=teamNeeds(tid).slice(0,4).map(x=>x.pos),got=taken[tid]||[];
    const sc=pool.map(p=>({p,v:val(p)+(nd.includes(p.pos)?5-nd.indexOf(p.pos):0)+draftPosV(roster(tid),p)*.5-(got.includes(p.pos)?8:0)+r()*4})).sort((a,b)=>b.v-a.v),best=sc[0].p;
    pool.splice(pool.indexOf(best),1);(taken[tid]=got).push(best.pos);
    picks.push({n:i+1,tid,p:best,need:nd.indexOf(best.pos),alts:tid===me?sc.slice(1,4).map(x=>x.p.id):null});});
  const lab=p=>potLabel(p),note=x=>{const p=x.p,t=T(x.tid),brk=p.brk||x.n,top=lab(p)==='Generational'?`Generational ceiling. `:'';
    if(brk<=x.n-6)return top+rot('sl',[`Our board has him ${ordn(brk)}. Real value here.`,`A slide stops here. ${ordn(brk)} on our board.`,`He should not be available this late.`]);
    if(brk>=x.n+8)return top+rot('re',[`Earlier than our board (${ordW(brk)}), but the need is real.`,`A reach on paper. ${t.abbr} will not care if he starts.`]);
    if(x.need===0)return top+rot('n0',[`${possN(t.abbr)} biggest hole is ${p.pos}. Easy match.`,`Day-one starter at the top need.`,`The need and the board line up.`]);
    if(x.need>0)return top+rot('n1',[`Fills a need at ${p.pos}.`,`Need meets value.`,`${p.pos} was on the shopping list.`]);
    return top+rot('bpa',[`Best player available.`,`Too talented to pass on.`,`Take the talent, sort it out later.`]);};
  picks.forEach(x=>{x.note=note(x);});
  const p1=picks[0].p,t1=T(picks[0].tid),board=pros.slice().sort((a,b)=>(a.brk||999)-(b.brk||999)),top50=board.slice(0,50);
  const cnt={};top50.forEach(p=>{cnt[p.pos]=(cnt[p.pos]||0)+1;});
  const posL=POS_ORDER.filter(k=>k!=='K'&&k!=='P').map(k=>[k,cnt[k]||0]).sort((a,b)=>b[1]-a[1]),deep=posL[0],thin=posL.filter(x=>x[1]<=1).map(x=>x[0]);
  const qbs=picks.filter(x=>x.p.pos==='QB'),qb10=qbs.filter(x=>x.n<=10).length,blue=picks.filter(x=>['Generational','Franchise'].includes(lab(x.p))).length,strong=blue>=14,weak=blue<=8;
  /* the user's picks, every round */
  const myNums=(G.picks||[]).filter(p=>p.y===G.year&&p.own===me).map(p=>(p.rd-1)*NT+ord.indexOf(p.orig)+1).filter(n=>n>0).sort((a,b)=>a-b);
  const mine=picks.find(x=>x.tid===me)||null,needs=winNeeds(me).slice(0,4).map(x=>x.pos);
  let proj=mine?mine.p.id:null,alts=mine?mine.alts:[],first=myNums[0]||null;
  if(!mine&&first){const left=pool.slice().sort((a,b)=>val(b)-val(a)),off=Math.max(0,first-NT-1),win=left.slice(off,off+10).map(p=>({p,v:val(p)+(needs.includes(p.pos)?5-needs.indexOf(p.pos):0)+draftPosV(roster(me),p)*.5})).sort((a,b)=>b.v-a.v);
    if(win[0]){proj=win[0].p.id;alts=win.slice(1,4).map(x=>x.p.id);}}
  const rest=pool.filter(p=>p.pos!=='K'&&p.pos!=='P').sort((a,b)=>val(b)-val(a)).slice(0,6);
  const slide=picks.filter(x=>(x.p.brk||x.n)<=x.n-6).sort((a,b)=>(b.n-b.p.brk)-(a.n-a.p.brk))[0],reach=picks.filter(x=>(x.p.brk||x.n)>=x.n+8).sort((a,b)=>(b.p.brk-b.n)-(a.p.brk-a.n))[0];
  const H=[];
  if(lab(p1)==='Generational')H.push(`${fname(p1)} is a generational prize, and ${cn(t1)} ${vb(t1,'holds','hold')} the ticket`);
  {const Lt=G.lot&&G.lot.y===G.year?G.lot:null,f=Lt?Lt.pre.indexOf(Lt.ord[0])+1:0;if(f>=5)H.unshift(`a lottery stunner sends No. 1 to ${T(lotOwn(Lt.ord[0])).city}`);}
  if(p1.pos==='QB')H.push(`${cn(t1)} ${vb(t1,'gets','get')} a quarterback at No. 1`);
  if(qb10>=3)H.push(`${nWord(qb10)} quarterbacks in the top 10`);
  if(!qbs.length)H.push(`a first round without a quarterback`);
  if(strong)H.push(`a loaded ${G.year} class`);
  if(weak)H.push(`a thin class puts scouts to work`);
  if(mine&&mine.n<=6)H.push(`what ${cn(meT)} should do at No. ${mine.n}`);
  H.push(`${fname(p1)} goes first to ${cn(t1)}`,`${cn(t1)} ${vb(t1,'is','are')} on the clock`);
  const h=`Mock draft: ${Pk(H)}`;
  L.p(Pk([`The season just ended, which means draft season just started. Here is our projection of the ${G.year} first round, all ${NT} picks, with the order now final.`,
    `The confetti is barely swept up and the scouts are already back on the road. With the draft order set, here is how we see the ${G.year} first round.`,
    `It is never too early. The order is locked, the tape is in, and this is how we see the first ${NT} picks of the ${G.year} draft going.`])+' '+
    (strong?Pk([`It is a strong year to be picking early: we count ${nWord(blue)} first-round prospects with franchise-level ceilings.`,`The top of this class is loaded, with ${nWord(blue)} prospects we grade as franchise players or better.`])
      :weak?Pk([blue?`It is not a deep class at the top. We see only ${nWord(blue)} true franchise-level prospect${blue===1?'':'s'} in round one.`:`It is not a deep class at the top. We do not see a single franchise-level prospect in round one.`,`Scouts will earn their money this year. The blue-chip talent runs out fast.`])
      :Pk([`It is a solid class, with ${nWord(blue)} prospects we grade as franchise players or better.`,`There are ${nWord(blue)} blue-chip prospects by our count, and a lot of good starters behind them.`])));
  {const Lt=G.lot&&G.lot.y===G.year?G.lot:null;
    if(Lt){const w=Lt.ord[0],from=Lt.pre.indexOf(w)+1,nm=t=>lotOwn(t)!==t?`${cn(T(lotOwn(t)))} (via ${T(t).city})`:cn(T(t)),pc=(Lt.odds[from-1]*100).toFixed(1),
        ups=Lt.ord.slice(1,LOT_DRAWS).filter(t=>Lt.pre.indexOf(t)+1>Lt.ord.indexOf(t)+1),fall=Lt.pre.map((t,i)=>({t,d:Lt.ord.indexOf(t)-i})).sort((a,b)=>b.d-a.d)[0],
        mi=Lt.pre.includes(me)||Lt.pre.some(t=>lotOwn(t)===me),myT=Lt.ord.find(t=>lotOwn(t)===me);
      L.p(`${from===1?`The lottery held to form at the top: ${nm(w)} kept the first pick.`:`The lottery delivered a jolt: ${nm(w)} jumped from No. ${from} to No. 1 on ${pc}% odds.`}${ups.length?` ${ups.length>1?ups.slice(0,-1).map(nm).join(', ')+' and '+nm(ups[ups.length-1]):nm(ups[0])} also climbed into the top ${LOT_DRAWS}.`:''}${fall&&fall.d>0?` ${nm(fall.t)} ${vb(T(lotOwn(fall.t)),'was','were')} the big loser, sliding from No. ${Lt.pre.indexOf(fall.t)+1} to No. ${Lt.ord.indexOf(fall.t)+1}.`:''}${mi&&myT!=null?` ${(()=>{const a=Lt.pre.indexOf(myT)+1,b2=Lt.ord.indexOf(myT)+1;return b2<a?`You moved up from No. ${a} to No. ${b2}.`:b2>a?`You slipped from No. ${a} to No. ${b2}.`:`You stayed at No. ${b2}.`;})()}`:''}`);}}
  L.b('room');
  L.h(Pk([`The top of the board`,`No. 1, and what follows`,`Where it starts`]));
  L.p(`${Pk([`${cn(t1)} ${vb(t1,'holds','hold')} the first pick after going ${wxLastSeason(t1)?`${wxLastSeason(t1).w}–${wxLastSeason(t1).l}`:'through a rough year'}, and we have them taking ${posW(p1.pos)} ${fname(p1)} out of ${p1.col}.`,`At No. 1, we have ${cn(t1)} taking ${fname(p1)}, the ${p1.pos} from ${p1.col}.`])} ${Pk([`Scouts see ${aOf(lab(p1)[0]==='E'?8:1)} ${lab(p1).toLowerCase()}-level ceiling and a player who is ${p1.lo}–${p1.hi} overall right now.`,`He grades out at ${p1.lo}–${p1.hi} overall today with ${aOf(lab(p1)[0]==='E'?8:1)} ${lab(p1).toLowerCase()} ceiling.`])} ${picks[0].need>=0?`It also happens to be a position ${cn(t1)} ${vb(t1,'needs','need')}.`:`It is not their biggest need. He is too good for that to matter.`}`);
  L.p(`${Pk(['After that:','Behind him:','The next four:'])} ${picks.slice(1,5).map(x=>`${fname(x.p)} (${x.p.pos}, ${x.p.col}) to ${cn(T(x.tid))} at No. ${x.n}`).join('; ')}.`);
  L.b('board');L.b('q0');
  L.h(Pk([`The shape of the class`,`Where the talent is`,`Strengths and holes`]));
  L.p(`${Pk([`This is ${aOf(deep[0])} ${deep[0]} class: ${nWord(deep[1])} of our top 50 play the position.`,`If you need ${aOf(deep[0])} ${deep[0]}, this is your year. ${cap1(nWord(deep[1]))} of them are in our top 50.`])} ${thin.length?`It is thin at ${thin.slice(0,3).join(' and ')}, so teams with holes there may have to look to free agency.`:`There is no position without at least a couple of top-50 names.`} ${qbs.length?`${qbs.length===1?`Only one quarterback, ${fname(qbs[0].p)} at No. ${qbs[0].n}, goes in our first round.`:`We have ${nWord(qbs.length)} quarterbacks going in round one, starting with ${fname(qbs[0].p)} at No. ${qbs[0].n}.`}`:`We do not have a single quarterback going in the first round, which tells you what scouts think of the group.`}`);
  L.b('pos');
  /* two of three optional angles, different mixes in different years */
  const opt=[];
  if(slide)opt.push(()=>L.p(`${Pk(['The value pick:','Best value in this mock:','The steal:'])} ${fname(slide.p)} to ${cn(T(slide.tid))} at No. ${slide.n}. He is ${ordW(slide.p.brk)} on our board, and teams in front of ${cn(T(slide.tid))} have other needs.`));
  if(reach)opt.push(()=>L.p(`${Pk(['The reach:','The pick that will get argued about:'])} ${fname(reach.p)} at No. ${reach.n}. Our board has the ${posW(reach.p.pos)} ${ordW(reach.p.brk)}, but ${cn(T(reach.tid))} ${vb(T(reach.tid),'needs','need')} the position badly enough to take him here.`));
  {const up=picks.find(x=>x.n>=6&&x.n<=16&&teamNeeds(x.tid)[0].pos==='QB'&&x.tid!==me);if(up)opt.push(()=>L.p(`${Pk(['Bold prediction:','One thing to watch:'])} ${cn(T(up.tid))} ${vb(T(up.tid),'needs','need')} a quarterback and ${vb(T(up.tid),'sits','sit')} at No. ${up.n}. Do not be surprised by a call to the teams at the top.`));}
  opt.push(()=>{L.h(Pk([`Day two names`,`Best of the rest`,`If you are picking later`]));L.p(`${Pk([`Not everyone fits in ${NT} picks.`,`The first round is not the whole draft.`])} ${rest.slice(0,3).map(p=>`${fname(p)} (${p.pos}, ${p.col})`).join(', ')} all missed our first round and should go early on day two.`);L.b('rest');});
  {const o=opt.map(f=>({f,z:r()})).sort((a,b)=>a.z-b.z).slice(0,Math.min(opt.length,2+(r()<.5?1:0)));o.forEach(x=>x.f());}
  {const pp=anyP(proj);
    if(first&&pp)L.p(`${Pk([`For ${cn(meT)}, your first pick is No. ${first}.`,`And ${cn(meT)}? Your first pick is No. ${first}.`])} ${mine?`Our mock gives you ${fname(pp)}, the ${pp.pos} out of ${pp.col}${mine.need>=0?`, who fills a need`:`, the best player left on the board`}.`:`You are not in the first round, but ${fname(pp)} (${pp.pos}, ${pp.col}) is the kind of player who should be there.`} ${alts.length?`If he is gone, ${alts.map(id=>anyP(id)).filter(Boolean).map(p=>`${fname(p)} (${p.pos})`).join(', ')} ${alts.length===1?'is the name':'are the names'} to know.`:''} Tap any prospect to open his scouting report.`);
    else L.p(`${cn(meT)} ${vb(meT,'does','do')} not hold a pick in this draft yet. Tap any prospect to open his scouting report anyway.`);}
  L.p(Pk([`One warning: free agency comes first. Needs will change, and so will the real board.`,`Remember that rosters will change before draft night. Treat this as a projection, not a promise.`,`A lot happens between now and draft night. Free agency alone will rewrite half of these needs.`]));
  const quotes=[[Pk(['A veteran scout','An AGC scout','An NGC scout','A longtime evaluator','A college scouting director']),`on ${fname(p1)}`,qpick(r,[`You can find things he doesn't do well. You have to look pretty hard.`,`He's the cleanest prospect in this class. That doesn't mean he's a sure thing.`,`If he's there, you take him and you go home happy.`,`I've seen him three times in person. He was the best player on the field all three.`,`Everybody loves him in January. Ask me again in three years.`])]];

  return mkStory({k:'mock',tag:'Mock draft',s:140,h,dek:Pk([`All ${NT} first-round picks, the best fits for ${cn(meT)}, and where this class is strong.`,`Every first-round pick projected, plus scouting reports on the whole class.`,`Round one projected, your pick, and the names to know.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{picks:picks.map(x=>[x.n,x.tid,x.p.id,x.note]),room:{nums:myNums,first,proj,alts,needs,in1:!!mine},pos:posL,rest:rest.map(p=>p.id),top3:picks.slice(0,3).map(x=>[x.p.id,x.tid]),av:Math.floor(r()*3)},

    facts:[['No. 1',p1.l],['Your first pick',first?`#${first}`:'—'],['Deepest position',deep[0]],['Blue chips',blue]],tids:[t1.id],act:null});
}

/* ---------- rendering: layouts and visual blocks ---------- */
/* the headline stories (the big covers): every one is laid out the same way. It opens with a section title right under the
   byline (no rule of its own: the byline's line is just above it); each section after that has the white rule and its title */
const HEAD_K={gotw:'The setup',popreview:'The field',porecap:'The round',gbpreview:'The matchup',champ:'The title game',awards:'The night',mock:'The board',fapreview:'The market',farecap:'The market',draftgrades:'The night',giq:''};
const headLead=h=>h.replace('<h4 class="fx-h">','<h4 class="fx-h lead">');
function fxBody(x){const q=x.quotes||[],B=x.body||[],bq=z=>z&&z[2]?`<blockquote${qSty(z)}>“${z[2]}”<cite>${z[0]}, ${z[1]}</cite></blockquote>`:'';
  let lay=fxNoAds(x.lay||[]);if(HEAD_K[x.k]&&!(lay[0]||'').startsWith('h:')){const t=HEAD_K[x.k];lay=['h:'+(lay.includes('h:'+t)?'The story':t),...lay];}   /* (never the same title as a section further down) */
  const out=lay.map(k=>{try{
    if(/^p\d+$/.test(k))return B[+k.slice(1)]?`<p>${B[+k.slice(1)]}</p>`:'';
    if(/^q\d+$/.test(k))return bq(q[+k.slice(1)]);
    if(k.startsWith('h:'))return `<h4 class="fx-h">${k.slice(2)}</h4>`;
    return fxBlock(x,k)||'';}catch(e){console.error(e);return '';}}).join('');
  return HEAD_K[x.k]!=null?headLead(out):out;}
function fxOddsRows(list,ttl){const mx=Math.max(.01,...list.map(o=>o[2]));
  return `<div class="fx-card"><div class="fx-eb"><span>${ttl}</span></div>${list.map(([id,s,tp])=>{const t=T(id);
    return `<button class="fx-od${id===G.user?' me':''}" data-act="team" data-v="${id}"><span class="fx-sd" title="Seed">${s}</span>${badge(t,'sm')}<span class="fx-on">${t.abbr}<small>${recStr(t)}</small></span><span class="fx-bar"><i style="width:${Math.max(2,tp/mx*100).toFixed(1)}%;background:${fxCol(t)}"></i></span><b>${fxPct(tp)}</b></button>`;}).join('')}</div>`;}
function fxMuCards(list,ttl,neutral){if(!list.length)return '';
  return `<div class="fx-card"><div class="fx-eb"><span>${ttl}</span></div>${list.map(([h,a,c,wp,note])=>{const H=T(h),A=T(a),ap=Math.round((1-wp)*100),hp=100-ap;
    return `<div class="fx-mu"><div class="fx-mt"><span class="fx-ms">${badge(A,'sm')}<b><i>${fxSd(a)}</i>${A.abbr}</b><small>${recStr(A)}</small></span><em>${neutral?'vs':'at'}</em><span class="fx-ms r"><small>${recStr(H)}</small><b>${H.abbr}<i>${fxSd(h)}</i></b>${badge(H,'sm')}</span></div>
      <div class="fx-wp"><i style="width:${ap}%;background:${fxCol(A)}"></i><i style="width:${hp}%;background:${fxCol(H)}"></i></div><div class="fx-wl"><b>${ap}%</b><span>${note||''}</span><b>${hp}%</b></div></div>`;}).join('')}</div>`;}
function fxProsRow(n,tid,pid,note){const p=anyP(pid),t=G.teams[tid]?T(tid):null;if(!p)return '';
  return `<button class="fx-pk${tid===G.user?' me':''}" data-act="player" data-v="${pid}">${n!=null?`<span class="fx-pkn">${n}</span>`:''}${t?badge(t,'sm'):''}${ph(p,'sm')}<span class="fx-pkt"><b>${fname(p)}</b><small>${p.pos} · ${p.col||''} · ${p.lo!=null?`${p.lo}–${p.hi}`:p.ovr} OVR</small>${note?`<small class="ar-note">${note}</small>`:''}</span><span class="fx-pkc">${potChip(p)}</span></button>`;}
function fxBlock(x,k){
  if(x.k==='gotw')return k==='hero'?'':gotwBlock(x,k);   /* the matchup picture is the story's tile on the home feed, not repeated inside it */
  {const z=fx2Block(x,k);if(z!=null)return z;}
  const F=x.fx||{};
  if(k==='odds'&&F.odds)return fxOddsRows(F.odds,x.k==='porecap'?'Still alive':'Title odds');
  if(k==='alive'&&F.odds)return fxOddsRows(F.odds,'New title odds');
  if(/^field[01]$/.test(k)&&F.conf){const c=+k.slice(5);
    return `<div class="fx-card fx-fld"><div class="fx-eb"><span>${CONF_L[c]} field</span></div>${F.conf[c].map(([id,s,fl])=>{const t=T(id);
      return `<button class="fx-fr${id===G.user?' me':''}" data-act="team" data-v="${id}" style="--tc:${fxCol(t)}"><span class="fx-sd">${s}</span>${badge(t,'sm')}<span class="fx-fn">${cn(t)}<small>${recStr(t)}${fl?` · <i class="fx-late">${fl==='in'?'Clinched Week '+G.sched.length:fl==='div'?'Won division Week '+G.sched.length:'Took bye Week '+G.sched.length}</i>`:''}</small></span><span class="fx-ch ${s===1?'bye':s<=4?'div':'wc'}">${s===1?'Bye':s<=4?'Division':'Wild card'}</span></button>`;}).join('')}</div>`;}
  if(/^mu[01]$/.test(k)&&F.mu){const c=+k.slice(2);return fxMuCards(F.mu.filter(m=>m[2]===c),`${CONF_L[c]} wild card games`);}
  if(k==='next'&&F.next)return fxMuCards((x.y===G.year?F.next.map(m=>m[4]?m:[m[0],m[1],m[2],m[3],wxMeetNote(m[0],m[1])]):F.next),F.rd===2?CUP:F.rd===1?'Conference championships':'Divisional round',F.rd===2);
  if(k==='day'&&F.day&&F.day.length){const row=on=>F.day.filter(d=>!!d[1]===on).map(([id,,res])=>{const t=T(id);return `<button class="fx-dy ${on?'in':'out'}" data-act="team" data-v="${id}">${badge(t,'sm')}<b>${t.abbr}</b><small>${res}</small></button>`;}).join('');
    return `<div class="fx-card"><div class="fx-eb"><span>Decided on the final day</span></div>${row(true)?`<div class="fx-dl in">In</div><div class="fx-dr">${row(true)}</div>`:''}${row(false)?`<div class="fx-dl out">Out</div><div class="fx-dr">${row(false)}</div>`:''}</div>`;}
  if(k==='scores'&&F.scores){const all=allGames();
    return `<div class="fx-scs">${F.scores.map(([gid,tags,ht])=>{const g=all.find(q=>q.id===gid);if(!g||!g.played)return '';
      const line=(tid,sc)=>{const t=T(tid),w=g.w===tid;return `<span class="fx-sr ${w?'w':'l'}"><i class="fx-sd">${fxSd(tid)}</i>${badge(t,'sm')}<b>${cn(t)}</b><em>${sc}</em></span>`;};
      return `<button class="fx-sc${g.h===G.user||g.a===G.user?' me':''}" data-act="game" data-v="${gid}" style="--tc:${fxCol(T(g.w))}">${tags.length?`<span class="fx-tgs">${tags.map(t=>`<i class="fx-tg t-${t.toLowerCase()}">${t}</i>`).join('')}</span>`:''}${line(g.a,g.as)}${line(g.h,g.hs)}${ht?`<small>${ht}</small>`:''}</button>`;}).join('')}</div>`;}
  if(k==='out'&&F.out&&F.out.length)return `<div class="fx-outs"><span>Season over</span>${F.out.map(id=>`<i title="${cn(T(id))}">${logoSVG(T(id))}</i>`).join('')}</div>`;
  if(x.k==='gbpreview'){const A=T(F.a),N=T(F.n);
    if(k==='hero')return '';   /* the cover is the story's tile on the home feed, not repeated inside it */
    if(k==='panel'&&F.panel)return `<div class="fx-card gbx-pan" style="--ca:${fxCol(A)};--cn:${fxCol(N)}"><div class="fx-eb"><span>The Wire panel</span></div><div class="gbx-tb">${F.panel.map(q=>`<i style="background:${q[1]===A.id?'var(--ca)':'var(--cn)'}"></i>`).join('')}</div>
      ${F.panel.map(([nm,tid,w,l,ln])=>{const t=T(tid);return `<div class="gbx-pr"><span class="gbx-pl">${badge(t,'sm')}</span><span class="gbx-pt"><b>${nm}</b><small>“${ln}”</small></span><span class="gbx-ps"><b>${t.abbr}</b>${w}–${l}</span></div>`;}).join('')}</div>`;
    if(k==='bets'&&F.bets)return `<div class="fx-card gbx-bets"><div class="fx-eb"><span>The prop sheet</span></div>${F.bets.map(([q,opts,note])=>`<div class="gbx-bet"><b>${q}</b><div class="gbx-opts">${opts.map(([l,o])=>`<span><i>${l}</i><em>${o}</em></span>`).join('')}</div>${note?`<small>${note}</small>`:''}</div>`).join('')}</div>`;
    if(k==='mvp'&&F.mvp&&F.mvp.length)return `<div class="fx-card gbx-mvp"><div class="fx-eb"><span>${CUP} MVP odds</span></div>${F.mvp.map(([pid,o])=>{const p=anyP(pid);return p?`<button class="gbx-mr" data-act="player" data-v="${pid}">${ph(p,'sm')}<span><b>${fname(p)}</b><small>${p.pos} · ${p.tid!=null&&G.teams[p.tid]?T(p.tid).abbr:''}</small></span><em>${o}</em></button>`:'';}).join('')}<div class="gbx-mr gbx-fd"><span><b>The field</b><small>Everybody else</small></span><em>+4000</em></div></div>`;
    if(k==='hist'&&F.past&&F.past.length)return `<div class="fx-card gbx-hist"><div class="fx-eb"><span>The last ${F.past.length===1?'one':nWord(F.past.length)}</span></div>${F.past.map(([y,c,ru,sc,n])=>{/* the AGC team always on the left, the NGC team on the right; the champion in gold */
        const cA=T(c).conf===0,a=cA?c:ru,b=cA?ru:c,ot=/OT/.test(sc||''),pts=String(sc||'').replace(/\s*OT/,'').split(/[–-]/),scr=pts.length===2?(cA?`${pts[0]}–${pts[1]}`:`${pts[1]}–${pts[0]}`)+(ot?' OT':''):'def.',side=(tid,right)=>G.teams[tid]?`<span class="${tid===c?'w':'l'}${right?' r':''}">${right?`<b>${T(tid).abbr}</b>${badge(T(tid),'sm')}`:`${badge(T(tid),'sm')}<b>${T(tid).abbr}</b>`}</span>`:'<span></span>';
        return `<div class="gbx-hr"><i>${bowlLogo(Math.max(1,n))}</i>${side(a)}<em>${scr}</em>${side(b,1)}</div>`;}).join('')}
      ${F.most&&F.most.length?`<div class="fx-sub">Most titles</div><div class="gbx-most">${F.most.map(([id,n])=>`<button data-act="team" data-v="${id}">${badge(T(id),'sm')}<b>${n}</b></button>`).join('')}</div>`:''}</div>`;
    if(k==='tape')return `<div class="fx-card fx-tape" style="--ca:${fxCol(A)};--cn:${fxCol(N)}"><div class="fx-th"><button data-act="team" data-v="${A.id}">${badge(A,'lg')}<b>${cn(A)}</b></button><span>Tale of the tape</span><button data-act="team" data-v="${N.id}">${badge(N,'lg')}<b>${cn(N)}</b></button></div>
      ${F.tape.map(([l,a,n,w])=>`<div class="fx-tr"><b class="${w===1?'w':''}">${a}</b><span>${l}</span><b class="${w===2?'w':''}">${n}</b></div>`).join('')}</div>`;
    if(k==='road')return `<div class="fx-card"><div class="fx-eb"><span>Road to the ${CUP}</span></div><div class="fx-road">${[A,N].map((t,i)=>`<div><div class="fx-rh">${badge(t,'sm')}<b>${t.abbr}</b></div>${F.path[i].map(([lb,opp,res,gid,away])=>`<${gid!=null?`button data-act="game" data-v="${gid}"`:'div'} class="fx-rr"><small>${lb}</small><span>${opp!=null?`${res} ${away?'at':'vs'} ${T(opp).abbr}`:res}</span></${gid!=null?'button':'div'}>`).join('')}</div>`).join('')}</div></div>`;
    if(k==='stars')return `<div class="fx-card"><div class="fx-road fx-stars">${[A,N].map((t,i)=>`<div><div class="fx-rh">${badge(t,'sm')}<b>${t.abbr}</b></div>${F.stars[i].map(([pid,ln])=>{const p=anyP(pid);return p?`<button class="fx-st" data-act="player" data-v="${pid}">${ph(p,'sm')}<span><b>${fname(p)}</b><small>${ln}</small></span></button>`:'';}).join('')}</div>`).join('')}</div></div>`;
    if(k==='pick'){const ap=Math.round(F.wp*100),pt=T(F.pick[0]),sa=F.pick[1],sn=F.pick[2];
      return `<div class="fx-card fx-pick" style="--ca:${fxCol(A)};--cn:${fxCol(N)}"><div class="fx-eb"><span>The Wire's pick</span></div><div class="fx-ps"><span>${badge(A,'lg')}<b class="${pt===A?'w':''}">${sa}</b></span><em>${pt.abbr} by ${Math.abs(sa-sn)}</em><span><b class="${pt===N?'w':''}">${sn}</b>${badge(N,'lg')}</span></div>
        <div class="fx-wp"><i style="width:${ap}%;background:var(--ca)"></i><i style="width:${100-ap}%;background:var(--cn)"></i></div><div class="fx-wl"><b>${ap}%</b><span>Win probability</span><b>${100-ap}%</b></div></div>`;}
  }
  if(x.k==='mock'){
    if(k==='room'&&F.room){const R=F.room,t=G.user>=0&&G.teams[G.user]?T(G.user):null,pp=anyP(R.proj);if(!t)return '';
      return `<div class="fx-card fx-room" style="--tc:${fxCol(t)}"><div class="fx-eb"><span>${cn(t)} war room</span></div>
        <div class="fx-rm"><div><small>Your picks</small><div class="fx-nums">${R.nums.length?R.nums.map(n=>`<i>#${n}</i>`).join(''):'<i>None</i>'}</div></div><div><small>Biggest needs</small><div class="fx-nums">${R.needs.map(n=>`<i class="nd">${n}</i>`).join('')}</div></div></div>
        ${pp?`<div class="fx-sub">${R.in1?`Projected at No. ${R.first}`:`In range at No. ${R.first}`}</div>${fxProsRow(null,null,R.proj,'')}`:''}
        ${R.alts&&R.alts.length?`<div class="fx-sub">Also in range</div>${R.alts.map(id=>fxProsRow(null,null,id,'')).join('')}`:''}</div>`;}
    if(k==='board'&&F.picks)return `<div class="fx-card"><div class="fx-eb"><span>Round one, projected</span></div>${F.picks.map(([n,tid,pid,note])=>fxProsRow(n,tid,pid,note)).join('')}</div>`;
    if(k==='pos'&&F.pos){const mx=Math.max(1,...F.pos.map(p=>p[1]));
      return `<div class="fx-card"><div class="fx-eb"><span>Top 50 prospects by position</span></div><div class="fx-pos">${F.pos.map(([p,n],i)=>`<div><span>${p}</span><span class="fx-bar"><i style="width:${Math.max(n?6:0,n/mx*100)}%"></i></span><b>${n}</b>${i===0?'<em class="dp">Deep</em>':n<=1?'<em class="tn">Thin</em>':'<em></em>'}</div>`).join('')}</div></div>`;}
    if(k==='rest'&&F.rest)return `<div class="fx-card"><div class="fx-eb"><span>Best available after round one</span></div>${F.rest.map(id=>fxProsRow(null,null,id,'')).join('')}</div>`;
  }
  return '';
}
/* headline artwork for the four features */
function featArt(x,big){
  if(x.k==='gotw'&&x.fx&&x.fx.a!=null)return gotwArt(x,big);
  {const z=featArt2(x,big);if(z!=null)return z;}
  const F=x.fx||{},v=F.av||0,y=x.y||G.year,lg=id=>logoSVG(T(id));
  if(x.k==='popreview'&&F.conf){const a=F.conf[0].map(q=>q[0]),n=F.conf[1].map(q=>q[0]);
    if(!big)return `<span class="sx sx-th fa-th" style="--c0:${T(a[0]).color};--c1:${T(n[0]).color}"><span class="fa-tt">${uniqSVG(SILVER_TROPHY)}</span></span>`;
    /* the field in orbit: all fourteen clubs circle the trophy, passing in front and behind it; the two top seeds hold the corners */
    const fld=(F.conf||[]).flat().map(r=>r[0]).filter(id=>G.teams[id]);
    if(!fld.length)return `<span class="sx fa fa-pp v${v}"><span class="fa-ttl"><small>${y} postseason</small>PLAYOFF <b>PREVIEW</b></span></span>`;
    const top=[a[0],n[0]].map(id=>T(id)),N0=fld.length;
    return `<span class="sx fa ox ox-orb"><span class="orb-gl"></span><span class="orb-ring"></span>
      <span class="ox-hd"><small>${y} postseason</small><b>PLAYOFF <em>PREVIEW</em></b></span>
      ${top.map((t,i)=>`<span class="orb-one ${i?'r':'l'}" style="--tc:${teamPop(t)}"><i>${logoSVG(t)}</i><small>${CONF_S[i]} 1 SEED</small></span>`).join('')}
      <span class="orb-tr">${uniqSVG(SILVER_TROPHY)}</span>
      ${fld.map((id,i)=>`<span class="orb-t" style="animation-delay:-${(i/N0*14).toFixed(2)}s">${logoSVG(T(id))}</span>`).join('')}</span>`;}
  if(x.k==='porecap'&&F.win){
    if(!big)return `<span class="sx sx-th fa-th" style="--c0:${T(F.win[0][0]).color};--c1:#0A0D12"><span class="fa-tl">${lg(F.win[0][0])}</span></span>`;
    /* each game is a result card: the winner and the score on the left, the loser on the right getting struck out; conference finals send theirs to the bowl */
    const n=F.win.length,cols=2,rows=Math.ceil(n/cols),fin=F.rd===2;
    const all=allGames(),gOf=id=>{for(const s of F.scores||[]){const g=all.find(q=>q.id===s[0]);if(g&&g.w===id)return g;}return null;},card=([id,sc],i)=>{const g0=gOf(id),lo=g0?g0.l:(F.out||[])[i],W=T(id),L=lo!=null&&G.teams[lo]?T(lo):null,[a1,b1]=String(sc).split(/[–-]/);
      return `<span class="rc-g" style="--tc:${W.color};--d:${(.15+i*.14).toFixed(2)}s"><span class="rc-w"><i>${lg(id)}</i><b>${a1||sc}</b></span><span class="rc-l">${b1!=null?`<b>${b1}</b>`:''}${L?`<i>${logoSVG(L)}<u></u></i>`:''}</span></span>`;};
    return `<span class="sx fa fa-rc fa-rc2 r${rows}${fin?' fin':''} v${v}"><span class="rc-bg"></span><span class="fa-ttl"><small>${y} postseason</small>${F.rd===0?'WILD CARD':fin?'CONFERENCE':'DIVISIONAL'} <b>RECAP</b></span><span class="rc-grid">${F.win.map(card).join('')}</span></span>`;}
  if(x.k==='gbpreview'&&F.a!=null){const A=T(F.a),N=T(F.n);
    if(!big)return `<span class="sx sx-th fa-th" style="--c0:${A.color};--c1:${N.color}"><span class="fa-tt">${uniqSVG(SILVER_TROPHY)}</span></span>`;
    /* the matchup on stage: each side's star in uniform under a white spotlight, facing the bowl logo in the middle */
    const pA=coverStar(A.id),pN=coverStar(N.id),fig=(p,t)=>p?coverArt(p,t):'';
    return `<span class="sx fa ox gbp4" style="--p0:${teamPop(A)};--p1:${teamPop(N)}">
      <span class="g4-hf l"></span><span class="g4-hf r"></span>
      <span class="g4-pl l">${fig(pA,A)}</span><span class="g4-pl r">${fig(pN,N)}</span>
      <span class="g4-mid"><span class="g4-tag">${y} · Preview</span><span class="g4-bl">${F.no?bowlLogo(F.no,false,true):`<span class="g4-tt">Gridiron Bowl</span>`}</span></span>
      <span class="g4-tm l"><i>${logoSVG(A)}</i><span><small>${A.city}</small><b>${A.name}</b><u>${A.w}–${A.l}</u></span></span>
      <span class="g4-tm r"><span><small>${N.city}</small><b>${N.name}</b><u>${N.w}–${N.l}</u></span><i>${logoSVG(N)}</i></span></span>`;}
  if(x.k==='mock'&&F.top3){
    if(!big)return `<span class="sx sx-th sx-dr"><span class="sx-dlg">${gflLogo()}</span></span>`;
    /* the top of the board as three prospect cards, dealt onto the table: No. 1 in front, Nos. 2 and 3 fanned behind it */
    const card=([pid,tid],k)=>{const p=anyP(pid),t=G.teams[tid]?T(tid):null;if(!p)return '';
      return `<span class="mk2-c c${k+1}" style="--tc:${t?teamPop(t):'#8A97A6'};--td:${t?t.color:'#2A3442'}"><span class="mk2-in"><span class="mk2-f">${faceSVG(p)}</span><em>${k+1}</em>${t?`<u>${logoSVG(t)}</u>`:''}<span class="mk2-nm"><b>${oxEsc(p.l)}</b><small>${p.pos}${p.col?' · '+oxEsc(p.col):''}</small></span><s></s></span></span>`;};
    const [,t1]=F.top3[0]||[],T1=G.teams[t1]?T(t1):null;
    return `<span class="sx fa ox mk2"><span class="mk2-gl"></span>
      <span class="mk2-l"><small>${y} mock draft</small><b>ROUND<br>ONE</b>${T1?`<span class="mk2-on"><i>${logoSVG(T1)}</i><span><small>On the clock</small>${T1.city}</span></span>`:''}</span>
      <span class="mk2-deck">${[2,1,0].map(k=>F.top3[k]?card(F.top3[k],k):'').join('')}</span></span>`;}
  return '';
}

