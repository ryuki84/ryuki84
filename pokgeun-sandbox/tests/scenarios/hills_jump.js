// 땅 높이(산·호수), 발이 땅에 닿는지, 점프·활공, 물에 빠졌을 때, 이미 지은 집 지키기
const open = require('../lib/harness');
(async () => {
  const { b, p, errs, port } = await open({ viewport: { width: 640, height: 420 } }), r = {};
  const ready = pg => pg.waitForFunction(() => window.__game && __game.WORLD && __game.scene() === 'dun' && __game.KAY.ready && __game.curPE, null, { timeout: 90000 });
  await ready(p);
  Object.assign(r, await p.evaluate(() => {
    const g = __game, s = g.WORLD.spawn, V = g.WORLD.vreg; let peak = -9; g.setClock(13); g.setWeather('clear');
    for (let j = -20; j <= 20; j += 2) for (let i = -20; i <= 20; i += 2) peak = Math.max(peak, g.gy(s.x + 62 + i, s.y - 50 + j));
    return { town: +g.gy(s.x + .5, s.y + .5).toFixed(3), village: +g.gy(V.x + 15, V.y + 10).toFixed(3), peak: +peak.toFixed(1), lake: +g.gy(s.x - 64, s.y + 2).toFixed(2), sea: +g.SEA.toFixed(2) };
  }));
  // 몬스터가 끼어들지 않게 비우고, 자리로 옮기는 도우미
  await p.evaluate(() => { const g = __game; window.go = (dx, dy, clear = 6) => { const P = g.player, s = g.WORLD.spawn, x = s.x + dx, y = s.y + dy; for (let j = -clear; j <= clear; j++) for (let i = -clear; i <= clear; i++) if (g.wb(x + i, y + j) && g.wc(x + i, y + j)) g.setCell(x + i, y + j, 0, false); g.dun.mons.length = 0; P.x = (x + .5) * 32; P.y = (y + .5) * 32 - 8; P.vx = P.vy = 0; P.hp = 1e6; P.inv = 1e6; g.JOY.on = false; return { x, y }; }; });
  await p.evaluate(() => go(50, -40)); await p.waitForTimeout(2500);
  r.onHill = await p.evaluate(() => { const g = __game, P = g.player, m = g.curPE.g, c = g.cam.position; return { g: +g.gy(P.x / 32, (P.y + 8) / 32).toFixed(3), model: +m.position.y.toFixed(3), cam: +(c.y - g.gy(c.x, c.z)).toFixed(2) }; });
  const step = `const run = (sec, f) => { let t = 0; while (t < sec) { g.dun.mons.length = 0; g.sim(1 / 60, 1); t += 1 / 60; if (f && f(t)) break; } return t; };`;
  r.hop = await p.evaluate(st => { const g = __game, P = g.player; eval(st + 'window.run = run'); go(0, 7); g.jump(); let top = 0; const t = run(2, () => { top = Math.max(top, P.air); return !P.air; }); return { top: +top.toFixed(2), land: !P.air, t: +t.toFixed(2) }; }, step);
  r.rock = await p.evaluate(() => { const g = __game, P = g.player, out = {}; for (const k of ['walk', 'jump']) { const o = go(2, -30); for (let j = -3; j <= 3; j++) g.setCell(o.x + 2, o.y + j, 2, false); P.x += 10; g.JOY.x = 1; g.JOY.y = 0; g.JOY.on = true; g.setYaw(0); if (k === 'jump') { run(.1); g.jump(); } run(.9); out[k] = P.x / 32 > o.x + 3; g.JOY.on = false; } return out; });
  const fly = wing => p.evaluate(wing => { const g = __game, P = g.player; g.S.wing = wing; go(62, -42, 2);   /* 꼭대기 결투장(반지름 7칸)은 평평해서 가장자리에서 뛰어요 */ g.setYaw(0); g.JOY.x = 0; g.JOY.y = 1; g.JOY.on = true; const x0 = P.x, y0 = P.y; g.press('ShiftLeft'); let vz = 0, vis = false; run(14, t => { if (P.glide) { vz = Math.min(vz, P.vz); vis = true; } return t > .3 && !P.air; }); g.release('ShiftLeft'); g.JOY.on = false; return { dist: +(Math.hypot(P.x - x0, P.y - y0) / 32).toFixed(1), vz: +vz.toFixed(2), vis }; }, wing);
  r.noWing = await fly(0); r.wing = await fly(1);
  r.splash = await p.evaluate(() => { const g = __game, P = g.player, s = g.WORLD.spawn; let x = s.x - 30; while (g.wb(x - 1, s.y + 2) !== 0) x--; go(x - s.x, 2, 1); run(.2); const x0 = P.x; g.S.wing = 0; g.setYaw(0); g.JOY.x = -1; g.JOY.y = 0; g.JOY.on = true; g.jump(); run(2, t => t > .3 && !P.air); g.JOY.on = false; return { back: Math.abs(P.x - x0) < 48, dry: g.wb(Math.floor(P.x / 32), Math.floor((P.y + 8) / 32)) !== 0 }; });
  // 비탈에 집을 지으면 밑이 평평해지고, 헐면 원래 비탈로 돌아오기
  r.plat = await p.evaluate(() => { const g = __game, s = g.WORLD.spawn, x0 = s.x + 34, y0 = s.y - 27, H = () => { let a = 99, b = -99; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { const h = g.gy(x0 + i + .5, y0 + j + .5); a = Math.min(a, h); b = Math.max(b, h); } return +(b - a).toFixed(2); }; for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) g.setCell(x0 + i, y0 + j, 0, false); const before = H(); const all = c => { for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) g.setCell(x0 + i, y0 + j, c, false); }; all(13); const built = H(); all(0); return { before, built, after: H() }; });
  // 호수가 생길 자리에 예전에 지은 벽이 있던 저장
  const q = await b.newPage({ viewport: { width: 320, height: 240 } }); await open.routes(q);
  const sp = await p.evaluate(() => ({ ...__game.WORLD.spawn, N: __game.WORLD.N }));
  await q.addInitScript(([k]) => { localStorage.setItem('pokgeun-sandbox', JSON.stringify({ sv: 4, bells: 10, inv: {}, wver: 2, wedits: { [k]: 12 } })); }, [(sp.y + 2) * sp.N + sp.x - 64]);
  await q.goto(`http://localhost:${port}/index.html`); await q.waitForFunction(() => window.__game && __game.WORLD, null, { timeout: 90000 });
  r.keep = await q.evaluate(() => { const g = __game, s = g.WORLD.spawn; return { lake: g.wb(s.x - 66, s.y + 4) === 0, mtn: g.gy(s.x + 62, s.y - 50) > 12 }; });
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
