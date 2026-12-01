// The screenshots and the GIF of the itch page, from the real game in a headless
// browser of its own. Needs ffmpeg in the PATH.
//   node tools/playtest/media.mjs [folder]
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { createServer } from 'vite';

const out = resolve(process.argv[2] ?? 'test-artifacts/media');
mkdirSync(out, { recursive: true });
const temp = mkdtempSync(join(tmpdir(), 'astral-media-'));
const cache = join(homedir(), 'AppData', 'Local', 'ms-playwright');
const shell = readdirSync(cache)
  .filter((name) => name.startsWith('chromium_headless_shell-'))
  .sort()
  .map((name) => join(cache, name, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'))
  .filter((path) => existsSync(path))
  .pop();
if (!shell) throw new Error(`no headless shell in ${cache}`);

const server = await createServer({ server: { port: 5198, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = spawn(shell, ['--remote-debugging-port=9334', `--user-data-dir=${join(temp, 'profile')}`, '--mute-audio', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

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
  const frames = [];
  const send = (method, params = {}) => new Promise((done) => {
    id += 1;
    pending.set(id, done);
    ws.send(JSON.stringify({ id, method, params }));
  });
  ws.addEventListener('message', ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) pending.get(msg.id)?.(msg);
    else if (msg.method === 'Page.screencastFrame') {
      frames.push({ at: msg.params.metadata.timestamp, data: msg.params.data });
      void send('Page.screencastFrameAck', { sessionId: msg.params.sessionId });
    }
  });
  const run = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression: `(() => { const s = window.__game?.scene.getScene('game'); ${expression} })()`, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const codes = { Shift: 16, ' ': 32, ArrowRight: 39 };
  const key = (name, down) => send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', key: name, windowsVirtualKeyCode: codes[name], code: name });
  const free = async () => { for (const name of Object.keys(codes)) await key(name, false); };
  const view = (width, height) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  const shot = async (name) => {
    const { result } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(out, `${name}.png`), Buffer.from(result.data, 'base64'));
    console.log(name);
  };
  const room = async (name, tx, ty = 15) => {
    await run(`window.__jump('${name}'); return 1`);
    await wait(900);
    await run('s.run.timeMs = 95000; return 1');
    if (tx !== undefined) await run(`s.placeBody({ x: ${tx} * 32 + 16, y: ${ty + 1} * 32 }); s.invuln = 0; return 1`);
    await wait(500);
    // Only the room: what it says would cover the picture.
    await run('s.dialogue.close(); s.hud.toast = () => {}; s.hud.toastTimer = 0; s.hud.toastText.setVisible(false); s.hud.toastBack.setVisible(false); return 1');
    await wait(200);
  };
  const until = async (test, ms = 5000) => {
    for (const end = Date.now() + ms; Date.now() < end; await wait(20)) {
      if (test(await run('return { tx: Math.floor(s.player.x / 32), ty: Math.round(s.player.y / 32) - 1 }'))) return;
    }
    console.log('timed out');
  };
  /** Leaves the body and flies up and ahead to that row. */
  const climb = async (row) => {
    await key('Shift', true);
    await key(' ', true);
    await key('ArrowRight', true);
    await until((n) => n.ty <= row, 3000);
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await view(1280, 720);
  await send('Page.navigate', { url: 'http://127.0.0.1:5198/' });
  for (let i = 0; i < 100 && !(await run('return typeof window.__jump === "function"')); i += 1) await wait(300);
  await wait(1500);
  await run(`return import('/src/core/save.ts').then((m) => { m.createProfile('Iris'); m.saveSettings({ ...m.loadSettings(), language: 'en', mute: true, tutorialDone: true }); return 1; })`);

  await room('1-1', 19);
  await key('Shift', true);
  await key('ArrowRight', true);
  await until((n) => n.tx >= 24);
  await shot('screenshot-01-sphere');
  await free();

  await room('2-1', 10);
  await shot('screenshot-02-wheels');

  await room('2-3', 48);
  await key('Shift', true);
  await key('ArrowRight', true);
  await until((n) => n.tx >= 53);
  await shot('screenshot-03-stalker');
  await free();

  await room('3-2', 8);
  await climb(12);
  await shot('screenshot-04-cord');
  await free();

  await room('3-5', 52);
  await climb(9);
  await shot('screenshot-05-climb');
  await free();

  await room('3-5');
  await run('s.placeBody({ x: s.door.x, y: s.door.y }); return 1');
  await wait(1700);
  await shot('screenshot-06-bell');

  await room('4-1', 13);
  await climb(11);
  await shot('screenshot-07-attic');
  await free();

  const ids = ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3', '2-4', '3-1', '3-2', '3-3', '3-4', '3-5', '4-1'];
  await run(`return import('/src/core/save.ts').then((m) => {
    m.saveSettings({ ...m.loadSettings(), bonusUnlocked: true, unlockedLevels: ${JSON.stringify(ids)}, completedLevels: ${JSON.stringify(ids.slice(0, 9))} });
    window.__game.scene.getScenes(true).forEach((x) => window.__game.scene.stop(x.scene.key));
    window.__game.scene.start('world-map', { selectedId: '3-2' });
    return 1;
  })`);
  await wait(800);
  await shot('screenshot-08-map');

  await run('window.__lessons(); return 1');
  await wait(1200);
  await run('s.placeBody({ x: 18 * 32 + 16, y: 16 * 32 }); return 1');
  await wait(700);
  await key('Shift', true);
  await key('ArrowRight', true);
  await until((n) => n.tx >= 23);
  await shot('screenshot-09-tutorial');
  await free();

  await run(`window.__game.scene.getScenes(true).forEach((x) => window.__game.scene.stop(x.scene.key)); window.__game.scene.start('title', {}); return 1`);
  await wait(800);
  await run(`window.__game.scene.getScenes(true).forEach((x) => window.__game.scene.stop(x.scene.key)); window.__game.scene.start('credits', {}); return 1`);
  await wait(800);

  // The GIF: into the wall, out of the body, through it, and a flight on the cord.
  await view(960, 540);
  await wait(300);
  const record = async (act) => {
    const from = frames.length;
    await send('Page.startScreencast', { format: 'jpeg', quality: 95 });
    await act();
    await send('Page.stopScreencast');
    return frames.slice(from);
  };
  await room('1-1', 18);
  const wall = await record(async () => {
    await key('ArrowRight', true);
    await wait(800);
    await key('ArrowRight', false);
    await wait(150);
    await key('Shift', true);
    await wait(300);
    await key('ArrowRight', true);
    await until((n) => n.tx >= 25);
    await free();
    await wait(800);
  });
  await room('3-5', 52);
  const flight = await record(async () => {
    await wait(300);
    await climb(9);
    await key(' ', false);
    await key('ArrowRight', false);
    await wait(700);
  });
  const list = [];
  [wall, flight].forEach((clip, c) => clip.forEach((frame, i) => {
    const file = `${c}-${String(i).padStart(4, '0')}.jpg`;
    writeFileSync(join(temp, file), Buffer.from(frame.data, 'base64'));
    const gap = clip[i + 1] ? clip[i + 1].at - frame.at : 0.08;
    list.push(`file '${file}'`, `duration ${Math.max(0.001, gap).toFixed(4)}`);
  }));
  writeFileSync(join(temp, 'list.txt'), list.join('\n'));
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', join(temp, 'list.txt'),
    '-vf', 'fps=12,scale=600:338:flags=lanczos,split[a][b];[a]palettegen=max_colors=96:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle',
    join(out, 'sphere-and-cord.gif')]);
  console.log('sphere-and-cord.gif', frames.length, 'frames');
  // The cover and the frame of the page: the flight without its interface.
  await view(960, 540);
  await room('3-5', 52);
  await climb(10);
  await run('s.children.list.filter((o) => o.depth >= 98 || ["seeker", "wisp"].includes(o.texture?.key)).forEach((o) => o.setVisible(false)); return 1');
  await wait(60);
  const cover = resolve('itch-release/.cover');
  const { result: back } = await send('Page.captureScreenshot', { format: 'png' });
  await free();
  writeFileSync(join(cover, 'bg.png'), Buffer.from(back.data, 'base64'));
  const card = async (page, name, width, height, scale = 1) => {
    await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: false });
    await send('Page.navigate', { url: pathToFileURL(join(cover, page)).href });
    await wait(900);
    await shot(name);
  };
  await card('cover.html', 'cover-630x500', 630, 500);
  await card('cover.html', 'cover-1260x1000', 630, 500, 2);
  await card('embed.html', 'embed-bg-960x540', 960, 540);
  ws.close();
} finally {
  browser.kill();
  await server.close();
}
process.exit(0);
