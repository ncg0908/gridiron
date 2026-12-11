/* ===================== Gridiron Wire: the league's newsroom ===================== */
const COLLEGES='Alabama|Ohio State|Georgia|Michigan|LSU|Texas|Oregon|Clemson|USC|Notre Dame|Penn State|Florida|Oklahoma|Miami|Wisconsin|Iowa|Utah|Washington|Tennessee|Auburn|TCU|Baylor|Stanford|UCLA|Boise State|Florida State|Texas A&M|Ole Miss|Kentucky|Pittsburgh|Virginia Tech|Arizona State|Missouri|North Carolina|Louisville|Minnesota|Purdue|Houston|Appalachian State|North Dakota State|Oregon State|Kansas State|Iowa State|Nebraska|Arkansas|South Carolina|Cincinnati|Toledo|Fresno State|Tulane'.split('|');
const REPORTERS=['Dana Whitfield','Marcus Okoro','Jill Castellano','Theo Brandt','Renee Akins','Sam Delacroix','Priya Raman','Cole Hartley'];
const plz=(n,w,ws)=>`${n} ${n===1?w:(ws||w+'s')}`;
const ordn=n=>n+(n%100>=11&&n%100<=13?'th':['th','st','nd','rd'][n%10]||'th');
const nWord=n=>['zero','one','two','three','four','five','six','seven','eight','nine','ten'][n]||String(n);
const cap1=s=>s.charAt(0).toUpperCase()+s.slice(1);
/* a surname's possessive (Jones' season, Smith's season), a position's plural (safeties, not Ss), a list read aloud (A, B and C) */
const possN=s=>/s$/.test(s)?s+"'":s+"'s";
const posPl=p=>p==='S'?'safeties':p+'s';
const POS_FULL={QB:'Quarterbacks',RB:'Running backs',WR:'Wide receivers',TE:'Tight ends',OL:'Offensive linemen',DL:'Defensive linemen',LB:'Linebackers',CB:'Cornerbacks',S:'Safeties',K:'Kickers',P:'Punters'};
const andList=a=>a.length<=1?(a[0]||''):a.slice(0,-1).join(', ')+' and '+a[a.length-1];
const pickS=(r,a)=>a[Math.floor(r()*a.length)];
function mkPerson(){const f=pick(FIRST);let l=pick(LAST);for(let k=0;k<20&&l===f;k++)l=pick(LAST);return {f,l};}
