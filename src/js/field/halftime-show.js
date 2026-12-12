/* ---- the Gridiron Bowl halftime show: a stage at midfield, a crowd on the turf, lights and fireworks, all drawn on
   the same canvas as the players. It gets its own beat between the second quarter and the second-half kickoff. ---- */
function halfPend(g,L){
  const P=g.plays,n=L.idx;
  return !!(g.neutral&&L.speed!==3&&n>0&&n<P.length&&P[n-1].type==='note'&&P[n-1].txt==='Halftime'&&L.halfDone!==n&&!liveCalm());   /* (the 60-second recap skips the halftime show) */
}
function fvShowStart(g,ms){
  const r=seeded(g.id*71+5),A=T(g.a),H=T(g.h),cols=[A.color,H.color,A.c2||'#FFFFFF',H.c2||'#FFFFFF','#FFFFFF','#FFE27A','#9AD8FF'];
  const fans=[];for(let i=0;i<330;i++){const a=r()*6.2832,d=Math.sqrt(r());fans.push({a,d,c:cols[Math.floor(r()*cols.length)],ph:r()*6.28,sp:5+r()*3,lit:r()<.28});}
  const booms=[];for(let i=0;i<9;i++)booms.push({t:.9+i*(ms/1000-2)/9+r()*.3,x:.08+r()*.84,y:.12+r()*.76,h:Math.floor(r()*360),n:14+Math.floor(r()*8)});
  FV.show={t0:performance.now(),ms,fans,booms};
  fvKick();
}
function fvShowDraw(ctx,W,H,now,px,py){
  const sh=FV.show;if(!sh)return false;
  const el=now-sh.t0;if(el>=sh.ms){FV.show=null;return false;}
  const t=el/1000,a=Math.min(1,el/450,(sh.ms-el)/550),hue=(t*70)%360,beat=(t*2)%1,cx=px(50),cy=py(26.67);
  const sw=Math.max(40,px(59)-px(41)),shh=H*.3;
  ctx.save();
  ctx.globalAlpha=a*.8;ctx.fillStyle='#04060C';ctx.fillRect(0,0,W,H);
  /* sweeping beams from the stage */
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<8;i++){const ang=i/8*6.2832+Math.sin(t*1.3+i*1.7)*.5+t*.25,len=W*.52,sp=.11,h=(hue+i*45)%360;
    const g=ctx.createRadialGradient(cx,cy,4,cx,cy,len);g.addColorStop(0,`hsla(${h},100%,68%,.42)`);g.addColorStop(1,`hsla(${h},100%,60%,0)`);
    ctx.globalAlpha=a;ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(cx,cy);ctx.lineTo(cx+Math.cos(ang-sp)*len,cy+Math.sin(ang-sp)*len*.62);ctx.lineTo(cx+Math.cos(ang+sp)*len,cy+Math.sin(ang+sp)*len*.62);ctx.closePath();ctx.fill();}
  /* a soft pulse on the beat (twice a second, kept gentle) */
  ctx.globalAlpha=a*.1*(1-beat)*(1-beat);ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,W,H);
  ctx.globalCompositeOperation='source-over';
  /* the crowd on the turf, bouncing, a few holding up lights */
  const rx=W*.4,ry=H*.47,jump=1+(1-beat)*1.4;
  for(const f of sh.fans){const d=.28+f.d*.72,x=cx+Math.cos(f.a)*rx*d,y0=cy+Math.sin(f.a)*ry*d;
    if(Math.abs(x-cx)<sw/2+5&&Math.abs(y0-cy)<shh/2+5)continue;
    const y=y0-Math.abs(Math.sin(t*f.sp+f.ph))*1.5*jump;
    ctx.globalAlpha=a*.95;ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(x,y,1.9,0,6.283);ctx.fill();
    if(f.lit){ctx.globalAlpha=a*(.45+.55*Math.sin(t*4+f.ph));ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(x+1.2,y-2.2,.9,0,6.283);ctx.fill();}}
  /* the stage: dark deck, neon edge, a runway out to each side */
  ctx.globalAlpha=a;const edge=`hsl(${hue},100%,62%)`;
  const rr=(x,y,w,h,r)=>{ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h);};
  ctx.fillStyle='#0B0C16';rr(cx-sw*.95,cy-4,sw*1.9,8,4);ctx.fill();
  ctx.shadowColor=edge;ctx.shadowBlur=10;ctx.fillStyle='#10111E';rr(cx-sw/2,cy-shh/2,sw,shh,5);ctx.fill();ctx.shadowBlur=0;
  ctx.strokeStyle=edge;ctx.lineWidth=1.6;rr(cx-sw/2,cy-shh/2,sw,shh,5);ctx.stroke();
  ctx.globalAlpha=a*.5;ctx.strokeStyle=`hsl(${(hue+180)%360},100%,65%)`;ctx.lineWidth=.8;for(let i=1;i<5;i++){ctx.beginPath();ctx.moveTo(cx-sw/2+sw*i/5,cy-shh/2+2);ctx.lineTo(cx-sw/2+sw*i/5,cy+shh/2-2);ctx.stroke();}
  /* strobes along the stage edge: small, fast, one at a time */
  ctx.globalCompositeOperation='lighter';
  for(let i=0;i<8;i++){const on=Math.floor(t*9)%8===i||Math.floor(t*9+4)%8===i;if(!on)continue;const x=cx-sw/2+sw*(i%4+.5)/4,y=i<4?cy-shh/2:cy+shh/2;
    const g=ctx.createRadialGradient(x,y,0,x,y,11);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.globalAlpha=a;ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,11,0,6.283);ctx.fill();}
  ctx.globalCompositeOperation='source-over';
  /* the act: a singer working the front of the stage, the band behind, dancers on the runways */
  const glow=(x,y,r,c)=>{ctx.shadowColor=c;ctx.shadowBlur=7;ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,6.283);ctx.fill();ctx.shadowBlur=0;};
  ctx.globalAlpha=a;
  [['#FF3D9A',-.3,-.22],['#3DD6FF',0,-.3],['#FFE53D',.3,-.22]].forEach(([c,dx,dy],i)=>glow(cx+sw*dx,cy+shh*dy-Math.abs(Math.sin(t*6+i))*1.2,2.3,c));
  glow(cx+Math.sin(t*1.6)*sw*.3,cy+shh*.2-Math.abs(Math.sin(t*5))*1.4,2.9,'#FFFFFF');
  for(let i=0;i<8;i++){const sd=i<4?-1:1,k=i%4;glow(cx+sd*(sw*.56+k*sw*.1),cy+Math.sin(t*5+k*.9)*2.6,1.7,i%2?'#FF9AD0':'#9AE8FF');}
  /* flame jets at the corners */
  ctx.globalCompositeOperation='lighter';
  [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([sx,sy],i)=>{const on=(t+i*.25)%1.5<.55;if(!on)return;for(let k=0;k<7;k++){const u=((t*3+k/7)%1),x=cx+sx*sw/2+sx*u*5+Math.sin(k*9+t*20)*1.5,y=cy+sy*shh/2+sy*u*13;
    ctx.globalAlpha=a*(1-u);ctx.fillStyle=k%2?'#FFB03A':'#FFE9A0';ctx.beginPath();ctx.arc(x,y,2.2*(1-u)+.6,0,6.283);ctx.fill();}});
  /* fireworks over the field */
  for(const b of sh.booms){const u=(t-b.t)/.95;if(u<0||u>1)continue;const x0=b.x*W,y0=b.y*H,rad=30*(1-(1-u)*(1-u));
    for(let k=0;k<b.n;k++){const an=k/b.n*6.2832;ctx.globalAlpha=a*(1-u);ctx.fillStyle=`hsl(${(b.h+k*9)%360},100%,${70-u*15}%)`;ctx.beginPath();ctx.arc(x0+Math.cos(an)*rad,y0+Math.sin(an)*rad*.8+u*u*5,1.7*(1-u)+.5,0,6.283);ctx.fill();}
    ctx.globalAlpha=a*(1-u)*(u<.15?1:.0);ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(x0,y0,7,0,6.283);ctx.fill();}
  ctx.globalCompositeOperation='source-over';
  /* the billing */
  ctx.globalAlpha=a;ctx.font='800 11px "Saira Condensed","Arial Narrow",sans-serif';ctx.textBaseline='middle';ctx.textAlign='center';
  if(ctx.letterSpacing!==undefined)ctx.letterSpacing='1.5px';
  const label=`${CUP} HALFTIME SHOW`.toUpperCase(),tw=ctx.measureText(label).width+44;
  ctx.fillStyle='rgba(6,8,14,.82)';rr(W/2-tw/2,5,tw,17,8.5);ctx.fill();ctx.strokeStyle=edge;ctx.lineWidth=1;rr(W/2-tw/2,5,tw,17,8.5);ctx.stroke();
  ctx.fillStyle='#FFFFFF';ctx.fillText(label,W/2+8,14);ctx.fillStyle='#FF3B3B';ctx.beginPath();ctx.arc(W/2-tw/2+11,13.5,2.6*(.7+.3*Math.sin(t*6)),0,6.283);ctx.fill();
  if(ctx.letterSpacing!==undefined)ctx.letterSpacing='0px';ctx.textAlign='left';
  ctx.restore();
  return true;
}
function patTag(pa){
  const top=document.querySelector('#live .fl-top');if(!top||!pa)return;
  const b=document.createElement('b');b.className='fl-res kick '+(pa.ok?'good':'bad');b.style.left=clamp(fldX(physAbs(pa.s,104)),6,94)+'%';
  b.textContent=pa.two?(pa.ok?'TWO POINTS':'NO GOOD'):(pa.ok?'GOOD':'NO GOOD');top.appendChild(b);
}
/* play a script (the kickoff before play n, play n itself, or the try after it) over `ms` */
function fvRun(g,n,ko,ms){
  const S=fvScript(g,n,ko);{const real=S.rt?S.rdur:S.dur*FV_T;/* the plan only had the scene's first sketch (a few percent short, sometimes 15%); the scene itself plays at the exact length the script was solved for, so no man is ever run faster than his own top speed (Fast plays it at 3x) */if(real>0&&S.rt)ms=real/(UI.live&&UI.live.speed===2?3:1);}const key=g.id+':'+n+':'+(ko===2?'pat':ko?'ko':'fly');FV.runKey=key;
  document.querySelectorAll('#live .fl-top .fl-res').forEach(e=>e.remove());
  FV.key=key;fvStart(S,ms,false,200,0,false);return ms;
}
/* after every render: put the canvas back on the new field and make sure the right scene is on it */
function fvSync(g,L,done,half){
  if(!fvMount())return;
  if(!FV.col||FV.colG!==g.id){FV.col=fvColors(g);FV.colG=g.id;if(FV.gid!==g.id){FV.sc.clear();FV.gid=g.id;FV.drawn.clear();FV.ghost=[];FV.scene=null;FV.key='';FV.cam.ok=0;FV.ballD=null;}}
  if((L.ph==='spot'||L.ph==='kospot')&&FV.spot){try{fvDraw(performance.now());}catch(e){softErr('fvDraw',e);}fvKick();return;}
  const P=g.plays,n=L.idx;let key='off',S=null;
  if(!done&&!half){
    const pend=patPend(g,L);
    if((L.ph==='fly'||L.ph==='ko'||L.ph==='pat')&&FV.scene&&FV.key===FV.runKey)key=FV.key;
    else if(L.ph==='kopen'&&FV.key!=='off'&&!liveCalm())key=FV.key;
    else if(pend){key=g.id+':'+pend.i+':setp';S=fvScript(g,pend.i,2);}
    else if(penInPlay(g,n)&&FV.key!=='off'&&!liveCalm())key=FV.key;   /* (a flag on the play: everyone stays where the play ended until the card has been read) */
    else{
      let j=n;while(j<P.length&&P[j].type==='note'&&!onsideOf(P[j])&&!isKickFoul(P[j]))j++;
      if(j<P.length){
        const pl=livePlan(g,L),ko=!onsideOf(P[j])&&pl[j].ko>0&&L.koDone!==j&&!liveCalm();
        key=g.id+':'+j+':set'+(ko?'k':'');S=fvScript(g,j,ko?1:0);
        {const dx=!ko&&j===n+1&&!liveCalm()?penPre(g,n):0;if(dx){key+=':pre';S=fvShift(S,dx);}}   /* (a foul before the snap: they line up where they were, the flag flies, then the ball is moved) */
      }
    }
  }
  if(key!==FV.key){
    FV.key=key;
    if(!S){const now=performance.now();FV.ghost=[];FV.drawn.forEach(v=>FV.ghost.push({...v,t0:now}));FV.drawn.clear();FV.scene=null;FV.ballD=null;FV.trail=[];}
    else{
      const nb=FV.nb||0,old=FV.scene&&FV.scene.S,far=liveCalm()||!old||old.kick||S.kick||old.pat||S.pat||old.ot!==S.ot||Math.abs(old.P0-S.P0)>24||!FV.drawn.size;
      let far2=far;if(!far2){const dl0=Math.min(300,nb*.3),bl0=clamp(nb-dl0-70,260,1200);let mx=0;S.act.forEach(a=>{const v=FV.drawn.get(a.key);if(v)mx=Math.max(mx,Math.hypot(a.k[0].x-v.x,a.k[0].y-v.y));});if(mx>8.5*(bl0/1000)+1.2)far2=true;}   /* (Fast: they jog back at its 3x pace, like everything else) */
      const delay=far2?0:Math.min(300,nb*.3),blend=far2?0:clamp(nb-delay-70,260,1200);
      fvStart(S,1,true,blend,delay,far2);
    }
    FV.nb=0;
  }
  try{fvDraw(performance.now());}catch(e){softErr('fvDraw',e);}
  fvKick();
}
/* after the play lands: first-down flash, incompletions, and the kick verdict */
function liveAfter(g,n){
  const p=g.plays[n],fld=document.querySelector('#live .fld'),top=document.querySelector('#live .fl-top');if(!p||!fld||!top||p.type==='note')return;
  const tag=(txt,cls,x)=>{const b=document.createElement('b');b.className='fl-res '+cls;b.style.left=clamp(x,6,94)+'%';b.textContent=txt;top.appendChild(b);};
  const post=p.post||[];
  if((p.type==='run'||p.type==='pass')&&post[0]===p.pos&&post[2]===1){tag('FIRST DOWN','fd',fldX(physAbs(p.pos,Math.min(100,p.yl+p.togo))));
    const ln=fld.querySelector('.fl-ln.fd');if(ln)ln.classList.add('flash');}
  else if(p.type==='inc')tag('INCOMPLETE','inc',fldX(physAbs(p.pos,p.yl)));
  else if(p.type==='fg'||p.type==='miss')tag(p.type==='fg'?'GOOD':'NO GOOD','kick '+(p.type==='fg'?'good':'bad'),fldX(physAbs(p.pos,104)));
}
const spIcon=n=>`<svg class="spi" viewBox="0 0 ${8*n+3} 12" width="${8*n+3}" height="12" aria-hidden="true">${Array.from({length:n},(_,i)=>`<path d="M${1.5+i*8} 1l7.5 5-7.5 5z"/>`).join('')}</svg>`;
const hlIcon=`<svg class="spi" viewBox="0 0 13 12" width="13" height="12" aria-hidden="true"><path d="M6.5.6l1.7 3.6 3.9.5-2.9 2.7.8 3.9-3.5-2-3.5 2 .8-3.9L.9 4.7l3.9-.5z"/></svg>`;
function liveState(g,n){
  const P=g.plays,next=P[n],last=P[n-1];
  if(next)return {q:next.q,clk:next.clk,pos:next.pos,yl:next.yl,down:next.down,togo:next.togo,note:next.type==='note'};
  return {q:last.q,clk:0,pos:last.post[0],yl:last.post[1],down:last.post[2],togo:last.post[3],final:true};
}
/* the Teams tab: the same rows, bars and order for a finished game and a game in progress */
function teamStatsRows(tt){
  const defs=[['Total yards',t=>t.pY+t.rY],['Passing',t=>t.pY],['Rushing',t=>t.rY],...(tt[0].fd!=null?[['First downs',t=>t.fd]]:[]),['Plays',t=>t.plays],['Sacks allowed',t=>t.sk,1],['Turnovers',t=>t.to,1],...(tt[0].pen!=null?[['Penalties',t=>t.pen,1],['Penalty yards',t=>t.penY,1]]:[]),...(tt[0].top!=null?[['Possession',t=>t.top,0,1]]:[])];
  return defs.map(([l,f,low,clk])=>{const a=f(tt[0])||0,h=f(tt[1])||0,pa=Math.max(0,a),ph=Math.max(0,h),tot=pa+ph;
    return {l,av:clk?fmtTop(a):String(a),hv:clk?fmtTop(h):String(h),aw:low?a<h:a>h,hw:low?h<a:h>a,ap:tot?pa/tot*100:0,hp:tot?ph/tot*100:0};});}
function teamStatsHTML(A,H,tt,gid,cols){
  const rows=teamStatsRows(tt),C=cols||[A.color,H.color];
  return `<div class="gx-ts"${gid!=null?` data-g="${gid}"`:''}><div class="gx-tsh"><span>${badge(A,'xs')}${A.abbr}</span><span>${H.abbr}${badge(H,'xs')}</span></div>${rows.map(r=>
    `<div class="gx-tr"><div class="gx-tl"><b class="${r.aw?'w':''}">${r.av}</b><span>${r.l}</span><b class="${r.hw?'w':''}">${r.hv}</b></div><div class="gx-tb"><i style="width:${r.ap}%;background:${C[0]}"></i><i style="width:${r.hp}%;background:${C[1]}"></i></div></div>`).join('')}</div>`;}
function teamStatsPatch(ts,tt){
  const rows=teamStatsRows(tt),trs=ts.querySelectorAll('.gx-tr');
  if(trs.length!==rows.length)return false;
  rows.forEach((r,idx)=>{const tr=trs[idx],bs=tr.querySelectorAll('.gx-tl b'),is=tr.querySelectorAll('.gx-tb i');
    if(bs.length<2||is.length<2)return;
    if(bs[0].textContent!==r.av)bs[0].textContent=r.av;
    if(bs[1].textContent!==r.hv)bs[1].textContent=r.hv;
    bs[0].classList.toggle('w',r.aw);bs[1].classList.toggle('w',r.hw);
    is[0].style.width=r.ap+'%';is[1].style.width=r.hp+'%';});
  return true;}
/* team totals through the first n plays, counted the way the final box score counts them */
function liveTT(g,n){const P=g.plays,tt=[0,1].map(()=>({pY:0,rY:0,plays:0,to:0,sk:0,fd:0,top:0,pen:0,penY:0}));
  for(let i=0;i<n;i++){const p=P[i];
    if(p.pen&&p.pt!=null){tt[p.pt].pen++;tt[p.pt].penY+=p.py||0;}
    if(p.type!=='note'&&p.pos!=null){const nx=P[i+1];if(i+1<n||n>=P.length)tt[p.pos].top+=nx&&nx.q===p.q?Math.max(0,p.clk-nx.clk):Math.max(0,p.clk);}
    if(p.nul||p.pos==null)continue;
    if(!['note','punt','fg','miss'].includes(p.type))tt[p.pos].plays++;
    if(p.type==='fum'||p.type==='int')tt[p.pos].to++;else if(p.type==='punt'&&p.m&&p.m.muff)tt[1-p.pos].to++;else if(p.kf)tt[p.kf-1].to++;
    if(p.type==='sack'||((p.type==='fum'&&p.m&&p.m.sf)||(p.type==='safety'&&p.m&&p.m.sk)))tt[p.pos].sk++;
    if(((p.type==='run'||p.type==='pass')&&p.post&&p.post[0]===p.pos&&p.post[2]===1)||p.type==='td')tt[p.pos].fd++;else if(p.pfd)tt[p.pos].fd++;}
  const {tot}=liveAgg(g,n);tt.forEach((t,k)=>{t.pY=tot[k].pY;t.rY=tot[k].rY;});return tt;}
function liveAgg(g,n){
  const agg=[{},{}],tot=[{pY:0,rY:0},{pY:0,rY:0}];   /* (only the yards are read: liveTT counts plays, turnovers, sacks and flags itself) */
  for(let i=0;i<n;i++){const p=g.plays[i];
    for(const [pid,k,v,sd] of p.d){const o=agg[sd][pid]||(agg[sd][pid]={});o[k]=(o[k]||0)+v;
      if(k==='pY'||k==='rY')tot[sd][k]+=v;}}
  return {agg,tot};
}
function liveWP(g,n){
  const P=g.plays,st=liveState(g,n),sc=n?P[n-1].sc:[0,0];
  if(st.final)return sc[1]>sc[0]?1:sc[1]<sc[0]?0:.5;
  const t=st.q<4?(3-st.q)*900+st.clk:Math.max(45,st.clk*.5),f=t/3600,diff=sc[1]-sc[0];
  const npo=st.note&&P[n]&&Array.isArray(P[n].post)&&P[n].post[1]!=null?P[n].post:null,ep=npo?((npo[1]/100)*5.5-.6)*(npo[0]===1?1:-1):st.note?0:((st.yl/100)*5.5-.6)*(st.pos===1?1:-1),base=((g.ovr?g.ovr[1]-g.ovr[0]:0)*PPO+(g.neutral?0:1.5))*f;   /* the pre-game edge: the same points per OVR the projections use */
  const z=(diff+ep+base)/(13*Math.sqrt(f)+.9);return 1/(1+Math.exp(-1.75*z));
}
function keyPid(p){const pr=p.type==='td'?['rT','cT','pT']:p.type==='int'?['dI']:p.type==='sack'?['sk']:p.type==='fg'||p.type==='miss'?['fg','fga']:['cY','rY','pY'];
  for(const k of pr){const d=(p.d||[]).filter(x=>x[1]===k).sort((a,b)=>b[2]-a[2])[0];if(d)return d[0];}return null;}
function playGain(p){if(p.type==='td')return 100-p.yl;if(p.type==='fum'&&p.m&&p.m.fg!=null)return p.m.fg;if(p.post&&['run','pass','sack'].includes(p.type)){if(p.post[0]===p.pos)return p.post[1]-p.yl;if(/turnover on downs/i.test(p.txt||''))return (100-p.post[1])-p.yl;}return null;}
function liveDrives(g,n){const D=[];let cur=null;
  for(let i=0;i<n;i++){const p=g.plays[i];
    if(p.type==='note'&&!((p.pen||(p.decl&&p.kor))&&p.pos!=null)){if(cur)cur.items.push(i);else D.push(cur={pos:null,items:[i],start:p});if(/^Halftime|regulation/.test(p.txt))cur=null;continue;}   /* the second half starts a new drive */
    if(!cur||cur.pos!==p.pos){cur={pos:p.pos,items:[],start:p};D.push(cur);}
    cur.items.push(i);cur.end=p;}
  D.forEach(d=>{if(d.pos==null)return;const ps=d.items.map(i=>g.plays[i]).filter(p=>p.type!=='note'),e=ps[ps.length-1];if(!e)return;
    d.n=ps.filter(p=>!['punt','fg','miss'].includes(p.type)).length;
    /* the drive starts at its first snap, a flagged one included: a foul's note carries the spot after it, so step back */
    const f0=d.items.map(i=>g.plays[i]).find(p=>p.type!=='note'||p.pen)||ps[0],y0=f0.pen&&f0.type==='note'?f0.yl+(f0.pt===d.pos?(f0.py||0):-(f0.py||0)):f0.yl;
    const endY=e.type==='td'?100:e.post&&e.post[0]===d.pos?e.post[1]:e.post&&(e.type==='run'||e.type==='pass'||(e.type==='fum'&&!(e.m&&e.m.rt)))?100-e.post[1]:e.yl;   /* downs or a fumble: the ball changed hands where the last play ended */d.yds=endY-y0;
    d.secs=Math.max(0,(e.q-f0.q)*900+(f0.clk-e.clk));
    d.res={td:'Touchdown',fg:'Field goal',miss:'Missed FG',punt:'Punt',int:'Interception',fum:'Fumble',safety:'Safety'}[e.type]||(e.post&&e.post[0]!==d.pos?'Downs':'');});
  return D;}
const PT_LBL={kneel:'Kneel',spike:'Spike',pass:'Pass',inc:'Inc',run:'Run',sack:'Sack',int:'INT',fum:'Fumble',punt:'Punt',fg:'FG',miss:'No good',td:'TD',safety:'Safety'};
function liveMoment(g,i){const p=g.plays[i];const os=onsideOf(p);if(os)return {k:os.own?'ONSIDE RECOVERY':'KICK RECOVERED',s:os.rec};if(!p||p.type==='note')return null;if(p.nul)return null;   /* (a flag that wipes out the play has its own card, after the play, with the call) */const pr=i?g.plays[i-1].sc:[0,0],d=[p.sc[0]-pr[0],p.sc[1]-pr[1]],sd=d[0]>0?0:d[1]>0?1:null;
  if(p.type==='td'||(sd!=null&&d[sd]>=6))return {k:'TOUCHDOWN',s:sd??p.pos};
  if(p.type==='fg')return {k:'FIELD GOAL',s:sd??p.pos};
  if(p.type==='safety')return {k:'SAFETY',s:sd??1-p.pos};
  if(p.type==='int')return {k:'INTERCEPTED',s:1-p.pos};
  if(p.type==='fum')return {k:'FUMBLE',s:1-p.pos};
  if(p.type==='miss')return {k:'NO GOOD',s:p.pos,sm:1};
  if(p.down===4&&['run','pass','inc','sack'].includes(p.type)&&p.post&&p.post[0]!==p.pos)return {k:'TURNOVER ON DOWNS',s:p.pos,sm:1,team:1};
  const gn=playGain(p);if(gn!=null&&gn>=30)return {k:`BIG PLAY +${gn}`,s:p.pos,sm:1};
  return null;}
