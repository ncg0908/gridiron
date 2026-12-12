/* ===================== hall of fame ===================== */
const HOF_LINE=155,AWP={mvp:30,opoy:18,dpoy:18,roy:4,cpoy:3};
function champAbbrs(){const m={};(G.history||[]).forEach(h=>{if(G.teams[h.champ])m[h.year]=T(h.champ).abbr;});return m;}
function ringsOf(p,cm){cm=cm||champAbbrs();return (p.hist||[]).filter(h=>cm[h.y]===h.t).length;}
const seasonPts=(o,pos)=>(o>=90?10:o>=85?5:o>=80?2:0)*(pos==='OL'?1.5:1);
function statPts(pos,c){c=c||{};const z=k=>c[k]||0;
  return {QB:z('pY')/1000*.9+z('pT')*.18,RB:z('rY')/1000*4.5+z('rT')*.45,WR:z('cY')/1000*4.2+z('cT')*.4,TE:z('cY')/1000*5.5+z('cT')*.55,
    DL:z('sk')*.38+z('tk')*.012,LB:z('sk')*.3+z('tk')*.02+z('dI')*.8,CB:z('dI')*1.2+z('tk')*.02,S:z('dI')*1+z('tk')*.02,K:z('fg')*.1,OL:0,P:0}[pos]||0;}
/* only what a player did in this league counts: nothing is credited for years before it existed */
function hofScore(p,cm){let s=0;(p.hist||[]).forEach(h=>s+=seasonPts(h.o,p.pos));(p.aw||[]).forEach(a=>s+=AWP[a.k]||0);return s+ringsOf(p,cm)*7+statPts(p.pos,p.car);}
function hofOdds(p,cm){
  if((G.hof||[]).some(h=>h.p.id===p.id))return 1;
  // "if he retired today": only what he has already done, plus the season in progress
  let sc=hofScore(p,cm);
  if(G.phase==='regular'&&p.s&&p.s.gp)sc+=statPts(p.pos,p.s)+seasonPts(p.ovr,p.pos)*Math.min(1,p.s.gp/G.sched.length);
  const x=(sc-HOF_LINE)/10;return 1/(1+Math.exp(-x*1.6));
}
function mainTeam(p){const c={};(p.hist||[]).forEach(h=>{c[h.t]=(c[h.t]||0)+1;});const ab=Object.entries(c).sort((a,b)=>b[1]-a[1])[0];const t=ab&&G.teams.find(x=>x.abbr===ab[0]);return t?t.id:null;}
function hofConsider(ret){
  G.hof=G.hof||[];const cm=champAbbrs();
  ret.filter(p=>(p.hist||[]).length).map(p=>({p,sc:hofScore(p,cm)})).filter(x=>x.sc>=HOF_LINE).sort((a,b)=>b.sc-a.sc).forEach(({p,sc})=>{
    const tid=mainTeam(p),snap=JSON.parse(JSON.stringify({id:p.id,f:p.f,l:p.l,pos:p.pos,age:p.age,ovr:p.ovr,jn:p.jn,hist:p.hist,car:p.car,aw:p.aw||[],org:p.org}));
    snap.tid=tid;G.hof.push({p:snap,y:G.year,sc:Math.round(sc),rings:ringsOf(p,cm),peak:Math.max(p.ovr,...p.hist.map(h=>h.o||0)),y0:p.hist[0].y,y1:p.hist[p.hist.length-1].y,unv:false});
    addNews(`${p.pos} ${fname(p)} retired as a future Hall of Famer.`);});
}
const hofClass=y=>(G.hof||[]).filter(h=>h.y===y&&!h.unv);
function hofHighlights(h){const p=h.p,c=p.car||{},aw={};(p.aw||[]).forEach(a=>aw[a.k]=(aw[a.k]||0)+1);
  const bits=Object.entries(aw).sort((a,b)=>(AWP[b[0]]||0)-(AWP[a[0]]||0)).map(([k,n])=>`${n>1?n+'× ':''}${AWARD_SHORT[k]}`);
  if(h.rings)bits.push(`${h.rings} ${CUP}${h.rings>1?'s':''}`);
  const st={QB:[['pY','pass yds'],['pT','pass TD']],RB:[['rY','rush yds'],['rT','rush TD']],WR:[['cY','rec yds'],['cT','rec TD']],TE:[['cY','rec yds'],['cT','rec TD']],DL:[['sk','sacks']],LB:[['tk','tackles'],['sk','sacks']],CB:[['dI','INT']],S:[['dI','INT'],['tk','tackles']],K:[['fg','FG']]}[p.pos]||[];
  st.forEach(([k,l])=>{if(c[k])bits.push(`${Math.round(c[k]).toLocaleString()} ${l}`);});
  if(!bits.length)bits.push(`Peak ${h.peak} OVR`);return bits.join(' · ');}
const STATUE_POSES={QB:['throw','victory','hips','throw'],RB:['stiff','cradle','victory'],WR:['stiff','victory','cradle','point'],TE:['stiff','cradle','flex'],OL:['flex','hips','arms'],DL:['flex','hips','arms','point'],LB:['flex','point','hips','arms'],CB:['point','cradle','flex','arms'],S:['point','flex','hips','cradle'],K:['hold','hips','victory'],P:['hold','hips','arms']};
function statueSVG(h){const t=h.p.tid!=null&&G.teams[h.p.tid]?T(h.p.tid):{color:'#555',c2:'#AAA'},ps=STATUE_POSES[h.p.pos]||['flex'];return coverArt(h.p,t,true,ps[Math.floor(seeded(h.p.id*17+3)()*ps.length)]);}
function hofGoats(){const L=(G.hof||[]).filter(h=>h.unv),g={},n={};L.forEach(h=>{const k=h.p.pos,c=g[k];n[k]=(n[k]||0)+1;if(!c||hofRank(h)>hofRank(c))g[k]=h;});for(const k in g)if(n[k]<2)delete g[k];return g;}
const hofRank=h=>(h.sc||0)+(h.peak||0)*.01;
function hallLaurel(){let o='';for(let i=0;i<9;i++){const d=252-i*14,a=d*Math.PI/180,x=60+36*Math.cos(a),y=42-36*Math.sin(a),r=Math.atan2(Math.cos(a),Math.sin(a))*180/Math.PI+(i%2?34:-30),k=i>6?.8:1;o+=`<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${(9*k).toFixed(1)}" ry="${(3.3*k).toFixed(1)}" transform="rotate(${r.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;}
  return `<svg class="hall-crest" viewBox="0 0 120 84" aria-hidden="true"><defs><linearGradient id="hallG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#F6DC8A"/><stop offset=".45" stop-color="#C9982F"/><stop offset=".7" stop-color="#F3D57A"/><stop offset="1" stop-color="#8C6A1E"/></linearGradient></defs><g fill="url(#hallG)"><g>${o}</g><g transform="translate(120 0) scale(-1 1)">${o}</g><path d="M60 24l5.3 11.4 12.5 1.5-9.2 8.6 2.4 12.3L60 51.6l-11 6.2 2.4-12.3-9.2-8.6 12.5-1.5z"/></g></svg>`;}
function hofTab(){
  const L=(G.hof||[]).filter(h=>h.unv).sort((a,b)=>b.y-a.y||b.sc-a.sc),GH=(G.gmHof||[]).filter(h=>h.unv&&gmById(h.gid)).sort((a,b)=>b.y-a.y||b.sc-a.sc);
  const yrsAll=[...new Set([...L,...GH].map(h=>h.y))].sort((a,b)=>b-a),n=L.length+GH.length;
  const hero=`<div class="hall-hero"><i class="hall-beam"></i><i class="hall-beam r"></i>${hallLaurel()}<div class="hall-eb">The Gridiron</div><h2 class="hall-t">Hall of Fame</h2><div class="hall-rule"><i></i><b></b><i></i></div>${n?`<div class="hall-stats"><div><b>${n}</b><span>Legend${n===1?'':'s'}</span></div><div><b>${yrsAll.length}</b><span>Class${yrsAll.length===1?'':'es'}</span></div><div><b>${yrsAll[yrsAll.length-1]}</b><span>First class</span></div></div>`:`<p class="hall-open">The pedestals are waiting.</p>`}</div>`;
  if(!n)return `<div class="hall">${hero}<p class="hall-empty">No one has been enshrined yet. Retired greats are judged every offseason and unveiled at the next Honors Night. Check any player's odds on his profile.</p></div>`;
  const hp=['ALL',...POS_ORDER,'GM'].includes(UI.hofPos)?UI.hofPos:'ALL',goats=hofGoats(),gtop=GH.slice().sort((a,b)=>b.sc-a.sc)[0];
  const tile=(h,o)=>{const gm=h.gid!=null&&!h.p,g=gm?gmById(h.gid):null,goat=gm?(gtop===h&&GH.length>1):goats[h.p.pos]===h;
    const sub=gm?`GM · ${h.tids.map(x=>G.teams[x]?T(x).abbr:'').filter(Boolean).join(', ')} · ${h.y0}–${h.y1}`:`${h.p.pos} · ${h.p.tid!=null&&G.teams[h.p.tid]?T(h.p.tid).city:'—'} · ${h.y0}–${h.y1}`;
    return `<button class="hx${o.big?' big':''}${gm?' gm':''}${goat?' goat':''}" data-act="${gm?'gm':'player'}" data-v="${gm?h.gid:h.p.id}"><span class="hx-niche">${o.rank?`<em class="hx-rk">No. ${o.rank}</em>`:''}${gm?`<span class="hx-frame">${faceSVG(gmFaceObj(g))}</span>`:`<span class="hx-st">${statueSVG(h)}</span><i class="hx-ped"></i>`}</span><span class="hx-plq">${goat?'<span class="hx-goat">🐐 GOAT</span>':''}<b>${gm?gmName(g):fname(h.p)}</b><small>${sub}${o.cls?` · Class of ${h.y}`:''}</small><small class="hx-hl">${gm?gmHofLine(h):hofHighlights(h)}</small></span></button>`;};
  const grid=(A,o)=>{const m=A.length,fb=o.lead||m%2===1,lb=(m-(fb?1:0))%2===1;return `<div class="hall-grid">${A.map((h,i)=>tile(h,{big:(i===0&&fb)||(i===m-1&&lb),rank:o.rank?i+1:0,cls:o.cls})).join('')}</div>`;};
  const chips=`<div class="chips hall-chips" data-key="hofPos">${['ALL',...POS_ORDER,'GM'].map(k=>`<button class="chip ${hp===k?'on':''}" data-act="hofPos" data-v="${k}">${k==='ALL'?'All':k}</button>`).join('')}</div>`;
  const wing=(t,s)=>`<div class="hall-cls"><i></i><span>${t}${s?`<small>${s}</small>`:''}</span><i></i></div>`;
  let body;
  /* a long league has decades of classes: show the newest few, the rest one tap away; each class skips layout until it scrolls into view */
  if(hp==='ALL'){const HOF_FIRST=6,show=UI.hofMore?yrsAll:yrsAll.slice(0,HOF_FIRST);
    body=show.map(y=>{const A=[...L.filter(h=>h.y===y),...GH.filter(h=>h.y===y)];return `<section class="hall-yr">${wing(`Class of ${y}`,`${A.length} inductee${A.length===1?'':'s'}`)+grid(A,{})}</section>`;}).join('')
      +(show.length<yrsAll.length?`<button class="btn hall-more" data-act="hofMore">Show ${yrsAll.length-show.length} older class${yrsAll.length-show.length===1?'':'es'}</button>`:'');}
  else if(hp==='GM'){const P=GH.slice().sort((a,b)=>b.sc-a.sc);body=wing('The Architects',P.length?'General managers, ranked':'')+(P.length?grid(P,{lead:1,rank:1,cls:1}):`<p class="hall-empty">No general managers have been enshrined yet.</p>`);}
  else{const P=L.filter(h=>h.p.pos===hp).sort((a,b)=>hofRank(b)-hofRank(a));body=wing(({QB:'Quarterbacks',RB:'Running backs',WR:'Wide receivers',TE:'Tight ends',OL:'Offensive line',DL:'Defensive line',LB:'Linebackers',CB:'Cornerbacks',S:'Safeties',K:'Kickers',P:'Punters'})[hp]||hp,P.length?'Ranked by greatness':'')+(P.length?grid(P,{lead:1,rank:1,cls:1}):`<p class="hall-empty">No ${(({QB:'quarterbacks',RB:'running backs',WR:'wide receivers',TE:'tight ends',OL:'offensive linemen',DL:'defensive linemen',LB:'linebackers',CB:'cornerbacks',S:'safeties',K:'kickers',P:'punters'})[hp])||hp+'s'} have been enshrined yet.</p>`);}
  return `<div class="hall">${hero}${chips}${body}</div>`;
}
/* one member of a team: Statesmen -> Statesman, Peaks -> Peak; names that are not plurals (Fog, Krewe, Surf) stay as they are */
const tmOne=t=>/men$/.test(t.name)?t.name.replace(/men$/,'man'):/[^s]s$/.test(t.name)?t.name.slice(0,-1):t.name;
function hofDraftLine(p){const o=p.org,y0=G.recStart||2026;if(!o)return '';
  if(o.y<y0)return `In the league from its first season, ${y0}`;
  if(o.t==='d'){const t=G.teams[o.tid];return `Drafted ${o.y} · Round ${o.rd}, pick ${o.pk} overall${t?' · '+t.city+' '+t.name:''}`;}
  return `Undrafted · entered the league in ${o.y}`;}
function hofSheet(h){const p=h.p,t=p.tid!=null&&G.teams[p.tid]?T(p.tid):null,dl=hofDraftLine(p);
  return `<div class="hofhead"><span class="hofbig">${statueSVG(h)}</span><div style="min-width:0"><div class="eyebrow hofgold">Hall of Fame · Class of ${h.y}</div><h2 class="ps-nm" style="--n:${fname(p).length}">${fname(p)}</h2>${awardChips(p)}</div></div>
    <div class="bigovr"><div><span class="eyebrow">Peak</span><b style="color:var(--gold)">${h.peak}</b></div><div><span class="eyebrow">Career</span><b style="font-size:26px">${h.y0}–${h.y1}</b></div></div>
    <div class="hof-ln">${dl?`<div>${dl}</div>`:''}<div>${p.pos}${t?` · Best known as ${aOf(t.city)} ${t.city} ${tmOne(t)}`:''}</div><div>${hofHighlights(h)}</div></div>
    ${yearByYear(p,UI.sheet&&UI.sheet.all,'hofgold')||''}`;}
/* awards-night unveiling */
function hofStage(el,A){
  const cls=hofClass(G.year),i=UI.hofI||0;if(i>=cls.length){UI.hofI=null;return false;}
  const h=cls[i],key=`hof-${i}-${UI.hofRev?1:0}`;if(!el.hidden&&el.dataset.k===key)return true;el.dataset.k=key;el.hidden=false;
  const t=h.p.tid!=null&&G.teams[h.p.tid]?T(h.p.tid):null;
  el.innerHTML=`<div class="aw-stage"><div class="aw-top"><span class="aw-eb">Hall of Fame · Class of ${G.year}${cls.length>1?` · ${i+1} of ${cls.length}`:''}</span></div>
    <div class="aw-title">${UI.hofRev?fname(h.p):'Enshrinement'}</div><div class="aw-sub">${UI.hofRev?`${h.p.pos}${t?' · '+t.city+' '+t.name:''} · ${h.y0}–${h.y1}`:'A legend takes his place among the greatest ever'}</div>
    <div class="hofstage ${UI.hofRev?'rev':''}"><div class="hofspot"></div><div class="hofstat">${statueSVG(h)}</div><div class="hofped"><span>${UI.hofRev?fname(h.p).toUpperCase():'?'}</span></div>
      <svg class="hofcloth" viewBox="0 0 200 260" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="hcl" x1="0" x2="1"><stop offset="0" stop-color="#5E0E16"/><stop offset=".25" stop-color="#9B1B26"/><stop offset=".5" stop-color="#6E111B"/><stop offset=".75" stop-color="#A82231"/><stop offset="1" stop-color="#5A0C14"/></linearGradient></defs>
        <path d="M100 4C60 6 34 22 26 60L8 250Q60 262 100 254Q140 262 192 250L174 60C166 22 140 6 100 4Z" fill="url(#hcl)"/>
        <path d="M70 30L52 250M100 20V255M130 30L148 250" stroke="#3E070D" stroke-opacity=".45" stroke-width="3" fill="none"/>
        <path d="M14 236Q100 258 186 236" stroke="#E2B44F" stroke-width="5" fill="none"/></svg></div>
    ${UI.hofRev?`<div class="aw-cw hofhl2">${hofHighlights(h)}</div><button class="btn aw-btn" data-act="hofNext">${i+1<cls.length?'Next inductee':`On to the ${CUP}`}</button>`:`<button class="btn aw-btn" data-act="hofUnveil">Pull the sheet</button>`}</div>`;
  return true;
}
/* cover art: premade athletic bodies posed by position */
function jerseyNo(p){const r=seeded(p.id*31+5),I=(a,b)=>a+Math.floor(r()*(b-a+1));
  return {QB:I(1,19),RB:I(20,39),WR:r()<.5?I(10,19):I(80,89),TE:I(80,89),OL:I(60,79),DL:I(90,99),LB:I(40,59),CB:I(20,39),S:I(20,49),K:I(1,19),P:I(1,19)}[p.pos]||I(1,99);}
function coverArt(p,t,plain,poseOv){
  const skin=SKIN[Math.floor(seeded(p.id)()*SKIN.length)],c1=t.color,c2=t.c2||'#FFFFFF',pants=shade(c2,.92),glove=c2,dk='#0A0D12',tr=jerseyTrim(c1,t.c2),und=shade(c1,.72);
  const pose=poseOv||{QB:'throw',RB:'stiff',WR:'stiff',TE:'stiff',DL:'flex',LB:'flex',OL:'flex',CB:'point',S:'point',K:'hold',P:'hold'}[p.pos]||'flex';
  const seg=(pts,w,col)=>`<polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const arm=(sh,el,hd)=>seg([sh,el],30,c1)+seg([el,hd],21,skin)+`<circle cx="${hd[0]}" cy="${hd[1]}" r="12" fill="${glove}" stroke="${dk}" stroke-opacity=".25" stroke-width="2"/>`;
  const ball=(x,y,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="25" ry="15" fill="#7A3E1D" stroke="${dk}" stroke-width="2.4"/><path d="M-21 -3Q-23 0 -21 3M21 -3Q23 0 21 3" stroke="#FFFFFF" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M-9 0H9M-6 -4V4M-2 -4V4M2 -4V4M6 -4V4" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></g>`;
  const L=pose==='stiff'
    ?seg([[128,252],[104,312]],38,pants)+seg([[104,312],[92,370]],28,c1)+`<ellipse cx="88" cy="380" rx="20" ry="9" fill="${dk}"/>`
     +seg([[172,252],[214,300]],38,pants)+seg([[214,300],[246,350]],28,c1)+`<ellipse cx="252" cy="358" rx="20" ry="9" transform="rotate(30 252 358)" fill="${dk}"/>`
    :seg([[130,252],[120,318]],40,pants)+seg([[120,318],[116,376]],29,c1)+`<ellipse cx="112" cy="386" rx="21" ry="9" fill="${dk}"/>`
     +seg([[170,252],[180,318]],40,pants)+seg([[180,318],[184,376]],29,c1)+`<ellipse cx="188" cy="386" rx="21" ry="9" fill="${dk}"/>`;
  const torso=`<path d="M84 134Q86 112 114 110L186 110Q214 112 216 134L203 180L192 252L108 252L97 180Z" fill="${c1}"/>
    <ellipse cx="96" cy="132" rx="27" ry="19" fill="${shade(c1,1.12)}"/><ellipse cx="204" cy="132" rx="27" ry="19" fill="${shade(c1,1.12)}"/>
    <path d="M76 134Q84 120 104 116M74 142Q82 128 104 123M224 134Q216 120 196 116M226 142Q218 128 196 123" fill="none" stroke="${tr}" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M120 111L150 145L180 111Q150 119 120 111Z" fill="${und}"/>
    <path d="M114 110L150 150L186 110" fill="none" stroke="${tr}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
    <rect x="106" y="244" width="88" height="11" rx="3" fill="${dk}"/>
    <text x="150" y="216" text-anchor="middle" style="font-family:var(--display),Impact,sans-serif;font-weight:800" font-size="62" fill="${tr}" stroke="${und}" stroke-width="2" paint-order="stroke">${jerseyFor(p,t)}</text>`;
  const A={throw:arm([206,140],[244,120],[236,72])+ball(238,56,-35)+arm([94,140],[58,168],[34,150]),
    stiff:arm([94,140],[52,138],[16,126])+arm([206,140],[226,190],[188,208])+ball(198,196,-15),
    flex:arm([94,140],[48,146],[52,92])+arm([206,140],[252,146],[248,92]),
    point:arm([94,140],[66,192],[106,218])+arm([206,140],[226,92],[236,40]),
    hold:arm([94,140],[66,192],[106,218])+arm([206,140],[242,150],[250,104])+ball(252,84,-60),
    victory:arm([94,140],[60,182],[98,222])+arm([206,140],[240,92],[232,40])+ball(232,20,-80),
    hips:arm([94,140],[50,184],[100,236])+arm([206,140],[250,184],[200,236]),
    arms:arm([94,140],[56,98],[68,44])+arm([206,140],[244,98],[232,44]),
    cradle:arm([206,140],[250,176],[262,226])+arm([94,140],[66,194],[124,212])+ball(140,206,12)}[pose];
  return uniqSVG(`<svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    ${plain?`<defs><filter id="brz" color-interpolation-filters="sRGB"><feColorMatrix type="matrix" values="0.25 0.75 0.09 0 0.16  0.17 0.52 0.06 0 0.09  0.09 0.28 0.03 0 0.03  0 0 0 1 0"/></filter></defs><g filter="url(#brz)">`:''}${L}${torso}<svg x="77" y="10" width="146" height="146" viewBox="0 0 64 64">${faceSVG(p,true).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</svg>${A}${plain?'</g>':''}</svg>`);
}
const ph=(p,cls='')=>`<span class="fw ${cls}">${faceSVG(p)}<span class="pp">${p.pos}</span></span>`;

