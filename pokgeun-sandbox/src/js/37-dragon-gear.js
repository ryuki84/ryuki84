/* ===== 용 전용 (2026-12-24 사용자): 용비늘 장비 · 세트 불꽃 · 용의 알 · 아기 용 =====
   - 대왕 용을 이기면 용비늘(S.mat.dscale)과 용 장비(등급 5) 하나, 첫 승리에는 용의 알. 용 장비는 제작(모험 장비)으로도 만들 수 있어요
   - 세트 셋을 다 끼면 3연속째 공격마다 앞으로 불꽃을 뿜어요
   - 알(S.egg = { p 진행 0~1 })은 걷거나 모닥불 곁에 있으면 따뜻해져요. 다 되면 동료 창에서 부화 */
const DRAR = 5, eggReady = () => !!S.egg && S.egg.p >= 1, hasBaby = () => S.pets.some(p => p.idx === PAL.dragon);
function dragonGear(slot, ilvl) {
  const own = [...Object.values(S.eq), ...S.bag].filter(it => it && it.set === "dragon").map(it => it.slot), left = ["weapon", "armor", "ring"].filter(k => !own.includes(k)), k = slot || (left.length ? left[ri(left.length)] : ["weapon", "armor", "ring"][ri(3)]), it = genGear(ilvl, 0, { slot: k, rar: 3 });
  for (const q in it.st) it.st[q] = Math.round(it.st[q] * 1.15);
  if (k === "weapon") { const e = S.eq.weapon && WP[S.eq.weapon.e] ? S.eq.weapon.e : JOBS[S.job] ? JOBS[S.job].wpn.e : it.e; it.e = e; it.n = `용염의 ${WP[e].n}`; }
  else if (k === "armor") { const w = S.eq.weapon && WP[S.eq.weapon.e]; it.e = w && (w.two || w.both) ? "🥋" : it.e; it.n = it.e === "🛡️" ? "용비늘 방패" : "용비늘 갑옷"; } else it.n = "용의 눈동자";
  return Object.assign(it, { rar: DRAR, set: "dragon", price: Math.round((8 + ilvl * 6) * 34) });
}
const drIlvl = () => Math.max(6, S.lv + 5);
RECIPES.push(...[["weapon", "⚔️", "용염의 무기 (용)", { dscale: 6, ore: 6 }], ["armor", "🛡️", "용비늘 방어구 (용)", { dscale: 6, hide: 6 }], ["ring", "💍", "용의 눈동자 (용)", { dscale: 5, ore: 3 }]].map(([k, e, n, cost]) => ({ e, n, cost, make: () => dragonGear(k, drIlvl()) })));
MATP.dscale = 90;

/* ---------- 얻기 ---------- */
{ const k0 = killMon; killMon = function (m) {
  const hit = m.dragon && dun.mons.includes(m); k0.call(this, m); if (!hit) return; const at = (a, r = 46) => ({ x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r });
  S.drK = (S.drK || 0) + 1; dun.loot.push({ t: "gear", it: dragonGear(null, drIlvl()), ...at(.6) }, { t: "mat", k: "dscale", n: 3 + ri(3), ...at(2.4) });
  if (!S.egg && !hasBaby() && (S.drK === 1 || !S.eggGot || Math.random() < .3)) dun.loot.push({ t: "egg", ...at(4.2, 40) });
}; }
{ const o0 = openChest; openChest = function (p) { const had = S.wopen[p.id]; o0.call(this, p); if (!had && p.id === "wnestc") dun.loot.push({ t: "mat", k: "dscale", n: 2 + ri(2), x: (p.x + 1.2) * T, y: (p.y + 1.7) * T }); }; }
function takeLoot(l) {   // 07의 줍기에서 불러요. false면 자리가 없어서 그대로 둬요
  if (l.t === "mat") { if (matRoom(l.k) < l.n) { if (!l.warn) { l.warn = 1; say("🧺 재료 가방이 가득 찼어요!"); } return false; } sfx("pick"); matAdd(l.k, l.n); say(`${MAT[l.k][0]} ${MAT[l.k][1]} ${l.n}개! 제작 → 모험 장비에서 용 장비를 만들 수 있어요.`, 3200); }
  else { S.egg = { p: 0 }; S.eggGot = 1; sfx("lvl"); burst(l.x, l.y, 26, ["#8fe0c0", "#ffe08a", "#fff"], 110, .9, -40); say("🥚 용의 알을 얻었어요! 걸어 다니거나 모닥불 곁에 있으면 따뜻해져요.", 4600); save(); }
  return true;
}
const mkLootX = l => { if (l.t === "egg") { const o = new THREE.Mesh(geo("dregg", () => czMerge([eggPart(0, 0, 0, .36, 0x8fe0c0, 0x3fa88a)])), czMat("rock")); return o; } const o = new THREE.Group(); [[0, 0, 0], [.12, .06, .5], [-.12, .05, -.5]].forEach(([x, y, a]) => { const m = new THREE.Mesh(geo("dscl", () => czMerge([bB(.16, bCol(0x3fd0aa, 0x1f7a68), [0, 0, 0], [.8, 1.15, .3]), bB(.05, 0xffd98a, [0, .02, .045], [1, 1.6, .5])])), czMat("rock")); m.position.set(x, y, 0); m.rotation.z = a; o.add(m); }); return o; };
const eggPart = (x, y, z, r, c, d) => czPart(new THREE.SphereGeometry(r, 20, 16), (X, Y, Z) => Math.sin(X * 15 + 1) * Math.sin(Y * 13) * Math.sin(Z * 15) > .22 ? new THREE.Color(d) : new THREE.Color(c), { at: [x, y, z], s: [1, 1.28, 1] });

/* ---------- 알 돌보기와 부화 ---------- */
function eggTick(dt) {
  const E = S.egg, P = player; if (!E || E.p >= 1) return; const d = E.x === undefined ? 0 : Math.hypot(P.x - E.x, P.y - E.y) / T; E.x = P.x; E.y = P.y; const was = E.p; E.p = Math.min(1, E.p + (d < 3 ? d / 700 : 0) + (fireAt(P.x, P.y) ? dt / 120 : 0));
  if (was < .5 && E.p >= .5) say("🥚 알 속에서 콩콩 소리가 나요. 절반쯤 따뜻해졌어요.", 3000); if (E.p >= 1) { sfx("tame"); say("🥚 알이 흔들려요! 동료 창(Y)에서 부화시켜 주세요.", 4600); save(); }
}
function eggHatch() {
  if (!eggReady()) return; if (S.pets.length >= PET_MAX) return say(`동료가 가득 찼어요 (최대 ${PET_MAX}). 한 친구를 보내면 부화할 수 있어요.`, 2600);
  S.egg = null; S.pets.push({ idx: PAL.dragon, lv: 1, xp: 0 }); petGo(S.pets.length - 1); sfx("lvl"); if (dun && dun.pet) burst(dun.pet.x, dun.pet.y, 34, ["#8fe0c0", "#ffe08a", "#fff", "#ff9a5a"], 130, 1, -40, .6); say("🐉 아기 용이 태어났어요! 함께 다니면 작은 불을 뿜고, Lv.5가 되면 타고 날 수 있어요.", 5200); save();
}
{ const b0 = bodyPets; bodyPets = function () {
  const E = S.egg, h = !E ? "" : `<div class="eggc"><b>🥚</b><div><span>용의 알 ${eggReady() ? "· 곧 태어나요!" : Math.floor(E.p * 100) + "%"}</span><i><u style="width:${(E.p * 100).toFixed(0)}%"></u></i><small>${eggReady() ? "톡톡 두드려 깨워 주세요." : "걸어 다니거나 모닥불 곁에 있으면 따뜻해져요."}</small></div>${eggReady() ? `<button data-egg="1">부화시키기</button>` : ""}</div>`;
  return b0.call(this).replace("</h2>", "</h2>" + h); }; }
$("gear").addEventListener("click", e => { if (!e.target.closest("[data-egg]")) return; e.stopPropagation(); closeShop(); eggHatch(); }, true);
{ const w0 = worldTick; worldTick = function (dt) { w0.call(this, dt); eggTick(dt); }; }

/* ---------- 아기 용: 작은 불 · 자라기 · 타고 날기 ---------- */
const petK = pe => pe && pe.idx === PAL.dragon ? .8 + Math.min(10, pe.lv - 1) * .075 : 1, dragonRide = () => player.mounted && petIs(PAL.dragon);
const puffFire = (x, y, a, n, m, sp = .26) => { const hit = new Set(); for (let i = 0; i < n; i++) { const b = a + (n > 1 ? (i / (n - 1) - .5) * 2 * sp : 0), v = 210 + (i % 3) * 34; dun.proj.push({ kind: "flame", x: x + Math.cos(b) * 18, y: y + Math.sin(b) * 18, vx: Math.cos(b) * v, vy: Math.sin(b) * v, m, life: .55, l0: .55, pierce: true, hit }); } sfx("fire"); };
{ const h0 = petHit; petHit = function (m, pe) { const q = dun.pet; if (pe.idx === PAL.dragon && q && !(q.fT > vtime)) { q.fT = vtime + 3.6; puffFire(q.x, q.y, Math.atan2(m.y - q.y, m.x - q.x), 5, .3 + .03 * pe.lv); } return h0.call(this, m, pe); }; }
{ const t0 = toggleMount; toggleMount = function () { const pe = activePet(); if (pe && pe.idx === PAL.dragon && pe.lv < 5 && !player.mounted) return say("🐉 아직 어려요. Lv.5가 되면 등에 탈 수 있어요.", 2200); const was = player.mounted; t0.call(this); if (!was && dragonRide()) say("🐉 탑승! 점프한 뒤 계속 누르고 있으면 날개로 멀리 날아요.", 3000); }; }

/* ---------- 세트 셋: 3연속째에 불꽃 ---------- */
const drSet = () => (setCounts().dragon || 0) >= 3;
{ const n0 = nextSwing; nextSwing = function () { const s = n0.call(this), w = wpNow(); if (s === w.combo[2] && drSet()) player.drT = Math.max(.05, (s.hit || .4) * w.cd); return s; }; }
{ const u0 = updateDun; updateDun = function (dt) { const P = player; if (P.drT > 0 && (P.drT -= dt) <= 0) puffFire(P.x, P.y, Math.atan2(P.dy, P.dx), 7, .7, .42); return u0.call(this, dt); }; }

/* ---------- 겉모습: 용비늘 무기 · 방패, 갑옷을 끼면 등에 작은 날개 ---------- */
const drC = c => (x, y, z, ny) => { const b = typeof c === "function" ? c(x, y, z, ny).clone() : new THREE.Color(c), q = {}; b.getHSL(q); if (q.s > .45 && q.h > .09 && q.h < .17 && q.l > .5) return b; return q.l > .5 ? czMix(0x0fa07c, 0x8dffd6, (q.l - .5) * 1.6 - (Math.abs(x) < .02 ? .5 : 0)) : czMix(0x5a1426, 0xe0603a, q.l * 1.5); };   // 금장식은 그대로, 쇠는 비취색, 자루는 붉은색
const DRTRIM = { sword: [.17, 1], axe: [.76, .9], hammer: [1.12, 1.3], spear: [1.0, .8], dagger: [.12, .7], staff: [.76, 1], bow: [.46, .8] };
const drTrim = k => { const [y, s] = DRTRIM[k] || [.2, 1]; return [-1, 1].flatMap(i => [bCone(.026 * s, .15 * s, 0xffe2a8, [i * .06 * s, y + .09 * s, 0], [0, 0, i * -.55], 7), bB(.075 * s, mGrad(0xf2743e, 0xffc46a, y - .05, y + .1), [i * .16 * s, y + .015, -.01], [1.35, .6, .25], [0, 0, i * .55]), bB(.05 * s, 0xf2743e, [i * .24 * s, y + .07 * s, -.01], [1.2, .5, .25], [0, 0, i * .8])]); };
{ const s0 = wpShield; wpShield = function (rar) { const o = s0.call(this, rar); if (rar === DRAR) { const m = new THREE.Mesh(geo("drsh", () => czMerge([-1, 1].flatMap(s => [bCone(.045, .22, 0xffe2a8, [s * .17, .33, .1], [0, 0, s * -.35], 8), bB(.045, 0xffd257, [s * .1, .07, .19], [1.2, .7, .5], [0, 0, s * .4]), bB(.02, 0x5a1420, [s * .1, .07, .212], [.5, 1.3, .5])]).concat([bB(.09, 0x2aa888, [0, -.1, .17], [1.2, .7, .7])]))), czMat("rock")); m.castShadow = true; o.add(m); } return o; }; }
function mkBackWing() { const g = new THREE.Group(); g.w = [-1, 1].map(s => { const m = new THREE.Mesh(geo("drbw" + s, () => czMerge([bCap(.02, .3, 0x3fa88a, [s * .14, .12, 0], [0, 0, s * -.95]), ...[0, 1, 2].map(i => bB(.13, mGrad(0xf2743e, 0xffc46a, -.15, .2), [s * (.1 + i * .1), .05 - i * .035, -.01], [.55, 1.25 - i * .18, .12], [0, 0, s * (.15 + i * .28)]))])), czMat("rock")); m.castShadow = true; m.position.x = s * .05; g.add(m); return m; }); return g; }
{ const m0 = mkChibi; mkChibi = function (spec, eq, armed) { const e = m0.call(this, spec, eq, armed); if (eq && eq.armor && eq.armor.rar === DRAR && e.nodes && e.nodes.chest) { const w = mkBackWing(); w.position.set(0, .2, -.34); w.scale.setScalar(1.55); e.nodes.chest.add(w); e.dw = w; } return e; }; }
{ const k0 = kayTick; kayTick = function (e, mv) { const r = k0.call(this, e, mv); if (e.dw) { const f = e.pose === "Jump_Idle" ? 18 : mv ? 9 : 2.4, a = mv || f > 10 ? .45 : .14; e.dw.w.forEach((o, i) => { o.rotation.y = (i ? -1 : 1) * (.45 + Math.sin(vtime * f) * a); }); } return r; }; }
Object.assign(window.__game, { equipBag: i => equipBag(i), killMon: m => killMon(m), RECIPES, craftOld: i => craft(i), keys, dragonGear: (k, l) => dragonGear(k, l), autoGear: () => autoGear(), bestGear: () => bestGear(), gearPower: q => gearPower(q), cmpHtml: it => cmpHtml(it), genGear: (...a) => genGear(...a), eggTick: d => eggTick(d), eggHatch: () => eggHatch(), openChest: p => openChest(p), nextSwing: () => nextSwing() });
