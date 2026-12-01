# Playtest scripts

Browser checks for development. They are Playwright functions, `async (page) => result`,
run with the Playwright MCP tool `browser_run_code_unsafe` against `npm run dev`
(`http://127.0.0.1:5173/`). Nothing here is part of the build. They clear the
`localStorage` of that address. Screenshots go to `test-artifacts/`, which git ignores.

| File | What it checks |
|---|---|
| `title.js` | Title menu, board of times, confirmation, languages |
| `players.js` | Player cards: create, rename, delete, cancel |
| `smoke.mjs` | Runs alone with `node`, headless: every room, each enemy in its plane, the thread, Midnight, the ending |
| `play.mjs` | Serves the game and records whoever plays it, in this computer only; F9 marks a moment |
| `ghost.mjs` | Plays again, headless, the best tape of each room recorded with `play.mjs` |
| `analyze.mjs` | Reads a recorded game: numbers per room, and the frames around blows, deaths and marks. Needs ffmpeg |
| `plays.mjs` | What `play.mjs` uses to write it down |
| `media.mjs` | Runs alone with `node`: the screenshots and the GIF of the itch page. Needs ffmpeg |
| `record-gif.js` | Records the wall crossing; needs `node tools/playtest/serve.cjs <dir>` to receive it |
| `serve.cjs` | Serves a folder on port 8917, the way itch serves a subfolder |

Only `smoke.mjs` was run against 0.7; the others may need small changes.
