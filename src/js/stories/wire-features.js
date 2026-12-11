/* ===================== Wire features: playoff preview, round recaps, Gridiron Bowl preview, mock draft =====================
   One headline story per playoff stage, built from structured data (x.fx) and a layout (x.lay) so each one
   mixes writing with visual blocks, and the angle, order and art change from year to year. */
const CONF_L=['American','National'];
const prosNow=()=>G.draft?G.draft.pros:(G.dclass&&G.dclass.y===G.year?G.dclass.pros:[]);
const anyP=id=>id==null?null:(G.players.find(p=>p.id===id)||prosNow().find(p=>p.id===id)||null);
const fxCol=t=>lumOf(t.color)<.09?(t.c2||'#8A97A6'):t.color;
const fxPct=v=>v>=.995?'>99%':v<.005?'<1%':Math.round(v*100)+'%';
const fxGP=t=>Math.max(1,t.w+t.l);
const fxSc=g=>`${Math.max(g.hs,g.as)}–${Math.min(g.hs,g.as)}`;

function fxRate(){const o={};G.teams.forEach(t=>{const gp=t.w+t.l,form=gp?clamp((t.pf-t.pa)/gp,-20,20)*.3*Math.min(1,gp/8):0;o[t.id]=teamRatings(t.id).ovr+form/PPO;});return o;}
/* points of expected margin per point of team OVR, measured from the engine (with GAMEDAY above): used by every projection, spread and odds */
const PPO=1.37;   /* measured with GAMEDAY.c .70: 1.47 points of margin per OVR point on a residual of 15.5, put on the 14.5-point scale these models use */
const fxWP=(Rt,h,a,neu)=>1/(1+Math.exp(-1.702*((Rt[h]-Rt[a])*PPO+(neu?0:2))/14.5));
/* title and conference odds from wherever the bracket stands, using the same reseeding the bracket uses */
function fxOdds(){
  const P=G.po,t={},c={};if(!P)return {t,c};
  const cur=(P.rounds[P.round]||[]).filter(g=>!g.played);if(!cur.length)return {t,c};
  const Rt=fxRate(),rs=seeded(G.year*977+P.round*31+5),N=3000,so=id=>P.seeds[T(id).conf].indexOf(id);
  if(P.round>=3&&cur.length===1){const g=cur[0],wp=fxWP(Rt,g.h,g.a,g.neutral);t[g.h]=wp;t[g.a]=1-wp;return {t,c};}
  for(let n=0;n<N;n++){let rd=P.round,gs=cur;
    for(;;){const w=gs.map(g=>({id:rs()<fxWP(Rt,g.h,g.a,g.neutral)?g.h:g.a,conf:g.conf}));
      if(rd>=3){t[w[0].id]=(t[w[0].id]||0)+1;break;}
      if(rd===0)gs=[0,1].flatMap(cf=>{const al=[P.seeds[cf][0],...w.filter(x=>x.conf===cf).map(x=>x.id)].sort((a,b)=>so(a)-so(b));return [{h:al[0],a:al[3],conf:cf},{h:al[1],a:al[2],conf:cf}];});
      else if(rd===1)gs=[0,1].map(cf=>{const ws=w.filter(x=>x.conf===cf).map(x=>x.id).sort((a,b)=>so(a)-so(b));return {h:ws[0],a:ws[1],conf:cf};});
      else{w.forEach(x=>{c[x.id]=(c[x.id]||0)+1;});gs=[{h:w[0].id,a:w[1].id,neutral:true}];}
      rd++;}}
  Object.keys(t).forEach(k=>t[k]/=N);Object.keys(c).forEach(k=>c[k]/=N);return {t,c};
}
function fxRanks(){const o=G.teams.slice().sort((a,b)=>b.pf/fxGP(b)-a.pf/fxGP(a)).map(t=>t.id),d=G.teams.slice().sort((a,b)=>a.pa/fxGP(a)-b.pa/fxGP(b)).map(t=>t.id);return {o:id=>o.indexOf(id)+1,d:id=>d.indexOf(id)+1};}
function fxSeas(p){const s=p.s||{},z=k=>s[k]||0;
  if(p.pos==='QB')return `${wxNum(z('pY'))} yds, ${z('pT')} TD, ${z('pI')} INT`;
  if(p.pos==='RB')return `${wxNum(z('rY'))} rush yds, ${z('rT')} TD`;
  if(p.pos==='WR'||p.pos==='TE')return `${z('c')} rec, ${wxNum(z('cY'))} yds, ${z('cT')} TD`;
  return [`${z('tk')} tkl`,z('sk')?plz(z('sk'),'sack'):'',z('dI')?`${z('dI')} INT`:''].filter(Boolean).join(', ');}
function fxStars(tid){const st=new Set(starterIds(tid)),r=roster(tid).filter(p=>st.has(p.id)),pv=p=>prod(p.pos,p.s||{})||0,best=f=>r.filter(f).sort((a,b)=>pv(b)-pv(a)||b.ovr-a.ovr)[0]||null;
  return {qb:r.filter(p=>p.pos==='QB').sort((a,b)=>b.ovr-a.ovr)[0]||null,sk:best(p=>['RB','WR','TE'].includes(p.pos)),df:best(p=>DEF_POS.includes(p.pos))};}
/* the ad break was cut from the Gridiron Bowl preview; previews saved before that lose its heading, paragraph and card */
function fxNoAds(lay){const i=lay.indexOf('ads');if(i<0)return lay;let j=i;while(j>0&&/^p\d+$/.test(lay[j-1]))j--;if(j>0&&lay[j-1].startsWith('h:'))j--;return lay.slice(0,j).concat(lay.slice(i+1));}
const fxDek=x=>x&&x.k==='gbpreview'&&x.dek?x.dek.replace(', the prop sheet, the ad break and our pick',', the prop sheet and our pick').replace('the tape, the bets, the commercials and who wins','the tape, the bets and who wins'):(x?x.dek:'');
function fxLay(){const body=[],lay=[];return {body,lay,p:t=>{if(!t)return;body.push(String(t).replace(/\s+/g,' ').trim());lay.push('p'+(body.length-1));},h:t=>lay.push('h:'+t),b:k=>lay.push(k)};}
/* pick from a pool without repeating a line inside one story */
function fxRot(r){const used={};return (key,arr)=>{arr=arr.filter(Boolean);if(!arr.length)return '';const u=used[key]||(used[key]=new Set());let av=arr.filter((_,i)=>!u.has(i));if(!av.length){u.clear();av=arr;}const c=pickS(r,av);u.add(arr.indexOf(c));return c;};}
const fxLine=(o,pos)=>String(perfLine(o,pos)).split(';')[0];
const fxSd=id=>G.po?G.po.seeds[T(id).conf].indexOf(id)+1:0;

