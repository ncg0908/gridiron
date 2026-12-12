/* ---- league scoreboard ----
   The week is already simulated; this replays every game's scoring log on one clock (about ten seconds).
   games: the week's or round's games · ttl: header text · doneId: a game already watched live, shown as a final from the start */
let sbRun=null;
const SB_MS=10000;
function sbOpen(games,ttl,doneId){
  games=(games||[]).filter(g=>g&&g.played&&g.log);if(!games.length||sbRun)return false;
  if(!games.some(g=>g.id!==doneId))return false;
  const ut=G.user>=0?T(G.user):null,mine=g=>!!ut&&(g.h===G.user||g.a===G.user),po=games.some(g=>g.conf!=null||g.neutral||g.po2);
  const hero=games.find(mine)||(games.length===1?games[0]:null);
  const isDiv=g=>!po&&ut&&g!==hero&&[g.h,g.a].some(id=>T(id).conf===ut.conf&&T(id).div===ut.div);
  /* playoff rounds without your team: the games stack as full cards (wild card: six wide rows) rather than sitting side by side */
  const heroes=hero?[hero]:po&&games.length<=4?games.slice():[],noTick=heroes.length>2,rest=games.filter(g=>!heroes.includes(g)),dv=rest.filter(isDiv),ot=rest.filter(g=>!isDiv(g));
  const anyOT=games.some(g=>g.ot&&g.id!==doneId),REG=anyOT?.9:1;
  const S=games.map(g=>{const k=g===hero?1:.925+.075*(((g.id+1)*2654435761>>>0)/4294967296);let last=0;
    const ev=g.log.map(e=>{let t;if(e.q<4)t=(e.q*900+(900-e.c))/3600*REG*k;else{const L=e.c>600?900:600;t=REG*k+(1-REG*k)*clamp((L-e.c)/L,.12,.9);}t=Math.max(t,last);last=t;return {t,side:e.tid===g.a?0:1,sc:e.sc,txt:e.txt};});
    return {g,k,ev,i:0,sc:[0,0],end:g.ot?Math.min(1,last+.03):REG*k,fin:false,q:-1,pre:g.id===doneId};});
  const rec=t=>{if(t.asg)return 'All-Stars';if(po)return '';const g=games.find(x=>x.h===t.id||x.a===t.id),w=g&&g.w===t.id;return `${t.w-(w?1:0)}–${t.l-(w?0:1)}`;};
  const side=(g,i,big)=>{const t=T(i?g.h:g.a),me=t.id===G.user;return big
    ?`<div class="lsb-ht${me?' me':''}" data-side="${i}" style="--tc:${t.color};--tp:${teamPop(t)}"><i class="lsb-fx"></i><span class="lsb-hl">${logoSVG(t)}</span><b>${t.abbr}</b><small>${rec(t)||(g.neutral?'Neutral':i?'Home':'Away')}</small></div>`
    :`<span class="lsb-r" data-side="${i}" style="--tc:${t.color};--tp:${teamPop(t)};--tpi:${lumOf(teamPop(t))>.42?'#10141A':'#FFFFFF'}"><i class="lsb-fx"></i><span class="lsb-lg">${logoSVG(t)}</span><b>${t.abbr}</b><em class="lsb-ev"></em><span class="lsb-n">0</span></span>`;};
  const tile=g=>`<div class="lsb-g${po?' wide':''}" data-g="${g.id}"><span class="lsb-rows">${side(g,0)}${side(g,1)}</span><em class="lsb-st">Q1</em></div>`;
  const heroH=g=>`<div class="lsb-hero" data-g="${g.id}"><div class="lsb-hrow">${side(g,0,1)}<div class="lsb-hs"><span class="lsb-n" data-n="0">0</span><span class="lsb-hst">Q1</span><span class="lsb-n" data-n="1">0</span></div>${side(g,1,1)}</div>${noTick?'':`<div class="lsb-tick"><span>${g.neutral?'The '+CUP+' is under way':mine(g)?'Kickoff. Your game leads the board.':'Kickoff'}</span></div>`}</div>`;
  const el=document.createElement('div');el.className='lsb';el.id='lsb';el.setAttribute('role','dialog');el.setAttribute('aria-label',ttl+' scoreboard');
  el.innerHTML=`<div class="lsb-in"><div class="lsb-top"><span class="lsb-live"><i></i><span>Live</span></span><span class="lsb-ttl${ttl.length>18?' lsb-tsm':''}">${ttl}</span><button class="lsb-skip" type="button">Skip</button></div>
    <div class="lsb-scroll"><div class="lsb-body">${heroes.map(heroH).join('')}${dv.length?`<div class="lsb-lab">Your division</div><div class="lsb-grid">${dv.map(tile).join('')}</div>`:''}${ot.length?`${heroes.length||dv.length?`<div class="lsb-lab">${po?'Also playing':'Around the league'}</div>`:''}<div class="lsb-grid${po?' one':''}">${ot.map(tile).join('')}</div>`:''}</div></div>
    <div class="lsb-bot"><div class="lsb-meta"><span class="lsb-q">1st quarter</span><b class="lsb-p">0%</b></div><div class="lsb-bar"><i class="lsb-fill"></i>${[.25,.5,.75].concat(anyOT?[1]:[]).map(x=>`<em style="left:${(x*REG*100).toFixed(2)}%"></em>`).join('')}</div></div></div>`;
  document.body.appendChild(el);document.body.style.overflow='hidden';document.body.classList.add('sbon');bgSync();
  S.forEach(s=>{const n=el.querySelector(`[data-g="${s.g.id}"]`);s.el=n;s.big=n.classList.contains('lsb-hero');
    s.rows=[0,1].map(i=>n.querySelector(`[data-side="${i}"]`));s.nums=s.big?[0,1].map(i=>n.querySelector(`[data-n="${i}"]`)):s.rows.map(r=>r.querySelector('.lsb-n'));
    s.st=n.querySelector(s.big?'.lsb-hst':'.lsb-st');s.tick=s.big?n.querySelector('.lsb-tick'):null;});
  const an=(n,kf,o)=>{try{n.animate(kf,o);}catch(e){/* harmless: no Web Animations support: the element simply does not animate */}};
  const setFinal=s=>{if(s.fin)return;s.fin=true;s.sc=[s.g.as,s.g.hs];s.nums.forEach((n,i)=>n.textContent=s.sc[i]);s.el.classList.add('fin');
    /* a finished game opens its box score */
    s.el.dataset.act='game';s.el.dataset.v=s.g.id;s.el.setAttribute('role','button');s.el.setAttribute('aria-label',`${T(s.g.a).abbr} at ${T(s.g.h).abbr}, final. Open the box score`);
    const w=s.g.hs>s.g.as?1:0;s.rows[1-w].classList.add('lose');if(s.big)s.nums[1-w].classList.add('lose');
    s.st.innerHTML=s.big?`Final${s.g.ot?'<br>OT':''}`:s.g.ot?'F/OT':'F';
    if(s.tick){const W=T(s.g.w),L=T(s.g.l);s.tick.innerHTML=`<b>Final${s.g.ot?' · Overtime':''}</b><span>${W.city} ${W.name} ${Math.max(s.g.hs,s.g.as)}, ${L.city} ${L.name} ${Math.min(s.g.hs,s.g.as)}</span>`;}
    {const wc=teamPop(T(s.g.w!=null?s.g.w:(w?s.g.h:s.g.a)));s.el.style.setProperty('--wp',wc);
    if(!s.pre)an(s.el,[{boxShadow:`0 0 0 2px ${wc}`},{boxShadow:`0 0 0 2px ${wc}00`}],{duration:900,easing:'ease-out'});}};
  const score=(s,e)=>{const d=e.sc[e.side]-s.sc[e.side],pc=teamPop(T(e.side?s.g.h:s.g.a));s.sc=e.sc.slice();const n=s.nums[e.side],r=s.rows[e.side];n.textContent=e.sc[e.side];s.nums[1-e.side].textContent=e.sc[1-e.side];
    an(n,[{transform:'scale(1.55)',color:pc},{transform:'scale(1)',color:'#FFFFFF'}],{duration:650,easing:'cubic-bezier(.2,.9,.3,1)'});
    an(r.querySelector('.lsb-fx'),[{opacity:.95},{opacity:.6,offset:.35},{opacity:0}],{duration:s.big?1500:1100,easing:'ease-out'});
    an(s.el,[{borderColor:pc},{borderColor:'rgba(255,255,255,.1)'}],{duration:1100,easing:'ease-out'});
    const lab=d>=6?'TD':d===3?'FG':d===2?'SAF':'';
    if(s.big){if(s.tick){const t=T(e.side?s.g.h:s.g.a);s.tick.innerHTML=`<b style="color:${pc}">${d>=6?'Touchdown':d===3?'Field goal':d===2?'Safety':'Score'} · ${t.city}</b><span>${e.txt}</span>`;an(s.tick,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:320,easing:'ease-out'});}}
    else if(lab){const c=r.querySelector('.lsb-ev');c.textContent=lab;an(c,[{opacity:1,transform:'scale(1.25)'},{opacity:1,transform:'scale(1)',offset:.2},{opacity:1,offset:.7},{opacity:0}],{duration:1000});}};
  const qEl=el.querySelector('.lsb-q'),pEl=el.querySelector('.lsb-p'),fill=el.querySelector('.lsb-fill');let qTxt='',pTxt='';
  const st={el,S,t0:performance.now(),raf:0,done:false,po:[UI.poAnim,UI.poFresh,UI.poMoment]};sbRun=st;
  S.filter(s=>s.pre).forEach(setFinal);
  const paint=p=>{
    S.forEach(s=>{if(s.fin)return;
      while(s.i<s.ev.length&&s.ev[s.i].t<=p)score(s,s.ev[s.i++]);
      if(p>=s.end&&s.i>=s.ev.length){setFinal(s);return;}
      const lp=p/(REG*s.k),q=lp>=1?4:Math.min(3,Math.floor(lp*4));
      if(q!==s.q){s.q=q;s.st.textContent=q===4?'OT':s.big?['1st','2nd','3rd','4th'][q]:'Q'+(q+1);}});
    const q=p>=1?'Final':p>=REG?'Overtime':['1st quarter','2nd quarter','3rd quarter','4th quarter'][Math.min(3,Math.floor(p/REG*4))],pc=Math.floor(p*100)+'%';
    if(q!==qTxt)qEl.textContent=qTxt=q;if(pc!==pTxt)pEl.textContent=pTxt=pc;fill.style.transform=`scaleX(${p.toFixed(4)})`;};
  const finish=()=>{if(st.done)return;st.done=true;cancelAnimationFrame(st.raf);paint(1);S.forEach(setFinal);el.classList.add('fin');el.querySelector('.lsb-live span').textContent='Final';qEl.textContent=qTxt='Final · tap a game for stats';{const b=el.querySelector('.lsb-skip'),ct=G.user>=0?T(G.user):null;if(ct){const c=teamPop(ct);b.style.setProperty('--go',c);b.style.setProperty('--goi',lumOf(c)>.42?'#10141A':'#FFFFFF');}b.textContent='Continue';b.classList.add('go');}   /* your team's colour, bright enough to read */};
  const frame=now=>{if(st.done)return;const p=Math.min(1,(now-st.t0)/SB_MS);paint(p);if(p>=1)finish();else st.raf=requestAnimationFrame(frame);};
  el.querySelector('.lsb-skip').addEventListener('click',e=>{e.stopPropagation();if(st.done)sbClose();else finish();});
  /* always fits one screen: the board shrinks a little on short displays instead of scrolling */
  const body=el.querySelector('.lsb-body'),scr=el.querySelector('.lsb-scroll');st.fit=()=>{body.style.zoom='';let z=1;for(let i=0;i<3;i++){const h=scr.scrollHeight,a=scr.clientHeight;if(!(a>0)||h<=a+.5)break;z=Math.max(.7,z*a/h-.004);body.style.zoom=z.toFixed(3);}};
  st.fit();requestAnimationFrame(()=>{if(sbRun===st)st.fit();});try{document.fonts&&document.fonts.ready.then(()=>{if(sbRun===st)st.fit();});}catch(e){/* harmless: font loading API missing: the fit above still ran */}addEventListener('resize',st.fit);
  paint(0);st.raf=requestAnimationFrame(frame);return true;
}
function sbClose(){const st=sbRun;if(!st||st.closing)return;st.closing=true;bgSync();cancelAnimationFrame(st.raf);
  [UI.poAnim,UI.poFresh,UI.poMoment]=st.po;   /* the home screen's playoff moment plays once the board is gone */
  window.scrollTo(0,0);try{render();}catch(e){console.error(e);}
  removeEventListener('resize',st.fit);st.el.classList.add('out');setTimeout(()=>{st.el.remove();if(sbRun===st){sbRun=null;document.body.classList.remove('sbon');}bodyLockSync();},300);}
/* a team colour that reads on the white pill: the darker of its two colours, darkened further until it has real contrast */
function ddBg(t){let c=/^#[0-9a-f]{6}$/i.test(t.color||'')?t.color:'#2A3340',k=0;
  while((1.05)/(lumOf(c)+.05)<4.5&&k++<20){const n=parseInt(c.slice(1),16),f=x=>Math.round(x*.9);c='#'+[f(n>>16&255),f(n>>8&255),f(n&255)].map(v=>v.toString(16).padStart(2,'0')).join('');}return c;}

function renderLive(isNew){
  const el=$('live'),L=UI.live;
  if(!L){if(!el.hidden){el.hidden=true;el.innerHTML='';liveBuilt=false;}fvStop();clearTimeout(liveTimer);bodyLockSync();return;}
  const g=liveGame();if(!g||!g.plays){UI.live=null;renderLive();return;}
  document.body.style.overflow='hidden';
  if(L.ph!=='pre'&&L.ph!=='kopen'){const c=document.querySelector('#lvMo .lv-card');if(c)c.remove();}
  {const ac=liveAccent(g);el.style.setProperty('--lv-acc',ac);el.style.setProperty('--lv-acci',lumOf(ac)>.45?'#10141A':'#FFFFFF');const tt=T(g.h===G.user||g.a===G.user||(g.neutral&&G.user>=0)?G.user:g.h),tm=lumOf(tt.color)<.015&&tt.c2?tt.c2:tt.color;   /* (bowl and neutral-site games: your colours too) */el.style.setProperty('--lv-tm',tm);el.style.setProperty('--lv-tmi',lumOf(tm)>.5?'#10141A':'#FFFFFF');}
  if(!liveBuilt||el.hidden){el.hidden=false;el.innerHTML='<div class="lv-bar" id="lvBar"></div><div class="lv-top"><div class="board" id="lvBoard"></div><div class="lv-mo" id="lvMo"></div></div><div class="lv-tabs" id="lvTabs"></div><div class="lv-body" id="lvBody"></div>';liveBuilt=true;L.shown=-1;}
  const P=g.plays,n=L.idx,done=n>=P.length;let st=liveState(g,n);const A=T(g.a),H=T(g.h),sides=[A,H],sc=n?P[n-1].sc:[0,0],pm=new Map(G.players.map(p=>[p.id,p]));
  const isDTD=!done&&declTD(g,n),pend=patPend(g,L),scD=isDTD?(n>=2?P[n-2].sc:[0,0]):pend?sc.map((v,i)=>v-(i===pend.s?pend.pts:0)):sc;
  const prevSc=L.lastSc||[0,0];L.lastSc=scD.slice();
  const setH=(e,h)=>{if(e&&e._h!==h){e._h=h;e.innerHTML=h;}};
  setH($('lvBar'),`<div class="wrap"><button class="lvb" data-act="${done?'liveClose':'liveSkip'}">${done?'Close':'Skip to final'}</button>
    <div class="lv-sp" role="group" aria-label="Speed">${[[1,'Normal speed'],[2,'Fast'],[3,'Highlights: the big moments, about a minute']].map(([x,l])=>`<button class="${L.speed===x?'on':''}" data-act="liveSpeed" data-v="${x}" aria-label="${l}" title="${l}">${x===3?hlIcon:spIcon(x)}</button>`).join('')}</div>
    ${done?`<button class="lvb hot" data-act="liveReplay">Replay</button>`:`<button class="lvb ${L.playing?'':'hot'}" data-act="livePause">${L.playing?'Pause':'Play'}</button>`}</div>`);
  // score bug
  const goal=st.togo>=100-st.yl;
  const spot=st.yl===50?'50':st.yl<50?`${sides[st.pos].abbr} ${st.yl}`:`${sides[1-st.pos].abbr} ${100-st.yl}`;
  const pl=livePlan(g,L),nx=done?-1:(()=>{for(let i=n;i<P.length;i++)if(P[i].type!=='note')return i;return -1;})(),hv=nx>=0&&!st.note?pl[nx].heat:0,tier=done?0:heatTier(hv);
  /* a kickoff still to come: the kicking team has the ball at its 35 until the kick lands */
  if(!done&&!st.note&&nx===n&&pl[n].ko>0&&L.koDone!==n)st=L.koCaught===n?{...st,yl:65,ko:1,ret:1}:{...st,pos:1-st.pos,yl:35,ko:1};   /* (until the catch, then the return team has it) */
  {const os=!done&&onsideOf(P[n]);if(os)st={...st,pos:os.kicker,yl:35,ko:1,note:false,onside:1};}
  const koFlag=L.ph==='kopen'||L.ph==='kospot';
  const ddDn=`${ORD[st.down]} & ${goal?'Goal':st.togo}${tier===2?` · ${fmtClk(st.clk)}`:''} · ${spot}`,ddFlag=x=>x&&(x.pen||x.decl||/^Flag/.test(x.txt||''));   /* flags have their own bubble: the pill never repeats one */
  const dd=st.final?`Final${g.ot?' · OT':''}`:(L.ph==='half'||halfPend(g,L))?'Halftime show':koFlag?'Kick return':pend?(pend.two?'Two-point try':'Extra point'):st.onside?'Onside kick':st.ret?'Kick return':st.ko?'Kickoff':st.note?(n===0?'Kickoff':ddFlag(P[n])?(P[n].kor||/on the return/.test(P[n].txt||'')?'Kick return':st.down?ddDn:'Kickoff'):P[n].txt):ddDn;
  /* records shown in the bug must not give away the result: until the final whistle, take this game back out of a regular-season record */
  const gw=G.sched.findIndex(w=>w.some(x=>x.id===g.id));
  const rec=t=>{if(t.asg)return 'All-Stars';if(gw<0)return `${t.w}–${t.l}`;let w=0,l=0;for(let k=0;k<=gw;k++){if(k===gw&&!st.final)break;const x=G.sched[k].find(y=>(y.h===t.id||y.a===t.id)&&y.played);if(!x)continue;if((x.hs>x.as?x.h:x.a)===t.id)w++;else l++;}return `${w}–${l}`;};
  const SC=sideCols(g);const tm=i=>{const t=sides[i],pop=scD[i]!==prevSc[i]&&isNew;return `<div class="bug-t ${i?'r':''}" style="--tc:${SC[i]};--tc2:${t.c2||'#FFFFFF'};--bk:${lumOf(SC[i])>.42?'#10141A':'#FFFFFF'}">${badge(t)}<div class="bug-n"><b>${t.abbr}</b><small>${rec(t)}</small></div><span class="bug-gap">${!st.final&&!st.note&&st.pos===i?'<i class="bug-poss"></i>':''}</span><span class="bug-s ${pop?'pop':''}">${scD[i]}</span></div>`;};
  const wp=liveWP(g,n),hp=Math.round(wp*100);
  const pts=[];const step=Math.max(1,Math.ceil(n/90));for(let i=0;i<=n;i+=step)pts.push(liveWP(g,i));if(pts.length<2)pts.push(wp);else pts[pts.length-1]=wp;
  const path=pts.map((v,i)=>`${(i/(Math.max(1,pts.length-1))*100).toFixed(2)},${(26-v*24).toFixed(2)}`).join(' ');
  // field
  const half=L.ph==='half'||halfPend(g,L);
  const abs=st.pos===0?st.yl:100-st.yl,fdAbs=st.pos===0?st.yl+st.togo:100-(st.yl+st.togo),X=v=>8.33+clamp(v,0,100)*.8333;
  const drives=liveDrives(g,n);

  /* nothing sits above the scoreboard: the round already shows on the field and the bug */
  const bugH=`<div class="bug${sc[0]>=10&&sc[1]>=10?' tight':''}">${tm(0)}<div class="bug-c"><b>${st.final?'FINAL':st.q<4?['1ST','2ND','3RD','4TH'][st.q]:'OT'}</b><small>${st.final?'':fmtClk(st.clk)}</small></div>${tm(1)}</div>`,ddH=`<div class="bug-dd"${!st.final&&st.pos!=null&&sides[st.pos]?` style="background:${ddBg(sides[st.pos])}"`:''}>${dd}</div>`,lnH=`${st.final||st.note||st.ko||koFlag?'':`<div class="fl-ln los" style="left:${X(abs)}%"></div>${goal?'':`<div class="fl-ln fd" style="left:${X(fdAbs)}%"></div>`}`}`,pogH=`${done?(()=>{const wS=sc[1]>sc[0]?1:0,W=sides[wS],tw=topOf(g,wS)[0];const L=UI.live,fresh=L&&L.pogG!==g.id;if(fresh){L.pogG=g.id;}return tw?`<button class="fl-pog${fresh?'':' still'}" data-act="player" data-v="${tw.p.id}" style="--tc:${W.color}"><span class="lv-pogf">${faceSVG(tw.p)}</span><div><div class="fl-pk">${g.neutral?`${CUP} MVP`:'Player of the game'}</div><b>${fname(tw.p)}</b><small>${tw.p.pos} · ${W.abbr} · ${perfLine(tw.o,tw.p.pos)}</small></div></button>`:'';})():''}`,wpbH=`<div class="wpb"><span><i style="background:${SC[0]}"></i>${A.abbr} ${100-hp}%</span><div class="wp-ch"><svg viewBox="0 0 100 28" preserveAspectRatio="none"><line x1="0" y1="14" x2="100" y2="14" class="wp-mid"/><polyline points="${path}" class="wp-ln"/></svg></div><span>${hp}% ${H.abbr}<i style="background:${SC[1]}"></i></span></div>`;
  /* the turf wears as the game goes on: every snap chews up the grass where the lines meet, runs churn it most,
     and by the fourth quarter the hashes between the 30s are mostly dirt */
  const wearH=(()=>{const P=g.plays||[],B=new Map(),add=(a,top,w)=>{const k=Math.round(clamp(a,1,99)/2)*2+'|'+top;B.set(k,(B.get(k)||0)+w);};let m=0;
    for(let i=0;i<Math.min(n,P.length);i++){const p=P[i];if(!p||p.pos==null||p.yl==null||!['run','pass','inc','sack','td'].includes(p.type))continue;m++;
      const a=p.pos===0?p.yl:100-p.yl,dir=p.pos===0?1:-1;
      add(a,[44,50,56][i%3],1);add(a-dir,[47,53][i%2],.7);   /* the trenches: both lines dig in on every snap */
      if(p.type==='run'&&p.post&&p.post[0]===p.pos){const e=p.pos===0?p.post[1]:100-p.post[1];add(e,[34,42,58,66][(i*5)%4],.8);}   /* where the back was brought down */
      if(p.type==='sack')add(a-dir*7,[46,54][i%2],.9);}
    let h='';B.forEach((c,k)=>{const [a,t]=k.split('|').map(Number),o=Math.min(.42,.08+c*.055),cc=Math.min(6,c),w=2.1+cc*.3,hh=1.9+cc*.26;   /* the patches are sized in yards (--s is pixels a yard), so they are round at any zoom */
      h+=`<i style="left:${X(a).toFixed(1)}%;top:calc(7px + var(--s,5px)*${(t/100*53.33).toFixed(2)});width:calc(var(--s,5px)*${w.toFixed(2)});height:calc(var(--s,5px)*${hh.toFixed(2)});opacity:${o.toFixed(2)}"></i>`;});
    return `<div class="fl-wear" style="--wp:${Math.min(1,m/130).toFixed(2)}">${h}</div>`;})();
  {const bd=$('lvBoard'),bk=g.id+'|'+(done?1:0);
    if(bd._k!==bk||!bd.querySelector('.fl-in')){bd._k=bk;if(!L.fldH||L.fldG!==g.id){L.fldG=g.id;L.fldH=`${fieldEZ(g.neutral||g.asg?A:H,'l')}${fieldEZ(H,'r')}
      <div class="fl-mid ${g.neutral||g.asg?'lg':''}">${g.asg?asgLogo():g.neutral?gflLogo():logoSVG(H)}</div>${g.neutral&&!g.asg?(()=>{const lg=bowlLogo((G.history||[]).filter(x=>x.year<G.year).length+1);return `<div class="fl-gb l">${lg}</div><div class="fl-gb r">${uniqSVG(lg)}</div>`;})():''}<div class="fl-lines"></div><div class="fl-nums t">${[10,20,30,40,50,40,30,20,10].map(x=>`<span>${x}</span>`).join('')}</div><div class="fl-nums b">${[10,20,30,40,50,40,30,20,10].map(x=>`<span>${x}</span>`).join('')}</div>
      ${['l','r'].map(sd=>`<svg class="fl-post ${sd}" viewBox="0 0 12 30" preserveAspectRatio="none" aria-hidden="true"><path class="o" d="M1.2 3.2L6 7v16l-4.8 3.8M6 15h3.6"/><path d="M1.2 3.2L6 7v16l-4.8 3.8M6 15h3.6"/></svg>`).join('')}`;}
      bd.innerHTML=`<div class="wrap">${bugH}${ddH}<div class="fld"><div class="fl-in">${wearH}${L.fldH}${lnH}</div><div class="fl-top"></div>${pogH}</div>${wpbH}</div>`;bd._h={bug:bugH,dd:ddH,ln:lnH,wpb:wpbH,wear:wearH};bd._pos='';}
    else{const H0=bd._h,sw=(k,sel,h)=>{if(H0[k]===h)return;const e=bd.querySelector(sel);if(e){e.outerHTML=h;H0[k]=h;}};
      sw('wear','.fl-wear',wearH);sw('bug','.bug',bugH);sw('dd','.bug-dd',ddH);sw('wpb','.wpb',wpbH);
      if(H0.ln!==lnH){const fi=bd.querySelector('.fl-in');fi.querySelectorAll('.fl-ln').forEach(e=>e.remove());fi.insertAdjacentHTML('beforeend',lnH);H0.ln=lnH;}
      const tp=bd.querySelector('.fl-top');if(tp&&tp.firstChild)tp.textContent='';}}
  // big moment overlay
  if(isNew&&n>0&&!isDTD){const mi=tdIdxBefore(g,n);if(L.shown!==mi){const m=liveMoment(g,mi);L.shown=mi;if(m){const t=sides[m.s],kp=m.team?null:keyPid(P[mi]),pl=kp!=null?pm.get(kp):null;const mo=$('lvMo');
    mo.innerHTML=`<div class="mo ${m.sm?'mo-sm':''} sp${L.speed===3?2:1}" style="--tc:${t.color};--tc2:${t.c2||'#FFFFFF'}">${pl?`<span class="mo-f">${faceSVG(pl)}</span>`:`<span class="mo-l">${logoSVG(t)}</span>`}<div class="mo-t"><b>${m.k}</b><span>${pl?fname(pl)+' · ':''}${t.city}</span></div></div>`;}}}
  {const mo=$('lvMo'),top=document.querySelector('#live .lv-top'),bd=document.querySelector('#live .bug-dd'),fl=document.querySelector('#live .fld');
    const B0=$('lvBoard'),pk=innerWidth+'x'+innerHeight;
    if(mo&&top&&bd&&fl&&B0._pos!==pk){const r0=top.getBoundingClientRect(),a=bd.getBoundingClientRect(),b=fl.getBoundingClientRect();if(b.top>a.top){B0._pos=pk;mo.style.top=(a.top-r0.top)+'px';mo.style.height=Math.max(30,b.top-a.top)+'px';}}}
  fvSync(g,L,done,half);
  setH($('lvTabs'),`<div class="wrap"><div class="lv-sg">${[['pbp','Plays'],['teams','Teams'],['players','Players']].map(([k,l])=>`<button class="${L.tab===k?'on':''}" data-act="liveTab" data-v="${k}">${l}</button>`).join('')}</div></div>`);
  /* the list under the field is rebuilt once per play, not at every beat of a play */
  const bodyK=[g.id,L.tab,n,L.team,pend?pend.i:'',done?1:0,L.patDone,L.koDone===n?1:0,isDTD?1:0].join('|'),lb=$('lvBody');
  if(lb._k===bodyK&&lb.firstChild)return;lb._k=bodyK;
  let b='';
  if(L.tab==='pbp'){
    const rows=[];
    drives.slice().reverse().forEach((d,di)=>{const live=di===0&&!done&&!(()=>{const nx=(g.plays||[])[n];return !!(nx&&nx.type==='note'&&/half/i.test(nx.txt||''));})(),t=d.pos!=null?sides[d.pos]:null;
      if(t)rows.push(`<div class="dr-h ${live?'now':''}" style="--tc:${t.color}">${badge(t,'sm')}<div><b>${cn(t)}${live?' · Driving':''}</b><small>${d.n||0} play${d.n===1?'':'s'} · ${d.yds||0} yds · ${fmtClk(d.secs||0)}</small></div>${d.res&&!live?`<span class="dr-r ${d.res==='Touchdown'||d.res==='Field goal'?'sc':d.res==='Interception'||d.res==='Fumble'?'to':''}">${d.res}</span>`:''}</div>`);
      const its=d.items.slice().reverse(),show=live||di<2?its:its.filter(i=>g.plays[i].big||['int','fum'].includes(g.plays[i].type));
      show.forEach(i=>{const p=g.plays[i],cls=i===n-1&&isNew?' new':'';
        if(p.type==='note'&&(p.pen||p.decl)&&p.pos!=null){
          if(p.kor&&!done&&pl[n]&&pl[n].koPen===i&&L.koDone!==n)return;
          const isRet=!!(p.kor||p.retF||p.kF!=null);
          const pq=i>0?g.plays[i-1]:null,pv=pq?(pq.nul||p.decl?[pq.pos,pq.yl,pq.down,pq.togo]:pq.post):null,same=pv&&pv[0]===p.pos,dn=same?pv[2]:1,tg=same?pv[3]:10,yl0=same?pv[1]:p.yl,y=(p.pt===p.pos?-1:1)*(p.py||0);
          const sit=p.kor?'Kickoff return':isRet?'Punt return':`${ORD[dn]||'1st'} & ${tg>=100-yl0?'Goal':tg}`;
          rows.push(`<div class="pl2 flg${cls}"><span class="pt pt-flag">Flag</span><div class="pl2-b"><div class="pl2-w">${p.q<4?'Q'+(p.q+1):'OT'} ${fmtClk(p.clk)} · ${sit}</div><div class="pl2-t">${p.txt.replace(/^Flag: (.)/,(m,c)=>c.toUpperCase())}</div></div>${y?`<span class="pg pen">${y>0?'+':''}${y}</span>`:''}</div>`);return;}
        if(p.type==='note'){rows.push(`<div class="pl2 nt${p.inj?' inj':''}${p.pen?' pen':''}${p.ret?' rtd':''}${cls}">${p.txt}</div>`);return;}
        const gn=playGain(p),ty=p.type,hidePat=(pend&&pend.i===i)||(isDTD&&i===n-1);
        {const pa=patOf(g,i);if(pa&&!hidePat)rows.push(`<div class="pl2"><span class="pt ${pa.ok?'pt-fg':'pt-miss'}">${pa.two?'2PT':'XP'}</span><div class="pl2-b"><div class="pl2-t">${patLine(pa)}</div></div></div>`);}
        rows.push(`<div class="pl2${p.big?' big':''}${ty==='int'||ty==='fum'?' to':''}${cls}" ${p.big?`style="--tc:${sides[p.sc[0]>(g.plays[i-1]?g.plays[i-1].sc[0]:0)?0:1].color}"`:''}><span class="pt pt-${ty}">${PT_LBL[ty]||ty}</span><div class="pl2-b"><div class="pl2-w">${p.q<4?'Q'+(p.q+1):'OT'} ${fmtClk(p.clk)} · ${ORD[p.down]} & ${p.togo>=100-p.yl?'Goal':p.togo}</div><div class="pl2-t">${patStrip(p.txt)}${p.nul?' <em class="pl2-np">No play</em>':''}</div>${(()=>{const lb=pbLabel(p);return lb?`<div class="pl2-c">${lb.o}${lb.ck?' (audible)':''}<i>vs</i>${lb.d}</div>`:'';})()}${p.big&&!(isDTD&&i===n-1)?`<div class="pl2-s">${A.abbr} ${(pend&&pend.i===i?scD:p.sc)[0]} – ${H.abbr} ${(pend&&pend.i===i?scD:p.sc)[1]}</div>`:''}</div>${gn!=null&&ty!=='td'&&!p.nul?`<span class="pg ${gn>0?'up':gn<0?'dn':''}">${gn>0?'+':''}${gn}</span>`:''}</div>`);});});
    b+=rows.join('')||'<div class="empty">Waiting for kickoff…</div>';
  }else if(L.tab==='teams'){
    const tt=liveTT(g,n),ts=lb.querySelector('.gx-ts');
    if(ts&&ts.dataset.g===String(g.id)&&teamStatsPatch(ts,tt))return;
    b+=teamStatsHTML(A,H,tt,g.id,sideCols(g));
  }else{
    const {agg}=liveAgg(g,n);
    b+=`<div class="lv-sec" style="margin-top:0"><div class="seg tseg">${[0,1].map(i=>`<button class="${L.team===i?'on':''}" data-act="liveTeam" data-v="${i}" style="--tc:${sides[i].color}">${badge(sides[i],'xs')} ${cn(sides[i])}</button>`).join('')}</div></div>`;
    const ag=agg[L.team],list=Object.entries(ag).map(([id,o])=>({p:pm.get(+id),o})).filter(x=>x.p);b+=statTables(list);
  }
  $('lvBody').innerHTML=`<div class="wrap">${b}</div>`;
}

