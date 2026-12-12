/* ---------- rendering ---------- */
/* signature-story artwork: champions, honors night, draft grades, Gridiron IQ */
/* mahogany draft lectern: wide ledge, tapered column, GFL draft shield, gooseneck mic */
function podiumSVG(yr){yr=yr||G.year;const crest=gflLogo().replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');return `<svg viewBox="0 0 100 112" aria-hidden="true"><defs>
  <linearGradient id="pdw" x1="0" x2="1"><stop offset="0" stop-color="#3A1209"/><stop offset=".22" stop-color="#6E2614"/><stop offset=".5" stop-color="#7E2E18"/><stop offset=".78" stop-color="#5E1F10"/><stop offset="1" stop-color="#2E0D06"/></linearGradient>
  <linearGradient id="pdl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8A3A1E"/><stop offset="1" stop-color="#4A170A"/></linearGradient></defs>
  <path d="M49 4L51 4 52 14H48Z" fill="#222"/><path d="M50 4Q53 0 57 1" stroke="#222" stroke-width="1.6" fill="none"/><rect x="55" y="-1" width="6" height="4" rx="2" fill="#333"/>
  <path d="M4 14H96L99 24H1Z" fill="url(#pdl)"/><rect x="1" y="24" width="98" height="4" fill="#2A0B05"/>
  <path d="M18 28H82L78 112H22Z" fill="url(#pdw)"/><path d="M24 28V112M76 28V112" stroke="#000" stroke-opacity=".18"/>
  <g transform="translate(30 42)"><path d="M20 0L40 6V22C40 34 30 40 20 44 10 40 0 34 0 22V6Z" fill="#0B1F45" stroke="#C9D2DC" stroke-width="1.6"/>
    <svg x="10" y="4" width="20" height="20" viewBox="0 0 64 64">${crest}</svg>
    <rect x="-4" y="25" width="48" height="9" rx="1.5" fill="#C1272D" stroke="#FFFFFF" stroke-width=".8"/><text x="20" y="32.4" text-anchor="middle" font-family="Arial Black,Impact,sans-serif" font-weight="900" font-size="7" fill="#FFFFFF" letter-spacing=".6">DRAFT</text>
    <text x="20" y="39.9" text-anchor="middle" font-family="'Saira Condensed','Arial Narrow',sans-serif" font-weight="800" font-size="4.8" fill="#C9D2DC">${yr}</text></g></svg>`;}
function commSVG(){return `<svg viewBox="0 0 64 64" aria-hidden="true">
  <path d="M6 64C7 53 17 48 32 48S57 53 58 64Z" fill="#1E2330"/><path d="M27 48L32 60 37 48Z" fill="#F4F4F0"/><path d="M30.6 50L32 60 33.4 50Z" fill="#8E1B24"/>
  <path d="M27 48L32 60 28 64 21 50Z" fill="#2A3040"/><path d="M37 48L32 60 36 64 43 50Z" fill="#2A3040"/>
  <rect x="28" y="40" width="8" height="9" fill="#EBC09A"/>
  <ellipse cx="32" cy="29" rx="12" ry="14" fill="#F2CFAE"/><ellipse cx="20" cy="30" rx="2.4" ry="3.6" fill="#E8BE98"/><ellipse cx="44" cy="30" rx="2.4" ry="3.6" fill="#E8BE98"/>
  <path d="M20.5 27C20 17 26 14.5 32 14.5S44 17 43.5 27C42 22 40 20 37 19.6 34 21 29 21 27 19.6 24 20 22 22 20.5 27Z" fill="#D9DCE1"/>
  <path d="M25.5 26.5h4.5M34 26.5h4.5" stroke="#B9BDC4" stroke-width="1.6" stroke-linecap="round"/>
  <circle cx="27.6" cy="30" r="3.4" fill="none" stroke="#3A3F48" stroke-width="1"/><circle cx="36.4" cy="30" r="3.4" fill="none" stroke="#3A3F48" stroke-width="1"/><path d="M31 30h2" stroke="#3A3F48" stroke-width="1"/>
  <circle cx="27.6" cy="30.2" r="1" fill="#2A2F38"/><circle cx="36.4" cy="30.2" r="1" fill="#2A2F38"/>
  <path d="M31 31.5Q32 35 30.6 35.8" stroke="#C99A78" stroke-width="1" fill="none"/><path d="M28.5 38.4Q32 40 35.5 38.4" stroke="#9B5A48" stroke-width="1.2" fill="none" stroke-linecap="round"/>
  <path d="M24 35.5Q25 37 26.5 37.5M40 35.5Q39 37 37.5 37.5" stroke="#E2B699" stroke-width=".8" fill="none"/></svg>`;}
const SILVER_TROPHY=`<svg viewBox="0 0 40 72" aria-hidden="true"><defs><linearGradient id="slv" x1="0" x2="1"><stop offset="0" stop-color="#8E99A8"/><stop offset=".45" stop-color="#F4F7FA"/><stop offset="1" stop-color="#7C8796"/></linearGradient></defs>
  <g transform="rotate(-28 20 16)"><ellipse cx="20" cy="16" rx="9" ry="14" fill="url(#slv)" stroke="#5E6876" stroke-width=".8"/><path d="M20 4V28M16.5 12h7M16.5 16h7M16.5 20h7" stroke="#6A7482" stroke-width="1" fill="none"/></g>
  <path d="M17 30L23 30 21.5 56 18.5 56Z" fill="url(#slv)"/><path d="M11 56H29L31 64H9Z" fill="url(#slv)"/><rect x="7" y="64" width="26" height="6" rx="1.5" fill="#2A2F38"/></svg>`;
function specialArt(x,big){
  if(x.fx){const a=featArt(x,big);if(a)return a;}
  const pm=id=>id!=null?G.players.find(p=>p.id===id):null;
  if(x.k==='champ'){const p=pm(x.pid),c0=(x.tids||[])[0],t=c0!=null&&G.teams[c0]?T(c0):p&&p.tid!=null?T(p.tid):T(0);
    if(!big)return `<span class="sx sx-th sx-champ" style="--tc:${t.color}"><span class="sx-ti">${uniqSVG(SILVER_TROPHY)}</span></span>`;
    /* raise the banner: the title banner unfurls from the rafters, the trophy turns in the light, fireworks pop in the champion's colors */
    {const g=x.gid!=null?gameById(x.gid):null,L=g&&g.played?T(g.hs>g.as?g.a:g.h):null,sc=g&&g.played?`${Math.max(g.hs,g.as)}–${Math.min(g.hs,g.as)}`:'',c2=t.c2||'#FFFFFF',pop=teamPop(t);
      const fw=[[18,30,0],[82,26,1.3],[70,62,2.4],[30,64,3.5]].map(([l,tp,d])=>`<span class="cb-fw" style="left:${l}%;top:${tp}%;--d:${d}s">${Array.from({length:12},(_,k)=>`<i style="--a:${k*30}deg;background:${k%2?pop:'#F7DE8E'}"></i>`).join('')}</span>`).join('');
      return `<span class="sx fa ox ox-ch" style="--tc:${t.color};--tc2:${c2};--tp:${pop}"><span class="cb-rays"></span>${fw}
        <span class="cb-bn"><span class="cb-rod"></span><span class="cb-cl"><i>${logoSVG(t)}</i><span class="cb-bl">${bowlLogo(Math.max(1,(G.history||[]).filter(h=>h.year<(x.y||G.year)).length+1))}</span><b>CHAMPIONS</b>${L?`<em>def. ${L.abbr} ${sc}</em>`:''}</span></span>
        <span class="cb-tr">${uniqSVG(SILVER_TROPHY)}</span>
        ${p?`<span class="cb-mvp"><i>${faceSVG(p)}</i><span><small>BOWL MVP</small><b>${oxEsc(p.l)}</b><em>${p.pos} · ${t.abbr}</em></span></span>`:''}</span>`;}
}
  if(x.k==='awards'){const p=pm(x.pid);
    if(!big)return `<span class="sx sx-th sx-aw"><span class="sx-fig">${AWFIG}</span></span>`;
    return `<span class="sx sx-aw"><span class="sx-curt l"></span><span class="sx-curt r"></span><span class="sx-spot"></span><span class="sx-mq">GRIDIRON <b>HONORS</b></span>
      ${p?`<span class="sx-tux">${tuxSVG(p)}</span>`:''}<span class="sx-fig2">${AWFIG}</span>${p&&p.tid!=null?`<span class="sx-lg sx-lgs">${logoSVG(T(p.tid))}</span>`:''}</span>`;}
  if(x.k==='draftgrades'){const p=pm(x.pick1),t=p&&p.tid!=null?T(p.tid):T((x.tids||[])[0]??0);
    if(!big)return `<span class="sx sx-th sx-dr"><span class="sx-dlg">${gflLogo()}</span></span>`;
    return `<span class="sx sx-dr" style="--tc:${t.color}"><span class="sx-stars"></span><span class="sx-led">${x.y||G.year} <i>${gflLogo()}</i> <b>DRAFT</b></span>
      <span class="sx-comm">${commSVG()}</span><span class="sx-podium">${podiumSVG(x.y)}</span>${p?`<span class="sx-tux sx-rk">${tuxSVG(p)}</span><span class="sx-cap">${logoSVG(t)}</span>`:''}<span class="sx-p1">PICK<b>1</b></span></span>`;}
  if(x.k==='giq'){
    if(!big)return `<span class="sx sx-th sx-giq"><span class="sx-gq">${giqLogo()}</span></span>`;
    /* the analyst's desk: the wordmark on the left, a tablet with the title favorites on the right, plays drawn on the board behind it */
    const yr=(x.y||G.year)|0,fv=(yr===G.year&&G.phase==='regular'&&G.week===0?giqFav():null)||G.teams.slice().sort((a,b)=>teamRatings(b.id).ovr-teamRatings(a.id).ovr).slice(0,3).map(t=>[t.id,'']);
    const mxp=Math.max(1,...fv.map(r=>parseFloat(r[1])||0));
    const rows=fv.filter(r=>G.teams[r[0]]).map(([id,pc],k)=>{const t=T(id),w=pc?Math.max(18,(parseFloat(pc)||0)/mxp*100):100-k*22;
      return `<span class="g4-row" style="--tp:${teamPop(t)};--w:${w.toFixed(0)}%;--d:${(.5+k*.18).toFixed(2)}s"><em>${k+1}</em><i>${logoSVG(t)}</i><b>${t.abbr}</b><span class="g4-bar"><u></u></span><strong>${pc||''}</strong></span>`;}).join('');
    return `<span class="sx fa ox gq4">
      <span class="g4-l"><small>${yr} season preview</small><b>GRIDIRON</b><em>IQ</em><span class="g4-sub">Projections · Odds · Bold calls</span></span>
      <span class="g4-tab"><span class="g4-cam"></span><span class="g4-th"><span>Title odds</span><i></i></span>${rows}<span class="g4-ft">Full preview ›</span></span>
</span>`;}
  return '';
}
function storyArt(x,big){
  {const sp=specialArt(x,big);if(sp)return uniqSVG(sp);}
  if(x.lg||x.tag==='League')return `<span class="sa-logo sa-lg">${gflLogo()}</span>`;   /* league-wide news (the salary cap) wears the league logo */
  if(x.act==='gm'&&x.v!=null){const g=gmById(x.v);if(g)return `<span class="sa-face">${faceSVG(gmFaceObj(g))}${g.tid!=null?`<span class="sa-tl">${logoSVG(T(g.tid))}</span>`:''}</span>`;}
  const tids=x.tids||[],gone=x.rp&&x.rp.id===x.pid?x.rp:null,pm=x.pid!=null?G.players.find(p=>p.id===x.pid)||gone:null;   /* a retired player is no longer on any roster: his story keeps a snapshot of him */
  if(x.tx){const tx=(G.tx||[]).find(t=>t.id===x.tx);if(tx)return `<span class="sa-tr"><span>${logoSVG(T(tx.a))}</span><i>⇄</i><span>${logoSVG(T(tx.b))}</span></span>`;}
  if(pm){const lt=pm===gone?(tids[0]??pm.tid):pm.tid;return `<span class="sa-face">${faceSVG(pm)}${lt!=null&&G.teams[lt]?`<span class="sa-tl">${logoSVG(T(lt))}</span>`:''}</span>`;}
  if(tids.length>1)return `<span class="sa-tr"><span>${logoSVG(T(tids[0]))}</span><i>vs</i><span>${logoSVG(T(tids[1]))}</span></span>`;
  if(tids.length)return `<span class="sa-logo">${logoSVG(T(tids[0]))}</span>`;
  if(x.gid){const g=allGames().find(q=>q.id===x.gid);if(g)return `<span class="sa-logo">${logoSVG(T(g.w))}</span>`;}
  return '';
}
const tagCls=t=>'t-'+(t||'').toLowerCase().replace(/\s+/g,'-');
function storyTeamColor(x){const pm=x.pid!=null?G.players.find(p=>p.id===x.pid):null;const tid=x.k==='champ'&&(x.tids||[]).length?x.tids[0]:pm&&pm.tid!=null?pm.tid:(x.tids||[])[0];return tid!=null&&G.teams[tid]?T(tid).color:'#1C2430';}
/* a ticker headline: short enough for two lines, so every story in the rotating box is the same height. The article keeps the full headline */
function tkHeads(x){const out=[];let h=String(x.h||'');const push=()=>{if(!out.includes(h))out.push(h);};push();
  const step=(f)=>{const n=f(h).replace(/\s+/g,' ').trim();if(n&&n.length>=12&&n!==h){h=n;push();}};
  step(v=>{const m=/^[^:]{3,40}:\s+(.+)$/.exec(v);return m&&/^[A-Z0-9]/.test(m[1])&&m[1].split(' ').length>=3?m[1]:v;});                                   /* "Nobody has done it better this year: ..." */
  step(v=>v.replace(/\btouchdowns\b/g,'TDs').replace(/\btouchdown\b/g,'TD'));
  step(v=>v.replace(/\s+(in (a )?win over|despite (a )?loss to|in (a )?loss to|against|as\s.+?\s(tops?|falls? to|beats?|routs?))\s.+$/i,''));
  if(x.pid!=null){const p=G.players.find(q=>q.id===x.pid);if(p){const f=fname(p),l=f.split(' ').slice(1).join(' ')||f;step(v=>v.startsWith(f)?l+v.slice(f.length):v);}}
  step(v=>v.replace(/\byards\b/g,'yds'));
  step(v=>v.replace(/,\s+and\s[^,]+$/,''));
  step(v=>v.replace(/^(.{12,}?[a-z0-9)'][.?!])\s+[A-Z].+$/,'$1').replace(/\.$/,''));        /* two sentences: keep the first */
  step(v=>v.replace(/\s+(away\s+)?from\s+[A-Z][^,]*$/,'').replace(/\s+for\s+(two|three|four|five|six|seven|eight|\d+)\s+weeks?$/,''));
  step(v=>v.replace(/\b([A-Z][a-z]+)\s+([A-Z][a-zA-Z'’-]+(?:\s(?:Jr\.|II|III))?)\b/g,(m,f,l)=>G.players.some(p=>fname(p)===f+' '+l)?l:m));
  return out;}
/* the rotating box keeps every headline to two lines on the real screen and font: it measures, then steps down to a shorter version */
function fitTicker(){document.querySelectorAll('.nw-tk .nw-d[data-alts]').forEach(d=>{let a;try{a=JSON.parse(d.dataset.alts);}catch(e){return;}d.textContent=a[0];});
  document.querySelectorAll('.nw-tk .nw-h[data-alts]').forEach(h=>{let alts;try{alts=JSON.parse(h.dataset.alts);}catch(e){return;}
  const lh=parseFloat(getComputedStyle(h).lineHeight)||20,max=lh*3+2;let i=0;h.textContent=alts[0];
  while(h.scrollHeight>max&&i<alts.length-1)h.textContent=alts[++i];
  const tx=h.parentElement,hl=Math.max(1,Math.min(3,Math.round(h.scrollHeight/lh)));
  const d=tx&&tx.querySelector('.nw-d[data-alts]');if(d){let a;try{a=JSON.parse(d.dataset.alts);}catch(e){a=[d.textContent];}const dn=Math.max(2,5-hl);d.style.webkitLineClamp=dn;const dl=parseFloat(getComputedStyle(d).lineHeight)||17,dm=dl*dn+2;let j=0;d.textContent=a[0];while(d.scrollHeight>dm&&j<a.length-1)d.textContent=a[++j];}});}
let tkFitBound=false;function fitTickerSoon(){requestAnimationFrame(()=>{try{fitTicker();}catch(e){softErr('fitTicker',e);}});if(!tkFitBound){tkFitBound=true;addEventListener('resize',()=>{try{fitTicker();}catch(e){softErr('fitTicker',e);}});try{document.fonts&&document.fonts.ready.then(()=>{try{fitTicker();}catch(e){softErr('fitTicker',e);}});}catch(e){/* harmless: font loading API missing: the resize check above still fits it */}}}
function storyCard(x,lead,tk){
  cleanStory(x);
  if(!x.body){// legacy story
    const act=x.act||'game',v=x.v??x.gid;
    return `<button class="nw-row" data-act="${act}" data-v="${v}"><span class="nw-th">${storyArt(x)}</span><span class="nw-tx"><span class="pill ${tagCls(x.tag)}">${x.tag}</span><span class="nw-h">${x.h}</span><span class="nw-d">${x.b||''}</span></span></button>`;}
  if(lead)return `<button class="nw-lead" data-act="story" data-v="${x.id}" style="--tc:${storyTeamColor(x)}">${x.k==='gotw'?'':`<span class="nw-art">${storyArt(x,true)}</span>`}<span class="nw-lb"><span class="pill ${tagCls(x.tag)}">${x.tag}</span><span class="nw-lh">${x.h}</span><span class="nw-ld">${fxDek(x)||''}</span><span class="nw-by">By ${x.by} · ${read(x)} min read</span></span></button>`;
  if(tk){const A=tkHeads(x),esc=v=>String(v).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');return `<button class="nw-mc" data-act="story" data-v="${x.id}" aria-label="${esc(x.h)}"><span class="nw-mi"><span class="ar-hero nw-arh${x.k==='gotw'?' gw':''}" style="--tc:${storyTeamColor(x)}">${storyArt(x,true)}</span></span><span class="nw-tx"><span class="pill ${tagCls(x.tag)}">${x.tag}</span><span class="nw-h" data-alts="${esc(JSON.stringify(A))}">${A[A.length-1]}</span>${(()=>{const d=String(fxDek(x)||''),f=d.replace(/^(.{12,}?[a-z0-9)'][.?!])\s+[A-Z].+$/,'$1');return `<span class="nw-d" data-alts="${esc(JSON.stringify(f!==d?[d,f]:[d]))}">${d}</span>`;})()}</span></button>`;}
  return `<button class="nw-row" data-act="story" data-v="${x.id}"><span class="nw-th">${storyArt(x)}</span><span class="nw-tx"><span class="pill ${tagCls(x.tag)}">${x.tag}</span><span class="nw-h">${x.h}</span><span class="nw-d">${fxDek(x)||''}</span></span></button>`;
}
/* one story on screen at a time, rolling up to the next every few seconds (like the weekly awards); one story just sits still */
/* the smaller stories roll by continuously, like a sports channel's bottom line. The set is drawn twice so the loop never shows a seam;
   a finger can drag it either way, and it rolls on again shortly after you let go */
function storyTicker(L){L=L.slice(0,12);if(!L.length)return '';if(L.length<2)return `<div class="card nw-list">${storyCard(L[0])}</div>`;   /* one story: no point rolling it past itself */
  /* every card rides its own loop and only jumps back when it is fully out of view, so nothing ever blinks; short lists are repeated so the strip is always full */
  const reps=Math.max(1,Math.ceil(4/L.length));let h='',k=0;
  for(let r=0;r<reps;r++)L.forEach(x=>{h+=storyCard(x,false,1).replace('<button class="nw-mc"',`<button class="nw-mc"${r?' tabindex="-1" aria-hidden="true"':''} style="transform:translate3d(${12+k*TK_STEP}px,0,0)"`);k++;});
  return `<div class="card nw-list nw-tk"><div class="nw-vp"><div class="nw-track">${h}</div></div></div>`;}
const TK_SPEED=34,TK_STEP=222;   /* pixels a second; card width plus gap */
function tkInit(el){const tr=el.querySelector('.nw-track');if(!tr||!tr.animate)return;const C=[...tr.children],n=C.length,vw=el.querySelector('.nw-vp').clientWidth;
  if(!n||!vw)return;const P=n*TK_STEP;if(P<vw+TK_STEP||el.__anims&&el.__P===P)return;   /* the loop is exactly the strip, so the gap where it repeats matches every other gap; a card wraps only once fully off the left edge */
  (el.__anims||[]).forEach(a=>a.cancel());const W0=P-TK_STEP,D=P/TK_SPEED*1000;el.__P=P;el.__D=D;
  el.__off=C.map((c,i)=>(((W0-(12+i*TK_STEP))%P)+P)%P/TK_SPEED*1000);   /* each card's head start, so they begin where the page drew them */
  el.__anims=C.map((c,i)=>{const a=c.animate([{transform:`translate3d(${W0}px,0,0)`},{transform:`translate3d(${W0-P}px,0,0)`}],{duration:D,iterations:Infinity,easing:'linear'});a.currentTime=el.__off[i];return a;});
  if(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)tkHold(el,true);}
function tkT(el){const a=el.__anims&&el.__anims[0];return a?((+a.currentTime||0)-el.__off[0]):0;}
function tkSeek(el,T){const D=el.__D;el.__anims.forEach((a,i)=>{a.currentTime=(((T+el.__off[i])%D)+D)%D;});}
function tkHold(el,on){(el.__anims||[]).forEach(a=>{if(on){if(a.playState==='running')a.pause();}else if(a.playState!=='running')a.play();});}
function tkWatch(){const els=document.querySelectorAll('.nw-tk');if(!els.length)return;
  const pauseAll=document.hidden||!!UI.sheet||!!UI.live||bgCovered()||(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches);
  els.forEach(el=>{if(pauseAll){if(el.__anims)tkHold(el,true);return;}if(!el.__anims)tkInit(el);if(!el.__anims)return;
    const bx=el.getBoundingClientRect(),hold=el.__drag||bx.bottom<0||bx.top>innerHeight;   /* scrolled away: hold still */
    tkHold(el,hold);});}
function tkSetup(){requestAnimationFrame(()=>document.querySelectorAll('.nw-tk').forEach(tkInit));   /* after layout, when the strip's width is known */if(window.__tkOn)return;window.__tkOn=1;
  setInterval(tkWatch,250);
  const D={};
  document.addEventListener('pointerdown',e=>{const vp=e.target.closest&&e.target.closest('.nw-tk .nw-vp');if(!vp||(e.button&&e.button!==0))return;
    const el=vp.parentElement;if(!el.__anims)tkInit(el);if(!el.__anims)return;el.__drag=true;tkHold(el,true);   /* a finger on it holds it still */
    Object.assign(D,{el,vp,ts:Date.now(),x:e.clientX,y:e.clientY,t0:tkT(el),dx:0,on:true,horiz:null,id:e.pointerId});});
  document.addEventListener('pointermove',e=>{if(!D.on||e.pointerId!==D.id)return;const dx=e.clientX-D.x,dy=e.clientY-D.y;
    if(D.horiz===null){if(Math.abs(dx)<6&&Math.abs(dy)<6)return;D.horiz=Math.abs(dx)>Math.abs(dy);if(D.horiz){try{D.vp.setPointerCapture(e.pointerId);}catch(_){/* harmless: pointer capture is a nicety: the drag works without it */}}}
    if(!D.horiz)return;D.dx=dx;tkSeek(D.el,D.t0-dx/TK_SPEED*1000);});
  const end=e=>{if(!D.on||(e&&e.pointerId!==D.id))return;D.on=false;const el=D.el;el.__drag=false;if((D.horiz&&Math.abs(D.dx)>6)||Date.now()-D.ts>450)el.__noClick=Date.now();   /* a drag or a long hold is a grab, not a tap */
    /* let go: keep rolling from exactly where it was left, no catching up */
    const bx=el.getBoundingClientRect();if(el.__anims&&!UI.sheet&&!document.hidden&&bx.bottom>0&&bx.top<innerHeight&&!(matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))tkHold(el,false);};
  document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end);
  /* a drag is not a tap: don't open the story the finger was on */
  document.addEventListener('click',e=>{const el=e.target.closest&&e.target.closest('.nw-tk');if(el&&el.__noClick&&Date.now()-el.__noClick<400){e.stopPropagation();e.preventDefault();el.__noClick=0;}},true);}
function newsFeed(stories,quick,label,top){
  if(!stories.length)return '';   /* quick notebook items are not shown here, so they alone leave the feed empty */
  const ch=label===CUP?null:stories.find(x=>x.k==='choice');stories=stories.filter(x=>x.k!=='choice');
  if(!/offseason/i.test(label||''))stories=oneEach(stories).keep;
  /* signature stories always take the headline slot */
  const PRIO={champ:5,awards:4,draftgrades:4,giq:3,popreview:6,porecap:6,gbpreview:6,mock:6,gotw:7};
  {const i=stories.reduce((b,x,k)=>(PRIO[x.k]||0)>(PRIO[stories[b]&&stories[b].k]||0)?k:b,0);if(i>0&&PRIO[stories[i].k])stories=[stories[i],...stories.filter((_,k)=>k!==i)];}
  let [lead,...rest]=stories;
  /* the Game of the Week is the headline, above even the weekly awards; in week 1 Gridiron IQ headlines beside it */
  const gw=lead&&lead.k==='gotw',two=gw&&rest[0]&&rest[0].k==='giq'?rest.shift():null;
  /* postseason headliners (previews, recaps, the title game, the champion) also sit above the weekly awards */
  const po=lead&&!gw&&(PCV_KINDS.includes(lead.k)||(lead.k==='awards'&&G.phase==='playoffs'));
  return `${top||''}${gw?gotwFeed(lead):''}${two?poCover(two):''}${po?poCover(lead):''}${ch?choiceCard(ch):''}
    ${lead&&!gw&&!po?storyCard(lead,true):''}
    ${rest.length?storyTicker(rest):''}
`;
}
function storySheet(s){
  const x=findStory(s.id);if(!x)return '';
  const q=x.quotes||[];let ab='';STORY_AT=x;try{ab=x.k==='giq'?giqHTML(x):x.lay?fxBody(x):autoBody(x);}catch(e){console.error(e);}finally{STORY_AT=null;}
  return `<span class="pill ${tagCls(x.tag)}" style="align-self:flex-start;justify-self:start;width:max-content">${x.tag}</span><h2 class="ar-h">${x.h}</h2><p class="ar-dek">${fxDek(x)||''}</p>
    <div class="ar-by">By <b>${x.by}</b> · Gridiron Wire · ${x.wk?`Week ${x.wk}, `:''}${x.y}</div>
    ${ab?`<div class="ar-body wfx">${noAdjQ(ab)}</div>`:''}
    <div class="ar-body"${ab?' hidden':''}>${ab?'':qWeave(paraMerge(x.body),q)}</div>
    ${x.picks?`<div class="ar-picks"><div class="eyebrow" style="margin:14px 0 6px">First round, graded</div>${x.picks.map(([n,tid,pid,nm,pos,col,ovr,pl,g,note])=>`<button class="ar-pk ${tid===G.user?'me':''}" data-act="player" data-v="${pid}"><span class="ar-n">${n}</span>${badge(T(tid),'sm')}<span class="ar-pn"><b>${nm}</b><small>${pos} · ${col} · ${ovr} OVR · ${pl}</small><small class="ar-note">${note}</small></span><span class="ar-g qb${g==='A+'||g==='A'?1:g==='A-'||g==='B+'?2:g==='B'?3:g==='B-'||g==='C+'?4:g==='C'?5:6}">${g}</span></button>`).join('')}</div>`:''}
    ${ab&&ab.includes('<div class="sr">')?'':storyRows(x)}`;
}
