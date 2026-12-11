/* ===================== morale: how your players feel, and what it will cost you ===================== */
const REL_PH={resign:-60,fa:-55,draft:-50,final:-45,regular:0,playoffs:20,done:25};
const relT=()=>G.year*100+(G.phase==='regular'?G.week:REL_PH[G.phase]||0);
const unitOf=pos=>({OL:['OL'],WR:['WR','TE'],TE:['WR','TE'],QB:['QB'],RB:['RB'],DL:['DL'],LB:['LB'],CB:['CB','S'],S:['CB','S'],K:['K'],P:['P']})[pos];
const unitAvg=(tid,poss)=>{const s=teamRatings(tid).st1;const a=poss.flatMap(x=>s[x]||[]);return a.length?avg(a.map(x=>x.ovr)):60;};
const HELP_OF={QB:[['WR','TE'],'receivers'],RB:[['OL'],'offensive line'],WR:[['QB'],'quarterback'],TE:[['QB'],'quarterback'],DL:[['LB'],'linebackers'],LB:[['DL'],'pass rush'],CB:[['DL','LB'],'pass rush'],S:[['CB'],'corners']};
/* morale comes only from each player's situation and your moves: his role, winning, his pay, his own season, the help around him,
   the locker room, and recent events. Your players who are very unhappy walk in free agency or ask for a trade; happy ones re-sign cheaper.
   Internally it is a sum around 0; players see it as a 0-100 score (50 = neutral) in five moods. */
/* being underpaid: at most -10, so on its own it never pushes a player past 'frustrated' (-10), let alone out the door (-24) */
const underpaidHit=(sal,ask,star)=>-Math.min(10,Math.round(Math.max(0,.8-sal/ask)*22*(star?1.15:1)*Math.min(1,(ask-sal)/6)));
const MOR_HI=28,MOR_OK=12,MOR_LO=-10,MOR_BAD=-24;   /* loyal / happy / frustrated (costs you) / wants out */
const morScore=m=>clamp(Math.round(50+m),0,100);
const morTier=m=>m>=MOR_HI?{k:'loyal',l:'Loyal',c:'#3FB97C'}:m>=MOR_OK?{k:'happy',l:'Happy',c:'#8BC34A'}:m>MOR_LO?{k:'ok',l:'Content',c:'#A7B3BF'}:m>MOR_BAD?{k:'fr',l:'Frustrated',c:'#E8833A'}:{k:'out',l:'Wants out',c:'#E04848'};
/* league-wide context, worked out once per week: the typical starter at each position, and how this season's production ranks */
const MOR_CTX={n:-1};
function morCtx(){const key=(G.relN||0)+'|'+G.year+'|'+G.phase;if(MOR_CTX.n===key)return MOR_CTX;MOR_CTX.n=key;MOR_CTX.med={};MOR_CTX.prod={};
  const byPos={};G.teams.forEach(t=>{const s=teamRatings(t.id).st1;Object.entries(s).forEach(([pos,arr])=>(arr||[]).forEach(p=>{if(p.id>=0)(byPos[pos]=byPos[pos]||[]).push(p.ovr);}));});
  Object.entries(byPos).forEach(([pos,a])=>{a.sort((x,y)=>x-y);MOR_CTX.med[pos]=a[Math.floor(a.length/2)];});
  const pr={};G.players.forEach(p=>{if(p.tid==null||!p.s||(p.s.gp||0)<4||['OL','P'].includes(p.pos))return;(pr[p.pos]=pr[p.pos]||[]).push(prod(p.pos,p.s)/p.s.gp);});
  Object.entries(pr).forEach(([pos,a])=>{a.sort((x,y)=>x-y);MOR_CTX.prod[pos]=[a[Math.floor(a.length*.2)],a[Math.floor(a.length*.8)]];});return MOR_CTX;}
/* what drives a player's morale right now: [label, value, kind, what would help] */
function moraleParts(p){if(p.moP&&p.moS!=null)return p.moP.map(x=>x.slice());
  const L=[],tm=T(G.user),inS=G.phase==='regular'||G.phase==='playoffs',st=starterIds(G.user).includes(p.id),star=p.ovr>=78,vet=p.age>=30,young=p.age<=25,rook=p.org&&p.org.t==='d'&&p.org.y===G.year,X=morCtx();
  /* his role: starters like it; a backup only minds if he'd start for most teams and is close to the man ahead of him */
  if(!['K','P'].includes(p.pos)){
    if(st)L.push(['Starting role',young?8:6,'role','']);
    else if(p.ovr>=60&&!out(p)){const ah=roster(G.user).filter(q=>q.pos===p.pos&&starterIds(G.user).includes(q.id)).sort((a,b)=>a.ovr-b.ovr)[0],gap=ah?ah.ovr-p.ovr:9,worth=p.ovr-((X.med[p.pos]||70)-5);
      if(ah&&gap<=6&&worth>=0)L.push([`Wants to start over ${ah.l}`,-Math.round(Math.min(13,5+(6-Math.max(0,gap))*1.2+worth*.5)*(young?1.1:1)*(rook?.5:1)*(p.age>=32?.6:1)),'role','Only roster moves change who starts: trade or release one of them.']);}}
  /* winning: counts for more the longer the season goes; veterans care most, young players least */
  const gp=tm.w+tm.l,ls=(tm.hist||[]).slice(-1)[0],wt=vet?1.2:young?.8:1;
  if(inS&&gp>=2){const d=pct(tm)-.5,v=clamp(Math.round(d*(d<0?50:38)*Math.min(1,gp/6)*wt),-22,18);   /* losing hurts more than winning helps */if(v)L.push([v>0?'Team is winning':'Team is losing',v,'win','Winning is the only fix.']);
    /* recent form: three straight results either way */
    const res=G.sched.slice(0,G.week).map(wk=>wk.find(x=>x.played&&(x.h===G.user||x.a===G.user))).filter(Boolean).slice(-3).map(x=>(x.h===G.user?x.hs>x.as:x.as>x.hs)?1:-1);
    if(star&&p.age>=28&&gp>=5&&pct(tm)<.4)L.push(['Wants to win now',-5,'win','Win, or he will look elsewhere.']);
    if(res.length===3&&Math.abs(res[0]+res[1]+res[2])===3)L.push([res[0]>0?'On a winning streak':'On a losing streak',res[0]*4,'win','One win breaks it.']);}
  else if(!inS&&ls&&ls.w!=null){const wp=ls.w/Math.max(1,ls.w+ls.l),dd=wp-.5,v=clamp(Math.round(dd*(dd<0?34:26)*wt),-15,12);if(v)L.push([v>0?'Coming off a winning season':'Coming off a losing season',v,'win','A winning season resets this.']);}
  /* pay */
  const ask=askSalary(p);if(p.salary>0&&p.yrs>0){const rt=p.salary/ask;
    const rk=p.org&&p.org.t==='d'&&p.org.tid===G.user&&G.year-p.org.y<4;   /* still on his rookie deal: he knows the rules */
    if(!rk&&rt<.75&&ask-p.salary>=1.5&&p.ovr>=70){const v=underpaidHit(p.salary,ask,star);if(v)L.push([`Underpaid: ${money(p.salary)} vs. a ${money(ask)} market`,v,'pay','He wants market money when his deal is up.']);}
    else if(rt>1.15)L.push(['Happy with his contract',6,'pay','']);}
  /* his own season: a big year lifts him, a starter's slump weighs on him */
  if(inS&&p.s&&(p.s.gp||0)>=6&&X.prod[p.pos]&&!['K','P'].includes(p.pos)){const r=prod(p.pos,p.s)/p.s.gp,[lo,hi]=X.prod[p.pos];
    if(r>=hi)L.push(['Having a big season',7,'self','']);else if(st&&r<=lo)L.push(['Struggling this season',-5,'self','Usually passes with a better stretch.']);}
  if(p.req)L.push(['Asked for a trade',-8,'room','Trade him, or keep winning and it fades.']);
  /* the help around a star starter */
  const hp=HELP_OF[p.pos];if(hp&&star&&st){const mine=unitAvg(G.user,hp[0]),lg=avg(G.teams.map(t=>unitAvg(t.id,hp[0])));
    if(mine<lg-1.5)L.push([`Wants a better ${hp[1]}`,-Math.round(Math.min(8,(lg-mine)*1.5)),'cast',`Upgrade the ${hp[1]}.`]);
    else if(mine>lg+3)L.push([`Likes the ${hp[1]} around him`,4,'cast','']);}
  (G.rift||[]).forEach(x=>{if(x.a===p.id){const b=G.players.find(q=>q.id===x.b);if(b&&b.tid===G.user)L.push([`Doesn't get along with ${b.l}`,-10,'room','Ends when one of them leaves, or after a season.']);}});
  (p.moH||[]).forEach(h=>{const v=Math.round(h[1]*Math.pow(.88,Math.max(0,(G.relN||0)-h[0])));if(Math.abs(v)>=1)L.push([h[2],v,'event','Fades over the next few weeks.']);});
  return L.filter(x=>x[1]);}
const moraleOf=p=>clamp(moraleParts(p).reduce((a,x)=>a+x[1],0),-100,100);
/* offseason decisions use how he felt when the season ended (what the Watch list was showing you) */
const moraleEnd=p=>p.moS!=null?p.moS:moraleOf(p);
function morOutlook(p,m){const t=morTier(m).k,ex=p.yrs<=1,pre=ex?'':'Next deal: ';
  const s={loyal:'will re-sign at a discount',happy:'easy to re-sign at a fair price',ok:'will negotiate normally',fr:'leaning to free agency, wants more to stay',out:'will leave in free agency'}[t];
  return (pre?pre+s:s[0].toUpperCase()+s.slice(1))+(t==='out'&&p.ovr>=78&&p.yrs>0&&!p.req?', may ask for a trade.':'.');}
function moodEvent(p,v,why){(p.moH=p.moH||[]).unshift([G.relN||0,v,why]);if(p.moH.length>3)p.moH.length=3;}
/* weekly (and once per offseason phase): events fade, clashes start and end, the room reacts to who comes and goes, the unhappiest ask out */
function relTick(stage){
  if(!G||G.user==null||G.user<0)return;G.rift=G.rift||[];G.relN=(G.relN||0)+1;
  const now=relT(),r=seeded(G.year*977+(G.week||0)*131+Object.keys(REL_PH).indexOf(G.phase)*31+G.relN),ros=roster(G.user),ids=new Set(ros.map(p=>p.id)),tm=T(G.user),live=G.phase==='regular'&&G.week>=1&&G.week<G.sched.length;
  G.players.forEach(p=>{if(p.moH&&(p.tid!==G.user||p.moH.every(h=>G.relN-h[0]>20)))delete p.moH;});
  /* a clash ends when one of them leaves (or after a season); the one who complained feels better */
  G.rift=G.rift.filter(x=>{const a=G.players.find(q=>q.id===x.a);if(!a||a.tid!==G.user)return false;if(!ids.has(x.b)){const b=G.players.find(q=>q.id===x.b);if(b)moodEvent(a,8,`${b.l} is gone`);return false;}return now-x.t<100;});
  if(stage==='off'){const won=G.champ===G.user,ls=(tm.hist||[]).slice(-1)[0];if(won||(ls&&ls.seed>0))ros.forEach(p=>{const v=won?15:6,why=won?'Won the Gridiron Bowl':'Made the playoffs';moodEvent(p,v,why);if(p.moS!=null&&p.moP){p.moP.push([why,v,'event','']);p.moS=clamp(p.moS+v,-100,100);}});
  else if(ls){const h=tm.hist||[],again=h.length>=2&&h[h.length-2].seed===0;ros.forEach(p=>{const v=-Math.round((p.age>=30?4:p.age<=24?2:3)+(again?2:0)),why=again?'Missed the playoffs again':'Missed the playoffs';moodEvent(p,v,why);if(p.moS!=null&&p.moP){p.moP.push([why,v,'event','']);p.moS=clamp(p.moS+v,-100,100);}});}}
  /* teammates notice good players leaving */
  (G.relEv||[]).forEach(e=>{const pl=G.players.find(x=>x.id===e.pid);if(!pl||pl.ovr<72)return;const q=ros.filter(x=>unitOf(x.pos).includes(pl.pos)&&x.id!==pl.id&&!G.rift.some(z=>z.a===x.id&&z.b===pl.id)).sort((a,b)=>b.ovr-a.ovr)[0];
    if(q&&r()<.6)moodEvent(q,-5,`Lost his teammate ${pl.l}`);});
  G.relEv=[];
  {const prev=new Set(G.relRos||[]);if(G.relRos)ros.filter(p=>!prev.has(p.id)&&p.ovr>=80&&!(p.org&&p.org.t==='d'&&p.org.y===G.year)).forEach(n=>{const off=['QB','RB','WR','TE','OL'].includes(n.pos);
      ros.filter(q=>q!==n&&q.ovr>=65&&['QB','RB','WR','TE','OL'].includes(q.pos)===off).forEach(q=>moodEvent(q,4,`Excited to add ${n.l}`));});G.relRos=ros.map(p=>p.id);}
  if(stage==='week'&&G.week===G.sched.length)ros.forEach(p=>{delete p.moS;delete p.moP;const parts=moraleParts(p);p.moP=parts;p.moS=moraleOf(p);});
  if(stage==='kick')G.players.forEach(p=>{delete p.moS;delete p.moP;});
  if(!live)return;
  /* before the deadline, a star who is miserable may ask out (one at a time) */
  if(G.week>=5&&G.week<DEADLINE-1&&!ros.some(p=>p.req)&&r()<.22){const c=ros.filter(p=>p.yrs>0&&p.ovr>=78&&!['K','P'].includes(p.pos)&&!out(p)&&!tradedNow(p)).map(p=>({p,m:moraleOf(p)})).filter(x=>x.m<=MOR_BAD).sort((a,b)=>a.m-b.m)[0];
    if(c){c.p.req=true;addNews(`${c.p.pos} ${fname(c.p)} is unhappy and has asked you for a trade.`);(G.wkEv=G.wkEv||[]).push({k:'req',pid:c.p.id,tid:G.user});}}
  /* now and then, two players in the same room stop getting along */
  if(G.week<=G.sched.length-2&&r()<.05&&G.rift.length<2){const pool=ros.filter(p=>!['K','P'].includes(p.pos)&&p.ovr>=60),a=pool[Math.floor(r()*pool.length)];
    const b=a&&pool.filter(q=>q!==a&&unitOf(q.pos).some(u=>unitOf(a.pos).includes(u))&&!G.rift.some(x=>[x.a,x.b].includes(q.id)||[x.a,x.b].includes(a.id)))[0];if(b)G.rift.push({a:a.id,b:b.id,t:now});}}
/* ---- My relations: positive and negative ---- */
const relMatters=p=>p.ovr>=65||starterIds(G.user).includes(p.id);
const MOR_ICON={role:'M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6-5.3-3-5.3 3 1.2-6L3.4 9.3l6-.7z',win:'M7 4h10v4a5 5 0 01-10 0zM9 17h6M12 13v4M8 20h8',pay:'M12 3v18M16 7.5c0-1.6-1.8-2.5-4-2.5s-4 1-4 2.8 1.8 2.4 4 2.9 4 1.1 4 3-1.8 2.8-4 2.8-4-1-4-2.5',
  self:'M4 18l5-6 4 3 7-9',cast:'M8 11a3 3 0 100-6 3 3 0 000 6zM16 11a3 3 0 100-6 3 3 0 000 6zM3 20c0-3 2.5-5 5-5s5 2 5 5M11 20c0-3 2.5-5 5-5s5 2 5 5',room:'M4 5h16v10H9l-5 4z',event:'M12 8v5l3 2M12 21a9 9 0 110-18 9 9 0 010 18z'};
/* the mood meter: five zones, a marker at his score */
const morMeter=(m,lg)=>{const s=morScore(m),t=morTier(m);return `<span class="mo2-m${lg?' lg':''}"><i class="z out"></i><i class="z fr"></i><i class="z ok"></i><i class="z happy"></i><i class="z loyal"></i><b style="left:${s}%;--c:${t.c}"></b></span>`;};
const morFactor=x=>`<span class="mo2-f ${x[1]>0?'mo2-u':'mo2-d'}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${MOR_ICON[x[2]]||MOR_ICON.event}"/></svg><span>${x[0]}</span><b>${x[1]>0?'+':''}${x[1]}</b></span>`;
/* standings: size the rows so both division columns and the note fit between the header and the tab bar, with no scrolling */
function fitStandings(){const g=document.querySelector('#main .cs-grid'),w=document.querySelector('#main > .wrap'),mn=$('main');if(!g||!w||!mn)return;
  if(!fitStandings.on){fitStandings.on=1;const re=()=>{if(UI.tab==='league'&&UI.league==='standings')requestAnimationFrame(fitStandings);};addEventListener('resize',re);if(window.visualViewport)visualViewport.addEventListener('resize',re);addEventListener('orientationchange',()=>setTimeout(re,250));}
  const cur=parseFloat(getComputedStyle(g).getPropertyValue('--csRow'))||56;
  const lim=innerHeight-parseFloat(getComputedStyle(mn).paddingBottom||0),slack=lim-w.getBoundingClientRect().bottom;
  const nx=Math.max(34,Math.min(60,Math.floor(cur+slack/8)));if(nx!==cur)g.style.setProperty('--csRow',nx+'px');}
/* one line of text that shrinks to fit its row instead of wrapping (k: width-to-font ratio of the face used) */
const oneLine=(html,cls,fx,k,style)=>`<div class="one-w ${cls||''}"${style?` style="${style}"`:''}><span class="one" style="--n:${html.replace(/<[^>]+>/g,'').length};--fx:${fx}px;--k:${k}">${html}</span></div>`;
function relRowHTML({p,m}){const parts=moraleParts(p).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),t=morTier(m);
  return `<button class="lr-mr" data-act="player" data-v="${p.id}"><span class="lr-av">${faceSVG(p)}</span><span class="lr-mi"><span class="lr-mt"><b>${fname(p)}</b><small>${p.pos} • ${p.ovr} OVR • ${p.yrs>0?`${p.yrs} yr left`:'expiring'}</small></span>
    <span class="mo2-top"><span class="mo2-t" style="--c:${t.c}">${t.l}</span>${morMeter(m)}<b class="mo2-n" style="color:${t.c}">${morScore(m)}</b></span>
    <span class="mo2-fs">${parts.slice(0,4).map(morFactor).join('')}</span>${(()=>{const o=morOutlook(p,m);return `<span class="one-w mo2-o" style="display:block;color:${t.c}"><span class="one" style="--n:${o.length};--fx:12.5px;--k:2.1">${o}</span></span>`;})()}</span></button>`;}   /* (the outlook stays on one line: its type comes down a little on a narrow phone instead of wrapping) */
function relationsView(){return cached(()=>{
  const all=roster(G.user).filter(p=>relMatters(p)||p.yrs<=1&&p.ovr>=60).map(p=>({p,m:moraleOf(p)})),neg=all.filter(x=>x.p.yrs<=1&&x.m<=MOR_LO).sort((a,b)=>a.m-b.m),pos=all.filter(x=>x.p.yrs<=1&&x.m>=MOR_HI).sort((a,b)=>b.m-a.m);   /* only deals that end this season: that's when morale decides anything */
  const v=UI.relV==='pos'?'pos':'neg',L=v==='pos'?pos:neg;
  const seg=`<div class="seg">${[['neg','Unhappy',neg.length],['pos','Loyal',pos.length]].map(([k,l,n])=>`<button class="${v===k?'on':''}" data-act="relV" data-v="${k}">${l}${n?` <span class="lr-cnt ${k}">${n}</span>`:''}</button>`).join('')}</div>`;
  const intro=v==='neg'?'Expiring deals that will cost you: frustrated players ask for more to stay, players who want out leave in free agency.':'Expiring deals that will re-sign for less.';
  return seg+`<p class="lr-intro">${intro}</p>`+(L.length?`<div class="card lr-ml">${L.map(relRowHTML).join('')}</div>`:`<div class="card empty">${v==='neg'?'No one with an expiring deal is unhappy right now.':'No one with an expiring deal is loyal enough for a discount right now.'}</div>`);});}
/* on your player's page */
function moraleBlock(p){const m=moraleOf(p),parts=moraleParts(p).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])),t=morTier(m);
  return `<div class="mo2"><div class="mo2-hd"><span class="eyebrow">Morale</span><span class="mo2-t" style="--c:${t.c}">${t.l}</span><b class="mo2-n" style="color:${t.c}">${morScore(m)}<small>/100</small></b></div>
    ${morMeter(m,1)}<div class="mo2-fs">${parts.map(morFactor).join('')||'<span class="muted">Nothing on his mind.</span>'}</div>
    ${oneLine(morOutlook(p,m),'mo2-o','12.5',1.7,`color:${t.c}`)}</div>`;}
