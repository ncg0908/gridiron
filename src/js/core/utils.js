/* ===================== utils ===================== */
/* Something failed that the game can carry on without. Say so in the console (once per place) instead of hiding it;
   the first 40 are kept in softErr.log so a bug report can include them. */
function softErr(where,e){const L=softErr.log||(softErr.log=[]);if(L.some(x=>x.where===where))return;
  if(L.length<40)L.push({where,msg:String(e&&e.message||e)});if(typeof console!=='undefined')console.warn('[Gridiron] '+where+' failed:',e);}
const R=Math.random;
const ri=(a,b)=>a+Math.floor(R()*(b-a+1));
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gauss=()=>{let u=0;for(let i=0;i<6;i++)u+=R();return (u-3)/0.7071;};
const pick=a=>a[Math.floor(R()*a.length)];
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
const r2=x=>Math.round(x*100)/100;
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const money=x=>(x<0?'−':'')+'$'+(Math.abs(x)>=10?Math.abs(x).toFixed(1):Math.abs(x).toFixed(2))+'M';
function wpick(arr,wts){const w=wts.slice(0,arr.length);const tot=w.reduce((s,x)=>s+x,0);let x=R()*tot;for(let i=0;i<arr.length;i++){x-=w[i];if(x<=0)return arr[i];}return arr[arr.length-1];}

let G=null;
const UI={teamPos:'All',sheetStack:[],market:'fa',histView:'teams',tab:'home',rosterPos:'All',faPos:'All',draftPos:'All',league:'power',trade:{tid:null,mine:[],theirs:[],mineP:[],theirsP:[]},sheet:null};
const KEY='gridiron-front-office-v1';
async function exportSave(){
  const data=JSON.stringify(G),name=`gridiron-${G.teams[G.user]?T(G.user).abbr.toLowerCase():'gm'}-${G.year}.json`;
  try{const f=new File([data],name,{type:'application/json'});if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:'Gridiron Football League save'});return;}}catch(e){if(e&&e.name==='AbortError')return;}
  try{const u=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);}
  catch(e){warn('Export is not supported here.');}
}
function importSaveFile(file){
  if(!file)return;const rd=new FileReader(),old=G;
  rd.onload=()=>{const UI0={tab:UI.tab,menu:UI.menu,sheet:UI.sheet,sheetStack:UI.sheetStack};try{const g=JSON.parse(rd.result);if(!g||g.v!==1||!Array.isArray(g.teams)||!g.teams.length||!Array.isArray(g.players))throw new Error('not a Gridiron save');
    /* the shape everything else relies on: a known phase, a year, a schedule, and a GM seat that exists (or none / out of work) */
    if(!['regular','playoffs','done','resign','fa','draft','final'].includes(g.phase)||!Number.isFinite(g.year)||!Array.isArray(g.sched)||!(g.user==null||g.user===-1||(Number.isInteger(g.user)&&g.teams[g.user])))throw new Error('damaged save');
    if(!Array.isArray(g.news))g.news=[];
    G=g;resetCaches();migrateSave();UI.sheet=null;UI.sheetStack=[];UI.tab='home';UI.menu=false;render();}   /* a test draw: a save that can't be shown is refused before it replaces anything */
    catch(e){G=old;resetCaches();try{Object.assign(UI,UI0);render();}catch(e2){softErr('restoring the screen after a failed load',e2);}warn("That file isn't a Gridiron save.");return;}   /* a file that fails to load leaves the current league as it was */
    clearTimers();zGen++;SAVE_Z=false;zDirty=false;Object.assign(UI,{trade:{tid:null,mine:[],theirs:[],mineP:[],theirsP:[]},offCache:{},offMemo:[],sheet:null,sheetStack:[],live:null,awOpen:false,dLive:false,tab:'home',menu:false,startGo:false,confirmFresh:false,welcome:false,jobPool:null,jobView:null,slotWin:null,slotSel:null,lotShow:null,coverOpen:false,poAnim:null,poMoment:null,poFresh:false});
    save();render();if(G.away&&G.away.stage==='sim')awayT=setTimeout(awayRun,400);window.scrollTo(0,0);};
  rd.readAsText(file);
}
/* saving: small saves go straight to storage as JSON. Big dynasties (past ~1.8M characters) are gzip-compressed with the browser's own
   CompressionStream and packed 15 bits per character, about 8x smaller, so a 50-year league still fits the ~5MB storage limit */
const ZP='\u0002GZ1:',zOK=()=>typeof CompressionStream!=='undefined'&&typeof DecompressionStream!=='undefined';
let SAVE_Z=false,zBusy=false,zDirty=false,zGen=0;
function zPack(b){try{if(typeof TextDecoder!=='undefined'){const o=new Uint16Array(Math.ceil(b.length*8/15)+1);let acc=0,n=0,k=0;
    for(let i=0;i<b.length;i++){acc=(acc<<8)|b[i];n+=8;if(n>=15){n-=15;o[k++]=((acc>>n)&0x7FFF)+0x20;acc&=(1<<n)-1;}}
    if(n>0)o[k++]=((acc<<(15-n))&0x7FFF)+0x20;return ZP+b.length+':'+new TextDecoder('utf-16le').decode(o.subarray(0,k));}}catch(e){/* harmless: no TextDecoder: the slower packer below does the same job */}
  return zPack0(b);}
function zPack0(b){const out=[];let acc=0,n=0,ch=[];for(let i=0;i<b.length;i++){acc=(acc<<8)|b[i];n+=8;if(n>=15){n-=15;ch.push(((acc>>n)&0x7FFF)+0x20);acc&=(1<<n)-1;if(ch.length>=8192){out.push(String.fromCharCode.apply(null,ch));ch=[];}}}
  if(n>0)ch.push(((acc<<(15-n))&0x7FFF)+0x20);out.push(String.fromCharCode.apply(null,ch));return ZP+b.length+':'+out.join('');}
function zUnpack(s){const i=s.indexOf(':',ZP.length),len=+s.slice(ZP.length,i),b=new Uint8Array(len);let acc=0,n=0,j=0;
  for(let k=i+1;k<s.length&&j<len;k++){acc=(acc<<15)|(s.charCodeAt(k)-0x20);n+=15;while(n>=8&&j<len){n-=8;b[j++]=(acc>>n)&255;}acc&=(1<<n)-1;}return b;}
async function zEnc(str){const st=new Blob([str]).stream().pipeThrough(new CompressionStream('gzip'));return zPack(new Uint8Array(await new Response(st).arrayBuffer()));}
async function zDec(s){const st=new Blob([zUnpack(s)]).stream().pipeThrough(new DecompressionStream('gzip'));return JSON.parse(await new Response(st).text());}
function saveFull(){if(!UI.saveWarned){UI.saveWarned=1;warn('Storage is full, so the latest progress could not be saved. Export your save from the front office menu to keep a copy.');}}
function zSave(){if(!G||G.user==null)return;if(zBusy){zDirty=true;return;}zBusy=true;zDirty=false;const gen=zGen,str=JSON.stringify(G);
  zEnc(str).then(z=>{if(gen!==zGen)return;try{localStorage.setItem(KEY,z);UI.saveWarned=0;}catch(e){saveFull();}}).catch(()=>{if(gen!==zGen)return;try{localStorage.setItem(KEY,str);}catch(e){saveFull();}}).finally(()=>{zBusy=false;if(zDirty)zSave();});}   /* zDirty is cleared whenever zGen moves on, so a request still pending belongs to the league in play now */
function save(){if(!G||G.user==null)return;
  if(!SAVE_Z){let str;try{str=JSON.stringify(G);if(str.length<1.8e6||!zOK()){localStorage.setItem(KEY,str);return;}}catch(e){/* harmless: storage full: the smaller saves below are tried next */}
    if(zOK())SAVE_Z=true;}
  if(SAVE_Z){zSave();return;}
  /* no compression available and storage is full: drop old replays (keep the 3 most recent user games), then old box scores, then retry */
  const put=()=>{localStorage.setItem(KEY,JSON.stringify(G));return true;};
  try{const ug=allGames().filter(g=>g.plays);ug.slice(0,Math.max(0,ug.length-3)).forEach(g=>delete g.plays);put();return;}catch(e){/* harmless: still too big: the next, smaller save is tried */}
  try{allGames().filter(g=>g.box&&g.id!==G.lastGame).forEach(g=>{delete g.box;delete g.plays;});(G.recaps||[]).splice(0,Math.max(0,(G.recaps||[]).length-4));put();return;}catch(e){/* harmless: still too big: the next, smaller save is tried */}
  saveFull();
}
function load(){try{const s=localStorage.getItem(KEY);if(s&&!s.startsWith(ZP)){const g=JSON.parse(s);if(g&&g.v===1)return g;}}catch(e){softErr('reading the save',e);}return null;}

