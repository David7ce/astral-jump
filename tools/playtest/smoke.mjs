// A short check of the real game in a headless browser of its own: it opens no
// window and shares nothing with the one the owner uses.
//   node tools/playtest/smoke.mjs [folder for screenshots]
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createServer } from 'vite';

const shots = resolve(process.argv[2] ?? 'test-artifacts');
mkdirSync(shots, { recursive: true });

const cache = join(homedir(), 'AppData', 'Local', 'ms-playwright');
const shell = readdirSync(cache)
  .filter((name) => name.startsWith('chromium_headless_shell-'))
  .sort()
  .map((name) => join(cache, name, 'chrome-headless-shell-win64', 'chrome-headless-shell.exe'))
  .filter((path) => existsSync(path))
  .pop();
if (!shell) throw new Error(`no headless shell in ${cache}`);

const server = await createServer({ server: { port: 5199, host: '127.0.0.1' }, logLevel: 'error' });
await server.listen();
const browser = spawn(shell, [
  '--remote-debugging-port=9333',
  `--user-data-dir=${mkdtempSync(join(tmpdir(), 'astral-smoke-'))}`,
  '--window-size=960,540',
  '--mute-audio',
  'about:blank',
], { stdio: 'ignore' });

const wait = (ms) => new Promise((done) => setTimeout(done, ms));
let failed = 0;
const check = (name, ok, detail = '') => {
  if (!ok) failed += 1;
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail === '' ? '' : `  ${detail}`}`);
};

try {
  let target;
  for (let i = 0; i < 50 && !target; i += 1) {
    await wait(200);
    target = await fetch('http://127.0.0.1:9333/json').then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => undefined);
  }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((done) => ws.addEventListener('open', done));
  let id = 0;
  const pending = new Map();
  const errors = [];
  ws.addEventListener('message', ({ data }) => {
    const msg = JSON.parse(data);
    if (msg.id) pending.get(msg.id)?.(msg);
    else if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails.exception?.description ?? msg.params.exceptionDetails.text);
    else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(JSON.stringify(msg.params.args[0]?.value));
  });
  const send = (method, params = {}) => new Promise((done) => {
    id += 1;
    pending.set(id, done);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const run = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression: `(() => { const s = window.__game?.scene.getScene('game'); ${expression} })()`, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const codes = { Shift: 16, ' ': 32, ArrowRight: 39, ArrowLeft: 37, ArrowDown: 40, e: 69, Escape: 27 };
  const key = (name, down) => send('Input.dispatchKeyEvent', { type: down ? 'keyDown' : 'keyUp', key: name, windowsVirtualKeyCode: codes[name], code: name });
  const shot = async (name) => {
    const { result } = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(join(shots, `${name}.png`), Buffer.from(result.data, 'base64'));
  };
  const room = async (name, tx, ty = 15) => {
    await run(`window.__jump('${name}'); return 1`);
    await wait(900);
    if (tx !== undefined) await run(`s.placeBody({ x: ${tx} * 32 + 16, y: ${ty + 1} * 32 }); s.invuln = 0; return 1`);
    await wait(250);
  };
  const state = () => run(`return { x: Math.round(s.player.x), y: Math.round(s.player.y), tx: Math.floor(s.player.x / 32), ty: Math.round(s.player.y / 32) - 1, astral: s.astral.active, hp: s.vitals.hp, energy: Math.round(s.vitals.energy), max: s.vitals.maxEnergy, paused: s.pauseMenu.isOpen, dead: s.dead }`);
  const until = async (test, ms = 6000) => {
    for (const end = Date.now() + ms; Date.now() < end; await wait(30)) {
      const now = await state();
      if (test(now)) return now;
    }
    return null;
  };

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://127.0.0.1:5199/' });
  for (let i = 0; i < 100 && !(await run('return typeof window.__jump === "function"')); i += 1) await wait(300);
  if (errors.length > 0) console.log(errors.join(' | '));
  await wait(1500);

  const ids = ['1-1', '1-2', '1-3', '1-4', '2-1', '2-2', '2-3', '2-4', '3-1', '3-2', '3-3', '3-4', '3-5', '4-1'];
  for (const name of ids) {
    await room(name);
    await shot(`room-${name}`);
    check(`${name} runs`, errors.length === 0 && (await run('return s.foes !== undefined && !s.dead')), errors.splice(0).join(' | '));
  }

  // Chapter 1: the body follows, and nothing hits it while it is empty.
  await room('1-1', 19);
  await key('Shift', true);
  await key('ArrowRight', true);
  const crossed = await until((n) => n.tx >= 24);
  await key('ArrowRight', false);
  await key('Shift', false);
  const follows = await until((n) => !n.astral);
  check('1-1 the body follows through the wall', crossed && follows?.tx >= 23, JSON.stringify(follows));

  // Chapter 2: an empty body is hit, and the player wakes up in it.
  await room('2-3', 48);
  await key('Shift', true);
  await key('ArrowRight', true);
  await wait(500);
  await key('ArrowRight', false);
  await shot('2-3-stalker');
  const hit = await until((n) => n.hp < 3, 8000);
  await key('Shift', false);
  check('2-3 the stalker hits the empty body and wakes it', hit && hit.tx <= 49 && !hit.astral, JSON.stringify(hit));

  // The light puts it to sleep, so the same wait costs nothing.
  await room('2-3', 48);
  await key('ArrowLeft', true);
  await wait(60);
  await key('ArrowLeft', false);
  await key('e', true);
  await wait(60);
  await key('e', false);
  await key('Shift', true);
  const spent = await state();
  const woken = await until((n) => n.hp < 3, 2500);
  await key('Shift', false);
  check('2-3 the light costs energy and puts the stalker to sleep', spent.energy < spent.max && !woken, JSON.stringify(spent));

  await room('2-2', 41, 4);
  const charged = await until((n) => n.hp < 3, 6000);
  check('2-2 the charger runs at you', charged !== null, JSON.stringify(charged));

  // Chapter 3: only a lantern takes the body.
  await room('3-1', 7);
  await key('Shift', true);
  await key('ArrowRight', true);
  await until((n) => n.tx >= 10);
  await key('ArrowRight', false);
  await shot('3-1-thread');
  await key('Shift', false);
  const back = await until((n) => !n.astral);
  check('3-1 letting go far from a lantern returns to the body', back?.tx === 7, JSON.stringify(back));
  await wait(400);
  await key('Shift', true);
  await key('ArrowRight', true);
  await until((n) => n.x >= 12 * 32 + 6);
  await key('Shift', false);
  await key('ArrowRight', false);
  const lit = await until((n) => !n.astral);
  check('3-1 a lantern takes the body and fills the bar', lit?.tx === 12 && lit.energy === lit.max, JSON.stringify(lit));
  check('3-1 the lantern is a save point', (await run('return s.run.checkpoint?.x')) === 12 * 32 + 16);

  await run('s.placeBody({ x: 12 * 32 + 16, y: 512 }); s.run.checkpoint = null; return 1');
  await key('Shift', true);
  await wait(200);
  await key('Shift', false);
  await wait(200);
  check('3-1 the same lantern does not save twice', (await run('return s.run.checkpoint')) === null);

  // Ledges and wheels: up through them, rest on top, down with the key.
  for (const [name, tx, ty, top] of [['2-2', 8, 16, 15], ['3-1', 26, 15, 12]]) {
    await room(name, tx, ty);
    await key('Shift', true);
    await key(' ', true);
    const above = await until((n) => n.y < top * 32 - 20, 4000);
    await key(' ', false);
    const rest = await until((n) => Math.abs(n.y - top * 32) < 3, 4000);
    check(`${name} the astral passes the ledge and rests on it`, above && rest, JSON.stringify(rest));
    await key('ArrowDown', true);
    const below = await until((n) => n.y > top * 32 + 24, 4000);
    await key('ArrowDown', false);
    await key('Shift', false);
    check(`${name} the down key drops it`, below !== null);
  }
  for (const [name, list, level] of [['2-4', 's.movers[0].image', 'mover'], ['2-1', 's.spinners[0].pads[0].image', 'wheel']]) {
    await room(name);
    const up = await run(`
      s.invuln = 99; const p = ${list};
      s.placeBody({ x: p.x + (p.originX === 0 ? p.displayWidth / 2 : 0), y: p.y + 110 });
      return p.y`);
    await key('Shift', true);
    await key(' ', true);
    const past = await until((n) => n.y < up - 60, 4000);
    await key(' ', false);
    await key('Shift', false);
    check(`${name} the astral goes up through the ${level}`, past !== null);
  }

  await room('1-1', 4);
  await key('Shift', true);
  await key('ArrowRight', true);
  await wait(5500);
  const ranged = await state();
  await shot('1-1-range');
  await key('ArrowRight', false);
  await key('Shift', false);
  check('1-1 the range holds at fourteen tiles', ranged.x <= 18 * 32 + 20 && ranged.x > 14 * 32, JSON.stringify(ranged));

  // A lit lamp is a safe place for the body and for the astral.
  await room('2-2', 41, 4);
  await run(`const l = s.lamps.all[0]; l.x = s.player.x; l.y = s.player.y; l.lit = true; s.foes.all.forEach((f) => { f.from = 0; f.to = 9999; }); return 1`);
  await wait(4000);
  check('a lit lamp protects', (await state()).hp === 3);
  await room('1-1', 4);
  await key('ArrowRight', true);
  await wait(60);
  await key(' ', true);
  const jumped = await until((n) => n.tx >= 8, 3000);
  await key(' ', false);
  await key('ArrowRight', false);
  check('1-1 jumping over the altar lights it', jumped !== null && (await run('return s.lamps.all[0].lit')));
  await room('1-1', 4);
  check('1-1 a new run finds it off', !(await run('return s.lamps.all[0].lit')));
  await run('s.vitals.hp = 1; s.placeBody({ x: s.lamps.all[0].x, y: 512 }); return 1');
  await wait(1200);
  await shot('1-1-lamp');
  check('1-1 the altar lights, heals one and saves', (await run('return s.lamps.all[0].lit && s.vitals.hp === 2 && s.run.checkpoint !== null')));
  await run('s.run.checkpoint = null; s.vitals.hp = 1; s.placeBody({ x: 10 * 32, y: 512 }); return 1');
  await wait(200);
  await run('s.placeBody({ x: s.lamps.all[0].x, y: 512 }); return 1');
  await wait(300);
  check('1-1 the altar does it once', (await run('return s.vitals.hp === 1 && s.run.checkpoint === null')));
  await room('2-3', 48);
  await key('Shift', true);
  await until(() => false, 1500);
  await shot('2-3-danger');
  const warned = await run('return s.bodyInDanger');
  await key('Shift', false);
  check('2-3 the body warns before it is hit', warned);

  await room('3-1', 20);
  await key('Shift', true);
  await key('ArrowRight', true);
  await wait(2600);
  const held = await state();
  await key('Shift', false);
  await key('ArrowRight', false);
  check('3-1 the thread holds', held.astral && Math.hypot(held.x - (20 * 32 + 16), held.y - 512) <= 8 * 32 + 8, JSON.stringify(held));

  await room('3-2', 48);
  await run('s.placeBody({ x: 46 * 32, y: 512 }); s.invuln = 0; return 1');
  const walked = await until((n) => n.hp < 3, 6000);
  check('3-2 the turncoat hits on foot', walked !== null, JSON.stringify(walked));
  await room('3-2', 46);
  await run('s.foes.all[1].view.x = 50 * 32; return 1');
  await key('Shift', true);
  await key(' ', true);
  await wait(300);
  await key(' ', false);
  await wait(700);
  await shot('3-2-turncoat');
  const flown = await until((n) => n.hp < 3, 6000);
  await key('Shift', false);
  check('3-2 the turncoat rises and hits the astral', flown !== null && flown.tx === 46, JSON.stringify(flown));

  await room('3-3', 25);
  const gate = () => run(`return [...s.threads.gates.values()][0].body.enable`);
  const opened = await gate();
  await run('s.placeBody({ x: 22 * 32, y: 512 }); s.invuln = 9; return 1');
  await wait(300);
  check('3-3 the plate opens the gate and leaving it shuts it', opened === false && (await gate()) === true);

  await room('3-2', 10);
  await key('Shift', true);
  await wait(300);
  // The cord hangs right across the saw: nothing happens to it.
  await run('s.placeBody({ x: 17 * 32, y: 440 }); s.invuln = 0; return 1');
  await run('const c = s.threads.cutters[0]; c.from = c.to = 470; return 1');
  await run('s.physics.pause(); return 1');
  await wait(1500);
  check('3-2 nothing breaks the cord', (await state()).hp === 3 && (await state()).astral);
  await run('const c = s.threads.cutters[0]; c.from = c.to = s.player.y - 24; c.x = s.player.x; return 1');
  const sawn = await until((n) => n.hp < 3, 2000);
  await run('s.physics.resume(); return 1');
  await key('Shift', false);
  check('3-2 the saw hurts the astral it touches', sawn !== null);

  await room('1-1', 4);
  await key('Shift', true);
  await key('ArrowRight', true);
  await wait(200);
  const slow = await run('return s.player.body.velocity.x');
  await wait(900);
  const fast = await run('return s.player.body.velocity.x');
  await key('ArrowRight', false);
  await wait(350);
  const still = await run('return s.player.body.velocity.x');
  await key('Shift', false);
  check('1-1 the astral gathers speed and stops', fast > slow * 1.2 && Math.abs(still) < 40, [slow, fast, still].map(Math.round).join(' '));

  await room('3-1', 5);
  await wait(700);
  await shot('dialogue');
  check('3-1 the dialogue opens', await run('return s.dialogue.isOpen'));

  await room('3-5', 52);
  await key('Shift', true);
  await key(' ', true);
  await key('ArrowRight', true);
  await until((n) => n.ty <= 9, 3000);
  await shot('3-5-climb');
  await key(' ', false);
  await key('Shift', false);
  await key('ArrowRight', false);

  await room('1-2');
  await run('window.__game.events.emit("blur"); return 1');
  await wait(200);
  check('losing the focus pauses', (await state()).paused);
  await key('Escape', true);
  await key('Escape', false);
  await wait(200);
  check('escape resumes', !(await state()).paused);

  // Midnight, and the end of a real run: door, cards, credits.
  await run(`import('/src/core/save.ts').then((m) => { m.createProfile('Smoke'); m.saveSettings({ ...m.loadSettings(), midnightUnlocked: true }); m.writeSave(s.run.toSave()); }); return 1`);
  await wait(500);
  await run(`window.__game.scene.getScenes(true).forEach((x) => x.scene.stop()); window.__game.scene.start('title', {}); return 1`);
  await wait(700);
  await shot('title');
  await run(`window.__game.scene.start('players'); return 1`);
  await run(`localStorage.clear(); localStorage.setItem('x', '1'); return 1`);
  errors.length = 0;
  await room('1-1');
  await run(`s.run.midnight = true; s.scene.restart({ run: s.run }); return 1`);
  await wait(900);
  const night = await state();
  check('midnight gives one heart', night.hp === 1, JSON.stringify(night));
  await run(`s.run.replay = false; s.run.midnight = false; s.run.hp = 3; s.run.chapterIndex = 2; s.run.levelIndex = 4; s.scene.restart({ run: s.run }); return 1`);
  await wait(900);
  await run('s.placeBody({ x: s.door.x, y: s.door.y }); return 1');
  await wait(1600);
  await shot('bell');
  check('3-5 the bell rings and it dawns', await run('return s.bell !== null && s.finishing'));
  await wait(5400);
  const active = () => run(`return window.__game.scene.getScenes(true).map((x) => x.scene.key).join()`);
  await wait(700);
  await shot('story');
  check('3-5 ends the tower', (await active()) === 'story', await active());
  for (let i = 0; i < 8 && (await active()) === 'story'; i += 1) {
    await wait(700);
    await key(' ', true);
    await key(' ', false);
    await wait(300);
  }
  await wait(1200);
  check('the ending leads to the credits', (await active()) === 'credits', await active());
  await shot('credits');
  check('no errors', errors.length === 0, errors.join(' | '));

  await run(`window.__game.scene.getScenes(true).forEach((x) => x.scene.stop()); window.__game.scene.start('world-map', {}); return 1`);
  await wait(600);
  await shot('world-map');
  await run(`import('/src/core/save.ts').then((m) => m.saveSettings({ ...m.loadSettings(), bonusUnlocked: true, unlockedLevels: ${JSON.stringify(ids)} })).then(() => window.__game.scene.getScene('world-map').scene.restart({})); return 1`);
  await wait(800);
  await shot('world-map-open');
  ws.close();
} finally {
  browser.kill();
  await server.close();
}
console.log(failed === 0 ? 'all good' : `${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
