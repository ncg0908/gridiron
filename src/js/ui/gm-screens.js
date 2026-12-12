/* ---- UI ---- */
const gmFaceObj=g=>({id:g.id,tid:g.tid!=null?g.tid:(g.tidOld??null),pos:'GM',age:g.age,look:g.look});
function hireUserGM(tid){ensureGMs();const t=T(tid),cur=gmOf(tid);if(cur&&!cur.user){cur.tid=null;cur.idle=0;cur.lastTid=tid;}
  G.gms.forEach(g=>{if(g.user){g.user=0;g.ret=g.ret||G.year;g.tid=null;}});
  const g=mkGM(70,UI.gmAge||38);g.f=UI.gmF||mkPerson().f;g.l=UI.gmL||mkPerson().l;g.look=UI.gmLook?{...UI.gmLook}:null;g.user=1;g.tid=tid;g.y0=G.year;g.rep=50;g.ctr={s:G.phase==='done'?G.year+1:G.year,yrs:5,pts:ptsFor(50,tid)};G.gms.push(g);gmSync(t);}
function gmCard(tid){const g=gmOf(tid);if(!g)return '';const s=gmSecurity(g),ten=G.year-g.y0+1,rc=gmRecLive(g),t=T(tid);
  const vu=g.vu,vs=g.user?`${rc.n?`${rc.w}–${rc.l} career`:'First season'}`:vu&&(vu[0]+vu[1])?`${vu[0]}–${vu[1]} vs you`:'Never faced you';
  return `<button class="card gmc" data-act="gm" data-v="${g.id}" style="--tc:${t.color}"><span class="gmc-f">${faceSVG(gmFaceObj(g))}</span><span class="gmc-b"><span class="eyebrow">General manager${g.user?' · You':''}${g.user?'':` · <i class="gmc-s ${secCls(s)}">${secLabel(s)}</i>`}</span><b>${gmName(g)}</b><small>Age ${g.age} · ${(()=>{const c=g.user&&g.tid===G.user?userCtr():null;return c?`Year ${clamp(G.year-c.s+1,1,c.yrs)} of ${c.yrs}`:`Year ${ten}`;})()} · ${vs}</small></span><span class="gmc-r">${g.user?`<b class="${repCls(repOf(g))}">${repOf(g)}</b><small>REP</small>`:`<b class="${ovrCls(g.ovr)}">${g.ovr}</b><small>OVR</small>`}</span></button>`;}
function vsUser(gm0){if(!gm0||!G.gms)return;const opp=gm0.h===G.user?gm0.a:gm0.h,g=gmOf(opp);if(!g)return;g.vu=g.vu||[0,0];if(gm0.w===G.user)g.vu[1]++;else g.vu[0]++;}
/* tendencies shown on a GM's profile: what he is good and bad at, and his track record */
const GM_WORDS={dr:['Finds gems','Sound evaluator','Hit or miss','Reaches early'],tr:['Shrewd dealmaker','Fair trader','Unpredictable','Overpays for veterans'],fa:['Bargain hunter','Smart shopper','Pays market price','Overspends'],cap:['Disciplined','Responsible','Stretched thin','Reckless'],rb:['Deep and balanced','Solid depth','Thin in spots','Top-heavy']};
const gmTier=v=>v>=82?0:v>=71?1:v>=60?2:3;
function gmTrack(g){const ten=new Set(g.yrs.map(y=>y.tid+'|'+y.y));if(g.tid!=null)for(let y=g.y0;y<=G.year;y++)ten.add(g.tid+'|'+y);
  const dr=G.players.filter(p=>p.org&&p.org.t==='d'&&ten.has(p.org.tid+'|'+p.org.y));
  /* every pick of his that has ever reached 90, kept on the GM so it still counts after the player retires */
  const peak=p=>Math.max(p.ovr,...(p.hist||[]).map(h=>h.o||0));g.d90=g.d90||[];dr.forEach(p=>{if(peak(p)>=90&&!g.d90.includes(p.id))g.d90.push(p.id);});
  return {hits:g.d90.length,gems:dr.filter(p=>p.org.rd>=4&&p.ovr>=78).length,busts:dr.filter(p=>p.org.rd===1&&p.age>=25&&p.ovr<68).length,tw:(g.st||{}).tw||0,tl:(g.st||{}).tl||0,n:dr.length,stars:dr.filter(p=>peak(p)>=85).sort((a,b)=>peak(b)-peak(a)).slice(0,5).map(p=>({id:p.id,n:fname(p),o:peak(p)}))};}
function gmTendHTML(g){const tk=gmTrack(g);
  const rows=GM_AREAS.map(([k,l])=>{const v=gmArea(g,k),ti=gmTier(v),c=['q1','q3','q5','q6'][ti];return `<div class="gmt-r"><span>${l}<i class="${c}">${[0,1,2,3].map(j=>`<b class="${j<4-ti?'on':''}"></b>`).join('')}</i></span><em class="${c}">${GM_WORDS[k][ti]}</em></div>`;}).join('');
  const rec=[tk.hits?`${tk.hits} draft pick${tk.hits===1?'':'s'} reached 90+`:'',tk.gems?`${tk.gems} late-round gem${tk.gems===1?'':'s'}`:'',tk.busts?`${tk.busts} first-round bust${tk.busts===1?'':'s'}`:'',(tk.tw||tk.tl)?`Trades: ${tk.tw} clear win${tk.tw===1?'':'s'}, ${tk.tl} clear loss${tk.tl===1?'':'es'}`:''].filter(Boolean);
  return `<div><div class="eyebrow" style="margin-bottom:8px">Front-office tendencies</div><div class="gmt">${rows}</div>${rec.length?`<div class="muted" style="font-size:13px;margin-top:10px">Track record: ${rec.join(' · ')}</div>`:''}</div>`;}
function gmSheet(s){const g=gmById(s.id);if(!g)return '';const t=g.tid!=null?T(g.tid):null,sec=gmSecurity(g),cr=gmRecLive(g),cur=!!cr.live;
  const rows=[...(cur?[{y:G.year,tid:g.tid,w:t.w,l:t.l,res:'In progress',cur:1}]:[]),...g.yrs.slice().reverse()];
  const fin=y=>y.res==='Won Cup'?'<b class="hofgold">Won Gridiron Bowl</b>':y.res==='Lost title game'?'Lost Gridiron Bowl':y.res==='Lost conf. final'?'Lost conference final':y.res==='Lost wild card'?'Lost wild card round':y.res==='Lost divisional'?'Lost divisional round':y.res==='Missed playoffs'?"Didn't make playoffs":y.res||'—';
  return `<div class="pf-top" style="--tp:${t?teamPop(t):'#8A94A2'}"><span class="pf-ph"><span class="fw xl">${faceSVG(gmFaceObj(g))}</span></span><div class="pf-id">${t?`<div class="ps-tm" style="--tp:${teamPop(t)}">${badge(t)}<span><small>${t.city}</small><b>${t.name}</b></span></div>`:`<div class="eyebrow">${g.ret?'Retired':'Available'}</div>`}<h2 class="ps-nm" style="--n:${gmName(g).length}">${gmName(g)}</h2></div>
      <div class="pf-ovr">${g.user?`<b class="${repCls(repOf(g))}">${repOf(g)}</b><span class="eyebrow">Reputation</span>`:`<b class="${ovrCls(g.ovr)}">${g.ovr}</b><span class="eyebrow">Overall</span>`}</div></div>
    <div class="pf-meta">${(()=>{const t=`General manager${g.user?' · <b>You</b>':''} · Age <b>${g.age}</b>${g.vu&&!g.user?` · Vs you <b>${g.vu[0]}–${g.vu[1]}</b>`:''}`;return `<span class="pf-vit" style="--n:${t.replace(/<[^>]+>/g,'').length}">${t}</span>`;})()}${(()=>{const h=gmHofOf(g.id);return h?`<span class="pf-hof gold">HOF · ${h.y}</span>`:'';})()}</div>
    ${g.user?''
      :t?`<div class="gms"><div class="gms-h"><span class="eyebrow">Job security</span><b class="${secCls(sec)}">${secLabel(sec)}</b></div><div class="gms-bar"><i style="width:${Math.max(4,sec)}%;background:var(--${secCls(sec)})"></i></div></div>`:''}
    ${(()=>{const c=g.user&&t&&g.tid===G.user?userCtr():null;if(!c)return '';const left=ctrLeft(c),end=ctrEnd(c);
      return `<div class="gmct"><div><span class="eyebrow">Contract</span><b>${left}</b><small>${left===1?'season left':'seasons left'}${left?` · through ${end}`:''}</small></div><div class="on"><span class="eyebrow">Skill points</span><b>${c.pts||0}</b><small>a season, paid each offseason</small></div></div>`;})()}
    ${g.user?repChartHTML(g):gmTendHTML(g)}
    <div class="kv" style="margin-top:6px"><div><span>Regular season</span><b>${cr.w}–${cr.l}</b></div><div><span>Playoffs</span><b>${cr.pw}–${cr.pl}</b></div><div><span>Seasons</span><b>${cr.n}</b></div><div><span>Conf. champs</span><b>${cr.cf}</b></div><div><span>Gridiron Bowls</span><b class="${cr.gb?'hofgold':''}">${cr.gb}</b></div><div><span>Playoff apps</span><b>${cr.po}</b></div></div>
    ${rows.length?`<div><div class="eyebrow" style="margin-bottom:6px">Year by year</div><div class="tw"><table class="tbl yby"><thead><tr><th>Year</th><th class="yt">Team</th><th>W–L</th><th class="yt">Finish</th></tr></thead><tbody>${rows.map(y=>`<tr class="${y.cur?'cur':''}"><td>${y.y}</td><td class="yt">${G.teams[y.tid]?T(y.tid).abbr:'—'}</td><td>${y.w}–${y.l}</td><td class="yt">${fin(y)}</td></tr>`).join('')}</tbody></table></div></div>`:'<div class="muted">No seasons yet.</div>'}
    ${g.user&&g===userGM()?skButton(g):''}`;}
/* your reputation, season by season: the change and why */
/* your reputation over the seasons as a line chart (the number itself is at the top right of the profile): 0 to 100, a dashed line
   at the neutral 50, each season's value as a dot in its rating colour */
function repChartHTML(g){let H=(g.repH||[]).map(h=>({y:h.y,v:h.v}));if(!H.length)return '';
  if(H.length===1){const h=g.repH[0];H=[{y:h.y-1,v:clamp(h.v-h.d,0,100)},H[0]];}
  const W=320,Ht=128,L=26,R=12,T=12,B=22,n=H.length,x=i=>L+(n<2?0:i*(W-L-R)/(n-1)),y=v=>T+(100-v)*(Ht-T-B)/100;
  const pts=H.map((h,i)=>[x(i).toFixed(1),y(h.v).toFixed(1)]),line=pts.map(q=>q.join(',')).join(' ');
  const area=`${L},${y(0)} ${line} ${x(n-1).toFixed(1)},${y(0)}`,step=Math.max(1,Math.ceil(n/6)),last=H[n-1];
  const yl=[0,50,100].map(v=>`<text x="${L-6}" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('');
  const xl=H.map((h,i)=>i%step&&i!==n-1?'':`<text x="${x(i)}" y="${Ht-5}" text-anchor="middle">${h.y}</text>`).join('');
  return `<div class="rpc"><div class="eyebrow">Reputation by season</div><svg viewBox="0 0 ${W} ${Ht}" role="img" aria-label="Reputation by season, now ${last.v}">
    <line class="rpc-n" x1="${L}" x2="${W-R}" y1="${y(50)}" y2="${y(50)}"/><line class="rpc-a" x1="${L}" x2="${W-R}" y1="${y(0)}" y2="${y(0)}"/>
    <polygon class="rpc-f" points="${area}"/><polyline class="rpc-l" points="${line}"/>
    ${pts.map((q,i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="${i===n-1?4.5:3}" style="fill:var(--${repCls(H[i].v)})"/>`).join('')}${yl}${xl}</svg></div>`;}
/* the full-width button at the bottom of your own profile, like Trade for him on a player card: unspent points on a badge, which turns
   to a warning color when some of them expire at the next offseason */
function skButton(g){const n=skUnspent(g),x=skExpiring(g);
  return `<div class="btns"><button class="btn primary sk-btn" data-act="skills">Skill points${n?`<span class="sk-badge${x?' exp':''}">${n}</span>`:''}</button></div>${x?`<p class="muted sk-warn">${plz(x,'point')} expire${x===1?'s':''} at the next offseason if not spent.</p>`:''}`;}
/* the skill screen: five areas, the cost of each next level, what it does, points spent against the lifetime cap, unspent and expiring
   points, and the one free respec */
function skillSheet(){const g=userGM();if(!g)return '';const S=skState(g),n=skUnspent(g),x=skExpiring(g),c=userCtr();
  const rows=SK_AREAS.map(([k,l])=>{const lv=S.lv[k]||0,q=skCanBuy(g,k),cost=skCost(k,lv);
    return `<div class="sk-a"><div class="sk-ah"><b>${l}</b><span class="sk-rt">${skRating(g,k)}</span></div>
      <div class="sk-pip">${Array.from({length:SKX.max},(_,i)=>`<i class="${i<lv?'on':''}"></i>`).join('')}</div>
      <p class="sk-fx">${skEffect(k,lv)}</p>
      ${cost==null?`<button class="btn" disabled>Maxed at 90</button>`:`<button class="btn${q.ok?' primary':''}" data-act="skBuy" data-v="${k}"${q.ok?'':' disabled'}>${q.ok?`Raise to ${skRating(g,k)+SKX.step} · ${plz(cost,'point')}`:q.why==='cap'?'Lifetime cap reached':`Next level · ${plz(cost,'point')}`}</button>`}</div>`;}).join('');
  return `<div class="sk"><div class="sk-hd"><span class="eyebrow">Front office · ${gmName(g)}</span><h2>Skill points</h2></div>
    <div class="gmct sk-sum"><div class="${n?'on':''}"><span class="eyebrow">Unspent</span><b>${n}</b><small>${x?`<span class="sk-x">${x} expire${x===1?'s':''} next offseason</span>`:c?`+${c.pts||0} next offseason`:'Earn more with your next contract'}</small></div>
      <div><span class="eyebrow">Spent</span><b>${S.sp}<small class="sk-of"> / ${SKX.cap}</small></b><small>Lifetime cap: enough to max about two areas</small></div></div>
    <div class="sk-cap"><i style="width:${Math.min(100,S.sp/SKX.cap*100)}%"></i></div>
    ${rows}
    <div class="sk-rs">${S.rs?`<button class="btn" disabled>Respec used</button>`:`<button class="btn${UI.cfm==='skr'?' cfm':''}" data-act="skRespec"${S.sp?'':' disabled'}>${cfmL('skr','Respec · free, once per career')}</button>`}
      <p class="muted">Each area starts at 70 and rises 2 a level, up to 90, the level of the best computer GMs and never beyond. Points come only from your contract, once each offseason, and expire after three seasons. A respec returns every point you spent.</p></div></div>`;}

function staffInit(){G.teams.forEach(t=>{if(!t.coach)t.coach={...mkPerson(),y0:G.year-ri(0,7)};if(!t.gm)t.gm={...mkPerson(),y0:G.year-ri(0,9)};});}
const coachN=t=>{const g=gmOf(t.id);return g?gmName(g):`${t.coach.f} ${t.coach.l}`;},coachL=t=>{const g=gmOf(t.id);return g?g.l:t.coach.l;},gmN=coachN;
const tenure=t=>Math.max(1,G.year-t.coach.y0+1);
const poss=t=>/s$/.test(t.name)?t.name+"'":t.name+"'s";
const vb=(t,s1,pl)=>cn(t)!==t.city&&/s$/.test(t.name)?pl:s1;

/* ---------- fan vote ---------- */
function fanVote(g){
  if(g.fv!=null)return g.fv;
  // fans read the matchup well: mostly true strength and current form, plus a little noise
  const perc=t=>{const gp=t.w+t.l,last=(t.hist||[]).slice(-1)[0],lp=last?last.w/Math.max(1,last.w+last.l):.5,form=gp>=3?pct(t):lp;
    return teamRatings(t.id).ovr+(form-.5)*6;};
  const r=seeded(g.id*977+13)(),d=perc(T(g.h))-perc(T(g.a))+(g.neutral?0:1.6);
  g.fv=Math.round(clamp(50+d*4.2+(r-.5)*12,8,92));return g.fv;
}
const GFLB_LOGO='<span class="gfb"><span class="gfb-g">GFL</span><span class="gfb-b">BETS</span><small>.com</small></span>';
const FV_SPON=`<span class="fv-spon">brought to you by ${GFLB_LOGO}</span>`;
/* ---------- gflbets.com sportsbook ---------- */
const amer=(p,vig=1.045)=>{const q=clamp(p*vig,.02,.985);const v=q>=.5?-Math.round(100*q/(1-q)/5)*5:Math.round(100*(1-q)/q/5)*5;return v===-100?100:v;};
const oddsF=v=>v>0?'+'+v:String(v);
const hlf=x=>Math.floor(x)+.5;
const TOT_BASE=45;   /* a typical game's combined points, so the over/under splits about evenly */
/* the league's average offense-minus-defense, so totals move with the matchup rather than drifting with the whole league */
let lgODc=null;const lgOD=()=>{const k=G.year+'|'+G.week+'|'+G.phase;if(lgODc&&lgODc.k===k)return lgODc.v;let v=0;try{v=G.teams.reduce((t,x)=>{const r=teamRatings(x.id);return t+(r.off-r.def);},0)/G.teams.length;}catch(e){v=0;}lgODc={k,v};return v;};
function bookOf(g){
  if(g.bk)return g.bk;
  const ra=teamRatings(g.a),rh=teamRatings(g.h),fv=fanVote(g),rs=seeded(g.id*613+29);
  const pH=clamp(.5+(fv-50)/100*.9,.06,.94),m=(pH-.5)*30+(g.neutral?0:1);
  const sp=Math.max(.5,Math.round(Math.abs(m)*2)/2)*(m>=0?1:-1); /* home favored by sp (neg = away favored) */
  const tot=hlf(clamp(TOT_BASE+((ra.off+rh.off)-(ra.def+rh.def)-2*lgOD())*.45+(rs()-.5)*3,TOT_BASE-13,TOT_BASE+20));
  const tt=[hlf(tot/2-m/2),hlf(tot/2+m/2)];
  const wk=G.sched.findIndex(w=>w.some(x=>x.id===g.id)),prior=G.sched.slice(0,wk<0?G.sched.length:wk).flat().filter(x=>x.played&&x.box);
  const seasonAvg=(pid)=>{let n=0;const s={};prior.forEach(x=>{const e=x.box.find(b=>b[0]===pid);if(!e)return;n++;for(const k in e[2])s[k]=(s[k]||0)+e[2][k];});if(n)for(const k in s)s[k]/=n;return {n,s};};
  const used=new Set(g.played&&g.box?g.box.map(b=>b[0]):[]);let PM=null;
  const pickRole=(tid,pos,i,usage)=>{const st=teamRatings(tid).st1[pos]||[],c=st[i];
    if(c&&c.id>=0&&(!g.played||used.has(c.id)))return c;
    if(g.played&&g.box){const side=tid===g.a?0:1,pm=PM||(PM=new Map(G.players.map(p=>[p.id,p])));const cands=g.box.filter(b=>b[1]===side).map(b=>({p:pm.get(b[0]),o:b[2]})).filter(x=>x.p&&x.p.pos===pos).sort((x,y)=>(y.o[usage]||0)-(x.o[usage]||0));return cands[i]?cands[i].p:null;}return null;};
  const props=[],tds=[];
  [[g.a,0],[g.h,1]].forEach(([tid,side])=>{
    const opp=side?ra:rh,dF=1-(opp.def-70)*.012,tdx=tt[side]/7;
    const roles=[['QB',0,'att'],['RB',0,'car'],['WR',0,'c'],['WR',1,'c'],['TE',0,'c']];
    roles.forEach(([pos,i,u])=>{const p=pickRole(tid,pos,i,u);if(!p)return;const {n,s}=seasonAvg(p.id),w=Math.min(n,6)/8,o=p.ovr-55;
      const bl=(base,k)=>Math.max(.5,(base*(1-w)+(n?(s[k]||0)*w:base*w))*dF);
      const mk=(k,l,proj)=>{const ln=proj<3?Math.max(.5,Math.round(proj)-.5):hlf(proj),sk=(rs()-.5)*.12;props.push({pid:p.id,side,k,l,ln,o:amer(.5+sk,1.04),u:amer(.5-sk,1.04)});};
      if(pos==='QB'){mk('pY','Passing yards',bl(162+o*3.4,'pY'));mk('pT','Passing TDs',bl(.8+o*.045,'pT'));mk('cmp','Completions',bl(16+o*.33,'cmp'));}
      else if(pos==='RB'){mk('rY','Rushing yards',bl(44+o*1.6,'rY'));mk('car','Rush attempts',bl(12+o*.25,'car'));}
      else{const f=pos==='TE'?.7:i?.78:1;mk('cY','Receiving yards',bl((30+o*1.7)*f,'cY'));mk('c','Receptions',bl((3.6+o*.07)*f,'c'));}
      if(pos!=='QB'){const share={RB:.3,TE:.14}[pos]||(i?.16:.25),lam=tdx*share*.55*(1+o*.012);{const pr=1-Math.exp(-lam);tds.push({pid:p.id,side,p:pr,o:amer(pr,1.08)});}}
    });
  });
  const pOT=.055+Math.max(0,.06-Math.abs(m)*.008);
  const bk={sp,tot,tt,ml:[amer(1-pH),amer(pH)],sl:[amer(.5,1.04),amer(.5,1.04)],ou:[amer(.5,1.04),amer(.5,1.04)],
    h1:{sp:(m>=0?1:-1)*Math.max(.5,Math.round(Math.abs(sp))/2),tot:hlf(tot*.48)},ot:[amer(pOT),amer(1-pOT)],
    ttd:hlf(tot/9.5-.5),both20:(pb=>[amer(pb),amer(1-pb)])(clamp(clamp((tt[0]-14)/16,.08,.8)*clamp((tt[1]-14)/16,.08,.8)*1.6,.06,.9)),
    mg:[['1–7',.37],['8–14',.3],['15+',.33-Math.max(0,.1-Math.abs(m)*.012)]].map(([l,p])=>[l,amer(p,1.1)]),
    hq:[.21,.3,.2,.29].map(p=>amer(p,1.1)),props,tds:tds.sort((x,y)=>y.p-x.p)};
  if(!g.played)g.bk=bk;return bk;
}
function bookSheet(s){
  const g=allGames().find(x=>x.id===s.id);if(!g)return '';
  const A=T(g.a),H=T(g.h),b=bookOf(g),fin=g.played,tab=['lines','props','gp'].includes(s.bt)?s.bt:'lines',fv=fanVote(g);
  const pm=new Map(G.players.map(p=>[p.id,p])),box=new Map((g.box||[]).map(e=>[e[0],e[2]]));
  const res=c=>!fin||c==null?'':c===0?' push':c?' hit':' miss';
  const cell=(top,odds,c,big)=>`<div class="bk-o${res(c)}${big?' big':''}">${top!=null?`<span>${top}</span>`:''}<b>${oddsF(odds)}</b>${fin&&c?'<i>✓</i>':''}</div>`;
  const margin=g.hs-g.as,total=g.hs+g.as,spRes=side=>{const v=side?margin-b.sp:-(margin-b.sp);return v===0?0:v>0;};
  const slbl=side=>{const v=side?-b.sp:b.sp;return (v>0?'+':v<0?'−':'')+Math.abs(v)};
  const tRow=(t,side)=>`<div class="bk-tr"><div class="bk-tm">${badge(t,'sm')}<div><b>${t.abbr}</b><small>${t.w}–${t.l}${fin?` · <em>${side?g.hs:g.as}</em>`:''}</small></div></div>
      ${cell(slbl(side),b.sl[side],fin?spRes(side):null)}${cell((side?'U ':'O ')+b.tot,b.ou[side],fin?(total===b.tot?0:side?total<b.tot:total>b.tot):null)}${cell(null,b.ml[side],fin?(g.w===t.id):null,1)}</div>`;
  const hdr=`<div class="bk-top"><div class="bk-brand"><span class="bk-g">GFL</span><span class="bk-b">BETS</span><small>.com</small></div><span class="bk-sl">Every down.<br>Every dollar.</span><span class="bk-st ${fin?'f':''}">${fin?'Final · settled':g.neutral?CUP:'Pregame'}</span></div>
    <div class="bk-mu"><div class="bk-side">${badge(A,'lg')}<b>${A.abbr}</b><small>${100-fv}% of fans</small></div>
      <div class="bk-vs">${fin?`<div class="bk-fs"><b class="${g.as>g.hs?'w':''}">${g.as}</b><span>–</span><b class="${g.hs>g.as?'w':''}">${g.hs}</b></div>`:'<b>@</b>'}<small>${b.sp===0?'Pick ’em':`${b.sp>0?H.abbr:A.abbr} −${Math.abs(b.sp)}`} · O/U ${b.tot}</small></div>
      <div class="bk-side">${badge(H,'lg')}<b>${H.abbr}</b><small>${fv}% of fans</small></div></div>
    <div class="bk-tabs">${[['lines','Game lines'],['props','Player props'],['gp','Game props']].map(([k,l])=>`<button class="${tab===k?'on':''}" data-act="bkTab" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body;
  if(tab==='lines'){
    body=`<div class="bk-card"><div class="bk-gh"><span></span><span>Spread</span><span>Total</span><span>Money</span></div>${tRow(A,0)}${tRow(H,1)}</div>
      <div class="bk-card"><div class="bk-ct">Team totals</div>${[A,H].map((t,i)=>{const sc=i?g.hs:g.as;return `<div class="bk-pr"><div class="bk-pl">${badge(t,'xs')}<b>${t.abbr}</b>${fin?`<small>Scored ${sc}</small>`:''}</div>${cell('O '+b.tt[i],-110,fin?sc>b.tt[i]:null)}${cell('U '+b.tt[i],-110,fin?sc<b.tt[i]:null)}</div>`;}).join('')}</div>
      <div class="bk-card"><div class="bk-ct">1st half</div>${(()=>{const h1=g.lines?[cum(g.lines[0],2),cum(g.lines[1],2)]:[0,0],hm=h1[1]-h1[0],ht=h1[0]+h1[1],hs=b.h1.sp;
        return `<div class="bk-pr"><div class="bk-pl"><b>Spread</b>${fin?`<small>${A.abbr} ${h1[0]}–${h1[1]} ${H.abbr}</small>`:''}</div>${cell(`${A.abbr} ${hs>0?'+':'−'}${Math.abs(hs)}`,-110,fin?(hm-hs===0?0:hm<hs):null)}${cell(`${H.abbr} ${hs>0?'−':'+'}${Math.abs(hs)}`,-110,fin?(hm-hs===0?0:hm>hs):null)}</div>
        <div class="bk-pr"><div class="bk-pl"><b>Total</b>${fin?`<small>${ht} pts</small>`:''}</div>${cell('O '+b.h1.tot,-110,fin?ht>b.h1.tot:null)}${cell('U '+b.h1.tot,-110,fin?ht<b.h1.tot:null)}</div>`;})()}</div>`;
  }else if(tab==='props'){
    const ps=s.ps===1?1:0;
    const byP=[];b.props.filter(x=>x.side===ps).forEach(x=>{let e=byP.find(y=>y.pid===x.pid);if(!e)byP.push(e={pid:x.pid,side:x.side,L:[]});e.L.push(x);});
    body=`<div class="bk-sub">${[A,H].map((t,i)=>`<button class="${ps===i?'on':''}" style="--tc:${t.color}" data-act="bkSide" data-v="${i}">${badge(t,'xs')}${cn(t)}</button>`).join('')}</div>`+byP.map(e=>{const p=pm.get(e.pid);if(!p)return '';const t=[A,H][e.side],o=box.get(e.pid)||{};
      return `<div class="bk-card bk-pp" style="--tc:${t.color}"><button class="bk-ph" data-act="player" data-v="${p.id}"><span class="bk-face">${faceSVG(p)}</span><div><b>${fname(p)}</b><small>${p.pos} · ${t.abbr}</small></div></button>
        ${e.L.map(x=>{const act=o[x.k]||0;return `<div class="bk-pr"><div class="bk-pl"><b>${x.l}</b>${fin?`<small>Actual ${act}</small>`:''}</div>${cell('O '+x.ln,x.o,fin?act>x.ln:null)}${cell('U '+x.ln,x.u,fin?act<x.ln:null)}</div>`;}).join('')}</div>`;}).join('')
      +`<div class="bk-card"><div class="bk-ct">Anytime touchdown scorer</div>${b.tds.filter(x=>x.side===ps).map(x=>{const p=pm.get(x.pid);if(!p)return '';const o=box.get(x.pid)||{},sc=(o.rT||0)+(o.cT||0)+(o.krT||0)+(o.prT||0);
        return `<div class="bk-pr td"><div class="bk-pl"><span class="bk-tag" style="background:${[A,H][x.side].color}">${[A,H][x.side].abbr}</span><b>${pname(p)}</b><small>${p.pos}${fin?` · ${sc?sc+' TD':'no TD'}`:''}</small></div>${cell(null,x.o,fin?sc>0:null)}</div>`;}).join('')}</div>`;
  }else{
    const tds=g.plays?g.plays.filter(p=>!p.nul&&/TOUCHDOWN/.test(p.txt||'')).length:[...box.values()].reduce((s,o)=>s+(o.rT||0)+(o.cT||0)+(o.krT||0)+(o.prT||0),0),   /* the play-by-play also counts defensive and return touchdowns */
    ot=g.lines&&g.lines[0].length>4,qs=g.lines?[0,1,2,3].map(i=>g.lines[0][i]+g.lines[1][i]):[],hq=qs.length?qs.indexOf(Math.max(...qs)):-1;
    const both=g.as>=20&&g.hs>=20,mgA=Math.abs(margin),mi=mgA<=7?0:mgA<=14?1:2;
    const row=(lbl,note,cells)=>`<div class="bk-pr"><div class="bk-pl"><b>${lbl}</b>${fin&&note?`<small>${note}</small>`:''}</div>${cells}</div>`;
    body=`<div class="bk-card"><div class="bk-ct">Game props</div>
      ${row('Total touchdowns',`${tds} TD${tds===1?'':'s'}`,cell('O '+b.ttd,-115,fin?tds>b.ttd:null)+cell('U '+b.ttd,-105,fin?tds<b.ttd:null))}
      ${row('Overtime?',ot?'Went to OT':'No OT',cell('Yes',b.ot[0],fin?ot:null)+cell('No',b.ot[1],fin?!ot:null))}
      ${row('Both teams 20+ pts',both?'Yes':'No',cell('Yes',b.both20[0],fin?both:null)+cell('No',b.both20[1],fin?!both:null))}</div>
      <div class="bk-card"><div class="bk-ct">Winning margin</div><div class="bk-grid c3">${b.mg.map(([l,o],i)=>cell(l,o,fin?mi===i:null)).join('')}</div></div>
      <div class="bk-card"><div class="bk-ct">Highest-scoring quarter</div><div class="bk-grid c4">${b.hq.map((o,i)=>cell('Q'+(i+1),o,fin?hq===i:null)).join('')}</div></div>`;
  }
  return hdr+body+`<div class="bk-fine">gflbets.com · Odds for entertainment only · 21+ · Know when to punt</div>`;
}

/* ---------- context helpers ---------- */
function expectPct(t){const r=(G.preRank||{})[t.id];if(!r)return .5;return .78-(r-1)/31*.56;}
/* a GM is only truly on the hot seat in the last season of his contract: nobody is let go before it ends */
function heat(t){const gp=t.w+t.l;if(!gp)return 0;const g=gmOf(t.id),c=g&&(g.user?userCtr():g.ctr),f=c&&ctrEnd(c)>G.year?.4:1;return f*clamp((expectPct(t)-pct(t))*Math.min(1,gp/7)*2.2+(tenure(t)>=5?.08:0)-(t.titles&&tenure(t)>=3?.15:0),-.5,1);}
const recStr=t=>`${t.w}–${t.l}`;
function seasonRank(p,k){const L=G.players.filter(q=>(q.s[k]||0)>0).sort((a,b)=>(b.s[k]||0)-(a.s[k]||0));return L.findIndex(q=>q.id===p.id)+1;}
/* who takes his snaps: if he was one of the starters at his position (3 at WR, 5 on the line...), it is the best healthy player who was NOT starting;
   if he was a backup, it is the next man on the depth chart below him */
function backupOf(p,tid){tid=tid!=null?tid:p.tid;if(tid==null)return null;const L=roster(tid).filter(q=>q.pos===p.pos&&q.id!==p.id&&!out(q)).sort((a,b)=>b.ovr-a.ovr);
  const st=(POS[p.pos]&&POS[p.pos].start)||1,rk=L.filter(q=>q.ovr>p.ovr).length;return L[Math.max(rk,st-1)]||null;}
function perfLine(o,pos){const z0=k=>o[k]||0,z=k=>{const v=z0(k),a=Math.abs(v)>=1000?Math.abs(v).toLocaleString():Math.abs(v);return v<0?'−'+a:a;},b=[];
  if(z0('att'))b.push(`${z('cmp')}-of-${z('att')}, ${z('pY')} yards${z0('pT')?`, ${z('pT')} TD`:''}${z0('pI')?`, ${z('pI')} INT`:''}`);
  if(z0('car')>=6||z0('rT'))b.push(`${z('car')} carr${z0('car')===1?'y':'ies'} for ${z('rY')} yard${Math.abs(z0('rY'))===1?'':'s'}${z0('rT')?` and ${z('rT')} TD`:''}`);
  if(z0('c')>=3||z0('cT'))b.push(`${z('c')} catch${z0('c')===1?'':'es'} for ${z('cY')} yard${Math.abs(z0('cY'))===1?'':'s'}${z0('cT')?` and ${z('cT')} TD`:''}`);
  if(z0('sk')||z0('dI'))b.push([z0('sk')?`${z('sk')} sack${z0('sk')>1?'s':''}`:'',z0('dI')?`${z('dI')} interception${z0('dI')===1?'':'s'}`:'',z0('tk')?`${z('tk')} tackle${z0('tk')===1?'':'s'}`:''].filter(Boolean).join(', '));
  if(z0('fga'))b.push(`${z('fg')} of ${z('fga')} field goals${z0('xpa')?`, ${z('xpm')} of ${z('xpa')} extra points`:''}`);
  if(!b.length&&z0('tk'))b.push(`${z('tk')} tackle${z0('tk')===1?'':'s'}`);
  return b.join('; ');}
function topOf(g,side){const pm=new Map(G.players.map(p=>[p.id,p]));
  return (g.box||[]).filter(x=>x[1]===side).map(([id,,o])=>({p:pm.get(id),o,v:(o.pY||0)/25+(o.pT||0)*4+(o.rY||0)/10+(o.rT||0)*6+(o.cY||0)/10+(o.cT||0)*6+(o.sk||0)*4+(o.dI||0)*5})).filter(x=>x.p).sort((a,b)=>b.v-a.v);}
const qPts=(g,s)=>g.lines[s]||[];
const cum=(a,n)=>a.slice(0,n).reduce((x,y)=>x+y,0);
