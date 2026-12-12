/* ===================== out of work ===================== */
/* While you are unemployed G.user is -1: no team is yours, the league plays on without you, and all you have is a phone.
   Each offseason the teams with an opening decide whether to call, by your reputation. After a season out, at least one team calls. */
const SPAM=[['Unknown number','We’ve been trying to reach you about your car’s extended warranty.'],['Sunset Cruise Lines','Congratulations! You’ve been selected for a free three-night cruise. You only pay the port fees.'],['Your cousin Dale','My fantasy league needs a commissioner. It doesn’t pay, but there’s chili.'],['Drive-Time Sports Radio','Got five minutes for a hot take? No, we can’t pay you.'],['Unknown number','Is your refrigerator running?'],['Prestige Dry Cleaners','You left three suits here when you cleaned out your office. Storage fees apply.'],['Beachside Timeshares','Sounds like you’ve got some free time on your hands.'],['GFL Alumni Golf Classic','We need a fourth for Saturday. You’re available, right?'],['Mom','Mr. Alvarez is retiring from the high school. Have you thought about coaching?'],['Customer survey','On a scale of one to ten, how satisfied are you with your current employment?'],['Old college roommate','Settle a bet for me. Would you have taken the quarterback or the tackle?'],['Unknown number','This is a courtesy call about your student loans.'],['The Sandbar Grill','Your tab from last night is still open.'],['A football podcast','We’d love to have you on to talk about what went wrong.'],['Sunny Day Solar','Does your beach house get direct sunlight?'],['Wrong number','Hi, is this Tony’s Pizza? …No? Are you sure?']];
function awayCalls(vac){const held=new Set(),A=G.away,g=userGM();if(!A||!g||G.user!==-1)return held;
  const rz=repOf(g),idle=G.year-A.y0,sm=strengthMap(),real=[];A.vac={};
  if(!(A.fresh&&!(rz>=88||(rz>=80&&gmRecord(g).gb>0)))){   /* just fired: only a champion or a truly exceptional record gets a call the same offseason */shuffle(vac.slice()).forEach(v=>{if(v.t.id===g.lastTid||v.t.id===A.from||v.old===g||real.length>=4)return;
    let p=Math.max(clamp((rz-28)/55,0,.9),Math.min(.3,.05+.04*idle));   /* time heals: the longer you wait, the likelier someone takes a chance */
    if((sm[v.t.id]??.5)>.6)p*=clamp((rz-35)/40,0,1);   /* the best jobs go to the best resumes */
    if(R()<p){real.push(v.t.id);A.vac[v.t.id]={why:v.why,old:v.old?v.old.id:null,ten:v.ten||0,rec:v.rec||''};(A.terms=A.terms||{})[v.t.id]=jobTerms(rz,v.t.id,'open',seeded(v.t.id*53+G.year));}});}
  /* a season sitting out is enough: someone with an opening, or a team that only just renewed its GM, calls */
  if(!real.length&&idle>=1){const v=shuffle(vac.slice()).filter(v=>v.t.id!==g.lastTid&&v.t.id!==A.from&&v.old!==g).sort((a,b)=>(sm[a.t.id]??.5)-(sm[b.t.id]??.5))[0];
    if(v){real.push(v.t.id);A.vac[v.t.id]={why:v.why,old:v.old?v.old.id:null,ten:v.ten||0,rec:v.rec||''};(A.terms=A.terms||{})[v.t.id]=jobTerms(rz,v.t.id,'open',seeded(v.t.id*53+G.year));}
    else{const x=G.teams.map(t=>({t,gm:gmOf(t.id)})).filter(x=>x.gm&&!x.gm.user&&x.gm.renY===G.year&&x.t.id!==g.lastTid).sort((a,b)=>(a.gm.renS??99)-(b.gm.renS??99))[0];
      if(x){const o=x.gm;o.firedY=G.year;o.lastTid=x.t.id;o.tid=null;o.idle=0;delete o.ctr;real.push(x.t.id);A.vac[x.t.id]={why:'exp',old:o.id,ten:Math.max(1,G.year-o.y0),rec:`${x.t.w}–${x.t.l}`};(A.terms=A.terms||{})[x.t.id]=jobTerms(rz,x.t.id,'open',seeded(x.t.id*53+G.year));}}}
  A.fresh=0;A.rz=rz;
  const ns=wpick([0,1,2],[.3,.45,.25]),sp=shuffle(SPAM.map((_,i)=>i)).slice(0,ns);
  A.calls=shuffle([...real.map(tid=>({k:'team',tid})),...sp.map(i=>({k:'spam',i}))]);A.i=0;A.offers=[];A.hold=real.slice();A.cur=null;
  real.forEach(id=>held.add(id));return held;}
/* a job you passed on (or never heard out) goes to someone else, and that team gets on with its offseason */
function awayRelease(tid,vi){const A=G.away;if(A){A.hold=(A.hold||[]).filter(x=>x!==tid);A.offers=(A.offers||[]).filter(x=>x!==tid);}
  if(!gmOf(tid)){const t=T(tid),v=vi||(A&&A.vac&&A.vac[tid])||{};
    let pool=G.gms.filter(g=>!g.ret&&g.tid==null&&!g.user&&g.lastTid!==tid&&!(g.firedY===G.year&&g.ovr<82));
    if(!pool.length){const g=mkGM(clamp(66+gauss()*GMX.fsd,GMX.flo,GMX.fhi),ri(34,47));G.gms.push(g);pool=[g];}
    const g=pool.sort((a,b)=>b.ovr-a.ovr)[Math.min(pool.length-1,Math.floor(R()*3))];g.tid=tid;g.y0=G.year;g.idle=0;gmHireCtr(g,g.rookie);delete g.firedY;delete g.rookie;gmSync(t);
    (G.wkEv=G.wkEv||[]).push({k:'gm',tid,why:v.why||'fired',old:v.old??null,ten:v.ten||0,rec:v.rec||'',gid:g.id,pur:[]});}
  if(G.phase==='resign'){if(ECO.opt)aiOption(tid);aiCapCleanup(tid);aiResign(tid);try{aiExtend(tid);}catch(e){softErr('aiExtend',e);}}}
function awayTake(tid){const A=G.away,g=userGM();if(!A||!g||!(A.hold||[]).includes(tid)||gmOf(tid))return false;
  A.hold.filter(x=>x!==tid).forEach(x=>awayRelease(x));
  const back=G.year>A.y0?{y0:A.y0,y1:G.year-1,from:A.from,cap0:A.cap0||null,old:(A.vac&&A.vac[tid]||{}).old??null,why:(A.vac&&A.vac[tid]||{}).why||''}:null;
  const tm=(A.terms&&A.terms[tid])||jobTerms(A.rz??repOf(g),tid,'open',seeded(tid*53+G.year));
  g.tid=tid;g.y0=G.year;g.idle=0;delete g.firedY;g.ctr={s:G.year,yrs:tm.yrs,pts:tm.pts||ptsFor(repOf(g),tid)};gmSync(T(tid));G.user=tid;G.away=null;if(back)G.back=back;else delete G.back;
  userDesk(tid);skPay(g);return true;}
/* a clean desk: nothing from the old job follows you */
function userDesk(tid){
  Object.assign(UI,{trade:{tid:null,mine:[],theirs:[],mineP:[],theirsP:[]},sheet:null,sheetStack:[],tab:'home',offMemo:[],offCache:{},live:null,cfm:null,homeTab:null});
  G.block=[];G.offers=[];G.rift=[];G.relEv=[];G.relRos=null;G.news=[];G.lastGame=null;G.draftRecap=null;
  G.players.forEach(p=>{delete p.moS;delete p.moP;delete p.moH;delete p.spurn;});
  {const sm=strengthMap();roster(tid).filter(p=>p.yrs<=0).forEach(p=>{negInit(p,tid,sm);if(moraleEnd(p)<=MOR_BAD){p.neg.leave=true;p.neg.walk=true;}});}
  addNews(`Hired as general manager of the ${T(tid).city} ${T(tid).name}.`);
  {const n=roster(tid).filter(p=>p.yrs<=0).length;addNews(n?`${n} contracts are up. Decide who to re-sign.`:'No contracts expired this offseason.');}}
