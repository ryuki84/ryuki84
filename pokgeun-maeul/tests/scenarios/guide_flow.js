// 🧭 첫 목표: 마을 밖 → 나무·돌 → 모닥불 → 고기 → 섬유·가죽 → 침대 → 밭 → 길들이기, 단계마다 보상, 카드 접기
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 600 } });
  const until = (fn, arg, t = 60000) => p.waitForFunction(fn, arg, { timeout: t }).then(() => true).catch(() => false);
  await p.keyboard.press('Space'); await until(() => window.__game && document.getElementById('help').hidden, null, 120000);
  const r = {}, card = () => p.evaluate(() => { const el = document.getElementById('guide'); return { shown: !el.hidden, text: el.textContent, i: __game.S.guide && __game.S.guide.i, bells: __game.S.bells }; });
  r.s0 = await until(() => !document.getElementById('guide').hidden && /1\/9/.test(document.getElementById('guide').textContent)); r.c0 = await card();
  await p.evaluate(() => __game.enterWorld()); r.s1 = await until(() => __game.S.guide.i === 1);
  await p.evaluate(() => __game.matAdd('wood', 3)); r.s2 = await until(() => __game.S.guide.i === 2);
  await p.evaluate(() => __game.matAdd('stone', 2)); r.s3 = await until(() => __game.S.guide.i === 3);
  // 모닥불: 실제 건설 경로로
  r.fire = await p.evaluate(async () => { const g = __game, P = g.player; P.x += 32 * 60; for (let k = 0; k < 40 && g.wc(Math.floor(P.x / 32), Math.floor((P.y + 8) / 32)) !== 0; k++) P.y += 32; await new Promise(r => setTimeout(r, 1500)); g.S.mat.wood = 9; g.S.mat.stone = 9; g.setBuild(3); for (let dx = 2; dx < 9; dx++) { const tx = Math.floor(P.x / 32) + dx, ty = Math.floor((P.y + 8) / 32); if (g.wc(tx, ty) === 0) { P.dx = 1; P.dy = 0; P.x = (tx - 1 + .5) * 32; g.worldAct(); break; } } g.setBuild(null); await new Promise(r => setTimeout(r, 300)); return g.S.guide.i; });
  r.s4 = await until(() => __game.S.guide.i === 4);
  const b0 = (await card()).bells;
  await p.evaluate(() => { __game.matAdd('meat', 1); __game.matAdd('fiber', 4); __game.matAdd('hide', 3); __game.guideStat('b_bed'); __game.guideStat('b_farm'); __game.guideStat('tame'); });
  r.done = await until(() => __game.S.guide.done === true); r.reward = (await card()).bells - b0;
  r.hiddenAfter = await p.evaluate(() => document.getElementById('guide').hidden);
  require('../lib/harness').report(r, errs.slice(0, 4)); await b.close();
})();
