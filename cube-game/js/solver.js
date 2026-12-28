/* 해법기
 *  - 작은 퍼즐: 양방향 너비 우선 탐색으로 가장 짧은 풀이
 *  - 3x3 계열: 사람이 배우는 순서(층별 풀이)대로 단계별 풀이
 *  - 4x4, 5x5: 센터 → 엣지 짝 맞추기 → 3x3처럼 풀기 (패리티 포함)
 */
const Solver = ((E, PW) => {
  const T3 = () => E.make('c3');

  /* ---------- 공식 (층별 풀이) ---------- */
  const ALG = {
    f2lA: "R U R'", f2lB: "F' U' F", f2lC: "R U2 R'",
    edgeR: "U R U' R' U' F' U F", edgeL: "U' L' U L U F U' F'",
    ocross: "F R U R' U' F'", ocross2: "F U R U' R' F'",
    sune: "R U R' U R U2 R'", antisune: "R U2 R' U' R U' R'",
    aa: "R' F R' B2 R F' R' B2 R2", ab: "R2 B2 R F R' B2 R F' R",
    tperm: "R U R' U' R' F R2 U' R' U' R U R' F'", yperm: "F R U' R' U' R U R' F' R U R' U' R' F R F'",
    ua: "R U' R U R U R U' R' U' R2", ub: "R2 U R U R' U' R' U' R' U R'",
    ollpar: "r2 B2 U2 l U2 r' U2 r U2 F2 r F2 l' B2 r2", pllpar: "r2 U2 r2 Uw2 r2 u2", pair: "d R F' U R' F d'",
    ollpar6: "r2 3R2 B2 U2 l 3L U2 r' 3R' U2 r 3R U2 F2 r 3R F2 l' 3L' B2 r2 3R2", pllpar6: 'r2 3R2 U2 r2 3R2 Uw2 3U2 r2 3R2 u2 3U2'
  };

  /* ---------- 큐브 통째 회전 24가지 ---------- */
  const rotCache = {};
  function rotations(P) {
    if (rotCache[P.id]) return rotCache[P.id];
    const list = [], ax = Object.values(E.FACE);
    for (const u of ax) for (const f of ax) {
      if (E.dot(u, f)) continue;
      const r = E.cross(u, f); // U→u, F→f, R→r
      const m = p => [0, 1, 2].map(i => p[0] * r[i] + p[1] * u[i] + p[2] * f[i]);
      const src = new Uint16Array(P.n), dst = new Uint16Array(P.n), map = {};
      P.stickers.forEach((s, i) => { const q = m(s.pos), n = m(s.n), j = P.stickers.findIndex(x => E.near(x.pos, q) && E.near(x.n, n)); src[j] = i; dst[i] = j; });
      for (const t of Object.values(P.turns)) {
        const L = P.layers[t.layer], n = m(L.n);
        let hit = Object.values(P.layers).find(x => !!x.wide === !!L.wide && E.near(x.n, n) && Math.abs(x.lo - L.lo) < .01 && Math.abs(x.hi - L.hi) < .01), k = t.k;
        if (!hit) { // M, E, S는 한쪽 방향 이름만 있다
          const o = n.map(v => -v); k = (L.order - t.k) % L.order;
          hit = Object.values(P.layers).find(x => !x.wide && E.near(x.n, o) && Math.abs(x.lo + L.hi) < .01 && Math.abs(x.hi + L.lo) < .01);
        }
        map[t.name] = hit.name + (k === 1 ? '' : k === L.order - 1 ? "'" : '2');
      }
      list.push({ src, dst, map, m, id: E.near(u, E.FACE.U) && E.near(f, E.FACE.F), up: E.near(u, E.FACE.U) });
    }
    list.sort((a, b) => b.id - a.id || b.up - a.up);
    const invOf = g => list.find(h => h.src.every((v, i) => g.src[v] === i));
    list.forEach(g => { g.inv = invOf(g); });
    return rotCache[P.id] = list;
  }

  /* ---------- 양방향 탐색 ---------- */
  const strip = P => P.id === 'pyra' ? P.stickers.map((s, i) => P.inLayer('u', P.pieces[s.piece].c) || P.inLayer('l', P.pieces[s.piece].c) || P.inLayer('r', P.pieces[s.piece].c) || P.inLayer('b', P.pieces[s.piece].c) ? -1 : i).filter(i => i >= 0) : null;
  const shortMoves = P => {
    const only = { c2: 'URF', skewb: 'FRLf', diamond: 'FRLf', tower: 'UDRF', floppy: 'RLFB', pyra: 'ULRB' }[P.id];
    return Object.values(P.turns).filter(t => only ? only.includes(t.layer) : !P.layers[t.layer].wide);
  };
  const backCache = {};
  // depth: 한쪽에서 뻗는 최대 깊이. 없으면 풀릴 때까지.
  function bidi(P, s, fw = 9, bw = 9) {
    const keep = strip(P), key = keep ? a => E.key(keep.map(i => a[i])) : E.key, mv = shortMoves(P);
    const B = backCache[P.id] = backCache[P.id] || { seen: new Map([[key(P.home), null]]), front: [P.home], d: 0 };
    const F = { seen: new Map([[key(s), null]]), front: [s], d: 0 };
    const trace = (X, k) => { const o = []; for (let e = X.seen.get(k); e; e = X.seen.get(e[0])) o.push(e[1]); return o; };
    const grow = (X, other) => {
      const next = []; let hit = null; X.d++;
      for (const a of X.front) {
        const ka = key(a);
        for (const t of mv) {
          const b = E.apply(a, t), k = key(b);
          if (X.seen.has(k)) continue;
          X.seen.set(k, [ka, t.name]); next.push(b);
          if (!hit && other.seen.has(k)) hit = k;
        }
      }
      X.front = next; return hit;
    };
    let k0 = B.seen.has(key(s)) ? key(s) : null, hit = k0;
    while (!hit) {
      const canF = F.d < fw && F.front.length, canB = B.d < bw && B.front.length;
      if (!canF && !canB) return null;
      hit = canF && (!canB || F.front.length <= B.front.length) ? grow(F, B) : grow(B, F);
    }
    return trace(F, hit).reverse().concat(trace(B, hit).map(E.inv));
  }
  // 거꾸로 온 길의 회전은 역방향이라, 맞춤 상태에서 뻗은 순서를 되짚으면 된다.
  const LIM = { c3: [3, 3], mirror: [3, 3], c4: [2, 2], c5: [2, 2], c6: [1, 2], c7: [1, 2], mega: [1, 2], kilo: [2, 2], octa: [2, 2], dino: [2, 3], heli: [3, 3], ultimate: [2, 3], mpyra: [2, 2] };
  function shortest(P, s) {
    const l = LIM[P.id], core = l ? bidi(P, s, l[0], l[1]) : bidi(P, s);
    if (!core || P.id !== 'pyra') return core;
    let a = E.run(P, s, core); const tips = [];
    for (const t of ['u', 'l', 'r', 'b']) {
      const at = P.stickers.map((x, i) => i).filter(i => P.inLayer(t, P.pieces[P.stickers[i].piece].c));
      for (const m of [null, t, t + "'"]) { const b = m ? E.run(P, a, [m]) : a; if (at.every(i => b[i] === P.home[i] )) { if (m) { tips.push(m); a = b; } break; } }
    }
    return core.concat(tips);
  }

  /* ---------- 층별 풀이 ---------- */
  let L; // 3x3 표와 단계별 토큰
  function lbl() {
    if (L) return L;
    const P = T3(), R = rotations(P).filter(g => g.up);
    const idx = f => P.stickers.map((x, i) => i).filter(i => f(P.stickers[i], P.pieces[P.stickers[i].piece]));
    const size = p => p.ids.length;
    const tok = (alg, k, rots = R) => rots.map(g => mk(E.parse(ALG[alg] || alg).map(t => g.map[t]), k || alg));
    function mk(turns, alg) {
      let d = Uint16Array.from({ length: P.n }, (_, i) => i);
      for (const t of turns) d = d.map(x => P.turns[t].dst[x]);
      return { turns, alg, dst: d, cost: turns.length };
    }
    const U = ['U', "U'", 'U2'].map(t => mk([t], null));
    const byKey = {};
    P.pieces.forEach((p, i) => { byKey[p.ids.map(j => P.home[j]).sort().join()] = i; });
    L = {
      P, U, byKey, size,
      dEdge: idx((s, p) => size(p) === 2 && p.c[1] < -.5), dCorner: P.pieces.filter(p => size(p) === 3 && p.c[1] < 0),
      mEdge: P.pieces.filter(p => size(p) === 2 && Math.abs(p.c[1]) < .1),
      uEdgeTop: idx((s, p) => size(p) === 2 && s.n[1] > .5), uCornTop: idx((s, p) => size(p) === 3 && s.n[1] > .5),
      uCorn: idx((s, p) => size(p) === 3 && p.c[1] > .5), uEdge: idx((s, p) => size(p) === 2 && p.c[1] > .5),
      tCorner: [...U, ...tok('f2lA'), ...tok('f2lB'), ...tok('f2lC')],
      tEdge: [...U, ...tok('edgeR'), ...tok('edgeL')],
      tCross: [...tok('ocross'), ...tok('ocross2')], tFace: [...tok('sune'), ...tok('antisune')],
      tPC: [...U, ...tok('aa'), ...tok('ab')], tPC2: [...U, ...tok('tperm'), ...tok('yperm')],
      tPE: [...U, ...tok('ua'), ...tok('ub')],
      all: Object.values(P.turns).filter(t => 'UDRLFB'.includes(t.layer)).map(t => ({ ...mk([t.name], null), cost: 1 }))
    };
    return L;
  }
  // 추적할 스티커들의 위치만 보는 다익스트라
  function dij(pos, tokens, goal) {
    const st = p => String.fromCharCode(...p), q = [[{ p: pos, from: null, tok: null }]], done = new Set();
    for (let c = 0; c < 90; c++) for (const n of q[c] || []) {
      const k = st(n.p); if (done.has(k)) continue; done.add(k);
      if (goal(n.p)) { const o = []; for (let e = n; e.tok; e = e.from) o.unshift(e.tok); return o; }
      for (const t of tokens) {
        if (n.tok && !t.alg && !n.tok.alg && t.turns[0][0] === n.tok.turns[0][0]) continue;
        const p = n.p.map(x => t.dst[x]); if (!done.has(st(p))) (q[c + t.cost] = q[c + t.cost] || []).push({ p, from: n, tok: t });
      }
    }
    return null;
  }
  // 십자: 네 엣지 위치만 보는 양방향 탐색
  let crossBack;
  function cross(pos) {
    const l = lbl(), st = p => String.fromCharCode(...p);
    const B = crossBack = crossBack || { seen: new Map([[st(l.dEdge), null]]), front: [l.dEdge] };
    const F = { seen: new Map([[st(pos), null]]), front: [pos] };
    const grow = (X, Y) => {
      const nx = []; let hit = null;
      for (const p of X.front) {
        const kp = st(p);
        for (const t of l.all) {
          const q = p.map(x => t.dst[x]), k = st(q); if (X.seen.has(k)) continue;
          X.seen.set(k, [kp, t.turns[0]]); nx.push(q); if (!hit && Y.seen.has(k)) hit = k;
        }
      }
      X.front = nx; return hit;
    };
    const tr = (X, k) => { const o = []; for (let e = X.seen.get(k); e; e = X.seen.get(e[0])) o.push(e[1]); return o; };
    let hit = B.seen.has(st(pos)) ? st(pos) : null;
    while (!hit) hit = !B.front.length || F.front.length <= B.front.length ? grow(F, B) : grow(B, F);
    return tr(F, hit).reverse().concat(tr(B, hit).map(E.inv));
  }
  // 색 배열(3x3, 센터가 제자리) → 각 스티커의 현재 위치
  function locate(c, noEdge) {
    const { P, byKey } = lbl(), w = Uint16Array.from({ length: P.n }, (_, i) => i);
    for (const p of P.pieces) {
      if (p.ids.length === 1 || (noEdge && p.ids.length === 2)) continue;
      const h = P.pieces[byKey[p.ids.map(j => c[j]).sort().join()]];
      if (!h) return null;
      for (const j of p.ids) w[h.ids.find(i => P.home[i] === c[j])] = j;
    }
    return w;
  }
  const parity = (w, ps) => { // 조각 순열의 홀짝
    const P = T3(), at = ps.map(p => ps.indexOf(P.pieces[P.stickers[w[p.ids[0]]].piece])), seen = {}; let r = 0;
    at.forEach((_, i) => { let n = 0; for (let j = i; !seen[j]; j = at[j]) { seen[j] = 1; n++; } if (n) r += n - 1; });
    return r % 2;
  };
  // 다음 한 단계만 구한다: {stage, turns, alg, focus}
  function next3(c, mode) {
    const l = lbl(), P = l.P, two = mode === 'c2', w = locate(c, two), at = a => a.map(i => w[i]);
    if (!w) throw Error('색 조합 오류');
    const home = a => a.every(i => w[i] === i), dirOf = i => P.pieces[P.stickers[i].piece].c.map(v => Math.round(v));
    const out = (stage, toks, focus) => ({ stage, turns: toks.flatMap(t => t.turns), alg: (toks.find(t => t.alg) || {}).alg, focus: focus.map(i => dirOf(w[i])) });
    if (!two && !home(l.dEdge)) return { stage: 'cross', turns: cross(at(l.dEdge)), focus: l.dEdge.filter(i => w[i] !== i).map(i => dirOf(w[i])) };
    const place = (list, base, tokens, stage) => {
      const ok = list.filter(p => home(p.ids)), bad = list.filter(p => !home(p.ids)); let best;
      const fixed = [...base, ...ok.map(p => p.ids[0])];
      for (const p of bad) {
        const tr = [...fixed, p.ids[0]], r = dij(at(tr), tokens, q => q.every((x, i) => x === tr[i]));
        const cost = r.reduce((s, t) => s + t.cost, 0);
        if (!best || cost < best.cost) best = { cost, r, p };
      }
      return best && out(stage, best.r, [best.p.ids[0]]);
    };
    let r = place(l.dCorner, two ? [] : l.dEdge, l.tCorner, 'corner1');
    if (r) return r;
    const d1 = l.dCorner.map(p => p.ids[0]);
    if (!two) { r = place(l.mEdge, d1, l.tEdge, 'edge2'); if (r) return r; }
    const top = q => q.every(x => P.stickers[x].n[1] > .5);
    if (!two && !top(at(l.uEdgeTop))) {
      const up = at(l.uEdgeTop).filter(x => P.stickers[x].n[1] > .5).length;
      if (up % 2) return { stage: 'ollpar', parity: 'ollpar', focus: l.uEdgeTop.filter(i => P.stickers[w[i]].n[1] <= .5).map(i => dirOf(w[i])) };
      return out('ocross', dij(at(l.uEdgeTop), l.tCross, top), l.uEdgeTop.filter(i => P.stickers[w[i]].n[1] <= .5));
    }
    if (!top(at(l.uCornTop))) return out('oface', dij(at(l.uCornTop), l.tFace, top), l.uCornTop.filter(i => P.stickers[w[i]].n[1] <= .5));
    if (!two && parity(w, P.pieces.filter(p => l.size(p) === 3)) !== parity(w, P.pieces.filter(p => l.size(p) === 2)))
      return { stage: 'pllpar', parity: 'pllpar', focus: [[0, 1, 1], [0, 1, -1]] };
    const cornOk = [w, ...l.U.map(t => w.map(x => t.dst[x]))].some(v => l.uCorn.every(i => v[i] === i));
    if (!cornOk || two) {
      if (home(l.uCorn)) return null;
      return out('pcorner', dij(at(l.uCorn), two ? l.tPC2 : l.tPC, q => q.every((x, i) => x === l.uCorn[i])), l.uCorn.filter(i => w[i] !== i));
    }
    const all = [...l.uCorn, ...l.uEdge];
    if (home(all)) return null;
    return out('pedge', dij(at(all), l.tPE, q => q.every((x, i) => x === all[i])), l.uEdge.filter(i => w[i] !== i));
  }

  /* ---------- 4x4, 5x5 줄이기 ---------- */
  const big = {};
  const compose = (P, turns) => { let d = Uint16Array.from({ length: P.n }, (_, i) => i); for (const t of turns) d = d.map(x => P.turns[t].dst[x]); return d; };
  const toSrc = d => { const s = new Uint16Array(d.length); d.forEach((j, i) => { s[j] = i; }); return s; };
  function tables(P) {
    if (big[P.id]) return big[P.id];
    const N = +P.id[1], G = rotations(P), outer = Object.values(P.turns).filter(t => 'UDRLFB'.includes(t.layer));
    const setupMoves = Object.values(P.turns).filter(t => !P.layers[t.layer].wide); // 준비 회전은 나중에 되돌리므로 어떤 층이든 된다
    // 조각 셋만 바꾸는 교환자를 준비 회전으로 감싸 모든 자리 조합을 만든다
    const orbit = (turns, a) => {
      const d0 = compose(P, turns), nodes = [], best = new Set(), tri = [a, d0[a], d0[d0[a]]];
      const push = (t, from, mv, core) => { const m = t.indexOf(Math.min(...t)), r = [t[m], t[(m + 1) % 3], t[(m + 2) % 3]], k = (r[0] * P.n + r[1]) * P.n + r[2]; if (best.has(k)) return; best.add(k); nodes.push({ t: r, from, mv, core: core || from.core, d: from ? from.d + 1 : 0, cost: 8 + (from ? from.d + 1 : 0) * 2 }); };
      for (const g of G) for (const inv of [0, 1]) { const t = tri.map(i => g.dst[i]), core = turns.map(x => g.map[x]); push(inv ? [t[0], t[2], t[1]] : t, null, null, inv ? E.invert(core) : core); }
      for (let i = 0; i < nodes.length; i++) { const n = nodes[i]; if (n.d > 3) break; for (const m of setupMoves) push(n.t.map(x => m.src[x]), n, m.name); }
      // 회전 목록은 쓸 때만 만든다
      for (const n of nodes) Object.defineProperty(n, 'turns', { get() { const pre = []; for (let e = n; e.from; e = e.from) pre.push(e.mv); return E.simplify(P, [...pre, ...n.core, ...E.invert(pre)]); } });
      return nodes;
    };
    const at = f => P.stickers.map((s, i) => i).filter(i => f(P.stickers[i].pos.map(v => Math.abs(v)), P.pieces[P.stickers[i].piece].ids.length));
    const zero = p => p.filter(v => v < .1).length;
    const X = at((p, n) => n === 1 && zero(p) === 0), Tt = at((p, n) => n === 1 && zero(p) === 1), W = at((p, n) => n === 2 && zero(p) === 0);
    // 날개 하나는 스티커 둘. 교환자가 옮기는 쪽의 짝으로 대표를 정한다.
    const mate = i => P.pieces[P.stickers[i].piece].ids.find(j => j !== i);
    // 궤도마다 바탕 교환자 [R a R', b]를 찾는다
    const cen = [], wings = [], isC = new Set([...X, ...Tt]), isW = new Set(W), got = new Set(), R1 = P.turns.R, R3 = P.turns["R'"];
    for (const y of setupMoves) for (const z of setupMoves) {
      if (y.layer === 'R' || z.layer === 'R' || y.k !== 1 || z.k === 2) continue;
      const q = [R1, y, R3, z, R1, P.turns[E.inv(y.name)], R3, P.turns[E.inv(z.name)]], go = i => { for (const t of q) i = t.dst[i]; return i; }; let m = [];
      for (let i = 0; i < P.n && m.length <= 6; i++) if (go(i) !== i) m.push(i);
      const c = m.length === 3 && m.every(i => isC.has(i)), w = m.length === 6 && m.every(i => isW.has(i));
      if ((!c && !w) || got.has(m[0])) continue;
      const nodes = orbit(q.map(t => t.name), m[0]), all = nodes.flatMap(n => n.t); all.forEach(i => got.add(i)); if (w) all.forEach(i => got.add(mate(i)));
      (c ? cen : wings).push(nodes);
    }
    const slots = {};
    P.pieces.forEach(p => { if (p.ids.length === 2) { const k = p.c.map(v => Math.abs(v) > N / 2 - .6 ? Math.sign(v) : 0).join(); (slots[k] = slots[k] || []).push(p); } });
    const S = Object.values(slots).map(ps => { // 면별로 정렬한 스티커 묶음
      const n = P.stickers[ps[0].ids[0]].n, f = p => p.ids.find(i => E.near(P.stickers[i].n, n));
      return ps.sort((a, b) => a.c.reduce((s, v) => s + Math.abs(v), 0) - b.c.reduce((s, v) => s + Math.abs(v), 0)).map(p => [f(p), mate(f(p))]);
    });
    const pre = [[], ...outer.map(t => [t.name])];
    const flips = [], dup = new Set();
    for (const d3 of N > 5 ? [0, 1] : [0]) for (const g of G) for (const inv of [0, 1]) for (const p of pre) {
      let b = E.parse(ALG.pair).map(x => g.map[d3 ? x.replace(/^d/, '3D') : x]); if (inv) b = E.invert(b);
      const turns = E.simplify(P, [...p, ...b]), k = turns.join(); if (dup.has(k)) continue; dup.add(k);
      flips.push({ turns, cost: turns.length, src: toSrc(compose(P, turns)) });
    }
    const free = Object.values(P.turns).filter(t => !P.layers[t.layer].wide && !P.layers[t.layer].mid), seqs = free.map(a => ({ turns: [a.name], cost: 1, src: a.src }));
    for (const a of free) for (const b of free) if (a.layer !== b.layer) seqs.push({ turns: [a.name, b.name], cost: 2, src: toSrc(a.dst.map(x => b.dst[x])) });
    const three = [];
    for (const a of free) for (const b of free) if (a.layer !== b.layer && P.layers[a.layer].inner) three.push({ turns: [a.name, b.name, E.inv(a.name)], cost: 3, src: toSrc(a.dst.map(x => P.turns[E.inv(a.name)].dst[b.dst[x]])) });
    // 줄인 뒤 3x3 스티커 ↔ 큰 큐브 스티커
    const T = T3(), h = N / 2, map = T.stickers.map(s => {
      const pc = T.pieces[s.piece].c.map(Math.round); // 층 방향
      return P.stickers.findIndex(x => E.near(x.n, s.n) && P.pieces[x.piece].c.every((v, j) => pc[j] ? Math.sign(v) === pc[j] && Math.abs(v) > h - .6 : Math.abs(v) < .6));
    });
    return big[P.id] = { N, G, cen, wings, S, flips, seqs: [...seqs, ...three], C: [...X, ...Tt], map, mate, odd: N % 2 };
  }
  const sub = (s, src) => { const o = new Uint8Array(s.length); for (let i = 0; i < o.length; i++) o[i] = s[src[i]]; return o; };
  const cenScore = (P, B, s) => B.C.reduce((n, i) => n + (s[i] === P.home[i]), 0);

  const N2 = (P, v) => { const d = P.id[1] / 2 - .5 - Math.abs(v); return d < .1 ? 9 : Math.round(d); }; // 바깥에서 몇 번째 층인지
  function nextBig(P, s) { // s: 기준 방향으로 돌려 놓은 색 배열
    const B = tables(P), H = P.home, dir = i => P.pieces[P.stickers[i].piece].c;
    const sc = cenScore(P, B, s);
    if (sc < B.C.length) {
      let best = null; const see = (gain, m) => { if (gain > 0) { const v = gain / (m.cost + .5); if (!best || v > best.v) best = { v, turns: m.turns, foc: m.t }; } };
      for (const m of B.seqs) { let n = 0; for (const i of B.C) if (s[m.src[i]] === H[i]) n++; see(n - sc, m); }
      for (const orb of B.cen) for (const m of orb) {
        const [a, b, c] = m.t; // a→b→c→a
        see((s[a] === H[b]) + (s[b] === H[c]) + (s[c] === H[a]) - (s[a] === H[a]) - (s[b] === H[b]) - (s[c] === H[c]), m);
      }
      return { stage: 'center', turns: best.turns, focus: (best.foc || B.C.filter(i => s[i] !== H[i]).slice(0, 0)).map(dir), raw: true };
    }
    const okPair = (x, a, b) => x[a[0]] === x[b[0]] && x[a[1]] === x[b[1]];
    // 짝수 큐브는 가운데 짝부터, 그다음 바깥 날개를 가운데에 맞춘다
    const count = (x, m) => { let n = 0; for (const g of B.S) for (let k = 1; k < m; k++) if (okPair(x, g[0], g[k])) n++; return n; };
    const len = B.S[0].length;
    for (const m of B.odd || len === 2 ? [len] : [2, len]) {
      const e0 = count(s, m); if (e0 === 12 * (m - 1)) continue;
      const M = B.mate, cyc = v => { const y = s.slice(), [a, b, c] = v.t; y[b] = s[a]; y[M(b)] = s[M(a)]; y[c] = s[b]; y[M(c)] = s[M(b)]; y[a] = s[c]; y[M(a)] = s[M(c)]; return y; };
      let best = null;
      for (const v of B.flips) { const y = sub(s, v.src), g = count(y, m) - e0, q = g / v.cost; if (g > 0 && (!best || q > best.v) && B.C.every(i => y[i] === H[i])) best = { v: q, turns: v.turns, alg: 'pair' }; }
      if (!best || best.v < .2) for (const w of B.wings) for (const v of w) { const g = count(cyc(v), m) - e0, q = g / v.cost; if (g > 0 && (!best || q > best.v)) best = { v: q, turns: v.turns, foc: v.t, alg: 'cycle' }; }
      if (best) return { stage: 'pair', turns: best.turns, alg: best.alg, focus: (best.foc || []).map(dir), raw: true };
      // 날개 둘만 뒤바뀐 궤도: 한 엣지 안으로 모은 뒤 패리티 공식
      for (const w of B.wings) {
        const own = new Set(w.flatMap(v => v.t).flatMap(i => [i, M(i)])), bad = x => B.S.map(g => g.slice(1, m).filter(k => own.has(k[0]) && !okPair(x, g[0], k)));
        const now = bad(s), wrong = now.flat(); if (!wrong.length) continue;
        const one = now.find(g => g.length === 2);
        if (!one) { let pick = null; for (const v of w) if (!pick || v.cost < pick.cost) { const y = cyc(v), k = bad(y); if (count(y, m) === e0 && k.some(g => g.length === 2)) pick = v; } return { stage: 'pair', turns: pick.turns, alg: 'cycle', focus: pick.t.map(dir), raw: true }; }
        const g = B.G.find(g => E.near(E.norm(g.m([0, 1, 1])), E.norm(B.S[now.indexOf(one)][0].map(i => P.stickers[i].n).reduce((a, b) => a.map((v, j) => v + b[j]))))), deep = Math.min(...dir(one[0][0]).map(v => N2(P, v))) === 2;
        return { stage: 'ollpar', turns: E.parse(ALG.ollpar).map(t => g.map[deep ? t.replace(/^[rl]/, x => '3' + x.toUpperCase()) : t]), alg: deep ? 'ollpar3' : 'ollpar', focus: one.map(k => dir(k[0])), raw: true };
      }
    }
    const c = B.map.map(i => s[i]), r = next3(c, 'big');
    if (!r) return null;
    if (r.parity) {
      const f = r.focus[0], g = r.parity === 'ollpar' ? B.G.find(g => g.up && E.near(g.m([0, 1, 1]), f)) : B.G[0];
      return { stage: r.stage, turns: E.parse(P.id === 'c6' ? ALG[r.parity + '6'] : ALG[r.parity]).map(t => g.map[t]), alg: P.id === 'c6' ? r.parity + '6' : r.parity, focus: r.focus };
    }
    return r;
  }

  /* ---------- 바깥에서 쓰는 함수 ---------- */
  function frame(P, s) {
    const G = rotations(P);
    if (P.id === 'c3' || P.id === 'mirror' || P.id === 'c5' || P.id === 'c7') {
      const cs = P.stickers.map((x, i) => i).filter(i => P.stickers[i].pos.filter(v => Math.abs(v) < .1).length === 2);
      return G.find(g => cs.every(i => s[g.src[i]] === P.home[i]));
    }
    let best, bv = -1;
    const T = P.id === 'c4' || P.id === 'c6' ? tables(P).C : null, D = P.id === 'c2' ? P.pieces.filter(p => p.c[1] < 0) : null;
    const corner = P.pieces.filter(p => p.ids.length === 3);
    for (const g of G) {
      const c = sub(s, g.src);
      const v = T ? T.reduce((n, i) => n + (c[i] === P.home[i]), 0) + (g.id ? 2 : 0) : D.filter(p => p.ids.every(i => c[i] === P.home[i])).length + (g.up ? 1.5 : 0);
      if (v > bv) { bv = v; best = g; }
    }
    return best;
  }
  // 단계별 풀이 전체
  function staged(P, s0) {
    if (PW.has(P.id)) return PW.solve(P, s0);
    const g = frame(P, s0), back = g.inv, steps = []; let s = sub(s0, g.src);
    const T2 = P.id === 'c2' && T3(), m2 = T2 && T2.stickers.map(x => T2.pieces[x.piece].ids.length === 3 ? P.stickers.findIndex(y => E.near(y.n, x.n) && P.pieces[y.piece].c.every((v, i) => v * T2.pieces[x.piece].c[i] > 0)) : -1);
    for (let k = 0; k < 400; k++) {
      let r;
      if ('c4c5c6c7'.includes(P.id)) r = nextBig(P, s);
      else if (T2) r = next3(m2.map((i, j) => i < 0 ? T2.home[j] : s[i]), 'c2');
      else r = next3(s, 'c3');
      if (!r) break;
      s = E.run(P, s, r.turns);
      steps.push({ stage: r.stage, alg: r.alg || null, turns: r.turns.map(t => back.map[t]), focus: r.focus.map(d => back.m(d)), raw: !!r.raw });
    }
    if (!E.solved(P, s)) throw Error('풀이 실패 ' + P.id);
    // 이웃한 단계 사이의 겹치는 회전을 정리
    for (let i = 1; i < steps.length; i++) {
      const a = steps[i - 1].turns, b = steps[i].turns;
      while (a.length && b.length && P.turns[a[a.length - 1]].layer === P.turns[b[0]].layer && b.length > 1) {
        const m = E.simplify(P, [a[a.length - 1], b[0]]); b.shift(); a.pop(); if (m.length) { a.push(m[0]); break; }
      }
    }
    return steps.filter(x => x.turns.length);
  }
  const canStage = P => ['c2', 'c3', 'mirror', 'c4', 'c5', 'c6', 'c7'].includes(P.id) || PW.has(P.id);
  // hist: 섞은 뒤 지금까지의 회전, easy: 얕게 섞은 레벨이면 왔던 길도 후보로 쓴다
  function solve(P, s, hist, easy) {
    if (E.solved(P, s)) return [];
    const a = shortest(P, s);
    if (a && (!canStage(P) || a.length <= 6)) return [{ stage: 'short', alg: null, turns: a, focus: [] }];
    if (easy && hist) { const b = E.invert(E.simplify(P, E.simplify(P, hist))); if (b.length <= 16) return [{ stage: 'back', alg: null, turns: b, focus: [] }]; }
    return staged(P, s);
  }
  return { solve, stages: PW.stages, shortest, staged, rotations, canStage, ALG };
})(typeof Engine !== 'undefined' ? Engine : require('./engine.js'), typeof Piecewise !== 'undefined' ? Piecewise : require('./piecewise.js'));
if (typeof module !== 'undefined') module.exports = Solver;
