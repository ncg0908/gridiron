/* Screen snapshots at phone sizes. This container has no real browser (and the test suite must not
   install one), so true screenshots can't be taken here. Instead, every main screen is opened in the real
   page at three iPhone sizes, and for every element on it the suite records which style wins for every
   property (see lib/cascade.js), plus the text and structure. Those records are kept in
   tests/baseline/screens and compared on every run: any element whose final style, text or place changes
   is reported. That is what proves a style clean-up changed nothing. Real screenshots can be taken on a
   computer with Playwright: node tests/screenshots.js (not run here). */
'use strict';
const path=require('path'),fs=require('fs'),zlib=require('zlib'),crypto=require('crypto');
const {boot,newLeague,sleep}=require('../lib/dom.js');const {snapshot}=require('../lib/cascade.js');
const SIZES=[[375,667,'iPhone SE'],[390,844,'iPhone 14'],[430,932,'iPhone 14 Pro Max']];
const DIR=path.join(__dirname,'../baseline/screens');
async function screens(P){
  /* each entry: name, how to get there */
  const tab=v=>async()=>{await closeBoard(P);P.w.eval('UI.sheet=null;UI.sheetStack=[];UI.live=null;UI.coverOpen=false');const t=P.buttons().find(b=>b.dataset.act==='tab'&&b.dataset.v===v);if(t)await P.press(t,3000);};
  const first=a=>async()=>{const b=P.find(a);if(b)await P.press(b,3000);};
  return [['home',tab('home')],['home-games',async()=>{await tab('home')();const b=P.buttons().find(x=>x.dataset.act==='homeTab'&&x.dataset.v==='games');if(b)await P.press(b);}],
    ['team',tab('team')],['market',tab('market')],['league',tab('league')],['history',tab('history')],
    ['player-card',async()=>{await tab('team')();await first('player')();}],['team-page',async()=>{await tab('league')();await first('team')();}],
    ['story',async()=>{await tab('home')();await first('story')();}],['box-score',async()=>{await tab('league')();await first('game')();}]];
}
/* the league scoreboard that opens after a week is played covers the page: close it, so a snapshot shows its own screen
   (whether it was still open used to depend on timing) */
async function closeBoard(P){if(P.w.eval("(()=>{try{if(typeof sbRun!=='undefined'&&sbRun){sbClose();return true;}}catch(e){}return false;})()"))await sleep(450);}
function digest(s){return crypto.createHash('sha1').update(JSON.stringify(s)).digest('hex').slice(0,12);}
function diff(a,b){const out=[];const A=new Map(a.elements.map(e=>[e.path,e])),B=new Map(b.elements.map(e=>[e.path,e]));
  for(const [p,e] of A){const f=B.get(p);if(!f){out.push('gone: '+p);continue;}if(e.text!==f.text)out.push(`text: ${p}: "${e.text}" -> "${f.text}"`);
    for(const layer of ['style','states']){const x=e[layer],y=f[layer];const keys=new Set([...Object.keys(x),...Object.keys(y)]);
      for(const k of keys){const u=JSON.stringify(x[k]),v=JSON.stringify(y[k]);if(u!==v)out.push(`${layer==='style'?'':'state '}${k}: ${p}: ${u} -> ${v}`);}}}
  for(const p of B.keys())if(!A.has(p))out.push('new: '+p);
  if(JSON.stringify(a.atRules)!==JSON.stringify(b.atRules))out.push('@-rules (keyframes, fonts) changed');return out;}
async function run(ctx){
  const update=!!ctx.updateScreens||!fs.existsSync(DIR);const problems=[],out={screens:{}};
  for(const [w,h,label] of SIZES){
    const P=boot(ctx.file,{seed:61,width:w,height:h});
    try{
      await sleep(1500);const env={width:w,height:h};
      const title=snapshot(P.d,env);const list=[['title',null]];
      await newLeague(P);const wc=P.find('welcomeClose');if(wc)await P.press(wc);
      for(let i=0;i<2;i++){await closeBoard(P);const b=P.find('play');if(b)await P.press(b,15000);}
      await closeBoard(P);
      const snaps={title};for(const [name,go] of await screens(P)){await go();await sleep(200);snaps[name]=snapshot(P.d,env);}
      for(const name in snaps){const key=`${name}@${w}x${h}`,file=path.join(DIR,key+'.json.gz'),s=snaps[name];
        out.screens[key]={elements:s.elements.length,digest:digest(s)};
        if(update){fs.mkdirSync(DIR,{recursive:true});fs.writeFileSync(file,zlib.gzipSync(JSON.stringify(s)));}
        else if(!fs.existsSync(file))problems.push(key+': no saved snapshot to compare with');
        else{const old=JSON.parse(zlib.gunzipSync(fs.readFileSync(file)));const d=diff(old,s);out.screens[key].changes=d.length;if(d.length){problems.push(`${key}: ${d.length} differences, e.g. ${d.slice(0,3).join(' | ')}`);out.screens[key].examples=d.slice(0,20);}}}
      if(P.errs.length)problems.push(`${label}: page errors: ${P.errs.slice(0,2).join(' / ')}`);
    }catch(e){problems.push(label+' crashed: '+String(e.stack||e).split('\n').slice(0,2).join(' | '));}
    P.close();
  }
  out.mode=update?'saved new snapshots':'compared with saved snapshots';
  out.realScreenshots='not taken: there is no browser in this environment (run node tests/screenshots.js on a computer with Playwright)';
  const n=Object.keys(out.screens).length;
  return {pass:!problems.length,summary:`${n} screen snapshots (${SIZES.length} phone sizes), ${out.mode}${problems.length?', '+problems.length+' screens differ':''}; real screenshots not possible here`,problems,details:out};
}
module.exports={name:'screens',title:'Every main screen at phone sizes',run};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html'),updateScreens:!!process.env.UPDATE}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,5000));process.exit(0);});
