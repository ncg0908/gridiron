/* ===================== scorigami ===================== */
function scorLabel(g,playoff){if(g.neutral)return CUP;if(playoff&&G.po){const i=G.po.rounds.findIndex(r=>r.includes(g));return i>=0?RNAMES[i].replace(' round','').replace('Conference championships','Conf. final'):'Playoffs';}return `Week ${G.week+1}`;}
function scorOrd(y,lab){const m=/Week (\d+)/.exec(lab||'');const r=m?+m[1]:lab===CUP?40:/Conf/.test(lab)?39:/Divisional/.test(lab)?38:/Wild/.test(lab)?37:/Playoff/.test(lab)?37:30;return y*100+r;}
function scorFix(){if(G.scorSeqOK)return;const S=G.scor||{},ks=Object.keys(S).filter(k=>S[k].f==null);
  if(ks.length){const base=Object.values(S).reduce((m,e)=>Math.max(m,e.f||0),0);ks.map(k=>{const f=S[k].L[S[k].L.length-1];return {k,o:f?scorOrd(f[0],f[1])*1e6+(f[5]||0):0};}).sort((a,b)=>a.o-b.o).forEach((x,i)=>{S[x.k].f=base+i+1;});
    G.scorSeq=Math.max(G.scorSeq||0,base+ks.length);}
  G.scorSeqOK=1;}
function scorRecord(g,playoff){
  G.scor=G.scor||{};if(G.scorY==null)G.scorY=G.year;const hi=Math.max(g.as,g.hs),lo=Math.min(g.as,g.hs),k=hi+'-'+lo;
  let e=G.scor[k];if(!e){scorFix();e=G.scor[k]={n:0,L:[],f:(G.scorSeq=(G.scorSeq||0)+1)};}g.sgm=e.n===0;e.n++;
  e.L.unshift([G.year,scorLabel(g,playoff),g.w,g.l,g.ot?1:0,g.id]);if(e.L.length>30)e.L.length=30;
}
function scorTab(){
  const S=G.scor||{},keys=Object.keys(S);
  if(!keys.length)return `<div class="card"><p class="muted" style="margin:0">Every final score in league history lands on this chart. Play some games to start filling it in.</p></div>`;
  let maxW=0,maxN=1,total=0;keys.forEach(k=>{const [w]=k.split('-').map(Number);maxW=Math.max(maxW,w);maxN=Math.max(maxN,S[k].n);total+=S[k].n;});
  const W=Math.max(maxW,35),col=n=>{const t=Math.log(n)/Math.log(Math.max(2,maxN));return `hsl(${Math.round(4+t*126)} ${Math.round(62-t*12)}% ${Math.round(46-t*10)}%)`;};
  scorFix();const recent=keys.map(k=>({k,f:S[k].f||0})).sort((a,b)=>b.f-a.f)[0];
  /* one strip per winning score: the empty squares are painted by the strip's background, so only scores that happened are elements,
     and strips scrolled out of view skip layout entirely */
  let head=`<div class="sg-r sg-hr"><div class="sg-c sg-corner">W\\L</div>`;for(let l=0;l<=W;l++)head+=`<div class="sg-c sg-h">${l}</div>`;head+='</div>';
  let rows='';for(let w=0;w<=W;w++){let r=`<div class="sg-r" style="background:linear-gradient(90deg,#262A30 ${(w+2)*30}px,#15191E 0)"><div class="sg-c sg-rh">${w}</div>`;
    for(let l=0;l<=w;l++){const e=S[w+'-'+l];if(e)r+=`<button class="sg-c sg-y" style="left:${(l+1)*30}px;background:${col(e.n)}" data-act="scor" data-k="${w}-${l}">${e.n}</button>`;}
    rows+=r+'</div>';}
  const uniq=keys.length;
  return `<div class="card sg-card">
    <div class="kv kv-tight" style="margin-bottom:10px"><div><span>Unique</span><b>${uniq}</b></div><div><span>Games</span><b>${total.toLocaleString()}</b></div><div><span>Newest</span><b style="font-size:16px">${recent?recent.k.replace('-','–'):'—'}</b>${recent?(()=>{const f=S[recent.k].L[S[recent.k].L.length-1];return f?`<small style="display:block;font-size:10.5px;color:var(--muted)">${f[0]} · ${f[1]}</small>`:'';})():''}</div></div>
    <div class="sg-scale"><span>Rare</span><i style="background:linear-gradient(90deg,${[0,.25,.5,.75,1].map(t=>col(Math.max(1,Math.round(Math.exp(t*Math.log(Math.max(2,maxN))))))).join(',')})"></i><span>Common</span></div>
    <div class="sg-wrap"><div class="sg-grid" style="--gw:${(W+2)*30}px">${head}${rows}</div></div>
    <p class="muted" style="font-size:12px;margin:8px 0 0">Rows are the winning score, columns the losing score. Tap a score to see every game that ended that way.</p></div>`;
}
function scorSheet(s){
  const e=(G.scor||{})[s.k];if(!e)return '';const [w,l]=s.k.split('-'),live=new Set(allGames().map(g=>g.id));
  return `<div class="eyebrow">Scorigami</div><h2 style="margin-top:4px">${w}–${l}</h2><div class="muted" style="font-size:14px">Happened ${e.n} time${e.n===1?'':'s'}${e.n>e.L.length?` · showing the latest ${e.L.length}`:''}</div>
    <div class="list">${e.L.map(([y,lab,wt,lt,ot,gid])=>{const can=live.has(gid);return `<${can?'button':'div'} class="sg-g" ${can?`data-act="game" data-v="${gid}"`:''}><span class="sg-gy">${y}<small>${lab}</small></span>${badge(T(wt),'sm')}<span class="sg-gt"><b>${cn(T(wt))}</b> def. ${cn(T(lt))}${ot?' <span class="muted">(OT)</span>':''}</span></${can?'button':'div'}>`;}).join('')}</div>`;
}
function scorStory(g){
  const r=seeded(g.id*23+7),W=T(g.w),L=T(g.l),hi=Math.max(g.as,g.hs),lo=Math.min(g.as,g.hs),S=G.scor||{},n=Object.keys(S).length,yrs=G.year-(G.scorY||G.recStart)+1;
  const tot=Object.values(S).reduce((a,e)=>a+e.n,0),cnt=k=>(S[k]&&S[k].n)||0,nb=[[hi,lo-1],[hi,lo+1],[hi-1,lo],[hi+1,lo]].filter(([a,b])=>b>=0&&a>b&&cnt(a+'-'+b)).sort((x,y)=>cnt(y[0]+'-'+y[1])-cnt(x[0]+'-'+x[1]));
  const sameHi=Object.keys(S).filter(k=>+k.split('-')[0]===hi).length-1,fst=e=>e.L&&e.L.length&&e.n<=e.L.length?e.L[e.L.length-1]:null,thisYr=Object.values(S).filter(e=>{const x=fst(e);return x&&x[0]===G.year;}).length;
  const prev=Object.entries(S).filter(([k,e])=>k!==hi+'-'+lo&&fst(e)).map(([k,e])=>({k,f:e.f||0,y:fst(e)[0],lab:fst(e)[1]})).sort((a,b)=>b.f-a.f)[0];
  const wq=qPts(g,g.w===g.h?1:0),lq=qPts(g,g.w===g.h?0:1),path=`${wq.slice(0,4).join('-')}${g.ot?`-${wq[4]||0}`:''} against ${lq.slice(0,4).join('-')}${g.ot?`-${lq[4]||0}`:''}`;
  const hiG=wxGameHighlights(g),quirks=[];
  if(hiG.safety.length)quirks.push(hiG.safety.length>1?`${nWord(hiG.safety.length)} safeties`:'a safety');
  if(hiG.missXP)quirks.push(hiG.missXP>1?`${nWord(hiG.missXP)} missed extra points`:'a missed extra point');
  if(hiG.twoPt.length)quirks.push(hiG.twoPt.some(x=>x.good)?'a two-point conversion':'a failed two-point try');
  if(hiG.defTD.length)quirks.push(hiG.defTD[0].str);
  else if(hiG.retTD.length)quirks.push(hiG.retTD[0].str);
  const F=[];
  if(quirks.length)F.push({s:36,g:'how',t:`How do you get to ${hi}–${lo}? Start with ${andList(quirks.slice(0,3))}, the exact football oddities that bend a scoreboard into uncharted territory.`});
  if(nb.length){const [a,b]=nb[0],c=cnt(a+'-'+b);F.push({s:28,t:pickS(r,[`The league has seen ${a}–${b} ${c===1?'once':c===2?'twice':nWord(c)+' times'}. Never ${hi}–${lo}.`,`One point away sits ${a}–${b}, a score that has come up ${c===1?'once':c===2?'twice':nWord(c)+' times'}. ${hi}–${lo} had never happened.`])});}
  F.push({s:16,t:`It is the ${ordn((S[hi+'-'+lo]||{}).f||n)} unique final score out of ${tot.toLocaleString()} games logged since ${G.scorY||G.recStart}.`});   /* f is its place in line: a later new score the same week does not count */
  if(sameHi>=0)F.push({s:14,t:sameHi===0?`It is also the first time any team has won with exactly ${hi} points.`:`Teams have won with ${hi} points in ${nWord(sameHi)} other way${sameHi===1?'':'s'}, but never by this margin.`});
  if(thisYr>=2)F.push({s:12,t:`It is the ${ordn(thisYr)} new final score of the ${G.year} season.`});
  else if(thisYr===1)F.push({s:12,t:`It is the first new final score of the ${G.year} season.`});
  if(prev&&prev.y<G.year)F.push({s:18,t:`The last Scorigami came in ${prev.y}${prev.lab?` (${prev.lab})`:''}, when a game ended ${prev.k.replace('-','–')}.`});
  F.push({s:10,g:'how',t:`By quarter, ${cn(W)} scored ${path}.`});
  if(lo===0)F.push({s:20,g:'how',t:`It took a shutout to get there.`});
  if(hi+lo>=70)F.push({s:16,g:'how',t:`The ${hi+lo} combined points made it one of the wildest games of the year.`});
  if(hi<=13)F.push({s:16,g:'how',t:`Low-scoring games produce odd numbers, and this one was a slog.`});
  const facts=wxPick(r,F,4);
  return mkStory({k:'scorigami',tag:'Scorigami',s:58+(g.conf!=null?20:0)+(g.h===G.user||g.a===G.user?15:0),h:pickS(r,[`Scorigami! ${cn(W)} ${vb(W,'beats','beat')} ${cn(L)} ${hi}–${lo}`,`${hi}–${lo}: a final score this league has never seen`,`History in the box score: ${cn(W)} and ${cn(L)} produce a Scorigami`,`Never before: ${cn(W)} ${hi}, ${cn(L)} ${lo}`]),
    dek:`In ${yrs} season${yrs===1?'':'s'} and ${tot.toLocaleString()} games, nobody had ever finished ${hi}–${lo}. Until now.`,
    body:[['lead',`${cn(W)} beat ${cn(L)} ${hi}–${lo}${g.ot?' in overtime':''}, and the final score is one the league had never recorded.`],...facts.map(tagF(F,'hist'))],
    quotes:[[coachN(W),`${cn(W)} general manager`,qpick(r,[`${hi}–${lo}, huh? Somebody showed me that on the bus and I thought they were making it up.`,`Never happened before? I don't care how weird ${hi}–${lo} looks as long as we're on the left side of it.`,...QB.scor]),'how']],facts:[['Final',`${hi}–${lo}`],['Unique scores',n],['Games logged',tot.toLocaleString()]],gid:g.id,tids:[W.id,L.id],act:'game',v:g.id});
}
function findStory(id){
  for(const r of (G.recaps||[]))for(const s of r.stories||[])if(s.id===id)return cleanStory(s);
  for(const s of (G.offNews||[]))if(s.id===id)return cleanStory(s);
  if(G.ppi&&G.ppi.st.id===id)return cleanStory(G.ppi.st);
  if(G.gotw&&G.gotw.s1&&G.gotw.s1.id===id)return cleanStory(G.gotw.s1);
  return null;
}
