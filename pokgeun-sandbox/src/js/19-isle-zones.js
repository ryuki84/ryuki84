/* ===== 달호수 · 바람산 · 남쪽 해변: 무엇을 어디에 놓을지 (2026-12-24 "순차 진행") =====
   좌표는 19-isle-place.js와 같이 광장 분수 기준 칸. 모양은 15-v-zones.js, 하는 일은 35-zones.js */
const NEST_AT = [68, 22];   // 대왕 용의 둥지 마당(36-dragon.js)
const GUSTS = [[46.5, -31], [73.4, -39.5], [58.6, -44.6], [16.5, 63.4]];   // 상승기류: 산기슭 · 중턱 · 꼭대기 · 해변
const SHELLS = [[-31, 60], [-26.5, 64], [-15, 68.4], [-10, 67], [-7, 69.6], [-2.4, 68.4], [6, 69.4], [11, 68.8], [14.6, 65], [25.6, 64], [29.4, 62], [34, 59.4]];
const zLow = (n, x, y, r, s) => { isCell(CELL.LOW, Math.floor(x), Math.floor(y)); isItem(n, x, y, r, s); };
function isleLake(r, pd, wd) {
  // 달섬으로 가는 나무다리(동서)
  for (let x = -59; x <= -45; x++) for (const y of [13, 14]) { ISL.bio[isIx(x, y)] = BIO.ROAD; ISL.cell[isIx(x, y)] = 0; } ISL.decks.push({ x0: -59, x1: -44.4, y0: 12.95, y1: 15.05, h: .02, arch: 0 });
  for (const [n, x, y] of [["willow", -61, 10], ["willow", -60.6, 17.2], ["cherry", -65.8, 11.4], ["cherry", -65.6, 16.6], ["willow", -45, 28.6], ["willow", -57, 32], ["birch", -66, 32], ["birch", -69, 31], ["willow", -80, 21], ["willow", -44.6, 9], ["maple", -36, 20], ["birch", -37, 24], ["oak", -38, 29]]) isTree(n, x, y);
  // 물가: 갈대·조약돌·고사리. 길과 다리 앞은 비워요
  for (let k = 0; k < 150; k++) { const a = k * .0419, b = k < 100, c = b ? WATERS[0] : WATERS[1], q = crn(k, 3, 11); for (let t = .8; t < 1.4; t += .02) { const x = c.x + Math.cos(b ? a * 1.5 : a * 3) * c.rx * t, y = c.y + Math.sin(b ? a * 1.5 : a * 3) * c.ry * t, w = wd(x, y); if (w < .12 || w > .7) continue; if (pd(x, y) > .7 && Math.abs(y - 14) > 2.2) { isItem(q < .55 ? "reed" : q < .8 ? "pebble" : "fern", x, y, undefined, .85 + crn(k, 5, 11) * .5); if (q < .3) isItem("reed", x + .5, y + .35, undefined, .8 + q); } break; } }
  // 수련: 물 위 군데군데 무리지어
  for (const [x, y, n] of [[-53, 18.6, 5], [-49.4, 22, 4], [-70, 10, 5], [-67.6, 19.4, 4], [-56.6, 9.6, 3], [-74, 15.6, 3]]) for (let k = 0; k < n; k++) { const X = x + (crn(k, x, 5) - .5) * 3.4, Y = y + (crn(k, y, 6) - .5) * 2.4; if (wd(X, Y) < -.5) isItem("lily", X, Y, undefined, 1 + crn(k, 4, 6) * .4); }
  // 달섬: 달문을 두른 하얀 꽃밭과 빛버섯
  for (let k = 0; k < 22; k++) { const a = k * .2856, q = 2.1 + crn(k, 3, 12) * .5, x = -63.6 + Math.cos(a) * q, y = 14 + Math.sin(a) * q; if (Math.abs(a) < .5 || a > 5.8 || wd(x, y) < .3) continue; isItem(k % 3 ? "moonfl" : "glow", x, y, undefined, .9 + crn(k, 4, 12) * .4); }
  for (let x = -58.4; x > -61.6; x -= 1.1) isItem("flag" + (1 + Math.floor(crn(x * 3, 4, 4) * 3)), x, 14 + (crn(x * 5, 2, 4) - .5) * .4, undefined, 1);
  zLow("boulder", -63, 9.8, 1, .8); zLow("boulder", -66.4, 14.4, 2, .7);
  zLow("barrel", -38.6, 20.6, 0); zLow("crate", -38.8, 15.4, .3); zLow("log", -46.8, 29.8, .4, 1); zLow("boulder", -54, 31.6, .4, 1.1); zLow("boulder", -72.4, 30.4, 2, .9); zLow("boulder", -43.6, 24.4, 3, .7);
  const C_ = ROADS.find(R_ => R_.p[0][0] === -40.4).c; for (let i = 6; i < C_.length; i += 6) isItem("flag" + (1 + Math.floor(crn(i, 9, 4) * 3)), C_[i][0] + (crn(i, 1, 5) - .5) * .5, C_[i][1] + (crn(i, 1, 6) - .5) * .5, undefined, .85);
}
function isleMount(r, pd, wd, sd) {
  const [cx, cy] = PEAK_AT, D = (x, y) => Math.hypot(x - cx, y - cy);
  // 기슭은 소나무 숲, 위로 갈수록 성기고 바위와 돌꽃만
  for (let gy_ = -92; gy_ < -12; gy_ += 2.8) for (let gx = 24; gx < 102; gx += 2.8) { const x = gx + (r() - .5) * 1.8, y = gy_ + (r() - .5) * 1.8, d = D(x, y), q = r(); if (d < 13 || d > 37 || pd(x, y) < 2.3 || sd(x, y) < 6 || Math.hypot(x - 35, y + 23) < 5 || GUSTS.some(([a, b]) => Math.hypot(x - a, y - b) < 3)) continue; if (cnoise(x * .12 + 5, y * .12 + 8) * .8 + q * .4 < .46 + (24 - Math.min(24, d)) * .035) continue; isTree(d > 28 && q < .25 ? "birch" : "pine", x, y); }
  for (let k = 0; k < 340; k++) { const a = r() * 6.283, d = 8 + r() * 28, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, p = pd(x, y), q = r(); if (!isFree(x, y) || p < .5 || sd(x, y) < 5) continue; if (q < .16 && p > 1.2) zLow("boulder", x, y, undefined, .8 + r() * .7); else isItem(q < .5 ? "pebble" : q < .8 ? "windfl" : d > 20 ? "fern" : "pebble", x, y, undefined, .8 + r() * .6); }
  // 산길 바깥쪽의 밧줄 난간. 낭떠러지 쪽만
  const C_ = ROADS[6].c; let acc = 0; for (let i = 1; i < C_.length - 1; i++) { const [x, y] = C_[i], [px, py] = C_[i - 1], dx = x - px, dy = y - py, l = Math.hypot(dx, dy) || 1, s = D(x + dy, y - dx) > D(x - dy, y + dx) ? 1 : -1; acc += l; if (x < 50 || D(x, y) < 11 || acc < 1.5) continue; acc = 0; if (Math.floor(i / 34) % 3 === 2) continue; isItem("rope", x + dy / l * 1.75 * s, y - dx / l * 1.75 * s, Math.atan2(-dy, dx)); }
  for (let i = 20; i < C_.length; i += 5) if (C_[i][0] > 44) isItem("flag" + (1 + Math.floor(crn(i, 9, 4) * 3)), C_[i][0] + (crn(i, 1, 5) - .5) * 1.3, C_[i][1] + (crn(i, 1, 6) - .5) * 1.3, undefined, .85 + crn(i, 2, 5) * .3);
}
function isleBeach(r, pd, wd, sd) {
  for (const [x, y] of [[-20, 61], [-17, 63], [-29, 62], [-24, 59], [5, 58], [9.4, 57], [-4, 58], [18, 61], [26, 60.4], [31, 58], [35, 56], [14, 59], [-34, 57], [-8, 63]]) isTree("palm", x, y);
  // 부두: 바다로 곧게 뻗은 나무길(남북)
  let y0 = 66; while (y0 < 90 && isBil(ISL.SD, 2, y0, 1) > 1.4) y0++; ISL.pierY = y0; for (let y = y0; y < y0 + 11; y++) for (const x of [1, 2]) { ISL.bio[isIx(x, y)] = BIO.ROAD; ISL.cell[isIx(x, y)] = 0; } ISL.decks.push({ x0: .95, x1: 3.05, y0: y0 - .4, y1: y0 + 11, h: -HB + .52, arch: 0, ns: true });
  for (let k = 0; k < 150; k++) { const x = -44 + r() * 88, y = 48 + r() * 34, s = sd(x, y), q = r(); if (s < .8 || s > 10 || !isFree(x, y) || pd(x, y) < .3) continue; isItem(q < .34 ? "pebble" : q < .6 ? "star" : q < .8 ? "shellbit" : "dune", x, y, undefined, .8 + r() * .5); }
  zLow("castle", -1.8, 66.8, .4, 1); isItem("bucket", -.7, 67.2, 0); isItem("ball", 8.2, 68.2, 0); zLow("drift", -9.6, 63.2, .3, 1); zLow("drift", 27.4, 65, 2.4, 1); zLow("drift", -24, 68, 1.2, .9); zLow("barrel", -14.4, 67.4, .5); zLow("crate", -15, 64.4, .7); zLow("crate", -26.4, 66.4, 2); zLow("barrel", 12.4, 60.8, 0); zLow("boulder", 25.4, 67, 1, 1.2); zLow("boulder", 19.4, 70, 2, 1); zLow("boulder", 26, 69.6, 3, .8);
}
function isleZonePois(poi, deco) {
  // 용의 둥지
  deco("dnest", NEST_AT[0] - 1, NEST_AT[1] - 7, 4, 4); for (const [x, y, c] of [[59, 17, 1], [59, 23, 1]]) deco("flag", x, y, 1, 1, { col: c }, CELL.PILLAR); poi("signd", "sign", "용의 둥지 →", 24, -2, 1, 1, { dir: 1 }, CELL.PILLAR);
  deco("cairn", 57, 18, 1, 1, { msg: "돌에 글씨가 새겨져 있어요. \"바닥이 붉게 물들면 뛰어라. 불은 옆으로 달려라.\"" }, CELL.PILLAR);
  // 달호수
  deco("moonpier", -52, 14, 0, 0); deco("moongate", -65, 13, 2, 2, { front: 1 }); deco("fishhut", -40, 17, 4, 3, { front: 3, msg: "누리의 낚시 오두막이에요. 말린 물고기 냄새가 솔솔 나요." }); deco("boat", -45, 17, 0, 0, { front: 1 });
  deco("bench", -77, 25, 2, 1, { front: 2 }, CELL.LOW); deco("bench", -50, 31, 2, 1, { front: 2 }, CELL.LOW);
  for (const [x, y] of [[-43, 11], [-43, 25], [-57, 31], [-72, 29]]) deco("lamp", x, y, 1, 1, {}, CELL.PILLAR);
  // 바람산
  for (const [x, y, c] of [[44, -27, 0], [69, -28, 1], [81, -45, 2], [73, -62, 0], [57, -46, 1], [67, -47, 2]]) deco("flag", x, y, 1, 1, { col: c }, CELL.PILLAR);
  for (const [x, y] of [[52, -31], [77, -38], [66, -63]]) deco("cairn", x, y, 1, 1, { msg: "산을 오른 사람들이 하나씩 쌓은 돌탑이에요. 나도 돌을 하나 올렸어요." }, CELL.PILLAR);
  deco("scope", 78, -34, 1, 1, { front: 1 }, CELL.PILLAR); deco("bench", 76, -33, 2, 1, { front: 0 }, CELL.LOW); deco("lamp", 48, -30, 1, 1, {}, CELL.PILLAR); deco("lamp", 72, -33, 1, 1, {}, CELL.PILLAR);
  // 남쪽 해변
  deco("lighthouse", 22, 64, 3, 3); deco("wreck", -22, 64, 6, 3, { msg: "오래전 떠밀려 온 배예요. 돛대에 갈매기 깃털이 걸려 있어요." }); deco("beachhut", 7, 60, 4, 3, { msg: "소라의 조개 가게예요. 예쁜 조개가 주렁주렁 달려 있어요." }); deco("pier", 2, ISL.pierY || 72, 0, 0);
  for (const [x, y, c] of [[-5, 67, 0], [4, 69, 1], [9, 69, 2]]) deco("parasol", x, y, 1, 1, { col: c, msg: "파라솔 그늘이 시원해요. 파도 소리가 들려요." }, CELL.PILLAR);
  for (const [x, y] of [[0, 63], [14, 64], [-9, 63]]) deco("lamp", x, y, 1, 1, {}, CELL.PILLAR);
  for (const [id, x, y, dir, t] of [["l", -40, 8, 3, "← 달섬 · 낚시터"], ["m", 43, -21, 1, "바람산 꼭대기 →"], ["b", 4, 63, 1, "등대 → · ← 난파선"]]) poi("sign" + id, "sign", t, x, y, 1, 1, { dir }, CELL.PILLAR);
  poi("wwreckc", "chest", "난파선의 보물", -15, 66, 1, 1, { tier: 1 }, CELL.CHEST);
  SHELLS.forEach(([x, y], i) => poi("shell" + i, "shell", "", Math.floor(x), Math.floor(y), 0, 0, { i, ox: x % 1, oy: y % 1 }));
}
