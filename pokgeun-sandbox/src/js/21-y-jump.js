/* ===== 점프 · 활공 ("떠돌이 섬"과 합치기, 2026-12-23) =====
   player.air = 발밑 땅에서 떠 있는 높이(칸), player.vz = 위아래 속도, player.ay = 절대 높이.
   판정은 여전히 칸 단위 평면이고, 떠 있는 동안에는 낮은 것(물·바위·모닥불…)을 넘어갈 수 있어요.
   활공 날개(S.wing)는 잊혀진 유적의 수정 퍼즐 보상이에요. 공중에서 점프를 계속 누르면 펼쳐져요. */
const JUMP_V = 8.5, GRAV = 24, GLIDE_G = 6, GLIDE_FALL = 1.6;
const JKEYS = ["ShiftLeft", "ShiftRight", "KeyU"], jumpHeld = () => JKEYS.some(k => keys.has(k));
const inAir = () => (player.air || 0) > 0;
function jump() {
  const P = player; if (scene !== "dun" || modal || !dun) return;
  if (inAir()) { P.jbuf = .14; return; }   // 땅에 닿기 직전에 눌러도 바로 다시 뛰어요
  cancelFish(); P.vz = JUMP_V; P.air = .001; P.ay = wy(P.x / T, (P.y + 8) / T); P.glide = false; sfx("dash"); burst(P.x, P.y + 14, 5, ["#e9e2cf", "#cfc6ae"], 40, .28, 0);
}
function landReset() { const P = player; P.air = 0; P.vz = 0; P.glide = false; P.jbuf = 0; }
const cellTop = (x, y) => {   // 떠 있을 때 넘어갈 수 있는 높이
  if (dun.kind !== "world") return 99; if (wb(x, y) === 0) return 0;
  const h = WORLD.hreg; if (h && x >= h.x && x < h.x + RW && y >= h.y + 2 && y < h.y + RH) return 4.4;
  if (inVreg(x, y)) { const vx = x - WORLD.vreg.x, vy = y - WORLD.vreg.y; if (treeAt(vx, vy)) return 2.4; }
  const c = wc(x, y); return c === CELL.ROCK || c === CELL.ORE || c === CELL.CHEST || c === CELL.BED ? .8 : c === CELL.FIRE ? .4 : c === CELL.FENCE || c === CELL.LOW ? .7 : c === CELL.HEDGE ? .62 : c === CELL.CACT ? 1.3 : c === CELL.TREE || c === CELL.PILLAR ? 2.4 : c === CELL.WALL || c === CELL.SWALL ? 1.5 : c === CELL.STRUCT ? 4.4 : 1.1;
};
function pBlocked(cx, cy, hw, hh) {   // 플레이어 전용: 떠 있으면 낮은 칸은 지나가요
  if (!inAir() || scene !== "dun") return blocked(cx, cy, hw, hh);
  for (const [ox, oy] of [[-hw, -hh], [hw, -hh], [-hw, hh], [hw, hh]]) { const x = Math.floor((cx + ox) / T), y = Math.floor((cy + oy) / T); if (solidTile(x, y) && player.air < cellTop(x, y)) return true; }
  return false;
}
function touchDown(v) {
  const P = player, x = Math.floor(P.x / T), y = Math.floor((P.y + 8) / T), hard = v < -11;
  landReset();
  if (dun.kind === "world" && wsolid(x, y)) {
    if (wb(x, y) === 0 || (inVreg(x, y) && terrain[y - WORLD.vreg.y][x - WORLD.vreg.x] === "w")) {   // 물에 빠지면 마지막으로 서 있던 땅으로
      burst(P.x, P.y + 8, 16, ["#ffffff", "#bfe8f2", "#7cc4e0"], 90, .6); sfx("drop"); if (P.safe) { P.x = P.safe.x; P.y = P.safe.y; } P.vx = P.vy = 0; P.inv = Math.max(P.inv, .8); camT.x = P.x / T; say("풍덩! 물가로 다시 나왔어요 💦", 1600); return;
    }
    out: for (let r = 1; r < 7; r++) for (let a = 0; a < 12; a++) { const nx = Math.floor(P.x / T + Math.cos(a * .524) * r), ny = Math.floor((P.y + 8) / T + Math.sin(a * .524) * r); if (!wsolid(nx, ny)) { P.x = (nx + .5) * T; P.y = (ny + .5) * T - 8; break out; } }   // 나무·지붕 위에 내리면 옆으로 미끄러져요
  }
  burst(P.x, P.y + 14, hard ? 12 : 6, ["#e9e2cf", "#cfc6ae"], hard ? 80 : 45, .35, 0); if (hard) shake = Math.max(shake, 2); if (!P.mounted && P.atkCd <= 0) pAnim("Jump_Land", .3);
}
function jumpTick(dt) {
  const P = player; if (scene !== "dun" || !dun) { if (inAir()) landReset(); return; }
  P.jbuf = Math.max(0, (P.jbuf || 0) - dt); const g = wy(P.x / T, (P.y + 8) / T);
  if (!inAir()) { const x = Math.floor(P.x / T), y = Math.floor((P.y + 8) / T); if (dun.kind !== "world" || !wsolid(x, y)) { P.safe ??= {}; P.safe.x = P.x; P.safe.y = P.y; } return; }
  const gl = !!S.wing && P.vz < 0 && jumpHeld() && !P.mounted && P.dash <= 0; if (gl && !P.glide) sfx("whirl"); P.glide = gl;
  P.vz -= (gl ? GLIDE_G : GRAV) * dt; if (gl) P.vz = Math.max(P.vz, -GLIDE_FALL); P.ay += P.vz * dt; const a = P.ay - g;
  if (a <= 0 && P.vz <= 0) { const v = P.vz, b = P.jbuf; touchDown(v); if (b > 0 && !inAir()) jump(); } else P.air = Math.max(.001, a);
  if (gl && Math.random() < dt * 14) burst(P.x - P.dx * 14, P.y + 4, 1, ["#ffffff", "#ffe9b0"], 12, .5, 0);
}
/* ----- 활공 날개: 천 두 장과 나무 살, 우리 화풍(부드러운 재질)으로 ----- */
function mkWing() {
  const g = new THREE.Group(), cloth = (c, s) => { const P = [], I = [], n = 6; for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n, w = 1.55 * u * (1 - v * .45), sag = Math.sin(v * Math.PI) * .16 * u; P.push(s * w, .34 * (1 - u * u) + sag, -.62 + v * (1.35 - u * .55) + u * .28); } for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + 1, d = a + n + 1; I.push(a, d, d + 1, a, d + 1, b); } const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); bg.setIndex(I); bg.computeVertexNormals(); const m = Mu(c); m.side = THREE.DoubleSide; m.emissive = new THREE.Color(c); m.emissiveIntensity = .22; const o = new THREE.Mesh(bg, m); o.castShadow = true; return o; };
  g.add(cloth(0xf6b94a, 1), cloth(0xf07a4a, -1));
  const rod = (x0, y0, z0, x1, y1, z1, r = .025) => { const a = new THREE.Vector3(x0, y0, z0), b = new THREE.Vector3(x1, y1, z1), m = new THREE.Mesh(geo("wrod", () => new THREE.CylinderGeometry(1, 1, 1, 6)), Mu(0x8a5a34)); m.position.copy(a).add(b).multiplyScalar(.5); m.scale.set(r, a.distanceTo(b), r); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); g.add(m); };
  rod(0, .36, -.62, 0, .36, .74, .035); for (const s of [-1, 1]) { rod(0, .36, -.6, s * 1.55, .02, -.32); rod(0, .34, .1, s * 1.2, .1, .22); rod(s * .34, -.62, .08, s * .1, .32, .08, .02); } rod(-.4, -.62, .08, .4, -.62, .08, .028);
  return g;
}
function drawAir(e, dt) {   // drawDun에서 플레이어를 놓은 다음 부르면 자세와 날개를 맞춰요
  const P = player, on = inAir(); if (P.glide && !e.wing) { e.wing = mkWing(); e.wing.position.y = 2.42; e.body.add(e.wing); }
  if (e.wing) { const k = e.wingK = clamp((e.wingK || 0) + (P.glide ? dt * 7 : -dt * 9), 0, 1); e.wing.visible = k > .01; e.wing.scale.set(k, .6 + k * .4, k); e.wing.rotation.z = Math.sin(vtime * 2.3) * .05; }
  e.tilt = (e.tilt || 0) + ((P.glide ? .32 : 0) - (e.tilt || 0)) * Math.min(1, dt * 8); if (e.kay) e.body.rotation.x = e.tilt;
  if (on && !P.mounted) e.pose = "Jump_Idle";
}
