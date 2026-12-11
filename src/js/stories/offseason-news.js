/* offseason news is delivered by period: resign (GM changes, retirements) -> free agency preview (re-signings, top names)
   -> free agency results (signings, trades, requests) -> final roster (draft, new trades) */
function offPh(){return G.phase==='resign'?'resign':G.phase==='fa'?(G.fae&&G.fae.stage==='results'?'fares':'fa'):G.phase==='draft'||G.phase==='final'?'final':'other';}
function stPh(x){if(x.ph)return x.ph;return ({coach:'resign',retire:'resign',resigned:'fa',fapreview:'fa',draft:'final',draftgrades:'final'})[x.k]||'fares';}
function flushOff(){
  const ph=offPh();if(G.offQph!==ph){G.offQuick=[];G.offQph=ph;}
  if(G.user<0){G.wkEv=[];return;}
  if(!(G.wkEv||[]).length)return;
  const st0=makeStories([],G.wkEv,10),st=st0.filter(x=>x.k!=='draft');st.quick=st0.quick;G.wkEv=[];
  st.forEach(x=>{const m={coach:'resign',retire:'resign',resigned:'fa',fapreview:'fa',draft:'final',draftgrades:'final'}[x.k];x.ph=m||(['trade','sign','req','scenery'].includes(x.k)?(ph==='resign'||ph==='fa'?'fares':ph):ph);});
  G.offNews=(G.offNews||[]).concat(st);G.offQuick=(st.quick||[]).concat(G.offQuick||[]).slice(0,10);
}
function resignStory(e,p,t){const r=seeded(p.id*13+G.year),g=gmOf(t.id),cr=(p.hist||[]).slice(-1)[0],ls=wxLastSeason(t),dr=wxDrafted(p),yrsHere=(p.hist||[]).filter(h=>h.t===t.abbr).length,ask=askSalary(p),L=p.l;
  const F=[];
  if(dr&&dr.t.id===t.id&&yrsHere>=3)F.push({s:40,t:pickS(r,[`${cn(t)} drafted him in ${dr.y}. He has never played anywhere else, and he did not want to start now.`,`${cap1(aOf(cn(t)))} ${cn(t)} draft pick in ${dr.y}, ${L} said he wanted to finish what he started.`])});
  else if(yrsHere>=5)F.push({s:34,t:`After ${nWord(yrsHere)} seasons in ${t.city}, leaving never really came up.`});
  if(e.amt<ask-.5)F.push({s:36,g:'deal',t:pickS(r,[`He took a hometown discount: the market would likely have paid him around ${moneyW(ask)} a year.`,`He left money on the table to stay, roughly ${moneyW(ask-e.amt)} a year by most estimates.`])});
  else if(e.amt>ask+.5)F.push({s:30,g:'deal',t:`${cn(t)} paid up to keep him off the market: ${moneyW(e.amt-ask)} a year above what he was expected to command.`});
  if(ls&&ls.seed)F.push({s:30,t:pickS(r,[`Winning mattered. ${cn(t)} went ${ls.w}–${ls.l} and made the playoffs last season, and he wants another shot.`,`He is not leaving ${aOf(ls.w)} ${ls.w}-win team. "${pickS(r,['We\'re close','We\'re not done here','This group has more in it','We have unfinished business'])}," he said.`])});
  else if(ls&&ls.w<=5&&p.age<=27)F.push({s:26,t:`${cn(t)} went ${ls.w}–${ls.l}, but at ${p.age}, ${L} bought into the rebuild.`});
  if(g&&g.y0===G.year)F.push({s:28,g:'deal',t:`It was the first big move for new GM ${gmName(g)}, who made keeping him a priority.`});
  else if(g){const fk=t.id+'|'+G.year;if(!G.resFirst||G.resFirst.y!==G.year)G.resFirst={y:G.year};if(!G.resFirst[fk]){G.resFirst[fk]=p.id;F.push({s:14,g:'deal',t:`General manager ${gmName(g)} made him the first phone call of the offseason.`});}
    else F.push({s:10,g:'deal',t:lpick(r,[`General manager ${gmName(g)} called it an easy decision.`,`${possT(t)} ${gmName(g)} said keeping him was never in doubt.`,`It was one of several deals general manager ${gmName(g)} wrapped up early.`,`General manager ${gmName(g)} wanted continuity, and this delivers it.`])});}
  {const k={QB:'pY',RB:'rY',WR:'cY',TE:'cY',DL:'sk',LB:'tk',CB:'dI',S:'dI'}[p.pos],v=cr&&cr.s&&cr.y===G.year-1?cr.s[k]||0:0;   /* 'last season' only if he played last season */if(k&&v>0){const rk=G.players.map(q=>{const h=(q.hist||[]).find(z=>z.y===cr.y);return h&&h.s?h.s[k]||0:0;}).filter(x=>x>v).length+1;
    if(rk<=10)F.push({s:20,g:'deal',t:pickS(r,[`Last season he ranked ${ordW(rk)} in the league in ${WX_LAB[k]||'tackles'}.`,`He finished ${ordW(rk)} in ${WX_LAB[k]||'tackles'} last season, which is what ${cn(t)} ${vb(t,'is','are')} paying for.`])});}}
  if(p.age>=31)F.push({s:22,t:lpick(r,[`At ${p.age}, he wants to finish his career where he is.`,`He is ${p.age}, and this could be the last contract of his career.`,`At ${p.age}, the idea of starting over somewhere else held no appeal.`,`He turns ${p.age+1} next year. Staying put made sense.`])});
  const facts=wxPick(r,F,3),tp=wxTeamPulse(t);
  return mkStory({k:'resigned',tag:'Re-signed',s:40+(p.ovr-80)*2,h:lpick(r,[`${cn(t)} ${vb(t,'keeps','keep')} ${p.pos} ${fname(p)}`,`${fname(p)} stays in ${t.city}`,`${cn(t)} ${vb(t,'locks','lock')} up ${fname(p)}`,e.amt<ask-.5?`${fname(p)} takes less to stay in ${t.city}`:'',`No free agency for ${fname(p)}: he's staying put`,`${fname(p)} re-signs with ${cn(t)}`,`${cn(t)} ${vb(t,'brings','bring')} back ${p.pos} ${fname(p)}`,`${fname(p)} signs on for ${plzW(e.yrs,'more year')} in ${t.city}`,e.amt>ask+.5?`${cn(t)} ${vb(t,'pays','pay')} up to keep ${fname(p)}`:'',p.age>=31?`Veteran ${fname(p)} stays put`:'',dr&&dr.t.id===t.id?`${fname(p)} stays with the team that drafted him`:'']),
    dek:wxDek(facts[0],L)||`${moneyW(e.amt)} a year for ${nWord(e.yrs)} year${e.yrs===1?'':'s'}.`,
    body:[['lead',lpick(r,[`${cn(t)} re-signed ${posW(p.pos)} ${fname(p)} (${p.ovr} OVR) before he could reach free agency, on ${aOf(numW(e.yrs))} ${numW(e.yrs)}-year deal at ${moneyW(e.amt)} per season.`,`${fname(p)} (${p.ovr} OVR) is staying with ${cn(t)} on ${aOf(numW(e.yrs))} ${numW(e.yrs)}-year deal worth ${moneyW(e.amt)} a season.`,`${cn(t)} kept ${posW(p.pos)} ${fname(p)} off the open market with ${aOf(numW(e.yrs))} ${numW(e.yrs)}-year, ${moneyW(e.amt*e.yrs)} contract.`,`The ${p.ovr}-rated ${posW(p.pos)} agreed to stay with ${cn(t)}: ${plzW(e.yrs,'year')} at ${moneyW(e.amt)} per season.`,`Free agency will go on without ${fname(p)}, who re-signed with ${cn(t)} for ${plzW(e.yrs,'year')} and ${moneyW(e.amt)} a season.`])],...facts.slice(1).map(tagF(F,'why')),
      ['room',`With ${L} locked in, ${cn(t)} ${vb(t,'heads','head')} into free agency with ${moneyW(tp.room)} in cap space${tp.qb&&p.pos!=='QB'?` and its core around ${fname(tp.qb)} intact`:''}.`]],
    quotes:[[fname(p),`${p.pos}, ${cn(t)}`,dr&&dr.t.id===t.id?qpick(r,[`This place drafted me. I owe them everything.`,`I grew up in this building. Why would I leave?`,`I've only ever worn one jersey. I'd like to keep it that way.`,`${t.city} is where I became a pro. It's where I want to finish.`]):ls&&ls.seed?qpick(r,QB.resignWin):qpick(r,[...QB.resignHome,...QB.resignGen]),'why'],
      ...(g?[[gmName(g),`${cn(t)} general manager`,qpick(r,[`You build winners by keeping your own, and ${L} wasn't going anywhere if we had anything to say about it.`,`Locking up ${fname(p)} before the open market was priority one in ${t.city}.`]),'lead']]:[])],
    facts:[['Contract',`${moneyW(e.amt)} × ${e.yrs}`],['OVR',p.ovr],['Cap left',moneyW(tp.room)]],pid:p.id,act:'player',v:p.id});}

