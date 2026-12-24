/* ===== 동물과 공룡: 자체 제작 (2026-12-24 사용자: 공룡도 화풍을 맞추고, 강아지·고양이도 동료로) =====
   마을 사람과 같은 규칙: 큰 머리, 둥근 몸, 반짝이는 타원 눈, 발그레한 볼, 부드러운 두 톤 색.
   종류마다 BEAST[이름](p)가 부위를 만들어요. p(부위 이름, 도는 축 자리, 조각들, 붙일 부위). 좌표는 몸 기준, 앞이 +z.
   모양은 종류마다 한 번만 만들어 나눠 쓰고(BSTC), 재질은 마리마다 따로예요(맞을 때 번쩍임). */
const bCol = (top, bel, pat) => (x, y, z, ny) => { const c = czMix(bel, top, czStep(-.7, .1, ny)); const q = pat && pat(x, y, z, ny); return q ? c.lerp(new THREE.Color(q[0]), q[1]) : c; };
const bB = (r, col, at, s = [1, 1, 1], rot) => czPart(czBall(r, r > .15 ? 4 : r > .06 ? 2 : 1), col, { at, s, r: rot });
const bCone = (r, h, col, at, rot, n = 8) => czPart(new THREE.ConeGeometry(r, h, n), col, { at, r: rot });
const bCap = (r, h, col, at, rot) => czPart(new THREE.CapsuleGeometry(r, h, 4, 10), col, { at, r: rot });
function bFace(p, x, y, z, r, o = {}) {   // 눈(깜빡임은 eyes 부위의 세로 크기)과 볼
  const E = []; for (const s of [-1, 1]) { const t = s * (o.turn ?? .32); E.push(bB(r, 0x2b2028, [s * x, y, z], [.82, 1.18, .5], [0, t, 0]), bB(r * .36, 0xffffff, [s * x - r * .22 + s * r * .1, y + r * .45, z + r * .5], [1, 1, .6])); if (o.lash) E.push(bB(r * .3, 0xffffff, [s * x + r * .25, y - r * .42, z + r * .5], [.7, .7, .5])); }
  p("eyes", [0, y, z], E, "head"); return [-1, 1].map(s => bB(r * .95, o.blush ?? 0xf59a92, [s * (x + r * 1.15), y - r * 1.45, z - r * (o.cb ?? .75)], [1.15, .62, .45], [0, s * .5, 0]));
}
function bLegs(p, L, r, h, col, foot) { L.forEach(([x, z], i) => p("leg" + i, [x, h, z], [bCap(r, h * .45, typeof col === "function" ? col : (a, y) => czMix(foot, col, czStep(h * .1, h * .55, y)), [x, h * .5, z]), bB(r * 1.22, foot, [x, r * .62, z + r * .35], [1, .62, 1.25])])); }
const bTail = (N, col) => N.map(([x, y, z, r]) => bB(r, typeof col === "function" ? col : col, [x, y, z], [1, 1, 1.15]));
const BLEND = (a, b, y0, y1) => (x, y) => czMix(a, b, czStep(y0, y1, y));
const bSpots = (c, q = 1, f = 9) => (x, y, z, ny) => ny > -.1 && Math.sin(x * f + q) * Math.sin(y * f * 1.1 + q * 2) * Math.sin(z * f + q * 3) > .3 ? [c, .75] : null;
const BEAST = {
  dog: { h: 1.12, sc: 1.12, run: 11, wag: 9, make(p) {
    const c = 0xe0a463, b = 0xfff1dd, f = bCol(c, b); p("body", [0, 0, 0], [bB(.25, f, [0, .4, -.08], [.95, .92, 1.3]), bB(.15, b, [0, .4, .18], [1, 1.1, .7]), czPart(new THREE.TorusGeometry(.17, .035, 8, 22).rotateX(HALF), 0xe8584a, { at: [0, .53, .1], r: [.35, 0, 0] }), bB(.045, 0xffd257, [0, .46, .285])]);
    p("head", [0, .56, .1], [bB(.31, f, [0, .8, .16], [1.08, .96, .95]), bB(.13, b, [0, .71, .41], [1.2, .8, .85]), bB(.042, 0x3d2b30, [0, .765, .505], [1.35, .9, .8]), bB(.16, b, [0, .92, .33], [.42, .95, .5]), bB(.045, 0xf28a86, [0, .645, .47], [1, .7, .5]), ...bFace(p, .13, .815, .435, .052)]);
    for (const s of [-1, 1]) p(s < 0 ? "earL" : "earR", [s * .22, 1.0, .14], [bB(.13, BLEND(0xa66b38, 0xc98645, .6, 1), [s * .32, .84, .13], [.5, 1.4, .85], [0, 0, s * .28])], "head");
    p("tail", [0, .5, -.36], [bCap(.058, .2, BLEND(c, b, .56, .78), [0, .62, -.46], [-.65, 0, 0])]); bLegs(p, [[-.13, .13], [.13, .13], [.13, -.26], [-.13, -.26]], .07, .26, c, b); } },
  cat: { h: 1.1, sc: 1.04, run: 11, wag: 3, make(p) {
    const c = 0x9b95ab, b = 0xfbf6f8, st = (x, y, z, ny) => ny > .05 && Math.sin(z * 26) > .45 ? [0x6f6a82, .7] : null; p("body", [0, 0, 0], [bB(.23, bCol(c, b, st), [0, .39, -.08], [.9, .92, 1.38]), bB(.13, b, [0, .4, .17], [1, 1.1, .7])]);
    p("head", [0, .55, .1], [bB(.31, bCol(c, b, (x, y, z, ny) => ny > .3 && z > .1 && Math.abs(Math.sin(x * 24)) > .82 && Math.abs(x) < .16 ? [0x6f6a82, .8] : null), [0, .79, .15], [1.12, .93, .9]), bB(.09, b, [-.055, .7, .41], [1, .8, .7]), bB(.09, b, [.055, .7, .41], [1, .8, .7]), bB(.028, 0xf08a90, [0, .745, .465], [1.3, .85, .7]), ...bFace(p, .145, .805, .405, .058, { lash: 1 }),
      ...[-1, 1].flatMap(s => [bCone(.12, .22, c, [s * .2, 1.07, .13], [0, 0, s * -.32], 12), bCone(.07, .14, 0xf6b2b4, [s * .195, 1.05, .18], [.12, 0, s * -.32], 10), ...[-.03, .035].map(d => czCyl(.006, .004, .2, 0xffffff, s * .24, .7 + d, .37, { n: 4, r: [0, s * .35, HALF + d * 4 * s] }))])]);
    p("tail", [0, .46, -.36], [[0, .5, -.42, .052], [0, .6, -.47, .052], [0, .71, -.485, .052], [0, .82, -.46, .052], [.02, .91, -.4, .055]].map(([x, y, z, r], i) => bB(r, i > 3 ? b : i % 2 ? 0x6f6a82 : c, [x, y, z], [1, 1.35, 1.1]))); bLegs(p, [[-.12, .13], [.12, .13], [.12, -.27], [-.12, -.27]], .06, .25, c, b); } },
  bunny: { h: 1.4, sc: .95, hop: .2, run: 9, wag: 2, make(p) {
    const c = 0xfbeedd, b = 0xffffff, f = bCol(c, b); p("body", [0, 0, 0], [bB(.25, f, [0, .33, -.06], [.98, .98, 1.12])]);
    p("head", [0, .5, .08], [bB(.29, f, [0, .72, .13], [1.08, .96, .95]), bB(.08, b, [-.05, .64, .385], [1, .8, .7]), bB(.08, b, [.05, .64, .385], [1, .8, .7]), bB(.028, 0xf08a90, [0, .685, .44], [1.2, .85, .7]), ...bFace(p, .135, .735, .37, .054)]);
    for (const s of [-1, 1]) p(s < 0 ? "earL" : "earR", [s * .1, .94, .1], [bB(.115, c, [s * .14, 1.2, .08], [.72, 2.5, .5], [0, 0, s * -.14]), bB(.08, 0xf8bcbc, [s * .14, 1.19, .125], [.6, 2.6, .3], [0, 0, s * -.14])], "head");
    p("tail", [0, .36, -.32], [bB(.095, b, [0, .38, -.36])]); bLegs(p, [[-.12, .14], [.12, .14], [.15, -.14], [-.15, -.14]], .062, .16, c, b); } },
  fox: { h: 1.2, sc: 1.1, run: 12, wag: 3, make(p) {
    const c = 0xf0893f, b = 0xfff3e4, f = bCol(c, b); p("body", [0, 0, 0], [bB(.23, f, [0, .41, -.08], [.88, .9, 1.42]), bB(.15, b, [0, .42, .17], [1, 1.15, .75])]);
    p("head", [0, .56, .1], [bB(.3, bCol(c, b, (x, y, z) => y < .76 && Math.abs(x) > .06 && z > .15 ? [b, .9] : null), [0, .8, .15], [1.14, .92, .9]), czPart(new THREE.ConeGeometry(.12, .26, 14).rotateX(HALF), (x, y) => czMix(b, c, czStep(.72, .78, y)), { at: [0, .73, .46], s: [1.05, .85, 1] }), bB(.036, 0x3a2a30, [0, .745, .585]), ...bFace(p, .14, .81, .4, .05, { cb: 1 }),
      ...[-1, 1].flatMap(s => [bCone(.125, .27, (x, y) => czMix(c, 0x5b3a34, czStep(1.1, 1.18, y)), [s * .21, 1.09, .12], [0, 0, s * -.3], 12), bCone(.075, .17, b, [s * .205, 1.05, .17], [.12, 0, s * -.3], 10)])]);
    p("tail", [0, .46, -.38], [[0, .47, -.46, .09], [0, .52, -.6, .135], [0, .6, -.75, .155], [0, .7, -.88, .125], [0, .79, -.96, .075]].map(([x, y, z, r], i) => bB(r, i > 2 ? b : c, [x, y, z], [1, 1, 1.2]))); bLegs(p, [[-.12, .15], [.12, .15], [.12, -.28], [-.12, -.28]], .058, .27, c, 0x5b3a34); } },
  bear: { h: 1.2, sc: 1.5, run: 8, wag: 3, seat: .58, make(p) {
    const c = 0xa8714a, b = 0xf0d2a8, f = bCol(c, 0xc08a5c); p("body", [0, 0, 0], [bB(.31, f, [0, .42, -.1], [1.05, .95, 1.3]), bB(.17, b, [0, .42, .22], [1.1, 1.1, .6])]);
    p("head", [0, .6, .14], [bB(.32, f, [0, .82, .2], [1.1, .95, .95]), bB(.14, b, [0, .73, .46], [1.15, .82, .75]), bB(.045, 0x3a2a2c, [0, .79, .555], [1.35, .9, .7]), ...bFace(p, .145, .84, .465, .046), ...[-1, 1].flatMap(s => [bB(.11, c, [s * .25, 1.07, .16], [1, 1, .6]), bB(.065, b, [s * .25, 1.07, .22], [1, 1, .45])])]);
    p("tail", [0, .5, -.45], [bB(.085, c, [0, .52, -.5])]); bLegs(p, [[-.19, .16], [.19, .16], [.19, -.3], [-.19, -.3]], .1, .26, c, 0x8a5a3a); } },
  boar: { h: 1.0, sc: 1.3, run: 9, wag: 8, seat: .62, make(p) {
    const c = 0x9a6a4c, b = 0xe3bd94, f = bCol(c, b, (x, y, z, ny) => ny > .1 && ny < .85 && Math.sin(Math.abs(x) * 34) > .35 && z < .1 ? [0xe9cba0, .7] : null); p("body", [0, 0, 0], [bB(.32, f, [0, .43, -.1], [.98, .92, 1.25]), ...[0, 1, 2, 3, 4].map(i => bCone(.06, .15, 0x5b3b2c, [0, .74 - i * i * .009, .12 - i * .12], [-.5, 0, 0], 6))]);
    p("head", [0, .55, .16], [bB(.29, bCol(c, b), [0, .66, .28], [1.08, .95, .95]), czPart(new THREE.CylinderGeometry(.12, .14, .16, 18).rotateX(HALF), 0xf2ab98, { at: [0, .6, .57] }), ...[-1, 1].flatMap(s => [bB(.026, 0x8a4a44, [s * .045, .605, .65], [.8, 1.2, .5]), bCone(.034, .15, 0xfff6e0, [s * .15, .6, .52], [.25, 0, s * -.35]), bCone(.1, .2, c, [s * .2, .93, .24], [.1, 0, s * -.5], 10)]), ...[0, 1, 2].map(i => bCone(.055, .15, 0x5b3b2c, [0, .95 - i * .02, .22 - i * .1], [-.3 - i * .1, 0, 0], 6)), ...bFace(p, .145, .71, .5, .045, { cb: 1.1 })]);
    p("tail", [0, .5, -.48], [bCap(.026, .12, c, [0, .58, -.54], [-.5, 0, 0]), bB(.05, 0x5b3b2c, [0, .67, -.59])]); bLegs(p, [[-.17, .14], [.17, .14], [.17, -.3], [-.17, -.3]], .08, .25, c, 0x5b3b2c); } },
  gecko: { h: .8, sc: 1.2, run: 11, wag: 4, make(p) {
    const c = 0x7cc96a, b = 0xfdf1b8, f = bCol(c, b, bSpots(0x4f9f58, 1, 12)); p("body", [0, 0, 0], [bB(.2, f, [0, .24, -.1], [1, .8, 1.6])]);
    p("head", [0, .3, .12], [bB(.26, f, [0, .42, .24], [1.18, .85, 1]), ...[-1, 1].map(s => bB(.095, c, [s * .17, .58, .32])), ...bFace(p, .185, .59, .4, .062, { turn: .5, cb: .4 }), ...[-1, 1].map(s => bB(.012, 0x3f7a48, [s * .04, .45, .495]))]);
    p("tail", [0, .24, -.36], [[0, .22, -.46, .12], [.02, .2, -.62, .095], [.07, .2, -.76, .075], [.15, .22, -.86, .06], [.23, .25, -.88, .045]].map(([x, y, z, r], i) => bB(r, i % 2 ? 0x5aae5e : c, [x, y, z], [1, .9, 1.25]))); bLegs(p, [[-.2, .08], [.2, .08], [.19, -.28], [-.19, -.28]], .058, .16, c, 0xa9df83); } },
  para: { h: 1.5, sc: 1.55, run: 7, wag: 2.5, seat: .72, make(p) {
    const c = 0x57b7b0, b = 0xfbeec4, f = bCol(c, b, (x, y, z, ny) => ny > .3 && Math.sin(z * 17) > .5 ? [0x3a9296, .7] : null); p("body", [0, 0, 0], [bB(.34, f, [0, .56, -.12], [.95, .95, 1.35]), bB(.2, bCol(c, b), [0, .78, .26], [.85, 1.25, .95], [.45, 0, 0])]);
    p("head", [0, .92, .3], [bB(.27, bCol(c, b), [0, 1.14, .38], [1.06, .95, 1]), bB(.16, b, [0, 1.05, .62], [1.2, .6, .95]), ...[-1, 1].map(s => bB(.016, 0x3b6d70, [s * .05, 1.1, .755])), ...[[0, 1.34, .24, .115], [0, 1.45, .1, .1], [0, 1.53, -.05, .085], [0, 1.58, -.18, .065]].map(([x, y, z, r], i) => bB(r, czMix(0xf0805f, 0xffc46a, i / 3), [x, y, z], [.72, .9, 1.35], [.6, 0, 0])), ...bFace(p, .17, 1.18, .57, .052, { turn: .45 })]);
    p("tail", [0, .56, -.5], bTail([[0, .55, -.6, .2], [0, .52, -.8, .15], [0, .5, -.98, .105], [0, .5, -1.12, .065]], bCol(c, b))); bLegs(p, [[-.17, .14], [.17, .14], [.19, -.3], [-.19, -.3]], .1, .36, c, 0x3a9296); } },
  trike: { h: 1.25, sc: 1.6, run: 7, wag: 2.5, seat: .72, make(p) {
    const c = 0x9a8fdc, b = 0xf7e6c6, f = bCol(c, b, bSpots(0x7568c2, 2, 8)); p("body", [0, 0, 0], [bB(.38, f, [0, .52, -.18], [1.02, .92, 1.25])]);
    const frill = []; for (let i = 0; i < 9; i++) { const a = -.35 + i / 8 * 3.84; frill.push(bB(.062, 0xffd78a, [Math.cos(a) * .47, .88 + Math.sin(a) * .42, .2 - Math.sin(a) * .1])); }
    p("head", [0, .62, .16], [bB(.45, (x, y, z) => { const r = Math.hypot(x, y - .88); return czMix(0xf4a7a0, 0x8478cf, czStep(.26, .36, r)); }, [0, .88, .17], [1.05, .95, .22], [-.22, 0, 0]), ...frill, bB(.29, bCol(c, b), [0, .7, .36], [1.08, .95, 1]), bB(.13, 0xffd78a, [0, .62, .63], [1, .85, .85]), ...[-1, 1].map(s => bCone(.058, .34, 0xfff4dc, [s * .16, .98, .52], [.75, 0, s * -.12], 10)), bCone(.05, .15, 0xfff4dc, [0, .78, .69], [.6, 0, 0], 10), ...bFace(p, .175, .72, .585, .05, { turn: .42 })]);
    p("tail", [0, .5, -.58], bTail([[0, .46, -.66, .17], [0, .42, -.82, .12], [0, .4, -.95, .075]], bCol(c, b))); bLegs(p, [[-.23, .12], [.23, .12], [.23, -.42], [-.23, -.42]], .115, .3, c, 0x7568c2); } },
  raptor: { h: 1.35, sc: 1.35, run: 12, wag: 3, seat: .66, make(p) { bipedDino(p, 0xf3a552, 0xfff0cf, 0xd1623c, 0x4aa6b5); } },
  babydragon: { h: 1.3, sc: 1.25, run: 10, wag: 4, seat: .5, make(p) {   // 대왕 용의 알에서 태어난 아기 용
    const c = 0x58cfae, b = 0xfff0c4, f = bCol(c, b, bSpots(0x35a88e, 2, 10)); p("body", [0, 0, 0], [bB(.27, f, [0, .42, -.08], [1, 1, 1.18]), ...[0, 1, 2].map(i => bCap(.022, .13 - i * .015, 0xffd98a, [0, .34 + i * .075, .2 + i * .006], [0, 0, HALF])), ...[0, 1, 2].map(i => bCone(.045, .11, 0xf2743e, [0, .68 - i * .03, -.12 - i * .13], [-.4 - i * .25, 0, 0], 6))]);
    p("head", [0, .62, .1], [bB(.33, bCol(c, 0x9af0d4), [0, .9, .16], [1.1, .95, .98]), bB(.17, bCol(c, b), [0, .8, .42], [1.2, .75, .85]), ...[-1, 1].flatMap(s => [bB(.018, 0x2a7a68, [s * .055, .85, .565]), bCone(.05, .2, mGrad(0xf0b84a, 0xfff6d8, 1.1, 1.35), [s * .17, 1.2, .04], [-.35, 0, s * -.3], 8)]), ...[0, 1].map(i => bCone(.05, .12, 0xf2743e, [0, 1.19 - i * .04, .1 - i * .13], [-.3 - i * .35, 0, 0], 6)), bCone(.02, .05, 0xffffff, [.07, .715, .53], [Math.PI, 0, 0], 6), ...bFace(p, .165, .94, .43, .066, { turn: .4 })]);
    for (const s of [-1, 1]) { p(s < 0 ? "earL" : "earR", [s * .28, .92, .06], [bB(.085, 0xffb06a, [s * .37, .95, .02], [1.5, .8, .3], [0, s * .6, s * .5])], "head"); p(s < 0 ? "wingR" : "wingL", [s * .16, .6, -.16], [bCap(.022, .28, c, [s * .3, .76, -.2], [0, 0, s * -.9]), ...[0, 1, 2].map(i => bB(.14, mGrad(0xf2743e, 0xffc46a, .5, .85), [s * (.24 + i * .11), .7 - i * .035, -.21], [.6, 1.2 - i * .15, .12], [0, 0, s * (.2 + i * .25)]))]); }
    p("tail", [0, .4, -.36], [...bTail([[0, .38, -.42, .15], [0, .36, -.58, .11], [0, .4, -.72, .08]], bCol(c, b)), bCone(.08, .17, 0xf2743e, [0, .47, -.83], [-.9, 0, 0], 4)]); bLegs(p, [[-.15, .08], [.15, .08], [-.15, -.24], [.15, -.24]], .085, .24, c, 0x3fa88a); } },
  trex: { h: 1.4, sc: 2.9, run: 7, wag: 2.2, make(p) { bipedDino(p, 0x79bf62, 0xfbeec0, 0x4a8f50, 0xe87a5a, 1); } },
};
function bipedDino(p, c, b, st, fe, big) {   // 두 발 공룡: 랩터(깃털 볏)와 티라노(큰 머리·이빨)
  const f = bCol(c, b, (x, y, z, ny) => ny > .15 && Math.sin(z * 20 + Math.abs(x) * 5) > .5 ? [st, .75] : null); p("body", [0, 0, 0], [bB(big ? .33 : .28, f, [0, .55, -.08], [.98, 1.02, 1.2], [-.35, 0, 0])]);
  const H = big ? .37 : .3, y = big ? 1.02 : 1.0; p("head", [0, .76, .1], [bB(H, bCol(c, b), [0, y, .2], [1.04, .92, 1]), bB(H * .62, bCol(c, b), [0, y - .09, .2 + H * .92], [1.08, .72, .95]), ...[-1, 1].flatMap(s => [bB(.018, st, [s * .06, y - .03, .2 + H * 1.47]), ...(big ? [0, 1, 2].map(i => bCone(.026, .075, 0xffffff, [s * (.07 + i * .05), y - .2, .2 + H * (1.38 - i * .16)], [Math.PI, 0, 0], 6)) : [bCone(.022, .06, 0xffffff, [s * .1, y - .165, .2 + H * 1.3], [Math.PI, 0, 0], 6)])]),
    ...(big ? [0, 1, 2, 3].map(i => bCone(.06, .15, fe, [0, y + H * .92 - i * i * .028, .2 - i * .12], [-.2 - i * .28, 0, 0], 6)) : [-1, 0, 1].map(i => bB(.075, i ? fe : 0x7fcfd6, [i * .07, y + H * .98 - Math.abs(i) * .03, .04 - Math.abs(i) * .02], [.5, 1.9, .75], [-.75, 0, i * -.35]))), ...bFace(p, H * .56, y + .06, .2 + H * .84, big ? .05 : .056, { turn: .42 })]);
  for (const s of [-1, 1]) p(s < 0 ? "earL" : "earR", [s * .22, .62, .16], [bCap(.042, .1, c, [s * .25, .55, .24], [-.9, 0, s * .2]), bB(.04, b, [s * .26, .5, .31])]);
  p("tail", [0, .54, -.36], [...bTail([[0, .55, -.46, .19], [0, .58, -.64, .145], [0, .62, -.81, .105], [0, .67, -.96, .07]], bCol(c, b)), ...(big ? [] : [-1, 0, 1].map(i => bB(.06, i ? fe : 0x7fcfd6, [i * .06, .72, -1.06], [.6, .5, 1.9], [.35, i * -.4, 0])))]);
  bLegs(p, [[-.17, -.06], [.17, -.06]], big ? .125 : .1, .36, c, st);
}
const BEASTK = ["gecko", "boar", "para", "trike", "raptor", "dog", "cat", "bunny", "fox", "bear", "babydragon"], PALK = { "p/dog": "dog", "p/cat": "cat", "p/bunny": "bunny" };   // DINOS 순서와 같아요
const BSTC = {};
function mkBeast(k) {
  const D = BEAST[k]; let P = BSTC[k];
  if (!P) { P = BSTC[k] = []; D.make((n, at, L, par) => { const g = czMerge(L); g.translate(-at[0], -at[1], -at[2]); P.push({ n, at, g, par }); }); P.sort((a, b) => !!a.par - !!b.par); }
  const g = new THREE.Group(), root = new THREE.Group(), body = new THREE.Group(), m = toonPatch(TOON({ vertexColors: true })), N = {}, at = {}; m.userData.own = 1; g.add(root); root.scale.setScalar(D.sc); root.add(body);
  for (const q of P) { const o = new THREE.Mesh(q.g, m), par = q.par ? at[q.par] : [0, 0, 0]; o.castShadow = o.receiveShadow = true; o.position.set(q.at[0] - par[0], q.at[1] - par[1], q.at[2] - par[2]); at[q.n] = q.at; N[q.n] = o; (q.par ? N[q.par] : /^leg/.test(q.n) ? root : body).add(o); }
  if (typeof outline === "function" && !COZY) outline(g, 1.04);
  return { g, root, body, N, D, beast: k, dino: k, legs: [], la: new THREE.Group(), ra: new THREE.Group(), h: D.h * D.sc, seat: (D.seat || .5) * D.sc, seed: Math.random() * 10, ph: 0, mk: 0 };
}
function beastTick(e, mv, fast) {   // 걷기·뛰기·숨쉬기·꼬리·귀·눈 깜빡임·들이받기
  const N = e.N, D = e.D, t = vtime + e.seed, L = [N.leg0, N.leg1, N.leg2, N.leg3]; e.mk += ((mv ? 1 : 0) - e.mk) * Math.min(1, DT * 9); const k = e.mk, sp = D.run * (fast ? 1.25 : .85); e.ph += DT * sp * (.3 + k * .7); const s = Math.sin(e.ph), a = fast ? .75 : .5;
  L.forEach((l, i) => { if (l) l.rotation.x = k * a * (D.hop ? (i > 1 ? -1 : 1) * Math.abs(s) * .9 : L[2] ? (i === 0 || i === 2 ? s : -s) : i ? -s : s); });
  const up = D.hop ? Math.max(0, s) * D.hop * k : Math.abs(s) * .035 * k; e.root.position.y = up * D.sc; e.body.position.y = 0; const br = Math.sin(t * 2.4) * .012 * (1 - k); e.body.scale.set(1 - br * .5, 1 + br + (D.hop ? (s > 0 ? .05 : -.04) * k : 0), 1 - br * .5);
  e.body.rotation.z = D.hop ? 0 : s * .035 * k; N.head.rotation.x = Math.sin(e.ph * 2) * .04 * k + Math.sin(t * .9) * .05 * (1 - k); N.head.rotation.y = (1 - k) * Math.sin(t * .55) * Math.max(0, Math.sin(t * .23)) * .5; N.head.rotation.z = (1 - k) * Math.sin(t * .7) * .04;
  if (N.tail) { N.tail.rotation.y = Math.sin(t * D.wag * (k > .5 ? 1.3 : 1)) * (D.wag > 6 ? .5 : .22); N.tail.rotation.x = Math.sin(t * 1.7) * .06; }
  for (const [q, i] of [[N.earL, -1], [N.earR, 1]]) if (q) { q.rotation.z = i * Math.abs(s) * .16 * k; q.rotation.x = -k * .12 + Math.sin(t * 1.3 + i) * .03; }
  if (N.wingL) for (const [q, i] of [[N.wingR, -1], [N.wingL, 1]]) { const fl = e.soar ? 13 : k > .3 ? 10 : 2.2; q.rotation.z = i * (Math.sin(t * fl) * (e.soar ? .7 : k > .3 ? .35 : .12) + (e.soar ? .25 : 0)); q.rotation.y = i * (e.soar ? 0 : .35); }
  if (N.eyes) N.eyes.scale.y = (t * .8) % 3.7 > 3.58 ? .12 : 1;
  if (e.atkT > 0) { e.atkT -= DT; const q = Math.sin(clamp(1 - e.atkT / .5, 0, 1) * Math.PI); e.body.position.z = q * .28; e.body.rotation.x = q * .22; } else { e.body.position.z *= .8; e.body.rotation.x *= .8; }
}
const mkWildDino = (idx, boss) => mkBeast(boss ? "trex" : BEASTK[idx] || "dog");
