/* GM career balance check: plays one league for many seasons with your team run by an auto-GM, and saves what the report needs.
   The auto-GM manages your team exactly the way a computer GM would, with the front-office edges your skill points buy (an area at
   level L acts like a computer GM rated 70+2L in that area) and none of the rest, so it measures what the points are worth, not how
   well a script plays the menus. Your contract, reputation and job offers run through the real code: when offers come, the auto-GM
   stays if its own team wants it, or else takes the offer with the most points; with none, it sits out the season.
   usage: STRAT=none|typical|max|full node tests/balance/career.js index.html SEED SEASONS out.json
     none: never spends; typical: spends what it earns across all five areas; max: spends everything at once on two areas
     (Development, then Draft); full: starts with the whole lifetime cap already spent (an upper bound, not reachable in play) */
const {loadGame}=require('../lib/vmgame.js');
const [file,seed,ns,out]=[process.argv[2],+process.argv[3]||1,+process.argv[4]||20,process.argv[5]||'career.json'];
const strat=process.env.STRAT||'none';
const c=loadGame(file,seed),E=c.E;
E('generateLeague()');E('G.user=0;hireUserGM(0);globalThis.__U=0;');
const has=E("typeof usk==='function'");
/* your GM's edges as a computer GM's: general quality neutral, area skills from your levels (none on a build without skill points) */
E(`{const _gq=gq,_gs=gsk,_od=orgDq,uf=tid=>{const g=gmOf(tid);return !!(g&&g.user);};
  gq=tid=>uf(tid)?0:_gq(tid);
  gsk=(tid,k)=>uf(tid)?(${has}&&k!=='rb'?usk(k):0):_gs(tid,k);
  orgDq=(tid,cc)=>uf(tid)&&!${has}?0:_od(tid,cc);}`);
/* typical: one level at a time, round the five areas, whenever points allow; max/full: everything into Development, then Draft */
const spend=()=>{if(!has)return;E(`(()=>{const g=userGM();if(!g||g.tid==null)return;
  const order=${JSON.stringify(strat==='typical'?['dr','fa','cap','tr','dev']:['dev','dr','tr','fa','cap'])},rr=${strat==='typical'};
  for(let guard=0;guard<80;guard++){let did=false;
    for(const k of order){if(skBuy(g,k)){did=true;if(rr)continue;break;}}
    if(!did)break;}})()`);};
if(has&&strat==='full')E(`(()=>{const g=userGM(),S=skState(g);S.bank.push({y:G.year,n:SKX.cap});})()`);   /* the whole cap at once */
if(strat!=='none')spend();
const S=[],errs=[],step=(n,code)=>{try{return E(code);}catch(e){errs.push(n+': '+String(e&&e.stack||e).split('\n').slice(0,3).join(' | '));}};
for(let s=0;s<ns;s++){
  step('ghost','G.user=-1');
  step('regular',`{let n=0;while(G.phase==='regular'&&n++<60)playWeek();}`);
  step('playoffs',`{let n=0;while(G.phase==='playoffs'&&n++<12){if(awardsPending())finishAwards();playRound();}}`);
  const rec=JSON.parse(step('rec',`JSON.stringify((()=>{const tov=G.teams.map(t=>teamRatings(t.id).ovr),m=tov.reduce((a,b)=>a+b,0)/tov.length;
    return {y:G.year,u:__U,tov,sd:Math.sqrt(tov.reduce((a,b)=>a+(b-m)*(b-m),0)/tov.length),w:G.teams.map(t=>t.w),l:G.teams.map(t=>t.l),
      seed:G.teams.map(t=>G.po?Math.max(0,G.po.seeds[t.conf].indexOf(t.id)+1):0),champ:G.champ,ru:G.runnerUp,
      gmO:G.teams.map(t=>{const g=gmOf(t.id);return g&&!g.user?g.ovr:null;}),gmId:G.teams.map(t=>{const g=gmOf(t.id);return g?g.id:null;})};})())`)||'{}');
  step('user on',`G.user=__U`);
  step('offseason',`startOffseason();`);
  rec.repAfter=step('rep',`(()=>{const g=userGM();return g?(g.rep??null):null;})()`);
  rec.ovrAfter=step('ovr',`(()=>{const g=userGM();return g?g.ovr:null;})()`);
  /* job offers: stay if your own team wants you; otherwise the offer with the most skill points, then the stronger roster */
  rec.job=step('jobs',`(()=>{if(G.jobs&&G.jobs.offers.length){const sm=strengthMap(),o=G.jobs.offers.find(x=>x.kind==='stay')||G.jobs.offers.slice().sort((a,b)=>((b.pts||0)-(a.pts||0))||((sm[b.tid]??.5)-(sm[a.tid]??.5)))[0];const k=o.kind;jobsSign(o.tid);return k;}
    if(G.away){const A=G.away;if((A.hold||[]).length){const t=A.hold[0];if(awayTake(t))return 'away-take';}return 'away';}return '';})()`);
  step('who',`globalThis.__U=G.user`);
  rec.uAfter=E('__U');
  rec.sk=has?JSON.parse(step('sk',`JSON.stringify((()=>{const g=userGM();if(!g)return null;const S=skState(g);return {lv:S.lv,sp:S.sp,un:skUnspent(g)};})())`)||'null'):null;
  rec.ctr=JSON.parse(step('ctr',`JSON.stringify((()=>{const g=userGM();return g&&g.ctr?g.ctr:null;})())`)||'null');
  if(strat!=='none')spend();
  step('ghost2','G.user=-1');
  step('resign',`afterResign();`);
  step('fa',`if(G.phase==='fa'){if(G.fae&&G.fae.stage==='offer')resolveFA();goToDraft();}`);
  step('draft',`autoDraftAll();`);
  step('kickoff',`if(G.phase==='final')kickoff();`);
  S.push(rec);
  const ph=E('G.phase');if(ph!=='regular'){errs.push('season '+s+' ended in '+ph);break;}
}
const gms=JSON.parse(E(`JSON.stringify(G.gms.map(g=>({id:g.id,user:!!g.user,yrs:g.yrs,repH:g.repH||null})))`));
require('fs').writeFileSync(out,JSON.stringify({seed,strat,S,gms,errs}));
console.error('wrote',out,errs.length?'errors: '+errs.slice(0,5).join(' || '):'');
