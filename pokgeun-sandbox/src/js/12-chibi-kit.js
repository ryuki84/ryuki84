/* ===== 치비 부위 만들기(그래픽 시안 "포근 마을 그래픽 시안"의 캐릭터를 옮긴 것) =====
   내려받은 모델 없이 three.js 기본 도형(구·캡슐·회전체·고리)으로 부위를 만들어요.
   KayKit 뼈대의 기본 자세(T자) 좌표에 맞춰 만든 뒤, kitSkin으로 뼈에 묶어서 기존 동작 22종을 그대로 써요.
   머리 쪽은 시안의 단위(머리 반지름 HR = .37)로 만들고 KH 행렬로 뼈대 좌표로 옮겨요. 부위 이름·역할은 예전 kit.glb와 같아요. */
function kitBuild() {
  const V3 = THREE.Vector3, Mx = () => new THREE.Matrix4(), HR = .37, HS = 1.5, HC = new V3(0, 1.69, .02);
  const KH = Mx().compose(HC, new THREE.Quaternion(), new V3(HS, HS, HS));
  const sst = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
  const parts = {}, put = (name, role, col, geo, o = {}) => { (parts[name] ||= {}); const k = role + ":" + col + (o.ds ? ":d" : ""); (parts[name][k] ||= { role, col, ds: !!o.ds, g: [] }).g.push(geo); };
  // 도형: m = 놓을 행렬. 머리 쪽(h)은 KH를 한 번 더 곱해요
  const at = (x, y, z, r, s) => { const m = Mx(); m.compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(r || [0, 0, 0]))), new V3(...(s || [1, 1, 1]))); return m; };
  const bake = (g, m, head) => { g.applyMatrix4(head ? Mx().multiplyMatrices(KH, m) : m); return g; };
  const sph = (r, a = 1, b = 1, c = 1, ws = 14, hs = 10) => new THREE.SphereGeometry(r, ws, hs).scale(a, b, c);
  const cap = (r, l, seg = 12) => new THREE.CapsuleGeometry(r, l, 4, seg), lathe = (L, n = 26, p0 = 0, pl = Math.PI * 2) => new THREE.LatheGeometry(L.map(p => new THREE.Vector2(p[0], p[1])), n, p0, pl);
  const tor = (r, t, a = Math.PI * 2, n = 26) => new THREE.TorusGeometry(r, t, 6, n, a);
  // 머리 표면 위 한 점과 그 방향(시안의 on·face)
  const on = (az, el, k = 1) => new V3(Math.sin(az) * Math.cos(el) * HR * 1.06 * k, Math.sin(el) * HR * .95 * k, Math.cos(az) * Math.cos(el) * HR * k);
  const face = q => new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.asin(q.y / q.length()), Math.atan2(q.x, q.z), 0, "YXZ"));
  const stick = (g, az, el, k, rz = 0, off) => { const q = on(az, el, k), m = Mx().compose(q, face(q).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, rz))), new V3(1, 1, 1)); if (off) m.multiply(off); return bake(g, m, true); };
  /* ---------- 얼굴(head_0) ---------- */
  put("head_0", "skin", 0xffd9b8, bake(sph(HR, 1.06, .95, 1, 28, 18), Mx(), true));
  for (const s of [-1, 1]) put("head_0", "skin", 0xffd9b8, bake(sph(.07, .6, 1, .9, 12, 8), at(s * HR * 1.05, -.05, 0), true));
  for (const s of [-1, 1]) {
    put("head_0", "eye", 0x4a2c20, stick(sph(.044, 1, 1.42, .4, 16, 12), s * .37, -.12, .985));
    put("head_0", "white", 0xffffff, stick(sph(.016, 1, 1, 1, 8, 6), s * .37, -.12, .985, 0, at(-.012, .026, .016)));
    put("head_0", "white", 0xffffff, stick(sph(.008, 1, 1, 1, 6, 4), s * .37, -.12, .985, 0, at(.014, -.026, .017)));
    put("head_0", "shut", 0x4a2c20, stick(tor(.036, .009, Math.PI, 10), s * .37, -.12, .99, Math.PI));   // 감은 눈(아래로 둥근 선)
    put("head_0", "blush", 0xff8f80, stick(new THREE.CircleGeometry(.05, 16).scale(1.2, .75, 1), s * .68, -.34, 1.03));
    put("head_0", "hair", 0x9a5634, stick(cap(.0095, .05, 6), s * .38, .17, 1.0, Math.PI / 2 - s * .13));   // 눈썹(머리색)
  }
  put("head_0", "mouth", 0x9c3d34, stick(tor(.032, .0085, Math.PI, 12), 0, -.36, 1.01, Math.PI));
  put("head_0", "skin", 0xffd9b8, stick(sph(.018, 1.1, .8, .8, 8, 6), 0, -.24, 1.0));
  /* ---------- 머리카락: 이마선을 따라 앞머리가 갈라지는 껍질(시안의 hair) ---------- */
  const hairG = (front, side, back, n = 5, vol = 1.13, ph = 0) => {
    const g = new THREE.SphereGeometry(1, 44, 26), p = g.attributes.position, d = new V3();
    for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); const az = Math.atan2(d.x, d.z), el = Math.asin(d.y), a = Math.abs(az);
      let e0 = front + (side - front) * sst(.75, 1.15, a) + (back - side) * sst(1.5, 2.1, a); e0 -= .13 * Math.abs(Math.sin(az * n * .9 + ph)) * (1 - sst(.9, 1.4, a)); e0 += .06 * Math.sin(az * 9) * sst(1.2, 1.8, a);
      const k = sst(e0 - .05, e0 + .05, el), r = .9 + (vol - .9) * k + .016 * k * Math.cos(az * n * 1.8 + ph * 2) * (1 - sst(1, 1.5, el)); p.setXYZ(i, d.x * r * HR * 1.06, d.y * r * HR * .97, d.z * r * HR); }
    g.computeVertexNormals(); return bake(g, Mx(), true);
  };
  const H = (i, g) => put("hair_" + i, "hair", 0x9a5634, g);
  H(0, hairG(.42, -.08, -.38, 6));                                   // 짧은 머리
  H(1, hairG(.34, -.42, -.55, 5));                                   // 단발
  H(2, hairG(.34, -.45, -.8, 5)); H(2, bake(cap(.29, .34, 16), at(0, -.26, -.18, [.1, 0, 0], [1.22, 1, .62]), true));   // 긴 머리 + 뒷머리
  H(3, hairG(.46, -.05, -.32, 7, 1.12, .6)); for (const [n, el, sz] of [[5, 1.0, 1], [8, .5, .9], [1, 1.55, 1]]) for (let i = 0; i < n; i++) {   // 바깥으로 뻗는 뾰족 머리(앞쪽 이마는 비워요)
    const az = n === 8 ? Math.PI * (.42 + 1.16 * i / 7) : i / n * Math.PI * 2 + .3, d = new V3(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)), u = d.clone().add(new V3(0, .35, -.25)).normalize();
    H(3, bake(new THREE.ConeGeometry(.115 * sz, .26 * sz, 8), Mx().compose(d.multiplyScalar(HR * 1.18), new THREE.Quaternion().setFromUnitVectors(new V3(0, 1, 0), u), new V3(1, 1, 1)), true)); }   // 삐죽 머리
  H(4, hairG(.36, -.35, -.62, 5)); H(4, bake(sph(.05, 1, 1, 1, 10, 8), at(0, .16, -.36), true)); H(4, bake(lathe([[0, .03], [.06, 0], [.1, -.1], [.085, -.22], [.03, -.33], [0, -.35]], 16), at(0, .16, -.41, [.35, 0, 0]), true));   // 포니테일
  H(5, hairG(.3, -.3, -.55, 4)); for (const s of [-1, 1]) { [.075, .068, .058, .045].forEach((r, i) => H(5, bake(sph(r, 1, .85, 1, 12, 8), at(s * (.33 + .012 * i), -.14 - .085 * i, .1 + .012 * i), true))); put("hair_5", "cl2", 0xc6503c, bake(sph(.036, 1, 1, 1, 8, 6), at(s * .366, -.45, .136), true)); }   // 양갈래 땋은 머리
  /* ---------- 몸(웃옷) — 높이는 시안 몸(0.24~0.7)을 뼈대(0.39~1.22)로 늘려요 ---------- */
  const Y = y => .5 + (y - .3) / .4 * .72, BR = 1.6, body = (L, w = 1) => L.map(([r, y]) => [r * BR * w, Y(y)]);
  const BODY = [[0, .24], [.2, .25], [.215, .32], [.195, .46], [.15, .6], [.1, .68], [0, .7]];
  const T = (i, role, col, g, o) => put("top_" + i, role, col, g, o), A = (i, role, col, g) => put("arms_" + i, role, col, g);
  const ring = (r, t, y, z = 0, s) => bake(tor(r, t), at(0, y, z, [Math.PI / 2, 0, 0], s));
  // 0 모험가 튜닉: 청록 옷 + 노란 판초 + 빨간 목도리
  T(0, "cl1", 0x3f8f86, lathe(body(BODY)));
  T(0, "cl2", 0xf0b23e, lathe(body([[.3, .33], [.315, .35], [.285, .45], [.22, .57], [.14, .67], [.1, .7]])), { ds: true });
  T(0, "shirt", 0xfff0d6, ring(.302 * BR, .026 * BR, Y(.345))); T(0, "cl3", 0xd9502e, ring(.155 * BR, .068 * BR, Y(.665)));
  T(0, "cl3", 0xd9502e, bake(cap(.05 * BR, .2 * BR, 10).scale(1, 1, .5), at(.16, Y(.53), -.3, [.3, 0, .15])));
  // 1 농부 멜빵: 파란 멜빵바지 + 크림 셔츠 + 멜빵끈·단추
  T(1, "cl1", 0x4f7fb5, lathe(body(BODY))); T(1, "shirt", 0xfff3e2, lathe(body([[.16, .54], [.152, .61], [.1, .69], [0, .7]])));
  for (const s of [-1, 1]) { T(1, "cl1", 0x4f7fb5, bake(cap(.02 * BR, .22 * BR, 8), at(s * .09 * BR, Y(.56), .14 * BR, [-.42, 0, 0]))); T(1, "gold", 0xf3cf74, bake(sph(.022 * BR, 1, 1, 1, 8, 6), at(s * .088 * BR, Y(.5), .178 * BR))); }
  // 2 마법사 로브: 아래로 퍼지는 긴 옷 + 금색 깃 + 허리띠
  T(2, "cl1", 0x6a5ac8, lathe(body([[0, .16], [.27, .17], [.25, .3], [.2, .46], [.15, .6], [.1, .68], [0, .7]])));
  T(2, "gold", 0xf0c65a, ring(.12 * BR, .04 * BR, Y(.68))); T(2, "cl2", 0xf0c65a, ring(.205 * BR, .02 * BR, Y(.42)));
  // 3 기사 갑옷: 쇠 가슴판 + 어깨받이 + 파란 앞자락 + 가죽 띠
  T(3, "metal", 0xb8c0cc, lathe(body(BODY, 1.05))); T(3, "cl1", 0x4f6fb5, bake(cap(.09 * BR, .16 * BR, 12).scale(1, 1, .35), at(0, Y(.4), .3)));
  T(3, "leather", 0x7a4a2e, ring(.212 * BR, .022 * BR, Y(.36))); for (const s of [-1, 1]) T(3, "metal", 0xb8c0cc, bake(sph(.13, 1.1, .7, 1, 14, 10), at(s * .27, 1.1, 0)));
  // 4 앞치마: 노란 옷 + 갈색 줄무늬 + 흰 앞치마 + 주황 목도리
  T(4, "cl1", 0xf7c64d, lathe(body(BODY))); for (const y of [.31, .43]) T(4, "leather", 0x6b4430, ring((y < .4 ? .212 : .198) * BR, .017 * BR, Y(y)));
  T(4, "shirt", 0xfffaf0, lathe(body([[.236, .24], [.24, .27], [.222, .42], [.165, .58]], 1.03), 16, -1.1, 2.2), { ds: true }); T(4, "cl3", 0xe8804e, ring(.12 * BR, .04 * BR, Y(.68)));
  // 팔(T자 자세: x 방향으로 뻗음). 소매 + 손
  const arm = (i, role, col, r = .095, cuff) => { for (const s of [-1, 1]) { A(i, role, col, bake(cap(r, .36, 12), at(s * .4, 1.1, 0, [0, 0, Math.PI / 2]))); if (cuff) A(i, cuff[0], cuff[1], bake(cap(r * 1.12, .015, 12), at(s * .58, 1.1, 0, [0, 0, Math.PI / 2]))); A(i, "skin", 0xffd9b8, bake(sph(.1, 1, 1, 1, 14, 10), at(s * .73, 1.1, 0))); } };
  arm(0, "shirt", 0xfff0d6); arm(1, "shirt", 0xfff3e2); arm(2, "cl1", 0x6a5ac8, .11, ["gold", 0xf0c65a]); arm(3, "metal", 0xb8c0cc, .1, ["leather", 0x7a4a2e]); arm(4, "cl1", 0xf7c64d, .095, ["shirt", 0xfffaf0]);
  /* ---------- 아랫도리 ---------- */
  const Lg = (i, role, col, g, o) => put("legs_" + i, role, col, g, o);
  const leg = (i, role, col, r, y0 = .54, y1 = .2) => { for (const s of [-1, 1]) Lg(i, role, col, bake(cap(r, y0 - y1, 12), at(s * .16, (y0 + y1) / 2, 0))); };
  const boots = i => { for (const s of [-1, 1]) { Lg(i, "shoe", 0x7a4a2e, bake(sph(.145, .92, .72, 1.3, 16, 10), at(s * .16, .1, .05))); Lg(i, "shoe", 0x7a4a2e, bake(new THREE.CylinderGeometry(.125, .136, .11, 16), at(s * .16, .2, 0))); } };
  leg(0, "cl1", 0x6d5a4a, .11); boots(0);                                                  // 긴바지
  leg(1, "cl1", 0x6d5a4a, .125, .56, .38); leg(1, "skin", 0xffd9b8, .085, .4, .2); boots(1);   // 반바지
  Lg(2, "cl1", 0xd9607a, lathe([[.3, .64], [.36, .52], [.46, .34], [.47, .32]], 28), { ds: true }); leg(2, "skin", 0xffd9b8, .085, .5, .2); boots(2);   // 치마
  leg(3, "cl1", 0x8a6a4a, .14, .56, .24); boots(3);                                        // 헐렁바지
  /* ---------- 모자(머리 단위) ---------- */
  const Ht = (i, role, col, g, o) => put("hat_" + i, role, col, bake(g, Mx(), false), o), hb = (g, m) => bake(g, m, true);
  { const m = at(0, .04, -.02, [-.2, 0, 0], [1.08, 1, 1.05]), R = HR * 1.22, th = 1.33;   // 투구: 눈이 보이게 뒤로 젖혀 써요
    Ht(1, "metal", 0xb8c0cc, hb(new THREE.SphereGeometry(R, 24, 10, 0, Math.PI * 2, 0, th), m), { ds: true }); Ht(1, "gold", 0xf0c65a, hb(tor(R * Math.sin(th), .028), m.clone().multiply(at(0, R * Math.cos(th), 0, [Math.PI / 2, 0, 0]))));
    Ht(1, "cl1", 0xd9502e, hb(tor(R * .99, .035, 1.9, 16), m.clone().multiply(at(0, 0, 0, [0, Math.PI / 2, 0])).multiply(at(0, 0, 0, [0, 0, Math.PI / 2 - .95])))); }   // 투구 볏
  { const m = at(0, .24, -.03, [-.16, 0, 0]);   // 마법 모자
    Ht(2, "cl1", 0x6a5ac8, hb(lathe([[.66, -.03], [.67, -.01], [.5, .03], [.375, .05], [.3, .2], [.2, .4], [.1, .58], [.03, .68], [0, .69]]), m), { ds: true }); Ht(2, "gold", 0xf0c65a, hb(tor(.37, .028), m.clone().multiply(at(0, .075, 0, [Math.PI / 2, 0, 0])))); }
  { const m = at(0, .2, -.03, [-.14, 0, 0]); Ht(3, "straw", 0xf3cf74, hb(lathe([[.62, -.05], [.635, -.03], [.5, .035], [.37, .05], [.345, .14], [.28, .24], [.14, .295], [0, .3]], 32), m), { ds: true }); Ht(3, "cl1", 0xc6503c, hb(tor(.362, .028), m.clone().multiply(at(0, .075, 0, [Math.PI / 2, 0, 0])))); }   // 밀짚모자
  Ht(4, "cl1", 0x5e9a5a, hb(new THREE.SphereGeometry(HR * 1.2, 24, 10, 0, Math.PI * 2, 0, 1.52).scale(1.08, 1, 1.05), at(0, .02, -.02, [-.32, 0, 0])), { ds: true });   // 두건
  for (const s of [-1, 1]) Ht(4, "cl1", 0x5e9a5a, hb(sph(.07, 1, .7, 1.4, 10, 8), at(s * .06, -.12, -.45, [0, s * .6, 0]))); Ht(4, "cl2", 0x4a7e48, hb(sph(.06, 1, 1, 1, 10, 8), at(0, -.1, -.43)));
  Ht(5, "cl1", 0x8fcf7a, hb(tor(.4, .028), at(0, .17, -.01, [Math.PI / 2 - .3, 0, 0], [1.06, 1, 1])));   // 꽃 머리띠
  for (let i = 0; i < 5; i++) { const a = (i - 2) * .55, x = Math.sin(a) * .41, z = Math.cos(a) * .4 - .03, y = .2 + Math.cos(a) * .1, col = [0xffb3c0, 0xfff4f0, 0xffdc7a, 0xc9b4f5, 0xffb3c0][i];
    for (let k = 0; k < 5; k++) put("hat_5", "petal", col, hb(sph(.04, 1, .45, 1, 8, 6), at(x + Math.cos(k * 1.257) * .045, y, z + Math.sin(k * 1.257) * .045)));
    put("hat_5", "gold", 0xffc53a, hb(sph(.028, 1, 1, 1, 8, 6), at(x, y + .015, z))); }
  /* ---------- 망토(가슴뼈에 붙어요) ---------- */
  const Cp = (i, role, col, g) => put("cape_" + i, role, col, g, { ds: true }), back = (L, w = 1) => lathe(L.map(([r, y]) => [r * w, y]), 20, Math.PI * .55, Math.PI * .9);
  Cp(1, "cl1", 0xc0453a, back([[.22, 1.2], [.38, 1.06], [.44, .8], [.5, .5], [.56, .34]])); Cp(1, "gold", 0xf0c65a, bake(sph(.05, 1, 1, .5, 10, 8), at(0, 1.18, .2)));   // 긴 망토
  Cp(2, "cl1", 0x3f6fa8, back([[.22, 1.2], [.38, 1.06], [.44, .86], [.47, .72]])); Cp(2, "gold", 0xf0c65a, bake(sph(.05, 1, 1, .5, 10, 8), at(0, 1.18, .2)));   // 짧은 망토
  put("cape_3", "cl1", 0xe8dcc8, bake(tor(.27, .1, Math.PI * 2, 24), at(0, 1.14, 0, [Math.PI / 2 - .1, 0, 0], [1.1, 1, 1]))); put("cape_3", "leather", 0x7a4a2e, bake(sph(.045, 1, 1, .5, 10, 8), at(0, 1.13, .36)));   // 털 숄
  /* ---------- 합치고 뼈에 묶기 ---------- */
  for (const [name, roles] of Object.entries(parts)) {
    const kind = name.split("_")[0]; KIT.parts[name] = [];
    for (const r of Object.values(roles)) {
      const geo = mergeGeometries(r.g, false); if (!geo) continue;
      const whole = kind === "head" || kind === "hair" || kind === "hat" ? "head" : kind === "cape" ? "chest" : kind === "legs" && name === "legs_2" && r.role === "cl1" ? "hips" : null;
      kitSkin(kind, geo, whole); geo.computeBoundingSphere();
      KIT.parts[name].push({ geo, role: r.role, col: r.col, ds: r.ds, deco: /^(eye|white|blush|mouth|shut)$/.test(r.role) });
    }
  }
  KIT.src = "code";
}
