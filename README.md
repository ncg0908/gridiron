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
| `src/gridiron_base.html` | The same game without the logo images. Edit this file. |
| `logos/originals/`, `logos/cut/` | Team logo sources and the trimmed `.webp` versions the game uses. |
| `logos/special/` | League, conference, All-Star and Honors logos. |
| `tools/build.py` | Puts the logos into `src/gridiron_base.html` and writes `index.html`. |
| `tools/cut_logo.py` | Trims a new logo along its white outline: `python3 tools/cut_logo.py in.jpg logos/cut/ABC.webp preview.png`. |
| `tools/make_icons.py` | Rebuilds the app icons (home screen, browser tab, install) from the league logo in `logos/special/cut/GFL.webp`. |
| `tests/` | The automated test suite (`tests/run.js`), old saves for migration checks, and the baseline. |
| `tools/make_editor_copy.py` | Makes a smaller copy without app-icon images, for editors with upload limits. |

## Making changes

1. Edit `src/gridiron_base.html`. Leave the `LOGO_DATA` line as it is.
2. Run `python3 tools/build.py`.
3. Run the tests: `npm test` (the first time, run `npm install` to get the test library, jsdom).
4. Open `index.html` to play it.

## Tests

`npm test` runs the whole suite (about half an hour); `npm run test:quick` is a shorter version. It checks that the
game loads, plays ten seasons through the real menus, survives random tapping on every screen, keeps the live
field realistic, matches box scores to the play-by-play, shows no broken text, keeps every screen's look at phone
sizes, and saves and loads correctly (including saves from older versions). Today's results are kept in
`tests/BASELINE.md`, and suites that measure quality fail if a change makes them worse. What changed and why is in
`CHANGELOG.md`.
