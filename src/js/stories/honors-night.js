/* ===================== Honors night ===================== */
function awardsStory(A){
  const pm=new Map(G.players.map(p=>[p.id,p])),maxBy={};
  G.players.forEach(p=>{if(p.tid==null)return;const v=prod(p.pos,p.s);if(v>(maxBy[p.pos]||0))maxBy[p.pos]=v;});
  const rel=c=>{const p=pm.get(c.pid);if(!p)return 0;const m=maxBy[p.pos]||1;return prod(p.pos,p.s)/m*(0.85+(p.ovr-70)/200);};
  const r=seeded(G.year*131+7),Pk=a=>pickS(r,a.filter(Boolean)),rot=fxRot(r),L=fxLay(),AW=[],robbed=[],facts=[];let mvpW=null;
  const prev=(G.awards||{})[G.year-1],prevWin=k=>{const a=prev&&(prev.list||[]).find(z=>z.k===k);return a?a.win:null;};
  A.list.forEach(a=>{const w=a.c.find(x=>x.pid===a.win);if(!w)return;const others=a.c.filter(x=>x!==w),rw=rel(w),best=others.map(c=>({c,v:rel(c)})).sort((x,y)=>y.v-x.v)[0];
    if(a.k==='mvp')mvpW=w;facts.push([AWARD_SHORT[a.k],w.n.split(' ').slice(-1)[0]]);
    const vd=!best||rw>=best.v+.12?'lock':rw>=best.v-.04?'close':best.v-rw>=.12?'robbed':'debate',rep=prevWin(a.k)===w.pid,wp=pm.get(w.pid),isRk=wp&&wp.rk===G.year&&a.k!=='roy';
    const wl=w.n.split(' ').slice(-1)[0];let txt=vd==='lock'?rot('lock',[`A no-doubter. Nobody else was close to ${wl}.`,`The right call, and an easy one: ${wl} by a distance.`,`${wl} won it the way he played all year, without much argument.`,`${wl} had this wrapped up by Thanksgiving.`])
      :vd==='close'?rot('close',[`Deserved, but ${best.c.n} made ${wl} sweat.`,`${wl} wins a photo finish with ${best.c.n}.`,`We would have voted for ${wl} too, though ${best.c.n} deserves a mention.`,`Fair result. ${best.c.n} would have won it most years, but ${wl} was a little better.`])
      :vd==='robbed'?`We think the voters got this one wrong. ${best.c.n} put up ${best.c.prose||best.c.line.replace(/ · /g,', ')} for ${cn(T(best.c.tid))} and walked away empty-handed. Call it a robbery.`
      :`Debatable. ${best.c.n} had a real case, and you will hear about it in ${T(best.c.tid).city} all offseason.`;
    if(rep)txt=`${Pk([`Back-to-back.`,`That is two in a row.`,`He keeps the trophy.`])} ${txt}`;
    if(isRk)txt+=` Doing it as a rookie makes it one of the rare seasons in league history.`;
    if(a.k==='mvp'){const mt=T(w.tid);if(G.champ===mt.id)txt+=` Paired with the ${CUP} trophy, it caps a dream season for ${cn(mt)}.`;else if(G.runnerUp===mt.id)txt+=` It is some consolation after falling short in the ${CUP}.`;else if(G.po&&!G.po.rounds.flat().some(g=>g.h===mt.id||g.a===mt.id))txt+=` Remarkably, he won it even though ${cn(mt)} missed the playoffs at ${recStr(mt)}.`;}
    if(vd==='robbed')robbed.push({a,w,b:best.c});
    AW.push({k:a.k,win:w.pid,vd,rep,txt,c:a.c.map(c=>[c.pid,c.n,c.pos,c.tid,c.line,Math.round(rel(c)*100)])});});
  if(!AW.length)return null;
  const rb=robbed[0],tally={};AW.forEach(a=>{const w=a.c.find(c=>c[0]===a.win);tally[w[3]]=(tally[w[3]]||0)+1;});
  const topT=Object.entries(tally).sort((a,b)=>b[1]-a[1])[0],mvpA=AW.find(a=>a.k==='mvp'),multi=mvpW?AW.filter(a=>a.win===mvpW.pid).length:0,locks=AW.filter(a=>a.vd==='lock').length;
  const H=[];
  if(rb)H.push(`${rb.b.n} was robbed of ${AWARD_SHORT[rb.a.k]}`,`${mvpW?mvpW.n+' takes MVP, but ':''}the ${AWARD_SHORT[rb.a.k]} vote will be argued about for years`);
  if(mvpA&&mvpA.rep)H.push(`${mvpW.n} is MVP again`);
  if(multi>=2)H.push(`${mvpW.n} goes home with ${nWord(multi)} trophies`);
  if(topT&&topT[1]>=3)H.push(`${cn(T(+topT[0]))} ${vb(T(+topT[0]),'cleans','clean')} up with ${nWord(topT[1])} awards`);
  if(!rb&&locks===AW.length)H.push(`no arguments this year`);
  if(mvpW&&!H.length)H.push(`${mvpW.n} is your ${G.year} MVP`,`${mvpW.n} headlines the ${G.year} winners`,`${mvpW.n} takes the big one`,(()=>{const n=((pm.get(mvpW.pid)||{}).aw||[]).filter(a=>a.k==='mvp'&&a.y<G.year).length;return n?`MVP No. ${n+1} for ${mvpW.n}`:`a first MVP for ${mvpW.n}`;})());
  if(!H.length)H.push(`the ${G.year} trophies are handed out`);
  const h=`Honors Night: ${Pk(H)}`;
  L.p(Pk([`The league handed out its ${G.year} honors tonight. Here is every winner, every finalist, and our verdict on whether the voters got it right.`,
    `Tuxedos, trophies and at least one argument. The ${G.year} awards are in, and we graded the voters on every one.`,
    `${cap1(nWord(AW.length))} trophies, ${nWord(AW.length)} speeches. Here is who won on Honors Night, and whether they should have.`]));
  L.b('hnsum');
  const order=r()<.5?AW.slice():[...AW.filter(a=>a.k!=='mvp'),...AW.filter(a=>a.k==='mvp')];
  order.forEach((a,i)=>{L.b('hn:'+a.k);L.p(a.txt);if(a.k==='mvp')L.b('q0');else if(rb&&a.k===rb.a.k)L.b('q1');});
  L.h(Pk([`The scorecard`,`Grading the voters`,`Final tally`]));
  L.p(robbed.length>1?`That makes ${nWord(robbed.length)} awards we would have voted differently. Expect the debate to rage.`:robbed.length?`One miss on the night. Otherwise, the voters got it right.`:Pk([`A clean sweep for the voters. Every winner earned it.`,`No complaints from this desk. The right names were called all night.`]));
  L.b('hnteams');
  const quotes=[],mvpT=mvpW?T(mvpW.tid):null;
  quotes.push(mvpW?[mvpW.n,`${mvpW.pos}, ${cn(mvpT)}`,pickS(r,[G.champ===mvpT.id?`An MVP and a ${CUP} in the same year — you dream about nights like this in ${mvpT.city}.`:`I'll enjoy it tonight. Tomorrow I want the ${CUP} back in ${mvpT.city}.`,`This belongs to the whole building in ${mvpT.city}. I just happened to be holding the ball.`,`I've wanted this since I was a kid. Thank my teammates ${cn(mvpT)!==mvpT.city?`with the ${cn(mvpT)}`:`in ${mvpT.city}`} — every single one of them.`])]:['','','']);
  if(rb)quotes.push([rb.b.n,`${rb.b.pos}, ${cn(T(rb.b.tid))}`,pickS(r,[`I'll let the tape from ${G.year} speak for itself. ${T(rb.b.tid).city} knows what I did.`,`Congrats to ${rb.w.n.split(' ').slice(-1)[0]}. I'll be back next year, and I'll be louder.`,`I don't vote. I just play. And I played well enough to win ${AWARD_SHORT[rb.a.k]}.`])]);
  return mkStory({k:'awards',tag:'Awards',s:105,h,dek:rb?`Every winner, every finalist, and the voters' biggest miss.`:Pk([`Every winner, every finalist, and whether they truly earned it.`,`The trophies, the finalists and our grades for the voters.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{aw:AW,tally:Object.entries(tally).map(([t,n])=>[+t,n]).sort((a,b)=>b[1]-a[1]),faces:[...(mvpA?[mvpA]:[]),...AW.filter(a=>a.k!=='mvp')].map(a=>[a.win,a.k]),av:Math.floor(r()*3)},

    facts,pid:mvpW?mvpW.pid:null,act:null});
}

