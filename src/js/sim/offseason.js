/* the cap moves in step with league salaries. It looks ahead: payrolls drift toward what rosters are worth at today's market prices as old deals expire,
   so the cap steers that market value (or actual payrolls, if higher) toward about 92% of the cap. Up to +6% a year; when both are well below it,
   the cap eases down, at most 2% a year, so unused space doesn't pile up. */
function capGrow(){const c0=capNow(),n=G.teams.length,avg=G.teams.reduce((t,x)=>t+payroll(x.id),0)/n,mkt=G.players.reduce((t,p)=>t+(p.tid!=null&&!p.ret?askSalary(p):0),0)/n;
  const g=clamp(1+(Math.max(avg,mkt*.97)/.92/c0-1)*.6,.98,1.06);
  G.cap=Math.round(c0*g*10)/10;(G.capHist=G.capHist||[]).push({y:G.year+1,cap:G.cap});
  (G.wkEv=G.wkEv||[]).push({k:'capup',from:c0,to:G.cap});addNews(`The salary cap ${g>=1?'rises':'dips'} to ${money(G.cap)} for ${G.year+1} (${g>=1?'+':''}${((g-1)*100).toFixed(1)}%).`);}
function startOffseason(){
  G.players.forEach(p=>{if(p.neg&&p.neg.ext)delete p.neg;});   /* unfinished extension talks never carry into the next contract year */
  try{capGrow();}catch(e){softErr('capGrow',e);}
  syncHistOvr();
  G.year++;G.phase='resign';G.lastGame=null;
  try{runLottery();}catch(e){console.error(e);}
  try{G.offPre={y:G.year,ovr:Object.fromEntries(G.teams.map(t=>[t.id,teamRatings(t.id).ovr])),st:Object.fromEntries(G.teams.map(t=>[t.id,starterIds(t.id)]))};}catch(e){softErr('offseason snapshot',e);}G.wkEv=(G.wkEv||[]).filter(e=>e.k==='capup');
  const gone=[];
  G.players.forEach(p=>{if(p.tid===null)delete p.neg;delete p.spurn;if(p.inj)delete p.inj;progress(p);
    const retire=retireAge(p)||(p.age>=30&&p.ovr<50&&R()<.5)||(p.tid===null&&(p.age>=retFA(p)||p.ovr<45));
    delete p.retPlan;
    if(retire){p.ret=true;if(p.tid===G.user)gone.push(p);}});
  G.offNews=[];G.offQuick=[];
  G.players.filter(p=>p.ret&&(p.hist||[]).length).map(p=>({p,o:hofOdds(p)})).filter(x=>x.o>=.3||x.p.ovr>=84).sort((a,b)=>b.o-a.o).slice(0,3).forEach(x=>G.wkEv.push({k:'retire',p:x.p}));
  try{careerMigrate();gmSeasonEnd();gmCarousel();skYear();}catch(e){console.error(e);}
  hofConsider(G.players.filter(p=>p.ret));archiveRetirees(G.players.filter(p=>p.ret));
  G.players=G.players.filter(p=>!p.ret);
  gone.forEach(p=>addNews(`${p.pos} ${fname(p)} retired at ${p.age}.`));
  G.players.forEach(p=>{if(p.tid!==null)p.yrs--;});G.dead=(G.dead||[]).filter(d=>d.y>=G.year);
  for(let i=0;i<3;i++)randomSuspensions(.7);
  try{cached(()=>relTick('off'));}catch(e){console.error(e);}   /* the season's last word on morale (a title run, a missed postseason) lands before talks open */
  {const sm=strengthMap();G.teams.forEach(t=>roster(t.id).filter(p=>p.yrs<=0).forEach(p=>negInit(p,t.id,sm)));}
  {const sm=strengthMap();G.players.forEach(p=>{delete p.req;});
    const umd=p=>p.tid===G.user?moraleEnd(p):0;
    G.players.filter(p=>p.tid!=null&&p.yrs<=0&&p.neg&&(p.tid===G.user||p.ovr>=75)).forEach(p=>{const md=umd(p),base=.1+(sm[p.tid]<.4?.18:0);if(p.tid===G.user?md<=MOR_BAD:R()<base){   /* your players: only morale decides who walks */p.neg.leave=true;p.neg.walk=true;
      if(p.tid===G.user)addNews(`${p.pos} ${fname(p)} wants a change of scenery and will not re-sign.`);}});
    G.players.filter(p=>p.tid!=null&&p.tid!==G.user&&p.yrs>0&&p.ovr>=78&&!p.req).forEach(p=>{if(R()<.03+(sm[p.tid]<.4?.06:0)){p.req=true;
      addNews(`${p.pos} ${fname(p)} (${T(p.tid).abbr}) has requested a trade.`);(G.wkEv=G.wkEv||[]).push({k:'req',pid:p.id,tid:p.tid});
      }});
    /* your own unhappiest star under contract may ask you for a trade */
    if(G.user>=0)roster(G.user).filter(p=>p.yrs>0&&p.ovr>=78&&!p.req&&umd(p)<=MOR_BAD).sort((a,b)=>umd(a)-umd(b)).slice(0,1).forEach(p=>{if(R()<.6){p.req=true;
      addNews(`${p.pos} ${fname(p)} is unhappy and has asked you for a trade.`);(G.wkEv=G.wkEv||[]).push({k:'req',pid:p.id,tid:p.tid});}});}
  {let n=0;G.teams.forEach(t=>{if(t.id===G.user||n>=2)return;const rm=capRoom(t.id);if(rm<-1&&gsk(t.id,'cap')<-.25){n++;(G.wkEv=G.wkEv||[]).push({k:'captrouble',tid:t.id,room:rm});}});}
  G.teams.forEach(t=>{if(t.id!==G.user&&!(G.away&&(G.away.hold||[]).includes(t.id))&&!jobHeld(t.id)){if(ECO.opt)aiOption(t.id);aiCapCleanup(t.id);aiResign(t.id);try{aiExtend(t.id);}catch(e){softErr('aiExtend',e);}}});   /* a team waiting on your answer leaves its expiring deals for its next GM */
  const n=G.user>=0?roster(G.user).filter(p=>p.yrs<=0).length:0;
  addNews(n?`${n} of your contracts expired. Decide who to re-sign.`:'No contracts expired this offseason.');
  jobsWrite();
  {const c=userCtr();if(c&&!G.jobs&&ctrLeft(c)===1)addNews('This is the final season of your contract. What teams offer next comes down to your reputation.');}
}
/* what a player asks to re-sign. The market ask, moved by the team's strength, his morale (your players only) and, for veterans, by how much he likes the franchise.
   The organizational discount only fills the room left under the cap on discounts (12%, 7% for a loyal player who also takes a little less), and never takes back
   a morale discount he already gives. `u` is the price before that discount, used to keep an AI GM's own skill discount from stacking on top of it. */
function negPrice(p,tid,sm,loyal){
  const str=(sm||strengthMap())[tid],rnd=seeded(p.id*31+G.year)(),A=askSalary(p);
  const mu=tid===G.user?clamp(moraleEnd(p)+10,-60,80)/1000:0;
  const prem=.1*(1-str)-.03+(p.ovr>=80?.05:0)-(p.age>=32?.05:0)+(rnd-.5)*.08-mu;   /* morale: happy players give up to 8% off, unhappy ones ask up to 6% more */
  let extra=0;
  if(ECO.disc&&p.age>=28){const pr=faPrefs(p),org=clamp(pr.win*(str-.5)*.12+pr.leg*orgLeg(tid)*.05,0,.08);extra=Math.max(0,Math.min(org,(loyal?.07:.12)-Math.max(0,mu)));}
  const d=dealMax(Math.max(.75,A*(1+prem-extra))),u=dealMax(Math.max(.75,A*(1+prem+Math.max(0,mu))));
  /* your Cap skill: the same discount a computer GM's cap skill gets, up to 10%, and with the organizational discount never more than 12% off the undiscounted price */
  const cs=tid===G.user?usk('cap'):0,dd=cs?Math.min(d,dealMax(Math.max(.75,d*(1-.1*cs),ECO.disc?u*.88:0))):d;
  return {d:dd,u};
}
function negInit(p,tid,sm){
  const str=(sm||strengthMap())[tid];
  const loyal=tid===G.user&&moraleEnd(p)>=MOR_HI;   /* happy here: asks less, and takes a little less than that */
  const walk=tid===G.user?moraleEnd(p)<=MOR_LO:seeded(p.id*17+G.year)()<(p.ovr>=78&&str<.45?.35:p.ovr>=70?.08:.03);   /* your players lean toward free agency only when unhappy */
  const q=negPrice(p,tid,sm,loyal);
  p.neg={d:q.d,u:q.u,y:clamp(contractYears(p),1,5),tries:0,walk,...(loyal?{loyal:1}:{})};
}
function negInitFA(p){
  p.neg={d:r2(Math.max(.75,p.ask||askSalary(p))),y:inSeason()?1:clamp(p.askY||contractYears(p),1,4),tries:0,walk:false,fa:1};
}
function negLike(p,amt,yrs){
  const N=p.neg,dy=yrs-N.y;let l=amt/N.d;
  if(p.age>=30)l+=dy<0?dy*.06:dy*.02;
  else if(p.age<=26&&scout(p).mid-p.ovr>=4)l-=dy>0?dy*.04:-dy*.01;
  else l-=N.fa&&N.y===1&&dy>0&&inSeason()?0:Math.abs(dy)*.03;
  return l-(N.walk?.1:0)+(N.loyal?.05:0);
}
const negChance=l=>Math.pow(clamp((l-.9)/.1,0,1),1.6);
const negMood=c=>c>=.99?'Ready to sign':c>=.7?'Interested':c>=.35?'Considering it':c>0?'Unhappy':'Insulted';
function afterResign(){if(G.jobs)return;if(G.phase==='resign'&&!roster(G.user).some(p=>p.yrs<=0)){startFA();UI.sheet=null;}}
/* the talks are settled: the sheet stays up long enough to show the result beside his name, then closes itself */
let negT=null;
function negDone(S,ok,fa,N){S.done={ok,fa,N};S.msg='';clearTimeout(negT);
  /* he said yes: his row under the sheet swipes out to the right straight away */
  if(ok&&!S.ext&&G.phase==='resign'){const b=document.querySelector(`.rslist .rsrow [data-v="${S.id}"]`),row=b&&b.closest('.rsrow');if(row&&!row.__out){row.__out=1;const nb=row.querySelector('[data-act="negOpen"]');row.querySelectorAll('button').forEach(x=>{x.disabled=true;if(x!==nb)x.classList.add('is-muted');});if(nb){nb.classList.add('is-accepted');nb.innerHTML=ACC_OK;}rsExit(row,1,()=>row.remove());}}
  negT=setTimeout(()=>{if(UI.sheet===S)UI.sheet=null;if(!S.ext)afterResign();save();render();},1700);}
function negSubmit(pid){
  const p=G.players.find(x=>x.id===pid),S=UI.sheet;if(!p||!p.neg||!S||S.done)return;
  const isFA=p.tid===null;
  if(r2(S.ext?S.amt-p.salary:S.amt)>capRoom(G.user)){S.msg=`Not enough cap room. You have ${money(capRoom(G.user))}.`;return;}
  if(isFA&&roster(G.user).length>=RMAX+(inSeason()?0:12)){S.msg='Your roster is full. Release someone first.';return;}
  if(R()<negChance(negLike(p,S.amt,S.yrs))){
    if(isFA){p.tid=G.user;logTx({k:'sign',tid:G.user,pid:p.id,txt:`${cn(T(G.user))} signed ${p.pos} ${fname(p)} (${p.ovr}) for ${money(S.amt)} × ${S.yrs} yr.`});}
    if(S.ext){const N0={...p.neg};p.salary=S.amt;p.yrs=S.yrs;delete p.neg;delete p.opt;addNews(`Extended ${p.pos} ${fname(p)}: ${money(p.salary)} × ${S.yrs} yr.`);logTx({k:'sign',tid:G.user,pid:p.id,txt:`${cn(T(G.user))} extended ${p.pos} ${fname(p)} (${p.ovr}): ${plz(S.yrs,'year')}, ${money(S.amt)} per season.`});negDone(S,1,false,N0);return;}
    const N0={...p.neg};p.salary=S.amt;p.yrs=S.yrs+(G.phase==='done'?1:0);delete p.neg;delete p.opt;addNews(`${isFA?'Signed':'Re-signed'} ${p.pos} ${fname(p)}: ${money(p.salary)} × ${S.yrs} yr.`);if(!isFA)logTx({k:'sign',tid:G.user,pid:p.id,txt:`${cn(T(G.user))} re-signed ${p.pos} ${fname(p)} (${p.ovr}) for ${money(p.salary)} × ${S.yrs} yr.`});negDone(S,1,isFA,N0);return;}
  p.neg.tries++;p.neg.d=r2(p.neg.d*1.05);
  if(p.neg.tries>=2){const N0={...p.neg};
    if(S.ext){p.extNo=G.year;delete p.neg;addNews(`${p.pos} ${fname(p)} turned down an extension and will play out his contract.`);negDone(S,0,false,N0);return;}   /* nothing is lost: he is still under contract */
    if(isFA){p.neg.closed=true;negDone(S,0,isFA,N0);return;}
    addNews(`${p.pos} ${fname(p)} broke off talks and will test free agency.`);toFA(p);negDone(S,0,isFA,N0);return;}
  S.msg=`He turned it down and raised his price. One more offer before ${S.ext?'talks end':isFA?'he moves on':'he walks'}.`;
}
const reserve=(tid,n)=>Math.max(4,(48-n)*.85);
/* ---- AI re-signing ----
   A team re-signs an expiring player when three things hold. He is wanted: he starts, or beats the man behind him. He is worth the money: his expected rating over the deal
   (growth for the young, decline after his peak, seen sharply or blurrily depending on the GM's eye for talent) priced at the market must cover what he asks. And passing on him must be
   the better use of the money: a starter who would leave a hole is worth a small premium because the replacement is not free, and idle cap space has no better use, so a team with room to spare
   forgives a modest overpay while a team up against the cap does not. Disciplined GMs demand a margin, reckless ones overpay (and weak ones still let good players walk).
   rt = worth/price a neutral GM needs, rp = how much a vacancy at a starting spot forgives, rc = how much fully idle cap forgives, age = oldest player any team will re-sign.
   Tried and rejected (6 seeds x 25 seasons): shorter deals for decliners and longer deals for risers (every deal that expires early is another chance to lose the player, and long deals lock talent
   in the top teams), ordering scarce cap by surplus, a flat gate with no cap or vacancy forgiveness (bottom teams lost their stars to the best teams in free agency). */
const RSN={on:1,rt:.86,rp:.10,rc:.16,age:35};
function projOvr(p,t){   /* expected rating t seasons out, on the development curve: the young close on their ceiling fast, primes hold, then decline */
  let v=p.ovr;for(let k=0;k<t;k++){const tp=p.pk-(p.age+k);if(tp>0)v+=Math.max(0,p.pot-v)*devUp(tp)*.85;else v-=devDn(tp)*posDn(p)*1.2;}return v;}
function resignWorth(tid,p,L){ensureDev(p);const dr=Math.max(0,gsk(tid,'dr')),pot=Math.max(p.ovr,p.pot*dr+scout(p).mid*(1-dr)),q={...p,pot};let s=0;
  for(let t=1;t<=L;t++)s+=askSalary({...p,ovr:Math.round(projOvr(q,t))});return s/L;}   /* average price of the player he is expected to be over each year of the deal */
function aiResign(tid){
  const keep=roster(tid).filter(p=>p.yrs>0),cs0=gsk(tid,'cap');
  roster(tid).filter(p=>p.yrs<=0).map(p=>{if(!p.neg)negInit(p,tid);
    const at=keep.filter(x=>x.pos===p.pos).sort((a,b)=>b.ovr-a.ovr),st=POS[p.pos].start,bar=at.length<st?40:at[st-1].ovr;
    const dev=p.age<=25&&scout(p).mid>=70?6:0;
    const cs=gsk(tid,'cap'),w=Math.max(0,cs),b=Math.max(0,-cs);ensureDev(p);
    /* sharp GMs know who is about to decline and let him go; weak ones pay for the name */
    const agePen=Math.max(0,p.age-31)*2*(1-w)+Math.max(0,p.age-p.pk)*3.2*(p.dvd||1)*posDn(p)*w;
    const score=Math.max(0,p.ovr-bar)*POS_W[p.pos]+dev-agePen*(1-.6*b);
    const amt=dealMax(Math.max(.75,p.neg.d*(p.neg.walk?1.1:1)*(1-.1*w+.35*b),ECO.disc&&p.neg.u?p.neg.u*(p.neg.walk?1.1:1)*.88:0));   /* never below the league minimum; org discount and GM skill together never take more than 12% off the undiscounted price */
    const len=p.age>=30?Math.min(5,p.neg.y+Math.round(2*Math.max(0,-cs))):p.neg.y;
    const wo=RSN.on?resignWorth(tid,p,len):0,need=at.length<st?1:Math.max(0,Math.min(1,(p.ovr-bar)/6));
    return {p,score,amt,len,wo,need};
  }).sort((a,b)=>b.score-a.score).forEach(x=>{
    const ok=!RSN.on||(x.p.age<=RSN.age&&x.wo>=x.amt*(RSN.rt-RSN.rp*x.need-RSN.rc*Math.max(0,Math.min(1,(capNow()-reserve(tid,keep.length+1)-payroll(tid)-x.amt)/(.2*capNow())))+.05*cs0)),   /* idle cap has no better use: a team with room to spare forgives a modest overpay, a team up against the cap does not */
      want=(!x.p.neg.leave&&x.score>0&&x.p.age<=(RSN.on?RSN.age:33)&&ok&&(!x.p.neg.walk||x.score>=8)&&!(R()<Math.max(0,-gsk(tid,'cap'))*.4));   /* weak GMs let good players walk */
    if(want&&payroll(tid)+x.amt<=capNow()-reserve(tid,keep.length+1)){x.p.salary=x.amt;x.p.yrs=x.len;
      delete x.p.neg;keep.push(x.p);if(x.p.ovr>=80)(G.wkEv=G.wkEv||[]).push({k:'resigned',pid:x.p.id,tid,amt:x.amt,yrs:x.p.yrs});}else toFA(x.p);
  });
}
/* a first-round pick's fifth-year option: the team may keep him one more year at a share of his market ask (never less than he already earns).
   A team exercises it for a player it would re-sign anyway, if the money fits. No talks, no walking, no morale: it is the team's right. */
const optPrice=p=>r2(Math.max(p.salary,ECO.opt*askSalary(p)));
function optTake(p,price){p.salary=price;p.yrs=1;delete p.neg;delete p.opt;}
function aiOption(tid){
  const ex=roster(tid).filter(p=>p.yrs<=0&&p.opt);if(!ex.length)return;
  const keep=roster(tid).filter(p=>p.yrs>0);
  ex.sort((a,b)=>b.ovr-a.ovr).forEach(p=>{
    const price=optPrice(p),at=keep.filter(x=>x.pos===p.pos).sort((a,b)=>b.ovr-a.ovr),st=POS[p.pos].start,bar=at.length<st?40:at[st-1].ovr;
    const dev=p.age<=25&&scout(p).mid>=70?6:0,cs=gsk(tid,'cap'),w=Math.max(0,cs),b=Math.max(0,-cs);ensureDev(p);
    const agePen=Math.max(0,p.age-31)*2*(1-w)+Math.max(0,p.age-p.pk)*3.2*(p.dvd||1)*posDn(p)*w,score=Math.max(0,p.ovr-bar)*POS_W[p.pos]+dev-agePen*(1-.6*b);
    if(score>0&&payroll(tid)+price<=capNow()-reserve(tid,keep.length+1)){optTake(p,price);keep.push(p);
      logTx({k:'sign',tid,pid:p.id,txt:`${cn(T(tid))} picked up the option on ${p.pos} ${fname(p)} (${p.ovr}): ${money(price)} for one more year.`});}
    else delete p.opt;
  });
}
/* preseason: sharp GMs with spare room take on good players with big contracts from rebuilding or cash-strapped teams */
function aiAbsorb(){
  const tm=G.teams.map(t=>t.id).filter(id=>id!==G.user&&Math.max(gsk(id,'tr'),gsk(id,'cap'))>.2);
  shuffle(tm).forEach(b=>{let g=0;while(g++<2){
    const bR=roster(b),room=capRoom(b)-reserve(b,bR.length+1)-6;if(room<8)break;const fut=aiTradeMode(b)==='rebuild',C=[];
    G.teams.forEach(t=>{const s=t.id;if(s===b||s===G.user)return;const sOk=aiTradeMode(s)==='rebuild'||capRoom(s)<8||gsk(s,'cap')<-.2;
      roster(s).forEach(p=>{if(p.yrs<=0||out(p)||tradedNow(p)||p.salary<6||p.salary>room+6||p.age>(fut?27:31))return;
        if(!sOk&&p.salary<askSalary(p)*1.15)return;   /* otherwise only contracts their teams would be glad to move */
        const at=bR.filter(x=>x.pos===p.pos&&!out(x)).sort((x,y)=>y.ovr-x.ovr),st=POS[p.pos].start,bar=at.length<st?40:at[st-1].ovr,up=p.ovr-bar;if(up<2)return;
        /* the best upgrade per unit of trade value: good players whose big contracts make them cheap to get */
        C.push({p,s,sc:up*POS_W[p.pos]-Math.max(0,aiSideValue([p],s,false))/120,repl:at.length>=st?at[st-1]:null});});});
    C.sort((x,y)=>y.sc-x.sc);let ok=false;for(const c of C.slice(0,6))if(tryDeal(b,c.s,c.p,c.repl)){ok=true;break;}
    if(!ok)break;}});}
/* sharp front offices with space lock up their young stars a year early, at a fair price */
/* ---- extensions: a player entering the last year of his deal can be signed early, in the re-sign window ----
   The price is his market price today (his ask with the usual morale / strength / loyalty adjustments), not a discount for the team that asks. Rating changes happen during the season,
   so a young riser costs less now than he will at expiry, and a player about to decline costs more than he will be worth: spotting which is which is the whole skill.
   AI teams only extend when the deal is worth what they pay (a sharp scouting GM sees the true ceiling), when he is willing, and when it fits the cap; reckless GMs pay more and
   keep less room. Players on teams they distrust can refuse. max: deals per team per offseason. */
const EXT={on:1,max:4,minOvr:72,maxAge:30,buf:6};   /* overhaul: AI teams extend more good prime players before they hit the market (was max 2, ovr 76+, age<=28). Rejected alternatives: unbounded org effect (switched aging off), stronger FA winner-pull (no extra gain). */
function extWorth(tid,p){ensureDev(p);const dr=Math.max(0,gsk(tid,'dr')),pot=Math.max(p.ovr,p.pot*dr+scout(p).mid*(1-dr)),yu=Math.max(0,p.pk-p.age);
  const est=yu>0?p.ovr+Math.min(pot-p.ovr,yu*2)*.55:p.ovr-Math.max(0,p.age-p.pk)*1.2*posDn(p);   /* his expected rating over the deal */
  return askSalary({...p,ovr:Math.round(est)});}
/* a user player can be extended in the re-sign window while he has exactly one year left; one round of talks per player per offseason */
const extOK=p=>!!EXT.on&&p.tid===G.user&&G.phase==='resign'&&p.yrs===1&&p.extNo!==G.year&&!p.req;
function extYears(p){return p.age<=25?5:p.age<=27?4:3;}
function aiExtend(tid){if(tid===G.user||!EXT.on)return;const cs=gsk(tid,'cap'),b=Math.max(0,-cs),sm=strengthMap();
  let room=capRoom(tid)-reserve(tid,roster(tid).length)-(EXT.buf-4*b),n=0;
  roster(tid).filter(p=>p.yrs===1&&p.age<=EXT.maxAge&&p.ovr>=EXT.minOvr&&!out(p)&&!p.req&&p.extNo!==G.year).map(p=>({p,wo:extWorth(tid,p)})).sort((x,y)=>y.wo-x.wo).forEach(({p,wo})=>{
    if(n>=EXT.max)return;
    const walk=seeded(p.id*17+G.year)()<(p.ovr>=78&&(sm[tid]??.5)<.45?.35:p.ovr>=70?.08:.03);if(walk)return;   /* he wants to see the market */
    const q=negPrice(p,tid,sm,false),amt=dealMax(Math.max(.75,q.d*(1+.06*b))),add=amt-p.salary;
    if(add<=0||add>room)return;   /* already paid at or above market, or no room for the raise */
    if(wo<amt*(1+.04*cs))return;   /* only deals worth the money; sharp GMs ask for a margin, reckless ones overpay */
    room-=add;n++;p.salary=amt;p.yrs=extYears(p);delete p.opt;
    logTx({k:'sign',tid,pid:p.id,txt:`${cn(T(tid))} extended ${p.pos} ${fname(p)} (${p.ovr}): ${plz(p.yrs,'year')}, ${money(amt)} per season.`});});}
function aiCapCleanup(tid){
  if(capRoom(tid)>=14+10*gsk(tid,'cap'))return;   /* disciplined GMs clear space early; reckless ones wait until it hurts */
  if(capRoom(tid)<6)try{salaryDump(tid);}catch(e){softErr('salaryDump',e);}
  roster(tid).filter(p=>p.yrs>0&&p.age>=31&&p.salary>=4&&p.salary>askSalary(p)*1.6).sort((a,b)=>(b.salary-askSalary(b))-(a.salary-askSalary(a))).slice(0,2).forEach(p=>{
    const best=roster(tid).filter(x=>x.pos===p.pos).sort((a,b)=>b.ovr-a.ovr)[0];if(best===p)return;
    if(cutFree(p)<4||deadLaterOf(p)>cutFree(p))return;   /* not worth it once dead money is counted */
    logTx({k:'release',tid,pid:p.id,txt:`${cn(T(tid))} released ${p.pos} ${fname(p)} (${p.ovr}) to clear cap space.`});toFA(p,.85);});
}
function toFA(p,mult){delete p.req;delete p.opt;if(p.tid===G.user)(G.relEv=G.relEv||[]).push({k:'gone',pid:p.id,how:p.yrs>0?'cut':'fa'});{const sch=deadSched(p);if(sch.length)(G.dead=G.dead||[]).push(...sch.map(d=>({tid:p.tid,pid:p.id,n:fname(p),pos:p.pos,...d})));}if(p.neg&&p.neg.leave&&p.tid===G.user)p.spurn=1;delete p.neg;p.tid=null;p.yrs=0;p.ask=r2(Math.max(.75,askSalary(p)*(mult||1)));p.askY=contractYears(p);}
/* the draft order: non-playoff teams worst first, then playoff teams by how far they went, the champion last. Final once the season is over */
function draftOrd(raw){const P=G.po,outR=tid=>{if(!P)return -1;for(let i=P.rounds.length-1;i>=0;i--)if(P.rounds[i].some(g=>g.l===tid))return i;return -1;};
  const key=t=>{const inPO=!!(P&&P.seeds.flat().includes(t.id));return [inPO?1:0,t.id===G.champ?9:inPO?outR(t.id):0,pct(t),t.pf-t.pa];};
  const o=G.teams.slice().sort((a,b)=>{const x=key(a),y=key(b);for(let i=0;i<4;i++)if(x[i]!==y[i])return x[i]-y[i];return 0;}).map(t=>t.id);
  /* the non-playoff teams pick in the order the lottery drew; playoff teams follow by how far they went */
  const L=G.lot;if(raw||!L||L.y!==draftYear()||G.phase==='done')return o;
  const set=new Set(L.ord);return L.ord.filter(t=>T(t)).concat(o.filter(t=>!set.has(t)));}
