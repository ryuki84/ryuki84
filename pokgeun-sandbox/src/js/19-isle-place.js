/* ===== 포근 섬의 마을과 숲 입구: 무엇을 어디에 놓을지 (좌표: 광장 분수 기준 칸) =====
   isleVillage · isleForest: 격자에 바로 칠하는 것(나무·울타리·꾸밈)
   islePois: 말을 걸거나 쓸 수 있는 것(상점·여관·게시판·건물). 건물 front는 앞면이 보는 쪽(0 남 · 1 동 · 2 북 · 3 서) */
const VIL_AT = [-15, 9], HOME_AT = [-30, -9], CAVE_AT = [34, -24];   // 과수원·연못 구역(30×20) · 내 집(12×8) · 동굴
const PLOTS = []; for (const y of [4, 6]) for (let x = 16; x <= 19; x++) PLOTS.push([x, y]);   // 누구나 쓰는 텃밭
function isleVillage() {
  const low = (n, x, y, r, s) => { isCell(CELL.LOW, Math.floor(x), Math.floor(y)); isItem(n, x, y, r, s); }, items = (n, L, s = 1) => { for (const [x, y, r] of L) isItem(n, x, y, r, s); };
  // 연못에 놓은 나무 선착장
  for (const x of [2, 3, 4, 5]) for (const y of [21, 22]) ISL.bio[isIx(x, y)] = BIO.ROAD; ISL.decks.push({ x0: 2.4, x1: 6.1, y0: 21, y1: 23, h: .02, arch: 0 });
  // 개울을 건너는 다리(광장 → 숲)
  for (const x of [-10, -9, -8]) for (let y = -22; y <= -18; y++) { ISL.bio[isIx(x, y)] = BIO.ROAD; ISL.cell[isIx(x, y)] = 0; } ISL.decks.push({ x0: -10, x1: -7, y0: -22.4, y1: -16.8, h: .06, arch: .34, ns: true }); isCell(CELL.LOW, -11, -22); isCell(CELL.LOW, -7, -22); isCell(CELL.LOW, -11, -18); isCell(CELL.LOW, -7, -18);
  // 광장 둘레의 벚나무, 연못가 버드나무, 집 뒤의 나무
  for (const [n, x, y] of [["cherry", -9, -8], ["cherry", 10, -10], ["cherry", 6, 9], ["cherry", -8, 5], ["willow", 13, 18], ["willow", 1, 27], ["oak", -33, -9], ["birch", -17, -11], ["birch", -15, -13], ["oak", 16, 13], ["cherry", -20, 6], ["cherry", -29, 7], ["maple", 24, 1], ["maple", 21, 14], ["birch", -23, 11], ["oak", -25, 14], ["birch", -20, 14], ["oak", 5, -17], ["birch", 8, -18], ["birch", 1, -17], ["poplar", 14, -20], ["pine", 27, -18]]) isTree(n, x, y);
  // 울타리: 내 집 마당 · 과수원 · 텃밭
  isFence(-31, 0, -26, 0); isFence(-23, 0, -18, 0); isFence(-32, -8, -32, -1); isFence(-17, -8, -17, -1); isFence(-31, -9, -18, -9, "hedge", CELL.HEDGE);
  isFence(-17, 12, -17, 24); isFence(-16, 25, -5, 25); isFence(15, 2, 20, 2); isFence(21, 3, 21, 11); isFence(14, 12, 20, 12);
  for (const [x, y] of PLOTS) isCell(CELL.FARM, x, y);
  for (let x = 16; x <= 19; x++) { low("cabbage", x + .5, 8.5, 0); low(x % 2 ? "pumpkin" : "cabbage", x + .5, 10.5, 1.2); }
  for (let y = -17; y < -10; y++) for (let x = 22; x < 28; x++) if (isFree(x, y) && isBil(ISL.PD, x + .5, y + .5, 2) > 1) for (let k = 0; k < 3; k++) isItem("wheat", x + crn(x, y, 60 + k), y + crn(x, y, 70 + k), undefined, .85 + crn(x, y, 80 + k) * .4);   // 풍차 옆 밀밭
  // 꽃밭과 화분
  items("bedA", [[-28.5, -.6, 0], [-20.6, -.6, 0], [-4.6, 7.6, 0], [4.4, -8.6, 0], [-9.2, -5.3, HALF]]); items("bedB", [[-26.8, -.6, 0], [-22.2, -.6, 0], [4.6, 7.6, 0], [-.6, -8.6, 0], [9.4, 7.6, 0], [-14.4, 8.7, 0]]); items("bedC", [[-8.7, 1.4, HALF], [8.7, -1.9, HALF], [14.6, 7.6, 0], [-8.6, 8.4, 0]]);
  for (const [n, x, y, r] of [["barrel", -.7, -10.4], ["barrel", 4.6, -11.2], ["crate", 4.7, -9.9, .3], ["crate", 9.6, -7.6, -.2], ["pot", -9.4, -4.5], ["pot", -9.4, .4], ["barrel", 14.6, -3.4], ["crate", 14.5, -4.5, .2], ["woodpile", -33.4, -5.5, HALF], ["woodpile", 14.7, -5.6, 0], ["hay", 15.6, -14.6, .4], ["hay", 15.4, -13.4, 1.2], ["hay", 21.3, -12.4, .1], ["pot", 9.6, 6.6], ["pot", -13.7, 8.4], ["mailbox", -22.4, .6, 0], ["barrel", -5.5, 13.3], ["crate", -4.6, 14.4, .5], ["stump", 1.4, 19.4]]) low(n, x, y, r ?? 0);
  // 연못가 갈대와 수련
  for (let k = 0; k < 26; k++) { const a = k * .2417 + .2, q = 1.08 + crn(k, 3, 5) * .14, x = 8.5 + Math.cos(a) * 5.5 * q, y = 22.5 + Math.sin(a) * 3.6 * q; if (x < 4.4 || crn(k, 9, 2) < .34) continue; isItem(k % 3 ? "reed" : "pebble", x, y, undefined, .8 + crn(k, 4, 6) * .5); }
  items("lily", [[9.4, 21.4, .3], [10.6, 23.2, 2], [7.6, 24.2, 4], [11.9, 22, 1]]);
  // 길에 깔린 납작돌: 마을 안 길만
  for (const R_ of ROADS) for (let i = 2; i < R_.c.length; i += 3) { const [x, y] = R_.c[i]; if (Math.hypot(x - .5, y - .5) < 7.9 || y < -16.5 || y > 26 || x < -32 || x > 17) continue; for (const q of [-1, 1]) { if (R_.w < 1.05 && q > 0) continue; const o = R_.w < 1.05 ? 0 : q * R_.w * .42, j = i + 1 < R_.c.length ? i + 1 : i - 1, dx = R_.c[j][0] - x, dy = R_.c[j][1] - y, l = Math.hypot(dx, dy) || 1; isItem("flag" + (1 + Math.floor(crn(i, q * 7 + 9, 4) * 3)), x - dy / l * o + (crn(i, q, 5) - .5) * .34, y + dx / l * o + (crn(i, q, 6) - .5) * .34, undefined, .82 + crn(i, q, 7) * .3); } }
  // 남쪽 길 가로수(포플러)와 호숫길 자작나무: 길 양옆에 일정한 간격으로
  for (const [ri_, a, b, sp, st] of [[5, 30, 60, "poplar", 6.4], [3, -48, -33, "birch", 5]]) { const C_ = ROADS[ri_].c; let acc = 0; for (let i = 1; i < C_.length - 1; i++) { const [x, y] = C_[i], [px, py] = C_[i - 1]; acc += Math.hypot(x - px, y - py); const v = sp === "poplar" ? y : x; if (v < a || v > b || acc < st) continue; acc = 0; const dx = C_[i + 1][0] - px, dy = C_[i + 1][1] - py, l = Math.hypot(dx, dy); for (const s of [-1, 1]) isTree(sp, x - dy / l * 3 * s, y + dx / l * 3 * s); } }
  // 해변: 야자수·조개
  for (const [x, y] of [[-6, 60], [8, 61], [12, 64], [-11, 62], [-26, 58], [28, 60]]) { isTree("palm", x, y); isItem("pebble", x + 1.4, y + 1, undefined, 1); }
}
function isleForest(r, pd, wd, sd) {
  const glade = (x, y) => GLADES.some(([gx, gy_, gr]) => Math.hypot(x - gx, y - gy_) < gr);
  // 문지기 나무 곁의 단풍과 자작나무: 다리를 건너자마자 보이는 첫 줄
  for (const [n, x, y] of [["maple", -16, -25], ["birch", -4, -23], ["birch", -2, -26], ["maple", -3, -29], ["birch", -17, -22], ["pine", -14, -33], ["oak", -7, -31], ["birch", -26, -34], ["maple", -26.5, -26.4], ["birch", -14.5, -36.5], ["oak", -21, -39.5], ["maple", -27, -37]]) isTree(n, x, y);
  // 숲: 2.7칸 간격으로 흩되 길·빈터·물가는 비워요. 가장자리는 자작·단풍, 깊은 곳은 침엽수
  for (let gy_ = -92; gy_ < -18; gy_ += 2.7) for (let gx = -98; gx < 6; gx += 2.7) {
    const x = gx + (r() - .5) * 1.7, y = gy_ + (r() - .5) * 1.7, m = isForest(x, y), p = pd(x, y), q = r(), v = r(); if (m > 1 || p < 1.7 || wd(x, y) < 1.7 || sd(x, y) < 5.5 || glade(x, y) || (p > 13 && q > .72)) continue;
    const deep = clamp((1 - m) * 1.6 + (y < -48 ? .3 : 0), 0, 1), w = cnoise(x * .11 + 70, y * .11 + 70); isTree(v < .06 ? "maple" : v < .06 + .34 * (1 - deep) + (w > .62 ? .3 : 0) ? "birch" : v < .5 + (1 - deep) * .25 ? "oak" : "pine", x, y);
  }
  // 덤불·고사리·버섯: 길 가장자리에 모이고 깊은 곳은 드물게
  for (let y = -92; y < -18; y++) for (let x = -98; x < 8; x++) {
    if (!isFree(x, y) || isForest(x + .5, y + .5) > 1.04) continue; const p = pd(x + .5, y + .5), n = cnoise(x * .3 + 9, y * .3 + 9), q = r(), g = glade(x + .5, y + .5); if (p > 16) continue;
    const near = p < 3 ? 1 : p < 7 ? .5 : .22; if (g) { if (q < .05) isItem("fern", x + r(), y + r(), undefined, .7 + r() * .4); continue; }
    if (q < .012) isCell(CELL.ROCK, x, y); else if (q < .035) isCell(CELL.BUSH, x, y); else if (q < .035 + .34 * near * smooth01(.35, .75, n)) isItem("fern", x + r(), y + r(), undefined, .75 + r() * .6); else if (q > 1 - .055 * near) isItem(r() < .6 ? "mush" : "mushb", x + r(), y + r(), undefined, .75 + r() * .5); else if (q > 1 - .075 * near) isItem("pebble", x + r(), y + r(), undefined, .8 + r() * .6);
  }
  const low = (n, x, y, ro, s) => { isCell(CELL.LOW, Math.floor(x), Math.floor(y)); isItem(n, x, y, ro, s); };
  // 버섯 빈터: 그루터기 탁자를 두른 버섯 고리와 통나무 의자
  low("stump", -20.5, -34.2, 0, 1.7); for (let k = 0; k < 13; k++) { const a = k * .4833, q = 2.7 + crn(k, 1, 3) * .3; isItem(k % 4 === 1 ? "mushb" : "mush", -20.5 + Math.cos(a) * q, -34.2 + Math.sin(a) * q * .9, undefined, .9 + crn(k, 2, 3) * .6); }
  low("log", -23.6, -31.6, 1.0, 1); isCell(CELL.LOW, -24, -33); low("log", -17.2, -33.6, -.5, .9); isCell(CELL.LOW, -18, -34);
  low("log", -5.6, -27.6, .3, 1.15); low("log", -31.6, -27.2, -.2, 1.2); isCell(CELL.LOW, -33, -28);
  // 숨은 샘: 이끼 바위와 큰 버섯이 두른 물가. 오솔길 쪽(서)은 열어 둬요
  for (let k = 0; k < 30; k++) { const a = k * .2094, x = -28.6 + Math.cos(a) * 5.0 * (1 + crn(k, 3, 7) * .1), y = -47.4 + Math.sin(a) * 3.9 * (1 + crn(k, 4, 7) * .1), q = crn(k, 5, 7); if (Math.cos(a) < -.72) { if (q < .5) isItem("pebble", x, y, undefined, 1.1); continue; } isItem(q < .34 ? "reed" : q < .7 ? "fern" : "glow", x, y, undefined, .85 + crn(k, 6, 7) * .5); }
  low("boulder", -24.2, -50.6, .4, 1.15); low("boulder", -25.6, -43.4, 2.2, .85); low("boulder", -29.4, -51.8, 4, .75); low("bigmush", -23.4, -46.6, 0, 1.25); low("bigmush", -32.6, -50.6, 1, .95); low("log", -33.4, -47.8, 1.45, 1); isCell(CELL.LOW, -34, -49);
  for (const [x, y, ro] of [[-27.4, -46.2, .3], [-29.6, -48.6, 2], [-26.4, -48.4, 4], [-30.2, -46, 5]]) isItem("lily", x, y, ro, 1.1);
  // 천년 나무 둘레: 빛버섯 고리와 뿌리 틈의 고사리
  for (let k = 0; k < 26; k++) { const a = k * .2417, q = crn(k, 2, 8), r_ = 3.0 + crn(k, 3, 8) * 1.1, x = -53.5 + Math.cos(a) * r_, y = -60.5 + Math.sin(a) * r_; if (pd(x, y) < .4) continue; isItem(q < .42 ? "glow" : q < .8 ? "fern" : "mushb", x, y, undefined, .8 + crn(k, 4, 8) * .55); }
  low("bigmush", -57.8, -57.4, .5, 1.35); low("bigmush", -58.8, -58.8, 2, .85); low("boulder", -48.4, -61.6, 1, .95); low("log", -48.6, -58.6, .35, 1); isCell(CELL.LOW, -50, -59);
  // 오솔길: 디딤돌과 길가의 큰 버섯·이끼 바위. 모퉁이마다 하나씩 보이게
  for (const R_ of ROADS) if (R_.wood) for (let i = 2; i < R_.c.length; i += 4) { const [x, y] = R_.c[i]; isItem("flag" + (1 + Math.floor(crn(i, 9, 4) * 3)), x + (crn(i, 1, 5) - .5) * .5, y + (crn(i, 1, 6) - .5) * .5, undefined, .8 + crn(i, 1, 7) * .35); }
  low("bigmush", -28.6, -34.6, .2, 1.1); low("bigmush", -34.4, -38.4, 1.4, .9); low("boulder", -29.2, -39.4, .8, .9); low("boulder", -36, -47.2, 2.6, .8); low("log", -40.4, -49.6, .8, 1.1); low("bigmush", -45.6, -53, 2.2, 1.05); low("boulder", -58, -50.4, .3, 1.1); low("bigmush", -53, -47.4, 1, .85);
  // 유적으로 이어지는 길: 갈수록 촘촘해지는 옛 돌길
  { const C_ = ROADS[0].c; for (let i = 0; i < C_.length; i++) { const [x, y] = C_[i]; if (x > -32 || Math.hypot(x + 45.5, y + 35.5) < 7.2) continue; const near = smooth01(-32, -39, x), j = Math.min(i + 1, C_.length - 1), dx = C_[j][0] - x, dy = C_[j][1] - y, l = Math.hypot(dx, dy) || 1; for (const o of [-.95, 0, .95]) if (crn(i, o * 9 + 20, 3) < .1 + near * .3) isItem("flag" + (1 + Math.floor(crn(i, o * 7 + 9, 4) * 3)), x - dy / l * o, y + dx / l * o, undefined, .85 + crn(i, o + 5, 7) * .3); } }
  // 유적 둘레의 풀과 옛 항아리
  for (const [x, y, s] of [[-38.6, -30.2, 1], [-37.6, -31.2, .8], [-52.8, -31.2, 1]]) low("pot", x, y, 0, s); low("boulder", -55.6, -33.6, 1, 1); low("boulder", -44, -45.6, 3, .8);
  // 개울가: 갈대와 돌, 징검돌처럼 보이는 바위
  const C_ = isCurve(STREAM, .8); C_.forEach(([x, y], i) => { if (i < 2 || Math.abs(x + 8.5) < 3.4) return; const s = i % 2 ? 1 : -1, q = crn(i, 5, 9), [x2, y2] = C_[Math.min(i + 1, C_.length - 1)], l = Math.hypot(x2 - x, y2 - y) || 1, X = x - (y2 - y) / l * s * 1.75, Y = y + (x2 - x) / l * s * 1.75; if (q < .42) isItem("reed", X, Y, undefined, .75 + crn(i, 6, 9) * .5); else if (q < .72) isItem("pebble", X, Y, undefined, .9 + crn(i, 7, 9) * .8); else if (q < .8 && isFree(X, Y)) isCell(CELL.ROCK, Math.floor(X), Math.floor(Y)); });
}
/* 말을 걸거나 쓰는 곳 */
function islePois(W, add, struct) {
  const { x: sx, y: sy } = W.spawn, cap = add({ id: "t0", type: "town", name: "포근 마을", x: sx, y: sy, r: 26, tier: 0, w: 1, h: 1, capital: true }); W.towns.push(cap);
  const poi = (id, type, name, ox, oy, w, h, o = {}, code) => { const p = add({ id, type, name, x: sx + ox, y: sy + oy, w, h, town: cap, tier: 0, ...o }); if (w) struct(p.x, p.y, w, h, p, code); return p; };
  const deco = (kind, ox, oy, w, h, o, code) => poi("wd" + kind + ox + "_" + oy, "deco", "", ox, oy, w, h, { kind, ...o }, code);
  poi("t0w", "shrine", "포근 마을 이동석", 0, 0, 0, 0, { wp: true, fountain: 1, w: 1, h: 1 }); struct(sx - 1, sy - 1, 3, 3, W.byId.get("t0w"), CELL.PILLAR);   // 광장 가운데 분수 = 이동석
  poi("t0s", "shop", "다람쥐 상점", 0, -12, 4, 3); poi("t0i", "inn", "여관", -12, -4, 3, 4, { front: 1 }); poi("t0b", "board", "의뢰 게시판", 6, -5, 1, 1, {}, CELL.BOARD);
  deco("plaza", 0, 0, 0, 0); deco("bridge", -9, -20, 0, 0); deco("dock", 4, 22, 0, 0); deco("stall", 6, -9, 3, 2); deco("forge", 10, -5, 4, 3); deco("cottage", 10, 4, 4, 3, { look: "green", msg: "보리네 집이에요. 갓 구운 빵 냄새가 나요." }); deco("cottage", -13, 5, 4, 3, { look: "yellow", msg: "꿀비네 집이에요. 굴뚝에서 수프 냄새가 나요." });
  deco("windmill", 17, -16, 3, 3); deco("well", -6, 11, 2, 2); deco("bench", -5, 6, 2, 1, { front: 2 }, CELL.LOW); deco("bench", 4, 6, 2, 1, { front: 2 }, CELL.LOW); deco("bench", 3, 18, 2, 1, {}, CELL.LOW); deco("bench", -29, 2, 2, 1, {}, CELL.LOW);
  for (const [x, y] of [[-3, -9], [5, -8], [8, 3], [-8, 3], [3, 9], [-11, -16], [-7, -23], [-22, 4], [-15, 1], [15, -2], [-13, -31], [-26, -32], [-37, -31]]) deco("lamp", x, y, 1, 1, {}, CELL.PILLAR);
  deco("elder", -55, -62, 3, 3, { msg: "섬에서 가장 오래된 천년 나무예요. 뿌리 사이 작은 문에서 불빛이 새어 나와요." }); deco("camp", -42, -27, 3, 2, { msg: "피오의 야영지예요. 펼쳐 둔 공책에 유적 그림이 가득해요." }); for (const [x, y] of [[-33, -36], [-46, -52], [-57, -46]]) deco("lamp", x, y, 1, 1, {}, CELL.PILLAR);
  deco("giant", -14, -26, 2, 2, { msg: "숲의 문지기 나무예요. 아주 오래전부터 여기 서 있었대요." }); deco("giant", -6, -26, 2, 2, { flip: 1, msg: "숲의 문지기 나무예요. 아주 오래전부터 여기 서 있었대요." }); deco("arch", -10, -25, 0, 0);
  for (const [id, x, y, dir, t] of [["n", -11, -12, 0, "↑ 속삭임 숲 · 잊혀진 유적"], ["w", -18, 5, 3, "← 달호수"], ["e", 15, 2, 1, "바람산 →"], ["s", -4, 11, 2, "↓ 남쪽 해변"], ["f", -28, -33, 3, "← 잊혀진 유적"], ["g", -33, -33, 0, "↑ 숨은 샘 · 천년 나무"]]) poi("sign" + id, "sign", t, x, y, 1, 1, { dir }, CELL.PILLAR);
  isleZonePois(poi, deco);
  const c = add({ id: "cave0", type: "cave", name: "바람산 동굴", x: sx + CAVE_AT[0], y: sy + CAVE_AT[1], w: 2, h: 2, tier: 0 }); struct(c.x, c.y, 2, 2, c); c.dist = Math.hypot(...CAVE_AT);
}
