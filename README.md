# Gridiron Football League

A football general-manager game in a single HTML file. Draft, sign, trade and build a dynasty across seasons, and watch games play out live on the field.

## Play

Open `index.html` in any modern browser. No install or build step is needed.

On a phone, host it with GitHub Pages (Settings → Pages → Deploy from branch `main`, folder `/`), open the link in Safari or Chrome, and use **Add to Home Screen** to run it full screen with its own icon.

Saves are kept in the browser's local storage on each device.

## Layout

| Path | What it is |
|---|---|
| `index.html` | The full game, logos included. This is what you play. |
| `src/page.html` | The page itself, with an include line where each source file goes, in the order the code runs. |
| `src/styles/` | The look, one file per area (base, components, live game, screens, ceremonies, covers and later fixes). |
| `src/js/core/` | Shared constants and helpers. |
| `src/js/sim/` | The simulation: players and teams, games, injuries, penalties, trades, free agency, draft, offseason, GMs, awards. |
| `src/js/ratings/` | Player attributes and development. |
| `src/js/stories/` | News stories, recaps, the Game of the Week and other league writing. |
| `src/js/field/` | The live field: plays, players on the field and the halftime show. |
| `src/js/ui/` | Screens, the scoreboard, the live viewer, faces, logos and art. |
| `src/assets/` | App icons (home screen, browser tab, install). |
| `logos/originals/`, `logos/cut/` | Team logo sources and the trimmed `.webp` versions the game uses. |
| `logos/special/` | League, conference, All-Star and Honors logos. |
| `tools/build.py` | Joins `src/` into one page, adds the team logos and writes `index.html`. |
| `tools/cut_logo.py` | Trims a new logo along its white outline: `python3 tools/cut_logo.py in.jpg logos/cut/ABC.webp preview.png`. |
| `tools/make_icons.py` | Rebuilds the app icons (home screen, browser tab, install) from the league logo in `logos/special/cut/GFL.webp`. |
| `tests/` | The automated test suite (`tests/run.js`), old saves for migration checks, and the baseline. |
| `tools/make_editor_copy.py` | Makes one smaller file of the whole source, without app-icon images, for editors with upload limits. |
| `tools/apply_editor_copy.py` | Puts an edited editor copy back into the files in `src/`. |

## Making changes

1. Edit the file in `src/` for the area you're changing. Leave the `LOGO_DATA` line in `src/js/ui/logo-engine.js` as it is.
   To work on one file instead, run `python3 tools/make_editor_copy.py`, edit the copy, then run
   `python3 tools/apply_editor_copy.py gridiron_for_editing.html` to put the changes back.
2. Run `python3 tools/build.py`.
3. Run the tests: `npm test` (the first time, run `npm install` to get the test library, jsdom).
4. Open `index.html` to play it.

## Tests

`npm test` runs the whole suite (about half an hour); `npm run test:quick` is a shorter version. It checks that the
game loads, plays ten seasons through the real menus, survives random tapping on every screen, keeps the live field
realistic, matches box scores to the play-by-play, checks every news story's facts against the game, shows no broken
text, keeps every screen's look at phone sizes, and saves and loads correctly (including saves from older versions).
Today's results are kept in `tests/BASELINE.md`, and suites that measure quality fail if a change makes them worse.
What changed and why is in `CHANGELOG.md`.
