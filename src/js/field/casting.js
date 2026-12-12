/* ---- who is on the field: one real player per body, decided before any movement is written ----
   The first run of a play (no cast) is the depth chart's eleven a side plus the play's own principals, with the rules below
   (fvKickFoulPose, fvCvIdentity, fvTkIdentity, fvDedupe, fvCastFill) settling who stands where. That run is only used to cast
   the play: its result is the table body -> player. The play is then built again with every body already that player, so every
   rating that shapes a path (top speed, burst, reaction, arm) is the rating of the man whose name is on the body, and no name
   changes after movement exists. Passes that would trade two names after the fact (the stop going to the man in position, the
   breakup going to the man who can reach) cannot rename a body in a cast run: they note the trade in S.cn and the play is built
   once more with it, up to FV_CASTN times; a trade still wanted after that is left undone and counted (S.castOpen). */
const FV_CASTN=3;
function fvRename(S,a,pl){if(S.cast){(S.cn=S.cn||Object.assign({},S.cast))[a.key]=pl;return false;}a.pl=pl;delete a.plId;return true;}
/* the body that holds this player in the cast (null if nobody does) */
function fvCastBody(S,id){if(!S.cast||id==null)return null;return S.act.find(a=>a.pl&&a.pl.id===id)||null;}
/* A name trade (the stop to the man in position, the breakup to the man who can reach) is only asked for in a cast run when the body that
   holds the credited man is the one giving the name up, and never for a man whose name already moved in an earlier build of this
   play: asked again, the stop is only passed from man to man without settling (each new holder is built as the tackler and is found
   out of position in turn), so it stays where the first trade put it. */
function fvTradeOK(S,g,i,T,a,cvOnly){if(!S.cast)return true;if(T===a)return true;
  const p=g.plays[i]||{},ids=cvOnly?[(p.m||{}).cv]:(p.d||[]).filter(e=>e[1]==='tk'||e[1]==='tfl'||e[1]==='sk').map(e=>e[0]),q=fvActPl(S,T);return !!q&&ids.includes(q.id)&&!(FV.swapSeen&&FV.swapSeen.has(q.id));}
function fvTraded(S,A,B){if(!S.cast)return;const s=FV.swapSeen=FV.swapSeen||new Set();[A,B].forEach(x=>{const q=fvActPl(S,x);if(q)s.add(q.id);});}
function fvCastMap(S){const c={};S.act.forEach(a=>{c[a.key]=fvActPl(S,a)||null;});return c;}
function fvCast(g,i,ko,rt){const lc0=FV.lc;FV.lc={g,i};try{return fvCast0(g,i,ko,rt);}finally{FV.lc=lc0;}}
function fvCast0(g,i,ko,rt){
  FV.swapSeen=new Set();
  const S0=fvRunOne(g,i,ko,rt,null,false),done=S=>(S&&S.tl&&fvTail(S,g,i,ko),S);if(!S0||S0.bad||!S0.act||!S0.act.length)return done(S0);
  try{fvCastFill(S0,g,i);}catch(e){console.warn(e);}
  let cast=fvCastMap(S0),last=null;
  for(let n=1;n<=FV_CASTN;n++){
    const S1=fvRunOne(g,i,ko,rt,cast,false);if(!S1||S1.bad||!S1.act||S1.act.length!==S0.act.length||S1.act.some(a=>!(a.key in cast))){S0.castFail=1;return done(S0);}
    last=S1;const nx=last.cn;
    if(!nx||S1.act.every(a=>(nx[a.key]||null)===(cast[a.key]||null))){last.castOpen=0;return done(last);}
    last.castOpen=S1.act.filter(a=>(nx[a.key]||null)!==(cast[a.key]||null)).length;cast=nx;}
  return done(last);}
/* a body with nobody on it after the rules above (the lineup is today's: a quarterback, back or end hurt after the game leaves his slot
   empty): the game's own man of that position on that team (the passer for the quarterback body) if he is not on the field already,
   otherwise the best man of the position on the roster who is not on the field, hurt or not (S.fillHurt counts it) */
const FV_FILLPOS={oQB:'QB',oRB:'RB',oTE:'TE',oW:'WR',oL:'OL'};
function fvCastFill(S,g,i){const p=g.plays[i]||{};const used=new Set(S.act.map(b=>(fvActPl(S,b)||{}).id));
  S.act.forEach(a=>{if(fvActPl(S,a))return;const f=fvFam(a),pos=FV_FILLPOS[f];if(!pos)return;const tid=+a.tm===0?S.g.a:S.g.h;
    const named=(p.d||[]).filter(e=>typeof e[0]==='number').map(e=>fvPl(e[0])).find(q=>q&&q.tid===tid&&q.pos===pos&&!used.has(q.id));
    let pl=named||null,how=named?'game':'best';
    if(!pl){const r=(FV.lc&&FV.lc.g&&FV.lc.g.dc&&FV.lc.g.dc[tid]?fvRos(tid):roster(tid)).filter(x=>x.pos===pos&&!used.has(x.id)).sort((x,y)=>((out(x)?1:0)-(out(y)?1:0))||(y.ovr-x.ovr));pl=r[0]||null;if(pl&&out(pl))S.fillHurt=(S.fillHurt||0)+1;}
    if(pl){a.pl=pl;delete a.plId;used.add(pl.id);S.qbFill=how;}});}
const FV_SLOTPOS={dL:['DL'],dB:['LB','S'],dN:['LB','CB','S'],dC:['CB','S'],dS:['S','CB'],oW:['WR','TE','RB'],oRB:['RB','WR'],oTE:['TE','WR'],oL:['OL','TE'],oQB:['QB']};
/* one real man, one body: the play's principals (target, tackler, carrier, interceptor, recoverer) are put on whichever body is
   at the spot, but the body the depth chart had given him is still on the field, so he showed up twice. And a few slots resolve
   to the same bench man (the kicking units, the extra linemen). A casting rule (casting run only): a man standing on two bodies stays on
   the one that was named for him (or whose slot is his own position) and the other body gets the next man up at that spot:
   the best healthy player on the roster who is not on the field and not named in the play, the slot's own positions preferred (a man
   from further down FV_SLOTPOS's list only when the roster has no better one left). */
function fvDedupe(S,g,i,ko){try{if(!S||!S.act||!S.act.length||!g||!g.plays)return S;const p=ko?{}:g.plays[i]||{},named=new Set();
  Object.values(p.m||{}).forEach(v=>{if(typeof v==='number'&&v>0)named.add(v);});(p.d||[]).forEach(e=>{if(e&&typeof e[0]==='number'&&e[0]>0)named.add(e[0]);});
  [0,1].forEach(tm=>{const acts=S.act.filter(a=>+a.tm===tm);if(!acts.length)return;
    const id=a=>{const q=fvActPl(S,a);return q?q.id:null;},by=new Map();
    acts.forEach(a=>{const k=id(a);if(k!=null&&k>=0){(by.get(k)||by.set(k,[]).get(k)).push(a);}});
    if(![...by.values()].some(l=>l.length>1))return;
    const tid=tm===0?S.g.a:S.g.h,used=new Set(by.keys()),fam=a=>a.key.slice(1).replace(/\d+$/,'');
    const ros=fvRos(tid).filter(q=>!used.has(q.id)&&!named.has(q.id));
    const take=a=>{const f=fam(a),uk=a.key.slice(1),ud=FV_UNIT[FV_UNITOF[uk]],pref=(ud&&ud.pref[ud.end&&ud.end.includes(uk)?'fE':f])||FV_SLOTPOS[f]||['LB','S','CB','TE','RB','WR','DL','OL'];   /* (a kicking-unit body takes its unit's kind of man) */let best=null,bs=-1e9;
      ros.forEach(q=>{if(used.has(q.id))return;const r=pref.indexOf(q.pos),sc=(r<0?-60:-r*12)+q.ovr;if(sc>bs){bs=sc;best=q;}});
      if(best){used.add(best.id);a.pl=best;delete a.plId;}return best;};
    by.forEach((l,k)=>{if(l.length<2)return;
      const nat=a=>{const q=fvPl(k),f=fam(a);return q&&(FV_SLOTPOS[f]||[]).indexOf(q.pos)===0?2:q&&(FV_SLOTPOS[f]||[]).includes(q.pos)?1:0;};
      const hold=new Set((S.ball||[]).filter(b=>b.k==='h'&&b.a).map(b=>b.a)),fxA=new Set((S.fx||[]).filter(f=>f.a).map(f=>f.a)),w=a=>(hold.has(a)?8:0)+(fxA.has(a)?4:0)+(a.plId!=null?2:0)+(nat(a)?1:0);
      const keep=l.slice().sort((x,y)=>(w(y)-w(x))||(nat(y)-nat(x))||(S.act.indexOf(x)-S.act.indexOf(y)))[0];   /* (the body that has the ball, makes the hit or was named for him keeps him) */
      l.forEach(a=>{if(a!==keep)take(a);});});});
  }catch(e){console.warn(e);}return S;}
function fvBuild(g,i,ko,pp){
  const RT=!!FV.rtB;   /* real-time refinements (every live speed); the plain build is only used outside the live view */
  const P=g.plays,p=pp||P[i];if(!p)return null;
  if(ko===2&&!pp){
    /* the try is staged as a play of its own: a kick from the 15, or a snap from the 2 */
    const pa=patOf(g,i);if(!pa)return null;const two=pa.two,run=two&&seeded(g.id*17+i)()<.4,yl=two?98:85;
    const S2=fvBuild(g,i,0,{pos:pa.s,yl,down:1,togo:two?2:15,q:p.q,clk:p.clk,sc:p.sc,d:[],txt:'',post:[pa.s,yl,1,2],
      type:two?(pa.ok?'td':run?'run':'inc'):(pa.ok?'fg':'miss'),m:two&&!run?{dp:'s'}:{}});
    if(S2)S2.pat=1;return S2;
  }
  const R=seeded(g.id*131+i*29+(ko?977:3)+(pp?555:0)),rr=(a,b)=>a+R()*(b-a),sg=()=>R()<.5?-1:1;
  const os=onsideOf(p);
  if(p.type==='note'&&!os){
    /* a foul on the kicker (running into / roughing): the stoppage is staged in the kicking team's punt formation, the flag
       on the man who did it (see fvKickFoulPose); there is no kick to show, the kicking team keeps the ball */
    if(pp||!isKickFoul(p))return null;
    const pre=clamp(p.yl-(p.py||0),1,99),land=Math.min(99,pre+42);
    return fvBuild(g,i,0,{pos:p.pos,yl:pre,down:4,togo:10,q:p.q,clk:p.clk,sc:p.sc,d:[],txt:'',post:[1-p.pos,clamp(100-land,1,99),1,10],type:'punt',m:{}});}
  const mk=(P0,dir,by,ot)=>{
    const S={dur:0,act:[],ball:[],fx:[],P0,dir,by,ot,z0:FV_Z,lead:dir*5,zw:null,g,p,cast:FV.cast||null};
    S.X=u=>P0+dir*u;S.Y=v=>clamp(by+v,1.6,FV_FW-1.6);
    S.a=(tm,key,u,v)=>{const a={tm,key:tm+key,k:[{t:0,x:S.X(u),y:S.Y(v),s:1}],u,v};if(S.cast&&S.cast[a.key]!==undefined)a.pl=S.cast[a.key];S.act.push(a);return a;};
    return S;};
  const go=(S,a,t,u,v,stop)=>{const l=a.k[a.k.length-1];if(t<=l.t+8){if(Math.hypot(S.X(u)-l.x,S.Y(v)-l.y)>1.2)return a;t=l.t+8;}a.k.push({t,x:S.X(u),y:S.Y(v),s:stop?1:0});return a;};
  const rel=(S,a,t)=>{const q=fvAt(a.k,t);return [(q[0]-S.P0)*S.dir,q[1]-S.by];};

  /* move a part of the way from where he is toward a spot */
  /* (if he is still busy with something else when it is time to go, he breaks it off early) */
  const rally=(S,a,t0,t1,u,v,f,stop)=>{let tS=Math.max(20,Math.min(t0,t1-170)),q=rel(S,a,tS);
    if(f>=1&&RT){/* (real time) closing on a spot: he reads it, then goes at close to his top speed; he doesn't amble to it.
         The break comes when the time left is what he needs at that speed (or as early as it has to) */
      const d=Math.hypot(u-q[0],v-q[1]),vv=fvTop(fvActPl(S,a))*.94*FV_RTK,need=d/vv*1000+55;
      if(need<(t1-tS)*.78){/* plenty of time: he flows with the play, then accelerates cleanly into the hit */const tB=Math.max(tS+60,t1-need*.68),j=[q[0]+(u-q[0])*.42,q[1]+(v-q[1])*.42];a.k=a.k.filter((k,jj)=>!jj||k.t<tS-8);go(S,a,tS,q[0],q[1]);go(S,a,tB,j[0],j[1]);return go(S,a,Math.max(t1,tB+60),u,v,stop);}
      if(need>t1-tS){tS=Math.max(20,Math.min(t1-170,t1-need));q=rel(S,a,tS);}}
    else if(f>=1){const d=Math.hypot(u-q[0],(v-q[1])*.6);if(d*60>t1-tS){tS=Math.max(20,t1-d*60);q=rel(S,a,tS);}}
    a.k=a.k.filter((k,j)=>!j||k.t<tS-8);go(S,a,tS,q[0],q[1]);
    if(f<1){const d=Math.hypot(u-q[0],(v-q[1])*.6)*f,lim=(t1-tS)*.013;if(d>lim)f*=lim/d;}
    return go(S,a,Math.max(t1,tS+60),q[0]+(u-q[0])*f,q[1]+(v-q[1])*f,stop);};
  const held=(S,t0,t1,a,o)=>S.ball.push({k:'h',t0,t1,a,...(o||{})});
  const air=(S,t0,t1,A,B,h,sp,o)=>S.ball.push({k:'a',t0,t1,A,B,h,sp,...(o||{})});
  const hit=(S,t,a)=>S.fx.push({t,a});
  const nm=id=>{const q=fvPl(id);return q?q.l.toUpperCase().slice(0,13):'';};
  const dk=k=>{const e=(p.d||[]).find(x=>x[1]===k);return e?e[0]:null;};
  const near=(S,list,u,v,t)=>list.slice().sort((a,b)=>{const A=rel(S,a,t||0),B=rel(S,b,t||0);return Math.hypot(A[0]-u,(A[1]-v)*.6)-Math.hypot(B[0]-u,(B[1]-v)*.6);})[0];
  const grp=(D,id)=>{const q=fvPl(id),k=q?q.pos:'';return k==='DL'?D.DL:k==='LB'?D.LB:k==='CB'?[...D.CB,D.N]:k==='S'?D.S:[...D.LB,...D.S,D.N];};

  /* ---------- kickoffs and onside kicks ---------- */
  if(ko||os){
    const kt=os?os.kicker:1-p.pos,dir=kt===0?1:-1,S=mk(physAbs(kt,35),dir,26.67,kt),rt=1-kt;
    let ylE=p.yl;for(let k=i-1;k>=0&&P[k].type==='note';k--){if(P[k].kor&&P[k].pen&&!P[k].decl&&P[k].kF!=null){ylE=P[k].kF;break;}}
    const F=physAbs(p.pos,ylE),uF=(F-S.P0)*dir;
    S.lead=0;S.z0=FV_ZW;S.kick=1;
    const cov=[-23,-18,-13,-8,-3,3,8,13,18,23].map((v,j)=>S.a(kt,'k'+j,-1.2-(j%2)*.5,v)),K=S.a(kt,'kK',-7.5,-2);
    const tk=560,kP=fvActPl(S,K),kpw=kP?av(kP,'kpw'):75,kac=kP?av(kP,'kac'):75;
    /* the ball stands upright on a tee at the 35 until it is kicked; the tee stays where it was */
    S.tee=[S.X(0),S.Y(0)];
    go(S,K,tk,-.7,-.9);go(S,K,tk+500,6,0);if(RT)go(S,K,tk+2600,rr(18,26),rr(-5,5),1);else go(S,K,tk+520,6,0,1);   /* the kicker trails the coverage as the last man */
    if(os){
      const front=[-22,-15,-9,-3,3,9,15,22].map((v,j)=>S.a(rt,'r'+j,11+(j%2)*1.6,v)),back=[-12,0,12].map((v,j)=>S.a(rt,'rb'+j,27,v));
      const vF=sg()*rr(9,17),t1=tk+330,t2=t1+300,t3=t2+280,te=t3+260,b0=[S.X(0),S.Y(0)],b1=[S.X(uF*.42),S.Y(vF*.5)],b2=[S.X(uF*.78),S.Y(vF*.85)],b3=[S.X(uF),S.Y(vF)];
      air(S,0,tk,b0,b0,0,'g',{tee:1});air(S,tk,t1,b0,b1,7,'boot',{fromTee:1});air(S,t1,t2,b1,b2,9,'boot');air(S,t2,t3,b2,b3,5,'boot');
      cov.forEach((a,j)=>{go(S,a,tk-60,-1,a.v);go(S,a,te,uF-rr(.4,2.2)*(j%3?1:.3),vF+(a.v-vF)*rr(.08,.3),1);});
      front.forEach(a=>go(S,go(S,a,tk+120,a.u,a.v),te,uF+rr(.3,2),vF+(a.v-vF)*rr(.06,.28),1));
      back.forEach(a=>go(S,go(S,a,tk+200,a.u,a.v),te+200,uF+8,vF*.4+a.v*.3,1));
      const win=os.rec===kt?near(S,cov,uF,vF,te):near(S,front,uF,vF,te);
      go(S,win,te+10,uF,vF,1);
      air(S,t3,te,b3,b3,0,'g');held(S,te,te+500,win,{down:1});hit(S,te,win);
      S.dur=te+500;return S;
    }
    const front=[-18,-9,0,9,18].map((v,j)=>S.a(rt,'r'+j,13+(j%2)*1.5,v)),mid=[-12,0,12].map((v,j)=>S.a(rt,'rm'+j,29,v)),up=[-8,8].map((v,j)=>S.a(rt,'ru'+j,48,v)),Rt=S.a(rt,'rR',62.5,rr(-3,3));
    /* hang time and depth from the kicker's leg (about 4.0-4.4 s in the air at Speed 1 for a typical leg, longer and deeper for
       a big one); where it lands across the field from his accuracy */
    let krE=null;for(let j=i;j>=0&&!krE;j--){krE=((P[j]&&P[j].d)||[]).filter(x=>x[1]==='krY'&&(x[3]==null||x[3]===p.pos)).pop()||null;if(j<i&&P[j].type!=='note')break;}   /* (only this kickoff's own return: the scoring play before it, or the notes in between) */const krV=krE?krE[2]:null;   /* the return yards the engine credited (logged with the play before the snap) */
    const tb=p.yl===25&&!krE&&!koPenOf(g,i),legK=clamp((kpw-75)/20,-1,1),hang=RT?(tb?1880:1830)+legK*90+rr(-50,70):tb?1450:1650,tl=tk+hang;
    const uC=tb?65+clamp(rr(2.5,7)+legK*1.5,1.5,9.5):krV!=null&&uF+krV<=68.5&&krV>=0?uF+krV:Math.min(65-clamp(rr(0,5)-legK*1.5,-1.5,6),uF+rr(14,24)),vC=rr(-9,9)*clamp(1.15-(kac-70)/80,.55,1.35);
    air(S,0,tk,[S.X(0),S.Y(0)],[S.X(0),S.Y(0)],0,'g',{tee:1});air(S,tk,tl,[S.X(0),S.Y(0)],[S.X(uC),S.Y(vC)],36+legK*4,'boot',{fromTee:1});
    go(S,Rt,tk+250,62.5,Rt.v);go(S,Rt,tl-140,uC,vC,1);
    cov.forEach(a=>go(S,a,tk-40,-.6,a.v));
    if(tb){
      cov.forEach(a=>go(S,a,tl+250,rr(30,44),a.v*.8,1));
      front.forEach(a=>go(S,go(S,a,tk+200,a.u,a.v),tl+250,a.u+rr(12,18),a.v*.7,1));
      mid.forEach(a=>go(S,go(S,a,tk+300,a.u,a.v),tl+250,a.u+rr(8,13),a.v*.8,1));
      up.forEach(a=>go(S,go(S,a,tk+400,a.u,a.v),tl+250,a.u+rr(5,9),a.v,1));
      held(S,tl,tl+420,Rt,{down:1});S.dur=tl+420;return S;
    }
    const kBest=(krE&&fvPl(krE[0]))||fvBestRet(S,Rt.tm);if(kBest)Rt.plId=kBest.id;
    if(RT&&fvKoRet(S,{cov,K,front,mid,up,Rt,uC,vC,uF,tl,tk,R,rr,sg,go,held,hit,rp:kBest||fvPl(dk('krY')??dk('kr'))}))return S;
    const ret=uC-uF,vE=clamp(vC+sg()*rr(3,11),-21,21),krPl=fvPl(dk('krY')??dk('kr')),tr=RT?clamp(260+Math.hypot(ret,vE-vC)/(fvTop(krPl)*retMul(krPl)*FV_RTK*.88)*1000,500,2600):clamp(260+ret*82,500,2300),te=tl+tr;   /* (real time) at the returner's own speed */
    go(S,Rt,tl+tr*.5,uC-ret*.5,(vC+vE)/2+rr(-3.5,3.5));go(S,Rt,te,uF,vE,1);
    const tack=near(S,cov,-5,vE,0);
    cov.forEach(a=>{if(a===tack){go(S,a,tl,uF-rr(16,22),a.v*.7);go(S,a,te,uF-.7,vE+rr(-.5,.5),1);}
      else{go(S,a,tl,Math.min(rr(26,40),uF-rr(2,9)),a.v*.8);go(S,a,te,uF-rr(2,13),vE+(a.v-vE)*rr(.4,.8),1);}});
    front.forEach(a=>{go(S,a,tk+200,a.u,a.v);go(S,a,tl,a.u+rr(14,20),a.v*.75);go(S,a,te,Math.min(uF-rr(2,9),a.u+30),vE+(a.v-vE)*rr(.5,.9),1);});
    mid.forEach(a=>{go(S,a,tk+300,a.u,a.v);go(S,a,tl,a.u+rr(10,15),a.v*.7);go(S,a,te,uF-rr(1.5,7),vE+(a.v-vE)*rr(.45,.85)+rr(-2,2),1);});
    up.forEach(a=>{go(S,a,tk+400,a.u,a.v);go(S,a,tl,uC-rr(6,10),vC+a.v*.6);go(S,a,te,uF-rr(.8,4),vE+a.v*.6,1);});
    held(S,tl,te,Rt,{yd:[S.X(uC),-dir],gold:1});held(S,te,te+320,Rt,{down:1});hit(S,te,tack);
    S.dur=te+320;return S;
  }

  /* ---------- scrimmage plays ---------- */
  const o=p.pos,df=1-o,dir=o===0?1:-1,yl=p.yl,toGoal=100-yl,m=p.m||{};
  let d0=i;while(d0>0&&(P[d0-1].type!=='note'||P[d0-1].pen)&&P[d0-1].pos===p.pos)d0--;
  const S=mk(physAbs(o,yl),dir,26.67+[-4.5,0,4.5][Math.floor(seeded(g.id*7+d0)()*3)],o);
  S.cap=toGoal;const by=S.by,maxU=toGoal+7.5,minU=-(yl+7.5),cu=u=>clamp(u,minU,maxU);
  const post=p.post||[o,yl],Fabs=physAbs(post[0],post[1]);
  const hasD=k=>(p.d||[]).some(x=>x[1]===k);
  let kind=p.type;
  const scored=p.nsc?true:i?p.sc.some((v,j)=>v!==P[i-1].sc[j]):p.sc[0]+p.sc[1]>0;
  if(kind==='td'||kind==='safety')kind=hasD('sk')?'sack':hasD('c')||hasD('tgt')||m.dp?'pass':'run';
  if(kind==='fum'&&m.fc)kind='pass';else if(kind==='fum'&&m.sf)kind='sack';
  const isTD=p.type==='td',isSaf=p.type==='safety',oob=/out of bounds/.test(p.txt||'');
  const snapB=(t1,Q)=>air(S,0,t1,[S.X(-.4),S.Y(0)],null,t1>100?3:0,'snap',{to:Q});

  /* ----- field goals ----- */
  if(kind==='fg'||kind==='miss'){
    const line=[-4,-3,-2,-1,0,1,2,3,4].map((j,x)=>S.a(o,'f'+x,-.9-(Math.abs(j)===4?.7:0),j*FV_OL*.72)),H=S.a(o,'fH',cu(-7.4),.7),K=S.a(o,'fK',cu(-10),-2.4);
    const rush=[-4.6,-3.4,-2.2,-1.1,0,1.1,2.2,3.4,4.6].map((j,x)=>S.a(df,'g'+x,1.1,j*FV_OL*.72)),e1=S.a(df,'gE',1.3,-16),sf=S.a(df,'gS',Math.min(7,maxU-2),2);
    const kpF=(()=>{const kp=fvActPl(S,K);return kp?clamp(1-(av(kp,'kpw')-70)*.0022,.88,1.12):1;})(),kaF=kacF(fvActPl(S,K)),tk=560,dist=toGoal+17,tf=(980+dist*5)*kpF;
    snapB(190,H);held(S,190,tk,H,{quiet:1,hold:1,pl:170});
    go(S,K,tk,cu(-8.1),.25);go(S,K,tk+420,cu(-6),.9,1);
    if(RT){/* (real time) the kick is a fight too: the rush surges into the wall, the wall sinks and holds, the ends come
         off the edge; once it's gone everyone turns to watch it and the kicking unit jogs out after it */
      const T2=tk+Math.min(tf*.55,900),T3=tk+tf;
      line.forEach((a,x)=>{const sh=rr(.5,1.1);go(S,a,tk+200,a.u-sh,a.v*.96);go(S,a,T2,a.u-sh-rr(.4,.9),a.v*(Math.abs(x-4)===4?1.06:.97));go(S,a,T3,a.u-sh+rr(1.5,4.5),a.v*rr(.85,1.1),1);});
      rush.forEach((a,x)=>{const e=x===0||x===8,sh=rr(.6,1.0);go(S,a,tk+200,a.u-sh,a.v*(e?1.12:.93));go(S,a,T2,e?cu(-5.2):a.u-sh-rr(.3,.6),e?a.v*.55:a.v*.93);   /* in the blockers' faces, not through them */go(S,a,T3,e?cu(-6.5)+rr(0,2):a.u-sh+rr(.5,2.5),a.v*rr(.8,1.05),1);});
      go(S,H,tk+500,H.u+.4,H.v,0);go(S,H,T3,H.u+rr(1,3),H.v+rr(-1,1),1);go(S,K,T3,cu(-6)+rr(1,3),.9+rr(-1,1),1);}
    else{line.forEach(a=>go(S,a,tk+200,a.u-rr(.5,1.1),a.v*.96,1));
    rush.forEach(a=>go(S,a,tk+200,a.u-rr(1.2,2.2),a.v*.93,1));}
    go(S,e1,tk+60,cu(-5.6),-3,1);go(S,sf,tk+300,sf.u,0,1);if(RT)go(S,sf,tk+tf,sf.u-rr(1,3),rr(-3,3),1);
    /* the posts stand at the back of the end zone: the crossbar GP_U yards past the goal line, its ends GP_HW yards either
       side of centre (.fl-post). Behind them stands the goalpost-width catching net (GP_NET yards past the goal line):
       good kicks split the uprights and strike the net (rippling the mesh and dropping to its base), while wide misses sail
       clearly past the outside of the net and short misses bounce in the end zone before the crossbar */
    const mid=26.67-by,k0=[S.X(cu(-6.3)),S.Y(.7)],uC=toGoal+GP_U,uN=toGoal+GP_NET,uE=uC+6.5,tC=tk+tf*(uC+6.3)/(toGoal+16+6.3),tN=tC+Math.max(55,(tC-tk)*(GP_NET-GP_U)/(uC+6.3)),tE=tC+(tC-tk)*6.5/(uC+6.3);
    S.fgNet={dir,xBase:S.X(uN),hw:GP_NET_HW,h:GP_NET_H,tHit:null,yHit:26.67,upHit:.56};
    const arcH=clamp(30+dist*.24,34,44)/kpF;
    const thruGood=(off,h)=>{const C=[S.X(uC),S.Y(mid+off)],hC=4.5,upN=.56;
      const yN=clamp(S.Y(mid+off*1.08),26.67-GP_NET_HW+.38,26.67+GP_NET_HW-.38),N=[S.X(uN),yN];
      const tDrop=tN+360,tRest=tDrop+220;
      const yD1=clamp(yN+rr(-.2,.2),26.67-GP_NET_HW+.38,26.67+GP_NET_HW-.38),D1=[S.X(uN-.35),yD1];
      const yD2=clamp(yD1+rr(-.16,.16),26.67-GP_NET_HW+.38,26.67+GP_NET_HW-.38),D2=[S.X(uN-.65),yD2];
      air(S,tk,tC,k0,C,h,'boot',{h0:0,h1:hC,up:[0,0,.62],upD:dir});
      air(S,tC,tN,C,N,0,'boot',{h0:hC,h1:1,up:[0,.62,upN],upD:dir});
      air(S,tN,tDrop,N,D1,0,'net',{h0:1,h1:0,up:[upN*.25,upN,.02],upD:dir});
      air(S,tDrop,tRest,D1,D2,1.6,'g',{up:[0,.02,0],upD:dir});
      S.fgNet.tHit=tN;S.fgNet.yHit=yN;S.fgNet.upHit=upN;
      S.dur=Math.max(S.dur||0,tRest);};
    const thruWide=(off,h)=>{const C=[S.X(uC),S.Y(mid+off)],hC=5.2;
      air(S,tk,tC,k0,C,h,'boot',{h0:0,h1:hC,up:[0,0,.62],upD:dir});
      air(S,tC,tE,C,[S.X(uE),S.Y(mid+off*1.32)],0,'boot',{h0:hC,h1:0,up:[0,.62,.15],upD:dir,fade:.25});
      S.dur=Math.max(S.dur||0,tE);};
    if(kind==='fg')thruGood(rr(-1,1)*GP_HW*Math.min(.5,.56*kaF),arcH);
    else if(dist>=47&&R()<.5){const uS=toGoal+rr(1,GP_U-3.6),vS=mid+rr(-4,4);
      air(S,tk,tk+tf*.9,k0,[S.X(uS),S.Y(vS)],36,'boot');air(S,tk+tf*.9,tk+tf+260,[S.X(uS),S.Y(vS)],[S.X(uS+rr(.8,1.6)),S.Y(vS+rr(-1,1))],6,'boot');S.dur=tk+tf+260;}
    else thruWide(sg()*rr(GP_HW+1.8,GP_HW+4.4),arcH);
    S.fx.push({t:tk,x:k0[0],y:k0[1]});
    S.dur=S.dur||tk+tf;S.zw=[tk+80,S.dur];S.lead=dir*6;return S;
  }
  /* ----- punts ----- */
  if(kind==='punt'){
    const line=[-2,-1,0,1,2].map((j,x)=>S.a(o,'p'+x,-.9,j*FV_OL)),w1=S.a(o,'pW0',-1.8,-2.75*FV_OL),w2=S.a(o,'pW1',-1.8,2.75*FV_OL),pp=S.a(o,'pP',cu(-6.5),1.6),Pn=S.a(o,'pK',cu(-14.5),0);
    const g1=S.a(o,'pG0',-.9,5.5-by),g2=S.a(o,'pG1',-.9,47.8-by);
    const rush=[-2.4,-1.45,-.5,.5,1.45,2.4].map((j,x)=>S.a(df,'q'+x,1.1,j*FV_OL)),j1=S.a(df,'qJ0',1.6,5.5-by),j2=S.a(df,'qJ1',1.6,47.8-by),md=[-8,8].map((v,x)=>S.a(df,'qM'+x,7,v));
    const tb=/touchback/.test(p.txt||''),downed=/downed/.test(p.txt||''),shank=/shank/.test(p.txt||'');
    const nxR=P[i+1],rTD=!tb&&!downed&&!shank&&!m.muff&&!!(nxR&&nxR.type==='note'&&nxR.ret&&/returns the punt/.test(nxR.txt||'')),uE0=(Fabs-S.P0)*dir,uE=rTD?-yl-4:uE0,pr=rTD?Math.max(1,uE0-uE):m.pr||0,uL=tb?toGoal+rr(3,7):uE+pr,vL=shank?sg()*rr(15,21):rr(-10,10)*kacF(fvActPl(S,Pn));   /* a returned punt lands deeper, then comes back pr yards */
    const Rt=S.a(df,'qR',Math.min(maxU-1,(tb?toGoal-4:uL)+rr(-5,4)),rr(-4,4));
    const ts=RT?320:250,tk=RT?(m.pb&&fvPl(m.pb.by)?fvBlockTk(fvPl(m.pb.by),m.pb.snapT,320):fvPuntOp(fvActPl(S,Pn),320)):660,dist=uL+14,hang=(1050+dist*13)*(()=>{const kp=fvActPl(S,Pn);return kp?clamp(1+(av(kp,'kpw')-70)*.003,.88,1.15):1;})(),tl=tk+hang;
    snapB(ts,Pn);held(S,ts,tk,Pn,{quiet:1});
    go(S,Pn,ts,Pn.u,0);if(RT){const tSet=ts+Math.min(260,(tk-ts)*.3);go(S,Pn,tSet,Pn.u+.05,0);go(S,Pn,tk,Pn.u+1.8,.3);}else go(S,Pn,tk,Pn.u+1.8,.3);go(S,Pn,tk+450,Pn.u+3.5,.6,1);if(RT)go(S,Pn,tk+1600,Pn.u+rr(10,15),rr(-5,5),1);   /* the punter is the last man: he drifts down as a safety */
    if(!(RT&&m.pb))air(S,tk,tl,null,[S.X(uL),S.Y(vL)],shank?22:40,'boot',{from:Pn});
    S.fx.push({t:tk,a:Pn});
    if(!RT)line.forEach(a=>{go(S,a,tk,a.u-.9,a.v);go(S,a,tl+200,Math.min(uL-rr(6,16),rr(22,34)),a.v*1.4+rr(-3,3),1);});
    if(!RT)[w1,w2].forEach(a=>{go(S,a,tk,a.u-.6,a.v);go(S,a,tl+200,Math.min(uL-rr(5,12),rr(24,34)),a.v*1.3,1);});
    go(S,pp,tk,pp.u,pp.v);go(S,pp,tl+200,rr(6,12),pp.v+2,1);
    let PRc=null;
    if(!RT)rush.forEach(a=>{go(S,a,tk,cu(-rr(3,7)),a.v*.7);go(S,a,tl+200,rr(4,15),a.v*1.2,1);});
    else{PRc=fvPuntRush(S,{line,w1,w2,pp,Pn,rush,ts,tk,tl,uL,rr,sg,cu,go,pb:m.pb||null});
      if(!m.pb){line.forEach(a=>go(S,a,tl+200,Math.min(uL-rr(6,16),rr(22,34)),a.v*1.4+rr(-3,3),1));[w1,w2].forEach(a=>go(S,a,tl+200,Math.min(uL-rr(5,12),rr(24,34)),a.v*1.3,1));rush.forEach(a=>go(S,a,tl+200,Math.max(4,Math.min(uL-rr(7,11),rr(15,24))),a.v*1.2,1));go(S,pp,tl+200,Math.max(6,Math.min(uL-rr(8,12),rr(16,25))),pp.v+2,1);}}
    if(RT&&m.pb){fvBlockedPunt(S,{line,w1,w2,pp,Pn,rush,g1,g2,j1,j2,md,Rt,ts,tk,rr,sg,cu,go,held,air,hit,pb:m.pb,yl,dir,bk:PRc&&PRc.bk,maxU,p});S.zw=[tk+100,S.dur];S.lead=dir*3;return S;}
    const gNear=Math.abs(g2.v-vL)<Math.abs(g1.v-vL),gun=gNear?[g2,g1]:[g1,g2],jam=gNear?[j2,j1]:[j1,j2],gA=gun[0],gB=gun[1],catches=!tb&&!downed&&!shank;   /* (the gunner on the side it comes down is the one who gets to it) */
    let gLate=0;   /* (real time) a gunner runs about 9.5 yd/s flat out: on a long, low punt he gets there a beat after the ball */
    gun.forEach((a,x)=>{go(S,a,tk*.5,2.5,a.v);let gu=tb?toGoal-rr(2,6):uL-(x?rr(2.5,5):1.1),gv=vL+(a.v-vL)*(x?.3:.06),gt=tl+(x?150:40);
      const gmS=p.fe&&p.fe.gm!=null&&p.fe.gm>0&&pr>0?p.fe.gm+(x?.25:0):null;   /* (field engine) how late he is to the catch */
      if(RT&&gmS!=null){const vm=9.3*FV_RTK/1000,back=vm*gmS*1000/FV_RTK,L=Math.hypot(gu-2.5,gv-a.v),f=Math.max(0,(L-back)/Math.max(L,1e-6));gu=2.5+(gu-2.5)*f;gv=a.v+(gv-a.v)*f;}
      else if(RT){const pg=fvActPl(S,a),L=Math.hypot(gu-2.5,gv-a.v),T=gt-tk*.5,vm=(pg?Math.min(9.6,fvTop(pg)*.97):9.6)*FV_RTK/1000;if(L>vm*T){const late=L/vm-T;if(!x&&!tb&&!(pr>0))gLate=late;else if(x||pr>0){const f=vm*T/L;gu=2.5+(gu-2.5)*f;gv=a.v+(gv-a.v)*f;}else gt+=late;}if(!x)gt+=gLate;}
      go(S,a,gt,gu,gv,1);
      const jm=jam[x];go(S,jm,tk*.5+90,3.6,a.v+.8);go(S,jm,tl+220,(tb?toGoal-rr(4,8):uL-rr(3,7)),vL+(a.v-vL)*.4,1);});
    md.forEach(a=>{go(S,a,tk,a.u+3,a.v);go(S,a,tl+200,Math.min(maxU-2,uL-rr(5,10)),vL+(a.v-vL)*.5,1);});
    go(S,Rt,tk+200,Rt.u,Rt.v);
    if(catches&&pr>0){go(S,Rt,tl-160,uL,vL,1);const vE=clamp(vL+sg()*rr(2,9),-21,21),te=tl+(RT?clamp(220+Math.hypot(pr,vE-vL)/(fvTop(fvPl(dk('prY')??dk('prt')))*retMul(fvPl(dk('prY')??dk('prt')))*FV_RTK*.88)*1000,320,rTD?4800:2600):clamp(220+pr*80,320,rTD?4000:2300));   /* (real time) at the returner's own speed */
      go(S,Rt,te,uE,vE,1);held(S,tl,te,Rt,{yd:[S.X(uL),-dir],gold:1});
      if(rTD){go(S,gA,te,uE+rr(2,4),vE+rr(-2,2),1);go(S,gB,te+80,uE+rr(4,7),vE+rr(-3,3),1);held(S,te,te+520,Rt,{gold:1});S.dur=te+520;S.zw=[tk+100,S.dur];S.lead=dir*3;return S;}   /* (returned all the way: nobody brings him down; the touchdown is the note that follows) */
      held(S,te,te+320,Rt,{down:1});go(S,gA,te,uE-.7,vE+rr(-.5,.5),1);go(S,gB,te+80,uE-rr(1,3),vE+rr(-3,3),1);hit(S,te,gA);
      S.dur=te+320;if(RT)try{fvPuntSim(S,{cov:[...line,w1,w2,pp,Pn],pile:[gB],blk:[...md,j1,j2],trail:rush,Rt,tl,te,rr,sg});}catch(e){console.warn(e);}S.zw=[tk+100,S.dur];S.lead=dir*3;return S;}
    const fair=/fair catch/i.test(p.txt||'');
    if(catches&&fair&&RT){/* a fair catch: the gunner closes and pulls up, hands off; the returner kneels with it */go(S,Rt,tl-160,uL,vL,1);held(S,tl,tl+420+gLate,Rt,{down:1});
      const ux=uL-1.6;go(S,gA,tl+40+gLate+260,ux,vL+rr(-1,1),1);}
    else if(catches&&m.muff){/* a muff: it goes off his hands and the coverage falls on it (the kicking team keeps it) */go(S,Rt,tl-160,uL,vL,1);const mu=uL-rr(.8,1.8),mv=vL+sg()*rr(.6,1.4);air(S,tl,tl+300+gLate,[S.X(uL),S.Y(vL)],[S.X(mu),S.Y(mv)],3,'boot');go(S,gA,tl+330+gLate,mu-.5,mv,1);held(S,tl+300+gLate,tl+460+gLate,gA,{down:1,quiet:1});}
    else if(catches){go(S,Rt,tl-160,uL,vL,1);const tH=tl+60+gLate;go(S,Rt,tH,uL-.3,vL+sg()*.3,1);held(S,tl,tH,Rt,{gold:1});held(S,tH,tl+420+gLate,Rt,{down:1});hit(S,tH,gA);}
    else if(tb){go(S,Rt,tl,toGoal-3,vL*.6,1);air(S,tl,tl+380,[S.X(uL),S.Y(vL)],[S.X(toGoal+10.5),S.Y(vL*1.1)],5,'boot',{fade:1});}
    else{go(S,Rt,tl,uL+rr(5,9),vL+sg()*5,1);const u2=shank?uL:uL+rr(-.3,.3),gl=RT?gLate:0;air(S,tl,tl+300+gl,[S.X(uL),S.Y(vL)],[S.X(u2),S.Y(vL+rr(-1,1))],6,'boot');go(S,gA,tl+330+gl,u2-.5,vL,1);held(S,tl+300+gl,tl+460+gl,gA,{down:1,quiet:1});}
    S.dur=tl+460+gLate;S.zw=[tk+100,S.dur];S.lead=dir*3;return S;
  }

  /* ----- everyday offense and defense ----- */
  const ruId=m.ru!=null?m.ru:dk('car'),qbId=dk('att')??dk('skd')??dk('pY')??(kind==='kneel'?dk('car'):null),ruP=fvPl(ruId);
  const scr=!!m.scr,isQ=kind==='run'&&!scr&&ruP&&ruP.pos==='QB';
  const passy=kind==='pass'||kind==='inc'||kind==='int'||kind==='sack'||scr;
  /* the look before the snap comes from the situation, never the result: a heavy set with two tight ends and a wing on
     short yardage and at the goal line, four wide from the gun on long passing downs, the everyday three-receiver set
     otherwise. The same eleven men on each side just line up differently, so they jog from one look to the next. */
  /* (the playbook) a called play lines up as called: the formation's personnel and alignment on offense, the front, the
     shell and any pressure look on defense. Plays from before the playbook keep the old situational looks */
  const PCo=pbOf(p),PCF=PCo&&PB_OF[PCo.f]&&PB_FR[PCo.fr]&&PB_CV[PCo.cv]?PCo:null,PFo=PCF?PB_OF[PCF.f]:null,PPn=PFo?PFo.p:null,fF=PCF?PCF.f:'';
  S.pc=PCF;
  const sitOK=kind!=='kneel'&&kind!=='spike',gtg=toGoal<=3;
  const heavy=PCF?(PPn==='22'||PPn==='23'||PPn==='13'):sitOK&&((p.down>=3&&p.togo<=1)||gtg||(p.togo<=1&&R()<.5));
  const spread=PCF?PPn==='10':sitOK&&!heavy&&((p.down>=3&&p.togo>=7)||(p.down===2&&p.togo>=11&&R()<.55));
  const gun=PCF?!!PFo.gun:(!sitOK||heavy?false:spread?true:passy?R()<.74:isQ?R()<.7:R()<.4);
  const ts=sg(),side=sg();
  const pis=fF==='pis',iF=fF==='i21'||fF==='i22'||fF==='jum',offI=fF==='off21',trips=fF==='g11t',emp=fF==='emp',fbOn=PPn==='21'||PPn==='22'||PPn==='23',te2On=PPn==='12'||PPn==='13';
  const O={OL:[-2,-1,0,1,2].map((j,x)=>S.a(o,'oL'+x,j?-.95:-.75,j*FV_OL))};
  const yX=5.2-by,yZ=48.1-by,wT=ts>0?yZ:yX,wO=ts>0?yX:yZ,slV=(-ts*2*FV_OL+wO)/2,slT=(ts*2*FV_OL+wT)/2;
  O.QB=S.a(o,'oQB',cu(gun?(pis?-4:-5):kind==='kneel'?-1.2:-1.9),0);
  O.RB=emp&&(passy||kind==='kneel')?S.a(o,'oRB',-1.7,(slV+wO)/2):S.a(o,'oRB',cu(gun?(pis?-7.2:-5.2):iF||offI?-7.6:heavy?-7:-6.6),gun&&!pis?-side*2.7:0);
  O.TE=S.a(o,'oTE',spread||emp?-1.7:trips?-1.5:-.95,spread||emp?slT:trips?ts*3.5*FV_OL:ts*3*FV_OL);
  /* W0 is split to the top of the screen, W1 to the bottom, W2 in the slot away from the tight end (or, in heavier
     personnel, a second tight end on the other side or a fullback in front of the back) */
  const wing=PCF?(PPn==='13'||PPn==='23'?(ts>0?1:0):-1):heavy?(ts>0?1:0):-1;
  const w2=fbOn?[cu(offI?-4.4:-4.6),offI?ts*.9*FV_OL:0]:te2On?(fF==='g12'?[-1.9,-ts*3.6*FV_OL]:[-.95,-ts*3*FV_OL]):PCF?(trips?[-1.7,(ts*2*FV_OL+wT)/2+ts*.6]:[-1.7,slV]):[heavy?-.95:-1.7,heavy?-ts*3*FV_OL:slV];
  const w1in=PCF&&(PPn==='22'||PPn==='23');   /* a second (or third) tight end takes the outside man's place */
  O.W=[S.a(o,'oW0',wing===0?-2:ts<0?-1.7:-.85,wing===0?ts*3.95*FV_OL:yX),
    w1in?S.a(o,'oW1',-.95,-ts*3*FV_OL):S.a(o,'oW1',wing===1?-2:ts>0?-1.7:-.85,wing===1?ts*3.95*FV_OL:yZ),
    S.a(o,'oW2',w2[0],w2[1])];
  if(PCF&&fF==='jum'){O.W[0].k[0].x=S.X(-2);O.W[0].k[0].y=S.Y(-ts*3.95*FV_OL);O.W[0].u=-2;O.W[0].v=-ts*3.95*FV_OL;}
  {const onL=a=>a.u>-1.25;let cnt=O.OL.length+(onL(O.TE)?1:0)+O.W.filter(onL).length;for(const w of [O.W[0],O.W[1],O.W[2]]){if(cnt>=7)break;if(!onL(w)&&Math.abs(w.v)>8){w.u=-.85;w.k[0].x=S.X(-.85);cnt++;}}
    if(cnt<7&&!onL(O.TE)){O.TE.u=-.95;O.TE.k[0].x=S.X(-.95);cnt++;}}
  /* who those extra men are: the second back as the fullback, the second tight end */
  if(PCF&&(fbOn||te2On||w1in)){const ros=fvRos(o===0?g.a:g.h),alt=(pos,n)=>ros.filter(q=>q.pos===pos).sort((a,b)=>b.ovr-a.ovr)[n]||null;
    const x2=fbOn?alt('RB',1):alt('TE',1);if(x2)O.W[2].plId=x2.id;if(w1in){const x1=alt('TE',fbOn?1:2)||alt('TE',1);if(x1)O.W[1].plId=x1.id;}}
  const CVk=PCF?PCF.cv:null,FRk=PCF?PCF.fr:null,BZk=PCF?PCF.bz:'0',CVd=CVk?PB_CV[CVk]:null;
  const zone=!!(CVd&&!CVd.man),single=CVd?CVd.deep===1:false,deep0=CVd?CVd.deep===0:false;
  const press=PCF?(CVk==='c0'||CVk==='c1'||CVk==='c2m'?R()<.62:CVk==='c2'?R()<.5:CVk==='mt'?R()<.25:R()<.1):heavy||R()<.3;
  const sU=heavy?Math.min(6.5,maxU-1.5):Math.min(spread?15:13.5,Math.max(5.5,toGoal+4)),lbU=Math.min(heavy?2.5:4.6,maxU-3);
  const cbU=Math.min(press?1.7:CVk==='c3'||CVk==='c4'||CVk==='c6'?7:CVk==='c2'?4.6:5.6,maxU-2);
  /* (field engine) the rusher who beat his block, from the play's own battles */
  const feR=p.fe&&p.fe.r,feWin=feR&&feR.w>=0?{pos:feR.w<3?'DL':feR.w<6?'LB':feR.w<8?'S':'CB'}:null;
  const skP0=kind==='sack'?fvPl(m.sk!=null?m.sk:dk('sk')):(feWin&&feWin.pos!=='DL'&&/pressure/i.test(p.txt||'')?feWin:null),bzSack=!!(skP0&&skP0.pos!=='DL');
  const bzOn=bzSack||(PCF?BZk!=='0'&&BZk!=='sim'&&sitOK:sitOK&&!heavy&&R()<.17);
  const teLB=ts>0?1:0,slotWR=!fbOn&&!te2On&&!(PCF&&w1in);   /* a third receiver in the slot */
  /* the front: four down linemen and two linebackers with a nickel back by default; a 3-4 stands its ends up as outside
     linebackers; base 4-3 puts the third linebacker in the middle (he walks out over a slot receiver); dime takes a
     linebacker off for a sixth defensive back; 3-3-5 stacks three linebackers behind three linemen; bear and goal line
     crowd the line */
  const dlV={f34:[-2.15*FV_OL-2.2,-1.5*FV_OL,0,1.5*FV_OL],f335:[-1.75*FV_OL,-1.75*FV_OL,0,1.75*FV_OL]}[FRk]||[-2.15,-.72,.72,2.15].map(j=>j*FV_OL);
  const D={DL:dlV.map((v,x)=>S.a(df,'dL'+x,FRk==='f34'&&x===0?1.5:FRk==='f335'&&x===0?lbU:1.1,v)),
    LB:[-1,1].map((j,x)=>FRk==='f34'?S.a(df,'dB'+x,lbU,j*.75*FV_OL):FRk==='f335'?S.a(df,'dB'+x,lbU,x?1.75*FV_OL:0):FRk==='dim'&&x===1-teLB?S.a(df,'dB'+x,Math.min(7.5,maxU-2),O.TE.v*.6):FRk==='gl'&&x===teLB?S.a(df,'dB'+x,1.2,ts*3.4*FV_OL):FRk==='f43'?S.a(df,'dB'+x,lbU,j*4.4+ts*1.2):
      spread?(x===teLB?S.a(df,'dB'+x,Math.min(4.4,maxU-3),slT-ts*.5):S.a(df,'dB'+x,Math.min(4.9,maxU-3),-ts*1.2)):S.a(df,'dB'+x,FRk==='gl'||FRk==='bear'?Math.min(2.4,lbU):lbU,j*3.7+ts*1.2)),
    N:FRk==='f34'?S.a(df,'dN',1.5,2.15*FV_OL+2.2):FRk==='bear'||FRk==='gl'||(!PCF&&heavy)?S.a(df,'dN',1.3,-ts*3.6*FV_OL):FRk==='f43'?(slotWR?S.a(df,'dN',Math.min(3.8,maxU-3),slV+.6):S.a(df,'dN',Math.min(lbU+.5,maxU-3),-ts*.6)):S.a(df,'dN',Math.min(4.2,maxU-3),slotWR||!PCF?slV+.4:-ts*3.2*FV_OL),
    CB:[S.a(df,'dC0',cbU,O.W[0].v+(wing===0?-ts*.6:CVk==='c2'||CVk==='c3'?-.5:.5)),S.a(df,'dC1',cbU,O.W[1].v+(wing===1?-ts*.6:CVk==='c2'||CVk==='c3'?.5:-.5))],
    S:single?[S.a(df,'dS0',Math.min(sU+3,maxU-1),0),S.a(df,'dS1',Math.min(7.5,maxU-1.5),ts*7.5)]:deep0?[S.a(df,'dS0',Math.min(6,maxU-1.5),-ts*6.5),S.a(df,'dS1',Math.min(6.5,maxU-1.5),ts*7)]:
      CVk==='c4'?[S.a(df,'dS0',Math.min(sU-2,maxU-1),-10),S.a(df,'dS1',Math.min(sU-2,maxU-1),10)]:[S.a(df,'dS0',sU,-9.5),S.a(df,'dS1',Math.min(sU,!PCF&&R()<.3?8.5:CVk==='c6'?sU-3:sU),9.5)]};
  /* the third man in the box: on goal line and bear fronts the nickel actor is a lineman, in a 3-4 an outside linebacker */
  if(PCF){const L=fvLineup(df===0?g.a:g.h);if(FRk==='bear'||FRk==='gl')D.N.plId=(L.dl4||{}).id;else if(FRk==='nik'||FRk==='dim'||FRk==='f335'){const cb3=fvRos(df===0?g.a:g.h).filter(q=>q.pos==='CB').sort((a,b)=>b.ovr-a.ovr)[2];if(cb3)D.N.plId=cb3.id;}}
  /* a blitz look: a linebacker walks up into a gap (or a safety creeps to the edge, or the nickel to the slot edge) and comes
     at the snap; a zero blitz sends both linebackers and a safety. When a sack is credited to one of them, he is the one who
     gets home. A simulated pressure shows the same look and then drops him, sending an end inside instead */
  let bz=null;const bzX=[];
  if(bzOn||BZk==='sim'){
    const bs=sg(),skBy=l=>skP0?l.find(a=>(fvActPl(S,a)||{}).id===skP0.id):null;   /* (the man the game credits with the sack is the one who comes) */
    if(skP0&&(skP0.pos==='S'||skP0.pos==='CB')||(!skP0&&BZk==='sf')){bz=skBy([...D.S,...D.CB,D.N])||D.S[1];bz.k[0].x=S.X(2.4);bz.k[0].y=S.Y(bs*13.5);bz.u=2.4;bz.v=bs*13.5;}
    else if(!skP0&&BZk==='nb'&&D.N.u>2){bz=D.N;const v=D.N.v+(D.N.v>0?-2:2);bz.k[0].x=S.X(2.2);bz.k[0].y=S.Y(v);bz.u=2.2;bz.v=v;}
    else{bz=D.LB[spread?1-teLB:(R()<.5?0:1)];bz=skBy([...D.LB,D.N])||bz;const gv=bs*FV_OL*(R()<.5?.5:1.5);bz.k[0].x=S.X(1.75);bz.k[0].y=S.Y(gv);bz.u=1.75;bz.v=gv;}
    if(BZk==='zr'&&!bzSack){const o2=D.LB.find(a=>a!==bz),gv=-Math.sign(bz.v||1)*FV_OL*.5;if(o2){o2.k[0].x=S.X(1.9);o2.k[0].y=S.Y(gv);o2.u=1.9;o2.v=gv;bzX.push(o2);}}
    if(BZk==='sim'&&!bzSack){S.simDrop=bz;S.simEnd=D.DL[bz.v>0?3:0];bz=null;}}
  S.bzX=bzX;
  const defs=[...D.DL,...D.LB,D.N,...D.CB,...D.S],offs=[...O.OL,O.QB,O.RB,O.TE,...O.W];
  /* a fumble, from the strip to the end of the play: the ball comes loose where the man is brought down, a defender (the one the
     game says got it) goes to it, and then either it is a pile (he falls on it, a couple of men converge) or he scoops it and
     runs, which is the same chase as an interception return: the man who can get there stops him, and a return the game has as a
     touchdown goes to the end zone. The same for the three ways it happens: a runner, a man after the catch, a quarterback sacked */
  const fumbleOut=(car,tF,u0,v0,o)=>{
    S.fumT=tF;const lost=!!o.lost,pool=lost?defs:offs,idOf=a=>{const q=fvActPl(S,a);return q?q.id:null;},byId=id=>id==null?null:pool.find(a=>idOf(a)===id);
    const uS0=(Fabs-S.P0)*dir,bu0=cu(u0+(lost?rr(.6,1.8):rr(-.25,.25))),bu=!(lost&&m.rt!=null&&m.rt>0)&&!scored&&Math.abs(uS0-u0)<5?cu(uS0):bu0,bv=clamp(v0+sg()*(o.self?rr(.55,.95):rr(1.2,2.6)),3-by,FV_FW-3-by),run=lost&&m.rt!=null&&m.rt>0;
    air(S,tF,tF+300,[S.X(u0),S.Y(v0)],[S.X(bu),S.Y(bv)],7,'boot');
    (S.mv=S.mv||[]).push({kind:'down',a:car,t0:tF+60,t1:tF+20000});   /* the man who fumbled has been brought down and stays down */
    const rec=o.self?car:byId(lost?(m.rc!=null?m.rc:m.ff):null)||near(S,pool.filter(a=>a!==car&&!(lost&&m.rc!=null&&m.ff!=null&&m.rc!==m.ff&&idOf(a)===m.ff)),bu,bv,tF)||pool[0],tP=tF+430;
    if(!S.cast&&lost&&m.rc!=null&&idOf(rec)!==m.rc&&fvPl(m.rc)&&!O.OL.includes(rec)&&!D.DL.includes(rec))rec.pl=fvPl(m.rc);/* the game's recoverer isn't on the depth-chart eleven: the man who gets to it plays him */
    rally(S,rec,Math.max(tF-200,rec.k[rec.k.length-1].t),tP,bu,bv,1,1);
    air(S,tF+300,tP,[S.X(bu),S.Y(bv)],[S.X(bu),S.Y(bv)],0,'g');
    /* everybody sees the ball come loose: both teams go for it, the nearer the harder */
    S.act.forEach(a=>{if(a===car||a===rec||!a.k||!a.k.length)return;const q=rel(S,a,tF),d=Math.hypot(q[0]-bu,q[1]-bv),f=clamp(1.15-d/11,.22,.9),tc2=tF+rr(40,140),p0=fvAt(a.k,tc2);
      a.k=a.k.filter(k=>k.t<tc2-8);a.k.push({t:tc2,x:p0[0],y:p0[1],s:0});rally(S,a,tc2,tP+120,bu+rr(-1,1),bv+rr(-1.2,1.2),f,1);});
    if(!run){
      held(S,tP,tP+380,rec,{down:1,gold:1});hit(S,tP,rec);
      /* two more men come to the pile */
      pool.filter(a=>a!==rec&&a!==car&&!(O.OL.includes(a)&&!lost)).map(a=>({a,d:Math.hypot(rel(S,a,tF)[0]-bu,rel(S,a,tF)[1]-bv)})).sort((x,y)=>x.d-y.d).slice(0,2).forEach(z=>rally(S,z.a,Math.max(tF,z.a.k[z.a.k.length-1].t),tP+220,bu+rr(-.6,.6),bv+rr(-.9,.9),.85,1));
      S.dur=tP+380;S.leadEnd=[tF,0];return S;}
    /* he has it and he is running */
    const uE=scored?-yl-4:(Fabs-S.P0)*dir,ret=Math.max(1,bu-uE);let vE=clamp(bv+sg()*rr(3,11),3-by,FV_FW-3-by);
    const tr=RT?Math.min(240+Math.hypot(ret,vE-bv)*52,2800):Math.min(240+ret*88,2400+ret*9);let te=tP+tr;
    const chase=[car,...offs.filter(a=>a!==car&&!O.OL.includes(a)),...O.OL.slice(1,4)],cands=chase.filter(a=>a&&!O.OL.includes(a)&&a!==car);
    const reach=(a,u,v)=>{const t1=tP+rr(60,160),q=rel(S,a,t1),pl=fvActPl(S,a),vm=Math.max(.001,fvTop(pl)*FV_RTK/1000*.9),rd=fvRead(pl)*1000/FV_RTK*.45;return {a,t0:t1,t:t1+rd+Math.hypot(u-q[0],(v-q[1]))/vm,q};};
    let tk=null;
    if(!scored&&cands.length){const who=m.ti!=null?cands.find(a=>idOf(a)===m.ti):null,pick=()=>who?reach(who,uE,vE):cands.map(a=>reach(a,uE,vE)).sort((x,y)=>x.t-y.t)[0];
      let R0=pick();vE=clamp(vE+(R0.q[1]-vE)*.5,3-by,FV_FW-3-by);R0=pick();tk=R0.a;te=Math.max(te,Math.min(R0.t+rr(60,140),tP+tr*2.4+700));}
    if(ret>14||te-tP>tr*1.4)go(S,rec,tP+(te-tP)*.5,bu-ret*.5,(bv+vE)/2+rr(-3,3));
    go(S,rec,te,uE,vE,!scored);
    held(S,tP,te,rec,{name:nm(idOf(rec)),gold:1,yd:[S.X(bu),-dir]});
    chase.forEach(a=>{if(a===rec||a===car)return;const t0=Math.max(tP+rr(60,180),a.k[a.k.length-1].t);if(a===tk)rally(S,a,t0,te,uE-.6,vE+rr(-.4,.4),1,1);else rally(S,a,t0,te,uE,vE,scored?rr(.4,.75):rr(.3,.7),1);});
    defs.forEach(a=>{if(a!==rec){const t0=Math.max(tP+rr(60,200),a.k[a.k.length-1].t);rally(S,a,t0,te,uE+3,vE,rr(.25,.55),1);}});
    if(tk)hit(S,te,tk);
    if(scored){go(S,rec,te+300,uE-1.4,vE,1);held(S,te,te+520,rec,{name:nm(idOf(rec)),gold:1});S.dur=te+520;}
    else{held(S,te,te+320,rec,{down:1});S.dur=te+320;}
    S.leadEnd=[tF,0];return S;};
  S.bzA=bz;S.bzWin=!!(bz&&feWin&&feWin.pos!=='DL');
  const snapT=gun?150:70;
  const tkId=(()=>{const e=(p.d||[]).filter(x=>x[1]==='tk'&&x[3]===df);return e.length?e[e.length-1][0]:null;})();
  const back7=id=>{const l=grp(D,id).filter(a=>!D.DL.includes(a));return l.length?l:[...D.LB,...D.S,D.N,...D.CB];};
  /* pick an open lane toward daylight rather than blindly flipping a coin straight into waiting defenders */
  const pickOpenLane=(u0,v0,uE,tRef,prefV,maxSpan,pool)=>{
    const lo=3-by,hi=FV_FW-3-by,dPts=pool.map(a=>rel(S,a,tRef)),cands=[clamp(prefV,lo,hi)];
    for(let s=0;s<=6;s++)cands.push(clamp(v0-maxSpan+(2*maxSpan)*s/6,lo,hi));
    let bestV=cands[0],bestSc=-1e9;
    for(const v of cands){
      const du=uE-u0,dv=v-v0,L2=du*du+dv*dv||1;let clr=0,minD=12;
      for(const dp of dPts){
        if(dp[0]<Math.min(u0,uE)-1.5||dp[0]>Math.max(u0,uE)+4.5)continue;
        const proj=clamp(((dp[0]-u0)*du+(dp[1]-v0)*dv)/L2,0,1),cu2=u0+du*proj,cv2=v0+dv*proj,dd=Math.hypot(dp[0]-cu2,dp[1]-cv2);
        if(dd<minD)minD=dd;
        clr+=dd<2.6?(dd-2.6)*2.4:Math.min(dd,7)*.22;
      }
      const sc=minD*1.15+clr-Math.abs(v-prefV)*.14+rr(-.35,.35);
      if(sc>bestSc){bestSc=sc;bestV=v;}
    }
    return clamp(bestV,lo,hi);
  };
  /* (Speed 1) a ball carrier's run from a spot to where he is brought down: he presses, then makes cuts (more on a long
     run, sharper for an agile, elusive back), is met a little short of the final spot and falls or drives forward to it.
     Returns when contact happens (tc), when he is down (te) and his path, so tacklers and missed tackles can use it. */
  const rtCarry=(S,car,t0,u0,v0,uE,vE,o)=>{const pl=fvPl(o.id),elu=pl?(av(pl,'elu')+av(pl,'agi'))/2:70,btk=pl?av(pl,'btk'):70,str=pl?av(pl,'str'):70,vt=fvTop(pl)*FV_RTK,va=fvAcc(pl),agiC=pl?av(pl,'agi'):70;   /* his own top speed; a quick starter gets more of it on the first leg */
    const L=uE-u0,open=!o.td&&!o.oob;
    const tkP=o.tk!=null?fvPl(o.tk):null,tkv=tkP?(av(tkP,'tak')*.7+av(tkP,'hpw')*.3):72;   /* a sure, hard tackler stops him where he meets him; a weak one gets dragged */
    const fwd=!open?0:L>2.5?clamp(rr(.35,1.2)+(btk-70)*.018+(str-70)*.008-(tkv-72)*.016,.15,2.4):rr(0,.45);
    const uC=uE-fwd,cuts=L>=24?3:L>=11?2:L>=4.5?1:0,pts=[[u0,v0]];
    const TC=FV_TPL?plibCarry({fam:o.kind||'run',rc:o.rc||null,side:o.side||0,big:!!o.big,oob:!!o.oob,elu,u0,v0,uC,vE,by:S.by,fw:FV_FW},rr,sg):null;
    if(TC)TC.pts.forEach(q=>pts.push(q));
    else{for(let c=1;c<=cuts;c++){const f=c/(cuts+1),u=u0+(uC-u0)*f,base=v0+(vE-v0)*Math.pow(f,.85),jk=sg()*rr(.7,2.1)*clamp(.55+(elu-60)/45,.4,1.5)*(c===cuts?.6:1);
      pts.push([u,clamp(base+jk,3-S.by,FV_FW-3-S.by)]);}}
    pts.push([uC,vE]);let t=t0;const tt=[t0];
    /* (real time) a body in motion: each leg starts at the speed he carried out of the last cut and he accelerates at his
       own rate toward his own top speed (a little under it with the ball). A cut costs speed in proportion to how sharp it
       is; an agile, elusive runner keeps more of it */
    const vT=vt/FV_RTK*.98,keep=clamp(.68+(agiC-40)*.005+(elu-70)*.002,.62,.96);const bcvC=pl?av(pl,'bcv'):65;let vc=Math.min(vT*.72,6.2-(bcvC-70)*.015)*((TC&&TC.v0)||1);{const qa=rel(S,car,Math.max(0,t0-60)),qb=rel(S,car,t0),vin=Math.hypot(qb[0]-qa[0],(qb[1]-qa[1])*.95)/(Math.min(60,t0)*FV_RTK/1000+1e-6);vc=Math.min(vT*.97,Math.max(vin,vc*.65));}const vaE=va*.72;   /* hits the hole decisively and keeps burst through cuts */
    for(let j=1;j<pts.length;j++){const dx=pts[j][0]-pts[j-1][0],dy=(pts[j][1]-pts[j-1][1])*.95,d=Math.hypot(dx,dy);
      if(j>1){const px=pts[j-1][0]-pts[j-2][0],py=(pts[j-1][1]-pts[j-2][1])*.95,ang=Math.acos(clamp((px*dx+py*dy)/((Math.hypot(px,py)*d)||1),-1,1));vc*=1-(1-keep)*clamp(ang/1.15,0,1);}   /* realistic cut speed retention: slight angle changes keep burst, sharp cuts slow slightly */
      const da=Math.max(0,(vT*vT-vc*vc)/(2*vaE));let tr;if(d<=da){const ve=Math.sqrt(vc*vc+2*vaE*d);tr=(ve-vc)/vaE;
        if(j===1&&d>2){const dh=d*.35,vh=Math.sqrt(vc*vc+2*vaE*dh),th=(vh-vc)/vaE;go(S,car,t+th*1000/FV_RTK,cu(pts[0][0]+(pts[1][0]-pts[0][0])*.35),pts[0][1]+(pts[1][1]-pts[0][1])*.35,false);}
        vc=ve;}else{tr=(vT-vc)/vaE+(d-da)/vT;
        if(j===1&&da>1.2){const ta=(vT-vc)/vaE,f=Math.min(.8,da/d);go(S,car,t+ta*1000/FV_RTK,cu(pts[0][0]+(pts[1][0]-pts[0][0])*f),pts[0][1]+(pts[1][1]-pts[0][1])*f,false);}
        vc=vT;}
      t+=tr*1000/FV_RTK;tt.push(t);
      go(S,car,t,cu(pts[j][0]),pts[j][1],false);}
    const te=open?t+90+fwd*75:t;return {tc:t,te,uC,pts,tt,fwd,car,str};};
  /* (Speed 1) the tackle: the tackler arrives at the contact point and goes down with the carrier; on a stuffed run a
     second man piles in; a sure tackler stops him cleaner, a weak one gets dragged */
  const rtTackle=(S,tk,car,r,uE,vE,t0,others,short)=>{if(!tk)return;rally(S,tk,t0,r.tc,r.uC+.55,vE+rr(-.35,.35),1);
    const side=rr(-.6,.6);go(S,tk,r.te,cu(uE+.45),vE+side,1);go(S,car,r.te,cu(uE),vE+side*.6,1);hit(S,r.tc,tk);
    if(short&&others.length){const h2=near(S,others.filter(a=>a!==tk),r.uC,vE,r.tc),q2=h2&&rel(S,h2,r.tc);if(h2&&Math.hypot(q2[0]-r.uC,q2[1]-vE)<3.2){rally(S,h2,Math.max(r.tc-500,h2.k[h2.k.length-1].t),r.tc+rr(110,240),r.uC+.4,vE+sg()*rr(.5,1),1,1);hit(S,r.tc+rr(110,240),h2);}}};
  /* (Speed 1) receivers run routes like receivers: a route the script draws too short for the time it has is run
     deeper and wider at a real route speed (about 7 yd/s average), same shape, kept in bounds */
  const rtScaleRoute=(a,t0,t1)=>{const ks=a.k.filter(k=>k.t>t0&&k.t<=t1);if(!ks.length)return;const o=fvAt(a.k,t0);let L=0,q=o;
    for(let t=t0+20;t<=t1;t+=20){const z=fvAt(a.k,t);L+=Math.hypot(z[0]-q[0],z[1]-q[1]);q=z;}
    const need=7*fvTop(fvActPl(S,a))/8.6*(t1-t0)*FV_RTK/1000;if(L<1||L>=need*.85)return;const f=Math.min(2.3,need/L),xl=S.X(maxU-1.5);
    ks.forEach(k=>{let x=o[0]+(k.x-o[0])*f;const y=o[1]+(k.y-o[1])*f;k.x=S.dir>0?Math.min(x,xl):Math.max(x,xl);k.y=clamp(y,2,FV_FW-2);});};
  /* (Speed 1) the intended receiver: release, stem and break at route speed (about 8 yd/s); if he's there before the
     ball he settles in the spot and comes back to it, the way a curl or a hitch looks; deep balls he runs under */
  const rtTargetRoute=(a,legs,tc,cp,deep)=>{const sit=!deep&&R()<.45;   /* curls, hitches, sits; otherwise caught on the move */
    const pts=legs.map(l=>[cu(l[0]),l[1],l[2]]);if(sit)pts.push([cu(cp[0]+.8),cp[1]]);
    let q=[a.u,a.v];const ds=[];for(let j=0;j<pts.length;j++){ds.push(Math.hypot(pts[j][0]-q[0],pts[j][1]-q[1]));q=pts[j];}
    const dl=Math.hypot(cp[0]-q[0],cp[1]-q[1]),tot=ds.reduce((x,y)=>x+y,0)+(sit?0:dl);
    const rv=fvTop(fvActPl(S,a))/8.6;   /* his own speed */
    if(sit){let t1=110;const ts=ds.map((d,j)=>t1+=d/(18.5*rv)*1000+(j?55-((fvActPl(S,a)?av(fvActPl(S,a),'rte'):70)-70)*.8:0));const f=t1>tc-70?(tc-70)/t1:1;pts.forEach((p,j)=>go(S,a,ts[j]*f,p[0],p[1],j===pts.length-1));return;}
    /* on the move: a real release, then route speed into the catch (never slower than about 7 yd/s) */
    /* time to fill: if the route is too short for the ball's timing, he works across the field first (a crosser or a
       drag) instead of standing at the line, so he's still running at route speed when the ball gets there */
    const avail=tc-110,want=avail/1000*15.8*rv;let P=pts.slice(),D=ds.slice(),T=tot;
    if(want>tot*1.15){const sg2=-(Math.sign(a.v)||1),wu=Math.max(1.5,Math.min(cp[0]*.45,6));let lo=0,hi=26,W=null;
      const len=x=>{const w=[cu(wu),clamp(a.v+sg2*x,3-S.by,FV_FW-3-S.by)];let L=Math.hypot(w[0]-a.u,w[1]-a.v),q2=w;for(const p of pts.concat([[cp[0],cp[1]]])){L+=Math.hypot(p[0]-q2[0],p[1]-q2[1]);q2=p;}return [L,w];};
      for(let it=0;it<24;it++){const md=(lo+hi)/2,[L,w]=len(md);W=w;if(L<want)lo=md;else hi=md;}
      if(W){P=[W].concat(pts);D=[];let q2=[a.u,a.v];for(const p of P){D.push(Math.hypot(p[0]-q2[0],p[1]-q2[1]));q2=p;}T=D.reduce((x,y)=>x+y,0)+Math.hypot(cp[0]-q2[0],cp[1]-q2[1]);}}
    let t1=110;const span=tc-110,MF=P.map((p,j)=>p[2]==='b'?.88:(j===0&&p[2])?.9:1),DW=D.map((d,j)=>d/MF[j]),TW=DW.reduce((x,y)=>x+y,0)+Math.max(0,T-D.reduce((x,y)=>x+y,0));P.forEach((p,j)=>{t1+=span*(DW[j]/TW);go(S,a,t1,p[0],p[1]);});};
  /* (Speed 1) a missed tackle: a defender meets the carrier at one of his cuts, grabs air, and stumbles past */
  const rtMiss=(S,r,pool)=>{if(r.pts.length<3)return;const j=1,pt=r.pts[j],t=r.tt[j],bd=near(S,pool,pt[0],pt[1],t);if(!bd)return;
    rally(S,bd,Math.max(t-500,bd.k[bd.k.length-1].t),t,pt[0]+.6,pt[1]+sg()*.6,1);const q=rel(S,bd,t);go(S,bd,t+260,cu(q[0]-rr(.8,1.8)),q[1]+sg()*rr(.6,1.6),1);hit(S,t,bd);
    (S.mv=S.mv||[]).push({kind:'down',a:bd,t0:t+120,t1:t+700});};
  const stopAll=(t,list)=>list.forEach(a=>{const l=a.k[a.k.length-1];if(l.t<t){const q=rel(S,a,t);go(S,a,t,q[0],q[1],1);}});
  const party=(t,who)=>offs.forEach(a=>{if(a!==who){const q=rel(S,who,t),z=rel(S,a,t);if(Math.hypot(q[0]-z[0],q[1]-z[1])<26)rally(S,a,t,t+rr(380,520),q[0]+rr(-1.5,1.5),q[1]+rr(-2,2),.78,1);}});

  if(kind==='kneel'||kind==='spike'){
    snapB(snapT,O.QB);
    O.OL.forEach(a=>go(S,a,300,a.u+.25,a.v*.94,1));D.DL.forEach(a=>go(S,a,320,a.u-.2,a.v*.96,1));
    if(kind==='kneel'){go(S,O.QB,420,cu(Math.max(-2.9,Math.min(-.6,p.post&&p.post[0]===p.pos?p.post[1]-p.yl:-1))),.2,1);go(S,O.RB,420,cu(-5.4),.6,1);held(S,snapT,430,O.QB,{name:nm(qbId)});held(S,430,760,O.QB,{down:1});S.dur=760;}
    else{held(S,snapT,300,O.QB,{name:nm(qbId)});air(S,300,430,null,[S.X(-.9),S.Y(1.6)],0,'g',{from:O.QB});air(S,430,640,[S.X(-.9),S.Y(1.6)],[S.X(-.4),S.Y(2.3)],3,'boot');S.dur=640;}
    return S;
  }

  /* a defender shadows a route: the same path a beat later, giving up a cushion that closes to `sep` at the end */
  const shadow=(d,r,tEnd,sep,lag)=>{const ks=r.k.filter(k=>k.t>0&&k.t<=tEnd+1),c0=rel(S,d,0);
    ks.forEach((k,j)=>{const f=(j+1)/ks.length,u=(k.x-S.P0)*dir,v=k.y-by,cush=(c0[0]-r.u)*(1-f)*(1-f);
      go(S,d,k.t+lag*(1-f*.6),cu(Math.max(u+sep*f*.6+cush,j===ks.length-1?-99:c0[0]*(1-f))),v+(v>0?-1:1)*sep*.55*f);});return d;};

  if(passy){
    const dp=m.dp||(kind==='sack'||scr?'m':(()=>{const n=playGain(p)??10;return n>=20?'d':n>=8?'m':'s';})());
    const tgId=m.tg!=null?m.tg:dk('tgt')??dk('c'),tgP=fvPl(tgId),tgPos=tgP?tgP.pos:'WR';
    const feRc=[O.W[0],O.W[1],O.W[2],O.TE,O.RB],feTi=p.fe&&p.fe.g&&p.fe.ti!=null?p.fe.ti:-1;S.feRc=p.fe&&p.fe.g?feRc:null;
    const cT0=fvCastBody(S,tgId),T0=feTi>=0?feRc[feTi]:feRc.includes(cT0)?cT0:tgPos==='RB'?O.RB:tgPos==='TE'?O.TE:O.W[dp==='d'?Math.abs(tgId||0)%2:Math.abs(tgId||0)%3];if(tgId!=null)T0.plId=tgId;
    /* (the playbook) the drop fits the concept: three steps for the quick game, five for the intermediate, seven or a
       play-action fake for the shot; a screen drifts deeper to draw the rush; a bootleg fakes one way and rolls the other,
       a sprint-out rolls to the strong side */
    const pcn=PCF?PCF.c:'',PCp=PB_PASS[pcn]||null,paF=!!(PCp&&PCp.pa)&&!scr,quick=/^(sl|qo|stk|htc|bub|swg)$/.test(pcn),scrn=pcn==='scr';
    const ro=m.ro?(pcn==='bot'?-side:pcn==='rol'?ts:sg()):0,roS=ro||0;S.lead=dir*(dp==='d'?11:8);
    const tD=(dp==='s'?540:dp==='m'?780:980)+(gun?0:90)+(ro?170:0)+(paF?150:0)+(scrn?120:0),Qu=cu(PCp?(scrn?(gun?-8.6:-8.4):quick?(gun?-6:-4.5):dp==='d'||paF?(gun?-7.8:-7.6):(gun?-7.2:-6.3)):(gun?-7.2:-6.3)),Qv=ro?ro*7.5:rr(-.8,.8);
    snapB(snapT,O.QB);
    if(paF){/* the fake: the quarterback opens to the back and extends the ball, the back crosses his face as if to take it, then
         the quarterback pulls it, turns his back to the defense for a moment and gets to his drop */
      const mv=gun?O.RB.v*.35:side*.9,mu=cu(gun?-5:-3.1),tm=snapT+260;go(S,O.QB,tm,mu,mv);go(S,O.QB,tm+120,mu-.2,mv*.8);
      go(S,O.RB,tm,cu(gun?-4.4:-3.6),mv+(gun?-Math.sign(O.RB.v||1)*.9:side*.4));}
    if(gun&&!paF&&!ro)go(S,O.QB,Math.round(tD*.6),Qu,Qv,1);   /* (a shotgun drop is a couple of quick steps and a plant: the path used to creep back to the set over the whole read, which looked like a slow backpedal) */
    go(S,O.QB,tD,Qu,Qv);
    /* the pocket: tackles set deepest, rushers press it; a rollout slides the whole front */
    const arc=[1.35,.45,0,.45,1.35],olU=j=>cu(-2.3-arc[j]);
    O.OL.forEach((a,j)=>{go(S,a,430,olU(j),a.v*.93+roS*1.4);});
    D.DL.forEach((a,j)=>{const ol=O.OL[j<2?j:j+1];go(S,a,470,cu(olU(j<2?j:j+1)+1.45),ol.v*.93+roS*1.4+rr(-.5,.5));});
    const others=[O.W[0],O.W[1],O.W[2],O.TE,O.RB].filter(a=>a!==T0);
    const cover=new Map([[O.W[0],D.CB[0]],[O.W[1],D.CB[1]],[O.W[2],D.N],[O.TE,D.LB[ts>0?1:0]],[O.RB,D.LB[ts>0?0:1]]]);
    if(bz)for(const [k2,v2] of [...cover])if(v2===bz)cover.delete(k2);
    for(const x of S.bzX||[])for(const [k2,v2] of [...cover])if(v2===x)cover.delete(k2);
    /* a 3-4 outside linebacker or a lineman in the nickel spot doesn't run with a slot receiver: the strong safety does */
    if(cover.get(O.W[2])===D.N&&D.N.u<2)cover.set(O.W[2],D.S[1]);
    /* (the playbook) routes as called: kind and depth for each man, run at his own route speed, with a real break */
    const RTS=PCF&&PB_RT[pcn]?PB_RT[pcn]:null,rcv5=[O.W[0],O.W[1],O.W[2],O.TE,O.RB];
    const spec=a=>{if(!RTS)return null;let x=RTS[rcv5.indexOf(a)]||'block';if(a===O.W[2]&&fbOn&&!/block|fake/.test(x))x='flat:2';if(a===O.W[2]&&te2On&&/drag|cross|slant/.test(x))x='stick:5';
      if(a===O.RB&&(bz||S.bzX.length)&&!/screen|swing|fake/.test(x))x='block';if(a===O.RB&&emp&&/block|fake|check|swing|screen/.test(x))x='slant:5';return x;};
    const inwOf=a=>a.v>0?-1:1,vClamp=v=>clamp(v,2.6-by,FV_FW-2.6-by);
    /* the shape of a route to depth d from where he lines up: the points he runs through, and whether he settles in a spot */
    const geo=(kind,d,a)=>{const v0=a.v,iw=inwOf(a),u0=a.u;let P=[],sit=false;
      {const TL=FV_TPL?plibRoute(kind,d,a,{iw,v0,r:rr}):null;if(TL){
        return {P:TL.P.map(q=>[cu(Math.min(q[0],maxU-1.2)),vClamp(q[1]),q[2]]),sit:TL.sit,tl:1};}}
      switch(kind){
        case 'slant':P=[[Math.min(1.6,d*.35),v0],[d,v0+iw*clamp((d-1.2)*1.05,2.2,9)]];break;
        case 'out':P=[[d+.5,v0],[d-.2,v0-iw*clamp(3+d*.2,3,6)]];break;
        case 'in':case 'dig':P=[[d+.4,v0],[d+.2,v0+iw*clamp(5+d*.4,6,13)]];break;
        case 'hitch':case 'stick':P=[[d+1.2,v0+iw*.3],[d,v0+iw*.8]];sit=true;break;
        case 'curl':P=[[d+1.6,v0],[d,v0+iw*1.6]];sit=true;break;
        case 'comeback':P=[[d+3,v0-iw*.3],[d,v0-iw*2.6]];sit=true;break;
        case 'drag':P=[[Math.max(1.2,d*.7),v0+iw*2],[d,v0+iw*clamp(9+d,10,17)]];break;
        case 'cross':P=[[d*.55,v0+iw*1.5],[d,v0+iw*clamp(11+d*.3,12,19)]];break;
        case 'post':P=[[d*.55,v0],[d,v0+iw*clamp(d*.38,5,11)]];break;
        case 'corner':P=[[d*.55,v0+iw*.5],[d,v0-iw*clamp(d*.32,4,9)]];break;
        case 'go':P=[[d*.45,v0-iw*.8],[d,v0-iw*1.5]];break;
        case 'seam':P=[[d*.45,v0+iw*.3],[d,v0+iw*1.2]];break;
        case 'flat':P=[[Math.max(.8,d*.5),v0-iw*2],[d,v0-iw*clamp(6+d,6,11)]];break;
        case 'wheel':P=[[1,v0-iw*4],[d*.5,v0-iw*6],[d,v0-iw*6.5]];break;
        case 'bubble':P=[[u0-.8,v0-iw*1.4],[Math.min(d,.5),v0-iw*2.4]];break;
        case 'screen':{const sd=Math.sign(v0)||side;P=[[cu(Qu+1.2),sd*3.2],[Math.min(d,-1.2),sd*6.5]];break;}
        case 'swing':{const sd=Math.sign(v0)||side;P=[[cu(Qu+2.4),sd*5],[Math.max(-1,Math.min(d,1)),sd*10.5]];break;}
        case 'check':{const sd=Math.sign(v0)||side;P=[[cu(Qu+3),sd*2.5],[Math.max(1,d),sd*5.5]];sit=true;break;}
        default:P=[[d,v0]];}
      return {P:P.map(q=>[cu(Math.min(q[0],maxU-1.2)),vClamp(q[1])]),sit};};
    /* run it: off the line at route speed (his own speed), a beat lost at each break (less for a good route runner); if
       there's time left at the end he settles (a curl, a hitch) or keeps running the way the route was going */
    const runRoute=(a,P,sit,tEnd)=>{const pl=fvActPl(S,a),vR=fvTop(pl)*.8*FV_RTK/1000,brk=clamp(60-((pl?av(pl,'rte'):70)-70)*1.1,15,100);let t=snapT+70,q=[a.u,a.v];
      P.forEach((pt,j)=>{const L=Math.hypot(pt[0]-q[0],pt[1]-q[1]),tg=pt[2],mf=tg==='b'?.88:tg==='e'?.95:(j===0&&tg?.9:1);t+=L/(vR*mf)+(tg?(tg==='b'?brk:0):(j?brk:0));go(S,a,Math.min(t,tEnd+400),pt[0],pt[1]);q=pt;});
      if(t<tEnd){if(sit){go(S,a,tEnd,q[0]-.4,q[1],1);}else{const pv=P.length>1?P[P.length-2]:[a.u,a.v],dx=q[0]-pv[0],dy=q[1]-pv[1],n=Math.hypot(dx,dy)||1,ex=(tEnd-t)*vR;go(S,a,tEnd,cu(Math.min(q[0]+dx/n*ex,maxU-1.2)),vClamp(q[1]+dy/n*ex));}}};
    const spD=x=>{const m2=/:(-?[\d.]+)/.exec(x||'');return m2?+m2[1]:0;},spK=x=>(x||'').split(':')[0];
    /* decoy routes, by where a man lines up */
    const decoy=(a,tEnd)=>{const sp=spec(a);if(sp){const k=spK(sp);
        if(k==='block'||k==='fake'){if(a===O.RB&&bz){go(S,a,460,cu(Math.min(-3.4,Qu+2.6)),bz.v*.55,1);return 0;}
          if(a===O.RB&&k==='fake'){go(S,a,snapT+620,cu(.2),a.v*.4+side*1.6);go(S,a,snapT+900,cu(-.6),side*1.2,1);return 0;}   /* he carries out the fake into the line, then picks up a man */
          if(a===O.RB){go(S,a,430,cu(gun?-5.6:-5.2),side*2.4,1);return 0;}go(S,a,430,cu(a.u-.9),a.v*.97,1);return 0;}
        if(k==='stalk'){const c=a===O.W[0]?D.CB[0]:D.CB[1];go(S,a,snapT+520,cu(Math.min(c.u-1,2.5)),c.v,1);go(S,c,snapT+560,cu(Math.min(c.u-.1,3.5)),c.v,1);return 0;}   /* blocks his corner */
        const G0=geo(k,spD(sp),a);runRoute(a,G0.P,G0.sit,tEnd);return 1;}
      const r=decoy0(a,tEnd);if(RT&&r)rtScaleRoute(a,0,tEnd);return r;};
    const decoy0=(a,tEnd)=>{const inw=a.v>0?-1:1;
      if(a===O.RB&&bz){go(S,a,460,cu(Math.min(-3.4,Qu+2.6)),bz.v*.55,1);return 0;}   /* the back steps up to meet the blitz */
      if(a===O.RB){if(R()<.45){go(S,a,430,cu(gun?-5.6:-5.2),side*2.4,1);return 0;}go(S,a,tEnd*.5,-1.5,-side*7);go(S,a,tEnd,rr(1,3.5),-side*rr(11,15));return 1;}
      if(a===O.TE){if(R()<.3){go(S,a,430,-1.9,a.v*.97,1);return 0;}go(S,a,tEnd*.55,5,a.v);go(S,a,tEnd,cu(rr(6,11)),a.v+inw*rr(-3,6));return 1;}
      if(a===O.W[2]){go(S,a,tEnd*.5,5.5,a.v);go(S,a,tEnd,cu(rr(8,14)),a.v+(R()<.5?inw*rr(6,12):-inw*rr(3,6)));return 1;}
      go(S,a,tEnd*.55,cu(9),a.v+inw*.6);go(S,a,tEnd,cu(rr(14,24)),a.v+inw*rr(0,5));return 1;};

    if(kind==='sack'||scr){
      /* (field engine) he beat his block at a moment of the play; he's on the quarterback about half a second later */
      const feTau=RT&&feR&&feR.wt&&feR.w>=0?snapT+(feR.wt+.45)*1000/FV_RTK:null;
      const feJ=feR?feR.w:-1;
      const skR=scr?null:bzSack&&bz?bz:feJ>=0&&feJ<3?D.DL[FE_SLOT[feJ]]:D.DL[R()<.6?(R()<.5?0:3):(R()<.5?1:2)],skId=kind==='sack'?(m.sk!=null?m.sk:dk('sk')):null,skB=skId!=null?D.DL.find(a=>(fvActPl(S,a)||{}).id===skId):null,
        sk=skR&&skB&&!bzSack?skB:skR;   /* (the lineman the game credits with the sack is the one who gets there, if he is on the line) */
      /* (real time) and never before the man who wins can actually get to the quarterback at his speed */
      const tReach=RT&&sk?snapT+260+Math.hypot(sk.u-Qu,(sk.v-Qv)*.95)/(fvTop(skP0||fvActPl(S,sk))*FV_RTK*.85)*1000:0;
      const tR=feTau?Math.max(tD+120,feTau,tReach):Math.max(tD+rr(380,620),tReach);
      others.concat(T0).forEach(a=>{const c=cover.get(a);if(decoy(a,tR+250)&&c&&c!==sk)shadow(c,a,tR+250,1.6,150);});
      D.S.forEach(a=>{if(a!==sk&&a!==bz)go(S,a,tR,cu(a.u+rr(2,4)),a.v*1.05,1);});
      if(bz&&(scr||bz!==sk))go(S,bz,480,cu(-2.2),bz.v*.55);
      if(scr){
        const n=isTD?toGoal+4.5:isSaf?-yl-2.5:playGain(p)??0,es0=sg();
        const vE=oob?(es0>0?FV_FW-1.7-by:1.7-by):pickOpenLane(Qu,Qv,n,tR,clamp(es0*rr(6,13),3-by,FV_FW-3-by),15,[...D.LB,D.N,...D.CB,...D.S]);
        const es=Math.sign(vE-Qv)||es0;
        const tE=tR+260,L=Math.hypot(n-Qu,vE*.5),tr=RT?180+L/(fvTop(fvPl(qbId))*FV_RTK*.93)*1000:Math.min(200+L*92,2100+L*10),te=tE+tr;   /* (real time) he runs at his own speed */
        O.OL.forEach((a,j)=>go(S,a,tR,cu(olU(j)-.7),a.v*.9,1));D.DL.forEach((a,j)=>{go(S,a,tR,cu(Qu+1.2+rr(0,.9)),a.v*.45);rally(S,a,tR,te,n,vE,.55,1);});
        go(S,O.QB,tR,Qu+.6,Qv);go(S,O.QB,tE,cu(Qu+1.1),es*3.2);
        if(L>3.5){const mf=L>14?.5:.74;go(S,O.QB,tE+tr*mf,cu(Qu+1.1+(n-(Qu+1.1))*mf),es*3.2+(vE-es*3.2)*(L>14?.58:.78)+(L>14?rr(-1.4,1.4):0));}
        go(S,O.QB,te,cu(n),vE,!isTD);
        held(S,snapT,tE,O.QB,{name:nm(qbId),mute:1});held(S,tE,te,O.QB,{name:nm(qbId),yd:[S.P0,dir]});
        const tk=isTD||oob?null:near(S,back7(tkId),n,vE,tR);
        [...D.LB,D.N,...D.CB,...D.S].forEach(a=>{if(a===tk){rally(S,a,tR,te,n+.55,vE+rr(-.35,.35),1,1);}else rally(S,a,tR+rr(0,120),te,n,vE,isTD?rr(.55,.85):rr(.4,.75),1);});
        if(tk)hit(S,te,tk);
        if(isTD){go(S,O.QB,te+300,cu(n+1.5),vE,1);party(te,O.QB);held(S,te,te+520,O.QB,{name:nm(qbId),gold:1});S.dur=te+520;}
        else{held(S,te,te+280,O.QB,{down:1});S.dur=te+280;}
        return S;
      }
      /* sack: one rusher comes free and gets home */
      const n=isSaf?-yl-2.5:playGain(p)??-rr(4,8);
      const sv=rr(-2.2,2.2),un=cu(Math.min(n,-1.5));
      O.OL.forEach((a,j)=>go(S,a,tR,cu(olU(j)-.9),a.v*.9,1));
      D.DL.forEach((a,j)=>{if(a!==sk){go(S,a,tR,cu(olU(j<2?j:j+1)+.55),a.v*.8+rr(-.6,.6),1);}});
      if(!D.DL.includes(sk))go(S,sk,430,1.2,sk.v*.6);
      go(S,sk,tD-60,cu(-1.4),(sk.v>0?1:-1)*Math.max(Math.abs(sk.v)*.9,7));go(S,sk,tR,un+.5,sv+(sk.v>0?.5:-.5),1);
      go(S,O.QB,tD+(tR-tD)*.55,cu(Qu+.9),Qv+(sk.v>0?-1.6:1.6));go(S,O.QB,tR,un,sv,1);
      held(S,snapT,tR,O.QB,{name:nm(qbId),mute:1});if(m.sf){hit(S,tR,sk);}else{held(S,tR,tR+400,O.QB,{down:1,name:nm(qbId),yd:[S.P0,dir]});hit(S,tR,sk);}
      D.LB.forEach(a=>{if(a!==sk&&a!==bz)go(S,a,tR,cu(a.u+rr(1,3)),a.v+rr(-2,2),1);});
      if(bz&&bz!==sk)go(S,bz,tR,cu(un+rr(.9,1.5)),sv+(bz.v>sv?1:-1)*rr(.6,1.2),1);
      if(m.sf){fumbleOut(O.QB,tR,un,sv,{lost:p.type==='fum'});return S;}
      S.dur=tR+400;return S;
    }

    /* the throw */
    const res=kind==='int'?'int':kind==='inc'?'inc':'c',n=res==='c'?(isTD?toGoal:isSaf?-yl-2:playGain(p)??0):0;
    const base=dp==='s'?rr(1.5,5):dp==='m'?rr(9,15):rr(21,33);
    let a0;
    if(res==='int'){
      const mr=/returned (\d+)/.exec(p.txt||''),ezI=/in the end zone/.test(p.txt||'');
      a0=scored?base:ezI?toGoal+rr(2,6):(Fabs-S.P0)*dir+(mr?+mr[1]:0);
      if(!isFinite(a0)||a0<1)a0=base;
    }else if(res==='inc')a0=base;
    else if(isTD)a0=(dp==='d'||toGoal<=13||toGoal-base<3)?toGoal+rr(2,6.5):base;
    else if(T0===O.RB&&dp==='s')a0=Math.min(n-.3,rr(-2,2));
    else if(dp==='d')a0=clamp(n-rr(0,6),Math.min(n,14),n);
    else a0=n<=0?n-.6:Math.min(base,Math.max(n-rr(.2,2.2),n*.55));
    a0=cu(Math.min(a0,toGoal+7));
    const inw=T0.v>0?-1:1,sv0=T0.v;
    let vc=T0===O.RB?-side*rr(9,15):T0===O.TE?(dp==='s'?sv0-inw*rr(1,4):sv0+inw*rr(3,11)):T0===O.W[2]?(dp==='s'?sv0+sg()*rr(2,6):dp==='m'?sv0+inw*rr(7,17):sv0+inw*rr(2,8))
      :(dp==='s'?sv0+inw*rr(1,6):dp==='m'?(R()<.5?sv0+inw*rr(6,12):sv0-inw*rr(0,1.5)):(R()<.55?sv0+inw*rr(0,3):sv0+inw*rr(8,14)));
    vc=clamp(vc,3-by,FV_FW-3-by);
    /* (the playbook) the man it goes to runs his called route; on a hurried throw (the ball comes out short of the
       concept) he runs the hot route instead. Only the depth comes from the result; the shape and where across the field
       it is caught come from the route */
    let tLegs=null;
    if(RTS&&res!=='int'){let k=spK(spec(T0));const cD=PCp?PCp.d:dp,hot=(cD==='d'&&dp!=='d')||(cD==='m'&&dp==='s');
      if(/block|fake|stalk/.test(k)||hot)k=T0===O.RB?'check':T0===O.TE||(T0===O.W[2]&&(fbOn||te2On))?(dp==='s'?'stick':'seam'):(dp==='s'?(R()<.5?'slant':'hitch'):'dig');
      if(T0===O.RB&&!/screen|swing|check|wheel|slant/.test(k))k='check';
      const G1=geo(k,a0,T0),last=G1.P[G1.P.length-1];vc=last[1];tLegs=G1.P.slice(0,-1);if(!tLegs.length)tLegs=[[Math.max(.5,a0*.5),T0.v]];}
    const tT=tD+(dp==='s'?rr(60,150):rr(130,260)),dist=Math.hypot(a0-Qu,(vc-Qv)*.6),tA=clamp(230+dist*17,280,980),tc=tT+tA,arcH=clamp(5+dist*.72,7,30);
    go(S,O.QB,tT,cu(Qu+.7),Qv+roS*.8);go(S,O.QB,tT+320,cu(Qu+1.4),Qv+roS*1.2,1);
    /* the target's route: stem, break, and be at the catch point when the ball is */
    if(RT&&res!=='int'&&tLegs){rtTargetRoute(T0,tLegs,tc,[a0,vc],dp==='d');}
    else if(RT&&res!=='int'){rtTargetRoute(T0,T0===O.RB?[[-3,vc*.45]]:dp==='s'?[[Math.max(a0*.6,.8),sv0+(vc-sv0)*.15]]:[[a0*.36,sv0+inw*.4],[a0*.82,sv0+(vc-sv0)*.3]],tc,[a0,vc],dp==='d');}
    else if(T0===O.RB){go(S,T0,tc*.45,cu(-3),vc*.45);}
    else if(dp==='s'){go(S,T0,tc*.5,cu(Math.max(a0*.6,.8)),sv0+(vc-sv0)*.15);}
    else{go(S,T0,tc*.34,cu(a0*.36),sv0+inw*.4);go(S,T0,tc*.72,cu(a0*.82),sv0+(vc-sv0)*.3);}
    const sep=res==='c'?rr(1.4,2.4):res==='inc'&&!m.drop?rr(.5,.9):rr(.9,1.6);
    const zDefs=[...D.CB,D.N,...D.LB,...D.S].filter(a=>a!==bz&&!S.bzX.includes(a)&&!(a===D.N&&D.N.u<2)),zoneOf=zone?pbZones(S,D,CVk,ts,by,maxU):null;
    const cv=zone?zDefs.slice().sort((x,y)=>{const A=zoneOf.get(x)||[x.u,x.v],B=zoneOf.get(y)||[y.u,y.v];return Math.hypot(A[0]-a0,A[1]-vc)-Math.hypot(B[0]-a0,B[1]-vc);})[0]:cover.get(T0);
    const busy=new Set([cv]);if(bz){busy.add(bz);go(S,bz,Math.min(460,tT*.65),cu(-2.2),bz.v*.55);go(S,bz,tT,cu(Math.min(-3.0,Qu+1.35)),Qv+(bz.v-Qv)*.38);go(S,bz,tT+260,cu(Qu+.45),Qv+(bz.v-Qv)*.25,1);}
    for(const x of S.bzX){busy.add(x);go(S,x,Math.min(480,tT*.65),cu(-2.0),x.v*.5);go(S,x,tT,cu(Math.min(-2.8,Qu+1.55)),Qv+(x.v-Qv)*.42);go(S,x,tT+260,cu(Qu+.6),Qv+(x.v-Qv)*.28,1);}
    if(S.simDrop){const sd=S.simDrop,se=S.simEnd;busy.add(sd);go(S,sd,snapT+120,sd.u+.2,sd.v);if(se){go(S,se,snapT+300,cu(se.u+.4),se.v*.6);go(S,se,tT,cu(4.5),se.v*.9,1);}}   /* sim pressure: he shows blitz and drops; the end drops into the flat */
    others.forEach(a=>{const c=cover.get(a);if(decoy(a,tc+200)&&!zone&&c&&c!==cv){shadow(c,a,tc+200,rr(1.4,2.4),150);busy.add(c);}});
    if(zone){/* zone: each man drops to his landmark at the snap (after his read), keeps his eyes on the quarterback and
         sits in his window; the one nearest the throw breaks on it */
      zDefs.forEach(a=>{if(a===cv||busy.has(a)||!zoneOf.has(a))return;const z=zoneOf.get(a),pl=fvActPl(S,a),t0=snapT+fvRead(pl)*1000/FV_RTK*.6,d=Math.hypot(z[0]-a.u,z[1]-a.v),v=fvTop(pl)*.72*FV_RTK/1000;
        go(S,a,t0,a.u,a.v);go(S,a,Math.min(tc+150,t0+d/v),z[0],z[1]);go(S,a,tc+200,z[0]+rr(-.6,.6),z[1]+rr(-.8,.8),1);busy.add(a);});
      if(cv){const z=zoneOf.get(cv)||[cv.u,cv.v],pl=fvActPl(S,cv),t0=snapT+fvRead(pl)*1000/FV_RTK*.6,v=fvTop(pl)*.72*FV_RTK/1000,d=Math.hypot(z[0]-cv.u,z[1]-cv.v);go(S,cv,t0,cv.u,cv.v);go(S,cv,Math.min(tT,t0+d/v),z[0],z[1]);}}
    const front=()=>{O.OL.forEach((a,j)=>go(S,a,tT,cu(olU(j)-.8),a.v*.9+roS*2.2,1));D.DL.forEach((a,j)=>go(S,a,tT+60,cu(olU(j<2?j:j+1)+.65),O.OL[j<2?j:j+1].v*.86+roS*2.2+rr(-.6,.6)));};
    if(scrn&&T0===O.RB&&res==='c'){/* the screen: the line sets, lets its men go by, and releases to the screen side to lead the back */
      const sd=Math.sign(vc)||side;S.screen=1;O.OL.forEach((a,j)=>{go(S,a,snapT+600,cu(olU(j)-.4),a.v*.95);go(S,a,tc+40,cu(a0+1.5+Math.abs(j-2)*.6),vc-sd*(2-j*.4)*1.1+sd*(j-2)*.4);});
      D.DL.forEach((a,j)=>{go(S,a,snapT+620,cu(olU(j<2?j:j+1)+.4),a.v*.9);go(S,a,tT,cu(Qu+1.2),Qv+(a.v-Qv)*.35);});}
    else front();
    const free=[D.LB[0],D.LB[1],...D.S].filter(a=>!busy.has(a));
    free.forEach(a=>{const dz=D.S.includes(a);go(S,a,tD,cu(a.u+(dz?rr(2.5,4.5):rr(1.5,3.5))),a.v*(dz?1.05:1)+rr(-1.5,1.5));go(S,a,tT+60,cu(a.u+(dz?rr(3,5):rr(2,4))),a.v+rr(-1,1));});
    const thr=(B,o2)=>{held(S,snapT,tT,O.QB,{name:nm(qbId),mute:1});air(S,tT,tc,null,B,arcH,'thr',{from:O.QB,...(o2||{})});};
    /* the quarterback's accuracy for this throw (short, medium or deep; on the run when it comes out of a rollout): how far off the receiver's body the ball is */
    const accA=(()=>{const q=fvPl(qbId);return q?av(q,m.ro?'tor':dp==='s'?'sac':dp==='m'?'mac':'dac'):75;})(),accMiss=clamp((86-accA)*.045,0,1.8);

    if(res==='c'){
      const yac=Math.max(0,n-a0),inEZ=isTD&&a0>=toGoal,endU=isTD?(inEZ?a0:toGoal+4.5):cu(n);
      const vePref=clamp(vc+sg()*rr(0,Math.min(9,1+yac*.55)),3-by,FV_FW-3-by);
      const ve=inEZ?vc:oob?(vc>0?FV_FW-1.7-by:1.7-by):yac>=2.5?pickOpenLane(a0,vc,endU,tc,vePref,Math.min(11,2.5+yac*.65),[...D.LB,D.N,...D.CB,...D.S]):vePref;
      let tr=yac<.8?170:Math.min(150+yac*95,2100+yac*10),te=tc+tr,rc=null;
      if(!isTD){const pT=fvActPl(S,T0);if(pT){tr+=clamp((76-av(pT,'cth'))*4,0,80);te=tc+tr;}}   /* (secure hands, then go) */
      go(S,T0,tc,a0,vc);
      if(RT&&!inEZ&&(yac>=.8||oob)){rc=rtCarry(S,T0,tc,a0,vc,endU,ve,{id:tgId,td:isTD,oob,tk:tkId,kind:'yac'});te=rc.te;tr=te-tc;if(isTD||oob)go(S,T0,te,endU,ve,!isTD);}
      else{
      if(yac>12)go(S,T0,tc+tr*.5,a0+yac*.5,(vc+ve)/2+rr(-2.5,2.5));
      {const tkP=fvPl(tkId),dB=RT&&!isTD&&!oob&&!inEZ&&tkP&&tkP.pos==='DL'&&Math.abs(playGain(p)||0)<=7?D.DL.find(a=>(fvActPl(S,a)||{}).id===tkId):null;
        if(dB){const pl=fvActPl(S,dB),q=rel(S,dB,tT+60),vm=Math.max(.001,fvTop(pl)*.9*FV_RTK/1000),arr=tT+60+fvRead(pl)*1000/FV_RTK*.3+Math.hypot(endU+.6-q[0],ve-q[1])/vm+40;if(arr>te){te=arr;tr=te-tc;}}}
      if(!inEZ)go(S,T0,te,endU,ve,!isTD);}
      if(isTD)go(S,T0,te+320,cu(endU+(inEZ?.8:1.6)),ve,1);
      /* (field engine) the catch point as the battle had it: a defender who read the throw quickly is in the receiver's hip
         pocket reaching for it; a slow read leaves him a step or two back. The ball is put on the receiver's far side from him,
         by as much as the quarterback's placement allows (a poor one drifts toward the defender) */
      const feC2=p.fe&&p.fe.c,fqC=feC2?1/(1+Math.exp(-1.7*feC2[0])):null,plc=feC2?1/(1+Math.exp(-1.7*feC2[1])):.5,sepC=fqC!=null?clamp(.45+fqC*1.25,.45,1.8):sep;
      if(cv)shadow(cv,T0,tc,sepC,RT?120:170);
      const cvV=cv?rel(S,cv,tc)[1]:vc-1,away=Math.sign(vc-cvV)||1,vb=clamp(vc+away*(plc*.75-.2),3-by,FV_FW-3-by);
      {const mU=rr(-1,1)*accMiss*.9,mV=rr(-1,1)*accMiss;thr([S.X(cu(a0+mU)),S.Y(clamp((RT?vb:vc)+mV,2-by,FV_FW-2-by))]);}
      if(RT&&cv&&sepC<1.05){/* he gets there with it: a reach at the ball as it arrives */(S.mv=S.mv||[]).push({kind:'lift',a:cv,t0:tc-90,t1:tc+110,h:3.2});}
      const lungeMiss=RT&&cv&&sepC<1.05&&yac>=3;
      held(S,tc,te,T0,{name:nm(tgId),yd:[S.P0,dir]});
      {const pT=fvActPl(S,T0),ct=pT?av(pT,'cth')*.55+av(pT,'cit')*.45:75,amp=clamp((76-ct)*.022,0,.9)*(cv?1:.6);   /* hands and catching in traffic: a catch that is not clean has the ball juggled */
        if(amp>.12&&R()<clamp((76-ct)*.03+.15,.1,.9))(S.bobble=S.bobble||[]).push({a:T0,t0:tc,t1:tc+260,amp});}
      const cTk=fvCastBody(S,tkId),tkP0=fvPl(tkId),dlTk=tkP0&&tkP0.pos==='DL'&&Math.abs(playGain(p)||0)<=7?D.DL.find(a=>(fvActPl(S,a)||{}).id===tkId):null,   /* (a lineman who brings down a man after a short catch is on the line; after a long one the name goes with the back-seven man who made the stop) */
        tk=isTD||oob?null:dlTk||(defs.includes(cTk)?cTk:near(S,back7(tkId),endU,ve,tc));if(tk&&tkId!=null)tk.plId=tkId;
      if(lungeMiss&&cv!==tk)(S.mv=S.mv||[]).push({kind:'down',a:cv,t0:tc+140,t1:tc+700});   /* ...the receiver comes away with it and goes: he lunged and missed */
      [...D.LB,D.N,...D.CB,...D.S].forEach(a=>{const t0=Math.max(tT+80,a.k[a.k.length-1].t);
        if(a===tk)rally(S,a,t0,rc?rc.tc:te,rc?rc.uC+.55:endU+.6,ve+rr(-.4,.4),1,rc?0:1);
        else rally(S,a,t0+rr(0,90),te,endU,ve,isTD?rr(.45,.8):a===cv?rr(.75,.94):rr(.35,.7),1);});
      let dlT=null;D.DL.forEach(a=>{if(a!==tk){rally(S,a,tT+60,te,endU,ve,.12,1);return;}const pl=fvActPl(S,a),t0=tT+60+fvRead(pl)*1000/FV_RTK*.3,q=rel(S,a,t0),tgU=rc?rc.uC+.55:endU+.6,tgV=ve+rr(-.4,.4),vm=Math.max(.001,fvTop(pl)*.9*FV_RTK/1000),tA=t0+Math.hypot(tgU-q[0],tgV-q[1])/vm,tE=Math.max(tA,rc?rc.tc:te);a.k=a.k.filter((k,j)=>!j||k.t<t0-8);go(S,a,t0,q[0],q[1]);go(S,a,t0+(tE-t0)*.5,q[0]+(tgU-q[0])*.55,q[1]+(tgV-q[1])*.55);go(S,a,tE,tgU,tgV,1);dlT=tE;});if(dlT!=null&&dlT>(rc?rc.tc:te)+5){/* (the lineman gets there when he gets there: the receiver is held up where he is stopped until then) */const hs=S.ball.filter(b=>b.k==='h'&&b.a===T0&&!b.down).pop();if(dlT>te){if(hs)hs.t1=dlT;te=dlT;}if(rc)rc.tc=Math.min(dlT,te);}
      others.forEach(a=>{if(a.k.length>2){const q=rel(S,a,tc+200);go(S,a,Math.max(te,tc+420),q[0]+1,q[1],1);}});
      if(tk&&rc){const sd=rr(-.6,.6);go(S,tk,te,cu(endU+.45),ve+sd,1);go(S,T0,te,endU,ve+sd*.6,1);hit(S,rc.tc,tk);if(yac>=9&&R()<.3)rtMiss(S,rc,[...D.LB,D.N,...D.CB,...D.S].filter(a=>a!==tk));}
      else if(tk)hit(S,te,tk);
      if(isTD){party(te,T0);held(S,te,te+520,T0,{name:nm(tgId),gold:1});S.dur=te+520;}
      else if(m.fc){fumbleOut(T0,te,endU,ve,{lost:p.type==='fum'});return S;}
      else{held(S,te,te+280,T0,{down:1});S.dur=te+280;}
      return S;
    }
    if(res==='inc'){
      const off=!m.drop&&!m.pbu,bu=off?a0+rr(1.2,3.2)*clamp(1+(80-accA)*.014,.7,1.6):a0,bv=off?vc+sg()*rr(1.5,3):vc;
      go(S,T0,tc,a0,vc);go(S,T0,tc+380,cu(a0+rr(.6,1.8)),vc+rr(-1,1),1);
      if(cv){shadow(cv,T0,tc,sep,150);go(S,cv,tc+380,cu(a0+rr(.3,1.4)),vc+rr(-1.2,1.2),1);}
      thr([S.X(cu(bu)),S.Y(bv)]);(S.anch=S.anch||[]).push([T0,tc]);if(cv&&m.pbu)S.anch.push([cv,tc]);
      const b1=[S.X(cu(bu)),S.Y(bv)];let b2=[S.X(cu(bu+(m.pbu?rr(-1,1.5):rr(1.5,3.5)))),S.Y(bv+(m.pbu?sg()*rr(2.5,4.5):rr(-1.2,1.2)))];
      if(m.pbu&&cv){/* the swat: the ball pops off his hand, away from him */const cq=rel(S,cv,tc),ux=a0-cq[0],uy=vc-cq[1],un=Math.hypot(ux,uy)||1,dd2=rr(2,4);b2=[S.X(cu(a0+ux/un*dd2)),S.Y(clamp(vc+uy/un*dd2+rr(-.8,.8),2-by,FV_FW-2-by))];
        if(RT)(S.mv=S.mv||[]).push({kind:'lift',a:cv,t0:tc-110,t1:tc+140,h:4.2});}
      air(S,tc,tc+340,b1,b2,m.pbu?7:4,'boot',{fade:1});
      if(m.pbu&&cv)hit(S,tc,cv);
      free.forEach(a=>rally(S,a,tT+80,tc+300,a0,vc,.4,1));
      others.forEach(a=>{if(a.k.length>2){const q=rel(S,a,tc+200);go(S,a,tc+480,q[0]+.8,q[1],1);}});
      S.dur=tc+520;return S;
    }
    /* intercepted: a defender is where the ball comes down, then brings it back */
    const iId=m.int!=null?m.int:dk('dI');let exact=iId?[...D.DL,...D.LB,...D.CB,D.N,...D.S].find(a=>a&&(fvActPl(S,a)||{}).id===iId):null;
    if(exact&&RT&&!S.cast){const reachT=a=>{const pl=fvActPl(S,a);if(!pl)return 1e9;const q=rel(S,a,tT),vm=fvTop(pl)*FV_RTK/1000*.9;return tT+60+Math.hypot(a0-q[0],vc-q[1])/vm;};
      if(reachT(exact)>tc+40){const named=new Set([...Object.values(m).filter(v=>typeof v==='number'),...(p.d||[]).map(e=>e[0])]);
        const alt=[...D.CB,...D.S,D.N,...D.LB].filter(a=>a&&a!==exact&&!named.has((fvActPl(S,a)||{}).id)&&reachT(a)<=tc+40&&fvSwapOK(S,exact,a)).sort((x,y)=>reachT(x)-reachT(y))[0];
        if(alt){const pa=fvActPl(S,exact),pb=fvActPl(S,alt);exact.pl=pb;alt.pl=pa;delete exact.plId;delete alt.plId;exact=alt;}}}
    /* the ball goes where the man who picks it off can get to (a throw that sails to him), never a defender flying faster than he can run to it */
    if(exact&&RT){const pl=fvActPl(S,exact);if(pl){const q=rel(S,exact,tT),vm=fvTop(pl)*FV_RTK/1000*.9,r=Math.max(0,tc+40-tT-60)*vm*.97;
      if(Math.hypot(a0-q[0],vc-q[1])>r){const ezI2=/in the end zone/.test(p.txt||'');
        if(scored){const d=Math.hypot(a0-q[0],vc-q[1]);a0=cu(q[0]+(a0-q[0])*r/d);}else if(ezI2)a0=clamp(q[0],toGoal+.8,toGoal+9.2);
        const du=a0-q[0],lat=Math.sqrt(Math.max(0,r*r-du*du)),sv=Math.sign(vc-q[1])||1;vc=clamp(q[1]+sv*Math.min(Math.abs(vc-q[1]),lat),3-by,FV_FW-3-by);S.intMove=1;}}}
    const it=exact||(cv&&(!iId||iId===m.cv)?cv:near(S,grp(D,iId).filter(a=>!D.DL.includes(a)),a0,vc,0)||cv||D.S[0]);
    if(!S.cast&&iId&&!exact&&fvPl(iId)&&!D.DL.includes(it))it.pl=fvPl(iId);/* the sim's interceptor isn't on the depth-chart eleven: the man in his spot plays him */
    {let tu=cu(a0-1.3),tv=vc+rr(-1.4,1.4);const pl=fvActPl(S,T0);if(pl&&S.intMove){const tL=T0.k[T0.k.length-1].t,q=rel(S,T0,tL),rT=Math.max(0,tc-tL)*fvTop(pl)*FV_RTK/1000*.92,d=Math.hypot(tu-q[0],tv-q[1]);
      if(d>rT&&d>0){tu=q[0]+(tu-q[0])*rT/d;tv=q[1]+(tv-q[1])*rT/d;}}go(S,T0,tc,tu,tv);}   /* (the man it was meant for gets as close as he can) */
    if(cv&&cv!==it)shadow(cv,T0,tc,1.2,150);
    const t0i=Math.max(tT-250,it.k[it.k.length-1].t);rally(S,it,t0i,tc,a0,vc,1);
    thr([S.X(a0),S.Y(vc)]);
    const tbI=/touchback/.test(p.txt||'');
    const uE=scored?-yl-4:tbI?a0:(Fabs-S.P0)*dir,ret=Math.max(0,a0-uE);
    if(ret<1.5){go(S,it,tc+300,a0-.6,vc,1);held(S,tc,tc+650,it,{name:nm(iId),gold:1});hit(S,tc,it);
      go(S,T0,tc+300,cu(a0-.4),vc+.8,1);stopAll(tc+420,[...offs,...defs]);S.dur=tc+650;S.leadEnd=[tc,0];return S;}
    const itPl=fvActPl(S,it),vIt=Math.max(.005,(itPl?fvTop(itPl)*retMul(itPl):9.2)*FV_RTK/1000*.94),turnT=170/FV_RTK;
    const trOf=v=>RT?turnT+Math.hypot(ret,v-vc)/vIt:Math.min(240+ret*88,2400+ret*9);
    const chase=[T0,...others,O.QB,...O.OL].filter(Boolean);
    const reach=(a,u,v,early)=>{const t1=early?Math.max(tT+60,tc-140):tc+rr(30,90),q=rel(S,a,t1),pl=fvActPl(S,a),vm=Math.max(.001,fvTop(pl)*FV_RTK/1000*.94),rd=early?20:fvRead(pl)*1000/FV_RTK*.38;return {a,t0:t1,t:t1+rd+Math.hypot(u-q[0],v-q[1])/vm,q};};
    const lo=3.5-by,hi=FV_FW-3.5-by;
    const laneClear=(v,lim)=>{let mc=99;for(const a of chase){const q=rel(S,a,tc);const du=a0-q[0];if(du<-1||du>ret*.82)continue;const frac=clamp(du/Math.max(1,ret),0,1),lv=vc+(v-vc)*frac,d=Math.abs(q[1]-lv);if(d<mc)mc=d;}return Math.min(mc,lim);};
    let vE=clamp(vc,lo,hi),te=tc+trOf(vE),tk=null,oobR=false,earlyBreak=false;
    if(scored){
      /* pick-six: scan north-south lanes and sprint straight into the most open grass toward the end zone */
      const maxLat=Math.min(18,ret*.5+4),lanes=[];
      for(let i=0;i<=12;i++){const v=lo+(hi-lo)*i/12;if(Math.abs(v-vc)<=maxLat)lanes.push(v);}
      if(!lanes.length)lanes.push(clamp(vc,lo,hi));
      let bestV=lanes[0],bestS=-1e9;
      for(const v of lanes){const trv=trOf(v),nearT=Math.min(...chase.map(a=>reach(a,uE,v,false).t-tc));const sc2=laneClear(v,12)*1.6+Math.min(nearT/trv,2.5)*4-.12*Math.abs(v-vc);if(sc2>bestS){bestS=sc2;bestV=v;}}
      vE=bestV;te=tc+trOf(vE);
    }else if(chase.length){
      /* he runs north-south at full speed into open grass, never slowing down to wait for a distant tackler and never
         running out of bounds uncontested. Whoever can genuinely close on him at full speed makes the tackle */
      const who=m.ti!=null?chase.find(a=>{const q=fvActPl(S,a);return q&&q.id===m.ti;}):null;
      const maxLat=Math.max(4.5,Math.min(13,ret*.58));
      const lanes=[];for(let i=0;i<=12;i++){const v=lo+(hi-lo)*i/12;if(Math.abs(v-vc)<=maxLat)lanes.push(v);}
      if(!lanes.length)lanes.push(clamp(vc,lo,hi));
      const opts=lanes.map(v=>{
        const trv=trOf(v),fAll=chase.map(a=>reach(a,uE,v,false)).sort((x,y)=>x.t-y.t)[0],fWho=who?reach(who,uE,v,false):null;
        const fitAll=fAll.t<=tc+trv*1.14+70,fitWho=!!(fWho&&fWho.t<=tc+trv*1.14+70);
        const f=fitWho?fWho:fAll,fit=fitWho||fitAll,clr=laneClear(v,10);
        const score=(fit?100:0)+(fitWho?12:0)+clr*2.2-(f.t-tc)/Math.max(1,trv)*18-.18*Math.abs(v-vc);
        return {v,trv,f,fit,score};
      });
      const b=opts.sort((x,y)=>y.score-x.score)[0];
      vE=b.v;tk=b.f.a;
      if(b.fit){te=tc+Math.min(b.trv*1.12,Math.max(b.trv*.96,b.f.t-tc+rr(10,45)));}
      else{/* nobody from a post-catch start can catch him in-bounds without slowing him: let the closest chaser read the throw early */
        const fE=chase.map(a=>reach(a,uE,vE,true)).sort((x,y)=>x.t-y.t)[0];
        tk=fE.a;earlyBreak=true;te=tc+Math.min(b.trv*1.14,Math.max(b.trv,fE.t-tc+25));
      }
      /* only step out of bounds if ALREADY right by the sideline with the tackler closing on his inside hip */
      const nearSide=Math.min(vE+by,FV_FW-(vE+by))<4.2&&ret>=7&&Math.abs((vE+by)-(vc+by))<6;
      if(nearSide&&R()<.35){const side=vE+by>FV_FW/2?1:-1;vE=side>0?FV_FW-by+.4:-by-.4;oobR=true;S.oobRet=1;}
    }
    const trE=te-tc;
    /* everyone starts his chase from where his own route has him at the interception: whatever he was still scripted to do
       afterward is dropped, so each man runs from where he really is */
    [...chase,...defs].forEach(a=>{if(a===it||!a.k||!a.k.length)return;const tcut=(earlyBreak&&a===tk)?Math.max(tT+50,tc-140):tc+rr(30,100),q=fvAt(a.k,tcut);a.k=a.k.filter(k=>k.t<tcut-8);a.k.push({t:tcut,x:q[0],y:q[1],s:0});});
    if(ret>10)go(S,it,tc+trE*.5,a0-ret*.5,vc+(vE-vc)*.62+rr(-.8,.8),0);
    go(S,it,te,uE,vE,0);   /* hit the tackle or goal line at full stride — never brake before contact */
    held(S,tc,te,it,{name:nm(iId),gold:1,yd:[S.X(a0),-dir]});
    chase.forEach(a=>{const t0=Math.max((earlyBreak&&a===tk)?tT+50:tc+rr(30,120),a.k[a.k.length-1].t);if(a===tk)rally(S,a,t0,te,uE-.6,oobR?clamp(vE,-by+.4,FV_FW-by-.4):vE+rr(-.3,.3),1,1);else rally(S,a,t0,te,uE,vE,scored?rr(.45,.75):rr(.35,.72),1);});
    defs.forEach(a=>{if(a!==it){const t0=Math.max(tc+rr(60,180),a.k[a.k.length-1].t);rally(S,a,t0,te,uE+3,vE,rr(.25,.55),1);}});
    if(tk&&!oobR)hit(S,te,tk);
    if(scored){go(S,it,te+300,uE-1.4,vE,1);held(S,te,te+520,it,{name:nm(iId),gold:1});S.dur=te+520;}
    else{go(S,it,te+220,cu(uE-.7),vE,1);held(S,te,te+320,it,{down:1});S.dur=te+320;}
    S.leadEnd=[tc,0];return S;
  }

  /* ----- runs (and fumbles) ----- */
  {
    const fum=kind==='fum',n=isTD?toGoal+4.5:isSaf?-yl-2.5:fum?(/touchback/.test(p.txt||'')?toGoal+2:m.fa!=null?m.fa-yl:(100-post[1])-yl):playGain(p)??0,big=n>=13||m.brk;
    const car=isQ?O.QB:O.RB,x0=R();if(ruId!=null)car.plId=ruId;
    /* (the playbook) the scheme sets where it hits and the backfield action that gets it there: inside zone at a guard,
       the stretch and outside zone outside the tight end, power off tackle behind a pulling guard, counter with a jab step
       the other way and two pullers, a trap inside, a draw out of a pass set, a toss pitched wide, a sweep behind both
       guards, a dive straight ahead behind the fullback, the read option's mesh, the sneak */
    const rc=PCF&&PB_RUN[PCF.c]?PCF.c:null,RCd=rc?PB_RUN[rc]:null,F=FV_OL;
    const vg=rc?(rc==='iz'?(big&&R()<.4?-side*F*.6:side*F*(R()<.6?.5:1.5)):rc==='oz'||rc==='str'?side*rr(3.1,4.1)*F:rc==='pow'?side*F*rr(1.9,2.6):rc==='ctr'?side*F*rr(1.6,2.4):rc==='trp'?side*F*rr(.3,.9):
      rc==='drw'||rc==='qdr'?side*F*rr(0,.8):rc==='tos'||rc==='swp'?side*rr(13,17):rc==='div'?side*F*rr(.2,.6):rc==='snk'?side*rr(0,1.2):rc==='rop'?(isQ?side*rr(9,14):side*F*rr(.5,1.5)):side*F)
      :side*(big?(x0<.55?rr(13,17):x0<.85?FV_OL*2.6:FV_OL*.5):(x0<.45?FV_OL*.5:x0<.8?FV_OL*2.6:rr(12,16)));
    const wide=Math.abs(vg)>11,th=rc?({iz:gun?430:480,oz:470,str:470,pow:520,ctr:580,trp:400,drw:780,tos:540,swp:480,div:330,rop:560,qdr:650,snk:120}[rc]||480):isQ?(gun?330:260):gun?430:480,loss=n<=0;
    snapB(snapT,O.QB);
    if(rc){S.noFake=rc==='drw'||rc==='snk'||rc==='qdr'||rc==='tos';
      if(isQ){if(rc==='snk'){go(S,O.QB,th,cu(-1.3),side*.3);go(S,O.RB,th+260,cu(-4),side*1.2,1);}
        else if(rc==='qdr'){go(S,O.QB,420,cu(gun?-6.4:-5.4),0);go(S,O.QB,th,cu(gun?-5.8:-4.9),side*.4);go(S,O.RB,420,cu(-4.2),O.RB.v*.6,1);}   /* sells the pass, then takes off */
        else{/* the option keep: the back crosses his face, the quarterback rides him through the mesh reading the end, pulls it and goes the other way */
          go(S,O.RB,th-120,cu(gun?-4.6:-4.2),-side*.5);go(S,O.RB,th+380,cu(-.6),-side*4.5,1);go(S,O.QB,th-60,cu(gun?-5:-3),-side*.2);go(S,O.QB,th,cu(gun?-4.8:-3),side*.6);S.opt=[snapT+150,th];}}
      else if(rc==='ctr'){go(S,O.RB,th*.45,cu(gun?-5.6:-6.3),O.RB.v-side*1.9);go(S,O.RB,th,cu(-4.1),side*.8);go(S,O.QB,th*.45,cu(gun?-5.2:-3),-side*.5);go(S,O.QB,th,cu(gun?-4.8:-3.4),side*.4);}
      else if(rc==='drw'){go(S,O.QB,520,cu(gun?-6.6:-5.8),0);go(S,O.RB,520,cu(gun?-5.4:-5),O.RB.v*.5);go(S,O.RB,th,cu(gun?-5.1:-4.7),side*.3);go(S,O.QB,th,cu(gun?-6.4:-5.6),side*.2);go(S,O.QB,th+420,cu(gun?-6.8:-6),-side*1.2,1);}
      else if(rc==='tos'){go(S,O.QB,300,cu(gun?-4.8:-2.6),side*.5);go(S,O.QB,th+300,cu(gun?-5.4:-3.4),side*1.4,1);go(S,O.RB,th,cu(-5.2),side*4.6);}
      else if(rc==='swp'){go(S,O.RB,th,cu(-4.8),side*3);go(S,O.QB,th,cu(gun?-4.7:-3.4),side*1.2);}
      else if(rc==='oz'||rc==='str'){go(S,O.RB,th,cu(-4.6),side*2.1);go(S,O.QB,th,cu(gun?-4.8:-3.3),side*1);}
      else if(rc==='div'){go(S,O.RB,th,cu(-3.3),side*.3);go(S,O.QB,th,cu(-2.6),side*.4);}
      else if(rc==='rop'){go(S,O.RB,th,cu(gun?-4.6:-4.2),side*.8);go(S,O.QB,th,cu(gun?-5:-3),side*.2);S.opt=[snapT+150,th];}
      else{go(S,O.RB,th,cu(gun?-4.6:-4.1),side*(gun?.9:.8));go(S,O.QB,th,cu(gun?-4.7:-3.3),side*(gun?.2:.5));}
      if(!isQ&&rc==='rop')go(S,O.QB,th+560,cu(-3.6),-side*7.5,1);   /* he carries out the keep fake */
      else if(!isQ&&rc!=='drw'&&rc!=='tos')go(S,O.QB,th+520,cu(-5.6),-side*2.6,1);}
    else if(isQ){go(S,O.RB,th,cu(gun?-4.6:-4),-side*1.6);go(S,O.RB,th+500,cu(-1),-side*6,1);go(S,O.QB,th,cu(gun?-4.4:-2.6),side*.7);}
    else{go(S,O.RB,th,cu(gun?-4.6:-4.1),side*(gun?.9:.8));go(S,O.QB,th,cu(gun?-4.7:-3.3),side*(gun?.2:.5));go(S,O.QB,th+520,cu(-5.6),-side*2.6,1);}
    const tH=RT?th+Math.max(wide?520:330,(()=>{const q=rel(S,car,th);return Math.hypot(.4-q[0],vg-q[1])/(16*clamp(.85+(fvAcc(ruP)-12.5)*.04+(fvTop(ruP)-9.7)*.04,.6,1.25))*1000;})()   /* to the line: a quick starter gets there first */):th+(wide?520:330),ub=loss?.15:rr(1.3,2.3),sh=wide?2.2:.6;
    const vEndPref=clamp(m.brk?side*rr(13,20):vg+side*rr(-2.5,5)*Math.min(1,n/8),3-by,FV_FW-3-by);
    const vEnd=oob?(side>0?FV_FW-1.7-by:1.7-by):loss?vg*.7:n>=3?pickOpenLane(.4,vg,n,tH,vEndPref,Math.min(10,2.5+n*.55),[...D.LB,D.N,...D.CB,...D.S]):vEndPref;
    let te,rr0=null;
    if(loss){const q0=rel(S,car,th),duL=cu(n)-q0[0],dvL=vEnd-q0[1];te=th+Math.max(280+Math.abs(n)*42,RT?Math.hypot(duL,dvL*.95)/(fvTop(ruP)*FV_RTK*.88)*1000+90:0);
      if(te-th>160)go(S,car,th+(te-th)*.72,cu(q0[0]+duL*.78),q0[1]+dvL*.78,0);
      go(S,car,te,cu(n),vEnd,1);}   /* (real time) hits the hole at full speed instead of easing into a TFL */
    else if(RT){go(S,car,tH,.4,vg);rr0=rtCarry(S,car,tH,.4,vg,n,vEnd,{id:ruId,td:isTD,oob,tk:tkId,kind:'run',rc,side,big:big});te=rr0.te;if(isTD||oob)go(S,car,te,cu(n),vEnd,!isTD);}
    else{
      const L=Math.hypot(n-.4,(vEnd-vg)*.5),tr=Math.min(150+L*95,2100+L*10);te=tH+tr;
      go(S,car,tH,.4,vg);
      if(n>12)go(S,car,tH+tr*.45,n*.45,vg+(vEnd-vg)*.6+rr(-2,2));
      go(S,car,te,cu(n),vEnd,!isTD);
    }
    /* the blocking: zone steps (the whole line moves with the play, more on the stretch), down blocks on gap schemes with
       the pullers leading through the hole, a pass set on the draw; the fullback leads, a second tight end blocks down */
    const pullers=new Set();
    if(RCd&&RCd.pull&&!isQ){const bsG=O.OL[side>0?1:3],bsT=O.OL[side>0?0:4],psG=O.OL[side>0?3:1];
      const pull=(a,uTo,vTo,lead)=>{pullers.add(a);go(S,a,snapT+170,cu(a.u-1.1),a.v);go(S,a,Math.max(snapT+260,tH-90),cu(-1.4),vTo-side*1.5);go(S,a,tH+(lead?170:70),cu(uTo),vTo);if(te>tH+400)go(S,a,te,cu(uTo+rr(.4,1.2)),vTo+rr(-.6,.6),1);};
      if(rc==='pow')pull(bsG,1.5,vg+side*.4,1);else if(rc==='ctr'){pull(bsG,.9,vg+side*2.2,0);pull(bsT,1.7,vg-side*.3,1);}else if(rc==='trp')pull(bsG,.7,side*F*1.1,0);else if(rc==='swp'){pull(bsG,1.3,vg-side*2.4,1);pull(psG,1.7,vg+side*1.1,1);}}
    const zs=rc==='oz'||rc==='str'||rc==='tos'?1.7:rc==='iz'||rc==='rop'||rc==='swp'?.8:-.55;
    O.OL.forEach(a=>{if(pullers.has(a))return;
      if(rc==='drw'||rc==='qdr'){go(S,a,snapT+380,cu(-1.7-Math.abs(a.v)*.04),a.v*.95);go(S,a,tH+60,cu(ub*.7),a.v+side*.3);if(te>tH+260)go(S,a,te,cu(ub+rr(.3,1)),a.v+rr(-.5,.5),1);return;}
      const v=rc?a.v+side*zs+(zs>0?(a.v<vg?-1:1)*.4:0):a.v+side*sh+(a.v<vg?-1:1)*.9;go(S,a,tH,cu(ub+rr(-.3,.3)),v);if(te>tH+260)go(S,a,te,cu(ub+rr(.5,1.4)),v+rr(-.5,.5),1);});
    if(rc==='tos'){S.pitch=[300,th];}
    const endU=cu(n),tfl=m.tfl!=null?m.tfl:null;
    let pool=isTD||oob?[]:(tfl!=null?grp(D,tfl):fum?grp(D,m.ff):grp(D,tkId));if(!pool.length&&!isTD&&!oob)pool=[...D.LB,...D.S,D.N];
    const tkc=fum?(m.ff!=null?m.ff:null):tfl!=null?tfl:tkId,cTk=tkc!=null?fvCastBody(S,tkc):null,tk=pool.length?(defs.includes(cTk)?cTk:near(S,pool,endU,vEnd,0)):null;if(tk&&tkc!=null)tk.plId=tkc;   /* (a tackle for loss is the credited man's too) */
    D.DL.forEach((a,j)=>{if(a===tk&&loss)return;const ol=O.OL[j<2?j:j+1],v=ol.v+side*sh+(ol.v<vg?-1:1)*.9+rr(-.4,.4);go(S,a,tH,cu(ub+1.45),v);});
    go(S,O.TE,tH,cu(loss?.4:1.9),O.TE.v+(rc==='pow'||rc==='ctr'||rc==='div'?-side*.9:rc==='oz'||rc==='str'||rc==='tos'?side*1.6:side*.8),1);
    [0,1,2].forEach(j=>{const w=O.W[j];
      if(j===2&&PCF&&fbOn){if(isQ){go(S,w,th,cu(-2.4),-side*2,1);return;}go(S,w,Math.max(snapT+200,tH-110),cu(1.2),vg-side*.4);go(S,w,tH+260,cu(2.6),vg+side*.5,1);return;}   /* the fullback leads through the hole */
      if((j===2&&PCF&&te2On)||(j===1&&PCF&&w1in)){go(S,w,tH,cu(loss?.4:1.8),w.v-side*.8,1);return;}   /* a second tight end blocks down */
      const c=j<2?D.CB[j]:D.N,cq=c.u;go(S,w,620,cu(Math.min(4.2,cq-1.1)),w.v,1);go(S,c,660,cu(Math.max(Math.min(4.2,cq-1.1)+1.15,1.6)),w.v+(j===2?.4:0));});
    if(S.opt&&isQ){/* the read: the end on the keep side crashes down on the back, and the quarterback pulls it and goes around him */const de=D.DL[vg>0?3:0];if(de&&de!==tk){go(S,de,th-40,cu(-1.4),de.v*.45);}}
    D.LB.forEach((a,j)=>{go(S,a,240,a.u-.3,a.v);if(a!==tk){const fu=cu(Math.min(n,2.4)+.9),fv=vg+(j?1:-1)*rr(1,2.6);go(S,a,RT?Math.max(tH+110,240+Math.hypot(fu-a.u,fv-a.v)*55):tH+110,fu,fv);if(te>tH+320)rally(S,a,tH+110,te,endU,vEnd,n>7?rr(.4,.7):rr(.6,.85),1);}});
    D.S.forEach(a=>{go(S,a,380,cu(a.u+.8),a.v);if(a!==tk)rally(S,a,380,te,endU,vEnd,isTD?rr(.5,.8):n>=8?rr(.6,.85):rr(.3,.5),1);});
    [D.N,...D.CB].forEach(a=>{if(a!==tk&&n>=9)rally(S,a,Math.max(700,tH),te,endU,vEnd,rr(.35,.7),1);});
    D.DL.forEach(a=>{if(a!==tk&&te>tH+200)rally(S,a,tH,te,endU,vEnd,loss?.5:.3,1);});
    if(RT&&rr0){const t0=Math.min(rr0.tc-120,Math.max(D.DL.includes(tk)?tH-80:300,tk?tk.k[tk.k.length-1].t:0));
      if(!isTD&&!oob)rtTackle(S,tk,car,rr0,n,vEnd,t0,[...D.DL,...D.LB],n<=2.5);
      if(m.brk||(n>=8&&R()<clamp(((ruP?av(ruP,'elu'):60)-55)/110,.05,.4)))rtMiss(S,rr0,[...D.LB,...D.S,D.N].filter(a=>a!==tk));}
    else if(tk){const t0=Math.min(te-120,Math.max(D.DL.includes(tk)?(loss?200:tH-80):300,tk.k[tk.k.length-1].t));rally(S,tk,t0,te,endU+.6,vEnd+rr(-.4,.4),1,1);hit(S,te,tk);}
    if(S.pitch){held(S,snapT,S.pitch[0],O.QB,{quiet:1});air(S,S.pitch[0],th,null,null,4,'pitch',{from:O.QB,to:car});}   /* the pitch: the ball in the air to the back going wide */
    else held(S,snapT,th,O.QB,isQ?{name:nm(ruId),mute:1}:{quiet:1});
    held(S,th,te,car,{name:nm(ruId),yd:[S.P0,dir]});S.rc={c:rc,side,vg,tH,te,tk,pullers:[...pullers],isQ};
    if(fum){fumbleOut(car,te,endU,vEnd,{lost:true});return S;
    }else if(isTD){go(S,car,te+320,cu(n+1.4),vEnd,1);party(te,car);held(S,te,te+520,car,{name:nm(ruId),gold:1});S.dur=te+520;}
    else if(m.ff!=null&&!oob){fumbleOut(car,te,endU,vEnd,{lost:false,self:1});return S;}   /* (he fumbles it and his own team gets it back) */
    else{held(S,te,te+280,car,{down:1});S.dur=te+280;}
    return S;
  }
}

