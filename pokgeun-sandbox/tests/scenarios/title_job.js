// 시작 화면과 직업 고르기
const open = require('../lib/harness');
(async () => {
  const V = { viewport: { width: 640, height: 420 } }, { b, p, errs, port } = await open({ ...V, title: true, qs: '?style=toon' }), r = {}, KEY = 'pokgeun-sandbox';
  const tap = (q, s) => q.evaluate(s => document.querySelector('#title ' + s).click(), s);
  const up = q => q.waitForFunction(() => window.__game && __game.TITLE.on, null, { timeout: 60000 }); await up(p);
  Object.assign(r, await p.evaluate(K => { const q = document.getElementById('title'); return { title: !q.hidden && /포근 마을/.test(q.textContent), newOnly: !q.querySelector('[data-t=go]') && !!q.querySelector('[data-t=new]'), noSave: (__game.save(), !localStorage.getItem(K)) }; }, KEY));
  await tap(p, '[data-t=new]'); const hat = () => p.evaluate(() => __game.S.cb.hat); r.jobs = await p.locator('[data-job]').count(); const h0 = await hat(); await tap(p, '[data-job=mage]'); r.dress = h0 !== await hat(); await tap(p, '[data-t=pick]');
  r.start = await p.evaluate(K => { const g = __game; return { job: g.S.job, scene: g.scene(), modal: g.TITLE.on, saved: JSON.parse(localStorage.getItem(K) || '{}').job, fire: g.JOBS.mage.sk.fire, hp: g.pstats().maxhp }; }, KEY);
  r.shot = await p.evaluate(() => { const g = __game, P = g.player, s = g.WORLD.spawn; P.x = (s.x + 24) * 32; P.y = (s.y + 14) * 32; const m = g.mkMonT(0, 1, P.x + 150, P.y); m.elite = null; m.hp = m.mhp = 500; g.dun.mons.length = 0; g.dun.mons.push(m); g.attack(); let orb = false; for (let i = 0; i < 70; i++) { P.hp = 1e6; g.sim(1 / 60, 1); orb ||= g.dun.proj.some(q => q.kind === 'orb'); } g.dun.mons.length = 0; return { orb, hit: m.hp < 500 }; });
  await p.reload(); await up(p); await tap(p, '[data-t=go]'); r.back = await p.evaluate(() => ({ go: !__game.TITLE.on, job: __game.S.job }));
  // 새로 시작: 한 번 누르면 확인, 두 번 누르면 지우고 직업 화면부터
  await p.reload(); await up(p); await tap(p, '[data-t=new]'); const kept = await p.evaluate(K => !!localStorage.getItem(K), KEY); await Promise.all([p.waitForNavigation(), tap(p, '[data-t=new]')]); await up(p); r.wipe = kept && await p.evaluate(K => __game.TITLE.mode === 'job' && __game.TITLE.fresh && !localStorage.getItem(K) && !!localStorage.getItem(K + '.bak1'), KEY);
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
