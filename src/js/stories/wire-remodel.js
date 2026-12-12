/* ===================== Wire remodel =====================
   Every story is built around visual blocks drawn from the game, player, team or deal it is about.
   The blocks are worked out when the story is opened, so they stay current (a "games ahead" strip fills in as
   those games are played) and older stories pick them up too. Which blocks appear, and in what order, is seeded
   by the story so two stories of the same kind do not look alike. */
const axG=x=>x.gid!=null?(allGames().find(g=>g.id===x.gid&&g.played)||null):null;
const axWk=g=>{const r=G.po?G.po.rounds.findIndex(q=>q.some(z=>z.id===g.id)):-1;if(r>=0)return g.neutral?CUP:RNAMES[r];const w=(G.sched||[]).findIndex(q=>q.some(z=>z.id===g.id));return w>=0?`Week ${w+1}`:'Final';};
const axCard=(ttl,sub,body,cls,sty)=>body?`<div class="fx-card ${cls||''}"${sty?` style="${sty}"`:''}><div class="fx-eb"><span>${ttl}</span>${sub?`<small>${sub}</small>`:''}</div>${body}</div>`:'';
const axTiles=L=>`<div class="ax-tiles n${Math.min(6,L.length)}">${L.map(([l,v,s])=>`<div><b${String(v).length>4?' class="ax-tsm"':''}>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`).join('')}</div>`;
const axOvrC=o=>o>=90?'#3FB950':o>=80?'#8BC34A':o>=70?'#E2B44F':'#E0703A';

/* ---- game blocks ---- */
function axScore(g,ttl){
  const qs=((g.lines&&g.lines[0])||[]).map((_,i)=>i<4?`Q${i+1}`:'OT');
  const row=(t,i)=>{const w=g.w===t.id;return `<div class="ax-sr${w?' w':''}" style="--tc:${fxCol(t)}"><span class="ax-sl">${logoSVG(t)}</span><span class="ax-sn"><b>${cn(t)}</b><small>${recStr(t)}</small></span>${g.lines?g.lines[i].map((v,k)=>`<i class="${v>g.lines[1-i][k]?'up':''}">${v}</i>`).join(''):''}<em>${i?g.hs:g.as}</em></div>`;};
  return `<button class="fx-card ax-gs" data-act="game" data-v="${g.id}" style="--qn:${qs.length}"><div class="fx-eb"><span>${ttl||(g.ot?'Final in overtime':'Final')}</span></div><div class="ax-sr ax-sh"><span></span><span></span>${qs.map(q=>`<i>${q}</i>`).join('')}<em>T</em></div>${row(T(g.a),0)}${row(T(g.h),1)}</button>`;
}
/* how the game went: the lead (or both scores) over game time, drawn as soft steps so scores jump when they happen without looking blocky */
function axFlow(g,o){
  o=o||{};const L=g.log;if(!L||!L.length)return '';
  const A=T(g.a),H=T(g.h),nq=Math.max(4,(g.lines&&g.lines[0].length)||4,...L.map(e=>(e.q||0)+1)),ch=fxCol(H),mg=!!o.margin,uid=`axf${g.id}${mg?'m':'s'}`;
  /* two red teams would read as one line: give the visitors their second color, or a neutral, when the pair is too close */
  const hx=c=>{c=String(c).replace('#','');if(c.length===3)c=c.split('').map(z=>z+z).join('');return [0,2,4].map(i=>parseInt(c.substr(i,2),16));},cd=(p,q)=>{const x=hx(p),y=hx(q);return x.concat(y).some(isNaN)?999:Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]);};
  let ca=fxCol(A);if(cd(ca,ch)<110)ca=[A.c2,'#8A97A6'].filter(Boolean).find(c=>cd(c,ch)>=110&&lumOf(c)>=.09&&lumOf(c)<=.8)||'#8A97A6';
  const byQ={};L.forEach(e=>{(byQ[e.q]=byQ[e.q]||[]).push(e);});
  const ev=[];let lx=0;for(let q=0;q<nq;q++){const E=byQ[q]||[],len=q<4?900:600;E.forEach((e,i)=>{let x=e.c!=null?q+clamp((len-e.c)/len,.02,.98):q+(i+1)/(E.length+1);x=Math.max(x,lx);lx=x;ev.push({x,a:e.sc[0],h:e.sc[1],tid:e.tid});});}
  const W=320,Hh=mg?150:140,pl=mg?26:24,pr=mg?10:46,pt=12,pb=20,xe=nq+.07,X=v=>pl+v/xe*(W-pl-pr),f1=v=>v.toFixed(1);   /* a sliver past the final whistle so the final margin reads as a flat line */
  const rstep=(P,Y)=>{let cx=X(P[0].x),cy=Y(P[0].v),d=`M${f1(cx)},${f1(cy)}`;
    for(let i=1;i<P.length;i++){const nx=X(P[i].x),ny=Y(P[i].v);if(Math.abs(ny-cy)<.5)continue;const nn=i+1<P.length?X(P[i+1].x):nx+12,s=ny>cy?1:-1,r=Math.max(0,Math.min(6,(nx-cx)/2,(nn-nx)/2,Math.abs(ny-cy)/2));
      d+=`H${f1(nx-r)}Q${f1(nx)},${f1(cy)} ${f1(nx)},${f1(cy+s*r)}V${f1(ny-s*r)}Q${f1(nx)},${f1(ny)} ${f1(nx+r)},${f1(ny)}`;cx=nx+r;cy=ny;}
    return d+`H${f1(X(xe))}`;};
  const grid=Array.from({length:nq-1},(_,q)=>`<line x1="${f1(X(q+1))}" x2="${f1(X(q+1))}" y1="${pt}" y2="${Hh-pb}" class="ax-gl${q===1?' ht':''}"/>`).join('')+Array.from({length:nq},(_,q)=>`<text x="${f1((X(q)+X(q+1))/2)}" y="${Hh-5}" class="ax-ql">${q<4?'Q'+(q+1):'OT'}</text>`).join('');
  const wS=g.w===g.h?'h':'a',lS=wS==='h'?'a':'h';let worst=null;ev.forEach(p=>{const d=p[lS]-p[wS];if(d>0&&(!worst||d>worst.d))worst={d,p};});
  const pill=(px,py,up,txt)=>{const tw=txt.length*5.6+14,x=clamp(px,pl+tw/2,W-pr-tw/2),y=up?py-16:py+16;return `<line x1="${f1(px)}" y1="${f1(py)}" x2="${f1(x)}" y2="${f1(y)}" class="ax-fln"/><rect x="${f1(x-tw/2)}" y="${f1(y-9)}" width="${f1(tw)}" height="18" rx="9" class="ax-pill"/><text x="${f1(x)}" y="${f1(y+3.5)}" class="ax-an">${txt}</text><circle cx="${f1(px)}" cy="${f1(py)}" r="5" class="ax-dot"/>`;};
  let inner,sub,leg;
  if(mg){const ms=[...ev.map(p=>p.h-p.a),g.hs-g.as],up=Math.ceil(Math.max(7,...ms)/7)*7,dn=Math.ceil(Math.max(7,...ms.map(v=>-v))/7)*7,mid=pt+(Hh-pt-pb)*up/(up+dn),Y=m=>mid-m/(up+dn)*(Hh-pt-pb);
    const P=[{x:0,v:0},...ev.map(e=>({x:e.x,v:e.h-e.a})),{x:nq,v:g.hs-g.as}],ln=rstep(P,Y),ar=`${ln}V${f1(mid)}H${f1(X(0))}Z`;
    inner=`<defs><clipPath id="${uid}u"><rect x="0" y="0" width="${W}" height="${mid}"/></clipPath><clipPath id="${uid}d"><rect x="0" y="${mid}" width="${W}" height="${Hh}"/></clipPath>
      <linearGradient id="${uid}gu" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${pt}" y2="${mid}"><stop offset="0" stop-color="${ch}" stop-opacity=".75"/><stop offset="1" stop-color="${ch}" stop-opacity=".06"/></linearGradient>
      <linearGradient id="${uid}gd" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${mid}" y2="${Hh-pb}"><stop offset="0" stop-color="${ca}" stop-opacity=".06"/><stop offset="1" stop-color="${ca}" stop-opacity=".75"/></linearGradient></defs>
      ${grid}<text x="${pl-6}" y="${f1(Y(up)+3)}" class="ax-yl">+${up}</text><text x="${pl-6}" y="${f1(mid+3)}" class="ax-yl">0</text><text x="${pl-6}" y="${f1(Y(-dn)+3)}" class="ax-yl">+${dn}</text>
      <path d="${ar}" fill="url(#${uid}gu)" clip-path="url(#${uid}u)"/><path d="${ar}" fill="url(#${uid}gd)" clip-path="url(#${uid}d)"/>
      <line x1="${pl}" x2="${W-pr}" y1="${mid}" y2="${mid}" class="ax-ml"/>
      <path d="${ln}" fill="none" stroke="${ch}" stroke-width="2.5" stroke-linejoin="round" clip-path="url(#${uid}u)"/><path d="${ln}" fill="none" stroke="${ca}" stroke-width="2.5" stroke-linejoin="round" clip-path="url(#${uid}d)"/>
      ${worst&&o.cb?pill(X(worst.p.x),Y(worst.p.h-worst.p.a),worst.p.h-worst.p.a<0,`Down ${worst.d}`):''}`;
    sub='Size of the lead';leg=[[ch,`${H.abbr} ahead`],[ca,`${A.abbr} ahead`]];}
  else{const top=Math.ceil(Math.max(g.as,g.hs,10)/14)*14,Y=v=>pt+(1-v/top)*(Hh-pt-pb),y0=Y(0);
    const line=k=>rstep([{x:0,v:0},...ev.map(e=>({x:e.x,v:e[k]})),{x:nq,v:k==='a'?g.as:g.hs}],Y),col=k=>k==='a'?ca:ch,ord=[lS,wS];
    let ya=Y(g.as)+4,yh=Y(g.hs)+4;if(Math.abs(ya-yh)<13){if(g.as>g.hs){ya=yh-13;}else{yh=ya-13;}}
    {const mn=Math.min(ya,yh);if(mn<12){ya+=12-mn;yh+=12-mn;}}   /* two close finals near the top: push the pair down so the upper number isn't clipped by the chart's edge */
    const end=(k,y)=>`<rect x="${W-pr+4}" y="${f1(y-5.5)}" width="9" height="3" rx="1.5" fill="${col(k)}"/><text x="${W-pr+17}" y="${f1(y)}" class="ax-el">${k==='a'?g.as:g.hs}</text>`;
    inner=`<defs>${ord.map(k=>`<linearGradient id="${uid}${k}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${pt}" y2="${y0}"><stop offset="0" stop-color="${col(k)}" stop-opacity=".28"/><stop offset="1" stop-color="${col(k)}" stop-opacity="0"/></linearGradient>`).join('')}</defs>
      ${grid}<line x1="${pl}" x2="${W-pr}" y1="${f1(Y(top/2))}" y2="${f1(Y(top/2))}" class="ax-hg"/><line x1="${pl}" x2="${W-pr}" y1="${f1(Y(top))}" y2="${f1(Y(top))}" class="ax-hg"/>
      <text x="${pl-6}" y="${f1(Y(top)+3)}" class="ax-yl">${top}</text><text x="${pl-6}" y="${f1(Y(top/2)+3)}" class="ax-yl">${top/2}</text><text x="${pl-6}" y="${f1(y0+3)}" class="ax-yl">0</text>
      ${ord.map(k=>`<path d="${line(k)}V${f1(y0)}H${f1(X(0))}Z" fill="url(#${uid}${k})"/>`).join('')}
      <line x1="${pl}" x2="${W-pr}" y1="${f1(y0)}" y2="${f1(y0)}" class="ax-bl"/>
      ${ord.map(k=>`<path d="${line(k)}" fill="none" stroke="${col(k)}" stroke-width="2.5" stroke-linejoin="round"/>`).join('')}
      ${end('a',ya)}${end('h',yh)}
      ${worst&&o.cb?pill(X(worst.p.x),Y(worst.p[wS]),true,`Down ${worst.d}`):''}`;
    sub='Score through the game';leg=[[ca,`${A.abbr} ${g.as}`],[ch,`${H.abbr} ${g.hs}`]];}
  return axCard(o.ttl||(o.cb?'The comeback':'How the game went'),sub,`<div class="ax-flg">${leg.map(([c,t])=>`<span><i style="background:${c}"></i>${t}</span>`).join('')}</div><svg viewBox="0 0 ${W} ${Hh}" class="ax-svg ax-flow">${inner}</svg>`);
}
function axStats(g){
  const tt=g.tt;if(!tt||!tt[0])return '';const A=T(g.a),H=T(g.h),mm=s=>`${Math.floor(s/60)}:${String(Math.round(s%60)).padStart(2,'0')}`;
  const rows=[['Total yards',t=>t.pY+t.rY],['Passing',t=>t.pY],['Rushing',t=>t.rY],tt[0].fd!=null&&['First downs',t=>t.fd],['Turnovers',t=>t.to,1],['Sacks allowed',t=>t.sk,1],tt[0].top!=null&&['Possession',t=>t.top,0,mm]].filter(Boolean);
  return axCard('Team stats',`${A.abbr} vs ${H.abbr}`,`<div class="ax-ch2">${badge(A,'sm')}<span></span>${badge(H,'sm')}</div>`+rows.map(([l,f,low,fmt])=>{const a=f(tt[0])||0,h=f(tt[1])||0,mx=Math.max(a,h,1),aw=low?a<h:a>h,hw=low?h<a:h>a;
    return `<div class="ax-cr"><b class="${aw?'w':''}">${fmt?fmt(a):a}</b><span class="ax-cb l"><i style="width:${(a/mx*100).toFixed(0)}%;background:${fxCol(A)}"></i></span><small>${l}</small><span class="ax-cb"><i style="width:${(h/mx*100).toFixed(0)}%;background:${fxCol(H)}"></i></span><b class="${hw?'w':''}">${fmt?fmt(h):h}</b></div>`;}).join(''));
}
function axStars(g,n,ttl){
  const col=(t,side)=>{const L=(topOf(g,side)||[]).slice(0,n||2);return `<div><div class="fx-rh">${badge(t,'sm')}<b>${t.abbr}</b></div>${L.map(z=>`<button class="fx-st" data-act="player" data-v="${z.p.id}">${ph(z.p,'sm')}<span><b>${fname(z.p)}</b><small>${shortLine(z.o,z.p.pos)}</small></span></button>`).join('')}</div>`;};
  if(!g.box)return '';return axCard(ttl||'Top performers','',`<div class="fx-road fx-stars">${col(T(g.a),0)}${col(T(g.h),1)}</div>`);
}
function axVote(g){
  if(g.fv==null)return '';const A=T(g.a),H=T(g.h),hv=g.fv,W=T(g.w),wv=g.w===g.h?hv:100-hv;
  return axCard('Fan vote before kickoff',wv<50?`Only ${wv}% picked ${W.abbr}`:`${wv}% picked ${W.abbr}`,`<div class="fx-wp"><i style="width:${100-hv}%;background:${fxCol(A)}"></i><i style="width:${hv}%;background:${fxCol(H)}"></i></div><div class="fx-wl"><b>${A.abbr} ${100-hv}%</b><span></span><b>${hv}% ${H.abbr}</b></div>`);
}
/* a slice of the Scorigami chart, centered on the new score */
function axScor(g){
  const hi=Math.max(g.hs,g.as),lo=Math.min(g.hs,g.as),S=G.scor||{},keys=Object.keys(S),tot=keys.reduce((n,k)=>n+(S[k].n||0),0);
  let cells='';for(let l=lo-3;l<=lo+3;l++){cells+=`<span class="ax-gk">${l>=0?l:''}</span>`;for(let h=hi-3;h<=hi+3;h++){const e=l>=0&&h>=l?S[`${h}-${l}`]:null,me=h===hi&&l===lo;cells+=`<i class="${me?'me':l<0||h<l?'no':e?'on':''}"${e&&!me?` style="opacity:${Math.min(1,.35+e.n*.13)}"`:''}>${me?'1':e?e.n:''}</i>`;}}
  const head=`<span class="ax-gk"></span>${Array.from({length:7},(_,i)=>`<span class="ax-gk">${hi-3+i}</span>`).join('')}`;
  return `<div class="fx-card ax-sg"><div class="ax-sgt"><small>Never before</small><b>${hi}–${lo}</b><span>${T(g.w).abbr} over ${T(g.l).abbr}</span></div><div class="ax-sgn">${axTiles([['Unique finals',keys.length],['Games played',tot.toLocaleString()]])}</div>
    <div class="fx-eb" style="margin-top:10px"><span>The chart around it</span></div><div class="ax-grid">${head}${cells}</div></div>`;
}

/* ---- player blocks ---- */
let STORY_AT=null;   /* the story being drawn, while its body renders */
function axPlayer(p,o){
  o=o||{};const tid0=STORY_AT&&STORY_AT.pid===p.id&&STORY_AT.ptid!==undefined&&!p.ret?STORY_AT.ptid:p.tid,t=tid0!=null&&G.teams[tid0]?T(tid0):null,pro=p.lo!=null&&prosNow().includes(p),ch=(o.chips||[]).slice();
  if(!o.noDeal&&t&&p.salary&&p.yrs>0)ch.push(`${money(p.salary)} × ${p.yrs} yr`);
  if(p.org&&p.org.t==='d'&&ch.length<3)ch.push(`${p.org.y} draft, R${p.org.rd} #${p.org.pk}`);
  return `<button class="fx-card ax-pc${o.alt?' alt':''}" data-act="${o.act||'player'}" data-v="${o.v!=null?o.v:p.id}" style="--tc:${t?fxCol(t):'#5B6B7F'}"><span class="ax-pf">${faceSVG(p)}</span><span class="ax-pi"><small>${o.eb||'Profile'}</small><b>${o.name||fname(p)}</b><span>${o.line||[p.pos,t?cn(t):p.ret?'Retired':'Free agent',`Age ${p.age}`].join(' · ')}</span>${ch.length?`<span class="ax-chs">${ch.map(c=>`<i>${c}</i>`).join('')}</span>`:''}</span>${o.noOvr?'':`<span class="ax-ov" style="--oc:${axOvrC(p.ovr)}"><b>${pro?`${p.lo}–${p.hi}`:p.ovr}</b><small>OVR</small></span>`}${t?`<span class="ax-ptl">${logoSVG(t)}</span>`:''}</button>`;
}
const AX_KEYS={QB:[['Pass yds','pY'],['Pass TD','pT'],['INT','pI'],['Rush yds','rY']],RB:[['Rush yds','rY'],['Rush TD','rT'],['Catches','c'],['Rec yds','cY']],WR:[['Catches','c'],['Rec yds','cY'],['Rec TD','cT']],TE:[['Catches','c'],['Rec yds','cY'],['Rec TD','cT']],K:[['FG made','fg'],['FG tried','fga'],['XP','xpm']],OL:[['Games','gp'],['Sacks allowed','sa']],P:[['Games','gp']]};
const axKeys=pos=>AX_KEYS[pos]||[['Tackles','tk'],['Sacks','sk'],['INT','dI']];
function axSeason(p,ttl){
  /* the season his line belongs to: in the offseason that is the one just finished. A retired player's card shows his last filed season,
     ranked against the league only while it is still the offseason he retired in */
  const sy=['regular','playoffs','done'].includes(G.phase)?G.year:G.year-1;let s=p.s,lab=`${sy} season`,live=true;
  if(p.ret&&!(STORY_AT&&STORY_AT.y===G.year&&sy===G.year-1)){const h=(p.hist||[]).filter(h=>h.s&&h.s.gp).slice(-1)[0];if(!h)return '';s=h.s;lab=`${h.y} season`;live=false;}
  if(WX_CAP!=null&&s){const L=wxLog(p.id);s={gp:L.length};L.forEach(x=>Object.keys(x.o).forEach(k=>{if(typeof x.o[k]==='number')s[k]=(s[k]||0)+x.o[k];}));}
  if(s&&s.gp&&s.gp<3){const h=(p.hist||[]).slice(-1)[0];if(h&&h.s&&h.s.gp>=4){s=h.s;lab=`${h.y} season`;live=false;}else return '';}
  if(!s||!s.gp){const h=(p.hist||[]).slice(-1)[0];if(h&&h.s&&h.s.gp!==0){s=h.s;lab=`${h.y} season`;live=false;}else return '';}
  const peers=live&&(WX_CAP==null||(G.phase==='regular'&&WX_CAP>=G.week))?G.players.filter(q=>q.pos===p.pos&&q.tid!=null&&q.s&&q.s.gp):[];
  const L=axKeys(p.pos).map(([l,k])=>{const v=s[k]||0;let sub='';if(live&&peers.length>4&&v>0&&k!=='gp'&&k!=='pI'&&k!=='sa'){const rk=peers.filter(q=>(q.s[k]||0)>v).length+1;if(rk<=10)sub=rk===1?`Most by ${aOf(p.pos)} ${p.pos}`:`${ordn(rk)} at ${p.pos}`;}return [l,wxNum(v),sub];});
  return axCard(`${ttl||`${possN(p.l)} numbers`}${live?'':` · ${lab}`}`,`${lab}${s.gp?` · ${s.gp} game${s.gp===1?'':'s'}`:''}`,axTiles(L));   /* an earlier season says so in its title */
}
function axLine(p,g,ttl){
  const o=((g.box||[]).find(b=>b[0]===p.id)||[])[2];if(!o)return '';const z=k=>o[k]||0;
  const L=p.pos==='QB'?[['Comp / att',`${z('cmp')}/${z('att')}`],['Pass yds',z('pY')],['Pass TD',z('pT')],['INT',z('pI')]]:p.pos==='RB'?[['Carries',z('car')],['Rush yds',z('rY')],['TD',z('rT')+z('cT')],['Catches',z('c')]]:p.pos==='WR'||p.pos==='TE'?[['Catches',z('c')],['Rec yds',z('cY')],['TD',z('cT')],['Targets',z('tgt')]]:p.pos==='K'?[['FG',`${z('fg')}/${z('fga')}`],['XP',z('xpm')]]:[['Tackles',z('tk')],['Sacks',z('sk')],['INT',z('dI')]];
  return axCard(ttl||'The stat line',`${axWk(g)} vs ${T(((g.box||[]).find(b=>b[0]===p.id)||[])[1]===1?g.a:g.h).abbr}`,axTiles(L),'ax-big');
}
function axContract(p,amt,yrs,ttl,lab){
  if(!amt)return '';const mk=askSalary(p),peers=G.players.filter(q=>q.pos===p.pos&&q.tid!=null&&q.yrs>0&&q.id!==p.id).map(q=>q.salary).sort((a,b)=>b-a),top=peers[0]||amt,n=Math.min(peers.length,G.teams.length),avg=n?peers.slice(0,n).reduce((a,b)=>a+b,0)/n:amt;
  const rows=[[lab||'This deal',amt,1],['Market value',mk],[amt>=top?`Next-highest ${p.pos}`:`Top ${p.pos} salary`,top],[`Typical starting ${p.pos}`,avg]],mx=Math.max(...rows.map(x=>x[1]),.1),rk=peers.filter(s=>s>amt).length+1;
  return axCard(ttl||'The contract',`${yrs} year${yrs===1?'':'s'} · ${money(amt*yrs)} total`,`<div class="ax-bars">${rows.map(([l,v,me])=>`<div class="${me?'me':''}"><span>${l}</span><span class="fx-bar"><i style="width:${(v/mx*100).toFixed(0)}%"></i></span><b>${money(v)}</b></div>`).join('')}</div><div class="ax-foot">${(amt/capNow()*100).toFixed(1)}% of the cap · ${rk===1?`The highest-paid ${p.pos} in the league`:`${ordn(rk)} among ${posPl(p.pos)}`}${Math.abs(amt-mk)>=.5?` · ${amt<mk?`${money(mk-amt)} under market`:`${money(amt-mk)} over market`}`:''}</div>`);
}
function axDepth(p,t,tag,ttl){
  const A=roster(t.id).filter(q=>q.pos===p.pos&&q.id!==p.id).sort((a,b)=>b.ovr-a.ovr),all=[p,...A].sort((a,b)=>b.ovr-a.ovr);if(all.length<2)return '';
  const bk=tag?backupOf(p,t.id):null,must=[p,bk].filter(Boolean),L=all.filter(q=>must.includes(q));all.forEach(q=>{if(L.length<4&&!L.includes(q))L.push(q);});L.sort((a,b)=>all.indexOf(a)-all.indexOf(b));
  return axCard(ttl||`${t.abbr} depth chart: ${p.pos}`,'',`<div class="ax-dep">${L.map(q=>{const me=q.id===p.id,o=me&&tag?tag:out(q)?'Out':'',lab=o||(bk&&q.id===bk.id?'Next up':'');
    return `<button data-act="player" data-v="${q.id}" class="${me?'me':''}${o?' out':''}">${ph(q,'sm')}<span>${fname(q)}<small>Age ${q.age}</small></span><span class="fx-bar"><i style="width:${clamp((q.ovr-40)/59*100,4,100).toFixed(0)}%;background:${axOvrC(q.ovr)}"></i></span><b>${q.ovr}</b>${lab?`<em class="${o?'o':'n'}">${lab}</em>`:'<em></em>'}</button>`;}).join('')}</div>`);
}
function axCareer(p){
  const Hh=(p.hist||[]).slice(),c=p.car||{};if(!Hh.length)return '';   /* every season he played, however long the career */
  if(Hh.length<2&&(c.gp||0)<=((Hh[0].s||{}).gp||0)+(p.s.gp||0))return '';   /* one tracked season: the career card would only repeat the season card */
  const col=ab=>{const t=G.teams.find(q=>q.abbr===ab);return t?fxCol(t):'#5B6B7F';},mn=Math.min(...Hh.map(h=>h.o))-6,mx=Math.max(...Hh.map(h=>h.o),mn+10);
  const bars=Hh.length<3?'':`<div class="ax-arc${Hh.length>16?' xl':Hh.length>12?' lg':''}">${Hh.map(h=>`<div><b>${h.o}</b><i style="height:${((h.o-mn)/(mx-mn)*100).toFixed(0)}%;background:${col(h.t)}"></i><span>'${String(h.y).slice(2)}</span><small>${h.t}</small></div>`).join('')}</div>`;
  const tot=axKeys(p.pos).filter(([,k])=>c[k]!=null&&k!=='gp').map(([l,k])=>[l,wxNum(c[k]||0)]);
  const teams=wxPast(p,true).sort((a,b)=>a.last-b.last).map(x=>x.t.id);
  if(!bars&&!tot.length)return '';
  return axCard('The career',Hh.length<3?'Career totals':`Overall rating by year`,bars+(tot.length?axTiles([['Games',c.gp||0],...tot].slice(0,4)):'')+(teams.length?`<div class="ax-tm"><span>Teams</span>${teams.map(id=>badge(T(id),'sm')).join('')}${p.org&&p.org.t==='d'?`<small>Drafted ${p.org.y}, round ${p.org.rd}, pick ${p.org.pk}</small>`:'<small>Undrafted</small>'}</div>`:''));
}
function axLadder(p,x){
  const R=(G.rec||{}).game||{},LAB={pY:'Passing yards',pT:'Passing touchdowns',rY:'Rushing yards',rT:'Rushing touchdowns',c:'Receptions',cY:'Receiving yards',cT:'Receiving touchdowns',tk:'Tackles',sk:'Sacks',dI:'Interceptions',fg:'Field goals'};
  const k=Object.keys(R).find(k=>R[k][0]&&R[k][0].pid===p.id&&R[k][0].y===x.y&&(!x.wk||R[k][0].w===x.wk));if(!k)return '';
  const L=R[k].slice(0,5),mx=L[0].v||1;
  return axCard(`Single-game record: ${(LAB[k]||k).toLowerCase()}`,'All-time top five',`<div class="ax-bars lad">${L.map((e,i)=>`<div class="${i===0?'me':''}"><span>${i+1}. ${e.n}<small>${e.t} '${String(e.y).slice(2)}</small></span><span class="fx-bar"><i style="width:${(e.v/mx*100).toFixed(0)}%"></i></span><b>${e.v}</b></div>`).join('')}</div>`);
}

/* ---- team blocks ---- */
function axForm(t,hl,ttl){
  const R=wxRes(t.id);if(R.length<3)return '';const w=R.filter(x=>x.w).length;
  if(R.length>7){const pd=x=>x.pf-x.pa,mx=Math.max(14,...R.map(x=>Math.abs(pd(x)))),bw=R.filter(x=>x.w).sort((a,b)=>pd(b)-pd(a))[0],wl=R.filter(x=>!x.w).sort((a,b)=>pd(a)-pd(b))[0],ds=x=>`${x.g.h===t.id?'vs':'at'} ${T(x.opp).abbr}`;
    /* one row a week: the opponent, a bar out from the middle line (right for a win, left for a loss) as long as the margin, the margin and the score */
    return axCard(ttl||`${t.abbr} week by week`,`${w}–${R.length-w}`,`<div class="ax-wk">${R.map((x,i)=>{const d=pd(x),o=T(x.opp);return `<button data-act="game" data-v="${x.g.id}" class="${x.w?'w':'l'}${hl&&i>=R.length-hl?' hl':''}" style="--p:${(Math.abs(d)/mx*50).toFixed(1)}%" aria-label="Week ${x.wk}: ${x.w?'won':'lost'} ${x.pf}-${x.pa} ${ds(x)}"><span class="ax-wkn">${x.wk}</span>${badge(o,'xs')}<span class="ax-wko">${ds(x)}</span><span class="ax-wkb"><i></i></span><b>${d>0?'+':d<0?'−':''}${Math.abs(d)}</b><small>${x.pf}–${x.pa}</small></button>`;}).join('')}</div><div class="ax-mbar-f">${bw?`<span>Best win <b>+${bw.pf-bw.pa}</b> ${ds(bw)}</span>`:'<span></span>'}${wl?`<span>Worst loss <b>−${wl.pa-wl.pf}</b> ${ds(wl)}</span>`:''}</div>`);}
  return axCard(ttl||`${t.abbr} week by week`,`${w}–${R.length-w}`,`<div class="ax-form" style="grid-template-columns:repeat(${R.length},1fr)">${R.map((x,i)=>`<button data-act="game" data-v="${x.g.id}" class="${x.w?'w':'l'}${hl&&i>=R.length-hl?' hl':''}"><b>${x.w?'W':'L'}</b><span>${x.g.h===t.id?'':'@'}${T(x.opp).abbr}</span><small>${x.pf}–${x.pa}</small></button>`).join('')}</div>`);
}
/* games still to come for a team, from the week the story was written: never games already played.
   In the playoffs it is the next playoff game, if the team is still in it. An old story (a past season) shows nothing. */
function axAhead(t,x,n,ttl,sub){
  if(!x||x.y!==G.year)return '';const Rt=fxRate(),out=[];
  const row=(lab,g)=>{const home=g.h===t.id,o=T(home?g.a:g.h),wp=fxWP(Rt,g.h,g.a,!!g.neutral);
    return `<div><small>${lab}</small>${badge(o,'sm')}<span>${g.neutral?'vs':home?'vs':'at'} ${o.abbr}<small>${recStr(o)}</small></span><b>${Math.round((home?wp:1-wp)*100)}% to win</b></div>`;};
  if(G.phase==='regular'&&x.wk){for(let i=Math.max(0,x.wk-1);i<(G.sched||[]).length&&out.length<n;i++){const g=(G.sched[i]||[]).find(z=>z.h===t.id||z.a===t.id);if(g&&!g.played)out.push(row(`Week ${i+1}`,g));}}
  else if(G.phase==='playoffs'&&G.po){G.po.rounds.forEach((R,ri)=>(R||[]).forEach(g=>{if(!g.played&&(g.h===t.id||g.a===t.id)&&out.length<n)out.push(row(ri===3?CUP:RNAMES[ri].replace('Conference championships','Conference title'),g));}));}
  return out.length?axCard(ttl||'The games ahead',sub||t.abbr,`<div class="ax-ahead">${out.join('')}</div>`):'';
}
function axHeat(t){
  let h=0;try{h=clamp(heat(t),0,1);}catch(e){softErr('heat',e);}const g=gmOf(t.id),cr=g?gmRecLive(g):null,lab=h>=.75?'Scorching':h>=.55?'Hot':h>=.38?'Warm':'Cool',ang=-90+h*180;
  const svg=`<svg viewBox="0 0 200 112" class="ax-svg ax-gauge"><defs><linearGradient id="axh${t.id}" x1="0" x2="1"><stop offset="0" stop-color="#3FB950"/><stop offset=".5" stop-color="#E2B44F"/><stop offset="1" stop-color="#E5484D"/></linearGradient></defs><path d="M20,100 A80,80 0 0 1 180,100" fill="none" stroke="url(#axh${t.id})" stroke-width="16" stroke-linecap="round"/><g transform="rotate(${ang.toFixed(1)} 100 100)"><path d="M96,100 L100,32 L104,100 Z" class="ax-ndl"/></g><circle cx="100" cy="100" r="8" class="ax-ndl"/></svg>`;
  return axCard('Seat temperature',g?gmName(g):t.abbr,`<div class="ax-heat">${svg}<div><b>${lab}</b><small>${cn(t)} ${recStr(t)}</small></div></div>${cr&&tenure(t)>1?axTiles([['Seasons here',tenure(t)],['Career record',`${cr.w}–${cr.l}`],['Playoff trips',cr.po||0],['Titles',cr.gb||0]]):axTiles([['Preseason rank',ordn((G.preRank||{})[t.id]||16)],['Wins expected',Math.round(expectPct(t)*G.sched.length)],['On pace for',Math.round(t.w/Math.max(1,t.w+t.l)*G.sched.length)]])}`);
}
function axHist(t,ttl){
  const Hs=(t.hist||[]).slice(-7).map(h=>({y:h.y,w:h.w,l:h.l,po:!!h.seed}));
  if((!Hs.length||Hs[Hs.length-1].y!==G.year)&&t.w+t.l>0)Hs.push({y:G.year,w:t.w,l:t.l,cur:1});
  if(Hs.length<3)return '';
  return axCard(ttl||`${t.abbr} by season`,'Wins · gold means playoffs',`<div class="ax-arc ax-yr">${Hs.map(h=>`<div class="${h.po?'po':''}${h.cur?' cur':''}"><b>${h.w}–${h.l}</b><i style="height:${Math.max(6,h.w/Math.max(1,h.w+h.l)*100).toFixed(0)}%"></i><span>'${String(h.y).slice(2)}</span></div>`).join('')}</div>`);
}
function axDiv(t){
  const L=G.teams.filter(q=>q.conf===t.conf&&q.div===t.div).map(q=>({q,r:wxRec(q)})).sort((a,b)=>pct(b.r)-pct(a.r)||(b.r.pf-b.r.pa)-(a.r.pf-a.r.pa));if(!L.some(o=>o.r.w+o.r.l>=2))return '';
  return axCard(divName(t),'Standings',`<div class="ax-div">${L.map(({q,r},i)=>`<button data-act="team" data-v="${q.id}" class="${q.id===t.id?'me':''}"><i>${i+1}</i>${badge(q,'sm')}<span>${cn(q)}</span><b>${r.w}–${r.l}</b><small>${r.pf-r.pa>=0?'+':'−'}${Math.abs(r.pf-r.pa)}</small></button>`).join('')}</div>`);
}
function axNums(t){
  const me=wxRec(t);if(me.w+me.l<2)return '';const all=G.teams.map(q=>({id:q.id,r:wxRec(q)})),gp=r=>Math.max(1,r.w+r.l),d=me.pf-me.pa,n=G.teams.length;
  const ro=all.slice().sort((a,b)=>b.r.pf/gp(b.r)-a.r.pf/gp(a.r)).findIndex(o=>o.id===t.id)+1,rd=all.slice().sort((a,b)=>a.r.pa/gp(a.r)-b.r.pa/gp(b.r)).findIndex(o=>o.id===t.id)+1;
  const tag=k=>`<i class="${k<=8?'ax-good':k>n-8?'ax-bad':'ax-mid'}">${ordn(k)} in the league</i>`;
  return axCard(`${t.abbr} in numbers`,`${me.w}–${me.l}`,axTiles([['Points per game',(me.pf/gp(me)).toFixed(1),tag(ro)],['Allowed per game',(me.pa/gp(me)).toFixed(1),tag(rd)],['Point margin',`${d>=0?'+':'−'}${Math.abs(d)}`]]));
}

/* ---- deals, the cap and the front office ---- */
function axTrade(tx,x){
  const A=T(tx.a),B=T(tx.b),c=tx.ctx||{},gr={};(x&&x.facts||[]).forEach(f=>{const m=/^(\S+) grade$/.exec(f[0]);if(m)gr[m[1]]=f[1];});
  const MODE={contend:'Contending',rebuild:'Rebuilding',mid:'In the middle'};
  const side=(t,got,cx,ct)=>{
    const pl=(got.pl||[]).map(q=>{const p=anyP(q.id),k=(cx||[]).find(z=>z.id===q.id),tg=p?`button data-act="player" data-v="${q.id}"`:'div';
      return `<${tg} class="ax-ta2">${p?ph(p,'sm'):'<span class="ax-tk2i">?</span>'}<span class="ax-tat"><b>${q.n}</b><small>${q.pos} · Age ${q.age}${k&&k.sal?` · ${money(k.sal)}`:''}</small></span><span class="ax-ovb" style="--oc:${axOvrC(q.ovr)}">${q.ovr}</span></${p?'button':'div'}>`;}).join('');
    const pk=(got.pk||[]).map(q=>{const base=String(q.lbl||'Draft pick').replace(/ \(via.*\)/,''),via=/\(via (\w+)\)/.exec(q.lbl||'');
      return `<div class="ax-ta2"><span class="ax-tk2i">R${q.rd||'?'}</span><span class="ax-tat"><b>${q.n?`Pick No. ${q.n}`:base}</b><small>${q.n?base:'Draft pick'}${via?` · via ${via[1]}`:''}</small></span></div>`;}).join('');
    const sub=[ct&&MODE[ct.mode]?MODE[ct.mode]:'',ct&&ct.w+ct.l?`${ct.w}–${ct.l}`:''].filter(Boolean).join(' · '),gd=gr[t.abbr];
    return `<div class="ax-tside" style="--tc:${fxCol(t)}"><button class="ax-th2" data-act="team" data-v="${t.id}"><span class="ax-tlg">${logoSVG(t)}</span><span class="ax-ttx"><small>${t.abbr} receive</small><b>${cn(t)}</b>${sub?`<span>${sub}</span>`:''}</span>${gd?`<em class="ax-tgr ${axGradeC(gd)}">${gd}</em>`:''}</button><div class="ax-tls">${pl}${pk}${pl||pk?'':'<div class="ax-ta2 none">Nothing back</div>'}</div></div>`;};
  const sw=`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 4v15M8 19l-3.5-3.5M8 19l3.5-3.5M16 20V5M16 5l-3.5 3.5M16 5l3.5 3.5"/></svg>`;
  return `<div class="fx-card ax-trade"><div class="fx-eb"><span>The trade</span></div>${side(A,tx.gb||{},c.pb,c.a)}<div class="ax-tdv"><i>${sw}</i></div>${side(B,tx.ga||{},c.pa,c.b)}</div>`;
}
function axCap(){
  const Hc=(G.capHist||[]).slice(-6);if(!Hc.length)return '';const S=[{y:Hc[0].y-1,cap:(G.capHist.length>6?null:CAP0)},...Hc].filter(z=>z.cap!=null),mn=Math.min(...S.map(z=>z.cap))*.94,mx=Math.max(...S.map(z=>z.cap));
  return axCard('The salary cap, year by year','Millions',`<div class="ax-arc ax-yr ax-capc">${S.map((z,i)=>`<div class="${i===S.length-1?'cur':''}"><b>${money(z.cap).replace('$','').replace('M','')}</b><i style="height:${((z.cap-mn)/(mx-mn||1)*100).toFixed(0)}%"></i><span>'${String(z.y).slice(2)}</span></div>`).join('')}</div>`);
}
function axRoom(focus){
  const L=G.teams.map(t=>({t,r:capRoom(t.id)})).sort((a,b)=>b.r-a.r),mx=Math.max(1,L[0].r),pick=[...L.slice(0,4),...L.slice(-3)];{const fz=focus!=null?L.find(z=>z.t.id===focus):null;if(fz&&!pick.includes(fz))pick.splice(4,0,fz);}
  return axCard('Who has room to spend','Cap space · most and least',`<div class="ax-bars room">${pick.map(z=>`<div class="${z.t.id===G.user||z.t.id===focus?'me':''}${z.r<0?' neg':''}"><span>${L.indexOf(z)+1}. ${cn(z.t)}</span><span class="fx-bar"><i style="width:${Math.max(2,Math.max(0,z.r)/mx*100).toFixed(0)}%;background:${fxCol(z.t)}"></i></span><b>${money(z.r)}</b></div>`).join('')}</div>`);
}
function axGM(g,eb){
  if(!g)return '';const cr=gmRecLive(g),t=g.tid!=null&&G.teams[g.tid]?T(g.tid):null;
  return `<button class="fx-card ax-pc" data-act="gm" data-v="${g.id}" style="--tc:${t?fxCol(t):'#5B6B7F'}"><span class="ax-pf">${faceSVG(gmFaceObj(g))}</span><span class="ax-pi"><small>${eb||'General manager'}</small><b>${gmName(g)}</b><span>${[`Age ${g.age}`,t?cn(t):g.ret?'Retired':'Out of work'].join(' · ')}</span><span class="ax-chs"><i>${cr.w+cr.l>=6?`${cr.w}–${cr.l} career`:'First GM job'}</i>${g.st&&g.st.tw>=2?`<i>${g.st.tw} trades won</i>`:''}${cr.po?`<i>${cr.po} playoff trip${cr.po===1?'':'s'}</i>`:''}${cr.gb?`<i>${cr.gb} title${cr.gb===1?'':'s'}</i>`:''}</span></span>${t?`<span class="ax-ptl">${logoSVG(t)}</span>`:''}</button>`;
}
/* ---- champions: the road, the roster, the list of winners ---- */
function axRoad(t){
  const P=G.po;if(!P)return '';const rows=[0,1,2,3].map(i=>{const g=(P.rounds[i]||[]).find(q=>(q.h===t.id||q.a===t.id)&&q.played);if(!g)return i===0?`<div class="fx-rr"><small>Wild card</small><span>Bye</span></div>`:'';const home=g.h===t.id,o=T(home?g.a:g.h);
    return `<button class="fx-rr" data-act="game" data-v="${g.id}"><small>${i===3?CUP:RNAMES[i].replace('Conference championships','Conference title')}</small><span>${g.w===t.id?'W':'L'} ${fxSc(g)}${g.ot?' OT':''} ${g.neutral?'vs':home?'vs':'at'} ${cn(o)}</span></button>`;}).join('');
  return axCard('The road to the title',`No. ${fxSd(t.id)} seed`,`<div class="ax-road1">${rows}</div>`);
}
function axCore(t){
  const st=new Set(starterIds(t.id)),L=roster(t.id).filter(p=>st.has(p.id)&&p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,5);if(!L.length)return '';
  return axCard('The core','Five highest-rated starters',`<div class="ax-core">${L.map(p=>`<button data-act="player" data-v="${p.id}"><span class="ax-cf">${faceSVG(p)}</span><b>${p.l}</b><small>${p.pos} · ${p.ovr}</small></button>`).join('')}</div>`);
}
function axChamps(t){
  const Hs=(G.history||[]).slice().sort((a,b)=>b.year-a.year).slice(0,6);   /* the six most recent, newest first */if(Hs.length<2)return '';
  return axCard(`${CUP} winners`,'',`<div class="ax-div ax-chl">${Hs.map(h=>{const c=G.teams[h.champ]?T(h.champ):null,ru=G.teams[h.ru]?T(h.ru):null;return c?`<button data-act="team" data-v="${c.id}" class="${c.id===t.id?'me':''}"><i class="ax-chb">${bowlLogo(Math.max(1,(G.history||[]).filter(x=>x.year<=h.year).length))}</i>${badge(c,'sm')}<span>${cn(c)}</span><b>${h.sc||''}</b><small>${ru?ru.abbr:''}</small></button>`:'';}).join('')}</div>`);
}

/* ---- putting a story together ---- */
function autoBody(x){
  if(x.lay||!x.body||['giq','choice','ppi'].includes(x.k))return '';
  WX_CAP=x.y===G.year&&x.wk>0&&(G.phase!=='regular'||x.wk<=G.week)?x.wk:null;
  try{return autoBody0(x);}finally{WX_CAP=null;}
}
function autoBody0(x){
  const r=seeded((x.id||1)*7919+13),g=axG(x),p=(x.pid!=null?anyP(x.pid):(x.act==='player'?anyP(x.v):null))||(x.rp&&x.rp.id!=null?x.rp:null),tids=(x.tids||[]).filter(id=>G.teams[id]),tx=x.tx!=null?(G.tx||[]).find(z=>z.id===x.tx):null;
  const t0=tids.length?T(tids[0]):p&&p.tid!=null&&G.teams[p.tid]?T(p.tid):g?T(g.w):null;
  const mg=r()<.5,fact=k=>((x.facts||[]).find(f=>f[0]===k)||[])[1];
  const gmX=()=>x.act==='gm'&&x.v!=null?gmById(x.v):t0?gmOf(t0.id):null;
  if(x.k==='champ'){
      if(g&&x.body&&x.body.length>=3){const q=x.quotes||[],P=x.body,n=P.length,bk=f=>{try{return f()||'';}catch(e){console.error(e);return '';}},pp=t=>t?`<p>${t}</p>`:'',
          bq=z=>z&&z[2]?`<blockquote${qSty(z)}>“${z[2]}”<cite>${z[0]}, ${z[1]}</cite></blockquote>`:'',W=T(g.w),sc=(t,h)=>h?`<h4 class="fx-h">${t}</h4>${h}`:'';
        /* the body: the result, the game itself, what the title means, the losing side */
        return headLead([sc(HEAD_K.champ,pp(P[0])+bk(()=>axScore(g,`${x.y} ${CUP}`))),
          sc('How it was won',P.slice(1,n-2).map(pp).join('')+bk(()=>axFlow(g,{margin:mg}))),
          p?sc(`${CUP} MVP`,bk(()=>axPlayer(p,{eb:`${CUP} MVP`}))+bk(()=>axLine(p,g,'The MVP line'))+bq(q[1])):'',
          sc('What it means',pp(P[n-2])+bq(q[0])+bk(()=>lgAge()>=2?axChamps(W):axRoad(W))),
          sc('The other side',pp(P[n-1])+q.slice(2).map(bq).join('')),
          sc('By the numbers',bk(()=>axStats(g))+bk(()=>axCore(W)))].join(''));}
  }
  const S=carSpec(x,{r,g,p,t0,tx,mg,fact,gmX});
  return S?secBody(x,S,r):'';
}
