/* ---------- 그림 지도: 섬 전체를 한 장으로 그려 두고, 둥근 미니맵과 지도 화면이 같이 써요 ---------- */
const CHK_K = 4; let CHART = null;   // 한 칸 = 4픽셀
const CHART_ICON = { town: "⛲", shop: "🌰", inn: "🛏️", board: "📋", cave: "🕳️", wruin: "🏛️", summit: "🗿", nest: "🐲" }, CHART_KIND = { moongate: "🌙", lighthouse: "🗼", wreck: "⛵", elder: "🌳" }, chartIc = p => CHART_ICON[p.type] || CHART_KIND[p.kind];
function chart() {
  if (CHART) return CHART; isPaint(); const n = ISN * 2, k = CHK_K, a = document.createElement("canvas"), ax = (a.width = a.height = n, a.getContext("2d")), im = ax.createImageData(n, n), D = im.data;
  const rgb = h => [h >> 16, h >> 8 & 255, h & 255], C = { 1: rgb(0xf6e2ae), 2: rgb(0xb2da78), 3: rgb(0x86bf63), 6: rgb(0xa5d38a), 7: rgb(0xc6cc9a), 8: rgb(0xc0e285) }, sea = rgb(0x7ecbe6), shal = rgb(0xb4e8ee), wat = rgb(0x74c3e8), road = rgb(0xe8c48c), rock = rgb(0xd9d2c2), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = i / 2 - ISH + .25, y = j / 2 - ISH + .25, X = x + WC0, Y = y + WC0, s = isBil(ISL.SD, x, y, 1); let c;
    if (s < 0) c = mix(shal, sea, smooth01(0, 7, -s)); else { const u = ISL.ub[isIx(x, y)]; c = C[u] || C[1]; const h = rawH(X, Y), sh = clamp((h - rawH(X - 1, Y - 1)) * .35, -.16, .16); if (u === 7) c = mix(c, rock, smooth01(5, 12, h)); const pd = Math.min(pdAt(X, Y), plazaD(X, Y)); c = mix(c, road, 1 - smooth01(-.4, .5, pd)); c = mix(c, wat, 1 - smooth01(-.3, .3, wdAt(X, Y))); c = c.map(v => v * (1 + sh)); if (s < .7) c = mix(rgb(0xfffbe8), c, .35); }
    const o = (j * n + i) * 4; D[o] = c[0]; D[o + 1] = c[1]; D[o + 2] = c[2]; D[o + 3] = 255;
  }
  ax.putImageData(im, 0, 0); const cv = document.createElement("canvas"), c = (cv.width = cv.height = ISN * k, cv.getContext("2d")); c.drawImage(a, 0, 0, cv.width, cv.height);
  const TC = { 2: "#4f9660", 4: "#ee9a4c", 5: "#f3b3c4" };
  for (let y = 0; y < ISN; y++) for (let x = 0; x < ISN; x++) if (ISL.cell[y * ISN + x] === CELL.TREE) { const cx = (x + .5) * k, cy = (y + .5) * k; c.fillStyle = "rgba(50,80,40,.25)"; c.beginPath(); c.arc(cx + 1, cy + 1.5, k * .72, 0, 7); c.fill(); c.fillStyle = TC[ISL.sp[y * ISN + x]] || "#68ad54"; c.beginPath(); c.arc(cx, cy, k * .68, 0, 7); c.fill(); }
  const roof = (x, y, w, h, col) => { const X = (x + ISH) * k, Y = (y + ISH) * k; c.fillStyle = "rgba(70,50,30,.28)"; c.fillRect(X + 1, Y + 2, w * k, h * k); c.fillStyle = col; c.fillRect(X, Y, w * k, h * k); c.fillStyle = "rgba(255,255,255,.25)"; c.fillRect(X, Y, w * k, h * k / 2); };
  roof(HOME_AT[0], HOME_AT[1] + 2, RW, RH - 2, "#e8745c"); const RC = { shop: "#d9643e", inn: "#3d8ea6", stall: "#58b58a", forge: "#8d8fa8", cottage: "#8bc05a", windmill: "#e8745c", fishhut: "#5f93b0", beachhut: "#e0bd72" };
  for (const p of WORLD.pois) { const q = RC[p.type] || RC[p.kind]; if (q && p.w) roof(p.x - WC0, p.y - WC0, p.w, p.h, p.look === "yellow" ? "#eeb04a" : q); }
  return CHART = cv;
}
const chartXY = (X, Y) => [(X - WC0 + ISH) * CHK_K, (Y - WC0 + ISH) * CHK_K];
function chartArrow(c, x, y, r) { const a = Math.atan2(player.dy, player.dx); c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(r * 1.25, 0); c.lineTo(-r * .8, r * .85); c.lineTo(-r * .35, 0); c.lineTo(-r * .8, -r * .85); c.closePath(); c.fillStyle = "#e8584a"; c.strokeStyle = "#fff"; c.lineWidth = r * .5; c.lineJoin = "round"; c.stroke(); c.fill(); c.restore(); }
/* 둥근 미니맵(오른쪽 위). 크기는 화면 픽셀 기준 */
function miniBox() { const f = (ov.clientWidth || VW) / VW, d = (M2 ? 88 : 128) / f; return { f, r: d / 2, x: VW - d / 2 - (M2 ? 12 : 76) / f, y: (M2 ? 54 : 62) / f + d / 2 }; }
function drawMiniWorld() {
  const loc = scene !== "dun", px = player.x / T + (loc ? WORLD.vreg.x : 0), py = (player.y + 8) / T + (loc ? WORLD.vreg.y : 0), B = miniBox(), R = 21, k = B.r / R, [sx, sy] = chartXY(px, py), sr = R * CHK_K, cv = chart();
  ctx.save(); ctx.beginPath(); ctx.arc(B.x, B.y, B.r, 0, 7); ctx.fillStyle = "#7ecbe6"; ctx.fill(); ctx.clip(); ctx.drawImage(cv, sx - sr, sy - sr, sr * 2, sr * 2, B.x - B.r, B.y - B.r, B.r * 2, B.r * 2);
  const at = (x, y) => [B.x + (x - px) * k, B.y + (y - py) * k], dot = (x, y, col, r) => { const [a, b] = at(x, y); ctx.fillStyle = col; ctx.strokeStyle = "#fff"; ctx.lineWidth = r * .5; ctx.beginPath(); ctx.arc(a, b, r, 0, 7); ctx.fill(); ctx.stroke(); }, u = 1 / B.f;
  ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = `${11 * u}px sans-serif`;
  for (const p of poisNear(px - R, py - R, px + R, py + R)) { const ic = chartIc(p); if (ic) { const [a, b] = at(p.x + (p.w || 1) / 2, p.y + (p.h || 1) / 2); ctx.fillText(ic, a, b); } }
  if (!loc) for (const m of dun.mons) if (m.boss || !m.wild || m.hostile) dot(m.x / T, m.y / T, "#e8584a", 2.4 * u);
  for (const o of NET.others.values()) dot(o.x / T, (o.y + 8) / T, "#5fbf7f", 3 * u);
  chartArrow(ctx, B.x, B.y, 5 * u); ctx.restore();
  ctx.beginPath(); ctx.arc(B.x, B.y, B.r, 0, 7); ctx.lineWidth = 3.5 * u; ctx.strokeStyle = "#fff8e6"; ctx.stroke(); ctx.lineWidth = 1 * u; ctx.strokeStyle = "rgba(90,66,40,.35)"; ctx.beginPath(); ctx.arc(B.x, B.y, B.r + 2 * u, 0, 7); ctx.stroke();
}
/* 지도 화면: 섬 한 장 */
function drawWorldMap() {
  const cvm = document.getElementById("wmap"); if (!cvm) return; const x = cvm.getContext("2d"), W = getWorld(), n = cvm.width, sx = (ISH + IC[0] - 109) * CHK_K, sy = (ISH + IC[1] - 109) * CHK_K, sw = 218 * CHK_K, cv = chart(), k = n / sw; x.drawImage(cv, sx, sy, sw, sw, 0, 0, n, n);
  const at = (X, Y) => { const [a, b] = chartXY(X, Y); return [(a - sx) * k, (b - sy) * k]; }, pill = (t, X, Y, fs) => { const [a, b] = at(X, Y); x.font = `700 ${fs}px sans-serif`; const w = x.measureText(t).width + fs; x.fillStyle = "rgba(255,248,230,.92)"; x.beginPath(); x.roundRect(a - w / 2, b - fs * .8, w, fs * 1.6, fs * .8); x.fill(); x.fillStyle = "#5a4228"; x.fillText(t, a, b + 1); };
  x.textAlign = "center"; x.textBaseline = "middle"; for (const p of W.pois) if (chartIc(p) && p.type !== "board") { const [a, b] = at(p.x + (p.w || 1) / 2, p.y + (p.h || 1) / 2); x.font = `${n * .034}px sans-serif`; x.fillText(chartIc(p), a, b); }
  const fs = n * .026, o = WC0; for (const [t, X, Y] of [["포근 마을", 0, 10], ["속삭임 숲", -30, -56], ["바람산", 62, -36], ["달호수", -62, 28], ["남쪽 해변", -2, 72], ["잊혀진 유적", RUIN_AT[0], RUIN_AT[1] + 9], ["내 집", HOME_AT[0] + 6, HOME_AT[1] - 1]]) pill(t, X + o, Y + o, fs);
  const inW = scene === "dun" && dun && dun.kind === "world", [a, b] = at(inW ? player.x / T : W.hreg.x + 6, inW ? player.y / T : W.hreg.y + 6); chartArrow(x, a, b, n * .016);
}
