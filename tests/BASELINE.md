# Test baseline

Recorded 2026-12-11 at commit 213df33. Run the suite with `npm test`; this file is rewritten by `npm test -- --baseline`.

| Suite | Result | Summary |
|---|---|---|
| Game loads with no errors | pass | loads with 0 errors, build up to date, 5188 KB single file, 37 logos embedded |
| Same seed gives the same league | pass | 2 seeds × 2 seasons, repeatable |
| Box score matches play-by-play | pass | 18 games, 2917 plays, 2977 box-score numbers checked, 0 mismatches |
| Live-game field audit | pass | 627 scenes in 4 games: speed 74, overlaps 37+208, far tackles 0/839, spot misses 0/384, wrong returners 0/25, prep median 203.9 ms |
| Bad-text scan of on-screen text | pass | 105 stories, 2413 play lines and 36 screens read: 0 broken, 0 grammar slips |
| Save/load round trip and old-save migration | pass | round trip plain ok, compressed ok, import ok, old saves 5/5 opened and kept playing |
| Random-tap scan of every screen | pass | 300 taps on 36 kinds of button across 29 screens, 0 page errors |
| Every main screen at phone sizes | pass | 33 screen snapshots (3 phone sizes), saved new snapshots; real screenshots not possible here |
| Multi-season autoplay through the real menus | pass | 10 seasons through the menus, 204 taps, 9 save reopens, 0 page errors, 760s |

## Live field audit

627 plays animated from 4 games, every player sampled 60 times a second.

- Faster than 11 yards a second: 74 times (fastest 11.96 yd/s)
- Teammates overlapping: 37; opponents inside each other: 208
- Tackles made from more than 1.5 yards away: 0 of 839 (farthest 1.36 yd)
- Ball carrier downed more than a yard from the official spot: 0 of 384
- Wrong returner: 0 of 25
- Time to prepare a play's animation: median 203.9 ms, 90% under 367.5 ms, slowest 693.4 ms

## Text scan

105 stories, 2413 play-by-play lines and 36 screens.


## Autoplay through the menus

10 seasons, 204 taps, reopened from the save 9 times.

- 2026: champion IND, 27 taps, 57s
- 2027: champion MIA, 29 taps, 73s
- 2028: champion IND, 28 taps, 65s
- 2029: champion PIT, 13 taps, 102s
- 2030: champion DAL, 5 taps, 10s
- 2031: champion PIT, 59 taps, 174s
- 2032: champion WAS, 33 taps, 136s
- 2033: champion TBC, 11 taps, 68s
- 2034: champion NYS, 5 taps, 12s
- 2035: champion PIT, 4 taps, 11s

## Saving

- plain save reopened: identical (897 KB)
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

## Changes to this baseline

- Step 7 (balance): sacks were tuned up to real pro levels, which changes how games play out, so the same-seed
  check's saved results were replaced with the new ones. Every other figure here is still the original baseline.
