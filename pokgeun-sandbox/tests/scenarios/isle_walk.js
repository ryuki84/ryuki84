// 손으로 설계한 섬: 광장에서 모든 장소까지 걸어서 갈 수 있는지, 주민이 막힌 칸에 서 있지 않은지, 휴대폰 지도가 그려지는지
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 480, height: 320 } });
  await p.waitForFunction(() => window.__game && __game.WORLD && __game.scene() === 'dun', null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    const g = __game, W = g.WORLD, s = W.spawn, R = 125, n = R * 2 + 1, D = new Int16Array(n * n).fill(-1), at = (x, y) => (y + R) * n + x + R, open = (x, y) => Math.abs(x) <= R && Math.abs(y) <= R && !g.wsolid(s.x + x, s.y + y) && g.wb(s.x + x, s.y + y) !== 0;
    const q = [[0, 3]]; D[at(0, 3)] = 0; for (let k = 0; k < q.length; k++) { const [x, y] = q[k]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (open(X, Y) && D[at(X, Y)] < 0) { D[at(X, Y)] = D[at(x, y)] + 1; q.push([X, Y]); } } }
    const near = (x, y, w, h) => { let m = -1; const e = w * h > 1 ? 1 : 2;   /* 분수 한가운데처럼 점 하나인 곳은 두 칸까지 */ for (let j = -e; j < h + e; j++) for (let i = -e; i < w + e; i++) { const X = x + i, Y = y + j; if (Math.abs(X) > R || Math.abs(Y) > R) continue; const d = D[at(X, Y)]; if (d >= 0 && (m < 0 || d < m)) m = d; } return m; };
    const o = { cut: [], stuck: [], far: 0, pois: 0 }; for (const p of W.pois) { const d = near(p.x - s.x, p.y - s.y, p.w || 1, p.h || 1); o.pois++; if (d < 0) o.cut.push(p.id); o.far = Math.max(o.far, d); }
    o.home = near(W.hreg.x - s.x + 5, W.hreg.y - s.y + 8, 2, 1); for (const v of g.dun.vil) { const x = Math.floor(v.x / 32), y = Math.floor((v.y + 8) / 32); if (g.wsolid(x, y)) o.stuck.push(v.name); } o.vil = g.dun.vil.length;
    const names = [[-12, -36], [-46, -34], [62, -50], [0, 4]].map(([x, y]) => { g.player.x = (s.x + x) * 32; g.player.y = (s.y + y) * 32; return g.areaName(); }); o.names = names;
    const c = g.chart(), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, px = (x, y) => { const i = ((y + 128) * 4 * c.width + (x + 128) * 4) * 4; return [d[i], d[i + 1], d[i + 2]]; }; o.sea = px(-120, -120); o.grass = px(24, 14); return o; });
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
