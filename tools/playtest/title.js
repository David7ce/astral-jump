async (page) => {
  const d = 'test-artifacts/';
  const out = [];
  page.on('pageerror', (e) => out.push('PAGEERROR ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') out.push('CONSOLE ' + m.text()); });
  await page.setViewportSize({ width: 960, height: 540 });
  const load = async () => { await page.goto('http://127.0.0.1:5199/'); await page.waitForTimeout(3000); };
  const scene = () => page.evaluate(() => window.__game.scene.getScenes(true).map((s) => s.scene.key).join(','));
  const shot = (n) => page.screenshot({ path: d + n + '.png' });
  const key = async (k) => { await page.keyboard.press(k, { delay: 60 }); await page.waitForTimeout(500); };
  await page.waitForTimeout(1500);
  await load();
  await page.evaluate(() => {
    localStorage.clear();
    const put = (k, v) => localStorage.setItem(k, JSON.stringify(v));
    put('astral-jump.profiles.v1', { version: 1, active: 'a', profiles: [
      { id: 'a', name: 'Ana', createdAt: 1 }, { id: 'b', name: 'Beto', createdAt: 2 }, { id: 'c', name: 'WWWWWWWWWWWWWWWW', createdAt: 3 }] });
    put('astral-jump.settings.v1', { mute: true, language: 'es' });
    put('astral-jump.p.b.progress.v1', { bestTimeMs: 300000 });
  });
  await load();
  const enter = async () => { if ((await scene()) === 'players') await key('Enter'); await page.waitForTimeout(800); };
  out.push('start ' + (await scene())); await enter(); out.push('title ' + (await scene()));
  await shot('t1-nosave');
  // credits record a real run
  await page.evaluate(() => { const g = window.__game; g.scene.getScene('title').scene.start('credits', { run: { character: { id: 'nao', name: 'Nao' }, timeMs: 250000, shards: new Set(['x', 'y']), isBonus: false, replay: false } }); });
  await page.waitForTimeout(1200); await key('Enter'); out.push('after credits ' + (await scene()));
  // replay and attic must not enter the board
  for (const flag of ['isBonus', 'replay']) {
    await page.evaluate((f) => { window.__game.scene.getScene('title').scene.start('credits', { run: { character: { id: 'iris', name: 'Iris' }, timeMs: 1000, shards: new Set(), isBonus: f === 'isBonus', replay: f === 'replay' } }); }, flag);
    await page.waitForTimeout(1200); await key('Enter');
  }
  out.push('times ' + (await page.evaluate(() => localStorage.getItem('astral-jump.times.v1'))));
  await page.evaluate(() => { const k = 'astral-jump.times.v1'; const v = JSON.parse(localStorage.getItem(k)); v.runs.push({ playerId: 'c', character: 'vero', timeMs: 4000000, shards: 9 }); localStorage.setItem(k, JSON.stringify(v)); });
  await key('b'); out.push('B -> ' + (await scene())); await shot('t2-times'); await key('Escape'); out.push('esc -> ' + (await scene()));
  // with a save
  await page.evaluate(() => localStorage.setItem('astral-jump.p.a.save.v1', JSON.stringify({ version: 1, character: 'vero', chapterIndex: 1, levelIndex: 0, checkpoint: null, hp: 3, energy: 100, shards: ['s1', 's2'], seenStory: [], savedAt: 1, timeMs: 1000 })));
  await load(); await enter(); await shot('t3-save');
  await key('ArrowDown'); await key('Enter'); out.push('new once ' + (await scene())); await shot('t4-confirm');
  out.push('save kept ' + (await page.evaluate(() => localStorage.getItem('astral-jump.p.a.save.v1') !== null)));
  await key('ArrowDown'); await key('ArrowUp');
  out.push('armed after moving ' + (await page.evaluate(() => window.__game.scene.getScene('title').armed)));
  for (let i = 0; i < 3; i++) await key('ArrowDown');
  await key('Enter'); out.push('locked attic ' + (await scene())); await shot('t5-attic');
  await key('t'); out.push('T locked ' + (await scene()));
  await key('l'); await page.waitForTimeout(600); await shot('t6-en');
  // mouse: selecting a body must not start a run, clicking the menu must act
  await page.mouse.click(840, 330); await page.waitForTimeout(500);
  out.push('card click ' + (await scene()) + ' selected=' + (await page.evaluate(() => window.__game.scene.getScene('title').selected)));
  await page.mouse.click(120, 284); await page.waitForTimeout(700); out.push('click map row ' + (await scene()));
  await key('Escape'); await key('Enter'); await page.waitForTimeout(800); out.push('continue ' + (await scene()));
  // deleting a player forgets its rows
  await page.evaluate(async () => { const m = await import('/src/core/save.ts'); m.deleteProfile('c'); });
  out.push('after delete ' + (await page.evaluate(() => localStorage.getItem('astral-jump.times.v1'))));
  return out;
}
