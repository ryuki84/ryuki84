/* ===== 땅 높이: 언덕 · 산 · 곡선 해안 ("떠돌이 섬"과 합치기, 2026-12-23) =====
   바이옴을 나누던 고도 값(landE)을 실제 높이로 바꿔요. 게임 판정(충돌·채집·건설)은 예전처럼 칸 단위 평면이고,
   높이는 그리기·점프·활공에만 써요. 시작 마을을 높이 0으로 맞춰서 마을·집 장면은 그대로 둬도 돼요.
   - gy(x, z): 월드 칸 좌표의 땅 높이 / wy(x, z): 지금 장면 좌표에서 서 있을 높이(물에서는 수면)
   - 마을·유적·미궁 같은 장소 둘레는 평평하게 다져요(landZones) */
const HILL = COZY, HS = 2, HN = CHK * HS + 3, HGRID = new Map();   // 한 칸을 2로 쪼갠 격자, 구역마다 바깥 한 줄씩 더(법선용)
let H0 = 0, SEA = -2;
const smooth01 = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
function rawH(x, y) {   // 해수면 0 기준
  const e = landE(x, y); if (e < .3) return Math.max(-2.4, (e - .3) * 15);
  const m = Math.max(0, e - .7), roll = (fbm(x / 26, y / 26, WSEED + 41, 2) - .5) * 4.6 * smooth01(.34, .5, e);
  const h = Math.min(.35, (e - .3) * 10) + Math.max(0, e - .335) * 6 + smooth01(.33, .42, e) * .9 + roll, q = h - 1.15, fl = 1.15 + (q + Math.sqrt(q * q + .3)) / 2;   // 물에서 먼 땅은 움푹해도 모래밭이 되지 않게 아래를 받쳐요
  return h + (fl - h) * smooth01(.345, .4, e) + m * m / (m + .06) * 46;
}
const ZR = { town: [13, 12], maze: [25, 10], cave: [4, 6], camp: [6.5, 6], ruin: [8, 7], shrine: [2.5, 5], lair: [9, 7], demon: [27, 14] };
const zoneOf = p => { if (p.zone !== undefined) return p.zone; const r = ZR[p.type]; return (p.zone = !r || p.town ? null : { x: p.x, y: p.y, r: r[0], b: r[1], t: Math.max(rawH(p.x, p.y), .7) - H0 }); };
function landInit(W) {   // genWorld 끝에서: 시작 마을 높이를 0으로
  H0 = Math.max(1.6, rawH(W.spawn.x, W.spawn.y)); SEA = -H0; HGRID.clear();
  const s = W.spawn, V = W.vreg, h = W.hreg, c = W.castle; W.zones = [{ x: s.x, y: s.y, r: 13, b: 14, t: 0 }, { x: s.x, y: s.y - 10, r: 11, b: 14, t: 0 }, { x0: h.x - 4, y0: V.y - 4, x1: V.x + 34, y1: V.y + 24, r: 0, b: 14, t: 0 }];
  if (c) { const t = Math.max(rawH(c.x, c.y), .9) - H0; W.zones.push({ x: c.x, y: c.y - 6, r: 16, b: 14, t }, { x: c.x, y: c.y + 4, r: 10, b: 14, t }); }
  for (const p of W.fixed) if (!p.capital && !p.castleTown) { const z = zoneOf(p); if (z) W.zones.push(z); }
}
function landZones(x0, y0, x1, y1) {
  const W = WORLD, m = 36, near = z => (z.x0 ?? z.x - z.r) - z.b < x1 && (z.x1 ?? z.x + z.r) + z.b > x0 && (z.y0 ?? z.y - z.r) - z.b < y1 && (z.y1 ?? z.y + z.r) + z.b > y0, L = W.zones.filter(near);
  for (let ry = Math.floor((y0 - m) / REG); ry <= Math.floor((y1 + m) / REG); ry++) for (let rx = Math.floor((x0 - m) / REG); rx <= Math.floor((x1 + m) / REG); rx++) for (const p of regionPlan(W, rx, ry).pois) { const z = zoneOf(p); if (z && near(z)) L.push(z); }
  return L;
}
function hPoint(x, y, Z) {
  let h = rawH(x, y) - H0, wm = 0, ws = 0, ts = 0;
  for (const z of Z) { const d = z.x0 !== undefined ? Math.hypot(Math.max(z.x0 - x, 0, x - z.x1), Math.max(z.y0 - y, 0, y - z.y1)) : Math.hypot(x - z.x, y - z.y) - z.r, w = 1 - smooth01(0, z.b, d); if (w > 0) { wm = Math.max(wm, w); ws += w; ts += w * z.t; } }
  if (wm > 0) h += (ts / ws - h) * wm * smooth01(SEA - .4, SEA + .3, h);
  if (h < SEA + .3) for (const [a, b] of [[-.01, -.01], [.01, -.01], [-.01, .01], [.01, .01]]) if (wb(Math.floor(x + a), Math.floor(y + b)) !== 0) return Math.max(h, SEA + .1);   // 땅 칸은 물에 잠기지 않게(바다를 건너는 길은 둑길)
  return h;
}
function hGrid(cx, cy) {
  const k = cy * 100000 + cx; let g = HGRID.get(k); if (g) return g; if (HGRID.size > 900) for (const kk of HGRID.keys()) { HGRID.delete(kk); if (HGRID.size < 600) break; }
  const x0 = cx * CHK, y0 = cy * CHK, Z = landZones(x0 - 2, y0 - 2, x0 + CHK + 2, y0 + CHK + 2); g = new Float32Array(HN * HN);
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) g[j * HN + i] = hPoint(x0 + (i - 1) / HS, y0 + (j - 1) / HS, Z);
  HGRID.set(k, g); return g;
}
function gy(x, z) {   // 그려진 삼각형 위의 높이와 똑같이
  if (!HILL || !WORLD || !WORLD.zones) return 0; const cx = Math.floor(x / CHK), cy = Math.floor(z / CHK), g = hGrid(cx, cy), u = (x - cx * CHK) * HS, v = (z - cy * CHK) * HS, i = Math.floor(u), j = Math.floor(v), f = u - i, k = v - j, o = (j + 1) * HN + i + 1;
  const a = g[o], b = g[o + 1], c = g[o + HN], d = g[o + HN + 1]; return f >= k ? a + f * (b - a) + k * (d - b) : a + k * (c - a) + f * (d - c);
}
const hillOn = () => HILL && WORLD && ((scene === "dun" && dun && dun.kind === "world") || (scene === "home" && SEAM()));
const wy = (x, z) => hillOn() ? Math.max(SEA, gy(x + ORIGIN[0], z + ORIGIN[1])) : 0;

/* ----- 장면 전체를 땅에 얹기: 그리는 쪽은 예전처럼 y = 0에 놓고, 렌더 직전에 한 번에 올려요 ----- */
function liftO(o, P, px, pz) {
  const u = o.userData, base = u.ly !== undefined && o.position.y === u.ly ? u.lb : o.position.y;   // 이번 프레임에 새로 놓였으면 그 값이 기준
  o.position.y = base + wy(o.position.x, o.position.z) + (P.air > 0 && o.position.x === px && o.position.z === pz ? P.air : 0); u.ly = o.position.y; u.lb = base;
}
const CAMY = { y: 0, on: false };
function liftAll() {
  const P = player, px = P.x / T, pz = (P.y + 8) / T, on = hillOn(), a = P.air || 0, y = on ? wy(px, pz) + Math.min(a, 1.6) * .45 + Math.max(0, a - 1.6) : 0;   // 제자리 점프에는 화면이 덜 출렁이게
  if (!on || !CAMY.on || Math.abs(CAMY.y - y) > 8) CAMY.y = y; else CAMY.y += (y - CAMY.y) * Math.min(1, DT * 7); CAMY.on = on; camT.y = CAMY.y;
  if (scene === "dun" && (on || P.air > 0)) for (const o of G.dyn.children) liftO(o, P, px, pz);
}
// 카메라가 언덕 속으로 들어가거나 언덕에 가리지 않게
function camClear() {
  if (!hillOn() || scene !== "dun") return; const c = cam.position, P = player, px = P.x / T, pz = (P.y + 8) / T, hy = CAMY.y + 1.3; let need = c.y;
  for (const k of [1, .8, .6, .4]) { const h = wy(px + (c.x - px) * k, pz + (c.z - pz) * k) + (k === 1 ? .9 : .5); need = Math.max(need, hy + (h - hy) / k); }
  c.y = Math.min(need, c.y + 9);
}
