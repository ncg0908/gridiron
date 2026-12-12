/* playoff odds: simulate the rest of the season many times (margins from roster strength, home field and this year's form; the standings tiebreakers),
   plus exact clinch / elimination checks so "IN" and "OUT" are never guessed */
let PO_ODDS={k:null};
function playoffOdds(){
  const post=['playoffs','done'].includes(G.phase)&&G.po,reg=G.phase==='regular';
  const k=[G.year,G.phase,G.week,G.teams.map(t=>t.w+'-'+t.l).join(''),G.txid||0].join('|');if(PO_ODDS.k===k)return PO_ODDS.v;
  const out={};
  if(post){G.teams.forEach(t=>{const i=G.po.seeds[t.conf].indexOf(t.id);out[t.id]={p:i>=0?1:0,lock:i>=0?'in':'out',seed:i+1};});PO_ODDS={k,v:out};return out;}
  const ids=G.teams.map(t=>t.id),base={};
  G.teams.forEach(t=>{const r=teamRatings(t.id).ovr,gp=reg?t.w+t.l:0,form=gp?clamp((t.pf-t.pa)/gp,-20,20)*.3*Math.min(1,gp/8):0;base[t.id]={r:r+form/PPO,w:reg?t.w:0,pd:reg?t.pf-t.pa:0,pf:reg?t.pf:0};});
  let games=[];
  if(reg)games=G.sched.slice(G.week).flat().filter(g=>!g.played).map(g=>[g.h,g.a,!!g.neutral]);
  else[0,1].forEach(c=>{const L=G.teams.filter(t=>t.conf===c).map(t=>t.id);for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length;j++)games.push([L[i],L[j],true]);});
  const rem={};ids.forEach(id=>rem[id]=0);games.forEach(([h,a])=>{rem[h]++;rem[a]++;});
  const N=Math.max(500,Math.min(1500,Math.round(180000/(games.length+20)))),hits={},dh={};   /* fewer runs when there is more season to simulate: the odds stay within a couple of points */ids.forEach(id=>{hits[id]=0;dh[id]=0;});
  const rs=seeded(G.year*131+G.week*17+7);let gs=null;const gn=()=>{if(gs!==null){const v=gs;gs=null;return v;}const u=rs()||1e-9,v=rs(),m=Math.sqrt(-2*Math.log(u));gs=m*Math.sin(6.283185307*v);return m*Math.cos(6.283185307*v);};   /* standard normal, two at a time */
  const unc=3.2*Math.sqrt(games.length/Math.max(1,G.teams.length*7.5));   /* rosters change: injuries, development, trades. More season left, more doubt */
  /* the same simulation on flat typed arrays: no objects or closures made per run, so 1,500 seasons take a fraction of the time */
  {const NT=G.teams.length,W0=new Int16Array(NT),P0=new Int32Array(NT),R0=new Float64Array(NT),w=new Int16Array(NT),pd=new Int32Array(NT),rr=new Float64Array(NT),tb=new Float64Array(NT),
      HC=new Int32Array(NT),DC=new Int32Array(NT),gh=Int16Array.from(games,x=>x[0]),ga=Int16Array.from(games,x=>x[1]),gu=Uint8Array.from(games,x=>x[2]?1:0),NG=games.length,
      CONF=[0,1].map(c=>G.teams.filter(t=>t.conf===c).map(t=>t.id)),DIV=new Int8Array(NT);
    G.teams.forEach(t=>{W0[t.id]=base[t.id].w;P0[t.id]=base[t.id].pd;R0[t.id]=base[t.id].r;DIV[t.id]=t.div;});
    const cmp=(x,y)=>w[y]-w[x]||pd[y]-pd[x]||tb[y]-tb[x],won=new Uint8Array(NT);
    for(let n=0;n<N;n++){for(let i=0;i<NT;i++){w[i]=W0[i];pd[i]=P0[i];rr[i]=R0[i]+gn()*unc;}
      for(let g=0;g<NG;g++){const h=gh[g],a=ga[g],m=(rr[h]-rr[a])*PPO+(gu[g]?0:2)+gn()*14.5,d=Math.round(m)||(rs()<.5?1:-1);if(d>0)w[h]++;else w[a]++;pd[h]+=d;pd[a]-=d;}
      for(let c=0;c<2;c++){const L=CONF[c];for(const id of L)tb[id]=rs();const o=L.slice().sort(cmp);won.fill(0);let got=0;
        for(const id of o){const dv=DIV[id];if(!(got&(1<<dv))){got|=1<<dv;won[id]=1;HC[id]++;DC[id]++;}}
        let wc=0;for(const id of o){if(!won[id]&&wc<3){HC[id]++;wc++;}}}}
    ids.forEach(id=>{hits[id]=HC[id];dh[id]=DC[id];});}
  const exLocks=reg?clinchExact(games):{};
  G.teams.forEach(t=>{const L=G.teams.filter(x=>x.conf===t.conf&&x.id!==t.id),me=base[t.id],max=me.w+rem[t.id];
    const above=L.filter(x=>base[x.id].w>max).length,canCatch=L.filter(x=>base[x.id].w+rem[x.id]>=me.w).length,D=L.filter(x=>x.div===t.div);
    /* exact: a division title is certain when no rival can reach us; out when a rival is out of reach AND seven teams are (at least three of them take the wild cards) */
    const divIn=D.every(x=>base[x.id].w+rem[x.id]<me.w),divOut=D.some(x=>base[x.id].w>max);
    const ex=reg?exLocks[t.id]:null;
    const lock=ex!==undefined&&ex!==null&&ex!=='?'?ex:reg&&divOut&&above>=7?'out':reg&&(divIn||canCatch<=3)?'in':null;
    out[t.id]={p:lock==='out'?0:lock==='in'?1:clamp(hits[t.id]/N,.001,.999),lock,div:reg&&divIn?1:reg&&divOut?0:clamp(dh[t.id]/N,.001,.999)};});
  PO_ODDS={k,v:out};return out;
}
/* exact clinch/elimination by enumerating every remaining conference result (when few enough games remain).
   In: for every outcome, with all ties going against the team, it still holds a seed. Out: no outcome, even with every tie going its way, gets it in.
   Non-division-winners ahead of a team = teams level or ahead minus the divisions those teams cover (each such division's winner is one of them). */
function clinchExact(games){const res={};
  /* every remaining game that involves a team in the conference counts, including games against the other conference:
     a win or loss there moves the standings just the same (only the conference team's side is tracked) */
  [0,1].forEach(c=>{const C=G.teams.filter(t=>t.conf===c),inC=new Set(C.map(t=>t.id)),gs=games.filter(([h,a])=>inC.has(h)||inC.has(a));
    if(gs.length>17){C.forEach(t=>res[t.id]='?');return;}
    const n=C.length,idx=Object.fromEntries(C.map((t,i)=>[t.id,i])),dv=C.map(t=>t.div),g2=gs.map(([h,a])=>[idx[h]??-1,idx[a]??-1]);
    const canIn=new Array(n).fill(false),canOut=new Array(n).fill(false),w=new Array(n);
    for(let m=0;m<(1<<g2.length);m++){for(let i=0;i<n;i++)w[i]=C[i].w;g2.forEach(([h,a],j)=>{const x=(m>>j)&1?h:a;if(x>=0)w[x]++;});
      for(let x=0;x<n;x++){let a=0,b=0,divA=0,divB=0,lead=true,leadT=true;
        for(let y=0;y<n;y++){if(y===x)continue;if(dv[y]===dv[x]){if(w[y]>=w[x])lead=false;if(w[y]>w[x])leadT=false;}
          if(w[y]>=w[x]){a++;divA|=1<<dv[y];}if(w[y]>w[x]){b++;divB|=1<<dv[y];}}
        const bits=v=>(v&1)+((v>>1)&1)+((v>>2)&1)+((v>>3)&1);
        const inWorst=lead||a-bits(divA)<=2,inBest=leadT||b-bits(divB)<=2;
        if(!inWorst)canOut[x]=true;if(inBest)canIn[x]=true;}}
    C.forEach((t,i)=>res[t.id]=!canOut[i]?'in':!canIn[i]?'out':null);});
  return res;}
function standings(conf){return G.teams.filter(t=>conf==null||t.conf===conf).slice().sort((a,b)=>pct(b)-pct(a)||(b.pf-b.pa)-(a.pf-a.pa)||b.pf-a.pf);}
/* playoff order for a conference: the four division winners are seeds 1-4 (by record), the best three of the rest are the wild cards */
function seedOrder(c){const s=standings(c),win=[0,1,2,3].map(d=>s.find(t=>t.div===d)).filter(Boolean);return [...s.filter(t=>win.includes(t)),...s.filter(t=>!win.includes(t))];}   /* winners ranked by record, then point differential */
const userGame=wk=>wk.find(g=>g.h===G.user||g.a===G.user);
const REQ=Object.fromEntries(POS_ORDER.map(p=>[p,POS[p].start])),RMIN=Object.values(REQ).reduce((a,b)=>a+b,0);
const healthyAt=(tid,pos)=>roster(tid).filter(p=>p.pos===pos&&!out(p)).length;
function ensureFAFor(tid){
  POS_ORDER.forEach(pos=>{if(healthyAt(tid,pos)>=REQ[pos])return;
    const room=Math.max(.75,capRoom(tid)),have=G.players.filter(p=>p.tid===null&&p.pos===pos&&!out(p)&&(p.ask||.75)<=room&&!(p.neg&&p.neg.closed)).length;
    for(let i=have;i<2;i++){const f=genFA(pos,58);f.ask=.75;f.askY=1;}});
}
function posShort(tid){if(tid===G.user)ensureFAFor(tid);for(const pos of POS_ORDER){const h=healthyAt(tid,pos);if(h<REQ[pos])return {pos,have:h,need:REQ[pos]};}return null;}
function poBlocked(){const P=G.po;if(!P||!P.rounds[P.round]||!P.rounds[P.round].some(g=>g.h===G.user||g.a===G.user))return false;const sh=posShort(G.user);if(sh){warn(`You need ${sh.need} healthy ${sh.need===1?sh.pos:sh.pos==='S'?'safeties':sh.pos+'s'} to play.`);return true;}return false;}
const inSeason=()=>G.phase==='regular'||G.phase==='playoffs';   /* the 53-man limit applies until the season is over */
function rosterIssue(final){
  const n=roster(G.user).length;
  if(n>RMAX)return `Cut down to ${RMAX} players (you have ${n}) in Roster.`;
  const sh=posShort(G.user);if(sh)return `You need ${sh.need} healthy ${sh.need===1?sh.pos:sh.pos==='S'?'safeties':sh.pos+'s'} to play (you have ${sh.have}).${capRoom(G.user)<.75?` The cheapest free agent costs ${money(.75)} and you have ${money(Math.max(0,capRoom(G.user)))} in cap room, so release someone first.`:''}`;
  if(final&&payroll(G.user)>capNow())return `You're ${money(payroll(G.user)-capNow())} over the cap. Release or trade players.`;
  return null;
}
/* a roster problem, always with the button that fixes it: the missing position in Market, or your roster */
function issueHTML(iss){if(!iss)return '';const sh=posShort(G.user);
  const broke=sh&&capRoom(G.user)<.75;   /* short at a position and too tight to sign even a minimum deal: the roster comes first */
  return `<p class="loss" style="margin:12px 0 0;font-weight:600">${iss}</p><div class="btns">${broke?`<button class="btn danger" data-act="fixRoster" data-v="">Go to my roster</button>`:''}<button class="btn ${broke?'':'danger'}" data-act="fixRoster" data-v="${sh?sh.pos:''}">${sh?`Find ${/^[FHLMNORSX]/.test(sh.pos)?'an':'a'} ${sh.pos} in Market`:'Go to my roster'}</button></div>`;}
function playWeek(){
  if(G.phase!=='regular')return;
  const here=G.user>=0;   /* false while you are out of work: the league plays on without you */
  if(here){const issue=rosterIssue(false);if(issue){warn(issue);return false;}}
  if(G.week===0){if(here)try{ppiStory();}catch(e){softErr('ppiStory',e);}G.ovrNow=leagueOvr();G.preRank=Object.fromEntries(powerRank().map((t,i)=>[t.id,i+1]));}
  if(G.wkEvW!==G.year+'|'+G.week)G.wkEv=[];   /* events from a week already written up are dropped; moves made since then (your trades, cap cuts) stay for this week's news */
  if(G.week<10)marketTick(G.week>0,1);
  G.teams.forEach(t=>{if(t.id!==G.user)aiManage(t.id);});
  G.prevPower=cached(()=>Object.fromEntries(powerRank().map((t,i)=>[t.id,i+1])));
  if(G.week===0)try{pickCover();}catch(e){softErr('pickCover',e);}   /* the cover is named every year, whether or not you have a job */
  if(G.week<DEADLINE){aiTradeTick(7);G.teams.forEach(t=>{if(t.id!==G.user&&POS_ORDER.some(pos=>healthyAt(t.id,pos)<REQ[pos]))fillReq(t.id);});}   /* trades run after the weekly roster check: a seller left without enough starters at a position fills it before kickoff */
  const wk=G.sched[G.week];
  let fw=null;if(G.week===G.sched.length-1)try{const o=playoffOdds();fw={od:Object.fromEntries(G.teams.map(t=>[t.id,{...o[t.id]}])),sd:Object.fromEntries([0,1].flatMap(c=>seedOrder(c).map((t,i)=>[t.id,i<7?i+1:0])))};}catch(e){fw=null;}
  wk.forEach(g=>{cached(()=>simGame(g,false),1);const h=T(g.h),a=T(g.a);h.pf+=g.hs;h.pa+=g.as;a.pf+=g.as;a.pa+=g.hs;if(g.hs>g.as){h.w++;a.l++;}else{a.w++;h.l++;}});
  const ug=userGame(wk);
  if(ug){const home=ug.h===G.user,us=home?ug.hs:ug.as,them=home?ug.as:ug.hs,opp=T(home?ug.a:ug.h);
    addNews(`${us>them?'Won':'Lost'} ${us}–${them} ${home?'vs':'at'} ${opp.city} ${opp.name}${ug.ot?' (OT)':''}.`);}
  try{weeklyDev();}catch(e){softErr('weeklyDev',e);}
  tickStatus();randomSuspensions(.45);if(G.week+1<DEADLINE)refreshOffers();else G.offers=[];
  G.lastGame=ug?ug.id:null;if(ug)vsUser(ug);cached(()=>addRecap(`Week ${G.week+1}`,wk,checkGameRecords(wk,G.week+1)));G.week++;G.wkEv=[];G.wkEvW=G.year+'|'+G.week;try{cached(()=>relTick('week'));}catch(e){console.error(e);}
  if(G.week===DEADLINE)addNews('The trade deadline has passed.');
  if(G.week>=G.sched.length){startPlayoffs();if(here)try{previewFeature(fw,wk);}catch(e){console.error(e);}}
  return true;
}
function powerScore(t){const r=teamRatings(t.id),gp=t.w+t.l,pd=gp?(t.pf-t.pa)/gp:0,wgt=Math.min(1,gp/8);return r.ovr+wgt*(clamp(pd,-20,20)*.3+(pct(t)-.5)*8);}
/* the power rankings as the League tab shows them: in the offseason, rosters alone */
function prNow(){const fresh=G.phase!=='regular'&&!['playoffs','done'].includes(G.phase);return (fresh?G.teams.slice().sort((a,b)=>teamRatings(b.id).ovr-teamRatings(a.id).ovr):powerRank()).map(t=>t.id);}
function powerRank(){return G.teams.map(t=>({t,sc:powerScore(t)})).sort((a,b)=>b.sc-a.sc).map(x=>x.t);}
function streak(tid){let k=null,n=0;for(let i=Math.min(G.week,G.sched.length)-1;i>=0;i--){const g=G.sched[i]&&G.sched[i].find(x=>x.h===tid||x.a===tid);if(!g||!g.played)break;const w=(g.hs>g.as?g.h:g.a)===tid;if(k===null){k=w;n=1;}else if(k===w)n++;else break;}return k===null?'':(k?'W':'L')+n;}
function startPlayoffs(){
  closeSeasonRecords();
  G.phase='playoffs';
  const seeds=[0,1].map(c=>seedOrder(c).slice(0,7).map(t=>t.id));
  const r0=[0,1].flatMap(c=>[[1,6],[2,5],[3,4]].map(([a,b])=>({h:seeds[c][a],a:seeds[c][b],conf:c}))).map(g=>({...g,id:G.gid++,played:false}));
  G.po={seeds,round:0,rounds:[r0]};
  const inn=seeds.flat().includes(G.user);
  UI.poMoment=null;
  if(inn){const c=T(G.user).conf,sd=seeds[c].indexOf(G.user)+1;UI.poFresh=true;
    UI.poMoment={type:'clinch',tid:G.user,eb:`${G.year} postseason`,h:'Playoff bound',sub:`No. ${sd} seed in the ${CONF_S[c]}`,next:sd===1?'First-round bye':`Wild card vs No. ${9-sd} ${T(seeds[c][8-sd]).name}`};}
  if(G.user>=0)addNews(inn?`Clinched the No. ${seeds[T(G.user).conf].indexOf(G.user)+1} seed in the ${CONF_S[T(G.user).conf]}.`:`Missed the playoffs at ${T(G.user).w}–${T(G.user).l}.`);
}
const RNAMES=['Wild card round','Divisional round','Conference championships',CUP];
function playRound(){
  const P=G.po,r=P.rounds[P.round];UI.poAnim=P.round;G.wkEv=[];
  if(P.round===3){finishAwards();if(!asgDone()){try{asgPlay();}catch(e){console.error(e);}}}   /* the All-Star Game is always played, even when nobody is in the chair to press the button */
  r.forEach(g=>[g.h,g.a].forEach(tid=>{if(tid!==G.user)aiManage(tid);}));
  r.forEach(g=>{cached(()=>simGame(g,true),1);g.w=g.hs>g.as?g.h:g.a;g.l=g.w===g.h?g.a:g.h;T(g.w).pw=(T(g.w).pw||0)+1;T(g.l).pl=(T(g.l).pl||0)+1;
    if(g.h===G.user||g.a===G.user){const won=g.w===G.user;const o=T(won?g.l:g.w);addNews(`${won?'Beat':'Lost to'} ${cn(o)} ${Math.max(g.hs,g.as)}–${Math.min(g.hs,g.as)} in the ${RNAMES[P.round].toLowerCase()}.`);G.lastGame=g.id;vsUser(g);}});
  tickStatus(new Set(r.flatMap(g=>[g.h,g.a])));
  addRecap(RNAMES[P.round],r);
  {const ug=r.find(g=>g.h===G.user||g.a===G.user),rn=RNAMES[P.round],nxt=RNAMES[P.round+1];
    const fin=g=>`${Math.max(g.hs,g.as)}–${Math.min(g.hs,g.as)}${g.ot?' (OT)':''}`;
    UI.poMoment=null;UI.poFresh=true;
    if(ug){const won=ug.w===G.user,o=T(won?ug.l:ug.w);
      UI.poMoment=won?(P.round===3?{type:'champ',tid:G.user,eb:`${G.year} ${CUP}`,h:'Champions',sub:`${T(G.user).city} ${T(G.user).name} beat ${cn(o)} ${fin(ug)}`}
        :{type:'adv',tid:G.user,eb:`${rn} · Final ${fin(ug)}`,h:`${cn(T(G.user))} ${vb(T(G.user),'advances','advance')}`,sub:`On to the ${nxt===CUP?CUP:nxt.toLowerCase().replace(/s$/,'')}`})
        :{type:'out',tid:G.user,eb:`${rn} · Final ${fin(ug)}`,h:'Season over',sub:`Eliminated by the ${o.city} ${o.name}`};}
    else if(P.round===3){const g=r[0];UI.poMoment={type:'other',tid:g.w,eb:`${G.year} ${CUP}`,h:`${cn(T(g.w))} ${vb(T(g.w),'wins','win')} it all`,sub:`${T(g.w).city} beat ${cn(T(g.l))} ${fin(g)}`};}}
  const seedOf=t=>P.seeds[T(t).conf].indexOf(t);
  const mk=g=>({...g,id:G.gid++,played:false});
  if(P.round===0){
    P.rounds.push([0,1].flatMap(c=>{const al=[P.seeds[c][0],...r.filter(g=>g.conf===c).map(g=>g.w)].sort((a,b)=>seedOf(a)-seedOf(b));
      return [{h:al[0],a:al[3],conf:c},{h:al[1],a:al[2],conf:c}];}).map(mk));
  }else if(P.round===1){
    P.rounds.push([0,1].map(c=>{const ws=r.filter(g=>g.conf===c).map(g=>g.w).sort((a,b)=>seedOf(a)-seedOf(b));return mk({h:ws[0],a:ws[1],conf:c,po2:true});}));
  }else if(P.round===2){
    computeAwards();
    const ws=r.map(g=>g.w).sort((a,b)=>pct(T(b))-pct(T(a))||(T(b).pf-T(b).pa)-(T(a).pf-T(a).pa));
    P.rounds.push([mk({h:ws[0],a:ws[1],neutral:true})]);
  }else{
    const g=r[0];G.champ=g.w;G.runnerUp=g.l;G.phase='done';refreshOffers();try{glArchive(G.year);}catch(e){console.error(e);}
    T(g.w).titles=(T(g.w).titles||0)+1;T(g.l).finl=(T(g.l).finl||0)+1;
    const outRound=tid=>{for(let i=0;i<P.rounds.length;i++){if(P.rounds[i].find(q=>q.l===tid))return i;}return -1;};
    G.teams.forEach(t=>{const inn=P.seeds.flat().includes(t.id),ri2=outRound(t.id);
      const res=t.id===g.w?'Won Cup':!inn?'Missed playoffs':['Lost wild card','Lost divisional','Lost conf. final','Lost title game'][ri2]||'Missed playoffs';
      (t.hist||(t.hist=[])).push({y:G.year,w:t.w,l:t.l,pf:t.pf,pa:t.pa,seed:inn?P.seeds[t.conf].indexOf(t.id)+1:0,res});});
    roster(g.w).forEach(p=>{const h=p.hist&&p.hist[p.hist.length-1];if(h&&h.y===G.year)h.ch=1;});
    roster(g.l).forEach(p=>{const h=p.hist&&p.hist[p.hist.length-1];if(h&&h.y===G.year)h.ru=1;});
    G.history.unshift({year:G.year,champ:g.w,ru:g.l,w:G.user>=0?T(G.user).w:null,l:G.user>=0?T(G.user).l:null,sc:`${Math.max(g.hs,g.as)}–${Math.min(g.hs,g.as)}${g.ot?' OT':''}`});
    addNews(`${T(g.w).city} ${T(g.w).name} win the ${G.year} ${CUP}, ${Math.max(g.hs,g.as)}–${Math.min(g.hs,g.as)} over ${T(g.l).city}.`);
  }
  P.round++;
  if(G.user>=0)try{roundFeature(P.round-1);}catch(e){console.error(e);}else UI.poMoment=null;
}
