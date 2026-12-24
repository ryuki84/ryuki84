// 🎒 가방: 칸(장비 1·수집품 10개당 1), 가득 차면 못 주움, 분해·팔기(상점 밖 70%/상점 옆 100%)·버리기(두 번 확인)·먹기, 분류, 더 큰 가방 제작, 저장
const open = require('../lib/harness'); const D = open.OUT + '/';
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 640 } });
  const until = (fn, arg, t = 120000) => p.waitForFunction(fn, arg, { timeout: t }).then(() => true).catch(() => false);
  await p.keyboard.press('Space'); await until(() => __game.WORLD && __game.scene() === 'dun', null, 180000);
  const r = {};
  // 광장(상점에서 먼 곳)으로
  await p.evaluate(() => { const g = __game, W = g.WORLD, P = g.player; P.x = (W.spawn.x + 40.5) * 32; P.y = (W.spawn.y - 60.5) * 32; const S = g.S; S.inv = { crucian: 7, fossil: 3, shell: 12 }; S.bag.length = 0; S.bag.push({ id: 991, slot: 'weapon', e: '🗡️', n: '철 검', rar: 2, ilvl: 6, st: { dmg: 9 }, price: 220 }); Object.assign(S.mat, { berry: 0, cmeat: 2, bone: 0, stone: 0, ore: 0, wood: 0, hide: 10, fiber: 10, plank: 4 }); S.bells = 100; S.surv.food = 50; });
  r.slots = await p.evaluate(() => ({ gear: __game.bagApi.gearUsed(), mat: __game.bagApi.used(), gcap: __game.bagApi.gearCap(), mcap: __game.bagApi.cap() }));   // 장비 1 · 재료(붕어·화석·조개 3 + 가죽·섬유·판자·구운 고기 4) 7
  await p.keyboard.press('Tab'); r.open = await until(() => !document.getElementById('gear').hidden && /가방/.test(document.querySelector('#gear h2').textContent), null, 10000);
  r.chips = await p.evaluate(() => document.querySelectorAll('[data-bcat]').length);
  await p.click('[data-bcat="coll"]'); r.collTiles = await p.evaluate(() => document.querySelectorAll('[data-bsel]').length);   // 붕어·화석·조개
  // 화석 3개 분해 → 뼈 9·돌 3
  await p.click('[data-bsel="i:fossil"]'); await p.click('[data-bq="all"]'); await p.click('[data-bact="salv"]');
  r.salv = await p.evaluate(() => ({ fossil: __game.S.inv.fossil || 0, bone: __game.S.mat.bone, stone: __game.S.mat.stone }));
  // 붕어 7개 팔기(상점 밖 70%) → 100×7×0.7 = 490
  await p.click('[data-bsel="i:crucian"]'); await p.click('[data-bq="all"]'); await p.click('[data-bact="sell"]');
  r.sellFar = await p.evaluate(() => __game.S.bells - 100);
  // 장비 분해
  await p.click('[data-bcat="gear"]'); await p.click('[data-bsel="g:991"]'); await p.click('[data-bact="salv"]');
  r.gearSalv = await p.evaluate(() => ({ bag: __game.S.bag.length, ore: __game.S.mat.ore, wood: __game.S.mat.wood }));
  // 버리기: 한 번은 확인, 두 번째에 버림
  await p.click('[data-bcat="coll"]'); await p.click('[data-bsel="i:shell"]'); await p.click('[data-bact="drop"]');
  r.dropArm = await p.evaluate(() => ({ shell: __game.S.inv.shell, warn: /정말/.test(document.querySelector('[data-bact="drop"]').textContent) }));
  await p.click('[data-bact="drop"]'); r.dropped = await p.evaluate(() => __game.S.inv.shell);
  // 음식 먹기
  await p.click('[data-bcat="food"]'); await p.click('[data-bsel="m:cmeat"]'); await p.click('[data-bact="use"]');
  r.ate = await p.evaluate(() => ({ food: Math.round(__game.S.surv.food), cmeat: __game.S.mat.cmeat }));
  await p.screenshot({ path: D + 'bag.png' });
  // 상점 옆에서 팔면 제값: 마을 다람쥐 상점 앞
  r.sellNear = await p.evaluate(() => { const g = __game, V = g.WORLD.vreg, P = g.player; const sh = g.WORLD.pois.find(q => q.type === 'shop'); P.x = (sh.x + 2) * 32; P.y = (sh.y + sh.h + 1) * 32; g.S.inv.crucian = 1; return g.bagApi.rate(); });
  // 가득 차면 못 주움: 24칸
  r.full = await p.evaluate(() => { const g = __game, S = g.S; S.bag.length = 0; S.inv = {}; for (const k in S.mat) S.mat[k] = 0; S.mat.stone = 40 * 50; Object.assign(S.mat, { hide: 0 }); const a = g.bagApi.used(); const ok = g.add('fossil'); return { used: a, added: ok, cap: g.bagApi.cap() }; });
  // 더 큰 가방(작업대 옆)
  r.bigger = await p.evaluate(() => { const g = __game, W = g.WORLD, P = g.player, x = W.spawn.x + 40, y = W.spawn.y - 60; P.x = (x + .5) * 32; P.y = (y + .5) * 32 - 8; g.setCell(x + 1, y, 22, false); Object.assign(g.S.mat, { hide: 10, fiber: 10, plank: 4 }); g.craft2('bag1'); return { cap: g.bagApi.cap(), gcap: g.bagApi.gearCap(), lv: g.S.bagLv, add: g.add('fossil') }; });
  r.saved = await p.evaluate(() => { __game.save(); const o = JSON.parse(localStorage.getItem('pokgeun-sandbox')); return o.bagLv; });
  r.pill = await p.evaluate(() => { __game.hud(); return document.getElementById('inv').textContent; });
  require('../lib/harness').report(r, errs.slice(0, 4)); await b.close();
})();
