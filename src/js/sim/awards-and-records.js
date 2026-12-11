/* Award voting compares a player with the other regulars at his own position: his score is how many standard deviations
   his production sits above that group (the top AW_N at the position). Raw production cannot be compared across
   positions (a workhorse back or a tackling linebacker always piles up the most), which is why backs used to sweep
   Offensive Player of the Year and linebackers the defensive award. AW_B is a small per-award lean, tuned over 30
   simulated seasons toward a realistic spread: MVP about 70% quarterbacks with backs, receivers and the odd defender
   winning the rest; OPOY split between backs and receivers with quarterbacks about a quarter; DPOY led by pass rushers
   but shared with linebackers, corners and safeties; rookies and comeback players from both sides of the ball. */
const AW_N={QB:16,RB:20,WR:32,TE:12,DL:32,LB:24,CB:24,S:20};
/* MVP is a quarterback's award unless someone elsewhere has a season for the ages; Offensive Player of the Year leans to backs and receivers */
const AW_B={mvp:{QB:2.9,RB:.6,WR:.1,TE:-.1,DL:-1.6,LB:-2.4,CB:-1.9,S:-1.9},opoy:{QB:.75,RB:.6,WR:.15,TE:-.45},dpoy:{DL:.15,LB:-.08,CB:.02,S:.12},
  roy:{QB:1.1,RB:0,WR:.4,TE:-.39,DL:.25,LB:-.3,CB:-.4,S:-.5},cpoy:{QB:-.75,RB:0,WR:.4,TE:-1.65,DL:.25,LB:1.1,CB:.8,S:.25}};
function prod(pos,s){const z=k=>s[k]||0;
  if(pos==='QB')return z('pY')/25+z('pT')*4-z('pI')*2+z('rY')/10+z('rT')*6;
  if(pos==='RB')return z('rY')/10+z('rT')*6+z('cY')/10+z('cT')*6;
  if(pos==='WR'||pos==='TE')return z('cY')/10+z('cT')*6+z('c')*.5;
  if(pos==='DL'||pos==='LB')return z('sk')*5+z('tk')*.6+z('dI')*6;
  if(pos==='CB'||pos==='S')return z('dI')*7+z('tk')*.6+z('sk')*4;
  if(pos==='K')return z('fg')*2;return 0;}
/* the same season line written as a sentence reads it: words, not box-score abbreviations */
function statProse(p,s){s=s||p.s;const z=k=>s[k]||0,n=k=>z(k).toLocaleString();
  if(p.pos==='QB')return `${n('pY')} yards, ${plz(z('pT'),'touchdown')}, ${plz(z('pI'),'interception')}`;
  if(p.pos==='RB')return `${n('rY')} rushing yards, ${plz(z('rT')+z('cT'),'touchdown')}`;
  if(p.pos==='WR'||p.pos==='TE')return `${plz(z('c'),'catch','catches')} for ${n('cY')} yards, ${plz(z('cT'),'touchdown')}`;
  if(DEF_POS.includes(p.pos))return `${plz(z('tk'),'tackle')}, ${plz(z('sk'),'sack')}, ${plz(z('dI'),'interception')}`;
  return awardLine(p,s).replace(/ · /g,', ');}
function awardLine(p,s){s=s||p.s;const z=k=>s[k]||0;
  if(p.pos==='QB')return `${z('pY').toLocaleString()} yds · ${z('pT')} TD · ${z('pI')} INT`;
  if(p.pos==='RB')return `${z('rY').toLocaleString()} rush yds · ${z('rT')+z('cT')} TD`;
  if(p.pos==='WR'||p.pos==='TE')return `${z('c')} rec · ${z('cY').toLocaleString()} yds · ${z('cT')} TD`;
  if(DEF_POS.includes(p.pos))return `${z('tk')} tkl · ${plz(z('sk'),'sack')} · ${z('dI')} INT`;
  if(p.pos==='OL')return `${plz(z('gp'),'game')} · ${plz(z('sa'),'sack')} allowed`;
  if(p.pos==='P')return `${plz(z('pn'),'punt')} · ${z('pn')?(z('pnY')/z('pn')).toFixed(1):'0.0'} avg`;
  return `${z('fg')} FG`;}
function computeAwards(){
  G.awards=G.awards||{};if(G.awards[G.year])return;
  const pool=G.players.filter(p=>p.tid!=null&&p.s.gp>=6);
  const zs={};Object.keys(AW_N).forEach(pos=>{const v=pool.filter(p=>p.pos===pos).map(p=>prod(pos,p.s)).filter(x=>x>0).sort((a,b)=>b-a).slice(0,AW_N[pos]);
    if(v.length<2){zs[pos]=null;return;}const m=v.reduce((a,b)=>a+b,0)/v.length;zs[pos]={m,sd:Math.max(1,Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/v.length))};});
  const top2={};Object.keys(AW_N).forEach(pos=>{top2[pos]=pool.filter(p=>p.pos===pos).map(p=>prod(pos,p.s)).sort((a,b)=>b-a).slice(0,2);});
  /* how far clear of the next man at his position the leader is: nothing for a normal lead, up to +3 for a season nobody else is near */
  const domOf=p=>{const a=top2[p.pos]||[],v=prod(p.pos,p.s);return a.length>1&&a[1]>0&&v>=a[0]?clamp(((v-a[1])/a[1]-.08)*6,0,3):0;};
  const zOf=p=>{const z=zs[p.pos],v=prod(p.pos,p.s);return z&&v>0?(v-z.m)/z.sd+domOf(p):NaN;};
  const top3=(arr,score,why)=>arr.map(p=>({p,v:score(p)+(R()-.5)*.3})).filter(x=>isFinite(x.v)).sort((a,b)=>b.v-a.v).slice(0,3).map(x=>({pid:x.p.id,n:fname(x.p),pos:x.p.pos,tid:x.p.tid,ovr:x.p.ovr,line:awardLine(x.p),prose:statProse(x.p),why:why?why(x.p):`${T(x.p.tid).abbr} · ${T(x.p.tid).w}–${T(x.p.tid).l}`}));
  const list=[];
  const mvp=top3(pool.filter(p=>p.pos!=='K'&&p.pos!=='P'),p=>zOf(p)+AW_B.mvp[p.pos]+2.5*(pct(T(p.tid))-.5));
  list.push({k:'mvp',c:mvp});
  const mv=mvp[0]&&mvp[0].pid;
  list.push({k:'opoy',c:top3(pool.filter(p=>OFF_POS.includes(p.pos)&&p.id!==mv),p=>zOf(p)+AW_B.opoy[p.pos])});
  list.push({k:'dpoy',c:top3(pool.filter(p=>DEF_POS.includes(p.pos)&&p.id!==mv),p=>zOf(p)+AW_B.dpoy[p.pos])});
  const first=G.year===G.recStart;
  const rookies=G.players.filter(p=>p.tid!=null&&prod(p.pos,p.s)>0&&(p.rk===G.year||(first&&p.age<=23)));
  list.push({k:'roy',c:top3(rookies,p=>zOf(p)+AW_B.roy[p.pos],p=>`${T(p.tid).abbr} · ${p.rk===G.year?(p.org&&p.org.t==='d'?`Drafted ${G.year} · Rd ${p.org.rd}, pick ${p.org.pk}`:`Undrafted ${G.year}`):'Age '+p.age}`)});
  const prevBy={},curBy={};
  G.players.forEach(p=>{const h=(p.hist||[]).find(x=>x.y===G.year-1);if(h&&(h.s.gp||0)>=8)(prevBy[p.pos]=prevBy[p.pos]||[]).push(prod(p.pos,h.s));
    if(p.tid!=null&&p.s.gp>=8)(curBy[p.pos]=curBy[p.pos]||[]).push(prod(p.pos,p.s));});
  const q=(a,f)=>{if(!a||!a.length)return 0;const s=a.slice().sort((x,y)=>x-y);return s[Math.floor((s.length-1)*f)];};
  const cb=pool.filter(p=>p.pos!=='K'&&p.pos!=='P').map(p=>{const last=(p.hist||[]).find(h=>h.y===G.year-1);if(!last)return null;
    const prev=prod(p.pos,last.s),now=prod(p.pos,p.s),hurt=(last.s.gp||0)<8;
    if(!(hurt||prev<q(prevBy[p.pos],.5)))return null;
    if(now<q(curBy[p.pos],.8))return null;
    return {p,v:zOf(p)+.35*(now-prev)/(zs[p.pos]?zs[p.pos].sd:1e9)+AW_B.cpoy[p.pos],last,hurt};}).filter(Boolean);
  let cands;
  if(cb.length)cands=top3(cb.map(x=>x.p),p=>cb.find(y=>y.p===p).v,p=>{const x=cb.find(y=>y.p===p);return `${T(p.tid).abbr} · last year: ${awardLine(p,x.last.s)}${x.hurt?` (in ${x.last.s.gp||0} game${(x.last.s.gp||0)===1?'':'s'})`:''}`;});
  else cands=[];
  if(cands.length)list.push({k:'cpoy',c:cands});
  list.forEach(a=>{a.win=a.c[0]?a.c[0].pid:null;shuffle(a.c);});
  G.awards[G.year]={revealed:false,shuffled:true,list};
}
/* honors boosts: every nominee gains +1 OVR the moment he is presented; the winner gains +1 more when revealed (+2 total). Counted in the season badge. */
function awBonus(a,stage){const pm=new Map(G.players.map(p=>[p.id,p])),hit=[];
  const add=(pid,n)=>{const p=pm.get(pid);if(!p||p.ret)return;const v=shiftOvr(p,n);if(!v)return;p.sd=(p.sd||0)+v;p.hb=[G.year,((p.hb&&p.hb[0]===G.year)?p.hb[1]:0)+v];if(!p.sd)delete p.sd;p.pot=Math.max(p.pot,p.ovr);const h=p.hist&&p.hist[p.hist.length-1];if(h&&h.y===G.year)h.o=p.ovr;hit.push({pid,v});};
  if(stage==='nom'&&!a.bn){a.bn=1;a.c.forEach(c=>add(c.pid,1));}
  if(stage==='win'&&!a.bw&&a.win!=null){a.bn||awBonus(a,'nom');a.bw=1;add(a.win,1);}
  if(hit.length&&typeof RC!=='undefined')RC=null;return hit;}
function finishAwards(){
  const A=G.awards&&G.awards[G.year];if(!A||A.revealed)return;A.revealed=true;
  try{const st=awardsStory(A),rc=(G.recaps||[])[G.recaps.length-1];if(rc)rc.stories.unshift(st);}catch(e){softErr('awardsStory',e);}
  hofClass(G.year).forEach(h=>{h.unv=true;addNews(`Hall of Fame: ${fname(h.p)} (${h.p.pos}) enshrined with the class of ${G.year}.`);});
  (G.gmHof||[]).filter(h=>h.y===G.year&&!h.unv).forEach(h=>{h.unv=true;const g=gmById(h.gid);if(g)addNews(`Hall of Fame: general manager ${gmName(g)} enshrined with the class of ${G.year}.`);});
  const pm=new Map(G.players.map(p=>[p.id,p]));
  A.list.forEach(a=>{awBonus(a,'nom');awBonus(a,'win');});
  A.list.slice().reverse().forEach(a=>{const c=a.c.find(x=>x.pid===a.win);if(!c)return;const p=pm.get(c.pid);
    if(p)(p.aw||(p.aw=[])).push({y:G.year,k:a.k});
    addNews(`${AWARD_DEFS.find(d=>d[0]===a.k)[1]}: ${c.n} (${c.pos}, ${T(c.tid).abbr}).`);});
}
const awardsPending=()=>G.phase==='playoffs'&&G.po&&G.po.round===3&&G.awards&&G.awards[G.year]&&!G.awards[G.year].revealed;
function addRecap(label,games,extra){G.recaps=G.recaps||[];if(G.user<0)return;const st=makeStories(games,G.wkEv);
  const by={};(extra||[]).forEach(x=>{(by[x.pid]=by[x.pid]||[]).push(x);});
  const rec=Object.values(by).map(L=>{try{return recordStory(L,games);}catch(e){return null;}}).filter(Boolean).sort((a,b)=>b.s-a.s);
  const recK=rec.slice(0,2),recQ=rec.slice(2).map(x=>x.h+'.');const keep=new Set(recK.map(x=>x.pid));
  const sk=x=>x.k+'|'+(x.pid!=null?'p'+x.pid:'t'+((x.tids||[])[0])),prevK=new Set(((G.recaps[G.recaps.length-1]||{}).stories||[]).filter(x=>x.k!=='choice').map(sk));
  const st2=st.filter(x=>!(x.k==='perf'&&keep.has(x.pid))&&!prevK.has(sk(x)));
  /* no players of the week for the title game: two teams is no field */
  let ch=null;if(!games.some(g=>g.neutral))try{ch=choiceStory(games,label);}catch(e){softErr('choiceStory',e);}
  const one=oneEach(recK.concat(st2));
  const stF=(ch?[ch]:[]).concat(one.keep.slice(0,recK.length?6:5)),qF=recQ.concat(one.drop.map(x=>x.h+'.'),st.quick||[]).slice(0,6);
  G.recaps.push({label,ids:games.map(g=>g.id),stories:stF,quick:qF});
  if(G.phase==='regular'&&G.week+1<G.sched.length)try{gotwFeature(G.week+2);}catch(e){console.error(e);}}
function recordStory(L,games){
  const p=G.players.find(q=>q.id===L[0].pid),g=games.find(q=>q.id===L[0].gid);if(!p||!g)return null;
  const box=(g.box||[]).find(x=>x[0]===p.id),o=box?box[2]:{},tm=T(p.tid),op=T(g.h===p.tid?g.a:g.h),won=g.w===p.tid,r=seeded(p.id*97+g.id);
  const what=L.map(x=>x.h.replace(/^.* sets single-game /,'').replace(/ record$/,''));
  const hiG=wxGameHighlights(g,p.id),pulse=wxPlayerPulse(p,tm),dv=wxDivCtx(tm,op);
  const sig=hiG.pPlays.slice().sort((a,b)=>(b.y||0)-(a.y||0))[0];
  return mkStory({k:'record',tag:'Record',s:95+L.length*3+(p.tid===G.user?10:0),h:`${fname(p)} sets the single-game ${what.join(' and ')} record`,dek:`His line: ${perfLine(o,p.pos).replace(/; /g,', plus ')}. ${lgAge()>=3?pickS(r,['A night for the league\'s history books.','Nobody in league history has done it better.','The record book has a new name at the top.']):pickS(r,['The record book is young, but this mark will take some beating.','It may be a young record book, but this one could last.','A new standard, early in the league\'s history.'])}`,
    body:[['lead',`${fname(p)} rewrote the record book in ${possT(tm)} ${fxSc(g)} ${won?'win over':'loss to'} ${cn(op)}${dv.div?`, ${aOf(dv.name)} ${dv.name} rival`:''}.`],
      ['game',sig&&sig.str?`The centerpiece of the barrage was ${sig.str}.`:''],
      ['game',(()=>{const t=gameTale(g,r,{noLead:1,hero:null}).join(' ').split(/(?<=\.)\s+/).filter(x=>x&&!x.includes(fname(p))&&!x.includes(p.l)&&!/single-game record/.test(x)).slice(0,2).join(' ');return t;})()],
      ['book',(()=>{const prevBy=L.map(x=>(G.rec&&G.rec.game&&G.rec.game[x.rk]||[])[1]).filter(Boolean)[0],pq=prevBy&&G.players.find(q=>q.id===prevBy.pid);return pq&&pq.id!==p.id?`The mark he passed belonged to ${fname(pq)}${pq.ret?', since retired':pq.tid!=null&&G.teams[pq.tid]?` of ${cn(T(pq.tid))}`:''} (${prevBy.v} in ${prevBy.y}).`:'';})()],
      ['mean',pulse.mvpRk&&pulse.mvpRk<=5?`Already No. ${pulse.mvpRk} on the Wire's MVP ladder, ${p.l} just delivered the performance voters will still be quoting in January.`:''],
      ['mean',`${p.age<=24?`He is just ${p.age}, which is the scary part for the rest of the league.`:p.age>=31?`At ${p.age}, he has nothing left to prove, and he proved it anyway.`:`He is ${p.age} and right in his prime.`} ${won?'':'The only thing missing was the win.'}`]],
    quotes:[[fname(p),`${p.pos}, ${cn(tm)}`,qpick(r,[`Somebody told me on the sideline against ${cn(op)}, and I didn't believe them.`,`Records are cool, but I'll remember the guys who made it possible${won?' — and walking out with the win':''}.`,...QB.recP]),'game'],
      /* the GM speaks to the result too: after a loss there is no 'it didn't matter' */
      [coachN(tm),`${cn(tm)} general manager`,qpick(r,won?[`You don't see a performance like ${possN(p.l)} very often. ${cn(op)} threw every look at him and it didn't matter.`,`He was in a different zone today. That line is going to sit at the top of the book for a long time.`,...QB.recGM]:[`The record will stand for a long time. I just wish it had come in a win.`,`What ${p.l} did today was historic. The rest of us have to be good enough to win a game like that.`,`You don't see a day like ${possN(p.l)} very often. It hurts that it came in a loss to ${cn(op)}.`,`That line is going to sit at the top of the book for years. The loss is what we'll be watching on film.`]),'mean']],

    facts:L.map(x=>[x.h.replace(/^.* sets single-game /,'').replace(/ record$/,''),(x.b.match(/^(\d+)/)||[])[1]||'']),gid:g.id,pid:p.id,act:'player',v:p.id});
}
/* ---- records ---- */
const RCATS=[['pY','Passing yards'],['pT','Passing touchdowns'],['rY','Rushing yards'],['rT','Rushing touchdowns'],['c','Receptions'],['cY','Receiving yards'],['cT','Receiving touchdowns'],['sk','Sacks'],['dI','Interceptions'],['tk','Tackles'],['fg','Field goals made']];
const RSHORT={pY:'pass yds',pT:'pass TD',rY:'rush yds',rT:'rush TD',c:'rec',cY:'rec yds',cT:'rec TD',sk:'sacks',dI:'INT',tk:'tackles',fg:'FG'};
function migrateTeams(){
  G.fr=G.fr||{};
  const recount=G.teams.every(t=>t.titles==null),map={};
  G.teams.forEach((t,i)=>{const d=TEAMS[i];if(!d)return;if(t.abbr!==d[2])map[t.abbr]=d[2];Object.assign(t,teamFields(d));
    t.hist=t.hist||[];t.pw=t.pw||0;t.pl=t.pl||0;t.titles=t.titles||0;t.finl=t.finl||0;});
  if(recount)(G.history||[]).forEach(h=>{T(h.champ).titles++;if(h.ru!=null)T(h.ru).finl++;});
  if(Object.keys(map).length){
    const fix=o=>{if(o&&o.t&&map[o.t])o.t=map[o.t];if(o&&o.o&&map[o.o])o.o=map[o.o];};
    ['game','season'].forEach(sc=>Object.values((G.rec&&G.rec[sc])||{}).forEach(L=>L.forEach(fix)));
    (G.legends||[]).forEach(fix);
    G.players.forEach(p=>{(p.hist||[]).forEach(fix);if(p.car&&map[p.car.last])p.car.last=map[p.car.last];});
  }
  logoCache.clear();
}
function expandLeague(){
  if(G.teams.length>=TEAMS.length)return false;
  if(G.phase==='draft')autoDraftAll();
  if(G.phase==='playoffs'){
    G.po.rounds.flat().filter(g=>g.played).forEach(g=>{T(g.w).pw--;T(g.l).pl--;});
    G.players.forEach(p=>{const h=p.hist&&p.hist[p.hist.length-1];if(h&&h.y===G.year){p.hist.pop();const c=p.car;if(c){c.seasons--;for(const k in h.s)if(c[k]!=null&&!MAXK.has(k))c[k]-=h.s[k];}}});
    Object.values(G.rec.season||{}).forEach(L=>{for(let i=L.length-1;i>=0;i--)if(L[i].y===G.year)L.splice(i,1);});
    G.carYear=null;if(G.awards)delete G.awards[G.year];
    G.phase='regular';
  }
  for(let i=G.teams.length;i<TEAMS.length;i++){const t=mkTeam(i);G.teams.push(t);buildRoster(t);}
  if(G.phase==='regular'){
    G.teams.forEach(t=>{t.w=t.l=t.pf=t.pa=0;});G.players.forEach(p=>{p.s=blankStats();delete p.stm;});
    G.sched=makeSchedule();G.recaps=[];G.prevPower=null;G.week=0;G.po=null;G.champ=G.runnerUp=null;G.lastGame=null;
  }
  if(G.phase==='fa'&&G.fae){G.fae.str=strengthMap();if(G.fae.stage==='offer')aiFAOffers(G.teams.slice(16).map(t=>t.id));}
  for(let i=0;i<40;i++)genFA(null,56);
  addNews(`The league expanded to 32 teams in the ${CONF[0]} and ${CONF[1]} conferences.${G.phase==='regular'?` The ${G.year} season restarts with the new 15-game schedule.`:''}`);
  return true;
}
function initRec(){G.rec=G.rec||{game:{},season:{}};G.legends=G.legends||[];G.recStart=G.recStart||G.year;}
function recInsert(list,e){const prev=list[0]?list[0].v:0;list.push(e);list.sort((a,b)=>b.v-a.v);if(list.length>5)list.length=5;return list[0]===e&&list.length>1&&e.v>prev?prev:null;}
function checkGameRecords(games,wk){
  initRec();const out=[],pm=new Map(G.players.map(p=>[p.id,p]));
  games.forEach(g=>{(g.box||[]).forEach(([pid,sd,o])=>{const p=pm.get(pid);if(!p)return;const tm=T(sd===0?g.a:g.h),op=T(sd===0?g.h:g.a);
    RCATS.forEach(([k,l])=>{const v=o[k]||0;if(v<=0)return;const L=G.rec.game[k]||(G.rec.game[k]=[]);
      if(L.length>=5&&v<=L[L.length-1].v)return;
      const prev=recInsert(L,{v,pid,n:fname(p),pos:p.pos,t:tm.abbr,y:G.year,w:wk,o:op.abbr});
      if(prev!=null&&lgAge()>=1){   /* the first season has no record book worth the name: track marks quietly, start celebrating them in year two */const h=`${fname(p)} sets single-game ${l.toLowerCase()} record`;
        out.push({s:95,rk:k,gid:g.id,act:'player',v:p.id,pid:p.id,tag:'Record',h,b:`${v} ${RSHORT[k]} against ${cn(op)}, breaking the old mark of ${prev}.`});addNews(`League record: ${fname(p)} (${tm.abbr}) — ${v} ${RSHORT[k]} in one game.`);}
    });});});
  return out;
}
/* a season's final OVR is whatever he finished at, honors bumps included (they land after the regular season is recorded) */
function syncHistOvr(){const post=['playoffs','done'].includes(G.phase);
  G.players.forEach(p=>{const h=p.hist&&p.hist[p.hist.length-1];if(!h||p.ret)return;
    if(post&&h.y===G.year)h.o=p.ovr;else if(!post&&h.y===G.year-1)h.o=p.ovr-(p.sd||0);});}
function closeSeasonRecords(){
  initRec();if(G.carYear===G.year)return;G.carYear=G.year;
  G.players.forEach(p=>{if(!p.s.gp&&!p.s.tk&&!p.s.pY&&!p.s.car&&!p.s.c)return;const c=p.car||(p.car={seasons:0,gp:0});c.seasons++;
    ['gp','sa','att','cmp','car','pI','fga','xpm','xpa','fum','fuL','tgt','drp','skd','tfl','pd','ff','pn','pnY','i20','hur','kr','krY','krT','prt','prY','prT','pen','penY',...RCATS.map(x=>x[0])].forEach(k=>{c[k]=(c[k]||0)+(p.s[k]||0);});
    MAXK.forEach(k=>{if(p.s[k])c[k]=Math.max(c[k]||0,p.s[k]);});c.last=p.tid!=null?T(p.tid).abbr:c.last;
    const hs={};for(const k in p.s)if(p.s[k])hs[k]=p.s[k];
    (p.hist||(p.hist=[])).push({y:G.year,t:p.tid!=null?T(p.tid).abbr:'FA',...((p.stm||[]).length&&stmLabel(p)!==(p.tid!=null?T(p.tid).abbr:'FA')?{tm:stmLabel(p)}:{}),o:p.ovr,o0:p.ovr-(p.sd||0),a:p.age,s:hs});
    RCATS.forEach(([k,l])=>{const v=p.s[k]||0;if(v<=0)return;const L=G.rec.season[k]||(G.rec.season[k]=[]);
      if(L.length>=5&&v<=L[L.length-1].v)return;
      const prev=recInsert(L,{v,pid:p.id,n:fname(p),pos:p.pos,t:p.tid!=null?T(p.tid).abbr:'FA',y:G.year});
      if(prev!=null&&G.year>G.recStart)addNews(`Season record: ${fname(p)} finished with ${v} ${RSHORT[k]}, topping ${prev}.`);});
  });
}
const careerVal=(c,p,k)=>((c&&c[k])||0)+(p&&G.phase==='regular'&&p.s?p.s[k]||0:0);
function careerBoard(k){
  const act=G.players.filter(p=>!p.ret&&(p.car||(G.phase==='regular'&&p.s[k]))).map(p=>({v:careerVal(p.car,p,k),pid:p.id,n:fname(p),pos:p.pos,t:p.tid!=null?T(p.tid).abbr:'FA',active:true,seasons:(p.car?p.car.seasons:0)+(G.phase==='regular'?1:0),age:p.age}));
  const leg=(G.legends||[]).map(l=>({v:l.car[k]||0,pid:l.pid,n:l.n,pos:l.pos,t:l.t,active:false,seasons:l.car.seasons,y0:l.y0,y1:l.y1,age:l.age}));
  return act.concat(leg).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0,5);
}
const FCATS=[['pY','Passing yards'],['pT','Passing TDs'],['rY','Rushing yards'],['rT','Rushing TDs'],['cY','Receiving yards'],['cT','Receiving TDs'],['sk','Sacks'],['dI','Interceptions'],['tk','Tackles']];
function archiveFranchise(ret){
  G.fr=G.fr||{};const ab=Object.fromEntries(G.teams.map(t=>[t.abbr,t.id]));
  ret.forEach(p=>{const by={};(p.hist||[]).forEach(h=>{const tid=ab[h.t];if(tid==null)return;const o=by[tid]||(by[tid]={});for(const k in h.s)o[k]=(o[k]||0)+h.s[k];o.yrs=(o.yrs||0)+1;});
    for(const tid in by)(G.fr[tid]||(G.fr[tid]=[])).push({pid:p.id,n:fname(p),pos:p.pos,s:by[tid],age:p.age});});
  for(const tid in G.fr){const L=G.fr[tid],keep=new Set();FCATS.forEach(([k])=>L.slice().sort((a,b)=>(b.s[k]||0)-(a.s[k]||0)).slice(0,5).forEach(e=>{if(e.s[k])keep.add(e);}));G.fr[tid]=L.filter(e=>keep.has(e));}
}
function franchiseLeaders(tid,k,n){
  const t=T(tid),out=[];
  G.players.forEach(p=>{let v=0,yrs=0;(p.hist||[]).forEach(h=>{if(h.t===t.abbr){v+=h.s[k]||0;yrs++;}});
    if(G.phase==='regular'&&p.tid===tid&&(p.s[k]||p.s.gp)){v+=p.s[k]||0;yrs++;}
    if(v>0)out.push({v,p,pid:p.id,n:fname(p),pos:p.pos,active:p.tid===tid,yrs});});
  ((G.fr||{})[tid]||[]).forEach(e=>{if(e.s[k])out.push({v:e.s[k],pid:e.pid,n:e.n,pos:e.pos,active:false,ret:true,yrs:e.s.yrs,age:e.age});});
  return out.sort((a,b)=>b.v-a.v).slice(0,n||3);
}
function teamAllTime(t){
  const H=vHist(t),V=veil(),cur=(G.phase==='regular'||G.phase==='playoffs')&&(t.w+t.l)>0;
  const w=H.reduce((a,h)=>a+h.w,0)+(cur?t.w:0),l=H.reduce((a,h)=>a+h.l,0)+(cur?t.l:0);
  const apps=H.filter(h=>h.seed>0).length+(G.phase==='playoffs'&&G.po&&G.po.seeds.flat().includes(t.id)?1:0);
  const pd=h=>(h.pf||0)-(h.pa||0),best=H.slice().sort((a,b)=>pd(b)-pd(a)||(b.w/(b.w+b.l||1))-(a.w/(a.w+a.l||1)))[0];   /* the best season is the biggest point differential, however it ended */
  return {w,l,pw:(t.pw||0)-(V&&V.w===t.id?1:0),pl:(t.pl||0)-(V&&V.l===t.id?1:0),titles:(t.titles||0)-(V&&V.neutral&&V.w===t.id?1:0),finl:(t.finl||0)-(V&&V.neutral&&V.l===t.id?1:0),apps,best,seasons:H.length+(cur?1:0)};
}
function archiveRetirees(ret){
  initRec();archiveFranchise(ret);
  const cut={};RCATS.forEach(([k])=>{const b=careerBoard(k);cut[k]=b.length<5?0:b[b.length-1].v;});
  ret.forEach(p=>{if(!p.car)return;if(RCATS.some(([k])=>(p.car[k]||0)>0&&(p.car[k]||0)>=cut[k]))
    G.legends.push({pid:p.id,n:fname(p),pos:p.pos,t:p.car.last||'—',car:p.car,y1:G.year-1,age:p.age});});
  const keep=new Set();RCATS.forEach(([k])=>careerBoard(k).forEach(x=>{if(!x.active)keep.add(x.pid);}));
  G.legends=G.legends.filter(l=>keep.has(l.pid));
}

