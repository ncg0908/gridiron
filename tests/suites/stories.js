/* Story facts. Plays whole seasons (seeded, in a plain Node sandbox) and, for every story the league
   publishes, checks what it says against the game's own data at the moment it was written:
   - records: a team's W–L wherever a story quotes it (in-season: the current record; in the offseason: last season's)
   - cap room quoted for a team
   - streaks: "won five straight", "has dropped three straight", "W5", "an eight-game winning streak that ran
     through Week 13" against the team's actual results
   - ages: "at 26, Villanueva", "the 31-year-old Shaw", "Age 26" against the player's age
   - "first since" and "first time" claims (playoff trips, playoff wins, title-game and Gridiron Bowl trips)
     against each franchise's history
   - clinches and eliminations: a team said to have clinched must make it in every possible finish (it loses
     out, every other result is searched for one that knocks it out); a team said to be eliminated must miss
     in every finish (it wins out, the search looks for one that gets it in). Division titles: no rival can
     still reach it. "Games left" must match the schedule.
   - trade reasons: the record and power ranking quoted for each side, "built to win now" or "started a
     rebuild" against that team's record and ranking, "should start right away" against the new team's
     depth chart, and the cap space a trade "clears" against the contracts that moved.
   Every claim that fails is reported with the story's headline. */
'use strict';
const path=require('path');const {loadGame,playSeasons,seeded}=require('../lib/vmgame.js');

/* in the game sandbox: a picture of the league at the moment a story is written (shared between stories
   written at the same point, so a season of stories stays cheap) */
const SNAP=`(()=>{const cache={};
globalThis.__snapKey=()=>[G.year,G.phase,G.week,G.sched.flat().filter(g=>g.played).length,(G.tx||[]).length,G.players.length].join('|');
globalThis.__snapTeams=()=>{const k=__snapKey();if(cache[k])return k;
  const wkOf=new Map();G.sched.forEach((wk,i)=>wk.forEach(g=>wkOf.set(g,i)));
  const pr=powerRank().map(t=>t.id);
  const teams=G.teams.map(t=>{const res=[];G.sched.forEach((wk,i)=>wk.forEach(g=>{if(!g.played||(g.h!==t.id&&g.a!==t.id))return;const me=g.h===t.id?g.hs:g.as,op=g.h===t.id?g.as:g.hs;res.push([i+1,me>op?'W':me<op?'L':'T',g.h===t.id?g.a:g.h,me,op]);}));
    const rem=G.phase==='regular'?G.sched.flat().filter(g=>!g.played&&(g.h===t.id||g.a===t.id)).length:0;
    return {id:t.id,pf:t.pf,pa:t.pa,divName:divName(t),cn:cn(t),city:t.city,nick:t.name,abbr:t.abbr,conf:t.conf,div:t.div,w:t.w,l:t.l,t:t.t||0,rem,res,room:capRoom(t.id),pr:pr.indexOf(t.id)+1,hist:(t.hist||[]).map(h=>({y:h.y,w:h.w,l:h.l,t:h.t||0,seed:h.seed||0,res:h.res||''}))};});
  const left=G.phase==='regular'?G.sched.flat().filter(g=>!g.played).map(g=>[g.h,g.a]):[];
  const pl={};G.players.forEach(p=>{const n=p.f+' '+p.l;(pl[n]=pl[n]||[]).push([p.age,p.tid,p.pos,p.ovr,p.id]);});
  const start={};Object.keys(POS).forEach(k=>start[k]=POS[k].start);
  const seeds=[0,1].map(c=>seedOrder(c).map(t=>t.id));const book={};Object.entries((G.rec&&G.rec.game)||{}).forEach(([st,L])=>{if(L&&L[0])book[st]=[L[0].pid,L[0].v,L[1]?L[1].v:null];});
  cache[k]={y:G.year,ph:G.phase,wk:G.week,teams,left,pl,start,seeds,book,hist:(G.history||[]).map(h=>({y:h.year,champ:h.champ,ru:h.ru}))};return k;};
globalThis.__snapGet=k=>cache[k];
globalThis.__snapDrop=()=>{for(const k in cache)delete cache[k];};
})()`;

const NUM={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16};
const ORD={first:1,second:2,third:3,fourth:4,fifth:5,sixth:6,seventh:7,eighth:8,ninth:9,tenth:10,eleventh:11,twelfth:12,thirteenth:13,fourteenth:14,fifteenth:15,sixteenth:16,seventeenth:17,eighteenth:18,nineteenth:19,twentieth:20,'twenty-first':21,'twenty-second':22,'twenty-third':23,'twenty-fourth':24,'twenty-fifth':25,'twenty-sixth':26,'twenty-seventh':27,'twenty-eighth':28,'twenty-ninth':29,thirtieth:30,'thirty-first':31,'thirty-second':32};
const num=s=>s==null?NaN:/^\d+$/.test(s)?+s:NUM[s.toLowerCase()]??NaN;
const ord=s=>{if(s==null)return NaN;const m=String(s).match(/^(\d+)(st|nd|rd|th)$/);return m?+m[1]:ORD[String(s).toLowerCase()]??NaN;};
const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const strip=s=>String(s==null?'':s).replace(/<[^>]+>/g,' ').replace(/&amp;/g,'&').replace(/&nbsp;/g,' ').replace(/\s+/g,' ').trim();
const sentences=t=>t.split(/\n|(?<=[.!?])\s+(?=[A-Z"“])/);   /* each line (headline, deck, paragraph) on its own, then each sentence */
const rec=(w,l,t)=>t?`${w}–${l}–${t}`:`${w}–${l}`;

/* every published story's text as one list of lines (headline, deck, body, facts) */
function linesOf(s){const L=[s.h,s.dek,...(s.body||[])].map(strip).filter(Boolean);return L;}

function checkStory(s,S,out){
  const add=(kind,ok,msg)=>{const k=out.kinds[kind]||(out.kinds[kind]={checked:0,failed:0,examples:[]});k.checked++;if(!ok){k.failed++;if(k.examples.length<6)k.examples.push(`${S.y} ${S.ph} wk${S.wk+1} [${s.k}] "${strip(s.h).slice(0,70)}": ${msg}`);if((out.texts=out.texts||[]).length<40)out.texts.push(msg+'\n   '+linesOf(s).join(' | '));}};
  const T=new Map(S.teams.map(t=>[t.id,t]));const lines=linesOf(s);const text=lines.join('\n');
  const inSeason=S.ph==='regular'||S.ph==='playoffs';
  /* team names as stories write them, longest first so "LA Comets" wins over "LA" */
  const names=[];S.teams.forEach(t=>{names.push([t.cn,t]);});names.sort((a,b)=>b[0].length-a[0].length);
  const lastSeason=t=>{const h=t.hist.filter(x=>x.y<S.y||(x.y===S.y&&!inSeason));return h[h.length-1];};
  const curRec=t=>inSeason?[t.w,t.l,t.t]:(h=>h?[h.w,h.l,h.t]:null)(lastSeason(t));
  const teamIn=(sent,pos)=>{let best=null,at=1e9;for(const [n,t] of names){const i=sent.indexOf(n);if(i>=0&&i<at){at=i;best=t;}}if(pos==null)return best;
    /* with a position: the team named closest before it ("the loss leaves Dallas fifth"), else the first one named */
    let near=null,nat=-1;for(const [n,t] of names){const i=sent.lastIndexOf(n,pos);if(i>=0&&i+n.length<=pos+1&&i>nat){nat=i;near=t;}}return near||best;};
  const one=s.tids&&s.tids.length===1?T.get(s.tids[0]):null;
  /* ---------- records ---------- */
  for(const [n,t] of names){const r=curRec(t);if(!r)continue;const want=rec(...r);
    const re=new RegExp(`${esc(n)}(?:'s?)? \\((\\d{1,2})–(\\d{1,2})(?:–(\\d{1,2}))?\\)|${esc(n)} (?:is|are|sits at|sit at|stands at|stand at|improves to|improve to|falls to|fall to|drops to|drop to|moves to|move to|went) (\\d{1,2})–(\\d{1,2})(?:–(\\d{1,2}))?\\b`,'g');
    let m;while((m=re.exec(text))){const got=m[1]!=null?rec(+m[1],+m[2],+(m[3]||0)):rec(+m[4],+m[5],+(m[6]||0));
      let w2=want;const sent=sentences(text).find(x=>x.includes(m[0]))||'';
      /* "went 11–4" is a finished season: last season's, unless it is the regular season just ended (playoffs) */
      if(/ went \d/.test(m[0])&&(S.ph==='regular'||/a year ago|last season|last year/i.test(sent))){const h=t.hist.filter(x=>x.y<S.y);const L=h[h.length-1];if(!L)continue;w2=rec(L.w,L.l,L.t);}
      add('records',got===w2,`${n} quoted at ${got}, actual ${w2}`);}}
  if(one&&s.facts)for(const f of s.facts){if(f[0]==='Record'||f[0]==='Under GM'&&false){const r=curRec(one);if(r)add('records',String(f[1])===rec(...r),`facts: ${one.cn} record ${f[1]}, actual ${rec(...r)}`);}}
  if(one&&s.k==='clinch'){const m=text.match(/(?:eliminated|clinch\w*|wraps up)[^.]*? at (\d+)–(\d+)\b/);if(m)add('records',rec(+m[1],+m[2],one.t)===rec(one.w,one.l,one.t),`${one.cn} at ${m[1]}–${m[2]}, actual ${rec(one.w,one.l,one.t)}`);}
  /* ---------- cap room ---------- */
  for(const sent of sentences(text)){const m=[...sent.matchAll(/has \$([\d.]+)M in cap room/g)];if(!m.length)continue;
    for(const x of m){const before=sent.slice(0,x.index);let t=null,at=-1;for(const [n,tt] of names){const i=before.lastIndexOf(n);if(i>at){at=i;t=tt;}}if(!t)continue;
      add('cap room',Math.abs(+x[1]-t.room)<0.06,`${t.cn} said to have $${x[1]}M of cap room, actual $${t.room.toFixed(2)}M`);}}
  /* ---------- streaks ---------- */
  const streakNow=t=>{const r=t.res;if(!r.length)return [null,0];const last=r[r.length-1][1];let n=0;for(let i=r.length-1;i>=0&&r[i][1]===last;i--)n++;return [last,n];};
  if(S.ph==='regular'){
    for(const sent of sentences(text)){const t=teamIn(sent)||one;if(!t)continue;const [kind,n]=streakNow(t);
      let m;const tAt=re=>{const x=sent.match(re);return x?(teamIn(sent,x.index)||t):t;};
      if((m=sent.match(/\b(?:has )?(?:won|win|wins) (\w+) (?:straight|in a row)\b(?! (?:against|over|meetings|games against))/))&&num(m[1])>1)add('streaks',kind==='W'&&n===num(m[1]),`${t.cn} said to have won ${m[1]} straight, actual ${kind}${n}`);
      if((m=sent.match(/\b(?:dropped|lost|loses|drops) (\w+) (?:straight|in a row)\b(?! (?:against|to|meetings))/))&&num(m[1])>1)add('streaks',kind==='L'&&n===num(m[1]),`${t.cn} said to have lost ${m[1]} straight, actual ${kind}${n}`);
      if((m=sent.match(/^(\w+) games, (\w+) wins\b/i))&&num(m[1])===num(m[2]))add('streaks',kind==='W'&&n>=num(m[1]),`${t.cn}: "${m[0]}", actual ${kind}${n}`);
    }
    if(one&&s.facts)for(const f of s.facts){if(f[0]==='Streak'||f[0]==='Skid'){const [kind,n]=streakNow(one);add('streaks',String(f[1])===`${kind}${n}`,`facts: ${one.cn} ${f[0]} ${f[1]}, actual ${kind}${n}`);}}}
  {const m=text.match(/\b(\w+)-game winning streak that ran through Week (\d+)/);
    if(m){const N=num(m[1]),wk=+m[2];const cands=(s.tids||[]).map(id=>T.get(id));let ok=false;
      for(const t of cands){const r=t.res;for(let i=0;i<r.length;i++){if(r[i][0]!==wk||r[i][1]!=='W')continue;if(r[i+1]&&r[i+1][1]==='W')continue;let k=0;for(let j=i;j>=0&&r[j][1]==='W';j--)k++;if(k===N)ok=true;}}
      add('streaks',ok,`"${m[0]}" does not match any team's results`);}}
  /* ---------- ages ---------- */
  const ageOf=n=>{const L=S.pl[n];return L&&L.length===1?L[0][0]:null;};
  const pAge=s.pid!=null?(()=>{for(const n in S.pl){const L=S.pl[n];const x=L.find(q=>q[4]===s.pid);if(x)return [n,x[0]];}return null;})():null;
  for(const n of Object.keys(S.pl)){if(!text.includes(n))continue;   /* the full name must appear, so a shared surname is not mistaken for him */const a=ageOf(n);if(a==null)continue;const L=n.split(' ').slice(-1)[0],F=esc(n);
    const re=new RegExp(`(\\d\\d)-year-old (?:[a-z]+ ){0,3}(?:${F}|${esc(L)})\\b|(?:${F}|${esc(L)}), (\\d\\d),|(?:${F}|${esc(L)}) is (\\d\\d)\\b|\\bat (\\d\\d), (?:${F}|${esc(L)})\\b`,'g');let m;
    while((m=re.exec(text))){const v=+(m[1]||m[2]||m[3]||m[4]);if(v<18||v>48)continue;add('ages',v===a,`${n} said to be ${v}, actual ${a}`);}}
  if(pAge){const [n,a]=pAge;let m;const re=/\b(?:At|at) (\d\d), (?:he|his)\b|retirement at (\d\d)\b/g;while((m=re.exec(text))){const v=+(m[1]||m[2]);add('ages',v===a,`${n} (the story's player) said to be ${v}, actual ${a}`);}
    for(const f of (s.facts||[])){if(f[0]==='Age')add('ages',+f[1]===a,`facts: ${n} age ${f[1]}, actual ${a}`);else if(f[0]==='Player'&&/· (\d\d)$/.test(String(f[1])))add('ages',+String(f[1]).match(/(\d\d)$/)[1]===a,`facts: ${n} "${f[1]}", actual age ${a}`);}}
  /* ---------- "first since" / "first time" ---------- */
  {const done=t=>t.hist.filter(h=>h.y<S.y);const cupApps=t=>S.hist.filter(h=>h.y<S.y&&(h.champ===t.id||h.ru===t.id)).map(h=>h.y);
    const pw=h=>h.res&&!/^(Lost wild card|Missed)/.test(h.res)&&h.seed>0&&!(h.seed===1&&h.res==='Lost divisional')||/Won Cup|Lost title game|Lost conf\. final/.test(h.res);
    const kinds=[[/first playoff trip since (\d{4})/,'playoff trip',h=>h.seed>0],[/first playoff win since (\d{4})/,'playoff win',pw],
      [/first trip to the \w+ title game since (\d{4})/,'title-game trip',h=>/Lost conf\. final|Lost title game|Won Cup/.test(h.res)],[/first Gridiron Bowl appearance since (\d{4})/,'Gridiron Bowl trip',h=>/Lost title game|Won Cup/.test(h.res)]];
    for(const [re,what,hit] of kinds){const m=text.match(re);if(!m)continue;const t=teamIn(sentences(text).find(x=>re.test(x))||'')||one||T.get((s.tids||[])[0]);if(!t)continue;
      const prev=done(t).filter(hit).map(h=>h.y);const last=prev.length?prev[prev.length-1]:null;add('first since',last===+m[1],`${t.cn}: "${m[0]}", last ${what} was ${last??'never'}`);}
    for(const [re,what,hit] of [[/first playoff trip in the league's history|first playoff trip in franchise history/,'playoff trip',h=>h.seed>0],[/first playoff win in franchise history/,'playoff win',pw],
        [/first trip to the \w+ title game in franchise history/,'title-game trip',h=>/Lost conf\. final|Lost title game|Won Cup/.test(h.res)],[/first Gridiron Bowl appearance in franchise history|franchise's first trip to the Gridiron Bowl|first Gridiron Bowl appearance\b|to the Gridiron Bowl for the first time/,'Gridiron Bowl trip',null]]){
      const m=text.match(re);if(!m)continue;const t=teamIn(sentences(text).find(x=>re.test(x))||'')||one||T.get((s.tids||[])[0]);if(!t)continue;
      const prev=hit?done(t).filter(hit).map(h=>h.y):cupApps(t);add('first since',!prev.length,`${t.cn}: "${m[0]}", but it already had one in ${prev.join(', ')}`);}
    {const m=text.match(/back in the Gridiron Bowl for an? (\w+) straight year/);if(m){const t=T.get((s.tids||[])[0]);const n=ord(m[1]);let k=1;for(let y=S.y-1;cupApps(t).includes(y);y--)k++;add('first since',k===n,`${t.cn}: "${m[0]}", actual ${k} straight`);}}}
  /* ---------- conference standing, games out, margins, head to head (regular season) ---------- */
  if(S.ph==='regular'){const seedPos=t=>S.seeds[t.conf].indexOf(t.id)+1;
    for(const sent of sentences(text)){const t=teamIn(sent)||one;if(!t)continue;let m;
      const re=/\b(\w+(?:-\w+)?) in the (AGC|NGC)\b(?! (?:East|West|North|South|title))/g;while((m=re.exec(sent))){const k=ord(m[1]);if(!(k>0))continue;const tt=teamIn(sent,m.index)||t;add('records',k===seedPos(tt),`${tt.cn} said to be ${m[1]} in the ${m[2]}, actual ${seedPos(tt)}`);}
      {const re2=/\b(?:holds?|owns?) the (?:AGC|NGC)(?:'s|’s)? top seed/g;let m2;while((m2=re2.exec(sent))){const tt=teamIn(sent,m2.index)||t;add('records',seedPos(tt)===1,`${tt.cn} said to hold the top seed, actual ${seedPos(tt)}`);}}
      if((m=sent.match(/atop the ((?:AGC|NGC) \w+)\b/))){const lead=S.seeds[t.conf].map(id=>S.teams.find(x=>x.id===id)).find(x=>x.div===t.div);add('records',lead.id===t.id,`${t.cn} said to be atop the ${m[1]}, but ${lead.cn} leads it`);}
      if((m=sent.match(/\b(one game|half a game|[\d.]+ games|\w+ games) out of the last playoff spot with (\w+) to play/))){const c7=S.teams.find(x=>x.id===S.seeds[t.conf][6]);const gb=((c7.w-t.w)+(t.l-c7.l))/2;
        const said=m[1]==='one game'?1:m[1]==='half a game'?.5:/^[\d.]+/.test(m[1])?parseFloat(m[1]):num(m[1].split(' ')[0]);add('records',said===gb&&num(m[2])===t.rem,`${t.cn}: "${m[0]}", actual ${gb} games behind ${c7.cn} with ${t.rem} to play`);}
      if((m=sent.match(/out of the playoff race/))){const t=teamIn(sent,m.index)||one;if(t){const r=clinchCheck(S,t,'Eliminated');add('clinch math',r.ok,`${t.cn} (${rec(t.w,t.l,t.t)}, ${t.rem} left) said to be out of the playoff race: ${r.msg}`);}}
      if((m=sent.match(/(?:winning|losing) by (\d+) points a game during the (?:streak|slide) and (?:allowing just|giving up) (\d+)|by (\d+) points a game on average/))){const r=t.res;const last=r.length?r[r.length-1][1]:null;let i=r.length-1;while(i>=0&&r[i][1]===last)i--;const G2=r.slice(i+1);
        const n=G2.length,pf=G2.reduce((a,x)=>a+x[3],0),pa=G2.reduce((a,x)=>a+x[4],0),mg=Math.round((pf-pa)/Math.max(1,n));const said=+(m[1]||m[3]),mgs=/losing/.test(m[0])?-said:said;
        add('streaks',mgs===mg&&(m[2]==null||+m[2]===Math.round(pa/n)),`${t.cn}: "${m[0]}", actual margin ${mg} and ${Math.round(pa/n)} allowed over the ${n}-game run`);}}
    for(const [n,t] of names){const m=text.match(new RegExp(`a team ${esc(n)} beat (once|twice|three times) in the regular season`));if(!m)continue;
      const sent=sentences(text).find(x=>x.includes(m[0]));let opp=null,at=1e9;for(const [n2,t2] of names){if(t2===t)continue;const i=sent.indexOf(n2);if(i>=0&&i<at){at=i;opp=t2;}}if(!opp)continue;
      const k=t.res.filter(x=>x[2]===opp.id&&x[1]==='W').length;add('records',k==={once:1,twice:2,'three times':3}[m[1]],`${t.cn} said to have beaten ${opp.cn} ${m[1]}, actual ${k}`);}}
  if(s.k==='record'&&s.facts&&s.pid!=null){for(const [st,v] of s.facts){const b=S.book[st];if(!b)continue;add('records',b[0]===s.pid&&String(b[1])===String(v),`record book for ${st}: holder ${b[0]===s.pid?'him':'someone else'} at ${b[1]}, story says ${v}`);}}
  {const m=text.match(/career that ran from (\d{4}) to (\d{4})/);if(m){const lastY=inSeason?S.y:S.y-1;add('ages',+m[2]===lastY,`"${m[0]}" written after the ${lastY} season`);const f=(s.facts||[]).find(x=>x[0]==='Seasons');if(f)add('ages',+f[1]===+m[2]-+m[1]+1,`${f[1]} seasons for a career from ${m[1]} to ${m[2]}`);}}
  /* ---------- clinches and eliminations ---------- */
  if(s.k==='clinch'&&one&&S.ph==='regular'){const r=clinchCheck(S,one,s.tag);add('clinch math',r.ok,`${one.cn} (${rec(one.w,one.l,one.t)}, ${one.rem} left) "${s.tag}": ${r.msg}`);
    const gl=[text.match(/with (\w+) (?:games? )?(?:left|to play|still to play)/),text.match(/(\w+) games? still to play/),text.match(/with (\w+) weeks? to spare/)].find(Boolean);
    if(gl)add('clinch math',num(gl[1])===one.rem,`${one.cn}: "${gl[0]}", actual ${one.rem} games left`);
    for(const f of (s.facts||[]))if(f[0]==='Games left')add('clinch math',+f[1]===one.rem,`facts: ${one.cn} games left ${f[1]}, actual ${one.rem}`);}
  /* ---------- trade reasons ---------- */
  if(s.k==='trade'&&s.trade){const X=s.trade,sameWeek=X.wk===S.wk+1&&X.ph===S.ph,tm=[T.get(X.a),T.get(X.b)];
    for(const sent of sentences(text)){const t=teamIn(sent)||(/^(Why|The case for|From)\b/.test(sent)?null:null);if(!t||!tm.includes(t))continue;
      let m;if((m=sent.match(/(\w+(?:-\w+)?) in the power rankings(?: at (\d+)–(\d+))?/))||(m=sent.match(/a team ranked (\w+(?:-\w+)?)(?: at (\d+)–(\d+))?/))){
        const side=t.id===X.a?X.ca:X.cb;const rk=ord(m[1]);
        if(m[2]!=null)add('trade reasons',+m[2]===side.recW&&+m[3]===side.recL,`${t.cn}: "${m[0]}", record at the trade ${side.recW}–${side.recL}`);
        add('trade reasons',rk===side.rank,`${t.cn}: "${m[0]}", power rank at the trade ${side.rank}`);
        if(/win now|playing for this season|window worth pushing|doesn't wait on the future/.test(sent))add('trade reasons',!(side.recL-side.recW>=2&&rk>16),`${t.cn} called a win-now team at ${side.recW}–${side.recL}, ranked ${rk}`);
        if(/started a rebuild/.test(sent))add('trade reasons',!(side.recW-side.recL>=2&&rk<=12),`${t.cn} said to be rebuilding at ${side.recW}–${side.recL}, ranked ${rk}`);}}
    if(sameWeek)for(const q of X.moved){const L=q.n.split(' ').slice(-1)[0];
      const m=text.match(new RegExp(`${esc(L)} \\(\\d+ OVR\\) (should step straight into the lineup|should start right away|walks in as the starter)|${esc(L)} \\(\\d+ OVR\\) (gets a chance to start)`));
      if(m)add('trade reasons',m[1]?q.rank<=q.start:q.rank<=q.start+1,`${q.n}: "${m[1]||m[2]}", but he is No. ${q.rank} at ${q.pos} on his new team (${q.start} start)`);}
    {const m=text.match(/(?:clears|frees up|takes) \$([\d.]+)M (?:in cap space|under the cap|off the books)/);if(m&&X.salDiff!=null){add('trade reasons',X.salDiff.some(v=>Math.abs(v-+m[1])<0.06),`"${m[0]}", contracts moved: ${X.salDiff.map(v=>'$'+v.toFixed(2)+'M').join(' / ')}`);}}}
}

/* clinch / elimination: search for a finish that contradicts the claim. Ties in the standings go against the claim
   (a clinch must survive every tiebreak; an elimination must hold even if every tiebreak goes the team's way). */
function clinchCheck(S,X,tag){const C=S.teams.filter(t=>t.conf===X.conf),games=S.left.filter(([h,a])=>C.some(t=>t.id===h||t.id===a));
  const W0=Object.fromEntries(C.map(t=>[t.id,t.w+t.t/2])),rem=Object.fromEntries(C.map(t=>[t.id,t.rem]));
  if(tag==='Division champs'){const D=C.filter(t=>t.div===X.div&&t.id!==X.id);const bad=D.filter(t=>W0[t.id]+rem[t.id]>=W0[X.id]&&(rem[t.id]+rem[X.id]>0||W0[t.id]>=W0[X.id]));
    return bad.length?{ok:false,msg:`${bad.map(t=>`${t.cn} (${t.w}–${t.l}, ${t.rem} left)`).join(', ')} can still finish level or ahead`}:{ok:true};}
  const elim=tag==='Eliminated';const ids=C.map(t=>t.id),dv=Object.fromEntries(C.map(t=>[t.id,t.div]));
  const inWith=(w,strict)=>{let a=0,divs=new Set(),lead=true;for(const y of ids){if(y===X.id)continue;const ahead=strict?w[y]>w[X.id]:w[y]>=w[X.id];if(dv[y]===dv[X.id]&&ahead)lead=false;if(ahead){a++;divs.add(dv[y]);}}return lead||a-divs.size<=2;};
  const rnd=seeded(X.id*7919+S.y*31+S.wk);
  /* X wins out (elimination) or loses out (clinch); the other games are tried greedily, then at random with a lean */
  const play=mode=>{const w={...W0};for(const [h,a] of games){if(h===X.id||a===X.id){const xw=elim;const o=h===X.id?a:h;if(xw)w[X.id]++;else if(w[o]!=null)w[o]++;continue;}
      const hh=w[h]!=null,aa=w[a]!=null;if(!hh&&!aa)continue;if(!hh){if(mode===0?!elim:rnd()<.5)w[a]++;continue;}if(!aa){if(mode===0?!elim:rnd()<.5)w[h]++;continue;}
      let pickH;if(mode===0){/* greedy: for an elimination, wins go to teams already out of reach or far behind; for a clinch, to teams just below X */
        const tx=W0[X.id]+(elim?rem[X.id]:0),score=y=>elim?(w[y]>tx?2:-(tx-w[y])):(w[y]<=tx?-(tx-w[y]):-99);pickH=score(h)>=score(a);}else pickH=rnd()<.5;
      if(pickH)w[h]++;else w[a]++;}return w;};
  for(let i=0;i<4000;i++){const w=play(i===0?0:1);const ok=elim?inWith(w,true):inWith(w,false);if(elim&&ok)return {ok:false,msg:'a finish exists where it still makes the playoffs'};if(!elim&&!ok)return {ok:false,msg:'a finish exists where it misses the playoffs'};}
  return {ok:true};}

async function run(ctx){
  const seeds=ctx.seeds||[31,77,5],seasons=ctx.seasons||4,t0=Date.now();const out={kinds:{},stories:0,byKind:{}};const problems=[];
  for(const seed of seeds){const c=loadGame(ctx.file,seed),E=c.E;E('generateLeague()');E('G.user=5');E(SNAP);
    const made=new Map();c.__made=made;
    /* catch every story as it is written, with the league as it stood */
    E(`(()=>{const o=mkStory;globalThis.mkStory=function(x){const s=o.apply(this,arguments);try{const k=__snapTeams();let tr=null;
      if(s.k==='trade'&&s.tx!=null){const X=(G.tx||[]).find(t=>t.id===s.tx);if(X&&X.ctx){const C=X.ctx;const wins=(tid,wk)=>{let w=0,l=0;G.sched.slice(0,Math.max(0,wk-1)).forEach(W=>W.forEach(g=>{if(!g.played||(g.h!==tid&&g.a!==tid))return;const me=g.h===tid?g.hs:g.as,op=g.h===tid?g.as:g.hs;if(me>op)w++;else if(me<op)l++;}));return [w,l];};
        const regWk=C.ph==='regular'?C.wk:0,ra=C.ph==='regular'?wins(X.a,C.wk):[C.a.w,C.a.l],rb=C.ph==='regular'?wins(X.b,C.wk):[C.b.w,C.b.l];
        const moved=[...X.ga.pl.map(q=>({...q,to:X.b})),...X.gb.pl.map(q=>({...q,to:X.a}))].map(q=>{const R=G.players.filter(p=>p.tid===q.to&&p.pos===q.pos).sort((a,b)=>b.ovr-a.ovr);return {n:q.n,pos:q.pos,rank:R.findIndex(p=>p.id===q.id)+1||99,start:POS[q.pos].start};});
        const sal=(S,side)=>S.pl.reduce((s,q)=>{const z=side.find(y=>y.id===q.id);return s+(z?z.sal:0);},0);
        const dA=sal(X.ga,C.pa)-sal(X.gb,C.pb),dB=sal(X.gb,C.pb)-sal(X.ga,C.pa);
        tr={a:X.a,b:X.b,wk:C.wk,ph:C.ph,ca:{recW:ra[0],recL:ra[1],rank:C.a.rank},cb:{recW:rb[0],recL:rb[1],rank:C.b.rank},moved,salDiff:[dA,dB]};}}
      __made.set(s.id,{k,trade:tr,s:{k:s.k,tag:s.tag,h:s.h,dek:s.dek,body:(s.body||[]).slice(),facts:s.facts,tids:s.tids,pid:s.pid}});}catch(e){__made.set(s.id,{err:String(e&&e.stack||e)});}return s;};})()`);
    const checked=new Set();
    const sweep=()=>{const ids=E(`[...(G.offNews||[]),...(G.news||[]),...(G.recaps||[]).flatMap(r=>r.stories||[])].map(x=>x&&x.id)`);
      for(const id of ids){if(id==null||checked.has(id))continue;checked.add(id);const m=made.get(id);if(!m)continue;if(m.err){problems.push('story snapshot failed: '+m.err.slice(0,200));continue;}
        const S=E(`__snapGet(${JSON.stringify(m.k)})`);if(!S)continue;out.stories++;out.byKind[m.s.k]=(out.byKind[m.s.k]||0)+1;m.s.trade=m.trade;checkStory(m.s,S,out);}
      made.clear();E('__snapDrop()');};
    /* check after every week, so the snapshots stay small */
    E(`(()=>{const pw=playWeek;globalThis.playWeek=function(){const r=pw.apply(this,arguments);try{__sweep();}catch(e){}return r;};for(const f of ['playRound','finishAwards','startOffseason','afterResign','resolveFA','goToDraft','autoDraftAll','kickoff']){if(typeof globalThis[f]!=='function')continue;const o=globalThis[f];globalThis[f]=function(){const r=o.apply(this,arguments);try{__sweep();}catch(e){}return r;};}})()`.replace(/__sweep\(\)/g,'globalThis.__sweepHost()'));
    c.__sweepHost=sweep;
    const errs=playSeasons(c,seasons,()=>sweep());sweep();
    errs.forEach(e=>problems.push(`seed ${seed}: ${e}`));ctx.log&&ctx.log(`seed ${seed}: ${out.stories} stories checked so far`);}
  const K=out.kinds;let fails=0,claims=0;for(const k in K){claims+=K[k].checked;fails+=K[k].failed;for(const e of K[k].examples)problems.push(`${k}: ${e}`);}
  const per=Object.keys(K).sort().map(k=>`${k} ${K[k].failed?K[k].failed+' wrong of ':''}${K[k].checked}`).join(', ');
  return {pass:!fails&&!problems.length,summary:`${out.stories} stories, ${claims} claims checked against the game (${per}): ${fails} wrong`,problems,details:{...out,seconds:Math.round((Date.now()-t0)/1000)}};
}
module.exports={name:'stories',title:'Story facts checked against the game',run};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html'),seasons:+(process.env.SEASONS||3),log:console.log}).then(r=>{console.log(r.summary);r.problems.forEach(p=>console.log(' - '+p));if(process.env.OUT)require('fs').writeFileSync(process.env.OUT,JSON.stringify(r,null,1));process.exit(0);});
