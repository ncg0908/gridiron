/* The game loads: the page parses, the script runs, the title screen appears with its start button,
   the stylesheet is in place, every team logo is embedded (no outside files), and nothing is logged as an error. */
'use strict';
const path=require('path'),fs=require('fs');const {boot,sleep}=require('../lib/dom.js');
async function run(ctx){
  const html=fs.readFileSync(ctx.file,'utf8');const problems=[];const t0=Date.now();
  const P=boot(ctx.file,{seed:1,realLogos:true});await sleep(2500);
  const start=P.buttons().find(b=>/Start your dynasty/i.test(b.textContent))||P.find('menuContinue');
  if(!start)problems.push('no start button on the title screen');
  const ext=[...html.matchAll(/<(script|link|img)\b[^>]*\b(src|href)="(?!data:|#)([^"]+)"/g)].map(m=>m[3]).filter(u=>!/^https:\/\/fonts\.(googleapis|gstatic)\.com/.test(u));
  if(ext.length)problems.push('loads outside files: '+ext.slice(0,5).join(', '));
  const logos=P.w.eval('Object.keys(TEAM_LOGO_SRC).length');if(logos!==37)problems.push('expected 37 embedded logos, found '+logos);
  const css=P.d.querySelectorAll('style').length;if(!css)problems.push('no stylesheet');
  if(P.errs.length)problems.push(...P.errs.slice(0,5));
  /* index.html must be exactly what the build makes from the source, so nobody edits one and forgets the other */
  let upToDate=null;try{const tmp=path.join(require('os').tmpdir(),'gridiron-build-check.html');require('child_process').execFileSync('python3',[path.join(path.dirname(ctx.file),'tools','build.py'),tmp],{stdio:'ignore'});upToDate=fs.readFileSync(tmp,'utf8')===html;fs.unlinkSync(tmp);}catch(e){upToDate='could not run the build: '+e.message;}
  if(upToDate!==true)problems.push('index.html is not what the build makes from the source ('+upToDate+'): run npm run build');
  const out={upToDate,bytes:html.length,loadMs:Date.now()-t0,styleBlocks:css,embeddedLogos:logos,outsideFiles:ext,errors:P.errs};P.close();
  return {pass:!problems.length,summary:`loads with ${P.errs.length} errors, ${upToDate===true?'build up to date':'build OUT OF DATE'}, ${Math.round(html.length/1024)} KB single file, ${logos} logos embedded`,problems,details:out};
}
module.exports={name:'load',title:'Game loads with no errors',run};
if(require.main===module)run({file:process.argv[2]||path.join(__dirname,'../../index.html')}).then(r=>{console.log(JSON.stringify(r,null,1));process.exit(0);});
