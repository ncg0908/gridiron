/* ===================== carousel stories, laid out like the headliners =====================
   Every carousel story is cut into a few titled sections that read in order: the news, how it came about, what it
   means, what comes next. Writers tag each body line ([tag,text], kept in x.bs) and each quote (its fourth field) with
   the section it belongs to. Inside a section the paragraphs come first, a quote only ever follows a paragraph (so two
   quotes never sit together), and the section's cards close it. Stories saved before the tags existed put all of
   their text in the opening section and keep their cards in the sections after it. */
function secBody(x,S,r){
  const bk=f=>{try{return f()||'';}catch(e){console.error(e);return '';}},old=!x.bs,used=new Set();
  const sec=S.filter(z=>z&&z.t).map(z=>{const v=Array.isArray(z.t)?z.t.filter(v=>!used.has(v)):[z.t],t=v.length?pickS(r,v):[].concat(z.t)[0];used.add(t);
    return {t,G:String(z.g||'').split(' ').filter(Boolean),c:(z.c||[]).filter(f=>typeof f==='function'),keep:!!z.keep,P:[],Q:[],C:[]};});
  if(!sec.length)return '';
  const find=tg=>tg?sec.find(z=>z.G.includes(tg)):null,rest=old?sec[0]:(sec.find(z=>z.G.includes('*'))||sec[0]);
  (x.body||[]).forEach((t,i)=>{if(t)(find((x.bs||[])[i])||rest).P.push(t);});
  sec.forEach(z=>{z.P=paraMerge(z.P);z.C=z.c.map(bk).filter(Boolean);});
  /* a section needs text, unless it is a card worth its own title; the opening section always has text */
  const live=sec.filter(z=>z.P.length||(z.C.length&&(z.keep||old)));
  while(live.length&&!live[0].P.length){const z=live.shift(),nx=live.find(y=>y.P.length);if(nx)nx.C.unshift(...z.C);}
  if(!live.length)return '';
  /* quotes: in their own section when it has a free paragraph, otherwise the next section that does, otherwise an earlier one */
  const free=z=>z.P.length>z.Q.length;
  (x.quotes||[]).filter(z=>z&&z[2]).forEach(q=>{const own=find(q[3]),i=own?sec.indexOf(own):-1;
    const z=(own&&live.includes(own)&&free(own)?own:null)||live.find(y=>sec.indexOf(y)>i&&free(y))||live.find(free);if(z)z.Q.push(q);});
  const bq=z=>`<blockquote${qSty(z)}>“${z[2]}”<cite>${z[0]}, ${z[1]}</cite></blockquote>`;
  return headLead(live.map(z=>`<h4 class="fx-h">${z.t}</h4>`+z.P.map((t,i)=>`<p>${t}</p>${z.Q[i]?bq(z.Q[i]):''}`).join('')+z.C.join('')).join(''));
}
/* the sections of each carousel story: t title (or titles to pick from), g the body tags it holds ('*' takes untagged
   lines), c its cards, keep to show it with cards and no text */
function carSpec(x,{r,g,p,t0,tx,mg,fact,gmX}){
  const k=x.k,tg=new Set(x.bs||[]),has=t=>tg.has(t),wk=x.wk||0,reg=G.phase==='regular';
  const tm=p&&p.tid!=null&&G.teams[p.tid]?T(p.tid):t0;
  const ahead=sus=>tm?()=>{const o=String(fact(sus?'Games':'Out')||''),rest=/Season|year/i.test(o),n=parseInt(o,10)||1,c=rest?4:Math.max(1,Math.min(4,n));
    return axAhead(tm,x,c,sus?'Games he will miss':`${tm.abbr} without him`,rest?'Rest of the season':sus?`Suspended ${n} game${n===1?'':'s'}`:`Out ${n} week${n===1?'':'s'}`);}:null;
  const rows=()=>storyRows(x,1);
  switch(k){
    case 'inj':return [
      {t:has('season')?['How it ended','The injury']:['The injury','The diagnosis'],g:'lead *',c:[p&&(()=>axPlayer(p,{eb:'Injured'}))]},
      {t:'Next man up',g:'next',c:[p&&tm&&(()=>axDepth(p,tm,'Out'))]},
      {t:'His season',g:'season',c:[p&&(()=>axSeason(p))]},
      {t:['What it costs','The road ahead'],g:'stakes',c:[ahead(0),tm&&reg&&G.week>=5&&(()=>axDiv(tm))]},
      {t:'What comes next',g:'after'}];
    case 'sus':return [
      {t:'What happened',g:'acct'},
      {t:has('acct')?['The ban','The ruling']:['The ruling','The ban'],g:'lead ban *',c:[p&&(()=>axPlayer(p,{eb:'Suspended'}))]},
      {t:'Next man up',g:'next',c:[p&&tm&&(()=>axDepth(p,tm,'Out')),ahead(1)]},
      {t:['What it costs','The fallout'],g:'stakes',c:[tm&&reg&&G.week>=5&&(()=>axDiv(tm))]}];
    case 'perf':return [
      {t:['The performance','The big day'],g:'lead *',c:[p&&g&&(()=>axLine(p,g))]},
      {t:'How it happened',g:'game',c:[g&&(()=>axScore(g))]},
      {t:['His season','The bigger picture'],g:'season mean',c:[p&&(()=>wk>=4?axSeason(p):axPlayer(p,{eb:'Player of the day'}))]}];
    case 'upset':return [
      {t:['The upset','The stunner'],g:'lead *',c:[g&&(()=>axScore(g))]},
      {t:'Going in',g:'odds',c:[g&&(()=>axVote(g))],keep:1},
      {t:'How it happened',g:'game',c:[g&&(()=>r()<.5?axStats(g):axFlow(g,{margin:mg}))]},
      {t:'What it means',g:'mean',c:[g&&(reg?wk>=6:1)&&(()=>axDiv(T(g.w)))]}];
    case 'comeback':return [
      {t:['The rally','The comeback'],g:'lead *',c:[g&&(()=>axScore(g))]},
      {t:'How it happened',g:'game',c:[g&&(()=>axFlow(g,{cb:1,margin:mg}))]},
      {t:'What it means',g:'mean',c:[g&&(()=>axForm(T(g.w),0))]}];
    case 'po':{const cf=x.tag==='Conference champs';return [
      {t:cf?['The conference title','Going to the '+CUP]:['The result','Moving on'],g:'lead *',c:[g&&(()=>axScore(g))]},
      {t:cf?'How it was won':'How it happened',g:'game',c:[g&&(()=>r()<.5?axStats(g):axFlow(g,{margin:mg}))]},
      {t:'The other side',g:'over'},
      {t:cf?['How they got here','The season']:'The season',g:'arc road who'},
      {t:'What it means',g:'hist'},
      {t:cf?'The '+CUP:'Up next',g:'next'}];}
    case 'streak':{const W=x.tag!=='Skid',n=parseInt(String((x.facts||[[0,0]])[0][1]).replace(/\D/g,''),10)||0;return [
      {t:W?['The run','The streak']:['The slide','The skid'],g:'lead *',c:[t0&&(()=>axForm(t0,n,W?'The run':'The slide'))]},
      {t:W?["Who's driving it",'How they are doing it']:['What has gone wrong','Where it broke down'],g:'who how',c:[t0&&(()=>axNums(t0))]},
      {t:'Where it leaves them',g:'mean',c:[t0&&wk>=6&&(()=>axDiv(t0))]},
      {t:'Up next',g:'next'}];}
    case 'hotseat':return [
      {t:['The pressure','The heat'],g:'lead exp *',c:[t0&&(()=>axHeat(t0))]},
      {t:['What has gone wrong','Where it broke down'],g:'why',c:[t0&&(()=>axNums(t0))]},
      {t:['His tenure','The track record'],g:'ten',c:[t0&&(()=>tenure(t0)>1?axHist(t0):axForm(t0,0))]},
      {t:["What's next",'The clock'],g:'next',c:[t0&&(()=>wk>=7?axDiv(t0):axAhead(t0,x,3))]}];
    case 'req':return [
      {t:'The request',g:'lead *',c:[p&&(()=>axPlayer(p,{eb:'Wants out'}))]},
      {t:'Why he wants out',g:'why',c:[p&&(()=>axContract(p,p.salary,Math.max(1,p.yrs),'What he makes, and what he is worth','Current deal'))]},
      {t:['The market','Who might call'],g:'mkt',c:[p&&t0&&(()=>axDepth(p,t0,'',`${t0.abbr} at ${p.pos}`))]}];
    case 'race':return [
      {t:['The race at the top','The front-runner'],g:'lead *'},
      {t:['The movers','The rest of the field'],g:'race'},
      {t:'The road ahead',g:'ahead'},
      {t:x.rowsT||'The ladder',c:[rows],keep:1}];
    case 'rookies':return [
      {t:['The leader','Top of the class'],g:'lead *'},
      {t:'The rest of the class',g:'class'},
      {t:x.rowsT||'The board',c:[rows],keep:1}];
    case 'clinch':{const out=x.tag==='Eliminated';return [
      {t:out?['Eliminated','The end of the line']:x.tag==='Division champs'?['Division champions','The banner']:['Clinched','Playoff bound'],g:'lead *',c:[t0&&(()=>axForm(t0,0,out?'How it ended':'How they got here'))]},
      {t:out?'What went wrong':'The season',g:'road'},
      {t:out?'What comes next':'What is left',g:'next',c:[t0&&(()=>axDiv(t0))],keep:1}];}
    case 'mile':return [
      {t:['The milestone','The number'],g:'lead *',c:[p&&(()=>axPlayer(p,{eb:'Milestone'}))]},
      {t:x.rowsT||'All-time',g:'list',c:[rows],keep:1},
      {t:'The career',g:'car',c:[p&&(()=>axCareer(p))]}];
    case 'retire':if(p)return [
      {t:['Calling it a career','The announcement'],g:'lead *',c:[()=>axPlayer(p,{eb:'Retiring',noDeal:1,line:[p.pos,t0?cn(t0):'',`Age ${p.age}`].filter(Boolean).join(' · ')})]},
      {t:'How it went',g:'car',c:[(p.hist||[]).filter(h=>h.s&&h.s.gp).length>=2&&(()=>axCareer(p))]},
      {t:'By the numbers',g:'num',c:[()=>axSeason(p,'The final season')]},
      {t:'The legacy',g:'legacy'}];
      return [
      {t:['Stepping away','The announcement'],g:'lead *',c:[t0&&(()=>axGM(gmX(),'Retiring'))]},
      {t:'The career',g:'car',c:[t0&&(()=>axHist(t0))]},
      {t:'The legacy',g:'legacy'}];
    case 'sign':return [
      {t:['The deal','The signing'],g:'lead *',c:[p&&(()=>axPlayer(p,{eb:'New arrival'})),p&&(()=>axContract(p,p.salary,Math.max(1,p.yrs)))]},
      {t:tm?`Why ${tm.city}`:'Why here',g:'why'},
      {t:'The fit',g:'fit',c:[p&&tm&&(()=>axDepth(p,tm,'',`${tm.abbr} at ${p.pos}`)),tm&&(()=>axRoom(tm.id))]}];
    case 'resigned':return [
      {t:['The deal','Staying put'],g:'lead deal *',c:[p&&(()=>axPlayer(p,{eb:'Staying put'})),p&&(()=>axContract(p,p.salary,Math.max(1,p.yrs)))]},
      {t:'Why he stayed',g:'why',c:[p&&(()=>axSeason(p))]},
      {t:'What it means',g:'room',c:[p&&tm&&(()=>axDepth(p,tm,'',`${tm.abbr} at ${p.pos}`))]}];
    case 'scenery':return [
      {t:'The release',g:'lead *',c:[p&&(()=>axPlayer(p,{eb:'Released'})),p&&(()=>axSeason(p))]},
      {t:'Where he could land',g:'next'},
      {t:t0?`For ${t0.city}`:'The team',g:'team',c:[t0&&(()=>axRoom(t0.id))]}];
    case 'fo':return tx?[
      {t:['The deal','The trade'],g:'lead *',c:[()=>axTrade(tx,x)]},
      {t:['The dealmaker','The front office'],g:'gm',c:[()=>axGM(gmX(),'The architect')]},
      {t:'The other side',g:'other',c:[t0&&(()=>axHist(t0))]}]:[
      {t:['The signing','The deal'],g:'lead *',c:[p&&(()=>axPlayer(p,{eb:'The signing'})),p&&(()=>axContract(p,p.salary,Math.max(1,p.yrs)))]},
      {t:'The value',g:'val'},
      {t:'The fit',g:'fit',c:[p&&tm&&(()=>axDepth(p,tm,'',`${tm.abbr} at ${p.pos}`))]}];
    case 'coach':
      if(x.tag==='League'||x.lg)return [
        {t:['The new cap','The number'],g:'lead *',c:[()=>axCap()]},
        {t:'Who has room',g:'mkt',c:[()=>axRoom(G.user)],keep:1}];
      if(x.tag==='GM change'&&t0){const gNew=gmX(),oldN=fact('Out'),gOld=oldN?(G.gms||[]).find(q=>q!==gNew&&(q.l===oldN||gmName(q)===oldN)):null;return [
        {t:'The change',g:'out *',c:[gOld&&(()=>axGM(gOld,'Out'))]},
        {t:['The new GM','The hire'],g:'in',c:[()=>axGM(gNew,'Taking over')],keep:1},
        {t:'What he inherits',g:'inh',c:[()=>axHist(t0),()=>axNums(t0)]}];}
      return [
        {t:['The cap crunch','Over the cap'],g:'lead *',c:[t0&&(()=>axRoom(t0.id))]},
        {t:'How it got here',g:'why',c:[t0&&(()=>axGM(gmX(),'General manager'))]},
        {t:'What comes next',g:'next',c:[t0&&(()=>axHist(t0))]}];
    case 'trade':return [
      {t:['The deal','The trade'],g:'lead *',c:[tx&&(()=>axTrade(tx,x))]},
      {t:'Why they did it',g:'why'},
      {t:'The centerpiece',g:'star',c:[p&&(()=>axPlayer(p,{eb:'The centerpiece'})),p&&(()=>axSeason(p))],keep:1},
      {t:'The grades',g:'grade',c:[tx&&reg&&(()=>axAhead(T(p&&p.tid!=null?p.tid:tx.b),x,3,'What comes next'))]}];
    case 'dtrade':return [
      {t:['The trade','The move up'],g:'lead *',c:[tx&&(()=>axTrade(tx,x))]},
      {t:'The pick',g:'fit',c:[p&&(()=>axPlayer(p,{eb:'The pick'}))],keep:1},
      {t:'The other side',g:'other'}];
    case 'record':return [
      {t:['The record','A new mark'],g:'lead *',c:[p&&(()=>axLadder(p,x))]},
      {t:'How he did it',g:'game',c:[p&&g&&(()=>axLine(p,g)),g&&(()=>axScore(g))]},
      {t:'The record book',g:'book'},
      {t:'What it means',g:'mean',c:[p&&(()=>axPlayer(p,{eb:'Record holder'}))]}];
    case 'scorigami':return [
      {t:['The final score','Never before'],g:'lead *',c:[g&&(()=>axScore(g))]},
      {t:'How it got there',g:'how',c:[g&&(()=>axFlow(g,{margin:mg}))]},
      {t:'The history',g:'hist',c:[g&&(()=>axScor(g))],keep:1}];
    case 'champ':return [
      {t:HEAD_K.champ,g:'*',c:[g&&(()=>axScore(g,`${x.y} ${CUP}`)),p&&g&&(()=>axLine(p,g,'The MVP line'))]},
      {t:'How it was won',c:[g&&(()=>axFlow(g,{margin:mg}))],keep:1}];
    default:return [
      {t:'The story',g:'*',c:[tx&&(()=>axTrade(tx,x)),!tx&&p&&(()=>axPlayer(p)),!tx&&!p&&g&&(()=>axScore(g))]},
      {t:'The details',c:[p&&(()=>axSeason(p)),g&&(()=>axStars(g)),!p&&!g&&t0&&(()=>axForm(t0,0))],keep:1}];
  }
}

