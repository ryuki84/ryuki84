/* ===== 무기: 모양 · 동작 · 궤적 (전부 자체 제작, 2026-12-24 사용자: 무기마다 모션과 이펙트가 다르게) =====
   WP[이모지] = { k 이름, cd 공격 간격(초), hs 타격 멈칫, kb 밀치는 힘, combo 3연속, idle 든 자세, run 달리는 자세, shot 원거리, two 양손에 하나씩, both 두 손으로 잡기 }
   combo 한 칸 = { c 동작, m 피해, rc 더 닿는 거리, cone 정면 각도(코사인), hit 맞는 순간(동작의 0~1), fx 덧붙는 효과, hits 나눠 때리기 }
   동작은 열쇠 자세(손 위치·무기 방향·골반·발)만 적으면 wpSolve가 관절을 풀어 클립으로 구워요. 칼끝이 지나간 자리도 그때 기록해서 궤적으로 그려요. */
const WP = {
  "🗡️": { k: "sword", n: "검", cd: .42, hs: .055, kb: 1, idle: "Idle_sword", col: [0xffffff, 0x7fc4ff], sfx: "swing",
    combo: [{ c: "Attack_sword1", m: 1, hit: .42 }, { c: "Attack_sword2", m: 1, hit: .38 }, { c: "Attack_sword3", m: 1.35, rc: 22, cone: .5, hit: .42, fx: "lance" }] },
  "🪓": { k: "axe", n: "도끼", cd: .52, hs: .085, kb: 1.15, idle: "Idle_axe", run: "Run_axe", col: [0xfff0b8, 0xff7a3a], sfx: "swingB",
    combo: [{ c: "Attack_axe1", m: 1.22, cone: .35, hit: .52, fx: "chip" }, { c: "Attack_axe2", m: 1.15, rc: 8, cone: -.2, hit: .5 }, { c: "Attack_axe3", m: 1.75, rc: 8, cone: .1, hit: .66, fx: "split" }] },
  "🔨": { k: "hammer", n: "망치", cd: .68, hs: .13, kb: 1.9, both: 1, idle: "Idle_hammer", run: "Run_hammer", col: [0xfff3d0, 0xd8a86a], sfx: "swingB",
    combo: [{ c: "Attack_hammer1", m: 1.5, rc: 6, cone: .15, hit: .6, fx: "quake" }, { c: "Attack_hammer2", m: 1.4, rc: 12, cone: -.15, hit: .52 }, { c: "Attack_hammer3", m: 2.3, rc: 26, cone: -1, hit: .63, fx: "quake2" }] },
  "🔱": { k: "spear", n: "창", cd: .44, hs: .045, kb: .8, both: 1, idle: "Idle_spear", run: "Run_spear", col: [0xf0fff4, 0x5fe0b0], sfx: "stab",
    combo: [{ c: "Attack_spear1", m: 1, rc: 42, cone: .78, hit: .42, fx: "thrust" }, { c: "Attack_spear2", m: 1.15, rc: 42, cone: .78, hit: .3, hits: [[.3, .55], [.62, .6]], fx: "thrust2" }, { c: "Attack_spear3", m: 1.25, rc: 26, cone: -1, hit: .5 }] },
  "🔪": { k: "dagger", n: "쌍단검", cd: .3, hs: .03, kb: .45, two: 1, idle: "Idle_dagger", col: [0xffffff, 0xd48aff], sfx: "stab",
    combo: [{ c: "Attack_dagger1", m: .8, hit: .3, hits: [[.3, .37], [.58, .37]], fx: "xcut" }, { c: "Attack_dagger2", m: .85, hit: .36, hits: [[.36, .37], [.5, .37]], fx: "xcut" }, { c: "Attack_dagger3", m: 1.3, rc: 8, cone: -1, hit: .3, hits: [[.3, .36], [.5, .36], [.7, .45]], fx: "petal" }] },
  "🪄": { k: "staff", n: "지팡이", cd: .5, hs: .04, kb: .7, idle: "Idle_staff", run: "Run_staff", col: [0xeaf0ff, 0x8fa8ff], sfx: "swing", shot: { kind: "orb", v: 330, m: .95, col: 0x8fa8ff, sz: .85 },
    combo: [{ c: "Attack_staff1", m: 1, hit: .45, fx: "rune" }, { c: "Attack_staff2", m: 1, hit: .45, fx: "rune" }, { c: "Attack_staff3", m: 1.3, hit: .55, fx: "rune2" }] },
  "🏹": { k: "bow", n: "석궁", cd: .5, hs: .035, kb: .8, both: 1, idle: "Idle_bow", run: "Run_bow", col: [0xfffbe0, 0xa8e07a], sfx: "swing", shot: { kind: "arrow", v: 520, m: .85 },
    combo: [{ c: "Attack_bow1", m: 1, hit: .3, fx: "muzzle" }, { c: "Attack_bow2", m: 1, hit: .3, fx: "muzzle" }, { c: "Attack_bow3", m: 1.3, hit: .42, fx: "muzzle3" }] },
};
const WPE = Object.keys(WP), WPALIAS = { sword_1handed: "🗡️", axe_1handed: "🪓", crossbow_1handed: "🏹", staff: "🪄", smith: "🔨" };
const WPK = Object.fromEntries(Object.values(WP).map(w => [w.k, w]));
const wpNow = () => WP[S.eq.weapon && S.eq.weapon.e] || WP["🗡️"];

/* ---------- 모양: 손잡이가 원점, 날이 +y, 날카로운 쪽이 +x ---------- */
const WPG = {
  sword(P, g) { const b = new THREE.LatheGeometry([[0, .15], [.082, .17], [.07, .3], [.074, .66], [.092, .82], [.05, .95], [0, 1.06]].map(q => new THREE.Vector2(...q)), 4).scale(1, 1, .26); P(b, (x, y, z) => czMix(Math.abs(x) < .018 ? 0x9fb4d0 : 0xe4ecf8, 0xffffff, czStep(.4, 1, y) * .8)); P(czRBox(.022, .55, .034, .008), 0x8aa6d6, { at: [0, .46, 0] });
    P(czRBox(.3, .055, .075, .025), 0xf4cc5c, { at: [0, .14, 0] }); for (const s of [-1, 1]) P(czBall(.042, 2), 0xf4cc5c, { at: [s * .155, .165, 0] }); P(czBall(.042, 2), g, { at: [0, .145, .032], s: [1, 1, .6] }); P(new THREE.CylinderGeometry(.027, .031, .24, 10), (x, y) => Math.sin(y * 90) > .2 ? new THREE.Color(0x4a5f9a) : new THREE.Color(0x35457a), { at: [0, .0, 0] }); P(czBall(.046, 2), 0xf4cc5c, { at: [0, -.135, 0] }); },
  axe(P, g) { P(new THREE.CylinderGeometry(.03, .035, 1.06, 9), (x, y) => czMix(0x7a4a2c, 0xb07a48, czStep(-.3, .7, y)), { at: [0, .22, 0] }); for (const y of [-.2, -.1, .0, .1]) P(new THREE.TorusGeometry(.036, .012, 6, 14).rotateX(HALF), 0x5a3626, { at: [0, y, 0] });
    const s = new THREE.Shape(); s.moveTo(-.05, -.1); s.lineTo(.1, -.12); s.quadraticCurveTo(.2, -.2, .27, -.3); s.quadraticCurveTo(.42, -.02, .3, .27); s.quadraticCurveTo(.2, .14, .1, .12); s.lineTo(-.05, .1); P(new THREE.ExtrudeGeometry(s, { depth: .05, bevelEnabled: true, bevelSize: .014, bevelThickness: .018, bevelSegments: 2, curveSegments: 10 }).translate(0, 0, -.025), (x, y) => czMix(0x8a94a8, 0xf4f8ff, czStep(.2, .33, x)), { at: [0, .6, 0] });
    P(new THREE.ConeGeometry(.055, .15, 8).rotateZ(HALF), 0xc9d1de, { at: [-.12, .6, 0] }); P(new THREE.CylinderGeometry(.052, .052, .2, 12), 0xf4cc5c, { at: [0, .6, 0] }); P(czBall(.036, 2), g, { at: [.0, .6, .05] }); P(czBall(.045, 2), 0xf4cc5c, { at: [0, .77, 0] }); P(czBall(.042, 2), 0x5a3626, { at: [0, -.33, 0] }); },
  hammer(P, g) { P(new THREE.CylinderGeometry(.034, .038, 1.36, 9), (x, y) => czMix(0x6d4226, 0xa06c40, czStep(-.4, .8, y)), { at: [0, .22, 0] }); for (const y of [-.36, -.28, .02, .1]) P(new THREE.TorusGeometry(.04, .014, 6, 14).rotateX(HALF), 0xd9502e, { at: [0, y, 0] });
    P(czRBox(.5, .36, .36, .07), (x, y, z, ny) => czMix(0x7f8aa0, 0xc4cede, ny * .5 + .5), { at: [0, .92, 0] }); for (const s of [-1, 1]) { P(czRBox(.1, .44, .44, .05), 0xf4cc5c, { at: [s * .22, .92, 0] }); P(new THREE.CylinderGeometry(.17, .15, .06, 20).rotateZ(HALF), 0xe6ecf6, { at: [s * .295, .92, 0] }); } for (const s of [-1, 1]) P(czBall(.075, 3), g, { at: [0, .92, s * .185], s: [1, 1, .5] }); P(czBall(.06, 2), 0xf4cc5c, { at: [0, 1.13, 0], s: [1, .7, 1] }); P(czBall(.05, 2), 0xf4cc5c, { at: [0, -.48, 0] }); },
  spear(P, g) { P(new THREE.CylinderGeometry(.024, .028, 1.6, 8), (x, y) => czMix(0x3f5a4a, 0x6f9a78, czStep(-.6, .9, y)), { at: [0, .2, 0] }); P(new THREE.LatheGeometry([[0, .98], [.05, 1.0], [.105, 1.13], [.06, 1.32], [0, 1.5]].map(q => new THREE.Vector2(...q)), 4).scale(1, 1, .28), (x, y) => czMix(Math.abs(x) < .02 ? 0x93b8b0 : 0xdff2ec, 0xffffff, czStep(1.1, 1.45, y)));
    for (const s of [-1, 1]) P(new THREE.TorusGeometry(.1, .018, 6, 12, 1.9), 0xf4cc5c, { at: [s * .1, 1.05, 0], r: [0, 0, s > 0 ? -1.9 : 3.14 + .3 - .3] }); P(new THREE.CylinderGeometry(.045, .036, .1, 10), 0xf4cc5c, { at: [0, .98, 0] }); P(czBall(.03, 2), g, { at: [0, 1.04, .03] }); for (const [x, z, l] of [[.03, .03, .2], [-.03, .02, .23], [0, -.04, .18]]) P(new THREE.CapsuleGeometry(.022, l, 3, 6), 0xe0483e, { at: [x, .88 - l / 2, z] }); P(czBall(.034, 2), 0xf4cc5c, { at: [0, -.61, 0] }); },
  dagger(P, g) { const s = new THREE.Shape(); s.moveTo(-.035, 0); s.lineTo(.05, 0); s.quadraticCurveTo(.12, .3, .0, .56); s.quadraticCurveTo(.0, .28, -.035, 0); P(new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .008, bevelThickness: .012, bevelSegments: 1, curveSegments: 8 }).translate(0, 0, -.01), (x, y) => czMix(0xa88ad0, 0xffffff, czStep(-.01, .06, x)), { at: [0, .11, 0] }); P(czRBox(.16, .045, .06, .018), 0xf4cc5c, { at: [.01, .1, 0] }); P(new THREE.CylinderGeometry(.025, .027, .18, 8), 0x4a3560, { at: [0, .0, 0] }); P(czBall(.034, 2), g, { at: [0, -.11, 0] }); },
  staff(P, g) { P(new THREE.CylinderGeometry(.027, .036, 1.34, 8), (x, y) => czMix(0x6d4a34, 0xb58a5c, czStep(-.5, .8, y)), { at: [0, .1, 0], bump: (x, y) => 1 + .0 * y }); P(new THREE.TorusGeometry(.15, .03, 8, 24, 4.6), (x, y) => czMix(0xb58a5c, 0xe0bc84, czStep(.7, 1.1, y)), { at: [0, .92, 0], r: [0, 0, -.72] }); for (const y of [.6, .72]) P(new THREE.TorusGeometry(.036, .014, 6, 14).rotateX(HALF), 0xf4cc5c, { at: [0, y, 0] });
    for (const [x, y, r] of [[-.14, .78, .9], [.15, .8, -.8]]) P(czBall(.05, 2), 0x7ab86a, { at: [x, y, 0], s: [1.5, .45, .8], r: [0, 0, r] }); P(new THREE.OctahedronGeometry(.1, 1), new THREE.Color(g).multiplyScalar(1.7), { at: [0, .93, 0], s: [.85, 1.25, .85] }); P(czBall(.04, 2), 0xf4cc5c, { at: [0, -.58, 0] }); },
  bow(P, g) { P(czRBox(.07, .74, .085, .026), (x, y) => czMix(0x6d4226, 0xa8754a, czStep(-.2, .5, y)), { at: [0, .16, 0] }); P(czRBox(.075, .2, .13, .03), 0x6d4226, { at: [0, -.2, -.03], r: [.25, 0, 0] }); P(czRBox(.032, .56, .02, .006), 0xe8d8b0, { at: [0, .24, .05] });
    for (const s of [-1, 1]) { P(new THREE.TorusGeometry(.3, .026, 6, 14, 1.15), (x, y) => czMix(0x4f7a42, 0x9ac878, czStep(.05, .3, Math.abs(x))), { at: [s * .02, .19, .02], r: [0, 0, s > 0 ? .42 : PI2(.42)] }); P(new THREE.CylinderGeometry(.006, .006, .34, 4), 0xfff6e0, { at: [s * .145, .235, .04], r: [0, 0, s * (HALF - .42)] }); P(czBall(.026, 2), 0xf4cc5c, { at: [s * .29, .315, .02] }); } P(czRBox(.1, .06, .11, .02), 0xf4cc5c, { at: [0, .47, 0] }); P(czBall(.026, 2), g, { at: [0, .1, .06] }); P(new THREE.ConeGeometry(.03, .1, 6), 0xdfe6f0, { at: [0, .6, .065] }); },
};
const PI2 = a => Math.PI - 1.15 - a;
const WGEM = [0xb8c4d8, 0x6fa8ff, 0xffd34d, 0xff8a2b, 0x5be37d, 0xff8a3a];
function wpModel(e, rar = 0, k = 1) {
  if (WPALIAS[e]) { if (e === "smith") k = .62; e = WPALIAS[e]; } const w = WP[e] || WP["🗡️"], gem = w.k === "staff" ? [0x8fd0ff, 0x7fa8ff, 0xffc85a, 0xff8a5a, 0x7af0a0, 0xff7a2a][rar] || 0x8fd0ff : WGEM[rar] || WGEM[0];
  const g = geo("wp" + w.k + rar, () => { const L = []; WPG[w.k]((q, c, o) => L.push(czPart(q, rar === 5 ? drC(c) : c, o)), gem); if (rar === 5) L.push(...drTrim(w.k)); return czMerge(L); });
  const mt = toonPatch(TOON({ vertexColors: true, gradientMap: gradTex })); mt.userData.own = 1; if (COZY) { mt.roughness = .42; mt.metalness = .12; if (rar >= 3) { mt.emissive.setHex(WGEM[rar]); mt.emissiveIntensity = .16; } }
  const m = new THREE.Mesh(g, mt), o = new THREE.Group(); m.castShadow = true; o.add(m); o.scale.setScalar(k); o.name = "wp_" + w.k; return o;
}
function wpShield(rar = 0) {   // 손등 바깥을 보는 둥근 방패
  const c = [0x9a6a42, 0x4f7fc8, 0x8a5ad0, 0xd9502e, 0x3faa62, 0x1f9a80][rar] || 0x9a6a42, g = geo("wpsh" + rar, () => { const L = [], P = (q, col, o) => L.push(czPart(q, col, o)); P(new THREE.SphereGeometry(.62, 26, 8, 0, Math.PI * 2, 0, .5).scale(1, .8, 1).translate(0, -.45, 0), (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x); return r > .15 && Math.abs(Math.sin(a * 2)) < .22 ? new THREE.Color(0xfff2d8) : czMix(c, 0xffffff, .12 * Math.sin(a * 8) * (rar ? 0 : 1)); }); P(new THREE.TorusGeometry(.297, .03, 8, 30).rotateX(HALF), rar ? 0xf4cc5c : 0xc9d1de, { at: [0, -.015, 0] }); P(czBall(.075, 3), rar ? 0xf4cc5c : 0xc9d1de, { at: [0, .045, 0], s: [1, .7, 1] }); P(czBall(.035, 2), WGEM[rar], { at: [0, .09, 0] }); return czMerge(L); });
  const mt = toonPatch(TOON({ vertexColors: true, side: THREE.DoubleSide, gradientMap: gradTex })); mt.userData.own = 1; if (COZY) mt.roughness = .45; const m = new THREE.Mesh(g, mt), o = new THREE.Group(); m.castShadow = true; m.rotation.set(HALF, 0, 0); m.position.set(0, 0, .09); o.add(m); o.name = "wp_shield"; return o;
}

/* ---------- 동작 ----------
   손은 가슴 중심 원통 좌표: a 방향(도, 0 앞 · + 왼쪽), r 거리, h 어깨 기준 높이. 무기 방향 w·e(도), 날 방향 q(0 내려찍기 · 90 왼쪽으로 베기 · -90 오른쪽으로 베기)
   골반: y 높이, z 앞뒤, t 돌림, p 숙임 / 가슴 더하기: ct, cp / 머리: ht, hp / 왼손: b·s·j(방향·거리·높이), 왼손 무기: v·u·i / k 왼손이 잡는 자루 위치 / 발: lx lz ly, rx rz ry */
const WBASE = { y: 0, z: 0, t: 0, p: 0, ct: 0, cp: 0, cr: 0, ht: 0, hp: 0, a: -55, r: .36, h: -.24, w: 0, e: 60, q: 0, b: 60, s: .34, j: -.3, v: 0, u: 30, i: 0, k: 0, lx: .15, lz: .1, ly: 0, rx: -.16, rz: -.1, ry: 0 };
const WST = {
  sword: { t: -26, cp: 4, v: 24, u: 88, i: 90, a: -52, r: .4, h: -.24, w: -12, e: 58, q: 20, b: 42, s: .36, j: -.2, lz: .13, rz: -.12, y: -.03 },
  axe: { t: -20, a: -58, r: .42, h: -.16, w: -34, e: 74, q: 0, v: 20, u: 88, i: 90, b: 62, s: .34, j: -.3, lz: .1, rz: -.12, y: -.02 },
  hammer: { t: -22, a: -34, r: .34, h: -.14, w: -72, e: 62, q: 0, k: -.32, lx: .18, rx: -.2, lz: .12, rz: -.13, y: -.04 },
  spear: { t: -46, a: -30, r: .34, h: -.3, w: 8, e: 14, q: 90, k: .38, lz: .2, rz: -.18, lx: .13, y: -.05 },
  dagger: { t: -12, cp: 12, a: -30, r: .44, h: -.16, w: 28, e: 28, q: 60, b: 34, s: .42, j: -.22, v: -28, u: 28, i: -60, lz: .16, rz: -.16, y: -.09 },
  staff: { v: 24, u: 88, i: 90, t: -16, a: -64, r: .5, h: -.2, w: -40, e: 82, q: 0, b: 56, s: .36, j: -.28, lz: .08, rz: -.08 },
  bow: { t: -30, a: -14, r: .32, h: -.16, w: 10, e: -14, q: 90, k: .24, lz: .16, rz: -.14, y: -.02 },
};
/* [이름, 자세 바탕, 길이, 열쇠들([시각, 바뀌는 값, 빠르기]), 궤적 구간] 빠르기: i 점점 빠르게 · o 점점 느리게 · 없으면 부드럽게 */
const WMO = [
  ["Attack_sword1", "sword", .46, [[.11, { t: -52, a: -112, r: .4, h: .3, w: -140, e: 58, q: 45, z: -.04, cp: -4 }], [.17, { t: -14, a: -46, r: .56, h: .2, w: -66, e: 38, z: .04 }, "i"], [.22, { t: 18, a: 14, r: .58, h: -.04, w: 26, e: -2, cp: 10, lz: .28, y: -.07 }, "l"], [.28, { t: 38, a: 62, r: .48, h: -.28, w: 118, e: -30, z: .08 }, "o"], [.46, { t: 30, a: 60, w: 126, r: .44, h: -.24, e: -20, z: .05 }]], [.12, .3]],
  ["Attack_sword2", "sword", .46, [[.0, { t: 34, a: 60, r: .44, h: -.14, w: 128, e: 0, q: -90, lz: .24 }], [.09, { t: 46, a: 70, r: .42, h: -.04, w: 160, e: 8 }], [.15, { t: 14, a: 14, r: .58, h: 0, w: 52, e: 6 }, "i"], [.2, { t: -14, a: -40, r: .6, w: -40, e: 2, z: .06 }, "l"], [.27, { t: -48, a: -92, r: .54, h: .04, w: -138, e: 8, rz: -.2 }, "o"], [.46, { t: -44, a: -88, r: .46, w: -120, e: 25, h: -.05, q: -60 }]], [.1, .29]],
  ["Attack_sword3", "sword", .54, [[.14, { t: -64, a: -104, r: .34, h: -.02, w: -2, e: 6, q: 90, z: -.1, b: 10, s: .46, j: .02, rz: -.22, y: -.06 }], [.23, { t: 34, a: -6, r: .64, h: .02, w: 0, e: 0, z: .2, b: 120, s: .4, j: -.1, lz: .44, rz: -.34, y: -.13, cp: 10 }, "i"], [.38, { z: .22 }], [.54, { z: .06, t: 0, a: -30, r: .46, h: -.12, e: 35, y: -.04, lz: .2, rz: -.14, cp: 2 }]], [.15, .3]],
  ["Attack_axe1", "axe", .56, [[.19, { t: -34, a: -34, r: .24, h: .5, w: -14, e: 176, p: -8, cp: -10, y: .02, z: -.05 }], [.27, { t: 8, a: -10, r: .56, h: .22, w: -4, e: 52, p: 4 }, "i"], [.32, { t: 20, a: 4, r: .52, h: -.38, w: 4, e: -34, p: 10, cp: 22, y: -.14, z: .1, lz: .28 }, "l"], [.44, { h: -.4, e: -38 }], [.56, { p: 0, cp: 4, y: -.03, z: 0, h: -.2, e: 30, r: .4, t: 0 }]], [.2, .36]],
  ["Attack_axe2", "axe", .58, [[.18, { t: -70, a: -96, r: .44, h: -.08, w: -170, e: 4, q: 90, b: -20, s: .4, j: -.1, z: -.05, y: -.06 }], [.26, { t: -8, a: -30, r: .6, w: -40, e: -2 }, "i"], [.33, { t: 48, a: 34, r: .58, w: 80, e: 0, z: .07, rz: -.02, b: 90 }, "l"], [.4, { t: 76, a: 66, r: .48, w: 160, e: 8 }, "o"], [.58, { t: 60, w: 165, e: 25 }]], [.19, .42]],
  ["Attack_axe3", "axe", .7, [[.12, { y: -.17, p: 12, a: -50, h: -.05, e: 150, t: -20 }], [.28, { y: .36, p: -14, cp: -12, a: -14, r: .22, h: .56, w: -4, e: 184, lx: .14, lz: .02, ly: .34, rx: -.14, rz: -.2, ry: .44, b: 26, s: .3, j: .46 }, "o"], [.39, { y: .16, p: 6, r: .54, h: .24, e: 60, ly: .16, ry: .2 }, "i"], [.45, { y: -.22, p: 22, cp: 24, a: 0, r: .5, h: -.42, e: -44, z: .14, ly: 0, ry: 0, lz: .32, rz: -.26, b: 60, j: -.2 }, "l"], [.58, { e: -46 }], [.7, { y: -.04, p: 0, cp: 4, z: 0, h: -.2, e: 40, r: .4 }]], [.28, .5]],
  ["Attack_hammer1", "hammer", .74, [[.27, { t: -16, a: -14, r: .22, h: .5, w: -8, e: 178, p: -12, cp: -12, y: .03, z: -.06 }], [.37, { t: 2, a: -4, r: .5, h: .26, w: 0, e: 66, p: 2, cp: 0 }, "i"], [.44, { t: 8, a: 0, r: .5, h: -.36, e: -26, p: 16, cp: 26, y: -.18, z: .1, lz: .28 }, "l"], [.6, { e: -27 }], [.74, { p: 0, cp: 6, y: -.05, z: 0, h: -.16, e: 40, r: .38 }]], [.28, .47]],
  ["Attack_hammer2", "hammer", .74, [[.24, { t: -78, a: -50, r: .4, h: -.14, w: -165, e: -6, q: 90, y: -.1, z: -.05 }], [.34, { t: -10, a: -16, r: .52, w: -50, e: -2 }, "i"], [.42, { t: 44, a: 14, r: .52, w: 58, e: 2, z: .07 }, "l"], [.52, { t: 88, a: 34, r: .42, w: 160, e: 12, h: -.02, rz: .02 }, "o"], [.74, { t: 70, w: 170, e: 60 }]], [.25, .54]],
  ["Attack_hammer3", "hammer", .92, [[.16, { y: -.2, p: 16, a: -20, h: -.2, e: 140 }], [.38, { y: .56, p: -18, cp: -16, a: -8, r: .2, h: .55, w: 0, e: 190, ly: .5, ry: .62, lz: 0, rz: -.2 }, "o"], [.5, { y: .3, p: 6, r: .5, h: .28, e: 70, ly: .26, ry: .34 }, "i"], [.58, { y: -.24, p: 22, cp: 30, a: 0, r: .5, h: -.38, e: -30, z: .12, ly: 0, ry: 0, lx: .24, rx: -.26, lz: .16, rz: -.16 }, "l"], [.76, { e: -31 }], [.92, { y: -.05, p: 0, cp: 6, z: 0, h: -.16, e: 40, r: .38 }]], [.38, .62]],
  ["Attack_spear1", "spear", .46, [[.12, { t: -70, a: -62, r: .34, h: -.22, w: 2, e: 4, k: .5, z: -.1 }], [.19, { t: 12, a: -4, r: .6, h: -.12, w: 0, e: 1, k: .06, z: .16, lz: .38, rz: -.32, y: -.11, cp: 8 }, "i"], [.28, { z: .17 }], [.46, { t: -40, a: -30, r: .34, h: -.28, e: 10, k: .36, z: 0, lz: .2, rz: -.18, y: -.05, cp: 0 }]], [.12, .24]],
  ["Attack_spear2", "spear", .52, [[.08, { t: -62, a: -50, r: .34, h: -.02, w: 4, e: -6, k: .46 }], [.15, { t: 6, a: -4, r: .6, h: .1, w: 0, e: 6, k: .06, z: .1, lz: .34 }, "i"], [.24, { t: -58, a: -46, r: .34, h: -.3, w: 0, e: -4, k: .46, z: .04 }], [.32, { t: 16, a: -2, r: .62, h: -.26, w: 0, e: -10, k: .06, z: .2, y: -.14, lz: .42 }, "i"], [.4, { z: .2 }], [.52, { t: -40, a: -30, r: .34, h: -.28, e: 10, k: .36, z: 0, lz: .2, y: -.05 }]], [.08, .38]],
  ["Attack_spear3", "spear", .62, [[.14, { t: -80, a: -20, r: .44, h: -.06, w: -120, e: 0, q: 90, k: -.3, y: -.12 }], [.44, { t: 262, a: -8, r: .56, h: 0, w: 246, e: 2, y: -.08, lx: .2, lz: .02, rx: -.2, rz: -.02 }, "l"], [.52, { t: 300, w: 300 }, "o"], [.62, { t: 314, w: 358, e: 12, k: .3, h: -.2 }]], [.15, .5]],
  ["Attack_dagger1", "dagger", .36, [[.06, { t: -30, a: -92, r: .5, h: .16, w: -110, e: 24, q: 60, b: 92, s: .46, j: .1 }], [.12, { t: 22, a: 24, r: .56, h: -.1, w: 60, e: -10, z: .08, v: 120, u: 20, i: -60 }, "i"], [.2, { t: -22, a: 46, r: .44, h: -.22, w: 100, e: -10, b: -26, s: .56, j: -.08, v: -64, u: -8, z: .13, lz: .3 }, "l"], [.26, { b: -46, s: .46, j: -.2, v: -110 }, "o"], [.36, { t: -12, a: 10, w: 60, h: -.16, b: 0, v: -60, z: .02, lz: .16 }]], [.05, .27]],
  ["Attack_dagger2", "dagger", .36, [[.08, { t: 0, cp: 24, y: -.17, a: -62, r: .46, h: -.42, w: -50, e: -40, q: 150, b: 62, s: .46, j: -.42, v: 50, u: -40, i: -150 }], [.15, { a: 6, r: .56, h: .04, w: 10, e: 24, b: -6, s: .56, j: .04, v: -10, u: 24, cp: 4, y: -.03, z: .1 }, "i"], [.21, { a: 40, r: .44, h: .32, w: 44, e: 74, b: -40, s: .44, j: .32, v: -44, u: 74, y: .05 }, "o"], [.36, { a: -20, h: -.1, w: 20, e: 34, b: 24, j: -.14, v: -20, u: 34, y: -.07, z: 0 }]], [.07, .24]],
  ["Attack_dagger3", "dagger", .48, [[.08, { t: -50, a: -60, r: .5, h: 0, w: -120, e: 4, q: 90, b: 60, s: .5, j: 0, v: 30, u: 4, i: 90, y: -.14 }], [.34, { t: 330, a: -76, r: .58, h: .06, w: 264, e: 6, b: 76, s: .58, j: .06, v: 414, u: 6, y: .04, lx: .1, rx: -.1, lz: .04, rz: -.04, ly: .05, ry: .05 }, "l"], [.4, { t: 352, w: 300, v: 440, ly: 0, ry: 0 }, "o"], [.48, { t: 348, w: 380, v: 340, a: -36, b: 36, e: 28, u: 28, h: -.16, j: -.2, r: .44, s: .42 }]], [.08, .42]],
  ["Attack_staff1", "staff", .54, [[.17, { t: -44, a: -70, r: .32, h: .12, w: -20, e: 118, cp: -6, z: -.04, b: 10, s: .42, j: -.05 }], [.25, { t: 16, a: -6, r: .6, h: .06, w: 0, e: 24, cp: 8, z: .1, lz: .26, b: 100, s: .4, j: -.1 }, "i"], [.38, { z: .1, e: 20 }], [.54, { t: -10, a: -44, r: .42, h: -.16, w: 0, e: 78, z: 0, cp: 0, lz: .1 }]], [.17, .28]],
  ["Attack_staff2", "staff", .54, [[.16, { t: 48, a: 52, r: .4, h: -.05, w: 100, e: 40, q: -90, b: 80, j: -.2 }], [.25, { t: -12, a: -14, r: .6, h: .06, w: -4, e: 24, z: .08, lz: .24 }, "i"], [.38, { e: 22 }], [.54, { t: -14, a: -46, r: .42, h: -.16, w: 0, e: 78, z: 0, lz: .1 }]], [.15, .28]],
  ["Attack_staff3", "staff", .72, [[.3, { t: 0, a: -22, r: .28, h: .54, w: 0, e: 92, y: .08, b: 24, s: .34, j: .52, cp: -14, hp: -14, ly: .0 }], [.4, { t: 8, a: -4, r: .6, h: .1, w: 0, e: 14, cp: 16, y: -.12, z: .14, lz: .34, rz: -.24, b: 14, s: .56, j: .02, hp: 0 }, "i"], [.56, { e: 12 }], [.72, { t: -14, a: -46, r: .42, h: -.16, e: 78, cp: 0, y: 0, z: 0, lz: .1, b: 56, s: .36, j: -.28 }]], [.28, .44]],
  ["Attack_bow1", "bow", .46, [[.1, { t: -34, a: 2, r: .4, h: -.02, w: 0, e: 0, hp: 4, lz: .2 }], [.14, {}], [.18, { r: .28, h: .03, e: 16, z: -.05, cp: -8 }, "o"], [.3, { r: .4, h: -.03, e: 0, z: 0, cp: 0 }], [.46, { h: -.12, e: -8 }]], null],
  ["Attack_bow2", "bow", .46, [[.1, { t: 24, a: -16, r: .4, h: -.1, w: 0, e: 0, lx: .12, lz: -.04, rx: -.2, rz: .14 }], [.14, {}], [.18, { r: .28, e: 18, t: 12, cp: -6 }, "o"], [.3, { r: .38, e: 0, cp: 0 }], [.46, { t: -20, h: -.14, e: -8 }]], null],
  ["Attack_bow3", "bow", .66, [[.22, { t: -40, a: 2, r: .4, h: .0, w: 0, e: 2, y: -.24, lz: .26, rz: -.28, hp: 4 }], [.27, {}], [.32, { r: .26, h: .08, e: 26, z: -.09, cp: -14 }, "o"], [.48, { r: .38, e: 0, cp: 0, z: -.03 }], [.66, { y: -.03, h: -.14, e: -10, lz: .16, rz: -.14, z: 0 }]], null],
];
const WTRAIL = {}, WREACH = { sword: [.3, 1.42], axe: [.35, 1.2], hammer: [.55, 1.4], spear: [.75, 1.8], dagger: [.1, .95], staff: [.6, 1.3], bow: [0, .1] };
function wpMotions() {   // 열쇠 자세 → 클립(전신·윗몸만) + 궤적. 모델을 불러온 뒤 한 번만 구워요
  const V = THREE.Vector3, Q = THREE.Quaternion, root = THREE.SkeletonUtils.clone(KAY.src.rogue), N = {}, RAD = Math.PI / 180; root.position.set(0, 0, 0); root.scale.setScalar(1); root.traverse(o => { if (o.name && !N[o.name]) N[o.name] = o; }); kitRig(N); root.updateMatrixWorld(true);
  const wq = o => o.getWorldQuaternion(new Q()), wp = o => o.getWorldPosition(new V()), BN = ["hips", "spine", "chest", "head", "upperarml", "lowerarml", "wristl", "handl", "upperarmr", "lowerarmr", "wristr", "handr", "upperlegl", "lowerlegl", "footl", "upperlegr", "lowerlegr", "footr"];
  const R = {}; for (const n of BN) R[n] = { w: wq(N[n]), l: N[n].quaternion.clone() }; const slot = { l: N.handslotl.quaternion.clone(), r: N.handslotr.quaternion.clone() };
  const dir = (a, e) => new V(Math.sin(a * RAD) * Math.cos(e * RAD), Math.sin(e * RAD), Math.cos(a * RAD) * Math.cos(e * RAD)), eul = (x, y, z = 0) => new Q().setFromEuler(new THREE.Euler(x * RAD, y * RAD, z * RAD, "YXZ"));
  const rdir = { upperarml: new V(1, 0, 0), lowerarml: new V(1, 0, 0), upperarmr: new V(-1, 0, 0), lowerarmr: new V(-1, 0, 0), upperlegl: new V(0, -1, 0), lowerlegl: new V(0, -1, 0), upperlegr: new V(0, -1, 0), lowerlegr: new V(0, -1, 0) };
  for (const k in rdir) { const c = N[k.replace("upper", "lower")] !== N[k] ? N[k.replace("upper", "lower")] : N[k.startsWith("lowerarm") ? "hand" + k.slice(-1) : "foot" + k.slice(-1)]; rdir[k] = wp(c).sub(wp(N[k])).normalize(); }
  const setW = (n, q) => { N[n].quaternion.copy(wq(N[n].parent).invert().multiply(q)); N[n].updateMatrixWorld(true); }, aim = (n, d, f) => setW(n, f.clone().multiply(new Q().setFromUnitVectors(rdir[n], d.clone().applyQuaternion(f.clone().invert()))).multiply(R[n].w));
  const ik = (A, B, l1, l2, tgt, pole, f) => { const p0 = wp(N[A]), d = tgt.clone().sub(p0), L = clamp(d.length(), Math.abs(l1 - l2) + .02, l1 + l2 - .004); d.normalize(); const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), s = Math.sqrt(1 - c * c), n = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(), u = d.clone().multiplyScalar(c).addScaledVector(n, s).normalize(); aim(A, u, f); const t2 = p0.clone().addScaledVector(d, L).sub(wp(N[B])).normalize(); aim(B, t2, f); };
  const hold = (s, w, e, q) => { const y = dir(w, e), dn = dir(w, e - 90), lf = dir(w + 90, 0), x = dn.multiplyScalar(Math.cos(q * RAD)).addScaledVector(lf, Math.sin(q * RAD)).normalize(), z = new V().crossVectors(x, y); setW("hand" + s, new Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)).multiply(slot[s].clone().invert())); return y; };
  const arm2 = .26 + .074 + .09, SH = 1.222 - 1.088;
  const pose = (o, W) => { for (const n of BN) N[n].quaternion.copy(R[n].l); N.hips.position.set(0, .566 + o.y, o.z); N.hips.quaternion.copy(eul(o.p, o.t)); const h2 = eul(o.cp / 2, o.ct / 2, o.cr / 2); N.spine.quaternion.copy(h2); N.chest.quaternion.copy(h2); root.updateMatrixWorld(true);
    setW("head", eul(o.hp + (o.p + o.cp) * .35, o.ht + (o.t + o.ct > 100 ? o.t + o.ct : (o.t + o.ct) * .25)));
    const f = wq(N.chest), c0 = wp(N.chest).add(new V(0, SH, 0).applyQuaternion(f)), at = (a, r, h) => new V(Math.sin(a * RAD) * r, h, Math.cos(a * RAD) * r).applyQuaternion(f).add(c0);
    ik("upperarmr", "lowerarmr", .242, arm2, at(o.a, o.r, o.h), new V(-.7, -1, -.35).applyQuaternion(f), f); const y = hold("r", o.w, o.e, o.q), sr = wp(N.handslotr);
    if (W.both) { ik("upperarml", "lowerarml", .242, arm2, sr.clone().addScaledVector(y, o.k), new V(.7, -1, -.35).applyQuaternion(f), f); setW("handl", wq(N.lowerarml).multiply(R.wristl.l).multiply(R.handl.l)); } else { ik("upperarml", "lowerarml", .242, arm2, at(o.b, o.s, o.j), new V(.7, -1, -.35).applyQuaternion(f), f); }
    const y2 = !W.both ? hold("l", o.v, o.u, o.i) : null, fy = eul(0, 0);
    for (const [s, x, z, up] of [["l", o.lx, o.lz, o.ly], ["r", o.rx, o.rz, o.ry]]) { ik("upperleg" + s, "lowerleg" + s, .28, .254, new V(x, .146 + up, z), new V(s === "l" ? .22 : -.22, 0, 1).applyQuaternion(o.t > 100 ? N.hips.quaternion : fy), fy); setW("foot" + s, eul(up * 60, s === "l" ? 8 : -14).multiply(R["foot" + s].w)); }
    return { r: [sr, y], l: W.two ? [wp(N.handslotl), y2] : null }; };
  const E = { i: x => x * x, o: x => 1 - (1 - x) * (1 - x), l: x => x }, sm = x => x * x * (3 - 2 * x);
  const bake = (name, wk, len, keys, tw, start) => {
    const W = Object.values(WP).find(q => q.k === wk), S0 = { ...WBASE, ...WST[wk] }, L = []; let cur = { ...S0 }; if (!keys[0] || keys[0][0] > 0) L.push([0, cur]); for (const [t, d, e] of keys) { cur = { ...cur, ...d }; L.push([t, cur, e]); }
    const n = Math.max(2, Math.ceil(len * 60)), T = [], tr = {}, hp = [], up = []; for (const b of BN) tr[b] = []; const TR = { r: [], l: [] };
    const mix = t => { let j = 1; while (j < L.length - 1 && t > L[j][0]) j++; const a = L[j - 1], b = L[j] || a, u = b === a ? 0 : (E[b[2]] || sm)(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)), o = {}; for (const k in a[1]) o[k] = a[1][k] + (b[1][k] - a[1][k]) * u; return o; };
    for (let i = 0; i <= n; i++) { const t = i / n * len; pose(mix(t), W); T.push(t); for (const q of BN) tr[q].push(...N[q].quaternion.toArray()); hp.push(...N.hips.position.toArray()); up.push(...N.hips.quaternion.clone().multiply(N.spine.quaternion).toArray());
    }
    if (tw) for (let t = Math.max(0, tw[0] - .01); t <= tw[1] + .01; t += 1 / 200) { const g = pose(mix(t), W); for (const s of ["r", "l"]) if (g[s]) { const [p0, d] = g[s], B = WREACH[wk]; TR[s].push([t / len, p0.clone().addScaledVector(d, B[0]).multiplyScalar(KAY.sc), p0.clone().addScaledVector(d, B[1]).multiplyScalar(KAY.sc)]); } }
    const mk = (nm, tracks) => { const c = new THREE.AnimationClip(nm, len, tracks); c.userData = { own: 1 }; KAY.clips[nm] = c; }, qt = (b, v = tr[b]) => new THREE.QuaternionKeyframeTrack(b + ".quaternion", T, v);
    mk(name, [new THREE.VectorKeyframeTrack("hips.position", T, hp), ...BN.map(b => qt(b))]); mk(name + "~u", BN.filter(b => !/^(hips|upperleg|lowerleg|foot)/.test(b)).map(b => qt(b, b === "spine" ? up : tr[b])));
    if (tw) WTRAIL[name] = { len, tw, L: ["r", "l"].filter(s => TR[s].length > 2).map(s => trailGeo(TR[s])) };
    return { T, tr, up };
  };
  for (const m of WMO) bake(m[0], m[1], m[2], m[3], m[4]);
  const RUN = kitClip("Running_A"), LEG = /^(hips|upperleg|lowerleg|foot|toes)/; KAY.clips["Running_A~l"] = Object.assign(new THREE.AnimationClip("Running_A~l", RUN.duration, RUN.tracks.filter(t => LEG.test(t.name))), { userData: { own: 1 } });
  for (const k in WST) {   // 든 자세(숨쉬기) + 두 손 무기는 달리는 자세
    const s = WST[k], h = s.h ?? WBASE.h, j = s.j ?? WBASE.j, y = s.y || 0; bake("Idle_" + k, k, 2, [[0, {}], [1, { h: h + .018, j: j + .018, y: y + .012, cp: (s.cp || 0) - 2, e: (s.e ?? 60) + 2.5 }], [2, { ...WBASE, ...s }]], null);
    const W = Object.values(WP).find(q => q.k === k); if (W.run) { const RP = { axe: { t: 0, p: 4, a: -60, r: .4, h: -.14, w: -62, e: 58 }, hammer: { t: 0, p: 6, a: -34, r: .34, h: -.1, w: -84, e: 46 }, spear: { t: 0, p: 8, a: -48, r: .4, h: -.3, w: 24, e: -6, k: .4 }, staff: { t: 0, p: 6, a: -62, r: .42, h: -.28, w: -10, e: 34 }, bow: { t: 0, p: 6, a: -16, r: .34, h: -.2, w: 30, e: 12 } }[k], d = RUN.duration;
      const a = bake("tmp_run", k, d, [[0, { ...RP }], [d / 4, { ...RP, h: RP.h + .03, e: RP.e + 4 }], [d / 2, { ...RP }], [d * .75, { ...RP, h: RP.h + .03, e: RP.e + 4 }], [d, { ...RP }]], null), keep = RUN.tracks.filter(t => LEG.test(t.name) || (!W.both && /^(upperarml|lowerarml|wristl|handl)/.test(t.name)));
      KAY.clips[W.run] = Object.assign(new THREE.AnimationClip(W.run, d, [...keep, ...KAY.clips["tmp_run~u"].tracks.filter(t => !keep.some(q => q.name === t.name))]), { userData: { own: 1 } }); delete KAY.clips.tmp_run; delete KAY.clips["tmp_run~u"]; } }
}
/* 궤적: 칼끝과 손잡이 쪽이 지나간 자리를 잇는 띠. uT(동작의 지금 시각)보다 뒤처진 만큼 옅어져요 */
function trailGeo(L) { const P = [], A = [], I = []; const M = 5; L.forEach(([t, a, b], i) => { for (let j = 0; j <= M; j++) { const s = j / M; P.push(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, a.z + (b.z - a.z) * s); A.push(t, s); if (i && j) { const q = i * (M + 1) + j; I.push(q - M - 2, q - M - 1, q - 1, q - 1, q - M - 1, q); } } }); const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("ts", new THREE.Float32BufferAttribute(A, 2)); g.setIndex(I); g.userData.shared = 1; return g; }
function trailMat(w) { const c = w.col.map(v => new THREE.Color(v)), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: { value: 0 }, uW: { value: { hammer: .42, axe: .4, dagger: .3, spear: .45 }[w.k] || .34 }, uA: { value: 1 }, uK: { value: ["sword", "axe", "hammer", "spear", "dagger", "staff"].indexOf(w.k) }, c0: { value: c[0] }, c1: { value: c[1] } },
  vertexShader: "attribute vec2 ts; varying vec2 v; void main(){ v=ts; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
  fragmentShader: `uniform float uT,uW,uA,uK; uniform vec3 c0,c1; varying vec2 v;
    void main(){ float g=(uT-v.x)/uW; if(g<0.||g>1.) discard; float s=v.y, f=1.-g, a; vec3 c;
      float line=.5+.5*sin(s*46.+sin(v.x*20.)*1.5);
      if(uK<.5){ a=pow(s,1.3)*f*1.05+smoothstep(.84,.95,s)*f; c=mix(c1,c0,smoothstep(.55,.95,s)*f+.15); }                         /* 검: 얇고 또렷한 푸른 초승달 */
      else if(uK<1.5){ float n=.6+.4*sin(v.x*70.+s*18.); a=smoothstep(.0,.35,s)*pow(f,.9)*n*1.5; c=mix(c1*vec3(.9,.55,.5),c0,s*f*1.1); }        /* 도끼: 넓고 거친 불꽃빛 */
      else if(uK<2.5){ a=smoothstep(.05,.5,s)*pow(f,.8)*(.5+.6*line); c=mix(c1,c0,f*.7); }                                               /* 망치: 바람 갈라지는 줄무늬 */
      else if(uK<3.5){ a=smoothstep(.35,.95,s)*pow(f,.8)*(.75+.5*line); c=mix(c1,c0,smoothstep(.75,1.,s)); }                              /* 창: 끝만 빛나는 옥빛 */
      else if(uK<4.5){ a=(smoothstep(.4,.85,s)*(1.-smoothstep(.97,1.,s)))*pow(f,.7)*1.4; c=mix(c1,c0,f*f); }                         /* 단검: 가는 보랏빛 두 줄 */
      else { float n=.5+.5*sin(v.x*90.-s*30.); a=smoothstep(.2,.9,s)*f*(.45+.8*n); c=mix(c1,c0,n*f); }                              /* 지팡이: 반짝이는 별가루 */
      gl_FragColor=vec4(c*1.25,clamp(a,0.,1.)*uA); }` }); m.userData.own = 1; return m; }

/* ---------- 이펙트: WFX에 넣으면 정해진 시간 동안 그려요 ---------- */
let WFX = [];
const wfx = (k, x, y, o = {}) => { if (WFX.length > 60) WFX.shift(); const f = { k, x, y, t: 0, d: .3, h: .9, yaw: 0, r: 1, c: 0xffffff, ...o }; WFX.push(f); return f; };
const FXG = {
  star: () => { const s = new THREE.Shape(), n = 8; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, r = i % 2 ? .16 : i % 4 ? .62 : 1; s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); },
  cut: () => { const s = new THREE.Shape(); s.moveTo(-1, 0); s.quadraticCurveTo(0, .13, 1, 0); s.quadraticCurveTo(0, -.13, -1, 0); return new THREE.ShapeGeometry(s, 10); },
  ring: () => new THREE.RingGeometry(.82, 1, 44).rotateX(-HALF), disc: () => new THREE.RingGeometry(.9, 1, 40),
  cone: () => new THREE.CylinderGeometry(.02, 1, 1, 18, 1, true).rotateX(HALF).translate(0, 0, .5),
  crack: () => { const s = [], r = i => crn(i, 5, 9); const P = [], I = []; let b = 0; for (let k = 0; k < 9; k++) { let a = k / 9 * Math.PI * 2 + r(k) * .4, x = 0, z = 0; const n = 4; for (let i = 0; i <= n; i++) { const w = .085 * (1 - i / n) + .004, px = Math.cos(a + HALF) * w, pz = Math.sin(a + HALF) * w; P.push(x + px, 0, z + pz, x - px, 0, z - pz); if (i < n) I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); b += 2; const l = (.2 + r(k * 7 + i) * .12); x += Math.cos(a) * l; z += Math.sin(a) * l; a += (r(k * 13 + i) - .5) * 1.3; } } const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); return g; },
  rune: () => { const L = []; const add = g => { const q = g.index ? g : mergeVertices(g); for (const k of Object.keys(q.attributes)) if (k !== "position") q.deleteAttribute(k); L.push(q); }; add(new THREE.RingGeometry(.92, 1, 40)); add(new THREE.RingGeometry(.62, .67, 40)); for (let i = 0; i < 2; i++) { const r = .92; for (let k = 0; k < 3; k++) { const a = k * 2.094 + i * Math.PI, b2 = a + 2.094, x0 = Math.cos(a) * r, y0 = Math.sin(a) * r, x1 = Math.cos(b2) * r, y1 = Math.sin(b2) * r, l = Math.hypot(x1 - x0, y1 - y0); add(new THREE.PlaneGeometry(l, .035).rotateZ(Math.atan2(y1 - y0, x1 - x0)).translate((x0 + x1) / 2, (y0 + y1) / 2, 0)); } } return mergeGeometries(L, false); },
};
const fxGeo = k => geo("wfx" + k, FXG[k]), fxMat = (c, o = {}) => { const m = new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(o.hdr ?? 1.5), transparent: true, depthWrite: false, side: THREE.DoubleSide }); m.userData.own = 1; return m; };
const FXD = {   // 종류: 만들기(g에 메시 추가) → 매 프레임(u = 0~1)
  hit: { d: .2, mk: (f, A) => { A("star", f.c, 1.6); A("star", 0xffffff, 1.9); }, up: (f, L, u) => { const s = f.r * (.35 + .75 * (1 - (1 - u) ** 3)); L[0].scale.setScalar(s); L[1].scale.setScalar(s * .5); L[0].rotation.z = f.rz; L[1].rotation.z = f.rz + .4; L.forEach(m => m.material.opacity = 1 - u * u); }, bb: 1 },
  slash: { d: .22, mk: (f, A) => { A("cut", f.c, 1.6); A("cut", 0xffffff, 1.9); }, up: (f, L, u) => { const l = f.r * Math.min(1, .3 + u * 2.4), w = f.r * (1 - u); L.forEach((m, i) => { m.scale.set(l * (i ? .8 : 1), w * (i ? .5 : 1.2), 1); m.rotation.z = f.rz; m.material.opacity = 1 - u * u; }); }, bb: 1 },
  wave: { d: .5, mk: (f, A) => { A("ring", f.c, 1.3); A("ring", 0xffffff, 1.4); }, up: (f, L, u) => { const e = 1 - (1 - u) ** 2.4; L[0].scale.setScalar(f.r * e); L[1].scale.setScalar(f.r * e * .78); L.forEach((m, i) => m.material.opacity = (1 - u) * (i ? .5 : .85)); }, gd: 1 },
  crack: { d: 1.5, mk: (f, A) => { A("crack", 0x5a4030, .8); A("crack", f.c, 1.8); }, up: (f, L, u) => { const s = f.r * Math.min(1, u * 9); L[0].scale.setScalar(s); L[1].scale.set(s * .96, 1, s * .96); L[0].material.opacity = Math.min(1, (1 - u) * 2) * .85; L[1].material.opacity = Math.max(0, 1 - u * 5); L[1].position.y = .01; }, gd: 1 },
  thrust: { d: .24, mk: (f, A) => { A("cone", f.c, 1.4); A("cone", 0xffffff, 1.7); for (let i = 0; i < 2; i++) A("disc", f.c, 1.5); }, up: (f, L, u) => { const e = 1 - (1 - u) ** 3, l = f.r * e; L[0].scale.set(.2 * (1 - u) + .02, .2 * (1 - u) + .02, l); L[1].scale.set(.09 * (1 - u) + .01, .09 * (1 - u) + .01, l * 1.12); L[2].position.z = l * .55; L[3].position.z = l * .85; L[2].scale.setScalar(.12 + u * .36); L[3].scale.setScalar(.08 + u * .24); L.forEach((m, i) => m.material.opacity = (1 - u) * [.6, .95, .8, .8][i]); } },
  rune: { d: .5, mk: (f, A) => { A("rune", f.c, 1.7); A("rune", 0xffffff, 1.3); }, up: (f, L, u) => { const s = f.r * Math.min(1, u * 6) * (1 + u * .15); L[0].scale.setScalar(s); L[1].scale.setScalar(s * .55); L[0].rotation.z = u * 3; L[1].rotation.z = -u * 4; L.forEach((m, i) => m.material.opacity = Math.min(1, (1 - u) * 1.6) * (i ? .6 : .95)); } },
  puff: { d: .28, mk: (f, A) => { A("disc", f.c, 1.4); A("disc", 0xffffff, 1.5); }, up: (f, L, u) => { L[0].scale.setScalar(f.r * (.25 + u)); L[1].scale.setScalar(f.r * (.15 + u * .6)); L[0].position.z = u * .3; L[1].position.z = u * .6; L.forEach(m => m.material.opacity = (1 - u) * .9); } },
};
function drawWfx(g) {
  for (const f of WFX) { const D = FXD[f.k]; if (!f.t) f.d = f.d0 || D.d; f.t += Math.min(DT, .05); if (f.t < 0) continue; const u = f.t / f.d; if (u >= 1) { f.gone = 1; continue; }
    const e = ent(f, () => { const gg = new THREE.Group(), L = []; D.mk(f, (k, c, hdr) => { const m = new THREE.Mesh(fxGeo(k), fxMat(c, { hdr })); m.renderOrder = 6; m.frustumCulled = false; gg.add(m); L.push(m); }); return { g: gg, L }; }, g.dyn);
    e.g.position.set(f.x / T, D.gd ? .07 : f.h, (f.y + 8) / T); if (D.bb) e.g.quaternion.copy(cam.quaternion); else e.g.rotation.set(0, f.yaw, 0); D.up(f, e.L, u); }
  if (WFX.some(f => f.gone)) WFX = WFX.filter(f => !f.gone);
}
function drawTrail(a, g, P, pz) {   // a.clip 동작의 궤적(player 자리와 방향을 따라가요)
  const W = WTRAIL[a.clip]; if (!W) return; const e = ent(a, () => { const gg = new THREE.Group(), m = trailMat(a.w); for (const q of W.L) { const s = new THREE.Mesh(q, m); s.frustumCulled = false; s.renderOrder = 5; gg.add(s); } return { g: gg, m }; }, g.dyn);
  const u = 1 - a.t / a.t0; e.g.position.set(P.x / T, 0, pz); e.g.rotation.y = curPE && curPE.g ? curPE.g.rotation.y : a.yaw; e.m.uniforms.uT.value = u; e.m.uniforms.uA.value = Math.min(1, a.t / a.t0 * 5);
}

/* ---------- 휘두르기와 맞는 순간 ---------- */
const HITFX = {   // 무기별 타격 효과
  sword: m => { wfx("slash", m.x, m.y, { c: 0x8fd0ff, r: .95, rz: -.7 + Math.random() * .3 }); burst(m.x, m.y, 5, ["#ffffff", "#9fd8ff"], 120, .28); },
  axe: m => { wfx("hit", m.x, m.y, { c: 0xff8a3a, r: .85, rz: Math.random() * 3 }); wfx("slash", m.x, m.y, { c: 0xffb060, r: 1.1, rz: 1.3 }); burst(m.x, m.y, 9, ["#ffb060", "#ff7a3a", "#fff0c0"], 130, .4, 220); },
  hammer: m => { wfx("hit", m.x, m.y, { c: 0xffd070, r: 1.35, rz: Math.random() * 3, d0: .26 }); wfx("wave", m.x, m.y, { c: 0xffe0a0, r: .9, d0: .3 }); burst(m.x, m.y, 10, ["#d9cfbb", "#ffe08a", "#a89f92"], 150, .45, 260); },
  spear: m => { wfx("hit", m.x, m.y, { c: 0x6ff0c0, r: .6, rz: Math.random() * 3 }); burst(m.x, m.y, 5, ["#baffe4", "#5fe0b0"], 140, .25, 40); },
  dagger: m => { for (const s of [-1, 1]) wfx("slash", m.x, m.y, { c: 0xd48aff, r: .75, rz: s * .8, t: s > 0 ? -.04 : 0 }); burst(m.x, m.y, 3, ["#f0c8ff", "#d48aff"], 90, .3, 0); },
  staff: m => { wfx("puff", m.x, m.y, { c: 0x9fb4ff, r: .7 }); wfx("hit", m.x, m.y, { c: 0xa8b8ff, r: .7, rz: Math.random() * 3 }); burst(m.x, m.y, 9, ["#dfe6ff", "#8fa8ff", "#ffffff"], 80, .5, -30); },
  bow: m => { wfx("hit", m.x, m.y, { c: 0xc8f090, r: .55, rz: Math.random() * 3 }); burst(m.x, m.y, 5, ["#e8ffc0", "#a8e07a"], 110, .28); },
};
HITFX.fire = m => { wfx("hit", m.x, m.y, { c: 0xff8a30, r: 1.1, rz: Math.random() * 3 }); wfx("wave", m.x, m.y, { c: 0xffb050, r: 1, d0: .35 }); burst(m.x, m.y, 12, ["#ff8a30", "#ffd34d", "#fff3a0"], 130, .5, -20); };
function swingFx(h) {   // 휘두르는 순간 땅·허공에 남는 효과
  const P = player, x = P.x + h.dx * 38, y = P.y + h.dy * 38, yaw = Math.atan2(h.dx, h.dy), f = h.fx; if (!f) return;
  if (f === "lance") wfx("thrust", P.x + h.dx * 20, P.y + h.dy * 20, { c: 0x8fd0ff, r: 1.9, yaw });
  else if (f === "thrust") wfx("thrust", P.x + h.dx * 24, P.y + h.dy * 24, { c: 0x5fe0b0, r: 2.6, yaw });
  else if (f === "thrust2") wfx("thrust", P.x + h.dx * 24, P.y + h.dy * 24, { c: 0x5fe0b0, r: 2.4, yaw, h: h.n ? .6 : 1.15 });
  else if (f === "chip") burst(x, y, 6, ["#c79a63", "#8a5a34", "#ffe0a0"], 90, .4, 200, .3);
  else if (f === "split") { wfx("crack", x + h.dx * 14, y + h.dy * 14, { c: 0xff8a3a, r: 1.0, yaw }); wfx("wave", x, y, { c: 0xffa860, r: 1.3 }); shake = Math.max(shake, 3); burst(x, y, 16, ["#ff9a4a", "#ffd9a0", "#8a5a34"], 140, .5, 240, .2); }
  else if (f === "quake") { wfx("crack", x, y, { c: 0xffd070, r: 1.05, yaw }); wfx("wave", x, y, { c: 0xe8d4b0, r: 1.7 }); shake = Math.max(shake, 3); burst(x, y, 16, ["#d9cfbb", "#a89f92", "#8a6a4a"], 120, .5, 220, .2); }
  else if (f === "quake2") { for (const [r, t] of [[2.9, 0], [2.1, -.08]]) wfx("wave", P.x + h.dx * 26, P.y + h.dy * 26, { c: 0xffdf9a, r, t, d0: .6 }); wfx("crack", P.x + h.dx * 26, P.y + h.dy * 26, { c: 0xffc850, r: 1.9, yaw }); shake = Math.max(shake, 6); burst(P.x + h.dx * 26, P.y + h.dy * 26, 34, ["#d9cfbb", "#a89f92", "#ffe08a", "#8a6a4a"], 190, .7, 260, .2); }
  else if (f === "petal") burst(P.x, P.y, 14, ["#f0c8ff", "#d48aff", "#ffffff"], 150, .4, 0, .9);
}

/* 달리면서 휘두르기: 다리는 계속 뛰고 윗몸만 휘둘러요 */
{ const k0 = kayPlay; kayPlay = function (e, n, dur) {
  const run = e.cbk && e.moving && KAY.clips[n + "~u"]; if (!run) { if (e.legA) { e.legA.fadeOut(.08); e.legA = null; } return k0(e, n, dur); }
  const at = e.baseA && e.base ? e.baseA.time : e.legA ? e.legA.time : 0, lg = e.act("Running_A~l"); if (e.legA !== lg) { lg.reset(); lg.time = at % lg.getClip().duration; lg.setEffectiveWeight(1).fadeIn(.06).play(); e.legA = lg; }
  return k0(e, n + "~u", dur); }; }
{ const k1 = kayTick; kayTick = function (e, mv) { e.moving = mv; const had = e.legA, r = k1(e, mv); if (had && !e.one) { if (e.baseA && mv) e.baseA.time = had.time % e.baseA.getClip().duration; had.fadeOut(.16); e.legA = null; } return r; }; }
