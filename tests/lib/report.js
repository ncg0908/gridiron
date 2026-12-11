/* Writes tests/BASELINE.md: the baseline in plain English. */
'use strict';
function markdown(b){
  const S=b.suites||{},L=[];const d=n=>S[n]&&S[n].details||{};
  L.push('# Test baseline','',`Recorded ${String(b.date).slice(0,10)} at commit ${b.commit}. Run the suite with \`npm test\`; this file is rewritten by \`npm test -- --baseline\`.`,'');
  L.push('| Suite | Result | Summary |','|---|---|---|');
  for(const n of Object.keys(S))L.push(`| ${S[n].title||n} | ${S[n].skipped?'skipped here':S[n].pass?'pass':'FAIL'} | ${String(S[n].summary).replace(/\|/g,'/')} |`);
  L.push('');
  if(S.live){const r=d('live');L.push('## Live field audit','',`${r.plays} plays animated from ${r.games} games, every player sampled 60 times a second.`,'',
    `- Faster than 11 yards a second: ${r.speed} times (fastest ${r.maxSpeed} yd/s)`,`- Teammates overlapping: ${r.overlapSameTeam}; opponents inside each other: ${r.overlapOpponents}`,
    `- Tackles made from more than 1.5 yards away: ${r.tackleFar} of ${r.tackles} (farthest ${r.maxTackleDist} yd)`,`- Ball carrier downed more than a yard from the official spot: ${r.overshoot} of ${r.spots}`,
    `- Wrong returner: ${r.wrongReturner} of ${r.returns}`,`- Time to prepare a play's animation: median ${r.prep&&r.prep.medianMs} ms, 90% under ${r.prep&&r.prep.p90Ms} ms, slowest ${r.prep&&r.prep.maxMs} ms`,'');}
  if(S.text){const r=d('text');L.push('## Text scan','',`${r.stories} stories, ${r.playLines} play-by-play lines and ${r.screens} screens.`,'');
    for(const k of Object.keys(r.findings||{}).sort())L.push(`- ${k}: ${r.findings[k].count} (e.g. "${String(r.findings[k].examples[0]).replace(/\s+/g,' ').slice(0,140)}")`);L.push('');}
  if(S.autoplay){const r=d('autoplay');L.push('## Autoplay through the menus','',`${r.seasons} seasons, ${r.steps} taps, reopened from the save ${r.reloads} times.`,'');
    for(const s of r.perSeason||[])L.push(`- ${s.year}: champion ${s.champion}, ${s.taps} taps, ${s.seconds}s`);L.push('');}
  if(S.save){const r=d('save');L.push('## Saving','');for(const k in (r.roundTrip||{}))L.push(`- ${k} save reopened: ${r.roundTrip[k].changedKeys.length?'changed '+r.roundTrip[k].changedKeys.join(', '):'identical'} (${Math.round(r.roundTrip[k].bytes/1024)} KB${r.roundTrip[k].compressed?', compressed':''})`);
    if(r.import)L.push(`- Exported file imported again: ${r.import.changedKeys.length?'changed':'identical'}`);for(const o of r.oldSaves||[])L.push(`- Old save ${o.file} (${o.saved}): opened as ${o.opened}, played on to ${o.after}${o.errors&&o.errors.length?', errors':''}`);L.push('');}
  if(S.screens){const r=d('screens');L.push('## Screens','',`${Object.keys(r.screens||{}).length} screen snapshots at iPhone SE, iPhone 14 and iPhone 14 Pro Max sizes. Real screenshots: ${r.realScreenshots}.`,'');}
  if(S.browser){const r=d('browser');L.push('## Real browser (Chromium)','');
    if(S.browser.skipped)L.push(`Not run where this baseline was recorded: ${r.skipped||'no Chromium'}. It runs on GitHub Actions on every pull request.`,'');
    else{L.push(`${Object.keys(r.screens||{}).length} screenshots at three iPhone sizes, ${r.mode}.`,'');for(const s of r.speed||[])L.push(`- Live game, ${s.weather}, CPU slowed 4x: ${s.fpsMedian} frames a second (slowest frames ${s.slowFrameMs} ms), prep median ${s.prepMedianMs} ms`);L.push('');}}
  L.push('## What these tests cannot check here','','- Real pixels: there is no browser in this environment, so page heights, the header gap, and how smooth rain and snow look must be checked on the phone.','- Speed on an older iPhone: preparation times above are measured on this computer, not a phone.','');
  return L.join('\n');
}
module.exports={markdown};
