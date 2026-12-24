// 달호수 · 바람산 · 남쪽 해변: 걸어서 건너기, 낚시, 달문, 상승기류, 조개, 등대, 새 부탁 세 개
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 480, height: 320 } });
  await p.waitForFunction(() => window.__game && __game.WORLD && __game.scene() === 'dun' && __game.curPE, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const g = __game, S = g.S, P = g.player, W = g.WORLD, s = W.spawn, o = {}, npc = n => g.dun.vil.find(v => v.name === n), at = (x, y, dx = 0, dy = 1) => { P.x = (s.x + x) * 32; P.y = (s.y + y) * 32 - 8; P.vx = P.vy = 0; P.air = 0; P.vz = 0; P.dx = dx; P.dy = dy; }, pos = () => [+(P.x / 32 - s.x).toFixed(2), +((P.y + 8) / 32 - s.y).toFixed(2)];
    const run = (t, f) => { for (; t > 0; t -= 1 / 60) { g.dun.mons.length = 0; P.hp = 1e6; if (f) f(); g.sim(1 / 60, 1); } }, joy = (dx, dy) => { const l = Math.hypot(dx, dy); g.setYaw(0); g.JOY.x = dx / l; g.JOY.y = dy / l; g.JOY.on = l > 0; };
    const walk = (L, max) => { let t = 0; for (const [x, y] of L) for (;;) { const [a, c] = pos(), d = Math.hypot(x - a, y - c); if (d < .6) break; if ((t += 1 / 30) > max) { joy(0, 0); g.JOY.on = false; return pos(); } joy(x - a, y - c); run(1 / 30); } g.JOY.on = false; return 'ok'; };
    g.setWeather('clear'); g.setClock(12); S.wcl.wsummit = 1;
    at(-42, 13.9); o.pier = walk([[-52, 14], [-60, 14], [-61.6, 14]], 14); at(2, 66); o.sea = walk([[2, 72], [2, W.pois.find(p => p.kind === 'pier').y - s.y + 10]], 14);
    const C = g.ROADS[6].c.filter((_, i) => i % 6 === 0).filter(([x]) => x > 40); at(...C[0]); o.climb = walk(C, 60); o.top = +g.gy(P.x / 32, (P.y + 8) / 32).toFixed(1);
    { let m = 0; for (let i = 1; i < C.length; i++) { const [x, y] = C[i], [a, c] = C[i - 1], l = Math.hypot(x - a, y - c), nx = -(y - c) / l, ny = (x - a) / l; if (x < 46 || Math.hypot(x - 62, y + 50) < 12.5) continue; m = Math.max(m, Math.abs(g.gy(s.x + .5 + x + nx - .5, s.y + y + ny) - g.gy(s.x + x - nx, s.y + y - ny))); } o.tilt = +m.toFixed(2); }
    // 상승기류: 날개가 없으면 못 타고, 있으면 떠올라요
    const lift = () => { at(...g.GUSTS[0]); let m = 0; g.press('KeyU'); run(3.2, () => { m = Math.max(m, P.air); }); g.release('KeyU'); run(3); return +m.toFixed(1); }; S.wing = 0; o.low = lift(); S.wing = 1; o.high = lift();
    // 물고기
    const cnt = (pl, n, bl) => { let c = 0, sh = 0; for (let i = 0; i < 1000; i++) { const id = g.fishRoll(pl, n, bl, i / 1000); if (id === 'moonfish') c++; if (id === 'shark') sh++; } return [c, sh]; }; o.fish = [cnt('lake', false, 0)[0], cnt('lake', true, 0)[0], cnt('lake', true, 1)[0], cnt('pond', true, 1)[0], cnt('sea', true, 0)[1]];
    o.place = [[-52, 20], [2, 84], [9, 22]].map(([x, y]) => g.fishPlace(s.x + x, s.y + y)).join();
    // 달문: 낮에는 고요, 밤에 한 번
    at(-62.2, 14, -1, 0); run(.4, () => { P.x -= .5; }); o.gate = g.hint(); g.useMoon(); const day = S.zn.moon; g.setClock(21); run(.1); P.hp = 10; g.useMoon(); o.moon = !day && S.zn.moon === 1 && P.hp > 10;
    // 부탁: 누리(달빛 송어) → 소라(조개) → 소라(등대)
    S.tale = { i: 5, on: 0, have: 0 }; g.taleTalk(npc('누리')); const fish = () => { for (let k = 0; k < 60 && S.tale.have < 1; k++) { g.setFishing({ tx: s.x - 52, ty: s.y + 20, state: 'bite', t: 1 }); g.catchFish(); } g.setFishing(null); }; fish(); g.taleTalk(npc('누리')); o.q1 = S.tale.i === 6 && S.inv.moonfish > 0;
    g.taleTalk(npc('소라')); let hint = ''; for (let i = 0; i < 6; i++) { const [x, y] = g.SHELLS[i]; at(x, y + .5); run(.05); hint = g.hint(); g.worldAct(); } o.hint = hint; o.shells = S.inv.shell; g.taleTalk(npc('소라')); o.q2 = S.tale.i === 7; g.setClock(7); run(.1); o.again = Object.keys(S.zn.sh).length === 0 && S.zn.moon === 0;
    g.taleTalk(npc('소라')); S.mat.wood = 0; g.useBeacon(); const no = !S.beacon; S.mat.wood = 9; at(23.5, 67.7, 0, -1); run(.05); o.lh = g.hint(); g.worldAct(); o.beacon = no && S.beacon === 1 && S.mat.wood === 4; g.taleTalk(npc('소라')); o.q3 = S.tale.i === 8; run(.3); o.end = /피오|용/.test(g.TBX.textContent) && !g.TBX.hidden;
    o.names = [[-46, 29], [-62, 14], [62, -46], [0, 67]].map(([x, y]) => { at(x, y); return g.areaName(); }).join(); return o; });
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 700)); process.exit(1); });
