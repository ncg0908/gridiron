/* ===================== free agency event ===================== */
/* league-economy levers (each can be switched off on its own for A/B runs): disc = org discount on re-signing veterans,
   opt = a first-round pick's fifth-year option, priced as this share of his ask (0 = no option) */
const ECO={disc:1,opt:.75};
const OFF_X=12,FA_MAX=40,FA_LEVELS=[[1,'Asking',2],[1.15,'Strong',3],[1.3,'Max',4]];
const POS_W={QB:1.95,DL:1.25,CB:1.22,S:1.05,LB:1,RB:.92,WR:.9,OL:.88,TE:.82,K:.6,P:.38};
function strengthMap(){return cached(()=>{const o=G.teams.map(t=>teamRatings(t.id).ovr),mn=Math.min(...o),mx=Math.max(...o);return Object.fromEntries(G.teams.map((t,i)=>[t.id,mx>mn?(o[i]-mn)/(mx-mn):.5]));});}

/* ---- what a free agent wants ----
   Money and years still matter most, but every player also carries a private set of priorities (fixed per player, never shown to anyone):
   winning now, a front office he trusts, going home (his college is the clue), a franchise with a history of titles, and a starting job.
   Veterans lean toward contenders, young players toward playing time and pay. */
const CO_ST={Alabama:'AL','Ohio State':'OH',Georgia:'GA',Michigan:'MI',LSU:'LA',Texas:'TX',Oregon:'OR',Clemson:'SC',USC:'CA','Notre Dame':'IN','Penn State':'PA',Florida:'FL',Oklahoma:'OK',Miami:'FL',Wisconsin:'WI',Iowa:'IA',Utah:'UT',Washington:'WA',Tennessee:'TN',Auburn:'AL',TCU:'TX',Baylor:'TX',Stanford:'CA',UCLA:'CA','Boise State':'ID','Florida State':'FL','Texas A&M':'TX','Ole Miss':'MS',Kentucky:'KY',Pittsburgh:'PA','Virginia Tech':'VA','Arizona State':'AZ',Missouri:'MO','North Carolina':'NC',Louisville:'KY',Minnesota:'MN',Purdue:'IN',Houston:'TX','Appalachian State':'NC','North Dakota State':'ND','Oregon State':'OR','Kansas State':'KS','Iowa State':'IA',Nebraska:'NE',Arkansas:'AR','South Carolina':'SC',Cincinnati:'OH',Toledo:'OH','Fresno State':'CA',Tulane:'LA'};
const CITY_ST={Boston:'MA',Baltimore:'MD',Miami:'FL',Detroit:'MI',Chicago:'IL',Denver:'CO',Houston:'TX',Phoenix:'AZ','Las Vegas':'NV','Green Bay':'WI','Los Angeles':'CA',Seattle:'WA',Buffalo:'NY',Cincinnati:'OH',Cleveland:'OH',Pittsburgh:'PA',Indianapolis:'IN',Jacksonville:'FL',Nashville:'TN','Kansas City':'MO',Dallas:'TX','New York':'NY',Washington:'VA',Minnesota:'MN','New Orleans':'LA','Tampa Bay':'FL','San Francisco':'CA',Philadelphia:'PA',Atlanta:'GA',Charlotte:'NC'};
const ST_NB={VA:['MD','NC','DC'],MD:['VA','PA'],PA:['OH','NY','MD'],OH:['PA','MI','KY','IN'],MI:['OH','IN'],IN:['OH','KY','IL','MI'],KY:['OH','IN','TN'],TN:['KY','AL','GA','MS'],AL:['GA','TN','MS','FL'],GA:['AL','FL','SC','TN'],SC:['NC','GA'],NC:['SC','VA','TN'],FL:['GA','AL'],LA:['MS','TX','AR'],MS:['LA','AL','TN'],TX:['OK','LA','AR'],OK:['TX','KS','AR'],KS:['MO','NE','OK'],MO:['KS','IA','IL','AR'],IA:['MN','NE','MO','WI'],NE:['IA','KS'],MN:['WI','IA','ND'],WI:['MN','IL','MI'],IL:['WI','IN','MO'],CA:['OR','NV','AZ'],OR:['WA','CA','ID'],WA:['OR','ID'],ID:['WA','OR','UT'],UT:['ID','AZ','CO','NV'],AZ:['CA','NV','UT'],NV:['CA','AZ','UT'],CO:['UT','KS','NE'],ND:['MN'],AR:['TX','LA','MO','OK'],NY:['PA','MA'],MA:['NY']};
const colOf=p=>p.col||COLLEGES[Math.floor(seeded(p.id*13+5)()*COLLEGES.length)];
const homeOf=(p,tid)=>{const a=CO_ST[colOf(p)],b=CITY_ST[T(tid).city];return !a||!b?0:a===b?1:(ST_NB[a]||[]).includes(b)?.45:0;};
const _faPr=new Map();
function faPrefs(p){const old=p.age>=30,yng=p.age<=25,key=p.id*3+(old?2:yng?1:0);let x=_faPr.get(key);if(x)return x;const r=seeded(p.id*7741+3);
  x={m:.6+r()*.8+(yng?.2:0)-(old?.15:0),win:clamp(r()*.9+(old?.35:0)-(yng?.1:0),0,1.2),gm:r()*.7,home:r()<.4?.45+r()*.75:r()*.15,leg:r()*.8,role:clamp(r()*.9+(yng?.3:0)-(old?.2:0),0,1.2)};
  _faPr.set(key,x);return x;}
let _faF=new Map();
/* every non-money pull a team has on a player, by reason (cached for the offer window) */
/* a franchise's history: titles and Gridiron Bowl appearances (0..1) */
function orgLeg(tid){return Math.min(1,wxTitles(tid)*.25+((typeof wxGBApps==='function'?wxGBApps(tid).length:0))*.08);}
function faPull(tid,p){const k=tid*1e6+p.id;let f=_faF.get(k);if(f)return f;const pr=faPrefs(p),str=(G.fae&&G.fae.str?G.fae.str[tid]:null)??.5,q=tid===G.user?2*repQ():gq(tid),
    leg=orgLeg(tid),fit=fitGain(tid,p);
  f={win:1+pr.win*(str-.5)*1.3,gm:1+pr.gm*.45*q,home:1+pr.home*homeOf(p,tid)*.9,leg:1+pr.leg*.55*leg,role:fit>0?1+pr.role*.35:1-pr.role*.3};
  f.all=f.win*f.gm*f.home*f.leg*f.role;_faF.set(k,f);return f;}
const faMoney=(amt,p)=>Math.pow(amt/p.ask,1.5+.8*faPrefs(p).m);
const faYears=(p,yrs)=>p.age>=29?1+.06*((yrs||2)-2):p.age<=25?1-.03*((yrs||2)-2):1;
const offerWeight=(tid,amt,p,yrs)=>faMoney(amt,p)*faPull(tid,p).all*faYears(p,yrs)*(tid===G.user?1+.05*usk('fa'):1);   /* your Free agency skill: up to 5% more appeal */
/* why he signed where he did: the reason that most separated the winner from the best competing offer */
function faWhy(p,win,offs){const fw=faPull(win.tid,p),others=offs.filter(o=>o!==win);
  if(!others.length){const best=['win','home','leg','gm','role'].map(k=>[k,fw[k]]).sort((a,b)=>b[1]-a[1])[0];return best[1]>1.12?best[0]:'only';}
  const rv=others.sort((a,b)=>offerWeight(b.tid,b.amt,p,b.yrs)-offerWeight(a.tid,a.amt,p,a.yrs))[0],fr=faPull(rv.tid,p);
  const c=[['money',faMoney(win.amt,p)*faYears(p,win.yrs)/(faMoney(rv.amt,p)*faYears(p,rv.yrs))],...['win','home','leg','gm','role'].map(k=>[k,fw[k]/fr[k]])].sort((a,b)=>b[1]-a[1]);
  return c[0][1]>1.0?c[0][0]:'luck';}
const faOffers=pid=>G.fae.offers.filter(o=>o.pid===pid);
const myOffers=tid=>G.fae.offers.filter(o=>o.tid===tid);
const committed=tid=>r2(myOffers(tid).reduce((s,o)=>s+o.amt,0));
function faOdds(tid,p,amt,yrs){
  const W=faOffers(p.id).filter(o=>o.tid!==tid).reduce((s,o)=>s+offerWeight(o.tid,o.amt,p,o.yrs),0),w=offerWeight(tid,amt,p,yrs);
  return w/(w+W);
}
function fitGain(tid,p){
  const r=roster(tid).filter(x=>x.pos===p.pos&&x.yrs>0).sort((a,b)=>b.ovr-a.ovr),st=POS[p.pos].start;
  return r.length<st?p.ovr-40:p.ovr-r[st-1].ovr;
}
function faValue(tid,p){
  const g=fitGain(tid,p);if(g<=.5)return 0;
  const youth=p.age<=26?Math.max(0,scout(p).mid-p.ovr)*.3:0,age=p.age>=31?(p.age-30)*1.2:0;
  return Math.max(0,g+youth-age)*POS_W[p.pos];
}
/* does this front office spot a hidden gem? fixed per GM and prospect; sharp scouts usually do, weak ones rarely */
function gemSpot(tid,p){const g=gmOf(tid);if(!g)return false;if(tid===G.user||g.user){const s=usk('dr');return !!s&&seeded(g.id*131+p.id)()<clamp(.12+.65*s,.02,.8);}const sk=gsk(tid,'dr');return seeded(g.id*131+p.id)()<clamp(.12+.65*sk,.02,.8);}
/* a team over the cap can pay a team with room to take a bad contract; disciplined GMs with space take those deals */
function salaryDump(tid){if(tid===G.user||!tradeOpen())return false;
  const bad=roster(tid).filter(p=>p.yrs>0&&!tradedNow(p)&&p.salary>=5&&p.salary>askSalary(p)*1.3).sort((a,b)=>(b.salary-askSalary(b))*b.yrs-(a.salary-askSalary(a))*a.yrs)[0];if(!bad)return false;
  const cost=(bad.salary-askSalary(bad))*Math.min(bad.yrs,3)*7;
  const takers=G.teams.map(t=>t.id).filter(r=>r!==tid&&r!==G.user&&gsk(r,'cap')>.15&&capRoom(r)-reserve(r,roster(r).length+1)>=bad.salary+6&&roster(r).length<RMAX);if(!takers.length)return false;
  const r=takers.sort((a,b)=>gsk(b,'cap')-gsk(a,'cap'))[0];
  const pk=picksOf(tid).map(k=>({k,v:pickValue(k,r)})).sort((a,b)=>a.v-b.v),give=[];let sum=Math.max(0,aiSideValue([bad],r,true));
  for(const x of pk){if(sum>=cost)break;give.push(x.k);sum+=x.v;}if(sum<cost||give.length>2)return false;
  execTrade(tid,r,{pl:[bad.id],pk:give.map(k=>k.id)},{pl:[],pk:[]});return true;}
/* free-agent value as a GM sees it: sharp GMs use the true ceiling and true decline */
function faValueBy(tid,p,s){
  /* weak GMs shop by name: big ratings and familiar veterans, whether or not they'd start, with no thought for decline */
  if(s<0){const b=-s,fit=faValue(tid,p)*(p.age<=27?1-.45*b:1),brand=(Math.max(0,p.ovr-74)*.5+(p.age>=29?6+Math.min(4,p.age-29):0))*POS_W[p.pos];return Math.max(fit*(1+.2*b),fit+(brand-fit)*b);}
  if(!(s>0))return faValue(tid,p);const g=fitGain(tid,p);if(g<=.5)return 0;ensureDev(p);
  const md=tid!=null&&tid!==G.user?aiTradeMode(tid):'',yw=md==='rebuild'?1.6:md==='contend'?.4:1,aw=md==='contend'?.6:md==='rebuild'?1.4:1;   /* contenders pay for now; rebuilders pay for later */
  const yP=p.age<=26?Math.max(0,scout(p).mid-p.ovr)*.3:0,yT=p.age<=26?Math.max(0,p.pot-p.ovr)*.3:0,aP=p.age>=31?(p.age-30)*1.2:0,aT=Math.max(0,p.age-p.pk)*1.5*(p.dvd||1)*posDn(p);
  return Math.max(0,g+(yP+(yT-yP)*s)*yw-(aP+(aT-aP)*s)*aw)*POS_W[p.pos];}
function startFA(){
  roster(G.user).filter(p=>p.yrs<=0).forEach(p=>{addNews(`${p.pos} ${fname(p)} hit free agency.`);toFA(p);});
  for(let i=G.players.filter(p=>p.tid===null).length;i<150;i++)genFA(null,55);
  G.players.filter(p=>p.tid===null).forEach(p=>{p.ask=r2(Math.max(.75,askSalary(p)));p.askY=contractYears(p);});
  G.phase='fa';ensurePicks();
  /* stars who want out are shopped, never simply cut: their teams take the best offer they can find, and anyone left stays on the trade block */
  try{const sm=strengthMap(),cands=shuffle(G.players.filter(p=>p.tid!=null&&p.tid!==G.user&&p.yrs>0&&p.ovr>=80&&p.age>=26&&!out(p)&&!tradedNow(p)&&(p.req||sm[p.tid]<.45))).sort((a,b)=>(b.req?1:0)-(a.req?1:0)).slice(0,4);
    cands.forEach(p=>{if(!p.req){p.req=true;addNews(`${p.pos} ${fname(p)} (${T(p.tid).abbr}) has requested a trade.`);(G.wkEv=G.wkEv||[]).push({k:'req',pid:p.id,tid:p.tid});}shopPlayer(p);});}catch(e){console.error(e);}
  aiTradeTick(10);refreshOffers();
  G.fae={stage:'offer',offers:[],results:null,str:strengthMap(),pre:Object.fromEntries(G.teams.map(t=>[t.id,teamRatings(t.id).ovr]))};_faF=new Map();
  (G.wkEv=G.wkEv||[]).push({k:'fapreview'});
  aiFAOffers();
  addNews(`Free agency opened. Teams can make as many offers as their cap allows.`);
}
/* ---- AI free-agent acquisition ----
   A team shops for starting spots it can actually improve, not for names. For each free agent and each offer (asking, strong, max) it asks three questions.
   How much better is he than the man he would replace, averaged over the years of the deal (the young grow toward their ceiling, the old decline, a sharp GM sees which; a contender weighs the
   early years, a rebuilder the late ones)? Is the deal worth the money (the market price of that expected player against what he costs)? And does the team really need him: an empty or weak
   starting spot forgives a modest overpay and idle cap helps forgive it, while a marginal upgrade never does. Players it has already offered count as filling their spot, so a team does not bid
   on three quarterbacks. Weak GMs still shop by name and overpay as before.
   rt = worth/price a neutral GM needs, rp = what a pressing need forgives, rc = what idle cap forgives (only with a pressing need), gmin = smallest average upgrade worth an offer unless a starting spot is weak.
   Tried and rejected (6 seeds x 25 seasons): an extra bonus for filling empty or weak spots and a lower minimum upgrade (best-vs-worst odds rose to 0.90 with no further gain in roster quality), looser price tolerance (no gain). */
const RFA={on:1,gate:1,vr:1,rt:.90,rp:.10,rc:.16,gmin:1.5};
function aiFAOffers(only){cached(()=>{
  const pool=G.players.filter(p=>p.tid===null);
  shuffle((only||G.teams.map(t=>t.id)).filter(id=>id!==G.user)).forEach(tid=>{
    const fs=gsk(tid,'fa'),cs=gsk(tid,'cap'),rs=gsk(tid,'rb'),fw=Math.max(0,fs),fb=Math.max(0,-fs),nds=teamNeeds(tid).slice(0,3).map(n=>n.pos);
    let budget=capRoom(tid)-reserve(tid,roster(tid).filter(p=>p.yrs>0).length+3)-6+16*Math.max(0,-cs);const used={},taken=new Set();const rt0=teamRatings(tid).st1;
    const room=RMAX+OFF_X-roster(tid).length-(G.picks||[]).filter(q=>q.own===tid&&q.y===G.year).length-G.fae.offers.filter(o=>o.tid===tid).length;   /* no signing spree past the offseason roster limit */
    const fresh=RFA.on&&fs>=0;   /* weak GMs keep the old, name-driven shopping */
    const inc={},pj=new Map(),md=fresh?aiTradeMode(tid):'',kw=md==='rebuild'?.12:md==='contend'?-.08:0,dr=Math.max(0,gsk(tid,'dr'));
    if(fresh)POS_ORDER.forEach(pos=>{inc[pos]=roster(tid).filter(p=>p.pos===pos&&p.yrs>0&&!out(p)).map(p=>p.ovr).sort((a,b)=>b-a);});
    const proj=p=>{let x=pj.get(p.id);if(x)return x;ensureDev(p);const pot=Math.max(p.ovr,p.pot*dr+scout(p).mid*(1-dr)),q={...p,pot};x={r:[],pr:[]};
      for(let t=1;t<=4;t++){const r=Math.round(projOvr(q,t));x.r.push(r);x.pr.push(askSalary({...p,ovr:r}));}pj.set(p.id,x);return x;};
    /* expected average upgrade over a deal of 'yrs' seasons, the market price of the player he is expected to be, and how pressing the need is */
    const look=(p,yrs)=>{const L=inc[p.pos],st=POS[p.pos].start,base=L.length<st?40:L[st-1],x=proj(p);let sw=0,sg=0,sp=0;
      for(let t=1;t<=yrs;t++){const w=Math.max(.3,1+kw*(t-1));sw+=w;sg+=w*Math.max(0,x.r[t-1]-base);sp+=w*x.pr[t-1];}
      const g1=x.r[0]-base,need=L.length<st||base<62?1:Math.max(0,Math.min(1,g1/8));return {gm:sg/sw,pm:sp/sw,need,base};};
    for(let k=0;k<Math.min(FA_MAX,room);k++){
      let best=null;
      pool.forEach(p=>{if(taken.has(p.id))return;let v0=0;
        if(!fresh){v0=faValueBy(tid,p,fs);if(!v0)return;v0*=1+(seeded(tid*7919+p.id)()-.5)*fb*1.6;   /* weak GMs misjudge free agents */}
        else if(fitGain(tid,p)<=.5&&inc[p.pos].length>=POS[p.pos].start)return;   /* cannot help a spot he would not start in */
        let pv=v0;if(!fresh){if(nds.includes(p.pos))pv*=1+.5*fw;if(used[p.pos])pv*=.45+.45*Math.max(0,-rs);}   /* weak roster builders stack one position */
        const W=faOffers(p.id).reduce((s,o)=>s+offerWeight(o.tid,o.amt,p,o.yrs),0)+(p.ovr>=80?1.2:p.ovr>=72?.6:.2);
        /* a starter who fills a real need is worth paying for; sharp GMs bargain-hunt only for depth */
        const wk=(rt0[p.pos]||[]).reduce((m,x)=>!m||x.ovr<m.ovr?x:m,null),star=nds.includes(p.pos)&&wk&&p.ovr>=wk.ovr+3&&p.ovr>=74,over=star?.7-.4*fw:.7+.6*fw;
        FA_LEVELS.forEach(([m,,yrs])=>{const amt=dealMax(p.ask*m);if(amt>budget)return;let v=pv;
          if(fresh){const o=look(p,yrs);if(o.gm<RFA.gmin&&o.need<1)return;
            if(RFA.gate&&o.pm<amt*(RFA.rt-(RFA.rp+RFA.rc*Math.max(0,Math.min(1,budget/(.2*capNow()))))*o.need+.05*cs))return;   /* not worth the money, and not needed enough to forgive it */
            v=o.gm*POS_W[p.pos]*(1+(nds.includes(p.pos)?.5*fw:0));if(v<=0)return;}
          const w=offerWeight(tid,amt,p,yrs),u=v*w/(w+W)-(amt-p.ask)*(over-.45*fb)-(p.age>=30?(yrs-2)*1.5*(1+fs):0)+(yrs-2)*1.4*fb;   /* weak GMs overpay everyone and lock in long deals */
          if(!best||u>best.u)best={p,amt,yrs,u};});});
      if(!best||best.u<=.5)break;
      taken.add(best.p.id);used[best.p.pos]=1;budget-=best.amt;
      if(fresh&&RFA.vr){const L=inc[best.p.pos];L.push(best.p.ovr);L.sort((a,b)=>b-a);}
      G.fae.offers.push({tid,pid:best.p.id,amt:best.amt,yrs:best.yrs});
    }
  });
});}
function resolveFA(){
  if(!G.fae||G.fae.stage!=='offer')return;   /* a second tap after the market already cleared */
  const F=G.fae,pm=new Map(G.players.map(p=>[p.id,p])),byP={};
  F.offers.forEach(o=>(byP[o.pid]=byP[o.pid]||[]).push(o));
  F.results=Object.keys(byP).map(id=>pm.get(+id)).filter(p=>p&&p.tid===null).sort((a,b)=>b.ovr-a.ovr).map(p=>{
    const offs=byP[p.id].filter(o=>capRoom(o.tid)+(o.tid===G.user?0:3.5*Math.max(0,-gsk(o.tid,'cap')-.2))>=o.amt),   /* reckless GMs commit money they don't have, then must cut to comply */win=offs.length?wpick(offs,offs.map(o=>offerWeight(o.tid,o.amt,p,o.yrs))):null;
    let why=null;if(win){try{why=faWhy(p,win,offs.slice());}catch(e){softErr('faWhy',e);}p.tid=win.tid;p.salary=win.amt;p.yrs=win.yrs;}
    return {pid:p.id,n:fname(p),pos:p.pos,ovr:p.ovr,age:p.age,tid:win?win.tid:null,amt:win?win.amt:0,yrs:win?win.yrs:0,why,offers:byP[p.id].map(o=>({tid:o.tid,amt:o.amt,yrs:o.yrs}))};
  });
  const steals=new Set();try{F.results.filter(r=>r.tid!=null&&r.tid!==G.user&&r.ovr>=72&&gsk(r.tid,'fa')>=.35).forEach(r=>{const p=pm.get(r.pid);if(!p||steals.size>=2)return;
    if(r.amt<=askSalary(p)*.85||(p.age<=26&&p.pot-scout(p).mid>=5)){steals.add(r.pid);(G.wkEv=G.wkEv||[]).push({k:'steal',pid:r.pid,tid:r.tid,amt:r.amt,yrs:r.yrs});}});}catch(e){softErr('free-agency steals',e);}
  F.results.filter(r=>r.tid!=null&&r.ovr>=78&&!steals.has(r.pid)).forEach(r=>(G.wkEv=G.wkEv||[]).push({k:'sign',pid:r.pid,tid:r.tid,amt:r.amt,yrs:r.yrs,offers:(r.offers||[]).map(o=>({tid:o.tid,amt:o.amt,yrs:o.yrs}))}));
  F.results.filter(r=>r.tid!=null).forEach(r=>logTx({k:'sign',tid:r.tid,pid:r.pid,txt:`${cn(T(r.tid))} signed ${r.pos} ${r.n} (${r.ovr}) for ${money(r.amt)} × ${r.yrs} yr.`}));
  F.stage='results';
  {let st=null;if(G.user>=0)try{st=faRecapStory();}catch(e){console.error(e);}(G.wkEv=G.wkEv||[]).push({k:'farecap',st});}   /* written now, while the results are on hand: the offseason news is gathered after the draft, when they are gone */
  F.results.filter(r=>r.tid!=null&&r.tid!==G.user).slice(0,3).forEach(r=>addNews(`${cn(T(r.tid))} signed ${r.pos} ${r.n} (${r.ovr} OVR).`));
  F.results.filter(r=>r.offers.some(o=>o.tid===G.user)).forEach(r=>addNews(r.tid===G.user?`Signed ${r.pos} ${r.n}: ${money(r.amt)} × ${r.yrs} yr.`:r.tid!=null?`${r.pos} ${r.n} chose ${cn(T(r.tid))} over your offer.`:`${r.pos} ${r.n} did not sign.`));
}
function userOffer(pid,lvl){
  const p=G.players.find(x=>x.id===pid);if(!p||p.tid!==null||G.fae.stage!=='offer')return;
  const amt=dealMax(p.ask*FA_LEVELS[lvl][0]),yrs=FA_LEVELS[lvl][2],prev=G.fae.offers.find(o=>o.tid===G.user&&o.pid===pid);
  const others=myOffers(G.user).filter(o=>o.pid!==pid);
  const room=r2(capRoom(G.user)-others.reduce((s,o)=>s+o.amt,0));
  if(amt>room&&!(prev&&Math.abs(prev.amt-amt)<.01&&prev.yrs===yrs)){warn(`Not enough cap room. You have ${money(room)} left for offers.`);return;}
  if(prev&&Math.abs(prev.amt-amt)<.01&&prev.yrs===yrs){G.fae.offers=G.fae.offers.filter(o=>o!==prev);return;}
  if(!prev&&roster(G.user).length+others.length>=RMAX+OFF_X){warn(`No roster room for another signing (${RMAX+OFF_X} players at most in the offseason). Withdraw an offer or release someone first.`);return;}
  if(prev){prev.amt=amt;prev.yrs=yrs;}else G.fae.offers.push({tid:G.user,pid,amt,yrs});
}

