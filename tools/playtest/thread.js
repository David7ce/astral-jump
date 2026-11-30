async (page) => {
  const d = 'test-artifacts/';
  const out = [];
  const p = await page.context().newPage();
  p.on('pageerror', (e) => out.push('ERR ' + e.message));
  await p.setViewportSize({ width: 960, height: 540 });
  try {
    for (let i = 0; i < 8; i++) { try { await p.goto('http://127.0.0.1:5173/?lab', { timeout: 15000, waitUntil: 'commit' }); break; } catch (e) { await p.waitForTimeout(800); } }
    await p.waitForFunction(() => window.__game && window.__game.scene.isActive('game') && window.__game.scene.getScene('game').lab, null, { timeout: 30000 });
    await p.waitForTimeout(600);
    const G = (f, a) => p.evaluate(f, a);
    // Each leg of the route: stand where the body should wait, project, fly to the anchor, let go.
    out.push(...(await G(async () => {
      const { LAB } = await import('/src/lab/room.ts');
      const s = window.__game.scene.getScene('game'), g = window.__game, T = 32, res = [];
      const act = { x: 0, jump: false, astral: false };
      for (const [n, f] of [['moveX', () => act.x], ['jumpHeld', () => act.jump], ['astralHeld', () => act.astral]]) Object.defineProperty(s.keys, n, { get: f, configurable: true });
      for (const [from, to] of LAB.route) {
        const goal = { x: to[0] * T + 16, y: (to[1] + 1) * T };
        let result = '';
        for (let attempt = 0; attempt < 6 && !result.startsWith('ok'); attempt++) {
          s.vitals.energy = 120; s.vitals.hp = 3; s.invuln = 0; s.lab.charges.refill(); s.lab.hunters.forEach((h) => (h.asleep = 4)); act.astral = false; act.x = 0; act.jump = false;
          s.player.setPosition(from[0] * T + 16, (from[1] + 1) * T); s.player.body.reset(from[0] * T + 16, (from[1] + 1) * T);
          await new Promise((r) => setTimeout(r, 250 + attempt * 170));
          result = await new Promise((done) => {
            const t0 = performance.now();
            const step = () => {
              const el = (performance.now() - t0) / 1000, pl = s.player, far = Math.hypot(pl.x - goal.x, pl.y - goal.y);
              if (el > 0.3 && s.invuln > 0) { off(); return done('hurt at ' + el.toFixed(1) + 's'); }
              if (el > 5) { off(); return done('timeout far=' + Math.round(far)); }
              if (el < 0.1) { act.astral = true; return; }
              act.x = pl.x < goal.x - 6 ? 1 : pl.x > goal.x + 6 ? -1 : 0;
              act.jump = pl.y > goal.y - (Math.abs(pl.x - goal.x) > 20 ? 40 : 4);
              if (far < 34) { act.astral = false; act.x = 0; act.jump = false; }
              if (!s.astral.active && !act.astral) { off(); done(Math.abs(pl.x - goal.x) < 8 ? 'ok ' + el.toFixed(1) + 's try ' + (attempt + 1) : 'came back to ' + Math.round(pl.x / T)); }
            };
            const off = () => g.events.off('prestep', step);
            g.events.on('prestep', step);
          });
        }
        res.push('leg ' + from + '->' + to + ': ' + result);
      }
      return res;
    })));
    const state = () => G(() => { const s = window.__game.scene.getScene('game'); return { x: +(s.player.x / 32).toFixed(1), hp: s.vitals.hp, on: s.astral.active }; });
    await G(() => { const s = window.__game.scene.getScene('game'); s.vitals.energy = 120; s.vitals.hp = 3; });
    await G(() => window.__game.scene.getScene('game').restartLevel(false)); await p.waitForTimeout(1000);
    const put = (x) => G((x) => { const s = window.__game.scene.getScene('game'); s.vitals.energy = 120; s.player.setPosition(x * 32 + 16, 512); s.player.body.reset(x * 32 + 16, 512); }, x);
    await put(28); await p.waitForTimeout(200); await p.keyboard.down('Shift'); await p.waitForTimeout(150); await p.keyboard.down('ArrowRight'); await p.waitForTimeout(3200);
    out.push('gate closed stops the astral ' + JSON.stringify(await state())); await p.screenshot({ path: d + 'thread.png' });
    await p.keyboard.up('ArrowRight'); await p.keyboard.up('Shift'); await p.waitForTimeout(300); out.push('let go far from a lantern ' + JSON.stringify(await state()));
    await put(18); await p.waitForTimeout(100); await p.keyboard.down('Shift'); await p.waitForTimeout(4500); out.push('body alone with a shade ' + JSON.stringify(await state())); await p.keyboard.up('Shift');
    await p.waitForTimeout(1200); await put(70); await p.waitForTimeout(1600); out.push('door restarts the room ' + JSON.stringify(await state()) + ' progress=' + (await G(() => Object.keys(localStorage).filter((k) => /progress|save/.test(k)).length)));
    await G(() => { const s = window.__game.scene.getScenes(true)[0]; s.scene.start('world-map', { character: 'iris', selectedId: '1-1' }); }); await p.waitForTimeout(600); await p.screenshot({ path: d + 'map.png' });
  } catch (e) { out.push('STOP ' + e.message.slice(0, 200)); }
  await p.close();
  return out;
}
