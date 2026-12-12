/* ===================== players & teams ===================== */
const T=id=>id>=900?ASG_TEAMS[id]:G.teams[id];
/* the GFL All-Star Game: the conferences' best (everyone but the two Gridiron Bowl teams) as two squads */
const ASG_A=900,ASG_N=901;
const ASG_TEAMS={900:{id:900,asg:1,city:'AGC',name:'All-Stars',abbr:'AGC',color:'#B3242E',c2:'#FFFFFF',conf:0,div:-1,w:0,l:0,pf:0,pa:0,hist:[],pw:0,pl:0,titles:0,finl:0},
  901:{id:901,asg:1,city:'NGC',name:'All-Stars',abbr:'NGC',color:'#1E4FA3',c2:'#FFFFFF',conf:1,div:-1,w:0,l:0,pf:0,pa:0,hist:[],pw:0,pl:0,titles:0,finl:0}};
let RC=null;
/* rosterOnly: share the team lists but recompute ratings each time (a game in progress re-rates a side after an injury) */
function cached(fn,rosterOnly){if(RC)return fn();RC={r:null,t:new Map(),noT:!!rosterOnly};try{return fn();}finally{RC=null;}}
const roster=tid=>{if(RC){if(!RC.r){RC.r=new Map();G.players.forEach(p=>{if(p.tid!=null){let a=RC.r.get(p.tid);if(!a)RC.r.set(p.tid,a=[]);a.push(p);}});}return RC.r.get(tid)||[];}return G.players.filter(p=>p.tid===tid);};
/* ---- dead cap: one rule for every team, yours included ----
   Release a player under contract (above a minimum deal) and part of his salary stays on your cap:
   40% this season, then 20% in each of up to two later seasons. Trades and expiring deals leave nothing. */
const DEAD_NOW=.4,DEAD_LATER=.2,DEAD_MIN=1.5;
function deadSched(p){if(p.tid==null||!(p.yrs>0)||p.salary<=DEAD_MIN)return [];
  const after=G.phase==='done',y0=after?G.year+1:G.year,n=Math.min(3,after?p.yrs-1:p.yrs);   /* released after the season ends: that season is already paid */
  return Array.from({length:Math.max(0,n)},(_,i)=>({y:y0+i,amt:r2(p.salary*(i?DEAD_LATER:DEAD_NOW))}));}
/* what releasing p would free now, and leave behind later */
const deadNowOf=p=>{const d=deadSched(p);return d.length&&d[0].y===G.year?d[0].amt:0;},deadLaterOf=p=>r2(deadSched(p).reduce((t,x)=>t+(x.y>G.year?x.amt:0),0)),cutFree=p=>r2(p.salary-deadNowOf(p));
const deadCap=(tid,y)=>{y=y??G.year;return r2((G.dead||[]).reduce((s,d)=>s+(d.tid===tid&&d.y===y?d.amt:0),0));};
const deadList=tid=>{const m=new Map();(G.dead||[]).filter(d=>d.tid===tid&&d.y>=G.year).forEach(d=>{const k=d.pid??d.n;const o=m.get(k)||{n:d.n,pos:d.pos,now:0,later:0,last:d.y};if(d.y===G.year)o.now+=d.amt;else o.later+=d.amt;o.last=Math.max(o.last,d.y);m.set(k,o);});return [...m.values()].sort((a,b)=>b.now+b.later-a.now-a.later);};
const payroll=tid=>roster(tid).reduce((s,p)=>s+(p.yrs>0?p.salary:0),0)+deadCap(tid);
const nextYear=tid=>r2(roster(tid).reduce((s,p)=>s+(p.yrs>=2?p.salary:0),0)+deadCap(tid,G.year+1));
const capRoom=tid=>r2(capNow()-payroll(tid));
const pname=p=>p.f[0]+'. '+p.l;
const fname=p=>p.f+' '+p.l;
const pct=t=>(t.w+t.l)?t.w/(t.w+t.l):0;
const MAXK=new Set(['rL','cL','pL','fgL','pnL']);   /* longest-play stats: kept as a maximum, never summed */
const blankStats=()=>({gp:0,sa:0,att:0,cmp:0,car:0,pY:0,pT:0,pI:0,rY:0,rT:0,c:0,cY:0,cT:0,tk:0,sk:0,dI:0,fg:0,fga:0,xpm:0,xpa:0,fum:0,fuL:0});
/* the salary cap grows every offseason in step with league payrolls (see capGrow) */
const capNow=()=>G&&G.cap||CAP0;
const SAL_K=2.0;
/* the league's maximum contract: no deal, however it is reached (a weak GM's overpay, a walk-year premium, a max free-agent offer), pays more than 30% of the cap */
const dealMax=x=>r2(Math.min(x,capNow()*.3));
function askSalary(p){const t=Math.max(0,(p.ovr-55-salDrift())/44);let s=Math.pow(t,2.2)*POS[p.pos].max*SAL_K;if(p.age>=33)s*=0.8;if(p.age>=35)s*=0.8;return r2(clamp(0.75+s,0.75,capNow()*.22));}
/* salaries follow a player's standing in the league, not raw OVR, so the cap keeps the same buying power if ratings drift */
const salDrift=()=>G&&G.ovrBase?clamp((G.ovrNow??G.ovrBase+2.5)-(G.ovrBase+2.5),0,14):0;
/* Competitive-balance overhaul: prime-age players sign longer (26-and-under 4-5y, 27-29 3-4y). Measured: shorter terms fed ~1/3 of every lineup back into the market each year, which equalised teams faster than any other single cause. */
function contractYears(p){return p.age<=26?ri(4,5):p.age<=29?ri(3,4):p.age<=30?ri(2,4):p.age<=32?ri(1,2):1;}
function posWeighted(){return wpick(POS_ORDER,POS_ORDER.map(k=>POS[k].n));}
const PEAK_BASE={QB:29,RB:25,WR:27,TE:27,OL:28,DL:27,LB:27,CB:26,S:27,K:30,P:30};
/* how fast each position declines once past its peak, against the usual rate: quarterbacks and kickers age gently, running backs hit the wall.
   Development and every valuation read the same factor, so the market prices a 33-year-old quarterback and a 29-year-old back for what they will become. */
const AGE_DN={QB:.55,K:.6,P:.6,RB:1.35};
const posDn=p=>AGE_DN[p.pos]||1;
/* ---- the development curve ----
   Young players grow fast and early: each season a player still short of his peak age closes a share of the gap to his ceiling
   (at least DEV.f, more as the peak nears), so most of a career's growth comes in its first three seasons and a player is at or near
   his prime by his fourth or fifth. He then holds it: decline starts only DEV.plat seasons after his peak age, gently at first
   (DEV.d0 + DEV.ds a season, growing by DEV.ds each year), so the good ones have primes of six or seven seasons.
   Draft prospects come in closer to what they will be: the better the prospect, the more of his game is already there
   (DEV.ent of every point above DEV.e0, at most DEV.eMax). Ceilings carry part of the raw growth, because the fast curve realizes far
   more of a ceiling than the old slow one did: the best prospects keep nearly all of it (DEV.gkHi at a raw rating of DEV.gr1), the
   depth of the class less (DEV.gkLo at DEV.gr0), so the league's overall talent stays where it was while the top of the draft arrives ready. Weekly development, projections and valuations all read these. */
const DEV={f:.36,plat:2,d0:1,ds:.55,ent:.4,e0:62,eMax:6.5,gkLo:.42,gkHi:1,gr0:50,gr1:66};
const devUp=tp=>tp>0?Math.max(1/(tp+.6),DEV.f):0;   /* share of the gap to his ceiling a player closes this season, tp seasons before his peak age */
const devDn=tp=>{const y=-tp-DEV.plat;return y>0?Math.min(8,DEV.d0+y*DEV.ds):0;};   /* points a season lost past the plateau */
function ensureDev(p){if(p.pk==null)p.pk=PEAK_BASE[p.pos]+ri(-1,2);if(p.age>p.pk+1&&p.pot>p.ovr)p.pot=p.ovr;}
function mkPlayer(pos,ovr,age){
  let f=pick(FIRST),l=pick(LAST);for(let k=0;k<6&&G.players.some(q=>q.l===l&&(q.f===f||k<2));k++){f=pick(FIRST);l=pick(LAST);}
  for(let k=0;k<20&&l===f;k++)l=pick(LAST);   /* no Braxton Braxtons */
  const b0=clamp(Math.round(ovr),35,99),p={id:G.nid++,f,l,pos,age,bOvr:b0,ovr:b0,tid:null,yrs:ri(1,4),s:blankStats()};
  syncOvr(p);
  p.pk=PEAK_BASE[pos]+ri(-1,2);
  p.pot=clamp(p.ovr+Math.round(Math.max(0,p.pk-age)*(.6+R()*2.6)),p.ovr,99);
  p.salary=askSalary(p);return p;
}
function genFA(pos,base,sd){
  const p=mkPlayer(pos||posWeighted(),(base||52)+gauss()*(sd||6),ri(23,32));
  p.tid=null;p.yrs=0;p.ask=askSalary(p);p.askY=contractYears(p);guessOrigin(p,null);G.players.push(p);return p;
}
const TRW={off:{QB:.40,OL:.18,WR:.17,RB:.17,TE:.08},def:{DL:.33,CB:.32,LB:.19,S:.16},st:{K:.65,P:.35},side:{off:.46,def:.46,st:.08}};
/* one starter's share of the team overall (and so of winning): the group's weight over the number who start there */
const posImp=pos=>{for(const k of ['off','def','st'])if(TRW[k][pos]!=null)return TRW[k][pos]*TRW.side[k]/POS[pos].start;return 0;};
function teamRatings(tid){
  if(RC&&!RC.noT&&RC.t.has(tid))return RC.t.get(tid);
  const r=roster(tid).filter(p=>!out(p)),st1={};
  POS_ORDER.forEach(pos=>{const a=r.filter(p=>p.pos===pos).sort((x,y)=>y.ovr-x.ovr).slice(0,POS[pos].start);
    while(a.length<POS[pos].start)a.push({id:-1,f:'Practice',l:'Squad',pos,ovr:35});st1[pos]=a;});
  const o=pos=>avg(st1[pos].map(p=>p.ovr));
  /* the weights are each position group's measured share of winning (see GD_POS): the overall is what the games reward */
  const W=TRW,sum=k=>Object.entries(W[k]).reduce((a,[pos,w])=>a+o(pos)*w,0),off=sum('off'),def=sum('def'),st=sum('st');
  const res={off,def,st,ovr:off*W.side.off+def*W.side.def+st*W.side.st,st1};if(RC&&!RC.noT)RC.t.set(tid,res);return res;
}
const starterIds=tid=>{const s=teamRatings(tid).st1;return Object.values(s).flat().map(p=>p.id).filter(id=>id>=0);};
function fitCap(tid,target){
  for(let k=0;k<3;k++){const pay=payroll(tid);if(pay<=target)break;const f=target/pay;
    roster(tid).forEach(p=>{p.salary=r2(Math.max(0.75,p.salary*f));});}
}
function addNews(txt){G.news.unshift({tag:G.phase==='regular'?'Wk '+Math.min(G.week+1,G.sched.length||15):String(G.year),txt});if(G.news.length>40)G.news.length=40;}

const teamFields=d=>({city:d[0],name:d[1],abbr:d[2],color:d[3],conf:d[4],c2:d[5],icon:d[6],frame:d[7],mono:d[8],div:DIV_OF[d[2]]??0});
const mkTeam=i=>({id:i,...teamFields(TEAMS[i]),w:0,l:0,pf:0,pa:0,hist:[],pw:0,pl:0,titles:0,finl:0});
/* starting rosters are drawn from real players in settled leagues (two leagues after 12 simulated seasons): for each
   position and depth slot, a pool of (rating, age, room to grow) taken together, so young players are rated like young
   players and veterans like veterans. A new league then plays like a league in its tenth year, not its first.
   (Redrawn for the fast development curve, DEV: two leagues, preseason rosters from their 12th season on.) */
const SS_RAW="QB:yLBwIAtLA0MA8NAmOAoDBvMAzFAzLAsKAtKApHFvEAqOApFCxSArJAoPAxOAoIFzNAiHIvJEwLBvUAnNA0MEuIB7FFxLBvRAyLAwFA4NA9QAvHCrFC1JApNAsNAuGB4RAxNAzDKuJBlPAnOA1KAhDB1KAoGGvDE7OArGIuIAsMAqRAoOAqOA9HApIA0NA6QA,nDEpJCeOAoGAlLBjFHcKAoNAgEHoJCZFEvKApPAjCBmMAYKBiHGpCLeHFhIAmHKcFAeJAfPAXIAeHEfFFqKAgPAmPAlPAfNAmKBoFEkGBhGAaPAlOAnGAbEFfQAhNAhKAiPAnJBgOAgIAfNAlGAfHCgEDfEDdIAoJDiJAZHAeEEfOAlKBnHAfNAhEBhEAeIA,ZFAiECcHJWEFdKAeCCkGAbCDRDDZDHhHAiGEYDGWEFiCCdHBaEImDGfPASFEeHAiGEYDEbENYJBXPAbMAsHEOEGcKBdIAgLFiGCeHFWHAdIAjNAlMBZLAbNAdRAaMAaIATFBnMAYJAcPAmKBUEEbHFYECgMFbCMbGKPCLbEAYGAWFFkHMfLAZMAlLATFAaIA|RB:vKAhNAvIAkMAlIAcFTuGNjPAlGAiNAmJAmDFrHAnHAjIAoDDkJAqLArEGoKAhKAqHAxFFlIAkKAjJA1JAlHEhEExNAjLAhKAtHArEFtIA2JApKAqIAvGCnNAnKAiJAvHDiMAgLAzIAsOAtKAoJAmKAwIAvNA3IEnIAzLAyHAqHCyIAjKAiJAsKAmIBaKA1IA,bJATHATJAeGBcENUNAeEFjDIhJAgIAhFScDKeEEXGAhLAhIAfFCZEAbIAjGAeGAeEDcHAcGFZJAgHAnGGgGEbOAbEAVDMYDDpFApGCiJAePAVHAeFAqKAjEEfICgLAjEElHAaKAcDEiHAaGFfMAdGBkMAeHAfGGXHAgOAeGAfHAaKAREAcLAbHBYEMcEGcJA,MIAbMAiFHVJAUOAaHAdGBkKAUECZCIbJAeHAXEEbCDcIASEGbFHeIATPAYJAcFCVLAZDAUCHXHEZDDYDEhKAYGAaKAXGAYIAYDGbOAYDCWKAXLAcMATEBXDDSOAWKAVNAWDHdHAjLAXECaLARLAbJAeIAdNAXJAXMAXNAeGAaIAbFAWHAWLAZJAVDCZFAVFC|WR:yFAyJAnLAqOA4JByNAzLAsNA1MAzMA6MAlOArKArJAiNAnJAxKAkIJzKA6LApFExKAvPA-MAyLAlMAqKAzJA4JBpHAvHDnEApOAwQAhNAxLAqJAsFDuLAyLA2MAhDGyGFjNAyMArKA2HI8MAeLAxMAwMA6NAuGBnMAwQAuNAnFGtKAmMAxKAxOArJAqLAtGA,pEMnKAtHDiFKjEAiLAcGCuIDpFFjIAmOAnFArLAuMAmJDgJApDNpDBhOAmEImKAvMAtKAvMAqOAqMAmJAyOAoLAjNAkOAdOAlJAlIGeFAlPAqDEgDApCJnOAoGAlJAyKBzNAtHAoOAnDBlGErJCzKAoIBjFAkMApLAhIGjPAqLAuLAvJAlKAzGBkDHpCImMA,jFEgDAhGOmLAmOArFCsPAcMAkLAdPAmKAiKAuJGeEFhIAkNAgNAeGBoIBkIAlFIfPApIAjOAoJAlPAfPAgEApRAkJEhHAnDDkKAgNAVLAbEGiFAhIAdEOtOAqHEfLAkMAfDHjPAjMArICfNAgFBmLAdOAjELdLAiEAeOAXEDhJAdGDvOAmJApKAeEAmMAgHJ,VMAaMAfGAbGAaKAcOAjICbKAiLAZEJeHDbEOdPAcPAdNAbFJgFEeNAkGDmIAdJAgHAaHFeDMeMAbGAfFAaKAeEHfIFiEIfLAYDCkLAdMAYNAeKAiMAbDIlMAbIAeHAmEDXFAaPAbDJYGAkDAeDAdIDeGAWFLbHAeGEVFEfNAhFEgPAiLAeIAPPAdJBeNAiNA,bEHYFAaJBaFBUMAVCCaFGVCGiFFaEAXGBdKAUELUJAZPAZEBWFAYEFcQAdEIfEObGCeLAQIDWHAZCLbLAYOAaLAcHEVGGZIEbJDWCYaEBSCCWDNdGEQKAXLAkNATHAcLAZECZCOZGFpHAWCBaNAeEAaGAXDGYCSfIAbGAbOAbERYCFWEDbFAfNAjNAdHAaOA|TE:uKApOAtKAwQAoEGqKAoMA2MAnDErKAmNAqNAnIBeLArICoLAtOAtLAkLAsIAiCOlIDqKAqCCrPAoMAjFBqOAoOAuPApKAsKA0QAwRAmKAnJAqIAmRA0GCsHClMArLAiDCpGBzLAoHDsIBqIBiFAnNAvLArHCpKAnQAmLAsHKrMAkPAnHAuJDwMAqNAjNAwOA,WMAbGArGDbGPhGDlOAdNAeMAjMAhCEmLAZMAhMAbFDZRAcGDfLAdOAcDGdDDeEAgKAaEAfFAmGEoHArMAnPAYGAZNAfLAWGAfNAcFAjEIrFPhEFdOAeHAbHAiFISFCkOAcMAjMAdFIbGAlCCkFBcJAoDJmJAmEHUGAcDDlHFkOAcIAZCHlFHfDTaEGbFAoIA,aHAYDKfIAUDEcDAWNAeFDbCJcFCaMAgLAXDCWDKiGAYFDcLAgFFaIAhLAcJAcOAdLAfNAXDAhJBZMAeOAbECZGAjFOcDIfGIdEAdGBYPAVFBjIGaPAcDAaNAbFDVOATNAWEGlMAdFBbJAgLAbEAbDEjMAZDEYDChEAfDAUFBiNAXEDbGCVDAbEAhHGaFAeKD|OL:zPA3KA0MAyHAnDHtKAyLAtEK1KA0KA5KAqHAqLAwIA0QA8LAwJArEA1MA1KAwHE2MA6MArGG5KBqFDtMA7KAzNAqGCwFBvNA1MA4IE3JCtNAzHEpPA1OAvLAtFHwMA4OAzPA1GDtOA0HCqICqKEtGCzEAvNAtDD0KBxFAwPA1HFrIAqGAsMAsDAwGEwNAsHG,oNAvLBlKCrMAzNAqKAoGGtPAlIAnOAmEAoNAlKAlJA0JBpPAwMAqKA2LBvOArGAvKA0ICoEAtMAqIAtNAvQAtIA1PAzHCmPAtLAlJAnFEzEFrNA3HAoIAoMAtJBqPAmJB1MAkOAwNAwJAwIEnJAoEEuIAtGLsJCjGAoFDvFFzMA0JEtIFrRAfOAtPAuIApIA,vKAlFFlPAmFHaHAnOAmJCvHDnLAnHDmNAlHAhFAqJClLBmOArHDkJAqFBqGCkMAlFCsOAtPAiDGsIAlKAhIAkPAuJAjHAuLAmMAmMAnEGvLAfOArNAmHCxJBlIBkFAnKAjIAjKBoJAmOAlFAnKAlDAnJAmNAkKAtMAuFDiFErOAqOAjGAeGCpMAqPAlLAlOA,jKAhDKkGFgFBcOAnECiMAeHFmNAjJAfGDdIDfDDjIFfPAdMAiIDmGDnNAlGFeHDlPAgKAgFCkDCZEDfNAlKAlFQpHFsHBoFHmIAiDDgJAwKAkOAjHAmQApOAlNAmNAiEBnJApFGnPApFDqKAgJBfKAcMAkECmLAnHBwLAnLArIEnNAjLAqLAhGEkMAeKBiIA,lFAhLBZEDlGAhJAeNAaFEiIEgEAhJAjEAePAZFHbOAmJHcECWDIiIAeKAbFAjECZECbNAeOAeNAjLAgICkGEfLAeMAhNAnGAeJBfKAcMAjFAlMAlGFgGFhDAcPAfOAmGCnKCjMAhLAhFAlFCjOAeMAeGGeKAhOAgGAgLAjEKlOAlICiIDjJAbKBiOAnGDlJD,dHNfDHcNAcOAfEAbFHiHAbMAeFMlCMaEChMAcLCdFIgJAfEAeDXhHAdGJgGFdMAeGLfLCcGHhDBfFAfFHfDBfKAbMAgHBaLAhMAbHCfFGdJBhCCYHHbMAaCBeEAkJCeHFbHCYIFaHMeJAbGEZIAmFBbEAbDDjNAaFAaNAbECcKAdIAeGBaEJdHBcNAeKAfDN,bGAdJCZDLXFAfQAeFHbNAcJAZGEbDGbIEbEBXDCeNAaELcKDaKAcEKfECeEDbCBgJBeEAaKCZELbFAUEMbKASDIfOAbGGfNAXFAUEDbDDcHBaIAbEBbPAZOAXFIbFGZIAeGEaFNbGAZMAhGCcEAbIAWEHXEAbEDTMAZKCbNAaQAYGLeDPXGAdGAcJAdMAZHA,aFAaJAZDJYDKSHAXDLOCDYHCRHAaCBaFBXDGbJEdNAYDBZKAWFFXCJeEBfGIUDFXEFdJAYGCZKCaNAYJAdGCYFJUEFZFAcFIXGEXHAXHAYHDTFFaHAeIAXIAXCFZDAPCKaHAaHAaMAdGBTQAQEFYHBTDGdGAbFPaCKYKAXFASGFeOAYCIYFEVEBeGASCDYDE|DL:1IArKAwGAwLAsNA5MAmGAqMAvPAwMAzLAmLAtIAsNAtKAxOAuKDtKAuLAsLAvOAyIA5FD8LAmFBxLAvNAxKAyFAuFBtNA7JDxLA3KArIAzQAuKAwDB1NAoJAyJBzOAvHBsQAsFDkJAxOAwFAtNApLArLAlJBrIAnIEqJEqEFpKBrGAuIAyGD0OAuJC-JAmOA,oNAsGAvHAiGAmIAhNAjDAnQAtNAhNAsLAoQAmOAlIAuPAiJAtEImFGkJAvNApDCmOAuMAgOArGAmIAwMAzLAlKAtHAmOAmHBoFAnHAjFAkOAlNAhEA6ICzKAtPAlDDvMAmEEnKAmHAkJAtICwQAvGDpDE3ECqJAkNApEAlIBvJAvIAlJAjJArECyHDtEHnLA,gJCkEAlNAnMAqGHnFIlCHqLAeGAmHDpLAfCCiDAfIErGEmJBoJAgQArKAlHBmHBlNAqGAoHAgJAhFGoEBlENpECiFBhLAmKBmIHwIDvIClGDfGDmEFcMAiMAoIKeNAkIDlPAtJAkNAuMArHBlHCpGGqJAoHBlHFpNAjMAuFDkFIkGEiOAcNAmKAhNAvKAmJA,fCBiFHjJAYQAeGGiKAhJAaFEiKAqIAgLAdJAkOAkNAfDGeLAiDChIAcKAhEAkEAhIChLAhFBbJAiGIfCDhERjJLnMAcHBdFClEHgLAmJAhGAdESlFGoDAVEIZFCjIAlNAiNAeKCbGEfEKjLAaMAeMAgICcJAfLAhHAiFBhEBcPAeKBgDAkKBgIAaMAdKAoIE,ZMAcKAfOAbIAeFCPDCbFGjDBgIAiLAnIDbFCfFHhEVZEAbKBoGCcFAgLAmGJdDTiCKcDBXEKbGDXFAWGAiEIkEJgECYCThGDhDIcHDWEBfGCbKAiCBdKAZCYiMAbECdGAcJAfOAeJAjFElJAjKAaLAeLAgEOYFCYEChHLZEFbOAcGJaMAXCJcIAeCQiPAeOA,dFEaEDaHIdLAaGCXMAYDIXDDWEMVEBbEKWFBcFDZOAbDAbIAaMASFDgFGVFFYFCTFCTEAYGGbKAZGAhFCZOAYEGcDBfGAdHHZCEXGEbEDeCIdGAeMAWDGmCHkFLYGCaMAbGNeQAbDDcIAdFGVMAjEBfCITCBaFAcFGcMATPAgEFbOAXCHcHAcIAgGAYDAfDP,ZIAVEEXFGWEBYFFZIAdFGhDCWCMZHAWFAbOAWEDcHCUGAYGAYCKbCPdMAUOAYMAcGBWFCcDBdEAcEASGEWGAYLAXCCeKAYDBbLAVEFaLAUECWCISEEYGBbCNZFAbJAVDJTDCcNAYGKYDCaLAYLAWDIWFAbECVDDWEGZEObMAfFAcFBWMASDDaEIYFCYFBVCP|LB:sJAwKAqHAxNAlGEhJAwMAuPA4QAsNAoIAxLAuIEiHAmFArLArOAoGJrECmRAyMAsMAqFIqOAlLAiKAxIA8ICnMAvLAoMAsKAeHAlDKoDAtKAqPA5JDvEGqLAsIApMAkGEuLApMAtIGmMAoGAsFEjEEqOAfOAqEJiIAkDGjIAoFDoHAwMAoLAnMAiFOtHArOA,eHAhJArFAkJAmNAkJAjKAjOAsIGhFFkJArMApOAuNAkMAjNApGEyKBhJAkIAnIAoMAkMArIAbNAvIAoDDtNAkKAoNAmOAaJAcMAwGCuLAiKAbOAiKBhFAwHArLAoFEeJAkKAcKApDBwGAvHBpFAhKAhLAtJAtPAkNAxOAnJAzIAjOAnNAfLAvHCuNAvMAkKA,VGBcICWDCoLAjHFfHBgPAmGGhEJdHAlMAeHCeDChIAcEGlHHcJAcGAwJApLAfFDfOAgGAmOAoGAhHAmHFdOAdKAsOAbCDiKAiJAgGAdIAkRAeJAeFEhLAiHBbFHhEBgNAmGBmPAiOAeJAtMA0IAaFEcJAlMAdGAiKAzJAeHAcLAkQAfMAbPAgEAgDBeIBdHA,aFAdKEaHAaDEbJAlFEXFCaOAYHAhPAfFVVOAYGAcDFbEAQDGWFAZLAaNAVMAgIAbHJYDOVOAeIAmPAZMAeMAbEAbGAeFFbJFZMAYPAXIAWPAYEAbKAiDAbIAcLAbLAeFAaEESFEeNAYOAhFKdLAcEDiKAZECYEBeIAeLAgJAcGIeEAgGCgFGdFAaFJfKAbEA,UCEbDBaIAcINZFHcFEOIBWFDYEBWECaGAZPAdLAZNAbDCRNAYDGcGIYEeVCDiJAVIAaLAaGAaFAWCCaIAaCNRDIXFHXELbGHdFBRCHbEMXDBXDCKJAXDFfEKSFCXECTEEXFGaKAZHAdLAYEEaEDZJGYOATDBZJAZMAYDEOHAYPAWFAZFAXEDYMAbIAVEIbEE|CB:rJAmLAqMAxFLhJAmFAgLA-ICiLAqEAjDAtIAkOAvIFxHAtHAnIArKAtEAlLAyIA2KAxNAkGAkHAuIAeKAmKAuGFlFOxLArHDkKAhNAmJA7NAyLA1KAhOA3HA_GAtKAvJAoFA-LAmDImNArEB_LAqEBnOAwLA0PAtEDoOAuMA_IAkMAsLAuFAxRAsHAmDBpFA,tIAhDDmKApGAgHHiEAvJAmLAkPAnQAfOAzJAZHAwOAkHCsDSqEMnDDvFEjKAsFBrGOiJBjECwHBhKAfFEmJAcGDhNAhMAnIJiEJnICjHEiMAkLAeIAqKAuKAoEKvLAkHAsMAqEBoNAtPAnKAiJAmOAnIAqGCtMAgJApJAmMAsMAiGAlHEsJA1IAfFAbNAuHA,qJDhJAhEEmIBdFBaGAbMAcLAdMAfNAbIAhDBjHBfHAfJBgGBmCXjNAfNAXFHkHDtHHiFCcLAfGAmJAmHAmJAeEGoKAoMAcFAcKAjJAgLAaGFiIBZEBrFFcLAmGEhKAlNAXFIfIAjLAoFDcFKiJAfGHtKAkIFfGArHAcIAfJAsGAfPAoKAeGChGIlIAeJAhIA,dMAgJAYDFXEFZNAYERcMAcEDaOAXOAfFKcKAcIAZHAdIAZGAXCEcEJXOAcLAiFAVFAcOAXIAaQAaENaIAeHBkGFfMAXKAaOAkLAfGDfJAjEOaEBdLAcIAUHEeGGZFAYEHYECcGAcGHbEAYFJWMAaLAZDLcFCTNAeMAbKAbFHZHAmGHaKAWFBZIAYCCWNAbEL,eGAVDEbHAYDDbJBXDEYFBbFBYGBXHAUFCfCBeMAbJAZEEaHAVGAcDBYDIYDFaMAZEFkECgDDUCBaLAZDIZFJbFAZMAaEHREGWHAcJAUEDdLAZEIXDCUFAaIAYGAcLAbIAWKAaIAVGCXFCdEDVHAiQAbLAWEBZEAdIAREFbLAVGJaLAVGBYHARCGUEBYFBZEC|S:qDCuJA3LAoJAzMAuKA0HAqEGuEH1IG2LAuMAoOA0KA3LAuFHpHH3JGxMAzIA2GAuMAnMA2IHpMAiPArKAyQAxECxOAtICpED2JAzIAzGD0PAsQAtMAsMAoIAzKApFFuMAwIAqJAxPArMA6MAxKAqJA6MAsHA2OAwPAsHG2GAxHDgMA2IApFA1GEwLAiFDsKA,kMAiJAdJAmJErJAyJAoIAmLAjGAsHInKAhHFqPAiKAoLAlQAcFHnOAdFArIAeIAlGAwKAkFFmJA1LAlIDsLAjIAoLAmEAmKAnOAjJArNAiLAhOAkMAeOAiKBvQAmJAoDAiNAoDFpGApMA3KAfFPoIAhNArKAkHAsEClIGsEBlMAoGHiKBiCFkMAmNAhPAkKA,ZFAlKBcOAZIAbMAdMAeESeGHaGAYGFiLAbFCeMAgEBsELdFAdKBeMAbFEnHEcKAdEQaGEWOAmMAZGHfFEcHIeFFiGAZEDSHFfJAmHEhGCbGAdNAqFDgGMeJAmFJmJAbOAdEEeEDfFAdRAZCDWOAdKAdMAaLAhFIdGGdMAeLAdNAcIBdFKhCDbFFcKAhNAYEJ,sFIWEBcIAaHAeGBaGAYFBTDKdKAdGEXGDdEEZHAaOAVEAgGGWEJcOAfGCRFLaNAcDAgQAcDKWDJfKAdEBWHEYHAXKAcGAZEDcOAfGAcNAeGAZHAWHAeGQZFFZOATFDVEAXFBkHHaFBZCCfGDUDAjGHaDCbNAUDFWNAVCLbIEYFGbGAVDCfGCcGAbEGaKAQEL|K:wHAyEAxOAuQAwIAuRAhEDdHA1MA1JAqIAxFAwUAwFAjDGnQA2HAlQAtQA0KAxIEvQAlHAnGAfICqKBrLB5JAsEK4IBzECmDBwGA1EJfJCyMAyQAnKAoCCiEIkHBrNA0GGrPAvPA8JAuFAvRAxJDnOAqVAsCJ0OA3OAoQAcHAqQAnLAbRAoPAjFAmDDnQA1KA|P:vOA7MA0LAzLA3OAkMCyMAuKAwMArPAkIAnDF2SAaGAwQA2PAzEBuICwKFsHClHAvSAuSAtMA6JBgRAfFAxRAlECvDE8LAhNAuNAzJBhMAsKD0JAuGGnLA0KAvFDmDJnIAyQAzECmOAxQAtDGzPAbMBrJAuNAvRAoPAuOAxOAoHAnHAtMCzDClCBoQA1MAzKB";
let SS_POOL=null;
function ssPool(){if(SS_POOL)return SS_POOL;const A='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',v=c=>A.indexOf(c);SS_POOL={};
  SS_RAW.split('|').forEach(seg=>{const [pos,rest]=seg.split(':');SS_POOL[pos]=rest.split(',').map(sl=>{const out=[];for(let i=0;i+2<sl.length+0;i+=3)out.push([35+v(sl[i]),19+v(sl[i+1]),v(sl[i+2])]);return out;});});return SS_POOL;}
/* Opening-league team strength. Every team gets an overall lift (tf) and a lift or dip in each position group (grp, per group of positions), so franchises start with distinct
   strengths and weaknesses. With norm on, the lifts are drawn for all teams together and re-centred so the league average does not move. Only new leagues are built this way;
   saved leagues are never regenerated. Measured over 6 seeds x 25 seasons, a wider opening spread fades to the league's usual spread (about 2.3) within three or four seasons,
   and larger overall lifts (tf of 2.5 or more) hurt early rebuilding, so the variation is kept mostly in the position groups. */
const LGX={tf:2,grp:3,norm:1};
const LG_GRP={QB:'qb',OL:'ol',WR:'sk',RB:'sk',TE:'sk',DL:'dl',LB:'db',CB:'db',S:'db'};
let _SF=null;
function mkStartFactors(){const n=G.teams.length,dm=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return a.map(x=>x-m);},tf=dm(Array.from({length:n},()=>gauss()*LGX.tf)),g={};
  ['qb','ol','sk','dl','db'].forEach(k=>g[k]=dm(Array.from({length:n},()=>LGX.grp?gauss()*LGX.grp:0)));
  return G.teams.map((t,i)=>({tf:tf[i],g:{qb:g.qb[i],ol:g.ol[i],sk:g.sk[i],dl:g.dl[i],db:g.db[i]}}));}
function buildRoster(t){
  const sf=_SF?_SF[t.id]:null,tf=sf?sf.tf:gauss()*LGX.tf,SP=ssPool();
  POS_ORDER.forEach(pos=>{const slots=SP[pos],n=POS[pos].n,old=pos==='QB'||pos==='K'||pos==='P'?37:35;
    Array.from({length:n},(_,i)=>{const pool=slots[Math.min(i,slots.length-1)],x=pick(pool);
      return {o:x[0]+tf+(sf?sf.g[LG_GRP[pos]]||0:0)+gauss()*1.5-(i>=slots.length?2:0),a:clamp(x[1]+ri(-1,1),21,old),g:Math.max(0,x[2]+(x[2]?ri(-1,1):0))};})
    .sort((a,b)=>b.o-a.o).forEach(e=>{const p=mkPlayer(pos,e.o,e.a);p.pot=clamp(p.ovr+e.g,p.ovr,99);p.tid=t.id;guessOrigin(p,t.id);G.players.push(p);});});
  fitCap(t.id,capNow()-ri(16,40));   /* about the cap room teams carry in a settled league */
}
const leagueOvr=()=>{const r=G.players.filter(p=>p.tid!=null);return r.length?r.reduce((a,p)=>a+p.ovr,0)/r.length:64.4;};
const talentDrift=()=>(G.ovrNow??leagueOvr())-(G.ovrBase||64.4)-2.5*clamp((G.year-(G.rlY??G.year))/8,0,1);
function resetCaches(){
  if(typeof _sideC!=='undefined')_sideC.clear();   /* keyed by game id, and a new league numbers its games from 1 again */
  GIQ_C=null;lgODc=null;PO_ODDS={k:null};DORD={k:null};SMC={k:null};_oxY=null;asgOvrC=null;_gdC=null;_NREF=null;WX_CAP=null;MO_LAST=null;MO_SEEN=null;MOR_CTX.n=-1;
  logoCache.clear();tghC.clear();ATC.clear();GM_LEAN.clear();ORG_LEAN.clear();FV_LU.clear();PCV_SEEN.clear();SEG_LAST.clear();_popC.clear();PBI.clear();_faPr.clear();_faF.clear();faceCache.clear();
  if(FV&&FV.sc){FV.sc.clear();FV.gid=-1;}
}
function clearTimers(){
  clearTimeout(liveTimer);liveTimer=null;clearTimeout(draftTimer);draftTimer=null;
  clearTimeout(awayT);awayT=null;clearTimeout(negT);negT=null;clearTimeout(cfmTimer);cfmTimer=null;
  clearTimeout(UI.dRevT);UI.dRevT=null;clearTimeout(bgPT);bgPT=null;clearTimeout(sheetCloseT);sheetCloseT=null;clearTimeout(sheetSwapT);sheetSwapT=null;clearAwTimers();
  if(orbT&&orbT.raf!=null)cancelAnimationFrame(orbT.raf);else clearTimeout(orbT);orbT=null;
  if(typeof sbRun!=='undefined'&&sbRun&&!sbRun.closing)sbClose();
  if(typeof document!=='undefined'){['live','aw','cov'].forEach(id=>{const e=$(id);if(e)e.hidden=true;});const lot=$('lot');if(lot){lotStop(lot);lot.remove();}const ch=$('champ');if(ch)ch.remove();const w=$('welc');if(w)w.remove();}
}
function generateLeague(){
  resetCaches();
  G={v:1,capV:2,nid:1,gid:1,year:2026,user:null,teams:TEAMS.map((_,i)=>mkTeam(i)),fr:{},
    players:[],news:[],rec:{game:{},season:{}},legends:[],recStart:2026,awards:{},phase:'regular',week:0,sched:[],po:null,champ:null,runnerUp:null,draft:null,lastGame:null,history:[]};
  /* the talent regulator settles a league about 3.6 points above its base (about 68.5 across ~55-man rosters).
     This league starts settled, so the base is that settled value and the ramp is already complete */
  _SF=LGX.norm?mkStartFactors():null;G.teams.forEach(t=>buildRoster(t));_SF=null;G.ovrBase=64.9;G.hof=[];G.rlY=G.year-8;G.scor={};G.scorY=G.year;G.scorSeqOK=1;staffInit();ensureGMs();
  for(let i=0;i<140;i++)genFA(null,60.5,3.6);
  G.sched=makeSchedule();ensurePicks();
  return G;
}
function makeSchedule(){
  try{const s=makeScheduleDiv();if(s)return s;}catch(e){console.error(e);}
  return makeScheduleRR();
}
function makeScheduleDiv(){
  const D=[0,1].map(c=>[0,1,2,3].map(d=>shuffle(G.teams.filter(t=>t.conf===c&&t.div===d).map(t=>t.id))));
  if(G.teams.length!==32||D.flat().some(a=>a.length!==4))return null;
  const y=G.year,rnd=n=>Math.floor(R()*n);
  /* who plays whom this year: one other division in the conference, one division across, and one more team from a second division across */
  const CP=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]][((y%3)+3)%3],sg=d=>(d+y)%4,ex=(o=>d=>(d+y+o)%4)(1+rnd(3));
  const key=(c,d)=>c*4+d,units=[],plan=[];
  const RR=[[[0,1],[2,3]],[[0,2],[1,3]],[[0,3],[1,2]]];
  for(let c=0;c<2;c++)for(let d=0;d<4;d++){
    /* six division games: each pairing twice with the venue flipped, never in back-to-back division weeks */
    const a=shuffle([0,1,2]);let b=shuffle([0,1,2]);if(b[0]===a[2])[b[0],b[1]]=[b[1],b[0]];
    const T4=D[c][d],rounds=[...a.map(k=>RR[k].map(([i,j])=>({h:T4[i],a:T4[j]}))),...b.map(k=>RR[k].map(([i,j])=>({h:T4[j],a:T4[i]})))];
    units.push({t:'I',m:[key(c,d)],rounds});}
  const cross=(t,A,B,ka,kb,n)=>{const rounds=[];const ks=shuffle([0,1,2,3]).slice(0,n);
    ks.forEach(k=>rounds.push(A.map((x,i)=>{const o=B[(i+k)%4],hm=n===1?R()<.5:k%2===0;return hm?{h:x,a:o}:{h:o,a:x};})));
    units.push({t,m:[ka,kb],rounds:n===1?rounds:shuffle(rounds)});};
  for(let c=0;c<2;c++)CP.forEach(([p,q])=>cross('C',D[c][p],D[c][q],key(c,p),key(c,q),4));
  for(let d=0;d<4;d++){cross('X',D[0][d],D[1][sg(d)],key(0,d),key(1,sg(d)),4);cross('E',D[0][d],D[1][ex(d)],key(0,d),key(1,ex(d)),1);}
  /* the calendar: start with league-wide weeks of one kind, then let pairs of divisions trade weeks so the kinds mix */
  const base=shuffle(['I','I','I','I','I','I','C','C','C','C','X','X','X','X','E']);
  for(let k=0;k<8;k++)plan.push(base.slice());
  const pairs=units.filter(u=>u.t!=='I');
  for(let g=0;g<160;g++){const u=pairs[rnd(pairs.length)],[p,q]=u.m,w1=rnd(15),w2=rnd(15);
    if(plan[p][w1]==='I'&&plan[q][w1]==='I'&&plan[p][w2]===u.t&&plan[q][w2]===u.t){plan[p][w1]=plan[q][w1]=u.t;plan[p][w2]=plan[q][w2]='I';}}
  const weeks=[];
  for(let w=0;w<15;w++){const wk=[];
    units.forEach(u=>{if(u.m.every(k=>plan[k][w]===u.t)){const r=u.rounds[u.n=u.n||0];u.n++;if(r)wk.push(...r);}});
    weeks.push(wk);}
  /* check it: sixteen games a week, every team once a week, fifteen games each, seven or eight at home */
  const hc={},gc={};
  for(const wk of weeks){const seen=new Set();if(wk.length!==16)return null;
    for(const g of wk){if(seen.has(g.h)||seen.has(g.a)||g.h===g.a)return null;seen.add(g.h);seen.add(g.a);hc[g.h]=(hc[g.h]||0)+1;gc[g.h]=(gc[g.h]||0)+1;gc[g.a]=(gc[g.a]||0)+1;}}
  if(G.teams.some(t=>gc[t.id]!==15||!(hc[t.id]===7||hc[t.id]===8)))return null;
  return weeks.map(wk=>shuffle(wk).map(g=>({...g,id:G.gid++,played:false})));
}
function makeScheduleRR(){
  const weeks=[];
  for(let c=0;c<2;c++){
    let arr=shuffle(G.teams.filter(t=>t.conf===c).map(t=>t.id));const n=arr.length;
    for(let r=0;r<n-1;r++){
      for(let i=0;i<n/2;i++){let h=arr[i],a=arr[n-1-i];if((r+i)%2)[h,a]=[a,h];(weeks[r]=weeks[r]||[]).push({h,a});}
      arr=[arr[0],arr[n-1],...arr.slice(1,n-1)];
    }
  }
  /* balance venues: every team gets 7 or 8 home games (flip games from over-hosted to under-hosted teams) */
  const all=weeks.flat(),hc={};G.teams.forEach(t=>hc[t.id]=0);all.forEach(g=>hc[g.h]++);
  const lo=Math.floor(all.length/G.teams.length),hi=Math.ceil(all.length/G.teams.length);
  for(let guard=0;guard<500;guard++){
    const over=G.teams.map(t=>t.id).filter(id=>hc[id]>hi),under=G.teams.map(t=>t.id).filter(id=>hc[id]<lo);if(!over.length&&!under.length)break;
    let g;
    if(over.length){const x=over[0];g=all.find(q=>q.h===x&&hc[q.a]<lo)||all.find(q=>q.h===x&&hc[q.a]<hi);}
    else{const y=under[0];g=all.find(q=>q.a===y&&hc[q.h]>hi)||all.find(q=>q.a===y&&hc[q.h]>lo);}
    if(!g)break;hc[g.h]--;hc[g.a]++;[g.h,g.a]=[g.a,g.h];
  }
  return shuffle(weeks).map(w=>w.map(g=>({...g,id:G.gid++,played:false})));
}

/* the article for a word or number as it is read aloud: an 8–3 season, an 11-game run, an AGC title, a one-sided game */
const aOf=w=>{w=String(w==null?'':w).trim();const n=/^\d+/.exec(w);if(n){const d=n[0];return d[0]==='8'||d==='11'||d==='18'?'an':'a';}
  if(/^(one|uni|use|usu|eu|ewe)/i.test(w))return 'a';if(/^[AEFHILMNORSX][A-Z]{0,4}\b/.test(w))return 'an';return /^[aeiou]/i.test(w)?'an':'a';};
const an=w=>aOf(w)+' '+w;
