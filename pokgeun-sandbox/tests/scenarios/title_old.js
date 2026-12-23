// 직업이 없던 예전 저장: 이어하기 → 직업만 정하고 모습·장비·레벨은 그대로
const open = require('../lib/harness');
(async () => {
  const V = { viewport: { width: 640, height: 420 } }, { b, p, errs, port } = await open({ ...V, title: true, qs: '?style=toon' }), r = {}, KEY = 'pokgeun-sandbox';
  const tap = (q, s) => q.evaluate(s => document.querySelector('#title ' + s).click(), s);
  const up = q => q.waitForFunction(() => window.__game && __game.TITLE.on, null, { timeout: 60000 });
  const c = await b.newContext(V), q = await c.newPage(); await open.routes(q, true); await q.addInitScript(([K]) => { localStorage.setItem(K, JSON.stringify({ sv: 4, wver: 3, lv: 7, bells: 10, inv: {}, cb: { head: 1, body: 1, legs: 0, hat: 5, cape: 0, v: 2 }, eq: { weapon: { id: 5, slot: 'weapon', e: '🗡️', n: '내 검', rar: 1, ilvl: 3, st: { dmg: 9 } }, armor: null, ring: null } })); }, [KEY]);
  await q.goto(`http://localhost:${port}/index.html?style=toon`); await up(q); await tap(q, '[data-t=go]'); const ask = await q.evaluate(() => __game.TITLE.mode === 'job' && !__game.TITLE.fresh); await tap(q, '[data-job=knight]'); await tap(q, '[data-t=pick]');
  r.old = await q.evaluate(ask => { const S = __game.S; return { ask, job: S.job, lv: S.lv, look: S.cb.hat === 5, weapon: S.eq.weapon.n, gift: S.bag.some(i => i.n === '수습 기사의 검') }; }, ask);
  open.report(r, errs.slice(0, 4)); await b.close();
})().catch(e => { console.log(String(e).slice(0, 600)); process.exit(1); });
