// 마을 광장(촌장·대장장이·탐험가, 경비병 없음)과 북쪽으로 떨어진 포근성(경비병 4명) — 모두 치비 캐릭터 셋
const open = require('../lib/harness'); const D = open.OUT + '/';
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 600 } });
  const until = (fn, arg, t = 120000) => p.waitForFunction(fn, arg, { timeout: t }).then(() => true).catch(() => false);
  await p.keyboard.press('Space');
  await until(() => __game.KAY.ready && __game.WORLD, null, 180000);
  await p.evaluate(() => { __game.setClock(13); __game.setWeather('clear'); __game.enterWorld(); });
  await until(() => __game.scene() === 'dun' && __game.dun.kind === 'world' && __game.dun.vil.some(v => v.model === 'king'));
  const r = {};
  r.square = await p.evaluate(() => { const g = __game, c = g.WORLD.towns[0], near = v => Math.hypot(v.x / 32 - c.x, v.y / 32 - c.y) < 18; const vs = g.dun.vil.filter(near); return { chief: vs.some(v => v.model === 'king'), jobs: vs.filter(v => v.job === '대장장이' || v.job === '탐험가').length, guards: vs.filter(v => v.model === 'guard').length }; });
  await p.evaluate(() => { const g = __game, k = g.dun.vil.find(v => v.model === 'king'), P = g.player; P.x = k.x; P.y = k.y + 5 * 32; P.dx = 0; P.dy = -1; g.setYaw(0); g.dun.mons.length = 0; });
  r.models = await until(() => { const g = __game; const near = g.dun.vil.filter(v => Math.hypot(v.x - g.player.x, v.y - g.player.y) < 12 * 32); return near.length >= 3 && near.every(v => { const e = g.ENT.get(v); return e && e.cbk; }); });
  await p.waitForTimeout(1200); await p.screenshot({ timeout: 180000, path: D + 'npc_square.png' });
  r.castle = await p.evaluate(() => { const g = __game, k = g.WORLD.castle, s = g.WORLD.spawn; const gs = g.dun.vil.filter(v => v.model === 'guard' && Math.hypot(v.x / 32 - k.x, v.y / 32 - k.y) < 12); const P = g.player; P.x = (k.x + .5) * 32; P.y = (k.y + 8) * 32; return { guards: gs.length, dist: Math.round(Math.hypot(k.x - s.x, k.y - s.y)) }; });
  r.guardModels = await until(() => __game.dun.vil.filter(v => v.model === 'guard').every(v => { const e = __game.ENT.get(v); return !e || (e.cbk && e.npc === 'guard'); }), null, 60000);
  await p.waitForTimeout(1200); await p.screenshot({ timeout: 180000, path: D + 'npc_castle.png' });
  require('../lib/harness').report(r, errs.slice(0, 4)); await b.close();
})();
