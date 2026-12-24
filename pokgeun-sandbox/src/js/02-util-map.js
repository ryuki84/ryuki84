/* ---------- 유틸 ---------- */
function mulberry32(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const rnd = mulberry32(20260506);          // 맵 생성용 (항상 같은 마을)
const R = Math.random;
const $ = id => document.getElementById(id);
const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

/* ---------- 과수원 · 연못 구역(30×20칸) ----------
   마을 안에서 과일나무·꽃·연못 낚시·땅 파기를 맡는 자리예요. 섬 지도(19-isle-map.js)에서는 광장 남쪽 [-15, 9]에 놓여요.
   칸 정보(terrain)는 섬이 만들어질 때 그 지도로 다시 채워요. 여기 값은 그전까지 쓰는 같은 모양이에요. */
const terrain = [];
for (let y = 0; y < H; y++) { terrain[y] = []; for (let x = 0; x < W; x++) terrain[y][x] = Math.hypot((x + .5 - 23.5) / 5.5, (y + .5 - 13.5) / 3.6) < 1 ? "w" : "g"; }
const ORCHARD = [[1, 5, "apple"], [4, 5, "peach"], [7, 5, "apple"], [1, 9, "orange"], [4, 9, "apple"], [7, 9, "orange"], [1, 13, "peach"], [4, 13, "orange"], [7, 13, "peach"]];
const seedTrees = ORCHARD.map(([x, y, kind]) => ({ x, y, age: 99, fruit: 3, kind, t: 0 }));
const flowers = [[17, 4, "🌷"], [18, 5, "🌼"], [19, 4, "🌸"], [25, 3, "🌺"], [26, 4, "🌷"], [27, 3, "🌼"], [10, 3, "🌸"], [2, 1, "🌼"], [4, 2, "🌷"], [6, 1, "🌺"], [18, 17, "🌸"], [21, 18, "🌼"], [26, 18, "🌷"], [11, 17, "🌺"], [13, 18, "🌸"], [28, 9, "🌼"], [27, 11, "🌸"]].map(([x, y, e]) => ({ x, y, e, back: 0 }));   // {x,y,e,back}
const rocks = [];
