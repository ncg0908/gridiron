/* ===================== motion layer =====================
   The game rebuilds a screen's markup on every tap, so without help every change is a cut. After each render this compares
   what is on screen with what was there a moment ago and smooths the difference:
   - a different tab or page: the new page's blocks rise in, one after another
   - the same page with a different view or filter picked: what sits below that control cross-fades in
   - the same page and view: list rows that moved (a sort, a signing, a release) glide from where they were, and a few new
     rows fade in
   - the numbers in the top bar (team OVR, cap room) count to their new value
   Elements that already run an animation of their own are left alone. Nothing here changes what is drawn, only how it arrives;
   with reduced motion it does nothing */
const MO_ROW='button.row[data-v],button.pw-r[data-v],button.frow[data-v],button.slot[data-v]';
let MO_LAST=null;
const moCalm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
const moOn=()=>typeof G!=='undefined'&&G&&G.user!=null&&G.user>=0&&!UI.menu&&!G.jobs&&!G.back&&!moCalm();
function moSig(){const w=document.querySelector('#main>.wrap');if(!w)return null;
  const h=w.querySelector('h1,h2');
  return {page:UI.tab+'|'+G.user+'|'+w.className.replace(/\bscr-\w+/g,'')+'|'+(h?h.textContent.trim().slice(0,32):''),ctl:moCtl(w).join(',')};}
/* a view switch is any group of two or more buttons of one kind with one of them on (tabs, segments, filter chips) */
const moKey=b=>b.dataset.act+'='+(b.dataset.v||b.textContent.trim().slice(0,16));
function moCtl(root){const ctl=[];root.querySelectorAll('button.on[data-act]').forEach(b=>{const par=b.parentElement;if(!par||b.matches(MO_ROW))return;const sib=[...par.children].filter(x=>x.dataset&&x.dataset.act===b.dataset.act);if(sib.length>=2)ctl.push(moKey(b));});return ctl;}
/* what lies below the control that changed (not the control's own buttons) fades up */
function moFadeBelow(root,prevCtl){const was=prevCtl.split(',');const pick=[...root.querySelectorAll('button.on[data-act]')].find(b=>!b.matches(MO_ROW)&&!was.includes(moKey(b)));
  const tg=[];let n=pick?pick.parentElement:null;while(n&&n!==root){let x=n.nextElementSibling;while(x){tg.push(x);x=x.nextElementSibling;}n=n.parentElement;}
  (tg.length?tg:pick?[]:[...root.children]).slice(0,14).forEach((c,i)=>moAnim(c,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:240,delay:Math.min(i,6)*22,easing:'ease-out',fill:'backwards'}));}
/* the top bar's numbers count from the value the player last saw to the new one. A change made under a sheet (signing a free
   agent in the talks sheet) waits until the sheet is going away, so the cap room is seen to drop instead of having already
   dropped behind the sheet's backdrop */
let MO_SEEN=null;
function moTop(){const els=[...document.querySelectorAll('#top .num')];if(!els.length)return;const who=G.user+'|'+els.length;
  if(!MO_SEEN||MO_SEEN.who!==who){MO_SEEN={who,v:els.map(e=>e.textContent)};return;}
  const sh=$('sheet'),covered=(sh&&!sh.hidden&&!sh.classList.contains('closing'))||!!UI.live||[...document.querySelectorAll('#aw,#cov')].some(e=>!e.hidden);
  if(covered){els.forEach((e,i)=>{const was=MO_SEEN.v[i];if(was&&!e.__mc&&e.textContent!==was){e.__mcTo=e.textContent;e.textContent=was;}});return;}   /* (it keeps showing what was there until it can be seen to change) */
  els.forEach((e,i)=>{const was=MO_SEEN.v[i],now=e.__mcTo||e.textContent;e.__mcTo=null;if(was===now)e.textContent=now;if(was&&was!==now&&!e.__mc)moCount(e,was,now);MO_SEEN.v[i]=now;});}
const moSheetSig=()=>{const pn=$('sheetPanel');if(!pn||!UI.sheet)return null;return {key:UI.sheet.type+':'+(UI.sheet.id!=null?UI.sheet.id:UI.sheet.v),ctl:moCtl(pn).join(','),first:pn.firstElementChild};};
/* a row's identity is what it opens plus which copy it is (the same player can sit in your offers and in the list below) */
const moRowKeys=()=>{const seen={},out=[];let n=0;for(const e of document.querySelectorAll('#main '+MO_ROW.split(',').join(',#main '))){if(n++>180)break;const k=e.dataset.act+':'+e.dataset.v;seen[k]=(seen[k]||0)+1;out.push([e,k+'#'+seen[k]]);}return out;};
function moBefore(){if(!moOn())return null;const sc=document.body.scrollTop||0,rows=new Map();
  for(const [e,k] of moRowKeys()){const r=e.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)continue;rows.set(k,r.top+sc);}
  return {sig:MO_LAST,rows,sh:moSheetSig()};}
function moBusy(e){try{return e.getAnimations().some(a=>a.playState==='running');}catch(x){return true;}}
function moAnim(e,kf,o){if(!e||!e.animate||moBusy(e))return;try{e.animate(kf,{fill:'none',...o});}catch(x){/* harmless: no Web Animations support: the element simply does not animate */}}
function moAfter(m0){
  const on=moOn();const sig=on?moSig():null;const prev=m0&&m0.sig;MO_LAST=sig;
  if(!on||!m0||!sig)return;
  /* a sheet whose own tab or filter changed */
  {const a=m0.sh,b2=moSheetSig();if(a&&b2&&a.key===b2.key&&a.ctl!==b2.ctl&&a.first!==b2.first)moFadeBelow($('sheetPanel'),a.ctl);}
  moTop();
  if(!MAIN_NEW)return;
  const w=document.querySelector('#main>.wrap');if(!w)return;
  if(!prev||prev.page!==sig.page){   /* (no previous page: arriving from the menu, the job market or the beach) */
    /* a new page: its blocks rise in, a beat apart */
    [...w.children].slice(0,9).forEach((c,i)=>moAnim(c,[{opacity:0,transform:'translateY(12px)'},{opacity:1,transform:'none'}],{duration:340,delay:i*34,easing:'cubic-bezier(.2,.7,.3,1)',fill:'backwards'}));
    return;}
  if(prev.ctl!==sig.ctl){
    /* another view or filter on the same page: whatever lies below the control that changed fades up */
    moFadeBelow(w,prev.ctl);return;}
  /* the same page and view: rows glide from where they were; a few new ones fade in */
  if(!m0.rows.size)return;const sc=document.body.scrollTop||0;let fresh=[];
  for(const [e,k] of moRowKeys()){const r=e.getBoundingClientRect();if(r.bottom<-200||r.top>innerHeight+200)continue;
    const was=m0.rows.get(k);if(was==null){fresh.push(e);continue;}const dy=was-(r.top+sc);if(Math.abs(dy)>2&&Math.abs(dy)<innerHeight*1.5){moAnim(e,[{transform:`translateY(${dy}px)`},{transform:'none'}],{duration:300,easing:'cubic-bezier(.25,.8,.3,1)'});}}
  /* new rows (a signing, "show more"): the ones in view fade in, top to bottom */
  if(fresh.length){const vis=fresh.filter(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight;}).slice(0,14);vis.forEach((e,i)=>moAnim(e,[{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:260,delay:fresh.length>6?i*24:0,easing:'ease-out',fill:'backwards'}));}
}
/* a number in text ("$12.4M", "78") counts from its old value to its new one, keeping the format */
function moCount(e,a,b){a=String(a);b=String(b);
  /* signed value of a figure: the sign may sit before a currency mark ("−$3.7M") and may be a true minus (money() writes one) */
  const num=s=>{const m=s.match(/\d+(?:\.\d+)?/);if(!m)return null;return {v:(/[−-]/.test(s.slice(0,m.index))?-1:1)*parseFloat(m[0]),m};};
  const A=num(a),B=num(b);if(!A||!B||e.__mc)return;
  const x0=A.v,x1=B.v;if(x0===x1)return;const mb=B.m,dp=(mb[0].split('.')[1]||'').length,plus=/\+/.test(b.slice(0,mb.index)+a.slice(0,A.m.index)),pre=b.slice(0,mb.index).replace(/[−+-]/g,''),post=b.slice(mb.index+mb[0].length),t0=performance.now(),D=520;
  e.__mc=1;e.__mcTo=b;e.classList.add(x1>x0?'mo-up':'mo-dn');
  const step=now=>{const f=Math.min(1,(now-t0)/D),k=1-Math.pow(1-f,3),v=x0+(x1-x0)*k;if(!e.isConnected){return;}
    const r=+v.toFixed(dp);e.textContent=(r<0?'−':plus&&r>0?'+':'')+pre+Math.abs(r).toFixed(dp)+post;if(f<1)requestAnimationFrame(step);else{e.textContent=b;e.__mc=0;e.__mcTo=null;setTimeout(()=>e.classList.remove('mo-up','mo-dn'),420);}};
  requestAnimationFrame(step);}
/* the page scrolls only when nothing covers it: one rule, worked out from what is actually open, instead of each overlay setting and clearing it */
function bodyLockSync(){try{const vis=id=>{const e=$(id);return !!e&&!e.hidden;},sh=$('sheet'),sheetOpen=!!sh&&!sh.hidden&&!sh.classList.contains('closing');
  document.body.style.overflow=sheetOpen||!!UI.live||!!(sbRun&&!sbRun.closing)||vis('aw')||vis('cov')?'hidden':'';}catch(e){softErr('contains',e);}}
function renderInner(){return cached(renderInner2);}
function applyTeamTheme(){
  const root=document.documentElement;if(!G||G.user==null||!G.teams[G.user]){['--accent','--accent-ink','--accent-soft','--po-acc','--po-acc-ink'].forEach(k=>root.style.removeProperty(k));delete root.dataset.acc;return;}
  const t=T(G.user),dark=matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches&&root.dataset.theme!=='light'||root.dataset.theme==='dark';
  let a=t.color,L=lumi(a);
  /* a grey or black main colour reads as a disabled button, so a club like Baltimore wears its second colour instead */
  const sat=c=>{const n=parseInt(String(c).slice(1),16),r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;return mx===mn?0:(mx-mn)/(1-Math.abs(2*l-1));};
  if(/^#[0-9a-f]{6}$/i.test(a)&&sat(a)<.18&&t.c2&&/^#[0-9a-f]{6}$/i.test(t.c2)&&sat(t.c2)>=.3&&lumi(t.c2)>.06)a=t.c2;
  else if(L<.035)a=t.c2&&lumi(t.c2)>.06?t.c2:shade(a,2.2);
  if(dark&&lumi(a)<.12)a=shade(a,1.7);
  const ink=lumi(a)>.45?'#10141A':'#FFFFFF';
  if(root.dataset.acc===a+ink+dark&&root.style.getPropertyValue('--accent'))return;root.dataset.acc=a+ink+dark;
  {let pa=t.color;if(lumi(pa)<.06)pa=t.c2&&lumi(t.c2)>.06?t.c2:shade(pa,2.4);if(lumi(pa)<.13)pa=shade(pa,1.8);root.style.setProperty('--po-acc',pa);root.style.setProperty('--po-acc-ink',lumi(pa)>.45?'#10141A':'#FFFFFF');}
  root.style.setProperty('--accent',a);root.style.setProperty('--accent-ink',ink);root.style.setProperty('--accent-soft',`color-mix(in srgb,${a} ${dark?24:14}%,${dark?'#152029':'#FFFFFF'})`);
}
/* write markup only when it changed: a tap that only opens a sheet leaves the page under it untouched (no re-parse, no re-layout, scroll kept) */
const svgKey=h=>h.indexOf('-q')<0?h:h.replace(/-q[0-9a-z]+(?=["')])/g,'');
function setHTML(el,h){if(!el)return false;const k=svgKey(h);if(el.__h===k&&el.__c===el.firstChild&&el.__c)return false;el.innerHTML=h;el.__h=k;el.__c=el.firstChild;if(el.id==='main')MAIN_NEW=true;return true;}
let MAIN_NEW=false,TOP_RO=null;
/* segmented controls: the selected pill slides from the old choice to the new one.
   Screens are rebuilt on every tap, so each control remembers its last choice and, when the
   rebuilt control shows a different one, a temporary pill glides across, then hands back to the
   button's own highlight. At rest nothing changes. */
const SEG_LAST=new Map();
function segKey(sg){const b=sg.querySelector('button[data-act]'),c=sg.closest('#sheetPanel,#sheetUnder,#live,#main,#aw,#cov');
  /* inside a sheet the key carries which sheet it is, so opening a different player starts at rest instead of sliding from the last player's tab */
  const who=c&&/^sheet/.test(c.id)&&typeof UI!=='undefined'&&UI.sheet?`${UI.sheet.type}:${UI.sheet.id!=null?UI.sheet.id:UI.sheet.v}`:'';
  return (c?c.id:'')+'|'+who+'|'+(b?b.dataset.act+'|'+(b.dataset.k||''):'')+'|'+sg.children.length;}
function segSlide(sg,from,to){
  const sr=sg.getBoundingClientRect(),fr=from.getBoundingClientRect(),tr=to.getBoundingClientRect();if(!tr.width||!fr.width)return;
  const cs=getComputedStyle(to),pill=document.createElement('i'),bx=sg.clientLeft,by=sg.clientTop;
  pill.className='seg-pill';
  Object.assign(pill.style,{left:(fr.left-sr.left-bx)+'px',top:(tr.top-sr.top-by)+'px',width:fr.width+'px',height:tr.height+'px',
    backgroundColor:cs.backgroundColor,backgroundImage:cs.backgroundImage,boxShadow:cs.boxShadow,borderRadius:cs.borderRadius});
  to.style.setProperty('background','transparent','important');to.style.setProperty('box-shadow','none','important');
  sg.classList.add('seg-sliding');sg.insertBefore(pill,sg.firstChild);
  pill.getBoundingClientRect();
  pill.style.left=(tr.left-sr.left-bx)+'px';pill.style.width=tr.width+'px';
  let done=false;const end=()=>{if(done)return;done=true;pill.remove();to.style.removeProperty('background');to.style.removeProperty('box-shadow');if(!sg.querySelector('.seg-pill'))sg.classList.remove('seg-sliding');};
  pill.addEventListener('transitionend',e=>{if(e.propertyName==='left')end();});setTimeout(end,450);
}
function segSweep(){
  const still=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(typeof UI!=='undefined'&&!UI.sheet)for(const k of [...SEG_LAST.keys()])if(/^sheet/.test(k))SEG_LAST.delete(k);   /* a closed sheet forgets its tabs */
  document.querySelectorAll('.seg,.lv-sg').forEach(sg=>{
    const btns=[...sg.children].filter(x=>x.tagName==='BUTTON'),i=btns.findIndex(b=>b.classList.contains('on'));if(i<0)return;
    const k=segKey(sg),prev=SEG_LAST.get(k);SEG_LAST.set(k,i);
    if(still||prev==null||prev===i||!btns[prev]||sg.__segAt===i)return;
    sg.__segAt=i;segSlide(sg,btns[prev],btns[i]);});
}
if(typeof MutationObserver!=='undefined'&&typeof document!=='undefined'){let q=false;
  new MutationObserver(()=>{if(q)return;q=true;Promise.resolve().then(()=>{q=false;try{segSweep();}catch(e){softErr('segSweep',e);}});}).observe(document.documentElement,{childList:true,subtree:true});}
function renderInner2(){
  applyTeamTheme();
  if(G.user==null||UI.menu){if(UI.sheet)UI.sheet=null;renderSheet();renderStart();return;}
  if(G.user<0){renderAway();return;}
  if(G.jobs){renderJobs();return;}
  if(G.back){renderBack();return;}
  $('top').hidden=false;$('tabs').hidden=false;document.body.classList.add('hastop');
  const t=T(G.user),room=capRoom(G.user);
  setHTML($('top'),`<div class="wrap"><button class="hbtn" data-act="admin" aria-label="Front office menu">${badge(t)}</button><div class="tt"><div class="tname">${t.city} ${t.name}</div><div class="tsub">${phaseLabel()}${['regular','playoffs','done'].includes(G.phase)?` · ${t.w}–${t.l}`:''}</div></div>
    <div class="caproom tovr"><div class="eyebrow">Team OVR</div><div class="num">${Math.round(teamRatings(G.user).ovr)}</div></div><div class="caproom"><div class="eyebrow">Cap room</div><div class="num ${room<0?'neg':''}">${money(room)}</div></div></div><div class="hash"></div>`);
  const alert=!!rosterIssue(G.phase==='final');
  setHTML($('tabs'),`<div class="wrap">${['history','league','home','team','market'].map(k=>`<button class="tab ${UI.tab===k?'on':''}" data-act="tab" data-v="${k}" aria-label="${k}">${ICONS[k]}${k}${k==='team'&&alert?'<span class="dot"></span>':''}</button>`).join('')}</div>`);
  const m=({home:renderHome,team:renderTeamTab,league:renderLeague,market:renderMarketTab,history:renderHistory}[UI.tab]||renderHome)();
  setHTML($('main'),`<div class="wrap stack">${m}</div>`);
  /* the header's height is watched, not measured on every render (measuring forces a full layout per tap) */
  /* watch the border box: the iPhone safe-area padding can change (viewer toolbars, rotation) without the content box changing */
  if(!TOP_RO){const sync=()=>{const tp=$('top');if(!tp||tp.hidden)return;const h=Math.round(tp.getBoundingClientRect().height);if(h&&h!==UI.topH){UI.topH=h;document.documentElement.style.setProperty('--toph',h+'px');}};
    TOP_RO=true;if(typeof ResizeObserver!=='undefined'){TOP_RO=new ResizeObserver(sync);try{TOP_RO.observe($('top'),{box:'border-box'});}catch(e){TOP_RO.observe($('top'));}}
    addEventListener('resize',sync);addEventListener('orientationchange',()=>setTimeout(sync,250));if(window.visualViewport)visualViewport.addEventListener('resize',sync);
    document.addEventListener('visibilitychange',()=>{if(!document.hidden)requestAnimationFrame(sync);});UI.topSync=sync;}
  if(UI.topSync)requestAnimationFrame(UI.topSync);
  if(UI.tab==='league'&&UI.league==='standings')requestAnimationFrame(fitStandings);
  renderSheet();updateNeg();renderLive();renderAwards();renderCover();renderWelcome();renderChamp();renderLottery();bgSync();orbTick();
  if((UI.poAnim!=null||UI.poFresh)&&UI.tab==='home'&&!UI.live&&(G.phase==='playoffs'||G.phase==='done')){
    setTimeout(()=>{UI.poAnim=null;UI.poFresh=false;},60);
  }
}
/* a long single word (a long surname) drops the name a size so it stays whole on the credential */
const gmLong=v=>String(v||'').split(/\s+/).some(w=>w.length>10);
function renderStart(){cached(()=>{
  $('top').hidden=true;$('tabs').hidden=true;document.body.classList.remove('hastop');
  if(!UI.startGo){const has=G.user!=null,t=has&&G.user>=0?T(G.user):null,me=userGM();
    /* two tickers of team logos fill the top and bottom of the screen: AGC up top running right to left, NGC below running left to right */
    const tk=(c,dir)=>{const L=(G.teams||[]).filter(x=>x.conf===c);if(!L.length)return '';
      const grp=()=>`<div class="st-tg">${L.map(x=>`<span class="st-tl">${logoSVG(x)}</span>`).join('')}</div>`;
      return `<div class="st-tk ${dir}" aria-hidden="true"><div class="st-tr">${Array.from({length:5},grp).join('')}</div></div>`;};
    $('main').innerHTML=`<div class="wrap"><div class="st-splash">${tk(0,'tka')}${tk(1,'tkb')}<div class="st-glow"></div><div class="st-logo">${gflLogo()}</div>
      <h1 class="st-h">Gridiron Football League</h1>
      ${has?(t?`<button class="btn primary st-go st-cont" data-act="menuContinue" style="--tc:${t.color}">${badge(t,'sm')}<span>Continue dynasty<small>${t.city} ${t.name} · ${G.year}</small></span></button>`:`<button class="btn primary st-go st-cont" data-act="menuContinue"><span>Continue career<small>${me?gmName(me)+' · ':''}Between jobs · ${G.year}</small></span></button>`):''}
      ${UI.confirmFresh?`<div class="st-warn ask-in">Starting a new dynasty replaces your ${t?t.city:'current'} save. Export it first if you want to keep it.<div class="btns"><button class="btn danger" data-act="freshYes">Start over</button><button class="btn" data-act="freshNo">Cancel</button></div></div>`
        :`<button class="btn ${has?'':'primary'} st-go ${has?'st-sec':''}" data-act="startGo">Start ${has?'a new':'your'} dynasty</button>`}
      <button class="btn st-imp" data-act="importSave">Import save</button><input type="file" id="importFile" accept=".json,application/json" hidden></div></div>`;return;}
  if(!UI.gmDone){const L=UI.gmLook||(UI.gmLook={si:2,hair:1,hc:0,beard:0,su:0}),age=UI.gmAge||(UI.gmAge=38);if(L.su==null)L.su=0;
    const sw=(k,l,cols)=>`<div class="gmx-row"><span class="gmx-l">${l}</span><div class="gmx-sw" style="--n:${cols.length}">${cols.map((c,i)=>`<button class="gmx-dot${L[k]===i?' on':''}" style="--c:${c}" data-act="gmSet" data-k="${k}" data-v="${i}" aria-label="${l} ${i+1}"></button>`).join('')}</div></div>`;
    const st=(k,l,val)=>`<div class="gmx-st"><span class="gmx-l">${l}</span><div class="gmx-step"><button data-act="gmLook" data-k="${k}" data-v="-1" aria-label="${l}: previous">‹</button><b>${val}</b><button data-act="gmLook" data-k="${k}" data-v="1" aria-label="${l}: next">›</button></div></div>`;
    const nm=((UI.gmF||'').trim()+' '+(UI.gmL||'').trim()).trim().replace(/[<>&"]/g,'');
    /* the GM's credential: a front-office card with the portrait in a red-to-blue ring, then one panel for the name and the look */
    $('main').innerHTML=`<div class="wrap gmx">
      <div class="gmq-card"><i class="gmq-sheen" aria-hidden="true"></i>
        <div class="gmq-hd"><span class="gmq-lg">${gflLogo()}</span><span class="gmq-org"><b>Gridiron Football League</b><small>Front office</small></span><span class="gmq-yr">${G.year}</span></div>
        <div class="gmq-hero"><div class="gmq-ph"><span class="gmx-face">${faceSVG({id:799999,tid:null,pos:'GM',age,look:L})}</span></div>
          <div class="gmq-id"><span class="gmq-role">General Manager</span><b class="gmq-nm${nm?'':' ph'}${gmLong(nm)?' lg':''}" id="gmxNm">${nm||'Your name'}</b><span class="gmq-age">Age ${age}</span></div></div></div>
      <div class="gmq-form">
        <div class="gmq-sh">Name</div>
        <div class="gmq-in"><label><span class="gmx-l">First name</span><input id="gmF" maxlength="14" placeholder="First" autocomplete="off" value="${(UI.gmF||'').replace(/"/g,'')}"></label><label><span class="gmx-l">Last name</span><input id="gmL" maxlength="16" placeholder="Last" autocomplete="off" value="${(UI.gmL||'').replace(/"/g,'')}"></label></div>
        <div class="gmq-sh lk">Look<button class="gmq-shuf" data-act="gmRand" aria-label="Shuffle look"><svg viewBox="0 0 16 16" aria-hidden="true"><rect x="1.5" y="1.5" width="13" height="13" rx="3"/><circle cx="5" cy="5" r="1.3"/><circle cx="11" cy="11" r="1.3"/><circle cx="8" cy="8" r="1.3"/></svg>Shuffle</button></div>
        ${sw('si','Skin',SKIN)}${sw('hc','Hair color',HAIRC)}${sw('su','Suit',GM_SUITS)}
        <div class="gmx-sts">${st('hair','Hair',L.hair+1)}${st('beard','Beard',(GM_BEARDS.find(b=>b[0]===L.beard)||GM_BEARDS[0])[1])}${st('age','Age',age)}</div></div>
      <button class="btn primary st-go gmx-go" data-act="gmDone">Continue</button></div>`;fitSetupSoon();if(UI._gmPop){UI._gmPop=0;const fc=document.querySelector('#main .gmx-face');if(fc&&fc.animate&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches))fc.animate([{transform:'scale(.9)'},{transform:'scale(1.04)'},{transform:'scale(1)'}],{duration:300,easing:'cubic-bezier(.3,1.4,.5,1)'});}return;}
  if(!UI.jobPool)UI.jobPool=G.teams.slice().sort((a,b)=>teamRatings(a.id).ovr-teamRatings(b.id).ovr).slice(0,8).map(t=>t.id);
  {const pool=UI.jobPool,offers=Array.isArray(UI.slotWin)&&UI.slotWin.every(id=>pool.includes(id))?UI.slotWin.map(T):null,win=offers,seedT=k=>T(pool[(k*3+1)%pool.length]),sel=offers&&offers.some(t=>t.id===UI.slotSel)?UI.slotSel:null;
    const col=k=>{const t=offers?offers[k]:null;return `<div class="slm-col${t?' pick':''}${t&&sel===t.id?' chosen':''}${t&&sel!=null&&sel!==t.id?' faded':''}" id="slC${k}"${t?` style="--tc:${slTc(t)}"`:''}><div class="slm-reel"${t?` data-act="slotSel" data-v="${t.id}" role="button" aria-label="${t.city} ${t.name}, ${Math.round(teamRatings(t.id).ovr)} overall"`:''}><div class="slm-strip" id="slR${k}">${slDrum(t||seedT(k))}</div></div><div class="slm-tag" id="slT${k}">${t?slTag(t):''}</div></div>`;};
    const chips=pool.map(id=>{const t=T(id),o=teamRatings(id).ovr,on=offers&&offers.some(x=>x.id===id);return `<div class="slx-op${on?' win':''}${offers&&!on?' out':''}" data-tid="${id}" style="--tc:${t.color}">${badge(t,'sm')}<b>${t.name}</b><i class="ovp t${tierT(o)}">${Math.round(o)}<small>OVR</small></i></div>`;}).join('');
    $('main').innerHTML=`<div class="wrap slx">
      <div class="slm${win?' won':''}" id="slm"><div class="slm-crest">${gflLogo()}</div><div class="slm-top"><i class="slm-bulbs"></i><b><span class="cr">Franchise</span> <span class="cb">Slots</span></b><small>Three offers &middot; one job</small><i class="slm-bulbs bt"></i></div>
        <div class="slm-body"><div class="slm-win">${col(0)}${col(1)}${col(2)}</div>
          <button class="slm-lev" id="slLev" data-act="randTeam" aria-label="Pull the lever" ${win?'disabled':''}><i class="slm-rod"></i><i class="slm-knob"></i><i class="slm-hub"></i></button></div>
        <div class="slm-pay${offers?'':' go'}" id="slPay">${offers?slPayout(offers,sel):`<button class="slm-go" data-act="randTeam" ${UI.spinning?'disabled':''}>Pull the lever</button>`}</div></div>
      <div class="slx-list"><div class="slx-lh">On the reels</div><div class="slx-ops" id="stList">${chips}</div></div></div>`;slWire();fitSetupSoon();return;}
});}
/* scale a setup screen down (never up) so all of it fits between the notch and the home bar; skipped while the keyboard is up */
function fitSetup(){const w=document.querySelector('#main>.wrap.gmx,#main>.wrap.slx');document.body.classList.toggle('fitpg',!!w);if(!w)return;
  const ae=document.activeElement;if(ae&&ae.tagName==='INPUT'&&w.dataset.fit)return;
  let pr=document.querySelector('.fit-probe');if(!pr){pr=document.createElement('div');pr.className='fit-probe';document.body.appendChild(pr);}
  document.body.scrollTop=0;w.style.transform='';w.style.minHeight='';const sm=w.querySelector('.slm');if(sm)sm.style.removeProperty('--ch');
  let r=w.getBoundingClientRect();const room=innerHeight-pr.offsetHeight-8-r.top;
  if(sm&&r.height<room){sm.style.setProperty('--ch',Math.round(64+Math.min(70,(room-r.height)*.8/2))+'px');r=w.getBoundingClientRect();}
  const k=r.height>room?Math.max(.6,room/r.height):1;
  w.style.transform=k<1?`scale(${k.toFixed(4)})`:'';if(k===1)w.style.minHeight=room+'px';w.dataset.fit=k.toFixed(3);}
/* Turning a phone sideways and back used to leave the game stuck: iOS reports the new size a few frames late, so every fit (setup screens, lottery, standings, scoreboard) was measured on the old size and kept it, and the page itself could be left scrolled off the top where taps miss the buttons. After each turn, wait until the size stops changing, put the page back at the top and run every fit again. */
(function(){let tm=0;const settle=()=>{clearTimeout(tm);let n=0,lw=-1,lh=-1;const tick=()=>{const w=innerWidth,h=innerHeight;
  if((w===lw&&h===lh&&n>3)||n>24){try{window.scrollTo(0,0);document.documentElement.scrollTop=0;}catch(e){/* harmless: scrolling is cosmetic here */}try{dispatchEvent(new Event('resize'));}catch(e){/* harmless: only nudges a re-fit; harmless if the browser refuses */}return;}
  lw=w;lh=h;n++;tm=setTimeout(tick,50);};tm=setTimeout(tick,50);};
  addEventListener('orientationchange',settle);try{if(screen.orientation&&screen.orientation.addEventListener)screen.orientation.addEventListener('change',settle);}catch(e){/* harmless: screen orientation events are not in every browser */}
  try{const mq=matchMedia('(orientation:portrait)');mq.addEventListener?mq.addEventListener('change',settle):mq.addListener(settle);}catch(e){/* harmless: orientation media query events are not in every browser */}
  try{if(screen.orientation&&screen.orientation.lock)screen.orientation.lock('portrait').catch(()=>{/* harmless: most browsers refuse to lock the orientation of a web page */});}catch(e){/* harmless: most browsers refuse to lock the orientation of a web page */}})();
let fitSetupBound=false;function fitSetupSoon(){requestAnimationFrame(()=>{try{fitSetup();}catch(e){softErr('fitSetup',e);}});try{document.fonts&&document.fonts.ready.then(()=>{try{fitSetup();}catch(e){softErr('fitSetup',e);}});}catch(e){/* harmless: font loading API missing: the resize check above still fits it */}
  if(!fitSetupBound){fitSetupBound=true;addEventListener('resize',()=>{try{fitSetup();}catch(e){softErr('fitSetup',e);}});}}
const slTc=t=>{const L=h=>{const n=parseInt(String(h||"#000").slice(1),16);return .299*(n>>16&255)+.587*(n>>8&255)+.114*(n&255);};return L(t.color)<30&&t.c2&&L(t.c2)>L(t.color)?t.c2:t.color;};
const slNb=(t,d)=>{const P=UI.jobPool||G.teams.map(x=>x.id),i=Math.max(0,P.indexOf(t.id));return T(P[(i+d+P.length*4)%P.length]);};
const slDrum=t=>[slNb(t,-1),t,slNb(t,1)].map(slCell).join('');
const slCell=t=>`<div class="slm-c" data-tid="${t.id}"><span>${logoSVG(t)}</span></div>`;
const slTag=t=>{const o=Math.round(teamRatings(t.id).ovr);return `<b>${t.name}</b><i class="ovp t${tierT(o)}">${o}<small>OVR</small></i>`;};
const slPayout=(O,sel)=>{const t=sel!=null?T(sel):null;return t?`<span class="slm-jp2">${t.city} ${t.name}</span><b>Tap again to sign</b>`:`<span class="slm-jp">Three offers</span><b>Tap a reel to choose</b>`;};
/* choosing on the machine: the first tap picks a reel, a second tap on it signs */
function slSelect(id){if(UI.spinning)return;if(UI.slotSel===id){act('pickTeam',String(id));return;}UI.slotSel=id;
  const O=(UI.slotWin||[]);O.forEach((tid,k)=>{const c=$('slC'+k);if(c){c.classList.toggle('chosen',tid===id);c.classList.toggle('faded',tid!==id);}});
  const p=$('slPay');if(p)p.innerHTML=slPayout(O,id);}
/* the lever: tap it, or drag it down past halfway */
function slWire(){const lv=$('slLev');if(!lv||lv.disabled)return;let y0=null,dy=0;
  const set=v=>{lv.style.setProperty('--p',v);};
  lv.addEventListener('pointerdown',e=>{if(UI.spinning)return;y0=e.clientY;dy=0;lv.classList.add('drag');try{lv.setPointerCapture(e.pointerId);}catch(_){/* harmless: pointer capture is a nicety: the drag works without it */}});
  lv.addEventListener('pointermove',e=>{if(y0==null)return;dy=Math.max(0,Math.min(1,(e.clientY-y0)/90));set(dy.toFixed(3));});
  const up=()=>{if(y0==null)return;y0=null;lv.classList.remove('drag');set(0);if(dy>.45){lv._pulled=Date.now();randTeam();}};
  lv.addEventListener('pointerup',up);lv.addEventListener('pointercancel',up);}
/* random franchise: bounce between conferences, settle, then bounce through teams like a slot reel */
function randTeam(){if(UI.spinning)return;
  const src=(UI.jobPool||G.teams.map(t=>t.id)).slice(),tg=[];while(tg.length<3&&src.length)tg.push(T(src.splice(Math.floor(R()*src.length),1)[0]));
  const tgt=tg[0],sleep=ms=>new Promise(r=>setTimeout(r,ms));
  const S=[0,1,2].map(k=>$('slR'+k));
  if(!S.every(Boolean)||UI.slotWin!=null){if(UI.slotWin==null)act('pickTeam',String(tgt.id));return;}
  UI.spinning=true;
  (async()=>{const m=$('slm'),lv=$('slLev'),pay=$('slPay'),quick=matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('[data-act="randTeam"]').forEach(b=>b.disabled=true);
    if(lv){lv.classList.add('pull');}m.classList.add('kick');setTimeout(()=>m.classList.remove('kick'),450);
    m.classList.add('spinning');pay.classList.remove('go');pay.innerHTML='<span class="slm-blink">Calling around the league…</span>';
    await sleep(quick?60:380);
    const ch=S[0].firstElementChild?S[0].firstElementChild.offsetHeight:76;
    const done=S.map((st,k)=>{const cur=+(st.children[1]&&st.children[1].dataset.tid),n=quick?4:14+k*7,seq=[T(cur)];
      const tk=tg[k]||tgt;let g=0;while((seq.length<n||seq[seq.length-1].id!==tk.id)&&g<400){seq.push(slNb(seq[seq.length-1],1));g++;}if(seq[seq.length-1].id!==tk.id)seq.push(tk);
      st.style.transition='none';st.innerHTML=[slNb(seq[0],-1),...seq,slNb(tk,1)].map(slCell).join('');st.style.transform='translate3d(0,0,0)';void st.offsetHeight;
      const dur=quick?.3:1.5+k*.55;st.style.transition=`transform ${dur}s cubic-bezier(.14,.62,.2,1.06)`;st.style.transform=`translate3d(0,${-(seq.length-1)*ch}px,0)`;
      return new Promise(res=>{let fin=false;const end=()=>{if(fin)return;fin=true;st.style.transition='none';st.innerHTML=slDrum(tg[k]||tgt);st.style.transform='translate3d(0,0,0)';st.parentNode.classList.add('hit');res();};
        st.addEventListener('transitionend',end,{once:true});setTimeout(end,dur*1000+200);});});
    for(const d of done)await d;
    if(lv)lv.classList.remove('pull');
    m.classList.remove('spinning');m.classList.add('won');UI.slotWin=tg.map(t=>t.id);UI.spinning=false;
    pay.innerHTML=slPayout(tg);
    if(lv)lv.disabled=true;UI.slotSel=null;
    S.forEach((st,k)=>{const c=$('slC'+k);if(!c)return;c.classList.add('pick');c.style.setProperty('--tc',slTc(tg[k]));const rl=c.querySelector('.slm-reel');rl.dataset.act='slotSel';rl.dataset.v=tg[k].id;rl.setAttribute('role','button');rl.setAttribute('aria-label',`${tg[k].city} ${tg[k].name}`);const tgEl=$('slT'+k);if(tgEl)tgEl.innerHTML=slTag(tg[k]);});
    document.querySelectorAll('.slx-op').forEach(e=>{const on=tg.some(t=>t.id===+e.dataset.tid);e.classList.toggle('win',on);e.classList.toggle('out',!on);});

  })();
}
function renderWelcome(){let el=$('welc');
  if(!UI.welcome||G.user==null||G.user<0||!G.teams[G.user]){if(el)el.remove();return;}
  if(el)return;const t=T(G.user);el=document.createElement('div');el.id='welc';el.className='welc';el.dataset.act='welcomeClose';
  el.innerHTML=`<div class="welc-c" style="--tc:${t.color};--tc2:${t.c2||'#FFFFFF'}"><div class="welc-lg">${logoSVG(t)}</div><div class="welc-eb">${UI.welcome==='ext'?'Contract extended':'Welcome to the front office'}</div><div class="welc-h">${UI.welcome==='ext'?'You are staying with the':'You are now the general manager of the'} <b>${t.city} ${t.name}</b></div>${(()=>{const c=userCtr();if(!c)return '';const end=ctrEnd(c),gEnd=c.s+c.gy-1;
    return `<div class="welc-ct"><div><b>${c.yrs}</b><span>${c.yrs===1?'season':'seasons'}</span></div><div class="${c.gy?'on':''}"><b>${c.gy}</b><span>guaranteed</span></div></div><div class="welc-cx">Your contract runs through the ${end} season. ${c.gy?`Your job is safe through ${gEnd}; after that, ownership can make a change.`:'No years are guaranteed: ownership can make a change after any season.'}</div>`;})()}<div class="welc-tap">Tap anywhere to continue</div></div>`;
  document.body.appendChild(el);}

/* ---------- you won the Gridiron Bowl: the celebration ----------
   Opens once, the moment the title is yours (after the live game closes, or right after a quick sim), and remembers it in G.celeb. */
const champCeleb=()=>G.phase==='done'&&G.user>=0&&G.champ===G.user&&!UI.live&&!(typeof sbRun!=='undefined'&&sbRun&&!sbRun.closing)&&   /* wait for the quick-sim board to finish */!(G.celeb||{})[G.year]&&!!(G.po&&G.po.rounds[3]&&G.po.rounds[3][0]);
/* the bracket's small Gridiron Bowl trophy: the same statuette, still (no shine), cropped to the trophy itself */
const gbCup=(c='')=>bzTrophy().replace('class="bzb-tro"',`class="gbcup ${c}"`);
const bzTrophy=()=>uniqSVG(champTrophy().replace('viewBox="0 0 160 222" class="ch-tro"','viewBox="40 8 80 210" class="bzb-tro"').replace(/<g clip-path="url\(#chcl\)">.*?<\/g><\/svg>$/s,'</svg>'));
/* the Gridiron Bowl trophy: a sterling football on a kicking tee, the league shield engraved on the base. No team logo */
function champTrophy(){
  const shield='M8 2.5H56V31C56 47.4 45.2 57 32 62.2C18.8 57 8 47.4 8 31Z',inner='M12.4 7.4H51.6V31C51.6 44 43 51.8 32 56.4C21 51.8 12.4 44 12.4 31Z';
  const eng=(c,o)=>`<path d="${shield}" fill="none" stroke="${c}" stroke-width="2.6" opacity="${o}"/><path d="${inner}" fill="none" stroke="${c}" stroke-width="1.4" opacity="${o}"/>
    <path d="M12.4 26.3H51.6" stroke="${c}" stroke-width="1.4" opacity="${o}"/><path d="M20.5 16.4C24.5 10.2 39.5 10.2 43.5 16.4C39.5 22.6 24.5 22.6 20.5 16.4Z" fill="none" stroke="${c}" stroke-width="1.5" opacity="${o}"/>
    <path d="M27.4 16.4H36.6M29.2 14.7V18.1M31.1 14.7V18.1M32.9 14.7V18.1M34.8 14.7V18.1" stroke="${c}" stroke-width="1.1" opacity="${o}"/>
    <text x="32" y="45" text-anchor="middle" style="font-family:'Saira Condensed','Arial Narrow',Impact,sans-serif;font-weight:800;font-size:15.5px;letter-spacing:.6px" fill="${c}" opacity="${o}">GFL</text>`;
  return `<svg viewBox="0 0 160 222" class="ch-tro" aria-hidden="true"><defs>
    <linearGradient id="chs" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5E6877"/><stop offset=".2" stop-color="#B7C0CB"/><stop offset=".4" stop-color="#FFFFFF"/><stop offset=".56" stop-color="#E1E6EC"/><stop offset=".82" stop-color="#8D97A5"/><stop offset="1" stop-color="#565F6D"/></linearGradient>
    <linearGradient id="chsb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#6A7482"/><stop offset=".3" stop-color="#D8DEE5"/><stop offset=".5" stop-color="#F4F6F9"/><stop offset=".75" stop-color="#A3ACB8"/><stop offset="1" stop-color="#5C6573"/></linearGradient>
    <radialGradient id="chsr" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="#DCE2E9"/><stop offset=".75" stop-color="#97A1AE"/><stop offset="1" stop-color="#5F6876"/></radialGradient>
    <clipPath id="chcl"><g transform="translate(16 -8) rotate(-28 64 58)"><ellipse cx="64" cy="58" rx="23" ry="38"/></g><path d="M76 74H84C85 112 90 144 102 166H58C70 144 75 112 76 74Z"/><path d="M54 165H106V172H54ZM58 172H102L108 207H52Z"/></clipPath></defs>
  <ellipse cx="80" cy="216" rx="52" ry="5.5" fill="#000" opacity=".38"/>
  <path d="M76 74H84C85 112 90 144 102 166H58C70 144 75 112 76 74Z" fill="url(#chs)"/>
  <path d="M81 86C81.6 120 85.5 146 94 164" fill="none" stroke="#FFFFFF" stroke-width="1.6" opacity=".55"/>
  <g transform="translate(16 -8) rotate(-28 64 58)">
    <ellipse cx="64" cy="58" rx="23" ry="38" fill="url(#chsr)" stroke="#59626F" stroke-width=".9"/>
    <path d="M47 30Q64 24 81 30M47 86Q64 92 81 86" fill="none" stroke="#6E7886" stroke-width="1.1"/>
    <path d="M64 38V72" stroke="#F7F9FB" stroke-width="2.6" stroke-linecap="round"/><path d="M64 38V72" stroke="#7A8492" stroke-width="1" stroke-linecap="round"/>
    <path d="M59.5 42H68.5M59.5 47.5H68.5M59.5 53H68.5M59.5 58.5H68.5M59.5 64H68.5M59.5 69H68.5" stroke="#6E7886" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M52 34Q48 52 52 76" fill="none" stroke="#FFFFFF" stroke-width="3" opacity=".6" stroke-linecap="round"/></g>
  <rect x="54" y="165" width="52" height="7" rx="1.5" fill="url(#chsb)"/>
  <path d="M58 172H102L108 207H52Z" fill="url(#chsb)"/>
  <path d="M58 172H102L102.6 175H57.4Z" fill="#FFFFFF" opacity=".5"/>
  <g transform="translate(80 190) scale(.44) translate(-32 -32)"><g transform="translate(.9 .9)">${eng('#FFFFFF',.75)}</g>${eng('#4A5361',.9)}</g>
  <rect x="46" y="207" width="68" height="8" rx="2" fill="#2A2F38"/><rect x="46" y="207" width="68" height="1.6" fill="#8D97A5"/>
  <g clip-path="url(#chcl)"><rect class="ch-shine" x="-40" y="0" width="22" height="222" fill="#FFFFFF" opacity=".6" transform="skewX(-20)"/></g></svg>`;}
/* the lottery show: odds board, picks 18 to 5 landing one by one, then the top four drawn from face-down cards, the last two head to head */
function renderLottery(){let el=$('lot');const L=G.lot,show=UI.lotShow;
  if(!show||!L||L.y!==show.y||G.phase!=='resign'){if(el)lotStop(el),el.remove();return;}
  if(el)return;
  el=document.createElement('div');el.id='lot';el.className='lt';document.body.appendChild(el);el.__tm=[];
  lotOddsView(el);}
function lotStop(el){(el.__tm||[]).forEach(clearTimeout);el.__tm=[];}
function lotAt(el,ms,f){el.__tm.push(setTimeout(()=>{if(el.isConnected)f();},ms));}
/* one button, top right: Start before the draw, Skip during it, Continue once it is over */
function lotBtn(el,mode){const b=el.querySelector('.lt-skip');if(!b)return;b.style.removeProperty('--tu');b.style.removeProperty('--tui');if(mode!=='skip'&&G.user>=0&&G.teams[G.user]){const c=teamPop(T(G.user));b.style.setProperty('--tu',c);b.style.setProperty('--tui',lumOf(c)>.3?'#10141A':'#FFFFFF');}b.dataset.act=mode==='go'?'lotGo':mode==='done'?'lotDone':'lotSkip';b.textContent=mode==='go'?'Start':mode==='done'?'Continue':'Skip';b.classList.toggle('go',mode!=='skip');}
function lotHead(sub){return `<div class="lt-beam a"></div><div class="lt-beam b"></div><button class="lt-skip" data-act="lotSkip">Skip</button>
  <div class="lt-in"><div class="lt-hd"><div class="lg">${gflLogo()}</div><small>${G.year} GFL</small><h1>Draft Lottery</h1><p>${sub}</p></div>`;}
function lotOddsView(el){const L=G.lot,n=L.pre.length;
  el.innerHTML=lotHead(`${n} teams missed the playoffs. All ${n} have a shot at the first pick.`)+
  `<div class="lt-fill"><div class="lt-odds"><div class="lt-cap"><span>Finish</span><span>Odds at No. 1</span></div>${L.pre.map((t,i)=>{const tm=T(t),p=L.odds[i],mx=L.odds[0];
    return `<div class="lt-o${lotOwn(t)===G.user?' me':''}" style="--tp:${teamPop(T(lotOwn(t)))};--tpu:${teamPop(T(lotOwn(t)))};animation-delay:${(i*.035).toFixed(2)}s"><span class="n">${i+1}</span><span class="lg">${logoSVG(T(lotOwn(t)))}</span><b>${T(lotOwn(t)).name}${lotOwn(t)!==t?`<em class="via">(via ${tm.abbr})</em>`:''}<em>${tm.w}–${tm.l}</em></b><span class="bar"><i style="width:${(p/mx*100).toFixed(0)}%"></i></span><span class="pc">${(p*100).toFixed(1)}%</span></div>`;}).join('')}</div></div></div>`;lotBtn(el,'go');lotFit(el);}
/* who actually holds a team's first-round pick this year (it may have been traded) */
function lotOwn(orig){const pk=(G.picks||[]).find(p=>p.y===G.year&&p.rd===1&&p.orig===orig);return pk?pk.own:orig;}
function lotRow(t,k,cls){const L=G.lot,tm=T(t),own=lotOwn(t),ot=T(own),from=L.pre.indexOf(t)+1,mv=from-k;
  return `<div class="lt-p${own===G.user?' me':''}${cls?' '+cls:''}" style="--tc:${ot.color};--tp:${teamPop(ot)}"><span class="k">${k}</span><span class="lg">${logoSVG(ot)}</span><b><i class="nm">${/small/.test(cls||'')?ot.name:ot.city+' '+ot.name}</i>${own!==t?`<em class="via">(via ${tm.abbr})</em>`:''}<span>${tm.w}–${tm.l} · was No. ${from}</span></b><span class="lt-mv ${mv>0?'up':mv<0?'dn':''}">${mv>0?'▲ '+mv:mv<0?'▼ '+(-mv):'—'}</span></div>`;}
/* every row gets an equal share of the height that is left on this screen (picks 1 to 3 a little more), so the whole board
   always shows: nothing to scroll, on any phone, at any stage of the draw */
function lotFit(el){if(!el||!el.isConnected||!G.lot)return;const L=G.lot,fill=el.querySelector('.lt-fill'),li=el.querySelector('.lt-list');let rh=null;
  if(fill){const cap=fill.querySelector('.lt-cap'),n=L.pre.length||1;rh=(fill.clientHeight-(cap?cap.offsetHeight:0)-2)/n;}
  else if(li){const n=L.ord.length||1,big=Math.min(3,n);rh=li.clientHeight/((n-big)+1.4*(big-1)+1.7+(n-1)*.1);}
  if(rh==null||!(rh>0))return;rh=Math.max(11,Math.min(38,Math.floor(rh*10)/10));el.style.setProperty('--rh',rh+'px');
  if(!lotFit.on){lotFit.on=1;window.addEventListener('resize',()=>{const e=$('lot');if(e)lotFit(e);});}}
/* a grey slot for a pick that hasn't been revealed yet (pick 1 already has the winner's taller size, so nothing moves when it fills) */
function lotSlot(k){return `<div class="lt-p lt-slot${k>3?' small':''}${k===1?' win1':''}"><span class="k">${k}</span><span class="lg"></span><b></b><span class="lt-mv"></span></div>`;}
/* the draw: the whole board is there from the start in grey, and the picks fill in one at a time from the bottom up, at one even pace */
function lotRun(el){lotStop(el);const L=G.lot,n=L.ord.length,calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches,sp=calm?.5:1;
  el.innerHTML=lotHead('').replace('<div class="lt-hd">','<div class="lt-hd run">')+`<div class="lt-list" id="ltList">${L.ord.map((t,i)=>lotSlot(i+1)).join('')}</div></div>`;lotBtn(el,'skip');lotFit(el);
  const list=el.querySelector('#ltList'),step=620*sp;let t=600*sp;
  for(let k=n;k>=1;k--){const tid=L.ord[k-1];
    lotAt(el,t,()=>{const s=list.children[k-1];if(s)s.outerHTML=lotRow(tid,k,(k>3?'small':'')+(k===1?' win1':'')+' rev');});t+=step;}
  lotAt(el,t-step+700*sp,()=>lotFinal(el,true,true));}
/* once the draw is over the board speaks for itself: no note under it, so the rows get the room */
function lotFinal(el,party,keep){lotStop(el);const L=G.lot,wt=T(lotOwn(L.ord[0]));
  if(keep){const f=el.querySelector('#ltList .lt-p');if(f)f.classList.add('win1');lotFit(el);}
  else{el.innerHTML=lotHead('').replace('<div class="lt-hd">','<div class="lt-hd run">')+`<div class="lt-list">${L.ord.map((t,i)=>lotRow(t,i+1,(i>2?'small':'')+(i===0?' win1':''))).join('')}</div></div>`;el.scrollTop=0;lotFit(el);}
  lotBtn(el,'done');
  if(party){const b=document.createElement('div');b.className='lt-conf';el.appendChild(b);const cols=[wt.color,teamPop(wt),'#FFE27A','#FFFFFF'],W=innerWidth,H=innerHeight;
    for(let i=0;i<60;i++){const p=document.createElement('i'),s=5+Math.random()*6;p.style.cssText=`left:${Math.random()*W}px;width:${s}px;height:${s*(Math.random()<.4?1:1.8)}px;background:${cols[i%cols.length]};border-radius:${Math.random()<.3?'50%':'1px'}`;b.appendChild(p);
      try{p.animate([{transform:'translate(0,0) rotate(0)'},{transform:`translate(${Math.random()*120-60}px,${H+40}px) rotate(${Math.random()*900-450}deg)`}],{duration:2400+Math.random()*2000,delay:Math.random()*600,easing:'cubic-bezier(.3,.1,.6,1)',fill:'both'});}catch(e){/* harmless: no Web Animations support: the confetti simply does not animate */}}
    setTimeout(()=>b.remove(),5500);}}
function renderChamp(){let el=$('champ');
  if(!champCeleb()){if(el)el.remove();return;}
  if(el)return;
  const t=T(G.user),P=G.po,fin=P.rounds[3][0],wS=fin.w===fin.h?1:0,opp=T(fin.l),ws=wS?fin.hs:fin.as,ls=wS?fin.as:fin.hs;
  const no=(G.history||[]).filter(h=>h.year<=G.year).length,yrs=(G.history||[]).filter(h=>h.champ===G.user).map(h=>h.year).sort((a,b)=>a-b),n=yrs.length;
  let run=1;for(let y=G.year-1;yrs.includes(y);y--)run++;
  const prev=yrs.filter(y=>y<G.year).pop(),gm=(G.gms||[]).find(g=>g.user&&!g.ret)||gmOf(G.user),gmN=gm?(gm.yrs||[]).filter(y=>y.gb&&y.y!==G.year).length+1:1;
  const mvp=topOf(fin,wS)[0],seed=P.seeds[t.conf].indexOf(t.id)+1;
  const RL=['Wild card','Divisional',`${CONF_S[t.conf]} title`,'The Bowl'],path=[];
  P.rounds.forEach((R,ri)=>(R||[]).forEach(g=>{if(g.played&&(g.h===t.id||g.a===t.id)){const o=T(g.h===t.id?g.a:g.h),a=g.h===t.id?g.hs:g.as,b=g.h===t.id?g.as:g.hs;
    path.push(`<div class="ch-g" style="--oc:${gwCol(o)}"><small>${RL[ri]}</small><span class="ch-gl">${logoSVG(o)}</span><b>W ${a}–${b}${g.ot?' OT':''}</b><i>${g.neutral?'vs':g.h===t.id?'vs':'at'} ${o.abbr}</i></div>`);}}));
  const big=run>=2?(run===2?'Back-to-back':run===3?'Three-peat':`${nWord(run)[0].toUpperCase()+nWord(run).slice(1)} straight`):n===1?'First title in franchise history':prev&&G.year-prev>=10?`First title since ${prev}`:`Title No. ${n} for ${t.city}`;
  const facts=[[`${n}`,n===1?'Franchise title':'Franchise titles'],[`${t.w}–${t.l}`,`No. ${seed} seed`],[`${gmN}`,`Title${gmN===1?'':'s'} as GM`]];
  const mvpH=mvp?`<div class="ch-mvp"><span class="ch-mf">${faceSVG(mvp.p)}</span><span class="ch-mt"><small>Game MVP · ${mvp.p.pos}</small><b>${fname(mvp.p)}</b><em>${perfLine(mvp.o,mvp.p.pos).split(';')[0]}</em></span></div>`:'';
  const c1=gwCol(t),c2=t.c2&&gwDist(t.c2,c1)>=80?t.c2:'#F2C230',cols=[c1,c2,'#F2C230','#FFFFFF','#FFE27A'];
  el=document.createElement('div');el.id='champ';el.className='ch';el.style.setProperty('--tc',c1);el.style.setProperty('--tc2',c2);
  el.innerHTML=`<div class="ch-bg"></div><div class="ch-rays"></div><div class="ch-conf" id="chConf"></div><div class="ch-fw"><i></i><i></i><i></i></div>
    <div class="ch-c">
      <div class="ch-no">${bowlLogo(no)}</div>
      <div class="ch-eb">Gridiron Bowl ${roman(no)} · ${G.year}</div>
      <h1 class="ch-h">Champions</h1>
      <div class="ch-tm"><span class="ch-tl">${logoSVG(t)}</span><span>The ${t.city} ${t.name}</span></div>
      <div class="ch-big">${big}</div>
      ${champTrophy()}
      <div class="ch-sc"><span><i class="ch-sl">${logoSVG(t)}</i>${t.abbr}</span><b>${ws}</b><em>–</em><b class="lo">${ls}</b><span class="lo">${opp.abbr}<i class="ch-sl">${logoSVG(opp)}</i></span></div>
      ${fin.ot?'<div class="ch-ot">in overtime</div>':''}
      <div class="ch-facts"><div class="ch-st">${facts.map(([v,l])=>`<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>${mvpH}</div>
      <div class="ch-run">${path.join('')}</div>
      ${gm?`<div class="ch-gm">${gmName(gm)}, champion general manager</div>`:''}
      <div class="ch-btns"><button class="btn ch-raise" data-act="champRaise">Raise the trophy</button><button class="btn ch-go" data-act="champClose">Continue</button></div>
    </div>`;
  document.body.appendChild(el);
  el.__cols=cols;
  try{navigator.vibrate&&navigator.vibrate([80,60,160]);}catch(e){/* harmless: vibration is not in every browser */}
}
/* Raise the trophy: once. The trophy goes up, confetti cannons fire from the bottom of the screen, the pieces climb, hang and fall,
   and then a steady rain keeps going for as long as the screen is open */
function champBurst(){const el=$('champ');if(!el||el.__raised)return;el.__raised=true;el.classList.add('lifted');
  const cols=el.__cols||['#F2C230','#FFFFFF'],calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  const btn=el.querySelector('.ch-raise');if(btn){btn.disabled=true;btn.classList.add('gone');}
  const tro=el.querySelector('.ch-tro');if(tro)tro.classList.add('up');
  const W=innerWidth,H=innerHeight,b=document.createElement('div');b.className='ch-burst';el.appendChild(b);
  const piece=(i)=>{const p=document.createElement('i'),w=5+Math.random()*7;p.style.cssText=`width:${w.toFixed(1)}px;height:${(w*(Math.random()<.4?1:1.8)).toFixed(1)}px;background:${cols[i%cols.length]};border-radius:${Math.random()<.3?'50%':'1px'}`;return p;};
  const N=calm?24:140;
  for(let i=0;i<N;i++){const p=piece(i);b.appendChild(p);
    /* three cannons: bottom left, bottom right, and a smaller one under the trophy */
    const c=i%5,x0=c<2?W*.06:c<4?W*.94:W*.5,dir=c<2?1:c<4?-1:(Math.random()-.5)*1.6;
    const up=H*(.62+Math.random()*.42),dx=dir*W*(.12+Math.random()*.5),r=Math.random()*1080-540,t=2600+Math.random()*2200,dl=(c===4?260:0)+Math.random()*220;
    p.style.left=x0+'px';p.style.top=(H+10)+'px';
    try{p.animate([{transform:'translate(0,0) rotate(0)',opacity:1},
      {transform:`translate(${dx*.75}px,${-up}px) rotate(${r*.4}deg)`,opacity:1,offset:.32,easing:'cubic-bezier(.3,0,.7,1)'},
      {transform:`translate(${dx*.9}px,${-up+18}px) rotate(${r*.55}deg)`,opacity:1,offset:.42,easing:'cubic-bezier(.4,0,1,1)'},
      {transform:`translate(${dx+(Math.random()*80-40)}px,${40}px) rotate(${r}deg)`,opacity:.95}],{duration:t,delay:dl,easing:'linear',fill:'both'});}catch(e){/* harmless: no Web Animations support: the confetti simply does not animate */}}
  setTimeout(()=>b.remove(),5400);
  /* the rain that follows: pieces start above the screen and fall on a loop */
  const conf=el.querySelector('#chConf'),M=calm?14:70;
  setTimeout(()=>{if(!conf.isConnected)return;for(let i=0;i<M;i++){const p=piece(i);p.style.left=(Math.random()*100).toFixed(1)+'%';p.style.animationDuration=(3.4+Math.random()*3.4).toFixed(2)+'s';p.style.animationDelay=(Math.random()*4).toFixed(2)+'s';p.style.setProperty('--r',Math.round(Math.random()*720-360)+'deg');p.style.setProperty('--x',Math.round(Math.random()*80-40)+'px');conf.appendChild(p);}},2200);
  try{navigator.vibrate&&navigator.vibrate([40,30,90,30,140]);}catch(e){/* harmless: vibration is not in every browser */}}

/* ---------- out of work: the beach ---------- */
function beachSVG(g,ring){
  /* the same skin the portrait uses, so head, neck, hands and legs all match */
  const L=g.look||{},si=L.si!=null?L.si%SKIN.length:Math.floor(seeded(g.id)()*SKIN.length),skin=L.si!=null?SKIN[si]:shade(SKIN[si],.95+seeded(g.id*7919+11)()*.1),sd=shade(skin,.86);
  const sh=['#E4572E','#2A9D8F','#3A6EA5','#E9A23B','#8E5BB5'][g.id%5],shD=shade(sh,.8),wood='#8A6B45',woodD='#6E5435';
  const head=faceSVG({id:g.id,tid:null,pos:'GM',age:g.age,look:g.look},true).replace(/^<svg[^>]*>/,'').replace(/<\/svg>$/,'');
  /* He sits facing us in a low beach chair. The portrait is drawn at 1:1 inside the scene (x 118, y 92), so its own neck ends at y≈141
     between x 141.5 and 158.5: the open collar and shoulders are built to meet it there. Legs are drawn first and the shorts overlap the knees. */
  const person=`<g transform="translate(6 0)">
    <ellipse cx="150" cy="229" rx="50" ry="5" fill="#000000" opacity=".12"/>
    <g stroke="${woodD}" stroke-width="5" stroke-linecap="round"><path d="M118 132V222"/><path d="M182 132V222"/></g>
    <rect x="118" y="130" width="64" height="62" rx="7" fill="#FFFFFF"/><g fill="#3A8FC9"><rect x="126" y="130" width="8" height="62"/><rect x="142" y="130" width="8" height="62"/><rect x="158" y="130" width="8" height="62"/><rect x="174" y="130" width="6" height="62"/></g>
    <rect x="116" y="198" width="68" height="6" rx="3" fill="${wood}"/>
    <path d="M127 205H144L142 223H130Z" fill="${skin}"/><path d="M156 205H173L170 223H158Z" fill="${skin}"/>
    <ellipse cx="135" cy="225.5" rx="10" ry="4.6" fill="${skin}"/><ellipse cx="165" cy="225.5" rx="10" ry="4.6" fill="${skin}"/>
    <g fill="none" stroke="#1D2730" stroke-width="1.6" stroke-linecap="round"><path d="M126 229.5h18M156 229.5h18"/><path d="M129 226.5L135 222L141 226.5M159 226.5L165 222L171 226.5"/></g>
    <path d="M126 183H174L178 203Q178 210 171 210H156Q153 210 152 206L150 196L148 206Q147 210 144 210H129Q122 210 122 203Z" fill="#27496D"/><path d="M150 186V196" stroke="#1B3550" stroke-width="1.5" stroke-linecap="round"/>
    <path d="M141 140L150 154L159 140Z" fill="${sd}"/>
    <path d="M141 140Q131 141 127 146Q123 151 124 160L127 190H173L176 160Q177 151 173 146Q169 141 159 140L150 154Z" fill="${sh}"/>
    <path d="M141 140L150 154L143.5 151.5L138.5 143Z" fill="${shD}"/><path d="M159 140L150 154L156.5 151.5L161.5 143Z" fill="${shD}"/>
    <path d="M150 154V190" stroke="${shD}" stroke-width="1.4"/><g fill="#FFFFFF" opacity=".85"><circle cx="135" cy="160" r="2.2"/><circle cx="141" cy="176" r="2.2"/><circle cx="131" cy="181" r="2"/><circle cx="162" cy="164" r="2.2"/><circle cx="168" cy="178" r="2.2"/><circle cx="158" cy="183" r="2"/></g>
    <path d="M128 150L120 170" stroke="${sh}" stroke-width="12" stroke-linecap="round"/><path d="M172 150L180 170" stroke="${sh}" stroke-width="12" stroke-linecap="round"/>
    <path d="M119.5 171L130 192" stroke="${skin}" stroke-width="8" stroke-linecap="round"/><path d="M180.5 171L170 192" stroke="${skin}" stroke-width="8" stroke-linecap="round"/>
    <circle cx="131" cy="193" r="5.2" fill="${skin}"/><circle cx="169" cy="193" r="5.2" fill="${skin}"/>
    <svg x="118" y="92" width="64" height="64" viewBox="0 0 64 64" overflow="visible">${head}</svg>
  </g>`;
  return `<svg viewBox="0 0 360 236" preserveAspectRatio="xMidYMax slice" role="img" aria-label="You, on a beach"><defs><linearGradient id="bcSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7CC6F2"/><stop offset="1" stop-color="#DDF2FB"/></linearGradient><linearGradient id="bcSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1F8FC4"/><stop offset="1" stop-color="#58C2DC"/></linearGradient></defs>
    <rect width="360" height="236" fill="url(#bcSky)"/>
    <g class="bc-sun"><circle cx="304" cy="42" r="22" fill="#FFD54A"/><g stroke="#FFD54A" stroke-width="4" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>{const r=a*Math.PI/180;return `<path d="M${(304+Math.cos(r)*29).toFixed(1)} ${(42+Math.sin(r)*29).toFixed(1)}L${(304+Math.cos(r)*36).toFixed(1)} ${(42+Math.sin(r)*36).toFixed(1)}"/>`;}).join('')}</g></g>
    <g fill="#FFFFFF" opacity=".9"><ellipse cx="74" cy="40" rx="26" ry="9"/><ellipse cx="94" cy="34" rx="18" ry="9"/><ellipse cx="214" cy="52" rx="20" ry="6.5"/><ellipse cx="229" cy="47" rx="13" ry="6.5"/></g>
    <rect y="108" width="360" height="44" fill="url(#bcSea)"/><g stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" opacity=".55"><path class="bc-wv a" d="M-20 122h30M96 122h34M190 120h26M318 124h22M392 121h26"/><path class="bc-wv b" d="M-30 134h36M60 132h42M150 137h30M250 136h40M350 133h34"/><path class="bc-wv a" d="M20 144h22M130 145h26M226 146h20M300 145h30"/></g>
    <g transform="translate(66 8)"><g class="bc-boat"><path d="M236 108l14-22 14 22z" fill="#FFFFFF"/><path d="M250 86v22" stroke="#B8C4CC" stroke-width="1.5"/><path d="M232 110h36l-5 6h-26z" fill="#C8553D"/></g></g>
    <path d="M0 150Q90 138 180 148T360 144V236H0Z" fill="#F4DDA6"/><path class="bc-foam" d="M-20 151Q80 138 180 148T380 144" fill="none" stroke="#FFFFFF" stroke-width="3" opacity=".8"/>
    <g class="bc-palm"><path d="M40 220Q46 150 62 98" fill="none" stroke="#8A5A33" stroke-width="9" stroke-linecap="round"/><g class="bc-fronds" fill="#2E8B57"><path d="M62 98Q30 72 4 98Q34 96 62 98Z"/><path d="M62 98Q42 56 10 58Q40 76 62 98Z"/><path d="M62 98Q66 54 102 46Q86 74 62 98Z"/><path d="M62 98Q94 76 116 96Q90 98 62 98Z"/><path d="M62 98Q88 102 98 128Q76 116 62 98Z"/></g><circle cx="58" cy="102" r="5" fill="#6B4423"/><circle cx="67" cy="103" r="5" fill="#6B4423"/></g>
    <g><ellipse cx="214" cy="226" rx="9" ry="2.5" fill="#000000" opacity=".12"/><path d="M214 226V92" stroke="#7A8791" stroke-width="3.5" stroke-linecap="round"/><path d="M146 100Q214 30 282 100Z" fill="#E4572E"/><path d="M180 100Q214 36 248 100Z" fill="#FFFFFF"/><path d="M202 100Q214 40 226 100Z" fill="#E4572E"/></g>
    ${person}
    <g transform="translate(28 4)"><ellipse cx="262" cy="216" rx="18" ry="3" fill="#000000" opacity=".12"/><path d="M262 214V182" stroke="${wood}" stroke-width="4"/><ellipse cx="262" cy="180" rx="26" ry="5" fill="#B98A55"/><path d="M270 178v-16h10v16z" fill="#F6C453"/><path d="M270 166h10" stroke="#FFFFFF" stroke-width="2"/><path d="M276 162l6-12" stroke="#7A8791" stroke-width="1.5"/><path d="M276 150l12 2-8 5z" fill="#E4572E"/>
      <g class="bc-ph${ring?' ring':''}" style="transform-origin:251px 172px"><rect x="244" y="160" width="14" height="19" rx="3" fill="#1D2730"/><rect x="246.2" y="163" width="9.6" height="12" rx="1" fill="${ring?'#7DF29B':'#56646F'}"/>${ring?'<g stroke="#1D2730" stroke-width="2" stroke-linecap="round" fill="none"><path d="M238 158q-4 6 0 12"/><path d="M264 158q4 6 0 12"/></g>':''}</g></g>
    <g fill="#E88D67"><path d="M330 222l5-4 5 4-2 6h-6z"/></g><g fill="#FFFFFF" opacity=".9"><path d="M84 226q6-6 12 0z"/></g>
  </svg>`;}
/* back in the league: everything that happened while you were on the beach, before you meet your new team.
   Built to be read in a few screens: team-colored tiles instead of long lists. */
function renderBack(){
  $('top').hidden=true;$('tabs').hidden=true;document.body.classList.remove('hastop');
  const B=G.back,t=T(G.user),yrs=[];for(let y=B.y1;y>=B.y0;y--)yrs.push(y);const n=yrs.length,inR=y=>y>=B.y0&&y<=B.y1;
  const hist=y=>(G.history||[]).find(h=>h.year===y),aw=(y,k)=>{const a=((G.awards||{})[y]||{}).list||[],x=a.find(z=>z.k===k);return x?(x.c||[]).find(c=>c.pid===x.win)||null:null;};
  const tm=id=>G.teams[id]?T(id):null,abbr=id=>tm(id)?tm(id).abbr:'—';
  const tc=x=>{const c=gvDk(gwCol(x),x,.3);return `--c:${c};--k:#FFFFFF`;};
  const short=n=>{const p=String(n||'').split(' ');return p.length>1?`${p[0][0]}. ${p.slice(1).join(' ')}`:n;};
  const titles={};yrs.forEach(y=>{const h=hist(y);if(h)titles[h.champ]=(titles[h.champ]||0)+1;});
  const dyn=Object.entries(titles).sort((a,b)=>b[1]-a[1])[0],nCh=Object.keys(titles).length;
  const champs=yrs.map(y=>{const h=hist(y);if(!h||!tm(h.champ))return '';const c=tm(h.champ),m=aw(y,'mvp');
    return `<div class="wb-ch" style="${tc(c)}"><span class="wb-chy">${y}</span><span class="wb-chl">${logoSVG(c)}</span><b>${c.name}</b><small>over ${tm(h.ru)?tm(h.ru).abbr:'—'}${h.sc?` · ${h.sc}`:''}</small>${m?`<small class="wb-mvp">MVP ${short(m.n)}</small>`:''}</div>`;}).join('');
  const pr=powerRank(),top=pr.slice(0,5).map((x,i)=>{const o=Math.round(teamRatings(x.id).ovr);
    return `<div class="wb-tb" style="${tc(x)}"><span class="wb-rk">${i+1}</span><span class="wb-tbl">${logoSVG(x)}</span><b>${x.abbr}</b><em>${o}</em><small>${x.w}–${x.l}${titles[x.id]?` · ${'★'.repeat(Math.min(3,titles[x.id]))}`:''}</small></div>`;}).join('');
  const newGM=G.teams.filter(x=>{const g=gmOf(x.id);return g&&!g.user&&g.y0>=B.y0;}).length;
  const stars=G.players.filter(p=>p.tid!=null&&p.pos!=='K'&&p.pos!=='P').sort((a,b)=>b.ovr-a.ovr).slice(0,6).map(p=>{const nw=p.org&&p.org.t==='d'&&p.org.y>=B.y0,mine=p.tid===G.user,pt=tm(p.tid);
    return `<div class="wb-pl" style="${pt?tc(pt):''}"><div class="wb-plt">${ph(p)}<span class="ovr ${ovrCls(p.ovr)}">${p.ovr}</span></div><b>${fname(p)}</b><small>${p.pos} · ${abbr(p.tid)} · Age ${p.age}${mine?' · <i class="wb-tag">Yours</i>':nw?` · <i class="wb-tag">Drafted ${p.org.y}</i>`:''}</small></div>`;}).join('');
  const firsts=yrs.map(y=>{const p=G.players.find(q=>q.org&&q.org.t==='d'&&q.org.y===y&&q.org.pk===1);if(!p)return '';const ot=tm(p.org.tid);
    return `<div class="wb-fp" style="${ot?tc(ot):''}"><span class="wb-fpy">${y}</span>${ph(p)}<b>${pname(p)}</b><small>${p.pos} · ${abbr(p.org.tid)}${p.tid==null?' · FA':p.tid!==p.org.tid?` → ${abbr(p.tid)}`:''}</small><span class="ovr ${ovrCls(p.ovr)}">${p.ovr}</span></div>`;}).join('');
  const RS={'Won Cup':'Champs','Lost title game':'Lost Bowl','Lost conf. final':'Conf. final','Lost divisional':'Divisional','Lost wild card':'Wild card','Missed playoffs':'No playoffs'};
  const seasons=id=>(T(id).hist||[]).filter(h=>inR(h.y)).sort((a,b)=>a.y-b.y).map(h=>`<span class="wb-sn ${h.res==='Won Cup'?'gold':h.seed>0?'po':''}"><b>${h.y}</b>${h.w}–${h.l}<small>${RS[h.res]||h.res||''}</small></span>`).join('');
  const sum=id=>{const H=(T(id).hist||[]).filter(h=>inR(h.y));return {w:H.reduce((a,h)=>a+h.w,0),l:H.reduce((a,h)=>a+h.l,0),po:H.filter(h=>h.seed>0).length};};
  const mine=sum(G.user),oldT=tm(B.from),old=oldT?sum(B.from):null,og=B.old!=null?gmById(B.old):null;
  const best=roster(G.user).sort((a,b)=>b.ovr-a.ovr).slice(0,3).map(p=>`${p.pos} ${pname(p)} (${p.ovr})`).join(', ');
  const hof=(G.hof||[]).filter(h=>h.y>=B.y0&&h.y<=G.year).sort((a,b)=>b.sc-a.sc),hofG=(G.gmHof||[]).filter(h=>h.y>=B.y0&&h.y<=G.year&&gmById(h.gid));
  const hofH=hof.slice(0,10).map(h=>`<span class="wb-chip">${h.p.pos} ${h.p.f[0]}. ${h.p.l}</span>`).join('')+hofG.slice(0,3).map(h=>`<span class="wb-chip">GM ${gmName(gmById(h.gid))}</span>`).join('');
  const capUp=B.cap0&&capNow()!==B.cap0?capNow()>B.cap0:null;
  const sec=(eb,h,body,note,cls)=>body?`<section class="wb-sec${cls?' '+cls:''}"><div class="wb-sh"><span class="eyebrow">${eb}</span><h2>${h}</h2></div>${note?`<p class="wb-note">${note}</p>`:''}${body}</section>`:'';
  const teamCard=(x,lab,s,txt)=>`<section class="wb-team" style="${tc(x)}"><div class="wb-tmh"><span class="wb-tml">${logoSVG(x)}</span><div><span class="wb-eb">${lab}</span><h2>${x.city} ${x.name}</h2></div></div>
      <div class="wb-tms"><div><b>${s.w}–${s.l}</b><span>record</span></div><div><b>${s.po}</b><span>playoff trip${s.po===1?'':'s'}</span></div><div><b>${titles[x.id]||0}</b><span>title${titles[x.id]===1?'':'s'}</span></div></div>
      ${txt?`<p>${txt}</p>`:''}<div class="wb-sns">${seasons(x.id)}</div></section>`;
  const dynT=dyn&&dyn[1]>=2&&tm(+dyn[0])?tm(+dyn[0]):null;
  $('main').innerHTML=`<div class="wrap wb">
    <header class="wb-hero" style="${tc(t)}"><span class="eyebrow">While you were away</span><div class="wb-yr">${B.y0===B.y1?B.y0:`${B.y0}–${String(B.y1).slice(2)}`}</div><div class="wb-sub">${cap1(nWord(n))} season${n===1?'':'s'} went by without you</div>
      <div class="wb-stats"><div><b>${n}</b><span>season${n===1?'':'s'}</span></div><div><b>${nCh}</b><span>champion${nCh===1?'':'s'}</span></div><div><b>${hof.length+hofG.length}</b><span>Hall of Famers</span></div></div></header>
    ${sec('Champions',n===1?'Who won it':'Who won it all',`${dynT?`<div class="wb-dyn" style="${tc(dynT)}"><span class="wb-dynl">${logoSVG(dynT)}</span><span><b>${dynT.city} won ${nWord(dyn[1])} of ${nWord(n)}</b><small>The team of the era</small></span></div>`:''}<div class="wb-chs">${champs}</div>`)}
    ${sec('The league today','The teams to beat',`<div class="wb-tbs">${top}</div>`)}
    <section class="wb-sec"><div class="wb-sh"><span class="eyebrow">What changed</span><h2>A different league</h2></div>
      <div class="wb-kv"><div class="a"><b>${money(capNow())}</b><span>Salary cap${capUp==null?'':capUp?` · up from ${money(B.cap0)}`:` · down from ${money(B.cap0)}`}</span></div><div class="b"><b>${newGM}</b><span>New GMs around the league since ${B.y0}</span></div></div>
      ${hofH?`<div class="wb-chips"><span class="wb-hofl">Hall of Fame · inducted since you left</span>${hofH}</div>`:''}</section>
    ${sec('Faces of the league','The best players now',`<div class="wb-pls">${stars}</div>`)}
    ${sec('The draft','First overall picks',firsts?`<div class="wb-fps">${firsts}</div>`:'')}
    ${teamCard(t,'Your new team',mine,`${og?`${gmName(og)} ${B.why==='ret'?'retired':'was let go'} to make room for you. `:''}${best?`Best players: ${best}.`:''}`)}
    ${oldT&&old?teamCard(oldT,'Your old team',old,''):''}
    <div class="wb-go"><button class="btn primary" data-act="backDone">Meet your team</button></div></div>`;
  renderSheet();{const w=document.getElementById('welc');if(w)w.remove();}
}
/* the year at the top of the beach: digits that change flip over, like a departures board */
function yrFlip(y,prev){const a=String(y),b=prev?String(prev).padStart(a.length,' '):a;
  return `<div class="bc-yr" data-y="${y}" aria-label="${y}">${[...a].map((d,i)=>prev&&b[i]!==d?`<span class="dg fl"><b class="o">${b[i].trim()||'&nbsp;'}</b><b class="n">${d}</b></span>`:`<span class="dg"><b>${d}</b></span>`).join('')}</div>`;}
/* the cards under the beach: the old ones fold away, then the new ones rise in; a button changing to "Confirm" just updates in place */
function bcSwap(el,html,k){const calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(el.dataset.k===k&&!el.__pend){if(el.__html!==html){el.innerHTML=html;el.__html=html;}return;}
  el.dataset.k=k;el.__pend=html;
  if(calm||!el.children.length){el.innerHTML=html;el.__html=html;el.__pend=null;return;}
  if(el.__t)return;   /* already leaving: the newest cards go in when it finishes */
  el.classList.remove('bc-in');el.classList.add('bc-out');
  el.__t=setTimeout(()=>{el.__t=null;const h=el.__pend;el.__pend=null;el.classList.remove('bc-out');el.innerHTML=h;el.__html=h;void el.offsetWidth;el.classList.add('bc-in');bcSettle(el);},190);}
/* THE BEACH FILLS THE QUIET SCREEN AND KEEPS THAT SIZE ALL YEAR. Its height is worked out once for each screen size: what is left
   under the header when only the quiet card and the Wait button sit below it (measured on a hidden copy, so it is the same whatever
   card is showing now). A call or an offer is taller, so on smaller phones it scrolls a little; the picture never shrinks for it. The
   style sheet's own height stays as the fallback where nothing can be measured. */
function bcSize(){const w=document.querySelector('#main .bc'),sc=w&&w.querySelector('.bc-scene'),hd=w&&w.querySelector('.bc-hd');if(!sc||!hd||!hd.offsetHeight)return;
  const vh=Math.round(innerHeight),vw=Math.round(innerWidth),[fw,fh]=(sc.dataset.fit||'0x0').split('x').map(Number);
  /* Safari's toolbar coming and going changes the height a little: only a real change (turning the phone) sizes it again */
  if(fw===vw&&Math.abs(fh-vh)<100)return;const key=vw+'x'+vh;
  const cs=getComputedStyle(w),gap=parseFloat(cs.rowGap||cs.gap)||0,pad=(parseFloat(cs.paddingTop)||0)+(parseFloat(cs.paddingBottom)||0);
  const q=document.createElement('div');q.className='bc-body';q.setAttribute('aria-hidden','true');q.style.cssText='position:absolute;width:'+sc.offsetWidth+'px;visibility:hidden;pointer-events:none';
  q.innerHTML='<div class="card bc-card"><p class="bc-quiet">No more calls this offseason.</p></div><div class="btns bc-wait"><button class="btn primary">Wait for next year</button></div>';
  w.appendChild(q);const qh=q.offsetHeight;q.remove();
  const bcn=(Math.min(vw-16,640)-32)*236/360,min=vh<=700?96:vh<=760?120:150;
  const h=Math.round(Math.max(min,Math.min(bcn,vh-16-pad-2*gap-hd.offsetHeight-qh)));
  sc.style.height=h+'px';sc.dataset.fit=key;
  if(!bcSize.on){bcSize.on=1;const re=()=>bcSize();addEventListener('resize',re);addEventListener('orientationchange',()=>setTimeout(re,250));}}
function bcSettle(el){clearTimeout(el.__s);el.__s=setTimeout(()=>el.classList.remove('bc-in'),800);}   /* once they have arrived, a later redraw does not replay the entrance */
/* the terms a team on the phone is offering, in a few words */
function awTerms(tid){const A=G.away,g=userGM(),tm=(A&&A.terms&&A.terms[tid])||jobTerms(A&&A.rz!=null?A.rz:gmResume(g||{yrs:[],ovr:70,age:40}),tid,'open',seeded(tid*53+G.year));if(A){(A.terms=A.terms||{})[tid]=tm;}
  return `${tm.yrs}-year offer${tm.gy?`, ${tm.gy} guaranteed`:''}`;}
function renderAway(){
  $('top').hidden=true;$('tabs').hidden=true;document.body.classList.remove('hastop');
  const A=G.away||(G.away={y0:G.year,from:null,stage:'beach',calls:[],i:0,offers:[],hold:[],vac:{}}),g=userGM()||{id:1,f:'',l:'',age:40,yrs:[]};if(A.y0==null)A.y0=G.year;const out=G.year-A.y0;
  const ringing=A.stage==='beach'&&A.i<A.calls.length,sim=A.stage==='sim',N=G.teams.length;
  const tRow=id=>{const t=T(id),rt=teamRatings(id),rk=1+G.teams.filter(x=>teamRatings(x.id).ovr>rt.ovr).length,v=(A.vac||{})[id]||{},ex=roster(id).filter(p=>p.yrs<=0).length;
    return {t,html:`<div class="bc-facts"><div><span>Last season</span><b>${t.w}–${t.l}</b></div><div><span>Team OVR</span><b>${Math.round(rt.ovr)}<small> #${rk} of ${N}</small></b></div><div><span>Cap room</span><b>${money(capRoom(id))}</b></div><div><span>Deals expiring</span><b>${ex}</b></div></div>`,v};};
  let body;
  if(A.stage==='fired'){const t=T(A.from);
    if(A.why==='exp'||A.why==='walk')body=`<div class="card bc-card"><div class="eyebrow">${G.year} offseason</div><h2>${A.why==='walk'?'You walked away':'Your contract is up'}</h2>
      <p class="muted">${A.why==='walk'?`You turned down every offer on the table after ${nWord(Math.max(1,A.ten))} season${A.ten===1?'':'s'} in ${t.city}.`:`After ${nWord(Math.max(1,A.ten))} season${A.ten===1?'':'s'} and ${aOf(A.rec)} ${A.rec} finish, ${t.city} ownership chose not to bring you back, and no other team called.`} You went ${A.tot} there${A.gb?`, with ${nWord(A.gb)} ${CUP} title${A.gb===1?'':'s'}`:A.po?`, with ${nWord(A.po)} playoff trip${A.po===1?'':'s'}`:''}.</p>
      <p class="muted">${A.why==='walk'?'The phone may ring again next offseason. It may not.':'Whether anyone calls next offseason is up to the league, and what it makes of your record.'}</p>
      <div class="btns"><button class="btn primary" data-act="awayGo">Clear out my office</button></div></div>`;
    else body=`<div class="card bc-card"><div class="eyebrow">${G.year} offseason</div><h2>The ${t.name} have let you go</h2>
      <p class="muted">After ${nWord(Math.max(1,A.ten))} season${A.ten===1?'':'s'} and ${aOf(A.rec)} ${A.rec} finish, ${t.city} ownership decided to make a change. You went ${A.tot} there${A.gb?`, with ${nWord(A.gb)} ${CUP} title${A.gb===1?'':'s'}`:A.po?`, with ${nWord(A.po)} playoff trip${A.po===1?'':'s'}`:''}.</p>
      <p class="muted">Whether another team calls is up to the league, and what it makes of your record. It may take a while.</p>
      <div class="btns"><button class="btn primary" data-act="awayGo">Clear out my office</button></div></div>`;
  }else if(A.stage==='call'&&A.cur){const c=A.cur;
    if(c.k==='spam'){const sp=SPAM[c.i%SPAM.length];
      body=`<div class="card bc-card bc-call"><div class="eyebrow">Incoming call</div><h2>${sp[0]}</h2><p class="bc-q">“${sp[1]}”</p><div class="btns"><button class="btn primary" data-act="awayHang">Hang up</button></div></div>`;}
    else{const {t,html}=tRow(c.tid),r=seeded(c.tid*31+G.year),bad=pct(t)<.4,good=pct(t)>=.56;
      const q=pickS(r,bad?[`We went ${t.w}–${t.l}. I need someone who has built a team before. Are you interested?`,`This roster needs work and I won’t pretend otherwise. I think you’re the one to fix it.`,`We’ve been losing for too long. I want you running my front office.`]
        :good?[`We’re close. I need the right person to finish the job, and your name keeps coming up.`,`This team can win now. I’d like you to be the one making the calls.`]
        :[`We’re stuck in the middle and I’m tired of it. Come run the ${t.name}.`,`I’ve watched what you did before. I’d like to talk about our general manager job.`,`We have an opening and you’re on a short list. How soon can you get here?`]);
      body=`<div class="card bc-card bc-call" style="--tc:${t.color};--tp:${teamPop(t)};--tk:${gvInk(teamPop(t))}"><div class="eyebrow">Incoming call · ${awTerms(t.id)}</div><div class="bc-tm">${badge(t,'lg')}<h2>${t.city} ${t.name}</h2></div><p class="bc-q">“${q}”</p>${html}
        <div class="btns"><button class="btn" data-act="team" data-v="${t.id}">View the roster</button><button class="btn primary${UI.cfm==='tk'+t.id?' cfm':''}" data-act="awayTake" data-v="${t.id}" style="--accent:${teamPop(t)};--accent-ink:${gvInk(teamPop(t))}">${cfmL('tk'+t.id,'Take the job')}</button></div>
        <div class="btns"><button class="btn" data-act="awayKeep">Let me think about it</button><button class="btn" data-act="awayPass" data-v="${t.id}">No, thank you</button></div></div>`;}
  }else if(sim){const pctv=awayPct(),lab={resign:'Teams are re-signing their players',fa:'Free agency opens without you',draft:'The draft comes and goes',final:'Training camps open',regular:`Week ${Math.min(G.week+1,(G.sched||[]).length||15)} of the season`,playoffs:'The playoffs are on TV',done:'Another champion is crowned'}[G.phase]||'Time passes';
    body=`<div class="card bc-card"><div class="eyebrow">A year goes by</div><h2 id="bcLab">${lab}…</h2><div class="bc-prog"><i id="bcBar" style="transform:translateX(${pctv-100}%)"></i></div><p class="muted">You watch from the beach.</p></div>`;
  }else{
    const offers=(A.offers||[]).filter(id=>A.hold.includes(id)).map(id=>{const {t,html}=tRow(id);
      return `<div class="card bc-card bc-off" style="--tc:${t.color};--tp:${teamPop(t)};--tk:${gvInk(teamPop(t))}"><div class="eyebrow">Offer on the table · ${awTerms(t.id)}</div><div class="bc-tm">${badge(t,'lg')}<h2>${t.city} ${t.name}</h2></div>${html}
        <div class="btns"><button class="btn" data-act="team" data-v="${t.id}">Roster</button><button class="btn primary${UI.cfm==='tk'+t.id?' cfm':''}" data-act="awayTake" data-v="${t.id}" style="--accent:${teamPop(t)};--accent-ink:${gvInk(teamPop(t))}">${cfmL('tk'+t.id,'Take the job')}</button><button class="btn" data-act="awayPass" data-v="${t.id}">Pass</button></div></div>`;}).join('');
    const quiet=!A.calls.length?pickS(seeded(G.year*7+3),['The phone did not ring this offseason.','No calls this year. The tide comes in, the tide goes out.','Not one call. The league has moved on, for now.']):A.i>=A.calls.length?'No more calls this offseason.':'';
    const left=A.calls.length-A.i;
    body=(ringing?`<div class="card bc-card bc-ring"><div class="eyebrow">${left>1?`${left} calls waiting`:'Incoming call'}</div><h2>Your phone is ringing</h2><div class="btns"><button class="btn primary" data-act="awayAnswer">Answer it</button></div></div>`:offers?'':`<div class="card bc-card"><p class="bc-quiet">${quiet}</p></div>`)
      +offers
      +`<div class="btns bc-wait"><button class="btn${ringing||offers?'':' primary'}${UI.cfm==='wait'?' cfm':''}" data-act="awayWait">${cfmL('wait','Wait for next year')}</button></div>${offers||ringing?'<p class="muted bc-note">Waiting lets every call and offer from this offseason go.</p>':''}`;
  }
  /* the beach keeps moving: when it is already on screen it is never rebuilt or moved (that would restart every animation);
     only the header, the cards under it and the phone are replaced */
  const oldY=+((document.querySelector('#main .bc-yr')||{}).dataset||{}).y||null;
  const subT=`${gmName(g).trim()||'You'} · Age ${g.age} · ${A.stage==='fired'?'Out of a job':out<=0?'Between jobs':`${nWord(out)[0].toUpperCase()+nWord(out).slice(1)} year${out===1?'':'s'} out of the league`}`;
  const hdH=`<div class="bc-hd">${yrFlip(G.year,oldY)}<div class="bc-sub">${subT}</div></div>`,bodyH=`${body}`;
  const oldSc=document.querySelector('#main .bc-scene'),oldB=document.querySelector('#main .bc-body'),oldH=document.querySelector('#main .bc-hd');
  /* what the cards are showing, apart from a button's confirm state: when it changes the old cards leave and the new ones arrive */
  const bKey=[A.stage,A.cur?A.cur.k+':'+(A.cur.tid??A.cur.i):'',A.i,(A.offers||[]).join('.'),(A.hold||[]).join('.'),A.calls.length].join('|');
  if(oldSc&&oldB&&oldH&&oldSc.dataset.g===String(g.id)){if(oldY!==G.year)oldH.outerHTML=hdH;else{const sb=oldH.querySelector('.bc-sub');if(sb&&sb.textContent!==subT)sb.textContent=subT;}bcSwap(oldB,bodyH,bKey);
    if(oldSc.dataset.r!==String(ringing?1:0)){const t=document.createElement('div');t.innerHTML=beachSVG(g,ringing);const a=oldSc.querySelector('.bc-ph'),b=t.querySelector('.bc-ph');if(a&&b)a.replaceWith(b);oldSc.dataset.r=ringing?1:0;}}
  else $('main').innerHTML=`<div class="wrap bc">${hdH}
    <div class="bc-scene" data-g="${g.id}" data-r="${ringing?1:0}">${beachSVG(g,ringing)}</div>
    <div class="bc-body bc-in" data-k="${bKey}">${bodyH}</div></div>`;
  {const nb=document.querySelector('#main .bc-body');if(nb&&!nb.__html){nb.__html=bodyH;bcSettle(nb);}}
  try{bcSize();}catch(e){softErr('bcSize',e);}
  {const w=document.querySelector('#main .bc');if(w)w.classList.toggle('bc-many',!sim&&A.stage==='beach'&&(A.offers||[]).filter(id=>A.hold.includes(id)).length>=2);}
  renderSheet();
  {const w=document.getElementById('welc');if(w)w.remove();}
}

/* ---------- Job offers: your contract is up, and teams make their case ---------- */
function renderJobs(){
  $('top').hidden=true;$('tabs').hidden=true;document.body.classList.remove('hastop');
  const J=G.jobs,g=userGM();if(!J||!g){G.jobs=null;render();return;}
  const from=T(J.from),cr=gmRecord(g),[tl,tc]=JOB_TIER[J.tr],outs=J.offers.filter(o=>o.kind!=='stay'),stay=J.offers.find(o=>o.kind==='stay');
  const tc0=t=>`--tc:${t.color};--tp:${teamPop(t)};--tk:${gvInk(teamPop(t))}`;
  const pick1=tid=>{const ord=draftOrd(),f=(G.picks||[]).filter(p=>p.y===G.year&&p.rd===1&&p.own===tid).map(p=>ord.indexOf(p.orig)+1).filter(x=>x>0).sort((a,b)=>a-b);return f[0]||null;};
  const rank=tid=>1+G.teams.filter(x=>teamRatings(x.id).ovr>teamRatings(tid).ovr).length;
  const terms=o=>`<span class="jo-tm"><span><b>${o.yrs}</b>${o.yrs===1?'year':'years'}</span><span class="${o.gy?'g':'z'}"><b>${o.gy}</b>guaranteed</span></span>`;
  const V=UI.jobView!=null?J.offers.find(o=>o.tid===UI.jobView):null;
  let body;
  if(V){const t=T(V.tid),own=teamOwner(V.tid),end=G.year+V.yrs-1,gEnd=G.year+V.gy-1,pk=pick1(V.tid),gm0=V.kind==='poach'?gmById(V.gm):null;
    body=`<button class="jp-back" data-act="jobView" data-v="" style="${tc0(t)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>All offers</button>
    <section class="jp-hero" style="${tc0(t)}"><span class="jp-lg">${logoSVG(t)}</span><div class="jp-ht"><span class="eyebrow">${V.kind==='stay'?'Your team wants you back':V.kind==='poach'?'A confidential offer':'An offer from'}</span><h1>${t.city} ${t.name}</h1><span class="jp-eff e${V.eff}">${JOB_EFF[V.eff]}</span></div></section>
    <div class="jp-terms"><div><span class="eyebrow">Contract</span><b>${plz(V.yrs,'season')}</b><small>${V.yrs===1?`The ${G.year} season`:`${G.year} through ${end}`}</small></div><div class="${V.gy?'on':''}"><span class="eyebrow">Guaranteed</span><b>${V.gy?plz(V.gy,'season'):'None'}</b><small>${V.gy?`No one can let you go before the end of ${gEnd}`:'Ownership can make a change after any season'}</small></div></div>
    <article class="card jp-let" style="${tc0(t)}"><div class="jp-from"><span class="eyebrow">From the desk of</span><b>${own.f} ${own.l}</b><small>${own.ti}, ${t.city} ${t.name}</small></div>
      <p class="jp-open">“${V.open}”</p>
      <ol class="jp-rs">${(V.reasons||[]).map(x=>`<li><b>${x.h}</b><span>${x.t}</span></li>`).join('')}</ol>
      <p class="jp-close">${V.close}</p><div class="jp-sig">${own.f} ${own.l}</div></article>
    <div class="card jp-facts"><div class="bc-facts"><div><span>Last season</span><b>${t.w}–${t.l}</b></div><div><span>Team OVR</span><b>${Math.round(teamRatings(V.tid).ovr)}<small> #${rank(V.tid)} of ${G.teams.length}</small></b></div><div><span>Cap room</span><b>${money(capRoom(V.tid))}</b></div><div><span>First pick</span><b>${pk?`No. ${pk}`:'None'}</b></div></div>${gm0?`<p class="muted jp-note">${gmName(gm0)} runs the ${t.name}' front office today. Sign, and he is let go.</p>`:''}</div>
    <div class="btns jp-go"><button class="btn" data-act="team" data-v="${t.id}">View the roster</button><button class="btn primary${UI.cfm==='js'+t.id?' cfm':''}" data-act="jobSign" data-v="${t.id}" style="--accent:${teamPop(t)};--accent-ink:${gvInk(teamPop(t))}">${cfmL('js'+t.id,V.kind==='stay'?'Sign the extension':'Take the job')}</button></div>`;}
  else{const card=o=>{const t=T(o.tid),pk=pick1(o.tid);
      return `<button class="card jo-card" data-act="jobView" data-v="${t.id}" style="${tc0(t)}"><span class="jo-ct"><span class="jo-lg">${logoSVG(t)}</span><span class="jo-nm"><span class="eyebrow">${o.kind==='stay'?'Your current team':o.kind==='poach'?'Would replace their GM':o.vac&&o.vac.why==='ret'?'GM retired':'Open job'}</span><b>${t.city} ${t.name}</b><small>${t.w}–${t.l} last season · OVR #${rank(t.id)}${pk?` · Pick No. ${pk}`:''}</small></span></span>
        ${o.reasons&&o.reasons.length?`<span class="jo-rd">${o.reasons.slice(0,3).map(x=>`<i>${x.h}</i>`).join('')}</span>`:''}
        <span class="jo-cf">${terms(o)}<span class="jp-eff e${o.eff}">${JOB_EFF[o.eff]}</span></span></button>`;};
    const n=outs.length,N1=x=>nWord(x)[0].toUpperCase()+nWord(x).slice(1);
    body=`<header class="jo-hd"><span class="eyebrow">${G.year} offseason</span><h1>Job offers</h1><p>Your contract with the ${from.city} ${from.name} is up. ${n?`${N1(n)} other team${n===1?' wants':'s want'} to talk.`:'No other team called.'}</p></header>
    <section class="card jo-me"><span class="jo-fc">${faceSVG(gmFaceObj(g))}</span><div><span class="eyebrow">How the league sees you</span><b class="${tc}">${tl}</b><small>${cr.w}–${cr.l} in ${plz(cr.n,'season')} · ${plz(cr.po,'playoff trip')}${cr.gb?` · ${plz(cr.gb,'title')}`:''}</small></div></section>
    ${stay?`<div class="jo-sec"><span class="eyebrow">Stay</span></div>${card(stay)}`:`<div class="card jo-no" style="${tc0(from)}"><span class="jo-lg">${logoSVG(from)}</span><div><span class="eyebrow">${from.city} ownership</span><b>The ${from.name} are moving on</b><small>${pickS(seeded(G.year*3+J.from),['They thanked you for your work and wished you well.','They want to go in a different direction.','The owner decided it was time for a new voice.'])}</small></div></div>`}
    ${n?`<div class="jo-sec"><span class="eyebrow">${n===1?'One team wants you':`${N1(n)} teams want you`}</span></div>${outs.map(card).join('')}`:''}
    <button class="btn jo-walk${UI.cfm==='jw'?' cfm':''}" data-act="jobWalk">${cfmL('jw','Turn down every offer')}</button><p class="muted jo-note">Turning everything down leaves you out of work, waiting for the phone to ring.</p>`;}
  /* moving between the list and a pitch slides the page the way you are going; coming back lands on the card you opened */
  const was=UI._joV,key=V?'v'+V.tid:'list',moved=UI._joK!==key;UI._joK=key;
  setHTML($('main'),`<div class="wrap jo${V?' jp':''}">${body}</div>`);
  if(moved){const w=document.querySelector('#main .jo');if(w&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){w.classList.add(V?'jo-in-r':was!=null?'jo-in-l':'jo-in');}
    if(!V&&was!=null){const c=document.querySelector(`.jo-card[data-v="${was}"]`);if(c)window.scrollTo(0,Math.max(0,c.getBoundingClientRect().top+window.scrollY-90));}}
  UI._joV=V?V.tid:null;
  {const w=document.getElementById('welc');if(w)w.remove();}
  renderSheet();renderLottery();
}

/* ---------- home ---------- */
function offseasonStories(){
  flushOff();const cur=offPh();let mk=null;if(cur==='resign')try{mk=ensureMock();}catch(e){console.error(e);}
  if(cur==='fa')try{mk=ensureFaBoard();}catch(e){console.error(e);}
  const dnTx=x=>{if(cur!=='final')return false;if(x.k==='dtrade'||x.k==='draft')return true;if(x.tx!=null){const t=(G.tx||[]).find(z=>z.id===x.tx);return !!(t&&t.ph==='draft'&&t.y===G.year);}return false;};
  if(cur==='final')mk=(G.offNews||[]).filter(x=>x.k==='draftgrades'&&x.y===G.year).slice(-1)[0]||null;
  if(cur==='fares'){mk=(G.offNews||[]).filter(x=>x.k==='farecap'&&x.y===G.year).slice(-1)[0]||null;if(!mk)try{mk=faRecapStory();if(mk){mk.ph='fares';(G.offNews=G.offNews||[]).push(mk);}}catch(e){console.error(e);}}   /* the recap leads the free agency results, even on a save that got here first */
  const L=(G.offNews||[]).filter(x=>stPh(x)===cur&&x!==mk&&!dnTx(x)).slice(-12).reverse();if(mk)L.unshift(mk);if(!L.length&&!(G.offQuick||[]).length)return '';
  const PRIO={champ:5,awards:4,draftgrades:4};
  const lead=mk||L.find(x=>PRIO[x.k]&&x.y===G.year)||L.slice(0,4).sort((a,b)=>b.s-a.s)[0],rest=L.filter(x=>x!==lead).slice(0,7);
  return newsFeed(lead?[lead,...rest]:rest,(G.offQuick||[]).slice(0,6),`${G.year} offseason`);
}
function homeTabs(){
  const ht=UI.homeTab==='games'?'games':'news',r=(G.recaps||[]).filter(x=>/^Week /.test(x.label)).slice(-1)[0];
  let b;
  if(ht==='news')b=(G.phase==='regular'&&G.week===0?(()=>{try{return newsFeed([(()=>{try{return gotwW1();}catch(e){console.error(e);return null;}})(),ppiStory()].filter(Boolean),[],'Week 1 preview',coverCard());}catch(e){return '';}})():r&&(r.stories.length||(r.quick||[]).length)?newsFeed(r.stories,r.quick,r.label):'<div class="card"><div class="empty">The first stories of the season arrive after Week 1.</div></div>');
  else b=weekGames();
  return `<div class="seg">${[['news','News'],['games','Games']].map(([k,l])=>`<button class="${ht===k?'on':''}" data-act="homeTab" data-v="${k}">${l}</button>`).join('')}</div>`+b;
}
/* this week's slate: every matchup with records, the line and the weather. Tap one for the odds and the matchup */
function weekGames(){
  const wk=G.sched[G.week]||[];if(G.phase!=='regular'||!wk.length)return `<div class="card"><div class="empty">No games left this regular season.</div></div>`;
  /* order: your game, then your division's games, then the Game of the Week, then everyone else */
  const me=T(G.user),inDiv=tid=>{const t=T(tid);return t.conf===me.conf&&t.div===me.div;},mine=g=>g.h===G.user||g.a===G.user,div=g=>!mine(g)&&(inDiv(g.h)||inDiv(g.a)),rank=g=>mine(g)?0:div(g)?1:isGotw(g)?2:3,L=wk.slice().sort((x,y)=>rank(x)-rank(y));
  const dvG=g=>{const h=T(g.h),a=T(g.a);return h.conf===a.conf&&h.div===a.div;};   /* (the division tag marks a game between two division rivals, yours included) */
  const row=g=>{let ln='';try{const b=bookOf(g),fav=T(b.sp>=0?g.h:g.a);ln=`${fav.abbr} −${Math.abs(b.sp)} · O/U ${b.tot}`;}catch(e){softErr('bookOf',e);}
    let wx='';try{wx=wxTag(wxOf(g),'wx-sm');}catch(e){softErr('wxTag',e);}
    const line=tid=>{const t=T(tid);return `<div class="t">${badge(t,'sm')}${t.city} ${t.name}</div><div class="s wg-rec">${t.w}–${t.l}</div>`;};
    return `<button class="bkg wg" data-act="book" data-v="${g.id}">${mine(g)||dvG(g)||isGotw(g)?`<span class="wg-tags">${mine(g)?`<span class="wg-me-tag" style="${tagStyle(me)}">Your game</span>`:''}${dvG(g)?dvTag(T(g.h)):''}${isGotw(g)?`<span class="mu3-gw">${gwIc('star')}<em>GOTW</em></span>`:''}</span>`:''}${line(g.a)}${line(g.h)}<div class="wg-ln"><span>${ln}</span>${wx}</div></button>`;};
  return `<div class="card"><div class="board-grid">${L.map(row).join('')}</div></div>`;
}
function lastResultCard(){
  if(!G.lastGame)return '';const g=allGames().find(x=>x.id===G.lastGame);if(!g||!g.played)return '';
  const home=g.h===G.user,us=home?g.hs:g.as,them=home?g.as:g.hs,o=T(home?g.a:g.h),w=us>them;
  return `<div class="card"><button class="result" data-act="game" data-v="${g.id}"><span class="wl ${w?'win':'loss'}">${w?'W':'L'}</span>${badge(o,'sm')}<div style="flex:1;min-width:0"><div class="eyebrow">Last game${g.ot?' · OT':''}</div><div>${home?'vs':'at'} ${o.city} ${o.name}</div></div><span class="sc">${us}–${them}</span></button></div>`;
}

/* a bubble in the user's team color (the second color when the main one is too dark to read) */
const tagStyle=t=>{const c=lumOf(t.color)<.11?t.c2:t.color;return `background:${c};color:${lumOf(c)>.42?'#10141A':'#FFFFFF'}`;};
/* a division game's tag: the division's name, red (AGC) or blue (NGC), sparkling */
const dvTag=t=>`<span class="dv-tag ${t.conf?'dv-n':'dv-a'}"><i class="dv-fx" aria-hidden="true">${'<b></b>'.repeat(5)}</i><em>${divName(t)}</em></span>`;
function muCard(g,eb,btns){
  const t=T(G.user),home=g.h===G.user,o=T(home?g.a:g.h),ur=teamRatings(G.user),or=teamRatings(o.id),po=G.phase==='playoffs',prm=po?null:Object.fromEntries(powerRank().map((x,i)=>[x.id,i+1]));
  const sub=x=>po?`${x.w}–${x.l} · ${ordn(seedNo(x.id))} seed`:`${x.w}–${x.l} · #${prm[x.id]} power`;
  const gotw=!po&&(()=>{try{const w=G.sched.findIndex(L=>L.some(x=>x.id===g.id))+1;return w>0&&gotwOf(w)===g.id;}catch(e){return false;}})();
  const dv=o.conf===t.conf&&o.div===t.div;
  /* team ratings under each side, colored on the same red-to-green scale as everywhere else */
  const rt=r=>`<span class="mu3-rt">${[['OVR',r.ovr],['OFF',r.off],['DEF',r.def]].map(([l,v])=>`<span class="mq${tierT(Math.round(v))}"><em>${l}</em><b>${Math.round(v)}</b></span>`).join('')}</span>`;
  const side=(x,r)=>`<span class="mu3-lg">${logoSVG(x)}</span><span class="mu3-nm">${cn(x)}</span><span class="mu3-sb">${sub(x)}</span>${rt(r)}`;
  return `<div class="card hero mu3" style="--ca:${teamPop(t)}">
    <div class="mu3-hd"><span class="mu3-pa"></span><span class="mu3-pb"></span>
      <div class="mu3-top"><span class="mu3-eb">${eb}</span>${G.phase==='regular'&&G.week===DEADLINE-1?`<button class="dl-tag" data-act="deadlineGo">Trade deadline</button>`:''}<button class="odds-btn" data-act="book" data-v="${g.id}">See the odds ›</button></div>
      <div class="mu3-row"><div class="mu3-s">${side(t,ur)}</div>
      <div class="mu3-mid"><span class="mu3-up">${(()=>{try{return wxTag(wxOf(g));}catch(e){return '';}})()}${gotw?`<span class="mu3-gw">${gwIc('star')}<em>GOTW</em></span>`:''}${dv?dvTag(t):''}</span><span class="mu3-vs">${home?'VS':'AT'}</span><span class="mu3-dn"></span></div>
      <button class="mu3-s" data-act="team" data-v="${o.id}">${side(o,or)}</button></div>
    </div>
    ${issueHTML(rosterIssue(false))}
    ${btns}</div>`;
}
function renderHome(){
  const t=T(G.user);let h='';
  if(G.phase==='regular'){
    const g=userGame(G.sched[G.week]);
    h+=muCard(g,`Week ${G.week+1} of ${G.sched.length}`,`<div class="btns"><button class="btn primary" data-act="watch" style="flex-basis:100%">Watch game live</button><button class="btn" data-act="play">Quick sim</button><button class="btn" data-act="simReg">Sim to playoffs</button></div>`);
    h+=lastResultCard()+homeTabs();
  }else if(G.phase==='playoffs'||G.phase==='done'){
    const P=G.po,alive=G.phase==='playoffs'&&P.rounds[P.round].some(g=>g.h===G.user||g.a===G.user);
    if(G.phase==='done'){const me=G.champ===G.user;
      const lr=P.rounds.findIndex(r=>r.some(g=>g.played&&g.l===G.user)),how=me?'':lr>=0?` · Lost in the ${RNAMES[lr]===CUP?CUP:RNAMES[lr].toLowerCase().replace('conference championships','conference championship')}`:P.seeds.flat().includes(G.user)?'':' · Missed the playoffs';
      h+=`<div class="card hero po-hero"><div class="poh"><div><span class="eyebrow">${me?`${G.year} ${CUP}`:`${G.year} season complete`}</span><h2 style="margin-top:6px">${me?`You won the ${CUP}`:'Season over'}</h2>
      <p class="muted" style="margin:8px 0 0">Finished ${t.w}–${t.l}${how}</p></div></div>
      <div class="btns"><button class="btn primary big" data-act="startOff" style="flex-basis:100%">Start the offseason</button></div></div>`;}
    else if(!awardsPending()&&P.round<3){if(alive)h+=muCard(P.rounds[P.round].find(g=>g.h===G.user||g.a===G.user),`${G.year} ${RNAMES[P.round].replace(/ round$/,'').replace('Conference championships','Conference championship')}`,`<div class="btns"><button class="btn primary" data-act="watchRound" style="flex-basis:100%">Watch game live</button><button class="btn" data-act="playRound">Quick sim</button></div>`);}
    else h+=`<div class="card ${P.round===3&&!awardsPending()&&!asgDone()?'':'hero '}po-hero${awardsPending()?' po-aw':P.round===3&&asgDone()?' po-gb':''}"${!awardsPending()&&P.round===3&&asgDone()&&P.rounds[3][0]?(()=>{const g=P.rounds[3][0],x=[T(g.a),T(g.h)],af=x.find(t=>t.conf===0)||x[0],nf=x.find(t=>t!==af);return ` style="--gl:${af.color};--gr:${nf.color}"`;})():''}><div class="poh"><div><span class="eyebrow">${G.year} postseason</span><h2 style="margin-top:6px${P.round===3&&!asgDone()&&!awardsPending()?';white-space:nowrap':''}">${awardsPending()?'Gridiron Honors':P.round===3&&!asgDone()?'All-Star Game':RNAMES[P.round]}</h2>
      <p class="muted" style="margin:8px 0 0">${awardsPending()?`Crowning the season's best.`:P.round===3&&!asgDone()?`The league's stars, AGC against NGC, before the ${CUP}.`:'The greatest spectacle in sport.'}</p></div>${awardsPending()?`<span class="poh-fig poh-gh">${honorsLogo()}</span>`:P.round===3?(!asgDone()?`<span class="poh-gfl poh-asg">${asgLogo()}</span>`:`<span class="poh-gbl">${bowlLogo((G.history||[]).filter(x=>x.year<G.year).length+1)}</span>`):''}</div>
      ${awardsPending()?`<div class="btns"><button class="btn primary" data-act="awOpen">Enter honors night</button><button class="btn" data-act="awSkipAll">Skip</button></div></div>`:`<div class="btns">${P.round===3&&!asgDone()?`<button class="btn primary" data-act="asgWatch" style="flex-basis:100%">Watch the game</button><button class="btn" data-act="asgRosters">View rosters</button><button class="btn" data-act="asgSim">Quick sim</button>`:P.round===3?`<button class="btn primary" data-act="watchRound">Watch the ${CUP}</button><button class="btn" data-act="playRound">Quick sim</button>`:''}</div></div>`}`;
    h+=bracketView();
    h+=poStories();
  }else if(G.phase==='resign'){
    const ot=UI.offTab==='news'?'news':'resign';
    {try{ensureMock();}catch(e){console.error(e);}
    h+=`<div class="seg">${[['resign','Re-sign'],['news','Offseason news']].map(([k,l])=>`<button class="${ot===k?'on':''}" data-act="offTab" data-v="${k}">${l}</button>`).join('')}</div>`;}
    if(ot==='news')h+=offseasonStories()||'<div class="card"><div class="empty">No offseason news yet.</div></div>';
    else{
    const exp=roster(G.user).filter(p=>p.yrs<=0).sort((a,b)=>b.ovr-a.ovr);
    h+=`<div class="card hero">${steps(0)}<h2>Expiring contracts</h2>
    <p class="muted" style="margin:0 0 12px;font-size:13px">${exp.length} decision${exp.length===1?'':'s'} left before free agency opens</p>
    <div class="list rslist">${exp.map(p=>`<div class="rsrow">${ph(p)}<button class="rsi" data-act="player" data-v="${p.id}"><div class="nm">${fname(p)} <span class="ovr ${ovrCls(p.ovr)}" style="font-size:17px">${p.ovr}</span> <span class="muted" style="font-size:13px">${p.pos}</span></div><div class="meta">Age ${p.age} · wants ${money(p.neg.d)} × ${p.neg.y} yr${p.neg.leave?' · <span class="loss">unhappy, won’t re-sign</span>':p.neg.walk?' · <span class="loss">leaning toward free agency</span>':p.neg.loyal?' · <span class="win">happy here, will take less</span>':''}${p.neg.tries?' · <span class="loss">1 offer left</span>':''}</div>${ECO.opt&&p.opt?`<div class="rs-opt">Team option · <b>${money(optPrice(p))}</b> for 1 yr</div>`:''}</button>
      <div class="rsa">${ECO.opt&&p.opt?`<button class="btn primary sm rs-ob" data-act="optEx" data-v="${p.id}" ${optPrice(p)>capRoom(G.user)?'disabled':''}>Use option</button>`:''}<button class="btn ${ECO.opt&&p.opt?'':'primary '}sm" data-act="negOpen" data-v="${p.id}" ${p.neg.leave?'disabled':''}>${p.neg.leave?'Won’t re-sign':'Negotiate'}</button><button class="btn sm" data-act="letgo" data-v="${p.id}">Let go</button></div></div>`).join('')}</div></div>`;
    }
  }else if(G.phase==='draft'){
    h+=renderDraft();
  }else if(G.phase==='fa'){
    h+=faEventHTML();
  }else if(G.phase==='final'&&G.draftRecap&&!G.draftRecap.seen&&G.draftRecap.y===G.year){
    return draftRecapView();
  }else if(G.phase==='final'){
    const n=roster(G.user).length,room=capRoom(G.user),iss=rosterIssue(true);
    h+=`<div class="card hero">${steps(3)}<h2 style="margin-bottom:12px">Final roster</h2>
    <div class="kv"><div><span>Roster</span><b class="${n>RMAX?'neg':''}">${n}/${RMAX}</b></div><div><span>Cap room</span><b class="${room<0?'neg':''}">${money(room)}</b></div><div><span>Team OVR</span><b>${Math.round(teamRatings(G.user).ovr)}</b></div></div>
    ${issueHTML(iss)}
    <div class="btns"><button class="btn primary" data-act="kickoff">Kick off the ${G.year} season</button></div></div>`;
    h+=offseasonStories();
  }
  return h;
}

function steps(i){return `<div class="steps">${['Re-sign','Free agency','Draft','Final roster'].map((s,k)=>`<div class="${k<i?'done':k===i?'on':''}">${s}</div>`).join('')}</div>`;}
const seedNo=tid=>G.po?G.po.seeds[T(tid).conf].indexOf(tid)+1:'';
