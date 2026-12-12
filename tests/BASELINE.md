# Test baseline

Recorded 2026-12-11 at commit c7cea67. Run the suite with `npm test`; this file is rewritten by `npm test -- --baseline`.

| Suite | Result | Summary |
|---|---|---|
| Game loads with no errors | pass | loads with 0 errors, build up to date, 5187 KB single file, 37 logos embedded |
| Same seed gives the same league | pass | 2 seeds × 2 seasons, repeatable |
| Box score matches play-by-play | pass | 18 games, 2895 plays, 3020 box-score numbers checked, 0 mismatches |
| Live-game field audit | pass | 650 scenes in 4 games: speed 0, jolts 123, overlaps 24+9, far tackles 0/827, spot misses 0/384, wrong returners 0/31, prep median 136.6 ms |
| Bad-text scan of on-screen text | pass | 109 stories, 2447 play lines and 39 screens read: 0 broken, 0 grammar slips |
| Save/load round trip and old-save migration | pass | round trip plain ok, compressed ok, import ok, old saves 5/5 opened and kept playing |
| Random-tap scan of every screen | pass | 300 taps on 34 kinds of button across 26 screens, 0 page errors |
| Every main screen at phone sizes | pass | 33 screen snapshots (3 phone sizes), compared with saved snapshots; real screenshots not possible here |
| Multi-season autoplay through the real menus | pass | 10 seasons through the menus, 159 taps, 9 save reopens, 0 page errors, 651s |

## Live field audit

650 plays animated from 4 games, every player sampled 60 times a second.

- Faster than 11 yards a second: 0 times (fastest 10.76 yd/s)
- Teammates overlapping: 24; opponents inside each other: 9
- Tackles made from more than 1.5 yards away: 0 of 827 (farthest 1.35 yd)
- Ball carrier downed more than a yard from the official spot: 0 of 384
- Wrong returner: 0 of 31
- Time to prepare a play's animation: median 136.6 ms, 90% under 250 ms, slowest 576.3 ms

## Text scan

109 stories, 2447 play-by-play lines and 39 screens.


## Autoplay through the menus

10 seasons, 159 taps, reopened from the save 9 times.

- 2026: champion CIN, 27 taps, 61s
- 2027: champion GBL, 29 taps, 87s
- 2028: champion IND, 10 taps, 58s
- 2029: champion CLE, 5 taps, 12s
- 2030: champion CLE, 4 taps, 12s
- 2031: champion SFF, 4 taps, 11s
- 2032: champion NYS, 4 taps, 10s
- 2033: champion NYS, 47 taps, 198s
- 2034: champion DEN, 29 taps, 100s
- 2035: champion LVH, 10 taps, 49s

## Saving

- plain save reopened: identical (889 KB)
- compressed save reopened: identical (357 KB, compressed)
- Exported file imported again: identical
- Old save 479d8dc-mid.json.gz (2026 regular week 6): opened as 2026|regular|6, played on to 2026|regular|8
- Old save 617d5f4-draft.json.gz (2028 draft week 15): opened as 2028|draft|15, played on to 2028|regular|0
- Old save c85d0cd-mid.json.gz (2026 regular week 6): opened as 2026|regular|6, played on to 2026|regular|8
- Old save e63dc43-draft.json.gz (2028 draft week 15): opened as 2028|draft|15, played on to 2028|regular|0
- Old save e63dc43-mid.json.gz (2026 regular week 6): opened as 2026|regular|6, played on to 2026|regular|8

## Screens

33 screen snapshots at iPhone SE, iPhone 14 and iPhone 14 Pro Max sizes. Real screenshots: not taken: there is no browser in this environment (run node tests/screenshots.js on a computer with Playwright).

## What these tests cannot check here

- Real pixels: there is no browser in this environment, so page heights, the header gap, and how smooth rain and snow look must be checked on the phone.
- Speed on an older iPhone: preparation times above are measured on this computer, not a phone.
