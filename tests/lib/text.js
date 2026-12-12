/* Rules for the "bad text" scan. "broken" rules are never acceptable (the suite fails on any);
   "grammar" rules are compared with the baseline count. */
'use strict';
const ABBR=/\b(vs|St|Jr|Sr|No|Mr|Mrs|Dr|Mt|Ft|approx|etc|a\.m|p\.m|[A-Z])\.$/;
const RULES=[
  ['broken','NaN',/\bNaN\b/],
  ['broken','undefined',/\bundefined\b/],
  ['broken','null',/\bnull\b/],
  ['broken','[object …]',/\[object \w+\]/],
  ['broken','Infinity',/\bInfinity\b/],
  ['broken','template left in',/\$\{|\{\{|\}\}/],
  ['broken','escaped markup shown',/&(amp|lt|gt|quot|#\d+);|<\/?[a-z]+[ >]/i],
  ['grammar','doubled word',/\b(the|a|an|and|of|to|in|is|it|for|on|with|his|their|was|has|have)\s+\1\b/i],
  ['grammar','"a" before a vowel sound',/(^|[^\w’'-])a\s+(?!one\b|once\b|uni|use|usu|eu|ewe|u-|U\.|o'clock)[aeiou]\w*/i],
  ['grammar','"an" before a consonant sound',/(^|[^\w’'-])an\s+(?!hour|honest|honor|heir|herb\b)[bcdfgjklmnpqrstvwxyz]\w*/],
  ['grammar','"a" before 8, 11, 18 or 80s',/(^|[^\w’'-])a\s+(8|11|18|8\d)\b/i],
  ['grammar','"an" before a number that needs "a"',/(^|[^\w’'-])an\s+([1-79]|1[02-79]|[2-79]\d|1\d\d)\b(?!\d)/i],
  ['grammar','1 with a plural',/(^|[^\d.,:\/–—-])1\s+(yards|points|games|touchdowns|interceptions|sacks|years|wins|losses|catches|receptions|carries|tackles|seasons|picks|weeks|days|times|players|teams|titles|starts)\b/i],
  ['grammar','plural number with a singular',/(^|[^\d.,:\/–—-])(?!(19|20)\d\d\b)(0|[2-9]|\d{2,})\s+(yard|point|game|touchdown|interception|sack|year|win|loss|catch|reception|carry|tackle|season|pick|week|day|time|player|team|title|start)\b(?![-’'])(?!\s+(passes|pass|line|lead|run|runs|drive|streak|stretch|span|deficit|cushion|swing|contract|deal|veteran|starter|career|old|olds|returns?|marks?|pace|mark|margin|record|range|attempt|attempts|rating|ratings)\b)/i],
  ['grammar','space before punctuation',/\w\s+[,.;:!?](\s|$)/],
  ['grammar','doubled punctuation',/([,;:])\1|(?<!\.)\.\.(?!\.)|[,;]\s*\./],
  ['grammar','sentence starts lowercase',/[a-z]{2,}[.!?]\s+[a-z]/],
  ['grammar','double space',/\S {2,}\S/],
  /* a rank shown on its own (a stat box, a table cell) is a number: "1st", not "first" */
  ['broken','rank spelled out in a stat box',/^\s*(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth)(\s+vs\.?\s+(first|second|third|fourth|fifth|sixth|seventh|eighth|ninth|\d+(st|nd|rd|th)))?\s*$/],
];
/* House style in a story's own words (headline, standfirst, paragraphs, quotes). The story templates are written to
   follow it directly; these catch a template that slips. */
const PROSE_RULES=[
  ['grammar','possessive of a name ending in s',/\b[A-Z][a-zA-Z]+s's\b/],
  ['grammar','plural team name with a singular verb',/(?<!\bat |\bvs\.? )\b(?:NY Skyliners|LA Comets) (?:is|has|was|does|isn't|hasn't|wasn't|doesn't|wins|loses|gets|goes|needs|looks|keeps|plays|hosts|visits|leads|sits|holds|comes|makes|takes|owns|opens|finishes|drops|moves|stays|remains|wants|gives|starts|ends|clinches|falls|climbs|enters|heads|travels|returns|faces|trails|hits|snaps|runs|rolls|survives|escapes|pulls|puts|picks|trades|signs|adds|lands|sends|cuts|extends|scores|allows|turns|begins|becomes|gains|earns|locks|rides|brings|lets|says|knows)(?![\w'])/],
];
/* in a story's running text (not its headline) a position is a word: "safety Darren Santana", not "S Darren Santana" */
const RUNNING_RULES=[...PROSE_RULES,['broken','story sentence starts lowercase',/(^|[.!?]["”’)]?\s+)[a-z]/],['grammar','position abbreviation in running text',/(?:^|[^\w(])(?:QB|RB|WR|TE|OL|DL|LB|CB|S|K|P) (?=[A-Z][a-z'’-]+ [A-Z])/]];
function check(strings,where,rules){rules=rules||RULES;
  const found={};
  for(const raw of strings){const s=String(raw);if(!s.trim())continue;
    for(const [kind,name,re] of rules){const m=s.match(re);if(!m)continue;
      if(name==='story sentence starts lowercase'){const i=s.search(re);if(i>0&&ABBR.test(s.slice(0,i+1).trim().split(/\s/).pop()))continue;}
      if(name==='sentence starts lowercase'){/* skip "vs. x", "St. x" and initials */const i=s.search(re);const before=s.slice(0,i+m[0].indexOf(m[0].match(/[.!?]/)[0])+1);if(ABBR.test(before.split(/\s/).pop()))continue;}
      const k=kind+': '+name;(found[k]=found[k]||{kind,name,count:0,examples:[]}).count++;
      if(found[k].examples.length<4){const i=Math.max(0,s.search(re)-40);found[k].examples.push((where?where+': ':'')+s.slice(i,i+120).replace(/\s+/g,' '));}}}
  return found;
}
function merge(a,b){for(const k in b){if(!a[k])a[k]={...b[k],examples:[...b[k].examples]};else{a[k].count+=b[k].count;for(const e of b[k].examples)if(a[k].examples.length<6)a[k].examples.push(e);}}return a;}
function htmlText(h){return String(h).replace(/<(script|style)[\s\S]*?<\/\1>/g,' ').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|div|li|h\d|blockquote|tr|td|th|span|b|i|em|strong|a)>/gi,'$& ').replace(/<[^>]+>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&#x27;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n));}
function domTexts(root){const out=[];const w=root.ownerDocument.createTreeWalker(root,4);let n;while((n=w.nextNode())){const p=n.parentElement;if(p&&/^(SCRIPT|STYLE|TEMPLATE)$/.test(p.tagName))continue;if(n.nodeValue.trim())out.push(n.nodeValue);}
  /* whole blocks too, so rules can see across inline tags ("a <b>8</b>-yard") */
  for(const el of root.querySelectorAll('p,li,h1,h2,h3,h4,blockquote,.sub,.dek'))out.push(el.textContent);return out;}
module.exports={RULES,PROSE_RULES,RUNNING_RULES,check,merge,htmlText,domTexts};
