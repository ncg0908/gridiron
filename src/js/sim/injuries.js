/* ===================== injuries & suspensions ===================== */
const out=p=>!!((p.inj&&p.inj.wks>0)||(p.sus&&p.sus.g>0));
const INJ_TYPES=[[1,['ankle sprain','bruised ribs','shoulder stinger','hamstring tightness','concussion']],[3,['hamstring strain','knee sprain','groin strain','rib fracture','concussion']],
  [6,['high ankle sprain','MCL sprain','broken hand','hamstring tear','shoulder separation']],[12,['broken collarbone','meniscus tear','broken fibula','Lisfranc sprain']],[99,['torn ACL','torn Achilles','broken leg','torn pectoral']]];
const SUSP=[['violating the league\'s substance-abuse policy',[2,3,4]],['violating the personal conduct policy',[2,3,4,6]],['a performance-enhancing drug violation',[4,6]],['an illegal hit on a defenseless player',[1,2],1],['repeated unsportsmanlike conduct',[1,2]],['an off-field arrest',[3,4,6,8]],['an off-field arrest',[3,4,6,8]]];
const tghC=new Map();
const tghOf=p=>{const k=p.id*100+p.age;if(!tghC.has(k)){if(tghC.size>4000)tghC.clear();tghC.set(k,toughness(p));}return tghC.get(k);};
function injure(p,fresh){
  const wks=wpick([1,2,3,4,6,8,12,99],[34,24,14,9,7,5,3,4]),t=pick(INJ_TYPES.find(x=>wks<=x[0])[1]);
  p.inj={t,wks,y:G.year,fresh:!!fresh};
  if(wks>=12&&p.pot>p.ovr&&R()<.5)p.pot=Math.max(p.ovr,p.pot-ri(1,wks>=99?5:3));   /* serious injuries can cost a young player part of his ceiling */
  (G.wkEv=G.wkEv||[]).push({k:'inj',pid:p.id,tid:p.tid,wks,t});
  if(p.tid===G.user)addNews(`${p.pos} ${fname(p)} suffered ${an(t)}${wks>=99?' and is out for the season':` and is out ${wks} week${wks===1?'':'s'}`}.`);
  return p.inj;
}
function suspend(p,fresh){
  const opts=SUSP.filter(s=>!s[2]||DEF_POS.includes(p.pos)),s=pick(opts);let g=pick(s[1]),why=s[0],inc=null;
  if(why==='an off-field arrest'&&typeof mkIncident==='function'){inc=mkIncident(p);g=inc.g;why=INC[inc.k].why;}
  p.sus={why,g,y:G.year,fresh:!!fresh,...(inc?{inc}:{})};p.susN=(p.susN||0)+1;
  (G.wkEv=G.wkEv||[]).push({k:'sus',pid:p.id,tid:p.tid,g,why,...(inc?{inc}:{})});
  addNews(`The league suspended ${p.pos} ${fname(p)} (${T(p.tid).abbr}) ${g} game${g===1?'':'s'} for ${why}.`);
}
function randomSuspensions(prob){
  if(R()>=prob)return;
  const pool=G.players.filter(p=>p.tid!=null&&!out(p));const p=pick(pool);if(p)suspend(p,false);
}
function tickStatus(played){   /* played: in the playoffs, the teams that took the field (a suspension is served only in games the team plays) */
  G.players.forEach(p=>{
    if(p.inj){if(p.inj.fresh)p.inj.fresh=false;else if(p.inj.wks<99){p.inj.wks--;if(p.inj.wks<=0){if(p.tid===G.user)addNews(`${p.pos} ${fname(p)} is back from his ${p.inj.t}.`);delete p.inj;}}}
    if(p.sus){if(p.sus.fresh)p.sus.fresh=false;else if(!played||played.has(p.tid)){p.sus.g--;if(p.sus.g<=0)delete p.sus;}}
  });
}
const statusTag=p=>p.inj&&p.inj.wks>0?`<span class="stt inj">${p.inj.wks>=99?'OUT · season':'OUT '+p.inj.wks+'w'}</span>`:p.sus&&p.sus.g>0?`<span class="stt sus">SUSP ${p.sus.g}g</span>`:'';
const statusLine=p=>p.inj&&p.inj.wks>0?`Injured: ${p.inj.t}, ${p.inj.wks>=99?'out for the season':`out ${p.inj.wks} more week${p.inj.wks===1?'':'s'}`}`:p.sus&&p.sus.g>0?`Suspended ${p.sus.g} more game${p.sus.g===1?'':'s'} for ${p.sus.why}`:'';

