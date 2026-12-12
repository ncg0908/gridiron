#!/usr/bin/env node
/* Gridiron Football League test suite. One command:  npm test   (or: node tests/run.js)
   Options:
     --only a,b      run just these suites
     --quick         the quick tier, run on every pull request: everything that can break a save or a game result (load, same
                     results from the same seed, box score totals, save and old-save loading, the story fact checks, one season of
                     autoplay) and real-browser pictures of a small core set of screens, plus any screen with no saved picture yet
     --screens a,b   with --quick, also take pictures of these screens (the ones a change touches)
     --baseline      save this run as the new baseline (tests/baseline.json and tests/BASELINE.md)
     --update-screens  save new screen snapshots (after an intended look change)
     --jobs N        how many suites run at once (default 4)
     --shard K/N     run only the K-th of N groups of suites (GitHub runs the groups side by side: 4 for the full suite, 2 quick)
   Suites that compare with the baseline (live field, text, same seed) fail when something got worse.
   The browser suite needs Chromium (Playwright); where there is none it is reported as SKIP, not PASS, and on
   GitHub Actions (CI=true) a missing browser is a failure. */
'use strict';
const path=require('path'),fs=require('fs'),{spawn}=require('child_process');
const ROOT=path.join(__dirname,'..'),FILE=path.join(ROOT,'index.html'),BASE=path.join(__dirname,'baseline.json');
/* longest first, so the slow suites start straight away and the short ones fill in around them */
const ORDER=['taps','autoplay','browser','screens','text','stories','save','live','sameseed','load','boxscore','looks'];
/* four groups that take about the same time (taps and autoplay are each about 10 minutes on their own) */
const SHARDS=[['taps','load','boxscore'],['autoplay','sameseed','stories'],['browser','live'],['screens','text','save','looks']];
const QUICK=['browser','stories','autoplay','sameseed','boxscore','save','load'],QSHARDS=[['browser','load','save'],['stories','autoplay','sameseed','boxscore']];
const args=process.argv.slice(2),has=f=>args.includes(f),val=f=>{const i=args.indexOf(f);return i>=0?args[i+1]:null;};
const quick=has('--quick');
function ctxFor(name,baseline){const c={file:FILE,quick};
  if(name==='autoplay')c.seasons=quick?1:10;if(name==='browser'&&val('--screens'))c.screens=val('--screens');if(name==='live')c.games=quick?2:4;if(name==='boxscore')c.games=quick?9:18;if(name==='taps')c.taps=quick?120:300;if(name==='stories'){c.seasons=quick?2:4;if(quick)c.seeds=[31,77];}
  if(name==='screens'||name==='browser')c.updateScreens=has('--update-screens');
  if(baseline&&baseline.suites&&baseline.suites[name])c.baseline=baseline.suites[name];c.log=m=>process.stderr.write(`[${name}] ${m}\n`);return c;}
if(has('--child')){const name=val('--child');const mod=require('./suites/'+name+'.js');const baseline=fs.existsSync(BASE)&&!has('--baseline')?JSON.parse(fs.readFileSync(BASE,'utf8')):null;
  const t0=Date.now();mod.run(ctxFor(name,mod.compare?baseline:null)).then(r=>{r.seconds=Math.round((Date.now()-t0)/1000);r.title=mod.title;process.stdout.write('\u0000RESULT'+JSON.stringify(r));process.exit(0);})
    .catch(e=>{process.stdout.write('\u0000RESULT'+JSON.stringify({pass:false,title:mod.title,summary:'crashed: '+e.message,problems:[String(e.stack||e)]}));process.exit(0);});return;}
(async()=>{
  const only=val('--only'),shard=val('--shard');let list=only?only.split(','):quick?QUICK:ORDER;const SH=quick&&!only?QSHARDS:SHARDS;const jobs=+(val('--jobs')||4);
  if(shard){const [k,n]=shard.split('/').map(Number);if(n!==SH.length||!(k>=1&&k<=n)){console.error(`--shard takes K/${SH.length}`);process.exit(2);}list=list.filter(x=>SH[k-1].includes(x));}
  if(!fs.existsSync(FILE)){console.error('index.html is missing: run npm run build');process.exit(2);}
  try{require.resolve('jsdom');}catch(e){console.error('jsdom is missing: run npm install');process.exit(2);}
  console.log(`Gridiron tests${quick?' (quick)':''}: ${list.join(', ')}`);const t0=Date.now();const results={};
  const runOne=name=>new Promise(res=>{const ch=spawn(process.execPath,['--max-old-space-size=4096',__filename,'--child',name,...args.filter(a=>a==='--quick'||a==='--update-screens'||a==='--baseline'),...(val('--screens')?['--screens',val('--screens')]:[])],{stdio:['ignore','pipe','inherit']});
    let out='';ch.stdout.on('data',d=>out+=d);ch.on('close',code=>{const i=out.indexOf('\u0000RESULT');let r;try{r=JSON.parse(out.slice(i+7));}catch(e){r={pass:false,summary:'no result (exit '+code+')',problems:[out.slice(-500)]};}
      results[name]=r;console.log(`${r.skipped?'SKIP':r.pass?'PASS':'FAIL'}  ${name.padEnd(9)} ${r.summary}  (${r.seconds??'?'}s)`);if(!r.pass)for(const p of (r.problems||[]).slice(0,8))console.log('        - '+String(p).slice(0,300));res();});});
  const queue=[...list];const workers=Array.from({length:Math.min(jobs,queue.length)},async()=>{while(queue.length)await runOne(queue.shift());});await Promise.all(workers);
  const ok=list.every(n=>results[n]&&results[n].pass);const secs=Math.round((Date.now()-t0)/1000);
  const skipped=list.filter(n=>results[n]&&results[n].skipped);
  console.log(`\n${ok?'ALL PASSED':'FAILED'}${skipped.length?' ('+skipped.length+' skipped here: '+skipped.join(', ')+')':''} in ${Math.floor(secs/60)}m ${secs%60}s`);
  const commit=(()=>{try{return require('child_process').execSync('git rev-parse --short HEAD',{cwd:ROOT}).toString().trim();}catch(e){return '?';}})();
  const record={date:new Date().toISOString(),commit,quick,seconds:secs,suites:{}};for(const n of list)record.suites[n]=results[n];
  fs.mkdirSync(path.join(__dirname,'results'),{recursive:true});fs.writeFileSync(path.join(__dirname,'results','latest.json'),JSON.stringify(record,null,1));
  if(has('--baseline')){const prev=fs.existsSync(BASE)?JSON.parse(fs.readFileSync(BASE,'utf8')):{suites:{}};for(const n of list)prev.suites[n]=results[n];prev.date=record.date;prev.commit=commit;
    fs.writeFileSync(BASE,JSON.stringify(prev,null,1));fs.writeFileSync(path.join(__dirname,'BASELINE.md'),require('./lib/report.js').markdown(prev));console.log('baseline saved to tests/baseline.json and tests/BASELINE.md');}
  process.exit(ok?0:1);
})();
