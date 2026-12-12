/* ---------- Gridiron IQ: the flagship annual season preview that runs before Week 1.
   Uses the exact headline-story editorial architecture (.ar-body.wfx, .fx-h ruled headers, narrative paragraphs,
   grounded quotes, and .fx-card visual bubbles with a top-left .fx-eb title on every single bubble).
   Two core chapters always run (your team blueprint, the championship picture), framed by an opening league
   thesis and a rotating suite of deep analytical modules that avoids repeating recent years' mixes. ---------- */
let GIQ_C=null;
const GIQ_POOL=['quad','swings','qbs','div','games','new','break','rook','mvp','windows','units','contract','age','sos','cap','bold'];
function giqBuild(){
  const y=G.year,u=G.user,U=T(u);if(u==null||u<0||!U)return {order:[],fav3:[],html:'',head:'',dek:'',body:[],segs:[],prev:[],facts:[]};
  const r=seeded(y*7919+31),P=a=>pickS(r,a.filter(Boolean)),pm=new Map(G.players.map(q=>[q.id,q]));
  const rat={};G.teams.forEach(t=>rat[t.id]=teamRatings(t.id));
  const R0=id=>rat[id].ovr,wp=(h,a,neu)=>1/(1+Math.exp(-((R0(h)-R0(a))+(neu?0:1.5))/5.5));
  /* projected wins, strength of schedule */
  const pw={},opp={};G.teams.forEach(t=>{pw[t.id]=0;opp[t.id]=[];});
  G.sched.forEach(wk=>wk.forEach(g=>{const p=wp(g.h,g.a,g.neutral);pw[g.h]+=p;pw[g.a]+=1-p;opp[g.h].push(R0(g.a));opp[g.a].push(R0(g.h));}));
  const N=G.sched.length,rec=id=>{const w=clamp(Math.round(pw[id]),0,N);return `${w}–${N-w}`;};
  const byPW=G.teams.slice().sort((a,b)=>pw[b.id]-pw[a.id]),rkPW=id=>byPW.findIndex(t=>t.id===id)+1;
  const sos={};G.teams.forEach(t=>sos[t.id]=opp[t.id].reduce((s,v)=>s+v,0)/Math.max(1,opp[t.id].length));
  const bySOS=G.teams.slice().sort((a,b)=>sos[b.id]-sos[a.id]);
  /* title chances: rating first, then the road the schedule gives them */
  const ts=G.teams.map(t=>({t,s:R0(t.id)+pw[t.id]*.35})),mx=Math.max(...ts.map(x=>x.s));ts.forEach(x=>x.e=Math.exp((x.s-mx)/2.1));
  const tot=ts.reduce((s,x)=>s+x.e,0);ts.forEach(x=>x.p=x.e/tot);ts.sort((a,b)=>b.p-a.p);
  const pct=v=>v>=.095?Math.round(v*100)+'%':v>=.005?(v*100).toFixed(1).replace(/\.0$/,'')+'%':'<1%';
  const last=t=>(t.hist||[]).slice(-1)[0]||null;
  const gmOfT=id=>(G.gms||[]).find(g=>g.tid===id&&!g.user)||null;
  const bq=z=>z&&z[2]?`<blockquote${qSty(z)}>“${z[2]}”<cite>${z[0]}, ${z[1]}</cite></blockquote>`:'';
  const card=(eb,html)=>`<div class="fx-card gq-card"><div class="fx-eb"><span>${eb}</span></div>${html}</div>`;
  const sec=(title,eb,html,leadP,tailP,quote)=>{
    const ps=a=>(Array.isArray(a)?a:[a]).filter(Boolean).map(t=>`<p>${t}</p>`).join('');
    return `<h4 class="fx-h">${title}</h4>${ps(leadP)}${card(eb,html)}${ps(tailP)}${quote?bq(quote):''}`;
  };
  const tRow=(t,sub,right,extra)=>`<button class="gq-r ${t.id===u?'me':''}" data-act="team" data-v="${t.id}" style="--tc:${fxCol(t)}">${badge(t,'sm')}<span class="gq-n"><b>${t.id===u?'Your '+t.name:cn(t)}</b>${sub?`<small>${sub}</small>`:''}${extra||''}</span>${right!=null?`<em>${right}</em>`:''}</button>`;
  const pRow=(p,sub,right,extra)=>`<button class="gq-r ${p.tid===u?'me':''}" data-act="player" data-v="${p.id}" style="--tc:${p.tid!=null?fxCol(T(p.tid)):'#556'}"><span class="gq-f">${faceSVG(p)}</span><span class="gq-n"><b>${fname(p)}</b><small>${sub}</small>${extra||''}</span>${right!=null?`<em>${right}</em>`:''}</button>`;
  const nm=t=>t.id===u?'your '+t.name:cn(t),Nm=t=>cap1(nm(t)),vb=(t,s1,pl)=>/s$/.test(t.name)&&(t.id===u||cn(t)!==t.city)?pl:s1;   /* "your Falcons" takes a plural verb */
  const POS9=['QB','RB','WR','TE','OL','DL','LB','CB','S'],PN={QB:'Quarterback',RB:'Running back',WR:'Receivers',TE:'Tight end',OL:'Offensive line',DL:'Defensive line',LB:'Linebackers',CB:'Cornerbacks',S:'Safeties'};
  const unit=(id,pos)=>{const a=(rat[id].st1[pos]||[]).filter(q=>q&&q.id>=0);return a.length?a.reduce((s,q)=>s+q.ovr,0)/a.length:40;};
  const rankOf=(f,id)=>G.teams.slice().sort((a,b)=>f(b.id)-f(a.id)).findIndex(t=>t.id===id)+1;
  const od=(()=>{try{return playoffOdds();}catch(e){return {};}})();
  const gameWk=(a,b)=>{for(let i=0;i<G.sched.length;i++){const g=G.sched[i].find(x=>(x.h===a&&x.a===b)||(x.h===b&&x.a===a));if(g)return {i,g};}return null;};
  const vsTxt=(g,me)=>g.h===me?`vs ${T(g.a).abbr}`:`at ${T(g.h).abbr}`;
  const stQB=id=>{const q=rat[id].st1.QB&&rat[id].st1.QB[0];return q&&q.id>=0?pm.get(q.id)||q:null;};
  const chT=G.champ!=null&&G.teams[G.champ]?T(G.champ):null;
  const hist=G.history||[];
  const ringsOf=id=>hist.filter(h=>h.champ===id).length;
  const lastTitleY=id=>{const h=hist.find(z=>z.champ===id);return h?h.year:null;};
  const streakCh=()=>{if(!chT)return 0;let k=0;for(const h of hist){if(h.champ===chT.id)k++;else break;}return k;};
  const M={};

  /* ---- 1. Opening editorial lead: sets the thesis of the entire season ---- */
  const fav=ts[0].t,runner=ts[1].t,closeN=ts.filter(x=>x.p>=ts[0].p*.5).length,chI=chT?ts.findIndex(x=>x.t.id===chT.id):-1,chStreak=streakCh();
  const uLast=last(U),uPO=od[u]?od[u].p:null,uW=Math.round(pw[u]),uQB=stQB(u);
  const topMove=(G.tx||[]).filter(x=>x.y===y).flatMap(x=>x.k==='sign'?[{p:pm.get(x.pid),to:x.tid,how:'signed'}]:x.k==='trade'?[...x.ga.pl.map(z=>({p:pm.get(z.id),to:x.b,how:'traded'})),...x.gb.pl.map(z=>({p:pm.get(z.id),to:x.a,how:'traded'}))]:[]).filter(o=>o.p&&o.p.tid===o.to&&o.p.pos!=='K'&&o.p.pos!=='P').sort((a,b)=>b.p.ovr-a.p.ovr)[0]||null;
  const leadP1=chStreak>=2
    ?P([`The entire league starts ${y} chasing the same ghost. ${cn(chT)} ${vb(chT,'has','have')} won ${nWord(chStreak)} straight ${CUP}s, and every roster move made since February was built with one goal in mind: knocking them off the pedestal.`,`Dynasties bend the whole calendar around them. Coming off ${nWord(chStreak)} consecutive ${CUP} titles, ${cn(chT)} ${vb(chT,'enters','enter')} ${y} with a target on every snap — and ${chI===0?`the numbers still have them on top at ${pct(ts[0].p)}`:`for the first time in years, the model prefers a challenger: ${nm(fav)} at ${pct(ts[0].p)}`}.`])
    :chT
      ?(chI===0?P([`Nobody took the belt from ${cn(chT)} over the summer. The defending champions open ${y} right back at the top of the Gridiron IQ board (${pct(ts[0].p)}), with ${nm(runner)} (${pct(ts[1].p)}) leading the chase pack.`,`Repeating is the hardest trick in football, yet ${cn(chT)} ${vb(chT,'looks','look')} built to try. The champions enter Week 1 as the #1 team in the model${closeN>1?`, though ${nWord(closeN-1)} other club${closeN===2?' sits':'s sit'} within striking distance`:', and no other club has even half their title odds'}.`])
        :P([`A new season rarely agrees with the ending of the last one. ${cn(chT)} won the ${y-1} ${CUP}, yet the model opens ${y} with ${nm(fav)} on top at ${pct(ts[0].p)} and the champions sitting ${ordW(chI+1)}.`,`The ring belongs to ${cn(chT)}, but the preseason favorite's mantle belongs to ${nm(fav)}. With ${closeN>=4?`${nWord(closeN)} genuine contenders crowded near the top`:`a clear separation at the summit between ${nm(fav)} and ${nm(runner)}`}, ${y} shapes up as a ruthless race from Week 1.`]))
      :P([`Every franchise starts ${y} on level ground, at least on paper. Run the rosters and schedules through ten thousand simulations and a clear pecking order emerges: ${nm(fav)} ${vb(fav,'opens','open')} as the team to beat at ${pct(ts[0].p)}${closeN>1?`, with ${nWord(closeN)} clubs carrying legitimate championship equity`:', and no other club has even half those odds'}.`,`Before a single snap is played in ${y}, the math already sees the fault lines. ${Nm(fav)} ${vb(fav,'sits','sit')} at the summit (${pct(ts[0].p)}), ${nm(runner)} ${vb(runner,'is','are')} breathing down their neck (${pct(ts[1].p)}), and the margin between a January bye and an early vacation looks razor-thin.`]);
  const leadP2=[
    uLast?`In ${U.city}, the baseline has shifted after a ${uLast.w}–${uLast.l} finish: the model projects ${cn(U)} for ${rec(u)} (${uPO!=null?pct(uPO)+' playoff odds':''}), ${pw[u]-uLast.w>=2?`one of the sharper projected jumps in the league`:pw[u]-uLast.w<=-2?`a notable step back unless the roster outperforms its raw grades`:`roughly holding serve with a roster that still has something to prove`}.`
      :`For ${cn(U)}, the opening forecast lands at ${rec(u)}${uPO!=null?` and a ${pct(uPO)} shot at the postseason`:''}${uQB?`, with ${fname(uQB)} (${uQB.ovr} OVR) steering the offense`:''}.`,
    topMove?`Elsewhere, the offseason's headline gamble — ${fname(topMove.p)} landing in ${T(topMove.to).city} — immediately tilts the balance of power in the ${CONF_S[T(topMove.to).conf]}.`:''
  ].filter(Boolean).join(' ');
  const favGM=gmOfT(fav.id);
  const leadQ=favGM?[gmName(favGM),`${cn(fav)} general manager`,P([`Preseason polls don't hang banners in ${fav.city}. We like our room, we like our depth, and we'll prove it on Sunday.`,`Being called the favorite in September only means you get everyone's best punch for ${N} straight weeks. We're ready for it.`,`The roster is built for January, not for a preseason projection. Everything starts at 0–0.`])]:null;
  const leadHTML=`<h4 class="fx-h">The ${y} outlook</h4><p>${leadP1}</p><p>${leadP2}</p>${leadQ?bq(leadQ):''}`;

  /* ---- 2. Your team blueprint (always included, with 17-week visual roadmap!) ---- */
  {const myG=G.sched.map((wk,i)=>{const g=wk.find(x=>x.h===u||x.a===u);return g?{i,g,p:g.h===u?wp(g.h,g.a):1-wp(g.h,g.a)}:null;}).filter(Boolean);
    let hard=null,soft=null;for(let i=0;i+2<myG.length;i++){const s=myG[i].p+myG[i+1].p+myG[i+2].p;if(!hard||s<hard.s)hard={i,s};if(!soft||s>soft.s)soft={i,s};}
    const winStr=o=>o?`Weeks ${myG[o.i].i+1}–${myG[o.i+2].i+1} (${[0,1,2].map(k=>vsTxt(myG[o.i+k].g,u)).join(', ')})`:'';
    const ur=POS9.map(p=>({p,rk:rankOf(id=>unit(id,p),u),v:Math.round(unit(u,p))})).sort((a,b)=>a.rk-b.rk),best=ur[0],hole=ur[ur.length-1];
    const swing=myG.slice().sort((a,b)=>Math.abs(a.p-.5)-Math.abs(b.p-.5))[0],po=uPO;
    const offRk=rankOf(id=>rat[id].off,u),defRk=rankOf(id=>rat[id].def,u),sosRk=bySOS.findIndex(t=>t.id===u)+1;
    const hardTx=hard?`Weeks ${myG[hard.i].i+1} through ${myG[hard.i+2].i+1}`:'the midseason stretch';
    const youP1=po==null?`The numbers project ${cn(U)} for ${rec(u)}.`:po>=.72
      ?P([`The model puts ${cn(U)} in the playoffs ${pct(po)} of the time and projects ${uW} wins. The real question in ${U.city} is not whether this roster belongs in January, but whether it can survive ${hardTx} with a top-two seed intact.`,`This is a legitimate contender on paper (${pct(po)} playoff odds, ${ordW(offRk)} offense, ${ordW(defRk)} defense). Your ${PN[best.p].toLowerCase()} (${ordW(best.rk)}) can tilt any game; the ${PN[hole.p].toLowerCase()} (${ordW(hole.rk)}) is the one pressure point opponents will test.`])
      :po>=.36
        ?P([`${cap1(cn(U))} sits squarely on the playoff fault line at ${rec(u)} (${pct(po)}). Every game inside ${hardTx} carries double weight: steal the coin flips and you are playing meaningful football in January; drop them and the margin disappears.`,`A ${uW}-win projection puts ${cn(U)} right in the wild-card scrum. Your ${PN[best.p].toLowerCase()} (${ordW(best.rk)} in the GFL) gives you a real identity, while the ${PN[hole.p].toLowerCase()} (${ordW(hole.rk)}) explains why the model stops short of calling you a lock.`])
        :P([`The simulation is blunt about ${cn(U)}: ${rec(u)} and a ${pct(po)} playoff path. Carrying the league's ${ordW(hole.rk)}-ranked ${PN[hole.p].toLowerCase()} leaves very little margin for error against a ${ordW(sosRk)}-hardest schedule.`,`On paper, ${y} is an evaluation season in ${U.city}. ${best.rk<=12?`The good news is you already have a foundation at ${PN[best.p].toLowerCase()} (${ordW(best.rk)}).`:`Even your strongest group, ${PN[best.p].toLowerCase()}, sits ${ordW(best.rk)}.`} Real progress will be measured by whether the ${PN[hole.p].toLowerCase()} climbs out of the cellar.`]);
    const roadCells=G.sched.map((wk,i)=>{
      const g=wk.find(x=>x.h===u||x.a===u);
      if(!g)return `<span class="gq-rc" style="--c:#64748B" title="Week ${i+1}: Bye"><b>BYE</b><i>${i+1}</i></span>`;
      const p=g.h===u?wp(g.h,g.a):1-wp(g.h,g.a),op=T(g.h===u?g.a:g.h);
      const col=p>=.6?'#3FB950':p>=.43?'#F5B73B':'#F85149';
      return `<span class="gq-rc" style="--c:${col}" title="Wk ${i+1} ${vsTxt(g,u)} (${Math.round(p*100)}%)"><b>${op.abbr}</b><i>${i+1}</i></span>`;
    }).join('');
    const favCnt=myG.filter(x=>x.p>=.5).length;
    const youTail=`Across ${myG.length} games, ${cn(U)} ${vb(U,'is','are')} favored in ${favCnt}${swing?`, with Week ${swing.i+1} (${vsTxt(swing.g,u)}, ${Math.round(swing.p*100)}%) grading out as the purest coin flip on the slate`:''}.`;
    const body=`<div class="gq-big" style="--tc:${fxCol(U)}"><div><b>${rec(u)}</b><span>Projected record</span></div><div><b>${po!=null?pct(po):'—'}</b><span>Playoff odds</span></div><div><b>${pct((ts.find(x=>x.t.id===u)||{p:0}).p)}</b><span>Title odds</span></div></div>
      <div class="gq-kv"><div><span>Offense</span><b>${ordn(offRk)}</b></div><div><span>Defense</span><b>${ordn(defRk)}</b></div><div><span>Schedule</span><b>${ordn(sosRk)}</b></div></div>
      <div class="gq-road-w"><div class="gq-road-h"><span>Week-by-week forecast</span></div><div class="gq-road" style="--n:${G.sched.length}">${roadCells}</div><div class="gq-ql"><span><i style="background:#3FB950"></i>Favored</span><span><i style="background:#F5B73B"></i>Toss-up</span><span><i style="background:#F85149"></i>Underdog</span></div></div>
      <ul class="gq-l"><li><i class="up"></i><span><b>Identity.</b> ${PN[best.p]} ${['QB','RB','TE','OL','DL'].includes(best.p)?'ranks':'rank'} ${ordW(best.rk)} in the league (${best.v} avg).</span></li><li><i class="dn"></i><span><b>Pressure point.</b> ${PN[hole.p]} ${['QB','RB','TE','OL','DL'].includes(hole.p)?'sits':'sit'} ${ordW(hole.rk)} (${hole.v} avg).</span></li>
      ${hard?`<li><i class="dn"></i><span><b>Toughest gauntlet.</b> ${winStr(hard)}.</span></li>`:''}${soft&&soft.i!==(hard&&hard.i)?`<li><i class="up"></i><span><b>Best runway.</b> ${winStr(soft)}.</span></li>`:''}
      ${swing?`<li><i class="sw"></i><span><b>Swing game.</b> Week ${swing.i+1} ${vsTxt(swing.g,u)} (${Math.round(swing.p*100)}% win prob).</span></li>`:''}</ul>`;
    M.you=sec(`Your ${U.name}`,`${U.city} season blueprint`,body,youP1,youTail);}

  /* ---- 3. Championship picture / Title odds (always included) ---- */
  {const top=ts.slice(0,6),mxp=top[0].p,meI=ts.findIndex(x=>x.t.id===u);
    const tierOf=x=>x.p>=mxp*.72?'Favorite':x.p>=mxp*.42?'Contender':'Dark horse';
    const row=(x,i)=>{const rg=ringsOf(x.t.id),tag=tierOf(x);
      return `<button class="gq-o ${x.t.id===u?'me':''}" data-act="team" data-v="${x.t.id}" style="--tc:${fxCol(x.t)};--w:${Math.max(4,Math.round(x.p/mxp*100))}%"><span class="gq-rk">${i+1}</span>${badge(x.t,'sm')}<span class="gq-n"><b>${x.t.id===u?'Your '+x.t.name:cn(x.t)}</b><small>${rec(x.t.id)} proj · ${tag}${rg?` · ${rg}× champ`:''}</small><i class="gq-bar"><i></i></i></span><em>${pct(x.p)}</em></button>`;};
    const t3=ts.slice(0,3).reduce((a,x)=>a+x.p,0);
    const drought=top.find(x=>hist.length>=4&&!lastTitleY(x.t.id));
    const oddsP1=P([`${Nm(ts[0].t)} ${vb(ts[0].t,'opens','open')} as the favorite at ${pct(ts[0].p)}, yet the field still wins this simulation ${Math.round((1-ts[0].p)*100)} times out of 100.`,`The top three clubs — ${nm(ts[0].t)}, ${nm(ts[1].t)}, and ${nm(ts[2].t)} — combine for ${pct(t3)} of the championship equity. Roughly ${Math.max(2,Math.round((1-t3)*10))} seasons in 10, the trophy goes to someone further down the board.`]);
    const oddsTail=[chT&&chI>=0?(chI===0?`The defending champion ${cn(chT)} ${tv(cn(chT),'starts')} right where it finished: alone at #1.`:chI<=3?`Defending champion ${cn(chT)} ${tv(cn(chT),'opens')} ${ordW(chI+1)} — respected, not untouchable.`:`Defending champion ${cn(chT)} ${tv(cn(chT),'opens')} only ${ordW(chI+1)}, a loud signal that the model doubts a repeat.`):'',drought?`Watch ${cn(drought.t)} (${pct(drought.p)}): still hunting its first ${CUP} of the modern era, and carrying its cleanest roster yet.`:''].filter(Boolean).join(' ');
    M.odds=sec('The championship picture','Preseason title odds',top.map(row).join('')+(meI>=6?`<div class="gq-gap">• • •</div>${row(ts[meI],meI)}`:''),oddsP1,oddsTail);}

  /* ---- 4. Offense vs. Defense Quadrant Scatter Map ---- */
  {const offs=G.teams.map(t=>rat[t.id].off),defs=G.teams.map(t=>rat[t.id].def);
    const avgO=offs.reduce((a,b)=>a+b,0)/offs.length,avgD=defs.reduce((a,b)=>a+b,0)/defs.length;
    const spanO=Math.max(4,...offs.map(v=>Math.abs(v-avgO)))*1.12;
    const spanD=Math.max(4,...defs.map(v=>Math.abs(v-avgD)))*1.12;
    /* Symmetric plot bounds so the league-average dotted cross sits dead-center in the chart */
    const xL=22,xR=298,yT=18,yB=246,cx0=(xL+xR)/2,cy0=(yT+yB)/2;
    const sx=v=>cx0+((v-avgO)/spanO)*((xR-xL)/2-12);
    const sy=v=>cy0-((v-avgD)/spanD)*((yB-yT)/2-22);
    const glass=G.teams.slice().sort((a,b)=>(rat[b.id].off-rat[b.id].def)-(rat[a.id].off-rat[a.id].def))[0];
    const iron=G.teams.slice().sort((a,b)=>(rat[b.id].def-rat[b.id].off)-(rat[a.id].def-rat[a.id].off))[0];
    const sz=15,minDist=18.5;
    const pts=G.teams.map((t,idx)=>{const ox=sx(rat[t.id].off),oy=sy(rat[t.id].def);return {t,ox,oy,x:ox,y:oy,idx};});
    /* Iterative de-overlap pass so all 32 team logos stay faithful to their ratings without overlapping */
    for(let it=0;it<48;it++){
      for(let i=0;i<pts.length;i++){
        for(let j=i+1;j<pts.length;j++){
          let dx=pts[j].x-pts[i].x,dy=pts[j].y-pts[i].y,d=Math.hypot(dx,dy);
          if(d<minDist){
            if(d<.01){const a=((pts[i].idx*37+pts[j].idx*17)%360)*Math.PI/180;dx=Math.cos(a);dy=Math.sin(a);d=1;}
            const push=(minDist-d)*.52,ux=dx/d,uy=dy/d;
            pts[i].x-=ux*push;pts[i].y-=uy*push;pts[j].x+=ux*push;pts[j].y+=uy*push;
          }
        }
      }
      const pull=it<28?.07:0;
      for(const pt of pts){
        if(pull){pt.x+=(pt.ox-pt.x)*pull;pt.y+=(pt.oy-pt.y)*pull;}
        pt.x=clamp(pt.x,xL+sz*.5+2,xR-sz*.5-2);
        pt.y=clamp(pt.y,yT+14+sz*.5,yB-14-sz*.5);
      }
    }
    const inner=s=>s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
    const logos=pts.slice().sort((a,b)=>(a.t.id===u?1:0)-(b.t.id===u?1:0)).map(pt=>
      `<g><title>${cn(pt.t)} (${Math.round(rat[pt.t.id].off)} OFF / ${Math.round(rat[pt.t.id].def)} DEF)</title><svg x="${(pt.x-sz/2).toFixed(1)}" y="${(pt.y-sz/2).toFixed(1)}" width="${sz}" height="${sz}" viewBox="0 0 64 64">${inner(logoSVG(pt.t))}</svg></g>`
    ).join('');
    const svg=`<svg class="gq-quad" viewBox="0 0 320 264" role="img" aria-label="Offense vs defense map">
      <line x1="${cx0}" y1="${yT}" x2="${cx0}" y2="${yB}" stroke="currentColor" stroke-opacity=".2" stroke-dasharray="3 3"/>
      <line x1="${xL}" y1="${cy0}" x2="${xR}" y2="${cy0}" stroke="currentColor" stroke-opacity=".2" stroke-dasharray="3 3"/>
      <text x="${xR-2}" y="${yT+10}" text-anchor="end" font-size="8.5" font-weight="800" fill="currentColor" opacity=".55" style="font-family:var(--display);letter-spacing:.08em">COMPLETE CONTENDERS</text>
      <text x="${xL+2}" y="${yT+10}" text-anchor="start" font-size="8.5" font-weight="800" fill="currentColor" opacity=".55" style="font-family:var(--display);letter-spacing:.08em">DEFENSE-FIRST</text>
      <text x="${xR-2}" y="${yB-4}" text-anchor="end" font-size="8.5" font-weight="800" fill="currentColor" opacity=".55" style="font-family:var(--display);letter-spacing:.08em">OFFENSE-FIRST</text>
      <text x="${xL+2}" y="${yB-4}" text-anchor="start" font-size="8.5" font-weight="800" fill="currentColor" opacity=".55" style="font-family:var(--display);letter-spacing:.08em">REBUILDING</text>
      <text x="${cx0}" y="258" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" opacity=".5" style="font-family:var(--display);letter-spacing:.1em">OFFENSE RATING →</text>
      <text x="11" y="${cy0}" text-anchor="middle" font-size="8.5" font-weight="700" fill="currentColor" opacity=".5" transform="rotate(-90 11 ${cy0})" style="font-family:var(--display);letter-spacing:.1em">DEFENSE RATING →</text>
      ${logos}</svg>`;
    const uQuad=rat[u].off>=avgO&&rat[u].def>=avgD?'sits in the coveted top-right quadrant — above average on both sides of the ball':rat[u].off>=avgO?'leans heavily on its offense to outscore defensive flaws':rat[u].def>=avgD?'is built to win ugly with a top-half defense carrying a work-in-progress attack':'starts in the bottom-left rebuilding box, needing growth on both sides';
    const qP=`Balance wins in January, and plotting every club's offense against its defense shows who actually has it. ${Nm(U)} ${uQuad}. Meanwhile, ${nm(glass)} ${vb(glass,'shapes','shape')} up as the league's most offense-first roster (${Math.round(rat[glass.id].off)} OFF / ${Math.round(rat[glass.id].def)} DEF), while ${nm(iron)} will try to drag opponents into 17–13 rock fights (${Math.round(rat[iron.id].def)} DEF).`;
    M.quad=sec('The league power map','Offense vs. defense map',svg,qP);}

  /* ---- 5. NEW: Risers & Regression Watch (Year 2+) ---- */
  {const withPrev=G.teams.map(t=>{const L=last(t);return L?{t,L,d:pw[t.id]-L.w}:null;}).filter(Boolean);
    if(withPrev.length>=16){
      const risers=withPrev.slice().sort((a,b)=>b.d-a.d).slice(0,3);
      const fallers=withPrev.slice().sort((a,b)=>a.d-b.d).slice(0,3);
      const sRow=(o,up)=>tRow(o.t,`${o.L.w}–${o.L.l} last year → ${rec(o.t.id)} proj`,`<span class="gq-sw ${up?'up':'dn'}">${up?'+':''}${o.d.toFixed(1)} W</span>`);
      const body=`<div class="gq-dv"><div class="gq-dh">Biggest projected risers</div>${risers.map(o=>sRow(o,true)).join('')}</div>
        <div class="gq-dv"><div class="gq-dh">Regression watch</div>${fallers.map(o=>sRow(o,false)).join('')}</div>`;
      const sP=`Last year's standings lie more often than front offices admit. ${Nm(risers[0].t)} ${vb(risers[0].t,'grades','grade')} out as the league's sharpest climber after going ${risers[0].L.w}–${risers[0].L.l} a season ago — the model sees a +${risers[0].d.toFixed(1)}-win leap to ${rec(risers[0].t.id)}. On the flip side, ${nm(fallers[0].t)} (${fallers[0].L.w}–${fallers[0].L.l} in ${y-1}) faces the steepest gravity check in football.`;
      M.swings=sec('Risers and regression watch','Projected win swings',body,sP);}}

  /* ---- 6. NEW: Quarterback Hierarchy ---- */
  {const qbs=G.teams.map(t=>{const q=stQB(t.id);return q?{p:q,t,s:q.ovr+(q.pot||q.ovr)*.12}:null;}).filter(Boolean).sort((a,b)=>b.s-a.s);
    if(qbs.length>=8){
      const top5=qbs.slice(0,5),meQ=qbs.findIndex(x=>x.t.id===u);
      const qRow=(x,i)=>pRow(x.p,`${x.t.abbr} · age ${x.p.age} · ${rec(x.t.id)} proj · #${i+1} QB`,x.p.ovr);
      const body=top5.map(qRow).join('')+(meQ>=5?`<div class="gq-gap">• • •</div>${qRow(qbs[meQ],meQ)}`:'');
      const uLine=meQ>=0?(meQ<5?`${fname(qbs[meQ].p)} puts ${cn(U)} right inside the elite tier at #${meQ+1}.`:meQ<14?`${fname(qbs[meQ].p)} ranks ${ordW(meQ+1)} on this board — good enough to win with the right supporting cast around him.`:`${fname(qbs[meQ].p)} checks in ${ordW(meQ+1)} among starters, leaving ${cn(U)} hunting for answers or a breakout at the most important spot on the field.`):'';
      const qP=`Every playoff bracket eventually turns into a quarterback audit. ${fname(qbs[0].p)} (${qbs[0].p.ovr} OVR) sits atop the hierarchy for ${cn(qbs[0].t)}, with ${fname(qbs[1].p)} (${qbs[1].p.ovr}) right behind him. ${uLine}`;
      M.qbs=sec('The quarterback hierarchy','Starting quarterback index',body,qP);}}

  /* ---- 7. Division races: yours + the league's tightest/wildest race ---- */
  {const divs=[];for(let c=0;c<2;c++)for(let d=0;d<4;d++){const L=G.teams.filter(t=>t.conf===c&&t.div===d).sort((a,b)=>pw[b.id]-pw[a.id]);divs.push({c,d,L,gap:pw[L[0].id]-pw[L[1].id],sum:L.reduce((s,t)=>s+pw[t.id],0)});}
    const mineD=divs.find(x=>x.c===U.conf&&x.d===U.div);
    const byGap=r()<.5,others=divs.filter(x=>!(x.c===U.conf&&x.d===U.div)).sort((a,b)=>byGap?a.gap-b.gap:b.sum-a.sum);
    const otherD=others[0];
    const dBox=o=>{const mxW=Math.max(10,...o.L.map(t=>pw[t.id]));
      return `<div class="gq-dv"><div class="gq-dh">${CONF_S[o.c]} ${DIV_N[o.d]}</div>${o.L.map((t,i)=>tRow(t,i===0?'Projected champion':`${(pw[o.L[0].id]-pw[t.id]).toFixed(1)} GB`,rec(t.id),`<i class="gq-bar"><i style="--w:${Math.round(pw[t.id]/mxW*100)}%"></i></i>`)).join('')}</div>`;};
    const dTx=o=>o.gap<.65?`The ${CONF_S[o.c]} ${DIV_N[o.d]} is a dead heat between ${nm(o.L[0])} and ${nm(o.L[1])}, with less than a game separating the top two.`
      :o.gap>=2.2?`${Nm(o.L[0])} ${vb(o.L[0],'owns','own')} the clearest runway in the ${CONF_S[o.c]} ${DIV_N[o.d]}, projected ${o.gap.toFixed(1)} wins clear of ${nm(o.L[1])}.`
      :`${Nm(o.L[0])} ${vb(o.L[0],'gets','get')} the nod in the ${CONF_S[o.c]} ${DIV_N[o.d]}, though ${nm(o.L[1])} ${vb(o.L[1],'stays','stay')} close enough to make December uncomfortable.`;
    M.div=sec('Division races','Projected division standings',dBox(mineD)+dBox(otherD),dTx(mineD)+' '+dTx(otherD));}

  /* ---- 8. Games to circle (upgraded with split win-probability bars!) ---- */
  {const out=[],seen=new Set(),add=(x,why)=>{if(!x||seen.has(x.g.id)||out.length>=4)return;seen.add(x.g.id);
      const A=T(x.g.a),H=T(x.g.h),hp=Math.round(wp(x.g.h,x.g.a,x.g.neutral)*100),ap=100-hp;
      out.push(`<div class="gq-g"><div class="gq-gt"><span class="gq-wk">WK<b>${x.i+1}</b></span><span class="gq-gm">${badge(A,'sm')}<i>at</i>${badge(H,'sm')}</span><span class="gq-n"><b>${A.abbr} at ${H.abbr}</b><small>${why}</small></span></div>
        <div class="gq-gwp"><b>${ap}%</b><div class="fx-wp"><i style="width:${ap}%;background:${fxCol(A)}"></i><i style="width:${hp}%;background:${fxCol(H)}"></i></div><b>${hp}%</b></div></div>`);};
    const h=hist.find(z=>z.year===y-1);if(h&&h.ru!=null)add(gameWk(h.champ,h.ru),`Rematch of last season's ${CUP}.`);
    const mine=G.sched.map((wk,i)=>{const g=wk.find(x=>x.h===u||x.a===u);return g?{i,g,p:g.h===u?wp(g.h,g.a):1-wp(g.h,g.a)}:null;}).filter(Boolean).sort((a,b)=>a.p-b.p)[0];
    if(mine)add(mine,`Your toughest test on paper: ${Math.round(mine.p*100)}% to win.`);
    const tr=(G.tx||[]).filter(x=>x.k==='trade'&&x.y===y).flatMap(x=>[...x.ga.pl.map(z=>({z,from:x.a})),...x.gb.pl.map(z=>({z,from:x.b}))]).map(o=>({p:pm.get(o.z.id),from:o.from})).filter(o=>o.p&&o.p.tid!=null&&o.p.tid!==o.from&&o.p.ovr>=79).sort((a,b)=>b.p.ovr-a.p.ovr)[0];
    if(tr)add(gameWk(tr.p.tid,tr.from),`Revenge game: ${fname(tr.p)} faces ${cn(T(tr.from))}, the club that dealt him.`);
    const all=G.sched.flatMap((wk,i)=>wk.map(g=>({i,g,s:R0(g.h)+R0(g.a)-Math.abs(R0(g.h)-R0(g.a))*.35}))).sort((a,b)=>b.s-a.s);
    add(all[0],`Heavyweight clash between two of the league's deepest rosters.`);
    add(all.find(x=>T(x.g.h).conf===T(x.g.a).conf&&T(x.g.h).div===T(x.g.a).div),`Division title implications written all over it.`);
    add(all[1],`Two genuine contenders measuring each other early.`);
    if(out.length>=2)M.games=sec('Games to circle','Marquee dates on the calendar',out.join(''),P([`Not every Sunday carries the same weight. If ${y} had a table of contents, these ${out.length} matchups would be the chapters.`,`Circle these dates now: tiebreakers, revenge games, and heavyweight measuring sticks that will echo in January.`])+(mine?` For ${cn(U)}, Week ${mine.i+1} is the litmus test at ${Math.round(mine.p*100)}% win probability.`:''));}

  /* ---- 9. New addresses (with revenge-game calendar check & GM quote!) ---- */
  {const adds=[];(G.tx||[]).filter(x=>x.y===y).forEach(x=>{if(x.k==='sign'){const q=pm.get(x.pid);if(q&&q.tid===x.tid)adds.push({p:q,how:'free agency',from:null});}
      if(x.k==='trade')[[x.ga.pl,x.b,x.a],[x.gb.pl,x.a,x.b]].forEach(([L,to,fr])=>L.forEach(z=>{const q=pm.get(z.id);if(q&&q.tid===to)adds.push({p:q,how:'trade',from:fr});}));});
    const c=adds.filter(o=>o.p.pos!=='K'&&o.p.pos!=='P').sort((a,b)=>b.p.ovr-a.p.ovr).filter((o,i,a)=>a.findIndex(z=>z.p.id===o.p.id)===i).slice(0,4);
    if(c.length>=2){
      const rev=o=>o.from!=null&&gameWk(o.p.tid,o.from)?` · faces ${T(o.from).abbr} Wk ${gameWk(o.p.tid,o.from).i+1}`:'';
      const headG=gmOfT(c[0].p.tid);
      const q=headG?[gmName(headG),`${cn(T(c[0].p.tid))} general manager`,P([`You don't get many chances to add a player like ${fname(c[0].p)}. When the door opened, we kicked it down.`,`${fname(c[0].p)} changes how opponents have to game-plan for us starting Week 1.`])]:null;
      M.new=sec('Biggest offseason swings','New addresses',c.map(o=>pRow(o.p,`${o.p.pos} · ${cn(T(o.p.tid))} · via ${o.how}${rev(o)}`,o.p.ovr)).join(''),`The biggest star wearing new colors this fall is ${fname(c[0].p)}, ${c[0].how==='trade'?'acquired by trade':'landed in free agency'} by ${cn(T(c[0].p.tid))}. ${rkPW(c[0].p.tid)<=8?`He walks straight into a contender, where anything short of a deep playoff run will feel like an unfinished swing.`:`He joins a roster ranked ${ordW(rkPW(c[0].p.tid))} in projected wins, tasked with accelerating the whole timeline.`}`,null,q);}}

  /* ---- 10. Breakout watch (with visual OVR->POT growth meter) ---- */
  {const st=new Set();G.teams.forEach(t=>Object.values(rat[t.id].st1).forEach(a=>(a||[]).forEach(q=>{if(q&&q.id>=0)st.add(q.id);})));
    const c=G.players.filter(p=>p.tid!=null&&st.has(p.id)&&p.age<=24&&p.rk!==y&&(p.pot||p.ovr)-p.ovr>=4&&p.ovr>=68&&p.ovr<=85&&p.pos!=='K'&&p.pos!=='P').map(p=>({p,s:(p.pot-p.ovr)+p.ovr*.09+(p.tid===u?2.5:0)+r()*2.5})).sort((a,b)=>b.s-a.s).slice(0,4);
    if(c.length>=2){
      const meter=p=>`<div class="gq-pot"><span><i class="p" style="width:${Math.min(100,p.pot)}%"></i><i class="o" style="width:${Math.min(100,p.ovr)}%"></i></span></div>`;
      M.break=sec('Breakout watch','Next wave of stars',c.map(({p})=>pRow(p,`${p.pos} · ${T(p.tid).abbr} · age ${p.age}`,`${p.ovr}<i>→</i>${p.pot}`,meter(p))).join(''),`${fname(c[0].p)} is only ${c[0].p.age}, already locked into a starting role for ${cn(T(c[0].p.tid))}, and scouts still see ${c[0].p.pot-c[0].p.ovr} points of ceiling left to unlock. ${c[0].p.tid===u?`If he takes that leap for you this fall, your whole ceiling shifts.`:`Breakouts like these are the hidden currency that swings division titles by November.`}`);}}

  /* ---- 11. Immediate impact rookies ---- */
  {const lg=(G.draftRecap&&G.draftRecap.y===y?G.draftRecap.log:[]),nOf=id=>{const l=lg.find(z=>z.pid===id);return l?l.n:null;};
    const c=G.players.filter(p=>p.tid!=null&&p.rk===y&&p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,4);
    const rkSteal=c.find(p=>(nOf(p.id)||0)>=15);
    if(c.length>=2)M.rook=sec('Immediate impact rookies','Day-one rookies',c.map(p=>pRow(p,`${p.pos} · ${T(p.tid).abbr}${nOf(p.id)?` · pick #${nOf(p.id)}`:''}${p.col?` · ${p.col}`:''}`,p.ovr)).join(''),`${fname(c[0])} arrives as the most pro-ready rookie in the ${y} class at ${c[0].ovr} OVR.${rkSteal&&rkSteal!==c[0]?` Keep a close eye on ${fname(rkSteal)}: ${nOf(rkSteal.id)-1} picks came off the board before ${cn(T(rkSteal.tid))} stole him, and he is already grading out at ${rkSteal.ovr}.`:` Rookie of the Year usually belongs to the first-year starter who commands snaps from opening kickoff, and he is set to do exactly that.`}`);}

  /* ---- 12. Early MVP board (with horizontal odds bars + non-QB superstar check) ---- */
  {const qC=G.teams.map(t=>{const q=stQB(t.id);return q?{p:q,s:q.ovr+pw[t.id]*.9}:null;}).filter(Boolean);
    const skillC=G.players.filter(p=>p.tid!=null&&['RB','WR','DL','LB'].includes(p.pos)&&p.ovr>=91&&pw[p.tid]>=9).map(p=>({p,s:p.ovr-3+pw[p.tid]*.75}));
    const c=[...qC,...skillC].sort((a,b)=>b.s-a.s).filter((o,i,a)=>a.findIndex(z=>z.p.id===o.p.id)===i).slice(0,4);
    if(c.length>=3){
      const m=c[0].s,e=c.map(x=>Math.exp((x.s-m)/3)),E=e.reduce((s,v)=>s+v,0)*1.75,mxP=e[0]/E;
      const nonQB=c.find((x,i)=>i>0&&x.p.pos!=='QB');
      M.mvp=sec('Early MVP board','Preseason MVP odds',c.map((x,i)=>pRow(x.p,`${x.p.pos} · ${T(x.p.tid).abbr} · ${x.p.ovr} OVR · ${rec(x.p.tid)} proj`,pct(e[i]/E),`<i class="gq-bar"><i style="--w:${Math.round((e[i]/E)/mxP*100)}%"></i></i>`)).join(''),`${c[0].p.pos==='QB'?`MVP voters almost always marry elite quarterback play to a division title, and ${fname(c[0].p)} checks both boxes for ${cn(T(c[0].p.tid))}`:`For once the early MVP favorite is not a quarterback: ${fname(c[0].p)} (${c[0].p.pos}) is dominant enough to lead the board for ${cn(T(c[0].p.tid))}`}${c[0].p.tid===u?' — giving you the preseason frontrunner':''}.${nonQB?` Don't overlook ${fname(nonQB.p)} (${nonQB.p.pos}), who is dominant enough to break the quarterback monopoly.`:` At ${pct(e[2]/E)}, ${fname(c[2].p)} looks like the best value on the board.`}`);}}

  /* ---- 13. NEW: Championship Windows (Youngest Cores vs. Win-Now Veterans) ---- */
  {const avgAge=id=>{const st=Object.values(rat[id].st1).flat().filter(q=>q&&q.id>=0);return st.length?st.reduce((s,q)=>s+(q.age||26),0)/st.length:26;};
    const ages=G.teams.map(t=>({t,a:avgAge(t.id)})).sort((a,b)=>a.a-b.a);
    const uAge=ages.find(x=>x.t.id===u),uAgeRk=ages.findIndex(x=>x.t.id===u)+1;
    const young=ages.slice(0,3),old=ages.slice(-3).reverse();
    const aRow=x=>tRow(x.t,`${rec(x.t.id)} proj · ${Math.round(R0(x.t.id))} OVR`,`${x.a.toFixed(1)} yrs`);
    const body=`<div class="gq-dv"><div class="gq-dh">Youngest ascending cores</div>${young.map(aRow).join('')}</div>
      <div class="gq-dv"><div class="gq-dh">Oldest win-now rosters</div>${old.map(aRow).join('')}</div>`;
    const wP=`Every front office is racing a different clock. ${Nm(young[0].t)} ${vb(young[0].t,'fields','field')} the youngest starting lineup in football at ${young[0].a.toFixed(1)} years old, while ${nm(old[0].t)} (${old[0].a.toFixed(1)} avg) is clearly pushing every chip into the ${y} window. Your ${U.name} starters average ${uAge.a.toFixed(1)} years (${ordW(uAgeRk)} youngest in the league).`;
    M.windows=sec('Championship windows','Roster age curve',body,wP);}

  /* ---- 14. Best units in football (all 6 position groups) ---- */
  {const bestBy=f=>G.teams.slice().sort((a,b)=>f(b.id)-f(a.id))[0],tile=(l,t,v)=>`<button class="gq-t" data-act="team" data-v="${t.id}" style="--tc:${fxCol(t)}">${badge(t,'sm')}<small>${l}</small><b>${t.id===u?'Your '+t.name:t.name}</b><em>${v}</em></button>`;
    const pool=[['Best offense',id=>rat[id].off],['Best defense',id=>rat[id].def],['Best O-line',id=>unit(id,'OL')],['Best pass rush',id=>unit(id,'DL')],['Best secondary',id=>(unit(id,'CB')+unit(id,'S'))/2],['Best receivers',id=>unit(id,'WR')]];
    const bo=bestBy(pool[0][1]),bd=bestBy(pool[1][1]),br=bestBy(pool[3][1]);
    M.units=sec('Best units in football','League-best position groups',`<div class="gq-ts">${pool.map(([l,f])=>{const t=bestBy(f);return tile(l,t,Math.round(f(t.id)));}).join('')}</div>`,bo.id===bd.id?`${Nm(bo)} ${vb(bo,'owns','own')} both the #1 offense and the #1 defense on paper — the clearest superteam blueprint in the GFL.`:`${Nm(bo)} ${vb(bo,'brings','bring')} the league's most dangerous offense (${Math.round(rat[bo.id].off)}) while ${nm(bd)} ${vb(bd,'sets','set')} the defensive standard (${Math.round(rat[bd.id].def)}). ${gameWk(bo.id,bd.id)?`Circle Week ${gameWk(bo.id,bd.id).i+1}, when strength collides with strength.`:bo.conf===bd.conf?`They do not meet in the regular season, so only the ${CONF_S[bo.conf]} playoffs could bring them together.`:`They won't cross paths unless both survive to the ${CUP}.`} In the trenches, ${nm(br)} ${vb(br,'fields','field')} the fiercest pass rush in football.`);}

  /* ---- 15. NEW: Contract-Year Stars ("Playing for the bag") ---- */
  {const c=G.players.filter(p=>p.tid!=null&&p.yrs<=1&&p.ovr>=82&&p.age<=31&&p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,4);
    if(c.length>=2){
      const cP=`Nothing sharpens a player's focus like an expiring contract. ${fname(c[0])} (${c[0].ovr} OVR, age ${c[0].age}) enters the final year of his deal in ${T(c[0].tid).city}, and ${capRoom(c[0].tid)>=22?`${cn(T(c[0].tid))} ${tv(cn(T(c[0].tid)),'has')} ${money(capRoom(c[0].tid))} in space to keep him off the open market if it moves fast.`:`with only ${money(capRoom(c[0].tid))} in cap room, ${cn(T(c[0].tid))} could be forced into a brutal decision come March.`}`;
      M.contract=sec('Playing for the bag','Contract-year stars',c.map(p=>pRow(p,`${p.pos} · ${T(p.tid).abbr} · age ${p.age} · ${money(p.salary||0)}/yr`,p.ovr)).join(''),cP);}}

  /* ---- 16. Still got it / Final chapters ---- */
  {const c=G.players.filter(p=>p.tid!=null&&p.age>=33&&p.ovr>=79&&p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,4);
    if(c.length>=2){
      const pRings=p=>(p.hist||[]).filter(h=>h.ch).length;
      M.age=sec('The final chapters','Veterans still defying time',c.map(p=>{const rg=pRings(p);return pRow(p,`${p.pos} · ${T(p.tid).abbr} · age ${p.age}${rg?` · ${rg}× champ`:' · still chasing a ring'}${p.yrs<=1?' · final year':''}`,p.ovr);}).join(''),`${fname(c[0])} is ${c[0].age} and still grading out at ${c[0].ovr} OVR for ${cn(T(c[0].tid))}. ${pRings(c[0])?`He already owns ${nWord(pRings(c[0]))} ring${pRings(c[0])===1?'':'s'}, yet he is still playing at an All-Pro clip.`:`Every season past 33 is borrowed time, and this may be his cleanest remaining shot at a ${CUP}.`}`);}}

  /* ---- 17. Schedule luck ---- */
  {const col=(L,l)=>`<div class="gq-dv"><div class="gq-dh">${l}</div>${L.map(t=>tRow(t,`${rec(t.id)} proj · ${sos[t.id].toFixed(1)} avg opp`,ordn(bySOS.findIndex(z=>z.id===t.id)+1))).join('')}</div>`;
    const uSos=bySOS.findIndex(t=>t.id===u)+1;
    M.sos=sec('Schedule breaks','Strength of schedule',col(bySOS.slice(0,3),'Hardest slates')+col(bySOS.slice(-3).reverse(),'Easiest slates'),`Before a whistle blows, the calendar has already handed out advantages. ${Nm(bySOS[0])} ${vb(bySOS[0],'stares','stare')} down the league's nastiest gauntlet (${bySOS[0].abbr}: ${sos[bySOS[0].id].toFixed(1)} average opponent rating), while ${nm(bySOS[bySOS.length-1])} drew the gentlest path. ${uSos<=10?`${cap1(cn(U))} drew a brutal road (${ordW(uSos)} hardest) — worth a game or two of friction.`:uSos>=23?`${cap1(cn(U))} caught a real break at ${ordW(uSos)} hardest.`:`${cap1(cn(U))} landed right in the middle of the pack (${ordW(uSos)}).`}`);}

  /* ---- 18. Cap flexibility ---- */
  {const L=G.teams.slice().sort((a,b)=>capRoom(b.id)-capRoom(a.id)),col=(A,l)=>`<div class="gq-dv"><div class="gq-dh">${l}</div>${A.map(t=>tRow(t,`${rec(t.id)} proj`,money(capRoom(t.id)))).join('')}</div>`;
    M.cap=sec('Deadline war chests','Salary cap flexibility',col(L.slice(0,3),'Most cap room')+col(L.slice(-3).reverse(),'Tightest against the cap'),`Rosters in September are rarely the rosters that play in January. ${L[0].id===u?'You carry':Nm(L[0])+' '+vb(L[0],'carries','carry')} a league-high ${money(capRoom(L[0].id))} in cap space, making ${L[0].id===u?'you':'them'} the heavyweight buyer to watch before the trade deadline. At the other extreme, ${nm(L[L.length-1])} ${vb(L[L.length-1],'sits','sit')} tight at ${money(capRoom(L[L.length-1].id))}: what is in the building today is what they will ride with.`);}

  /* ---- 19. Bold calls (4 sharp, specific league-aware calls) ---- */
  {const B=[],inPO=id=>rkPW(id)<=14;
    const riser=byPW.filter(t=>{const L=last(t);return L&&L.w<=6&&rkPW(t.id)<=14&&t.id!==u;})[0];if(riser)B.push(`${cn(riser)} ${vb(riser,'leaps','leap')} from ${last(riser).w}–${last(riser).l} straight into the playoff bracket.`);
    const faller=byPW.slice().reverse().filter(t=>{const L=last(t);return L&&L.w>=10&&rkPW(t.id)>=17&&t.id!==u;})[0];if(faller)B.push(`${cn(faller)} ${vb(faller,'misses','miss')} January altogether just one year after winning ${plz(last(faller).w,'game')}.`);
    const rk=G.players.filter(p=>p.tid!=null&&p.rk===y&&AW_N[p.pos]).sort((a,b)=>b.ovr-a.ovr)[Math.floor(r()*2)];if(rk)B.push(`${fname(rk)} of ${cn(T(rk.tid))} ${tv(cn(T(rk.tid)),'runs')} away with Rookie of the Year.`);
    const topW=pw[byPW[0].id];B.push(topW<11.5?`No franchise cracks ${Math.round(topW)+2} wins — this turns into the wildest parity race in years.`:`${cn(byPW[0])} ${vb(byPW[0],'wins','win')} at least ${Math.round(topW)} games and locks up the #1 seed.`);
    let tight=null;for(let c=0;c<2;c++)for(let d=0;d<4;d++){const L=G.teams.filter(t=>t.conf===c&&t.div===d).sort((a,b)=>pw[b.id]-pw[a.id]),gap=pw[L[0].id]-pw[L[2].id];if(!tight||gap<tight.gap)tight={c,d,gap};}
    if(tight)B.push(`Three teams stay alive in the ${CONF_S[tight.c]} ${DIV_N[tight.d]} until the final Sunday.`);
    if(chT&&chT.id!==u)B.push(rkPW(chT.id)<=4?`${cn(chT)} ${vb(chT,'reaches','reach')} the ${CUP} again with a real chance to defend the crown.`:`${cn(chT)} ${vb(chT,'suffers','suffer')} a title hangover and fails to even win its division.`);
    const uCall=inPO(u)?`${cn(U)} ${vb(U,'wins','win')} at least one playoff game in January.`:rkPW(u)<=20?`${cn(U)} ${vb(U,'stays','stay')} alive in the wild-card hunt into the final month.`:`${cn(U)} ${vb(U,'springs','spring')} a major upset against a top-five title contender.`;
    const pickd=[...B.map(t=>({t,z:r()})).sort((a,b)=>b.z-a.z).slice(0,3).map(o=>o.t),uCall];
    M.bold=sec(`Bold calls for ${y}`,`${cap1(nWord(pickd.length))} predictions on the record`,`<ol class="gq-b">${pickd.map(t=>`<li>${t}</li>`).join('')}</ol>`,`Projections love the middle of the bell curve, but football never stays polite for ${N} weeks. Here are ${nWord(pickd.length)} swings the Gridiron IQ desk is willing to put in ink before kickoff.`);}

  /* ---- Assemble this year's edition: strong anti-repeat rotation across seasons ---- */
  const prev1=(G.ppi&&G.ppi.y===y-1&&G.ppi.segs)||[],prev2=(G.ppi&&G.ppi.prev)||[];
  /* Always guarantee at least one visual flagship (quad or swings) + bold or games for high editorial variety */
  const avail=GIQ_POOL.filter(k=>M[k]);
  const scored=avail.map(k=>({k,z:r()-(prev1.includes(k)?.95:0)-(prev2.includes(k)?.35:0)+(k==='quad'||k==='swings'?.22:0)}));
  scored.sort((a,b)=>b.z-a.z);
  const keys=scored.slice(0,6).map(x=>x.k);
  const core=r()<.5?['you','odds']:['odds','you'];
  const order=[core[0],keys[0],core[1],...keys.slice(1)];
  const head=P([
    `Gridiron IQ: ${cn(fav)} ${vb(fav,'is','are')} the team to beat in ${y}`,
    closeN>=4?`Gridiron IQ: ${nWord(closeN)} contenders and one wide-open ${y} race`:`Gridiron IQ: ${cn(fav)} on top, and everyone else chasing`,
    `Gridiron IQ ${y}: the numbers see ${rec(u).split('–')[0]} wins for ${cn(U)}`,
    chStreak>=2?`Gridiron IQ ${y}: can anyone stop the ${chT.name} dynasty?`:chT&&chT.id!==fav.id?`Gridiron IQ: the champions open behind ${cn(fav)}`:'',
    keys.includes('swings')?`Gridiron IQ ${y}: contenders, risers, and regression alerts`:`Gridiron IQ: the complete ${y} season preview`
  ]);
  const dek=P([
    `Win projections, title odds, power maps, and the storylines that will define ${y}.`,
    `Every roster, quarterback room, and schedule stress-tested before Week 1.`,
    `What the numbers say about ${cn(U)}, the title race, and the league's biggest swings.`,
    `The flagship ${y} preview — before a single snap is played.`
  ]);
  const html=leadHTML+order.map(k=>M[k]).join('');
  return {order,fav3:ts.slice(0,3).map(x=>[x.t.id,pct(x.p)]),html,head,dek,body:[],segs:keys,prev:prev1,facts:[['Favorite',fav.abbr],[`${U.abbr} projection`,rec(u)],['Playoff odds',uPO!=null?pct(uPO):'—']]};
}
function ppiStory(){
  if(G.user==null||G.user<0||!G.teams[G.user])return null;
  if(G.ppi&&G.ppi.y===G.year&&G.ppi.v===7){G.ppi.st.body=[];return G.ppi.st;}
  const B=cached(giqBuild);GIQ_C={y:G.year,html:B.html,fav:B.fav3};
  const st={id:900000+G.year,k:'giq',tag:'Gridiron IQ',s:95,y:G.year,wk:1,by:'The Gridiron IQ desk',h:B.head,dek:B.dek,body:B.body,facts:B.facts,tids:[G.user],act:null,gq:B.html};   /* the issue keeps its own page, so reopening it later (or after a reload) shows the preseason numbers, not today's */
  G.ppi={y:G.year,v:7,st,segs:B.segs,prev:B.prev};return st;
}
function giqFav(){try{if(!GIQ_C||GIQ_C.y!==G.year){const b=cached(giqBuild);GIQ_C={y:G.year,html:b.html,fav:b.fav3};}return GIQ_C.fav||null;}catch(e){return null;}}
function giqHTML(x){try{if(x&&x.gq)return `<div class="gq">${headLead(x.gq)}</div>`;if(!GIQ_C||GIQ_C.y!==G.year){const b=cached(giqBuild);GIQ_C={y:G.year,html:b.html,fav:b.fav3};}return `<div class="gq">${headLead(GIQ_C.html)}</div>`;}catch(e){console.error(e);return '';}}
function giqLogo(){return `<svg class="giq-logo" viewBox="0 8 200 100" preserveAspectRatio="xMidYMid meet" aria-label="Gridiron IQ"><g fill="none" stroke="rgba(255,255,255,.16)" stroke-width="1.6" stroke-linecap="round">
  <circle cx="20" cy="84" r="6"/><circle cx="40" cy="84" r="6"/><circle cx="160" cy="84" r="6"/><circle cx="180" cy="84" r="6"/><path d="M24 22l10 10M34 22L24 32M166 22l10 10M176 22l-10 10M150 40l8 8M158 40l-8 8"/>
  <path d="M20 76C20 52 44 58 50 38" stroke-dasharray="3 5"/><path d="M46 37l5-1 1 6"/><path d="M180 76c0-18-18-14-22-34" stroke-dasharray="3 5"/></g>
  <text x="100" y="38" text-anchor="middle" font-size="19" letter-spacing="7" font-weight="800" fill="#DDF7F2" style="font-family:var(--display)">GRIDIRON</text>
  <rect x="64" y="47" width="72" height="46" rx="10" fill="#19E0C4"/><text x="99" y="84" text-anchor="middle" font-size="42" font-weight="900" font-style="italic" fill="#04211D" style="font-family:var(--display)">IQ</text></svg>`;}
