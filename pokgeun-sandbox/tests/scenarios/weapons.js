// 무기 7종: 3단 동작·효과·자세가 서로 다르고 피해가 들어가는지, 원거리 무기만 발사하는지
const open = require('../lib/harness'); const D = open.OUT + '/';
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 600 } });
  const until = (fn, arg, t = 60000) => p.waitForFunction(fn, arg, { timeout: t }).then(() => true).catch(() => false);
  await until(() => window.__game && __game.WORLD && __game.KAY.ready && __game.curPE && __game.scene() === 'dun'); const r = {};
  r.kinds = await p.evaluate(() => { const g = __game, P = g.player, L = g.lab, out = []; P.hp = P.mhp = 99999; g.setClock(12); P.x = (g.WORLD.spawn.x + .5) * 32; P.y = (g.WORLD.spawn.y + 6) * 32; P.dx = 0; P.dy = 1;
    for (const [e, W] of Object.entries(L.WP)) { g.S.eq.weapon = { ...g.S.eq.weapon, e, slot: 'weapon' }; g.dun.mons.length = 0; g.dun.proj.length = 0; P.swT = -9; P.pendHit = null; P.pendMore = null;
      const D = W.shot ? 90 : 30, m = g.mkMonT(0, 1, P.x, P.y + D); Object.assign(m, { spd: 0, cd: 99, hp: 1e6, mhp: 1e6, elite: undefined }); g.dun.mons.push(m); let proj = 0; const fx = new Set(), clips = new Set();
      for (let i = 0; i < 3; i++) { P.atkCd = 0; P.x = m.x; P.y = m.y - D; P.dx = 0; P.dy = 1; m.kb = 0; g.attack(); for (let k = 0; k < 60; k++) { g.sim(1 / 60, 1); proj = Math.max(proj, g.dun.proj.length); } }
      W.combo.forEach(c => { clips.add(c.c); fx.add(c.fx); }); out.push({ e, hurt: 1e6 - m.hp, steps: clips.size, combo: [...clips].join(), clip: [...clips].every(c => g.KAY.clips[c]), fx: W.k + [...fx].join() + W.col, shot: !!W.shot, proj }); } g.dun.mons.length = 0; return out; });
  r.stance = await p.evaluate(() => { const g = __game; return new Set(Object.keys(g.lab.WP).map(e => g.lab.mkChibi(g.lab.JOBS.knight.cb, { weapon: { e, rar: 0 } }, true).stance)).size; });
  await p.evaluate(() => { const g = __game; g.S.eq.weapon = { ...g.S.eq.weapon, e: '🪓' }; g.hud && g.hud(); });
  await until(() => __game.curPE && /axe/.test(__game.curPE.stance || ''), null, 20000);
  await p.evaluate(() => { window.__s = new Set(); (function f() { const e = __game.curPE; if (e && e.one) __s.add(e.one.getClip().name); requestAnimationFrame(f); })(); __game.player.atkCd = 0; __game.attack(true); });
  r.live = await until(() => [...__s].some(n => /^Attack_axe/.test(n)), null, 20000); r.seen = await p.evaluate(() => [[...__s], __game.curPE.stance, __game.player.atkCd]);
  await p.screenshot({ path: D + 'weapons.png', timeout: 60000 });
  open.report(r, errs.slice(0, 4)); await b.close();
})();
