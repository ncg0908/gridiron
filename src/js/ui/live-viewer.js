/* ---------- live game viewer ---------- */
const lumOf=hex=>{const m=/^#?([0-9a-f]{6})$/i.exec(hex||'');if(!m)return .5;const n=parseInt(m[1],16),f=c=>{c/=255;return c<=.03928?c/12.92:Math.pow((c+.055)/1.055,2.4);};return .2126*f(n>>16&255)+.7152*f(n>>8&255)+.0722*f(n&255);};
/* a team colour that reads on the dark scoreboard: the more vivid of the two that isn't too dark or near white, else the main one lifted */
const _popC=new Map();
function teamPop(t){if(_popC.has(t.id))return _popC.get(t.id);
  const hsl=h=>{const n=parseInt(h.slice(1),16);let r=(n>>16&255)/255,g=(n>>8&255)/255,b=(n&255)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let hh=0,ss=0;if(d){ss=d/(1-Math.abs(2*l-1));hh=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;hh*=60;if(hh<0)hh+=360;}return [hh,ss,l];};
  const hex=(h,S,L)=>{const c=(1-Math.abs(2*L-1))*S,x=c*(1-Math.abs((h/60)%2-1)),m=L-c/2;const [r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return '#'+[r,g,b].map(v=>Math.round((v+m)*255).toString(16).padStart(2,'0')).join('').toUpperCase();};
  const ok=[t.color,t.c2].filter(c=>/^#[0-9a-f]{6}$/i.test(c||''));
  /* the main colour first (brightened if dark); the second only when the main one is black, grey or near white */
  const usable=c=>hsl(c)[1]>=.22&&lumOf(c)<=.75&&!(hsl(c)[2]<.13);   /* near-black (Las Vegas's #151B2B) counts as black: brightening it would invent a blue the team does not wear */
  let out=null;{const base=ok.find(usable)||ok.find(c=>lumOf(c)<=.75)||'#E2B44F';let [h,S,L]=hsl(base);S=Math.max(S,.4);
    for(let i=0;i<25&&lumOf(hex(h,S,L))<.2;i++)L=Math.min(.82,L+.03);out=hex(h,S,L);}
  _popC.set(t.id,out);return out;}
/* live-game accent: your team's color (or the home team's), swapped for its second color when the first is too dark to read on the dark screen */
function liveAccent(g){if(g.neutral)return '#E2B44F';const t=T(g.h===G.user||g.a===G.user?G.user:g.h);for(const c of [t.color,t.c2])if(c&&lumOf(c)>=.11)return c;return '#E2B44F';}
let liveTimer=null,liveBuilt=false;
const fmtClk=c=>{c=Math.max(0,c);return Math.floor(c/60)+':'+String(c%60).padStart(2,'0');};
/* replays: only games played on the field: your own team's, the Gridiron Bowl and the All-Star Game. Other games are
   decided by the ratings engine alone and keep a box score and a scoring summary, not a film */
function canReplay(g){return !!(g&&g.plays&&(g.fe||g.h===G.user||g.a===G.user||g.neutral||g.asg));}
function liveGame(){const L=UI.live;return L?gameById(L.gid):null;}
/* no spoilers: while a playoff game is being watched live and the final whistle hasn't been shown, every sheet you can open
   from the viewer treats it as not yet played. If it is the Gridiron Bowl, the champion isn't crowned yet either:
   no trophy on the year, no title in the counts, no "Won Gridiron Bowl" in the history rows. */
function veil(){const L=UI.live;if(!L||!G.po)return null;const g=liveGame();if(!g||!g.played||!g.plays||L.idx>=g.plays.length)return null;
  return G.po.rounds.some(r=>r.some(x=>x&&x.id===g.id))?g:null;}
const veilGB=()=>{const g=veil();return g&&g.neutral?g:null;};
const veiled=g=>{const v=veil();return !!(v&&g&&v.id===g.id);};
/* a team's season history as it should read right now (the title-game year is still being played) */
function vHist(t){const H=t.hist||[],V=veilGB();if(!V||(t.id!==V.h&&t.id!==V.a))return H;return H.map(h=>h.y===G.year?{...h,res:`In the ${CUP}`}:h);}
/* An end zone as it is painted on a real field: the team's color wall to wall inside a white border, the nickname in tall
   letters down the middle and the team logo at each end. The lettering takes the team's second color when that reads against
   the first, and white or near-black when it does not, so all 32 stay legible. */
function fieldEZ(t,sd){
  const lc=lumOf(t.color),cr=h=>{const l=lumOf(h);return (Math.max(l,lc)+.05)/(Math.min(l,lc)+.05);};
  const ink=t.c2&&cr(t.c2)>=4.2?t.c2:cr('#FFFFFF')>=2.6?'#FFFFFF':'#10131A',edge=lumOf(ink)>.3?'0 1px 1.5px rgba(0,0,0,.4)':'none';
  const nm=t.asg?t.abbr:t.name,n=nm.length,fy=Math.min(6.6,31/(n*.64+.4)).toFixed(2);   /* letter height in yards: the name runs the length of the end zone between the logos */
  return `<div class="fl-ez ${sd}" style="--ec:${t.color};--ei:${ink};--ee:${edge};--fy:${fy}"><i class="fl-ezl">${logoSVG(t)}</i><span>${nm}</span><i class="fl-ezl">${logoSVG(t)}</i></div>`;}
function openLive(gid){
  const g=gameById(gid);if(!g||!g.plays){warn('No play-by-play is saved for this game.');return;}
  UI.sheet=null;UI.live={gid,idx:0,speed:[1,2,3].includes(UI.liveSpeed)?UI.liveSpeed:1,playing:true,tab:'pbp',team:g.h===G.user?1:0};liveBuilt=false;fvStop();if(g.neutral){UI.live.fly=1;schedLive(3900);setTimeout(flyover,600);}else schedLive(900);
}
/* Gridiron Bowl pregame flyover: three jets cross the field trailing red, white and blue */
function flyover(){
  const fld=document.querySelector('#live .fld');if(!fld)return;const b=fld.getBoundingClientRect();if(!b.width)return;
  document.querySelectorAll('.fly').forEach(e=>e.remove());
  const jet=`<svg viewBox="0 0 40 28" aria-hidden="true"><path d="M39 14L27 11.6 19 2H15.5L19.5 11 8 10.2 4 5H1.6L3.6 12.4 0 14l3.6 1.6L1.6 23H4l4-5.2 11.5-.8L15.5 26H19l8-9.6z" fill="#C9D1DA" stroke="#2A3440" stroke-width=".8" stroke-linejoin="round"/><path d="M30 12.6q4 .6 6 1.4-2 .8-6 1.4z" fill="#33414F"/></svg>`;
  const d=document.createElement('div');d.className='fly';d.style.cssText=`left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;--w:${b.width+70}px`;
  d.innerHTML=[['#E63946',26,.14],['#FFFFFF',44,0],['#2F6FE4',62,.14]].map(([c,y,dl])=>`<i class="fly-t" style="top:calc(${y}% - 3px);background:linear-gradient(90deg,transparent,${c} 30%,${c});box-shadow:0 0 8px ${c};animation-delay:${dl}s,${2.3+dl}s"></i><span class="fly-j" style="top:calc(${y}% - 11px);animation-delay:${dl}s">${jet}</span>`).join('');
  document.body.appendChild(d);setTimeout(()=>d.remove(),3400);
}
function schedLive(ms){clearTimeout(liveTimer);liveTimer=setTimeout(tickLive,ms);liveDue=performance.now()+ms;}
let liveDue=0;
/* a new speed takes effect at once: the play on the field is re-timed from where it is (same moment, new pace), a pause
   is re-scheduled at the new pace, and switching into Highlights in a stretch it skips goes straight to the next highlight */
function liveRespeed(old){const L=UI.live,g=liveGame();if(!L||!g)return;L.plan=null;const pl=livePlan(g,L),rate=s=>s===2?3:1,k=rate(old)/rate(L.speed),now=performance.now();
  if(L.speed===3&&L.playing&&L.idx<g.plays.length){const shown=new Set();for(let i=0;i<pl.length;){if(pl[i].jump!=null){i=pl[i].jump;continue;}shown.add(i);i++;}
    const ti=L.ph==='pat'?tdIdxBefore(g,L.idx):L.idx;
    if(!shown.has(ti)){let j=L.idx;while(j<g.plays.length&&!shown.has(j))j++;
      clearTimeout(liveTimer);L.ph=null;FV.scene=null;L.idx=j;L.shown=j-1;L.sum={at:j,txt:j<g.plays.length?'Skipping ahead to the next highlight':'Final'};if(j>=g.plays.length)L.playing=false;renderLive(true);if(L.playing)schedLive(900);return;}}
  if(!L.playing)return;
  const sc=FV.scene;
  if(sc&&!sc.set&&(L.ph==='fly'||L.ph==='ko'||L.ph==='pat')){const f=clamp((now-sc.t0)/sc.ms,0,1),rem=Math.max(0,liveDue-now)-(1-f)*sc.ms;
    sc.ms*=k;sc.t0=now-f*sc.ms;schedLive((1-f)*sc.ms+Math.max(0,rem)*k);}
  else schedLive(Math.max(40,(liveDue-now)*k));}
/* ---------- pacing by drama ----------
   Each play gets a heat score (0..1) from what is known before the snap: how much a score would swing the win
   probability, plus the down, field position and clock. Heat sets the pace, the pre-snap beat and the screen tension.
   Nothing here looks at the play's result, so a slow-down never gives away what is about to happen. */
const physAbs=(pos,yl)=>pos===0?yl:100-yl;
function playHeat(g,i){const p=g.plays[i];if(!p||p.type==='note')return 0;
  if(p.type==='kneel')return 0;
  const wp=liveWP(g,i),c=4*wp*(1-wp),t=p.q<4?(3-p.q)*900+p.clk:Math.max(45,p.clk*.5),f=Math.max(.0125,t/3600);
  const lev=1.75*wp*(1-wp)*7/(13*Math.sqrt(f)+.9);
  let add=0;if(p.down===3)add+=.12;if(p.down===4&&!['punt','fg','miss'].includes(p.type))add+=.3;if(p.type==='fg'||p.type==='miss')add+=.15;
  if(p.yl>=80)add+=.1;if((p.q===1||p.q>=3)&&p.clk<=120)add+=.12;if(p.q>=4)add+=.2;
  return clamp(lev/.85+c*add,0,1);}
const heatTier=h=>h>=.7?2:h>=.45?1:0;
const liveCalm=()=>{try{return matchMedia('(prefers-reduced-motion: reduce)').matches;}catch(e){return false;}};
/* where the ball goes on a play, in field yards (0 = away team's goal line, 100 = home's) */
/* how the ball moves: 'run' slides; 'throw' is a spiral that tilts nose-up then nose-down along a flatter arc;
   'boot' (punts, field goals, kickoffs) tumbles end over end on a high arc with its shadow on the grass */
function flyPath(p){const os=onsideOf(p);if(os)return {a:physAbs(os.kicker,35),b:physAbs(p.pos,p.yl),arc:13,kind:'boot'};
  if(p.type==='note')return null;const P0=physAbs(p.pos,p.yl),post=p.post||[p.pos,p.yl],dp=p.m&&p.m.dp;
  const at=physAbs(post[0],post[1]),dir=p.pos===0?1:-1,thr={s:10,m:17,d:27};
  switch(p.type){
    case 'td':return dp?{a:P0,b:physAbs(p.pos,104),arc:thr[dp]||15,kind:'throw',n:100-p.yl}:{a:P0,b:physAbs(p.pos,104),arc:0,kind:'run',n:100-p.yl};
    case 'inc':return {a:P0,b:clamp(P0+dir*({s:6,m:13,d:26}[dp]||10),-4,104),arc:thr[dp]||15,kind:'throw',fade:1};
    case 'int':return {a:P0,b:at,arc:(thr[dp]||17)+3,kind:'throw'};
    case 'punt':return {a:P0,b:at,arc:47,kind:'boot'};
    case 'fg':case 'miss':return {a:P0,b:physAbs(p.pos,108),arc:42,kind:'boot',kick:1,fade:1};
    case 'safety':return {a:P0,b:physAbs(p.pos,-4),arc:0,kind:'run'};
    case 'kneel':case 'spike':return null;
    default:{const n=playGain(p);return p.type==='pass'?{a:P0,b:at,arc:thr[dp]||12,kind:'throw',n}:{a:P0,b:at,arc:0,kind:'run',n};}
  }}
/* onside kicks are logged as a note after the score: who kicked, who recovered, and where */
const onsideOf=p=>{if(!p||p.type!=='note'||!/^onside kick/i.test(p.txt))return null;const own=/^ONSIDE KICK — recovered/.test(p.txt);return {kicker:own?p.pos:1-p.pos,rec:p.pos,own};};
/* the kickoff return flag note belonging to the kickoff before play i, if any */
const isKoNote=q=>!!(q&&q.type==='note'&&(q.ret||/kickoff|Halftime|Overtime — both teams/i.test(q.txt||'')));
function koPenOf(g,i){const P=g.plays,p=P[i];if(!p||p.type==='note'||i===0)return null;
  let j=i-1;while(j>=0&&P[j].type==='note'&&!isKoNote(P[j])){if(onsideOf(P[j])||P[j].nko)return null;if(P[j].kor&&(P[j].pen||P[j].decl))return {p:P[j],idx:j};j--;}
  return null;}
/* a declined in-play flag right after a touchdown: the flag card is shown first, then the TD call, then the extra point */
function declTD(g,i){const P=g.plays,p=P[i];return !!(p&&p.type==='note'&&p.decl&&penInPlay(g,i)&&liveMoment(g,i-1)?.k==='TOUCHDOWN');}
const tdIdxBefore=(g,n)=>n>=2&&declTD(g,n-1)?n-2:n-1;
/* the kickoff before play i, if there is one: from the kicking team's 35 to where the receivers take over */
function koPath(g,i){const P=g.plays,p=P[i];if(!p||p.type==='note'||i===0)return null;
  let j=i-1;while(j>=0&&P[j].type==='note'&&!isKoNote(P[j])){if(onsideOf(P[j])||P[j].nko)return null;j--;}
  if(j<0)return null;const q=P[j];
  if(q.nul||!(q.type==='td'||q.type==='fg'||q.type==='safety'||isKoNote(q)||liveMoment(g,j)?.k==='TOUCHDOWN'))return null;
  let yE=p.yl;for(let k=i-1;k>j;k--){if(P[k].kor&&P[k].pen&&!P[k].decl&&P[k].kF!=null){yE=P[k].kF;break;}}
  return {a:physAbs(1-p.pos,35),b:physAbs(p.pos,yE),arc:46,kind:'boot',ko:1};}
/* the whole watch is planned up front from the play log: per play the pre-snap wait, flight time and hold, or a jump */
function livePlan(g,L){
  if(L.plan&&L.plan.sp===L.speed&&L.plan.n===g.plays.length)return L.plan.a;
  /* Fast: exactly Normal's plays on Normal's scripts, played three times as fast; the pauses between plays shrink with
     it, but cards stay up long enough to read */
  if(L.speed===2){const a1=livePlan(g,{...L,speed:1,plan:null}),a=a1.map((s,i)=>{const o={...s};['fly','ko','pat','kick'].forEach(k=>{if(o[k])o[k]/=3;});if(o.show)o.show=Math.min(o.show,6000);   /* the halftime show runs its shorter Fast cut */
      o.pre=(o.pre||0)/3;if(o.card)o.pre=Math.max(o.pre,900);const mo=(g.plays[i]&&g.plays[i].type!=='note'&&liveMoment(g,i)&&!declTD(g,i+1))||declTD(g,i);o.hold=Math.max((o.hold||0)/3,mo?1000:200);return o;});
    L.plan={sp:2,n:g.plays.length,a};return a;}
  const P=g.plays,sp=L.speed,fd=(i,ko)=>fvDurEst(g,i,ko);let a=P.map((p,i)=>{const h=playHeat(g,i);return {heat:h,tier:heatTier(h)};});
  /* Normal gives the beats around each play twice the base pace; Highlights trims from the base. The play itself is acted
     out by the players and always runs at its real length (its script's); the tensest snaps get a longer beat before the snap */
  const k=sp===3?1:1.15,slow=sp===1?2:1;
  P.forEach((p,i)=>{const s=a[i];
    if(onsideOf(p)){s.card='Attempting an onside kick';s.pre=1400*(sp===3?.8:1.15*slow);s.fly=fd(i,0);s.hold=(sp===3?1500:2200*slow);return;}
    if(p.type==='note'&&p.kor){s.hold=0;s.show=0;s.pre=0;s.fly=0;return;}
    if(p.type==='note'){const ht=p.txt==='Halftime',stopN=p.txt==='Two-minute warning'?1400:p.inj?1900:p.pen||p.decl?2100:p.ret?1700:0;if(stopN){s.card=p.inj?'Injury timeout':p.decl?'Flag — declined':p.pen&&p.acc?'Flag — penalty accepted':p.pen?'Flag on the play':p.ret?'Return touchdown':'Two-minute warning';s.hold=declTD(g,i)?1500*k*slow:500*slow;s.show=0;s.pre=stopN*(sp===3?.7:sp===2?.85:1);s.fly=0;return;}s.hold=(ht?1300:/^End of/.test(p.txt)?900:700)*slow;s.show=g.neutral&&ht?(sp===3?4200:sp===2?6000:8500):0;s.pre=0;s.fly=0;return;}
    const fp=flyPath(p),tr=s.tier;
    const go=p.down===4&&!['punt','fg','miss','kneel'].includes(p.type);
    s.card=go?"They're going for it":'';
    s.pre=tr===2?800+500*(s.heat-.7)/.3:tr===1?260:0;if(go)s.pre=Math.max(s.pre,900);
    if(sp!==3)s.pre*=1.15*slow;
    s.fly=fd(i,0);
    s.kick=fp&&fp.kick?(tr?650:420):0;
    const dtd=declTD(g,i+1),mo=dtd?null:liveMoment(g,i);
    s.hold=(tr===2?720:tr===1?380:180)+(mo?(mo.sm?800:1500):0);
    if(fp&&p.type==='inc')s.hold+=tr?120:40;
    if(penInPlay(g,i+1))s.hold=dtd?560:Math.max(s.hold,560);   /* a beat on the dead ball before the penalty card */
    const kp=koPath(g,i);s.ko=kp?fd(i,1):0;s.koPen=kp?(koPenOf(g,i)?.idx??null):null;s.pat=patOf(g,i)?fd(i,2):0;
    s.kick*=k*slow;s.hold*=k*slow;});
  if(sp===3){a=hlPlan(g,a,fd);}
  L.plan={sp,n:P.length,a};return a;}
