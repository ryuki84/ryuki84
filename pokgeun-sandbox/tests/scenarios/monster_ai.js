// 새 몬스터 8종의 특기와 움직임 버릇, 섬에 실제로 나오는 종류
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 600 } });
  await p.waitForFunction(() => window.__game && __game.WORLD && __game.KAY.ready && __game.scene() === 'dun', null, { timeout: 90000 }); const r = {};
  Object.assign(r, await p.evaluate(() => { const g = __game, P = g.player, L = g.lab, o = {}, sp = g.WORLD.spawn; g.setClock(12);
    const free = (() => { for (let r = 12; r < 60; r++) for (let a = 0; a < 40; a++) { const x = Math.floor(sp.x + Math.cos(a * .157) * r), y = Math.floor(sp.y + Math.sin(a * .157) * r); let ok = true; for (let j = -4; j <= 4 && ok; j++) for (let i = -2; i <= 6 && ok; i++) if (g.wsolid(x + i, y + j) || !g.bioBase(x + i, y + j)) ok = false; if (ok) return { x, y }; } return sp; })();   // 막힌 것이 없는 빈터
    const go = (e, dist, n, f) => { P.hp = P.mhp = 1e6; P.x = (free.x + .5) * 32; P.y = (free.y + .5) * 32 - 8; g.dun.mons.length = 0; g.dun.eproj.length = 0; g.dun.tele.length = 0; const i = L.MONS.findIndex(m => m.e === e), m = g.mkMonT(i, 1, P.x + dist, P.y); Object.assign(m, { elite: undefined, hp: 1e6, mhp: 1e6, sk: 0, cd: 9 }); g.dun.mons.push(m); const out = {}; for (let k = 0; k < n; k++) { const x0 = m.x, y0 = m.y; g.sim(1 / 60, 1); f(m, out, Math.hypot(m.x - x0, m.y - y0)); } return out; };
    o.charge = go('🌰', 100, 90, (m, q) => { if (m.dashT > 0) q.dash = true; }); o.shoot = go('🐸', 120, 60, (m, q) => { if (g.dun.eproj[0]) q.proj = g.dun.eproj[0].col; });
    o.slam = go('🪵', 45, 60, (m, q) => { if (g.dun.tele.length) q.tele = true; }); o.spore = go('🪨', 110, 60, (m, q) => { if (g.dun.tele.length) q.tele = true; }); o.blink = go('🎃', 120, 60, (m, q, d) => { if (d > 40) q.jump = true; });
    o.orbit = go('🦀', 85, 240, (m, q) => { q.side = Math.round(Math.max(q.side || 0, Math.abs(m.y - P.y))); });
    const seen = new Set(), W = g.WORLD; for (const c of [12, 23]) { g.setClock(c); for (const [dx, dy] of [[0, -45], [-60, 14], [55, -40], [0, 62], [40, 10], [-40, -40]]) { P.x = (W.spawn.x + dx) * 32; P.y = (W.spawn.y + dy) * 32; for (let k = 0; k < 160; k++) { g.dun.mons.length = 0; g.spawnNearV(); for (const m of g.dun.mons) if (!m.wild) seen.add(m.e); } } } o.spawn = [...seen]; g.dun.mons.length = 0; return o; }));
  open.report(r, errs.slice(0, 4)); await b.close();
})();
