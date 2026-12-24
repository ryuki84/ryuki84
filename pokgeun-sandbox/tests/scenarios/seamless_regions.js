// 한 맵: 마을이 월드 안에 합쳐져서 마을↔바깥은 장면이 바뀌지 않아요(scene 'dun'·world 유지). 집 안만 문으로 들어가는 실내 장면
const open = require('../lib/harness'); const D = open.OUT + '/';
(async () => { const real = process.argv[2] === 'real'; const { b, p, errs } = await open({ viewport: real ? { width: 480, height: 320 } : { width: 960, height: 600 }, qs: '?style=' + (process.argv[2] || 'toon') + '&noao' });
  await p.keyboard.press('Space'); await p.waitForFunction(() => __game.KAY.ready && __game.WORLD && __game.scene() === 'dun', null, { timeout: 300000 });
  await p.evaluate(() => { __game.setClock(14); __game.setWeather('clear'); });
  const st = () => p.evaluate(() => { const g = __game, P = g.player; return { sc: g.scene(), kind: g.dun && g.dun.kind, inV: g.inVreg(Math.floor(P.x / 32), Math.floor((P.y + 8) / 32)) }; });
  const walk = async (key, cond, ms = 120000) => { await p.keyboard.down(key); const ok = await p.waitForFunction(cond, null, { timeout: ms }).then(() => true).catch(() => false); await p.keyboard.up(key); await p.waitForTimeout(300); return ok; };
  const r = {}; r.start = await st(); r.startArea = await p.evaluate(() => __game.areaName());
  // 마을 서쪽 끝에서 왼쪽으로 걸어 나가기 — 걷는 동안 장면이 한 번도 바뀌지 않아야 해요
  await p.evaluate(() => { const g = __game, v = g.WORLD.vreg, P = g.player; g.setYaw(0); let row = 0; for (let j = 0; j < 20; j++) if ([1, 0, -1, -2, -3].every(i => !g.wsolid(v.x + i, v.y + j) && !g.wsolid(v.x + i, v.y + j + 1))) { row = j; break; } P.x = (v.x + .6) * 32; P.y = (v.y + row + .8) * 32 - 8;   /* 울타리가 없는 줄에서 */ P.dx = -1; P.dy = 0; window.__scs = new Set(); (function w() { window.__scs.add(g.scene() + g.dun?.kind); if (!window.__stopW) requestAnimationFrame(w); })(); });
  await p.waitForTimeout(500); if (!real) await p.screenshot({ timeout: 180000, path: D + 'seam_0.png' });
  r.leftOk = await walk('ArrowLeft', () => { const P = __game.player; return !__game.inVreg(Math.floor(P.x / 32), Math.floor((P.y + 8) / 32)) && Math.floor(P.x / 32) < __game.WORLD.vreg.x - 1; });
  r.left = await st(); if (!real) await p.screenshot({ timeout: 180000, path: D + 'seam_1.png' });
  // 집 문으로 들어갔다 나오기
  await p.evaluate(() => { const g = __game, h = g.WORLD.hreg; g.setYaw(0); g.player.x = (h.x + 6) * 32; g.player.y = (h.y + 8 + .3) * 32 - 8; g.player.dx = 0; g.player.dy = -1; }); await p.waitForTimeout(800);
  await walk('ArrowUp', () => __game.scene() === 'home'); r.inHome = await st(); await p.waitForTimeout(600); if (!real) await p.screenshot({ timeout: 180000, path: D + 'seam_3.png' });
  await walk('ArrowDown', () => __game.scene() === 'dun'); r.outHome = await st();
  // 북쪽 광장에서 마을로 걸어 들어오기
  await p.evaluate(() => { const g = __game, v = g.WORLD.vreg; window.__scs = new Set(); g.setYaw(0); let col = 15; for (let i = 2; i < 28; i++) if ([-3, -2, -1, 0, 1, 2, 3].every(j => !g.wsolid(v.x + i, v.y + j) && !g.wsolid(v.x + i - 1, v.y + j))) { col = i; break; } g.player.x = (v.x + col) * 32; g.player.y = (v.y - 1.7) * 32 - 8; g.player.dx = 0; g.player.dy = 1; }); await p.waitForTimeout(500);
  r.backOk = await walk('ArrowDown', () => { const P = __game.player; return __game.inVreg(Math.floor(P.x / 32), Math.floor((P.y + 8) / 32)) && Math.floor((P.y + 8) / 32) > __game.WORLD.vreg.y + 1; });
  r.back = await st(); r.scenesWhileWalking = await p.evaluate(() => { window.__stopW = 1; return [...window.__scs]; }); r.area = await p.evaluate(() => __game.areaName());
  if (!real) await p.screenshot({ timeout: 180000, path: D + 'seam_4.png' });
  require('../lib/harness').report((r), errs.slice(0, 5)); await b.close(); })();
