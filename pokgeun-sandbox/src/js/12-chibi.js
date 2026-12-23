/* ===== 치비 캐릭터 셋 — 포근 마을 자체 제작 부위(assets/chars2/kit.glb, tools/selfmade/chibi_kit.py로 코드로 만들어요) =====
   모양은 전부 자체 제작이고, 뼈대·동작(걷기·공격·채집 등 22종)만 KayKit Adventurers(CC0) 것을 그대로 써요.
   부위(머리카락·웃옷+팔·아랫도리·모자·망토)를 뼈대에 다시 묶어서 섞어요. 머리카락·피부·모자·망토는 색을 바꿀 수 있어요.
   플레이어 꾸미기(S.cb), 직업 주민, 촌장·경비 모두 이 한 가지 방식으로 만들어요. */
const CB_HEAD = ["짧은 머리", "단발", "긴 머리", "삐죽 머리", "포니테일", "양갈래"];
const CB_BODY = ["모험가 튜닉", "농부 멜빵", "마법사 로브", "기사 갑옷", "앞치마"];
const CB_LEGS = ["긴바지", "반바지", "치마", "헐렁바지"];
const CB_HAT = [["없음", 0], ["투구", 1], ["마법 모자", 2], ["밀짚모자", 3], ["두건", 4], ["꽃 머리띠", 5]];
const CB_CAPE = [["없음", 0], ["긴 망토", 1], ["짧은 망토", 2], ["털 숄", 3]];
const CB_COL = [-1, 0xe8746a, 0xf2a35e, 0xf5d36b, 0x8fcf7a, 0x6fb8e0, 0x9a8ae0, 0xe89ac8, 0xf4efe4, 0x5a5a6a];   // -1 = 원래 색
const CB_HAIR = [0x8a5236, 0x3a2c2a, 0xe8c070, 0xd8643a, 0xf2a8c0, 0x6a8ad8, 0xeeeae0, 0x7ab86a];
const CB_SKIN = [0xffdcc4, 0xf6c8a0, 0xd9a074, 0xa86e4a];
const CB_PRESET = [
  { n: "여행자", head: 0, body: 0, legs: 0, hat: 0, cape: 2, cc: 0, hc: 0, hr: 0, sk: 0 },
  { n: "견습 마법사", head: 2, body: 2, legs: 2, hat: 2, cape: 0, cc: 0, hc: 0, hr: 4, sk: 0 },
  { n: "숲지기", head: 4, body: 0, legs: 3, hat: 4, cape: 0, cc: 0, hc: 0, hr: 3, sk: 1 },
];
const cbOf = o => { const g = (k, n, d) => { const v = o && Number.isInteger(o[k]) ? o[k] : d; return ((v % n) + n) % n; }; return { head: g("head", CB_HEAD.length, 0), body: g("body", CB_BODY.length, 0), legs: g("legs", CB_LEGS.length, 0), hat: g("hat", CB_HAT.length, 0), cape: g("cape", CB_CAPE.length, 2), cc: g("cc", CB_COL.length, 0), hc: g("hc", CB_COL.length, 0), hr: g("hr", CB_HAIR.length, 0), sk: g("sk", CB_SKIN.length, 0), tc: g("tc", CB_COL.length, 0), pc: g("pc", CB_COL.length, 0) }; };
const KIT = { src: null, parts: {}, mats: {} };
/* 부위 → 뼈 묶기(정점 위치로 정해요). 뼈대는 T자 자세, 단위는 KayKit 원본 좌표 */
const KB = ["hips", "spine", "chest", "head", "upperarml", "lowerarml", "handl", "upperarmr", "lowerarmr", "handr", "upperlegl", "lowerlegl", "footl", "upperlegr", "lowerlegr", "footr"];
const KBI = Object.fromEntries(KB.map((n, i) => [n, i]));
const kStep = (a, b, v) => clamp((v - a) / (b - a), 0, 1);
function kitSkin(kind, geo, whole) {
  const P = geo.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), s = x >= 0 ? "l" : "r"; let a = "head", b = "head", t = 0;
    if (whole) { a = b = whole; }
    else if (kind === "top") { if (y >= .9) { a = b = "chest"; } else { a = "spine"; b = "chest"; t = kStep(.62, .9, y); if (y < .5) { a = "hips"; b = "spine"; t = kStep(.3, .5, y); } } }
    else if (kind === "arms") { const d = Math.abs(x); if (d < .3) { a = "chest"; b = "upperarm" + s; t = kStep(.16, .3, d); } else if (d < .62) { a = "upperarm" + s; b = "lowerarm" + s; t = kStep(.4, .52, d); } else { a = "lowerarm" + s; b = "hand" + s; t = kStep(.66, .74, d); } }
    else if (kind === "legs") { if (y > .44 || Math.abs(x) < .06) { a = "hips"; b = "upperleg" + s; t = Math.abs(x) < .06 ? 0 : 1 - kStep(.44, .56, y); } else if (y > .17) { a = "upperleg" + s; b = "lowerleg" + s; t = 1 - kStep(.24, .36, y); } else { a = "lowerleg" + s; b = "foot" + s; t = 1 - kStep(.11, .17, y); } }
    si[i * 4] = KBI[a]; si[i * 4 + 1] = KBI[b]; sw[i * 4] = 1 - t; sw[i * 4 + 1] = t;
  }
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
}
/* kit.glb 불러온 뒤 한 번: 부위별 [ {geo, mat(역할·색)} ] 로 정리하고 뼈 묶기 정보를 넣어요 */
function kitPrep(scene) {
  KIT.src = scene; scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh) return; let nd = o; while (nd.parent && nd.parent !== scene && !/^(head|hair|top|arms|legs|hat|cape)_\d+$/.test(nd.name)) nd = nd.parent;
    const name = nd.name, kind = name.split("_")[0], [role, hex] = (o.material.name || "cl1:ffffff").split(":");
    const geo = o.geometry.clone(); geo.applyMatrix4(o.matrixWorld);
    const whole = kind === "head" || kind === "hair" || kind === "hat" ? "head" : kind === "cape" ? "chest" : kind === "legs" && name === "legs_2" && role === "cl1" ? "hips" : null;
    kitSkin(kind, geo, whole); geo.computeBoundingSphere();
    (KIT.parts[name] ||= []).push({ geo, role, col: parseInt(hex, 16) || 0xffffff, deco: /^(eye|white|blush|mouth|shut)$/.test(role) });
  });
}
function mkChibi(spec, eq, armed) {
  const sp = cbOf(spec), root = THREE.SkeletonUtils.clone(KAY.src.rogue), g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.add(root); root.scale.setScalar(KAY.sc);
  const nodes = {}, old = []; root.traverse(o => { if (o.name && !nodes[o.name]) nodes[o.name] = o; if (o.isMesh) old.push(o); });
  for (const m of old) m.parent.remove(m);
  const rig = nodes.Rig || root; root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(KB.map(n => nodes[n]));
  const col = i => CB_COL[i] >= 0 ? CB_COL[i] : null, eyes = [], shut = [];
  const tintOf = (role, kind) => role === "hair" ? CB_HAIR[sp.hr] : role === "skin" ? CB_SKIN[sp.sk] : role === "cl1" && (kind === "top" || kind === "arms") && col(sp.tc) != null ? col(sp.tc) : role === "cl1" && kind === "legs" && col(sp.pc) != null ? col(sp.pc) : role === "cl1" && kind === "hat" && CB_COL[sp.hc] >= 0 ? CB_COL[sp.hc] : role === "cl1" && kind === "cape" && CB_COL[sp.cc] >= 0 ? CB_COL[sp.cc] : null;
  const put = (name, kind) => { for (const p of KIT.parts[name] || []) {
    const mat = toonPatch(TOON({ color: 0xffffff, gradientMap: gradTex })); mat.userData.own = 1; const tc = tintOf(p.role, kind); mat.color.setHex(tc != null ? tc : p.col); if (COZY) { if (p.role === "skin") { mat.emissive.copy(mat.color); mat.emissiveIntensity = .16; } if (p.role === "eye" || p.role === "shut") mat.roughness = .35; if (p.role === "white" || p.role === "blush") { mat.emissive.copy(mat.color); mat.emissiveIntensity = .7; } }
    const m = new THREE.SkinnedMesh(p.geo, mat); m.name = "Kit_" + name; rig.add(m); m.updateMatrixWorld(true); m.bind(skel, m.matrixWorld);
    m.castShadow = !p.deco; m.frustumCulled = false; if (p.deco) m.userData.ol = 1;
    if (p.role === "eye" || p.role === "white") eyes.push(m); else if (p.role === "shut") { m.visible = false; shut.push(m); } } };
  // 투구·두건을 쓰면 삐죽 머리 대신 짧은 머리(뚫고 나오지 않게)
  put("head_0", "head"); put("hair_" + (sp.head === 3 && (sp.hat === 1 || sp.hat === 4) ? 0 : sp.head), "hair"); put("top_" + sp.body, "top"); put("arms_" + sp.body, "arms"); put("legs_" + sp.legs, "legs");
  if (CB_HAT[sp.hat][1]) put("hat_" + CB_HAT[sp.hat][1], "hat"); if (CB_CAPE[sp.cape][1]) put("cape_" + CB_CAPE[sp.cape][1], "cape");
  const hr = nodes.handslotr, hl = nodes.handslotl, wp = armed && eq && eq.weapon ? eq.weapon.e : null;
  if (wp && hr) { if (KW[wp]) kAttach(hr, KAY.wpn[KW[wp]]); else { const w = weaponModel(wp), k = 1 / KAY.sc; w.children[0].rotation.x = 0; w.children[0].position.set(0, -.12, 0); w.scale.setScalar(k * .9); w.traverse(o => { if (o.isMesh) o.material = Mu(o.material.color.getHex()); }); hr.add(w); } }
  else if (spec && spec.prop && hr && KAY.wpn[spec.prop]) kAttach(hr, KAY.wpn[spec.prop]);
  if (armed && eq && eq.armor && eq.armor.e === "🛡️" && hl) kAttach(hl, KAY.wpn[KSH[Math.min(4, eq.armor.rar | 0)]]);
  else if (spec && spec.prop2 && hl && KAY.wpn[spec.prop2]) kAttach(hl, KAY.wpn[spec.prop2]);
  kOutline(root);
  if (eq && eq.ring && nodes.handl) { const r = new THREE.Mesh(geo("kring", () => new THREE.TorusGeometry(.07, .018, 6, 14)), HDR(0xf5d142, 2)); r.rotation.x = HALF; r.userData.ol = 1; nodes.handl.add(r); }
  const mixer = new THREE.AnimationMixer(root), acts = {};
  const act = n => acts[n] || (KAY.clips[n] ? (acts[n] = mixer.clipAction(KAY.clips[n])) : null);
  return { g, body, root, la: new THREE.Group(), ra: new THREE.Group(), legs: [], h: 2.15, kay: true, cbk: true, armed: !!armed, mixer, act, base: null, baseA: null, one: null, walk: null, seed: Math.random() * 10, blink: { eyes, shut, t: 1 + Math.random() * 3 } };
}
/* 눈 깜빡임(자체 제작 얼굴): 2~5초마다 0.12초 동안 감은 눈으로 바꿔요 */
{ const k0 = kayTick; kayTick = function (e, mv) {
  if (e.hold) { const a = e.act(e.hold.clip); if (a) { e.mixer.stopAllAction(); a.reset().setEffectiveWeight(1).play(); a.paused = true; a.time = e.hold.t; e.mixer.update(0); } return; }   // 테스트용: 동작 한 순간에 멈춰 보기(__game.holdPose)
  const r = k0.call(this, e, mv), b = e.blink; if (b && b.shut.length) { b.t -= DT; const c = b.t < 0; if (b.t < -.12) b.t = 2 + Math.random() * 3; if (b.c !== c) { b.c = c; b.eyes.forEach(m => { m.visible = !c; }); b.shut.forEach(m => { m.visible = c; }); } } return r; }; }
/* 마을 사람들: 직업 주민 6명 + 촌장 + 경비 (GDD 11장 초기 직업) */
const CB_NPC = {
  chief: { head: 2, body: 2, legs: 3, hat: 2, hc: 6, cape: 1, cc: 6, hr: 6, sk: 1, prop: "staff" },
  guard: { head: 3, body: 3, legs: 0, hat: 1, cape: 1, cc: 5, hr: 1, sk: 2, prop: "sword_1handed", prop2: "shield_round" },
};
