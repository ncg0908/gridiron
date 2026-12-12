/* ===================== players on the field =====================
   The live view shows all 22 players. Each play in the log becomes a short script built only from what the log already
   says (who carried it, who was thrown to and how deep, how far it went, who made the stop): formations, blocks, routes,
   pursuit and the ball, timed in milliseconds at Normal speed. One canvas over the turf draws it. The turf itself is a
   wider layer that pans like a sideline camera, tight on scrimmage plays and wider for kicks.
   Units: x is field yards (0 = away goal line, 100 = home's), y is yards across the field (0..53.3). */
const FV={cv:null,ctx:null,raf:0,scene:null,drawn:new Map(),ghost:[],cam:{x:50,y:26.67,z:1,ok:0},sc:new Map(),pm:null,pmN:0,gid:null,key:'',nb:0,trail:[],W:0,H:0,dpr:1,ballD:null,idle:0,col:null};
const FV_Z=2.4,FV_ZW=1.45,FV_VY=27,FV_FW=53.33,FV_OL=1.8,FV_T=.8;
const GP_U=11.7,GP_HW=3.085,GP_M=5.4,GP_NET=13.7,GP_NET_HW=3.35,GP_NET_H=1.12,GP_MN=6.8;   /* goalposts: crossbar GP_U yards past goal line (1.7 behind end line), half-width GP_HW (matches .fl-post); catching net stands permanently GP_NET yards past each goal line at goalpost width (GP_NET_HW) so good kicks hit the net and wide misses sail past it */
const fvEase=s=>s<=0?0:s>=1?1:s*s*(3-2*s);
/* position along a keyframed path: Hermite between keys, at rest wherever a key is marked as a stop */
function fvAt(k,t){
  const n=k.length;if(t<=k[0].t)return [k[0].x,k[0].y];if(t>=k[n-1].t)return [k[n-1].x,k[n-1].y];
  /* (the key before t, by halving: the field asks this tens of thousands of times a play) */
  let lo=0,hi=n-2;while(lo<hi){const m=(lo+hi)>>1;if(k[m+1].t<t)lo=m+1;else hi=m;}const i=lo;
  const a=k[i],b=k[i+1],dt=b.t-a.t,s=(t-a.t)/dt;
  const tan=j=>{const c=k[j];if(c.s||j===0||j===n-1)return [0,0];const p=k[j-1],q=k[j+1],d=q.t-p.t;return [(q.x-p.x)/d*dt,(q.y-p.y)/d*dt];};
  const m0=tan(i),m1=tan(i+1),s2=s*s,s3=s2*s,h00=2*s3-3*s2+1,h10=s3-2*s2+s,h01=-2*s3+3*s2,h11=s3-s2;
  return [h00*a.x+h10*m0[0]+h01*b.x+h11*m1[0],h00*a.y+h10*m0[1]+h01*b.y+h11*m1[1]];
}
function fvPl(id){
  if(id==null)return null;
  if(!FV.pm||FV.pmN!==G.players.length){FV.pm=new Map(G.players.map(p=>[p.id,p]));FV.pmN=G.players.length;}
  return FV.pm.get(id)||null;
}
/* ---- the special-teams units ----
   Punt, kickoff and field-goal units are not on the depth chart. Each is picked from the team's roster by what the slot asks for
   (a punt line is linemen and tight ends, the gunners are corners and receivers, the rush is linemen and linebackers, a kickoff
   team is safeties, linebackers and corners): the backups first, best rating first, nobody twice. Only when a position has no
   backup left does a starter of that position play (the least valuable one). The slot order below is the order men are picked in */
const FV_UNIT={
  pu:{keys:['p2','p1','p3','p0','p4','pW0','pW1','pP','pG0','pG1'],pref:{p:['OL','TE'],pW:['TE','LB','S','RB'],pP:['RB','S','LB','TE'],pG:['CB','WR','S']}},
  pr:{keys:['q2','q3','q1','q4','q0','q5','qJ0','qJ1','qM0','qM1'],pref:{q:['DL','LB'],qJ:['CB','WR','S'],qM:['LB','S','CB']}},
  kc:{keys:[0,1,2,3,4,5,6,7,8,9].map(j=>'k'+j),pref:{k:['S','LB','CB','TE','WR','RB']}},
  kr:{keys:['r0','r1','r2','r3','r4','r5','r6','r7','rb0','rb1','rb2','rm0','rm1','rm2','ru0','ru1'],pref:{r:['TE','LB','RB','WR','S'],rb:['RB','WR','CB','S'],rm:['LB','TE','RB','S'],ru:['CB','WR','S']}},
  fg:{keys:['f4','f3','f5','f2','f6','f1','f7','f0','f8'],pref:{f:['OL','TE'],fE:['TE','OL','LB']},end:['f1','f7','f0','f8']},
  fr:{keys:['g0','g1','g2','g3','g4','g5','g6','g7','g8','gE','gS'],pref:{g:['DL','LB'],gE:['LB','DL'],gS:['S','CB']}}};
const FV_UNITOF={};Object.entries(FV_UNIT).forEach(([u,d])=>d.keys.forEach(k=>FV_UNITOF[k]=u));
function fvUnitPl(L,tid,key){const u=FV_UNITOF[key];if(!u)return null;let M=L.units[u];
  if(!M){const d=FV_UNIT[u],used=new Set();M={};
    d.keys.forEach(k=>{const fam=d.end&&d.end.includes(k)?'fE':k.replace(/\d+$/,''),pref=d.pref[fam]||[];let pl=null;
      for(const ps of pref){const c=(L.bk[ps]||[]).find(x=>!used.has(x.id));if(c){pl=c;break;}}
      if(!pl)for(const ps of pref){const c=L.ros.filter(x=>x.pos===ps&&!used.has(x.id)).sort((a,b)=>a.ovr-b.ovr)[0];if(c){pl=c;break;}}
      if(pl)used.add(pl.id);M[k]=pl;});L.units[u]=M;}
  return M[key]||null;}
const FV_LU=new Map();
/* a game's lineup at a given play: the men who started it, less anyone hurt earlier in the game (the next man at his position in) */
/* the healthy men a team had for this game (today's roster outside a game) */
const fvRos=tid=>{const C=FV.lc;if(C&&C.g&&C.g.dc&&C.g.dc[tid])try{return fvLineup(tid).ros;}catch(e){softErr('fvLineup',e);}return roster(tid).filter(p=>!out(p));};
function fvLineupAt(tid,g,i){const D0=g.dc[tid],P=g.plays||[],hurt=[];let nst=null;for(let j=0;j<i&&j<P.length;j++)if(P[j].inj&&P[j].ip!=null){hurt.push(P[j].ip);if(P[j].nst&&P[j].nsT===tid)nst=P[j].nst;}const D=nst?{...D0,st:nst}:D0;
  const k='dc|'+g.id+'|'+tid+'|'+hurt.join(',');let L=FV_LU.get(k);if(L)return L;const H=new Set(hurt),ok=p=>!!p&&!H.has(p.id);
  const ros=D.ros.map(fvPl).filter(ok),st={},used=new Set();
  Object.entries(D.st).forEach(([pos,ids])=>{const a=ids.map(id=>id>=0?fvPl(id):null).map(p=>ok(p)?p:null);a.forEach(p=>p&&used.add(p.id));st[pos]=a;});
  const REL={CB:['S','LB','WR'],S:['CB','LB'],LB:['S','DL','CB'],DL:['LB','OL'],OL:['DL','TE'],WR:['TE','RB','CB'],TE:['OL','WR','LB'],RB:['WR','TE'],QB:['WR','RB'],K:['P'],P:['K']};
  Object.entries(st).forEach(([pos,a])=>{for(let j=0;j<a.length;j++)if(!a[j]){let nx=ros.filter(p=>p.pos===pos&&!used.has(p.id)).sort((x,y)=>y.ovr-x.ovr)[0];for(const alt of (nx?[]:REL[pos]||[])){nx=ros.filter(p=>p.pos===alt&&!used.has(p.id)).sort((x,y)=>y.ovr-x.ovr)[0];if(nx)break;}if(nx)used.add(nx.id);a[j]=nx||{id:-1,f:'Practice',l:'Squad',pos,ovr:35};}});
  const bench=['LB','S','CB','TE','RB','WR'].flatMap(ps=>ros.filter(p=>p.pos===ps&&!used.has(p.id)).sort((a,b)=>b.ovr-a.ovr));
  const dl4=ros.filter(p=>p.pos==='DL'&&!used.has(p.id)).sort((a,b)=>b.ovr-a.ovr)[0]||st.DL[0];
  const bk={};ros.forEach(p=>{if(!used.has(p.id))(bk[p.pos]=bk[p.pos]||[]).push(p);});Object.values(bk).forEach(l=>l.sort((a,b)=>b.ovr-a.ovr));
  if(FV_LU.size>40)FV_LU.clear();L={st,bench,dl4,bk,ros,used,units:{}};FV_LU.set(k,L);return L;}
function fvLineup(tid){{const C=FV.lc;if(C&&C.g&&C.g.dc&&C.g.dc[tid])try{return fvLineupAt(tid,C.g,C.i);}catch(e){softErr('fvLineupAt',e);}}const k=tid+'|'+G.players.length+'|'+(G.year||0)+'|'+(G.week||0)+'|'+(G.phase||'');let L=FV_LU.get(k);if(L)return L;
  const st=teamRatings(tid).st1,ros=roster(tid).filter(p=>!out(p)),used=new Set(Object.values(st).flat().map(p=>p.id));
  const bench=['LB','S','CB','TE','RB','WR'].flatMap(ps=>ros.filter(p=>p.pos===ps&&!used.has(p.id)).sort((a,b)=>b.ovr-a.ovr));
  const dl4=ros.filter(p=>p.pos==='DL'&&!used.has(p.id)).sort((a,b)=>b.ovr-a.ovr)[0]||st.DL[0];
  const bk={};ros.forEach(p=>{if(!used.has(p.id))(bk[p.pos]=bk[p.pos]||[]).push(p);});Object.values(bk).forEach(l=>l.sort((a,b)=>b.ovr-a.ovr));
  if(FV_LU.size>40)FV_LU.clear();L={st,bench,dl4,bk,ros,used,units:{}};FV_LU.set(k,L);return L;}
/* who each man on the field is. The play's own principals come from the play (the carrier, the target, the tackler,
   the returner); everyone else is the team's lineup at that spot, and the kicking units come from the bench. Each man's
   ratings then set what his body can do on the field */
function fvActPl(S,a){if(!a)return null;if(a.pl!==undefined)return a.pl;let pl=null;
  if(a.plId!=null)pl=fvPl(a.plId);
  else if(S&&S.g){const k=a.key.slice(1),n=+((k.match(/\d+$/)||[0])[0]),f=k.replace(/\d+$/,''),p=S.p||{},dk2=r=>{const e=(p.d||[]).filter(x=>x[1]===r);return e.length?e[e.length-1][0]:null;};
    if(f==='qR'||f==='rR')pl=fvPl(dk2('prt')??dk2('prY')??dk2('kr')??dk2('krY'));
    if(!pl){const tid=+a.tm===0?S.g.a:S.g.h,L=fvLineup(tid),st=L.st,pick=(arr,j)=>arr&&arr[j]&&arr[j].id>=0?arr[j]:null;
      pl=f==='oQB'?pick(st.QB,0):f==='oRB'?pick(st.RB,0):f==='oTE'?pick(st.TE,0):f==='oW'?pick(st.WR,n):f==='oL'?pick(st.OL,n):
        f==='dL'?(FE_SLOT.indexOf(n)>=0?pick(st.DL,FE_SLOT.indexOf(n)):L.dl4):f==='dB'?pick(st.LB,n):f==='dN'?pick(st.LB,2):f==='dC'?pick(st.CB,n):f==='dS'?pick(st.S,n):
        (f==='kK'||f==='fK')?pick(st.K,0):(f==='pK'||f==='fH')?pick(st.P,0):f==='qR'||f==='rR'?fvBestRet(S,a.tm):fvUnitPl(L,tid,a.key.slice(1));}}
  return a.pl=pl;}
/* how fast and how explosive each man is, calibrated to NFL tracking numbers. Top speed (real yards a second) starts
   from what is normal at his position (a 70-rated corner or receiver about 9.8, a back 9.7, a safety 9.5, a linebacker
   9.1, a tight end 8.9, a defensive lineman 8.3, an offensive lineman 7.4) and moves about 0.06 a point with his speed
   rating: a 95-speed receiver hits about 11.3 (over 23 mph), a 50-speed one about 8.6. A position's own listed speed
   is measured against 70; a lineman's against what's normal for his size. Quarterbacks are on their own scale.
   Burst is the time constant of his sprint (how long to reach about two thirds of top speed from a standstill): about
   0.75 s for an average skill player, quicker with acceleration; big men are slower off the mark */
const FV_V70={RB:9.7,WR:9.8,CB:9.8,S:9.5,LB:9.1,TE:8.9,DL:8.3,OL:7.4,QB:8.7,K:7.6,P:7.6};
const fvDev=(pl,k)=>{const v=av(pl,k),listed=!!(CORE_TRAIT[pl.pos]&&CORE_TRAIT[pl.pos].has(k));if(pl.pos==='QB')return v-72;if(listed)return v-70;return rel(pl,k)-pl.ovr;};
/* one human speed limit for every body on the field: the very fastest men run about 10.3 yards a second flat out, and nobody, at any
   moment, goes faster than FV_VCAP. Above 9.9 a man's rating still makes him faster, but by less and less */
const FV_VCAP=10.9;
/* two men in contact (a tackle, two going up for the same ball): their centres stay at least this far apart, bodies touching */
const FV_TOUCH=.42,FV_JUMP=.76;   /* (centre to centre: a tackler wrapped around his runner; two men going up for the same ball, shoulder to shoulder) */
/* two men on the ground side by side */
const FV_DOWN2=.58;
const fvTop=pl=>{if(!pl)return 9;const v=clamp((FV_V70[pl.pos]||9)+fvDev(pl,'spd')*.06,6,11.6);return v>9.9?9.9+(v-9.9)*.25:v;};
const fvTau=pl=>{if(!pl)return .8;const big=pl.pos==='OL'||pl.pos==='DL'?.18:pl.pos==='TE'||pl.pos==='QB'||pl.pos==='LB'?.06:0;return clamp(.75+big-fvDev(pl,'acc')*.009,.5,1.15);};
/* the acceleration he can put down (yards a second, every second): about 12 for an average skill player out of a stop */
const fvAcc=pl=>fvTop(pl)/fvTau(pl);
/* how quickly he reads a play and reacts (seconds): recognition and awareness */
const fvRead=pl=>{if(!pl)return .3;const v=Math.max(av(pl,'prc')||0,0)?(av(pl,'prc')*.6+av(pl,'awr')*.4):av(pl,'awr');return clamp(.46-(v-40)*.0042,.18,.5);};
const fvRT=()=>!!UI.live;   /* every speed plays the same real-time action: Normal at 1x, Fast at 3x, Highlights at 1x */
function fvScript(g,i,ko,rt=fvRT()){
  if(FV.gid!==g.id){FV.sc.clear();FV.gid=g.id;}
  const ck=i+':'+(ko===2?2:ko?1:0)+(rt?':rt':'');let S=FV.sc.get(ck);
  if(!S){
    S=fvCast(g,i,ko,rt);
    try{fvBallSane(S);}catch(e){softErr('fvBallSane',e);}
    try{fvDownStill(S);}catch(e){softErr('fvDownStill',e);}
    try{fvNames(S,g,i,ko);fvOobFinish(S,g,i,ko);}catch(e){softErr('fvNames',e);}
    try{fvNoOverrun(S);}catch(e){softErr('fvNoOverrun',e);}
    try{fvTkClose(S,g,i,ko);}catch(e){softErr('fvTkClose',e);}
    try{fvHitTouch(S);}catch(e){softErr('fvHitTouch',e);}
    try{fvImpact(S);}catch(e){console.warn(e);}
    try{fvRushThrough(S);}catch(e){console.warn(e);}
    try{fvGangSpace(S);}catch(e){console.warn(e);}
    try{fvAfterScore(S,g,i,ko);}catch(e){console.warn(e);}
    try{fvSpeedCap(S);}catch(e){softErr('fvSpeedCap',e);}try{S.deOv=0;fvDeOverlap(S,g,i,ko);}catch(e){console.warn(e);}try{fvHitKeep(S);}catch(e){console.warn(e);}
    FV.sc.set(ck,S);
  }
  return S;
}
/* a kick's returner (and anyone else who picks up a kick) carries his name plate like every ball carrier; a fair catch shows it as he catches */
function fvNames(S,g,i,ko){const B=S&&S.ball;if(!B||!B.length||!S.act||ko===2)return;const p=ko?null:(g.plays[i]||{});if(p&&/^(fg|miss)$/.test(p.type))return;
  if(!B.some(b=>b.sp==='boot'))return;const nm=a=>{const pl=fvActPl(S,a);return pl&&pl.l?String(pl.l).toUpperCase().slice(0,13):'';};
  const named=new Set(B.filter(b=>b.k==='h'&&b.name&&b.a).map(b=>b.a));
  B.forEach(b=>{if(b.k!=='h'||!b.a||b.name||b.quiet||b.hold)return;if(!B.some(x=>x.sp==='boot'&&x.t1<=b.t0+1))return;if(b.down&&named.has(b.a))return;const n=nm(b.a);if(n){b.name=n;named.add(b.a);}});}
/* a man who goes out of bounds goes out: his last steps carry him over the sideline instead of stopping a yard and a half inside it */
function fvOobFinish(S,g,i,ko){if(ko||!S||!S.ball)return;const p=g.plays[i]||{};if(!(S.oobRet&&p.type==='int')&&(!/out of bounds/i.test(p.txt||'')||/punt|kick/i.test(p.txt||'')||!/^(run|pass|td|sack)$/.test(p.type)))return;
  const dn=S.ball.find(b=>b.k==='h'&&b.down&&b.a);if(!dn)return;const a=dn.a,q=fvAt(a.k,dn.t0),side=q[1]<FV_FW/2?-1:1,edge=side<0?q[1]:FV_FW-q[1];if(edge>4.5)return;
  const air=S.ball.filter(b=>b.k==='a'&&b.t1<=dn.t0+1).reduce((m,b)=>Math.max(m,b.t1),0),own=S.ball.filter(b=>b.k==='h'&&b.a===a&&b.t1<=dn.t0+1).reduce((m,b)=>Math.min(m,b.t0),dn.t0),dy=(side<0?-.35:FV_FW+.35)-q[1];
  /* (no faster than he can run: the step over the line comes as he slows, a longer stride if it has to) */
  const pl=fvActPl(S,a),top=pl?fvTop(pl):9,R=t=>S.fwd?S.fwd(t):t*FV_RTK,K0=a.k.map(k=>({...k})),peak=(K,u0,u1)=>{let m=0,pv=fvAt(K,u0-20),pr=R(u0-20);for(let t=u0;t<=u1+20;t+=20){const z=fvAt(K,t),r=R(t),v=Math.hypot(z[0]-pv[0],z[1]-pv[1])/((r-pr)/1000);if(v>m)m=v;pv=z;pr=r;}return m;};
  const base=Math.max(dn.t0-120,air+60,own+40),w0=Math.max(480,Math.abs(dy)*220);let best=null;
  oob:for(const sh of [0,80,160,260])for(const wm of [1,1.5,2.2]){const t0=Math.max(base,Math.min(dn.t0+sh-120,dn.t0+140)),t1=t0+w0*wm,K=K0.map(k=>({...k}));const last=K[K.length-1];if(last.t<t1)K.push({...last,t:t1});
    K.forEach(k=>{if(k.t>=t0){const f=fvEase((k.t-t0)/(t1-t0));k.y+=dy*f;}});const pk=peak(K,t0,t1),lim=Math.max(top*1.03,peak(K0,t0,t1)+.2);if(!best||pk<best.pk)best={K,pk,t1};if(pk<=lim){best={K,pk,t1};break oob;}}
  if(best){a.k=best.K;S.oobFin=1;if(best.t1+40>S.dur){S.dur=best.t1+40;if(S.rdur!=null)S.rdur=S.dur*FV_RTK;}if(best.t1+40>dn.t1)dn.t1=best.t1+40;
    /* the ball is dead where he crosses the line, and he crosses it on his feet: run out, not brought down */
    let tX=null;for(let t=dn.t0-200;t<=dn.t1;t+=10){const z=fvAt(a.k,t);if(z[1]<0||z[1]>FV_FW){tX=t;break;}}
    if(tX!=null&&tX>dn.t0){const pv=S.ball.find(b=>b.k==='h'&&b.a===a&&!b.down&&Math.abs(b.t1-dn.t0)<2);if(pv){pv.t1=tX;dn.t0=tX;}}
    dn.oob=1;if(dn.t1<dn.t0+300){dn.t1=dn.t0+300;if(dn.t1>S.dur){S.dur=dn.t1;if(S.rdur!=null)S.rdur=S.dur*FV_RTK;}}}}
/* single-step speed spikes (a brief jump along a path): re-pace arc length smoothly across a window between fixed anchors */
/* INTO THE HIT AT SPEED. A tackler closes on the man with the ball and hits him; the runner runs until he is hit. Several of the passes
   above smooth a man's path around the fixed moment of the hit, and a smoothing does not know that a hit is a collision: the sudden loss of
   speed that the hit causes was spread back over the half second before it, so both men braked, as if by agreement, before they met.
   Here each man's last approach is timed again along the very same path: from where he still had his speed he keeps it, or builds it,
   right up to the hit, and any speed he has to give up is given up early, gently, never in the last steps. Where he is and when, at the
   hit and before the approach, is unchanged, so the hit, the spot and the tackler are the game's. The runner's fall is then timed from
   the speed he really hits at (and the tackler, who goes down with him, the same way), so the stop comes from the hit and not before it. */
function fvImpact(S){
  if(!S||!S.act||!S.ball||!S.fx||!S.fx.length||!(S.dur>0)||S.bad)return S;
  const K=FV_RTK,rs=ms=>ms/K,B=S.ball,st=rs(10),dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  const anchorsOf=a=>{const T=[];for(const b of B){if(b.k==='h'&&b.a===a){T.push(b.t0,b.t1);}else{if(b.from===a)T.push(b.t0);if(b.to===a)T.push(b.t1);}}
    for(const x of S.anch||[])if(x[0]===a)T.push(x[1]);for(const m of S.mv||[])if(m.kind==='down'&&m.a===a)T.push(m.t0);return T;};
  /* the old path, sampled densely, with its arc length */
  const sample=(a,t0,t1)=>{const ts=[],xs=[],ys=[],cs=[0];for(let t=t0;;t+=st){const tt=Math.min(t,t1),q=fvAt(a.k,tt);ts.push(tt);xs.push(q[0]);ys.push(q[1]);
      if(ts.length>1){const j=ts.length-1;cs.push(cs[j-1]+Math.hypot(xs[j]-xs[j-1],ys[j]-ys[j-1]));}if(tt>=t1)break;}return {ts,xs,ys,cs};};
  const atArc=(P,s)=>{const c=P.cs,n=c.length;if(s<=0)return [P.xs[0],P.ys[0]];if(s>=c[n-1])return [P.xs[n-1],P.ys[n-1]];let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<s)lo=m;else hi=m;}
    const f=(s-c[lo])/Math.max(1e-9,c[hi]-c[lo]);return [P.xs[lo]+(P.xs[hi]-P.xs[lo])*f,P.ys[lo]+(P.ys[hi]-P.ys[lo])*f];};
  const timeAtArc=(P,s)=>{const c=P.cs,n=c.length;if(s<=0)return P.ts[0];if(s>=c[n-1])return P.ts[n-1];let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(c[m]<s)lo=m;else hi=m;}
    const f=(s-c[lo])/Math.max(1e-9,c[hi]-c[lo]);return P.ts[lo]+(P.ts[hi]-P.ts[lo])*f;};
  const spd=(a,t,w)=>{const p=fvAt(a.k,Math.max(0,t-w)),q=fvAt(a.k,t+w);return dist(p,q)/(((t+w)-Math.max(0,t-w))*K/1000);};
  const spdIn=(a,t,w)=>{const p=fvAt(a.k,Math.max(0,t-w)),q=fvAt(a.k,t);return dist(p,q)/((t-Math.max(0,t-w))*K/1000||1);};
  /* write a stretch of keys: pos(t) for t in [t0,t1], keeping every key outside it */
  const write=(a,t0,t1,pos)=>{const keep=a.k.filter(k=>k.t<t0-.5||k.t>t1+.5),ins=[];const m=Math.max(2,Math.round((t1-t0)/rs(40)));
    for(let j=0;j<=m;j++){const t=t0+(t1-t0)*j/m,q=pos(t);ins.push({t,x:q[0],y:clamp(q[1],.3,FV_FW-.3),s:0});}
    a.k=keep.concat(ins).sort((x,y)=>x.t-y.t).filter((k,j,A)=>!j||k.t>A[j-1].t+.5);};
  /* the approach: returns his new speed at the hit (yd/s), or 0 when his path is left as it was */
  const approach=(X,tc,lo,partner)=>{const pl=fvActPl(S,X);if(!pl)return 0;const top=fvTop(pl),acc=fvAcc(pl);
    let t0=Math.max(lo,tc-rs(1500),0);for(const t of anchorsOf(X))if(t<tc-rs(30)&&t>t0)t0=t;
    /* not across a block: from the last moment another man (not the one he is about to hit) had his hands on him */
    for(let t=tc-rs(60);t>t0;t-=rs(30)){const q=fvAt(X.k,t);if(S.act.some(o=>o!==X&&o!==partner&&o.tm!==X.tm&&dist(fvAt(o.k,t),q)<1.25)){t0=t+rs(60);break;}}
    if(tc-t0<rs(420))return 0;
    let vp=0;for(let t=Math.max(t0,tc-rs(800));t<=tc;t+=rs(25))vp=Math.max(vp,spd(X,t,rs(25)));const vc0=spdIn(X,tc,rs(80));
    if(vp<3.6||vc0>=vp*.82)return 0;
    const P=sample(X,t0,tc),Lof=ta=>{const j=Math.round((ta-t0)/st);return P.cs[P.cs.length-1]-P.cs[Math.max(0,Math.min(P.cs.length-1,j))];};
    let best=null;
    /* the latest start from which he can keep building speed all the way in */
    for(let ta=tc-rs(450);ta>=t0;ta-=rs(20)){const T=(tc-ta)*K/1000,L=Lof(ta),va=spd(X,ta,rs(20)),vavg=L/T;if(va>vavg)continue;
      for(const k of [1,1.5,2,3,4,6,8]){const vc=va+(vavg-va)*(k+1)/k;if(vc>top*1.03)continue;if(k*(vc-va)/T>acc*1.25)break;best={ta,T,L,va,vc,k,up:1};break;}
      if(best)break;}
    /* none: he has more ground than time, so he eases off early (over as long a stretch as there is) and comes in at a steady speed */
    if(!best){const ta=Math.max(t0,tc-rs(1200)),T=(tc-ta)*K/1000;if(T<.42)return 0;const L=Lof(ta),va=spd(X,ta,rs(20)),vavg=L/T;
      if(va<=vavg)return 0;const m=clamp(4*(va/vavg-1),1,8),vf=(vavg*(m+1)-va)/m;if(vf<vc0*1.12||vf<1)return 0;best={ta,T,L,va,vc:vf,m,up:0};}
    const b=best,L0=P.cs[P.cs.length-1]-b.L,
      sOf=u=>b.up?b.T*(b.va*u+(b.vc-b.va)*(u-(1-Math.pow(1-u,b.k+1))/(b.k+1))):b.T*(b.vc*u+(b.va-b.vc)*(1-Math.pow(1-u,b.m+1))/(b.m+1));
    const sc=b.L/Math.max(1e-9,sOf(1));
    write(X,b.ta,tc,t=>atArc(P,L0+sOf(clamp((t-b.ta)/(tc-b.ta),0,1))*sc));
    return b.vc;};
  const seen=new Set();let n=0;
  for(const f of S.fx.slice().sort((x,y)=>x.t-y.t)){const T=f.a;if(!T||!S.act.includes(T))continue;const tc=f.t;
    const hb=B.find(b=>b.k==='h'&&b.a&&b.a.tm!==T.tm&&b.t0<=tc+1&&tc<=b.t1+1);if(!hb)continue;const C=hb.a;if(seen.has(C))continue;
    const dn=B.find(b=>b.k==='h'&&b.down&&b.a===C&&b.t0>=tc-rs(60)&&b.t0<=tc+rs(1200));if(!dn)continue;
    if(dist(fvAt(T.k,tc),fvAt(C.k,tc))>1.7)continue;seen.add(C);
    const isQB=/^oQB$/.test(C.key.slice(1).replace(/\d+$/,''));
    /* the runner first: from when he had the ball (a moment after he got it) */
    const own=B.filter(b=>b.k==='h'&&b.a===C&&b.t1<=tc+1).map(b=>b.t0),lo=(own.length?Math.min(...own.filter(t=>t>=hb.t0-1)):hb.t0)+rs(140);
    let vcC=0;if(!isQB){const old=C.k.slice();vcC=approach(C,tc,lo,T);if(vcC)n++;
      /* his fall from the hit: the same ground, timed from the speed he hits at (the tackler, locked onto him, keeps time with him) */
      if(vcC){let tE=tc+rs(100);for(let t=tc+rs(40);t<=S.dur;t+=rs(20)){if(spd({k:old},t,rs(30))<.3){tE=t;break;}tE=t;}
        const Tp=(tE-tc)*K/1000;if(Tp>.12){const Pc=sample({k:old},tc,tE),Lp=Pc.cs[Pc.cs.length-1],v0=Lp>0?spdIn({k:old},tc+rs(60),rs(60)):0;
          if(Lp>.15&&vcC>v0*1.15){const p=clamp(vcC*Tp/Lp,1.15,5),sN=u=>Lp*(1-Math.pow(1-u,p));
            const Pt=sample(T,tc,tE),tPhi=t=>timeAtArc(Pc,sN(clamp((t-tc)/(tE-tc),0,1)));
            write(C,tc,tE,t=>atArc(Pc,sN(clamp((t-tc)/(tE-tc),0,1))));
            const oldT=T.k.slice();write(T,tc,tE,t=>fvAt(oldT,tPhi(t)));}}}}
    /* the tackler */
    if(approach(T,tc,0,C))n++;}
  if(n)S.impact=n;return S;}
/* A MAN WITH THE BALL IS NEVER PARKED. A short completion or a run that is stopped for little gain could leave the man with the
   ball standing still for a second or more while the man credited with the stop came from far away to make it, and a corner who was
   right on him at the catch drifted off and watched. Now: when a defender is on him as he stops, that defender has hold of him and
   keeps it, the two of them wrestling on the spot until help arrives to finish it. When nobody is on him, he keeps working: he
   slides along the line he has reached, away from the pursuit (or toward the middle), at a runner's pace, looking for a lane. The
   yards are the game's (his line toward the goal does not change); the pursuit, the hit and the pile are drawn around where he is. */
function fvRunOn(S,g,i){
  if(!S||!S.act||!S.ball||S.bad||!(S.dur>0)||S.fumT!=null)return S;const p=g.plays[i]||{};if(!/^(run|pass)$/.test(p.type))return S;
  const K=FV_RTK,rs=ms=>ms/K,B=S.ball,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const dn=B.find(b=>b.k==='h'&&b.down&&b.a);if(!dn)return S;const C=dn.a;if(/QB$/.test(C.key))return S;
  const own=B.filter(b=>b.k==='h'&&b.a===C&&!b.down&&b.t1<=dn.t0+1);if(!own.length)return S;
  const t0=Math.min(...own.map(b=>b.t0))+rs(150);let tEnd=dn.t0;for(const f of S.fx||[])if(f.a&&f.a.tm!==C.tm&&f.t>t0&&f.t<tEnd)tEnd=f.t;tEnd-=rs(60);
  if(tEnd-t0<rs(450))return S;
  const pl=fvActPl(S,C);if(!pl)return S;const top=fvTop(pl);
  const spd=(k,t)=>{const a=fvAt(k,Math.max(0,t-rs(30))),b=fvAt(k,t+rs(30));return dist(a,b)/(60/1000);};
  const opp=S.act.filter(a=>a.tm!==C.tm),near=t=>{const q=fvAt(C.k,t);let m=1e9,o=null;for(const a of opp){const d=dist(fvAt(a.k,t),q);if(d<m){m=d;o=a;}}return [m,o];};
  /* the stand: the first moment he is (near enough) still, and how much of the time after it he stays so */
  let i0=null,idle=0;for(let t=t0;t<=tEnd;t+=rs(20)){const v=spd(C.k,t);if(v<1.3){if(i0==null)i0=t;idle+=20;}else if(i0!=null&&idle<150){i0=null;idle=0;}}
  if(i0==null||idle<350)return S;const T=(tEnd-i0)*K/1000;if(T<.35)return S;
  const old=C.k.slice(),[d0,o0]=near(i0);
  if(d0<1.5&&o0&&!(S.fx||[]).some(f=>f.a===o0&&f.t<=tEnd+rs(80))){
    /* WRAPPED UP: he fights to get loose (a short rocking drive, a little lateral) and the man who has him stays on him */
    const D=o0,oldD=D.k.slice(),q0=fvAt(oldD,i0),c0=fvAt(old,i0),ofs=[q0[0]-c0[0],q0[1]-c0[1]],on=Math.hypot(ofs[0],ofs[1])||1,want=Math.min(on,.7)/on;
    const ramp=t=>{const u=clamp((t-i0)/rs(250),0,1);return u*u*(3-2*u);},sway=t=>{const tt=(t-i0)*K/1000;return [.12*Math.sin(tt*6.3),.28*Math.sin(tt*4.4+.6)];};
    try{fvSplice(C,i0,tEnd,t=>{const q=fvAt(old,t),w=sway(t),r=ramp(t);return [q[0]+w[0]*r,q[1]+w[1]*r];},rs(160));
      fvSplice(D,i0,tEnd+rs(60),t=>{const c=fvAt(C.k,Math.min(t,tEnd)),r=ramp(t),f=1+(want-1)*r;return [c[0]+ofs[0]*f,c[1]+ofs[1]*f];},rs(320));}catch(e){C.k=old;D.k=oldD;return S;}
    S.wrapUp=(S.wrapUp||0)+1;return S;}
  if(d0<1.8)return S;
  /* FREE: which way to slide (away from the nearest man coming, else toward the middle) and how much room there is */
  const q0=fvAt(C.k,i0),o=o0;let sg=o?Math.sign(q0[1]-fvAt(o.k,i0)[1]):0;if(!sg||Math.abs(q0[1]-FV_FW/2)>FV_FW/2-8)sg=Math.sign(FV_FW/2-q0[1])||1;
  const room=s=>s>0?FV_FW-3-q0[1]:q0[1]-3;
  const ac=7,run=(vl,tt)=>{const tr=vl/ac;return tt<=tr?.5*ac*tt*tt:.5*ac*tr*tr+vl*(tt-tr);};
  let vl=clamp(top*.45,3.2,5),D=run(vl,T);if(room(sg)<D&&room(-sg)>room(sg))sg=-sg;const R=Math.min(room(sg),6);if(R<1.2)return S;
  if(D>R){let lo=.5,hi=vl;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(run(m,T)>R)hi=m;else lo=m;}vl=lo;}
  if(vl<1.6)return S;
  try{fvSplice(C,i0,tEnd,t=>{const q=fvAt(old,t);return [q[0],q[1]+sg*run(vl,(t-i0)*K/1000)];},rs(120),true);}catch(e){C.k=old;return S;}
  S.runOn=(S.runOn||0)+1;return S;}
/* THE RUSH CARRIES ON. A rusher who gets to the quarterback just as the ball comes out was stopping on the spot from a full sprint,
   standing beside the quarterback and then sprinting off again. A man running that fast cannot stop that fast: he now pulls up the
   way a body does, carrying on a step or two past the quarterback (around him, never through him), plants, and comes back into the
   play on the path he already had. Nothing about the play's result changes. */
function fvRushThrough(S){
  if(!S||!S.act||!S.ball||S.bad||!S.rushT||!S.rushT.rushers)return S;const thr=S.ball.find(b=>b.k==='a'&&b.sp==='thr');if(!thr||!thr.from)return S;
  const K=FV_RTK,rs=ms=>ms/K,QB=thr.from,tE=thr.t0,st=rs(20),A=7.5,dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);let n=0;
  for(const a of S.rushT.rushers){if(!a||a.tm===QB.tm)continue;
    if((S.fx||[]).some(f=>f.a===a&&f.t>tE-rs(400)&&f.t<tE+rs(2700)))continue;if(S.ball.some(b=>b.k==='h'&&b.a===a))continue;
    if((S.mv||[]).some(m=>m.a===a&&m.kind!=='lift'&&m.t1>tE-rs(200)&&m.t0<tE+rs(2400)))continue;   /* (a leap at the ball keeps his momentum: he carries through it) */
    if(dist(fvAt(a.k,tE),fvAt(QB.k,tE))>2.6)continue;
    const ts=[],v=[];for(let t=tE-rs(400);t<=tE+rs(900);t+=st){const p=fvAt(a.k,t-st/2),q=fvAt(a.k,t+st/2);ts.push(t);v.push(dist(p,q)/(.02));}
    const j0=Math.round(rs(300)/st),vb=v[j0];if(!(vb>4.5))continue;
    let jm=j0;for(let j=j0;j<v.length&&ts[j]<=tE+rs(700);j++)if(v[j]<v[jm])jm=j;if(v[jm]>=vb*.55)continue;
    /* he follows his old line as a body would: the same targets, but never more than a body's braking or drive, and never through
       the quarterback, then settles back onto his own path */
    const old=a.k.slice(),tb=Math.max(0,ts[0]+rs(100)),tz=Math.min(S.dur-rs(100),tE+rs(2200)),Am=12.5,w=6.5,h=.01,out=[];
    let P=fvAt(old,tb),V=(()=>{const p=fvAt(old,tb-rs(10)),q=fvAt(old,tb+rs(10));return [(q[0]-p[0])/.02,(q[1]-p[1])/.02];})(),dev=0;
    for(let tr=0,t=tb;t<=tz;tr+=h,t=tb+rs(tr*1000)){const g0=fvAt(old,t),g1=fvAt(old,t+rs(10)),gv=[(g1[0]-g0[0])/.01,(g1[1]-g0[1])/.01];
      let ax=w*w*(g0[0]-P[0])+2*w*(gv[0]-V[0]),ay=w*w*(g0[1]-P[1])+2*w*(gv[1]-V[1]);
      const qb=fvAt(QB.k,t),dx=P[0]-qb[0],dy=P[1]-qb[1],dq=Math.hypot(dx,dy)||1;if(dq<1.05){const f=(1.05-dq)*90;ax+=dx/dq*f;ay+=dy/dq*f;}
      const am=Math.hypot(ax,ay);if(am>Am){ax*=Am/am;ay*=Am/am;}
      V=[V[0]+ax*h,V[1]+ay*h];const vm=Math.hypot(V[0],V[1]),cap=Math.max(vb,fvTop(fvActPl(S,a)||{})||vb)*1.06;if(vm>cap){V[0]*=cap/vm;V[1]*=cap/vm;}
      P=[P[0]+V[0]*h,P[1]+V[1]*h];if(Math.round(tr*100)%2===0)out.push({t,x:P[0],y:P[1],s:0});dev=Math.max(dev,dist(P,g0));}
    const end=out[out.length-1],gE=fvAt(old,end.t),off=[end.x-gE[0],end.y-gE[1]];
    if(dev<.2||dev>4)continue;
    const offN=Math.hypot(off[0],off[1]);if(offN>2.2)continue;   /* (he would not be back on his own line in time: leave it) */
    try{fvSplice(a,tb,end.t,t=>{let j=1;while(j<out.length-1&&out[j].t<t)j++;const p=out[j-1],q=out[j],f=clamp((t-p.t)/((q.t-p.t)||1),0,1);return [p.x+(q.x-p.x)*f,p.y+(q.y-p.y)*f];},rs(clamp(offN*500,500,1100)));}catch(x){a.k=old;continue;}
    n++;}
  S.rushThru=n;return S;}
/* A TACKLER WHO RUNS PAST THE MAN HE THEN TACKLES. A defender who comes up on a runner from behind or from the side brings him down from
   there: he does not go by him at arm's length and turn to make the hit from in front. Where a hitter's path closes on the runner and goes by
   him before his hit, the last stretch of his approach is drawn again around the runner: he keeps the side he was coming from and closes
   straight in to the hit, easing out of the line he was on, at a speed his legs allow (if they cannot, his path is left as it was) */
function fvNoOverrun(S){
  if(!S||!S.act||!S.ball||S.bad||!(S.dur>0))return S;
  const B=S.ball,R=t=>S.fwd?S.fwd(t):t*FV_RTK,held=B.filter(b=>b.k==='h'&&b.a&&!b.down);
  for(const f of (S.fx||[])){const h=f.a;if(!h)continue;const s=held.find(b=>f.t>=b.t0+1&&f.t<=b.t1+1);if(!s||s.a===h||s.a.tm===h.tm)continue;const c=s.a;
    const rel=t=>{const a=fvAt(h.k,t),q=fvAt(c.k,t);return [a[0]-q[0],a[1]-q[1]];};
    const c1=fvAt(c.k,f.t),c0=fvAt(c.k,f.t-60),vx=c1[0]-c0[0],vy=c1[1]-c0[1],vn=Math.hypot(vx,vy);if(vn<.05)continue;
    const r1=rel(f.t),d1=Math.hypot(r1[0],r1[1]),ah1=(r1[0]*vx+r1[1]*vy)/vn;
    let dm=9,tm=0;for(let t=Math.max(s.t0,f.t-700);t<=f.t-150;t+=10){const r=rel(t),d=Math.hypot(r[0],r[1]);if(d<dm){dm=d;tm=t;}}
    if(!(dm<1.0&&d1>dm+.3&&ah1>.3))continue;
    const pl=fvActPl(S,h);if(!pl)continue;const top=fvTop(pl)*1.05,oldK=h.k.slice(),oAt=t=>fvAt(oldK,t);
    const dnM=(S.mv||[]).find(m=>m.kind==='down'&&m.a===h&&m.t0>=f.t-100&&m.t0<=f.t+300);
    /* never pull a defender away from an earlier hit or fall of his own: only re-route starting 150 ms after it */
    let floor=s.t0+20;
    for(const g of (S.fx||[]))if(g!==f&&g.a===h&&g.t<f.t-1)floor=Math.max(floor,g.t+150);
    for(const m of (S.mv||[]))if(m!==dnM&&m.a===h&&m.t0<f.t)floor=Math.max(floor,(m.t1!=null?m.t1:m.t0)+150);
    for(const back of [250,400,550,750,950]){const tq=Math.max(floor,tm-back);if(f.t-tq<200)continue;
      const r0=rel(tq),rr0=Math.hypot(r0[0],r0[1]);if(rr0<1.2){if(tm-back<=floor)break;continue;}
      const th=Math.atan2(r0[1],r0[0]),rE=.85;
      const F=t=>{const u=Math.min(1,Math.max(0,(t-tq)/(f.t-tq))),e=u*u*(3-2*u),r=rr0+(rE-rr0)*e,q=fvAt(c.k,t),nx=q[0]+Math.cos(th)*r,ny=q[1]+Math.sin(th)*r;
        let w=Math.min(1,u/.35);w=w*w*(3-2*w);const o=oAt(t);return [o[0]+(nx-o[0])*w,o[1]+(ny-o[1])*w];};
      let ok=true,pv=oAt(tq-20);for(let t=tq;t<=f.t;t+=20){const q=F(t),v=Math.hypot(q[0]-pv[0],q[1]-pv[1])/((R(t)-R(t-20))/1000);if(v>top){ok=false;break;}pv=q;}
      if(!ok){if(tm-back<=floor)break;continue;}
      fvSplice(h,tq,f.t,F,400,!!dnM);S.noOverrun=(S.noOverrun||0)+1;break;}}
  return S;}
/* the tackle is credited to a man; if his body is still yards away when the runner goes down (he could not trade bodies with the man
   who got there: not the same kind of player), he is the one who closes and makes it, at a run his legs allow, from as late as he can */
function fvTkClose(S,g,i,ko){if(ko||!S||!S.ball||!S.act||S.bad)return;const p=g.plays[i]||{};if(p.nul||p.type==='fum'||(p.m&&(p.m.ff!=null||p.m.fa!=null)))return;
  const tkId=((p.d||[]).find(e=>e[1]==='tk')||[])[0];if(tkId==null)return;
  const dn=S.ball.find(b=>b.k==='h'&&b.down&&b.a);if(!dn)return;const C=dn.a,T=S.act.find(a=>{const q=fvActPl(S,a);return q&&q.id===tkId;});if(!T||T===C||T.tm===C.tm)return;
  const td=dn.t0,cp=fvAt(C.k,td),R=t=>S.fwd?S.fwd(t):t*FV_RTK,dist=a=>{const q=fvAt(a.k,td);return Math.hypot(q[0]-cp[0],q[1]-cp[1]);};
  if(dist(T)<=1.2)return;
  const named=new Set([...Object.values(p.m||{}).filter(v=>typeof v==='number'),...(p.d||[]).map(e=>e[0])]);
  const upAt=a=>{const dm=(S.mv||[]).filter(m=>m.kind==='down'&&m.a===a&&m.t1>=td-1400);return dm.length?Math.max(...dm.map(m=>m.t1))+60:0;};
  const trade=(a,b)=>{const A=fvActPl(S,a),B=fvActPl(S,b);if(!A||!B)return false;a.pl=B;delete a.plId;b.pl=A;delete b.plId;return true;};
  /* run a man in to the runner: the latest start from which he gets there at his own speed (after he is back on his feet) */
  const bring=a=>{const up=upAt(a);if(up>td-150)return false;const top=fvTop(fvActPl(S,a))*.95;
    for(let W=180;W<=3200;W+=40){const tA=td-W;if(tA<=40||tA<up)break;const p0=fvAt(a.k,tA);let ux=p0[0]-cp[0],uy=p0[1]-cp[1];const ul=Math.hypot(ux,uy)||1;ux/=ul;uy/=ul;
      const to=[cp[0]+ux*.8,cp[1]+uy*.8],real=(R(td)-R(tA))/1000;if(Math.hypot(to[0]-p0[0],to[1]-p0[1])/real>top*(W>1300?.97:.82))continue;
      const F=t=>{const u=clamp((t-tA)/(td-tA),0,1),e=u*u*(3-2*u)*.4+u*.6,c=fvAt(C.k,t),aim=[c[0]+ux*.8,c[1]+uy*.8],w=u*u*u;
        return [(p0[0]+(to[0]-p0[0])*e)*(1-w)+aim[0]*w,(p0[1]+(to[1]-p0[1])*e)*(1-w)+aim[1]*w];};
      let ok=true,pv=fvAt(a.k,tA-20);for(let t=tA;t<=td+1;t+=20){const q=t<=tA?fvAt(a.k,t):F(t),v=Math.hypot(q[0]-pv[0],q[1]-pv[1])/((R(t)-R(t-20))/1000);if(v>top*1.05){ok=false;break;}pv=q;}
      if(!ok)continue;fvSplice(a,tA,td,F,300,true);return true;}
    return false;};
  const pos=(fvActPl(S,T)||{}).pos,free=a=>a!==T&&a.tm===T.tm&&!named.has((fvActPl(S,a)||{}).id)&&upAt(a)<=td-150;
  /* a teammate is already making the hit as he goes down (a crowd of coverage men on a returner): that man is the tackler and carries the name */
  {const hx=(S.fx||[]).filter(f=>f.a&&free(f.a)&&Math.abs(f.t-td)<=300).map(f=>({a:f.a,d:dist(f.a)})).filter(c=>c.d<=1.2).sort((x,y)=>x.d-y.d)[0];if(hx&&trade(T,hx.a)){S.tkSwap=(S.tkSwap||0)+1;return;}}
  if(bring(T)){S.tkClose=(S.tkClose||0)+1;return;}
  /* he cannot get there: the man of his own kind who is there takes his name */
  const kin=S.act.filter(a=>free(a)&&fvHolds(a,pos)).map(a=>({a,d:dist(a)})).sort((x,y)=>x.d-y.d)[0];
  if(kin&&kin.d<=2.5&&trade(T,kin.a)){S.tkSwap=(S.tkSwap||0)+1;return;}
  /* or the nearest teammate who is there, or who can get there, makes it and carries the name */
  for(const c of S.act.filter(free).map(a=>({a,d:dist(a)})).sort((x,y)=>x.d-y.d)){if(c.d<=2){if(trade(T,c.a)){S.tkSwap=(S.tkSwap||0)+1;return;}continue;}
    if(bring(c.a)){trade(T,c.a);S.tkSwap2=(S.tkSwap2||0)+1;return;}}
  S.tkCloseMiss=(S.tkCloseMiss||0)+1;}
/* Two bodies never share ground. Each pair that comes closer than two bodies' width (an opponent: a little less, the squeeze of contact)
   is eased apart: men who cross slide around each other on the side they were already on, men who lean on each other (a block) are
   held at contact. The runner, a catch, the throw and a tackle are never moved; a man on the ground is stepped over. */
function fvDeOverlap(S,g,i,ko){if(!S||!S.act||!S.ball||!(S.dur>0)||S.bad)return S;const A=S.act,B=S.ball,DT=20,n=A.length;if(n<2)return S;
  const end=Math.max(S.dur,...A.map(a=>a.k[a.k.length-1].t)),N=Math.ceil(end/DT)+1;if(N<4)return S;
  const T=new Float64Array(N);for(let k=0;k<N;k++)T[k]=Math.min(end,k*DT);
  const fw=t=>S.fwd?S.fwd(t):t*FV_RTK,DR=new Float64Array(N);for(let k=1;k<N;k++)DR[k]=Math.max(1e-4,(fw(T[k])-fw(T[k-1]))/1000);
  /* sample each actor's Hermite path onto T[] in one forward pass (same math as fvAt, without per-frame rescans or array allocations) */
  const PX=new Array(n),PY=new Array(n),OX=new Array(n),OY=new Array(n),TM=new Int8Array(n),VMX=new Float64Array(n);
  for(let x=0;x<n;x++){
    const a=A[x],ak=a.k,m=ak.length,pxa=new Float64Array(N),pya=new Float64Array(N);
    let idx=0;
    for(let k=0;k<N;k++){
      const t=T[k];
      if(t<=ak[0].t){pxa[k]=ak[0].x;pya[k]=ak[0].y;continue;}
      if(t>=ak[m-1].t){pxa[k]=ak[m-1].x;pya[k]=ak[m-1].y;continue;}
      while(ak[idx+1].t<t)idx++;
      const p0=ak[idx],p1=ak[idx+1],dt=p1.t-p0.t,s=(t-p0.t)/dt;
      let m0x=0,m0y=0,m1x=0,m1y=0;
      if(!(p0.s||idx===0)){const pr=ak[idx-1],nx=ak[idx+1],d=nx.t-pr.t;m0x=(nx.x-pr.x)/d*dt;m0y=(nx.y-pr.y)/d*dt;}
      if(!(p1.s||idx+1===m-1)){const pr=ak[idx],nx=ak[idx+2],d=nx.t-pr.t;m1x=(nx.x-pr.x)/d*dt;m1y=(nx.y-pr.y)/d*dt;}
      const s2=s*s,s3=s2*s,h00=2*s3-3*s2+1,h10=s3-2*s2+s,h01=-2*s3+3*s2,h11=s3-s2;
      pxa[k]=h00*p0.x+h10*m0x+h01*p1.x+h11*m1x;
      pya[k]=h00*p0.y+h10*m0y+h01*p1.y+h11*m1y;
    }
    PX[x]=pxa;PY[x]=pya;OX[x]=new Float64Array(N);OY[x]=new Float64Array(N);
    TM[x]=a.tm;VMX[x]=Math.min(fvTop(fvActPl(S,a))*1.06,FV_VCAP);
  }
  const ix=new Map(A.map((a,x)=>[a,x])),I=a=>a&&ix.has(a)?ix.get(a):-1,fr=t=>Math.max(0,Math.min(N-1,Math.round(t/DT)));
  const held=B.filter(b=>b.k==='h'&&b.a),dn=B.find(b=>b.down&&b.a),liveEnd=dn?dn.t0:(B.length?Math.max(...B.map(b=>b.t1)):S.dur);
  const POST=new Uint8Array(N),POSTF=new Float32Array(N);
  for(let k=0;k<N;k++){if(T[k]>liveEnd+200)POST[k]=1;const u=Math.max(0,Math.min(1,(T[k]-liveEnd)/220));POSTF[k]=u*u*(3-2*u);}
  const CAR=new Int16Array(N).fill(-1);held.forEach(h=>{if(h.down)return;for(let k=fr(h.t0);k<N&&T[k]<h.t1;k++)if(T[k]>=h.t0)CAR[k]=I(h.a);});
  /* who is on the ground, frame by frame: others step over him */
  const DOWN=A.map(()=>new Uint8Array(N)),DOWN_ANY=new Uint8Array(N);
  (S.mv||[]).forEach(m=>{if(m.kind!=='down')return;const x=I(m.a);if(x<0)return;for(let k=Math.max(0,Math.ceil((m.t0-60)/DT));k<=Math.min(N-1,Math.floor((m.t1+150)/DT));k++){DOWN[x][k]=1;DOWN_ANY[k]=1;}});
  if(dn){const x=I(dn.a);if(x>=0)for(let k=Math.max(0,Math.ceil(dn.t0/DT));k<N;k++){DOWN[x][k]=1;DOWN_ANY[k]=1;}}
  /* pairs allowed to touch: a handoff or a pitch, a pass and its catcher, a tackler and his runner */
  const EX_ARR=new Array(n*n).fill(null);
  const exAdd=(a,b,t0,t1,v=1)=>{const x=I(a),y=I(b);if(x<0||y<0||x===y)return;const k0=Math.max(0,Math.floor(t0/DT)-1),k1=Math.min(N-1,Math.ceil(t1/DT)+1);
    let m=EX_ARR[x*n+y];if(!m){m=new Uint8Array(N);EX_ARR[x*n+y]=m;EX_ARR[y*n+x]=m;}
    for(let k=k0;k<=k1;k++)if(T[k]>=t0&&T[k]<=t1&&(!m[k]||v<m[k]))m[k]=v;};   /* (1: hand to hand or ball to hands, no limit; 2: a tackle, bodies wrapped together but never inside each other; 3: two men going up for a ball, shoulder to shoulder, three quarters of a yard apart) */
  for(let j=1;j<B.length;j++){const p=B[j-1],q=B[j];if(p.k==='h'&&q.k==='h'&&p.a&&q.a&&p.a!==q.a)exAdd(p.a,q.a,p.a.tm===q.a.tm?0:p.t1-600,q.t0+450);}   /* (a handoff hand to hand: a ball that was loose or in the air in between is no handoff) */
  const rcv=b=>b.to||(held.find(h=>Math.abs(h.t0-b.t1)<5)||{}).a;
  B.forEach(b=>{if(b.k==='a'&&b.from){const to=rcv(b);if(to)exAdd(b.from,to,b.t0-200,b.t1+300);}});
  const hits=(S.fx||[]).filter(f=>f.a);hits.forEach(f=>{const k=fr(f.t-1),c=CAR[k]>=0?A[CAR[k]]:(dn&&dn.t0<=f.t+800&&dn.a);if(!c)return;
    let tDn=Infinity;
    for(const m of (S.mv||[]))if(m.kind==='down'&&m.a===c&&m.t0>=f.t-1e-6&&m.t0<=f.t+800&&m.t0<tDn)tDn=m.t0;
    for(const b of held)if(b.down&&b.a===c&&b.t0>=f.t-1e-6&&b.t0<=f.t+800&&b.t0<tDn)tDn=b.t0;
    exAdd(f.a,c,f.t-150,tDn<Infinity?tDn+300:f.t+600,2);});
  (S.mv||[]).forEach(m=>{if(m.kind!=='lift'||!m.a)return;B.forEach(b=>{if(b.k!=='a'||b.sp==='snap'||b.sp==='g')return;const r=rcv(b);
      if(!r||r===m.a||r.tm===m.a.tm||m.t1<b.t1-300||m.t0>b.t1+150)return;let e1=Math.max(m.t1,b.t1+150)+150;
      (S.mv||[]).forEach(q=>{if(q.kind==='down'&&(q.a===m.a||q.a===r)&&q.t0>=b.t1-300&&q.t0-60<=e1+250)e1=Math.max(e1,q.t0);});exAdd(r,m.a,Math.min(m.t0,b.t1-250),e1,3);});});   /* (a jump ball: two men going up together for it) */
  /* how freely each man may be moved, frame by frame: 0 never (the runner, the catch, the throw, the snap and the kick), a little (a tackler at
     his hit, a passer in his pocket), or fully; smoothly ramped away from zero-pinned frames so there are never abrupt velocity cliffs */
  const CRED=[];  const W=A.map(()=>new Float32Array(N).fill(1));const setW=(a,t0,t1,v)=>{const x=I(a);if(x<0)return;for(let k=Math.max(0,fr(t0));k<=Math.min(N-1,fr(t1));k++)W[x][k]=Math.min(W[x][k],v);};
  for(let k=0;k<N;k++)if(CAR[k]>=0)W[CAR[k]][k]=0;if(dn)setW(dn.a,dn.t0-300,1e9,0);
  B.forEach(b=>{if(b.k!=='a')return;if(b.from){setW(b.from,b.t0-110,b.t0+(b.sp?110:45),0);if(b.sp==='thr')setW(b.from,0,b.t0-150,.35);}const to=rcv(b);if(to)setW(to,b.t1-140,b.t1+140,0);});
  /* (a man who hits the runner alongside a teammate keeps a little give at the hit, so the two can be eased side by side) */
  const carOf=f=>{const k=fr(f.t-1);return CAR[k]>=0?A[CAR[k]]:(dn&&dn.t0<=f.t+800&&dn.a);},gang=new Set();
  hits.forEach(f=>{const c=carOf(f);if(c&&hits.some(o=>o!==f&&o.a!==f.a&&o.a.tm===f.a.tm&&Math.abs(o.t-f.t)<=700&&carOf(o)===c))gang.add(f);});
  hits.forEach(f=>{setW(f.a,f.t-400,dn&&f.t>=dn.t0-300?1e9:f.t+300,.18);setW(f.a,f.t-60,f.t+80,gang.has(f)?.04:0);});
  const p=ko?null:g.plays[i],dI=dn?B.indexOf(dn):-1,dLoose=dI>0&&B[dI-1].k==='a'&&B[dI-1].sp==='g';if(p&&dn&&!dLoose){const ids=new Set((p.d||[]).filter(e=>e[1]==='tk'||e[1]==='sk').map(e=>e[0]));if(p.m&&p.m.ti!=null)ids.add(p.m.ti);A.forEach(a=>{const q=fvActPl(S,a);if(q&&ids.has(q.id)&&a.tm!==dn.a.tm){setW(a,dn.t0-300,1e9,.18);setW(a,dn.t0-80,dn.t0+120,.1);exAdd(a,dn.a,dn.t0-250,dn.t0+400,2);CRED.push(a);}});}
  for(let x=0;x<n;x++){const wx=W[x];let lastZ=-99;for(let k=0;k<N;k++){if(wx[k]===0)lastZ=k;else if(k-lastZ<=8){const u=(k-lastZ)/9,e=u*u*(3-2*u);if(e<wx[k])wx[k]=e;}}
    lastZ=N+99;for(let k=N-1;k>=0;k--){if(wx[k]===0)lastZ=k;else if(lastZ-k<=8){const u=(lastZ-k)/9,e=u*u*(3-2*u);if(e<wx[k])wx[k]=e;}}}
  const HIT_SOON=A.map(()=>new Uint8Array(N));
  CRED.forEach(a=>{const x=I(a);if(x<0)return;for(let k=Math.max(0,fr(dn.t0-700));k<=Math.min(N-1,fr(dn.t0+100));k++)HIT_SOON[x][k]=1;});   /* (the man the game credits with the tackle closes on the runner like any tackler) */
  hits.forEach(f=>{const x=I(f.a);if(x<0)return;const ft=f.t,k0=Math.max(0,Math.floor((ft-600)/DT)-1),k1=Math.min(N-1,Math.ceil((ft+60)/DT)+1);for(let k=k0;k<=k1;k++)if(ft>=T[k]-60&&ft-T[k]<=600)HIT_SOON[x][k]=1;});
  /* base step lengths, base accelerations, speed, and sprint headroom computed in one pass per actor */
  const BSTEP=new Array(n),BACC=new Array(n),SPD=new Array(n),HR=new Array(n),WHR=new Array(n),WHR_UP=new Array(n),rTmp=new Float32Array(N);
  for(let x=0;x<n;x++){
    const pxa=PX[x],pya=PY[x],bs=new Float64Array(N),ba=new Float64Array(N),sp=new Float32Array(N),hr=new Float32Array(N),vm=VMX[x],invVm=vm*.22;
    rTmp[0]=1;
    for(let k=1;k<N;k++){const dx=pxa[k]-pxa[k-1],dy=pya[k]-pya[k-1],d=Math.sqrt(dx*dx+dy*dy),v=d/DR[k];bs[k]=d;sp[k]=v;rTmp[k]=Math.max(.06,Math.min(1,(vm-v)/invVm));}
    for(let k=1;k<N-1;k++){const ax=pxa[k-1]+pxa[k+1]-2*pxa[k],ay=pya[k-1]+pya[k+1]-2*pya[k];ba[k]=Math.sqrt(ax*ax+ay*ay);}
    sp[0]=sp[1];rTmp[0]=rTmp[1];
    for(let k=0;k<N;k++){let m=1;const j0=k>3?k-3:0,j1=k+3<N?k+3:N-1;for(let j=j0;j<=j1;j++)if(rTmp[j]<m)m=rTmp[j];hr[k]=m;}
    const wx=W[x],dx=DOWN[x],whr=new Float64Array(N),whru=new Float64Array(N);
    for(let k=0;k<N;k++){const v=wx[k]*hr[k];whr[k]=v;whru[k]=dx[k]?0:v;}
    BSTEP[x]=bs;BACC[x]=ba;SPD[x]=sp;HR[x]=hr;WHR[x]=whr;WHR_UP[x]=whru;
  }
  const FAST_CAR=new Int16Array(N).fill(-1);
  for(let k=0;k<N;k++){const c=CAR[k];if(c>=0&&SPD[c][k]>4)FAST_CAR[k]=c;}
  /* minimum allowed separation: nobody runs stuck to a fast runner's side without bringing him down; smoothly eases down after the whistle */
  const Dm=(x,y,k)=>{const liveD=TM[x]===TM[y]?1.15:((FAST_CAR[k]===x&&!HIT_SOON[y][k])||(FAST_CAR[k]===y&&!HIT_SOON[x][k]))?1.5:1.05;const pf=POSTF[k];return pf?liveD+(0.85-liveD)*pf:liveD;};
  /* a man on the ground is stepped over by men going past at speed, but nobody stops on top of him */
  const gnd=(x,y,k)=>{if(!DOWN_ANY[k])return 0;const gx=DOWN[x][k],gy=DOWN[y][k];if(gx&&gy)return 2;if(gx)return SPD[y][k]>2.5?2:1;if(gy)return SPD[x][k]>2.5?2:1;return 0;};
  const px=(x,k)=>PX[x][k]+OX[x][k],py=(x,k)=>PY[x][k]+OY[x][k];
  /* how bad the overlaps are (a body inside another counts far more than two men a little too close): a pass that doesn't make it better is dropped */
  const score=()=>{let s=0;for(let k=1;k<N;k++){const post=POST[k],pf=POSTF[k],da=DOWN_ANY[k],fc=FAST_CAR[k];
    for(let x=0;x<n;x++){const ax=PX[x][k]+OX[x][k],ay=PY[x][k]+OY[x][k],tmx=TM[x],gx=da?DOWN[x][k]:0,hsx=HIT_SOON[x][k],exRow=x*n;
      for(let y=x+1;y<n;y++){const dx=ax-(PX[y][k]+OX[y][k]);if(dx>1.5||dx<-1.5)continue;
        const dy=ay-(PY[y][k]+OY[y][k]);if(dy>1.5||dy<-1.5)continue;
        let gd=0;if(da){const gy=DOWN[y][k];if(gx&&gy)gd=2;else if(gx){if(SPD[y][k]>2.5)continue;gd=1;}else if(gy){if(SPD[x][k]>2.5)continue;gd=1;}}
        const liveD=tmx===TM[y]?1.15:((fc===x&&!HIT_SOON[y][k])||(fc===y&&!hsx))?1.5:1.05;
        const D=gd===2?FV_DOWN2:gd?.72:(pf?liveD+(0.85-liveD)*pf:liveD);
        const d2=dx*dx+dy*dy;if(d2>=D*D)continue;const ex=EX_ARR[exRow+y],xv=ex?ex[k]:0;if(xv===1)continue;
        const d=Math.sqrt(d2);if(xv===2){if(d<FV_TOUCH)s+=(FV_TOUCH-d)*12;continue;}if(xv===3){if(d<FV_JUMP)s+=(FV_JUMP-d)*12;continue;}const h=gd===2?.45:gd?.5:.8;s+=(D-d)*.3+(d<h?(h-d)*(post?3:12):0);}}}return s;};
  const s0=score();
  let moved=0;
  const hasOff=new Uint8Array(n),need=new Float64Array(N),smBuf=new Float64Array(N);
  /* 1. men who cross: slide around each other, on the side each was already on, eased in and out over about a second */
  for(let round=0;round<4;round++){let any=0;
    for(let x=0;x<n;x++){const pxa=PX[x],pya=PY[x],oxa=OX[x],oya=OY[x],da=DOWN[x],whra=WHR[x],exRow=x*n;
      for(let y=x+1;y<n;y++){const pxb=PX[y],pyb=PY[y],oxb=OX[y],oyb=OY[y],db=DOWN[y],whrb=WHR[y],ex=EX_ARR[exRow+y];let k=1;
        while(k<N){
          const dx=(pxa[k]+oxa[k])-(pxb[k]+oxb[k]);if(dx>1.5||dx<-1.5||da[k]||db[k]){k++;continue;}
          const dy=(pya[k]+oya[k])-(pyb[k]+oyb[k]);if(dy>1.5||dy<-1.5){k++;continue;}
          const D=Dm(x,y,k);if(dx*dx+dy*dy>=D*D||(ex&&ex[k])){k++;continue;}
          let k2=k;while(k2+1<N){const j=k2+1;if(da[j]||db[j]||(ex&&ex[j]))break;const ex2=(pxa[j]+oxa[j])-(pxb[j]+oxb[j]);if(ex2>1.5||ex2<-1.5)break;const ey2=(pya[j]+oya[j])-(pyb[j]+oyb[j]);if(ey2>1.5||ey2<-1.5)break;const D2=Dm(x,y,j);if(ex2*ex2+ey2*ey2>=D2*D2)break;k2++;}
          const kA=Math.max(1,k-6),kB=Math.min(N-1,k2+6),rAx=(pxa[kA]+oxa[kA])-(pxb[kA]+oxb[kA]),rAy=(pya[kA]+oya[kA])-(pyb[kA]+oyb[kA]),rBx=(pxa[kB]+oxa[kB])-(pxb[kB]+oxb[kB]),rBy=(pya[kB]+oya[kB])-(pyb[kB]+oyb[kB]),dux=rBx-rAx,duy=rBy-rAy,dl=Math.sqrt(dux*dux+duy*duy);
          if(dl<=.8){k=k2+1;continue;}   /* not a crossing (two men leaning on each other): left to the push below */
          const ux=dux/dl,uy=duy/dl,nnx=-uy,nny=ux;let sg=0;for(let j=k;j<=k2;j++)sg+=((pxa[j]+oxa[j])-(pxb[j]+oxb[j]))*nnx+((pya[j]+oya[j])-(pyb[j]+oyb[j]))*nny;
          const sig=Math.abs(sg)<.05?((x+y)%2?1:-1):Math.sign(sg);
          for(let j=k;j<=k2;j++){const qx=(pxa[j]+oxa[j])-(pxb[j]+oxb[j]),qy=(pya[j]+oya[j])-(pyb[j]+oyb[j]),Dj=Dm(x,y,j),l=(qx*nnx+qy*nny)*sig,sx2=Math.max(0,qx*qx+qy*qy-l*l),want=Math.sqrt(Math.max(0,Dj*Dj-sx2))+.02;need[j]=want>l?want-l:0;}
          const R=15,jLo=Math.max(1,k-R),jHi=Math.min(N-1,k2+R);smBuf.fill(0,jLo,jHi+1);
          for(let j=k;j<=k2;j++){const nj=need[j];if(nj>0)for(let d=-R;d<=R;d++){const jj=j+d;if(jj<1||jj>=N)continue;const f=1-Math.abs(d)/(R+1),e=f*f*(3-2*f),v=nj*e;if(v>smBuf[jj])smBuf[jj]=v;}}
          for(let j=jLo;j<=jHi;j++){const sj=smBuf[j];if(!sj)continue;const wa=whra[j],wb=whrb[j],ws=wa+wb;if(!ws)continue;const s=sj*sig;oxa[j]+=nnx*s*wa/ws;oya[j]+=nny*s*wa/ws;oxb[j]-=nnx*s*wb/ws;oyb[j]-=nny*s*wb/ws;}
          hasOff[x]=1;hasOff[y]=1;any++;k=k2+1;}}}
    moved+=any;if(!any)break;}
  /* 2. everyone else too close (two men leaning on each other, a crowd at the ball): pushed apart frame by frame, along the line between them,
        then the push is spread over the frames around so nobody is shoved.
        Uses a Verlet per-frame neighbor list (in exact x,y order) and skips frames with no nearby pairs or changes since the previous pass. */
  const SD=new Float32Array(n*n*2);   /* the side each pair was last seen on */
  const QX=new Float64Array(n),QY=new Float64Array(n),SX=new Float64Array(N),SY=new Float64Array(N);
  const SKIN=1.8,REBUILD_LIM=.55;
  const refOX=A.map(()=>new Float64Array(N)),refOY=A.map(()=>new Float64Array(N)),plStart=new Int32Array(N+1),dirtyF=new Uint8Array(N).fill(1);
  let plPairs=new Uint16Array(Math.max(2048,N*16)),listValid=false,needDriftCheck=false;
  const buildList=()=>{
    let ptr=0,cap=plPairs.length;
    for(let k=1;k<N;k++){
      plStart[k]=ptr;
      const R=(POST[k]?.85:1.5)+SKIN;
      for(let x=0;x<n;x++){QX[x]=PX[x][k]+OX[x][k];QY[x]=PY[x][k]+OY[x][k];}
      for(let x=0;x<n;x++){const qxx=QX[x],qyx=QY[x],xHi=x<<8;
        for(let y=x+1;y<n;y++){const dx=qxx-QX[y];if(dx>R||dx<-R)continue;const dy=qyx-QY[y];if(dy>R||dy<-R)continue;
          if(ptr>=cap){const next=new Uint16Array(cap*2);next.set(plPairs);plPairs=next;cap=next.length;}
          plPairs[ptr++]=xHi|y;}}
    }
    plStart[N]=ptr;
    for(let x=0;x<n;x++){refOX[x].set(OX[x]);refOY[x].set(OY[x]);}
    dirtyF.fill(1);listValid=true;needDriftCheck=false;
  };
  const checkDrift=()=>{
    let d1=0,d2=0;
    for(let x=0;x<n;x++){if(!hasOff[x])continue;const ox=OX[x],oy=OY[x],rx=refOX[x],ry=refOY[x];let mx=0;
      for(let k=1;k<N;k++){const a=Math.abs(ox[k]-rx[k]),b=Math.abs(oy[k]-ry[k]);if(a>mx)mx=a;if(b>mx)mx=b;}
      if(mx>d1){d2=d1;d1=mx;}else if(mx>d2)d2=mx;}
    needDriftCheck=false;
    if(d1+d2>=REBUILD_LIM)buildList();
  };
  const push=()=>{
    if(!listValid)buildList();
    else if(needDriftCheck)checkDrift();
    let c=0;
    for(let k=1;k<N;k++){
      if(!dirtyF[k])continue;
      const p0=plStart[k],p1=plStart[k+1];if(p0===p1){dirtyF[k]=0;continue;}
      const post=POST[k],pf=POSTF[k],D0=post?.85:1.5,da=DOWN_ANY[k],fc=FAST_CAR[k];
      for(let x=0;x<n;x++){QX[x]=PX[x][k]+OX[x][k];QY[x]=PY[x][k]+OY[x][k];}
      let near=0;
      for(let p=p0;p<p1;p++){
        const pr=plPairs[p],x=pr>>8,y=pr&255;
        const dx=QX[x]-QX[y];if(dx>D0||dx<-D0)continue;
        const dy=QY[x]-QY[y];if(dy>D0||dy<-D0)continue;
        near=1;
        let gd=0;
        if(da){const gx=DOWN[x][k],gy=DOWN[y][k];if(gx&&gy)gd=2;else if(gx){if(SPD[y][k]>2.5)continue;gd=1;}else if(gy){if(SPD[x][k]>2.5)continue;gd=1;}}
        const liveD=TM[x]===TM[y]?1.15:((fc===x&&!HIT_SOON[y][k])||(fc===y&&!HIT_SOON[x][k]))?1.5:1.05;
        const ex=EX_ARR[x*n+y],xv=ex?ex[k]:0;if(xv===1)continue;
        const D=xv===2?FV_TOUCH:xv===3?FV_JUMP:gd===2?FV_DOWN2:gd?.72:(pf?liveD+(0.85-liveD)*pf:liveD);
        const d2=dx*dx+dy*dy,d=Math.sqrt(d2),key=(x*n+y)*2;
        if(d>=D){if(d>.05){SD[key]=dx/d;SD[key+1]=dy/d;}continue;}
        const wa=(gd===2?WHR:WHR_UP)[x][k],wb=(gd===2?WHR:WHR_UP)[y][k],ws=wa+wb;if(!ws)continue;
        let ux,uy;if(d>.05){ux=dx/d;uy=dy/d;}else if(SD[key]||SD[key+1]){ux=SD[key];uy=SD[key+1];}else{ux=0;uy=(x+y)%2?1:-1;}
        const cr=Math.min(post?.18:.32,D-d+.01),fa=cr*wa/ws,fb=cr*wb/ws;
        OX[x][k]+=ux*fa;OY[x][k]+=uy*fa;OX[y][k]-=ux*fb;OY[y][k]-=uy*fb;
        QX[x]=PX[x][k]+OX[x][k];QY[x]=PY[x][k]+OY[x][k];QX[y]=PX[y][k]+OX[y][k];QY[y]=PY[y][k]+OY[y][k];
        hasOff[x]=1;hasOff[y]=1;c++;}
      if(!near)dirtyF[k]=0;}
    if(c){
      let d1=0,d2=0;
      for(let x=0;x<n;x++){if(!hasOff[x])continue;const ox=OX[x],oy=OY[x],w=W[x],rx=refOX[x],ry=refOY[x];SX.set(ox);SY.set(oy);let mx=0;
        for(let k=1;k<N-1;k++){let nx,ny;if(!w[k]){nx=0;ny=0;}else{nx=(SX[k-1]+2*SX[k]+SX[k+1])/4;ny=(SY[k-1]+2*SY[k]+SY[k+1])/4;}
          if(nx!==ox[k]||ny!==oy[k]){ox[k]=nx;oy[k]=ny;dirtyF[k]=1;}
          const a=Math.abs(nx-rx[k]),b=Math.abs(ny-ry[k]);if(a>mx)mx=a;if(b>mx)mx=b;}
        const aE=Math.abs(ox[N-1]-rx[N-1]),bE=Math.abs(oy[N-1]-ry[N-1]);if(aE>mx)mx=aE;if(bE>mx)mx=bE;
        if(mx>d1){d2=d1;d1=mx;}else if(mx>d2)d2=mx;}
      if(d1+d2>=REBUILD_LIM)listValid=false;
    }
    return c;};
  /* 3. no offset grows faster than a man can sidestep, no step is faster than he can run, and no bend introduces an unnatural jolt (bounded acceleration); fixed moments stay fixed */
  const fitOne=(x,accPasses=10)=>{const ox=OX[x],oy=OY[x],w=W[x],pxa=PX[x],pya=PY[x],bs=BSTEP[x],ba=BACC[x];let nz=false;for(let k=0;k<N;k++)if(ox[k]||oy[k]){nz=true;break;}if(!nz)return;
      const vmx=VMX[x];
      for(let k=0;k<N;k++){const wk=w[k];if(!wk){ox[k]=0;oy[k]=0;}else{const mo=(POST[k]?1.4:2.4)*Math.min(1,wk*2.4+.15),ol2=ox[k]*ox[k]+oy[k]*oy[k];if(ol2>mo*mo){const f=mo/Math.sqrt(ol2);ox[k]*=f;oy[k]*=f;}}}
      ox[0]=0;oy[0]=0;
      const fit=(j,i)=>{if(!w[j])return;let dx=ox[j]-ox[i],dy=oy[j]-oy[i];if(dx===0&&dy===0)return;
        const ki=i>j?i:j,dt=DR[ki],lim=(POST[ki]?2.0:3.8)*dt,vm=vmx*dt;
        const dl2=dx*dx+dy*dy;if(dl2>lim*lim){const f=lim/Math.sqrt(dl2);dx*=f;dy*=f;}
        const bx=pxa[j]-pxa[i],by=pya[j]-pya[i],cap=Math.max(bs[ki],Math.min(vm,FV_VCAP*dt)),cap2=cap*cap;
        const cx=bx+dx,cy=by+dy;
        if(cx*cx+cy*cy>cap2){let lo=0,hi=1;for(let it=0;it<14;it++){const m=(lo+hi)/2,tx=bx+dx*m,ty=by+dy*m;(tx*tx+ty*ty>cap2)?hi=m:lo=m;}dx*=lo;dy*=lo;}
        ox[j]=ox[i]+dx;oy[j]=oy[i]+dy;};
      const sweepSpd=()=>{for(let j=N-2;j>=1;j--)fit(j,j+1);for(let j=1;j<N;j++)fit(j,j-1);};
      sweepSpd();sweepSpd();
      /* C1 acceleration relaxation on the combined path Q = P + O so no offset ramp creates a sharp corner or anchor-boundary kink */
      let accChg=0;
      for(let it=0;it<accPasses;it++){let m0=0;
        for(let k=1;k<N-1;k++){
          const dt=.5*(DR[k]+DR[k+1]),aLim=Math.max(ba[k]*1.05,(POST[k]?16:30)*dt*dt);
          const bx=(pxa[k-1]+ox[k-1])+(pxa[k+1]+ox[k+1])-2*(pxa[k]+ox[k]);
          const by=(pya[k-1]+oy[k-1])+(pya[k+1]+oy[k+1])-2*(pya[k]+oy[k]);
          const an2=bx*bx+by*by;
          if(an2>aLim*aLim){
            const an=Math.sqrt(an2),f=(an-aLim)*.45/an;
            if(w[k]>0){ox[k]+=bx*f;oy[k]+=by*f;m0=1;}
            else{const h=f*.4;for(let d=1;d<=5;d++){const hw=h*(6-d)/5;if(k-d>0&&w[k-d]>0){ox[k-d]-=bx*hw;oy[k-d]-=by*hw;m0=1;}if(k+d<N&&w[k+d]>0){ox[k+d]-=bx*hw;oy[k+d]-=by*hw;m0=1;}}}
          }
        }
        if(!m0)break;accChg=1;}
      if(accChg){for(let k=0;k<N;k++)if(!w[k]){ox[k]=0;oy[k]=0;}sweepSpd();}};
  const fitAll=(accPasses=12)=>{for(let x=0;x<n;x++)fitOne(x,accPasses);dirtyF.fill(1);needDriftCheck=true;};
  for(let it=0;it<14;it++){const c=push();moved+=c;if(!c)break;}
  if(!moved)return S;
  for(let cyc=0;cyc<4;cyc++){fitAll(8);let c2=0;for(let it=0;it<6;it++){const c=push();if(!c)break;c2+=c;}moved+=c2;if(!c2)break;}fitAll(14);
  /* 4. never trade: a pair this pass pushed into each other (closer than they were, and inside a body) gets back the path of one of the two
        (the one moved more first), there and a little around it, but only when that leaves him better off with everyone around him */
  const loc=(m,k0,k1,skip=-1)=>{let s=0;const pxm=PX[m],pym=PY[m],oxm=OX[m],oym=OY[m],tmm=TM[m],dmArr=DOWN[m],hsm=HIT_SOON[m],exRow=m*n;
    for(let k=k0;k<=k1;k++){const mx=pxm[k]+oxm[k],my=pym[k]+oym[k],post=POST[k],pf=POSTF[k],da=DOWN_ANY[k],fc=FAST_CAR[k],gm=da?dmArr[k]:0,hm=hsm[k];
      for(let y=0;y<n;y++){if(y===m||y===skip)continue;
        const dx=mx-(PX[y][k]+OX[y][k]);if(dx>1.6||dx<-1.6)continue;
        const dy=my-(PY[y][k]+OY[y][k]);if(dy>1.6||dy<-1.6)continue;
        let gd=0;if(da){const gy=DOWN[y][k];if(gm&&gy)gd=2;else if(gm){if(SPD[y][k]>2.5)continue;gd=1;}else if(gy){if(SPD[m][k]>2.5)continue;gd=1;}}
        const liveD=tmm===TM[y]?1.15:((fc===m&&!HIT_SOON[y][k])||(fc===y&&!hm))?1.5:1.05;
        const D=gd===2?FV_DOWN2:gd?.72:(pf?liveD+(0.85-liveD)*pf:liveD);
        const d2=dx*dx+dy*dy;if(d2>=D*D)continue;const ex=EX_ARR[exRow+y],xv=ex?ex[k]:0;if(xv===1)continue;
        const d=Math.sqrt(d2);if(xv===2){if(d<FV_TOUCH)s+=(FV_TOUCH-d)*12;continue;}if(xv===3){if(d<FV_JUMP)s+=(FV_JUMP-d)*12;continue;}const h=gd===2?.45:gd?.5:.8;s+=(D-d)*.3+(d<h?(h-d)*(post?3:12):0);}}return s;};
  for(let rep=0;rep<3;rep++){let fixed=0;for(let x=0;x<n;x++){const pxa=PX[x],pya=PY[x],oxa=OX[x],oya=OY[x],exRow=x*n;
      for(let y=x+1;y<n;y++){const pxb=PX[y],pyb=PY[y],oxb=OX[y],oyb=OY[y],ex=EX_ARR[exRow+y];let ka=-1,kb=-1;
        for(let k=1;k<N;k++){if(POST[k])break;const dx=(pxa[k]+oxa[k])-(pxb[k]+oxb[k]);if(dx>=.78||dx<=-.78)continue;const dy=(pya[k]+oya[k])-(pyb[k]+oyb[k]);if(dy>=.78||dy<=-.78)continue;
          const d2=dx*dx+dy*dy;if(d2>=.6084)continue;if(gnd(x,y,k)===2||(ex&&ex[k]))continue;const d=Math.sqrt(d2);
          const bx=pxa[k]-pxb[k],by=pya[k]-pyb[k],d0=Math.sqrt(bx*bx+by*by);if(d0<=d+.03)continue;if(ka<0)ka=k;kb=k;}
        if(ka<0)continue;let mx=0,my=0;for(let k=ka;k<=kb;k++){mx+=Math.sqrt(oxa[k]*oxa[k]+oya[k]*oya[k]);my+=Math.sqrt(oxb[k]*oxb[k]+oyb[k]*oyb[k]);}
        const k0=Math.max(1,ka-20),k1=Math.min(N-1,kb+20);
        for(const m of (mx>=my?[x,y]:[y,x])){const sx=OX[m].slice(k0,k1+1),sy=OY[m].slice(k0,k1+1),b4=loc(m,k0,k1);
          for(let k=k0;k<=k1;k++){const dd=k<ka-5?(ka-5-k):k>kb+5?(k-kb-5):0,f=Math.min(1,dd/15),e=f*f*(3-2*f);OX[m][k]*=e;OY[m][k]*=e;}
          if(loc(m,k0,k1)<b4-1e-6){fixed++;break;}OX[m].set(sx,k0);OY[m].set(sy,k0);}}}
    if(!fixed)break;fitAll(14);}
  /* 5. whatever is still too close: for each such pair try giving back the path of one or both (in full or by half) and stepping one or both
        off the other, and keep whichever leaves the two of them best off with everyone around them over the whole play, if any does */
  for(let rep=0;rep<2;rep++){const bad=[];
    for(let x=0;x<n;x++){const pxa=PX[x],pya=PY[x],oxa=OX[x],oya=OY[x],exRow=x*n;
      for(let y=x+1;y<n;y++){const pxb=PX[y],pyb=PY[y],oxb=OX[y],oyb=OY[y],ex=EX_ARR[exRow+y];let ka=-1,kb=-1,km=-1,dm=9;
        for(let k=1;k<N;k++){if(POST[k])break;const dx=(pxa[k]+oxa[k])-(pxb[k]+oxb[k]);if(dx>.8||dx<-.8)continue;const dy=(pya[k]+oya[k])-(pyb[k]+oyb[k]);if(dy>.8||dy<-.8)continue;
          const d2=dx*dx+dy*dy;if(d2>=.64)continue;const gd=gnd(x,y,k);if(gd===2||(ex&&ex[k]))continue;const d=Math.sqrt(d2);if(d>=(gd?.55:.8))continue;
          if(ka<0)ka=k;kb=k;if(d<dm){dm=d;km=k;}}
        if(ka>=0)bad.push([x,y,ka,kb,km]);}}
    if(!bad.length)break;let any=0;
    for(const [x,y,ka,kb,km] of bad){
      const sv=[OX[x].slice(),OY[x].slice(),OX[y].slice(),OY[y].slice()],put=q=>{OX[x].set(q[0]);OY[x].set(q[1]);OX[y].set(q[2]);OY[y].set(q[3]);};
      /* cache each actor's penalty against everyone except his partner so single-actor candidates skip the untouched actor */
      const baseExX=loc(x,1,N-1,y),baseExY=loc(y,1,N-1,x);
      let best=baseExX+loc(y,1,N-1),bs=null;
      const k0=Math.max(1,ka-20),k1=Math.min(N-1,kb+20),rv=(m,keep)=>{for(let k=k0;k<=k1;k++){const dd=k<ka-5?(ka-5-k):k>kb+5?(k-kb-5):0,f=Math.min(1,dd/15),e=f*f*(3-2*f),z=keep+(1-keep)*e;OX[m][k]*=z;OY[m][k]*=z;}};
      const dirs=[];{let ux=px(x,km)-px(y,km),uy=py(x,km)-py(y,km);const ul=Math.sqrt(ux*ux+uy*uy);if(ul>.05)dirs.push([ux/ul,uy/ul]);else dirs.push([0,1]);
        const kA=Math.max(1,ka-6),kB=Math.min(N-1,kb+6),vx=(px(x,kB)-px(y,kB))-(px(x,kA)-px(y,kA)),vy=(py(x,kB)-py(y,kB))-(py(x,kA)-py(y,kA)),vl=Math.sqrt(vx*vx+vy*vy);
        if(vl>.5){dirs.push([-vy/vl,vx/vl]);dirs.push([vy/vl,-vx/vl]);}}
      const SM=dirs.map(([ux,uy])=>{const need2=new Float64Array(N),sm=new Float64Array(N);
        for(let k=ka;k<=kb;k++){const D=Dm(x,y,k),qx=px(x,k)-px(y,k),qy=py(x,k)-py(y,k),l=qx*ux+qy*uy,sx2=Math.max(0,qx*qx+qy*qy-l*l),want=Math.sqrt(Math.max(0,D*D-sx2))+.03;if(want>l)need2[k]=want-l;}
        for(let k=ka;k<=kb;k++)if(need2[k]>0)for(let d=-12;d<=12;d++){const j=k+d;if(j<1||j>=N)continue;const f=1-Math.abs(d)/13,e=f*f*(3-2*f);if(need2[k]*e>sm[j])sm[j]=need2[k]*e;}
        return sm;});
      const step=(di,m,sg,q)=>{const [ux,uy]=dirs[di],sm=SM[di];for(let k=1;k<N;k++)if(sm[k]){OX[m][k]+=ux*sg*sm[k]*q;OY[m][k]+=uy*sg*sm[k]*q;}};
      /* [whoModified (1=x, 2=y, 3=both), applyFn] */
      const C=[[1,()=>rv(x,0)],[2,()=>rv(y,0)],[3,()=>{rv(x,0);rv(y,0);}],[1,()=>rv(x,.5)],[2,()=>rv(y,.5)]];
      dirs.forEach((_,di)=>C.push([1,()=>step(di,x,1,1)],[2,()=>step(di,y,-1,1)],[3,()=>{step(di,x,1,.5);step(di,y,-1,.5);}],[1,()=>{rv(x,0);step(di,x,1,1);}],[2,()=>{rv(y,0);step(di,y,-1,1);}]));
      for(const [who,c] of C){put(sv);c();if(who&1)fitOne(x,10);if(who&2)fitOne(y,10);
        const s=who===1?loc(x,1,N-1)+baseExY:who===2?baseExX+loc(y,1,N-1):loc(x,1,N-1)+loc(y,1,N-1,x);
        if(s<best-1e-6){best=s;bs=[OX[x].slice(),OY[x].slice(),OX[y].slice(),OY[y].slice()];}}
      put(bs||sv);if(bs){any++;moved++;}}
    if(!any)break;}
  /* final smoothness polish on every moved actor, kept only when it does not push him back into a severe body overlap */
  for(let x=0;x<n;x++){const ox=OX[x],oy=OY[x];let nz=false;for(let k=0;k<N;k++)if(ox[k]||oy[k]){nz=true;break;}if(!nz)continue;
    const b4=loc(x,1,N-1),sx=ox.slice(),sy=oy.slice();fitOne(x,18);if(loc(x,1,N-1)>b4+.25){ox.set(sx);oy.set(sy);fitOne(x,4);}}
  if(score()>=s0-1e-9){S.deOv=0;return S;}
  /* rebuild each moved man's path from the frames */
  A.forEach((a,x)=>{let nz=false;for(let k=0;k<N;k++)if(Math.abs(OX[x][k])+Math.abs(OY[x][k])>.005){nz=true;break;}if(!nz)return;
    const k0=a.k[0],add=[];for(let k=0;k<N;k++){if(T[k]<k0.t-1)continue;add.push({t:T[k],x:PX[x][k]+OX[x][k],y:PY[x][k]+OY[x][k],s:0});}
    if(add.length<2)return;if(add[0].t>k0.t+.5)add.unshift({...k0});a.k=add.filter((q,j,K)=>!j||q.t>K[j-1].t+.5);});
  S.deOv=moved;return S;}
/* a scripted hit where the defender is still slightly off the carrier (1.4–4 yd): pull the last stretch of his approach into contact at his own speed */
function fvHitTouch(S){if(!S||!S.ball||!S.act||!S.fx||S.bad)return;const B=S.ball,held=B.filter(b=>b.k==='h'&&b.a&&!b.down),dn=B.find(b=>b.down&&b.a),R=t=>S.fwd?S.fwd(t):t*FV_RTK;
  const carAt=t=>{const h=held.find(b=>t>=b.t0&&t<b.t1);return h?h.a:(dn?dn.a:null);};
  S.fx.forEach(f=>{const a=f.a;if(!a)return;const C=carAt(f.t-1);if(!C||C===a||C.tm===a.tm)return;const td=f.t,cp=fvAt(C.k,td),ap=fvAt(a.k,td),d=Math.hypot(ap[0]-cp[0],ap[1]-cp[1]);if(d<=1.4||d>4)return;
    if((S.mv||[]).some(m=>m.kind==='down'&&m.a===a&&m.t0<td&&m.t1>td-200))return;
    const top=fvTop(fvActPl(S,a));
    for(let W=100;W<=900;W+=20){const tA=td-W;if(tA<=40)break;
      const F=t=>{const u=clamp((t-tA)/(td-tA),0,1),e=u*u*(3-2*u),q=fvAt(a.k,t),c=fvAt(C.k,t),dx=q[0]-c[0],dy=q[1]-c[1],dl=Math.hypot(dx,dy)||1,want=Math.min(dl,1.1),tx=c[0]+dx/dl*want,ty=c[1]+dy/dl*want;
        return [q[0]+(tx-q[0])*e,q[1]+(ty-q[1])*e];};
      let ok=true,pv=fvAt(a.k,tA-20);for(let t=tA;t<=td+1;t+=20){const q=F(t),v=Math.hypot(q[0]-pv[0],q[1]-pv[1])/((R(t)-R(t-20))/1000);if(v>top*1.05){ok=false;break;}pv=q;}
      if(!ok)continue;fvSplice(a,tA,td,F,300,true);S.hitTouch=(S.hitTouch||0)+1;return;}
    S.hitTouchMiss=(S.hitTouchMiss||0)+1;});}
/* a man who has the ball when he goes down stays where he went down: the ball is spotted there. Where an earlier pass left him
   sliding on after it (a man falling on a loose ball who keeps drifting), his last steps ease into that spot and he stays on it */
function fvDownStill(S){if(!S||!S.ball||!S.act||S.bad)return;
  const lastB=S.ball[S.ball.length-1];for(const b of [lastB]){if(!b||b.k!=='h'||!b.down||!b.a||!b.a.k||b.a.k.length<2)continue;const a=b.a,t0=b.t0,p=fvAt(a.k,t0),last=a.k[a.k.length-1].t,tE=Math.max(b.t1,last);
    let drift=0;for(let t=t0;t<=tE;t+=40){const q=fvAt(a.k,t);drift=Math.max(drift,Math.hypot(q[0]-p[0],q[1]-p[1]));}if(drift<.25)continue;
    const T=Math.min(300,Math.max(60,t0-40)),old=a.k.slice(),out=old.filter(k=>k.t<t0-T-1);
    for(let t=t0-T;t<t0;t+=20){const q=fvAt(old,t),u=(t-(t0-T))/T,e=u*u*(3-2*u);out.push({t,x:q[0]+(p[0]-q[0])*e,y:q[1]+(p[1]-q[1])*e,s:0});}
    out.push({t:t0,x:p[0],y:p[1],s:1});out.push({t:tE+1,x:p[0],y:p[1],s:1});a.k=out;S.downStill=(S.downStill||0)+1;}}
function fvBallSane(S){const B=S&&S.ball;if(!B||!B.length)return;for(let j=0;j<B.length;j++){const s=B[j];if(j&&s.t0<B[j-1].t1-.5&&s.k==='h'&&!s.down)s.t0=B[j-1].t1;if(!(s.t1>=s.t0+(s.down?0:15))){s.t1=s.t0+(s.down?Math.max(0,s.t1-s.t0):15);S.ballSane=(S.ballSane||0)+1;}
    if(j+1<B.length&&B[j+1].t0<s.t1-.5&&B[j+1].k==='h'&&!B[j+1].down){const d=s.t1-B[j+1].t0;B[j+1].t0=s.t1;if(B[j+1].t1<B[j+1].t0+15)B[j+1].t1=B[j+1].t0+Math.max(15,d);}}}
/* one full script of a play. With a cast (every actor's player, fixed before any movement is written) each body is that player from
   the moment it is made; without one (the casting run) it is the depth chart's, and the casting rules below settle who is who */
function fvRunOne(g,i,ko,rt,cast,full=true){
  let S=null;FV.cast=cast||null;const lc0=FV.lc;FV.lc={g,i};try{
    if(rt){let B0=null;FV.rtB=true;try{B0=fvBuild(g,i,ko);if(B0){fvThrows(B0,g,i,ko);fvReceivers(B0,g,i,ko);fvRush(B0,g,i,ko);fvManCover(B0,g,i,ko);try{fvHelp(B0,g,i,ko);}catch(e){console.warn(e);}fvCover(B0,g,i,ko);fvFlow(B0,g,i,ko);fvLine(B0,g,i,ko);fvRunBlocks(B0,g,i,ko);fvSpecial(B0,g,i,ko);fvPursue(B0,g,i,ko);fvMoves(B0,g,i,ko);}}catch(e){console.warn(e);B0=null;}FV.rtB=false;S=B0||fvRunOne(g,i,ko,false,cast);try{S=fvWarp(S,g,i,ko);if(B0)fvSmooth(S);if(B0)try{fvContinue(S,g,i,ko);}catch(e){console.warn(e);}fvGuard(S,g,i);if(B0)try{fvLeash(S);fvAlignHits(S);}catch(e){console.warn(e);}if(B0)try{fvPace(S);}catch(e){console.warn(e);}if(B0)try{fvLife(S,g,i,ko);fvEscape(S,g,i,ko);}catch(e){console.warn(e);}if(B0)try{fvRunOn(S,g,i);}catch(e){console.warn(e);}if(B0)try{fvPursuitFix(S,g,i);}catch(e){console.warn(e);}if(B0)try{fvReach(S,g,i);}catch(e){console.warn(e);}if(B0)try{fvTackle(S,g,i);}catch(e){console.warn(e);}if(B0)try{fvBallAware(S,g,i);}catch(e){console.warn(e);}if(B0){S.tl=1;if(full)fvTail(S,g,i,ko);}}catch(e){console.warn(e);}}
    else{try{S=fvBuild(g,i,ko);}catch(e){S=null;softErr('fvBuild (play '+i+')',e);}if(!S)S={dur:600,act:[],ball:[],fx:[],P0:50,dir:1,by:26.67,ot:0,z0:1,lead:0,bad:1};}
    if(!ko)try{fvKickFoulPose(S,g,i);}catch(e){softErr('fvKickFoulPose',e);}   /* (a kickoff or a try is staged from the play that follows it: that play's principals are not on this field) */
    if(!cast)try{fvDedupe(S,g,i,ko);if(!ko){fvCvIdentity(S,g,i);fvTkIdentity(S,g,i);fvDedupe(S,g,i);}}catch(e){softErr('fvDedupe',e);}
  }finally{FV.cast=null;FV.lc=lc0;}
  return S;
}
/* the last touches of a real-time play (hand-offs, nobody running from the ball, hits that touch, spacing and speed, the flag). They move
   no one onto another body, so they are only run on the version of the play that is finally shown (casting can build it up to four times) */
function fvTail(S,g,i,ko){if(!S||!S.tl)return S;S.tl=0;try{fvExchange(S);}catch(e){console.warn(e);}try{fvNoFlee(S);}catch(e){console.warn(e);}try{fvHitClose(S);}catch(e){console.warn(e);}if(ko!==2)try{fvFlag(S,g,i,ko);}catch(e){console.warn(e);}return S;}
/* ---- real time ----
   A play's script is authored on a compressed clock (about 2.2x real). The live view plays it on one fixed real clock, the
   same for every player for the whole play, so nobody is ever slowed down because of what someone else is doing.
   The ball is the exception the script gets wrong: thrown balls were authored barely faster than the players. So each
   pass gets its real flight time (from its length, its loft and the passer's arm), keeping the moment it arrives (where
   the receiver is) and moving the release later: the quarterback holds it a beat longer and the ball gets there fast. */
const FV_RTK=2.2;   /* real ms per script ms */
/* ---- the on-field process (every speed) ----
   The game decides a play's result in its play engine (from the players' ratings and matchups); the field shows how it
   happened. These passes make the whole field play the snap: the pocket is a set of one-on-one fights, coverage reacts
   to the throw, blockers find people to block, pursuit chases the ball, and every player moves under human limits. */
/* write a new stretch of an actor's path, then ease from where it ends back into whatever he was going to do anyway
   (hold=true keeps the difference, for a player whose whole later path should move with him) */
function fvSplice(a,t0,t1,fn,blend=300,hold=false){const old=a.k.slice(),oAt=t=>fvAt(old,t);const e=fn(t1),o=oAt(t1),dx=e[0]-o[0],dy=e[1]-o[1];
  const out=old.filter(k=>k.t<t0-1);for(let t=t0;t<=t1;t+=20){const q=fn(t);out.push({t,x:q[0],y:q[1],s:0});}
  old.filter(k=>k.t>t1+1).forEach(k=>{const f=hold?1:Math.max(0,1-(k.t-t1)/blend),s2=f*f*(3-2*f);out.push({...k,x:k.x+dx*s2,y:k.y+dy*s2});});
  if(!hold){/* make the blend itself smooth: add samples inside it */const add=[];for(let t=t1+20;t<t1+blend;t+=40){const q=oAt(t),f=1-(t-t1)/blend,s2=f*f*(3-2*f);add.push({t,x:q[0]+dx*s2,y:q[1]+dy*s2,s:0});}
    const rest=out.filter(k=>!(k.t>t1+1&&k.t<t1+blend));out.length=0;rest.concat(add).sort((p,q)=>p.t-q.t).forEach(k=>out.push(k));}
  a.k=out.filter((k,j,A)=>!j||k.t>A[j-1].t+.5);}
/* throws: the type, arc and real flight time of each pass; the release (step into it); the catch cues */
function fvThrows(S,g,i,ko){const p=ko===2?null:g.plays[i],K=FV_RTK,att=p&&(p.d||[]).find(x=>x[1]==='att'),qbP=att?fvPl(att[0]):null,arm=qbP?av(qbP,'thp'):75,rs=ms=>ms/K,RR=seeded(g.id*3301+i*7+(ko||0));
  const ball=S.ball,mv=S.mv=S.mv||[];
  ball.forEach((b,j)=>{if(b.k!=='a'||b.sp!=='thr'||!(b.t1>b.t0))return;
    const A=b.from?fvAt(b.from.k,b.t0):null,E=b.B;if(!A||!E)return;const d=Math.hypot(E[0]-A[0],E[1]-A[1]);
    const nx0=ball[j+1],ofs=S.act.filter(a=>a.tm===S.ot),dfs=S.act.filter(a=>a.tm!==S.ot);
    const near=(L,pt,t)=>L.reduce((m,a)=>{const q=fvAt(a.k,t),dd=Math.hypot(q[0]-pt[0],q[1]-pt[1]);return dd<m.d?{a,d:dd}:m;},{a:null,d:1e9});
    const rcv=nx0&&nx0.k==='h'&&nx0.a.tm===S.ot?nx0.a:near(ofs,E,b.t1).a,cov=near(dfs,E,b.t1);
    const type=d>=28?'deep':d<7?'quick':(cov.d<1.3&&d<=26)||(arm>=86&&RR()<.3)?'bullet':(d>=9&&d<=24&&RR()<.3)?'touch':'normal';
    /* real zip: a bullet about 27 yd/s off a good arm, an everyday throw about 24, a quick one out fast, a touch pass softer, a
       deep ball with real arc and hang. Trajectories flat for the hard throws, lofted only for touch and the deep shot */
    const v0={bullet:27,normal:24,quick:22.5,touch:19.5,deep:23}[type],v=clamp(v0+(arm-75)*.16,v0-3.5,v0+3.5),air=(d/v+(type==='deep'?Math.max(0,d-18)*.02:0)+.04)*1000/K;
    b.h=type==='deep'?Math.min(40,10+d*.5):type==='touch'?6+d*.45:type==='bullet'?1.5+d*.12:type==='quick'?2+d*.15:3+d*.28;b.ty=type;
    if(air<b.t1-b.t0){const t0=b.t1-air,pv=ball[j-1];if(pv&&pv.k==='h'&&Math.abs(pv.t1-b.t0)<1)pv.t1=t0;b.t0=t0;}
    const qb=b.from;if(qb){const dir=[E[0]-A[0],E[1]-A[1]],n=Math.hypot(dir[0],dir[1])||1,st=type==='quick'?.3:type==='deep'?.75:.55,w0=b.t0-rs(type==='quick'?150:260),w1=b.t0+rs(120);
      fvSplice(qb,w0,w1,t=>{const q=fvAt(qb.k,t),f=clamp((t-w0)/(w1-w0),0,1),e2=f*f*(3-2*f);return [q[0]+dir[0]/n*st*e2,q[1]+dir[1]/n*st*e2];},0,true);}
    {const rp2=rcv?fvActPl(S,rcv):null,spc=rp2?av(rp2,'spc'):70,sf=clamp(.65+(spc-62)*.014,.55,1.6);   /* a spectacular catcher goes higher, and goes up for the deep ball even when nobody is on him */
      if(rcv&&cov.a&&cov.d<1.0&&d>=9){const hh=(type==='deep'?7:5.5)*sf;mv.push({kind:'lift',a:rcv,t0:b.t1-rs(260),t1:b.t1+rs(230),h:hh},{kind:'lift',a:cov.a,t0:b.t1-rs(240),t1:b.t1+rs(220),h:hh*.9});}
      else if(rcv&&d>=14&&spc>=80&&RR()<(spc-78)*.03)mv.push({kind:'lift',a:rcv,t0:b.t1-rs(240),t1:b.t1+rs(200),h:4.8*sf});}
    const nx=ball[j+1];if(nx&&nx.k==='a'&&nx.fade!=null&&nx.A&&nx.B){const d2=Math.hypot(nx.B[0]-nx.A[0],nx.B[1]-nx.A[1]);nx.t1=nx.t0+Math.max(50,d2/15*1000/K);}});
  return S;}
/* (field engine) the run's line fights, as the field had them: each blocker and the man across from him move together,
   forward where the blocker won and back into the backfield where he lost. The back's yards came from these fights */
function fvLine(S,g,i,ko){const p=ko?null:g.plays[i];if(!p||!p.fe||!p.fe.o||!/^(run|td)$/.test(p.type)||(p.m&&p.m.scr))return S;const B=S.ball,sn=B.find(b=>b.sp==='snap');if(!sn||B.some(b=>b.sp==='thr'))return S;
  const K=FV_RTK,rs=ms=>ms/K,by=k=>S.act.find(a=>a.key.slice(1)===k),ts=sn.t1,t1=ts+rs(1150),hit=new Set((S.fx||[]).filter(f=>f.a).map(f=>f.a));
  const OL=[0,1,2,3,4].map(j=>by('oL'+j)).filter(Boolean),fr=S.act.filter(a=>a.tm!==S.ot&&/^(dL|dB|dN)/.test(a.key.slice(1))),used=new Set();if(OL.length<5)return S;
  OL.forEach((o,j)=>{const e=p.fe.o[j];if(e==null)return;const m=clamp(.95*e+.2,-1.6,2.2),o0=fvAt(o.k,ts+rs(250));
    const d=fr.filter(x=>!used.has(x)).map(x=>({x,q:fvAt(x.k,ts+rs(250))})).filter(z=>Math.hypot(z.q[0]-o0[0],z.q[1]-o0[1])<2.6).sort((a,b)=>Math.hypot(a.q[0]-o0[0],a.q[1]-o0[1])-Math.hypot(b.q[0]-o0[0],b.q[1]-o0[1]))[0];
    const push=(a,t0)=>{const old=a.k.slice();fvSplice(a,t0,t1,t=>{const q=fvAt(old,t),f=clamp((t-t0)/(t1-t0),0,1),e2=f*f*(3-2*f);return [q[0]+S.dir*m*e2,q[1]];},450);};
    push(o,ts+rs(200));if(d&&!hit.has(d.x)){used.add(d.x);const dx2=d.x,oldD=dx2.k.slice(),t0=ts+rs(200);
      /* the man across from him is locked up with him: a yard in front of the blocker, moving with the fight */
      fvSplice(dx2,t0,t1,t=>{const q=fvAt(oldD,t),ob=fvAt(o.k,t),f=clamp((t-t0)/rs(260),0,1),e2=f*f*(3-2*f),want=[ob[0]+S.dir*.95,ob[1]+(q[1]-ob[1])*.35];return [q[0]+(want[0]-q[0])*e2,q[1]+(want[1]-q[1])*e2];},450);}});
  S.feLineEnd=t1;return S;}
/* the field engine's three starting linemen, best first, line up at: right end, left end, a tackle; the fourth man is a rotation player */
const FE_SLOT=[3,0,1];
/* the pocket: every defensive lineman fights the man across from him. Ends mostly rush the edge (around the tackle's
   outside shoulder), inside men bull-rush or work across the face; each blocker kicks back, mirrors his man and stays
   between him and the quarterback, giving ground as he loses. When the play engine has a rusher winning (a hurried
   throw) one man beats his block and the quarterback has to slide or step up; otherwise the rush still pushes to two or
   three yards from him: a clean pocket is the blockers holding, not the rushers standing still. */
function fvRush(S,g,i,ko){const p=ko?null:g.plays[i];if(!p||!p.m)return S;const B=S.ball,sn=B.find(b=>b.sp==='snap'),th=B.find(b=>b.sp==='thr');
  /* every dropback gets a rush: a pass, a rollout, a sack, and a scramble (where the pocket breaks as the quarterback escapes) */
  const isSack=p.type==='sack',isScr=!!p.m.scr,hq=(isSack||isScr)&&!th?B.find(b=>b.k==='h'&&b.a&&/^oQB/.test(b.a.key.slice(1))&&b.mute):null;if(!sn||(!th&&!hq))return S;
  const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*9137+i*11),by=k=>S.act.find(a=>a.key.slice(1)===k),QB=by('oQB');if(!QB)return S;
  const DL=[0,1,2,3].map(j=>by('dL'+j)).filter(Boolean),OL=[0,1,2,3,4].map(j=>by('oL'+j)).filter(Boolean);if(DL.length<4||OL.length<5)return S;
  const ts=sn.t1,tR=th?th.t0:(isScr?hq.t1-280:hq.t1);if(tR-ts<rs(360))return S;
  const n2=(x,y)=>{const n=Math.hypot(x,y)||1;return [x/n,y/n];},sm3=f=>f<=0?0:f>=1?1:f*f*(3-2*f);
  const allBz=[S.bzA,...(S.bzX||[])].filter(Boolean);
  const tE=Math.min(S.dur,tR+rs(1800));
  const rushSet=new Set([...DL,...allBz]),blkSet=new Set(OL);
  S.rushT={ts,tR,rushers:rushSet,blockers:blkSet};

  const hasLateFix=a=>(S.fx||[]).some(f=>f.a===a&&f.t>tR+1)||B.some(b=>(b.a===a||b.to===a)&&b.t0>tR+1);
  const dnB=B.find(b=>b.k==='h'&&b.down&&b.a),tDeadDL=dnB?dnB.t0+rs(160):(th&&!B.some(b=>b.k==='h'&&b.t0>=th.t1-1))?th.t1+rs(220):1e9;

  /* screen pass: the line briefly engages, then releases to the screen side while the rush fires hard into the QB's face at the dump-off and peels to chase */
  if(S.screen&&th){
    const Q=fvAt(QB.k,tR),tRel=ts+rs(clamp((tR-ts)*K*.34,320,520)),tgt=th.B||Q;
    DL.forEach((d,j)=>{const ol=OL[j<2?j:j+1],d0=fvAt(d.k,ts),o0=fvAt(ol.k,ts),pl=fvActPl(S,d),vD=fvTop(pl)*.95*K/1000;
      const toD=n2(d0[0]-o0[0],d0[1]-o0[1]),Eg=[o0[0]+toD[0]*.85,o0[1]+toD[1]*.85];
      const end=[Q[0]+S.dir*(.55+(j%2)*.3),Q[1]+(j<2?-1:1)*(.45+(j===0||j===3?.45:0))];
      const dist=Math.hypot(end[0]-Eg[0],end[1]-Eg[1]),tGo=Math.max(tRel,tR-dist/Math.max(1e-4,vD*.9));
      const uThru=n2(end[0]-Eg[0],end[1]-Eg[1]);
      fvSplice(d,ts,tE,t=>{
        if(t<=tGo){const f=sm3(clamp((t-ts)/Math.max(1,tGo-ts),0,1));return [d0[0]+(Eg[0]-d0[0])*f,d0[1]+(Eg[1]-d0[1])*f];}
        if(t<=tR){const f=clamp((t-tGo)/Math.max(1,tR-tGo),0,1),e=Math.pow(f,1.08);return [Eg[0]+(end[0]-Eg[0])*e,clamp(Eg[1]+(end[1]-Eg[1])*e,.8,FV_FW-.8)];}
        const f2=clamp((t-tR)/rs(360),0,1),go=f2*(2-f2)*1.6,pThru=[end[0]+uThru[0]*go,clamp(end[1]+uThru[1]*go,.8,FV_FW-.8)];
        if(t<=tR+rs(360))return pThru;
        const uCh=n2(tgt[0]-pThru[0],tgt[1]-pThru[1]),chD=Math.min(Math.hypot(tgt[0]-pThru[0],tgt[1]-pThru[1]),vD*(Math.min(t,tDeadDL)-(tR+rs(360)))*.92);
        return [pThru[0]+uCh[0]*Math.max(0,chD),clamp(pThru[1]+uCh[1]*Math.max(0,chD),.8,FV_FW-.8)];
      },350,!hasLateFix(d));});
    allBz.forEach(bzA=>{const b0=fvAt(bzA.k,ts),pl=fvActPl(S,bzA),vB=fvTop(pl)*.96*K/1000,sd=Math.sign(b0[1]-Q[1])||1;
      const end=[Q[0]+S.dir*.45,Q[1]+sd*.45],dist=Math.hypot(end[0]-b0[0],end[1]-b0[1]),tGo=Math.max(ts+rs(100),tR-dist/Math.max(1e-4,vB*.92));
      const creep=[b0[0]-S.dir*.9,b0[1]+(Q[1]-b0[1])*.12],uThru=n2(end[0]-creep[0],end[1]-creep[1]);
      fvSplice(bzA,ts,tE,t=>{
        if(t<=tGo){const f=sm3(clamp((t-ts)/Math.max(1,tGo-ts),0,1));return [b0[0]+(creep[0]-b0[0])*f,b0[1]+(creep[1]-b0[1])*f];}
        if(t<=tR){const f=clamp((t-tGo)/Math.max(1,tR-tGo),0,1),e=Math.pow(f,1.06);return [creep[0]+(end[0]-creep[0])*e,clamp(creep[1]+(end[1]-creep[1])*e,.8,FV_FW-.8)];}
        const f2=clamp((t-tR)/rs(420),0,1),go=f2*(2-f2)*2.2;return [end[0]+uThru[0]*go,clamp(end[1]+uThru[1]*go,.8,FV_FW-.8)];
      },350,!hasLateFix(bzA));});
    S.sackQ=0;return S;
  }

  const hurried=/pressure/i.test(p.txt||'')||(p.d||[]).some(x=>x[1]==='hur')||isSack||isScr;
  const shakesOff=isScr&&/shakes off/i.test(p.txt||'');
  const isRO=!!p.m.ro;
  const feR=p.fe&&p.fe.r,feJ=feR?feR.w:-1,feT=s2=>{if(!feR)return null;const j=FE_SLOT.indexOf(s2);return j>=0&&feR.p[j]!=null?feR.p[j]:null;};
  const blitzWin=!!(S.bzWin&&S.bzA&&!isScr);
  let w=hurried&&!blitzWin?(feR?(feJ>=0&&feJ<3?FE_SLOT[feJ]:-1):(R()<.66?(R()<.5?0:3):(R()<.5?1:2))):-1;
  let sackA=null;
  if(isSack){
    const hs=(S.fx||[]).filter(f=>f.a&&f.a.tm!==S.ot).sort((x,y)=>x.t-y.t);
    sackA=S.act.find(a=>a.tm!==S.ot&&p.m.sk!=null&&(fvActPl(S,a)||{}).id===p.m.sk)||(hs.length?hs[0].a:(w>=0?DL[w]:DL[0]));
    if(sackA){
      S.sackA=sackA;rushSet.add(sackA);
      if(hs.length&&hs[0].a!==sackA)hs[0].a=sackA;
      if(DL.includes(sackA))w=DL.indexOf(sackA);else w=-1;
    }
    /* smooth out fvBuild's sharp pre-sack zig-zag so the QB drifts naturally to the real sack spot without 30+ yd/s snaps */
    const tDr0=Math.max(ts+rs(380),Math.min(tR-rs(560),ts+rs(920)));
    if(tR-tDr0>rs(240)){
      const qDr0=fvAt(QB.k,tDr0),qDr1=fvAt(QB.k,tR);
      try{fvSplice(QB,tDr0,tR,t=>{const f=sm3(clamp((t-tDr0)/Math.max(1,tR-tDr0),0,1));return [qDr0[0]+(qDr1[0]-qDr0[0])*f,clamp(qDr0[1]+(qDr1[1]-qDr0[1])*f,1.5,FV_FW-1.5)];},0,true);}catch(e){softErr('fvSplice',e);}
    }
  }
  /* on a scramble, the QB starts escaping cleanly slightly BEFORE tR so the winning rusher flushes him out rather than standing next to a stationary QB */
  let scrEs=1,qFlushPos=null;
  if(isScr){
    const q0=fvAt(QB.k,tR),q1=fvAt(QB.k,tR+rs(450));scrEs=Math.sign(q1[1]-q0[1])||1;
    let bj=-1,bs=-1e9;DL.forEach((d,j)=>{const y=fvAt(d.k,sn.t1)[1];const sc=-scrEs*(y-q0[1])+R()*1.8;if(sc>bs){bs=sc;bj=j;}});w=bj;
    if(!shakesOff){
      const tFlush=Math.max(ts+rs(340),tR-rs(340)),tAfter=Math.min(S.dur,tR+rs(340)),qF0=fvAt(QB.k,tFlush),qAfter=fvAt(QB.k,tAfter);
      qFlushPos=qF0.slice();
      /* launch the QB cleanly out of the pocket at real burst speed away from the collapsing side BEFORE the rusher arrives */
      const qMid=[qF0[0]+(qAfter[0]-qF0[0])*.45+S.dir*.35,clamp(qF0[1]+scrEs*Math.max(2.3,Math.abs(qAfter[1]-qF0[1])*.6),1.2,FV_FW-1.2)];
      try{fvSplice(QB,tFlush,tAfter,t=>{const f=clamp((t-tFlush)/Math.max(1,tAfter-tFlush),0,1),u1=1-f;
        return [u1*u1*qF0[0]+2*u1*f*qMid[0]+f*f*qAfter[0],clamp(u1*u1*qF0[1]+2*u1*f*qMid[1]+f*f*qAfter[1],1.2,FV_FW-1.2)];},rs(200),false);}catch(e){softErr('fvSplice',e);}
    }else qFlushPos=q0.slice();
  }
  const Q=fvAt(QB.k,tR),pocY=fvAt(OL[2].k,ts)[1],refY=isRO?pocY:Q[1];
  const roSide=isRO?(Math.sign(Q[1]-pocY)||1):0;
  /* stunt only on clean four-man rushes (never on rollouts) */
  const tw=!S.bzA&&!isRO&&w<0&&R()<.28?(()=>{const c=R();return c<.5?[1,2]:c<.75?[0,1]:[2,3];})():null,loopJ=tw?(R()<.5?tw[0]:tw[1]):-1,penJ=tw?(tw[0]===loopJ?tw[1]:tw[0]):-1;
  const olOf=j=>OL[j<2?j:j+1];

  const laneA=(()=>{const L=DL.map((d,j)=>{const ol=tw&&j===loopJ?olOf(penJ):tw&&j===penJ?olOf(loopJ):olOf(j),o0=fvAt(ol.k,ts),out=Math.sign(o0[1]-refY)||(j<2?-1:1),fT0=feT(j),rho0=fT0!=null?Math.min(1.15,feR.T/fT0):null,rE=clamp(rho0!=null?rho0:(hurried?.55:.32),0,1);return {j,out,rE,a:j===w?.45:clamp(4.3-1.5*rE,2.85,4.3)};});
    [-1,1].forEach(sd=>{const g=L.filter(x=>x.out===sd).sort((x,y)=>x.a-y.a);for(let k=1;k<g.length;k++)if(g[k].a<g[k-1].a+1.25)g[k].a=g[k-1].a+1.25;});
    const o=[];L.forEach(x=>{o[x.j]=x;});return o;})();

  const plans=DL.map((d,j)=>{const ol=tw&&j===loopJ?olOf(penJ):tw&&j===penJ?olOf(loopJ):olOf(j),d0=fvAt(d.k,ts),o0=fvAt(ol.k,ts),edge=j===0||j===3,out=Math.sign(o0[1]-refY)||(j<2?-1:1);
    const dlP=fvActPl(S,d),olP=fvActPl(S,ol),mv0=tw&&j===loopJ?{id:'loop',W:null}:tw&&j===penJ?{id:'bull',W:null}:plibRush({edge,j,out,o0,dir:S.dir,str:dlP?av(dlP,'str'):70,fmv:dlP?Math.max(av(dlP,'fmv'),av(dlP,'pmv')):70,acc:dlP?av(dlP,'acc'):70,pbk:olP?av(olP,'pbk'):70},R),move=mv0.id;
    const toD=n2(d0[0]-o0[0],d0[1]-o0[1]),Eg=[o0[0]+toD[0]*.85,o0[1]+toD[1]*.85];
    const winP=j===w,dA=winP?0:laneA[j].a,rE0=laneA[j].rE;
    const getOff=clamp(330-(fvAcc(dlP)-9.5)*20,220,390),te=ts+rs(getOff-40+R()*80);
    const vRush=fvTop(dlP)*.96*K/1000;
    const baseQ=isRO?[fvAt(QB.k,ts+rs(450))[0],pocY]:(isScr&&qFlushPos?qFlushPos:Q);

    /* non-winners NEVER bypass their blocker: interior linemen bull/hand-fight at the pocket front (2.3-3.4 yds); edge linemen get ridden wide past the pocket arc (3.1-4.3 yds) */
    if(!winP){
      let Aa;
      if(isRO){
        /* on a rollout, playside edge gets hooked/sealed inside so the QB cleanly gets outside; everyone else pushes the pocket */
        const playSideEdge=edge&&out===roSide;
        Aa=playSideEdge?[baseQ[0]+S.dir*1.4,pocY+roSide*1.6]:edge?[baseQ[0]+S.dir*.3,pocY+out*Math.max(3.2,dA)]:[baseQ[0]+S.dir*(2.1+(1-rE0)*1.1),pocY+out*Math.max(1.2,dA*.52)];
      }else{
        Aa=edge?[baseQ[0]-S.dir*(.15+rE0*.85),baseQ[1]+out*Math.max(3.15,dA)]:[baseQ[0]+S.dir*(2.25+(1-rE0)*1.15),baseQ[1]+out*Math.max(1.25,dA*.56)];
      }
      /* only keep outside/arc waypoints for non-winners so they never teleport across a guard's face toward the QB */
      const WL=move==='loop'?[[d0[0]+S.dir*1.1,(d0[1]+o0[1])/2]]:(edge&&(move==='speed_arc'||move==='rip')?[[o0[0]-S.dir*1.1,o0[1]+out*1.35]]:[]);
      const pts=(move==='loop'?[d0].concat(WL,[Eg]):[d0,Eg].concat(WL)).concat([Aa]),seg=[];let L=0;
      for(let k=1;k<pts.length;k++){const l=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);seg.push(l);L+=l;}
      const at=r=>{let s=clamp(r,0,1)*L;for(let k=0;k<seg.length;k++){if(s<=seg[k]||k===seg.length-1){const f=seg[k]?Math.min(1,s/seg[k]):1;return [pts[k][0]+(pts[k+1][0]-pts[k][0])*f,pts[k][1]+(pts[k+1][1]-pts[k][1])*f];}s-=seg[k];}return pts[pts.length-1];};
      const rE=seg[0]/Math.max(1e-4,L),target=clamp(.68+.28*rE0+R()*.04,.62,.98);
      const ez=f=>f*f*(2-f),rFn=t=>t<=ts?0:t<te?rE*ez((t-ts)/Math.max(1,te-ts)):rE+(target-rE)*clamp((t-te)/Math.max(1,tR-te),0,1);
      return {d,ol,at,r:rFn,o0,move,j,edge,out,win:false,tBreak:1e9,vRush,pts};
    }

    /* WINNING RUSHER: stays visibly locked in a real hand-fight with his OL until tBreak, then violently sheds and explodes at full sprint speed (7.5-8.8 yd/s) straight through the QB right at tR — NEVER crawling in open air */
    const fightPos=edge?[baseQ[0]+S.dir*.75,baseQ[1]+out*Math.max(2.75,Math.min(3.8,Math.abs(o0[1]-baseQ[1])+.55))]:[baseQ[0]+S.dir*2.55,baseQ[1]+out*1.05];
    const Qs=isSack?[Q[0],Q[1]]:(isScr?[baseQ[0]+S.dir*.15,baseQ[1]-scrEs*.35]:[Q[0]+S.dir*.32,Q[1]+out*.32]);
    const distFinish=Math.hypot(Qs[0]-fightPos[0],Qs[1]-fightPos[1]);
    const tBurst=clamp(distFinish/Math.max(1e-4,vRush*.86),rs(340),rs(760));
    const tBreak=Math.max(te+rs(100),tR-tBurst);
    const pts=[d0,Eg,fightPos,Qs],seg=[];let L=0;
    for(let k=1;k<pts.length;k++){const l=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);seg.push(l);L+=l;}
    const at=r=>{let s=clamp(r,0,1)*L;for(let k=0;k<seg.length;k++){if(s<=seg[k]||k===seg.length-1){const f=seg[k]?Math.min(1,s/seg[k]):1;return [pts[k][0]+(pts[k+1][0]-pts[k][0])*f,pts[k][1]+(pts[k+1][1]-pts[k][1])*f];}s-=seg[k];}return pts[pts.length-1];};
    const rE=seg[0]/Math.max(1e-4,L),rFight=(seg[0]+seg[1])/Math.max(1e-4,L);
    const ez=f=>f*f*(2-f);
    const rFn=t=>{
      if(t<=ts)return 0;
      if(t<te)return rE*ez((t-ts)/Math.max(1,te-ts));
      if(t<tBreak)return rE+(rFight-rE)*clamp((t-te)/Math.max(1,tBreak-te),0,1);
      const f=clamp((t-tBreak)/Math.max(1,tR-tBreak),0,1);
      return rFight+(1-rFight)*Math.pow(f,1.08);
    };
    return {d,ol,at,r:rFn,o0,move,j,edge,out,win:true,tBreak,vRush,pts};
  });

  /* tight-end chip on edge rusher */
  const chip=(()=>{const TE=by('oTE');if(!TE||!th||isScr||isRO||R()<.45)return null;if(B.some(b=>b.k==='h'&&b.a===TE&&b.t0>=tR-rs(60))||(p.m.tg!=null&&(fvActPl(S,TE)||{}).id===p.m.tg))return null;
    const p0=fvAt(TE.k,ts),p1=fvAt(TE.k,tR);if(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])<3.2)return null;
    let bj=-1,bd=1e9;[0,3].forEach(j=>{const d0=fvAt(DL[j].k,ts),dd=Math.hypot(d0[0]-p0[0],d0[1]-p0[1]);if(dd<bd){bd=dd;bj=j;}});
    if(bj<0||bd>5.5)return null;const tc0=ts+rs(150),tc1=ts+rs(620);
    return {TE,j:bj,tc0,tc1,P:null,f:t=>{const f=clamp((t-tc0)/(tc1-tc0),0,1);return .55*Math.sin(Math.PI*f);}};})();
  if(chip)chip.P=plans[chip.j];

  /* hand-fight lateral work (zeroes out cleanly on winner's burst so he accelerates in a straight line into the QB) */
  plans.forEach(P=>{const dl=fvActPl(S,P.d),ol=fvActPl(S,P.ol),tcN=ts+(tR-ts)*(.34+R()*.22),lnA=(.32+R()*.32)*(R()<.5?-1:1),
      lag=clamp(.12-((ol?av(ol,'pbk')*.6+av(ol,'agi')*.4:65)-70)*.0025+((dl?Math.max(av(dl,'fmv'),av(dl,'pmv')):65)-70)*.0015,.05,.2)*1000/K,te2=ts+rs(380);
    P.jab=t=>{if(t<te2)return 0;const env=clamp((t-te2)/rs(320),0,1),f=clamp((t-tcN)/rs(720),0,1);
      const fin=P.win?1-clamp((t-(P.tBreak-rs(160)))/rs(200),0,1):1;
      return fin*(lnA*env*f*f*(3-2*f));};P.lag=lag;});

  /* build base pre-pocket DL positions (and physics-integrated post-tR chase so nobody EVER freezes on scrambles or passes) */
  const buildDLPost=(P,posPreFn)=>{
    let tab=null;
    return t=>{
      if(t<=tR)return posPreFn(t);
      if(P.win&&!isScr&&!isSack){
        /* hurried throw winner: drives FULL MOMENTUM straight through the release, then smoothly peels toward the throw */
        const z=posPreFn(tR),zPre=posPreFn(Math.max(ts,tR-rs(100))),mvV=[z[0]-zPre[0],z[1]-zPre[1]],mn=Math.hypot(mvV[0],mvV[1]);
        const q=fvAt(QB.k,tR),v=mn>.12?[mvV[0]/mn,mvV[1]/mn]:n2(q[0]-z[0],q[1]-z[1]);
        const uF=clamp((t-tR)/rs(520),0,1),go=uF*(2-uF)*2.6;
        return [z[0]+v[0]*go,clamp(z[1]+v[1]*go,.8,FV_FW-.8)];
      }
      /* scrambles (including the winning rusher!) and non-winners after release: immediately chase the real QB/ball using real physics — ZERO freeze! */
      if(!tab){
        const pl=fvActPl(S,P.d),vmax=fvTop(pl)*.96*K/1000,am=fvAcc(pl)*1.15*K*K/1e6,dt=10,sp0=rs(90);
        const za=posPreFn(tR),zb=posPreFn(Math.max(ts,tR-sp0));
        let px=za[0],py=za[1],vx=(za[0]-zb[0])/sp0,vy=(za[1]-zb[1])/sp0;
        const v0n=Math.hypot(vx,vy);if(v0n>vmax){vx*=vmax/v0n;vy*=vmax/v0n;}
        /* on a scramble, the winning rusher's momentum carries him briefly past the vacated pocket spot (200ms) before he plants and pursues, so he flushes the QB cleanly instead of clipping through him */
        const tTurn=isScr&&P.win&&!shakesOff?tR+rs(210):tR;
        tab=[];
        for(let tt=tR;tt<=tE+dt;tt+=dt){
          tab.push([px,py]);
          const qq=fvAt(QB.k,tt),qq2=fvAt(QB.k,Math.min(S.dur,tt+rs(180)));
          const qv=[(qq2[0]-qq[0])/rs(180),(qq2[1]-qq[1])/rs(180)];
          let wx,wy;
          if(tt>tDeadDL){wx=0;wy=0;}
          else if(tt<tTurn&&v0n>1e-4){wx=vx/v0n*vmax*.85;wy=vy/v0n*vmax*.85;}
          else{
            let gx,gy;
            if(th&&th.B){gx=th.B[0];gy=th.B[1];}
            else if(isScr){const dQ=Math.hypot(qq[0]-px,qq[1]-py),lead=Math.min(rs(280),dQ/Math.max(1e-4,vmax)*.55);gx=qq[0]+qv[0]*lead;gy=qq[1]+qv[1]*lead;}
            else{const ux=n2(px-qq[0],py-qq[1]);gx=qq[0]+ux[0]*1.1;gy=qq[1]+ux[1]*1.1;}
            const dx=gx-px,dy=gy-py,dd=Math.hypot(dx,dy),sp=isScr?vmax:Math.min(vmax,dd/rs(200));wx=dd>1e-6?dx/dd*sp:0;wy=dd>1e-6?dy/dd*sp:0;
          }
          let ax=(wx-vx)/dt,ay=(wy-vy)/dt;const an=Math.hypot(ax,ay);if(an>am){ax*=am/an;ay*=am/an;}
          vx+=ax*dt;vy+=ay*dt;px+=vx*dt;py=clamp(py+vy*dt,.8,FV_FW-.8);
        }
      }
      const k=Math.min(tab.length-1,Math.max(0,(t-tR)/10)),k0=Math.floor(k),k1=Math.min(tab.length-1,k0+1),fk=k-k0;
      return [tab[k0][0]+(tab[k1][0]-tab[k0][0])*fk,tab[k0][1]+(tab[k1][1]-tab[k0][1])*fk];
    };
  };

  plans.forEach(P=>{
    const cbk=chip&&chip.P===P?chip.f:null;
    const pre=t=>{const z=P.at(P.r(t)),zC=cbk?[z[0]+S.dir*cbk(t),z[1]]:z,q=fvAt(QB.k,Math.min(t,tR)),u=n2(q[0]-zC[0],q[1]-zC[1]),jb=P.jab(t);
      return [zC[0]-u[1]*jb,clamp(zC[1]+u[0]*jb,.8,FV_FW-.8)];};
    P.pre=pre;P.pos=buildDLPost(P,pre);
  });

  /* collect stay-in blockers so blitzers get visibly stonewalled instead of running free in slow motion */
  const stayBlockers=['oRB','oTE','oW1','oW2'].map(by).filter(a=>{if(!a)return false;const p0=fvAt(a.k,ts),p1=fvAt(a.k,tR);
    if(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])>3.6)return false;
    if(B.some(b=>b.k==='h'&&b.a===a)||(p.m.tg!=null&&(fvActPl(S,a)||{}).id===p.m.tg))return false;return true;});
  const usedBlocker=new Set(),sackHitters=new Set(isSack?(S.fx||[]).map(f=>f.a):[]);
  let centerBusy=false;
  const bzPlans=[];

  for(const bzA of allBz){
    if(sackHitters.has(bzA))continue;
    const isWinBz=hurried&&blitzWin&&bzA===S.bzA;
    const b0=fvAt(bzA.k,ts),bSide=Math.sign(b0[1]-refY)||1,plB=fvActPl(S,bzA),vB=fvTop(plB)*.96*K/1000;
    let blk=null;
    if(!isWinBz){
      blk=stayBlockers.find(a=>!usedBlocker.has(a));
      if(!blk&&!centerBusy&&Math.abs(b0[1]-refY)<6.5){blk=OL[2];centerBusy=true;}
    }
    if(blk){
      usedBlocker.add(blk);blkSet.add(blk);
      const o0=fvAt(blk.k,ts),meet=[Q[0]+S.dir*2.55,clamp(Q[1]+bSide*Math.min(2.3,Math.max(1.05,Math.abs(b0[1]-Q[1])*.45)),2,FV_FW-2)];
      const distM=Math.hypot(meet[0]-b0[0],meet[1]-b0[1]);
      const tMeet=ts+clamp(rs(110)+distM/Math.max(1e-4,vB*.9),rs(260),(tR-ts)*.58);
      const pushX=meet[0]-S.dir*.45;
      const bzPos=t=>{
        if(t<=tMeet){const e=Math.pow(clamp((t-ts)/Math.max(1,tMeet-ts),0,1),1.06);return [b0[0]+(meet[0]-b0[0])*e,clamp(b0[1]+(meet[1]-b0[1])*e,.8,FV_FW-.8)];}
        if(t<=tR){const e=clamp((t-tMeet)/Math.max(1,tR-tMeet),0,1);return [meet[0]+(pushX-meet[0])*e,clamp(meet[1]+Math.sin(e*4.2)*.22*bSide,.8,FV_FW-.8)];}
        const zR=[pushX,meet[1]],tg=th&&th.B?th.B:fvAt(QB.k,t),u=n2(tg[0]-zR[0],tg[1]-zR[1]),go=Math.min(Math.hypot(tg[0]-zR[0],tg[1]-zR[1]),vB*(t-tR)*.92);
        return [zR[0]+u[0]*go,clamp(zR[1]+u[1]*go,.8,FV_FW-.8)];
      };
      bzPlans.push({bzA,blk,o0,pos:bzPos,win:false});
    }else{
      /* unblocked free blitzer or winning blitzer: timed creep/spy behind the line, then FULL-SPEED explosion through the gap right into the QB at tR (NEVER slow-mo jogging across open field!) */
      const end=isScr?[Q[0]+S.dir*.2,Q[1]-scrEs*.3]:[Q[0]+S.dir*(isWinBz?.35:.5),Q[1]+bSide*(isWinBz?.4:.55)];
      const creep=[b0[0]+S.dir*.4,clamp(b0[1]+(Q[1]-b0[1])*.15,1.5,FV_FW-1.5)];
      const distB=Math.hypot(end[0]-creep[0],end[1]-creep[1]),tSprint=distB/Math.max(1e-4,vB*.9);
      const tArr=isWinBz||isScr?tR:tR+rs(80);
      const tGo=Math.max(ts+rs(90),tArr-tSprint);
      const uThru=n2(end[0]-creep[0],end[1]-creep[1]);
      const bzPos=t=>{
        if(t<=tGo){const f=sm3(clamp((t-ts)/Math.max(1,tGo-ts),0,1));return [b0[0]+(creep[0]-b0[0])*f,b0[1]+(creep[1]-b0[1])*f];}
        if(t<=tArr){const f=clamp((t-tGo)/Math.max(1,tArr-tGo),0,1),e=Math.pow(f,1.08);return [creep[0]+(end[0]-creep[0])*e,clamp(creep[1]+(end[1]-creep[1])*e,.8,FV_FW-.8)];}
        if(isScr){const qq=fvAt(QB.k,t),uC=n2(qq[0]-end[0],qq[1]-end[1]),ch=Math.min(Math.hypot(qq[0]-end[0],qq[1]-end[1]),vB*(t-tArr)*.95);return [end[0]+uC[0]*ch,clamp(end[1]+uC[1]*ch,.8,FV_FW-.8)];}
        const f2=clamp((t-tArr)/rs(520),0,1),go=f2*(2-f2)*2.6;return [end[0]+uThru[0]*go,clamp(end[1]+uThru[1]*go,.8,FV_FW-.8)];
      };
      bzPlans.push({bzA,blk:null,o0:null,pos:bzPos,win:isWinBz,tArr});
    }
  }

  /* run QB pocket movement FIRST (skip on sacks so the smoothed sack drift stays clean) so we can then lock every OL squarely between his shifted DL and the real QB! */
  S.sackQ=isSack?1:0;const qOld=QB.k.slice();
  const winBzPlan=bzPlans.find(b=>b.win);
  if(!isSack)fvPocket(S,{QB,plans,ts,tR,isSack,isScr,R,w,bz:winBzPlan?winBzPlan.bzA:null,bzPlans});

  /* compute QB pocket displacement, shift DL smoothly with QB movement, and compute every OL DIRECTLY on the DL->QB vector so NO blocked DL ever detaches from his OL! */
  const qbMoved=QB.k.length!==qOld.length||QB.k.some((k,x)=>k.x!==qOld[x].x||k.y!==qOld[x].y);
  const shDL=(P,t)=>{
    if(!qbMoved||isScr||isRO)return [0,0];
    const a=fvAt(QB.k,t),b=fvAt(qOld,t),dx=a[0]-b[0],dy=a[1]-b[1];
    const g=P.win?(t>=P.tBreak?clamp((t-P.tBreak)/Math.max(1,tR-P.tBreak),0,1):clamp((t-ts)/Math.max(1,tR-ts),0,1)*.55):clamp((t-ts)/Math.max(1,tR-ts),0,1)*.65;
    const mx=P.win?2.2:1.15,mg=Math.hypot(dx*g,dy*g),c=mg>mx?mx/mg:1;
    return [dx*g*c,dy*g*c];
  };

  plans.forEach(P=>{
    const finalDL=t=>{
      const z=P.pos(t);if(t>tR&&!P.win)return z;
      const s=shDL(P,Math.min(t,tR));return [z[0]+s[0],clamp(z[1]+s[1],.8,FV_FW-.8)];
    };
    P.finalPos=finalDL;
    fvSplice(P.d,ts,tE,finalDL,450,!hasLateFix(P.d));
    /* OL stays SQUARELY between his DL and QB(t) for the entire dropback; ONLY a winning rusher's OL gets beaten, and ONLY right at P.tBreak! */
    fvSplice(P.ol,ts,tR,t=>{
      const tLag=Math.max(ts,t-P.lag),zNow=finalDL(t),zLag=finalDL(tLag);
      const q=fvAt(QB.k,t),u=n2(q[0]-zNow[0],q[1]-zNow[1]),side=[-u[1],u[0]];
      const beat=P.win?sm3(clamp((t-P.tBreak)/rs(240),0,1)):0;
      const dq=Math.hypot(q[0]-zNow[0],q[1]-zNow[1]),fo=Math.min(.86,Math.max(.55,dq*.48));
      const zMix=[zNow[0]*.7+zLag[0]*.3,zNow[1]*.7+zLag[1]*.3];
      const front=[zMix[0]+u[0]*fo,zMix[1]+u[1]*fo];
      const hip=[zNow[0]-u[0]*.45+side[0]*.88*(P.j<2?1:-1),zNow[1]-u[1]*.45+side[1]*.88*(P.j<2?1:-1)];
      const f0=sm3(clamp((t-ts)/rs(340),0,1)),set=[P.o0[0]-S.dir*.85*f0,P.o0[1]],e=sm3(clamp((t-ts)/rs(440),0,1));
      const fight=[front[0]+(hip[0]-front[0])*beat,front[1]+(hip[1]-front[1])*beat];
      return [set[0]+(fight[0]-set[0])*e,clamp(set[1]+(fight[1]-set[1])*e,.8,FV_FW-.8)];
    },400,!hasLateFix(P.ol));
  });

  /* splice blitzers & their assigned blockers (with blocker locked directly between blitzer and real QB(t)) */
  bzPlans.forEach(bp=>{
    try{fvSplice(bp.bzA,ts,tE,bp.pos,400,!hasLateFix(bp.bzA));}catch(e){softErr('fvSplice',e);}
    if(bp.blk){
      try{fvSplice(bp.blk,ts,tR,t=>{
        const z=bp.pos(t),q=fvAt(QB.k,t),u=n2(q[0]-z[0],q[1]-z[1]),e=sm3(clamp((t-ts)/rs(380),0,1));
        const dq=Math.hypot(q[0]-z[0],q[1]-z[1]),fo=Math.min(.86,Math.max(.55,dq*.48));
        const want=[z[0]+u[0]*fo,z[1]+u[1]*fo];
        return [bp.o0[0]+(want[0]-bp.o0[0])*e,clamp(bp.o0[1]+(want[1]-bp.o0[1])*e,.8,FV_FW-.8)];
      },380,!hasLateFix(bp.blk));}catch(e){softErr('fvSplice',e);}
    }
  });

  /* chip block */
  if(chip&&chip.P){const P=chip.P,TE=chip.TE,old=TE.k.slice(),dly=rs(340);
    const contact=t=>{const z=P.finalPos(t),q0=fvAt(old,ts),u=n2(q0[0]-z[0],q0[1]-z[1]);return [z[0]+u[0]*.9,z[1]+u[1]*.9];};
    try{fvSplice(TE,ts,tR,t=>{if(t<=chip.tc1){const f=sm3(clamp((t-ts)/rs(280),0,1)),p0=fvAt(old,ts),c=contact(t);return [p0[0]+(c[0]-p0[0])*f,p0[1]+(c[1]-p0[1])*f];}
      const ch=contact(chip.tc1),r=fvAt(old,Math.max(ts,t-dly)),f=sm3(clamp((t-chip.tc1)/rs(280),0,1));return [ch[0]+(r[0]-ch[0])*f,ch[1]+(r[1]-ch[1])*f];},rs(280),false);S.chip=1;}catch(e){softErr('fvSplice',e);}}

  /* center helps on the more dangerous interior rusher when not picking up an interior blitzer */
  if(!centerBusy){const c=OL[2],P=plans.filter(x=>x.j===1||x.j===2).sort((x,y)=>(y.win?1:0)-(x.win?1:0)||y.r(tR)-x.r(tR))[0];
    if(c&&P)fvSplice(c,ts,tR,t=>{const z=P.finalPos(t),q=fvAt(QB.k,t),u=n2(q[0]-z[0],q[1]-z[1]),side=P.j===1?1:-1,c0=fvAt(c.k,ts),e=sm3(clamp((t-ts)/rs(460),0,1));
      const help=[z[0]+u[0]*.78-u[1]*.68*side,z[1]+u[1]*.78+u[0]*.68*side];return [c0[0]+(help[0]-c0[0])*e,clamp(c0[1]+(help[1]-c0[1])*e,.8,FV_FW-.8)];},420,!hasLateFix(c));}

  /* unassigned stay-in blockers: check protection then leak to flat or help the edge */
  stayBlockers.forEach(a=>{if(usedBlocker.has(a))return;blkSet.add(a);const p0=fvAt(a.k,ts);
    if(/oRB/.test(a.key)&&!allBz.length&&!isSack&&!isScr&&tR-ts>rs(1050)){const side=Math.sign(p0[1]-refY)||1,tq=ts+rs(620),q1=fvAt(a.k,tq),F=[Q[0]+S.dir*3.5,clamp(Q[1]+side*9,3,FV_FW-3)],L=Math.hypot(F[0]-q1[0],F[1]-q1[1]),tF=Math.min(S.dur,tq+L/(6.5*K/1000));
      fvSplice(a,tq,tF,t=>{const f=clamp((t-tq)/Math.max(1,tF-tq),0,1),e=sm3(f);return [q1[0]+(F[0]-q1[0])*e,q1[1]+(F[1]-q1[1])*e];},0,true);return;}
    const side=Math.sign(p0[1]-refY)||1,P=plans.filter(x=>(x.j>=2?1:-1)===side||x.j===0||x.j===3).sort((x,y)=>(y.win?1:0)-(x.win?1:0)||y.r(tR)-x.r(tR))[0]||plans[0];
    fvSplice(a,ts,tR,t=>{const q=fvAt(QB.k,t),z=P.finalPos(t),e=sm3(clamp((t-ts)/rs(520),0,1)),dy=clamp(z[1]-q[1],-2.6,2.6);
      const want=[q[0]+S.dir*1.95+(z[0]-q[0])*.25,q[1]+dy*.5+side*1.25];return [p0[0]+(want[0]-p0[0])*e,clamp(p0[1]+(want[1]-p0[1])*e,.8,FV_FW-.8)];},450,!hasLateFix(a));});

  /* SACK: direct, violent, full-speed closing burst into contact (NEVER slow-motion crawling, teleporting, or orbiting around the QB!) */
  if(isSack){
    const Tm=S.tpl=S.tpl||{r:[],fb:0};Tm.k=plans.map(P=>P.move);
    const skA=sackA;
    if(skA){
      const dj=DL.indexOf(skA),role=dj<0?'lb':tw&&dj===loopJ?'loop':(dj===0||dj===3)?'edge':'inter',qp=fvActPl(S,QB),A_=k=>qp?av(qp,k):70,mobQ=clamp((A_('agi')*.4+A_('acc')*.3+A_('spd')*.3-48)/44,0,1);
      const tp=plibSack({role,dur:(tR-ts)*K/1000,mob:mobQ},R)||{id:'collapse_front',th:0,tm:620,drift:0,cross:false};
      const skPl=fvActPl(S,skA),vSack=fvTop(skPl)*.96*K/1000,tH=tR;
      const oldS=skA.k.slice(),qHit=fvAt(QB.k,tH);
      Tm.s=tp.id;Tm.tc=Math.round(tH*K);
      let T0,zStart;
      if(dj>=0&&plans[dj]&&plans[dj].win){
        /* winning DL: already fought OL cleanly up to tBreak, now drives STRAIGHT through qHit at full closing speed */
        T0=plans[dj].tBreak;
        zStart=fvAt(skA.k,T0);
      }else{
        /* blitzing LB/DB sacker: creep/read behind LOS, then explode straight at full sprint speed to arrive right at tH */
        const b0=fvAt(oldS,ts),creep=[b0[0]+S.dir*.35,clamp(b0[1]+(qHit[1]-b0[1])*.15,1.5,FV_FW-1.5)];
        const dS=Math.max(1.2,Math.hypot(qHit[0]-creep[0],qHit[1]-creep[1])-.45);
        const tSprint=clamp(dS/Math.max(1e-4,vSack*.88),rs(340),tH-ts-rs(110));
        T0=Math.max(ts+rs(100),tH-tSprint);
        zStart=creep;
        try{fvSplice(skA,ts,T0,t=>{const f=sm3(clamp((t-ts)/Math.max(1,T0-ts),0,1));return [b0[0]+(creep[0]-b0[0])*f,b0[1]+(creep[1]-b0[1])*f];},rs(80),false);}catch(e){softErr('fvSplice',e);}
      }
      const uImp=n2(qHit[0]-zStart[0],qHit[1]-zStart[1]),sd=Math.sign(zStart[1]-qHit[1])||1;
      const pHit=[qHit[0]-uImp[0]*.45,clamp(qHit[1]-uImp[1]*.45,.8,FV_FW-.8)];
      const closeD=Math.hypot(pHit[0]-zStart[0],pHit[1]-zStart[1]);
      const avgV=closeD/Math.max(1,tH-T0);
      const tEnd=Math.min(S.dur,tH+rs(420)),impDist=clamp(avgV*rs(420)*.58,.95,1.85);
      /* continuous straight-line acceleration into impact and momentum follow-through AFTER tH so the speed solver never pre-brakes */
      try{fvSplice(skA,T0,tEnd,t=>{
        if(t<=tH){const f=clamp((t-T0)/Math.max(1,tH-T0),0,1),e=Math.pow(f,1.06);return [zStart[0]+(pHit[0]-zStart[0])*e,clamp(zStart[1]+(pHit[1]-zStart[1])*e,.8,FV_FW-.8)];}
        const f=clamp((t-tH)/Math.max(1,tEnd-tH),0,1),go=f*(2-f)*impDist;
        return [pHit[0]+uImp[0]*go,clamp(pHit[1]+uImp[1]*go,.8,FV_FW-.8)];
      },rs(180),true);}catch(e){softErr('fvSplice',e);}
      if(!p.m.sf){const tQEnd=Math.min(S.dur,tH+rs(360));try{fvSplice(QB,tH,tQEnd,t=>{const f=clamp((t-tH)/Math.max(1,tQEnd-tH),0,1),go=f*(2-f)*(impDist*.58);return [qHit[0]+uImp[0]*go,clamp(qHit[1]+uImp[1]*go,1.2,FV_FW-1.2)];},0,true);}catch(e){softErr('fvSplice',e);}}
      {const P=plans.find(x=>x.d===skA);if(P)try{fvSplice(P.ol,T0,tEnd,t=>{const z=fvAt(skA.k,t),q=fvAt(QB.k,t),u=n2(q[0]-z[0],q[1]-z[1]),e=sm3(clamp((t-T0)/rs(240),0,1)),o=fvAt(P.ol.k,t),want=[z[0]-u[0]*.55-u[1]*.8*sd,z[1]-u[1]*.55+u[0]*.8*sd];return [o[0]+(want[0]-o[0])*e,clamp(o[1]+(want[1]-o[1])*e,.8,FV_FW-.8)];},rs(240),true);}catch(e){softErr('fvSplice',e);}}
    }
  }

  if(w>=0)(S.anch=S.anch||[]).push([plans[w].d,tR]);if(winBzPlan)(S.anch=S.anch||[]).push([winBzPlan.bzA,tR]);
  return S;}
/* a sack the passer shakes off: a rusher closes at full sprint speed, gets a hand on him, the passer slips out, and the rusher recovers into pursuit */
function fvEscape(S,g,i,ko){const p=ko?null:g.plays[i];if(!p||!p.m||!p.m.scr||!/shakes off/i.test(p.txt||'')||S.bad)return S;
  const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*9137+i*11+5),by=k=>S.act.find(a=>a.key.slice(1)===k),QB=by('oQB'),B=S.ball||[],th=B.find(b=>b.sp==='thr');if(!QB||th)return S;
  const hq=B.find(b=>b.k==='h'&&b.a===QB&&b.mute),DL=[0,1,2,3].map(j=>by('dL'+j)).filter(Boolean);if(!hq||!DL.length)return S;
  const tR=hq.t1-280,Tm=S.tpl=S.tpl||{r:[],fb:0},sm3=f=>f<=0?0:f>=1?1:f*f*(3-2*f);
  let skA=null,bd=1e9;{const qq=fvAt(QB.k,tR-rs(260));DL.forEach(d=>{const z=fvAt(d.k,tR-rs(260)),dd=Math.hypot(z[0]-qq[0],z[1]-qq[1]);if(dd<bd){bd=dd;skA=d;}});}
  if(skA){
    const pl=fvActPl(S,skA),vRush=fvTop(pl)*.96*K/1000,sdr=S.dir,tH=tR+rs(60);
    const oldS=skA.k.slice(),Qa=t=>fvAt(QB.k,t);
    const distEst=Math.hypot(fvAt(oldS,tR-rs(450))[0]-Qa(tH)[0],fvAt(oldS,tR-rs(450))[1]-Qa(tH)[1]);
    const tm=clamp(distEst/Math.max(1e-4,vRush*.82),rs(320),rs(600)),T0=tH-tm;
    const z0=fvAt(oldS,T0),Q0=Qa(T0),side=Math.sign(z0[1]-Q0[1])||(R()<.5?-1:1),sd=side;Tm.s='shed';Tm.tc=Math.round(tH*K);
    const t0=tH-rs(150),t1=tH+rs(380),away=-sd;
    try{fvSplice(QB,t0,t1,t=>{const q=fvAt(QB.k,t),f=clamp((t-t0)/(t1-t0),0,1);return [q[0],clamp(q[1]+away*1.15*sm3(f),1.2,FV_FW-1.2)];},0,true);}catch(e){softErr('fvSplice',e);}
    const Qn=t=>fvAt(QB.k,t),Qs0=Qn(T0),a0=Math.atan2((z0[1]-Qs0[1])*sd,(z0[0]-Qs0[0])*sdr),r0=Math.min(9,Math.hypot(z0[0]-Qs0[0],z0[1]-Qs0[1]));
    const off=(ang,r)=>[sdr*Math.cos(ang)*r,sd*Math.sin(ang)*r],rEnd=.72,tEnd=Math.min(S.dur,tH+rs(460));
    const fnA=t=>{const f=clamp((t-T0)/Math.max(1,tH-T0),0,1),q=Qn(t),r=r0+(rEnd-r0)*Math.pow(f,1.08),o=off(a0,r);return [q[0]+o[0],q[1]+o[1]];};
    const pHit=fnA(tH),pPre=fnA(tH-rs(60)),uStum=(()=>{const dx=pHit[0]-pPre[0],dy=pHit[1]-pPre[1],n=Math.hypot(dx,dy)||1;return [dx/n,dy/n];})();
    try{fvSplice(skA,T0,tEnd,t=>{let z;if(t<=tH)z=fnA(t);else{const f=clamp((t-tH)/Math.max(1,tEnd-tH),0,1),go=f*(2-f)*1.8;z=[pHit[0]+uStum[0]*go,pHit[1]+uStum[1]*go];}return [z[0],clamp(z[1],.8,FV_FW-.8)];},rs(360),false);}catch(e){softErr('fvSplice',e);}
  }
  return S;}
/* ---- pass defense: the help that is not a man on a man ----
   A safety plays the deepest man he can see from over the top (a cushion behind him, shaded between his own landmark and the man),
   and a linebacker whose zone a crossing route runs through gets underneath it. Both work from where the receivers were a reaction
   ago, with their own legs: nobody knows where the ball is going. The cushion is the template: a safety beaten by the route the
   game completes is trailing it instead */
function fvHelp(S,g,i,ko){const p=ko?null:g.plays[i];if(!p||S.bad)return S;const B=S.ball||[],sn=B.find(b=>b.sp==='snap'),th=B.find(b=>b.sp==='thr');if(!sn||!th||!th.B)return S;
  const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*4409+i*13),ts=sn.t1,t0=th.t0,t1=th.t1,E=th.B,dir=S.dir,nx=B[B.indexOf(th)+1],caught=!!(nx&&nx.k==='h'&&nx.a.tm===S.ot),Tm=S.tpl=S.tpl||{r:[],fb:0};Tm.h=Tm.h||[];
  const busy=new Set(S.cvd||[]);(S.fx||[]).forEach(f=>f.a&&busy.add(f.a));B.forEach(b=>{if(b.k==='h'&&b.a)busy.add(b.a);});if(nx&&nx.k==='h')busy.add(nx.a);if(S.bzA)busy.add(S.bzA);(S.bzX||[]).forEach(x=>busy.add(x));
  const dfs=S.act.filter(a=>a.tm!==S.ot&&!busy.has(a)),rcv=S.act.filter(a=>a.tm===S.ot&&/^(oW|oTE|oRB)/.test(a.key.slice(1)));
  const dep=(q)=>(q[0]-S.P0)*dir,fr=r=>r[0]+(r[1]-r[0])*R();
  /* the defender nearest the catch keeps his own break to it */
  let near=null,nd=1e9;S.act.filter(a=>a.tm!==S.ot).forEach(a=>{const z=fvAt(a.k,t1),d=Math.hypot(z[0]-E[0],z[1]-E[1]);if(d<nd){nd=d;near=a;}});
  const tB=t0+rs(100);
  const chase=(a,tA,wantAt,tau)=>{const pl=fvActPl(S,a),vmax=fvTop(pl)*.9*K/1000,amx=fvAcc(pl)*.6*K*K/1e6,dt=20,p0=fvAt(a.k,tA),p1=fvAt(a.k,tA-60);
    let px=p0[0],py=p0[1],vx=(p0[0]-p1[0])/60,vy=(p0[1]-p1[1])/60;const pts=[];
    for(let t=tA;t<=tB;t+=dt){const w=wantAt(Math.max(ts,t-tau)),dx=w[0]-px,dy=w[1]-py;let wx=dx/rs(380),wy=dy/rs(380);const n=Math.hypot(wx,wy);if(n>vmax){wx*=vmax/n;wy*=vmax/n;}
      let ax=wx-vx,ay=wy-vy;const an=Math.hypot(ax,ay),lim=amx*dt;if(an>lim){ax*=lim/an;ay*=lim/an;}vx+=ax;vy+=ay;px+=vx*dt;py=clamp(py+vy*dt,.8,FV_FW-.8);pts.push([t,px,py]);}
    return t=>{if(!pts.length)return fvAt(a.k,t);const j=clamp(Math.floor((t-tA)/dt),0,pts.length-1),q=pts[j],q2=pts[Math.min(pts.length-1,j+1)],f=clamp((t-q[0])/dt,0,1);return [q[1]+(q2[1]-q[1])*f,q[2]+(q2[2]-q[2])*f];};};
  const apply=(a,tA,fn)=>{try{fvSplice(a,tA,tB,t=>{const q=fn(t),old=fvAt(a.k,t),e=clamp((t-tA)/rs(300),0,1);return [old[0]+(q[0]-old[0])*e,old[1]+(q[1]-old[1])*e];},rs(350),false);(S.cvd=S.cvd||new Set()).add(a);}catch(e){softErr('fvSplice',e);}};
  /* safeties */
  const deepest=rcv.map(a=>({a,d:dep(fvAt(a.k,t0))})).sort((x,y)=>y.d-x.d);
  dfs.filter(a=>/^dS/.test(a.key.slice(1))&&a!==near).forEach(a=>{const pl=fvActPl(S,a),z0=fvAt(a.k,ts),side=deepest.filter(r=>r.d>=11&&Math.abs(fvAt(r.a.k,t0)[1]-z0[1])<15).sort((x,y)=>y.d-x.d)[0];
    const c={role:'S',deep:!!side||dep(E)>=16};const T=PLIB.cover.find(x=>x.id==='safety_over_top');if(!c.deep||!T.ok(c)||!side)return;
    const r=side.a,beaten=caught&&nx.a===r&&dep(E)>=20,cu=beaten?fr(T.beat):fr(T.cush)+(fvActPl(S,a)?(av(pl,'zcv')-70)*.02:0),tau=rs(fvRead(pl)*1000*.9),tA=ts+rs(450);
    if(tB-tA<rs(700)||dep(z0)<8)return;const lm=[z0[0],z0[1]],oK=a.k.slice();
    /* a safety who is already over the top of the man all the way keeps his own route; one who would be caught underneath him gets back over */
    let worst=1e9;for(let t=tA;t<=tB;t+=rs(100))worst=Math.min(worst,dep(fvAt(oK,t))-(dep(fvAt(r.k,t-tau))+cu));if(worst>-.3)return;
    const fn=chase(a,tA,tt=>{const q=fvAt(r.k,tt),o=fvAt(oK,tt),dd=Math.max(dep(q)+cu,dep(o));return [S.P0+dir*dd,lm[1]+(q[1]-lm[1])*.55];},tau);apply(a,tA,fn);Tm.h.push(beaten?'safety_beaten':'safety_over_top');});
  /* linebackers: a crossing route through the zone */
  dfs.filter(a=>/^dB/.test(a.key.slice(1))).forEach(a=>{const pl=fvActPl(S,a);let best=null,bd=1e9;
    for(const r of rcv){const p0=fvAt(r.k,ts+rs(500)),p1=fvAt(r.k,t0),lat=Math.abs(p1[1]-p0[1]),d1=dep(p1);if(lat<5||d1>14||d1<0)continue;
      let dm=1e9;for(let t=ts+rs(500);t<=t0;t+=rs(100)){const q=fvAt(r.k,t),zl=fvAt(a.k,t),d=Math.hypot(q[0]-zl[0],q[1]-zl[1]);if(d<dm)dm=d;}   /* (against the man's own drop, not where he lined up: the route comes to him in his zone) */if(dm<bd){bd=dm;best=r;}}
    const c={role:'LB',cross:!!best&&bd<6.5},T=PLIB.cover.find(x=>x.id==='lb_cross_undercut');if(!T.ok(c))return;
    const under=fr(T.under),lead=fr(T.lead),tau=rs(fvRead(pl)*1000*.9),tA=ts+rs(500);if(tB-tA<rs(600))return;
    const fn=chase(a,tA,tt=>{const q=fvAt(best.k,tt),q2=fvAt(best.k,tt-100/K),vy=(q[1]-q2[1])/(100/K),sg=Math.sign(vy)||0;return [q[0]-dir*under,q[1]+sg*lead];},tau);apply(a,tA,fn);Tm.h.push('lb_cross_undercut');});
  return S;}
/* man coverage as a contest. Each corner (and the nickel on the slot, a linebacker on the tight end) plays his man: he
   gives the cushion he lined up with and takes an inside shade, and he mirrors the receiver, but he can only react to
   what he has seen. He chases where the receiver was a moment ago (his reaction time from his coverage and recognition
   ratings, made longer by a good route runner's breaks) with his own speed and acceleration. So a receiver who plants
   and breaks gains a step, and the defender closes it again as fast as his legs allow: separation is won and lost on
   the field, rating against rating. Up to the moment the ball comes out */
function fvManCover(S,g,i,ko){const p=ko?null:g.plays[i];if(!p)return S;const B=S.ball,sn=B.find(b=>b.sp==='snap'),th=B.find(b=>b.sp==='thr');if(!sn)return S;
  const sackish=!th&&(p.type==='sack'||(p.m&&p.m.scr));if(!th&&!sackish)return S;
  const K=FV_RTK,rs=ms=>ms/K,by=k=>S.act.find(a=>a.key.slice(1)===k),ts=sn.t1,tEnd=th?th.t0+rs(150):Math.min(S.dur,ts+rs(2600)),R=seeded(g.id*6151+i*17);
  const hit=new Set((S.fx||[]).filter(f=>f.a).map(f=>f.a)),holds=new Set(B.filter(b=>b.k==='h').map(b=>b.a));
  const pairs=[['oW0','dC0'],['oW1','dC1'],['oW2','dN']].map(([o,d])=>[by(o),by(d)]);
  {const te=by('oTE');if(te){const lbs=['dB0','dB1'].map(by).filter(Boolean).sort((x,y)=>{const a=fvAt(x.k,ts),b=fvAt(y.k,ts),q=fvAt(te.k,ts);return Math.hypot(a[0]-q[0],a[1]-q[1])-Math.hypot(b[0]-q[0],b[1]-q[1]);});if(lbs[0])pairs.push([te,lbs[0]]);}}
  const mid=FV_FW/2,dt=20;
  const feG=p.fe&&p.fe.g;
  pairs.forEach((pr,pi)=>pr.push(pi));
  for(const [rc,d,pi] of pairs){if(!rc||!d||d===S.bzA||d===S.sackA||(S.bzX||[]).includes(d)||holds.has(d))continue;
    const sepT=feG&&feG[pi]!=null?clamp(.8+1.1*Math.max(0,feG[pi]+.9),.8,4.4):null;   /* (field engine) how open his battle left the receiver when the ball comes out */
    if(hit.has(d)&&(S.fx||[]).some(f=>f.a===d&&f.t<tEnd+rs(1400)))continue;   /* the man who makes the tackle keeps his path to it */
    const r0=fvAt(rc.k,ts),r1=fvAt(rc.k,tEnd);if(Math.hypot(r1[0]-r0[0],r1[1]-r0[1])<3)continue;   /* not running a route */
    const dP=fvActPl(S,d),rP=fvActPl(S,rc),cov=dP?(dP.pos==='LB'?av(dP,'zcv')*.5+av(dP,'prc')*.5:av(dP,'mcv')*.6+av(dP,'prc')*.2+av(dP,'agi')*.2):65;
    const rte=rP?av(rP,'rte'):65,tau=clamp(.3-(cov-70)*.004+(rte-70)*.003,.14,.5)*(sepT!=null?clamp(.25+.6*(sepT-.8)/1.6,.15,1.6):1)*1000/K;   /* his reaction, in script time: from his ratings against the route runner's, and (field engine) how the battle went: the man who won it gets a defender who reads the break late */
    const vmax=fvTop(dP)*K/1000,amx=fvAcc(dP)*.6*K*K/1e6,d0=fvAt(d.k,ts);
    const cush0=Math.max(1,Math.abs(d0[0]-r0[0])),inside=Math.sign(mid-r0[1])||1,shade=.6+R()*.4;
    let pos=[d0[0],d0[1]],vel=[0,0];const pts=[];
    for(let t=ts,jj=0;t<=tEnd;t+=dt,jj++){const tS0=Math.max(ts,t-tau),sp0=fvAt(rc.k,tS0),sp1=fvAt(rc.k,Math.max(ts,tS0-40)),seen=[sp0[0]+(sp0[0]-sp1[0])/40*(t-tS0),sp0[1]+(sp0[1]-sp1[1])/40*(t-tS0)],   /* where he reads the receiver to be: his last seen run carried forward; a break fools him for a moment */prog=clamp((t-ts)/rs(1700),0,1),pe=th?clamp((t-ts)/Math.max(1,th.t0-ts),0,1):0,cush=sepT!=null?Math.max(.8,cush0+(sepT-cush0)*Math.pow(pe,.8)):Math.max(1.0,cush0*(1-prog*.85));
      const want=[seen[0]+S.dir*cush,seen[1]+inside*shade*(1-prog*.4)],dx=want[0]-pos[0],dy=want[1]-pos[1];
      /* he matches the run he reads (feed-forward) and corrects toward his spot on top of it, within his top speed */
      const rv=[(sp0[0]-sp1[0])/40,(sp0[1]-sp1[1])/40];let vw=[rv[0]+dx/rs(260),rv[1]+dy/rs(260)];{const n=Math.hypot(vw[0],vw[1]);if(n>vmax)vw=[vw[0]/n*vmax,vw[1]/n*vmax];}
      const ax=vw[0]-vel[0],ay=vw[1]-vel[1],an=Math.hypot(ax,ay),lim=amx*dt,f=an>lim?lim/an:1;vel=[vel[0]+ax*f,vel[1]+ay*f];
      pos=[pos[0]+vel[0]*dt,clamp(pos[1]+vel[1]*dt,.8,FV_FW-.8)];if(!(jj&1))pts.push([t,pos[0],pos[1]]);}
    if(pts.length<3)continue;const at=t=>{let j=0;while(j<pts.length-1&&pts[j+1][0]<=t)j++;const a=pts[j],b=pts[Math.min(pts.length-1,j+1)],f=b[0]>a[0]?clamp((t-a[0])/(b[0]-a[0]),0,1):0;return [a[1]+(b[1]-a[1])*f,a[2]+(b[2]-a[2])*f];};
    (S.cvd=S.cvd||new Set()).add(d);fvSplice(d,ts+rs(60),tEnd,t=>{const q=at(t),o=fvAt(d.k,t),e=clamp((t-ts)/rs(250),0,1);return [o[0]+(q[0]-o[0])*e,o[1]+(q[1]-o[1])*e];},400);}
  return S;}
/* coverage reacts to the throw: every defender near where the ball is going breaks on it once he reads it (a quarter of
   a second or so), at full speed: the man in coverage drives to the catch point (in time for a breakup or a pick, a step
   late on a completion, still closing on a throw that sails), the others rally to the ball */
function fvCover(S,g,i,ko){const p=ko?null:g.plays[i];if(!p)return S;const B=S.ball,j=B.findIndex(b=>b.sp==='thr');if(j<0)return S;const th=B[j],nx=B[j+1],E=th.B;if(!E)return S;
  const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*5501+i*3),t0=th.t0,t1=th.t1,caught=nx&&nx.k==='h',int=caught&&nx.a.tm!==S.ot,pbu=!!(p.m&&p.m.pbu);
  const hitAt=new Set((S.fx||[]).filter(f=>f.a&&f.t>t1-rs(250)&&f.t<t1+rs(2600)).map(f=>f.a));   /* the tackler's own path already takes him to the catch */
  const allHit0=new Set((S.fx||[]).filter(f=>f.a).map(f=>f.a)),defs=S.act.filter(a=>a.tm!==S.ot&&!/^dL/.test(a.key.slice(1))&&!(int&&nx.a===a)&&!hitAt.has(a)&&!allHit0.has(a));
  /* (field engine) the read, as the field had it: every receiver running a route has his defender as close as his battle
     left him when the ball comes out. The man the quarterback picked was the most open against how much he trusts him;
     the others show why he didn't go there */
  const feG=p.fe&&p.fe.g,feC=p.fe&&p.fe.c,ph=z=>1/(1+Math.exp(-1.7*z));
  if(feG&&S.feRc){const snapB=B.find(b=>b.sp==='snap'),ts0=snapB?snapB.t1:0,used=new Set(),dkeys=['dC0','dC1','dN'],byK=k=>S.act.find(a=>a.key.slice(1)===k);
    S.feRc.forEach((rc,ri)=>{if(!rc||feG[ri]==null||(nx&&nx.a===rc))return;const r0=fvAt(rc.k,ts0),r1=fvAt(rc.k,t0);if(Math.hypot(r1[0]-r0[0],r1[1]-r0[1])<2.5)return;   /* he stayed in to block */
      let d=ri<3?byK(dkeys[ri]):null;if(!d){const c=['dB0','dB1'].map(byK).filter(x=>x&&!used.has(x));d=c.sort((x,y)=>{const a1=fvAt(x.k,t0),b1=fvAt(y.k,t0);return Math.hypot(a1[0]-r1[0],a1[1]-r1[1])-Math.hypot(b1[0]-r1[0],b1[1]-r1[1]);})[0];}
      if(!d||used.has(d)||allHit0.has(d)||d===S.bzA||(S.bzX||[]).includes(d)||(int&&nx.a===d))return;used.add(d);
      const sep=clamp(.8+1.1*Math.max(0,feG[ri]+.9),.8,4.4)   /* never inside a body's width; the whole range of open-ness above it */,tA=t0-rs(650),tB2=t0+rs(160),old=d.k.slice(),reach=fvTop(fvActPl(S,d))*K/1000*(tB2-tA)*.55;
      const at=t=>{const q=fvAt(rc.k,t),o=fvAt(old,t),u=n2b(o[0]-q[0],o[1]-q[1]);return [q[0]+u[0]*sep,q[1]+u[1]*sep];};
      const z1=at(tB2),o1=fvAt(old,tB2),need=Math.hypot(z1[0]-o1[0],z1[1]-o1[1]),fr=need>reach?reach/need:1;   /* (a man who's well off him can only close part of the way) */
      fvSplice(d,tA,tB2,t=>{const o=fvAt(old,t),z=at(t),f=clamp((t-tA)/(tB2-tA)*1.6,0,1),e=f*f*(3-2*f)*fr;return [o[0]+(z[0]-o[0])*e,o[1]+(z[1]-o[1])*e];},500);});}
  const z0s=defs.map(a=>({a,z:fvAt(a.k,t0),d:0}));z0s.forEach(o=>o.d=Math.hypot(o.z[0]-E[0],o.z[1]-E[1]));z0s.sort((x,y)=>x.d-y.d);
  /* (field engine) the man on the receiver reads the throw as fast as his battle says: a quick break gets him there */
  const fq=feC?ph(feC[0]):null;
  z0s.forEach((o,k)=>{if(o.d>15)return;const a=o.a,pl=fvActPl(S,a),v=fvTop(pl)*K/1000*.93,primary=k===0,tr=t0+rs(primary&&fq!=null?150+fq*260:fvRead(pl)*1000*.8+R()*90),zr=fvAt(a.k,tr);   /* his own break speed; the others react as fast as they read it */
    const from=n2b(zr[0]-E[0],zr[1]-E[1]),gap=primary?(pbu||int?.15:caught?(fq!=null?.6+fq*.75:.75+R()*.35):(fq!=null?.8+fq*.7:1.1)):2.2+k*.7+R()*1.2;
    const G=[E[0]+from[0]*gap,E[1]+from[1]*gap],old=a.k.slice(),dist=Math.hypot(G[0]-zr[0],G[1]-zr[1]),tArr=tr+Math.max(rs(350),dist/v*1.45);
    /* he keeps the momentum he had and bends it onto the ball (no instant stop-and-go): weight on the catch point rises smoothly */
    fvSplice(a,tr,tArr,t=>{const q=fvAt(old,t),s2=clamp((t-tr)/(tArr-tr),0,1),w=s2*s2*(3-2*s2);return [q[0]+(G[0]-q[0])*w,q[1]+(G[1]-q[1])*w];},0,true);});
  return S;}
const n2b=(x,y)=>{const n=Math.hypot(x,y)||1;return [x/n,y/n];};
/* after the throw nobody just stands there: anyone with nothing scripted after the release (a back who's done blocking,
   a receiver whose route is over, a linebacker or safety far from the ball) turns and works toward where it's going, at
   a jog for the far ones and quicker for the near ones, until the ball is dead */
function fvFlow(S,g,i,ko){const B=S.ball||[],th=B.find(b=>b.sp==='thr');
  /* on a handoff the quarterback carries out his fake: a bootleg away from the run, eyes downfield, then pulls up */
  if(!th&&!S.noFake){const hq=B.findIndex((b,j)=>b.k==='h'&&b.a&&/^oQB/.test(b.a.key.slice(1))&&B[j+1]&&B[j+1].k==='h'&&B[j+1].a!==b.a&&B[j+1].a.tm===b.a.tm);
    if(hq>=0){const QB=B[hq].a,K=FV_RTK,rs=ms=>ms/K,tH=Math.min(S.dur-rs(500),B[hq].t1+rs(520)),c=B[hq+1].a,p0=fvAt(QB.k,tH),p1=fvAt(QB.k,S.dur);   /* (from where his handoff footwork ends) */
      if(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])<1.6&&S.dur-tH>rs(450)){const ce=fvAt(c.k,Math.min(S.dur,tH+rs(500))),sd=-(Math.sign(ce[1]-p0[1])||1),R=seeded(g.id*313+i),L=5+R()*3,tB=Math.min(S.dur,tH+rs(1100+R()*300));
        fvSplice(QB,tH,tB,t=>{const f=clamp((t-tH)/(tB-tH),0,1),e=f*f*(2-f)*(1-f)+(f*f*(3-2*f))*f;return [p0[0]-S.dir*1.2*e,p0[1]+sd*L*e];},0,true);
        /* ...then he turns to watch the run and drifts after it */const qE=fvAt(QB.k,tB),cE=fvAt(c.k,S.dur),u=n2b(cE[0]-qE[0],cE[1]-qE[1]),L2=Math.min(5,Math.hypot(cE[0]-qE[0],cE[1]-qE[1])*.25);if(S.dur-tB>rs(300))fvSplice(QB,tB,S.dur,t=>{const f=clamp((t-tB)/(S.dur-tB),0,1),e=f*(2-f);return [qE[0]+u[0]*L2*e,qE[1]+u[1]*L2*e];},0,true);}}
    return S;}
  if(!th||!th.B)return S;const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*7717+i*5),E=th.B,t0=th.t0+rs(250),tEnd=S.dur;
  const busy=new Set();(S.fx||[]).forEach(f=>f.a&&busy.add(f.a));B.forEach(b=>{[b.a,b.from,b.to].forEach(x=>x&&busy.add(x));});
  {const QB=S.act.find(a=>/^oQB/.test(a.key.slice(1)));if(QB&&!B.some(b=>b.k==='h'&&b.a===QB&&b.t0>th.t0)){const q0=fvAt(QB.k,t0),q1=fvAt(QB.k,tEnd);if(Math.hypot(q1[0]-q0[0],q1[1]-q0[1])<1.5){const u=n2b(E[0]-q0[0],E[1]-q0[1]),L=Math.min(6,Math.hypot(E[0]-q0[0],E[1]-q0[1])*.3),tA=t0+rs(150),tB=Math.min(tEnd,tA+L/(4.5*K/1000));
      if(tB-tA>rs(250))fvSplice(QB,tA,tB,t=>{const f=clamp((t-tA)/(tB-tA),0,1),e=f*f*(3-2*f);return [q0[0]+u[0]*L*e,q0[1]+u[1]*L*e];},0,true);}}}   /* the passer follows his throw */
  for(const a of S.act){if(busy.has(a)||/^oQB/.test(a.key.slice(1)))continue;const big=/^(dL|oL)/.test(a.key.slice(1)),p0=fvAt(a.k,t0+(big?rs(250):0)),p1=fvAt(a.k,tEnd);if(Math.hypot(p1[0]-p0[0],p1[1]-p0[1])>1.2)continue;
    const d=Math.hypot(E[0]-p0[0],E[1]-p0[1]);if(d<2)continue;const vr=(big?(d>12?4.6:5.2):(d>18?5.2:d>9?6.8:7.8))*K/1000,stopAt=1.6+d*.18+R()*1.5,run=Math.max(0,d-stopAt),tA=t0+rs(120+R()*220),tB=Math.min(tEnd,tA+run/vr);
    if(tB-tA<rs(250))continue;const u=n2b(E[0]-p0[0],E[1]-p0[1]);
    const q=fvAt(a.k,tA);fvSplice(a,tA,tB,t=>{const f=clamp((t-tA)/(tB-tA),0,1),e=f*f*(3-2*f);return [q[0]+u[0]*run*e,q[1]+u[1]*run*e];},0,true);}
  return S;}
/* PURSUIT ROLES. Defenders do not all run at the runner. Each takes a job from where he stands against the runner's line and the sideline:
   the one outside him and level or ahead is the FORCE man (he keeps the outside shoulder, so the runner cannot get around the edge and is
   made to cut inside); the one behind or inside is the BACKSIDE man (he runs the line the runner would cut back to, a step behind it, so a
   cutback finds him); the rest FILL (they take the angle to where the runner will be). The jobs come from the geometry and are kept from one
   moment to the next (a man changes his job only when the runner's cut has really changed where he stands), so nobody flip-flops.
   o: [{a, pos, role}] (pos in yards); c: the runner's position; cu: his heading (unit); returns nothing, sets o.role. */
function fvRoles(os,c,cu){
  const so=c[1]>FV_FW/2?1:-1;let n=[-cu[1],cu[0]];{const z=[0,so],pz=z[0]*cu[0]+z[1]*cu[1];let w=[z[0]-cu[0]*pz,z[1]-cu[1]*pz];const wn=Math.hypot(w[0],w[1]);n=wn>.3?[w[0]/wn,w[1]/wn]:(n[1]*so>=0?n:[-n[0],-n[1]]);}
  const L=[];for(const o of os){const rx=o.pos[0]-c[0],ry=o.pos[1]-c[1],d=Math.hypot(rx,ry);o.d=d;o.ahead=rx*cu[0]+ry*cu[1];o.lat=rx*n[0]+ry*n[1];if(d<30)L.push(o);}
  o_nOut=n;
  /* keep a job while it still fits: force needs to be outside and not far behind; backside needs to be inside or behind */
  for(const o of L){if(o.role==='force'&&!(o.lat>-1.2&&o.ahead>-5))o.role=null;if(o.role==='back'&&!(o.ahead<4||o.lat<1.2))o.role=null;}
  let fo=L.find(o=>o.role==='force');
  if(!fo){let best=null;for(const o of L){if(o.role==='back')continue;if(o.ahead>-3.5&&o.lat>-.2&&o.d>2.5){if(!best||o.lat>best.lat)best=o;}}if(best){best.role='force';fo=best;}}
  let bk=L.find(o=>o.role==='back');
  if(!bk&&L.length>=3){let best=null;for(const o of L){if(o===fo||o.d<3)continue;if(o.ahead<2&&o.lat<1){const sc=o.lat+o.ahead*.3;if(!best||sc<best.sc){best=o;best.sc=sc;}}}if(best){best.role='back';}}
  for(const o of L){if(o.role!=='force'&&o.role!=='back')o.role='fill';}
  return n;}
let o_nOut=[0,1];   /* the last fvRoles call's outward normal: fvPursue's force and backside men offset along it */
/* the field around the ball carrier, as a little simulation: defenders who aren't already part of the tackle pursue on
   an angle; his teammates go and block them (get between the defender and the ball, engage, ride him) until the
   defender sheds and resumes the chase; nobody is left standing around */
function fvPursue(S,g,i,ko){
  if(S.kret||S.fumT!=null)return S;   /* (a fumble's recovery and return are scripted from the strip on: a chase simulated to the whistle would overwrite them) */   /* (a constructed kickoff return already has every man's run) */
  const B=S.ball||[],R=seeded(g.id*4441+i*13+(ko||0)),kickT=(B.find(b=>b.k==='a'&&b.sp==='boot')||{t0:-1}).t0,hitters=new Set((S.fx||[]).filter(f=>f.a&&Math.abs(f.t-kickT)>1).map(f=>f.a));   /* (a kick isn't a tackle) */
  const seg=B.find((b,j)=>b.k==='h'&&!b.mute&&!b.quiet&&!b.down&&b.a&&b.t1-b.t0>250&&!(b.gold&&B[j-1]&&B[j-1].k==='h'&&B[j-1].a===b.a));if(!seg)return S;
  /* a kick return starts when the ball is kicked: the return team sets up its blocks and the coverage runs its lanes
     while the ball is in the air, not after the catch */
  const jS=B.indexOf(seg),kseg=seg.gold&&B[jS-1]&&B[jS-1].k==='a'&&B[jS-1].sp==='boot'?(B.slice(0,jS).reverse().find(b=>b.k==='a'&&b.sp==='boot'&&b.from)||B[jS-1]):null,ret=!!kseg;
  const car=seg.a,tA=ret?kseg.t0+300/FV_RTK:seg.t0,end=B.find(b=>b.k==='h'&&b.t0>=seg.t1-1&&b!==seg&&(b.down||b.gold)),tB=end?end.t0:seg.t1;if(tB-tA<250)return S;
  const party=/TOUCHDOWN/i.test((g.plays[i]||{}).txt||'')&&!!end&&end.gold,stopT=party?tB+500:tB+400,cp0=t=>fvAt(car.k,Math.min(t,tB+400));
  /* a change of possession (an interception or a fumble taken the other way) turns the play into a return: the man with the
     ball is now a runner reading the field, the team that lost it is now chasing, the team that took it now blocks */
  const tov=car.tm!==S.ot,steer=ret||tov,lanes=ret||tov,E=cp0(tB),tC=seg.t0,carP=fvActPl(S,car),cV=fvTop(carP)*FV_RTK/1000*.95,cA=fvAcc(carP)*.6*FV_RTK*FV_RTK/1e6;
  const oobTxt=/out of bounds|safety/i.test((g.plays[i]||{}).txt||'');
  const midSteer=!steer&&!ret&&Math.hypot(E[0]-cp0(tC)[0],E[1]-cp0(tC)[1])>=4.5&&tB-tC>220;
  const C={pos:cp0(tC),vel:[0,0],on:false,evY:0,evV:0},cpts=[];const freeY=(steer||midSteer)&&!S.oobRet&&!oobTxt;
  const cp=t=>(steer||midSteer)&&C.on&&t>=tC?C.pos:cp0(t);
  const role=a=>{const k=a.key.slice(1);return /^(oL|dL|fL|pL)/.test(k)?'big':/^(dB|qM|qJ|qR|gE|oTE)/.test(k)?'mid':'fast';};
  const ag=S.act.filter(a=>a!==car&&!hitters.has(a)&&!(/^oQB/.test(a.key.slice(1))&&a.tm===car.tm)).map(a=>{   /* (a quarterback whose pass was picked off chases too) */const def=a.tm!==car.tm,rl=role(a);
      const pl=fvActPl(S,a),rd=fvRead(pl)*1000/FV_RTK;   /* he reacts as fast as he reads it */
      const isQbScr=/^oQB/.test(car.key.slice(1));
      const t0=ret?tA+R()*160:tov&&def?tA+rd*.85+R()*120:Math.max(tA+(def?(rl==='big'?(isQbScr?60+rd*.4+R()*100:420+rd+R()*300):rd*.6+R()*180):(rl==='big'?400+R()*400:150+R()*250)),rl==='big'&&S.feLineEnd?S.feLineEnd:0);   /* (field engine) the line finishes its fights first; on a QB scramble DL react immediately */const p0=fvAt(a.k,t0),q=fvAt(a.k,t0-60);
      return {a,def,t0,pos:p0,vel:[(p0[0]-q[0])/60,(p0[1]-q[1])/60],vmax:fvTop(pl)*FV_RTK/1000*(def?(.96+R()*.05):(.91+R()*.06)),amx:fvAcc(pl)*.68*FV_RTK*FV_RTK/1e6,str:pl?av(pl,'str'):70,blk:pl?(av(pl,'rbk')*.5+av(pl,'str')*.3+av(pl,'awr')*.2):65,shd:pl?(av(pl,'bsh')*.6+av(pl,'str')*.4):65,pur:pl?av(pl,'pur'):65,tgt:null,eng:null,shed:0,pts:[],on:false,off:(R()-.5)*6};});
  const dfs=ag.filter(o=>o.def),mts=ag.filter(o=>!o.def);   /* about 12 yd/s² of real acceleration, more to slow down */
  if(lanes){/* every return blocker has a man: the coverage player in his lane (matched across the field), and every
       coverage player keeps his lane until he's close enough to squeeze on the returner */
    const c0=cp(tA),yOf=o=>fvAt(o.a.k,tA)[1],cs=dfs.slice().sort((x,y)=>yOf(x)-yOf(y)),bs=mts.slice().sort((x,y)=>yOf(x)-yOf(y)),used=new Set();
    bs.forEach(m=>{let best=null,bd=1e9;for(const d of cs){if(used.has(d))continue;const dd=Math.abs(yOf(d)-yOf(m));if(dd<bd){bd=dd;best=d;}}if(!best)best=cs.slice().sort((x,y)=>Math.abs(yOf(x)-yOf(m))-Math.abs(yOf(y)-yOf(m)))[0];if(best){used.add(best);m.asg=best;}});
    if(ret)dfs.forEach(d=>{d.lane=(yOf(d)-c0[1])*.75;});}   /* (coverage lanes on kicks only; after a turnover they just chase) */
  for(let t=tA,jj=0;t<=stopT;t+=40,jj++){
    if(steer&&t>=tC&&t<=tB){if(!C.on){C.on=true;C.pos=cp0(tC);const q=cp0(tC+40);C.vel=[(q[0]-C.pos[0])/40,(q[1]-C.pos[1])/40];}
      /* the runner: he heads for where his run ends (the end zone, on a touchdown), at the pace that gets him there, and
         bends away from the men closing on him, most of all the ones in front; a lane opens where they aren't */
      const rem=Math.max(40,tB-t);let wx,wy;
      if(freeY){/* the engine has fixed only how FAR he gets, not where across the field: he runs as fast as he can, with
         the forward speed that gets him to that yard line, north and south unless a man takes his lane away, then cutting to wherever the field is open, reading
         every chaser (where he is and where he's heading), staying off the sideline, not flip-flopping */
        /* (after a turnover) the script's end point E is the lane he was sent to: attack north-south at full speed in his
           true return direction (dirC), bending smoothly away from unblocked pursuit without ever slowing or drifting sideways */
        const dirC=car.tm===S.ot?S.dir:-S.dir,vfMag=clamp((E[0]-C.pos[0])*dirC/rem*1.04,-cV*.25,cV),vf=vfMag*dirC;
        const lat=Math.min(Math.sqrt(Math.max(0,cV*cV-vf*vf)),tov?cV*.46:cV),laneY=tov?E[1]:null,sm=tov?1.8:2.2;let best=0,bc=1e9;
        for(let q=-4;q<=4;q++){const vy=lat*q/4;let cost=.08*Math.abs(q)/4+.2*Math.abs(vy-C.vel[1])/(cV||1);
          for(const h of [160,360,620]){const px=C.pos[0]+vf*h,py=C.pos[1]+vy*h;if(py<sm)cost+=(sm-py)*.55;if(py>FV_FW-sm)cost+=(py-FV_FW+sm)*.55;
            if(laneY!=null&&h===620)cost+=.35*Math.min(1.5,Math.abs(py-laneY)/8);
            for(const o of dfs){if(!o.on||o.dive!=null&&t-o.dive<600)continue;const blocked=o.eng&&o.shed<=0,ox=o.pos[0]+o.vel[0]*h*.6,oy=o.pos[1]+o.vel[1]*h*.6,
              reach=o.vmax*h*.3,d=Math.max(0,Math.hypot(px-ox,py-oy)-reach);cost+=(blocked?.25:1)*Math.exp(-d/1.8)*(h===160?1.4:h===360?1:.6);}}
          if(cost<bc){bc=cost;best=vy;}}
        wx=vf;wy=best;}
      else{const dx=E[0]-C.pos[0],dy=E[1]-C.pos[1],dist=Math.hypot(dx,dy),spd=Math.min(cV,dist/rem*1.06+.002),gx=dx/(dist||1),gy=dy/(dist||1);
      let rx=0,ry=0;for(const o of dfs){if(!o.on||o.dive!=null&&t-o.dive<600)continue;const ox=C.pos[0]-o.pos[0],oy=C.pos[1]-o.pos[1],d=Math.hypot(ox,oy);if(d>7||d<1e-3)continue;const front=(-ox*gx-oy*gy)/d,wgt=(7-d)/7*(front>0?1.4:.5);rx+=ox/d*wgt;ry+=oy/d*wgt;}
      const near=Math.min(1,dist/6);wx=gx+rx*.9*near;wy=gy+ry*.9*near;const wn=Math.hypot(wx,wy)||1;wx=wx/wn*spd;wy=wy/wn*spd;}
      const ax=wx-C.vel[0],ay=wy-C.vel[1],an=Math.hypot(ax,ay),lim=cA*40*1.6,f=an>lim?lim/an:1;C.vel=[C.vel[0]+ax*f,C.vel[1]+ay*f];
      C.pos=[clamp(C.pos[0]+C.vel[0]*40,-10.3,110.3),clamp(C.pos[1]+C.vel[1]*40,.6,FV_FW-.6)];if(jj%2===0)cpts.push([t+40,C.pos[0],C.pos[1]]);}
    else if(midSteer&&t>=tC&&t<=tB){
      /* open-field evasion on normal runs, scrambles, and YAC: keeps full forward speed on the scripted yardline while smoothly bending laterally away from unblocked defenders in front */
      const base=cp0(t),b2=cp0(Math.min(t+120,tB)),bdir=[b2[0]-base[0],b2[1]-base[1]],bn=Math.hypot(bdir[0],bdir[1])||1,ux=bdir[0]/bn,uy=bdir[1]/bn;
      if(!C.on){C.on=true;C.pos=base.slice();C.vel=[(b2[0]-base[0])/120,(b2[1]-base[1])/120];}
      let push=0;
      if(t<tB-180&&t>tC+100){
        for(const o of dfs){if(!o.on||(o.eng&&o.shed<=0)||(o.dive!=null&&t-o.dive<650))continue;
          const ox=o.pos[0]+o.vel[0]*120,oy=o.pos[1]+o.vel[1]*120,dx=ox-C.pos[0],dy=oy-C.pos[1],d=Math.hypot(dx,dy);
          if(d>5.4||d<.15)continue;
          const ahead=(dx*ux+dy*uy)/d;if(ahead<-.25)continue;
          const away=Math.abs(dy)>.35?-Math.sign(dy):(C.pos[1]>FV_FW/2?-1:1);
          push+=away*((5.4-d)/5.4)*(ahead>.3?1.5:.75);}}
      const yCur=base[1]+C.evY;
      if(yCur<2.6)push+=(2.6-yCur)*.9;if(yCur>FV_FW-2.6)push-=(yCur-(FV_FW-2.6))*.9;
      const tailFade=oobTxt?clamp((tB-t)/260,0,1):1;
      const wantY=clamp(C.evY+clamp(push,-1.8,1.8)*1.35,-3.6,3.6)*tailFade;
      const wyV=clamp((wantY-C.evY)/220,-cV*.52,cV*.52),dv=wyV-C.evV,limV=cA*40*1.4;
      C.evV+=clamp(dv,-limV,limV);C.evY=clamp(C.evY+C.evV*40,-3.6,3.6)*tailFade;
      const ny=clamp(base[1]+C.evY,1.2,FV_FW-1.2);
      C.vel=[(base[0]-C.pos[0])/40,(ny-C.pos[1])/40];C.pos=[base[0],ny];
      if(jj%2===0)cpts.push([t+40,C.pos[0],C.pos[1]]);}
    const c=cp(t),c2=(steer||midSteer)&&C.on&&t>=tC&&t<=tB?[C.pos[0]+C.vel[0]*120,C.pos[1]+C.vel[1]*120]:cp(t+120),cv=[(c2[0]-c[0])/120,(c2[1]-c[1])/120],post=t>tB,pf=post?Math.max(0,1-(t-tB)/(stopT-tB)):1;
    for(const o of ag){if(!o.on&&t>=o.t0){o.on=true;o.pos=fvAt(o.a.k,t);}}
    if(FV_PST&&!ret&&!steer&&jj%3===0&&t<tB-120){const cn=Math.hypot(cv[0],cv[1]),cu=cn>2e-4?[cv[0]/cn,cv[1]/cn]:[car.tm===S.ot?S.dir:-S.dir,0];fvRoles(dfs.filter(o=>o.on&&!o.eng&&!(o.dive!=null&&t-o.dive<650)),c,cu);}
    /* blockers pick up the nearest free defender between them and the ball */
    for(const m of mts){if(!m.on)continue;if(m.tgt&&(m.tgt.shed>0||!m.tgt.on))m.tgt=null;
      if(!m.tgt&&lanes&&m.asg&&m.asg.on&&m.asg.shed<=0&&!(m.asg.eng&&m.asg.eng!==m))m.tgt=m.asg;
      if(!m.tgt){let best=null,bd=lanes?14:9;for(const d of dfs){if(!d.on||d.eng||d.shed>0)continue;const dd=Math.hypot(d.pos[0]-m.pos[0],d.pos[1]-m.pos[1]),dc=Math.hypot(d.pos[0]-c[0],d.pos[1]-c[1]);if(dd<bd&&dc<(lanes?40:14)){bd=dd;best=d;}}if(best){m.tgt=best;}}}
    for(const o of ag){if(!o.on)continue;let want;
      if(o.def){if(o.eng&&o.shed<=0){/* engaged: he fights it, barely moving, sliding toward the ball */const u=n2b(c[0]-o.pos[0],c[1]-o.pos[1]);want=[u[0]*o.vmax*.25,u[1]*o.vmax*.25];if((o.engT-=40)<=0){o.shed=600;o.eng.tgt=null;o.eng=null;}}
        else if(o.dive!=null&&t-o.dive<650){want=[0,0];}   /* on the ground after a missed dive */
        else{const d=Math.hypot(c[0]-o.pos[0],c[1]-o.pos[1]),tau=Math.min(1200,d/o.vmax),role=FV_PST&&!ret&&!steer?o.role:null,lead=tau*clamp(.55+(o.pur-40)*.0075,.5,1)*(role==='force'?.9:role==='back'?.5:1),aim0=(steer||midSteer)&&C.on&&t>=tC?[c[0]+cv[0]*lead,c[1]+cv[1]*lead]:cp(t+lead),aim1=ret&&o.lane!=null?[aim0[0],aim0[1]+o.lane*clamp((d-9)/26,0,1)]:aim0;
          /* his job: the force man aims at the runner's outside shoulder, the backside man at the line the runner would cut back to, a step behind it; both fade into a straight run at him in the last few yards */
          let aim=aim1;if(role==='force'||role==='back'){const fd=clamp((d-2.6)/7,0,1),sg=role==='force'?1:-1,off=sg*Math.min(role==='force'?2.4:2,(role==='force'?.3:.25)*d)*fd,dp=role==='back'?-1.0*fd:0,cn=Math.hypot(cv[0],cv[1])||1,ux=cn>2e-4?cv[0]/cn:(car.tm===S.ot?S.dir:-S.dir),uy=cn>2e-4?cv[1]/cn:0;aim=[aim1[0]+o_nOut[0]*off+ux*dp,aim1[1]+o_nOut[1]*off+uy*dp];}
          const dd=Math.hypot(aim[0]-o.pos[0],aim[1]-o.pos[1])||1;   /* (returns) his lane, squeezing in as he closes */
          if(d<1.85&&!post&&t<tB-150&&(o.dives||0)<2&&(o.dive==null||t-o.dive>=1100)&&t>=((steer||midSteer)?tC:tA)){/* a tackle attempt that doesn't bring him down: he dives aggressively and misses instead of hovering */o.dive=t;o.dives=(o.dives||0)+1;const u=n2b(c[0]-o.pos[0],c[1]-o.pos[1]);o.vel=[u[0]*o.vmax*.95+cv[0]*.45,u[1]*o.vmax*.95+cv[1]*.45];(S.mv=S.mv||[]).push({kind:'down',a:o.a,t0:t+80,t1:t+680});want=[0,0];}
          else want=[(aim[0]-o.pos[0])/dd*o.vmax,(aim[1]-o.pos[1])/dd*o.vmax];if(o.shed>0)o.shed-=40;}}
      else{const d=o.tgt;if(d){const u=n2b(c[0]-d.pos[0],c[1]-d.pos[1]),far=Math.hypot(d.pos[0]-o.pos[0],d.pos[1]-o.pos[1]);
          /* on a return, a blocker who's still well away from his man sets up on the line between him and the returner (the
             wall), then steps up into him */
          const dcm=Math.hypot(d.pos[0]-c[0],d.pos[1]-c[1]),pt=lanes&&far>4.5?[c[0]-u[0]*Math.min(dcm*.5,16),c[1]-u[1]*Math.min(dcm*.5,16)]:[d.pos[0]+u[0]*.9,d.pos[1]+u[1]*.9],dd=Math.hypot(pt[0]-o.pos[0],pt[1]-o.pos[1]);
          if(dd<.5&&!d.eng&&d.shed<=0){d.eng=o;d.engT=Math.max(250,(500+R()*1300)*Math.exp(clamp((o.blk-d.shd)*.03,-1,1)));}
          want=d.eng===o?[d.vel[0]*.9+(pt[0]-o.pos[0])/120,d.vel[1]*.9+(pt[1]-o.pos[1])/120]:[(pt[0]-o.pos[0])/(dd||1)*o.vmax,(pt[1]-o.pos[1])/(dd||1)*o.vmax];}
        else{/* nobody to block yet: he follows the play downfield, looking for someone */const dirC=car.tm===S.ot?S.dir:-S.dir,aim=[c[0]-dirC*6,c[1]+o.off],dd=Math.hypot(aim[0]-o.pos[0],aim[1]-o.pos[1]);want=dd<1?[cv[0]*.8,cv[1]*.8]:[(aim[0]-o.pos[0])/dd*Math.min(o.vmax*.8,dd/250),(aim[1]-o.pos[1])/dd*Math.min(o.vmax*.8,dd/250)];}}
      /* bodies take up room: steer off anyone closer than a body's width (a teammate) or an opponent he isn't engaged with */
      {let sx=0,sy=0;for(const q of ag){if(q===o||!q.on||q.eng===o||o.eng===q||(o.tgt===q)||(q.tgt===o))continue;const dx=o.pos[0]-q.pos[0],dy=o.pos[1]-q.pos[1],d=Math.hypot(dx,dy),r0=q.def===o.def?1.0:.8;if(d<r0&&d>1e-3){const f=(r0-d)/r0;sx+=dx/d*f;sy+=dy/d*f;}}
        if(!o.def){const dx=o.pos[0]-c[0],dy=o.pos[1]-c[1],d=Math.hypot(dx,dy);if(d<.9&&d>1e-3){const f=(.9-d)/.9;sx+=dx/d*f;sy+=dy/d*f;}}
        if(sx||sy){const k2=o.vmax*.9;want=[want[0]+sx*k2,want[1]+sy*k2];}}
      if(o.dive!=null&&t-o.dive>=650&&!o.up){o.up=1;o.vmax*=.92;}
      want=[want[0]*pf,want[1]*pf];
      {const dvx=want[0]-o.vel[0],dvy=want[1]-o.vel[1],dv=Math.hypot(dvx,dvy),sp=Math.hypot(...o.vel),sw=Math.hypot(...want),lim=(sw<sp?o.amx*1.8:o.amx)*40,f=dv>lim?lim/dv:1;o.vel=[o.vel[0]+dvx*f,o.vel[1]+dvy*f];}o.pos=[Math.max(-10.3,Math.min(110.3,o.pos[0]+o.vel[0]*40)),Math.max(.8,Math.min(FV_FW-.8,o.pos[1]+o.vel[1]*40))];   /* inside the end lines and the sidelines */
      if(jj%3===0)o.pts.push({t:t+40,x:o.pos[0],y:o.pos[1],s:0});}}
  for(const o of ag){if(!o.pts.length)continue;o.pts[o.pts.length-1].s=1;const keep=o.a.k.filter(k=>k.t<o.t0-10);if(keep.length)o.a.k=keep.concat(o.pts);}
  if((steer||midSteer)&&cpts.length>3){const last=cpts[cpts.length-1],ex=E[0]-last[1],ey=freeY?0:E[1]-last[2],t0=cpts[0][0],span=Math.max(1,tB-t0),Y=freeY?clamp(last[2],1.2,FV_FW-1.2):E[1],dY=Y-E[1];
    const run=cpts.map(([t,x,y])=>{const f=clamp((t-t0)/span,0,1),w=f*f*(3-2*f);return {t,x:x+ex*w,y:y+ey*w,s:0};});
    const before=car.k.filter(k=>k.t<tC+1),after=car.k.filter(k=>k.t>tB+1);car.k=before.concat(run,[{t:tB,x:E[0],y:Y,s:0}],after.map(k=>({...k,y:S.oobRet||oobTxt?k.y+dY:clamp(k.y+dY,.8,FV_FW-.8)}))).filter((k,j,A)=>!j||k.t>A[j-1].t+.5);
    /* whoever makes the tackle meets him where he really is */
    if(Math.abs(dY)>.05){const win=Math.min(tB-tA,Math.max(1100,Math.abs(dY)/.006)),ta=tB-win;
      for(const a of S.act)if(hitters.has(a)&&a!==car)a.k=a.k.map(k=>{if(k.t<=ta)return k;const f=clamp((k.t-ta)/win,0,1),w=f*f*(3-2*f);return {...k,y:clamp(k.y+dY*w,.8,FV_FW-.8)};});}}
  return S;}
/* human limits on every path: a body can't change velocity instantly. Each player's path is rebuilt from what he was
   doing, with his acceleration and turning bounded (minimum-jerk smoothing over about a tenth of a second), so starts,
   stops and cuts take the fraction of a second they really take, and nothing snaps, jumps or stretches */
function fvSmooth(S){const K=FV_RTK,sig=72/K,step=25,ext=Math.ceil(3*sig/step)*step;
  const hitT=new Map();(S.fx||[]).forEach(f=>{if(f.a){if(!hitT.has(f.a))hitT.set(f.a,[]);hitT.get(f.a).push(f.t);}});
  const tied=new Set();(S.ball||[]).forEach(b=>{[b.a,b.from,b.to].forEach(x=>x&&tied.add(x));});(S.fx||[]).forEach(f=>f.a&&tied.add(f.a));(S.anch||[]).forEach(([x])=>tied.add(x));
  const w=[];for(let d=-ext;d<=ext;d+=step)w.push([d,Math.exp(-d*d/(2*sig*sig))]);
  const sigF=115/K,extF=Math.ceil(3*sigF/step)*step,wF=[];for(let d=-extF;d<=extF;d+=step)wF.push([d,Math.exp(-d*d/(2*sigF*sigF))]);
  for(const a of S.act){const k=a.k;if(k.length<2)continue;const t0=k[0].t,t1=Math.max(k[k.length-1].t,S.dur),out=[];
    for(let t=t0;t<=t1+step;t+=step){const q=fvAt(k,clamp(t,t0,t1));out.push({t,x:q[0],y:q[1],s:0});}
    /* and nobody outruns a human: players the ball and the hits don't depend on are held to a top speed (about 10.5
       yd/s), so a too-long assignment ends with him a step behind rather than flying */
    const vTop=fvTop(fvActPl(S,a))+.35;
    if(!tied.has(a)){const mx=vTop*K*step/1000;for(let j=1;j<out.length;j++){const dx=out[j].x-out[j-1].x,dy=out[j].y-out[j-1].y,d=Math.hypot(dx,dy);if(d>mx){out[j].x=out[j-1].x+dx/d*mx;out[j].y=out[j-1].y+dy/d*mx;}}}
    /* a player the play depends on (a tackler, a receiver, the ball carrier) has places he must be at given moments: the
       snap, a catch, a handoff, a hit. Between each pair of those, working back from the later one, no stretch of his path
       is faster than the cap, so he gets going earlier rather than flying. If even that can't fit the time he has, that
       stretch alone is allowed a little more speed */
    else{const an=new Set([(S.ball[0]||{t0:t0}).t0]);(hitT.get(a)||[]).forEach(t=>an.add(t));(S.ball||[]).forEach(b=>{if(b.a===a||b.from===a||b.to===a){an.add(b.t0);an.add(b.t1);}});(S.anch||[]).forEach(([x,t])=>{if(x===a)an.add(t);});
      const T=[t0,...[...an].filter(t=>t>t0+step&&t<t1)].sort((p,q)=>p-q),J=T.map(t=>Math.round((t-t0)/step));   /* (from his first position: before his first fixed moment he's limited too) */
      for(let s2=1;s2<J.length;s2++){const ja=J[s2-1],jb=Math.min(out.length-1,J[s2]);if(jb-ja<2)continue;const base=out.slice(ja,jb+1).map(o=>({x:o.x,y:o.y}));
        for(const cap of [vTop,vTop+.7,vTop+1.5,vTop+2.5,vTop+4,99]){const mx=cap*K*step/1000,o2=base.map(o=>({...o}));
          for(let j=o2.length-1;j>=1;j--){const dx=o2[j-1].x-o2[j].x,dy=o2[j-1].y-o2[j].y,d=Math.hypot(dx,dy);if(d>mx){o2[j-1].x=o2[j].x+dx/d*mx;o2[j-1].y=o2[j].y+dy/d*mx;}}
          const ex=o2[0].x-base[0].x,ey=o2[0].y-base[0].y,sh=Math.hypot(ex,ey);
          if(sh<.25||cap===99){const n=o2.length-1;for(let j=0;j<=n;j++){const f=1-j/n;out[ja+j].x=o2[j].x-ex*f;out[ja+j].y=o2[j].y-ey*f;}break;}}}
      /* after his last fixed moment: an ordinary speed limit (he can fall a step behind; nothing depends on it) */
      {const jl=J.length?Math.min(out.length-1,J[J.length-1]):0,mx=vTop*K*step/1000;for(let j=jl+1;j<out.length;j++){const dx=out[j].x-out[j-1].x,dy=out[j].y-out[j-1].y,d=Math.hypot(dx,dy);if(d>mx){out[j].x=out[j-1].x+dx/d*mx;out[j].y=out[j-1].y+dy/d*mx;}}}}
    /* nobody leaves the field: inside the end lines and the sidelines (a man chasing a ball out of the back of the end zone pulls up at the line) */
    {const yHi=FV_FW-.3;for(const o of out){o.x=o.x<-10.3?-10.3:o.x>110.3?110.3:o.x;o.y=o.y<.3?.3:o.y>yHi?yHi:o.y;}}
    /* then the smoothing: each point is a weighted average of its neighbours in time (a tenth of a second or so) */
    const W2=tied.has(a)?w:wF,sm=[],n=out.length,hw=(W2.length-1)/2;for(let j=0;j<n;j++){let x=0,y=0,ss=0;for(let d=-hw;d<=hw;d++){const jj=j+d,q=out[jj<0?0:jj>n-1?n-1:jj],ww=W2[d+hw][1];x+=q.x*ww;y+=q.y*ww;ss+=ww;}sm.push({t:out[j].t,x:x/ss,y:y/ss,s:0});}
    sm[n-1].s=1;a.k=sm;}
  return S;}
function fvResample(a,t0,t1,fn){const out=a.k.filter(k=>k.t<t0-1);for(let t=t0;t<=t1;t+=20){const q=fn(t);out.push({t,x:q[0],y:q[1],s:0});}
  a.k.filter(k=>k.t>t1+1).forEach(k=>out.push(k));a.k=out;}
/* (Speeds 1 and 3) how a ball carrier beats people. After the play and the pursuit are built, his run is walked in time
   and every real threat is found: a defender closing to within about two and a half yards in front of him or at his
   side. What he does about it comes from where that defender is, how he's moving, and both players' ratings: an elusive
   back plants and jukes away from a man in his face, a powerful one stiff-arms a man coming from the side, a rare agile
   one hurdles a defender who lunges in low or spins out of a head-on hit, and otherwise he cuts away. The defender
   reacts: overruns the juke, grabs air on the spin, gets shoved off his feet by the stiff arm, dives under the hurdle.
   Every move is a temporary detour or stutter followed by a burst back to speed, so the run still ends exactly where
   the game says it does. Moves need room, a reason and a cooldown, so they stay rare. */
function fvMoves(S,g,i,ko){
  if(!S||S.fumT!=null)return S;
  const B=S.ball||[],R=seeded(g.id*6151+i*17+(ko||0)),K=FV_RTK,rs=ms=>ms/K;S.mv=S.mv||[];
  const seg=B.find(b=>b.k==='h'&&!b.mute&&!b.quiet&&!b.down&&!b.gold&&b.a&&b.t1-b.t0>rs(900));if(!seg)return S;
  const car=seg.a,tA=seg.t0,end=B.find(b=>b.k==='h'&&b.t0>=seg.t1-1&&(b.down||b.gold)),tB=end?end.t0:seg.t1;
  const hits=(S.fx||[]).filter(f=>f.a&&f.t>=tA-1).map(f=>f.t).sort((a,b)=>a-b),tStop=(hits.length?hits[0]:tB)-rs(380);
  const busy=new Set((S.fx||[]).filter(f=>f.a).map(f=>f.a));B.forEach(b=>{if(b.k==='h'&&b.a)busy.add(b.a);});
  const p=g.plays[i]||{},m=p.m||{},dk=k=>{const e=(p.d||[]).find(x=>x[1]===k);return e?e[0]:null;};
  const pl=fvPl(car.tm===S.ot?(m.ru!=null?m.ru:dk('car')??(m.tg!=null?m.tg:dk('tgt'))):null),A=k=>pl?av(pl,k):68;
  const elu=A('elu'),agi=A('agi'),str=A('str'),btk=A('btk');
  const cp=t=>fvAt(car.k,t),vel=(a,t)=>{const q=fvAt(a.k,t),r=fvAt(a.k,t+rs(100));return [(r[0]-q[0])*10,(r[1]-q[1])*10];};
  const ev=[];let next=tA+rs(450);
  for(let t=tA+rs(450);t<tStop-rs(300)&&ev.length<2;t+=rs(50)){
    if(t<next)continue;const v=vel(car,t),sp=Math.hypot(v[0],v[1]);if(sp<4.2)continue;const u=[v[0]/sp,v[1]/sp],c=cp(t);
    let best=null;for(const d of S.act){if(d.tm===car.tm||busy.has(d)||d.gone)continue;const q=fvAt(d.k,t),rel=[q[0]-c[0],q[1]-c[1]],dist=Math.hypot(rel[0],rel[1]);if(dist>2.4||dist<.2)continue;
      const ahead=(rel[0]*u[0]+rel[1]*u[1])/dist;if(ahead<-.25)continue;if(!best||dist<best.dist)best={d,rel,dist,ahead};}
    if(!best)continue;
    const d=best.d,dv=vel(d,t),dsp=Math.hypot(dv[0],dv[1]),lat=Math.sign(u[0]*best.rel[1]-u[1]*best.rel[0])||1;   /* which side the defender is on */
    const front=best.ahead>.45;let kind;
    if(front&&dsp>5.5&&best.dist<1.9&&R()<clamp((agi-68)/450,0,.05))kind='hurdle';
    else if(front&&R()<clamp((elu+agi-135)/42,.04,.85))kind=R()<clamp((agi+elu-145)/170,.02,.15)?'spin':'juke';
    else if(!front&&R()<clamp((str+btk-128)/32,.03,.75))kind='stiff';
    else kind='cut';
    /* a move that takes him off his line needs room to recover before the next man; a stiff arm or a hurdle doesn't */
    if(['juke','spin','cut'].includes(kind)&&tStop-t<rs(kind==='cut'?800:950)){if(!front&&R()<clamp((str+btk-132)/34,.02,.55))kind='stiff';else continue;}
    ev.push({kind,t,d,u,lat,dist:best.dist});d.gone=1;next=t+rs(kind==='cut'?800:1100);}
  
  if(!ev.length)return S;
  /* the carrier's path: a sideways detour (juke, cut, spin) and a stutter (spin, stiff arm, hurdle landing) that he
     makes up by accelerating out of it */
  const bump=(t,t0,up,down)=>t<t0?0:t<t0+up?Math.sin((t-t0)/up*Math.PI/2):t<t0+up+down?.5+.5*Math.cos((t-t0-up)/down*Math.PI):0;
  const tEnd=Math.min(tStop,tB);
  const disp=t=>{let x=0,y=0;for(const e of ev){const D=e.kind==='juke'?clamp(1.25+(elu-60)*.015,1.05,1.7):e.kind==='cut'?.85:e.kind==='spin'?.6:0;if(!D)continue;
      const dn=Math.min(rs(1300),Math.max(rs(520),tEnd-e.t-rs(250))),b=bump(t,e.t,rs(e.kind==='spin'?360:e.kind==='juke'?300:280),dn)*D*-e.lat;x+=-e.u[1]*b;y+=e.u[0]*b;}return [x,y];};
  const lag=t=>{let l=0;for(const e of ev){const L=e.kind==='spin'?rs(50):e.kind==='stiff'?rs(30):e.kind==='hurdle'?rs(25):e.kind==='juke'?rs(38):e.kind==='cut'?rs(20):0;if(!L)continue;
      const dn=Math.min(rs(750),Math.max(rs(400),tEnd-e.t-rs(220)));l+=bump(t,e.t,rs(200),dn)*L;}return l;};   /* crisp plant beat without sluggish slowdown */
  fvResample(car,tA,tEnd,t=>{const q=cp(t-lag(t)),o=disp(t);return [q[0]+o[0],Math.max(.8,Math.min(FV_FW-.8,q[1]+o[1]))];});
  /* the defenders' side of it */
  for(const e of ev){const d=e.d,q0=fvAt(d.k,e.t),dv=vel(d,e.t),c=cp(e.t);
    if(e.kind==='hurdle'){const ct=e.t+rs(210),cc=fvAt(car.k,ct);fvResample(d,e.t-rs(60),e.t+rs(260),t=>{const f=clamp((t-e.t+rs(60))/rs(320),0,1);return [q0[0]+(cc[0]-q0[0])*f*1.1,q0[1]+(cc[1]-q0[1])*f*1.1];});
      d.k.push({t:e.t+rs(1400),x:d.k[d.k.length-1].x,y:d.k[d.k.length-1].y,s:1});d.k=d.k.filter((k,j,a)=>!j||k.t>a[j-1].t);
      S.mv.push({kind:'lift',a:car,t0:e.t,t1:e.t+rs(480),h:12},{kind:'down',a:d,t0:e.t+rs(200),t1:e.t+rs(1300)});continue;}
    if(e.kind==='stiff'){const away=[q0[0]-c[0],q0[1]-c[1]],n=Math.hypot(away[0],away[1])||1;const t1=e.t+rs(150);
      fvResample(d,e.t,e.t+rs(650),t=>{const f=t<t1?0:Math.min(1,(t-t1)/rs(450));const base=t<t1?fvAt(d.k,t):[q0[0]+dv[0]*rs(150)/1000*K,q0[1]+dv[1]*rs(150)/1000*K];return [base[0]+away[0]/n*1.4*Math.sin(f*Math.PI/2),base[1]+away[1]/n*1.4*Math.sin(f*Math.PI/2)];});
      d.k=d.k.filter(k=>k.t<=e.t+rs(650)+1);d.k[d.k.length-1].s=1;
      S.mv.push({kind:'down',a:d,t0:e.t+rs(380),t1:e.t+rs(1500)});continue;}
    /* juke, spin, cut: he bites, carries on with his momentum, and pulls up (or goes down) */
    const lunge=e.kind==='cut'?.7:1.25,T=rs(e.kind==='cut'?450:600),fall=e.kind==='spin'?R()<.6:e.kind==='juke'?R()<.4:false;
    fvResample(d,e.t,e.t+T,t=>{const tau=(t-e.t)*K/1000,Ts=T*K/1000;const k2=tau-tau*tau/(2*Ts);return [q0[0]+dv[0]*lunge*k2,q0[1]+dv[1]*lunge*k2];});
    d.k=d.k.filter(k=>k.t<=e.t+T+1);d.k[d.k.length-1].s=1;
    if(fall)S.mv.push({kind:'down',a:d,t0:e.t+T*.6,t1:e.t+T+rs(900)});
    if(e.kind==='spin')S.mv.push({kind:'swirl',a:car,t0:e.t,t1:e.t+rs(560),dir:e.lat});}
  S.act.forEach(a=>delete a.gone);
  return S;}
function fvWarp(S,g,i,ko){
  if(!S||S.bad||!S.dur)return S;
  const K=FV_RTK;
  const ball=S.ball.map(b=>({...b})),mv=(S.mv||[]).slice(),rs=ms=>ms/K;
  /* the ball never disappears: a ball nobody catches (an incompletion, a breakup, a kick) comes down, takes a short low
     bounce the way it was travelling, and lies on the turf until the play is over */
  for(let j=0;j<ball.length;j++){const b=ball[j];if(b.k!=='a'||b.fade==null)continue;b.fade=null;
    if(j===ball.length-1&&b.B){const A=b.A||(b.from?fvAt(b.from.k,b.t0):b.B),dx=b.B[0]-A[0],dy=b.B[1]-A[1],n=Math.hypot(dx,dy)||1,hop=Math.min(2.2,.6+n*.06);
      const C=[b.B[0]+dx/n*hop,Math.max(.6,Math.min(FV_FW-.6,b.B[1]+dy/n*hop))];ball.push({k:'a',sp:'g',t0:b.t1,t1:b.t1+rs(480),A:b.B,B:C,h:3});
      const D2=[C[0]+dx/n*.6,Math.max(.6,Math.min(FV_FW-.6,C[1]+dy/n*.6))];ball.push({k:'a',sp:'g',t0:b.t1+rs(480),t1:b.t1+rs(900),A:C,B:D2,h:0});
      j+=2;}}
  return {...S,ball,mv,rt:1,rdur:S.dur*K,fwd:t=>t*K,inv:m=>m/K};}

const fvDur=(g,i,ko)=>{const S=fvScript(g,i,ko);return S.rt?S.rdur:S.dur*FV_T;};
/* a play's length for planning the watch: the scene's first sketch (a fraction of a millisecond) gives it to within a few percent;
   the play itself always runs at the exact length of its finished scene (fvRun) */
const fvDurEst=(g,i,ko)=>{if(FV.estG!==g.id){FV.est=new Map();FV.estG=g.id;}const rt=fvRT(),k=i+':'+(ko===2?2:ko?1:0)+(rt?':rt':'');
  const S0=FV.gid===g.id&&FV.sc.get(k);if(S0)return S0.rt?S0.rdur:S0.dur*FV_T;let v=FV.est.get(k);if(v!=null)return v;
  let B=null;if(rt){FV.rtB=true;try{B=fvBuild(g,i,ko);}catch(e){B=null;}FV.rtB=false;}
  v=B&&B.dur>0?B.dur*FV_RTK:fvDur(g,i,ko);FV.est.set(k,v);return v;};
/* the try after a touchdown, read back from the log: the points scored say whether it was a kick or a two-point try and
   whether it counted (7 = kick good, 8 = two-point try good, 6 = it failed, or overtime ended on the touchdown) */
function patOf(g,i){
  const p=g.plays[i];if(!p||p.type==='note')return null;
  const pr=i?g.plays[i-1].sc:[0,0],d=[p.sc[0]-pr[0],p.sc[1]-pr[1]],s=d[0]>=6?0:d[1]>=6?1:null;if(s==null)return null;
  const t=p.txt||'',nm=/\. (\S\. [^.]*?) extra point is/.exec(t);
  if(d[s]===8)return {s,two:1,ok:1,pts:2};
  if(d[s]===7)return {s,ok:1,pts:1,k:nm?nm[1]:''};
  if(/Two-point try fails/.test(t))return {s,two:1,ok:0,pts:0};
  if(/extra point (missed|is NO GOOD)/.test(t))return {s,ok:0,pts:0,k:nm?nm[1]:''};
  return null;
}
const patStrip=t=>(t||'').replace(/\. Two-point try (is GOOD|fails)/,'').replace(/ \(extra point missed\)/,'').replace(/\. \S\. [^.]*? extra point is (good|NO GOOD)/,'');
const patLine=pa=>pa.two?(pa.ok?'Two-point try is good':'Two-point try fails'):`${pa.k?pa.k+' extra':'Extra'} point is ${pa.ok?'good':'no good'}`;
/* the try still to be shown: the touchdown just before the current spot in the log, until its try has been played */
function patPend(g,L){
  const n=L.idx;if(n<=0||n>=g.plays.length||declTD(g,n)||liveCalm())return null;
  const ti=tdIdxBefore(g,n);if(ti<0||L.patDone===ti)return null;
  if(L.speed===3){const pl=livePlan(g,L);if(!(pl[ti]&&pl[ti].pat>0))return null;}   /* Highlights: only a try the recap chose to show */
  const pa=patOf(g,ti);return pa?{...pa,i:ti}:null;
}
/* ---- the script builder ---- */
/* zone landmarks (yards off the ball, across the field) for each coverage: thirds, halves, quarters, and the split cover 6 */
function pbZones(S,D,cv,ts,by,maxU){const vC=26.67-by,M=new Map(),U=u=>clamp(u,1,maxU-1),put=(a,u,y)=>{if(a)M.set(a,[U(u),clamp(y,2.4-by,FV_FW-2.4-by)]);},top=[D.CB[0],D.S[0]],bot=[D.CB[1],D.S[1]];
  if(cv==='c3'){put(D.CB[0],15,8-by);put(D.CB[1],15,45.3-by);put(D.S[0],17,vC);put(D.S[1],7.5,vC+ts*12);put(D.LB[0],6.5,vC-5);put(D.LB[1],6.5,vC+5);put(D.N,6,vC-ts*12);}
  else if(cv==='c2'){put(D.CB[0],4.5,6.5-by);put(D.CB[1],4.5,46.8-by);put(D.S[0],16,13.5-by);put(D.S[1],16,39.8-by);put(D.LB[0],6.5,vC-6);put(D.LB[1],6.5,vC+6);put(D.N,10,vC);}
  else if(cv==='c4'){put(D.CB[0],14,8-by);put(D.CB[1],14,45.3-by);put(D.S[0],12.5,19-by);put(D.S[1],12.5,34.3-by);put(D.LB[0],6,vC-6);put(D.LB[1],6,vC+6);put(D.N,5,vC+(Math.sign(D.N.v)||1)*14);}
  else{const q=ts>0?bot:top,h=ts>0?top:bot,qs=ts>0?1:-1;put(q[0],14,vC+qs*18.6);put(q[1],12.5,vC+qs*7.6);put(h[0],4.5,vC-qs*20.2);put(h[1],16,vC-qs*13.2);put(D.LB[0],6.5,vC-6);put(D.LB[1],6.5,vC+6);put(D.N,6,vC+(Math.sign(D.N.v)||1)*12);}
  return M;}
/* ---- kickoff returns, constructed from the result ----
   The ratings engine has already decided the return: where it was caught and where the returner was brought down. The
   field doesn't try to re-simulate it; it picks a return pattern that fits that result and builds every man's run around
   it, so the picture is a coherent play:
   - stopped: a short return, the coverage wins; the returner heads upfield and is met head-on, a second man piles in
   - lane: the wall sets on one side, he angles into the seam between two blocks and is tackled by a man closing from the side
   - cutback: he flows one way, plants and cuts back across into a lane on the other side
   - broken tackle: through the lane, a defender meets him and gets a hand on him, he bounces off and keeps going
   - breakaway: through the lane, the kicker is the last man; he sets him up and cuts around him, and is run down from behind
   Every coverage man has a job (blocked, the tackler, the pile, the missed tackle, the kicker), every return man blocks one of
   them, and blocks are set away from the returner's lane, so nobody he passes is in his path. A final pass (fvRepel) keeps
   a clear gap on screen between him and anyone who isn't part of the tackle. Returns: true when it built the play */
function fvKoRet(S,c){const {cov,K,front,mid,up,Rt,uC,vC,uF,tl,R,rr,sg,go,held,hit,rp}=c;
  const ret=uC-uF;if(!(ret>2))return false;
  const clV=v=>clamp(v,-21,21),vt=fvTop(rp)*retMul(rp)*FV_RTK*.9/1000;
  const pat=ret<18?'stop':ret<29?(R()<.55?'lane':'cut'):ret<42?['lane','cut','broke','broke'][Math.floor(R()*4)]:'away';
  const s=sg(),uEng=pat==='stop'?uF+1.5:clamp(uC-rr(12,17),uF+5,uC-8);
  /* the returner's path */
  const W=[];let vE,vL,miss=null,kick=null;
  if(pat==='stop'){vE=clV(vC+s*rr(1,5));W.push([uC-ret*.45,clV(vC+s*rr(.5,2.5))]);}
  else{if(pat==='cut'){W.push([uC-rr(4,6),clV(vC+s*rr(5,7))]);vL=clV(vC-s*rr(3,6));}else vL=clV(vC+s*rr(4,8));
    W.push([uEng+3.5,vL],[uEng-2,clV(vL+(pat==='cut'?-s:s)*1.2)]);
    const sd=pat==='cut'?-s:s;vE=clV(vL+sd*rr(-2,5));
    if(pat==='broke'&&uEng-2-uF>8){const uM=uEng-2-rr(3,Math.min(7,uEng-2-uF-4)),vM=clV(vL+sd*rr(0,2)),j=sg();W.push([uM+1,vM],[uM-1.6,clV(vM+j*2)]);miss={u:uM,v:vM,j};}
    if(pat==='away'){const uK=uEng-rr(9,14);if(uK-uF>7&&uK>4){const vk=clV(vL+sd*rr(0,2)),cs=Math.abs(vk)>14?-Math.sign(vk):sg();W.push([uK+3.5,vk],[uK-.5,clV(vk+cs*4.4)],[uK-4,clV(vk+cs*3.6)]);kick={u:uK,v:vk,cs};}}}
  const fwd=pat==='stop'?rr(0,.5):rr(.4,1.3),Cp=[uF+fwd,vE];W.push(Cp);
  /* timing: he secures the catch, gets going (slower on the first leg), loses a beat at each real cut */
  {const w0=W[0],L0=Math.hypot(w0[0]-uC,w0[1]-vC);if(L0>6){const f=4/L0;W.unshift([uC+(w0[0]-uC)*f,vC+(w0[1]-vC)*f]);}}   /* a burst: the first steps out of the catch */
  const T=[];let t=tl+70,q=[uC,vC];
  W.forEach((w,j)=>{let L=Math.hypot(w[0]-q[0],(w[1]-q[1])*.6),sp=vt*.95;   /* (across the field counts less, as for every runner: the field is drawn spread wide) */if(j){const p0=j>1?W[j-2]:[uC,vC],a1=Math.atan2(q[1]-p0[1],q[0]-p0[0]),a2=Math.atan2(w[1]-q[1],w[0]-q[0]),da=Math.abs(Math.atan2(Math.sin(a2-a1),Math.cos(a2-a1)));if(da>.6)t+=60+da*40;}t+=L/(j===0?vt*.62:sp);T.push(t);q=w;});
  let tc=T[T.length-1];
  const pathAt=tt=>{if(tt<=tl+70)return [uC,vC];let p0=[uC,vC],t0=tl+70;for(let j=0;j<W.length;j++){if(tt<=T[j]){const f=(tt-t0)/Math.max(1,T[j]-t0);return [p0[0]+(W[j][0]-p0[0])*f,p0[1]+(W[j][1]-p0[1])*f];}p0=W[j];t0=T[j];}return Cp;};
  const tAtU=u=>{for(let tt=tl+70;tt<=tc;tt+=10)if(pathAt(tt)[0]<=u)return tt;return tc;},vAtU=u=>pathAt(tAtU(u))[1];
  /* where the coverage is when he catches it: about 17-21 yards away (the outside men a step ahead), each in his lane */
  const uCov=Math.min(uC-rr(17,21),33),P0=new Map();
  cov.forEach((a,j)=>{const u=Math.max(20,uCov+(j===0||j===9?3:j%2?-1.5:0)+rr(-1,1)),v=clV(a.v*.85);P0.set(a,[u,v]);});
  const vOf=a=>fvTop(fvActPl(S,a))*FV_RTK*.88/1000,dist=(p,q2)=>Math.hypot(p[0]-q2[0],p[1]-q2[1]);
  const free=new Set(cov),role=new Map(),allow=new Map();
  /* the tackler: head-on (from the side when he closes a lane), or on a breakaway the fastest man chasing from behind */
  let tk;{const want=pat==='away'?[Cp[0]+.7,Cp[1]+(Cp[1]>0?-.8:.8)]:pat==='lane'||pat==='broke'?[Cp[0]-.45,Cp[1]-(vL>vC?1:-1)*1.1]:[Cp[0]-.7,Cp[1]+rr(-.3,.3)];
    tk=[...free].map(a=>({a,k:dist(P0.get(a),want)/vOf(a)-(pat==='away'?vOf(a)*4000:0)})).sort((x,y)=>x.k-y.k)[0].a;free.delete(tk);role.set(tk,{k:'tk',pt:want});if(pat==='lane'||pat==='broke'){const sd=Math.sign(P0.get(tk)[1]-Cp[1]);if(sd)want[1]=Cp[1]+sd*1.1;}
    /* the tackler is whoever was in position to get there: if his lane was too far, he was the man already closer (a
       gunner a few yards deeper, as far as anyone could get down the field during the kick); only a last little gap is
       made up by the returner waiting on his blocks */
    if(pat!=='away'){const p=P0.get(tk),d=dist(p,want),av2=(tc-tl-60)*vOf(tk)*.95;if(d>av2){const f=av2/d;let np=[want[0]+(p[0]-want[0])*f,want[1]+(p[1]-want[1])*f];if(np[0]>36)np=[36,np[1]];P0.set(tk,[np[0],clV(np[1])]);}
      const need=tl+60+dist(P0.get(tk),want)/(vOf(tk)*.95);if(need>tc){const d2=Math.min(need-tc,900);for(let j=0;j<T.length;j++)T[j]+=d2;tc+=d2;}}}
  const te2=tc+90+fwd*75;
  /* the missed tackle and the pile */
  let mm=null;if(miss){mm=[...free].sort((x,y)=>dist(P0.get(x),[miss.u,miss.v])-dist(P0.get(y),[miss.u,miss.v]))[0];free.delete(mm);}
  const piles=[...free].sort((x,y)=>dist(P0.get(x),Cp)-dist(P0.get(y),Cp)).slice(0,pat==='stop'?2:1);piles.forEach(a=>free.delete(a));
  /* blocks: the rest of the coverage, each taken on by a return man, at a spot well off the returner's lane */
  const blk=[...up,...mid,...front],eng=[...free].sort((x,y)=>P0.get(x)[1]-P0.get(y)[1]),bl2=blk.slice().sort((x,y)=>x.v-y.v);
  const pairs=new Map(),spare=[];
  {const used=new Set();eng.forEach(d=>{let best=null,bd=1e9;for(const b of bl2){if(used.has(b))continue;const x=Math.abs(b.v-P0.get(d)[1]);if(x<bd){bd=x;best=b;}}if(best){used.add(best);pairs.set(d,best);}});bl2.forEach(b=>{if(!used.has(b))spare.push(b);});}

  const T0=tl,ev=[];blk.forEach(b=>go(S,b,c.tk+200,b.u,b.v));   /* the return men hold their spots until the kick */   /* (blocks and their timings, for the gaze and the clearance pass) */
  /* coverage: down the field during the flight, then each to his job */
  cov.forEach(a=>{const p=P0.get(a);go(S,a,T0,p[0],p[1]);});
  /* the tackler */
  {const r=role.get(tk),p=P0.get(tk);
    if(pat==='away'){/* he is wide of the lane when the returner goes by, then runs him down on an angle */const tP=tAtU(uEng),sd=Math.sign(p[1]-vAtU(uEng))||1;let u2=uEng;for(let k=0;k<12;k++){const Sx=[u2,clV(vAtU(uEng)+sd*6)];if(dist(Sx,r.pt)/Math.max(1,tc-tP)<=vOf(tk)*1.08)break;u2-=2;}
      r.pt[1]=clV(Cp[1]+sd*.8);go(S,tk,tP-100,u2,clV(vAtU(uEng)+sd*6));{const s00=[u2,clV(vAtU(uEng)+sd*6)],vm=vOf(tk)*1.06;let done=false;for(const dq of [420,560,700])for(const bk of [2,1.7,1.45,1.25]){if(done)break;const tq=tc-Math.min(dq,(tc-tP)*.6);if(tq<=tP+60)continue;const cq=pathAt(tq),wq=[cq[0]+bk,clV(cq[1]+sd*bk*.8)],s1=dist(wq,r.pt)/Math.max(1,tc-tq),s0=dist(s00,wq)/Math.max(1,tq-tP+100);if(s1<=vm&&s0<=vm){go(S,tk,tq,wq[0],wq[1]);done=true;}}}go(S,tk,tc,r.pt[0],r.pt[1]);}
    else{const mid2=[(p[0]+r.pt[0])/2,(p[1]+r.pt[1])/2];if(tc-T0>500)go(S,tk,T0+(tc-T0)*.55,mid2[0],mid2[1]);go(S,tk,tc,r.pt[0],r.pt[1]);}go(S,tk,te2,uF+(pat==='away'?.5:-.45),vE+rr(-.4,.4),1);hit(S,tc,tk);allow.set(tk,[tc-260/FV_RTK,1e9]);}
  /* the missed tackle: he squares up, gets a hand on him, is spun off and goes down past him */
  if(mm){const tM=tAtU(miss.u),pt=[miss.u-.7,miss.v];go(S,mm,tM-40,pt[0],pt[1]);go(S,mm,tM+260,miss.u+1.4,clV(miss.v-miss.j*.7),1);hit(S,tM,mm);(S.mv=S.mv||[]).push({kind:'down',a:mm,t0:tM+90,t1:te2+600});allow.set(mm,[tM-220/FV_RTK,tM+300/FV_RTK]);
    go(S,mm,te2+400,miss.u+1.6,clV(miss.v-miss.j*.9),1);}
  /* the kicker: the safety valve, deep and well wide of the play; on a breakaway he is the last man, squares up and lunges as
     the returner cuts around him */
  K.k=K.k.filter(k=>k.t<=T0-300);
  if(kick){const tA=tAtU(kick.u+3.5),tB=tAtU(kick.u-.5);go(S,K,T0,Math.max(14,kick.u-6),kick.v*.5);go(S,K,tA-60,kick.u-.6,kick.v);go(S,K,tB,kick.u+.3,clV(kick.v+kick.cs*1.3));go(S,K,tB+300,kick.u+.8,clV(kick.v+kick.cs*1.7),1);
    (S.mv=S.mv||[]).push({kind:'down',a:K,t0:tB+60,t1:te2+800});allow.set(K,[tB-200/FV_RTK,tB+200/FV_RTK]);}
  else{const kv=clV(vE+(vE>0?-1:1)*rr(8,12)),ku=Math.max(8,Math.min(uF-6,uCov-8));go(S,K,T0,Math.max(8,uCov-9),kv*.6);go(S,K,te2,ku,kv,1);}
  /* ---- the free coverage men, the return unit and the returner, played out as bodies ----
     The result fixes where the ball is caught, where the returner goes down and the shape of his run. Everything else is
     physics and football sense. Each coverage man runs his lane at the returner, takes the angle the blocker has set up and is
     met by his own blocker, driven off the lane, then sheds and runs the play down for as long as it lasts, never at a stop.
     The returner follows the run the result gave him but steers around anyone who closes on him. Speeds, acceleration and
     braking come from each man's ratings. */
  {const FR=FV_RTK,SEC=ms=>ms*FR/1000,dt=25,tEndS=te2+320,N=Math.ceil(tEndS/dt)+1,dtR=SEC(dt),hyp=Math.hypot;
    const mkA=(a,role)=>{const pl=fvActPl(S,a);return {a,role,u:a.u,v:a.v,vu:0,vv:0,vt:fvTop(pl)*.97,ac:fvAcc(pl)*2.2,st:'hold',pl,out:[]};};
    /* his velocity chases the one he wants, as hard as his legs allow (harder when braking) */
    const drive=(g,wu,wv,sp)=>{const l=hyp(wu,wv);if(l>sp){wu*=sp/l;wv*=sp/l;}let au=(wu-g.vu)/dtR,av2=(wv-g.vv)/dtR;const al=hyp(au,av2),brk=hyp(wu,wv)<hyp(g.vu,g.vv),lim=g.ac*(brk?1.6:1);if(al>lim){au*=lim/al;av2*=lim/al;}g.vu+=au*dtR;g.vv+=av2*dtR;g.u+=g.vu*dtR;g.v+=g.vv*dtR;g.v=clamp(g.v,-24,24);};
    const toward=(g,P,sp,stop)=>{const dx=P[0]-g.u,dy=P[1]-g.v,d=hyp(dx,dy);if(d<=stop){drive(g,g.vu*.85,g.vv*.85,g.vt);return d;}const s=Math.min(sp,Math.max(1.6,(d-stop)*2.6));drive(g,dx/d*s,dy/d*s,g.vt);return d;};
    const Rg=mkA(Rt,'R');Rg.u=uC;Rg.v=vC;Rg.vt=fvTop(rp)*retMul(rp)*1.0;
    /* where each pair meets: the return man holds ground a little way up from where he lined up (the front line a few yards, the
       wall further) and the coverage man runs onto him. The blocker is set a yard on the returner's side, facing the oncoming
       man, so every block is made from in front */
    const engAt=(d,u)=>{const p=P0.get(d),pv=vAtU(u);let v=p[1];const gap=4.2;if(Math.abs(v-pv)<gap){const sgn=Math.sign(v-pv)||sg();v=pv+sgn*(gap+rr(0,1.5));if(Math.abs(v)>22)v=pv-sgn*(gap+rr(0,1.5));}return [u,clV(v)];};
    const D=[...pairs.keys()].map(d=>{const g=mkA(d,'d'),b=pairs.get(d);let Eu=clamp(Math.max(b.u+9,37)+rr(-1.5,1.5),34,uC-10),E=engAt(d,Eu);for(let q=0;q<8;q++){const p0=P0.get(d),te=c.tk-60+Math.hypot(E[0]-p0[0],E[1]-p0[1])/Math.max(6,fvTop(g.pl)*.97)*1000/FV_RTK+250;if(pathAt(Math.min(te,tc))[0]-E[0]>5||Eu<=p0[0]+3)break;Eu-=2.5;E=engAt(d,Eu);}g.b=b;g.E=E;g.sd=Math.sign(E[1]-vAtU(E[0]))||1;return g;});
    const BL=new Map();D.forEach(g=>{const b=mkA(g.b,'b');b.d=g;b.E=g.E;b.sd=g.sd;BL.set(g.b,b);g.bg=b;});
    const PG=piles.map(a=>{const g=mkA(a,'p');g.P=P0.get(a);return g;});
    const chase=(g,t,rp0,rv,tight)=>{const dx=rp0[0]-g.u,dy=rp0[1]-g.v,d=hyp(dx,dy),late=t>=te2,lead=Math.min(1.0,d/Math.max(4,g.vt)*.7);let aim=[rp0[0]+rv[0]*lead,rp0[1]+rv[1]*lead];
      if(!late&&t<(tight?tc-260:1e9)&&d<3.6&&d>1e-3){const rl=hyp(rv[0],rv[1])||1,pu=-rv[1]/rl,pv2=rv[0]/rl;if(!g.ss||t>g.ss.until)g.ss={sg:Math.sign(pu*(g.u-rp0[0])+pv2*(g.v-rp0[1]))||1,until:t+700};aim=[g.u+pu*g.ss.sg*3,g.v+pv2*g.ss.sg*3];}   /* nobody touches him but the man who makes the stop */
      if(late)toward(g,rp0,g.vt*.45,tight?1.1:3.2);else toward(g,aim,g.vt*.97,.2);};
    const SP=spare.map((b,j)=>{const g=mkA(b,'s');g.sd=j%2?1:-1;return g;});
    /* when would the coverage man get to his spot if nobody were in the way? the blocker is paced to be there with him */
    D.forEach(g=>{let u=g.u,v=g.v,t=c.tk-60,gg={u,v,vu:0,vv:0,vt:g.vt,ac:g.ac};while(t<tl+9000){const d=hyp(g.E[0]-gg.u,g.E[1]-gg.v);if(d<.8)break;drive(gg,(g.E[0]-gg.u)/d*g.vt,(g.E[1]-gg.v)/d*g.vt,g.vt);t+=dt;}g.tArr=t;
      const pl=g.pl,bp=g.bg.pl,win=((bp?av(bp,'rbk')*.5+av(bp,'str')*.3+av(bp,'awr')*.2:68)-(pl?av(pl,'bsh')*.5+av(pl,'str')*.3+av(pl,'awr')*.2:68));
      g.hold=clamp(760+win*14+rr(-160,160),420,1150);g.tRel=Math.min(Math.max(g.tArr+g.hold,tAtU(g.E[0])+rr(120,300)),te2-240);if(g.tRel<g.tArr+300)g.tRel=g.tArr+300;});

    let off=0;const tStartB=c.tk+200;
    let lockG=null,lockSgn=0;
    const baseP=t=>{if(t<=tc)return pathAt(t);const f=clamp((t-tc)/Math.max(1,te2-tc),0,1);return [Cp[0]+(uF-Cp[0])*f,Cp[1]+(vE-Cp[1])*f];};
    const ev2=[];
    for(let j=0;j<N;j++){const t=j*dt;
      /* the returner: the run he was given, bent away from anyone closing on him in the open */
      {let base=baseP(t),dn=null,dd=9;
        /* he steers around ONE man at a time, on the side he first chose, until that man is behind him or well clear */
        if(t>tl+300&&t<tc-500){if(lockG){const dx=lockG.u-base[0],dy=lockG.v-base[1],d=hyp(dx,dy);if(d<6&&dx<4){dd=d;dn=lockSgn;}else lockG=null;}
          if(!lockG){for(const g of [...D,...PG]){const dx=g.u-base[0],dy=g.v-base[1],d=hyp(dx,dy);if(d<dd&&d>.2&&dx<3){dd=d;dn=dy;lockG=g;}}if(lockG)lockSgn=dn;}}
        const ramp=clamp((tc-300-t)/500,0,1)*clamp((t-tl-300)/300,0,1),tg=dn!=null&&dd<4.2?-(Math.sign(dn)||1)*clamp((4.2-dd)/2.4,0,1)*2.2*ramp:0;off+=(tg-off)*Math.min(1,dtR/.28);
        if(t<=tl-140){Rg.u=uC;Rg.v=vC;}else{Rg.u=base[0];Rg.v=clamp(base[1]+off,-22,22);}
        const b2=baseP(t+60);Rg.vu=(b2[0]-base[0])/SEC(60);Rg.vv=(b2[1]-base[1])/SEC(60);Rg.out.push([Rg.u,Rg.v]);}
      const rp0=[Rg.u,Rg.v],rv=[Rg.vu,Rg.vv];
      for(const g of D){
        if(t<c.tk-60){g.out.push([g.u,g.v]);continue;}
        if(g.st==='hold')g.st='run';
        if(g.st==='run'){const dx=g.E[0]-g.u,dy=g.E[1]-g.v,d=hyp(dx,dy);drive(g,dx/Math.max(d,1e-3)*g.vt,dy/Math.max(d,1e-3)*g.vt,g.vt);if(d<1.0&&t>=g.tArr-120||t>=g.tArr+400){g.st='eng';g.t0=t;const b=g.bg;g.C=[(g.u+b.u)/2,(g.v+b.v)/2];g.Cv=[(g.vu+b.vu)/2,(g.vv+b.vv)/2];let nx=b.u-g.u,ny=b.v-g.v,nl=hyp(nx,ny);if(nl<.3||nx<0){nx=Math.max(.6,Math.abs(nx));ny=ny*.5;nl=hyp(nx,ny)||1;}g.n=[nx/nl,ny/nl];g.DV=[rr(-.4,.5),g.sd*rr(1.0,1.9)];b.st='eng';ev2.push([g.a,b.a,t,g.tRel]);g.ev=ev2[ev2.length-1];}}
        else if(g.st==='eng'){const b=g.bg;g.Cv[0]+=(g.DV[0]-g.Cv[0])*Math.min(1,2.6*dtR);g.Cv[1]+=(g.DV[1]-g.Cv[1])*Math.min(1,2.6*dtR);g.C[0]+=g.Cv[0]*dtR;g.C[1]+=g.Cv[1]*dtR;
          const k=.12,tu=g.C[0]-g.n[0]*.55,tv=g.C[1]-g.n[1]*.55,bu=g.C[0]+g.n[0]*.55,bv=g.C[1]+g.n[1]*.55;
          g.u+=(tu-g.u)*k;g.v+=(tv-g.v)*k;b.u+=(bu-b.u)*k;b.v+=(bv-b.v)*k;g.vu=b.vu=g.Cv[0];g.vv=b.vv=g.Cv[1];
          if(t>=g.tRel){g.st='chase';b.st='trail';if(g.ev)g.ev[3]=t;}}
        else chase(g,t,rp0,rv,false);   /* shed: after him, taking an angle, for as long as the play lasts */
        g.out.push([g.u,g.v]);}
      for(const g of PG){if(t<c.tk-60){g.out.push([g.u,g.v]);continue;}
        if(t<tl){const dx=g.P[0]-g.u,dy=g.P[1]-g.v,d=hyp(dx,dy);if(d>.6)drive(g,dx/d*g.vt,dy/d*g.vt,g.vt);else drive(g,g.vu*.9,g.vv*.9,g.vt);}else chase(g,t,rp0,rv,true);g.out.push([g.u,g.v]);}
      for(const b of BL.values()){
        if(b.st==='hold'){if(t>=tStartB)b.st='go';else{b.out.push([b.u,b.v]);continue;}}
        if(b.st==='go'){const g=b.d,Eb=[b.E[0]+.9,b.E[1]],dx=Eb[0]-b.u,dy=Eb[1]-b.v,d=hyp(dx,dy),tr=Math.max(.2,SEC(g.tArr-t));const sp=clamp(d/tr,1.4,b.vt);toward(b,Eb,sp,.15);}
        else if(b.st==='trail'){const late=t>=te2;toward(b,[rp0[0]+2.6,rp0[1]+b.sd*3.2],b.vt*(late?.35:.6),late?3:1);}
        b.out.push([b.u,b.v]);}
      for(const s of SP){
        if(t<tStartB){s.out.push([s.u,s.v]);continue;}
        const p=pathAt(Math.min(t+700,tc)),late=t>=te2;toward(s,[p[0]-2.5,clamp(p[1]+s.sd*4.8,-22,22)],s.vt*(late?.35:.85),late?3:.4);s.out.push([s.u,s.v]);}
    }
    const write=g=>{const a=g.a,k=[{t:0,x:S.X(g.out[0][0]),y:S.Y(g.out[0][1]),s:0}];for(let j=1;j<g.out.length;j++){k.push({t:j*dt,x:S.X(g.out[j][0]),y:S.Y(g.out[j][1]),s:0});}k[k.length-1].s=1;a.k=k;};
    [...D,...BL.values(),...SP,...PG].forEach(write);
    {const a=Rt,pre=a.k.filter(k=>k.t<tl-140-1),k=[...pre];for(let j=0;j<Rg.out.length;j++){const tt=j*dt;if(tt<tl-140)continue;k.push({t:tt,x:S.X(Rg.out[j][0]),y:S.Y(Rg.out[j][1]),s:0});}k[k.length-1].s=1;a.k=k;}
    ev2.forEach(e=>ev.push(e));}
  held(S,tl,te2,Rt,{yd:[S.X(uC),-S.dir],gold:1});held(S,te2,te2+320,Rt,{down:1});
  S.kret={car:Rt,tl,allow,pairs:ev,pat,sim:1};S.dur=te2+320;return true;}
/* the same guarantee for the other returns (punts, interceptions): the carrier, the men who tackle (or miss) him and when */
function fvGuard(S,g,i){const B=S.ball||[],p=g.plays[i]||{};if(S.kret||!(p.type==='punt'||p.type==='int'))return S;
  const seg=B.find(b=>b.k==='h'&&b.gold&&b.a&&!b.down);if(!seg||seg.t1-seg.t0<200)return S;const K=FV_RTK,allow=new Map();
  for(const f of S.fx||[])if(f.a&&f.a.tm!==seg.a.tm&&f.t>=seg.t0-1){allow.set(f.a,[Math.max(seg.t0,f.t-1500/K),1e9]);}   /* (the man who makes the stop closes the whole way in: he is never pushed aside on his approach) */
  S.kret={car:seg.a,tl:seg.t0,allow,pairs:[],guard:1};for(let k=0;k<3;k++)fvRepel(S);return S;}
/* keep a clear gap on screen between the ball carrier and anyone who isn't making (or missing) the tackle at that moment:
   a man who would overlap him is eased out of the way (and his blocking partner with him), smoothly, a few tenths early.
   The field is drawn compressed across its width, so the gap is measured the way it looks: sideways yards count about half */
function fvRepel(S){const R0=S.kret;if(!R0||R0.sim)return S;const car=R0.car,LAT=.49,t0=R0.tl,t1=S.dur,step=20,n=Math.round((t1-t0)/step)+1,K2=Math.round(300/step);
  const engaged=(a,t)=>{for(const e of R0.pairs)if((e[0]===a||e[1]===a)&&t>=e[2]&&t<=e[3])return e[0]===a?e[1]:e[0];return null;};
  const C=[];for(let k=0;k<n;k++)C.push(fvAt(car.k,t0+k*step));
  const off=new Map(),put=(x,k,o)=>{let L=off.get(x);if(!L){L=new Array(n).fill(0);off.set(x,L);}if(Math.abs(o)>Math.abs(L[k]))L[k]=o;};
  for(const a of S.act){if(a===car)continue;const w=R0.allow.get(a),need=a.tm===car.tm?1.7:2.15;
    /* each close pass is one episode: he gives ground to one side (the side he was already on) by just enough */
    let k=0;while(k<n){const t=t0+k*step,q=fvAt(a.k,t),dx=q[0]-C[k][0],dy=q[1]-C[k][1],bad=!(w&&t>=w[0]&&t<=w[1])&&Math.hypot(dx,dy*LAT)<need;if(!bad){k++;continue;}
      let k2=k,best=k,bd=1e9;while(k2<n){const t2=t0+k2*step,q2=fvAt(a.k,t2),ex=q2[0]-C[k2][0],ey=q2[1]-C[k2][1],d=Math.hypot(ex,ey*LAT);if(d>=need||(w&&t2>=w[0]&&t2<=w[1]))break;if(d<bd){bd=d;best=k2;}k2++;}
      const qb=fvAt(a.k,t0+best*step),sd=Math.sign(qb[1]-C[best][1])||(qb[1]<FV_FW/2?1:-1),side=(qb[1]+sd*4>FV_FW-1||qb[1]+sd*4<1)?-sd:sd;
      for(let j=k;j<k2;j++){const tj=t0+j*step,qj=fvAt(a.k,tj),ex=qj[0]-C[j][0],ey=qj[1]-C[j][1],o=side*Math.sqrt(Math.max(0,need*need-ex*ex))/LAT-ey;if(Math.sign(o)!==side)continue;put(a,j,o);const p2=engaged(a,tj);if(p2)put(p2,j,o);}
      k=k2;}}
  off.forEach((L,a)=>{const h=L.map((_,k)=>{let b=0;for(let j=Math.max(0,k-K2);j<=Math.min(n-1,k+K2);j++)if(Math.abs(L[j])>Math.abs(b))b=L[j];return b;});
    const o=h.map((_,k)=>{let s2=0,w2=0;for(let j=Math.max(0,k-7);j<=Math.min(n-1,k+7);j++){const ww=1-Math.abs(j-k)/8;s2+=h[j]*ww;w2+=ww;}return s2/w2;});
    const old=a.k.slice(),out=old.filter(k=>k.t<t0);for(let k=0;k<n;k++){const t=t0+k*step,q=fvAt(old,t);out.push({t,x:q[0],y:clamp(q[1]+o[k],.8,FV_FW-.8),s:0});}
    const last=old[old.length-1];if(last.t>t1)out.push({...last});a.k=out;});
  return S;}
/* Every man keeps working until the whistle. The choreography is written as jobs (a route, a block, a rush, a drop into coverage)
   and a job ends when its script ends, which is usually before the play does: the line after a throw, a quarterback after a
   handoff, a deep safety after the ball is gone, the wall on a return while the kick is in the air. A man with no job left used to
   stay at rest at the end of his last one. Wherever one is parked while the play is live, his next job is now the one a man in his
   position really has, picked from the play as it stands at that moment and run with his own speed and acceleration:
     - the team without the ball, once somebody has it: run him down (a tackler goes to where he is going, and stops when he is on him);
     - the ball in the air: break on it, or work toward where it comes down;
     - before a throw, a coverage man shuffles with the quarterback's eyes, and a protector goes to the nearest rusher;
     - the team with the ball: take on the nearest defender (the pair works down the field, whoever is winning the fight driving the
       other, so a block is a push, not a stalemate) or, with nobody to block, trail the play and look for someone;
   Nothing here decides an outcome: the carrier's path, the hits, the catch and the final spot are untouched, and each man's later
   scripted path is blended back in. */
function fvContinue(S,g,i,ko){
  const pl0=g.plays[i]||{};if(pl0.type==='kneel'||pl0.type==='spike')return S;
  const K=FV_RTK,rs=ms=>ms/K,B=S.ball||[],R=seeded(g.id*7717+i*31+(ko||0)+9),st=40;
  const sn=B.find(b=>b.sp==='snap'),air=B.find(b=>b.k==='a'),thr=B.find(b=>b.sp==='thr');
  const hs=B.filter(b=>b.k==='h'&&b.a),endSeg=[...hs].reverse().find(b=>b.down||b.gold)||hs[hs.length-1];
  const tS=(sn?sn.t1:air?air.t0:0)+rs(150),tE=(endSeg?endSeg.t0:S.dur)-rs(80);if(!(tE-tS>rs(500)))return S;
  const holder=t=>{let c=null;for(const s of hs)if(t>=s.t0-1&&t<=s.t1+1&&!s.down)c=s;return c;};
  const focus=t=>{const q=fvBall(S,t,t);return q?[q.x,q.y]:[S.P0,S.by!=null?S.by:FV_FW/2];};
  const downs=(S.mv||[]).filter(e=>e.kind==='down'&&e.a),dir=S.dir||1;
  const hitT=new Map();for(const f of S.fx||[])if(f.a&&!hitT.has(f.a))hitT.set(f.a,f.t);
  const blkOf=pl=>pl?av(pl,'rbk')*.45+av(pl,'pbk')*.15+av(pl,'str')*.25+av(pl,'awr')*.15:65,shdOf=pl=>pl?av(pl,'bsh')*.5+av(pl,'str')*.35+av(pl,'pmv')*.15:65;

  for(const a of S.act){if(!a.k||a.k.length<2)continue;
    const pl=fvActPl(S,a),vmax=Math.max(.004,fvTop(pl)*K/1000),amx=Math.max(1e-6,fvAcc(pl)*.65*K*K/1e6);
    const inDown=t=>downs.some(e=>e.a===a&&t>=e.t0-rs(80)&&t<=e.t1+rs(60));
    /* where is he parked? (a stretch at rest, in the play, not on the ground, not the man who made the stop after his hit) */
    const sp=[],T=[],ht=hitT.get(a);for(let t=tS;t<tE;t+=st){if(ht!=null&&t>=ht-rs(60))break;const q=fvAt(a.k,t),q2=fvAt(a.k,t+st);T.push(t);sp.push(Math.hypot(q2[0]-q[0],q2[1]-q[1])/(st*K/1000));}
    const runs=[];let u=-1;for(let j=0;j<=sp.length;j++){const hh=j<sp.length?holder(T[j]):null,still=j<sp.length&&sp[j]<.6&&!inDown(T[j])&&!(hh&&hh.a===a);if(still&&u<0)u=j;else if(!still&&u>=0){if((T[j-1]-T[u])*K>=420)runs.push([T[u],T[j-1]+st]);u=-1;}}
    const r=a.key.slice(1),isRet=/^(qR|rR)/.test(r);
    const inRushRole=!!(S.rushT&&(S.rushT.rushers.has(a)||S.rushT.blockers.has(a)));
    for(let [ua,va] of runs){
      /* pass rushers and pass protectors are authored by fvRush during the dropback: never pull a blocked rusher off his block to camp in front of the QB */
      if(inRushRole&&S.rushT&&ua<S.rushT.tR+rs(80)){ua=Math.max(ua,S.rushT.tR+rs(80));}
      /* the man who makes a hit must be where the hit is when it comes: his own job is untouched in the stretch before it */
      if(ht!=null)va=Math.min(va,ht-rs(1000));
      /* nor the man who is about to get the ball (a receiver waiting at the catch point) before he has it */
      {const fh=hs.filter(b=>b.a===a&&b.t0>ua).map(b=>b.t0);if(fh.length)va=Math.min(va,Math.min(...fh)-rs(1000));}
      if(va-ua<rs(300))continue;
      let pos=fvAt(a.k,ua),pb=fvAt(a.k,ua-st*3),vel=[(pos[0]-pb[0])/(st*3),(pos[1]-pb[1])/(st*3)];const pts=[{t:ua,x:pos[0],y:pos[1]}],p0=pos.slice();

      for(let t=ua;t<va;t+=st){
        const h=holder(t),F=focus(t),car=h?h.a:null,carP=car?fvAt(car.k,t):null;
        /* a QB in his dropback (h.mute or before thr.t0) is NOT an open-field ball carrier for parked defenders to swarm through blocks */
        const liveCar=car&&!h.mute&&!(thr&&t<thr.t0)?car:null;
        const others=S.act.filter(o=>o!==a&&o.tm!==a.tm),near=(()=>{let bd=1e9,bo=null,bq=null;for(const o of others){const q=fvAt(o.k,t),d=Math.hypot(q[0]-pos[0],q[1]-pos[1]);if(d<bd){bd=d;bo=o;bq=q;}}return {d:bd,o:bo,q:bq};})();
        let aim=null,sf=.9,stop=1.2,grind=false;
        if(liveCar&&liveCar.tm!==a.tm){/* run him down aggressively: never escort from a yard away */const d=Math.hypot(carP[0]-pos[0],carP[1]-pos[1]),cv=(()=>{const c2=fvAt(car.k,t+st*3);return [(c2[0]-carP[0])/(st*3),(c2[1]-carP[1])/(st*3)];})(),lead=Math.min(1200,d/vmax)*.65;aim=[carP[0]+cv[0]*lead,carP[1]+cv[1]*lead];sf=.98;stop=.55;}
        else if(liveCar){/* his man has the ball: block for him */if(near.d<7){const u0=n2b(F[0]-near.q[0],F[1]-near.q[1]);aim=[near.q[0]-u0[0]*.9,near.q[1]-u0[1]*.9];sf=.85;stop=.3;grind=near.d<2.1?near:null;}else{aim=[carP[0]-dir*5,carP[1]];sf=.5;stop=1.5;}}
        else if(thr&&t>=thr.t0){/* the ball is in the air */
          if(a.tm!==S.ot){const B2=thr.B||F;aim=[B2[0],B2[1]];sf=.85;stop=2.4;}
          else if(near.d<2.1){aim=near.q;grind=near;sf=.8;stop=.3;}
          else{aim=[F[0]-dir*6,F[1]];sf=.55;stop=2;}}
        else if(thr&&a.tm!==S.ot){/* before the throw, coverage and the rush: stay with the quarterback's eyes and the play */aim=[p0[0],p0[1]+(F[1]-p0[1])*.14];sf=.25;stop=.15;}
        else if(thr){if(near.d<6){aim=near.q;grind=near.d<2.1?near:null;sf=.8;stop=.3;}else{aim=[p0[0],p0[1]+(F[1]-p0[1])*.1];sf=.25;stop=.15;}}
        else if(isRet){aim=null;}
        else{aim=[F[0]-(a.tm===S.ot?dir:-dir)*(a.tm===S.ot?4:-3),F[1]];sf=.55;stop=2;}
        let want=[0,0];
        if(grind){/* a block is a fight, not a stalemate: the pair works along together, the winner driving the loser */
          const o=grind.o,off=a.tm===S.ot?a:o,def=off===a?o:a,pOff=fvActPl(S,off),pDef=fvActPl(S,def),d0=(blkOf(pOff)-shdOf(pDef));
          const win=clamp(d0*.045+(R()-.5)*.25,-1,1),vd=vmax*(.16+.14*Math.abs(win)),sg=(win>=0?1:-1)*dir;
          const ux=sg*.8,uy=(F[1]-pos[1])*.04;
          want=[ux*vd,uy*vd*.1];
          const dx=grind.q[0]-pos[0],dy=grind.q[1]-pos[1],dd=Math.hypot(dx,dy);if(dd>1.15){want[0]+=dx/dd*vmax*.6;want[1]+=dy/dd*vmax*.6;}else if(dd<.7&&dd>1e-3){want[0]-=dx/dd*vmax*.3;want[1]-=dy/dd*vmax*.3;}}
        else if(aim){const dx=aim[0]-pos[0],dy=aim[1]-pos[1],dd=Math.hypot(dx,dy);if(dd>stop){const sp2=Math.min(vmax*sf,dd/(rs(260)));want=[dx/dd*sp2,dy/dd*sp2];}}
        const dvx=want[0]-vel[0],dvy=want[1]-vel[1],dv=Math.hypot(dvx,dvy),lim=amx*st*(Math.hypot(...want)<Math.hypot(...vel)?1.8:1),f=dv>lim?lim/dv:1;vel=[vel[0]+dvx*f,vel[1]+dvy*f];
        pos=[clamp(pos[0]+vel[0]*st,-10.3,110.3),clamp(pos[1]+vel[1]*st,.8,FV_FW-.8)];
        /* bodies take up room */
        for(const o of S.act){if(o===a)continue;const q=fvAt(o.k,t),dx=pos[0]-q[0],dy=pos[1]-q[1],dd=Math.hypot(dx,dy),r0=o.tm===a.tm?.95:(grind&&grind.o===o?.75:.9);if(dd<r0&&dd>1e-3){pos[0]+=dx/dd*(r0-dd)*.5;pos[1]+=dy/dd*(r0-dd)*.5;}}
        pts.push({t:t+st,x:pos[0],y:pos[1]});}
      const at=t=>{if(t<=pts[0].t)return [pts[0].x,pts[0].y];for(let j=1;j<pts.length;j++)if(t<=pts[j].t){const a0=pts[j-1],b0=pts[j],f=(t-a0.t)/(b0.t-a0.t);return [a0.x+(b0.x-a0.x)*f,a0.y+(b0.y-a0.y)*f];}const l=pts[pts.length-1];return [l.x,l.y];};
      const holdEnd=ht==null&&!hs.some(b=>b.a===a&&b.t0>ua)&&va>=tE-st*2;
      try{fvSplice(a,ua,va,at,rs(420),holdEnd);}catch(e){softErr('fvSplice',e);}}}
  return S;}
/* receivers: a release off the line. A man with a defender up on him at the snap does not just run his route from his stance: he
   jabs to the side the defender is not shading, sized by his release rating. (The routes' own cuts already carry a plant: the
   route builder slows a man into a sharp break and brings him back up, which I measured before touching anything.) The route's
   shape, its endpoints and the time he reaches the catch point are untouched */
function fvReceivers(S,g,i,ko){
  const p=ko?null:g.plays[i];if(!p)return S;const B=S.ball,sn=B.find(b=>b.sp==='snap'),th=B.find(b=>b.sp==='thr');if(!sn)return S;
  const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*5309+i*19),ts=sn.t1;
  if(!th){/* a punt: each gunner has a jammer in his face and works free of him */
    for(const a of S.act.filter(x=>/^pG\d/.test(x.key.slice(1)))){const jm=S.act.filter(x=>x.tm!==a.tm&&/^qJ/.test(x.key.slice(1))).sort((x,y)=>{const A=fvAt(a.k,ts),X=fvAt(x.k,ts),Y=fvAt(y.k,ts);return Math.hypot(X[0]-A[0],X[1]-A[1])-Math.hypot(Y[0]-A[0],Y[1]-A[1]);})[0];if(!jm)continue;
      const q0=fvAt(a.k,ts),cq=fvAt(jm.k,ts),pl=fvActPl(S,a),side=-(Math.sign(cq[1]-q0[1])||(R()<.5?1:-1)),amp=clamp(.55+((pl?av(pl,'rls'):70)-70)*.014,.3,1),t0=ts+rs(40),t1=ts+rs(380),kk=a.k.slice();
      try{fvSplice(a,t0,t1,t=>{const q=fvAt(kk,t),f=clamp((t-t0)/(t1-t0),0,1);return [q[0],q[1]+side*amp*Math.sin(Math.PI*f)*(1-.2*f)];},rs(200),false);}catch(e){softErr('fvSplice',e);}}
    return S;}
  const rcv=S.act.filter(a=>a.tm===S.ot&&/^o(W\d|TE|RB)$/.test(a.key.slice(1))),dfs=S.act.filter(a=>a.tm!==S.ot);
  {const T=p.m&&p.m.tg!=null?rcv.find(a=>(fvActPl(S,a)||{}).id===p.m.tg&&!/RB/.test(a.key)):null;
    if(T&&th.t1>ts){const tc=th.t1,P0=fvAt(T.k,ts),C=fvAt(T.k,tc),Tr=(tc-ts)*K/1000,L0=Math.hypot(C[0]-P0[0],C[1]-P0[1]),dep=S.dir*(C[0]-S.P0);
      if(Tr>.9&&L0/Tr<4.2&&dep>=-1&&!/\.(bub|scr)/.test((p.m&&p.m.pc)||'')){const vf=5.8,vb=3.2;let h=3;const L1=()=>Math.hypot(C[0]+S.dir*h-P0[0],C[1]-P0[1]);
        while(h>.8&&(L1()/vf+h/vb)>Tr*.92)h-=.2;
        if(L1()/vf+h/vb<=Tr*.92){const M=[C[0]+S.dir*h,C[1]],tm=ts+rs(L1()/vf*1000),tb=tm+rs(h/vb*1000),sm=f=>f*f*(3-2*f),old=T.k.slice();
          try{fvSplice(T,ts,tc,t=>{if(t<=tm){const e=sm(clamp((t-ts)/(tm-ts),0,1));return [P0[0]+(M[0]-P0[0])*e,P0[1]+(M[1]-P0[1])*e];}
              if(t<=tb){const e=sm(clamp((t-tm)/(tb-tm),0,1));return [M[0]+(C[0]-M[0])*e,M[1]+(C[1]-M[1])*e];}return C;},rs(120),false);}catch(e){T.k=old;}}}}}
  for(const a of rcv){
    const pl=fvActPl(S,a);
    /* (1) the release */
    const q0=fvAt(a.k,ts);let cov=null,cd=1e9;for(const d of dfs){if(/^(dL|dS)/.test(d.key.slice(1)))continue;const q=fvAt(d.k,ts),dd=Math.hypot(q[0]-q0[0],q[1]-q0[1]);if(dd<cd){cd=dd;cov=d;}}
    if(cov&&cd<2.8&&!/RB/.test(a.key)){const cq=fvAt(cov.k,ts),side=-(Math.sign(cq[1]-q0[1])||(R()<.5?1:-1)),amp=clamp(.5+((pl?av(pl,'rls'):70)-70)*.014,.28,.95)*(cd<1.6?1:.75),t0=ts+rs(50),t1=ts+rs(300);
      const kk=a.k.slice();try{fvSplice(a,t0,t1,t=>{const q=fvAt(kk,t),f=clamp((t-t0)/(t1-t0),0,1);return [q[0],q[1]+side*amp*Math.sin(Math.PI*f)*(1-.15*f)];},rs(160),false);}catch(e){softErr('fvSplice',e);}
      /* the press: a corner who jams him at the line (press rating against his release) holds him up for a beat */
      const cpl=fvActPl(S,cov),jam=clamp(((cpl?av(cpl,'prs'):70)-(pl?av(pl,'rls'):70))*.012,0,.45)*(cd<1.8?1:.5);
      if(jam>.04){const j0=ts+rs(40),j1=ts+rs(560),jk=a.k.slice();try{fvSplice(a,j0,j1,t=>{const f=clamp((t-j0)/(j1-j0),0,1);return fvAt(jk,ts+(t-ts)*(1-jam*(1-f*f)));},rs(260),false);}catch(e){softErr('fvSplice',e);}}}
  }
  return S;}
/* the run game up front: combination blocks and the second level, and the defense reading and reacting. Where the game has the
   play running at a hole, the two linemen nearest it who are not pulling double the defensive lineman across from them (the
   pair drives him as the line fights decided), then the inside man climbs off him to the linebacker and takes him on; the
   linebackers take a read step to the play and flow, and the safeties step down. Nobody here decides the yards, the tackler
   or the tackle: any man who makes a hit is left alone */
function fvRunBlocks(S,g,i,ko){
  const p=ko?null:g.plays[i];if(!p||!S.rc)return S;const rc=S.rc,B=S.ball,sn=B.find(b=>b.sp==='snap');if(!sn||B.some(b=>b.sp==='thr'))return S;
  const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*6277+i*23),ts=sn.t1,hit=new Set((S.fx||[]).filter(f=>f.a).map(f=>f.a)),dir=S.dir,by=S.by;
  const OL=[0,1,2,3,4].map(j=>S.act.find(a=>a.key.slice(1)==='oL'+j)).filter(Boolean),dfs=S.act.filter(a=>a.tm!==S.ot),DL=dfs.filter(a=>/^dL/.test(a.key.slice(1))),LB=dfs.filter(a=>/^(dB|dN)/.test(a.key.slice(1))),SF=dfs.filter(a=>/^dS/.test(a.key.slice(1)));
  const hole=by+(rc.vg||0),tEnd=Math.max(rc.te||0,ts+rs(1100)),pull=new Set(rc.pullers||[]);if(OL.length<5)return S;
  /* the defense reads: linebackers step to the play and flow with it, safeties come down */
  for(const a of LB){if(hit.has(a))continue;const q=fvAt(a.k,ts+rs(200)),t0=ts+rs(180),t1=ts+rs(620),old=a.k.slice(),sg=Math.sign(hole-q[1])||1,lat=Math.min(1.3,Math.abs(hole-q[1])*.25);
    try{fvSplice(a,t0,t1,t=>{const o=fvAt(old,t),f=clamp((t-t0)/(t1-t0),0,1),e=f*f*(3-2*f);return [o[0]+dir*-.3*e,o[1]+sg*lat*e];},rs(260),false);}catch(e){softErr('fvSplice',e);}}
  for(const a of SF){if(hit.has(a))continue;const t0=ts+rs(250),t1=ts+rs(700),old=a.k.slice();try{fvSplice(a,t0,t1,t=>{const o=fvAt(old,t),f=clamp((t-t0)/(t1-t0),0,1),e=f*f*(3-2*f);return [o[0]-dir*.9*e,o[1]];},rs(260),false);}catch(e){softErr('fvSplice',e);}}
  /* receivers block: the man on the play side stalks the corner, getting into him and driving him off the edge; the man on the
     far side cracks back on the nearest linebacker or safety coming down. The runner's lane is what the pair works to keep open */
  {const car=B.filter(b=>b.k==='h'&&b.a&&b.t1-b.t0>rs(300)).map(b=>b.a).find(a=>a.tm===S.ot&&!/^oQB/.test(a.key.slice(1)))||null;
    const W=S.act.filter(a=>a.tm===S.ot&&/^oW\d/.test(a.key.slice(1))&&!B.some(b=>b.k==='h'&&b.a===a)),sm=f=>f*f*(3-2*f);
    const used=new Set();
    for(const w of W){if(!car)break;const q0=fvAt(w.k,ts+rs(150)),far=Math.abs(q0[1]-hole)>14&&/^(oz|str|tos|swp|pow|ctr)$/.test(rc.c||'');
      const pool=(far?[...LB,...SF]:dfs.filter(d=>/^(dC|dN|dS)/.test(d.key.slice(1)))).filter(d=>!hit.has(d)&&d!==rc.tk&&!used.has(d));
      const d=pool.map(x=>({x,q:fvAt(x.k,ts+rs(300))})).filter(z=>Math.abs(z.q[1]-q0[1])<(far?16:9)).sort((a,b2)=>Math.hypot(a.q[0]-q0[0],a.q[1]-q0[1])-Math.hypot(b2.q[0]-q0[0],b2.q[1]-q0[1]))[0];
      if(!d)continue;used.add(d.x);
      const dOld=d.x.k.slice(),wOld=w.k.slice(),tEng=ts+rs(far?760+R()*220:520+R()*220),tEnd2=Math.max(tEnd,tEng+rs(500)),pw=fvActPl(S,w),pd=fvActPl(S,d.x);
      const win=clamp(((pw?av(pw,'str')*.4+av(pw,'rbk')*.3+av(pw,'awr')*.3:65)-(pd?av(pd,'str')*.5+av(pd,'tak')*.3+av(pd,'awr')*.2:65))*.05,-1,1),vd=1+1.2*Math.max(0,win)+(win<0?.3*win:0);
      const dpos=t=>{const o=fvAt(dOld,t),c=fvAt(car.k,t),sgn=Math.sign(o[1]-c[1])||1,f=sm(clamp((t-tEng)/(tEnd2-tEng),0,1));return [o[0]+dir*.5*f*(win>=0?1:-1),o[1]+sgn*vd*f*(win>=0?1:.3)];};
      const wpos=t=>{const dp=dpos(t),c=fvAt(car.k,t),u=n2b(c[0]-dp[0],c[1]-dp[1]),w0=fvAt(wOld,t),f=sm(clamp((t-ts)/(tEng-ts),0,1));return [w0[0]+(dp[0]+u[0]*.9-w0[0])*f,w0[1]+(dp[1]+u[1]*.9-w0[1])*f];};
      try{fvSplice(d.x,tEng-rs(260),tEnd2,dpos,rs(300),true);fvSplice(w,ts+rs(120),tEnd2,wpos,rs(300),true);}catch(e){console.warn(e);}}}
  /* the double team and the climb */
  const cand=OL.filter(a=>!pull.has(a)).map(a=>({a,v:fvAt(a.k,ts+rs(150))[1]})).sort((x,y)=>Math.abs(x.v-hole)-Math.abs(y.v-hole));
  if(cand.length<2||!/^(iz|oz|str|div|pow|trp|ctr|drw)$|^$/.test(rc.c||''))return S;
  const A=cand[0],Bk=cand[1];if(Math.abs(A.v-Bk.v)>2.6)return S;
  const mid=[(fvAt(A.a.k,ts+rs(200))[0]+fvAt(Bk.a.k,ts+rs(200))[0])/2,(A.v+Bk.v)/2],dt=DL.filter(d=>!hit.has(d)).map(d=>({d,q:fvAt(d.k,ts+rs(200))})).filter(z=>Math.hypot(z.q[0]-mid[0],z.q[1]-mid[1])<3).sort((x,y)=>Math.hypot(x.q[0]-mid[0],x.q[1]-mid[1])-Math.hypot(y.q[0]-mid[0],y.q[1]-mid[1]))[0];
  if(!dt)return S;
  const eo=(p.fe&&p.fe.o)||[],ia=OL.indexOf(A.a),ib=OL.indexOf(Bk.a),ibkA=((fvActPl(S,A.a)?av(fvActPl(S,A.a),'ibk'):70)+(fvActPl(S,Bk.a)?av(fvActPl(S,Bk.a),'ibk'):70)-140)*.006,mDrive=clamp(.95*(((eo[ia]??.4)+(eo[ib]??.4))/2)+.35+ibkA,-.8,2.1);
  const tE0=ts+rs(200),tC=tE0+rs(560+R()*260);
  /* the climber: the man on the side nearer the second level */
  const lbs=LB.filter(l=>!hit.has(l)).map(l=>({l,q:fvAt(l.k,tC)})).filter(z=>Math.abs(z.q[1]-mid[1])<7).sort((x,y)=>Math.hypot(x.q[0]-mid[0],x.q[1]-mid[1])-Math.hypot(y.q[0]-mid[0],y.q[1]-mid[1]))[0];
  const lb=lbs?lbs.l:null,climber=lb?(Math.abs(A.v-fvAt(lb.k,tC)[1])<=Math.abs(Bk.v-fvAt(lb.k,tC)[1])?A.a:Bk.a):null,stayer=climber===A.a?Bk.a:A.a;
  const dOld=dt.d.k.slice(),oA=A.a.k.slice(),oB=Bk.a.k.slice(),sm=f=>f*f*(3-2*f);
  const dpos=t=>{const q=fvAt(dOld,t),f=clamp((t-tE0)/rs(450),0,1),drive=dir*mDrive*sm(clamp((t-tE0)/(tEnd-tE0),0,1));return [q[0]+drive*.85,q[1]+(mid[1]-q[1])*.25*sm(f)];};
  /* both on the man: a shoulder each, one either side of him, driving */
  const flank=(a,sgn)=>(t)=>{const d=dpos(t),f=sm(clamp((t-tE0)/rs(380),0,1)),o=fvAt(a===A.a?oA:oB,t);return [o[0]+(d[0]-dir*.95-o[0])*f,o[1]+(d[1]+sgn*.62-o[1])*f];};
  const sA=Math.sign(A.v-mid[1])||1;
  try{
    fvSplice(dt.d,tE0,tEnd,dpos,rs(300),true);
    if(!climber||!lb){fvSplice(A.a,tE0,tEnd,flank(A.a,sA),rs(300),true);fvSplice(Bk.a,tE0,tEnd,flank(Bk.a,-sA),rs(300),true);}
    else{
      const sgn=climber===A.a?sA:-sA;fvSplice(stayer,tE0,tEnd,flank(stayer,-sgn),rs(300),true);
      /* he comes off the double and goes up to the linebacker, then works with him */
      const lOld=lb.k.slice(),tU=tC+rs(520),cA=flank(climber,sgn);
      const cpos=t=>{if(t<=tC)return cA(t);const f=sm(clamp((t-tC)/(tU-tC),0,1)),l=fvAt(lOld,Math.min(t+rs(80),tEnd)),tgt=[l[0]-dir*.9,l[1]],c0=cA(tC);return [c0[0]+(tgt[0]-c0[0])*f,c0[1]+(tgt[1]-c0[1])*f];};
      fvSplice(climber,tE0,tEnd,cpos,rs(300),true);
      const lpos=t=>{const o=fvAt(lOld,t);if(t<=tC+rs(250))return o;const c=cpos(t),f=sm(clamp((t-tC-rs(250))/rs(450),0,1));return [o[0]+(c[0]+dir*.9-o[0])*f*clamp(.9+(((fvActPl(S,climber)?av(fvActPl(S,climber),'ibk'):70)-70)*.008),.55,1.1),o[1]+(c[1]-o[1])*f*.9];};
      fvSplice(lb,tC+rs(200),tEnd,lpos,rs(300),true);}
  }catch(e){console.warn(e);}
  return S;}
/* ---- the quarterback in the pocket ----
   He drops, sets his feet and then makes DECISIONS, not reflexes. At a few moments (his own reaction time, from his pocket
   presence and awareness) he looks at where each rusher is and where he is going, and asks one question: is the spot I am
   standing on about to be taken from me? If it is not, he stays planted: that is the decision. If it is, he weighs the few
   moves a passer really has (step up into the space, slide away along the pocket, or a mix) and takes the one that leaves him
   most room, only if it is clearly better than staying. Once he has chosen he makes that one move, smoothly, and plants again;
   he does not look again until he has finished and had a beat to reset, and he never starts a move in the last instants before
   the throw (a passer who cannot throw on the move, a low "throw on the run", needs longer to be set).
   What he can do is his body and his head: how far a move can take him and how quickly (agility, acceleration, speed), how
   many times he can do it in one dropback, how soon he reads the pressure (pocket presence, awareness). A mobile
   quarterback gets out of trouble the pocket would otherwise have trapped him in; a statue sees it just as well and
   cannot do as much about it. On a sack the depth of the hit is the game's, so he moves only along the line; a scramble starts
   from wherever he stands when the pocket breaks */
function fvPocket(S,c){
  const {QB,plans,ts,tR,isSack,isScr,bz}=c,K=FV_RTK,rs=ms=>ms/K,dir=S.dir,SEC=ms=>ms*K/1000;
  const pl=fvActPl(S,QB),A_=k=>pl?av(pl,k):70;
  const rec=clamp((A_('pkt')*.6+A_('awr')*.4-52)/42,0,1),mob=clamp((A_('agi')*.4+A_('acc')*.3+A_('spd')*.3-48)/44,0,1),tor=clamp((A_('tor')-55)/38,0,1);
  const react=.6-.4*rec,spdM=2.3+2.5*mob,reach=.8+1.7*mob,cool=.5-.22*rec,maxMan=1+(mob>.4?1:0)+(mob>.78?1:0),noGo=.2+.2*(1-tor);
  const qk=QB.k.slice(),base=t=>fvAt(qk,t),st=20;
  let tSet=ts+rs(900);for(let t=ts+rs(260);t<tR-rs(300);t+=st){const q=fvAt(qk,t),q2=fvAt(qk,t+st);if(Math.hypot(q2[0]-q[0],q2[1]-q[1])/(st*K/1000)<1.2){tSet=t;break;}}
  const rush=plans.map(P=>({pos:P.pos,w:P.j===c.w?1.35:1})).concat((c.bzPlans||[]).map(bp=>({pos:bp.pos,w:bp.win?1.3:1.05}))).concat(bz&&!(c.bzPlans||[]).some(bp=>bp.bzA===bz)?[{pos:t=>fvAt(bz.k,t),w:1.25}]:[]);
  const lastGo=tR-rs((noGo)*1000);if(!(lastGo-tSet>rs(250))){return S;}
  const Q0=base(tSet);
  const vOf=(r,t)=>{const a=r.pos(t-rs(150)),b=r.pos(t);return [(b[0]-a[0])/SEC(150),(b[1]-a[1])/SEC(150)];};
  /* how much of the space around a spot is being taken: every rusher counts by where he will be a moment from now, if he keeps doing what he is doing */
  const threat=(t,cp,H)=>{let s=0;for(const r of rush){const z=r.pos(t),v=vOf(r,t),zx=z[0]+v[0]*H,zy=z[1]+v[1]*H,d=Math.hypot(zx-cp[0],zy-cp[1]);if(d<5.0){const g=(5.0-d)/5.0;s+=g*g*r.w;}}return s;};
  const moves=[];let nMan=0,cd=tSet+rs(react*1000);   /* the offset from his drop path, sampled */
  const sm=f=>f<=0?0:f>=1?1:f*f*(3-2*f);
  const offAt=t=>{let prev=[0,0];for(const m of moves){if(t<=m.t0)return prev;if(t<m.t1){const f=sm((t-m.t0)/(m.t1-m.t0));return [prev[0]+(m.to[0]-prev[0])*f,prev[1]+(m.to[1]-prev[1])*f];}prev=m.to;}return prev;};
  for(let t=tSet;t<=lastGo;t+=rs(100)){
    if(t<cd||nMan>=maxMan)continue;if(moves.length&&t<moves[moves.length-1].t1)continue;
    const of=offAt(t),q=[base(t)[0]+of[0],base(t)[1]+of[1]],H=react+1.0,T0=threat(t,q,H);
    if(T0<(c.trig||.05)+.03*rec)continue;   /* nothing is taking his spot: he stays planted (a steadier man waits for it to be real) */
    const m=clamp(T0*reach*1.6,.6,reach),cands=isSack||isScr?[[0,1],[0,-1]]:[[1,0],[0,1],[0,-1],[.7,.7],[.7,-.7]];
    let best=null,bs=T0-(c.mar||.012);   /* it has to be clearly better than staying */
    /* the step-up: the rush is coming round the outside, level with him or past him, and the spot ahead is still clear of anyone: he climbs into it */
    if(!isSack&&!isScr){const cpF=[q[0]+dir*Math.min(m,1.5),q[1]],depF=(cpF[0]-S.P0)*dir;
      if(depF<=-3.0&&depF>=((base(t)[0]-S.P0)*dir)-.2){let nOut=9,nMid=9,nF=9;for(const r of rush){const z=r.pos(t),v=vOf(r,t),zx=z[0]+v[0]*H,zy=z[1]+v[1]*H,dd=Math.hypot(zx-q[0],zy-q[1]);
          if(Math.abs(zy-q[1])>=1.8)nOut=Math.min(nOut,dd);else nMid=Math.min(nMid,dd);nF=Math.min(nF,Math.hypot(zx-cpF[0],zy-cpF[1]));}
        if(nOut<3.8&&nMid>3.4&&nF>=2.3&&T0>.07)best=[[1,0],cpF];}}
    if(!best)for(const v of cands){const cp=[q[0]+dir*v[0]*m,q[1]+v[1]*m],dep=(cp[0]-S.P0)*dir;
      if(dep>-1.8||dep<((base(t)[0]-S.P0)*dir)-.9||Math.abs(cp[1]-Q0[1])>2.6+1.4*mob||cp[1]<2||cp[1]>FV_FW-2){continue;}
      const sc=threat(t,cp,H)+.04*m*(v[0]?1:.8)+(moves.length&&v[1]&&Math.sign(v[1])===-Math.sign(moves[moves.length-1].to[1]-(moves.length>1?moves[moves.length-2].to[1]:0))?.3:0);   /* (turning back the way he came is only for a pocket that has really changed) */if(sc<bs){bs=sc;best=[v,cp];}}
    if(!best){   /* (the threat sum is flat when men close on both sides: he still looks for the spot with the most room, forward first, and goes there only if it is clearly roomier) */
      const nd=cp=>{let d=9;for(const r of rush){const z=r.pos(t),v=vOf(r,t),zx=z[0]+v[0]*H,zy=z[1]+v[1]*H,dd=Math.hypot(zx-cp[0],zy-cp[1]);if(dd<d)d=dd;}return d;},n0=nd(q);
      if(n0<3.4){let bn=n0+.35+.25*rec;for(const v of cands){const cp=[q[0]+dir*v[0]*m,q[1]+v[1]*m],dep=(cp[0]-S.P0)*dir;if(dep>-1.8||dep<((base(t)[0]-S.P0)*dir)-.9||Math.abs(cp[1]-Q0[1])>2.6+1.4*mob||cp[1]<2||cp[1]>FV_FW-2)continue;const sc=nd(cp)+(v[0]?.2:0);if(sc>bn){bn=sc;best=[v,cp];}}}}
    if(!best)continue;
    let to0=[best[1][0]-base(t)[0],best[1][1]-base(t)[1]];const avail=SEC(tR-rs(180)-t),dur0=Math.max(.3,m/spdM);
    /* the time he has is the time he has: a quick man covers more of the move before the throw than a slow one */
    let dur=dur0;if(avail<.25)continue;if(dur0>avail){const f=Math.min(1,spdM*avail/m);to0=[of[0]+(to0[0]-of[0])*f,of[1]+(to0[1]-of[1])*f];dur=avail;}
    moves.push({t0:t,t1:t+rs(dur*1000),to:to0,T0,T1:bs,m});nMan++;cd=t+rs((dur+cool)*1000);
  }
  if(!moves.length)return S;
  const t0q=tSet-1,t1q=tR;
  /* (the move eases out before the throw: it is over by then) */
  const at=t=>{const b=base(t),of=offAt(Math.min(t,t1q));return [b[0]+of[0],clamp(b[1]+of[1],1.5,FV_FW-1.5)];};
  fvSplice(QB,t0q,t1q,at,0,true);
  return S;}

/* ---- a punt return, played out as bodies ----
   The result fixes the catch, the return and who makes the stop. From the moment the ball comes down everyone else is a body:
   the coverage unit runs the returner down on an angle (nobody touches him but the men who make the stop), the return men who
   are in front of the coverage find a man and block him, drive him off and release, the rest of the return team turns and runs
   back to the play. Nobody stands still while the play is alive. */
function fvPuntSim(S,c){
  const {cov,pile,blk,trail,Rt,tl,te,rr,sg}=c,FR=FV_RTK,SEC=ms=>ms*FR/1000,dt=25,t0s=Math.max(0,tl-500),tEndS=te+320,N=Math.ceil((tEndS-t0s)/dt)+1,dtR=SEC(dt),hyp=Math.hypot;
  const mk=(a,role)=>{const pl=fvActPl(S,a),q=fvAt(a.k,t0s),q2=fvAt(a.k,t0s+dt),u=(q[0]-S.P0)*S.dir,v=q[1]-S.by;return {a,role,u,v,vu:((q2[0]-q[0])*S.dir)/dtR,vv:(q2[1]-q[1])/dtR,vt:fvTop(pl)*.97,ac:fvAcc(pl)*2.2,st:'go',out:[],pl};};
  const drive=(g,wu,wv,sp)=>{const l=hyp(wu,wv);if(l>sp){wu*=sp/l;wv*=sp/l;}let au=(wu-g.vu)/dtR,av2=(wv-g.vv)/dtR;const al=hyp(au,av2),lim=g.ac*(hyp(wu,wv)<hyp(g.vu,g.vv)?1.6:1);if(al>lim){au*=lim/al;av2*=lim/al;}g.vu+=au*dtR;g.vv+=av2*dtR;g.u+=g.vu*dtR;g.v=clamp(g.v+g.vv*dtR,-24,24);};
  const toward=(g,P,sp,stop)=>{const dx=P[0]-g.u,dy=P[1]-g.v,d=hyp(dx,dy);if(d<=stop){drive(g,g.vu*.85,g.vv*.85,g.vt);return d;}const s=Math.min(sp,Math.max(1.6,(d-stop)*2.6));drive(g,dx/d*s,dy/d*s,g.vt);return d;};
  const Rk=Rt.k.slice(),RU=t=>{const q=fvAt(Rk,t);return [(q[0]-S.P0)*S.dir,q[1]-S.by];};
  const C=cov.map(a=>{const g=mk(a,'c');g.st='chase';return g;}),P=pile.map(a=>mk(a,'p')),B=blk.map(a=>mk(a,'b')),TR=trail.map(a=>mk(a,'t'));
  /* each blocking man takes the coverage man nearest him in front of the returner */
  const taken=new Set();B.forEach(b=>{let best=null,bd=1e9;for(const g of C){if(taken.has(g))continue;const d=hyp(g.u-b.u,(g.v-b.v)*1.2);if(d<bd){bd=d;best=g;}}if(best){taken.add(best);b.tg=best;best.bg=b;}});
  const ev=[];let off=0,lockG=null,lockSgn=0;
  const chase=(g,t,r,rv,tight)=>{const dx=r[0]-g.u,dy=r[1]-g.v,d=hyp(dx,dy),late=t>=te,lead=Math.min(1.0,d/Math.max(4,g.vt)*.7);let aim=[r[0]+rv[0]*lead,r[1]+rv[1]*lead];
    if(!late&&t<(tight?te-260:1e9)&&d<3.6&&d>1e-3){const rl=hyp(rv[0],rv[1])||1,pu=-rv[1]/rl,pv2=rv[0]/rl;if(!g.ss||t>g.ss.until)g.ss={sg:Math.sign(pu*(g.u-r[0])+pv2*(g.v-r[1]))||1,until:t+700};aim=[g.u+pu*g.ss.sg*3,g.v+pv2*g.ss.sg*3];}
    if(late)toward(g,r,g.vt*.45,tight?1.1:3.2);else toward(g,aim,g.vt*.97,.2);};
  const rOut=[];
  for(let j=0;j<N;j++){const t=t0s+j*dt;
    let base=RU(t),dn=null,dd=9;
    if(t>tl+100&&t<te-500){if(lockG){const dx=lockG.u-base[0],dy=lockG.v-base[1],d=hyp(dx,dy);if(d<6&&dx<4){dd=d;dn=lockSgn;}else lockG=null;}
      if(!lockG){for(const g of [...C,...P]){const dx=g.u-base[0],dy=g.v-base[1],d=hyp(dx,dy);if(d<dd&&d>.2&&dx<3){dd=d;dn=dy;lockG=g;}}if(lockG)lockSgn=dn;}}
    const ramp=clamp((te-300-t)/500,0,1)*clamp((t-tl-100)/300,0,1),tg=dn!=null&&dd<4.2?-(Math.sign(dn)||1)*clamp((4.2-dd)/2.4,0,1)*2*ramp:0;off+=(tg-off)*Math.min(1,dtR/.28);
    const rp0=[base[0],clamp(base[1]+off,-22,22)],b2=RU(t+60),rv=[(b2[0]-base[0])/SEC(60),(b2[1]-base[1])/SEC(60)];rOut.push(rp0);
    for(const g of C){
      if(g.st==='eng'){const b=g.bg;g.Cv[0]+=(g.DV[0]-g.Cv[0])*Math.min(1,2.6*dtR);g.Cv[1]+=(g.DV[1]-g.Cv[1])*Math.min(1,2.6*dtR);g.C[0]+=g.Cv[0]*dtR;g.C[1]+=g.Cv[1]*dtR;const k=.12;
        g.u+=(g.C[0]-g.n[0]*.55-g.u)*k;g.v+=(g.C[1]-g.n[1]*.55-g.v)*k;b.u+=(g.C[0]+g.n[0]*.55-b.u)*k;b.v+=(g.C[1]+g.n[1]*.55-b.v)*k;g.vu=b.vu=g.Cv[0];g.vv=b.vv=g.Cv[1];
        if(t>=g.tRel){g.st='chase';b.st='trail';if(g.ev)g.ev[3]=t;}}
      else chase(g,t,rp0,rv,false);
      g.out.push([g.u,g.v]);}
    for(const g of P){chase(g,t,rp0,rv,true);g.out.push([g.u,g.v]);}
    for(const b of B){
      if(b.st==='eng'){b.out.push([b.u,b.v]);continue;}
      if(b.st==='go'&&b.tg){
        const g=b.tg,d=hyp(g.u-b.u,g.v-b.v),lead=Math.min(1.2,d/Math.max(4,b.vt)*.8),aim=[g.u+g.vu*lead,g.v+g.vv*lead];
        if(d<1.25&&g.st==='chase'&&!g.bdone){g.st='eng';g.bdone=1;b.st='eng';g.t0=t;g.C=[(g.u+b.u)/2,(g.v+b.v)/2];g.Cv=[(g.vu+b.vu)/2,(g.vv+b.vv)/2];let nx=b.u-g.u,ny=b.v-g.v,nl=hyp(nx,ny)||1;g.n=[nx/nl,ny/nl];
          const sd=Math.sign(g.v-rp0[1])||sg();g.DV=[rr(-.3,.4),sd*rr(1.0,1.9)];const pb=b.pl,pg=g.pl,win=((pb?av(pb,'rbk')*.5+av(pb,'str')*.3+av(pb,'awr')*.2:68)-(pg?av(pg,'bsh')*.5+av(pg,'str')*.3+av(pg,'awr')*.2:68));
          g.tRel=Math.min(t+clamp(700+win*14+rr(-150,150),380,1000),te-200);if(g.tRel<t+250)g.tRel=t+250;g.ev=[g.a,b.a,t,g.tRel];ev.push(g.ev);}
        else toward(b,aim,b.vt,.3);}
      else if(b.st==='go'||b.st==='trail'){toward(b,[rp0[0]+2.6,rp0[1]+(b.v>rp0[1]?3.2:-3.2)],b.vt*(t>=te?.35:.6),t>=te?3:1);}
      b.out.push([b.u,b.v]);}
    for(const g of TR){toward(g,[rp0[0]+3,rp0[1]+(g.v>rp0[1]?4:-4)],g.vt*(t>=te?.3:.6),t>=te?3:1);g.out.push([g.u,g.v]);}
  }
  const write=g=>{const a=g.a,k=a.k.filter(q=>q.t<t0s-1);for(let j=0;j<g.out.length;j++)k.push({t:t0s+j*dt,x:S.X(g.out[j][0]),y:S.Y(g.out[j][1]),s:0});k[k.length-1].s=1;a.k=k;};
  [...C,...P,...B,...TR].forEach(write);
  {const k=Rt.k.filter(q=>q.t<t0s-1);for(let j=0;j<rOut.length;j++)k.push({t:t0s+j*dt,x:S.X(rOut[j][0]),y:S.Y(rOut[j][1]),s:0});k[k.length-1].s=1;Rt.k=k;}
  S.kret={car:Rt,tl,allow:new Map(),pairs:ev,pat:'punt',sim:1};
  return S;}

/* ---- the play as decisions (every speed) ----
   The passes above author WHERE each man is meant to be and WHEN (the snap, the catch, the hit, the whistle). Their paths are
   the intent. This pass is where intent meets football sense, and it only ever does three things:
    1. a man who has too much ground to cover in the time he was given gets going earlier (never faster than a body can go)
    2. a man whose job is still to move but whose path has run out (a defender with the ball loose in front of him, a blocker
       with a runner coming past) is given a DECISION: a target chosen once (the runner, the man to block, the spot the ball
       is coming down) and kept until something real changes. A man whose job is to hold (a zone, a pocket, a route run out,
       a block set) holds: standing still when that is the right decision is not a stall
    3. every man is driven along his path as a body with real acceleration, braking and top speed
   Nothing here adds motion for its own sake: no shuffling, no circling, no wobble. Nothing touches the ball, the hits, who made
   them or the yards */
const FV_PAR={am:2.6,br:1.6,sig:.18};
/* the time-smoothing of a sampled path, each point a weighted average of its neighbours (the ends held). Kept out of fvLife: that
   function is too big for the engine to optimise, and this loop was most of its time */
function fvGaussPath(r,WK,ext){const n=r.length,out=new Array(n);let w=0;for(let d=-ext;d<=ext;d++)w+=WK[d+ext];
  for(let j=0;j<n;j++){let x=0,y=0;for(let d=-ext;d<=ext;d++){const jj=j+d,q=r[jj<0?0:jj>=n?n-1:jj],ww=WK[d+ext];x+=q[0]*ww;y+=q[1]*ww;}out[j]=[x/w,y/w];}
  return out;}
/* fvLife's overlap check, for the same reason: every pair of men at every step, closer than a body's width (a teammate) or a
   little less (an opponent), unless skip(a,b,j) says it is contact; each is pushed half the overlap apart, into D. True if any */
function fvCrowd(A,X,D,n,skip){let any=false;const m=A.length;
  for(let j=0;j<n;j++)for(let x=0;x<m;x++){const ax=A[x],px=X[x][j];for(let y=x+1;y<m;y++){const ay=A[y],py=X[y][j],dx=px[0]-py[0],dy=px[1]-py[1],fl3=ax.tm===ay.tm?.8:.62;
      if(dx>=fl3||dx<=-fl3||dy>=fl3||dy<=-fl3)continue;const d=Math.hypot(dx,dy);if(d>=fl3||d<1e-3||skip(ax,ay,j))continue;
      const o=(fl3-d)/2,ux=dx/d,uy=dy/d,dX=D[x],dY=D[y];dX[j*2]+=ux*o;dX[j*2+1]+=uy*o;dY[j*2]-=ux*o;dY[j*2+1]-=uy*o;any=true;}}
  return any;}
function fvLife(S,g,i,ko){
  const pl0=g.plays[i]||{};
  if(!S||S.bad||!S.act||!S.act.length||!(S.dur>0)||pl0.type==='kneel'||pl0.type==='spike')return S;
  const K=FV_RTK,rs=ms=>ms/K,st=10,n=Math.ceil(S.dur/st)+1,dtR=st*K/1000,A=S.act,B=S.ball||[],dir=S.dir||1,ot=S.ot,sm=f=>f<=0?0:f>=1?1:f*f*(3-2*f);

  const sn=B.find(b=>b.sp==='snap'),thr=B.find(b=>b.sp==='thr'),boot=B.find(b=>b.k==='a'&&b.sp==='boot'),kicks=!!(S.kick||ko||/^(punt|fg|miss)$/.test(pl0.type));
  const tS=sn?sn.t1:0,dnSeg=B.find(b=>b.k==='h'&&b.down&&b.a);
  let tEnd=Math.min(S.dur,dnSeg?dnSeg.t0:(thr&&!B.some(b=>b.k==='h'&&b.t0>=thr.t1-1))?thr.t1+rs(250):(boot&&kicks&&(ko===2||/^(fg|miss)$/.test(pl0.type)||!B.some(b=>b.k==='h'&&b.t0>=boot.t1-1)))?boot.t1+rs(250):S.dur);
  if(pl0.type==='td'&&!dnSeg){for(const b of B){if(b.k!=='h'||!b.a)continue;const dC=b.a.tm===ot?dir:-dir,gx=dC>0?100:0;for(let t=b.t0;t<=b.t1;t+=20){if(dC*(fvAt(b.a.k,t)[0]-gx)>=0){tEnd=Math.min(tEnd,t);break;}}}}
  const jEnd=Math.min(n-1,Math.ceil(tEnd/st));
  const jS=Math.min(jEnd,Math.ceil((tS+rs(120))/st)),at=j=>Math.max(0,Math.min(n-1,j));
  /* the snapshot of where everyone is meant to be (intent) */
  /* (the intent is first rounded off in time, both ways, so a turn is a curve and never a corner; what the path was meant to do
     at each fixed moment is kept apart (O0) and pinned at the end) */
  const spOf=P=>{const v=new Float32Array(n);for(let j=0;j<n;j++){const p=P[at(j-3)],q=P[at(j+3)];v[j]=Math.hypot(q[0]-p[0],q[1]-p[1])/((at(j+3)-at(j-3)||1)*dtR);}return v;};
  const O0=new Map(),O=new Map(),SP=new Map(),sg=FV_PAR.sig/dtR,ext=Math.ceil(3*sg),WK=[];for(let d=-ext;d<=ext;d++)WK.push(Math.exp(-d*d/(2*sg*sg)));
  const GX=new Float64Array(n),GY=new Float64Array(n);for(const a of A){const r=new Array(n);fvGrid(a.k,st,n,GX,GY);for(let j=0;j<n;j++)r[j]=[GX[j],GY[j]];O0.set(a,r);
    const sm2=fvGaussPath(r,WK,ext);
    O.set(a,sm2);
    SP.set(a,spOf(sm2));}
  /* the hard facts: where each man must be at the moments the result fixed */
  const AN=new Map(),addA=(a,t)=>{if(!a||!O.has(a)||!(t>=0))return;const j=Math.round(t/st);if(j<0||j>=n)return;let s=AN.get(a);if(!s)AN.set(a,s=new Set());s.add(j);};
  for(const b of B){if(b.k==='h'){addA(b.a,b.t0);addA(b.a,b.t1);}else{if(b.from)addA(b.from,b.t0);if(b.to)addA(b.to,b.t1);}}
  for(const f of S.fx||[])if(f.a)addA(f.a,f.t);
  for(const x of S.anch||[])addA(x[0],x[1]);
  /* who has the ball when */
  const HO=new Array(n).fill(null),isDownAt=new Array(n).fill(false),isMuteAt=new Array(n).fill(false);
  for(const b of B)if(b.k==='h'&&b.a)for(let j=Math.max(0,Math.ceil(b.t0/st-1e-6));j<=Math.min(n-1,Math.floor(b.t1/st+1e-6));j++){HO[j]=b.a;if(b.down)isDownAt[j]=true;if(b.mute)isMuteAt[j]=true;}
  const downs=(S.mv||[]).filter(e=>e.kind==='down'&&e.a),hitT=new Map();for(const f of S.fx||[])if(f.a&&!hitT.has(f.a)&&!(kicks&&boot&&Math.abs(f.t-boot.t0)<3))hitT.set(f.a,f.t);   /* (a kick is not a hit: the man who kicked still has a play to follow) */
  const stat=S.life={fid:0,retime:0,beh:0,fix:0,err:0,tEnd:Math.round(tEnd*K)};   /* (what it did, for the log) */
  /* ---- nobody outruns a human ----
     Between two fixed moments a man may have been given more ground than his legs cover in the time. He gets going earlier
     instead: the extra distance is moved back to the stretches where he was below his top speed (never past the fixed moment).
     Only what no re-timing can fix is left, spread evenly, so the excess is as small as it can be */
  const pls=new Map();for(const a of A)pls.set(a,fvActPl(S,a));
  /* how far a man may start along his own route without lining up on the wrong side of the ball (linemen start where they are) */
  const lineRoom=(a,P,cum,m)=>{if(!sn)return 9;if(/^[0-9]?(oL|dL)\d*$/.test(a.key.replace(/^\d/,'')))return 0;const off=a.tm===ot,okP=q=>off?(q[0]-S.P0)*dir<=-.2:(q[0]-S.P0)*dir>=.7;
    if(!okP(P[0]))return 0;for(let k=1;k<=m;k++)if(!okP(P[k]))return cum[k-1];return 9;};
  for(const a of A){const P=O.get(a),cap=fvTop(pls.get(a))*1.08*dtR,an=[...new Set([0,...(AN.get(a)||[]),n-1])].sort((x,y)=>x-y);let changed=false;
    const N2=P.map(q=>q);
    for(let s=0;s+1<an.length;s++){const jp=an[s],jq=an[s+1],m=jq-jp;if(m<2)continue;
      const w=new Float64Array(m),cum=new Float64Array(m+1);let Ls=0,mx=0;for(let k=0;k<m;k++){w[k]=Math.hypot(P[jp+k+1][0]-P[jp+k][0],P[jp+k+1][1]-P[jp+k][1]);cum[k]=Ls;Ls+=w[k];if(w[k]>mx)mx=w[k];}cum[m]=Ls;
      if(mx<=cap*1.02)continue;
      const open=jq===n-1&&!(AN.get(a)&&AN.get(a).has(n-1)),w2=new Float64Array(m);let carry=0;
      for(let k=m-1;k>=0;k--){if(w[k]>cap){carry+=w[k]-cap;w2[k]=cap;}else{const ad=Math.min(carry,cap-w[k]);w2[k]=w[k]+ad;carry-=ad;}}
      if(open)for(let k=0;k<m;k++)w2[k]=Math.min(w[k],cap);
      let sc0=0;
      if(!open&&carry>1e-6){let s2=0;for(let k=0;k<m;k++)s2+=w2[k];
        /* (from the very start: he lines up a little further along his own route, a few yards at most, rather than be asked to fly) */
        if(jp===0)sc0=Math.min(carry,Ls*.6,9,lineRoom(a,P,cum,m));
        const f=(Ls-sc0)/Math.max(1e-9,s2);for(let k=0;k<m;k++)w2[k]*=f;}
      let sc=sc0,pk=0;for(let k=0,kn=open?m+1:m;k<kn;k++){while(pk<m-1&&cum[pk+1]<sc)pk++;const w0=w[pk]||1e-9,f=Math.max(0,Math.min(1,(sc-cum[pk])/w0));N2[jp+k]=[P[jp+pk][0]+(P[jp+pk+1][0]-P[jp+pk][0])*f,P[jp+pk][1]+(P[jp+pk+1][1]-P[jp+pk][1])*f];sc+=w2[k];}
      changed=true;stat.fix++;}
    if(changed){O.set(a,N2);SP.set(a,spOf(N2));}}
  const role=a=>a.key.slice(1).replace(/\d+$/,'');
  const fl=thr||(kicks?boot:null),fJ0=fl?Math.round(fl.t0/st):1e9,fJ1=fl?Math.round(fl.t1/st):-1;
  const vmaxOf=a=>fvTop(pls.get(a));
  /* is a stop here a football stop? */
  const engaged=(a,jA,jB)=>{let c=0;for(let q=0;q<5;q++){const j=at(Math.round(jA+(jB-jA)*q/4)),p=O.get(a)[j];for(const o of A){if(o.tm===a.tm||HO[j]===o)continue;const z=O.get(o)[j];if(Math.hypot(z[0]-p[0],z[1]-p[1])<1.9){c++;break;}}   /* (standing next to the man with the ball is not a block) */}return c>=3;};
  const justified=(a,jA,jB)=>{const tA=jA*st,tB=jB*st,ht=hitT.get(a);
    if(tA>=tEnd-rs(80))return true;
    if(downs.some(e=>e.a===a&&tB>=e.t0-rs(80)&&tA<=e.t1+rs(60)))return true;
    if(ht!=null&&tA>=ht-rs(60))return true;
    if(dnSeg&&dnSeg.a===a&&tA>=dnSeg.t0-rs(60))return true;
    if(kicks&&boot&&tB<=boot.t0+rs(40))return true;   /* a kicking team's stance until the kick */
    if(S.rushT&&tA<=S.rushT.tR+rs(60)&&(S.rushT.rushers.has(a)||S.rushT.blockers.has(a)))return true;   /* active pass rush / protection authored by fvRush */
    return engaged(a,jA,jB)?'eng':false;};
  const QB=A.find(a=>/^oQB$/.test(role(a)));
  /* ---- 1. find the stops ---- */
  const TG=new Map(),BEH=new Map(),LK=new Map();
  for(const a of A){
    const v=SP.get(a),P=O.get(a),anc=[...(AN.get(a)||[])].sort((x,y)=>x-y);
    const runs=[];let j=jS;

    const eg=jx=>{const p=P[jx];for(const o of A){if(o.tm===a.tm||HO[jx]===o)continue;const z=O.get(o)[jx];if(Math.hypot(z[0]-p[0],z[1]-p[1])<1.9)return true;}return false;};
    while(j<=jEnd){if(v[j]<1.8&&!eg(j)){let e=j;while(e<=jEnd&&v[e]<1.8&&!eg(e))e++;if((e-j)*dtR>=.33){const jj=justified(a,j,e);if(!jj)runs.push([j,e]);}j=e;}else j++;}
    TG.set(a,P.map(q=>[q[0],q[1]]));
    {let q=jS;while(q<=jEnd){if(v[q]<1.8&&eg(q)){let e=q;while(e<=jEnd&&v[e]<1.8&&eg(e))e++;if((e-q)*dtR>=.5&&justified(a,q,e)==='eng')(LK.get(a)||LK.set(a,[]).get(a)).push([q,e]);q=e;}else q++;}}
    if(!runs.length){continue;}
    /* where does he go after his last real motion? */
    let jm=jEnd;while(jm>jS&&v[jm]<3)jm--;
    const lastA=anc.length?anc[anc.length-1]:-1,tail=runs.find(r=>r[1]>=Math.min(jEnd,jm+2)&&r[0]>=jm-3&&r[0]>=lastA-1),T=TG.get(a);
    const body=runs.filter(r=>r!==tail);
    /* (a) wait-then-go: spend the waiting time moving along the same route */
    const bounds=[jS,...anc.filter(x=>x>jS&&x<jEnd)];{const tb=tail?Math.max(jS,tail[0]):jEnd;if(tb>bounds[bounds.length-1])bounds.push(tb);}

    for(let s=0;s+1<bounds.length;s++){const jp=bounds[s],jq=bounds[s+1];if(jq<=jp+2)continue;
      const rr=body.map(r=>[Math.max(r[0],jp),Math.min(r[1],jq)]).filter(r=>r[1]-r[0]>=2);if(!rr.length)continue;
      const idle=new Uint8Array(jq-jp);for(const r of rr)for(let k=r[0];k<r[1]&&k<jq;k++)idle[k-jp]=1;
      const w=new Float64Array(jq-jp),cum=new Float64Array(jq-jp+1);let Ls=0;for(let k=0;k<jq-jp;k++){w[k]=Math.hypot(P[jp+k+1][0]-P[jp+k][0],P[jp+k+1][1]-P[jp+k][1]);cum[k]=Ls;Ls+=w[k];}cum[jq-jp]=Ls;
      const nI=idle.reduce((x,y)=>x+y,0),Tt=(jq-jp)*dtR,TI=nI*dtR;let fl=Math.min(3.4,Math.max(2.0,.45*Ls/Tt));fl=Math.min(fl,.6*Ls/Math.max(TI,1e-6));
      if(Ls<1.0||fl<2.0)continue;   /* (no ground to cover: he holds) */
      let sM=0;for(let k=0;k<jq-jp;k++)if(!idle[k])sM+=w[k];if(sM<1e-6)continue;
      const beta=(Ls-fl*dtR*nI)/sM;let sc=0,pk=0;const pos=(s2)=>{while(pk<jq-jp-1&&cum[pk+1]<s2)pk++;const w0=w[pk]||1e-9,f=Math.max(0,Math.min(1,(s2-cum[pk])/w0));return [P[jp+pk][0]+(P[jp+pk+1][0]-P[jp+pk][0])*f,P[jp+pk][1]+(P[jp+pk+1][1]-P[jp+pk][1])*f];};
      for(let k=0;k<jq-jp;k++){const q=pos(sc);T[jp+k]=q;sc+=idle[k]?fl*dtR:w[k]*beta;}
      stat.retime++;}
    /* (b) parked to the whistle: play the play, or keep working his feet */
    /* a defender whose path has gone quiet while the other team's runner is live and well away from him is not holding a zone:
       his job is to get to the ball, so from there on he pursues (until the whistle, unless a hit or the like fixes him) */
    if(!tail&&/^(d(B|N|C|S)|k\d?)$/.test(role(a)))for(const r of runs){const jj=r[0],h=HO[at(jj+4)];if(h&&h.tm!==a.tm&&(h!==QB||!thr)&&jj>=lastA-1){const q=P[jj],c=O.get(h)[at(jj)];if(Math.hypot(q[0]-c[0],q[1]-c[1])>5){let held=false;for(let z=jj;z<=jEnd&&!held;z+=3)if(eg(z))held=true;   /* (a man who is about to be blocked is still blocked: he does not slip it) */if(!held)BEH.set(a,[jj,jEnd]);break;}}}
    if(tail&&tail[1]-tail[0]>=Math.round(.3/dtR)){let j0=Math.max(tail[0],jS),lim=Math.max(jS,j0-Math.round(.7/dtR));while(j0>lim&&v[j0-1]>v[j0]+.02)j0--;BEH.set(a,[j0,jEnd]);}
  }
  /* a block is a push: the two men who are locked together move off together in one direction, the man who is winning driving
     the other back (a little, and smoothly: no sway). It starts and ends gently so there is no jump when they come apart */
  {const skill=(x,off)=>{const p=pls.get(x);if(!p)return 65;return off?(av(p,'rbk')*.3+av(p,'pbk')*.2+av(p,'str')*.3+av(p,'awr')*.2):(av(p,'bsh')*.5+av(p,'str')*.3+av(p,'awr')*.2);};
    for(const [a,wins] of LK){for(const [q,e] of wins){if(a.tm!==ot&&!kicks)continue;
      const mid=at((q+e)>>1),pa=O.get(a)[mid];let o=null,bd=1.9;for(const z of A){if(z.tm===a.tm||HO[mid]===z)continue;const zq=O.get(z)[mid],d=Math.hypot(zq[0]-pa[0],zq[1]-pa[1]);if(d<bd){bd=d;o=z;}}
      if(!o)continue;const w2=(LK.get(o)||[]).find(r=>r[0]<e&&r[1]>q);if(!w2)continue;const w0=Math.max(q,w2[0]),w1=Math.min(e,w2[1]);if((w1-w0)*dtR<.4)continue;
      if([a,o].some(x=>[...(AN.get(x)||[])].some(z=>z>=w0-4&&z<=w1+4)))continue;
      const m=clamp((skill(a,true)-skill(o,false))/90,-.5,.5),v2=.35+.9*Math.abs(m),pa0=O.get(a)[w0],po0=O.get(o)[w0];
      let ux=po0[0]-pa0[0],uy=po0[1]-pa0[1];const ul=Math.hypot(ux,uy)||1;ux/=ul;uy/=ul;if(m<0){ux=-ux;uy=-uy;}
      let endD=0;const disp=k=>{const tt=(k-w0)*dtR;return Math.min(.7,v2*(tt<.35?tt*tt/.7:tt-.175));};endD=disp(w1);
      for(const x of [a,o]){const T2=TG.get(x);for(let k=w0;k<Math.min(n,w1+Math.round(.4/dtR));k++){const d=k<=w1?disp(k):endD*(1-sm((k-w1)*dtR/.4));T2[k]=[T2[k][0]+ux*d,T2[k][1]+uy*d];}}
      stat.drive=(stat.drive||0)+1;}}}
  /* ---- 2. what a man who is parked does with the play ---- */
  const ballAt=j=>{const h=HO[at(j)];if(h)return O.get(h)[at(j)];if(fl&&j>=fJ0&&j<=fJ1)return fl.B||null;const hs=B.filter(b=>b.k==='h'&&b.a&&b.t1<=j*st+1).pop();return hs?O.get(hs.a)[at(j)]:null;};
  const isElig=a=>a.tm===ot&&/^o(W|TE|RB)$/.test(role(a));
  /* a man's targets are chosen once and kept: the man he is blocking, the side he goes around, the runner he is chasing stay the
     same until they stop being possible (gone far away, or no longer the man with the ball). Nothing is re-picked just because
     someone else is a step nearer this frame */
  const MEM=new Map(),mem=a=>{let m=MEM.get(a);if(!m)MEM.set(a,m={});return m;};
  const pickT=(a,key,f,maxd,j,x)=>{const m=mem(a),c=m[key];if(c&&f(c)){const q=O.get(c)[at(j)];if(Math.hypot(q[0]-x[0],q[1]-x[1])<maxd*1.6)return c;}
    let bd=maxd,bo=null;for(const o of A){if(o===a||!f(o))continue;const q=O.get(o)[at(j)],d=Math.hypot(q[0]-x[0],q[1]-x[1]);if(d<bd){bd=d;bo=o;}}m[key]=bo;return bo;};
  const keepSide=(a,key,v)=>{const m=mem(a);if(m[key]==null)m[key]=v;return m[key];};
  /* what a man whose path has run out does about the play. null is a decision too: he holds (a zone, a pocket, a route run out,
     a block set) */
  const behave=(a,j,x)=>{   /* -> {aim,spd,stop,tv} or null (hold) */
    const rl=role(a),own=a.tm===ot,h=HO[at(j)],vm=vmaxOf(a),air=j>=fJ0&&j<=fJ1,L=fl&&fl.B?fl.B:null,mine=!!h&&h.tm===a.tm,theirs=!!h&&h.tm!==a.tm,kickNow=kicks&&!!boot&&j<fJ0;
    const vel=(o,k)=>{const P=O.get(o);return [(P[at(j+k)][0]-P[at(j)][0])/(k*dtR),(P[at(j+k)][1]-P[at(j)][1])/(k*dtR)];};
    if(kickNow)return null;
    if(S.pat&&!thr&&!h)return null;
    /* a runner (or a man who caught it) with the other team's ball in his hands: run him down aggressively, never escorting (not a dropback QB still in pocket!) */
    if(theirs&&!isMuteAt[at(j)]&&(h!==QB||!thr)){
      const q=O.get(h)[at(j)],cv=vel(h,6),d=Math.hypot(q[0]-x[0],q[1]-x[1]),lead=Math.min(1.0,d/(vm*.95)*.75);
      return {aim:[q[0]+cv[0]*lead,q[1]+cv[1]*lead],spd:vm*.97,stop:.65,tv:cv};}
    /* a pass play, the quarterback still has it: if locked with a blocker keep fighting; if free, sprint straight through the QB (never brake in front of him!) */
    if(theirs&&h===QB&&(thr||isMuteAt[at(j)])&&!air){if(rl!=='dL')return null;const qbP=O.get(QB)[at(j)],ol=pickT(a,'rus',o=>o.tm===ot&&/^o(L|TE|RB)$/.test(role(o)),1.85,j,x);
      if(ol){const oq=O.get(ol)[at(j)],toQ=[qbP[0]-oq[0],qbP[1]-oq[1]],ql=Math.hypot(toQ[0],toQ[1])||1;return {aim:[oq[0]-toQ[0]/ql*.85,oq[1]-toQ[1]/ql*.85],spd:vm*.48,stop:.25,tv:vel(ol,4)};}
      return {aim:qbP,spd:vm*.97,stop:0};}
    /* his man has the ball: go and block the man nearest the play (the same man until he is out of the picture), else lead the way */
    if(mine&&h!==a&&(h!==QB||!thr)&&rl!=='oQB'){
      const q=O.get(h)[at(j)],cv=vel(h,8),df=pickT(a,'blk',o=>o.tm!==a.tm,rl==='oL'?9:11,j,x);
      if(df){const dq=O.get(df)[at(j)],toC=[q[0]-dq[0],q[1]-dq[1]],tl=Math.hypot(toC[0],toC[1])||1;return {aim:[dq[0]+toC[0]/tl*.95,dq[1]+toC[1]/tl*.95],spd:vm*(rl==='oL'?.55:.8),stop:.3,tv:vel(df,4)};}
      const sd=keepSide(a,'esc',Math.sign(cv[0]||dir)||dir);return {aim:[q[0]+cv[0]*.6+sd*3,q[1]+cv[1]*.6],spd:vm*.6,stop:2.2,tv:cv};}
    /* the ball is in the air: the men covering it break on it (the nearer, the harder); the others hold. A receiver who is not
       the target heads toward where it comes down to block, on the side he was already on */
    if(air&&L){
      if(!own){if(!/^d(B|N|C|S)$/.test(rl))return null;const d=Math.hypot(L[0]-x[0],L[1]-x[1]);return {aim:L,spd:vm*(d<18?.88:.6),stop:1.8};}
      if(isElig(a)){const sd=keepSide(a,'lat',Math.sign(x[1]-L[1])||1);return {aim:[L[0]+dir*2.2,L[1]+sd*2.4],spd:vm*(thr?.7:.9),stop:1.0};}
      return null;}
    /* after a kick: the men who are done follow the ball down the field at a jog */
    if(kicks&&boot&&j>fJ1){const bq=ballAt(j);if(bq)return {aim:bq,spd:vm*.3,stop:6};}
    return null;};
  /* ---- 3. drive every man along it as a body ---- */
  const out=new Map();
  for(const a of A){
    const T=TG.get(a),pv=pls.get(a),spA=[...SP.get(a)].sort((p,q)=>p-q),p95=spA[Math.floor(spA.length*.95)]||0,vmax=Math.max(fvTop(pv)*1.06,p95*1.03),amax=fvAcc(pv)*(FV_PAR.am||2.2),tau=.1,L=Math.max(1,Math.round(tau/dtR)),bh=BEH.get(a);
    const anc=[...(AN.get(a)||[])].sort((p,q)=>p-q),lastAnc=anc.length?anc[anc.length-1]:-1;
    const isScoreCar=pl0.type==='td'&&HO[at(jEnd)]===a;
    let x=T[0].slice(),vx=0,vy=0;const X=new Array(n);
    let active=false;
    for(let j=0;j<n;j++){
      const f0=T[at(j+L)];let vdx=(f0[0]-x[0])/tau,vdy=(f0[1]-x[1])/tau;
      if(bh&&j>=bh[0]&&j<=bh[1]){   /* he has stopped being told where to go: he plays the play, and the old path fades out as he reads it */
        const w=sm((j-bh[0])*dtR/.4),bb=behave(a,j,x);let bx,by;
        if(bb&&bb.aim){const dx=bb.aim[0]-x[0],dy=bb.aim[1]-x[1],d=Math.hypot(dx,dy);
          if(d>bb.stop){const sp=Math.min(bb.spd,Math.max(1.8,(d-bb.stop)*3.0));bx=dx/d*sp;by=dy/d*sp;}
          else{const tv=bb.tv||[0,0];bx=tv[0]*.85;by=tv[1]*.85;}
          if(!active){active=true;stat.beh++;}}
        else if(active){bx=0;by=0;}   /* already diverged from stale path: hold where he is instead of rubber-banding back */
        else{bx=vdx;by=vdy;}   /* nothing to do: he holds what he has */
        /* bodies take up room: he goes around the men he is closing on, never through them */
        for(const o of A){if(o===a)continue;const q=O.get(o)[j],dx=x[0]-q[0],dy=x[1]-q[1],dd=Math.hypot(dx,dy),fl2=o.tm===a.tm?.95:.8;if(dd<fl2&&dd>1e-3){bx+=dx/dd*(fl2-dd)*7;by+=dy/dd*(fl2-dd)*7;}}
        vdx=vdx*(1-w)+bx*w;vdy=vdy*(1-w)+by*w;}
      else if(active&&j>bh[1]){vdx=0;vdy=0;}   /* after the whistle: smoothly brake to a stop right where he is instead of snapping back to stale T[] */
      else if(j>jEnd&&j>lastAnc&&(!dnSeg||a!==dnSeg.a)&&!isScoreCar){const dtP=(j-jEnd)*dtR;if(dtP>.18){const pf=1-sm((dtP-.18)/.34);vdx*=pf;vdy*=pf;}}   /* post-whistle: react in ~180ms then coast cleanly to a stop */
      const vl=Math.hypot(vdx,vdy);if(vl>vmax){vdx*=vmax/vl;vdy*=vmax/vl;}
      let ax=(vdx-vx)/dtR,ay=(vdy-vy)/dtR;const al=Math.hypot(ax,ay),slow=Math.hypot(vdx,vdy)<Math.hypot(vx,vy),lim=amax*(slow?(FV_PAR.br||1.6):1);
      if(al>lim){ax*=lim/al;ay*=lim/al;}
      vx+=ax*dtR;vy+=ay*dtR;x=[x[0]+vx*dtR,x[1]+vy*dtR];
      x[0]=clamp(x[0],-10.3,110.3);x[1]=clamp(x[1],.3,FV_FW-.3);
      X[j]=x;}
    /* ---- 4. pin the anchors: the error is spread over the run-up to each one ---- */
    const P=O0.get(a);let prev=0;
    {
      for(const jk of anc){const e=[P[jk][0]-X[jk][0],P[jk][1]-X[jk][1]],em=Math.hypot(e[0],e[1]);stat.err=Math.max(stat.err,em);
        if(em>1e-4){const rise=Math.max(jk-Math.round(.5/dtR),prev),fall=Math.min(n-1,jk+Math.round(.3/dtR));
          for(let j=rise;j<=fall;j++){const w=j<=jk?sm((j-rise)/Math.max(1,jk-rise)):1-sm((j-jk)/Math.max(1,fall-jk));X[j]=[X[j][0]+e[0]*w,X[j][1]+e[1]*w];}}
        prev=jk;}}
    out.set(a,X);}
  /* ---- 5. bodies are solid: nobody is in the same spot as another man (a tackle, a block and a pile are contact, and are left alone) ---- */
  {const hs=[...hitT.entries()],dn2=downs,anchorJ=new Map();for(const a of A)anchorJ.set(a,[...(AN.get(a)||[])]);
    const nearAnc=(a,j)=>anchorJ.get(a).some(q=>Math.abs(q-j)<=4),contact=(a,b2,j)=>hs.some(([x,t])=>(x===a||x===b2)&&Math.abs(t/st-j)<Math.round(.34/dtR));
    const D=new Map(),any=fvCrowd(A,A.map(a=>out.get(a)),A.map(a=>{const f=new Float32Array(n*2);D.set(a,f);return f;}),n,(ax,ay,j)=>ax.tm!==ay.tm&&(contact(ax,ay,j)||isDownAt[j]&&(HO[j]===ax||HO[j]===ay))||dn2.some(e=>(e.a===ax||e.a===ay)&&j*st>=e.t0-60&&j*st<=e.t1+60));
    if(any)for(const a of A){const Dm=D.get(a);let m=false;for(let q=0;q<n*2&&!m;q++)if(Dm[q])m=true;if(!m)continue;const X=out.get(a),hw=14;
      /* (only frames within reach of a push need the weighted sum: elsewhere it is zero) */
      const nzc=new Int32Array(n+1);for(let q=0;q<n;q++)nzc[q+1]=nzc[q]+(Dm[q*2]||Dm[q*2+1]?1:0);
      const na=new Uint8Array(n);for(const q of anchorJ.get(a))for(let j=Math.max(0,q-4);j<=Math.min(n-1,q+4);j++)na[j]=1;
      for(let j=0;j<n;j++){if(na[j])continue;const q0=j-hw>0?j-hw:0,q1=j+hw<n-1?j+hw:n-1;if(nzc[q1+1]===nzc[q0])continue;let sx=0,sy=0,wt=0;for(let q=q0;q<=q1;q++){const w=1-Math.abs(q-j)/(hw+1);sx+=Dm[q*2]*w;sy+=Dm[q*2+1]*w;wt+=w;}
        let ox=sx/wt,oy=sy/wt;const ol=Math.hypot(ox,oy);if(ol>.55){ox*=.55/ol;oy*=.55/ol;}X[j]=[X[j][0]+ox,clamp(X[j][1]+oy,.3,FV_FW-.3)];}}}
  /* ---- 6. last word on speed: whatever the steps above added, no man is ever moved faster than a human can be (except in the
     few steps around a fixed moment, which are held to their place) ---- */
  for(const a of A){const X=out.get(a),cap=fvTop(pls.get(a))*1.1*dtR,anc=[...(AN.get(a)||[])];let prev=X[0];
    for(let j=1;j<n;j++){if(anc.some(q=>Math.abs(q-j)<=5)){prev=X[j];continue;}const dx=X[j][0]-prev[0],dy=X[j][1]-prev[1],d=Math.hypot(dx,dy);
      if(d>cap){X[j]=[prev[0]+dx/d*cap,prev[1]+dy/d*cap];}prev=X[j];}}
  for(const a of A){const X=out.get(a),k=[];for(let j=0;j<n;j++)k.push({t:j*st,x:X[j][0],y:clamp(X[j][1],.3,FV_FW-.3),s:0});
    k[k.length-1].s=1;a.k=k;}
  return S;}

/* ---- the clock of the play follows what a human body can do ----
   The result fixes who has the ball when, who makes the stop and where. It does not fix the tenth of a second. Where a man was
   asked to be somewhere sooner than he could run there (a back lined up wide for a toss, a safety who has to get to the sideline
   for the tackle), the stretch of the play he is in is taken a little slower for everyone, so the same moments happen
   a few tenths later and nobody has to fly. The yards, the people and the order of events are unchanged. */
function fvPace(S){
  if(!S||S.bad||(S.kret&&!S.kret.guard)||!S.act||!S.ball||!(S.dur>0))return S;
  const K=FV_RTK,B=S.ball,tm=new Set([0,S.dur]),AT=new Map(),add=(a,t)=>{if(!a||t==null||!(t>=0)||t>S.dur)return;tm.add(t);let s=AT.get(a);if(!s)AT.set(a,s=new Set([0]));s.add(t);};
  for(const b of B){tm.add(b.t0);tm.add(b.t1);if(b.k==='h'){add(b.a,b.t0);add(b.a,b.t1);}else{if(b.from)add(b.from,b.t0);if(b.to)add(b.to,b.t1);}}
  for(const f of S.fx||[]){tm.add(f.t);if(f.a)add(f.a,f.t);}
  const G=[...tm].filter(t=>t>=0&&t<=S.dur).sort((x,y)=>x-y).filter((t,i,A)=>!i||t>A[i-1]+1),sc=new Array(G.length-1).fill(1);
  const ballActors=new Set();for(const b of B){if(b.a)ballActors.add(b.a);if(b.from)ballActors.add(b.from);if(b.to)ballActors.add(b.to);}
  for(const a of S.act){const an=AT.get(a);if(!an||an.size<2)continue;const isBall=ballActors.has(a),maxSc=isBall?1.35:1.08;
    const cap=fvTop(fvActPl(S,a))*(isBall?.98:1.04),as=[...an].sort((x,y)=>x-y);
    for(let q=0;q+1<as.length;q++){const t0=as[q],t1=as[q+1];if(t1-t0<20)continue;let L=0,p=fvAt(a.k,t0);for(let t=t0+20;t<=t1;t+=20){const z=fvAt(a.k,Math.min(t,t1));L+=Math.hypot(z[0]-p[0],z[1]-p[1]);p=z;}
      const r=L/cap*1000/K/(t1-t0);if(r>1.03){for(let i=0;i<sc.length;i++)if(G[i]>=t0-1&&G[i+1]<=t1+1)sc[i]=Math.max(sc[i],Math.min(maxSc,r));}
      if(!isBall)continue;   /* never slow down the entire play clock (and the ball carrier) just because a non-carrier defender has a sharp burst; fvReach/fvPursuitFix assign a defender in position */
      /* and no half second of it is faster than he can go: a lunge at the end of a run is held to what a lunge can be */
      const W=400/K,pts=[];for(let t=t0;t<=t1;t+=20)pts.push(fvAt(a.k,Math.min(t,t1)));
      for(let u=0;u+W/20<pts.length;u+=2){const m=Math.round(W/20);let Lw=0;for(let q=u+1;q<=u+m&&q<pts.length;q++)Lw+=Math.hypot(pts[q][0]-pts[q-1][0],pts[q][1]-pts[q-1][1]);
        const r2=Lw/(cap*1.04)*1000/K/(m*20);if(r2>1.04){const w0=t0+u*20,w1=w0+m*20;for(let i=0;i<sc.length;i++)if(G[i+1]>w0&&G[i]<w1&&G[i]>=t0-1&&G[i+1]<=t1+1)sc[i]=Math.max(sc[i],Math.min(maxSc,r2));}}}}
  /* a man who takes the ball in his hands (a catch, a hand-off) and runs: the time the script gives him for that run is the time from the
     catch to the next fixed moment, and he starts it at the speed he caught it at (often nearly standing). If his burst cannot cover the
     ground in that time (accelerating from where he is, up to his top speed), the run takes the time his legs need: a few tenths longer,
     rather than a start no man could make. (The catch, the hit and the end spot are still where the game puts them) */
  for(const b of B){if(b.k!=='h'||!b.a||b.mute||b.quiet||b.down)continue;const a=b.a,pl=fvActPl(S,a);if(!pl)continue;const t0=b.t0;let t1=b.t1;
    for(const f of S.fx||[])if(f.a&&f.a.tm!==a.tm&&f.t>t0+20&&f.t<t1)t1=f.t;   /* (his run ends at the first hit) */
    if(t1-t0<80)continue;const cap=fvTop(pl)*.98,acc=fvAcc(pl)*.95;let L=0,p=fvAt(a.k,t0);for(let t=t0+20;t<=t1+19;t+=20){const z=fvAt(a.k,Math.min(t,t1));L+=Math.hypot(z[0]-p[0],z[1]-p[1]);p=z;}
    const a0=fvAt(a.k,Math.max(0,t0-30/K)),a1=fvAt(a.k,t0+30/K),v0=Math.min(cap,Math.hypot(a1[0]-a0[0],a1[1]-a0[1])/(60/1000));
    const ta=Math.max(0,(cap-v0)/acc),da=v0*ta+.5*acc*ta*ta;let need;if(L<=da){need=(-v0+Math.sqrt(v0*v0+2*acc*L))/acc;}else need=ta+(L-da)/cap;
    const r=need*1000/K/(t1-t0);if(r>1.03){for(let i=0;i<sc.length;i++)if(G[i]>=t0-1&&G[i+1]<=t1+1)sc[i]=Math.max(sc[i],Math.min(1.4,r));}}
  if(!sc.some(x=>x>1))return S;
  const N=[0];for(let i=0;i<sc.length;i++)N.push(N[i]+(G[i+1]-G[i])*sc[i]);
  const tmap=t=>{if(t<=0)return t;if(t>=G[G.length-1])return N[N.length-1]+(t-G[G.length-1]);let i=0;while(i+2<G.length&&G[i+1]<t)i++;return N[i]+(t-G[i])*sc[i];};
  for(const a of S.act)a.k=a.k.map(k=>({...k,t:tmap(k.t)}));
  for(const b of B){b.t0=tmap(b.t0);b.t1=tmap(b.t1);}
  for(const f of S.fx||[])f.t=tmap(f.t);
  for(const e of S.mv||[]){e.t0=tmap(e.t0);e.t1=tmap(e.t1);}
  for(const x of S.anch||[])x[1]=tmap(x[1]);
  if(S.rushT){S.rushT.ts=tmap(S.rushT.ts);S.rushT.tR=tmap(S.rushT.tR);}   /* (fvLife reads the end of the rush against the paced clock) */
  for(const z of S.bobble||[]){z.t0=tmap(z.t0);z.t1=tmap(z.t1);}
  if(S.zw)S.zw=[tmap(S.zw[0]),tmap(S.zw[1])];if(S.leadEnd)S.leadEnd=[tmap(S.leadEnd[0]),S.leadEnd[1]];
  if(S.fumT!=null)S.fumT=tmap(S.fumT);
  S.dur=tmap(S.dur);if(S.rdur!=null)S.rdur=S.dur*K;
  return S;}

/* when the ball can be blocked: the punter's operation time from the game, and never sooner than the rusher can get to him */
function fvBlockTk(pl,snapT,ts){const top=fvTop(pl),tau=fvTau(pl),D=15.2,react=.15;let T=1;for(let k=0;k<60;k++){if(top*(T-tau*(1-Math.exp(-T/tau)))>=D)break;T+=.05;}
  /* snap to kick, measured from the snap: the punter's own operation time from the game, never sooner than the rusher can get there */
  return Math.max(ts+300/FV_RTK,Math.max(snapT||2.05,T+react+.12)*1000/FV_RTK);}
/* a punter's operation: the long snap (about 0.7 s), then catch, set, two steps and the kick, about 1.2 s for an average punter,
   quicker for a sure, accurate one */
function fvPuntOp(pl,ts){const awr=pl?av(pl,'awr'):72,kac=pl?av(pl,'kac'):72,c=clamp(1.2-(awr-75)*.005-(kac-70)*.003,1.0,1.4);return ts+c*1000/FV_RTK;}
/* the punt rush and the block: each rusher fights the protector across from him with what the ratings give him; nobody gets to
   the punter unless the game says the punt was blocked, and then the man the game names is the one who does */
function fvPuntRush(S,c){
  const {line,w1,w2,pp,Pn,rush,ts,tk,rr,go,pb}=c,K=FV_RTK,hyp=Math.hypot;
  const pls=a=>fvActPl(S,a);
  const rq=pl=>pl?av(pl,'bsh')*.4+av(pl,'spd')*.3+av(pl,'str')*.15+av(pl,'awr')*.15:70,pq=pl=>pl?av(pl,'pbk')*.5+av(pl,'str')*.25+av(pl,'awr')*.25:70;
  const cut=(a,t)=>{a.k=a.k.filter((k,j)=>j===0||k.t<t);};
  const prots=[...line,w1,w2],used=new Set(),pairOf=new Map();
  [...rush].sort((x,y)=>Math.abs(x.v)-Math.abs(y.v)).forEach(a=>{let b=null,bd=1e9;for(const q of prots){if(used.has(q))continue;const d=Math.abs(q.v-a.v);if(d<bd){bd=d;b=q;}}if(b){used.add(b);pairOf.set(a,b);}});
  const cl=rush.length,bk=pb?rush[((pb.lane%cl)+cl)%cl]:null;
  S.puntRush=1;if(bk&&pb.by!=null)bk.plId=pb.by;
  rush.forEach((a,x)=>{const pr=pairOf.get(a),pa=pls(a),pr2=pr?pls(pr):null,d=rq(pa)-pq(pr2);
    const depth=a===bk?9.5:clamp(1.5+d*.11+rr(-.7,1.3),.8,7.6);   /* how far he drives the pocket back by the time the ball is away */
    const react=clamp((fvRead(pa)-.18)*1000/K*.7+30,30,150),tS=react,vv=fvTop(pa)*K/1000*.9,tC=tS+Math.max(160,(hyp(a.u+.55,0))/vv);   /* he times the snap, gets to the line, and makes his move */
    const side=a.v>0?1:-1,inside=(x*7+rr(0,1))%2<1,swim=(a===bk)||(d>9&&inside);
    cut(a,1);go(S,a,tS,a.u,a.v);go(S,a,tC,-.45,a.v*.96);
    if(a===bk){/* beats his man around the edge or through the gap and gets a hand on it as the punter's foot comes through */
      const gv=pr?pr.v:a.v,ev=gv+side*(inside?-1.6:1.9),uP=Pn.u+2.8;
      const mid=[-4.6,gv+(ev-gv)*.7],end=[uP,Pn.v+side*(inside?.5:.9)],L1=hyp(mid[0]+.45,mid[1]-a.v*.96),L2=hyp(end[0]-mid[0],end[1]-mid[1]);
      go(S,a,tC+(tk-tC)*L1/(L1+L2),mid[0],mid[1]);go(S,a,tk,end[0],end[1]);}
    else{go(S,a,tk-40,-depth,a.v*.84+side*(swim?.7:.25));}
    if(pr){cut(pr,1);go(S,pr,tC,pr.u-.1,pr.v);
      if(a===bk){go(S,pr,tk,pr.u-1.1,pr.v+side*(inside?.9:-.9));}   /* he is beaten: caught flat */
      else{const back=Math.min(pr.u,-depth-.75);go(S,pr,tk-40,back,pr.v);}}});
  /* the rest of the protection and the personal protector */
  [...prots].filter(a=>![...pairOf.values()].includes(a)).forEach(a=>{cut(a,1);go(S,a,tk,a.u-.7,a.v);});
  cut(pp,ts+1);go(S,pp,tk,pp.u,pp.v);
  return {bk};
}
/* the blocked punt: the ball comes off the rusher, the loose ball is fallen on (or scooped) where the game says, and the
   kicking team and the rush converge on it */
function fvBlockedPunt(S,c){
  const {line,w1,w2,pp,Pn,rush,g1,g2,j1,j2,md,Rt,tk,rr,sg,go,held,air,hit,pb,yl,dir,bk,maxU}=c,K=FV_RTK,hyp=Math.hypot;
  const cut=(a,t)=>{a.k=a.k.filter((k,j)=>j===0||k.t<t);};
  const uB=clamp(pb.dy,-(yl+3),maxU-2),vB=clamp(Pn.v+rr(-3,3),-18,18),spd=a=>{const pl=fvActPl(S,a);return fvTop(pl)*K/1000;};
  const tB=tk+25;
  /* the punter swings through: the ball is blocked at his foot and goes forward off the rusher's hand or body */
  cut(Pn,tk-2);go(S,Pn,tk,Pn.u+1.8,.3);
  const tL=tB+300;
  air(S,tk,tB,null,[S.X(Pn.u+2.9),S.Y(Pn.v+.3)],1.2,'boot',{from:Pn});
  air(S,tB,tL,[S.X(Pn.u+2.9),S.Y(Pn.v+.3)],[S.X(uB),S.Y(vB)],3.1,'boot');

  /* who falls on it */
  const cur=(a,t)=>{const q=fvAt(a.k,t);return [(q[0]-S.P0)*dir,q[1]-S.by];};
  const near=(arr,u,v,t)=>arr.reduce((m,a)=>{const q=cur(a,t),d=hyp(q[0]-u,q[1]-v);return d<m.d?{a,d}:m;},{a:null,d:1e9});
  const kick=[...line,w1,w2,pp,Pn];
  let rec;
  if(pb.k){const pu=fvActPl(S,Pn);rec=pu&&pb.rec===pu.id?Pn:near([...line,w1,w2,pp],uB,vB,tL).a;}
  else{rec=pb.rec===pb.by?bk:near(rush.filter(a=>a!==bk).concat(md),uB,vB,tL).a;}
  {const cR=fvCastBody(S,pb.rec);if(cR&&[...line,w1,w2,pp,...rush,...md,Pn].includes(cR))rec=cR;}
  if(!S.cast){const pr=fvPl(pb.rec),po=fvActPl(S,rec);if(pr&&(!po||po.id!==pb.rec)){const on=S.act.find(a=>a!==rec&&(fvActPl(S,a)||{}).id===pb.rec);if(on&&po){on.pl=po;delete on.plId;}rec.pl=pr;delete rec.plId;}}else rec.plId=pb.rec;
  const q0=cur(rec,tB),dRec=hyp(q0[0]-uB,q0[1]-vB),tR=Math.max(tL+60,tB+40+dRec/(spd(rec)*.85)+90);
  if(rec!==Pn)cut(rec,tB);
  const bx=uB+rr(-.4,.7),bv=vB+rr(-.4,.4);go(S,rec,tB+40,q0[0],q0[1]);go(S,rec,tR-70,bx,bv);
  air(S,tL,tR,[S.X(uB),S.Y(vB)],[S.X(bx),S.Y(bv)],.8,'g');
  const sc=!!pb.td,ret=pb.ret||0;let tE,tackler=null;
  if(pb.k||(!sc&&ret<=0)){
    go(S,rec,tR+160,bx,bv,1);held(S,tR,tR+380,rec,{down:1});hit(S,tR+40,rec);tE=tR+380;
    const tm=pb.k?near(rush.filter(a=>a!==rec),uB,vB,tR).a:near(kick.filter(a=>a!==rec),uB,vB,tR).a;
    if(tm&&tm!==rec){const qm=cur(tm,tB),ta=Math.max(tR-30,tB+40+hyp(qm[0]-uB,qm[1]-vB)/(spd(tm)*.85)+80);cut(tm,tB);go(S,tm,tB+40,qm[0],qm[1]);go(S,tm,ta,uB+(pb.k?1:-1)*.8,vB+.5,1);hit(S,ta,tm);tackler=tm;tE=Math.max(tE,ta+320);}}
  else{
    const uE=sc?-yl-4:bx-ret,vE=clamp(bv+sg()*rr(0,6),-20,20),dist=hyp(bx-uE,bv-vE),tRun=Math.max(300,dist/(spd(rec)*.88));
    go(S,rec,tR+tRun*.5,(bx+uE)/2,(bv+vE)/2+rr(-1,1));go(S,rec,tR+tRun,uE,vE,1);
    held(S,tR,tR+tRun,rec,{yd:[S.X(uE),dir],gold:1});if(sc){held(S,tR+tRun,tR+tRun+520,rec,{gold:1});tE=tR+tRun+520;}else{held(S,tR+tRun,tR+tRun+320,rec,{down:1});tE=tR+tRun+320;}
    if(!sc){const tm=near(kick.filter(a=>a!==rec),uE,vE,tR+tRun).a;if(tm){const qm=cur(tm,tB),ta=Math.max(tR+tRun-40,tB+40+hyp(qm[0]-uE,qm[1]-vE)/(spd(tm)*.85)+80);cut(tm,tB);go(S,tm,tB+40,qm[0],qm[1]);go(S,tm,ta,uE+.8,vE+rr(-.4,.4),1);hit(S,ta+40,tm);tackler=tm;
      if(ta+40>tR+tRun){/* the runner is not stopped until the tackler is there */const ex=ta+40-(tR+tRun);S.ball=S.ball.filter(b=>!(b.k==='h'&&b.a===rec));held(S,tR,tR+tRun+ex,rec,{yd:[S.X(uE),dir],gold:1});held(S,tR+tRun+ex,tR+tRun+ex+320,rec,{down:1});
        rec.k=rec.k.filter(k=>k.t<tR+tRun-1);go(S,rec,tR+tRun+ex,uE,vE,1);tE=tR+tRun+ex+320;}}}}
  /* the rest converge on the play, each from where he is on an intercept line (nobody is left standing) */
  let tEnd=tE;const tgt=(t)=>cur(rec,Math.min(t,tE));
  const CV=[];const conv=(a,off)=>{if(a===rec||a===bk||a===tackler)return;CV.push([a,off]);};
  [...line,w1,w2,pp,Pn].forEach((a,j)=>conv(a,[-.8+(j%3)*.8,(j%2?1:-1)*(1.2+j*.15)]));
  rush.forEach((a,j)=>conv(a,[.9,(j%2?1:-1)*(1+j*.2)]));
  [g1,g2,j1,j2,...md].forEach((a,j)=>conv(a,[1.2,(j%2?1:-1)*(2+j*.25)]));
  {const end=tgt(tE);let T=Math.max(500,tE-tB);const ex=[...CV.map(x=>[x[0],x[1]]),[Rt,[3,cur(Rt,tB)[1]>end[1]?3:-3]]];
    ex.forEach(([a,off])=>{const qb=cur(a,tB);T=Math.max(T,hyp(end[0]+off[0]-qb[0],end[1]+off[1]-qb[1])/(spd(a)*.8)+200);});
    ex.forEach(([a,off])=>{const qb=cur(a,tB);cut(a,tB);go(S,a,tB+60,qb[0],qb[1]);go(S,a,tB+T,end[0]+off[0],end[1]+off[1],1);});tEnd=Math.max(tEnd,tB+T);}
  if(bk&&bk!==rec){const qb=cur(bk,tB);cut(bk,tB+1);go(S,bk,tB+50,qb[0],qb[1]);const end=tgt(tE);const tb2=tB+Math.max(400,hyp(end[0]+1-qb[0],end[1]-qb[1])/(spd(bk)*.8)+200);tEnd=Math.max(tEnd,tb2);go(S,bk,tb2,end[0]+1,end[1]+(qb[1]>end[1]?1.4:-1.4),1);}
  S.dur=tEnd+240;
  return S;
}


/* PURSUIT AS FOOTBALL. The game says where the run ends and who is credited with the stop; the field has to make that believable.
   The old reconstruction sent "the man who makes the stop" to the END of the run, from wherever he started: a safety 20 yards
   downfield ran away from the runner at the runner's speed for seconds, then waited. Now every defender who is ahead of a runner
   and not engaged by a blocker is run as a body (reaction, acceleration, top speed from his ratings, steering at the earliest point
   on the runner's path he can reach). A man the runner passes at that point gets his chance and misses: a lunge and a miss, not a
   tackle, because the game says the run goes on. The stop is credited to the defender who is best placed to make it at the end of the
   run (the man coming from behind or from the side), and he is run into it. Nobody runs away from the ball carrier. */
function fvPursuitFix(S,g,i){
  const RS=seeded(g.id*6151+i*17+3),rr=(a,b)=>a+(b-a)*RS();
  const K=FV_RTK,rs=ms=>ms/K,dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),sm=f=>f*f*(3-2*f);
  /* (a run that ends in a fumble is left as built: the loose ball and the pile on it are placed where the game says) */
  const segs=(S.ball||[]).filter((b,j,BB)=>b.k==='h'&&b.a&&b.a.tm===S.ot&&b.t1-b.t0>rs(500)&&!b.down&&!(S.fumT!=null&&b.t1>=S.fumT-rs(60))&&!(BB[j+1]&&BB[j+1].k==='a'&&BB[j+1].sp==='thr'&&BB[j+1].from===b.a));if(!segs.length)return S;
  S.mv=S.mv||[];
  for(const sg of segs){const car=sg.a,ctop=fvTop(fvActPl(S,car));
    /* the stretch in which he is running with it */
    let tA=null,tB=null;for(let t=sg.t0;t<sg.t1;t+=rs(60)){const q=fvAt(car.k,t),q2=fvAt(car.k,t+rs(60));if(dist(q,q2)/(rs(60)*K/1000)>ctop*.4){if(tA==null)tA=t;tB=t;}}
    if(tA==null||tB-tA<rs(360))continue;
    const dnSeg=(S.ball||[]).find(b=>b.k==='h'&&b.a===car&&b.down),tStop=dnSeg?dnSeg.t0:sg.t1,hitsAll=(S.fx||[]).filter(f=>f.a&&f.a.tm!==S.ot&&f.t>=sg.t0-1&&Math.abs(f.t-tStop)<rs(500)),hit=hitsAll.length?hitsAll.sort((x,y)=>Math.abs(x.t-tStop)-Math.abs(y.t-tStop))[0]:null;
    const tEnd=Math.min(sg.t1,hit?hit.t:tStop),T=hit?hit.a:null;if(tEnd-tA<rs(360))continue;
    const defs=S.act.filter(a=>a.tm!==S.ot),off=S.act.filter(a=>a.tm===S.ot&&a!==car),downs=(S.mv||[]).filter(e=>e.kind==='down'&&e.a).map(e=>e.a);
    const engagedOf=(a,t0,t1)=>{let en=0,cn=0;for(let t=t0;t<t1;t+=rs(80)){const q=fvAt(a.k,t);cn++;if(off.some(o=>dist(fvAt(o.k,t),q)<.95))en++;}return cn&&en/cn>.45;};
    /* does he run away from the runner? (ahead of him, moving with him at a real speed, the gap not closing) */
    const flagged=a=>{const top=fvTop(fvActPl(S,a));let run=0;for(let t=tA;t<tEnd-rs(100);t+=rs(60)){const c0=fvAt(car.k,t),c1=fvAt(car.k,t+rs(60)),d0=fvAt(a.k,t),d1=fvAt(a.k,t+rs(60));
        const cv=[c1[0]-c0[0],c1[1]-c0[1]],cn=Math.hypot(cv[0],cv[1]);if(cn<.05){run=0;continue;}const u=[cv[0]/cn,cv[1]/cn],rel=[d0[0]-c0[0],d0[1]-c0[1]],ahead=rel[0]*u[0]+rel[1]*u[1],d00=Math.hypot(rel[0],rel[1]);
        const dv=[d1[0]-d0[0],d1[1]-d0[1]],dn=Math.hypot(dv[0],dv[1]),dsp=dn/(rs(60)*K/1000),al=dn>0?(dv[0]*u[0]+dv[1]*u[1])/dn:0,cl=(d00-dist(d1,c1))/(rs(60)*K/1000);
        if(ahead>1.5&&d00<24&&dsp>top*.4&&al>.3&&cl<1.4){run+=rs(60);if(run>=rs(300))return t-run+rs(60);}else run=0;}
      /* or he simply runs off the other way: moving away from where the runner is and from where he will be in a second, fast, with no one of his own to cover.
         (A quarterback still behind the line is a pass play: the coverage is meant to be dropping) */
      let rn2=0;for(let t=tA;t<tEnd-rs(100);t+=rs(60)){const c0=fvAt(car.k,t),cF=fvAt(car.k,Math.min(t+rs(1000),tEnd)),d0=fvAt(a.k,t),d1=fvAt(a.k,t+rs(60));
        const dv=[d1[0]-d0[0],d1[1]-d0[1]],dsp=Math.hypot(dv[0],dv[1])/(rs(60)*K/1000),d00=dist(d0,c0);
        const away=dsp>top*.4&&d00>2.5&&d00<24&&(dv[0]*(c0[0]-d0[0])+dv[1]*(c0[1]-d0[1]))<0&&(dv[0]*(cF[0]-d0[0])+dv[1]*(cF[1]-d0[1]))<0,
          qbPocket=/oQB/.test(car.key.slice(1))&&(c0[0]-S.P0)*S.dir<.3;let cov=false;
        if(away&&!qbPocket){for(const o of off){if(/oL|oQB/.test(o.key.slice(1)))continue;const q=fvAt(o.k,t),q2=fvAt(o.k,t+rs(100));if(dist(q,d0)>6)continue;const ov=[(q2[0]-q[0]),(q2[1]-q[1])],on=Math.hypot(ov[0],ov[1])/(rs(100)*K/1000);if(on>2&&(ov[0]*dv[0]+ov[1]*dv[1])/((Math.hypot(ov[0],ov[1])*Math.hypot(dv[0],dv[1]))||1)>.6){cov=true;break;}}}
        if(away&&!qbPocket&&!cov){rn2+=rs(60);if(rn2>=rs(420))return t-rn2+rs(60);}else rn2=0;}
      return null;};
    /* a defender as a body chasing the runner. miss=true: when he reaches him he lunges and misses (the run goes on). Returns the path */
    const simulate=(a,tS,tStop,miss,commit,beaten)=>{const pl=fvActPl(S,a),top=fvTop(pl),vmax=top*K/1000*.96,am=fvAcc(pl)*.85*K*K/1e6,dtm=20,old=a.k.slice(),q0=fvAt(old,tS),q1=fvAt(old,tS+rs(40));
      /* the way he chases, from where he is against the runner's heading and the sideline, a cut, a quarterback, a beaten man */
      const ST=(()=>{if(!FV_TPL||!FV_PST)return {id:'plain',lag:0,lead:1,off:0,sp:1};
        const c0=fvAt(car.k,tS),c1=fvAt(car.k,Math.min(tS+rs(300),tB)),u0=[c1[0]-c0[0],c1[1]-c0[1]],un=Math.hypot(u0[0],u0[1]),u=un>.2?[u0[0]/un,u0[1]/un]:[car.tm===S.ot?S.dir:-S.dir,0],
          so=(c0[1]>FV_FW/2?1:-1),nrm=[-u[1],u[0]],nS=nrm[1]*so>=0?nrm:[-nrm[0],-nrm[1]],d0=[q0[0]-c0[0],q0[1]-c0[1]],
          e1=fvAt(car.k,Math.min(tS+rs(700),tB)),w2=[e1[0]-c1[0],e1[1]-c1[1]],wn=Math.hypot(w2[0],w2[1]),cut=un>.2&&wn>.6?Math.acos(clamp((u[0]*w2[0]+u[1]*w2[1])/wn,-1,1)):0;
        const cx={ahead:d0[0]*u[0]+d0[1]*u[1],lat:d0[0]*nS[0]+d0[1]*nS[1],dist:Math.hypot(d0[0],d0[1]),cut,beaten:!!beaten,qb:!!(fvActPl(S,car)&&fvActPl(S,car).pos==='QB'),lane:((a.key.charCodeAt(a.key.length-1)+a.key.length)%3-1)*.45};
        return plibPursuit(cx,rr)||{id:'plain',lag:0,lead:1,off:0,sp:1};})();
      let px=q0[0],py=q0[1],vx=(q1[0]-q0[0])/rs(40),vy=(q1[1]-q0[1])/rs(40),missT=null,downUntil=-1,side=0;const tab=[],N=Math.ceil((tStop-tS)/dtm)+1;
      const lag=rs(clamp((fvRead(pl)-.12)*1000,60,260)+ST.lag);   /* how long his read of the runner is behind */
      for(let k=0;k<N;k++){const t=tS+k*dtm;tab.push([px,py]);const vmx=(t>tStop-rs(1500)?vmax*1.08:vmax)*ST.sp;const c=fvAt(car.k,t),cr=fvAt(car.k,Math.max(tS,t-lag));let wx=0,wy=0;
        if(t<downUntil){wx=0;wy=0;}
        else{let best=null,bs=1e9,bt=t;for(let tau=t+rs(60);tau<=tStop+rs(500);tau+=rs(80)){const cc=fvAt(car.k,Math.min(tau,tB+rs(200)));const need=dist([px,py],cc)/vmx,have=tau-t,sl=need-have;if(sl<=0){best=cc;bt=tau;break;}if(sl<bs){bs=sl;best=cc;bt=tau;}}
          if(best&&ST.lead!==1)best=fvAt(car.k,Math.min(t+(bt-t)*ST.lead,tB+rs(200)));
          const rc=Math.min(1,lag/rs(260));let tg=best||c;   /* he is a beat behind the runner's cut */
          tg=[tg[0]+(cr[0]-c[0])*rc*.5,tg[1]+(cr[1]-c[1])*rc*.5];
          if(ST.off){const c2=fvAt(car.k,Math.min(t+rs(150),tB)),cv=[c2[0]-c[0],c2[1]-c[1]],cn=Math.hypot(cv[0],cv[1])||1,nx=-cv[1]/cn,ny=cv[0]/cn,so2=(c[1]>FV_FW/2?1:-1),sg2=(ny*so2>=0)?1:-1,fd=clamp(dist([px,py],c)/6,0,1);tg=[tg[0]+nx*sg2*ST.off*fd,clamp(tg[1]+ny*sg2*ST.off*fd,.8,FV_FW-.8)];}
          const dd=dist([px,py],tg),dc=dist([px,py],c);
          if(miss&&missT==null&&dc<2.0&&t>tS+rs(200)){missT=t;const cv=[fvAt(car.k,t+rs(60))[0]-c[0],fvAt(car.k,t+rs(60))[1]-c[1]];side=((px-c[0])*cv[1]-(py-c[1])*cv[0])>=0?1:-1;downUntil=t+rs(720);if(commit)S.mv.push({kind:'down',a,t0:t+rs(120),t1:t+rs(720)});}
          if(missT!=null&&t<missT+rs(260)){tg=[c[0],c[1]+side*1.3];}
          const cn2=fvAt(car.k,t+dtm),cs=Math.hypot(cn2[0]-c[0],cn2[1]-c[1])/dtm*.9;
          if(dd<.85){wx=(cn2[0]-c[0])/dtm*.95;wy=(cn2[1]-c[1])/dtm*.95;}
          else{const sp=Math.min(vmx,dd/rs(220)*1.45+cs);wx=(tg[0]-px)/dd*sp;wy=(tg[1]-py)/dd*sp;}}
        let ax=(wx-vx)/dtm,ay=(wy-vy)/dtm;const an=Math.hypot(ax,ay);if(an>am*(t<downUntil?2.5:1)){ax*=am*(t<downUntil?2.5:1)/an;ay*=am*(t<downUntil?2.5:1)/an;}vx+=ax*dtm;vy+=ay*dtm;px+=vx*dtm;py+=vy*dtm;}
      const fn=t=>{const f=(t-tS)/dtm,k=clamp(Math.floor(f),0,tab.length-2),u=clamp(f-k,0,1);return [tab[k][0]+(tab[k+1][0]-tab[k][0])*u,clamp(tab[k][1]+(tab[k+1][1]-tab[k][1])*u,.8,FV_FW-.8)];};
      return {fn,tab,tS,tStop,missT};};
    const apply=(a,r)=>{try{fvSplice(a,r.tS,r.tStop,r.fn,0,true);}catch(e){softErr('fvSplice',e);}};
    const react=a=>sg.t0+rs(clamp((fvRead(fvActPl(S,a))-.1)*1000,60,300));
    /* 1. the men who were running away from him are run as pursuers; a man the runner passes gets his chance and misses */
    const redone=new Set();
    for(const a of defs){if(a===T||downs.includes(a))continue;const tb=flagged(a);if(tb==null)continue;if(engagedOf(a,tb,tEnd))continue;
      const tS=Math.max(sg.t0,tb-rs(80));apply(a,simulate(a,tS,tEnd,true,true,true));redone.add(a);}
    /* 2. the man credited with the stop: if he was running away from the runner OR left well behind at contact, reassign cleanly to a defender who can genuinely close at full speed (never put the carrier in slow-motion) */
    if(T&&hit&&(flagged(T)!=null||dist(fvAt(T.k,hit.t),fvAt(car.k,hit.t))>2.2)){
      let best=null,bg=1e9;let tc=hit.t;
      for(const a of defs){if(downs.includes(a)||!fvSwapOK(S,T,a)||!fvTradeOK(S,g,i,T,a))continue;if(engagedOf(a,sg.t0,tc))continue;const done=redone.has(a),r=done?{fn:t=>fvAt(a.k,t),tS:sg.t0,missT:1}:simulate(a,react(a),tc,true,false);const gap=dist(r.fn(tc),fvAt(car.k,tc));
        const score=gap+(r.missT!=null?.25:0);if(score<bg){bg=score;best={a,r};}}
      if(best){let T2=best.a;const pl=fvActPl(S,T);
        if(T2!==T){const pT=pl,p2=fvActPl(S,T2);fvRename(S,T,p2);fvRename(S,T2,pT);fvTraded(S,T,T2);}
        hit.a=T2;
        if(!redone.has(T2)){const r2=simulate(T2,react(T2),tc,true,true);apply(T2,r2);}
        {const gapNow=dist(fvAt(T2.k,tc),fvAt(car.k,tc));
          /* pick any defender who can reach cEnd at full sprint on a clean angle; never slow down the ball carrier */
          if(gapNow>2.0){const cEnd=fvAt(car.k,tc);let pick=null;
            for(const pass of [0,1]){
              for(const a of defs){if(downs.includes(a)||engagedOf(a,sg.t0,tc))continue;
                if(pass===0&&(!fvSwapOK(S,T2,a)||!fvTradeOK(S,g,i,T2,a)))continue;
                const top=fvTop(fvActPl(S,a)),ta=react(a);if(ta>=tc-rs(300))continue;
                const p0=fvAt(a.k,ta),need=dist(p0,cEnd)/(top*1.0),have=(tc-ta)*K/1000;if(need>have*1.04)continue;
                const off=dist(fvAt(a.k,tc),cEnd);if(!pick||off<pick.off)pick={a,ta,p0,off,swap:pass===0};}
              if(pick)break;}
            if(pick){const A=pick.a,dE=dist(pick.p0,cEnd),u=dE>1e-6?[(cEnd[0]-pick.p0[0])/dE,(cEnd[1]-pick.p0[1])/dE]:[0,0],tg=[cEnd[0]-u[0]*.72,cEnd[1]-u[1]*.72];
              try{fvSplice(A,pick.ta,tc,t=>{const f=clamp((t-pick.ta)/Math.max(1,tc-pick.ta),0,1),e=f*f*(3-2*f)*.25+f*.75;return [pick.p0[0]+(tg[0]-pick.p0[0])*e,pick.p0[1]+(tg[1]-pick.p0[1])*e];},rs(240),false);}catch(e){softErr('fvSplice',e);}
              if(A!==T2&&pick.swap){const pl2=fvActPl(S,T2),pA=fvActPl(S,A);fvRename(S,T2,pA);fvRename(S,A,pl2);fvTraded(S,T2,A);}
              hit.a=A;T2=A;}}}
        /* the last stretch: he closes cleanly into contact without ever slowing the runner */
        const gap0=dist(fvAt(T2.k,tc),fvAt(car.k,tc)),top2=fvTop(fvActPl(S,T2)),t0=Math.max(best.r.tS||sg.t0,tc-Math.max(rs(1050),gap0/(top2*.35*K/1000))),old=T2.k.slice();try{fvSplice(T2,t0,tc,t=>{const o=fvAt(old,t),c=fvAt(car.k,t),f=sm(clamp((t-t0)/Math.max(1,tc-t0),0,1)),dx=o[0]-c[0],dy=o[1]-c[1],dd=Math.hypot(dx,dy)||1,tg=[c[0]+dx/dd*.72,c[1]+dy/dd*.72];return [o[0]+(tg[0]-o[0])*f,o[1]+(tg[1]-o[1])*f];},rs(280),false);}catch(e){softErr('fvSplice',e);}
        if(T2!==T){const eng=engagedOf(T,tA,tEnd);if(!eng)apply(T,simulate(T,react(T),tEnd,true,true));}}}
  }
  return S;}

/* NOBODY OUTRUNS A HUMAN, AND NOBODY IS ALLOWED TO "ARRIVE" BY BURSTING.
   The last word on how fast anyone moves. The result fixes a handful of moments for each man: where he lines up, where he is
   when he catches or takes the hand-off and when he is down, where he is when he makes a tackle or is tackled. Between two of
   those moments a path may be anything the scene builder drew, but it has to be one a man can run. This pass treats the fixed
   moments as hard anchors and makes every stretch between them feasible at his own top speed: if the drawn path asks for more
   than he can do, he sets off EARLIER and takes a smoother line (the path is projected onto what he can reach from the last
   anchor and still get back to the next one), instead of getting a speed allowance for the occasion.
   Where even the straight run between two anchors needs more than his top speed (a tackle the result needs sooner than he could
   get there), that one stretch is run at exactly the speed it needs, at a constant pace: the smallest possible violation, never
   a burst, never a teleport.
   Acceleration and direction: after the speed is feasible, the change in velocity from one step to the next is limited to what a
   body can do (a human cannot reverse a sprint in a step), also between anchors, so a cut is a curve and not a corner. */
let FV_IT=40,FV_RR=4,FV_AMAX=18,FV_AK=1.15,FV_PST=true,FV_TKL=true;
/* the moments the result fixes for one man: where he lines up, the ball arriving in his hands and leaving them, a hit he makes or takes,
   the scene's own fixed moments. mask/ax/ay get the step index and the spot (his path as drawn) of each */
function fvAnchors(S,a,st,n,mask,ax,ay,q0x,q0y){
  const B=S.ball||[],hx=S.fx||[];mask.fill(0);
  const add=t=>{if(!(t>=0))return;const j=Math.min(n-1,Math.max(0,Math.round(t/st)));/* (two fixed moments a step apart, a catch and the ball in his hands, are one instant: pinning both would pin the velocity between them) */if(!mask[j]&&!(j>0&&mask[j-1]&&j-1>0)&&!(j<n-1&&mask[j+1])){mask[j]=1;ax[j]=q0x[j];ay[j]=q0y[j];}};
  add(0);for(const b of B){if(b.k==='h'&&b.a===a){add(b.t0);add(b.t1);}else{if(b.from===a)add(b.t0);if(b.to===a)add(b.t1);}}
  for(const f of hx)if(f.a===a)add(f.t);for(const x of S.anch||[])if(x[0]===a)add(x[1]);
  /* the hit a carrier takes: the man who tackles him is the other end of it */
  for(const f of hx){if(f.a&&f.a!==a&&(B.some(b=>b.k==='h'&&b.a===a&&Math.abs(b.t1-f.t)<st*3)||(f.a.tm!==a.tm&&B.some(b=>b.k==='h'&&b.a===a&&!b.down&&b.t0<=f.t+1&&f.t<=b.t1+1))))add(f.t);}}
/* A STOP NOBODY COULD GET TO. The result says who is credited with a tackle and when the runner is down; the man it names may be somewhere
   he cannot have been (a blitzer who was rushing the passer a second and a half before a short catch is stopped on the far side of the
   field). The solver would then have to run him at more than his top speed to be there (a "floor"). Before it does, the credit goes
   to a defender who can get there at a run, as it does on a long run (the player is the same, the body that makes the stop is the one in position;
   the two men swap bodies). Only where nobody can does the solver's floor remain, and it is counted. */
function fvReach(S,g,i){
  if(!S||!S.act||S.bad||S.fumT!=null)return S;
  const K=FV_RTK,rs=ms=>ms/K,st=20,n=Math.ceil(S.dur/st)+1,dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),hx=S.fx||[];
  const q0x=new Float64Array(n),q0y=new Float64Array(n),ax=new Float64Array(n),ay=new Float64Array(n),mask=new Uint8Array(n);
  /* the stretch that ends in his hit asks for what fraction of his top speed? */
  const demand=(T,tc)=>{const pl=fvActPl(S,T);if(!pl)return 0;fvGrid(T.k,st,n,q0x,q0y);fvAnchors(S,T,st,n,mask,ax,ay,q0x,q0y);
    const j1=Math.min(n-1,Math.max(0,Math.round(tc/st)));let j0=-1;for(let j=j1-1;j>=0;j--)if(mask[j]){j0=j;break;}if(j0<0||!mask[j1])return 0;
    return Math.hypot(ax[j1]-ax[j0],ay[j1]-ay[j0])/((j1-j0)*st*K/1000)/fvTop(pl);};
  for(const f of hx.slice()){const T=f.a;if(!T||T.tm===S.ot||!hx.includes(f))continue;const dm=demand(T,f.t);if(dm<=.97)continue;
    const tc=f.t,spot=fvAt(T.k,tc),ta=Math.max(rs(300),tc-rs(1600)),tw=(tc-ta)*K/1000;let best=null;
    for(const d of S.act){if(d===T||d.tm===S.ot||!fvSwapOK(S,T,d)||!fvTradeOK(S,g,i,T,d)||(S.mv||[]).some(m=>m.kind==='down'&&m.a===d&&m.t1>=ta))continue;
      const pd=fvActPl(S,d);if(!pd)continue;const p0=fvAt(d.k,ta),need=dist(p0,spot)/(tw*fvTop(pd)*.8);
      if(need<=1&&(!best||need<best.need))best={d,p0,need};}
    if(!best)continue;
    const D=best.d,pT=fvActPl(S,T),pD=fvActPl(S,D),f2=hx.find(g=>g!==f&&g.a===D);fvRename(S,T,pD);fvRename(S,D,pT);fvTraded(S,T,D);f.a=D;   /* the credited man's body is the one at the stop */
    if(f2){f2.a=T;   /* the man who was at the stop anyway takes the first hit; the one who could not be there takes his later one, or none if he cannot reach that either */
      if(demand(T,f2.t)>.97){const k=hx.indexOf(f2);if(k>=0)hx.splice(k,1);}}
    else{const p0=best.p0,to=[spot[0],spot[1]];
      try{fvSplice(D,ta,tc,t=>{const u=clamp((t-ta)/(tc-ta),0,1),e=u*u*(3-2*u)*.35+u*.65;return [p0[0]+(to[0]-p0[0])*e,p0[1]+(to[1]-p0[1])*e];},rs(260),false);}catch(e){softErr('fvSplice',e);}}
    }
  return S;}
/* a path sampled at j*st for j<n, in one pass (the same Hermite curve fvAt draws, without searching the keys for every sample) */
function fvGrid(k,st,n,X,Y){
  const m=k.length;let i=0;
  for(let j=0;j<n;j++){const t=j*st;
    if(t<=k[0].t){X[j]=k[0].x;Y[j]=k[0].y;continue;}
    if(t>=k[m-1].t){X[j]=k[m-1].x;Y[j]=k[m-1].y;continue;}
    while(k[i+1].t<t)i++;
    const a=k[i],b=k[i+1],dt=b.t-a.t,u=(t-a.t)/dt;let m0x=0,m0y=0,m1x=0,m1y=0;
    if(!(a.s||i===0)){const p=k[i-1],q=k[i+1],d=q.t-p.t;m0x=(q.x-p.x)/d*dt;m0y=(q.y-p.y)/d*dt;}
    if(!(b.s||i+1===m-1)){const p=k[i],q=k[i+2],d=q.t-p.t;m1x=(q.x-p.x)/d*dt;m1y=(q.y-p.y)/d*dt;}
    const u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2,h11=u3-u2;
    X[j]=h00*a.x+h10*m0x+h01*b.x+h11*m1x;Y[j]=h00*a.y+h10*m0y+h01*b.y+h11*m1y;}}
function fvSpeedCap(S){
  const K=FV_RTK,st=20,n=Math.ceil(S.dur/st)+1,dt=st*K/1000;
  const q0x=new Float64Array(n),q0y=new Float64Array(n),qx=new Float64Array(n),qy=new Float64Array(n),ax=new Float64Array(n),ay=new Float64Array(n),vs=new Float64Array(n),mask=new Uint8Array(n);
  for(const a of S.act){const pl=fvActPl(S,a);if(!pl)continue;const top=fvTop(pl),vm=top*1.05*dt;
    fvGrid(a.k,st,n,q0x,q0y);
    fvAnchors(S,a,st,n,mask,ax,ay,q0x,q0y);
    /* the speed allowed on each step: his own, or what that stretch between two anchors needs at the very least */
    vs.fill(vm);{let j0=-1;for(let j=0;j<n;j++){if(!mask[j])continue;if(j0>=0&&j>j0){const need=Math.hypot(ax[j]-ax[j0],ay[j]-ay[j0])/(j-j0)*1.02;if(need>vm){for(let u=j0+1;u<=j;u++)vs[u]=need;}}j0=j;}}
    const amax=Math.min(FV_AMAX,Math.max(8,fvAcc(pl)*FV_AK))*dt*dt;   /* his own: what his burst gives him (about 13 yd/s^2 for an average skill player, about 9 for a lineman), with a little to spare for a plant or a cut */
    /* most paths are already fine: leave them exactly as drawn. Only a man whose path asks for too much speed or too sudden a change
       of velocity (or whose fixed moments need more than his speed) is touched */
    {let viol=false;for(let j=1;j<n&&!viol;j++){const dx=q0x[j]-q0x[j-1],dy=q0y[j]-q0y[j-1];if(dx*dx+dy*dy>vs[j]*vs[j]*1.030225)viol=true;}
      for(let j=1;j<n-1&&!viol;j++){const x=q0x[j-1]+q0x[j+1]-2*q0x[j],y=q0y[j-1]+q0y[j+1]-2*q0y[j];if(x*x+y*y>amax*amax*1.04)viol=true;}
      if(!viol)continue;}
    qx.set(q0x);qy.set(q0y);
    const sweep=()=>{let chg=0;for(let j=1;j<n;j++){if(mask[j]){qx[j]=ax[j];qy[j]=ay[j];}else{const dx=qx[j]-qx[j-1],dy=qy[j]-qy[j-1],d=Math.sqrt(dx*dx+dy*dy);if(d>vs[j]){const f=vs[j]/d;qx[j]=qx[j-1]+dx*f;qy[j]=qy[j-1]+dy*f;chg=1;}}}
      for(let j=n-2;j>=0;j--){if(mask[j]){qx[j]=ax[j];qy[j]=ay[j];}else{const dx=qx[j]-qx[j+1],dy=qy[j]-qy[j+1],d=Math.sqrt(dx*dx+dy*dy);if(d>vs[j+1]){const f=vs[j+1]/d;qx[j]=qx[j+1]+dx*f;qy[j]=qy[j+1]+dy*f;chg=1;}}}return chg;};
    /* solve in place, starting from the current path (the first time the path as drawn; after that the last answer, which only has to be tightened) */
    const solve=()=>{
      for(let it=0;it<10;it++)if(!sweep())break;
      /* acceleration: wherever the change of velocity from one step to the next is more than a body can do, ease that point toward
         the midpoint of its neighbours (a symmetric relaxation: it spreads a too-sudden start, stop or cut over the steps around it
         and cannot oscillate), then make the speeds and anchors true again; a few rounds settle it */
      for(let r=0;r<FV_RR;r++){let moved=0;
        for(let it=0;it<FV_IT;it++){const m0=moved;for(let jj=1;jj<n-1;jj++){
          const bx=qx[jj-1]+qx[jj+1]-2*qx[jj],by=qy[jj-1]+qy[jj+1]-2*qy[jj],an2=bx*bx+by*by;
          if(an2>amax*amax){const an=Math.sqrt(an2),f=(an-amax)*.45/an;
            if(!mask[jj]){qx[jj]+=bx*f;qy[jj]+=by*f;moved++;}
            else{/* the point is fixed (a catch, a hand-off, a hit): the steps on either side give way instead */
              const h=f*.5;let m2=false;/* (and the men a few steps further out give way too, by less: a start or a stop at a fixed moment is eased over the half second around it, not the one step on either side, which the next step would simply undo) */for(let w=1;w<=10;w++){const hw=h*(11-w)/10*(w>1?.7:1);if(jj-w>=0&&!mask[jj-w]){qx[jj-w]-=bx*hw;qy[jj-w]-=by*hw;m2=true;}if(jj+w<n&&!mask[jj+w]){qx[jj+w]-=bx*hw;qy[jj+w]-=by*hw;m2=true;}}if(m2)moved++;}}}if(moved===m0)break;}
        if(!moved)break;for(let k=0;k<3;k++)sweep();}};
    /* the curve the renderer draws is a spline through these points, which can run faster than the steps between them (at a
       corner, at an anchor): measure the real curve at four points per step and tighten any step that overshoots, then solve again */
    const lim=top*1.06*dt;
    for(let round=0;round<6;round++){solve();let bad=0;
      for(let j=1;j<n;j++){/* the curve between step j-1 and j, as fvAt draws it (a stop flag at the last key; none elsewhere) */
        const m0x=j-1===0?0:(qx[j]-qx[j-2])/2,m0y=j-1===0?0:(qy[j]-qy[j-2])/2,m1x=j===n-1?0:(qx[j+1]-qx[j-1])/2,m1y=j===n-1?0:(qy[j+1]-qy[j-1])/2;
        let mx=0,px=qx[j-1],py=qy[j-1];
        for(let u=1;u<=4;u++){const s1=u/4,s2=s1*s1,s3=s2*s1,h00=2*s3-3*s2+1,h10=s3-2*s2+s1,h01=-2*s3+3*s2,h11=s3-s2;
          const cx=h00*qx[j-1]+h10*m0x+h01*qx[j]+h11*m1x,cy=h00*qy[j-1]+h10*m0y+h01*qy[j]+h11*m1y,d=Math.sqrt((cx-px)*(cx-px)+(cy-py)*(cy-py))*4;if(d>mx)mx=d;px=cx;py=cy;}
        if(mx>lim*1.001&&vs[j]>vm*.55&&!(vs[j]>vm*1.0001)){vs[j]*=Math.max(.8,lim/mx);bad++;}}
      if(!bad)break;}
    {let ch=0;for(let j=0;j<n;j++){const dx=qx[j]-q0x[j],dy=qy[j]-q0y[j],d=dx*dx+dy*dy;if(d>ch)ch=d;}
      if(ch>.0004){const out=new Array(n);for(let j=0;j<n;j++)out[j]={t:j*st,x:qx[j],y:qy[j],s:0};out[n-1].s=1;a.k=out;}}}
  return S;}

/* the last check on every tackle: the tackler is on the ball carrier at the moment of the hit. If anything along the way left him short,
   the last stretch of his approach closes onto the runner, at a speed his legs allow */
function fvHitClose(S){
  const K=FV_RTK,rs=ms=>ms/K,sm=f=>f*f*(3-2*f),hs=(S.ball||[]).filter(b=>b.k==='h'&&b.a);
  for(const f of S.fx||[]){if(!f.a)continue;const sg=hs.filter(s=>s.a.tm!==f.a.tm&&s.t0<=f.t+rs(300)&&f.t<=s.t1+rs(300)).pop();if(!sg)continue;const c0=sg.a;
    const q=fvAt(f.a.k,f.t),c=fvAt(c0.k,f.t),d=Math.hypot(q[0]-c[0],q[1]-c[1]);if(d<=1.3)continue;
    const top=fvTop(fvActPl(S,f.a)),win=Math.max(rs(700),(d-.75)/(top*.35*K/1000)),t0=Math.max(0,f.t-win),old=f.a.k.slice(),cold=c0.k.slice();
    /* (another man in on the same stop already holds that side of the runner: this one comes in at an angle beside him, a body's width away) */
    const mates=(S.fx||[]).filter(h=>h!==f&&h.a&&h.a!==f.a&&h.a.tm===f.a.tm&&Math.abs(h.t-f.t)<rs(250)).map(h=>fvAt(h.a.k,f.t));
    const side=(cc,ux,uy)=>{let a=Math.atan2(uy,ux);for(const m of mates){const mx=m[0]-cc[0],my=m[1]-cc[1];if(Math.hypot(cc[0]+Math.cos(a)*.75-m[0],cc[1]+Math.sin(a)*.75-m[1])<1.05){const am=Math.atan2(my,mx),dA=Math.atan2(Math.sin(a-am),Math.cos(a-am));a=am+(dA>=0?1:-1)*1.6;}}return [Math.cos(a),Math.sin(a)];};
    try{fvSplice(f.a,t0,f.t,t=>{const o=fvAt(old,t),cc=fvAt(cold,t),w=sm(clamp((t-t0)/(f.t-t0),0,1)),dx=o[0]-cc[0],dy=o[1]-cc[1],dd=Math.hypot(dx,dy)||1,u=mates.length?side(cc,dx/dd,dy/dd):[dx/dd,dy/dd],tg=[cc[0]+u[0]*.75,cc[1]+u[1]*.75];return [o[0]+(tg[0]-o[0])*w,o[1]+(tg[1]-o[1])*w];},rs(300),false);}catch(e){softErr('fvSplice',e);}}
  return S;}

/* A ball in the air is a thing a defender can get a hand on. The play engine decides who makes the play (an interception, a
   break-up, a drop, a completion); the field must not show a pass travelling through a defender who has a real chance at it
   and does nothing. Where the engine says nobody got a hand on it, the pass clears the man in its lane (the quarterback saw him
   and put it over him) and he goes up for it and cannot reach it; a man the pass goes close to is never left standing. */
function fvBallAware(S,g,i){
  const p=g.plays[i];if(!p||p.type==='int'||(p.m&&p.m.scr))return S;const K=FV_RTK,rs=ms=>ms/K,dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  S.mv=S.mv||[];
  for(const th of S.ball.filter(b=>b.k==='a'&&b.sp==='thr'&&b.t1>b.t0)){
    /* a pass broken up has a defender at the ball when it arrives: the man the engine names if he can be there, otherwise the defender
       who can (the player's name goes with the body that makes the play) */
    if(p.type==='inc'&&p.m&&p.m.pbu){const E0=th.B||(th.to?fvAt(th.to.k,th.t1):null);if(E0){const Dd=S.act.filter(a=>a.tm!==S.ot),tA=Math.max(0,th.t0-rs(300)),
          req=a=>{const top=fvTop(fvActPl(S,a)),gap=Math.max(0,dist(fvAt(a.k,tA),E0)-.9);return gap/((th.t1-tA)*K/1000)/top;};
        const named=Dd.find(a=>{const q=fvActPl(S,a);return q&&p.m.cv!=null&&q.id===p.m.cv;});
        let d0=named&&req(named)<=1.0?named:(named?Dd.filter(a=>fvSwapOK(S,named,a)&&fvTradeOK(S,g,i,named,a,1)):Dd).slice().sort((x,y)=>req(x)-req(y))[0];
        if(d0){if(d0!==named&&named&&p.m.cv!=null){const pn=fvActPl(S,named),pd=fvActPl(S,d0);if(pn&&pd){fvRename(S,d0,pn);fvRename(S,named,pd);fvTraded(S,d0,named);}}
        const q1=fvAt(d0.k,th.t1),gap=dist(q1,E0);
        if(gap>1.0){const old=d0.k.slice(),tg=[E0[0]+((q1[0]-E0[0])/(gap||1))*.55,E0[1]+((q1[1]-E0[1])/(gap||1))*.55],q1o=fvAt(old,th.t1);let sh=[tg[0]-q1o[0],tg[1]-q1o[1]];{const ml=Math.hypot(sh[0],sh[1]),lim=fvTop(fvActPl(S,d0))*.7*(th.t1-tA)*K/1000;if(ml>lim&&ml>0)sh=[sh[0]*lim/ml,sh[1]*lim/ml];}   /* (about 0.9 of his top speed at the fastest point of the closing) */
          try{fvSplice(d0,Math.max(0,tA-120),th.t1,t=>{const o=fvAt(old,t),f=clamp((t-tA)/(th.t1-tA),0,1),e=.5*f*f*(3-2*f)+.5*f;return [o[0]+sh[0]*e,o[1]+sh[1]*e];},rs(1100),false);}catch(e){softErr('fvSplice',e);}}
        if(!S.mv.some(m=>m.kind==='lift'&&m.a===d0&&Math.abs(m.t1-th.t1)<rs(400)))S.mv.push({kind:'lift',a:d0,t0:th.t1-rs(250),t1:th.t1+rs(220),h:4.2});}}}
    const E=th.B||(th.to?fvAt(th.to.k,th.t1):null);if(!E)continue;
    const D=S.act.filter(a=>a.tm!==S.ot);
    const cov=D.map(d=>[d,dist(fvAt(d.k,th.t1),E)]).sort((x,y)=>x[1]-y[1])[0];const covA=cov&&cov[1]<1.7?cov[0]:null;
    /* The football flies the arc its throw gives it, and is never bent around anybody. A defender the pass goes right through, when the
       engine says nobody got a hand on it, was simply not standing there: he was a step off the lane (late off the receiver he was
       sitting on, shaded to the other side). And a man the pass goes close by goes up for it, if he is the sort who does. */
    for(const d of D){if(d===covA)continue;const pl=fvActPl(S,d);let bd=9,bt=null,bq=null,bb=null;
      for(let f=.08;f<=.9;f+=.02){const t=th.t0+f*(th.t1-th.t0),bp=fvBall(S,t,t);if(!bp)continue;const q=fvAt(d.k,t),dd=dist(q,[bp.x,bp.y]);if(dd<bd){bd=dd;bt=t;bq=q;bb=[bp.x,bp.y];}}
      if(bt==null||bd>2.2)continue;
      if(bd<1.7){/* off the lane, by the width of a man and his reach */
        const nx=(()=>{const b2=fvBall(S,bt+rs(60),bt+rs(60));return b2?[b2.x-bb[0],b2.y-bb[1]]:[1,0];})(),nn=Math.hypot(nx[0],nx[1])||1,perp=[-nx[1]/nn,nx[0]/nn];
        let sgn=((bq[0]-bb[0])*perp[0]+(bq[1]-bb[1])*perp[1])>=0?1:-1;const need=1.75-bd,old=d.k.slice(),tA=Math.max(0,bt-rs(1300)),tB=bt+rs(700),top=fvTop(pl);
        const lim=top*.3*(bt-tA)*K/1000,mag=Math.min(need,lim);
        try{fvSplice(d,Math.max(0,tA-140),tB,t=>{const o=fvAt(old,t),f1=clamp((t-tA)/(bt-tA),0,1),f2=clamp((t-bt)/(tB-bt),0,1),e=(t<=bt?f1*f1*(3-2*f1):1-f2*f2*(3-2*f2));return [o[0]+perp[0]*sgn*mag*e,o[1]+perp[1]*sgn*mag*e];},rs(500),false);}catch(e){softErr('fvSplice',e);}}
      if(pl&&av(pl,'awr')>=55&&bd<2.2)S.mv.push({kind:'lift',a:d,t0:bt-rs(230),t1:bt+rs(200),h:3.6});}
  }
  return S;}

/* the ball moves between hands: a handoff is the two men coming together with the ball travelling the last foot between them,
   a catch ends with the ball in the receiver's hands where he is, a kick starts from the ball's spot. Where the paths left
   the two apart, they are brought together early enough to get there at a run, never by a jump */
function fvExchange(S){
  const B=S.ball,K=FV_RTK,rs=ms=>ms/K,dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),sm=f=>f*f*(3-2*f);
  /* put a man at the meeting point for the exchange by the time of it. The correction is then FADED OUT after the exchange at a pace
     that adds no more than about 2 yd/s to his own movement (before, it was undone in a quarter of a second: a velocity spike
     right as the ball reached him) */
  const bring=(a,t0,t1,to)=>{const old=a.k.slice(),top=fvTop(fvActPl(S,a)),p1=fvAt(old,t1),dd=dist(p1,to),off=[to[0]-p1[0],to[1]-p1[1]];t0=Math.min(t0,t1-dd/(Math.max(5,top)*.3*K/1000));t0=Math.max(t0,5);
    const tail=Math.min(rs(1300),Math.max(rs(380),dd/2*1000/K)),tE=Math.min(S.dur,t1+tail);
    try{fvSplice(a,t0,tE,t=>{const q=fvAt(old,t);if(t<=t1){const f=sm(clamp((t-t0)/(t1-t0),0,1));return [q[0]+off[0]*f,q[1]+off[1]*f];}   /* (the correction is carried along WITH him: pulling him toward the fixed meeting point instead had him arrive early, stall there and set off again) */
      const g=1-sm(clamp((t-t1)/Math.max(1,tE-t1),0,1));return [q[0]+off[0]*g,q[1]+off[1]*g];},rs(260));}catch(e){softErr('fvSplice',e);}};
  const ins=[];
  for(let j=1;j<B.length;j++){const a=B[j-1],c=B[j];let tb=c.t0;
    if(a.k==='h'&&c.k==='h'&&a.a!==c.a&&a.a.tm===c.a.tm&&!c.down&&!a.down&&!c.fumble){
      const X=a.a,Y=c.a,sn=B.find(q=>q.sp==='snap'),tmin=(sn?sn.t1:0)+rs(60),topY=Math.max(5,fvTop(fvActPl(S,Y)));let tb2=tb;
      for(let q=0;q<8;q++){const d0=dist(fvAt(X.k,tb2),fvAt(Y.k,tb2));if(Math.max(0,d0-1.0)/(Math.max(rs(80),tb2-tmin)*K/1000)<=topY*.6)break;tb2+=rs(90);}
      if(tb2>tb){const tN=B[j+1];const lim=tN?tN.t0-rs(80):c.t1;tb2=Math.min(tb2,Math.max(tb,lim));c.t0=tb2;}
      tb=tb2;const pX=fvAt(X.k,tb),pY=fvAt(Y.k,tb),d=dist(pX,pY);
      if(d>1.15){const u=d>1e-3?[(pY[0]-pX[0])/d,(pY[1]-pX[1])/d]:[0,1],win=rs(d>3?900:550),vY=dist(fvAt(Y.k,tb-rs(60)),pY)/(rs(60)*K/1000),give=Math.max(0,d-.95)*clamp(.5+vY*.06,.5,.9),   /* the giver does the reaching: a runner at speed keeps his path */mX=[pX[0]+u[0]*give,pX[1]+u[1]*give],mY=[mX[0]+u[0]*.95,mX[1]+u[1]*.95];
        if(give>.05)bring(X,tb-win,tb,mX);bring(Y,tb-win,tb,mY);}
      const tX=tb-rs(70),tY=tb+rs(50);if(tX>a.t0+5){a.t1=Math.min(a.t1,tX);c.t0=tY;ins.push([j,{k:'a',t0:tX,t1:tY,A:null,B:null,h:.25,sp:'',from:X,to:Y}]);}
    }
    else if(a.k==='a'&&c.k==='h'&&a.sp!=='snap'&&c.a){
      const pY=fvAt(c.a.k,tb),Bp=a.to?fvAt(a.to.k,a.t1):a.B;if(!Bp)continue;const d=dist(pY,Bp);
      if(d>.3&&d<=1.5){a.B=[pY[0],pY[1]];a.to=null;}
      else if(d>1.5&&d<12){bring(c.a,Math.max(a.t0,tb-rs(450)),tb,Bp);}
    }
    else if(a.k==='h'&&c.k==='a'&&c.sp==='boot'&&a.a){
      const pH=fvAt(a.a.k,tb),A0=c.A||(c.from?fvAt(c.from.k,c.t0):null);if(A0&&dist(pH,A0)>.2&&dist(pH,A0)<2){c.A=[pH[0],pH[1]];c.from=null;}
    }
  }
  /* the kicker (kickoff, field goal, try) meets the ball as he strikes it: just behind it, on its line */
  for(const c of B){if(c.k!=='a'||c.sp!=='boot')continue;   /* (a field goal: only the strike; the later legs, a bounce short or the flight on past the posts, are the ball's alone) */
   const kk=S.act.find(x=>/(kK|fK)$/.test(x.key));if(!kk)continue;
    const A0=c.A||(c.from?fvAt(c.from.k,c.t0):null);if(!A0)continue;const B1=c.B||A0,L=dist(A0,B1);if(L<1)continue;
    const u=[(B1[0]-A0[0])/L,(B1[1]-A0[1])/L],to=[A0[0]-u[0]*.55,A0[1]-u[1]*.55];if(dist(fvAt(kk.k,c.t0),A0)>1.0)bring(kk,c.t0-rs(500),c.t0,to);break;}
  for(let k=ins.length-1;k>=0;k--)B.splice(ins[k][0],0,ins[k][1]);
  return S;
}

/* the penalty flag: an official throws it the moment the foul is committed, toward the man who committed it, and it lies
   on the turf where it lands for the rest of the play. Holding is called as the blocks are being fought (about a second
   after the snap), defensive holding as the routes are being run, interference as the ball arrives, a late hit just after
   the whistle. Nothing about the play changes: the flag is drawn over it */
function fvFlag(S,g,i,ko){
  const p=g.plays[i];if(!p||!S||!S.act||!S.act.length||S.bad)return S;
  let fl=ko?null:(p.m&&p.m.fl);
  if(ko===1){const kp=koPenOf(g,i);if(kp)fl={pid:kp.p.pid,side:kp.p.pt,k:'ret',spot:kp.p.kF,acc:kp.p.decl?0:1};}
  else if(!fl&&p.type==='punt'){const nx=g.plays[i+1];if(nx&&nx.type==='note'&&(nx.pen||nx.decl)&&(nx.retF||nx.kF!=null))fl={pid:nx.pid,side:nx.pt,k:'ret',spot:nx.kF,acc:nx.decl?0:1};}
  if(!fl)return S;
  const K=FV_RTK,rs=ms=>ms/K,B=S.ball||[],sn=B.find(b=>b.sp==='snap'),thr=B.find(b=>b.sp==='thr'),tS=sn?sn.t1:0,R=seeded(g.id*7919+i*31+(ko?13:0));
  if(fl.k==='ret'){
    const retSeg=B.find(b=>b.k==='h'&&b.gold&&b.a&&!b.down);
    if(!retSeg)return S;
    const car=retSeg.a,t0=retSeg.t0,t1=retSeg.t1,span=Math.max(1,t1-t0);
    const startX=fvAt(car.k,t0)[0],endX=fvAt(car.k,t1)[0],dirR=Math.sign(endX-startX)||-S.dir;
    let t=t0+span*(.35+.35*R());
    if(fl.spot!=null){
      const spX=physAbs(car.tm,fl.spot),lo=Math.min(startX,endX),hi=Math.max(startX,endX);
      if(spX>lo+1&&spX<hi-1){
        let bestD=1e9,bestT=t;
        for(let u=t0;u<=t1;u+=Math.max(12,span/28)){const x=fvAt(car.k,u)[0],d=Math.abs(x-spX);if(d<bestD){bestD=d;bestT=u;}}
        t=bestT;
      }
    }
    const maxT=Math.max(t0+rs(120),Math.min(t1-rs(140),S.dur-rs(450)));
    t=clamp(t,t0+rs(120),Math.max(t0+rs(120),maxT));
    let a=fl.pid!=null?S.act.find(x=>{const q=fvActPl(S,x);return q&&q.id===fl.pid&&x!==car;}):null;
    if(!a){
      const pool=S.act.filter(x=>x.tm===fl.side&&x!==car),cp=fvAt(car.k,t);
      const near=pool.map(x=>{const qp=fvAt(x.k,t);return {x,d:Math.hypot(qp[0]-cp[0],qp[1]-cp[1])};}).sort((u,v)=>u.d-v.d)[0];
      a=near&&near.x;
    }
    const q=a?fvAt(a.k,t):fvAt(car.k,t),sideY=q[1]<FV_FW/2?1:-1;
    const from=[clamp(q[0]+dirR*(4+R()*3),0,100),clamp(q[1]+sideY*(5+R()*4),1,FV_FW-1)];
    const land=[clamp(q[0]+(R()-.5)*.9,0,100),clamp(q[1]+(R()-.5)*.9,.4,FV_FW-.4)];
    S.flag={t,dur:rs(560),x0:from[0],y0:from[1],x:land[0],y:land[1],rot:R()*6.283,ak:a?a.key:null};
    return S;
  }
  let a=S.act.find(x=>{const q=fvActPl(S,x);return q&&q.id===fl.pid;});
  /* the man the game names isn't in this look (a fifth defensive back, a linebacker off the field): the flag goes to the man
     doing what was called, the defender on the ball for interference, the one on a receiver for holding */
  if(!a){const fo=fl.side===S.ot,pool=S.act.filter(x=>(x.tm===S.ot)===fo),t0=thr?thr.t1:tS+rs(900),near=(L,P)=>L.map(x=>({x,d:Math.hypot(fvAt(x.k,t0)[0]-P[0],fvAt(x.k,t0)[1]-P[1])})).sort((u,v)=>u.d-v.d)[0];
    if(fl.k==='dpi'&&thr){const E=thr.B||(thr.to?fvAt(thr.to.k,thr.t1):null);if(E){const n=near(pool,E);a=n&&n.x;}}
    else if(fl.k==='dhold'){const rc=S.act.filter(x=>x.tm===S.ot&&/^.o(W\d|TE)$/.test(x.key));let best=null;for(const w of rc){const n=near(pool,fvAt(w.k,t0));if(n&&(!best||n.d<best.d))best=n;}a=best&&best.x;}
    else if(fl.k==='rk'){const pn=S.act.find(x=>/pK$/.test(x.key));if(pn){const n=near(pool,fvAt(pn.k,t0));a=n&&n.x;}}
    else{const b0=fvBall(S,tS+rs(800));if(b0){const n=near(pool.filter(x=>/^.(oL|dL)/.test(x.key)),[b0.x,b0.y]);a=n&&n.x;}}}
  let t=fl.k==='hold'?tS+rs(700+R()*550):fl.k==='dhold'?tS+rs(550+R()*450):fl.k==='dpi'?(thr?Math.max(tS+rs(500),thr.t1-rs(110)):tS+rs(1600)):fl.k==='rk'?((B.find(b=>b.sp==='boot')?.t0||tS+rs(650))+rs(160))
    :(()=>{const hs=(S.fx||[]).filter(f=>f.a===a);return hs.length?hs[hs.length-1].t+rs(220):S.dur-rs(600);})();
  t=clamp(t,tS+rs(250),Math.max(tS+rs(250),S.dur-rs(450)));
  const q=a?fvAt(a.k,t):(()=>{const b=fvBall(S,t);return b?[b.x,b.y]:[S.P0,S.by||26.67];})();
  /* the official is a few yards off: the umpire behind the defensive line, a deep official on a pass down the field */
  const off=fl.k==='dpi'?9:fl.k==='dhold'?7:5.5,side=R()<.5?-1:1,from=[q[0]+S.dir*off*(R()<.75?1:-1),clamp(q[1]+side*(3+R()*4),1,FV_FW-1)];
  const land=[q[0]+(R()-.5)*.9,clamp(q[1]+(R()-.5)*.9,.4,FV_FW-.4)];
  S.flag={t,dur:rs(560),x0:from[0],y0:from[1],x:land[0],y:land[1],rot:R()*6.283,ak:a?a.key:null};
  return S;}
/* a yellow cloth with its weighted knot; in the air it tumbles and casts a shadow on the turf */
function fvFlagDraw(ctx,x,y,r,rot,landed,h){ctx.save();
  if(!landed){ctx.globalAlpha=.22;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(x,y+1,r*.85,r*.38,0,0,6.283);ctx.fill();ctx.globalAlpha=1;}
  ctx.translate(x,y-(landed?0:h));ctx.rotate(rot);const w=r*2.2,hh=r*1.35;
  if(landed){ctx.globalAlpha=.3;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(.6,1.4,w*.52,hh*.5,0,0,6.283);ctx.fill();ctx.globalAlpha=1;}
  ctx.fillStyle='#FFD21A';ctx.strokeStyle='#7A5C00';ctx.lineWidth=1.1;ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(-w/2,-hh/2);ctx.quadraticCurveTo(0,-hh/2-r*.28,w/2,-hh/2);ctx.lineTo(w/2,hh/2);ctx.quadraticCurveTo(0,hh/2+r*.28,-w/2,hh/2);ctx.closePath();ctx.fill();ctx.stroke();
  ctx.fillStyle='#2E2300';ctx.beginPath();ctx.arc(-w/2+r*.12,0,r*.36,0,6.283);ctx.fill();
  ctx.restore();}

/* two tacklers on one runner never stand inside each other: when two men of the same team make their hits on the same man and come
   closer than a body's width, the later one (the one the game doesn't credit, on a tie) swings around the runner to the side he was
   already leaning to, keeping his distance from him, so the two arrive side by side, or one high and one from the side. The swing
   eases in over the last stride before they would meet and stays with him (on the ground too) */
function fvGangSpace(S){
  if(!S||!S.act||!S.ball||!S.fx||S.bad)return S;const hold=S.ball.filter(b=>b.k==='h'&&b.a),MIN=.85;
  const carAt=t=>{const h=hold.find(b=>t>=b.t0-1&&t<=b.t1+1);return h?h.a:null;};
  const hits=S.fx.filter(f=>f.a).map(f=>({a:f.a,t:f.t,c:carAt(f.t)})).filter(h=>h.c&&h.c.tm!==h.a.tm);
  const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),done=new Set();
  for(let x=0;x<hits.length;x++)for(let y=0;y<hits.length;y++){const A=hits[x],B=hits[y];
    if(A===B||A.a===B.a||A.a.tm!==B.a.tm||A.c!==B.c||B.t<A.t||(B.t===A.t&&y<x)||Math.abs(B.t-A.t)>700||done.has(B.a))continue;
    const c=B.c,lo=Math.min(A.t,B.t)-500,hi=Math.max(A.t,B.t)+700;let tC=null,dMin=9;
    for(let t=lo;t<=hi;t+=20){const d=dist(fvAt(A.a.k,t),fvAt(B.a.k,t));if(d<dMin)dMin=d;if(d<MIN&&tC==null)tC=t;}
    if(tC==null)continue;
    const off=(a,t)=>{const p=fvAt(a.k,t),q=fvAt(c.k,t);return [p[0]-q[0],p[1]-q[1]];};
    const o0=off(B.a,tC),oA=off(A.a,tC);if(Math.hypot(...o0)<.3)continue;
    const sgn=(oA[0]*o0[1]-oA[1]*o0[0])>=0?1:-1,t0=tC-400,old=B.a.k.slice(),oldAt=t=>fvAt(old,t);
    const rot=(t,th)=>{const p=oldAt(t),q=fvAt(c.k,t),u=t<=t0?0:t>=tC?1:(t-t0)/(tC-t0),e=u*u*(3-2*u)*th,cs=Math.cos(e),sn=Math.sin(e),dx=p[0]-q[0],dy=p[1]-q[1];return [q[0]+dx*cs-dy*sn,q[1]+dx*sn+dy*cs];};
    const mind=tt=>{let m=9;for(let t=tC-100;t<=hi;t+=20){const d=dist(rot(t,tt),fvAt(A.a.k,t));if(d<m)m=d;}return m;};
    let th=0,best=dMin;for(let deg=15;deg<=105;deg+=15){const tt=sgn*deg*Math.PI/180,m=mind(tt);if(m>=MIN){th=tt;break;}if(m>best+.05){best=m;th=tt;}}
    if(!th)continue;
    const last=old[old.length-1].t,out=old.filter(k=>k.t<t0-1);for(let t=t0;t<=last;t+=20){const q=rot(t,th);out.push({t,x:q[0],y:q[1],s:0});}
    out[out.length-1].s=1;B.a.k=out;done.add(B.a);S.gang=(S.gang||0)+1;}
  return S;}
/* a hit is made from touching distance: where the spacing above eased a tackler who hits alongside a teammate a little off his runner,
   he leans back in for the hit itself (a short, smooth lean over the half second around it) */
function fvHitKeep(S){if(!S||!S.act||!S.ball||!S.fx||S.bad)return;const hold=S.ball.filter(b=>b.k==='h'&&b.a);
  for(const f of S.fx){if(!f.a)continue;const h=hold.find(b=>f.t>=b.t0-1&&f.t<=b.t1+1&&b.a.tm!==f.a.tm);if(!h)continue;const c=h.a,p=fvAt(f.a.k,f.t),q=fvAt(c.k,f.t),d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<=1.35)continue;
    const ex=(p[0]-q[0])/d*(1.25-d),ey=(p[1]-q[1])/d*(1.25-d),R=250,old=f.a.k.slice(),out=old.filter(k=>k.t<f.t-R-1||k.t>f.t+R+1);
    for(let t=f.t-R;t<=f.t+R;t+=20){const o=fvAt(old,t),u=1-Math.abs(t-f.t)/R,w=u*u*(3-2*u);out.push({t,x:o[0]+ex*w,y:o[1]+ey*w,s:0});}
    out.sort((a,b)=>a.t-b.t);f.a.k=out.filter((k,j,A)=>!j||k.t>A[j-1].t+.5);S.hitKeep=(S.hitKeep||0)+1;}}
/* after a touchdown nobody stops dead: from the moment the man with the ball crosses the goal line, each defender who is on his feet
   brakes the way a body does (a few yards a second, every second) and then jogs or walks in toward the end zone, slowing to a walk as
   he gets close, then drifting off toward the sideline instead of standing like a statue. Men who make a hit or have a fixed moment
   after the score, and men on the ground, are left as they are */
function fvAfterScore(S,g,i,ko){
  if(!S||!S.act||!S.ball||S.bad)return S;const K=FV_RTK,st=20,dt=st*K/1000,end=Math.max(S.dur,...S.act.map(a=>a.k.length?a.k[a.k.length-1].t:0));
  let tS=null,car=null;
  for(const h of S.ball){if(h.k!=='h'||!h.a||h.down)continue;const dC=h.a.tm===S.ot?S.dir:-S.dir,gx=dC>0?100:0;if(dC*(fvAt(h.a.k,h.t0)[0]-gx)>=0)continue;   /* (the goal line he is going for, crossed from the field) */
    for(let t=h.t0;t<=h.t1;t+=10){if(dC*(fvAt(h.a.k,t)[0]-gx)>=0){tS=t;car=h.a;break;}}if(tS!=null)break;}
  if(tS==null||end-tS<200)return S;
  const cEnd=fvAt(car.k,end),RR=seeded((g&&g.id||1)*977+i*31+(ko||0)*7+5);
  const fixed=a=>(S.fx||[]).some(f=>f.a===a&&f.t>=tS-200)||(S.ball||[]).some(b=>(b.a===a||b.from===a||b.to===a)&&b.t1>=tS-50)||(S.anch||[]).some(([x,t])=>x===a&&t>=tS-200)||(S.mv||[]).some(m=>m.kind==='down'&&m.a===a&&m.t1>=end-250);
  const upAt=a=>{let u=-1e9;for(const m of S.mv||[])if(m.kind==='down'&&m.a===a&&m.t0<end)u=Math.max(u,m.t1+150);return u;};   /* (a man knocked down gets up first) */
  for(const a of S.act){if(a.tm===car.tm||!a.k||a.k.length<2||fixed(a))continue;
    const top=fvTop(fvActPl(S,a)),t0=Math.max(tS,upAt(a));if(end-t0<200)continue;const p0=fvAt(a.k,t0),pm=fvAt(a.k,t0-st);let x=p0[0],y=p0[1],vx=(p0[0]-pm[0])/dt,vy=(p0[1]-pm[1])/dt;
    const jog=1.4+RR()*1.4,walk=.7+RR()*.5,rIn=2.5+RR()*3,aim=[cEnd[0]+(RR()-.5)*4,cEnd[1]+(RR()-.5)*6],side=y<FV_FW/2?-1:1,brake=4.5+RR()*1.5,out=[];
    let near=false;
    for(let t=t0;t<=end+.1;t+=st){out.push({t,x,y,s:0});
      const dx=aim[0]-x,dy=aim[1]-y,d=Math.hypot(dx,dy);if(d<rIn)near=true;
      let tx,ty,want;if(!near){tx=dx/(d||1);ty=dy/(d||1);want=Math.min(jog,Math.max(walk,(d-rIn)*.6+walk));}
      else{tx=0;ty=side;want=walk;}   /* close enough: he turns and walks off toward his sideline */
      const dvx=tx*want-vx,dvy=ty*want-vy,dn=Math.hypot(dvx,dvy),lim=brake*dt;
      if(dn>lim){vx+=dvx/dn*lim;vy+=dvy/dn*lim;}else{vx+=dvx;vy+=dvy;}
      const sp=Math.hypot(vx,vy);if(sp>top){vx*=top/sp;vy*=top/sp;}
      x+=vx*dt;y=clamp(y+vy*dt,-1,FV_FW+1);x=clamp(x,-9.3,109.3);}
    out[out.length-1].s=1;a.k=[...a.k.filter(k=>k.t<t0),...out];}
  return S;}
/* NOBODY RUNS AWAY FROM THE BALL. A last look at every play: while a man has the ball and is running with it (a runner, a
   receiver after the catch, an interception or fumble return), every opponent who is not locked up with a blocker either
   closes on him or holds his ground in front of him. A man who starts moving away from the ball (backward, or running
   downfield ahead of the runner without coming up) is taken over from a moment before it begins and run as a pursuer:
   his own top speed and a human acceleration, steering at where the runner is going, easing up a yard short of him so
   he joins the play instead of landing on it. Men who make a hit, touch the ball or are tied to a fixed moment are left
   as they are: the result never changes. */
function fvNoFlee(S){
  if(!S||!S.act||!S.ball||S.bad)return S;
  const K=FV_RTK,st=20,dt=st*K/1000,rs=ms=>ms/K,dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
  /* only a man who is running with it: not a quarterback who will still throw it or hand it off, not a run that ends in a fumble */
  const segs=S.ball.filter((b,j)=>{if(b.k!=='h'||!b.a||b.down||b.t1-b.t0<=rs(500))return false;const nx=S.ball[j+1];if(nx&&!(nx.k==='h'&&nx.a===b.a))return false;return !(S.fumT!=null&&b.t1>=S.fumT-rs(60));});
  for(const sg of segs){const car=sg.a,ctop=fvTop(fvActPl(S,car));
    /* the stretch in which he is running with it (up to the goal line on a touchdown, after which nobody is chasing) */
    let tA=null,tB=null;for(let t=sg.t0;t<sg.t1;t+=rs(60)){const q=fvAt(car.k,t),q2=fvAt(car.k,t+rs(60));if(dist(q,q2)/(rs(60)*K/1000)>ctop*.35){if(tA==null)tA=t;tB=t+rs(60);}}
    const isQB=/oQB$/.test(car.key);
    if(tA==null||tB-tA<rs(400))continue;
    {const dC=car.tm===S.ot?S.dir:-S.dir,gx=dC>0?100:0;for(let t=tA;t<tB;t+=st){if(dC*(fvAt(car.k,t)[0]-gx)>=0){tB=t;break;}}}
    const lateFixed=a=>(S.fx||[]).some(f=>f.a===a&&f.t>=sg.t0-rs(80))||(S.ball||[]).some(b=>(b.a===a&&b.t1>=sg.t0-rs(80))||(b.from===a&&b.t0>=sg.t0-rs(80))||(b.to===a&&b.t1>=sg.t0-rs(80)))||(S.anch||[]).some(([x,t])=>x===a&&t>=sg.t0-rs(80));
    const opp=S.act.filter(a=>a.tm!==car.tm&&!lateFixed(a)),mates=S.act.filter(a=>a.tm===car.tm&&a!==car);
    for(const a of opp){const top=fvTop(fvActPl(S,a));let run=0,ts=null,found=null;
      for(let t=tA+rs(200);t<tB;t+=st){const c=fvAt(car.k,t),c2=fvAt(car.k,t+st),d=fvAt(a.k,t),d2=fvAt(a.k,t+st),v=[(d2[0]-d[0])/dt,(d2[1]-d[1])/dt],sp=Math.hypot(...v);
        const r=[c[0]-d[0],c[1]-d[1]],rn=Math.hypot(...r),cu=[c2[0]-c[0],c2[1]-c[1]],cn=Math.hypot(...cu)||1;
        const engaged=mates.some(m=>dist(fvAt(m.k,t),d)<1.3);
        const away=sp>1.8&&rn>1.8&&(v[0]*r[0]+v[1]*r[1])/(sp*rn)<-.1;   /* moving away from him */
        const ahead=(-r[0]*cu[0]-r[1]*cu[1])/cn,along=sp>0?(v[0]*cu[0]+v[1]*cu[1])/(sp*cn):0,closing=(rn-dist(d2,c2))/dt;
        const drift=ahead>1.5&&rn<16&&sp>top*.4&&along>.35&&closing<1.2;   /* in front of him, running downfield with him */
        const pocket=isQB&&(c[0]-S.P0)*S.dir<.3;   /* (a quarterback still behind the line is a pass play: the coverage is meant to be dropping) */
        if((away||drift)&&!engaged&&!pocket){if(!run)ts=t;run+=st;if(run>=rs(240)){found=ts;break;}}else run=0;}
      if(found==null)continue;ts=found;
      /* take him over from a beat before it began, carrying the speed he had then */
      const t0=Math.max(tA,ts-rs(300)),p0=fvAt(a.k,t0),p1=fvAt(a.k,t0+st);let x=p0[0],y=p0[1],vx=(p1[0]-p0[0])/dt,vy=(p1[1]-p0[1])/dt;
      const acc=7.5,vmax=top*.95,out=[];
      for(let t=t0;t<=S.dur+.1;t+=st){out.push({t,x,y,s:0});
        const live=t<tB,c=fvAt(car.k,Math.min(t,S.dur)),cl=fvAt(car.k,Math.min(t+rs(400),S.dur));let tx,ty,want;
        if(live){const dd=dist([x,y],c),lead=Math.min(.8,dd/Math.max(vmax,1));const pr=[c[0]+(cl[0]-c[0])*lead/.4,c[1]+(cl[1]-c[1])*lead/.4];   /* where he will be: 0.4 s of his path ahead, scaled by the time to get there */
          const gap=dist([x,y],pr);tx=pr[0];ty=pr[1];want=gap<.65?Math.min(vmax,Math.hypot(cl[0]-c[0],cl[1]-c[1])/.4):Math.min(vmax,(gap-.65)*3.4+2.2);}
        else{const gp=dist([x,y],c);tx=c[0];ty=c[1];want=gp>3?Math.min(2.6,(gp-3)*1.2+.6):0;}   /* after the whistle: jog in toward the pile, then stand */
        const gx=tx-x,gy=ty-y,gn=Math.hypot(gx,gy)||1,dvx=gx/gn*want-vx,dvy=gy/gn*want-vy,dn=Math.hypot(dvx,dvy),lim=acc*dt;
        if(dn>lim){vx+=dvx/dn*lim;vy+=dvy/dn*lim;}else{vx+=dvx;vy+=dvy;}
        x+=vx*dt;y+=vy*dt;y=clamp(y,-1,FV_FW+1);}
      out[out.length-1].s=1;a.k=[...a.k.filter(k=>k.t<t0),...out];}
  }
  /* and nobody runs off the back of an end zone: a path that would carry a man past an end line eases to a stop just inside it */
  const lo=-9.3,hi=109.3,soft=v=>v>hi?hi+.55*(1-Math.exp(-(v-hi)/.55)):v<lo?lo-.55*(1-Math.exp(-(lo-v)/.55)):v;
  for(const a of S.act)for(const k of a.k){if(k.x>hi||k.x<lo)k.x=soft(k.x);}
  return S;}

