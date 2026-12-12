/* ===================== General managers ===================== */
/* Every franchise is run by a GM (he is also the face of the team: there is no separate head coach).
   CPU GMs carry an OVR that affects how well the team is MANAGED (drafting, re-signing, free agency, trades),
   never how players perform on the field. GMs are hired on contracts, renewed or let go when those run out, and retire. */
/* GM talent pool. Spread (sd) and bounds of the ratings new GMs are created with: the league's opening crop, the extra unemployed pool, and the executives who rise through the ranks.
   A GM's rating can slip or grow a few points with results (drift) but never far from the ability he started with.
   fw: how much an owner weighs a GM's ability when judging job security (results still count most); att: how strongly the best franchises win the best candidates (higher = flatter).
   ta: how much of a job's appeal is the roster a GM inherits. At 1 the worst teams lost the best candidates almost every time, so firing a GM rarely
   helped (bottom-four teams that changed GM reached the top half within three years 14% of the time, against 31% for those that kept theirs); at .35 a
   blank slate, cap room and the chance to build count for more, as they do in real searches, and a change of GM is a real road back.
   osd / orv: the yearly step and the pull back toward the norm of a GM's underlying ability (see gmSeasonEnd). The league's spread of front-office
   quality holds (about 8 points), while a dominant operation fades over several years unless it renews: no permanent dynasties. */
const GMX={sd:10,lo:45,hi:92,fsd:9,flo:45,fhi:90,psd:9,plo:45,phi:88,drift:5,fw:1.6,att:3,ta:.35,osd:5,orv:.2};
const GM_ID0=800000;
function mkGM(ovr,age){const p=mkPerson();G.gmid=(G.gmid||0)+1;const o=clamp(Math.round(ovr),45,95);return {id:GM_ID0+G.gmid,f:p.f,l:p.l,age:age||ri(38,56),ovr:o,o0:o,tid:null,y0:null,yrs:[],ret:0,idle:0};}
const gmOf=tid=>(G.gms||[]).find(g=>g.tid===tid&&!g.ret)||null;
const gmById=id=>(G.gms||[]).find(g=>g.id===id)||null;
const gmName=g=>g?`${g.f} ${g.l}`:'—';
/* management quality, -1 (poor) .. +1 (elite); the user's own GM is neutral */
function gq(tid){if(tid===G.user)return 0;const g=gmOf(tid);return g?clamp((g.ovr-70)/20,-1,1):0;}
/* ---- front-office skill: five areas, each the GM's rating plus a fixed personal lean ---- */
const GM_AREAS=[['dr','Draft'],['tr','Trades'],['fa','Free agency'],['cap','Cap'],['rb','Roster']];
const GM_LEAN=new Map();
function gmLean(g){let o=GM_LEAN.get(g.id);if(!o){const r=seeded(g.id*97+11);o={};GM_AREAS.forEach(([k])=>o[k]=Math.round((r()+r()+r()-1.5)*8));GM_LEAN.set(g.id,o);}return o;}
const gmArea=(g,k)=>clamp(Math.round(g.ovr+gmLean(g)[k]),35,99);
/* skill in one area, -1 (poor) .. +1 (elite); the user's own decisions are his own, so 0 */
function gsk(tid,k){if(tid===G.user)return 0;const g=gmOf(tid);return g?clamp((gmArea(g,k)-70)/20,-1,1):0;}
/* the user's reputation (0-100) changes how others deal with him, never his decisions: -1 at 0, 0 at 50, +1 at 100 */
function repQ(){const g=(G.gms||[]).find(x=>x.user&&x.tid===G.user);return g?clamp((repOf(g)-50)/50,-1,1):0;}
/* ---- organizational development ----
   How well a front office develops players. dq = w*S + (1-w)*Rp, clamped to +-cap and centred on the league's average GM.
   S  = the GM's underlying ability (g.o0: not his current rating, which drifts with results; it evolves slowly over a career, see GMX.osd) plus a fixed
        personal lean for player development.
   Rp = reputation: his last three seasons against what the roster was expected to do, shrunk toward zero while the sample is small.
   The user's team is always neutral. A player picks the effect up gradually (p.ox moves toward the team's dq), so a new arrival carries his old
   organization's imprint for a while instead of inheriting his new team's at once. Three channels: growth speed (ku, capped at um), the pace of
   decline (kd, never below dm of normal: aging is never switched off), and the young player's ceiling itself (pk, see orgLift).
   Competitive-balance overhaul, measured over six seeds x 25 seasons with the neutral-GM proxy:
   - Before it, development could only move a player toward a ceiling fixed on draft day, and the league's talent spread came almost entirely from
     22 independent draws per roster (team OVR sd about 2.3-2.6). Letting a program raise or lower young ceilings (pk) is what makes a well-run
     organization measurably more talented over time.
   - A poorly run organization is now penalised as hard as a good one is rewarded (neg 1): real consequences. The bottom keeps its road back
     because front offices change (firing, fairer hiring, GMX.ta) and evolve (GMX.osd), not because bad management is cheap.
   - Reputation no longer feeds development (w 1): it rewarded recent luck, a loop in which winning made a team better at developing players,
     and it lengthened streaks without reflecting any decision.
   - Rejected along the way: an unbounded effect that drove decline to zero at the best organizations (aging switched off), an asymmetric
     penalty (it inflated league talent and slowly eroded the user's prospects, whose imprint is always 0), and slower front-office change
     (three-year persistence .44-.47, a 21-season top-eight run, bottom-four recovery under .20). */
const ORG={on:1,neg:1,ku:5,kd:3.2,rate:.07,w:1,cap:.65,um:2.5,dm:.4,pk:9,pe:95};   /* um / dm: the most an organization can speed up growth and the least it can leave of decline: aging is never switched off; pk / pe: ceiling lift per unit of imprint, and the ceiling where the lift has faded out */
const ORG_LEAN=new Map();
function orgLean(g){let v=ORG_LEAN.get(g.id);if(v===undefined){const r=seeded(g.id*97+53);v=Math.round((r()+r()+r()-1.5)*8);ORG_LEAN.set(g.id,v);}return v;}
const orgRaw=g=>(((g.o0??g.ovr)-70)+orgLean(g))/20;
function orgRep(g){const L=(g.yrs||[]).slice(-3);if(!L.length)return 0;
  const d=L.reduce((a,y)=>a+(y.w/Math.max(1,y.w+y.l)-(y.ex??.5)),0)/L.length;return clamp(d/.2,-1,1)*L.length/(L.length+2);}
function orgCenter(){let s=0,n=0;(G.teams||[]).forEach(t=>{if(t.id===G.user)return;const g=gmOf(t.id);if(g){s+=orgRaw(g);n++;}});return n?s/n:0;}
function orgDq(tid,c){if(!ORG.on)return 0;const g=gmOf(tid);
  /* your team: the same formula, with your Development level as the GM's ability and no personal lean; it never drops below neutral */
  if(tid===G.user||(g&&g.user)){const s=usk('dev');return s?clamp(ORG.w*clamp(s-(c??orgCenter()),-1,1),0,ORG.cap):0;}
  if(!g)return 0;
  const d=clamp(ORG.w*clamp(orgRaw(g)-(c??orgCenter()),-1,1)+(1-ORG.w)*orgRep(g),-ORG.cap,ORG.cap);return d<0?d*ORG.neg:d;}
/* what a player is really worth: the true ceiling, true peak age and real decline rate that only good scouting sees */
/* age as the market reads it: against the usual peak for the position, so a 31-year-old quarterback is not priced like a 31-year-old running back */
const ageAdj=p=>p.age-((PEAK_BASE[p.pos]||27)-27);
/* contract: years of team control add value (a rental is worth less), and a salary weighs more the longer it runs */
const ctlF=p=>{const y=p.yrs>0?p.yrs:1;return y<=1?(G.phase==='regular'?.62:.74):y===2?.9:y>=4&&p.age<=25?1.05:1;};
const salDrag=p=>p.salary*6*({1:.55,2:.85,3:1,4:1.12}[p.yrs>0?p.yrs:1]||1.2);
const TRADE_POS_F={QB:1.25,DL:1.12,CB:1.1,RB:1.02,S:1.02,LB:.98,WR:.94,TE:.94,OL:.92,K:.18,P:.14};
function tradeValueTrue(p){ensureDev(p);
  const gw=p.age<=22?.55:p.age<=24?.4:p.age<=26?.2:0,eff=p.ovr+Math.max(0,p.pot-p.ovr)*gw,base=Math.pow(Math.max(0,eff-56),2);
  const d=p.age-p.pk;let ageF=d<=-2?1:d===-1?.97:d===0?.93:d===1?.86:d===2?.7:d===3?.55:d===4?.42:.3;if(d>=0)ageF*=Math.pow(1/((p.dvd||1)*posDn(p)),.8);
  if(p.bust&&p.age<=25)ageF*=.7;
  return base*clamp(ageF,.15,1)*(TRADE_POS_F[p.pos]||1)*injF(p)*ctlF(p)-salDrag(p);}
/* how a GM sees a player: sharp GMs see the truth, weak ones go by reputation and fall for big-name veterans */
function tradeValueBy(p,s){const v=tradeValue(p);if(!s)return v;
  if(s>0)return v+(tradeValueTrue(p)-v)*s;
  return v*(ageAdj(p)>=29?1+.45*-s:p.age<=25?1-.3*-s:1);}   /* ...and miss what young players will become */
function gmSync(t){const g=gmOf(t.id);if(g){t.coach={f:g.f,l:g.l,y0:g.y0};t.gm={f:g.f,l:g.l,y0:g.y0};}}
function ensureGMs(){
  if(G.gms&&G.gms.length){G.teams.forEach(gmSync);return;}
  G.gms=[];G.gmid=0;
  G.teams.forEach(t=>{const c=t.coach||mkPerson(),g=mkGM(clamp(70+gauss()*GMX.sd,GMX.lo,GMX.hi),ri(40,62));g.f=c.f;g.l=c.l;g.tid=t.id;g.y0=(t.hist&&t.hist.length&&t.coach&&t.coach.y0)||G.year;
    if(t.id===G.user){g.user=1;if(t.gm){g.f=t.gm.f;g.l=t.gm.l;}g.y0=G.recStart||G.year;}
    /* rebuild his record with this team from the franchise history we already have */
    (t.hist||[]).filter(h=>h.y>=g.y0).forEach(h=>g.yrs.push({y:h.y,tid:t.id,w:h.w,l:h.l,res:h.res||'',seed:h.seed||0}));
    G.gms.push(g);gmSync(t);});
  for(let i=0;i<14;i++)G.gms.push(mkGM(clamp(64+gauss()*GMX.psd,GMX.plo,GMX.phi),ri(34,58)));
}
/* ---- job security, 0 (gone) .. 100 (untouchable) ---- */
/* One rule for every GM, you included. Each season is graded mostly against what the roster was expected to do (preseason power rank),
   partly on the record itself, so nobody is blamed for a bad roster he inherited. A new GM gets a honeymoon, progress earns patience,
   and playoff trips and titles buy time. */
const userGM=()=>(G.gms||[]).find(g=>g.user&&!g.ret)||null;
const seasonGrade=(wp,ex)=>(wp-(ex??.5))*.65+(wp-.5)*.35;
/* what an owner can fairly expect from this roster: the preseason ranking, pulled toward .500 because rosters never decide everything */
const expectFair=t=>.5+(expectPct(t)-.5)*.75;
function gmSecurity(g){
  if(!g||g.tid==null||!G.teams[g.tid])return null;
  const t=T(g.tid),gp=t.w+t.l,curY=['regular','playoffs','done'].includes(G.phase)?G.year:G.year-1,ten=Math.max(1,curY-g.y0+1);
  const mine=g.yrs.filter(y=>y.tid===g.tid&&y.y>=g.y0),H=mine.filter(y=>y.y<curY).slice(-3).reverse(),wpOf=y=>y.w/Math.max(1,y.w+y.l);
  const cur=gp&&curY>=g.y0?seasonGrade(pct(t),expectFair(t))*Math.min(1,gp/8):0;   /* a record set before he arrived is not his */
  let pw=0,ps=0;H.forEach((y,i)=>{const w=[1,.6,.35][i];pw+=w;ps+=w*seasonGrade(wpOf(y),y.ex);});
  let s=55+cur*110+(pw?ps/pw*70:0)+(ten<=1?20:ten===2?14:ten===3?8:ten===4?3:0)+(g.ovr-70)*GMX.fw;
  if(H.length&&gp>=8&&curY>=g.y0){const d=pct(t)-wpOf(H[0]);s+=d>=.13?6:d<=-.2?-4:0;}   /* getting better buys patience */
  if((G.phase==='done'&&G.champ===t.id)||mine.some(y=>y.res==='Won Cup'&&y.y>=curY-1))return 100;   /* win it all and the job is yours: full security through the title defense */
  const L=mine.filter(y=>y.y>=curY-2),live=['playoffs','done'].includes(G.phase)&&G.po;
  if(L.some(y=>y.res==='Won Cup'))s+=25;else if(L.some(y=>y.seed>0)||(live&&G.po.seeds.flat().includes(t.id)))s+=8;
  s+=Math.min(10,mine.filter(y=>y.res==='Won Cup'&&y.y<curY-2).length*5);   /* old banners still count for something */
  return Math.round(clamp(s,0,100));
}
/* how the rest of the league rates a GM who is looking for work: his seasons against expectations, playoff trips, titles, his standing, and how long he has been away */
function gmResume(g){const r=gmRecord(g),n=g.yrs.length;if(!n)return clamp(Math.round(40+(g.ovr-70)),0,100);
  const gr=g.yrs.reduce((a,y)=>a+seasonGrade(y.w/Math.max(1,y.w+y.l),y.ex),0)/n,last=g.yrs.slice(-3),lg=last.reduce((a,y)=>a+seasonGrade(y.w/Math.max(1,y.w+y.l),y.ex),0)/last.length;
  const idle=Math.max(0,G.year-(g.firedY||G.year));
  return clamp(Math.round(42+gr*75+lg*85+Math.min(30,r.gb*15)+Math.min(12,r.cf*4)+Math.min(16,r.po/n*28)+Math.min(8,n*.8)+(g.ovr-70)*.9-Math.max(0,idle-2)*4-Math.max(0,g.age-62)*3),0,100);}
const secLabel=s=>s==null?'':s>=75?'Secure':s>=55?'Stable':s>=35?'Warm seat':'Hot seat';
const secCls=s=>s>=75?'q1':s>=55?'q3':s>=35?'q5':'q6';
/* ---- season end: record the year, nudge ratings, age, retire ---- */
function gmSeasonEnd(){(G.gms||[]).forEach(g=>{try{gmTrack(g);}catch(e){softErr('gmTrack',e);}});   /* credit picks who reached 90 before anyone retires */

  ensureGMs();const P=G.po,Y=G.year-1;
  const poW=tid=>P?P.rounds.flat().filter(g=>g.played&&g.w===tid).length:0,poL=tid=>P?P.rounds.flat().filter(g=>g.played&&g.l===tid).length:0;
  G.teams.forEach(t=>{const g=gmOf(t.id);if(!g)return;if(g.yrs.some(y=>y.y===Y&&y.tid===t.id))return;
    const seed=P?Math.max(0,P.seeds[t.conf].indexOf(t.id)+1):0,cf=G.runnerUp===t.id||G.champ===t.id,gb=G.champ===t.id;
    g.yrs.push({y:Y,tid:t.id,w:t.w,l:t.l,pw:poW(t.id),pl:poL(t.id),seed,cf:cf?1:0,gb:gb?1:0,ex:Math.round(expectFair(t)*1000)/1000,res:((t.hist||[]).find(h=>h.y===Y)||{}).res||(gb?'Won Cup':cf?'Lost title game':seed?'Playoffs':'Missed playoffs')});
    if(g.user){try{repApply(g,Y,repSeason(g,g.yrs[g.yrs.length-1],t));}catch(e){softErr('repSeason',e);}return;}   /* your reputation: see gm-career.js */
    {const d=(pct(t)-expectPct(t))*9+(seed?.6:-.3)+(cf?1:0)+(gb?1.2:0)+gauss()*.6;g.ovr=clamp(g.ovr+clamp(Math.round(d),-2,2),Math.max(45,g.o0-GMX.drift),Math.min(95,g.o0+GMX.drift));}});   /* a GM can grow or slip up to GMX.drift (5) points from where he started */
  {const ug=userGM();if(ug&&ug.tid==null&&!(ug.repH||[]).some(h=>h.y===Y))try{repApply(ug,Y,repIdle(ug));}catch(e){softErr('repIdle',e);}}   /* a season out of work: only the drift */
  G.gms.forEach(g=>{if(g.ret)return;g.age++;if(g.tid==null&&!g.user)g.idle=(g.idle||0)+1;});
  /* a front office is more than one person: staff come and go, ideas age, and the edge a GM's operation has moves over his career.
     Each year his underlying ability takes a small random step and is pulled back toward the league norm (osd, orv), so the league's spread of
     front-office quality stays the same while a dominant operation fades over years unless it renews itself, and a weak one can grow.
     His rating follows inside its usual band. The user's own front office is his own decisions, so it never moves this way. */
  if(GMX.osd)G.gms.forEach(g=>{if(g.ret||g.user)return;const b=g.o0??g.ovr;g.o0=clamp(Math.round(b+gauss()*GMX.osd-(b-70)*GMX.orv),GMX.lo,GMX.hi);g.ovr=clamp(g.ovr,Math.max(45,g.o0-GMX.drift),Math.min(95,g.o0+GMX.drift));});
  /* retirements: GMs last far longer than players */
  G.gms.forEach(g=>{if(g.ret||g.user)return;
    const p=g.tid!=null?(g.age>=72?.6:g.age>=66?(g.age-64)*.1:0):(g.age>=62||g.idle>=4?.5:g.ovr<55&&g.idle>=2?.4:0);
    if(R()<p){g.ret=G.year;if(g.tid!=null){(G.wkEv=G.wkEv||[]).push({k:'gmret',gid:g.id,tid:g.tid});g.tidOld=g.tid;g.tid=null;}try{gmHofConsider(g);}catch(e){softErr('gmHofConsider',e);}}});
}
/* ---- the offseason carousel: fire, then hire from a competitive pool ---- */
function gmCarousel(){
  ensureGMs();G.wkEv=G.wkEv||[];
  const vac=[];G.teams.forEach(t=>{if(t.id===G.user)return;if(!gmOf(t.id))vac.push({t,why:'ret',old:G.gms.find(g=>g.tidOld===t.id&&g.ret===G.year)});});
  /* no GM is let go while under contract. When one runs out, the team decides on the same job-security score that used to decide firings:
     renew, on terms that follow how secure the job is, or move on. A GM the team renewed can still be replaced by you, if you are free
     and they would rather have you (see jobsBuild): his contract was up either way. */
  G.teams.forEach(t=>{if(t.id===G.user)return;const g=gmOf(t.id);if(!g||g.user)return;const c=gmCtrInit(g);if(!c||G.year<=ctrEnd(c))return;
    const s=gmSecurity(g),ten=Math.max(1,G.year-g.y0);
    if(R()<declineP(s)){g.firedY=G.year;g.lastTid=t.id;g.tid=null;g.idle=0;delete g.ctr;vac.push({t,why:'exp',old:g,ten,rec:`${t.w}–${t.l}`});}
    else{g.ctr={s:G.year,yrs:renewYrs(s)};g.renY=G.year;g.renS=s;}});
  /* your own contract: when it is up, the verdict comes as offers, or none, on Job offers */
  let expU=null;
  {const ug=userGM();if(ug&&G.user>=0&&ug.tid===G.user){const t=T(G.user),ten=Math.max(1,G.year-ug.y0),c=userCtr();
    if(c&&G.year>ctrEnd(c))expU={ug,t,ten};}}
  /* a GM out of work hears from the teams that want him before they look elsewhere; those jobs stay open until he answers */
  const held=awayCalls(vac);
  if(expU){const jh=jobsBuild(vac);
    if(jh)jh.forEach(id=>held.add(id));
    else{const {ug,t,ten}=expU,rc=gmRecord(ug,t.id);ug.firedY=G.year;ug.lastTid=t.id;ug.tid=null;ug.idle=0;vac.push({t,why:'exp',old:ug,ten,rec:`${t.w}–${t.l}`});   /* nobody wants you, your own owner included: you sit out a season */
      G.away={y0:G.year,from:t.id,rec:`${t.w}–${t.l}`,ten,tot:`${rc.w}–${rc.l}`,po:rc.po,gb:rc.gb,stage:'fired',why:'exp',calls:[],i:0,offers:[],hold:[],vac:{},cap0:capNow()};G.user=-1;}}
  if(!vac.length)return;
  /* the pool: unemployed GMs plus a fresh crop of rising executives; fired GMs can land elsewhere, never back where they were fired,
     and almost never in the same offseason they were let go (only the most respected get a call that fast) */
  let pool=G.gms.filter(g=>!g.ret&&g.tid==null&&!g.user&&!(g.firedY===G.year&&g.ovr<82));
  while(pool.length<vac.length*2+5){const g=mkGM(clamp(66+gauss()*GMX.fsd,GMX.flo,GMX.fhi),ri(34,47));g.rookie=1;G.gms.push(g);pool.push(g);}
  const attr=t=>teamRatings(t.id).ovr*GMX.ta+capRoom(t.id)/12+(seeded(t.id*13+G.year)()*3);
  vac.forEach(v=>v.a=attr(v.t));const mA=vac.reduce((s,v)=>s+v.a,0)/vac.length;
  const open=vac.filter(v=>!held.has(v.t.id)),log=[];
  pool.sort((a,b)=>b.ovr-a.ovr+(R()-.5)*4);
  for(const g of pool){if(!open.length)break;
    const ok=open.filter(v=>v.old!==g&&g.lastTid!==v.t.id);if(!ok.length)continue;
    /* every open job wants the best available GM; the GM picks, and better franchises usually (not always) win */
    const w=ok.map(v=>Math.exp((v.a-mA)/GMX.att)*(.6+R()*.8)),tot=w.reduce((a,b)=>a+b,0);let x=R()*tot,i=0;while(i<w.length-1&&(x-=w[i])>0)i++;
    const v=ok[i];open.splice(open.indexOf(v),1);
    g.tid=v.t.id;g.y0=G.year;g.idle=0;gmHireCtr(g,g.rookie);delete g.firedY;delete g.rookie;gmSync(v.t);
    log.push({v,g,pur:ok.filter(z=>z!==v).sort((a,b)=>b.a-a.a).slice(0,3).map(z=>z.t.id)});}
  log.forEach(e=>{const settled=e.pur.map(tid=>{const h=log.find(x=>x.v.t.id===tid);return h?{tid,gid:h.g.id}:null;}).filter(Boolean);
    G.wkEv.push({k:'gm',tid:e.v.t.id,why:e.v.why,old:e.v.old?e.v.old.id:null,ten:e.v.ten||0,rec:e.v.rec||'',gid:e.g.id,pur:settled});});
}
