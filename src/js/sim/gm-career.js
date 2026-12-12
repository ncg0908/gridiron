/* ===================== your GM career: skill points, reputation, contracts =====================
   Skill points are what you can do; reputation is how the league sees you.
   - Skill points buy front-office edges in five areas. Each area starts at 70 and gains 2 a level, up to 90. An area at level L gives your
     team exactly the edge a computer GM rated 70+2L in that area has (90 = the best computer GMs' 1.0), never more.
   - Points come only from your contract, once each offseason. Unspent points expire after three seasons, and the lifetime cap on points
     spent lets you max about two areas, not all five. One free respec per career.
   - Reputation (0-100, 50 = neutral) replaces your old GM rating. It moves each season with your results against what the roster was
     expected to do, and drifts back toward 50, so it reflects recent form. It decides who offers you a contract, and on what terms. */
const SKX={base:70,step:2,max:10,cost:[1,1,2,2,3,3,4,4,5,5],devF:1.5,cap:60,keep:3};
const SK_AREAS=[['dev','Development'],['dr','Draft'],['tr','Trades'],['fa','Free agency'],['cap','Cap']];
function skState(g){if(!g.sk)g.sk={lv:{dev:0,dr:0,tr:0,fa:0,cap:0},bank:[],sp:0,rs:0,earn:0};return g.sk;}
/* the next level's price; Development costs half again as much */
const skCost=(k,lv)=>lv>=SKX.max?null:k==='dev'?Math.round(SKX.cost[lv]*SKX.devF):SKX.cost[lv];
const skUnspent=g=>skState(g).bank.reduce((a,b)=>a+b.n,0);
/* points that vanish at the next offseason if they are not spent: earned three seasons back */
const skExpiring=g=>skState(g).bank.filter(b=>b.y<=ctrNow()-SKX.keep+1).reduce((a,b)=>a+b.n,0);
const skRating=(g,k)=>SKX.base+SKX.step*(skState(g).lv[k]||0);
/* your skill in an area as a computer GM's (gsk): 0 at 70, 1 at 90 */
function usk(k){const g=userGM();if(!g||!g.sk)return 0;return (g.sk.lv[k]||0)*SKX.step/20;}
function skCanBuy(g,k){const S=skState(g),c=skCost(k,S.lv[k]||0);
  if(c==null)return {ok:false,why:'max'};if(S.sp+c>SKX.cap)return {ok:false,why:'cap',c};if(skUnspent(g)<c)return {ok:false,why:'pts',c};return {ok:true,c};}
function skBuy(g,k){const q=skCanBuy(g,k);if(!q.ok)return false;const S=skState(g);let n=q.c;
  S.bank.sort((a,b)=>a.y-b.y);for(const b of S.bank){const t=Math.min(n,b.n);b.n-=t;n-=t;if(!n)break;}   /* the oldest points go first */
  S.bank=S.bank.filter(b=>b.n>0);S.lv[k]=(S.lv[k]||0)+1;S.sp+=q.c;return true;}
/* one free respec: every point spent comes back, fresh, and every area returns to 70 */
function skRespec(g){const S=skState(g);if(S.rs||!S.sp)return false;S.bank.push({y:ctrNow(),n:S.sp});SK_AREAS.forEach(([k])=>S.lv[k]=0);S.sp=0;S.rs=1;return true;}
/* each offseason: old points expire, then the contract pays this season's points. A season sitting out keeps what you had
   (nothing expires) and earns nothing. */
function skYear(){const g=userGM();if(!g)return;const S=skState(g);
  if(g.tid==null||G.user<0){S.bank.forEach(b=>b.y++);return;}
  const cut=ctrNow()-SKX.keep,gone=S.bank.filter(b=>b.y<=cut).reduce((a,b)=>a+b.n,0);
  if(gone){S.bank=S.bank.filter(b=>b.y>cut);addNews(`${plz(gone,'unspent skill point')} expired.`);}
  skPay(g);}
function skPay(g){const c=g.ctr,s=ctrNow();if(!c||!c.pts||g.tid==null||g.tid!==G.user)return;if((c.paid||0)>=s||s<c.s||s>ctrEnd(c))return;
  const S=skState(g);S.bank.push({y:s,n:c.pts});S.earn+=c.pts;c.paid=s;addNews(`Your contract paid ${plz(c.pts,'skill point')} for the ${s} season.`);}
/* skill points a team offers each season: more for a respected GM, more from a team that needs rebuilding, fewer from a contender */
const SKP={b0:.8,b1:.035,need:3,hi:6};
function ptsFor(rep,tid){const need=1-((strengthMap()[tid])??.5);return clamp(Math.round(SKP.b0+rep*SKP.b1+(need-.5)*SKP.need),1,SKP.hi);}
/* what each area does, in plain words, at a level */
function skEffect(k,lv){const s=lv*SKX.step/20,p=x=>Math.round(x*100);
  if(!lv)return {dev:'Your players develop at the league-average rate.',dr:'Your scouts see what everyone else sees.',tr:'Other GMs want about 5% extra value from you.',fa:'Free agents judge your offers on money and fit alone.',cap:'Your players ask full price to re-sign.'}[k];
  return {dev:`Your players develop like an organization rated ${SKX.base+lv*SKX.step} (league average is 70).`,
    dr:`Scouting estimates ${p(s)}% closer to the truth; flags about ${p(clamp(.12+.65*s,.02,.8))}% of hidden gems.`,
    tr:`Other GMs want ${(5-5*s).toFixed(1).replace(/\.0$/,'')}% extra value from you.`,
    fa:`Free agents rate your offers ${(5*s).toFixed(1).replace(/\.0$/,'')}% higher.`,
    cap:`Re-signings and extensions cost up to ${(10*s).toFixed(0)}% less.`}[k];}

/* ---------------- reputation ---------------- */
/* the two scales: your reputation (0-100, 50 neutral) against a computer GM's overall (55..92 for you before; 70 = average). Anything that
   compares you with computer GMs goes through these. */
const repToOvr=r=>Math.round(r<=50?55+r*.3:70+(r-50)*.44);
const ovrToRep=o=>clamp(Math.round(o<=70?(o-55)/.3:50+(o-70)/.44),0,100);
const REP={drift:.15,max:10,k:2.3,po:1.5,div:1.5,cf:2.5,gb:3.5,bad:3,badP:3};
function repOf(g){if(!g)return 50;if(g.rep==null)g.rep=ovrToRep(g.ovr??70);return g.rep;}
const repCls=r=>r>=80?'q1':r>=62?'q2':r>=45?'q3':r>=30?'q5':'q6';
const repWord=r=>r>=85?'Elite':r>=70?'Respected':r>=55?'Solid':r>=45?'Neutral':r>=30?'Doubted':'Damaged';
/* the season's verdict: results against the roster's expectations, then the postseason, then the drift back toward 50 */
function repSeason(g,y,t){const old=repOf(g),gp=y.w+y.l||1,exW=(y.ex??.5)*gp,dw=y.w-exW,why=[];
  let d=dw*REP.k;
  why.push(`${plz(y.w,'win')} with a roster expected to win ${Math.round(exW)}`);
  if(y.seed&&y.seed<=4){d+=REP.div;why.push('won the division');}else if(y.seed)why.push('made the playoffs');
  if(y.pw){d+=REP.po*y.pw;why.push(`${plz(y.pw,'playoff win')}`);}
  if(y.gb){d+=REP.gb+REP.cf;why.push(`won the ${CUP}`);}else if(y.cf){d+=REP.cf;why.push('won the conference');}
  if(dw<=-REP.bad){d-=REP.badP;why.push('far below what the roster should have done');}
  d=clamp(d,-REP.max,REP.max);
  const dr=-(old-50)*REP.drift;if(Math.abs(dr)>=1)why.push(dr<0?'early success fades a little each year':'old doubts fade a little each year');
  const nv=clamp(Math.round(old+d+dr),0,100);return {v:nv,d:nv-old,why};}
/* a season out of work: no results to judge, only the drift back toward 50 */
function repIdle(g){const old=repOf(g),nv=clamp(Math.round(old-(old-50)*REP.drift),0,100);return {v:nv,d:nv-old,why:['sat out the season']};}
function repApply(g,y,r){g.rep=r.v;g.ovr=repToOvr(r.v);(g.repH=g.repH||[]).push({y,v:r.v,d:r.d,why:r.why});if(g.repH.length>40)g.repH.shift();
  const s=r.d>0?'+'+r.d:r.d<0?'−'+(-r.d):'±0',w=r.why.slice(0,3);
  addNews(`Reputation ${s}: ${w.join(', ')}.`);G.repNote={y,v:r.v,d:r.d,why:r.why};}
/* AI value demand on you, from reputation: +8% at 0, even at 50, -5% at 100 */
const repTradeF=r=>r<=50?1+.08*(50-r)/50:1-.05*(r-50)/50;

/* ---------------- contracts for every GM ----------------
   No GM is fired while under contract. When a contract ends, the team decides: renew (on terms that follow how secure the GM's job is)
   or move on. Computer GMs are judged by the same job-security score that used to decide firings. */
const GCX={y0:2,y1:4};
function gmCtrInit(g){if(g.ctr||g.user||g.tid==null)return g.ctr;const cur=['regular','playoffs'].includes(G.phase)?G.year:ctrNow(),ten=Math.max(1,cur-(g.y0??cur)+1);
  const r=seeded(g.id*29+7)(),L=GCX.y0+Math.floor(r*(GCX.y1-GCX.y0+1));g.ctr={s:g.y0??cur,yrs:Math.max(L,Math.ceil(ten/L)*L)};return g.ctr;}
function gmHireCtr(g,rk){g.ctr={s:G.year,yrs:rk?ri(GCX.y0+1,GCX.y1):ri(GCX.y0,GCX.y1)};delete g.renY;delete g.renS;}
/* the chance a team lets a GM go when his contract ends, by job security */
const GCD=[[30,.95],[40,.8],[50,.55],[58,.3],[66,.12]];
function declineP(s){if(s==null)return 0;for(const [lim,p] of GCD)if(s<lim)return p;return .03;}
function renewYrs(s){return s>=75?ri(4,5):s>=55?ri(3,4):ri(2,3);}
/* your own team's verdict when your contract ends: a low reputation can mean no offer */
function stayDeclineP(rep){return rep<30?.95:rep<38?.75:rep<45?.4:rep<50?.12:0;}
/* roster outlook for an offer, in a few words */
function rosterOutlook(tid){const N=G.teams.length,o=x=>teamRatings(x).ovr,rk=1+G.teams.filter(x=>o(x.id)>o(tid)).length,
  yng=roster(tid).filter(p=>p.age<=25&&p.pos!=='K'&&p.pos!=='P'&&(p.ovr>=74||scout(p).mid>=80)).length;
  return rk<=Math.round(N*.2)?{w:'Contender',c:'q1',rk}:rk<=Math.round(N*.45)?{w:yng>=3?'Rising':'Playoff hopeful',c:'q2',rk}:rk<=Math.round(N*.7)?{w:yng>=3?'Rising':'Middle of the pack',c:'q3',rk}:{w:yng>=3?'Young rebuild':'Full rebuild',c:'q5',rk};}
/* old saves: no points, the old GM rating mapped onto reputation, and a contract built from the current tenure */
function careerMigrate(){if(!G.gms)return;G.gms.forEach(g=>{if(g.ret)return;
  if(g.user){repOf(g);skState(g);if(g.tid!=null&&g.tid===G.user){const c=userCtr();if(c){if(c.pts==null){c.pts=ptsFor(g.rep,g.tid);c.paid=ctrNow();}delete c.gy;skPay(g);}}}
  else if(g.tid!=null)gmCtrInit(g);});}
