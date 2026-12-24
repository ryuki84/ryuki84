/* ---------- 오픈월드 ---------- */
const WN = 1048576, CHK = 16;   // 좌표 칸 수(섬은 한가운데 256칸. 예전 저장·서버와 좌표를 맞추려고 그대로 둬요)
const BIO = { OCEAN: 0, BEACH: 1, PLAINS: 2, FOREST: 3, DESERT: 4, SNOW: 5, SWAMP: 6, HIGH: 7, TOWN: 8, ROAD: 9, DEMON: 10 };
const BIO_N = ["바다", "해변", "초원", "숲", "사막", "설원", "늪", "고원", "마을", "길", "마왕령"];
const BIO_E = ["🌊", "🏖️", "🌾", "🌲", "🏜️", "❄️", "🪷", "⛰️", "🏘️", "🛤️", "😈"];
const BIO_C = [0xb9a56c, 0xead9a0, 0x78c455, 0x4f9a3e, 0xe6cf8a, 0xeaf2f8, 0x5f7f4a, 0x8f939f, 0x9ad070, 0xcfa870, 0x3d3248];
const BIO_CS = BIO_C.map(c => "#" + c.toString(16).padStart(6, "0"));
const CELL = { TREE: 1, ROCK: 2, BUSH: 3, ORE: 4, CACT: 5, STRUCT: 10, PILLAR: 11, WALL: 12, FLOOR: 13, FIRE: 14, BED: 15, CHEST: 16, BOARD: 17, FARM: 18, CLIFF: 20, SWALL: 21, BENCH: 22, FENCE: 23, HEDGE: 24, LOW: 25 };   // 23~25: 울타리 · 산울타리 · 통나무나 나무통처럼 낮은 꾸밈(뛰어넘을 수 있어요)
const SOLIDC = new Uint8Array(256); [1, 2, 4, 5, 10, 11, 12, 14, 15, 16, 17, 20, 21, 22, 23, 24, 25].forEach(c => SOLIDC[c] = 1);
const BIOSPAWN = {   // ["d", 동물 번호] · ["m", 몬스터 번호(MONS)] — 낮(d)과 밤(n)에 나오는 무리가 달라요
  1: { d: [["m", 8], ["m", 8], ["d", 0]], n: [["m", 8], ["m", 12], ["m", 0]] },
  2: { d: [["d", 0], ["d", 1], ["m", 0], ["m", 1], ["m", 6], ["d", 5], ["d", 6], ["d", 7]], n: [["m", 13], ["m", 12], ["m", 4], ["m", 2]] },
  3: { d: [["d", 1], ["m", 2], ["m", 6], ["m", 9], ["d", 7], ["d", 8], ["d", 9]], n: [["d", 8], ["m", 9], ["m", 3], ["m", 12], ["m", 13]] },
  4: { d: [["d", 0], ["m", 6], ["d", 4]], n: [["m", 3], ["m", 10], ["m", 5]] },
  5: { d: [["d", 2], ["d", 1], ["m", 11]], n: [["m", 3], ["m", 5], ["m", 11]] },
  6: { d: [["d", 3], ["m", 7], ["m", 9]], n: [["m", 7], ["m", 12], ["m", 3]] },
  7: { d: [["d", 4], ["m", 10], ["m", 11], ["m", 11]], n: [["m", 5], ["m", 10], ["m", 11]] },
  9: { d: [["d", 0]], n: [["m", 0]] },
  10: { d: [["m", 5], ["m", 3], ["m", 4]], n: [["m", 5], ["m", 3], ["m", 4]] },
};
const LAKEM = [["m", 7], ["m", 7], ["m", 8], ["m", 1]];   // 달호수 둘레
const BUILD = [
  { id: "bench", n: "작업대", e: "🧰", code: 22, cost: { wood: 6, stone: 2 } },
  { id: "wall", n: "나무 벽", e: "🧱", code: 12, cost: { plank: 2 } }, { id: "swall", n: "돌 벽", e: "🪨", code: 21, cost: { stone: 3 } },
  { id: "floor", n: "나무 바닥", e: "🟫", code: 13, cost: { plank: 1 } }, { id: "fire", n: "모닥불", e: "🔥", code: 14, cost: { wood: 3, stone: 2 } },
  { id: "bed", n: "침대 (리스폰)", e: "🛏️", code: 15, cost: { hide: 3, fiber: 4 } }, { id: "farm", n: "밭", e: "🌱", code: 18, cost: { fiber: 2 } },
];

/* ----- 노이즈 ----- */
function hash2(x, y, s) { let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function vnoise(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y, s, o = 4) { let a = .5, f = 1, t = 0, n = 0; for (let i = 0; i < o; i++) { t += a * vnoise(x * f, y * f, s + i * 31); n += a; a *= .5; f *= 2; } return t / n; }

/* ----- 월드: 손으로 설계한 섬 하나(19-isle-map.js · 19-isle-place.js), 둘레는 바다 -----
   2026-12-23 사용자: "조잡하고 자유맵이라 다듬을 게 많다" → 좌표로 만들어 내던 끝없는 땅·마을·미궁·야영지를 걷어냈어요 */
const WSEED = 4242, REG = 64, WC0 = WN / 2;
function applyOps(R, ops, x0, y0) {
  const inR = (x, y) => x >= x0 && y >= y0 && x < x0 + REG && y < y0 + REG, ix = (x, y) => (y - y0) * REG + (x - x0);
  for (const o of ops) {
    if (o.k === "disc") { for (let y = Math.max(y0, o.y - o.r); y <= Math.min(y0 + REG - 1, o.y + o.r); y++) for (let x = Math.max(x0, o.x - o.r); x <= Math.min(x0 + REG - 1, o.x + o.r); x++) { if ((x - o.x) ** 2 + (y - o.y) ** 2 > o.r * o.r) continue; const i = ix(x, y); if (o.force) { R.bio[i] = o.b; R.cell[i] = 0; continue; } if (R.bio[i] === 0) continue; if (o.b != null) R.bio[i] = o.b; if (R.cell[i] !== CELL.CLIFF) R.cell[i] = 0; } }
    else if (o.k === "rect") { for (let y = Math.max(y0, o.y); y < Math.min(y0 + REG, o.y + o.h); y++) for (let x = Math.max(x0, o.x); x < Math.min(x0 + REG, o.x + o.w); x++) { const i = ix(x, y); if (o.b != null) R.bio[i] = o.b; R.cell[i] = 0; R.inter.delete(i); } }
    else if (o.k === "struct") { for (let j = 0; j < o.h; j++) for (let i = 0; i < o.w; i++) { const x = o.x + i, y = o.y + j; if (!inR(x, y)) continue; R.cell[ix(x, y)] = o.code; R.inter.set(ix(x, y), o.poi); } }
  }
}
function genRegion(W, rx, ry) {
  const x0 = rx * REG, y0 = ry * REG, R = { bio: new Uint8Array(REG * REG), cell: new Uint8Array(REG * REG), inter: new Map() };
  for (let j = 0; j < REG; j++) for (let i = 0; i < REG; i++) { R.bio[j * REG + i] = bioBase(x0 + i, y0 + j); R.cell[j * REG + i] = cellBase(x0 + i, y0 + j); }
  applyOps(R, W.spec.filter(o => o.k !== "struct"), x0, y0); applyOps(R, W.spec.filter(o => o.k === "struct"), x0, y0); return R;
}
let lastReg = null, lastRegK = -1;
function regAt(x, y) {
  const rx = Math.floor(x / REG), ry = Math.floor(y / REG), k = ry * 100000 + rx; if (k === lastRegK) return lastReg;
  const W = WORLD; let R = W.regs.get(k);
  if (!R) { R = genRegion(W, rx, ry); W.regs.set(k, R); if (W.regs.size > 700) { const px = player.x / T, py = player.y / T; for (const [kk] of W.regs) { const ax = kk % 100000, ay = Math.floor(kk / 100000); if (Math.abs(ax * REG - px) > 900 || Math.abs(ay * REG - py) > 900) W.regs.delete(kk); if (W.regs.size < 500) break; } } }
  lastReg = R; lastRegK = k; return R;
}
const baseCell = (x, y) => { const R = regAt(x, y); return R.cell[(y - Math.floor(y / REG) * REG) * REG + (x - Math.floor(x / REG) * REG)]; };
const interAt = (x, y) => { const R = regAt(x, y); return R.inter.get((y - Math.floor(y / REG) * REG) * REG + (x - Math.floor(x / REG) * REG)); };
function genWorld() {
  if (S.wver !== 3) isleMove(); S.wedits = S.wedits || {}; isPaint();
  const W = { N: WN, pois: [], towns: [], guard: [], byId: new Map(), regs: new Map(), spec: [], spawn: { x: WC0, y: WC0 }, ed: NET.on ? NET.ed : S.wedits, chunks: new Map(), disc: new Set(), regrow: [], first: true };
  const spec = W.spec, add = p => { W.pois.push(p); W.byId.set(p.id, p); return p; }, struct = (x, y, w, h, poi, code = CELL.STRUCT) => spec.push({ k: "struct", x, y, w, h, poi, code });
  W.vreg = { x: WC0 + VIL_AT[0], y: WC0 + VIL_AT[1] }; W.hreg = { x: WC0 + HOME_AT[0], y: WC0 + HOME_AT[1] };
  for (let y = 0; y < H; y++) for (let x = 0; x < VW / T; x++) { const b = bioBase(W.vreg.x + x, W.vreg.y + y); terrain[y][x] = b === 0 ? "w" : b === 9 ? "p" : "g"; }   // 과수원·연못 구역의 칸 정보는 섬 지도와 똑같이
  islePois(W, add, struct); isleSites(W, add, struct, spec);
  W.fixed = W.pois.slice(); landInit(W);
  for (const k of (S.disc2 || "").split(",")) if (k) W.disc.add(+k);
  for (const k in S.wreg) W.regrow.push({ k: +k, t: S.wreg[k] });
  return W;
}
function wc(x, y) { if (x < 0 || y < 0 || x >= WN || y >= WN) return 255; const k = y * WN + x, e = WORLD.ed[k]; return e !== undefined ? e : baseCell(x, y); }
function wb(x, y) { if (x < 0 || y < 0 || x >= WN || y >= WN) return 0; const R = regAt(x, y); return R.bio[(y - Math.floor(y / REG) * REG) * REG + (x - Math.floor(x / REG) * REG)]; }
const DKEY = (bx, by) => by * (WN / 4) + bx;
function getWorld() { return WORLD || (WORLD = genWorld()); }
function poisNear(x0, y0, x1, y1) { const m = 12; return WORLD.fixed.filter(p => p.x >= x0 - m && p.x < x1 + m && p.y >= y0 - m && p.y < y1 + m); }
function resolvePoi(id) { return getWorld().byId.get(id) || null; }

function wsolid(x, y) { const h = WORLD.hreg; if (h && x >= h.x && x < h.x + RW && y >= h.y + 2 && y < h.y + RH) return !(y === h.y + RH - 1 && (x === h.x + 5 || x === h.x + 6)); return x < 0 || y < 0 || x >= WN || y >= WN || wb(x, y) === 0 || SOLIDC[wc(x, y)] === 1; }
function markDirty(x, y) { for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const ch = WORLD.chunks.get(Math.floor((y + dy) / CHK) * 100000 + Math.floor((x + dx) / CHK)); if (ch) ch.dirty = true; } }
function setCell(x, y, code, regrow) {
  const k = y * WN + x, bc = baseCell(x, y), was = WORLD.ed[k]; if (bc === code) delete WORLD.ed[k]; else WORLD.ed[k] = code; if (PLATC(was) !== PLATC(code)) platDirty(x, y);
  if (regrow && !NET.on) { const t = Date.now() + 420000 + Math.random() * 120000; S.wreg[k] = t; WORLD.regrow.push({ k, t }); }
  if (NET.on) NET.send({ t: "edit", k, c: bc === code ? null : code, rg: regrow ? 1 : 0 });
  markDirty(x, y);
}
const wTier = (x, y) => Math.min(4, Math.floor(Math.hypot(x - WORLD.spawn.x, y - WORLD.spawn.y) / 55));
const townK = (x, y) => Math.hypot((x - WC0 + 5) / 31, (y - WC0 - 5) / 25);   // 마을 타원: 1보다 작으면 마을 안
function inTown(x, y) { return townK(x + .5, y + .5) < 1 ? WORLD.towns[0] : null; }
