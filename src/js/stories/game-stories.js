/* ---------- games ---------- */
function gameStories(g,add){
  if(!g.played)return;
  if(g.sgm&&G.year-(G.scorY||G.recStart)>=5){G.sgmN=G.sgmN||{};const wk=G.year+'-'+(G.phase==='regular'?G.week:'p'+(G.po?G.po.round:0));
    if((G.sgmN[G.year]||0)<6&&G.sgmW!==wk){G.sgmW=wk;G.sgmN[G.year]=(G.sgmN[G.year]||0)+1;try{add(scorStory(g));}catch(e){console.error(e);}}}const r=seeded(g.id*17+5);
  const A=T(g.a),H=T(g.h),wS=g.hs>g.as?1:0,W=wS?H:A,L=wS?A:H,hi=Math.max(g.as,g.hs),lo=Math.min(g.as,g.hs),sc=`${hi}–${lo}`,mine=g.a===G.user||g.h===G.user;
  const tw=topOf(g,wS),tl=topOf(g,1-wS),wq=qPts(g,wS),lq=qPts(g,1-wS),fvW=g.fv==null?null:(wS?g.fv:100-g.fv);
  const hero=tw[0],heroL=hero?`${fname(hero.p)} (${perfLine(hero.o,hero.p.pos)})`:'';
  const b=mine?10:0;
  if(g.neutral){const mvp=hero;let PWc=[];
    const cts=gbTitleStreak(W.id),cst=gbStreak(W.id,L.id),cfirst=!wxTitles(W.id);
    const inG=new Set((g.box||[]).map(b=>b[0])),bkW=wxBackupQBIn(g,W.id),missW=wxMissing(W.id).filter(p=>!inG.has(p.id)),missL=wxMissing(L.id).filter(p=>!inG.has(p.id)),hiG=wxGameHighlights(g,mvp?mvp.p.id:null);   /* hurt in this game is not 'without him' */
    const awY=(G.awards&&G.awards[G.year]&&G.awards[G.year].list)||[],regMvp=awY.find(a=>a.k==='mvp'),mvpDbl=mvp&&regMvp&&regMvp.win===mvp.p.id;
    const ch=pickS(r,[cts>=2?`${cn(W)} ${vb(W,'wins','win')} ${NUMW[cts+1]||cts+1} straight ${CUP}s`:'',cts===1?`Back-to-back: ${cn(W)} ${vb(W,'repeats','repeat')} as champion${vb(W,'','s')}`:'',
      bkW?`Backup ${bkW.bk.l} leads ${cn(W)} to the ${G.year} ${CUP}`:'',
      cst>=2?`${cn(W)} ${vb(W,'beats','beat')} ${cn(L)} in the ${CUP} for the ${ordW(gbMeets(W.id,L.id).filter(h=>h.champ===W.id).length+1)} time`:'',cfirst?(lgAge()===0?`${cn(W)} ${vb(W,'wins','win')} the league's first ${CUP}`:lgAge()>=3?`${cn(W)} ${vb(W,'wins','win')} the first title in franchise history`:`${cn(W)} ${vb(W,'wins','win')} its first ${CUP}`):''].filter(Boolean).concat(cts>=1||cst>=2||cfirst||bkW?[]:[`${W.city} ${W.name} win the ${G.year} ${CUP}`,`${cn(W)} ${vb(W,'beats','beat')} ${cn(L)} to win the ${CUP}`,`Champions: ${cn(W)} ${vb(W,'takes','take')} the ${G.year} ${CUP}`,`${cn(W)} ${vb(W,'is','are')} ${G.year} champion${vb(W,'','s')}`]));
    const ctxLine=champCtx(W,L,r);
    const advLine=bkW?`They did it with backup quarterback ${fname(bkW.bk)} stepping in for the injured ${fname(bkW.st)}, one of the most improbable title runs the league has seen.`
      :mvpDbl?`${fname(mvp.p)} completes the sweep: regular-season MVP and ${CUP} MVP in the same year.`
      :missW.length?`They pulled it off even without ${posW(missW[0].pos)} ${fname(missW[0])}, who watched from the sideline.`
      :hiG.defTD.length&&hiG.defTD[0].tid===W.id?`${cap1(hiG.defTD[0].str)} was the swing play the ${W.name} will replay for decades.`:'';
    const loseExtra=missL.length?` Losing ${posW(missL[0].pos)} ${fname(missL[0])} left too big a hole against a team this good.`:'';
    add({k:'champ',tag:'Champions',s:120,h:ch,dek:`${cn(W)} beat ${cn(L)} ${sc}${g.ot?' in overtime':''}.${bkW?` Backup quarterback ${fname(bkW.bk)} delivered on the biggest stage.`:mvp?` ${fname(mvp.p)} led the way.`:''}`,
      body:[(()=>{/* the title game opens on the result and the road that led to it */
          const sdW=fxSd(W.id),beat=((G.po&&G.po.rounds)||[]).flat().filter(x=>x&&x.played&&x.w===W.id&&x.id!==g.id).map(x=>cn(T(x.l)));
          const open=lpick(r,[`${cn(W)} ${vb(W,'is','are')} champion${vb(W,'','s')}. ${cn(W)} beat ${cn(L)} ${sc}${g.ot?' in overtime':''} in the ${G.year} ${CUP}.`,`The ${W.name} are ${G.year} champions after ${aOf(sc)} ${sc}${g.ot?' overtime':''} win over ${cn(L)} in the ${CUP}.`,`${cn(W)} won the ${G.year} ${CUP}, beating ${cn(L)} ${sc}${g.ot?' in overtime':''}.`]);
          const road=beat.length?lpick(r,[`The No. ${sdW} seed in the ${CONF_S[W.conf]} went ${recStr(W)} in the regular season, then beat ${andList(beat)} to get here.`,`It finishes a run that started at ${recStr(W)} and went through ${andList(beat)} in the playoffs.`]):`${cn(W)} went ${recStr(W)} in the regular season and earned a bye to get here.`;
          return open+' '+road;})(),
        ...(()=>{try{return PWc=pwWrite({g,W,L,m:Math.abs(g.hs-g.as),sW:fxSd(W.id),sL:fxSd(L.id),road:false,hero:mvp||null,lh:tl[0]||null,noLead:1},3,[],r,true);}catch(e){console.error(e);return [];}})(),
        [ctxLine,advLine,(()=>{const gw=gmOf(W.id),prior=gw?gmRecord(gw).gb:0,gm=prior>=1?`It is title No. ${prior+1} for general manager ${coachN(W)}.`:tenure(W)<=1?`${coachN(W)} won it in his first season as general manager.`:tenure(W)===2?`${coachN(W)} won it in only his second season as general manager.`:`${coachN(W)} has his first ring after ${nWord(tenure(W))} seasons as general manager.`;
          return wxTitles(W.id)+1>1?`It is the franchise's ${ordW(wxTitles(W.id)+1)} title. ${gm}`:gm;})()].filter(Boolean).join(' '),
        `${(()=>{const lost=(G.history||[]).filter(h=>h.ru===L.id&&h.year<G.year).length;return lost?`It is ${possT(L)} ${ordW(lost+1)} loss in the ${CUP}.`:lpick(r,[`${cn(L)} ${vb(L,'finishes','finish')} one win short, at ${recStr(L)}.`,`For ${cn(L)}, ${aOf(recStr(L))} ${recStr(L)} season ends one game short.`,`${cn(L)} came within one game of a title.`]);})()}${tl[0]?(PWc.some(z=>z.includes(fname(tl[0].p)))?'':` ${fname(tl[0].p)} did his part (${perfLine(tl[0].o,tl[0].p.pos)}), but it was not enough.`):` ${cn(L)} never found its footing.`}${loseExtra}`].filter(Boolean),
      quotes:[[coachN(W),`${cn(W)} general manager`,qpick(r,[bkW?`Everybody wrote us off when ${bkW.st.l} went down. ${bkW.bk.l} just won us a championship.`:'',cfirst?`We brought the first one home to ${W.city}. Nobody can ever take that away.`:'',`I told them in camp this group could do something special. Beating a team like ${cn(L)} to prove it makes it even sweeter.`,`This one's for ${W.city}. Every single person in that building earned this.`,...QB.champGM].filter(Boolean))],
        ...(mvp?[[fname(mvp.p),`${mvp.p.pos}, ${cn(W)}`,qpick(r,[mvpDbl?`The MVP trophy is great. This is the one I actually wanted.`:'',g.ot?`In overtime, nobody blinked. We knew we were walking out with that trophy.`:'',`I dreamed about this as a kid. Doing it for ${W.city} feels better than the dream.`,`We left everything out there against ${cn(L)}. Every last thing.`,...QB.champMVP].filter(Boolean))]]:[]),
        [coachN(L),`${cn(L)} general manager`,qpick(r,[`Credit to ${cn(W)}. They made the plays when the trophy was on the line.`,`Getting this close and coming up short hurts worse than anything in football.`,`I'm proud of this locker room, even if it doesn't feel like much consolation tonight.`,...QB.poLoss])]],

      facts:[['Final',sc],['Game MVP',mvp?mvp.p.l:'—'],['Fan vote',fvW!=null?`${fvW}% picked ${W.abbr}`:'—']],gid:g.id,pid:mvp?mvp.p.id:null,tids:[W.id],act:'game',v:g.id});
    return;}
  if(g.conf!=null)add(poStory(g,W,L,sc,hero,heroL,fvW,b,r));
  // upset by fan vote
  if(fvW!=null&&fvW<=33&&g.conf==null)add(upsetStory(g,W,L,fvW,sc,hero,heroL,b));
  // comeback
  if(g.cb>=14)add(comebackStory(g,W,L,sc,tw,tl,wq,lq,b));
  // big individual days
  [...tw,...tl].forEach(({p,o})=>{const z=k=>o[k]||0,tm=T(p.tid??W.id),won=tw.some(x=>x.p===p),op=won?L:W;
    let s=0,what='',k='';
    if(z('pY')>=400||z('pT')>=5){s=32+(z('pY')-380)/10+z('pT')*2;what=`throws for ${z('pY')} yards${z('pT')>=3?` and ${z('pT')} touchdowns`:''}`;k='pY';}
    else if(z('rY')>=170||z('rT')>=4){s=32+(z('rY')-150)/6+z('rT')*3;what=`runs for ${z('rY')} yards${z('rT')>=2?` and ${z('rT')} touchdowns`:''}`;k='rY';}
    else if(z('cY')>=170||z('cT')>=3){s=30+(z('cY')-150)/6+z('cT')*3;what=`goes for ${z('cY')} receiving yards${z('cT')>=2?` and ${z('cT')} scores`:''}`;k='cY';}
    else if(z('sk')>=3.5||z('dI')>=3){s=32+z('sk')*3+z('dI')*3;what=z('sk')>=3.5?`racks up ${z('sk')} sacks`:`picks off ${z('dI')} passes`;k=z('sk')>=3.5?'sk':'dI';}
    if(!s)return;add(perfStory(g,p,o,k,what,won,tm,op,sc,s));});
}

/* ---------- Wire context engine: true, checkable facts that give every story depth ---------- */
const wxT=ab=>G.teams.find(t=>t.abbr===ab)||null;
const wxNum=v=>Math.round(v).toLocaleString();
/* team results this regular season, oldest first, up to and including the most recent played week */
/* while a story is drawn, its modules only see the weeks that had been played when it was written */
let WX_CAP=null;
function wxRec(t){if(WX_CAP==null)return {w:t.w,l:t.l,pf:t.pf,pa:t.pa};const R=wxRes(t.id);return {w:R.filter(x=>x.w).length,l:R.filter(x=>!x.w).length,pf:R.reduce((a,x)=>a+x.pf,0),pa:R.reduce((a,x)=>a+x.pa,0)};}
function wxRes(tid){const out=[];for(let i=0;i<G.sched.length;i++){if(WX_CAP!=null&&i>=WX_CAP)break;const g=G.sched[i]&&G.sched[i].find(x=>x.h===tid||x.a===tid);if(!g||!g.played)continue;const w=(g.hs>g.as?g.h:g.a)===tid;out.push({g,w,wk:i+1,opp:g.h===tid?g.a:g.h,pf:g.h===tid?g.hs:g.as,pa:g.h===tid?g.as:g.hs});}return out;}
/* every regular-season meeting between two teams (division rivals play twice), oldest first, from a's side */
function wxMeets(a,b){return wxRes(a).filter(x=>x.opp===b);}
const wxSc=m=>`${Math.max(m.pf,m.pa)}–${Math.min(m.pf,m.pa)}`;
/* how the season series went, from a's side: {n, aw, bw, sweep:team id|null} */
function wxSeries(a,b){const M=wxMeets(a,b),aw=M.filter(m=>m.w).length;return {M,n:M.length,aw,bw:M.length-aw,sweep:M.length>1?(aw===M.length?a:aw===0?b:null):null};}
/* the short note under a matchup bar: one game reads "Week 4: BAL won 19–13", a series gets two lines */
function wxMeetNote(h,a){const S=wxSeries(h,a);if(!S.n)return 'First meeting this season';const ab=m=>m.w?T(h).abbr:T(a).abbr;
  if(S.n===1)return `Week ${S.M[0].wk}: ${ab(S.M[0])} won ${wxSc(S.M[0])}`;
  const top=S.sweep!=null?`${T(S.sweep).abbr} won ${S.n===2?'both':`all ${S.n}`}`:S.aw===S.bw?`Split ${S.aw}–${S.bw}`:`${T(S.aw>S.bw?h:a).abbr} won ${Math.max(S.aw,S.bw)} of ${S.n}`;
  return top+'\n'+S.M.map(m=>S.sweep!=null?wxSc(m):`${ab(m)} ${wxSc(m)}`).join(' · ');}
/* the same thing as a sentence fragment, e.g. "Baltimore won both meetings (19–13 in Week 4, 24–17 in Week 11)" */
function wxMeetLine(h,a){const S=wxSeries(h,a);if(!S.n)return '';const nm=m=>cn(T(m.w?h:a)),lst=S.M.map(m=>`${S.sweep!=null?'':T(m.w?h:a).abbr+' '}${wxSc(m)} in Week ${m.wk}`).join(', ');
  if(S.n===1)return `${nm(S.M[0])} won ${wxSc(S.M[0])} when they met in Week ${S.M[0].wk}`;
  if(S.sweep!=null)return `${cn(T(S.sweep))} won ${S.n===2?'both':`all ${NUMW[S.n]||S.n}`} regular-season meetings (${lst})`;
  return S.aw===S.bw?`the two split their regular-season meetings (${lst})`:`${cn(T(S.aw>S.bw?h:a))} took ${Math.max(S.aw,S.bw)} of ${S.n} regular-season meetings (${lst})`;}
/* streak before a given game (exclusive) */
function wxRunBefore(tid,gid){const L=wxRes(tid);const i=L.findIndex(x=>x.g.id===gid);const S=(i<0?L:L.slice(0,i));let k=null,n=0;for(let j=S.length-1;j>=0;j--){if(k===null){k=S[j].w;n=1;}else if(S[j].w===k)n++;else break;}return k===null?null:{w:k,n};}
function wxRun(tid){const L=wxRes(tid);let k=null,n=0;for(let j=L.length-1;j>=0;j--){if(k===null){k=L[j].w;n=1;}else if(L[j].w===k)n++;else break;}return k===null?null:{w:k,n};}
function wxConf(t){return seedOrder(t.conf);}
const wxConfRank=t=>wxConf(t).indexOf(t)+1;
function wxPtsRank(t,def){const gp=x=>Math.max(1,x.w+x.l),L=G.teams.slice().sort((a,b)=>def?a.pa/gp(a)-b.pa/gp(b):b.pf/gp(b)-a.pf/gp(a));return L.indexOf(t)+1;}
function wxLastTitle(t){const h=(t.hist||[]).filter(x=>x.res==='Won Cup');return h.length?h[h.length-1].y:null;}
function wxLastPO(t){const h=(t.hist||[]).filter(x=>x.seed>0);return h.length?h[h.length-1].y:null;}
const wxLastSeason=t=>(t.hist||[]).slice(-1)[0]||null;
function wxCoachRec(t){const y0=t.coach.y0;let w=t.w,l=t.l,po=0;(t.hist||[]).filter(h=>h.y>=y0).forEach(h=>{w+=h.w;l+=h.l;if(h.seed>0)po++;});return {w,l,po,yrs:(t.hist||[]).filter(h=>h.y>=y0).length};}
/* a player's game log this season from box scores */
function wxLog(pid){const out=[];G.sched.forEach((wk,i)=>wk.forEach(g=>{if(!g.played||!g.box||(WX_CAP!=null&&i>=WX_CAP))return;const e=g.box.find(b=>b[0]===pid);if(e)out.push({g,o:e[2],wk:i+1});}));
  if(G.po&&WX_CAP==null)G.po.rounds.forEach((r,ri)=>r.forEach(g=>{if(!g.played||!g.box)return;const e=g.box.find(b=>b[0]===pid);if(e)out.push({g,o:e[2],wk:100+ri});}));return out;}
/* best single-game marks in the league this season for a stat */
function wxSeasonBest(k){const v=[];const scan=g=>{if(g.played&&g.box)g.box.forEach(b=>{if(b[2][k])v.push({v:b[2][k],pid:b[0],gid:g.id});});};G.sched.forEach(wk=>wk.forEach(scan));if(G.po)G.po.rounds.flat().forEach(scan);return v.sort((a,b)=>b.v-a.v);}
/* teams a player has played for before his current one (most recent first), with seasons there */
function wxPast(p,all){const m=new Map();(p.hist||[]).forEach(h=>{(h.tm&&h.tm!=='MUL'?h.tm.split('/'):[h.t]).forEach(ab=>{const t=wxT(ab);if(t)m.set(t.id,{t,n:(m.get(t.id)||{n:0}).n+1,last:h.y});});});
  (p.stm||[]).forEach(id=>{if(G.teams[id]&&!m.has(id))m.set(id,{t:T(id),n:0,last:G.year});});
  return [...m.values()].filter(x=>all||x.t.id!==p.tid).sort((a,b)=>b.last-a.last);}
const wxDrafted=p=>p.org&&p.org.t==='d'&&G.teams[p.org.tid]?{t:T(p.org.tid),rd:p.org.rd,pk:p.org.pk,y:p.org.y}:null;
function wxSeasons(p){return (p.hist||[]).length+(G.phase==='regular'&&p.s&&p.s.gp?1:0);}
function wxAwards(p){const a=(p.aw||[]).filter(x=>x.y<G.year||G.phase!=='regular');const c={};a.forEach(x=>c[x.k]=(c[x.k]||0)+1);return c;}
function wxTitle(p){const c=wxAwards(p);if(c.mvp)return c.mvp>1?`${nWord(c.mvp)}-time MVP`:'former MVP';if(c.opoy)return 'former Offensive Player of the Year';if(c.dpoy)return 'former Defensive Player of the Year';if(c.roy&&wxSeasons(p)<=4)return 'former Rookie of the Year';return '';}
/* choose facts: score + seeded jitter, keep the best n, preserve their priority order */
const wxDek=(t,he,they)=>{t=(t||'').replace(/^It wasted a big day from /,'Wasted in defeat: a big day from ').replace(/^It also /,'It ').replace(/^And (\w)/,(m,c)=>c.toUpperCase()).replace(/^Remarkably, i/,'I');if(he)t=t.replace(/^He /,he+' ').replace(/^His /,possN(he)+' ');if(they)t=t.replace(/^They have /,they+' ').replace(/^The offense /,'The '+they.split(' ').pop()+' offense ').replace(/^The defense /,'The '+they.split(' ').pop()+' defense ');return t;};
/* the section a picked fact belongs to: wxPick returns text, tagF(F) turns it back into [tag,text] */
/* wxPick returns bare sentences: tagF(F,d) gives each one back the section its fact was filed under (d when it has none) */
const tagF=(F,d)=>t=>[((F||[]).find(f=>f&&f.t===t)||{}).g||d||'',t];
function wxPick(r,facts,n){return facts.filter(f=>f&&f.t).map(f=>({...f,z:f.s+r()*12})).sort((a,b)=>b.z-a.z).slice(0,n).map(f=>f.t);}
const WX_LAB={pY:'passing yards',rY:'rushing yards',cY:'receiving yards',sk:'sacks',dI:'interceptions'};
const WX_THR={pY:300,rY:100,cY:100,sk:2,dI:2};
const WX_UNIT={pY:'300-yard passing',rY:'100-yard rushing',cY:'100-yard receiving',sk:'multi-sack',dI:'multi-interception'};
/* ---- deep world-awareness helpers: live injuries, backup QBs, division stakes, play highlights, roster/cap pulse ---- */
function wxMissing(tid){
  const ros=roster(tid),qbs=ros.filter(p=>p.pos==='QB').sort((a,b)=>b.ovr-a.ovr),qb1=qbs[0];
  return ros.filter(p=>out(p)&&(p===qb1||p.ovr>=82)).sort((a,b)=>(b===qb1?100:0)-(a===qb1?100:0)||b.ovr-a.ovr);
}
function wxMissingQB(tid){const qbs=roster(tid).filter(p=>p.pos==='QB').sort((a,b)=>b.ovr-a.ovr);return qbs[0]&&out(qbs[0])?qbs[0]:null;}
function wxBackupQBIn(g,tid){
  if(!g||!g.box)return null;const sd=g.h===tid?1:0,pm=new Map(G.players.map(p=>[p.id,p]));
  const played=g.box.filter(b=>b[1]===sd).map(b=>({p:pm.get(b[0]),o:b[2]})).filter(x=>x.p&&x.p.pos==='QB'&&(x.o.att||0)>=8).sort((a,b)=>(b.o.att||0)-(a.o.att||0))[0];
  if(!played)return null;
  const qbs=roster(tid).filter(p=>p.pos==='QB').sort((a,b)=>b.ovr-a.ovr),top=qbs[0];
  if(!top||top.id===played.p.id)return null;
  if(top.ovr>=played.p.ovr+4&&out(top))return {bk:played.p,st:top,o:played.o};
  return null;
}
function wxDivStand(t){
  const L=G.teams.filter(q=>q.conf===t.conf&&q.div===t.div).sort((a,b)=>pct(b)-pct(a)||(b.pf-b.pa)-(a.pf-a.pa));
  const rk=L.indexOf(t)+1,lead=L[0],gb=lead&&lead!==t?((lead.w-t.w)+(t.l-lead.l))/2:0;
  return {list:L,rk,lead,gb,second:L[1]||null};
}
function wxDivCtx(W,L){
  const div=W.conf===L.conf&&W.div===L.div,S=wxSeries(W.id,L.id),stW=wxDivStand(W),stL=wxDivStand(L);
  const reg=G.phase==='regular';   /* standings and season series only move in the regular season */
  return {div,name:div?divName(W):'',S,wRk:stW.rk,lRk:stL.rk,tookLead:div&&reg&&stW.rk===1&&stL.rk<=2&&(W.w+W.l>=4),sweep:div&&reg&&S.n>=2&&S.sweep===W.id,split:div&&reg&&S.n>=2&&S.aw===1&&S.bw===1};
}
function wxNextOpp(tid){
  if(G.phase!=='regular'||!G.sched)return null;
  for(let i=Math.max(0,(G.week||0)+1);i<G.sched.length;i++){
    const g=(G.sched[i]||[]).find(x=>!x.played&&(x.h===tid||x.a===tid));
    if(g){const opp=T(g.h===tid?g.a:g.h);return {g,opp,home:g.h===tid,wk:i+1,div:opp.conf===T(tid).conf&&opp.div===T(tid).div};}
  }
  return null;
}
function wxPlayerPulse(p,tm){
  const mvpI=G.raceL&&G.raceL.y===G.year?G.raceL.ids.indexOf(p.id):-1;
  const tx=(G.tx||[]).slice().reverse().find(x=>x.y===G.year&&x.k==='trade'&&([...((x.ga&&x.ga.pl)||[]),...((x.gb&&x.gb.pl)||[])].some(q=>q.id===p.id)));
  const past=wxPast(p);
  const yrsHere=tm?(p.hist||[]).filter(h=>h.t===tm.abbr).length:0;
  return {mvpRk:mvpI>=0?mvpI+1:0,rookie:p.rk===G.year,tradedYr:!!tx,from:tx?(tx.a===p.tid?T(tx.b):T(tx.a)):(past[0]?past[0].t:null),
    contractYr:p.yrs<=1&&G.phase==='regular',missed:G.phase==='regular'&&(G.week||0)>=4&&(p.s.gp||0)<=(G.week||0)-2,
    yrsHere,face:yrsHere>=4&&p.ovr>=84};
}
function wxTeamPulse(t){
  const ros=roster(t.id),missing=wxMissing(t.id),badDeals=ros.filter(p=>p.salary>=8&&p.age>=27&&p.salary>askSalary(p)*1.22).sort((a,b)=>(b.salary-askSalary(b))-(a.salary-askSalary(a))).slice(0,2);
  const qb=ros.filter(p=>p.pos==='QB').sort((a,b)=>b.ovr-a.ovr)[0]||null;
  const core=ros.filter(p=>p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,3);
  const r1=(G.picks||[]).filter(pk=>pk.own===t.id&&pk.rd===1&&pk.y>=G.year&&pk.y<=G.year+1).length;
  const lp=wxLastPO(t),lt=wxLastTitle(t),room=capRoom(t.id),dead=deadCap(t.id);
  return {missing,badDeals,qb,core,r1,room,dead,drought:lp?G.year-lp:((t.hist||[]).length>=3?(t.hist||[]).length:0),titleWait:lt?G.year-lt:0,next:wxNextOpp(t.id)};
}
function wxGameHighlights(g,pid){
  const out={defTD:[],retTD:[],safety:[],bigTD:[],twoPt:[],missXP:0,clutch:null,pPlays:[]};
  if(!g||!g.log||!g.log.length)return out;
  const pm=new Map();(g.box||[]).forEach(([id,sd,o])=>{const p=anyP(id);if(p)pm.set(`${p.f[0]}. ${p.l}`,{p,sd});});
  const wS=g.w===g.h?1:0,lS=1-wS,pObj=pid!=null?anyP(pid):null,pTag=pObj?`${pObj.f[0]}. ${pObj.l}`:'';
  const N=s=>(pm.get(s)?fname(pm.get(s).p):s);
  let prevM=0;
  g.log.forEach(e=>{
    const txt=String(e.txt||''),t=txt.replace(/^.+? rolls out, /,'').replace(/^Under pressure, /,'');
    const mNow=e.sc?(e.sc[wS]-e.sc[lS]):0;
    let m,item=null;
    if((m=/^(.+?) intercepted by (.+?) — returned for a TOUCHDOWN/.exec(t))){item={k:'pick6',who:N(m[2]),vic:N(m[1]),q:e.q,c:e.c,tid:e.tid,str:`${possN(N(m[2]))} pick-six off ${N(m[1])}`};out.defTD.push(item);}
    else if((m=/scooped up by (.+?) and returned for a TOUCHDOWN/.exec(t))){item={k:'fumTD',who:N(m[1]),q:e.q,c:e.c,tid:e.tid,str:`${possN(N(m[1]))} fumble return for a touchdown`};out.defTD.push(item);}
    else if((m=/^(.+?) returns the (kickoff|punt|blocked punt) (\d+) yards for a TOUCHDOWN/.exec(t))){item={k:'retTD',who:N(m[1]),what:m[2],y:+m[3],q:e.q,c:e.c,tid:e.tid,str:`${possN(N(m[1]))} ${m[3]}-yard ${m[2]} return touchdown`};out.retTD.push(item);}
    else if(/— SAFETY/.test(t)){item={k:'safety',q:e.q,c:e.c,tid:e.tid,str:`a safety`};out.safety.push(item);}
    else if((m=/^(.+?) (?:deep )?pass complete to (.+?) for (\d+) yds? — TOUCHDOWN/.exec(t))){item={k:'pass',a:N(m[1]),b:N(m[2]),y:+m[3],q:e.q,c:e.c,tid:e.tid,str:`${possN(N(m[1]))} ${m[3]}-yard touchdown pass to ${N(m[2])}`};if(+m[3]>=40)out.bigTD.push(item);}
    else if((m=/^(.+?) (runs|keeps it|(?:shakes off the sack|escapes the rush) and scrambles) for (\d+) yds? — TOUCHDOWN/.exec(t))){item={k:'run',a:N(m[1]),y:+m[3],q:e.q,c:e.c,tid:e.tid,str:`${possN(N(m[1]))} ${m[3]}-yard touchdown run`};if(+m[3]>=35)out.bigTD.push(item);}
    else if((m=/^(.+?) (\d+)-yd field goal is GOOD/.exec(t))){item={k:'fg',a:N(m[1]),y:+m[2],q:e.q,c:e.c,tid:e.tid,str:`${possN(N(m[1]))} ${m[2]}-yard field goal`};}
    if(/Two-point try is GOOD/.test(txt))out.twoPt.push({good:1,q:e.q,tid:e.tid});
    if(/Two-point try fails/.test(txt))out.twoPt.push({good:0,q:e.q,tid:e.tid});
    if(/extra point is NO GOOD/.test(txt))out.missXP++;
    if(item&&mNow>0&&prevM<=0&&(e.q===4||(e.q===3&&e.c<=180)))out.clutch=item;
    if(item&&pTag&&txt.includes(pTag))out.pPlays.push(item);
    prevM=mNow;
  });
  out.bigTD.sort((a,b)=>(b.y||0)-(a.y||0));
  return out;
}
function wxPassedLegend(p,k,was,now){
  const cands=[];
  G.players.forEach(q=>{if(q.id===p.id)return;const v=careerOf(q,k);if(v>was&&v<=now)cands.push({n:fname(q),v,ret:!!q.ret,pos:q.pos});});
  (G.legends||[]).forEach(l=>{if(l.pid===p.id)return;const v=(l.car&&l.car[k])||0;if(v>was&&v<=now)cands.push({n:l.n,v,ret:true,pos:l.pos});});
  return cands.sort((a,b)=>b.v-a.v)[0]||null;
}
function wxSuitors(p,excludeTid,n){
  const ask=askSalary(p);
  return G.teams.filter(t=>t.id!==excludeTid).map(t=>{
    const at=roster(t.id).filter(q=>q.pos===p.pos).sort((a,b)=>b.ovr-a.ovr),stn=POS[p.pos].start,low=at.length>=stn?at[stn-1]:null;
    const room=capRoom(t.id),gain=low?p.ovr-low.ovr:18,m=(()=>{try{return aiTradeMode(t.id);}catch(e){return '';}})();
    const sc=Math.min(gain,16)*1.4+(m==='contend'?14:m==='rebuild'?-8:0)+(room>=ask*.85?8:-18)+pct(t)*20;
    return {t,low,room,gain,sc};
  }).filter(x=>x.gain>=2&&x.room>=Math.max(2,ask*.6)).sort((a,b)=>b.sc-a.sc).slice(0,n||3);
}


/* ---------- Big day ---------- */
function perfStory(g,p,o,k,what,won,tm,op,sc,s0){
  const r=seeded(g.id*31+p.id),z=x=>o[x]||0,v=z(k),lab=WX_LAB[k],tot=p.s[k]||0,rk=seasonRank(p,k),L=p.l;
  const log=wxLog(p.id).filter(x=>x.g.id!==g.id&&x.wk<100),prevHi=log.reduce((m,x)=>Math.max(m,x.o[k]||0),0),nThr=log.filter(x=>(x.o[k]||0)>=WX_THR[k]).length;
  const best=wxSeasonBest(k),bi=best.findIndex(x=>x.gid===g.id&&x.pid===p.id),past=wxPast(p),dr=wxDrafted(p),vsOld=past.find(x=>x.t.id===op.id),drOld=dr&&dr.t.id===op.id&&dr.t.id!==p.tid;
  const last=(p.hist||[]).slice(-1)[0],lastV=last&&last.s?last.s[k]||0:0,gp=p.s.gp||0,pace=G.phase==='regular'&&gp>=3?tot/gp*G.sched.length:0;
  const recL=(G.rec&&G.rec.game&&G.rec.game[k])||[],recI=recL.findIndex(x=>x.v<=v),title=wxTitle(p),rookie=p.rk===G.year,isOff=['pY','rY','cY'].includes(k);
  const dRank=isOff?wxPtsRank(op,true):wxPtsRank(op,false),moved=(p.stm||[]).length>1&&p.stm[p.stm.length-1]===p.tid?T(p.stm[p.stm.length-2]):null;
  const pulse=wxPlayerPulse(p,tm),hiG=wxGameHighlights(g,p.id),bkQ=wxBackupQBIn(g,tm.id),isBk=bkQ&&bkQ.bk.id===p.id,dv=wxDivCtx(tm,op);
  const sigPlay=hiG.pPlays.slice().sort((a,b)=>((b.q>=3?100:0)+(b.y||0)+(b.k==='pick6'||b.k==='fumTD'?80:0))-((a.q>=3?100:0)+(a.y||0)+(a.k==='pick6'||a.k==='fumTD'?80:0)))[0]||null;
  const F=[];
  if(isBk)F.push({s:44,g:'game',t:pickS(r,[`And he was only starting because ${fname(bkQ.st)} is out. Filling in as the backup, ${L} played like a franchise quarterback.`,`With ${fname(bkQ.st)} sidelined, ${cn(tm)} turned to backup ${fname(p)} — and got a career afternoon.`])});
  if(drOld)F.push({s:40,g:'game',t:pickS(r,[`It came against ${cn(op)}, the team that drafted him in the ${ordW(dr.rd)} round in ${dr.y}.`,`The opponent made it personal: ${cn(op)} picked him ${ordW(dr.pk)} overall in ${dr.y} before moving on from him.`,`${cn(op)} drafted ${L} in ${dr.y}. On this day, they found out what they gave up.`])});
  else if(vsOld)F.push({s:38,g:'game',t:pickS(r,[`He spent ${vsOld.n?`${nWord(vsOld.n)} season${vsOld.n===1?'':'s'}`:'part of this season'} in ${op.city}, and this was his first real chance to remind them.`,`It came against ${cn(op)}, his former team${vsOld.n?`, where he played ${nWord(vsOld.n)} season${vsOld.n===1?'':'s'}`:''}.`,`Revenge game? ${L} played for ${cn(op)}${vsOld.n?` for ${nWord(vsOld.n)} season${vsOld.n===1?'':'s'}`:' earlier this year'}. Draw your own conclusions.`])});
  /* only a play worth the name: a long gain or a defensive score, not a 4-yard plunge in a decided game */
  if(sigPlay&&sigPlay.str&&((sigPlay.y||0)>=20||/pick6|fumTD/.test(sigPlay.k||''))){const ps=sigPlay.str.split(fname(p)).join(L);F.push({s:32,g:'game',t:sigPlay.q>=3&&won&&Math.abs(g.hs-g.as)<=10?lpick(r,[`The signature moment: ${ps} in the ${PW_Q[Math.min(4,sigPlay.q)]}.`,`The play everyone will replay: ${ps} in the ${PW_Q[Math.min(4,sigPlay.q)]}.`]):lpick(r,[`The highlight was ${ps}.`,`His longest moment: ${ps}.`])});}
  if(pulse.mvpRk&&pulse.mvpRk<=5&&won)F.push({s:29,t:pulse.mvpRk===1?`Already the Wire's MVP frontrunner, ${L} just widened the gap.`:`Ranked ${ordW(pulse.mvpRk)} on the latest MVP ladder, ${L} just made a loud case to climb higher.`});
  if(dv.div&&won&&G.phase==='regular')F.push({s:24,g:'mean',t:dv.tookLead?`Doing it against ${aOf(dv.name)} ${dv.name} rival puts ${cn(tm)} atop the division at ${recStr(tm)}.`:dv.sweep?`It also completed a regular-season sweep of ${dv.name} rival ${cn(op)}.`:lpick(r,[`It came against ${dv.name} rival ${cn(op)}, and ${cn(tm)} ${vb(tm,'moves','move')} to ${recStr(tm)}.`,`The win over ${cn(op)} counts in the ${dv.name} race, where ${cn(tm)} now ${vb(tm,'sits','sit')} at ${recStr(tm)}.`])});
  const early=G.phase==='regular'&&G.week<4,sbest=bi===0&&!early,hv={pY:'passing',rY:'rushing',cY:'receiving',sk:'pass-rushing',dI:'ball-hawking'}[k];
  if(bi>0&&bi<3&&!early)F.push({s:18,t:`Only ${bi===1?'one other performance':'two other performances'} this season ${bi===1?'has':'have'} topped it.`});
  if(recI>=0&&recI<5&&recL.length>=5&&!(lgAge()<1&&recI===0))F.push({s:45,t:recI===0?`It is the most ${lab} anyone has recorded in a single game ${histP()}.`:lgAge()>=3?pickS(r,[`It ranks ${ordW(recI+1)} on the league's all-time single-game list for ${lab}.`,`Only ${nWord(recI)} game${recI===1?'':'s'} ${histP()} ${recI===1?'has':'have'} produced more ${lab}.`]):pickS(r,[`Only ${nWord(recI)} game${recI===1?'':'s'} ${histP()} ${recI===1?'has':'have'} produced more ${lab}.`,`That is the ${ordW(recI+1)}-most ${lab} in a game ${histP()}.`])});
  if(log.length>=2){if(v>prevHi&&prevHi>0)F.push({s:16,t:pickS(r,[`His previous high this season was ${wxNum(prevHi)}.`,`He had not topped ${wxNum(prevHi)} in any game before this one.`,`His best game before this one had produced ${wxNum(prevHi)}.`])});
    else if(prevHi>=v)F.push({s:8,t:`Remarkably, it is not even his best game of the year: he put up ${wxNum(prevHi)} earlier.`});}
  const hit=v>=WX_THR[k];
  if(nThr>=1&&hit)F.push({s:14+nThr*2,t:nThr+1>=10?`It is his ${ordW(nThr+1)} ${WX_UNIT[k]} game of the season.`:pickS(r,[`It is his ${ordW(nThr+1)} ${WX_UNIT[k]} game of the season.`,`That makes ${nWord(nThr+1)} ${WX_UNIT[k]} games for him this year.`])});
  else if(nThr>=1)F.push({s:10,t:`He already has ${nWord(nThr)} ${WX_UNIT[k]} game${nThr===1?'':'s'} this season.`});
  else if(log.length>=4&&hit)F.push({s:12,t:`It is his first ${WX_UNIT[k]} game of the season, after ${nWord(log.length)} quieter weeks.`});
  if(early){}else if(pace&&rk&&rk<=3)F.push({s:20,t:pickS(r,[`He is on pace for ${wxNum(pace)} ${lab}, ${rk===1?'which leads the league':`${ordW(rk)} in the league`}.`,`At this rate he finishes with about ${wxNum(pace)} ${lab}. ${rk===1?'No one has more right now.':`Only ${nWord(rk-1)} ${rk===2?'player has':'players have'} more right now.`}`])});
  else F.push({s:9,t:`He now has ${wxNum(tot)} ${lab} this season, ${rk===1?'tops in the league':`${ordW(rk)} in the league`}.`});
  if(lastV>0&&tot>lastV&&gp<G.sched.length)F.push({s:22,t:pickS(r,[`He had ${wxNum(lastV)} ${lastV===1?lab.replace(/s$/,''):lab} all of last season. He already has ${wxNum(tot)}.`,`He has already passed last season's total of ${wxNum(lastV)}.`])});
  if(isOff&&dRank<=6)F.push({s:17,g:'game',t:`And he did it against the league's ${ordW(dRank)}-ranked scoring defense.`});
  if(!isOff&&dRank<=6)F.push({s:17,g:'game',t:`${cn(op)} came in with the league's ${ordW(dRank)}-ranked scoring offense.`});
  if(moved)F.push({s:26,t:pickS(r,[`He started the season in ${moved.city}. ${tm.city} is glad it made the move.`,`${cn(tm)} added him from ${cn(moved)} during the season, and days like this are why.`])});
  if(p.yrs<=1&&p.tid!==G.user&&G.phase==='regular')F.push({s:15,t:pickS(r,[`He is in the last year of his contract, and every game like this raises his price.`,`It is a contract year. His agent noticed.`])});
  if(rookie)F.push({s:20,t:dr?`Not bad for a rookie taken ${ordW(dr.pk)} overall${dr.t.id!==p.tid?` by ${cn(dr.t)}`:''}.`:`He went undrafted. Thirty-two teams passed on him.`});
  else if(p.age>=32)F.push({s:13,t:lpick(r,[`He is ${p.age}. Somebody forgot to tell him.`,`At ${p.age}, he is supposed to be slowing down.`,`Not bad for a ${p.age}-year-old.`,`Age is just a number this week: he is ${p.age}.`,`He turns ${p.age+1} next year and shows no signs of fading.`])});
  if(title)F.push({s:10,t:`The ${title} keeps adding to his résumé.`});
  if((p.sd||0)>=3)F.push({s:9,t:`His rating has climbed ${p.sd} points since the season opener.`});
  if(sbest)F.unshift({s:99,t:pickS(r,[`No one in the league has had a bigger ${hv} day this season.`,`It is the best single-game ${lab} total anywhere in the league this year.`,`That tops every other ${lab} performance in the league this season.`])});
  const facts=wxPick(r,F,sbest?5:4).slice(sbest?1:0),did=what.replace(/^throws/,'threw').replace(/^runs/,'ran').replace(/^goes/,'went').replace(/^racks up/,'racked up').replace(/^picks off/,'picked off');
  const lead=pickS(r,[`${fname(p)} ${did} as ${cn(tm)} ${won?`beat ${cn(op)} ${sc}`:`fell to ${cn(op)} ${sc}`}.`,`${won?'In':'Even in'} ${aOf(sc)} ${sc} ${won?'win over':'loss to'} ${cn(op)}, ${fname(p)} ${did}.`,`${cn(tm)} ${won?'won':'lost'} ${sc}${won?', and':', but'} the story was ${fname(p)}, who ${did}.`]);
  const head=isBk?pickS(r,[`Backup ${fname(p)} ${what} as ${cn(tm)} ${won?vb(tm,'tops','top'):vb(tm,'falls to','fall to')} ${cn(op)}`,`Next man up: ${fname(p)} ${what} against ${cn(op)}`])
    :drOld||vsOld?pickS(r,[`${fname(p)} torches his old team`,`${L} ${what.split(' ').slice(0,4).join(' ')} against the team that let him go`,`Payback: ${fname(p)} ${what} against ${cn(op)}`])
    :sbest?pickS(r,[`${fname(p)} posts the league's best ${hv} day of the year`,`Season high: ${fname(p)} ${what}`,`Nobody has done it better this year: ${fname(p)} ${what}`])
    :pickS(r,[`${fname(p)} ${what} ${won?'in win over':'despite loss to'} ${cn(op)}`,`${L} ${what} as ${cn(tm)} ${won?vb(tm,'tops','top'):vb(tm,'falls to','fall to')} ${cn(op)}`]);
  const dk=wxDek(facts[0],L),tale=gameTale(g,r,{noLead:1,hero:null}).join(' ').split(/(?<=\.)\s+/).filter(x=>x&&!x.includes(fname(p))&&!x.includes(L)).slice(0,2).join(' ');
  const pQuote=drOld||vsOld?qpick(r,[`I'd be lying if I said beating ${cn(op)} didn't mean a little more.`,`No hard feelings toward ${op.city}. I just wanted them to see what they let walk.`,`Business is business. But yeah, I had ${cn(op)} circled.`,...QB.perfRevenge])
    :isBk?qpick(r,[`You prepare every week like you're the starter. ${bkQ.st.l} was in my ear on the sideline the whole game.`,`I'm just holding the fort until ${bkQ.st.l} gets back, and trying to win football games.`,...QB.perfWin])
    :won?qpick(r,[dv.div?`Beating ${cn(op)} always hits different. Our locker room lives for ${dv.name} games.`:'',pulse.mvpRk&&pulse.mvpRk<=5?`I don't look at the MVP talk. I just wanted to walk out of here with a win over ${cn(op)}.`:'',`We saw something on ${cn(op)} film all week, and they kept giving it to us.`,`The guys up front made it easy against ${cn(op)}. I just did my job.`,...QB.perfWin].filter(Boolean))
    :qpick(r,[`You can throw those numbers in the trash. We lost to ${cn(op)}.`,G.phase==='playoffs'?`I'd trade every yard on that stat sheet to still be playing next week.`:`I'd trade every yard on that stat sheet to walk out of here ${tm.w+1}–${Math.max(0,tm.l-1)}.`,...QB.perfLoss]);
  return {k:'perf',tag:'Big day',s:s0+(p.tid===G.user?10:0)+(drOld||vsOld?8:0)+(isBk?10:0)+(pulse.mvpRk&&pulse.mvpRk<=3?5:0),h:head,dek:dk||(won?pickS(r,[`${cn(tm)} needed every bit of it: ${sc} over ${cn(op)}.`,`The kind of day that wins games by itself.`,`${cn(op)} had no answer for him.`]):pickS(r,[`It came in ${aOf(sc)} ${sc} loss, which is the part he will remember.`,`${cn(op)} won anyway, ${sc}.`])),
    body:[['lead',lead],['game',tale],...facts.slice(dk?1:0).map(tagF(F,'season')),
      ['mean',won||!dk?'':G.phase==='playoffs'?lpick(r,[`It was not enough. ${possT(tm)} season is over.`,`It came in a loss that ends ${possT(tm)} season.`,`The rest of the team could not match it, and ${possT(tm)} season ends here.`]):lpick(r,[`It was not enough. ${cn(tm)} ${vb(tm,'drops','drop')} to ${recStr(tm)}.`,`${cn(tm)} still lost, and ${vb(tm,'falls','fall')} to ${recStr(tm)}.`,`It came in a loss, though. ${cn(tm)} ${vb(tm,'is','are')} ${recStr(tm)}.`,`All of it came in a defeat that leaves ${cn(tm)} at ${recStr(tm)}.`,`The scoreboard did not cooperate. ${cn(tm)} ${vb(tm,'is','are')} now ${recStr(tm)}.`,`The rest of the team could not match it, and ${cn(tm)} ${vb(tm,'slips','slip')} to ${recStr(tm)}.`])]],
    quotes:[[fname(p),`${p.pos}, ${cn(tm)}`,pQuote,'game'],...(won&&r()<.55?[[coachN(tm),`${cn(tm)} general manager`,qpick(r,[`${L} took over the game against ${cn(op)}. There's no scheme for what he did today.`,`When ${L} gets in that rhythm, you just stay out of his way and let him cook.`,`Days like this are why we built around ${L}.`]),'season']]:[])],

    facts:[['Line',perfLine(o,p.pos)],[`Season ${lab}`,wxNum(tot)],['League rank',ordn(rk)]],gid:g.id,pid:p.id,act:'player',v:p.id};
}

/* ---------- Upset ---------- */
/* how a regular-season game actually went, in sentences: the same writer the playoff recaps use */
function gameTale(g,r,opt){const W=T(g.w),L=T(g.l),side=g.w===g.h?1:0;try{return pwWrite({g,W,L,m:Math.abs(g.hs-g.as),sW:0,sL:0,road:g.w===g.a,hero:(topOf(g,side)||[])[0]||null,lh:(topOf(g,1-side)||[])[0]||null,...(opt||{})},undefined,[],r,true).filter(Boolean);}catch(e){console.error(e);return [];}}
function upsetStory(g,W,L,fvW,sc,hero,heroL,b){
  const r=seeded(g.id*41+3),pp=G.prevPower||{},wr=pp[W.id],lr=pp[L.id],ow=Math.round(teamRatings(W.id).ovr),ol=Math.round(teamRatings(L.id).ovr);
  const lRun=wxRunBefore(L.id,g.id),wRun=wxRunBefore(W.id,g.id),firstLoss=L.l===1&&L.w>=3;
  const late=G.phase==='regular'&&G.week>=9,lc=wxConfRank(L),wc=wxConfRank(W);
  const bkW=wxBackupQBIn(g,W.id),missL=wxMissing(L.id).filter(p=>!(g.box||[]).some(b=>b[0]===p.id)),dv=wxDivCtx(W,L),hiG=wxGameHighlights(g);   /* hurt in this game is not 'without him' */
  const F=[];
  if(bkW)F.push({s:42,g:'game',t:pickS(r,[`Even more improbable: ${cn(W)} did it with backup quarterback ${fname(bkW.bk)} starting in place of injured ${fname(bkW.st)}.`,`${cn(W)} pulled it off without starting quarterback ${fname(bkW.st)}, riding backup ${fname(bkW.bk)} to the stunner.`])});
  if(firstLoss)F.push({s:40,k:'run',t:pickS(r,[`It is the first loss of the season for ${cn(L)}, which had started ${L.w}–0.`,`${cn(L)} had not lost all year. That is over.`])});
  else if(lRun&&lRun.w&&lRun.n>=3)F.push({s:30,k:'run',t:`It snaps ${aOf(nWord(lRun.n))} ${nWord(lRun.n)}-game winning streak for ${cn(L)}.`});
  if(dv.div)F.push({s:28,t:dv.tookLead?`The ${dv.name} upset puts ${cn(W)} in first place in the division at ${recStr(W)}.`:dv.split?`It evens their ${dv.name} series after ${cn(L)} won the first meeting.`:`It was ${aOf(dv.name)} ${dv.name} game, and ${cn(W)} ${vb(W,'improves','improve')} to ${recStr(W)}.`});
  if(hiG.defTD.length&&hiG.defTD[0].tid===W.id)F.push({s:26,g:'game',t:`${cap1(hiG.defTD[0].str)} flipped the game and gave the underdog belief.`});
  else if(hiG.retTD.length&&hiG.retTD[0].tid===W.id)F.push({s:26,g:'game',t:`Special teams blew it open: ${hiG.retTD[0].str}.`});
  if(wRun&&!wRun.w&&wRun.n>=3)F.push({s:28,t:`It also ends ${aOf(nWord(wRun.n))} ${nWord(wRun.n)}-game skid for ${cn(W)}, ${G.week-wRun.n>0?`which had not won since Week ${G.week-wRun.n}`:'which had not won all season'}.`});
  if(missL.length)F.push({s:20,g:'game',t:`${cn(L)} felt the absence of ${posW(missL[0].pos)} ${fname(missL[0])}, though nobody in ${L.city} will accept that as an excuse.`});
  if(wr&&lr&&wr-lr>=8)F.push({s:22,g:'odds',t:`${cn(W)} came in ${ordW(wr)} in the power rankings. ${cn(L)} ${vb(L,'was','were')} ${ordW(lr)}.`});
  if(ol-ow>=4&&!(wr&&lr&&wr-lr>=8))F.push({s:16,g:'odds',t:`On paper it was a mismatch: ${cn(L)} ${tv(cn(L),'carries')} ${aOf(ol)} ${ol} team rating to ${possT(W)} ${ow}.`});
  if(late&&lc===1)F.push({s:18,t:`${cn(L)} ${vb(L,'is','are')} still first in the ${CONF_S[L.conf]} ${G.sched.length-G.week-1>0?`with ${numW(G.sched.length-G.week-1)} week${G.sched.length-G.week-1===1?'':'s'} left`:'as the regular season ends'}, but the margin for error is gone.`});
  else if(late&&lc<=7)F.push({s:18,t:`The loss leaves ${cn(L)} ${ordW(lc)} in the ${CONF_S[L.conf]} ${G.sched.length-G.week-1>0?`with ${numW(G.sched.length-G.week-1)} week${G.sched.length-G.week-1===1?'':'s'} left`:'as the regular season ends'}.`});
  else if(late&&wc<=8)F.push({s:16,t:`For ${cn(W)}, it is more than a moral victory: the win moves them to ${ordW(wc)} in the ${CONF_S[W.conf]}.`});
  if(heat(L)>.35)F.push({s:22,t:`It will not help ${coachN(L)}, whose job was already in question.`});
  /* the headline already tells the streak or the first loss, so the dek and body move on to something new */
  const hRun=!bkW&&(firstLoss||lRun&&lRun.w&&lRun.n>=3),facts=wxPick(r,hRun?F.filter(f=>f.k!=='run'):F,4);
  const head=bkW?pickS(r,[`Backup ${bkW.bk.l} leads ${cn(W)} to stunner over ${cn(L)}`,`${cn(W)} ${vb(W,'shocks','shock')} ${cn(L)} with backup QB ${fname(bkW.bk)}`])
    :firstLoss?pickS(r,[`${cn(W)} ${vb(W,'hands','hand')} ${cn(L)} its first loss`,`Perfect no more: ${cn(L)} ${vb(L,'falls','fall')} to ${cn(W)}`])
    :lRun&&lRun.w&&lRun.n>=3?pickS(r,[`${cn(W)} ${vb(W,'ends','end')} ${cn(L)} win streak at ${nWord(lRun.n)}`,`${cn(W)} ${vb(W,'stops','stop')} ${cn(L)} cold`])
    :lpick(r,[`${cn(W)} ${vb(W,'stuns','stun')} ${cn(L)}`,`Nobody saw it coming: ${cn(W)} ${vb(W,'beats','beat')} ${cn(L)} ${sc}`,`${cn(W)} ${vb(W,'shocks','shock')} ${cn(L)}`,`Upset: ${cn(W)} ${vb(W,'topples','topple')} ${cn(L)}`,`${cn(L)} ${vb(L,'stumbles','stumble')} against ${cn(W)}`,`Underdog ${cn(W)} ${vb(W,'knocks','knock')} off ${cn(L)}`,`${cn(W)} ${vb(W,'pulls','pull')} off the surprise of the week`,`So much for the fan vote: ${cn(W)} ${vb(W,'beats','beat')} ${cn(L)}`,
      Math.abs(g.hs-g.as)>=17?`${cn(W)} ${vb(W,'routs','rout')} ${cn(L)} in a stunner`:'',Math.abs(g.hs-g.as)<=3?`${cn(W)} ${vb(W,'edges','edge')} ${cn(L)} in an upset`:'']);
  const tale=gameTale(g,r);
  /* open on what made it an upset, in one line, before the game itself */
  {const fr=bkW?'':wr&&lr&&wr-lr>=10?lpick(r,[`The ${ordW(wr)}-ranked team in the power rankings beat the ${ordW(lr)}.`,`${cn(W)} came in ${ordW(wr)} in the power rankings and ${cn(L)} ${ordW(lr)}. It did not matter.`,`Only ${fvW}% of fans gave ${cn(W)} a chance, and ${cn(L)} sat ${ordW(lr)} in the power rankings to ${possT(W)} ${ordW(wr)}.`])
      :fvW<=20?lpick(r,[`Only ${fvW}% of fans picked ${cn(W)}.`,`${100-fvW}% of the fan vote went to ${cn(L)}.`]):'';
    if(fr&&tale.length){tale[0]=fr+' '+tale[0];for(let i=F.length-1;i>=0;i--)if(F[i].g==='odds')F.splice(i,1);}}
  const facts2=facts.filter(t=>!(tale.length&&/power rankings|team rating/.test(t)&&/power rankings/.test(tale[0])));
  return {k:'upset',tag:'Upset',s:30+(35-fvW)+b+(firstLoss?10:0)+(bkW?10:0)+(dv.div?4:0),h:head,dek:wxDek(facts2[0])||pickS(r,[`Only ${fvW}% of the fan vote picked ${cn(W)}.`,`${100-fvW}% of fans picked ${cn(L)}. They were wrong.`]),
    /* the game story already tells the defensive score that swung it: the fact line saying the same thing again is left out */
    body:tale.length?[...tale.map((t,i)=>[i?'game':'lead',t]),...facts2.slice(1).filter(t=>!(/gave the underdog belief/.test(t)&&/pick-six|fumble-return|return touchdown/.test(tale.join(' ')))).map(tagF(F,'mean'))]:[['lead',lpick(r,[`${cn(W)} beat ${cn(L)} ${sc}, and almost nobody saw it coming.`,`Final: ${cn(W)} ${sc} over ${cn(L)}. Read it twice.`,`${cn(L)} ${tv(cn(L),'was')} supposed to roll. Instead, ${cn(W)} won ${sc}.`,`Not many people circled this one. ${cn(W)} won it anyway, ${sc}.`,`${cn(W)} ${vb(W,'was','were')} not supposed to win this game. ${cn(W)} won it ${sc}.`,`Few gave ${cn(W)} a chance against ${cn(L)}. It did not matter: ${sc}.`,`This was supposed to be a ${cn(L)} win. ${cn(W)} had other ideas.`,`${cn(W)} turned the weekly fan vote upside down with ${aOf(sc)} ${sc} win over ${cn(L)}.`,
      Math.abs(g.hs-g.as)>=17?`It was not even close. ${cn(W)} ran ${cn(L)} off the field, ${sc}.`:'',Math.abs(g.hs-g.as)>=17?`Underdog or not, ${cn(W)} dominated from the opening drive and won ${sc}.`:'',Math.abs(g.hs-g.as)<=3?`${cn(W)} hung on for ${aOf(sc)} ${sc} win that few saw coming.`:'',Math.abs(g.hs-g.as)<=3?`It came down to the final possessions, and ${cn(W)} made the plays to win ${sc}.`:'',
      g.a===W.id?`${cn(W)} went into ${L.city} as a heavy underdog and left with ${aOf(sc)} ${sc} win.`:'',g.h===W.id?`${cn(L)} came to ${W.city} expecting a win. ${cn(W)} sent ${cn(L)} home with ${aOf(sc)} ${sc} loss.`:''])],
      ['game',hero?lpick(r,[`${heroL} was the difference.`,`${heroL} did most of the damage.`,`${heroL} led the way.`]):''],...facts.slice(1).map(tagF(F,'mean'))],
    quotes:[[coachN(W),`${cn(W)} general manager`,qpick(r,[bkW?`Everybody wrote us off when ${bkW.st.l} went down. ${bkW.bk.l} walked into this game and owned it.`:'',`Only ${fvW}% picked us against ${cn(L)}. We put that number on the wall Wednesday morning.`,g.a===W.id?`Coming into ${L.city} and stealing one like that tells you who this locker room is.`:`Beating a team like ${cn(L)} in our building is a statement.`,...QB.upsetW].filter(Boolean)),'game'],
      [coachN(L),`${cn(L)} general manager`,qpick(r,[firstLoss?`We knew the unbeaten talk would end if we didn't match ${possN(cn(W))} energy. We didn't.`:'',heat(L)>.35?`I know how this loss looks from the outside. That's on me, nobody else.`:'',`Credit ${cn(W)}. They punched us in the mouth and we never answered.`,...QB.upsetL].filter(Boolean)),'mean']],
    facts:[['Fan vote',`${fvW}% ${W.abbr}`],['Final',sc],...(wr&&lr?[['Power rank',`${ordn(wr)} vs ${ordn(lr)}`]]:[])],gid:g.id,tids:[W.id],act:'game',v:g.id};
}

/* ---------- Comeback ---------- */
function comebackStory(g,W,L,sc,tw,tl,wq,lq,b){
  const r=seeded(g.id*53+9),half=[cum(wq,2),cum(lq,2)],q3=[cum(wq,3),cum(lq,3)],after=[cum(wq,9)-half[0],cum(lq,9)-half[1]],q4=[(wq[3]||0)+(wq[4]||0),(lq[3]||0)+(lq[4]||0)];
  const keyQ=q3[0]<q3[1]?`${aOf(q4[0])} ${q4[0]}–${q4[1]} fourth quarter${g.ot?' and overtime':''}`:`${aOf(after[0])} ${after[0]}–${after[1]} second half`,hs=heat(L);
  const all=G.sched.flat().filter(x=>x.played&&x.cb&&x.id!==g.id),bigger=all.filter(x=>x.cb>g.cb).length,tied=all.some(x=>x.cb===g.cb);
  const wBefore=wxRes(W.id).filter(x=>x.g.id!==g.id&&x.g.cb>=14&&x.w).length,lBlown=wxRes(L.id).filter(x=>x.g.id!==g.id&&x.g.cb>=10&&!x.w).length,lRun=wxRunBefore(L.id,g.id);
  const bkW=wxBackupQBIn(g,W.id),dv=wxDivCtx(W,L),hiG=wxGameHighlights(g),wPulse=tw[0]?wxPlayerPulse(tw[0].p,W):null;
  const lh=tl[0],F=[];
  if(!bigger&&!tied&&all.length>20)F.push({s:30,t:pickS(r,[`It is the largest comeback in the league this season.`,`No team has come back from more this year.`])});
  else if(bigger&&bigger<=2&&all.length>20)F.push({s:14,t:`Only ${nWord(bigger)} comeback${bigger===1?'':'s'} this season ${bigger===1?'has':'have'} been bigger.`});
  if(bkW)F.push({s:34,g:'game',t:`${cn(W)} pulled it off with backup quarterback ${fname(bkW.bk)}, who refused to fold after falling behind by ${g.cb}.`});
  if(hiG.defTD.length&&hiG.defTD[0].tid===W.id)F.push({s:26,g:'game',t:`The spark came from the defense: ${hiG.defTD[0].str}.`});
  else if(hiG.retTD.length&&hiG.retTD[0].tid===W.id)F.push({s:26,g:'game',t:`Special teams lit the fuse: ${hiG.retTD[0].str}.`});
  if(hiG.twoPt.some(x=>x.good&&x.tid===W.id))F.push({s:20,g:'game',t:`A bold fourth-quarter two-point conversion kept the rally alive.`});
  if(dv.div)F.push({s:24,t:dv.tookLead?`Pulling it off against ${dv.name} rival ${cn(L)} vaulted ${cn(W)} to first place in the division.`:lpick(r,[`It came against ${dv.name} rival ${cn(L)}, which ${vb(L,'drops','drop')} to ${recStr(L)}.`,`${cn(L)} gave it away to a division rival and ${vb(L,'falls','fall')} to ${recStr(L)} in the ${dv.name} race.`])});
  if(wPulse&&wPulse.mvpRk&&wPulse.mvpRk<=5)F.push({s:22,t:`Already No. ${wPulse.mvpRk} on the MVP ladder, ${fname(tw[0].p)} just delivered a signature fourth-quarter tape.`});
  if(wBefore>=1)F.push({s:18,t:`It is not even the first time this year: ${cn(W)} ${tv(cn(W),'has')} now won ${nWord(wBefore+1)} games after trailing by ${g.cb>=14?'two scores or more':'double digits'}.`});
  if(lBlown>=1)F.push({s:22,t:pickS(r,[`And it is a pattern for ${cn(L)}, which has now blown ${nWord(lBlown+1)} leads this season.`,`${cn(L)} ${tv(cn(L),'has')} done this before. This is the ${ordW(lBlown+1)} lead it has let slip this year.`])});
  if(lRun&&lRun.w&&lRun.n>=3)F.push({s:16,t:`It also snaps ${aOf(nWord(lRun.n))} ${nWord(lRun.n)}-game win streak for ${cn(L)}.`});
  if(G.phase==='regular'&&G.week>=9&&wxConfRank(W)<=8)F.push({s:12,t:`It could matter in January: ${cn(W)} ${vb(W,'is','are')} now ${ordW(wxConfRank(W))} in the ${CONF_S[W.conf]}.`});
  const facts=wxPick(r,F,4),lead=tw.slice(0,2).map(x=>`${fname(x.p)} (${perfLine(x.o,x.p.pos)})`);
  const wsd=g.w===g.h?1:0,tot=(sd,k)=>(g.box||[]).reduce((t,x)=>t+(x[1]===sd?(x[2][k]||0):0),0);
  const att=tot(wsd,'att'),car=tot(wsd,'car'),pY=tot(wsd,'pY'),rY=tot(wsd,'rY'),tk=tot(1-wsd,'pI')+tot(1-wsd,'fuL'),gv=tot(wsd,'pI')+tot(wsd,'fuL'),sk=tot(wsd,'sk'),ps=att+car?att/(att+car):.5,trailedHalf=half[0]<half[1];
  const how=tk>=2?pickS(r,[`took the ball away ${tk===2?'twice':`${nWord(tk)} times`}${gv?'':' and never gave it back'}`,`forced ${nWord(tk)} turnovers and turned short fields into points`])
    :ps>=.64?pickS(r,[`went to the air: ${att} passes to ${car} runs, for ${pY} passing yards`,`spread the field and threw it ${att} times`])
    :ps<=.46?pickS(r,[`leaned on the run: ${car} carries for ${rY} yard${rY===1?'':'s'}`,`kept running it, ${car} times for ${rY} yard${rY===1?'':'s'}, until the front gave way`])
    :sk>=4?pickS(r,[`got after the quarterback, ${nWord(sk)} sacks in all`,`turned the pass rush loose and finished with ${nWord(sk)} sacks`])
    :pickS(r,[`stayed balanced (${att} passes, ${car} runs) and stopped wasting possessions`,`chipped away with ${pY+rY} yards of offense and no panic`]);
  return {k:'comeback',tag:'Comeback',s:28+g.cb+b+(bkW?8:0)+(dv.div?4:0),h:lpick(r,[`${cn(W)} ${vb(W,'rallies','rally')} from ${g.cb} down to stun ${cn(L)}`,`Down ${g.cb}, ${cn(W)} ${vb(W,'storms','storm')} back to beat ${cn(L)}`,`${cn(L)} ${vb(L,'blows','blow')} ${aOf(g.cb)} ${g.cb}-point lead to ${cn(W)}`,`${cn(W)} ${vb(W,'erases','erase')} ${aOf(g.cb)} ${g.cb}-point deficit`,`Comeback: ${cn(W)} ${vb(W,'overcomes','overcome')} ${g.cb}-point hole against ${cn(L)}`,`${cn(L)} ${vb(L,'lets','let')} one get away against ${cn(W)}`,`From ${g.cb} down, ${cn(W)} ${vb(W,'finds','find')} a way`,g.ot?`${cn(W)} ${vb(W,'completes','complete')} the comeback in overtime`:`${cn(W)} ${vb(W,'refuses','refuse')} to go away, ${vb(W,'beats','beat')} ${cn(L)}`]),
    dek:wxDek(facts[0])||`What changed, who delivered, and the heat on ${coachN(L)}.`,
    body:(()=>{const tale=gameTale(g,r);return tale.length?[...tale.map((t,i)=>[i?'game':'lead',t]),['game',lpick(r,[`${cn(W)} ${how}.`,`The rally had a plan: ${cn(W)} ${how}.`,trailedHalf?`After halftime, ${cn(W)} ${how}.`:`Once behind, ${cn(W)} ${how}.`])],...facts.slice(wxDek(facts[0])?1:0).filter(t=>!/^It took overtime|^Regulation was not enough|^It wasted a big day/.test(t)).map(tagF(F,'mean')),
      ['mean',hs>.4?`${coachN(L)} was already on thin ice at ${recStr(L)}. ${lpick(r,['Collapses like this tend to cost general managers their jobs.','Owners remember games like this one.','This is the kind of loss that ends up in an owner\'s case for change.'])}`:'']]:null;})()||[['lead',lpick(r,[`${cn(W)} trailed by ${g.cb} and looked finished. Then came ${keyQ}, and ${aOf(sc)} ${sc} win.`,`${cn(L)} built ${aOf(g.cb)} ${g.cb}-point lead and could not hold it. ${cap1(keyQ)} flipped the game, and ${cn(W)} won ${sc}.`,`It took ${keyQ}, but ${cn(W)} climbed out of ${aOf(g.cb)} ${g.cb}-point hole to beat ${cn(L)} ${sc}.`,`For most of the day this looked like a comfortable ${cn(L)} win. ${cap1(keyQ)} changed that, and ${cn(W)} won ${sc}.`,`${cn(W)} spent the afternoon chasing. A ${g.cb}-point deficit turned into ${aOf(sc)} ${sc} win behind ${keyQ}.`])],
      ['game',lpick(r,[`${cn(W)} ${how}.`,`The rally had a plan: ${cn(W)} ${how}.`,trailedHalf?`After halftime, ${cn(W)} ${how}.`:`Once behind, ${cn(W)} ${how}.`])],
      ['game',lead.length?`${lead.join(' and ')} led the charge.`:''],...facts.slice(1).map(tagF(F,'mean')),
      ['mean',hs>.4?`${coachN(L)} was already on thin ice at ${recStr(L)}. ${lpick(r,['Collapses like this tend to cost general managers their jobs.','Owners remember games like this one.','This is the kind of loss that ends up in an owner\'s case for change.'])}`:hs>.15?lpick(r,[`${coachN(L)} will face hard questions this week.`,`It is the kind of loss ${coachN(L)} will be asked about all week.`,`${coachN(L)} has some explaining to do.`]):'']],
    quotes:[[coachN(L),`${cn(L)} general manager`,hs>.4?qpick(r,[`Up ${g.cb} on ${cn(W)}, you have to close the door. I know what people in ${L.city} are saying right now, and I can't blame them.`,`That's on me. All of it. You can't give away ${aOf(g.cb)} ${g.cb}-point lead when your season is on the line.`,...QB.cbLhot]):qpick(r,[`We had ${cn(W)} down ${g.cb} and stopped playing our game. We gave that one away.`,`You can't take your foot off the gas against ${cn(W)}. We did, and we paid for it.`,...QB.cbL]),'mean'],
      ...(tw[0]?[[fname(tw[0].p),`${tw[0].p.pos}, ${cn(W)}`,qpick(r,[`Down ${g.cb} to ${cn(L)}, nobody on our sideline flinched. Not once.`,trailedHalf?`At halftime we looked around the room and said, get one stop and ${cn(L)} will start feeling it.`:'',...QB.cbW,...(trailedHalf?QB.cbWhalf:[])].filter(Boolean)),'game']]:[])],

    facts:[['Deficit',g.cb],['Final',sc],[`${L.abbr} GM heat`,hs>.4?'Hot seat':hs>.15?'Warm':'Safe']],gid:g.id,tids:[W.id,L.id],act:'game',v:g.id};
}

/* ---------- Hot seat ---------- */
function hotseatStory(t,h,wk){
  const r=seeded(t.id*7+wk+G.year*11),exp=Math.round(expectPct(t)*G.sched.length),pre=(G.preRank||{})[t.id]||16,cr=wxCoachRec(t),ten=tenure(t),run=wxRun(t.id),lp=wxLastPO(t),lt=wxLastTitle(t),ls=wxLastSeason(t);
  const off=wxPtsRank(t,false),def=wxPtsRank(t,true),ovr=G.teams.slice().sort((a,b)=>teamRatings(b.id).ovr-teamRatings(a.id).ovr).indexOf(t)+1;
  const close=wxRes(t.id).filter(x=>!x.w&&x.pa-x.pf<=7).length,blown=wxRes(t.id).filter(x=>!x.w&&x.g.cb>=9).length;
  const miss=wxMissing(t.id),mq=wxMissingQB(t.id),nx=wxNextOpp(t.id);
  const F=[];
  F.push({s:20,g:'exp',t:pickS(seeded(t.id*53+G.year),[`${cn(t)} came into the season ${ordW(pre)} in the power rankings, with the roster to win about ${nWord(exp)} games.`,`The preseason rankings had ${cn(t)} ${ordW(pre)}, good for about ${nWord(exp)} wins.`,`Before the season, ${cn(t)} ${vb(t,'was','were')} ranked ${ordW(pre)} and projected for about ${nWord(exp)} wins.`])});
  if(mq)F.push({s:25,t:`To be fair, losing starting quarterback ${fname(mq)} has crippled the offense, though ownership rarely grades on an injury curve for long.`});
  else if(!miss.length&&ovr<=16)F.push({s:25,t:`There is no injury excuse to hide behind: the core of the roster has stayed healthy, and the results still aren't there.`});
  if(cr.yrs>=1)F.push({s:24,g:'ten',t:`He is ${cr.w}–${cr.l} ${t.coach.y0>=G.recStart?`since taking over in ${t.coach.y0}`:`over the last ${nWord(cr.yrs+1)} seasons`}${cr.po?`, with ${nWord(cr.po)} playoff trip${cr.po===1?'':'s'}`:', without a playoff appearance'}.`});
  if(run&&!run.w&&run.n>=3&&run.n<4)F.push({s:26,t:`They have lost ${nWord(run.n)} straight.`});
  if(ovr<=12)F.push({s:22,t:`The talent is not the problem: the roster rates ${ordW(ovr)} in the league on paper.`});
  if(off>=24)F.push({s:16,t:`The offense ranks ${ordW(off)} in scoring.`});
  if(def>=24)F.push({s:16,t:`The defense ranks ${ordW(def)} in points allowed.`});
  if(close>=3)F.push({s:18,t:lpick(r,[`${cap1(nWord(close))} of the losses have come by a touchdown or less.`,`${cn(t)} ${vb(t,'has','have')} lost ${nWord(close)} games by seven points or fewer.`,`The margins have been cruel: ${nWord(close)} losses by a touchdown or less.`])});
  if(blown>=2)F.push({s:20,t:`They have blown ${nWord(blown)} leads of two scores or more.`});
  if(ls)F.push({s:12,g:'ten',t:`Last season they went ${ls.w}–${ls.l}${ls.res&&ls.res!=='Missed playoffs'?` (${ls.res==='Won Cup'?'won the '+CUP:ls.res.toLowerCase().replace('conf. final','conference final')})`:''}.`});
  if(lp==null&&(t.hist||[]).length>=3)F.push({s:16,g:'ten',t:`The franchise has not made the playoffs since the league began tracking in ${G.recStart}.`});
  else if(lp&&G.year-lp>=4)F.push({s:14,g:'ten',t:`The ${t.name} have not been to the playoffs since ${lp}.`});
  if(lt&&G.year-lt<=4)F.push({s:20,g:'ten',t:`It was only ${lt} that this franchise won the ${CUP}, which makes the slide harder to stomach.`});
  const facts=wxPick(r,F,4);
  const head=run&&!run.w&&run.n>=4?pickS(r,[`${nWord(run.n).replace(/^./,c=>c.toUpperCase())} straight losses put ${coachN(t)} on the hot seat`,`${possT(t)} skid hits ${run.n}. How long does ${t.coach.l} have?`,`Losses pile up, and so does the pressure on ${coachN(t)}`,`${run.n} straight: ${possN(t.coach.l)} grip on the job is slipping`])
    :lpick(r,[`Pressure mounts on ${coachN(t)} as ${cn(t)} ${vb(t,'falls','fall')} to ${recStr(t)}`,`Hot seat: ${coachN(t)} running short on time in ${t.city}`,`How much longer for ${coachN(t)}?`,`${cn(t)} ${vb(t,'sinks','sink')} to ${recStr(t)}, and ${t.coach.l} feels it`,`The ${t.name} are losing, and the heat is on ${t.coach.l}`,`Is ${t.coach.l} running out of time in ${t.city}?`,`${recStr(t)} and sinking: the heat is on ${coachN(t)}`,`The seat is getting warm for ${coachN(t)}`,`${t.city} wonders how long ${t.coach.l} has`,`Questions grow louder around ${coachN(t)}`,`At ${recStr(t)}, ${t.coach.l} is under the microscope`]);
  return {k:'hotseat',tag:'Hot seat',s:40+h*30,h:head,dek:wxDek(facts[0],t.coach.l,`${cn(t)} ${vb(t,'has','have')}`).replace(/^The (\S+) (offense|defense)/,(m,a,b)=>`The ${t.name} ${b}`),
    body:[['lead',lpick(r,[`The patience in ${t.city} is wearing thin.`,`The questions in ${t.city} are getting harder to deflect.`,`Nobody in ${t.city} is pretending this is good enough.`,`The record is bad. The mood around the team is worse.`,`This was not the plan in ${t.city}.`,`Losses have a way of changing the conversation, and in ${t.city} it has changed.`])+(cr.yrs>=1?'':' '+pickS(r,[`It is ${possN(t.coach.l)} first season, which is usually enough to buy time. Usually.`,`A first-year GM normally gets a pass. This start is testing that.`,pre>=20?`Nobody expected much from ${cn(t)} in ${possN(t.coach.l)} first year. Even so, ${recStr(t)} is below the low bar that was set.`:`${t.coach.l} is only in his first year, and a team picked ${ordW(pre)} in the preseason was supposed to be better than ${recStr(t)}.`]))],...facts.slice(1).map(tagF(F,'why')),
      ['ten',ten<=1?'':`${lpick(r,[`${coachN(t)} is in his ${ordW(ten)} season.`,`This is ${wnPoss(coachN(t))} ${ordW(ten)} season in charge.`,`${coachN(t)} took over ${ten===2?'a year':`${nWord(ten-1)} years`} ago.`])} ${ten>=4?lpick(r,['That is long enough for ownership to expect results, not promises.','By now, this is his roster, and his record.','There is no one left to blame for the roster but him.']):ten===3?lpick(r,['Three seasons in, the excuses are running out.','Year three is when owners expect to see the plan working.','By year three, the roster is mostly his.']):lpick(r,['His bosses insist he has time, but losing has a way of shortening timelines.','A short tenure buys some patience. Not unlimited patience.','Ownership has preached patience. Losing tests it.','He has not had long, but owners rarely grade on a curve.'])}`],
      ['next',nx?`Next up is ${nx.home?'a home test against':'a road trip to'} ${cn(nx.opp)} (${recStr(nx.opp)})${nx.div?`, ${aOf(divName(t))} ${divName(t)} game`:''}. ${lpick(r,['Another flat showing could turn whispers into a search.','A loss there would make the questions louder.',`Losing to ${nx.opp.city} would not help his case.`,'It is the kind of game that can change the conversation, in either direction.'])}`:lpick(r,[`Ownership declined to give a vote of confidence when asked this week.`,`Around the league, the job is already being talked about as an opening.`,`Nobody in the building will say it out loud, but the clock is running.`])]],
    quotes:[[coachN(t),`${cn(t)} general manager`,qpick(r,[nx?`I don't worry about my job. I worry about ${cn(nx.opp)} on Sunday.`:'',`${recStr(t)} isn't good enough for ${t.city}. I own that. Now we fix it.`,...QB.hsCoach,`Nobody is more frustrated than the people in this building.`]),'why'],[`A team spokesperson`,`${cn(t)}`,qpick(r,[`Ownership will evaluate everything at the end of the season.`,`We expected more than ${recStr(t)} this year. That's fair to say.`,`Everyone in the organization is accountable for results.`,`We don't answer hypotheticals in the middle of a season.`,`There's frustration in ${t.city}, and we share it with our fans.`]),'next']],

    facts:[['Record',recStr(t)],['Preseason rank',ordn(pre)],['Under GM',`${cr.w}–${cr.l}`],['Seat',h>.6?'Scorching':'Hot']],tids:[t.id],act:gmOf(t.id)?'gm':'team',v:gmOf(t.id)?gmOf(t.id).id:t.id};
}

/* ---------- Trade request: a real reason, real suitors ---------- */
function reqStory(p,tm){
  const r=seeded(p.id*11+G.year*3+(G.week||0)),gp=tm.w+tm.l,st=p.tid!=null&&starterIds(p.tid).includes(p.id),mode=(()=>{try{return aiTradeMode(tm.id);}catch(e){return '';}})();
  const ask=askSalary(p),under=p.salary>0&&ask>p.salary*1.35&&ask-p.salary>=2,newC=tm.coach&&tm.coach.y0===G.year,L=p.l;
  const ahead=roster(tm.id).filter(q=>q.pos===p.pos&&q.id!==p.id&&starterIds(tm.id).includes(q.id)).sort((a,b)=>b.ovr-a.ovr)[0];
  const lt=wxLastTitle(tm),ls=wxLastSeason(tm),curLine=p.s&&p.s.gp>=3?perfLine(p.s,p.pos):'',hs=heat(tm);
  const R=[];
  if(gp>=3&&pct(tm)<.4)R.push({s:30+(p.age>=28?10:0),k:'lose',t:`${cn(tm)} ${G.phase==='regular'?'is':'went'} ${recStr(tm)}, and at ${p.age}, ${L} ${p.age>=29?'does not have years to waste on a team that is not winning':'wants to play meaningful games in December'}.`});
  if(!gp&&ls&&ls.w<=6)R.push({s:26,k:'lose',t:`${cn(tm)} went ${ls.w}–${ls.l} last season, and ${L} has no interest in another year like it.`});
  if(!st&&p.ovr>=70)R.push({s:34,k:'role',t:ahead?`He is stuck behind ${fname(ahead)} (${ahead.ovr}) on the depth chart and believes he is a starter somewhere else.`:`He has not been in the starting lineup and believes he has earned a bigger role.`});
  if(under)R.push({s:32,k:'money',t:`He is making ${moneyW(p.salary)} a year${p.yrs>1?` with ${nWord(p.yrs)} years left`:''}. Players at his level are getting closer to ${moneyW(ask)}, and talks on a new deal have gone nowhere.`});
  if(newC)R.push({s:24,k:'coach',t:`${cn(tm)} changed general managers this year, and ${L} has not clicked with ${coachN(tm)}.`});
  if(mode==='rebuild')R.push({s:22,k:'rebuild',t:`The front office is openly rebuilding, and ${L}${p.age>=27?', at '+p.age+',':''} does not want to be part of a multi-year reset.`});
  if(p.age>=30&&!(p.hist||[]).some(h=>h.ch)&&(!lt||G.year-lt>=5))R.push({s:18,k:'ring',t:`He is ${p.age} without a ring, and ${cn(tm)} ${tv(cn(tm),'has')} ${lt?`not won it all since ${lt}`:lgAge()>=3?'never won it all':'yet to win it all'}.`});
  if(!R.length)R.push({s:10,k:'fresh',t:pickS(r,[`People close to him describe it as a need for a fresh start more than any single grievance.`,`There is no public feud. He simply believes his career has stalled in ${tm.city}.`])});
  R.sort((a,b)=>b.s-a.s);const why=R[0],why2=R[1];
  /* who might call */
  const S=G.teams.filter(t=>t.id!==tm.id).map(t=>{const at=roster(t.id).filter(q=>q.pos===p.pos).sort((a,b)=>b.ovr-a.ovr),stn=POS[p.pos].start,low=at.length>=stn?at[stn-1]:null,room=capRoom(t.id),m=(()=>{try{return aiTradeMode(t.id);}catch(e){return '';}})();
    const gain=low?p.ovr-low.ovr:20;const sc=Math.min(gain,15)*1.3+(m==='contend'?18:m==='rebuild'?-12:0)+(room>=p.salary?6:-20)+pct(t)*30;return {t,low,room,m,gain,sc};}).filter(x=>x.gain>=3&&x.room>=p.salary*.6&&(!['lose','ring'].includes(why.k)||pct(x.t)>=.5)).sort((a,b)=>b.sc-a.sc);
  const top=S.slice(0,3);
  const sLine=x=>`${cn(x.t)}${x.t.w+x.t.l?` (${recStr(x.t)})`:''} ${x.low?`${G.phase==='regular'?'is starting':'would be replacing'} ${fname(x.low)} (${x.low.ovr}) at ${p.pos}`:`is thin at ${p.pos}`}${x.room>=p.salary?` and has ${moneyW(x.room)} in cap room`:''}`;
  const sui=top.length?pickS(r,[`The most logical fits: ${top.map(sLine).join('; ')}.`,`Expect ${cn(top[0].t)} to call first. ${cap1(sLine(top[0]))}.${top[1]?` Keep an eye on ${cn(top[1].t)} too: it ${sLine(top[1]).slice(cn(top[1].t).length).replace(/^ \([^)]*\)/,'').trim()}.`:''}`]):`The market may be thin: few teams have both the need at ${p.pos} and the cap room to absorb ${moneyW(p.salary)}.`;
  const when=G.phase==='regular'?(G.week+1<DEADLINE?`${cn(tm)} ${tv(cn(tm),'has')} ${nWord(DEADLINE-G.week-1)} week${DEADLINE-G.week-1===1?'':'s'} before the Week ${DEADLINE} deadline to find a deal.`:`The deadline has passed, so nothing can happen until the offseason. That is a long time for an unhappy ${p.pos} to wait.`):G.phase==='draft'?`Draft-night deals are on the table.`:lpick(r,[`Teams can make offers any time this offseason.`,`With the offseason open, the phones should start ringing soon.`,`There is no deadline pressure in the offseason, which gives ${cn(tm)} time to find the right deal.`,`Expect interest to build as rosters take shape this offseason.`]);
  const lev=p.yrs>=3?`With ${nWord(p.yrs)} years left on his deal, ${cn(tm)} ${tv(cn(tm),'holds')} the leverage and will not take pennies.`:p.yrs<=1?`He is on an expiring deal, which caps what ${cn(tm)} can ask for.`:'';
  const statLine=curLine?`Even with the tension, ${L} has still produced on the field: ${curLine} in ${plz(p.s.gp,'game')}.`:'';
  const heatLine=hs>.4&&tm.id!==G.user?`It lands at the worst possible moment for general manager ${coachN(tm)}, whose job security is already under scrutiny in ${tm.city}.`:'';
  const head={lose:[`Tired of losing, ${fname(p)} asks out of ${tm.city}`,G.phase==='regular'?`${fname(p)} wants out of ${tm.city} after ${recStr(tm)} start`:`${fname(p)} wants out of ${tm.city} after a losing year`,`${fname(p)} has seen enough losing in ${tm.city}`],role:[`${fname(p)} wants to start, and wants out of ${tm.city}`,`Buried on the depth chart, ${fname(p)} requests a trade`,`${fname(p)} wants a bigger role, somewhere else`],money:[`Contract standoff: ${fname(p)} asks ${cn(tm)} for a trade`,`${fname(p)} wants to be paid, and wants out`,`Pay dispute pushes ${fname(p)} to ask for a trade`],
    coach:[`${fname(p)} and ${poss(tm)} new regime aren't working`,`${fname(p)} requests a trade after GM change in ${tm.city}`],rebuild:[`${fname(p)} wants no part of ${poss(tm)} rebuild`,`Rebuild prompts ${fname(p)} trade request`],ring:[`Ring-chasing ${fname(p)} asks ${cn(tm)} for a trade`,`At ${p.age}, ${fname(p)} wants a contender`],fresh:[`${fname(p)} asks ${cn(tm)} for a trade`,`${fname(p)} wants a fresh start`]}[why.k];
  const gmQ={lose:[`We understand ${possN(L)} frustration. We share it in ${tm.city}. That doesn't mean we give him away.`,`Every player in this building wants to win. So do I.`],role:[`${L} is a good player. Roles are earned here, and that's not changing.`,`We'll listen. But we like our depth chart.`],money:[`We have a contract with ${L}. We'll honor it, and we expect him to as well.`,`Our door is open on an extension. It always has been.`],coach:[`New front offices take time. We'd like ${L} to give it some.`,`Not everybody buys in right away. We'll see.`],rebuild:[`We're building something in ${tm.city}. ${L} can be part of it or not.`,`Nobody is untouchable in a rebuild. That cuts both ways.`],ring:[`I respect where ${L} is in his career. We'll do right by him if the return makes sense for ${cn(tm)}.`,`He's earned the right to ask. We've earned the right to say no.`],fresh:[`${L} is under contract. We'll do what's best for ${cn(tm)}.`,`We're aware. Those conversations stay private.`]}[why.k];
  return mkStory({k:'req',tag:'Trade request',s:40+(p.ovr-78)*2,h:pickS(r,head),dek:pickS(r,[`Why he wants out, who might call, and what ${cn(tm)} can get back.`,`The reason behind it, the teams that fit, and the leverage.`,`What went wrong in ${tm.city}, and where ${L} could land.`]),
    body:[['lead',lpick(r,[`${fname(p)} has formally asked ${cn(tm)} to trade him, according to people close to the situation.`,`${fname(p)} wants out, and he has told ${cn(tm)} so directly.`,`The ${p.ovr}-rated ${posW(p.pos)} has asked ${cn(tm)} for a trade.`,`There is a trade request on ${possT(tm)} desk: ${fname(p)} wants to be moved.`])],['why',why.t.replace(/^He /,L+' ').replace(/^His /,possN(L)+' ')],['why',why2&&why2.k!==why.k&&r()<.7?why2.t:''],['why',statLine],['why',heatLine],['mkt',sui],['mkt',when],['mkt',lev]],
    quotes:[[gmN(tm),`${cn(tm)} general manager`,qpick(r,gmQ),'why'],[`Agent for ${fname(p)}`,`Player representative`,qpick(r,[why.k==='money'?`He's outplayed ${moneyW(p.salary)} by a wide margin. If ${tm.city} won't pay market value, plenty of teams will.`:why.k==='lose'||why.k==='ring'?`${L} isn't asking for headlines. He's asking for a shot at January football.`:`He loves the fans in ${tm.city}, but this has been building and it's time for a new chapter.`,...QB.agent]),'mkt']],

    facts:[['OVR',p.ovr],['Age',p.age],['Contract',`${moneyW(p.salary)} × ${p.yrs}`],...(top[0]?[['Likely suitor',top[0].t.abbr]]:[])],pid:p.id,act:'player',v:p.id});
}

/* ---------- playoff awareness helpers ---------- */
const wxGB=y=>(G.history||[]).find(h=>h.year===y)||null;
const wxTitles=tid=>(G.history||[]).filter(h=>h.champ===tid&&h.year<G.year).length;
const wxGBApps=tid=>(G.history||[]).filter(h=>(h.champ===tid||h.ru===tid)&&h.year<G.year).map(h=>h.year);
const gbPair=(h,a,b)=>h&&((h.champ===a&&h.ru===b)||(h.champ===b&&h.ru===a));
const gbMeets=(a,b)=>(G.history||[]).filter(h=>h.year<G.year&&gbPair(h,a,b)).sort((x,y)=>y.year-x.year);
const gbStreak=(a,b)=>{let n=0;for(let y=G.year-1;gbPair(wxGB(y),a,b);y--)n++;return n;};
const gbAppStreak=t=>{let n=0;for(let y=G.year-1;;y--){const h=wxGB(y);if(h&&(h.champ===t||h.ru===t))n++;else break;}return n;};
const gbTitleStreak=t=>{let n=0;for(let y=G.year-1;;y--){const h=wxGB(y);if(h&&h.champ===t)n++;else break;}return n;};
const NUMW=['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve'];
const capF=x=>x.charAt(0).toUpperCase()+x.slice(1);
/* series line between two teams across all previous title-game meetings (needs 2+) */
function gbSeries(a,b){const M=gbMeets(a.id,b.id);if(M.length<2)return '';const wa=M.filter(h=>h.champ===a.id).length,wb=M.length-wa,all=M.length===2?'both':`all ${NUMW[M.length]||M.length}`;
  if(!wb)return `${cn(a)} won ${all} of their previous ${CUP} meetings.`;if(!wa)return `${cn(b)} won ${all} of their previous ${CUP} meetings.`;
  return wa===wb?`Their ${CUP} meetings are split ${wa}–${wb}.`:`${cn(wa>wb?a:b)} ${tv(cn(wa>wb?a:b),'leads')} their ${CUP} series ${Math.max(wa,wb)}–${Math.min(wa,wb)}.`;}
function champCtx(W,L,r){const pg=wxGB(G.year-1),apps=wxGBApps(W.id),lt=wxTitle0(W.id),st=gbStreak(W.id,L.id),M=gbMeets(W.id,L.id),ts=gbTitleStreak(W.id);
  if(st>=2){const wPrev=M.filter(h=>h.champ===W.id).length,lPrev=M.length-wPrev;
    return !lPrev?`It was the ${ordW(st+1)} straight ${CUP} between these two teams, and ${cn(W)} ${tv(cn(W),'has')} won every one of them.`
      :!wPrev?`It was the ${ordW(st+1)} straight ${CUP} between these two teams, and ${cn(W)} finally won one.`
      :`It was the ${ordW(st+1)} straight ${CUP} between these two teams. ${wPrev+1>lPrev?`${cn(W)} now ${vb(W,'leads','lead')} that series ${wPrev+1}–${lPrev}`:wPrev+1===lPrev?`The series is now even at ${lPrev}–${lPrev}`:`${cn(L)} still ${vb(L,'leads','lead')} that series ${lPrev}–${wPrev+1}`}.`;}
  if(ts>=2)return `That makes ${NUMW[ts+1]||ts+1} straight titles.`;
  if(M.length>=2){const ser=gbSeries(W,L);return `These two teams have now met in ${NUMW[M.length+1]||M.length+1} ${CUP}s.${ser?' Going in, '+ser.replace(/^Their/,'their'):''}`;}
  if(pg&&pg.champ===W.id&&pg.ru===L.id)return `It is a rematch of last year's ${CUP}, and the result is the same: back-to-back titles over the same opponent.`;
  if(pg&&pg.champ===L.id&&pg.ru===W.id)return `Revenge: ${cn(L)} beat them in this same game a year ago.`;
  if(pg&&pg.champ===W.id)return `They are back-to-back champions.`;
  if(lt&&G.year-lt>=5)return `It ends ${aOf(G.year-lt)} ${G.year-lt}-year wait since their last title in ${lt}.`;
  if(!apps.length)return `It came in the franchise's first ${CUP} appearance.`;return '';}
const wxTitle0=tid=>{const h=(G.history||[]).filter(x=>x.champ===tid&&x.year<G.year);return h.length?h[0].year:null;};
/* how a conference champion got here: the season arc, the road through the playoffs, and who led the way */
function cfNarr(W,g,rd,r){
  const P=G.po,C=cn(W),res=wxRes(W.id),seed=seedNo(W.id),pre=G.preRank&&G.preRank[W.id],rec=recStr(W),H=[],out=[];
  const fin=x=>`${Math.max(x.hs,x.as)}–${Math.min(x.hs,x.as)}`;
  let w=0,l=0,lo=null,run=0,best=0,bEnd=0;res.forEach((x,i)=>{if(x.w){w++;run++;if(run>best){best=run;bEnd=x.wk;}}else{l++;run=0;}if(i>=2&&(!lo||w-l<lo.w-lo.l))lo={w,l,wk:x.wk};});
  const A=[];
  if(pre&&pre>=14)A.push({s:30,t:pickS(r,[`Nobody saw this coming in August. ${C} opened the year ${ordW(pre)} in the power rankings.`,`The preseason power rankings had ${C} ${ordW(pre)}. So much for that.`,`This was not supposed to be the year: ${C} started ${ordW(pre)} in the first power rankings.`])}),H.push(`${C}, picked ${ordW(pre)} in August, ${vb(W,'is','are')} going to the ${CUP}`);
  else if(pre&&pre<=3)A.push({s:18,t:pickS(r,[`${C} came in as a favorite, ${ordW(pre)} in the first power rankings, and played like one.`,`The expectations were high from Week 1, and ${C} met every one of them.`])});
  if(lo&&lo.l>lo.w&&W.w-W.l>=3)A.push({s:34,t:pickS(r,[`They were ${lo.w}–${lo.l} after Week ${lo.wk}. They finished ${rec}.`,`It didn't look like this in the middle of the season, when they sat at ${lo.w}–${lo.l}.`,`At ${lo.w}–${lo.l} in Week ${lo.wk}, their season was on the edge. They went ${W.w-lo.w}–${W.l-lo.l} the rest of the way.`])}),H.push(`From ${lo.w}–${lo.l} to the ${CUP}: ${C} ${vb(W,'completes','complete')} the turnaround`);
  if(best>=5)A.push({s:24,t:pickS(r,[`The season turned on ${aOf(nWord(best))} ${nWord(best)}-game winning streak that ran through Week ${bEnd}.`,`${cap1(aOf(nWord(best)))} ${nWord(best)}-game win streak${bEnd>=12?' down the stretch':' in the middle of the year'} made them.`])});
  if(W.l<=2&&W.w>=12)A.push({s:28,t:pickS(r,[`They lost just ${nWord(W.l)} game${W.l===1?'':'s'} all year.`,`At ${rec}, they were the class of the ${CONF_S[W.conf]} from start to finish.`])});
  A.push({s:20,t:seed<=4?pickS(r,[`They won the ${divName(W)} at ${rec}${seed===1?' and took the No. 1 seed and the bye':`, good for the No. ${seed} seed`}.`,`${rec} and an ${divName(W)} title${seed===1?', plus the top seed in the conference':''}.`]):pickS(r,[`They got in as a wild card, the No. ${seed} seed at ${rec}.`,`They didn't even win their division. ${C} snuck in as the No. ${seed} seed at ${rec}.`,`${cap1(aOf(rec))} ${rec} wild card, the No. ${seed} seed, and now conference champions.`])});
  out.push(['arc',A.map(x=>({...x,k:x.s+(r()-.5)*14})).sort((a,b)=>b.k-a.k).slice(0,2).map(x=>x.t).join(' ')]);
  /* the road */
  const wins=[];for(let k=0;k<=rd;k++){const x=(P.rounds[k]||[]).find(y=>y.played&&y.w===W.id);if(x)wins.push({x,k,o:T(x.l),road:x.a===W.id});}
  const prev=wins.filter(v=>v.k<rd),rn=['in the wild card round','in the divisional round'];
  if(prev.length){const li=prev.map(v=>`${cn(v.o)} (${fin(v.x)}${v.road?', on the road':''}) ${rn[v.k]}`);const rd0=wins.some(v=>v.k===0),rcount=wins.filter(v=>v.road).length;
    out.push(['road',pickS(r,[!rd0?`After a first-round bye, they beat ${li.join(', then ')}, before ${cn(L0(g))} today.`:`The road: ${li.join(', ')}, and now ${cn(L0(g))}.`,`Before today they had already beaten ${li.join(' and ')}.`])+(rcount>=2?` ${cap1(nWord(rcount))} of their playoff wins came away from home.`:'')]);}
  /* who led the way */
  const ros=roster(W.id),top=(k,ps)=>ros.filter(p=>(!ps||ps.includes(p.pos))&&(p.s[k]||0)>0).sort((a,b)=>b.s[k]-a.s[k])[0],Ls=[];
  const qb=top('pY',['QB']),rb=top('rY'),wr=top('cY'),dl=top('sk'),db=top('dI');
  if(qb&&qb.s.pY>=2400)Ls.push({s:qb.s.pY/120+qb.s.pT,t:pickS(r,[`${fname(qb)} led the way: ${qb.s.pY.toLocaleString()} passing yards and ${qb.s.pT} touchdowns.`,`It starts with ${fname(qb)}, who threw for ${qb.s.pY.toLocaleString()} yards and ${qb.s.pT} scores.`,`${fname(qb)} (${qb.s.pY.toLocaleString()} yards, ${qb.s.pT} TD) was the engine.`]),h:`${qb.l} carries ${C} to the ${CUP}`});
  if(rb&&rb.s.rY>=900)Ls.push({s:rb.s.rY/60+rb.s.rT,t:pickS(r,[`The offense leaned on ${fname(rb)}, who ran for ${rb.s.rY.toLocaleString()} yards.`,`${fname(rb)} gave them ${rb.s.rY.toLocaleString()} rushing yards and ${rb.s.rT} touchdowns.`])});
  if(wr&&wr.s.cY>=1000)Ls.push({s:wr.s.cY/70+wr.s.cT,t:pickS(r,[`${fname(wr)} was the go-to target, with ${wr.s.cY.toLocaleString()} receiving yards.`,`${fname(wr)} caught ${wr.s.c} passes for ${wr.s.cY.toLocaleString()} yards.`])});
  if(dl&&dl.s.sk>=9)Ls.push({s:dl.s.sk*1.8,t:pickS(r,[`On defense, ${fname(dl)} terrorized quarterbacks: ${dl.s.sk} sacks.`,`${fname(dl)} and his ${dl.s.sk} sacks set the tone on defense.`]),h:`${dl.l} and the ${W.name} defense take ${C} to the ${CUP}`});
  if(db&&db.s.dI>=5)Ls.push({s:db.s.dI*3,t:`${fname(db)} picked off ${nWord(db.s.dI)} passes.`});
  const lt=Ls.map(x=>({...x,k:x.s+(r()-.5)*10})).sort((a,b)=>b.k-a.k).slice(0,2);
  if(lt.length)out.push(['who',lt.map(x=>x.t).join(' ')]);
  lt.forEach(x=>x.h&&H.push(x.h));
  {const gm=gmOf(W.id);if(gm&&r()<.5){const yrs=(gm.yrs||[]).filter(y=>y.tid===W.id).length+1;out.push(['who',yrs<=1?`It is ${possN(coachN(W))} first season running the team.`:pickS(r,[`It is ${possN(coachN(W))} ${ordW(yrs)} season in charge, and ${(()=>{const n=(gm.yrs||[]).filter(y=>y.tid===W.id&&(y.cf||y.gb)).length;return n?`his ${ordW(n+1)} trip to the ${CUP}`:'the deepest run yet';})()}.`,`${coachN(W)} built this roster over ${nWord(yrs)} seasons.`])]);}}
  return {body:out,h:H};
}
const L0=g=>T(g.l);
function poStory(g,W,L,sc,hero,heroL,fvW,b,r){
  const P=G.po,rd=P.rounds.findIndex(x=>x.includes(g)),cf=!!g.po2,sW=seedNo(W.id),sL=seedNo(L.id),pg=wxGB(G.year-1),apps=wxGBApps(W.id),lt=wxTitle0(W.id),lastL=wxLastSeason(L),lastW=wxLastSeason(W);
  const other=cf?(P.rounds[rd]||[]).find(x=>x!==g&&x.played):null,opp=other?T(other.w):null,tl=topOf(g,g.w===g.h?0:1);
  const F=[],rdL=P.rounds[rd]||[],lead=!other||rdL.indexOf(g)<rdL.indexOf(other);
  const st=cf&&opp?gbStreak(W.id,opp.id):0,meet=cf&&opp?gbMeets(W.id,opp.id):[],ser=cf&&opp?gbSeries(W,opp):'',aps=cf?gbAppStreak(W.id):0,ts=cf?gbTitleStreak(W.id):0;
  if(st>=2)F.push({s:70,g:'next',t:lead?pickS(r,[`For the ${ordW(st+1)} straight year, it's ${cn(W)} and ${cn(opp)} in the ${CUP}.`,`${cn(W)} vs. ${cn(opp)}, again: it is the ${ordW(st+1)} straight ${CUP} between them.`,`Nobody else has been able to break up this matchup. ${cn(W)} and ${cn(opp)} meet in the ${CUP} for the ${ordW(st+1)} year in a row.`])+(ser?' '+ser:'')
    :(ser||`${cn(T(pg.champ))} won last year's meeting ${pg.sc}.`)+' '+pickS(r,[`Same opponent, ${ordW(st+1)} year running.`,`Familiar doesn't begin to describe it.`,`At this point, the two teams know each other's playbooks by heart.`])});
  else if(st===1)F.push({s:60,g:'next',t:lead?pickS(r,[`And it sets up a rematch: ${cn(W)} and ${cn(opp)} met in last year's ${CUP}, when ${cn(T(pg.champ))} won ${pg.sc}.`,`Same two teams as a year ago. ${cn(T(pg.champ))} won that ${CUP} ${pg.sc}. ${pg.champ===W.id?`${cn(opp)} ${tv(cn(opp),'gets')} its shot at revenge.`:`${cn(W)} ${tv(cn(W),'gets')} its shot at revenge.`}`])
    :pg.champ===W.id?`${cn(W)} beat ${cn(opp)} ${pg.sc} in last year's ${CUP}. ${cn(opp)} will want this one badly.`:`${cn(opp)} beat ${cn(W)} ${pg.sc} in last year's ${CUP}. This is the chance to settle it.`});
  else if(meet.length)F.push({s:42,g:'next',t:`It will be their ${ordW(meet.length+1)} ${CUP} meeting. The last one came in ${meet[0].year}, ${aOf(meet[0].sc)} ${meet[0].sc} win for ${cn(T(meet[0].champ))}.${ser?' '+ser:''}`});
  if(cf&&aps>=2)F.push({s:lead?46:58,g:'hist',t:`It is ${possT(W)} ${ordW(aps+1)} straight trip to the ${CUP}.`});
  if(cf&&ts>=2)F.push({s:56,g:'hist',t:`The ${NUMW[ts]||ts}-time defending champions are one win from ${NUMW[ts+1]||ts+1} straight titles.`});
  else if(cf&&pg&&pg.champ===W.id)F.push({s:44,g:'hist',t:`The defending champions are one win from back-to-back titles.`});
  else if(cf&&pg&&pg.ru===W.id)F.push({s:40,g:'hist',t:`They lost the ${CUP} last year. They are back for another shot.`});
  if(cf&&!apps.length&&lgAge()>=2)F.push({s:42,g:'hist',t:lgAge()>=5?`It is the franchise's first trip to the ${CUP}.`:`It is their first trip to the ${CUP} since the league began.`});
  else if(cf&&apps.length&&G.year-apps[0]>=4)F.push({s:30,g:'hist',t:`Their last ${CUP} appearance came in ${apps[0]}.`});
  if(cf&&lt==null&&lgAge()>=3)F.push({s:24,g:'hist',t:lgAge()>=6?`They are still chasing the first title in franchise history.`:`They are still chasing their first title.`});
  if(cf&&opp)F.push({s:22,g:'next',t:`Waiting in the ${CUP}: ${cn(opp)}${opp.w+opp.l?` (${recStr(opp)})`:''}.`});
  if(!cf){const rem=3-rd,so=t=>P.seeds[W.conf].indexOf(t);
    /* next opponent, worked out with the same reseeding the bracket uses (the next round is built after this story) */
    const nxo=(()=>{if(rd===0){const al=[P.seeds[W.conf][0],...rdL.filter(x=>x.conf===W.conf&&x.played).map(x=>x.w)];if(al.length<4)return null;al.sort((a,b)=>so(a)-so(b));const i=al.indexOf(W.id);for(const [a,b] of [[0,3],[1,2]]){if(i===a)return {o:al[b],home:true};if(i===b)return {o:al[a],home:false};}}
      if(rd===1){const ws=rdL.filter(x=>x.conf===W.conf&&x.played).map(x=>x.w);if(ws.length<2)return null;ws.sort((a,b)=>so(a)-so(b));return {o:ws.find(x=>x!==W.id),home:ws[0]===W.id};}return null;})();
    const nxt=nxo?{h:nxo.home?W.id:nxo.o}:null,no=nxo?T(nxo.o):null;
    if(rem>0)F.push({s:24,g:'next',t:pickS(r,[`${cn(W)} ${vb(W,'is','are')} now ${nWord(rem)} win${rem===1?'':'s'} from a title.`,`${cap1(nWord(rem))} more win${rem===1?'':'s'} and ${cn(W)} ${vb(W,'is','are')} champion${vb(W,'','s')}.`])});
    if(no){const S=wxSeries(W.id,no.id),met=S.n===1?S.M[0]:null,sn=seedNo(no.id);F.push({s:30,g:'next',t:`Next: ${nxt.h===W.id?'home against':'at'} ${cn(no)}${sn?`, the ${ordW(sn)} seed`:''}${met?`, in a rematch of their Week ${met.wk} game (${met.w?`${cn(W)} won ${met.pf}–${met.pa}`:`${cn(no)} won ${met.pa}–${met.pf}`})`:S.n>1?`, ${S.sweep===W.id?`a team ${cn(W)} beat ${S.n===2?'twice':`all ${NUMW[S.n]||S.n} times`} in the regular season`:S.sweep===no.id?`who beat ${cn(W)} ${S.n===2?'twice':`all ${NUMW[S.n]||S.n} times`} in the regular season`:`after the two split their regular-season meetings ${S.aw}–${S.bw}`}`:''}.`});}
}
  if(sW&&sL&&sW-sL>=3)F.push({s:30,t:`The ${ordW(sW)} seed knocked off the ${ordW(sL)} seed${rd===0?' on the road':''}.`});
  const bkW=wxBackupQBIn(g,W.id),missL=wxMissing(L.id).filter(p=>!(g.box||[]).some(b=>b[0]===p.id)),hiG=wxGameHighlights(g),regS=wxSeries(W.id,L.id);   /* hurt in this game is not 'without him' */
  if(bkW)F.push({s:36,t:`They won a playoff game with backup quarterback ${fname(bkW.bk)} stepping in for the injured ${fname(bkW.st)}.`});
  if(hiG.defTD.length&&hiG.defTD[0].tid===W.id)F.push({s:28,t:`${cap1(hiG.defTD[0].str)} swung the stadium and the season.`});
  else if(hiG.retTD.length&&hiG.retTD[0].tid===W.id)F.push({s:28,t:`Special teams delivered the dagger: ${hiG.retTD[0].str}.`});
  if(regS.n&&regS.bw>regS.aw)F.push({s:26,t:`Revenge for the regular season: ${cn(L)} had beaten ${cn(W)} earlier this year, only to lose when it counted.`});
  if(missL.length)F.push({s:18,t:`${cn(L)} ${tv(cn(L),'was')} without ${posW(missL[0].pos)} ${fname(missL[0])}, and the hole showed against a playoff defense.`});
  if(lastL&&lastL.res&&RNAMES[rd]&&lastL.res===(['Lost wild card','Lost divisional','Lost conf. final'][rd]))F.push({s:28,g:'over',t:`For ${cn(L)}, it is the same exit as last year.`});
  if(lastW&&!lastW.seed)F.push({s:22,g:'hist',t:`A year ago, ${cn(W)} missed the playoffs entirely.`});
  if(tl[0])F.push({s:12,g:'over',t:`${fname(tl[0].p)} (${perfLine(tl[0].o,tl[0].p.pos)}) did everything he could for ${cn(L)}.`});
  if(g.ot)F.push({s:18,t:pickS(r,[`It took overtime to settle it.`,`Sixty minutes were not enough; it needed overtime.`])});
  if(fvW!=null&&fvW<40)F.push({s:20,t:`Only ${fvW}% of fans picked ${cn(W)}.`});
  F.push({s:10,g:'over',t:`${possT(L)} season ends at ${recStr(L)}. ${heat(L)>.3?`The questions about ${possN(coachN(L))} future start now.`:`${coachL(L)} said the group will be back.`}`});
  const facts=wxPick(r,F,cf?4:5);
  const rem=st>=1,NR=cf?cfNarr(W,g,rd,r):{body:[],h:[]};
  const h=cf?(rem?(lead?pickS(r,st>=2?[`${capF(ordW(st+1))} straight year: ${cn(W)} vs. ${cn(opp)} in the ${CUP}`,`${cn(W)} and ${cn(opp)} meet in the ${CUP} again, ${ordW(st+1)} year running`,`Same ${CUP} matchup, ${ordW(st+1)} year in a row`]:[`${cn(W)} ${vb(W,'wins','win')} the ${CONF_S[W.conf]}, and it's a ${CUP} rematch`,`Rematch set: ${cn(W)} ${vb(W,'returns','return')} to the ${CUP}`])
      :pickS(r,[aps>=2?`${cn(W)} ${vb(W,'is','are')} back in the ${CUP} for ${aOf(ordW(aps+1))} ${ordW(aps+1)} straight year`:`${cn(W)} ${vb(W,'is','are')} back in the ${CUP}`,`${cn(W)} ${vb(W,'beats','beat')} ${cn(L)}, ${vb(W,'gets','get')} ${cn(opp)} again`,`${CONF_S[W.conf]} champions again: ${cn(W)} ${vb(W,'handles','handle')} ${cn(L)} ${sc}`,pg.champ===W.id?`Defending champion${vb(W,'','s')} ${cn(W)} ${vb(W,'is','are')} one win from ${ts>=2?'another':'a repeat'}`:`${cn(W)} ${vb(W,'gets','get')} another shot at ${cn(opp)}`])):!apps.length?`${cn(W)} ${vb(W,'is','are')} going to the ${CUP} for the first time`:pickS(r,[`${cn(W)} ${vb(W,'wins','win')} the ${CONF_S[W.conf]}, ${vb(W,'heads','head')} to the ${CUP}`,`${cn(W)} ${vb(W,'punches','punch')} a ticket to the ${CUP}`,`${CONF_S[W.conf]} champions: ${cn(W)} ${vb(W,'beats','beat')} ${cn(L)} ${sc}`,`${cn(W)} ${vb(W,'is','are')} one win from a title`,...NR.h,...NR.h]))
    :lpick(r,[`${cn(W)} ${vb(W,'advances past','advance past')} ${cn(L)}`,`${cn(W)} ${vb(W,'knocks out','knock out')} ${cn(L)}`,`${cn(W)} ${vb(W,'ends','end')} ${poss(L)} season`,bkW?`Backup ${bkW.bk.l} sends ${cn(W)} past ${cn(L)}`:'',sW-sL>=3?`Upset: No. ${sW} ${cn(W)} ${vb(W,'stuns','stun')} No. ${sL} ${cn(L)}`:'',`${cn(W)} ${vb(W,'survives','survive')} ${cn(L)}${g.ot?' in overtime':''}`,`${cn(W)} ${vb(W,'moves','move')} on with ${sc} win`,`${cn(L)} ${vb(L,'is','are')} out; ${cn(W)} ${vb(W,'advances','advance')}`,Math.abs(g.hs-g.as)>=17?`${cn(W)} ${vb(W,'routs','rout')} ${cn(L)} to advance`:'',Math.abs(g.hs-g.as)<=3?`${cn(W)} ${vb(W,'escapes','escape')} ${cn(L)}, ${sc}`:'']);
  return {k:'po',tag:cf?'Conference champs':'Playoffs',s:(cf?62:36)+b+(rem?(lead?20:6):0)+(bkW?10:0),h,dek:wxDek(facts[0])||`Final: ${sc}${g.ot?' (OT)':''}.`,
    body:[['lead',lpick(r,cf?[`${cn(W)} ${vb(W,'is','are')} going to the ${CUP} after ${aOf(sc)} ${sc} win over ${cn(L)}${g.ot?' in overtime':''}.`,`Final: ${cn(W)} ${sc}, and ${cn(W)} ${vb(W,'is','are')} headed to the ${CUP}.`,`${cn(W)} ${vb(W,'is','are')} the ${CONF_S[W.conf]} champion${vb(W,'','s')}, beating ${cn(L)} ${sc}${g.ot?' in overtime':''}.`]
        :[`${cn(W)} ${vb(W,'moves','move')} on after ${aOf(sc)} ${sc} win over ${cn(L)}${g.ot?' in overtime':''}.`,`Final: ${cn(W)} ${sc}${g.ot?', in overtime':''}.`,`${cn(W)} ${vb(W,'beats','beat')} ${cn(L)} ${sc}${g.ot?' in overtime':''} and ${vb(W,'lives','live')} to play another week.`,`One and done for ${cn(L)}: ${cn(W)} won ${sc}${g.ot?' in overtime':''}.`,`${cn(W)} ${vb(W,'sends','send')} ${cn(L)} home with ${aOf(sc)} ${sc} ${g.ot?'overtime ':''}win.`])],
      ['game',hero?`${heroL} ${lpick(r,['carried the load.','did the damage.','was the best player on the field.','set the tone early.','made the biggest plays.',`was too much for ${cn(L)}.`])}`:''],...facts.slice(1).map(tagF(F,'game')),...NR.body],
    quotes:[[coachN(cf?W:L),`${cn(cf?W:L)} general manager`,cf?qpick(r,[rem&&opp?`We've been thinking about ${cn(opp)} for twelve months. Now we get them again.`:'',bkW?`People thought our season ended when ${bkW.st.l} went down. ${bkW.bk.l} just took us to the ${CUP}.`:'',`Beating ${cn(L)} to win the ${CONF_S[W.conf]} means everything, and we're still not done. One more.`,...QB.poWin].filter(Boolean)):qpick(r,[`${cn(W)} made one more play than us when the season was on the line. That's the playoffs.`,`I told our guys in there: remember how walking off this field against ${cn(W)} feels.`,...QB.poLoss]),cf?'hist':'over'],
      ...(hero&&cf?[[fname(hero.p),`${hero.p.pos}, ${cn(W)}`,qpick(r,[`We're not celebrating a conference title for long. ${W.city} wants the ${CUP}.`,`We knew ${cn(L)} would throw everything at us. Now we've got one game left.`]),'next']]:[])],
    facts:[['Final',sc],...(sW&&sL?[['Seeds',`${sW} vs ${sL}`]]:[]),...(cf&&opp?[['Next',opp.abbr]]:[])],gid:g.id,tids:[W.id],act:'game',v:g.id};
}
/* ---------- streaks and skids: who is driving it, what it is worth, what comes next ---------- */
function runStory(t,sk,r,wk){
  const W=sk.w,games=wxRes(t.id).slice(-sk.n),pm=new Map(G.players.map(p=>[p.id,p])),agg=new Map();
  games.forEach(x=>{const sd=x.g.h===t.id?1:0;(x.g.box||[]).forEach(([id,side,o])=>{if(side!==sd)return;const a=agg.get(id)||{};for(const k in o)a[k]=MAXK.has(k)?Math.max(a[k]||0,o[k]):(a[k]||0)+o[k];agg.set(id,a);});});
  const best=(k,pos)=>{let b=null;agg.forEach((o,id)=>{const p=pm.get(id);if(!p||(pos&&p.pos!==pos))return;if((o[k]||0)>0&&(!b||o[k]>b.o[k]))b={p,o};});return b;};
  const qb=best('pY','QB'),rb=best('rY'),dsk=best('sk'),dI=best('dI');
  const pf=games.reduce((a,x)=>a+x.pf,0),pa=games.reduce((a,x)=>a+x.pa,0),n=games.length,mg=Math.round((pf-pa)/Math.max(1,n));
  const top=games.slice().sort((a,b)=>W?teamRatings(b.opp).ovr-teamRatings(a.opp).ovr:(b.pa-b.pf)-(a.pa-a.pf))[0];
  const nx=(G.sched[G.week+1]||[]).find(g=>!g.played&&(g.h===t.id||g.a===t.id)),no=nx?T(nx.h===t.id?nx.a:nx.h):null,home=nx&&nx.h===t.id;
  const rk=wxConfRank(t),conf=CONF_S[t.conf],left=G.sched.length-G.week-1,cut=wxConf(t)[6],gb=cut&&cut!==t?(cut.w-t.w+(t.l-cut.l))/2:0;
  const miss=wxMissing(t.id),ds=wxDivStand(t);
  const F=[];
  if(qb)F.push({s:W?26:18,g:'who',t:W?lpick(r,[`${fname(qb.p)} has driven it: ${wxNum(qb.o.pY)} passing yards and ${qb.o.pT||0} touchdown${qb.o.pT===1?'':'s'}${qb.o.pI?` against ${qb.o.pI} interception${qb.o.pI===1?'':'s'}`:' without an interception'} over the ${nWord(n)} games.`,`${fname(qb.p)} has been the engine, with ${qb.o.pT||0} touchdown pass${qb.o.pT===1?'':'es'} in the ${nWord(n)} wins.`,`It starts with ${fname(qb.p)}, who has ${qb.o.pT||0} touchdown pass${qb.o.pT===1?'':'es'} during the run.`,`${fname(qb.p)} is playing the best football of his season: ${wxNum(qb.o.pY)} yards and ${qb.o.pT||0} touchdowns in ${nWord(n)} games.`])
    :`${fname(qb.p)} has thrown ${qb.o.pI||0} interception${qb.o.pI===1?'':'s'} during the skid${qb.o.pT?`, with ${qb.o.pT} touchdown${qb.o.pT===1?'':'s'}`:' and no touchdowns'}.`});
  /* a starter who is out now may have played part of the run: then he is news for what comes next, not the reason for it */
  if(miss.length){const m=miss[0],was=agg.has(m.id);F.push({s:25,g:W&&was?'next':'who',t:W?(was?`Keeping it going gets harder from here: ${posW(m.pos)} ${fname(m)} is now out.`:`More impressive: they have kept winning even without ${posW(m.pos)} ${fname(m)}.`):(was?`Losing ${posW(m.pos)} ${fname(m)} partway through made it worse.`:`Losing ${posW(m.pos)} ${fname(m)} has gutted the lineup, and the depth chart hasn't survived it.`)});}
  if(rb&&rb.o.rY>=n*60)F.push({s:20,g:'who',t:`${fname(rb.p)} has run for ${wxNum(rb.o.rY)} yards${rb.o.rT?` and ${rb.o.rT} score${rb.o.rT===1?'':'s'}`:''} in that stretch.`});
  if(W&&dsk&&dsk.o.sk>=n*.8)F.push({s:20,g:'who',t:`On defense, ${fname(dsk.p)} has ${dsk.o.sk} sack${dsk.o.sk===1?'':'s'} in the ${nWord(n)} games.`});
  if(W&&dI&&dI.o.dI>=2)F.push({s:16,g:'who',t:`${fname(dI.p)} has picked off ${nWord(dI.o.dI)} passes during the run.`});
  F.push({s:22,g:'how',t:W?(mg>=10?`${cn(t)} ${vb(t,'is','are')} winning by ${mg} points a game during the streak and allowing just ${Math.round(pa/n)}.`:`Most of the wins have been close, by ${mg} points a game on average.`):`${cn(t)} ${vb(t,'is','are')} losing by ${-mg} points a game during the slide and giving up ${Math.round(pa/n)}.`});
  if(top)F.push({s:18,g:'how',t:W?`The best win of the run came against ${cn(T(top.opp))}, ${top.pf}–${top.pa} in Week ${top.wk}.`:`The low point came in Week ${top.wk}: ${aOf(top.pa)} ${top.pa}–${top.pf} loss to ${cn(T(top.opp))}.`});
  if(left>0)F.push({s:24,g:'mean',t:rk<=7?(W?pickS(r,[`The run has ${cn(t)} ${ordW(rk)} in the ${conf}${ds.rk===1?` and atop the ${divName(t)}`:''} with ${nWord(left)} week${left===1?'':'s'} left.`,`It has lifted ${cn(t)} to ${ordW(rk)} in the ${conf}.`]):`${cn(t)} ${vb(t,'is','are')} still ${ordW(rk)} in the ${conf}, but the cushion is shrinking.`)
    :(gb>left?`At ${ordW(rk)} in the ${conf}, ${cn(t)} ${vb(t,'is','are')} out of the playoff race.`:gb>0?`${cn(t)} ${vb(t,'sits','sit')} ${ordW(rk)} in the ${conf}, ${gb===1?'one game':gb%1?`${gb} games`:`${nWord(gb)} games`} out of the last playoff spot with ${nWord(left)} to play.`:`${cn(t)} ${vb(t,'is','are')} ${ordW(rk)} in the ${conf}.`)});
  if(!W&&heat(t)>.3)F.push({s:20,g:'mean',t:`The skid has turned up the heat on ${coachN(t)}.`});
  if(no)F.push({s:22,g:'next',t:W?`Next: ${home?'home against':'at'} ${cn(no)} (${recStr(no)})${no.w-no.l>=3?', the toughest test of the run':no.l-no.w>=3?', a chance to keep it going':''}.`:`Next up: ${home?'home against':'at'} ${cn(no)} (${recStr(no)})${no.l-no.w>=2?', a chance to stop the bleeding':''}.`});
  const facts=wxPick(r,F,4);
  const h=W?lpick(r,[t.l===0?`${cn(t)} ${vb(t,'stays','stay')} perfect at ${recStr(t)}`:`${cn(t)} ${vb(t,'wins','win')} ${nWord(sk.n)} straight`,`${cap1(nWord(sk.n))} in a row for ${cn(t)}`,`${cn(t)} can't stop winning`,`Nobody is hotter than ${cn(t)}`,sk.n>=8?`${cn(t)} ${vb(t,'pushes','push')} the streak to ${nWord(sk.n)}`:`${cn(t)} ${vb(t,'rolls','roll')} on`,`The ${t.name} keep rolling`,`Streak watch: ${cn(t)} ${vb(t,'makes','make')} it ${sk.n}`,`${cn(t)} ${vb(t,'stays','stay')} hot at ${recStr(t)}`,`Winning is a habit in ${t.city}`])
    :lpick(r,[`${possT(t)} losing streak hits ${nWord(sk.n)}`,`${cap1(nWord(sk.n))} straight losses for ${cn(t)}`,`${cn(t)} can't find a win`,`The slide continues in ${t.city}`,`Skid reaches ${sk.n} for ${cn(t)}`,`${cn(t)} ${vb(t,'drops','drop')} another, now ${recStr(t)}`,`No end in sight for the ${t.name}`,`Losses pile up in ${t.city}`]);
  const dek=W?lpick(r,[`Inside the league's hottest run.`,`Who's driving it, and how long it can last.`,no?`Next up: ${cn(no)}.`:`How ${cn(t)} got here.`,`The run, by the numbers.`,`What is behind ${possT(t)} surge.`,`Can anyone slow ${cn(t)} down?`,sk.n>=8?`A streak this long starts to feel historic.`:`${cap1(nWord(sk.n))} straight, and the confidence shows.`])
    :lpick(r,[`What's gone wrong, and what comes next.`,`A look inside the slide.`,no?`Next up: ${cn(no)}.`:`Nothing is working right now.`,`Where it went wrong, and whether it can be fixed.`,`${cap1(nWord(sk.n))} straight losses, and the questions are getting louder.`,`Inside a season going sideways.`]);
  return {k:'streak',tag:W?'Streak':'Skid',s:(W?30:28)+sk.n*2+(t.id===G.user?10:0),h,dek,
    body:[['lead',W?lpick(r,[`${cn(t)} ${vb(t,'has','have')} won ${nWord(sk.n)} straight and ${vb(t,'sits','sit')} at ${recStr(t)}.`,`Make it ${nWord(sk.n)} in a row for ${cn(t)}, now ${recStr(t)}.`,`The wins keep coming for ${cn(t)}: ${nWord(sk.n)} straight, ${recStr(t)} overall.`,`${cn(t)} ${vb(t,'has','have')} not lost in ${nWord(sk.n)} weeks and ${vb(t,'is','are')} up to ${recStr(t)}.`,`${cap1(nWord(sk.n))} games, ${nWord(sk.n)} wins. ${cn(t)} ${vb(t,'is','are')} ${recStr(t)}.`])
      :lpick(r,[`${cn(t)} ${vb(t,'has','have')} dropped ${nWord(sk.n)} straight and ${vb(t,'is','are')} ${recStr(t)}.`,`Another week, another loss for ${cn(t)}: that is ${nWord(sk.n)} straight, and the record is ${recStr(t)}.`,`${cn(t)} ${vb(t,'has','have')} not won in ${nWord(sk.n)} weeks. The record is ${recStr(t)}.`,`The losses keep piling up for ${cn(t)}, now ${recStr(t)} after ${nWord(sk.n)} straight.`])],...facts.map(tagF(F,'mean'))],
    quotes:[[coachN(t),`${cn(t)} general manager`,qpick(r,W?[no?`${cap1(nWord(sk.n))} straight feels good, sure, but ${cn(no)} ${tv(cn(no),"doesn't")} care what we did last month.`:'',`Winning ${nWord(sk.n)} in a row in this league takes the whole roster buying in.`,...QB.streakW]:[no?`${cap1(nWord(sk.n))} straight hurts. ${cn(no)} ${tv(cn(no),'is')} our chance to stop the bleeding and look ourselves in the mirror.`:'',`You don't dodge ${nWord(sk.n)} straight losses. Every person in ${t.city} has to be better.`,...QB.skidL]),'next'],...((W&&qb)?[[fname(qb.p),`QB, ${cn(t)}`,qpick(r,[`When you rattle off ${nWord(sk.n)} straight, everybody walks into the huddle expecting to score.`,...QB.streakQB]),'who']]:[])],

    facts:[[W?'Streak':'Skid',`${W?'W':'L'}${sk.n}`],['Record',recStr(t)],['Conf. rank',ordn(rk)],...(no?[['Next',no.abbr]]:[])],tids:[t.id],act:'team',v:t.id};
}
/* ---------- league-wide weekly stories ---------- */
function weeklyStories(add){
  if(G.phase!=='regular')return;
  const wk=G.week;
  // hot seat
  /* the hot seat is a story, not a weekly column: one every other week at most, and a GM gets a second one only if things got clearly worse */
  let hsT=null;if(wk>=5&&!(G.hsLast&&G.hsLast.y===G.year&&wk-G.hsLast.w<2)){const n=t=>t.hsY===G.year?(t.hsN||0):0;
    const cand=G.teams.filter(t=>t.id!==G.user&&(t.hsW==null||t.hsW<wk-3||t.hsY!==G.year)&&n(t)<2).map(t=>({t,h:heat(t)})).filter(x=>x.h>(tenure(x.t)<=1?.5:.38)&&(n(x.t)===0||x.h>=(x.t.hsH||0)+.12)).sort((a,b)=>b.h-a.h)[0];
    if(cand){const t=cand.t;t.hsN=n(t)+1;t.hsH=cand.h;t.hsW=wk;t.hsY=G.year;G.hsLast={y:G.year,w:wk};hsT=t.id;add(hotseatStory(t,cand.h,wk));}}
  // streaks
  G.teams.forEach(t=>{if(t.id===hsT)return;const sk=wxRun(t.id);if(!sk||sk.n<5)return;const r=seeded(t.id*13+wk);
    if(sk.w&&(sk.n===5||sk.n===8||sk.n>=10))add(runStory(t,sk,r,wk));
    else if(!sk.w&&(sk.n===5||sk.n===8))add(runStory(t,sk,r,wk));});
}

