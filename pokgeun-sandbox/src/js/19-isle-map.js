/* ===== 포근 섬: 손으로 설계한 지도 (2026-12-23 사용자: "조잡하고 자유맵이라 다듬을 게 많다" → "마을과 숲 입구부터") =====
   끝없는 무작위 땅 대신 섬 하나예요. 좌표는 모두 광장 분수(0, 0) 기준 칸이고 x는 동쪽, y는 남쪽으로 커져요.
   - 해안선·물길·길·언덕·숲 범위를 여기서 정하고, 시작할 때 한 번 격자에 칠해 둬요(ISL).
   - 다섯 구역: 마을(가운데) · 속삭임 숲과 유적(서북) · 달호수(서) · 바람산(동북) · 남쪽 해변
   - 마을과 숲 입구는 끝까지 꾸몄고, 나머지 구역은 땅·길·나무 무리만 잡아 둔 상태예요.
   다른 파일은 rawH(높이) · bioBase(구역 색) · cellBase(나무·바위) · ISL.items(꾸밈)만 써요. */
const ISN = 256, ISH = 128, HB = 1.6, WLV = -.45;   // 섬 격자 크기 · 마을 땅의 해발 · 안쪽 물(개울·연못·호수) 높이
const TREES = ["oak", "pine", "birch", "maple", "cherry", "poplar", "willow", "palm"], TR_ = n => TREES.indexOf(n);
const ISL = { ready: false, bio: new Uint8Array(ISN * ISN), cell: new Uint8Array(ISN * ISN), ub: new Uint8Array(ISN * ISN), sp: new Uint8Array(ISN * ISN), fp: new Uint8Array(ISN * ISN), SD: new Float32Array((ISN + 1) ** 2), WD: new Float32Array((ISN * 2 + 1) ** 2), PD: new Float32Array((ISN * 2 + 1) ** 2), RH: new Float32Array((ISN * 2 + 1) ** 2), cutOn: false, items: new Map(), decks: [] };

/* ----- 설계도 ----- */
const IC = [8, -8], COAST = [96, 91, 85, 80, 84, 83, 88, 95, 100, 98, 97, 90, 87, 91, 100, 101];   // 섬 가운데에서 본 해안까지 거리(동쪽부터 22.5도씩 시계 방향)
const STREAM = [[25, -29], [19, -26], [11, -21.5], [2, -20.4], [-8.5, -19.5], [-20, -18.6], [-31, -14.5], [-39, -6], [-46, 3], [-52, 9]];
const WATERS = [{ x: -62, y: 14, rx: 17, ry: 12 }, { x: -51, y: 19, rx: 8, ry: 6 }, { x: 8.5, y: 22.5, rx: 5.5, ry: 3.6 }, { x: -28.6, y: -47.4, rx: 4.2, ry: 3.1 }];   // 달호수(둥근 두 덩이) · 마을 연못 · 숲속 샘
const ISLETS = [{ x: -62.4, y: 14, r: 5 }];   // 호수 안의 섬(달섬)
const ROADS = [   // p: 지나는 점, w: 반 너비, s: 돌이 깔린 길
  { p: [[-3, -4], [-6, -8], [-8.3, -13], [-8.5, -17], [-8.5, -22.5], [-10, -26], [-14.5, -29.5], [-20.5, -31], [-27, -29.8], [-33, -30.4], [-39.5, -33.4], [-46, -35.5]], w: 1.45 },   // 광장 → 다리 → 숲 → 유적
  { p: [[-29.4, -30.2], [-31.4, -34.6], [-31.6, -39.6], [-34, -44.6], [-37.4, -49.6], [-43, -54.4], [-49.6, -56.6]], w: .95, wood: 1 },   // 숲 안쪽 오솔길: 갈림길 → 샘 → 천년 나무
  { p: [[-49.6, -56.6], [-54.4, -53.6], [-56.4, -48.4], [-55.4, -43], [-52.2, -39.4], [-48.4, -37.2]], w: .95, wood: 1 },   // 천년 나무 → 유적 뒤쪽
  { p: [[-6, .8], [-11, 2.4], [-17, 2.8], [-24.5, 2.6], [-31, 4.2], [-38, 9.4], [-42, 13.2], [-44.6, 14]], w: 1.3 },   // 내 집 앞을 지나 달호수로
  { p: [[-24, -2], [-24, 0], [-24.2, 2.6]], w: .9 },
  { p: [[.5, 6], [.2, 11], [-1, 17], [-.6, 24], [2.4, 32], [3.6, 42], [1, 52], [1.6, 62], [2, 68]], w: 1.4 },   // 남쪽 해변으로
  { p: [[6, .4], [13, .2], [20, -3], [27, -9.5], [34, -17], [41.5, -24], [48, -27.5], [57, -28.6], [67, -30], [75, -35.4], [79, -44], [77.4, -53.6], [71, -60], [64.6, -60.4], [62, -56.4]], w: 1.35, cut: 1 },   // 바람산으로: 남쪽 기슭에서 동쪽으로 감아 올라가요
  { p: [[32, -15], [34.6, -19], [35, -21.4]], w: 1 },   // 동굴
  { p: [[16, -1.4], [17.4, -5], [17.8, -9.6]], w: .9 },   // 풍차
  { p: [[2.4, -5], [2, -8.6]], w: 1.1 }, { p: [[5.4, 5], [8.6, 7.8], [12, 8.2], [14.6, 8]], w: .85 }, { p: [[-11, 8.8], [-6, 9.3], [0, 11.4]], w: .85 }, { p: [[-1, 17], [-5.5, 17]], w: .8 },
  { p: [[-40.4, 11.4], [-41.4, 15], [-41.6, 21], [-44.4, 27], [-52, 29.4], [-61, 29.6], [-70, 28.4], [-76.5, 23.6]], w: .95 },   // 호숫가 산책길: 낚시터 → 전망 의자
  { p: [[2, 67], [9, 66.6], [16, 66.8], [21, 67.6]], w: .9 }, { p: [[1.8, 65], [-6, 65.4], [-13, 65.6]], w: .9 },
  { p: [[20, -3], [26, .6], [33, 6.6], [41, 12.4], [50, 17], [58.6, 20.4]], w: 1.05 },   // 용의 둥지로   // 등대 · 난파선   // 상점 앞 · 텃밭 · 꿀비네 · 과수원
];
const HILLS = [[62, -50, 41, 14.6, 0], [37, -35, 17, 3.4, .1], [18, -14, 10.5, 1.7, .5], [-46, -36, 19, 2.9, .5], [-29, -52, 15, 2.2, .1], [-67, -57, 19, 3.4, .1], [-70, -13, 15, 2.6, .2], [-24, 45, 19, 2.6, .2], [35, 37, 21, 3.1, .2], [64, 6, 21, 2.7, .2], [-2, -56, 15, 2, .2], [-50, 44, 15, 2.2, .3]];   // x, y, 반지름, 높이, 평평한 가운데 비율
const FORESTS = [[-12, -36, 15, 14.5], [-27, -40, 21, 20], [-50, -45, 25, 25], [-32, -66, 27, 17], [-70, -44, 16, 17]];
const GLADES = [[-20.5, -32.5, 5.6], [-46, -36, 11.5], [-10, -26.5, 3.4], [-32.6, -46.6, 5.6], [-52, -58.6, 7], [-40.6, -25.6, 3.6]];   // 숲속 빈터
// 숲 밖의 나무 무리: x, y, 종류, 그루, 퍼진 정도
const GROVES = [[-40, 26, "birch", 5, 5], [-30, 18, "oak", 4, 4], [-28, 34, "oak", 6, 6], [-12, 38, "birch", 4, 4], [-44, 44, "maple", 6, 6], [-18, 56, "palm", 4, 5], [18, 58, "palm", 5, 6], [38, 55, "palm", 4, 5], [16, 40, "oak", 4, 4], [30, 28, "maple", 6, 6], [46, 42, "oak", 6, 6], [30, 12, "poplar", 3, 3], [44, 4, "birch", 6, 6], [58, 18, "oak", 5, 5], [74, 0, "pine", 7, 7], [88, -20, "pine", 7, 6], [52, -14, "pine", 5, 5], [30, -40, "pine", 6, 6], [18, -46, "birch", 6, 6], [10, -60, "oak", 6, 6], [26, -64, "pine", 6, 6], [44, -74, "pine", 7, 6], [70, -82, "pine", 6, 6], [90, -60, "pine", 6, 6], [-82, -2, "willow", 3, 4], [-76, 32, "willow", 4, 5], [-60, 34, "birch", 5, 5], [-70, 52, "oak", 5, 5], [74, 34, "oak", 5, 5]];
const FLOWERS_ = [[19, -14, 7, 3], [12, -15, 4, 1], [-15, 27, 6, 4], [25, 4, 5, 2], [-34, 12, 6, 1], [30, -4, 5, 4], [-20.5, -32.5, 5, 1], [-3, -26, 4, 2], [-32.4, -44.6, 5, 4], [-52, -57, 6.5, 1], [-41, -54.6, 3.5, 4], [-31.6, -37.4, 3.5, 2], [-55, -46, 3, 3], [4, 34, 5, 3], [40, 30, 7, 2], [-46, 34, 6, 4], [-16, -11, 4, 1]];   // 꽃밭: x, y, 반지름, 색(1 하양 2 분홍 3 노랑 4 보라)

/* ----- 격자에 칠하기 ----- */
const isIx = (x, y) => (Math.floor(y) + ISH) * ISN + Math.floor(x) + ISH, isIn = (x, y) => x >= -ISH && y >= -ISH && x < ISH && y < ISH;
function isBil(G, x, y, k) {   // 격자 값 부드럽게 읽기(k: 한 칸을 몇으로 쪼갰는지)
  const n = ISN * k + 1, u = clamp((x + ISH) * k, 0, n - 1.001), v = clamp((y + ISH) * k, 0, n - 1.001), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = j * n + i;
  return (G[o] * (1 - f) + G[o + 1] * f) * (1 - g) + (G[o + n] * (1 - f) + G[o + n + 1] * f) * g;
}
function isCurve(P, step = .35) {   // 점을 지나는 부드러운 곡선
  const out = [], at = i => P[clamp(i, 0, P.length - 1)];
  for (let i = 0; i < P.length - 1; i++) { const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2), n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step)); for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(q => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t2 + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t3))); } }
  out.push(P[P.length - 1]); return out;
}
function isStamp(G, L, w, reach) { const n = ISN * 2 + 1; for (const [x, y] of L) { const u = (x + ISH) * 2, v = (y + ISH) * 2, r = reach * 2; for (let j = Math.max(0, Math.ceil(v - r)); j <= Math.min(n - 1, v + r); j++) for (let i = Math.max(0, Math.ceil(u - r)); i <= Math.min(n - 1, u + r); i++) { const d = Math.hypot(i - u, j - v) / 2 - w, o = j * n + i; if (d < G[o]) G[o] = d; } } }
const isCoast = (x, y) => {   // 해안까지 거리(+ 육지, - 바다)
  const dx = x - IC[0], dy = y - IC[1], a = (Math.atan2(dy, dx) / 6.28318 * 16 + 16) % 16, i = Math.floor(a), f = a - i, u = f * f * (3 - 2 * f); return COAST[i % 16] * (1 - u) + COAST[(i + 1) % 16] * u - Math.hypot(dx, dy) + (fbm(x / 17, y / 17, 71, 3) - .5) * 15;
};
const beachW = (x, y) => { const a = Math.atan2(y - IC[1], x - IC[0]); return 4 + 8 * smooth01(.62, .95, Math.sin(a)); };   // 남쪽은 넓은 모래밭
const isForest = (x, y) => { let m = 9; for (const [fx, fy, rx, ry] of FORESTS) m = Math.min(m, Math.hypot((x - fx) / rx, (y - fy) / ry)); return m + (fbm(x / 9, y / 9, 91, 2) - .5) * .28; };   // 1보다 작으면 숲
function isPaint() {
  if (ISL.ready) return; ISL.ready = true; const { bio, cell, SD, WD, PD } = ISL, N2 = ISN * 2 + 1; WD.fill(40); PD.fill(40);
  for (let j = 0; j <= ISN; j++) for (let i = 0; i <= ISN; i++) SD[j * (ISN + 1) + i] = isCoast(i - ISH, j - ISH);
  for (const w of WATERS) for (let j = 0; j < N2; j++) { const y = j / 2 - ISH; if (Math.abs(y - w.y) > w.ry + 9) continue; for (let i = 0; i < N2; i++) { const x = i / 2 - ISH; if (Math.abs(x - w.x) > w.rx + 9) continue; const d = (Math.hypot((x - w.x) / w.rx, (y - w.y) / w.ry) - 1) * Math.min(w.rx, w.ry) + (w.rx > 6 ? (fbm(x / 6, y / 6, 33, 2) - .5) * 3 : 0), o = j * N2 + i; if (d < WD[o]) WD[o] = d; } }
  for (const w of ISLETS) for (let j = 0; j < N2; j++) for (let i = 0; i < N2; i++) { const x = i / 2 - ISH, y = j / 2 - ISH, d = w.r - Math.hypot(x - w.x, y - w.y); if (d > -4) { const o = j * N2 + i; WD[o] = Math.max(WD[o], d + (fbm(x / 3, y / 3, 35, 2) - .5) * .8); } }
  isStamp(WD, isCurve(STREAM), 1.3, 7); for (const r of ROADS) isStamp(PD, r.c = isCurve(r.p), r.w, r.w + 4);
  for (let y = -ISH; y < ISH; y++) for (let x = -ISH; x < ISH; x++) {   // 구역
    const cx = x + .5, cy = y + .5, s = isBil(SD, cx, cy, 1), i = isIx(x, y), wd = isBil(WD, cx, cy, 2), pd = isBil(PD, cx, cy, 2);
    ISL.ub[i] = s < 0 || wd < 0 ? 0 : s < beachW(cx, cy) ? 1 : Math.hypot((cx + 5) / 31, (cy - 5) / 25) < 1 && cy > -19 ? 8 : isForest(cx, cy) < 1 ? 3 : Math.hypot(cx - 62, cy + 50) < 34 + (fbm(cx / 9, cy / 9, 44, 2) - .5) * 14 ? 7 : wd < 5 && cx < -40 ? 6 : 2;
    bio[i] = ISL.ub[i] && (pd < 0 || Math.hypot(cx - .5, cy - .5) < 7.6) ? 9 : ISL.ub[i];   // 길 밑의 원래 땅은 ub에 남겨서 길 가장자리 색을 부드럽게 섞어요
  }
  isleDress(); isCut();
}
/* 산길 깎기: 비탈을 가로지르는 길은 가운데 높이에 맞춰 옆으로 평평하게(산 쪽은 깎이고 바깥쪽은 돋워져요) */
function isCut() {
  const { RH } = ISL, N2 = ISN * 2 + 1, near = new Float32Array(RH.length).fill(9); ISL.cutOn = false;
  for (const r of ROADS) if (r.cut) { const H = r.c.map(([x, y]) => rawH(x + WC0, y + WC0)), L = H.map((_, i) => { let s = 0, n = 0; for (let k = -14; k <= 14; k++) if (H[i + k] !== undefined) { s += H[i + k]; n++; } return s / n; });
    r.c.forEach(([x, y], q) => { const u = (x + ISH) * 2, v = (y + ISH) * 2; for (let j = Math.ceil(v - 9); j <= v + 9; j++) for (let i = Math.ceil(u - 9); i <= u + 9; i++) { const o = j * N2 + i, d = Math.hypot(i - u, j - v) / 2; if (d < near[o]) { near[o] = d; RH[o] = L[q]; } } }); }
  ISL.cutOn = true;
}
/* 높이(해수면 0 기준). 마을은 해발 HB로 평평해요 */
function rawH(X, Y) {
  isPaint(); const x = X - WC0, y = Y - WC0; if (!isIn(x, y)) return -2.4; const s = isBil(ISL.SD, x, y, 1); if (s < 0) return Math.max(-2.4, s * .28);
  const bw = beachW(x, y), out = smooth01(.85, 1.4, Math.hypot((x + 5) / 33, (y - 4) / 27)); let h = Math.min(.35, s * .1) + smooth01(bw - 1.5, bw + 6, s) * (HB - .35), g = (fbm(x / 21, y / 21, 41, 2) - .5) * 2.2 * out;
  for (const [hx, hy, r, t, fl] of HILLS) { let d = Math.hypot(x - hx, y - hy); if (d > r * 1.3) continue; if (t > 9) { d += (fbm(x / 12, y / 12, 61, 3) - .5) * 15 * smooth01(3, 14, d); const k = clamp(1 - d / r, 0, 1); g += t * (k * .35 + k * k * .65) * (1 + .12 * Math.sin(k * 14)) + .42 * Math.sin(k * 26) * smooth01(.08, .25, k) * smooth01(.98, .8, k); } else g += t * (1 - smooth01(r * fl, r, d + (fbm(x / 7, y / 7, 62, 2) - .5) * 3 * (1 - fl))); }
  h += Math.max(g, -.3) * smooth01(bw + 1, bw + 13, s);
  if (ISL.cutOn && x > 36) { const pd = isBil(ISL.PD, x, y, 2); if (pd < 2.4) { const c = isBil(ISL.RH, x, y, 2); if (c > 0) h += (c - h) * smooth01(2.4, .2, pd) * smooth01(36, 42, x); } }
  const wd = isBil(ISL.WD, x, y, 2); if (wd < 3.2 && s > 5) { const W = HB + WLV; h = wd < 0 ? W - .14 + Math.max(-1.5, wd * .62) : W + .1 + (Math.max(h, W + .3) - W - .1) * smooth01(0, 3.2, wd); }
  return h;
}
const wdAt = (X, Y) => { const x = X - WC0, y = Y - WC0; return isIn(x, y) ? isBil(ISL.WD, x, y, 2) : 40; }, pdAt = (X, Y) => { const x = X - WC0, y = Y - WC0; return isIn(x, y) ? isBil(ISL.PD, x, y, 2) : 40; };
const inland = (X, Y) => wdAt(X, Y) < 3.2 && isBil(ISL.SD, X - WC0, Y - WC0, 1) > 5, waterY = (X, Y) => inland(X, Y) ? WLV : SEA;   // 그 자리의 물 높이(개울·호수는 바다보다 높아요)
function bioBase(X, Y) { const x = X - WC0, y = Y - WC0; isPaint(); return isIn(x, y) ? ISL.bio[isIx(x, y)] : 0; }
function cellBase(X, Y) { const x = X - WC0, y = Y - WC0; return isIn(x, y) ? ISL.cell[isIx(x, y)] : 0; }
/* 다리: 물 위에 놓인 길. 칸은 길이라 걸을 수 있고, 서 있는 높이만 상판에 맞춰요 */
function deckY(X, Y) { const x = X - WC0, y = Y - WC0; for (const d of ISL.decks) if (x >= d.x0 && x <= d.x1 && y >= d.y0 && y <= d.y1) { const t = d.ns ? (y - d.y0) / (d.y1 - d.y0) : (x - d.x0) / (d.x1 - d.x0); return d.h + Math.sin(t * Math.PI) * d.arch; } return -99; }

/* ----- 꾸미기 ----- */
// 꾸밈 하나 놓기: n 모양 이름(11-d-garden.js의 CZN), 자리는 칸 소수까지, r 방향, s 크기
function isItem(n, x, y, r, s = 1) { const k = Math.floor((y + WC0) / CHK) * 100000 + Math.floor((x + WC0) / CHK); let L = ISL.items.get(k); if (!L) ISL.items.set(k, L = []); L.push({ n, x: x + WC0, y: y + WC0, r: r ?? crn(x * 7 + 900, y * 7 + 900, 8) * 6.283, s }); }
const isFree = (x, y) => { const i = isIx(x, y), b = ISL.bio[i]; return isIn(x, y) && b !== 0 && b !== 9 && !ISL.cell[i]; };
function isTree(n, x, y) { x = Math.floor(x); y = Math.floor(y); if (!isFree(x, y)) return false; const i = isIx(x, y); ISL.cell[i] = CELL.TREE; ISL.sp[i] = 1 + TR_(n); return true; }
const isCell = (c, x, y) => { if (isIn(x, y)) ISL.cell[isIx(x, y)] = c; };
function isFence(x0, y0, x1, y1, n = "fence", code = CELL.FENCE) {   // 칸 가운데를 잇는 울타리. 끝 칸도 포함
  const h = y0 === y1, a = h ? Math.min(x0, x1) : Math.min(y0, y1), b = h ? Math.max(x0, x1) : Math.max(y0, y1);
  for (let k = a; k <= b; k++) { const x = h ? k : x0, y = h ? y0 : k; isCell(code, x, y); isItem(n, x + .5, y + .5, h ? 0 : HALF); } if (n === "fence") isItem("post", h ? b + 1 : x0 + .5, h ? y0 + .5 : b + 1, 0);
}
function isleDress() {
  const r = mulberry32(20261223), { bio, cell, fp } = ISL, pd = (x, y) => isBil(ISL.PD, x, y, 2), wd = (x, y) => isBil(ISL.WD, x, y, 2), sd = (x, y) => isBil(ISL.SD, x, y, 1);
  for (const [fx, fy, fr, c] of FLOWERS_) for (let y = Math.floor(fy - fr); y <= fy + fr; y++) for (let x = Math.floor(fx - fr); x <= fx + fr; x++) if (Math.hypot(x + .5 - fx, y + .5 - fy) < fr * (.7 + cnoise(x * .5 + 40, y * .5 + 40) * .5) && isIn(x, y)) fp[isIx(x, y)] = c;
  isleVillage(); isleForest(r, pd, wd, sd); isleLake(r, pd, wd, sd); isleMount(r, pd, wd, sd); isleBeach(r, pd, wd, sd);
  // 숲 밖의 나무 무리: 한가운데 큰 나무부터 둘레로, 서로 2칸 넘게 떨어뜨려요
  for (const [gx, gy_, sp, n, w] of GROVES) { const L = []; for (let t = 0; t < 90 && L.length < n; t++) { const a = r() * 6.283, d = Math.sqrt(r()) * w * (t < 30 ? .7 : 1), x = gx + Math.cos(a) * d, y = gy_ + Math.sin(a) * d; if (L.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.3) || pd(x, y) < 1.4 || wd(x, y) < 1.2 || sd(x, y) < 5 || !isTree(r() < .85 ? sp : sp === "palm" ? "palm" : "oak", x, y)) continue; L.push([x, y]); }
    for (let k = 0; k < 4; k++) { const a = r() * 6.283, x = gx + Math.cos(a) * (w + 1), y = gy_ + Math.sin(a) * (w + 1); if (!isFree(x, y) || pd(x, y) < 1) continue; if (k === 0) isCell(CELL.ROCK, Math.floor(x), Math.floor(y)); else if (k === 1) isCell(CELL.BUSH, Math.floor(x), Math.floor(y)); else if (sp !== "palm") isItem("fern", x, y, undefined, .8 + r() * .4); } }
  // 바람산 자락의 바위와 광석
  for (let k = 0; k < 420; k++) { const a = r() * 6.283, d = 10 + r() * 26, x = Math.floor(62 + Math.cos(a) * d), y = Math.floor(-50 + Math.sin(a) * d); if (isFree(x, y) && pd(x + .5, y + .5) > 1.2 && k % 3 === 0 && hash2(x >> 2, y >> 2, 3) < .5) isCell(k % 9 === 0 ? CELL.ORE : CELL.ROCK, x, y); }
  // 길가: 작은 돌과 고사리, 길을 따라 읽히는 가장자리
  for (const R_ of ROADS) for (let i = 3; i < R_.c.length - 3; i += 5) { const [x, y] = R_.c[i], [x2, y2] = R_.c[i + 1], l = Math.hypot(x2 - x, y2 - y) || 1, sgn = r() < .5 ? 1 : -1, o = R_.w + .25 + r() * .5, X = x - (y2 - y) / l * o * sgn, Y = y + (x2 - x) / l * o * sgn; if (isFree(X, Y) && Math.hypot(X, Y) > 9 && r() < .6) isItem("pebble", X, Y, undefined, .7 + r() * .6); }
}
