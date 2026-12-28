/* 조각별 해법기: 이미 맞춘 조각을 건드리지 않는 수순만 골라 한 조각씩 제자리에 넣는다.
 * 메가밍크스, 팔면체, 헬리콥터처럼 층별 풀이가 없는 퍼즐에 쓴다. */
const Piecewise = (E => {
  const LIB = {}, PLAN = {};
  const nst = p => p.ids.length;
  // 퍼즐별 순서. 각 단계는 조각을 고르는 함수다.
  const byY = (n, lo, hi) => p => nst(p) === n && p.c[1] > lo && p.c[1] < hi;
  const STAGES = {
    mega: [['mgStar', byY(2, -9, -1.2)], ['mgLow', byY(2, -1.2, -.4)], ['mgMid', byY(2, -.4, .4)], ['mgUp', byY(2, .4, 1.2)], ['mgTop', byY(2, 1.2, 9)], ['mgCorner', p => nst(p) === 3]],
    kilo: [['klBase', byY(3, -9, -1)], ['klLow', byY(3, -1, 0)], ['klHigh', byY(3, 0, 1)], ['klTop', byY(3, 1, 9)]],
    octa: [['ocCorner', p => nst(p) === 4], ['ocEdge', p => nst(p) === 2], ['ocCenter', p => nst(p) === 1]],
    dino: [['dnLow', p => p.c[1] < -.3], ['dnMid', p => Math.abs(p.c[1]) < .3], ['dnTop', p => p.c[1] > .3]],
    heli: [['hlCorner', p => nst(p) === 3], ['hlCenter', p => nst(p) === 1]],
    ultimate: [['ulCorner', p => nst(p) === 3], ['ulCenter', p => nst(p) === 4]],
    mpyra: [['mpCenter', p => nst(p) === 1], ['mpCore', p => nst(p) === 3 && !p.tip], ['mpMid', p => nst(p) === 2 && p.mid], ['mpWing', p => nst(p) === 2 && !p.mid], ['mpTip', p => p.tip]]
  };
  const has = id => id in STAGES;

  function library(P) {
    if (LIB[P.id]) return LIB[P.id];
    const T = Object.values(P.turns), n = P.n, seen = new Set(), list = [], W = P.stickers.map((_, i) => i * 7919 % 65521 + 1);
    const mul = (a, b) => { const o = new Uint16Array(n); for (let i = 0; i < n; i++) o[i] = b[a[i]]; return o; };
    const add = (dst, cost, make) => {
      let h1 = 0, h2 = 0, sup = 0; for (let i = 0; i < n; i++) { const d = dst[i]; h1 = Math.imul(h1, 31) + d | 0; h2 = (h2 + Math.imul(W[i], d * d + 7)) | 0; if (d !== i) sup++; }
      const k = (h1 >>> 0) * 1048576 + (h2 & 1048575); if (!sup || seen.has(k)) return null; seen.add(k);
      const g = { dst, cost, make, sup }; list.push(g); return g;
    };
    const c1 = T.map(t => add(t.dst, 1, () => [t.name])).filter(Boolean), I = t => P.turns[E.inv(t.name)];
    const touch = (a, b) => { for (let i = 0; i < n; i++) if (a.dst[i] !== i && b.dst[i] !== i) return true; return false; };
    const near = T.map(a => T.filter(b => b.layer !== a.layer && touch(a, b))), tri = [];
    // A B A'
    T.forEach((a, i) => near[i].forEach(b => { const d = mul(mul(a.dst, b.dst), I(a).dst), m = () => [a.name, b.name, E.inv(a.name)]; add(d, 3, m); tri.push({ a, b, d, inv: mul(mul(a.dst, I(b).dst), I(a).dst) }); }));
    const com = [], pure = [], lim = { mega: 9, kilo: 9, octa: 12, dino: 6, heli: 12, ultimate: 14, mpyra: 9 }[P.id];
    const wrap = (g, t) => add(mul(mul(t.dst, g.dst), I(t).dst), g.cost + 2, () => [t.name, ...g.make(), E.inv(t.name)]);
    const big = P.id === 'mega' || P.id === 'kilo', unit = t => t.k === 1 || t.k === P.layers[t.layer].order - 1;
    // [A, B]와 그것을 한 번 감싼 것
    T.forEach((a, i) => near[i].forEach(b => { if (big && !(unit(a) && unit(b))) return; const g = add(mul(mul(mul(a.dst, b.dst), I(a).dst), I(b).dst), 4, () => [a.name, b.name, E.inv(a.name), E.inv(b.name)]); if (g) com.push(g); }));
    for (const g of com) for (const t of T) wrap(g, t);
    // [X, Y]: 조각 몇 개만 바꾸는 수순. X는 A B A', Y는 한 번 회전(작은 퍼즐은 A B A'까지)
    const one = T.map(t => ({ d: t.dst, inv: I(t).dst, m: () => [t.name], c: 1 })), X = tri.map(x => ({ d: x.d, inv: x.inv, m: () => [x.a.name, x.b.name, E.inv(x.a.name)], c: 3 }));
    if (!big) for (const x of X) for (const y of [...one, ...X]) {
      let sup = 0; for (let i = 0; i < n && sup <= lim; i++) if (y.inv[x.inv[y.d[x.d[i]]]] !== i) sup++; // 바뀌는 스티커가 적은 것만
      if (!sup || sup > lim) continue;
      const g = add(mul(mul(mul(x.d, y.d), x.inv), y.inv), 2 * (x.c + y.c), () => { const a = x.m(), b = y.m(); return [...a, ...b, ...E.invert(a), ...E.invert(b)]; }); if (g) pure.push(g);
    }
    for (const g of com) if (g.sup <= lim) pure.push(g);
    // (A B)를 되풀이한 수순: 코너가 제자리로 돌아올 때 센터의 홀짝이 바뀐다
    if (!big) T.forEach((a, i) => near[i].forEach(b => { const ab = mul(a.dst, b.dst); let d = ab; for (let k = 2; k < 6; k++) { d = mul(d, ab); const g = add(d, 2 * k, () => Array.from({ length: 2 * k }, (_, j) => j % 2 ? b.name : a.name)); if (g && g.sup <= lim * 1.5) pure.push(g); } }));
    if (!big) for (const t of T) { let l = [list.find(g => g.cost === 1 && g.dst === t.dst)]; for (let d = 0; d < 3; d++) l = l.flatMap(g => T.map(u => wrap(g, u)).filter(Boolean)); }
    let layer = big ? [] : pure; const cap = 25000;
    for (let d = 0; d < 3 && list.length < cap; d++) { const nx = []; for (const g of layer) { if (list.length > cap) break; for (const t of T) { const h = wrap(g, t); if (h) nx.push(h); } } layer = nx; }
    list.sort((a, b) => a.cost - b.cost);
    for (const g of list) { g.src = new Uint16Array(n); g.dst.forEach((d, i) => { g.src[d] = i; }); }
    return LIB[P.id] = list;
  }
  /* 코너 셋을 도는 수순 전부. 바탕 교환자 하나를 준비 회전으로 감싸 모든 자리와 방향을 얻는다. */
  const CYC = {};
  function cycles(P) {
    if (CYC[P.id]) return CYC[P.id];
    const T = Object.values(P.turns), n = P.n, inv = t => P.turns[E.inv(t.name)];
    let base = null;
    const go = (seq, i) => seq.reduce((x, t) => t.dst[x], i);
    search: for (const a of T.filter(t => t.layer === 'R')) for (const b of T) for (const c of T) {
      if (b.layer === 'R' || c.layer === 'R' || b.k !== 1 || (c.k !== 1 && c.k !== 4)) continue;
      const q = [a, b, inv(a), c, a, inv(b), inv(a), inv(c)]; let m = 0, f = -1; for (let i = 0; i < n && m <= 9; i++) if (go(q, i) !== i) { m++; f = i; }
      if (m === 9) { const g = go(q, f), h = go(q, g); if (new Set([f, g, h].map(i => P.stickers[i].piece)).size === 3 && go(q, h) === f) { base = { q: q.map(t => t.name), t: [f, g, h] }; break search; } }
    }
    // 스티커 순환을 같은 뜻의 대표 하나로: 가장 작은 조각이 첫 스티커를 보이게
    const spin = {}; { // 코너마다 스티커 순서를 회전 방향으로 통일
      const cw = p => { const o = p.ids.slice(), c = E.norm(p.c), e = E.cross(c, Math.abs(c[1]) > .9 ? [1, 0, 0] : [0, 1, 0]), f = E.cross(c, e), g = i => Math.atan2(E.dot(P.stickers[i].pos, f), E.dot(P.stickers[i].pos, e)); return o.sort((a, b) => g(a) - g(b)); };
      P.pieces.forEach(p => { if (nst(p) === 3) { const o = cw(p); o.forEach((i, k) => { spin[i] = [o[(k + 1) % 3], o[(k + 2) % 3], k]; }); } });
    }
    const canon = t => { let m = 0; for (let k = 1; k < 3; k++) if (P.stickers[t[k]].piece < P.stickers[t[m]].piece) m = k; let u = [t[m], t[(m + 1) % 3], t[(m + 2) % 3]]; while (spin[u[0]][2]) u = u.map(i => spin[i][0]); return u; };
    const code = t => t[0] * n * n + t[1] * n + t[2], map = new Map(), nodes = [];
    const add = (t, from, mv, inverse) => { const u = canon(t), k = code(u); if (!map.has(k)) { const v = { t: u, from, mv, inverse, cost: from ? from.cost + 2 : 8 }; map.set(k, v); nodes.push(v); } };
    add(base.t, null, null, false); add([base.t[0], base.t[2], base.t[1]], null, null, true);
    for (let i = 0; i < nodes.length; i++) for (const m of T) { const d = m.src; add(nodes[i].t.map(x => d[x]), nodes[i], m.name); }
    const make = v => { const pre = []; let e = v; for (; e.from; e = e.from) pre.push(e.mv); return [...pre, ...(e.inverse ? E.invert(base.q) : base.q), ...E.invert(pre)]; };
    return CYC[P.id] = { nodes, find: t => map.get(code(canon(t))), make, next: i => spin[i][0], base: base.q };
  }
  function byCycles(P, s, st) {
    const C = cycles(P), { names, of } = plan(P), H = P.home, steps = [], free = P.pieces.map((p, i) => nst(p) === 3 && of[i] >= st), slot = {};
    P.pieces.forEach((p, i) => { if (nst(p) === 3) slot[p.ids.map(j => H[j]).sort().join()] = i; });
    const mine = P.pieces.map((_, i) => i).filter(i => of[i] === st), only = of.filter(x => x >= st).length === mine.length;
    for (let guard = 0; guard < 40; guard++) {
      const loc = new Int16Array(P.n); // 지금 그 자리에 있는 스티커가 가야 할 곳
      P.pieces.forEach(p => { if (nst(p) === 3) { const h = P.pieces[slot[p.ids.map(j => s[j]).sort().join()]]; p.ids.forEach(j => { loc[j] = h.ids.find(i => H[i] === s[j]); }); } });
      const pc = i => P.stickers[i].piece, val = i => of[pc(i)] === st ? 1 : 0;
      if (mine.every(p => P.pieces[p].ids.every(i => loc[i] === i))) return steps;
      let best = null;
      const score = (l, v) => { const [a, b, c] = v.t; return (l(a) === b) * val(b) + (l(b) === c) * val(c) + (l(c) === a) * val(a) - (l(a) === a) * val(a) - (l(b) === b) * val(b) - (l(c) === c) * val(c); };
      const L = i => loc[i];
      for (const v of C.nodes) { if (!only && v.t.some(i => !free[pc(i)])) continue; const g = score(L, v); if (g > 0 && (!best || g / v.cost > best.r)) best = { r: g / v.cost, vs: [v] }; }
      if (!best) for (const v of C.nodes) { // 제자리에서 돌아간 코너만 남으면 두 번에 나눠 고친다
        if (v.t.some(i => !free[pc(i)]) || best && 1 / v.cost < best.r) continue;
        const g1 = score(L, v), [a, b, c] = v.t, P3 = [a, b, c].map(i => P.pieces[pc(i)].ids);
        const to = {}; P3.forEach((ids, k) => { const from = v.t[k], dst = v.t[(k + 1) % 3]; for (let j = 0, x = from, y = dst; j < 3; j++, x = C.next(x), y = C.next(y)) to[y] = loc[x]; });
        const M = i => i in to ? to[i] : loc[i], x = M(a), y = M(x); if (x === a || y === a || M(y) !== a || new Set([pc(a), pc(x), pc(y)]).size < 3) continue;
        const w = C.find([a, x, y]); if (!w) continue; const g = g1 + score(M, w), rr = g / (v.cost + w.cost); if (g > 0 && (!best || rr > best.r)) best = { r: rr, vs: [v, w] };
      }
      if (!best) return null;
      const turns = E.simplify(P, E.simplify(P, best.vs.flatMap(C.make)));
      steps.push({ stage: names[st], alg: 'cyc3', turns, focus: best.vs[0].t.map(i => P.pieces[pc(i)].c), raw: true }); s = E.run(P, s, turns);
    }
    return null;
  }
  function plan(P) {
    if (PLAN[P.id]) return PLAN[P.id];
    if (P.id === 'mpyra') P.pieces.forEach(p => { p.tip = 'ulrb'.split('').some(k => P.inLayer(k, p.c)); });
    if (P.id === 'mpyra') { const m = Math.min(...P.pieces.filter(p => nst(p) === 2).map(p => Math.hypot(...p.c))); P.pieces.forEach(p => { p.mid = nst(p) === 2 && Math.hypot(...p.c) < m + .05; }); }
    const names = STAGES[P.id].map(s => s[0]), of = P.pieces.map(p => STAGES[P.id].findIndex(s => s[1](p)));
    const kind = P.pieces.map(p => p.ids.map(i => P.home[i]).sort().join());
    // 조각 안에서 색이 하나뿐인 스티커를 대표로 삼는다
    const rep = P.pieces.map(p => p.ids.find(i => p.ids.filter(j => P.home[j] === P.home[i]).length === 1) ?? p.ids[0]);
    return PLAN[P.id] = { names, of, kind, rep };
  }
  // 수순 두 개를 이어 단계를 끝낸다. 마지막 두 조각이 제자리에서 돌아가 있을 때 쓴다.
  function pair(P, lib, s, ids, st) {
    const M = lib.ends = lib.ends || {}, H = P.home, hash = f => { let a = 0, b = 0; for (const i of ids) { const c = f(i); a = Math.imul(a, 31) + c | 0; b = Math.imul(b, 131) + c + 1 | 0; } return (a >>> 0) * 1048576 + (b & 1048575); };
    if (!M[st]) { M[st] = new Map(); for (const g of lib) { const k = hash(i => H[g.dst[i]]); if (!M[st].has(k)) M[st].set(k, g); } }
    let best = null;
    for (const g of lib) { if (best && g.cost >= best.c) break; const h = M[st].get(hash(i => s[g.src[i]])); if (h && (!best || g.cost + h.cost < best.c)) best = { c: g.cost + h.cost, g, h }; }
    return best && [...best.g.make(), ...best.h.make()];
  }
  function solve(P, s0) {
    const steps = [], lib = library(P), { names, of } = plan(P); let s = s0;
    for (let st = 0; st < names.length; st++) {
      const big = P.id === 'mega' || P.id === 'kilo';
      let r = names[st] === 'mgCorner' ? null : stage(P, s, st);
      if (!r && big && nst(P.pieces[of.indexOf(st)]) === 3) r = byCycles(P, s, st);
      if (!r) { // 막히면 앞 단계를 지키는 수순으로 한 번 흩뜨리고 다시 푼다
        const prev = P.pieces.flatMap((p, i) => of[i] >= 0 && of[i] < st ? p.ids : []), mine = P.pieces.flatMap((p, i) => of[i] === st ? p.ids : []); let tries = 0;
        const wrong = P.pieces.map((p, i) => i).filter(i => of[i] === st && P.pieces[i].ids.some(j => s[j] !== P.home[j])).flatMap(i => P.pieces[i].ids), few = wrong.length <= 9;
        for (const g of lib) {
          if (prev.some(i => s[g.src[i]] !== P.home[i]) || mine.every(i => g.src[i] === i) || (few && wrong.some(i => g.src[i] === i))) continue;
          const turns = g.make(), t = stage(P, E.run(P, s, turns), st);
          if (t && (!r || cost(t) + g.cost < cost(r))) r = [{ stage: names[st], alg: null, turns, focus: [], raw: true }, ...t];
          if (++tries > 300 || (r && tries > 8)) break;
        }
      }
      if (!r) throw Error(`${P.id} ${names[st]} 막힘`);
      for (const x of r) { s = E.run(P, s, x.turns); steps.push(x); }
    }
    if (!E.solved(P, s)) throw Error('풀이 실패 ' + P.id);
    return steps;
  }
  const cost = r => r.reduce((n, x) => n + x.turns.length, 0);
  function stage(P, s, st) {
    const lib = library(P), { names, of, kind, rep } = plan(P), H = P.home, n = P.n, steps = [];
    const okPiece = (x, p) => P.pieces[p].ids.every(i => x[i] === H[i]);
    {
      const mine = P.pieces.map((_, i) => i).filter(i => of[i] === st), before = P.pieces.map((_, i) => i).filter(i => of[i] >= 0 && of[i] < st);
      for (let guard = 0; ; guard++) {
        const todo = mine.filter(p => !okPiece(s, p)); if (!todo.length) break; if (guard > 60) return null;
        const fixed = [...before, ...mine.filter(p => okPiece(s, p))].flatMap(p => P.pieces[p].ids), isF = new Uint8Array(n); fixed.forEach(i => { isF[i] = 1; });
        // 맞춘 자리의 색이 그대로인 수순만 쓴다
        const cost = new Map(), type = nst(P.pieces[todo[0]]), pos = P.pieces.flatMap(p => nst(p) === type ? p.ids : []).filter(i => !isF[i]);
        for (const g of lib) {
          let ok = true; for (const i of fixed) { const d = g.dst[i]; if (!isF[d] || H[d] !== H[i]) { ok = false; break; } }
          if (!ok) continue;
          for (const i of pos) { const j = g.dst[i]; if (j === i) continue; const k = i * 1024 + j; if (!cost.has(k)) cost.set(k, g); }
        }
        const to = {}; for (const [k, g] of cost) { const j = k % 1024; (to[j] = to[j] || []).push([(k - j) / 1024, g]); }
        const kinds = P.pieces.map(p => p.ids.map(i => s[i]).sort().join()); let best = null;
        for (const p of todo) { // 목표 자리에서 거꾸로 가는 다익스트라
          const goal = rep[p], src = new Set(P.pieces.flatMap((q, i) => kinds[i] === kind[p] && !isF[q.ids[0]] ? q.ids.filter(j => s[j] === H[goal]) : []));
          const D = new Int16Array(n).fill(999), nxt = {}, q = [[goal]]; D[goal] = 0;
          find: for (let c = 0; c < q.length && !(best && c >= best.c); c++) for (const u of q[c] || []) {
            if (D[u] !== c) continue;
            if (src.has(u)) { best = { c, u, nxt, goal, p }; break find; }
            for (const [a, g] of to[u] || []) { const e = c + g.cost; if (e < D[a]) { D[a] = e; nxt[a] = [u, g]; (q[e] = q[e] || []).push(a); } }
          }
        }
        let turns = null, foc = null;
        if (best) { turns = []; let u = best.u; foc = P.pieces[P.stickers[u].piece].c; while (u !== best.goal) { const [v, g] = best.nxt[u]; turns.push(...g.make()); u = v; } }
        else { // 같은 색 조각을 빌려 쓰는 경우: 맞은 색을 유지하며 맞은 조각 수가 늘어나는 수순
          const need = [...before, ...mine], ids = need.flatMap(p => P.pieces[p].ids), good = mine.length - todo.length; let top = 0;
          const prev = before.flatMap(p => P.pieces[p].ids);
          for (const g of lib) {
            const v = g.src;
            if (prev.some(i => s[v[i]] !== H[i])) continue;
            let c = 0; for (const p of mine) if (P.pieces[p].ids.every(i => s[v[i]] === H[i])) c++;
            const gain = (c - good) / g.cost; if (gain > top) { top = gain; turns = g.make(); }
          }
          if (!turns || todo.length <= 3) { const two = pair(P, lib, s, ids, st); if (two) turns = two; }
          if (!turns) return null;
          foc = P.pieces[todo[0]].c;
        }
        turns = E.simplify(P, E.simplify(P, turns)); s = E.run(P, s, turns);
        steps.push({ stage: names[st], alg: null, turns, focus: [foc], raw: true });
      }
    }
    return steps;
  }
  return { has, solve, library, cycles, stages: id => STAGES[id].map(s => s[0]) };
})(typeof Engine !== 'undefined' ? Engine : require('./engine.js'));
if (typeof module !== 'undefined') module.exports = Piecewise;
