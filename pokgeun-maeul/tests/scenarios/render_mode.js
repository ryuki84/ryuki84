// 그래픽 모드(2026-11-29 방향 확정 이후): 기본은 원신풍(셀). 예전에 고른 실사·툰 선택과 '툰 대체' 기록은 정리되고, 주소 ?style= 는 개발·테스트용으로 동작
const open = require('../lib/harness');
(async () => {
  const { b, p, errs } = await open({ viewport: { width: 960, height: 600 } });
  const info = () => p.evaluate(() => ({ style: __game.RSTYLE, text: document.getElementById('gfxinfo')?.textContent || '', btn: !!document.getElementById('tryReal'), safe: localStorage.getItem('pokgeun-safe'), pref: localStorage.getItem('pokgeun-style') }));
  const ready = () => p.waitForFunction(() => window.__game && document.getElementById('gfxinfo')?.textContent, null, { timeout: 180000 });
  const r = { fresh: await info() };
  await p.evaluate(() => { localStorage.setItem('pokgeun-style', 'real'); localStorage.setItem('pokgeun-safe', JSON.stringify({ style: 'toon', v: '2026-11-28' })); });
  await p.reload(); await ready(); r.oldChoice = await info();
  await p.goto(p.url().split('?')[0] + '?style=toon'); await ready(); r.urlToon = await info();
  require('../lib/harness').report(r, errs.slice(0, 4)); await b.close();
})();
