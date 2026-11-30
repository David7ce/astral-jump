# Playtest scripts

Browser checks for development. They are Playwright functions, `async (page) => result`,
run with the Playwright MCP tool `browser_run_code_unsafe` against `npm run dev`
(`http://127.0.0.1:5173/`). Nothing here is part of the build. They clear the
`localStorage` of that address. Screenshots go to `test-artifacts/`, which git ignores.

| File | What it checks |
|---|---|
| `bot.js` | Plays eight rooms with the three bodies and the real physics |
| `flow.js` | Jumps to every pill, astral jump, leaving while projected, the attic, the whole ending |
| `title.js` | Title menu, board of times, confirmation, languages |
| `players.js` | Player cards: create, rename, delete, cancel |
| `smoke.mjs` | Runs alone with `node`, headless: every room, each enemy in its plane, the thread, Midnight, the ending |
| `record-gif.js` | Records the wall crossing; needs `node tools/playtest/serve.cjs <dir>` to receive it |
| `serve.cjs` | Serves a folder on port 8917, the way itch serves a subfolder |

Only `smoke.mjs` was run against 0.7. `bot.js` plays the old rooms of chapter 3 and
the others may need small changes.

The bot does not play 1-2, 2-1, 2-2, 3-1 or the attic, does not pick up what is off its
path, and waits for the reserve. It tells whether a room can be finished, not whether it
is fun. A failure is a reason to look, not proof that the room is broken: let go of Shift
with the back still inside a wall and the astral cannot come back. Keep its window in
front, because browsers slow down hidden pages.
