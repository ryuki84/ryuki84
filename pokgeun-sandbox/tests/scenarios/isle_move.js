// 예전(끝없는 지도) 저장을 새 섬으로 옮기기: 지은 것은 재료로, 가구는 가구로, 원본은 따로 보관
const open = require('../lib/harness');
(async () => {
  const { b, p, errs, port } = await open({ viewport: { width: 480, height: 320 } }), r = {}, KEY = 'pokgeun-sandbox';
  const ready = q => q.waitForFunction(() => window.__game && __game.WORLD && __game.scene() === 'dun', null, { timeout: 90000 }); await ready(p);
  const q0 = await p.evaluate(() => { const g = __game, W = g.WORLD, B = g.BUILD, wall = B.find(b => b.code === 12), k = (x, y) => (W.spawn.y + y) * W.N + W.spawn.x + x; return { wall: wall.cost, chair: g.FURN_CODE('chair'), k: [k(40, 40), k(41, 40), k(42, 40)] }; });
  const c = await b.newContext({ viewport: { width: 480, height: 320 } }), q = await c.newPage(); await open.routes(q);
  const old = { sv: 4, wver: 2, lv: 7, xp: 3, bells: 910, inv: { apple: 3 }, mat: { wood: 5 }, fin: {}, room: [{ id: 'chair', x: 3, y: 4 }], tale: { i: 2, on: 0, have: 0 }, trees: [], wedits: { [q0.k[0]]: 12, [q0.k[1]]: 12, [q0.k[2]]: q0.chair }, wp: { t5: 1 }, wpos: [1, 1] };
  await q.addInitScript(([K, o]) => { if (!localStorage.getItem(K)) localStorage.setItem(K, JSON.stringify(o)); }, [KEY, old]);
  await q.goto(`http://localhost:${port}/index.html`); await ready(q);
  const see = () => q.evaluate(() => { const g = __game, S = g.S, P = g.player, s = g.WORLD.spawn; return { wver: S.wver, lv: S.lv, bells: S.bells, apple: S.inv.apple, room: S.room.length, tale: S.tale.i, edits: Object.keys(S.wedits).length, mat: { ...S.mat }, chair: S.fin.chair || 0, d: Math.round(Math.hypot(P.x / 32 - s.x, P.y / 32 - s.y)), kept: JSON.parse(localStorage.getItem('pokgeun-sandbox.before-isle') || '{}').lv }; });
  r.a = await see(); await q.waitForTimeout(2900); r.said = await q.evaluate(() => document.getElementById('msg').textContent);
  await q.evaluate(() => __game.save()); await q.reload(); await ready(q); r.b = await see(); r.cost = q0.wall;
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
