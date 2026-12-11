/* ===================== PLAY LIBRARY =====================
   Authored movement structures for the people who matter on a play, fitted to what the ratings engine already decided.
   The result is never up for discussion: the engine fixes where the carrier starts and ends, where a pass is caught and
   when. A template only decides the SHAPE between those fixed moments, so it can never contradict the result.

   Two kinds of template:
   carry  how a ball carrier gets from where he gets the ball to where the game says he ends up (a run after the hand-off,
          or yards after the catch): [fraction of the way upfield, how far across toward the end spot (fraction of the
          net sideways move), extra yards of detour toward (+) or away from (-) that side]. The shape is stated relative to
          the straight line between the two fixed spots, so it fits any gain and any end spot.
   route  a receiver's route from his alignment: stem, break and exit as points with a tag ('s' stem, 'b' break (he
          settles into it), 'e' end), fitted to the depth the engine gives (the target's catch depth).

   Selection (match): every template states when it is believable (scheme, gain range, sideways range, a big play, a
   sideline finish, how elusive the runner has to be); the matcher weighs the compatible ones and draws one with the play's
   own seeded randomness. Variation: each template has an amplitude range scaled by the player's ratings. Every candidate
   is validated (leg lengths, turn angles, never backward, inside the field); one that fails is replaced by the next, and if
   none is left the caller keeps its ordinary path. Nothing here is stored in a save. */
let FV_TPL=true;
const PLIB={carry:[],route:{}};
const _c=(id,fam,o)=>PLIB.carry.push({id,fam,A:[.85,1.2],w:1,...o});
/* ---- ball carriers: runs ---- */
_c('drive','run',{L:[-1,5.5],sh:[],w:1.2});
_c('press_cut','run',{rc:['iz','pow','trp','div','rop'],L:[3,18],D:[0,9],sh:[[.3,.08,-.7],[.55,.6,.9]],v0:.8,w:1.5});
_c('bounce','run',{rc:['iz','pow','div','trp'],L:[4.5,24],D:[3.5,16],sh:[[.2,0,-.5],[.38,.7,1.4]],v0:.65,w:1.1});
_c('cutback','run',{rc:['oz','str','tos','swp','iz'],L:[9,32],D:[0,3.5],sh:[[.3,0,2.2],[.58,.15,-.5]],w:1.1});
_c('bend','run',{rc:['oz','str'],L:[5,32],D:[3.5,12],sh:[[.18,.4,.5],[.42,.85,.3]],w:1.6});
_c('edge_turn','run',{rc:['oz','str','tos','swp'],L:[4,45],D:[9,22],sh:[[.14,.5,0],[.3,.9,.2]],A:[.85,1.1],w:1.6});
_c('follow_puller','run',{rc:['pow','ctr','trp'],L:[2,16],D:[0,9],sh:[[.25,.1,.4],[.5,.55,0]],w:1.4});
_c('hesitate_burst','run',{rc:['ctr','drw','qdr'],L:[3,30],D:[0,10],sh:[[.2,.05,-.4],[.38,.45,.9]],v0:.35,w:1.6});
_c('draw_patient','run',{rc:['drw','qdr'],L:[3,32],D:[0,10],sh:[[.25,0,-.6],[.5,.6,1]],v0:.3,w:1.2});
_c('toss_arc','run',{rc:['tos','swp'],L:[3,45],D:[4,24],sh:[[.25,.7,.8],[.55,.97,.3]],A:[.85,1.1],w:1.8});
_c('trap_quick','run',{rc:['trp','iz'],L:[1.5,12],D:[0,6],sh:[[.4,.3,.4]],v0:1,w:1.2});
_c('qb_keep_arc','run',{rc:['rop','qdr'],L:[3,40],D:[5,18],sh:[[.22,.55,.7],[.5,.9,.3]],w:1.6});
_c('read_cut','run',{L:[5,34],D:[0,10],sh:[[.36,.35,.7]],A:[.8,1.3],w:1});
_c('breakaway','run',{L:[16,90],D:[0,28],big:1,sh:[[.18,.25,-1],[.32,.7,1.6]],A:[.85,1.3],w:1.8});
_c('stutter_juke','run',{L:[8,70],D:[0,26],elu:76,sh:[[.2,.15,-1.3],[.34,.45,1.9],[.52,.78,-.9]],A:[.85,1.3],w:1.8});
/* ---- ball carriers: after the catch ---- */
_c('yac_straight','yac',{L:[-1,90],sh:[],w:1.2});
_c('yac_cut_in','yac',{L:[4,40],D:[2,16],sh:[[.4,.55,1.2]],w:1.2});
_c('yac_sideline','yac',{L:[3,60],oob:1,sh:[[.45,.7,.6]],w:1.6});
_c('yac_stutter_go','yac',{L:[7,70],elu:72,sh:[[.25,.1,-1.2],[.45,.5,1.6]],A:[.85,1.3],w:1.6});
_c('yac_bend_up','yac',{L:[6,70],D:[4,20],sh:[[.3,.75,.3]],w:1.3});
/* ---- receivers: routes (iw: toward the middle of the field; points are [u, v, tag]) ---- */
const _r=(kind,id,o)=>(PLIB.route[kind]=PLIB.route[kind]||[]).push({id,w:1,...o});
_r('go','go',{d:[6,99],w:3,f:(d,iw,v0,r)=>[[d*.28,v0-iw*r(.1,.5),'s'],[d*.65,v0-iw*r(.6,1.2),'s'],[d,v0-iw*r(1.2,1.9),'e']]});
_r('go','fade',{d:[12,99],w:1.1,f:(d,iw,v0,r)=>[[d*.3,v0-iw*.2,'s'],[d*.62,v0-iw*r(1,1.8),'s'],[d,v0-iw*r(3,4.5),'e']]});
_r('seam','seam',{d:[7,99],f:(d,iw,v0,r)=>[[d*.4,v0+iw*r(.1,.5),'s'],[d,v0+iw*r(.9,1.6),'e']]});
_r('post','post',{d:[9,99],w:2.2,f:(d,iw,v0,r)=>[[d*r(.56,.68),v0+iw*.2,'b'],[d,v0+iw*Math.min(11,Math.max(5,d*r(.3,.4))),'e']]});
_r('post','skinny_post',{d:[9,99],w:1,f:(d,iw,v0,r)=>[[d*r(.45,.56),v0+iw*.15,'b'],[d,v0+iw*Math.min(6,Math.max(3,d*r(.18,.24))),'e']]});
_r('corner','corner',{d:[9,99],f:(d,iw,v0,r)=>[[d*r(.56,.68),v0-iw*.3,'b'],[d,v0-iw*Math.min(9,Math.max(4,d*r(.28,.34))),'e']]});
_r('dig','dig',{d:[5,99],f:(d,iw,v0,r)=>[[d*.55,v0,'s'],[d+.3,v0+iw*.3,'b'],[d,v0+iw*Math.min(13,Math.max(6,5+d*r(.35,.45))),'e']]});
_r('in','in',{d:[4,99],f:(d,iw,v0,r)=>[[d*.55,v0,'s'],[d+.3,v0+iw*.3,'b'],[d,v0+iw*Math.min(13,Math.max(6,5+d*r(.35,.45))),'e']]});
_r('out','out',{d:[6,99],w:2.2,f:(d,iw,v0,r)=>[[d*.6,v0+iw*.3,'s'],[d+.4,v0+iw*.2,'b'],[d-.2,v0-iw*Math.min(6,Math.max(3,3+d*r(.18,.22))),'e']]});
_r('out','speed_out',{d:[3,8.5],w:2,f:(d,iw,v0,r)=>[[d*.5,v0,'s'],[d+.2,v0-iw*.3,'b'],[d,v0-iw*r(3.5,5),'e']]});
_r('curl','curl',{d:[4,99],sit:1,f:(d,iw,v0,r)=>[[d*r(.42,.56),v0,'s'],[d+r(1.2,2),v0+iw*.2,'b'],[d,v0+iw*r(1.3,1.9),'e']]});
_r('comeback','comeback',{d:[8,99],sit:1,f:(d,iw,v0,r)=>[[d*r(.52,.66),v0,'s'],[d+r(2.4,3.6),v0-iw*.3,'b'],[d,v0-iw*r(2.2,3),'e']]});
_r('hitch','hitch',{d:[3,99],sit:1,f:(d,iw,v0,r)=>[[d*.6,v0+iw*.2,'s'],[d+1.2,v0+iw*.3,'b'],[d,v0+iw*r(.6,1),'e']]});
_r('stick','stick',{d:[3,12],sit:1,f:(d,iw,v0,r)=>[[d*.6,v0+iw*.1,'s'],[d+.8,v0+iw*.2,'b'],[d,v0-iw*r(.4,.8),'e']]});
_r('slant','slant',{d:[2.2,99],f:(d,iw,v0,r)=>[[Math.min(1.8,d*.35),v0,'b'],[d,v0+iw*Math.min(9,Math.max(2.2,(d-1.2)*r(.95,1.15))),'e']]});
_r('drag','drag',{d:[1.5,99],w:2,f:(d,iw,v0,r)=>[[Math.max(1.2,d*.7),v0+iw*2,'b'],[d,v0+iw*Math.min(17,Math.max(10,9+d)),'e']]});
_r('drag','whip',{d:[3,16],w:1,f:(d,iw,v0,r)=>[[Math.max(1.5,d*.5),v0-iw*r(1,2),'b'],[d,v0+iw*Math.min(14,Math.max(8,7+d*.3)),'e']]});
_r('cross','cross',{d:[5,99],f:(d,iw,v0,r)=>[[d*.45,v0+iw*1.2,'s'],[d,v0+iw*Math.min(19,Math.max(12,11+d*.3)),'e']]});
_r('flat','flat',{d:[1,99],f:(d,iw,v0,r)=>[[Math.max(.8,d*.5),v0-iw*2,'s'],[d,v0-iw*Math.min(11,Math.max(6,6+d)),'e']]});
_r('wheel','wheel',{d:[8,99],f:(d,iw,v0,r)=>[[1,v0-iw*4,'s'],[d*.5,v0-iw*6,'s'],[d,v0-iw*6.5,'e']]});

/* how believable is this carrier template for what the game decided? 0 = never */
function plibMatch(T,c){
  if(T.fam!==c.fam)return 0;
  if(T.rc&&!(c.rc&&T.rc.includes(c.rc)))return 0;
  const L=c.uC-c.u0,D=Math.abs(c.vE-c.v0);
  if(T.L&&(L<T.L[0]||L>T.L[1]))return 0;
  if(T.D&&(D<T.D[0]||D>T.D[1]))return 0;
  if(T.big&&!c.big)return 0;if(T.oob&&!c.oob)return 0;if(T.elu&&c.elu<T.elu)return 0;
  if(c.oob&&!T.oob&&c.fam==='yac')return T.w*.35;   /* a catch near the sideline mostly runs along it */
  return T.w*(T.rc?1.5:1);}
/* is a carrier path believable? legs not tiny, no sharp reversal, never backward, inside the field */
function plibOk(P,c){
  if(P.length===2)return P[1][0]-P[0][0]>=-.15;   /* (the end spot is the game's: a sideline finish is two yards in) */
  for(let j=1;j<P.length;j++){const du=P[j][0]-P[j-1][0],dv=P[j][1]-P[j-1][1],d=Math.hypot(du,dv);
    if(d<.7||du<-.15)return false;if(j<P.length-1&&(P[j][1]<2-c.by||P[j][1]>c.fw-2-c.by))return false;
    if(j>1){const pu=P[j-1][0]-P[j-2][0],pv=P[j-1][1]-P[j-2][1],ang=Math.acos(Math.max(-1,Math.min(1,(pu*du+pv*dv)/((Math.hypot(pu,pv)*d)||1))));if(ang>1.75)return false;}}
  return true;}
/* choose and fit a carrier template. c: {fam, rc, side, big, oob, elu, u0, v0, uC, vE, by, fw}; rr/sg: the play's seeded randomness.
   Returns {id, pts (the cuts between the two fixed spots), v0 (his speed leaving the line as a fraction of normal), cx} or null */
function plibCarry(c,rr,sg){
  const cand=[];let sw=0;for(const T of PLIB.carry){const w=plibMatch(T,c);if(w>0){cand.push([T,w]);sw+=w;}}
  for(let tries=0;tries<3&&cand.length;tries++){
    let x=rr(0,sw),k=0;for(;k<cand.length-1;k++){x-=cand[k][1];if(x<=0)break;}
    const [T,w]=cand[k],L=c.uC-c.u0,D=c.vE-c.v0,e=Math.abs(D)>1.2?Math.sign(D):(c.side||sg()),A=rr(T.A[0],T.A[1])*Math.max(.8,Math.min(1.25,.7+(c.elu-50)/90));
    /* the controlled variation: where each cut falls, how far across he is by then, and how big the move is, all within a
       band around the authored values (never so far that the structure changes) */
    const P=[[c.u0,c.v0],...T.sh.map(([f,g,h])=>{const f2=Math.max(.08,Math.min(.92,f+rr(-.05,.05))),g2=g+rr(-.06,.06)*(g>0?1:0),h2=h*rr(.82,1.18);return [c.u0+L*f2,c.v0+D*g2+e*h2*A];}).sort((a,b)=>a[0]-b[0]),[c.uC,c.vE]];
    if(plibOk(P,c))return {id:T.id,pts:P.slice(1,-1),v0:T.v0||1};
    sw-=w;cand.splice(k,1);}
  return null;}
/* choose and fit a route: kind is the concept's route name, d the depth (from the result for the target), e: {iw, v0, r} */
function plibRoute(kind,d,a,e){
  const L=PLIB.route[kind];if(!L)return null;
  const v=L.filter(T=>!T.d||(d>=T.d[0]&&d<=T.d[1]));if(!v.length)return null;
  let x=e.r(0,v.reduce((s,t)=>s+t.w,0)),T=v[0];for(const t of v){x-=t.w;if(x<=0){T=t;break;}}
  const P=T.f(d,e.iw,e.v0,e.r);
  /* never a tiny leg: points closer than half a yard to the one before are dropped */
  const out=[];let q=[a.u,a.v];for(const p of P){if(Math.hypot(p[0]-q[0],p[1]-q[1])<.5&&p[2]!=='e')continue;out.push(p);q=p;}
  if(!out.length||out[out.length-1][2]!=='e')return null;
  return {id:T.id,P:out,sit:!!T.sit};}

/* ===================== PLAY LIBRARY, PART 2: DEFENDERS =====================
   How a defender pursues, and how a tackle (or a missed one) looks. As with the carrier templates, the RESULT is fixed by the
   ratings engine: where the runner ends, who is credited with the stop, whether a tackler missed. The templates decide only how
   the body gets there and what the contact looks like.

   pursuit  a way of chasing, chosen from the geometry at the moment he reacts: where he is against the runner's heading and the
            sideline (behind, inside, outside, ahead), whether the runner cuts back, whether he was beaten, a quarterback running.
            It sets his reaction time, how far ahead of the runner he aims (lead), the leverage he plays (a lateral offset that
            fades as he closes), and the share of his speed he uses. Every pursuer is also given his own lane so a group of them
            closes from different angles.
   tackle   the contact: chosen from the runner's speed, the angle the tackler comes in at, the sideline, a recent cut, the pile,
            the ratings of both men. It fixes how far the runner carries after contact and how long that takes (distance / speed:
            a runner at 8 yd/s does not stop in a tenth of a second), where the tackler ends up, whether he dives, whether others
            pile on.
   miss     an attempt that fails (the result says the run goes on): a lunge at air, a dive at the feet, an arm tackle he shakes. */
PLIB.pursuit=[];PLIB.tackle=[];PLIB.miss=[];
const _p=(id,ok,w,P)=>PLIB.pursuit.push({id,ok,w,...P});
/* lag: extra reaction (real ms); lead: how far toward the intercept point he aims (1 = the point he can first reach); off: leverage
   (yards, + toward the sideline), fading over the last 6 yards; sp: share of his top speed */
_p('beaten_recover',c=>c.beaten,40,{lag:[110,200],lead:[1.05,1.25],off:[0,.4],sp:[.98,1]});
_p('redirect_cut',c=>!c.beaten&&c.cut>.4&&c.dist>2.5,12,{lag:[90,170],lead:[.95,1.1],off:[0,.2],sp:[.88,.95]});
_p('qb_contain',c=>c.qb&&c.lat>-1&&c.ahead>-4,9,{lag:[0,60],lead:[.8,1],off:[1.2,2],sp:[.93,1]});
_p('qb_trail',c=>c.qb&&(c.lat<=-1||c.ahead<=-4),6,{lag:[0,80],lead:[.3,.6],off:[0,.3],sp:[.97,1]});
_p('chase_behind',c=>c.ahead<-1.5,6,{lag:[0,60],lead:[.5,.8],off:[0,.2],sp:[.97,1]});
_p('force_outside',c=>c.ahead>-3&&c.lat>.6&&c.dist>3,6,{lag:[0,80],lead:[.9,1.05],off:[.9,1.5],sp:[.9,.97]});
_p('inside_leverage',c=>c.ahead>-3&&c.lat<-.6&&c.dist>3,5,{lag:[0,80],lead:[.9,1.05],off:[-1.3,-.7],sp:[.9,.97]});
_p('angle_intercept',c=>c.ahead>=-1.5&&c.dist>3,5,{lag:[0,70],lead:[.95,1.15],off:[-.3,.3],sp:[.95,1]});
_p('drive_through',c=>c.dist<=3,4,{lag:[0,50],lead:[.9,1],off:[0,.2],sp:[.9,1]});
function plibPursuit(c,rr){const L=PLIB.pursuit.filter(T=>T.ok(c));if(!L.length)return null;let x=rr(0,L.reduce((s,t)=>s+t.w,0)),T=L[0];for(const t of L){x-=t.w;if(x<=0){T=t;break;}}
  const f=r=>rr(r[0],r[1]);return {id:T.id,lag:f(T.lag),lead:f(T.lead),off:f(T.off)+c.lane,sp:f(T.sp)};}

/* ---- tackles: how far he carries after contact, as a distance (the time follows from his speed), and the finishing action ----
   fwd: [a, b] yards of carry per yd/s of speed (so a harder runner carries further); p: shape (2 = steady deceleration, 3 = he is
   stopped hard at the start); dive: the tackler leaves his feet; side: where the tackler ends up against the runner (+behind,
   0 on him, other = beside); gang: extra men who arrive */
const _t=(id,ok,w,P)=>PLIB.tackle.push({id,ok,w,...P});
_t('stuff_at_line',c=>c.vc<4.2&&c.pile>=1,9,{fwd:[.08,.14],p:3,beh:.45,gang:[1,2]});
_t('gang_tackle',c=>c.pile>=2&&c.vc<6.5,8,{fwd:[.1,.17],p:2.6,beh:.4,gang:[2,3]});
_t('sideline_push',c=>c.side<4&&c.vc>3&&c.inn>.2,10,{fwd:[.14,.22],p:2,beh:.2,gang:[0,0],out:1});
_t('cut_trip',c=>c.cut>.5&&c.vc>3.5,9,{fwd:[.09,.15],p:2.7,beh:.35,gang:[0,1],trip:1});
_t('diving_tackle',c=>c.reach>3.4&&c.vc>3.5,9,{fwd:[.09,.16],p:2.8,beh:.1,gang:[0,1],dive:1});
_t('open_field',c=>c.vc>=5.2&&c.pile===0&&c.ang>.35,7,{fwd:[.18,.26],p:1.7,beh:.5,gang:[0,1]});
_t('pursuit_drag',c=>c.ang<=.35&&c.vc>=5,8,{fwd:[.15,.23],p:1.9,beh:.75,gang:[0,2]});
_t('wrap_up',c=>true,5,{fwd:[.11,.19],p:2.1,beh:.45,gang:[0,1]});
function plibTackle(c,rr){const L=PLIB.tackle.filter(T=>T.ok(c));let x=rr(0,L.reduce((s,t)=>s+t.w,0)),T=L[0];for(const t of L){x-=t.w;if(x<=0){T=t;break;}}
  /* a sure tackler brings him down in less ground; a runner who breaks tackles carries more */
  const sure=clamp(1.18-(c.tak-70)*.012+(c.btk-70)*.008,.7,1.4),f=r=>rr(r[0],r[1]);
  return {id:T.id,fwd:Math.max(.12,c.vc*f(T.fwd)*sure),p:T.p,beh:T.beh,gang:Math.round(f(T.gang)),dive:!!T.dive,trip:!!T.trip,out:!!T.out};}

/* ---- missed tackles ---- */
const _m=(id,ok,w)=>PLIB.miss.push({id,ok,w});
_m('lunge_miss',c=>true,5);
_m('dive_miss',c=>c.reach>2.6,6);
_m('arm_tackle_shed',c=>c.dist<2.2&&c.vc>2.5,6);
function plibMiss(c,rr){const L=PLIB.miss.filter(T=>T.ok(c));let x=rr(0,L.reduce((s,t)=>s+t.w,0));for(const t of L){x-=t.w;if(x<=0)return t.id;}return L[0].id;}

/* ---- the pass rush ----
   Each rusher's move is a template: the waypoints he takes past the blocker's shoulder, chosen by his own tools against the
   man across (strength for the bull, feet and hands for the swim and the counter). The result (who got home) is the game's;
   the template only decides the route he took. Every waypoint is in the blocker's frame: dir is the offense's forward,
   out is the way from the passer toward the rusher's side */
PLIB.rush=[];PLIB.sack=[];
const _rm=(id,ok,w,W)=>PLIB.rush.push({id,ok,w,W});
_rm('speed_arc',c=>c.edge,c=>2.6+(c.acc-70)*.07,c=>[[c.o0[0]-c.dir*1.6,c.o0[1]+c.out*1.7]]);                       /* wide, around the outside shoulder */
_rm('bull',c=>true,c=>(c.edge?1.1:2)+(c.str-70)*.06,null);                                                        /* straight through him */
_rm('swim',c=>true,c=>1.5+(c.fmv-70)*.06,c=>[[c.o0[0]-c.dir*.6,c.o0[1]-c.out*.9]]);                                /* over the shoulder toward the passer */
_rm('rip',c=>true,c=>1.1+(c.fmv-70)*.03+(c.str-70)*.03,c=>[[c.o0[0]-c.dir*.9,c.o0[1]+c.out*1.1]]);               /* under the arm, away from the passer: a tight corner */
_rm('counter',c=>c.pbk>=66,c=>.8+(c.fmv-70)*.04+(c.pbk-70)*.02,c=>[[c.o0[0]-c.dir*.4,c.o0[1]+c.out*1.0],[c.o0[0]-c.dir*1.2,c.o0[1]-c.out*.7]]);   /* a fake one way, then back across his face */
function plibRush(c,R){const L=PLIB.rush.filter(T=>T.ok(c)),wt=T=>Math.max(.2,typeof T.w==='function'?T.w(c):T.w);
  let x=R()*L.reduce((s,t)=>s+wt(t),0),T=L[0];for(const t of L){x-=wt(t);if(x<=0){T=t;break;}}return {id:T.id,W:T.W?T.W(c):null};}
/* how the man who gets to the passer arrives. th: where he ends up around the passer (degrees from straight in front of
   him, toward the side he came from); tm: how long he takes to close the last of it (real ms); drift: how far the passer
   has been pushed off to the other side by then */
const _sk=(id,ok,w,P)=>PLIB.sack.push({id,ok,w,...P});
_sk('collapse_front',c=>c.role==='inter'||c.role==='lb'||c.role==='loop',6,{th:[-22,22],tm:[620,760],drift:[0,0]});
_sk('edge_corner',c=>c.role==='edge'||c.role==='lb',5,{th:[55,82],tm:[760,880],drift:[0,0]});
_sk('edge_wrap',c=>c.role==='edge',4,{th:[100,128],tm:[900,1020],drift:[0,.6]});
_sk('inside_cross',c=>c.role==='loop'||c.role==='inter',3,{th:[60,90],tm:[700,820],drift:[0,0],cross:1});
_sk('blind_side',c=>c.dur>2.6||c.mob>.45,3,{th:[140,165],tm:[1050,1200],drift:[1.8,3.2]});
function plibSack(c,R){const L=PLIB.sack.filter(T=>T.ok(c));if(!L.length)return null;let x=R()*L.reduce((s,t)=>s+t.w,0),T=L[0];for(const t of L){x-=t.w;if(x<=0){T=t;break;}}
  const f=r=>r[0]+(r[1]-r[0])*R();return {id:T.id,th:f(T.th)*Math.PI/180,tm:f(T.tm),drift:f(T.drift),cross:!!T.cross};}

PLIB.cover=[];
const _cv=(id,ok,P)=>PLIB.cover.push({id,ok,...P});
_cv('safety_over_top',c=>c.role==='S'&&c.deep,{cush:[3.4,5.4],beat:[-2,-1]});
_cv('lb_cross_undercut',c=>c.role==='LB'&&c.cross,{under:[1.2,2.2],lead:[.8,1.6]});

/* ---- the pass that gives contact its shape ---- */
function fvTackle(S,g,i){
  if(!FV_TPL||!FV_TKL||!S||!S.act||S.bad||S.fumT!=null)return S;
  const K=FV_RTK,rs=ms=>ms/K,dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]),RS=seeded(g.id*4813+i*29+7),rr=(a,b)=>a+(b-a)*RS(),B=S.ball||[],sm=f=>f*f*(3-2*f);
  const norm=v=>{const n=Math.hypot(v[0],v[1]);return n>1e-6?[v[0]/n,v[1]/n]:null;};
  /* his path from tFrom is fn until tTo; after that he stays where it ended until the scene is over (his old later keyframes, which
     were drawn for a different ending, are dropped: they were what made a man stop and then set off again) */
  const settle=(a,tFrom,tTo,fn)=>{const old=a.k,keep=old.filter(k=>k.t<tFrom-1),out=keep.slice();for(let t=tFrom;t<=tTo;t+=20){const q=fn(t);out.push({t,x:q[0],y:q[1],s:0});}
    const e=fn(tTo);out.push({t:Math.max(tTo+rs(60),S.dur),x:e[0],y:e[1],s:1});a.k=out.filter((k,j,A)=>!j||k.t>A[j-1].t+.5);};
  /* the ball carrier's contact and fall (both offensive plays and interception/fumble returns) */
  for(const dn of B.filter(b=>b.k==='h'&&b.down&&b.a)){
    const car=dn.a,defs=S.act.filter(a=>a.tm!==car.tm),te=dn.t0,hits=(S.fx||[]).filter(f=>f.a&&f.a.tm!==car.tm&&f.t<=te+rs(60)&&f.t>=te-rs(900));if(!hits.length)continue;
    const hit=hits.sort((x,y)=>y.t-x.t)[0],T=hit.a,tc0=hit.t,pe=fvAt(car.k,te);
    const velAt=(a,t,w)=>{const p0=fvAt(a.k,Math.max(0,t-w)),p1=fvAt(a.k,t),d=Math.max(1e-6,Math.min(w,t))*K/1000;return [(p1[0]-p0[0])/d,(p1[1]-p0[1])/d];};
    const vcv=velAt(car,tc0,rs(120)),vc=Math.hypot(vcv[0],vcv[1]),dirC=norm(vcv)||norm([pe[0]-fvAt(car.k,tc0)[0],pe[1]-fvAt(car.k,tc0)[1]])||[car.tm===S.ot?S.dir:-S.dir,0];
    const vtv=velAt(T,tc0,rs(120)),dirT=norm(vtv),ang=dirT?Math.acos(clamp(dirT[0]*dirC[0]+dirT[1]*dirC[1],-1,1)):1.57;
    const pc0=fvAt(car.k,tc0),side=Math.min(pc0[1],FV_FW-pc0[1]);
    const h1=norm(velAt(car,tc0-rs(300),rs(150))),h2=norm(velAt(car,tc0,rs(150))),cut=h1&&h2?Math.acos(clamp(h1[0]*h2[0]+h1[1]*h2[1],-1,1)):0;
    const pile=defs.filter(a=>a!==T&&dist(fvAt(a.k,tc0),pc0)<3).length,reach=dist(fvAt(T.k,tc0-rs(300)),fvAt(car.k,tc0-rs(300)));
    const tp=fvActPl(S,T),cp=fvActPl(S,car);
    const inn=(()=>{const a=fvAt(T.k,tc0-rs(150)),b=fvAt(car.k,tc0-rs(150));return (a[1]-b[1])*(pc0[1]>FV_FW/2?-1:1);})();   /* (+: he is on the field side of the runner) */
    const st=plibTackle({vc,ang,side,inn,cut,pile,reach,tak:tp?av(tp,'tak'):70,btk:cp?av(cp,'btk'):70},rr);
    /* where the carrier makes contact: the carry distance before the fixed end spot, on the path he was already running */
    const fwd=Math.min(st.fwd,dist(fvAt(car.k,tc0-rs(900)),pe)*.8);let tc=tc0;
    {let f=null;for(let t=te;t>=Math.max(0,tc0-rs(260));t-=rs(20)){if(dist(fvAt(car.k,t),pe)>=fwd){f=t;break;}}if(f!=null)tc=clamp(f,tc0-rs(120),te-rs(40));}
    const pc=fvAt(car.k,tc),carry=dist(pc,pe),vcc=Math.max(1.2,Math.min(vc,velAt(car,tc,rs(100)).reduce((s,v)=>s+v*v,0)**.5||vc));
    /* the time it takes him to stop: distance * shape / speed (a steady deceleration from his speed at contact); never shorter than
       the time the scene already gave it (a harder stop than that is the impact itself) */
    const Td=rs(clamp(st.p*carry/vcc,.16,.8)*1000),te3=tc+Math.max(Td,te-tc),dl=te3-te;
    /* the shape is the one whose first moment of the stop is his speed at contact (no instant drop in speed): x = carry*(1-(1-u)^p),
       speed at contact = p*carry/T, so p = speed*T/carry */
    st.p=clamp(vcc*((te3-tc)*K/1000)/Math.max(.05,carry),1.15,6);
    /* nobody else's timing is touched before the stop; what comes after it is simply later by the extra time the stop takes */
    if(dl>1){const M=t=>t>te?t+dl:t;
      B.forEach(b=>{if(b.t0>=te-1)b.t0+=dl;if(b.t1>=te-1)b.t1+=dl;});(S.fx||[]).forEach(f=>{if(f.t>te+1)f.t+=dl;});(S.mv||[]).forEach(m=>{if(m.t0>=te-1)m.t0+=dl;if(m.t1>=te-1)m.t1+=dl;});
      S.dur=M(S.dur);if(S.rdur!=null)S.rdur=S.dur*K;if(S.zw)S.zw=[M(S.zw[0]),M(S.zw[1])];}
    hit.t=tc;
    /* the runner: a steady deceleration to the fixed end spot */
    const dC=[pe[0]-pc[0],pe[1]-pc[1]],cp0=pc.slice();
    settle(car,tc,te3,t=>{const u=clamp((t-tc)/Math.max(1,te3-tc),0,1),f=1-Math.pow(1-u,st.p);return [cp0[0]+dC[0]*f,cp0[1]+dC[1]*f];});
    /* the tackler: on him at contact, then with him; a diver ends on the ground a bit past him, one who drags is behind him,
       a sideline tackler is outside him; it is where the result says the runner is, always */
    const dn2=norm(dC)||dirC,perp=[-dn2[1],dn2[0]],so=(pc[1]>FV_FW/2?1:-1),ps=(perp[1]*so>=0)?1:-1;
    const off=[-dn2[0]*st.beh-(st.out?perp[0]*ps*.55:0)+(st.dive?dn2[0]*.25:0),-dn2[1]*st.beh-(st.out?perp[1]*ps*.55:0)+(st.dive?dn2[1]*.25:0)];   /* (a sideline tackler drives him out from the field side: he ends on the inside shoulder) */
    const tp0=fvAt(T.k,tc),r0=[tp0[0]-cp0[0],tp0[1]-cp0[1]];
    /* on a sack, keep the sacker's real impact follow-through (smoothly decelerating AFTER contact, never snapping to 0 at tc and causing pre-braking!) */
    if(S.sackQ&&/^oQB/.test(car.key.slice(1))){
      const vtm=Math.hypot(vtv[0],vtv[1]),uImp=dirT||norm([pc[0]-tp0[0],pc[1]-tp0[1]])||[S.dir,0];
      const followT=rs(380),followD=clamp(vtm*.22,.7,1.55);
      settle(T,tc,Math.max(te3+rs(260),tc+followT),t=>{const f=clamp((t-tc)/followT,0,1),go=f*(2-f)*followD;return [tp0[0]+uImp[0]*go,clamp(tp0[1]+uImp[1]*go,.8,FV_FW-.8)];});
    }else{
      const Tw=Math.max(te3-tc+rs(380),rs(520));settle(T,tc,te3+rs(380),t=>{const u=clamp((t-tc)/Math.max(1,te3-tc),0,1),f=1-Math.pow(1-u,st.p),cx=cp0[0]+dC[0]*f,cy=cp0[1]+dC[1]*f,w=sm(clamp((t-tc)/Tw,0,1));
      return [cx+r0[0]*(1-w)+off[0]*w,cy+r0[1]*(1-w)+off[1]*w];});
    }
    if(st.dive||st.trip)(S.mv=S.mv||[]).push({kind:'down',a:T,t0:tc+rs(40),t1:te3+rs(900)});
    /* others pile on, each from his own side, a little after the first: each keeps his own path until he is near his place at the
       pile, then slows into it (a smooth stop that starts at the speed he arrives at), so he is never stopped dead and never
       dragged to a spot he was not heading for */
    /* a pile is a few men each on his own side of the runner: every defender whose own path takes him to the stop arrives from the side
       he came from (never from a side chosen for him, never onto another man's spot): the bearings around the runner are kept a
       body's width apart, so each is distinct, and he slows into his place at the speed he arrives at. The first few to get there (the
       template's count) also get a hand on him; the rest wrap or close the pile without a credited hit. Nobody is moved off his own path
       until he is near, and the tackle itself (who, when, and the end spot) is untouched */
    {const bw=norm(off)||[-dn2[0],-dn2[1]],thT=Math.atan2(bw[1],bw[0]),SEP=.98,adiff=(x,y)=>Math.abs(Math.atan2(Math.sin(x-y),Math.cos(x-y)));
      const downed=a=>(S.mv||[]).some(m=>m.kind==='down'&&m.a===a&&m.t0<=tc+rs(300)&&m.t1>=tc);
      const pool=[];for(const a of defs){if(a===T||downed(a))continue;let ta=null,dm=9;
        for(let t=Math.max(0,tc-rs(450));t<=te3+rs(300);t+=rs(20)){const d=dist(fvAt(a.k,t),pe);if(d<dm)dm=d;if(ta==null&&d<=2.4)ta=t;}
        if(ta!=null&&dm<2.2)pool.push({a,ta,d0:dist(fvAt(a.k,tc),pc)});}
      /* a man already on the ground near the stop is an obstacle: nobody arrives on top of him */
      const prone=defs.filter(a=>a!==T&&downed(a)).map(a=>fvAt(a.k,te3)).filter(q=>dist(q,pe)<1.9&&dist(q,pe)>.3).map(q=>Math.atan2(q[1]-pe[1],q[0]-pe[0]));
      pool.sort((x,y)=>x.ta-y.ta);const share=pool.slice().sort((x,y)=>x.d0-y.d0).slice(0,st.gang).map(z=>z.a),ring=[[thT,...prone],[]];
      pool.slice(0,8).forEach((z,zi)=>{const a=z.a,oo=a.k.slice(),pa0=fvAt(oo,z.ta),v=[pa0[0]-pe[0],pa0[1]-pe[1]],rg=zi<4?0:1,taken=ring[rg],
          th0=Math.hypot(v[0],v[1])>.3?Math.atan2(v[1],v[0]):thT+(taken.length%2?1:-1)*1.8;
        let th=th0;for(let k=0;k<12;k++){const c=th0+Math.ceil(k/2)*.3*(k%2?1:-1);th=c;if(taken.every(q=>adiff(c,q)>=(rg?.62:SEP)))break;}
        taken.push(th);const r=rg?rr(1.9,2.3):rr(.88,1.05),slot=[pe[0]+Math.cos(th)*r,pe[1]+Math.sin(th)*r];
        let ta=null;for(let t=Math.max(0,tc-rs(600));t<=te3+rs(300);t+=rs(20)){if(dist(fvAt(oo,t),slot)<=2.6){ta=t;break;}}if(ta==null)return;
        const p0=fvAt(oo,ta),dd=rs(40),pa=fvAt(oo,Math.max(0,ta-dd)),pb=fvAt(oo,ta+dd),v0=[(pb[0]-pa[0])/(2*dd),(pb[1]-pa[1])/(2*dd)],spd=Math.hypot(v0[0],v0[1])*1000/K,d0=dist(p0,slot);
        const Tr=rs(clamp(1.7*d0/Math.max(spd,1.2),.22,1)*1000),tb=ta+Tr;
        settle(a,ta,tb,t=>{const u=clamp((t-ta)/Tr,0,1),u2=u*u,u3=u2*u,h00=2*u3-3*u2+1,h10=u3-2*u2+u,h01=-2*u3+3*u2;return [h00*p0[0]+h10*Tr*v0[0]+h01*slot[0],h00*p0[1]+h10*Tr*v0[1]+h01*slot[1]];});
        if(share.includes(a))S.fx.push({t:Math.max(tc,Math.min(tb,te3+rs(80))),a});});}
  }
  /* the attempts that failed: a defender who gets a hand on him and does not bring him down (the result says the run goes on) */
  for(const f of (S.fx||[]).slice()){if(!f.a||f.a.tm===S.ot||!f.t)continue;const a=f.a;
    const dm=(S.mv||[]).find(m=>m.kind==='down'&&m.a===a&&m.t0>=f.t-rs(40)&&m.t0<=f.t+rs(360));if(!dm)continue;
    const car=B.filter(b=>b.k==='h'&&b.a&&b.a.tm===S.ot&&b.t0<=f.t&&b.t1>=f.t)[0];if(!car)continue;const c=car.a;
    if(B.some(b=>b.k==='h'&&b.down&&b.a===c&&Math.abs(b.t0-f.t)<rs(700)))continue;   /* (the real tackle is not a miss) */
    const pc=fvAt(c.k,f.t),pa=fvAt(a.k,f.t),vcv=[(pc[0]-fvAt(c.k,f.t-rs(120))[0])/.12,(pc[1]-fvAt(c.k,f.t-rs(120))[1])/.12],vc=Math.hypot(vcv[0],vcv[1]);
    const id=plibMiss({reach:dist(fvAt(a.k,f.t-rs(300)),fvAt(c.k,f.t-rs(300))),dist:dist(pa,pc),vc},rr);
    const d=norm(vcv)||[S.dir,0],tEnd=Math.max(dm.t1,f.t+rs(700)),oo=a.k.slice(),t0=f.t-rs(200);
    if(id==='dive_miss'){/* he goes at the feet: a lunge toward him, then down and sliding along the runner's line */
      const tD=f.t+rs(520),q0=fvAt(oo,f.t),cq0=fvAt(c.k,f.t),P0=[q0[0]+(cq0[0]-d[0]*.2-q0[0])*.35,q0[1]+(cq0[1]-d[1]*.2-q0[1])*.35];
      try{fvSplice(a,t0,tD,t=>{if(t<=f.t){const q=fvAt(oo,t),cq=fvAt(c.k,t),k=sm(clamp((t-t0)/Math.max(1,f.t-t0),0,1))*.35;return [q[0]+(cq[0]-d[0]*.2-q[0])*k,q[1]+(cq[1]-d[1]*.2-q[1])*k];}
        const u=sm(clamp((t-f.t)/rs(520),0,1));return [P0[0]+d[0]*.9*u,P0[1]+d[1]*.9*u];},rs(200),true);}catch(e){softErr('fvSplice',e);}
      dm.t0=f.t+rs(30);dm.t1=tEnd+rs(400);}
    else if(id==='arm_tackle_shed'){/* he gets his arms on him and is dragged along, then let go. The contact is a collision: his speed changes by about
        half of what the runner has on him in about a tenth of a second (that is the impact), is held there while he has his arms on him, then he
        is shed and slows as a man who has been spun off a runner does. He is never simply carried along at the runner's speed */
      const tg=f.t+rs(420),dtm=20,pa0=fvAt(oo,f.t-rs(60)),pa1=fvAt(oo,f.t),vp=[(pa1[0]-pa0[0])/rs(60),(pa1[1]-pa0[1])/rs(60)],   /* his own velocity (yd per script ms) going in */
        Kk=K/1000,vcs=[vcv[0]*Kk,vcv[1]*Kk],pre=t=>{const q=fvAt(oo,t),cq=fvAt(c.k,t),u=clamp((t-t0)/rs(200),0,1),k=sm(u);return [q[0]+(cq[0]-d[0]*.5-q[0])*k,q[1]+(cq[1]-d[1]*.5-q[1])*k];};
      const P0=pre(f.t),tab=[],N=Math.ceil((tg+rs(700)-f.t)/dtm)+1;let px=P0[0],py=P0[1],vx=vp[0],vy=vp[1];
      for(let k2=0;k2<N;k2++){const t=f.t+k2*dtm;tab.push([px,py]);const u=(t-f.t)/rs(420),grip=u<1;let wx,wy;
        if(grip){const eta=.5;wx=vp[0]+(vcs[0]-vp[0])*eta;wy=vp[1]+(vcs[1]-vp[1])*eta;}else{const dec=clamp((t-tg)/rs(520),0,1),g2=1-sm(dec)*.8;wx=(vp[0]+(vcs[0]-vp[0])*.5)*g2;wy=(vp[1]+(vcs[1]-vp[1])*.5)*g2;}
        const lim=(grip&&t<f.t+rs(110)?45:12)*Kk*Kk*dtm,ax=wx-vx,ay=wy-vy,an=Math.hypot(ax,ay);if(an>lim){vx+=ax/an*lim;vy+=ay/an*lim;}else{vx+=ax;vy+=ay;}px+=vx*dtm;py+=vy*dtm;}
      const fn2=t=>{if(t<=f.t)return pre(t);const q=(t-f.t)/dtm,k2=clamp(Math.floor(q),0,tab.length-2),u2=clamp(q-k2,0,1);return [tab[k2][0]+(tab[k2+1][0]-tab[k2][0])*u2,clamp(tab[k2][1]+(tab[k2+1][1]-tab[k2][1])*u2,.8,FV_FW-.8)];};
      try{fvSplice(a,t0,tg+rs(700),fn2,rs(220),true);}catch(e){softErr('fvSplice',e);}
      dm.t0=f.t+rs(300);dm.t1=tEnd;}
  }
  return S;}

function fvLeash(S){
  const K=FV_RTK,rs=ms=>ms/K,st=20;
  for(const a of S.act){if(!a.k||a.k.length<2)continue;
    const pl=fvActPl(S,a),v0=Math.max(.004,fvTop(pl)*K/1000)*st,hf=S.fx.find(f=>f.a===a),hT=hf?hf.t:-1e9;   /* (a man who makes a hit is allowed a lunge just before it) */let clipped=false;const out=[];
    let q=fvAt(a.k,0);out.push({t:0,x:q[0],y:q[1],s:0});
    for(let t=st;t<=S.dur;t+=st){const p=fvAt(a.k,t),dx=p[0]-q[0],dy=p[1]-q[1],d=Math.hypot(dx,dy),vm=v0*(t>hT-rs(380)&&t<hT+rs(120)?1.7:1.3);
      if(d>vm){q=[q[0]+dx/d*vm,q[1]+dy/d*vm];clipped=true;}else q=p;out.push({t,x:q[0],y:q[1],s:0});}
    if(clipped)a.k=out;}
  return S;}
/* bodies are solid: two men are never in the same spot. Wherever the choreography has two players closer than a body's width
   (and it is not a tackle, which is a collision), each is eased apart by half the overlap, smoothly over time so nobody pops */
function fvSeparate(S){
  const K=FV_RTK,st=40,n=Math.ceil(S.dur/st)+1,A=S.act;if(A.length<2||n<4)return S;
  const hit=(S.fx||[]).filter(f=>f.a).map(f=>[f.a,f.t]),downs=(S.mv||[]).filter(e=>e.kind==='down'&&e.a);
  const P=A.map(a=>{const q=[];for(let k=0;k<n;k++)q.push(fvAt(a.k,k*st));return q;}),D=A.map(()=>new Array(n).fill(0).map(()=>[0,0]));
  const free=(a,t)=>!downs.some(e=>e.a===a&&t>=e.t0-60&&t<=e.t1+60),inHit=(a,b,t)=>hit.some(h=>(h[0]===a||h[0]===b)&&Math.abs(h[1]-t)<340/K);
  let any=false;
  for(let k=0;k<n;k++){const t=k*st;
    for(let x=0;x<A.length;x++)for(let y=x+1;y<A.length;y++){
      const dx=P[x][k][0]-P[y][k][0],dy=P[x][k][1]-P[y][k][1],d=Math.hypot(dx,dy),floor=A[x].tm===A[y].tm?.8:.72;
      if(d>=floor||d<1e-3)continue;if(A[x].tm!==A[y].tm&&inHit(A[x],A[y],t))continue;if(!free(A[x],t)||!free(A[y],t))continue;
      const o=(floor-d)/2,ux=dx/d,uy=dy/d;D[x][k][0]+=ux*o;D[x][k][1]+=uy*o;D[y][k][0]-=ux*o;D[y][k][1]-=uy*o;any=true;}}
  if(!any)return S;
  A.forEach((a,m)=>{let moved=false;for(let k=0;k<n&&!moved;k++)if(D[m][k][0]||D[m][k][1])moved=true;if(!moved)return;
    const out=[];for(let k=0;k<n;k++){let sx=0,sy=0,wt=0;for(let j=Math.max(0,k-4);j<=Math.min(n-1,k+4);j++){const w=1-Math.abs(j-k)/5;sx+=D[m][j][0]*w;sy+=D[m][j][1]*w;wt+=w;}
      out.push({t:k*st,x:P[m][k][0]+sx/wt,y:clamp(P[m][k][1]+sy/wt,.8,FV_FW-.8),s:0});}
    const last=a.k[a.k.length-1];if(last.t>(n-1)*st)out.push({...last});a.k=out;});
  return S;}
/* a tackle is contact: the hit is timed for the moment the tackler actually reaches the man he is tackling (within a step of when
   the script put it), not for a moment before he has got there */
function fvAlignHits(S){
  const K=FV_RTK,hs=(S.ball||[]).filter(b=>b.k==='h'&&b.a),sm=f=>f*f*(3-2*f);
  /* a hit is contact: timed for the moment the tackler actually reaches the man he is tackling, the runner going down then, and if
     the tackler is somehow still not on him (a long way round, a path that got in his way) the last stretch of his approach is
     closed onto the runner, so a tackle is never made from a distance */
  for(const f of S.fx||[]){if(!f.a)continue;const sg=hs.filter(s=>s.a.tm!==f.a.tm&&s.t0<=f.t+300/K&&f.t<=s.t1+300/K).pop();if(!sg)continue;
    const c0=sg.a;let best=null;const fumH=S.fumT!=null&&Math.abs(sg.t1-S.fumT)<3&&f.t<=S.fumT+5;   /* (the hit that knocks the ball loose can't come after it is loose) */
    for(let t=f.t-120/K;t<=f.t+1100/K;t+=20){const q=fvAt(f.a.k,t),cq=fvAt(c0.k,t);if(Math.hypot(q[0]-cq[0],q[1]-cq[1])<1.2){best=t;break;}}
    if(best!=null&&best>f.t&&!fumH){const dn=hs.find(s=>s.down&&s.a===c0&&Math.abs(s.t0-f.t)<700/K);
      f.t=best;
      if(dn&&dn.t0<best){const pv=hs.find(s=>s.a===c0&&s!==dn&&Math.abs(s.t1-dn.t0)<2);if(pv)pv.t1=best;dn.t0=best;dn.t1=Math.max(dn.t1,best+320/K);S.dur=Math.max(S.dur,dn.t1);if(S.rdur!=null)S.rdur=S.dur*K;}}
    const q1=fvAt(f.a.k,f.t),c1=fvAt(c0.k,f.t),d1=Math.hypot(q1[0]-c1[0],q1[1]-c1[1]);
    if(d1>(fumH?1.15:1.5)){const plH=fvActPl(S,f.a),topH=plH?fvTop(plH):9,RR=t=>S.fwd?S.fwd(t):t*K,pk=(kk,u0,u1)=>{let m=0,pv=fvAt(kk,u0-20),pr=RR(u0-20);for(let t=u0;t<=u1;t+=20){const z=fvAt(kk,t),r=RR(t),v=Math.hypot(z[0]-pv[0],z[1]-pv[1])/Math.max(1e-6,(r-pr)/1000);if(v>m)m=v;pv=z;pr=r;}return m;};
      let win=Math.min(1100/K,Math.max(500/K,d1/9*1000/K));{const o0=f.a.k.slice(),c00=c0.k.slice();for(const w of [win,d1/6*1000/K,d1/4.5*1000/K,d1/3.5*1000/K,d1/2.8*1000/K,2200/K]){const ww=Math.min(Math.max(w,500/K),f.t-20);if(ww<=0)break;const tt0=f.t-ww,tst=o0.map(k=>({...k}));const Ft=t=>{const o=fvAt(o0,t),c=fvAt(c00,t),wv=sm(clamp((t-tt0)/ww,0,1)),dx=o[0]-c[0],dy=o[1]-c[1],dd=Math.hypot(dx,dy)||1,tg=[c[0]+dx/dd*.75,c[1]+dy/dd*.75];return [o[0]+(tg[0]-o[0])*wv,o[1]+(tg[1]-o[1])*wv];};
        const fake={k:tst};try{fvSplice(fake,Math.max(0,tt0),f.t,Ft,300/K,false);}catch(e){softErr('fvSplice',e);}win=ww;if(pk(fake.k,tt0,f.t)<=topH*1.05)break;}}
      const t0=f.t-win,old=f.a.k.slice(),cold=c0.k.slice();
      try{fvSplice(f.a,Math.max(0,t0),f.t,t=>{const o=fvAt(old,t),c=fvAt(cold,t),w=sm(clamp((t-t0)/win,0,1)),dx=o[0]-c[0],dy=o[1]-c[1],dd=Math.hypot(dx,dy)||1,tg=[c[0]+dx/dd*.75,c[1]+dy/dd*.75];return [o[0]+(tg[0]-o[0])*w,o[1]+(tg[1]-o[1])*w];},300/K,false);}catch(e){softErr('fvSplice',e);}}}
  /* a tackled man gets up (or doesn't) by his toughness: the tougher, the quicker he is back on his feet, and a man with little of it stays down */
  for(const dn of hs.filter(b=>b.down&&b.t1-b.t0<900/K)){const pl=fvActPl(S,dn.a),tg=pl?av(pl,'tgh'):75,ext=clamp((76-tg)*7,-40,420)/K;if(ext>0){dn.t1+=ext;S.dur=Math.max(S.dur,dn.t1);if(S.rdur!=null)S.rdur=S.dur*K;}}
  /* and a catch is the receiver and the ball in the same place at the same moment */
  const B=S.ball||[];
  for(let j=1;j<B.length;j++){const b=B[j],pv=B[j-1];if(b.k!=='h'||!b.a||pv.k!=='a'||pv.sp!=='thr'||!pv.B)continue;
    const E=pv.B,q=fvAt(b.a.k,b.t0),d=Math.hypot(q[0]-E[0],q[1]-E[1]);if(d<1.0)continue;
    const win=Math.min(900/K,Math.max(450/K,d/9*1000/K)),t0=b.t0-win,old=b.a.k.slice();
    try{fvSplice(b.a,Math.max(0,t0),b.t0,t=>{const o=fvAt(old,t),w=sm(clamp((t-t0)/win,0,1));return [o[0]+(E[0]-q[0])*w,o[1]+(E[1]-q[1])*w];},300/K,false);}catch(e){softErr('fvSplice',e);}}
  return S;}
function fvSpecial(S,g,i,ko){
  const p=ko===1?null:g.plays[i],B=S.ball||[],boot=B.find(b=>b.k==='a'&&b.sp==='boot'),sn=B.find(b=>b.sp==='snap');if(!boot||!sn||S.kret)return S;
  const K=FV_RTK,rs=ms=>ms/K,R=seeded(g.id*8803+i*29+(ko||0)),ts=sn.t1,tk=boot.t0,dir=S.dir,sm=f=>f*f*(3-2*f),key=n=>S.act.find(a=>a.key.slice(1)===n);
  if(key('g0')&&key('f0')){const R2=[2,3,4,5,6].map(j=>key('g'+j)).filter(Boolean);R2.sort(()=>R()-.5);
    R2.slice(0,2).forEach(a=>{(S.mv=S.mv||[]).push({kind:'lift',a,t0:tk-rs(170),t1:tk+rs(230),h:4.6});});return S;}
  if(key('q0')&&key('p0')&&tk-ts>rs(300)&&!(p&&p.m&&p.m.pb)){
    const prot=['p0','p1','p2','p3','p4','pW0','pW1'].map(key).filter(Boolean),rush=[0,1,2,3,4,5].map(j=>key('q'+j)).filter(Boolean),ret=p&&/returned/.test(p.txt||''),rq=key('qR');
    let peel=[];if(ret&&rq){peel=rush.filter(a=>!B.some(b=>b.k==='h'&&b.a===a)).sort((a,b)=>Math.abs(fvAt(b.k,ts)[1]-S.by)-Math.abs(fvAt(a.k,ts)[1]-S.by)).slice(0,2);}
    const used=new Set();
    for(const a of (S.puntRush?[]:rush)){const q0=fvAt(a.k,ts),pr=prot.filter(x=>!used.has(x)).sort((x,y)=>Math.abs(fvAt(x.k,ts)[1]-q0[1])-Math.abs(fvAt(y.k,ts)[1]-q0[1]))[0];if(!pr)continue;used.add(pr);
      const old=a.k.slice(),pold=pr.k.slice(),t0=ts+rs(180),t1=tk+rs(120),win=R()<.5?1:-1;
      const pos=t=>{const o=fvAt(old,t),pp=fvAt(pold,t),f=sm(clamp((t-t0)/rs(320),0,1)),c=[pp[0]+dir*.9+dir*.25*win*sm(clamp((t-t0)/(t1-t0),0,1)),pp[1]];return [o[0]+(c[0]-o[0])*f,o[1]+(c[1]-o[1])*f];};
      try{fvSplice(a,t0,t1,pos,rs(320),false);}catch(e){softErr('fvSplice',e);}}
    if(peel.length){const lq=fvAt(rq.k,tk+rs(900))[1],sg=Math.sign(lq-S.by)||1;
      peel.forEach((a,k)=>{const from=fvAt(a.k,tk+rs(120)),wall=[S.P0+dir*(9+R()*3+k*2.5),lq+sg*(2.2+k*3.4)],t0=tk+rs(120),t1=tk+rs(1500);
        try{fvSplice(a,t0,t1,t=>{const f=sm(clamp((t-t0)/(t1-t0),0,1));return [from[0]+(wall[0]-from[0])*f,from[1]+(wall[1]-from[1])*f];},rs(400),false);}catch(e){softErr('fvSplice',e);}});}
    }
  return S;}
/* the man a team puts back to return kicks: its best returner among the backs, receivers and defensive backs who are healthy */
const fvBestRet=(S,tm)=>{try{const tid=+tm===0?S.g.a:S.g.h;return (fvLineup(tid).ros||roster(tid)).filter(p=>['RB','WR','CB','S'].includes(p.pos)&&!out(p)).sort((a,b)=>av(b,'ret')-av(a,'ret'))[0]||null;}catch(e){return null;}};
/* how a returner's own return skill moves him: a little quicker (or slower) up the field than his speed alone says */
const retMul=pl=>pl?clamp(1+(av(pl,'ret')-70)*.0028,.9,1.12):1;
/* how a kicker's accuracy shows: the spread of where the ball ends up */
const kacF=pl=>pl?clamp(1.35-(av(pl,'kac')-70)*.02,.5,1.6):1;
const isKickFoul=p=>!!(p&&p.type==='note'&&p.pen&&p.pid!=null&&p.pos!=null&&/^Flag: (running into|roughing) the kicker/.test(p.txt||''));
/* the penalized man, in the punt formation, at the moment of the foul: he is on the punter (the flag is thrown at him by the
   existing flag code). Names and one starting spot: nothing else on the field is moved */
function fvKickFoulPose(S,g,i){try{const p=g.plays[i];if(!isKickFoul(p)||!S||!S.act||!S.act.length)return S;
  const pl=fvPl(p.pid),Pn=S.act.find(a=>a.key.slice(1)==='pK');if(!pl||!Pn)return S;
  const q=fvAt(Pn.k,0),rush=S.act.filter(a=>a.tm!==S.ot&&/^q\d$/.test(a.key.slice(1)));if(!rush.length)return S;
  const id=a=>{const x=fvActPl(S,a);return x?x.id:null;};
  const body=rush.find(a=>id(a)===pl.id)||rush.slice().sort((a,b)=>Math.abs(fvAt(a.k,0)[1]-q[1])-Math.abs(fvAt(b.k,0)[1]-q[1]))[0];
  body.pl=pl;delete body.plId;
  body.k=[{t:0,x:q[0]+S.dir*1.0,y:clamp(q[1]+.8,.8,FV_FW-.8),s:1}];
}catch(e){console.warn(e);}return S;}
/* where a man may line up: the positions each defensive slot can hold. Two bodies trade names only if each man is a position the other's slot
   can hold, so a name trade never puts a lineman in the secondary or a corner on the line */
const FV_SLOTOK={dL:['DL'],dB:['LB','S'],dN:['CB','LB','S'],dC:['CB','S'],dS:['S','CB','LB']};
const fvFam=a=>a.key.slice(1).replace(/\d+$/,'');
/* what a body can be: a depth-chart slot holds the positions above; a kicking-unit body holds any cover man (not a quarterback, kicker or
   punter), the lines only their own, the rush linemen, linebackers and defensive backs */
const FV_STSLOT={p:['OL','TE'],f:['OL','TE'],g:['DL','LB','S','CB'],q:['DL','LB','S','CB'],gE:['LB','DL','S'],gS:['S','CB','LB']};
const FV_OFFOK={oW:['WR','TE','RB'],oRB:['RB','WR','TE'],oTE:['TE','WR','RB'],oL:['OL','TE'],oQB:['QB']};
function fvHolds(a,pos,strict){const f=fvFam(a),k=FV_SLOTOK[f]||FV_OFFOK[f];if(k)return k.includes(pos);const u=FV_UNITOF[a.key.slice(1)];if(!u)return false;if(strict){const d=FV_UNIT[u],pf=d.pref[d.end&&d.end.includes(a.key.slice(1))?'fE':f];return !!pf&&pf.includes(pos);}return (FV_STSLOT[f]||['LB','S','CB','TE','WR','RB']).includes(pos);}
function fvSwapOK(S,A,B){if(A===B)return true;const pa=fvActPl(S,A),pb=fvActPl(S,B),fa=FV_SLOTOK[fvFam(A)],fb=FV_SLOTOK[fvFam(B)];
  if(!pa||!pb||!fa||!fb)return false;return fa.includes(pb.pos)&&fb.includes(pa.pos);}
const FV_CVSLOT=['dC0','dC1','dN','dS0','dB0'],FV_OKPOS={CB:['CB','S'],S:['S','CB','LB'],LB:['LB','S']};
/* the man the game put on the target (m.cv) has to be on the field. The game picks him by the target's slot: the first two
   corners cover the first two receivers, the third corner the slot man, the first safety the tight end, the first linebacker the
   back. The field's eleven are built from today's depth chart and the play's fronts (a nickel back may be a lineman's body, a
   safety hurt mid-game is replaced), so he is sometimes not among them. He goes on the body that holds his slot, if that body's
   man can stand in for him (corner/safety, safety/linebacker); otherwise on the same-position body nearest the target; the man
   who was on that body leaves the field. If neither exists the play is left as it is (S.cvFix says which happened). This is a casting rule: it runs on the casting run only (fvCast), and the
   play is then built again with the result, so the man named here is the man whose ratings move the body. */
function fvCvIdentity(S,g,i){try{const p=g.plays[i],m=p&&p.m;if(!m||m.cv==null||m.tg==null||!S||!S.act||!S.act.length)return S;
  const id=a=>{const q=fvActPl(S,a);return q?q.id:null;};
  const on=S.act.find(a=>a.tm!==S.ot&&id(a)===m.cv);
  if(on){/* he is on the field, but the game's slot rule (the safety on the tight end, a corner on the first receiver) can put him far from the man the field has covering the target: where he is more than 3 yards from the catch point at arrival and a defender whose slot can hold him, and whom his slot can hold, is within 3, the two trade bodies (two men on the field, nobody leaves or comes on) */
    const th=(S.ball||[]).find(b=>b.sp==='thr'),E=th&&th.B;if(!E)return S;const dd=(a)=>{const q=fvAt(a.k,th.t1);return Math.hypot(q[0]-E[0],q[1]-E[1]);};
    if(dd(on)<=3)return S;const named=new Set([...Object.values(m).filter(v=>typeof v==='number'),...(p.d||[]).map(e=>e[0])]);
    const c=S.act.filter(a=>a.tm!==S.ot&&a!==on&&dd(a)<=3&&!named.has(id(a))&&fvSwapOK(S,on,a)).sort((x,y)=>dd(x)-dd(y))[0];
    if(c){const pa=fvActPl(S,on),pc=fvActPl(S,c);on.pl=pc;c.pl=pa;delete on.plId;delete c.plId;S.cvFix='geo';}else S.cvFar=+dd(on).toFixed(1);
    return S;}
  const cvp=fvPl(m.cv);if(!cvp){S.cvFix='noplayer';return S;}
  const named=new Set([...Object.values(m).filter(v=>typeof v==='number'),...(p.d||[]).map(e=>e[0])].filter(v=>v!==m.cv)),ok=FV_OKPOS[cvp.pos]||[cvp.pos];
  const tb=S.act.find(a=>a.tm===S.ot&&id(a)===m.tg),ti=tb?['oW0','oW1','oW2','oTE','oRB'].indexOf(tb.key.slice(1)):-1;
  const fit=a=>{if(!a||a.tm===S.ot)return false;const q=fvActPl(S,a);return q&&!named.has(q.id)&&ok.includes(q.pos);};
  let body=ti>=0?S.act.find(a=>a.tm!==S.ot&&a.key.slice(1)===FV_CVSLOT[ti]):null,how='slot';
  if(!fit(body)){how='pos';const th=(S.ball||[]).find(b=>b.sp==='thr'),E=th&&th.B;
    const c=S.act.filter(a=>a.tm!==S.ot&&fit(a)&&(fvActPl(S,a)||{}).pos===cvp.pos&&!/^dL/.test(a.key.slice(1)));
    if(E&&th)c.sort((x,y)=>Math.hypot(...[0,1].map(j=>fvAt(x.k,th.t0)[j]-E[j]))-Math.hypot(...[0,1].map(j=>fvAt(y.k,th.t0)[j]-E[j])));body=c[0]||null;}
  if(!body){S.cvFix='none';return S;}
  body.pl=cvp;delete body.plId;S.cvFix=how;
}catch(e){console.warn(e);}return S;}
/* the man the game credits with the tackle (the play's 'tk' entries) has to be the body that makes it. Where he is not among
   the field's bodies (a kicking-unit man, a bench player, a man the nickel front replaced) he takes the name of the body that
   makes the hit on his side, the latest hits first, if that body's man is not himself named in the play and the body's slot can hold his
   position (FV_SLOTOK). With no hit on his side (a man who forces a receiver out of bounds) he takes the body of his own kind nearest
   where the runner ends, if within 9 yards (S.tkNear); otherwise he stays off the field and is counted (S.tkMiss, distance in S.tkFar).
   A casting rule (casting run only). S.tkFix counts what was changed. */
function fvTkIdentity(S,g,i){try{const p=g.plays[i];if(!p||!p.d||!S||!S.act||!S.act.length)return S;
  const id=a=>{const q=fvActPl(S,a);return q?q.id:null;},tks=[...new Set(p.d.filter(e=>e[1]==='tk').map(e=>e[0]))];if(!tks.length)return S;
  const named=new Set([...Object.values(p.m||{}).filter(v=>typeof v==='number'),...p.d.map(e=>e[0])]);
  const hits=(S.fx||[]).filter(f=>f.a).slice().sort((x,y)=>y.t-x.t).map(f=>f.a);let k=0;
  for(const tid of tks){if(S.act.some(a=>id(a)===tid))continue;const pl=fvPl(tid);if(!pl||pl.tid==null)continue;
    const dcs=g.dc?[g.dc[S.g.a],g.dc[S.g.h]].map(d=>d?JSON.stringify(d):''):null,inD=k=>dcs&&new RegExp('[\\[,:]'+tid+'[\\],]').test(dcs[k]);
    const side=inD(0)?0:inD(1)?1:pl.tid===S.g.a?0:pl.tid===S.g.h?1:-1;if(side<0)continue;
    const holds=a=>fvHolds(a,pl.pos);let body=hits.find(a=>+a.tm===side&&!named.has(id(a))&&fvHolds(a,pl.pos,true))||hits.find(a=>+a.tm===side&&!named.has(id(a))&&holds(a));   /* (a kicking-unit body of his own kind first) */
    if(!body){/* no hit on his side (a man who forces a receiver out of bounds touches him without a tackle scene): the man of his own kind nearest where the runner ends */
      const lh=(S.ball||[]).filter(b=>b.k==='h'&&b.a).pop(),T1=Math.max(0,S.dur-1),end=lh?fvAt(lh.a.k,T1):null;
      if(end){const c=S.act.filter(a=>+a.tm===side&&!named.has(id(a))&&holds(a)).map(a=>({a,d:Math.hypot(fvAt(a.k,T1)[0]-end[0],fvAt(a.k,T1)[1]-end[1])})).sort((x,y)=>x.d-y.d)[0];
        if(c){body=c.a;S.tkNear=(S.tkNear||0)+1;}else (S.tkFar=S.tkFar||{})[tid]=null;}}
    if(!body){(S.tkMiss=S.tkMiss||[]).push(tid);continue;}
    body.pl=pl;delete body.plId;const hi=hits.indexOf(body);if(hi>=0)hits.splice(hi,1);k++;}
  if(k)S.tkFix=k;
}catch(e){console.warn(e);}return S;}
