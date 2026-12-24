/* ===== 정예 특기 · 대왕 용 (2026-12-24 "다음 진행") =====
   정예: 마을에서 55칸 넘게 떨어진 곳에서 가끔, 한 번에 하나만 나와요. 특기는 ELAI[ai](m, dt, d, dx, dy) → true면 이번 프레임의 일반 이동·공격을 건너뛰어요.
     m.sk 다음 특기까지 · m.cw 예비 동작(❗) · 맞아서 밀리면(kb) 예비 동작이 끊겨요
   용: 동쪽 들판의 둥지(NEST_AT). 불 뿜기 · 꼬리 치기(점프로 피하기) · 날아올라 내리꽂기 · 체력이 절반 아래면 불비.
     쓰러뜨리면 S.wcl.wnest = 1, 아침을 세 번 맞으면 상자와 함께 돌아와요(S.zn.dd) */
const eShot = (m, a, v, o = {}) => dun.eproj.push({ x: m.x + Math.cos(a) * 16, y: m.y + Math.sin(a) * 16, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 2.4, dmg: Math.round(m.dmg * .7), col: 0xf5d040, ...o });
const eTele = (x, y, r, t, dmg, o = {}) => { const q = { x, y, r, t, t0: t, dmg: Math.round(dmg), ...o }; dun.tele.push(q); return q; };
const eReady = (m, dt) => { if (m.cw > 0) { m.cw -= dt; if (m.cw > 0) return 1; m.cw = 0; const g = m.go; m.go = 0; return g ? 2 : 0; } m.sk -= dt; return m.sk > 0 ? 0 : 3; };   // 0 쉬는 중 · 1 예비 동작 · 2 지금 · 3 쓸 수 있음
const eWind = (m, cw, sk) => { m.cw = cw; m.sk = sk; m.go = 1; m.cd = Math.max(m.cd, cw + .3); return true; };
const ELAI = {
  triple(m, dt, d, dx, dy) {   // 세 번 이어 구르기
    if (m.dashT > 0) return null; const s = eReady(m, dt); if (s === 1) return true;
    if (s === 2) { const l = d || 1; m.dvx = dx / l * 330; m.dvy = dy / l * 330; m.dashT = .4; m.dashHit = false; m.rep = (m.rep || 3) - 1; sfx("dash"); return true; }
    if (m.rep > 0) { m.cw = .3; m.go = 1; return true; } if (s === 3 && d > 45 && d < 230) return eWind(m, .6, 5); return false;
  },
  fan(m, dt, d, dx, dy) {   // 부채꼴 물방울 다섯
    const s = eReady(m, dt); if (s === 1) return true; if (s === 2) { const a = Math.atan2(dy, dx); for (let i = -2; i <= 2; i++) eShot(m, a + i * .24, 185, { col: 0xc88aff }); sfx("orb"); return true; }
    if (s === 3 && d < 260) return eWind(m, .5, 2.8); return false;
  },
  ring(m, dt, d) {   // 거품을 사방으로 두 겹
    const s = eReady(m, dt); if (s === 1) return true; if (s === 2) { for (let i = 0; i < 9; i++) { eShot(m, i * .698, 150, { col: 0x8ae0ff }); eShot(m, i * .698 + .35, 105, { col: 0xffb0c8, life: 3 }); } sfx("orb"); return true; }
    if (s === 3 && d < 190) return eWind(m, .8, 4.6); return false;
  },
  roots(m, dt, d, dx, dy) {   // 땅속 뿌리가 줄지어 솟아요
    const s = eReady(m, dt); if (s === 1) return true; if (s === 2) { const l = d || 1; for (let i = 1; i <= 6; i++) eTele(m.x + dx / l * i * 44, m.y + 8 + dy / l * i * 44, 36, .25 + i * .15, m.dmg * 1.1); shake = Math.max(shake, 3); return true; }
    if (s === 3 && d < 250) return eWind(m, .7, 4.2); return false;
  },
  rain(m, dt, d) {   // 수정 비
    const s = eReady(m, dt); if (s === 1) return true; if (s === 2) { for (let i = 0; i < 5; i++) { const a = i * 1.7 + Math.random(), r = i ? 45 + Math.random() * 55 : 0, q = eTele(player.x + Math.cos(a) * r, player.y + 8 + Math.sin(a) * r, 40, 1 + i * .16, m.dmg * 1.1); (dun.rocks ||= []).push({ q, x0: m.x, y0: m.y }); } return true; }
    if (s === 3 && d < 260) return eWind(m, .7, 4.8); return false;
  },
  vortex(m, dt, d, dx, dy) {   // 끌어당긴 뒤 터지기. 뛰어 있으면 끌려가지 않아요
    const s = eReady(m, dt), P = player; if (s === 1) { if (d > 20 && d < 210 && !(P.air > .2)) tryMove(P, -dx / d * 88 * dt, -dy / d * 88 * dt); if (Math.random() < .6) { const a = Math.random() * 6.283; burst(m.x + Math.cos(a) * 80, m.y + Math.sin(a) * 80, 1, ["#c8f4ee", "#8a8fd0"], 40, .4); } return true; }
    if (s === 2) { eTele(m.x, m.y + 8, 78, .05, m.dmg * 1.4); return true; } if (s === 3 && d < 200) { eTele(m.x, m.y + 8, 78, 1.2, 0, { warn: true }); return eWind(m, 1.2, 5); } return false;
  },
  spiral(m, dt, d) {   // 빙글빙글 도는 불꽃
    if (m.sp > 0) { m.sp -= dt; m.st = (m.st || 0) - dt; if (m.st <= 0) { m.st = .085; m.sa = (m.sa || 0) + .5; eShot(m, m.sa, 135, { col: 0xff8ad0, life: 2.2 }); eShot(m, m.sa + Math.PI, 135, { col: 0xffc06a, life: 2.2 }); } return true; }
    const s = eReady(m, dt); if (s === 1) return true; if (s === 2) { m.sp = 1.3; sfx("orb"); return true; } if (s === 3 && d < 240) return eWind(m, .6, 5.2); return false;
  },
  trick(m, dt, d, dx, dy) {   // 있던 자리에 폭탄을 두고 등 뒤로
    const s = eReady(m, dt); if (s === 1) return true;
    if (s === 2) { const a = Math.atan2(dy, dx), P = player; eTele(m.x, m.y + 8, 62, .9, m.dmg * 1.2); burst(m.x, m.y, 16, ["#ffa848", "#6a4a98", "#fff"], 100, .5); for (const r of [54, 34]) { const x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r; if (!blocked(x, y + 8, 8, 6)) { m.x = x; m.y = y; break; } } for (let i = 0; i < 6; i++) eShot(m, i * 1.047, 120, { col: 0xffa040, life: 1.6 }); m.cd = .7; return true; }
    if (s === 3 && d < 240) return eWind(m, .45, 4.8); return false;
  },
};
{ const a0 = eliteAI; eliteAI = function (m, dt, d, dx, dy, st) {
  if (m.dragon) return dragonAI(m, dt, d, dx, dy);
  const f = m.elite && ELAI[ELITE[m.elite].ai]; if (!f) return a0.call(this, m, dt, d, dx, dy, st); const r = f(m, dt, d, dx, dy); return r === null ? a0.call(this, m, dt, d, dx, dy, st) : r;   // null: 구르는 중은 예전 돌진 코드가 맡아요
}; }
{ const e0 = eliteify; eliteify = function (m, force) { if (!force && dun && (dun.kind !== "world" || dun.mons.some(o => o.elite))) return m; e0.call(this, m, force); if (m.elite && !force && !S.elTip) { S.elTip = 1; setTimeout(() => say("✨ 보라색 이름의 정예 몬스터가 근처에 나타났어요! 강하지만 좋은 장비를 줘요.", 4200), 400); } return m; }; }

/* ---------- 대왕 용 ---------- */
const DR_BR = 1.5, DR_FLY = 1.75;   // 불 뿜는 시간 · 날아 있는 시간
function mkDragonMon(p) { const hp = 760 + S.lv * 60, x = (p.x + .5) * T, y = (p.y + .5) * T; return { e: "🐲", n: "대왕 용", hp, mhp: hp, dmg: 14 + Math.round(S.lv * 1.1), spd: 62, xp: 260 + S.lv * 16, x, y, hx: x, hy: y, cd: 0, flash: 0, kb: 0, kx: 0, ky: 0, boss: true, dragon: true, ai: "dragon", world: true, poi: p.id, tier: 1, dpt: 5, hunt: 330, sk: 1.6, cw: 0, air: 0 }; }
{ const s0 = spawnGuards; spawnGuards = function (p) { if (p.type === "nest") { dun.mons.push(mkDragonMon(p)); return; } return s0.call(this, p); }; }
function dragonAI(m, dt, d, dx, dy) {
  const P = player, home = Math.hypot(P.x - m.hx, P.y - m.hy), rage = m.hp < m.mhp * .5; m.kb = 0;
  if (m.ds === "fly") {   // 날아올랐다가 표시한 자리로
    m.ft += dt; const u = m.ft / DR_FLY; m.air = u < .3 ? 3.4 * smooth01(0, .3, u) : 3.4 * (1 - Math.pow(clamp((u - .8) / .2, 0, 1), 2)); if (u > .3) { const k = smooth01(.3, .85, u); m.x = m.fx + (m.tx - m.fx) * k; m.y = m.fy + (m.ty - m.fy) * k; }
    if (u >= 1) { m.air = 0; m.ds = null; m.x = m.tx; m.y = m.ty; m.sk = rage ? .9 : 1.6; m.cd = .8; shake = Math.max(shake, 8); sfx("kill"); burst(m.x, m.y + 8, 36, ["#d9cfbb", "#ffb02a", "#fff"], 180, .7, 60, .6); wfx("wave", m.x, m.y, { c: 0xffc06a, r: 3, d0: .45 }); drHit(m, 92, 1.5); } return true;
  }
  if (m.ds === "breath") {   // 고개를 천천히 돌리며 불을 뿜어요. 옆으로 달리면 피할 수 있어요
    m.bt -= dt; let a = Math.atan2(dy, dx) - m.ba; a = Math.atan2(Math.sin(a), Math.cos(a)); m.ba += clamp(a, -.85 * dt, .85 * dt); m.bk -= dt;
    if (m.bk <= 0) { m.bk = .055; for (const q of [-1, 1]) eShot(m, m.ba + q * Math.random() * .24, 215 + Math.random() * 40, { fire: 1, life: .95, dmg: Math.round(m.dmg * .55), x: m.x + Math.cos(m.ba) * 46, y: m.y + Math.sin(m.ba) * 46 }); if (Math.random() < .25) sfx("fire"); }
    if (m.bt <= 0) { m.ds = null; m.sk = rage ? 1 : 1.9; } return true;
  }
  if (m.cw > 0) {
    if ((m.cw -= dt) > 0) { if (m.gs === "breath") m.ba = Math.atan2(dy, dx); return true; } const s = m.gs; m.cw = 0; m.gs = null;
    if (s === "breath") { m.ds = "breath"; m.bt = DR_BR; m.bk = 0; }
    else if (s === "tail") { m.sk = rage ? .9 : 1.5; m.tailT = .45; sfx("whirl"); shake = Math.max(shake, 6); wfx("wave", m.x, m.y, { c: 0x8ff0c8, r: 3.2, d0: .4 }); burst(m.x, m.y + 8, 24, ["#cfe8a0", "#d9cfbb"], 160, .5, 40, .6); drHit(m, 100, 1.4); }
    else if (s === "dive") { const L = Math.hypot(P.x - m.hx, P.y - m.hy), k = L > 300 ? 300 / L : 1; m.ds = "fly"; m.ft = 0; m.fx = m.x; m.fy = m.y; m.tx = m.hx + (P.x - m.hx) * k; m.ty = m.hy + (P.y - m.hy) * k; if (blocked(m.tx, m.ty + 8, 8, 6)) { m.tx = m.hx; m.ty = m.hy; } eTele(m.tx, m.ty + 8, 92, DR_FLY, 0, { warn: true }); sfx("whirl"); }
    else if (s === "rain") { m.sk = 1.8; for (let i = 0; i < 7; i++) { const a = i * 2.4, r = i ? 40 + i * 14 : 0, q = eTele(P.x + Math.cos(a) * r, P.y + 8 + Math.sin(a) * r, 44, 1.1 + i * .17, m.dmg * 1.1); (dun.rocks ||= []).push({ q, x0: m.x, y0: m.y, fire: 1 }); } sfx("fire"); }
    return true;
  }
  if (rage && !m.rage) { m.rage = 1; m.sk = .8; shake = Math.max(shake, 8); sfx("whirl"); say("🐲 대왕 용이 화가 났어요! 불비가 쏟아져요!", 2600); burst(m.x, m.y - 20, 40, ["#ff7a2a", "#ffd25a"], 170, .9, -30, 1); }
  if (home > 430) { const l = Math.hypot(m.hx - m.x, m.hy - m.y); m.hp = Math.min(m.mhp, m.hp + m.mhp * .05 * dt); if (m.hp >= m.mhp) m.rage = 0; glide(m, l > 8 ? (m.hx - m.x) / l * 90 : 0, l > 8 ? (m.hy - m.y) / l * 90 : 0, dt, 6); tryMove(m, m.sx * dt, m.sy * dt); return true; }   // 멀리 떠나면 둥지로 돌아가 쉬어요
  if ((m.sk -= dt) > 0) return false; const go = (s, cw) => { m.gs = s; m.cw = cw; m.cd = cw + .4; return true; }, r = Math.random();
  if (d < 92 && r < .55) { eTele(m.x, m.y + 8, 100, .85, 0, { warn: true }); return go("tail", .85); }
  if (rage && m.last !== "rain" && r < .75) { m.last = "rain"; return go("rain", .8); }
  if (d > 230 || (r > .6 && m.last !== "dive")) { m.last = "dive"; return go("dive", .6); }
  m.last = "breath"; m.ba = Math.atan2(dy, dx); return go("breath", .9);
}
function drHit(m, r, k) { const P = player; if (Math.hypot(P.x - m.x, P.y - m.y) >= r) return; if (P.air > .35) fx(P.x, P.y - 30, "점프!", "#9be39b"); else damageP(Math.round(m.dmg * k)); }
{ const h0 = hitMon; hitMon = function (m, k) { if (m.dragon && m.air > 1) return; const r = h0.call(this, m, k); if (m.dragon) m.kb = 0; return r; }; }   // 하늘에 있을 때는 닿지 않아요
{ const q0 = qEvent; qEvent = function (type, a, n = 1) { if (type === "kill" && a && a.dragon) taleEvent("dragon"); return q0.call(this, type, a, n); }; }
{ const w0 = worldTick; worldTick = function (dt) {   // 아침을 세 번 맞으면 둥지로 돌아와요
  w0.call(this, dt); if (!dun || dun.kind !== "world" || !S.wcl) return; if (isNight()) S.zn.dn = 1; else if (S.zn.dn) { S.zn.dn = 0; if (S.wcl.wnest && (S.zn.dd = (S.zn.dd || 0) + 1) >= 3) { S.zn.dd = 0; delete S.wcl.wnest; delete S.wopen.wnestc; const p = WORLD.byId.get("wnest"), c = WORLD.byId.get("wnestc"); if (p) p.spawned = false; if (c) markDirty(c.x, c.y); say("🐲 동쪽 하늘에서 커다란 날갯짓 소리가 들려요. 대왕 용이 둥지로 돌아왔어요.", 4200); save(); } }
}; }

/* ---------- 불꽃: 속은 노랗고 가장자리는 붉게 흩어져요 ---------- */
const FLAME_T = { value: 0 }; let FLAME_M = null;
const flameMat = () => FLAME_M ||= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: FLAME_T },
  vertexShader: "varying vec3 vN, vV, vP; uniform float uT; void main(){ vec3 o = (modelMatrix * vec4(0., 0., 0., 1.)).xyz; vec3 p = position; float n = sin(p.x * 9. + uT * 11. + o.x * 7.) * sin(p.y * 8. - uT * 15. + o.z * 5.) * sin(p.z * 9. + uT * 9.); p *= 1. + n * .22; p.y += max(0., p.y) * .55; vP = p; vN = normalize(normalMatrix * normal); vec4 q = modelViewMatrix * vec4(p, 1.); vV = normalize(-q.xyz); gl_Position = projectionMatrix * q; }",
  fragmentShader: "varying vec3 vN, vV, vP; void main(){ float f = clamp(dot(normalize(vN), vV), 0., 1.); vec3 c = mix(vec3(1.5, .16, .02), vec3(2.1, .75, .08), smoothstep(.25, .7, f)); c = mix(c, vec3(2.6, 2., .8), smoothstep(.68, .98, f)); gl_FragColor = vec4(c, smoothstep(.02, .6, f) * .92); }" });
const mkFlame = (r = .3) => new THREE.Mesh(geo("flame" + r, () => new THREE.SphereGeometry(r, 16, 12)), flameMat());
{ const d0 = drawWorldEnts; drawWorldEnts = function (...a) { FLAME_T.value = vtime % 1000; return d0.apply(this, a); }; }
{ const z0 = zoneName; zoneName = function (px, py) { return Math.hypot(px - WC0 - NEST_AT[0], py - WC0 - NEST_AT[1]) < 13 ? "🐲 용의 둥지" : z0.call(this, px, py); }; }

/* ---------- 둥지 모양: 통나무 둘레, 알 셋, 금화 더미 ---------- */
function mkNest() {
  const L = [], G = [], r = i => crn(i, 7, 77); for (let i = 0; i < 46; i++) { const a = i * .41, k = i % 3, R = 2.05 - k * .12 + r(i) * .2; L.push(czPart(new THREE.CylinderGeometry(.07 + r(i + 50) * .05, .09, 1.5 + r(i + 90) * .6, 6).rotateZ(HALF), [0x7a5236, 0x9a6b42, 0xb98a5a][k], { at: [Math.sin(a) * R, .14 + k * .19 + r(i + 20) * .08, Math.cos(a) * R], r: [(r(i + 30) - .5) * .5, a + (r(i + 40) - .5) * .5, (r(i + 60) - .5) * .35] })); }
  L.push(czCyl(1.95, 2.0, .16, 0xd8b26a, 0, .1, 0, { n: 24 })); for (let i = 0; i < 40; i++) { const a = r(i) * 6.283, q = r(i + 200) * 1.7; L.push(czPart(new THREE.CapsuleGeometry(.025, .4, 2, 5), i % 2 ? 0xe8c880 : 0xc89a50, { at: [Math.sin(a) * q, .2, Math.cos(a) * q], r: [HALF, 0, r(i + 300) * 6] })); }
  for (const [x, z, s, c, d] of [[-.55, -.1, 1, 0x8fe0c0, 0x3fa88a], [.15, -.6, .92, 0xffd8a0, 0xf2743e], [.05, .45, .86, 0xc8b8ff, 0x7a6af5]]) L.push(czPart(new THREE.SphereGeometry(.36 * s, 20, 16), (X, Y, Z) => Math.sin(X * 15 + z * 9) * Math.sin(Y * 13) * Math.sin(Z * 15) > .22 ? new THREE.Color(d) : new THREE.Color(c), { at: [x, .5 * s, z], s: [1, 1.28, 1], r: [z * .3, 0, -x * .3] }));
  for (let i = 0; i < 44; i++) { const a = r(i + 400) * 6.283, q = r(i + 500) * .62; L.push(czPart(new THREE.CylinderGeometry(.085, .085, .03, 9), i % 5 ? 0xf6c84a : 0xffe89a, { at: [.95 + Math.sin(a) * q, .2 + (.62 - q) * .55 * r(i + 600), .1 + Math.cos(a) * q], r: [r(i) * .9, 0, r(i + 1) * .9] })); }
  L.push(...mCrown(.98, .62, .12, .17)); for (const [x, y, z, c] of [[.7, .36, .5, 0xff6a7a], [1.3, .34, .3, 0x5cc8ff], [1.1, .4, -.3, 0x9be36a]]) L.push(czPart(new THREE.OctahedronGeometry(.11), mGlow(c, 1.3), { at: [x, y, z] })); return czDone(L, null, 1);
}
DECO.dnest = () => mkNest();
Object.assign(window.__game, { hitMon: (m, k) => hitMon(m, k), ELAI, dragonAI, mkDragonMon, NEST_AT, wtick: dt => worldTick(dt) });
