function draftLiveTick(){draftTimer=null;if(!UI.dLive||G.phase!=='draft'){UI.dLive=false;UI.dReveal=null;render();return;}
  if(UI.dReveal!=null){UI.dReveal=null;const D=G.draft;if(D.order[D.idx]===G.user){UI.dLive=false;}else{draftTimer=setTimeout(draftLiveTick,2000);UI.dTm={at:Date.now(),dur:2000};}render();return;}
  const D=G.draft;if(D.order[D.idx]===G.user){UI.dLive=false;render();return;}
  /* a trade first gets its own beat on the board, then the new team is shown on the clock, then it picks */
  if(UI.dTrade){UI.dTrade=null;draftTimer=setTimeout(draftLiveTick,1800);UI.dTm={at:Date.now(),dur:1800};render();return;}
  if(!D.pend&&draftTradeBeat()){draftTimer=setTimeout(draftLiveTick,2600);render();return;}
  aiPick();if(G.phase!=='draft'){UI.dLive=false;render();return;}showPick();draftTimer=setTimeout(draftLiveTick,2000);render();}
/* agree any draft-day trade for the pick on the clock now, and put it on the board; true if one was made */
function draftTradeBeat(){const D=G.draft;if(!D||D.order[D.idx]===G.user)return false;let dt=null;try{dt=draftDayTrade();}catch(e){dt=null;}
  if(!dt)return false;D.pend=dt;UI.dTrade=dt.n;UI.dReveal=null;return true;}
function nextPickAct(){const D=G.draft;if(G.phase!=='draft'||!D||D.order[D.idx]===G.user)return;clearTimeout(draftTimer);draftTimer=null;UI.dLive=false;
  const go=()=>{UI.dTrade=null;aiPick();if(G.phase==='draft')showPick();};
  if(UI.dTrade||D.pend){go();return;}
  if(draftTradeBeat()){draftTimer=setTimeout(()=>{UI.dTrade=null;if(G.phase==='draft')render();draftTimer=setTimeout(()=>{if(G.phase==='draft'&&G.draft.pend){go();render();}},1500);},2400);return;}
  go();}
function draftLiveToggle(){clearTimeout(draftTimer);draftTimer=null;if(UI.dLive){UI.dLive=false;if(UI.dReveal!=null){UI.dRevT=setTimeout(()=>{UI.dReveal=null;if(G.phase==='draft')render();},1200);}return;}
  if(G.phase!=='draft')return;if(G.draft.order[G.draft.idx]===G.user){return;}
  UI.dLive=true;draftTimer=setTimeout(draftLiveTick,UI.dReveal!=null?1200:2000);if(UI.dReveal==null)UI.dTm={at:Date.now(),dur:2000};}
const SCOUT_TAKE={Generational:['Rare, rare talent','Franchise-changer','Can\'t-miss prospect','Generational upside','Once-a-decade player','Hall of Fame tools','Instant game-changer','Best in the class','Scouts are drooling','Built in a lab','Elite in every trait','True difference-maker','Face-of-the-league type','No real weaknesses','Freak athlete, polished','Day-one superstar','The prize of the draft','Worth trading up for'],
  Franchise:['Day-one starter','Pro-ready','High floor, high ceiling','Plug-and-play star','Future Pro Bowler','Polished and productive','Big-game performer','Rare instincts','Elite athlete','Scheme-proof talent','Ready for Week 1','Tone-setter','Leader in the locker room','Explosive playmaker','Smooth, natural mover','Plays faster than he times','Instant upgrade','Cornerstone piece'],
  Starter:['Solid contributor','Upside if he develops','Reliable starter','Smart, tough, coachable','High motor','Good bones, needs polish','Steady and dependable','Starter by Year 2','Scheme fit matters','Plays with an edge','Quietly productive','Good instincts','Workhorse mentality','Ascending prospect','Sneaky value','Technically sound','Plus athlete, still raw','Solid all-around'],
  Bench:['Developmental project','Raw, needs time','Special-teams value','Late-round flier','Camp body with upside','Practice-squad stash','Toolsy but raw','Depth piece','Needs a year or two','Long shot','Small-school sleeper','One trait to build on','Rotational upside','All effort, all the time','Backup ceiling','Worth a flier','Needs a pro weight room','Situational player']};
const SCOUT_POS={QB:['Big arm','Pinpoint accuracy','Reads it fast','Calm in the pocket','Extends plays','Throws with anticipation'],RB:['Breaks tackles','Home-run speed','Patient runner','Three-down back','Hard to bring down'],WR:['Separates easily','Strong hands','Deep threat','Crisp routes','Wins contested balls'],TE:['Mismatch weapon','Plus blocker','Reliable hands','Red-zone target'],
  OL:['Road grader','Anchor in pass pro','Nasty finisher','Quick feet','Plays with leverage'],DL:['Wins off the snap','Heavy hands','Real pass-rush plan','Collapses the pocket','Hard to block one-on-one'],LB:['Sideline to sideline','Downhill thumper','Coverage linebacker','Always around the ball'],CB:['Sticky in man','Ball hawk','Press specialist','Mirrors receivers'],S:['Rangy center fielder','Big hitter','Disguises coverages','Instinctive in space'],K:['Big leg','Ice in his veins','Automatic inside 50'],P:['Booming leg','Pins it deep','Great hang time']};
/* scouting blurbs: hashed per player, and never repeated within the same draft board */
const scoutTake=(p,used)=>{const r=seeded((p.id*2654435761+G.year*97)%1000003);r();r();const lab=potLabel(p),pos=SCOUT_POS[p.pos]||[],gen=SCOUT_TAKE[lab]||(lab==='Elite'?SCOUT_TAKE.Franchise:SCOUT_TAKE.Bench);
  const L=r()<.4&&lab!=='Bench'&&pos.length?[...pos,...gen]:[...gen,...pos];const st=Math.floor(r()*L.length);
  for(let k=0;k<L.length;k++){const t=L[(st+k)%L.length];if(!used||!used.has(t)){if(used)used.add(t);return t;}}return L[st];};
function renderDraft(){
  const D=G.draft,onClock=D.order[D.idx],me=onClock===G.user,rd=Math.floor(D.idx/G.teams.length)+1,NT=G.teams.length,ot=T(onClock),pm=new Map(G.players.map(p=>[p.id,p]));
  const myPicks=D.order.map((t,i)=>t===G.user?i:-1).filter(i=>i>=0),left=myPicks.filter(i=>i>=D.idx).length;
  const pros=D.pros.filter(p=>UI.draftPos==='All'||p.pos===UI.draftPos).sort((a,b)=>(a.brk||999)-(b.brk||999));
  const last=D.log[D.log.length-1],lp=last&&pm.get(last.pid),fresh=last&&UI.dLastShown!==last.n;if(last)UI.dLastShown=last.n;
  const pick=D.idx+1,inRd=D.idx%NT+1,live=!!UI.dLive,rev=!!(last&&lp&&UI.dReveal===last.n);
  /* the LED board animates only when what it shows changes, never because the user tapped something */
  const trB=!rev&&D.pend&&UI.dTrade===D.idx+1?D.pend:null;
  const ledK=rev?'r'+last.n:trB?'t'+D.idx:'c'+D.idx,ledNew=UI.dLedK!==ledK;if(ledNew)UI.dLedK=ledK;
  const tmS=UI.dTm&&live&&!me?`animation-duration:${UI.dTm.dur}ms;animation-delay:-${Math.min(UI.dTm.dur,Date.now()-UI.dTm.at)}ms`:'';

  let h=`<div class="dnw">${steps(2)}
    <div class="dn-top"><span class="dn-yr">${G.year}<i class="dn-gfl">${gflLogo()}</i><b>DRAFT</b></span><span class="dn-rd"><span>Rd ${rd} · Pick ${inRd}</span><small>${pick} overall</small></span></div>
    ${rev?(()=>{const pt=T(last.tid);return `<div class="dn-stage" style="--tc:${pt.color};--tc2:${pt.c2||'#FFFFFF'}"><button class="dn-led rv${ledNew?'':' nofl'}" data-act="player" data-v="${lp.id}"><div class="dn-ledi"><span class="dn-pf2">${faceSVG(lp)}<span class="dn-pfl">${logoSVG(pt)}</span></span><div class="dn-lt"><span>The pick is in · #${last.n}${last.tr!=null?` · Trade with ${T(last.tr).abbr}`:''}</span><b>${fname(lp)}</b><small>${lp.pos} · ${lp.col||'—'} · ${cn(pt)}</small><em class="plab ${potLabel(lp).toLowerCase()}">${potLabel(lp)}</em></div></div></button></div>`;})()
    :trB?(()=>{const U=T(trB.up),Dn=T(trB.dn);return `<div class="dn-stage" style="--tc:${U.color};--tc2:${U.c2||'#FFFFFF'}"><div class="dn-led tr${ledNew?'':' nofl'}"><div class="dn-ledi"><span class="dn-trl">${logoSVG(Dn)}<i>⇄</i>${logoSVG(U)}</span><div class="dn-lt"><span>Trade · Pick ${trB.n}</span><b>${U.abbr} trade up</b><small>${U.city} ${U.name} get it from ${Dn.abbr}</small></div></div></div></div>`;})()
    :`<div class="dn-stage ${me?'me':''}" style="--tc:${ot.color};--tc2:${ot.c2||'#FFFFFF'}">
      <div class="dn-led oc${ledNew?'':' nofl'}" style="${me?`animation-delay:-${Date.now()%1400}ms`:''}"><div class="dn-ledi"><span class="dn-ll">${logoSVG(ot)}</span><div class="dn-lt"><span>${me?"You're on the clock":'On the clock'}</span><b>${cn(ot)}</b><small>${D.orig[D.idx]!==onClock?`Pick via ${T(D.orig[D.idx]).abbr}`:`${ot.w}–${ot.l} last season`}</small></div></div>
        <div class="dn-tm"><i class="${live&&!me?'run':''}" style="${tmS}"></i></div></div></div>`}
    <div class="dn-btns">${me?`<div class="dn-you">Pick a prospect below</div>`:`<button class="btn ${live?'':'primary'} dn-live" data-act="draftLive"><i class="dn-ic">${live?'❚❚':'▶'}</i>${live?'Pause':D.log.length?'Resume':'Start draft'}</button><button class="btn" data-act="nextPick">Next pick</button>${left?'<button class="btn" data-act="simToPick">To my pick</button>':''}`}<button class="btn${UI.cfm==='ad'?' cfm':''}" data-act="autoDraft">${cfmL('ad',left?'Auto-draft':'Finish')}</button></div>
    ${needsHTML('draftPos')}
    <div class="dn-mine">${myPicks.map(i=>{const l=D.log.find(x=>x.n===i+1),p2=l&&pm.get(l.pid);return `<span class="dn-mp ${i===D.idx?'now':l?'done':''}">R${Math.floor(i/NT)+1} · #${i+1}${p2?` <b>${p2.l}</b>`:''}</span>`;}).join('')||'<span class="muted">You have no picks this year.</span>'}</div></div>`;
  const dt=UI.dtab==='board'?'board':'pros';
  h+=`<div class="seg dn-seg">${[['pros','Prospects'],['board','Big board']].map(([k,l])=>`<button class="${dt===k?'on':''}" data-act="dtab" data-v="${k}">${l}</button>`).join('')}</div>`;
  if(dt==='pros'){const rng=(lo,hi)=>{const a=clamp((lo-40)/55*100,0,100),b=clamp((hi-40)/55*100,0,100);return `<span class="dn-rng"><i class="qb${tierP((lo+hi)/2)}" style="left:${a}%;width:${Math.max(4,b-a)}%"></i></span>`;};
    h+=`<div class="dn-pros">${chips('draftPos')}
    ${(()=>{UI._tkU=new Set();return '';})()}${(UI.prosAll?pros:pros.slice(0,25)).map(p=>{const tk=scoutTake(p,UI._tkU),top=(p.brk||99)<=10;
      return `<div class="sc-card ${top?'t10':''}" data-act="player" data-v="${p.id}" role="button"><div class="sc-rk"><small>Rank</small><b>${p.brk||'—'}</b></div><button class="sc-face" data-act="player" data-v="${p.id}">${faceSVG(p)}<span class="sc-pos">${p.pos}</span></button>
        <div class="sc-b"><div class="sc-n">${fname(p)}</div><div class="sc-m">${p.col||'—'} · Age ${p.age}</div><div class="sc-l">${potChip(p)}<span class="sc-tk">“${tk}”</span></div>
          <div class="sc-r">${rng(p.lo,p.hi)}<b>${p.lo}–${p.hi}</b><small>OVR</small></div></div>
        <button class="sc-dr ${me?'on':''}" data-act="draft" data-v="${p.id}" ${me?'':'disabled'}>Draft</button></div>`;}).join('')||'<div class="empty">No prospects left at this position.</div>'}
    ${pros.length>25?`<button class="link dn-more" data-act="prosAll">${UI.prosAll?'Show top 25':'Show all prospects'}</button>`:''}</div>`;return h;}
  const rd2=UI.boardRd||rd;
  h+=`<div class="bb"><div class="bb-h"><span>THE BIG BOARD</span><small>${D.log.length} of ${D.order.length} picks in</small></div>
    <div class="bb-rds">${Array.from({length:ROUNDS},(_,i)=>i+1).map(n=>`<button class="${rd2===n?'on':''}" data-act="boardRd" data-v="${n}">Round ${n}</button>`).join('')}</div>
    <div class="bb-g">${D.order.slice((rd2-1)*NT,rd2*NT).map((tid,k)=>{const n=(rd2-1)*NT+k+1,l=D.log.find(x=>x.n===n),pl=l&&pm.get(l.pid),tm=T(tid),now=n===D.idx+1,fl=pl&&last&&last.n===n&&fresh;
      const via=D.orig&&D.orig[n-1]!==tid?`via ${T(D.orig[n-1]).abbr}`:'';
      return `<${pl?'button':'div'} class="bbt ${pl?'in':''} ${now?'now':''} ${tid===G.user?'me':''} ${fl?'flip':''}" style="--tc:${tm.color}" ${pl?`data-act="player" data-v="${pl.id}"`:''}>
        <span class="bbt-n">${n}</span><span class="bbt-l">${logoSVG(tm)}</span>
        ${pl?`<span class="bbt-p"><small>${pl.f}</small><b>${pl.l}</b><em>${pl.pos} · ${pl.col||''}</em></span>`:`<span class="bbt-p"><b class="bbt-tm">${tm.abbr}</b><em>${now?'ON THE CLOCK':via||'&nbsp;'}</em></span>`}</${pl?'button':'div'}>`;}).join('')}</div></div>`;
  return h;
}
function chips(key,withAll=true,withPicks=false){return `<div class="chips" data-key="${key}">${(withAll?['All']:[]).concat(POS_ORDER,withPicks?['Picks']:[]).map(p=>`<button class="chip ${UI[key]===p?'on':''}" data-act="chip" data-k="${key}" data-v="${p}">${p}</button>`).join('')}</div>`;}

/* ---------- roster ---------- */
function playerRow(p,opts={}){
  const right=opts.right!=null?opts.right:`<span class="sal">${money(p.salary)}<br>${p.yrs>0?p.yrs+' yr':'expiring'}</span>`;
  return `<button class="row" data-act="player" data-v="${p.id}">${ph(p)}<div style="min-width:0"><div class="nm">${fname(p)}</div><div class="meta">${statusTag(p)}Age ${p.age}${opts.meta||''}</div></div><span class="ovr ${ovrCls(p.ovr)}">${ovrS(p)}</span>${right}</button>`;
}
function teamOverview(tid,plain){
  const me=tid===G.user&&!plain;   /* plain: your team as any other team sees it (opened from standings, power rankings) */
  const r=roster(tid),pay=payroll(tid),rt=teamRatings(tid),rk=k=>1+G.teams.filter(t=>teamRatings(t.id)[k]>rt[k]).length,iss=me?rosterIssue(G.phase==='final'):null;
  return `<div class="card"><div class="card-h"><h3>Team overview</h3><span class="eyebrow">${r.length}/${RMAX} players</span></div>
    ${me?`<div class="rkmini">${[['OVR','ovr'],['OFF','off'],['DEF','def']].map(([l,k])=>`<div><span>${l}</span><b class="q${tierT(rt[k])}">${Math.round(rt[k])}</b><small>#${rk(k)} in the league</small></div>`).join('')}</div>${needsHTML('rosterPos')}`
      :`<div class="kv rk">${[['Overall','ovr'],['Offense','off'],['Defense','def']].map(([l,k])=>`<div><span>${l}</span><b class="q${tierT(rt[k])}">${Math.round(rt[k])}</b><small>#${rk(k)} in league</small></div>`).join('')}</div>`}
    <div class="capline"><span class="eyebrow">Salary cap</span><span class="capn"><b class="${pay>capNow()?'neg':''}">${money(pay)}</b> / ${money(capNow())} · ${money(nextYear(tid))} committed next year</span></div>
    ${(()=>{const dc=deadCap(tid);return `<div class="capbar"><i class="u" style="width:${clamp((pay-dc)/capNow()*100,0,100)}%"></i>${dc?`<i class="d" style="width:${clamp(dc/capNow()*100,0,100)}%"></i>`:''}</div>`;})()}
    ${(()=>{const L=deadList(tid);if(!L.length)return '';const dc=deadCap(tid);
      return `<div class="deadc"><div class="deadh"><span class="eyebrow">Dead cap</span><b class="neg">${money(dc)} this season</b></div>${L.map(d=>`<div class="deadr"><span>${d.pos?d.pos+' ':''}${d.n||'Released player'}</span><b>${d.now?money(r2(d.now)):'—'}</b><small>${d.later?`+${money(r2(d.later))} through ${d.last}`:'this season only'}</small></div>`).join('')}
      <p class="muted" style="font-size:12px;margin:8px 0 0">Releasing a player under contract leaves 40% of his salary on the cap this season and 20% for each of up to two more. Trades and expiring deals leave nothing.</p></div>`;})()}
    ${issueHTML(iss)}</div>`;
}
function rosterCard(tid,key,plain){
  const st=new Set(starterIds(tid)),mine=tid===G.user&&!plain;
  if(UI[key]==='Picks'){const pk=picksOf(tid);return `<div class="card">${chips(key,true,true)}<div class="list">${pk.map(x=>`<div class="row" style="grid-template-columns:30px minmax(0,1fr)">${badge(T(x.orig),'sm')}<div style="min-width:0"><div class="nm">${x.y} Round ${x.rd}</div><div class="meta">${x.orig!==x.own?'Via '+cn(T(x.orig))+' · ':''}${/^No/.test(pickProj(x))?'Pick '+pickProj(x):'Projected '+pickProj(x).toLowerCase()+' pick'}</div></div></div>`).join('')||'<div class="empty">No draft picks.</div>'}</div></div>`;}
  const list=roster(tid).filter(p=>UI[key]==='All'||p.pos===UI[key]).sort((a,b)=>b.ovr-a.ovr);
  let last=null;const rows=list.map(p=>{let hd='';
    if(mine&&UI[key]!=='All'&&p.pos!==last){last=p.pos;const h=healthyAt(tid,p.pos),n=roster(tid).filter(x=>x.pos===p.pos).length;
      hd=`<div class="poshd ${h<REQ[p.pos]?'short':''}"><b>${p.pos}</b><span>${REQ[p.pos]} healthy required · ${h} healthy · ${n} on roster</span></div>`;}
    return hd+playerRow(p,{meta:(st.has(p.id)?' · Starter':'')+(p.req?'<br><b class="loss">Wants out</b>':'')});}).join('');
  return `<div class="card">${chips(key,true,true)}<div class="list">${rows||'<div class="empty">No players at this position.</div>'}</div></div>`;
}
function renderTeamTab(){
  const tv=['sched','rel'].includes(UI.myTab)?UI.myTab:'team';
  return `<div class="seg lr-tseg">${[['team','My roster'],['sched','My schedule'],['rel','Morale']].map(([k,l])=>`<button class="${tv===k?'on':''}" data-act="myTab" data-v="${k}">${l}</button>`).join('')}</div>`+
    (tv==='rel'?relationsView():tv==='sched'?`<div class="card"><div class="card-h"><h3>${G.year} schedule</h3></div>${teamScheduleHTML(G.user)}</div>`:teamOverview(G.user)+gmCard(G.user)+rosterCard(G.user,'rosterPos'));
}

/* ---------- league ---------- */
function allGames(){return [...G.sched.flat(),...(G.po?G.po.rounds.flat():[])];}
/* any game by id, the All-Star Game included (it stays out of allGames so it never touches records, scorigami or standings) */
const gameById=id=>allGames().find(x=>x.id===id)||(G.asg&&G.asg.g&&G.asg.g.id===id?G.asg.g:null);
function recordBook(){
  initRec();const sc=UI.recScope||'game',pm=new Map(G.players.map(p=>[p.id,p])),uab=G.user>=0&&G.teams[G.user]?T(G.user).abbr:'';
  const where=e=>sc==='game'?`${e.t} vs ${e.o} · Wk ${e.w}, ${e.y}`:sc==='season'?`${e.t} · ${e.y}`:`${e.active?e.t+' · active':'Retired'} · ${e.seasons} season${e.seasons===1?'':'s'}`;
  const cards=RCATS.map(([k,l])=>{
    const L=sc==='career'?careerBoard(k):(G.rec[sc][k]||[]);
    if(!L.length)return `<div class="recrow"><div class="eyebrow">${l}</div><div class="muted" style="font-size:14px;margin-top:4px">No record set yet.</div></div>`;
    const top=L[0],pp=pm.get(top.pid)||{id:top.pid,tid:null,pos:top.pos,age:top.age||32};
    return `<div class="recrow"><div class="eyebrow">${l}</div>
      <button class="rechold" ${pm.get(top.pid)?`data-act="player" data-v="${top.pid}"`:''}>${ph(pp)}<div style="min-width:0;flex:1"><div class="nm ${top.t===uab&&(sc!=='career'||top.active)?'mine':''}">${top.n}</div><div class="meta">${top.pos} · ${where(top)}</div></div><span class="recv">${top.v.toLocaleString()}</span></button>
      ${L.length>1?`<ol class="recrest" start="2">${L.slice(1).map(e=>`<li><span class="${e.t===uab&&(sc!=='career'||e.active)?'mine':''}">${e.n}</span> <span class="muted">${sc==='game'?e.t+" '"+String(e.y).slice(2):sc==='season'?e.t+" '"+String(e.y).slice(2):e.active?e.t:'Ret.'}</span><b>${e.v.toLocaleString()}</b></li>`).join('')}</ol>`:''}</div>`;}).join('');
  const note=sc==='game'?'Regular-season games only.':sc==='season'?`Seasons are added to the book when the regular season ends.`:`Includes the current season in progress. Retired players stay on the board.`;
  return `<div class="card">
    <div class="seg" style="margin-bottom:6px">${[['game','Game'],['season','Season'],['career','Career']].map(([k,l])=>`<button class="${sc===k?'on':''}" data-act="recScope" data-v="${k}">${l}</button>`).join('')}</div>
    <p class="muted" style="font-size:13px;margin:6px 0 4px">${note} Your players are highlighted.</p>${cards}</div>`;
}
function renderLeague(){
  if(!['power','standings','leaders','inactive'].includes(UI.league))UI.league='power';
  const seg=`<div class="seg seg5">${[['power','Power'],['standings','Standings'],['leaders','Leaders'],['inactive','Inactives']].map(([k,l])=>`<button class="${UI.league===k?'on':''}" data-act="seg" data-v="${k}">${l}</button>`).join('')}</div>`;
  let b='';
  if(UI.league==='power'){
    const reg=G.phase==='regular',fresh=!reg&&!['playoffs','done'].includes(G.phase);   /* offseason: last year is history, rank on rosters alone */
    const pr=prNow().map(T),gp=!fresh&&G.teams.some(t=>t.w+t.l>0);
    const mvOf=(t,i)=>{const prev=G.prevPower&&reg?G.prevPower[t.id]:null;return prev?prev-(i+1):0;};
    const mvChip=mv=>`<span class="pr-mv ${mv>0?'up':mv<0?'dn':''}">${mv>0?'▲'+mv:mv<0?'▼'+(-mv):'—'}</span>`;
    const diff=t=>{const d=t.pf-t.pa;return t.w+t.l?`<span class="pr-pd ${d>0?'pdp':d<0?'pdn':''}">${d>0?'+':''}${d}</span>`:'';};
    const skChip=t=>{const sk=reg?streak(t.id):'';return sk?`<span class="pr-sk ${sk[0]==='W'?'w':'l'}">${sk}</span>`:'';};
    /* the last five results, oldest first */
    const form=t=>{if(!reg&&!['playoffs','done'].includes(G.phase))return '';const o=[];for(let i=Math.min(G.week,G.sched.length)-1;i>=0&&o.length<5;i--){const x=G.sched[i].find(z=>z.h===t.id||z.a===t.id);if(x&&x.played)o.unshift((x.hs>x.as?x.h:x.a)===t.id?'w':'l');}return o.length?`<span class="pw-fm">${o.map(c=>`<i class="${c}"></i>`).join('')}</span>`:'';};
    const scs=pr.map(t=>fresh?teamRatings(t.id).ovr:powerScore(t)),hi=Math.max(...scs),lo=Math.min(...scs),wOf=i=>Math.round(14+86*(scs[i]-lo)/Math.max(.01,hi-lo));
    const t1=pr[0],ink=lumOf(t1.color)>.42?'#10141A':'#FFFFFF',mv1=mvOf(t1,0);
    const hero=`<button class="pw-hero ${t1.id===G.user?'me':''}" data-act="team" data-v="${t1.id}" style="--tc:${t1.color};--tc2:${t1.c2||'#FFFFFF'};--ti:${ink}"><i class="pw-hl">${logoSVG(t1)}</i>
      <span class="pw-h1">No. 1${t1.id===G.user?' · your team':''}</span><b class="pw-hn" style="font-size:${t1.name.length>10?29:t1.name.length>9?33:t1.name.length>7?38:t1.name.length>5?46:52}px">${t1.name}</b>
      <span class="pw-hc">${t1.city}${gp?` · ${t1.w}–${t1.l}`:''}</span>
      <span class="pw-hx">${gp?`${skChip(t1)}${mvChip(mv1)}${diff(t1)}`:`<span class="pr-pre">${fresh?'Offseason':'Preseason'}</span>`}${form(t1)}</span></button>`;
    /* who moved most this week */
    let movers='';if(reg&&G.prevPower&&gp){const M=pr.map((t,i)=>({t,i,mv:mvOf(t,i)})),up=M.slice().sort((a,b)=>b.mv-a.mv)[0],dn=M.slice().sort((a,b)=>a.mv-b.mv)[0];
      const card=(x,l,c)=>`<button class="pw-mv ${c}" data-act="team" data-v="${x.t.id}" style="--tc:${x.t.color}">${badge(x.t,'sm')}<span class="pw-mt"><small>${l}</small><b>${x.t.name}</b></span><em>${c==='up'?'▲':'▼'}${Math.abs(x.mv)}</em></button>`;
      if(up.mv>=2||dn.mv<=-2)movers=`<div class="pw-mvs">${up.mv>=2?card(up,'Rising','up'):''}${dn.mv<=-2?card(dn,'Falling','dn'):''}</div>`;}
    const TIERS=[[1,'Contenders'],[6,'In the mix'],[14,'On the fringe'],[24,'Looking ahead']];
    const rows=pr.slice(1).map((t,k)=>{const i=k+1,mv=mvOf(t,i),th=TIERS.find(x=>x[0]===i);
      return `${th?`<div class="pw-t"><span>${th[1]}</span></div>`:''}<button class="pw-r ${i<6?'lg':''} ${t.id===G.user?'me':''}" data-act="team" data-v="${t.id}" style="--tc:${t.color};--w:${wOf(i)}%">
        <span class="pw-rk">${i+1}</span>${badge(t,'sm')}<div class="pw-nm"><b>${t.name}${t.id===G.user?'<i class="pw-you">You</i>':''}</b><small>${[t.city,gp?`${t.w}–${t.l}`:''].filter(Boolean).join(' · ')}</small></div>
        ${form(t)}${gp&&reg?mvChip(mv):'<span class="pr-mv"></span>'}<i class="pw-bar"><i></i></i></button>`;}).join('');
    b=`<div class="pw">${hero}${movers}${rows}</div>`;
  }else if(UI.league==='standings'){
    const c=UI.stConf??(G.user>=0&&G.teams[G.user]?T(G.user).conf:0);
    const od=playoffOdds(),reg=G.phase==='regular',post=['playoffs','done'].includes(G.phase),gp0=(reg||post)&&G.teams.some(t=>t.w+t.l>0);   /* once the offseason starts, last year's table is history: everyone is 0–0 */
    const pct1=v=>v>=.995?'>99%':v<=.005?'<1%':Math.round(v*100)+'%';
    /* four division boxes, two by two, so the whole conference fits on one screen */
    const sd=post&&G.po?G.po.seeds[c]:gp0?seedOrder(c).slice(0,7).map(t=>t.id):[];
    const lockCh=o=>o.lock==='in'?`<i class="cs-lk in">Clinched</i>`:o.lock==='out'?`<i class="cs-lk out">Out</i>`:'';
    const box=d=>{const L=standings(c).filter(t=>t.div===d);if(!gp0)L.sort((a,b)=>od[b.id].p-od[a.id].p);
      return `<div class="cs-div"><div class="cs-dh"><i style="color:${CONF_LOGO_C[c]}">${CONF_S[c]}</i> ${DIV_N[d]}</div>${L.map(t=>{const o=od[t.id],n=sd.indexOf(t.id)+1;
        const sub=gp0?`PF ${t.pf} · PA ${t.pa}`:t.city;
        return `<button class="cs-row ${t.id===G.user?'me':''} ${o.lock==='out'?'gone':''}" data-act="team" data-v="${t.id}" style="--tc:${t.color};--ti:${lumOf(t.color)>.42?'#10141A':'#FFFFFF'}">
          <span class="cs-lg">${badge(t,'sm')}</span><span class="cs-nm"><span class="cs-nl"><b style="font-size:${t.name.length>9?9.5:t.name.length>7?12:14}px">${t.name}</b>${n?`<i class="cs-sd">${n}</i>`:''}</span><small>${sub}</small></span>
          <span class="cs-rt"><b>${gp0?`${t.w}–${t.l}`:'0–0'}</b>${lockCh(o)||`<small>${pct1(o.p)}</small>`}</span></button>`;}).join('')}</div>`;};
    b=`<div class="seg cs-cf">${[0,1].map(k=>`<button class="${c===k?'on':''}" data-act="stConf" data-v="${k}"><i class="cs-cl">${confLogo(k)}</i>${CONF_S[k]}</button>`).join('')}</div>
      <div class="cs-wrap">
      <div class="cs-grid">${[3,1,2,0].map(box).join('')}</div>
      ${oneLine('Division winners are seeds 1–4 · three wild cards · No. 1 gets a bye','cs-note','11.5',2.05,'')}</div>`;
  }else if(UI.league==='inactive'){
    const iv=UI.inact||'inj',list=G.players.filter(p=>p.tid!=null&&(iv==='inj'?p.inj&&p.inj.wks>0:p.sus&&p.sus.g>0)).sort((a,b)=>b.ovr-a.ovr);
    const mine=list.filter(p=>p.tid===G.user),rest=list.filter(p=>p.tid!==G.user);
    const row=p=>`<button class="irow" data-act="player" data-v="${p.id}">${ph(p)}<div style="min-width:0"><div class="nm" style="display:flex;align-items:baseline;gap:6px;overflow:visible"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${fname(p)}</span><span class="ovr ${ovrCls(p.ovr)}${p.sd?' hasd':''}" style="font-size:16px;flex:none">${ovrS(p)}</span></div><div class="meta">${iv==='inj'?p.inj.t:p.sus.why}</div></div>
      <span class="itm">${badge(T(p.tid),'sm')}<small>${iv==='inj'?(p.inj.wks>=99?'Season':p.inj.wks+' wk'+(p.inj.wks===1?'':'s')):p.sus.g+' game'+(p.sus.g===1?'':'s')}</small></span></button>`;
    b=`<div class="seg">${[['inj',`Injuries (${G.players.filter(p=>p.tid!=null&&p.inj&&p.inj.wks>0).length})`],['sus',`Suspensions (${G.players.filter(p=>p.tid!=null&&p.sus&&p.sus.g>0).length})`]].map(([k,l])=>`<button class="${iv===k?'on':''}" data-act="inact" data-v="${k}">${l}</button>`).join('')}</div>
      <div class="card"><div class="card-h"><h3>Your team</h3></div>${mine.length?`<div class="list">${mine.map(row).join('')}</div>`:`<div class="empty">Nobody on your roster is ${iv==='inj'?'injured':'suspended'}.</div>`}</div>
      <div class="card"><div class="card-h"><h3>Around the league</h3></div>${rest.length?`<div class="list">${rest.slice(0,UI.inactAll?400:40).map(row).join('')}</div>${rest.length>40?`<button class="link" data-act="inactAll">${UI.inactAll?'Show fewer':`Show all ${rest.length}`}</button>`:''}`:`<div class="empty">No ${iv==='inj'?'injuries':'suspensions'} right now.</div>`}</div>`;
  }else if(UI.league==='leaders'){
    const LT=[['pass','Passing',[['pY','Passing yards'],['pT','Passing TDs'],['cmp','Completions']]],['rush','Rushing',[['rY','Rushing yards'],['rT','Rushing TDs'],['car','Carries']]],
      ['rec','Receiving',[['cY','Receiving yards'],['cT','Receiving TDs'],['c','Receptions']]],['def','Defensive',[['tk','Tackles'],['sk','Sacks'],['dI','Interceptions']]]];
    const lt=LT.find(x=>x[0]===UI.ldTab)||LT[0],cats=lt[2];
    const pool=G.players.filter(p=>p.tid!==null);
    b=`<div class="seg ld-seg">${LT.map(x=>`<button class="${x===lt?'on':''}" data-act="chip" data-k="ldTab" data-v="${x[0]}">${x[1]}</button>`).join('')}</div><div class="card"><div class="stack" style="padding:0">${cats.map(([k,l])=>{const top=pool.filter(p=>p.s[k]>0).sort((a,b)=>b.s[k]-a.s[k]).slice(0,5);
      return `<div><div class="eyebrow" style="margin-bottom:4px">${l}</div>${top.length?`<div class="list">${top.map(p=>`<button class="row ${p.tid===G.user?'mine-r':''}" style="grid-template-columns:46px minmax(0,1fr) auto" data-act="player" data-v="${p.id}">${ph(p)}<div style="min-width:0"><div class="nm">${fname(p)}</div><div class="meta">${T(p.tid).abbr} · <b class="${ovrCls(p.ovr)}">${ovrS(p)}</b><span class="ovl${p.sd?' sh':''}">OVR</span></div></div><span class="num" style="font-size:20px;font-weight:700">${p.s[k]}</span></button>`).join('')}</div>`:'<div class="muted" style="font-size:14px">No games played yet.</div>'}</div>`;}).join('')}</div></div>`;
  }
  return seg+b;
}

/* ---------- trade ---------- */
function pickRow(pk,side){const on=(UI.trade[side+'P']||[]).includes(pk.id);
  return `<button class="row prow ${on?'on':''}" data-act="tglp" data-k="${side}" data-v="${pk.id}"><span class="sel">${on?'✓':''}</span>${badge(T(pk.orig),'sm')}<div style="min-width:0"><div class="nm">${pk.y} Round ${pk.rd}</div><div class="meta">${pk.orig!==pk.own?'Via '+T(pk.orig).city+' · ':''}${/^No/.test(pickProj(pk))?'Pick '+pickProj(pk):'Projected '+pickProj(pk).toLowerCase()+' pick'}</div></div><span></span></button>`;}
function renderTrade(){
  const tv=['make','block','tx'].includes(UI.tview)?UI.tview:'make';
  const seg=`<div class="seg">${[['make','Make a trade'],['block','Trade block'],['tx','Transactions']].map(([k,l])=>`<button class="${tv===k?'on':''}" data-act="tview" data-v="${k}">${l}</button>`).join('')}</div>`;
  if(tv==='tx')return seg+txView();
  if(tv==='block')return seg+blockView();
  if(!tradeOpen())return seg+`<div class="card"><h3>Trades are closed</h3><p class="muted" style="margin:8px 0 0">${G.phase==='regular'?`The deadline passed after Week ${DEADLINE}. Trading reopens in the offseason.`:G.phase==='draft'?'Trading reopens right after the draft.':'Trading reopens in the offseason.'}</p></div>`;
  const ais=G.teams.filter(t=>t.id!==G.user);
  if(UI.trade.tid==null||UI.trade.tid===G.user)UI.trade.tid=ais[0].id;
  UI.trade.mineP=UI.trade.mineP||[];UI.trade.theirsP=UI.trade.theirsP||[];
  const ai=T(UI.trade.tid),e=evalTrade(),mode=aiTradeMode(ai.id),tk=side=>side==='mine'?'tposM':'tposT';
  const sideHTML=(tid,side)=>{const f=UI[tk(side)]||(UI[tk(side)]='All');return chips(tk(side),true,true)+(f==='Picks'?`<div class="list">${picks(tid,side)}</div>`:`<div class="list">${list(tid,side)||'<div class="empty">No players at this position.</div>'}</div>${f==='All'?`<div class="tier">Draft picks</div><div class="list">${picks(tid,side)}</div>`:''}`);};
  const pmT=new Map(G.players.map(p=>[p.id,p])),posHd=pos=>{const h=healthyAt(G.user,pos),outN=UI.trade.mine.map(id=>pmT.get(id)).filter(p=>p&&p.pos===pos&&!out(p)).length,inN=UI.trade.theirs.map(id=>pmT.get(id)).filter(p=>p&&p.pos===pos&&!out(p)).length,after=h-outN+inN;
    return `<div class="poshd ${after<REQ[pos]?'short':''}"><b>${pos}</b><span>${REQ[pos]} required · ${h} healthy${outN||inN?` · ${after} after trade`:''}</span></div>`;};
  const list=(tid,side)=>{let last=null;return roster(tid).filter(p=>p.yrs>0&&(UI[tk(side)]==='All'||p.pos===UI[tk(side)])).sort((a,b)=>b.ovr-a.ovr).map(p=>{const on=UI.trade[side].includes(p.id);
    const hd=side==='mine'&&UI[tk(side)]!=='All'&&p.pos!==last?(last=p.pos,posHd(p.pos)):'';
    const tn=tradedNow(p);
    return hd+`<button class="row ${on?'on':''}" style="grid-template-columns:24px 46px minmax(0,1fr) auto${tn?';opacity:.5':''}" data-act="${tn&&!on?'noop':'tgl'}" data-k="${side}" data-v="${p.id}" ${tn&&!on?'aria-disabled="true"':''}><span class="sel">${on?'✓':''}</span>${ph(p)}<div style="min-width:0"><div class="nm">${fname(p)}</div>${tn?`<div style="margin:2px 0 1px;line-height:1"><span class="stt sus" style="margin:0">${pendFA(p)?'CONTRACT IS UP':'TRADED THIS SEASON'}</span></div>`:''}<div class="meta">${tn?'':statusTag(p)}${p.req&&!tn?'<span class="stt sus">WANTS OUT</span>':''}Age ${p.age} · ${money(p.salary)} × ${p.yrs}</div></div><span class="ovr ${ovrCls(p.ovr)}">${ovrS(p)}</span></button>`;}).join('');}
  const picks=(tid,side)=>picksOf(tid).map(pk=>pickRow(pk,side)).join('')||'<div class="empty">No picks.</div>';
  const U=T(G.user),qb=x=>x>=1?1:x>=.9?2:x>=.75?3:x>=.6?4:x>=.4?5:6;
  const it=(side,body,act,id)=>`<button class="tb-it" data-act="${act}" data-k="${side}" data-v="${id}">${body}<i>×</i></button>`;
  const col=(t,side,pl,pk,room)=>`<div class="tb-col" style="--tc:${t.color}"><div class="tb-hd">${badge(t,'xs')}<b>${t.abbr}</b><span>sends</span></div>
    <div class="tb-list">${pl.map(p=>it(side,`<span class="tb-pos">${p.pos}</span><span class="tb-nm">${pname(p)}</span><b class="${ovrCls(p.ovr)}">${ovrS(p)}</b>`,'tgl',p.id)).join('')}${pk.map(x=>it(side,`<span class="tb-pos pk">R${x.rd}</span><span class="tb-nm">${x.y} <small>${x.orig!==x.own?'via '+T(x.orig).abbr:pickProj(x)}</small></span>`,'tglp',x.id)).join('')}${pl.length+pk.length?'':'<div class="tb-empty">Nothing yet</div>'}</div>
    <div class="tb-cap"><span>Cap after</span><b class="${room<0?'neg':''}">${money(room)}</b></div></div>`;
  return seg+`<div class="card tp-card">${badge(ai)}<div class="tp-sel"><select id="tradeTeam" aria-label="Trade partner">${ais.map(t=>`<option value="${t.id}" ${t.id===ai.id?'selected':''}>${cn(t)}</option>`).join('')}</select>
      <div class="tp-meta"><b>${mode==='contend'?'Contending':mode==='rebuild'?'Rebuilding':'On the fence'}</b> · ${money(capRoom(ai.id))} cap room</div></div></div>
    <div class="card tb">${col(U,'mine',e.mine,e.mineP,e.userRoom)}${col(ai,'theirs',e.theirs,e.theirsP,e.aiRoom)}
      <div class="tb-acc"><div class="tb-acch"><span>${e.empty?'Add players or picks':e.verdict}</span>${e.empty||e.block?'':`<b>${Math.round(e.pct*100)}%</b>`}</div><div class="tb-bar"><i style="width:${e.empty?0:Math.max(4,Math.round(e.pct*100))}%;background:var(--q${qb(e.pct)})"></i></div></div></div>
    <div class="seg">${[['mine','My team'],['theirs',cn(ai)]].map(([k,l])=>`<button class="${(UI.tside||'mine')===k?'on':''}" data-act="tside" data-v="${k}">${l}</button>`).join('')}</div>
    <div class="card">${(UI.tside||'mine')==='mine'?sideHTML(G.user,'mine'):sideHTML(ai.id,'theirs')}</div>
    <div class="tb-go sticky-sum"><button class="btn primary" data-act="propose" ${e.empty?'disabled':''}>Propose trade</button><button class="btn" data-act="clearTrade" ${e.empty?'disabled':''}>Clear board</button></div>`;
}
function assetChips(pl,pk){
  const pm=new Map(G.players.map(p=>[p.id,p]));
  return [...pl.map(id=>{const p=pm.get(id);return p?`<button class="asset asset-p" data-act="player" data-v="${p.id}">${ph(p,'sm')}<span>${pname(p)} <b class="${ovrCls(p.ovr)}">${ovrS(p)}</b><small>${p.pos} · Age ${p.age}</small></span></button>`:'';}),
    ...pk.map(id=>{const x=G.picks.find(q=>q.id===id);return x?`<span class="asset pk"><span class="pkb">R${x.rd}</span><span>${x.y} Round ${x.rd}<small>${x.orig!==x.own?'via '+T(x.orig).abbr+' · ':''}${pickProj(x)}</small></span></span>`:'';})].join('');
}
function blockView(){

  if(!tradeOpen())return `<div class="card"><h3>The trade block is closed</h3><p class="muted" style="margin:8px 0 0">${G.phase==='regular'?`It shut down after the Week ${DEADLINE} deadline and reopens in the offseason.`:'It reopens when the season is over.'}</p></div>`;

  const pr=leagueCtx().rk;
  UI.blockPos=UI.blockPos||'All';
  const avail=G.players.filter(p=>p.tid!=null&&p.tid!==G.user&&p.yrs>0&&!out(p)&&!tradedNow(p)&&((p.req)||(pr[p.tid]>=18&&p.age>=27&&p.ovr>=70))&&(UI.blockPos==='All'||p.pos===UI.blockPos)).sort((a,b)=>b.ovr-a.ovr).slice(0,60);
  return `<div class="card">${chips('blockPos')}
    ${avail.length?`<div class="list">${avail.map(p=>`<button class="row" data-act="ask" data-v="${p.id}" style="grid-template-columns:46px minmax(0,1fr) auto auto">${ph(p)}<div style="min-width:0"><div class="nm">${fname(p)}</div><div class="meta">${p.req?'<span class="stt sus">WANTS OUT</span>':''}Age ${p.age} · ${money(p.salary)} × ${p.yrs}</div></div><span class="ovr ${ovrCls(p.ovr)}">${ovrS(p)}</span>${badge(T(p.tid),'sm')}</button>`).join('')}</div>`:'<div class="empty">Nobody is being shopped right now.</div>'}</div>`;
}
function txView(){
  const inSeason=['regular','playoffs'].includes(G.phase),f=UI.txf||'all',yr=G.phase==='done'?G.year+1:G.year;
  const L=(G.tx||[]).filter(x=>x.y===yr&&(['regular','playoffs','done'].includes(x.ph)===inSeason)&&(f==='all'||x.k===f));
  const when=x=>x.ph==='regular'?`${x.y} · Wk ${x.wk}`:x.ph==='playoffs'||x.ph==='done'?`${x.y} · Playoffs`:`${x.y} · Offseason`;
  return `<div class="card">
    <div class="chips" data-key="txf">${[['all','All'],['trade','Trades'],['sign','Signings'],['release','Releases']].map(([k,l])=>`<button class="chip ${f===k?'on':''}" data-act="txf" data-v="${k}">${l}</button>`).join('')}</div>
    ${L.length?`<div class="list">${L.slice(0,UI.txAll?400:60).map(x=>`<button class="txr" data-act="${x.k==='trade'?'txOpen':'player'}" data-v="${x.k==='trade'?x.id:x.pid}"><span class="txl">${x.k==='trade'?badge(T(x.a),'sm')+badge(T(x.b),'sm'):badge(T(x.tid),'sm')}</span><div style="min-width:0"><div class="eyebrow">${when(x)} · ${x.k==='trade'?'Trade':x.k==='sign'?'Signing':'Release'}</div><div class="txt">${x.txt}</div></div></button>`).join('')}</div>${L.length>60?`<button class="link" data-act="txAll">${UI.txAll?'Show fewer':'Show all'}</button>`:''}`:'<div class="empty">No transactions yet.</div>'}</div>`;
}
function txSheet(s){
  const x=(G.tx||[]).find(y=>y.id===s.id);if(!x||x.k!=='trade')return '';
  const pm=new Map(G.players.map(p=>[p.id,p]));
  const side=(tid,got)=>`<div class="card"><div class="card-h"><span class="tteam">${badge(T(tid))}<h3>${cn(T(tid))} ${tv(cn(T(tid)),'gets')}</h3></span></div><div class="list">
    ${got.pl.map(q=>{const p=pm.get(q.id);return `<button class="row" ${p?`data-act="player" data-v="${q.id}"`:''} style="grid-template-columns:46px minmax(0,1fr) auto">${p?ph(p):'<span></span>'}<div style="min-width:0"><div class="nm">${q.n}</div><div class="meta">${q.pos} · age ${q.age} at the trade</div></div><span class="ovr ${ovrCls(q.ovr)}">${ovrS(q)}</span></button>`;}).join('')}
    ${got.pk.map(k=>`<div class="row" style="grid-template-columns:46px minmax(0,1fr)"><span class="pkb big">R${k.rd}</span><div class="nm">${k.lbl}</div></div>`).join('')}${!got.pl.length&&!got.pk.length?'<div class="empty">Nothing</div>':''}</div></div>`;
  return `<div class="eyebrow">Trade · ${x.y}${x.ph==='regular'?' · Week '+x.wk:''}</div><h2>${cn(T(x.a))} – ${cn(T(x.b))}</h2>${side(x.a,x.gb)}${side(x.b,x.ga)}`;
}

/* ---------- market ---------- */
function renderMarketTab(){
  const seg=`<div class="seg">${[['fa','Free agents'],['trade','Trade']].map(([k,l])=>`<button class="${UI.market===k?'on':''}" data-act="mkt" data-v="${k}">${l}</button>`).join('')}</div>`;
  return seg+(UI.market==='trade'?renderTrade():renderMarket());
}
function renderHistory(){
  const hv=['teams','records','awards','hof','scor'].includes(UI.histView)?UI.histView:'teams';
  let b=`<div class="seg hseg">${[['teams','Teams'],['records','Records'],['awards','Awards'],['hof','H.O.F'],['scor','Scorigami']].map(([k,l])=>`<button class="${hv===k?'on':''}" data-act="histView" data-v="${k}">${l}</button>`).join('')}</div>`;
  if(hv==='records')return b+recordBook();
  if(hv==='awards'){
    const av=['covers','bowls'].includes(UI.awView)?UI.awView:'honors',ak=AWARD_SHORT[UI.awK]?UI.awK:'mvp';
    const covs=Object.keys(G.cover||{}).filter(y=>G.cover[y].seen||+y<G.year||G.phase!=='regular'||G.week>0).sort((a,b)=>b-a);
    const yrs=Object.keys(G.awards||{}).filter(y=>G.awards[y].revealed).sort((a,b)=>b-a),pm=new Map(G.players.map(p=>[p.id,p]));
    const top=`<div class="seg" style="margin-bottom:12px">${[['honors','Honors'],['covers','Covers'],['bowls','Bowls']].map(([k,l])=>`<button class="${av===k?'on':''}" data-act="awView" data-v="${k}">${l}</button>`).join('')}</div>`;
    if(av==='bowls')return b+top+bowlList();
    if(av==='covers'){
      return b+top+(covs.length?`<div class="covlist">${covs.map(y=>{const c=G.cover[y],p=pm.get(c.pid);return `<button class="card covmini" data-act="coverYear" data-v="${y}">${ph(p||covFP(c),'sm')}<div style="min-width:0"><div class="eyebrow">Gridiron ${String((+y)%100).padStart(2,'0')} cover athlete</div><div class="nm">${c.n}<small> · ${c.pos}</small></div></div>${badge(T(c.tid),'sm')}</button>`;}).join('')}</div>`:'<div class="card"><div class="empty">The first cover athlete is named before Week 1.</div></div>');}
    const rows=yrs.map(y=>{const a=G.awards[y].list.find(x=>x.k===ak);if(!a)return '';const c=a.c.find(x=>x.pid===a.win);if(!c)return '';const p=pm.get(c.pid);
      const t=T(c.tid),nm=(AWARD_DEFS.find(d=>d[0]===ak)||[])[1]||'';
      return `<button class="aw-sr awh-r${t.id===G.user?' me':''}" ${p?`data-act="player" data-v="${c.pid}"`:''}><span class="aw-tux">${tuxSVG(p||{id:c.pid,tid:c.tid,pos:c.pos,age:28})}</span><div class="aw-sk">${uniqSVG(TROPHY)}<span>${y} ${nm}</span></div><div class="awh-tx"><div class="aw-sn">${c.n}</div><div class="aw-sl">${c.pos} · ${t.city} ${t.name}</div>${c.line?`<div class="aw-sl awh-st">${c.line}</div>`:''}</div><span class="awh-rt">${badge(t,'sm')}</span></button>`;}).join('');
    return b+top+`<div class="seg" style="margin-bottom:12px">${AWARD_DEFS.map(([k])=>`<button class="${ak===k?'on':''}" data-act="awK" data-v="${k}">${AWARD_SHORT[k]}</button>`).join('')}</div>${rows?`<div class="aw-sum awh">${rows}</div>`:'<div class="card"><div class="empty">Honors are handed out after the conference championships.</div></div>'}`;
  }
  if(hv==='hof')return b+hofTab();
  if(hv==='scor')return b+scorTab();
  const rows=G.teams.map(t=>({t,a:teamAllTime(t)})).sort((x,y)=>y.a.titles-x.a.titles||((y.a.w/(y.a.w+y.a.l||1))-(x.a.w/(x.a.w+x.a.l||1)))||y.a.apps-x.a.apps);
  return b+`<div class="card fr-card">
    ${rows.map(({t,a},i)=>{const gp=a.w+a.l;return `<button class="frow ${t.id===G.user?'me':''}" data-act="franchise" data-v="${t.id}" style="--tc:${t.color};--tp:${teamPop(t)}">${badge(t)}<div style="min-width:0"><div class="nm">${t.city} ${t.name}</div><div class="meta">${a.w}–${a.l}${gp?` (${(a.w/gp).toFixed(3).replace(/^0/,'')})`:''}${a.apps?` · ${a.apps} playoff trip${a.apps===1?'':'s'} (${a.pw}–${a.pl})`:' · No playoff trips yet'}</div></div>
      <div class="tt-t">${a.titles?`<b>${a.titles}</b>${gbCup()}`:'<span class="muted">—</span>'}</div></button>`;}).join('')}</div>`;
}
function needsHTML(key){
  return `<div class="needs"><span class="eyebrow">${key==='rosterPos'?'Positions of need':'Your biggest needs'}</span><div class="needs-r">${winNeeds(G.user).slice(0,4).map(n=>`<button class="need ${UI[key]===n.pos?'on':''}" data-act="chip" data-k="${key}" data-v="${n.pos}"><b>${n.pos}</b><span class="${n.short?'loss':''}">${n.short?`+${n.short} needed`:n.low==null?'no starter':`${n.low} OVR<br>${n.w>=.05?`+${n.w.toFixed(1)} wins`:'No need'}`}</span></button>`).join('')}</div></div>`;
}
const offNews=()=>(offseasonStories()||'<div class="card"><div class="empty">No major news yet this offseason.</div></div>');
function faTabs(first){if(UI.faTab!=='news')UI.faTab=first[1];return `<div class="seg">${[first,['Offseason news','news']].map(([l,k])=>`<button class="${UI.faTab===k?'on':''}" data-act="faTab" data-v="${k}">${l}</button>`).join('')}</div>`;}
function faEventHTML(){
  const F=G.fae,mine=myOffers(G.user),pm=new Map(G.players.map(p=>[p.id,p]));
  if(F.stage==='results'){
    const res=F.results,my=res.filter(r=>r.offers.some(o=>o.tid===G.user)),won=my.filter(r=>r.tid===G.user).length,spin0=UI.faSpin===G.year;
    if(spin0&&!(UI.faSpinT>0))UI.faSpinT=Date.now();
    const spinEl=spin0?Date.now()-UI.faSpinT:9e9,spinNow=spinEl<3500;if(spin0&&!spinNow){UI.faSpin=-1;UI.faSpinT=0;}
    const tabs=faTabs(['Signings','sign']);if(UI.faTab==='news')return tabs+offNews();
    return `${tabs}<div class="card hero" style="--rd:-${spinNow?Math.max(0,Math.round(spinEl)):0}ms">${steps(1)}<h2>Free agency results</h2>
      <p class="muted ${spinNow&&my.length?'reel-after':''}" style="margin:6px 0 12px">${my.length?`You landed ${won} of your ${my.length} target${my.length===1?'':'s'}.`:'You did not make any offers.'}</p>
      ${my.length?`<div class="list">${my.map(r=>faResRow(r,pm,spinNow)).join('')}</div>`:''}
      <div class="btns"><button class="btn primary" data-act="faDone">Continue to the draft</button></div></div>
      <div class="card"><div class="card-h"><h3>Around the league</h3><span class="eyebrow">${res.filter(r=>r.tid!=null).length} signings</span></div>
      <div class="list">${res.filter(r=>!r.offers.some(o=>o.tid===G.user)).map(r=>faResRow(r,pm)).join('')||'<div class="empty">No other signings.</div>'}</div></div>`;
  }
  {const tabs=faTabs(['Free agents','list']);if(UI.faTab==='news')return tabs+offNews();}
  const room=r2(capRoom(G.user)-committed(G.user));
  const slots=(mine.length?mine:[null]).map(o=>{if(!o)return `<div class="slot empty-s">No offers yet. Make as many as your cap allows.</div>`;const p=pm.get(o.pid),od=faOdds(G.user,p,o.amt,o.yrs),rv=faOffers(p.id).length-1;
    return `<button class="slot" data-act="player" data-v="${p.id}">${ph(p,'sm')}<span class="fln">${pname(p)} <span class="muted">${p.ovr}</span><small>${money(o.amt)} × ${o.yrs} yr · ${rv} rival${rv===1?'':'s'}</small></span><b class="odds ${od>=.6?'hi':od>=.35?'md':'lo'}">${Math.round(od*100)}%</b></button>`;}).join('');
  return `${faTabs(['Free agents','list'])}<div class="card hero">${steps(1)}<h2>Free agency</h2>
    ${needsHTML('faPos')}
    <div class="eyebrow" style="margin-top:14px">Your offers · ${money(room)} cap room left</div>
    <div class="slots">${slots}</div>
    <div class="btns"><button class="btn primary${UI.cfm==='fa'?' cfm':''}" data-act="faSubmit">${cfmL('fa',mine.length?'Submit offers':'Skip free agency')}</button></div></div>
    ${faListHTML()}`;
}
function faResRow(r,pm,spin){
  const p=pm.get(r.pid)||{id:r.pid,tid:r.tid,pos:r.pos,age:28},t=r.tid!=null?T(r.tid):null,mine=r.offers.some(o=>o.tid===G.user);
  if(spin){const rr=seeded(r.pid*13+G.year),ts=r.offers.map(o=>o.tid),seq=[];for(let k=0;k<9;k++)seq.push(ts[Math.floor(rr()*ts.length)]);
    const fin=t?`<span class="reel-i">${logoSVG(t)}</span>`:`<span class="reel-i nd">✕</span>`,n=seq.length;
    return `<button class="fres spin ${r.tid===G.user?'won':'lost'}" data-act="player" data-v="${r.pid}">${ph(p,'sm')}<span class="fln">${r.n} <span class="muted">${r.ovr}</span><small>${r.offers.length} offer${r.offers.length===1?'':'s'}: <span class="mini">${r.offers.map(o=>badge(T(o.tid),'xs')).join('')}</span></small></span>
      <span class="fto"><span class="reel"><span class="reel-s" style="--n:${n}">${seq.map(id=>`<span class="reel-i">${logoSVG(T(id))}</span>`).join('')}${fin}</span></span><small class="reel-t">${r.tid===G.user?'Signed with you':t?'Chose '+t.abbr:'No deal'}</small></span></button>`;}
  return `<button class="fres ${mine?(r.tid===G.user?'won':'lost'):''}" data-act="player" data-v="${r.pid}">${ph(p,'sm')}<span class="fln">${r.n} <span class="muted">${r.ovr}</span><small>${r.offers.length} offer${r.offers.length===1?'':'s'}: <span class="mini">${r.offers.map(o=>badge(T(o.tid),'xs')).join('')}</span></small></span>
    <span class="fto">${t?`${badge(t,'sm')}<small>${mine?(r.tid===G.user?'Signed with you':'Chose '+t.abbr):money(r.amt)}</small>`:'<small>No deal</small>'}</span></button>`;
}
function faListHTML(){
  const all=G.players.filter(p=>p.tid===null&&(UI.faPos==='All'||p.pos===UI.faPos)).sort((a,b)=>b.ovr-a.ovr),pool=all.slice(0,UI.faAll?90:30);
  return `<div class="card">${chips('faPos')}<div class="list">
    ${pool.map(p=>{const offs=faOffers(p.id),mineO=offs.find(o=>o.tid===G.user);
      return `<button class="row ${mineO?'mine-r':''}" data-act="player" data-v="${p.id}">${ph(p)}<div style="min-width:0"><div class="nm">${fname(p)}</div><div class="meta">Age ${p.age} · asks ${money(p.ask)}${offs.length?`<span class="mini" style="display:flex;margin-top:3px">${offs.map(o=>badge(T(o.tid),'xs')).join('')}</span>`:''}</div></div><span class="ovr ${ovrCls(p.ovr)}">${ovrS(p)}</span>
        <span class="offc ${offs.length>=3?'hot':''}">${offs.length?`${offs.length}<small>offer${offs.length===1?'':'s'}</small>`:G.fae&&G.fae.stage!=='offer'?'<small>unsigned</small>':'0<small>offers</small>'}</span></button>`;}).join('')||'<div class="empty">No free agents at this position.</div>'}</div>
    ${all.length>30?`<button class="link" data-act="faAll">${UI.faAll?'Show fewer':'Show more free agents'}</button>`:''}</div>`;
}
function renderMarket(){
  if(G.phase==='fa')return faListHTML();
  const full=roster(G.user).length>=RMAX+(inSeason()?0:12);
  const fa=G.players.filter(p=>p.tid===null&&(UI.faPos==='All'||p.pos===UI.faPos)).sort((a,b)=>b.ovr-a.ovr).slice(0,70);
  const closed=G.phase==='draft'||G.phase==='resign';
  return `<div class="card">${closed||full?`<p class="muted" style="font-size:13px;margin:0 0 10px">${closed?(G.phase==='resign'?'Free agents can be signed once free agency opens.':'Signings pause during the draft.'):'Your roster is full. Release someone first.'}</p>`:''}
    ${chips('faPos')}<div class="list">${fa.map(p=>playerRow(p,{right:`<span style="display:flex;flex-direction:column;align-items:flex-end;gap:4px"><span class="sal">asks ${money(p.ask)}</span><span class="btn primary xs" role="button" data-act="negOpen" data-v="${p.id}" style="display:inline-block;${closed||full||p.spurn||(p.neg&&p.neg.closed)?'opacity:.45':''}">${p.spurn?'Refuses':p.neg&&p.neg.closed?'Passed':'Negotiate'}</span></span>`})).join('')||'<div class="empty">No free agents at this position.</div>'}</div></div>`;
}

/* ---------- sheets ---------- */
function openSheet(o){if(UI.live&&UI.live.playing){UI.live.playing=false;clearTimeout(liveTimer);}if(UI.sheet){const pn=$('sheetPanel');UI.sheet.scroll=pn?pn.scrollTop:0;UI.sheetStack.push(UI.sheet);}UI.sheet=o;}
let sheetCloseT=null,sheetSwapT=null;
function sheetHTML(s){
  if(s.type==='asg')return asgSheet(s);
  if(s.type==='player')return playerSheet(s);if(s.type==='game')return gameSheet(s);if(s.type==='team')return teamSheet(s);if(s.type==='franchise')return franchiseSheet(s);if(s.type==='story')return storySheet(s);if(s.type==='offers')return offersSheet(s);if(s.type==='scor')return scorSheet(s);
  if(s.type==='admin')return `<div style="display:flex;gap:14px;align-items:center">${badge(T(G.user),'lg')}<div><div class="eyebrow">${G.year} · ${recStr(T(G.user))}</div><h2 style="margin-top:4px">${T(G.user).city} ${T(G.user).name}</h2></div></div>
    <div class="adm"><button class="btn" data-act="exportSave"><b>Export save</b><small>Save a backup file to your phone</small></button><button class="btn primary" data-act="toMenu"><b>Save and exit to main menu</b><small>Your dynasty is saved automatically</small></button></div>`;
  if(s.type==='neg')return negSheet(s);if(s.type==='tx')return txSheet(s);if(s.type==='gm')return gmSheet(s);if(s.type==='skills')return skillSheet(s);if(s.type==='book')return bookSheet(s);return '';
}
/* the sheet underneath a stacked sheet stays painted in place, so opening/closing the top one never re-animates it */
function paintUnder(){const u=$('sheetUnder'),top=UI.sheetStack&&UI.sheetStack[UI.sheetStack.length-1];
  if(!UI.sheet||!top){if(!u.hidden){u.hidden=true;u.innerHTML='';u._s=null;}return;}
  if(u._s!==top){u._s=top;u.innerHTML=`<div class="wrap">${sheetHTML(top)||''}</div>`;u.classList.toggle('bkp',top.type==='book');}
  u.hidden=false;u.scrollTop=top.scroll||0;}
/* Safari bakes SVGs with filters (logo drop-shadows) while a sheet is still sliding/offscreen and never repaints the hidden part.
   Once a sheet settles, swap each SVG for a fresh copy so it is painted at its final on-screen position. */
/* only SVGs that carry a filter are affected, so only those are re-made (re-making every logo and face after each sheet opened caused a visible hitch) */
function settleSVG(root){requestAnimationFrame(()=>requestAnimationFrame(()=>{root.querySelectorAll('svg').forEach(v=>{if(v.ownerSVGElement)return;const pe=v.parentElement;if(v.querySelector('filter,[filter]')||getComputedStyle(v).filter!=='none'||(pe&&getComputedStyle(pe).filter!=='none'))v.replaceWith(v.cloneNode(true));});}));}
function fitOver(){const p=$('sheetPanel'),u=$('sheetUnder');p.style.minHeight=UI.sheet&&(UI.sheetStack||[]).length&&u&&!u.hidden?u.offsetHeight+'px':'';}
function renderSheet(){
  if(!UI.sheet)UI.sheetStack=[];
  const s=UI.sheet,el=$('sheet'),panel=$('sheetPanel');
  if(!panel._ae){panel._ae=1;panel.addEventListener('animationend',e=>{if(e.target===panel&&!panel.classList.contains('out'))settleSVG(panel);});}
  if(!s){paintUnder();if(el.hidden||el.classList.contains('closing'))return;el.classList.add('closing');bodyLockSync();
    clearTimeout(sheetCloseT);sheetCloseT=setTimeout(()=>{el.classList.remove('closing');if(!UI.sheet)el.hidden=true;bodyLockSync();},160);return;}
  clearTimeout(sheetCloseT);const wasOpen=!el.hidden&&!el.classList.contains('closing');el.classList.remove('closing');
  const h=sheetHTML(s);
  if(!h){UI.sheet=null;el.hidden=true;bodyLockSync();return;}
  const ps=panel._s,same=ps===s||(ps&&!UI.sheetBack&&ps.type===s.type&&ps.id===s.id&&ps.pid===s.pid&&!(UI.sheetStack||[]).includes(ps)),back=UI.sheetBack;UI.sheetBack=false;
  const paint=anim=>{const k=svgKey(h);if(anim||panel._s!==s||panel.__k!==k||!panel.firstChild){panel.innerHTML=`<div class="wrap">${h}</div>`;panel.__k=k;}panel._s=s;   /* an unchanged sheet is left alone */
    panel.classList.toggle('bkp',s.type==='book');el.classList.toggle('stay',!anim);el.classList.toggle('keepbg',wasOpen);
    if(anim){panel.classList.remove('out');panel.style.animation='none';void panel.offsetWidth;panel.style.animation='';}el.hidden=false;document.body.style.overflow='hidden';};
  if(!wasOpen){try{const tp=$('top'),hb=tp&&!tp.hidden?Math.round(tp.getBoundingClientRect().bottom):0;el.style.setProperty('--sheetTop',hb+'px');}catch(e){softErr('sheet position',e);}   /* pages open just under the header, measured as they open */
    clearTimeout(sheetSwapT);sheetSwapT=null;panel.classList.remove('out','over');paint(true);panel.scrollTop=0;paintUnder();fitOver();return;}
  if(same){if(!sheetSwapT)paint(false);return;}
  if(back){ /* slide the top sheet away; the one underneath is already showing */
    clearTimeout(sheetSwapT);
    $('sheetUnder').hidden=false;$('sheetUnder').innerHTML=`<div class="wrap">${h}</div>`;$('sheetUnder')._s=s;$('sheetUnder').classList.toggle('bkp',s.type==='book');$('sheetUnder').scrollTop=s.scroll||0;
    panel.classList.remove('over');panel.classList.add('out');
    sheetSwapT=setTimeout(()=>{sheetSwapT=null;panel.classList.remove('out');paint(false);paintUnder();fitOver();panel.scrollTop=s.scroll||0;settleSVG(panel);},185);return;}
  /* forward: new sheet rises over the current one */
  clearTimeout(sheetSwapT);sheetSwapT=null;paintUnder();paint(true);fitOver();panel.classList.add('over');panel.scrollTop=0;
}
function statLine(p,src){
  const s=Object.assign(blankStats(),src||p.s),m={QB:[['Comp/Att',`${s.cmp||0}/${s.att||0}`],['Pass yds',s.pY],['Pass TD',s.pT],['INT',s.pI]],RB:[['Carries',s.car||0],['Rush yds',s.rY],['Rush TD',s.rT],['Fumbles',`${s.fum||0} (${s.fuL||0} lost)`]],
    WR:[['Rec',s.c],['Rec yds',s.cY],['Rec TD',s.cT],['Games',s.gp]],TE:[['Rec',s.c],['Rec yds',s.cY],['Rec TD',s.cT],['Games',s.gp]],OL:[['Games',s.gp],['Sacks allowed',s.sa||0],['Per game',s.gp?((s.sa||0)/s.gp).toFixed(2):'—']],
    DL:[['Tackles',s.tk],['Sacks',s.sk],['Games',s.gp]],LB:[['Tackles',s.tk],['Sacks',s.sk],['INT',s.dI]],CB:[['Tackles',s.tk],['INT',s.dI],['Games',s.gp]],S:[['Tackles',s.tk],['INT',s.dI],['Games',s.gp]],
    K:[['FG',`${s.fg||0}/${s.fga||0}`],['XP',`${s.xpm||0}/${s.xpa||0}`],['Games',s.gp]],P:[['Punts',s.pn||0],['Avg',s.pn?((s.pnY||0)/s.pn).toFixed(1):'—'],['Games',s.gp]]}[p.pos];
  return `<div class="kv">${m.map(([l,v])=>`<div><span>${l}</span><b>${v}</b></div>`).join('')}</div>`;
}
const passRate=s=>{if(!s.att)return '—';const a=s.att,c=x=>clamp(x,0,2.375),v=(c(((s.cmp||0)/a-.3)*5)+c(((s.pY||0)/a-3)*.25)+c((s.pT||0)/a*20)+c(2.375-(s.pI||0)/a*25))/6*100;return v.toFixed(1);};
function seasonCols(pos){
  const z=v=>v||0,pc=(n,d)=>d?Math.round(n/d*100)+'%':'—',av1=(n,d)=>d?(n/d).toFixed(1):'—';
  const rec=[['Tgt',s=>z(s.tgt)],['Rec',s=>z(s.c)],['Yds',s=>z(s.cY)],['Avg',s=>av1(z(s.cY),z(s.c))],['TD',s=>z(s.cT)],['Lng',s=>z(s.cL)],['Drop',s=>z(s.drp)]];
  const def=[['Tkl',s=>z(s.tk)],['TFL',s=>z(s.tfl)],['Sck',s=>z(s.sk)],['Hur',s=>z(s.hur)],['FF',s=>z(s.ff)],['PD',s=>z(s.pd)],['Int',s=>z(s.dI)]];
  return {QB:[['Cmp',s=>z(s.cmp)],['Att',s=>z(s.att)],['Pct',s=>pc(z(s.cmp),z(s.att))],['Yds',s=>z(s.pY)],['Y/A',s=>av1(z(s.pY),z(s.att))],['TD',s=>z(s.pT)],['Int',s=>z(s.pI)],['Rate',passRate],['Lng',s=>z(s.pL)],['Sckd',s=>z(s.skd)],['Car',s=>z(s.car)],['RuYd',s=>z(s.rY)],['RuTD',s=>z(s.rT)],['Fum',s=>z(s.fum)]],
    RB:[['Car',s=>z(s.car)],['Yds',s=>z(s.rY)],['Avg',s=>av1(z(s.rY),z(s.car))],['TD',s=>z(s.rT)],['Lng',s=>z(s.rL)],['Fum',s=>z(s.fum)],['Tgt',s=>z(s.tgt)],['Rec',s=>z(s.c)],['RecYd',s=>z(s.cY)],['RecTD',s=>z(s.cT)]],
    WR:rec,TE:rec,DL:def,LB:def,CB:[['Tkl',s=>z(s.tk)],['PD',s=>z(s.pd)],['Int',s=>z(s.dI)],['FF',s=>z(s.ff)],['Sck',s=>z(s.sk)]],S:[['Tkl',s=>z(s.tk)],['PD',s=>z(s.pd)],['Int',s=>z(s.dI)],['FF',s=>z(s.ff)],['TFL',s=>z(s.tfl)],['Sck',s=>z(s.sk)]],
    K:[['FG',s=>z(s.fg)],['FGA',s=>z(s.fga)],['Pct',s=>pc(z(s.fg),z(s.fga))],['Lng',s=>z(s.fgL)],['XP',s=>z(s.xpm)],['XPA',s=>z(s.xpa)]],
    P:[['Punts',s=>z(s.pn)],['Yds',s=>z(s.pnY)],['Avg',s=>av1(z(s.pnY),z(s.pn))],['Lng',s=>z(s.pnL)],['In20',s=>z(s.i20)]],OL:[['SA',s=>z(s.sa)],['SA/G',s=>s.gp?(z(s.sa)/s.gp).toFixed(2):'—']]}[pos];
}
const stmLabel=p=>{const m=(p.stm||[]).filter(t=>G.teams[t]);return m.length>2?'MUL':m.length===2?m.map(t=>T(t).abbr).join('/'):m.length===1?T(m[0]).abbr:p.tid!=null?T(p.tid).abbr:'FA';};
function yearByYear(p,showAll,lc){
  const hasRet=[p.s||{},p.car||{},...(p.hist||[]).map(h=>h.s||{})].some(x=>(x.kr||0)+(x.prt||0)>0);
  const cols=[['GP',x=>x.gp||0],...seasonCols(p.pos),...(hasRet?[['KR',x=>x.kr||0],['KRYd',x=>x.krY||0],['PR',x=>x.prt||0],['PRYd',x=>x.prY||0],['RetTD',x=>(x.krT||0)+(x.prT||0)]]:[])];
  const rows=(p.hist||[]).slice().reverse();
  const live=G.phase==='regular'&&p.s&&p.s.gp>0;
  if(!rows.length&&!live)return '';
  const LIM=5,shown=showAll?rows:rows.slice(0,live?LIM-1:LIM),hidden=rows.length-shown.length;
  const noO=p.pos==='OL',tr=(yr,tm,ovr,st,cls)=>`<tr class="${cls||''}"><td>${yr}</td><td class="yt">${tm}</td>${noO?'':`<td>${ovr}</td>`}${cols.map(c=>`<td>${c[1](st)}</td>`).join('')}</tr>`;
  const car=Object.fromEntries([...new Set([...Object.keys(blankStats()),...Object.keys(p.car||{}),...Object.keys(p.s||{})])].map(k=>[k,MAXK.has(k)?Math.max((p.car&&p.car[k])||0,G.phase==='regular'&&p.s?(p.s[k]||0):0):careerVal(p.car,p,k)]));
  const untracked=p.car&&p.car.seasons>(p.hist||[]).length?p.car.seasons-(p.hist||[]).length:0;
  return `<div><div class="card-h" style="margin-bottom:4px"><span class="eyebrow">Year by year</span><span class="eyebrow">${rows.length+(live?1:0)} season${rows.length+(live?1:0)===1?'':'s'}</span></div>
    <div class="tw yw"><table class="tbl yby"><thead><tr><th>Year</th><th class="yt">Team</th>${noO?'':'<th>Ovr</th>'}${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>
    ${live?tr(`${G.year}`,stmLabel(p),p.ovr,p.s,'cur'):''}
    ${shown.map(h=>tr(`${h.y}${h.ch&&!(veilGB()&&h.y===G.year)?` ${gbCup('pcup')}`:''}${h.ru&&!h.ch&&!(veilGB()&&h.y===G.year)?` <svg class="cup${h.ch?'':' ru'}" viewBox="0 0 24 24" aria-label="${h.ch?`Won the ${CUP}`:`Lost the ${CUP}`}"><path d="M7 4h10v5a5 5 0 01-10 0zM7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v4M8 20h8"/></svg>`:''}`,h.tm||h.t,h.o,Object.assign(blankStats(),h.s))).join('')}
    ${hidden>0?`<tr><td colspan="${(noO?2:3)+cols.length}" style="text-align:center"><button class="link${lc?' '+lc:''}" data-act="ybyAll" data-v="${p.id}">Show ${hidden} earlier season${hidden===1?'':'s'}</button></td></tr>`:''}
    ${p.car||live?`<tr class="tot"><td>Career</td><td colspan="${noO?1:2}" class="yt">${untracked?`<small>${untracked} early yr not itemized</small>`:''}</td>${cols.map(c=>`<td>${c[1](car)}</td>`).join('')}</tr>`:''}
    </tbody></table></div></div>`;
}
/* progression model: mirrors the real in-season development rules (yearly target spread over the season) */
function progModel(p){
  const e=scoutV(p),drift=talentDrift(),gF=clamp(1-drift*.12,.6,1.2),dF=clamp(1+drift*.18,.8,1.6);
  const starter=p.tid!=null&&starterIds(p.tid).includes(p.id),play=starter?1.15:.85,W=G.sched.length||15;
  const rem=G.phase==='regular'?(W-G.week)/W:['playoffs','done'].includes(G.phase)?0:1;
  const yearly=(a,v,pot)=>{const tp=p.pk-a;if(tp>0)return Math.max(0,Math.min(pot-v,(pot-v)*devUp(tp)*play*gF));if(tp<-DEV.plat)return -Math.min(9,devDn(tp)*posDn(p)*dF);return .5*gF-.5*dF;};
  const base=p.ovr-(p.sd||0),rows=[];
  const run=pot=>{let v=p.ovr+yearly(p.age,base,pot)*rem,out=[clamp(v,35,99)];for(let a=p.age+1;a<=Math.min(p.age+6,38);a++){v+=yearly(a,v,pot);out.push(clamp(v,35,99));}return out;};
  const M=run(e.mid),Lo=run(e.lo),Hi=run(e.hi);
  for(let k=0;k<M.length;k++){const dec=p.pk-(p.age+k)<-DEV.plat,unc=(k===0?rem:k)*(dec?1.5:.8)+(dec?.6:0);rows.push({y:G.year+k,a:p.age+k,m:Math.round(M[k]),lo:clamp(Math.round(Math.min(Lo[k],M[k]-unc)),35,99),hi:clamp(Math.round(Math.max(Hi[k],M[k]+unc*(dec?.8:.6))),35,99),cur:k===0});}   /* nobody goes past 99 */
  return {e,rows,starter,rem};
}
function potentialPanel(p){
  const {e,rows,starter,rem}=progModel(p),closed=G.phase==='done',past=(p.hist||[]).filter(h=>h.y<G.year||(closed&&h.y===G.year)).slice(-5).map(h=>({y:h.y,a:h.a,o:h.y===G.year?p.ovr:h.o,st:h.y===G.year?p.ovr-(p.sd||0):h.o0}));
  const qv=v=>`var(--q${tierP(v)})`;
  const peakRow=rows.reduce((m,x)=>x.m>m.m?x:m,rows[0]);
  const cols=[...past.map(x=>({k:'past',y:x.y,a:x.a,v:x.o,st:x.st})),...rows.filter(x=>!(closed&&x.cur&&past.some(q=>q.y===x.y))).map(x=>({k:x.cur?'cur':'proj',y:x.y,a:x.a,v:x.m,lo:x.lo,hi:x.hi,st:x.cur?p.ovr-(p.sd||0):null}))];
  const W=340,H=212,L=26,Rr=6,Tp=36,B=34,n=cols.length,bw=Math.min(26,(W-L-Rr)/n*.62),X=i=>L+(i+.5)*(W-L-Rr)/n;
  const vals=cols.flatMap(c=>[c.v,c.lo??c.v,c.hi??c.v]),yMin=Math.max(30,Math.floor((Math.min(...vals)-6)/10)*10),yMax=Math.min(100,Math.ceil((Math.max(...vals)+2)/10)*10);
  const Y=v=>Tp+(yMax-v)/(yMax-yMin)*(H-Tp-B);
  const yt=[];for(let v=yMin;v<=yMax;v+=10)yt.push(v);
  const curI=cols.findIndex(c=>c.k!=='past');
  const chart=`<svg class="pchart pc2" viewBox="0 0 ${W} ${H}" role="img" aria-label="Overall by season">
    <defs><pattern id="pchh" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="#FFFFFF" fill-opacity=".0"/><line x1="0" y1="0" x2="0" y2="5" stroke="#FFFFFF" stroke-opacity=".28" stroke-width="2"/></pattern></defs>
    ${yt.map(v=>`<line x1="${L}" x2="${W-Rr}" y1="${Y(v)}" y2="${Y(v)}" class="pg"/><text x="${L-5}" y="${Y(v)+4}" class="pt" text-anchor="end">${v}</text>`).join('')}
    ${curI>=0?`<rect x="${X(curI)-(W-L-Rr)/n/2}" y="2" width="${(W-L-Rr)/n*(n-curI)}" height="${H-B-2}" class="pfut"/><text x="${X(curI)-(W-L-Rr)/n/2+4}" y="13" class="pt pfl">Projected →</text>`:''}
    ${cols.map((c,i)=>{const x=X(i),y=Y(c.v),h=Y(yMin)-y,f=qv(c.v);
      return `<g class="pb ${c.k}" style="--d:${i*.05}s"><rect x="${x-bw/2}" y="${y}" width="${bw}" height="${Math.max(2,h)}" rx="4" fill="${f}" ${c.k==='proj'?'fill-opacity=".55"':''}/>${c.k==='proj'?`<rect x="${x-bw/2}" y="${y}" width="${bw}" height="${Math.max(2,h)}" rx="4" fill="url(#pchh)"/>`:''}
        ${c.lo!=null&&c.k==='proj'&&c.hi>c.lo?`<line x1="${x}" x2="${x}" y1="${Y(c.hi)}" y2="${Y(c.lo)}" class="pwh"/><line x1="${x-5}" x2="${x+5}" y1="${Y(c.hi)}" y2="${Y(c.hi)}" class="pwh"/><line x1="${x-5}" x2="${x+5}" y1="${Y(c.lo)}" y2="${Y(c.lo)}" class="pwh"/>`:''}
        <text x="${x}" y="${(c.k==='proj'&&c.hi!=null?Y(c.hi):y)-5}" class="pv" text-anchor="middle" fill="${f}">${c.v}</text>
        <text x="${x}" y="${H-19}" class="pt py" text-anchor="middle">${c.y}</text><text x="${x}" y="${H-6}" class="pt pa" text-anchor="middle">${c.a}</text></g>`;}).join('')}
  </svg>`;
  const cur=rows[0];
  const stage=e.stage==='rising'&&peakRow.m<=cur.m?'prime':e.stage,stLbl=   /* a player already at his ceiling is in his prime, not developing */stage==='rising'?'Developing':stage==='prime'?'In his prime':'Declining';
  const tr=x=>{const prev=x.i>0?x.list[x.i-1].v:x.st!=null?x.st:null,dv=prev!=null?x.v-prev:null;return `<tr class="${x.k}"><td>${x.y}</td><td>${x.a}</td><td><span class="pq" style="background:${qv(x.v)}">${x.k==='proj'&&x.lo!=null&&x.hi>x.lo?`${x.lo}–${x.hi}`:x.v}</span></td><td class="${dv>0?'pup':dv<0?'pdn':''}">${dv==null?'—':dv>0?'▲'+dv:dv<0?'▼'+(-dv):'–'}</td><td class="pn">${x.k==='past'?'Final':x.k==='cur'?(rem>0?'Projected finish':'This season'):'Projected'}</td></tr>`;};
  const list=cols.map((c,i,arr)=>({...c,i,list:arr}));
  return `<div class="kv"><div><span>Now</span><b class="${ovrCls(p.ovr)}">${ovrS(p)}</b></div><div><span>Proj. peak</span><b class="${ovrCls(peakRow.m)}">${peakRow.lo===peakRow.hi?peakRow.m:peakRow.lo+'–'+peakRow.hi}</b></div><div><span>Peak age</span><b>${stage==='rising'?peakRow.a:'Reached'}</b></div></div>
    <div class="pstat"><span class="pst ${stage}">${stLbl}</span><span class="muted">Confidence: <b>${e.conf}</b>${stage==='rising'?` · ceiling ${potStr(p)}`:''}</span></div>
    <div class="tw pcw">${chart}</div>
    <div class="tw"><table class="tbl ptbl"><thead><tr><th>Season</th><th>Age</th><th>OVR</th><th>Change</th><th></th></tr></thead><tbody>${list.map(tr).join('')}</tbody></table></div>
    <p class="muted" style="font-size:12px;margin:0">Projections follow how players actually develop in the league: growth before peak age (faster for starters), a plateau at the peak, then decline. Ranges widen further out.</p>`;
}
function awardChips(p){return (p.aw||[]).length?`<div class="awchips">${p.aw.slice().reverse().map(a=>`<span class="awc">${AWARD_SHORT[a.k]} ’${String(a.y).slice(2)}</span>`).join('')}</div>`:'';}
/* while a game is being watched live, hide that game's numbers from season stats until the final */
function liveHide(p){const L=UI.live;if(!L||!p||!p.s)return p;const g=liveGame();if(!g||!g.played||!g.plays||(L.idx||0)>=g.plays.length)return p;
  if(p.tid!==g.h&&p.tid!==g.a)return p;if(g.neutral||(G.po&&G.po.rounds.some(r=>r.some(x=>x.id===g.id))))return p;const e=(g.box||[]).find(b=>b[0]===p.id),s={...p.s};
  /* counting stats come off; a longest-play stat is a maximum, so it goes back to the best of the season's other games */
  if(e)for(const k in e[2]){if(!MAXK.has(k)){s[k]=(s[k]||0)-e[2][k];continue;}
    let m=0;(G.sched||[]).forEach(wk=>(wk||[]).forEach(x=>{if(x===g||!x.played)return;const b=(x.box||[]).find(b=>b[0]===p.id);if(b&&b[2][k]>m)m=b[2][k];}));s[k]=m;}
  if((e||starterIds(p.tid).includes(p.id))&&s.gp>0)s.gp--;return {...p,s};}
const TRADED_NOTE=oneLine('Traded this season · can’t be traded again until next season','muted','14',2.05,'margin:0');
const tradedNote=p=>pendFA(p)?oneLine('Contract up · can’t be traded until he has a new deal','muted','14',2.05,'margin:0'):TRADED_NOTE;
function playerSheet(s){
  const p=anyP(s.id);
  if(!p){const h=(G.hof||[]).find(x=>x.p.id===s.id&&x.unv);return h?hofSheet(h):'';}
  const own=p.tid===G.user,fa=p.tid===null,team=fa?null:T(p.tid);
  const prospect=prosNow().includes(p);
  let act='';
  if(own&&p.yrs>0){
    act=s.confirm?`<div class="card ask-in" style="background:var(--surface2)"><b>Release ${fname(p)}?</b><p class="muted" style="margin:6px 0 0;font-size:14px">${(()=>{const d=deadSched(p),now=d.length&&d[0].y===G.year?d[0].amt:0,later=r2(d.slice(1).reduce((t,x)=>t+x.amt,0));
      return d.length?`It frees <b>${money(r2(p.salary-now))}</b> of cap room${now?' this season':''}. <b class="neg">${money(now||d[0].amt)}</b> stays on your cap as dead money ${now?'this season':'next season'}${later?`, plus <b class="neg">${money(later)}</b> over the ${now?'next':'following'} ${d.length-1===1?'season':nWord(d.length-1)+' seasons'}`:''}.`:`His full ${money(p.salary)} comes off your cap and he becomes a free agent.`;})()}</p><div class="btns"><button class="btn danger" data-act="releaseYes" data-v="${p.id}">Release</button><button class="btn" data-act="releaseNo" data-v="${p.id}">Keep him</button></div></div>`
      :`${tradeOpen()&&tradedNow(p)?tradedNote(p):''}<div class="btns">${extOK(p)?`<button class="btn primary" data-act="extOpen" data-v="${p.id}">Negotiate an extension</button>`:''}${tradeOpen()&&!tradedNow(p)?`<button class="btn" data-act="offer" data-v="${p.id}">Put in a trade offer</button>`:''}${tradeOpen()&&!tradedNow(p)?`<button class="btn" data-act="getOffers" data-v="${p.id}">Get trade offers</button>`:''}<button class="btn" data-act="release" data-v="${p.id}">Release</button></div>`;
  }else if(G.user<0)act='';
  else if(!own&&!fa&&tradeOpen()&&p.yrs>0)act=tradedNow(p)?tradedNote(p):`<div class="btns"><button class="btn primary" data-act="ask" data-v="${p.id}">Trade for him</button></div>`;
  /* past the deadline the button stays where it was, greyed out, so it is clear why you can't trade for him */
  else if(!own&&!fa&&p.yrs>0&&(G.phase==='regular'||G.phase==='playoffs'))act=`<div class="btns"><button class="btn" disabled aria-disabled="true">Past the trade deadline</button></div>`;
  else if(fa&&!prospect&&G.phase==='fa'&&G.fae&&G.fae.stage==='offer'){
    const mineO=G.fae.offers.find(o=>o.tid===G.user&&o.pid===p.id),offs=faOffers(p.id).filter(o=>o.tid!==G.user);
    act=`<div class="offer"><div class="card-h" style="margin:0"><span class="eyebrow">Make an offer</span><span class="eyebrow">${offs.length} rival offer${offs.length===1?'':'s'}</span></div>
      ${offs.length?`<div class="mini" style="margin:6px 0 2px">${offs.map(o=>`<span class="rv">${badge(T(o.tid),'xs')}${T(o.tid).abbr} ${money(o.amt)} × ${o.yrs}</span>`).join('')}</div>`:''}
      ${p.spurn?`<p class="loss" style="margin:10px 0 2px;font-weight:600">${fname(p)} refuses to sign with you.</p><p class="muted" style="margin:0;font-size:13px">He left ${T(G.user).city} looking for a change of scenery.</p>`:''}
      <div class="lv"${p.spurn?' hidden':''}>${p.spurn?'':FA_LEVELS.map(([m,l,yrs],i)=>{const amt=dealMax(p.ask*m),od=faOdds(G.user,p,amt,yrs),on=mineO&&Math.abs(mineO.amt-amt)<.01&&mineO.yrs===yrs;
        return `<button class="lvb ${on?'on':''}" data-act="faOffer" data-v="${p.id}" data-k="${i}"><span>${l}</span><b>${money(amt)}</b><small>${plz(yrs,'year')}</small><small>${Math.round(od*100)}% chance</small></button>`;}).join('')}</div>
</div>`;
  }
  else if(fa&&!prospect&&!['draft','fa','resign'].includes(G.phase))act=`<div class="btns"><button class="btn primary" data-act="negOpen" data-v="${p.id}" ${p.spurn||(p.neg&&p.neg.closed)?'disabled':''}>${p.spurn?'Refuses to sign with you':p.neg&&p.neg.closed?'Not interested in your team':'Negotiate a contract'}</button></div>`;
  /* profile header: face, team and name, overall on the right; then the vitals line, the Hall of Fame pill and the contract strip */
  const pfA=attrs(p,prospect?Math.round((p.lo+p.hi)/2):p.ovr),pfHt=`${Math.floor(pfA.ht/12)}'${pfA.ht%12}"`,pfO=p.org;
  const pfDr=pfO&&pfO.t==='d'?`<b>${pfO.y}</b> R${pfO.rd} #${pfO.pk}${pfO.tid!==p.tid&&G.teams[pfO.tid]?` ${T(pfO.tid).abbr}`:''}`:pfO?`<b>${pfO.y}</b> UDFA`:'';
  const pfDead=!prospect&&!fa&&p.yrs>0?deadSched(p).reduce((t,x)=>t+x.amt,0):0;
  const pfCells=prospect?[[`${G.year} class`,'Draft'],[potChip(p),'Potential']]
    :fa?[[`${money(p.ask||.75)} / yr`,'Asking'],[plz(inSeason()?1:p.askY||1,'yr'),'Length'],['Free agent','Status']]
    :p.yrs>0?[[`${money(p.salary)} / yr`,'Salary'],[`${p.yrs} ${p.yrs===1?'yr':'yrs'} left`,'Contract'],[pfDead?money(r2(pfDead)):'None','Dead cap']]
    :[[`${money(p.salary)} / yr`,'Salary'],['Expiring','Contract']];
  return `<div class="pf-top" style="--tp:${team?teamPop(team):'#8A94A2'}"><span class="pf-ph">${ph(p,'xl')}</span><div class="pf-id">${team?`<div class="ps-tm" style="--tp:${teamPop(team)}">${badge(team)}<span><small>${team.city}</small><b>${team.name}</b></span></div>`:`<div class="eyebrow">${prospect?`${G.year} draft prospect`:'Free agent'}</div>`}<h2 class="ps-nm" style="--n:${fname(p).length}">${fname(p)}</h2>${awardChips(p)}</div>
      <div class="pf-ovr"><b class="${prospect?'':ovrCls(p.ovr)}">${prospect?p.lo+'–'+p.hi:ovrS(p)}</b><span class="eyebrow">${prospect?'Scouted':'Overall'}</span></div></div>
    <div class="pf-meta">${(()=>{const t=`Age <b>${p.age}</b> · <b>${pfHt}</b> · <b>${pfA.wt}</b> lb${pfDr?` · ${pfDr}`:prospect?` · <b>${G.year}</b> prospect`:''}`;return `<span class="pf-vit" style="--n:${t.replace(/<[^>]+>/g,'').length}">${t}</span>`;})()}${prospect?'':(()=>{const v=hofOdds(p),pc=Math.round(v*100);return `<span class="pf-hof" style="--v:${Math.max(2,pc)}">Hall of Fame<span class="hofr"><i>${v>=1?'✓':pc<1?'<1':pc}<small>${v>=1||pc<1?'':'%'}</small></i></span></span>`;})()}</div>
    <div class="pf-ct c${pfCells.length}">${pfCells.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    ${p.req?'<div class="loss" style="font-weight:700;font-size:14px">Has requested a trade</div>':''}
    ${statusLine(p)?`<div class="stl ${p.inj&&p.inj.wks>0?'inj':'sus'}">${statusLine(p)}</div>`:''}
    <div class="seg pseg">${[['ratings','Ratings'],...(prospect?[]:[['stats','Stats']]),...(own?[['pot','Progression']]:[])].map(([k,l])=>`<button class="${(s.pt||'ratings')===k?'on':''}" data-act="ptab" data-v="${k}">${l}</button>`).join('')}</div>
    ${(()=>{const cur=prospect?'ratings':s.pt==='stats'?'stats':s.pt==='pot'&&own?'pot':'ratings';
      const P=[['ratings',()=>ratingsPanel(p)+(p.tid===G.user&&!prospect?moraleBlock(p):'')],...(prospect?[]:[['stats',()=>yearByYear(liveHide(p),s.all)||`<div><div class="eyebrow" style="margin-bottom:8px">${G.year} season</div>${liveHide(p).s&&liveHide(p).s.gp?statLine(liveHide(p)):'<div class="muted" style="font-size:14px">Stats will be available once he plays his first game.</div>'}</div>`]]),...(own&&!prospect?[['pot',()=>potentialPanel(p)]]:[])];
      return (P.find(x=>x[0]===cur)||P[0])[1]();})()}${act}`;
}
/* a team's record as it stood once this game was final, not its record today */
function gameRec(tid,g){
  const S=G.sched||[],wi=S.findIndex(w=>w.includes(g));
  if(wi>=0){let w=0,l=0;for(let i=0;i<=wi;i++)S[i].forEach(x=>{if(!x.played||(x.h!==tid&&x.a!==tid))return;const won=(x.h===tid)===(x.hs>x.as);won?w++:l++;});return `${w}–${l}`;}
  if(G.po&&(G.po.rounds||[]).some(r=>r.includes(g))){const t=T(tid);return `${t.w}–${t.l}`;}
  return '';
}
function gameSheet(s){
  const g=gameById(s.id);if(!g||!g.played)return '';
  const A=T(g.a),H=T(g.h),gt=['stats','team'].includes(s.gt)?s.gt:'box',wS=g.hs>g.as?1:0,W=wS?H:A,sides=[A,H],sc=[g.as,g.hs];
  if(s.team==null)s.team=g.h===G.user?1:0;
  const poR=G.po?G.po.rounds.findIndex(r=>r.some(x=>x.id===g.id)):-1;
  const tag=g.asg?'All-Star Game':g.neutral?CUP:poR>=0?RNAMES[poR]:(()=>{const wk=(G.sched||[]).findIndex(w=>w.some(x=>x.id===g.id));return wk>=0?`Week ${wk+1}`:'Final';})();
  const side=i=>{const t=sides[i],w=i===wS;return `<div class="gx-t ${w?'w':'l'} s${i}" style="--tc:${t.color};--tc2:${t.c2||'#FFFFFF'}"><span class="gx-lg">${logoSVG(t)}</span><b>${t.abbr}${w?'<span class="gx-win">WIN</span>':''}</b><small>${t.asg?'All-Stars':gameRec(t.id,g)}</small><span class="gx-sc">${sc[i]}</span></div>`;};
  let body;
  if(gt==='box'){
    const qs=g.lines[0].map((_,i)=>i<4?`Q${i+1}`:'OT');
    body=`<div class="gx-q" style="--qn:${qs.length+1}"><div class="gx-qr gx-qh"><span></span>${qs.map(q=>`<span>${q}</span>`).join('')}<span>T</span></div>
      ${[0,1].map(i=>`<div class="gx-qr ${i===wS?'w':''}" style="--tc:${sides[i].color}"><span class="gx-qt">${badge(sides[i],'xs')}${sides[i].abbr}</span>${g.lines[i].map((x,k)=>`<span class="${x>g.lines[1-i][k]?'up':''}">${x}</span>`).join('')}<span class="gx-qtot">${sc[i]}</span></div>`).join('')}</div>`;

    if(g.box){const x=topOf(g,wS)[0];
      if(x){const t=sides[wS];body+=`<div class="gx-sec">${g.asg?'All-Star MVP':g.neutral?`${CUP} MVP`:'Player of the game'}</div><button class="gx-tp gx-pog" data-act="player" data-v="${x.p.id}" style="--tc:${t.color}"><span class="gx-tpf">${faceSVG(x.p)}</span><span class="gx-tpb"><b>${fname(x.p)}</b><small>${x.p.pos} · ${t.abbr}</small><em>${perfLine(x.o,x.p.pos)}</em></span></button>`;}}
    if(g.fv!=null&&!g.asg){const hv=g.fv;body+=`<button class="gx-fvb" data-act="book" data-v="${g.id}"><div class="gx-fvh"><span class="apk-ttl"><span class="gx-sec">Fan vote</span>${FV_SPON}</span><b class="gx-fvgo">Bets settled ›</b></div><div class="gx-fv"><span>${A.abbr} ${100-hv}%</span><div><i style="width:${100-hv}%;background:${A.color}"></i><i style="width:${hv}%;background:${H.color}"></i></div><span>${hv}% ${H.abbr}</span></div></button>`;}
  }
  else if(gt==='team'){const tt=g.tt;if(!tt)body='<div class="empty">Team stats are not available for this game.</div>';else{
    body=teamStatsHTML(A,H,tt,null,sideCols(g));}}
  else if(g.box){const pm=new Map(G.players.map(p=>[p.id,p]));
    const list=g.box.filter(x=>x[1]===s.team).map(([id,,o])=>({p:pm.get(id),o})).filter(x=>x.p);
    body=`<div class="seg tseg">${[A,H].map((t,i)=>`<button class="${s.team===i?'on':''}" data-act="boxTeam" data-v="${i}" style="--tc:${t.color}">${badge(t,'xs')} ${cn(t)}</button>`).join('')}</div>${statTables(list)}`;}
  else body=[0,1].map(i=>`<div><div class="eyebrow" style="margin-bottom:6px">${cn([A,H][i])} top performers</div><div style="font-size:14px;display:flex;flex-direction:column;gap:4px">${(g.top||[[],[]])[i].map(x=>`<div>${x}</div>`).join('')}</div></div>`).join('');
  return `<div class="gx-hero" style="--ta:${A.color};--th:${H.color}"><div class="gx-tag">${tag}${g.ot?' · Overtime':''} · Final</div><div class="gx-sb">${side(0)}<span class="gx-at">@</span>${side(1)}</div>
      <div class="gx-res">${cn(W)} ${vb(W,'wins','win')} by ${Math.abs(g.hs-g.as)}${g.sgm?' · <b>Scorigami</b>':''}</div></div>
    <div class="seg">${[['box','Summary'],['team','Teams'],['stats','Players']].map(([k,l])=>`<button class="${gt===k?'on':''}" data-act="gameTab" data-v="${k}">${l}</button>`).join('')}</div>
    ${body}
    ${canReplay(g)?`<button class="btn primary" data-act="replay" data-v="${g.id}">Watch the replay</button>`:''}`;
}
function franchiseSheet(s){
  const t=T(s.id),a=teamAllTime(t),gp=a.w+a.l,H=vHist(t).slice().reverse(),tp=teamPop(t);
  const champYears=H.filter(h=>h.res==='Won Cup').map(h=>h.y).reverse();
  const shown=s.all?H:H.slice(0,6);
  const pm=new Map(G.players.map(p=>[p.id,p]));
  const leaders=FCATS.map(([k,l])=>{const L=franchiseLeaders(t.id,k,3);if(!L.length)return '';
    return `<div class="fl"><div class="eyebrow fr-c">${l}</div>${L.map((e,i)=>{const pp=e.p||pm.get(e.pid)||{id:e.pid,tid:null,pos:e.pos,age:e.age||33};
      return `<button class="flr" ${pm.get(e.pid)?`data-act="player" data-v="${e.pid}"`:''}><span class="flk">${i+1}</span>${ph(pp,'sm')}<span class="fln">${e.n}<small>${e.pos} · ${e.active?'active':e.p?'now '+(e.p.tid!=null?T(e.p.tid).abbr:'FA'):'retired'} · ${e.yrs} yr</small></span><b>${e.v.toLocaleString()}</b></button>`;}).join('')}</div>`;}).join('');
  return `<div class="fr-wrap" style="--tc:${t.color};--tp:${tp}"><div class="fr-head fr-tint">${badge(t,'xl')}<div style="min-width:0"><div class="eyebrow">${CONF[t.conf]} Conference · ${a.seasons} season${a.seasons===1?'':'s'}</div><h2>${t.city} ${t.name}</h2>
      ${champYears.length?`<div class="fr-cups">${champYears.map(y=>`<span>${gbCup()}${y}</span>`).join('')}</div>`:''}</div></div>
    <div class="kv fr-kv"><div><span>Regular season</span><b>${a.w}–${a.l}</b></div><div><span>Win %</span><b>${gp?(a.w/gp).toFixed(3).replace(/^0/,''):'—'}</b></div><div><span>Playoffs</span><b>${a.pw}–${a.pl}</b></div>
      <div><span>Gridiron Bowls</span><b>${a.titles}</b></div><div><span>Conf. champs</span><b>${a.titles+a.finl}</b></div><div><span>Playoff apps</span><b>${a.apps}</b></div></div>
    ${a.best?`<div class="muted" style="font-size:14px">Best season: <b style="color:var(--ink)">${a.best.y}, ${a.best.w}–${a.best.l}</b>${a.best.pf!=null&&a.best.pa!=null?` · <b style="color:var(--ink)">${a.best.pf-a.best.pa>0?'+':a.best.pf-a.best.pa<0?'−':''}${Math.abs(a.best.pf-a.best.pa)}</b> (${a.best.pf} PF, ${a.best.pa} PA)`:''}</div>`:''}
    <div><div class="card-h" style="margin-bottom:4px"><span class="fr-sec">Season by season</span></div>
      ${H.length?`<div class="tw"><table class="tbl yby"><thead><tr><th>Year</th><th>W–L</th><th>PF</th><th>PA</th><th class="yt">Finish</th></tr></thead><tbody>
      ${(G.phase==='regular'||G.phase==='playoffs')&&t.w+t.l?`<tr class="cur"><td>${G.year}</td><td>${t.w}–${t.l}</td><td>${t.pf}</td><td>${t.pa}</td><td class="yt">${G.phase==='playoffs'?(G.po.seeds.flat().includes(t.id)?'In playoffs':'Missed playoffs'):'In progress'}</td></tr>`:''}
      ${shown.map(h=>`<tr><td>${h.y}</td><td>${h.w}–${h.l}</td><td>${h.pf}</td><td>${h.pa}</td><td class="yt ${h.res==='Won Cup'?'gold':h.res!=='Missed playoffs'?'fr-po':''}">${h.res==='Won Cup'?'<b>Won Gridiron Bowl</b>':String(h.res).replace('Lost title game','Lost Gridiron Bowl')}${h.seed?` <span class="muted">(${h.seed})</span>`:''}</td></tr>`).join('')}
      ${H.length>6?`<tr><td colspan="5" style="text-align:center"><button class="link fr-all" data-act="frAll">${s.all?'Show fewer':`Show all ${H.length} seasons`}</button></td></tr>`:''}
      </tbody></table></div>`:`<div class="muted" style="font-size:14px">The first season finishes after this year's ${CUP}.</div>`}</div>
    <div><div class="fr-sec" style="margin-bottom:10px">Franchise leaders</div>${leaders?`<div class="flgrid">${leaders}</div>`:'<div class="muted" style="font-size:14px">Leaders appear once games are played.</div>'}</div>
    <button class="btn" data-act="team" data-v="${t.id}">Current roster and ratings</button>
    </div>`;
}

function schedRow(g,tid,lab){
  const home=g.h===tid,o=T(home?g.a:g.h);
  const res=g.played&&!veiled(g)?(()=>{const us=home?g.hs:g.as,th=home?g.as:g.hs;return `<span class="${us>th?'win':'loss'}" style="font-weight:700">${us>th?'W':'L'} ${us}–${th}${g.ot?' OT':''}</span>`;})():'<span class="muted">—</span>';
  return `<button class="row" style="grid-template-columns:44px auto minmax(0,1fr) auto" ${g.played&&!veiled(g)?`data-act="game" data-v="${g.id}"`:''}><span class="pos">${lab}</span>${badge(o,'sm')}<div class="nm">${home||g.neutral?'vs':'at'} ${o.city} ${o.name}</div>${res}</button>`;
}
function teamScheduleHTML(tid){
  if(!G.sched.length||['resign','fa','draft','final'].includes(G.phase))return `<div class="empty">The ${G.year} schedule is released at kickoff.</div>`;
  const reg=G.sched.map((wk,i)=>{const g=wk.find(x=>x.h===tid||x.a===tid);return g?schedRow(g,tid,'Wk '+(i+1)):'';}).join('');
  const V=veil(),vr=V?G.po.rounds.findIndex(r=>r.some(x=>x&&x.id===V.id)):-1;   /* the next round isn't set until the game being watched is over */
  const po=G.po?G.po.rounds.filter((r,i)=>vr<0||i<=vr).flatMap((r,i)=>r.filter(g=>g.h===tid||g.a===tid).map(g=>schedRow(g,tid,['WC','Div','Conf','Bowl'][i]))).join(''):'';
  return `<div class="list">${reg}${po?`<div class="tier">Playoffs</div>${po}`:''}</div>`;
}
const ACC_OK='<span class="acc-t"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Accepted</span>',
  ACC_NO='<span class="acc-t"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>Declined</span>',
  negMsgHTML=(msg,pop)=>`<div class="neg-msg${pop?' pop':''}" role="status"><span class="nm-ic"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 5l6 6M11 5l-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></span><span class="nm-tx">${msg}</span></div>`;
/* the signed (or walked-away) state arrives in steps: the sliders dim, the meter fills, the words cross-fade, and the cap room
   counts down to its new figure, in the sheet and in the header. Returns when the sheet can be redrawn in its settled form. */
function negSettle(S){try{
  const box=document.createElement('div');box.innerHTML=negSheet(S);const want=id=>{const e=box.querySelector('#'+id);return e?e.textContent:null;};
  const fade=(id,txt,at)=>{const e=$(id);if(!e||txt==null||e.textContent===txt)return;setTimeout(()=>{if(!e.isConnected)return;
    e.style.transition='opacity .22s ease,transform .22s ease';e.style.opacity='0';e.style.transform='translateY(-4px)';
    setTimeout(()=>{if(!e.isConnected)return;e.textContent=txt;e.style.transform='translateY(4px)';void e.offsetWidth;e.style.opacity='1';e.style.transform='none';},230);},at);};
  document.querySelectorAll('#negAmt,#negYrs').forEach(r=>{r.style.transition='opacity .35s ease';r.style.opacity='.45';r.disabled=true;});
  const bar=$('negBar');if(bar){bar.style.transition='width .6s cubic-bezier(.3,0,.2,1),background-color .4s';bar.style.width='100%';bar.className=S.done.ok?'hi':'lo';}
  fade('negMood',want('negMood'),150);fade('negInfo',want('negInfo'),330);
  /* the cap room: count from the old figure to the new one */
  const room=capRoom(G.user),cap=$('negCap'),hd=[...document.querySelectorAll('.caproom')].map(c=>c.querySelector('.num')).filter(Boolean).pop();
  const from=(()=>{const t=(hd&&hd.textContent)||'';const m=/([−-])?\$([\d.]+)M/.exec(t);return m?(m[1]?-1:1)*parseFloat(m[2]):room;})();
  if(cap){const tail=cap.textContent.indexOf(' · ');if(tail>0){cap.innerHTML=`<span class="ng-cv">${cap.textContent.slice(0,tail)}</span><span class="ng-ct" style="transition:opacity .3s ease">${cap.textContent.slice(tail)}</span>`;setTimeout(()=>{const t=cap.querySelector('.ng-ct');if(t)t.style.opacity='0';},120);}}
  if(Math.abs(from-room)>.004){let t0=0;const dur=900;
    const step=()=>{const k=Math.min(1,(performance.now()-t0)/dur),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2,v=from+(room-from)*e,s=money(v);
      const cv=cap&&cap.isConnected?(cap.querySelector('.ng-cv')||cap):null;if(cv)cv.textContent='Cap room '+s;if(hd&&hd.isConnected){hd.textContent=s;hd.classList.toggle('neg',v<0);}
      if(k<1)requestAnimationFrame(step);};setTimeout(()=>{t0=performance.now();requestAnimationFrame(step);},420);return 1450;}
  return 900;}catch(e){console.error(e);return 900;}}
function negSheet(s){
  const p=G.players.find(x=>x.id===s.id),D=s.done;if(!p)return '';
  if(!D&&(!p.neg||!(p.tid===G.user||(p.tid===null&&p.neg.fa))))return '';const isFA=D?D.fa:p.tid===null;
  const N=D?D.N:p.neg,dis=D?'disabled':'';
  /* the slider's range is set once, from his first ask, and stays put: when he turns an offer down and raises his price, the
     range does not grow under your thumb (which made the thumb jump back); his higher ask is simply further along it */
  if(N.rlo==null||N.rhi==null){const l0=r2(Math.max(.75,N.d*.6));N.rlo=l0;N.rhi=Math.max(l0,dealMax(N.d*1.5));}
  const lo=N.rlo,hi=Math.max(N.rhi,Math.min(dealMax(N.d*1.5),r2(N.d)));
  return `<div style="display:flex;gap:14px;align-items:center">${ph(p,'xl')}<div style="min-width:0"><div class="eyebrow">${isFA?'Free agent':s.ext?'Extension talks':'Contract talks'} · age ${p.age} · ${p.ovr} OVR</div><h2 style="margin-top:4px">${fname(p)}</h2>
      <div class="muted" style="font-size:14px;margin-top:4px">Wants <b style="color:var(--ink)">${money(N.d)} × ${N.y} yr</b>${N.walk?' · <span class="loss">leaning toward free agency</span>':N.loyal?' · <span class="win">happy here, will take less</span>':''}</div></div></div>
    <div class="negot">
      <div class="nl"><label for="negAmt">Salary per year</label><b id="negAmtV">${money(s.amt)}</b></div>
      <input type="range" id="negAmt" min="${lo}" max="${hi}" step="0.05" value="${s.amt}" ${dis}>
      <div class="nl"><label for="negYrs">Contract length</label><b id="negYrsV">${s.yrs} yr</b></div>
      <input type="range" id="negYrs" min="1" max="5" step="1" value="${s.yrs}" ${dis}>
      <div class="meter"><div class="nl"><span class="eyebrow">How he feels</span><b id="negMood">${D?(D.ok?(s.ext?'Extended':'Signed'):isFA?'Not interested':s.ext?'Talks ended':'Walked away'):''}</b></div><div class="mbar"><i id="negBar"${D?` class="${D.ok?'hi':'lo'}" style="width:100%"`:''}></i></div><div class="muted" id="negInfo" style="font-size:13px">${D?(D.ok?`${money(s.amt)} × ${s.yrs} yr · ${money(r2(s.amt*s.yrs))} total`:isFA?'He has moved on from your team.':s.ext?'He will play out his current contract.':'He will test free agency.'):''}</div></div>
    </div>
    ${s.msg&&!D?(()=>{const pop=s._msgSeen!==s.msg;if(pop)queueMicrotask(()=>{s._msgSeen=s.msg;});   /* a new message pops in once; later re-draws leave it still */
      return negMsgHTML(s.msg,pop);})():''}
    <p class="muted" id="negCap" style="margin:0;font-size:13px">${s.ext?`This replaces his ${money(p.salary)} × ${p.yrs} yr deal. `:''}Cap room ${money(capRoom(G.user))}${D?'':` · ${2-N.tries} offer${2-N.tries===1?'':'s'} before ${s.ext?'talks end':'he '+(isFA?'moves on':'walks')}`}</p>
    ${D?`<button class="btn primary st-done ${D.ok?'is-accepted':'is-declined'}" tabindex="-1" aria-live="polite">${D.ok?ACC_OK:ACC_NO}</button>`:`<button class="btn primary" data-act="negSubmit" data-v="${p.id}">Offer contract</button>`}
    <button class="btn" data-act="negReset" data-v="${p.id}" ${dis}>Reset to his ask</button>`;
}
function updateNeg(){
  const S=UI.sheet;if(!S||S.type!=='neg'||S.done)return;const p=G.players.find(x=>x.id===S.id);if(!p||!p.neg)return;
  const c=negChance(negLike(p,S.amt,S.yrs)),bar=$('negBar');if(!bar)return;
  $('negAmtV').textContent=money(S.amt);$('negYrsV').textContent=S.yrs+' yr';$('negMood').textContent=negMood(c);
  bar.style.width=Math.max(4,c*100)+'%';bar.className=c>=.7?'hi':c>=.35?'md':'lo';
  $('negInfo').textContent=`About ${Math.round(c*100)}% chance he signs · ${money(r2(S.amt*S.yrs))} total`+(r2(S.ext?S.amt-p.salary:S.amt)>capRoom(G.user)?' · over your cap room':'');
}
function teamSheet(s){
  const t=T(s.id),tt=s.tt||'team';
  const head=`<div style="display:flex;gap:12px;align-items:center">${badge(t,'lg')}<div><div class="eyebrow">${divName(t)} · ${t.w}–${t.l}</div><h2>${t.city} ${t.name}</h2></div></div>
    <div class="seg">${[['team','Team'],['sched','Schedule']].map(([k,l])=>`<button class="${tt===k?'on':''}" data-act="teamTab" data-v="${k}">${l}</button>`).join('')}</div>`;
  const foot=G.user<0?'':`${t.id!==G.user&&tradeOpen()?`<button class="btn primary" data-act="tradeWith" data-v="${t.id}">Open trade talks</button>`:''}
    <button class="btn" data-act="franchise" data-v="${t.id}">Franchise history</button>`;
  if(tt==='sched')return head+`<div class="card">${teamScheduleHTML(t.id)}</div>`+foot;
  return head+teamOverview(t.id,true)+gmCard(t.id)+rosterCard(t.id,'teamPos',true)+foot;
}

/* ---------- stat tables ---------- */
function statTables(list){
  const nm=p=>`<span class="st-name">${ph(p,'sm')}${pname(p)} <span class="muted">${p.pos}</span></span>`,z=v=>v||0;
  const sec=(title,filter,sort,cols)=>{const r=list.filter(filter).sort(sort);if(!r.length)return '';
    return `<div class="lv-sec"><div class="eyebrow" style="margin-bottom:4px">${title}</div><div class="tw"><table class="tbl"><thead><tr><th>Player</th>${cols.map(c=>`<th>${c[0]}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr data-act="player" data-v="${x.p.id}" style="cursor:pointer"><td>${nm(x.p)}</td>${cols.map(c=>`<td>${c[1](x.o)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;};
  const out=sec('Passing',x=>x.o.att,(a,c)=>z(c.o.pY)-z(a.o.pY),[['C/Att',o=>`${z(o.cmp)}/${z(o.att)}`],['Yds',o=>z(o.pY)],['TD',o=>z(o.pT)],['Int',o=>z(o.pI)],['Sck',o=>z(o.skd)]])
    +sec('Rushing',x=>x.o.car,(a,c)=>z(c.o.rY)-z(a.o.rY),[['Car',o=>z(o.car)],['Yds',o=>z(o.rY)],['Avg',o=>(z(o.rY)/z(o.car)).toFixed(1)],['TD',o=>z(o.rT)],['Fum',o=>z(o.fum)]])
    +sec('Receiving',x=>x.o.c,(a,c)=>z(c.o.cY)-z(a.o.cY),[['Tgt',o=>z(o.tgt)||z(o.c)],['Rec',o=>z(o.c)],['Yds',o=>z(o.cY)],['TD',o=>z(o.cT)]])
    +sec('Defense',x=>x.o.tk||x.o.sk||x.o.dI||x.o.hur,(a,c)=>(z(c.o.tk)+z(c.o.sk)*3+z(c.o.dI)*4)-(z(a.o.tk)+z(a.o.sk)*3+z(a.o.dI)*4),[['Tkl',o=>z(o.tk)],['TFL',o=>z(o.tfl)],['Sck',o=>z(o.sk)],['Hur',o=>z(o.hur)],['PD',o=>z(o.pd)],['Int',o=>z(o.dI)]])
    +sec('Returns',x=>x.o.kr||x.o.prt,(a,c)=>(z(c.o.krY)+z(c.o.prY))-(z(a.o.krY)+z(a.o.prY)),[['KR',o=>z(o.kr)],['Yds',o=>z(o.krY)],['PR',o=>z(o.prt)],['Yds',o=>z(o.prY)],['TD',o=>z(o.krT)+z(o.prT)]])
    +sec('Kicking',x=>x.o.fga||x.o.xpa,()=>0,[['FG',o=>`${z(o.fg)}/${z(o.fga)}`],['XP',o=>`${z(o.xpm)}/${z(o.xpa)}`]])
    +sec('Punting',x=>x.o.pn,()=>0,[['Punts',o=>z(o.pn)],['Yds',o=>z(o.pnY)],['Avg',o=>(z(o.pnY)/z(o.pn)).toFixed(1)],['In 20',o=>z(o.i20)]])
    +sec('Penalties',x=>x.o.pen,(a,c)=>z(c.o.penY)-z(a.o.penY),[['Flags',o=>z(o.pen)],['Yds',o=>z(o.penY)]]);
  return out||'<div class="empty">No stats yet.</div>';
}
const fmtTop=c=>Math.floor(c/60)+':'+String(c%60).padStart(2,'0');

