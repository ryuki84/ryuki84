// 브라우저 점검. three.min.js 경로를 THREE_JS로 넘긴다.
// 저장소가 섞이지 않게 페이지마다 새 컨텍스트를 쓴다(browser.newPage).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), out = process.env.OUT || '.', three = process.env.THREE_JS;
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url === '/' ? 'index.html' : q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[path.extname(f)] }); r.end(fs.readFileSync(f)); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, br = await chromium.launch(); let bad = 0; const ok = (c, m) => { console.log(c ? 'ok ' : 'NG ', m); if (!c) bad++; };
  const open = async (w, h, o = {}) => { const p = await br.newPage({ viewport: { width: w, height: h }, ...o }); p.on('pageerror', e => ok(false, 'pageerror ' + e.message)); if (three) await p.route('**/three.min.js', r => r.fulfill({ path: three, contentType: 'text/javascript' })); await p.goto(url); await p.waitForFunction(() => document.getElementById('load').hidden); await p.waitForTimeout(500); return p; };
  const idle = p => p.waitForFunction(() => !__game.view.busy);
  const parts = [];
  parts.push(async () => { const p = await open(1280, 800); await p.screenshot({ path: out + '/a.png' });
  });
  // 끌어서 돌리기: 모든 퍼즐에서 스티커를 끌면 한 수가 기록된다
  for (const set of [['floppy', 'pyra', 'c2', 'c3', 'tower', 'skewb', 'mirror', 'c4', 'c5'], ['dino', 'diamond', 'kilo', 'mpyra', 'heli', 'ultimate', 'octa', 'mega', 'c6', 'c7']]) parts.push(async () => { const p = await open(1280, 800);
  for (const id of set) {
    await p.click(`[data-id=${id}]`); await p.waitForTimeout(200);
    const spot = await p.evaluate(() => { const P = __game.P, i = P.stickers.findIndex((s, i) => s.n[2] > .5 && (P.id === 'mirror' ? P.pieces[s.piece].ids.length === 1 : P.pieces[s.piece].ids.length > 1 && s.pos[0] > 0)) ; return __game.view.screenOf(i < 0 ? 0 : i); });
    const b = await p.locator('#cv').boundingBox(), x = b.x + b.width / 2 + spot[0], y = b.y + b.height / 2 + spot[1];
    await p.mouse.move(x, y); await p.mouse.down(); const v = id === 'floppy' ? [0, 1] : [1, .1]; // 플로피는 세로로만 돌아간다
    await p.mouse.move(x + 40 * v[0], y + 40 * v[1], { steps: 5 }); await p.mouse.move(x + 110 * v[0], y + 110 * v[1], { steps: 5 }); await p.mouse.up(); await p.waitForFunction(() => __game.s.hist.length, null, { timeout: 5000 }).catch(() => {});
    const n = await p.evaluate(() => __game.s.hist.join(' ')); const won = await p.locator('#win').isVisible(); ok(n || won, `${id} 끌기 → ${n}`); if (set[0] === 'dino') await p.screenshot({ path: `${out}/p-${id}.png` });
  }
  });
  // 자동 풀이로 끝까지
  for (const id of ['c3', 'c4', 'pyra', 'mega', 'octa', 'heli', 'c7']) parts.push(async () => { const p = await open(1280, 800, { reducedMotion: 'reduce' });
    await p.click(`[data-id=${id}]`); await p.click('#tab-level'); await p.click('[data-lv="-1"]'); await p.click('#hintgo'); await p.waitForSelector('[data-do=reveal]'); await p.click('[data-do=reveal]'); await p.waitForTimeout(200);
    if (id !== 'pyra') await p.screenshot({ path: `${out}/hint-${id}.png` });
    await p.click('[data-do=one]'); await idle(p); await p.click('#undo'); await idle(p); await p.waitForTimeout(100);
    await p.click(id === 'pyra' ? '[data-do=step]' : '[data-do=all]'); await p.waitForSelector('#win h2', { timeout: 60000 }); ok(true, id + ' 자동 풀이');
  });
  parts.push(async () => { const p = await open(1280, 800, { reducedMotion: 'reduce' });
  // 레벨 1을 힌트대로 풀면 다음 레벨이 열린다
  await p.click('[data-id=c3]'); await p.click('#tab-level'); await p.click('[data-lv="0"]'); await p.evaluate(() => { const g = __game; }); const m = await p.evaluate(() => __game.s.scr[0]);
  await p.keyboard.press((m.endsWith("'") || m.endsWith('2') ? '' : 'Shift+') + 'Key' + m[0]); if (m.endsWith('2')) await p.keyboard.press('Key' + m[0]); await p.waitForSelector('#win h2'); await p.waitForTimeout(300); await p.screenshot({ path: out + '/win.png' });
  await p.click('[data-go=next]'); ok(await p.evaluate(() => __game.s.lv) === 1, '다음 레벨');
  const before = await p.evaluate(() => { __game.view; return JSON.stringify(__game.s.scr); }); await p.reload(); await p.waitForTimeout(600); ok(before === await p.evaluate(() => JSON.stringify(__game.s.scr)), '새로고침 뒤 이어하기');
  // 공식 보기
  await p.click('#tab-guide'); await p.screenshot({ path: out + '/guide.png' }); await p.click('summary:has-text("5.")'); await p.click('[data-alg=sune]'); await p.waitForTimeout(300); await p.screenshot({ path: out + '/demo.png' });
  await p.click('[data-do=all]'); await p.waitForTimeout(500); ok((await p.textContent('#tipline')).includes('공식 끝'), '공식 재생'); await p.click('[data-do=close]'); ok(await p.locator('.alg.mark').isVisible(), '돌아오면 보던 공식 표시');
  });
  // 휴대폰
  parts.push(async () => {
  const q = await open(390, 844, { hasTouch: true, isMobile: true }); await q.screenshot({ path: out + '/m1.png' });
  for (const id of ['mirror', 'skewb', 'pyra', 'tower', 'floppy', 'c5']) { await q.click(`[data-id=${id}]`); await q.waitForTimeout(300); await q.screenshot({ path: `${out}/m-${id}.png` }); }
  ok(await q.evaluate(() => document.documentElement.scrollWidth <= innerWidth), '가로 넘침 없음');
  await q.click('#tab-cubes'); await q.waitForTimeout(200); await q.screenshot({ path: out + '/m-cubes.png' }); await q.click('[data-puz=mega]'); await q.waitForTimeout(300); await q.click('#hintgo'); await q.waitForSelector('[data-do=reveal]'); await q.screenshot({ path: out + '/m-mega.png' });
  const d = await open(720, 800, { colorScheme: 'dark' }); await d.click('#tab-pad'); await d.waitForTimeout(200); await d.screenshot({ path: out + '/dark.png' });
  });
  await Promise.all(parts.map(f => f()));
  await br.close(); srv.close(); console.log(bad ? `실패 ${bad}` : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
