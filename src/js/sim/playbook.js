/* ===================== the field engine (the games you can watch) =====================
   Your team's games, the Gridiron Bowl and the All-Star Game are decided on the field. The ratings engine still sets
   the odds of every play (exactly as in every other game, so the league's numbers mean the same thing everywhere), but
   each play's result is read off the individual battles on the field instead of a roll of the dice:
   - the pocket: every pass rusher is fighting his blocker, and each one has, every moment, a chance to beat him (a
     better rusher against a weaker blocker has a better chance). Whoever wins first, and when, decides it: beat his man
     before the ball is out and he's in the quarterback's face; very early is a sack, later is a hurried throw or the
     quarterback escaping. Nobody beats his block in time and it's a clean pocket.
   - the read: every receiver gets a certain amount of open against his defender; the quarterback throws to the man who
     is most open, weighed against how much he trusts him.
   - the catch point: how fast the defender reads and breaks on the throw, and where the ball is put, decide a pick, a
     breakup, a ball thrown away from everyone, a drop, or a catch, and the cleaner the catch the more room to run after it.
   - the run: how the five blockers win their fights at the line decides how far the back gets.
   Every decision keeps its exact odds, so nothing about the league's statistics changes; what changes is that what you
   see on the field is what decided the play. The battles are stored on the play so the field can show them. */
const FE_T={s:2.3,m:2.8,d:3.3};   /* when the ball is planned to come out, by the depth of the throw (seconds) */
const feN=()=>{let u=0;while(!u)u=R();const v=R();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
const fePhi=z=>{const t=1/(1+.2316419*Math.abs(z)),d=.3989423*Math.exp(-z*z/2),p=d*t*(.3193815+t*(-.3565638+t*(1.781478+t*(-1.821256+t*1.330274))));return z>0?1-p:p;};
const feR2=x=>Math.round(x*100)/100;
/* a draw from any of the engine's yardage distributions, chosen by a battle (u between 0 and 1: a better battle, more
   yards): many draws from the distribution, sorted, and the one at u. Same distribution, now ordered by the field */
function feQ(samp,u,key){const N=121,a=[];for(let i=0;i<N;i++)a.push(samp());a.sort(key?(x,y)=>x[key]-y[key]:(x,y)=>x-y);return a[Math.min(N-1,Math.floor(u*N))];}
/* the read: each option's open-ness against his defender (a Gumbel draw); he throws to the best open-ness weighed by trust */
function feGum(W){const g=W.map(()=>-Math.log(-Math.log(Math.min(1-1e-12,Math.max(1e-12,R())))));let bi=0,bv=-1e9;W.forEach((w,i)=>{const v=Math.log(Math.max(w,1e-9))+g[i];if(v>bv){bv=v;bi=i;}});return {i:bi,g};}
/* the pocket race: each rusher beats his block after a time with a constant chance per moment (his rate set by how good a
   rusher he is against his blocker), never before about 0.85 s. The rates are scaled so that the chance of anyone
   winning before the ball comes out is exactly the play's pressure odds */
function feRush(w,pP,T){const t0=.85,sw=w.reduce((a,b)=>a+b,0)||1,c=-Math.log(1-Math.min(.995,Math.max(1e-4,pP)))/((T-t0)*sw);
  const t=w.map(x=>t0+(-Math.log(Math.max(1e-12,R())))/(c*Math.max(x,1e-6)));let i1=0;t.forEach((x,i)=>{if(x<t[i1])i1=i;});
  const tau=t[i1],press=tau<T,F=x=>1-Math.exp(-c*sw*(x-t0)),uq=press?F(tau)/F(T):null;let t2=Infinity;t.forEach((x,i)=>{if(i!==i1&&x<t2)t2=x;});
  const us=1-Math.exp(-c*(sw-w[i1])*(t2-tau));return {press,i:i1,tau,T,uq,us:Math.min(.999,Math.max(0,us)),t};}
/* ===================== the playbook =====================
   Every snap is a called play. The offense picks a formation (its personnel: how many backs and tight ends) and a concept
   (a run scheme or a pass pattern); the defense, seeing only the formation, picks a front (its personnel), a coverage and
   whether to send extra rushers. Calls come from the situation (down, distance, field, score, clock), the team's identity
   (a scheme every team keeps for a few seasons) and its players' strengths. The calls then change the play itself: who
   gets the ball, how much time the quarterback has, how many defenders are in the box, and whether the pattern beats the
   coverage. Each effect is centred so that a league of ordinary calls plays to the same averages as before; what changes
   is that the right call against the wrong defense (and the players to run it) wins the snap.
   The call is stored on the play (m.pc) and the field draws it: the alignment, routes, run paths and the defense's look. */
/* formations: personnel, whether the quarterback is in the gun, and how often the look is a pass (league-wide) */
const PB_OF={
  g11:{p:'11',l:'Shotgun Doubles',gun:1,pass:.64},g11t:{p:'11',l:'Shotgun Trips',gun:1,pass:.7},g10:{p:'10',l:'Shotgun Spread',gun:1,pass:.82},
  emp:{p:'10',l:'Empty',gun:1,pass:.95},pis:{p:'11',l:'Pistol',gun:1,pass:.5},g12:{p:'12',l:'Shotgun Twin TE',gun:1,pass:.6},
  sb11:{p:'11',l:'Singleback',gun:0,pass:.5},sb12:{p:'12',l:'Singleback Twin TE',gun:0,pass:.4},sb13:{p:'13',l:'Ace Heavy',gun:0,pass:.26},
  i21:{p:'21',l:'I-Formation',gun:0,pass:.36},off21:{p:'21',l:'Strong I',gun:0,pass:.34},i22:{p:'22',l:'I-Form Heavy',gun:0,pass:.22},
  jum:{p:'23',l:'Goal Line',gun:0,pass:.16}};
const PB_OFK=Object.keys(PB_OF);
/* how many blockers a personnel group puts at the point (line, tight ends, a fullback) and how many receivers it spreads */
const PB_BLK={'10':5,'11':6,'12':7,'13':7.6,'21':7,'22':8,'23':8.6},PB_WRN={'10':4,'11':3,'12':2,'13':1,'21':2,'22':1,'23':0};
/* run schemes: label; how much each of the back's tools counts (burst/speed, vision, power, elusiveness); how much the box
   count matters; where it hits (inside, outside, a misdirection) */
const PB_RUN={
  iz:{l:'Inside Zone',w:[.9,1.3,1,.85],box:1.15,at:'in'},oz:{l:'Outside Zone',w:[1.3,1.1,.6,1.1],box:.6,at:'out'},
  pow:{l:'Power',w:[.8,.9,1.45,.8],box:1,at:'in',pull:1},ctr:{l:'Counter',w:[.95,1.2,1.05,1.05],box:.85,at:'mis',pull:1},
  trp:{l:'Trap',w:[1,1,1.1,.9],box:.8,at:'mis',pull:1},drw:{l:'Draw',w:[.95,1.25,.85,1.2],box:.7,at:'mis'},
  tos:{l:'Toss',w:[1.4,.9,.6,1.15],box:.45,at:'out'},swp:{l:'Sweep',w:[1.3,1,.65,1.15],box:.5,at:'out',pull:1},
  div:{l:'Dive',w:[.6,.8,1.55,.6],box:1.3,at:'in'},str:{l:'Stretch',w:[1.2,1.2,.7,1.05],box:.65,at:'out'},
  rop:{l:'Read Option',w:[1.2,1.1,.8,1.1],box:.75,at:'mis'},qdr:{l:'QB Draw',w:[1,1.2,.9,1.1],box:.7,at:'mis'},
  snk:{l:'QB Sneak',w:[.4,.6,1.8,.4],box:1.2,at:'in'}};
/* pass concepts: label; depth; who it goes to (two outside receivers, the slot, the tight end, the back); how fast it comes
   out (pressure) */
const PB_PASS={
  sl:{l:'Slants',d:'s',w:[1.25,1.25,1,.7,.3],pr:.72},stk:{l:'Stick',d:'s',w:[.8,.8,1.25,1.45,.8],pr:.78},
  qo:{l:'Quick Outs',d:'s',w:[1.3,1.3,.9,.6,.45],pr:.74},msh:{l:'Mesh',d:'s',w:[.7,.7,1.3,1.35,1],pr:.92},
  drv:{l:'Drive',d:'s',w:[.9,.9,1.3,1.1,.6],pr:.9},htc:{l:'Curl-Flat',d:'s',w:[1.2,1.2,1,.9,.9],pr:.8},
  scr:{l:'RB Screen',d:'s',w:[.15,.15,.15,.15,7],pr:.55},bub:{l:'WR Screen',d:'s',w:[2.3,2.3,1.6,.15,.15],pr:.5},
  swg:{l:'Swing',d:'s',w:[.35,.35,.45,.6,4],pr:.75},
  lvl:{l:'Levels',d:'m',w:[1,1,1.3,1.1,.4],pr:1},dig:{l:'Dig',d:'m',w:[1.3,1.3,1,.9,.3],pr:1.02},
  fld:{l:'Flood',d:'m',w:[1,1,1.2,1.3,.6],pr:1.04},smh:{l:'Smash',d:'m',w:[1.1,1.1,1.3,.9,.3],pr:.98},
  crl:{l:'Comebacks',d:'m',w:[1.35,1.35,1,1,.4],pr:1},crs:{l:'Shallow Cross',d:'m',w:[1,1,1.3,1.2,.4],pr:.97},
  pax:{l:'Play-Action Cross',d:'m',w:[1.1,1.1,1.1,1.35,.3],pr:1.12,pa:1},
  bot:{l:'Bootleg',d:'m',w:[.8,.8,.9,1.5,.9],pr:1,pa:1},rol:{l:'Sprint Rollout',d:'m',w:[1,1,1.1,1.1,.7],pr:1},
  vrt:{l:'Four Verticals',d:'d',w:[1.1,1.1,1.3,1.1,.1],pr:1.06},pst:{l:'Play-Action Post',d:'d',w:[1.4,1.4,.9,.7,.05],pr:1.14,pa:1},
  go:{l:'Go Routes',d:'d',w:[1.5,1.5,.8,.5,.05],pr:1.08},mil:{l:'Post-Dig',d:'d',w:[1.3,1.3,1.1,.8,.1],pr:1.1}};
/* defensive fronts: label; men in the box; defensive backs on the field */
const PB_FR={f43:{l:'4-3',box:7,db:4},f34:{l:'3-4',box:7,db:4},nik:{l:'Nickel',box:6.4,db:5},dim:{l:'Dime',box:5.6,db:6},
  f335:{l:'3-3-5',box:6.2,db:5},bear:{l:'Bear',box:7.8,db:4},gl:{l:'Goal Line',box:8.8,db:3}};
/* coverages: label; man or zone; deep safeties; how a single-high look adds a man to the box */
const PB_CV={c0:{l:'Cover 0',man:1,deep:0,box:1.2},c1:{l:'Cover 1',man:1,deep:1,box:.8},c2:{l:'Cover 2',man:0,deep:2,box:-.4},
  c2m:{l:'2-Man',man:1,deep:2,box:-.5},c3:{l:'Cover 3',man:0,deep:1,box:.5},c4:{l:'Quarters',man:0,deep:2,box:-.2},
  c6:{l:'Cover 6',man:0,deep:2,box:-.3},mt:{l:'Match',man:.5,deep:2,box:0}};
/* pressure packages: label; extra rushers; how much more often the rush gets home; who comes */
const PB_BZ={'0':{l:'',n:0,pr:1},lb:{l:'LB Blitz',n:1,pr:1.32},nb:{l:'Nickel Blitz',n:1,pr:1.3},sf:{l:'Safety Blitz',n:1,pr:1.36},
  zr:{l:'Zero Blitz',n:2,pr:1.7},sim:{l:'Sim Pressure',n:0,pr:1.16}};
/* how well each pass concept attacks each coverage (+1 is the answer to it, -1 runs into it) */
const PB_FIT={
  sl:{c0:1,c1:.6,c2:.3,c2m:-.5,c3:-.3,c4:.3,c6:0,mt:-.2},stk:{c0:.4,c1:-.2,c2:.3,c2m:-.3,c3:.6,c4:.4,c6:.3,mt:-.1},
  qo:{c0:.5,c1:.3,c2:-.6,c2m:-.3,c3:.5,c4:.4,c6:-.2,mt:.1},msh:{c0:.9,c1:.8,c2:-.1,c2m:.6,c3:0,c4:-.2,c6:0,mt:.2},
  drv:{c0:.6,c1:.6,c2:.1,c2m:.3,c3:.3,c4:-.1,c6:.1,mt:0},htc:{c0:-.6,c1:-.4,c2:.4,c2m:-.5,c3:.6,c4:.5,c6:.4,mt:.2},
  scr:{c0:1,c1:.5,c2:-.2,c2m:.3,c3:-.1,c4:.1,c6:-.2,mt:0},bub:{c0:.6,c1:.2,c2:-.6,c2m:-.3,c3:.4,c4:.6,c6:-.2,mt:.3},
  swg:{c0:.5,c1:.4,c2:.1,c2m:.2,c3:.1,c4:.2,c6:0,mt:0},
  lvl:{c0:-.2,c1:.1,c2:.3,c2m:-.3,c3:.7,c4:.6,c6:.4,mt:.2},dig:{c0:-.1,c1:.3,c2:.4,c2m:-.4,c3:.4,c4:.7,c6:.3,mt:.1},
  fld:{c0:-.4,c1:-.2,c2:.5,c2m:-.3,c3:.9,c4:.1,c6:.4,mt:0},smh:{c0:-.2,c1:-.1,c2:.9,c2m:-.3,c3:.1,c4:.2,c6:.6,mt:0},
  crl:{c0:.3,c1:.2,c2:-.2,c2m:-.2,c3:.6,c4:.5,c6:.1,mt:.1},crs:{c0:.6,c1:.8,c2:.2,c2m:.3,c3:.2,c4:0,c6:.1,mt:.1},
  pax:{c0:.2,c1:.5,c2:.4,c2m:.1,c3:.5,c4:.6,c6:.3,mt:.2},bot:{c0:.1,c1:.2,c2:.3,c2m:0,c3:.6,c4:.3,c6:.3,mt:.2},
  rol:{c0:.2,c1:.2,c2:.1,c2m:0,c3:.4,c4:.3,c6:.2,mt:.1},
  vrt:{c0:.4,c1:-.3,c2:.7,c2m:-.4,c3:.5,c4:-.6,c6:.2,mt:-.4},pst:{c0:.7,c1:.1,c2:.6,c2m:-.2,c3:-.1,c4:.5,c6:.3,mt:0},
  go:{c0:.9,c1:.1,c2:-.4,c2m:-.6,c3:-.2,c4:-.3,c6:-.3,mt:-.4},mil:{c0:.3,c1:.2,c2:.3,c2m:-.3,c3:.3,c4:.8,c6:.5,mt:.3}};
/* calibration: each effect's league average, so ordinary calls change nothing on average */
let PBC_P=.974,PBC_C=.0268,PBC_R=.25,PBC_RT=0,PBC_RB=0,PBC_Y=.514,PBC_I=-.00064;
/* a team's identity: a scheme it keeps for about three seasons (the same coordinator), bent toward its players. A strong
   quarterback and receivers throw more; a strong back and line run more; a mobile quarterback runs options and boots;
   a good second tight end means more two-tight-end sets. On defense: a base 3-4 or 4-3, how much man coverage (more with
   corners who can play it), and how often it blitzes (less when four can get home) */
const PBI=new Map();
function pbId(tid,r){const st=r.st1,k=tid+'|'+(G.year||0)+'|'+st.QB[0].id+'|'+st.RB[0].id+'|'+st.CB[0].id;let I=PBI.get(k);if(I)return I;
  const s=seeded(tid*7919+Math.floor((G.year||0)/3)*131+17),u=()=>s()-.5,o=pos=>avg(st[pos].map(p=>p.ovr));
  const qb=st.QB[0],mob=qb.id>=0?(av(qb,'spd')-74)/12:0,lean=clamp(((o('QB')*.5+o('WR')*.5)-(o('RB')*.45+o('OL')*.55))*.006+u()*.08,-.08,.08);
  const te2=roster(tid).filter(p=>p.pos==='TE'&&!out(p)).sort((a,b)=>b.ovr-a.ovr)[1],rb2=roster(tid).filter(p=>p.pos==='RB'&&!out(p)).sort((a,b)=>b.ovr-a.ovr)[1];
  const cbM=avg(st.CB.map(p=>p.id>=0?av(p,'mcv')-av(p,'zcv')*.6-28:0)),cbO=o('CB')-72;
  I={lean,gun:clamp(.58+u()*.55+mob*.08+lean*1.5,.2,.92),te:clamp(1+u()*.9+(te2?(te2.ovr-62)/30:-.4),.3,2.2),fb:clamp(1+u()*1+(rb2?(rb2.ovr-64)/40:-.3),.3,2),
    pa:clamp(1+u()*.8,.5,1.6),zone:clamp(.5+u()*.6+(r.olAgi+r.olAth-r.olStr*1.4)*.04,.1,.9),mob:clamp(mob,-1,2),
    d34:s()<.42,man:clamp(.42+u()*.42+cbM*.01+cbO*.012,.12,.82),blz:clamp(.24+u()*.2-(r.rushA-o('DL')*.7-o('LB')*.3)*.012-(r.rushD||0)*.01,.08,.42)};
  if(PBI.size>400)PBI.clear();PBI.set(k,I);return I;}
/* the offense's formation for a snap. The play is already decided as a run or a pass by the situation (the engine's
   long-standing odds); the formation is drawn from the looks that fit the situation and the team, in proportion to how
   often each look carries that kind of play: so a run comes out of heavy sets more often, a pass out of the spread, and
   the league's run/pass mix doesn't move */
function pbForm(isPass,c,I){const w={},sy=c.togo<=1&&c.down>=3,gl=c.toGoal<=3,lng=c.togo>=8&&c.down>=2,two=c.hurry,clk=c.protect;
  for(const f of PB_OFK){const F=PB_OF[f];let x=1;
    if(F.gun)x*=I.gun*1.6;else x*=(1-I.gun)*1.6;
    if(F.p==='12'||F.p==='13')x*=I.te;if(F.p==='21'||F.p==='22')x*=I.fb;
    if(f==='pis')x*=.6+Math.max(0,I.mob)*.4;if(f==='emp')x*=.5;if(f==='jum')x*=gl?3:sy?1.4:.02;if(f==='i22'||f==='sb13')x*=gl||sy?2:.45;
    if(gl&&(f==='g10'||f==='emp'))x*=.25;if(lng&&(F.p==='10'||f==='g11t'))x*=1.8;if(lng&&!F.gun)x*=.5;
    if(two)x*=F.gun?2.2:.25;if(clk)x*=F.gun?.5:1.8;if(c.toGoal<=12&&!gl&&F.p==='12')x*=1.3;
    w[f]=x*(isPass?F.pass:1-F.pass);}
  return wpick(PB_OFK,PB_OFK.map(f=>w[f]));}
/* the defense's call: it sees the personnel and the situation, not the play. Personnel is matched (more defensive backs
   against more receivers), the coverage follows the team's taste for man or zone and the down, the pressure follows its
   blitz rate, the situation and the coverage behind it */
function pbDef(f,c,I,r){const P=PB_OF[f].p,gl=c.toGoal<=3,lng=c.togo>=8&&c.down>=3,sh=c.togo<=2&&c.down>=3,base=I.d34?'f34':'f43';
  const fw=P==='10'?{dim:.55,nik:.45}:P==='11'?{nik:.72,[base]:.2,f335:.08}:P==='12'?{[base]:.62,nik:.3,f335:.08}:P==='13'?{[base]:.6,bear:.4}:P==='21'?{[base]:.78,bear:.12,nik:.1}:P==='22'?{[base]:.55,bear:.45}:{gl:.75,bear:.25};
  if(gl){fw.gl=(fw.gl||0)+.9;fw.bear=(fw.bear||0)+.3;}if(lng){fw.dim=(fw.dim||0)+.45;fw.f335=(fw.f335||0)+.1;}if(c.hurry&&c.lead<0){fw.dim=(fw.dim||0)+.6;}
  const FK=Object.keys(fw),fr=wpick(FK,FK.map(k=>fw[k]));
  const m=I.man,cw={c0:m*.18,c1:m*.9,c2m:m*.28,c2:(1-m)*.55,c3:(1-m)*1,c4:(1-m)*.6,c6:(1-m)*.3,mt:.35};
  if(lng){cw.c4*=1.8;cw.c2*=1.5;cw.mt*=1.6;cw.c0*=.4;cw.c1*=.8;}if(sh||gl){cw.c0*=2.5;cw.c1*=1.5;cw.c4*=.5;cw.c2*=.6;}
  if(c.toGoal<=20&&!gl){cw.mt*=1.4;cw.c1*=1.2;}if(c.hurry&&c.lead<0){cw.c4*=2;cw.c2*=2;cw.c0*=.1;cw.c6*=1.5;}if(fr==='dim'||fr==='nik')cw.c2m*=1.4;
  const CK=Object.keys(cw),cv=wpick(CK,CK.map(k=>cw[k]));
  let bp=I.blz*(c.down===3&&c.togo>=4&&c.togo<=10?1.5:c.down===1?.8:1)*(c.hurry&&c.lead<0?.3:1)*(gl?1.3:1)*(cv==='c0'?3:cv==='c1'||cv==='c3'?1.15:.55);
  let bz='0';if(cv==='c0')bz=R()<.8?'zr':'lb';else if(R()<Math.min(.85,bp)){const o=cv==='c3'||cv==='c2'||cv==='c4'||cv==='c6'||cv==='mt'?{sim:.4,lb:.3,nb:fr==='nik'||fr==='dim'?.25:.08,sf:.12}:{lb:.45,nb:fr==='nik'||fr==='dim'?.3:.08,sf:.22};const BK=Object.keys(o);bz=wpick(BK,BK.map(k=>o[k]));}
  return {fr,cv,bz};}
/* run scheme for the man who carries it: from the formation, the situation, the line's style and the back's tools */
function pbRun(f,c,I,ru,isQ,qb,r){const F=PB_OF[f],P=F.p,sy=c.togo<=2&&(c.down>=3||c.toGoal<=3);
  if(isQ){if(c.togo<=1&&!F.gun)return 'snk';if(c.togo<=1&&R()<.5)return 'snk';return F.gun||f==='pis'?(R()<.62?'rop':'qdr'):(R()<.5?'snk':'rop');}
  const b=k=>ru&&ru.id>=0?(av(ru,k)-ru.ovr)/10:0,fast=b('spd')*.6+b('acc')*.4,pw=b('btk')*.6+(ru&&ru.id>=0?(rel(ru,'str')-ru.ovr)/10:0)*.4,vis=b('bcv'),ev=b('elu');
  const z=I.zone,ga=1-z,lng=c.togo>=8&&c.down>=2;
  const w={iz:1.3*(.6+z),oz:(.4+z)*(F.gun?.7:1.1)*(1+fast*.25),pow:ga*(F.gun?.5:1.4)*(P==='10'?.3:1)*(1+pw*.3),ctr:ga*.8*(1+vis*.25),trp:ga*.4,
    drw:F.gun?(lng?1.6:.35):.12,tos:F.gun?.05:.55*(1+fast*.3),swp:(F.gun?.15:.5)*(1+ev*.2)*(r.olAth>0?1.2:1),div:P==='21'||P==='22'||P==='23'?.9*(1+pw*.3):.15,
    str:(F.gun?.25:.6)*z*(1+fast*.2),rop:F.gun||f==='pis'?Math.max(0,.25+I.mob*.35):0};
  if(sy){w.div*=3;w.pow*=1.8;w.iz*=1.3;w.tos*=.3;w.swp*=.3;w.drw*=.2;w.oz*=.6;}if(c.toGoal<=3){w.div*=1.6;w.pow*=1.4;}if(c.protect){w.drw*=.3;w.rop*=.3;}
  const K=Object.keys(w);return wpick(K,K.map(k=>w[k]));}
/* pass concept at the depth the quarterback means to throw: from the formation, the situation and his targets */
function pbPass(f,dp,c,I,boot){const F=PB_OF[f],P=F.p;if(boot)return F.gun?(R()<.6?'rol':'bot'):'bot';
  const pa=(F.gun?.45:1.25)*I.pa*(c.down<=2&&c.togo<=10?1.3:.4)*(c.hurry?.15:1);
  const w=dp==='s'?{sl:1,stk:1,qo:.9,msh:.8,drv:.8,htc:.9,scr:P==='10'?.1:.42,bub:F.gun?.4:.15,swg:.45}:dp==='m'?{lvl:1,dig:1,fld:.9,smh:.9,crl:.9,crs:.9,pax:.7*pa}:{vrt:1,pst:.8*pa,go:.8,mil:.8};
  if(c.togo<=3&&dp==='s'){w.sl*=1.5;w.stk*=1.5;w.scr*=.5;w.bub*=.5;}if(c.togo>=10){if(w.scr)w.scr*=1.4;if(w.drv)w.drv*=1.2;}if(P==='10'&&w.vrt)w.vrt*=1.4;
  if(c.toGoal<=12){if(w.fld)w.fld*=1.3;if(w.smh)w.smh*=1.5;if(w.sl)w.sl*=1.3;}
  const K=Object.keys(w);return wpick(K,K.map(k=>w[k]));}
/* a quarterback reads the defense at the line: one who recognizes a bad matchup checks to the best concept at the same depth
   (more often the more aware he is). Awareness also lets him spot a disguised pressure */
function pbCheck(cn,cv,qbA){const fit=PB_FIT[cn][cv];if(fit>-.25||cn==='bot'||cn==='rol')return [cn,0];
  if(R()>clamp((qbA-62)/55,0,.62))return [cn,0];
  const d=PB_PASS[cn].d,alt=Object.keys(PB_PASS).filter(k=>PB_PASS[k].d===d&&!PB_PASS[k].pa&&k!=='bot'&&k!=='rol');let best=cn,bv=fit;for(const k of alt){const v=PB_FIT[k][cv]+R()*.25;if(v>bv){bv=v;best=k;}}return [best,best!==cn?1:0];}
/* each concept's routes for the two outside receivers, the slot (or second tight end), the tight end and the back:
   kind:depth (yards). block stays in, fake carries out a play-action fake and then blocks, stalk blocks a corner */
const PB_RT={sl:['slant:6','slant:6','slant:5','flat:2','block'],stk:['go:20','hitch:6','flat:2','stick:5','swing:0'],qo:['out:5','out:5','seam:14','flat:2','block'],
  msh:['corner:14','curl:10','drag:2','drag:5','flat:2'],drv:['go:20','dig:12','drag:2','dig:10','block'],htc:['curl:8','curl:8','flat:2','curl:7','flat:2'],
  scr:['go:16','go:16','go:10','block','screen:0'],bub:['stalk','stalk','bubble:0','block','block'],swg:['go:18','curl:9','seam:12','block','swing:0'],
  lvl:['go:20','go:20','dig:12','in:5','check:2'],dig:['dig:14','go:20','seam:16','flat:3','check:2'],fld:['post:18','go:22','out:12','flat:3','block'],
  smh:['hitch:5','hitch:5','corner:13','seam:12','check:2'],crl:['comeback:14','comeback:14','seam:15','curl:8','block'],crs:['go:20','go:20','cross:7','drag:2','check:2'],
  pax:['post:17','cross:12','cross:10','flat:3','fake'],bot:['go:18','cross:13','flat:3','drag:4','fake'],rol:['go:18','out:9','flat:3','curl:7','block'],
  vrt:['go:22','go:22','seam:20','seam:18','check:2'],pst:['post:20','go:24','dig:14','block','fake'],go:['go:24','go:24','curl:10','block','block'],mil:['post:18','go:22','dig:14','block','check:2']};
const pbStr=(f,c,d)=>`${f}.${c}.${d.fr}.${d.cv}.${d.bz}`;
/* read back a play's call (older plays have none) */
function pbOf(p){const s=p&&p.m&&p.m.pc;if(!s)return null;const a=s.split('.');return {f:a[0],c:a[1],fr:a[2],cv:a[3],bz:a[4],ck:a[5]==='a'};}
function pbLabel(p){const c=pbOf(p);if(!c||!PB_OF[c.f])return null;const cn=PB_RUN[c.c]||PB_PASS[c.c],fr=PB_FR[c.fr],cv=PB_CV[c.cv],bz=PB_BZ[c.bz];
  return {o:`${PB_OF[c.f].l} · ${cn?cn.l:''}`,d:`${fr?fr.l:''}${cv?' · '+cv.l:''}${bz&&bz.l?' · '+bz.l:''}`,ck:c.ck};}
/* an interception return is run, not rolled: the man with the ball (his speed, his return skill) against the men who can chase
   him down (the target he was thrown to a stride away, the other receivers a few yards back, the quarterback far behind),
   each with his own speed, reaction, a chance to be blocked or to miss, and a chance the runner jukes him. The ball is
   carried until it is stopped, so an open field is a pick-six and a crowded one a short return, and the man who makes the tackle is known */
function intRetSim(at,d,t,qb,S,R,av,clamp){
  const rr=(a,b)=>a+R()*(b-a),sp0={WR:9.8,RB:9.7,TE:8.9,QB:8.0,CB:9.8,S:9.5,LB:9.1,DL:8.3,OL:7.4},top=p=>(sp0[p.pos]||9)+(av(p,'spd')-70)*.06;
  const vR=clamp(top(d)*.97+(av(d,'ret')-60)*.012,7,11),cs=[];
  const add=(p,x,y,w)=>{if(p&&p.id>=0)cs.push({p,x,y,v:clamp(top(p)*1.0,6.2,11),vx:3.2,vy:0,dl:.12+Math.max(0,(80-av(p,'awr')))*.004+rr(0,.14),out:0,blk:R()<w?rr(.7,2.6):9,skill:p.pos==='QB'?.5:.7});};
  add(t,rr(-1.2,2.2),(R()<.5?-1:1)*rr(.8,2.8),.16);
  const oth=[...(S.WR||[]).filter(p=>p!==t),...(S.TE||[]).slice(0,1),...(S.RB||[]).slice(0,1)].filter(p=>p&&p!==t);
  oth.slice(0,4).forEach((p,j)=>add(p,-rr(2,13),(R()<.5?-1:1)*rr(3,15),.3));
  add(qb,-rr(8,26),rr(-6,6),.1);
  let x=0,y=0,vx=4.2,vy=0,tm=0,sl=0;const dt=.1;
  while(tm<12){tm+=dt;
    // returner heads upfield, bending away from the nearest chaser
    let nr=null,nd=1e9;for(const c of cs){if(c.out>tm)continue;const dd=Math.hypot(c.x-x,c.y-y);if(dd<nd){nd=dd;nr=c;}}
    let ang=0;if(nr&&nd<9)ang=clamp(-(Math.sign(nr.y-y)||1)*.5*(1-nd/9),-.45,.45);
    const slow=(tm<sl?.72:1)*(nd<3.2?.86:1),want=vR*.89*slow,vmag=Math.hypot(vx,vy),nv=vmag+(want-vmag)*(1-Math.exp(-dt/.65));
    const ux=Math.cos(ang),uy=Math.sin(ang);vx=ux*nv;vy=uy*nv;x+=vx*dt;y+=vy*dt;
    if(x>=at)return {td:true,ret:at};
    for(const c of cs){if(tm<c.dl)continue;if(c.out>tm)continue;if(tm>c.blk&&tm<c.blk+9){c.out=99;continue;}
      const dx=x+vx*Math.min(.8,Math.hypot(c.x-x,c.y-y)/c.v)-c.x,dy=y+vy*Math.min(.8,Math.hypot(c.x-x,c.y-y)/c.v)-c.y,dn=Math.hypot(dx,dy)||1;
      const cv=Math.hypot(c.vx,c.vy),nc=cv+(c.v-cv)*(1-Math.exp(-dt/.55));c.vx=dx/dn*nc;c.vy=dy/dn*nc;c.x+=c.vx*dt;c.y+=c.vy*dt;
      const dist=Math.hypot(c.x-x,c.y-y);
      if(dist<2.6&&!c.jk&&R()<clamp(.2+(av(d,'elu')-av(c.p,'agi'))*.006,.08,.45)*dt*3){c.jk=1;c.dl=tm+rr(.3,.55);continue;}   /* a juke freezes him a beat */
      if(dist<.95){const ok=R()<clamp(c.skill+(av(c.p,'str')-av(d,'str'))*.004+(av(c.p,'tak')-av(d,'btk'))*.002,.35,.9);
        if(ok)return {td:false,ret:Math.max(0,Math.min(at-1,Math.round(x))),tk:c.p};
        c.out=tm+rr(.7,1.1);sl=tm+.35;}}
  }
  return {td:false,ret:Math.min(at-1,Math.round(x)),tk:null};
}
/* a fumble the defense gets is not always a pile: sometimes a defender scoops it up and runs, and then it is the same chase as an
   interception return, against whoever is close (the man who fumbled, the linemen and back around him, the quarterback). Who picks
   it up, whether he runs, how far he gets and who stops him are all decided here from the players' own speed, hands and
   power, and a return that reaches the end zone is a touchdown */
function fumRet(at,fumbler,forcer,qb,S,pool,R,av,clamp){
  const cand=(pool||[]).filter(p=>p&&p.id>=0);if(!cand.length)return {rcv:forcer,scoop:false,ret:0,td:false,tk:null};
  const rcv=R()<.38&&forcer&&forcer.id>=0?forcer:cand[Math.floor(R()*cand.length)];
  const scoop=at<100&&R()<clamp(.17+(av(rcv,'ret')-60)*.0015+(rcv.pos==='CB'||rcv.pos==='S'?.05:0)-(rcv.pos==='DL'?.03:0),.08,.34);
  if(!scoop)return {rcv,scoop:false,ret:0,td:false,tk:null};
  const near={WR:(S.OL||[]).slice(1,4),TE:[(S.TE||[])[0]].filter(x=>x&&x!==fumbler),RB:[(S.RB||[])[0]].filter(x=>x&&x!==fumbler)},tg=[(S.TE||[])[0],(S.RB||[])[0],(S.OL||[])[2]].find(x=>x&&x!==fumbler)||fumbler,rs=intRetSim(at,rcv,tg,qb&&qb!==fumbler&&qb!==tg?qb:(S.OL||[])[3]||tg,near,R,av,clamp);   /* (the man who fumbled is on the ground: the chase is the men around him) */
  return {rcv,scoop:true,ret:rs.ret,td:!!rs.td,tk:rs.tk||null};}
