# Changelog

What changed in Gridiron Football League, and why. Newest first.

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
