/* Balance check: plays one league for many seasons through the same calls the menus make and saves per-season numbers
   (team stats, ratings by position, every player's rating and age, every trade, every GM change).
   usage: node tests/balance/simulate.js index.html SEED SEASONS out.json   then   python3 tests/balance/report.py out1.json out2.json ... */
const {loadGame}=require('../lib/vmgame.js');
const [file,seed,ns,out]=[process.argv[2],+process.argv[3]||1,+process.argv[4]||20,process.argv[5]||'balance.json'];
const c=loadGame(file,seed),E=c.E;E('generateLeague()');E('G.user=0');if(process.env.SET)E(process.env.SET);   /* SET='PZ0=.12' tries a tuning value without rebuilding */
E(`globalThis.__TR=[];{const _ex=execTrade;execTrade=function(a,b,ga,gb){let rec=null;try{const pm=id=>G.players.find(p=>p.id===id),pk=id=>G.picks.find(p=>p.id===id);
 const side=g=>({pl:(g.pl||[]).map(pm).filter(Boolean),pk:(g.pk||[]).map(pk).filter(Boolean)});const A=side(ga),B=side(gb);
 const tv=S=>S.pl.reduce((t,p)=>t+tradeValueTrue(p),0)+S.pk.reduce((t,k)=>t+pickValue(k,null),0);
 const pv=S=>S.pl.reduce((t,p)=>t+tradeValue(p),0)+S.pk.reduce((t,k)=>t+pickValue(k,null),0);
 rec={y:G.year,ph:G.phase,a,b,user:a===G.user||b===G.user,tvA:tv(A),tvB:tv(B),pvA:pv(A),pvB:pv(B),plA:A.pl.map(p=>[p.id,p.ovr,p.age,p.pos]),plB:B.pl.map(p=>[p.id,p.ovr,p.age,p.pos]),pkA:A.pk.length,pkB:B.pk.length};}catch(e){}
 const r=_ex.apply(this,arguments);if(rec)__TR.push(rec);return r;};}`);
E(`globalThis.__GM=[];{const _c=gmCarousel;gmCarousel=function(){const before=G.teams.map(t=>{const g=gmOf(t.id);return g?g.id:null;});
 const r=_c.apply(this,arguments);G.teams.forEach((t,i)=>{const g=gmOf(t.id);if(before[i]!=null&&(!g||g.id!==before[i])){const o=G.gms.find(x=>x.id===before[i]);__GM.push({y:G.year,tid:t.id,user:t.id===G.user,why:o&&o.ret?'ret':(o&&o.firedY===G.year?'fired':'other'),ten:o&&o.y0!=null?G.year-o.y0:null});}});return r;};}`);
const S=[],step=(n,code)=>{try{E(code);}catch(e){console.error(n,String(e&&e.stack||e).split('\n').slice(0,3).join(' | '));}};
const t0=Date.now();
for(let s=0;s<ns;s++){
  step('regular',`{let n=0;while(G.phase==='regular'&&n++<60){if(playWeek()===false){aiManage(G.user);fillReq(G.user);}}}`);
  const rec=JSON.parse(E(`JSON.stringify((()=>{
    const games=G.sched.flat().filter(g=>g&&g.box),K=['att','cmp','pY','pT','pI','car','rY','rT','sk','sa','dI','fg','fga','xpm','xpa','fum','fuL','tk'],tot={};K.forEach(k=>tot[k]=0);let pts=0,tg=0,fd=0;
    games.forEach(g=>{pts+=(g.hs||0)+(g.as||0);tg+=2;g.box.forEach(([id,sd,o])=>K.forEach(k=>tot[k]+=o[k]||0));if(g.tt)[0,1].forEach(i=>fd+=(g.tt[i]&&g.tt[i].fd)||0);});
    const rost=G.players.filter(p=>p.tid!=null&&!p.ret),byPos={},stPos={};
    POS_ORDER.forEach(pos=>{const a=rost.filter(p=>p.pos===pos);byPos[pos]=a.length?a.reduce((x,p)=>x+p.ovr,0)/a.length:0;});
    const st={};G.teams.forEach(t=>{const s1=teamRatings(t.id).st1;POS_ORDER.forEach(pos=>{(st[pos]=st[pos]||[]).push(...s1[pos].map(p=>p.ovr));});});
    POS_ORDER.forEach(pos=>{stPos[pos]=st[pos].reduce((a,b)=>a+b,0)/st[pos].length;});
    const tov=G.teams.map(t=>teamRatings(t.id).ovr),m=tov.reduce((a,b)=>a+b,0)/tov.length,sd=Math.sqrt(tov.reduce((a,b)=>a+(b-m)*(b-m),0)/tov.length);
    const wp=G.teams.map(t=>t.w/Math.max(1,t.w+t.l));
    const snap=G.players.filter(p=>!p.ret).map(p=>[p.id,p.ovr,p.age,p.pos,p.pot,p.org&&p.org.t==='d'?[p.org.y,p.org.rd,p.org.pk]:null,p.tid!=null?1:0]);
    return {year:G.year,teams:G.teams.length,weeks:G.sched.length,ng:games.length,tg,pts,fd,tot,allOvr:rost.reduce((a,p)=>a+p.ovr,0)/rost.length,n90:rost.filter(p=>p.ovr>=90).length,n80:rost.filter(p=>p.ovr>=80).length,nRost:rost.length,byPos,stPos,teamOvr:m,teamSd:sd,
      wins:G.teams.map(t=>t.w),gmT:G.teams.map(t=>{const g=gmOf(t.id);return g?g.id:null;}),snap};})())`));
  step('playoffs',`{let n=0;while(G.phase==='playoffs'&&n++<12){if(awardsPending())finishAwards();if(poBlocked())fillReq(G.user);playRound();}}`);
  step('offseason',`startOffseason();`);
  step('resign',`if(G.user>=0)roster(G.user).filter(p=>p.yrs<=0).forEach(p=>toFA(p));afterResign();`);
  step('fa',`if(G.phase==='fa'){if(G.fae&&G.fae.stage==='offer')resolveFA();goToDraft();}`);
  step('draft',`autoDraftAll();`);
  step('kickoff',`if(G.phase==='final'){aiManage(G.user,true);fillReq(G.user);kickoff();}`);
  S.push(rec);
  const ph=E('G.phase');if(ph!=='regular'){console.error('season',s,'ended in',ph);break;}
}
const tr=JSON.parse(E('JSON.stringify(__TR)')),gm=JSON.parse(E('JSON.stringify(__GM)'));
require('fs').writeFileSync(out,JSON.stringify({seed,S,tr,gm}));
console.error('wrote',out);
