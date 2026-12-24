// 조작감: 자동 조준(뒤쪽 대각선 나무도 돌아서 베기), 몬스터가 가까우면 조준 안 함, 가속·감속, 벽 모서리 비켜 가기
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 640 } });
  const until = (fn, arg, t = 120000) => p.waitForFunction(fn, arg, { timeout: t }).then(() => true).catch(() => false);
  await until(() => window.__game && __game.WORLD && __game.scene() === 'dun', null, 180000);
  const setup = () => p.evaluate(() => { const g = __game, W = g.WORLD, P = g.player, x = W.spawn.x + 40, y = W.spawn.y - 60; g.setClock(13); P.x = (x + .5) * 32; P.y = (y + .5) * 32 - 8; P.vx = P.vy = 0; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 4; i++) g.setCell(x + i, y + j, 0, false); g.dun.mons.length = 0; return { x, y }; });
  const r = {};
  let o = await setup();
  r.aim = await p.evaluate(o => { const g = __game, P = g.player; g.setCell(o.x - 1, o.y + 1, 1, false); P.dx = 1; P.dy = 0; P.atkCd = 0; g.attack(); return { dx: P.dx, dy: P.dy, hit: Object.keys(g.dun.nhp).length }; }, o);
  o = await setup();
  r.noAimNearMon = await p.evaluate(o => { const g = __game, P = g.player; g.setCell(o.x - 1, o.y + 1, 1, false); g.dun.mons.push(g.mkMonT(0, 1, P.x + 40, P.y)); P.dx = 1; P.dy = 0; return g.feelTarget() === null; }, o);
  o = await setup();
  r.accel = await p.evaluate(async () => { const g = __game, P = g.player, sl = ms => new Promise(r => setTimeout(r, ms)); g.JOY.x = 1; g.JOY.y = 0; g.JOY.on = true; await sl(30); const early = Math.hypot(P.vx, P.vy); await sl(500); const full = Math.hypot(P.vx, P.vy); g.JOY.on = false; g.JOY.x = 0; await sl(700); return { early: Math.round(early), full: Math.round(full), stop: Math.round(Math.hypot(P.vx, P.vy)) }; });
  // 모서리: 바로 앞(오른쪽) 칸이 벽이고 살짝 아래로 어긋나 있으면 비켜서 지나가요
  o = await setup();
  r.corner = await p.evaluate(async o => { const g = __game, P = g.player, sl = ms => new Promise(r => setTimeout(r, ms)); g.setCell(o.x + 1, o.y - 1, 12, false); P.x = (o.x + .5) * 32; P.y = (o.y + .5) * 32 - 8 - 13; const y0 = P.y; g.JOY.x = 1; g.JOY.y = 0; g.JOY.on = true; g.setYaw(0); for (let i = 0; i < 72; i++) { g.dun.mons.length = 0; g.sim(1 / 60, 1); } g.JOY.on = false; g.JOY.x = 0; return { moved: Math.round(P.x - (o.x + .5) * 32), dy: Math.round(P.y - y0) }; }, o);
  require('../lib/harness').report(r, errs.slice(0, 4)); await b.close();
})();
