/* ---------- the draft lottery ----------
   Every team that missed the playoffs has a shot at the first pick. The first four picks are drawn; the odds lean to the worst
   records but even the best non-playoff team can jump. Everyone not drawn picks in the order they finished */
const LOT_DRAWS=4;
function lotWeights(n){return Array.from({length:n},(_,i)=>Math.pow(n+1-(i+1),1.25));}
function lotOdds(pre){const w=lotWeights(pre.length),S=w.reduce((a,b)=>a+b,0);return pre.map((t,i)=>w[i]/S);}
function runLottery(){
  const base=draftOrd(true),P=G.po,inPO=new Set(P?P.seeds.flat():[]),pre=base.filter(t=>!inPO.has(t));if(pre.length<2)return null;
  const w=lotWeights(pre.length),pool=pre.map((t,i)=>({t,w:w[i]})),top=[];
  for(let k=0;k<Math.min(LOT_DRAWS,pre.length);k++){const S=pool.reduce((a,x)=>a+x.w,0);let z=R()*S,i=0;for(;i<pool.length-1;i++){z-=pool[i].w;if(z<=0)break;}top.push(pool[i].t);pool.splice(i,1);}
  const ord=top.concat(pre.filter(t=>!top.includes(t)));
  G.lot={y:G.year,pre,ord,odds:lotOdds(pre)};
  const w1=ord[0],from=pre.indexOf(w1)+1;
  addNews(from===1?`The ${T(w1).city} ${T(w1).name} keep the top spot and will pick first in the ${G.year} draft.`:`Lottery shock: the ${T(w1).city} ${T(w1).name} jump from No. ${from} to the first pick in the ${G.year} draft.`);
  return G.lot;}
const ordKnown=()=>['done','resign','fa'].includes(G.phase)&&G.champ!=null;
let DORD={k:null};
function knownSlot(pk){if(!ordKnown()||pk.y!==draftYear())return null;if(G.phase==='done'&&!(G.po&&G.po.seeds.flat().includes(pk.orig)))return null;   /* lottery teams wait for the draw */
  const k=G.year+G.phase+G.champ;if(DORD.k!==k)DORD={k,o:draftOrd()};const i=DORD.o.indexOf(pk.orig);return i<0?null:(pk.rd-1)*G.teams.length+i+1;}
/* Incoming talent. Each draft class is deep at some positions and thin at others (pos: a per-position swing in rating points, drawn fresh every year and averaging zero),
   so franchises that need a position see it in some years and not in others. Two further knobs exist but are OFF: vint (a class-wide strength swing) and tail
   (a heavier upper tail of ceilings, tm = its mean scale). Measured over 6 seeds x 25 seasons, they lifted league talent (+0.3 to +0.5 mean rating) or hurt bottom-team recovery,
   so they stay at 0; stronger pos swings (3 and up) also lift league talent by about +0.5 and are not used. */
const GENX={vint:0,pos:1.5,tail:0,tm:15.6};
function genDraftClass(){
  const dft=clamp(talentDrift(),-2,0); /* draft classes stay the same quality every year (only boosted if the league gets thin) */
  const vint=GENX.vint?clamp(gauss(),-2,2)*GENX.vint:0,pvs={};if(GENX.pos)POS_ORDER.forEach(q=>{pvs[q]=(q==='K'||q==='P')?0:clamp(gauss(),-2,2)*GENX.pos;});
  const pros=[];for(let i=0;i<Math.round(G.teams.length*ROUNDS*1.45);i++){const pos=posWeighted();const sh=(pos==='K'||pos==='P'?0:vint)+(pvs[pos]||0);const p=mkPlayer(pos,(pos==='K'||pos==='P'?60:54)-dft*1.6+sh+gauss()*7,ri(21,23));
    if(p.ovr<40||p.ovr>77)shiftOvr(p,clamp(p.ovr,40,77)-p.ovr);{const z=R();let big=z>=.17&&z<.28;if(z<.17){p.bust=1;p.pot=clamp(p.ovr-ri(2,9),35,99);}else{const gn=GENX.tail?clamp(Math.round(GENX.tm*Math.exp(GENX.tail*gauss()-GENX.tail*GENX.tail/2)),2,38):(z<.28?ri(21,34):ri(4,23));if(GENX.tail)big=gn>=21;p.pot=clamp(p.ovr+gn-Math.round(dft*1.2)+Math.round(sh*.8),p.ovr,99);}p.se=Math.round((gauss()*5.5+(z<.17?4:big?-4:0))*10)/10;}
    if(!p.bust){const gk=DEV.gkLo+(DEV.gkHi-DEV.gkLo)*clamp((p.ovr-DEV.gr0)/(DEV.gr1-DEV.gr0),0,1);p.pot=Math.max(p.ovr,Math.round(p.ovr+(p.pot-p.ovr)*gk));}
    {const bump=ri(2,5)+clamp((p.pot-70)/8,0,3);let tO=clamp(Math.round(p.ovr+bump),44,80);
      tO=clamp(Math.round(tO+clamp((tO-DEV.e0)*DEV.ent,0,DEV.eMax)),44,86);   /* the better the prospect, the more ready he is */
      shiftOvr(p,tO-p.ovr);
      if(!p.bust&&p.pot<p.ovr+1)p.pot=Math.min(99,p.ovr+ri(1,3));}   /* (a bust keeps his true level below his rating, so weeklyDev slides him back to it) */
    /* most busts fool the scouts: on the board he looks like any other prospect with room to grow. Only the sharpest front offices see through it */
    if(p.bust&&R()<.6){const fk=clamp((p.pk-p.age)/5,.4,1);p.se=Math.round(ri(9,20)/fk*10)/10;}
    const f=ri(2,7);p.lo=clamp(p.ovr-ri(0,f),35,99);p.hi=p.lo+f;p.col=pick(COLLEGES);pros.push(p);}
  pros.sort((a,b)=>(b.ovr*.55+scout(b).mid*.45)-(a.ovr*.55+scout(a).mid*.45));pros.map(p=>({p,v:p.ovr*.55+scout(p).mid*.45+(p.pos==='QB'?2.5:(p.pos==='K'||p.pos==='P')?-13:(POS_W[p.pos]-1)*3)})).sort((a,b)=>b.v-a.v).forEach((x,i)=>x.p.brk=i+1);
  /* hidden gems are part of the class from the start: day-three prospects whose real ceiling scouts missed (the scouted view stays ordinary).
     Who ends up with them depends only on who spots them. */
  {const n=G.teams.length,pool=shuffle(pros.filter(p=>p.brk>n*3&&p.brk<=n*ROUNDS&&p.pos!=='K'&&p.pos!=='P'&&!p.bust)),k=2+(R()<.5?1:0);
    pool.slice(0,k).forEach(p=>{ensureDev(p);const f=clamp((p.pk-p.age)/5,0,1),np=clamp(p.ovr+ri(24,30),p.ovr,99);if(f>.2&&np>p.pot){p.se=Math.round(((p.se||0)-(np-p.pot)/f)*10)/10;p.pot=np;p.gem=1;}});}
  return pros;
}
function goToDraft(){
  roster(G.user).filter(p=>p.yrs<=0).forEach(p=>toFA(p));
  ensurePicks();
  const ord=draftOrd();
  const slots=[];for(let rd=1;rd<=ROUNDS;rd++)ord.forEach(orig=>{const pk=G.picks.find(p=>p.y===G.year&&p.rd===rd&&p.orig===orig);slots.push({own:pk?pk.own:orig,orig});});
  const pros=(G.dclass&&G.dclass.y===G.year&&G.dclass.pros&&G.dclass.pros.length)?G.dclass.pros:genDraftClass();G.dclass=null;
  G.draft={order:slots.map(s=>s.own),orig:slots.map(s=>s.orig),idx:0,pros,log:[]};UI.boardRd=null;G.phase='draft';
  G.teams.forEach(t=>{if(t.id!==G.user)try{trimRoster(t.id,RMAX+14-G.draft.order.filter(x=>x===t.id).length);}catch(e){softErr('trimRoster',e);}});   /* room for the rookies, and for draft-day trades */
  {const mine=G.user>=0?G.draft.order.map((t,i)=>t===G.user?i+1:0).filter(Boolean):[];addNews(`The ${G.year} draft is set.${G.user<0?'':mine.length?` You pick ${mine.map(n=>'#'+n).join(', ')}.`:' You have no picks in this draft.'}`);}
}
/* scouting: estimates of ceiling and peak age, shared by the user and CPU teams */
function scout(p){
  ensureDev(p);
  const r=seeded(p.id*7+13),n1=(r()+r()+r()-1.5)*2;
  const yrs=Math.max(0,p.pk-p.age),u=yrs>0?clamp(1.5+yrs*1.4,2,11):1;
  const mid=Math.max(0,p.pot+n1*u*.4+(p.se||0)*clamp((p.pk-p.age)/5,0,1));
  const lo=clamp(Math.max(Math.round(mid-u*.55),p.ovr),35,99),hi=clamp(Math.max(Math.round(mid+u*.55),lo),35,99);
  return {lo,hi,mid:(lo+hi)/2,yrs,u,
    conf:u<=3?'High':u<=6?'Medium':'Low',stage:yrs>0?'rising':p.age<=p.pk+1?'prime':'declining'};
}
/* what your own scouts report: the shared estimate, moved toward the truth by your Draft skill as a computer GM's skill moves his,
   and narrower. At level 0 it is exactly the shared estimate. */
function scoutV(p){const e=scout(p),s=usk('dr');if(!s||G.user<0)return e;ensureDev(p);
  const mid=e.mid+(p.pot-e.mid)*s,u=e.u*(1-.5*s),lo=clamp(Math.max(Math.round(mid-u*.55),p.ovr),35,99),hi=clamp(Math.max(Math.round(mid+u*.55),lo),35,99);
  return {...e,lo,hi,mid:(lo+hi)/2,u,conf:u<=3?'High':u<=6?'Medium':'Low'};}
/* your scouts flag a hidden gem the shared estimate misses, about as often as a computer GM with your Draft rating would */
const userGem=p=>!!(p&&p.gem&&p.tid==null&&G.user>=0&&gemSpot(G.user,p));
const potLabel=p=>{const m=scoutV(p).mid;return m>=96?'Generational':m>=88?'Franchise':m>=80?'Elite':m>=70?'Starter':'Bench';};
const potChip=p=>{const l=potLabel(p);return `<span class="plab ${l.toLowerCase()}">${l}</span>${userGem(p)?' <span class="plab gem">Gem</span>':''}`;};
const potWord=p=>potLabel(p).toLowerCase();   /* for prose */
function guessOrigin(p,tid){
  const y=G.year-Math.max(0,p.age-22);
  if(p.ovr<64&&R()<.35){p.org={t:'u',y};return;}
  const rd=clamp(Math.round(p.ovr>=82?ri(1,2):p.ovr>=74?ri(1,3):p.ovr>=66?ri(2,5):ri(3,5)),1,ROUNDS),own=tid!=null&&R()<.55?tid:ri(0,G.teams.length-1);
  p.org={t:'d',y,rd,pk:(rd-1)*G.teams.length+ri(1,G.teams.length),tid:own};
}
const potStr=p=>{const e=scoutV(p);return e.lo===e.hi?`${e.lo}`:`${e.lo}–${e.hi}`;};
const rookieSal=i=>r2(i<32?4.6-i*.1:i<64?1.3:i<96?.95:.8);
function draftPlayer(tid,pid){
  const D=G.draft,i=D.pros.findIndex(p=>p.id===pid);if(i<0)return;
  {const n=G.teams.length,ui=G.picks.findIndex(q=>q.y===G.year&&q.rd===Math.floor(D.idx/n)+1&&q.orig===D.orig[D.idx]);if(ui>=0)G.picks.splice(ui,1);}
  const need0=teamNeeds(tid).slice(0,4).some(n=>n.pos===D.pros[i].pos);
  const p=D.pros.splice(i,1)[0];p.org={t:'d',y:G.year,rd:Math.floor(D.idx/G.teams.length)+1,pk:D.idx+1,tid};p.tid=tid;p.salary=rookieSal(D.idx);p.yrs=4;if(ECO.opt&&D.idx<G.teams.length)p.opt=1;p.s=blankStats();delete p.lo;delete p.hi;p.rk=G.year;
  G.players.push(p);D.log.push({n:D.idx+1,tid,pid:p.id,txt:`${p.pos} ${fname(p)}`,need:need0,brk:p.brk});
  if(tid===G.user)addNews(`Drafted ${p.pos} ${fname(p)} at pick #${D.idx+1}.`);
  D.idx++;if(D.idx>=D.order.length){G.draftRecap={y:G.year,seen:false,log:D.log.map(l=>({n:l.n,tid:l.tid,pid:l.pid,need:l.need,brk:l.brk,...(l.tr!=null?{tr:l.tr}:{})}))};finishDraft();if(G.user>=0)try{flushOff();G.offNews=(G.offNews||[]).concat([draftGradesStory()].filter(Boolean));}catch(e){softErr('flushOff',e);}}
}
/* draft-day deals between CPU teams: a team further down moves up for a player it wants, paying with a later pick */
function draftDayTrade(){
  const D=G.draft,N=G.teams.length,i=D.idx,dn=D.order[i];if(dn===G.user||i>=N*3)return null;
  if(R()>[.14,.08,.04][Math.floor(i/N)])return null;
  const cur=G.picks.find(q=>q.y===G.year&&q.rd===Math.floor(i/N)+1&&q.orig===D.orig[i]&&q.own===dn);if(!cur)return null;
  const best=D.pros.slice().sort((a,b)=>(a.brk||999)-(b.brk||999))[0];if(!best)return null;
  const C=[];
  for(let j=i+2;j<Math.min(D.order.length,i+15);j++){const u=D.order[j];if(u===G.user||u===dn||C.some(c=>c.u===u))continue;
    const up=G.picks.find(q=>q.y===G.year&&q.rd===Math.floor(j/N)+1&&q.orig===D.orig[j]&&q.own===u);if(!up)continue;
    const need=slotValue(i+1)-slotValue(j+1);
    const sw=picksOf(u).filter(q=>q.id!==up.id&&(q.y>G.year||pickSlot(q)>j+1)).map(q=>({q,v:pickValue(q,null)})).filter(x=>x.v>=need*.85&&x.v<=need*2.2).sort((a,b)=>a.v-b.v)[0];
    if(!sw)continue;
    const nd=teamNeeds(u).slice(0,3).some(n=>n.pos===best.pos);
    C.push({u,j,up,sw:sw.q,w:(nd?3:1)*(1+Math.max(0,gsk(u,'dr')))*(aiTradeMode(u)==='contend'?1.4:1)/(1+(j-i)*.15)});}
  if(!C.length)return null;
  const x=wpick(C,C.map(c=>c.w)),tx=execTrade(dn,x.u,{pk:[cur.id]},{pk:[x.up.id,x.sw.id]});
  return {tx:tx.id,up:x.u,dn,n:i+1,from:x.j+1};
}
function draftTradeStory(e){
  const p=G.players.find(q=>q.id===e.pid),x=(G.tx||[]).find(t=>t.id===e.tx);if(!p||!x)return null;
  const U=T(e.up),Dn=T(e.dn),r=seeded(e.tx*29+e.n),P=a=>pickS(r,a.filter(Boolean)),jump=e.from-e.n,sw=(x.gb.pk[1]||{}).lbl||'a later pick',need=teamNeeds(U.id).some(n=>n.pos===p.pos);
  const divDeal=U.conf===Dn.conf&&U.div===Dn.div;
  const incQB=p.pos==='QB'?roster(U.id).filter(q=>q.pos==='QB'&&q.id!==p.id).sort((a,b)=>b.ovr-a.ovr)[0]:null;
  const h=P([divDeal?`${cn(U)} ${vb(U,'strikes','strike')} a division deal with ${cn(Dn)} to grab ${fname(p)}`:'',`${cn(U)} ${vb(U,'trades','trade')} up to No. ${e.n} for ${fname(p)}`,`${cn(U)} ${vb(U,'jumps','jump')} ${nWord(jump)} spots to grab ${p.pos} ${fname(p)}`,`Draft-night deal: ${cn(U)} up, ${cn(Dn)} back`,`${cn(U)} couldn't wait: up to No. ${e.n} for ${p.l}`,`${cn(Dn)} ${vb(Dn,'trades','trade')} out of No. ${e.n}`,`${cn(U)} ${vb(U,'pays','pay')} to move up for ${p.l}`]);
  const dek=P([divDeal?`An intra-division swap in the ${CONF_S[U.conf]} ${DIV_N[U.div]}: ${cn(Dn)} slides back to No. ${e.from} for ${aOf(sw.replace(/ \(via.*\)/,''))} ${sw.replace(/ \(via.*\)/,'')}.`:'',`${cn(Dn)} slides back to No. ${e.from} and picks up ${aOf(sw.replace(/ \(via.*\)/,''))} ${sw.replace(/ \(via.*\)/,'')}.`,`The price: pick No. ${e.from} and ${aOf(sw.replace(/ \(via.*\)/,''))} ${sw.replace(/ \(via.*\)/,'')}.`,`${cn(U)} saw its player on the board and didn't take the chance.`,`${nWord(jump)[0].toUpperCase()+nWord(jump).slice(1)} spots up the board for ${aOf(p.pos)} ${p.pos} out of ${p.col||'college'}.`]);
  const body=[['lead',P([`${cn(U)} moved up ${nWord(jump)} spots, from No. ${e.from} to No. ${e.n}, and used the pick on ${posW(p.pos)} ${fname(p)}. ${cn(Dn)} picked up ${aOf(sw)} ${sw} for its trouble.`,`${cn(Dn)} ${tv(cn(Dn),'was')} on the clock at No. ${e.n} and took a deal instead: ${cn(U)} sent No. ${e.from} and ${aOf(sw)} ${sw} to move up for ${posW(p.pos)} ${fname(p)}.`,`${cn(U)} sent pick No. ${e.from} and ${aOf(sw)} ${sw} to ${cn(Dn)} to move up to No. ${e.n}, then took ${posW(p.pos)} ${fname(p)} out of ${p.col||'college'}.`,`The phones were busy at No. ${e.n}. ${cn(Dn)} took the best offer, from ${cn(U)}: pick No. ${e.from} plus ${aOf(sw)} ${sw}. ${cn(U)} turned it into ${posW(p.pos)} ${fname(p)}.`,`${cn(U)} didn't wait for ${fname(p)} to come to them. They jumped ${nWord(jump)} spots, from No. ${e.from} to No. ${e.n}, giving ${cn(Dn)} ${aOf(sw)} ${sw} for the trouble.`])],
    ['lead',divDeal?`Even rarer: the two teams share the ${CONF_S[U.conf]} ${DIV_N[U.div]}. ${cn(Dn)} will see ${fname(p)} twice a year, which means ${coachN(Dn)} better like what he gets with that extra pick.`:''],
    ['fit',incQB?(incQB.age>=32?`The move signals a passing of the torch at quarterback: ${fname(incQB)} is ${incQB.age}, and ${cn(U)} just went up to get its next franchise passer.`:incQB.ovr<78?`${fname(incQB)} (${incQB.ovr} OVR) never locked down the job, and trading up ${nWord(jump)} spots makes ${possN(p.l)} arrival unmistakable.`:`${cn(U)} already had ${fname(incQB)} (${incQB.ovr} OVR) on the roster, setting up a fascinating quarterback room in ${U.city}.`):''],
    ['fit',P([p.brk&&p.brk<e.n?`He was No. ${p.brk} on the big board, so ${cn(U)} ${tv(cn(U),'sees')} value as well as fit.`:`Some boards had him lower. ${cn(U)} clearly didn't.`,need?`It fills a need: ${cn(U)} came into the draft looking for help at ${p.pos}.`:`${cn(U)} ${tv(cn(U),"wasn't")} desperate at ${p.pos}. They just liked the player.`,`He starts his career at ${p.ovr} overall.`])],
    ['other',P([`${cn(Dn)} still picks at No. ${e.from} and adds extra ammunition.`,`For ${cn(Dn)}, it's more picks and the bet that the player it wants will still be there at No. ${e.from}.`,`${coachN(Dn)} had been open about wanting more picks. Now ${cn(Dn)} ${tv(cn(Dn),'has')} them.`])]];
  const quotes=[[coachN(U),`${cn(U)} general manager`,qpick(r,[`We had ${p.l} circled all spring. When he was still sitting there at No. ${e.n}, we weren't going to sit and hope.`,`You don't get many chances at a ${p.pos} like ${fname(p)}. Moving up ${nWord(jump)} spots was an easy call.`,`It cost us something to get to ${possN(U.city)} guy. Good players should.`,`Our scouts pounded the table for ${p.l}. I trust our scouts.`]),'fit'],
    [coachN(Dn),`${cn(Dn)} general manager`,qpick(r,[divDeal?`You always pause before trading with a division rival, but the value ${cn(U)} offered was too good to turn down.`:`We liked a lot of players in that range. Getting an extra pick for sliding to No. ${e.from} made sense.`,`More picks, more chances. We're happy with the return from ${cn(U)}.`,`We'll still get a starter at No. ${e.from}, and now we have extra ammunition coming.`]),'other']];
  return mkStory({k:'dtrade',tag:'Draft',s:40+(e.n<=10?14:e.n<=32?6:0)+(jump>=8?6:0)+(divDeal?5:0),h,dek,body,quotes,facts:[['Moved up',`${e.from} → ${e.n}`],['Pick',`${p.pos} ${p.l}`]],tx:e.tx,pid:p.id,act:'player',v:p.id});
}
/* positional value on draft day: quarterbacks go early unless the team already has its man; premium positions get a small push */
function draftPosV(r,p){
  if(p.pos==='QB'){const q=r.filter(x=>x.pos==='QB').sort((a,b)=>b.ovr-a.ovr)[0],set=q&&((q.ovr>=80&&q.age<=31)||(q.age<=25&&scout(q).mid>=82));return set?-4:4.5;}
  return p.pos==='K'||p.pos==='P'?0:(POS_W[p.pos]-1)*4;}
function aiPick(){
  /* a trade agreed while the board was showing it (D.pend) is used here, so the team on the clock is the team that picks */
  let dt;const D0=G.draft;if(D0.pend&&D0.pend.n===D0.idx+1){dt=D0.pend;}else{try{dt=draftDayTrade();}catch(e){dt=null;}}delete D0.pend;
  const D=G.draft,tid=D.order[D.idx],r=roster(tid),nd=teamNeeds(tid).slice(0,4).map(n=>n.pos);
  const best=D.pros.map(p=>{const have=r.filter(x=>x.pos===p.pos).length;return {p,v:(p.lo+p.hi)/2*.55+scout(p).mid*.45-(p.rfv||0)+(have<POS[p.pos].n?4:0)+(nd.includes(p.pos)?5-nd.indexOf(p.pos):0)+draftPosV(r,p)-((p.pos==='K'||p.pos==='P')?(have>=1?20:0)+(D.idx<G.teams.length?40:D.idx<G.teams.length*2?15:0):0)+(p.gem?(gemSpot(tid,p)?11+8*Math.max(0,gsk(tid,'dr')):0):(p.pot-scout(p).mid)*Math.max(0,gsk(tid,'dr'))*1.6)-(p.bust?6*Math.max(0,gsk(tid,'dr')):0)+R()*(3+Math.max(0,-gsk(tid,'dr'))*18)};   /* sharp GMs see through scouting noise; weak ones reach */}).sort((a,b)=>b.v-a.v)[0];
  draftPlayer(tid,best.p.id);
  if(dt){(G.wkEv=G.wkEv||[]).push({k:'dtrade',...dt,pid:best.p.id});const l=D.log[D.log.length-1];if(l)l.tr=dt.dn;}
}
function simToUserPick(){while(G.phase==='draft'&&G.draft.order[G.draft.idx]!==G.user)aiPick();}
function autoDraftAll(){while(G.phase==='draft')aiPick();}
function finishDraft(){
  G.draft.pros.forEach(p=>{p.org={t:'u',y:G.year};p.tid=null;p.yrs=0;p.ask=.75;p.askY=ri(1,2);delete p.lo;delete p.hi;p.rk=G.year;G.players.push(p);});
  G.draft.pros=[];G.phase='final';G.fae=null;
  G.picks=(G.picks||[]).filter(p=>p.y>G.year);ensurePicks();aiTradeTick(10);refreshOffers();
  {const pool=G.players.filter(p=>p.tid===null).sort((a,b)=>b.ovr-a.ovr),cut=pool.slice(170);
    if(cut.length){const ids=new Set(cut.map(p=>p.id));G.players=G.players.filter(p=>!ids.has(p.id));archiveRetirees(cut.filter(p=>p.car));}}
  const fa=G.players.filter(p=>p.tid===null).length;for(let i=fa;i<90;i++)genFA(null,52);
  marketTick(false,2);G.teams.forEach(t=>{if(t.id!==G.user)aiManage(t.id,true);});
  addNews('Final roster moves are open. Leftover free agents can be signed.');
}
function kickoff(){
  if(G.user>=0){const issue=rosterIssue(true);if(issue){warn(issue);return;}}
  try{aiAbsorb();}catch(e){softErr('aiAbsorb',e);}
  G.teams.forEach(t=>{if(t.id!==G.user)aiManage(t.id);t.w=t.l=t.pf=t.pa=0;});
  G.players.forEach(p=>{p.s=blankStats();delete p.stm;});
  G.sched=makeSchedule();G.recaps=[];G.prevPower=null;G.week=0;G.phase='regular';G.po=null;G.champ=G.runnerUp=null;G.draft=null;G.lastGame=null;G.offNews=[];G.offQuick=[];G.wkEv=[];G.wkEvW=G.year+'|0';
  addNews(`The ${G.year} season is underway.`);
  try{cached(()=>relTick('kick'));}catch(e){console.error(e);}
}

