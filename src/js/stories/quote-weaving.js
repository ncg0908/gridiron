/* two quotes never sit side by side: a quote follows a paragraph, one quote to a paragraph, and a quote with no
   paragraph left to follow is left out */
function qWeave(P,Q){const q=(Q||[]).filter(z=>z&&z[2]),at=new Map(),sl=P.map((_,i)=>i).filter(i=>i>=1).concat(P.length?[0]:[]);
  q.forEach((z,j)=>{if(j<sl.length)at.set(sl[j],z);});
  return P.map((t,i)=>`<p>${t}</p>${at.has(i)?`<blockquote${qSty(at.get(i))}>“${at.get(i)[2]}”<cite>${at.get(i)[0]}, ${at.get(i)[1]}</cite></blockquote>`:''}`).join('');}
function noAdjQ(h){let o;do{o=h;h=h.replace(/(<\/blockquote>)\s*<blockquote[^>]*>[\s\S]*?<\/blockquote>/,'$1');}while(h!==o);return h;}

const AWARD_DEFS=[['mvp','Most Valuable Player'],['opoy','Offensive Player of the Year'],['dpoy','Defensive Player of the Year'],['roy','Rookie of the Year'],['cpoy','Comeback Player of the Year']];
const AWARD_SHORT={mvp:'MVP',opoy:'OPOY',dpoy:'DPOY',roy:'ROY',cpoy:'CPOY'};
const OFF_POS=['QB','RB','WR','TE'],DEF_POS=['DL','LB','CB','S'];
