/* "Bad text" scan. Two parts:
   1. Every story the league writes in a full season and offseason (rendered with the same function the
      story screen uses), every play-by-play line of every game, and every headline.
   2. The real page: each main tab and each of its sub-tabs, plus player, team, game and story screens,
      read from the screen itself.
   Any NaN / undefined / null / [object] / leftover markup fails. Grammar slips are counted and compared
   with the baseline: more than the baseline fails. */
'use strict';
const path=require('path');const {loadGame,playSeasons}=require('../lib/vmgame.js');const {boot,newLeague,sleep}=require('../lib/dom.js');const T=require('../lib/text.js');const {JSDOM}=require('jsdom');
const SUBS=['homeTab','teamTab','myTab','dtab','ptab','offTab','faTab','gameTab','bkTab','drTab','histView','seg','recScope','liveTab','tview','txf','bkSide','asgSide'];
async function storiesPart(ctx){
  const c=loadGame(ctx.file,ctx.seed||31),E=c.E;E('generateLeague()');E('G.user=5');
  const found={};let stories=0,lines=0;
  const scan=()=>{const ids=E(`[...(G.offNews||[]),...(G.news||[]),...(G.recaps||[]).flatMap(r=>r.stories||[])].map(x=>x.id)`);
    for(const id of new Set(ids)){if(c.__seen&&c.__seen.has(id))continue;(c.__seen=c.__seen||new Set()).add(id);let h='';try{c.__id=id;h=E('storySheet({id:__id})');}catch(e){T.merge(found,{['broken: story did not render']:{kind:'broken',name:'story did not render',count:1,examples:['story '+id+': '+e.message]}});continue;}
      stories++;const frag=JSDOM.fragment('<div>'+h+'</div>');T.merge(found,T.check(T.domTexts(frag.firstChild),'story '+id));
      const raw=E(`(()=>{const x=findStory(__id)||[...(G.offNews||[]),...(G.news||[])].find(s=>s&&s.id===__id);return x?{h:x.h,run:[x.dek,...(x.body||[]),...(x.quotes||[]).map(q=>q&&q[2])].filter(t=>typeof t==='string')}:null})()`);
      if(raw){T.merge(found,T.check([raw.h],'headline '+id,T.PROSE_RULES));T.merge(found,T.check(raw.run,'story '+id,T.RUNNING_RULES));}}};
  playSeasons(c,1,()=>{scan();
    const txt=E(`G.sched.flat().filter(g=>g.plays).flatMap(g=>g.plays.map(p=>p.txt))`);lines+=txt.length;T.merge(found,T.check(txt,'play'));});
  scan();
  return {found,stories,lines};
}
async function screensPart(ctx){
  const P=boot(ctx.file,{seed:ctx.seed||31});const found={};const seen=new Set();let screens=0;
  const grab=label=>{const t=T.domTexts(P.d.body);const sig=label+'#'+t.length;if(seen.has(sig))return;seen.add(sig);screens++;T.merge(found,T.check(t,label));};
  const closeAll=()=>P.w.eval('UI.sheet=null;UI.sheetStack=[];UI.live=null;UI.coverOpen=false;render()');
  try{
    await newLeague(P);grab('home (week 1)');const wc=P.find('welcomeClose');if(wc)await P.press(wc);
    for(let w=0;w<3;w++){const b=P.find('play');if(b)await P.press(b,15000);}
    for(const tab of ['home','team','market','league','history']){
      closeAll();const t=P.buttons().find(b=>b.dataset.act==='tab'&&b.dataset.v===tab);if(!t)continue;await P.press(t,3000);grab(tab);
      for(const sub of SUBS){const vals=[...new Set(P.buttons().filter(b=>b.dataset.act===sub).map(b=>b.dataset.v))];
        for(const v of vals){const b=P.buttons().find(x=>x.dataset.act===sub&&x.dataset.v===v);if(!b)continue;await P.press(b,3000);grab(tab+' / '+sub+'='+v);}}
      for(const kind of ['player','team','game','story','boxTeam']){const bs=P.buttons().filter(b=>b.dataset.act===kind).slice(0,4);
        for(let i=0;i<bs.length;i++){const b=P.buttons().filter(x=>x.dataset.act===kind)[i];if(!b)break;await P.press(b,3000);grab(tab+' / '+kind);closeAll();await sleep(150);const t2=P.buttons().find(b=>b.dataset.act==='tab'&&b.dataset.v===tab);if(t2)await P.press(t2,2000);}}
    }
  }catch(e){T.merge(found,{['broken: screen scan crashed']:{kind:'broken',name:'screen scan crashed',count:1,examples:[String(e.message)]}});}
  const errs=P.errs.slice();P.close();return {found,screens,errs};
}
async function run(ctx){
  const a=await storiesPart(ctx);ctx.log&&ctx.log(`  ${a.stories} stories, ${a.lines} play lines read`);
  const b=await screensPart(ctx);ctx.log&&ctx.log(`  ${b.screens} screens read`);
  const all=T.merge(T.merge({},a.found),b.found);const counts={};for(const k in all)counts[k]=all[k].count;
  const problems=[];const base=ctx.baseline&&ctx.baseline.details&&ctx.baseline.details.counts||null;
  for(const k in all){if(all[k].kind==='broken')problems.push(`${k}: ${all[k].count} (e.g. ${all[k].examples[0]})`);else if(base&&all[k].count>(base[k]||0))problems.push(`${k}: ${all[k].count}, baseline ${base[k]||0} (e.g. ${all[k].examples[0]})`);}
  if(b.errs.length)problems.push('page errors: '+b.errs.slice(0,3).join(' / '));
  const broken=Object.values(all).filter(x=>x.kind==='broken').reduce((s,x)=>s+x.count,0),gram=Object.values(all).filter(x=>x.kind==='grammar').reduce((s,x)=>s+x.count,0);
  return {pass:!problems.length,summary:`${a.stories} stories, ${a.lines} play lines and ${b.screens} screens read: ${broken} broken, ${gram} grammar slips`,problems,details:{stories:a.stories,playLines:a.lines,screens:b.screens,counts,findings:all,pageErrors:b.errs}};
}
module.exports={name:'text',title:'Bad-text scan of on-screen text',run,compare:true};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html'),log:console.log}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,9000));process.exit(0);});
