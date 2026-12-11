# Changelog

What changed in Gridiron Football League, and why. Newest first.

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
