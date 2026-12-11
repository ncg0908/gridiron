/* ===== pro logo engine ===== */
const lumi=h=>{const n=parseInt(h.slice(1),16),c=[n>>16,(n>>8)&255,n&255].map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*c[0]+.7152*c[1]+.0722*c[2];};
const FR2={
  shield:{o:'M32 1.6C40 4.6 49 6 60.2 6.4 60.8 34 50.2 52.5 32 62.6 13.8 52.5 3.2 34 3.8 6.4 15 6 24 4.6 32 1.6z',
          t:'M32 5.4c7.2 2.6 15.2 3.9 24.6 4.4.1 22.9-8.8 38.6-24.6 47.5C16.2 48.4 7.3 32.7 7.4 9.8 16.8 9.3 24.8 8 32 5.4z',
          f:'M32 8.8c6.6 2.3 13.6 3.5 21.4 4-.3 20.4-8.1 34.2-21.4 42.1C18.7 47 10.9 33.2 10.6 12.8c7.8-.5 14.8-1.7 21.4-4z',ic:[12.5,12,1.625]},
  circle:{o:'M32 1.5a30.5 30.5 0 110 61 30.5 30.5 0 010-61z',t:'M32 5a27 27 0 110 54 27 27 0 010-54z',f:'M32 8.6a23.4 23.4 0 110 46.8 23.4 23.4 0 010-46.8z',ic:[14.5,14.5,1.46]},
  hex:{o:'M32 1.2l27.6 15.9v29.8L32 62.8 4.4 46.9V17.1z',t:'M32 5.3l24 13.9v25.6L32 58.7 8 44.8V19.2z',f:'M32 9.2l20.6 11.9v21.8L32 54.8 11.4 42.9V21.1z',ic:[14.5,14.5,1.46]},
  diamond:{o:'M32 .8L63.2 32 32 63.2.8 32z',t:'M32 5.6L58.4 32 32 58.4 5.6 32z',f:'M32 10.4L53.6 32 32 53.6 10.4 32z',ic:[17.5,17.5,1.21]},
  square:{o:'M14 2h36a12 12 0 0112 12v36a12 12 0 01-12 12H14A12 12 0 012 50V14A12 12 0 0114 2z',t:'M15 5.6h34a9.4 9.4 0 019.4 9.4v34a9.4 9.4 0 01-9.4 9.4H15A9.4 9.4 0 015.6 49V15A9.4 9.4 0 0115 5.6z',f:'M16 9.2h32a6.8 6.8 0 016.8 6.8v32a6.8 6.8 0 01-6.8 6.8H16A6.8 6.8 0 019.2 48V16A6.8 6.8 0 0116 9.2z',ic:[12.5,12.5,1.625]},
  oval:{o:'M32 7.5c17.6 0 31 10.9 31 24.5S49.6 56.5 32 56.5 1 45.6 1 32 14.4 7.5 32 7.5z',t:'M32 11c15.4 0 27.4 9.4 27.4 21S47.4 53 32 53 4.6 43.6 4.6 32 16.6 11 32 11z',f:'M32 14.6c13.4 0 23.8 7.8 23.8 17.4S45.4 49.4 32 49.4 8.2 41.6 8.2 32 18.6 14.6 32 14.6z',ic:[17,17,1.25]},
};
/* give every inline SVG its own gradient/clip ids: duplicate ids make browsers paint blanks when the first copy is hidden or replaced */
/* SVG ids must be unique on the page, so every drawing gets a fresh "-q" suffix. setHTML ignores those
   suffixes when it checks whether a screen changed, so drawing the same screen again does not rebuild it. */
let SVGU=0;
/* number formatting: one shared formatter instead of building a new one on every toLocaleString() call (~25x faster, same output) */
{const NF=new Intl.NumberFormat(),tls=Number.prototype.toLocaleString;Number.prototype.toLocaleString=function(l,o){return l===undefined&&o===undefined?NF.format(this):tls.call(this,l,o);};}
const SVGT=new Map();   /* each drawing's id slots are found once; later copies just fill in a new suffix */
function uniqSVG(v){if(v.indexOf('id="')<0)return v;let t=SVGT.get(v);
  if(t==null){const ids=[...v.matchAll(/id="([^"]+)"/g)].map(m=>m[1]);t=v;for(const id of ids)t=t.split('"'+id+'"').join('"'+id+'\u0001"').split('#'+id+')').join('#'+id+'\u0001)').split('"#'+id+'"').join('"#'+id+'\u0001"');if(SVGT.size>3000)SVGT.clear();SVGT.set(v,t);}
  return t.replaceAll('\u0001','-q'+(++SVGU).toString(36));}
const gflLogo=()=>uniqSVG(LEAGUE_LOGO_SRC);
function logoSVG(t){return uniqSVG(logoSVG0(t));}
/* team logo artwork: one picture per club, decoded once into a blob: URL so pages don't repeat the bytes */
const TEAM_LOGO_SRC={/*LOGO_DATA: images are added back in after editing; leave this line as is*/};
const TEAM_LOGO_URL={};
function teamLogoURL(a){const s=TEAM_LOGO_SRC[a];if(!s)return null;if(!TEAM_LOGO_URL[a]){try{const b=atob(s.slice(s.indexOf(',')+1)),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);TEAM_LOGO_URL[a]=URL.createObjectURL(new Blob([u],{type:'image/webp'}));}catch(e){TEAM_LOGO_URL[a]=s;}}return TEAM_LOGO_URL[a];}
function logoSVG0(t){
  if(t&&t.asg)return confLogo(t.conf);
  {const u=t&&teamLogoURL(t.abbr);if(u)return `<svg viewBox="0 0 64 64" aria-label="${t.city} ${t.name}"><image href="${u}" x="0" y="0" width="64" height="64" preserveAspectRatio="xMidYMid meet"/></svg>`;}
  const k=[t.id,t.color,t.c2,t.icon,t.frame,'v3'].join('|');if(logoCache.has(k))return logoCache.get(k);
  const c1=t.color,c2=t.c2||'#FFFFFF',dk=shade(c1,.42),ink='#0B0E14',light=lumi(c2)>.18,ic=LOGO_ICONS[t.icon]||'',id='lg'+t.id;
  const icFill=light?c2:'#FFFFFF',acc=light?'#FFFFFF':c2,band=light?c2:'#F4F4F4';
  const fr=t.frame||'shield';let body;
  const iconLayers=(tx,ty,sc)=>`<g transform="translate(${tx} ${ty}) scale(${sc})">
      <g class="lo-o" fill="${ink}" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round" style="--li:${ink};--lb:${ink};--lc:${ink}">${ic}</g>
      <g fill="${icFill}" style="--li:${icFill};--lb:${c1};--lc:${acc}">${ic}</g></g>`;
  if(fr==='none'){
    body=`<defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c1,1.18)}"/><stop offset="1" stop-color="${shade(c1,.82)}"/></linearGradient></defs>
      <g transform="${t.icon==='sun'?'translate(5.6 5.6) scale(2.2)':'translate(2 2) scale(2.5)'}">
      <g class="lo-o lo-x" fill="${ink}" stroke="${ink}" stroke-width="3.2" stroke-linejoin="round" style="--li:${ink};--lb:${ink};--lc:${ink}">${ic}</g>
      <g class="lo-o" fill="${band}" stroke="${band}" stroke-width="1.7" stroke-linejoin="round" style="--li:${band};--lb:${band};--lc:${band}">${ic}</g>
      <g fill="url(#${id}g)" style="--li:url(#${id}g);--lb:${light?'#FFFFFF':c2};--lc:${light?c2:'#FFFFFF'}">${ic}</g></g>`;
  }else if(t.icon==='mono'){const F=FR2[fr]||FR2.shield;
    body=frameSVG(F,c1,c2,dk,ink,id)+`<text x="32.6" y="43.4" text-anchor="middle" font-family="'Saira Condensed','Arial Narrow',sans-serif" font-weight="800" font-style="normal" letter-spacing="0" font-size="30" fill="${ink}" opacity=".5">${t.mono||t.abbr}</text><text x="32" y="42.6" text-anchor="middle" font-family="'Saira Condensed','Arial Narrow',sans-serif" font-weight="800" font-style="normal" letter-spacing="0" font-size="30" fill="${icFill}" stroke="${ink}" stroke-width="1.6" paint-order="stroke">${t.mono||t.abbr}</text>`;}
  else{const F=FR2[fr]||FR2.shield;body=frameSVG(F,c1,c2,dk,ink,id)+iconLayers(...F.ic);}
  const v=`<svg viewBox="0 0 64 64" aria-label="${t.city} ${t.name}">${body}</svg>`;
  logoCache.set(k,v);return v;
}
function frameSVG(F,c1,c2,dk,ink,id){
  return `<defs><linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c1,1.22)}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${shade(c1,.72)}"/></linearGradient>
    <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c2,1.12)}"/><stop offset="1" stop-color="${shade(c2,.8)}"/></linearGradient><linearGradient id="${id}s" gradientUnits="userSpaceOnUse" x1="15.5" y1="-14" x2="50.5" y2="58"><stop offset=".5" stop-color="${ink}" stop-opacity="0"/><stop offset=".5" stop-color="${ink}" stop-opacity=".13"/></linearGradient></defs>
    <path d="${F.o}" fill="${ink}"/><path d="${F.t}" fill="url(#${id}t)"/><path d="${F.f}" fill="url(#${id}f)" stroke="#FFFFFF" stroke-opacity=".9" stroke-width="1.1"/>
    <path d="${F.f}" fill="url(#${id}s)"/>`;
}

const DUPC={'New York':'NY','Los Angeles':'LA'};
const cn=t=>t?(DUPC[t.city]?DUPC[t.city]+' '+t.name:t.city):'';
/* a quote's bar wears the color of the team its speaker belongs to (read from the attribution line); no team, no change */
function qSty(z){const r=(z&&z[1])||'';let b=null,bl=0;if(!G||!r)return '';
  G.teams.forEach(t=>{[cn(t),t.city+' '+t.name,t.name].forEach(k=>{if(k&&k.length>bl&&r.includes(k)){b=t;bl=k.length;}});});
  return b?` style="border-left-color:${fxCol(b)}"`:'';}
const badge=(t,cls='')=>`<span class="badge logo ${cls}" title="${t.city} ${t.name}">${logoSVG(t)}</span>`;
const tierP=o=>o>=88?1:o>=80?2:o>=74?3:o>=68?4:o>=60?5:6,tierT=o=>o>=80?1:o>=76?2:o>=72?3:o>=68?4:o>=64?5:6;
const ovrCls=o=>'q'+tierP(o);
/* in-season rating change badge (resets each offseason) */
const ovrS=(p,v)=>{v=v??p.ovr;const d=p&&p.sd;return d?`<span class="sdw">${v}<span class="sdl ${d>0?'sdu':'sdd'}"><span class="sdt"></span><span class="sdn">${Math.abs(d)}</span></span></span>`:String(v);};
function phaseLabel(){
  return {regular:`${G.year} · Week ${Math.min(G.week+1,G.sched.length)} of ${G.sched.length}`,playoffs:`${G.year} Playoffs`,done:`${G.year} season final`,
    resign:`${G.year} Re-signing`,fa:`${G.year} Free agency`,draft:`${G.year} Draft`,final:`${G.year} Final roster`}[G.phase];
}
const ICONS={
  home:'<svg viewBox="0 0 24 24"><path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-5h4v5"/></svg>',
  league:'<svg viewBox="0 0 24 24"><path d="M7 4h10v5a5 5 0 01-10 0z"/><path d="M7 6H4a3 3 0 003 4M17 6h3a3 3 0 01-3 4M12 14v3M8 21h8M9 17h6"/></svg>',
  market:'<svg viewBox="0 0 24 24"><path d="M3 12V4h8l10 10-8 7z"/><circle cx="7.5" cy="8" r="1.4"/></svg>',
  team:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M9 10h6M9 14h6M9 18h3"/></svg>',
  history:'<svg viewBox="0 0 24 24"><path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11M9 8h6"/></svg>'};

function render(){
  /* a new phase opens behind a title card: it fades in over the old screen, the new one is drawn underneath, then it lifts */
  const keepX={};document.querySelectorAll('.chips[data-key]').forEach(el=>{keepX[el.dataset.key]=el.scrollLeft;});
  const sgw=document.querySelector('.sg-wrap'),sgp=sgw?[sgw.scrollTop,sgw.scrollLeft]:null;
  MAIN_NEW=false;
  const mo0=moBefore();
  renderInner();if(MAIN_NEW&&document.querySelector('.nw-tk')){fitTickerSoon();tkSetup();}if(sgp){const w2=document.querySelector('.sg-wrap');if(w2){w2.scrollTop=sgp[0];w2.scrollLeft=sgp[1];}}if(UI.toBracket){UI.toBracket=0;const bx=document.querySelector('.bz');if(bx)window.scrollTo(0,bx.getBoundingClientRect().top+document.body.scrollTop-56);else window.scrollTo(0,0);}document.body.classList.toggle('dnight',!!(G&&G.user!=null&&G.user>=0&&G.phase==='draft'&&UI.tab==='home'&&!UI.live));
  document.querySelectorAll('.chips[data-key]').forEach(el=>{if(keepX[el.dataset.key]!=null)el.scrollLeft=keepX[el.dataset.key];});
  if(document.body.classList.contains('fitpg')&&!document.querySelector('#main>.wrap.gmx,#main>.wrap.slx'))document.body.classList.remove('fitpg');
  bodyLockSync();
  try{moAfter(mo0);}catch(e){softErr('moAfter',e);}
}
