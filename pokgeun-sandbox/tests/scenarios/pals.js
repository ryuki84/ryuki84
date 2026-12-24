// 동물 친구: 입양 · 먹이 주기 · 효과 · 타기 · 보내기, 새 숲길과 유적 길목
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 480, height: 320 } });
  await p.waitForFunction(() => window.__game && __game.WORLD && __game.scene() === 'dun' && __game.curPE, null, { timeout: 60000 });
  const r = await p.evaluate(() => {
    const g = __game, S = g.S, P = g.player, s = g.WORLD.spawn, o = {}, put = (x, y) => { P.x = (s.x + x) * 32; P.y = (s.y + y) * 32 - 8; P.vx = P.vy = 0; P.air = 0; };
    S.bells = 500; S.pets = [{ idx: 3, lv: 4, xp: 2 }]; g.petGo(0); o.old = g.dun.pet && /트리케라톱스 Lv.4/.test(g.bodyPets());
    const st0 = g.pstats(); g.petAdopt(6); o.free = S.bells === 500 && S.pets.length === 2 && S.petA === 1; const c = g.pstats().crit; g.petAdopt(7); o.bells = S.bells; o.paid = S.bells === 200 && S.pets[2].idx === 7; const ms = g.pstats().ms;
    put(24, 14); g.dun.mons.length = 0; S.mat.berry = 9; const m = g.mkDino(7, 0, P.x + 30, P.y); m.world = true; m.wt = 99; g.dun.mons.push(m); P.dx = 1; P.dy = 0; const hp = m.hp; g.whirl(); o.safe = m.hp === hp && !m.hostile;
    o.hint = g.hint(); let n = 0; for (; n < 6 && g.dun.mons.includes(m); n++) { P.atkCd = 0; g.attack(); } o.tamed = !g.dun.mons.includes(m) && S.pets.length === 4;
    S.pets.push({ idx: 9, lv: 1, xp: 0 }); g.petGo(4); o.perk = c === st0.crit + 5 && Math.abs(ms / st0.ms - 1.06) < .001 && g.pstats().maxhp === Math.round(st0.maxhp * 1.1); g.toggleMount(); o.ride = P.mounted; g.toggleMount();
    g.petFree(4); const one = S.pets.length; g.petFree(4); o.released = one === 5 && S.pets.length === 4 && S.petA === -1;
    const run = (x, y, dx, dy, sec) => { put(x, y); g.setYaw(0); const l = Math.hypot(dx, dy); g.JOY.x = dx / l; g.JOY.y = dy / l; g.JOY.on = true; for (let t = 0; t < sec; t += 1 / 60) { g.dun.mons.length = 0; P.hp = 1e6; g.sim(1 / 60, 1); } g.JOY.on = false; return [P.x / 32 - s.x, (P.y + 8) / 32 - s.y]; };
    const a = run(-55.2, -43, .62, .75, 2.4); o.gate = { dx: +(a[0] + 55.2).toFixed(1), dy: +(a[1] + 43).toFixed(1) }; const e = run(-53.5, -55, 0, -1, 2.5); o.elder = { d: +Math.hypot(e[0] + 53.5, e[1] + 60.5).toFixed(2) }; return o; });
  await p.evaluate(() => { const g = __game; g.S.pets.push({ idx: 9, lv: 1, xp: 0 }); g.petGo(4); g.toggleMount(); }); await p.waitForTimeout(700); r.seat = await p.evaluate(() => __game.curPE.g.position.y - __game.gy(__game.player.x / 32, (__game.player.y + 8) / 32));
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
