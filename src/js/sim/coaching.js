/* ===== the coach's arithmetic =====
   Expected points for the team with the ball at a yard line (measured from its own goal line), the cost of being behind
   the chains on later downs, and fourth down valued as the best of going for it, kicking a field goal and punting. The
   same arithmetic decides whether to go for it on fourth down and whether to accept or decline a penalty, so both see what
   the next snap will really look like. f carries the team's own numbers: how its offense matches up (adj), its kicker's
   odds from a distance (fgP) and its punter's net (net). */
const EPK=[[0,-1],[10,-.35],[25,.55],[50,2.1],[75,3.6],[90,4.8],[95,5.3],[99,5.8]];   /* 1st & 10 (or goal), NFL-like */
const epYl=y=>{y=clamp(y,0,99);for(let j=1;j<EPK.length;j++)if(y<=EPK[j][0]){const [a,va]=EPK[j-1],[b,vb]=EPK[j];return va+(vb-va)*(y-a)/(b-a);}return EPK[EPK.length-1][1];};
function convP(togo,yl,adj){const b=togo<=1?.68:togo<=2?.6:togo<=3?.53:togo<=4?.48:togo<=5?.44:togo<=7?.38:togo<=10?.3:togo<=15?.21:.12;return clamp(b-(100-yl<=togo?.05:0)+(adj||0),.05,.85);}
function fourthVals(yl,togo,f){f=f||{};const p=convP(togo,yl,f.adj),g2=yl+togo+2;
  const go=p*(g2>=100?7-epYl(25):epYl(g2))+(1-p)*-epYl(Math.max(1,100-yl));
  const fgD=100-yl+17,fp=f.fgP?f.fgP(fgD):0,fg=fp>0?fp*(3-epYl(25))+(1-fp)*-epYl(Math.max(20,100-(yl-7))):-99;
  const land=Math.min(yl+(f.net||40),92),punt=yl+(f.net||40)>=100&&yl>=60?-epYl(20)-.15:-epYl(100-land);
  return {go,fg,punt,p};}
function epState(st,o,F){let v;const f=F&&F[st.pos];
  if(st.down>=4){const x=fourthVals(st.yl,st.togo,f);v=Math.max(x.go,x.fg,x.punt);}
  else{const t=Math.min(st.togo,100-st.yl),gl=st.togo>=100-st.yl;v=epYl(st.yl)-(st.down===1?(gl?0:t>10?.06*(t-10):-.03*(10-t)):st.down===2?-.2+.055*Math.min(t,10)+.04*Math.max(0,t-10):.2+.1*Math.min(t,10)+.04*Math.max(0,t-10));}
  return st.pos===o?v:-v;}
/* a head coach's appetite for fourth downs: steady for a team through a season, different from coach to coach */
const coachAgg=tid=>{const h=Math.sin((tid+1)*12.9898+(G&&G.year||0)*78.233)*43758.5453;return (h-Math.floor(h))*.6-.25;};
/* Game-day sensitivity. A team's talent decides most games, but not every one: the per-play and per-game randomness of the engine sits on top of the
   rating gap. Over six seeds x 25 seasons the engine turned each point of team OVR into a logit of about .23 (a 12-point favourite won about 94%),
   so the league could not hold a realistic talent spread without the best team winning almost every game. GAMEDAY.c narrows the gap the engine sees:
   for the length of one game, each player plays at  centre + c * (ovr - centre), centre being the league's average starter at his position, so
   averages, scoring and box scores keep their level and only the advantage per point of talent shrinks (every rating channel shrinks together,
   since attributes are derived from the overall). Ratings are restored as soon as the game is played; nothing is saved, and every stored or
   displayed rating stays the real one. At c = .70 the engine gives about .16 of logit per OVR point (six seeds x 25 seasons): the best team beats the worst about .87 of the time
   on a gap of about 12 points, and margins, scoring and per-team score spread are unchanged from the previous engine.
   c = 1 is the previous engine exactly.
   Since the per-position retune (GD_POS, and team OVR re-weighted to each group's measured share of winning) the OVR is a sharper
   predictor, and c = .52 holds the same calibration: over four generated leagues a 12-point favourite wins about .885, as before. */
const GAMEDAY={c:.52};
/* how much each position's talent shows on game day, on top of GAMEDAY.c. Tuned by paired measurement so winning splits
   ~46% Offense / ~46% Defense / ~8% Special Teams while preserving league scoring and point-spread calibration */
let GD_POS={QB:1.45,RB:.84,WR:.8,TE:1.25,OL:1.75,DL:1.98,LB:1.43,CB:1.12,S:1.05,K:2.25,P:2.05};
let _gdC=null;
function gdCentre(){const k=G.year+'|'+G.week+'|'+G.phase;if(_gdC&&_gdC.k===k)return _gdC.v;const v={};
  POS_ORDER.forEach(pos=>{let s=0,n=0;G.teams.forEach(t=>{(teamRatings(t.id).st1[pos]||[]).forEach(p=>{if(p.id>=0){s+=p.ovr;n++;}});});v[pos]=n?s/n:70;});
  _gdC={k,v};return v;}
function simGame(g,playoff){
  const c=GAMEDAY.c;if(c>=1)return simGameCore(g,playoff);
  if(g.fv==null)try{fanVote(g);}catch(e){softErr('fanVote',e);}   /* the fans' pick is made on the real ratings (it is display only and draws no random numbers) */
  if(!g.bk&&(g.h===G.user||g.a===G.user||playoff||g.conf!=null||g.neutral))try{bookOf(g);}catch(e){softErr('bookOf',e);}   /* so is the betting line (its total reads the teams' offense and defense) */
  const real=[teamRatings(g.h).ovr,teamRatings(g.a).ovr],C=gdCentre(),L=G.players.filter(p=>p.tid===g.h||p.tid===g.a),sv=L.map(p=>p.ovr),sb=L.map(p=>p.bOvr),pv=L.map(p=>p.pot);
  L.forEach(p=>{const m=C[p.pos]??70,no=clamp(Math.round(m+c*(GD_POS[p.pos]??1)*(p.ovr-m)),35,99);if(p.bOvr!=null)p.bOvr+=no-p.ovr;p.ovr=no;});
  try{return simGameCore(g,playoff);}
  finally{L.forEach((p,i)=>{p.ovr=sv[i];if(sb[i]!==undefined)p.bOvr=sb[i];else delete p.bOvr;if(p.pot!==pv[i])p.pot=Math.max(p.pot,Math.min(pv[i],sv[i]));});if(g.ovr)g.ovr=[real[1],real[0]].map(Math.round);}   /* (real is home first; g.ovr is away first, like everything else) */   /* the game record shows the real team ratings.
     An injury in the game may cut a ceiling, but never below the player's real rating (the cut was judged on his game-day one) */
}
function simGameCore(g,playoff){const RB2M={},TE2M={};let INJN=0;const RUN=[[0,0],[0,0]];
  g.fe=(g.h===G.user||g.a===G.user||g.neutral||g.asg)?1:0;
  if(g.fv==null)try{fanVote(g);}catch(e){softErr('fanVote',e);}
  if(!g.bk&&(g.h===G.user||g.a===G.user||playoff||g.conf!=null||g.neutral))try{bookOf(g);}catch(e){softErr('bookOf',e);}
  const sides=[g.a,g.h].map(tid=>({tid,r:unitRatings(tid)}));
  /* the lineups at kickoff, kept with the game so the field shows the men who played it (not whoever is on the roster when it is watched) */
  let DC0=null;try{DC0={};sides.forEach(s=>{DC0[s.tid]={st:Object.fromEntries(Object.entries(s.r.st1).map(([k,v])=>[k,v.map(p=>p.id)])),ros:roster(s.tid).filter(p=>!out(p)).map(p=>p.id)};});}catch(e){DC0=null;}
  const plays=[],gs=new Map(),sc=[0,0],lines=[[0,0,0,0],[0,0,0,0]];
  let q=0,clk=900,pos=0,yl=25,down=1,togo=10,ot=false,otN=0,over=false,deltas=[],scoring,spikeNext=false;
  /* timeouts per half; overtime possession tracking; each team's form on the day (any given Sunday) */
  const tmo=[3,3],otHad=[false,false],form=[gauss()*SIM_FORM,gauss()*SIM_FORM];
  const recv0=R()<.5?0:1,WX=wxFx(g);
  const add=(p,k,v)=>{if(!p||p.id<0)return;let o=gs.get(p);if(!o){o={};gs.set(p,o);}o[k]=(o[k]||0)+v;deltas.push([p.id,k,v,p.tid===sides[0].tid?0:1]);};
  const mx=(p,k,v)=>{if(!p||p.id<0)return;let o=gs.get(p);if(!o){o={};gs.set(p,o);}if(v>(o[k]||0)){MXU.push([o,k,o[k]]);o[k]=v;}};const MXU=[];
  const fOf=s=>{const Os=sides[s],Ds=sides[1-s],kk=Os.r.st1.K[0],mxD=clamp(52+(av(kk,'kpw')-70)/4+(rel(kk,'str')-kk.ovr)*.08,47,61);return {adj:clamp(((Os.r.ovr||72)-(Ds.r.ovr||72))*.008,-.12,.12),net:40+(av(Os.r.st1.P[0],'kpw')-75)*.15,fgP:d=>d>mxD?0:clamp((d<=30?.97:d<=40?.9:d<=50?.76:.55)+((d>45?av(kk,'kac')*.6+av(kk,'kpw')*.4:av(kk,'kac'))-70)/250-WX.fg*(d>40?1.6:1),.3,.99)};};
  const ab=s=>T(sides[s].tid).abbr;
  const spot=(s,y)=>y===50?'50':y<50?`${ab(s)} ${y}`:`${ab(1-s)} ${100-y}`;
  /* ---- the return game: each side's best healthy returner takes kicks and punts ---- */
  const RET={};const retOf=tid=>{const c=RET[tid];if(c&&c.k===INJN)return c.v;const v=roster(tid).filter(p=>(p.pos==='RB'||p.pos==='WR'||p.pos==='CB'||p.pos==='S')&&!out(p)).sort((a,b)=>av(b,'ret')-av(a,'ret'))[0]||null;RET[tid]={k:INJN,v};return v;};
  /* a coverage unit: the linebackers and safeties who run down kicks (tackling and speed), against an average unit */
  const STC=[null,null],stc=sd=>{if(STC[sd]!=null)return STC[sd];const r=sides[sd].r.st1,L=[...r.LB,...r.S].filter(x=>x.id>=0);return STC[sd]=L.length?avg(L.map(x=>av(x,'tak')*.5+rel(x,'spd')*.5))-73:-6;};
  const hands=p=>av(p,p.pos==='RB'?'car':'cth');
  /* kick-return stats wait for the kickoff to actually happen (a game that ends on the score never kicks off) */
  const koBuf=[];let koJust=false,retTD=null;
  const kick=recv=>{const kk=sides[1-recv].r.st1.K[0];pos=recv;down=1;togo=10;koJust=true;
    if(R()<clamp(.6+(av(kk,'kpw')-75)*.008+(rel(kk,'str')-kk.ovr)*.002,.35,.85)){yl=25;return;}   /* a big leg kicks it out of the end zone */
    const rt=retOf(sides[recv].tid);if(!rt){yl=ri(18,45);return;}
    /* the return: the returner's skill against the coverage, the odd one that breaks loose, and the odd one that goes the distance */
    const rv=av(rt,'ret'),c0=ri(-3,4),cov=stc(1-recv);
    let ret=Math.round(KR0+(rv-80)*.32-cov*.25+gauss()*6.5);const brk=R()<clamp(.03+(rv-80)*.0022-cov*.001,.006,.08);if(brk)ret+=ri(14,45);
    ret=Math.max(8,ret);let at=c0+ret;koBuf.push([rt,'kr',1]);
    /* a foul during the return: the returning team's block in the back or hold (10 yards from the spot of the foul, the run
       ends there), or the coverage team's hold (the receivers take it or the run, whichever is better) */
    let kf=null,kfDecl=null;
    if(!g.asg&&ret>=8&&R()<clamp(.032+ret*.0007,.032,.085)){
      const retSide=R()<.72,F=Math.round(c0+ret*(.25+.6*R())),SR=sides[retSide?recv:1-recv].r.st1;
      const pl=fpick(retSide?[...SR.S,...SR.CB,...SR.LB]:[...SR.LB,...SR.S],(x,i)=>1);
      if(pl&&F>=4&&F<=96){const what=retSide?(R()<.7?'illegal block in the back':'holding'):'holding',sd=retSide?recv:1-recv;
        if(retSide){const y=Math.min(10,Math.floor(F/2));kf={F,y,pl,what,sd,yl:F-y,run:F-c0};}
        else{const y=Math.min(10,Math.floor((100-F)/2));
          if(F+y>at)kf={F,y,pl,what,sd,yl:F+y,run:F-c0};
          else kfDecl={F,pl,what,sd};}}}
    if(kf){ret=kf.run;koBuf.push([rt,'krY',Math.max(0,ret)],[kf.pl,'pen',1],[kf.pl,'penY',kf.y]);yl=clamp(kf.yl,1,99);pos=recv;down=1;togo=Math.min(10,100-yl);
      koBuf.push({txt:`Flag: ${kf.what} on ${ab(kf.sd)} ${kf.pl.pos} ${pname(kf.pl)} on the return — ${kf.y} yard${kf.y===1?'':'s'} from the spot of the foul, ${ab(recv)} ball at the ${spot(recv,yl)}`,x:{pen:1,acc:1,pid:kf.pl.id,pt:kf.sd,py:kf.y,kor:1,kF:kf.F,nko:0}});return;}
    if(at>=100||(brk&&R()<clamp(.11+(rv-80)*.006-cov*.003,.03,.25))){koBuf.push([rt,'krY',100-c0],[rt,'krT',1]);retTD={s:recv,p:rt,y:100-c0,k:'kickoff'};yl=99;return;}
    at=Math.min(at,96);ret=at-c0;
    if(R()<clamp(.009+(72-hands(rt))*.00025,.003,.02)){koBuf.push([rt,'krY',Math.max(0,ret)],[rt,'fum',1],[rt,'fuL',1]);pos=1-recv;yl=clamp(100-at,1,99);togo=Math.min(10,100-yl);
      koBuf.push({txt:`${pname(rt)} FUMBLES on the return — recovered by ${ab(1-recv)} at the ${spot(1-recv,yl)}`,x:{nko:1,kf:recv+1}});return;}
    koBuf.push([rt,'krY',ret]);yl=clamp(at,1,99);
    if(kfDecl)koBuf.push({txt:`Flag: ${kfDecl.what} on ${ab(kfDecl.sd)} ${kfDecl.pl.pos} ${pname(kfDecl.pl)} on the return — declined, return stands`,x:{decl:1,pid:kfDecl.pl.id,pt:kfDecl.sd,kor:1,kF:kfDecl.F,nko:0}});};
  /* ---- flags: discipline decides who draws them; getting beaten makes a player grab ---- */
  const DFM=new Map(),RVM=new Map(),CVM=new Map();   /* a player's ratings don't change during a game: work each figure out once */
  const DF=x=>{if(!x||x.id<0)return 1.3;let v=DFM.get(x.id);if(v==null){v=Math.exp((74-av(x,'dsc'))*.035);DFM.set(x.id,v);}return v;},mF=L=>{const v=L.filter(x=>x&&x.id>=0);return v.length?v.reduce((a,x)=>a+DF(x),0)/v.length:1;};
  const fpick=(L,w)=>{const v=L.filter(x=>x);return wpick(v,v.map((x,i)=>DF(x)*(w?w(x,i):1)));};
  const OD=['','1st','2nd','3rd','4th'];
  /* enforce a foul: offense fouls move the ball back and replay the down, defense fouls move it up (half the distance near a goal line) */
  /* half the distance can't move the ball off the 1 (it would land on a goal line): no flag is thrown then */
  const flag=(side,pl,yds,what,o)=>{o=o||{};const off=side===pos,r=penEnforce({pos,yl,down,togo},{off,yds,spot:o.at,dpi:o.spot,auto:o.auto,lod:o.lod});
    if(!r)return null;const y=r.y;pos=r.pos;yl=r.yl;down=r.down;togo=r.togo;
    add(pl,'pen',1);add(pl,'penY',y);
    const res=r.to?'loss of down, turnover on downs':off?(o.lod?'loss of down':`replay ${OD[down]} down`):o.auto?'automatic first down':r.fd?'first down':`${OD[down]} and ${togo}`;
    return {q,clk:Math.max(0,clk),pos,down,togo,yl,type:'note',pen:1,...(r.fd&&!off?{pfd:1}:{}),pid:pl.id,pt:side===0?0:1,py:y,txt:`Flag: ${what} on ${ab(side)} ${pl.pos} ${pname(pl)} — ${y?`${y} yard${y===1?'':'s'}`:'half the distance to the goal'}, ${res}`,sc:sc.slice(),post:[pos,yl,down,togo],d:deltas};};
  const score=(s,pts)=>{sc[s]+=pts;lines[s][Math.min(q,4)]+=pts;scoring=true;};
  const turnover=newYl=>{pos=1-pos;yl=clamp(newYl,1,99);down=1;togo=Math.min(10,100-yl);};
  let inPlay=false;const pend=[];
  const note=(txt,x)=>(inPlay?pend:plays).push({q,clk:Math.max(0,clk),pos,down,togo,yl,type:'note',txt,sc:sc.slice(),post:[pos,yl,down,togo],d:[],...(x||{})});
  /* kickoff after a score: a team still trailing late tries an onside kick */
  const kickAfter=kicker=>{const ld=sc[kicker]-sc[1-kicker];
    if(q===3&&!ot&&ld<0&&ld>=-16&&clk>0&&(clk<=125||(clk<=200&&tmo[kicker]<=1))){
      if(R()<.14){pos=kicker;yl=ri(44,50);down=1;togo=10;note(`ONSIDE KICK — recovered by ${cn(T(sides[kicker].tid))}!`);}
      else{pos=1-kicker;yl=ri(52,58);down=1;togo=10;note(`Onside kick — ${cn(T(sides[1-kicker].tid))} recovers`);}
      clk=Math.max(1,clk-ri(2,4));return;}
    kick(1-kicker);};
  /* after a touchdown: kick the extra point, or go for two when the score calls for it */
  const pat=(s,Os,Ds)=>{const ld=sc[s]-sc[1-s],kk=Os.r.st1.K[0];
    if(q===3&&!ot&&[-2,-5,-10,1,5].includes(ld)){const ok=R()<clamp(.48+(Os.r.passO-Ds.r.passD)/140,.36,.6);if(ok)score(s,2);return ok?'. Two-point try is GOOD':'. Two-point try fails';}
    if(ot&&otHad[0]&&otHad[1]&&ld>0)return '';
    add(kk,'xpa',1);if(R()<clamp(.945+(av(kk,'kac')-70)*.0024-WX.fg*.4,.84,.995)){score(s,1);add(kk,'xpm',1);return `. ${pname(kk)} extra point is good`;}return `. ${pname(kk)} extra point is NO GOOD`;};
  kick(recv0);{const kb=k=>koBuf.find(x=>Array.isArray(x)&&x[1]===k),kr=kb('kr'),rcv=T(sides[recv0].tid),kck=T(sides[1-recv0].tid);const sp=yl<50?`the ${rcv.abbr} ${yl}`:yl===50?'midfield':`the ${kck.abbr} ${100-yl}`;const tail=!kr?' — touchback':(kb('pen')||kb('fum')||kb('krT')||pos!==recv0)?'':` — ${pname(kr[0])} returns it to ${sp}`;note(`${cn(rcv)} receives the opening kickoff${tail}`);}
  let guard=0;
  while(!over&&guard++<900){
    /* the kickoff happened: its return stats and any fumble count now (no kickoff at halftime/end-of-game buzzer; Q1/Q3 buzzer kickoffs open the next quarter) */
    if(clk<=0&&(q===1||q>=3)){koBuf.length=0;if(retTD&&retTD.k==='kickoff')retTD=null;}
    if(!(clk<=0&&(q===0||q===2))&&koBuf.length){{const lr=plays[plays.length-1];if(lr&&Array.isArray(lr.d))deltas=lr.d;}koBuf.forEach(x=>{if(Array.isArray(x))add(x[0],x[1],x[2]);else note(x.txt,x.x||{nko:1});});koBuf.length=0;}
    if(retTD&&!(clk<=0&&(q===0||q===2)&&retTD.k==='kickoff')){const T0=retTD;retTD=null;deltas=[];const rs=T0.s;score(rs,6);if(ot)otHad[rs]=true;
      let tx=`${pname(T0.p)} returns the ${T0.k} ${T0.y} yards for a TOUCHDOWN`;tx+=pat(rs,sides[rs],sides[1-rs]);
      plays.push({q,clk:Math.max(0,clk),pos:rs,down:1,togo:10,yl:99,type:'note',ret:1,txt:tx,sc:sc.slice(),post:[rs,99,1,10],d:deltas,big:1});
      if(ot&&sc[0]!==sc[1]&&otHad[0]&&otHad[1]){over=true;continue;}
      kickAfter(rs);continue;}
    if(clk<=0){
      if(q===1){q=2;clk=900;tmo[0]=tmo[1]=3;spikeNext=false;note('Halftime');kick(1-recv0);}
      else if(q===0||q===2){q++;clk=900;note(`End of the ${ORD[q]} quarter`);}
      else{
        if(sc[0]!==sc[1])break;
        otN++;q=4;if(lines[0].length<5){lines[0].push(0);lines[1].push(0);}clk=600;tmo[0]=tmo[1]=2;spikeNext=false;
        if(!ot){ot=true;note('Overtime — both teams get a possession');kick(R()<.5?0:1);}
        else note(otN===2?'Second overtime — next score wins':`Overtime period ${otN} — next score wins`);
      }
      continue;
    }
    const pre={q,clk,pos,down,togo,yl};deltas=[];scoring=false;let extra='';inPlay=true;const kj=koJust;koJust=false;let PF=null;MXU.length=0;const SN={sc:sc.slice(),ln:lines.map(a=>a.slice()),kb:koBuf.length,tmo:tmo.slice(),spk:spikeNext};
    const O=sides[pos],D=sides[1-pos],S=O.r.st1,DS=D.r.st1;
    if(ot)otHad[pos]=true;
    const lead=sc[pos]-sc[1-pos],endG=q===3||ot,late=endG&&clk<360;
    const k0=S.K[0],fgD=100-yl+17,fgMax=clamp(52+(av(k0,'kpw')-70)/4+(rel(k0,'str')-k0.ovr)*.08,47,61),inRng=fgD<=fgMax;
    /* two-minute drill: end of the first half, or trailing late */
    const hurry=(q===1&&clk<=120&&!(yl<=25&&clk<=40))||(endG&&((lead<0&&clk<=(lead<-8?330:170))||(lead===0&&clk<=75)));
    const protect=endG&&!ot&&lead>0&&clk<=330;
    const home=g.neutral||g.asg?0:pos===1?1.3:-.8;
    const fz=form[pos]-form[1-pos],gb=q>=2&&lead<=-14?2:q>=2&&lead<=-9&&q===3?1.5:q>=2&&lead>=14?-2.5:0;   /* garbage time: soft coverage when the game is out of hand */
    const tg=[S.WR[0],S.WR[1],S.WR[2],S.TE[0],S.RB[0]],tw=(()=>{let w=[.3,.22,.14,.19,.15].map((x,i)=>tg[i].id<0?1e-6:x*Math.pow(tg[i].ovr/72,3.2));   /* an empty spot (a practice-squad stand-in) isn't thrown to */for(let k=0;k<3;k++){const s=w.reduce((a,b)=>a+b,0);w=w.map(x=>Math.min(x/s,.26));}return w;})();
    const defs=[...DS.DL,...DS.LB,...DS.CB,...DS.S],dw=capW([1.3,1.3,1.3,2.6,2.6,2.6,1.4,1.4,1.4,2,2].map((w,i)=>w*Math.pow(defs[i].ovr/72,1)*Math.pow(av(defs[i],'tak')/72,1.2)*Math.pow(av(defs[i],defs[i].pos==='CB'?'spd':'pur')/72,.6)*Math.pow(Math.max(30,rel(defs[i],'acc'))/72,.4)),.17);
    const sw=x=>Math.pow(x.ovr/72,6),inv=[];
    let lastTk=null;const tkl=()=>{const x=wpick(defs,dw);add(x,'tk',1);inv.push([x,.55]);lastTk=x;};
    let txt='',type='',dur=0,oob=false,special=null,meta=null,hur=0,hz=null,pf=null,pd=null,pcn=null,pck=0,afterP=null;
    /* the second back (a fullback in two-back sets) and the second tight end: looked up once per team, again only after an injury */
    const rb2=()=>{const c=RB2M[O.tid];if(c&&c.k===INJN)return c.v;const v=roster(O.tid).filter(p=>p.pos==='RB'&&!out(p)).sort((a,b)=>b.ovr-a.ovr)[1]||S.RB[0];RB2M[O.tid]={k:INJN,v};return v;};
    const te2=()=>{const c=TE2M[O.tid];if(c&&c.k===INJN)return c.v;const v=roster(O.tid).filter(p=>p.pos==='TE'&&!out(p)).sort((a,b)=>b.ovr-a.ovr)[1]||null;TE2M[O.tid]={k:INJN,v};return v;};
    const FE=g.fe?{o:{}}:null;let SQ=null;const Bq=p=>{if(!SQ)return R()<p;const e=SQ.u<p;SQ.u=e?SQ.u/Math.max(p,1e-9):(SQ.u-p)/Math.max(1-p,1e-9);return e;};
    const qb=S.QB[0];
    const qv=k=>av(qb,k);
    /* victory formation: the leader can run out the clock */
    if(endG&&!ot&&lead>0){const dl=5-down;if(clk<=2*dl+40*Math.max(0,dl-1-tmo[1-pos]))special='kneel';}
    if(!special&&q===1&&clk<=25&&yl<=30&&!inRng&&down<=3)special='kneel';   /* on 4th down they punt instead */
    /* last play of a half or game: kick it if it helps */
    if(!special&&fgD<=fgMax+(q===1||clk<=7?4:0)&&clk<=(tmo[pos]>0?7:11)&&(q===1||(endG&&lead<=0&&lead>=-3)))special='fg';
    if(!special&&endG&&!ot&&lead<=-9&&lead>=-11&&inRng&&clk<=24&&clk>=4&&(q===3))special='fg';
    if(!special&&spikeNext&&down<=3)special='spike';
    spikeNext=false;
    if(!special&&down===4){
      let d=null;
      if(endG&&lead<0){
        /* desperation scales with the clock and the field: deep in his own end a coach still punts until time is really short */
        const mid=yl>=45||(yl>=35&&togo<=2);
        if(lead>=-3)d=inRng?'fg':(ot||clk<=150||(clk<=420&&mid&&togo<=5)?'go':null);
        else if(lead>=-8)d=ot||clk<=180||(clk<=360&&(mid||togo<=1))?'go':(inRng?'fg':null);
        else d=inRng&&lead>=-11&&clk>150?'fg':clk<=270||(clk<=480&&mid&&togo<=6)?'go':null;
      }else if(endG&&lead===0&&inRng)d='fg';
      else if(protect)d=inRng?'fg':'punt';
      if(!d){const V=fourthVals(yl,togo,fOf(pos)),kickV=Math.max(inRng?V.fg:-99,V.punt),ag=coachAgg(O.tid)+gauss()*.3-.45-(yl<50?.12+.55*(50-yl)/50:0)-(yl>=80?.35:0);   /* coaches are more careful than the arithmetic, most of all in their own end */
        d=V.go+ag>kickV?'go':inRng&&V.fg>=V.punt?'fg':'punt';}
      if(d!=='go')special=d;
    }
    if(special==='kneel'){
      dur=2;type='kneel';add(qb,'car',1);add(qb,'rY',-1);yl=Math.max(1,yl-1);txt=`${pname(qb)} takes a knee`;
      down++;togo++;if(down>4){txt+=' — turnover on downs';turnover(100-yl);}
    }else if(special==='spike'){
      dur=1;type='spike';add(qb,'att',1);down++;txt=`${pname(qb)} spikes the ball to stop the clock`;
    }else if(special==='fg'){
      const k=S.K[0];
      if(!kj&&!g.asg&&clk>15&&k&&k.id>=0&&R()<.0022*DF(k)){const fl=flag(pos,k,5,'delay of game');if(fl){plays.push(fl);inPlay=false;pend.length=0;continue;}}
      const ka=fgD>45?av(k,'kac')*.6+av(k,'kpw')*.4:av(k,'kac'),clutch=ot||(endG&&Math.abs(lead)<=8),pm=clamp((fgD<=30?.97:fgD<=40?.9:fgD<=50?.76:.55)+(ka-70)/250+(clutch?(av(k,'awr')-74)*.0025:0)-WX.fg*(fgD>40?1.6:1),.3,.99);   /* composure counts when the kick matters */
      dur=ri(4,6);
      add(k,'fga',1);
      if(R()<pm){add(k,'fg',1);mx(k,'fgL',fgD);score(pos,3);type='fg';txt=`${pname(k)} ${fgD}-yd field goal is GOOD`;kickAfter(pos);}
      else{type='miss';txt=`${pname(k)} ${fgD}-yd field goal is no good`;turnover(Math.max(20,100-(yl-7)));}
    }else if(special==='punt'){
      /* special teams: fouls before the kick, on the snap or on the punter */
      let ikDecl=null;
      if(!kj&&!g.asg){const xr=R(),fsR=.0032*mF(S.OL),ofR=.0042*mF([...DS.DL,...DS.LB]),dgR=.0022*DF(S.P[0]),rkR=.0038*mF([...DS.DL,...DS.LB]),ikR=.0055*mF([...DS.DL,...DS.LB]);let fl=null;
        if(xr<fsR)fl=flag(pos,fpick([...S.OL,S.TE[0],...S.WR],(x,i)=>i<5?1:.3),5,'false start');
        else if(xr<fsR+ofR)fl=flag(1-pos,fpick([...DS.DL,...DS.LB],(x,i)=>i<3?1:.5),5,'offside');
        else if(xr<fsR+ofR+dgR){fl=flag(pos,S.P[0],5,'delay of game');}
        else if(xr<fsR+ofR+dgR+rkR){fl=flag(1-pos,fpick([...DS.DL,...DS.LB],(x,i)=>i<3?1:.5),15,'roughing the kicker',{auto:1});if(fl)fl.txt+=' (the punt is nullified)';}
        else if(xr<fsR+ofR+dgR+rkR+ikR){const who=fpick([...DS.DL,...DS.LB],(x,i)=>i<3?1:.5);
          /* running into the kicker: five yards, and the kicking team takes it only when it gives them a first down */
          if(5>=togo){fl=flag(1-pos,who,5,'running into the kicker');}
          else if(who){ikDecl={pid:who.id,side:1-pos,k:'rk',acc:0};note(`Flag: running into the kicker on ${ab(1-pos)} ${who.pos} ${pname(who)} — declined, the punt stands`,{decl:1,pid:who.id,pt:1-pos});}}
        if(fl){plays.push(fl);inPlay=false;pend.length=0;continue;}}
      /* the punter's rating sets distance, hang-time pins near the goal line, and the odd shank */
      const pu=S.P[0],pr=av(pu,'kac'),sh=R()<clamp(.045-(pr-60)*.0014,.006,.05)*clamp(1-(av(pu,'awr')-75)*.025,.4,1.6);let net=sh?ri(14,28):Math.round(PG0+(av(pu,'kpw')-70)*.33+(rel(pu,'str')-pu.ovr)*.08+gauss()*5),land=yl+net;dur=ri(8,12);type='punt';add(pu,'pn',1);
      const rt=sh?null:retOf(D.tid);
      /* a blocked punt: the rush against the protection, and how long the punter takes to get it off */
      const PB=(()=>{if(sh||g.asg)return null;
        const rush=[...DS.DL.slice(0,4),...DS.LB.slice(0,2)].filter(x=>x&&x.id>=0),prot=[...S.OL,S.TE[0],S.RB[0]].filter(x=>x&&x.id>=0);if(!rush.length||!prot.length)return null;
        const rq=x=>av(x,'bsh')*.4+av(x,'spd')*.3+av(x,'str')*.15+av(x,'awr')*.15,pq=x=>av(x,'pbk')*.5+av(x,'str')*.25+av(x,'awr')*.25;
        const snapT=clamp(2.05-(av(pu,'awr')-75)*.006-(av(pu,'kac')-70)*.003-(rel(pu,'agi')-pu.ovr)*.004,1.75,2.45);
        const pB=clamp(.0085*Math.exp((avg(rush.map(rq))-avg(prot.map(pq)))*.05)*Math.exp((snapT-2.05)*3.4)*Math.exp((stc(1-pos)-stc(pos))*.012),.0012,.035);
        if(R()>=pB)return null;
        const by=wpick(rush,rush.map(x=>Math.pow(rq(x)/72,6))),lane=ri(0,5),dy=Math.min(3,Math.max(2-yl,ri(-7,3)));let s=yl+dy;
        const kRec=R()<.4,recv=kRec?wpick([pu,...S.OL.slice(0,4),S.RB[0]].filter(x=>x&&x.id>=0),[1.6,1,1,1,1,1.3]):(R()<.45?by:(()=>{const pool=[...DS.DL,...DS.LB,...DS.S].filter(x=>x&&x.id>=0);return wpick(pool,pool.map(()=>1));})());
        return {by,lane,dy,s,kRec,rec:recv,snapT:Math.round(snapT*100)/100,reach:Math.round((avg(rush.map(rq))-avg(prot.map(pq)))*10)/10};})();
      if(PB){const b=PB;add(pu,'pbk',1);add(b.by,'pblk',1);type='punt';dur=ri(6,10);
        if(b.kRec){
          if(b.s>=yl+togo){txt=`${possN(pname(pu))} punt is BLOCKED by ${pname(b.by)} — recovered by ${pname(b.rec)} at the ${spot(pos,b.s)}, first down`;down=1;yl=b.s;togo=Math.min(10,100-yl);meta={pb:{by:b.by.id,rec:b.rec.id,k:1,dy:b.dy,lane:b.lane,s:b.s,fd:1}};}
          else{txt=`${possN(pname(pu))} punt is BLOCKED by ${pname(b.by)} — recovered by ${pname(b.rec)} at the ${spot(pos,b.s)}, ${ab(1-pos)} takes over`;meta={pb:{by:b.by.id,rec:b.rec.id,k:1,dy:b.dy,lane:b.lane,s:b.s}};turnover(100-b.s);}}
        else{
          /* the defense gets it: a scoop-and-score is likelier the closer it is to the goal line and the faster the man who has it */
          const sp=av(b.rec,'spd')+(av(b.rec,'ret')-55)*.25,pT=clamp((b.s<=12?.52:b.s<=30?.22:.07)+(sp-75)*.004,.02,.7),td=R()<pT;let ret=td?b.s:Math.max(0,Math.min(b.s-1,Math.round(Math.max(0,R()*8-1+(sp-75)*.04))));
          meta={pb:{by:b.by.id,rec:b.rec.id,k:0,dy:b.dy,lane:b.lane,s:b.s,ret,td:td?1:0}};inv.push([b.by,.5]);
          if(td){txt=`${possN(pname(pu))} punt is BLOCKED by ${pname(b.by)} — scooped up by ${pname(b.rec)}`;turnover(100-b.s);retTD={s:pos,p:b.rec,y:b.s,k:'blocked punt'};}
          else{txt=`${possN(pname(pu))} punt is BLOCKED by ${pname(b.by)} — recovered by ${pname(b.rec)} at the ${spot(pos,b.s)}${ret>0?`, returned ${ret}`:''}`;turnover(100-b.s+ret);
            const cv2=[...S.OL,S.RB[0],S.TE[0],pu].filter(x=>x&&x.id>=0);if(ret>0&&cv2.length)add(wpick(cv2,cv2.map(x=>Math.pow((av(x,'spd')*.5+av(x,'str')*.5)/65,2))),'tk',1);}}}
      else if(sh){txt=`${pname(pu)} shanks a punt, just ${net} yards`;add(pu,'pnY',Math.min(net,99-yl));turnover(100-Math.min(land,99));}
      else if(land<95&&rt){
        /* a returnable punt: hang time and placement against the returner. A sure-handed returner with room runs it back; a booming,
           well-placed punt or a pinned returner means a fair catch; shaky hands now and then put it on the ground */
        const rv=av(rt,'ret'),cov=stc(pos),hang=(av(pu,'kpw')-70)*.5+(pr-70)*.3+(rel(pu,'str')-pu.ovr)*.15;add(pu,'pnY',net);mx(pu,'pnL',net);
        if(R()<clamp(.012+(72-hands(rt))*.0003,.004,.03)){add(rt,'fum',1);add(rt,'fuL',1);txt=`${pname(pu)} punts ${net} yards — MUFFED by ${pname(rt)}, recovered by ${ab(pos)} at the ${spot(1-pos,100-land)}`;
          yl=land;down=1;togo=Math.min(10,100-yl);meta={muff:1};inv.push([rt,.6]);}
        else if((()=>{const pF=clamp(.36-(rv-78)*.012+hang*.008+(land>=80?.25:0),.12,.85);if(!FE)return R()<pF;
          /* (field engine) the gunner's race against the ball: the earlier he gets there, the likelier the fair catch. The
             returner fair-catches when the gunner beats the ball down; when he's late, the returner has room and runs.
             Stored as how many seconds before (-) or after (+) the ball lands the first gunner gets to the returner */
          const z=feN(),u=fePhi(z),zc=(()=>{let lo=-4,hi=4;for(let k=0;k<30;k++){const md=(lo+hi)/2;if(fePhi(md)<pF)lo=md;else hi=md;}return lo;})(),fair=u<pF;
          FE.o.gm=feR2(fair?-(.12+.35*Math.min(2,zc-z)):(.3+.55*Math.min(2.5,z-zc)));return fair;})()){txt=`${pname(pu)} punts ${net} yards, fair catch by ${pname(rt)}`;if(land>=80)add(pu,'i20',1);turnover(100-land);}
        else{let rr=Math.max(0,Math.round(PR0+(rv-78)*.22-cov*.15+gauss()*4));const brk=R()<clamp(.022+(rv-80)*.0018-cov*.001,.004,.06);if(brk)rr+=ri(12,45);
          const c=100-land;add(rt,'prt',1);inv.push([rt,1]);
          /* a foul during the return: the return team's block in the back or hold (10 yards from the spot of the foul),
             or the coverage team's hold (accepted when it improves on the return, otherwise declined) */
          const rf=!ikDecl&&!g.asg&&rr>=5&&R()<clamp(.032+rr*.0009,.032,.08)?(()=>{const retSide=R()<.72,F=Math.round(c+Math.min(rr,95-c)*(.25+.6*R())),pl=fpick(retSide?[...DS.S,...DS.CB,...DS.LB]:[...S.LB,...S.S],()=>1);return pl&&F>=4&&F<=96?{F,pl,retSide,what:retSide?(R()<.7?'illegal block in the back':'holding'):'holding',sd:retSide?1-pos:pos}:null;})():null;
          if(rf&&rf.retSide&&c+rr>=100)rr=Math.min(rr,98-c);
          if(!(rf&&rf.retSide)&&(c+rr>=100||(brk&&R()<clamp(.2+(rv-80)*.008-cov*.004,.06,.4)))){add(rt,'prY',100-c);add(rt,'prT',1);txt=`${pname(pu)} punts ${net} yards, fielded by ${pname(rt)}`;turnover(c);retTD={s:pos,p:rt,y:100-c,k:'punt'};}
          else{rr=Math.min(rr,95-c);add(rt,'prY',rr);txt=`${pname(pu)} punts ${net} yards, ${rr?`returned ${rr} by ${pname(rt)}`:`${pname(rt)} is stopped where he fields it`}`;if(c+rr<=20)add(pu,'i20',1);
            {const cv2=[...S.LB,...S.S].filter(x=>x.id>=0);if(cv2.length&&rr>0)add(wpick(cv2,cv2.map(x=>Math.pow(av(x,'tak')/72,2))),'tk',1);}
            const endSpot=c+rr;turnover(endSpot);meta={pr:rr};
            if(rf){const F2=rf.F,sd=rf.sd,r0=penEnforce({pos,yl,down,togo},{off:rf.retSide,ns:true,yds:10,spot:F2});
              const rfAcc=!!(r0&&(rf.retSide||r0.yl>endSpot));
              meta.fl={pid:rf.pl.id,side:sd,k:'ret',spot:F2,acc:rfAcc?1:0};
              if(rfAcc){afterP=()=>{deltas=[];add(rf.pl,'pen',1);add(rf.pl,'penY',r0.y);
                pos=r0.pos;yl=r0.yl;down=r0.down;togo=r0.togo;note(`Flag: ${rf.what} on ${ab(sd)} ${rf.pl.pos} ${pname(rf.pl)} on the return — ${r0.y} yard${r0.y===1?'':'s'} from the spot of the foul, ${ab(pos)} ball at the ${spot(pos,yl)}`,{pen:1,acc:1,pid:rf.pl.id,pt:sd,py:r0.y,kF:F2,retF:1,d:deltas});};}
              else{afterP=()=>{note(`Flag: ${rf.what} on ${ab(sd)} ${rf.pl.pos} ${pname(rf.pl)} on the return — declined, return stands`,{decl:1,pid:rf.pl.id,pt:sd,kF:F2,retF:1});};}}}}
      }
      else if(land>=90){if(R()<clamp(.42-(pr-60)*.009,.06,.45)){txt=`${pname(pu)} punts into the end zone, touchback`;add(pu,'pnY',100-yl);mx(pu,'pnL',100-yl);turnover(20);}
        else{const at=clamp(Math.round(3+(85-pr)*.15+R()*9),1,15);land=100-at;txt=`${pname(pu)} punts ${land-yl} yards, downed at the ${spot(1-pos,at)}`;add(pu,'pnY',land-yl);mx(pu,'pnL',land-yl);add(pu,'i20',1);turnover(at);}}
      else{txt=`${pname(pu)} punts ${net} yards`;add(pu,'pnY',net);mx(pu,'pnL',net);if(land>=80)add(pu,'i20',1);turnover(100-land);}
      if(ikDecl&&!(meta&&meta.fl)){meta=meta||{};meta.fl=ikDecl;}
    }else{
      let pp=down===3&&togo>=5?.8:down===3?.5:togo>=8?.62:.53;
      if(hurry)pp=down===3&&togo<=2?.6:.86;else if(protect)pp=down===3&&togo>=7?.45:.16;else if(late&&lead<0)pp=.78;else if(q>=2&&lead>=14)pp=.36;else if(endG&&lead>=9)pp=Math.min(pp,.42);
      let gain=0,to=false;if(!hurry)pp-=WX.pp;
      const isPass=R()<pp;
      /* the call: the formation (and from it, the defense's call); the concept comes once the play's depth or carrier is known */
      const ctx={down,togo,toGoal:100-yl,hurry,protect,lead},OI=pbId(O.tid,O.r),DI=pbId(D.tid,D.r),PFp=PB_OF[pf=pbForm(isPass,ctx,OI)].p;pd=pbDef(pf,ctx,DI,D.r);
      /* ---- flags before the snap, and fouls that wipe out the play (not on the first snap after a kickoff) ---- */
      if(!kj&&!g.asg){let fl=null;const xr=R();
        const fsR=FS0*mF(S.OL),ofR=OFS0*mF([...DS.DL,...DS.LB]),dgR=!hurry&&qb&&qb.id>=0?.0016*DF(qb):0;
        const hlR=isPass?HLP0*mF(S.OL)*Math.exp(clamp((D.r.rushA-O.r.pblkA)*.035,-.6,.6)):HLR0*mF(S.OL)*Math.exp(clamp((D.r.stopA-O.r.rblkA)*.035,-.6,.6));
        const dhR=isPass?DHL0*mF(DS.CB):0;
        if(xr<fsR)fl=flag(pos,fpick([...S.OL,S.TE[0],...S.WR,S.RB[0]],(x,i)=>i<5?1:i===5?.5:.25),5,'false start');
        else if(xr<fsR+ofR)fl=flag(1-pos,fpick([...DS.DL,...DS.LB],(x,i)=>i<3?1:.4),5,'offside');
        else if(xr<fsR+ofR+dgR)fl=flag(pos,qb,5,'delay of game');
        else if(xr<fsR+ofR+dgR+hlR){PF={side:pos,pl:fpick([...S.OL,S.TE[0]],(x,i)=>i<5?Math.pow(Math.max(5,100-av(x,isPass?'pbk':'rbk')),1.5):Math.pow(Math.max(5,100-av(x,isPass?'pbk':'rbk')),1.5)*.3),yds:10,what:'holding',k:'hold'};}
        else if(xr<fsR+ofR+dgR+hlR+dhR){PF={side:1-pos,pl:fpick([...DS.CB,...DS.S],(x,i)=>(i<3?1:.4)*Math.pow(Math.max(5,100-av(x,'mcv')),1.2)),yds:5,what:'defensive holding',auto:1,k:'dhold'};}
        if(fl){plays.push(fl);inPlay=false;continue;}}
      if(isPass){
        const dP=clamp((O.r.passO-D.r.passD)*SIM_K+home+fz+gb-(hurry?2.5:0),-10,10),qd=qb.ovr-72,pr=D.r.rush-O.r.pblk+(D.r.rushD-O.r.pblkD)+(D.r.rushD-O.r.pblkD+1)*.6+((D.r.dlPow-O.r.olStr)+(D.r.dlFin-O.r.olAgi))*.4-O.r.olAwr*.22-O.r.rbPro*.25,sv=avg(DS.S.map(x=>x.ovr))-72+D.r.covD*.6,toGoal=100-yl;
        /* how far downfield: a big arm and deep touch push it out, short-area accuracy keeps it underneath; the situation matters too */
        /* a big arm and deep touch (against his own overall) take more shots downfield; a weak arm checks it down. Short accuracy
           no longer pulls throws shorter (that made a more accurate passer worse): it pays off in the completions and picks below */
        const qo=qb.ovr,dpW=clamp(.16+(qv('thp')-72)*.0025+(qv('dac')-qo)*.003+(togo>=15?.07:0)+(hurry&&clk<=40?.12:0)-(protect?.1:0)-(toGoal<25?.12:0)-WX.deep,.02,.42);
        const shW=clamp(.5+(qo-qv('dac'))*.0015+(qo-qv('thp'))*.0015+(togo<=4?.1:0)+(toGoal<12?.15:0),.3,.75),xr=R();
        let dp=xr<dpW?'d':xr<dpW+shW?'s':'m';if(dp==='d'&&toGoal<22)dp='m';
        /* the rush: blockers vs. pass rushers, the quarterback's feel for the pocket; a mobile quarterback can slip it */
        /* a designed rollout: movement passers and those who throw well on the run get out of the pocket by design, away from the rush */
        const boot=!hurry&&!protect&&dp!=='d'&&R()<clamp(.05+(av(qb,'spd')-72)*.0025+(qv('tor')-qo)*.003,.015,.15);
        let esc=boot?'run':null,shedN=0;
        pcn=pbPass(pf,dp,ctx,OI,boot);{const ck=pbCheck(pcn,pd.cv,qv('awr'));pcn=ck[0];pck=ck[1];}
        const PC=PB_PASS[pcn],pfit=PB_FIT[pcn][pd.cv],BZ=PB_BZ[pd.bz];
        /* the pressure package against the protection: the back's blitz pickup and the line's awareness decide how much of the
           extra rush gets home; a disguised pressure fools a quarterback who doesn't read it; a quick concept beats it */
        const pkUp=clamp(1-O.r.rbPro*.018-O.r.olAwr*.035,.55,1.45),bzM=1+(BZ.pr-1)*pkUp*(pd.bz==='sim'?clamp(1.6-(qv('awr')-60)/25,.3,1.6):1),pcPr=PC.pr*bzM/PBC_P;
        /* the second tight end or the fullback takes the third receiver's place in heavier personnel */
        const TGX=tg.slice();{const sw=PFp==='21'||PFp==='22'?rb2():PFp==='12'||PFp==='13'||PFp==='23'?te2():null;if(sw&&sw.id>=0&&sw!==TGX[3]&&sw!==TGX[4])TGX[2]=sw;}
        const TWX=TGX[2]===tg[2]?tw:(()=>{let w=[.3,.22,.14,.19,.15].map((x,i)=>TGX[i].id<0?1e-6:x*Math.pow(TGX[i].ovr/72,3.2));for(let k=0;k<3;k++){const s=w.reduce((a,b)=>a+b,0);w=w.map(x=>Math.min(x/s,.26));}return w;})();
        /* what an unpressured quarterback gets: the matchup of pattern and coverage, a hole behind a blitz, a linebacker
           frozen by play-action (more when the run game is working and the linebackers don't read it), a receiver on a linebacker */
        const paK=PC.pa?clamp(.45+((RUN[pos][1]?RUN[pos][0]/RUN[pos][1]:4.2)-4.2)*.22,0,1)-D.r.lbAwr*.02-(D.r.lbCov||0)*.01:0,mmW=PB_WRN[PFp]+1-(PB_FR[pd.fr].db-2);
        /* the coverage call decides which of the cover man's skills count most: man skill, press and quick feet in man,
           zone skill and recognition in zone (match coverage asks for both) */
        const cvS=c=>{if(!c||c.id<0)return 0;const mn=PB_CV[pd.cv].man;return mn>=1?(rel(c,'mcv')-c.ovr)*.0009+(dp!=='d'?(rel(c,'prs')-c.ovr)*.0007+(rel(c,'agi')-c.ovr)*.0009:0):mn>0?(rel(c,'mcv')+rel(c,'zcv')-2*c.ovr)*.00045:(rel(c,'zcv')-c.ovr)*.0009+(rel(c,'prc')-c.ovr)*.0004;};
        const scrn=pcn==='scr'||pcn==='bub'||pcn==='swg',pcC=pfit*.032+paK*.035+(scrn?.07:0)+clamp(mmW,-2,2)*.012-PBC_C,pcI=-pfit*.0045-paK*.002-PBC_I+(pd.cv==='c2'||pd.cv==='c4'||pd.cv==='mt'?.001:0),pcY=pfit*.9+(BZ.n?.9*BZ.n:0)+((pcn==='scr'||pcn==='bub')&&BZ.n?2.4:0)+(scrn?1.1:0)-PBC_Y;
        const bzW=pd.bz==='lb'?[1,2.6,4,6]:pd.bz==='nb'?[1,.8,.6,6]:pd.bz==='sf'?[1,.8,6,.6]:pd.bz==='zr'?[.9,2.2,4,2]:pd.bz==='sim'?[.88,1.7,1,1]:[1.04,.72,.55,.55],rushers=[...DS.DL,...DS.LB,...DS.S,...DS.CB],rwW=rushers.map((x,i)=>(i<3?2.2:i<6?1.45:i<8?.33:.16)*bzW[i<3?0:i<6?1:i<8?2:3]*Math.pow(rushV(x)/72,4)),FR0={v:null},rushPick=()=>FR0.v?rushers[FR0.v.i]:wpick(rushers,rwW);
        const pPr=clamp(clamp(PZ0+pr*SIM_PR/190-qd*SIM_QB*.0011-(av(qb,'pkt')-qb.ovr)*.0015,.025,.19)*(boot?.5:1)*pcPr,.012,.34);
        if(FE){const T=FE_T[dp]+(boot?.3:0),fr=feRush(rwW,pPr,T);FR0.v=fr;
          FE.o.r={T,w:fr.press?fr.i:-1,wt:feR2(fr.tau),p:fr.t.slice(0,6).map(x=>Math.round(Math.min(9,x)*10)/10)};}
        if(FE?FR0.v.press:R()<pPr){SQ=FE?{u:1-FR0.v.uq}:null;   /* (the field) the earlier he won, the worse for the quarterback */
          const mob=(av(qb,'spd')-70)*.6+(av(qb,'agi')-70)*.4;
          const shed=Math.max(0,(av(qb,'str')-66)*.008+(av(qb,'agi')-74)*.004),thrw=Math.max(0,(qv('awr')-77)*.004);
          if(Bq(clamp(.12+mob*.012,.03,.5)))esc=Bq(clamp(.45+mob*.02-(qv('tor')-72)*.01,.15,.85))?'scr':'run';
          else if(Bq(Math.min(.2,shed))){esc='scr';shedN=1;}   /* he shrugs off the sack and gets out */
          else if(Bq(Math.min(.14,thrw))){add(qb,'att',1);type='inc';txt=`${pname(qb)} under pressure, throws it away`;dur=ri(4,6);meta={ta:1};}
          /* poise: a quarterback with pocket presence and quick reads gets the ball out as the rush arrives (a hurried throw) */
          else if(Bq(clamp(HUR0+(av(qb,'pkt')-72)*.009+(qv('awr')-72)*.004,.06,.5))){hur=1;hz=rushPick();add(hz,'hur',1);}
          else{
            /* pass rush credit: mostly the front, some linebackers, the odd blitzing defensive back; the best rushers get more of it */
            SQ=null;const l=ri(3,9),sk=rushPick();add(sk,'sk',1);add(sk,'tk',1);add(qb,'skd',1);
            {const ol=S.OL||[];if(ol.length)add(wpick(ol,ol.map(x=>Math.pow(Math.max(4,96-av(x,'pbk')),1.6))),'sa',1);}
            inv.push([qb,2.2],[sk,.5]);gain=-l;type='sack';txt=`${pname(qb)} sacked by ${pname(sk)} for a loss of ${l}`;dur=ri(5,8);meta={sk:sk.id};
            /* the strip-sack: a hard hitter can jar it loose from a quarterback who holds it */
            if(R()<clamp(.09+(av(sk,'hpw')-72)*.003-(qv('awr')-72)*.001,.04,.16)*WX.fum){add(qb,'fum',1);add(sk,'ff',1);meta.ff=sk.id;meta.sf=1;meta.ru=qb.id;meta.fg=-l;
              if(R()<.5){const at=Math.max(1,yl-l);add(qb,'fuL',1);type='fum';to=true;meta.fa=at;
                const fr=fumRet(at,qb,sk,qb,S,[...DS.DL,...DS.LB],R,av,clamp);meta.rc=fr.rcv.id;
                if(fr.tk){meta.ti=fr.tk.id;add(fr.tk,'tk',1);}
                if(fr.td){meta.rt=at;txt=`${pname(qb)} strip-sacked by ${pname(sk)} — FUMBLE, scooped up by ${pname(fr.rcv)} and returned for a TOUCHDOWN`;score(1-pos,6);txt+=pat(1-pos,D,O);kickAfter(1-pos);}
                else if(fr.scoop&&fr.ret>0){meta.rt=fr.ret;txt=`${pname(qb)} strip-sacked by ${pname(sk)} — FUMBLE, scooped up by ${pname(fr.rcv)} at the ${spot(pos,at)}, returned ${fr.ret}`;turnover(100-at+fr.ret);}
                else{txt=`${pname(qb)} strip-sacked by ${pname(sk)} — FUMBLE, recovered by ${ab(1-pos)} at the ${spot(pos,at)}`;turnover(100-at);}}
              else txt+=`, fumbles but ${ab(pos)} falls on it`;}
          }
        }
        SQ=null;if(FE&&FR0.v&&FR0.v.press)FE.o.r.o=type==='sack'||type==='fum'?'sack':type==='inc'?'away':hur?'hur':esc==='scr'?'scr':esc==='run'?'roll':'';
        if(type==='sack'||type==='fum'||type==='inc'){}
        else if(esc==='scr'){
          /* he escapes and takes off: speed decides how far */
          const sp=av(qb,'spd')*.6+av(qb,'acc')*.4,qa2=av(qb,'agi'),scS=()=>R()<clamp(.05+(sp-75)*.008,.01,.25)?ri(10,28)+Math.round((sp-75)/3):ri(-1,7)+Math.round((sp-72)/8+(qa2-72)/12);gain=FE&&FR0.v?feQ(scS,FR0.v.us):scS();gain=Math.max(-3,gain);   /* (the field) the longer until the next rusher gets to him, the more room */if(yl+gain>=100)gain=100-yl;
          add(qb,'car',1);add(qb,'rY',gain);mx(qb,'rL',gain);type='run';inv.push([qb,1]);dur=ri(5,8);meta={scr:1};oob=R()<.35;
          txt=`${pname(qb)} ${shedN?'shakes off the sack':'escapes the rush'} and scrambles for ${gain===0?'no gain':gain<0?'a loss of '+(-gain):gain+' yd'+(gain===1?'':'s')}`;
          if(yl+gain>=100)add(qb,'rT',1);else{tkl();if(oob&&((q===1&&clk<=120)||(endG&&clk<=300)))txt+=', out of bounds';}
        }else{const tg=TGX,tw=TWX;
          if(esc==='run'&&dp==='d')dp='m';
          /* a hurried throw: no time to wait on the deep route unless he has a cannon, and often the quick outlet */
          if(hur){if(dp==='d'&&qv('thp')<86)dp='m';if(dp!=='s'&&R()<.45)dp='s';}
          /* who gets the ball depends on the throw: burners deep, route runners in the intermediate area, backs and slot receivers underneath */
          const fit=x=>(rel(x,'rls')-x.ovr)*.04+(rel(x,'awr')-x.ovr)*.03+(dp==='d'?(av(x,'spd')-72)*.09+(av(x,'spc')-72)*.03:dp==='s'?((av(x,'agi')+av(x,'rte'))/2-72)*.05+(av(x,'cth')-72)*.03:(av(x,'rte')-72)*.06+(av(x,'cit')-72)*.03);
          const roleW=dp==='d'?[1.25,1.1,.8,.55,.12]:dp==='s'?[.85,.9,1.15,1.15,1.4]:[1.05,1,1,1.2,.55];
          const cvOf=i=>i<3?(DS.CB[i]||DS.CB[0]):i===3?(DS.S[0]||DS.LB[0]):(DS.LB[0]||DS.S[0]);
          /* the matchup: what the receiver does well at this depth against what his defender does well */
          /* deep: speed, burst, the spectacular catch; short: release, quickness, hands; intermediate: routes, hands in traffic, reading the coverage */
          const Rv0=x=>dp==='d'?rel(x,'spd')*.32+rel(x,'acc')*.08+rel(x,'spc')*.22+rel(x,'rte')*.15+rel(x,'rls')*.08+rel(x,'cth')*.15
            :dp==='s'?rel(x,'rte')*.28+rel(x,'rls')*.14+rel(x,'agi')*.18+rel(x,'acc')*.15+rel(x,'cth')*.25
            :rel(x,'rte')*.3+rel(x,'cth')*.2+rel(x,'cit')*.15+rel(x,'spd')*.1+rel(x,'acc')*.05+rel(x,'awr')*.2;
          /* corners and safeties: man and zone skills, speed and burst to recover deep, press and quick feet short, recognition and awareness in between.
             Linebackers covering a back or tight end: zone drops, recognition and awareness, the speed to carry him */
          const Cv0=x=>x.pos==='LB'?(dp==='d'?rel(x,'spd')*.5+rel(x,'zcv')*.35+rel(x,'acc')*.15:dp==='s'?rel(x,'zcv')*.3+rel(x,'prc')*.2+rel(x,'awr')*.3+rel(x,'spd')*.1+rel(x,'agi')*.1:rel(x,'zcv')*.4+rel(x,'prc')*.2+rel(x,'awr')*.25+rel(x,'spd')*.15)
            :dp==='d'?rel(x,'spd')*.32+rel(x,'acc')*.1+rel(x,'mcv')*.33+rel(x,'zcv')*.25:dp==='s'?rel(x,'mcv')*.3+rel(x,'prs')*.2+rel(x,'zcv')*.25+rel(x,'agi')*.15+rel(x,'acc')*.1:rel(x,'mcv')*.33+rel(x,'zcv')*.33+rel(x,'prc')*.24+rel(x,'awr')*.1;
          /* at the line: a receiver's release against a corner's jam (press skill and strength) */
          const Rv=x=>{const k=x.id+dp;let v=RVM.get(k);if(v==null){v=Rv0(x);RVM.set(k,v);}return v;},Cv=x=>{const k=x.id+dp;let v=CVM.get(k);if(v==null){v=Cv0(x);CVM.set(k,v);}return v;};
          const jamF=(x,c)=>c.pos==='CB'?(rel(x,'rls')-(rel(c,'prs')*.8+rel(c,'str')*.2))*.35:0;
          /* the read: an aware quarterback works to the receiver who has beaten his man; a poor reader locks onto his first look.
             A back who catches the ball well is a real option, more so as the outlet under pressure */
          const mus=tg.map((x,i)=>{const c=cvOf(i);return Rv(x)-Cv(c)+jamF(x,c);}),edge=mus.map((v,i)=>v-(tg[i].ovr-cvOf(i).ovr)),mm=edge.reduce((a,b)=>a+b,0)/edge.length,rk=clamp((qv('awr')-58)*.0025,0,.1)*(hur?.5:1);
          const rbW=tg[4]&&tg[4].id>=0?Math.exp(clamp((av(tg[4],'cth')-tg[4].ovr)*.04,-.6,.6))*(hur?1.6:1):1;
          const fs=tg.map(fit),fm=fs.reduce((a,b)=>a+b,0)/fs.length,TWv=capW(tw.map((x,i)=>x*roleW[i]*PC.w[i]*Math.exp(clamp((fs[i]-fm)*.45,-.45,.45))*Math.exp(clamp((edge[i]-mm)*rk,-.6,.6))*(i===4?rbW:1)),.29),FG=FE?feGum(TWv):null,t=FG?tg[FG.i]:wpick(tg,TWv),ti=tg.indexOf(t),cv=cvOf(ti);
          if(FG){FE.o.g=FG.g.map(x=>Math.round(x*10)/10);FE.o.ti=FG.i;}
          const mu=mus[ti],cvq=Cv(cv)-72;
          /* when he is covered, it comes down to the catch in traffic (or the spectacular one deep) */
          const cc=R()<clamp(.32-mu*.015,.1,.6)?1:0,ctd=cc*((dp==='d'?rel(t,'spc'):rel(t,'cit')*.8+rel(t,'str')*.2)-t.ovr)*.007;
          const acc0=esc==='run'?qv('tor')-(boot?0:4):dp==='d'?qv('dac')*.7+qv('thp')*.3:dp==='s'?qv('sac'):qv('mac'),acc=hur?acc0*.4+qv('tor')*.45+qv('sac')*.15-4:acc0,qa=acc-72;
          meta={dp,tg:t.id,cv:cv.id};if(esc)meta.ro=1;
          const ro=esc==='run'?`${pname(qb)} rolls out, `:'';
          /* pass interference: a beaten defender grabs, a sloppy one more often; deep balls draw the most. Spot foul, first down */
          if(!g.asg&&cv&&cv.id>=0&&R()<DPI0*(dp==='d'?.028:dp==='m'?.011:.004)*DF(cv)*Math.exp(clamp(mu*.025,-.5,.5))){
            if(!PF)PF={side:1-pos,pl:cv,yds:0,dpi:dp==='d'?ri(16,38):dp==='m'?ri(9,17):ri(4,8),what:`pass interference (intended for ${pname(t)})`,auto:1,k:'dpi'};}
          add(t,'tgt',1);
          const feI=clamp((dp==='d'?.033:dp==='s'?.015:.023)-dP/1000-qa*SIM_QB*.0003-(qv('awr')-72)*SIM_QB*.00025+(cvq*.00032+sv*.00012-mu*.00014)*SIM_MU+D.r.sAwr*(dp==='s'?0:.0003)+(hurry?.008:0)+(esc?(boot?.003:.006):0)+(cv.pos!=='LB'?(av(cv,'cth')-75)*.00035:0)+D.r.lbCov*(dp==='m'?.00012:dp==='s'?.00006:0)+D.r.covX*(dp==='d'?.0003:0)+(hur?.012:0)-(dp!=='d'?(qv('sac')-qo)*.0001:0)+pcI,.005,.08);let feU=null;if(FE){const zr=feN(),ze=feN();feU=fePhi(zr*.8+ze*.6);FE.o.c=[Math.round(zr*10)/10,Math.round(ze*10)/10];}   /* (the field) the defender's break on the ball and where it's thrown */
          if(FE?feU<feI:R()<feI){
            const cov=[...DS.CB,...DS.S,...DS.LB],d=wpick(cov,cov.map((x,i)=>(x===cv?7:[2,2,2,1.6,1.6,.7,.7,.7][i])*sw(x)*Math.pow(av(x,'cth')/72,3)));add(qb,'att',1);add(qb,'pI',1);add(d,'dI',1);add(d,'pd',1);meta.int=d.id;
            const at=yl+(dp==='d'?ri(18,40):dp==='m'?ri(8,20):ri(2,9));type='int';to=true;dur=ri(6,12);
            if(at>=100){if(R()<.78){txt=`${ro}${pname(qb)} intercepted by ${pname(d)} in the end zone — touchback`;turnover(20);}
              else{const ret=ri(10,38);txt=`${ro}${pname(qb)} intercepted by ${pname(d)} in the end zone, returned to the ${spot(1-pos,ret)}`;turnover(ret);}}
            else{const rs=intRetSim(at,d,t,qb,S,R,av,clamp),ret=rs.ret;
              if(rs.tk){meta.ti=rs.tk.id;add(rs.tk,'tk',1);}
              if(rs.td){txt=`${ro}${pname(qb)} intercepted by ${pname(d)} — returned for a TOUCHDOWN`;score(1-pos,6);txt+=pat(1-pos,D,O);kickAfter(1-pos);}
              else{txt=`${ro}${pname(qb)} intercepted by ${pname(d)} at the ${spot(pos,at)}${ret?`, returned ${ret}`:', no return'}`;turnover(100-at+ret);}}
          }else{
            add(qb,'att',1);
            const [b0,lo,hi]=dp==='d'?[.42,.18,.64]:dp==='s'?[.77,.5,.9]:[.63,.36,.83];
            const feC=clamp(b0+dP/170+(rel(t,'cth')-t.ovr)*.0035+qa*SIM_QB*.0034+(mu*.0015-sv*(dp==='s'?.0002:.0006))*SIM_MU+ctd-D.r.sAwr*(dp==='d'?.003:dp==='m'?.0015:0)+(dp!=='d'?(rel(t,'awr')-t.ovr)*.003-(cv.pos==='LB'?(rel(cv,'awr')-cv.ovr)*.004:0):0)-(esc?(boot?.015:.04):0)-WX.cmp*(dp==='d'?1.6:1)+(qv('awr')-qo-1.9)*.0012-(cv.pos!=='LB'?(av(cv,'cth')-75)*.0008:0)
              -D.r.lbCov*(dp==='s'?.0013:dp==='m'?.0016:0)-D.r.covX*(dp==='d'?.0035:dp==='m'?.0012:0)-(hur?.07:0)+(hur?pcC*.4:pcC)-cvS(cv),lo,hi),feV=FE?(feU-feI)/Math.max(1e-9,1-feI):0,cOK=FE?feV>1-feC:R()<feC,feW=FE&&cOK?(feV-(1-feC))/Math.max(1e-9,feC):0;
            /* the big hit: a hard-hitting safety over the middle (a linebacker on the short stuff) can separate receiver and ball */
            let bh=null;if(cOK&&dp!=='d'&&(dp==='m'||ti>=3)){const hs=(dp==='m'?DS.S:DS.LB).filter(x=>x.id>=0);if(hs.length){const h=hs.reduce((a,b)=>av(b,'hpw')>av(a,'hpw')?b:a);if(R()<clamp((av(h,'hpw')-(dp==='m'?79:83))*.0024,0,.055)*(dp==='m'?1:.6))bh=h;}}
            if(cOK&&!bh){
              /* yards after the catch: quickness, acceleration and power against the defense's tackling and pursuit */
              const yac=(rel(t,'agi')*.35+rel(t,'acc')*.25+rel(t,'spd')*.25+(t.pos==='RB'?av(t,'btk'):t.pos==='TE'?rel(t,'str'):t.ovr)*.15-t.ovr)-D.r.tackD*.5-((rel(cv,'str')-cv.ovr)*.15+(rel(cv,'acc')-cv.ovr)*.1+(cv.pos==='CB'?0:(av(cv,'tak')-cv.ovr)*.15));   /* backs break tackles, tight ends run through them */   /* his after-catch tools relative to his overall (the overall already counts), against the tackling */
              const yacS=()=>{let gain;const pY=hur?0:pcY;
              if(dp==='s'){gain=ri(0,7)+Math.round(dP/8+yac/7+R()*3+pY);if(R()<clamp(.03+(av(t,'spd')-t.ovr-D.r.purD)*.002-D.r.covX*.0015,.008,.08))gain+=ri(10,38);}
              else if(dp==='m'){gain=ri(9,18)+Math.round(dP/8+yac/10+pY*.7);if(R()<clamp(.04+(av(t,'spd')-t.ovr-D.r.purD)*.002-D.r.covX*.0015,.01,.09))gain+=ri(8,30);}
              else gain=ri(22,42)+Math.round(dP/4+(rel(t,'spd')-rel(cv,'spd'))/4+(rel(t,'acc')-rel(cv,'acc'))/8);
              return gain;};gain=FE?feQ(yacS,feW):yacS();   /* (the field) the cleaner the catch, the more room after it */
              gain=Math.max(-3,gain);
              if(yl+gain>=100)gain=100-yl;
              add(qb,'cmp',1);add(qb,'pY',gain);mx(qb,'pL',gain);add(t,'c',1);add(t,'cY',gain);mx(t,'cL',gain);type='pass';inv.push([t,1],[qb,.3]);
              txt=`${ro}${hur?'Under pressure, ':''}${pname(qb)} ${dp==='d'?'deep ':''}pass complete to ${pname(t)} for ${gain===0?'no gain':gain<0?'a loss of '+(-gain):gain+' yd'+(gain===1?'':'s')}`;dur=hurry?ri(4,6):ri(5,8);
              oob=R()<(hurry?.45:protect?.03:.12);
              /* fumbles after the catch: sure hands hold on, big hitters knock it loose */
              let fc=false;if(yl+gain<100&&R()<clamp((.0065-(av(t,'cth')-72)*.00008+D.r.hitD/9000)*WX.fum,.003,.013)){fc=true;oob=false;
                const hx=wpick(defs,defs.map(x=>Math.pow(av(x,'hpw')/72,3)+.2)),at=yl+gain;add(t,'fum',1);add(hx,'ff',1);add(hx,'tk',1);inv.push([hx,.55]);meta.ff=hx.id;meta.fc=1;meta.fg=gain;
                meta.fa=at;
                if(R()<.55){add(t,'fuL',1);type='fum';to=true;
                  const fr=fumRet(at,t,hx,qb,S,[...DS.DL,...DS.LB,...DS.CB,...DS.S],R,av,clamp);meta.rc=fr.rcv.id;
                  if(fr.tk){meta.ti=fr.tk.id;add(fr.tk,'tk',1);}
                  if(fr.td){meta.rt=at;txt+=` — FUMBLES, forced by ${pname(hx)}, scooped up by ${pname(fr.rcv)} and returned for a TOUCHDOWN`;score(1-pos,6);txt+=pat(1-pos,D,O);kickAfter(1-pos);}
                  else if(fr.scoop&&fr.ret>0){meta.rt=fr.ret;txt+=` — FUMBLES, forced by ${pname(hx)}, scooped up by ${pname(fr.rcv)} at the ${spot(pos,at)}, returned ${fr.ret}`;turnover(100-at+fr.ret);}
                  else{txt+=` — FUMBLES, forced by ${pname(hx)}, recovered by ${ab(1-pos)} at the ${spot(pos,at)}`;turnover(100-at);}}
                else txt+=` — fumbles, forced by ${pname(hx)}, but ${ab(pos)} recovers`;}
              if(yl+gain>=100){add(qb,'pT',1);add(t,'cT',1);}else if(fc){}else{tkl();if(oob&&((q===1&&clk<=120)||(endG&&clk<=300)))txt+=', out of bounds';}
            }else{type='inc';dur=hurry?ri(3,5):ri(4,7);
              /* why it fell: a drop by a shaky pair of hands, a pass broken up by the defender, or just off target */
              const pDr=clamp(.1+(72-av(t,'cth'))*.008,.02,.3),vI=FE&&!cOK?feV/Math.max(1e-9,1-feC):null,dr=!bh&&(vI!=null?vI>1-pDr:R()<pDr);   /* (the field) the closer the defender got, the likelier he got a hand on it; a ball that reached the receiver alone and fell was dropped */
              if(bh){add(bh,'pd',1);meta.pbu=1;meta.bh=bh.id;inv.push([t,1.4],[bh,.5]);txt=`${ro}${pname(qb)} pass to ${pname(t)} jarred loose by a big hit from ${pname(bh)}`;}
              else if(dr){add(t,'drp',1);meta.drop=1;txt=`${ro}${pname(qb)} ${dp==='d'?'deep ':''}pass dropped by ${pname(t)}`;}
              else if((()=>{const pb=clamp(.4+cvq*.012-mu*.008+(cv.pos!=='LB'?(av(cv,'cth')-75)*.004:0),.15,.7);return vI!=null?vI/Math.max(1e-9,1-pDr)<pb:R()<pb;})()){add(cv,'pd',1);meta.pbu=1;txt=`${ro}${pname(qb)} ${dp==='d'?'deep ':''}pass to ${pname(t)} broken up by ${pname(cv)}`;}
              else txt=`${ro}${pname(qb)} ${dp==='d'?'deep ':''}pass incomplete, intended for ${pname(t)}`;}
          }
        }
      }else{
        /* who carries it: the lead back most of the time; a mobile quarterback keeps it more, a pocket passer hardly ever */
        /* the second back is looked up once per team and again only after someone gets hurt (it used to scan the whole league on every run) */
        const ru=R()<clamp(.62+(S.RB[0].ovr-72)/130,.55,.72)?S.RB[0]:R()<clamp(.3+(av(qb,'spd')-70)*.02,.05,.62)?qb:rb2(),isQ=ru===qb;
        /* the scheme: the box it runs into (the defense's front, a safety down, a blitzer) against the blockers the personnel brings,
           the line's style against the scheme (power wants strength and drive blocking, the stretch and the sweep want feet), a
           misdirection that punishes an aggressive defense and is wasted on linebackers who read it, and the back's tools weighted
           the way the scheme uses them */
        pcn=pbRun(pf,ctx,OI,ru,isQ,qb,O.r);const RCn=PB_RUN[pcn],BZr=PB_BZ[pd.bz],boxN=PB_FR[pd.fr].box+PB_CV[pd.cv].box+BZr.n*.8,advB=PB_BLK[PFp]-boxN;
        const rcR=(advB+.72)*RCn.box*1.05+(RCn.at==='mis'?(BZr.n?1.4:0)+(pd.fr==='nik'||pd.fr==='dim'?.7:0)-(pd.fr==='bear'||pd.fr==='gl'?.6:0)-D.r.lbAwr*.3-.5:0)
          +(RCn.at==='out'?(O.r.olAth+O.r.olAgi-O.r.olStr)*.12-D.r.purD*.12+(pcn==='tos'||pcn==='swp'?O.r.wrBlk*.18:0):RCn.at==='in'?(O.r.olStr*1.3+O.r.olIbk*.5-O.r.olAgi*.6)*.12:0)+(RCn.pull?O.r.olAgi*.08:0)-(D.r.lbShd||0)*.11*(RCn.at==='out'?.6:1.2)-PBC_R;
        const bl=O.r.rblkD-D.r.stopD,dR=clamp((O.r.runO-D.r.runD+bl*.6)*SIM_K+home+fz+gb*.6+rcR,-10,10);
        if(R()<clamp((.016-(av(ru,isQ?'awr':'car')-60)/3000+D.r.hitD/4000)*WX.fum,.005,.034)){
          add(ru,'car',1);add(ru,'fum',1);const at=yl+ri(0,4);const hx=wpick(defs,defs.map(x=>Math.pow(av(x,'hpw')/72,3)+.2));add(hx,'ff',1);add(hx,'tk',1);inv.push([hx,.55]);meta={ff:hx.id};
          meta.fa=at;
          if(R()<.6){add(ru,'fuL',1);type='fum';to=true;dur=ri(5,10);
            if(at>=100){txt=`${pname(ru)} FUMBLES — forced by ${pname(hx)}, recovered by ${ab(1-pos)} in the end zone, touchback`;turnover(20);}
            else{const fr=fumRet(at,ru,hx,qb,S,[...DS.DL,...DS.LB,...DS.CB,...DS.S],R,av,clamp);meta.rc=fr.rcv.id;
              if(fr.tk){meta.ti=fr.tk.id;add(fr.tk,'tk',1);}
              if(fr.td){meta.rt=at;txt=`${pname(ru)} FUMBLES — forced by ${pname(hx)}, scooped up by ${pname(fr.rcv)} and returned for a TOUCHDOWN`;score(1-pos,6);txt+=pat(1-pos,D,O);kickAfter(1-pos);}
              else if(fr.scoop&&fr.ret>0){meta.rt=fr.ret;txt=`${pname(ru)} FUMBLES — forced by ${pname(hx)}, scooped up by ${pname(fr.rcv)} at the ${spot(pos,at)}, returned ${fr.ret}`;turnover(100-at+fr.ret);}
              else{txt=`${pname(ru)} FUMBLES — forced by ${pname(hx)}, recovered by ${ab(1-pos)} at the ${spot(pos,at)}`;turnover(100-at);}}}
          else{type='run';gain=Math.min(at,99)-yl;add(ru,'rY',gain);txt=`${pname(ru)} fumbles but recovers for ${gain===0?'no gain':gain+' yd'+(gain===1?'':'s')}`;dur=ri(4,6);}
        }else{
          /* the runner's own tools: speed and burst break long ones, vision and elusiveness find extra yards, power wins short yardage */
          const b0=isQ?72:ru.ovr,lv=isQ?0:(ru.ovr-72)*.3,rw=RCn.w,brk=((av(ru,'spd')-b0)*.6+(av(ru,'acc')-b0)*.4+lv)*rw[0],vis=(av(ru,isQ?'awr':'bcv')-b0+lv)*rw[1],pow=((isQ?av(ru,'str'):av(ru,'btk')*.6+av(ru,'str')*.4)-b0+lv)*rw[2],elu=((isQ?av(ru,'agi'):av(ru,'elu')*.6+av(ru,'agi')*.4)-b0+lv)*rw[3],pur=D.r.purD;   /* a back's tools relative to his overall shape his style; a quarterback runs on raw speed */
          const rk=RCn.at==='out'?1.12:pcn==='div'||pcn==='snk'?.7:1,pT=clamp((.075-vis*.0015-elu*.0015-bl*.003+D.r.lbAwr*.0012+(D.r.lbShd||0)*.0012-rcR*.004)*rk*(BZr.n?1.15:1)-PBC_RT,.02,.16),pB=clamp((.012+brk/750-pur/1400-D.r.lbAwr/2000+(O.r.wrBlk*.4+O.r.olAth)/1500+O.r.olIbk/3000)*(RCn.at==='out'?1.2:pcn==='div'||pcn==='snk'?.45:RCn.at==='mis'?1.1:.9)*(BZr.n?1.25:1)-PBC_RB,.003,.045),pM=clamp(.125+(vis+elu)/600+O.r.olAth/900-(pur+1.6)/700,.07,.2);
          let tl=null;
          /* the run's yards: with the field, the line's fights decide where in the play's range it lands */
          const rS=()=>{const x=R();let gn,k=0;if(x<pT){gn=-ri(1,4);k=1;}else if(x<pT+pB){gn=ri(20,60);k=2;}else if(x<pT+pB+pM)gn=ri(7,16);else gn=ri(0,7)+Math.round(dR/7+pow/14+vis/28+elu/40);   /* finding the lane and making the first man miss both earn the extra yards */
            if(gn>=0&&gn<togo&&togo<=2&&R()<clamp(.12+pow*.012+bl*.01+(pcn==='div'||pcn==='snk'||pcn==='pow'?.09:RCn.at==='out'?-.05:0)+(advB+.72)*.03,.02,.4))gn=togo;return {g:gn,k};};
          let feO=null;if(FE){const e=[0,1,2,3,4].map(()=>feN());feO=fePhi(e.reduce((a,b)=>a+b,0)/Math.sqrt(5));FE.o.o=e.map(x=>Math.round(x*10)/10);}
          const rv=feO!=null?feQ(rS,feO,'g'):rS();gain=rv.g;
          if(rv.k===1){const fr=[...DS.DL,...DS.LB];tl=wpick(fr,fr.map(z=>Math.pow((rel(z,'bsh')*.5+rel(z,'pur')*.3+rel(z,'acc')*.2)/72,4)));meta={tfl:tl.id};}
          else if(rv.k===2)meta={brk:1};
          if(yl+gain>=100)gain=100-yl;
          add(ru,'car',1);add(ru,'rY',gain);mx(ru,'rL',gain);type='run';inv.push([ru,1.1]);dur=ri(4,7);RUN[pos][0]+=gain;RUN[pos][1]++;
          oob=R()<(hurry?.25:protect?.02:.08);
          txt=`${pname(ru)} ${isQ?'keeps it':'runs'} for ${gain===0?'no gain':gain<0?'a loss of '+(-gain):gain+' yd'+(gain===1?'':'s')}`;
          if(tl){add(tl,'tk',1);add(tl,'tfl',1);inv.push([tl,.55]);txt+=`, stopped by ${pname(tl)}`;}
          else if(yl+gain>=100)add(ru,'rT',1);else{tkl();if(oob&&((q===1&&clk<=120)||(endG&&clk<=300)))txt+=', out of bounds';}
          if(!meta)meta={};meta.ru=ru.id;
        }
      }
      if(!to&&type!=='fum'){
        yl+=gain;
        if(yl>=100){
          score(pos,6);type='td';txt+=' — TOUCHDOWN';txt+=pat(pos,O,D);
          kickAfter(pos);
        }else if(yl<=0){score(1-pos,2);type='safety';txt+=' — SAFETY';kick(1-pos);}
        else if(gain>=togo){down=1;togo=Math.min(10,100-yl);}
        else{down++;togo-=gain;if(down>4){txt+=' — turnover on downs';turnover(100-yl);}}
      }
    }
    /* the clock: the play itself takes dur seconds; then it keeps running until the next snap unless something stopped it */
    const oobStops=oob&&((q===1&&clk<=120)||(endG&&clk<=300));
    const stopped=scoring||pos!==pre.pos||['inc','int','fum','punt','fg','miss','safety','spike'].includes(type)||oobStops;
    const rem=Math.max(0,clk-dur);let runoff=0;
    if(!stopped&&rem>0){
      const nl=sc[pos]-sc[1-pos],nRng=100-yl+17<=fgMax;
      runoff=(hurry||(q===1&&clk<=120))?ri(13,18):protect||(endG&&nl>0&&clk<=330)?ri(34,39):q>=2&&nl>=14?ri(32,38):ri(28,36);
      if(endG&&nl>0&&rem<=240&&tmo[1-pos]>0){tmo[1-pos]--;runoff=0;extra=` — Timeout, ${ab(1-pos)}`;}   /* trailing defense saves the clock */
      else if(hurry||(q===1&&clk<=120&&nRng)){
        if(tmo[pos]>0&&rem<=50&&!(q===1&&!nRng&&yl<40)){tmo[pos]--;runoff=0;extra=` — Timeout, ${ab(pos)}`;}
        else if(rem<=runoff+3){
          const wants=nRng&&(q===1||(nl<=0&&nl>=-3));
          if(wants&&rem>=4)runoff=rem-ri(1,3);                 /* field-goal unit hustles on */
          else if(down<=3&&rem>=9){runoff=ri(6,8);spikeNext=true;}   /* hurry to the line and spike it */
        }
      }
    }
    let nclk=rem-runoff,tmw=false;
    if(!ot&&(q===1||q===3)&&pre.clk>120&&nclk<=120){nclk=Math.max(nclk,Math.min(rem,120));tmw=true;}
    clk=nclk;
    if(pcn&&type!=='kneel'&&type!=='spike'){meta=meta||{};meta.pc=pbStr(pf,pcn,pd)+(pck?'.a':'');}
    let PFn=null,PFacc=false;
    if(PF&&PF.pl&&PF.pl.id>=0&&!g.asg){const o=pre.pos,dec=PF.side===o?1-o:o,FF=[fOf(0),fOf(1)];
      const r=penEnforce({pos:pre.pos,yl:pre.yl,down:pre.down,togo:pre.togo},{off:PF.side===o,yds:PF.yds,dpi:PF.dpi,auto:PF.auto});
      const pts=[sc[0]-SN.sc[0],sc[1]-SN.sc[1]],vPlay=pts[dec]-pts[1-dec]+epState({pos,yl,down,togo},dec,FF),vPen=r?epState({pos:r.pos,yl:r.yl,down:r.down,togo:r.togo},dec,FF):-1e9;
      PFacc=pts[dec]>=6?false:vPen>vPlay+(PF.side===o&&pos===o&&down===4&&pre.down===3?.75:0);   /* (nobody gives back a touchdown for yards) */meta=meta||{};const fl={pid:PF.pl.id,side:PF.side,k:PF.k,acc:PFacc?1:0};
      if(PFacc){const raw=[pos,yl,down,togo],nsc=scoring;
        /* the play comes off the books: its stats, its points, and anything it set up (the kickoff after a score) */
        const byId=new Map([...gs.keys()].map(p=>[p.id,p]));
        for(let j=deltas.length-1;j>=0;j--){const [id,k,v]=deltas[j],p=byId.get(id),ob=p&&gs.get(p);if(ob){ob[k]=(ob[k]||0)-v;if(!ob[k])delete ob[k];}}
        for(let j=MXU.length-1;j>=0;j--){const [ob,k,v]=MXU[j];if(v==null)delete ob[k];else ob[k]=v;}
        gs.forEach((ob,p)=>{if(!Object.keys(ob).length)gs.delete(p);});
        sc[0]=SN.sc[0];sc[1]=SN.sc[1];SN.ln.forEach((a,s)=>{lines[s]=a.slice();});koBuf.length=SN.kb;tmo[0]=SN.tmo[0];tmo[1]=SN.tmo[1];spikeNext=SN.spk;retTD=null;koJust=false;scoring=false;pend.length=0;
        pos=pre.pos;yl=pre.yl;down=pre.down;togo=pre.togo;
        inPlay=false;plays.push({...pre,clk:pre.clk,type,txt:patStrip(txt),sc:sc.slice(),post:raw,d:[],big:0,nul:1,...(nsc?{nsc:1}:{}),m:{...meta,fl},...(FE&&Object.keys(FE.o).length?{fe:FE.o}:{})});
        deltas=[];const n=flag(PF.side,PF.pl,PF.yds,PF.what,{auto:PF.auto,spot:PF.dpi});
        clk=Math.max(0,pre.clk-Math.max(3,dur));if(n){n.clk=clk;n.txt=n.txt.replace(' — ',' — accepted: ');n.acc=1;n.pw=PF.what;plays.push(n);}
      }else{meta.fl=fl;PFn={q,clk:Math.max(0,clk),type:'note',decl:1,pid:PF.pl.id,pt:PF.side,pw:PF.what,txt:`Flag: ${PF.what} on ${ab(PF.side)} ${PF.pl.pos} ${pname(PF.pl)} — declined, the play stands`,d:[]};}
    }
    if(!PFacc){inPlay=false;plays.push({...pre,clk:pre.clk,type,txt:txt+extra,sc:sc.slice(),post:[pos,yl,down,togo],d:deltas,big:scoring?1:0,...(meta?{m:meta}:{}),...(FE&&Object.keys(FE.o).length?{fe:FE.o}:{})});
      if(PFn)plays.push({...PFn,pos,down,togo,yl,sc:sc.slice(),post:[pos,yl,down,togo]});}
    pend.forEach(x=>{x.clk=Math.max(0,clk);plays.push(x);});pend.length=0;
    if(afterP){const f=afterP;afterP=null;f();}
    /* late flags: the play stands and 15 yards are added on. Roughing a passer who got it off under pressure; a late hit by a big hitter */
    if(!PFacc&&!g.asg&&!scoring&&pos===pre.pos&&!over&&clk>0&&(type==='pass'||type==='inc'||type==='run')){let lfp=null;
      let fl=null;
      if(hur&&hz&&R()<.05*DF(hz)){fl=flag(1-pos,hz,15,'roughing the passer',{auto:1});lfp=hz;}
      else if(lastTk&&type!=='inc'&&R()<UR0*DF(lastTk)*Math.pow(av(lastTk,'hpw')/72,2)){fl=flag(1-pos,lastTk,15,'unnecessary roughness',{auto:1});lfp=lastTk;}
      if(fl){fl.d=[];fl.acc=1;const pr=plays.slice().reverse().find(x=>x.type!=='note');if(pr&&lfp){pr.m=pr.m||{};pr.m.fl={pid:lfp.id,side:1-pre.pos,k:'late',acc:1};}plays.push(fl);}   /* its stats already went in with the play */
    }
    if(tmw&&clk>0)note('Two-minute warning');
    /* overtime: both teams get a possession, then the next score wins; a defensive score ends it */
    if(ot&&sc[0]!==sc[1]&&(((scoring||pos!==pre.pos)&&otHad[0]&&otHad[1])||(scoring&&sc[pre.pos]-sc[1-pre.pos]<0)))over=true;
    for(const [pl,m] of inv){if(g.asg||!pl||pl.id<0||out(pl))continue;   /* nobody gets hurt in an exhibition */
      if(R()<.0016*m*(1+(75-tghOf(pl))/40)){const j=injure(pl,true),sd=pl.tid===sides[0].tid?0:1;INJN++;
        plays.push({q,clk:Math.max(0,clk),pos,down,togo,yl,type:'note',inj:1,ip:pl.id,txt:`Injury: ${pname(pl)} (${T(pl.tid).abbr} ${pl.pos}) is down with ${an(j.t)}`,sc:sc.slice(),post:[pos,yl,down,togo],d:[]});
        sides[sd].r=unitRatings(sides[sd].tid);try{const nt=plays[plays.length-1];nt.nsT=sides[sd].tid;nt.nst=Object.fromEntries(Object.entries(sides[sd].r.st1).map(([k,v])=>[k,v.map(p=>p.id)]));}catch(e){softErr('kickoff tracking',e);}}}
  }
  if(sc[0]===sc[1]){const b=R()<.5?0:1,K=sides[b].r.st1.K[0];deltas=[];add(K,'fga',1);add(K,'fg',1);mx(K,'fgL',47);score(b,3);plays.push({q,clk:0,pos:b,down:1,togo:10,yl:70,type:'fg',txt:`${pname(K)} 47-yd field goal is GOOD`,sc:sc.slice(),post:[b,70,1,10],d:deltas,big:1});}
  g.as=sc[0];g.hs=sc[1];g.lines=lines;g.ot=ot;g.played=true;g.w=sc[1]>sc[0]?g.h:g.a;g.l=g.w===g.h?g.a:g.h;
  if(!g.asg)try{scorRecord(g,playoff);}catch(e){softErr('scorRecord',e);}
  g.ovr=[Math.round(sides[0].r.ovr),Math.round(sides[1].r.ovr)];
  const tt=[0,1].map(()=>({pY:0,rY:0,plays:0,to:0,sk:0,fd:0,top:0,pen:0,penY:0}));
  let maxDef=0;const ws=sc[1]>sc[0]?1:0;
  plays.forEach((p,i)=>{
    if(p.pen){tt[p.pt].pen++;tt[p.pt].penY+=p.py||0;}
    if(p.type!=='note'){const nx=plays[i+1];tt[p.pos].top+=nx&&nx.q===p.q?Math.max(0,p.clk-nx.clk):Math.max(0,p.clk);}
    if(p.nul)return;
    if(!['note','punt','fg','miss'].includes(p.type))tt[p.pos].plays++;
    if(p.type==='fum'||p.type==='int')tt[p.pos].to++;else if(p.type==='punt'&&p.m&&p.m.muff)tt[1-p.pos].to++;else if(p.kf)tt[p.kf-1].to++;
    if(p.type==='sack'||((p.type==='fum'&&p.m&&p.m.sf)||(p.type==='safety'&&p.m&&p.m.sk)))tt[p.pos].sk++;
    if(((p.type==='run'||p.type==='pass')&&p.post[0]===p.pos&&p.post[2]===1)||p.type==='td')tt[p.pos].fd++;else if(p.pfd)tt[p.pos].fd++;
    maxDef=Math.max(maxDef,p.sc[1-ws]-p.sc[ws]);
  });
  gs.forEach((o,pl)=>{const sd=pl.tid===sides[0].tid?0:1;tt[sd].pY+=o.pY||0;tt[sd].rY+=o.rY||0;});
  g.tt=tt;g.cb=maxDef;g.box=[...gs.entries()].map(([pl,o])=>[pl.id,pl.tid===sides[0].tid?0:1,o]);
  g.log=plays.filter(p=>p.big).map(p=>({q:p.q,c:p.clk,tid:sides[p.sc[0]-(plays[plays.indexOf(p)-1]||{sc:[0,0]}).sc[0]>0?0:1].tid,txt:p.txt,sc:p.sc}));
  const isUser=g.h===G.user||g.a===G.user;
  if(isUser||g.neutral||g.asg){g.plays=plays;if(DC0)g.dc=DC0;}
  g.top=[0,1].map(s=>{
    const S=sides[s].r.st1,out=[],st=p=>gs.get(p)||{};
    const qb=S.QB[0],q0=st(qb);out.push(`${pname(qb)} — ${q0.cmp||0}/${q0.att||0}, ${q0.pY||0} yds, ${q0.pT||0} TD, ${q0.pI||0} INT`);
    const mine=[...gs.entries()].filter(([p])=>p.tid===sides[s].tid);
    const best=k=>mine.slice().sort((a,b)=>(b[1][k]||0)-(a[1][k]||0))[0];
    const ru=best('rY');if(ru&&ru[1].rY>0)out.push(`${pname(ru[0])} — ${ru[1].car||0} car, ${ru[1].rY} yds${ru[1].rT?', '+ru[1].rT+' TD':''}`);
    const rc=best('cY');if(rc&&rc[1].cY>0)out.push(`${pname(rc[0])} — ${rc[1].c} rec, ${rc[1].cY} yds${rc[1].cT?', '+rc[1].cT+' TD':''}`);
    const df=mine.slice().sort((a,b)=>((b[1].sk||0)*3+(b[1].dI||0)*4+(b[1].tk||0)*.5)-((a[1].sk||0)*3+(a[1].dI||0)*4+(a[1].tk||0)*.5))[0];
    if(df){const d=df[1];out.push(`${pname(df[0])} — ${d.tk||0} tkl${d.sk?', '+d.sk+' sack'+(d.sk===1?'':'s'):''}${d.dI?', '+d.dI+' INT':''}`);}
    return out;
  });
  if(!playoff){
    gs.forEach((o,p)=>{for(const k in o)p.s[k]=MAXK.has(k)?Math.max(p.s[k]||0,o[k]):(p.s[k]||0)+o[k];});
    const played=new Set();sides.forEach(sd=>Object.values(sd.r.st1).flat().forEach(p=>{if(p.id>=0)played.add(p);}));gs.forEach((o,p)=>{if(p.id>=0)played.add(p);});
    played.forEach(p=>{p.s.gp++;if(p.tid!=null){const m=p.stm||(p.stm=[]);if(!m.includes(p.tid))m.push(p.tid);}});
  }
  return g;
}

