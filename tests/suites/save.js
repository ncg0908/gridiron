/* Saving and loading.
   - Round trip: play two weeks, close the page, reopen it from the browser's storage: the league must be
     exactly the same, both with the plain save and the compressed one (used when a league gets big).
   - Import: a save exported to a file and imported again gives the same league.
   - Old saves: leagues saved by earlier versions of the game (kept in tests/fixtures/old-saves, made from
     the builds in this repo's history) must open, show every main tab, and keep playing without errors. */
'use strict';
const path=require('path'),fs=require('fs'),zlib=require('zlib');const {boot,newLeague,sleep}=require('../lib/dom.js');
const KEY='gridiron-front-office-v1';
const TABS=['home','team','market','league','history'];
const norm=j=>{const g=JSON.parse(j);return JSON.stringify(g);};
async function reopen(file,storage,compress){const P=boot(file,{seed:5,storage,compress});await sleep(2000);const c=P.find('menuContinue');if(c)await P.press(c,4000);return P;}
async function tabs(P){for(const tab of [...TABS,'home']){const t=P.buttons().find(b=>b.dataset.act==='tab'&&b.dataset.v===tab);if(t)await P.press(t,3000);}}
async function run(ctx){
  const file=ctx.file,problems=[],out={roundTrip:{},import:null,oldSaves:[]};
  for(const compress of [false,true]){const label=compress?'compressed':'plain';
    /* the game compresses a save only once the league is big (1.8 million characters, a few seasons in),
       so the compressed run starts from a saved league that size */
    const big=compress?zlib.gunzipSync(fs.readFileSync(path.join(__dirname,'../fixtures/old-saves/617d5f4-draft.json.gz'))).toString():null;
    const P=compress?await reopen(file,{[KEY]:big},true):boot(file,{seed:41});
    try{if(!compress){await newLeague(P);const wc=P.find('welcomeClose');if(wc)await P.press(wc);for(let i=0;i<2;i++){const b=P.find('play');if(b)await P.press(b,15000);}}
      P.w.eval('save()');await sleep(1500);const before=P.w.eval('JSON.stringify(G)'),st=P.storage();P.close();
      const raw=st[KEY]||'';const isZ=raw.startsWith('\u0002GZ1:');
      const Q=await reopen(file,st,compress);const after=Q.w.eval('typeof G!=="undefined"&&G?JSON.stringify(G):""');
      /* opening a save may add things that the save did not have yet (this week's Game of the Week);
         everything that was saved must come back unchanged */
      const a=JSON.parse(before),b=after?JSON.parse(after):null;const diff=[];
      if(!b)diff.push('no league after reopening');else for(const k of Object.keys(a)){if(JSON.stringify(a[k])!==JSON.stringify(b[k]))diff.push(k);}
      out.roundTrip[label]={bytes:raw.length,compressed:isZ,changedKeys:diff,errors:Q.errs.concat(P.errs)};
      if(compress&&!isZ)problems.push('compressed round trip: the save was not compressed');
      if(diff.length)problems.push(`${label} round trip: ${diff.slice(0,6).join(', ')} changed`);
      if(Q.errs.length||P.errs.length)problems.push(`${label} round trip: page errors: ${Q.errs.concat(P.errs).slice(0,2).join(' / ')}`);
      await tabs(Q);
      if(!compress){/* import the same league from a file */
        Q.w.__data=before;Q.w.eval('importSaveFile(new File([window.__data],"gridiron-test.json",{type:"application/json"}))');await sleep(1500);
        const imp=Q.w.eval('JSON.stringify(G)');const c=JSON.parse(imp);const d2=Object.keys(a).filter(k=>JSON.stringify(a[k])!==JSON.stringify(c[k]));
        out.import={changedKeys:d2};if(d2.length)problems.push('import: '+d2.slice(0,6).join(', ')+' changed');
        /* a file that is not a save is refused and leaves the league as it was */
        Q.w.eval('importSaveFile(new File(["{\\"hello\\":1}"],"x.json"))');await sleep(800);if(Q.w.eval('JSON.stringify(G)')!==imp)problems.push('import: a non-save file changed the league');
      }
      Q.close();
    }catch(e){problems.push(label+' round trip crashed: '+String(e.stack||e).split('\n').slice(0,2).join(' | '));try{P.close();}catch(x){}}
  }
  const dir=path.join(__dirname,'../fixtures/old-saves');
  for(const f of fs.readdirSync(dir).filter(f=>f.endsWith('.json.gz')).sort()){
    const json=zlib.gunzipSync(fs.readFileSync(path.join(dir,f))).toString();const g0=JSON.parse(json);
    const r={file:f,saved:`${g0.year} ${g0.phase} week ${g0.week}`};let Q;
    try{Q=await reopen(file,{[KEY]:json},false);const st=Q.state();r.opened=st;
      if(!/^\d+\|/.test(st)||+st.split('|')[0]!==g0.year||st.split('|')[1]!==g0.phase)problems.push(`${f}: opened as ${st}, saved as ${r.saved}`);
      await tabs(Q);
      /* keep playing: a week in season, or finish the draft and start the next season */
      if(g0.phase==='regular'){for(let i=0;i<2;i++){const b=Q.find('play');if(b)await Q.press(b,15000);}}
      else{for(let i=0;i<8;i++){const a=['autoDraft','draftRecapDone','kickoff','close','welcomeClose'].map(x=>Q.find(x)).find(Boolean);if(!a)break;await Q.press(a,8000);if(/autoDraft|kickoff/.test(a.dataset.act)){const b=Q.find(a.dataset.act);if(b&&b.classList.contains('cfm'))await Q.press(b,8000);}}}
      r.after=Q.state();r.errors=Q.errs.slice(0,5);
      if(Q.errs.length)problems.push(`${f}: page errors: ${Q.errs.slice(0,2).join(' / ')}`);
      if(r.after===st)problems.push(`${f}: could not keep playing (stayed at ${st})`);
    }catch(e){problems.push(f+' crashed: '+String(e.stack||e).split('\n').slice(0,2).join(' | '));}
    if(Q)Q.close();out.oldSaves.push(r);
  }
  return {pass:!problems.length,summary:`round trip plain ${out.roundTrip.plain&&!out.roundTrip.plain.changedKeys.length?'ok':'FAILED'}, compressed ${out.roundTrip.compressed&&!out.roundTrip.compressed.changedKeys.length?'ok':'FAILED'}, import ${out.import&&!out.import.changedKeys.length?'ok':'FAILED'}, old saves ${out.oldSaves.filter(r=>r.after&&r.after!==r.opened&&!r.errors.length).length}/${out.oldSaves.length} opened and kept playing`,problems,details:out};
}
module.exports={name:'save',title:'Save/load round trip and old-save migration',run};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html')}).then(r=>{console.log(JSON.stringify(r,null,1).slice(0,6000));process.exit(0);});
