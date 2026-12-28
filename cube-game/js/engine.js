/* 퍼즐 엔진: 도형을 평면으로 잘라 조각을 만들고, 회전을 스티커 순열로 계산한다. */
const Engine = (() => {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(...a); return a.map(v => v / l); };
  const mean = ps => [0, 1, 2].map(i => ps.reduce((s, p) => s + p[i], 0) / ps.length);
  const near = (a, b, e = 1e-3) => Math.abs(a[0] - b[0]) < e && Math.abs(a[1] - b[1]) < e && Math.abs(a[2] - b[2]) < e;
  // 축 n(단위벡터)을 중심으로 p를 회전
  const rot = (p, n, a) => {
    const c = Math.cos(a), s = Math.sin(a), k = dot(n, p) * (1 - c), x = cross(n, p);
    return [0, 1, 2].map(i => p[i] * c + x[i] * s + n[i] * k);
  };

  /* ---------- 볼록 다면체 자르기 ---------- */
  // 다면체 = [{pts, tag}], n·x <= d 쪽만 남긴다. tag는 겉면 번호, 단면은 -1.
  function clip(poly, n, d) {
    const out = [], cap = [];
    for (const f of poly) {
      const r = [];
      f.pts.forEach((a, i) => {
        const b = f.pts[(i + 1) % f.pts.length], da = dot(n, a) - d, db = dot(n, b) - d;
        if (da < 1e-7) r.push(a);
        if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) {
          const t = da / (da - db), q = a.map((v, j) => v + (b[j] - v) * t);
          r.push(q); cap.push(q);
        } else if (Math.abs(da) <= 1e-7) cap.push(a);
      });
      if (r.length > 2) out.push({ pts: r, tag: f.tag });
    }
    const u = cap.filter((p, i) => cap.findIndex(q => near(p, q, 1e-6)) === i);
    if (u.length > 2 && out.length && !out.some(f => f.pts.every(p => Math.abs(dot(n, p) - d) < 1e-6))) {
      const c = mean(u), e1 = norm(u[0].map((v, i) => v - c[i])), e2 = cross(n, e1);
      const ang = p => { const w = p.map((v, i) => v - c[i]); return Math.atan2(dot(w, e2), dot(w, e1)); };
      out.push({ pts: u.sort((a, b) => ang(a) - ang(b)), tag: -1 });
    }
    return out.length > 3 ? out : null;
  }
  function solid(shell) {
    const B = 50, q = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    let poly = [];
    for (let i = 0; i < 3; i++) for (const s of [1, -1]) {
      const n = q[i].map(v => v * s), a = q[(i + 1) % 3], b = cross(n, a);
      poly.push({ tag: -1, pts: [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, y]) => [0, 1, 2].map(j => B * (n[j] + a[j] * x + b[j] * y))) });
    }
    shell.forEach((f, i) => { poly = clip(poly, f.n, f.d); poly.forEach(g => { if (g.tag < 0 && g.pts.every(p => Math.abs(dot(f.n, p) - f.d) < 1e-6)) g.tag = i; }); });
    return poly;
  }
  function cells(shell, cuts) {
    let list = [solid(shell)];
    for (const c of cuts) list = list.flatMap(p => [clip(p, c.n, c.d), clip(p, c.n.map(v => -v), -c.d)].filter(Boolean));
    return list.filter(p => p.some(f => f.tag >= 0));
  }
  const center = poly => mean(poly.flatMap(f => f.pts).filter((p, i, a) => a.findIndex(q => near(p, q, 1e-6)) === i));

  /* ---------- 퍼즐 정의 ---------- */
  // 색 번호: 0 노랑(U) 1 흰색(D) 2 주황(R) 3 빨강(L) 4 초록(F) 5 파랑(B)
  const FACE = { U: [0, 1, 0], D: [0, -1, 0], R: [1, 0, 0], L: [-1, 0, 0], F: [0, 0, 1], B: [0, 0, -1] };
  const LET = Object.keys(FACE);

  function cuboid(dims, opt = {}) {
    const half = [dims[0] / 2, dims[1] / 2, dims[2] / 2], ax = n => n.findIndex(v => v);
    const shell = LET.map(k => ({ n: FACE[k], d: half[ax(FACE[k])] }));
    const cuts = [];
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]].forEach((n, i) => { for (let k = 1; k < dims[i]; k++) cuts.push({ n, d: k - half[i] }); });
    const layers = [];
    for (const k of LET) {
      const i = ax(FACE[k]), N = dims[i], h = half[i];
      if (N === 1) continue;
      const o = dims.filter((_, j) => j !== i), only2 = o[0] !== o[1];
      const add = (name, a, b, x = {}) => layers.push({ name, n: FACE[k], lo: h - b, hi: h - a, step: -Math.PI / 2, order: 4, only2, ...x });
      add(k, 0, 1);
      if (N > 3) add(k.toLowerCase(), 1, 2, { inner: true });
      if (N > 5) add('3' + k, 2, 3, { inner: true });
      if (N > 2 && !only2 && !opt.noWide) add(k + 'w', 0, 2, { wide: true });
      const mid = { L: 'M', D: 'E', F: 'S' }[k];
      if (N % 2 && mid && !opt.noMid) add(mid, (N - 1) / 2, (N + 1) / 2, { inner: true, mid: true });
    }
    return { shell, cuts, layers };
  }
  function pyraminx() {
    const R = 2.75, r = 2 * Math.SQRT2 / 3, c = Math.cos(Math.PI / 6), t = -1 / 3;
    const V = { U: [0, 1, 0], L: [-r * c, t, r / 2], R: [r * c, t, r / 2], B: [0, t, -r] };
    const col = { U: 0, L: 2, R: 3, B: 4 }; // 꼭짓점 반대편 면의 색
    const shell = Object.values(V).map(v => ({ n: v.map(x => -x), d: R / 3 }));
    const cuts = Object.values(V).flatMap(n => [{ n, d: R / 9 }, { n, d: 5 * R / 9 }]);
    const layers = Object.keys(V).flatMap(k => [
      { name: k, n: V[k], lo: R / 9, hi: 9, step: -2 * Math.PI / 3, order: 3 },
      { name: k.toLowerCase(), n: V[k], lo: 5 * R / 9, hi: 9, step: -2 * Math.PI / 3, order: 3, tip: true }]);
    return { shell, cuts, layers, colors: Object.keys(V).map(k => col[k]) };
  }
  function skewb() {
    const H = 1.5, C = { F: [1, 1, 1], R: [1, 1, -1], B: [-1, 1, -1], L: [-1, 1, 1], f: [1, -1, 1], r: [1, -1, -1], b: [-1, -1, -1], l: [-1, -1, 1] };
    const shell = LET.map(k => ({ n: FACE[k], d: H }));
    const cuts = ['F', 'R', 'B', 'L'].map(k => ({ n: norm(C[k]), d: 0 }));
    const layers = Object.keys(C).map(k => ({ name: k, n: norm(C[k]), lo: 0, hi: 9, step: -2 * Math.PI / 3, order: 3 }));
    return { shell, cuts, layers };
  }

  // 네 겹 피라밍크스
  function masterPyra() {
    const s = pyraminx(), R = 3.4;
    s.shell.forEach(f => { f.d = R / 3; });
    const V = ['U', 'L', 'R', 'B'].map((k, i) => [k, s.shell[i].n.map(x => -x)]);
    s.cuts = V.flatMap(([, n]) => [0, R / 3, 2 * R / 3].map(d => ({ n, d })));
    s.layers = V.flatMap(([k, n]) => [[k.toLowerCase(), 2 * R / 3, { tip: true }], [k, R / 3, {}], [k + 'w', 0, { deep: true }]].map(([name, lo, x]) => ({ name, n, lo, hi: 9, step: -2 * Math.PI / 3, order: 3, ...x })));
    return s;
  }
  const around = (y, az) => { const r = Math.sqrt(1 - y * y), a = az * Math.PI / 180; return [r * Math.sin(a), y, r * Math.cos(a)]; };
  // 정팔면체의 여덟 면. 윗면 U가 위를 보게 세운다.
  const OCT = { U: [0, 1, 0], F: around(1 / 3, 0), BR: around(1 / 3, 120), BL: around(1 / 3, 240), R: around(-1 / 3, 60), L: around(-1 / 3, -60), B: around(-1 / 3, 180), D: [0, -1, 0] };
  const OCOL = [0, 4, 5, 3, 2, 6, 11, 1];
  function octa() {
    const H = 1.55, k = Object.keys(OCT);
    return { shell: k.map(f => ({ n: OCT[f], d: H })), cuts: k.map(f => ({ n: OCT[f], d: H / 3 })), colors: OCOL,
      layers: k.map(f => ({ name: f, n: OCT[f], lo: H / 3, hi: 9, step: -2 * Math.PI / 3, order: 3 })) };
  }
  const CORNER = { F: [1, 1, 1], R: [1, 1, -1], B: [-1, 1, -1], L: [-1, 1, 1], f: [1, -1, 1], r: [1, -1, -1], b: [-1, -1, -1], l: [-1, -1, 1] };
  // 스큐브와 같은 속, 다른 겉모양
  function skewbIn(shell, colors) { const s = skewb(); return { ...s, shell, colors }; }
  const DIA = [[1, 1, 1], [1, 1, -1], [-1, 1, -1], [-1, 1, 1], [1, -1, 1], [1, -1, -1], [-1, -1, -1], [-1, -1, 1]].map(norm);
  function dino() {
    const H = 1.5, k = Object.keys(CORNER);
    return { shell: LET.map(f => ({ n: FACE[f], d: H })), cuts: k.map(f => ({ n: norm(CORNER[f]), d: H / Math.sqrt(3) })),
      layers: k.map(f => ({ name: f, n: norm(CORNER[f]), lo: H / Math.sqrt(3), hi: 9, step: -2 * Math.PI / 3, order: 3 })) };
  }
  function heli() { // 모서리를 축으로 반 바퀴
    const H = 1.5, k = ['UF', 'UR', 'UB', 'UL', 'FR', 'FL', 'BR', 'BL', 'DF', 'DR', 'DB', 'DL'], ax = f => norm([0, 1, 2].map(i => FACE[f[0]][i] + FACE[f[1]][i]));
    return { shell: LET.map(f => ({ n: FACE[f], d: H })), cuts: k.map(f => ({ n: ax(f), d: H / Math.SQRT2 })),
      layers: k.map(f => ({ name: f, n: ax(f), lo: H / Math.SQRT2, hi: 9, step: -Math.PI / 2, order: 4, only2: true })) };
  }
  // 정십이면체의 열두 면. 오른쪽(R)과 왼쪽(L) 면이 앞면(F) 양옆에 있다.
  const q5 = 1 / Math.sqrt(5);
  const DOD = { U: [0, 1, 0], F: around(q5, 0), R: around(q5, 72), BR: around(q5, 144), BL: around(q5, 216), L: around(q5, 288),
    DR: around(-q5, 36), DBR: around(-q5, 108), DB: around(-q5, 180), DBL: around(-q5, 252), DL: around(-q5, 324), D: [0, -1, 0] };
  const DCOL = [0, 4, 2, 5, 9, 3, 8, 7, 6, 10, 11, 1];
  function mega(small) {
    const H = 1.75, k = Object.keys(DOD), shell = k.map(f => ({ n: DOD[f], d: H })), cut = small ? .1 : H * (q5 + 2 * q5 * .25);
    const s = { shell, colors: DCOL, cuts: k.map(f => ({ n: DOD[f], d: cut })), layers: k.map(f => ({ name: f, n: DOD[f], lo: small ? H * .45 : cut, hi: 9, step: -2 * Math.PI / 5, order: 5 })) };
    if (small) { // 코너만 있는 킬로밍크스: 꼭짓점마다 가장 가까운 영역으로 나눈다
      const V = []; for (const f of solid(shell)) for (const p of f.pts) if (!V.some(q => near(p, q))) V.push(p);
      const D = Math.min(...V.slice(1).map(q => Math.hypot(...q.map((x, j) => x - V[0][j]))));
      s.cells = V.map(v => V.filter(w => { const d = Math.hypot(...w.map((x, j) => x - v[j])); return d > .01 && d < D * 1.05; }).reduce((p, w) => clip(p, norm(w.map((x, j) => x - v[j])), 0), solid(shell)));
    }
    return s;
  }

  const SPEC = {
    c6: () => cuboid([6, 6, 6]), c7: () => cuboid([7, 7, 7]), mpyra: masterPyra, octa, dino, heli, mega: () => mega(), kilo: () => mega(true),
    diamond: () => skewbIn(DIA.map(n => ({ n, d: 1.45 })), [0, 4, 3, 2, 5, 6, 1, 11]),
    ultimate: () => skewbIn(solidDodeca(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]),
    c2: () => cuboid([2, 2, 2]), c3: () => cuboid([3, 3, 3]), c4: () => cuboid([4, 4, 4]), c5: () => cuboid([5, 5, 5]),
    mirror: () => {
      const s = cuboid([3, 3, 3]), hi = [1.75, 2.1, 1.95]; // 층마다 두께가 다른 겉모양
      s.skin = LET.map(k => { const n = FACE[k], i = n.findIndex(v => v); return { n, d: n[i] > 0 ? hi[i] : 3 - hi[i] }; });
      return s;
    },
    tower: () => cuboid([2, 3, 2]),
    floppy: () => cuboid([3, 1, 3], { noMid: true }),
    pyra: pyraminx, skewb
  };

  // 정육면체 축에 맞춘 정십이면체 (스큐브 얼티밋)
  function solidDodeca() {
    const g = (1 + Math.sqrt(5)) / 2, o = [];
    for (const a of [1, -1]) for (const b of [1, -1]) o.push([0, a, b * g], [a, b * g, 0], [b * g, 0, a]);
    return o.map(n => ({ n: norm(n), d: 1.7 }));
  }
  // 회전 이름: 시계 방향 R, 반대 R', 두 칸 R2(다섯 번 도는 면은 R++와 R--)
  const tname = (L, k) => { k = ((k % L.order) + L.order) % L.order; return !k ? null : L.name + (k === 1 ? '' : k === L.order - 1 ? "'" : L.order === 5 ? (k === 2 ? '++' : '--') : '2'); };

  const cache = {};
  function make(id) {
    if (cache[id]) return cache[id];
    const s = SPEC[id](), polys = s.cells || cells(s.shell, s.cuts), P = { id, layers: {}, pieces: [], stickers: [] };
    const color = s.colors || s.shell.map((_, i) => i);
    const side = c => s.cuts.map(k => dot(k.n, c) > k.d ? 1 : 0).join('');
    const skin = s.skin && Object.fromEntries(cells(s.skin, s.cuts).map(p => [side(center(p)), p]));
    polys.forEach((poly, pi) => {
      const c = center(poly), ids = [];
      poly.forEach(f => {
        if (f.tag < 0) return;
        ids.push(P.stickers.length);
        P.stickers.push({ pos: mean(f.pts), color: color[f.tag], n: s.shell[f.tag].n, piece: pi, pts: f.pts, tag: f.tag });
      });
      P.pieces.push({ c, ids, poly: skin ? skin[side(c)] : poly });
    });
    P.n = P.stickers.length;
    P.home = P.stickers.map(x => x.color);
    const inL = (L, p) => { const v = dot(L.n, p); return v > L.lo && v < L.hi; };
    P.inLayer = (name, p) => inL(P.layers[name], p);
    P.turns = {};
    for (const L of s.layers) {
      P.layers[L.name] = L;
      const amts = L.only2 ? [2] : Array.from({ length: L.order - 1 }, (_, i) => i + 1);
      L.amts = amts;
      for (const k of amts) {
        const src = new Uint16Array(P.n), dst = new Uint16Array(P.n);
        P.stickers.forEach((st, i) => {
          const pc = P.pieces[st.piece].c;
          let j = i;
          if (inL(L, pc)) {
            const q = rot(st.pos, L.n, L.step * k), m = rot(st.n, L.n, L.step * k);
            j = P.stickers.findIndex(x => near(x.pos, q) && near(x.n, m));
            if (j < 0) throw Error(id + ' ' + L.name + k);
          }
          src[j] = i; dst[i] = j;
        });
        const name = tname(L, k);
        P.turns[name] = { name, layer: L.name, k, angle: angleOf(L, k), src, dst };
      }
    }
    P.solvedKey = key(P.home);
    return cache[id] = P;
  }
  function angleOf(L, k) { return L.step * (k > L.order / 2 ? k - L.order : k); }

  /* ---------- 상태(위치별 색 배열) 다루기 ---------- */
  const apply = (s, t) => { const o = new Uint8Array(s.length), m = t.src; for (let i = 0; i < o.length; i++) o[i] = s[m[i]]; return o; };
  const run = (P, s, names) => names.reduce((a, t) => { if (!P.turns[t]) throw Error(P.id + '에 없는 회전: ' + t); return apply(a, P.turns[t]); }, s);
  // 색 이름을 처음 나온 순서로 바꾼 열쇠. 큐브를 통째로 돌려도 "맞춤"은 맞춤이다.
  function key(s) {
    const m = new Int8Array(12).fill(-1); let n = 0, r = '';
    for (let i = 0; i < s.length; i++) { const c = s[i]; if (m[c] < 0) m[c] = n++; r += m[c].toString(36); }
    return r;
  }
  const solved = (P, s) => key(s) === P.solvedKey;
  const inv = t => t.endsWith('++') ? t.slice(0, -2) + '--' : t.endsWith('--') ? t.slice(0, -2) + '++' : t.endsWith("'") ? t.slice(0, -1) : t.endsWith('2') ? t : t + "'";
  const invert = a => a.map(inv).reverse();
  const parse = str => str.replace(/[()]/g, ' ').trim().split(/\s+/).filter(Boolean);
  // 같은 층 연속 회전을 합친다
  function simplify(P, a) {
    const o = [];
    for (const t of a) {
      const T = P.turns[t], L = P.layers[T.layer], q = o.length && P.turns[o[o.length - 1]];
      if (q && q.layer === T.layer) {
        o.pop();
        const k = (q.k + T.k) % L.order;
        if (k) o.push(tname(L, k));
      } else o.push(t);
    }
    return o;
  }
  function scramble(P, len, rnd = Math.random) {
    const Ls = Object.values(P.layers).filter(L => !L.wide && !L.mid && !L.tip), o = [], pick = a => a[Math.floor(rnd() * a.length)];
    const axis = L => L.n.map(v => Math.round(Math.abs(v) * 100) * Math.sign(v * (L.n.find(x => Math.abs(x) > .01)))).join();
    let last = null;
    while (o.length < len) {
      const L = pick(Ls);
      if (last && axis(L) === axis(last)) continue;
      const k = pick(L.amts); last = L;
      o.push(tname(L, k));
    }
    return o;
  }
  return { make, apply, run, key, solved, tname, inv, invert, parse, simplify, scramble, dot, cross, norm, mean, rot, near, FACE, LET, ids: Object.keys(SPEC) };
})();
if (typeof module !== 'undefined') module.exports = Engine;
