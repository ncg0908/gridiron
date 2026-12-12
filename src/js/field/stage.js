/* ---- the stage: one canvas, one clock ---- */
function fvColors(g){
  const A=T(g.a),H=T(g.h),dk='#18212B';
  const lift=c=>{let f=c;for(let k=0;k<4&&lumOf(f)<.035;k++)f=shade(f,1.35);return f;};
  /* the two sides must read as two sides at a glance, on the turf: each team may wear its primary or its secondary color, and the
     pair with the most distance between them (and from the grass) is the one drawn. A team keeps its primary unless it has to give it up */
  const rgb=c=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(c||'').trim());if(!m){const t=/rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)/.exec(String(c));return t?[+t[1],+t[2],+t[3]]:[128,128,128];}const n=parseInt(m[1],16);return [n>>16&255,n>>8&255,n&255];};
  const lab=c=>{let [r,g2,b]=rgb(c).map(v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);});const X=(r*.4124+g2*.3576+b*.1805)/.95047,Y=(r*.2126+g2*.7152+b*.0722),Z=(r*.0193+g2*.1192+b*.9505)/1.08883,f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;return [116*f(Y)-16,500*(f(X)-f(Y)),200*(f(Y)-f(Z))];};
  const dE=(p,q)=>{const x=lab(p),y=lab(q);return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);};
  const opts=T0=>{const o=[{c:lift(T0.color),pen:0}];if(T0.c2)o.push({c:lift(T0.c2),pen:(T0.id===G.user?24:7)+(dE(T0.c2,'#FFFFFF')<=22?4:0)});return o;};
  const TURF='#2F7D4B';
  let best=null;for(const a of opts(A))for(const h of opts(H)){const dt=dE(a.c,h.c),dg=Math.min(dE(a.c,TURF),dE(h.c,TURF)),sc=Math.min(dt,70)+Math.min(dg,40)*1.1-(dg<30?45:0)-a.pen-h.pen;if(!best||sc>best.sc)best={a:a.c,h:h.c,sc,dt};}
  let aFill=best.a,hFill=best.h;
  /* if even the best pairing is close (two teams in one color family), lightness tells them apart */
  if(best.dt<38){const mine=A.id===G.user?'a':'h',move=mine==='a'?'h':'a',fix=c=>lumOf(mine==='a'?aFill:hFill)>.3?shade(c,.55):shade(c,1.7);if(move==='a')aFill=fix(aFill);else hFill=fix(hFill);}
  const ringOf=f=>lumOf(f)>.5?dk:'rgba(255,255,255,.92)';
  return [{fill:aFill,ring:ringOf(aFill),core:null,lw:1.4},{fill:hFill,ring:ringOf(hFill),core:null,lw:1.4}];
}
/* the two sides' colours everywhere in a live game (scoreboard, win-probability line, team stats): the same pair the dots on the field
   wear, which is chosen so the two sides never look alike */
const _sideC=new Map();
function sideCols(g){const k=g.id+'|'+G.user;let c=_sideC.get(k);if(!c){c=fvColors(g).map(x=>x.fill);_sideC.set(k,c);}return c;}
/* start a script: `ms` is how long it should take on screen; a set (pre-snap) scene just holds the first frame.
   Players already on screen glide from where they stand; anyone new fades in, anyone gone fades out. */
function fvStart(S,ms,set,blend,delay,cut){
  const now=performance.now(),from=new Map();
  FV.ghost=[];
  FV.drawn.forEach((v,k)=>{if(!cut&&S.act.some(a=>a.key===k))from.set(k,v);else FV.ghost.push({...v,t0:now});});
  FV.scene={S,ms:Math.max(1,ms),t0:now,set:!!set,from,blend:blend||0,delay:delay||0,ballFrom:cut?null:FV.ballD,cut:!!cut,tag:0,keep:!!(set&&FV.spot)};FV.spot=null;
  FV.trail=[];fvKick();
}
function fvKick(){if(!FV.raf)FV.raf=requestAnimationFrame(fvFrame);}
/* an accepted flag moves the ball: the players clear, and the ball (with the line of scrimmage under it) is carried from
   where the play ended to the enforced spot, exactly where the next snap will set up. False when there is nothing to move */
function fvSpotStart(g,n,D){
  const P=g.plays,p=P[n];let j=n+1;while(j<P.length&&P[j].type==='note'&&!onsideOf(P[j])&&!isKickFoul(P[j]))j++;
  if(j>=P.length||!FV.ballD||onsideOf(P[j]))return false;
  const L=UI.live,pl=livePlan(g,L);if(pl[j]&&pl[j].ko>0&&L.koDone!==j)return false;
  let S=null;try{S=fvScript(g,j,0);}catch(e){return false;}const b=S&&fvBall(S,0);if(!b||Math.abs(FV.ballD.x-b.x)<.25)return false;
  const now=performance.now(),off=p.pt===p.pos,yd=p.py||0;
  FV.ghost=[];FV.drawn.forEach(v=>FV.ghost.push({...v,t0:now}));FV.drawn.clear();FV.scene=null;FV.trail=[];
  FV.spot={t0:now,dur:D,from:{x:FV.ballD.x,y:FV.ballD.y},to:{x:b.x,y:b.y},txt:yd?`${off?'−':'+'}${yd}`:''};
  fvKick();return true;}
function fvStop(){if(FV.raf)cancelAnimationFrame(FV.raf);FV.raf=0;FV.scene=null;FV.spot=null;FV.drawn.clear();FV.ghost=[];FV.key='';FV.wxG=null;FV.wxS=null;FV.cam.ok=0;FV.ballD=null;FV.trail=[];FV.show=null;}
function fvFrame(now){
  FV.raf=0;
  if(!UI.live){fvStop();return;}
  let more;
  try{more=fvDraw(now);}catch(e){more=false;}
  if(more)fvKick();
}
function fvMount(){
  const fld=document.querySelector('#live .fld');if(!fld)return null;
  if(!FV.cv){FV.cv=document.createElement('canvas');FV.cv.className='fl-cv';FV.cv.setAttribute('aria-hidden','true');FV.ctx=FV.cv.getContext('2d');}
  if(FV.cv.parentNode!==fld)fld.appendChild(FV.cv);
  /* the weather has two layers of its own, one under the players (wet turf, the snow cover, footprints) and one over them
     (falling rain or snow): while Highlights fades the players out and back in between cuts, the weather stays on screen */
  if(!FV.wcv){FV.wcv=document.createElement('canvas');FV.wcv.className='fl-cv fl-wxcv';FV.wcv.setAttribute('aria-hidden','true');FV.wctx=FV.wcv.getContext('2d');}
  if(FV.wcv.parentNode!==fld)fld.insertBefore(FV.wcv,FV.cv);
  if(!FV.fcv){FV.fcv=document.createElement('canvas');FV.fcv.className='fl-cv fl-wxf';FV.fcv.setAttribute('aria-hidden','true');FV.fctx=FV.fcv.getContext('2d');}
  if(FV.fcv.parentNode!==fld)fld.appendChild(FV.fcv);
  /* the canvas's pixels always match its box exactly: any change in the field's size re-measures at once (a stale size
     would stretch the whole picture, every player with it, out of round) */
  if(FV.roF!==fld&&typeof ResizeObserver!=='undefined'){try{if(FV.ro)FV.ro.disconnect();FV.ro=new ResizeObserver(()=>{FV.mT=0;fvKick();});FV.ro.observe(fld);FV.roF=fld;}catch(e){/* harmless: no ResizeObserver: the field still re-fits on window resize */}}
  const nowM=performance.now();if(FV.W&&FV.mF===fld&&nowM-(FV.mT||0)<500&&fld.clientWidth===FV.W&&fld.clientHeight===FV.H)return fld;FV.mF=fld;FV.mT=nowM;
  const w=fld.clientWidth,h=fld.clientHeight,dpr=Math.min(3,window.devicePixelRatio||1);
  if(w&&h&&(w!==FV.W||h!==FV.H||dpr!==FV.dpr)){FV.W=w;FV.H=h;FV.dpr=dpr;FV.cv.width=Math.round(w*dpr);FV.cv.height=Math.round(h*dpr);[FV.wcv,FV.fcv].forEach(c=>{if(c){c.width=FV.cv.width;c.height=FV.cv.height;}});}
  return fld;
}
/* the ball at script time t: {x,y,h (height, px),ang,holder,seg} */
function fvBall(S,t,te){
  const B=S.ball;if(!B.length)return null;
  let s=B[0];for(const q of B){if(t>=q.t0)s=q;}
  if(s.k==='h'){const q=fvAt(s.a.k,t);return {x:q[0],y:q[1],h:0,seg:s,a:s.a};}
  const A=s.A||(s.from?fvAt(s.from.k,s.t0):[S.X(0),S.Y(0)]),Bp=s.B||(s.to?fvAt(s.to.k,s.t1):A);
  const f=s.t1>s.t0?clamp((t-s.t0)/(s.t1-s.t0),0,1):1,e=f;
  const x=A[0]+(Bp[0]-A[0])*e,y=A[1]+(Bp[1]-A[1])*e,h=(s.h?s.h*4*f*(1-f):0)+(s.h0||0)*(1-f)+(s.h1||0)*f;
  const up=s.up?s.up[0]*4*f*(1-f)+s.up[1]*(1-f)+s.up[2]*f:null,upD=s.up?(s.upD||Math.sign(Bp[0]-A[0])||1):0;   /* h0/h1: a flight that starts or ends in the air (a kick passing over the crossbar) */
  const spin=s.sp==='boot'?(S.rt?S.fwd(te||t)*.0283*clamp(Math.hypot(Bp[0]-A[0],Bp[1]-A[1])/Math.max(.2,S.fwd(s.t1)-S.fwd(s.t0))*1000/16,.85,1.25):(te||t)/90):s.sp==='net'?((S.rt?S.fwd(s.t0)*.0283:s.t0/90)+Math.sqrt(f)*1.9):0;
  return {x,y,h,up,upD,seg:s,f,ang:Math.atan2((Bp[1]-A[1])*.45,(Bp[0]-A[0])),spin,alpha:s.fade?clamp((1-f)/(s.fade<1?1-s.fade:.22),0,1):1};
}
function fvDraw(now){
  const L=UI.live,fld=fvMount();if(!L||!fld||!FV.W)return false;
  const sc=FV.scene,ctx=FV.ctx,W=FV.W,H=FV.H,dpr=FV.dpr,cam=FV.cam;
  const dtF=clamp(now-(FV.lastT||now),0,80);FV.lastT=now;
  let tx,ty,tz,more=false;
  const acts=[];let ball=null,S=null,t=0,te=0,bt=0;
  if(sc){
    S=sc.S;bt=now-sc.t0;const k=sc.ms/(S.rt?S.rdur:S.dur);te=sc.set?0:S.rt?S.inv(bt/k):bt/k;t=sc.set?0:Math.min(te,S.dur);
    const w=sc.blend>0?fvEase((bt-sc.delay)/sc.blend):1;
    if(!sc.set&&te<S.dur+420)more=true;
    if(bt<sc.delay+sc.blend+60||bt<(sc.cut?480:300))more=true;
    const idle=sc.set&&FV.idle>now;if(idle)more=true;
    for(const a of S.act){
      let q=fvAt(a.k,t),al=1;const f=sc.from.get(a.key);
      if(f){if(w<1){/* glide out the small offset between where he stood and where the script starts; the script's own motion is never slowed and then caught up */if(f.ox===undefined){const q0=fvAt(a.k,0);f.ox=f.x-q0[0];f.oy=f.y-q0[1];}q=[q[0]+f.ox*(1-w),q[1]+f.oy*(1-w)];}}
      else al=clamp((bt-(sc.cut?120:0))/300,0,1);

      acts.push({a,x:q[0],y:q[1],al});
    }
    ball=fvBall(S,t,te);
    if(ball){
      if(sc.set&&sc.ballFrom&&w<1){ball.x=sc.ballFrom.x+(ball.x-sc.ballFrom.x)*w;ball.y=sc.ballFrom.y+(ball.y-sc.ballFrom.y)*w;}
      if(ball.a){const m=acts.find(z=>z.a===ball.a);if(m){ball.x=m.x;ball.y=m.y;}}
      if(sc.set&&!sc.ballFrom&&sc.cut&&!sc.keep)ball.alpha=clamp((bt-90)/200,0,1);
    }
    const lead=S.leadEnd&&t>=S.leadEnd[0]?S.leadEnd[1]:S.lead;
    tx=(ball?ball.x:S.P0)+lead;
    tz=S.zw&&t>=S.zw[0]&&t<=S.zw[1]?FV_ZW:S.z0;
    if(S.bad&&cam.ok){tx=cam.x;tz=cam.z;}   /* a play that could not be built: hold the camera where it is, never cut to the whole field */
    /* a kickoff: the kicking team keeps possession on the score bug until a returner has the ball in his hands */
    if(!sc.set&&FV.runKey&&/:ko$/.test(FV.runKey)&&ball&&ball.a){const kk=S.act.find(a=>/kK$/.test(a.key));if(kk&&ball.a.tm!==kk.tm&&L&&L.koCaught!==L.idx){L.koCaught=L.idx;setTimeout(()=>{if(UI.live===L)renderLive(false);},0);}}
    /* the kick verdict waits on the scoreboard, not the camera */
    if(S.fgk&&!sc.set&&!sc.tag&&te>=S.dur){sc.tag=1;fvKickTag(S);}
  }else{tx=50;tz=1;}
  if(!sc&&FV.spot){const sp=FV.spot,f=clamp((now-sp.t0)/sp.dur,0,1),e=fvEase(f);
    ball={x:sp.from.x+(sp.to.x-sp.from.x)*e,y:sp.from.y+(sp.to.y-sp.from.y)*e,h:0,alpha:1,spot:sp};tx=ball.x;tz=cam.ok?cam.z:FV_Z;if(f<1)more=true;}
  /* the camera is a broadcast-style follow shot: ONE scale for both axes (a yard is as many pixels across the field as it is
     down it, so the turf, the lines and every man keep their true proportions), panning along the field and up and down
     it with the ball. The zoom (FV_Z tight, FV_ZW wide for kicks) sets how many yards of field the frame holds */
  {const by=(sc||FV.spot)&&ball?ball.y:FV_FW/2;
    /* like a real operator the camera barely tilts: the ball can wander 3 1/2 yards across the field before the frame starts to follow */
    const d=by-cam.y;ty=cam.ok?cam.y+Math.sign(d)*Math.max(0,Math.abs(d)-3.5):by;}
  if(!cam.ok){cam.x=tx;cam.y=ty;cam.z=tz;cam.ok=1;}
  {const kx=1-Math.exp(-dtF/(sc&&!sc.set?170:260)),kz=1-Math.exp(-dtF/320),ky=1-Math.exp(-dtF/(sc&&!sc.set?480:600));
    cam.x+=(tx-cam.x)*kx;cam.y+=(ty-cam.y)*ky;cam.z+=(tz-cam.z)*kz;
    if(Math.abs(tx-cam.x)>.02||Math.abs(ty-cam.y)>.02||Math.abs(tz-cam.z)>.002)more=true;else{cam.x=tx;cam.y=ty;cam.z=tz;}}
  /* pixels a yard: the tight shot frames about FV_VY yards across the field, the wide shot more, and never so little that
     the frame would run past the end zones or the sidelines. The turf is laid out ONCE at the tight scale (sR) and the camera
     moves and zooms it with a transform alone, at sub-pixel precision: nothing is re-laid-out or snapped to whole pixels, so
     a pan or a zoom is as smooth as the display allows */
  const sMin=Math.max(W/120,(H-14)/FV_FW),sT=Math.max(sMin,(H-14)/FV_VY),sc2=clamp(sT*cam.z/FV_Z,sMin,sT*1.25),sR=Math.round(sT*100)/100,k=sc2/sR,m=7*k,
    IW=120*sc2,FH=2*m+FV_FW*sc2;
  const EM=(S&&S.fgNet?GP_MN:GP_M)*sc2;let left=clamp((cam.x+10)*sc2-W/2,-EM,Math.max(0,IW-W)+EM),top=clamp(m+cam.y*sc2-H/2,0,Math.max(0,FH-H));
  /* the ball is never out of frame: wherever the easing has got to, if the ball (and a lofted ball's height) is nearer an edge
     than a margin, the frame is pushed just far enough to bring it back, and the camera takes that position as its own */
  if(ball){const mx=Math.min(34,W*.12),my=Math.min(26,H*.2),bx=(ball.x+10)*sc2-left,by2=m+ball.y*sc2-top-(ball.h||0),L2=left,T2=top;
    if(bx<mx)left-=mx-bx;else if(bx>W-mx)left+=bx-(W-mx);
    if(by2<my)top-=my-by2;else if(by2>H-my)top+=by2-(H-my);
    /* the frame never leaves the field: nothing past the sidelines, and only the few yards behind each end line where the posts stand, is ever shown */
    /* (a kick through the posts: the frame follows the ball out over the grass behind them, so it is seen carrying on past the crossbar) */
    left=clamp(left,-EM,Math.max(0,IW-W)+EM);top=clamp(top,0,Math.max(0,FH-H));
    if(left!==L2)cam.x=(left+W/2)/sc2-10;if(top!==T2)cam.y=(top+H/2-m)/sc2;}
  const px=x=>(x+10)*sc2-left,py=y=>m+y*sc2-top;
  if(FV.panF!==fld||!FV.pan||!FV.pan[0]||!FV.pan[0].isConnected){FV.panF=fld;FV.pan=[...fld.querySelectorAll('.fl-in,.fl-top')];FV.sR=0;}
  FV.pan.forEach(el=>{const turf=el.classList.contains('fl-in');
    if(turf){if(FV.sR!==sR){const ws=(120*sR).toFixed(2)+'px',hs=(14+FV_FW*sR).toFixed(2)+'px';el.style.width=ws;el.style.height=hs;el.style.bottom='auto';el.style.transformOrigin='0 0';el.style.setProperty('--s',sR+'px');}
      el.style.transform=`translate3d(${(-left).toFixed(3)}px,${(-top).toFixed(3)}px,0) scale(${k.toFixed(5)})`;}
    else{const ws=IW.toFixed(2)+'px';if(el.style.width!==ws)el.style.width=ws;el.style.transform=`translate3d(${(-left).toFixed(3)}px,0,0)`;}});
  FV.sR=sR;
  /* draw */
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
  if(!FV.col){if(FV.wOn){[FV.wctx,FV.fctx].forEach(c=>{if(c){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);}});FV.wOn=false;}if(FV.show&&fvShowDraw(ctx,W,H,now,px,py))more=true;return more;}
  if(FV.wxG!==L.gid){FV.wxG=L.gid;FV.wxS=null;try{FV.wx=wxOf(liveGame()).k;}catch(e){FV.wx='clear';}}
  /* at the final whistle the rain or snow stops falling, but the field keeps its wet or snowy look */
  const _lg=liveGame(),wxEnd=!!(_lg&&_lg.plays&&L.idx>=_lg.plays.length),wxk=FV.show?'clear':FV.wx;
  const wxProg=_lg&&_lg.plays&&_lg.plays.length?clamp((L.idx||0)/Math.max(1,_lg.plays.length),0,1):0;
  let wxGeo=null;
  if(wxk&&wxk!=='clear'){
    if(!FV.wxS||FV.wxS.gid!==L.gid||FV.wxS.k!==wxk)FV.wxS=fvWxInit(L.gid,wxk);
    fvWxStep(FV.wxS,acts,S,sc,bt,dtF,now,L.idx||0);
    wxGeo={px,py,sc2,ws:FV.wxS,prog:wxProg,playIdx:L.idx||0};
  }
  {const on=!!wxGeo;[FV.wctx,FV.fctx].forEach(c=>{if(c&&(on||FV.wOn)){c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);}});FV.wOn=on;
    if(on&&FV.wctx)fvWeather(FV.wctx,W,H,now,wxk,0,wxGeo);}
  const r=clamp(sc2*.66,3.6,4.9);   /* a man is about a yard and a half across, whatever the zoom */
  const dot=(x,y,tm,al)=>{const c=FV.col[tm];ctx.globalAlpha=al*.26;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x+.5,y+1.3,r*.92,0,6.283);ctx.fill();   /* a round shadow: nothing about a player is ever drawn out of round */
    ctx.globalAlpha=al;ctx.fillStyle=c.fill;ctx.beginPath();ctx.arc(x,y,r-c.lw/2,0,6.283);ctx.fill();ctx.lineWidth=c.lw;ctx.strokeStyle=c.ring;ctx.stroke();
    if(c.core){ctx.fillStyle=c.core;ctx.beginPath();ctx.arc(x,y,r*.3,0,6.283);ctx.fill();}};
  FV.ghost=FV.ghost.filter(gh=>now-gh.t0<260);
  FV.ghost.forEach(gh=>{dot(px(gh.x),py(gh.y),gh.tm,1-(now-gh.t0)/260);more=true;});
  if(S&&sc&&sc.set){const g0=liveGame(),P0=g0?g0.plays:[],ok=j=>{const x=P0[j],v=P0[j-1];return x&&x.type==='note'&&x.pen&&x.pid!=null&&!x.kor&&!x.retF&&x.kF==null&&!(v&&v.m&&v.m.fl)&&!(v&&v.nul);},jn=ok(L.idx)?L.idx:ok(L.idx-1)&&(liveCalm()||!penPre(g0,L.idx-1))?L.idx-1:-1,pn=jn>=0?P0[jn]:null;
    if(pn){const a=S.act.find(x=>{const q=fvActPl(S,x);return q&&q.id===pn.pid;});
      if(a){const q=fvAt(a.k,0),f=clamp((bt-250)/560,0,1),e=1-(1-f)*(1-f),x0=q[0]+4.5*S.dir*(a.tm===S.ot?1:-1),y0=q[1]+(q[1]<FV_FW/2?4:-4),fx=x0+(q[0]+.7-x0)*e,fy=y0+(q[1]+.8-y0)*e;
        if(bt>250){fvFlagDraw(ctx,px(fx),py(fy),r,1.1+(1-f)*7,f>=1,Math.sin(Math.PI*f)*r*3.4);if(f<1)more=true;}}}}
  if(S&&S.flag&&sc&&!sc.set&&t>=S.flag.t){const F=S.flag,f=Math.min(1,(t-F.t)/F.dur),e=1-(1-f)*(1-f),fx=F.x0+(F.x-F.x0)*e,fy=F.y0+(F.y-F.y0)*e;fvFlagDraw(ctx,px(fx),py(fy),r,F.rot+(1-f)*7,f>=1,Math.sin(Math.PI*f)*r*3.4);if(f<1)more=true;}
  const carry=ball&&ball.a&&ball.seg&&!ball.seg.quiet&&!ball.seg.down?ball.a:null,seg=ball&&ball.seg;
  /* the ball carrier leaves a clean momentum streak, longer when breaking into open field */
  let openF=false;if(carry&&seg&&(seg.yd||seg.gold)&&!sc.set){const dirC=carry.tm===S.ot?S.dir:-S.dir;openF=!acts.some(z=>z.a.tm!==carry.tm&&(z.x-ball.x)*dirC>-1&&Math.hypot(z.x-ball.x,z.y-ball.y)<5.5);}
  if(carry&&seg&&(seg.yd||seg.gold)&&!sc.set){const last=FV.trail[FV.trail.length-1];if(!last||Math.hypot(ball.x-last[0],ball.y-last[1])>.1)FV.trail.push([ball.x,ball.y]);const mx=openF?22:11;while(FV.trail.length>mx)FV.trail.shift();}
  else if(FV.trail.length)FV.trail.shift();
  if(FV.trail.length)more=true;
  if(FV.trail.length>1){ctx.lineCap='round';const baseAl=openF?.32:.2;for(let i=1;i<FV.trail.length;i++){const a=FV.trail[i-1],b=FV.trail[i],fT=i/FV.trail.length;ctx.globalAlpha=baseAl*fT*fT;ctx.strokeStyle='#FFE27A';ctx.lineWidth=r*(openF?1.15:.85)*fT;ctx.beginPath();ctx.moveTo(px(a[0]),py(a[1]));ctx.lineTo(px(b[0]),py(b[1]));ctx.stroke();}}
  acts.sort((a,b)=>a.y-b.y);
  FV.drawn.clear();
  /* the man with the ball and anyone who brings him down go to the ground together */
  const downNow=new Map();if(S&&!sc.set&&ball&&ball.seg&&ball.seg.down&&!ball.seg.oob&&ball.a){const sg2=ball.seg;downNow.set(ball.a,sg2.t0);for(const f of S.fx||[])if(f.a&&f.a.tm!==ball.a.tm&&Math.abs(f.t-sg2.t0)<(S.rt?420/FV_RTK:420)&&t>=f.t)downNow.set(f.a,Math.max(f.t,sg2.t0-60));}
  /* (Speeds 1 and 3) what players are doing with their bodies: off their feet, on the ground, arms out, spinning */
  const MV=S&&S.rt&&S.mv&&sc&&!sc.set?S.mv.filter(e=>t>=e.t0&&t<=e.t1):[],K1=S&&S.rt?FV_RTK:1;
  const liftOf=a=>{let h=0;for(const e of MV)if(e.a===a&&e.kind==='lift')h+=e.h*Math.sin(Math.PI*clamp((t-e.t0)/(e.t1-e.t0),0,1));return h;};
  const body=(x,y,a,al)=>{const dn=MV.find(e=>e.a===a&&e.kind==='down')||(downNow.has(a)?{t0:downNow.get(a),t1:1e9}:null);
    if(dn){const f=clamp((t-dn.t0)*K1/140,0,1),g=clamp((dn.t1-t)*K1/160,0,1),k=Math.min(f,g);
      ctx.globalAlpha=al*(.3+.25*k);ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x+.5,y+1.4,r*(1+.25*k),0,6.283);ctx.fill();
      dot(x,y,a.tm,al*(1-.38*k));return;}   /* on the ground: dimmed, in a wider shadow, still a perfect circle */
    const h=liftOf(a);if(h>.3){ctx.globalAlpha=al*.3;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(x+.4,y+1.6,r*.8,0,6.283);ctx.fill();
      ctx.save();ctx.translate(x,y-h);const sc2=1+h/30;ctx.scale(sc2,sc2);dot(0,0,a.tm,al);ctx.restore();return;}
    dot(x,y,a.tm,al);};
  /* a pass in the air: a faint mark where it's coming down, so the race to the spot can be followed (longer throws only) */
  if(ball&&!ball.a&&ball.seg&&ball.seg.sp==='thr'&&ball.seg.B&&!sc.set){const sg3=ball.seg,air=(S.rt?S.fwd(sg3.t1)-S.fwd(sg3.t0):sg3.t1-sg3.t0);if(air>650){const f=clamp((t-sg3.t0)/(sg3.t1-sg3.t0),0,1),X=px(sg3.B[0]),Y=py(sg3.B[1]);
    ctx.globalAlpha=.18+.32*f;ctx.strokeStyle='#FFFFFF';ctx.lineWidth=1.2;ctx.setLineDash([2.5,2.5]);ctx.beginPath();ctx.arc(X,Y,r*1.9-f*r*.6,0,6.283);ctx.stroke();ctx.setLineDash([]);more=true;}}
  /* pressure: an unblocked defender closing within 2.15 yards of the quarterback before release */
  if(S&&!sc.set&&ball&&ball.a&&/^oQB/.test(ball.a.key.slice(1))&&S.ball.some(b=>b.sp==='thr'&&b.t0>t)){const qq=acts.find(z=>z.a===ball.a);let dmin=9;
    for(const z of acts){if(z.a.tm===S.ot)continue;const d=Math.hypot(z.x-qq.x,z.y-qq.y);if(d>=dmin||d>=2.2)continue;
      const blocked=acts.some(b=>b.a.tm===S.ot&&b.a!==ball.a&&Math.hypot(b.x-z.x,b.y-z.y)<1.2&&((b.x-qq.x)*(z.x-qq.x)+(b.y-qq.y)*(z.y-qq.y))>0&&Math.hypot(b.x-qq.x,b.y-qq.y)<d+.15);
      if(!blocked)dmin=d;}
    if(dmin<2.15){const k2=clamp((2.15-dmin)/1.25,0,1),pls=.5+.5*Math.sin(now/75);ctx.globalAlpha=(.3+.48*k2)*(.75+.25*pls);ctx.strokeStyle='#FF5247';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(px(qq.x),py(qq.y),r+3+(1-k2)*2.2+pls*.8,0,6.283);ctx.stroke();more=true;}}
  for(const q of acts){FV.drawn.set(q.a.key,{x:q.x,y:q.y,tm:q.a.tm});if(q.a!==carry)body(px(q.x),py(q.y),q.a,q.al);}
  /* tackles, sacks, PBUs, and kicks land with a crisp broadcast impact burst */
  if(sc&&!sc.set){const k=sc.ms/(S.rt?S.rdur:S.dur),te=bt/k;for(const f of S.fx){const age=S.rt?(te-S.fwd(f.t))*k:(te-f.t)*k;if(age<0||age>340)continue;const q=f.a?fvAt(f.a.k,Math.min(S.rt?S.inv(te):te,S.dur)):[f.x,f.y],u=age/340,X=px(q[0]),Y=py(q[1]);
    ctx.globalAlpha=(1-u)*.92;ctx.strokeStyle='#FFFFFF';ctx.lineWidth=2.2*(1-u)+.6;ctx.beginPath();ctx.arc(X,Y,r+2.2+u*12.5,0,6.283);ctx.stroke();
    if(u<.65){const u2=u/.65;ctx.globalAlpha=(1-u2)*.65;ctx.strokeStyle='#FFE27A';ctx.lineWidth=1.6*(1-u2)+.4;ctx.beginPath();ctx.arc(X,Y,r+1+u2*6.5,0,6.283);ctx.stroke();}
    more=true;}}
  /* (kickoffs) the tee stays where the ball was kicked from */
  if(S&&S.tee){const X=px(S.tee[0]),Y=py(S.tee[1]);ctx.globalAlpha=1;ctx.fillStyle='#F2711C';ctx.strokeStyle='rgba(0,0,0,.5)';ctx.lineWidth=.7;
    ctx.beginPath();ctx.moveTo(X-r*.5,Y+r*.3);ctx.lineTo(X+r*.5,Y+r*.3);ctx.lineTo(X+r*.2,Y-r*.32);ctx.lineTo(X-r*.2,Y-r*.32);ctx.closePath();ctx.fill();ctx.stroke();}
  /* permanent goalpost-width catching nets behind both uprights: always up, rippling when a good kick hits them */
  if(fvNetDraw(ctx,S,sc,te,px,py,sc2,W))more=true;
  if(ball&&ball.spot){const sp=ball.spot,X=px(ball.x),u=clamp((now-sp.t0)/260,0,1);
    ctx.globalAlpha=.9*u;ctx.fillStyle='#4EA3FF';ctx.fillRect(X-1,py(0),2,py(FV_FW)-py(0));
    if(sp.txt){ctx.font='800 13px "Saira Condensed","Arial Narrow",sans-serif';ctx.textBaseline='middle';const w=ctx.measureText(sp.txt).width+12,hh=17,lx=clamp(X-w/2,3,W-w-3);let ly=py(ball.y)-r-10-hh;if(ly<2)ly=py(ball.y)+r+10;
      ctx.globalAlpha=u;ctx.fillStyle='#FFD83A';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(lx,ly,w,hh,4);else ctx.rect(lx,ly,w,hh);ctx.fill();
      ctx.fillStyle='#1A1A1A';ctx.fillText(sp.txt,lx+6,ly+hh/2+.5);}}
  if(ball){
    const bx=px(ball.x),byy=py(ball.y)-(carry?liftOf(carry):0),al=ball.alpha==null?1:ball.alpha;
    if(carry&&liftOf(carry)>.3){ctx.globalAlpha=.4;ctx.fillStyle='#000';ctx.beginPath();ctx.arc(bx+.4,py(ball.y)+1.6,r*.85,0,6.283);ctx.fill();}
    if(carry){
      const cq=acts.find(z2=>z2.a===carry);
      ctx.globalAlpha=1;ctx.save();ctx.shadowColor=seg.gold?'#FFD83A':'#FFFFFF';ctx.shadowBlur=seg.mute?4:9;
      dot(bx,byy,carry.tm,cq?cq.al:1);ctx.restore();
      ctx.globalAlpha=seg.mute?.75:1;ctx.strokeStyle=seg.mute?'#FFFFFF':'#FFD83A';ctx.lineWidth=seg.mute?1.4:2;ctx.beginPath();ctx.arc(bx,byy,r+2.4,0,6.283);ctx.stroke();
    }
    /* the football itself: small, on the turf or in the air with its shadow under it */
    const upK=ball.up!=null&&!ball.a?ball.up:0,onTee=!!(ball.seg&&ball.seg.tee&&!ball.a),held=!!ball.a,s=1+Math.max(ball.h/55,upK*.35),hl=held&&!!ball.seg.hold,hlF=hl?fvEase((t-ball.seg.t0)/Math.max(1,ball.seg.pl||1)):0;
    /* ball security: a carrier with poor carrying skill holds it loosely, away from his body; and a catch that is not clean is juggled */
    let swX=0,swY=0;if(held){const cp=fvActPl(S,ball.a),sec=cp?clamp((78-av(cp,'car'))*.012,0,.55):0;if(sec>0){swX=Math.sin(now/95)*sec*r;swY=Math.cos(now/120)*sec*r*.5;}
      const bb=S.bobble&&S.bobble.find(z=>z.a===ball.a&&t>=z.t0&&t<=z.t1);if(bb){const u=(t-bb.t0)/(bb.t1-bb.t0);swX+=Math.sin(u*18)*bb.amp*r*(1-u);swY+=Math.cos(u*14)*bb.amp*r*.7*(1-u);more=true;}}
    const fx=held?bx+(S.dir*(S.ot===ball.a.tm?1:-1))*(r*.75+hlF*sc2*.85)+swX:bx,fy=held?byy+r*(.55+.25*hlF)+swY:onTee?byy-r*.32-2.3:byy-ball.h-(ball.seg&&ball.seg.fromTee?Math.max(0,1-(ball.f||0)*14)*(r*.32+2.3):0);   /* it leaves from the top of the tee */
    if(ball.h>1||upK>.04){ctx.globalAlpha=al*.4;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(bx,byy+1,3.4,1.7,0,0,6.283);ctx.fill();}
    /* a kick at the posts: blend upright perspective (1.85 yards back, splayed 47.5% out) on top of the vertical arc */
    let fxK=fx,fyK=fy;if(upK){fxK=bx+ball.upD*1.85*upK*sc2;fyK=fy+(ball.y-FV_FW/2)*.475*upK*sc2;}
    /* (Speeds 1 and 3) a thrown ball points where it's going on screen (nose up on the way up, down as it drops in)
       and spirals: the laces roll around it */
    let rot=(ball.ang||0)+(ball.spin||0),lace=0,laceOn=true;if(onTee){rot=Math.PI/2;laceOn=false;}if(hl)rot=hlF*Math.PI/2;   /* on the tee: standing upright, nose to the sky */
    if(S&&S.rt&&!held&&ball.seg&&ball.seg.sp==='thr'){const b2=fvBall(S,t+6,t+6);if(b2&&b2.seg===ball.seg){const dx=px(b2.x)-px(ball.x),dy=(py(b2.y)-b2.h)-(py(ball.y)-ball.h);if(Math.hypot(dx,dy)>.01)rot=Math.atan2(dy,dx);}
      const ph=S.fwd(t)*2*Math.PI*9/1000;lace=Math.sin(ph)*1.35;laceOn=Math.cos(ph)>-.25;}
    ctx.globalAlpha=al;ctx.save();ctx.translate(fxK,fyK);ctx.rotate(rot);ctx.scale(s,s);
    ctx.fillStyle='#8A4A22';ctx.strokeStyle='#FFFFFF';ctx.lineWidth=.9;ctx.beginPath();ctx.ellipse(0,0,held?3+hlF*.3:onTee?3.3:3.9,held?1.9+hlF*.2:onTee?2.1:2.5,0,0,6.283);ctx.fill();ctx.stroke();
    if(onTee||hl&&hlF>.95){ctx.beginPath();ctx.moveTo(-1.2,0);ctx.lineTo(1.2,0);ctx.lineWidth=.7;ctx.stroke();}   /* the laces facing the kicker */
    if(!held&&laceOn){ctx.beginPath();ctx.moveTo(-1.4,lace);ctx.lineTo(1.4,lace);ctx.lineWidth=.8;ctx.stroke();}
    ctx.restore();
    /* name plate: who has it, and how far he has taken it */
    if(carry&&seg.name&&!sc.set){
      let yd=null;if(seg.yd){yd=Math.round((ball.x-seg.yd[0])*seg.yd[1]);if(S.kick&&yd<0)yd=0;if(S.cap!=null&&seg.yd[0]===S.P0)yd=Math.min(yd,S.cap);}
      ctx.font=`800 ${seg.mute?10:11}px "Saira Condensed","Arial Narrow",sans-serif`;ctx.textBaseline='middle';
      const ys=yd==null||seg.mute?'':(yd>0?' +':' ')+yd,w1=ctx.measureText(seg.name).width,w2=ys?ctx.measureText(ys).width:0,w=w1+w2+10,hh=14;
      let lx=clamp(bx-w/2,3,W-w-3),ly=byy-r-7-hh;if(ly<2)ly=byy+r+7;
      ctx.globalAlpha=seg.mute?.7:.92;ctx.fillStyle='rgba(8,12,18,.82)';ctx.beginPath();if(ctx.roundRect)ctx.roundRect(lx,ly,w,hh,4);else ctx.rect(lx,ly,w,hh);ctx.fill();
      ctx.globalAlpha=seg.mute?.85:1;ctx.fillStyle='#FFFFFF';ctx.fillText(seg.name,lx+5,ly+hh/2+.5);
      if(ys){ctx.fillStyle=yd<0?'#FF8A8A':seg.gold?'#FFD83A':'#7CFF9B';ctx.fillText(ys,lx+5+w1,ly+hh/2+.5);}
    }
    FV.ballD={x:ball.x,y:ball.y};
  }else FV.ballD=null;
  for(const e of MV){if(e.kind!=='swirl')continue;   /* only the spin sweep is drawn here */const q=acts.find(z=>z.a===e.a);if(!q)continue;
    const X=e.a===carry&&ball?px(ball.x):px(q.x),Y=(e.a===carry&&ball?py(ball.y):py(q.y))-liftOf(e.a),f=clamp((t-e.t0)/(e.t1-e.t0),0,1);
    {const th=f*Math.PI*2.2*e.dir,R2=r+5.5,end=th+Math.PI*1.3*e.dir;ctx.globalAlpha=.95*(1-f*.45);ctx.strokeStyle='#FFFFFF';ctx.lineWidth=2;ctx.lineCap='round';ctx.beginPath();ctx.arc(X,Y,R2,th,end,e.dir<0);ctx.stroke();
      more=true;}}
  ctx.globalAlpha=1;
  if(wxGeo&&FV.fctx&&!wxEnd){fvWeather(FV.fctx,W,H,now,wxk,1,wxGeo);if(L.playing||(FV.wxS&&(FV.wxS.ripples.length||FV.wxS.splashes.length||FV.wxS.puffs.length||FV.wxS.prints.length)))more=true;}
  if(FV.show&&fvShowDraw(ctx,W,H,now,px,py))more=true;
  return more;
}
/* permanent goalpost-width catching nets behind both uprights: drawn in the same perspective as .fl-post, with twin support
   poles, tensioned cross-mesh, and a damped pocket bulge/ripple whenever a good field goal or extra point strikes it */
function fvNetDraw(ctx,S,sc,te,px,py,sc2,W){
  const midY=FV_FW/2,hw=GP_NET_HW,H=GP_NET_H;let anim=false;
  for(const dir of [-1,1]){
    const xB=dir>0?100+GP_NET:-GP_NET,sxB=px(xB);
    if(sxB<-sc2*7||sxB>W+sc2*7)continue;
    const hit=S&&S.fgNet&&S.fgNet.dir===dir&&S.fgNet.tHit!=null?S.fgNet:null;
    let el=-1;
    if(hit&&sc&&!sc.set&&te>=hit.tHit){
      el=(S.rt?S.fwd(te)-S.fwd(hit.tHit):(te-hit.tHit)*FV_T)/1000;
      if(el<1.25)anim=true;
    }
    const vHit=hit?clamp((hit.yHit-midY)/hw,-1,1):0,uHit=hit?clamp(hit.upHit/Math.max(.05,H),0,1):.5;
    const push=el>=0?(Math.sin(Math.min(el*11,Math.PI))*.95*Math.exp(-el*3.4)+Math.sin(el*22)*.26*Math.exp(-el*4.2)):0;
    const pt=(v,u)=>{
      const up=u*H;let wv=0;
      if(el>=0&&el<1.5){
        const dv=(v-vHit)*1.6,du=(u-uHit)*1.45,d=Math.hypot(dv,du),pin=(1-v*v*.86)*Math.min(1,u*3.6+.14);
        wv=(Math.exp(-d*d*1.8)*push+Math.sin(el*26-d*5.4)*Math.exp(-d*1.3-el*4.4)*.15)*pin;
      }
      return [px(xB+dir*(1.85*up+wv*.95)),py(midY+v*hw*(1+.475*up))];
    };
    ctx.save();
    /* ground shadow behind the net base */
    {const b0=pt(-1,0),b1=pt(1,0),sOff=dir*.5*sc2;
      ctx.globalAlpha=.26;ctx.strokeStyle='#000';ctx.lineWidth=Math.max(2.2,sc2*.5);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(b0[0]+sOff,b0[1]+1.2);ctx.lineTo(b1[0]+sOff,b1[1]+1.2);ctx.stroke();}
    /* dark translucent mesh backdrop so a good kick stands out crisply against the net */
    {const NV=12,topPts=[],botPts=[];
      for(let i=0;i<=NV;i++){const v=-1+2*i/NV;topPts.push(pt(v,1));botPts.push(pt(v,0));}
      ctx.beginPath();ctx.moveTo(botPts[0][0],botPts[0][1]);
      for(let i=1;i<=NV;i++)ctx.lineTo(botPts[i][0],botPts[i][1]);
      for(let i=NV;i>=0;i--)ctx.lineTo(topPts[i][0],topPts[i][1]);
      ctx.closePath();
      const g0=pt(0,0),g1=pt(0,1),gr=ctx.createLinearGradient(g0[0],g0[1],g1[0],g1[1]);
      gr.addColorStop(0,'rgba(7,11,16,.40)');gr.addColorStop(1,'rgba(12,18,26,.24)');
      ctx.globalAlpha=1;ctx.fillStyle=gr;ctx.fill();
      /* subtle catch pocket flash right where a good kick hits the net */
      if(el>=0&&el<.55){const ip=pt(vHit,uHit),rad=Math.max(7,sc2*1.8),ig=ctx.createRadialGradient(ip[0],ip[1],1,ip[0],ip[1],rad);
        ig.addColorStop(0,`rgba(255,255,255,${(.34*Math.exp(-el*6.5)).toFixed(3)})`);ig.addColorStop(1,'rgba(255,255,255,0)');
        ctx.fillStyle=ig;ctx.beginPath();ctx.arc(ip[0],ip[1],rad,0,6.283);ctx.fill();}
      /* tensioned grid mesh: horizontal & vertical strands deforming with the impact wave */
      ctx.lineWidth=.75;ctx.strokeStyle='rgba(230,238,248,.26)';ctx.beginPath();
      const NU=7;
      for(let j=1;j<NU;j++){const u=j/NU;for(let i=0;i<=NV;i++){const q=pt(-1+2*i/NV,u);if(!i)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);}}
      const MVS=8;
      for(let i=1;i<MVS;i++){const v=-1+2*i/MVS;for(let j=0;j<=NU;j++){const q=pt(v,j/NU);if(!j)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);}}
      ctx.stroke();
      /* braided top & bottom border cables */
      ctx.lineWidth=1.3;ctx.strokeStyle='rgba(235,242,248,.55)';ctx.beginPath();
      for(let i=0;i<=NV;i++){const q=topPts[i];if(!i)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);}
      ctx.stroke();
      ctx.lineWidth=1.1;ctx.strokeStyle='rgba(15,22,28,.55)';ctx.beginPath();
      for(let i=0;i<=NV;i++){const q=botPts[i];if(!i)ctx.moveTo(q[0],q[1]);else ctx.lineTo(q[0],q[1]);}
      ctx.stroke();}
    /* twin stadium support poles flanking the uprights */
    for(const sv of [-1,1]){
      const p0=pt(sv,0),p1=pt(sv,1);
      ctx.globalAlpha=.3;ctx.strokeStyle='#000';ctx.lineWidth=3.4;ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(p0[0]+dir*1.4,p0[1]+1.5);ctx.lineTo(p1[0]+dir*1.4,p1[1]+1.5);ctx.stroke();
      ctx.globalAlpha=1;ctx.strokeStyle='#1D242C';ctx.lineWidth=2.4;
      ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke();
      ctx.strokeStyle='#7B8896';ctx.lineWidth=.95;
      ctx.beginPath();ctx.moveTo(p0[0],p0[1]);ctx.lineTo(p1[0],p1[1]);ctx.stroke();
      ctx.fillStyle='#2B343E';ctx.beginPath();ctx.arc(p0[0],p0[1],Math.max(1.7,sc2*.26),0,6.283);ctx.fill();
    }
    ctx.restore();
  }
  return anim;
}
/* weather on the field: wet turf with spray and tackle splashes in rain; a snow-covered field with cleat footprints that fade away in snow */
const fvH=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x);};
function fvWxInit(gid,k){
  const s={gid,k,drifts:[],prints:[],ripples:[],splashes:[],puffs:[],prev:new Map(),fxDone:new Set(),lastIdx:-1,rng:1,clk:0};
  const r=seeded((gid||1)*7919+(k==='snow'?137:53));
  if(k==='snow'){
    for(const side of [0,1]){
      for(let xi=-8;xi<=108;xi+=6.5+r()*5.5){
        const rx=4.4+r()*4.6,ry=1.6+r()*2.1;
        const y=side===0?(ry*.38+r()*1.1):(FV_FW-ry*.38-r()*1.1);
        s.drifts.push({x:xi+(r()-.5)*2.8,y,rx,ry,ang:(r()-.5)*.2,th:r()*.2,edge:1,ph:r()});
      }
    }
    for(let i=0;i<96;i++){
      const x=-8+r()*116,y=3+r()*(FV_FW-6);
      const rx=3.8+r()*6.4,ry=2.4+r()*4.2;
      s.drifts.push({x,y,rx,ry,ang:(r()-.5)*.9,th:r()*.62,edge:0,ph:r()});
    }
  }
  return s;
}
function fvWxSplash(ws,x,y,now,n,ang,spd,big){
  ws.ripples.push({x,y,born:now,dur:big?680:540,r0:.22,r1:big?3.1:2.05,amp:big?1:.82});
  if(big||n>=5)ws.ripples.push({x,y,born:now+85,dur:big?620:490,r0:.16,r1:big?2.35:1.45,amp:big?.75:.58});
  while(ws.ripples.length>90)ws.ripples.shift();
  for(let i=0;i<n;i++){
    const h1=fvH(ws.rng++),h2=fvH(ws.rng++),h3=fvH(ws.rng++);
    const a=ang!=null?(ang+(h1-.5)*2.6):(h1*6.283);
    const v=(big?2.8:1.9)+(spd||0)*.22+h2*(big?2.9:2.1);
    ws.splashes.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,vz:(big?3.6:2.6)+h3*(big?2.6:1.8),born:now,dur:(big?340:270)+h2*150,sz:(big?1.25:1.0)+h3*.85});
  }
  while(ws.splashes.length>190)ws.splashes.shift();
}
function fvWxPuff(ws,x,y,now,n,ang,big){
  for(let i=0;i<n;i++){
    const h1=fvH(ws.rng++),h2=fvH(ws.rng++),h3=fvH(ws.rng++);
    const a=ang!=null?(ang+Math.PI+(h1-.5)*1.7):(h1*6.283);
    const v=(big?1.6:.85)+h2*(big?2.1:1.25);
    ws.puffs.push({x,y,vx:Math.cos(a)*v+.65,vy:Math.sin(a)*v*.85,born:now,dur:(big?460:300)+h3*220,r0:(big?1.8:1.1)+h2*1.2,r1:(big?5.4:2.8)+h3*2.4});
  }
  while(ws.puffs.length>140)ws.puffs.shift();
}
/* a footprint stays sharp for a few seconds, then the falling snow fills it in gradually until it is gone */
const FV_PR_HOLD=4000,FV_PR_FADE=14000,FV_PR_QUICK=1400,FV_PR_MAX=1800;
function fvPrintVis(ws,pr){
  let v=1-clamp((ws.clk-pr.born-FV_PR_HOLD)/FV_PR_FADE,0,1);
  if(pr.die!=null)v=Math.min(v,1-clamp((ws.clk-pr.die)/(pr.dq||FV_PR_QUICK),0,1));
  return v*v*(3-2*v);
}
/* Highlights cuts to another play: the footprints of the last one melt away with the players (ms: how quickly; 0 at once) */
function fvWxWipe(ms){const ws=FV.wxS;if(!ws||!ws.prints.length)return;
  if(!ms){ws.prints=[];return;}ws.prints.forEach(pr=>{if(pr.die==null||pr.dq>ms){pr.die=ws.clk;pr.dq=ms;}});}
function fvWxStep(ws,acts,S,sc,bt,dtF,now,playIdx){
  if(ws.lastIdx!==playIdx){ws.lastIdx=playIdx;ws.prev.clear();ws.fxDone.clear();}
  const dtS=dtF>0?dtF/1000:0;
  ws.clk+=clamp(dtF||0,0,100);   /* footprints age on this clock: it stops when the field stops drawing, so a pause never skips a fade */
  for(let i=0;i<acts.length;i++){
    const q=acts[i];if(q.al<.45)continue;
    let pv=ws.prev.get(q.a.key);
    if(!pv){ws.prev.set(q.a.key,{x:q.x,y:q.y,d:0,side:(ws.prev.size&1)?1:-1});continue;}
    const dx=q.x-pv.x,dy=q.y-pv.y,ds=Math.hypot(dx,dy);
    if(ds>3.5){pv.x=q.x;pv.y=q.y;pv.d=0;continue;}
    if(ds>.015){
      pv.d+=ds;
      const ang=Math.atan2(dy,dx),spd=dtS>0?ds/dtS:0;
      if(ws.k==='rain'){
        if(spd>4.6&&pv.d>=1.45){
          pv.d=0;
          for(let j=0;j<2;j++){
            const h1=fvH(ws.rng++),h2=fvH(ws.rng++);
            const a2=ang+Math.PI+(h1-.5)*1.2,v2=1.4+h2*1.4;
            ws.splashes.push({x:q.x,y:q.y,vx:Math.cos(a2)*v2,vy:Math.sin(a2)*v2,vz:1.5+h2*1.2,born:now,dur:210+h1*110,sz:.85+h2*.5});
          }
          while(ws.splashes.length>190)ws.splashes.shift();
        }
      }else if(ws.k==='snow'){
        if(pv.d>=.62){
          pv.d=0;pv.side=-pv.side;
          const ox=-Math.sin(ang)*pv.side*.22,oy=Math.cos(ang)*pv.side*.22;
          ws.prints.push({x:q.x+ox,y:q.y+oy,ang,born:ws.clk,kind:'step'});
          if(spd>4.8)fvWxPuff(ws,q.x,q.y,now,1,ang,false);
        }
      }
    }
    pv.x=q.x;pv.y=q.y;
  }
  if(S&&sc&&!sc.set&&S.fx){
    const kSp=sc.ms/(S.rt?S.rdur:S.dur),teF=bt/kSp;
    for(let fi=0;fi<S.fx.length;fi++){
      if(ws.fxDone.has(fi))continue;
      const f=S.fx[fi],age=S.rt?(teF-S.fwd(f.t))*kSp:(teF-f.t)*kSp;
      if(age<0||age>140)continue;
      ws.fxDone.add(fi);
      const qp=f.a?fvAt(f.a.k,Math.min(S.rt?S.inv(teF):teF,S.dur)):[f.x,f.y];
      if(ws.k==='rain'){
        fvWxSplash(ws,qp[0],qp[1],now,7,null,3,false);
      }else if(ws.k==='snow'){
        ws.prints.push({x:qp[0],y:qp[1],ang:fvH(fi+ws.rng++)*6.283,born:ws.clk,kind:'scuff'});
        fvWxPuff(ws,qp[0],qp[1],now,11,null,true);
      }
    }
  }
  if(ws.ripples.length)ws.ripples=ws.ripples.filter(rp=>now-rp.born<rp.dur);
  if(ws.splashes.length)ws.splashes=ws.splashes.filter(sp=>now-sp.born<sp.dur);
  if(ws.puffs.length)ws.puffs=ws.puffs.filter(pf=>now-pf.born<pf.dur);
  /* too many prints: the oldest are not cut off but snowed over quickly, then dropped once they are gone */
  if(ws.prints.length>FV_PR_MAX){const n=ws.prints.length-FV_PR_MAX;for(let i=0;i<n;i++){const pr=ws.prints[i];if(pr.die==null)pr.die=ws.clk;}}
  if(ws.prints.length)ws.prints=ws.prints.filter(pr=>fvPrintVis(ws,pr)>0);
}
/* each falling flake or drop keeps the shade it always had; flakes of nearly the same shade (within a hundredth or so) are
   drawn together (computed once) */
const FV_FLK={};
function fvFlakes(key,n,alOf){let g=FV_FLK[key];if(g)return g;const B=12,lo=Math.min(...Array.from({length:n},(_,i)=>alOf(i))),hi=Math.max(...Array.from({length:n},(_,i)=>alOf(i))),bk=new Map();
  for(let i=0;i<n;i++){const b=hi>lo?Math.min(B-1,Math.floor((alOf(i)-lo)/(hi-lo)*B)):0;if(!bk.has(b))bk.set(b,[]);bk.get(b).push(i);}
  g=[...bk.values()].map(ix=>[ix.reduce((s,i)=>s+alOf(i),0)/ix.length,ix]);FV_FLK[key]=g;return g;}
/* a footprint or a scuff in the snow as a small picture, drawn once for the current zoom */
function fvPrintSprite(kind,rx,ry,dpr){rx=Math.round(rx*10)/10;ry=Math.round(ry*10)/10;const key=kind+':'+rx.toFixed(2)+':'+ry.toFixed(2)+':'+dpr,C=FV.prSp||(FV.prSp={});if(key in C)return C[key];
  const scuff=kind==='scuff',ex=(scuff?1.1:1.08)*Math.max(rx,ry)+2,w=Math.ceil(ex*2*dpr),cv=document.createElement('canvas');cv.width=w;cv.height=w;const g=cv.getContext&&cv.getContext('2d');
  if(!g){C[key]=null;return null;}
  g.setTransform(dpr,0,0,dpr,w/2,w/2);
  if(scuff){g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.ellipse(1.1,1.1,rx*1.1,ry*1.1,0,0,6.283);g.fill();g.fillStyle='rgba(150,176,200,.3)';g.beginPath();g.ellipse(0,0,rx*.96,ry*.92,0,0,6.283);g.fill();}
  else{g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.ellipse(.55,.55,rx*1.05,ry*1.08,0,0,6.283);g.fill();g.fillStyle='rgba(128,156,184,.34)';g.beginPath();g.ellipse(0,0,rx,ry,0,0,6.283);g.fill();}
  const keys=Object.keys(C);if(keys.length>16)delete C[keys[0]];
  return C[key]={cv,w:w/dpr,h:w/dpr,ox:w/dpr/2,oy:w/dpr/2};}
/* the soft snow patches on the field, painted into their own layer in field yards; painted again only when the snow has grown
   (once a play) or the zoom has changed a good deal. About one canvas pixel per screen pixel, at most 1600 wide */
function fvMoundLayer(ws,acc,sc2){const X0=-22,X1=122,Y0=-14,Y1=FV_FW+14,res=Math.min(sc2*Math.min(FV.dpr||1,1.5),1600/(X1-X0)),c=ws.ml;
  if(c&&Math.abs(c.acc-acc)<.004&&c.res>=res*.8&&c.res<=res*1.25)return c;
  const cv=c?c.cv:document.createElement('canvas'),w=Math.ceil((X1-X0)*res),h=Math.ceil((Y1-Y0)*res);if(cv.width!==w)cv.width=w;if(cv.height!==h)cv.height=h;
  const g=cv.getContext&&cv.getContext('2d');if(!g)return null;g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
  for(const d of ws.drifts){if(d.edge||acc<=d.th)continue;const f=clamp((acc-d.th)/(1-d.th+.14),0,1),e=f*f*(3-2*f),rxP=d.rx*res*(.62+.52*e),ryP=d.ry*res*(.62+.52*e);
    g.save();g.translate((d.x-X0)*res,(d.y-Y0)*res);g.rotate(d.ang);g.scale(1,ryP/Math.max(1,rxP));
    const mg=g.createRadialGradient(0,0,rxP*.08,0,0,rxP);
    mg.addColorStop(0,`rgba(248,252,255,${(.26+.3*e).toFixed(3)})`);mg.addColorStop(.62,`rgba(236,246,255,${(.14+.18*e).toFixed(3)})`);mg.addColorStop(1,'rgba(232,244,255,0)');
    g.fillStyle=mg;g.beginPath();g.arc(0,0,rxP,0,6.283);g.fill();g.restore();}
  return ws.ml={cv,acc,res,X0,Y0};}
function fvWeather(ctx,W,H,now,k,front,geo){
  const t=now/1000,ws=geo&&geo.ws,px=geo&&geo.px,py=geo&&geo.py,sc2=geo?geo.sc2:7;
  const prog=geo?geo.prog:.35,acc=k==='snow'?(.22+.74*Math.pow(prog,.78)):0;
  if(!front){
    if(k==='rain'){
      /* saturated wet turf wash + subtle stadium-light specular sheen */
      ctx.globalAlpha=1;
      ctx.fillStyle='rgba(5,18,30,.23)';ctx.fillRect(0,0,W,H);
      const sg=ctx.createLinearGradient(0,0,W,H);
      sg.addColorStop(0,'rgba(162,216,255,.075)');sg.addColorStop(.45,'rgba(120,185,235,.015)');sg.addColorStop(1,'rgba(160,214,255,.055)');
      ctx.fillStyle=sg;ctx.fillRect(0,0,W,H);
      if(ws&&px&&py){
        /* tackle ripples spreading across the wet turf */
        for(let i=0;i<ws.ripples.length;i++){
          const rp=ws.ripples[i],age=now-rp.born;if(age<0)continue;
          const u=age/rp.dur,e=1-(1-u)*(1-u);
          const rx2=(rp.r0+(rp.r1-rp.r0)*e)*sc2,ry2=rx2*.78;
          ctx.strokeStyle=`rgba(222,245,255,${((1-u)*.8*rp.amp).toFixed(3)})`;ctx.lineWidth=1.55*(1-u)+.45;
          ctx.beginPath();ctx.ellipse(px(rp.x),py(rp.y),rx2,ry2,0,0,6.283);ctx.stroke();
        }
      }
      ctx.globalAlpha=1;return;
    }
    /* SNOW BACK PASS: progressive snow blanket, sideline snowbanks, field snowdrifts, and player footprints */
    ctx.globalAlpha=1;
    /* the field is covered in white from kickoff and only gets whiter; the yard lines still show faintly through */
    const baseAl=geo?(.8+acc*.12):.22;
    ctx.fillStyle=`rgba(240,247,253,${baseAl.toFixed(3)})`;ctx.fillRect(0,0,W,H);
    if(ws&&px&&py){
      /* 1) growing field snow patches & piled sideline snowbanks (the soft patches change only from play to play: they are painted
         once into a layer of their own, which is laid over the field each frame; the same picture for a fraction of the work) */
      const ml=fvMoundLayer(ws,acc,sc2);
      for(let i=0;i<ws.drifts.length;i++){
        const d=ws.drifts[i];if(acc<=d.th||(ml&&!d.edge))continue;
        const f=clamp((acc-d.th)/(1-d.th+.14),0,1),e=f*f*(3-2*f);
        const sx=px(d.x),sy=py(d.y),rxP=d.rx*sc2*(.62+.52*e),ryP=d.ry*sc2*(.62+.52*e);
        if(sx+rxP*1.4<0||sx-rxP*1.4>W||sy+ryP*1.4<0||sy-ryP*1.4>H)continue;
        if(d.edge){
          /* sideline snowbank with cool winter shadow underside + bright piled crest */
          ctx.save();ctx.translate(sx,sy);ctx.rotate(d.ang);
          ctx.fillStyle=`rgba(146,182,218,${(.24*e+.06).toFixed(3)})`;
          ctx.beginPath();ctx.ellipse(1.2,1.3,rxP*1.04,ryP*1.06,0,0,6.283);ctx.fill();
          ctx.fillStyle=`rgba(248,252,255,${(.48*e+.22).toFixed(3)})`;
          ctx.beginPath();ctx.ellipse(0,0,rxP,ryP,0,0,6.283);ctx.fill();
          ctx.restore();
        }else{
          /* soft organic snow accumulation mound across the playing surface */
          ctx.save();ctx.translate(sx,sy);ctx.rotate(d.ang);ctx.scale(1,ryP/Math.max(1,rxP));
          const mg=ctx.createRadialGradient(0,0,rxP*.08,0,0,rxP);
          mg.addColorStop(0,`rgba(248,252,255,${(.26+.3*e).toFixed(3)})`);
          mg.addColorStop(.62,`rgba(236,246,255,${(.14+.18*e).toFixed(3)})`);
          mg.addColorStop(1,'rgba(232,244,255,0)');
          ctx.fillStyle=mg;ctx.beginPath();ctx.arc(0,0,rxP,0,6.283);ctx.fill();
          ctx.restore();
        }
      }
      if(ml)ctx.drawImage(ml.cv,px(ml.X0),py(ml.Y0),ml.cv.width/ml.res*sc2,ml.cv.height/ml.res*sc2);
      /* 2) player cleat footprints & tackle scuffs, which the falling snow gradually fills back in */
      const fRx=clamp(sc2*.2,1.3,2.3),fRy=clamp(sc2*.12,.8,1.4);
      const sRx=clamp(sc2*.64,3.4,6.2),sRy=clamp(sc2*.38,2.1,3.7);
      const dpr=FV.dpr||1,spS=fvPrintSprite('step',fRx,fRy,dpr),spC=fvPrintSprite('scuff',sRx,sRy,dpr);
      for(let i=0;i<ws.prints.length;i++){
        const pr=ws.prints[i],sx=px(pr.x),sy=py(pr.y);
        if(sx<-12||sx>W+12||sy<-12||sy>H+12)continue;
        const vis=fvPrintVis(ws,pr);
        if(vis<=.03)continue;
        const sp=pr.kind==='scuff'?spC:spS;
        if(sp){/* (one stamp per print: the two shades of the dent are drawn once into a small picture, turned and faded here) */
          const c=Math.cos(pr.ang)*dpr,sn=Math.sin(pr.ang)*dpr;ctx.setTransform(c,sn,-sn,c,sx*dpr,sy*dpr);ctx.globalAlpha=vis;ctx.drawImage(sp.cv,-sp.ox,-sp.oy,sp.w,sp.h);continue;}
        ctx.save();ctx.translate(sx,sy);ctx.rotate(pr.ang);
        if(pr.kind==='scuff'){
          ctx.fillStyle=`rgba(255,255,255,${(.4*vis).toFixed(3)})`;
          ctx.beginPath();ctx.ellipse(1.1,1.1,sRx*1.1,sRy*1.1,0,0,6.283);ctx.fill();
          ctx.fillStyle=`rgba(150,176,200,${(.3*vis).toFixed(3)})`;
          ctx.beginPath();ctx.ellipse(0,0,sRx*.96,sRy*.92,0,0,6.283);ctx.fill();
        }else{
          ctx.fillStyle=`rgba(255,255,255,${(.3*vis).toFixed(3)})`;
          ctx.beginPath();ctx.ellipse(.55,.55,fRx*1.05,fRy*1.08,0,0,6.283);ctx.fill();
          ctx.fillStyle=`rgba(128,156,184,${(.34*vis).toFixed(3)})`;
          ctx.beginPath();ctx.ellipse(0,0,fRx,fRy,0,0,6.283);ctx.fill();
        }
        ctx.restore();
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.globalAlpha=1;
      /* 3) the line of scrimmage and the first-down line sit under this layer, so the snow would bury them: draw them again on top */
      const cr=ctx.canvas.getBoundingClientRect(),fl=ctx.canvas.closest('.fld')||document;
      fl.querySelectorAll('.fl-ln').forEach(el=>{const r=el.getBoundingClientRect();if(!r.height)return;
        const x=r.left+r.width/2-cr.left,fd=el.classList.contains('fd');if(x<-4||x>W+4)return;
        ctx.globalAlpha=.92;ctx.fillStyle=fd?'#FFD83A':'#4EA3FF';ctx.fillRect(x-r.width/2,r.top-cr.top,r.width,r.height);});
      ctx.globalAlpha=1;
    }
    ctx.globalAlpha=1;return;
  }
  /* FRONT PASS: water splashes / snow puffs + multi-depth falling rain or snow */
  if(k==='snow'){
    if(ws&&px&&py&&ws.puffs.length){
      for(let i=0;i<ws.puffs.length;i++){
        const pf=ws.puffs[i],u=clamp((now-pf.born)/pf.dur,0,1),el=(now-pf.born)/1000;
        const x=px(pf.x+pf.vx*el),y=py(pf.y+pf.vy*el)-Math.sin(Math.PI*u)*3.5;
        const rad=pf.r0+(pf.r1-pf.r0)*u;
        ctx.globalAlpha=(1-u)*.62;ctx.fillStyle='#F4FAFF';
        ctx.beginPath();ctx.arc(x,y,rad,0,6.283);ctx.fill();
      }
    }
    /* (falling snow is drawn one shade at a time: every flake of a shade goes into one path, so a frame is a few dozen draws
       rather than several hundred; each flake keeps its own place, size and speed) */
    const far=fvFlakes('far',110,i=>.26+.24*fvH(i+31)),mid=fvFlakes('mid',150,i=>.46+.42*fvH(i+231)),
      nearH=fvFlakes('nearH',44,i=>.24+.18*fvH(i+431)),nearC=fvFlakes('nearC',44,i=>.68+.28*fvH(i+431));
    /* far fine flakes */
    ctx.fillStyle='#E4F1FF';
    for(const [al,ix] of far){ctx.globalAlpha=al;ctx.beginPath();for(const i of ix){
      const sp=10+fvH(i)*13,x=((fvH(i+99)*W+Math.sin(t*.65+i)*7+t*5)%W+W)%W,y=(fvH(i+7)*H+t*sp)%H,r=.6+.55*fvH(i+53);
      ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.283);}ctx.fill();}
    /* mid-ground drifting flakes (density increases as snow builds up) */
    ctx.fillStyle='#FFFFFF';
    const nMid=Math.round(100+acc*50);
    for(const [al,ix] of mid){ctx.globalAlpha=al;ctx.beginPath();for(const i of ix){if(i>=nMid)continue;
      const sp=17+fvH(i+200)*21,x=((fvH(i+299)*W+Math.sin(t*.95+i*1.3)*11+t*10)%W+W)%W,y=(fvH(i+207)*H+t*sp)%H,r=.95+1.05*fvH(i+253);
      ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.283);}ctx.fill();}
    /* near foreground hero flakes: a soft halo, then the flake */
    const nNear=Math.round(26+acc*18);
    const nearXY=i=>{const sp=30+fvH(i+400)*24;return [((fvH(i+499)*W+Math.sin(t*1.2+i*1.7)*15+t*16)%W+W)%W,(fvH(i+407)*H+t*sp)%H,1.7+1.15*fvH(i+453)];};
    ctx.fillStyle='#D6EBFF';
    for(const [al,ix] of nearH){ctx.globalAlpha=al;ctx.beginPath();for(const i of ix){if(i>=nNear)continue;const [x,y,rad]=nearXY(i),r=rad*1.65;ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.283);}ctx.fill();}
    ctx.fillStyle='#FFFFFF';
    for(const [al,ix] of nearC){ctx.globalAlpha=al;ctx.beginPath();for(const i of ix){if(i>=nNear)continue;const [x,y,r]=nearXY(i);ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,6.283);}ctx.fill();}
  }else{
    /* water splash droplets kicked up by wet cleats and tackles */
    if(ws&&px&&py&&ws.splashes.length){
      for(let i=0;i<ws.splashes.length;i++){
        const sp=ws.splashes[i],u=clamp((now-sp.born)/sp.dur,0,1),el=(now-sp.born)/1000;
        const drag=1-u*.32,x=px(sp.x+sp.vx*el*drag),y=py(sp.y+sp.vy*el*drag)-Math.max(0,sp.vz*el-7.5*el*el)*sc2*.85;
        ctx.globalAlpha=(1-u)*.88;ctx.fillStyle='#DCF3FF';
        ctx.beginPath();ctx.arc(x,y,sp.sz*(1-u*.35),0,6.283);ctx.fill();
        ctx.globalAlpha=(1-u)*.42;ctx.strokeStyle='#A6DCFF';ctx.lineWidth=.8;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-sp.vx*.85,y-sp.vy*.85+1.2);ctx.stroke();
      }
    }
    /* turf impact raindrop sparkles */
    ctx.strokeStyle='#D6EEFF';ctx.lineWidth=.85;
    for(let i=0;i<16;i++){
      const cyc=t*2.1+fvH(i+500)*5,fl=Math.floor(cyc),u=cyc-fl;
      if(u>.55)continue;
      const k2=u/.55,rx=fvH(i*19+fl*37)*W,ry=fvH(i*41+fl*73)*H;
      ctx.globalAlpha=(1-k2)*.36;ctx.beginPath();ctx.ellipse(rx,ry,1.1+k2*3.4,.8+k2*2.2,0,0,6.283);ctx.stroke();
    }
    /* far fine rain (one path per shade, as for the snow) */
    const WW=W+50;
    ctx.strokeStyle='#B8D8F4';ctx.lineWidth=.85;ctx.lineCap='round';
    for(const [al,ix] of fvFlakes('rainF',58,i=>.14+.14*fvH(i+31))){ctx.globalAlpha=al;ctx.beginPath();for(const i of ix){
      const sp=230+fvH(i)*120,x=((fvH(i+99)*WW-t*62)%WW+WW)%WW-25,y=(fvH(i+7)*H+t*sp)%H;
      ctx.moveTo(x,y);ctx.lineTo(x-2.1,y+8);}ctx.stroke();}
    /* near glossy rain streaks */
    ctx.strokeStyle='#DCF0FF';ctx.lineWidth=1.2;
    for(const [al,ix] of fvFlakes('rainN',48,i=>.26+.26*fvH(i+331))){ctx.globalAlpha=al;ctx.beginPath();for(const i of ix){
      const sp=350+fvH(i+300)*170,x=((fvH(i+399)*WW-t*96)%WW+WW)%WW-25,y=(fvH(i+307)*H+t*sp)%H;
      ctx.moveTo(x,y);ctx.lineTo(x-3.3,y+12.5);}ctx.stroke();}
  }
  ctx.globalAlpha=1;
}
function fvKickTag(S){
  const top=document.querySelector('#live .fl-top');if(!top||top.querySelector('.fl-res.kick.wait'))return;
  const k=document.createElement('b');k.className='fl-res kick wait';k.style.left=fldX(S.dir>0?104:-4)+'%';k.textContent='…';top.appendChild(k);
}
