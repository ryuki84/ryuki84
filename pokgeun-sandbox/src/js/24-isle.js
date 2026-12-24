/* ===== 떠돌이 섬에서 가져온 이야기 (2026-12-23 "포근마을 + 떠돌이섬으로 다시 만들어보자") =====
   - 시작 마을 둘레의 정해진 장소: 서북쪽 잊혀진 유적(수정 퍼즐 → 활공 날개), 북동쪽 바람산 꼭대기(골렘)
   - 모코(광장)·피오(유적 앞)의 이어지는 부탁 5개 — S.tale = { i: 몇 번째, on: 받았는지, have: 진행 }
   - 모닥불: 약한 몬스터가 다가오지 못해요 / 무기마다 다른 3연속 동작
   - 마을 꾸밈 모양(DECO). 놓는 자리는 19-isle-place.js
   모양은 전부 코드로 만든 우리 화풍이에요(떠돌이 섬의 모델은 쓰지 않아요). */
S.tale ??= { i: 0, on: 0, have: 0 };
const CRY_T = 9;   // 수정이 켜져 있는 시간(초). 셋을 이 안에 모두 켜야 해요
const RUIN_AT = [-46, -36], PEAK_AT = [62, -50], CRY_AT = [[-5, 2], [6, -3], [1, 6]];
Object.assign(ZR, { wruin: [9, 8], summit: [6.5, 6], nest: [9, 7] });
function isleSites(W, add, struct, spec) {
  const { x: sx, y: sy } = W.spawn, rx = sx + RUIN_AT[0], ry = sy + RUIN_AT[1], px = sx + PEAK_AT[0], py = sy + PEAK_AT[1], one = (id, type, name, x, y, o = {}) => add({ id, type, name, x, y, w: 1, h: 1, tier: 0, ...o });
  spec.push({ k: "disc", x: rx, y: ry, r: 8, b: null }, { k: "disc", x: px, y: py, r: 6, b: 7 });
  one("wruin", "wruin", "잊혀진 유적", rx, ry);
  CRY_AT.forEach(([ox, oy], i) => { const p = one("wcry" + i, "crystal", "빛바랜 수정", rx + ox, ry + oy, { i }); struct(p.x, p.y, 1, 1, p, CELL.PILLAR); });
  { const p = one("waltar", "altar", "바람의 제단", rx, ry); struct(p.x, p.y, 1, 1, p, CELL.CHEST); }
  const g = one("wsummit", "summit", "바람산 꼭대기", px, py, { guard: true, tier: 1 }), c = one("wsummitc", "chest", "골렘의 보물", px, py - 3, { tier: 1, par: g }); struct(c.x, c.y, 1, 1, c, CELL.CHEST);
  { const x = sx + NEST_AT[0], y = sy + NEST_AT[1]; spec.push({ k: "disc", x, y, r: 10, b: null }); const n = one("wnest", "nest", "용의 둥지", x, y, { guard: true, tier: 1 }), q = one("wnestc", "chest", "용의 보물", x + 5, y - 5, { tier: 2, par: n }); struct(q.x, q.y, 1, 1, q, CELL.CHEST); }
}

/* ----- 모양 ----- */
const DECO = {
  plaza: () => mkPlaza(), bridge: () => mkBridge(), dock: () => mkDock(), bench: () => mkBench2(), arch: () => mkArch(), forge: () => mkForge2(), giant: p => mkGiant(p.flip), elder: () => mkElder(), camp: () => mkCamp(), cottage: p => mkCottage(p.look),
  windmill() {
    const g = new THREE.Group(); C(g, 1.32, 1.42, .5, 0xa9a39c, 0, .25, 0, 14); C(g, .92, 1.28, 2.9, 0xf6e9d2, 0, 1.9, 0, 14); C(g, 1.12, 1.12, .12, 0xb98a5a, 0, 3.36, 0, 14); K(g, 1.22, 1.25, 0xd4614a, 0, 4.0, 0, 14); Sp(g, .13, 0xf5d98a, 0, 4.66, 0);
    B(g, .62, 1.05, .14, 0x8a5a34, 0, .95, 1.2); B(g, .76, .12, .2, 0xb98a5a, 0, 1.52, 1.2); for (const [x, y, z, r] of [[.86, 1.9, .7, .9], [-.86, 2.3, .62, -.95]]) { const w = B(g, .34, .4, .1, 0x8fd0e8, x, y, z, { r: [0, r, 0] }); }
    const hub = new THREE.Group(); hub.position.set(0, 3.05, 1.32); g.add(hub); C(hub, .17, .17, .34, 0x8a5a34, 0, 0, 0, 10, { r: [HALF, 0, 0] });
    for (let i = 0; i < 4; i++) { const a = new THREE.Group(); a.rotation.z = i * HALF; hub.add(a); B(a, .09, 2.1, .07, 0x9a6a3e, 0, 1.05, .1); B(a, .5, 1.45, .035, i % 2 ? 0xfff4dc : 0xf6b94a, .27, 1.28, .1); for (const y of [.62, 1.0, 1.4, 1.8]) B(a, .54, .04, .06, 0x9a6a3e, .25, y, .11); }
    g.userData.mill = hub; return g;
  },
  well() {
    const g = new THREE.Group(); C(g, .8, .86, .62, 0xb0a89e, 0, .31, 0, 14); C(g, .92, .92, .12, 0xd6cdbd, 0, .66, 0, 14); C(g, .66, .66, .02, 0x4aa8cc, 0, .7, 0, 14); for (const s of [-1, 1]) B(g, .12, 1.5, .12, 0x8a5a34, s * .72, 1.35, 0);
    for (const s of [-1, 1]) B(g, 1.9, .09, .82, 0x5f9ec4, 0, 2.2, s * .32, { r: [s * .62, 0, 0] }); C(g, .06, .06, 1.5, 0x6b4a2e, 0, 1.75, 0, 8, { r: [0, 0, HALF] }); C(g, .16, .13, .24, 0xb98a5a, .1, 1.12, 0, 10); C(g, .015, .015, .5, 0xe8dcc0, .1, 1.48, 0, 5); return g;
  },
  stall() {
    const g = new THREE.Group(); for (const [x, z] of [[-1.25, -.6], [1.25, -.6], [-1.25, .6], [1.25, .6]]) B(g, .1, z > 0 ? 1.85 : 2.15, .1, 0x8a5a34, x, z > 0 ? .92 : 1.07, z); B(g, 2.6, .12, .8, 0xc99b64, 0, .82, .3); B(g, 2.5, .7, .08, 0xb98a5a, 0, .42, .66);
    for (let i = 0; i < 6; i++) B(g, .46, .06, 1.65, i % 2 ? 0xfff4dc : 0x6bbf8a, -1.15 + i * .46, 2.08, 0, { r: [.2, 0, 0] }); [0xe8503a, 0xf6b94a, 0x8fca4e, 0xe88ab0].forEach((c, i) => { B(g, .5, .14, .5, 0x9a6a3e, -.95 + i * .63, .95, .3); for (let k = 0; k < 5; k++) Sp(g, .1, c, -.95 + i * .63 + [-.13, .13, -.13, .13, 0][k], 1.06 + (k === 4 ? .1 : 0), .3 + [-.12, -.12, .12, .12, 0][k]); }); return g;
  },
  lamp: () => mkLamp2(), moonpier: () => mkMoonPier(), pier: () => mkPier(), fishhut: () => mkFishHut(), boat: () => mkBoat(), flag: p => mkFlag(p.col), cairn: () => mkCairn(), scope: () => mkScope(), lighthouse: () => mkLighthouse(), wreck: () => mkWreck(), beachhut: () => mkBeachHut(), parasol: p => mkParasol(p.col),
};
function mkCrystal() {
  const g = new THREE.Group(), st = c => { const m = Mu(c); m.vertexColors = true; return m; }, add = (geom, m) => { const o = new THREE.Mesh(geom, m); o.castShadow = o.receiveShadow = true; g.add(o); return o; };
  add(geo("crybase", () => czMerge([czStone(.36, 2, 1, [.34, .06, .12]), czStone(.3, 2, 2.4, [-.34, .04, .1]), czStone(.32, 2, 4.1, [0, .05, -.34]), czStone(.22, 2, 5.5, [.05, .04, .42])])), st(0xffffff));
  const cm = Mu(0x7fcfe6); cm.flatShading = true; cm.roughness = .25; cm.emissive = new THREE.Color(0x29c6ff); cm.emissiveIntensity = 0;
  for (const [x, z, h, r, tx, tz] of [[0, 0, 1.75, .27, 0, 0], [.25, .08, 1.05, .16, .12, -.28], [-.22, .1, .9, .15, .1, .3], [.02, -.24, 1.15, .16, -.25, .04]]) { const o = add(geo("cry" + h, () => { const c = new THREE.CylinderGeometry(r * .8, r * .62, h * .74, 6, 1, true).translate(0, h * .37, 0), k = new THREE.ConeGeometry(r * .8, h * .28, 6, 1, true).translate(0, h * .88, 0), P = [...c.toNonIndexed().attributes.position.array, ...k.toNonIndexed().attributes.position.array], b = new THREE.BufferGeometry(); b.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); b.computeVertexNormals(); return b; }), cm); o.position.set(x, .05, z); o.rotation.set(tx, 0, tz); }
  return { g, cm };
}
function mkAltar() {
  const g = new THREE.Group(); C(g, .62, .7, .22, 0xa9a49c, 0, .11, 0, 12); C(g, .46, .54, .4, 0xc6c0b2, 0, .42, 0, 12); C(g, .56, .5, .12, 0xd9d2c2, 0, .68, 0, 12);
  const wing = mkWing(); wing.scale.setScalar(.42); wing.position.y = 1.5; g.add(wing); const dome = new THREE.Mesh(geo("adome", () => new THREE.SphereGeometry(.85, 24, 16)), new THREE.MeshBasicMaterial({ color: 0x8fe6ff, transparent: true, opacity: .28, depthWrite: false })); dome.material.userData.own = 1; dome.position.y = 1.4; g.add(dome); return { g, wing, dome };
}
// 바위 골렘: 이끼 낀 돌을 쌓은 몸, 새싹 하나, 가슴에 수정
function mkGolem() {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); const mats = [], rock = (p, r, q, x, y, z, s = [1, 1, 1], lo, hi) => { const m = Mu(0xffffff); m.vertexColors = true; mats.push(m); const o = new THREE.Mesh(geo(`gr${r}_${q}_${lo || 0}`, () => czMerge([czStone(r, 3, q, [0, 0, 0], lo, hi)])), m); o.position.set(x, y, z); o.scale.set(...s); o.castShadow = o.receiveShadow = true; p.add(o); return o; }, part = (x, y, z) => { const p = new THREE.Group(); p.position.set(x, y, z); body.add(p); return p; };
  rock(body, .62, 1.3, 0, 1.12, 0, [1.05, 1.15, .95]); rock(body, .44, 3.7, 0, .72, .02, [1.1, .8, 1], 0x86807f, 0xa9a29a);
  const head = part(0, 1.78, .12); rock(head, .34, 5.2, 0, .1, 0, [1.05, 1, .95]); const eye = HDR(0x8ff4ff, 1.6); for (const s of [-1, 1]) { const m = new THREE.Mesh(geo("gleye", () => new THREE.SphereGeometry(.055, 10, 8)), eye); m.position.set(s * .13, .08, .31); m.scale.set(1, 1.25, .5); head.add(m); }
  C(head, .018, .022, .2, 0x6aa84f, 0, .42, 0, 6); for (const s of [-1, 1]) Sp(head, .1, 0x8fce5a, s * .1, .54, 0, { s: [1.1, .35, .7], r: [0, 0, s * .5] });
  const cr = new THREE.Mesh(geo("glcry", () => new THREE.OctahedronGeometry(.15)), HDR(0x7fe8ff, 1.5)); cr.position.set(0, 1.2, .58); cr.scale.set(1, 1.35, .6); body.add(cr);
  const arm = s => { const p = part(s * .72, 1.5, 0); rock(p, .26, 2 + s, 0, -.12, 0); rock(p, .22, 6 + s, s * .06, -.5, .04); rock(p, .33, 8 + s, s * .08, -.92, .08, [1, .95, 1]); return p; }, leg = s => { const p = part(s * .3, .5, 0); rock(p, .27, 10 + s, 0, -.26, .03, [1, 1.1, 1.1], 0x86807f, 0xa9a29a); return p; };
  return { g, body, head, la: arm(-1), ra: arm(1), legs: [leg(-1), leg(1)], h: 2.35, hum: true, golem: true, fixedArms: true, seed: 0 };
}
MON3["🗿"] = mkGolem;
{ const ae = animE; animE = function (e, mv, spd, amp) {   // 골렘: 팔을 들었다가 내리찍기
  if (!e.golem) return ae.call(this, e, mv, spd, amp); ae.call(this, e, mv, 4.5, .45); const m = e.gm, k = m && m.gs === "slam" ? clamp(1 - m.cw / 1, 0, 1) : m && m.gs === "throw" ? clamp(1 - m.cw / .8, 0, 1) : 0, hit = m && m.gh > 0 ? m.gh / .35 : 0, t = vtime * 4.5;
  const up = k > 0 ? -2.9 * Math.min(1, k * 1.8) : hit > 0 ? .5 * hit : mv ? Math.sin(t) * .4 : Math.sin(vtime * 1.6) * .06; e.ra.rotation.x = up; e.la.rotation.x = m && m.gs === "throw" ? -.3 : k > 0 || hit > 0 ? up : -up; e.body.rotation.x = k > 0 ? -.16 * k : hit * .3 + (mv ? .06 : 0);
}; }

/* ----- 골렘의 행동: 내리찍기(점프로 피할 수 있어요) · 바위 던지기 · 체력이 40% 아래면 빨라져요 ----- */
function mkGolemMon(p) { const hp = 420 + S.lv * 40; return { e: "🗿", n: "바람산 골렘", hp, mhp: hp, dmg: 12 + S.lv, spd: 46, xp: 150 + S.lv * 12, x: (p.x + .5) * T, y: (p.y + .5) * T, cd: 0, flash: 0, kb: 0, kx: 0, ky: 0, boss: true, golem: true, world: true, poi: p.id, tier: 1, dpt: 3, hunt: 330, sk: 1.5, cw: 0 }; }
{ const sg = spawnGuards; spawnGuards = function (p) { if (p.type === "summit") { dun.mons.push(mkGolemMon(p)); return; } return sg.call(this, p); }; }
function golemAI(m, dt, d, dx, dy) {
  const P = player, rage = m.hp < m.mhp * .4; m.sk -= dt; m.gh = Math.max(0, (m.gh || 0) - dt); m.kb = 0;
  if (m.cw > 0) {
    if ((m.cw -= dt) > 0) return true; m.cw = 0; const s = m.gs; m.gs = null; m.gh = .35;
    if (s === "slam") { shake = Math.max(shake, 7); sfx("kill"); burst(m.x, m.y + 8, 34, ["#d9cfbb", "#a89f92", "#fff"], 170, .7, 60, .6); if (Math.hypot(P.x - m.x, P.y - m.y) < 100) { if (P.air > .35) fx(P.x, P.y - 30, "점프!", "#9be39b"); else damageP(Math.round(m.dmg * 1.5)); } m.sk = rage ? 1.6 : 2.6; }
    return true;
  }
  if (m.sk <= 0 && d < 92) { m.gs = "slam"; m.cw = 1; m.cd = 1.4; dun.tele.push({ x: m.x, y: m.y + 8, r: 100, t: 1, t0: 1, dmg: 0, warn: true }); return true; }
  if (m.sk <= 0 && d < 330) { m.gs = "throw"; m.cw = .8; m.sk = rage ? 2 : 3.4; for (let i = 0; i < (rage ? 3 : 1); i++) { const q = { x: P.x + (P.vx || 0) * .5 + (i ? (Math.random() - .5) * 150 : 0), y: P.y + 8 + (P.vy || 0) * .5 + (i ? (Math.random() - .5) * 150 : 0), r: 58, t: 1.35 + i * .18, t0: 1.35 + i * .18, dmg: Math.round(m.dmg * 1.1) }; dun.tele.push(q); (dun.rocks ||= []).push({ q, x0: m.x, y0: m.y }); } return true; }
  if (d > 330 && m.hp < m.mhp && !m.poiAway) { m.hp = Math.min(m.mhp, m.hp + m.mhp * .04 * dt); }
  return false;
}

/* ----- 모닥불: 약한 몬스터는 불빛 안으로 못 들어와요 ----- */
const FIRE_R = 4.6 * T;
function scanFires() { const px = Math.floor(player.x / T), py = Math.floor(player.y / T), L = []; for (let y = py - 15; y <= py + 15; y++) for (let x = px - 15; x <= px + 15; x++) if (wc(x, y) === CELL.FIRE) L.push({ x: (x + .5) * T, y: (y + .5) * T }); dun.fires = L; }
const fireAt = (x, y, r = FIRE_R) => (dun && dun.fires || []).find(f => Math.hypot(f.x - x, f.y - y) < r);
function fireAI(m, dt, dx, dy, d) {   // true = 이번 프레임 움직임을 여기서 처리했어요
  if (m.boss || !dun.fires || !dun.fires.length) return false; const f = fireAt(m.x, m.y);
  if (f) { const l = Math.hypot(m.x - f.x, m.y - f.y) || 1; m.wind = 0; glide(m, (m.x - f.x) / l * m.spd, (m.y - f.y) / l * m.spd, dt, 9); tryMove(m, m.sx * dt, m.sy * dt); if (Math.hypot(player.x - f.x, player.y - f.y) < FIRE_R && !S.fireTip) { S.fireTip = 1; say("🔥 모닥불 덕분에 몬스터가 다가오지 못해요.", 2600); } return true; }
  if (d < 280 && fireAt(m.x + dx / (d || 1) * 18, m.y + dy / (d || 1) * 18)) { m.wind = 0; glide(m, 0, 0, dt, 9); return true; }
  return false;
}

/* ----- 무기마다 다른 3연속 동작(WP, 12-w-weapons.js) ----- */
function nextSwing() { const P = player, L = wpNow().combo; if (vtime - (P.swT || -9) > 1.1) P.swingN = 0; P.swT = vtime; const s = L[(P.swingN || 0) % L.length]; P.swingN = (P.swingN || 0) + 1; return s; }

/* ----- 수정 퍼즐 ----- */
const cryOf = i => WORLD.byId.get("wcry" + i), cryLit = i => S.ruin || (WORLD.cry && WORLD.cry[i] > 0);
function lightCrystal(p) {
  if (S.ruin) return say("💎 수정이 따뜻하게 빛나고 있어요.", 1600);
  const L = WORLD.cry ||= [0, 0, 0]; L[p.i] = CRY_T; sfx("gear"); burst((p.x + .5) * T, p.y * T, 16, ["#8ff4ff", "#fff", "#4ac8ff"], 90, .8, -60, 1);
  if (L.every(t => t > 0)) { S.ruin = 1; WORLD.cry = null; sfx("lvl"); shake = Math.max(shake, 4); const a = WORLD.byId.get("waltar"); burst((a.x + .5) * T, a.y * T, 50, ["#8ff4ff", "#fff", "#ffe27a"], 170, 1.2, -40, 1); say("✨ 수정 셋이 모두 빛나요! 가운데 제단의 빛막이 사라졌어요.", 4200); taleEvent("ruin"); save(); }
  else { const n = L.filter(t => t > 0).length; say(`💎 수정을 밝혔어요 (${n}/3) — 꺼지기 전에 나머지도 밝혀요!`, 2200); }
}
function useAltar() {
  if (!S.ruin) return say("🔒 빛막이 제단을 감싸고 있어요. 둘레의 수정 셋을 꺼지기 전에 모두 밝히면 열릴 것 같아요.", 4200);
  if (S.wing) return say("제단에 바람 소리만 남아 있어요.", 1800);
  S.wing = 1; sfx("lvl"); pAnim("Cheer", 1.4); burst(player.x, player.y, 40, ["#f6b94a", "#fff", "#8ff4ff"], 140, 1.1, -40, 1); say("🪽 활공 날개를 얻었어요! 높은 곳에서 점프한 뒤, 공중에서 점프를 계속 누르고 있으면 날 수 있어요.", 7000); save();
}
{ const wi = winteract; winteract = function (tx, ty) { const p = interAt(tx, ty); if (p) { if (p.type === "crystal") { lightCrystal(p); return true; } if (p.type === "altar") { useAltar(); return true; } if (p.type === "deco") { if (p.kind === "lamp") return false; if (p.kind === "elder") { heal(40); burst(player.x, player.y - 14, 14, ["#c9fff4", "#ffe9a8"], 60, 1, -50); say("🌳 천년 나무에 기대어 숨을 골랐어요. 몸이 가벼워져요.", 2400); return true; } if (p.kind === "bench") { heal(5); say("🪑 의자에 앉아 잠깐 쉬었어요.", 1600); return true; } say(p.msg || { windmill: "풍차가 느긋하게 돌고 있어요. 밀밭이 황금빛이에요.", well: "우물물이 맑고 시원해요. 💧", stall: "갓 딴 과일과 채소가 가득해요.", forge: "화덕이 뜨끈뜨끈해요. 무쇠가 매일 불을 지펴요." }[p.kind], 2200); return true; } if (p.type === "sign") { say("🪧 " + p.name, 2600); return true; } } return wi.call(this, tx, ty); }; }

/* ----- 모코와 피오의 이어지는 부탁 ----- */
const TALE = [
  { by: "모코", n: "모닥불에 넣을 나무", k: "wood", need: 10, unit: "나무", ask: "안녕! 난 모코야. 오늘 밤 모닥불을 피우고 싶은데… 나무 10개만 모아 줄래?", hint: "숲이나 들판의 나무를 베면 나무가 나와!", done: "우와, 이렇게 많이! 고마워. 이건 내가 아끼던 묘목이야.", r: { bells: 150, sapling: 2, xp: 30 } },
  { by: "모코", n: "말랑말랑 소동", k: "slime", need: 5, unit: "슬라임", ask: "큰일이야, 슬라임들이 텃밭에서 통통 튀어 다녀! 다섯 마리만 쫓아내 줘.", hint: "슬라임은 마을 둘레 들판에 자주 나타나.", done: "이제 당근이 무사해! 물약을 나눠 줄게.", r: { bells: 220, potions: 2, xp: 45 } },
  { by: "모코", n: "밤을 지키는 불", k: "fire", need: 1, unit: "모닥불", ask: "마을 밖에 모닥불을 하나 지어 볼래? 불 가까이에는 몬스터가 못 와. 밤에도 안심이야.", hint: "건설(B)에서 모닥불을 골라 마을 밖에 지으면 돼.", done: "따뜻하다! 참, 다리 건너 숲길 끝 유적에 피오라는 탐험가가 와 있어. 가서 인사해 봐!", r: { bells: 200, xp: 45 } },
  { by: "피오", n: "잊혀진 유적의 빛", k: "ruin", need: 1, unit: "유적", ask: "나는 피오, 옛 유적을 찾아다녀요. 저 수정 셋은 만지면 잠깐 빛나는데, 꺼지기 전에 셋을 모두 밝혀야 해요. 도와줄래요?", hint: "가장 먼 수정부터 시작해서 돌면 시간이 넉넉해요. 구르기도 도움이 돼요.", done: "정말 해냈군요! 제단의 날개는 당신 거예요. 언덕에서 날아 보세요.", r: { bells: 300, xp: 80 } },
  { by: "피오", n: "바람산의 골렘", k: "golem", need: 1, unit: "골렘", ask: "북동쪽 바람산 꼭대기에 바위 골렘이 깨어났어요. 땅을 내리칠 때 점프하면 피할 수 있대요. 조심히 다녀와요!", hint: "바닥에 붉은 원이 보이면 점프하거나 구르세요. 물약도 챙기고요.", done: "골렘이 다시 잠들었군요. 온 마을이 고마워할 거예요! 이제 저 산에서 마음껏 날아 보세요. 참, 서쪽 달호수의 누리가 도움을 찾고 있었어요.", r: { bells: 1000, xp: 200, gear: 3, fame: 40 } },
  { by: "누리", n: "달빛 송어", k: "moonfish", need: 1, unit: "달빛 송어", ask: "밤이면 이 호수에 달빛 송어가 올라온다네. 한 마리만 낚아다 주겠나? 달섬의 달문을 만지면 더 잘 잡힐 걸세.", hint: "해가 진 뒤(저녁 7시부터) 호수를 보고 행동 버튼을 누르게. 찌가 흔들릴 때 한 번 더!", done: "오오, 이 은빛! 할아버지가 말하던 그대로야. 남쪽 해변의 소라에게도 들러 보게.", r: { bells: 500, xp: 120, potions: 2 } },
  { by: "소라", n: "반짝이는 조개", k: "shell", need: 6, unit: "조개", ask: "어서 와! 파도가 예쁜 조개를 잔뜩 밀어 올렸어. 가게에 걸 조개 6개만 주워 줄래?", hint: "모래밭을 걷다가 조개 가까이에서 행동 버튼을 눌러. 아침마다 새로 올라와!", done: "너무 예쁘다! 이걸로 새 발을 엮을 거야. 주운 조개는 네가 가져도 돼.", r: { bells: 400, xp: 100 } },
  { by: "소라", n: "꺼진 등대", k: "beacon", need: 1, unit: "등대", ask: "저 등대, 오래전부터 불이 꺼져 있어. 나무 5개면 다시 피울 수 있을 텐데… 부탁해도 돼?", hint: "해변 동쪽 끝 등대 문 앞에서 행동 버튼을 눌러. 나무 5개가 필요해!", done: "불이 켜졌어! 이제 밤바다가 하나도 안 무서워. 정말 고마워, 섬의 등대지기!", r: { bells: 1200, xp: 260, gear: 3, fame: 40 } },
  { by: "피오", n: "하늘의 대왕 용", k: "dragon", need: 1, unit: "대왕 용", ask: "동쪽 들판 끝에 커다란 둥지가 생겼어요! 대왕 용이 내려와 앉았대요. 당신이라면 용과 겨뤄 볼 수 있을 거예요. 물약을 넉넉히 챙겨요!", hint: "붉은 원이 보이면 점프하거나 구르고, 불을 뿜을 때는 옆으로 달려요. 하늘에 떠 있을 때는 닿지 않아요.", done: "정말 이겼군요! 오늘 일은 책의 마지막 장에 크게 적어 둘게요. 용은 며칠 뒤 다시 찾아올 거예요.", r: { bells: 1500, xp: 260, potions: 3, fame: 40, gear: 3 } },
];
const taleQ = () => TALE[S.tale.i] || null, taleReady = () => { const q = taleQ(); return !!q && !!S.tale.on && S.tale.have >= q.need; };
function taleEvent(k, n = 1) {
  const q = taleQ(), t = S.tale; if (!q || !t.on || q.k !== k || t.have >= q.need) return; t.have = Math.min(q.need, t.have + n);
  if (t.have >= q.need) { sfx("gear"); setTimeout(() => say(`✅ ${q.n} — ${q.by}에게 돌아가 이야기해요!`, 3600), k === "ruin" ? 4300 : 600); }
}
function taleTalk(v) {
  const q = taleQ(), t = S.tale; sfx("talk"); v.talk = 4; const sp = (s, d) => say(`${v.e} ${v.name}: ${s}`, d || clamp(1500 + s.length * 75, 2600, 7500));
  if (!q) return sp(v.lines[v.line++ % v.lines.length]);
  if (q.by !== v.name) return S.tale.i < 5 && (v.name === "누리" || v.name === "소라") ? sp(v.lines[v.line++ % v.lines.length]) : sp(`${TALE_AT[q.by]}의 ${q.by}${/[가-힣]/.test(q.by) && (q.by.charCodeAt(q.by.length - 1) - 44032) % 28 ? "이" : "가"} 도움을 찾고 있대요. 한번 가 보세요!`);
  if (!t.on) { t.on = 1; t.have = (q.k === "ruin" && S.ruin) || (q.k === "golem" && S.wcl && S.wcl.wsummit) || (q.k === "dragon" && S.wcl && S.wcl.wnest) || (q.k === "beacon" && S.beacon) ? q.need : 0; save(); renderTale(); return sp(q.ask); }
  if (t.have < q.need) return sp(q.hint);
  const r = q.r; S.bells += r.bells; if (r.sapling) S.inv.sapling = (S.inv.sapling || 0) + r.sapling; if (r.potions) S.potions += r.potions; if (r.fame) addFame(r.fame); if (r.gear) dun.loot.push({ t: "gear", it: genGear(Math.max(4, S.lv + 3), 1, { rar: r.gear }), x: v.x, y: v.y + 40 }); gainXp(r.xp);
  S.tale = { i: t.i + 1, on: 0, have: 0 }; sfx("lvl"); burst(player.x, player.y, 36, ["#ffe27a", "#fff", "#8fce5a", "#ff9ab8"], 130, 1, -30, 1); pAnim("Cheer", 1.2); v.cheerT = 3; hud(); save(); renderTale(); sp(q.done + ` (+${r.bells}벨)`);
}
{ const tk = talk; talk = function (v) { return v.tale ? taleTalk(v) : tk.call(this, v); }; }
{ const qe = qEvent; qEvent = function (type, a, n = 1) { if (type === "mat" && a === "wood") taleEvent("wood", n); if (type === "kill" && a) { if (a.golem) taleEvent("golem"); else if (a.e === "🐀" || /슬라임/.test(a.n)) taleEvent("slime"); } return qe.call(this, type, a, n); }; }
{ const bp = buildPlace; buildPlace = function (tx, ty) { const was = wc(tx, ty), r = bp.call(this, tx, ty); if (was !== CELL.FIRE && wc(tx, ty) === CELL.FIRE) { taleEvent("fire"); if (dun) dun.fires = null; } return r; }; }
const TALE_AT = { 모코: "마을 광장", 피오: "서북쪽 잊혀진 유적 앞", 누리: "서쪽 달호수 낚시터", 소라: "남쪽 해변 조개 가게" };
const TALE_NPC = [
  { name: "모코", e: "🌱", at: [-5, 3], sc: .84, cb: { head: 5, body: 0, legs: 1, hat: 0, cape: 2, cc: 3, hr: 3, sk: 1 }, lines: ["바람산 꼭대기에서 날면 마을이 요만하게 보여!", "모닥불 옆에서 먹는 구운 열매가 제일 맛있어.", "다음엔 어디로 놀러 갈까?"] },
  { name: "피오", e: "📜", at: [RUIN_AT[0] + 8, RUIN_AT[1] + 7], cb: { head: 1, body: 2, legs: 2, hat: 4, cape: 1, cc: 4, hr: 5, sk: 0, prop: "staff" }, lines: ["이 수정들은 바람을 모으던 등대였대요.", "먼 땅에도 이런 유적이 더 있을 거예요.", "기록할 이야기가 하나 늘었네요."] },
  { name: "누리", e: "🎣", at: [-42, 15], cb: { head: 2, body: 1, legs: 1, hat: 2, cape: 0, cc: 2, hr: 6, sk: 1 }, lines: ["물결이 잔잔한 날은 고기도 졸린 법이지.", "밤에는 반딧불이가 길을 밝혀 준다네.", "바다 물고기는 해변 부두에서 잘 잡히지."] },
  { name: "소라", e: "🐚", at: [5, 63], sc: .92, cb: { head: 4, body: 1, legs: 0, hat: 0, cape: 0, cc: 5, hr: 2, sk: 2 }, lines: ["난파선 옆 상자, 열어 봤어?", "부두 끝에서 낚시하면 가끔 상어도 나와!", "바람 고리를 타면 해변 위를 날 수 있어."] },
];
{ const ew = enterWorld; enterWorld = function (...a) {
  const r = ew.apply(this, a), s = WORLD.spawn; if (dun && dun.kind === "world") for (const n of TALE_NPC) { const x = (s.x + n.at[0] + .5) * T, y = (s.y + n.at[1] + .5) * T - 8; dun.vil.push({ ...n, tale: true, fixed: true, x, y, hx: x, hy: y, vx: 0, vy: 0, t: 1e12, talk: 0, line: 0 }); } return r;
}; }

/* ----- 매 프레임 ----- */
let fireT = 0, taleT = 0;
{ const wt = worldTick; worldTick = function (dt) {
  wt.call(this, dt); if (!dun || dun.kind !== "world") return; if ((fireT -= dt) <= 0 || !dun.fires) { fireT = .5; scanFires(); }
  const L = WORLD.cry; if (L) for (let i = 0; i < 3; i++) if (L[i] > 0 && (L[i] -= dt) <= 0) { L[i] = 0; sfx("ui"); }
  if (dun.rocks) dun.rocks = dun.rocks.filter(r => r.q.t > 0);
  if ((taleT -= dt) <= 0) { taleT = .2; renderTale(); }
}; }
{ const de = drawWorldEnts; drawWorldEnts = function (g, P, pz) {
  de.call(this, g, P, pz); if (dun.kind !== "world") return; const near = (p, r) => Math.abs(p.x - camT.x) < r && Math.abs(p.y - camT.z) < r;
  for (let i = 0; i < 3; i++) { const p = cryOf(i); if (!p || !near(p, 34)) continue; const e = ent(p, mkCrystal, g.dyn), t = S.ruin ? CRY_T : WORLD.cry ? WORLD.cry[i] : 0, k = t > 0 ? (t < 2.5 && !S.ruin ? .45 + .55 * Math.abs(Math.sin(t * 6)) : 1) : 0; e.k = (e.k || 0) + (k - (e.k || 0)) * Math.min(1, DT * 12);
    { const al = WORLD.byId.get("waltar"), R = ent(e, () => mkRune(p.x - al.x, p.y - al.y), g.dyn); R.g.position.set(al.x + .5, 0, al.y + .5); R.rm.emissiveIntensity = .05 + e.k * 1.5; }
    e.g.position.set(p.x + .5, 0, p.y + .5); e.cm.emissiveIntensity = .08 + e.k * 1.1; if (e.k > .05) light(p.x + .5, p.y + .5, 7, 0x6ee7ff, 1.4, 1.5 * e.k); if (!S.ruin && t > 0) labelT("💎 " + Math.ceil(t), p.x + .5, p.y + .5, 2.2, "#8fefff"); }
  const a = WORLD.byId.get("waltar"); if (a && near(a, 34)) { const e = ent(a, mkAltar, g.dyn); e.g.position.set(a.x + .5, 0, a.y + .5); e.wing.visible = !S.wing; e.wing.rotation.y = vtime * .8; e.wing.position.y = 1.5 + Math.sin(vtime * 2) * .06; e.dk = (e.dk ?? (S.ruin ? 0 : 1)) + ((S.ruin ? 0 : 1) - (e.dk ?? 1)) * Math.min(1, DT * 2); e.dome.visible = e.dk > .02; e.dome.material.opacity = (.22 + Math.sin(vtime * 3) * .05) * e.dk; e.dome.scale.setScalar(1 + (1 - e.dk) * .8); if (near(a, 12)) labelT(S.ruin && !S.wing ? "✨ 바람의 제단" : "바람의 제단", a.x + .5, a.y + .5, 2.5, "#8fefff"); }
  for (const m of dun.mons) if (m.golem) { const e = ENT.get(m); if (e) e.gm = m; }
  for (const r of dun.rocks || []) { const k = clamp(1 - r.q.t / r.q.t0, 0, 1); if (k < .35) continue; const u = (k - .35) / .65, e = ent(r, () => ({ g: r.fire ? mkFlame(.55) : czModel("rock", .8) }), g.dyn); e.g.position.set((r.x0 + (r.q.x - r.x0) * u) / T, 1.8 + Math.sin(u * Math.PI) * 3.4 - u * 1.6, (r.y0 + (r.q.y - r.y0) * u) / T); if (!r.fire) e.g.rotation.set(u * 7, u * 4, 0); }
  const q = taleQ(); if (q) for (const v of dun.vil) if (v.tale && v.name === q.by && Math.hypot(v.x - P.x, v.y - P.y) < 30 * T) labelT(taleReady() ? "❓" : S.tale.on ? "💬" : "❗", v.x / T, (v.y + 8) / T, 2.75, taleReady() || !S.tale.on ? "#ffd34d" : "#ffffff");
}; }

/* ----- 부탁 알림판(왼쪽 위): 지금 부탁·진행·방향 ----- */
const TBX = document.createElement("button"); TBX.id = "tale"; TBX.hidden = true; $("stage").appendChild(TBX);
TBX.addEventListener("click", () => { const q = taleQ(); if (q) say(`${S.tale.on ? (taleReady() ? `✅ ${q.by}에게 돌아가 이야기해요.` : "💡 " + q.hint) : `❗ ${q.by}가 부탁할 일이 있대요. ${TALE_AT[q.by]}${/터$|게$/.test(TALE_AT[q.by]) ? "" : "으"}로 가 보세요.`}`, 4200); });
function taleGoal() {   // 가야 할 곳(칸)
  const q = taleQ(), s = WORLD.spawn; if (!q) return null; if (S.tale.on && !taleReady()) return q.k === "ruin" ? [s.x + RUIN_AT[0], s.y + RUIN_AT[1]] : q.k === "golem" ? [s.x + PEAK_AT[0], s.y + PEAK_AT[1]] : q.k === "dragon" ? [s.x + NEST_AT[0], s.y + NEST_AT[1]] : q.k === "moonfish" ? [s.x - 64, s.y + 14] : q.k === "shell" ? [s.x + 2, s.y + 67] : q.k === "beacon" ? [s.x + 23, s.y + 67] : null;
  const n = TALE_NPC.find(n => n.name === q.by); return [s.x + n.at[0], s.y + n.at[1]];
}
function renderTale() {
  const q = taleQ(), on = started && !!q && scene === "dun" && dun && dun.kind === "world" && !modal && !buildSel; if (TBX.hidden === on) TBX.hidden = !on; if (!on) return;
  const t = S.tale, g = taleGoal(); let ar = ""; if (g) { const dx = g[0] + .5 - player.x / T, dy = g[1] + .5 - player.y / T, d = Math.hypot(dx, dy); if (d > 4) { const yaw = TPV() ? camYaw : 0, a = Math.atan2(dx * Math.cos(yaw) - dy * Math.sin(yaw), -(dx * Math.sin(yaw) + dy * Math.cos(yaw))); ar = `<i style="transform:rotate(${Math.round(a * 57.3 / 5) * 5}deg)">⬆</i>${Math.round(d)}칸`; } }
  const h = `<b>${taleReady() ? "✅" : t.on ? "🌱" : "❗"} ${t.on ? q.n : q.by + "의 부탁"}</b><span>${taleReady() ? q.by + "에게 가기" : t.on ? `${q.unit} ${t.have}/${q.need}` : "만나러 가기"} ${ar}</span>`; if (TBX.__h !== h) { TBX.__h = h; TBX.innerHTML = h; }
}
