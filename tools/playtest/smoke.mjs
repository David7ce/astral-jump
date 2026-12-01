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
  // A command nobody answers must say its name: a silent wait looks like a slow run.
  const send = (method, params = {}) => new Promise((done, fail) => {
    id += 1;
    const late = setTimeout(() => fail(new Error(`no answer in 20 s: ${method} ${JSON.stringify(params).slice(0, 160)}`)), 20000);
    pending.set(id, (msg) => {
      clearTimeout(late);
      done(msg);
    });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const run = async (expression) => {
    const { result } = await send('Runtime.evaluate', { expression: `(() => { const s = window.__game?.scene.getScene('game'); ${expression} })()`, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description);
    return result.result.value;
  };
  const codes = { Shift: 16, ' ': 32, ArrowRight: 39, ArrowLeft: 37, ArrowDown: 40, e: 69, Escape: 27, w: 87, a: 65, s: 83, d: 68, t: 84, c: 67 };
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
  await room('2-3', 46);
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

  await room('2-3', 46);
  await key('e', true);
  await key('e', false);
  await wait(170);
  await shot('light-sphere');
  check('2-3 the light gives it another body', await run("return s.foes.all.some((o) => o.shines && o.view.texture.key.endsWith('-lit'))"));

  check('2-3 lit, it looks up at the moon', await run("return s.foes.all.some((o) => o.view.texture.key === 'stalker-up-lit')"));

  // By a lantern it comes up to the body, and hurts nobody.
  await room('3-2', 18);
  await wait(300);
  await key('Shift', true);
  await wait(3200);
  await shot('stalker-lantern');
  const beside = await run("return { gap: Math.abs(s.foes.find('stalker').x - 18.5 * 32), hp: s.vitals.hp }");
  await key('Shift', false);
  check('3-2 it stands by the body in the light of the lantern', beside.gap < 40 && beside.hp === 3, JSON.stringify(beside));

  // In the last room it comes up behind, one lantern at a time.
  await room('3-5', 13);
  await run('s.invuln = 99; return 1');
  for (const tx of [28, 41, 50]) {
    await run(`s.placeBody({ x: ${tx} * 32 + 16, y: 512 }); return 1`);
    await wait(500);
  }
  await run('s.placeBody({ x: 91 * 32 + 16, y: 512 }); return 1');
  await wait(1500);
  check('3-5 it has left the place where it was met', await run("return s.foes.find('stalker') === null && s.climber.view.visible && s.climber.at.x > 18 * 32"));

  // Letting go over a moving floor is as forgiving as over stone.
  for (const [name, pad, tx] of [['1-2', 's.movers[0].image', 12], ['2-1', 's.spinners[0].pads[0].image', 9]]) {
    const landed = [];
    for (const gap of [0, 6, 14, 22]) {
      await room(name, tx);
      await run('s.invuln = 99; return 1');
      await key('Shift', true);
      await wait(150);
      await run(`const p = ${pad}; s.placeBody({ x: p.body.center.x, y: p.body.top - ${gap} }); return 1`);
      await wait(34);
      if (gap === 14) await shot(`footing-${name}`);
      await key('Shift', false);
      await wait(110);
      if (gap === 0) await shot(`passage-${name}`);
      await wait(500);
      landed.push(await run(`const p = ${pad}; return Math.abs(s.player.x - p.body.center.x) < 46 && Math.abs(s.player.y - p.body.top) < 6`));
    }
    check(`${name} the body comes to a moving floor`, landed.every(Boolean), landed.join(' '));
  }

  await room('2-2', 41, 4);
  const charged = await until((n) => n.hp < 3, 6000);
  check('2-2 the charger runs at you', charged !== null, JSON.stringify(charged));

  // Jumped over while it runs, it trips and sits, and touching it costs nothing.
  await room('2-2', 41, 4);
  await run("s.invuln = 99; return 1");
  let ran = false;
  for (let i = 0; i < 150 && !ran; i += 1) {
    await wait(20);
    ran = await run("return s.foes.all.find((o) => o.kind === 'charger').mode.mode === 'run'");
  }
  await run("const f = s.foes.all.find((o) => o.kind === 'charger'); s.placeBody({ x: f.x + f.mode.dir * 12, y: f.floor - 60 }); f.wasAhead = true; return 1");
  await wait(120);
  await run("const f = s.foes.all.find((o) => o.kind === 'charger'); s.placeBody({ x: f.x - f.mode.dir * 70, y: f.floor }); return 1");
  let sat = false;
  for (let i = 0; i < 60 && !sat; i += 1) {
    await wait(20);
    sat = await run("return s.foes.all.find((o) => o.kind === 'charger').mode.mode === 'sit'");
  }
  await shot('charger-sits');
  check('2-2 a charger jumped over trips and sits', ran && sat);
  await run("const f = s.foes.all.find((o) => o.kind === 'charger'); s.vitals.hp = 3; s.placeBody({ x: f.x, y: f.floor }); s.invuln = 0; return 1");
  await wait(150);
  check('2-2 a charger on its seat hurts nobody', (await state()).hp === 3);

  // False lights: they run from the astral, take energy, and hurt nobody.
  await room('3-4', 40);
  await run('s.invuln = 99; return 1');
  await key('Shift', true);
  await wait(400);
  const lured = await run("const l = s.lures.lights.find((o) => Math.abs(o.home.x - (43 * 32 + 16)) < 2); s.placeBody({ x: l.at.x - 70, y: l.at.y + 24 }); return { x: l.at.x, y: l.at.y }");
  await wait(250);
  await shot('false-light');
  const fled = await run("const l = s.lures.lights.find((o) => Math.abs(o.home.x - (43 * 32 + 16)) < 2); return { x: l.at.x, y: l.at.y }");
  check('3-4 a false light moves away from the body', Math.hypot(fled.x - 1296, fled.y - 490) > Math.hypot(lured.x - 1296, lured.y - 490) + 8, JSON.stringify([lured, fled]));
  const took = await run("const l = s.lures.lights.find((o) => Math.abs(o.home.x - (43 * 32 + 16)) < 2); const before = { e: s.vitals.energy, hp: s.vitals.hp, n: s.lures.left }; s.placeBody({ x: l.at.x, y: l.at.y + 24 }); return before");
  await wait(120);
  const after = await run('return { e: s.vitals.energy, hp: s.vitals.hp, n: s.lures.left }');
  await key('Shift', false);
  check('3-4 caught, it takes energy and no heart', after.n === took.n - 1 && took.e - after.e >= 12 && after.hp === took.hp, JSON.stringify([took, after]));

  // Chapter 3: only a lantern takes the body.
  await room('3-1', 7);
  await key('Shift', true);
  await wait(150);
  // 128 pixels from the lantern: past its reach, which is 88.
  await run('s.placeBody({ x: 272, y: 505 }); return 1');
  await wait(60);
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
  check('3-1 the body does not hear Lumen', !(await run('return s.dialogue.isOpen')));
  await shot('lumen-pale');
  await key('Shift', true);
  await wait(700);
  await shot('dialogue');
  check('3-1 the astral does, and stays out', await run('return s.dialogue.isOpen && s.astral.active'));
  await key('Shift', false);

  await room('1-1', 25);
  await wait(300);
  check('1-1 the body passes Lumen in silence', !(await run('return s.dialogue.isOpen')));
  await key('Shift', true);
  await key('ArrowRight', true);
  for (let i = 0; i < 40 && !(await run('return s.dialogue.isOpen')); i += 1) await wait(30);
  await key('ArrowRight', false);
  check('1-1 the astral hears Lumen', await run('return s.dialogue.isOpen && s.astral.active'));
  await wait(400);
  await shot('lumen-1-1');
  for (let i = 0; i < 4 && (await run('return s.dialogue.isOpen')); i += 1) {
    await key('e', true);
    await key('e', false);
    await wait(300);
  }
  check('1-1 the astral goes on after the talk', await run('return !s.dialogue.isOpen && s.astral.active && !s.physics.world.isPaused'));
  await key('Shift', false);

  await room('3-5', 87);
  await key('Shift', true);
  await key('ArrowRight', true);
  for (let i = 0; i < 60 && !(await run('return s.dialogue.isOpen')); i += 1) await wait(30);
  await key('ArrowRight', false);
  check('3-5 the astral hears Lumen by the last lantern', await run('return s.dialogue.isOpen && !s.finishing'));
  await shot('lumen-3-5');
  for (let i = 0; i < 4 && (await run('return s.dialogue.isOpen')); i += 1) {
    await key('e', true);
    await key('e', false);
    await wait(300);
  }
  await run('s.placeBody({ x: 91 * 32 + 16, y: 512 }); return 1');
  await wait(60);
  await key('Shift', false);
  const last = await until((n) => !n.astral, 2000);
  check('3-5 the last lantern takes the body without ringing the bell', last?.tx === 91 && !(await run('return s.finishing')), JSON.stringify(last));

  // The stairs are walked, up and down, with no jump.
  await room('3-5', 99);
  await run('s.invuln = 99; return 1');
  await key('ArrowRight', true);
  const upstairs = await until((n) => n.tx >= 117, 6000);
  await key('ArrowRight', false);
  check('3-5 the stairs are walked up', upstairs !== null && upstairs.ty === 12, JSON.stringify(upstairs));
  await shot('stairs');
  await key('ArrowLeft', true);
  const downstairs = await until((n) => n.tx <= 101, 6000);
  await key('ArrowLeft', false);
  check('3-5 and down', downstairs !== null && downstairs.ty === 15, JSON.stringify(downstairs));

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
  check('3-5 the bell rings and it dawns', await run('return s.belfry !== null && s.finishing'));
  await wait(7200);
  check('3-5 the bell makes everyone luminous', await run("return s.foes.all.length > 0 && s.foes.all.every((o) => o.view.texture.key.endsWith('-lit'))"));
  await run("s.cameras.main.pan(s.door.x - 330, s.door.y - 160, 1); return 1");
  await wait(300);
  await shot('bell-luminous');
  await run("s.cameras.main.pan(s.door.x + 40, s.door.y - 150, 1); return 1");
  await wait(150);
  await shot('bell-stalker');
  await wait(3200);
  check('3-5 the stalker sits, and it is the only one not lit', await run("return s.climber.view.texture.key === 'stalker-seat'"));
  await shot('bell-seat');
  await wait(3200);
  await shot('bell-lantern');
  await wait(7600);
  const active = () => run(`return window.__game.scene.getScenes(true).map((x) => x.scene.key).join()`);
  await wait(700);
  await shot('story');
  check('3-5 ends the tower', (await active()) === 'ending', await active());
  await key(' ', true);
  await key(' ', false);
  await wait(1500);
  check('the first ending plays whole', (await active()) === 'ending', await active());
  await wait(4000);
  await shot('ending-wake');
  for (let i = 0; i < 110 && (await active()) === 'ending'; i += 1) await wait(300);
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

  // Interface: the mouse in the pause, the lessons, the body of the run and the phone.
  const scene = (name) => run(`return window.__game.scene.isActive('${name}')`);
  // Canvas coordinates to page coordinates, whatever the window measures.
  const toPage = (x, y) => run(`const r = window.__game.canvas.getBoundingClientRect(); return { x: r.left + ${x} * r.width / 960, y: r.top + ${y} * r.height / 540 }`);
  const click = async (x, y) => {
    const at = await toPage(x, y);
    await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...at });
    await wait(80);
    await send('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: 1, ...at });
    await wait(60);
    await send('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: 1, ...at });
    await wait(150);
  };
  const tapKey = async (name) => {
    await key(name, true);
    await wait(50);
    await key(name, false);
    await wait(150);
  };
  const rowAt = (icon) => run(`const r = s.pauseMenu.rows.find((x) => x.entry.icon() === '${icon}'); return r.y + 18`);
  await run(`localStorage.clear(); return 1`);
  await send('Page.navigate', { url: 'http://127.0.0.1:5199/?again=1' });
  await wait(1500);
  for (let i = 0; i < 60 && !(await run('return typeof window.__jump === "function"')); i += 1) await wait(300);
  await wait(800);
  await run(`import('/src/core/save.ts').then((m) => m.createProfile('Smoke')); return 1`);
  await wait(300);

  await room('1-1', 40);
  await wait(500);
  check('the camera has moved', (await run('return s.cameras.main.scrollX')) > 300);
  await click(932, 24);
  check('the pause button opens the menu', (await state()).paused);
  await shot('pause');
  await click(400, await rowAt('keys'));
  check('pause: controls opens with the mouse', await run('return s.pauseMenu.card !== null'));
  await shot('controls');
  await click(480, 520);
  check('a click closes the controls', await run('return s.pauseMenu.card === null && s.pauseMenu.isOpen'));
  await click(530, await rowAt('music'));
  check('pause: the slider follows the mouse', Math.abs((await run('return s.pauseMenu.rows[3].entry.level.get()')) - 0.5) < 0.11);
  await click(300, await rowAt('lang'));
  check('pause: the language changes', (await run('return s.lang')) === 'es');
  await shot('pause-es');
  await click(300, await rowAt('lang'));
  await tapKey('Escape');
  check('escape closes the pause', !(await state()).paused);
  await click(932, 24);
  await click(300, await rowAt('play'));
  check('pause: resume with the mouse', !(await state()).paused);
  await click(932, 24);
  await click(300, await rowAt('map'));
  await wait(300);
  check('pause: the map with the mouse', await scene('world-map'));
  await tapKey('s');
  check('the map goes down a row', (await run(`return window.__game.scene.getScene('world-map').selected`)) === await run(`return window.__game.scene.getScene('world-map').entries.findIndex((e) => e.chapter === 1)`));

  await room('1-1', 19);
  await key('Shift', true);
  await key('ArrowRight', true);
  await until((n) => n.tx >= 26, 4000);
  await shot('cord');
  check('the SHIFT key shows in 1-1', await run('return s.hud.showsKey'));
  await key('ArrowRight', false);
  await key('Shift', false);

  // Down: crouch, dive, and let go of a ledge.
  await run("window.__jump('1-1'); return 1");
  await wait(900);
  await key('s', true);
  await wait(200);
  check('down crouches', await run("return s.player.crouching && s.player.texture.key.endsWith('crouch')"));
  await key('d', true);
  const squat = await state();
  await wait(250);
  check('crouched it does not walk', Math.abs((await state()).x - squat.x) < 4);
  await key('d', false);
  await key('s', false);
  await wait(150);
  check('it stands up again', await run('return !s.player.crouching'));
  const spotLedge = await run("const e = [...s.cells].find(([k, v]) => v === 'platform'); return e[0].split(',').map(Number)");
  await run(`s.placeBody({ x: ${spotLedge[0]} * 32 + 40, y: ${spotLedge[1]} * 32 }); return 1`);
  await wait(250);
  const above = await state();
  await key('s', true);
  await wait(80);
  await key('w', true);
  await wait(50);
  await key('w', false);
  await wait(60);
  await key('s', false);
  const below = await until((n) => n.y > above.y + 60, 2000);
  check('down and jump let go of the ledge', below !== null && !below.dead, JSON.stringify([above, below]));
  await until((n) => n.y >= 510, 1500);
  await wait(200);
  const fallFrom = async (dive) => {
    await run('s.placeBody({ x: s.player.x, y: 150 }); return 1');
    if (dive) await key('s', true);
    await wait(220);
    const speed = await run('return s.player.body.velocity.y');
    await key('s', false);
    await wait(600);
    return speed;
  };
  const soft = await fallFrom(false);
  const hard = await fallFrom(true);
  check('down dives', hard > soft * 1.3, `${Math.round(soft)} ${Math.round(hard)}`);

  // The lights: seen and taken only under the sphere.
  await room('1-1');
  const lightAt = await run('const l = s.hidden.lights[0]; return { x: l.x, y: l.y, alpha: l.core.alpha, n: s.hidden.left }');
  check('no light is seen from the body', lightAt.alpha < 0.05, JSON.stringify(lightAt));
  await run(`s.placeBody({ x: ${lightAt.x} - 70, y: 512 }); return 1`);
  await wait(250);
  await key('Shift', true);
  await wait(450);
  check('under the sphere it appears', (await run('return s.hidden.lights[0].core.alpha')) > 0.7);
  await shot('lights');
  await run(`s.vitals.energy = 30; s.player.body.reset(${lightAt.x}, ${lightAt.y} + 24); return 1`);
  await wait(120);
  check('the astral takes it and recovers energy', (await run('return s.hidden.left')) === lightAt.n - 1 && (await state()).energy > 34, JSON.stringify(await state()));
  await key('Shift', false);
  await wait(200);

  // Letting go always leaves the astral: in mid-air, back where the body was.
  await room('1-1', 8);
  const homeAt = await state();
  await key('Shift', true);
  await key('w', true);
  await until((n) => n.ty <= 10, 3000);
  await key('w', false);
  await key('Shift', false);
  await wait(150);
  const recalled = await state();
  check('letting go in mid-air returns to the body', !recalled.astral && Math.abs(recalled.x - homeAt.x) < 6 && Math.abs(recalled.y - homeAt.y) < 6, JSON.stringify(recalled));
  await room('1-1', 19);
  await key('Shift', true);
  await key('d', true);
  await until((n) => n.tx === 21, 3000);
  await key('Shift', false);
  await key('d', false);
  await wait(200);
  const unwalled = await state();
  check('letting go inside a wall returns to the body', !unwalled.astral && unwalled.tx <= 20, JSON.stringify(unwalled));

  // The lessons, played with the keys they teach.
  const titleOn = async () => {
    await run(`window.__game.scene.getScenes(true).forEach((x) => window.__game.scene.stop(x.scene.key)); window.__game.scene.start('title', {}); return 1`);
    await wait(500);
  };
  await titleOn();
  await shot('title-menu');
  await tapKey('e');
  await wait(1100);
  check('a new game opens with the intro', await scene('intro'));
  await wait(9300);
  check('in the intro the body stays on its feet', await run("return window.__game.scene.getScene('intro').children.list.filter((o) => o.texture?.key?.startsWith('hero-')).every((o) => Math.abs(o.angle ?? 0) < 1)"));
  await shot('intro');
  await tapKey('e');
  await wait(500);
  check('no key skips the intro', await scene('intro'));
  for (let i = 0; i < 60 && (await scene('intro')); i += 1) await wait(200);
  await wait(1200);
  check('a first game starts with the lessons', await run('return s.run.tutorial && s.run.next !== null'));
  const lesson = () => run('return s.coach.index');
  await shot('tutorial');
  await key('d', true);
  await until((n) => n.tx >= 9);
  check('lesson 1: moving', (await lesson()) === 1);
  await key('w', true);
  await until((n) => n.tx >= 13, 3000);
  await key('w', false);
  await wait(120);
  check('lesson 2: jumping', (await lesson()) === 2);
  await until((n) => n.tx >= 18, 3000);
  await key('Shift', true);
  await until((n) => n.tx >= 24, 5000);
  await wait(60);
  await shot('tutorial-let-go');
  await key('Shift', false);
  await until((n) => !n.astral, 3000);
  await wait(100);
  check('lesson 3: through the wall', (await lesson()) === 3);
  await until((n) => n.tx >= 29, 3000);
  await key('Shift', true);
  await key('w', true);
  await wait(500);
  await key('w', false);
  for (let i = 0; i < 16 && (await state()).tx < 40; i += 1) {
    // Low over the pit: the cord is fourteen tiles long.
    if ((await state()).y > 440) {
      await key('w', true);
      await wait(120);
      await key('w', false);
    }
    await wait(80);
  }
  // Letting go before landing would be a way back, not across.
  await until((n) => n.tx >= 40 && n.y >= 505, 2500);
  await key('Shift', false);
  await until((n) => !n.astral, 4000);
  await wait(100);
  check('lesson 4: flying over the pit', (await lesson()) === 4, JSON.stringify(await state()));
  await until((n) => n.tx >= 47, 4000);
  await key('d', false);
  await key('Shift', true);
  await wait(120);
  for (let i = 0; i < 2; i += 1) {
    await key('w', true);
    await wait(50);
    await key('w', false);
    await wait(50);
  }
  await wait(100);
  const blinked = await state();
  await key('d', true);
  await until((n) => n.tx >= 53, 3000);
  await key('d', false);
  await key('s', true);
  await until((n) => n.y >= 505, 2000);
  await key('s', false);
  await key('Shift', false);
  await until((n) => !n.astral, 3000);
  await wait(100);
  check('lesson 5: the astral jump', blinked.tx >= 51 && (await lesson()) === 5, JSON.stringify(blinked));
  await key('d', true);
  for (let i = 0; i < 40 && !(await scene('story')); i += 1) await wait(150);
  await key('d', false);
  check('the lessons end in the story of the run', await scene('story'));
  check('and they count for nothing', await run(`return !Object.values(localStorage).some((v) => v.includes('completedLevels'))`));

  await run(`window.__lessons(); return 1`);
  await wait(900);
  await tapKey('t');
  await wait(300);
  check('T skips the lessons', await scene('title'));
  await run(`window.__lessons(); return 1`);
  await wait(900);
  const skip = await run('const b = s.coach.card.list.at(-1); return { x: b.x, y: b.y }');
  await click(skip.x, skip.y);
  await wait(300);
  check('the skip button skips the lessons', await scene('title'));

  // Another body takes the run over.
  await run(`Promise.all([import('/src/core/save.ts'), import('/src/core/run.ts')]).then(([m, r]) => { const x = new r.Run('iris'); x.levelIndex = 2; m.writeSave(x.toSave()); }); return 1`);
  await wait(300);
  await titleOn();
  await tapKey('d');
  await shot('title-continue');
  await tapKey('c');
  await wait(900);
  check('continue with another body', (await run(`return s.run.character.id + ' ' + s.run.level.id`)) === 'nao 1-3');

  // A phone lying down: fingers on the pad, nothing else.
  await send('Emulation.setDeviceMetricsOverride', { width: 740, height: 360, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await send('Page.navigate', { url: 'http://127.0.0.1:5199/?again=2' });
  await wait(1500);
  for (let i = 0; i < 60 && !(await run('return typeof window.__jump === "function"')); i += 1) await wait(300);
  await wait(800);
  await shot('phone-title');
  check('the pad stays out of the title', (await run(`return getComputedStyle(document.getElementById('touch')).display`)) === 'none');
  await run(`window.__lessons(); return 1`);
  await wait(1000);
  await shot('phone-tutorial');
  const arrows = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1], corner: [0.75, -0.75] };
  const spot = (name) => arrows[name]
    ? run(`const r = document.querySelector('.stick').getBoundingClientRect(); const [x, y] = ${JSON.stringify(arrows[name])}; const [dx, dy] = document.body.classList.contains('is-turned') ? [-y, x] : [x, y]; return { x: r.left + r.width / 2 + dx * r.width * 0.4, y: r.top + r.height / 2 + dy * r.width * 0.4 }`)
    : run(`const r = document.querySelector('[data-touch="${name}"]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }`);
  // The protocol cannot lift one finger and keep another: a lifted one stays in
  // the list as a still point, and the page is told that its pointer went up.
  await run(`window.addEventListener('pointerdown', (e) => { window.__pointer = e.pointerId; }, true); return 1`);
  const points = [];
  const fingers = new Map();
  const finger = async (id, name) => {
    const old = fingers.get(id);
    if (name === null) {
      fingers.delete(id);
      if (fingers.size > 0) {
        await run(`document.getElementById('touch').dispatchEvent(new PointerEvent('pointerup', { pointerId: ${old.pointer} })); return 1`);
        return;
      }
      points.length = 0;
      await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      return;
    }
    const at = await spot(name);
    if (old) Object.assign(old.point, at);
    else points.push({ ...at, id: points.length + 1 });
    await send('Input.dispatchTouchEvent', { type: old ? 'touchMove' : 'touchStart', touchPoints: points });
    await wait(40);
    if (!old) fingers.set(id, { point: points.at(-1), pointer: await run('return window.__pointer') });
  };
  const start = await state();
  await finger(1, 'left');
  await wait(80);
  await finger(1, 'right');
  const slid = await until((n) => n.x > start.x + 60, 3000);
  check('phone: the thumb slides from left to right', slid !== null);
  await until((n) => n.tx >= 9, 3000);
  await finger(1, 'corner');
  await until((n) => n.tx >= 13, 3000);
  await finger(1, 'right');
  check('phone: one thumb on the corner walks and jumps', (await state()).tx >= 13, JSON.stringify(await state()));
  await until((n) => n.tx >= 18, 3000);
  await finger(2, 'astral');
  const through = await until((n) => n.tx >= 24, 6000);
  check('phone: SHIFT held leaves the body', through?.astral === true, JSON.stringify(through));
  await shot('phone-astral');
  await finger(2, null);
  check('phone: letting go of SHIFT comes back', (await until((n) => !n.astral, 3000)) !== null);
  await finger(1, null);
  await wait(100);
  const before = await state();
  await wait(300);
  check('phone: letting go stops', Math.abs((await state()).x - before.x) < 12);
  await finger(1, 'down');
  await wait(200);
  check('phone: down crouches', await run('return s.player.crouching'));
  await shot('phone-crouch');
  await finger(1, null);
  await wait(150);
  check('phone: lifting stands up', await run('return !s.player.crouching'));
  await run("window.__jump('1-1'); return 1");
  await wait(900);
  const shelf = await run("const e = [...s.cells].find(([k, v]) => v === 'platform'); return e[0].split(',').map(Number)");
  await run(`s.placeBody({ x: ${shelf[0]} * 32 + 40, y: ${shelf[1]} * 32 }); return 1`);
  await wait(250);
  const high = await state();
  for (let i = 0; i < 2; i += 1) {
    await finger(1, 'down');
    await wait(50);
    await finger(1, null);
    await wait(30);
  }
  check('phone: two taps down let go of the ledge', (await until((n) => n.y > high.y + 60, 2000)) !== null);
  await run(`window.__lessons(); return 1`);
  await wait(1000);
  await finger(1, 'up');
  await wait(120);
  check('phone: up jumps', await run('return s.player.body.velocity.y < 0'));
  await finger(1, null);
  await wait(900);
  await finger(1, 'astral');
  await wait(160);
  await run('s.hurt(0); return 1');
  await wait(400);
  check('phone: a blow wakes up, with SHIFT still held', await run('return !s.astral.active'));
  await finger(1, null);
  await wait(100);
  check('phone: the room is closer and the interface is not', await run("return s.cameras.main.zoom === 1.4 && s.cameras.getCamera('ui').zoom === 1"));
  check('phone: fullscreen is offered', await run("return getComputedStyle(document.getElementById('full')).display !== 'none'"));
  const pauseAt = await toPage(922, 32);
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [pauseAt] });
  await wait(60);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(300);
  check('phone: the pause button', (await state()).paused);
  await shot('phone-pause');
  const at = await toPage(300, await rowAt('play'));
  await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] });
  await wait(60);
  await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await wait(300);
  check('phone: a tap resumes', !(await state()).paused);
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await wait(700);
  await shot('phone-portrait');
  // Upright, the page is turned: the game fills it and the finger still lands.
  const upright = await run(`const r = HTMLCanvasElement.prototype.getBoundingClientRect.call(window.__game.canvas); return { w: r.width, h: r.height, left: r.left, top: r.top, turned: document.body.classList.contains('is-turned') }`);
  check('phone upright: the game turns and fills the screen', upright.turned && upright.h > 650 && upright.w > 370 && upright.left >= -1 && upright.left + upright.w <= 391, JSON.stringify(upright));
  const tap = async (x, y) => {
    const point = { x: upright.left + upright.w * (1 - y / 540), y: upright.top + upright.h * x / 960 };
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
    await wait(60);
    await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await wait(300);
  };
  await tap(922, 32);
  await shot('phone-upright-pause');
  const music = await run('return s.pauseMenu.rows[3].y + 20');
  await tap(530, music);
  check('phone upright: the slider follows the finger', Math.abs((await run('return s.pauseMenu.rows[3].entry.level.get()')) - 0.5) < 0.11);
  await tap(300, await rowAt('play'));
  check('phone upright: a tap resumes', !(await state()).paused);
  await finger(1, 'right');
  const upFrom = await state();
  const moved = await until((n) => n.x > upFrom.x + 20, 2000);
  await finger(1, null);
  check('phone upright: the arrow walks', moved !== null);
  await titleOn();
  await shot('phone-upright-title');
  await tap(565, 200);
  check('phone upright: a tap chooses a body', (await run(`return window.__game.scene.getScene('title').selected`)) === 2);
  await shot('phone-upright-chosen');
  await tap(565, 200);
  await wait(600);
  check('phone upright: a second tap plays', await run("return window.__game.scene.isActive('game') || window.__game.scene.isActive('intro')"));
  await titleOn();
  await send('Emulation.setDeviceMetricsOverride', { width: 844, height: 390, deviceScaleFactor: 2, mobile: true });
  await wait(700);
  check('phone lying down: nothing turned', await run(`return !document.body.classList.contains('is-turned') && window.__game.canvas.getBoundingClientRect().width > 650`));
  await shot('phone-back-down');
  await room('2-3', 48);
  await wait(1600);
  await shot('phone-2-3');
  await run("const f = s.foes.all.find((o) => o.kind === 'stalker'); s.placeBody({ x: f.x + 110, y: f.floor }); s.player.facing = -1; return 1");
  await wait(120);
  check('phone: the sun lights up with someone ahead', await run("return document.getElementById('touch').classList.contains('light-ready')"));
  await finger(1, 'light');
  await wait(120);
  await finger(1, null);
  await wait(120);
  check('the light makes it luminous', await run("return s.foes.all.some((o) => o.shines && o.halo.visible && o.view.texture.key.endsWith('-lit'))"));
  await shot('phone-luminous');
  await wait(4300);
  check('and after a while it is a shadow again', await run("return s.foes.all.every((o) => !o.shines && !(o.halo && o.halo.visible))"));
  const offLevel = await run("const m = (q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top + r.height / 2; }; return Math.abs(m('.stick') - m('[data-touch=astral]'))");
  check('phone: SHIFT is level with the stick', offLevel < 2, offLevel);
  check('phone: no SHIFT key in the status', await run('return !s.hud.showsKey'));
  await room('3-1', 5);
  await finger(1, 'astral');
  await wait(1200);
  await shot('phone-dialogue');
  await finger(1, null);
  check('the interface raises no errors', errors.length === 0, errors.join(' | '));
  ws.close();
} finally {
  browser.kill();
  await server.close();
}
console.log(failed === 0 ? 'all good' : `${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
