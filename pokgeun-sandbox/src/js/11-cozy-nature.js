/* ===== 포근 3D 자연물: 풀 · 꽃 · 나무 · 바위 =====
   모델 파일 없이 코드로 만들어요. 색은 꼭짓점마다 칠해서(아래 진한 초록 → 위 연두) 텍스처가 필요 없어요.
   이름마다 가까운 판(0)과 먼 간략 판(1)이 있고, 구역마다 InstancedMesh 하나로 그려요(20-world-chunks.js). */
// rn()은 이웃 칸끼리 규칙적이라 풀이 줄지어 보여요 → 비트를 섞는 난수
const crn = (x, y, k) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(k, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; };
const cnoise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g), a = crn(i, j, 1), b = crn(i + 1, j, 1), c = crn(i, j + 1, 1), d = crn(i + 1, j + 1, 1); return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; };
const czMix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), clamp(k, 0, 1)), czStep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/* ----- 땅 색: 칸마다 다른 색 대신 넓게 번지는 두 초록 ----- */
const CZGR = { 2: [0x93c250, 0x6da544], 3: [0x7fb04a, 0x578f3f], 6: [0x86a05c, 0x5f7f4a], 7: [0x9db866, 0x7f9a58], 8: [0xa8cf62, 0x82b84c], 1: [0xf4dda8, 0xead09a], 4: [0xf2dca0, 0xe2c684], 5: [0xf4f8fb, 0xdfeaf4], 9: [0xdcb47c, 0xcfa066] };
const czGround = (b, x, y) => { const c = CZGR[b]; return c && czMix(c[0], c[1], cnoise(x * .21, y * .21) * .75 + cnoise(x * .6 + 31, y * .6) * .35 - .05); };

/* ----- 조각 만들기 ----- */
// 같은 자리의 점을 합쳐요: 이음매 없이 둥글게 음영이 지고, 점 개수도 1/5로 줄어요
function czWeld(g) {
  const p = g.attributes.position, idx = g.index && g.index.array, n = idx ? idx.length : p.count, map = new Map(), P = [], I = [], at = [];
  for (let i = 0; i < n; i++) { const v = idx ? idx[i] : i, x = p.getX(v), y = p.getY(v), z = p.getZ(v), k = Math.round(x * 2e3) + "," + Math.round(y * 2e3) + "," + Math.round(z * 2e3); let j = map.get(k); if (j === undefined) { j = P.length / 3; map.set(k, j); P.push(x, y, z); } at.push(j); }
  for (let i = 0; i < n; i += 3) if (at[i] !== at[i + 1] && at[i + 1] !== at[i + 2] && at[i] !== at[i + 2]) I.push(at[i], at[i + 1], at[i + 2]);
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); o.setIndex(I); return o;
}
// g: 도형, col: 색 또는 (x, y, z, 위를 보는 정도) => 색, o: { at, r, s, bump(x, y, z) => 부풀리는 배율 }
function czPart(g, col, o = {}) {
  const w = czWeld(g), p = w.attributes.position;
  if (o.bump) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = o.bump(x, y, z); p.setXYZ(i, x * k, y * k, z * k); }
  if (o.s) w.scale(...o.s); if (o.r) w.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.r))); if (o.at) w.translate(...o.at);
  w.computeVertexNormals(); const N = w.attributes.normal, C3 = new Float32Array(p.count * 3), fixed = typeof col === "function" ? null : new THREE.Color(col);
  for (let i = 0; i < p.count; i++) (fixed || col(p.getX(i), p.getY(i), p.getZ(i), N.getY(i))).toArray(C3, i * 3);
  w.setAttribute("color", new THREE.BufferAttribute(C3, 3)); return w;
}
function czMerge(L, k = 1) {
  const P = [], N = [], Cc = [], I = []; let b = 0;
  for (const g of L) { const p = g.attributes.position; for (const v of p.array) P.push(v * k); for (const v of g.attributes.normal.array) N.push(v); for (const v of g.attributes.color.array) Cc.push(v); for (const i of g.index.array) I.push(i + b); b += p.count; g.dispose(); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.userData.shared = 1; return g;
}
const czBall = (r, d) => new THREE.IcosahedronGeometry(r, d), czLump = (r, q, a = .07) => (x, y, z) => 1 + a * Math.sin(x / r * 5.2 + q * 7) * Math.sin(y / r * 5 + q * 3) * Math.sin(z / r * 5.4 + q * 5) * 1.6;
const czLeaf = (lo, hi, y0, y1) => (x, y, z, ny) => czMix(lo, hi, czStep(y0, y1, y + Math.sin(x * 5 + z * 4) * .12) * .6 + ny * .32 + .08);
const czStem = (r0, r1, h, c, n = 7, o = {}) => czPart(new THREE.CylinderGeometry(r0, r1, h, n, 1, true).translate(0, h / 2, 0), c, o);

/* ----- 모델 목록 (f: 먼 간략 판) ----- */
const CZN = {
  // 몽글몽글한 나무
  oak: f => czMerge([[0, 2.15, 0, .95], [.68, 1.8, .2, .66], [-.66, 1.85, .1, .68], [.08, 1.75, .68, .64], [-.1, 1.8, -.66, .64], [.25, 2.75, .05, .62]].map(([x, y, z, r], i) => czPart(czBall(r, f ? 1 : (i ? 2 : 3) + (LITE() ? 0 : 1)), czLeaf(0x4a8a3f, 0xacd25c, 1.2, 3.1), { at: [x, y, z], bump: f ? null : czLump(r, i, .085) })).concat(czStem(.13, .24, 1.6, (x, y) => czMix(0x74492e, 0x966a48, y), f ? 5 : 9)), .74),
  // 층층이 치마를 두른 침엽수
  pine: f => czPine(f, 0x3d7a48, 0x8fbf63), spine: f => czPine(f, 0x3d7a48, 0x7fae6a, 1),
  dead: f => czMerge([czStem(.05, .15, 1.15, 0x9a7d62, f ? 5 : 8, { r: [0, 0, .07] }), czStem(.02, .055, .6, 0xa58a6e, 5, { r: [.2, 0, -.85], at: [-.04, .62, 0] }), czStem(.02, .05, .5, 0xa58a6e, 5, { r: [-.3, 0, .9], at: [-.05, .78, 0] }), ...(f ? [] : [czStem(.012, .03, .32, 0xb39a7e, 4, { r: [.6, 0, -.2], at: [.26, .92, .07] }), czStem(.012, .03, .3, 0xb39a7e, 4, { r: [-.7, 0, .3], at: [-.28, .98, -.06] })])]),
  // 늘어진 잎가지
  willow: f => { const L = [[0, 1.55, 0, .72], [.45, 1.35, .15, .5], [-.45, 1.38, -.1, .52], [0, 1.32, .45, .5], [.05, 1.32, -.45, .5]].map(([x, y, z, r], i) => czPart(czBall(r, f ? 1 : 2), czLeaf(0x53703f, 0xa3b868, .9, 2.1), { at: [x, y, z], s: [1, .8, 1], bump: f ? null : czLump(r, i) })), n = f ? 6 : 11;
    for (let i = 0; i < n; i++) { const a = i * 6.283 / n, r = .74 + (i % 3) * .07, h = .38 + (i * 7 % 4) * .06; L.push(czPart(czBall(1, 1), czLeaf(0x5a7a45, 0xa3b868, .5, 1.6), { s: [.17, h, .17], at: [Math.cos(a) * r, 1.18 - h * .4, Math.sin(a) * r], r: [0, -a, 0] })); }
    return czMerge([...L, czStem(.12, .22, 1.2, 0x6e5640, f ? 5 : 8)]); },
  cactus: f => { const g = (x, y, z, ny) => czMix(0x4f8f52, 0x93c878, y * .7 + ny * .3), cap = (r, h, o) => czPart(new THREE.CapsuleGeometry(r, h, f ? 2 : 3, f ? 6 : 9), g, o);
    return czMerge([cap(.19, .66, { at: [0, .5, 0] }), cap(.095, .24, { at: [.33, .72, 0] }), cap(.085, .14, { at: [.24, .52, 0], r: [0, 0, HALF] }), cap(.085, .18, { at: [-.3, .56, 0] }), cap(.08, .1, { at: [-.22, .42, 0], r: [0, 0, HALF] }), ...[0, 1, 2, 3, 4].map(i => czPart(czBall(.055, f ? 0 : 1), 0xf58ab0, { s: [1, .6, 1], at: [Math.cos(i * 1.257) * .06, 1.03, Math.sin(i * 1.257) * .06] })), czPart(czBall(.04, f ? 0 : 1), 0xffd25a, { at: [0, 1.06, 0] })]); },
  // 이끼 낀 둥근 바위
  rock: f => czMerge([czStone(.46, f ? 1 : 3, 1, [0, .2, 0]), ...(f ? [] : [czStone(.2, 2, 2.3, [-.42, .08, .26]), czStone(.13, 1, 4.1, [.4, .05, .34])])]),
  ore: f => czMerge([czStone(.44, f ? 1 : 3, 1, [0, .18, 0], 0x74708a, 0x9c99b4), ...[[.14, .62, .02, .12, .5, 0x7df0ff, [.1, 0, -.3]], [-.16, .56, .02, .1, .38, 0xffb84a, [.1, 0, .45]], [.0, .5, .24, .09, .36, 0x7df0ff, [.75, 0, 0]], [-.36, .26, .22, .08, .3, 0x7df0ff, [.6, 0, .9]], [.42, .3, .2, .07, .26, 0xffb84a, [.5, 0, -.9]]].map(([x, y, z, r, h, c, ro]) => czPart(new THREE.CylinderGeometry(r * .15, r, h, 5, 1), new THREE.Color(c).multiplyScalar(1.15), { at: [x, y, z], r: ro }))]),
  bush: f => czMerge([[0, .28, 0, .36], [.3, .2, .08, .25], [-.3, .21, .05, .26], [.04, .2, .27, .25], [-.02, .22, -.26, .25]].map(([x, y, z, r], i) => czPart(czBall(r, f ? 1 : 2), czLeaf(0x4d8a3f, 0xa3ca58, .05, .62), { at: [x, y, z], s: [1, .9, 1], bump: f ? null : czLump(r, i + 2) })).concat([[.3, .34, .24], [-.26, .3, .28], [.08, .56, .2], [.46, .24, .02], [-.12, .5, -.24], [-.46, .26, -.04], [.04, .3, .5]].slice(0, f ? 4 : 7).map(([x, y, z]) => czPart(czBall(.055, f ? 0 : 1), 0x7a4fb4, { at: [x, y, z] })))),
};
function czPine(f, lo, hi, snow) {
  const L = [czStem(.1, .17, .6, 0x7a5236, f ? 5 : 8)], n = f ? 7 : 14, half = f ? 1 : 0;
  [[.4, .78, .95], [.95, .62, .85], [1.45, .44, .8]].forEach(([y, r, h], k) => {
    const pts = (f ? [[0, h], [r * .5, h * .42], [r, .04], [r * .4, .1]] : [[0, h], [r * .16, h * .86], [r * .5, h * .45], [r * .84, h * .18], [r, .05], [r * .9, -.02], [r * .45, .1]]).reverse().map(p => new THREE.Vector2(...p));
    const col = (x, yy, z, ny) => { const g = czMix(lo, hi, czStep(.35, 2.1, yy) * .55 + czStep(r * .35, r, Math.hypot(x, z)) * .35 + ny * .12); return snow ? g.lerp(new THREE.Color(0xf6fafd), czStep(.12, .42, ny) * .95) : g; };
    L.push(czPart(new THREE.LatheGeometry(pts, n), col, { at: [0, y, 0], r: [0, k * .9, 0], bump: half ? null : (x, yy, z) => 1 + .05 * Math.sin(Math.atan2(z, x) * 7) * czStep(r * .3, r, Math.hypot(x, z)) }));
  });
  return czMerge(L, 1.02);
}
function czStone(r, d, q, at, lo = 0x8f8c96, hi = 0xb9c08a) {
  return czPart(czBall(r, d), (x, y, z, ny) => czMix(lo, hi, czStep(.35, .95, ny) * czStep(.1, .32, y + Math.sin(x * 9 + q) * .05)), { s: [1.12, .78, 1], at, r: [0, q, 0], bump: (x, y, z) => { const a = x / r * .4, b = y / r * .4, c = z / r * .4; return 1 + .2 * Math.sin(a * 5 + q) * Math.cos(c * 4 + q * .7) - .1 * Math.sin(b * 7 + q); } });
}
const CZGC = {}, czGeo = (nm, far = 0) => CZGC[nm + far] || (CZGC[nm + far] = CZN[nm](far)), CZTREE = new Set(["oak", "pine", "spine", "willow"]);
let CZM = null;
// 나무 잎은 바람에 살짝 흔들리고, 주인공을 가리면 비쳐 보여요(addFade)
const czMat = nm => { CZM ||= { tree: addFade(windMat({ vertexColors: true }, .016)), soft: windMat({ vertexColors: true, side: THREE.DoubleSide }, .03), rigid: toonPatch(TOON({ vertexColors: true })) }; return CZTREE.has(nm) ? CZM.tree : CZSOFT.has(nm) ? CZM.soft : CZM.rigid; };
function czModel(nm, k = 1) { const g = new THREE.Group(), m = new THREE.Mesh(czGeo(nm), czMat(nm)); m.castShadow = m.receiveShadow = true; g.add(m); g.scale.setScalar(k); return g; }
const czTintC = new THREE.Color();
// 같은 모양이라도 조금씩 다른 색: 나무는 노란빛~푸른빛, 바위는 밝기(사막은 모래색)
const czTint = (nm, x, y, b) => { const a = crn(x, y, 3), k = .92 + crn(x, y, 4) * .16; return CZTREE.has(nm) || nm === "bush" || nm === "fern" ? czTintC.setRGB(k * (.9 + a * .24), k, k * (1.06 - a * .2)) : b === 4 ? czTintC.setRGB(k * 1.18, k * 1.0, k * .8) : b === 5 ? czTintC.setRGB(k * 1.08, k * 1.1, k * 1.2) : czTintC.setRGB(k, k, k); };

/* ----- 풀 · 꽃 ----- */
let CZG = null;
const CZGF = { value: new THREE.Vector2(16, 25) };   // 풀이 작아지며 사라지는 거리(칸)
function czGrassParts() {
  if (CZG) return CZG;
  const make = (P, N, Cc, I) => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3)); g.setIndex(I); g.userData.shared = 1; return g; };
  const P = [], N = [], V = [], I = [];
  for (let i = 0; i < 6; i++) { const a = i * 1.05 + .3, r = .05 + (i % 3) * .09, w = .036, L = .1, y = .2 + (i % 3) * .055, cx = Math.cos(a), sx = Math.sin(a), b = P.length / 3;
    for (const [u, v, o, c] of [[-w, 0, 0, .84], [w, 0, 0, .84], [-w * .7, y * .6, L * .35, 1.04], [w * .7, y * .6, L * .35, 1.04], [0, y, L, 1.3]]) { P.push(cx * (r + o) - sx * u, v, sx * (r + o) + cx * u); N.push(0, 1, 0); V.push(c, c, c * .88); }
    I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2, b + 2, b + 3, b + 4); }
  const FP = [], FN = [], FV = [], FI = [], tri = (a, b, c, k) => { for (const p of [a, b, c]) { FI.push(FP.length / 3); FP.push(...p); FN.push(0, 1, 0); FV.push(...k); } }, Y = .3;
  tri([-.011, 0, 0], [.011, 0, 0], [0, Y, 0], [.3, .55, .18]); tri([0, 0, -.011], [0, 0, .011], [0, Y, 0], [.3, .55, .18]);
  for (let i = 0; i < 5; i++) { const p = (d, r, y) => [Math.cos(i * 1.257 + d) * r, y, Math.sin(i * 1.257 + d) * r], a = p(-.52, .068, Y + .012), b = p(-.24, .102, Y + .006), c = p(.24, .102, Y + .006), d = p(.52, .068, Y + .012), o = [0, Y - .006, 0]; tri(o, a, b, [1, 1, 1]); tri(o, b, c, [1, 1, 1]); tri(o, c, d, [1, 1, 1]); tri([0, Y + .032, 0], p(-.63, .034, Y + .014), p(.63, .034, Y + .014), [1, .6, .1]); }
  const mk = far => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    m.onBeforeCompile = sh => { sh.uniforms.uWind = WIND; sh.uniforms.uPP = PPOS; sh.uniforms.uGF = CZGF;
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWind; uniform vec3 uPP; uniform vec2 uGF;").replace("#include <begin_vertex>", `#include <begin_vertex>
#ifdef USE_INSTANCING
{ vec3 ip = (modelMatrix * instanceMatrix[3]).xyz; float q = position.y * position.y * 1.3; transformed.x += (sin(uWind * 1.6 + ip.x * .6 + ip.z * .4) + .4 * sin(uWind * 3.7 + ip.z * 2.0)) * q; transformed.z += cos(uWind * 1.3 + ip.x * .5) * q * .6;
  vec2 dp = ip.xz - uPP.xz; float dd = length(dp); transformed *= 1.0 - smoothstep(uGF.x, uGF.y, dd); float pr = 1.0 - smoothstep(.25, .75, dd); transformed.y *= 1.0 - pr * .55; transformed.xz += dp * pr * .5 * position.y; }
#endif`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n normal = normalize(vNormal);"); };   // 풀잎 뒷면이 까맣게 되지 않게
    m.customProgramCacheKey = () => "czgrass"; return m; };
  return (CZG = { grass: make(P, N, V, I), flower: make(FP, FN, FV, FI), m: mk() });
}
const CZFC = [0xfff4f0, 0xffb3c0, 0xffdc7a, 0xc9b4f5].map(c => new THREE.Color(c));
const czDens = () => gfxLv === "low" ? 2 : TOUCHDEV || gfxLv === "mid" ? 3 : 5;   // 한 칸에 심는 풀 포기
// 풀 한 칸: 뭉친 곳과 빈 곳이 자연스럽게 섞이게. (x, y)는 무늬용 좌표, (px, pz)는 놓을 자리
function czCell(list, x, y, px, h, pz, col, k = 1, sz = 1, fp = 0) {   // k 빽빽한 정도, sz 풀 키, fp 꽃밭 색(1~4, 0은 꽃밭 아님)
  const n = Math.round(czDens() * k * clamp((cnoise(x * .23, y * .23) - .16) * 2.1, .12, 1.15));
  const at = typeof h === "function" ? h : () => h;   // 언덕에서는 포기마다 땅 높이가 달라요(null이면 심지 않음)
  for (let i = 0; i < n; i++) { const X = px + crn(x, y, 20 + i), Z = pz + crn(x, y, 40 + i), Y = at(X, Z); if (Y !== null) list.g.push([X, Y, Z, (.6 + crn(x, y, 60 + i) * .55) * sz, crn(x, y, 80 + i) * 6.283, col, .96 + crn(x, y, 90 + i) * .18]); }
  if (fp) { for (let i = 0; i < (LITE() ? 2 : 3); i++) { const X = px + crn(x, y, 101 + i), Z = pz + crn(x, y, 111 + i), Y = at(X, Z); if (Y !== null) list.f.push([X, Y, Z, .85 + crn(x, y, 121 + i) * .5, crn(x, y, 131 + i) * 6.283, CZFC[crn(x, y, 141 + i) < .78 ? fp - 1 : Math.floor(crn(x, y, 151 + i) * 4)], 1]); } return; }
  if (crn(x, y, 7) < (cnoise(x * .17 + 60, y * .17) > .56 ? .2 : .02) * k) { const X = px + crn(x, y, 8), Z = pz + crn(x, y, 9), Y = at(X, Z); if (Y !== null) list.f.push([X, Y, Z, .8 + crn(x, y, 10) * .5, crn(x, y, 11) * 6.283, CZFC[Math.floor(crn(x, y, 12) * 4)], 1]); }
}
function czGrassMeshes(list) {
  const p = czGrassParts(), mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(), out = [];
  for (const [L, g] of [[list.g, p.grass], [list.f, p.flower]]) { if (!L.length) continue; const im = new THREE.InstancedMesh(g, p.m, L.length);
    L.forEach((t, i) => { q.setFromAxisAngle(up, t[4]); mm.compose(pv.set(t[0], t[1], t[2]), q, sv.setScalar(t[3])); im.setMatrixAt(i, mm); im.setColorAt(i, c.copy(t[5]).multiplyScalar(t[6])); }); im.castShadow = false; im.receiveShadow = true; im.computeBoundingSphere(); out.push(im); }
  return out;
}

/* ----- 물: 꼭짓점 색 r = (수심 / 3 + .1), 0.1이 물가 ----- */
const CZWU = { t: { value: 0 }, day: { value: new THREE.Color(1, 1, 1) }, hor: { value: new THREE.Color(0xc6e6f6) }, top: { value: new THREE.Color(0x7fc0ea) }, sun: { value: new THREE.Vector3(-.4, .8, .4) }, spec: { value: 1 } };
let CZWM = null;
function czWaterMat() {
  if (CZWM) return CZWM;
  CZWM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexColors: true, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...CZWU },
    vertexShader: "varying vec3 vW; varying float vD;\n#include <fog_pars_vertex>\nvoid main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vD = (color.r - .1) * 3.0; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}",
    fragmentShader: `uniform float t, spec; uniform vec3 day, hor, top, sun; varying vec3 vW; varying float vD;
#include <fog_pars_fragment>
float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }
void main(){ vec2 p = vW.xz; float d = vD, a = n(p * 1.1 + vec2(t * .25, t * .1)), b = n(p * 2.6 - vec2(t * .2, -t * .3)), e = n(p * 5.0 + t * .3);
  vec3 N = normalize(vec3((a - .5) * .35 + (b - .5) * .25, 1.0, (b - .5) * .35 - (a - .5) * .2)), E = normalize(cameraPosition - vW), L = reflect(-E, N);
  vec3 ws = vec3(.23, .69, .70), wd = vec3(.045, .27, .52), c = mix(ws, wd, smoothstep(.02, 1.5, d + (a - .5) * .25)) * day;
  float fr = pow(1.0 - max(dot(N, E), 0.0), 3.0); c = mix(c, mix(hor, top, clamp(L.y * 1.4, 0.0, 1.0)), .1 + fr * .5);
  c += ws * day * smoothstep(.42, .5, abs(a - b) + e * .12) * .14; c += vec3(1.0, .95, .82) * pow(max(dot(L, normalize(sun)), 0.0), 160.0) * 1.1 * spec;
  float s1 = smoothstep(.1 + .05 * b, .03, d), wv = fract(d * 2.4 + t * .16 + a * .35), s2 = smoothstep(.84, .93, wv) * smoothstep(1.0, .96, wv) * smoothstep(.62, .1, d) * smoothstep(.3, .5, e + b * .3);
  c = mix(c, mix(vec3(1.0), hor, .3) * day, clamp(s1 * .85 + s2 * .8, 0.0, 1.0)); gl_FragColor = vec4(c, mix(.6, .96, smoothstep(0.0, .9, d)));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}` }); for (const k in CZWU) CZWM.uniforms[k] = CZWU[k]; return CZWM;
}
function czWaterTick(dk) { const n = clamp(dk / .55, 0, 1), u = CZWU; u.t.value = vtime % 3600; u.day.value.setRGB(1 - n * .8, 1 - n * .72, 1 - n * .5); if (S3.background && S3.background.isColor) { u.hor.value.copy(S3.background); u.top.value.copy(S3.background).lerp(new THREE.Color(n > .5 ? 0x0c1a48 : 0x5aa6e0), .6); } u.sun.value.set(-9, 17, 7); u.spec.value = 1 - n * .6; }
