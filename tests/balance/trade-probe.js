/* Can the computer be fleeced? After two seasons, for each of the 25 best players on other teams, finds the cheapest package of up to
   three of your players the other team would accept, and prints what it costs in real value (above 1 means you overpay).
   usage: node tests/balance/trade-probe.js index.html SEED */
const {loadGame,playSeasons}=require('../lib/vmgame.js');
const file=process.argv[2],seed=+process.argv[3]||1;
const c=loadGame(file,seed),E=c.E;E('generateLeague()');E('G.user=0');
playSeasons(c,2);
E(`{let n=0;while(G.phase==='regular'&&n++<4){if(playWeek()===false){aiManage(G.user);fillReq(G.user);}}}`);
const out=E(`JSON.stringify((()=>{UI.trade=UI.trade||{};const res=[];
 const mine=roster(G.user).filter(p=>!tradedNow(p)&&p.yrs>0).sort((a,b)=>tradeValueTrue(b)-tradeValueTrue(a));
 const stars=G.players.filter(p=>p.tid!=null&&p.tid!==G.user&&p.ovr>=82&&p.yrs>0&&!tradedNow(p)).sort((a,b)=>b.ovr-a.ovr).slice(0,25);
 const tv=L=>L.reduce((s,p)=>s+tradeValueTrue(p),0);
 stars.forEach(s=>{let best=null;
   const pool=mine.slice(0,22);
   for(let i=0;i<pool.length;i++)for(let j=i;j<pool.length;j++)for(let k=j;k<pool.length;k++){const set=[...new Set([pool[i],pool[j],pool[k]])];
     UI.trade={tid:s.tid,mine:set.map(p=>p.id),theirs:[s.id],mineP:[],theirsP:[]};const r=evalTrade();
     if(r&&r.ok){const g=tv(set);if(!best||g<best.g)best={g,n:set.length,ov:set.map(p=>p.ovr+'/'+p.age+p.pos)};}}
   res.push({s:s.ovr+'/'+s.age+s.pos,sv:Math.round(tradeValueTrue(s)),best:best?{g:Math.round(best.g),n:best.n,ov:best.ov}:null});});
 return res;})())`);
const r=JSON.parse(out);let acc=0,ratios=[];
r.forEach(x=>{if(x.best){acc++;ratios.push(x.best.g/x.sv);}console.log(x.s,x.sv,x.best?`gave ${x.best.g} (${(x.best.g/x.sv).toFixed(2)}) ${x.best.ov.join(' ')}`:'no package of 3 accepted');});
ratios.sort((a,b)=>a-b);console.log('accepted',acc,'of',r.length,'median ratio given/received',ratios[Math.floor(ratios.length/2)]);
