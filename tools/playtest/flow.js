async (page) => {
  const d = 'test-artifacts/';
  const o = {};
  const p = await page.context().newPage();
  p.on('pageerror', (e) => (o.err = o.err || []).push(e.message));
  await p.setViewportSize({ width: 960, height: 540 });
  const G = (f, a) => p.evaluate(f, a);
  const ready = () => p.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).some((s) => s.scene.key !== 'boot'), null, { timeout: 40000 });
  const jump = async (r, n) => { await G(([r, n]) => window.__jump(r, n), [r, n]); await p.waitForTimeout(500); };
  const put = (c) => G((c) => window.__game.scene.getScene('game').player.body.reset(c * 32 + 16, 512), c);
  const key = 'astral-jump.p.p.save.v1';
  const saved = () => G((k) => localStorage.getItem(k), key);
  const now = () => G(() => { const s = window.__game.scene.getScenes(true)[0]; return s ? s.scene.key + (s.kind && s.scene.key === 'story' ? ':' + s.kind : '') : 'none'; });
  const until = async (re, max, press) => { let k; for (let i = 0; i < max; i++) { k = await now(); if (re.test(k)) return k; if (press) await p.keyboard.press('Enter', { delay: 40 }); await p.waitForTimeout(450); } return 'timeout ' + k; };
  try {
    await p.goto('http://127.0.0.1:5173/', { waitUntil: 'commit' }); await ready();
    await G(() => { localStorage.clear(); localStorage.setItem('astral-jump.profiles.v1', JSON.stringify({ version: 1, active: 'p', profiles: [{ id: 'p', name: 'Ana', createdAt: 1 }] })); localStorage.setItem('astral-jump.settings.v1', JSON.stringify({ mute: true, language: 'en' })); });
    await p.goto('http://127.0.0.1:5173/?room=2-4&pill=1', { waitUntil: 'commit' }); await ready(); await p.waitForTimeout(700);
    o.url = await G(() => { const s = window.__game.scene.getScene('game'); return s.run.level.id + ' col ' + Math.floor(s.player.x / 32); });
    o.allPills = await G(async () => {
      const { CHAPTERS } = await import('/src/content/chapters.ts'); const { parseLevel } = await import('/src/content/level.ts'); const { pillSpots } = await import('/src/core/devjump.ts');
      let n = 0; const bad = []; const t = performance.now();
      for (const c of CHAPTERS) for (const l of c.levels) { const ps = pillSpots(parseLevel(l)); for (let i = 0; i < ps.length; i++) { window.__jump(l.id, i); await new Promise((r) => setTimeout(r, 120)); const s = window.__game.scene.getScene('game'); n++; if (s.run.level.id !== l.id || Math.abs(s.player.x - ps[i].x) > 45) bad.push(l.id + ':' + i + ' x=' + Math.round(s.player.x) + ' want ' + ps[i].x); } }
      return { n, bad, ms: Math.round(performance.now() - t) };
    });
    const st = () => G(() => { const s = window.__game.scene.getScene('game'); return [s.time.timeScale, Math.round(window.__audio.musicFilter ? window.__audio.musicFilter.frequency.value : -1)]; });
    await jump('1-1'); await p.keyboard.down('Shift'); await p.waitForTimeout(600); o.projected = await st();
    await p.keyboard.press('r', { delay: 40 }); await p.keyboard.up('Shift'); await p.waitForTimeout(1500); o.afterRestart = await st();
    await p.keyboard.down('Shift'); await p.waitForTimeout(600); await G(() => window.__game.scene.getScene('game').pauseEntries().at(-1).run()); await p.keyboard.up('Shift'); await p.waitForTimeout(1500); o.afterQuit = await st();
    const blink = async (room, col) => {
      await jump(room); await put(col); await p.waitForTimeout(250); await p.keyboard.down('Shift'); await p.waitForTimeout(250);
      const read = () => G(() => { const s = window.__game.scene.getScene('game'); return [s.player.x, s.vitals.energy, s.astral.active]; });
      const a = await read(); await p.keyboard.press('Space', { delay: 30 }); await p.waitForTimeout(60); await p.keyboard.press('Space', { delay: 30 }); await p.waitForTimeout(90); const b = await read();
      await p.keyboard.up('Shift'); return { tiles: +((b[0] - a[0]) / 32).toFixed(1), cost: Math.round(a[1] - b[1]), active: b[2] };
    };
    o.open = await blink('1-4', 7); o.wall = await blink('1-4', 20); o.veil = await blink('1-4', 11); o.veilNear = await blink('1-4', 13);
    await jump('1-1'); await put(5); await p.keyboard.down('Shift'); await p.waitForTimeout(900); await p.screenshot({ path: d + 'a1.png' });
    await p.keyboard.down('Space'); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(1100); await p.screenshot({ path: d + 'a2.png' });
    for (const k of ['Space', 'ArrowRight', 'Shift']) await p.keyboard.up(k);
    o.ride = {};
    for (const [from, to] of [[9, 28], [44, 59]]) {
      await jump('2-4'); await put(from);
      o.ride[from] = await G(([from, to]) => new Promise((done) => {
        const g = window.__game, s = g.scene.getScene('game'); let x = 0; const t0 = performance.now();
        Object.defineProperty(s.keys, 'moveX', { get: () => x, configurable: true });
        const f = () => {
          const pl = s.player, tx = Math.floor(pl.x / 32), el = (performance.now() - t0) / 1000;
          if (tx >= to && pl.y <= 514) { g.events.off('prestep', f); return done('crossed in ' + el.toFixed(1) + 's hp=' + s.vitals.hp); }
          if (s.dead || el > 30) { g.events.off('prestep', f); return done('FAILED dead=' + s.dead + ' col=' + tx); }
          const b = s.movers.map((m) => m.image.body).find((b) => b.left > (from - 2) * 32 && b.right < (to + 2) * 32);
          const onMover = pl.x > b.left - 6 && pl.x < b.right + 6;
          if (tx <= from) x = b.left - (from + 1) * 32 < 14 ? 1 : 0;
          else if (onMover) { const mid = (b.left + b.right) / 2; x = to * 32 - b.right < 22 ? 1 : pl.x < mid - 8 ? 1 : pl.x > mid + 8 ? -1 : 0; } else x = 1;
        };
        g.events.on('prestep', f);
      }), [from, to]);
    }
    // The attic must leave the main run alone.
    await G(async (k) => { const { Run } = await import('/src/core/run.ts'); const r = new Run('vero'); r.chapterIndex = 1; localStorage.setItem(k, JSON.stringify(r.toSave(5))); const b = new Run('iris'); b.startBonus(); window.__game.scene.getScenes(true)[0].scene.start('story', { run: b, kind: 'story', chapterIndex: b.chapterIndex }); }, key);
    const before = await saved(); await p.waitForTimeout(900);
    o.atticIn = await until(/game/, 14, true); await p.waitForTimeout(600);
    await G(() => { const s = window.__game.scene.getScene('game'); s.player.body.reset(s.door.x - 40, s.door.y); });
    await until(/story/, 12, false); o.atticEnd = await until(/title/, 30, true); o.atticSaveKept = (await saved()) === before;
    // The real ending, reached while projected.
    await G(async (k) => { const { Run } = await import('/src/core/run.ts'); const r = new Run('iris'); r.chapterIndex = 2; r.levelIndex = 3; r.timeMs = 300000; localStorage.setItem(k, JSON.stringify(r.toSave(5))); window.__game.scene.getScenes(true)[0].scene.start('game', { run: r }); }, key);
    await p.waitForTimeout(900); await G(() => { const s = window.__game.scene.getScene('game'); s.player.body.reset(s.door.x - 90, s.door.y); });
    await p.keyboard.down('Shift'); await p.waitForTimeout(120); await p.keyboard.down('ArrowRight');
    await p.waitForFunction(() => window.__game.scene.getScene('game').finishing, null, { timeout: 8000 }); const t0 = Date.now();
    await p.keyboard.up('ArrowRight'); await p.keyboard.up('Shift'); await p.waitForTimeout(450); await p.screenshot({ path: d + 'a3.png' }); await p.waitForTimeout(350); await p.screenshot({ path: d + 'a4.png' });
    o.finalTo = await until(/story/, 12, false); o.finalMs = Date.now() - t0;
    o.path = []; let prev = '';
    for (let i = 0; i < 40; i++) { const k = await now(); if (k !== prev) o.path.push((prev = k)); if (k === 'title') break; await p.keyboard.press('Enter', { delay: 40 }); await p.waitForTimeout(450); }
    o.saveErased = (await saved()) === null; o.times = await G(() => localStorage.getItem('astral-jump.times.v1'));
    await p.keyboard.press('Enter', { delay: 40 }); await p.waitForTimeout(700); o.again = await now();
  } catch (e) { o.stopped = e.message.slice(0, 300); }
  await p.close();
  return o;
}
