# Changelog

What changed in Gridiron Football League, and why. Newest first.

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
