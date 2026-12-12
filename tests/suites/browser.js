/* Real browser (Chromium through Playwright). Two checks the page-model suites can't make:
   1. Pixel screenshots (what the screen shows) of every main screen at three iPhone sizes, compared with saved pictures in
      tests/baseline/pixels. A screen fails when more than 0.1% of its pixels differ noticeably. Also: every draft grade
      badge keeps its grade colour, and the beach (out of a job) fills the quiet screen and keeps its size when a call comes.
   2. Live-game speed with the CPU slowed down 4 times (Chrome's own throttling, roughly an older iPhone):
      how long each play takes to prepare, and the frame rate of the field in clear weather, rain and snow.
   Needs Playwright and its Chromium. Where there is none (the machine this suite was written on has no
   browser and must not install one) the suite is reported as SKIPPED, never as passed. On GitHub Actions
   (.github/workflows/test.yml) Chromium is installed and the suite must run: CI=true turns a missing browser
   into a failure. When there are no saved pictures yet (or with --update-screens) it saves new ones, and the
   same for the speed numbers (tests/baseline/browser-speed.json): later runs are held to them. Rain and snow
   are measured and held to their first-run numbers; clear weather must also reach 30 frames a second. */
'use strict';
const path=require('path'),fs=require('fs'),zlib=require('zlib');
const SIZES=[[375,667,'iPhone SE'],[390,844,'iPhone 14'],[430,932,'iPhone 14 Pro Max']];
const DIR=path.join(__dirname,'../baseline/pixels');
/* the quick tier takes pictures at the 390-wide size: these core screens, any screen named with --screens, and any screen that has no
   saved picture yet at any size (so a screen a change adds always gets checked and saved); no speed test. The full suite takes every screen at every size. */
const CORE=['home','team','player-card','league','box-score'];
const PIX_TOL=0.001;            /* share of pixels that may differ */
const CH_TOL=40;                /* a pixel differs when any colour channel moves by more than this (0-255) */
const FPS_MIN=30,PREP_MAX=1500; /* with the CPU slowed 4 times, in clear weather: median frame rate at least 30, median prep under 1.5 s */
const SPEED_FILE=path.join(__dirname,'../baseline/browser-speed.json');   /* the first run's speed numbers; later runs may not fall more than this far behind them: */
const FPS_DROP=.8,PREP_GROW=1.3,PREP_SLACK=30;   /* frame rate at least 80% of it, prep time at most 30% (plus 30 ms) over it */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));

/* ---- a small PNG reader (8-bit RGB or RGBA, as Chromium writes them) ---- */
function readPng(buf){
  let p=8,w=0,h=0,ct=0,bd=0;const idat=[];
  while(p<buf.length){const len=buf.readUInt32BE(p),type=buf.toString('ascii',p+4,p+8),data=buf.subarray(p+8,p+8+len);p+=12+len;
    if(type==='IHDR'){w=data.readUInt32BE(0);h=data.readUInt32BE(4);bd=data[8];ct=data[9];if(data[12])throw new Error('interlaced PNG');}
    else if(type==='IDAT')idat.push(data);else if(type==='IEND')break;}
  if(bd!==8||(ct!==2&&ct!==6))throw new Error(`unsupported PNG (depth ${bd}, colour type ${ct})`);
  const bpp=ct===6?4:3,stride=w*bpp,raw=zlib.inflateSync(Buffer.concat(idat)),out=Buffer.alloc(w*h*4);let prev=Buffer.alloc(stride),cur;
  for(let y=0;y<h;y++){const f=raw[y*(stride+1)];cur=Buffer.from(raw.subarray(y*(stride+1)+1,(y+1)*(stride+1)));
    for(let x=0;x<stride;x++){const a=x>=bpp?cur[x-bpp]:0,b=prev[x],c=x>=bpp?prev[x-bpp]:0;
      if(f===1)cur[x]=(cur[x]+a)&255;else if(f===2)cur[x]=(cur[x]+b)&255;else if(f===3)cur[x]=(cur[x]+((a+b)>>1))&255;
      else if(f===4){const pp=a+b-c,pa=Math.abs(pp-a),pb=Math.abs(pp-b),pc=Math.abs(pp-c);cur[x]=(cur[x]+(pa<=pb&&pa<=pc?a:pb<=pc?b:c))&255;}}
    for(let x=0;x<w;x++){const o=(y*w+x)*4;out[o]=cur[x*bpp];out[o+1]=cur[x*bpp+1];out[o+2]=cur[x*bpp+2];out[o+3]=bpp===4?cur[x*bpp+3]:255;}prev=cur;}
  return {w,h,px:out};
}
function comparePng(a,b){
  const A=readPng(a),B=readPng(b);if(A.w!==B.w||A.h!==B.h)return {sizeChanged:`${A.w}x${A.h} -> ${B.w}x${B.h}`,share:1};
  let n=0,minY=1e9,maxY=-1;for(let i=0;i<A.px.length;i+=4){if(Math.abs(A.px[i]-B.px[i])>CH_TOL||Math.abs(A.px[i+1]-B.px[i+1])>CH_TOL||Math.abs(A.px[i+2]-B.px[i+2])>CH_TOL){n++;const y=(i/4/A.w)|0;if(y<minY)minY=y;if(y>maxY)maxY=y;}}
  return {share:n/(A.w*A.h),pixels:n,rows:n?`${minY}-${maxY}`:''};
}

/* the same random numbers on every run, as in the other suites */
const SEED_SCRIPT=seed=>`(()=>{let s=${seed}|0;Math.random=()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};})();`;

async function click(page,sel,wait=700){const l=page.locator(sel).first();if(!(await l.count()))return false;await l.click({timeout:5000}).catch(()=>{});await page.waitForTimeout(wait);return true;}
async function settle(page,max=20000){const t0=Date.now();let last='';while(Date.now()-t0<max){const s=await page.evaluate(()=>{try{return G.year+'|'+G.phase+'|'+G.week+'|'+document.body.textContent.length+'|'+!!document.querySelector('.pg-ov');}catch(e){return '';}});if(s===last&&!s.endsWith('true'))return;last=s;await page.waitForTimeout(400);}}
async function newLeague(page){
  await page.waitForTimeout(1500);
  await page.getByText('Start your dynasty').first().click();await page.waitForTimeout(800);
  const ins=page.locator('input');await ins.nth(0).fill('Test');await ins.nth(1).fill('Owner');
  await click(page,'[data-act=gmDone]',800);await click(page,'[data-act=randTeam]',9000);
  for(let i=0;i<2;i++)await click(page,'[data-act=slotSel]',1500);
  await click(page,'[data-act=welcomeClose]',600);
  const ph=await page.evaluate(()=>G.phase);if(ph!=='regular')throw new Error('new league did not reach the regular season: '+ph);
}
/* the league scoreboard that opens after a week is played covers the whole page: close it (and wait for it to leave) */
const closeBoard=async page=>{const open=await page.evaluate(()=>{try{if(typeof sbRun!=='undefined'&&sbRun){sbClose();return true;}}catch(e){}return false;});if(open)await page.waitForTimeout(500);};
const reset=async page=>{await closeBoard(page);await page.evaluate(()=>{UI.sheet=null;UI.sheetStack=[];UI.live=null;UI.coverOpen=false;if(G.jobsFx){G.jobs=null;delete G.jobsFx;}if(window.__chfx){const o=JSON.parse(window.__chfx);G.phase=o.phase;G.champ=o.champ;G.po=o.po;G.celeb=o.celeb;G.history=o.hist;const c=document.getElementById('champ');if(c)c.remove();delete window.__chfx;}if(window.__gmfx){const g=userGM(),o=JSON.parse(window.__gmfx);g.repH=o.repH;g.rep=o.rep;g.ovr=o.ovr;g.sk=o.sk;delete window.__gmfx;}try{render();}catch(e){}});await page.waitForTimeout(300);};
/* a GM career with something in it: three seasons of reputation history, points in the bank (some about to expire), two areas raised */
const gmFixture=page=>page.evaluate(()=>{const g=userGM(),S=skState(g);if(window.__gmfx)return;window.__gmfx=JSON.stringify({repH:g.repH||null,rep:g.rep,ovr:g.ovr,sk:S});
  g.repH=[{y:G.year-3,v:56,d:6,why:['10 wins with a roster expected to win 8','won the division']},{y:G.year-2,v:64,d:8,why:['11 wins with a roster expected to win 9','won the division','2 playoff wins']},{y:G.year-1,v:59,d:-5,why:['6 wins with a roster expected to win 9','early success fades a little each year']}];
  g.rep=59;g.ovr=repToOvr(59);S.bank=[{y:G.year-2,n:2},{y:G.year,n:3}];S.lv.dr=2;S.lv.dev=1;S.sp=4;});
/* Job offers at the end of a contract: your own team and two others */
const jobsFixture=page=>page.evaluate(()=>{UI.sheet=null;UI.sheetStack=[];const o=G.teams.filter(t=>t.id!==G.user).slice(0,2).map(t=>t.id);
  G.jobs={y:G.year,from:G.user,rz:62,tr:2,offers:[{tid:G.user,kind:'stay',yrs:4,pts:3},{tid:o[0],kind:'open',yrs:5,pts:5,vac:{why:'exp',old:null,ten:3,rec:''}},{tid:o[1],kind:'open',yrs:3,pts:2,vac:{why:'ret',old:null,ten:0,rec:''}}],ten:3,nv:2,nh:0};G.jobsFx=1;
  jobsWrite();UI.jobView=null;render();});
/* your team has just won the Gridiron Bowl: the champions screen, before Raise the trophy */
const champFixture=page=>page.evaluate(()=>{window.__chfx=JSON.stringify({phase:G.phase,champ:G.champ??null,po:G.po??null,celeb:G.celeb??null,hist:G.history||[]});
  const t=T(G.user),o=G.teams.find(x=>x.id!==G.user&&x.conf!==t.conf)||G.teams.find(x=>x.id!==G.user),r=roster(G.user),p=r.find(x=>x.pos==='RB')||r[0],S={};
  G.teams.forEach(x=>(S[x.conf]=S[x.conf]||[]).push(x.id));S[t.conf]=[G.user].concat(S[t.conf].filter(i=>i!==G.user));
  G.po={seeds:S,rounds:[[],[],[],[{h:G.user,a:o.id,hs:34,as:3,w:G.user,l:o.id,played:true,neutral:true,box:[[p.id,1,{car:44,rY:243,rT:1}]]}]]};
  G.history=[{year:G.year,champ:G.user,ru:o.id}].concat(G.history||[]);G.champ=G.user;G.phase='done';G.celeb={};render();});
/* opens the first matching item even when it sits off screen or in a hidden list, the way the page-model tests do */
async function domClick(page,sel,wait=900){const ok=await page.evaluate(s=>{const e=document.querySelector(s);if(!e)return false;e.click();return true;},sel);if(!ok)throw new Error('nothing to open: '+sel);await page.waitForTimeout(wait);}
const SCREENS=[['home',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=home]');}],
  ['home-games',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=home]');await click(p,'[data-act=homeTab][data-v=games]');}],
  ['team',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=team]');}],
  ['market',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=market]');}],
  ['league',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=league]');}],
  ['history',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=history]');}],
  ['player-card',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=team]');await domClick(p,'[data-act=player]');}],
  ['team-page',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=league]');await domClick(p,'#main [data-act=team]');}],
  ['story',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=home]');await click(p,'[data-act=homeTab][data-v=news]');await domClick(p,'[data-act=story]');}],
  ['gm-profile',async p=>{await reset(p);await gmFixture(p);await click(p,'[data-act=tab][data-v=team]');await domClick(p,'#main [data-act=gm]');}],
  ['gm-profile-end',async p=>{await reset(p);await gmFixture(p);await click(p,'[data-act=tab][data-v=team]');await domClick(p,'#main [data-act=gm]');await p.evaluate(()=>{const e=document.getElementById('sheetPanel');if(e)e.scrollTop=e.scrollHeight;});}],
  ['skill-sheet',async p=>{await reset(p);await gmFixture(p);await click(p,'[data-act=tab][data-v=team]');await domClick(p,'#main [data-act=gm]');await domClick(p,'[data-act=skills]');}],
  ['job-offers',async p=>{await reset(p);await jobsFixture(p);await p.waitForTimeout(600);}],
  ['job-offer',async p=>{await reset(p);await jobsFixture(p);await p.waitForTimeout(400);await domClick(p,'.jo-card[data-act=jobView]');}],
  ['champ',async p=>{await reset(p);await champFixture(p);await p.waitForTimeout(2500);}],
  ['box-score',async p=>{await reset(p);await click(p,'[data-act=tab][data-v=home]');await click(p,'[data-act=homeTab][data-v=games]');await domClick(p,'[data-act=game]');}]];

async function shot(page){
  await page.waitForTimeout(400);
  /* what the phone screen shows (a full-page picture came out about 3,700 px tall, mostly empty) */
  return page.screenshot({fullPage:false,animations:'disabled',caret:'hide'});
}

/* live game with the CPU slowed 4 times: prep time of each play (fvCast, the build itself: fvScript also answers from its cache) and the
   gaps between drawn frames (fvFrame) */
async function liveSpeed(browser,file,wx){
  const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
  const page=await ctx.newPage();await page.addInitScript(SEED_SCRIPT(77));
  await page.goto('file://'+file);await newLeague(page);
  await page.evaluate(w=>{const g=G.sched[G.week].find(x=>x.h===G.user||x.a===G.user);if(g&&w)g.wx=w;
    window.__prep=[];window.__frames=[];const S=fvCast;fvCast=function(){const t=performance.now();try{return S.apply(this,arguments);}finally{__prep.push(performance.now()-t);}};
    const F=fvFrame;fvFrame=function(){__frames.push(performance.now());return F.apply(this,arguments);};},wx);
  const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate:4});
  await click(page,'[data-act=watch]',1500);
  await page.evaluate(()=>{__prep.length=0;__frames.length=0;});await page.waitForTimeout(20000);
  const r=await page.evaluate(()=>({prep:__prep.slice(),frames:__frames.slice(),live:!!UI.live}));
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await ctx.close();
  const med=a=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length/2)];},p95=a=>{if(!a.length)return null;const s=a.slice().sort((x,y)=>x-y);return s[Math.floor(s.length*.95)];};
  /* frame gaps inside runs of animation (a gap over 250 ms is a pause between plays, not a dropped frame) */
  const gaps=[];for(let i=1;i<r.frames.length;i++){const d=r.frames[i]-r.frames[i-1];if(d<250)gaps.push(d);}
  const mg=med(gaps);
  return {weather:wx?wx[0]:'clear',live:r.live,plays:r.prep.length,prepMedianMs:r.prep.length?Math.round(med(r.prep)):null,prepP95Ms:r.prep.length?Math.round(p95(r.prep)):null,
    frames:r.frames.length,fpsMedian:mg?Math.round(1000/mg):null,slowFrameMs:gaps.length?Math.round(p95(gaps)):null};
}

async function run(ctx){
  let pw;try{pw=require('playwright');}catch(e){pw=null;}
  const needBrowser=!!process.env.CI;
  let browser=null,why='';
  if(!pw)why='Playwright is not installed';
  else{let exe='';try{exe=pw.chromium.executablePath();}catch(e){}
    /* look for Chromium before starting anything: where it isn't installed, nothing is launched */
    if(!exe||!fs.existsSync(exe))why='Chromium is not installed';
    else{try{browser=await pw.chromium.launch();}catch(e){why=String(e.message||e).split('\n')[0];}}}
  if(!browser){
    const msg=`not run here: no Chromium (${why.slice(0,120)})`;
    return needBrowser?{pass:false,summary:msg,problems:['CI must run the browser suite: '+why]}:{pass:true,skipped:true,summary:msg+'; runs on GitHub Actions',problems:[],details:{skipped:why}};
  }
  const update=!!ctx.updateScreens||!fs.existsSync(DIR)||!fs.readdirSync(DIR).some(f=>f.endsWith('.png'));
  const problems=[],out={screens:{},speed:[]};
  try{
    const Q=!!ctx.quick,extra=(ctx.screens||'').split(',').filter(Boolean),pic=(n,w,h)=>path.join(DIR,`${n}@${w}x${h}.png`);
    /* quick: the 390-wide phone, plus any other size where a screen has no saved picture yet (only those screens are taken there) */
    const sizes=Q?SIZES.filter(([w,h])=>w===390||SCREENS.some(([n])=>!fs.existsSync(pic(n,w,h)))):SIZES;
    for(const [w,h,label] of sizes){
      const c=await browser.newContext({viewport:{width:w,height:h},deviceScaleFactor:1,isMobile:true,hasTouch:true});
      const page=await c.newPage();const errs=[];page.on('pageerror',e=>errs.push(String(e.message).slice(0,200)));
      await page.addInitScript(SEED_SCRIPT(61));
      try{
        await page.goto('file://'+ctx.file);await page.waitForTimeout(1500);
        const snaps={title:await shot(page)};
        await newLeague(page);
        const wk0=await page.evaluate(()=>G.week);
        for(let i=0;i<2;i++){await closeBoard(page);await click(page,'[data-act=play]',500);await settle(page);}
        await closeBoard(page);const wk1=await page.evaluate(()=>G.week);
        if(wk1-wk0!==2)problems.push(`${label}: playing two weeks moved the season ${wk1-wk0} weeks`);
        for(const [name,go] of SCREENS){if(Q&&fs.existsSync(pic(name,w,h))&&(w!==390||!CORE.includes(name)&&!extra.includes(name)))continue;
          await go(page);await settle(page,4000);
          /* a picture is only worth comparing if it shows its own screen: nothing may cover it */
          const cover=await page.evaluate(()=>{const e=document.querySelector('.lsb,.pg-ov');return e&&getComputedStyle(e).display!=='none'?e.className:'';});
          if(cover)problems.push(`${label} ${name}: the screen is covered by "${cover}"`);
          snaps[name]=await shot(page);
          /* the champions screen fits the phone: nothing to scroll */
          if(name==='champ'){const f=await page.evaluate(()=>{const e=document.getElementById('champ');return e?[e.scrollHeight,e.clientHeight]:null;});
            if(!f)problems.push(`${label}: the champions screen did not show`);else if(f[0]>f[1]+2)problems.push(`${label}: the champions screen scrolls (${f[0]} px tall on a ${f[1]} px screen)`);}}
        /* every draft grade badge, in each place the badges are shown, must wear its grade colour (on the Home tab, whichever screen came last) (a plain rule that comes
           later once painted them all grey, and no screen above shows them) */
        await reset(page);await page.evaluate(()=>{UI.tab='home';render();const gc=axGradeC;
          document.getElementById('main').innerHTML='<div class="wrap" id="grades-fixture">'+['','ax-ggrid','fx-pk','ax-bigg','ax-frdv'].map(pl=>`<div class="${pl}" style="display:flex;flex-wrap:wrap;gap:6px;margin:8px 0">${['A+','A','A-','B+','B','B-','C+','C','D'].map(g=>`<span class="ar-g ${gc(g)}">${g}</span>`).join('')}</div>`).join('')+'</div>';});
        await page.waitForTimeout(300);snaps['grades']=await shot(page);
        const grey=await page.evaluate(()=>[...document.querySelectorAll('#grades-fixture .ar-g')].filter(e=>{const n=(e.className.match(/qb(\d)/)||[])[1];const pr=document.createElement('i');pr.style.background=`var(--q${n})`;document.body.appendChild(pr);const want=getComputedStyle(pr).backgroundColor;pr.remove();return getComputedStyle(e).backgroundColor!==want;}).map(e=>`${e.textContent} in "${e.parentElement.className||'a plain list'}"`));
        if(grey.length)problems.push(`${label}: ${grey.length} draft grade badges lost their grade colour (${grey.slice(0,4).join(', ')})`);
        /* the beach (out of a job): the picture fills the quiet screen with nothing to scroll, and keeps its size when a call comes in */
        const geo=()=>page.evaluate(()=>{const sc=document.querySelector('#main .bc-scene'),r=sc&&sc.getBoundingClientRect();return {h:r?Math.round(r.height):0,bcn:Math.round((Math.min(innerWidth-16,640)-32)*236/360),vh:innerHeight,doc:document.documentElement.scrollHeight};});
        await page.evaluate(()=>{UI.sheet=null;UI.sheetStack=[];G.away={y0:G.year-1,from:null,stage:'beach',calls:[],i:0,offers:[],hold:[],vac:{}};G.user=-1;render();});
        await page.waitForTimeout(1200);const bq=await geo();snaps['beach']=await shot(page);
        await page.evaluate(()=>{G.away.stage='call';G.away.calls=[{k:'team',tid:G.teams[0].id}];G.away.cur=G.away.calls[0];render();});
        await page.waitForTimeout(1200);const bk=await geo();snaps['beach-call']=await shot(page);
        out.beach=out.beach||{};out.beach[label]={quiet:bq,call:bk};
        if(!bq.h)problems.push(`${label}: the beach did not show`);
        else{if(bq.doc>bq.vh+2)problems.push(`${label}: the quiet beach screen scrolls (${bq.doc} px tall on a ${bq.vh} px screen)`);
          if(bq.h<Math.min(bq.bcn,Math.round(bq.vh*.25)))problems.push(`${label}: the beach is only ${bq.h} px tall (the picture is ${bq.bcn} px, the screen ${bq.vh} px)`);
          if(bk.vh>=840&&bk.doc>bk.vh+2)problems.push(`${label}: a call scrolls the beach screen (${bk.doc} px tall on a ${bk.vh} px screen)`);
          if(Math.abs(bk.h-bq.h)>1)problems.push(`${label}: the beach changed size when a call came in (${bq.h} -> ${bk.h} px)`);}
        /* no two screens may come out as the same picture (once, every picture showed the week's scoreboard) */
        {const names=Object.keys(snaps);for(let i=0;i<names.length;i++)for(let j=i+1;j<names.length;j++)if(Buffer.compare(snaps[names[i]],snaps[names[j]])===0)problems.push(`${label}: the ${names[i]} and ${names[j]} pictures are identical`);}
        for(const name in snaps){const key=`${name}@${w}x${h}`,f=path.join(DIR,key+'.png');
          if(update){fs.mkdirSync(DIR,{recursive:true});fs.writeFileSync(f,snaps[name]);out.screens[key]={saved:true};}
          /* a screen added since the pictures were saved: its first picture is saved (the workflow commits new pictures, never changed ones) */
          else if(!fs.existsSync(f)){fs.mkdirSync(DIR,{recursive:true});fs.writeFileSync(f,snaps[name]);out.screens[key]={saved:true,new:true};}
          else{const d=comparePng(fs.readFileSync(f),snaps[name]);out.screens[key]=d;
            if(d.sizeChanged||d.share>PIX_TOL){problems.push(`${key}: ${d.sizeChanged?'page size changed '+d.sizeChanged:(100*d.share).toFixed(2)+'% of pixels differ (rows '+d.rows+')'}`);
              fs.mkdirSync(path.join(__dirname,'../results/pixels'),{recursive:true});fs.writeFileSync(path.join(__dirname,'../results/pixels',key+'.png'),snaps[name]);}}}
        if(errs.length)problems.push(`${label}: page errors: ${errs.slice(0,2).join(' / ')}`);
      }catch(e){problems.push(label+' crashed: '+String(e.stack||e).split('\n').slice(0,2).join(' | '));}
      await c.close();
    }
    const base=!ctx.updateScreens&&fs.existsSync(SPEED_FILE)?JSON.parse(fs.readFileSync(SPEED_FILE,'utf8')):null;
    for(const wx of ctx.quick?[]:[null,['rain',52],['snow',28]]){
      try{const s=await liveSpeed(browser,ctx.file,wx);out.speed.push(s);const b=base&&base[s.weather];
        if(!s.live||!s.frames)problems.push(`live ${s.weather}: the live game did not animate`);
        else{if(s.weather==='clear'&&s.fpsMedian<FPS_MIN)problems.push(`live clear: ${s.fpsMedian} frames a second with the CPU slowed 4x (needs ${FPS_MIN})`);
          if(s.prepMedianMs>PREP_MAX)problems.push(`live ${s.weather}: plays take ${s.prepMedianMs} ms to prepare with the CPU slowed 4x (limit ${PREP_MAX})`);
          if(b&&b.fpsMedian&&s.fpsMedian<b.fpsMedian*FPS_DROP)problems.push(`live ${s.weather}: ${s.fpsMedian} frames a second, down from ${b.fpsMedian} on the first run`);
          if(b&&b.prepMedianMs!=null&&s.prepMedianMs>b.prepMedianMs*PREP_GROW+PREP_SLACK)problems.push(`live ${s.weather}: plays take ${s.prepMedianMs} ms to prepare, up from ${b.prepMedianMs} on the first run`);}
      }catch(e){problems.push(`live ${wx?wx[0]:'clear'} crashed: `+String(e.message||e).split('\n')[0]);}
    }
    if(!ctx.quick&&!base&&out.speed.length===3&&out.speed.every(s=>s.frames)){fs.mkdirSync(path.dirname(SPEED_FILE),{recursive:true});fs.writeFileSync(SPEED_FILE,JSON.stringify(Object.fromEntries(out.speed.map(s=>[s.weather,{fpsMedian:s.fpsMedian,prepMedianMs:s.prepMedianMs,prepP95Ms:s.prepP95Ms,slowFrameMs:s.slowFrameMs}])),null,1)+'\n');out.speedSaved=true;}
    out.speedBase=base;
  }finally{await browser.close();}
  const n=Object.keys(out.screens).length,nn=Object.values(out.screens).filter(x=>x.new).length,bch=Object.entries(out.beach||{}).map(([k,v])=>`${k.replace('iPhone ','')} ${v.quiet.h}`).join(', '),sp=out.speed.map(s=>`${s.weather} ${s.fpsMedian} fps, prep ${s.prepMedianMs} ms`).join('; ');
  out.mode=update?'saved new pictures':'compared with saved pictures';
  return {pass:!problems.length,summary:`Chromium: ${n} screenshots (${ctx.quick?'quick: 1 iPhone size':SIZES.length+' iPhone sizes'}), ${out.mode}${nn?` (${nn} new screens saved)`:''}${bch?`; beach ${bch} px`:''}${problems.length?', '+problems.length+' problems':''}; CPU slowed 4x: ${sp}`,problems,details:out};
}
module.exports={name:'browser',title:'Real browser: pixels and speed (Chromium)',run,readPng,comparePng};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html'),updateScreens:!!process.env.UPDATE}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,6000));process.exit(0);});
