// 자체 제작 동물·공룡 11종: 부위, 발이 땅에 닿는지, 크기, 실제로 그려지는지
const open = require('../lib/harness'); const D = open.OUT + '/';
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 600 }, qs: '?style=' + (process.argv[2] || 'toon') + '&noao' });
  await p.waitForFunction(() => window.__game && __game.KAY.ready && __game.scene() === 'dun' && __game.curPE, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const g = __game, P = g.player, o = { kinds: 0, bad: [], tris: 0 }; g.setClock(12); g.setWeather('clear'); P.hp = 99999;
    for (const k of [...g.BEASTK, 'trex']) { const e = g.mkBeast(k); o.kinds++; let lo = 9, hi = 0, t = 0; e.g.updateMatrixWorld(true); e.g.traverse(m => { if (!m.isMesh || m.userData.ol) return; const a = m.geometry.attributes.position, v = a.array; t += m.geometry.index.count / 3; let y0 = 9, y1 = -9; for (let i = 1; i < v.length; i += 3) { y0 = Math.min(y0, v[i]); y1 = Math.max(y1, v[i]); } const M = m.matrixWorld.elements; lo = Math.min(lo, y0 * M[5] + M[13]); hi = Math.max(hi, y1 * M[5] + M[13]); });
      o.tris = Math.max(o.tris, t); if (!e.N.head || !e.N.eyes || !e.N.tail || !e.N.leg1 || Math.abs(lo) > .06 * e.D.sc || hi < .6 || Math.abs(hi - e.h) > .35 * e.D.sc) o.bad.push(k + ':' + lo.toFixed(2) + '~' + hi.toFixed(2) + '/' + e.h.toFixed(2)); }
    g.dun.mons.length = 0; for (let i = 0; i < 11; i++) { const m = g.mkDino(i % 10, 0, P.x + (i - 5) * 44, P.y - 70 - (i % 2) * 30, i === 10); m.hostile = false; m.wt = 99; m.world = true; g.dun.mons.push(m); } g.setYaw(0); return o; });
  await p.waitForTimeout(1500); r.drawn = await p.evaluate(() => { let n = 0; for (const e of __game.beastsShown()) n++; return n; });
  await p.screenshot({ path: D + 'dn_1.png' }); open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
