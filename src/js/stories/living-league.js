/* ===================== the living league: races, clinches, milestones ===================== */
/* League-wide features that run on their own schedule: the MVP race, rookie watch, clinches and eliminations, career milestones. */
const MILE={pY:[10000,20000,30000,40000,50000,60000],pT:[100,150,200,250,300,400],rY:[5000,7500,10000,12500,15000],rT:[50,75,100,125],cY:[5000,7500,10000,12500,15000],cT:[50,75,100],sk:[50,75,100,125,150],dI:[25,40,50,60]};
const MILE_BIG={pY:30000,pT:200,rY:10000,rT:100,cY:10000,cT:75,sk:100,dI:50};
const MILE_LAB={pY:'career passing yards',pT:'career touchdown passes',rY:'career rushing yards',rT:'career rushing touchdowns',cY:'career receiving yards',cT:'career touchdown catches',sk:'career sacks',dI:'career interceptions'};
const wnPoss=n=>/s$/.test(n)?n+"'":n+"'s";
/* p.s belongs to this season until kickoff resets it; in the offseason G.year has already moved on and last season is in p.hist too */
function careerOf(p,k){const sy=['regular','playoffs','done'].includes(G.phase)?G.year:G.year-1;return (p.hist||[]).filter(h=>h.y<sy).reduce((a,h)=>a+((h.s&&h.s[k])||0),0)+(p.s[k]||0);}
/* career thresholds crossed in this week's games */
function wkMilestones(games){const pm=new Map(G.players.map(p=>[p.id,p])),out=[];
  games.forEach(g=>(g.box||[]).forEach(([pid,sd,o])=>{const p=pm.get(pid);if(!p||!(p.hist||[]).length)return;
    Object.keys(MILE).forEach(k=>{const v=o[k]||0;if(!v)return;const now=careerOf(p,k),was=now-v;const T0=MILE[k].filter(x=>was<x&&now>=x).pop();if(T0)out.push({p,k,T:T0,now,g,big:T0>=MILE_BIG[k]});});}));
  return out.sort((a,b)=>(b.big-a.big)||(b.T/MILE_BIG[b.k])-(a.T/MILE_BIG[a.k]));}
/* ---------- a ranked list inside a story (MVP ladder, rookie watch) ----------
   Each row is frozen when the story is written: its season numbers stay what they were that week. */
function rowStats(p){const z=k=>p.s[k]||0,n=v=>Math.round(v).toLocaleString();
  if(p.pos==='QB')return [[n(z('pY')),'Yds'],[z('pT'),'TD'],[z('pI'),'INT']];
  if(p.pos==='RB')return [[n(z('rY')),'Rush'],[n(z('cY')),'Rec'],[z('rT')+z('cT'),'TD']];
  if(p.pos==='WR'||p.pos==='TE')return [[z('c'),'Rec'],[n(z('cY')),'Yds'],[z('cT'),'TD']];
  return [[z('tk'),'Tkl'],[z('sk'),'Sacks'],[z('dI'),'INT']];}
function storyRows(x,inSec){if(!x.rows||!x.rows.length)return '';const pm=new Map(G.players.map(p=>[p.id,p])),mvC=x.rows.some(o=>o.mv!=null);
  return `<div class="sr">${inSec&&!mvC?'':`<div class="sr-hd"><span>${inSec?'':x.rowsT||'The list'}</span>${mvC?'<span>Move</span>':''}</div>`}${x.rows.map((o,i)=>{const p=pm.get(o.pid)||{id:o.pid,tid:o.tid,pos:o.pos},t=G.teams[o.tid]?T(o.tid):null;
    const mv=o.mv==null?'':o.mv==='new'?'<i class="sr-mv nw">New</i>':o.mv>0?`<i class="sr-mv up">▲ ${o.mv}</i>`:o.mv<0?`<i class="sr-mv dn">▼ ${-o.mv}</i>`:'<i class="sr-mv">—</i>';
    const st=(o.st||[]).map(([v,l])=>`<span><b>${v}</b><small>${l}</small></span>`).join('');
    return `<button class="sr-r${(x.k==='mile'?o.pid===x.pid:i===0)?' top':''}${o.tid===G.user?' me':''}" data-act="player" data-v="${o.pid}" style="--tc:${t?teamPop(t):'#8895A3'}"><span class="sr-n">${o.rk}</span><span class="sr-f">${faceSVG(p)}${t?`<span class="sr-lg">${logoSVG(t)}</span>`:''}</span><span class="sr-t"><b>${o.n}</b><small>${o.sub}</small>${st?`<span class="sr-st">${st}</span>`:o.note?`<small>${o.note}</small>`:''}</span>${mv}</button>`;}).join('')}</div>`;}
/* the award formula, run on the season so far */
function raceBoard(pool,bias,minGp){
  const zs={};Object.keys(AW_N).forEach(pos=>{const v=G.players.filter(p=>p.tid!=null&&p.pos===pos&&p.s.gp>=minGp).map(p=>prod(pos,p.s)).filter(x=>x>0).sort((a,b)=>b-a).slice(0,AW_N[pos]);
    if(v.length<2)return;const m=v.reduce((a,b)=>a+b,0)/v.length;zs[pos]={m,sd:Math.max(1,Math.sqrt(v.reduce((a,b)=>a+(b-m)*(b-m),0)/v.length))};});
  return pool.map(p=>{const z=zs[p.pos],v=prod(p.pos,p.s);if(!z||!(v>0)||bias[p.pos]==null)return null;return {p,sc:(v-z.m)/z.sd+bias[p.pos]};}).filter(Boolean);}
/* ---------- MVP race: three times a season ---------- */
/* the argument between two candidates, read off their numbers: what each one has that the other does not (the ladder shows the lines) */
const RC_K={QB:[['pT','touchdown passes'],['pY','passing yards'],['rY','rushing yards'],['pI','interceptions',1]],RB:[['rY','rushing yards'],['rT','rushing touchdowns'],['cY','receiving yards']],WR:[['cY','receiving yards'],['cT','touchdown catches'],['c','catches']],TE:[['cY','receiving yards'],['cT','touchdown catches'],['c','catches']]};
function raceCase(A,B,r){
  const ka=RC_K[A.pos]||[['sk','sacks'],['dI','interceptions'],['tk','tackles']],same=(RC_K[A.pos]?A.pos:'D')===(RC_K[B.pos]?B.pos:'D')||(['WR','TE'].includes(A.pos)&&['WR','TE'].includes(B.pos));
  const n=v=>Math.round(v).toLocaleString(),TA=T(A.tid),TB=T(B.tid),out=[];let edgeA=null,edgeB=null;
  if(same)ka.forEach(([k,lab,low])=>{const a=A.s[k]||0,b=B.s[k]||0,d=(low?b-a:a-b)/Math.max(1,(a+b)/2);if(d>.08&&(!edgeA||d>edgeA.d))edgeA={k,lab,a,b,d,low};if(d<-.08&&(!edgeB||d<edgeB.d))edgeB={k,lab,a,b,d,low};});
  const rkA=edgeA&&!edgeA.low?seasonRank(A,edgeA.k):0;
  if(edgeA)out.push(edgeA.low?pickS(r,[`The case for ${A.l} is efficiency: ${nWord(edgeA.a)} interception${edgeA.a===1?'':'s'} to ${possN(B.l)} ${nWord(edgeA.b)}.`,`${A.l} has protected the ball better than anyone near him, ${nWord(edgeA.a)} interception${edgeA.a===1?'':'s'} to ${possN(B.l)} ${nWord(edgeA.b)}.`])
    :rkA===1?pickS(r,[`His ${n(edgeA.a)} ${edgeA.lab} lead the league.`,`Nobody has more ${edgeA.lab} than his ${n(edgeA.a)}.`]):pickS(r,[`The difference is ${edgeA.lab}: ${n(edgeA.a)} to ${possN(B.l)} ${n(edgeA.b)}.`,`What separates them is ${edgeA.lab}, where ${A.l} leads ${n(edgeA.a)} to ${n(edgeA.b)}.`]));
  else if(!same)out.push(`It is ${aOf(A.pos)} ${A.pos} against ${aOf(B.pos)} ${B.pos}, which makes it an argument about value more than numbers.`);
  const recB=pct(TB)>pct(TA)+.01,recA=pct(TA)>pct(TB)+.01;
  if(recB&&edgeB)out.push(`${B.l} has the better record, ${recStr(TB)} to ${recStr(TA)}, and ${edgeB.low?'fewer':'more'} ${edgeB.lab} (${n(edgeB.b)} to ${n(edgeB.a)}). That is a real argument.`);
  else if(recB)out.push(`${possN(B.l)} best argument is the standings: ${cn(TB)} ${vb(TB,'is','are')} ${recStr(TB)}.`);
  else if(edgeB&&edgeB.low)out.push(`${B.l} has thrown fewer interceptions, ${nWord(edgeB.b)} to ${nWord(edgeB.a)}${recA?`, but ${cn(TA)} ${vb(TA,'has','have')} won more games`:''}.`);
  else if(edgeB)out.push(pickS(r,[`${B.l} has the edge in ${edgeB.lab}, ${n(edgeB.b)} to ${n(edgeB.a)}${recA?`, but ${cn(TA)} ${vb(TA,'has','have')} won more games`:''}.`,`${possN(B.l)} argument is ${edgeB.lab}: ${n(edgeB.b)} to ${n(edgeB.a)}.`]));
  else if(recA)out.push(`${cn(TA)} ${vb(TA,'has','have')} also won more games, ${recStr(TA)} to ${recStr(TB)}.`);
  return out;}
function raceStory(){
  const pool=G.players.filter(p=>p.tid!=null&&p.s.gp>=3&&p.pos!=='K'&&p.pos!=='P');
  const L=raceBoard(pool,AW_B.mvp,3).map(x=>({...x,sc:x.sc+4*(pct(T(x.p.tid))-.5)+(x.p.pos==='QB'?((x.p.s.pT||0)-(x.p.s.pI||0)*1.5)/Math.max(1,x.p.s.gp)*.5:0)})).sort((a,b)=>b.sc-a.sc).slice(0,5);if(L.length<4)return null;
  const prevR=G.raceL&&G.raceL.y===G.year?G.raceL.ids:null;G.raceL={y:G.year,ids:L.map(x=>x.p.id)};
  const r=seeded(G.year*977+G.week),A=L[0].p,B=L[1].p,gap=L[0].sc-L[1].sc,TA=T(A.tid),TB=T(B.tid),wkN=G.week+1,left=G.sched.length-wkN;
  const mvOf=(p,i)=>{if(!prevR)return null;const j=prevR.indexOf(p.id);return j<0?'new':j-i;};
  const newTop=prevR&&prevR[0]!==A.id,was=newTop?G.players.find(q=>q.id===prevR[0]):null,riser=prevR?L.slice(2).find((x,i)=>{const m=mvOf(x.p,i+2);return m==='new'||m>=2;}):null;
  const nonQB=L.filter(x=>x.p.pos!=='QB');
  const h2hRem=A.tid!==B.tid?G.sched.slice(G.week+1).map((wk,i)=>({wk:G.week+2+i,g:wk.find(g=>(g.h===A.tid&&g.a===B.tid)||(g.h===B.tid&&g.a===A.tid))})).find(x=>x.g):null;
  const h2hPast=A.tid!==B.tid?wxSeries(A.tid,B.tid):null;
  const H=newTop?[`${fname(A)} takes over the MVP race`,`New No. 1 in the MVP race: ${fname(A)}`,was?`${fname(A)} passes ${fname(was)} for the top spot in the MVP race`:'']
    :!prevR?[`The first MVP ladder of ${G.year}: ${fname(A)} sets the pace`,`MVP race, Week ${wkN}: ${fname(A)} out front`,`Who is the MVP so far? The case for ${fname(A)}`]
    :gap>=1.1?[`The MVP race is ${wnPoss(fname(A))} to lose`,`${fname(A)} is running away with the MVP race`,`${fname(A)} tightens his grip on the MVP race`]
    :[`MVP race: ${fname(A)} and ${fname(B)}, neck and neck`,`${fname(A)} holds on to No. 1, barely`,`Two-man race for MVP: ${fname(A)} vs. ${fname(B)}`];
  const dek=riser?`${fname(riser.p)} is the riser this time. ${left>0?`${cap1(nWord(left))} weeks left.`:''}`:newTop&&was?`${fname(was)} slips to No. ${L.findIndex(x=>x.p.id===was.id)+1||'6 or worse'}. Here is how the top five stacks up.`:h2hRem?`Circle Week ${h2hRem.wk}: ${cn(TA)} and ${cn(TB)} still have to play each other.`:pickS(r,[`${cap1(nWord(left))} weeks left, and ${fname(B)} is the one chasing.`,`Five names, ${nWord(left)} weeks, one trophy.`,gap<.5?`${fname(A)} and ${fname(B)} are separated by almost nothing.`:`${fname(A)} has a lead. ${fname(B)} has ${nWord(left)} weeks to close it.`]);
  const cs=raceCase(A,B,r);
  const body=[['lead',`${pickS(r,[`Through Week ${wkN}`,`With ${nWord(left)} weeks to go`,wkN/G.sched.length<.45?`At the one-third mark`:wkN/G.sched.length<.75?`Past the halfway mark`:`Into the final stretch`])}, the Wire's MVP pick is ${fname(A)}${wxConfRank(TA)<=2?`, whose ${cn(TA)} ${vb(TA,'sits','sit')} ${ordW(wxConfRank(TA))} in the ${CONF_S[TA.conf]}`:` of ${cn(TA)}`}. ${cs[0]||''}`.trim()],
    ['lead',`${fname(B)} is second${gap<.5?pickS(r,[', and it is close',', close enough that one week could flip it']):gap>=1.1?pickS(r,[', but the gap is real',', and it is not much of a race yet']):pickS(r,[', and this is a race',' and within reach'])}. ${cs[1]||(gap>=1.1?`${A.l} would need a bad month to give this away.`:'')}`.trim()],
    h2hRem?['ahead',`Circle Week ${h2hRem.wk}: ${cn(TA)} and ${cn(TB)} meet head-to-head, which could decide this race on the field rather than on a ballot.`]:['race',h2hPast&&h2hPast.n?pickS(r,[`The head-to-head is already settled: ${wxMeetLine(A.tid,B.tid)}. If this stays tight, voters will remember it.`,`${cn(TA)} and ${cn(TB)} have already played. ${cap1(wxMeetLine(A.tid,B.tid))}, and that result could break a tie on the ballot.`]):''],
    ['race',newTop&&was?`${fname(was)}, last edition's No. 1, has ${(()=>{const j=L.findIndex(x=>x.p.id===was.id);return j>=0?`slipped to No. ${j+1}`:'fallen out of the top five'})()}${was.inj&&was.inj.wks>0?` while sidelined by ${an(was.inj.t)}`:was.sus&&was.sus.g>0?` while serving a league suspension`:was.tid!=null&&pct(T(was.tid))<.5?` with ${cn(T(was.tid))} sliding to ${recStr(T(was.tid))}`:''}.`:''],
    ['race',riser?`The mover: ${fname(riser.p)} of ${cn(T(riser.p.tid))}, ${mvOf(riser.p,L.indexOf(riser))==='new'?'new to the list':`up ${mvOf(riser.p,L.indexOf(riser))} spots`}${(()=>{const lg=wxRes(riser.p.tid).slice(-2);return lg.length===2&&lg.every(x=>x.w)?` after two straight ${cn(T(riser.p.tid))} ${tv(cn(T(riser.p.tid)),'wins')}`:'';})()}.`:''],
    ['race',nonQB.length===1?(nonQB[0].p.pos==='RB'||nonQB[0].p.pos==='WR'?pickS(r,[`${fname(nonQB[0].p)} is the only non-quarterback in the top five, and voters rarely look past quarterbacks.`,`${nonQB[0].p.l} is the lone ${nonQB[0].p.pos==='RB'?'running back':'receiver'} on the ladder. History says that is a long climb.`,`Quarterbacks hold four of the five spots. ${nonQB[0].p.l} holds the other.`]):pickS(r,[`${fname(nonQB[0].p)} is the only defender in the top five. To win, he has to be untouchable.`,`Quarterbacks hold four of the five spots. The fifth belongs to ${nonQB[0].p.l}, a defender.`])):nonQB.length>=2?`${cap1(nWord(nonQB.length))} non-quarterbacks crack the top five, which tells you how open this is.`:''],
    ['race',L.some(x=>x.p.tid===G.user)?`${(()=>{const i=L.findIndex(x=>x.p.tid===G.user);return `Your ${posW(L[i].p.pos)} ${fname(L[i].p)} is No. ${i+1}.`;})()}`:''],
    ['ahead',(()=>{const rem=G.sched.slice(G.week+1).map(wk=>wk.find(g=>g.h===A.tid||g.a===A.tid)).filter(Boolean);if(!rem.length||rem.length>5)return '';const opp=rem.map(g=>T(g.h===A.tid?g.a:g.h)),good=opp.filter(t=>pct(t)>=.6);
      return `${cn(TA)} ${vb(TA,'finishes','finish')} with ${andList(opp.map(t=>`${cn(t)} (${recStr(t)})`))}. ${good.length>=2?`Win those and nobody will argue with ${A.l}.`:good.length===1?`The ${cn(good[0])} game is the one voters will remember.`:'On paper, that is a soft finish.'}`;})()]];
  /* the leader's quote has to fit his team's record: no 'keep winning' talk from a losing team */
  const quotes=[[fname(A),`${A.pos}, ${cn(TA)}`,qpick(r,pct(TA)>=.5?[`I don't think about awards. If we keep winning in ${TA.city}, the rest takes care of itself.`,`Ask me in January. Right now I'm worried about keeping ${cn(TA)} on top.`,`It means the guys around me are doing their jobs every week.`,`Nice to hear. Doesn't change practice on Wednesday.`]:[`Individual stuff doesn't mean much at ${recStr(TA)}. I'd trade it for wins.`,`Nice to hear, but ${cn(TA)} ${tv(cn(TA),'has')} to start winning. That's all I'm focused on.`,`It means the guys around me are doing their jobs. Now we have to turn it into wins.`,`Nice to hear. Doesn't change practice on Wednesday.`]),'lead'],
    [fname(B),`${B.pos}, ${cn(TB)}`,qpick(r,[`${A.l} is having a heck of a year, no question. We've still got ${nWord(left)} weeks of football left.`,h2hRem?`We get to see ${cn(TA)} in Week ${h2hRem.wk}. That's the only vote I care about.`:`I don't campaign for trophies. Put on the tape when the season is over.`,pct(TB)>=.5?`Just keep stacking wins for ${cn(TB)}. Everything else sorts itself out.`:`I'd rather be talking about our record. We have work to do in ${TB.city}.`]),'race']];
  return mkStory({k:'race',tag:'MVP race',s:58+(newTop?8:0),h:pickS(r,H.filter(Boolean)),dek,body,rowsT:`The ladder after Week ${wkN}`,
    rows:L.map((x,i)=>({rk:i+1,pid:x.p.id,tid:x.p.tid,pos:x.p.pos,n:fname(x.p),sub:`${x.p.pos} · ${cn(T(x.p.tid))} · ${recStr(T(x.p.tid))}`,st:rowStats(x.p),mv:prevR?mvOf(x.p,i):null})),
    quotes,facts:[['Leader',A.l],['Line',awardLine(A)],['Team',recStr(TA)]],pid:A.id,act:'player',v:A.id});
}
/* ---------- rookie watch: twice a season ---------- */
function rookieStory(){
  const first=G.year===G.recStart,pool=G.players.filter(p=>p.tid!=null&&(p.rk===G.year||(first&&p.age<=23&&!(p.hist||[]).length))&&p.s.gp>=3&&p.pos!=='K'&&p.pos!=='P');
  const L=raceBoard(pool,AW_B.roy,3).sort((a,b)=>b.sc-a.sc).slice(0,5);if(L.length<3)return null;
  const r=seeded(G.year*331+G.week),A=L[0].p,TA=T(A.tid),dA=wxDrafted(A),slot=p=>{const d=wxDrafted(p);return d?d.pk:999;},wkN=G.week+1;
  const steal=L.slice(0,3).find(x=>slot(x.p)>=40),topPicks=pool.filter(p=>slot(p)<=5),bust=topPicks.filter(p=>!L.some(x=>x.p.id===p.id)).sort((a,b)=>slot(a)-slot(b))[0];
  const pk=p=>{const d=wxDrafted(p);return d?`pick ${d.pk}`:'undrafted';},line=p=>statProse(p);
  const H=[steal?`Rookie watch: the ${slot(steal.p)>=900?'undrafted':ordW(slot(steal.p))+' pick'} ${fname(steal.p)} is outplaying the first round`:'',
    `Rookie of the Year race: ${fname(A)} ${G.week<8?'sets the early pace':'pulls ahead'}`,dA&&dA.pk<=3?`${fname(A)} is living up to the No. ${dA.pk} pick`:'',`${fname(A)} leads a rookie class finding its feet`].filter(Boolean);
  const how=p=>{const d=wxDrafted(p);return !d?`undrafted, now with ${cn(T(p.tid))}`:d.t.id===p.tid?`the ${ordW(d.pk)} pick by ${cn(d.t)}`:`taken ${ordW(d.pk)} by ${cn(d.t)} and now with ${cn(T(p.tid))}`;};
  const no1=pool.find(p=>slot(p)===1),uR=pool.filter(p=>p.tid===G.user&&!L.some(x=>x.p.id===p.id)).sort((a,b)=>prod(b.pos,b.s)-prod(a.pos,a.s))[0];
  const teamNote=pct(TA)>=.6?`Even better for ${cn(TA)}: he is doing it for ${aOf(recStr(TA))} ${recStr(TA)} playoff contender, not piling up empty numbers in garbage time.`:pct(TA)<=.35?`Even on ${aOf(recStr(TA))} ${recStr(TA)} roster, ${A.l} has given ${TA.city} something real to build around.`:`With ${cn(TA)} at ${recStr(TA)}, he has stepped straight into meaningful football.`;
  const body=[['lead',`The best rookie in the league ${wkN<=8?'so far':'at this point'} is ${fname(A)}, ${how(A)}. ${A.pos==='QB'?'A rookie quarterback leading the class is rare.':DEF_POS.includes(A.pos)?'Defenders rarely lead a rookie class this early.':''} ${teamNote}`.trim()],
    ['lead',steal&&steal.p===A?`Not one of the first-rounders has been as productive.`:''],
    ['class',steal&&steal.p!==A?`The steal of the class: ${fname(steal.p)}, ${how(steal.p)}. ${slot(steal.p)>=900?'Every team passed on him.':`${slot(steal.p)-1} players went before him.`} He has ${line(steal.p)}.`:''],
    ['class',no1&&no1!==A&&!(steal&&steal.p===no1)?`The No. 1 pick, ${fname(no1)} (${no1.pos}, ${cn(T(no1.tid))}), ${L.some(x=>x.p.id===no1.id)?`is No. ${L.findIndex(x=>x.p.id===no1.id)+1} on the list with ${line(no1)}.`:no1.s.gp?(no1.pos==='OL'?`has started on the line in ${plz(no1.s.gp,'game')}, the kind of work no rookie list measures.`:`is not on the list yet: ${line(no1)} in ${plz(no1.s.gp,'game')}.`):'has not played a snap.'}`:''],
    ['class',bust&&bust!==no1?`Not every high pick is there yet. ${fname(bust)}, taken ${ordW(slot(bust))} overall, ${bust.s.gp?`has ${line(bust)} in ${plz(bust.s.gp,'game')}`:'has not played a snap'}. It is early, but ${T(bust.tid).city} is watching.`:''],
    ['class',L.some(x=>x.p.tid===G.user)?(()=>{const i=L.findIndex(x=>x.p.tid===G.user);return `${possT(T(G.user))} own ${fname(L[i].p)} is No. ${i+1} on the list.`;})():uR&&uR.s.gp?`${possT(T(G.user))} best rookie so far is ${posW(uR.pos)} ${fname(uR)}: ${line(uR)}.`:'']];
  const dek=steal&&steal.p!==A?`${fname(A)} leads. ${fname(steal.p)} (${pk(steal.p)}) is the steal.`:steal?(slot(A)>=900?`Every team passed on him. He leads the class anyway.`:`Teams drafted ${slot(A)-1} players ahead of him. He leads the class anyway.`):`${line(A)}. The rest of the class, ranked.`;
  const quotes=[[fname(A),`rookie ${A.pos}, ${cn(TA)}`,qpick(r,[slot(A)>=40?`I remember every pick before mine. I just wanted a chance to show I belonged.`:`The game sped up on me in Week 1. Now it's starting to slow down.`,`The veterans in ${TA.city} made it easy to step in and just play.`,`Rookie of the Year would be cool, sure. Winning for ${cn(TA)} matters more.`]),'lead'],
    [coachN(TA),`${cn(TA)} general manager`,qpick(r,[dA&&dA.t.id===TA.id?`You draft a player hoping he can help in Year 1. ${A.l} walked in and took over his spot on day one.`:'',`His poise is what surprised us most. He doesn't look like a rookie on film.`,dA&&dA.t.id===TA.id?`That's why you trust your board. ${fname(A)} has been everything we hoped for.`:`${A.l} walked in and took over his spot on day one. He has been everything we hoped for.`]),'lead']];
  return mkStory({k:'rookies',tag:'Rookie watch',s:46,h:pickS(r,H),dek,body,quotes,rowsT:`Top rookies after Week ${wkN}`,
    rows:L.map((x,i)=>({rk:i+1,pid:x.p.id,tid:x.p.tid,pos:x.p.pos,n:fname(x.p),sub:`${x.p.pos} · ${cn(T(x.p.tid))} · ${(()=>{const d=wxDrafted(x.p);return d?`Rd ${d.rd}, pick ${d.pk}`:'Undrafted';})()}`,st:rowStats(x.p)})),
    facts:[['Leader',A.l],['Drafted',pk(A)],['Line',awardLine(A)]],pid:A.id,act:'player',v:A.id});
}
/* ---------- clinches and eliminations ---------- */
function lockStories(add,quick){
  if(G.phase!=='regular'||G.week<7)return;let od;try{od=playoffOdds();}catch(e){return;}
  const S=G.lockSeen&&G.lockSeen.y===G.year?G.lockSeen:(G.lockSeen={y:G.year,in:{},out:{},div:{}}),first=!Object.keys(S.in).length;
  const ins=[],outs=[],divs=[];G.teams.forEach(t=>{const o=od[t.id];if(!o)return;
    if(o.div===1&&!S.div[t.id]){S.div[t.id]=1;divs.push(t);}if(o.lock==='in'&&!S.in[t.id]){S.in[t.id]=1;ins.push(t);}if(o.lock==='out'&&!S.out[t.id]){S.out[t.id]=1;outs.push(t);}});
  const left=G.sched.length-(G.week+1),r=seeded(G.year*71+G.week),pre=t=>(G.preRank||{})[t.id]||16,lastPO=t=>wxLastPO(t);
  const clinchS=(t,div)=>{const run=wxRun(t.id),gm=gmOf(t.id),lp=lastPO(t),C=cn(t),tp=wxTeamPulse(t),star=tp.core.find(p=>!out(p))||tp.core[0];
    const quotes=[[coachN(t),`${C} general manager`,qpick(r,[div?`Winning the ${CONF_S[t.conf]} ${DIV_N[t.div]} is step one. Nobody in this building is satisfied with a division banner.`:`Getting into the dance is the first goal every September. Now the real work starts.`,lp&&G.year-lp>=3?`${t.city} waited long enough for January football. Our fans earned this.`:`This locker room fought for every inch of ${recStr(t)}. We're not done.`]),'lead'],
      ...(star?[[fname(star),`${star.pos}, ${C}`,qpick(r,[`We talked about this back in training camp. Punching our ticket is just the beginning.`,`Feels good to lock it up${left?` with ${plzW(left,'week')} left`:''}, but we want the ${CUP}.`,`Everybody in that locker room bought in. That's how you play in January.`]),'next']]:[])];
    return mkStory({k:'clinch',tag:div?'Division champs':'Clinched',s:52+(first?8:0)+(t.id===G.user?20:0)+(div?4:0),tids:[t.id],act:'team',v:t.id,
      h:div?pickS(r,[`${C} ${vb(t,'clinches','clinch')} the ${CONF_S[t.conf]} ${DIV_N[t.div]}`,`${C} ${vb(t,'wraps','wrap')} up the ${CONF_S[t.conf]} ${DIV_N[t.div]} ${left>0?`with ${plzW(left,'week')} to spare`:'on the final weekend'}`,`Division champion${vb(t,'','s')}: ${C}`])
        :first?pickS(r,[`${C} ${vb(t,'is','are')} the first team into the playoffs`,`First in: ${C} ${vb(t,'clinches','clinch')} a playoff spot`]):pickS(r,[`${C} ${vb(t,'is','are')} in`,`${C} ${vb(t,'punches','punch')} a playoff ticket`]),
      dek:`${recStr(t)}${left?` with ${plzW(left,'game')} left`:''}. ${lp==null?(lgAge()>=1?`It is ${wnPoss(C)} first playoff trip in the league's history.`:first?'The first playoff berth of the season.':''):lp>=G.year-1?'Back again.':`The first playoff trip since ${lp}.`}`,
      body:[['lead',(()=>{const z=wxRes(t.id).slice(-1)[0];if(!z)return '';const o=T(z.opp),hm=z.g.h===t.id;return z.w?pickS(r,[`${cap1(aOf(z.pf))} ${z.pf}–${z.pa} win ${hm?'over':'at'} ${cn(o)} sealed it.`,`It was sealed ${hm?'at home':'on the road'} with ${aOf(z.pf)} ${z.pf}–${z.pa} win ${hm?'over':'at'} ${cn(o)}.`]):`It came in a week ${C} lost, ${z.pa}–${z.pf} to ${cn(o)}. Other results did the work.`;})()],
        ['lead',run&&run.w&&run.n>=3?`${C} ${vb(t,'has','have')} won ${nWord(run.n)} straight to get here.`:''],
        ['road',tp.missing.length?`They got there without ${posW(tp.missing[0].pos)} ${fname(tp.missing[0])}, who remains ${tp.missing[0].inj&&tp.missing[0].inj.wks>0?`sidelined with ${an(tp.missing[0].inj.t)}`:'out on suspension'}.`:''],
        ['road',pre(t)>=14?`Nobody saw this coming in September: ${C} started the year ${ordW(pre(t))} in the power rankings.`:pre(t)<=4?`The preseason projections had ${C} near the top, and ${C} ${vb(t,'has','have')} played like it.`:''],
        ['road',gm?(tenure(t)<=1?`In his first season, general manager ${gmName(gm)} has a playoff team.`:`General manager ${gmName(gm)} is in his ${ordW(tenure(t))} season in charge.`):''],
        ['next',left?(()=>{const cf=seedOrder(t.conf),i=cf.indexOf(t),gb=(a,b)=>((a.w-b.w)+(b.l-a.l))/2,gs=v=>v===.5?'half a game':`${v%1?v:nWord(v)} game${v===1?'':'s'}`;
          if(i===0){const n2=cf[1],d=gb(t,n2);return d>0?`${C} ${vb(t,'holds','hold')} the ${possN(CONF_S[t.conf])} top seed, ${gs(d)} clear of ${cn(n2)}. The bye is ${d>=2?'close to locked up':'still up for grabs'}.`:`${C} and ${cn(n2)} are level at the top of the ${CONF_S[t.conf]}, with the bye on the line.`;}
          const d=gb(cf[0],t),at=`What is left is seeding: ${C} ${vb(t,'is','are')} ${ordW(i+1)} in the ${CONF_S[t.conf]}`;
          if(i>=4)return d<0?`${at}, holding a wild card for now. ${C} ${vb(t,'has','have')} a better record than ${cn(cf[0])}, but the top seeds go to division winners.`:`${at}, holding a wild card for now.`;
          return `${at}, ${d>0?`${gs(d)} behind ${cn(cf[0])} for the top seed and the bye`:`level with ${cn(cf[0])} on record but behind on tiebreakers for the top seed`}.`;})():'']],
      quotes,facts:[['Record',recStr(t)],['Games left',left],['Preseason rank',ordn(pre(t))]]});};
  const elimS=t=>{const C=cn(t),lh=wxLastSeason(t),gm=gmOf(t.id),tp=wxTeamPulse(t),star=tp.core.find(p=>!out(p))||tp.core[0];
    const draftSlot=G.teams.filter(q=>pct(q)<pct(t)||(pct(q)===pct(t)&&(q.pf-q.pa)<(t.pf-t.pa))).length+1;
    const quotes=[[coachN(t),`${C} general manager`,qpick(r,[pre(t)<=8?`This is nowhere near the standard we set in ${t.city}. Every part of this operation goes under review.`:`Being out of it this early hurts. Now we find out who fights when nothing is on the table.`,`The record is what it is. We owe ${t.city} honest answers and a better roster next spring.`]),'next'],
      ...(star?[[fname(star),`${star.pos}, ${C}`,qpick(r,[`Nobody comes into a season expecting ${recStr(t)}. You still go out and put good tape on the field.`,`It stings. You play for the guys next to you the rest of the way.`]),'road']]:[])];
    return mkStory({k:'clinch',tag:'Eliminated',s:44+(t.id===G.user?20:0)+(pre(t)<=6?8:0),tids:[t.id],act:'team',v:t.id,
      h:pickS(r,[`${C} ${vb(t,'is','are')} eliminated`,`It is over for ${C}`,pre(t)<=6?`Preseason No. ${pre(t)} ${C} will not make the playoffs`:`${wnPoss(C)} playoff hopes are gone`]),
      dek:`${recStr(t)}, mathematically out${left?` with ${plz(left,'game')} still to play`:''}.${pre(t)<=8?` The preseason rankings had ${vb(t,'it','them')} ${ordW(pre(t))}.`:''}`,
      body:[['lead',`${C} ${vb(t,'was','were')} eliminated from playoff contention this week at ${recStr(t)}.`],
        ['road',lh&&lh.seed?`A year ago ${C} went ${lh.w}–${lh.l} and made the playoffs. The fall has been steep.`:lh?`It follows ${aOf(lh.w)} ${lh.w}–${lh.l} season a year ago.`:''],
        ['road',tp.missing.length?`${tp.missing[0].inj&&tp.missing[0].inj.wks>0?'Health':'Availability'} played a part: ${posW(tp.missing[0].pos)} ${fname(tp.missing[0])} has been ${tp.missing[0].inj&&tp.missing[0].inj.wks>0?`out with ${an(tp.missing[0].inj.t)}`:'suspended'}, and the roster never absorbed the loss.`:''],
        ['road',`The offense ranks ${ordW(wxPtsRank(t))} in scoring; the defense ${ordW(wxPtsRank(t,true))} in points allowed.`],
        ['next',draftSlot<=8?`The lone silver lining: if the season ended today, ${C} would pick ${ordW(draftSlot)} overall in the ${G.year+1} draft${tp.r1===0?` — except that first-round pick belongs to someone else`:''}.`:''],
        ['next',t.id===G.user?'':gm?`The questions now turn to general manager ${gmName(gm)}${tenure(t)<=1?', though he is only in his first year':''}.`:''],
        ['next',left?(t.id===G.user?`The rest of the schedule is yours to use: find out who belongs on the next good ${t.name} team.`:`The rest of the schedule is about evaluation: who is part of the next good ${t.name} team, and who is not.`):'']],
      quotes,facts:[['Record',recStr(t)],['Preseason rank',ordn(pre(t))],['Games left',left]]});};
  /* one full story a week (the biggest), the rest go in the notebook */
  const C=[...divs.map(t=>({s:60+(t.id===G.user?30:0),f:()=>clinchS(t,1),n:{kick:'Clinched',t:`${cn(t)} ${vb(t,'clinches','clinch')} the ${CONF_S[t.conf]} ${DIV_N[t.div]} at ${recStr(t)}.`,o:{tid:t.id,act:'team',v:t.id}}})),
    ...ins.filter(t=>!divs.includes(t)).map((t,i)=>({s:(first&&i===0?56:40)+(t.id===G.user?30:0),f:()=>clinchS(t,0),n:{kick:'Clinched',t:`${cn(t)} ${vb(t,'clinches','clinch')} a playoff spot at ${recStr(t)}.`,o:{tid:t.id,act:'team',v:t.id}}})),
    ...outs.map(t=>({s:(pre(t)<=8||(wxLastSeason(t)||{}).seed?46:20)+(t.id===G.user?30:0),f:()=>elimS(t),n:{kick:'Eliminated',t:`${cn(t)} ${vb(t,'is','are')} eliminated at ${recStr(t)}.`,o:{tid:t.id,act:'team',v:t.id}}}))].sort((a,b)=>b.s-a.s);
  const full=C[0]&&C[0].s>=40;if(full)try{add(C[0].f());}catch(e){console.error(e);}
  if(quick)C.slice(full?1:0,(full?1:0)+3).forEach(x=>quick.push(x.n.t));
}
/* ---------- career milestones big enough for a story ---------- */
function mileStory(m){const p=m.p,t=T(p.tid),r=seeded(p.id*7+m.T),lab=MILE_LAB[m.k],C=cn(t),N=fname(p);
  const yrs=p.org&&p.org.y?G.year-p.org.y+1:(p.hist||[]).length+1,lgYrs=(p.hist||[]).filter(h=>h.y<G.year).length+1;   /* lgYrs: the seasons his career numbers actually cover (the record books start in recStart) */
  /* retired players leave G.players, so the all-time list also reads the archived legends (as retireStory and the record book do) */
  const ids=new Set(G.players.map(q=>q.id)),all=G.players.map(q=>({q,v:careerOf(q,m.k)})).concat((G.legends||[]).filter(l=>!ids.has(l.pid)).map(l=>({q:{id:l.pid,pos:l.pos,ret:1,tid:null},n:l.n,v:(l.car&&l.car[m.k])||0}))).filter(o=>o.v>0).sort((a,b)=>b.v-a.v);
  const ahead=all.filter(o=>o.q.id!==p.id&&o.v>m.now).length,act=all.filter(o=>o.q.id!==p.id&&!o.q.ret&&o.q.tid!=null&&o.v>m.now).length,me=all.findIndex(o=>o.q.id===p.id),top=all.slice(0,5);if(me>=5)top.push(all[me]);
  const fmt=v=>(m.k==='sk'?v:Math.round(v)).toLocaleString(),per=Math.round(m.now/Math.max(1,lgYrs));
  const gStat=(m.g&&m.g.box)?((m.g.box.find(b=>b[0]===p.id)||[])[2]||{})[m.k]||0:0,was=m.now-gStat;
  const op=m.g?T(m.g.h===t.id?m.g.a:m.g.h):null,won=m.g?m.g.w===t.id:null,passed=wxPassedLegend(p,m.k,was,m.now);
  return mkStory({k:'mile',tag:'Milestone',s:50+(p.tid===G.user?15:0),pid:p.id,tids:[t.id],act:'player',v:p.id,gid:m.g.id,
    h:pickS(r,[`${N} reaches ${m.T.toLocaleString()} ${lab}`,`${m.T.toLocaleString()}: ${N} joins a short list`,`${N} passes ${m.T.toLocaleString()} ${lab.replace('career ','')} for his career`]),
    dek:`${ahead===0?`The most in league history, and he is still adding to it.`:ahead<=5?`Only ${nWord(ahead)} player${ahead===1?' has':'s have'} ever had more.`:`He did it in his ${ordW(yrs)} season.`}`,
    body:[['lead',`${N} of ${C} went over ${m.T.toLocaleString()} ${lab}${op?` in ${won?`${aOf(m.g.w===m.g.h?m.g.hs:m.g.as)} ${Math.max(m.g.hs,m.g.as)}–${Math.min(m.g.hs,m.g.as)} win over`:`a ${Math.max(m.g.hs,m.g.as)}–${Math.min(m.g.hs,m.g.as)} loss to`} ${cn(op)}`:' this week'} and now has ${fmt(m.now)}.`],
      ['lead',passed?`He passed ${passed.n} (${fmt(passed.v)}) on the all-time leaderboard along the way.`:''],
      ['list',ahead===0?`That works out to about ${fmt(per)} a season over ${nWord(lgYrs)} season${lgYrs===1?'':'s'}.`:`He trails ${nWord(ahead)} player${ahead===1?'':'s'} on the all-time list${act===0&&ahead>0?(ahead===1?', who has retired':', none of them still active'):act===ahead?(ahead===1?', and he is still playing':ahead===2?', both still playing':`, all ${nWord(act)} still playing`):act?`, ${nWord(act)} of them still playing`:''}.`],
      ['car',`He is ${p.age}, in his ${ordW(yrs)} season since he ${p.org&&p.org.t==='u'?'signed as an undrafted free agent':'was drafted'}.`],['car',p.age>=32?`At this stage, every number he adds goes on the Hall of Fame case.`:`At ${p.age}, there is a lot more to come.`]],
    quotes:[[N,`${p.pos}, ${C}`,qpick(r,[`I'll appreciate it when I'm done. Right now I want the next one${won?', and I am glad it came in a win':''}.`,`That's a lot of people blocking, catching and believing in me in ${t.city}.`,`My dad's going to frame that game ball.`,`Cool number. Bigger goals for ${C}.`,`You don't think about it until somebody tells you. Then you think about how fast it went.`]),'lead'],
      [coachN(t),`${C} general manager`,qpick(r,[`You don't stumble into ${m.T.toLocaleString()} ${lab.replace('career ','')}. ${p.l} brings it every single Sunday.`,`We're watching a special career unfold right here in ${t.city}.`,`Every young guy in our locker room should study how ${p.l} prepares.`]),'car']],
    rowsT:`All-time ${MILE_LAB[m.k].replace('career ','')}`,rows:top.map(o=>({rk:all.indexOf(o)+1,pid:o.q.id,tid:o.q.tid!=null?o.q.tid:null,pos:o.q.pos,n:o.n||fname(o.q),sub:`${o.q.pos} · ${o.q.ret?'Retired':o.q.tid!=null?cn(T(o.q.tid)):'Free agent'}`,st:[[fmt(o.v),'Career']]})),
    facts:[['Career',fmt(m.now)],['All-time rank',ordn(ahead+1)],['Season',ordn(yrs)]]});}
/* the week's league-wide features, after the game stories */
function wireWeekly(add,games,quick){
  if(G.phase!=='regular')return;const wk=G.week+1;
  if(wk===5||wk===9||wk===13)try{const s=raceStory();if(s)add(s);}catch(e){console.error(e);}
  if(wk===6||wk===11)try{const s=rookieStory();if(s)add(s);}catch(e){console.error(e);}
  try{lockStories(add,quick);}catch(e){console.error(e);}
  try{const m=wkMilestones(games||[]).find(x=>x.big);if(m)add(mileStory(m));}catch(e){console.error(e);}
}

/* ---------- offseason ---------- */
function retireStory(p){
  const r=seeded(p.id*71+G.year),car=p.car||{},H=p.hist||[],yrs=Math.max(H.length,car.seasons||0),o=hofOdds(p),aw=wxAwards(p),awL=Object.entries(aw).sort((a,b)=>(AWP[b[0]]||0)-(AWP[a[0]]||0)).map(([k,n])=>`${n>1?n+'× ':''}${AWARD_SHORT[k]}`);
  const dr=wxDrafted(p),org=p.org||{},teams=[];H.forEach(h=>(h.tm&&h.tm!=='MUL'?h.tm.split('/'):[h.t]).forEach(ab=>{const t=wxT(ab);if(!t)return;const e=teams.find(x=>x.t===t);if(e){e.n++;e.y1=h.y;}else teams.push({t,n:1,y0:h.y,y1:h.y});}));
  /* his stats line belongs to the season just played: in the offseason that is last year, which the record books have already filed */
  const sy=['regular','playoffs','done'].includes(G.phase)?G.year:G.year-1,cur=p.s&&p.s.gp&&!H.some(h=>h.y===sy);if(cur&&p.tid!=null&&G.teams[p.tid]){const t0=T(p.tid),e=teams.find(x=>x.t===t0);if(e){e.n++;e.y1=sy;}else teams.push({t:t0,n:1,y0:sy,y1:sy});}
  const preLeague=(dr&&dr.y<(G.recStart||G.year))||(p.rk&&p.rk<(G.recStart||G.year));
  if(dr&&!teams.some(x=>x.t===dr.t))teams.unshift({t:dr.t,n:0,y0:dr.y,y1:dr.y,pre:1});
  const main=teams.slice().sort((a,b)=>b.n-a.n)[0],t=main?main.t:(G.teams.find(x=>x.abbr===(car.last||''))||null);
  const y0=p.rk||(dr?dr.y:null)||(H[0]?H[0].y:sy),y1=cur?sy:H.length?H[H.length-1].y:sy,yrs2=Math.max(yrs,y1-y0+1);
  const pk=H.length?H.reduce((m,h)=>h.o>m.o?h:m,H[0]):{o:p.ovr,y:y1},rings=H.filter(h=>h.ch).length,st=perfLine(car,p.pos);
  const statK=p.pos==='QB'?'pY':p.pos==='RB'?'rY':(p.pos==='WR'||p.pos==='TE')?'cY':(p.pos==='DL'||p.pos==='LB')?'sk':(p.pos==='CB'||p.pos==='S')?'dI':null;
  const myV=statK?careerOf(p,statK):0;
  const allRank=statK&&myV>0?1+G.players.filter(q=>q.id!==p.id&&careerOf(q,statK)>myV).length+(G.legends||[]).filter(l=>l.pid!==p.id&&((l.car&&l.car[statK])||0)>myV).length:999;
  const exp=dr?(dr.rd===1?(pk.o>=88?'above':pk.o>=78?'met':'below'):dr.rd<=3?(pk.o>=85?'above':pk.o>=72?'met':'below'):(pk.o>=80?'above':'met')):(pk.o>=78?'above':'met');
  const L=p.l,F=[];
  F.push({s:40,o:1,t:dr?pickS(r,[`${cn(dr.t)} took him in the ${ordW(dr.rd)} round of the ${dr.y} draft, ${ordW(dr.pk)} overall.`,`It started on draft night ${dr.y}, when ${cn(dr.t)} called his name with the ${ordW(dr.pk)} pick.`]):org.t==='u'?`Nobody drafted him. He signed as an undrafted free agent${org.y?` in ${org.y}`:''} and had to fight for a roster spot.`:`He was already in the league when the record books opened in ${G.recStart}.`});
  F.push({s:38,o:2,t:exp==='above'&&dr&&dr.rd===1?pickS(r,[`He was everything ${aOf(ordW(dr.pk))} ${ordW(dr.pk)} overall pick is supposed to be, peaking at ${pk.o} overall in ${pk.y}.`,`He lived up to every bit of the draft-night hype, topping out at ${pk.o} in ${pk.y}.`]):exp==='above'?pickS(r,[`He became far more than anyone projected${dr?` for ${aOf(ordW(dr.rd))} ${ordW(dr.rd)}-round pick`:''}, peaking at ${pk.o} overall in ${pk.y}.`,`Few players have outperformed their draft slot like he did. He topped out at ${pk.o} overall in ${pk.y}.`]):exp==='below'?pickS(r,[`He never quite became the player ${dr?cn(dr.t):'teams'} hoped for when they drafted him that high. His best rating was ${pk.o}, in ${pk.y}.`,`For ${aOf(ordW(dr.rd))} ${ordW(dr.rd)}-round pick, the career fell short of the projections. He peaked at ${pk.o} in ${pk.y}.`]):pickS(r,[`He was what ${dr?cn(dr.t):'his teams'} hoped for: a reliable pro who peaked at ${pk.o} overall in ${pk.y}.`,`He delivered on the promise, peaking at ${pk.o} overall in ${pk.y}.`])});
  if(teams.length===1&&!preLeague)F.push({s:30,o:3,t:pickS(r,[`He spent his entire career in ${teams[0].t.city}, ${nWord(teams[0].n)} season${teams[0].n===1?'':'s'}, which almost nobody does anymore.`,`One team, start to finish: ${cn(teams[0].t)}, ${teams[0].y0}–${teams[0].y1}.`])});
  else if(teams.length>1)F.push({s:28,o:3,t:`His career took him through ${teams.map(x=>`${x.t.city}${x.pre?'':` (${x.y0===x.y1?x.y0:x.y0+'–'+x.y1})`}`).join(', ').replace(/, ([^,]*)$/,' and $1')}.${main&&main.n>=4?` ${main.t.city} is where he made his name.`:''}`});
  const lastLine=(()=>{const h=H.filter(h=>h.s&&h.s.gp).slice(-1)[0];return h?perfLine(h.s,p.pos):cur?perfLine(p.s,p.pos):'';})(),oneSeason=H.filter(h=>h.s&&h.s.gp).length+(cur?1:0)<=1;
  if(st&&!(oneSeason&&st===lastLine))F.push({s:26,o:4,t:preLeague?`Since the league's record books opened in ${G.recStart}, he posted ${st}.`:`He finishes with ${st}.`});
  if(allRank<=10&&statK&&MILE_LAB[statK])F.push({s:35,o:5,t:`He walks away ${ordW(allRank)} on the league's all-time list in ${MILE_LAB[statK].replace('career ','')}.`});
  if(awL.length)F.push({s:32,o:6,t:pickS(r,[`The trophy case: ${awL.join(', ')}.`,`He collected ${awL.join(', ')} along the way.`])});
  if(rings)F.push({s:34,o:7,t:rings>1?`He won ${nWord(rings)} ${CUP}s.`:`He got his ring, winning the ${CUP} in ${H.find(h=>h.ch).y}.`});
  else if(yrs>=8)F.push({s:16,o:7,t:`The one thing missing is a ring. He never won the ${CUP}.`});
  F.push({s:20,o:9,t:o>=.85?pickS(r,[`Voters will not need long. He is a near-lock for the Hall of Fame.`,`Clear a spot in the Hall of Fame.`]):o>=.4?pickS(r,[`His Hall of Fame case is real but not automatic.`,`Expect a real Hall of Fame debate.`]):pickS(r,[`He will not be a Hall of Famer, but he will be remembered in ${t?t.city:'the league'}.`,`Not every great career ends with a bust in the Hall. This one was still worth celebrating.`])});
  /* the six strongest facts, told in the order a career runs: the draft, the peak, the stops, the numbers, the honors, the verdict */
  const facts=F.filter(f=>f&&f.t).map(f=>({...f,z:f.s+r()*12})).sort((a,b)=>b.z-a.z).slice(0,6).sort((a,b)=>a.o-b.o).map(f=>[f.o<=3?'car':f.o<=5?'num':'legacy',f.t]);
  const head=exp==='above'&&!dr?`From undrafted to ${pk.o} overall: ${fname(p)} retires`:rings&&teams.length===1?`${cn(teams[0].t)} lifer ${fname(p)} calls it a career`:o>=.85?pickS(r,[`${fname(p)}, a sure Hall of Famer, retires`,`A legend walks away: ${fname(p)} retires`]):pickS(r,[`${fname(p)} retires after ${plz(yrs2,'season')}`,`${p.pos} ${fname(p)} calls it a career at ${p.age}`,`${fname(p)} hangs it up`]);
  return mkStory({k:'retire',tag:'Retirement',s:40+(pk.o-78)+o*30+awL.length*4+rings*3,h:head,dek:`${o>=.85?'A first-ballot Hall of Famer walks away.':o>=.4?'Is he a Hall of Famer? The debate starts now.':exp==='above'?(dr&&dr.rd===1?'A career that lived up to the billing, in review.':'A career nobody saw coming, in review.'):exp==='below'?'A career that never quite matched the hype, in review.':'A look back at a career well played.'}`,
    body:[['lead',`${capF(posW(p.pos))} ${fname(p)} announced his retirement at ${p.age}, ending a career that ran from ${y0} to ${y1}.`],...facts],
    quotes:[[fname(p),`retiring ${p.pos}`,qpick(r,[...QB.retireP,`I gave this game everything I had. It gave me even more.`,`My body told me before my heart did. It's time.`,t?`To the fans in ${t.city}: thank you. Every Sunday in front of you was a gift.`:`To the fans: thank you. Every Sunday was a gift.`,dr?`I'll never forget the phone call from ${dr.t.city} on draft night.`:`Nobody drafted me. I'm proud of every single snap.`,rings?`Holding that ${CUP} trophy is the moment I'll keep forever.`:`I wish I'd brought home a ring. I gave it everything trying.`]),'lead'],...(t?[[coachN(t),`${cn(t)} general manager`,qpick(r,[...QB.retireGM,`You don't replace a guy like ${L}. You just try to honor how he played.`,`${L} set the standard in our building in ${t.city}.`,`Every young player we bring in hears about ${L}.`]),'legacy']]:[])],
    facts:[['Seasons',yrs2],['Peak OVR',pk.o],['Drafted',dr?`R${dr.rd} #${dr.pk}`:'Undrafted'],['HOF odds',o>=1?'Inducted':Math.round(o*100)+'%']],pid:p.id,rp:{...p,r:null,moP:null,dev:null,neg:null,ret:1},tids:t?[t.id]:null});
}
function signStory(e,p){
  const t=T(e.tid),r=seeded(p.id*43+G.year),need=teamNeeds(t.id).slice(0,4).some(n=>n.pos===p.pos);
  const prev=roster(t.id).filter(q=>q.pos===p.pos&&q.id!==p.id).sort((a,b)=>b.ovr-a.ovr)[0],rk=powerRank().map(x=>x.id).indexOf(t.id)+1,last=(t.hist||[]).slice(-1)[0];
  const fitLine=need&&prev?`${p.pos} was a soft spot. ${fname(prev)} (${prev.ovr} OVR) ${prev.ovr<p.ovr-6?'held the job last year, and the upgrade is significant':'now becomes valuable depth'}.`
    :prev&&prev.ovr>=p.ovr-3?`${cn(t)} already had ${fname(prev)} (${prev.ovr} OVR), so expect a ${pickS(r,['real position battle in camp','rotation that keeps both fresh','tough call for the front office'])}.`
    :rk<=10?lpick(r,[`It is a luxury addition for a roster that is already among the league's best.`,`${cn(t)} did not need him to contend. Now ${cn(t)} ${vb(t,'has','have')} him anyway.`,`The rich get richer: a top-ten roster just added another starter.`])
    :lpick(r,[`It is the kind of talent ${cn(t)} ${tv(cn(t),'has')} been missing.`,e.amt>=10?`${cn(t)} needed star power, and paid for it.`:'',e.amt>=10?`For a team outside the top ten, it is a statement of intent.`:'',`It signals that ${cn(t)} ${vb(t,'expects','expect')} to compete now.`,`${cn(t)} ${vb(t,'is','are')} not waiting around for the draft to fix things.`]);
  const payRk=G.players.filter(q=>q.tid!=null&&q.pos===p.pos&&q.id!==p.id&&q.salary>e.amt).length+1;
  const money1=e.amt>=10&&payRk===1?pickS(r,[`No ${({QB:'quarterback',RB:'running back',WR:'receiver',TE:'tight end',OL:'offensive lineman',DL:'defensive lineman',LB:'linebacker',CB:'cornerback',S:'safety',K:'kicker',P:'punter'})[p.pos]||p.pos} in the league is paid more`,`It is a market-setting number for ${posWs(p.pos)}`]):e.amt>=10&&payRk<=5?pickS(r,[`That makes him the ${ordW(payRk)}-highest-paid ${posW(p.pos)} in the league`,`Only ${nWord(payRk-1)} ${payRk===2?posW(p.pos)+' makes':posWs(p.pos)+' make'} more`]):e.amt>=20?lpick(r,[`It is one of the richest deals of the offseason`,`Few players will be paid more this year`])
    :e.amt>=10?lpick(r,[`The price was steep but fair for a player of his caliber`,`It is real money for a real starter`,`${cn(t)} paid market rate, no more`,`Not cheap, but not an overpay either`,`It is a fair number for what he brings`])
    :lpick(r,[`It is a bargain for ${aRated(p.ovr)} player`,`At that price, the risk is small`,`${cn(t)} got him for less than many expected`,`For ${aRated(p.ovr)} player, that is good value`]);
  /* a kicker or punter is never a team's 'statement signing' */
  const ctx=p.pos==='K'||p.pos==='P'?(last?`after going ${last.w}–${last.l}, ${cn(t)} wanted a steadier ${p.pos==='P'?'punting':'kicking'} game`:`${cn(t)} wanted a reliable specialist`):last?(last.w>=10?`coming off ${aOf(last.w)} ${last.w}–${last.l} season, ${cn(t)} ${tv(cn(t),'is')} loading up for another run`:last.w<=5?`after ${aOf(last.w)} ${last.w}–${last.l} season, ${cn(t)} needed a statement signing`:`after going ${last.w}–${last.l}, ${cn(t)} ${tv(cn(t),'is')} trying to get over the hump`):`${cn(t)} wanted a difference-maker`;
  const pastA=wxPast(p,true),past=pastA.filter(x=>x.t.id!==t.id),dr=wxDrafted(p),back=pastA.find(x=>x.t.id===t.id&&x.n>0),drHere=dr&&dr.t.id===t.id&&!!back,lastT=past[0],ttl=wxTitle(p),pay=roster(t.id).filter(q=>q.id!==p.id).sort((a,b)=>b.salary-a.salary)[0];
  const divPoach=!!(lastT&&lastT.t.id!==t.id&&lastT.t.conf===t.conf&&lastT.t.div===t.div),roomLeft=capRoom(t.id);
  const F=[];
  if(drHere)F.push({s:50,t:pickS(r,[`It is a homecoming: ${cn(t)} drafted him in the ${ordW(dr.rd)} round back in ${dr.y}${back&&back.n?`, and he spent ${nWord(back.n)} season${back.n===1?'':'s'} there before leaving`:''}.`,`He is going back where it started. ${cn(t)} took him ${ordW(dr.pk)} overall in ${dr.y}.`])});
  else if(back)F.push({s:46,t:pickS(r,[`It is a reunion: he played ${nWord(back.n)} season${back.n===1?'':'s'} in ${t.city}${back.last?`, most recently in ${back.last}`:''}.`,`He knows the building. ${p.l} spent ${nWord(back.n)} season${back.n===1?'':'s'} with ${cn(t)} before moving on.`])});
  else if(divPoach)F.push({s:48,t:`He does not even leave the ${CONF_S[t.conf]} ${DIV_N[t.div]}: ${cn(t)} poached him straight off division rival ${cn(lastT.t)}, meaning he will see his old locker room twice a year.`});
  const oldBid=lastT&&(e.offers||[]).filter(o=>o.tid!==t.id).sort((a,b)=>b.amt-a.amt).slice(0,2).some(o=>o.tid===lastT.t.id);
  if(lastT&&lastT.t.id!==t.id&&!oldBid&&!divPoach)F.push({s:22,t:`He ${lastT.last>=G.year-1?'played last season':`last played`} for ${cn(lastT.t)}${dr&&dr.t.id!==t.id&&dr.t.id!==lastT.t.id?`, after being drafted by ${cn(dr.t)} in ${dr.y}`:''}.`});
  if(ttl)F.push({s:24,g:'fit',t:`${cn(t)} ${tv(cn(t),'gets')} ${aOf(ttl)} ${ttl}.`});
  if(pay&&e.amt>pay.salary+.5)F.push({s:18,g:'fit',t:`At ${moneyW(e.amt)}, he immediately becomes the highest-paid player on the roster.`});
  if(past.length>=3)F.push({s:14,t:`It is his ${ordW(past.length+1)} team.`});
  /* why this team, and why not the others who bid */
  const riv=(e.offers||[]).filter(o=>o.tid!==t.id).map(o=>({...o,t:T(o.tid)})).sort((a,b)=>b.amt-a.amt),sm=strengthMap(),best=riv[0];
  const startAt=tid=>{const at=roster(tid).filter(q=>q.pos===p.pos&&q.id!==p.id).sort((a,b)=>b.ovr-a.ovr);return at[POS[p.pos].start-1]||null;};
  if(riv.length){const top=riv.slice(0,2);
    const why=best&&e.amt>=best.amt+.5?`The money decided it: ${cn(t)} offered ${moneyW(e.amt-best.amt)} a year more than anyone else`:(sm[t.id]||0)>(sm[best.tid]||0)+.08?(best.amt>e.amt+.5?`He left money on the table to join a better roster: ${cn(best.t)} offered ${moneyW(best.amt)} a year${last&&last.w>=9?`, but ${cn(t)} went ${last.w}–${last.l} last season`:`, but ${cn(t)} ${tv(cn(t),'is')} the stronger team on paper`}`:`${pickS(r,['The offers were close, so he picked the stronger roster','With the money roughly even, the roster made the difference','Money was a wash; he chose the better team','The deciding factor was not the money but the roster'])}${last&&last.w>=9?`: ${cn(t)} went ${last.w}–${last.l} last season`:''}`):back?`Familiarity won out over a bigger offer from ${cn(best.t)}`:e.yrs>best.yrs?`Security sealed it: ${cn(t)} gave him ${nWord(e.yrs)} years, more than ${cn(best.t)} would`:`It came down to role: ${cn(t)} ${tv(cn(t),'sees')} him as an immediate starter`;
    F.push({s:44,t:`${why}.`});
    const not=top.map(o=>{const st=startAt(o.tid),nm=lastT&&o.tid===lastT.t.id?`${cn(o.t)}, his old team,`:cn(o.t);return o.amt>e.amt+.5?(o===best&&/left money on the table/.test(why)?`${nm} was the high bidder and still lost out`:`${nm} offered ${o===best?'the most':'more'} (${moneyW(o.amt)} a year) and still lost out`):o.amt<e.amt-.5?`${nm} (${moneyW(o.amt)} a year) came in short`:st&&st.ovr>=p.ovr-2?`${nm} already had ${fname(st)} (${st.ovr}) at ${p.pos}`:(sm[o.tid]||0)<.4?`${nm} could not sell him on winning`:`${nm} made a run but never closed`;});
    /* two rivals with the same reason read as one clause: "Boston and Seattle could not sell him on winning" */
    const notM=not.length===2&&not[0].slice(cn(top[0].t).length)===not[1].slice(cn(top[1].t).length)?[`${cn(top[0].t)} and ${cn(top[1].t)}${not[0].slice(cn(top[0].t).length)}`]:not;
    const more=riv.length-top.length;F.push({s:40,t:`${cap1(nWord(riv.length))} other team${riv.length===1?'':'s'} bid. ${notM.join('; ')}${more?`; ${more===1?'one more':nWord(more)+' others'} never got close`:''}.`});}
  const wf=wxPick(r,F,4);
  /* headlines and summaries built from what is actually true about this signing */
  const N=fname(p),C=cn(t),yrsW=`${nWord(e.yrs)} year${e.yrs===1?'':'s'}`,tot=moneyW(e.amt*e.yrs),posTop=G.players.filter(q=>q.tid!=null&&q.pos===p.pos&&q.id!==p.id).every(q=>q.salary<=e.amt);
  const H=drHere||back?[`${N} returns to ${C}`,`Back home: ${N} signs with ${C}`,`${C} ${vb(t,'brings','bring')} back ${N}`,`${N} goes back to ${t.city}`]
    :[divPoach?`${C} ${vb(t,'steals','steal')} ${p.pos} ${N} from rival ${cn(lastT.t)}`:'',e.amt>=18?`${N} cashes in with ${C}`:'',e.amt>=18?`${C} ${vb(t,'hands','hand')} ${N} ${moneyW(e.amt)} a year`:'',posTop&&e.amt>=10?`${N} becomes the league's highest-paid ${p.pos}`:'',
      rk&&rk<=8?`Contender ${C} ${vb(t,'adds','add')} ${N}`:'',rk>=24?`${C} ${vb(t,'bets','bet')} big on ${N}`:'',need?`${C} ${vb(t,'fills','fill')} its ${p.pos} hole with ${N}`:'',
      riv.length>=2?`${N} picks ${C} over ${nWord(riv.length)} other suitors`:'',best?`${N} spurns ${cn(best.t)}, signs with ${C}`:'',
      p.age<=26?`${C} ${vb(t,'locks','lock')} up ${p.age}-year-old ${p.pos} ${N}`:'',p.age>=31?`Veteran ${p.pos} ${N} heads to ${t.city}`:'',p.ovr>=88?`Star ${p.pos} ${N} is headed to ${t.city}`:'',ttl?`${C} ${vb(t,'gets','get')} ${aOf(ttl)} ${ttl} in ${N}`:'',
      `${N} signs with ${C}`,`${C} ${vb(t,'lands','land')} ${p.pos} ${N}`,`${N} picks ${C}`,`${t.city}-bound: ${N} agrees to terms`].filter(Boolean);
  const Dk=drHere||back?[`A return to ${t.city}. ${moneyW(e.amt)} a year for ${yrsW}.`,`${yrsW.charAt(0).toUpperCase()+yrsW.slice(1)}, ${moneyW(e.amt)} a year, and a familiar locker room.`]
    :[divPoach?`Straight across the ${CONF_S[t.conf]} ${DIV_N[t.div]} from ${cn(lastT.t)} for ${moneyW(e.amt)} a year.`:'',`${moneyW(e.amt)} a year for ${yrsW}${last?`, for a team that went ${last.w}–${last.l}`:''}.`,`${cap1(aOf(e.yrs))} ${numW(e.yrs)}-year deal worth ${tot} in all.`,
      riv.length?`He had ${nWord(riv.length+1)} offers. He took the one from ${t.city}.`:'',need?`${C} had a hole at ${posW(p.pos)}. Not anymore.`:'',
      p.age<=26?`At ${p.age}, his best football should be ahead of him.`:'',p.age>=31?`He is ${p.age}, so ${C} ${vb(t,'is','are')} paying for the here and now.`:'',
      e.amt>=18?`One of the biggest contracts of the offseason: ${moneyW(e.amt)} a year.`:e.amt<6&&p.ovr>=80?`${cap1(aRated(p.ovr))} ${posW(p.pos)} for ${moneyW(e.amt)} a year looks like a bargain.`:''].filter(Boolean);
  const lead=pickS(r,[`${C} landed ${posW(p.pos)} ${N}. ${money1}.`,`${N} has a new home. ${money1}.`,`${C} got ${possN(N)} signature. ${money1}.`]);
  const capLine=roomLeft<3?`The deal leaves ${C} with just ${moneyW(Math.max(0,roomLeft))} in cap space, signaling that the heavy lifting is done.`:roomLeft>=18?`Even after the deal, ${C} still ${vb(t,'has','have')} ${moneyW(roomLeft)} in cap room left to work with.`:'';
  return mkStory({k:'sign',tag:'Signing',s:44+(p.ovr-78)*2+(e.tid===G.user?15:0)+(divPoach?6:0),h:pickS(r,H),dek:pickS(r,Dk),
    body:[['lead',lead],['why',`${cap1(ctx)}.`],...wf.map(tagF(F,'why')),['fit',fitLine],['fit',capLine],
      ['fit',p.age<=27?lpick(r,[`At ${p.age}, he should be part of the core for years.`,`He is ${p.age}, so ${cn(t)} ${tv(cn(t),'is')} buying his best seasons.`,`At ${p.age}, the deal covers what should be his prime.`]):p.age<=30?lpick(r,[`At ${p.age}, he is right in his prime.`,`He is ${p.age}, squarely in the years that matter most.`,`At ${p.age}, there should be plenty left in the tank.`])
        :e.yrs<=2?lpick(r,[`At ${p.age}, the clock is ticking, which is why the deal is short.`,`He is ${p.age}, and the short term protects ${cn(t)} if he slows down.`,`At ${p.age}, it is a bet on the next season or two, and priced like one.`]):lpick(r,[`At ${p.age}, ${nWord(e.yrs)} years is a long commitment, and a real gamble.`,`He is ${p.age}. ${cn(t)} ${tv(cn(t),'is')} betting he ages better than most.`])]],
    quotes:[[fname(p),`${p.pos}, ${cn(t)}`,qpick(r,[...QB.signP,`They showed me a plan. I believed in it.`,divPoach?`I know the ${CONF_S[t.conf]} ${DIV_N[t.div]} inside and out. Going against ${cn(lastT.t)} twice a year is going to be fun.`:`It wasn't just about the money. I want to win.`,`I'm coming to ${cn(t)} to bring home a title.`,`My family loved ${t.city}. That mattered more than people think.`,`I talked to ${coachN(t)} for two hours. By the end I was sold.`]),'why'],
      [coachN(t),`${cn(t)} general manager`,qpick(r,[divPoach?`Any time you can make your roster better and take a player like ${p.l} away from ${cn(lastT.t)}, you move fast.`:`We identified ${({QB:'quarterback',RB:'running back',WR:'receiver',TE:'tight end',OL:'the offensive line',DL:'the defensive line',LB:'linebacker',CB:'cornerback',S:'safety',K:'kicker',P:'punter'})[p.pos]||p.pos} as a need early in the offseason, and ${p.l} was at the top of our board.`,riv.length?`There was real competition for ${p.l}. Selling him on what we're building in ${t.city} closed it.`:`Adding ${aRated(p.ovr)} ${posW(p.pos)} changes the math for our whole roster.`]),'fit']],
    facts:[['Contract',`${moneyW(e.amt)} × ${e.yrs}`],['OVR',p.ovr],['Age',p.age]],pid:p.id,act:'player',v:p.id});
}

/* ---------- assembly ---------- */
/* one story of each type a week (the biggest one: lists arrive sorted by score). GM changes and retirements are exempt: every one gets its own story */
const multiOK=st=>st.k==='coach'||st.k==='gmret'||st.k==='retire'||st.tag==='GM change'||st.tag==='Retirement';
const storyType=st=>String(st.tag||st.k).toLowerCase();
function oneEach(list){const seen=new Set(),keep=[],drop=[];list.forEach(st=>{if(!st||st.k==='choice'||multiOK(st)){keep.push(st);return;}const t=storyType(st);if(seen.has(t))drop.push(st);else{seen.add(t);keep.push(st);}});return {keep,drop};}
function makeStories(games,events,max){
  const pm=new Map(G.players.map(p=>[p.id,p])),res=[],quick=[];
  const add=o=>res.push(o.id?o:mkStory(o));
  (events||[]).forEach(e=>{
    const p=e.pid!=null?pm.get(e.pid):null,tm=G.teams[e.tid]||(p&&p.tid!=null?T(p.tid):null);
    try{
      if(e.k==='dtrade'){const st=draftTradeStory(e);if(st)add(st);}
      else if(e.k==='trade'){if((events||[]).some(z=>(z.k==='savvy'||z.k==='dtrade')&&z.tx===e.tx))return;const x=(G.tx||[]).find(t=>t.id===e.tx);if(!x)return;const st=tradeStory(x);if(st)add(st);else quick.push(x.txt);}
      else if(e.k==='inj'&&p&&tm){const st=(p.tid!=null&&starterIds(p.tid).includes(p.id))||p.ovr>=80,X=injSeasonEnd(e,p);
        if(X){if(X.champ){if(st)quick.push(`${tm.abbr} ${posW(p.pos)} ${fname(p)} was hurt in the ${CUP} (${e.t}). He has the whole offseason to heal.`);}
          else if(st&&(p.ovr>=76||e.wks>=4||X.po))add(injEndStory(e,p,tm,X));else if(st)quick.push(`${tm.abbr} ${posW(p.pos)} ${fname(p)} (${p.ovr}) suffered ${an(e.t)}${X.po?` in the ${RNAMES[X.rd].toLowerCase().replace(/s$/,'')} loss`:''}. His season is over.`);return;}
        if(st&&(e.wks>=4||p.ovr>=80&&e.wks>=2))add(injStory(e,p,tm));else if(st)quick.push(`${tm.abbr} ${posW(p.pos)} ${fname(p)} (${p.ovr}) is out ${e.wks>=99?'for the season':plz(e.wks,'week')} with ${an(e.t)}.`);}
      else if(e.k==='sus'&&p&&tm){if(e.inc||(e.g>=3&&(p.ovr>=72||(p.tid!=null&&starterIds(p.tid).includes(p.id))))||p.ovr>=78||(p.susN||1)>1)add(susStory(e,p,tm));else quick.push(`${tm.abbr} ${posW(p.pos)} ${fname(p)} suspended ${e.g} game${e.g===1?'':'s'} for ${e.why}.`);}
      else if(e.k==='req'&&p&&tm)add(reqStory(p,tm));
      else if(e.k==='scenery'&&p){const t0=T(e.tid),r=seeded(p.id*59+G.year),lh=(p.hist||[]).slice(-1)[0],stL=lh&&lh.s?perfLine(lh.s,p.pos):perfLine(p.s,p.pos),suit=wxSuitors(p,t0.id,3),rm0=capRoom(t0.id);
        add({k:'scenery',tag:'Free agency',s:48+(p.ovr-80)*2,h:`${fname(p)} gets his release from ${cn(t0)}`,dek:`The ${p.ovr}-rated ${posW(p.pos)} asked for a change of scenery. Now he hits the open market.`,
          body:[['lead',`${cn(t0)} granted ${fname(p)} his release after the ${p.age}-year-old ${p.pos} asked for a fresh start.`],
            ['lead',stL?`He hits the market coming off a season in which he posted ${stL}.`:''],
            ['next',suit.length?`He should not stay unsigned for long: ${suit.map(x=>cn(x.t)).join(', ').replace(/, ([^,]*)$/,' and $1')} all have both the cap space and a spot for ${aRated(p.ovr)} ${posW(p.pos)}.`:`He will not return to ${cn(t0)} and is free to sign anywhere else.`],
            ['team',`For ${cn(t0)}, cutting ties opens roster flexibility and leaves ${moneyW(Math.max(0,rm0))} in cap room.`]],
          quotes:[[fname(p),`free agent ${p.pos}`,qpick(r,[`I'm grateful to ${cn(t0)} and the fans in ${t0.city}. It was just time for a new chapter.`,`No hard feelings. Both sides knew a fresh start was best.`]),'lead'],
            [coachN(t0),`${cn(t0)} general manager`,qpick(r,[`${p.l} did a lot for us in ${t0.city}. When a player tells you he wants a change, you try to do right by him.`,`We wish ${fname(p)} the best — preferably in the other conference.`]),'team']],
          facts:[['OVR',p.ovr],['Age',p.age],['Former team',t0.abbr]],pid:p.id,tids:[t0.id],act:'player',v:p.id});}
      else if(e.k==='sign'&&p&&e.tid!=null)add(signStory(e,p));
      else if(e.k==='retire'&&e.p)add(retireStory(e.p));
      else if(e.k==='gm'){const st=gmStory(e);if(st)add(st);}
      else if(e.k==='savvy'){const st=savvyStory(e);if(st)add(st);}
      else if(e.k==='steal'){const st=stealStory(e);if(st)add(st);}
      else if(e.k==='captrouble'){const st=capStory(e);if(st)add(st);}
      else if(e.k==='capup'&&Math.abs(e.to-e.from)>=.5){const up=e.to>=e.from,r=seeded(Math.round(e.to*10)+G.year),pct=Math.abs((e.to/e.from-1)*100).toFixed(1),rooms=G.teams.map(t=>({t,r:capRoom(t.id)})).sort((a,b)=>b.r-a.r),tight=rooms.filter(z=>z.r<3),rich=rooms.slice(0,2),topFA=G.players.filter(q=>q.tid===null&&!q.ret&&q.pos!=='K'&&q.pos!=='P').sort((a,b)=>b.ovr-a.ovr)[0],qT=up?rich[0].t:(tight[0]?tight[0].t:rooms[rooms.length-1].t);
        add(mkStory({k:'coach',tag:'League',lg:1,s:30,h:up?pickS(r,[`Salary cap rises to ${moneyW(e.to)}`,`League sets the ${G.year} cap at ${moneyW(e.to)}`,`More room: the cap climbs ${pct}%`]):pickS(r,[`Salary cap dips to ${moneyW(e.to)}`,`League trims the ${G.year} cap to ${moneyW(e.to)}`]),dek:`${up?'Up':'Down'} from ${moneyW(e.from)}, ${aOf(pct)} ${pct}% ${up?'increase':'decrease'}.`,
          body:[['lead',up?`The cap moves in step with league payrolls, so the extra ${moneyW(e.to-e.from)} per team is there for re-signings, free agency and trades.`:`The cap follows league payrolls, and they came down. Every team loses ${moneyW(e.from-e.to)} of room.`],
            ['mkt',rich.length>=2?`${cn(rich[0].t)} (${moneyW(rich[0].r)}) and ${cn(rich[1].t)} (${moneyW(rich[1].r)}) sit atop the league in spending power${topFA?`, right as ${posW(topFA.pos)} ${fname(topFA)} (${topFA.ovr}) headlines the free-agent class`:''}.`:''],
            ['mkt',(()=>{if(!(G.user>=0&&G.teams[G.user])||rich.slice(0,2).some(x=>x.t.id===G.user))return '';const u=capRoom(G.user);return `${cn(T(G.user))} ${vb(T(G.user),'has','have')} ${moneyW(u)} to work with, ${ordW(G.teams.filter(t=>capRoom(t.id)>u).length+1)} most in the league.`;})()],
            ['mkt',tight.length?`${tight.length>10?`In all, ${tight.length} teams are`:`${cap1(nWord(tight.length))} team${tight.length===1?' is':'s are'}`} still within $3M of the new number${tight.length<=3?` (${tight.map(z=>z.t.abbr).join(', ')})`:''}, meaning tough cuts are coming.`:'']],
          quotes:[[coachN(qT),`${cn(qT)} general manager`,up?qpick(r,[`Every extra million helps when you're trying to keep your own core together and stay active in March.`,`We planned for a bigger number. Now we get to use it.`,`More room means fewer hard calls on our own guys. That's the first thing I thought about.`]):`A lower cap forces hard conversations. You find out fast who actually belongs in your long-term plans.`,'mkt']],
          facts:[['New cap',moneyW(e.to)],['Change',`${up?'+':'−'}${pct}%`],['Most room',rich[0]?rich[0].t.abbr:'—']]}));}
      else if(e.k==='resigned'&&p&&tm)add(resignStory(e,p,tm));
      else if(e.k==='fapreview'){const st=faPreviewStory();if(st)add(st);}
      else if(e.k==='farecap'){if(!(G.offNews||[]).some(x=>x.k==='farecap'&&x.y===G.year)){const st=e.st||faRecapStory();if(st)add(st);}}
      else if(e.k==='gmret'){const st=gmRetireStory(e);if(st)add(st);}
    }catch(err){console.error(err);}
  });
  games.forEach(g=>{try{gameStories(g,add);}catch(err){console.error(err);}});
  try{weeklyStories(add);}catch(err){console.error(err);}
  try{wireWeekly(add,games,quick);}catch(err){console.error(err);}
  res.sort((a,b)=>b.s-a.s);
  const per={},tags={},out=[];
  for(const st of res){const key=st.gid?'g'+st.gid:st.pid?'p'+st.pid:st.tx?'t'+st.tx:'x'+st.id;
    const gmc=multiOK(st)||st.k==='fapreview'||st.k==='farecap';   /* every GM change and retirement gets its own story */
    /* one story per type in season; in the offseason the market is the story, so up to three signings, trades and re-signings each */
    const ty=storyType(st),capT=G.phase!=='regular'&&G.phase!=='playoffs'&&['signing','trade','re-signed'].includes(ty)?3:1;
    if(!gmc&&(per[key]||(tags[ty]||0)>=capT)){quick.push(st.h+'.');continue;}   /* the rest become headlines */
    if(!gmc&&out.length>=(max||5)){quick.push(st.h+'.');continue;}
    per[key]=1;tags[ty]=(tags[ty]||0)+1;out.push(st);}
  out.quick=quick.slice(0,6);
  return out;
}
/* ---------- feature: first-round draft grades ---------- */
const GRADES=['F','D','C','C+','B-','B','B+','A-','A','A+'];
const gradeOf=v=>GRADES[clamp(Math.round(v*1.4+5),0,9)];

/* ---------- Gridiron's Choice: players of the week ---------- */
function shortLine(o,pos){const z=k=>o[k]||0,b=[];
  if(z('att')>=8)b.push(`${z('pY')} pass yds`,`${z('pT')} TD`+(z('pI')?` · ${z('pI')} INT`:''));
  if(z('rY')>=40||z('rT'))b.push(`${z('rY')} rush yds`+(z('rT')?` · ${z('rT')} TD`:''));
  if(z('c')>=3||z('cT'))b.push(`${z('c')} rec · ${z('cY')} yds`+(z('cT')?` · ${z('cT')} TD`:''));
  if(!b.length||DEF_POS.includes(pos)){const d=[z('sk')?`${z('sk')} sk`:'',z('dI')?`${z('dI')} INT`:'',z('tk')?`${z('tk')} tkl`:''].filter(Boolean);if(d.length)return d.join(' · ');}
  return b.slice(0,2).join(' · ');}
const offScore=o=>(o.pY||0)/25+(o.pT||0)*4-(o.pI||0)*2.5+(o.rY||0)/10+(o.rT||0)*6+(o.cY||0)/10+(o.cT||0)*6+(o.c||0)*.5;
const defScore=o=>(o.sk||0)*5+(o.tk||0)*.6+(o.dI||0)*6;
function choiceStory(games,label){
  const pm=new Map(G.players.map(p=>[p.id,p])),first=G.year===G.recStart,rows=[];
  games.forEach(g=>(g.box||[]).forEach(([pid,sd,o])=>{const p=pm.get(pid);if(!p||p.tid==null)return;const won=g.w===p.tid;rows.push({p,o,gid:g.id,won,conf:T(p.tid).conf,
    off:OFF_POS.includes(p.pos)?offScore(o)*(won?1.08:1):-1,def:DEF_POS.includes(p.pos)?defScore(o)*(won?1.08:1):-1,rook:p.rk===G.year||(first&&p.age<=23&&!(p.hist||[]).length)});}));
  const pickBest=(L,f)=>L.filter(x=>f(x)>0).sort((a,b)=>f(b)-f(a))[0]||null;
  const sel=[0,1].map(c=>{const L=rows.filter(x=>x.conf===c),o=pickBest(L,x=>x.off),d=pickBest(L,x=>x.def),r=pickBest(L.filter(x=>x.rook&&x!==o&&x!==d),x=>Math.max(x.off,x.def*1.1));
    return [o,d,r].map(x=>x?{pid:x.p.id,n:fname(x.p),pos:x.p.pos,tid:x.p.tid,ln:shortLine(x.o,x.p.pos),gid:x.gid,won:x.won}:null);});
  if(!sel.flat().some(Boolean))return null;
  return mkStory({k:'choice',tag:"Weekly Awards",s:999,h:`Weekly Awards · ${label}`,dek:'Players of the week',sel,label});
}
function choiceCard(x){
  const pm=new Map(G.players.map(p=>[p.id,p]));
  const cell=(c,k)=>{if(!c)return `<div class="gc-cell gc-empty">No ${k.toLowerCase()} winner</div>`;const p=pm.get(c.pid)||{id:c.pid,tid:c.tid,pos:c.pos},t=T(c.tid);
    return `<button class="gc-cell" data-act="player" data-v="${c.pid}" style="--tc:${t.color}"><span class="gc-face">${faceSVG(p)}<span class="gc-lg">${logoSVG(t)}</span></span><span class="gc-n">${c.n}</span><span class="gc-m">${c.pos} · ${t.abbr}</span><span class="gc-s">${c.ln}</span></button>`;};
  /* one category on screen at a time; a category with no winner in either conference (rookies, some playoff weeks) is left out of the rotation */
  const cats=['Offense','Defense','Rookie'].map((k,i)=>({k,i})).filter(c=>x.sel[0][c.i]||x.sel[1][c.i]),n=cats.length;
  const slide=(c,j)=>`<div class="gc-sl"${n>1?` style="animation-delay:${(j*4.5-.47).toFixed(2)}s"`:''}><div class="gc-cat"><span>${c.k} player of the week</span></div><div class="gc-row">${cell(x.sel[0][c.i],c.k==='Rookie'?'rookie':c.k)}${cell(x.sel[1][c.i],c.k==='Rookie'?'rookie':c.k)}</div></div>`;
  /* each slide runs its own loop (in from the right, hold, out to the left), offset by its place in line, so the rotation never has to jump back */
  return `<div class="gc"><div class="gc-h"><span class="gc-k">WEEKLY <b>AWARDS</b></span><span class="gc-w">${x.label}</span></div>
    <div class="gc-cols"><span>American</span><span>National</span></div>
    <div class="gc-vp"><div class="gc-tr gc-n${n}">${cats.map(slide).join('')}</div></div></div>`;
}

