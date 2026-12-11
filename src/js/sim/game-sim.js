/* ===================== game sim (play by play) ===================== */
/* individual ratings in the sim: every play reads the players' own attributes, not just their overalls */
const ATC=new Map();
/* the hot path: a per-player-object shortcut (checked against base rating and age, the only inputs that change) in front of the keyed cache */
const ATW=new WeakMap();
function AT(p){if(!p||p.id<0||p.age==null)return {};const bo=p.bOvr??p.ovr,w=ATW.get(p);if(w&&w.o===bo&&w.a===p.age)return w.v;
  const k=p.id+'|'+bo+'|'+p.age;let o=ATC.get(k);
  if(!o){if(ATC.size>6000)ATC.clear();const a=attrs(p,bo);o={};a.list.forEach(x=>o[x.k]=x.v);a.phys.forEach(x=>o[x.k]=x.v);(a.ext||[]).forEach(x=>o[x.k]=x.v);ATC.set(k,o);}
  ATW.set(p,{o:bo,a:p.age,v:o});return o;}
const av=(p,k)=>{const v=AT(p)[k];return v==null?(p?p.ovr:50):v;};
/* pass rush: a lineman wins with his best move, helped by his second move and his get-off (speed, burst); a linebacker with pursuit, speed and pop */
const rushV=p=>p.pos==='DL'?Math.max(av(p,'pmv'),av(p,'fmv'))*.45+Math.min(av(p,'pmv'),av(p,'fmv'))*.25+rel(p,'spd')*.1+rel(p,'acc')*.2-1.5:p.pos==='LB'?av(p,'pur')*.4+rel(p,'spd')*.25+rel(p,'acc')*.15+av(p,'hpw')*.2:rel(p,'spd')*.5+rel(p,'hpw')*.5;
function unitRatings(tid){
  const r=teamRatings(tid),S=r.st1,o=pos=>avg(S[pos].map(p=>p.ovr)),m=(pos,f)=>avg(S[pos].map(f));
  /* every composite is built from attributes on the overall's scale (rel), so a unit's style shows up without moving league averages */
  r.pblkA=m('OL',p=>av(p,'pbk')*.68+rel(p,'str')*.14+rel(p,'agi')*.1+rel(p,'awr')*.08)*.88+m('TE',p=>rel(p,'pbk'))*.12;   /* the tight end stays in to help */
  r.rblkA=m('OL',p=>av(p,'rbk')*.55+rel(p,'str')*.2+rel(p,'ibk')*.15+rel(p,'agi')*.1)*.82+m('TE',p=>rel(p,'rbk')*.7+rel(p,'str')*.3)*.18;
  r.rushA=m('DL',rushV)*.7+m('LB',rushV)*.3;
  r.stopA=m('DL',p=>av(p,'bsh')*.5+av(p,'tak')*.15+rel(p,'str')*.2+av(p,'pur')*.15)*.55+m('LB',p=>av(p,'tak')*.3+av(p,'pur')*.2+av(p,'prc')*.2+rel(p,'bsh')*.2+rel(p,'str')*.1)*.45;
  r.purA=m('LB',p=>av(p,'pur')*.4+rel(p,'spd')*.2+rel(p,'acc')*.15+rel(p,'agi')*.1+rel(p,'awr')*.15)*.5+m('S',p=>rel(p,'spd')*.35+rel(p,'acc')*.2+rel(p,'agi')*.2+av(p,'tak')*.25)*.5;
  r.tackA=m('LB',p=>av(p,'tak')*.8+rel(p,'str')*.2)*.5+m('S',p=>av(p,'tak')*.75+rel(p,'str')*.25)*.3+m('CB',p=>rel(p,'str')*.5+rel(p,'acc')*.25+rel(p,'agi')*.25)*.2;
  r.hitA=m('LB',p=>av(p,'hpw'))*.5+m('S',p=>av(p,'hpw'))*.5;
  r.covS=m('S',p=>av(p,'zcv')*.36+av(p,'mcv')*.12+rel(p,'spd')*.22+rel(p,'awr')*.15+av(p,'prc')*.15);   /* the last line: range, instincts, and not getting fooled */
  /* matchups and smaller unit traits, each measured against the unit's overall */
  r.sAwr=m('S',p=>rel(p,'awr'))-o('S');r.lbAwr=m('LB',p=>rel(p,'awr'))-o('LB');r.dlPow=m('DL',p=>av(p,'pmv'))-o('DL');r.dlFin=m('DL',p=>av(p,'fmv')*.8+rel(p,'agi')*.2)-o('DL');
  r.olStr=m('OL',p=>rel(p,'str'))-o('OL');r.olAgi=m('OL',p=>rel(p,'agi'))-o('OL');r.olAwr=m('OL',p=>rel(p,'awr'))-o('OL');
  r.olAth=m('OL',p=>(rel(p,'spd')+rel(p,'acc'))/2)-o('OL');r.olIbk=m('OL',p=>av(p,'ibk'))-o('OL');r.wrBlk=m('WR',p=>rel(p,'str'))-o('WR');
  /* centred on a typical team (veterans skew awareness up and speed down), so these traits separate teams without moving league averages */
  r.lbAwr-=2.7;r.sAwr-=3.2;r.olAwr-=2.9;r.olAth+=3.2;r.olAgi+=3.2;r.dlFin-=.4;r.wrBlk+=.5;r.olStr-=.1;
  /* style: how each composite differs from what the same players' overalls would give (the overalls already drive the base matchups) */
  r.pblkD=r.pblkA-(o('OL')*.88+o('TE')*.12);r.rblkD=r.rblkA-(o('OL')*.82+o('TE')*.18);r.rushD=r.rushA-(o('DL')*.7+o('LB')*.3);r.stopD=r.stopA-(o('DL')*.55+o('LB')*.45);
  r.purD=r.purA-(o('LB')+o('S'))/2;r.tackD=r.tackA-(o('LB')*.5+o('S')*.3+o('CB')*.2);r.hitD=r.hitA-(o('LB')+o('S'))/2;r.covD=r.covS-o('S');r.covX=r.covD+.32;   /* the deep help terms added later, centred on a typical secondary */
  /* linebackers' zone drops, recognition and awareness squeeze every short and intermediate throw (not only the back they pick up);
     the lead back's pass protection picks up the blitz */
  /* linebackers taking on blocks in the run game: shedding and strength (centred on a typical unit) */
  r.lbShd=m('LB',p=>av(p,'bsh')*.7+rel(p,'str')*.3)-o('LB')+.21;
  r.lbCov=m('LB',p=>rel(p,'zcv')*.45+rel(p,'prc')*.3+rel(p,'awr')*.25)-o('LB')+LBCOV0;
  r.rbPro=S.RB[0]&&S.RB[0].id>=0?av(S.RB[0],'pbk')-RBPRO0:-14;
  r.passO=S.QB[0].ovr*.35+o('WR')*.45+o('TE')*.15+o('OL')*.05;
  r.runO=S.RB[0].ovr*.32+o('OL')*.4+o('TE')*.13+S.QB[0].ovr*.15;
  r.passD=o('CB')*.4+o('S')*.22+o('LB')*.12+o('DL')*.26;
  r.runD=o('DL')*.45+o('LB')*.4+o('S')*.15;
  r.rush=o('DL')*.7+o('LB')*.3;r.pblk=o('OL');return r;
}
const ORD=['','1st','2nd','3rd','4th'];
let SIM_K=.3,SIM_FORM=2.85,SIM_QB=.36,SIM_PR=.3,SIM_MU=.55;
/* calibration for the attribute systems added later (returns, penalties, reads, pressure, coverage help): each one is centred so a
   league of ordinary players plays to the same averages as before, and only the players' own ratings tilt it */
/* PZ0, the base chance the rush gets home on a dropback: raised from .104 so a team is sacked about 2.4 times a game, as in the pros (it was 1.9) */
let LBCOV0=-1.2,RBPRO0=65.2,KR0=31,PG0=46,PR0=8,PZ0=.137,HUR0=.24,FS0=.0165,OFS0=.013,HLP0=.025,HLR0=.016,DHL0=.0095,DPI0=1.5,UR0=.003;   /* how much rating gaps count on any one play, and each team's game-day swing */
const WX_CL={BOS:'c',BUF:'c',CLE:'c',PIT:'c',DET:'c',CHI:'c',GBL:'c',MIN:'c',DEN:'c',NYS:'m',NYE:'m',PHI:'m',BAL:'m',CIN:'m',IND:'m',KCT:'m',WAS:'m',
  ATL:'s',CLT:'s',NAS:'s',DAL:'s',HOU:'s',NOL:'s',MIA:'f',JAX:'f',TBC:'f',PHX:'d',LVH:'d',LAS:'d',LAC:'d',SEA:'p',SFF:'b'};
/* typical kickoff temperature by climate for September, October, November, December and January */
const WX_T={c:[70,56,42,30,24],m:[76,63,50,39,34],s:[84,73,61,51,47],f:[88,83,75,69,67],d:[94,82,69,61,59],p:[68,58,48,42,40],b:[71,67,59,53,51]};
function wxOf(g){
  if(!g)return {k:'clear',t:70};if(g.wx)return {k:g.wx[0],t:g.wx[1]};
  if(g.neutral||g.asg)return {k:'clear',t:72};
  const H=T(g.h),cl=WX_CL[H&&H.abbr]||'m';let wi=-1;for(let i=0;i<G.sched.length;i++)if(G.sched[i].some(x=>x.id===g.id)){wi=i;break;}
  const mi=wi<0?4:wi<4?0:wi<8?1:wi<12?2:3,r=seeded(g.id*131+G.year*17+5);if(wi<0)wi=16;
  let t=WX_T[cl][mi]+Math.round((r()-.5)*14),k='clear';
  const snow=cl==='c'?[0,0,wi>=10?.16:.06,.28,.36][mi]:cl==='m'?[0,0,wi>=10?.04:0,.1,.16][mi]:0;
  const rain=cl==='c'||cl==='m'?(mi<=1?.13:.07):cl==='s'?.11:cl==='f'?(wi<6?.22:.08):cl==='d'?.02:cl==='p'?(wi<4?.2:.38):(wi<8?.05:.16);
  const x=r();
  if(x<snow){k='snow';t=Math.min(t,24+Math.round(r()*9));}else if(x<snow+rain){k='rain';t=Math.max(t,36);}
  return {k,t};
}
const wxTag=(w,cls='')=>{const k=typeof w==='string'?w:(w&&w.k);if(k!=='rain'&&k!=='snow')return '';
  const n=k==='rain'?6:7;return `<span class="mu3-wx wx-${k}${cls?' '+cls:''}"><i class="wx-fx" aria-hidden="true">${'<b></b>'.repeat(n)}</i><em class="wx-txt">${k==='snow'?'Snow':'Rain'}</em></span>`;};
/* what the weather does to a game: harder to throw (deep most of all), harder to kick, easier to drop the ball, a few more runs */
function wxFx(g){let w={k:'clear',t:70};try{w=wxOf(g);g.wx=[w.k,w.t];}catch(e){softErr('wxOf',e);}
  return w.k==='snow'?{cmp:.04,deep:.06,fum:1.3,fg:.05,pp:.05}:w.k==='rain'?{cmp:.025,deep:.04,fum:1.35,fg:.03,pp:.03}:{cmp:0,deep:0,fum:1,fg:0,pp:0};}
/* normalize weights and cap any one share, handing the excess to the rest (keeps one receiver or tackler from hogging the ball) */
const capW=(w,cap)=>{let v=w.map(x=>Math.max(0,x));for(let k=0;k<4;k++){const s=v.reduce((a,b)=>a+b,0)||1;v=v.map(x=>x/s);if(v.every(x=>x<=cap+1e-9))break;const over=v.reduce((a,x)=>a+Math.max(0,x-cap),0),free=v.reduce((a,x)=>a+(x<cap?x:0),0)||1;v=v.map(x=>x>=cap?cap:x+over*x/free);}return v;};
