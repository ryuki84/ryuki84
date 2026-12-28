/* 3D 화면: 조각 만들기, 회전 애니메이션, 끌어서 돌리기, 힌트 화살표 */
const COLORS = ['#ffd400', '#fbfaf5', '#ff7a00', '#cf1126', '#00a04a', '#0b56c4', '#7b2fbf', '#8fd63a', '#6cc7f2', '#ff8ec2', '#ead9a4', '#8b8f96']; // 뒤의 여섯은 팔면체와 십이면체용

/* 큐브 그림(SVG): 고르는 버튼과 공식 카드에 쓴다 */
function cubeSVG(P, s, view, mono) {
  const cam = view === 'top' ? [0, 1, 0] : E3.norm(/pyra/.test(P.id) ? [.8, .45, 1] : [.75, .72, 1]);
  const right = view === 'top' ? [1, 0, 0] : E3.norm(E3.cross([0, 1, 0], cam)), up = view === 'top' ? [0, 0, -1] : E3.cross(cam, right);
  const pr = p => [E3.dot(p, right), -E3.dot(p, up)];
  let list = P.stickers.map((x, i) => ({ i, n: x.n, pts: mono ? P.pieces[x.piece].poly.find(f => f.tag === x.tag).pts : x.pts }));
  const H = Math.max(...P.stickers.map(x => Math.abs(x.pos[0])));
  if (view === 'top') { // 윗면과 윗층의 옆면을 펼쳐 보여 준다
    const y = Math.max(...P.stickers.map(x => x.pos[1])) - .1;
    list = list.filter(q => q.n[1] > .5 || (Math.abs(q.n[1]) < .5 && Math.max(...q.pts.map(p => p[1])) > y));
    list.forEach(q => { if (q.n[1] < .5) q.pts = q.pts.map(p => p.map((v, j) => j === 1 ? v : v + q.n[j] * (H - p[1]) * .4 + q.n[j] * .12)); });
  } else list = list.filter(q => E3.dot(q.n, cam) > .01).sort((a, b) => E3.dot(P.stickers[a.i].pos, cam) - E3.dot(P.stickers[b.i].pos, cam));
  let m = 0, body = '';
  for (const q of list) {
    const c = E3.mean(q.pts), f = k => q.pts.map(p => pr(p.map((v, j) => c[j] + (v - c[j]) * k))).map(a => { m = Math.max(m, Math.abs(a[0]), Math.abs(a[1])); return a.map(v => v.toFixed(2)).join(); }).join(' ');
    body += `<polygon points="${f(1.03)}" fill="#17130f"/><polygon points="${f(.86)}" fill="${mono || COLORS[s[q.i]]}"${mono ? ` opacity="${q.n[1] > .5 ? 1 : q.n[0] > .5 ? .72 : .86}"` : ''}/>`;
  }
  m *= 1.04;
  return `<svg viewBox="${-m} ${-m} ${2 * m} ${2 * m}" aria-hidden="true">${body}</svg>`;
}
const E3 = Engine;

function CubeView(cv, on) {
  const V3 = (...a) => new THREE.Vector3(...a), v = a => V3(a[0], a[1], a[2]);
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  R.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, .1, 200), root = new THREE.Group(), extra = new THREE.Group();
  scene.add(root, extra, new THREE.HemisphereLight(0xffffff, 0xb9a99a, .72));
  const sun = new THREE.DirectionalLight(0xffffff, .62); scene.add(sun);
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  const mats = COLORS.map(c => new THREE.MeshStandardMaterial({ color: lin(c), roughness: .38 }));
  const gold = new THREE.MeshStandardMaterial({ color: lin('#e9b93c'), roughness: .3, metalness: .25 });
  const plastic = new THREE.MeshStandardMaterial({ color: lin('#1b1715'), roughness: .6 });
  const lit = new THREE.MeshStandardMaterial({ color: lin('#e5106f'), roughness: .6, emissive: lin('#8a0a43') });
  const pink = new THREE.MeshStandardMaterial({ color: lin('#e5106f'), roughness: .5, emissive: lin('#b00d56') });
  const shade = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: .16, depthWrite: false }));
  shade.rotation.x = -Math.PI / 2; scene.add(shade);

  let P, pieces = [], bound = 3, th = .62, ph = 1.02, need = true, anim = null, queue = [], ring = null, letters = null, color = true;
  const calm = matchMedia('(prefers-reduced-motion:reduce)');

  /* ----- 조각 모양 ----- */
  function flat(poly, k) { // 어두운 몸통
    const c = E3.mean(poly.flatMap(f => f.pts)), a = [];
    for (const f of poly) for (let i = 1; i < f.pts.length - 1; i++) for (const p of [f.pts[0], f.pts[i], f.pts[i + 1]]) a.push(...p.map((x, j) => c[j] + (x - c[j]) * k));
    // 면 방향을 바깥으로 맞춘다
    for (let i = 0; i < a.length; i += 9) {
      const [p, q, r] = [0, 3, 6].map(o => a.slice(i + o, i + o + 3)), n = E3.cross(q.map((x, j) => x - p[j]), r.map((x, j) => x - p[j]));
      if (E3.dot(n, p.map((x, j) => x - c[j])) < 0) for (let j = 0; j < 3; j++) { a[i + 3 + j] = r[j]; a[i + 6 + j] = q[j]; }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); g.computeVertexNormals(); return g;
  }
  function tile(pts, n) { // 모서리가 둥근 스티커
    const c = E3.mean(pts), e1 = E3.norm(pts[0].map((x, j) => x - c[j])), e2 = E3.cross(n, e1);
    let q = pts.map(p => p.map((x, j) => x - c[j])).map(d => [E3.dot(d, e1), E3.dot(d, e2)]);
    if (q.reduce((s, a, i) => { const b = q[(i + 1) % q.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) < 0) q.reverse();
    const N = q.length, size = Math.min(...q.map((a, i) => { const b = q[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return Math.abs(a[0] * b[1] - b[0] * a[1]) / l; }));
    const ins = Math.min(.075, size * .16), line = q.map((a, i) => { const b = q[(i + 1) % N], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l; return [nx, ny, nx * a[0] + ny * a[1] - ins]; });
    q = line.map((m, i) => { const k = line[(i + N - 1) % N], d = k[0] * m[1] - m[0] * k[1]; return [(k[2] * m[1] - m[2] * k[1]) / d, (k[0] * m[2] - m[0] * k[2]) / d]; });
    const S = new THREE.Shape(), r = size * .32;
    q.forEach((a, i) => {
      const to = b => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.min(r / l, .45); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; };
      const s = to(q[(i + N - 1) % N]), e = to(q[(i + 1) % N]);
      i ? S.lineTo(...s) : S.moveTo(...s); S.quadraticCurveTo(a[0], a[1], ...e);
    });
    const g = new THREE.ExtrudeGeometry(S, { depth: .02, bevelThickness: .025, bevelSize: .02, bevelOffset: -.02, bevelSegments: 2, curveSegments: 5 });
    const M = new THREE.Matrix4().makeBasis(v(e1), v(e2), v(n)); M.setPosition(v(c.map((x, j) => x + n[j] * -.01))); g.applyMatrix4(M); return g;
  }
  const kill = o => { o.traverse(x => { if (x.geometry) x.geometry.dispose(); }); o.parent && o.parent.remove(o); };

  // 처음 보는 각도. 십이면체는 모서리가 수평으로 겹쳐 잘려 보이지 않게 비켜 본다
  const front = () => /pyra/.test(P.id) ? [.72, 1.02] : /mega|kilo/.test(P.id) ? [.3, .82] : [.62, 1.02];
  function load(puz) {
    if (P === puz) { pieces.forEach(p => p.g.quaternion.identity()); stop(); need = true; return; }
    pieces.forEach(p => kill(p.g)); P = puz; stop();
    bound = 0;
    pieces = P.pieces.map((pc, i) => {
      const g = new THREE.Group(), b = new THREE.Mesh(flat(pc.poly, .985), plastic); g.add(b);
      pc.poly.forEach(f => f.pts.forEach(p => { bound = Math.max(bound, Math.hypot(...p)); }));
      const tiles = pc.ids.map(id => { const st = P.stickers[id], f = pc.poly.find(f => f.tag === st.tag), m = new THREE.Mesh(tile(f.pts, st.n), mats[st.color]); m.userData = { id, n: st.n }; g.add(m); return m; });
      g.userData.i = i; root.add(g); return { g, b, tiles, c: v(pc.c) };
    });
    const low = Math.min(...P.pieces.flatMap(p => p.poly.flatMap(f => f.pts.map(q => q[1]))));
    shade.position.y = low - .55; shade.scale.setScalar(bound * .8);
    [th, ph] = front(); paint(); drawLetters(); size();
  }
  function paint() { pieces.forEach(p => p.tiles.forEach(m => { m.material = P.id === 'mirror' && !color ? gold : mats[P.stickers[m.userData.id].color]; })); need = true; }
  const at = p => p.c.clone().applyQuaternion(p.g.quaternion);
  const layerOf = name => pieces.filter(p => P.inLayer(name, at(p).toArray()));
  const setNow = turns => { for (const t of turns) { const T = P.turns[t], q = new THREE.Quaternion().setFromAxisAngle(v(P.layers[T.layer].n), T.angle); layerOf(T.layer).forEach(p => p.g.quaternion.premultiply(q).normalize()); } need = true; };

  /* ----- 회전 애니메이션 ----- */
  function begin(layer) { const ps = layerOf(layer); return { layer, n: v(P.layers[layer].n), ps, q0: ps.map(p => p.g.quaternion.clone()) }; }
  function pose(a, ang) { const q = new THREE.Quaternion().setFromAxisAngle(a.n, ang); a.ps.forEach((p, i) => p.g.quaternion.copy(a.q0[i]).premultiply(q)); need = true; }
  function to(a, from, end, ms, done) {
    if (calm.matches) ms = 0;
    anim = { a, from, end, ms, t0: performance.now(), done }; need = true; if (!ms) tick(performance.now());
  }
  function next() { if (anim || !queue.length) return; const j = queue.shift(), T = P.turns[j.name], a = begin(T.layer); to(a, 0, T.angle, j.ms * (Math.abs(T.angle) > 2.5 ? 1.35 : 1), j.done); }
  const turn = (name, ms = 220) => new Promise(done => { queue.push({ name, ms, done }); next(); });
  function finish() { if (anim) { const d = anim; pose(d.a, d.end); anim = null; d.done && d.done(); } }
  function flush() { while (anim || queue.length) { finish(); next(); } }
  function stop() { anim = null; queue = []; drag = null; }
  function tick(t) {
    if (!anim) return;
    const d = anim, k = d.ms ? Math.min(1, (t - d.t0) / d.ms) : 1, e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
    pose(d.a, d.from + (d.end - d.from) * e);
    if (k >= 1) { anim = null; d.a.ps.forEach(p => p.g.quaternion.normalize()); d.done && d.done(); next(); }
  }

  /* ----- 카메라 ----- */
  const TOP = 48, LOW = 100; // 위 점수판과 아래 단추가 가리는 높이
  function size() {
    const w = cv.clientWidth || 1, h = cv.clientHeight || 1; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); R.setSize(w, h, false);
    cam.aspect = w / h; cam.setViewOffset(w, h, 0, (LOW - TOP) / 2, w, h); cam.updateProjectionMatrix(); need = true;
  }
  function place() {
    const f = Math.tan(cam.fov * Math.PI / 360), w = cv.clientWidth || 1, h = cv.clientHeight || 1, d = bound * 1.03 / Math.sin(Math.atan(f * Math.max(80, Math.min(w, h - TOP - LOW)) / h));
    cam.position.set(Math.sin(th) * Math.sin(ph), Math.cos(ph), Math.cos(th) * Math.sin(ph)).multiplyScalar(d); cam.lookAt(0, 0, 0);
    sun.position.copy(cam.position).add(V3(0, d * .7, 0)).add(V3(-1, 0, 0).applyQuaternion(cam.quaternion).multiplyScalar(d * .35));
  }
  const orbit = (dx, dy) => { camGo = null; th -= dx; ph = Math.max(.12, Math.min(Math.PI - .12, ph - dy)); need = true; };
  let camGo = null;
  const home = () => { const f = front(); camGo = { th: f[0], ph: f[1] }; th = Math.atan2(Math.sin(th), Math.cos(th)); need = true; };

  /* ----- 끌기 ----- */
  let drag = null; const ray = new THREE.Raycaster();
  const px = p => { const q = p.clone().project(cam); return [q.x * cv.clientWidth / 2, -q.y * cv.clientHeight / 2]; };
  function pick(e) {
    const b = cv.getBoundingClientRect(); place(); cam.updateMatrixWorld(); root.updateMatrixWorld(true);
    ray.setFromCamera({ x: (e.clientX - b.left) / b.width * 2 - 1, y: 1 - (e.clientY - b.top) / b.height * 2 }, cam);
    const h = ray.intersectObjects(root.children, true)[0]; if (!h) return null;
    const g = h.object.parent, i = g.userData.i;
    const n = h.object.userData.n ? v(h.object.userData.n) : h.face.normal.clone();
    return { i, p: h.point, n: n.applyQuaternion(g.quaternion).normalize() };
  }
  cv.addEventListener('pointerdown', e => {
    if (drag) return; e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {}
    let hit = null; if (on.can()) { flush(); hit = pick(e); }
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, hit, a: null };
  });
  cv.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.hit) { orbit((e.clientX - drag.x) * .009, (e.clientY - drag.y) * .009); drag.x = e.clientX; drag.y = e.clientY; return; }
    if (!drag.a) {
      if (Math.hypot(dx, dy) < 9) return;
      const { i, p, n } = drag.hit, c = at(pieces[i]).toArray(); let best = null;
      const tips = Object.values(P.layers).filter(L => L.tip && P.inLayer(L.name, c));
      for (const L of tips.length ? tips : Object.values(P.layers)) {
        if (L.wide || !P.inLayer(L.name, c) || Math.abs(v(L.n).dot(n)) > .95) continue;
        const vel = v(L.n).cross(p), a = px(p), b = px(p.clone().addScaledVector(vel, .02)), s = [(b[0] - a[0]) / .02, (b[1] - a[1]) / .02], l = Math.hypot(...s); if (l < 1e-3) continue;
        const score = (dx * s[0] + dy * s[1]) / l;
        if (!best || Math.abs(score) > Math.abs(best.score)) best = { L, s: s.map(x => x / l), l: Math.max(l, 40) / (L.only2 ? 2.6 : 1), score };
      }
      if (!best) { drag.hit = null; return; }
      setRing(null); Object.assign(drag, { a: begin(best.L.name), L: best.L, s: best.s, l: best.l });
    }
    drag.ang = (dx * drag.s[0] + dy * drag.s[1]) / drag.l; pose(drag.a, drag.ang);
  });
  const up = e => {
    if (!drag || e.pointerId !== drag.id) return; const d = drag; drag = null;
    if (!d.a) return;
    const unit = d.L.only2 ? Math.PI : Math.abs(d.L.step), g = d.ang || 0;
    let k = Math.round(g / unit); if (!k && Math.abs(g) > unit * .22) k = Math.sign(g);
    if (e.type === 'pointercancel') k = 0;
    const end = k * unit, m = d.L.order, steps = ((Math.round(end / d.L.step) % m) + m) % m;
    to(d.a, g, end, 130, () => on.turned(E3.tname(d.L, steps)));
  };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  /* ----- 힌트 화살표, 글자 ----- */
  function setRing(name) {
    if (ring) { kill(ring); ring = null; } need = true; if (!name) return;
    const T = P.turns[name], L = P.layers[T.layer], n = v(L.n), pts = layerOf(T.layer).flatMap(p => P.pieces[p.g.userData.i].poly.flatMap(f => f.pts.map(q => v(q).applyQuaternion(p.g.quaternion))));
    let r = 0, lo = 99, hi = -99; pts.forEach(p => { const h = p.dot(n); lo = Math.min(lo, h); hi = Math.max(hi, h); r = Math.max(r, p.clone().addScaledVector(n, -h).length()); });
    r = r * 1.04 + .1; const h = ['skewb', 'diamond', 'ultimate'].includes(P.id) ? .5 : (lo + hi) / 2, sg = Math.sign(T.angle), w = bound * .028;
    const u = Math.abs(n.y) > .9 ? V3(0, 0, 1) : V3(0, 1, 0).addScaledVector(n, -n.y).normalize(), t = n.clone().cross(u);
    ring = new THREE.Group();
    const seg = Math.PI * 2 / 3;
    for (let k = 0; k < 3; k++) {
      const P0 = a => n.clone().multiplyScalar(h).addScaledVector(u, Math.cos(a) * r).addScaledVector(t, Math.sin(a) * r), a0 = k * seg + th, a1 = a0 + sg * (seg - .42);
      class C extends THREE.Curve { getPoint(q) { return P0(a0 + (a1 - a0) * q); } }
      ring.add(new THREE.Mesh(new THREE.TubeGeometry(new C(), 40, w, 8), pink));
      const cone = new THREE.Mesh(new THREE.ConeGeometry(w * 3.2, w * 7, 20), pink), dir = P0(a1 + sg * .01).sub(P0(a1)).normalize();
      cone.position.copy(P0(a1 + sg * .08)); cone.quaternion.setFromUnitVectors(V3(0, 1, 0), dir); ring.add(cone);
    }
    extra.add(ring);
  }
  function focus(dirs) {
    const big = Math.max(...P.pieces.map(p => p.c[0]));
    pieces.forEach(p => {
      const c = at(p).toArray(), hit = (dirs || []).some(d => E3.near(d, c, .05) || (d.every(x => Math.abs(x - Math.round(x)) < .01 && Math.abs(x) < 1.1) && P.pieces[p.g.userData.i].ids.length > 1 && c.every((x, j) => Math.abs(d[j]) > .5 ? x * d[j] > big - .2 : Math.abs(x) < big - .2)));
      p.b.material = hit ? lit : plastic;
    }); need = true;
  }
  let showL = false;
  function drawLetters() {
    if (letters) { extra.remove(letters); letters = null; } need = true; if (!showL || !P) return;
    letters = new THREE.Group();
    for (const L of Object.values(P.layers)) {
      if (L.inner || L.wide || L.tip || L.deep) continue;
      const k = document.createElement('canvas'); k.width = k.height = 128; const x = k.getContext('2d');
      x.fillStyle = '#17130f'; x.beginPath(); x.arc(64, 64, 60, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = `${[0, 88, 64, 46][L.name.length]}px Jua, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(L.name, 64, 68);
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(k) }));
      const reach = Math.max(...P.pieces.flatMap(p => p.poly.flatMap(f => f.pts.map(q => E3.dot(q, L.n)))));
      s.position.copy(v(L.n).multiplyScalar(reach + bound * .1)); s.scale.setScalar(bound * (L.name.length > 1 ? .17 : .2)); letters.add(s);
    }
    extra.add(letters);
  }

  new ResizeObserver(size).observe(cv);
  (function loop(t) {
    requestAnimationFrame(loop); tick(performance.now());
    if (camGo) { const k = calm.matches ? 1 : .18; th += (camGo.th - th) * k; ph += (camGo.ph - ph) * k; need = true; if (Math.abs(camGo.th - th) + Math.abs(camGo.ph - ph) < .004) camGo = null; }
    if (need && P) { need = false; place(); R.render(scene, cam); }
  })();
  return {
    load, setNow, turn, flush, home, orbit, setRing, focus,
    letters: b => { if (b !== showL) { showL = b; drawLetters(); } }, setColor: b => { color = b; if (P) paint(); },
    screenOf: id => { const q = v(P.stickers[id].pos); // 시험용: 그 자리의 화면 좌표
      place(); cam.updateMatrixWorld(); return px(q); },
    get busy() { return !!anim || queue.length > 0 || !!(drag && drag.a); }
  };
}
