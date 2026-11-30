async (page) => {
  const d = 'test-artifacts/';
  const out = []; page.on('pageerror', (e) => out.push('ERR ' + e.message));
  const load = async () => { await page.goto('http://127.0.0.1:5173/', { timeout: 60000, waitUntil: 'commit' }); await page.waitForFunction(() => window.__game && window.__game.scene.getScenes(true).some((s) => s.scene.key !== 'boot'), null, { timeout: 60000 }); await page.waitForTimeout(1500); };
  await page.waitForTimeout(1500);
  await page.setViewportSize({ width: 1280, height: 720 }); await load();
  await page.evaluate(() => { localStorage.clear(); const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('astral-jump.profiles.v1', { version: 1, active: 'p0', profiles: ['Mara', 'Teo', 'Luz'].map((name, i) => ({ id: 'p' + i, name, createdAt: i })) });
    put('astral-jump.settings.v1', { mute: true, language: 'en' });
    const all = ['1-1', '1-2', '1-3', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3'];
    put('astral-jump.p.p0.progress.v1', { bestTimeMs: 245000, bonusUnlocked: true, completedLevels: all, collectedShards: all });
    put('astral-jump.p.p1.progress.v1', { bestTimeMs: 372000, completedLevels: all, collectedShards: all.slice(0, 6) });
    put('astral-jump.p.p2.progress.v1', { completedLevels: all.slice(0, 4), collectedShards: all.slice(0, 3) });
    put('astral-jump.p.p2.save.v1', { version: 1, character: 'vero', chapterIndex: 1, levelIndex: 1, checkpoint: null, hp: 3, energy: 100, shards: [], seenStory: [], savedAt: 1, timeMs: 1 });
    put('astral-jump.times.v1', { version: 1, runs: [{ playerId: 'p0', character: 'iris', timeMs: 245000, shards: 9 }, { playerId: 'p1', character: 'nao', timeMs: 372000, shards: 6 }] }); });
  await load();
  await page.evaluate(() => { const s = window.__game.scene.getScenes(true)[0]; s.scene.start('players'); }); await page.waitForTimeout(900);
  await page.screenshot({ path: d + 'shot01.png' });
  await page.setViewportSize({ width: 960, height: 540 }); await load();
  await page.evaluate(() => { const s = window.__game.scene.getScenes(true)[0]; s.scene.start('world-map', { character: 'iris', selectedId: '1-1' }); }); await page.waitForTimeout(700);
  await page.keyboard.press('Enter', { delay: 60 });
  await page.waitForFunction(() => window.__game.scene.isActive('game') && window.__game.scene.getScene('game').player, null, { timeout: 8000 });
  await page.waitForTimeout(2500);
  const X = () => page.evaluate(() => { const g = window.__game.scene.getScene('game'); return { x: Math.round(g.player.x), y: Math.round(g.player.y), a: !!g.astral.active, e: Math.round(g.vitals.energy) }; });
  out.push(await X());
  // Start close to the wall so the clip is all about the crossing.
  await page.keyboard.down('ArrowRight');
  for (let i = 0; i < 200 && (await X()).x < 440; i++) await page.waitForTimeout(16);
  await page.keyboard.up('ArrowRight'); await page.waitForTimeout(1800);
  await page.evaluate(() => { const c = document.querySelector('canvas'); const r = new MediaRecorder(c.captureStream(60), { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 20000000 }); const chunks = []; r.ondataavailable = (e) => chunks.push(e.data); window.__stop = () => new Promise((done) => { r.onstop = async () => { await fetch('http://127.0.0.1:8917/clip', { method: 'POST', body: new Blob(chunks) }); done(); }; r.stop(); }); r.start(); });
  await page.waitForTimeout(250);
  // Walk into the wall: the body cannot pass.
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(1500); await page.keyboard.up('ArrowRight'); out.push(await X());
  await page.waitForTimeout(150);
  await page.keyboard.down('Shift'); await page.waitForTimeout(350); out.push(await X());
  await page.keyboard.down('ArrowRight');
  let last; for (let i = 0; i < 200; i++) { last = await X(); if (last.x > 810) break; await page.waitForTimeout(16); }
  out.push(last);
  await page.keyboard.up('ArrowRight'); await page.waitForTimeout(200); await page.keyboard.up('Shift'); await page.waitForTimeout(1000); out.push(await X());
  await page.evaluate(() => window.__stop());
  return out;
}
