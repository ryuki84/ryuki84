/* ===== 치비 캐릭터 셋 — 포근 마을 자체 제작 부위(12-chibi-kit.js에서 그래픽 시안 모양대로 코드로 만들어요) =====
   모양과 무기 동작(12-w-weapons.js)은 자체 제작이고, 뼈대와 걷기·채집 등 생활 동작만 KayKit Adventurers(CC0) 것을 써요.
   부위(머리카락·웃옷+팔·아랫도리·모자·망토)를 뼈대에 다시 묶어서 섞어요. 머리카락·피부·모자·망토는 색을 바꿀 수 있어요.
   플레이어 꾸미기(S.cb), 직업 주민, 촌장·경비 모두 이 한 가지 방식으로 만들어요. */
const CB_HEAD = ["짧은 머리", "단발", "긴 머리", "삐죽 머리", "포니테일", "양갈래", "물결 머리", "넘긴 머리"];
const CB_BODY = ["모험가 튜닉", "농부 멜빵", "마법사 로브", "기사 갑옷", "앞치마", "숲지기 가죽옷", "영웅 코트"];
const CB_LEGS = ["긴바지", "반바지", "치마", "헐렁바지", "갑주 다리"];
const CB_HAT = [["없음", 0], ["투구", 1], ["마법 모자", 2], ["밀짚모자", 3], ["두건", 4], ["꽃 머리띠", 5], ["깃털 모자", 6], ["왕관", 7], ["고양이 귀", 8]];
const CB_CAPE = [["없음", 0], ["긴 망토", 1], ["짧은 망토", 2], ["털 숄", 3], ["긴 목도리", 4], ["해진 망토", 5]];
const CB_COL = [-1, 0xe8746a, 0xf2a35e, 0xf5d36b, 0x8fcf7a, 0x6fb8e0, 0x9a8ae0, 0xe89ac8, 0xf4efe4, 0x5a5a6a];   // -1 = 원래 색
const CB_HAIR = [0x8a5236, 0x3a2c2a, 0xe8c070, 0xd8643a, 0xf2a8c0, 0x6a8ad8, 0xeeeae0, 0x7ab86a];
const CB_SKIN = [0xffdcc4, 0xf6c8a0, 0xd9a074, 0xa86e4a];
const CB_EYE = [0x9a6236, 0x3f8fe0, 0x3faa62, 0x8f62dc, 0xe0793a, 0x2fb0b0, 0xd9506e, 0x6a7488];   // 눈동자 색
const CB_PRESET = [
  { n: "여행자", head: 3, body: 0, legs: 0, hat: 0, cape: 0, cc: 0, hc: 0, hr: 0, sk: 0, ey: 5 },
  { n: "견습 마법사", head: 2, body: 2, legs: 2, hat: 2, cape: 0, cc: 0, hc: 0, hr: 4, sk: 0, ey: 3 },
  { n: "숲지기", head: 4, body: 5, legs: 0, hat: 4, cape: 2, cc: 4, hc: 0, hr: 3, sk: 1, ey: 2 },
  { n: "젊은 영웅", head: 7, body: 6, legs: 0, hat: 0, cape: 1, cc: 0, hc: 0, hr: 2, sk: 0, ey: 1 },
];
const cbOf = o => { const g = (k, n, d) => { const v = o && Number.isInteger(o[k]) ? o[k] : d; return ((v % n) + n) % n; }; return { head: g("head", CB_HEAD.length, 0), body: g("body", CB_BODY.length, 0), legs: g("legs", CB_LEGS.length, 0), hat: g("hat", CB_HAT.length, 0), cape: g("cape", CB_CAPE.length, 2), cc: g("cc", CB_COL.length, 0), hc: g("hc", CB_COL.length, 0), hr: g("hr", CB_HAIR.length, 0), sk: g("sk", CB_SKIN.length, 0), ey: g("ey", CB_EYE.length, 0), tc: g("tc", CB_COL.length, 0), pc: g("pc", CB_COL.length, 0) }; };
const KIT = { src: null, parts: {}, clips: {} };
/* 부위 → 뼈 묶기(정점 위치로 정해요). 뼈대는 T자 자세, 단위는 KayKit 원본 좌표(뼈 자리는 KPOS로 바꾼 것) */
const KB = ["hips", "spine", "chest", "head", "upperarml", "lowerarml", "handl", "upperarmr", "lowerarmr", "handr", "upperlegl", "lowerlegl", "footl", "upperlegr", "lowerlegr", "footr", "cape", "capeb", "hairb"];
const KBI = Object.fromEntries(KB.map((n, i) => [n, i]));
const kStep = (a, b, v) => clamp((v - a) / (b - a), 0, 1), kSm = (a, b, v) => { const t = kStep(a, b, v); return t * t * (3 - 2 * t); };
function kitSkin(kind, geo, name) {
  const P = geo.attributes.position, n = P.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), hy = KHC[1];
  // 등 뒤 자락(목도리 끝·코트): 가슴 → cape → capeb
  const back = (y, y0 = 1.2) => { const u = kSm(y0, y0 - .3, y), v = kSm(.85, .5, y); return [["chest", 1 - u], ["cape", u * (1 - v)], ["capeb", u * v]]; };
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i), s = x >= 0 ? "l" : "r"; let W;
    if (kind === "head" || kind === "hat") W = [["head", 1]];
    else if (kind === "hair") { const h = (y - hy) / KHS, far = name === "hair_4" ? kSm(-.5, -.68, z / KHS) : name === "hair_5" ? kSm(.44, .56, Math.abs(x) / KHS) * .7 : z < .06 ? kSm(-.18, -.62, h) : kSm(-.3, -.7, h) * .5; W = [["head", 1 - far], ["hairb", far]]; }
    else if (kind === "cape") W = back(y, name === "cape_3" ? -9 : name === "cape_4" ? 1.24 : 1.18);
    else if (kind === "top") {
      if (z < -.215 && y > .3 && y < 1.2 && /_[06]$/.test(name) && !(name === "top_6" && y < .8)) W = back(y);   // 날리는 목도리 자락
      else if (y >= 1.05) W = [["chest", 1]]; else if (y >= .72) { const t = kStep(.8, 1.05, y); W = [["spine", 1 - t], ["chest", t]]; }
      else { const t = kStep(.55, .7, y), k = .86 * kSm(.68, .42, y), l = kSm(-.1, .1, x); W = [["hips", (1 - t) * (1 - k)], ["spine", t * (1 - k)], ["upperlegl", k * l], ["upperlegr", k * (1 - l)]]; } }   // 옷자락은 다리를 따라 흔들려요
    else if (kind === "arms") { const d = Math.abs(x); if (d < .28) { const t = kSm(.12, .25, d); W = [["chest", 1 - t], ["upperarm" + s, t]]; } else if (d < .6) { const t = kSm(.37, .5, d); W = [["upperarm" + s, 1 - t], ["lowerarm" + s, t]]; } else { const t = kSm(.67, .74, d); W = [["lowerarm" + s, 1 - t], ["hand" + s, t]]; } }
    else if (kind === "legs") {
      if (name === "legs_2" && y > .37 && Math.abs(Math.hypot(x, z)) > .19) { const k = .8 * kSm(.7, .48, y), l = kSm(-.1, .1, x); W = [["hips", 1 - k], ["upperlegl", k * l], ["upperlegr", k * (1 - l)]]; }   // 치마
      else if (y > .5) { const t = 1 - kSm(.58, .74, y), l = kSm(-.05, .05, x); W = [["hips", 1 - t], ["upperlegl", t * l], ["upperlegr", t * (1 - l)]]; }
      else if (y > .36) { const t = 1 - kSm(.36, .46, y); W = [["upperleg" + s, 1 - t], ["lowerleg" + s, t]]; } else W = [["lowerleg" + s, 1]]; }   // 장화는 정강이에 통째로(발목에서 찌그러지지 않게)
    W.forEach(([b, w], k) => { si[i * 4 + k] = KBI[b]; sw[i * 4 + k] = w; });
  }
  geo.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); geo.setAttribute("skinWeight", new THREE.Float32BufferAttribute(sw, 4));
}
/* 뼈대 다시 맞추기: 다리를 늘린 비율(KPOS)과 흔들림 뼈(KSWAY). 동작은 회전만 쓰고, 골반 높낮이는 다리 길이에 맞춰 늘려요 */
function kitRig(nodes) {
  for (const k in KPOS) if (nodes[k]) nodes[k].position.set(...KPOS[k]);
  for (const k in KSWAY) { const b = new THREE.Bone(); b.name = k; b.position.set(...KSWAY[k][1]); nodes[KSWAY[k][0]].add(b); nodes[k] = b; }
}
function kitClip(n) {
  if (KIT.clips[n] !== undefined) return KIT.clips[n]; const c = KAY.clips[n]; if (!c) return null;
  if (c.userData && c.userData.own) return KIT.clips[n] = c;
  const L = []; for (const t of c.tracks) { if (/\.scale$/.test(t.name)) continue; if (/\.position$/.test(t.name)) { if (!/^hips\./.test(t.name)) continue; const q = t.clone(); for (let i = 0; i < q.values.length; i += 3) q.values[i + 1] *= .566 / .406; L.push(q); } else L.push(t); }
  return KIT.clips[n] = new THREE.AnimationClip(n, c.duration, L);
}
function mkChibi(spec, eq, armed) {
  const sp = cbOf(spec), root = THREE.SkeletonUtils.clone(KAY.src.rogue), g = new THREE.Group(), body = new THREE.Group(); g.add(body); body.add(root); root.scale.setScalar(KAY.sc);
  const nodes = {}, old = []; root.traverse(o => { if (o.name && !nodes[o.name]) nodes[o.name] = o; if (o.isMesh) old.push(o); });
  for (const m of old) m.parent.remove(m);
  kitRig(nodes); const rig = nodes.Rig || root; root.updateMatrixWorld(true);
  const skel = new THREE.Skeleton(KB.map(n => nodes[n])), eyes = [], shut = [];
  const pick = i => CB_COL[i] >= 0 ? CB_COL[i] : null;
  const tintOf = (role, kind) => role === "hair" ? CB_HAIR[sp.hr] : role === "skin" ? CB_SKIN[sp.sk] : role === "iris" ? CB_EYE[sp.ey] : role !== "cl1" ? null : kind === "top" || kind === "arms" ? pick(sp.tc) : kind === "legs" ? pick(sp.pc) : kind === "hat" ? pick(sp.hc) : kind === "cape" ? pick(sp.cc) : null;
  const put = (name, kind) => { for (const p of KIT.parts[name] || []) {
    const mat = toonPatch(TOON({ color: 0xffffff, vertexColors: true, gradientMap: gradTex })); mat.userData.own = 1; const tc = tintOf(p.role, kind); mat.color.setHex(tc != null ? tc : p.col); if (p.ds) mat.side = THREE.DoubleSide; if (p.role === "blush") { mat.transparent = true; mat.opacity = .45; mat.depthWrite = false; }
    if (COZY) { if (p.role === "skin") { mat.emissive.copy(mat.color); mat.emissiveIntensity = .16; } if (p.role === "metal") { mat.roughness = .34; mat.metalness = .28; } if (p.role === "hair") mat.roughness = .62; if (p.role === "eye" || p.role === "shut") mat.roughness = .35; if (p.role === "iris") { mat.emissive.copy(mat.color); mat.emissiveIntensity = .3; mat.roughness = .3; } if (p.role === "white" || p.role === "blush") { mat.emissive.copy(mat.color); mat.emissiveIntensity = .7; } }
    const m = new THREE.SkinnedMesh(p.geo, mat); m.name = "Kit_" + name; rig.add(m); m.updateMatrixWorld(true); m.bind(skel, m.matrixWorld);
    m.castShadow = !p.deco; m.frustumCulled = false; if (p.deco) m.userData.ol = 1;
    if (p.role === "eye" || p.role === "white" || p.role === "iris") eyes.push(m); else if (p.role === "shut") { m.visible = false; shut.push(m); } } };
  const cover = CB_HAT[sp.hat][1], full = cover && cover !== 5 && cover !== 8 && cover !== 7;   // 머리를 덮는 모자: 정수리 가닥은 빼요(뚫고 나오지 않게)
  put("head_0", "head"); put("hair_" + sp.head, "hair"); if (!full) put("hairtop_" + sp.head, "hair"); put("top_" + sp.body, "top"); put("arms_" + sp.body, "arms"); put("legs_" + ((sp.body === 2 || sp.body === 4) && sp.legs === 2 ? 0 : sp.legs), "legs");   // 긴 옷 밑에는 치마 대신 바지
  if (cover) put("hat_" + cover, "hat"); if (CB_CAPE[sp.cape][1]) put("cape_" + CB_CAPE[sp.cape][1], "cape");
  const hr = nodes.handslotr, hl = nodes.handslotl, wp = armed && eq && eq.weapon ? eq.weapon.e : null;
  if (wp && hr) { hr.add(wpModel(wp, eq.weapon.rar | 0)); const W2 = WP[wp] && WP[wp].two; if (W2 && hl) hl.add(wpModel(wp, eq.weapon.rar | 0)); }
  else if (spec && spec.prop && hr) hr.add(wpModel(spec.prop, 1));
  if (armed && eq && eq.armor && eq.armor.e === "🛡️" && hl && !(WP[wp] && (WP[wp].two || WP[wp].both))) hl.add(wpShield(eq.armor.rar | 0));
  else if (spec && spec.prop2 && hl) hl.add(wpShield(1));
  kOutline(root);
  if (eq && eq.ring && nodes.handl) { const r = new THREE.Mesh(geo("kring", () => new THREE.TorusGeometry(.06, .016, 6, 14)), HDR(0xf5d142, 2)); r.rotation.x = HALF; r.userData.ol = 1; nodes.handl.add(r); }
  const mixer = new THREE.AnimationMixer(root), acts = {};
  const act = n => { if (acts[n]) return acts[n]; const c = kitClip(n); return c ? (acts[n] = mixer.clipAction(c)) : null; };
  const stance = wp && WP[wp] && WP[wp].idle;
  return { g, body, root, nodes, la: new THREE.Group(), ra: new THREE.Group(), legs: [], h: 2.2, kay: true, cbk: true, armed: !!armed, stance: stance && kitClip(stance) ? stance : null, runC: wp && WP[wp] && WP[wp].run || null, mixer, act, base: null, baseA: null, one: null, walk: null, seed: Math.random() * 10, sway: { a: 0, v: 0, y: 0, yv: 0, ry: null }, blink: { eyes, shut, t: 1 + Math.random() * 3 } };
}
/* 망토·긴 머리 흔들림: 달리면 뒤로 날리고, 멈추면 출렁이며 가라앉고, 돌면 바깥으로 밀려요 */
function kitSway(e, mv) {
  const s = e.sway, N = e.nodes; if (!s || !N.cape) return; const dt = Math.min(DT, .05), t = vtime + e.seed, ry = e.g.rotation.y; let d = s.ry == null ? 0 : ry - s.ry; s.ry = ry; d = Math.atan2(Math.sin(d), Math.cos(d));
  const goal = (e.one ? .38 : mv ? .72 : .07) + Math.sin(t * (mv ? 11 : 1.7)) * (mv ? .09 : .025), gy = clamp(-d / Math.max(dt, .008) * .05, -.5, .5);
  s.v += ((goal - s.a) * 70 - s.v * 9) * dt; s.a += s.v * dt; s.yv += ((gy - s.y) * 60 - s.yv * 8) * dt; s.y += s.yv * dt;
  N.cape.rotation.set(s.a * .62, 0, s.y * .7); N.capeb.rotation.set(s.a * .5 + Math.sin(t * (mv ? 11 : 1.7) - 1) * (mv ? .12 : .03), 0, s.y * .6); N.hairb.rotation.set(s.a * .42, 0, s.y * .6 + Math.sin(t * 1.3) * .02);
}
/* 눈 깜빡임(자체 제작 얼굴): 2~5초마다 0.12초 동안 감은 눈으로 바꿔요 */
{ const k0 = kayTick; kayTick = function (e, mv) {
  if (e.hold) { const a = e.act(e.hold.clip); if (a) { e.mixer.stopAllAction(); a.reset().setEffectiveWeight(1).play(); a.paused = true; a.time = e.hold.t; e.mixer.update(0); } return; }   // 테스트용: 동작 한 순간에 멈춰 보기(__game.holdPose)
  const r = k0.call(this, e, mv), b = e.blink; if (e.sway) kitSway(e, mv); if (b && b.shut.length) { b.t -= DT; const c = b.t < 0; if (b.t < -.12) b.t = 2 + Math.random() * 3; if (b.c !== c) { b.c = c; b.eyes.forEach(m => { m.visible = !c; }); b.shut.forEach(m => { m.visible = c; }); } } return r; }; }
/* 마을 사람들: 직업 주민 6명 + 촌장 + 경비 (GDD 11장 초기 직업) */
const CB_NPC = {
  chief: { head: 6, body: 2, legs: 0, hat: 2, hc: 6, cape: 3, cc: 0, hr: 6, sk: 1, ey: 5, prop: "🪄" },
  guard: { head: 0, body: 3, legs: 4, hat: 1, cape: 1, cc: 5, hr: 1, sk: 2, ey: 0, prop: "🗡️", prop2: 1 },
};
