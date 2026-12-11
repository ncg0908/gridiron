/* ===================== Gridiron Wire: the league's newsroom ===================== */
const COLLEGES='Alabama|Ohio State|Georgia|Michigan|LSU|Texas|Oregon|Clemson|USC|Notre Dame|Penn State|Florida|Oklahoma|Miami|Wisconsin|Iowa|Utah|Washington|Tennessee|Auburn|TCU|Baylor|Stanford|UCLA|Boise State|Florida State|Texas A&M|Ole Miss|Kentucky|Pittsburgh|Virginia Tech|Arizona State|Missouri|North Carolina|Louisville|Minnesota|Purdue|Houston|Appalachian State|North Dakota State|Oregon State|Kansas State|Iowa State|Nebraska|Arkansas|South Carolina|Cincinnati|Toledo|Fresno State|Tulane'.split('|');
const REPORTERS=['Dana Whitfield','Marcus Okoro','Jill Castellano','Theo Brandt','Renee Akins','Sam Delacroix','Priya Raman','Cole Hartley'];
const plz=(n,w,ws)=>`${n} ${n===1?w:(ws||w+'s')}`;
const ordn=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th');
const nWord=n=>['zero','one','two','three','four','five','six','seven','eight','nine','ten'][n]||String(n);
/* prose forms, so a story is written in finished English and needs no repair afterwards:
   ordW: first to ninth in words, 10th and up in figures; numW: zero to nine in words; posW/posWs: a position as a word
   (singular, plural); moneyW: money as it reads in a sentence, under a million in dollars ($950,000, not $0.95M) */
const ordW=n=>n>=1&&n<=9&&n===Math.floor(n)?['','first','second','third','fourth','fifth','sixth','seventh','eighth','ninth'][n]:ordn(n);
const numW=n=>n>=0&&n<=9&&n===Math.floor(n)?nWord(n):String(n);
const POS_WORD={QB:'quarterback',RB:'running back',WR:'receiver',TE:'tight end',OL:'offensive lineman',DL:'defensive lineman',LB:'linebacker',CB:'cornerback',S:'safety',K:'kicker',P:'punter'};
const POS_WORDS={QB:'quarterbacks',RB:'running backs',WR:'receivers',TE:'tight ends',OL:'offensive linemen',DL:'defensive linemen',LB:'linebackers',CB:'cornerbacks',S:'safeties',K:'kickers',P:'punters'};
const posW=p=>POS_WORD[p]||p,posWs=p=>POS_WORDS[p]||p+'s';
const plzW=(n,w,ws)=>`${numW(n)} ${n===1?w:(ws||w+'s')}`;
const moneyW=x=>money(x).replace(/\$0\.00M\b/,'$0').replace(/\$0\.(\d\d)M\b/,(m,d)=>'$'+(+d*10000).toLocaleString('en-US'));
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* a surname's possessive (Jones' season, Smith's season), a position's plural (safeties, not Ss), a list read aloud (A, B and C) */
/* a verb that agrees with a team as it is named in a story: "Denver has", "LA Comets have" (cities read as singular, a plural nickname as plural) */
const plTeam=n=>G.teams.some(t=>cn(t)===n&&cn(t)!==t.city&&/s$/.test(t.name));
const tv=(n,v)=>!plTeam(n)?v:({is:'are',has:'have',was:'were',does:'do',"isn't":"aren't","hasn't":"haven't","wasn't":"weren't","doesn't":"don't"})[v]||(/ies$/.test(v)?v.slice(0,-3)+'y':/(?:ch|sh|ss|x|o)es$/.test(v)?v.slice(0,-2):v.slice(0,-1));
const possN=s=>/s$/.test(s)?s+"'":s+"'s";
const posPl=p=>p==='S'?'safeties':p+'s';
const POS_FULL={QB:'Quarterbacks',RB:'Running backs',WR:'Wide receivers',TE:'Tight ends',OL:'Offensive linemen',DL:'Defensive linemen',LB:'Linebackers',CB:'Cornerbacks',S:'Safeties',K:'Kickers',P:'Punters'};
const andList=a=>a.length<=1?(a[0]||''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const pickS=(r,a)=>a[Math.floor(r()*a.length)];
function mkPerson(){const f=pick(FIRST);let l=pick(LAST);for(let k=0;k<20&&l===f;k++)l=pick(LAST);return {f,l};}
