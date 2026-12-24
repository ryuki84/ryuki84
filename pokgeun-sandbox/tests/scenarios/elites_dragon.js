// 정예 13종이 나오는지와 새 정예 8종의 특기, 대왕 용의 네 가지 특기·피하기·보상·돌아오기
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 480, height: 320 } });
  await p.waitForFunction(() => window.__game && __game.WORLD && __game.KAY.ready && __game.scene() === 'dun' && __game.curPE, null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    const g = __game, S = g.S, P = g.player, L = g.lab, W = g.WORLD, s = W.spawn, o = { ai: {} }; g.setClock(12); g.setWeather('clear'); const N = g.NEST_AT, at = (x, y) => { P.x = (s.x + x + .5) * 32; P.y = (s.y + y + .5) * 32 - 8; P.air = 0; };
    W.byId.get('wnest').spawned = true; at(N[0] - 2, N[1]);
    const pt = () => { P.hp = 1e6; P.inv = 0; g.dun.mons.length = g.dun.eproj.length = g.dun.tele.length = 0; };
    for (const [k, E] of Object.entries(g.ELITE)) { if (!g.ELAI[E.ai]) continue; at(N[0] - 2, N[1]); pt(); const i = L.MONS.findIndex(m => m.e === E.base), m = g.eliteify(g.mkMonT(i, 1, P.x + 120, P.y), true); Object.assign(m, { hp: 1e6, mhp: 1e6, sk: 0 }); g.dun.mons.push(m); const q = { shot: 0, tele: 0, dash: 0, jump: 0, pull: 0, hurt: 0 }; let was = 0; const seen = new Set();
      for (let t = 0; t < 240; t++) { const x0 = m.x, y0 = m.y, px = P.x; P.hp = 1e6; P.inv = 0; P.vx = P.vy = 0; g.sim(1 / 60, 1); g.dun.eproj.forEach(e => seen.add(e)); q.tele = Math.max(q.tele, g.dun.tele.filter(t => !t.warn).length); if (m.dashT > 0 && !was) q.dash++; was = m.dashT > 0; if (Math.hypot(m.x - x0, m.y - y0) > 40) q.jump++; q.pull = Math.max(q.pull, Math.abs(P.x - px)); if (P.hp < 1e6) q.hurt++; } q.shot = seen.size; q.k = m.elite; o.ai[E.ai] = q; }
    // 멀리서는 정예가 가끔, 한 번에 하나만. 마을 가까이에서는 안 나와요
    pt(); let far = 0, near = 0, two = 0; const kinds = new Set(); for (let i = 0; i < 6000; i++) { g.dun.mons.length = 0; const m = g.mkMonT(i % L.MONS.length, 3, P.x, P.y); if (m.elite) { far++; kinds.add(m.elite); g.dun.mons.push(m); if (i < 3000) for (let j = 0; j < 20; j++) if (g.mkMonT(j % 5, 3, P.x, P.y).elite) two++; } if (g.mkMonT(i % L.MONS.length, 1, P.x, P.y).elite) near++; } o.rate = +(far / 60).toFixed(1); o.near = near; o.two = two; o.kinds = kinds.size;
    // 용: 가까이 가면 나타나고, 네 가지 특기를 모두 써요
    pt(); delete S.wcl.wnest; W.byId.get('wnest').spawned = false; at(N[0] - 7, N[1]); g.sim(1 / 60, 40); const D = g.dun.mons.find(m => m.dragon); if (!D) return { ...o, no: 1 }; o.dragon = D.n; g.dun.mons.length = 0; g.dun.mons.push(D);
    const seen = {}; let fire = 0, air = 0, safe = true; for (let t = 0; t < 60 * 50 && Object.keys(seen).length < 4; t++) { g.dun.mons.length = 0; g.dun.mons.push(D); P.hp = 1e6; P.vx = P.vy = 0; if (t % 400 === 0) at(N[0] - 2 - (t / 400 % 3) * 2, N[1]); if (t === 1500) D.hp = D.mhp * .4; g.sim(1 / 60, 1); if (D.gs) seen[D.gs] = 1; fire = Math.max(fire, g.dun.eproj.filter(q => q.fire).length); if (D.air > 2) { air = Math.max(air, D.air); const h = D.hp; g.hitMon(D, 1); if (D.hp !== h) safe = false; } } o.skills = Object.keys(seen).sort().join(); o.fire = fire; o.air = +air.toFixed(1); o.safe = safe;
    // 불 뿜기: 일곱 칸 떨어져 서면(가까우면 몸에 맞아 바로 사라져요) 불꽃이 길게 이어져요
    pt(); g.dun.mons.push(D); Object.assign(D, { x: D.hx, y: D.hy, air: 0, gs: null, cw: 0, ds: 'breath', bt: 1.5, bk: 0, ba: Math.PI }); P.x = D.x - 224; P.y = D.y; o.fire = 0; for (let t = 0; t < 80; t++) { P.hp = 1e6; g.sim(1 / 60, 1); o.fire = Math.max(o.fire, g.dun.eproj.filter(q => q.fire).length); }
    // 꼬리 치기: 서 있으면 맞고, 점프하면 피해요
    const tail = air => { pt(); g.dun.mons.push(D); Object.assign(D, { ds: null, air: 0, gs: 'tail', cw: .8, cd: 9, sk: 9, kb: 0 }); P.x = D.x + 60; P.y = D.y; P.air = 0; for (let t = 0; t < 54; t++) { D.cd = 9; P.inv = P.inv > .4 ? .2 : P.inv; if (air && D.cw < .3 && D.gs && !P.air) g.jump(); g.sim(1 / 60, 1); } return Math.round(1e6 - P.hp); }; o.tail = [tail(false), tail(true)];
    // 처치 → 부탁·보상 → 사흘 아침 뒤 돌아오기
    S.tale = { i: 8, on: 0, have: 0 }; const pio = g.dun.vil.find(v => v.name === '피오'); g.taleTalk(pio); pt(); g.dun.mons.push(D); g.dun.loot.length = 0; g.killMon(D); o.loot = g.dun.loot.filter(l => l.t === 'gear').length; o.clear = !!S.wcl.wnest; o.have = S.tale.have; g.taleTalk(pio); o.tale = S.tale.i;
    const back = []; for (let i = 0; i < 3; i++) { g.setClock(22); g.sim(1 / 60, 3); g.setClock(8); g.sim(1 / 60, 3); back.push(S.wcl.wnest ? 1 : 0); } o.back = back.join(); return o;
  });
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 900)); process.exit(1); });
