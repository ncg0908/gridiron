/* in-season development: ALL rating changes happen week by week during the regular season, where the user can see them.
   Each player's yearly target is fixed from where he started the season (ovr - sd) and spread across the 15 weeks. p.sd = season net change. */
function weeklyDev(){
  const st=new Set();G.teams.forEach(t=>starterIds(t.id).forEach(id=>st.add(id)));
  /* league-wide balance: if overall talent drifts above the long-run target, growth slows and decline speeds up (and vice versa), so year 40 plays like year 3 */
  const drift=talentDrift(),gF=clamp(1-drift*.12,.6,1.2),dF=clamp(1+drift*.18,.8,1.6),W=G.sched.length||15;
  const OC=orgCenter(),DQ=G.teams.map(t=>orgDq(t.id,OC));
  G.players.forEach(p=>{if(p.tid==null||p.ret)return;ensureDev(p);
    p.ox=p.ox===undefined?0:p.ox+((DQ[p.tid]||0)-p.ox)*ORG.rate;const ox=p.ox;   /* organization imprint: builds up the longer he is there */
    const toPeak=p.pk-p.age,play=st.has(p.id)?1.15:.85,sd=p.sd||0,base=p.ovr-sd;
    let up=0,dn=0;
    if(p.bust&&toPeak>-2&&p.pot<base-1)dn=Math.min(6,(base-p.pot)*.8);   /* draft busts slide back toward their true level */
    else if(toPeak>0&&p.pot>base)up=(p.pot-base)*devUp(toPeak)*play*clamp(1+ORG.ku*ox,.5,ORG.um);
    else if(toPeak<-DEV.plat)dn=devDn(toPeak)*posDn(p)*clamp(1-ORG.kd*ox,ORG.dm,1.6);
    else{up=.5;dn=.5;}
    up*=gF*(p.dvm||1)*(base>=90?.55:base>=86?.75:1);dn*=dF*(p.dvd||1);   /* the last steps to elite come slowest */
    if(up&&R()<clamp(up/W,0,.6)&&p.ovr<Math.min(99,Math.max(p.pot,base+1))){const dv=shiftOvr(p,1);if(dv)p.sd=(p.sd||0)+dv;}
    if(dn&&R()<clamp(dn/W,0,.6)&&p.ovr>35){const dv=shiftOvr(p,-1);if(dv)p.sd=(p.sd||0)+dv;}
    if(p.sd===0)delete p.sd;if(p.age>p.pk+1)p.pot=p.ovr;});   /* past his peak, his ceiling is wherever he stands */
  if(typeof RC!=='undefined')RC=null;
}
/* the league's average organization imprint on its young players, once per offseason: ceilings move against it, so coaching shifts talent
   between programs without inflating the league as a whole */
let _oxY=null;
function oxYoung(){if(_oxY&&_oxY.y===G.year)return _oxY.v;let s=0,n=0;G.players.forEach(q=>{if(q.tid!=null&&!q.ret&&q.age<=26&&q.ox!=null){s+=q.ox;n++;}});_oxY={y:G.year,v:n?s/n:0};return _oxY.v;}
/* the ceiling move a player's program gives him this offseason: ORG.pk per unit of imprint above the league's average. Coaching turns
   fringe players into starters more readily than it turns stars into superstars, so a lift fades as his ceiling nears elite (gone at ORG.pe);
   a poor program's sag is felt in full. */
function orgLift(p){const d=ORG.pk*((p.ox||0)-oxYoung());return d>0?d*clamp((ORG.pe-p.pot)/20,0,1):d;}
/* offseason: no rating change at all (it all happened in-season); just age, potential and the season badge reset */
function progress(p){
  ensureDev(p);
  if(p.pk-p.age>0&&p.age<=25&&R()<.08)p.pot=clamp(p.pot+(R()<.5?-1:1)*ri(3,8),p.bust?35:p.ovr,99);   // boom or bust surprise (potential only)
  if(p.pk-p.age>0&&p.age<=26)p.pot=clamp(Math.round(p.pot+gauss()*1.8-.35+orgLift(p)),p.bust?35:p.ovr,99);   // ceilings wander year to year; coaching moves them (ORG.pk: a strong program lifts a young player's ceiling, a poor one lets it sag)
  p.dvm=Math.round(clamp(Math.exp(gauss()*.65),.25,2.8)*100)/100;p.dvd=Math.round(clamp(Math.exp(gauss()*.35-.06),.5,1.8)*100)/100;
  const o0=p.ovr;p.age++;
  if(p.bOvr!=null){const co=calcOvr(p,p.bOvr);if(co!==o0){const dir=o0>co?1:-1;if(calcOvr(p,p.bOvr+dir)===o0)p.bOvr+=dir;else p.ovr=co;}if(typeof ATW!=='undefined')ATW.delete(p);}
  p.pot=p.age>p.pk?p.ovr:p.bust?p.pot:Math.max(p.pot,p.ovr);if(p.bust&&p.age>p.pk)delete p.bust;delete p.sd;
}
/* retirement: kickers and punters last longest, quarterbacks next; the better a player still is, the longer he hangs on */
const RET_AGE={K:[37,42],P:[37,42],QB:[35,40]};
function retireAge(p){const [s,hard]=RET_AGE[p.pos]||[34,37],a=p.age,o=p.ovr;
  if(a>=hard+(o>=85?1:0))return true;if(a<s)return false;
  const f=o>=85?.35:o>=80?.55:o>=75?.8:o>=70?1:1.3;return R()<Math.min(.95,[.3,.45,.6,.75,.85][Math.min(4,a-s)]*f);}
const retFA=p=>(RET_AGE[p.pos]||[34])[0]+(p.pos==='QB'||p.pos==='K'||p.pos==='P'?1:0);
