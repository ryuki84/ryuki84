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
  H0 = Math.max(1.6, rawH(W.spawn.x, W.spawn.y)); SEA = -H0; HGRID.clear(); PLATS = null; PLATQ.length = 0;
  const s = W.spawn, V = W.vreg, h = W.hreg, c = W.castle; W.zones = [{ x: s.x, y: s.y, r: 13, b: 14, t: 0 }, { x: s.x, y: s.y - 10, r: 11, b: 14, t: 0 }, { x0: h.x - 4, y0: V.y - 4, x1: V.x + 34, y1: V.y + 24, r: 0, b: 14, t: 0 }];
  if (c) { const t = Math.max(rawH(c.x, c.y), .9) - H0; W.zones.push({ x: c.x, y: c.y - 6, r: 16, b: 14, t }, { x: c.x, y: c.y + 4, r: 10, b: 14, t }); }
  for (const p of W.fixed) if (!p.capital && !p.castleTown) { const z = zoneOf(p); if (z) W.zones.push(z); }
}
/* 지은 집 밑은 평평하게: 붙어 있는 벽·바닥을 한 덩어리로 보고, 그 둘레 땅을 평균 높이로 다져요(저장하지 않고 늘 계산) */
let PLATS = null;
const PLATC = c => c === CELL.WALL || c === CELL.SWALL || c === CELL.FLOOR;
function plats() {
  if (PLATS) return PLATS; PLATS = []; const E = WORLD.ed, left = new Set(); for (const k in E) if (PLATC(E[k])) left.add(+k);
  for (const k0 of left) {
    const Q = [k0]; left.delete(k0); let ax = 1e9, ay = 1e9, bx = 0, by = 0, sum = 0;
    for (let i = 0; i < Q.length; i++) { const x = Q[i] % WN, y = Math.floor(Q[i] / WN); ax = Math.min(ax, x); ay = Math.min(ay, y); bx = Math.max(bx, x); by = Math.max(by, y); sum += rawH(x + .5, y + .5); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const q = Q[i] + dy * WN + dx; if (left.has(q)) { left.delete(q); Q.push(q); } } }
    PLATS.push({ x0: ax - .2, y0: ay - .2, x1: bx + 1.2, y1: by + 1.2, r: 0, b: 4, t: Math.max(sum / Q.length - H0, SEA + .5) });
  }
  return PLATS;
}
const PLATQ = [];
function platDirty(x, y) { if (HILL && WORLD && WORLD.zones) PLATQ.push([x, y]); }   // 바뀐 칸만 적어 두고, 다음에 땅을 쓸 때 한 번에 처리해요(프리셋은 100칸씩 바뀌어요)
function platFlush() {   // 벽·바닥이 바뀐 덩어리의 땅과 구역을 다시 만들어요
  const Q = PLATQ.splice(0), hit = q => Q.some(([x, y]) => x > q.x0 - 4 && x < q.x1 + 4 && y > q.y0 - 4 && y < q.y1 + 4), L = (PLATS || []).filter(hit); PLATS = null; L.push(...plats().filter(hit)); for (const [x, y] of Q) L.push({ x0: x, y0: y, x1: x + 1, y1: y + 1 });
  const K = new Set(); for (const q of L) for (let cy = Math.floor((q.y0 - 6) / CHK); cy <= Math.floor((q.y1 + 6) / CHK); cy++) for (let cx = Math.floor((q.x0 - 6) / CHK); cx <= Math.floor((q.x1 + 6) / CHK); cx++) K.add(cy * 100000 + cx);
  for (const k of K) { HGRID.delete(k); const ch = WORLD.chunks.get(k); if (ch) ch.dirty = true; }
}
function landZones(x0, y0, x1, y1) {
  const W = WORLD, m = 36, near = z => (z.x0 ?? z.x - z.r) - z.b < x1 && (z.x1 ?? z.x + z.r) + z.b > x0 && (z.y0 ?? z.y - z.r) - z.b < y1 && (z.y1 ?? z.y + z.r) + z.b > y0, L = W.zones.filter(near); for (const z of plats()) if (near(z)) L.push(z);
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
  if (PLATQ.length) platFlush(); const k = cy * 100000 + cx; let g = HGRID.get(k); if (g) return g; if (HGRID.size > 900) for (const kk of HGRID.keys()) { HGRID.delete(kk); if (HGRID.size < 600) break; }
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
  if (!hillOn() || scene !== "dun") { CAMY.up = 0; return; } const c = cam.position, P = player, px = P.x / T, pz = (P.y + 8) / T, hy = CAMY.y + .1; let need = c.y;
  for (const k of [1, .84, .68, .54, .4, .28, .18]) { const h = wy(px + (c.x - px) * k, pz + (c.z - pz) * k) + (k === 1 ? 1.1 : .5); if (h > hy + .35) need = Math.max(need, hy + (h - hy) / k); }
  const up = Math.min(need - c.y, 11), u = CAMY.up || 0; CAMY.up = Math.abs(up - u) > 12 ? up : u + (up - u) * Math.min(1, DT * (up > u ? 9 : 3)); c.y = Math.max(c.y + CAMY.up, wy(c.x, c.z) + .5);
}

/* ----- 먼 땅: 불러온 구역(48칸) 너머를 성긴 격자 한 장으로. 16칸 움직일 때마다 다시 만들어요 ----- */
const FARN = 60, FARS = 4;
let FARM_ = null;
function farLand() {
  if (!HILL || !WORLD || !WORLD.zones) return; const cx = Math.round(camT.x / 16) * 16, cz = Math.round(camT.z / 16) * 16, on = scene === "dun" && dun && dun.kind === "world"; if (FARM_) FARM_.visible = on; if (!on) return;
  if (FARM_ && FARM_.userData.cx === cx && FARM_.userData.cz === cz && FARM_.userData.w === WORLD) return;
  const N1 = FARN + 1, half = FARN * FARS / 2; if (!FARM_) { const g = new THREE.BufferGeometry(), I = []; for (const k of ["position", "normal", "color"]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(N1 * N1 * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(N1 * N1 * 2), 2)); for (let j = 0; j < FARN; j++) for (let i = 0; i < FARN; i++) { const a = j * N1 + i; I.push(a, a + N1, a + N1 + 1, a, a + N1 + 1, a + 1); } g.setIndex(I); FARM_ = new THREE.Mesh(g, wmats().top); FARM_.frustumCulled = false; S3.add(FARM_); }
  const g = FARM_.geometry, P = g.attributes.position, C_ = g.attributes.color, U = g.attributes.uv, c = new THREE.Color(), blue = new THREE.Color(0x4fb0d6), R = LITE() ? 30 : 46;
  for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) {
    const k = j * N1 + i, lx = i * FARS - half, lz = j * FARS - half, x = cx + lx, z = cz + lz, d = Math.max(Math.abs(lx), Math.abs(lz)); let h = rawH(x, z) - H0;
    for (const q of WORLD.zones) { const dd = q.x0 !== undefined ? Math.hypot(Math.max(q.x0 - x, 0, x - q.x1), Math.max(q.y0 - z, 0, z - q.y1)) : Math.hypot(x - q.x, z - q.y) - q.r; if (dd < q.b) h += (q.t - h) * (1 - smooth01(0, q.b, dd)); }
    const wet = h < SEA; if (wet) c.copy(blue); else { const b = bioBase(x, z); c.copy(czGround(b === 17 ? 7 : b, x, z) || CZS.sand); if (b === 7) c.lerp(CZS.rock, .7); c.lerp(CZS.snow, smooth01(11.5, 15, h)); }
    P.setXYZ(k, lx, Math.max(h, SEA) - (d < R - 14 ? 9 : d < R + 6 ? 1.6 : .35), lz); C_.setXYZ(k, c.r, c.g, c.b); U.setXY(k, lx * .5, lz * .5);
  }
  for (const a of [P, C_, U]) a.needsUpdate = true; g.computeVertexNormals(); FARM_.position.set(cx, 0, cz); Object.assign(FARM_.userData, { cx, cz, w: WORLD });
}
/* 높은 곳은 안개를 덜 받아서, 먼 산이 안개 위로 희미하게 솟아 보여요 */
if (HILL) { const K = THREE.ShaderChunk, sub = (k, a, b) => { if (K[k].includes(a)) K[k] = K[k].replace(a, b); else console.warn("안개 조각을 못 찾음:", k); };
  sub("fog_pars_vertex", "varying float vFogDepth;", "varying float vFogDepth; varying float vFogY;"); sub("fog_vertex", "vFogDepth = - mvPosition.z;", "vFogDepth = - mvPosition.z; vFogY = cameraPosition.y + dot(viewMatrix[1].xyz, mvPosition.xyz);");
  sub("fog_pars_fragment", "varying float vFogDepth;", "varying float vFogDepth; varying float vFogY;"); sub("fog_fragment", "gl_FragColor.rgb = mix(", "fogFactor = min(fogFactor, 1.0 - .42 * smoothstep(4.0, 13.0, vFogY)); gl_FragColor.rgb = mix("); }
