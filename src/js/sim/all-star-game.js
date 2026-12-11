/* ===================== GFL All-Star Game =====================
   Played the week before the Gridiron Bowl: each conference's best healthy players, minus the two teams still playing, AGC
   against NGC on a neutral field. It is an exhibition: no stats, records, scorigami or injuries carry over. */
const ASG_N_POS={QB:3,RB:3,WR:5,TE:3,OL:8,DL:7,LB:5,CB:5,S:4,K:1,P:1};
const asgDone=()=>!!(G.asg&&G.asg.y===G.year&&G.asg.g&&G.asg.g.played);
function asgOut(){const g=G.po&&G.po.rounds[3]&&G.po.rounds[3][0];return g?[g.h,g.a]:[];}
/* the squads: best players by overall at every position, health and the Gridiron Bowl permitting */
function asgPick(conf){const bar=new Set(asgOut()),pool=G.players.filter(p=>p.tid!=null&&p.tid<900&&T(p.tid)&&T(p.tid).conf===conf&&!bar.has(p.tid)&&!out(p)),o={};
  POS_ORDER.forEach(pos=>{o[pos]=pool.filter(p=>p.pos===pos).sort((a,b)=>b.ovr-a.ovr).slice(0,ASG_N_POS[pos]||2).map(p=>p.id);});return o;}
function asgSquads(){if(!G.asg||G.asg.y!==G.year)G.asg={y:G.year,sq:[asgPick(0),asgPick(1)],g:null};return G.asg.sq;}
function asgPlay(){
  if(asgDone())return G.asg.g;
  const sq=asgSquads(),pm=new Map(G.players.map(p=>[p.id,p])),moved=[];
  const g={id:9e6+G.year,h:ASG_N,a:ASG_A,asg:1,neutral:false,fv:50},prevRC=RC;
  try{
    sq.forEach((S,i)=>Object.values(S).flat().forEach(id=>{const p=pm.get(id);if(p){moved.push([p,p.tid]);p.tid=i?ASG_N:ASG_A;}}));
    RC=null;simGame(g,true);
    g.plays=g.plays||null;
  }finally{moved.forEach(([p,t])=>{p.tid=t;});RC=prevRC;}
  /* the MVP: the best line on the winning side */
  const sd=g.w===g.h?1:0,val=o=>(o.pY||0)*.04+(o.pT||0)*4-(o.pI||0)*3+(o.rY||0)*.1+(o.rT||0)*6+(o.cY||0)*.1+(o.cT||0)*6+(o.sk||0)*4+(o.dI||0)*5+(o.tk||0)*.5+(o.fg||0)*1.5;
  const best=(g.box||[]).filter(b=>b[1]===sd).sort((x,y)=>val(y[2])-val(x[2]))[0];
  G.asg.g=g;G.asg.mvp=best?best[0]:null;
  {G.asgSel=G.asgSel||{};sq.forEach(S=>Object.values(S).flat().forEach(id=>{G.asgSel[id]=(G.asgSel[id]||0)+1;}));}   /* every name on either roster earns a selection, once the game is in the books */
  /* the all-time series, AGC wins and NGC wins */
  {const R=G.asgRec||(G.asgRec=[0,0]);R[g.w===ASG_A?0:1]++;}
  const W=T(g.w),L=T(g.l),mv=best?pm.get(best[0]):null;
  try{addNews(`All-Star Game: ${W.abbr} ${Math.max(g.hs,g.as)}, ${L.abbr} ${Math.min(g.hs,g.as)}${mv?`. MVP: ${fname(mv)} (${T(mv.tid).abbr} ${mv.pos})`:''}.`);}catch(e){softErr('addNews',e);}
  return g;}
function asgAfter(){try{bowlFeature();}catch(e){softErr('bowlFeature',e);}}
let asgOvrC=null;
function asgOvr(){/* each All-Star side's team OVR, worked out the same way as a club's */
  const sq=asgSquads(),key=G.year+':'+JSON.stringify(sq);if(asgOvrC&&asgOvrC.k===key)return asgOvrC.v;
  const pm=new Map(G.players.map(p=>[p.id,p])),moved=[],prevRC=RC;let v=[0,0];
  try{sq.forEach((S,i)=>Object.values(S).flat().forEach(id=>{const p=pm.get(id);if(p){moved.push([p,p.tid]);p.tid=i?ASG_N:ASG_A;}}));
    RC=null;v=[Math.round(teamRatings(ASG_A).ovr),Math.round(teamRatings(ASG_N).ovr)];}
  finally{moved.forEach(([p,t])=>p.tid=t);RC=prevRC;}
  asgOvrC={k:key,v};return v;}
function ovrShade(o){/* deeper green for a higher OVR */const k=Math.max(0,Math.min(1,(o-60)/40));
  const mix=(a,b)=>Math.round(a+(b-a)*k);return `rgb(${mix(134,22)},${mix(214,110)},${mix(150,58)})`;}
/* the All-Star Game's own mark: a split AGC-red / NGC-blue shield with the star, under a GFL ribbon */
function honorsLogo(){{const u=teamLogoURL('_HON');if(u)return `<svg class="gh-logo" aria-label="Gridiron Honors" viewBox="0 0 120 120"><image href="${u}" x="0" y="0" width="120" height="120" preserveAspectRatio="xMidYMid meet"/></svg>`;}return uniqSVG(`<svg class="gh-logo" viewBox="0 0 120 120" aria-label="Gridiron Honors"><defs>
  <linearGradient id="ghG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF0BE"/><stop offset=".45" stop-color="#E2B44F"/><stop offset="1" stop-color="#9C7424"/></linearGradient>
  <radialGradient id="ghD" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="#26303C"/><stop offset="1" stop-color="#0A0E14"/></radialGradient>
  <path id="ghArc" d="M24 62A36 36 0 0 1 96 62"/></defs>
  <circle cx="60" cy="62" r="54" fill="url(#ghD)"/><circle cx="60" cy="62" r="54" fill="none" stroke="url(#ghG)" stroke-width="3"/>
  <circle cx="60" cy="62" r="48.5" fill="none" stroke="#E2B44F" stroke-width=".7" opacity=".55"/><ellipse cx="38.8" cy="95.9" rx="2.6" ry="6.2" transform="rotate(122 38.8 95.9) translate(0 0)" fill="url(#ghG)"/><ellipse cx="81.2" cy="95.9" rx="2.6" ry="6.2" transform="rotate(58 81.2 95.9) translate(0 0)" fill="url(#ghG)"/><ellipse cx="31.7" cy="90.3" rx="2.6" ry="6.2" transform="rotate(135 31.7 90.3) translate(0 0)" fill="url(#ghG)"/><ellipse cx="88.3" cy="90.3" rx="2.6" ry="6.2" transform="rotate(45 88.3 90.3) translate(0 0)" fill="url(#ghG)"/><ellipse cx="26.1" cy="83.2" rx="2.6" ry="6.2" transform="rotate(148 26.1 83.2) translate(0 0)" fill="url(#ghG)"/><ellipse cx="93.9" cy="83.2" rx="2.6" ry="6.2" transform="rotate(32 93.9 83.2) translate(0 0)" fill="url(#ghG)"/><ellipse cx="22.2" cy="75.0" rx="2.6" ry="6.2" transform="rotate(161 22.2 75.0) translate(0 0)" fill="url(#ghG)"/><ellipse cx="97.8" cy="75.0" rx="2.6" ry="6.2" transform="rotate(19 97.8 75.0) translate(0 0)" fill="url(#ghG)"/><ellipse cx="20.2" cy="66.2" rx="2.6" ry="6.2" transform="rotate(174 20.2 66.2) translate(0 0)" fill="url(#ghG)"/><ellipse cx="99.8" cy="66.2" rx="2.6" ry="6.2" transform="rotate(6 99.8 66.2) translate(0 0)" fill="url(#ghG)"/><ellipse cx="20.3" cy="57.1" rx="2.6" ry="6.2" transform="rotate(187 20.3 57.1) translate(0 0)" fill="url(#ghG)"/><ellipse cx="99.7" cy="57.1" rx="2.6" ry="6.2" transform="rotate(-7 99.7 57.1) translate(0 0)" fill="url(#ghG)"/><ellipse cx="22.4" cy="48.3" rx="2.6" ry="6.2" transform="rotate(200 22.4 48.3) translate(0 0)" fill="url(#ghG)"/><ellipse cx="97.6" cy="48.3" rx="2.6" ry="6.2" transform="rotate(-20 97.6 48.3) translate(0 0)" fill="url(#ghG)"/><ellipse cx="26.5" cy="40.2" rx="2.6" ry="6.2" transform="rotate(213 26.5 40.2) translate(0 0)" fill="url(#ghG)"/><ellipse cx="93.5" cy="40.2" rx="2.6" ry="6.2" transform="rotate(-33 93.5 40.2) translate(0 0)" fill="url(#ghG)"/>

  <ellipse cx="38.1" cy="90.0" rx="2.2" ry="5.4" transform="rotate(163 38.1 90.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="81.9" cy="90.0" rx="2.2" ry="5.4" transform="rotate(17 81.9 90.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="32.4" cy="84.3" rx="2.2" ry="5.4" transform="rotate(176 32.4 84.3)" fill="url(#ghG)" opacity=".85"/><ellipse cx="87.6" cy="84.3" rx="2.2" ry="5.4" transform="rotate(4 87.6 84.3)" fill="url(#ghG)" opacity=".85"/><ellipse cx="28.1" cy="77.6" rx="2.2" ry="5.4" transform="rotate(189 28.1 77.6)" fill="url(#ghG)" opacity=".85"/><ellipse cx="91.9" cy="77.6" rx="2.2" ry="5.4" transform="rotate(-9 91.9 77.6)" fill="url(#ghG)" opacity=".85"/><ellipse cx="25.4" cy="70.0" rx="2.2" ry="5.4" transform="rotate(202 25.4 70.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="94.6" cy="70.0" rx="2.2" ry="5.4" transform="rotate(-22 94.6 70.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="24.5" cy="62.0" rx="2.2" ry="5.4" transform="rotate(215 24.5 62.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="95.5" cy="62.0" rx="2.2" ry="5.4" transform="rotate(-35 95.5 62.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="25.4" cy="54.0" rx="2.2" ry="5.4" transform="rotate(228 25.4 54.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="94.6" cy="54.0" rx="2.2" ry="5.4" transform="rotate(-48 94.6 54.0)" fill="url(#ghG)" opacity=".85"/><ellipse cx="28.1" cy="46.4" rx="2.2" ry="5.4" transform="rotate(241 28.1 46.4)" fill="url(#ghG)" opacity=".85"/><ellipse cx="91.9" cy="46.4" rx="2.2" ry="5.4" transform="rotate(-61 91.9 46.4)" fill="url(#ghG)" opacity=".85"/><text font-size="9.5" font-weight="900" letter-spacing="2.6" fill="#F6E3A6" style="font-family:var(--display)"><textPath href="#ghArc" startOffset="50%" text-anchor="middle">GRIDIRON</textPath></text>
  <polygon points="60.0,41.0 64.2,52.2 76.2,52.7 66.8,60.2 70.0,71.8 60.0,65.2 50.0,71.8 53.2,60.2 43.8,52.7 55.8,52.2" fill="#05080C" opacity=".5" transform="translate(0 1.8)"/>
  <polygon points="60.0,41.0 64.2,52.2 76.2,52.7 66.8,60.2 70.0,71.8 60.0,65.2 50.0,71.8 53.2,60.2 43.8,52.7 55.8,52.2" fill="url(#ghG)" stroke="#FFF4CF" stroke-width=".8" stroke-linejoin="round"/>

  <path d="M14 84L26 81V99L14 96L19 90Z" fill="#8A6620"/><path d="M106 84L94 81V99L106 96L101 90Z" fill="#8A6620"/>
  <path d="M22 79H98V97H22Z" fill="url(#ghG)"/><path d="M22 79H98V97H22Z" fill="none" stroke="#FFF4CF" stroke-width=".6" opacity=".6"/>
  <text x="60" y="92.6" text-anchor="middle" font-size="12" font-weight="900" letter-spacing="2.2" textLength="62" lengthAdjust="spacingAndGlyphs" fill="#1A1206" style="font-family:var(--display)">HONORS</text></svg>`);}
function asgLogo(){{const u=teamLogoURL('_ASG');if(u)return `<svg class="asg-logo" aria-label="GFL All-Star Game" viewBox="0 0 140 140"><image href="${u}" x="0" y="0" width="140" height="140" preserveAspectRatio="xMidYMid meet"/></svg>`;}return uniqSVG(`<svg class="asg-logo" viewBox="0 0 140 140" aria-label="GFL All-Star Game"><defs>
  <linearGradient id="asgR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0424B"/><stop offset="1" stop-color="#9E1F28"/></linearGradient>
  <linearGradient id="asgB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3C74D6"/><stop offset="1" stop-color="#1B3F8C"/></linearGradient>
  <linearGradient id="asgG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FCEBB0"/><stop offset=".5" stop-color="#D4A848"/><stop offset="1" stop-color="#9A7224"/></linearGradient>
  <linearGradient id="asgS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#DCE3EE"/></linearGradient>
  <clipPath id="asgC"><path d="M70 12L118 24V66C118 98 96 118 70 128C44 118 22 98 22 66V24Z"/></clipPath></defs>
  <path d="M70 5L125 18.5V66C125 103 100 125 70 136C40 125 15 103 15 66V18.5Z" fill="#0B1428"/>
  <path d="M70 8.5L121.5 21V66C121.5 101 98 121.5 70 132C42 121.5 18.5 101 18.5 66V21Z" fill="none" stroke="url(#asgG)" stroke-width="3"/>
  <g clip-path="url(#asgC)"><path d="M0 0H70V140H0Z" fill="url(#asgR)"/><path d="M70 0H140V140H70Z" fill="url(#asgB)"/>
    <path d="M70 0V140" stroke="#0B1428" stroke-width="2.5"/>
    <g opacity=".12" fill="#FFFFFF"><path d="M22 114H118V117H22ZM22 120H118V123H22Z"/></g></g>
  <path d="M70 12L118 24V66C118 98 96 118 70 128C44 118 22 98 22 66V24Z" fill="none" stroke="#0B1428" stroke-width="1.5"/>
  <g transform="translate(42 24.6) scale(.875)" opacity=".5"><path d="M8 2.5H56V31C56 47.4 45.2 57 32 62.2C18.8 57 8 47.4 8 31Z" fill="#05080C"/></g>
  ${LEAGUE_LOGO_SRC.replace('<svg ','<svg x="42" y="19" width="56" height="62" ')}
  <path d="M10 92L24 88V110L10 106L16 99Z" fill="#7A5A1A"/><path d="M130 92L116 88V110L130 106L124 99Z" fill="#7A5A1A"/>
  <path d="M20 86H120V108H20Z" fill="#0B1428"/><path d="M20 86H120M20 108H120" stroke="url(#asgG)" stroke-width="2"/>
  <text x="70" y="102.5" text-anchor="middle" font-size="14" font-weight="900" letter-spacing="1.6" textLength="86" lengthAdjust="spacingAndGlyphs" fill="#FFFFFF" style="font-family:var(--display)">ALL-STAR</text></svg>`);}function asgSheet(s){const sq=asgSquads(),side=UI.asgSide===1?1:0,pm=new Map(G.players.map(p=>[p.id,p])),S=sq[side],tm=T(side?ASG_N:ASG_A),g=asgDone()?G.asg.g:null,mvp=g&&G.asg.mvp!=null?pm.get(G.asg.mvp):null;
  const out=asgOut().map(t=>T(t).abbr).join(' and ');
  if(!G.asgRec&&asgDone()){G.asgRec=[0,0];G.asgRec[G.asg.g.w===ASG_A?0:1]=1;}   /* a save that played this year's game before the series was kept */
  const rec=G.asgRec||[0,0],ov=asgOvr(),
    hsd=(i)=>`<div class="asg-tm${i?' r':''}"><span class="asg-l">${confLogo(i)}</span><span class="asg-nm"><b>${i?'NGC':'AGC'}</b><i style="--og:${ovrShade(ov[i])}">${ov[i]} OVR</i></span></div>`,
    mid=g?`<b class="asg-sc">${g.as}<i>–</i>${g.hs}</b>`:`<em class="asg-vs">vs</em>`;
  return `<div class="asg-hd"><small class="asg-eb">${G.year} GFL All-Star Game${g?' · Final':''}</small>
    <div class="asg-mu">${hsd(0)}${mid}${hsd(1)}</div>
    <p class="asg-st">${g?(mvp?`MVP ${fname(mvp)}`:''):`Players from ${out} sit this one out.`}</p>
    <em class="asg-at">All-time series${rec[0]+rec[1]?`: ${rec[0]===rec[1]?`tied ${rec[0]}–${rec[1]}`:`${rec[0]>rec[1]?'AGC':'NGC'} leads ${Math.max(...rec)}–${Math.min(...rec)}`}`:' begins this year'}</em></div>
    <div class="seg">${[0,1].map(i=>`<button class="${side===i?'on':''}" data-act="asgSide" data-v="${i}">${confLogo(i)} ${i?'NGC':'AGC'} All-Stars</button>`).join('')}</div>
    ${POS_ORDER.map(pos=>{const ids=S[pos]||[];if(!ids.length)return '';return `<div class="asg-pos" style="--tc:${tm.color}"><div class="eyebrow">${(POS_FULL[pos]||posPl(pos)).toUpperCase()}</div><div class="list">${ids.map((id,k)=>{const p=pm.get(id);if(!p)return '';const t=p.tid!=null?T(p.tid):null;
      return `<button class="row asg-r${p.tid===G.user?' me':''}" data-act="player" data-v="${p.id}">${ph(p,'sm')}<span class="asg-n"><b>${fname(p)}${k<(POS[pos]||{start:1}).start?' <em>Starter</em>':''}</b><small>${t?t.city+' '+t.name:''} · ${(()=>{const n=((G.asgSel||{})[p.id]||0)+(asgDone()?0:1);return n<=1?'1st All-Star':`${n}× All-Star`;})()}</small></span>${t?badge(t,'sm'):''}<span class="asg-o">${p.ovr}</span></button>`;}).join('')}</div></div>`;}).join('')}`;}

