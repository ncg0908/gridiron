/* ---------- awards night ---------- */
function tuxSVG(p){
  const t=p.tid!=null&&G.teams[p.tid]?T(p.tid):{color:'#B8862B'},head=faceSVG(p,true).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
  return `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M2 64C3 53 14 47.5 32 47.5S61 53 62 64Z" fill="#14161B"/><path d="M24.5 47.8L32 63.5 39.5 47.8Q32 46.8 24.5 47.8Z" fill="#F7F7F4"/>
    ${head}<path d="M24.5 47.8L32 63.5 27.2 64 19.5 49.6Z" fill="#23262E"/><path d="M39.5 47.8L32 63.5 36.8 64 44.5 49.6Z" fill="#23262E"/>
    <path d="M27 49.2L31.4 51.4 27 53.6Z M37 49.2L32.6 51.4 37 53.6Z" fill="#0B0C10"/><circle cx="32" cy="51.4" r="1.4" fill="#0B0C10"/><circle cx="32" cy="57.5" r=".75" fill="#9AA0A8"/><circle cx="32" cy="61" r=".75" fill="#9AA0A8"/>
    <path d="M45.5 55.2l5.2-1.2.4 2.6-5.6.6z" fill="${t.color}" stroke="#F7F7F4" stroke-width=".5"/></svg>`;}
/* ---------- individual award statuette ---------- */
const AWFIG=`<svg viewBox="0 0 40 64" class="aw-fig" aria-hidden="true"><defs><linearGradient id="afg" x1="0" x2="1"><stop offset="0" stop-color="#FFF0B8"/><stop offset=".45" stop-color="#E2B44F"/><stop offset="1" stop-color="#94681A"/></linearGradient><linearGradient id="afw" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#4A2E1A"/><stop offset="1" stop-color="#22140B"/></linearGradient></defs>
  <path d="M7 52h26l3 11H4z" fill="url(#afw)"/><rect x="12" y="55.5" width="16" height="4" rx="1" fill="url(#afg)"/><path d="M11 48h18l1.5 4h-21z" fill="url(#afg)"/>
  <circle cx="22" cy="7" r="3.6" fill="url(#afg)"/><path d="M19.5 11.5c3-.6 5.6.6 6.4 3.4l1.4 6.6c.3 1.4-.4 2.6-1.8 2.9l-1.3 7.8 4.6 7.6 3 9.8h-3.8l-3.4-8.8-4.8-5.4-3.6 6.2L13 48H9l3.4-12.6 3.2-6.8.6-8.2-6 2.8L1.5 19.6l1.8-2.3 7 2.4z" fill="url(#afg)"/>
  <ellipse cx="27.6" cy="18" rx="3" ry="1.9" transform="rotate(-30 27.6 18)" fill="#8A5A1C"/></svg>`;
/* ---------- league crest for neutral site ---------- */
const LEAGUE_LOGO_SRC=teamLogoURL('_GFL')?`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-label="Gridiron Football League"><image href="${teamLogoURL('_GFL')}" x="0" y="0" width="64" height="64" preserveAspectRatio="xMidYMid meet"/></svg>`:`<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" aria-label="Gridiron Football League"><defs></defs><path d="M8 2.5H56V31C56 47.4 45.2 57 32 62.2C18.8 57 8 47.4 8 31Z" fill="#0B1F45"/><path d="M10.4 5H53.6V31C53.6 45.8 44 54.4 32 59.2C20 54.4 10.4 45.8 10.4 31Z" fill="#FFFFFF"/><path d="M12.4 7.4H51.6V31C51.6 44 43 51.8 32 56.4C21 51.8 12.4 44 12.4 31Z" fill="#0B1F45"/><rect x="12.4" y="7.4" width="39.2" height="18.1" fill="#C1272D"/><rect x="12.4" y="25.5" width="39.2" height="1.6" fill="#FFFFFF"/><g transform="translate(32 16.4)"><path d="M-11.5 0C-7.5-6.2 7.5-6.2 11.5 0C7.5 6.2-7.5 6.2-11.5 0Z" fill="#FFFFFF"/><path d="M-4.6 0H4.6M-2.8-1.7V1.7M-.9-1.7V1.7M.9-1.7V1.7M2.8-1.7V1.7" stroke="#C1272D" stroke-width="1.15" stroke-linecap="round"/><path d="M-8.6-1.6V1.6M8.6-1.6V1.6" stroke="#C1272D" stroke-width="1.1"/></g><text x="32" y="44.6" text-anchor="middle" style="font-family:'Saira Condensed','Arial Narrow',Impact,sans-serif;font-weight:800;font-size:15.5px;letter-spacing:.4px" fill="#FFFFFF">GFL</text></svg>`;
const TROPHY='<svg viewBox="0 0 24 24" class="aw-tr" aria-hidden="true"><path d="M7 3h10v6a5 5 0 01-10 0z" fill="url(#awg)"/><path d="M7 5H4a3 3 0 003 4.5M17 5h3a3 3 0 01-3 4.5" fill="none" stroke="#E2B44F" stroke-width="1.4"/><path d="M10.5 13.5h3v3.5h-3z" fill="#C9962E"/><path d="M8 17h8l1 3.5H7z" fill="url(#awg)"/><defs><linearGradient id="awg" x1="0" x2="1"><stop offset="0" stop-color="#F7DE8E"/><stop offset=".5" stop-color="#E2B44F"/><stop offset="1" stop-color="#A9781E"/></linearGradient></defs></svg>';
const awMarquee=()=>`<div class="aw-mq"><span class="aw-bulbs"></span><div class="aw-mqt">GRIDIRON <b>HONORS</b></div><div class="aw-mqy">${G.year} · Black-tie gala</div><span class="aw-bulbs"></span></div>`;
function renderAwards(){
  const el=$('aw'),A=G&&G.awards&&G.awards[G.year];
  if(!UI.awOpen||!A||UI.live){if(!el.hidden){el.hidden=true;el.innerHTML='';el.dataset.k='';}return;}
  const i=UI.awI||0,done=i>=A.list.length,key=`${G.year}-${i}-${UI.awRev?1:0}`;
  document.body.style.overflow='hidden';
  if(UI.hofI!=null&&hofStage(el,A))return;
  if(!el.hidden&&el.dataset.k===key)return;
  el.dataset.k=key;el.hidden=false;
  const pm=new Map(G.players.map(p=>[p.id,p]));
  const face=c=>`<span class="aw-tux">${tuxSVG(pm.get(c.pid)||{id:c.pid,tid:c.tid,pos:c.pos,age:28})}</span>`;
  if(done){
    el.innerHTML=`<div class="aw-curt l"></div><div class="aw-curt r"></div><div class="aw-stage">${awMarquee()}<div class="aw-title">Your winners</div><div class="aw-sub">The ${G.year} class of honorees</div>
      <div class="aw-sum">${A.list.map(a=>{const c=a.c.find(x=>x.pid===a.win);return c?`<div class="aw-sr" ${pm.get(c.pid)?`data-act="player" data-v="${c.pid}" role="button" style="cursor:pointer"`:''}>${face(c)}<div style="min-width:0"><div class="aw-sk">${uniqSVG(TROPHY)}${AWARD_DEFS.find(d=>d[0]===a.k)[1]}</div><div class="aw-sn">${c.n} ${(()=>{const o=c.ovr??(pm.get(c.pid)||{}).ovr;return o!=null?`<span class="aw-ovr ${ovrCls(pm.get(c.pid)?pm.get(c.pid).ovr:o)}">${ovrS(pm.get(c.pid),pm.get(c.pid)?pm.get(c.pid).ovr:o)}</span>`:'';})()}</div><div class="aw-sl">${c.pos} · ${T(c.tid).city} ${T(c.tid).name}${(()=>{const q=pm.get(c.pid);return q&&q.hb&&q.hb[0]===G.year&&q.hb[1]>0?`</div><div class="aw-sl"><b class="aw-hb">+${q.hb[1]} from honors</b>`:'';})()}</div></div>${badge(T(c.tid),'sm')}</div>`:'';}).join('')}</div>
      ${hofClass(G.year).length?`<button class="btn aw-btn" data-act="hofOpen">Hall of Fame class of ${G.year}</button>`:`<button class="btn aw-btn" data-act="awFinish">On to the ${CUP}</button>`}</div>`;
    return;
  }
  const a=A.list[i],title=AWARD_DEFS.find(d=>d[0]===a.k)[1],hitN=awBonus(a,'nom'),hitW=UI.awRev?awBonus(a,'win'):[];
  const pop=pid=>{const h=hitW.find(x=>x.pid===pid)||hitN.find(x=>x.pid===pid);return h?`<span class="aw-pop${hitW.length&&hitW[0].pid===pid?' w':''}">+${h.v}</span>`:'';};
  el.innerHTML=`<div class="aw-curt l"></div><div class="aw-curt r"></div><div class="aw-beam"></div><div class="aw-stage">${awMarquee()}<div class="aw-top"><span class="aw-eb">Award ${i+1} of ${A.list.length}</span><button class="link aw-skip" data-act="awSkip">Skip to winners</button></div>
    <div class="aw-tw">${uniqSVG(TROPHY)}<div class="aw-title">${title}</div></div><div class="aw-sub">${UI.awRev?'And the winner is…':'The nominees are…'}</div>
    <div class="aw-cands" id="awCands"><div class="aw-spot" id="awSpot"></div>
    ${a.c.map((c,j)=>`<div class="aw-c ${UI.awRev?(c.pid===a.win?'won':'lost'):''}" data-j="${j}" ${pm.get(c.pid)?`data-act="player" data-v="${c.pid}" role="button" style="cursor:pointer"`:''}>${face(c)}<div style="min-width:0;flex:1"><div class="aw-cn"><span class="aw-pos">${c.pos}</span><span class="aw-nm">${c.n}</span>${(()=>{const pl=pm.get(c.pid),o=pl?pl.ovr:c.ovr;if(o==null)return '';const h=hitW.find(x=>x.pid===c.pid)||hitN.find(x=>x.pid===c.pid);
      if(!h||!pl)return `<span class="aw-ovr ${ovrCls(o)}">${ovrS(pl,o)}</span>`;
      /* show the pre-boost number and badge first; swapped to the boosted values as the pop lands */
      const pre={...pl,ovr:o-h.v,sd:(pl.sd||0)-h.v};return `<span class="aw-ovr ${ovrCls(o-h.v)} boost" data-to="${encodeURIComponent(ovrS(pl,o))}" data-cls="${ovrCls(o)}" data-at="${hitW.some(x=>x.pid===c.pid)?1100:700}"><span class="aw-ov">${ovrS(pre,o-h.v)}</span>${pop(c.pid)}</span>`;})()}</div><div class="aw-cl">${c.line}</div><div class="aw-cw">${c.why}</div></div>${badge(T(c.tid),'sm')}${c.pid===a.win&&UI.awRev?'<span class="aw-rib">Winner</span>':''}</div>`).join('')||'<div class="aw-cl">No eligible players this season.</div>'}</div>
    ${UI.awRev?`<button class="btn aw-btn" data-act="awNext">${i+1<A.list.length?'Next award':'See all winners'}</button>`:`<div class="aw-env"><span class="aw-envb"></span><span class="aw-envc"><i class="aw-envl">${gflLogo()}</i></span><span class="aw-envp"></span><span class="aw-envf"></span><span class="aw-seal"></span></div><button class="btn aw-btn" data-act="awReveal" id="awRevealBtn">Open the envelope</button>`}</div>`;
  el.querySelectorAll('.aw-ovr[data-to]').forEach(x=>setTimeout(()=>{const v=x.querySelector('.aw-ov');if(!v)return;v.innerHTML=decodeURIComponent(x.dataset.to);x.className=x.className.replace(/\bq\d\b/,x.dataset.cls);x.classList.add('landed');},+x.dataset.at));
  if(UI.awRev){const j=a.c.findIndex(c=>c.pid===a.win);requestAnimationFrame(()=>placeSpot(j,false));}
}
function placeSpot(j,anim){
  const box=$('awCands'),sp=$('awSpot');if(!box||!sp)return;const c=box.querySelector(`.aw-c[data-j="${j}"]`);if(!c)return;
  sp.style.transition=anim?'top .28s cubic-bezier(.3,.7,.4,1),height .28s':'none';
  sp.style.top=(c.offsetTop-10)+'px';sp.style.height=(c.offsetHeight+20)+'px';sp.style.opacity='1';
}
let awTimers=[];
function clearAwTimers(){awTimers.forEach(clearTimeout);awTimers=[];}
function runSpotlight(){
  clearAwTimers();
  {const env=document.querySelector('.aw-env');if(env)env.classList.add('open');const sb=document.querySelector('#aw .aw-sub');if(sb)sb.textContent='And the winner is…';}
  const A=G.awards[G.year],a=A.list[UI.awI||0],win=a.c.findIndex(c=>c.pid===a.win),n=a.c.length;
  const btn=$('awRevealBtn');if(btn)btn.disabled=true;
  if(n<2||(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){UI.awRev=true;renderAwards();return;}
  const hops=[];let j=ri(0,n-1);for(let k=0;k<9+ri(0,2);k++){hops.push(j);j=(j+1)%n;}while(hops[hops.length-1]!==win)hops.push((hops[hops.length-1]+1)%n);
  let t=0;hops.forEach((h,k)=>{t+=140+k*k*9;awTimers.push(setTimeout(()=>placeSpot(h,true),t));});
  awTimers.push(setTimeout(()=>{awTimers=[];UI.awRev=true;renderAwards();},t+650));
}

/* ---------- cover athlete ---------- */
/* a retired cover athlete is no longer in the league: draw him from the Hall of Fame entry, or rebuild the face from his id (faces are seeded by id) in his cover-year team colors */
function covFP(c){const hf=((G.hof||[]).find(h=>h.p&&h.p.id===c.pid)||{}).p;return hf||{id:c.pid,tid:c.tid,pos:c.pos,age:c.age||28};}
function pickCover(){
  G.cover=G.cover||{};if(G.cover[G.year])return G.cover[G.year];
  const A=G.awards&&G.awards[G.year-1],win=k=>A&&A.revealed&&A.list.find(a=>a.k===k)?.win;
  const lastChamp=G.history&&G.history[0]&&G.history[0].year===G.year-1?G.history[0].champ:null;
  const moved=new Set((G.tx||[]).filter(x=>x.y===G.year&&x.ph!=='regular'&&(x.k==='trade'||x.k==='sign'&&/ signed /.test(x.txt||'')&&!/re-signed/i.test(x.txt||''))).flatMap(x=>x.k==='trade'?[...x.ga.pl,...x.gb.pl].map(q=>q.id):[x.pid]));
  const recs=new Set(Object.values(G.rec.season||{}).flatMap(L=>L.filter(e=>e.y===G.year-1).map(e=>e.pid)));
  const cands=G.players.filter(p=>p.tid!=null&&!['K','P','OL'].includes(p.pos)).sort((a,b)=>b.ovr-a.ovr).slice(0,40).map(p=>{
    const r=[];let s=p.ovr+(p.pos==='QB'?3:0);
    const prevC=G.cover[G.year-1],times=Object.values(G.cover).filter(c=>c.pid===p.id).length;if(prevC&&prevC.pid===p.id)s-=R()<.85?30:0;s-=times*4;
    if(win('mvp')===p.id){s+=9;r.push(`won MVP last season`);}
    else if(win('opoy')===p.id||win('dpoy')===p.id){s+=5;r.push(`was named ${win('opoy')===p.id?'Offensive':'Defensive'} Player of the Year`);}
    if(lastChamp!=null&&p.tid===lastChamp&&(p.hist||[]).some(h=>h.y===G.year-1&&h.ch)){s+=4;r.push(`led ${cn(T(p.tid))} to the ${CUP}`);}
    if(recs.has(p.id)){s+=3;r.push('set a league record last season');}
    if(moved.has(p.id)&&p.ovr>=80){s+=4;r.push(`joined ${cn(T(p.tid))} this offseason`);}
    if(p.age>=34&&p.ovr>=80){s+=3;r.push('is playing what could be his final season');}
    if(!r.length){const nm=({QB:'quarterback',RB:'running back',WR:'receiver',TE:'tight end',DL:'pass rusher',LB:'linebacker',CB:'cornerback',S:'safety'})[p.pos]||'player',top=!G.players.some(q=>q!==p&&q.tid!=null&&q.pos===p.pos&&q.ovr>p.ovr);r.push(top?`is the highest-rated ${nm} in the league`:`is one of the highest-rated ${nm==='safety'?'safeties':nm+'s'} in the league`);}
    return {p,s:s+R()*2,r};}).sort((a,b)=>b.s-a.s)[0];
  if(!cands)return null;
  const p=cands.p,why=cands.r;
  const txt=`${fname(p)} ${why.slice(0,-1).join(', ')}${why.length>1?' and ':''}${why[why.length-1]}.`;
  G.cover[G.year]={pid:p.id,tid:p.tid,ovr:p.ovr,age:p.age,n:fname(p),pos:p.pos,why:txt,seen:false,ls:(()=>{const h=(p.hist||[]).find(h=>h.y===G.year-1);return h&&h.s?awardLine(p,h.s):'';})()};
  return G.cover[G.year];
}
function coverCard(){
  if(G.phase!=='regular'||G.week>0)return '';const c=pickCover();if(!c)return '';
  if(!c.seen)return `<button class="covtease ct2" data-act="coverOpen"><span class="ct-sp"></span><span class="ct-box"><span class="ct-case"><small>GRIDIRON</small><b>${String(G.year%100).padStart(2,'0')}</b><em>?</em></span></span>${[[8,20],[30,78],[55,14],[66,70],[84,30],[92,76]].map(([l,t],k)=>`<i class="ct-st" style="left:${l}%;top:${t}%;animation-delay:${(k*.45).toFixed(2)}s"></i>`).join('')}<span class="ct-eb">New this season</span><span class="ct-h">Reveal the Gridiron ${String(G.year%100).padStart(2,'0')} cover athlete</span><span class="ct-sub">Tap to unveil this year's <span style="white-space:nowrap">cover&nbsp;<span class="ct-ar">→</span></span></span></button>`;
  const p=G.players.find(x=>x.id===c.pid);
  return `<button class="card covmini" data-act="coverOpen">${p?ph(p,'sm'):''}<div style="min-width:0"><div class="eyebrow">Gridiron ${String(G.year%100).padStart(2,'0')} cover athlete</div><div class="nm">${c.n}</div></div>${badge(T(c.tid),'sm')}</button>`;
}
/* Gridiron cover: the box art of a yearly football video game. Every edition shares the franchise look (the band across
   the top, the chrome GRIDIRON wordmark with the big year, the athlete's name plate) the way a real series does, and the
   hero art behind the cover athlete changes each year: shattered glass, speed streaks, a storm, stadium lights, paint,
   a double exposure. MVPs and champions get a black-and-gold special edition. One SVG, sharp at any size. */
const COVER_STYLES=['shatter','streak','storm','lights','paint','double'];
const covTag=c=>{const w=c.why||'';return /won MVP/.test(w)?'THE MVP':/Player of the Year/.test(w)?'PLAYER OF THE YEAR':/ to the /.test(w)&&/led /.test(w)?'THE CHAMP':/league record/.test(w)?'RECORD BREAKER':/joined /.test(w)?'NEW IN TOWN':/final season/.test(w)?'ONE LAST RIDE'
  :'BEST '+({QB:'QUARTERBACK',RB:'BACK',WR:'RECEIVER',TE:'TIGHT END',DL:'PASS RUSHER',LB:'LINEBACKER',CB:'CORNER',S:'SAFETY'}[c.pos]||'PLAYER')+' ALIVE';};
function covStyle(c,yr){
  const big=x=>x&&/^THE (MVP|CHAMP)$/.test(covTag(x));
  if(big(c)&&!big(G.cover&&G.cover[yr-1]))return 'legend';
  return COVER_STYLES[(yr*5+1)%COVER_STYLES.length];
}
/* the cover athlete from the waist up: wider pads, a shaded side, and arms that do something */
function coverBust(p,t,pose,u){
  const skin=SKIN[Math.floor(seeded(p.id)()*SKIN.length)],c1=t.color,c2=t.c2||'#FFFFFF',dk='#0A0D12',hi=shade(c1,1.22),lo=shade(c1,.72),tr=jerseyTrim(c1,t.c2);
  const seg=(pts,w,col)=>`<polyline points="${pts.map(q=>q.join(',')).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const arm=(sh,el,hd)=>seg([sh,el],34,c1)+seg([[(sh[0]+el[0])/2,(sh[1]+el[1])/2],el],34,lo)+seg([el,hd],24,skin)+`<circle cx="${hd[0]}" cy="${hd[1]}" r="14" fill="${c2}" stroke="${dk}" stroke-opacity=".3" stroke-width="2"/>`;
  const ball=(x,y,rot)=>`<g transform="translate(${x} ${y}) rotate(${rot})"><ellipse rx="27" ry="16" fill="#7A3E1D" stroke="${dk}" stroke-width="2.4"/><path d="M-10 0H10M-6 -4V4M-2 -4V4M2 -4V4M6 -4V4" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/></g>`;
  const torso=`<clipPath id="bt${u}"><path d="M58 152Q60 116 110 108L190 108Q240 116 242 152L234 180L208 170L204 300L96 300L92 170L66 180Z"/></clipPath>
    <rect x="132" y="112" width="36" height="34" fill="${shade(skin,.8)}"/>
    <g clip-path="url(#bt${u})"><rect x="40" y="100" width="220" height="210" fill="${c1}"/><rect x="150" y="100" width="120" height="210" fill="#000" opacity=".2"/>
      <path d="M92 170L96 300M208 170L204 300" stroke="${lo}" stroke-width="5"/></g>
    <ellipse cx="86" cy="138" rx="36" ry="25" fill="${hi}"/><ellipse cx="214" cy="138" rx="36" ry="25" fill="${c1}"/><ellipse cx="214" cy="138" rx="36" ry="25" fill="#000" opacity=".14"/>
    <path d="M54 142Q64 124 90 116M54 152Q64 134 92 125M246 142Q236 124 210 116M246 152Q236 134 208 125" fill="none" stroke="${tr}" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M120 110L150 150L180 110Q150 119 120 110Z" fill="${lo}"/>
    <path d="M112 109L150 156L188 109" fill="none" stroke="${tr}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>
    <text x="150" y="250" text-anchor="middle" style="font-family:var(--display),Impact,sans-serif;font-weight:800" font-size="84" fill="${tr}" stroke="${lo}" stroke-width="2.5" paint-order="stroke">${jerseyFor(p,t)}</text>`;
  const A={throw:arm([222,146],[264,120],[254,62])+ball(256,42,-35)+arm([78,146],[40,178],[18,152]),
    stiff:arm([78,146],[40,142],[12,128])+arm([222,146],[248,204],[204,222])+ball(214,208,-15),
    flex:arm([78,146],[32,152],[40,90])+arm([222,146],[268,152],[260,90]),
    point:arm([78,146],[54,206],[100,232])+arm([222,146],[250,94],[262,36]),
    cross:arm([222,146],[236,216],[136,226])+arm([78,146],[64,216],[166,208]),
    hold:arm([78,146],[54,206],[100,232])+arm([222,146],[254,170],[236,120])+ball(238,100,-60)}[pose]||'';
  const face=`<svg x="72" y="2" width="156" height="156" viewBox="0 0 64 64">${faceSVG(p,true).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'')}</svg>`;
  return torso+face+A;
}
function coverHTML(c,yr){
  const t=T(c.tid),p=G.players.find(x=>x.id===c.pid)||((G.hof||[]).find(h=>h.p&&h.p.id===c.pid)||{}).p||{id:c.pid,tid:c.tid,pos:c.pos,age:28};
  const yy=String(yr%100).padStart(2,'0'),r=seeded(yr*97+c.pid*13),v=covStyle(c,yr),c1=t.color,c2=t.c2||'#FFFFFF',dk='#0A0D12',u=yr+'_'+c.pid;
  const D='font-family:var(--display),Impact,sans-serif;font-weight:800';
  const tag=covTag(c);
  const POSN={QB:'QUARTERBACK',RB:'RUNNING BACK',WR:'WIDE RECEIVER',TE:'TIGHT END',DL:'DEFENSIVE LINE',LB:'LINEBACKER',CB:'CORNERBACK',S:'SAFETY',OL:'OFFENSIVE LINE',K:'KICKER',P:'PUNTER'}[c.pos]||c.pos;
  const city=t.city.toUpperCase();
  /* text that never runs past its box: the size comes down, then the letters squeeze */
  const tx=(x,y,s,size,fill,o)=>{o=o||{};const mw=o.w||0,est=s.length*size*(o.k||.5)+(o.ls||0)*s.length;let fs=size;if(mw&&est>mw)fs=Math.max(size*.62,size*mw/est);
    const tl=mw&&s.length*fs*(o.k||.5)+(o.ls||0)*s.length>mw?` textLength="${mw}" lengthAdjust="spacingAndGlyphs"`:'';
    return `<text x="${x}" y="${y}" font-size="${fs.toFixed(1)}" fill="${fill}" text-anchor="${o.a||'start'}" style="${D}${o.ls?`;letter-spacing:${o.ls}px`:''}${o.it?';font-style:italic':''}"${tl}${o.x||''}>${s}</text>`;};
  const pose=pickS(r,{QB:['throw','throw','cross','point'],RB:['stiff','stiff','cross','flex'],WR:['point','stiff','cross'],TE:['stiff','cross','flex'],K:['hold','cross'],P:['hold','cross']}[p.pos]||['flex','cross','point','flex']);
  const bust=(x,y,w,ps)=>`<svg x="${x}" y="${y}" width="${w}" height="${w}" viewBox="0 0 300 300" overflow="visible">${coverBust(p,t,ps||pose,u)}</svg>`;
  const inner=s=>s.replace(/^<svg[^>]*>/,'').replace(/<\/svg>\s*$/,'');
  const logo=(x,y,s,o)=>`<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 64 64"${o?` opacity="${o}"`:''}>${inner(logoSVG(t))}</svg>`;
  const gfl=(x,y,s)=>`<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 64 64">${inner(gflLogo())}</svg>`;
  const defs=`<pattern id="dot${u}" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="4" cy="4" r="2.1" fill="${c2}"/></pattern>
    <linearGradient id="gld${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FBE9A6"/><stop offset=".5" stop-color="#D2A03A"/><stop offset="1" stop-color="#8A6216"/></linearGradient>`;
  const full=(c.n||'').toUpperCase(),bright=lumOf(c2)>.3?c2:'#FFD83A',rnd=(a,z)=>a+r()*(z-a);
  const special=v==='legend',edition=special?(/CHAMP/.test(tag)?'CHAMPIONS EDITION':'MVP EDITION'):'';
  /* ---- hero art, behind the athlete ---- */
  let art,tilt=-3,bx=-34,by=44,bw=368,ghost='';
  if(v==='shatter'){
    let sh='';for(let i=0;i<34;i++){const a=rnd(0,6.2832),d=rnd(40,230),x=150+Math.cos(a)*d,y=190+Math.sin(a)*d*1.1,sz=rnd(10,46)*(d/150+.4),a2=a+rnd(-.9,.9);
      const P=[[x,y],[x+Math.cos(a2)*sz,y+Math.sin(a2)*sz],[x+Math.cos(a2+rnd(1.2,2.2))*sz*.7,y+Math.sin(a2+rnd(1.2,2.2))*sz*.7]];
      sh+=`<polygon points="${P.map(q=>q.map(z=>z.toFixed(0)).join(',')).join(' ')}" fill="${i%5===0?'#FFFFFF':i%3===0?c2:shade(c1,rnd(.7,1.6))}" opacity="${rnd(.55,.95).toFixed(2)}" stroke="#FFFFFF" stroke-opacity=".5" stroke-width=".8"/>`;}
    let cr='';for(let i=0;i<14;i++){const a=i/14*6.2832+rnd(-.15,.15);cr+=`<line x1="150" y1="190" x2="${(150+Math.cos(a)*340).toFixed(0)}" y2="${(190+Math.sin(a)*340).toFixed(0)}" stroke="#FFFFFF" stroke-opacity=".22" stroke-width="1.2"/>`;}
    art=`<defs><radialGradient id="a1${u}" cx="50%" cy="46%" r="70%"><stop offset="0" stop-color="${shade(c1,1.5)}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${shade(c1,.3)}"/></radialGradient></defs>
      <rect width="300" height="400" fill="url(#a1${u})"/>${cr}<circle cx="150" cy="186" r="84" fill="#FFFFFF" opacity=".55" style="filter:blur(22px)"/>${sh}`;
  }else if(v==='streak'){
    let st='';for(let i=0;i<46;i++){const y=rnd(-40,420),x=rnd(-80,260),len=rnd(60,260),w=rnd(1,7);st+=`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${len.toFixed(0)}" height="${w.toFixed(1)}" rx="${(w/2).toFixed(1)}" fill="${i%4===0?'#FFFFFF':i%3===0?bright:shade(c1,1.5)}" opacity="${rnd(.18,.7).toFixed(2)}"/>`;}
    art=`<defs><linearGradient id="a1${u}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#06080D"/><stop offset=".6" stop-color="${shade(c1,.8)}"/><stop offset="1" stop-color="${shade(c1,1.3)}"/></linearGradient></defs>
      <rect width="300" height="400" fill="url(#a1${u})"/><g transform="rotate(-18 150 200)">${st}</g>`;
    tilt=-8;bx=-6;by=40;bw=372;ghost='streak';
  }else if(v==='storm'){
    let sm='',rain='',bolt='';for(let i=0;i<16;i++)sm+=`<ellipse cx="${rnd(-20,320).toFixed(0)}" cy="${rnd(20,260).toFixed(0)}" rx="${rnd(50,120).toFixed(0)}" ry="${rnd(26,60).toFixed(0)}" fill="${i%3?shade(c1,.7):'#39424F'}" opacity="${rnd(.25,.5).toFixed(2)}"/>`;
    for(let i=0;i<60;i++){const x=rnd(-20,320),y=rnd(0,400);rain+=`<line x1="${x.toFixed(0)}" y1="${y.toFixed(0)}" x2="${(x-7).toFixed(0)}" y2="${(y+22).toFixed(0)}" stroke="#DCE6F2" stroke-opacity="${rnd(.12,.4).toFixed(2)}" stroke-width="1"/>`;}
    [[52,24],[236,24],[150,24]].forEach(([x0,y0],k)=>{let x=x0,y=y0,d=`M${x} ${y}`;for(let j=0;j<7;j++){x+=rnd(-26,26)+(k===2?0:(k?-6:6));y+=rnd(22,40);d+=`L${x.toFixed(0)} ${y.toFixed(0)}`;}
      bolt+=`<path d="${d}" fill="none" stroke="${bright}" stroke-width="${k===2?3:5}" stroke-linejoin="round" opacity="${k===2?.55:.95}" style="filter:drop-shadow(0 0 6px ${bright})"/><path d="${d}" fill="none" stroke="#FFFFFF" stroke-width="${k===2?1:1.8}" stroke-linejoin="round"/>`;});
    art=`<defs><linearGradient id="a1${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070C"/><stop offset=".7" stop-color="${shade(c1,.5)}"/><stop offset="1" stop-color="#05070C"/></linearGradient></defs>
      <rect width="300" height="400" fill="url(#a1${u})"/><g style="filter:blur(9px)">${sm}</g>${bolt}${rain}`;
    tilt=2;bx=-30;
  }else if(v==='lights'){
    let bk='',cf='';for(let i=0;i<34;i++)bk+=`<circle cx="${rnd(0,300).toFixed(0)}" cy="${rnd(20,230).toFixed(0)}" r="${rnd(5,24).toFixed(0)}" fill="${i%3===0?bright:'#FFFFFF'}" opacity="${rnd(.06,.3).toFixed(2)}"/>`;
    for(let i=0;i<46;i++){const x=rnd(0,300),y=rnd(20,330);cf+=`<rect x="${x.toFixed(0)}" y="${y.toFixed(0)}" width="${rnd(3,8).toFixed(0)}" height="${rnd(2,4).toFixed(0)}" fill="${i%3===0?'#FFFFFF':i%2?bright:shade(c1,1.6)}" opacity="${rnd(.5,.95).toFixed(2)}" transform="rotate(${rnd(0,180).toFixed(0)} ${x.toFixed(0)} ${y.toFixed(0)})"/>`;}
    art=`<defs><linearGradient id="a1${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#04060A"/><stop offset=".75" stop-color="${shade(c1,.85)}"/></linearGradient></defs>
      <rect width="300" height="400" fill="url(#a1${u})"/>${bk}
      <polygon points="20,24 70,24 300,400 120,400" fill="#FFFFFF" opacity=".1"/><polygon points="230,24 280,24 180,400 0,400" fill="#FFFFFF" opacity=".1"/>
      ${[[45,34],[255,34]].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="26" fill="#FFFFFF" opacity=".3" style="filter:blur(8px)"/><circle cx="${x}" cy="${y}" r="7" fill="#FFFFFF"/>`).join('')}${cf}`;
    tilt=0;bx=-34;
  }else if(v==='paint'){
    let sp='';for(let i=0;i<40;i++)sp+=`<circle cx="${rnd(0,300).toFixed(0)}" cy="${rnd(30,330).toFixed(0)}" r="${rnd(1,6).toFixed(1)}" fill="${i%3?c1:dk}" opacity="${rnd(.5,.95).toFixed(2)}"/>`;
    const stroke=(d,w,col,o)=>`<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${o||1}"/>`;
    art=`<rect width="300" height="400" fill="#ECEEF1"/>
      ${stroke('M-20 300C60 200 120 260 320 60',120,c1)}${stroke('M-30 210C80 140 160 200 330 20',44,shade(c1,.6),.9)}${stroke('M-20 360C90 280 200 330 330 180',40,bright,.95)}${stroke('M10 96C80 60 130 90 210 40',14,dk,.85)}${sp}
      <rect width="300" height="400" fill="url(#dot${u})" opacity=".08"/>`;
    tilt=4;bx=-40;
  }else if(v==='double'){
    art=`<rect width="300" height="400" fill="${shade(c1,.55)}"/><rect width="300" height="400" fill="url(#dot${u})" opacity=".1"/>
      <g opacity=".62" style="mix-blend-mode:luminosity"><svg x="6" y="-52" width="470" height="470" viewBox="0 0 64 64">${inner(faceSVG(p,true))}</svg></g>
      <rect width="300" height="400" fill="${c1}" opacity=".42" style="mix-blend-mode:multiply"/>
      <polygon points="0,0 120,0 40,400 0,400" fill="${bright}" opacity=".9"/><polygon points="124,0 136,0 56,400 44,400" fill="#FFFFFF" opacity=".85"/>`;
    tilt=-2;bx=-70;by=78;bw=350;
  }else{
    let ry='';for(let i=0;i<24;i++){const a1=i/24*6.2832,a2=(i+.5)/24*6.2832;ry+=`<polygon points="150,190 ${(150+Math.cos(a1)*420).toFixed(0)},${(190+Math.sin(a1)*420).toFixed(0)} ${(150+Math.cos(a2)*420).toFixed(0)},${(190+Math.sin(a2)*420).toFixed(0)}" fill="#D2A03A" opacity=".13"/>`;}
    art=`<defs><radialGradient id="a1${u}" cx="50%" cy="46%" r="65%"><stop offset="0" stop-color="#3A2C12"/><stop offset="1" stop-color="#040302"/></radialGradient></defs>
      <rect width="300" height="400" fill="url(#a1${u})"/>${ry}<circle cx="150" cy="190" r="110" fill="${c1}" opacity=".5" style="filter:blur(34px)"/>`;
    tilt=0;
  }
  const hero=bust(bx,by,bw);
  const gh=ghost?`<g opacity=".16" transform="translate(-58 14) rotate(${tilt} 150 240)">${hero}</g><g opacity=".3" transform="translate(-28 7) rotate(${tilt} 150 240)">${hero}</g>`:'';
  const glow=special?'#E2B44F':bright;
  /* ---- the franchise frame: the same on every edition ---- */
  const b=`<defs><linearGradient id="bt2${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset=".55" stop-color="#04060A" stop-opacity=".88"/><stop offset="1" stop-color="#04060A"/></linearGradient>
      <linearGradient id="sp${u}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset=".6" stop-color="#FFF" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></linearGradient>
      <filter id="hg${u}" x="-30%" y="-30%" width="160%" height="160%"><feMorphology in="SourceAlpha" operator="dilate" radius="2.2" result="d"/><feFlood flood-color="${glow}"/><feComposite in2="d" operator="in" result="o"/><feGaussianBlur in="o" stdDeviation="5" result="g"/><feDropShadow in="SourceGraphic" dx="0" dy="10" stdDeviation="8" flood-color="#000" flood-opacity=".6" result="s"/><feMerge><feMergeNode in="g"/><feMergeNode in="s"/></feMerge></filter></defs>
    ${art}${logo(182,36,112,.2)}
    ${gh}<g filter="url(#hg${u})" transform="rotate(${tilt} 150 240)">${hero}</g>
    <rect x="0" y="232" width="300" height="168" fill="url(#bt2${u})"/>
    <rect width="300" height="25" fill="#06080C"/><rect y="25" width="300" height="2.5" fill="${special?'#D2A03A':bright}"/>
    ${gfl(12,3.5,18)}${tx(36,16.5,'OFFICIAL GAME OF THE GFL',8.6,'#FFFFFF',{ls:1.9,x:' opacity=".9"'})}${tx(290,16.5,`${yr} SEASON`,8.6,special?'#E7C873':bright,{a:'end',ls:1.9})}
    ${special?`<g transform="translate(240 86) rotate(32)"><rect x="-90" y="-11" width="180" height="22" fill="url(#gld${u})"/><rect x="-90" y="-11" width="180" height="22" fill="none" stroke="#3A2A08" stroke-width="1"/>${tx(0,4,edition,10.5,'#2A1E06',{a:'middle',ls:1.6})}</g>`:''}
    <g transform="skewX(-9)"><polygon points="56,351 318,351 312,358 50,358" fill="${special?'#D2A03A':bright}" transform="translate(4 0)"/>
      <clipPath id="wm${u}"><rect x="0" y="326" width="330" height="40"/></clipPath><clipPath id="wy${u}"><rect x="200" y="318" width="140" height="50"/></clipPath>
      <text x="62" y="345" font-size="56" fill="${special?'#F6DE8E':'#F5F8FB'}" stroke="#05070B" stroke-width="1.6" paint-order="stroke" style="${D};font-weight:900;font-style:italic" textLength="156" lengthAdjust="spacingAndGlyphs">GRIDIRON</text>
      <text x="62" y="345" font-size="56" fill="${special?'#C9972F':'#AEB9C7'}" clip-path="url(#wm${u})" style="${D};font-weight:900;font-style:italic" textLength="156" lengthAdjust="spacingAndGlyphs">GRIDIRON</text>
      ${String(yy).split('').map((ch,i)=>{const X=242+i*37,st=`${D};font-weight:900;font-style:italic`;
        return `<text x="${X}" y="349" font-size="86" text-anchor="middle" fill="#05070B" stroke="#05070B" stroke-width="2.4" stroke-linejoin="round" style="${st}">${ch}</text><text x="${X}" y="349" font-size="86" text-anchor="middle" fill="${special?'#F0CF74':bright}" style="${st}">${ch}</text>${special?`<text x="${X}" y="349" font-size="86" text-anchor="middle" fill="#C08E2C" clip-path="url(#wy${u})" style="${st}">${ch}</text>`:''}`;}).join('')}</g>
    ${tx(14,380,full,15,'#FFFFFF',{ls:1.6,w:178})}${tx(14,393,`${POSN} · ${city}`,8.6,'#FFFFFF',{ls:1.6,w:178,x:' opacity=".7"'})}
    ${tx(290,385,tag,10,special?'#E7C873':bright,{a:'end',ls:1.5,w:96})}
    <rect width="9" height="400" fill="url(#sp${u})"/><rect x="9" width="1" height="400" fill="#000" opacity=".35"/>
    <rect x=".5" y=".5" width="299" height="399" fill="none" stroke="#FFFFFF" stroke-opacity=".14"/>`;
  return `<div class="cvx cvx-${v}" style="--c1:${c1}"><svg class="cvx-fx" viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Gridiron ${yy} cover: ${c.n}"><defs>${defs}</defs>${b}</svg><div class="cvx-sheen"></div></div>`;
}
function renderCover(){
  const el=$('cov');if(!el)return;
  if(!UI.coverOpen||!G||!G.cover||!G.cover[UI.coverYear||G.year]){el.hidden=true;el.innerHTML='';return;}
  if(!el.hidden)return;
  const yr=UI.coverYear||G.year,c=G.cover[yr],t=T(c.tid),p=G.players.find(x=>x.id===c.pid);
  el.hidden=false;document.body.style.overflow='hidden';
  const p0=p||(((G.hof||[]).find(h=>h.p&&h.p.id===c.pid)||{}).p),fp=p0||covFP(c),ls=c.ls||(()=>{const h=p0&&(p0.hist||[]).find(h=>h.y===yr-1);return h&&h.s?awardLine(p0,h.s):'';})();
  const card=`<${p?'button':'div'} class="cov-card" ${p?`data-act="player" data-v="${p.id}"`:''} style="--tc:${t.color}"><span class="cov-cf">${faceSVG(fp)}</span><span class="cov-cb"><small>${c.pos} · ${cn(t)}</small><b>${c.n}</b>${ls?`<em style="white-space:normal">${yr-1}: ${ls}</em>`:''}</span>${c.ovr?`<span class="cov-co"><b class="${ovrCls(c.ovr)}">${c.ovr}</b><small>OVR</small></span>`:''}</${p?'button':'div'}>`;
  el.innerHTML=`<div class="cov-in">${coverHTML(c,yr)}${card}
    <div class="cov-why"><div class="eyebrow">Why he made the cover</div><p>${c.why}</p></div>
    <button class="btn primary cov-btn" data-act="coverClose">Close</button></div>`;
}

/* a decided row leaves the expiring-contracts list: released players slide left, re-signed ones slide right. Two clean beats, eased:
   the row slides away and fades, then the gap closes. The card clips it, so nothing slides past the edge of the bubble */
function rsExit(row,dir,fin){const card=row.closest('.card');if(card)card.style.overflow='hidden';
  const cs=getComputedStyle(row),h=row.offsetHeight,pt=cs.paddingTop,pb=cs.paddingBottom,bt=cs.borderTopWidth;row.style.overflow='hidden';row.style.willChange='transform,opacity';
  if(!row.animate){fin();return;}
  /* the top row leaving: the next row becomes the top one, so its divider line fades away with the swipe instead of being left behind */
  const nx=row.nextElementSibling;if(nx&&nx.classList.contains('rsrow')&&!row.previousElementSibling){const bc=getComputedStyle(nx).borderTopColor;nx.animate([{borderTopColor:bc},{borderTopColor:'transparent'}],{duration:330,easing:'ease-out',fill:'forwards'});}
  const slide=row.animate([{transform:'translateX(0)',opacity:1},{transform:`translateX(${dir*36}%)`,opacity:0}],{duration:220,delay:110,easing:'cubic-bezier(.5,0,.75,0)',fill:'forwards'});
  slide.onfinish=()=>{const shut=row.animate([{height:h+'px',paddingTop:pt,paddingBottom:pb,borderTopWidth:bt},{height:'0px',paddingTop:'0px',paddingBottom:'0px',borderTopWidth:'0px'}],{duration:240,easing:'cubic-bezier(.25,1,.5,1)',fill:'forwards'});shut.onfinish=fin;};}
const JOB_ACTS=new Set(['jobView','jobSign','jobWalk','lotGo','lotSkip','lotDone','welcomeClose','gm']);
const AWAY_ACTS=new Set(['awayGo','awayAnswer','awayHang','awayKeep','awayPass','awayTake','awayWait','team','teamTab','player','ptab','gm','game','close','chip','toMenu','menuContinue','exportSave','importSave','startGo','freshYes','freshNo','gmLook','gmDone','randTeam','pickTeam']);
/* two-tap confirm: first tap arms the button (label becomes Confirm), it disarms after 5s */
let cfmTimer=null;
function armed(k){if(UI.cfm===k){UI.cfm=null;clearTimeout(cfmTimer);return true;}UI.cfm=k;clearTimeout(cfmTimer);cfmTimer=setTimeout(()=>{if(UI.cfm===k){UI.cfm=null;render();}},5000);return false;}
const cfmL=(k,l)=>UI.cfm===k?'Confirm':l;
