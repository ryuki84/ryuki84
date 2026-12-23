// 치비 플레이어(KayKit 부위 조합): 기본 적용, 대기·달리기, 월드에서 무기 들고 공격, 외형 창에서 부위 바꾸기·기본 캐릭터·무작위
const open = require('../lib/harness'); const D = open.OUT + '/';
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 600 } });
  const until = (fn, arg, t = 180000) => p.waitForFunction(fn, arg, { timeout: t }).then(() => true).catch(() => false);
  const parts = () => p.evaluate(() => { const n = []; __game.curPE.root.traverse(o => o.isMesh && n.push(o.name)); return n; });
  await p.keyboard.press('Space');
  const r = {};
  r.loaded = await until(() => __game.curPE && __game.curPE.cbk, null, 240000);
  r.parts0 = await parts();
  await p.evaluate(() => { __game.setClock(13); __game.setYaw(0); });
  r.idle = await until(() => /Idle/.test(__game.curPE.base || ''), null, 60000);
  await p.keyboard.down('ArrowUp'); r.run = await until(() => __game.curPE.base === 'Running_A', null, 60000); await p.keyboard.up('ArrowUp');
  await p.evaluate(() => __game.enterWorld()); await until(() => __game.scene() === 'dun' && __game.dun.kind === 'world');
  await p.evaluate(() => { const g = __game, W = g.WORLD, P = g.player; P.x = (W.spawn.x + .5) * 32; P.y = (W.spawn.y + 4.5) * 32; });   // 마을 밖 광장(마을 안에서는 행동 버튼이 마을 행동)
  r.armed = await until(() => __game.curPE.cbk && __game.curPE.armed, null, 60000);
  r.weapon = await p.evaluate(() => { let n = 0; __game.curPE.root.traverse(o => { if (o.name === 'handslotr') n = o.children.length; }); return n; });
  await p.evaluate(() => { __game.dun.mons.length = 0; __game.player.atkCd = 0; __game.attack(); });
  r.attack = await until(() => !!(__game.curPE.one && /Attack/.test(__game.curPE.one.getClip().name)), null, 60000);
  await p.waitForTimeout(300); await p.screenshot({ timeout: 180000, path: D + 'chibi_attack.png' });
  // 외형 창: 머리 '긴 머리' + 모자 '마법 모자' + 긴 망토 색 → 부위가 바뀌어요
  await p.evaluate(() => __game.togglePanel('look'));
  for (const k of ['head:2', 'hat:2', 'cape:1', 'cc:5']) { await p.click(`[data-cb="${k}"]`); await p.waitForTimeout(150); }
  r.custom = await until(() => { const n = []; __game.curPE.root.traverse(o => o.isMesh && n.push(o.name)); return n.includes('Kit_hair_2') && n.includes('Kit_hat_2') && n.includes('Kit_cape_1'); }, null, 60000);
  r.cb = await p.evaluate(() => ({ ...__game.S.cb }));
  await p.click('[data-cbpre="2"]'); r.preset = await until(() => { const n = []; __game.curPE.root.traverse(o => o.isMesh && n.push(o.name)); return n.includes('Kit_hat_4') && n.includes('Kit_hair_4'); }, null, 60000);
  await p.click('[data-cbrand]'); await p.waitForTimeout(500); r.rand = await p.evaluate(() => Object.keys(__game.S.cb).length >= 7);
  await p.screenshot({ timeout: 180000, path: D + 'chibi_look.png' });
  // 그리는 좌표가 원점 근처여야 뼈대 모델이 뭉개지지 않아요(월드 좌표는 50만 칸대, 16-weather.js recenter)
  r.near = await p.evaluate(() => { const e = __game.curPE.g, w = e.getWorldPosition(e.position.clone()); return Math.abs(w.x) < 2048 && Math.abs(w.z) < 2048; });
  r.saved = await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('pokgeun-sandbox') || '{}'); return !!o.cb; });
  // 옷·바지 색(tc·pc) + 눈 깜빡임(감은 눈이 잠깐 보였다 사라짐)
  await p.click('[data-cb="tc:5"]'); await p.waitForTimeout(150); await p.click('[data-cb="pc:3"]');
  r.tint = await until(() => { let t = null, l = null; __game.curPE.root.traverse(o => { if (!o.isMesh || !o.material || !o.material.color) return; const h = o.material.color.getHex(); if (o.name === 'Kit_top_' + __game.S.cb.body && h === 0x6fb8e0) t = 1; if (o.name === 'Kit_legs_' + __game.S.cb.legs && h === 0xf5d36b) l = 1; }); return t && l; }, null, 60000);
  r.blink = await until(() => { const b = __game.curPE.blink; if (!b || !b.shut.length) return false; if (b.shut[0].visible) window.__shutSeen = 1; return window.__shutSeen && !b.shut[0].visible && b.eyes[0].visible; }, null, 30000);
  require('../lib/harness').report(r, errs.slice(0, 4)); await b.close();
})();
