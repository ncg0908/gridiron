/* ===================== attributes ===================== */
/* Position-specific ratings (unique per position) and universal trait weights (all 7 traits for every position).
   For each position, sum(POS_ATTR weights) + sum(TRAIT_W weights) === 1.00. */
const POS_ATTR={
  QB:[['thp','Throw power',.17],['sac','Short accuracy',.15],['mac','Medium accuracy',.15],['dac','Deep accuracy',.13],['pkt','Pocket presence',.09],['awr','Awareness',.09],['tor','Throw on the run',.07]],
  RB:[['bcv','Ball-carrier vision',.15],['btk','Break tackle',.13],['elu','Elusiveness',.12],['car','Carrying',.11],['cth','Catching',.07],['pbk','Pass block',.06]],
  WR:[['rte','Route running',.19],['cth','Catching',.17],['rls','Release',.09],['cit','Catch in traffic',.09],['spc','Spectacular catch',.07]],
  TE:[['cth','Catching',.17],['rbk','Run blocking',.15],['rte','Route running',.13],['cit','Catch in traffic',.11],['pbk','Pass blocking',.09],['awr','Awareness',.07]],
  OL:[['pbk','Pass blocking',.26],['rbk','Run blocking',.24],['ibk','Impact blocking',.09],['awr','Awareness',.09]],
  DL:[['bsh','Block shedding',.19],['pmv','Power moves',.17],['fmv','Finesse moves',.15],['pur','Pursuit',.09],['tak','Tackling',.09]],
  LB:[['tak','Tackling',.16],['prc','Play recognition',.15],['pur','Pursuit',.13],['zcv','Zone coverage',.11],['bsh','Block shedding',.09],['awr','Awareness',.07],['hpw','Hit power',.06]],
  CB:[['mcv','Man coverage',.20],['zcv','Zone coverage',.16],['prs','Press',.09],['prc','Play recognition',.08],['cth','Ball skills',.07]],
  S:[['zcv','Zone coverage',.18],['prc','Play recognition',.15],['tak','Tackling',.13],['mcv','Man coverage',.10],['hpw','Hit power',.08],['awr','Awareness',.07],['cth','Ball skills',.05]],
  K:[['kac','Kick accuracy',.42],['kpw','Kick power',.40],['awr','Composure',.08]],
  P:[['kpw','Kick power',.44],['kac','Kick accuracy',.38],['awr','Composure',.08]]};
const TRAIT_W={
  QB:{spd:.04,acc:.02,agi:.025,str:.015,tgh:.025,dsc:.02,ret:.005},
  RB:{spd:.13,acc:.08,agi:.055,str:.03,tgh:.03,dsc:.015,ret:.02},
  WR:{spd:.16,acc:.075,agi:.065,str:.02,tgh:.025,dsc:.02,ret:.025},
  TE:{spd:.08,acc:.03,agi:.02,str:.105,tgh:.02,dsc:.02,ret:.005},
  OL:{spd:.01,acc:.015,agi:.05,str:.175,tgh:.03,dsc:.035,ret:.005},
  DL:{spd:.05,acc:.04,agi:.025,str:.14,tgh:.025,dsc:.025,ret:.005},
  LB:{spd:.095,acc:.035,agi:.025,str:.03,tgh:.02,dsc:.02,ret:.005},
  CB:{spd:.16,acc:.075,agi:.06,str:.02,tgh:.025,dsc:.035,ret:.025},
  S:{spd:.105,acc:.035,agi:.025,str:.02,tgh:.02,dsc:.02,ret:.015},
  K:{spd:.005,acc:.005,agi:.01,str:.03,tgh:.02,dsc:.025,ret:.005},
  P:{spd:.008,acc:.007,agi:.015,str:.03,tgh:.015,dsc:.02,ret:.005}};
const CORE_TRAIT={QB:new Set(),RB:new Set(['spd','acc','agi','str']),WR:new Set(['spd','acc','agi']),TE:new Set(['spd','str']),OL:new Set(['str','agi']),DL:new Set(['str','spd','acc']),LB:new Set(['spd']),CB:new Set(['spd','acc','agi']),S:new Set(['spd']),K:new Set(),P:new Set()};
const RET_PEN={RB:0,WR:0,CB:0,S:6,QB:12,TE:10,LB:10,K:14,P:14,OL:16,DL:18};
const PHYS=[['spd','Speed'],['acc','Acceleration'],['agi','Agility'],['str','Strength'],['tgh','Toughness']];
const PHYS_K=new Set(PHYS.map(x=>x[0]));
const PHYS_BASE={QB:{spd:68,acc:72,agi:70,str:60},RB:{str:66},WR:{str:56},TE:{acc:72,agi:68},OL:{spd:50,acc:58},DL:{agi:64},LB:{str:72,acc:80,agi:72},CB:{str:52},S:{str:62,acc:82,agi:78},K:{spd:52,acc:54,agi:56,str:46},P:{spd:52,acc:54,agi:56,str:50}};
const SIZE={QB:[75,222],RB:[70,212],WR:[73,198],TE:[77,252],OL:[77,314],DL:[76,292],LB:[74,240],CB:[71,192],S:[72,206],K:[72,196],P:[74,212]};
const ATTR_AGE={spd:-1.6,acc:-1.4,agi:-1.2,awr:1,prc:1,pkt:.8,bcv:.6,rte:.5};
const attrAgeOff=(k,age)=>{const f=ATTR_AGE[k];if(!f)return 0;const ag=age-28;return f*(f<0?Math.max(0,ag+1):clamp(ag+3,-4,6));};
/* expected baseline for position-bounded attributes so realistic physical ranges (e.g. OL speed ~50, WR strength ~56,
   Toughness ~74, Discipline ~75, Returns per RET_PEN, RB pass blocking ~60) translate cleanly onto the OVR scale */
function traitExp(pos,k,bOvr,age){
  const core=CORE_TRAIT[pos],pb=PHYS_BASE[pos]||{},TW=TRAIT_W[pos]||{};
  if(k==='tgh')return 74-Math.max(0,age-30)*2;
  if(k==='dsc')return 70+(pos==='K'||pos==='P'?6:0)+clamp(age-22,0,10)*1.1;
  if(k==='ret'){
    const eS=traitExp(pos,'spd',bOvr,age),eG=traitExp(pos,'agi',bOvr,age),eA=traitExp(pos,'acc',bOvr,age);
    return eS*.45+eG*.3+eA*.25-12-(RET_PEN[pos]??12);
  }
  if(pos==='RB'&&k==='pbk')return 58+(bOvr-70)*.35+(traitExp(pos,'str',bOvr,age)-66)*.35+clamp(age-24,-2,6)*.8;
  if(pos==='QB'){
    const eSp=74.35+(bOvr-75)*.08-Math.max(0,age-27)*1.6;
    if(k==='spd'||k==='agi')return eSp;
    if(k==='acc')return 72+(eSp-72)*.75;
    if(k==='str')return 64;
  }
  if(core&&core.has(k)){
    const S1=[...POS_ATTR[pos].filter(x=>!(pos==='RB'&&x[0]==='pbk')),...PHYS.filter(([pk])=>core.has(pk)).map(([pk,pl])=>[pk,pl,TW[pk]||0])];
    const sw=S1.reduce((s,x)=>s+x[2],0)||1,am=S1.reduce((s,x)=>s+attrAgeOff(x[0],age)*x[2],0)/sw;
    return bOvr+attrAgeOff(k,age)-am;
  }
  return (pb[k]??70)+(bOvr-70)*.25+(ATTR_AGE[k]?ATTR_AGE[k]*Math.max(0,age-27):0);
}
function attrs(p,ovr){
  const bOvr=ovr??p.bOvr??p.ovr,pos=p.pos,L=POS_ATTR[pos],TW=TRAIT_W[pos]||{},core=CORE_TRAIT[pos]||new Set(),r=seeded(p.id*13+5);
  /* 1:1 talent-scaled attributes (position skills excluding RB pass-block + core physical traits for this position).
     Deterministic age curve is mean-neutralized across 1:1 attributes so aging reshapes profile without double-penalizing OVR,
     while individual random rolls are preserved so strong/weak skills and traits genuinely move p.ovr. */
  const S1=[...L.filter(x=>!(pos==='RB'&&x[0]==='pbk')),...PHYS.filter(([k])=>core.has(k)).map(([k,l])=>[k,l,TW[k]||0])];
  const raw=S1.map(([k,l,w])=>({k,l,w,o:(r()-.5)*18+(r()-.5)*6,ao:attrAgeOff(k,p.age)}));
  const sw=raw.reduce((s,a)=>s+a.w,0)||1,ageMean=raw.reduce((s,a)=>s+a.ao*a.w,0)/sw;
  const list=raw.map(a=>({k:a.k,l:a.l,w:a.w,v:clamp(Math.round(bOvr+a.o+a.ao-ageMean),25,99)}));
  const has=new Set(S1.map(a=>a[0]));
  const phys=PHYS.filter(([k])=>!has.has(k)).map(([k,l])=>{let v;
    if(k==='tgh')v=clamp(Math.round(74+(r()-.5)*30-Math.max(0,p.age-30)*2),40,99);
    else v=clamp(Math.round(((PHYS_BASE[pos]||{})[k]??70)+(bOvr-70)*.25+(r()-.5)*14+(ATTR_AGE[k]?ATTR_AGE[k]*Math.max(0,p.age-27):0)),25,99);
    return {k,l,v};});
  const sz=SIZE[pos],ht=sz[0]+Math.round((r()-.5)*4),wt=sz[1]+Math.round((r()-.5)*26);
  /* a quarterback's legs are his own trait, not a by-product of how well he throws: most are pocket passers, about a third move
     well, and roughly one in six is a true dual threat. Speed fades with age as usual */
  if(pos==='QB'){const m=seeded(p.id*29+11),u=m(),base=u<.48?60+m()*13:u<.83?72+m()*11:84+m()*12,ag=Math.max(0,p.age-27)*1.6;
    const sp=clamp(Math.round(base+(bOvr-75)*.08-ag),40,99),ag2=clamp(Math.round(sp+(m()-.5)*12),40,99);
    phys.forEach(x=>{if(x.k==='spd')x.v=sp;else if(x.k==='agi')x.v=ag2;});}
  /* one body, one set of physical tools: burst and quickness follow speed (a fast player is rarely slow off the mark), strength follows frame */
  {const m=seeded(p.id*37+3),get=k=>list.find(x=>x.k===k)||phys.find(x=>x.k===k),
      eS=pos==='QB'?72:traitExp(pos,'spd',bOvr,p.age),eA=pos==='QB'?72:traitExp(pos,'acc',bOvr,p.age),eG=traitExp(pos,'agi',bOvr,p.age),
      sd=get('spd'),dS=sd?sd.v-eS:0,n=()=>(m()-.5)*2;
    if(pos==='QB'){const st=get('str');if(st)st.v=clamp(Math.round(64+(wt-222)*.25+n()*11),45,92);}
    const a=get('acc');if(a&&sd)a.v=clamp(Math.round(eA+dS*.75+n()*5),25,99);
    const g=get('agi');if(g&&sd&&pos!=='QB')g.v=clamp(Math.round((core.has('agi')?g.v*.5+(eG+dS*.6)*.5:eG+dS*.6)+n()*4),25,99);
    const st=get('str');if(st&&pos!=='QB'&&!core.has('str'))st.v=clamp(Math.round(st.v+(wt-sz[1])*.3),25,99);}
  /* universal traits: every position shares the same seven traits (Speed, Accel, Agility, Strength, Tough, Discipline, Returns).
     RB pass blocking sits with RB ratings and carries its own OVR weight */
  const ext=[];{const m=seeded(p.id*53+19),n=()=>(m()-.5)*2,get=k=>{const x=list.find(y=>y.k===k)||phys.find(y=>y.k===k);return x?x.v:70;};
    const d0=n(),r0=n(),b0=n();
    ext.push({k:'dsc',l:'Discipline',v:clamp(Math.round(70+(pos==='K'||pos==='P'?6:0)+clamp(p.age-22,0,10)*1.1+d0*15),35,99)});
    ext.push({k:'ret',l:'Returning',v:clamp(Math.round(get('spd')*.45+get('agi')*.3+get('acc')*.25-12+r0*13-(RET_PEN[pos]??12)),25,99)});
    if(pos==='RB'){const pbkDef=L.find(x=>x[0]==='pbk');list.push({k:'pbk',l:'Pass block',w:pbkDef?pbkDef[2]:.06,v:clamp(Math.round(58+(bOvr-70)*.35+(get('str')-66)*.35+clamp(p.age-24,-2,6)*.8+b0*13),30,95)});}}
  return {list,phys,ext,ht,wt};
}
function calcOvrFromAttrs(pos,age,bOvr,A){
  const L=POS_ATTR[pos],TW=TRAIT_W[pos],core=CORE_TRAIT[pos];
  if(!L||!TW)return clamp(Math.round(bOvr),35,99);
  let sum=0;
  L.forEach(([k,,w])=>{const v=A[k]??bOvr;const eff=(pos==='RB'&&k==='pbk')?bOvr+(v-traitExp(pos,k,bOvr,age)):v;sum+=eff*w;});
  Object.entries(TW).forEach(([k,w])=>{const v=A[k]??bOvr;const eff=core&&core.has(k)?v:bOvr+(v-traitExp(pos,k,bOvr,age));sum+=eff*w;});
  return clamp(Math.round(sum),35,99);
}
function calcOvr(p,bOvr){
  if(!p||p.id<0||!POS_ATTR[p.pos])return p?p.ovr:50;
  bOvr=bOvr??p.bOvr??p.ovr;
  const a=attrs(p,bOvr),A={};
  a.list.forEach(x=>A[x.k]=x.v);a.phys.forEach(x=>A[x.k]=x.v);(a.ext||[]).forEach(x=>A[x.k]=x.v);
  return calcOvrFromAttrs(p.pos,p.age,bOvr,A);
}
function syncOvr(p){
  if(!p||p.id<0||!POS_ATTR[p.pos])return p?p.ovr:50;
  if(p.bOvr==null)p.bOvr=p.ovr;
  p.ovr=calcOvr(p,p.bOvr);
  if(typeof ATW!=='undefined')ATW.delete(p);
  return p.ovr;
}
function shiftOvr(p,d){
  if(!p||!d)return 0;
  if(p.bOvr==null)p.bOvr=p.ovr;
  const o0=p.ovr,tgt=clamp(o0+d,35,99);
  if(tgt===o0)return 0;
  const dir=tgt>o0?1:-1;
  p.bOvr=clamp(p.bOvr+d,25,112);
  let o=calcOvr(p,p.bOvr),guard=0;
  while((dir>0?o<tgt:o>tgt)&&guard++<15){const nb=clamp(p.bOvr+dir,25,112);if(nb===p.bOvr)break;p.bOvr=nb;o=calcOvr(p,p.bOvr);}
  p.ovr=o;if(typeof ATW!=='undefined')ATW.delete(p);
  return p.ovr-o0;
}
/* an attribute on the same scale as the player's overall: listed position skills and core physical tools already are;
   position-bounded traits are measured against what is normal for the position, so the sim can weigh a fast lineman or a strong corner without shifting league averages */
function rel(p,k){if(!p||p.id<0)return av(p,k);const raw=AT(p)[k];if(raw==null)return p.ovr;const v=raw,pos=p.pos,core=CORE_TRAIT[pos];
  if((POS_ATTR[pos]||[]).some(x=>x[0]===k)&&!(pos==='RB'&&k==='pbk'))return v;
  if(core&&core.has(k))return v;
  if(k==='tgh'||k==='dsc'||k==='ret'||(pos==='RB'&&k==='pbk'))return p.ovr+(v-traitExp(pos,k,p.bOvr??p.ovr,p.age));
  const e=pos==='QB'&&(k==='spd'||k==='agi'||k==='acc')?72:pos==='QB'&&k==='str'?64:((PHYS_BASE[pos]||{})[k]??70)+(p.ovr-70)*.25;return p.ovr+(v-e);}
const ATTR_S={thp:'Arm',sac:'Short acc',mac:'Mid acc',dac:'Deep acc',tor:'On the run',pkt:'Pocket',awr:'Awareness',car:'Carrying',bcv:'Vision',btk:'Break tkl',elu:'Elusive',cth:'Catching',rte:'Routes',rls:'Release',cit:'Traffic',spc:'Spectacular',rbk:'Run block',pbk:'Pass block',ibk:'Impact blk',pmv:'Power',fmv:'Finesse',bsh:'Shed',pur:'Pursuit',tak:'Tackling',prc:'Play rec',zcv:'Zone',hpw:'Hit power',mcv:'Man',prs:'Press',kpw:'Kick power',kac:'Accuracy'};
const TRAIT_S={spd:'Speed',acc:'Accel',agi:'Agility',str:'Strength',tgh:'Tough',dsc:'Discipline',ret:'Returns'};
const toughness=p=>{const a=attrs(p);const t=a.phys.find(x=>x.k==='tgh');return t?t.v:75;};
/* rating tiles: four to a row, but exactly five sit on one row (no single tile left hanging), with labels shrunk to fit */
const tgrid=(L,fill)=>{const f=L.length===5,lab=x=>f&&x[2]&&x[2].length<x[0].length&&x[0].toLowerCase().startsWith(x[2].toLowerCase().slice(0,4))?x[2]:x[0];
  return `<div class="tg${f?' tg5':''}"${f?` style="--n:${Math.max(...L.map(x=>lab(x).length))}"`:''}>${L.map(x=>`<div class="tc" style="${fill(x[1])}"><span>${lab(x)}</span><b>${x[1]}</b><i></i></div>`).join('')}</div>`;};
function ratingsPanel(p){
  const prospect=prosNow().includes(p),sOvr=prospect?Math.round((p.lo+p.hi)/2):p.ovr;
  const bOvr=prospect?(p.bOvr!=null?p.bOvr+(sOvr-p.ovr):sOvr):(p.bOvr??p.ovr),a=attrs(p,bOvr);
  /* compact: position ratings (most important first), universal traits as small tiles, one legend line */
  const fill=v=>`--w:${v}%;--c:var(--q${tierP(v)})`;
  const traits=[...PHYS.map(([k])=>a.list.find(x=>x.k===k)||a.phys.find(x=>x.k===k)).filter(Boolean),...(a.ext||[])];
  const legend=[traits.some(x=>x.k==='tgh')&&'Tough: injuries',traits.some(x=>x.k==='dsc')&&'Discipline: flags',traits.some(x=>x.k==='ret')&&'Returns: kicks'].filter(Boolean);
  return `<div><div class="ahd"><span class="eyebrow">${p.pos} ratings${prospect?' (scouted)':''}</span></div>
    ${tgrid(a.list.filter(x=>!PHYS_K.has(x.k)).sort((x,y)=>y.w-x.w).map(x=>[x.l.length<=11?x.l:(ATTR_S[x.k]||x.l),x.v,ATTR_S[x.k]]),fill)}</div>
    <div><div class="eyebrow" style="margin-bottom:6px">Traits</div>
    ${tgrid(traits.map(x=>[TRAIT_S[x.k]||x.l,x.v]),fill)}
    ${legend.length?oneLine(legend.join(' · '),'tlg','11.5',2.05):''}</div>`;
}

