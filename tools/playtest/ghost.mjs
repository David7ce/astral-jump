// Plays again the best tape of each room, headless, with the same keys: the tests
// start from what the owner can do. A drift is put back on the path and counted.
//   node tools/playtest/ghost.mjs [room]
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';
import { GHOSTS } from './plays.mjs';

const only = process.argv[2];
const tapes = existsSync(GHOSTS)
  ? readdirSync(GHOSTS).filter((name) => !only || name.startsWith(only)).map((name) => JSON.parse(readFileSync(join(GHOSTS, name), 'utf8')))
  : [];
if (tapes.length === 0) throw new Error(`no tapes in ${GHOSTS}: play first with play.mjs`);

const cache = join(homedir(), 'AppData', 'Local', 'ms-playwright');
const shell = readdirSync(cache).filter((name) => name.startsWith('chromium_headless_shell-')).sort()
  .map((name) => join(cache, name, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe')).filter((path) => existsSync(path)).pop();
const server = await createServer({ server: { port: 5198, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = spawn(shell, ['--remote-debugging-port=9334', `--user-data-dir=${mkdtempSync(join(tmpdir(), 'astral-ghost-'))}`, '--window-size=960,540', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let failed = 0;
try {
  let target;
  for (let i = 0; i < 50 && !target; i += 1) {
    await wait(200);
    target = await fetch('http://127.0.0.1:9334/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => undefined);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done) => ws.addEventListener('open', done));
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) pending.get(msg.id)?.(msg);
  });
  const send = (method, params = {}) => new Promise((done, fail) => {
    id += 1;
    const late = setTimeout(() => fail(new Error(`no answer in 20 s: ${method}`)), 20000);
    pending.set(id, (msg) => {
      clearTimeout(late);
      done(msg);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const run = async (code) => {
    const { result } = await send('Runtime.evaluate', { expression: `(() => { ${code} })()`, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://127.0.0.1:5198/' });
  for (let i = 0; i < 100 && !(await run('return typeof window.__jump === "function"')); i += 1) await wait(300);
  await wait(1500);
  for (const tape of tapes) {
    await run(`window.__jump('${tape.room}', undefined, '${tape.body}'); return 1`);
    await wait(700);
    await run(`
      const tape = ${JSON.stringify(tape)};
      const s = window.__game.scene.getScene('game');
      const state = (window.__replay = { done: false, drifts: 0, worst: 0, hurts: 0, died: false, ms: 0, where: [] });
      s.placeBody({ x: tape.path[0][1], y: tape.path[0][2] });
      const start = s.run.timeMs;
      let k = 0, p = 0, next = 400, hp = s.vitals.hp;
      const press = (code, down) => { const e = new KeyboardEvent(down ? 'keydown' : 'keyup', { keyCode: code, which: code, bubbles: true }); window.dispatchEvent(e); };
      const step = () => {
        const ms = s.run.timeMs - start;
        if (s.dialogue.isOpen) { s.dialogue.update(1, true); }
        while (k < tape.keys.length && tape.keys[k][0] <= ms) { press(tape.keys[k][1], tape.keys[k][2]); k += 1; }
        while (p < tape.path.length - 1 && tape.path[p + 1][0] <= ms) p += 1;
        if (s.vitals.hp < hp) { state.hurts += 1; state.where.push((ms / 1000).toFixed(1) + 's hurt ' + (s.player.x / 32).toFixed(1)); }
        hp = s.vitals.hp;
        if (s.dead) { state.died = true; state.done = true; }
        if (s.finishing) { state.ms = Math.round(ms); state.done = true; }
        if (ms > tape.ms + 8000) state.done = true;
        if (!state.done && ms >= next) {
          next = ms + 400;
          const far = Math.hypot(s.player.x - tape.path[p][1], s.player.y - tape.path[p][2]);
          state.worst = Math.max(state.worst, Math.round(far));
          if (far > 40) { state.drifts += 1; state.where.push((ms / 1000).toFixed(1) + 's ' + (s.player.x / 32).toFixed(1) + ',' + (s.player.y / 32).toFixed(1) + (s.astral.active ? 'A' : '') + ' tape ' + (tape.path[p][1] / 32).toFixed(1) + ',' + (tape.path[p][2] / 32).toFixed(1) + (tape.path[p][3] ? 'A' : '')); s.placeBody({ x: tape.path[p][1], y: tape.path[p][2] }); }
        }
        if (state.done) { window.__game.events.off('prestep', step); for (const code of new Set(tape.keys.map(([, c]) => c))) press(code, 0); }
      };
      window.__game.events.on('prestep', step);
      return 1`);
    let state;
    for (let i = 0; i < (tape.ms + 15000) / 100; i += 1) {
      await wait(100);
      state = await run('return window.__replay');
      if (state.done) break;
    }
    const ok = state.ms > 0 && !state.died;
    if (!ok) failed += 1;
    if (process.argv.includes('--where')) for (const line of state.where) console.log(`       ${line}`);
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${tape.room} ${tape.body}  best ${(tape.ms / 1000).toFixed(2)} s  replay ${(state.ms / 1000).toFixed(2)} s  drifts ${state.drifts} (worst ${state.worst} px)  hurts ${state.hurts}${state.died ? '  DIED' : ''}`);
  }
  ws.close();
} finally {
  browser.kill();
  await server.close();
}
console.log(failed === 0 ? 'all good' : `${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
