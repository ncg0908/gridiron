# Changelog

What changed in Gridiron Football League, and why. Newest first.

## Fixes from an outside code review

An outside review listed about 60 possible bugs. Each was checked against the code; these were real and are fixed.
None of them changes how games are played out, so results with the same seed are unchanged.

- **Story cards** now show their subtitles again, such as a contract's total value and years, a poll's percentage and
  chart legends. They had been dropped on every Wire card.
- **News feed:** an empty week shows the empty message again instead of a blank box.
- **Watching a game live:** a player's longest play this season no longer shows a wrong number while the game is on.
- **New league or a loaded save:** live-game team colours and playoff odds no longer carry over from the last league,
  and playoff odds update after a mid-week trade or signing.
- **Cover athlete:** a player who re-signed or extended with his own team is no longer called new in town.
- **Job offers:** a team now says how long since its last title, not its first.
- **Gridiron Bowl stories:** a team that lost the Bowl before is now said to have done so.
- **Honors night:** the snubbed finalist's quote shows even when the snub is the MVP race.
- **Free agency recap:** your team's card shows once, with its top signing and its biggest loss, instead of twice.
- **Penalties:** a 5-yard defensive flag on first and 10 now reads "1st and 5", not "automatic first down".
- **Team box scores:** first downs now count touchdown plays and penalty first downs; turnovers count muffed punts and
  kickoff fumbles; sacks count sacks for a safety.
- **Overtime tiebreaker field goal** now goes in the kicker's line, with its distance.
- **Interception returns** that stop short of the goal line no longer claim the full distance.
- **Sportsbook:** total touchdowns now include defensive and return touchdowns.
- **Computer rosters** no longer go over 53 when they sign emergency players.
- **Gridiron IQ:** the preseason issue keeps its preseason numbers when you open it later in the season.
- **Wire stat cards** viewed later in the season no longer rank old numbers against today's totals.
- **Recaps** now name the quarterback on a scramble touchdown.
- **Draft and awards art** show the story's year, not the current year; empty draft or award cards no longer break.
- **Game of the week:** a tie in points per game or allowed is no longer shown as a win for the home team.
- **Comeback stories** no longer call a comeback the biggest of the year when another one ties it.
- **Grammar:** "your Falcons sit" (not "sits"), "Offensive line ranks", "Boston at New York is a coin flip", lists of
  three read "A, B and C", and the Hall of Fame says "No safeties", not "No Ss".
- **Live game, fast speed:** the Gridiron Bowl halftime show runs its shorter fast cut.
- **Drive summaries:** a drive that ends on downs or a fumble now counts its last play's yards.
- **Trade history:** a player no longer in the league no longer pushes the row's text into the picture column.
- **Field view:** extra tight ends and fullbacks stay in to block blitzers, and passes to a blocker are protected on the
  first frame too.
- **Styling:** small green and red up/down marks no longer pick up the draft night layout; the free-agency offer
  buttons no longer change the live game's buttons; the cover-athlete teaser's shine now shows.
- **Trade stories** no longer say a player walks in as the starter when he is the backup on his new team.
- The story checker no longer mistakes "a 23-year-old woman told police she was assaulted by X" for X's age.

Left alone on purpose: claims that were wrong (the touchback line, the global focus outline, the midfield logo
opacity), harmless ones (duplicate picture ids, a shuffle of five plays, two cache keys), the blitz formula (correct
in effect, and changing it would shift every game) and the dead-code list (no effect on play).

## Screens: six fixes from play on an iPhone

- **Out of work, one call on the phone:** the call no longer pushes the screen into scrolling. The beach picture keeps its
  size; the call card got smaller instead (its four facts sit on one row, and the quote and buttons sit closer).
- **Champions screen:** everything fits on one screen with nothing to scroll. The trophy takes the room that is left, the
  logo and headline are a little smaller, and the two buttons share a row. Raise the trophy now beats gently and a shine
  sweeps across it until you press it.
- **Gridiron Bowl scoreboard:** both teams are labelled Neutral, not Away and Home, since the Bowl is at a neutral site.
- **Quick sim top box:** a play that wraps to a second line is no longer cut off at the bottom.
- **Your GM profile:** the reputation bar and the long explanation are gone (the number is still at the top right), and
  the season-by-season list is now a chart of your reputation over time.
- **Position filters** (All, QB, RB and so on) look like the game's tabs, such as My roster, My schedule and Morale, and
  still scroll sideways. The Hall of Fame keeps its gold colours in the same shape.
- The picture checks now include the champions screen and fail if it scrolls, or if a call scrolls the beach screen on
  the two larger iPhone sizes.

## GM career: skill points, reputation and contracts

Your GM now has a long-term loop: do well, your reputation rises, better contract offers come, they pay more skill
points, and the points make you a better GM. Skill points are what you can do; reputation is how the league sees you.
Your points only ever buy the edges the best computer GMs already have, up to the same ceiling, never beyond.

- **Skill points.** Five areas: Development, Draft, Trades, Free agency and Cap. Each starts at 70 and rises 2 a level up
  to 90, the rating of the best computer GMs. Levels cost 1, 1, 2, 2, 3, 3, 4, 4, 5, 5 points (Development costs half as
  much again), with a lifetime cap of 60 points, enough to max about two areas. Points come only from your contract,
  once each offseason; unspent points expire after three seasons, and you get one free respec per career.
- **What each area does.** Your team gets exactly what a computer GM with that rating would get: Development raises how
  fast your players grow, by the same formula the computer GMs use; Draft makes your scouting estimates closer to the
  truth and flags hidden gems your scouts would miss; Trades cuts the extra value other GMs demand from you (about 5%
  at 70, even at 90); Free agency makes players rate your offers a little higher; Cap gives a small discount on
  re-signings and extensions.
- **Reputation replaces your GM rating.** It runs 0 to 100, with 50 neutral. Each season it moves up to 10 points on your
  wins against what your roster was expected to win, with bonuses for division titles, playoff wins, conference titles
  and Gridiron Bowls and a penalty for falling far short, then drifts 15% back toward 50, so it reflects recent form. The
  season-end news says why ("Reputation +7: 12 wins with a roster expected to win 8, won the division"), and your GM
  profile shows the value and its history. It decides who offers you a contract and how many points they pay, how hard
  other GMs bargain with you in trades (8% extra at 0, 5% less at 100), and free agents who care about the front office
  weigh it twice as much as before. Wherever it is compared with a computer GM's rating (job market, Hall of Fame,
  stories, your GM card), the two scales are mapped onto each other.
- **Contracts instead of firings.** No GM is fired mid-contract any more, you or the computer GMs. When a contract ends,
  teams make offers (years and skill points a season); weaker rosters offer more points, contenders fewer. Your own team
  may decline to renew if your reputation is low; with no offers you sit out a season (you keep your points, earn none,
  and your reputation drifts toward 50) and the phone rings the next offseason. Computer GMs follow the same rules, so
  bad organizations still change hands.
- **Screens.** Your GM profile has a full-width Skill points button at the bottom, with a badge for unspent points that is
  highlighted when some are about to expire. It opens the skill sheet: the five areas with level, next cost and effect in
  plain words, points spent against the cap, unspent and expiring points, and the respec. Computer GMs' profiles have no
  such button. The offseason offers screen shows each team, years, points a season and the roster outlook.
- **Old saves** open with 0 points, a reputation mapped from the old 55 to 92 rating, and a contract built from your
  current tenure.
- **Balance check.** 20-season careers with an auto-GM that manages your team the way a computer GM would, with only the
  edges your points buy, in 8 leagues per spending plan, against the teams of the five best computer GMs each season:

  | | titles | Gridiron Bowl trips | playoffs | win % |
  |---|---|---|---|---|
  | before this change (old game) | 4.3% | 7.2% | 48.9% | 52.1% |
  | never spends | 3.3% | 8.3% | 45.0% | 54.0% |
  | spends as it earns, all areas | 2.6% | 5.1% | 48.7% | 53.2% |
  | spends everything on two areas | 9.0% | 15.4% | 63.5% | 59.9% |
  | five best computer GMs | 6.0% | 12.1% | 66.1% | 58.9% |

  A maxed-out GM ends up level with the best computer GMs, not above them. Before tuning, the first version paid points
  too fast and a maxed GM made the playoffs 76% of the time against 68% for the best computer GMs, so point pay was cut
  to about 2 to 3 a season, which also means the 60-point cap only fills over a long career. Reputation now moves: a
  typical career spans 30 points (it was 24 on the old rating), and runs of bad seasons cost the job in 4 of 8 leagues.
  League balance is unchanged with firings gone: team rating spread 3.7 (3.6 before), 60% of bottom-four teams back in
  the top half within three seasons (64% before, within run-to-run noise), and 2.8 GM changes a season (2.9 before).
- The balance tools are `tests/balance/career.js` and `tests/balance/career_report.py`.

## Tests: a quick tier on every pull request, the full suite every night and on every change to main

- Pull requests now run a quick tier instead of the whole suite. It still covers everything that can break a save or a
  game result: the page loads with no errors and the build is up to date, the same seed gives the same results, box
  score totals add up, saves round-trip and every old save opens and keeps playing, the story fact checks, and one
  season played through the menus (the full suite plays ten). The real-browser pictures are a small core set (home,
  team, a player card, league, a box score) at the 390-wide iPhone size, plus any screen named with `--screens` and any
  screen that has no saved picture yet, so a screen a change adds is always checked. Run it with `npm run test:quick`.
- The quick tier takes about 4.5 minutes here, against about 14 for the full suite. On GitHub it runs as two groups
  side by side.
- The full suite still runs automatically: every night, on every push to main (so every build that can be handed over
  has had a full run), and on demand. A failing full run blocks the next delivery of the game until it is fixed.
- Branch protection on main should require both quick groups ("quick tests (group 1 of 2)" and "quick tests (group 2 of
  2)") to pass before a pull request can merge, for admins too, so nothing merges while checks are still running. That
  is a repository setting the owner turns on in GitHub; until then, merges wait for every check by hand.

## Styles: the patch layers merged into the main style files, and 63 !important removed where it provably did nothing

- The five late "patch" style layers (`patch-ui6`, `patch-ui8`, `patch-ui9`, `patch-ui10`, `patch-pf`) are gone. Their
  rules now live in the main style files beside the rules for the same elements: a few were folded into the existing
  rule for that element (the draft lottery rows and buttons, the Hall of Fame number, the team history title) and the
  rest moved in next to their neighbours (lottery and start screen in `base.css`, player card header and trophy in
  `components.css`, bracket in `ceremonies-and-draft.css`, playoff recap cover in `features.css`). The page now has one
  main style block, plus the small logo-size block it always had.
- One rule needed care: draft night's `.dn` class also lands on the lottery's "down" arrows, so the arrows set their own
  padding on `.lt-mv.dn` instead of relying on coming last.
- `!important` went from 183 to 120. The 63 removed are the story tag colours (background, text and shadow for 21 tags).
  For those it was proven, not just observed, that nothing else can win: the only other rule that colours a tag pill is
  the plain pill rule, which is less specific; nothing sets those colours inline or animates them; and none of the
  places that colour a plain span ever holds a story tag. A new check in the `looks` test works out every tag's colour
  in every place story tags appear, so a later rule that paints over them fails the test.
- The other 120 stay because each one is overriding something real: 30 win against another rule in the saved screens,
  19 switch animations off for people who ask their phone for reduced motion, and the rest sit where a rule just as
  specific, an animation or a style set by the game's own code could otherwise win. Round 1 removed !important where the
  saved screens showed no difference, and that is how the draft grades lost their colour: the clash was on a screen the
  test runs never reached. So none was removed this time on that evidence alone.
- How the merge was checked: 422 saved screen states (3 seasons through the menus, 300 random taps and the main screens),
  each worked out at the three iPhone sizes, old styles against new, for every element and every property, including
  pressed states: 0 differences. The screen snapshots in `npm test` match, and on GitHub the real-browser test compares
  its pixel pictures.

## Five things that broke on the iPhone, fixed, each with a check that catches it

Each of these was working before round 1 and was broken by one of its changes. Each now has a test that fails if it
comes back.

- **Ranks spelled out in stat boxes.** The strength-of-schedule story and other stat boxes showed "first", "second" and
  "third" where a stat box needs 1st, 2nd, 3rd. Round 1's wording change (commit 975b20e) switched ranks to words
  everywhere, including the stat boxes, where words don't belong. Stat boxes, power-rank pairs and the all-time and
  season ranks are numbers again; ranks inside a sentence stay as words. The text test now fails on a rank spelled out
  in a stat box.
- **"receiver" with a small r.** Retirement stories for receivers began with a small "receiver ... announced his retirement". The same
  commit dropped the capital. Fixed, and the text test now fails on any story sentence that starts with a small letter.
- **Draft grades lost their color.** Some grade badges (A+, B-, C) came out grey. Round 1's style clean-up (commit
  67a6983) took the priority marker off three grade colors, so a later plain grey rule for the badge painted over
  them. All six grade colors have it back. A new test, `looks`, works out the final color of every grade badge in
  every place the badges are shown, and the browser test checks the same in Chromium.
- **Look-alike team colors in live games.** Two red teams (or two blues) were hard to tell apart on the scoreboard.
  The scoreboard, the win-probability line and the team stats bars now use the same pair of clearly different colors
  as the dots on the field, and the scoreboard text switches between dark and white to stay readable on them. The
  `looks` test checks all 1,984 pairings of teams: the closest pair is now 28.7 apart on the usual color-difference
  scale (under about 25 starts to look alike).
- **The beach was too short.** On the out-of-a-job screen the beach picture had been sized to leave room for the
  tallest card (a team's call), which left a thin strip most of the year. Now its height is worked out on the phone
  itself: it fills the screen when only the quiet card sits under it, and keeps that size all year, so a call or an
  offer scrolls a little on smaller phones instead of shrinking the picture. The browser test checks that the quiet
  screen doesn't scroll, that the beach is a proper size, and that it doesn't change size when a call comes in.

**The picture check was comparing the wrong pictures.** While checking the new beach and grade pictures, it turned out
that every saved picture since the browser test was added showed the same thing: the league scoreboard that opens after
a week is played. It covered the whole page, so every screen (home, team, league, box score and the rest) was a picture
of the week's scores, and the second week never got played because the scoreboard was in the way. The browser test now
closes the scoreboard before each screen, fails if anything covers a screen, fails if two screens come out as the same
picture, and checks that two weeks really were played. It also closes any open card (a player card stayed on top of
the next three screens), and pictures what the phone screen shows rather than a mostly empty 3,700 px page. The screen
snapshots in the page-model test had the same problem (whether the scoreboard was still open depended on timing), so it
closes the scoreboard too. All the saved pictures and snapshots were thrown out and taken again.

**Why the picture check missed the beach and the grades.** The saved pictures it compares against were taken after
round 1, when both were already broken, and neither screen was among the pictures (no draft recap and no beach in
the first two weeks of a new league). Both are now part of the browser test at all three iPhone sizes: a page of every
grade badge, the quiet beach and the beach with a call. When a screen is added to the test, the GitHub check saves
its first picture and commits it; a picture that changes is never saved over, it fails.

## Stories: every claim checked against the game

A new test, `stories`, plays four seasons in each of three leagues (about 1,470 stories) and checks every fact a
story states against the game's own data at the moment the story was written:

- **Records:** every W–L quoted for a team (now or last season), conference rank ("third in the AGC"), the top
  seed, first place in a division, games out of the last playoff spot, and record-book entries.
- **Streaks:** winning and losing streaks, "won N straight", when a streak ran, and the points scored and allowed
  during it.
- **Ages:** players' ages and the years of a retiring player's career.
- **"First since":** first playoff trip, playoff win, title-game trip or Gridiron Bowl trip "since" a year, "first
  in franchise history", and straight trips to the Gridiron Bowl.
- **Clinch and elimination:** a team said to have clinched a playoff spot or its division cannot be caught on the
  remaining schedule, a team said to be eliminated or out of the race cannot get in, and the games left are right.
- **Trade reasons:** the record and power ranking given for each side, "win now" or "rebuild" claims that fit the
  team's record, newcomers said to step straight into the lineup, and cap space cleared.
- **Cap room:** money a team is said to have under the cap.

About 1,940 claims are checked. Before the fix, 12 were wrong, all of one kind: when a team clinched, the story said
where it stood in the conference by raw record, not by the real seeding (division winners first, then
tiebreakers). For example, "Division champion: Atlanta" said Atlanta was sixth in the NGC when it was the fourth
seed. Clinch stories now use the real seed order. A wild card is described as holding a wild card for now (and, when
its record beats the top seed's, that the top seeds go to division winners), and a team tied with the top seed on
record is described as behind on tiebreakers. Every other kind had 0 wrong claims. After the fix: 0 wrong. Game
results are unchanged.

## Live field: four new checks, and the fixes they called for

The live audit (`tests/suites/live.js`) now checks four more things on every play of four games, plus 24 extra games
where only touchdowns, fumbles, muffs and returns are built (those come up only a few times a game). Each was fixed in
the field animation, and building a play is no slower than before (about 122 ms against 123 ms in the same run).

- **Return tacklers.** The man the play-by-play credits with the tackle on a return must be within 1.5 yards of the
  returner when he goes down. 7 of 120 were farther. Now the credited tackler is brought in to arm's length, and when
  a teammate is the one actually making the hit at that moment, the two swap places in the picture. Now 0 of 120.
- **Muffs and fumbles.** The ball must come loose where the play-by-play says, and the man who ends up with it must
  finish on the game's spot for the next play. 5 of 42 were off, mostly scoop-and-returns where the runner ran back
  to the spot he was tackled. The fumble spot now comes from the game's own record, and a downed man no longer slides
  after the whistle. Now 0 of 42.
- **Defenders after a score.** Defenders standing still for half a second after a touchdown, on their feet, counted as
  frozen. There were 394 such cases in 73 scores. Now defenders ease off, jog toward the scorer and peel away to the
  sideline. Now 0.
- **Players too close.** Two players' centres closer than 0.75 yard for more than a quarter second, both standing,
  except handoffs, a pass and its catcher, a tackler wrapping up his runner and two men going up for the same ball.
  There were 53. Two tacklers hitting the same runner now come in from different sides, and the tackler the game
  credits keeps contact without being pushed off. Now 4, and the test fails above 4: an offensive lineman engaged
  with the pass rusher just before a sack, two defenders crossing at a strip sack, a lineman falling on a loose ball
  next to the man who knocked it out, and two teammates walking 0.71 yard apart after the whistle.
- Along the way the older checks improved too: sudden jolts went from 123 to 44, and bodies overlapping from 24+9 to 12+8.

## Real-browser checks, and the tests run on every pull request

- A new test suite, `browser`, opens the game in a real browser (Chromium, through Playwright). It takes a picture of
  every main screen at the three iPhone sizes and compares it pixel by pixel with saved pictures: a screen fails when
  more than 0.1% of its pixels change noticeably, and the differing picture is kept for a look.
- The same suite watches a live game with the computer's processor slowed down four times (Chrome's own throttling,
  roughly an older phone) in clear weather, rain and snow, and measures how long each play takes to prepare and how
  many frames a second the field draws. The first run's numbers are saved, and later runs may not fall more than 20%
  behind on frame rate or take more than 30% longer to prepare a play. Clear weather must also reach 30 frames a
  second, and no play may take more than 1.5 seconds to prepare. (Rain and snow are slower. With the processor slowed four
  times, the saved numbers are 60 frames a second in clear weather, 37 in rain and 20 in snow, and about 0.23 seconds
  to prepare a play. An earlier run measured 26 and 16 for rain and snow, so these numbers move from run to run.)
- The machine these changes are made on has no browser and is not allowed to install one, so there the suite is
  shown as SKIP (never as a pass). A new GitHub Actions workflow (`.github/workflows/test.yml`) runs the whole
  `npm test` on every pull request with Chromium installed, and there a missing browser is a failure. The first run
  saves the reference pictures and commits them to the pull request, so later runs compare against them.
- `npm test` now prints SKIP for a suite that could not run, and the final line says which ones were skipped.
- To get answers sooner, GitHub now runs the suites in four groups side by side (`npm test -- --shard K/4` runs one
  group), and a local `npm test` starts the slowest suites first and runs four at a time.

## Balance: 20 seasons checked, sacks brought up to real levels

Three leagues were each played for 20 seasons through the same calls the menus make, before and after this change,
and compared with real pro football averages from the 2024 season. A new tool does this:
`node tests/balance/simulate.js index.html SEED 20 out.json`, then `python3 tests/balance/report.py out*.json`.

- One thing was clearly off: quarterbacks were sacked about 1.9 times a game, against about 2.4 in the pros. The base
  chance that the pass rush gets home was raised a little (one number in the game sim), and nothing else changed.
  Sacks are now about 2.5 a game. Because sacks end drives, points and yards also came closer to the pros.
- Everything else was left alone, because it was close enough or plainly working as designed:
  - Ratings hold steady over 20 seasons (average player 68.9 at the start, 68.5 after 20 seasons), and the gap between
    good and bad teams stays steady (a typical team is within about 2.5 wins of .500).
  - Players improve by about one point a year until 25, level off at 26 and 27, and decline faster from 30.
  - About half of first-round picks are rated 80 or better by their fourth season, against about 1 in 7 second-rounders.
  - Trades between computer teams look even at the time they are made (5% are lopsided by what the teams knew); the
    hidden part of a player's future makes about 1 in 5 look lopsided later, which is what the sharp GMs exploit. In a
    test of 25 stars, the computer could not be fleeced: landing one took about 1.5 times his real value.
  - About 2 GMs are fired a season (6.5% of teams), after a median of 5 to 6 seasons in the job.
- Because sacks changed, games now play out differently from before for the same random seed, so the same-seed
  check's saved results were updated. All other baseline figures are kept from the original baseline.
- The screen snapshots were saved again for the same reason (different scores and standings on screen; no layout
  change). The text check stopped flagging "a 78 team rating" as a grammar slip: "team rating" is a compound noun.
- The live field audit still beats the baseline on the new games: speed 0, overlaps 24+9 (baseline 37+208).

Per team per game, 3 leagues × 20 seasons:

| | Before | After | Pros (2024) |
|---|---|---|---|
| Points | 23.9 | 23.1 | 22.9 |
| Total yards | 355 | 344 | 337 |
| Pass attempts | 36.8 | 35.9 | 32.7 |
| Completion % | 67.4 | 67.3 | 65.4 |
| Sacks | 1.9 | 2.5 | 2.4 |
| Interceptions | 0.76 | 0.75 | 0.7 |
| Field goals made | 85% | 85% | 84% |
| Extra points made | 96.9% | 96.6% | 95.8% |

## Live field: one speed limit, one final movement pass, twice as fast to prepare

- One human speed limit for everybody on the field. Before, the fastest players could be animated at up to 12 yards a
  second, faster than any real player; now the very fastest run about 10.3 flat out and nobody ever passes 10.9.
  Ratings still matter: above about 9.9 yards a second a faster rating still means a faster man, just by less.
- The stack of clean-up passes at the end of each play is gone. Four separate fix-ups (spacing twice, speed twice, a
  "no teleport" pass and a "smooth start" pass) plus a spacing solver that ran up to three times are replaced by one
  final movement pass: the speed and acceleration solve, then one spacing solve that respects it. The four old passes
  were deleted from the code.
- Tackles are drawn as contact, not as one body inside another: the tackler wraps up on the runner's side at about
  half a yard, two men in on the same stop come in from different sides, and men on the ground lie side by side.
- The final touches of a play are now worked out once, on the version of the play that is actually shown (the field
  can build a play up to four times while it decides who is in which body).
- Faster lookups along each player's path, and less repeated work in the movement passes.
- Rain and snow look the same but cost far less to draw on a phone: the settled snow patches are painted once per play
  instead of every frame, footprints are stamped from a small picture instead of drawn shape by shape, and falling
  flakes and drops are drawn a shade at a time. In a heavy-snow frame with a field full of footprints this cuts the
  drawing calls from about 1,860 to about 800 and removes all 43 gradient builds per frame; rain goes from 116 to 34.
- The field audit now also counts jolts (a man whose speed changes faster than 40 yards a second every second, about
  three times what a sprinter can do), so a jerky animation fails the tests too. Its baseline figure was measured on
  the build before this change.

Live audit, same 627 scenes as the baseline:

| | Baseline | Now |
|---|---|---|
| Faster than humanly possible | 74 | 0 |
| Jolts | 509 | 115 |
| Teammates inside each other | 37 | 17 |
| Opponents inside each other | 208 | 12 |
| Tackles from too far away | 0 | 0 |
| Runner downed at the wrong spot | 0 | 0 |
| Wrong returner | 0 | 0 |
| Time to prepare a play (median) | about 213 ms | about 101 ms |

Game results are unchanged: the field only shows what the play engine decided.

## Stories write correct English themselves

- The story templates now produce correct grammar directly instead of relying on a clean-up pass afterwards. That
  pass used to rewrite about 1 line in 11 (330 of 3,663 in three seasons); it is now a spacing tidy (stray spaces,
  doubled full stops, empty brackets) and changes 0 lines of grammar. A second repair pass and the separate
  "position word" pass were removed too.
  - Counts agree with their nouns ("1 interception", "two 2028 first-round picks").
  - Small numbers, ordinals and money read as words in prose ("a two-year deal", "fifth in the power rankings",
    "$60,000"); tables and cards keep figures.
  - Positions are full words in running text ("safety Darren Santana", "13 defensive linemen went in the first
    round", "Only two quarterbacks make more"); headlines and tables keep the short form.
  - Stat lines in prose read as words ("3,877 yards, 32 touchdowns, 13 interceptions").
  - Names ending in s take a bare apostrophe everywhere ("Hastings' run").
  - Teams: a city is singular ("Denver has"), a plural nickname is plural ("LA Comets have", "NY Skyliners get").
    One small helper decides the verb when the sentence is written, so a story can no longer mix the two.
- To prove nothing was lost, the old repair passes were run in the background on every story of four seasons in
  several simulated leagues (about 1,000 stories on the final version): they would no longer change a single line.
  The few lines they still caught along the way were fixed in the templates (and some of what the old pass did was
  itself wrong, like "two straight LA Comets win").
- Fewer stock phrases: lines that came up again and again now have several wordings ("a team built to win now",
  "more ammunition for the draft", "the best player on the field", "flipped the game with a pick-six").
  Same league, same seed, three seasons:

  | Season | Repeated phrases (before → after) | Times a repeated phrase appears | Most-repeated phrase |
  |---|---|---|---|
  | 1 | 206 → 185 | 820 → 626 | 9 → 6 times |
  | 2 | 305 → 262 | 1,097 → 881 | 7 → 6 times |
  | 3 | 279 → 236 | 1,026 → 776 | 8 → 6 times |

  (A repeated phrase is any six-word run, names aside, that turns up in three or more stories in one season.)
- Story bodies already read as paragraphs: runs of one-line paragraphs only remain in the Game of the Week's
  labelled fact cards, which are meant to be short.
- Game results are unchanged: the same seed still plays out exactly as before.
- The bad-text test now also fails on a position abbreviation in a story's running text, a possessive like
  "Hastings's", or a plural team name with a singular verb.
- The only screen that looks different is the home page's news ticker, which now shows the new wording (and,
  with more wordings to rotate through, sometimes a different story first). Its saved snapshots were updated.

## Errors are no longer hidden

- The code had 133 places that caught an error and silently ignored it, so a real bug could go unnoticed. Each one
  was reviewed:
  - 103 now record the error with a short description of what failed (for example "reading the save" or
    "sheet position") and show it once in the browser's console. The first 40 are kept in a list the tests can
    read, so a problem can be traced instead of guessed at.
  - 30 stay silent on purpose, each with a note saying why that is harmless. These are browser features that are
    missing on some phones (vibration, locking the screen orientation, the font loading check, pointer capture,
    some animations) or storage that is blocked in private browsing, where the game already has a fallback.
- Playing seasons in the tests logs no caught errors at all, so no hidden bug was found behind these. The
  same-seed test now fails if any caught error is logged while playing.

## Styling cleanup

- 149 style rules repeated a selector that was already styled elsewhere (often in a later "patch" layer that
  overrode the first). 79 of them are now folded into the first rule, so those elements are styled in one place;
  overridden values that no longer did anything were dropped. The other 70 stay where they are because moving them
  would change which rule wins (a rule in between, or a different screen-size condition, depends on the order).
- `!important` went from 287 uses to 177. Each removal was checked against 472 recorded screens from real play
  (taps on every screen and two seasons of autoplay): it was dropped only where the element looks the same without
  it. The rest are still needed to beat another forced rule or an animation, or style states the recorded play
  never reached, so they were left alone.
- The screen snapshots at three phone sizes match the baseline exactly: no visible change was intended.

## Code split into source modules

- The one large source file is now split into 75 smaller files in `src/`, grouped by area: styles, app icons,
  shared helpers, the simulation, ratings, stories, the live field and the screens. `src/page.html` lists them in
  the order they run. This makes each part easier to find and change without touching the rest.
- `tools/build.py` joins them back into the same single `index.html`, logos included. The built file is byte for
  byte the same as before the split, so the game plays exactly as it did: the same random seed gives the same
  league and the same results (checked with two seeds over two seasons each).
- The build stops if a file in `src/` is left out of `page.html`, so nothing can go missing quietly.
- The one-file editor copy still works: `tools/make_editor_copy.py` writes it with markers showing where each part
  came from, and the new `tools/apply_editor_copy.py` puts an edited copy back into `src/`. The stored app-icon
  details the editor copy uses were out of date and are now current.

## Test suite (safety net)

- Added an automated test suite that runs with one command, `npm test`, so every later change can be checked
  against how the game behaves today. It covers:
  - the game loading with no errors, as one self-contained file with all 37 logos inside;
  - ten seasons played through the real menus, reopening the save at the start of each season;
  - random tapping on every screen;
  - the live field (players too fast, players inside each other, tackles from too far away, carriers downed in
    the wrong spot, the wrong kick returner) and how long each play takes to prepare;
  - box scores against the play-by-play;
  - all on-screen text for NaN, "undefined", leftover markup and grammar slips;
  - every main screen at three iPhone sizes;
  - saving and reopening, importing a save file, and opening saves made by four older versions of the game.
- The autoplay test plays the way a person would when things go wrong: it fills an empty position from free
  agency or releases a player when the roster is too big, sits out a year after being fired as GM, and signs the
  next GM contract it is offered. It also lets big saves be compressed, as Safari does.
- Limits of the test machine: it is not a real browser, so the screen check compares page structure and layout
  rules rather than real pixel screenshots, and animations that use the browser's animation engine are skipped.
- Recorded today's results as the baseline as the baseline in `tests/BASELINE.md`. No game code changed in this step.
- `tools/build.py` can now write to another file, so the tests can check that `index.html` is up to date.
