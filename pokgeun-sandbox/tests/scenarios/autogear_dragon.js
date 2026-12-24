// 장비 비교·자동 장착, 용 전용 장비·세트 불꽃·제작, 용의 알과 아기 용
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 480, height: 320 } });
  await p.waitForFunction(() => window.__game && __game.WORLD && __game.KAY.ready && __game.scene() === 'dun' && __game.curPE, null, { timeout: 90000 });
  const r = await p.evaluate(() => {
    const g = __game, S = g.S, P = g.player, s = g.WORLD.spawn, o = {}, tick = (n = 30) => { for (let i = 0; i < n; i++) { g.dun.mons.length = 0; P.hp = 1e6; g.sim(1 / 60, 1); } }, id = () => (S.autoId = Math.max(S.autoId, ...S.bag.map(i => i.id), 1)) + 1;
    const mk = (slot, e, st, x = {}) => ({ id: id(), slot, e, n: '시험 ' + e, rar: 1, ilvl: 3, st, price: 10, set: null, ...x }), put = it => { S.bag.push(it); tick(); return it; };
    P.x = (s.x + 24) * 32; P.y = (s.y + 14) * 32; S.bag.length = 0; S.eq = { weapon: mk('weapon', '🗡️', { dmg: 5 }), armor: null, ring: null }; tick();
    const a = put(mk('weapon', '🗡️', { dmg: 15 })); o.up = S.eq.weapon === a && S.bag.length === 1; const lo = put(mk('weapon', '🗡️', { dmg: 2 })); o.keep = S.eq.weapon === a && S.bag.includes(lo);
    const ham = put(mk('weapon', '🔨', { dmg: 60 })); o.kind = S.eq.weapon === a; const ring = put(mk('ring', '💍', { crit: 4 })); o.empty = S.eq.ring === ring;
    // 직접 약한 것으로 바꿔 껴도 되돌리지 않아요. 단추를 누르면 가장 좋은 것으로
    g.equipBag(S.bag.indexOf(lo)); tick(60); o.manual = S.eq.weapon === lo; o.best = g.bestGear() === 1 && S.eq.weapon === a; o.cmp = /공격력 \d+→/.test(g.cmpHtml(lo)) && /▼/.test(g.cmpHtml(lo));
    S.auto.any = 1; g.bestGear(); o.any = S.eq.weapon === ham; S.auto.any = 0; S.auto.on = 0; const h2 = put(mk('weapon', '🔨', { dmg: 90 })); o.off = S.eq.weapon === ham; S.auto.on = 1; tick(); o.offLater = S.eq.weapon === ham;
    // 용 장비: 처치하면 장비·비늘·알
    S.eq.weapon = a; S.bag.length = 0; S.pets.length = 0; S.petA = -1; S.egg = null; S.drK = 0; S.eggGot = 0; const N = g.NEST_AT; const D = g.mkDragonMon({ id: 'wnest', x: s.x + N[0], y: s.y + N[1] }); g.dun.mons.length = 0; g.dun.mons.push(D); g.dun.loot.length = 0; g.killMon(D);
    const L = g.dun.loot, dg = L.find(l => l.t === 'gear' && l.it.set === 'dragon'); o.drop = !!dg && L.some(l => l.t === 'egg') && L.some(l => l.t === 'mat' && l.k === 'dscale'); S.mat.dscale = 0; for (const l of [...L]) { P.x = l.x; P.y = l.y; tick(2); } o.took = S.mat.dscale >= 3 && !!S.egg;
    S.eq = { weapon: a, armor: null, ring: null }; S.bag.length = 0; const set = ['weapon', 'armor', 'ring'].map(k => g.dragonGear(k, 12)); o.wk = set[0].e === '🗡️' && set.every(i => i.rar === 5); set.forEach(i => { i.id = id(); S.bag.push(i); }); tick(); o.set = Object.values(S.eq).every(i => i && i.set === 'dragon');
    P.x = (s.x + 24) * 32; P.y = (s.y + 14) * 32; let fl = 0; for (let i = 0; i < 3; i++) g.nextSwing(); for (let i = 0; i < 40; i++) { tick(1); fl = Math.max(fl, g.dun.proj.filter(q => q.kind === 'flame').length); } o.flame = fl;
    S.eq.ring = null; tick(60); P.swingN = 0; for (let i = 0; i < 3; i++) g.nextSwing(); fl = 0; for (let i = 0; i < 40; i++) { tick(1); fl = Math.max(fl, g.dun.proj.filter(q => q.kind === 'flame').length); } o.two = fl;
    // 제작
    S.bag.length = 0; Object.assign(S.mat, { dscale: 6, ore: 6 }); const R = L0 => L0; g.craftOld(g.RECIPES.findIndex(q => /용염의 무기/.test(q.n))); o.craft = S.bag.length === 1 && S.bag[0].set === 'dragon' && S.mat.dscale === 0;
    // 알: 걸으면 따뜻해지고, 다 되면 부화
    S.egg = { p: 0 }; g.eggTick(.1); for (let i = 0; i < 100; i++) { P.x += 32; g.eggTick(.01); } o.egg = +S.egg.p.toFixed(2); g.eggHatch(); o.early = S.pets.length === 0; S.egg.p = 1; o.panel = /부화시키기/.test(g.bodyPets()); P.x = (s.x + 24) * 32; g.eggHatch(); o.baby = S.pets.length === 1 && S.pets[0].idx === 10 && S.petA === 0 && !S.egg;
    g.toggleMount(); o.young = !P.mounted; const m = g.mkMonT(0, 1, g.dun.pet.x + 30, g.dun.pet.y); Object.assign(m, { hp: 1e6, mhp: 1e6, spd: 0, cd: 99 }); fl = 0; for (let i = 0; i < 90; i++) { g.dun.mons.length = 0; g.dun.mons.push(m); g.sim(1 / 60, 1); fl = Math.max(fl, g.dun.proj.filter(q => q.kind === 'flame').length); } o.puff = fl; g.dun.mons.length = 0;
    // Lv.5부터 타고, 점프를 누르고 있으면 천천히 내려와요
    S.wing = 0; S.pets[0].lv = 6; g.toggleMount(); o.ride = P.mounted; const fall = hold => { P.air = 0; P.vz = 0; g.jump(); let t = 0; while (P.air > 0 && t < 600 || t < 3) { if (hold) g.keys.add('ShiftLeft'); else g.keys.delete('ShiftLeft'); P.hp = 1e6; g.dun.mons.length = 0; g.sim(1 / 60, 1); t++; } g.keys.delete('ShiftLeft'); return t; }; o.fly = [fall(false), fall(true)]; return o;
  });
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 900)); process.exit(1); });
