/* ===================== Free agency recap =====================
   The best signings and why each player chose his team, every team graded by how much better or worse its roster got
   since the offseason began, and where you landed. Sections, charts and covers rotate from year to year. */
const FA_WHY={money:['Biggest offer','followed the money','took the richest offer on the table','went where the check was biggest'],
  win:['Chasing a ring','wants to win now','picked a contender over a bigger number','chose a team that can win this year'],
  home:['Homecoming','is going home','went back to familiar ground','chose to play close to home'],
  leg:['Franchise history','wanted the logo','was drawn to a franchise with titles on the wall','liked the history'],
  gm:['Trusts the GM','bet on the front office','trusted the people running the team','liked the plan he was sold'],
  role:['Starting job','wanted the starting job','took a guaranteed starting role','picked playing time'],
  luck:['Close call','had close offers and went with his gut','had a tough choice and picked a side','weighed close offers and simply chose'],
  only:['Only offer','had one offer and took it','took the only deal he was offered','signed the only offer he got']};
function faRecapStory(){
  const me=G.user,meT=T(me);if(me==null||me<0||!meT)return null;
  const F=G.fae;if(!F||!F.results)return null;const res=F.results.filter(x=>x.tid!=null);if(!res.length)return null;
  const r=seeded(G.year*313+7),Pk=a=>pickS(r,a.filter(Boolean)),L=fxLay(),NT=G.teams.length;
  const prevT=pid=>{const p=anyP(pid);const h=p&&(p.hist||[]).slice().reverse().find(z=>z.y<G.year);const t=h&&G.teams.find(x=>x.abbr===h.t);return t?t.id:null;};
  const top=res.filter(x=>x.pos!=='K'&&x.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,6).map(x=>({...x,from:prevT(x.pid)}));
  /* grades: change in team overall since the offseason began (falls back to the start of free agency) */
  const pre=G.offPre&&G.offPre.y===G.year?G.offPre.ovr:F.pre||{},now=Object.fromEntries(G.teams.map(t=>[t.id,teamRatings(t.id).ovr]));
  const sig={};res.forEach(x=>{(sig[x.tid]=sig[x.tid]||[]).push(x);});
  const lost={};res.forEach(x=>{const f=prevT(x.pid);if(f!=null&&f!==x.tid&&x.ovr>=72&&x.pos!=='K'&&x.pos!=='P')(lost[f]=lost[f]||[]).push(x);});
  const rows=G.teams.map(t=>{const d=pre[t.id]!=null?now[t.id]-pre[t.id]:0,ss=(sig[t.id]||[]).sort((a,b)=>(b.ovr-(b.pos==='K'||b.pos==='P'?30:0))-(a.ovr-(a.pos==='K'||a.pos==='P'?30:0))),sp=ss.reduce((a,x)=>a+x.amt,0);return {t:t.id,d:+d.toFixed(1),n:ss.length,best:ss[0]||null,sp,lost:(lost[t.id]||[]).sort((a,b)=>b.ovr-a.ovr)};});
  const mu=avg(rows.map(x=>x.d)),sd=Math.sqrt(avg(rows.map(x=>(x.d-mu)**2)))||1;rows.forEach(x=>{x.z=(x.d-mu)/sd;x.g=gradeOf(x.z*1.5+.2);});
  rows.sort((a,b)=>b.d-a.d);const best=rows.slice(0,5),worst=rows.slice(-4).reverse(),mine=rows.find(x=>x.t===me),myRk=rows.indexOf(mine)+1;
  const whyC={};res.filter(x=>x.ovr>=72&&x.why).forEach(x=>{whyC[x.why]=(whyC[x.why]||0)+1;});const whyL=Object.entries(whyC).sort((a,b)=>b[1]-a[1]);
  const homes=res.filter(x=>x.why==='home'&&x.ovr>=72),rings=res.filter(x=>x.why==='win'&&x.ovr>=74),less=top.filter(x=>x.offers.length>1&&Math.max(...x.offers.map(o=>o.amt))>x.amt+.05);
  const divSteal=top.find(x=>x.from!=null&&x.from!==x.tid&&T(x.from).conf===T(x.tid).conf&&T(x.from).div===T(x.tid).div);
  const a=top[0],ta=a?T(a.tid):null,bt=T(best[0].t),wt=T(worst[0].t),tot=res.reduce((s2,x)=>s2+x.amt,0);
  const why=(x,i)=>FA_WHY[x.why||'luck'][i];
  /* headline */
  const H=[];
  if(a)H.push(`${fname(anyP(a.pid))} picks ${ta.city}`,`${ta.city} lands the biggest name`);
  H.push(`${cn(bt)} ${vb(bt,'wins','win')} the offseason`,`winners and losers of the open market`);
  if(worst[0].d<=-1.5)H.push(`${cn(wt)} ${vb(wt,'is','are')} left behind`);
  if(homes.length>=3)H.push(`${nWord(homes.length)} players go home`);
  if(rings.length>=4)H.push(`the ring chasers pick their contenders`);
  if(mine&&myRk<=3)H.push(`${cn(meT)} ${vb(meT,'aces','ace')} free agency`);
  if(mine&&myRk>=NT-2)H.push(`a rough market for ${cn(meT)}`);
  const h=`Free agency recap: ${Pk(H)}`;
  /* body */
  L.p(`${Pk([`The market has cleared.`,`The bidding is over.`,`Free agency is done, and the money is spent.`,`The phones have gone quiet.`])} In all, ${res.length} players signed for a combined ${moneyW(tot)} a year. ${a?`The biggest name, ${posW(a.pos)} ${fname(anyP(a.pid))} (${a.ovr}), ${why(a,1)} and signed with ${cn(ta)} for ${moneyW(a.amt)} a year over ${plzW(a.yrs,'year')}${a.offers.length>1?`, turning down ${nWord(a.offers.length-1)} other offer${a.offers.length===2?'':'s'}`:''}.`:''}${divSteal?` And there was intra-division drama: ${cn(T(divSteal.tid))} poached ${posW(divSteal.pos)} ${fname(anyP(divSteal.pid))} straight off ${CONF_S[T(divSteal.tid).conf]} ${DIV_N[T(divSteal.tid).div]} rival ${cn(T(divSteal.from))}.`:''}`);
  L.b('frtop');
  if(a)L.b('q0');
  const secs=[];
  secs.push(()=>{L.h(Pk([`Why they signed where they did`,`Following the motives`,`It is not always the money`]));
    L.p(`${less.length?`${less.slice(0,2).map(x=>`${fname(anyP(x.pid))} left money on the table to join ${cn(T(x.tid))} (he ${why(x,2)})`).join('. ')}. `:''}${homes.length?`${cap1(nWord(homes.length))} player${homes.length===1?'':'s'} rated 72 or better chose to go home${homes[0]?`, led by ${fname(anyP(homes[0].pid))} with ${cn(T(homes[0].tid))}`:''}. `:''}${rings.length?`${cap1(nWord(rings.length))} chose ${rings.length===1?'a contender':'contenders'} over richer deals elsewhere. `:''}${(()=>{const w=whyL.find(z=>z[0]!=='luck'&&z[0]!=='only');return w?`Across the market, the reason that decided the most deals: ${FA_WHY[w[0]][0].toLowerCase()} (${w[1]}).`:'';})()}`);
    L.b('frwhy');});
  secs.push(()=>{L.h(Pk([`Who got better`,`The winners`,`Best offseasons`]));
    L.p(`${best.slice(0,3).map((x,i)=>{const t=T(x.t);return `${i?'':'At the top: '}${cn(t)} (${x.d>=0?'+':'−'}${Math.abs(x.d)} overall${x.best?`, led by ${fname(anyP(x.best.pid))}`:''})`;}).join('; ')}. ${Pk([`We grade every team on how much its roster improved since the season ended, signings and losses together.`,`The grade is simple: how much better is the roster than it was when the season ended?`])}`);
    L.b(r()<.5?'frbars':'frgrid');L.b('q1');});
  secs.push(()=>{L.h(Pk([`Who got worse`,`The losers`,`Rough offseasons`]));
    L.p(`${worst.slice(0,3).map(x=>{const t=T(x.t),l=x.lost[0];return `${cn(t)} (${x.d>=0?'+':'−'}${Math.abs(x.d)})${l?` lost ${fname(anyP(l.pid))} to ${cn(T(l.tid))}`:x.n?` signed ${nWord(x.n)} and still slipped`:` barely spent`}`;}).join('; ')}.`);
    L.b('frworst');});
  if(mine)secs.push(()=>{L.h(Pk([`${cn(meT)}`,`Your offseason`,`How ${cn(meT)} did`]));
    L.p(`${cn(meT)} ${vb(meT,'ranks','rank')} ${ordW(myRk)} of ${NT} (grade ${mine.g}, ${mine.d>=0?'+':'−'}${Math.abs(mine.d)} overall). ${mine.n?`${cn(meT)} signed ${nWord(mine.n)} player${mine.n===1?'':'s'} for ${moneyW(mine.sp)} a year${mine.best?`, the best of them ${fname(anyP(mine.best.pid))} (${mine.best.ovr})`:''}.`:`${cn(meT)} did not sign anyone.`} ${mine.lost.length?`${cn(meT)} lost ${mine.lost.slice(0,2).map(x=>`${fname(anyP(x.pid))} to ${cn(T(x.tid))}`).join(' and ')}.`:''}`);
    L.b('frmine');});
  const tail=[];
  const val=res.filter(x=>x.ovr>=74&&x.pos!=='K'&&x.pos!=='P').map(x=>({x,v:(x.ovr-68)/Math.max(.8,x.amt)})).sort((p,q)=>q.v-p.v).slice(0,3).map(z=>z.x);
  const pricey=res.slice().sort((p,q)=>q.amt*q.yrs-p.amt*p.yrs).slice(0,3);
  if(val.length)tail.push(()=>{L.h(Pk([`Bargains`,`Best value`,`Money well spent`]));L.p(`${val.map(x=>`${fname(anyP(x.pid))} (${x.pos}, ${x.ovr}) to ${cn(T(x.tid))} for ${moneyW(x.amt)}`).join('; ')}.`);L.b('frval');});
  if(pricey.length)tail.push(()=>{L.h(Pk([`The biggest checks`,`Big money`,`Top dollar`]));L.p(`${pricey.map(x=>`${cn(T(x.tid))} committed ${moneyW(x.amt*x.yrs)} to ${fname(anyP(x.pid))}`).join('; ')}. ${Pk([`Time will tell who overpaid.`,`Not all of it will age well.`])}`);L.b('frbig');});
  /* order varies: the motives section moves, and one of the two closers is picked */
  const order=r()<.5?[0,1,2,3]:[1,2,0,3];order.forEach(i=>secs[i]&&secs[i]());
  tail.map(f=>({f,z:r()})).sort((p,q)=>p.z-q.z).slice(0,1).forEach(o=>o.f());
  const quotes=[];
  quotes.push(a?[fname(anyP(a.pid)),`${a.pos}, ${cn(ta)}`,qpick(r,[a.why==='win'?`Other teams waved bigger numbers, sure. I came to ${ta.city} to chase the ${CUP}.`:a.why==='home'?`Putting on ${possT(ta)} jersey just felt right from the first phone call.`:`I heard a lot of pitches, and ${coachN(ta)} had the clearest vision. I'm ready to get to work in ${ta.city}.`,`The ink is dry. Now it's about rewarding the faith ${cn(ta)} put in me.`])]:['','','']);
  quotes.push([coachN(bt),`${cn(bt)} general manager`,qpick(r,[`Nobody hands out trophies in March, but we walked out of free agency with a noticeably better football team in ${bt.city}.`,`We had a list of holes when the season ended, and we attacked every single one of them.`])]);
  return mkStory({k:'farecap',tag:'Free agency',s:150,h,dek:Pk([`The best signings and why they happened, every team graded, and who got better or worse.`,`Where the stars went, why they went there, and the offseason winners and losers.`,`Every team graded on its offseason, plus the motives behind the biggest deals.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{top:top.map(x=>[x.pid,x.tid,x.from,x.amt,x.yrs,x.why||'luck',x.offers.length,x.ovr,x.pos]),rows:rows.map(x=>[x.t,x.d,x.g,x.n,x.best?x.best.pid:null,x.lost[0]?x.lost[0].pid:null]),
      why:whyL,val:val.map(x=>[x.pid,x.tid,x.amt,x.yrs]),big:pricey.map(x=>[x.pid,x.tid,x.amt,x.yrs]),av:Math.floor(r()*3)},
    facts:[['Signed',res.length],['Spent',moneyW(tot)+'/yr'],['Top grade',`${bt.abbr} ${best[0].g}`],[`${meT.abbr} rank`,mine?ordn(myRk):'—']],pid:a?a.pid:null,act:null});
}
function axFrSign(m,big){const [pid,tid,from,amt,yrs,why,no,ovr,pos]=m,p=anyP(pid),t=G.teams[tid]?T(tid):null,f=from!=null&&G.teams[from]?T(from):null;if(!p||!t)return '';
  return `<button class="fx-card ax-frs${big?' big':''}${tid===G.user?' me':''}" data-act="player" data-v="${pid}" style="--tc:${fxCol(t)}"><span class="ax-frf">${faceSVG(p)}</span>
    <span class="ax-frm"><small>${pos} · ${ovr} OVR · age ${p.age}</small><b>${fname(p)}</b><span class="ax-frmv">${f?`<i>${logoSVG(f)}</i><em>→</em>`:'<em class="fa0">FA</em><em>→</em>'}<i>${logoSVG(t)}</i><span>${moneyW(amt)} × ${yrs}</span></span>
    <span class="ax-frw w-${why}">${FA_WHY[why][0]}${no>1?` · ${no} offers`:''}</span></span></button>`;}
function frBlock(x,k){const F=x.fx||{};if(x.k!=='farecap'||!F.rows)return null;
  const row=(m,show)=>{const [tid,d,g,n,bp,lp]=m,t=T(tid),p=show==='lost'?anyP(lp):anyP(bp),q=show==='both'?anyP(lp):null;return `<button class="fx-pk${tid===G.user?' me':''}" data-act="team" data-v="${tid}">${badge(t,'sm')}<span class="fx-pkt"><b>${cn(t)}</b><small>${d>=0?'+':''}${d} team overall · ${n} signing${n===1?'':'s'}</small>${p?`<small class="ar-note">${show==='lost'?'Lost':'Top signing'}: ${fname(p)} (${p.pos})</small>`:''}${q?`<small class="ar-note">Lost: ${fname(q)} (${q.pos})</small>`:''}</span><span class="ar-g ${axGradeC(g)}">${g}</span></button>`;};
  if(k==='frtop'){const t=F.top;if(!t.length)return '';return `<div class="ax-frtop">${axFrSign(t[0],1)}${t.slice(1,5).map(m=>axFrSign(m)).join('')}</div>`;}
  if(k==='frwhy'){const mx=Math.max(1,...F.why.map(w=>w[1]));return axCard('Why they signed','Deciding factor, players rated 72+',`<div class="ax-frwy">${F.why.map(([w,n])=>`<div><span class="ax-frw w-${w}">${FA_WHY[w][0]}</span><span class="fx-bar"><i class="w-${w}" style="width:${(n/mx*100).toFixed(0)}%"></i></span><b>${n}</b></div>`).join('')}</div>`);}
  if(k==='frbars'){const R=F.rows,sel=[...R.slice(0,6),...R.slice(-6)],mx=Math.max(.5,...sel.map(m=>Math.abs(m[1])));
    return axCard('Who got better, who got worse','Change in team overall',`<div class="ax-frdv">${sel.map((m,i)=>{const t=T(m[0]),w=Math.abs(m[1])/mx*50;return `${i===6?'<hr>':''}<button data-act="team" data-v="${m[0]}" class="${m[0]===G.user?'me':''}"><span>${t.abbr}</span><span class="ax-frax"><i class="${m[1]>=0?'up':'dn'}" style="${m[1]>=0?'left:50%':'right:50%'};width:${w.toFixed(1)}%;--tc:${fxCol(t)}"></i></span><b class="${m[1]>=0?'up':'dn'}">${m[1]>=0?'+':''}${m[1]}</b><span class="ar-g ${axGradeC(m[2])}">${m[2]}</span></button>`;}).join('')}</div>`);}
  if(k==='frgrid')return axCard('Every team, graded','Best to worst',`<div class="ax-ggrid">${F.rows.map(([tid,d,g])=>`<button data-act="team" data-v="${tid}" class="${tid===G.user?'me':''}">${badge(T(tid),'sm')}<b>${T(tid).abbr}</b><span class="ar-g ${axGradeC(g)}">${g}</span><small class="${d>=0?'up':'dn'}">${d>=0?'+':''}${d}</small></button>`).join('')}</div>`,'ax-frg');
  if(k==='frworst')return axCard('Rough offseasons','Biggest drops',F.rows.slice(-4).reverse().map(m=>row(m,'lost')).join(''));
  if(k==='frmine'){const m=F.rows.find(z=>z[0]===G.user);if(!m)return '';const mine=F.top.filter(z=>z[1]===G.user);
    return `<div class="fx-card fx-room" style="--tc:${fxCol(T(G.user))}"><div class="fx-eb"><span>${cn(T(G.user))}</span></div><div class="ax-bigg"><span class="ar-g ${axGradeC(m[2])}">${m[2]}</span><small>${m[1]>=0?'+':''}${m[1]} team overall</small></div>${row(m,'both')}${mine.map(z=>axFrSign(z)).join('')}</div>`;}
  if(k==='frval')return axCard('Best value','Rating per dollar',F.val.map(([pid,tid,amt,yrs])=>axFaRow(pid,T(tid).abbr)).join(''));
  if(k==='frbig')return axCard('Biggest commitments','Total value',F.big.map(([pid,tid,amt,yrs])=>axFaRow(pid,moneyW(amt*yrs))).join(''));
  return null;}

