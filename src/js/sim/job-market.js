/* ===================== your contract and the job market =====================
   Every job comes with a contract: a number of seasons, the first few of them guaranteed. While a guaranteed season is being played no owner
   can let you go; once the last guaranteed season ends you are judged like anyone else. The team that hires you at the start of a league gives
   five seasons, none guaranteed. When a contract runs out (and you were not let go first), the offseason opens on Job offers: your own team,
   if it still wants you, and every team that wants you make their case, and you choose where to go. How many teams call, how hard they sell
   and what they offer all follow from how the league rates your work (gmResume). */
const ctrEnd=c=>c.s+c.yrs-1;
const ctrNow=()=>G.phase==='done'?G.year+1:G.year;   /* the next season still to be played (the current one, once it has started) */
const ctrLeft=c=>Math.max(0,ctrEnd(c)-ctrNow()+1);
const ctrGLeft=c=>Math.max(0,Math.min(ctrEnd(c)+1,c.s+c.gy)-ctrNow());
function userCtr(){const g=userGM();if(!g||G.user==null||G.user<0||g.tid!==G.user)return null;if(!g.ctr)g.ctr={s:G.phase==='done'?G.year+1:G.year,yrs:5,gy:0};return g.ctr;}
/* how the league rates you as a candidate, 0..4 */
const jobTier=rz=>rz>=84?4:rz>=70?3:rz>=55?2:rz>=40?1:0;
const JOB_TIER=[['Long shot','q6'],['Question marks','q5'],['Solid candidate','q3'],['Respected','q2'],['In demand','q1']];
/* what a team offers: length and guarantees grow with your standing; a weak roster has to buy patience to sell a rebuild, and an owner
   asking you to replace his own GM pays for it in guarantees */
function jobTerms(rz,tid,kind,r){const tr=jobTier(rz),need=1-((strengthMap()[tid])??.5);
  const Y=[[2,3],[3,4],[4,5],[5,6],[6,8]][tr],Gy=[[0,0],[0,1],[0,1],[1,3],[2,4]][tr];
  let yrs=Y[0]+Math.floor(r()*(Y[1]-Y[0]+1)),gy=Gy[0]+Math.floor(r()*(Gy[1]-Gy[0]+1));
  if(need>.62&&tr>=2){yrs++;gy++;}else if(need<.3&&tr<=2)gy=Math.max(0,gy-1);   /* contenders can sell the roster instead */
  if(kind==='poach')gy++;
  yrs=clamp(yrs,2,10);gy=clamp(gy,0,yrs-(tr>=4?0:1));return {yrs,gy};}
/* your own owner's offer, from the same job security that decides firings: secure GMs get more than the market, a warm seat gets a short
   prove-it deal, and an owner who would have fired you does not offer at all */
function jobStayTerms(g,rz,r){const sec=gmSecurity(g)??50,ten=Math.max(1,G.year-g.y0);
  if(sec<34||R()<fireProb(sec,ten)*.9)return null;
  const tr=jobTier(rz);let yrs,gy;
  if(sec>=75){yrs=[3,3,4,5,6][tr]+Math.floor(r()*2);gy=[0,1,1,2,3][tr]+Math.floor(r()*2);}
  else if(sec>=52){yrs=[2,3,4,4,5][tr]+Math.floor(r()*2);gy=[0,0,1,1,2][tr];}
  else{yrs=2+Math.floor(r()*2);gy=0;}
  yrs=clamp(yrs,2,10);gy=clamp(gy,0,yrs-1);return {yrs,gy,sec};}
/* an owner, named the same way every time for his team */
function teamOwner(tid){const r=seeded(tid*7717+29),F=Array.isArray(FIRST)?FIRST:String(FIRST).split(' '),L=Array.isArray(LAST)?LAST:String(LAST).split(' ');
  return {f:F[Math.floor(r()*F.length)],l:L[Math.floor(r()*L.length)],ti:pickS(r,['Owner','Principal owner','Owner and chairman','Owner and CEO'])};}
/* who calls when your contract is up. vac: the jobs open this offseason (fired and retired GMs). Returns the open jobs held for you, or null when
   nobody, your own team included, wants you */
function jobsBuild(vac){const g=userGM();if(!g)return null;const from=G.user,rz=gmResume(g),tr=jobTier(rz),sm=strengthMap(),r=seeded(g.id*131+G.year*17);
  const want=[[0,1],[1,2],[2,3],[3,4],[4,6]][tr],n=want[0]+Math.floor(R()*(want[1]-want[0]+1));
  const pInt=tid=>clamp((rz-22)/50,.12,.95)*((sm[tid]??.5)>.6?clamp((rz-48)/32,.05,1):1);   /* the best rosters only call the best resumes */
  const offers=[],stay=jobStayTerms(g,rz,r);
  if(stay)offers.push({tid:from,kind:'stay',yrs:stay.yrs,gy:stay.gy});
  const open=shuffle(vac.filter(v=>v.t.id!==from&&v.old!==g)),taken=new Set([from]);
  for(const v of open){if(offers.filter(o=>o.kind!=='stay').length>=n)break;if(R()<pInt(v.t.id)){taken.add(v.t.id);
    offers.push({tid:v.t.id,kind:'open',...jobTerms(rz,v.t.id,'open',r),vac:{why:v.why,old:v.old?v.old.id:null,ten:v.ten||0,rec:v.rec||''}});}}
  /* owners on the verge of a change will make it for the right candidate: the better you are, the more secure a GM they will move on from */
  const lim=[26,32,42,54,62][tr],vs=new Set(vac.map(v=>v.t.id));
  const hot=G.teams.filter(t=>!taken.has(t.id)&&!vs.has(t.id)&&gmOf(t.id)&&!gmOf(t.id).user).map(t=>({t,gm:gmOf(t.id),s:gmSecurity(gmOf(t.id))})).filter(x=>x.s!=null&&x.s<lim).sort((a,b)=>a.s-b.s);
  for(const x of hot){if(offers.filter(o=>o.kind!=='stay').length>=n)break;if(R()<pInt(x.t.id)*.85)offers.push({tid:x.t.id,kind:'poach',gm:x.gm.id,...jobTerms(rz,x.t.id,'poach',r)});}
  if(!offers.length)return null;
  G.jobs={y:G.year,from,rz,tr,offers,stayNo:stay?null:1,ten:Math.max(1,G.year-g.y0),nv:vac.length,nh:hot.length};   /* the letters are written once the offseason has settled (jobsWrite) */return new Set(offers.filter(o=>o.kind==='open').map(o=>o.tid));}
/* the letters, written after contracts have rolled over and the other teams have re-signed, so every number in them is the real one */
function jobsWrite(){const J=G.jobs,g=userGM();if(!J||!g||J.y!==G.year)return;J.offers.forEach(o=>{if(o.reasons)return;try{Object.assign(o,jobPitch(o,J,g));}catch(e){console.error(e);o.reasons=[];o.open='';o.close='';o.eff=0;}});
  J.offers.sort((a,b)=>(b.kind==='stay')-(a.kind==='stay')||b.eff-a.eff||b.gy-a.gy||b.yrs-a.yrs);}
const jobHeld=tid=>!!(G.jobs&&G.jobs.offers.some(o=>o.kind==='open'&&o.tid===tid));
/* how hard a team is selling: your standing, how badly they need you, and whether they are firing someone to make room */
function jobEffort(o,J){const need=1-((strengthMap()[o.tid])??.5);return clamp(J.tr+(need>.6?1:0)+(o.kind==='poach'?1:0)+(o.kind==='stay'&&o.gy>=2?1:0)-(o.kind==='stay'&&!o.gy&&o.yrs<=3?1:0),0,5);}
const JOB_EFF=['Taking a flyer','Kicking the tires','Interested','Serious interest','Full-court press','All in'];
/* ---- the pitch: a letter from the owner, built from what is actually true about the team and about you ---- */
function jobPitch(o,J,g){
  const tid=o.tid,t=T(tid),r=seeded(tid*977+G.year*13+g.id),N=G.teams.length,stay=o.kind==='stay',poach=o.kind==='poach',tr=J.tr;
  const ovr=x=>teamRatings(x).ovr,rk=1+G.teams.filter(x=>ovr(x.id)>ovr(tid)).length,ros=roster(tid);
  const mid=p=>{try{return scout(p).mid;}catch(e){return p.pot||p.ovr;}};
  const qb=ros.filter(p=>p.pos==='QB').sort((a,b)=>b.ovr-a.ovr)[0];
  const young=ros.filter(p=>p.age<=25&&p.pos!=='K'&&p.pos!=='P'&&(p.ovr>=74||mid(p)>=80)).sort((a,b)=>(b.ovr+mid(b))-(a.ovr+mid(a)));
  const stars=ros.filter(p=>p.ovr>=86&&p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr);
  const room=capRoom(tid),roomRk=1+G.teams.filter(x=>capRoom(x.id)>room).length,ex=ros.filter(p=>p.yrs<=0).length;
  const ord=draftOrd(),firsts=(G.picks||[]).filter(p=>p.y===G.year&&p.rd===1&&p.own===tid).map(p=>ord.indexOf(p.orig)+1).filter(x=>x>0).sort((a,b)=>a-b);
  const nextF=(G.picks||[]).filter(p=>p.y===G.year+1&&p.rd===1&&p.own===tid).length;
  const L=G.lot&&G.lot.y===G.year?G.lot:null,jump=L&&firsts[0]&&L.pre.indexOf(L.ord[firsts[0]-1])>=0?L.pre.indexOf(L.ord[firsts[0]-1])+1-firsts[0]:0;
  const div=G.teams.filter(x=>x.conf===t.conf&&x.div===t.div&&x.id!==tid),divAvg=div.reduce((a,x)=>a+ovr(x.id),0)/Math.max(1,div.length);
  const lgAvg=G.teams.reduce((a,x)=>a+ovr(x.id),0)/N,weakDiv=div.length&&divAvg<=lgAvg-1.5;
  const titles=wxTitles(tid),lastT=(G.history||[]).filter(h=>h.champ===tid).map(h=>h.year).pop(),hist=t.hist||[],lastPO=hist.filter(h=>h.seed>0).map(h=>h.y).pop();
  const lg=lgAge(),rec=`${t.w}–${t.l}`,wp=pct(t),prev=hist[hist.length-2];
  const cr=gmRecord(g),oldT=T(J.from),oc=gmRecord(g,J.from),yrs=g.yrs.slice(),pn=p=>`${p.pos} ${fname(p)}`;
  const best=yrs.map(y=>({y,d:y.w/Math.max(1,y.w+y.l)-(y.ex??.5)})).sort((a,b)=>b.d-a.d)[0];
  const mine=stay?ros.filter(p=>p.org&&p.org.t==='d'&&p.org.tid===tid&&p.org.y>=g.y0):[];
  const R0=[];const add=(s,h,x)=>{if(h&&x)R0.push({s:s+r()*6,h,t:x});};
  /* --- the team --- */
  if(rk<=6)add(70,pickS(r,['A roster built to win now','Ready to contend on day one','The talent is already here']),`We finished the year with the ${['','best','second-best','third-best','fourth-best','fifth-best','sixth-best'][rk]} roster in the league by overall rating (${Math.round(ovr(tid))}). ${pickS(r,['You would not be rebuilding. You would be finishing the job.','The pieces are in place; we need the person to put them over the top.','Nobody has to sell you on a five-year plan.'])}`);
  else if(rk<=12)add(48,'More talent than the record shows',`Our roster ranks ${ordn(rk)} of ${N} in overall rating, ${wp<.5?`better than a ${rec} season suggests`:'and still climbing'}. ${pickS(r,['It is closer than people think.','A couple of right moves and this team is in the playoffs.'])}`);
  if(qb&&qb.ovr>=80&&qb.age<=31)add(64,`The quarterback is already here`,`${fname(qb)} is ${qb.age} and rated ${qb.ovr}. ${pickS(r,['Most teams spend a decade looking for that. You would start with one.','The hardest position in the sport is solved.','You would never have to wonder who is under center.'])}`);
  else if((!qb||qb.ovr<72)&&firsts[0]&&firsts[0]<=6)add(60,'Pick your quarterback',`We have no long-term answer at quarterback, and we pick No. ${firsts[0]}. ${pickS(r,['You would choose the face of this franchise yourself.','The next great one could be your call, and yours alone.'])}`);
  if(young.length>=3)add(58,pickS(r,['A young core on the way up','Youth on the rise','The future is already on the roster']),`${andList(young.slice(0,3).map(p=>`${pn(p)} (${p.age})`))} are all 25 or younger. ${pickS(r,['They get better every year, and so will this team.','The best years of this roster are ahead of it.','Their next contracts would be yours to write.'])}`);
  else if(young.length===2)add(40,'Two cornerstones in place',`${andList(young.map(p=>`${pn(p)} (${p.age})`))} ${pickS(r,['are the kind of young players you build around.','give you a head start most rebuilds never get.'])}`);
  if(stars.length&&!(qb&&stars[0]===qb&&qb.ovr>=80&&qb.age<=31))add(52,`Build around ${fname(stars[0])}`,`${pn(stars[0])} is rated ${stars[0].ovr}${stars.length>1?`, and ${pn(stars[1])} is ${stars[1].ovr}`:''}. ${pickS(r,['There are not many players like that in this league.','You would start with a star most GMs only dream of.'])}`);
  if(firsts.length){const f=firsts[0];if(f<=5)add(66,`The No. ${f} pick is yours`,`${jump>=2?`The lottery jumped us from No. ${f+jump} to No. ${f}. `:''}${f===1?'You would make the first pick in the draft.':`You would be on the clock in the top five.`} ${firsts.length>1?`We also own No. ${firsts[1]}. `:''}${pickS(r,['A franchise player could walk in the door this spring.','That is where this turns around.'])}`);
    else if(firsts.length>1)add(54,'Extra first-round picks',`We hold ${nWord(firsts.length)} first-rounders this spring (Nos. ${andList(firsts)})${nextF>1?` and ${nWord(nextF)} more next year`:''}. ${pickS(r,['That is ammunition: draft, or trade up for whoever you want.','Capital to build it your way.'])}`);
    else if(f<=10)add(36,`A top-ten pick`,`We pick No. ${f}. ${pickS(r,['A real starter comes in on day one.','Your first big decision would come early.'])}`);}
  else if(nextF>=2)add(44,'Picks in the bank',`We own ${nWord(nextF)} first-round picks next year. ${pickS(r,['The future is already stocked.','Room to move when you see the right deal.'])}`);
  if(roomRk<=6&&room>8)add(56,pickS(r,roomRk===1?['The biggest checkbook in the league','Money to spend']:['Money to spend','Cap space to burn']),`${money(room)} in cap room, ${roomRk===1?'the most in the league':`${ordn(roomRk)} in the league`}. ${pickS(r,[...(roomRk===1?['Free agency opens with you holding the biggest checkbook.']:[]),'Anyone you want on the market, you can afford.','You would not inherit somebody else\'s bad contracts.'])}`);
  if(ex>=12&&wp<.5)add(34,'A clean slate',`${ex} contracts expire right now. ${pickS(r,['You would decide who stays and who goes, from the start.','This roster would be yours, not your predecessor\'s.'])}`);
  if(weakDiv)add(38,'A division you can win',`Our division rivals average a ${Math.round(divAvg)} rating, one of the weaker groups in the league. ${pickS(r,['Six games a year against teams you can beat.','The road to a home playoff game runs through here.'])}`);
  if(titles)add(30+titles*6,titles>1?`${nWord(titles)[0].toUpperCase()+nWord(titles).slice(1)} championships`:'A championship franchise',`${titles>1?`We have won ${nWord(titles)} ${CUP} titles`:`We won the ${CUP}`}${lastT?`, the last in ${lastT}`:''}. ${pickS(r,['This city knows what winning looks like and expects it.','The standard here is a parade.'])}`);
  else if(lastPO&&G.year-lastPO>=4)add(32,'Be the one who ends the drought',`We have not made the playoffs since ${lastPO}. ${pickS(r,['The GM who changes that becomes a legend here.','Win here and they will name a street after you.'])}`);
  else if(!lastPO&&lg>=4)add(32,'Make history',`This franchise has never been to the playoffs. ${pickS(r,['Be the first, and you will never pay for a meal in this town again.','The first one is the one they remember.'])}`);
  if(prev&&hist.length&&wp-prev.w/Math.max(1,prev.w+prev.l)>=.15)add(34,'Momentum',`We went from ${prev.w}–${prev.l} to ${rec}. ${pickS(r,['Something is building here.','The arrow is pointing up.'])}`);
  if(hist.length&&hist[hist.length-1].seed>0&&!stay)add(36,'A playoff team',`We made the playoffs last year at ${rec}. ${pickS(r,['We are not asking you to start over.','You would inherit a winner.'])}`);
  if(!stay&&oldT&&t.conf===oldT.conf&&t.div===oldT.div)add(30,'You know this division',`You spent ${plz(oc.n||1,'season')} in this division with ${oldT.city}. ${pickS(r,['Nobody knows these rivals better.','You know exactly how to beat every team in it.'])}`);
  /* --- the deal --- */
  if(o.gy>=2)add(40+o.gy*6,pickS(r,['Real patience','Job security, in writing','Time to build it right']),`${o.gy} guaranteed seasons. ${pickS(r,['Nobody can touch your job while you build it the right way.','Build it right, not fast. I mean that.','No owner in this league will give you more security.'])}`);
  if(o.yrs>=7)add(34,'A long runway',`${aOf(o.yrs+'')==='an'?'An':'A'} ${o.yrs}-year deal. ${pickS(r,['This is not a tryout. It is a commitment.','I want this to be the last job you ever take.'])}`);
  if(poach){const gm0=gmById(o.gm);if(gm0)add(62,'Prepared to make a change',`${gmName(gm0)} runs our front office today. ${pickS(r,['Say yes and that changes tomorrow.','I would make that call for you, and only for you.','I have not told anyone else this.'])}`);}
  add(14+r()*4,pickS(r,['Full control of football operations','Your call on every roster move','No one between you and me']),pickS(r,['Draft, trades, free agency: the final word is yours.','You would report to me and nobody else.','I sign the checks. You make the decisions.']));
  /* --- you --- */
  if(stay){if(mine.length>=3)add(50,'You built this',`${plz(mine.length,'player')} on this roster ${mine.length===1?'is':'are'} your draft picks${mine[0]?`, led by ${pn(mine.slice().sort((a,b)=>b.ovr-a.ovr)[0])}`:''}. ${pickS(r,['Nobody else should get to finish what you started.','You should be the one to see it through.'])}`);
    add(44,'Continuity',`${plz(oc.n||1,'season')} together${oc.po?`, ${plz(oc.po,'playoff trip')}`:''}${oc.gb?` and ${plz(oc.gb,'title')}`:''}. ${pickS(r,['The players know you and trust you.','Why start over somewhere else?','We know each other. That counts for something.'])}`);
    if(oc.po&&!oc.gb)add(40,'Unfinished business',`We have been to the playoffs ${nWord(oc.po)} time${oc.po===1?'':'s'} together. ${pickS(r,['The trophy is the only thing left.','Let us go get the one that matters.'])}`);}
  else{if(cr.gb)add(48+cr.gb*6,'You know how to win it all',`${cr.gb>1?`${nWord(cr.gb)[0].toUpperCase()+nWord(cr.gb).slice(1)} ${CUP} titles`:`A ${CUP} title`} on your resume. ${pickS(r,['That is exactly what we are missing.','Every owner in the league wants what you have done.'])}`);
    else if(cr.po>=2)add(42,pickS(r,['Your track record','You win everywhere you go','Proven winner']),`${plz(cr.po,'playoff trip')} in ${plz(cr.n,'season')}. ${pickS(r,['You make teams better, and we have noticed.','That kind of consistency is rare.'])}`);
    if(best&&best.d>=.12)add(38,'What you did in '+T(best.y.tid).city,`In ${best.y.y} you went ${best.y.w}–${best.y.l} with a roster nobody expected much from. ${pickS(r,['We want that here.','That is the season that put you on our list.'])}`);
    if(tr<=1)add(26,'A second chance',`${pickS(r,['I know the last few years did not go the way you wanted.','People around the league have their doubts.'])} ${pickS(r,['I do not. Come prove them wrong.','I think a fresh start is what you need, and what we need.'])}`);}
  /* the strongest selling points, as many as the team's effort allows; a contender needs fewer words than a rebuild */
  const eff=jobEffort(o,J),k=clamp(3+Math.round(eff*.8),3,7);
  const reasons=R0.sort((a,b)=>b.s-a.s).slice(0,k).map(({h,t})=>({h,t}));
  /* the opening and the sign-off */
  const bad=wp<.4,good=wp>=.6||rk<=6;
  const open=stay?pickS(r,eff>=3?[`I am not letting another owner have you. Here is why you should stay.`,`You have done everything I asked when I hired you. I want to keep it going.`,`Before you take a single call, hear me out.`]:[`It has been a mixed run, and I will be honest about that. But I want you back, on these terms.`,`We have work left to do together, if you want it.`])
    :poach?pickS(r,[`I will be direct: we have a general manager. For you, I am prepared to change that.`,`This call is confidential. I want you running my team.`])
    :tr<=1?pickS(r,[`I know how the last few years went. I also know what you are capable of.`,`Plenty of owners would not make this call. I am making it.`])
    :bad?pickS(r,[`I will not pretend we are close. We went ${rec}, and I own that. Here is why this is still the best job on the market.`,`We were ${rec}. That is why I am calling you, and not somebody cheaper.`])
    :good?pickS(r,[`We are closer than people think, and you are the missing piece.`,`This team is ready to win. I want the right person making the calls.`])
    :pickS(r,[`We are stuck in the middle and I am tired of it. Here is my case.`,`I have watched your work closely. Let me tell you why you belong here.`]);
  const close=eff>=4?pickS(r,[`Name the day and the plane is yours.`,`Whatever you need to say yes, ask.`,`I will be waiting by the phone.`]):eff>=2?pickS(r,[`I hope to hear from you soon.`,`Take your time. But not too much.`,`The offer is real. I hope you take it.`]):pickS(r,[`Think it over.`,`The offer stands until you decide.`]);
  return {reasons,open,close,eff};}

/* you sign with one of the teams on Job offers */
function jobsSign(tid){const J=G.jobs,g=userGM();if(!J||!g)return null;const o=J.offers.find(x=>x.tid===tid);if(!o)return null;
  G.jobs=null;J.offers.filter(x=>x.kind==='open'&&x.tid!==tid).forEach(x=>awayRelease(x.tid,x.vac));
  g.ctr={s:G.year,yrs:o.yrs,gy:o.gy};
  if(o.kind==='stay'){addNews(`Signed a ${o.yrs}-year extension with the ${T(tid).city} ${T(tid).name}${o.gy?` (${o.gy} guaranteed)`:''}.`);return 'stay';}
  const from=J.from,t=T(tid);let old=null;
  if(o.kind==='poach'){const x=gmOf(tid);if(x&&!x.user){old={id:x.id,ten:Math.max(1,G.year-x.y0),rec:`${t.w}–${t.l}`};x.firedY=G.year;x.lastTid=tid;x.tid=null;x.idle=0;}}
  g.lastTid=from;g.tid=tid;g.y0=G.year;g.idle=0;gmSync(t);G.user=tid;
  (G.wkEv=G.wkEv||[]).push({k:'gm',tid,why:o.kind==='poach'?'fired':(o.vac&&o.vac.why)||'ret',old:o.kind==='poach'?(old&&old.id):(o.vac&&o.vac.old),ten:o.kind==='poach'?(old&&old.ten)||0:(o.vac&&o.vac.ten)||0,rec:o.kind==='poach'?(old&&old.rec)||'':(o.vac&&o.vac.rec)||'',gid:g.id,pur:J.offers.filter(x=>x.tid!==tid&&x.kind!=='stay').slice(0,3).map(x=>x.tid).filter(x=>gmOf(x)).map(x=>({tid:x,gid:gmOf(x).id}))});
  userDesk(tid);
  awayRelease(from,{why:'left',old:g.id,ten:J.ten||1,rec:''});   /* your old team hires your successor and gets on with its offseason */
  return 'move';}
/* you turn every offer down and walk away: out of work, on the beach */
function jobsWalk(){const J=G.jobs,g=userGM();if(!J||!g)return;G.jobs=null;J.offers.filter(x=>x.kind==='open').forEach(x=>awayRelease(x.tid,x.vac));
  const t=T(J.from),rc=gmRecord(g,t.id),ten=Math.max(1,G.year-g.y0);
  g.firedY=G.year;g.lastTid=t.id;g.tid=null;g.idle=0;
  G.away={y0:G.year,from:t.id,rec:`${t.w}–${t.l}`,ten,tot:`${rc.w}–${rc.l}`,po:rc.po,gb:rc.gb,stage:'fired',why:'walk',calls:[],i:0,offers:[],hold:[],vac:{},cap0:capNow()};G.user=-1;
  awayRelease(t.id,{why:'left',old:g.id,ten,rec:`${t.w}–${t.l}`});}
/* PROGRESS BARS THAT FLOW. The season sim and the year on the beach move the bar in steps (a week, a phase), with the game's work
   in between, so a bar that jumps to each step looked choppy. Now the bar glides from one step to the next over about the time a
   step takes (measured as it goes), and it moves by transform, which the browser keeps animating even while the next week is
   being played. */
function smoothBar(b,pct){if(!b)return;const now=performance.now(),last=b.__t||0;b.__t=now;
  const gap=last?Math.min(900,Math.max(60,now-last)):250;b.__e=b.__e?b.__e*.6+gap*.4:gap;
  b.style.transitionDuration=Math.round(b.__e*1.1)+'ms';b.style.transform=`translateX(${(clamp(pct,0,100)-100).toFixed(2)}%)`;}
/* a year goes by without you, a piece at a time so the screen can keep up */
let awayT=null;
function awayStep(){const ph=G.phase;
  if(ph==='resign'){(G.away.hold||[]).slice().forEach(x=>awayRelease(x));startFA();}
  else if(ph==='fa'){if(G.fae&&G.fae.stage==='offer')resolveFA();goToDraft();}
  else if(ph==='draft'){for(let i=0;i<16&&G.phase==='draft';i++)aiPick();}
  else if(ph==='final')kickoff();
  else if(ph==='regular')playWeek();
  else if(ph==='playoffs')playRound();
  else if(ph==='done'){startOffseason();return true;}
  return false;}
/* how far through the year the beach sim is, from the phase it has reached */
function awayPct(){const ph=G.phase,N=(G.sched||[]).length||15,nd=G.draft&&G.draft.order?G.draft.order.length:1;
  const v=ph==='resign'?3:ph==='fa'?8:ph==='draft'?10+12*((G.draft&&G.draft.idx)||0)/nd:ph==='final'?23:ph==='regular'?25+60*G.week/N:ph==='playoffs'?86+4*((G.po&&G.po.round)||0):100;return Math.min(100,Math.round(v));}
/* during the sim only the bar and the line under it change; the rest of the page (and the beach) is left alone */
function awaySimUI(){const b=$('bcBar'),l=$('bcLab');if(!b||!l){render();return;}smoothBar(b,awayPct());
  const t=({resign:'Teams are re-signing their players',fa:'Free agency opens without you',draft:'The draft comes and goes',final:'Training camps open',regular:`Week ${Math.min(G.week+1,(G.sched||[]).length||15)} of the season`,playoffs:'The playoffs are on TV',done:'Another champion is crowned'}[G.phase]||'Time passes')+'…';if(l.textContent!==t)l.textContent=t;
  const y=document.querySelector('#main .bc-yr');if(y&&y.dataset.y!==String(G.year))render();}
function awayRun(){clearTimeout(awayT);const A=G.away;if(!A||A.stage!=='sim')return;
  let done=false;try{done=awayStep();}catch(e){console.error(e);}
  A.prog=(A.prog||0)+1;
  if(done||A.prog>400||!G.away){if(G.away){G.away.stage='beach';G.away.prog=0;}UI.poMoment=null;UI.poAnim=null;UI.poFresh=false;save();render();return;}
  awaySimUI();awayT=setTimeout(awayRun,40);}
