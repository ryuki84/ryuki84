// 공식 탭의 공식이 설명대로 움직이는지 확인한다. 실행: node test/data.test.js
const E = require('../js/engine.js'), S = require('../js/solver.js'), D = require('../js/data.js');
const moved = (P, alg) => { // 자리나 방향이 바뀐 조각
  let d = Array.from({ length: P.n }, (_, i) => i); for (const t of E.parse(alg)) d = d.map(x => P.turns[t].dst[x]);
  const s = new Set(), kinds = {}; d.forEach((x, i) => { if (x !== i) s.add(P.stickers[i].piece); });
  s.forEach(p => { const k = P.pieces[p].ids.length; kinds[k] = (kinds[k] || 0) + 1; });
  return { s: [...s], kinds, d };
};
let bad = 0; const fail = (...a) => { bad++; console.log('실패', ...a); };
// 기대하는 변화: 스티커 수별 조각 개수
const want = { fl1: { 4: 3 }, fl3: { 3: 2 }, fl4: { 3: 2 }, py3: { 2: 3 }, py4: { 2: 3 }, py5: { 2: 3 }, py6: { 2: 2 }, tw1: { 2: 2 }, tw2: { 2: 2 }, tw4: { 3: 2 }, tw5: { 3: 2 }, sk2: { 3: 4 }, sk3: { 1: 3 }, sk4: { 1: 4 }, sk5: { 1: 4 }, cenCyc: { 1: 3 }, cycle: { 2: 3 }, aa: { 3: 3 }, ab: { 3: 3 }, ua: { 2: 3 }, ub: { 2: 3 }, pllH: { 2: 4 }, pllZ: { 2: 4 }, cyc3: { 3: 3 }, oc3: { 1: 3 }, oc4: { 1: 3 }, dn1: { 2: 3 }, dn3: { 2: 3 }, hl1: { 3: 3 }, hl2: { 1: 4 }, hl3: { 1: 4 }, ul1: { 3: 6 }, ul2: { 4: 3 }, ul3: { 4: 3 }, mp4: { 2: 3 }, mp5: { 2: 3 } };
const cubes = new Set(['c2', 'c3', 'mirror', 'c4', 'c5']);
let n = 0;
for (const p of D.PUZ) {
  const P = E.make(p.id), ids = new Set();
  for (const g of p.guide) for (const a of g.algs) {
    n++; ids.add(a.id);
    let m; try { m = moved(P, a.alg); } catch (e) { fail(p.id, a.id, e.message); continue; }
    const s = E.run(P, P.home, E.parse(a.alg));
    if (want[a.id] && ['c3', 'floppy', 'pyra', 'tower', 'skewb', 'c4', 'mega', 'kilo', 'octa', 'dino', 'heli', 'ultimate', 'mpyra'].includes(p.id)) {
      if (p.id === 'c4' && 'aa ab ua ub'.includes(a.id)) { /* 큰 큐브는 조각 수가 다르다 */ }
      else if (JSON.stringify(m.kinds) !== JSON.stringify(want[a.id])) fail(p.id, a.id, JSON.stringify(m.kinds));
    }
    // 윗층 공식은 아래 두 층을 건드리지 않고, PLL은 노란 면도 지킨다
    if (p.id === 'c3' && (a.view === 'top')) {
      if (m.s.some(i => P.pieces[i].c[1] < .5)) fail(a.id, '아래층이 바뀜');
      if (/^(pll|aa|ab|ua|ub)/.test(a.id) && P.stickers.some((x, i) => x.n[1] > .5 && s[i] !== P.home[i])) fail(a.id, '노란 면이 깨짐');
    }
    if (a.id === 'ollpar' || a.id === 'pllpar' || a.id === 'ollpar3') { const c = m.s.filter(i => P.pieces[i].ids.length > 1); if (c.length !== (a.id === 'pllpar' ? 4 : 2)) fail(p.id, a.id, c.length); }
  }
  for (const t in P.turns) if (/undefined|NaN/.test(D.say(P, t))) fail(p.id, t, D.say(P, t));
  if (p.stages) for (const st of p.stages) if (!p.stageText(st)[0]) fail(p.id, st);
  // 힌트가 알려 주는 공식이 공식 탭에 있는지
  if (S.canStage(P)) for (let k = 0; k < (P.n > 100 ? 4 : 15); k++) for (const st of S.staged(P, E.run(P, P.home, E.scramble(P, 40)))) if (!p.stages.includes({ ollpar: 'ocross', pllpar: 'pcorner' }[st.stage] || st.stage)) fail(p.id, '없는 단계', st.stage); else if (st.alg && !ids.has(st.alg)) { fail(p.id, '공식 탭에 없는 공식', st.alg); ids.add(st.alg); }
}
// 설명에 적은 노란색 모양: [위를 보는 엣지 방향, 위를 보는 코너 수, 코너 배치]
{
  const P = E.make('c3'), up = (alg, n) => { const s = E.run(P, P.home, E.invert(E.parse(alg))); return P.stickers.filter((x, i) => x.n[1] > .5 && P.pieces[x.piece].ids.length === n && s[i] === 0).map(x => [x.pos[0], x.pos[2]].map(Math.round).join()).sort().join(' '); };
  const alg = id => D.PUZ.find(p => p.id === 'c3').guide.flatMap(g => g.algs).find(a => a.id === id).alg;
  for (const [id, e] of [['ocross', '-1,0 1,0'], ['ocross2', '-1,0 0,-1'], ['dot', '']]) if (up(alg(id), 2) !== e) fail(id, up(alg(id), 2));
  for (const [id, c] of [['sune', 1], ['antisune', 1], ['ollH', 0], ['ollPi', 0], ['ollU', 2], ['ollT', 2], ['ollL', 2]]) { const a = up(alg(id), 3).split(' ').filter(Boolean); if (a.length !== c) fail(id, a.join(' ')); if (id === 'ollL' && a[0] !== a[1].split(',').map(v => -v).join()) fail(id, '대각선이 아님'); }
}
console.log(bad ? `실패 ${bad}` : `공식 ${n}개 모두 통과`); process.exit(bad ? 1 : 0);
