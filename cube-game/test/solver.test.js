// 실행: node test/solver.test.js [반복 횟수]
const E = require('../js/engine.js'), S = require('../js/solver.js');
const N = +process.argv[2] || 20, only = process.argv.slice(3); // 뒤에 퍼즐 이름을 붙이면 그것만
let fail = 0;
for (const id of only.length ? only : E.ids) {
  const P = E.make(id), len = [], ms = [];
  for (let k = 0; k < N; k++) {
    const names = Object.keys(P.turns), q = E.scramble(P, k % 5 === 4 ? 3 : 60);
    if (id === 'pyra') q.push('u', "l'", 'b');
    if (id === 'mpyra') q.push('u', 'r');
    if (k % 3 === 0) for (let i = 0; i < 10; i++) q.push(names[Math.floor(Math.random() * names.length)]); // 가운데 층, 넓은 회전 포함
    const s = E.run(P, P.home, q), t = Date.now();
    try {
      const st = S.solve(P, s), a = st.flatMap(x => x.turns);
      ms.push(Date.now() - t); len.push(a.length);
      if (!E.solved(P, E.run(P, s, a))) throw Error('안 맞음');
    } catch (e) { fail++; if (fail < 4) console.log(id, q.join(' '), e.stack); }
  }
  const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1);
  console.log(id.padEnd(7), `평균 ${avg(len)}수, 최대 ${Math.max(...len)}수, 평균 ${avg(ms)}ms, 최대 ${Math.max(...ms)}ms`);
}
console.log(fail ? `실패 ${fail}` : '모두 통과'); process.exit(fail ? 1 : 0);
