/* ===================== trades ===================== */
const tradeOpen=()=>(G.phase==='regular'&&G.week<DEADLINE)||['done','resign','fa','draft','final'].includes(G.phase);
function tradeValue(p){
  /* projected rating: young players get partial credit for their ceiling */
  const pot=scout(p).mid,gw=p.age<=22?.55:p.age<=24?.4:p.age<=26?.2:0,eff=p.ovr+Math.max(0,pot-p.ovr)*gw;
  const base=Math.pow(Math.max(0,eff-56),2);
  const a=ageAdj(p),ageF=a<=27?1:a<=29?.92:a===30?.75:a===31?.6:a===32?.48:a===33?.36:.25;
  const posF=TRADE_POS_F[p.pos]||1;
  return base*ageF*posF*injF(p)*ctlF(p)-salDrag(p);
}
/* hurt in season: out for the year costs ~45% of his value, a shorter injury a little per week missed */
function injF(p){if(!inSeason())return p.sus&&p.sus.g>0?clamp(1-.025*p.sus.g,.75,1):1;   /* an offseason suspension is served next season */
 const left=G.phase==='regular'?Math.max(1,G.sched.length-G.week):3;
  /* a suspension costs games the same way an injury does */
  const wk=Math.max(p.inj&&p.inj.wks>0?p.inj.wks:0,p.sus&&p.sus.g>0?p.sus.g:0);if(!wk)return 1;return wk>=99||wk>=left?.55:clamp(1-.035*wk,.55,1);}
/* where a team is in its cycle. Strength (roster plus results) sets the base; the age of its core decides the close calls: an old, good team is all in,
   an old, mediocre one tears it down. It is read before the season, once more at Week 5, and each offseason phase: one bad week does not turn a contender into a seller. */
function coreAge(tid){const c=roster(tid).filter(p=>p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,14);return c.length?avg(c.map(ageAdj)):27;}
function aiTradeMode(tid){const t=G.teams[tid];if(!t)return 'mid';
  const k=G.year+'|'+(G.phase==='regular'?(G.week<5?'a':'b'):G.phase==='playoffs'||G.phase==='done'?'b':G.phase);
  if(t.tmK!==k||!t.tm){t.tmK=k;t.tm=cached(()=>{const rk=powerRank().map(x=>x.id).indexOf(tid),q=1-rk/Math.max(1,G.teams.length-1),ca=coreAge(tid),old=ca>=CORE_OLD;
    return q>=.72||(q>=.58&&old)?'contend':q<=.27||(q<=.42&&old)?'rebuild':'mid';});}
  return t.tm;}
const CORE_OLD=28.4;
/* cap planning: if a trade would put a team over the cap, which depth contracts would it release to make it work, and what would that cost it? */
function capPlan(tid,inP,outP){
  const outS=new Set(outP.map(p=>p.id)),inS=new Set(inP.map(p=>p.id)),newIn=inP.filter(p=>p.tid!==tid);
  const need=-(capRoom(tid)+outP.reduce((a,p)=>a+p.salary,0)-newIn.reduce((a,p)=>a+p.salary,0))+.25;
  if(need<=0)return {ok:true,cuts:[],cost:0};
  const R0=roster(tid).filter(p=>!outS.has(p.id)),cnt={};[...R0,...newIn].forEach(p=>cnt[p.pos]=(cnt[p.pos]||0)+1);
  const st=new Set(starterIds(tid));
  const cand=R0.filter(p=>!inS.has(p.id)&&cutFree(p)>=.9).map(p=>{const loss=Math.max(0,tradeValue(p))*(st.has(p.id)?1:.3)+(st.has(p.id)?40:0)+deadLaterOf(p)*6;return {p,loss,r:loss/cutFree(p)};}).sort((a,b)=>a.r-b.r);
  const cuts=[];let freed=0,cost=0,n=R0.length+newIn.length,mx=arguments[3]||4;
  for(const c of cand){if(freed>=need||cuts.length>=mx)break;if((cnt[c.p.pos]||0)-1<REQ[c.p.pos]||n-1<RMIN+4)continue;cuts.push(c.p);freed+=cutFree(c.p);cost+=c.loss*.8+25;cnt[c.p.pos]--;n--;}
  return {ok:freed>=need,cuts,cost};
}
function capFixAfterTrade(tid,keep){
  if(tid===G.user||capRoom(tid)>=0)return;
  const plan=capPlan(tid,keep.map(id=>G.players.find(p=>p.id===id)).filter(Boolean),[]);
  plan.cuts.forEach(p=>{logTx({k:'release',tid,pid:p.id,txt:`${cn(T(tid))} released ${p.pos} ${fname(p)} (${p.ovr}) to fit a trade under the cap.`});toFA(p,.85);});
  if(capRoom(tid)<0)aiManage(tid);
}
function aiSideValue(players,tid,incoming,coming){
  const mode=aiTradeMode(tid),leaving=new Set(players.map(p=>p.id));
  /* cap room a team would otherwise leave unused makes a big salary cheap to take on (sharp GMs see this) */
  let free=incoming&&tid!==G.user?(capRoom(tid)-reserve(tid,roster(tid).length+1)-6)*clamp(.4+.6*gsk(tid,'cap'),0,1):0;
  const ts=gsk(tid,'tr');const vals=players.map(p=>{let v=tradeValueBy(p,ts);if(free>0&&p.salary>0){const c=Math.min(free,p.salary);v+=c/p.salary*salDrag(p)*.75;free-=c;}
    const aa=ageAdj(p);
    if(mode==='contend'&&aa>=28&&aa<=31)v*=1.12;
    if(mode==='rebuild'){if(aa>=29)v*=.75;else if(p.age<=25)v*=1.15;if(incoming&&aa>=27)v*=aa>=29?.7:.8;}   /* rebuilders want youth, not veterans */
    if(incoming&&p.req&&p.tid===G.user&&v>0)v*=.88;   /* everyone knows he wants out: you have less leverage */
    /* giving up a starter leaves a hole: the bigger the drop to the next man (or to whoever comes back in the deal), the more it costs, most of all for a contender */
    if(!incoming&&v>0&&tid!==G.user&&!out(p)){
      if(p.req)v*=.85;   /* he has asked out, and the league knows it */
      else{const at=roster(tid).filter(x=>x.pos===p.pos&&!out(x)).sort((a,b)=>b.ovr-a.ovr),st=POS[p.pos].start,i=at.indexOf(p);
        if(i>=0&&i<st){const nxt=at.filter((x,j)=>j>=st&&!leaving.has(x.id))[0],inn=(coming||[]).filter(x=>x.pos===p.pos&&!out(x)).sort((a,b)=>b.ovr-a.ovr)[0];
          const repl=Math.max(45,nxt?nxt.ovr:0,inn?inn.ovr:0),drop=clamp(p.ovr-repl,0,25);
          v*=1+Math.min(1.2,drop*POS_W[p.pos]*.022*(mode==='contend'?1:mode==='rebuild'?.3:.7));}}}
    if(incoming&&v>0){const at=roster(tid).filter(x=>x.pos===p.pos).sort((a,b)=>b.ovr-a.ovr),st=POS[p.pos].start;
      if(at.length>=st&&p.ovr<=at[st-1].ovr)v*=.6;
      else if(mode!=='rebuild'&&p.ovr>=84&&(at.length<st||p.ovr-at[st-1].ovr>=5))v*=mode==='contend'?1.3:1.12;}   /* contenders pay up for an instant difference-maker */
    return v;}).sort((a,b)=>b-a);
  const tax=[1,.65,.45,.3,.2];
  return vals.reduce((s,v,i)=>s+(v>0?v*(tax[i]??.1):v),0);
}
/* ---- draft picks ---- */
const draftYear=()=>['resign','fa','draft'].includes(G.phase)?G.year:G.year+1;
function ensurePicks(){
  G.picks=G.picks||[];G.pkid=G.pkid||1;const y0=draftYear();
  /* mid-draft (a save reopened during the draft): the selections already made used their picks up, so those must not come back */
  const D=G.phase==='draft'&&G.draft?G.draft:null,n=G.teams.length,made=new Set();
  if(D&&D.orig)for(let i=0;i<Math.min(D.idx,D.orig.length);i++)made.add((Math.floor(i/n)+1)+'|'+D.orig[i]);
  for(const y of [y0,y0+1])for(let rd=1;rd<=ROUNDS;rd++)G.teams.forEach(t=>{if(y===y0&&made.has(rd+'|'+t.id))return;if(!G.picks.some(p=>p.y===y&&p.rd===rd&&p.orig===t.id))G.picks.push({id:G.pkid++,y,rd,orig:t.id,own:t.id});});
  G.picks=G.picks.filter(p=>p.y>=y0&&!(p.y===y0&&made.has(p.rd+'|'+p.orig)));
}
const picksOf=tid=>(G.picks||[]).filter(p=>p.own===tid).sort((a,b)=>a.y-b.y||a.rd-b.rd||pickSlot(a)-pickSlot(b));
const pickLbl=pk=>`${pk.y} Round ${pk.rd}${pk.orig!==pk.own?' (via '+T(pk.orig).abbr+')':''}`;
let SMC={k:null};
function leagueCtx(){const k=[G.year,G.phase,G.week,G.players.length,G.txid||0].join('|');   /* the transaction counter, not the log's length: the log is capped at 400, so its length stops changing */
  if(SMC.k!==k){const sm=strengthMap(),pr=cached(()=>powerRank().map(t=>t.id));SMC={k,sm,rk:Object.fromEntries(pr.map((id,i)=>[id,i]))};}return SMC;}
/* a pick's number, once the draft order is set (null before) */
const pickNo=pk=>{if((G.phase==='draft'&&G.draft&&pk.y===G.year)||knownSlot(pk)){const n=pickSlot(pk);if(Number.isInteger(n))return n;}return null;};
const pickProj=pk=>{const n=pickNo(pk);if(n!=null)return `No. ${n}`;const s=leagueCtx().sm[pk.orig];return s<.34?'Early':s<.67?'Mid':'Late';};
/* expected overall slot: actual draft order when known, else projected from team strength (future years regress to the middle) */
function pickSlot(pk){const N=G.teams.length,D=G.draft;
  if(G.phase==='draft'&&D&&D.orig&&pk.y===G.year){const i=D.orig.findIndex((o,j)=>o===pk.orig&&Math.floor(j/N)+1===pk.rd);if(i>=0)return i+1;}
  {const ks=knownSlot(pk);if(ks)return ks;}
  const s=leagueCtx().sm[pk.orig]??.5,f=pk.y>draftYear()?.5+(s-.5)*.5:s;return (pk.rd-1)*N+1+f*(N-1);}
/* one smooth curve across the whole draft: every earlier pick is worth more than every later one */
const slotValue=n=>8+530*Math.exp(-n/3.4)+680*Math.exp(-n/38);   /* fit to measured value by draft slot under the fast development curve (DEV): first-rounders now help at once, so a top pick is worth about a quarter more than it was, a second-rounder the same, and a late pick (a depth player) a little less */
function pickValue(pk,tid){
  let v=slotValue(pickSlot(pk))*(pk.y>draftYear()?.9:1);
  if(tid!=null){const m=aiTradeMode(tid);v*=m==='rebuild'?1.25:m==='contend'?.85:1;const s=gsk(tid,'tr');v*=s>=0?1+.08*s:1+.35*s;}return v;   /* weak GMs treat picks as throw-ins */
}
function evalTrade(){
  const t=UI.trade,ai=t.tid;if(ai==null)return null;
  const mine=t.mine.map(id=>G.players.find(p=>p.id===id)).filter(p=>p&&p.tid===G.user);
  const theirs=t.theirs.map(id=>G.players.find(p=>p.id===id)).filter(p=>p&&p.tid===ai);
  const mineP=(t.mineP||[]).map(id=>G.picks.find(p=>p.id===id)).filter(p=>p&&p.own===G.user);
  const theirsP=(t.theirsP||[]).map(id=>G.picks.find(p=>p.id===id)).filter(p=>p&&p.own===ai);
  const sOut=mine.reduce((s,p)=>s+p.salary,0),sIn=theirs.reduce((s,p)=>s+p.salary,0);
  const res={mine,theirs,mineP,theirsP,userRoom:r2(capRoom(G.user)+sOut-sIn),aiRoom:r2(capRoom(ai)-sOut+sIn)};
  if(!mine.length&&!theirs.length&&!mineP.length&&!theirsP.length){res.verdict='Empty';res.ok=false;res.pct=0;res.empty=true;return res;}
  const vIn=aiSideValue(mine,ai,true)+mineP.reduce((s,p)=>s+pickValue(p,ai),0),vOut=aiSideValue(theirs,ai,false,mine)+theirsP.reduce((s,p)=>s+pickValue(p,ai),0);
  const need=vOut*(1.05-.05*usk('tr')+gsk(ai,'tr')*.1)*repTradeF(repOf(userGM()))+5;let diff=vIn-need;   /* sharp GMs are much harder to beat; your Trades skill takes their usual 5% extra down toward even, and your reputation moves what they ask by +8% (0) to -5% (100) */
  res.pct=need<=0?(vIn>=need?1:0):Math.max(0,Math.min(1,vIn/need));
  const no=(v)=>{res.verdict=v;res.ok=false;res.block=true;return res;};
  if(!tradeOpen()){res.pct=0;return no(G.phase==='regular'?'The trade deadline has passed':'Trades are closed until the season ends');}
  {const tn=[...mine,...theirs].find(tradedNow);if(tn){res.pct=0;return no(pendFA(tn)?`${pname(tn)}’s contract is up`:`${pname(tn)} was already traded this season`);}}
  if(res.userRoom<0)return no('You lack cap room');
  if(res.aiRoom<0){const pl=capPlan(ai,mine,theirs);if(!pl.ok)return no('They lack cap room');res.cuts=pl.cuts;diff-=pl.cost;res.pct=need<=0?res.pct:Math.max(0,Math.min(1,(vIn-pl.cost)/need));}
  if(roster(ai).length-theirs.length+mine.length>RMAX+(inSeason()?2:14))return no('Their roster is full');
  /* quality check: a pile of spare parts can't buy a star, but premium picks are real pieces (two firsts count as a headliner, especially to a rebuilder) */
  const ins=[...mine.map(p=>tradeValue(p)),...mineP.map(p=>pickValue(p,ai))].sort((a,b)=>b-a),topOut=Math.max(0,...theirs.map(p=>tradeValue(p)),...theirsP.map(p=>pickValue(p,null)));
  const qIn=(ins[0]||0)+(ins[1]||0)*.7+(ins[2]||0)*.35,gate=aiTradeMode(ai)==='rebuild'?.42:.5;
  const standing=standingOffer(ai,mine.map(p=>p.id),mineP.map(p=>p.id),theirs.map(p=>p.id),theirsP.map(p=>p.id));
  if(!standing&&(theirs.length||theirsP.length)&&topOut>80&&qIn<topOut*gate){res.pct=Math.min(res.pct,.9);return no('Want a real piece back');}
  /* no-brainer: they give only picks and get back picks that are each at least as good */
  if(!theirs.length&&theirsP.length&&mineP.length>=theirsP.length&&mine.every(p=>tradeValue(p)>=0)){const a=mineP.map(p=>pickValue(p,ai)).sort((x,y)=>y-x),b=theirsP.map(p=>pickValue(p,ai)).sort((x,y)=>y-x);
    if(b.every((v,i)=>a[i]>=v)){res.pct=1;diff=0;}}
  if(standing){res.pct=1;diff=Math.max(diff,0);res.offer=true;}
  res.ok=diff>=0;res.verdict=res.ok?'They’d accept':res.pct>=.85?'Close':res.pct>=.6?'They want more':'Not interested';
  return res;
}
function logTx(o){G.tx=G.tx||[];G.txid=G.txid||1;o.id=G.txid++;o.y=G.phase==='done'?G.year+1:G.year;o.wk=G.phase==='regular'?G.week+1:0;o.ph=G.phase==='done'?'resign':G.phase;G.tx.unshift(o);if(G.tx.length>400)G.tx.length=400;return o;}
function syncDraftOrder(){const D=G.draft;if(G.phase!=='draft'||!D)return;const n=G.teams.length;
  for(let i=D.idx;i<D.order.length;i++){const pk=G.picks.find(p=>p.y===G.year&&p.rd===Math.floor(i/n)+1&&p.orig===D.orig[i]);if(pk)D.order[i]=pk.own;}}
/* a player can be traded once per season; the offseason counts with the season that follows it */
const trSeason=()=>G.phase==='done'?G.year+1:G.year;
/* a contract that has run out can't be traded (re-sign him or let him go), nor one about to run out once the season is over */
const pendFA=p=>!!p&&p.tid!=null&&(p.yrs<=0||(G.phase==='done'&&p.yrs<=1));
const tradedNow=p=>!!p&&(p.trY===trSeason()||pendFA(p));
function execTrade(a,b,ga,gb){
  const pm=id=>G.players.find(p=>p.id===id),pk=id=>G.picks.find(p=>p.id===id);
  const A={pl:(ga.pl||[]).map(pm).filter(Boolean),pk:(ga.pk||[]).map(pk).filter(Boolean)},B={pl:(gb.pl||[]).map(pm).filter(Boolean),pk:(gb.pk||[]).map(pk).filter(Boolean)};
  const snap=S=>({pl:S.pl.map(p=>({id:p.id,n:fname(p),pos:p.pos,ovr:p.ovr,age:p.age})),pk:S.pk.map(x=>{const o={lbl:pickLbl(x),rd:x.rd,y:x.y},n=pickNo(x);if(n!=null)o.n=n;return o;})});   /* n: the pick's number, when the order is already set */
  const tx=logTx({k:'trade',a,b,ga:snap(A),gb:snap(B)});try{tx.ctx=cached(()=>tradeCtx(a,b,A,B));}catch(e){softErr('cached',e);}
  try{if(a!==G.user&&b!==G.user){const tv=S=>S.pl.reduce((t,p)=>t+tradeValueTrue(p),0)+S.pk.reduce((t,k)=>t+pickValue(k,null),0),net=tv(B)-tv(A),ga0=gmOf(a),gb0=gmOf(b);
    [[ga0,net],[gb0,-net]].forEach(([g,n])=>{if(!g)return;g.st=g.st||{tw:0,tl:0};if(n>120)g.st.tw++;else if(n<-120)g.st.tl++;});
    const wn=net>=0?a:b,ls=wn===a?b:a,nn=Math.abs(net),gw=gmOf(wn),gl=gmOf(ls),Sw=wn===a?A:B,Sl=wn===a?B:A;G.savN=G.savN||{};
    if(gw&&gsk(wn,'tr')>=.35&&nn>=180&&(G.savN[G.year]||0)<3){
      const sold=Sw.pl.filter(p=>p.age>=28&&tradeValue(p)-tradeValueTrue(p)>50).sort((x,y)=>y.ovr-x.ovr)[0],got=Sl.pl.filter(p=>p.age<=25&&tradeValueTrue(p)-tradeValue(p)>50).sort((x,y)=>y.ovr-x.ovr)[0],pl=sold||got;
      G.savN[G.year]=(G.savN[G.year]||0)+1;(G.wkEv=G.wkEv||[]).push({k:'savvy',tx:tx.id,w:wn,l:ls,wg:gw.id,lg:gl?gl.id:null,net:nn,ang:sold?'sell':got?'buy':'win',pid:pl?pl.id:null,pn:pl?fname(pl):'',age:pl?pl.age:0,ovr:pl?pl.ovr:0});}}}catch(e){softErr('trade savvy record',e);}
  [...A.pl,...B.pl].forEach(p=>{p.trY=trSeason();});A.pl.forEach(p=>{if(a===G.user)(G.relEv=G.relEv||[]).push({k:'gone',pid:p.id,how:'trade'});p.tid=b;delete p.req;});A.pk.forEach(x=>{x.own=b;});B.pl.forEach(p=>{if(b===G.user)(G.relEv=G.relEv||[]).push({k:'gone',pid:p.id,how:'trade'});p.tid=a;delete p.req;});B.pk.forEach(x=>{x.own=a;});syncDraftOrder();
  capFixAfterTrade(a,B.pl.map(p=>p.id));capFixAfterTrade(b,A.pl.map(p=>p.id));
  const moved=new Set([...A.pl,...B.pl].map(p=>p.id));G.block=(G.block||[]).filter(id=>!moved.has(id));G.offers=(G.offers||[]).filter(o=>!moved.has(o.pid));
  const desc=S=>[...S.pl.map(p=>`${p.pos} ${p.n}`),...S.pk.map(x=>x.lbl)].join(', ')||'nothing';
  tx.txt=`${cn(T(a))} traded ${desc(tx.ga)} to ${cn(T(b))} for ${desc(tx.gb)}.`;

  (G.wkEv=G.wkEv||[]).push({k:'trade',tx:tx.id});
  if(a===G.user||b===G.user)addNews(tx.txt);
  else if([...tx.ga.pl,...tx.gb.pl].some(p=>p.ovr>=80))addNews(tx.txt);
  try{trimRoster(a);trimRoster(b);}catch(e){softErr('trimRoster',e);}
  return tx;
}
/* a team shops a player who wants out: the clubs he would start for, best offer first */
function shopPlayer(p){const s=p.tid;
  const bs=G.teams.map(t=>t.id).filter(b=>b!==s&&b!==G.user).map(b=>{const at=roster(b).filter(x=>x.pos===p.pos&&!out(x)).sort((x,y)=>y.ovr-x.ovr),st=POS[p.pos].start,bar=at.length<st?40:at[st-1].ovr;
    return {b,ok:p.ovr-bar>=2,v:aiSideValue([p],b,true),repl:at.length>=st?at[st-1]:null};}).filter(x=>x.ok).sort((x,y)=>y.v-x.v);
  for(const x of bs.slice(0,6))if(tryDeal(x.b,s,p,x.repl))return true;return false;}
function aiTradeTick(n){
  if(!tradeOpen())return 0;let made=0;
  const pr=cached(()=>powerRank().map(t=>t.id)).filter(id=>id!==G.user),buyers=pr.slice(0,14),sellers=pr.slice(-14);
  /* once per window, a sharp GM on a team that isn't rebuilding goes after a starter */
  {const wn=pr.filter(id=>gsk(id,'tr')>.2&&aiTradeMode(id)!=='rebuild');for(let i=0;i<Math.ceil(n/4);i++)if(wn.length&&R()<.6&&winNow(pick(wn)))made++;}
  for(let k=0;k<n;k++){
    /* a sharp front office shops a veteran it knows is about to decline, to whoever values him most */
    if(R()<.4){const sh=pr.map(id=>({id,w:Math.max(0,gsk(id,'tr'))})).filter(x=>x.w>.15&&aiTradeMode(x.id)!=='contend');   /* contenders keep their veterans */
      if(sh.length){const s=wpick(sh.map(x=>x.id),sh.map(x=>x.w));
        const cand=roster(s).filter(p=>p.yrs>0&&!out(p)&&!tradedNow(p)&&p.age>=27&&p.ovr>=72).map(p=>({p,gap:tradeValue(p)-tradeValueTrue(p)})).filter(x=>x.gap>50).sort((a,b)=>b.gap-a.gap)[0];
        if(cand){const p=cand.p,bs=pr.filter(b=>b!==s).map(b=>{const at=roster(b).filter(x=>x.pos===p.pos&&!out(x)).sort((x,y)=>y.ovr-x.ovr),st=POS[p.pos].start,bar=at.length<st?40:at[st-1].ovr;
            return {b,ok:p.ovr-bar>=3,v:aiSideValue([p],b,true),repl:at.length>=st?at[st-1]:null};}).filter(x=>x.ok).sort((x,y)=>y.v-x.v);
          if(bs[0]&&tryDeal(bs[0].b,s,p,bs[0].repl))made++;}}}
    const sharp=pr.filter(id=>gsk(id,'tr')>.3&&!buyers.includes(id)&&(aiTradeMode(id)==='rebuild'||capRoom(id)-reserve(id,roster(id).length+1)>=15)),   /* sharp rebuilders, and sharp GMs with space to absorb a big contract */b=R()<.35&&sharp.length?pick(sharp):pick(buyers),needs=teamNeeds(b).slice(0,4).map(x=>x.pos),bR=roster(b),bw=Math.max(0,gsk(b,'tr')),bFut=aiTradeMode(b)==='rebuild';let best=null;
    sellers.forEach(s=>{if(s===b)return;roster(s).forEach(p=>{if(p.yrs<=0||out(p)||tradedNow(p)||!needs.includes(p.pos)||p.age<(bw>.2?22:24))return;
      const at=bR.filter(x=>x.pos===p.pos&&!out(x)).sort((x,y)=>y.ovr-x.ovr),st=POS[p.pos].start,bar=at.length<st?40:at[st-1].ovr;
      /* sharp contenders buy players who help now (and know which veterans still have it); sharp rebuilders buy undervalued youth */
      const hid=tradeValueTrue(p)-tradeValue(p),g=(p.ovr-bar)*POS_W[p.pos]*(p.req?1.5:1)*(1+(bFut?0:.5*bw))+bw*Math.max(0,hid)/(bFut?25:60);
      if(!bFut&&bw>.2&&p.ovr-bar<5&&p.age<=24)return;
      if((p.ovr-bar>=3||(bFut&&bw>.2&&p.age<=25&&p.ovr-bar>=-2&&hid>60))&&(!best||g>best.g+R()*4))best={p,s,g,repl:at.length>=st?at[st-1]:null};});});
    if(!best)continue;
    if(tryDeal(b,best.s,best.p,best.repl))made++;
  }
  return made;
}
/* a sharp GM with a real starting hole goes and gets a starter, paying in picks and depth */
function winNow(b){const bR=roster(b),bar={};
  POS_ORDER.forEach(pos=>{const at=bR.filter(x=>x.pos===pos&&!out(x)).sort((x,y)=>y.ovr-x.ovr),st=POS[pos].start;bar[pos]=at.length<st?{v:40,r:null}:{v:at[st-1].ovr,r:at[st-1]};});
  const C=[],mode={};
  for(const p of G.players){if(p.tid==null||p.tid===b||p.tid===G.user||p.yrs<=0)continue;const bb=bar[p.pos];if(!bb||p.ovr-bb.v<4||p.age>31||p.age<22||tradedNow(p)||out(p))continue;
    const m=mode[p.tid]??(mode[p.tid]=aiTradeMode(p.tid));if(m==='contend')continue;C.push({p,s:p.tid,up:p.ovr-bb.v,repl:bb.r});}
  C.forEach(c=>c.sc=c.up*POS_W[c.p.pos]*(c.p.age<=29?1:.8)-tradeValue(c.p)/200);
  C.sort((x,y)=>y.sc-x.sc);for(const c of C.slice(0,4))if(tryDeal(b,c.s,c.p,c.repl))return true;return false;}
/* bring an AI roster back to 53 after a trade: drop the weakest spare player who leaves the least dead money */
function trimRoster(tid,mx0){if(tid===G.user)return;const mx=mx0||(['done','resign','fa','draft'].includes(G.phase)?RMAX+14:RMAX);let g=0;while(roster(tid).length>mx&&g++<(mx0?40:6)){const st=new Set(starterIds(tid));
  const c=roster(tid).filter(p=>!st.has(p.id)&&healthyAt(tid,p.pos)>REQ[p.pos]).sort((a,b)=>(a.ovr+deadLaterOf(a)*3+deadNowOf(a)*2)-(b.ovr+deadLaterOf(b)*3+deadNowOf(b)*2))[0];if(!c)break;
  logTx({k:'release',tid,pid:c.id,txt:`${cn(T(tid))} released ${c.pos} ${fname(c)} (${c.ovr}) to get down to ${mx} players.`});toFA(c,.9);}}
/* b buys p from s: build a package s will take, and check b is willing to pay it (each side judges by its own GM's eye) */
function tryDeal(b,s,p,repl){
    /* a sharp seller prices to the market, not to his own (lower) view of a declining player */
    const sv=aiSideValue([p],s,false,repl&&repl.yrs>0?[repl]:[]),bv=aiSideValue([p],b,true),sw=Math.max(0,gsk(s,'tr'));
    const need=Math.max(sv,sv+(bv-sv)*.8*sw)*1.02+5,st=new Set(starterIds(b)),bR=roster(b);
    const pkg=[],used=new Set();let sum=0;
    const push=a=>{pkg.push(a);sum+=a.v;if(a.pl)used.add(a.pl.id);else used.add('k'+a.pk.id);};
    if(tradedNow(p))return false;
    if(repl&&repl.yrs>0&&!repl.req&&!tradedNow(repl))push({pl:repl,v:Math.max(0,aiSideValue([repl],s,true))});
    const assets=[...picksOf(b).map(pk=>({pk,v:pickValue(pk,s)})),...bR.filter(x=>!st.has(x.id)&&x.yrs>0&&!out(x)&&!tradedNow(x)&&x.age<=27&&x!==repl).map(x=>({pl:x,v:aiSideValue([x],s,true)}))].filter(a=>a.v>0).sort((x,y)=>y.v-x.v);
    while(sum<need&&pkg.length<(p.salary>=10?4:3)&&assets.length){const rem=need-sum,asc=assets.slice().sort((x,y)=>x.v-y.v),fit=asc.find(a=>a.v>=rem),a=fit||assets[0];assets.splice(assets.indexOf(a),1);push(a);}
    if(sum<need)return false;
    const gv=pkg.filter(a=>a.pl).map(a=>a.pl),pB=capPlan(b,[p],gv,2),pS=capPlan(s,gv,[p],2);if(!pB.ok||!pS.ok)return false;
    if(aiSideValue(gv,s,true)+pkg.filter(a=>a.pk).reduce((t,a)=>t+pickValue(a.pk,s),0)-pS.cost<need*(.85+gsk(s,'tr')*.22))return false;
    const cost=pkg.reduce((t,a)=>t+(a.pk?pickValue(a.pk,b):Math.max(0,aiSideValue([a.pl],b,false))*.5),0)+pB.cost;
    if(aiSideValue([p],b,true)<cost*(.75+gsk(b,'tr')*.25))return false;
    execTrade(s,b,{pl:[p.id]},{pl:pkg.filter(a=>a.pl).map(a=>a.pl.id),pk:pkg.filter(a=>a.pk).map(a=>a.pk.id)});return true;
}
function blockOffers(pid,max){
  const p=G.players.find(x=>x.id===pid);if(!p||p.tid!==G.user||tradedNow(p))return [];
  const offers=[];
  G.teams.forEach(t=>{if(t.id===G.user)return;
    if(p.age>=28&&aiTradeMode(t.id)==='rebuild')return;   /* rebuilding teams don't chase veterans */
    const v=aiSideValue([p],t.id,true);if(v<=40)return;
    const rr=seeded(t.id*7919+pid*31+G.year*13+(G.week||0)*101+(G.phase==='regular'?0:7)),target=v*(.97+rr()*.08),st=new Set(starterIds(t.id));
    const assets=[...picksOf(t.id).map(pk=>({pk,v:pickValue(pk,t.id)})),...roster(t.id).filter(x=>x.yrs>0&&!out(x)&&!tradedNow(x)&&x.pos!==p.pos&&(!st.has(x.id)||(x.age<=26&&v>=500))).map(x=>({pl:x,v:aiSideValue([x],t.id,false,[p])}))].filter(a=>a.v>15).sort((x,y)=>y.v-x.v);
    let pkg=[],sum=0;
    {const at=roster(t.id).filter(x=>x.pos===p.pos&&!out(x)).sort((a,b)=>b.ovr-a.ovr),rp=at[POS[p.pos].start-1];if(rp&&rp.yrs>0&&!tradedNow(rp)&&rp.ovr<p.ovr-4&&p.salary>capRoom(t.id)){const v2=aiSideValue([rp],t.id,false);if(v2<target*.8){pkg.push({pl:rp,v:v2});sum+=v2;}}}   /* the starter he'd replace goes back to balance salary */
    for(const a of assets){if(sum>=target*.95||pkg.length>=4)break;if(sum+a.v>target*1.05)continue;pkg.push(a);sum+=a.v;}
    if(sum<v*.9||!pkg.length)return;
    const inSal=pkg.filter(a=>a.pl).reduce((s,a)=>s+a.pl.salary,0);
    if(capRoom(G.user)+p.salary-inSal<0)return;
    {let pl=capPlan(t.id,[p],pkg.filter(a=>a.pl).map(a=>a.pl));
      /* still short of cap room: add a veteran contract to the package as salary ballast (the seller takes it back) */
      if(!pl.ok){const used=new Set(pkg.filter(a=>a.pl).map(a=>a.pl.id)),bal=roster(t.id).filter(x=>!used.has(x.id)&&x.yrs>0&&!out(x)&&!tradedNow(x)&&x.salary>=4&&x.age>=27&&x.pos!=='QB').map(x=>({pl:x,v:Math.max(0,aiSideValue([x],t.id,false))})).sort((a,b)=>b.pl.salary/(b.v+60)-a.pl.salary/(a.v+60));
        while(!pl.ok&&bal.length&&pkg.length<6){const a=bal.shift();a.v*=.3;pkg.push(a);sum+=a.v;pl=capPlan(t.id,[p],pkg.filter(z=>z.pl).map(z=>z.pl));}}
      if(!pl.ok||v-pl.cost<sum*.9)return;
      if(capRoom(G.user)+p.salary-pkg.filter(a=>a.pl).reduce((s,a)=>s+a.pl.salary,0)<0)return;}
    offers.push({tid:t.id,pid,pl:pkg.filter(a=>a.pl).map(a=>a.pl.id),pk:pkg.filter(a=>a.pk).map(a=>a.pk.id),
      score:pkg.reduce((s,a)=>s+(a.pk?pickValue(a.pk,null):tradeValue(a.pl)),0)});
  });
  return offers.sort((a,b)=>b.score-a.score||a.tid-b.tid).slice(0,max||3);
}
/* every offer a team has put in front of you stays good while it's on the table, even if you edit the board and then rebuild it */
function rememberOffers(L){UI.offMemo=(UI.offMemo||[]).concat(L.map(o=>({tid:o.tid,pid:o.pid,pl:o.pl.slice().sort(),pk:o.pk.slice().sort(),k:offKey()})));if(UI.offMemo.length>60)UI.offMemo=UI.offMemo.slice(-60);}
const offKey=()=>G.year+'|'+G.phase+'|'+G.week;
function standingOffer(tid,mine,mineP,theirs,theirsP){if(mine.length!==1||mineP.length)return false;const a=theirs.slice().sort(),b=theirsP.slice().sort(),k=offKey();
  return [...(UI.offMemo||[]),...(G.offers||[]).map(o=>({...o,k}))].some(o=>o.k===k&&o.tid===tid&&o.pid===mine[0]&&o.pl.length===a.length&&o.pk.length===b.length&&o.pl.slice().sort().every((x,i)=>x===a[i])&&o.pk.slice().sort().every((x,i)=>x===b[i]));}
function refreshOffers(){G.block=(G.block||[]).filter(id=>{const p=G.players.find(x=>x.id===id);return p&&p.tid===G.user;});G.offers=tradeOpen()?cached(()=>G.block.flatMap(id=>blockOffers(id))):[];}
function offersSheet(s){
  const p=G.players.find(x=>x.id===s.pid);if(!p)return '';const L=s.offers||[];
  return `<div style="display:flex;gap:14px;align-items:center">${ph(p,'xl')}<div style="min-width:0"><div class="eyebrow">Trade offers</div><h2 style="margin-top:4px">${fname(p)}</h2><div class="muted" style="font-size:13px">${p.pos} · ${p.ovr} OVR · Age ${p.age} · ${money(p.salary)} × ${p.yrs}</div></div></div>
    ${L.length?`<div class="muted" style="font-size:13px">${L.length} team${L.length===1?'':'s'} called. Best offers first.</div>`+L.map((o,i)=>{const t=T(o.tid);
      return `<div class="offerc of2" style="--tc:${t.color}"><div class="card-h" style="margin:0 0 8px"><span class="tteam">${badge(t,'sm')}<b>${cn(t)}</b></span><span class="eyebrow">No. ${prNow().indexOf(t.id)+1} in power rankings</span></div>
        <div class="assets">${assetChips(o.pl,o.pk)}</div><div class="btns" style="margin-top:10px"><button class="btn primary sm" data-act="offAccept" data-v="${i}">Accept</button><button class="btn sm" data-act="offCounter" data-v="${i}">Counter</button><button class="btn sm" data-act="offDecline" data-v="${i}">Decline</button></div></div>`;}).join('')
      :`<div class="card" style="background:var(--surface2)"><b>No offers right now.</b><p class="muted" style="margin:6px 0 0;font-size:14px">No team wants to meet his value at the moment. Try again later, or build your own deal in Make a trade.</p></div>`}`;
}
function acceptOffer(i,obj){
  const o=obj||(G.offers||[])[i];if(!o||!tradeOpen())return false;
  const mp=G.players.find(p=>p.id===o.pid),ok=!!mp&&mp.tid===G.user&&mp.yrs>0&&!tradedNow(mp)&&o.pl.every(id=>{const x=G.players.find(p=>p.id===id);return x&&x.tid===o.tid&&!tradedNow(x);})&&o.pk.every(id=>{const x=G.picks.find(p=>p.id===id);return x&&x.own===o.tid;});
  if(!ok){refreshOffers();warn('That offer is no longer on the table.');return false;}
  /* offers are cached for the week: re-check cap room in case you signed or took on salary since they were made */
  {const inSal=o.pl.reduce((s,id)=>{const x=G.players.find(p=>p.id===id);return s+(x&&x.yrs>0?x.salary:0);},0);
    if(r2(capRoom(G.user)+mp.salary-inSal)<0){warn(`You lack the cap room for this deal. You have ${money(capRoom(G.user))}.`);return false;}}
  execTrade(G.user,o.tid,{pl:[o.pid]},{pl:o.pl,pk:o.pk});refreshOffers();return true;
}
function proposeTrade(){
  const e=evalTrade();if(!e)return;
  if(!e.ok){return;}
  execTrade(G.user,UI.trade.tid,{pl:e.mine.map(p=>p.id),pk:e.mineP.map(p=>p.id)},{pl:e.theirs.map(p=>p.id),pk:e.theirsP.map(p=>p.id)});
  Object.assign(UI.trade,{mine:[],theirs:[],mineP:[],theirsP:[]});refreshOffers();
}

