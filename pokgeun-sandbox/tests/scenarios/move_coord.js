// 좌표 방식 이동: 멈추지 않고 미끄러지는지, 물·나무 속에 들어가지 않는지
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 480, height: 320 } });
  await p.waitForFunction(() => window.__game && __game.WORLD && __game.scene() === 'dun' && __game.curPE, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const g = __game, s = g.WORLD.spawn, P = g.player, o = {};
    const run = (x, y, dx, dy, sec) => { P.x = (s.x + x) * 32; P.y = (s.y + y) * 32 - 8; P.vx = P.vy = 0; g.setYaw(0); const l = Math.hypot(dx, dy); g.JOY.x = dx / l; g.JOY.y = dy / l; g.JOY.on = true; let stop = 0, px = P.x, py = P.y; for (let t = 0; t < sec; t += 1 / 60) { g.dun.mons.length = 0; P.hp = 1e6; g.sim(1 / 60, 1); if (t > .3 && Math.hypot(P.x - px, P.y - py) < .25) stop++; px = P.x; py = P.y; } g.JOY.on = false; return { dx: +(P.x / 32 - s.x - x).toFixed(1), dy: +((P.y + 8) / 32 - s.y - y).toFixed(1), stop, wet: g.mvWet(P.x / 32, (P.y + 8) / 32) }; };
    o.fountain = run(.9, 4, 0, -1, 2.5); o.shore = run(4, -16, -1, -1, 4);
    const x = 24, y = 14; for (let j = -4; j <= 4; j++) for (let i = -4; i <= 6; i++) g.setCell(s.x + x + i, s.y + y + j, 0, false); g.setCell(s.x + x + 2, s.y + y, 1, false); o.tree = run(x, y + .75, 1, 0, 1.6);
    const free = []; for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) free.push(!g.mvInside(s.x + x + 2 + (i + .5) / 9, s.y + y + (j + .5) / 9)); o.gap = free.filter(Boolean).length > 40;
    for (let j = -4; j <= 4; j++) g.setCell(s.x + x + 2, s.y + y + j, 12, false); o.wall = run(x, y + .5, 1, .3, 1.2).dx > 1.8;
    let wet = 0, ins = 0, n = 0; for (let k = 0; k < 120; k++) { let X = s.x + (Math.random() * 2 - 1) * 80, Y = s.y + (Math.random() * 2 - 1) * 75; if (g.mvWet(X, Y) || g.mvInside(X, Y)) continue; let a = Math.random() * 7; for (let i = 0; i < 150; i++) { a += (Math.random() - .5) * .6; const q = g.mvMove(X, Y, Math.cos(a) * .08, Math.sin(a) * .08, .26, 0); X = q[0]; Y = q[1]; n++; if (g.mvWet(X, Y)) wet++; if (g.mvInside(X, Y)) ins++; } } o.rand = [n, wet, ins]; return o; });
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
