/* ---------- events ---------- */
let saveT=null,saveDue=false;
function saveFlush(){clearTimeout(saveT);saveT=null;if(!saveDue)return;if(UI.live&&UI.live.playing&&!document.hidden){saveT=setTimeout(saveFlush,3000);return;}
  /* the week's scoreboard is drawn frame by frame: hold the save until it reaches the final (and its finishing glow fades), so it never stutters mid-game.
     Leaving the app still saves at once (visibilitychange / pagehide) */
  if(sbRun&&!sbRun.closing&&!document.hidden){const n=performance.now();if(!sbRun.done)sbRun.svT=0;else if(!sbRun.svT)sbRun.svT=n;if(!sbRun.done||n-sbRun.svT<1200){saveT=setTimeout(saveFlush,250);return;}}
  saveDue=false;save();}
/* full-screen opaque overlays (live game, scoreboard, awards, cover, title celebration, lottery) hide the page under them:
   its endless loops pause while hidden and carry on from the same spot when the page shows again. One-shot animations are left alone. */
/* the playoff-preview orbit: logos pass in front of and behind the trophy. Animating z-index in CSS repaints the whole card on every frame,
   so where the Web Animations API exists the CSS animates position, size and fade only (on the GPU) and this sets each logo's z-index from
   its own animation clock, at the exact moments CSS would have changed it (same keyframes, same rounding). Without the API, the CSS does it all as before */
const ORB_Z=[[0,8],[4.17,8],[8.33,8],[12.5,7],[16.67,7],[20.83,6],[25,5],[29.17,4],[33.33,4],[37.5,3],[41.67,2],[45.83,2],[50,2],[54.17,2],[58.33,2],[62.5,3],[66.67,3],[70.83,4],[75,5],[79.17,6],[83.33,6],[87.5,7],[91.67,8],[95.83,8],[100,8]];
function orbZ(p){const P=p*100;for(let i=1;i<ORB_Z.length;i++){const a=ORB_Z[i-1],b=ORB_Z[i];if(P<=b[0]){const f=b[0]>a[0]?(P-a[0])/(b[0]-a[0]):0;return Math.floor(a[1]+(b[1]-a[1])*f+.5);}}return ORB_Z[ORB_Z.length-1][1];}
const ORB_CH=(()=>{const c=[];let z=orbZ(0);for(let i=1;i<=20000;i++){const q=orbZ(i/20000);if(q!==z){c.push(i/20000);z=q;}}return c;})();
function orbNext(p){for(const c of ORB_CH)if(c>p+1e-9)return c-p;return ORB_CH.length?1-p+ORB_CH[0]:Infinity;}
const ORB_JS=typeof document!=='undefined'&&typeof document.getAnimations==='function'&&typeof Element!=='undefined'&&typeof Element.prototype.getAnimations==='function'&&typeof KeyframeEffect!=='undefined'&&typeof KeyframeEffect.prototype.getComputedTiming==='function';
if(ORB_JS)document.documentElement.classList.add('orbjs');
let orbT=null;
function orbTick(){if(orbT&&orbT.raf!=null)cancelAnimationFrame(orbT.raf);else clearTimeout(orbT);orbT=null;if(!ORB_JS||document.hidden)return;
  try{const els=document.querySelectorAll('.orb-t');if(!els.length)return;let wait=Infinity;
    els.forEach(el=>{const a=el.getAnimations().find(x=>x.animationName==='orbitm');if(!a){if(el.style.zIndex)el.style.zIndex='';return;}
      const ct=a.effect.getComputedTiming(),p=ct.progress;if(p==null){wait=Math.min(wait,500);return;}
      const z=String(orbZ(p));if(el.style.zIndex!==z)el.style.zIndex=z;
      if(a.playState!=='running'){wait=Math.min(wait,500);return;}   /* paused (page covered): check back shortly */
      wait=Math.min(wait,orbNext(p)*ct.duration/(Math.abs(a.playbackRate)||1));});
    /* wake a little early, then make the change inside the very frame where CSS would have made it */
    if(wait<Infinity){if(wait>40)orbT=setTimeout(orbTick,wait-34);else{const h=requestAnimationFrame(orbTick);orbT={raf:h};}}}catch(e){softErr('scoreboard clock',e);}
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)orbTick();});
let bgPT=null,bgPaused=[];
function bgCovered(){const vis=id=>{const e=$(id);return !!e&&!e.hidden;};return (!!UI.live&&vis('live'))||(!!sbRun&&!sbRun.closing)||vis('aw')||vis('cov')||!!$('champ')||!!$('lot');}
function bgSync(){
  try{
    if(!bgCovered()){clearTimeout(bgPT);bgPT=null;if(bgPaused.length){const L=bgPaused;bgPaused=[];L.forEach(a=>{try{if(a.playState==='paused')a.play();}catch(e){/* harmless: no Web Animations support: nothing was paused */}});}return;}
    if(bgPT||typeof document.getAnimations!=='function')return;
    bgPT=setTimeout(()=>{bgPT=null;try{if(!bgCovered())return;const roots=['main','top','tabs'].map(id=>$(id)).filter(Boolean);
      document.getAnimations().forEach(a=>{const ef=a.effect,t=ef&&ef.target;if(!a.animationName||a.playState!=='running'||!t||!ef.getTiming||ef.getTiming().iterations!==Infinity)return;
        if(!roots.some(r=>r.contains(t)))return;a.pause();bgPaused.push(a);});}catch(e){/* harmless: no Web Animations support: nothing to pause */}},600);   /* after the overlay's fade-in, so nothing freezes while it is still see-through */
  }catch(e){/* harmless: no Web Animations support: nothing to resume */}
}
function saveSoon(){saveDue=true;clearTimeout(saveT);saveT=setTimeout(saveFlush,UI.live&&UI.live.playing?3000:400);}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&saveDue){saveDue=false;clearTimeout(saveT);try{save();}catch(e){softErr('saving when the app is hidden',e);}}});
window.addEventListener('pagehide',()=>{if(saveDue){saveDue=false;clearTimeout(saveT);try{save();}catch(e){softErr('saving when the page closes',e);}}});
/* taps that only open or flip a sheet: nothing on the page beneath changes */
const SHEET_ACTS=new Set(['asgSide','player','team','game','story','book','txOpen','gm','franchise','gameTab','boxTeam','bkTab','bkSide','ptab']);
/* taps that only move around the app: no league data changes, so there is nothing to save */
const VIEW_ACTS=new Set([...SHEET_ACTS,'noop','close','hofMore','awView','tab','homeTab','seg','teamTab','myTab','mkt','faTab','histView','recScope','hofPos','awK','chip','dtab','drTab','tview','tside','txf','offTab','scor','inactAll','prosAll','frAll','faAll','ybyAll','txAll','boardRd','admin','menuContinue']);
/* heavy taps (simulating a week, a round, a whole season): show the press first, then do the work, so the button never feels dead */
const BUSY_ACTS=new Set(['play','watch','playRound','watchRound','simToPick','kickoff','startOff','faDone','autoDraft']);
function act(a,v,k,el){
  /* Start your dynasty: the button presses in and flares, the menu lifts away, then the GM screen */
  if(a==='gmDone'&&el&&el.isConnected&&(UI.gmF||'').replace(/[<>&"]/g,'').trim()&&(UI.gmL||'').replace(/[<>&"]/g,'').trim()){if(el.__go)return;el.__go=1;el.style.animation='';el.classList.add('st-press');
    const w=el.closest('.gmx');if(w)w.classList.add('st-leave');setTimeout(()=>act('gmDone',v,k,null),520);return;}
  if(a==='menuContinue'&&el&&el.isConnected&&!(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)){if(el.__go)return;el.__go=1;el.classList.add('st-press');const sp=el.closest('.st-splash');if(sp)sp.classList.add('st-leave');
    setTimeout(()=>act('menuContinue',v,k,null),520);return;}
  if(a==='startGo'&&G.user==null&&el&&el.isConnected){if(el.__go)return;el.__go=1;el.classList.add('st-press');const sp=el.closest('.st-splash');if(sp)sp.classList.add('st-leave');
    setTimeout(()=>act('startGo',v,k,null),520);return;}
  /* an offer from the player sheet: the button presses in and gets a check, then the sheet closes by itself (taking the offer back leaves it open) */
  if(a==='faOffer'&&el&&el.isConnected&&G.phase==='fa'&&G.fae){if(el.__go)return;const id=+v,mine=()=>{const o=G.fae.offers.find(z=>z.tid===G.user&&z.pid===id);return o?o.amt+'|'+o.yrs:'';},b4=mine();
    act('faOffer',v,k,null);const now=mine();
    if(now&&now!==b4&&UI.sheet&&UI.sheet.type==='player'&&+UI.sheet.id===id){const s=UI.sheet,nb=document.querySelector(`#sheetPanel .lvb[data-k="${k}"]`);if(nb){nb.__go=1;nb.classList.add('sent');}
      setTimeout(()=>{if(UI.sheet===s)act('close');},moCalm()?150:560);}
    return;}
  if(el&&BUSY_ACTS.has(a)&&el.isConnected){if(el.__busy)return;el.__busy=1;el.classList.add('is-busy');
    let ov=null;if(a==='watch')try{const wk=G.sched&&G.sched[G.week],ug=wk&&wk.find(g=>g.h===G.user||g.a===G.user);if(ug){const A=T(ug.a),H=T(ug.h);ov=document.createElement('div');ov.className='pg-ov';ov.setAttribute('role','status');
      ov.innerHTML=`<div class="pg-c"><div class="pg-k">Week ${G.week+1} · ${H.city}</div><div class="pg-m"><span class="pg-t" style="--c:${A.color}">${A.abbr}<b></b></span><i>at</i><span class="pg-t" style="--c:${H.color}">${H.abbr}<b></b></span></div><div class="pg-l"></div><div class="pg-k">Heading to kickoff</div></div>`;document.body.appendChild(ov);}}catch(e){ov=null;}
    requestAnimationFrame(()=>setTimeout(()=>{el.__busy=0;el.classList.remove('is-busy');try{act(a,v,k,null);}finally{if(ov){const o=ov;requestAnimationFrame(()=>{o.classList.add('out');setTimeout(()=>o.remove(),320);});}}},ov?60:16));return;}
  /* sim to playoffs: one week at a time behind a progress card, so the screen never freezes and you can see the season go by */
  if(a==='simReg'&&el&&document.querySelector('.pg-ov'))return;
  if(a==='simReg'&&el&&el.isConnected&&G.phase==='regular'&&!document.querySelector('.pg-ov')){
    const N=G.sched.length,w0=G.week,me=T(G.user),ov=document.createElement('div');ov.className='pg-ov pg-sim';ov.setAttribute('role','status');
    ov.innerHTML=`<div class="pg-c"><div class="pg-k">Simulating to the playoffs</div><div class="pg-m pg-mr" style="--c:${teamPop(me)}"><span class="pg-lg">${logoSVG(me)}</span><b>${me.abbr}</b><i></i><span class="pg-rec" id="pgRec">${me.w}–${me.l}</span></div><div class="pg-bar"><i id="pgBar" style="transform:translateX(${(w0/N*100-100).toFixed(1)}%)"></i></div><div class="pg-k" id="pgWk">Week ${w0+1} of ${N}</div><div class="pg-res" id="pgRes"></div></div>`;
    document.body.appendChild(ov);let n=0;
    const done=()=>{saveSoon();render();requestAnimationFrame(()=>{ov.classList.add('out');setTimeout(()=>ov.remove(),320);});};
    const step=()=>{try{if(G.phase!=='regular'||n++>=20||playWeek()===false){done();return;}}catch(e){console.error(e);done();return;}
      const g=G.lastGame!=null?allGames().find(x=>x.id===G.lastGame):null,wk=Math.min(G.week,N);
      smoothBar($('pgBar'),wk/N*100);const rc=$('pgRec');if(rc)rc.textContent=`${me.w}–${me.l}`;
      const wl=$('pgWk');if(wl)wl.textContent=G.phase==='regular'?`Week ${wk+1} of ${N}`:'Regular season complete';
      const rs=$('pgRes');if(rs&&g&&g.played){const home=g.h===G.user,us=home?g.hs:g.as,th=home?g.as:g.hs,o=T(home?g.a:g.h);rs.innerHTML=`<span class="${us>th?'w':'l'}">${us>th?'W':'L'}</span> ${us}–${th} ${home?'vs':'at'} ${o.abbr}`;}
      setTimeout(step,G.phase==='regular'?140:500);};
    setTimeout(step,250);return;}
  /* let go: the button turns red, the card slides away and closes up, then the list re-renders */
  if(a==='letgo'&&el&&el.__acc)return;   /* a second tap while the card is leaving does nothing */
  if(a==='letgo'&&el&&el.isConnected){const row=el.closest('.rsrow');if(row){if(row.__out)return;row.__out=1;el.__acc=1;el.classList.add('is-letgo');el.textContent='Released';
    row.querySelectorAll('button').forEach(b=>{if(b!==el)b.disabled=true;});
    rsExit(row,-1,()=>{if(row.isConnected)row.remove();requestAnimationFrame(()=>act('letgo',v,k,null));});
    return;}}
  /* picking up an option: the button turns green and says Accepted, like a re-signing, then the list re-renders */
  if(a==='optEx'&&el&&el.__acc)return;
  if(a==='optEx'&&el&&el.isConnected){const p=G.players.find(x=>x.id===+v);
    if(ECO.opt&&p&&p.tid===G.user&&p.yrs<=0&&p.opt&&G.phase==='resign'&&optPrice(p)<=capRoom(G.user)){
      el.__acc=1;el.style.minWidth=el.offsetWidth+'px';el.classList.add('is-accepted');el.innerHTML=ACC_OK;
      const row=el.closest('.rsrow');if(!row){act('optEx',v,k,null);return;}row.__out=1;row.querySelectorAll('button').forEach(b=>{if(b!==el){b.disabled=true;b.classList.add('is-muted');}});
      rsExit(row,1,()=>{if(row.isConnected)row.remove();requestAnimationFrame(()=>act('optEx',v,k,null));});return;}}
  if(a==='negSubmit'&&el&&!el.isConnected){const lb=document.querySelector('button[data-act="negSubmit"]');if(lb)el=lb;}
  if(a==='negSubmit'&&((el&&el.__acc)||(UI.sheet&&UI.sheet.done)))return;
  if(a==='negSubmit'&&el&&el.isConnected&&!el.__acc&&UI.sheet&&!UI.sheet.done){
    const S=UI.sheet;negSubmit(v!=null?+v:null);const w=el.offsetWidth;el.style.minWidth=w+'px';saveSoon();
    if(S.done){el.__acc=1;el.classList.add(S.done.ok?'is-accepted':'is-declined');el.innerHTML=S.done.ok?ACC_OK:ACC_NO;
      if(S.done.ok&&el.parentElement)el.parentElement.querySelectorAll('.neg-msg').forEach(m=>{const h=m.offsetHeight;m.style.overflow='hidden';try{const an=m.animate([{opacity:1,height:h+'px',transform:'none'},{opacity:0,height:'0px',paddingTop:'0px',paddingBottom:'0px',marginBottom:'-8px',borderWidth:'0px',transform:'scale(.97)'}],{duration:420,easing:'cubic-bezier(.4,0,.2,1)',fill:'forwards'});an.onfinish=()=>m.remove();}catch(e){m.remove();}});
      el.parentElement&&el.parentElement.querySelectorAll('button[data-act="negReset"]').forEach(b=>b.classList.add('is-muted'));
      setTimeout(()=>{el.__acc=0;render();},negSettle(S));return;}
    if(S.msg&&/turned it down/.test(S.msg)){/* he said no and raised his price: show the message straight away while the button says Declined, then bring it back for one more try */
      el.__acc=1;el.classList.add('is-declined');el.innerHTML=ACC_NO;
      const host=el.parentElement,cap=$('negCap');
      if(host){host.querySelectorAll('.neg-msg').forEach(x=>x.remove());const t=document.createElement('div');t.innerHTML=negMsgHTML(S.msg,true);if(t.firstChild)host.insertBefore(t.firstChild,cap&&cap.parentElement===host?cap:el);S._msgSeen=S.msg;}
      setTimeout(()=>{if(el.isConnected){el.style.transition='background-color .32s ease,border-color .32s ease,color .32s ease';el.classList.remove('is-declined');el.innerHTML='Offer contract';}setTimeout(()=>{el.__acc=0;render();},340);},1200);return;}
    render();return;}
  if((a==='propose'||a==='offAccept')&&el&&el.__acc)return;
  if((a==='propose'||a==='offAccept')&&el&&el.isConnected&&!el.__acc){
    let ok=false;const vid=v!=null?+v:null;
    if(a==='propose'){const e=evalTrade();if(!e||e.empty)return;const t0=G.txid;if(e.ok)proposeTrade();ok=G.txid!==t0;
      if(!ok){/* they say no: the button says so, and the deal stays on the board to be reworked */
        el.__acc=1;const w=el.offsetWidth;el.style.minWidth=w+'px';el.classList.add('is-declined');el.innerHTML=ACC_NO;
        setTimeout(()=>{if(el.isConnected){el.style.transition='background-color .32s ease,border-color .32s ease,color .32s ease';el.classList.remove('is-declined');el.innerHTML='Propose trade';}setTimeout(()=>{el.__acc=0;render();},340);},1300);return;}}
    else{const S=UI.sheet,o=S&&S.type==='offers'?S.offers[vid]:null;ok=!!(o&&acceptOffer(null,o));}
    if(!ok){render();return;}
    el.__acc=1;const w=el.offsetWidth;el.style.minWidth=w+'px';el.classList.add('is-accepted');el.innerHTML=ACC_OK;
    const box=el.closest('.btns,.tb-go')||el.parentElement;if(box)box.querySelectorAll('button').forEach(b=>{if(b!==el)b.classList.add('is-muted');});
    saveSoon();
    setTimeout(()=>{if(a==='offAccept'&&UI.sheet&&UI.sheet.type==='offers'){UI.sheet=null;UI.sheetStack=[];}render();},900);
    return;}
  const liveWas=!!UI.live;
  if(G&&G.user===-1&&!UI.menu&&!AWAY_ACTS.has(a))return;   /* out of work: no league to look at, just the phone */
  if(G&&G.jobs&&G.user>=0&&!UI.menu&&!AWAY_ACTS.has(a)&&!JOB_ACTS.has(a))return;   /* Job offers: decide first */
  const id=v!=null&&v!==''?+v:null;if(UI.cfm&&a!=='faSubmit'&&a!=='autoDraft'&&a!=='awayTake'&&a!=='awayWait'&&a!=='jobSign'&&a!=='jobWalk'&&a!=='skRespec'){UI.cfm=null;clearTimeout(cfmTimer);}
  switch(a){
    case 'slotSel':slSelect(id);return;
    case 'pickTeam':if(UI.spinning)break;UI.slotWin=null;UI.slotSel=null;G.user=id;try{hireUserGM(id);careerMigrate();}catch(e){softErr('hireUserGM',e);}G.news=[];addNews(`Hired as general manager of the ${T(id).city} ${T(id).name}.`);UI.tab='home';UI.welcome=true;UI.startGo=false;break;
    case 'startGo':if(G.user!=null){UI.confirmFresh=true;break;}UI.startGo=true;break;
    case 'freshNo':UI.confirmFresh=false;break;
    case 'freshYes':{UI.confirmFresh=false;zGen++;SAVE_Z=false;zDirty=false;try{localStorage.removeItem(KEY);}catch(e){/* harmless: storage blocked (private browsing): there is no save to remove */}clearTimers();Object.assign(UI,{trade:{tid:null,mine:[],theirs:[],mineP:[],theirsP:[]},offCache:{},offMemo:[],sheet:null,sheetStack:[],tab:'home',live:null,awOpen:false,menu:false,startGo:true,gmDone:false,jobPool:null,jobView:null,slotWin:null,slotSel:null,lotShow:null,coverOpen:false,welcome:false,poAnim:null,poMoment:null,poFresh:false});generateLeague();window.scrollTo(0,0);break;}
    case 'toMenu':save();clearTimers();Object.assign(UI,{sheet:null,sheetStack:[],live:null,awOpen:false,coverOpen:false,lotShow:null,dLive:false,menu:true,startGo:false,confirmFresh:false,welcome:false});window.scrollTo(0,0);break;
    case 'menuContinue':UI.menu=false;UI.tab='home';window.scrollTo(0,0);break;
    case 'randTeam':randTeam();return;
    case 'welcomeClose':UI.welcome=false;break;
    case 'jobView':UI.jobView=id;UI.cfm=null;window.scrollTo(0,0);break;
    case 'jobSign':{if(!G.jobs||!armed('js'+id))break;const k=jobsSign(id);if(!k)break;UI.jobView=null;UI._joK=null;UI._joV=null;UI.welcome=k==='stay'?'ext':true;UI.sheet=null;UI.sheetStack=[];try{ensureMock();}catch(e){console.error(e);}afterResign();window.scrollTo(0,0);break;}
    case 'jobWalk':{if(!G.jobs||!armed('jw'))break;jobsWalk();UI.jobView=null;UI._joK=null;UI._joV=null;UI.sheet=null;UI.sheetStack=[];UI.tab='home';window.scrollTo(0,0);break;}
    case 'champRaise':champBurst();return;
    case 'champClose':(G.celeb||(G.celeb={}))[G.year]=1;save();{const c=$('champ');if(c)c.remove();}window.scrollTo(0,0);break;
    case 'tab':if(v===UI.tab&&!UI.sheet){try{window.scrollTo({top:0,behavior:'smooth'});document.body.scrollTo({top:0,behavior:'smooth'});}catch(e){/* harmless: smooth scrolling is cosmetic */}return;}   /* already here: no redraw, so the story carousel keeps its place */
      UI.tab=v;UI.sheet=null;UI.sheetStack=[];window.scrollTo(0,0);break;
    case 'play':if(playWeek()){UI.homeTab='news';sbOpen(G.sched[G.week-1],`Week ${G.week}`);}break;
    case 'watch':if(playWeek()){UI.homeTab='news';const wk=G.sched[G.week-1],tt=`Week ${G.week}`;openLive(G.lastGame);if(UI.live)UI.live.sb={games:wk,ttl:tt};else sbOpen(wk,tt);}break;
    case 'watchRound':{if(G.phase!=='playoffs'||!G.po||!G.po.rounds[G.po.round])break;   /* a second tap after the round already played */
      if(awardsPending())break;if(poBlocked())break;const r=G.po.rounds[G.po.round],ug=r.find(g=>g.h===G.user||g.a===G.user)||(G.po.round===3?r[0]:null);const tt=RNAMES[G.po.round];playRound();if(ug)openLive(ug.id);if(ug&&UI.live)UI.live.sb={games:r,ttl:tt};else sbOpen(r,tt);break;}
    case 'asgWatch':{if(G.phase!=='playoffs'||!G.po||G.po.round!==3)break;const g=asgPlay();if(g){asgAfter();openLive(g.id);}}break;
    case 'asgSim':{if(G.phase!=='playoffs'||!G.po||G.po.round!==3)break;const g=asgPlay();if(g){asgAfter();sbOpen([g],'All-Star Game');}}break;
    case 'asgRosters':openSheet({type:'asg'});break;
    case 'asgSide':UI.asgSide=+v;break;
    case 'histView':UI.histView=v;break;
    case 'stConf':UI.stConf=+v;break;
    case 'coverOpen':{const c=pickCover();if(c){c.seen=true;UI.coverOpen=true;UI.coverYear=G.year;}break;}
    case 'coverClose':UI.coverOpen=false;document.body.style.overflow='';break;
    case 'coverYear':UI.coverOpen=true;UI.coverYear=id;break;
    case 'inact':UI.inact=v;break;
    case 'myTab':UI.myTab=v;break;
    case 'relV':UI.relV=v;break;
    case 'homeTab':UI.homeTab=v;break;
    case 'fixRoster':UI.sheet=null;UI.sheetStack=[];if(v){UI.tab='market';UI.market='fa';UI.faPos=v;}else{UI.tab='team';UI.myTab='team';}window.scrollTo(0,0);break;
    case 'gameTab':if(UI.sheet)UI.sheet.gt=v;break;
    case 'faTab':UI.faTab=v;break;
    case 'dtab':UI.dtab=v;break;
    case 'nextPick':nextPickAct();break;
    case 'draftRecapDone':if(G.draftRecap)G.draftRecap.seen=true;window.scrollTo(0,0);break;
    case 'tside':UI.tside=v;break;
    case 'inactAll':UI.inactAll=!UI.inactAll;break;
    case 'boardRd':UI.boardRd=+v;break;
    case 'prosAll':UI.prosAll=!UI.prosAll;break;
    case 'ptab':if(UI.sheet)UI.sheet.pt=v;break;
    case 'awView':UI.awView=v;break;
    case 'awK':UI.awK=v;break;
    case 'hofPos':UI.hofPos=v;break;
    case 'hofMore':UI.hofMore=true;break;
    case 'awOpen':{if(!awardsPending())break;const A=G.awards[G.year];if(A&&!A.shuffled){A.list.forEach(x=>shuffle(x.c));A.shuffled=true;}UI.awOpen=true;UI.awI=0;UI.awRev=false;break;}
    case 'awReveal':if(UI.awOpen&&G.awards[G.year])runSpotlight();return;
    case 'awNext':clearAwTimers();UI.awI=(UI.awI||0)+1;UI.awRev=false;break;
    case 'awSkip':clearAwTimers();if(G.awards[G.year]){G.awards[G.year].list.forEach(a=>{awBonus(a,'nom');awBonus(a,'win');});UI.awI=G.awards[G.year].list.length;UI.awRev=false;}break;
    case 'awSkipAll':clearAwTimers();if(awardsPending()){finishAwards();}break;
    case 'hofOpen':UI.hofI=0;UI.hofRev=false;break;
    case 'hofUnveil':UI.hofRev=true;break;
    case 'hofNext':if((UI.hofI||0)+1<hofClass(G.year).length){UI.hofI++;UI.hofRev=false;break;}UI.hofI=null;UI.hofRev=false;finishAwards();UI.awOpen=false;document.body.style.overflow='';window.scrollTo(0,0);break;
    case 'awFinish':clearAwTimers();finishAwards();UI.awOpen=false;document.body.style.overflow='';window.scrollTo(0,0);break;
    case 'mkt':UI.market=v;break;
    case 'franchise':openSheet({type:'franchise',id});break;
    case 'gm':openSheet({type:'gm',id});break;
    case 'skills':if(userGM())openSheet({type:'skills'});break;
    case 'skBuy':{const g=userGM();if(g&&v&&skBuy(g,v))save();break;}
    case 'skRespec':{const g=userGM();if(g&&armed('skr')&&skRespec(g))save();break;}
    case 'offTab':UI.offTab=v;break;
    case 'gmSet':{UI._gmPop=1;const n={si:SKIN.length,hc:HAIRC.length,su:GM_SUITS.length}[k];if(n)UI.gmLook[k]=clamp(+v|0,0,n-1);break;}
    case 'gmRand':{UI._gmPop=1;const L=UI.gmLook,q=n=>Math.floor(Math.random()*n);L.si=q(SKIN.length);L.hair=q(GM_HAIRS);L.hc=q(HAIRC.length);L.beard=GM_BEARDS[q(GM_BEARDS.length)][0];L.su=q(GM_SUITS.length);UI.gmAge=32+q(22);break;}
    case 'gmLook':{const d=+v;UI._gmPop=k!=='age';if(k==='age'){UI.gmAge=clamp((UI.gmAge||38)+d,30,62);break;}if(k==='beard'){const N=GM_BEARDS.length,j=Math.max(0,GM_BEARDS.findIndex(b=>b[0]===UI.gmLook.beard));UI.gmLook.beard=GM_BEARDS[((j+d)%N+N)%N][0];break;}
      const n={si:SKIN.length,hair:GM_HAIRS,hc:HAIRC.length,su:GM_SUITS.length}[k];UI.gmLook[k]=((UI.gmLook[k]+d)%n+n)%n;break;}
    case 'gmDone':{const f=(UI.gmF||'').replace(/[<>&"]/g,'').trim(),l=(UI.gmL||'').replace(/[<>&"]/g,'').trim();if(!f||!l){warn('Give your GM a first and last name.');break;}UI.gmF=f;UI.gmL=l;UI.gmDone=true;UI.jobPool=null;UI.slotWin=null;window.scrollTo(0,0);break;}
    case 'admin':openSheet({type:'admin'});break;
    case 'exportSave':exportSave();break;
    case 'importSave':{const f=document.getElementById('importFile');if(f){f.value='';f.click();}return;}
    case 'story':openSheet({type:'story',id});break;
    case 'scor':openSheet({type:'scor',k});break;
    case 'frAll':if(UI.sheet)UI.sheet.all=!UI.sheet.all;break;
    case 'ybyAll':if(UI.sheet)UI.sheet.all=true;break;
    case 'recScope':UI.recScope=v;break;
    case 'boxTeam':if(UI.sheet)UI.sheet.team=id;break;
    case 'replay':if(!canReplay(gameById(id)))break;if(sbRun){UI.sheet=null;UI.sheetStack=[];sbClose();}openLive(id);break;
    case 'liveSpeed':{if(!UI.live)break;const old=UI.live.speed;UI.live.speed=UI.liveSpeed=+v;if(old!==UI.live.speed)liveRespeed(old);break;}
    case 'liveReplay':{const L0=UI.live;if(!L0)break;clearTimeout(liveTimer);const sp=L0.speed;openLive(L0.gid);if(UI.live){UI.live.speed=sp;if(L0.sb)UI.live.sb=L0.sb;}break;}
    case 'livePause':{if(!UI.live)break;const g0=liveGame();if(!UI.live.playing&&g0&&g0.neutral&&UI.live.idx===0&&!UI.live.fly){UI.live.fly=1;UI.live.playing=true;setTimeout(flyover,30);schedLive(3300);break;}}UI.live.playing=!UI.live.playing;if(UI.live.playing)schedLive(250);else clearTimeout(liveTimer);break;
    case 'liveSkip':{const g=UI.live&&liveGame();if(!g)break;UI.live.idx=g.plays.length;UI.live.playing=false;UI.live.ph=null;UI.live.sum=null;clearTimeout(liveTimer);break;}
    case 'liveClose':{const L=UI.live,lg=L&&L.sb?liveGame():null,seen=lg&&lg.plays&&L.idx>=lg.plays.length;UI.live=null;clearTimeout(liveTimer);window.scrollTo(0,0);if(L&&L.sb)sbOpen(L.sb.games,L.sb.ttl,seen?lg.id:null);break;}
    case 'liveTab':if(!UI.live)break;UI.live.tab=['pbp','teams','players'].includes(v)?v:'pbp';$('lvBody')&&($('lvBody').scrollTop=0);break;
    case 'liveTeam':if(!UI.live)break;UI.live.team=+v;break;
    case 'simReg':{let n=0;while(G.phase==='regular'&&n++<20){if(playWeek()===false)break;}break;}
    case 'playRound':{if(G.phase!=='playoffs'||!G.po||!G.po.rounds[G.po.round]||awardsPending())break;if(poBlocked())break;const r=G.po.rounds[G.po.round],tt=RNAMES[G.po.round];playRound();sbOpen(r,tt);break;}
    case 'lotGo':{const el=$('lot');if(el)lotRun(el);}return;
    case 'lotSkip':{const el=$('lot');if(el)lotFinal(el,false);}return;
    case 'lotDone':UI.lotShow=null;{const el=$('lot');if(el){lotStop(el);el.remove();}}break;
    case 'startOff':if(G.phase!=='done')break;UI.poAnim=null;UI.poMoment=null;UI.poFresh=false;startOffseason();if(G.lot&&G.lot.y===G.year)UI.lotShow={y:G.year};if(G.user<0){UI.sheet=null;UI.sheetStack=[];UI.tab='home';window.scrollTo(0,0);break;}try{ensureMock();}catch(e){console.error(e);}afterResign();window.scrollTo(0,0);break;
    case 'letgo':{const p=G.players.find(x=>x.id===id);if(!p||p.tid!==G.user||p.yrs>0)break;addNews(`Let ${p.pos} ${fname(p)} walk.`);toFA(p);afterResign();break;}
    case 'negOpen':{const p=G.players.find(x=>x.id===id);if(!p)break;
      if(p.tid===null){if(['draft','fa','resign'].includes(G.phase))break;if(p.spurn)break;if(!p.neg||(p.neg.fa&&!p.neg.tries))negInitFA(p);if(p.neg.closed){break;}}
      if(!p.neg)break;if(p.neg.leave){break;}openSheet({type:'neg',id,amt:p.neg.d,yrs:p.neg.y});break;}
    case 'extOpen':{const p=G.players.find(x=>x.id===id);if(!p||!extOK(p))break;negInit(p,G.user);p.neg.ext=1;p.neg.y=Math.max(p.neg.y,extYears(p)>4?4:3);openSheet({type:'neg',id,amt:p.neg.d,yrs:p.neg.y,ext:1});break;}
    case 'negSubmit':negSubmit(id);break;
    case 'optEx':{const p=G.players.find(x=>x.id===id);if(!ECO.opt||!p||p.tid!==G.user||p.yrs>0||!p.opt||G.phase!=='resign')break;const pr=optPrice(p);if(pr>capRoom(G.user)){warn(`Not enough cap room. You have ${money(capRoom(G.user))}.`);break;}
      optTake(p,pr);addNews(`Picked up the option on ${p.pos} ${fname(p)}: ${money(pr)} for one more year.`);logTx({k:'sign',tid:G.user,pid:p.id,txt:`${cn(T(G.user))} picked up the option on ${p.pos} ${fname(p)} (${p.ovr}): ${money(pr)} for one more year.`});afterResign();break;}
    case 'negReset':{const p=G.players.find(x=>x.id===id);if(p&&p.neg&&UI.sheet){UI.sheet.amt=p.neg.d;UI.sheet.yrs=p.neg.y;}break;}
    case 'faOffer':{if(G.phase!=='fa')break;const fp=G.players.find(x=>x.id===id);if(fp&&fp.spurn)break;userOffer(id,+k);break;}
    case 'faSubmit':if(G.phase!=='fa'||!armed('fa'))break;resolveFA();UI.sheet=null;UI.faSpin=G.year;UI.faSpinT=0;window.scrollTo(0,0);break;
    case 'faDone':if(G.phase!=='fa')break;if(G.fae&&G.fae.stage==='offer')resolveFA();goToDraft();window.scrollTo(0,0);break;
    case 'faAll':UI.faAll=!UI.faAll;break;
    case 'teamTab':if(UI.sheet)UI.sheet.tt=v;break;
    case 'draft':if(G.phase==='draft'&&G.draft&&G.draft.order[G.draft.idx]===G.user){draftPlayer(G.user,id);if(G.phase==='draft')showPick();}break;
    case 'simToPick':if(G.phase!=='draft')break;clearTimeout(draftTimer);UI.dLive=false;UI.dReveal=null;UI.dTrade=null;simToUserPick();break;
    case 'autoDraft':if(!armed('ad'))break;clearTimeout(draftTimer);UI.dLive=false;UI.dTrade=null;autoDraftAll();break;
    case 'draftLive':draftLiveToggle();break;
    case 'kickoff':if(G.phase!=='final')break;kickoff();window.scrollTo(0,0);break;   /* never twice: a second kickoff would wipe the records */
    case 'backDone':delete G.back;UI.welcome=true;window.scrollTo(0,0);break;
    case 'awayGo':if(G.away){G.away.stage='beach';window.scrollTo(0,0);}break;
    case 'awayAnswer':{const A=G.away;if(!A||A.stage!=='beach'||A.i>=A.calls.length)break;A.cur=A.calls[A.i++];A.stage='call';break;}
    case 'awayHang':{const A=G.away;if(A){A.cur=null;A.stage='beach';}break;}
    case 'awayKeep':{const A=G.away;if(!A)break;if(A.cur&&A.cur.k==='team'&&A.hold.includes(A.cur.tid)&&!A.offers.includes(A.cur.tid))A.offers.push(A.cur.tid);A.cur=null;A.stage='beach';break;}
    case 'awayPass':{const A=G.away;if(!A)break;awayRelease(id);if(A.cur&&A.cur.tid===id){A.cur=null;A.stage='beach';}UI.sheet=null;UI.sheetStack=[];break;}
    case 'awayTake':{const A=G.away;if(!A||!A.hold.includes(id)||!armed('tk'+id))break;if(awayTake(id)){UI.welcome=!G.back;try{ensureMock();}catch(e){console.error(e);}afterResign();window.scrollTo(0,0);}break;}
    case 'awayWait':{const A=G.away;if(!A||A.stage!=='beach')break;if((A.offers.length||A.i<A.calls.length)&&!armed('wait'))break;A.stage='sim';A.prog=0;A.cur=null;UI.sheet=null;UI.sheetStack=[];window.scrollTo(0,0);render();awayT=setTimeout(awayRun,60);return;}
    case 'chip':UI[k]=v;break;
    case 'seg':UI.league=v;break;
    case 'player':openSheet({type:'player',id});break;
    case 'game':openSheet({type:'game',id});break;
    case 'drTab':UI.drTab=v;break;
    case 'deadlineGo':UI.tab='market';UI.market='trade';UI.tview='block';UI.sheet=null;UI.sheetStack=[];window.scrollTo(0,0);break;
    case 'book':if(G.asg&&G.asg.g&&G.asg.g.id==id)break;openSheet({type:'book',id});break;   /* no betting sheet for the exhibition */
    case 'bkTab':if(UI.sheet)UI.sheet.bt=v;break;
    case 'bkSide':if(UI.sheet)UI.sheet.ps=+v;break;
    case 'team':UI.teamPos='All';openSheet({type:'team',id});break;
    case 'close':UI.sheetBack=!!(UI.sheet&&UI.sheetStack.length);UI.sheet=UI.sheetStack.pop()||null;break;
    case 'release':if(UI.sheet&&UI.sheet.type==='player'&&UI.sheet.id===id)UI.sheet.confirm=true;else UI.sheet={type:'player',id,confirm:true};break;
    case 'releaseNo':if(UI.sheet&&UI.sheet.type==='player')UI.sheet.confirm=false;break;   /* just close the question; the player page is already open */
    case 'releaseYes':{const p=G.players.find(x=>x.id===id);if(!p||p.tid!==G.user){UI.sheet=null;UI.sheetStack=[];break;}const dd=deadSched(p).reduce((t,x)=>t+x.amt,0);addNews(`Released ${p.pos} ${fname(p)}${dd?` (${money(r2(dd))} dead cap)`:''}.`);logTx({k:'release',tid:G.user,pid:p.id,txt:`${cn(T(G.user))} released ${p.pos} ${fname(p)} (${p.ovr}).`});G.block=(G.block||[]).filter(x=>x!==p.id);toFA(p,.85);UI.sheet=null;UI.sheetStack=[];break;}
    case 'offer':{const p=G.players.find(x=>x.id===id);if(tradedNow(p))break;if(!UI.trade.mine.includes(id))UI.trade.mine.push(id);UI.tview='make';UI.tside='mine';UI.sheet=null;UI.sheetStack=[];UI.tab='market';UI.market='trade';window.scrollTo(0,0);break;}
    case 'ask':{const p=G.players.find(x=>x.id===id);if(!p||tradedNow(p))break;UI.tside='theirs';UI.tview='make';if(UI.trade.tid!==p.tid){UI.trade.tid=p.tid;UI.trade.theirs=[];UI.trade.theirsP=[];}if(!UI.trade.theirs.includes(id))UI.trade.theirs.push(id);UI.sheet=null;UI.sheetStack=[];UI.tab='market';UI.market='trade';window.scrollTo(0,0);break;}
    case 'tradeWith':UI.trade.tid=id;UI.trade.theirs=[];UI.trade.theirsP=[];UI.tview='make';UI.sheet=null;UI.sheetStack=[];UI.tab='market';UI.market='trade';window.scrollTo(0,0);break;
    case 'tgl':{const arr=UI.trade[k],i=arr.indexOf(id);if(i>=0)arr.splice(i,1);else if(!tradedNow(G.players.find(x=>x.id===id)))arr.push(id);break;}
    case 'tglp':{const arr=UI.trade[k+'P']=UI.trade[k+'P']||[],i=arr.indexOf(id);if(i>=0)arr.splice(i,1);else arr.push(id);break;}
    case 'tview':UI.tview=v;break;
    case 'txf':UI.txf=v;break;
    case 'txAll':UI.txAll=!UI.txAll;break;
    case 'txOpen':openSheet({type:'tx',id});break;
    case 'getOffers':{const p=G.players.find(x=>x.id===id);if(!p||p.tid!==G.user||!tradeOpen()||tradedNow(p))break;UI.offCache=UI.offCache||{};const ck=offKey()+'|'+id;
      if(!UI.offCache[ck])UI.offCache[ck]=cached(()=>blockOffers(id,8));const offs=UI.offCache[ck].filter(o=>!(o.gone));rememberOffers(offs);openSheet({type:'offers',pid:id,offers:offs.slice()});break;}
    case 'offAccept':{const S=UI.sheet;if(!S||S.type!=='offers')break;const o=S.offers[id];if(o&&acceptOffer(null,o)){UI.sheet=null;UI.sheetStack=[];}break;}
    case 'offDecline':{const S=UI.sheet;if(S&&S.type==='offers'){const o=S.offers[id];if(o)o.gone=1;S.offers.splice(id,1);}break;}
    case 'offCounter':{const S=UI.sheet;if(!S||S.type!=='offers')break;const o=S.offers[id];if(!o)break;Object.assign(UI.trade,{tid:o.tid,mine:[o.pid],theirs:o.pl.slice(),mineP:[],theirsP:o.pk.slice()});UI.sheet=null;UI.sheetStack=[];UI.tab='market';UI.market='trade';UI.tview='make';UI.tside='theirs';window.scrollTo(0,0);break;}
    case 'propose':{proposeTrade();break;}
    case 'clearTrade':Object.assign(UI.trade,{mine:[],theirs:[],mineP:[],theirsP:[]});break;
  }
  /* inside the live view, a tap on its own controls only redraws the live view */
  if(liveWas&&UI.live&&a.slice(0,4)==='live'){renderLive();return;}
  if(UI.live&&!liveWas){saveDue=true;clearTimeout(saveT);saveT=null;   /* save as soon as the live view is on screen, not before it: the game opens without waiting on storage */
    requestAnimationFrame(()=>setTimeout(()=>{if(saveDue){saveDue=false;clearTimeout(saveT);saveT=null;save();}},0));}else if(!VIEW_ACTS.has(a))saveSoon();
  if(SHEET_ACTS.has(a)&&!liveWas&&!UI.live&&G&&G.user!=null&&G.user>=0&&!UI.menu&&!G.back&&UI.sheet){cached(()=>renderSheet());return;}
  render();
}
function migrateSave(){
  /* the Hall counts only what happened in this league: re-judge everyone once under that rule, and start careers at a player's first season here */
  if(G.hofV!==2){try{const cm=champAbbrs();G.hof=(G.hof||[]).filter(h=>{if(!h.p||!h.p.hist||!h.p.hist.length)return true;const sc=hofScore(h.p,cm);h.sc=Math.round(sc);h.y0=h.p.hist[0].y;return sc>=HOF_LINE;});}catch(e){console.error(e);}G.hofV=2;}
  /* the storylines feed is gone: drop its saved threads */
  ['arcs','arcId','slSeen','arcPast','wirePicks','moves'].forEach(k=>delete G[k]);delete UI.slCat;if(UI.sheet&&UI.sheet.type==='arc')UI.sheet=null;
  /* seasons that ended in a Gridiron Bowl loss get the runner-up cup: match the season's team to that year's loser */
  if(G.ruV!==1){G.ruV=1;const ru={};(G.history||[]).forEach(x=>{if(G.teams[x.ru])ru[x.year]=T(x.ru).abbr;});
    const mark=p=>(p.hist||[]).forEach(h=>{if(!h.ch&&!h.tm&&ru[h.y]&&ru[h.y]===h.t)h.ru=1;});G.players.forEach(mark);(G.hof||[]).forEach(x=>{if(x.p)mark(x.p);});}
  /* the head-to-head archive (Game of the Week history): a save from before it starts from the season it still holds */
  if(!G.gl){G.gl=[];try{const done=G.phase==='done'||['resign','fa','draft','final'].includes(G.phase);if(done&&G.po&&G.po.rounds&&G.po.rounds[3]&&G.po.rounds[3][0]&&G.po.rounds[3][0].played)glArchive(G.phase==='done'?G.year:G.year-1);}catch(e){softErr('league archive',e);}}
  /* Icons are gone: a player who was one keeps his ratings and history and develops like anyone else from here (his ceiling comes back
     to a normal elite one if he is still growing) */
  {const un=p=>{if(!p||!p.gx)return;delete p.gx;if(p.age<=p.pk)p.pot=Math.max(p.ovr,Math.min(p.pot||p.ovr,94));};
    G.players.forEach(un);[G.dclass&&G.dclass.pros,G.draft&&G.draft.pros].forEach(L=>(L||[]).forEach(un));
    (G.hof||[]).forEach(x=>{if(x&&x.p)delete x.p.gx;});['icons','iconNext','iconMade','iconSeen'].forEach(k=>delete G[k]);
    if(G.offNews)G.offNews=G.offNews.filter(x=>!(x&&x.k==='mock'&&x.fx&&x.fx.icon));}   /* this year's mock draft is written again, without him */
  /* a save opened mid-season gets this week's Game of the Week straight away */
  try{if(G.phase==='regular'&&G.week>0&&G.week<G.sched.length&&G.user>=0&&!(gotwStore().g[G.week+1]!=null))gotwFeature(G.week+1);}catch(e){console.error(e);}
  if(G.moV!==2){G.moV=2;const num=x=>parseFloat(String(x).replace(/[^0-9.]/g,''))*(/K/.test(x)?.001:1);
    G.players.forEach(p=>{if(!p.moP)return;let ch=false;p.moP.forEach(x=>{const m=/^Underpaid: (\$[\d.]+[MK]) vs\. a (\$[\d.]+[MK]) market/.exec(x[0]);if(m){x[1]=underpaidHit(num(m[1]),num(m[2]),p.ovr>=78);ch=true;}});
      if(ch){p.moP=p.moP.filter(x=>x[1]);if(p.moS!=null)p.moS=clamp(p.moP.reduce((a,x)=>a+x[1],0),-100,100);}});}
  /* stories no longer carry a fan pulse: drop the saved posts so the save shrinks */
  (G.recaps||[]).forEach(r=>(r.stories||[]).forEach(x=>{delete x.fans;}));(G.offNews||[]).forEach(x=>{delete x.fans;});if(G.ppi&&G.ppi.st)delete G.ppi.st.fans;
  /* the locker-room feed (v172-v175) is gone: drop its posts and per-player flags */
  if(G.rel||G.relG||G.relKnown){['rel','relG','relId','relSeen','relLast','relKnown'].forEach(k=>delete G[k]);G.players.forEach(p=>{['moE','oneMore','pch','wS','wM','wH','jN','wM0','lf','retPlan'].forEach(k=>delete p[k]);});}

  try{syncHistOvr();}catch(e){softErr('syncHistOvr',e);}
  if(G.dead&&G.dead.some(d=>d.y==null))G.dead=G.dead.flatMap(d=>d.y!=null?[d]:Array.from({length:d.yrs||0},(_,i)=>({tid:d.tid,pid:null,n:'',pos:'',y:G.year+i,amt:d.amt})));
  /* fix venue balance in a season already underway: flip unplayed games only */
  if(G.phase==='regular'&&G.sched&&!G.venueFix){G.venueFix=G.year;const all=G.sched.flat(),hc={};G.teams.forEach(t=>hc[t.id]=0);all.forEach(g=>hc[g.h]++);
    const lo=Math.floor(all.length/G.teams.length),hi=Math.ceil(all.length/G.teams.length),open=all.filter(g=>!g.played);
    for(let guard=0;guard<500;guard++){const over=G.teams.map(t=>t.id).filter(id=>hc[id]>hi),under=G.teams.map(t=>t.id).filter(id=>hc[id]<lo);if(!over.length&&!under.length)break;
      let g;if(over.length){const x=over[0];g=open.find(q=>q.h===x&&hc[q.a]<lo)||open.find(q=>q.h===x&&hc[q.a]<hi);}else{const y=under[0];g=open.find(q=>q.a===y&&hc[q.h]>hi)||open.find(q=>q.a===y&&hc[q.h]>lo);}
      if(!g)break;hc[g.h]--;hc[g.a]++;[g.h,g.a]=[g.a,g.h];}}
  if(G.scor)scorFix();if(!G.scor){G.scor={};G.scorY=G.year;G.scorSeqOK=1;allGames().filter(g=>g.played).forEach(g=>{const hi=Math.max(g.as,g.hs),lo=Math.min(g.as,g.hs),e=G.scor[hi+'-'+lo]||(G.scor[hi+'-'+lo]={n:0,L:[]});e.n++;e.L.unshift([G.year,g.neutral?CUP:g.conf!=null?'Playoffs':'Regular season',g.w,g.l,g.ot?1:0,g.id]);});}
  G.block=(G.block||[]).filter(id=>{const p=G.players.find(x=>x.id===id);return p&&p.tid===G.user&&!p.ret;});G.offers=[];
  G.hof=G.hof||[];staffInit();if(G.rlY==null)G.rlY=G.year;
  G.players.forEach(p=>{p.s=Object.assign(blankStats(),p.s);});G.recaps=G.recaps||[];initRec();migrateTeams();G.awards=G.awards||{};
  if(G.phase==='fa'&&!G.fae)G.phase='final';
  if(G.capV!==2){G.capV=2;G.teams.forEach(t=>{t.dead=0;});
    G.players.forEach(p=>{if(p.salary)p.salary=r2(clamp(.75+(p.salary-.75)*SAL_K,.75,capNow()*.22));if(p.ask)p.ask=askSalary(p);});
    G.teams.forEach(t=>{if(payroll(t.id)>capNow())fitCap(t.id,capNow()-2);});
    if(G.phase==='resign')G.teams.forEach(t=>roster(t.id).filter(p=>p.yrs<=0).forEach(p=>negInit(p,t.id)));}
  const ex=expandLeague();ensurePicks();try{ensureGMs();}catch(e){softErr('ensureGMs',e);}
  try{if(G.jobs&&G.jobs.y!==G.year)delete G.jobs;userCtr();careerMigrate();}catch(e){softErr('GM contract check',e);}G.tx=G.tx||[];
  G.players.forEach(p=>{ensureDev(p);if(!p.org)guessOrigin(p,p.tid);});if(G.draft)G.draft.pros.forEach(ensureDev);if(G.dclass&&G.dclass.pros)G.dclass.pros.forEach(ensureDev);
  /* recalculate player overalls once under the unified position-skill + 7-trait weighting */
  if(G.atrV!==1){G.atrV=1;const rec=p=>{if(!p||p.id<0||!POS_ATTR[p.pos])return;const o0=p.ovr;if(p.bOvr==null)p.bOvr=o0;syncOvr(p);const d=p.ovr-o0;if(p.lo!=null&&p.hi!=null){p.lo=clamp(p.lo+d,35,99);p.hi=clamp(p.hi+d,p.lo,99);}if(p.age>(p.pk||28)+1)p.pot=p.ovr;else if(p.pot!=null)p.pot=Math.max(p.pot,p.ovr);};
    G.players.forEach(rec);if(G.draft&&G.draft.pros)G.draft.pros.forEach(rec);if(G.dclass&&G.dclass.pros)G.dclass.pros.forEach(rec);}
  return ex;
}
function boot(data){
  if(data&&data.G){G=data.G;Object.assign(UI,data.UI||{});}
  else{let raw=null;try{raw=localStorage.getItem(KEY);}catch(e){/* harmless: storage blocked (private browsing): starts without a save */}
    if(raw&&raw.startsWith(ZP)){SAVE_Z=true;zDec(raw).then(g=>{G=g&&g.v===1?g:null;boot2();}).catch(()=>{G=null;boot2();warn("Couldn't read the saved league on this device.");});return;}
    G=load();}
  boot2();
}
function boot2(){
  if(!G)generateLeague();
  const expanded=migrateSave();
  if(UI.live&&UI.live.playing)schedLive(800);
  if(G.away&&G.away.stage==='sim')awayT=setTimeout(awayRun,400);
  document.addEventListener('click',e=>{const el=e.target.closest('[data-act]');if(!el)return;WARN_TAP={el,act:el.dataset.act,v:el.dataset.v};act(el.dataset.act,el.dataset.v,el.dataset.k,el);});
  document.addEventListener('touchstart',()=>{},{passive:true});   /* iOS only shows :active press states when a touch listener exists */
document.addEventListener('input',e=>{if(e.target.id==='gmF'||e.target.id==='gmL'){UI[e.target.id]=e.target.value;const n=$('gmxNm');if(n){const f=(UI.gmF||'').trim().replace(/[<>&"]/g,''),l=(UI.gmL||'').trim().replace(/[<>&"]/g,'');const v=(f+' '+l).trim();n.textContent=v||'Your name';n.classList.toggle('ph',!v);n.classList.toggle('lg',gmLong(v));}return;}const S=UI.sheet;if(!S||S.type!=='neg')return;if(e.target.id==='negAmt'){S.amt=r2(+e.target.value);updateNeg();}else if(e.target.id==='negYrs'){S.yrs=+e.target.value;updateNeg();}});
  document.addEventListener('change',e=>{if(e.target.id==='importFile'){importSaveFile(e.target.files&&e.target.files[0]);e.target.value='';return;}if(e.target.id==='tradeTeam'){UI.trade.tid=+e.target.value;UI.trade.theirs=[];UI.trade.theirsP=[];render();}});
  render();if(expanded){save();}
  if(window.claude&&window.claude.hot&&window.claude.hot.snapshot)window.claude.hot.snapshot(()=>({G,UI}));
}
if(typeof document!=='undefined'){
  const h=window.claude&&window.claude.hot;
  if(h&&h.ready)h.ready(boot);else boot(h&&h.data||{});
}
