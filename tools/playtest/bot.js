async (page) => {
  const p = await page.context().newPage(); const out = [];
  p.on('pageerror', (e) => out.push('ERR ' + e.message));
  await p.setViewportSize({ width: 960, height: 540 });
  try {
    for (let i = 0; i < 8; i++) { try { await p.goto('http://127.0.0.1:5173/', { timeout: 20000, waitUntil: 'commit' }); break; } catch (e) { await p.waitForTimeout(1000); } }
    await p.waitForFunction(() => window.__jump && window.__game.scene.getScenes(true).some((s) => s.scene.key !== 'boot'), null, { timeout: 40000 });
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem('astral-jump.profiles.v1', JSON.stringify({ version: 1, active: 'b', profiles: [{ id: 'b', name: 'Bot', createdAt: 1 }] })); localStorage.setItem('astral-jump.settings.v1', JSON.stringify({ mute: true, language: 'en' })); });
    for (const who of ['iris', 'nao', 'vero']) for (const drain of [16]) for (const room of ['1-1', '1-3', '1-4', '2-3', '2-4', '3-2', '3-3', '3-4']) {
      const r = await p.evaluate(async ([who, room, drain]) => { (await import('/src/config.ts')).ASTRAL.drain = drain;
        const g = window.__game, T = 32; window.__jump(room, undefined, who); await new Promise((r) => setTimeout(r, 400));
        const s = g.scene.getScene('game'); const t0 = performance.now(); let deaths = 0, wasDead = false, goal = null, why = '', maxX = 0, hooked = null, jumpWas = false, minE = 999; const log = [];
        const cell = (x, y) => s.cells.get(x + ',' + y);
        const col = (x, k) => { for (let y = 4; y < 16; y++) if (cell(x, y) === k) return true; return false; };
        const ground = (x) => cell(x, 16) === 'ground';
        const safe = (x) => ground(x) && cell(x, 15) !== 'hazard' && !col(x, 'wall');
        const act = { x: 0, jump: false, astral: false };
        const think = () => {
          const b = s.player.body, x = s.player.x, tx = Math.floor(x / T), on = s.player.onGround; maxX = Math.max(maxX, x);
          act.x = 1; act.jump = false; act.astral = false;
          if (x > (s.level.door.tx + 2) * T && !s.astral.active) { act.x = -1; goal = null; return; }
          const pit = (k) => !ground(k) && cell(k, 16) !== 'astral';
          const mv = s.movers.map((m) => m.image.body).find((m) => x > m.left - 4 && x < m.right + 4 && Math.abs(b.bottom - m.top) < 10 && on);
          if (mv && !s.astral.active && !ground(tx)) { if (ground(Math.floor((mv.right + 20) / T))) return; const mid = (mv.left + mv.right) / 2 + 20; act.x = x < mid - 6 ? 1 : x > mid + 6 ? -1 : 0; return; }
          if (goal) {
            act.astral = true;
            if (b.left >= goal * T + 2 && safe(tx)) { act.x = 0; act.astral = false; if (on && !s.astral.active) goal = null; return; }
            let need = false; for (let k = tx; k <= Math.min(tx + 1, goal); k++) if (cell(k, 15) === 'hazard' || pit(k)) need = true;
            act.jump = need && b.bottom > 13 * T; return;
          }
          const k = tx + 1, wall = col(k, 'wall'), spike = cell(k, 15) === 'hazard', hole = !ground(k);
          if (wall || spike || hole) {
            if (hole) {
              let e = k, veil = false; while (!ground(e) && e < s.level.width) { if (col(e, 'veil')) veil = true; e++; }
              if (veil) { const m = s.movers.map((m) => m.image.body).find((m) => m.left >= (k - 2) * T && m.right <= (e + 2) * T); if (!m) { why = 'no mover'; act.x = 0; return; } act.x = m.left - k * T < 14 ? 1 : b.right > k * T - 12 ? 0 : 1; return; }
            }
            let e = k; while (!safe(e) && e < s.level.width) e++;
            const cost = Math.min(s.vitals.maxEnergy * 0.24, 4 + (e - k + 2) * 5);
            if (s.vitals.energy < cost) { act.x = 0; why = 'waiting at ' + k; return; }
            goal = e; act.astral = true; return;
          }
          const foe = s.walkers.find((w) => w.x > x && w.x - x < 85 && Math.abs(w.bounds.bottom - b.bottom) < 40);
          if (foe || !on) act.jump = true;
        };
        const hook = () => { const k = s.keys; if (hooked === k) return; hooked = k; goal = null; for (const [n, f] of [['moveX', () => act.x], ['jumpHeld', () => act.jump], ['astralHeld', () => act.astral]]) Object.defineProperty(k, n, { get: f, configurable: true }); const old = k.consume.bind(k); k.consume = (a) => { if (s.dialogue.isOpen && (a === 'jump' || a === 'interact')) return Math.random() < 0.2; if (a === 'jump') { const e = act.jump && !jumpWas && !s.astral.active; jumpWas = act.jump; return e; } return old(a); }; };
        return await new Promise((done) => {
          const off = () => g.events.off('prestep', step);
          const step = () => {
            const el = (performance.now() - t0) / 1000;
            if (!g.scene.isActive('game')) { off(); return done('ok ' + el.toFixed(0) + 's deaths=' + deaths + ' minE=' + Math.round(minE)); }
            if (s.dead && !wasDead) { deaths++; log.push(Math.floor(s.player.x / T) + '/hp' + s.vitals.hp); } wasDead = s.dead;
            if (el > 40) { off(); return done('FAIL max=' + Math.floor(maxX / T) + ' now=' + Math.floor(s.player.x / T) + ' e=' + Math.round(s.vitals.energy) + ' goal=' + goal + ' ' + why + ' deaths ' + log.slice(0, 5)); }
            if (s.keys && s.player && s.player.body && !s.dead && !s.finishing) { hook(); think(); minE = Math.min(minE, s.vitals.energy); }
          };
          g.events.on('prestep', step);
        });
      }, [who, room, drain]);
      out.push(who + ' ' + drain + ' ' + room + ' ' + r);
    }
  } catch (e) { out.push('STOP ' + e.message.slice(0, 200)); }
  await p.close(); return out;
}
