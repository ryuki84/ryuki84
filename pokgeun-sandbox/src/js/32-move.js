/* ===== 좌표 방식 이동 (2026-12-23 사용자: 좌표방식으로 더 매끄럽게) =====
   예전: 몸 네 귀퉁이가 닿은 '칸'이 막혔는지만 봐서, 나무 옆 빈 곳에도 못 가고 모서리와 물가에서 덜컥 멈췄어요.
   이제: 몸은 반지름이 있는 원이고, 막는 것은 보이는 모양(원·상자)이에요. 닿으면 멈추지 않고 표면을 따라 미끄러져요.
   물가는 칸이 아니라 섬 설계의 물 거리(ISL.WD·SD)를 그대로 써서 보이는 물가를 따라 걸어요.
   단위는 칸(타일). 플레이어와 몬스터·동료(tryMove)가 같이 써요. 채집·건설은 여전히 칸 단위예요. */
const MVS = [], MVR = .26;   // 이번 걸음에 볼 모양들 [종류(0 원·1 상자), …, 넘어갈 수 있는 높이]
const mvCir = (x, y, r, top) => MVS.push([0, x, y, r, 0, top]), mvBox = (x0, y0, x1, y1, top) => MVS.push([1, x0, y0, x1, y1, top]);
const MV_ROUND = { fountain: 1.62, well: .88, windmill: 1.3, giant: .92, elder: 1.75, moongate: 1.45, lighthouse: 1.42 };
function mvWorldCell(X, Y) {   // 월드 칸 하나 → 보이는 모양
  const h = WORLD.hreg; if (h && X >= h.x && X < h.x + RW && Y >= h.y + 2 && Y < h.y + RH) { if (wsolid(X, Y)) mvBox(X, Y, X + 1, Y + 1, 4.4); return; }
  if (inVreg(X, Y)) { const vx = X - WORLD.vreg.x, vy = Y - WORLD.vreg.y; if (treeAt(vx, vy)) return mvCir(X + .5, Y + .5, .24, 2.4); if (rockAt(vx, vy)) return mvCir(X + .5, Y + .5, .4, .8); }
  const c = wc(X, Y); if (SOLIDC[c] !== 1) return; const p = interAt(X, Y);
  if (p) {
    const kind = p.fountain ? "fountain" : p.kind, r = MV_ROUND[kind];
    if (r) return mvCir(p.x + (p.w || 1) / 2, p.y + (p.h || 1) / 2, r, cellTop(X, Y));
    if (kind === "bench") return mvBox(p.x + .2, p.y + .25, p.x + p.w - .2, p.y + p.h - .25, .7);
    if (kind === "lamp" || p.type === "sign") return mvCir(X + .5, Y + .5, .17, 2.4);
  }
  const top = cellTop(X, Y), is = (x, y) => wc(x, y) === c;
  if (c === CELL.TREE) return mvCir(X + .5 + (crn(X, Y, 21) - .5) * .36, Y + .5 + (crn(X, Y, 22) - .5) * .36, .24, top);
  if (c === CELL.ROCK || c === CELL.ORE) return mvCir(X + .5, Y + .5, .4, top);
  if (c === CELL.CACT || c === CELL.PILLAR) return mvCir(X + .5, Y + .5, .3, top);
  if (c === CELL.FIRE || c === CELL.LOW) return mvCir(X + .5, Y + .5, .36, top);
  if (c === CELL.BOARD) return mvBox(X + .05, Y + .32, X + .95, Y + .68, top);
  if (c === CELL.FENCE || c === CELL.HEDGE) {   // 이어진 방향으로 얇은 벽
    const t = c === CELL.FENCE ? .1 : .3, ew = is(X - 1, Y) || is(X + 1, Y), ns = is(X, Y - 1) || is(X, Y + 1); if (ew || !ns) mvBox(X, Y + .5 - t, X + 1, Y + .5 + t, top); if (ns) mvBox(X + .5 - t, Y, X + .5 + t, Y + 1, top); return;
  }
  if (c === CELL.BED || c === CELL.CHEST || c === CELL.BENCH || c >= 40) return mvBox(X + .08, Y + .08, X + .92, Y + .92, top);
  mvBox(X, Y, X + 1, Y + 1, top);
}
function mvExtra(x, y) {   // 칸이 없는 기둥: 유적 기둥(15-u-houses.js mkRuin2와 같은 자리)과 숲 어귀 아치
  const w = WORLD.byId.get("wruin"); if (w && Math.abs(x - w.x) < 14 && Math.abs(y - w.y) < 14) {
    const X = w.x + .5, Y = w.y + .5; for (const [i] of RUIN_COL) { const [a, b] = ruinColXZ(i); mvCir(X + a, Y + b, .44, 1.2); } for (const [a, b] of RUIN_OWL) mvCir(X + a, Y + b, .55, 1.6);
    RUIN_WALL.forEach((r, wi) => { const n = ruinWallN(r); for (let k = 0; k < n * 2; k++) { const a = (r[0] + (k + .5) / n / 2 * (r[1] - r[0])) * Math.PI / 180; const wx = X + Math.cos(a) * RUIN_WR, wy = Y + Math.sin(a) * RUIN_WR; if (Math.abs(wx - x) < 2 && Math.abs(wy - y) < 2) mvCir(wx, wy, .33, ruinWallH(wi, k >> 1) * .575); } });
  }
  for (const p of poisNear(x - 5, y - 5, x + 5, y + 5)) if (p.kind === "arch") for (const e of [-1, 1]) mvCir(p.x + e * 2.35, p.y, .22, 3);
}
const mvMode = () => scene === "home" ? 1 : scene === "dun" && dun && dun.kind !== "world" ? 2 : 0;   // 0 월드, 1 집 안, 2 동굴
function mvGather(x, y, reach) {   // 둘레 모양 모으기(좌표는 지금 장면 기준)
  MVS.length = 0; const m = mvMode(), x0 = Math.floor(x - reach), x1 = Math.floor(x + reach), y0 = Math.floor(y - reach), y1 = Math.floor(y + reach);
  for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
    if (m === 0) { mvWorldCell(i, j); continue; } if (!solidTile(i, j)) continue;
    if (m === 1) { if (i >= 0 && i < RW && j >= 2 && j < RH) mvBox(i + .1, j + .1, i + .9, j + .9, 99); else mvBox(i, j, i + 1, j + 1, 99); }
    else { const c = dun.map[j]?.[i]; if (c === "T") mvCir(i + .5, j + .5, .26, 2.4); else if (c === "R") mvCir(i + .5, j + .5, .4, .8); else mvBox(i, j, i + 1, j + 1, 99); }
  }
  if (m === 0) mvExtra(x, y);
}
const mvShore = (x, y) => { const X = x - WC0, Y = y - WC0; return isIn(X, Y) ? Math.min(isBil(ISL.SD, X, Y, 1), wdAt(x, y)) - .06 : -9; };   // 물가까지 거리(물속이 -)
const mvWet = (x, y) => mvMode() === 0 && mvShore(x, y) < 0 && deckY(x, y) < -9;
let mvX = 0, mvY = 0, mvHit = false;
function mvPush(x, y, r, air) {   // 겹친 만큼 표면 바깥으로. 가장 깊이 겹친 것부터
  for (let it = 0; it < 4; it++) {
    let best = .0005, px = 0, py = 0;
    for (const s of MVS) {
      if (air > 0 && air >= s[5]) continue; let cx, cy, rr = r;
      if (s[0] === 0) { cx = s[1]; cy = s[2]; rr += s[3]; }
      else {
        cx = clamp(x, s[1], s[3]); cy = clamp(y, s[2], s[4]);
        if (cx === x && cy === y) { const L = x - s[1], R = s[3] - x, U = y - s[2], D = s[4] - y, m = Math.min(L, R, U, D), d = m + r; if (d > best) { best = d; px = m === L ? -d : m === R ? d : 0; py = px ? 0 : m === U ? -d : d; } continue; }
      }
      const dx = x - cx, dy = y - cy, l = Math.hypot(dx, dy), d = rr - l; if (d > best) { best = d; if (l > 1e-5) { px = dx / l * d; py = dy / l * d; } else { px = d; py = 0; } }
    }
    if (!px && !py) break; mvHit = true; x += px; y += py;
  }
  mvX = x; mvY = y;
}
function mvMove(x, y, dx, dy, r = MVR, air = 0) {   // (x, y)에서 (dx, dy)만큼. 결과는 mvX·mvY
  const off = scene === "out" && WORLD && WORLD.vreg ? WORLD.vreg : null; if (off) { x += off.x; y += off.y; }
  const l = Math.hypot(dx, dy), n = Math.max(1, Math.ceil(l / .12)), world = mvMode() === 0; mvHit = false; mvGather(x, y, l + r + .75); dx /= n; dy /= n;
  for (let s = 0; s < n; s++) {
    let nx = x + dx, ny = y + dy;
    if (world && !(air > 0)) {
      const bad = (a, b) => mvWet(a, b) && mvShore(a, b) <= mvShore(x, y) + 1e-6;   // 이미 물속이면 물가 쪽으로는 나올 수 있어요
      if (bad(nx, ny)) {
        mvHit = true; let ok = false;
        if (deckY(x, y) < -9) { const e = .12, gx = mvShore(nx + e, ny) - mvShore(nx - e, ny), gy_ = mvShore(nx, ny + e) - mvShore(nx, ny - e), gl = Math.hypot(gx, gy_); if (gl > 1e-4) { const ux = gx / gl, uy = gy_ / gl, k = Math.min(.12, -mvShore(nx, ny) * 2 * e / gl + .004); nx += ux * k; ny += uy * k; ok = !bad(nx, ny); } }   // 물가를 따라 미끄러지기
        if (!ok) { if (!bad(x + dx, y)) { nx = x + dx; ny = y; } else if (!bad(x, y + dy)) { nx = x; ny = y + dy; } else { nx = x; ny = y; } }
      }
    }
    mvPush(nx, ny, r, air); if (world && !(air > 0) && mvWet(mvX, mvY) && !mvWet(x, y)) { mvHit = true; continue; }   // 나무에 밀려 물에 빠지지는 않게
    x = mvX; y = mvY;
  }
  mvX = off ? x - off.x : x; mvY = off ? y - off.y : y;
}
const mvInside = (x, y) => { mvGather(x, y, 1); for (const s of MVS) if (s[0] === 0 ? Math.hypot(x - s[1], y - s[2]) < s[3] : x > s[1] && x < s[3] && y > s[2] && y < s[4]) return true; return false; };
function movePlayer(dt) {   // P.vx·vy(픽셀/초)로 움직이고, 막힌 만큼 속도도 줄여요
  const P = player, sx = P.vx * dt / T, sy = P.vy * dt / T; if (!sx && !sy) return; const x = P.x / T, y = (P.y + 8) / T, v0 = Math.hypot(P.vx, P.vy);
  mvMove(x, y, sx, sy, MVR, P.air || 0); P.x = mvX * T; P.y = mvY * T - 8;
  if (mvHit) { let vx = (mvX - x) / dt * T, vy = (mvY - y) / dt * T; const v = Math.hypot(vx, vy); if (v > v0) { vx *= v0 / v; vy *= v0 / v; } P.vx = vx; P.vy = vy; }
}
tryMove = function (e, vx, vy) { mvMove(e.x / T, (e.y + 8) / T, vx / T, vy / T, .24, 0); e.x = mvX * T; e.y = mvY * T - 8; };
Object.assign(window.__game, { mvMove: (x, y, dx, dy, r, air) => { mvMove(x, y, dx, dy, r, air); return [mvX, mvY, mvHit]; }, mvWet: (x, y) => mvWet(x, y), mvInside: (x, y) => mvInside(x, y), mvShore: (x, y) => mvShore(x, y) });
