/* ===================== Free agency: best available ===================== */
function faPreviewStory(){
  const me=G.user,meT=T(me);if(me==null||me<0||!meT)return null;
  const pool=G.players.filter(p=>p.tid===null&&!p.ret).sort((a,b)=>b.ovr-a.ovr),skill=pool.filter(p=>p.pos!=='K'&&p.pos!=='P');if(!skill.length)return null;
  const r=seeded(G.year*41+9),Pk=a=>pickS(r,a.filter(Boolean)),L=fxLay(),a=skill[0],top=skill.slice(0,12),ask=p=>p.ask||askSalary(p);
  const last=p=>{const h=(p.hist||[]).slice(-1)[0];return h&&G.teams.find(t=>t.abbr===h.t);};
  const byPos=POS_ORDER.filter(k=>k!=='K'&&k!=='P').map(k=>skill.find(p=>p.pos===k)).filter(Boolean);
  const cnt={};skill.slice(0,40).forEach(p=>{cnt[p.pos]=(cnt[p.pos]||0)+1;});const deep=Object.entries(cnt).sort((x,y)=>y[1]-x[1])[0];
  const needs=winNeeds(me).slice(0,4).map(n=>n.pos),room=capRoom(me);
  const fits=needs.map(pos=>{const c=pool.filter(p=>p.pos===pos),aff=c.find(p=>ask(p)<=room);return aff?[pos,aff.id]:null;}).filter(Boolean);
  const bargain=skill.slice(0,60).filter(p=>p.age<=29&&!top.slice(0,5).includes(p)).map(p=>({p,v:(p.ovr-70)/Math.max(.8,ask(p))})).sort((x,y)=>y.v-x.v).slice(0,3).map(z=>z.p);
  const risk=skill.slice(0,30).filter(p=>p.age>=31).sort((x,y)=>ask(y)-ask(x)).slice(0,3),young=skill.filter(p=>p.age<=25).slice(0,3);
  const rooms=G.teams.map(t=>({t,r:capRoom(t.id)})).sort((x,y)=>y.r-x.r),myRk=rooms.findIndex(z=>z.t.id===me)+1,qb=skill.find(p=>p.pos==='QB'),elite=skill.filter(p=>p.ovr>=88).length;
  const suitA=wxSuitors(a,last(a)?last(a).id:-1,3),tightCont=rooms.slice().reverse().find(z=>z.r<8&&(z.t.hist||[]).slice(-1)[0]&&(z.t.hist||[]).slice(-1)[0].seed>0);
  const H=[`${a.pos} ${fname(a)} is the prize`,`${fname(a)} leads the ${G.year} class`];
  if(elite>=6)H.push(`a loaded market opens for business`);
  if(elite<=1)H.push(`a thin market, and one name everybody wants`);
  if(qb&&qb.ovr>=84)H.push(`a starting quarterback is on the market`);
  if(deep&&deep[1]>=8)H.push(`it is ${aOf(deep[0])} ${deep[0]} market this year`);
  if(myRk<=4)H.push(`${cn(meT)} ${vb(meT,'has','have')} the money to go shopping`);
  if(room<8)H.push(`big names, and ${cn(meT)} ${vb(meT,'is','are')} short on room`);
  const h=`Best available: ${Pk(H)}`;
  L.p(`${Pk([`Free agency is open.`,`The market is open and the phones are ringing.`,`The bidding starts now.`])} The biggest name is ${posW(a.pos)} ${fname(a)} (${a.ovr} overall, age ${a.age})${last(a)?`, most recently with ${cn(last(a))}`:''}, who is asking for ${moneyW(ask(a))} a year. ${elite>=6?`He has company: ${nWord(elite)} players rated 88 or better are available.`:elite<=1?`After him the drop-off comes fast.`:`There are ${nWord(elite)} players rated 88 or better on the board.`}${suitA.length?(suitA.length===1?` ${cn(suitA[0].t)} ${vb(suitA[0].t,'is','are')} the early team to watch for ${a.l}.`:` Early teams to watch for ${a.l}: ${andList(suitA.map(x=>cn(x.t)))}.`):''}`);
  L.b('faboard');
  L.b('q0');
  L.h(Pk([`For ${cn(meT)}`,`Your shopping list`,`What ${cn(meT)} ${vb(meT,'needs','need')}`]));
  L.p(`${cn(meT)} ${vb(meT,'has','have')} ${moneyW(room)} in cap room, ${myRk===1?'the most':`the ${ordn(myRk)}-most`} in the league, and the biggest needs are ${andList(needs.slice(0,3))}. ${fits.length?`The best fit at each spot that ${cn(meT)} can afford is below.`:''} ${Pk([`Every player gets as many offers as teams want to make, and he picks one.`,`Remember that the best players collect several offers. The top bid does not always win.`])}`);
  L.b('fafits');
  L.h(Pk([`Best at every position`,`The board by position`,`Position by position`]));
  L.p(`${deep?`The deepest group is ${deep[0]}, with ${nWord(deep[1])} of the top 40.`:''} ${qb?`At quarterback the best option is ${fname(qb)} (${qb.ovr}).`:`There is no quarterback worth mentioning.`}`);
  L.b('fapos');
  const opt=[];
  if(bargain.length)opt.push(()=>{L.h(Pk([`Bargain bin`,`Value plays`,`Cheap and good`]));L.p(`${Pk([`Not every useful player costs a fortune.`,`The smart money is usually spent here.`])} ${bargain.map(p=>`${fname(p)} (${p.pos}, ${p.ovr}) is asking ${moneyW(ask(p))}`).join('; ')}.`);L.b('fabarg');});
  if(risk.length)opt.push(()=>{L.h(Pk([`Buyer beware`,`The risky money`,`Proceed with caution`]));L.p(`${Pk([`Paying for past production is how teams end up in cap trouble.`,`Age is undefeated.`])} ${risk.map(p=>`${fname(p)} is ${p.age} and wants ${moneyW(ask(p))}`).join('; ')}.`);L.b('farisk');});
  if(young.length)opt.push(()=>{L.h(Pk([`Still getting better`,`The young ones`,`Upside plays`]));L.p(`${young.map(p=>`${fname(p)} (${p.pos}, ${p.age})`).join(', ')} ${young.length===1?'is':'are'} 25 or younger, which is rare on the open market.`);L.b('fayoung');});
  opt.map(f=>({f,z:r()})).sort((x,y)=>x.z-y.z).slice(0,2).forEach(o=>o.f());
  L.h(Pk([`Who can spend`,`Follow the money`,`The teams with room`]));
  L.p(`${andList(rooms.slice(0,3).map(z=>`${cn(z.t)} (${moneyW(z.r)})`))} ${rooms.length>1?'have':tv(cn(rooms[0].t),'has')} the most room. ${tightCont?`By contrast, playoff team ${cn(tightCont.t)} ${tv(cn(tightCont.t),'has')} ${tightCont.r<.05?'no room at all':`just ${moneyW(tightCont.r)}`} and will have to shop for bargains. `:''}${rooms.filter(z=>z.r<5).length?`${cap1(nWord(rooms.filter(z=>z.r<5).length))} team${rooms.filter(z=>z.r<5).length===1?' has':'s have'} less than $5M to work with.`:''}`);
  L.b('faroom');
  L.b('q1');
  const richT=rooms[0].t;
  const quotes=[[fname(a),`free agent ${a.pos}`,qpick(r,[`I've earned the right to hear every pitch. I want a team that can win and values what I bring.`,`It's not just about the biggest check — I want the right fit and a shot at the ${CUP}.`,`My phone hasn't stopped ringing. I'm going to take my time and get this decision right.`])],
    [coachN(richT),`${cn(richT)} general manager`,qpick(r,[`Having ${moneyW(rooms[0].r)} in space gives us options, not an obligation to overpay. We'll be aggressive for the right players.`,`We worked hard to clear this room. Now we go find difference-makers for ${richT.city}.`])]];
  return mkStory({k:'fapreview',tag:'Free agency',s:140,h,dek:Pk([`The top of the market, the best fits for ${cn(meT)}, and who has the money.`,`Every name worth knowing, sorted by position, price and risk.`,`Who is out there, what they want, and who can afford them.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{board:top.map(p=>p.id),pos:byPos.map(p=>p.id),fits,barg:bargain.map(p=>p.id),risk:risk.map(p=>p.id),young:young.map(p=>p.id),top3:top.slice(0,3).map(p=>[p.id,p.ovr]),av:Math.floor(r()*3)},
    facts:[['Top player',`${a.l} ${a.ovr}`],['His ask',moneyW(ask(a))],['Your room',moneyW(room)],['Rated 88+',elite]],pid:a.id,act:null});
}

