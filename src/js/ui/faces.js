/* ===================== faces ===================== */
const SKIN=['#F4D5B8','#EBC09A','#DCA67E','#C98E62','#AE7449','#8E5A37','#704328','#52311E'];
const HAIRC=['#16100C','#2B1D15','#432C1E','#5E3C22','#8A5A2E','#B88A55','#1E1E22'];
function seeded(n){let s=((n+7)*2654435761)>>>0||1;return ()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const shade=(hex,f)=>{const n=parseInt(hex.slice(1),16);const c=[n>>16,(n>>8)&255,n&255].map(v=>Math.round(clamp(v*f,0,255)));return '#'+c.map(v=>v.toString(16).padStart(2,'0')).join('');};
const faceCache=new Map();
/* the GM's look: every hairstyle a face can have, and each distinct beard once (2 and 7-9 draw nothing, 6 is 5) */
const GM_HAIRS=16,GM_BEARDS=[[0,'None'],[1,'Full'],[3,'Goatee'],[4,'Moustache'],[5,'Stubble'],[11,'Chin strap'],[12,'Horseshoe'],[13,'Soul patch'],[14,'Shadow']];
const GM_SUITS=['#1F2A44','#2B2F36','#121417','#4A4F57','#5A4632','#5B1F2A','#3D4A33','#8A7A5E','#2E4A7A','#3A3A4A'];
/* jersey numbers: unique within a team, kept on the player (p.jn) so they stay put */
const JN_RANGE={QB:[[1,19]],K:[[1,19]],P:[[1,19]],WR:[[10,19],[80,89],[1,9]],TE:[[80,89],[40,49]],RB:[[20,39],[1,9]],CB:[[20,39],[1,9]],S:[[20,49]],LB:[[40,59],[90,99]],OL:[[60,79],[50,59]],DL:[[90,99],[50,59],[60,79]]};
function jerseyNums(tid){
  const ros=G.players.filter(x=>x.tid===tid).sort((a,b)=>(a.jnT===tid?0:1)-(b.jnT===tid?0:1)||a.id-b.id),used=new Set();
  const free=q=>{const sr=seeded(q.id*13+5),R=JN_RANGE[q.pos]||[[1,99]];
    for(const [a,b] of R){const n0=a+Math.floor(sr()*(b-a+1));for(let k=0;k<=b-a;k++){const n=a+(n0-a+k)%(b-a+1);if(!used.has(n))return n;}}
    for(let n=1;n<100;n++)if(!used.has(n))return n;return 0;};
  for(const q of ros){if(q.jnT===tid&&q.jn&&!used.has(q.jn)){used.add(q.jn);continue;}q.jn=free(q);q.jnT=tid;used.add(q.jn);}
}
function jerseyNum(p){
  if(p.tid==null||p.tid<0)return p.jn||0;
  if(p.jnT!==p.tid||!p.jn||G.players.some(x=>x!==p&&x.tid===p.tid&&x.jnT===p.tid&&x.jn===p.jn))jerseyNums(p.tid);
  return p.jn;
}
/* a football jersey: team colour body, V-neck with trim, shoulder stripes and a chest number */
/* the trim (stripes, collar, number) is the team's second colour, unless it would vanish against the jersey */
function jerseyTrim(jersey,c2){const lj=lumOf(jersey);let tr=c2||'#FFFFFF';if(Math.abs(lumOf(tr)-lj)<.18)tr=lj>.55?'#1A1F27':'#FFFFFF';return tr;}
/* the number a player wears for team t: his own number when he plays for them, the same as in his profile picture */
function jerseyFor(p,t){return (t&&p.tid===t.id&&G.players.includes(p)?jerseyNum(p):0)||p.jn||jerseyNo(p);}
function faceJersey(p,jersey){
  const tm=p.tid!=null&&p.tid>=0?G.teams[p.tid]:null;
  const tr=jerseyTrim(jersey,tm&&tm.c2);
  const num=jerseyNum(p);
  const dk=shade(jersey,.72);
  return `<path d="M0 64C1 52 13 47 22.6 46.8L32 56.6L41.4 46.8C51 47 63 52 64 64Z" fill="${jersey}"/>`
    /* shoulder pads give the yoke some shape */
    +`<path d="M2 60C4 53 10 49.6 18 48.4M62 60C60 53 54 49.6 46 48.4" fill="none" stroke="${dk}" stroke-width="1.1" opacity=".55" stroke-linecap="round"/>`
    /* stripes across each shoulder */
    +`<path d="M5.2 55.2C7.4 52 10.6 50.3 14.6 49.4M6.9 57.4C9.2 54.3 12.3 52.6 16.2 51.7M58.8 55.2C56.6 52 53.4 50.3 49.4 49.4M57.1 57.4C54.8 54.3 51.7 52.6 47.8 51.7" fill="none" stroke="${tr}" stroke-width="1.15" stroke-linecap="round"/>`
    /* V-neck: undershirt, then the trim */
    +`<path d="M24.4 47.2L32 55L39.6 47.2Q32 50.4 24.4 47.2Z" fill="${dk}"/>`
    +`<path d="M22.6 46.8L32 56.6L41.4 46.8" fill="none" stroke="${tr}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    /* chest number, cropped by the frame like a real head-and-shoulders shot */
    +`<text x="32" y="65.6" text-anchor="middle" style="font-family:var(--display);font-weight:800" font-size="10.5" fill="${tr}" stroke="${dk}" stroke-width=".5" paint-order="stroke">${num||''}</text>`;
}
function faceSVG(p,head){
  const jersey=p.tid!=null&&p.tid>=0&&G.teams[p.tid]?G.teams[p.tid].color:'#6B7682';
  const key=p.id+'|'+jersey+'|'+p.pos+(p.pos!=='GM'&&p.id>=0&&!head?'|'+jerseyNum(p):'')+(head?'|h':'')+(p.age>=34?'|g'+p.age:'')+(p.look?'|'+JSON.stringify(p.look):'');
  if(faceCache.has(key))return faceCache.get(key);
  if(p.id<0){const v=`<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" fill="var(--surface2)"/><path d="M8 64C10 52 20 47 32 47S54 52 56 64Z" fill="var(--line)"/><ellipse cx="32" cy="30" rx="12" ry="14" fill="var(--line)"/></svg>`;return v;}
  const r=seeded(p.id),I=a=>Math.floor(r()*a);
  const L=p.look||{},si0=I(SKIN.length),si=L.si!=null?L.si:si0;
  /* second stream: extra features layered on the original look (same draws every render) */
  const r2=seeded(p.id*7919+11),xv=Array.from({length:16},()=>r2());
  const skin=L.si!=null?SKIN[si]:shade(SKIN[si],.95+xv[0]*.1),sd=shade(skin,.86);
  let hc=si>=4||r()<.45?HAIRC[I(3)]:HAIRC[I(6)];
  if(si<=3&&xv[1]<.16)hc=['#A8532A','#C9A15A','#7A4A26','#D8B878','#8C3B1C'][Math.floor(xv[2]*5)];
  if((p.age||0)>=34&&xv[3]<(p.age-32)*.12)hc=xv[4]<.5?'#8C8C8C':'#B5B5B5';
  if(L.hc!=null)hc=HAIRC[L.hc];
  const rx=12+r()*2.2,ry=14+r()*2,cy=31,top=cy-ry;
  const hair0=I(9),beard0=I(10),hair=L.hair!=null?L.hair:(h=>p.pos==='GM'&&h>=8&&h<=10?[1,12,2][h-8]:h)(xv[5]<.38?9+Math.floor(xv[6]*7):hair0),beard=L.beard!=null?L.beard:beard0,brow=I(3),mouth=I(4),eyeY=30+r()*2,eyeGap=4.6+r()*1.2,band=r()<.12&&p.pos!=='GM';
  const eyeS=Math.floor(xv[7]*4),nose=Math.floor(xv[8]*4),nw=.85+xv[9]*.4,earS=.85+xv[10]*.35,xb=xv[11],blk=p.pos&&p.pos!=='GM'&&xv[12]<.14,frk=p.pos!=='GM'&&si<=2&&xv[13]<.12,stud=xv[14]<.07,iris=si<=2&&xv[15]<.35?['#3E6E9E','#4F7F52','#7A6038','#5C8FB5'][Math.floor(xv[15]*11)%4]:'#1A1410';
  let back='',front='';
  const cap=`M${32-rx-.5} ${cy-2}Q${32-rx} ${top-1} 32 ${top-1.5}Q${32+rx} ${top-1} ${32+rx+.5} ${cy-2}`;
  if(hair===0)front=`<path d="${cap}Q${32+rx-3} ${top+5} 32 ${top+5}Q${32-rx+3} ${top+5} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;
  else if(hair===1)front=`<path d="${cap}Q${32+rx-3} ${top+6} 32 ${top+6}Q${32-rx+3} ${top+6} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;
  else if(hair===2)front=`<path d="${cap}Q${32+rx-2} ${top+8} 36 ${top+7.5}Q30 ${top+10} 24 ${top+8}Q${32-rx+2} ${top+9} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;
  else if(hair===3){back=`<circle cx="32" cy="${top+9}" r="${rx+3.6}" fill="${hc}"/>`;front=`<path d="${cap}Q32 ${top+7} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;}
  else if(hair===4)front=`<path d="M${32-rx+1.2} ${cy-6}Q${32-rx+.9} ${top-1.4} ${32-rx+4.2} ${top-2.8}Q32 ${top-4.4} ${32+rx-4.2} ${top-2.8}Q${32+rx-.9} ${top-1.4} ${32+rx-1.2} ${cy-6}Q${32+rx-3} ${top+5} 32 ${top+4.6}Q${32-rx+3} ${top+5} ${32-rx+1.2} ${cy-6}Z" fill="${hc}"/>`;   /* flat-top fade */
  else if(hair===5){front=`<path d="${cap}Q32 ${top+6} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;for(let i=0;i<9;i++){const a=Math.PI*(1.2+i*.075);front+=`<circle cx="${(32+Math.cos(a)*(rx-1)).toFixed(1)}" cy="${(cy-2.6+Math.sin(a)*(ry-.6)).toFixed(1)}" r="2.2" fill="${hc}"/>`;}}   /* short curls: a soft, textured edge on a full cap */
  else if(hair===6){back=`<path d="M${32-rx-2} ${cy-4}Q${32-rx-4} ${cy+16} ${32-rx+2} ${cy+18}L${32+rx-2} ${cy+18}Q${32+rx+4} ${cy+16} ${32+rx+2} ${cy-4}Z" fill="${hc}"/>`;front=`<path d="${cap}Q${32+rx-2} ${top+9} 32 ${top+6}Q${32-rx+2} ${top+9} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;}
  else if(hair===7){front=`<path d="${cap}Q32 ${top+5.5} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;for(let x=-2;x<=2;x++)front+=`<path d="M${32+x*4.2} ${top+.4+Math.abs(x)*1.1}Q${32+x*4.6} ${top+2} ${32+x*5.4} ${top+4.6}" fill="none" stroke="${shade(hc,.6)}" stroke-width=".6" opacity=".8" stroke-linecap="round"/>`;
    for(const sd of [-1,1])for(let k=0;k<3;k++){const x0=32+sd*(rx-2.4+k*1.3),x1=32+sd*(rx+.6+k*1.5);back+=`<path d="M${x0.toFixed(1)} ${cy-7+k}Q${(x1+sd*.6).toFixed(1)} ${cy+2} ${x1.toFixed(1)} ${cy+12-k*1.4}" fill="none" stroke="${hc}" stroke-width="2.7" stroke-linecap="round"/>`;}}   /* locs */
  else if(hair===8)front=`<path d="M${32-4.6} ${top+4.4}Q${32-5} ${top-1.4} ${32-1.2} ${top-3.8}Q${32+2} ${top-5.4} ${32+4.2} ${top-2.4}Q${32+5.2} ${top+1.4} ${32+4.4} ${top+4.4}Q32 ${top+5.8} ${32-4.6} ${top+4.4}Z" fill="${hc}"/>`;   /* faux hawk */
  else if(hair===9)front=`<path d="M${32-rx+1.4} ${cy-6}C${32-rx+.4} ${top-1.2} ${32-rx+3.4} ${top-5.6} 32 ${top-5.8}C${32+rx-3.4} ${top-5.6} ${32+rx-.4} ${top-1.2} ${32+rx-1.4} ${cy-6}Q${32+rx-3} ${top+5} 32 ${top+4.6}Q${32-rx+3} ${top+5} ${32-rx+1.4} ${cy-6}Z" fill="${hc}"/>`;   /* high top */
  else if(hair===10)front=`<path d="M29.4 ${top+5}Q29 ${top+1} 29.8 ${top-1.6}L30.3 ${top-4.4}L31.2 ${top-2.2}L32 ${top-5.6}L32.8 ${top-2.2}L33.7 ${top-4.4}L34.2 ${top-1.6}Q35 ${top+1} 34.6 ${top+5}Q32 ${top+6} 29.4 ${top+5}Z" fill="${hc}" stroke="${hc}" stroke-width=".5" stroke-linejoin="round"/>`;   /* mohawk */
  else if(hair===11){back=`<circle cx="32" cy="${top-3.5}" r="4.2" fill="${hc}"/>`;front=`<path d="${cap}Q32 ${top+5} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;}   /* bun */
  else if(hair===12)front=`<path d="${cap}Q${32+rx-1} ${top+7} ${32+3} ${top+5}Q${32-4} ${top+3} ${32-rx+2} ${top+8}Q${32-rx} ${cy-4} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/><path d="M${32-3.5} ${top}L${32-4.5} ${top+4.5}" stroke="${shade(skin,.8)}" stroke-width=".7"/>`;   /* side part */
  else if(hair===13){front=`<path d="${cap}Q32 ${top+6} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;for(let x=-2;x<=2;x++)front+=`<path d="M${32+x*4.4} ${top+.6+Math.abs(x)*1.3}L${32+x*4.4+x*.6} ${top+5.5}" stroke="${shade(hc,.6)}" stroke-width=".6" opacity=".8"/>`;}   /* braids */
  else if(hair===14){front=`<path d="${cap}Q32 ${top+5} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;for(let i=0;i<5;i++)front+=`<circle cx="${(32-rx*.56+i*rx*.28).toFixed(1)}" cy="${(top+1.4-(i===2?.5:i%2?.3:0)).toFixed(1)}" r="2.7" fill="${hc}"/>`;for(let i=0;i<4;i++)front+=`<circle cx="${(32-rx*.42+i*rx*.28).toFixed(1)}" cy="${(top+3.6).toFixed(1)}" r="2.3" fill="${hc}"/>`;}   /* curly top, faded sides */
  else if(hair===15){back=`<path d="M${32-rx-1.5} ${cy-6}Q${32-rx-3} ${cy+8} ${32-rx+1} ${cy+11}L${32+rx-1} ${cy+11}Q${32+rx+3} ${cy+8} ${32+rx+1.5} ${cy-6}Z" fill="${hc}"/>`;front=`<path d="${cap}Q${32+rx-1} ${top+8} 33 ${top+6}Q${32-rx+1} ${top+8} ${32-rx-.5} ${cy-2}Z" fill="${hc}"/>`;}   /* shoulder-length */
  if(band)front+=`<path d="M${(32-rx*.86).toFixed(1)} ${top+7}Q32 ${top+2.2} ${(32+rx*.86).toFixed(1)} ${top+7}L${(32+rx*.93).toFixed(1)} ${top+10.2}Q32 ${top+5.6} ${(32-rx*.93).toFixed(1)} ${top+10.2}Z" fill="${jersey}"/>`;
  const ex=eyeGap,ey=eyeY;
  const browY=ey-3.6-r()*.8,bw=hair===0?1.6:2;
  const brows=[`M${32-ex-2.6} ${browY}L${32-ex+2.4} ${browY}M${32+ex-2.4} ${browY}L${32+ex+2.6} ${browY}`,
    `M${32-ex-2.6} ${browY+.6}Q${32-ex} ${browY-1.2} ${32-ex+2.4} ${browY+.2}M${32+ex-2.4} ${browY+.2}Q${32+ex} ${browY-1.2} ${32+ex+2.6} ${browY+.6}`,
    `M${32-ex-2.6} ${browY-.8}L${32-ex+2.4} ${browY+.6}M${32+ex-2.4} ${browY+.6}L${32+ex+2.6} ${browY-.8}`][brow];
  const my=cy+9+r()*1.2;
  const mouths=[`M${28.5} ${my}Q32 ${my+2.6} ${35.5} ${my}`,`M${29} ${my+.5}L${35} ${my+.5}`,`M${28.5} ${my+.6}Q33 ${my+1.8} ${35.5} ${my-.6}`,`M${28.8} ${my}Q32 ${my+2.6} ${35.2} ${my}Q32 ${my+1} ${28.8} ${my}Z`][mouth];
  let fb='';
  const jaw=`M${32-rx+.6} ${cy+1}Q${32-rx+2} ${cy+ry+1} 32 ${cy+ry+1}Q${32+rx-2} ${cy+ry+1} ${32+rx-.6} ${cy+1}Q${32+rx-3} ${my+3} 32 ${my+3.2}Q${32-rx+3} ${my+3} ${32-rx+.6} ${cy+1}Z`;
  if(beard===1)fb=`<path d="${jaw}" fill="${hc}"/><path d="M28 ${my-1.6}Q32 ${my-3.2} 36 ${my-1.6}L36 ${my-.6}Q32 ${my-1.8} 28 ${my-.6}Z" fill="${hc}"/>`;
  else if(beard===3)fb=`<path d="M29.2 ${my+1.5}Q32 ${my+2.6} 34.8 ${my+1.5}L34.4 ${my+4.4}Q32 ${my+7.2} 29.6 ${my+4.4}Z" fill="${hc}"/><path d="M28.2 ${my-1.5}Q32 ${my-3} 35.8 ${my-1.5}L35.8 ${my-.6}Q32 ${my-1.8} 28.2 ${my-.6}Z" fill="${hc}"/>`;
  else if(beard===4)fb=`<path d="M27.6 ${my-1.4}Q32 ${my-3.4} 36.4 ${my-1.4}L36.6 ${my-.2}Q32 ${my-1.6} 27.4 ${my-.2}Z" fill="${hc}"/>`;
  else if(beard===5||beard===6)fb=`<path d="${jaw}" fill="${hc}" opacity=".28"/>`;
  else{const k=beard>=11&&beard<=14?beard-11:L.beard==null&&xb<.32?Math.floor(xb*12.5):-1;   /* (11-14: the same four, chosen in the GM's look) */
    if(k===0)fb=`<path d="M${32-rx+.8} ${cy+1}Q${32-rx+2.2} ${cy+ry+.8} 32 ${cy+ry+.8}Q${32+rx-2.2} ${cy+ry+.8} ${32+rx-.8} ${cy+1}" fill="none" stroke="${hc}" stroke-width="1.6"/>`;   /* chin strap */
    else if(k===1)fb=`<path d="M27.8 ${my-1.2}Q32 ${my-3.2} 36.2 ${my-1.2}L36.2 ${my+3.5}L35.2 ${my+3.5}L35 ${my-.4}Q32 ${my-1.6} 29 ${my-.4}L28.8 ${my+3.5}L27.8 ${my+3.5}Z" fill="${hc}"/>`;   /* horseshoe */
    else if(k===2)fb=`<path d="M31 ${my+2.2}L33 ${my+2.2}L32.6 ${my+4.2}L31.4 ${my+4.2}Z" fill="${hc}"/>`;   /* soul patch */
    else if(k===3)fb=`<path d="${jaw}" fill="${hc}" opacity=".16"/>`;}
  /* the neck goes in first and the clothes over it, so the collar sits on top of the neck instead of the neck cutting through the collar */
  const neck=`<path d="M25 ${cy+7}L39 ${cy+7}L40.2 50Q32 54 23.8 50Z" fill="${sd}"/>`;
  const clothes=p.pos==='GM'?(()=>{const sr=seeded(p.id*31+7),SU=GM_SUITS,su=p.look&&p.look.su!=null?GM_SUITS[p.look.su%GM_SUITS.length]:SU[Math.floor(sr()*SU.length)],tie=p.tid!=null&&G.teams[p.tid]?G.teams[p.tid].color:['#B23A33','#2E5FA8','#D8A748','#4C7A3C'][Math.floor(sr()*4)];
    const lap=shade(su,.6),edge=shade(su,1.6),sh='#F2EFE8',shd='#BDB7AA';
    /* shirt front, then the tie, then the jacket halves with notched lapels, buttoned low */
    return `<path d="M20.5 47.2Q32 52.2 43.5 47.2L37 64H27Z" fill="${sh}"/>`
      +`<path d="M31 53H33L34.5 61.6L32 64L29.5 61.6Z" fill="${tie}"/><path d="M30.4 50.4H33.6L33.1 53.4H30.9Z" fill="${shade(tie,.8)}"/>`
      +`<path d="M23.6 47.4L31.4 50.9L27.6 55.2Z" fill="${sh}" stroke="${shd}" stroke-width=".5" stroke-linejoin="round"/><path d="M40.4 47.4L32.6 50.9L36.4 55.2Z" fill="${sh}" stroke="${shd}" stroke-width=".5" stroke-linejoin="round"/>`
      +`<path d="M0 64V57.5C1.5 51.5 7.5 48.4 21.4 46.8L25 49.6L31.2 62.4V64Z" fill="${su}"/><path d="M64 64V57.5C62.5 51.5 56.5 48.4 42.6 46.8L39 49.6L32.8 62.4V64Z" fill="${su}"/>`
      +`<path d="M2.5 55Q7 49.8 16 48.1M61.5 55Q57 49.8 48 48.1" fill="none" stroke="${edge}" stroke-width=".7" opacity=".35" stroke-linecap="round"/>`
      +`<path d="M21.4 46.8L25 49.6L31.2 62.4L26.2 53.4L22.6 53.6L23.8 50.6Z" fill="${lap}"/><path d="M42.6 46.8L39 49.6L32.8 62.4L37.8 53.4L41.4 53.6L40.2 50.6Z" fill="${lap}"/>`
      +`<path d="M21.4 46.8L25 49.6L31.2 62.4M42.6 46.8L39 49.6L32.8 62.4" fill="none" stroke="${edge}" stroke-width=".6" opacity=".7"/>`
      +`<path d="M44.6 55.4H49.4L48.9 57H45.1Z" fill="${sh}"/>`;})()
    :faceJersey(p,jersey);
  const out=`<svg viewBox="0 0 64 64" aria-hidden="true">${head?'':`<rect width="64" height="64" fill="var(--surface2)"/>`}
${neck}${head?'':clothes}${back}
<ellipse cx="${32-rx}" cy="${cy+1}" rx="${(2.6*earS).toFixed(2)}" ry="${(3.8*earS).toFixed(2)}" fill="${sd}"/><ellipse cx="${32+rx}" cy="${cy+1}" rx="${(2.6*earS).toFixed(2)}" ry="${(3.8*earS).toFixed(2)}" fill="${sd}"/>${stud?`<circle cx="${(32-rx-.4).toFixed(1)}" cy="${cy+4}" r=".9" fill="#E8E2D0"/>`:''}
<ellipse cx="32" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}"/>${fb}${front}
<path d="${brows}" fill="none" stroke="${hc==='#B5B5B5'||hc==='#8C8C8C'?'#6E6E6E':hc}" stroke-width="${bw}" stroke-linecap="round"/>
${blk?`<path d="M${32-ex-2.4} ${ey+2.6}h4.6v1.5h-4.6zM${32+ex-2.2} ${ey+2.6}h4.6v1.5h-4.6z" fill="#15110E" opacity=".9"/>`:''}${frk?[[-ex-1,3],[-ex+1.2,3.6],[-ex,4.6],[ex+1,3],[ex-1.2,3.6],[ex,4.6]].map(([x,y])=>`<circle cx="${(32+x).toFixed(1)}" cy="${(ey+y).toFixed(1)}" r=".42" fill="${shade(skin,.72)}"/>`).join(''):''}
<ellipse cx="${32-ex}" cy="${ey}" rx="${[1.9,2.1,1.8,2][eyeS]}" ry="${[1.5,1.2,1.75,1.3][eyeS]}" fill="#FFFFFF"/><ellipse cx="${32+ex}" cy="${ey}" rx="${[1.9,2.1,1.8,2][eyeS]}" ry="${[1.5,1.2,1.75,1.3][eyeS]}" fill="#FFFFFF"/>
<circle cx="${32-ex}" cy="${ey}" r="${eyeS===1?1.05:1.15}" fill="${iris}"/><circle cx="${32+ex}" cy="${ey}" r="${eyeS===1?1.05:1.15}" fill="${iris}"/>${iris!=='#1A1410'?`<circle cx="${32-ex}" cy="${ey}" r=".5" fill="#1A1410"/><circle cx="${32+ex}" cy="${ey}" r=".5" fill="#1A1410"/>`:''}
${eyeS===3?`<path d="M${32-ex-2.1} ${ey-.9}Q${32-ex} ${ey-2} ${32-ex+2.1} ${ey-.9}M${32+ex-2.1} ${ey-.9}Q${32+ex} ${ey-2} ${32+ex+2.1} ${ey-.9}" fill="none" stroke="${shade(skin,.68)}" stroke-width=".8"/>`:''}
${[`<path d="M32 ${ey+1.5}Q${30.2} ${ey+5.6} 31 ${ey+6.4}Q32 ${ey+7} 33.4 ${ey+6.2}" fill="none" stroke="${shade(skin,.7)}" stroke-width="1.2" stroke-linecap="round"/>`,
  `<path d="M${(32-2.4*nw).toFixed(1)} ${ey+5.8}Q32 ${ey+7.4} ${(32+2.4*nw).toFixed(1)} ${ey+5.8}" fill="none" stroke="${shade(skin,.68)}" stroke-width="1.2" stroke-linecap="round"/><path d="M32 ${ey+1.8}L32 ${ey+5}" stroke="${shade(skin,.8)}" stroke-width=".8"/>`,
  `<path d="M32.4 ${ey+1.4}L${(31.2-.8*nw).toFixed(1)} ${ey+6}L33 ${ey+6.3}" fill="none" stroke="${shade(skin,.7)}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`,
  `<ellipse cx="32" cy="${ey+5.6}" rx="${(1.9*nw).toFixed(2)}" ry="1.3" fill="${shade(skin,.84)}"/>`][nose]}
<path d="${mouths}" fill="${mouth===3?'#FFFFFF':'none'}" stroke="#6A3326" stroke-width="1.3" stroke-linecap="round"/></svg>`;
  (faceCache.size>=1500&&faceCache.clear(),faceCache.set(key,out));return out;
}
