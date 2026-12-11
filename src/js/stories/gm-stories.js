/* ---- stories ---- */
/* ---- GMs in the Hall of Fame: titles, deep runs, playoff trips and a long winning record ---- */
const GM_HOF_LINE=45;
function gmHofScore(g){const r=gmRecord(g),wp=r.w+r.l?r.w/(r.w+r.l):0;return r.gb*14+r.cf*5+r.po*1.6+Math.max(0,wp-.5)*60*Math.min(1,r.n/8)+r.n*.4;}
function gmHofConsider(g){if(!g||g.user||!g.yrs||!g.yrs.length)return;G.gmHof=G.gmHof||[];if(G.gmHof.some(h=>h.gid===g.id))return;const sc=gmHofScore(g);if(sc<GM_HOF_LINE)return;
  const r=gmRecord(g),c={};g.yrs.forEach(y=>c[y.tid]=(c[y.tid]||0)+1);const main=+Object.entries(c).sort((a,b)=>b[1]-a[1])[0][0];
  G.gmHof.push({gid:g.id,y:G.year,y0:g.yrs[0].y,y1:g.yrs[g.yrs.length-1].y,tid:main,tids:[...new Set(g.yrs.map(y=>y.tid))],sc:Math.round(sc),...r,unv:false});
  addNews(`General manager ${gmName(g)} retired as a future Hall of Famer.`);}
const gmHofOf=gid=>(G.gmHof||[]).find(h=>h.gid===gid&&h.unv);
function gmHofLine(h){return [h.gb?`${h.gb} ${CUP}${h.gb>1?'s':''}`:'',h.cf?`${h.cf} conference title${h.cf>1?'s':''}`:'',`${h.po} playoff trip${h.po===1?'':'s'}`,`${h.w}–${h.l}`].filter(Boolean).join(' · ');}
function gmRecord(g,tid){const Y=g.yrs.filter(y=>tid==null||y.tid===tid);return {w:Y.reduce((a,y)=>a+y.w,0),l:Y.reduce((a,y)=>a+y.l,0),pw:Y.reduce((a,y)=>a+(y.pw||0),0),pl:Y.reduce((a,y)=>a+(y.pl||0),0),cf:Y.filter(y=>y.cf).length,gb:Y.filter(y=>y.gb).length,po:Y.filter(y=>y.seed>0).length,n:Y.length};}
/* the current season, live, before it is filed into g.yrs at season end */
function gmLive(g){if(!(G.phase==='regular'||G.phase==='playoffs'||G.phase==='done')||g.tid==null||!G.teams[g.tid]||g.yrs.some(y=>y.y===G.year))return null;const t=T(g.tid);
  const L={w:t.w,l:t.l,pw:0,pl:0,po:0,cf:0,gb:0};if(!(t.w+t.l))return null;
  if(G.po){L.po=G.po.seeds.flat().includes(t.id)?1:0;const V=veil();G.po.rounds.flat().forEach(x=>{if(!x||!x.played||(V&&x.id===V.id))return;if(x.w===t.id){L.pw++;if(x.po2)L.cf=1;if(x.neutral)L.gb=1;}else if(x.l===t.id)L.pl++;});}
  return L;}
function gmRecLive(g,tid){const r=gmRecord(g,tid),L=gmLive(g);if(L&&(tid==null||tid===g.tid)){['w','l','pw','pl','po','cf','gb'].forEach(k=>r[k]+=L[k]);r.n++;r.live=L;}return r;}
function gmStory(e){
  const t=T(e.tid),g=gmById(e.gid),old=e.old!=null?gmById(e.old):null,r=seeded(e.tid*19+G.year*7+e.gid);if(!g)return null;
  const N=gmName(g),oL=old?old.l:'',ten=e.ten,cr=gmRecord(g),past=[...new Set(g.yrs.map(y=>y.tid))].filter(x=>x!==e.tid).map(x=>T(x)),fired=e.why==='fired';
  const oRec=old?gmRecord(old,e.tid):null,tp=wxTeamPulse(t);
  const pur=(e.pur||[]).map(x=>({t:T(x.tid),g:gmById(x.gid)})).filter(x=>x.g);
  const F=[];
  if(fired&&old)F.push({s:40,g:'out',t:pickS(r,[`${cn(t)} fired ${gmName(old)} after ${aOf(e.rec)} ${e.rec} season${ten>1?`, ending ${aOf(nWord(ten))} ${nWord(ten)}-year run`:''}.`,`The ${oL} era is over in ${t.city}, ended by ${aOf(e.rec)} ${e.rec} season.`,`${gmName(old)} is out after ${nWord(Math.max(1,ten))} season${ten===1?'':'s'}, the last of them ${aOf(e.rec)} ${e.rec} disappointment.`])});
  else if(old&&(e.why==='left'||e.why==='exp'))F.push({s:40,g:'out',t:e.why==='exp'?`${cn(t)} chose not to renew ${possN(gmName(old))} contract after ${nWord(Math.max(1,ten))} season${ten===1?'':'s'}.`:`${gmName(old)} left when his contract ran out${old.tid!=null&&old.tid!==e.tid&&G.teams[old.tid]?`, taking the job with the ${T(old.tid).city} ${T(old.tid).name}`:''}, and ${cn(t)} moved quickly to replace him.`});
  else if(old){const yrs=Math.max(1,G.year-old.y0);F.push({s:40,g:'out',t:`${gmName(old)} retired after ${nWord(yrs)} season${yrs===1?'':'s'} running the ${t.name}, which left ${cn(t)} looking for a new general manager.`});}
  if(oRec&&oRec.n)F.push({s:22,g:'out',t:`${oL} went ${oRec.w}–${oRec.l} in ${t.city}${oRec.po?`, with ${nWord(oRec.po)} playoff trip${oRec.po===1?'':'s'}`:', without a playoff appearance'}${oRec.gb?` and ${nWord(oRec.gb)} ${CUP} title${oRec.gb===1?'':'s'}`:''}.`});
  if(cr.n&&past.length)F.push({s:30,g:'in',t:`${N} has done this before: ${cr.w}–${cr.l} over ${nWord(cr.n)} season${cr.n===1?'':'s'} with ${andList(past.map(x=>x.city))}${cr.gb?`, including ${nWord(cr.gb)} ${CUP} title${cr.gb===1?'':'s'}`:cr.cf?`, with a ${CUP} appearance`:''}.`});
  else F.push({s:26,g:'in',t:pickS(r,[`${N} is a first-time general manager, a rising executive who spent years in personnel departments around the league.`,`It is ${possN(N)} first shot at running a team. He is ${g.age}.`,`At ${g.age}, ${N} gets his first chance to run a franchise.`])});
  if(pur.length)F.push({s:36,g:'in',t:pur.length===1?`${cn(pur[0].t)} also pursued him and ultimately settled for ${gmName(pur[0].g)}.`:`He had options. ${andList(pur.map(x=>cn(x.t)))} also made a run at him; ${pur.map(x=>`${x.t.city} settled for ${gmName(x.g)}`).join(', and ')}.`});
  const inh=[tp.qb?`${tp.qb.ovr>=82?`a franchise quarterback in ${fname(tp.qb)} (${tp.qb.ovr} OVR)`:`questions at quarterback, where ${fname(tp.qb)} (${tp.qb.ovr} OVR) tops the depth chart`}`:'',
    tp.room>=25?`${moneyW(tp.room)} in cap space`:tp.room<4?`a tight cap sheet (${moneyW(tp.room)} in room)`:'',
    tp.r1>=3?`${nWord(tp.r1)} first-round picks over the next two drafts`:tp.r1===0?`zero first-round picks over the next two years`:''].filter(Boolean);
  if(inh.length)F.push({s:32,g:'inh',t:`What ${N} inherits in ${t.city}: ${andList(inh.slice(0,2))}${tp.drought>=4?`, plus a ${nWord(tp.drought)}-year playoff drought`:''}.`});
  F.push({s:14,g:'in',t:g.ovr>=82?pickS(r,[`Around the league he is regarded as one of the sharpest front-office minds in the game.`,`Rival executives call him a tough, smart negotiator.`]):g.ovr>=70?pickS(r,[`He has a reputation as a steady, careful roster builder.`,`People who have worked with him describe a patient, process-first operator.`]):pickS(r,[`Not everyone around the league is convinced. His track record on contracts has drawn questions.`,`It is a gamble. His evaluations have been hit-and-miss in the past.`])});
  const facts=wxPick(r,F,5);
  const h=fired&&old?pickS(r,[`${cn(t)} ${vb(t,'fires','fire')} ${gmName(old)}, ${vb(t,'hires','hire')} ${N}`,`${oL} out, ${g.l} in: ${t.city} starts over`,`${t.city} ${vb(t,'hands','hand')} the keys to ${N}`,pur.length?`${N} picks ${cn(t)} over ${cn(pur[0].t)}`:'' ,`Shake-up in ${t.city}: ${N} replaces ${gmName(old)}`].filter(Boolean))
    :pickS(r,[`${cn(t)} ${vb(t,'names','name')} ${N} general manager`,`${N} takes over in ${t.city}`]);
  const q=qpick(r,[tp.qb&&tp.qb.ovr>=82?`You don't turn down a chance to build around ${tp.qb.l} in ${t.city}. We're ready to win.`:'',tp.drought>=4?`${t.city} has waited ${nWord(tp.drought)} years to get back to January. Ending that drought starts today.`:'',tp.room>=25?`We have the cap room to reshape this roster right away, and we're going to be disciplined about it.`:'',...QB.gmHire,`${t.city} deserves a winner. We're going to build one.`,`I've studied this ${t.name} roster for months. I know what has to change.`]);

  /* every fact goes in the body, sorted into its section; the dek only says what the story covers */
  return mkStory({k:'coach',tag:'GM change',s:50+(g.ovr>=82?6:0),h,dek:pickS(r,old?[`Who is out, who is in, and what ${N} inherits.`,`Why ${cn(t)} made the change, and what comes next.`,`The change, the new man, and the roster he takes over.`]:[`Who ${N} is, and what he inherits.`,`The new man, and the roster he takes over.`]),body:facts.map(tagF(F,'in')),quotes:[[N,`${cn(t)} general manager`,q,'in']],

    facts:[['In',g.l],...(old?[['Out',old.l]]:[]),['Career',cr.n?`${cr.w}–${cr.l}`:'First job'],['Cap room',moneyW(tp.room)]],tids:[t.id],act:'gm',v:g.id});
}
function gmRetireStory(e){const g=gmById(e.gid);if(!g)return null;const t=T(e.tid),cr=gmRecord(g),r=seeded(g.id*7+G.year);if(cr.n<3&&!cr.gb)return null;
  const teams=[...new Set(g.yrs.map(y=>y.tid))].map(x=>T(x).city),tr=(()=>{try{return gmTrack(g);}catch(err){return null;}})(),hof=(()=>{try{return gmHofScore(g);}catch(err){return 0;}})();
  const drLine=tr&&tr.stars&&tr.stars.length?`His draft board left its mark across the league, headlined by ${andList(tr.stars.slice(0,3).map(x=>x.n))}.`:tr&&tr.n?`He drafted ${nWord(tr.n)} active players still on league rosters.`:'';
  const hofLine=hof>=GM_HOF_LINE?`With ${cr.w} wins${cr.gb?` and ${nWord(cr.gb)} ${CUP} ring${cr.gb===1?'':'s'}`:''}, his bust in the Hall of Fame is a formality.`:hof>=GM_HOF_LINE-10?`Whether his resume gets him into the Hall of Fame will be one of the offseason's best debates.`:`He leaves ${cn(t)} with a reputation for steadiness and a locker room full of players he brought in.`;
  return mkStory({k:'retire',tag:'Retirement',s:30+cr.gb*10,h:pickS(r,[`${gmName(g)} retires after ${cr.n} seasons as a GM`,`Longtime GM ${gmName(g)} steps away`,cr.gb>=2?`${cap1(nWord(cr.gb))}-time champion GM ${gmName(g)} calls it a career`:`${t.city} GM ${gmName(g)} retires at ${g.age}`]),dek:`${cr.w}–${cr.l}${cr.gb?`, ${nWord(cr.gb)} ${CUP} title${cr.gb===1?'':'s'}`:''}. A front-office career in review.`,
    body:[['lead',`${gmName(g)} is retiring at ${g.age}, closing the book on ${nWord(cr.n)} seasons in the front office.`],['car',`He ran ${teams.join(', ').replace(/, ([^,]*)$/,' and $1')}, going ${cr.w}–${cr.l} in the regular season and ${cr.pw}–${cr.pl} in the playoffs.`],['car',cr.gb?`He won ${nWord(cr.gb)} ${CUP} title${cr.gb===1?'':'s'}.`:cr.cf?`He reached the ${CUP} ${nWord(cr.cf)} time${cr.cf===1?'':'s'} but never won it.`:`A ${CUP} never came, but his teams made the playoffs ${nWord(cr.po)} time${cr.po===1?'':'s'}.`],['legacy',drLine],['legacy',hofLine]],
    quotes:[[gmName(g),'retiring general manager',qpick(r,[cr.gb?`Bringing a ${CUP} home is the memory I'll carry forever. Now it's time for someone else to take the phone calls.`:'',`I loved every draft night and every Sunday in ${t.city}. It's time to step back.`,...QB.gmRetire,`Thank you to every player who trusted me with their career.`]),'lead'],[`Ownership`,`${cn(t)}`,qpick(r,[`${g.l} set the standard for how we run the ${t.name}. Replacing him won't be easy.`,`For ${nWord(cr.n)} seasons, ${gmName(g)} gave this league everything he had. ${t.city} owes him a standing ovation.`]),'legacy']],facts:[['Seasons',cr.n],['Record',`${cr.w}–${cr.l}`],['Titles',cr.gb]],tids:[t.id],act:'gm',v:g.id});}
