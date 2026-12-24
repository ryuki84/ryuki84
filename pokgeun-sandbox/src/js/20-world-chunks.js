/* ----- 모델 (인스턴싱용으로 합쳐서 구움) ----- */
function bake(group) {
  group.updateMatrixWorld(true); const P = [], Nn = [], Cc = [];
  group.traverse(m => {
    if (!m.isMesh) return; const g = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()); g.applyMatrix4(m.matrixWorld);
    const col = m.material.color || new THREE.Color(1, 1, 1), pa = g.attributes.position.array, na = g.attributes.normal.array;
    for (let i = 0; i < pa.length; i++) { P.push(pa[i]); Nn.push(na[i]); } for (let i = 0; i < pa.length / 3; i++) Cc.push(col.r, col.g, col.b);
  });
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); bg.setAttribute("normal", new THREE.Float32BufferAttribute(Nn, 3)); bg.setAttribute("color", new THREE.Float32BufferAttribute(Cc, 3));
  bg.userData.shared = 1; return bg;
}
const BAKED = {};
const baked = (n, mk) => BAKED[n] || (BAKED[n] = bake(mk()));
const grpOf = f => { const g = new THREE.Group(); f(g); return g; };
const MK = {
  oak: () => grpOf(g => { C(g, .1, .15, .8, 0x7d5433, 0, .4, 0, 7); Sp(g, .62, 0x3d8444, 0, 1.1, 0); Sp(g, .46, 0x4a9a4a, -.32, 1.38, .1); Sp(g, .4, 0x5aa84a, .3, 1.32, -.1); Sp(g, .3, 0x6dbb4f, 0, 1.6, 0); }),
  pine: () => grpOf(g => { C(g, .09, .13, .5, 0x7d5433, 0, .25, 0, 6); for (let k = 0; k < 3; k++) K(g, .62 - k * .14, .75, k % 2 ? 0x3d8444 : 0x2f6b3a, 0, .8 + k * .5, 0, 7); g.scale.setScalar(.95); }),
  spine: () => grpOf(g => { C(g, .09, .13, .5, 0x7d5433, 0, .25, 0, 6); for (let k = 0; k < 3; k++) { K(g, .62 - k * .14, .75, 0x3d8444, 0, .8 + k * .5, 0, 7); K(g, .5 - k * .12, .4, 0xf2f7fb, 0, .98 + k * .5, 0, 7); } g.scale.setScalar(.95); }),
  dead: () => grpOf(g => { C(g, .07, .11, 1, 0x8a7050, 0, .5, 0, 5); B(g, .5, .07, .07, 0x8a7050, .2, .8, 0, { r: [0, 0, .7] }); B(g, .4, .06, .06, 0x8a7050, -.15, .6, 0, { r: [0, 0, -.8] }); }),
  willow: () => grpOf(g => { C(g, .1, .15, .8, 0x6a5238, 0, .4, 0, 6); Sp(g, .62, 0x4a6a3a, 0, 1.05, 0, { s: [1.2, .8, 1.2] }); for (const [x, z] of [[.5, 0], [-.5, .1], [0, .5], [0, -.5], [.35, .35], [-.35, -.35]]) B(g, .06, .5, .06, 0x6f8a5a, x, .65, z); Sp(g, .1, 0x7a5a9a, .3, 1.35, .2); }),
  cactus: () => grpOf(g => { C(g, .13, .15, .95, 0x4a9a4a, 0, .48, 0, 7); C(g, .08, .08, .4, 0x4a9a4a, .26, .55, 0, 6); B(g, .2, .08, .08, 0x4a9a4a, .15, .45, 0); Sp(g, .07, 0xe8508a, 0, .98, 0); }),
  rock: () => grpOf(g => { I(g, .42, 0x8a8e9e, 0, .22, 0, { s: [1.1, .7, 1], r: [.2, .6, 0] }); I(g, .22, 0xb8bcc8, -.2, .2, .15, { s: [1, .7, 1] }); }),
  ore: () => grpOf(g => { I(g, .42, 0x6c7080, 0, .22, 0, { s: [1.1, .7, 1], r: [.2, .6, 0] }); K(g, .1, .4, 0x6ee7ff, .15, .5, .05, 4, { r: [.2, 0, -.3] }); K(g, .08, .3, 0xf0a23c, -.15, .45, -.05, 4, { r: [-.2, 0, .3] }); K(g, .07, .25, 0x6ee7ff, .0, .45, .2, 4); }),
  bush: () => grpOf(g => { Sp(g, .38, 0x3d8444, 0, .25, 0, { s: [1.2, .75, 1] }); Sp(g, .28, 0x6dbb4f, -.1, .38, .1); for (const [x, y, z] of [[.3, .3, .25], [-.25, .25, .3], [.1, .5, .2], [.35, .2, -.1]]) Sp(g, .06, 0x6b4a9e, x, y, z); }),
  tuft: () => grpOf(g => { for (const [x, z, s] of [[0, 0, 1], [.1, .05, .7], [-.08, .06, .8]]) K(g, .05, .28 * s, 0x4f9a3e, x, .13 * s, z, 4); }),
  wall: () => grpOf(g => { if (HILL) B(g, .94, 1.4, .94, 0x7a6a58, 0, -.68, 0); B(g, .98, 1.3, .98, 0x9a7048, 0, .65, 0); B(g, 1.02, .12, 1.02, 0x7d5433, 0, 1.3, 0); for (const y of [.35, .75, 1.1]) B(g, 1, .05, 1, 0x7d5433, 0, y, 0); }),
  swall: () => grpOf(g => { if (HILL) B(g, .96, 1.4, .96, 0x7c7f8c, 0, -.68, 0); B(g, .98, 1.3, .98, 0x8a8e9e, 0, .65, 0); B(g, 1.02, .12, 1.02, 0xb8bcc8, 0, 1.3, 0); for (const y of [.4, .85]) B(g, 1, .05, 1, 0x6c7080, 0, y, 0); }),
};
const TREEOLD = { birch: "oak", maple: "oak", cherry: "oak", poplar: "pine", palm: "oak" };   // 포근 3D가 아닌 그림체에는 새 나무 모양이 없어요
const treeVar = (x, y) => { const n = isIn(x - WC0, y - WC0) && TREES[ISL.sp[isIx(x - WC0, y - WC0)] - 1] || "oak"; return COZY ? n : TREEOLD[n] || n; };

/* ----- 구조물 모델 ----- */
function mkShrine() { const g = new THREE.Group(); B(g, 1, .18, 1, 0x8a8e9e, 0, .09, 0); C(g, .2, .26, 1.3, 0xb8bcc8, 0, .8, 0, 6); const cr = new THREE.Mesh(geo("shc", () => new THREE.OctahedronGeometry(.26)), HDR(0x6ee7ff)); cr.position.y = 1.7; g.add(cr); g.userData.spin = cr; g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g; }
function mkBoard() { const g = new THREE.Group(); for (const x of [-.4, .4]) B(g, .1, 1.3, .1, 0x7d5433, x, .65, 0); B(g, 1.1, .7, .08, 0xa87645, 0, 1.0, 0); for (const [x, y] of [[-.28, 1.1], [.1, 1.05], [.3, .9]]) B(g, .25, .3, .02, 0xfff3d6, x, y, .06); B(g, 1.2, .08, .14, 0x7d5433, 0, 1.4, 0); return g; }
function mkTent(c) { const g = new THREE.Group(); K(g, .85, 1.2, c, 0, .6, 0, 4, { r: [0, .78, 0] }); B(g, .35, .6, .05, 0x2a1c14, 0, .3, .5); return g; }
function mkChest(open) { const g = new THREE.Group(); B(g, .8, .4, .5, 0x8a5a34, 0, .2, 0); B(g, .82, .06, .52, 0xe8b84a, 0, .1, 0); const lid = new THREE.Group(); lid.position.set(0, .4, -.25); B(lid, .8, .2, .5, 0x9a6a3e, 0, .1, .25); B(lid, .1, .12, .06, 0xf5d142, 0, .05, .5); lid.rotation.x = open ? -1.1 : 0; g.add(lid); if (open) B(g, .6, .06, .3, 0xf5d142, 0, .42, 0); g.traverse(m => { if (m.isMesh) m.castShadow = true; }); return g; }
function mkPillar(h) { const g = new THREE.Group(); C(g, .2, .24, h, 0xb8bcc8, 0, h / 2, 0, 7); B(g, .6, .12, .6, 0x8a8e9e, 0, .06, 0); if (h > 1.2) B(g, .55, .12, .55, 0x8a8e9e, 0, h + .05, 0); return g; }
function mkCampfire() { const g = new THREE.Group(); for (let i = 0; i < 6; i++) { const a = i * 1.047; Sp(g, .1, 0x6c7080, Math.cos(a) * .32, .08, Math.sin(a) * .32, { s: [1, .7, 1] }); } B(g, .5, .08, .08, 0x5a3a22, 0, .1, 0, { r: [0, .6, 0] }); B(g, .5, .08, .08, 0x5a3a22, 0, .1, 0, { r: [0, -.6, 0] }); const f = flame(g, 0, .3, 0, 1.6); g.userData.flame = f; return g; }
function mkWorkbench() { const g = new THREE.Group(), W1 = 0x7d5433, W2 = 0xb07a48; B(g, .92, .1, .6, W2, 0, .62, 0); for (const [x, z] of [[-.38, -.22], [.38, -.22], [-.38, .22], [.38, .22]]) B(g, .08, .58, .08, W1, x, .29, z); B(g, .8, .06, .48, W1, 0, .22, 0);
  B(g, .26, .05, .1, 0x9aa0ac, -.18, .7, .05, { r: [0, .4, 0] }); B(g, .05, .05, .22, W1, .2, .7, -.05); B(g, .16, .08, .06, 0x6c7080, .2, .72, .07); B(g, .2, .14, .14, 0xc89a5a, .3, .74, -.15); return g; }
function mkFarm(stage, kind) { const g = new THREE.Group(); B(g, .96, .1, .96, 0x6a4a2a, 0, .05, 0, { cs: false }); if (stage >= 0) for (const [x, z] of [[-.25, -.25], [.25, -.25], [-.25, .25], [.25, .25]]) { C(g, .02, .03, .12 + stage * .18, 0x4a9a4a, x, .12 + (.06 + stage * .09), z, 4); if (stage > 0) Sp(g, .08 + stage * .02, 0x6dbb4f, x, .22 + stage * .2, z, { s: [1.3, .6, 1.3] }); if (stage >= 2) Sp(g, .06, 0xe8508a, x + .05, .42, z); } return g; }

/* ----- 청크 ----- */
const WM = {}, FOAM1 = new THREE.Color(1, 0, 0), FOAM0 = new THREE.Color(0, 0, 0), RIGIDN = new Set(["rock", "ore", "wall", "swall"]);
function wmats() { if (!WM.top) { WM.top = GRD ? groundMat() : VMAT(detailTex()); WM.side = GRD ? toonPatch(TOON({ vertexColors: true, map: GRD.RK, normalMap: GRD.RKN, color: new THREE.Color(2.6, 2.5, 2.3) })) : VMAT(); WM.water = WATERMAT; WM.inst = windMat({ vertexColors: true }, .07); WM.rigid = TOON({ vertexColors: true, gradientMap: gradTex }); } return WM; }
function biomeCol(b, x, y) { return COZY && czGround(b, x, y) || new THREE.Color(BIO_C[b]).offsetHSL(0, 0, (rn(x, y, 1) - .5) * (b === 5 ? .03 : .07)); }
const cropStage = k => { const c = S.crops[k]; return c ? Math.min(2, Math.floor((Date.now() - c.t0) / 40000)) : -1; };
/* 포근 3D 땅: 칸마다 네모를 쌓는 대신 높이 격자 하나로 이은 부드러운 언덕. 색은 바이옴 + 물가 모래 + 가파른 바위 + 산꼭대기 눈 */
const CZS = { sand: new THREE.Color(0xf4dca6), wet: new THREE.Color(0xd2ab78), bed: new THREE.Color(0x9fc2a4), rock: new THREE.Color(0xb3a48e), rockD: new THREE.Color(0x8c7f74), snow: new THREE.Color(0xfafcff), path: new THREE.Color(0xa98558) };
const CZRD = new THREE.Color();
const plazaD = (x, y) => Math.hypot(x - WC0 - .5, y - WC0 - .5) - 7.7, roadAt = (x, y) => Math.min(pdAt(x, y), plazaD(x, y));   // 길 가장자리까지 거리(길 안이 -)
const subBio = (X, Y) => { const b = wb(X, Y); return b === 9 && isIn(X - WC0, Y - WC0) ? ISL.ub[isIx(X - WC0, Y - WC0)] : b; };
function landColor(x, y, h, ny, out) {   // 둘레 네 칸을 섞되, 경계가 자로 그은 듯하지 않게 살짝 흔들어요. 길은 칸이 아니라 곡선 그대로 칠해요
  const jx = (cnoise(x * .9 + 11, y * .9) - .5) * .9, jy = (cnoise(x * .9, y * .9 + 23) - .5) * .9; let n = 0, fo = 0, be = 0; out.setRGB(0, 0, 0);
  for (const [dx, dy] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) { const X = Math.floor(x + dx + jx * .5), Y = Math.floor(y + dy + jy * .5), b = subBio(X, Y); if (b === 0) continue; out.add(biomeCol(b, X, Y)); n++; if (b === 3) fo++; else if (b === 1) be++; }
  if (n) out.multiplyScalar(1 / n); else out.copy(CZS.sand);
  const wob = (cnoise(x * .5 + 7, y * .5) - .5) * .5, pd = roadAt(x, y) + (cnoise(x * 1.1 + 5, y * 1.1) - .5) * .5;
  if (pd < .55) { czMix(0xdfba84, 0xcfa56c, cnoise(x * .45, y * .45) * .8 + cnoise(x * 1.7, y * 1.7) * .3).toArray(CZT3); CZRD.fromArray(CZT3); if (fo) CZRD.lerp(CZS.path, fo / (n || 1) * .62); out.lerp(CZRD, smooth01(.5, -.15, pd) * (1 - be / (n || 1) * .75)); }
  if (inland(x, y)) { const wd = wdAt(x, y), q = wd + wob; if (pd > -.2 || wd < .4) out.lerp(CZS.sand, smooth01(1.05, .35, q) * .8); out.lerp(CZS.wet, smooth01(.3, .02, wd)); return out.lerp(CZS.bed, smooth01(-.2, -1.2, h - WLV)); }
  const d = h - SEA; out.lerp(CZS.rockD, smooth01(.87, .72, ny + wob * .1) * .55); out.lerp(CZS.rock, smooth01(.9, .74, ny + wob * .12) * (.75 + .25 * Math.sin(h * 3 + wob * 6)));
  out.lerp(CZS.snow, smooth01(11.5, 14, h + wob * 4) * smooth01(.55, .8, ny));
  out.lerp(CZS.sand, smooth01(.95, .45, d + wob)); out.lerp(CZS.wet, smooth01(.24, .08, d)); return out.lerp(CZS.bed, smooth01(-.3, -1.6, d));
}
const CZT3 = [0, 0, 0];
let LANDIX = null, CZWAT = null;
function landIndex(skip) {
  if (!skip && LANDIX) return LANDIX; const I = [], N1 = CHK * HS + 1; for (let j = 0; j < N1 - 1; j++) for (let i = 0; i < N1 - 1; i++) { if (skip && skip(Math.floor(i / HS), Math.floor(j / HS))) continue; const a = j * N1 + i, b = a + 1, c = a + N1, d = c + 1; I.push(a, c, d, a, d, b); }
  return skip ? I : (LANDIX = I);
}
function landMeshes(cx, cy, skip) {
  const g = hGrid(cx, cy), N1 = CHK * HS + 1, x0 = cx * CHK, y0 = cy * CHK, P = new Float32Array(N1 * N1 * 3), N = new Float32Array(N1 * N1 * 3), Cc = new Float32Array(N1 * N1 * 3), U = new Float32Array(N1 * N1 * 2), c = new THREE.Color(), v = new THREE.Vector3(); let wet = false;
  for (let j = 0; j < N1; j++) for (let i = 0; i < N1; i++) { const o = (j + 1) * HN + i + 1, k = j * N1 + i, h = g[o]; if (h < waterY(x0 + i / HS, y0 + j / HS) + .02) wet = true;
    v.set(g[o - 1] - g[o + 1], 2 / HS, g[o - HN] - g[o + HN]).normalize(); P.set([i / HS, h, j / HS], k * 3); v.toArray(N, k * 3); landColor(x0 + i / HS, y0 + j / HS, h, v.y, c).toArray(Cc, k * 3); U.set([i / HS * .5, j / HS * .5], k * 2); }
  const bg = new THREE.BufferGeometry(); bg.setAttribute("position", new THREE.BufferAttribute(P, 3)); bg.setAttribute("normal", new THREE.BufferAttribute(N, 3)); bg.setAttribute("color", new THREE.BufferAttribute(Cc, 3)); bg.setAttribute("uv", new THREE.BufferAttribute(U, 2)); bg.setIndex(landIndex(skip));
  const land = new THREE.Mesh(bg, wmats().top); land.receiveShadow = land.castShadow = true; if (!wet) return [land];
  const WP = [], WD = [], WI = []; for (let j = 0; j < N1 - 1; j++) for (let i = 0; i < N1 - 1; i++) { const o = (j + 1) * HN + i + 1, q = [g[o], g[o + 1], g[o + HN], g[o + HN + 1]]; const WY_ = waterY(x0 + (i + .5) / HS, y0 + (j + .5) / HS); if (Math.min(...q) > WY_ + .12) continue; const b = WP.length / 3; [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(([a, e], n) => { WP.push((i + a) / HS, WY_, (j + e) / HS); WD.push(clamp((WY_ - q[n]) / 3 + .1, 0, 1), 0, 0); }); WI.push(b, b + 2, b + 3, b, b + 3, b + 1); }
  const wg = new THREE.BufferGeometry(); wg.setAttribute("position", new THREE.Float32BufferAttribute(WP, 3)); wg.setAttribute("color", new THREE.Float32BufferAttribute(WD, 3)); wg.setIndex(WI); const w = new THREE.Mesh(wg, czWaterMat()); w.renderOrder = 1; return [land, w];
}
function buildChunk(cx, cy) {
  const W = WORLD, M_ = wmats(), x0 = cx * CHK, y0 = cy * CHK, grp = new THREE.Group(), top = new GB(x0, y0), side = new GB(x0, y0), water = new GB(x0, y0), inst = {}, czl = { g: [], f: [] }, ch = { grp, cx, cy, dirty: false, lit: [], flames: [], spins: [], crops: [], water: null };
  const gc = (x, y) => gy(x + .5, y + .5), hgt = (x, y) => wb(x, y) === 0 ? -.32 : wc(x, y) === CELL.CLIFF ? 1.3 : 0;
  const pushI = (name, x, y, h, sc = 1, ro) => { (inst[name] ||= []).push([x, y, h, sc, ro]); };
  const VW = new Map(), vw = (x, y) => { const k = y * 4096 + x; let v = VW.get(k); if (!v) { v = [0, 0, 0, 0, 0, 0]; let n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const xx = x + dx, yy = y + dy, bb = wb(xx, yy); if (bb === undefined) continue; const cc = wc(xx, yy), l = cc === CELL.FLOOR || cc === CELL.FARM ? 5 : BIOL[bb]; v[l]++; n++; } if (!n) v[0] = 1; else for (let i = 0; i < 6; i++) v[i] /= n; VW.set(k, v); } return v.slice(); };
  const VC = new Map(), vcol = (x, y) => { const k = y * 4096 + x; let v = VC.get(k); if (!v) { v = new THREE.Color(0, 0, 0); let n = 0; for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const bb = wb(x + dx, y + dy); if (bb === 0 || bb === undefined) continue; const w = COZY && bb === 9 ? 3 : 1; v.add(biomeCol(bb, x + dx, y + dy).multiplyScalar(w)); n += w; } if (n) v.multiplyScalar(1 / n); else v.copy(biomeCol(wb(x, y), x, y)); VC.set(k, v); } return v; };
  const wcol = new THREE.Color(0x4a94d8), dirt = new THREE.Color(0x8a6a44), cliff = new THREE.Color(0x8a7d62);
  const HR = W.hreg, localCell = (x, y) => HR && x >= HR.x && x < HR.x + RW && y >= HR.y + 2 && y < HR.y + RH;   // 집 안 바닥은 집 장면이 그려요
  const LM = HILL && landMeshes(cx, cy, (() => { const H = W.hreg; if (!H || H.x > x0 + CHK || H.x + RW < x0 || H.y > y0 + CHK || H.y + RH < y0) return null; return (i, j) => localCell(x0 + i, y0 + j); })());
  for (let y = y0; y < y0 + CHK; y++) for (let x = x0; x < x0 + CHK; x++) {
    if (x >= WN || y >= WN || localCell(x, y)) continue;
    const b = wb(x, y), c = wc(x, y), H = HILL ? gc(x, y) : hgt(x, y); let col = biomeCol(b, x, y);
    if (c === CELL.FLOOR || (c >= 40 && S.wfloor && S.wfloor[y * WN + x])) col = new THREE.Color(0xc2945e).offsetHSL(0, 0, (rn(x, y, 2) - .5) * .06); else if (c === CELL.FARM) col = new THREE.Color(0x6a4a2a);
    else if ((REAL || COZY) && b !== 0) col = [vcol(x, y), vcol(x, y + 1), vcol(x + 1, y + 1), vcol(x + 1, y)];
    if (HILL) {   // 마루·밭 바닥만 땅에 얹어요(땅 자체는 landMeshes)
      if (c === CELL.FLOOR || c === CELL.FARM || (c >= 40 && S.wfloor && S.wfloor[y * WN + x])) { const fc = c === CELL.FARM ? new THREE.Color(0x7a5534) : new THREE.Color(0xc99b64).offsetHSL(0, 0, (rn(x, y, 2) - .5) * .06), q = (a, e) => [x + a, Math.max(gy(x + a, y + e), H - .02) + .05, y + e]; for (const [a, e] of [[0, 0], [.5, 0], [0, .5], [.5, .5]]) top.quad(q(a, e), q(a, e + .5), q(a + .5, e + .5), q(a + .5, e), fc, [0, 1, 0], [[0, 0], [0, .25], [.25, .25], [.25, 0]]); }
    } else {
    top.quad([x, H, y], [x, H, y + 1], [x + 1, H, y + 1], [x + 1, H, y], col, [0, 1, 0], (u => [[u[0], u[1]], [u[0], u[1] + .5], [u[0] + .5, u[1] + .5], [u[0] + .5, u[1]]])([(x - x0) * .5, (y - y0) * .5]), GRD ? [vw(x, y), vw(x, y + 1), vw(x + 1, y + 1), vw(x + 1, y)] : undefined);
    if (b === 0) { const lw = (xx, yy) => wb(xx, yy) !== 0, f = (X, Y) => lw(X - 1, Y - 1) || lw(X, Y - 1) || lw(X - 1, Y) || lw(X, Y) ? FOAM1 : FOAM0; water.quad([x, -.12, y], [x, -.12, y + 1], [x + 1, -.12, y + 1], [x + 1, -.12, y], [f(x, y), f(x, y + 1), f(x + 1, y + 1), f(x + 1, y)], [0, 1, 0]); }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const H2 = hgt(x + dx, y + dy); if (H2 >= H) continue; const ex = dx > 0 ? x + 1 : x, ez = dy > 0 ? y + 1 : y;
      const a = dx ? [ex, H2, y] : [x, H2, ez], bb = dx ? [ex, H, y] : [x, H, ez], c3 = dx ? [ex, H, y + 1] : [x + 1, H, ez], d = dx ? [ex, H2, y + 1] : [x + 1, H2, ez];
      const u0 = dx ? y - y0 : x - x0; side.quad(a, bb, c3, d, H > 0 ? cliff : dirt, [dx, 0, dy], GRD ? [[u0 * .5, H2 * .5], [u0 * .5, H * .5], [(u0 + 1) * .5, H * .5], [(u0 + 1) * .5, H2 * .5]] : undefined);
    } }
    if (c === CELL.TREE) { const ox = x + (crn(x, y, 21) - .5) * .36, oy = y + (crn(x, y, 22) - .5) * .36; pushI(treeVar(x, y), ox, oy, HILL ? gc(ox, oy) - .04 : H, .92 + crn(x, y, 6) * .32); }
    else if (c === CELL.ROCK) pushI("rock", x, y, H, .8 + rn(x, y, 6) * .6); else if (c === CELL.BUSH) pushI("bush", x, y, H, .9 + rn(x, y, 6) * .3);
    else if (c === CELL.ORE) pushI("ore", x, y, H, 1); else if (c === CELL.CACT) pushI("cactus", x, y, H, .8 + rn(x, y, 6) * .5);
    else if (c === CELL.WALL) pushI("wall", x, y, H, 1); else if (c === CELL.SWALL) pushI("swall", x, y, H, 1);
    else if (COZY && c === 0) { if (b === 2 || b === 3 || b === 6 || b === 7 || b === 8) czCell(czl, x, y, x - x0, HILL ? (px, pz) => { const X = px + x0, Z = pz + y0, h = gy(X, Z); return h > 11 || roadAt(X, Z) < .35 || Math.hypot(X - WC0 - RUIN_AT[0] - .5, Z - WC0 - RUIN_AT[1] - .5) < 5.4 || (inland(X, Z) ? wdAt(X, Z) < .8 : h < SEA + .7) ? null : h - .015; } : H, y - y0, biomeCol(b, x, y), b === 7 ? .3 : b === 8 ? .5 : 1, b === 8 ? .74 : 1, isIn(x - WC0, y - WC0) ? ISL.fp[isIx(x - WC0, y - WC0)] : 0); }
    else if (REAL && NAT && c === 0 && (b === 2 || b === 3 || b === 6 || b === 7 || b === 8)) { const k = Math.max(1, Math.round((b === 3 ? 3 : 2) * GRASS_DENS())); for (let i = 0; i < k; i++) if (rn(x, y, 20 + i) < .7 * Math.min(1, GRASS_DENS() * 1.4)) pushI("tuft", x + rn(x, y, 30 + i) * .9 - .45, y + rn(x, y, 40 + i) * .9 - .45, H, .7 + rn(x, y, 50 + i) * .6); }
    else if (c === 0 && (b === 2 || b === 3 || b === 8) && rn(x, y, 4) < .4) pushI("tuft", x + rn(x, y, 5) * .8 - .4, y + rn(x, y, 9) * .8 - .4, H, .8 + rn(x, y, 10) * .5);
    else if (c === CELL.FIRE) { const m = mkCampfire(); m.position.set(x + .5, H, y + .5); grp.add(m); ch.flames.push(m.userData.flame); ch.lit.push({ x: x + .5, z: y + .5, c: 0xffa040, r: 7, h: 1, i: 1.4 }); }
    else if (c === CELL.BED) { const m = mkFurn("bed"); m.position.set(x + .5, H, y + .5); grp.add(m); }
    else if (c >= 40 && CODE_FURN(c)) { const id = CODE_FURN(c), m = mkFurn(id); m.position.set(x + .5, H + (FURN[id].wall ? .3 : 0), y + .5); m.rotation.y = Math.round(rn(x, y, 7) * 4) * HALF; grp.add(m); }
    else if (c === CELL.BENCH) { const m = mkWorkbench(); m.position.set(x + .5, H, y + .5); m.rotation.y = rn(x, y, 3) > .5 ? 0 : HALF; grp.add(m); }
    else if (c === CELL.FARM) { const st = cropStage(y * WN + x), m = mkFarm(st); m.position.set(x + .5, H, y + .5); grp.add(m); ch.crops.push({ k: y * WN + x, st }); }
  }
  // 섬 지도에 놓은 꾸밈(울타리·고사리·버섯·돌…). 그 칸에 플레이어가 뭔가 지었으면 비켜 줘요
  for (const it of ISL.items.get(cy * 100000 + cx) || []) { const tx = Math.floor(it.x), ty = Math.floor(it.y), e = W.ed[ty * WN + tx]; if (e !== undefined && e !== 0) continue; const h = HILL ? gy(it.x, it.y) : 0; pushI(it.n, it.x - .5, it.y - .5, !HILL ? 0 : it.n === "lily" ? WLV + .03 : it.n === "reed" ? Math.max(h, WLV - .12) : h, it.s, it.r); }
  if (LM) { for (const m of LM) { m.userData.at = 1; grp.add(m); } if (LM[1]) ch.water = LM[1]; }
  if (top.p.length) grp.add(top.build(M_.top)); if (side.p.length) grp.add(side.build(M_.side)); if (water.p.length) { const m = water.build(M_.water, false); grp.add(m); ch.water = m; }
  const mm = new THREE.Matrix4(), q = new THREE.Quaternion(), sv = new THREE.Vector3(), pv = new THREE.Vector3(), eu = new THREE.Euler();
  if (COZY) for (const im of czGrassMeshes(czl)) { grp.add(im); (ch.grass ||= []).push(im); im.visible = false; ch.gnear = false; }
  for (const nm in inst) {
    if (CZN[nm] && (COZY || !MK[nm])) {
      const list = inst[nm], small = CZSMALL.has(nm);   // 작은 것은 멀리서는 아예 그리지 않아요
      for (const far of small ? [0] : [0, 1]) { const im = new THREE.InstancedMesh(czGeo(nm, far), czMat(nm), list.length);
        list.forEach(([x, y, h, sc, ro], i) => { eu.set(0, ro ?? crn(x, y, 8) * 6.283, 0); q.setFromEuler(eu); sv.set(sc, sc * (ro === undefined ? .94 + crn(x, y, 5) * .14 : 1), sc); pv.set(x + .5 - x0, h, y + .5 - y0); mm.compose(pv, q, sv); im.setMatrixAt(i, mm); im.setColorAt(i, czTint(nm, x, y, wb(x, y))); });
        im.castShadow = !far && !CZFLAT.has(nm); im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im); (small ? (ch.sm ||= []) : far ? (ch.lo ||= []) : (ch.hi ||= [])).push(im); im.visible = !far; }
      continue;
    }
    if (REAL && NAT && NATV[nm]) {
      const vs = NATV[nm], by = {};
      for (const it of inst[nm]) { const v = vs[Math.floor(rn(Math.floor(it[0] * 3), Math.floor(it[1] * 3), 11) * vs.length)]; (by[v] ||= []).push(it); }
      for (const v in by) for (const lod of NAT.parts["lod/" + v] ? [0, 1] : [0]) for (const p of NAT.parts[lod ? "lod/" + v : v]) {
        const L = by[v], desert = nm === "rock" && wb(Math.floor(L[0][0]), Math.floor(L[0][1])) === 4, im = new THREE.InstancedMesh(p.g, natMat(desert && p.m === "Rock" ? "RockD" : p.m), L.length);
        L.forEach(([x, y, h, sc], i) => { eu.set(0, rn(Math.floor(x * 3), Math.floor(y * 3), 8) * 6.283, 0); q.setFromEuler(eu); const k = sc * NATS[nm]; sv.set(k, k, k); pv.set(x + .5 - x0, h, y + .5 - y0); mm.compose(pv, q, sv); im.setMatrixAt(i, mm); });
        im.castShadow = nm !== "tuft" && !lod; im.receiveShadow = true; im.computeBoundingSphere(); grp.add(im);   // 화면(그림자 카메라 포함) 밖이면 그리지 않아요. 먼 간략 나무는 그림자 생략
        if (NAT.parts["lod/" + v]) { (lod ? (ch.lo ||= []) : (ch.hi ||= [])).push(im); im.visible = !lod; }
        if (nm === "tuft") { (ch.grass ||= []).push(im); im.visible = false; ch.gnear = false; }   // 풀은 가까운 구역에서만
      }
      continue;
    }
    const list = inst[nm], im = new THREE.InstancedMesh(baked(nm, MK[nm === "spine" || nm === "pine" || nm === "oak" || nm === "dead" || nm === "willow" ? nm : nm]), (RIGIDN.has(nm) ? M_.rigid : M_.inst), list.length);
    list.forEach(([x, y, h, sc], i) => { eu.set(0, rn(Math.floor(x), Math.floor(y), 8) * 6.283, 0); q.setFromEuler(eu); sv.set(sc, sc, sc); pv.set(x + .5 - x0, h, y + .5 - y0); if (nm === "tuft") pv.set(x + .5 - x0, h, y + .5 - y0); mm.compose(pv, q, sv); im.setMatrixAt(i, mm); });
    im.castShadow = nm !== "tuft"; im.computeBoundingSphere(); grp.add(im);
  }
  for (const p of poisNear(x0, y0, x0 + CHK, y0 + CHK)) {
    if (p.x < x0 || p.x >= x0 + CHK || p.y < y0 || p.y >= y0 + CHK) continue;
    const put = (m, ox, oz, ry = 0) => { m.position.set(p.x + ox, gy(p.x + ox, p.y + oz), p.y + oz); m.rotation.y = ry; grp.add(m); return m; }, night = true;
    const cxp = p.w / 2, czp = p.h / 2, ry = [0, HALF, Math.PI, -HALF][p.front || 0], fx = Math.sin(ry), fz = Math.cos(ry), porch = () => ch.lit.push({ x: p.x + cxp + fx * 2, z: p.y + czp + fz * 2, c: 0xffd870, r: 5, h: 1, i: 1.3, night });   // 문 앞 등불
    if (p.type === "shop") { put(mkShop2(), cxp, czp, ry); porch(); }
    else if (p.type === "inn") { put(mkInn2(), cxp, czp, ry); porch(); }
    else if (p.type === "sign") put(mkSign(p.dir), .5, .5);
    else if (p.type === "deco") {
      if (!HILL && ["bridge", "dock", "moonpier", "pier", "boat"].includes(p.kind)) continue;   // 납작한 그림체는 다리 없이 길로만
      if (p.kind === "moongate") continue;   // 35-zones.js가 그려요
      const m = put(DECO[p.kind](p), cxp, czp, ry), dk = { bridge: [0.5, .4, 0], dock: [.25, 0, WLV + .47], plaza: [.5, .5, 0], arch: [1.5, 0, 0], moonpier: [.3, 0, WLV + .43], boat: [.5, .5, WLV + .02], pier: [0, 0, -HB + .47] }[p.kind]; if (dk) m.position.set(p.x + dk[0], dk[2], p.y + dk[1]);
      if (m.userData.mill) (ch.mills ||= []).push(m.userData.mill); if (m.userData.cloth) (ch.flags ||= []).push(m.userData.cloth); if (p.kind === "fishhut" || p.kind === "beachhut") porch(); if (p.kind === "moonpier") for (const x of [-6, 0, 6]) ch.lit.push({ x: p.x + x, z: p.y, c: 0xffd890, r: 6, h: 1.2, i: 1, night: 1 }); if (m.userData.flame) { ch.flames.push(m.userData.flame); ch.lit.push({ x: p.x + cxp + (p.kind === "camp" ? 1 : -.9), z: p.y + czp + (p.kind === "camp" ? .62 : 1.6), c: 0xff9a3c, r: 5, h: .9, i: 1.2 }); } if (p.kind === "cottage") porch(); if (p.kind === "elder") ch.lit.push({ x: p.x + cxp + .6, z: p.y + czp + 3.2, c: 0xffd890, r: 9, h: 2.6, i: 1.5, night: 1 }); if (p.kind === "lamp") ch.lit.push({ x: p.x + .5, z: p.y + .5, c: 0xffd890, r: 7, h: 2.1, i: 1.3, night: 1 }); }
    else if (p.type === "wruin") { put(mkRuin2(), .5, .5); ch.lit.push({ x: p.x + .5, z: p.y + .5, c: 0x7fe0ff, r: 8, h: 1.6, i: 1, night: 1 }); }
    else if (p.type === "summit") for (let i = 0; i < 9; i++) { const a = i * .698 + .2; put(czModel("rock", 1.3 + (i % 3) * .4), Math.cos(a) * 7.4 + .5, Math.sin(a) * 7.4 + .5, a); }
    else if (p.type === "nest") for (let i = 0; i < 15; i++) { const a = i * .4189 + .2; if (Math.cos(a) < -.86) continue; put(czModel("rock", 1.1 + (i % 4) * .45), Math.cos(a) * 11 + .5, Math.sin(a) * 10.4 + .5, a * 3); }
    else if (p.type === "board") put(mkBoard(), .5, .5); else if (p.type === "portal") { const m = put(mkPortal(), .5, .5); m.scale.setScalar(1.3); ch.spins.push(m); ch.lit.push({ x: p.x + .5, z: p.y + .5, c: 0x6ee7ff, r: 6, h: 1.2, i: 1.2 }); }
    else if (p.type === "shrine") { const m = put(p.fountain ? mkFountain() : mkShrine(), .5, .5); ch.spins.push(m.userData.spin); ch.lit.push({ x: p.x + .5, z: p.y + .5, c: 0x6ee7ff, r: 6, h: 1.6, i: 1.1 }); }
    else if (p.type === "cave") { put(mkCave2(), 1, 1.0); ch.lit.push({ x: p.x + 1.7, z: p.y + 2.2, c: 0xffd070, r: 5, h: 1.4, i: 1.2, night: 1 }); }
    else if (p.type === "chest") { put(mkChest(!!S.wopen[p.id]), .5, .5); }
  }
  // 구역 안 좌표로 저장(0~16칸): 묶음은 (x0, y0)에 놓아요
  for (const m of grp.children) if (!m.isInstancedMesh && !m.userData.at && (m.position.x || m.position.z)) { m.position.x -= x0; m.position.z -= y0; } grp.position.set(x0, 0, y0);
  return ch;
}
function disposeChunk(ch) { ch.grp.traverse(m => { if (m.geometry && !m.geometry.userData.shared) m.geometry.dispose(); }); }
let LOD_NEAR = 26;   // 이 거리(칸) 안의 구역 중심만 원본 나무(휴대폰은 아래에서 좁혀요)
const GRASS_NEAR = 22;   // 풀은 이 거리 안의 구역만 그려요(멀면 바닥 색으로 충분)
const GRASS_DENS = () => gfxLv === "low" ? .5 : TOUCHDEV || gfxLv === "mid" ? .6 : 1;   // 풀 밀도(휴대폰·보통 화질은 줄여요)
const LITE = () => TOUCHDEV || gfxLv === "low";   // 휴대폰·낮은 화질: 보이는 거리를 줄여 그리는 양을 반쯤으로
if (LITE()) { LOD_NEAR = COZY ? 17 : 13; CZGF.value.set(11, 17); }
const WFOG = REAL ? new THREE.Fog(0xdcecf4, LITE() ? 18 : 24, LITE() ? 46 : 64) : new THREE.Fog(0x9fdcf5, LITE() ? 26 : 36, LITE() ? 50 : 70);
function drawWorldTerrain(ox = 0, oz = 0) {
  const W = WORLD, P = player, pcx = Math.floor((P.x / T + ox) / CHK), pcy = Math.floor((P.y / T + oz) / CHK), R = LITE() ? 2 : 3, NC = WN / CHK;
  if (!G.wgrp) { G.wgrp = new THREE.Group(); S3.add(G.wgrp); const sea = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), TOON({ color: 0x4a94d8, gradientMap: gradTex })); sea.rotation.x = -HALF; G.sea = sea; S3.add(sea); }
  G.wgrp.visible = true; G.wgrp.position.set(-ox, 0, -oz); G.sea.visible = true; G.sea.position.set(camT.x, HILL ? SEA - 2.6 : -.2, camT.z);
  if (PLATQ.length) platFlush();
  const need = []; for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const cx = pcx + dx, cy = pcy + dy; if (cx >= 0 && cy >= 0 && cx < NC && cy < NC) need.push([dx * dx + dy * dy, cx, cy]); }
  need.sort((a, b) => a[0] - b[0]); let budget = W.first ? 30 : 2;
  for (const [d2, cx, cy] of need) {
    const key = cy * 100000 + cx; let ch = W.chunks.get(key);
    if (!ch) { if (budget <= 0) continue; budget--; ch = buildChunk(cx, cy); W.chunks.set(key, ch); G.wgrp.add(ch.grp); }
    else if (ch.dirty) { if (d2 > 4 && budget <= 0) continue; budget--; G.wgrp.remove(ch.grp); disposeChunk(ch); ch = buildChunk(cx, cy); W.chunks.set(key, ch); G.wgrp.add(ch.grp); }
  }
  W.first = false; farLand(); const night = darkness() > .2;
  for (const [key, ch] of W.chunks) {
    if (Math.abs(ch.cx - pcx) > R + 1 || Math.abs(ch.cy - pcy) > R + 1) { G.wgrp.remove(ch.grp); disposeChunk(ch); W.chunks.delete(key); continue; }
    { const dx = ch.cx * CHK + CHK / 2 - ox - camT.x, dz = ch.cy * CHK + CHK / 2 - oz - camT.z; const d2 = dx * dx + dz * dz; ch.grp.visible = d2 < (WFOG.far + CHK) ** 2; if (!ch.grp.visible) continue;
      const near = d2 < LOD_NEAR ** 2; if (ch.hi && ch.near !== near) { ch.near = near; ch.hi.forEach(m => m.visible = near); if (ch.lo) ch.lo.forEach(m => m.visible = !near); }
      const sn = d2 < (LOD_NEAR + 7) ** 2; if (ch.sm && ch.snear !== sn) { ch.snear = sn; ch.sm.forEach(m => m.visible = sn); }
      const gn = d2 < (COZY ? CZGF.value.y + 11 : GRASS_NEAR) ** 2; if (ch.grass && ch.gnear !== gn) { ch.gnear = gn; ch.grass.forEach(m => m.visible = gn); } }   // 가까운 구역만 원본 나무, 먼 구역은 간략 나무   // 안개 너머 구역은 그리지 않아요
    if (ch.water) ch.water.position.y = Math.sin(vtime * 1.6) * .02;
    ch.flames.forEach((f, i) => { const s = f.userData.s || 1.6, w = Math.sin(vtime * 12 + i * 2) * .12 + Math.sin(vtime * 7.3 + i) * .06; f.scale.set(s * (1 - w * .5), s * (1 + w), s * (1 - w * .5)); }); ch.spins.forEach(s => s.rotation.y += DT * 1.5); if (ch.mills) ch.mills.forEach(s => s.rotation.z -= DT * .7);
    for (const L of ch.lit) if ((!L.night || night) && Math.abs(L.x - ox - camT.x) < 18 && Math.abs(L.z - oz - camT.z) < 14) light(L.x - ox, L.z - oz, L.r, L.c, L.h, L.i);
    if (ch.crops.length && frameNo % 90 === 0) for (const c of ch.crops) if (cropStage(c.k) !== c.st) ch.dirty = true;
  }
  S3.fog = WFOG; WFOG.color.copy(S3.background);
}
