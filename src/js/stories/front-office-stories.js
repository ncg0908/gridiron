/* ---------- trades ---------- */
function tradeCtx(a,b,A,B){
  const side=(from,to,S)=>S.pl.map(p=>({id:p.id,st:starterIds(from).includes(p.id),need:teamNeeds(to).slice(0,3).some(n=>n.pos===p.pos),req:!!p.req,sal:p.salary,yrs:p.yrs,age:p.age,s:{...p.s}}));
  const tm=tid=>{const t=T(tid),pr=powerRank().map(x=>x.id).indexOf(tid)+1;return {mode:aiTradeMode(tid),rank:pr,w:t.w,l:t.l,room:capRoom(tid)};};
  return {a:tm(a),b:tm(b),pa:side(a,b,A),pb:side(b,a,B),ph:G.phase,wk:G.week+1};
}
function assetVal(q,isPick){if(isPick)return [0,26,11,5,3,2][q.rd]||1;const ag=q.age<=25?1.2:q.age<=28?1:q.age<=30?.8:q.age<=32?.6:.4;return Math.pow(Math.max(0,q.ovr-55),1.6)*ag/5;}
function grade(v){return v>=1.4?'A':v>=1.2?'A-':v>=1.05?'B+':v>=.92?'B':v>=.8?'B-':v>=.68?'C+':v>=.56?'C':v>=.44?'D':'F';}
function tradeHead(r,to,from,star,big){
  const T1=cn(to),F=cn(from),P=`${star.pos} ${star.n}`,L=star.n.split(' ').slice(-1)[0],v=(a,b)=>vb(to,a,b);
  const H=big?[`${T1} ${v('lands','land')} ${P} from ${F}`,`${F} ${vb(from,'ships','ship')} ${P} to ${T1}`,`${L} is headed to ${to.city}`,`${T1} ${v('swings','swing')} big, ${v('acquires','acquire')} ${P}`,
      `${T1} ${v('goes','go')} all in for ${P}`,`${F} ${vb(from,'cashes','cash')} in on ${L}`,`Shake-up: ${P} traded to ${T1}`,`${T1} ${v('pries','pry')} ${L} away from ${F}`,`${P} changes colors: ${F} to ${T1}`]
    :[`${T1} ${v('adds','add')} ${P} in trade with ${F}`,`${F} ${vb(from,'deals','deal')} ${P} to ${T1}`,`${T1} ${v('picks','pick')} up ${P}`,`${L} on the move to ${to.city}`];
  return pickS(r,H);}
function tradeDek(r,A,B,gotA,gotB,C){
  const ma=C&&C.a.mode,mb=C&&C.b.mode;
  return lpick(r,[`${cn(A)} ${tv(cn(A),'gets')} ${gotA}. ${pickS(r,['Inside the thinking on both sides.','Here is how it came together.','The reasoning on both sides.'])}`,`${cn(B)} walks away with ${gotB}. Who won, and why it happened now.`,`${cn(A)} ${tv(cn(A),'adds')} ${gotA}; ${cn(B)} ${tv(cn(B),'adds')} ${gotB}.`,`Why ${cn(A)} wanted ${gotA}, and what ${cn(B)} saw in ${gotB}.`,`${cn(B)} ${tv(cn(B),'lands')} ${gotB}. How the two sides got there.`,
    ma==='contend'||mb==='contend'?`A contender pushes its chips in. The case for both front offices.`:`Two front offices, two different timelines. How the deal came together.`,
    `${cn(A)} ${tv(cn(A),'gets')} ${gotA}. ${pickS(r,['The motives, the grades and the fallout.','Grades and fallout inside.','Who won it, and what it means.'])}`,`${cn(B)} ${tv(cn(B),'adds')} ${gotB}. Breaking down the logic, piece by piece.`]);}
/* ---- front-office stories: the sharp GMs' wins, made visible ---- */
const FO_TAG='Front office';
const aRated=n=>(/^(8|11|18)/.test(String(n))?'an':'a')+` ${n}-rated`;
function savvyStory(e){
  const x=(G.tx||[]).find(t=>t.id===e.tx);if(!x)return null;const W=T(e.w),L=T(e.l),Wg=gmById(e.wg),Lg=gmById(e.lg),p=G.players.find(q=>q.id===e.pid),r=seeded(e.tx*29+3);
  if(!Wg)return null;const N=gmName(Wg),pn=p?fname(p):e.pn,gotW=x.a===W.id?x.gb:x.ga;
  const retL=[...(gotW.pl||[]).map(q=>`${posW(q.pos)} ${q.n}`),...(gotW.pk||[]).map(k=>`${aOf(k.y)} ${k.y} ${ordW(k.rd)}-rounder`)];
  const sameDiv=W.conf===L.conf&&W.div===L.div;
  const h=e.ang==='sell'?pickS(r,[`Savvy front office: ${cn(W)} ${vb(W,'sells','sell')} high on ${pn}`,`${N} cashes out on ${pn} at the right time`,`${cn(W)} ${vb(W,'gets','get')} out ahead of ${possN(pn)} decline`])
    :e.ang==='buy'?pickS(r,[`Savvy front office lands a steal: ${cn(W)} ${vb(W,'buys','buy')} low on ${pn}`,`${cn(W)} ${vb(W,'pries','pry')} ${pn} loose from ${cn(L)}`,`Why ${N} wanted ${pn} so badly`])
    :pickS(r,[`Savvy front office wins the ${W.city}–${L.city} trade`,`Executives around the league say ${cn(W)} won this one`,(Wg.st&&Wg.st.tw>=2)?`${N} does it again`:`${N} wins the trade`]);
  const why=e.ang==='sell'?`${pn} is ${e.age} and, by most scouts' reading, already past his peak. ${cn(W)} flipped him to ${cn(L)} for ${retL.length?andList(retL):'a strong package'} while the rest of the league still sees the name, not the decline.`
    :e.ang==='buy'?`${pn} is ${e.age}, and people in the ${W.name} building believe there is a lot more in him than his ${e.ovr} rating shows. ${cn(L)} ${tv(cn(L),'sees')} a role player. ${cn(W)} ${tv(cn(W),'sees')} a future starter.`
    :`Run the numbers on what each side gave up, and ${cn(W)} came out well ahead${retL.length?`, landing ${andList(retL)}`:''}.`;
  const lgl=Lg?(Lg.ovr<62?`For ${cn(L)}, it is the latest head-scratcher from ${gmName(Lg)}, whose deals have drawn criticism around the league.`:`${cn(L)} general manager ${gmName(Lg)} defended the move as filling an immediate need.`):'';
  const divNote=sameDiv?`Pulling it off against ${aOf(divName(W))} ${divName(W)} rival only makes it sting more in ${L.city}.`:'';
  return mkStory({k:'fo',tx:e.tx,tag:FO_TAG,s:46+Math.min(20,e.net/40)+(sameDiv?6:0),h,dek:pickS(r,[`${N} keeps winning trades.`,`Another shrewd move from one of the league's sharpest front offices.`,`The kind of deal that keeps a franchise winning year after year.`]),
    body:[['lead',why],['lead',divNote],['gm',(Wg.st&&Wg.st.tw>=2)?pickS(r,[`By the Wire's count it is the ${ordW(Wg.st.tw)} trade ${N} has won${Wg.st.tl?`, against ${nWord(Wg.st.tl)} lost`:' without losing one'}.`,`${N} has now come out ahead in ${nWord(Wg.st.tw)} trades${Wg.st.tl?` and behind in ${nWord(Wg.st.tl)}`:''}.`]):lpick(r,[`${cn(W)} general manager ${N} has a reputation as one of the league's best dealmakers.`,`${N}, who runs the ${cn(W)} front office, has made a habit of reading the market early.`])],['other',lgl]],
    quotes:[[N,`${cn(W)} general manager`,qpick(r,[e.ang==='sell'?`Moving ${pn} wasn't easy, but we make decisions a year early instead of a year late.`:e.ang==='buy'?`We've had our eye on ${pn} for a long time. Getting him out of ${L.city} was a priority.`:'',...QB.savvy,`You have to be willing to make the unpopular move.`,`We liked the value we got back from ${cn(L)}. That's all I'll say.`]),'lead'],
      ...(Lg?[[gmName(Lg),`${cn(L)} general manager`,qpick(r,[`I don't worry about grades on trade day. Ask me again in December.`,`We addressed what we needed to address. Time will tell who won.`]),'other']]:[])],

    facts:[['GM',Wg.l],['Trade grade','A'],...(p?[['Player',`${p.pos} · ${p.age}`]]:[])],tids:[W.id,L.id],act:'gm',v:Wg.id});}
function stealStory(e){const p=G.players.find(q=>q.id===e.pid),t=T(e.tid),g=gmOf(e.tid);if(!p||!g)return null;const r=seeded(p.id*61+G.year),N=gmName(g),mk=askSalary(p),tp=wxTeamPulse(t);
  const cheap=e.amt<=mk*.85;
  return mkStory({k:'fo',tag:FO_TAG,s:44+(p.ovr-74),h:pickS(r,[`Savvy front office lands a steal: ${fname(p)} to ${cn(t)}`,`${cn(t)} ${vb(t,'finds','find')} the bargain of free agency in ${fname(p)}`,cheap?`Under the radar: ${fname(p)} signs with ${cn(t)} for just ${moneyW(e.amt)}`:`${N} bets on ${fname(p)}`]),
    dek:cheap?`${cap1(aRated(p.ovr))} ${posW(p.pos)} at ${moneyW(e.amt)} a year, under his market value of about ${moneyW(mk)}.`:`${cn(t)} ${tv(cn(t),'believes')} the ${p.age}-year-old has another level to reach.`,
    body:[['lead',`${cn(t)} signed ${posW(p.pos)} ${fname(p)} (${p.ovr} OVR) to ${aOf(numW(e.yrs))} ${numW(e.yrs)}-year deal at ${moneyW(e.amt)} per season.`],
      ['val',cheap?`Players of his caliber usually cost about ${moneyW(mk)} a year. ${N} waited out the market and got him for ${moneyW(mk-e.amt)} a year less, leaving ${cn(t)} with ${moneyW(tp.room)} still in cap room.`:`Scouts elsewhere had him pegged as ${aOf(potWord(p))} ${potWord(p)}-level player. ${cn(t)} ${tv(cn(t),'is')} betting he becomes more.`],
      ['fit',tp.qb&&p.pos!=='QB'?`He joins a ${t.name} core led by ${fname(tp.qb)} (${tp.qb.ovr} OVR) without breaking the cap sheet.`:`It is the kind of move that has made ${N} one of the league's most respected front-office minds.`]],
    quotes:[[N,`${cn(t)} general manager`,qpick(r,[`We had ${p.l} high on our board all spring. Getting him at ${moneyW(e.amt)} made it easy.`,...QB.steal,`Everyone was chasing headlines. We were chasing value.`]),'val'],
      [fname(p),`${p.pos}, ${cn(t)}`,qpick(r,[`People slept on my film. ${N} didn't. I can't wait to prove him right in ${t.city}.`,`The role in ${t.city} was right, the fit was right, and I'm ready to outplay this deal.`]),'fit']],

    facts:[['Contract',`${moneyW(e.amt)} × ${e.yrs}`],['Market value',moneyW(mk)],['OVR',p.ovr]],pid:p.id,act:'player',v:p.id});}
function capStory(e){const t=T(e.tid),g=gmOf(e.tid);if(!g)return null;const r=seeded(e.tid*13+G.year),tp=wxTeamPulse(t),ls=wxLastSeason(t);
  const bad=tp.badDeals[0],cutP=e.pid!=null?G.players.find(q=>q.id===e.pid):null,suitors=cutP?wxSuitors(cutP,t.id,2):[];
  const badLine=bad?`Start with the contracts still on the books: ${posW(bad.pos)} ${fname(bad)} (${bad.ovr} OVR) is counting ${moneyW(bad.salary)} a year at age ${bad.age}${tp.badDeals[1]?`, and ${posW(tp.badDeals[1].pos)} ${fname(tp.badDeals[1])} is on the ledger for ${moneyW(tp.badDeals[1].salary)}`:''}.`:'';
  const deadLine=tp.dead>=3?`${cn(t)} ${vb(t,'is','are')} also carrying ${moneyW(tp.dead)} in dead money from past moves that didn't pan out.`:'';
  const modeLine=ls&&ls.seed?`Worse, ${cn(t)} went ${ls.w}–${ls.l} and made the playoffs a year ago — a contender forced to strip pieces while its window is open.`:ls&&ls.w<=6?`Being cap-strapped after ${aOf(ls.w)} ${ls.w}–${ls.l} finish is the worst place a front office can live.`:'';
  const suiLine=suitors.length?`${e.pn} won't wait long on the open market: ${suitors.map(x=>`${cn(x.t)} (${moneyW(x.room)} in room)`).join(' and ')} ${suitors.length>1?'both have':'has'} a clear hole at ${e.pos}.`:'';
  return mkStory({k:'coach',tag:FO_TAG,s:40+(e.pn?6:0),h:pickS(r,[`Cap crunch in ${t.city}`,`${cn(t)} ${vb(t,'is','are')} paying for past deals`,`${possN(gmName(g))} spending catches up with ${cn(t)}`,e.pn?`Cap casualty: ${cn(t)} forced to cut ${e.pos} ${e.pn}`:`${cn(t)} ${vb(t,'hits','hit')} the salary cap wall`]),
    dek:e.pn?`Over the cap, ${cn(t)} had to release ${posW(e.pos)} ${e.pn} (${e.ovr} OVR).`:`${cn(t)} ${vb(t,'starts','start')} the offseason ${moneyW(-e.room)} over the cap and will have to cut players to get under.`,
    body:[['lead',e.pn?`${cn(t)} committed more money than the salary cap allowed, and the bill finally came due: ${posW(e.pos)} ${e.pn}, ${aOf(e.ovr)} ${e.ovr}-rated starter, was released just to get compliant.`:`${cn(t)} entered the offseason ${moneyW(-e.room)} over the salary cap, the direct result of big veteran contracts that outlived their production.`],
      ['why',badLine],['why',deadLine],['why',modeLine],['next',suiLine||`Around the league, rival executives point to ${t.city} as a cautionary tale about pushing money down the road.`]],
    quotes:[[gmName(g),`${cn(t)} general manager`,qpick(r,[e.pn?`Releasing ${e.pn} was the hardest call I've made here, but the cap math left us no choice.`:`We pushed chips in to win, and now we have to reset the books. That's part of the job.`,`Nobody likes cap casualties. We'll get compliant, get younger, and keep moving.`]),'lead'],
      [`Rival general manager`,`League personnel`,qpick(r,[`You could see this coming in ${t.city} two years ago. The bill always shows up.`,`When you're paying ${bad?moneyW(bad.salary)+' for '+bad.l:'top dollar for declining veterans'}, the cap eventually makes your decisions for you.`]),'why']],
    facts:[[e.pn?'Released':'Over cap',e.pn?`${e.pos} ${e.pn}`:moneyW(-e.room)],['Dead cap',moneyW(tp.dead)],['GM',g.l]],tids:[t.id],act:'gm',v:g.id});}
function tradeStory(x){
  const C=x.ctx;if(!C)return null;const r=seeded(x.id*101+7);
  const A=T(x.a),B=T(x.b),gotA=x.gb,gotB=x.ga,mine=x.a===G.user||x.b===G.user,sameDiv=A.conf===B.conf&&A.div===B.div;
  const val=S=>S.pl.reduce((s,q)=>s+assetVal(q),0)+S.pk.reduce((s,k)=>s+assetVal(k,1),0);
  const fit=(c,S,pl)=>{let f=1;if(c.mode==='contend'&&S.pl.some(q=>q.ovr>=75))f+=.12;if(c.mode==='rebuild'&&(S.pk.some(k=>k.rd<=2)||S.pl.some(q=>q.age<=25)))f+=.12;if(c.mode==='contend'&&S.pk.length&&!S.pl.length)f-=.1;return f;};
  const vA=val(gotA)*fit(C.a,gotA),vB=val(gotB)*fit(C.b,gotB),gA=grade(vA/Math.max(1,vB)),gB=grade(vB/Math.max(1,vA));
  const all=[...gotA.pl.map(q=>({...q,to:x.a,from:x.b,cx:C.pb.find(c=>c.id===q.id)})),...gotB.pl.map(q=>({...q,to:x.b,from:x.a,cx:C.pa.find(c=>c.id===q.id)}))].sort((a,b)=>b.ovr-a.ovr),star=all[0];
  const r1=[...gotA.pk,...gotB.pk].filter(k=>k.rd===1).length;
  const big=(star&&star.ovr>=78&&star.pos!=='K'&&star.pos!=='P')||r1>0;if(!big&&!mine)return null;
  /* draft picks in a list, the same year and round counted together: "two 2028 first-round picks" */
  const pickList=pk=>{const m=new Map();pk.forEach(k=>{const z=k.y+'|'+k.rd;m.set(z,(m.get(z)||0)+1);});return [...m].map(([z,n])=>{const [y,rd]=z.split('|');return n>1?`${nWord(n)} ${y} ${ordW(+rd)}-round picks`:`${aOf(y)} ${y} ${ordW(+rd)}-round pick`;});};
  const assets=S=>[...S.pl.map(q=>`${posW(q.pos)} ${q.n} (${q.ovr})`),...pickList(S.pk)];
  const list=a=>a.length<=1?(a[0]||'nothing'):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
  const when=C.ph==='regular'?(C.wk>=DEADLINE-1?`with the Week ${DEADLINE} deadline closing in`:`in Week ${C.wk}`):C.ph==='draft'?'on draft night':C.ph==='done'?'just days after the '+CUP:'this offseason';
  const injRep=star?wxMissing(star.to).find(m=>m.pos===star.pos):null;
  const starLive=star?G.players.find(q=>q.id===star.id):null,starPulse=starLive?wxPlayerPulse(starLive,T(star.to)):null;
  const PN={QB:'quarterback',RB:'running back',WR:'receiver',TE:'tight end',OL:'offensive line',DL:'defensive line',LB:'linebacker',CB:'cornerback',S:'safety',K:'kicker',P:'punter'},PAT=pos=>`${/^(OL|DL)$/.test(pos)?'on the':'at'} ${PN[pos]||pos}`;
  const why=(t,c,got,gave,other)=>{const rs=[],gp=got.pl.slice().sort((a,b)=>b.ovr-a.ovr)[0],gv=gave.pl.slice().sort((a,b)=>b.ovr-a.ovr)[0];
    const gpc=gp&&[...C.pa,...C.pb].find(z=>z.id===gp.id),gvc=gv&&[...C.pa,...C.pb].find(z=>z.id===gv.id);
    if(c.mode==='contend'){const at=c.w+c.l?` at ${c.w}–${c.l}`:'';rs.push(lpick(r,[`${cn(t)} ${vb(t,'sits','sit')} ${ordW(c.rank)} in the power rankings${at}, and this is a team built to win now`,`at ${ordW(c.rank)} in the power rankings${at}, ${cn(t)} ${vb(t,'is','are')} playing for this season, not the next one`,`${cn(t)} ${vb(t,'is','are')} ${ordW(c.rank)} in the power rankings${at} and ${vb(t,'sees','see')} a window worth pushing through`,`a team ranked ${ordW(c.rank)}${at} doesn't wait on the future, and ${cn(t)} didn't`]));}
    else if(c.mode==='rebuild'&&!(got.pl.some(q=>q.ovr>=80)&&gave.pk.length))rs.push(`${cn(t)} ${vb(t,'is','are')} ${ordW(c.rank)} in the power rankings${c.w+c.l?` at ${c.w}–${c.l}`:''} and ${vb(t,'has','have')} quietly started a rebuild`);
    if(gp&&injRep&&star&&gp.id===star.id&&t.id===star.to)rs.push(`with ${fname(injRep)} sidelined at ${gp.pos}, the front office couldn't wait and went out to get ${gp.n} (${gp.ovr} OVR) immediately`);
    else if(gp&&gpc&&gpc.need)rs.push(gp.ovr>=72&&starterIds(t.id).includes(gp.id)?lpick(r,[`${cap1(PN[gp.pos]||gp.pos)} was one of ${possT(t)} biggest holes, and ${gp.n.split(' ').slice(-1)[0]} (${gp.ovr} OVR) should step straight into the lineup`,`${gp.n.split(' ').slice(-1)[0]} (${gp.ovr} OVR) fills a real need ${PAT(gp.pos)} and should start right away`,`the depth chart ${PAT(gp.pos)} was thin, and ${gp.n.split(' ').slice(-1)[0]} (${gp.ovr} OVR) walks in as the starter`]):`${gp.n.split(' ').slice(-1)[0]} (${gp.ovr} OVR) gets a chance to start ${PAT(gp.pos)}, a spot where ${cn(t)} had little`);
    else if(gp&&gp.ovr>=75)rs.push(lpick(r,[`${gp.n} (${gp.ovr} OVR) adds another proven piece ${PAT(gp.pos)}`,`${gp.n} (${gp.ovr} OVR) makes the group ${PAT(gp.pos)} stronger right away`,`${gp.n} (${gp.ovr} OVR) brings a reliable starter ${PAT(gp.pos)}`]));
    if(got.pk.length&&c.mode!=='contend'){const grp={};got.pk.forEach(k=>{const z=`${k.y} ${ordW(k.rd)}-rounder`;grp[z]=(grp[z]||0)+1;});const pl=Object.entries(grp).map(([z,n])=>n>1?`${nWord(n)} ${z}s`:`the ${z}`);{const g2=got.pk.length>1;rs.push(lpick(r,[`${list(pl)} ${g2?'give':'gives'} the front office more ammunition for the draft`,`${list(pl)} ${g2?'add':'adds'} to a draft stash that keeps growing`,`${list(pl)} ${g2?'are':'is'} the real prize: more chances to build through the draft`]));}}
    if(gv&&gvc&&gvc.req)rs.push(`${gv.n} had asked out, and the team chose to get value back rather than let the situation fester`);
    else if(gv&&gv.age>=30&&c.mode!=='contend')rs.push(`moving the ${gv.age}-year-old ${gv.n} now sells before his decline does`);
    const salOut=gave.pl.reduce((s,q)=>{const z=[...C.pa,...C.pb].find(y=>y.id===q.id);return s+(z?z.sal:0);},0),salIn=got.pl.reduce((s,q)=>{const z=[...C.pa,...C.pb].find(y=>y.id===q.id);return s+(z?z.sal:0);},0);
    if(salOut-salIn>=3)rs.push(lpick(r,[`it also clears ${moneyW(salOut-salIn)} in cap space`,`it also frees up ${moneyW(salOut-salIn)} under the cap`,`it also takes ${moneyW(salOut-salIn)} off the books`]));
    if(!rs.length)rs.push(`the front office saw a chance to upgrade on the margins`);
    return rs;};
  const wa=why(A,C.a,gotA,gotB,B),wb=why(B,C.b,gotB,gotA,A);
  /* the two sides share one framing, picked per trade, so the paragraphs read as a pair without every trade story sounding alike */
  const blS=wa[0].startsWith(cn(A)+' ')||wb[0].startsWith(cn(B)+' ')?0:pickS(r,[0,1,2,3]),blL=t=>[`Why ${cn(t)} did it:`,`${possT(t)} thinking:`,`The case for ${cn(t)}:`,`From ${possT(t)} side:`][blS];
  const bl=(t,rs)=>`${blL(t)} ${rs.slice(0,3).map((x,i)=>cap1(i?x.replace(/^it also /,'It also '):x.replace(/^it also /,'it '))).join('. ')}.`;
  const modes=C.a.mode==='contend'&&C.b.mode==='rebuild'||C.b.mode==='contend'&&C.a.mode==='rebuild';
  const PW={QB:'quarterback',RB:'running back',WR:'receiver',TE:'tight end',OL:'lineman',DL:'defensive lineman',LB:'linebacker',CB:'cornerback',S:'safety',K:'kicker',P:'punter'};
  const back=star?(S=>list([...S.pl.map(q=>`${PW[q.pos]||q.pos} ${q.n}`),...pickList(S.pk)]))(star.to===x.a?gotB:gotA):'';
  const div2=sameDiv?lpick(r,[` They did it inside the ${divName(A)}, so they will see each other twice a year.`,` It is a rare deal between ${divName(A)} rivals.`]):'';
  const body=[['lead',big&&star?lpick(r,[`${cn(T(star.from))} sent ${PW[star.pos]||star.pos} ${star.n} (${star.ovr}) to ${cn(T(star.to))} ${when}, getting ${back} in return.${div2}`,`${cn(T(star.to))} ${vb(T(star.to),'landed','landed')} ${PW[star.pos]||star.pos} ${star.n} from ${cn(T(star.from))} ${when}${modes?', a contender buying from a seller':''}. The price: ${back}.${div2}`,`${cn(T(star.from))} ${tv(cn(T(star.from)),'has')} moved on from ${star.n}. The ${star.ovr}-rated ${PW[star.pos]||star.pos} goes to ${cn(T(star.to))} ${when}, and ${cn(T(star.from))} ${vb(T(star.from),'gets','get')} ${back}.${div2}`]):big?pickS(r,[`${cn(A)} and ${cn(B)} ${pickS(r,['struck a franchise-altering deal','pulled off a headline-grabbing trade','shook up the league with a trade'])} ${when}${modes?', a contender buying from a seller':''}.${div2}`,`It is ${modes?'the classic contender-meets-seller swap':'a deal both sides will have to defend'}, made ${when}.${div2}`]):`${cn(A)} and ${cn(B)} completed a ${pickS(r,['quiet','depth','under-the-radar'])} trade ${when}.`]];
  body.push(['why',bl(A,wa)],['why',bl(B,wb)]);
  if(star){const sx=star.cx&&star.cx.s;if(sx&&sx.gp>=3&&perfLine(sx,star.pos))body.push(['star',`In ${nWord(sx.gp)} game${sx.gp===1?'':'s'} for ${cn(T(star.from))}, ${star.n.split(' ').slice(-1)[0]} had ${perfLine(sx,star.pos).replace(/; /g,', plus ')}${starPulse&&starPulse.mvpRk>0&&starPulse.mvpRk<=5?`, good for No. ${starPulse.mvpRk} on the MVP ladder`:''}.`]);}
  body.push(['grade',`Wire grades: ${cn(A)} ${gA}, ${cn(B)} ${gB}. ${gA[0]<gB[0]?lpick(r,[`${cn(A)} won this one on paper`,`The edge goes to ${cn(A)}`,`${cn(A)} got the better end, for now`]):gB[0]<gA[0]?lpick(r,[`${cn(B)} came out ahead on paper`,`The edge goes to ${cn(B)}`,`${cn(B)} got the better end, for now`]):lpick(r,['A fair deal for both sides','Neither side got fleeced','It is hard to pick a winner','Both teams can sell this one'])}.`]);
  const quotes=[];
  if(star){const nt=T(star.to),ft=T(star.from);quotes.push([star.n,`${star.pos}, ${cn(nt)}`,qpick(r,[sameDiv?`Going straight across the ${divName(A)} is wild. I've already got our games against ${cn(ft)} circled.`:'',`I'm ready to go to work. ${cn(nt)} ${tv(cn(nt),'wants')} to win right now, and so do I.`,`It's a business. I loved my time in ${ft.city}, but I'm locked in on ${cn(nt)} now.`,`When I heard ${nt.city} called, I smiled. This is a team that can make a run.`,...QB.tradePlayer]),'star']);}
  [[A,C.a],[B,C.b]].forEach(([t,c])=>{if(t.id===G.user||quotes.length>=2)return;const oth=t===A?B:A;quotes.push([gmN(t),`${cn(t)} general manager`,c.mode==='contend'?qpick(r,[star&&star.to===t.id?`Adding ${star.n} gives this locker room a real jolt. We think we can play in February.`:'',`You don't get many windows like this in ${t.city}. We weren't going to sit still.`,...QB.tradeContend]):c.mode==='rebuild'?qpick(r,[`Moving good players to ${cn(oth)} ${tv(cn(oth),'is')} never easy, especially for our fans, but we're building something that lasts.`,...QB.tradeRebuild]):qpick(r,[sameDiv?`You hate helping ${aOf(divName(A))} ${divName(A)} rival, sure, but we believe we came out ahead.`:'',`It made sense for both ${t.city} and ${oth.city}. We got better today.`,...QB.tradeMid]),'why']);});

  return mkStory({k:'trade',tag:'Trade',s:55+(star?star.ovr-75:0)+r1*6+(sameDiv?6:0)+(mine?25:0),h:star?tradeHead(r,T(star.to),T(star.from),star,big):`${cn(A)} and ${cn(B)} ${gotA.pk.some(k=>k.rd===1)&&gotB.pk.some(k=>k.rd===1)?'swap first-round picks':r1?`trade ${r1>1?'first-round picks':'a first-round pick'}`:'swap draft picks'}`,
    dek:tradeDek(r,A,B,list(assets(gotA)).replace(/ \(\d+\)/g,''),list(assets(gotB)).replace(/ \(\d+\)/g,''),C),body,quotes,facts:[[`${A.abbr} grade`,gA],[`${B.abbr} grade`,gB],...(star?[['Centerpiece',`${star.ovr} OVR ${star.pos}`]]:[])],tx:x.id,pid:star?star.id:null,tids:[x.a,x.b],act:'txOpen',v:x.id});
}

