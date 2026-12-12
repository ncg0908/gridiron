/* ===================== Draft night recap ===================== */
function draftGradesStory(){
  const R0=G.draftRecap;if(!R0)return null;const pm=new Map(G.players.map(p=>[p.id,p])),r=seeded(G.year*17+3),Pk=a=>pickS(r,a.filter(Boolean)),rot=fxRot(r),L=fxLay(),NT=G.teams.length,me=G.user,meT=T(me);
  const sc=l=>{const p=pm.get(l.pid);if(!p)return 0;const brk=l.brk||p.brk||l.n,v=clamp((l.n-brk)/7,-2,2);return v+(l.need?.5:-.25)-((p.pos==='K'||p.pos==='P')&&l.n<=NT*2?1.6:0)+(['Generational'].includes(potLabel(p))?.4:0);};
  const note=(l,p)=>{const brk=l.brk||p.brk||l.n;return l.n-brk>=8?rot('v',[`Value pick. Our board had him ${ordn(brk)}.`,`He should have gone earlier. ${ordn(brk)} on our board.`]):brk-l.n>=10?rot('r',[`A reach. We had him ${ordn(brk)}.`,`Early for a player we ranked ${ordn(brk)}.`]):p.pos==='K'||p.pos==='P'?`A specialist this early is hard to defend.`:l.need?rot('n',[`Fills a real need at ${p.pos}.`,`Need and board lined up.`,`${p.pos} was the hole. Not anymore.`]):rot('b',[`Best player available.`,`Took the talent.`,`No need, no problem.`]);};
  const r1=R0.log.slice(0,NT).map(l=>{const p=pm.get(l.pid);return p?[l.n,l.tid,p.id,gradeOf(sc(l)),note(l,p)]:null;}).filter(Boolean);
  const team={};R0.log.forEach(l=>{(team[l.tid]=team[l.tid]||[]).push(sc(l));});
  const tg=Object.entries(team).map(([t,a])=>({t:+t,n:a.length,v:a.reduce((x,y)=>x+y,0)/a.length+a.length*.03})).sort((a,b)=>b.v-a.v);
  const fall=R0.log.map(l=>({l,p:pm.get(l.pid),brk:l.brk||(pm.get(l.pid)||{}).brk})).filter(x=>x.p&&x.p.pos!=='K'&&x.p.pos!=='P'&&x.brk&&x.brk<=NT&&x.l.n-x.brk>=12).sort((a,b)=>(b.l.n-b.brk)-(a.l.n-a.brk)).slice(0,3);
  const reach=R0.log.slice(0,NT*2).map(l=>({l,p:pm.get(l.pid),brk:l.brk||(pm.get(l.pid)||{}).brk})).filter(x=>x.p&&x.brk&&x.brk-x.l.n>=14).sort((a,b)=>(b.brk-b.l.n)-(a.brk-a.l.n)).slice(0,2);
  const late=R0.log.slice(NT*2).map(l=>({l,p:pm.get(l.pid)})).filter(x=>x.p&&x.p.pos!=='K'&&x.p.pos!=='P').sort((a,b)=>scout(b.p).mid-scout(a.p).mid).slice(0,3);
  /* every draft-night deal is folded into this story */
  const dts=(G.offNews||[]).filter(x=>x.k==='dtrade'&&x.y===G.year),seen=new Set(dts.map(x=>x.tx));
  const mvOf=x=>((x.facts||[]).find(f=>f[0]==='Moved up')||[])[1]||'';
  /* a deal with no story of its own (one draft-trade story runs a week): the earliest pick in this draft that changed hands, and the player taken with it */
  const moveUp=x=>{let b=null;[[x.gb,x.a],[x.ga,x.b]].forEach(([got,tid])=>((got&&got.pk)||[]).forEach(q=>{if(q.y===R0.y&&q.n&&(!b||q.n<b.n))b={n:q.n,tid};}));
    if(!b){const l=R0.log.find(z=>z.tr!=null&&((z.tr===x.a&&z.tid===x.b)||(z.tr===x.b&&z.tid===x.a)));if(l)b={n:l.n,tid:l.tid};}   /* a deal logged before trades kept pick numbers: the pick made right after it is marked */
    if(!b)return null;
    const l=R0.log.find(z=>z.n===b.n&&z.tid===b.tid),p=l&&pm.get(l.pid);if(!p)return null;
    const gave=b.tid===x.a?x.ga:x.gb,fr=((gave&&gave.pk)||[]).filter(q=>q.y===R0.y&&q.n).sort((a,c)=>a.n-c.n)[0],from=fr&&fr.n>b.n?fr.n:null,U=T(b.tid),Dn=T(b.tid===x.a?x.b:x.a);
    return {pid:p.id,n:b.n,mv:from?`${from} → ${b.n}`:'',t:from?`${cn(U)} moved up from No. ${from} to No. ${b.n} in a deal with ${cn(Dn)}, then took ${posW(p.pos)} ${fname(p)}${p.col?` out of ${p.col}`:''}.`:`${cn(U)} got pick No. ${b.n} from ${cn(Dn)} and used it on ${posW(p.pos)} ${fname(p)}${p.col?` out of ${p.col}`:''}.`};};
  const trades=[...dts.map(x=>({tx:x.tx,h:x.h,t:(x.body||[])[0]||'',pid:x.pid,mv:mvOf(x),n:parseInt(String(mvOf(x)).split('→')[1],10)||999})),...(G.tx||[]).filter(x=>x.k==='trade'&&x.y===G.year&&x.ph==='draft'&&!seen.has(x.id)).map(x=>{const u=moveUp(x);return {tx:x.id,h:`${cn(T(x.a))} and ${cn(T(x.b))} make a draft-night deal`,t:u?u.t:'',pid:u?u.pid:null,mv:u?u.mv:'',n:u?u.n:999};})].sort((a,b)=>a.n-b.n);
  const mine=R0.log.filter(l=>l.tid===me).map(l=>{const p=pm.get(l.pid);return p?[l.n,l.tid,p.id,gradeOf(sc(l)),note(l,p)]:null;}).filter(Boolean),myG=tg.find(x=>x.t===me);
  const pc={};r1.forEach(x=>{const p=pm.get(x[2]);pc[p.pos]=(pc[p.pos]||0)+1;});const posL=Object.entries(pc).sort((a,b)=>b[1]-a[1]),qbs=r1.filter(x=>pm.get(x[2]).pos==='QB');
  const top=r1[0],p1=top?pm.get(top[2]):null,t1=top?T(top[1]):null,whyL=['medical concerns about a knee injury from college','a disappointing 40-yard dash at the combine','concerns that he is undersized for the position','a slow pre-draft process and a quiet pro day'],why=()=>{const c=pickS(r,whyL.length?whyL:['questions nobody would put on the record']);const i=whyL.indexOf(c);if(i>=0)whyL.splice(i,1);return c;};   /* a different reason for each player who slid */
  const qbNote=qbs.length?(()=>{const q0=qbs[0],qp=pm.get(q0[2]),qt=T(q0[1]),vet=roster(qt.id).filter(x=>x.pos==='QB'&&x.id!==qp.id).sort((a,b)=>b.ovr-a.ovr)[0];return vet&&vet.age>=31?` ${cn(qt)} drafted ${qp.l} with ${vet.age}-year-old ${fname(vet)} already in the room, signaling the succession plan.`:vet&&vet.ovr<77?` ${cn(qt)} wasted no time upgrading on ${fname(vet)} (${vet.ovr} OVR).`:'';})():'';
  const H=[];
  if(fall[0])H.push(`${possN(fall[0].p.l)} long wait, and who ended it`,`${fname(fall[0].p)} slides to No. ${fall[0].l.n}`);
  if(trades.length>=3)H.push(`${nWord(trades.length)} trades shake up the board`);
  else if(trades.length)H.push(`${cn(T(((G.tx||[]).find(z=>z.id===trades[0].tx)||{b:t1.id}).b))} ${trades.length===1?'could not wait':'and others could not wait'}`);
  if(qbs.length>=3)H.push(`${nWord(qbs.length)} quarterbacks go in round one`);
  if(myG&&myG.v>.6)H.push(`a big night for ${cn(meT)}`);
  if(p1)H.push(`${fname(p1)} goes No. 1 to ${cn(t1)}`,`${cn(T(tg[0].t))} ${vb(T(tg[0].t),'wins','win')} the night`);
  const h=`Draft night recap: ${Pk(H)}`;
  L.p(`${Pk([`The ${R0.y} draft is in the books.`,`All ${R0.log.length} picks are in.`,`Draft night is over, and ${R0.log.length} players have new homes.`])} ${p1?`${cn(t1)} opened it by taking ${posW(p1.pos)} ${fname(p1)} out of ${p1.col||'college'} first overall.`:''} ${trades.length?`${trades.length>10?`In all, ${trades.length} trades`:`${cap1(nWord(trades.length))} trade${trades.length===1?'':'s'}`} moved the order around.`:`Nobody traded a pick all night.`} Here are the grades for all ${NT} teams, every first-round pick, and the stories of the night.`);
  if(p1)L.b(fall[0]?'q1':'q0');
  L.b('dnmine');
  if(myG)L.p(`${Pk([`Start with ${cn(meT)}.`,`Your class first.`])} We give it ${/^[AF]/.test(gradeOf(myG.v))?'an':'a'} ${gradeOf(myG.v)}. ${myG.v>.6?Pk(['A strong night. The front office got value and filled holes.','Value early, needs filled late. Hard to ask for more.']):myG.v>-.2?Pk(['Solid, if unspectacular.','Nothing to frame, nothing to regret.']):Pk(['Some head-scratchers in there. Time will tell.','We would have done several of these differently.'])}`);
  L.h(Pk([`Team grades`,`Report cards`,`Winners and losers`]));
  L.p(`Best hauls: ${tg.slice(0,3).map(x=>`${cn(T(x.t))} (${gradeOf(x.v)})`).join(', ')}. Toughest nights: ${tg.slice(-2).map(x=>`${cn(T(x.t))} (${gradeOf(x.v)})`).join(' and ')}.`);
  L.b('dngrid');
  const secs=[];
  secs.push(()=>{L.h(Pk([`The slides`,`Who fell, and who reached`,`Steals and reaches`]));
    if(fall.length)fall.slice(0,2).forEach((x,i)=>L.p(`${i?'Another slide':Pk(['The biggest story of the night','The fall nobody saw coming'])}: ${fname(x.p)}. The ${posW(x.p.pos)} out of ${x.p.col||'college'} was ${ordW(x.brk)} on our board and lasted until pick ${x.l.n}, when ${cn(T(x.l.tid))} finally took him. Teams cited ${x.p.rf||why()}. ${x.l.n-x.brk>=25?(i?`Another candidate for steal of the class.`:`He might be the steal of the class.`):(i?`That could look smart in a year.`:`It could be a bargain.`)}`));
    else L.p(`It was a chalky night. No top prospect slid more than a dozen spots, a sign the league's scouts mostly agreed on this class.`);
    if(reach[0])L.p(`${Pk(['The reach of the night:','Going the other way:'])} ${cn(T(reach[0].l.tid))} took ${fname(reach[0].p)} at No. ${reach[0].l.n}. We had the ${posW(reach[0].p.pos)} ${ordW(reach[0].brk)}.`);
    L.b('dnsteal');if(fall[0])L.b('q0');});
  if(trades.length)secs.push(()=>{L.h(Pk([`The trades`,`Deals of the night`,`Moving up, moving back`]));
    trades.slice(0,3).forEach((t,i)=>{if(t.t)L.p(t.t);L.b('dntr:'+i);});if(trades.length>3){L.p(`${Pk(['That was not all.','The phones kept ringing.','And there were more.'])} ${cap1(nWord(trades.length-3))} other deal${trades.length-3===1?' was':'s were'} made before the night ended.`);L.b('dntrx');}});
  secs.push(()=>{L.h(Pk([`Round one, pick by pick`,`The first round, graded`,`All ${NT} first-round picks`]));
    L.p(`${posL[0]?`${cap1(nWord(posL[0][1]))} ${posWs(posL[0][0])} went in the first round, more than any other position.`:''} ${qbs.length?`${qbs.length===1?`One quarterback was taken, ${fname(pm.get(qbs[0][2]))} at No. ${qbs[0][0]}.`:`${cap1(nWord(qbs.length))} quarterbacks were taken, the first at No. ${qbs[0][0]}.`}`:`No quarterback went in round one.`}${qbNote}`);
    L.b('dnpos');L.b('dnr1');});
  if(late.length)secs.push(()=>{L.h(Pk([`Late-round names`,`Day three sleepers`,`Do not forget about`]));L.p(`${late.map(x=>`${fname(x.p)} (${x.p.pos}, pick ${x.l.n}, ${cn(T(x.l.tid))})`).join('; ')}. Scouts like ${late.length===1?'him more than his draft slot suggests':late.length===2?'both more than their draft slots suggest':'all three more than their draft slots suggest'}.`);L.b('dnlate');});
  {const first=secs.shift(),restS=secs.map(f=>({f,z:r()})).sort((a,b)=>a.z-b.z);(r()<.6?[first,...restS.map(o=>o.f)]:[...restS.slice(0,1).map(o=>o.f),first,...restS.slice(1).map(o=>o.f)]).forEach(f=>f());}
  const quotes=[];
  if(fall[0])quotes.push([fname(fall[0].p),`${fall[0].p.pos}, ${cn(T(fall[0].l.tid))}`,pickS(r,[`I wrote down every team that passed on me. I'll see them all.`,`Waiting until No. ${fall[0].l.n} hurt, I won't lie. But ${cn(T(fall[0].l.tid))} believed in me.`,`Long night. Great ending in ${T(fall[0].l.tid).city}.`])]);
  if(p1)quotes.push([fname(p1),`No. 1 overall pick, ${cn(t1)}`,pickS(r,[`Hearing ${cn(t1)} call my name first is a moment I'll carry forever. Now it's time to earn it.`,`${t1.city} put its faith in me at No. 1. I'm ready to get to work tomorrow morning.`,`I'm honored, truly. Now the draft grade doesn't matter — Sunday does.`])]);

  return mkStory({k:'draftgrades',tag:'Draft',s:140,h,dek:Pk([`Grades for every team, every first-round pick, and all of the night's trades.`,`Who won the night, who reached, who fell, and every deal that was made.`,`Team grades, the first round pick by pick, and the draft-night drama.`]),
    body:L.body,lay:L.lay,quotes,
    fx:{r1,mine,myG:myG?gradeOf(myG.v):null,grid:tg.map(x=>[x.t,gradeOf(x.v),x.n]),steal:[...fall.map(x=>[x.l.n,x.l.tid,x.p.id,`Fell ${x.l.n-x.brk} spots`]),...reach.map(x=>[x.l.n,x.l.tid,x.p.id,`${x.brk-x.l.n} spots early`])],late:late.map(x=>[x.l.n,x.l.tid,x.p.id,'']),tr:trades.map(t=>[t.tx,t.h,t.pid,t.mv,t.n]),pos:posL,top3:r1.slice(0,3).map(x=>[x[2],x[1],x[3]]),av:Math.floor(r()*3)},

    facts:[['Top pick',p1?p1.l:'—'],['Best class',T(tg[0].t).abbr],['Trades',trades.length],['Your grade',myG?gradeOf(myG.v):'—']],tids:top?[top[1]]:null,pick1:top?top[2]:null,act:null});
}
const axGradeC=g=>'qb'+(g==='A+'||g==='A'?1:g==='A-'||g==='B+'?2:g==='B'?3:g==='B-'||g==='C+'?4:g==='C'?5:6);
function axFaRow(pid,tag){
  const p=anyP(pid);if(!p)return '';const signed=p.tid!=null&&G.teams[p.tid]?T(p.tid):null,offs=!signed&&G.phase==='fa'&&G.fae&&G.fae.offers?faOffers(p.id).length:0;
  return `<button class="fx-pk${signed&&signed.id===G.user?' me':''}" data-act="player" data-v="${p.id}">${tag?`<span class="fx-pkn ax-pos">${tag}</span>`:''}${ph(p,'sm')}<span class="fx-pkt"><b>${fname(p)}</b><small>${p.pos} · Age ${p.age} · ${signed?`${money(p.salary)} × ${p.yrs}`:`asks ${money(p.ask||askSalary(p))}`}</small>${signed?`<small class="ar-note">Signed with ${cn(signed)}</small>`:offs?`<small class="ar-note">${offs} offer${offs===1?'':'s'} on the table</small>`:''}</span>${signed?badge(signed,'sm'):''}<span class="ax-ovb" style="--oc:${axOvrC(p.ovr)}">${p.ovr}</span></button>`;
}
function axPickRow(n,tid,pid,g,note){
  const p=anyP(pid),t=G.teams[tid]?T(tid):null;if(!p)return '';
  return `<button class="fx-pk${tid===G.user?' me':''}" data-act="player" data-v="${pid}"><span class="fx-pkn">${n}</span>${t?badge(t,'sm'):''}${ph(p,'sm')}<span class="fx-pkt"><b>${fname(p)}</b><small>${p.pos} · ${p.col||''} · ${p.ovr} OVR · ${potLabel(p)}</small>${note?`<small class="ar-note">${note}</small>`:''}</span>${g?`<span class="ar-g ${axGradeC(g)}">${g}</span>`:''}</button>`;
}
/* blocks for the stored-layout features above; returns null when the block is not one of these */
function fx2Block(x,k){
  const F=x.fx||{};
  {const z=frBlock(x,k);if(z!=null)return z;}
  if(x.k==='awards'){
    const VD={lock:['Lock','lk'],close:['Photo finish','cl'],robbed:['Robbery','rb'],debate:['Debatable','db']};
    if(k==='hnsum')return `<div class="ax-hns">${F.aw.map(a=>{const w=a.c.find(c=>c[0]===a.win),p=anyP(a.win);return `<button data-act="player" data-v="${a.win}"><span class="ax-cf">${p?faceSVG(p):''}</span><small>${AWARD_SHORT[a.k]}</small><b>${w[1].split(' ').slice(-1)[0]}</b></button>`;}).join('')}</div>`;
    if(k.startsWith('hn:')){const a=F.aw.find(z=>z.k===k.slice(3));if(!a)return '';const w=a.c.find(c=>c[0]===a.win),t=T(w[3]),p=anyP(a.win),mx=Math.max(1,...a.c.map(c=>c[5])),vd=VD[a.vd]||VD.lock;
      return `<div class="fx-card ax-aw" style="--tc:${fxCol(t)}"><div class="fx-eb"><span>${(AWARD_DEFS.find(d=>d[0]===a.k)||[])[1]||a.k}</span></div>
        <button class="ax-aww" data-act="player" data-v="${a.win}"><span class="ax-awf">${p?faceSVG(p):''}<i>${AWFIG}</i></span><span class="ax-pi"><small>Winner${a.rep?' · back-to-back':''}</small><b>${w[1]}</b><span>${w[2]} · ${cn(t)}</span><em>${w[4]}</em><span class="ax-vd ${vd[1]}">${vd[0]}</span></span><span class="ax-ptl">${logoSVG(t)}</span></button>
        <div class="fx-sub">The Wire's ballot</div><div class="ax-bars bal">${a.c.slice().sort((q,z)=>z[5]-q[5]).map(c=>`<div class="${c[0]===a.win?'me':''}"><span>${c[1]}<small>${c[2]} · ${T(c[3]).abbr} · ${c[4]}</small></span><span class="fx-bar"><i style="width:${(c[5]/mx*100).toFixed(0)}%;background:${fxCol(T(c[3]))}"></i></span><b>${c[5]}</b></div>`).join('')}</div></div>`;}
    if(k==='hnteams')return axCard('Trophies by team','',`<div class="ax-bars room">${F.tally.map(([tid,n])=>`<div class="${tid===G.user?'me':''}"><span>${cn(T(tid))}</span><span class="ax-trs">${Array.from({length:n},()=>`<i>${AWFIG}</i>`).join('')}</span><b>${n}</b></div>`).join('')}</div>`);
    return null;}
  if(x.k==='fapreview'&&F.board){
    const list=(ids,tagf)=>ids.map((id,i)=>axFaRow(id,tagf?tagf(id,i):null)).join('');
    if(k==='faboard')return axCard('The big board',`Top ${F.board.length} available`,list(F.board,(id,i)=>i+1));
    if(k==='fafits')return F.fits.length&&G.user>=0&&G.teams[G.user]?axCard(`Fits for ${T(G.user).abbr}`,'Best you can afford at each need',F.fits.map(([pos,id])=>axFaRow(id,pos)).join(''),'fx-room',`--tc:${fxCol(T(G.user))}`):'';
    if(k==='fapos')return axCard('Best available by position','',list(F.pos,id=>(anyP(id)||{}).pos||''));
    if(k==='fabarg')return axCard('Value plays','',list(F.barg));
    if(k==='farisk')return axCard('Over 30 and asking','',list(F.risk));
    if(k==='fayoung')return axCard('25 and under','',list(F.young));
    if(k==='faroom')return axRoom(G.user);
    return null;}
  if(x.k==='draftgrades'&&F.r1){
    if(k==='dnmine')return F.mine&&F.mine.length&&G.user>=0&&G.teams[G.user]?`<div class="fx-card fx-room ax-dnm" style="--tc:${fxCol(T(G.user))}"><div class="fx-eb"><span>${cn(T(G.user))} draft class</span></div>${F.myG?`<div class="ax-bigg"><span class="ar-g ${axGradeC(F.myG)}">${F.myG}</span><small>Class grade</small></div>`:''}${F.mine.map(m=>axPickRow(...m)).join('')}</div>`:'';
    if(k==='dngrid')return axCard('Every class, graded','Best to worst',`<div class="ax-ggrid">${F.grid.map(([tid,g,n])=>`<button data-act="team" data-v="${tid}" class="${tid===G.user?'me':''}">${badge(T(tid),'sm')}<b>${T(tid).abbr}</b><span class="ar-g ${axGradeC(g)}">${g}</span></button>`).join('')}</div>`);
    if(k==='dnsteal')return F.steal.length?axCard('Slides and reaches','Against our board',F.steal.map(m=>axPickRow(m[0],m[1],m[2],null,m[3])).join('')):'';
    if(k==='dnlate')return F.late.length?axCard('Late-round names','',F.late.map(m=>axPickRow(m[0],m[1],m[2],null,'')).join('')):'';
    if(k==='dnr1')return axCard('First round, graded','Tap for the player',F.r1.map(m=>axPickRow(...m)).join(''));
    if(k==='dnpos'){const mx=Math.max(1,...F.pos.map(p=>p[1]));return axCard('Round one by position','',`<div class="fx-pos">${F.pos.map(([p,n])=>`<div><span>${p}</span><span class="fx-bar"><i style="width:${n/mx*100}%"></i></span><b>${n}</b><em></em></div>`).join('')}</div>`);}
    if(k==='dntrx')return axCard('The rest of the deals','Tap for details',F.tr.slice(3).map(m=>{const tx=(G.tx||[]).find(z=>z.id===m[0]);if(!tx)return '';const p=m[2]!=null?anyP(m[2]):null,U=T(tx.b),Dn=T(tx.a);return `<button class="fx-pk" data-act="txOpen" data-v="${tx.id}">${badge(U,'sm')}<span class="ax-tsw">⇄</span>${badge(Dn,'sm')}<span class="fx-pkt"><b>${m[3]?`${U.abbr} up, ${m[3]}`:`${U.abbr} and ${Dn.abbr}`}</b><small>${p?`Took ${p.pos} ${fname(p)}`:m[1]}</small></span></button>`;}).join(''));
    if(k.startsWith('dntr:')){const m=F.tr[+k.slice(5)];let tx=m&&(G.tx||[]).find(z=>z.id===m[0]);if(!tx)return '';const p=m[2]!=null?anyP(m[2]):null;
      /* a deal logged before trades kept pick numbers: the story's "from → to" gives both (a draft-day move up is one pick for two) */
      const mv=/^(\d+) → (\d+)$/.exec(m[3]||''),to=mv?+mv[2]:m[4]>0&&m[4]<999?m[4]:0;
      if(to&&tx.ga&&tx.gb&&(tx.ga.pk||[]).length===1&&!tx.ga.pk[0].n&&tx.ga.pk[0].rd===Math.ceil(to/G.teams.length))tx={...tx,ga:{...tx.ga,pk:[{...tx.ga.pk[0],n:to}]},gb:mv&&(tx.gb.pk||[]).length?{...tx.gb,pk:tx.gb.pk.map((q,i)=>i?q:{...q,n:+mv[1]})}:tx.gb};
      return axTrade(tx,null)+(p?axPlayer(p,{eb:'The player they moved up for',noDeal:1}):'');}
    return null;}
  return null;
}
/* offseason cover helpers */
const oxEsc=v=>String(v==null?'':v).replace(/&/g,'&amp;').replace(/</g,'&lt;');
const oxFace=p=>p?faceSVG(p):'';
/* a team's face for a cover: its best quarterback if he is close to the top of the roster, otherwise its best player */
const coverStar=tid=>{const r=roster(tid).slice().sort((a,b)=>b.ovr-a.ovr);const q=r.find(p=>p.pos==='QB');return q&&r[0]&&q.ovr>=r[0].ovr-4?q:r[0]||null;};
/* covers for Honors Night, the free agent board and the draft recap; null lets the older art through */
function featArt2(x,big){
  const F=x.fx||{},y=x.y||G.year;
  if(x.k==='farecap'&&F.top){
    if(!big)return `<span class="sx sx-th fa-th" style="--c0:#2A1250;--c1:#0A0D12"><span class="fa-ths">✍</span></span>`;
    /* the big signing: the top deal is written up as a contract, the dollars count up, he signs his name and the club stamps it; the next two deals wait below */
    const t3=F.top.slice(0,3).map(([pid,tid,from,amt,yrs])=>[anyP(pid),G.teams[tid]?T(tid):null,from!=null&&G.teams[from]?T(from):null,amt,yrs]).filter(r=>r[0]&&r[1]);
    if(!t3.length)return '';
    const [[P0,T0,F0,A0,Y0]]=t3,amt0=A0||P0.salary,yrs0=Y0||P0.yrs,mny=amt0?moneyW(amt0):'',mm=mny.match(/^\$(\d+)(\.\d+)?([A-Z]?)$/);
    const amt=mm?`$<span class="ct-num" style="--to:${+mm[1]}"></span>${mm[2]||''}${mm[3]}`:mny;
    return `<span class="sx fa ox ox-ctr" style="--tc:${T0.color};--tp:${teamPop(T0)}"><span class="ctr-bg"></span>
      <span class="ox-hd l"><small>${y} free agency</small><b>THE BIG <em>SIGNING</em></b></span>
      <span class="ctr-pl"><i>${oxFace(P0)}</i><u>${logoSVG(T0)}</u>${F0?`<s class="ctr-from">${logoSVG(F0)}</s>`:''}</span>
      <span class="ctr-pp"><small>PLAYER CONTRACT · ${T0.abbr}</small><b>${oxEsc(P0.l)}<em>${P0.pos}</em></b><span class="ctr-am">${amt}${yrs0?`<em> / ${yrs0} yr${yrs0===1?'':'s'}</em>`:''}</span>
        <span class="ctr-sg"><b class="ctr-nm">${oxEsc((P0.f||'').slice(0,1))}${P0.f?'. ':''}${oxEsc(P0.l)}</b></span>
        <s class="ctr-st">SIGNED</s></span>
      <span class="ctr-more">${t3.slice(1).map(([p,t,f])=>`<span><i>${oxFace(p)}</i><b>${oxEsc(p.l)}</b>${f?`<u class="o">${logoSVG(f)}</u>`:''}<em>›</em><u>${logoSVG(t)}</u></span>`).join('')}</span></span>`;}
  if(x.k==='awards'&&F.faces&&F.faces.length){
    if(!big)return `<span class="sx sx-th sx-aw"><span class="sx-fig">${AWFIG}</span></span>`;
    /* the envelope, please: marquee bulbs chase around the frame, the envelope opens and the MVP card rises out, the other four winners light up in turn */
    const [m0,...oth]=F.faces.slice(0,5),MP=anyP(m0[0]),bulbs=n=>Array.from({length:n},(_,k)=>`<i style="--k:${k}"></i>`).join('');
    const side=(L,c)=>`<span class="hn-sd ${c}">${L.map(([pid,k],i)=>{const p=anyP(pid);return `<span style="--d:${(1.4+(c==='l'?i:i+2)*.25).toFixed(2)}s"><i>${oxFace(p)}</i><b>${AWARD_SHORT[k]||k}</b><small>${p?oxEsc(p.l):''}</small></span>`;}).join('')}</span>`;
    return `<span class="sx fa ox ox-hn"><span class="hn-cur"></span><span class="hn-bl t">${bulbs(26)}</span><span class="hn-bl b">${bulbs(26)}</span>
      <span class="ox-hd"><small>${y} season</small><b>HONORS <em>NIGHT</em></b></span>
      ${side(oth.slice(0,2),'l')}${side(oth.slice(2,4),'r')}
      <span class="hn-env"><span class="hn-back"></span><span class="hn-card"><i>${oxFace(MP)}</i><em>MVP</em><b>${MP?oxEsc(MP.l):''}</b></span><span class="hn-front"></span><span class="hn-flap"></span></span></span>`;}
  if(x.k==='fapreview'&&F.top3){
    if(!big)return `<span class="sx sx-th fa-th" style="--c0:#0B3B2E;--c1:#0A0D12"><span class="fa-ths">$</span></span>`;
    /* the market: a live board of the three biggest names and their asks, with the rest of the pool on the ticker tape */
    const pool=G.players.filter(p=>p.tid==null&&!p.ret&&!F.top3.some(([id])=>id===p.id)).sort((a,b)=>b.ovr-a.ovr).slice(0,10);
    const tape=(pool.length?pool:F.top3.map(([id])=>anyP(id)).filter(Boolean)).map(p=>`<span>${oxEsc(p.l).toUpperCase()} <i>${p.pos}</i> ${p.ovr} <b>${moneyW(p.ask||askSalary(p))} ▲</b></span>`).join('');
    return `<span class="sx fa ox ox-mkt"><span class="ox-hd l"><small>${y} free agency</small><b>THE <em>MARKET</em></b></span><span class="mt-live"><i></i>LIVE</span>
      <span class="mt-bd">${F.top3.map(([pid,ovr],i)=>{const p=anyP(pid);return p?`<span class="mt-r" style="--d:${(.2+i*.18).toFixed(2)}s"><em>${i+1}</em><i>${oxFace(p)}</i><b>${oxEsc(p.l).toUpperCase()}</b><small>${p.pos}</small><small class="o">${ovr}</small><u>${moneyW(p.ask||askSalary(p))}<s>▲</s></u></span>`:'';}).join('')}</span>
      <span class="mt-tape"><span class="mt-run">${tape}${tape}</span></span></span>`;}
  if(x.k==='draftgrades'&&F.top3&&F.top3.length){
    const t0=G.teams[F.top3[0][1]]?T(F.top3[0][1]):null;
    if(!big)return `<span class="sx sx-th sx-dr"><span class="sx-dlg">${gflLogo()}</span></span>`;
    /* the report card: the top picks are written onto the page one line at a time, and each grade gets circled in red ink */
    return `<span class="sx fa ox ox-rc" style="--tc:${t0?t0.color:'#1A2540'}"><span class="rc-side"><i>${gflLogo()}</i><small>${y}</small><b>DRAFT<br>NIGHT</b><em>REPORT CARD</em></span>
      <span class="rc-pg"><span class="rc-tt">Round 1 grades</span>${F.top3.map(([pid,tid,g],i)=>{const p=anyP(pid),t=G.teams[tid]?T(tid):null;return p&&t?`<span class="rc-row" style="--d:${(.3+i*.55).toFixed(2)}s"><em>${i+1}.</em><u>${logoSVG(t)}</u><b>${oxEsc(p.l)}</b><small>${p.pos}</small><span class="rc-gr ${axGradeC(g)}">${g}<svg viewBox="0 0 44 30"><ellipse cx="22" cy="15" rx="19" ry="12" pathLength="100"/></svg></span></span>`:'';}).join('')}</span></span>`;}
  return null;
}
/* free agency always opens with the board, even on a save that reached free agency before this story existed */
function ensureFaBoard(){
  if(G.phase!=='fa')return null;let st=(G.offNews||[]).find(x=>x.k==='fapreview'&&x.y===G.year);
  if(!st){st=faPreviewStory();if(st){st.ph='fa';(G.offNews=G.offNews||[]).push(st);}}
  return st||null;
}

function poStories(){
  const r=(G.recaps||[]).slice().reverse().find(x=>RNAMES.includes(x.label))||(G.recaps||[])[(G.recaps||[]).length-1];
  if(!r||!r.stories.length)return '';
  if(G.phase==='playoffs'&&G.po&&G.po.round===3&&G.awards&&G.awards[G.year]&&G.awards[G.year].revealed){const aw=r.stories.find(x=>x.k==='awards'&&x.y===G.year),gb=r.stories.find(x=>x.k==='gbpreview'&&x.y===G.year);if(gb||aw)return newsFeed(gb?[gb]:[aw],[],r.label);}
  return newsFeed(r.stories,r.quick,r.label);
}
function bracketView(){
  const P=G.po;if(!P)return '';
  if(P.seeds[0].length<7)return `<div class="card po-card"><div class="card-h"><h3>${G.year} playoffs</h3></div><div class="bk">${P.rounds.flat().map(g=>bracketGame(g)).join('')}</div></div>`;
  const cur=G.phase==='playoffs'?P.round:4,R=i=>P.rounds[i]||[],a=UI.poAnim;
  const line=(g,tid,sc,rd)=>{if(tid==null)return `<div class="bz-t tbd"><span class="bz-lg"></span><span class="bz-ab"></span><span class="bz-sc"></span></div>`;
    const t=T(tid),st=g&&g.played?(g.w===tid?'w':'l'):'';
    return `<div class="bz-t ${st}${tid===G.user?' me':''}${a!=null&&a===rd&&st==='l'?' elim':''}${a!=null&&rd===a+1?' arr':''}" style="--tb:${bracketTint(t)}"><span class="bz-lg">${logoSVG(t)}</span><span class="bz-ab">${t.abbr}<i>${seedNo(tid)}</i></span><span class="bz-sc">${g&&g.played?sc:''}</span></div>`;};
 const node=(g,rd)=>g?`<button class="bz-n ${g.played?'':'up'}" ${g.played?`data-act="game" data-v="${g.id}"`:''}>${line(g,g.a,g.as,rd)}${line(g,g.h,g.hs,rd)}</button>`:`<div class="bz-n up">${line(null,null)}${line(null,null)}</div>`;
  const bye=c=>{const tid=P.seeds[c][0],t=T(tid);return `<div class="bz-n bye ${tid===G.user?'me':''}" style="--tb:${bracketTint(t)}"><div class="bz-by"><i class="bz-bs">1</i><span class="bz-lg" title="${t.abbr} · first-round bye">${logoSVG(t)}</span></div></div>`;};   /* the top seed sits out round one: no label, just his logo a size up with the seed above it */
  const cell=(c,html,cls)=>`<div class="bz-c ${cls}">${html}</div>`;
  const wc=c=>cell(c,bye(c)+R(0).filter(g=>g.conf===c).map(g=>node(g,0)).join(''),'wc'+(cur===0?' now':''));
  const dv=c=>{const L=R(1).filter(g=>g.conf===c);return cell(c,(L.length?L:[null,null]).map(g=>node(g,1)).join(''),'dv'+(cur===1?' now':''));};
  const cf=c=>cell(c,node(R(2).find(g=>g.conf===c)||null,2),'cf'+(cur===2?' now':''));
  const cg=R(3)[0]||null;
  const side=tid=>{if(tid==null)return `<div class="bzb-s tbd"><span class="bzb-lg"></span><b>TBD</b></div>`;const t=T(tid),st=cg&&cg.played?(cg.w===tid?'w':'l'):'';
    return `<div class="bzb-s ${st}${tid===G.user?' me':''}${a===3&&st==='l'?' elim':''}${a===2?' arr':''}" style="--tb:${bracketTint(t)}"><span class="bzb-lg">${logoSVG(t)}</span><b>${t.abbr}</b>${cg&&cg.played?`<em>${tid===cg.h?cg.hs:cg.as}</em>`:''}</div>`;};
  const afcT=cg?(T(cg.h).conf===0?cg.h:cg.a):null,nfcT=cg?(afcT===cg.h?cg.a:cg.h):null;
  const inR=G.phase==='playoffs'&&P.round<3&&!awardsPending()&&(P.rounds[P.round]||[]).some(g=>g.h===G.user||g.a===G.user);
  const acts=G.phase==='playoffs'&&P.round<3&&!awardsPending()&&!inR?`<div class="bz-act"><button class="bz-btn" data-act="playRound">Quick sim</button></div>`:'';
  const rdName=G.phase==='done'?'Final':['Wild card round','Divisional round','Conference finals','Gridiron Bowl'][Math.min(cur,3)];
  return `<div class="card po-card bz"><div class="card-h bz-h"><div><h3>${G.year} playoffs</h3><span class="bz-rd">${rdName}</span></div>${acts}</div>
    <div class="bz-g">
      <div class="bz-cl c0">${CONF_S[0]}</div>${wc(0)}${dv(0)}${cf(0)}
      <div class="bz-mid c4"><${cg&&cg.played?'button':'div'} class="bz-bowl ${cur===3?'now':''}" ${cg&&cg.played?`data-act="game" data-v="${cg.id}"`:''}>${side(afcT)}<div class="bzb-c bzb-lg">${bowlLogo(Math.max(1,(G.history||[]).filter(h=>h.year<G.year).length+1)).replace('viewBox="0 0 240 128"','viewBox="42 2 156 124"')}</div>${side(nfcT)}</${cg&&cg.played?'button':'div'}></div>
      <div class="bz-cl c1">${CONF_S[1]}</div>${wc(1)}${dv(1)}${cf(1)}
      ${(()=>{/* the All-Star Game, in the open space between the two conference finals */
        const show=G.phase==='playoffs'||(G.asg&&G.asg.y===G.year&&G.asg.g&&G.asg.g.played);if(!show)return '';
        const g=asgDone()||(G.asg&&G.asg.y===G.year&&G.asg.g)?G.asg.g:null,pl=!!(g&&g.played);
        const ready=pl||(P.round===3&&!awardsPending());const row=(tid,sc)=>{const t=T(tid),st=pl?(g.w===tid?'w':'l'):'';return `<div class="bz-t ${st}${ready?'':' asg-wait'}" style="--tb:${ready?`color-mix(in srgb,${t.color} 40%,#0C1320)`:'rgba(255,255,255,.04)'}"><span class="bz-lg">${logoSVG(t)}</span><span class="bz-ab"></span><span class="bz-sc">${pl?sc:''}</span></div>`;};
        return `<div class="bz-mid c3"><button class="bz-asg ${pl?'':'up'}" ${ready?`data-act="${pl?'game':'asgRosters'}"`:'disabled'} ${pl?`data-v="${g.id}"`:''}><span class="bz-n${pl?'':' up'}">${row(ASG_A,pl?g.as:0)}${row(ASG_N,pl?g.hs:0)}</span></button></div>`;})()}
    </div>
    </div>`;
}
/* the team's main colour, so the bracket reads as 14 different teams; near-black teams use their second colour */
function bracketTint(t){const n=parseInt(t.color.slice(1),16),mx=Math.max(n>>16,(n>>8)&255,n&255);   /* grey-black teams (Las Vegas, Pittsburgh) use their second colour; dark but coloured teams are lifted so they still read */
  const base=mx<0x30?(t.c2||'#FFFFFF'):lumi(t.color)<.06?`color-mix(in srgb,${t.color} 72%,#FFFFFF)`:t.color;return `color-mix(in srgb,${base} 52%,#0C1320)`;}
function bracketGame(g){
  const line=(tid,s)=>{const t=T(tid);const lose=g.played&&g.w!==tid;return `<div class="t ${lose?'lose':''}">${badge(t,'sm')}${t.city} ${t.name}${tid===G.user?' <span class="pill" style="margin-left:4px">You</span>':''}</div><div class="s ${lose?'lose':''}">${g.played?s:''}</div>`;};
  return `<button class="bkg" ${g.played?`data-act="game" data-v="${g.id}"`:''}>${isGotw(g)?`<span class="gw-tag gw-bk">${gwIc('star')}Game of the Week</span>`:''}${line(g.a,g.as)}${line(g.h,g.hs)}</button>`;
}
/* the user's positions of need, by what an upgrade is worth in wins: for each position, the gap between the weakest starter and a
   good starter there (the league's top quarter of starters at that position), weighed by how much one starter there moves the team.
   An empty starting spot or missing depth always comes first. w is the estimated extra wins over a season */
let _NREF=null;
function needRef(){const k=G.year+'|'+G.week+'|'+G.phase+'|'+G.players.length;if(_NREF&&_NREF.k===k)return _NREF.v;const v={};
  POS_ORDER.forEach(pos=>{const a=[];G.teams.forEach(t=>(teamRatings(t.id).st1[pos]||[]).forEach(p=>{if(p.id>=0)a.push(p.ovr);}));a.sort((x,y)=>x-y);v[pos]=a.length?a[Math.floor(a.length*.75)]:75;});
  _NREF={k,v};return v;}
function winNeeds(tid){
  const r=roster(tid),ref=needRef(),games=(G.sched&&G.sched.length)||15,res=[];
  POS_ORDER.forEach(pos=>{const L=r.filter(p=>p.pos===pos&&!out(p)).sort((a,b)=>b.ovr-a.ovr),st=POS[pos].start;
    const low=L.length<st?null:L[st-1].ovr,short=Math.max(0,REQ[pos]-L.length),gap=Math.max(0,ref[pos]-(low==null?40:low));
    const aging=L.slice(0,st).filter(p=>p.age>=31||p.yrs<=1).length/st,dO=posImp(pos)*gap,w=games*.039*dO;   /* about .039 of a win per game for each point of team OVR */
    res.push({pos,v:dO+aging*posImp(pos)*1.5+short*40+(low==null?25:0),low,short,w});});
  return res.sort((a,b)=>b.v-a.v);
}
function teamNeeds(tid){
  const r=roster(tid),res=[];
  POS_ORDER.forEach(pos=>{const L=r.filter(p=>p.pos===pos&&!out(p)).sort((a,b)=>b.ovr-a.ovr),st=POS[pos].start;
    const starters=L.slice(0,st),avgSt=starters.length?avg(starters.map(p=>p.ovr)):40,low=starters.length<st?null:starters[st-1].ovr;
    const short=Math.max(0,REQ[pos]-L.length),aging=starters.filter(p=>p.age>=31||p.yrs<=1).length/st;
    const k=pos==='K'||pos==='P';
    const v=(78-avgSt)*(k?.35:1)+short*40+aging*6+(starters.length<st?25:0);
    res.push({pos,v,low,short});});
  return res.sort((a,b)=>b.v-a.v);
}
/* draft class score (0-100): projected talent of every pick + value vs. where scouts ranked him + filling needs */
function classScores(R){const pm=new Map(G.players.map(p=>[p.id,p])),raw={};
  R.log.forEach(l=>{const p=pm.get(l.pid);if(!p)return;const pot=scout(p).mid,eff=p.ovr+Math.max(0,pot-p.ovr)*.5,brk=l.brk||p.brk||l.n;
    let v=Math.pow(Math.max(0,eff-58),2)/12+clamp(l.n-brk,-25,25)*.25+(l.need?1.5:0)-((p.pos==='K'||p.pos==='P')&&l.n<=64?6:0);
    raw[l.tid]=(raw[l.tid]||0)+v;});
  const out={};for(const t in raw)out[t]=Math.round(clamp(34+Math.sqrt(Math.max(0,raw[t]))*4,0,99));return out;}
function draftRecapView(){
  const R=G.draftRecap,pm=new Map(G.players.map(p=>[p.id,p])),NT=G.teams.length;
  const mine=R.log.filter(l=>l.tid===G.user).map(l=>({l,p:pm.get(l.pid)})).filter(x=>x.p);
  const row=({l,p})=>`<button class="drow" data-act="player" data-v="${p.id}">${ph(p)}<div style="min-width:0"><div class="nm">${fname(p)}</div><div class="meta">Round ${Math.floor((l.n-1)/NT)+1}, pick ${l.n} · ${p.pos} · age ${p.age}</div><div style="margin-top:3px">${potChip(p)}</div></div><div class="dovr"><b class="${ovrCls(p.ovr)}">${ovrS(p)}</b><span>OVR</span></div></button>`;
  const avg=mine.length?Math.round(mine.reduce((s,x)=>s+x.p.ovr,0)/mine.length):0;
  const score=cached(()=>classScores(R)),order=Object.keys(score).map(Number).sort((a,b)=>score[b]-score[a]),rank=order.indexOf(G.user)+1,my=score[G.user];
  const r1=R.log.slice(0,10).map(l=>({l,p:pm.get(l.pid)})).filter(x=>x.p),rt=UI.drTab==='best'?'best':'top';
  const best=order.slice(0,10).map((tid,i)=>{const t=T(tid),top=R.log.filter(l=>l.tid===tid).map(l=>pm.get(l.pid)).filter(Boolean).sort((a,b)=>b.ovr-a.ovr)[0];
    return `<button class="drow d10 dcls${tid===G.user?' me':''}" data-act="team" data-v="${tid}"><span class="bn">${i+1}</span>${badge(t)}<div style="min-width:0"><div class="nm">${cn(t)}</div><div class="meta">${plz(R.log.filter(l=>l.tid===tid).length,'pick')}${top?` · ${top.pos} ${pname(top)} (${top.ovr})`:''}</div></div><div class="dovr"><b>${score[tid]}</b><span>Score</span></div></button>`;}).join('');
  return `<div class="card hero">${steps(2)}<div class="eyebrow">${R.y} draft recap</div><h2 style="margin-top:4px">Your draft class</h2>
    <div class="kv kv-tight" style="margin-top:12px"><div><span>Avg OVR</span><b>${avg||'—'}</b></div><div><span>Score</span><b>${my!=null?my:'—'}</b></div><div><span>Rank</span><b>${rank?'#'+rank:'—'}<small style="font-size:13px;color:var(--muted)"> of ${order.length}</small></b></div></div>
    <div class="list" style="margin-top:12px">${mine.map(row).join('')||'<div class="empty">You had no picks this year.</div>'}</div>
    <div class="btns"><button class="btn primary" data-act="draftRecapDone">Continue to final roster</button></div></div>
    <div class="seg">${[['top','Top 10 picks'],['best','Best classes']].map(([k,l])=>`<button class="${rt===k?'on':''}" data-act="drTab" data-v="${k}">${l}</button>`).join('')}</div>
    ${rt==='top'?`<div class="card"><div class="list">${r1.map(({l,p})=>`<button class="drow d10 ${l.tid===G.user?'mine-r':''}" data-act="player" data-v="${p.id}"><span class="bn">${l.n}</span>${ph(p)}<div style="min-width:0"><div class="nm">${fname(p)}</div><div class="meta">${cn(T(l.tid))} · ${p.pos} · ${potLabel(p)}</div></div><div class="dovr"><b class="${ovrCls(p.ovr)}">${ovrS(p)}</b><span>OVR</span></div></button>`).join('')}</div></div>`
      :`<div class="card"><div class="list">${best}</div></div>`}`;
}
let draftTimer=null;
function showPick(){const D=G.draft;if(!D||!D.log.length)return;UI.dReveal=D.log[D.log.length-1].n;clearTimeout(UI.dRevT);
  if(!UI.dLive)UI.dRevT=setTimeout(()=>{UI.dReveal=null;if(G.phase==='draft')render();},2000);}
