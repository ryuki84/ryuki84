/* ===== 달호수 · 바람산 · 남쪽 해변에서 하는 일 (2026-12-24 "순차 진행") =====
   - 달호수: 밤에만 잡히는 달빛 송어, 달문의 축복(하룻밤 한 번: 체력 회복 + 달빛 송어가 더 잘 잡힘), 반딧불이
   - 바람산: 상승기류(GUSTS) — 활공 날개가 있으면 점프를 누르고 있는 동안 높이 떠올라요
   - 해변: 조개 줍기(아침마다 다시 생김), 난파선 상자, 등대에 불 켜기(S.beacon, 밤마다 돌아요)
   S.zn = { nt: 지금 밤인지, moon: 오늘 밤 축복을 받았는지, sh: 주운 조개 } */
S.zn ??= { nt: 0, moon: 0, sh: {} }; S.zn.sh ??= {};
const isNight = () => clock >= 19 || clock < 5.5, GUST_R = 1.7, GUST_TOP = 11, GUST_V = 6.2;
/* ----- 물고기: 물에 따라 달라요 ----- */
function fishPlace(x, y) { const X = x - WC0, Y = y - WC0; return isIn(X, Y) && isBil(ISL.SD, X, Y, 1) < 6 ? "sea" : X < -40 && Y > 0 && inland(x, y) ? "lake" : "pond"; }
function fishRoll(place, night, bless, r) {
  if (place === "sea") return r < .04 ? "boot" : r < .08 ? "shark" : r < .32 ? "puffer" : r < .8 ? "tropical" : "crucian";
  if (place === "lake" && night) return r < (bless ? .7 : .35) ? "moonfish" : r < .75 ? "crucian" : r < .97 ? "tropical" : "boot";
  return r < .05 ? "boot" : r < (place === "lake" ? .35 : .25) ? "tropical" : "crucian";
}
{ const cf = catchFish; catchFish = function () {
  if (scene !== "dun" || !dun || dun.kind !== "world" || !fishing) return cf.call(this); const id = fishRoll(fishPlace(fishing.tx + .5, fishing.ty + .5), isNight(), S.zn.moon, R());
  if (add(id)) { sfx("gear"); burst(player.x, player.y - 20, 8, ["#a8dcf5", "#fff"], 60, .4); if (id === "moonfish") { taleEvent("moonfish"); burst(player.x, player.y - 20, 18, ["#fff3c0", "#cfe6ff"], 70, 1, -30); } say(`${ITEMS[id].e} ${obj(ITEMS[id].n)} 낚았어요!`); }
}; }
/* ----- 만져서 하는 일 ----- */
function useMoon() {
  if (!isNight()) return say("🌙 달문이 고요해요. 밤이 되면 달빛이 깃들 것 같아요.", 2600); if (S.zn.moon) return say("🌙 달빛이 아직 몸을 감싸고 있어요. 오늘 밤은 달빛 송어가 잘 잡혀요.", 2600);
  S.zn.moon = 1; player.hp = pstats().maxhp; sfx("lvl"); pAnim("Cheer", 1.2); burst(player.x, player.y - 10, 40, ["#fff3c0", "#cfe6ff", "#ffffff"], 110, 1.3, -40, 1); say("🌙 달문의 축복! 체력이 모두 차고, 오늘 밤 달빛 송어가 두 배로 잘 잡혀요.", 4200); hud(); save();
}
function useBeacon() {
  if (S.beacon) return say(isNight() ? "🗼 등대 불빛이 밤바다를 비추고 있어요." : "🗼 밤이 되면 등대에 불이 들어와요.", 2400); if ((S.mat.wood || 0) < 5) return say("🗼 불씨가 꺼져 있어요. 나무 5개로 다시 피울 수 있어요.", 3000);
  S.mat.wood -= 5; S.beacon = 1; sfx("lvl"); shake = Math.max(shake, 2); burst(player.x, player.y - 20, 40, ["#ffe27a", "#ffb04a", "#fff"], 130, 1.1, -60, 1); say("🗼 등대에 다시 불이 켜졌어요! 이제 밤마다 바다를 비춰요.", 4200); taleEvent("beacon"); hud(); save();
}
const shellPoi = i => WORLD.byId.get("shell" + i), shellXY = p => [p.x + p.ox, p.y + p.oy];
function shellNear() { const P = player, x = P.x / T, y = (P.y + 8) / T; let b = null, bd = 1.35; if (!WORLD || Math.abs(y - WC0 - 65) > 12) return null; for (let i = 0; i < SHELLS.length; i++) { const p = !S.zn.sh[i] && shellPoi(i); if (!p) continue; const [a, c] = shellXY(p), d = Math.hypot(a - x, c - y); if (d < bd) { bd = d; b = p; } } return b; }
function takeShell(p) { if (!add("shell")) return; S.zn.sh[p.i] = 1; sfx("drop"); const [x, y] = shellXY(p); burst(x * T, y * T - 6, 10, ["#ffd9c8", "#fff"], 60, .5, 60); fx(player.x, player.y - 24, "🐚 +1", "#fff3d6"); taleEvent("shell"); save(); }
const ZACT = { moongate: ["🌙 달문 만지기", useMoon], lighthouse: ["🗼 등대", useBeacon], scope: ["🔭 망원경 보기", () => say(["🔭 저 멀리 마을 분수가 반짝여요. 여기서 날면 닿을 것 같아요!", "🔭 남쪽 바닷가에 하얀 등대가 보여요.", "🔭 호수 한가운데 작은 섬에 동그란 문이 서 있어요."][Math.floor(vtime) % 3], 3000)] };
const zoneOn = () => scene === "dun" && dun && dun.kind === "world" && !buildSel && !fishing;
{ const wi = winteract; winteract = function (tx, ty) { const p = interAt(tx, ty), a = p && p.type === "deco" && ZACT[p.kind]; if (a) { a[1](); return true; } return wi.call(this, tx, ty); }; }
{ const wa = worldAct; worldAct = function () { const p = zoneOn() && !vilNear() && shellNear(); if (p) { takeShell(p); return true; } return wa.call(this); }; }
const vilNear = () => { const P = player, x = P.x + P.dx * 26, y = P.y + 8 + P.dy * 26; return dun.vil.some(v => Math.hypot(v.x - x, v.y + 8 - y) < 40); };
{ const c0 = ctxHint; ctxHint = function () {
  if (!started || modal || !zoneOn() || vilNear()) return c0.call(this); if (shellNear()) return "🐚 조개 줍기"; const P = player, p = interAt(Math.floor((P.x + P.dx * 26) / T), Math.floor((P.y + 8 + P.dy * 26) / T)), a = p && p.type === "deco" && ZACT[p.kind]; if (a) return a[0]; return c0.call(this);
}; }
/* ----- 상승기류 ----- */
function gustAt() { if (!WORLD || scene !== "dun" || !dun || dun.kind !== "world") return null; const x = player.x / T - WC0, y = (player.y + 8) / T - WC0; return GUSTS.find(([a, b]) => Math.hypot(a - x, b - y) < GUST_R) || null; }
{ const jt = jumpTick; jumpTick = function (dt) {
  jt.call(this, dt); const P = player, q = gustAt(); if (!q) return;
  if (!inAir()) { if (!S.gustTip) { S.gustTip = 1; say(S.wing ? "🌬️ 상승기류예요! 점프를 꾹 누르고 있으면 높이 떠올라요." : "🌬️ 바람이 하늘로 솟구쳐요. 활공 날개가 있으면 탈 수 있을 것 같아요.", 4000); } return; }
  if (!(P.mounted ? dragonRide() : S.wing) || !jumpHeld()) return; const top = gy(q[0] + WC0, q[1] + WC0) + GUST_TOP; if (P.ay > top) return; P.vz = Math.min(GUST_V, Math.max(P.vz, 1) + 26 * dt) * clamp((top - P.ay) / 1.5, .25, 1); P.glide = true;
}; }
/* ----- 매 프레임 ----- */
{ const wt = worldTick; worldTick = function (dt) {
  wt.call(this, dt); if (!dun || dun.kind !== "world") return; const n = isNight() ? 1 : 0, z = S.zn; if (n === z.nt) return; z.nt = n; if (!n) { z.moon = 0; z.sh = {}; }
}; }
const FLYN = 26, FLYO = { fly: 1 }, BEAMO = { beam: 1 }, GUSTO = GUSTS.map(() => ({ g: 1 })), FLYM = new THREE.Matrix4();
function flyMesh() { const m = new THREE.InstancedMesh(new THREE.SphereGeometry(.05, 7, 5), HDR(0xf2ff9a, 1.8), FLYN); m.frustumCulled = false; const g = new THREE.Group(); g.add(m); return { g, m }; }
{ const de = drawWorldEnts; drawWorldEnts = function (g, P, pz) {
  de.call(this, g, P, pz); if (dun.kind !== "world") return; const X = camT.x - WC0, Y = camT.z - WC0, dk = clamp(darkness() * 2.2, 0, 1), near = (x, y, r) => Math.abs(x - X) < r && Math.abs(y - Y) < r;
  // 달문: 밤이면 달이 빛나요
  if (near(-64, 14, 34)) { const p = WORLD.pois.find(p => p.kind === "moongate"), e = ent(p, mkMoonGate, g.dyn); e.g.position.set(p.x + 1, 0, p.y + 1); e.g.rotation.y = HALF; e.moon.position.y = 1.86 + Math.sin(vtime * 1.1) * .06; e.mm.emissiveIntensity = .12 + dk * (S.zn.moon ? .7 : 1.25); if (dk > .1) light(p.x + 1.6, p.y + 1, 9, 0xbfdcff, 1.9, 1.5 * dk); }
  // 등대 불빛
  if (S.beacon && dk > .05 && near(23.5, 65.5, 52)) { const e = ent(BEAMO, mkBeam, g.dyn); e.g.position.set(WC0 + 23.5, 0, WC0 + 65.5); e.spin.rotation.y = vtime * .5; e.bm.opacity = .17 * dk; if (near(23.5, 65.5, 26)) light(WC0 + 23.5, WC0 + 67.8, 11, 0xffe0a0, 3, 1.4 * dk); }
  // 조개
  if (Math.abs(Y - 64) < 26) SHELLS.forEach(([x, y], i) => { if (S.zn.sh[i] || !near(x, y, 20)) return; const p = shellPoi(i); if (!p) return; const e = ent(p, () => mkShell(i), g.dyn), [a, b] = shellXY(p); e.g.position.set(a, 0, b); e.g.rotation.y = i * 2.1; e.g.scale.setScalar(1.35 + Math.max(0, Math.sin(vtime * 2.4 + i)) * .12); });
  // 상승기류
  GUSTS.forEach(([x, y], i) => { if (!near(x, y, 30)) return; const e = ent(GUSTO[i], mkGust, g.dyn); e.g.position.set(WC0 + x, 0, WC0 + y); e.rings.forEach((o, k) => { const t = (vtime * .22 + k / 6) % 1; o.position.y = .15 + t * 7; o.scale.setScalar(.55 + t * .95); o.rotation.y = vtime * 1.8 + k * 1.3; o.material.opacity = .42 * Math.sin(Math.PI * Math.min(1, t * 1.05)); }); e.lf.forEach((o, k) => { const t = (vtime * .3 + k * .2) % 1, a = vtime * 2.6 + k * 1.26; o.position.set(Math.cos(a) * (.5 + t * .7), .2 + t * 6, Math.sin(a) * (.5 + t * .7)); o.rotation.set(a, a * 1.3, 0); }); });
  // 바람 깃발
  for (const ch of WORLD.chunks.values()) if (ch.flags) for (const S_ of ch.flags) S_.forEach((s, k) => { s.rotation.y = (k ? .16 : .5) * Math.sin(vtime * 3.4 - k * .9) + (k ? 0 : -.5); s.rotation.z = -.05 + Math.sin(vtime * 2.7 - k * .8) * .07; });
  // 반딧불이: 밤의 호숫가와 숲
  if (dk > .25 && (X < -28 && Y > -4 && Y < 40 || isIn(X, Y) && ISL.ub[isIx(X, Y)] === 3)) { const e = ent(FLYO, flyMesh, g.dyn), ax = Math.floor(camT.x), az = Math.floor(camT.z); e.g.position.set(ax, 0, az); const y0 = wy(ax - ORIGIN[0], az - ORIGIN[1]);
    for (let i = 0; i < FLYN; i++) { const c = 18, hx = crn(i, 3, 17) * c, hz = crn(i, 5, 17) * c, wx = Math.round((camT.x - hx) / c) * c + hx, wz = Math.round((camT.z - hz) / c) * c + hz, x = wx + Math.sin(vtime * .5 + i * 1.7) * .9, z = wz + Math.cos(vtime * .43 + i * 2.3) * .9, on = Math.max(0, Math.sin(vtime * 1.4 + i * 2.1)); FLYM.makeScale(on, on, on).setPosition(x - ax, Math.max(gy(x, z), waterY(x, z)) - y0 + .7 + Math.sin(vtime * .8 + i) * .35, z - az); e.m.setMatrixAt(i, FLYM); } e.m.instanceMatrix.needsUpdate = true; }
}; }
{ const zn = zoneName; zoneName = function (px, py) { const x = px - WC0, y = py - WC0; if (isIn(x, y) && x < -39 && y > 4 && y < 34 && wdAt(px + .5, py + .5) < 7) return "🌊 달호수"; if (isIn(x, y) && y > 58 && Math.abs(x) < 50 && isBil(ISL.SD, x, y, 1) < 2) return "🏖️ 남쪽 해변"; return zn.call(this, px, py); }; }
Object.assign(window.__game, { ROADS, GUSTS, SHELLS, gustAt, fishRoll, fishPlace: (x, y) => fishPlace(x, y), catchFish: () => catchFish(), setFishing: f => { fishing = f; }, useMoon, useBeacon, shellNear, isNight, worldAct: () => worldAct() });
