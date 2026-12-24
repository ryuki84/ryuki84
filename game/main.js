// 떠돌이 섬 — 탐험(오픈월드) · 핵앤슬래시 전투/파밍 · 생존 제작 · 마을살이를 섞은 3D 프로토타입
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';

// ============================================================
// 유틸 & 노이즈
// ============================================================
const rand = (a, b) => a + Math.random() * (b - a);
const randi = (a, b) => Math.floor(rand(a, b + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
let seed = 20261126;
const srand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

function hash(x, y) {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}
const smooth = t => t * t * (3 - 2 * t);
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  const u = smooth(xf), v = smooth(yf);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function fbm(x, y) {
  let s = 0, amp = 1, f = 1, n = 0;
  for (let i = 0; i < 4; i++) { s += vnoise(x * f, y * f) * amp; n += amp; amp *= 0.5; f *= 2; }
  return s / n;
}

// ============================================================
// 월드 지형
// ============================================================
const WORLD = 220;
const VILLAGE = { x: 0, z: 0, r: 18 };
const SHRINE = { x: -55, z: 38 };
const PEAK = { x: 48, z: -48 };

// 서리 섬: 북쪽 바다 건너 (배로만 오갈 수 있다)
const FROST = { x: 0, z: -300, size: 140 };
const FCAMP = { x: 0, z: -264, r: 11 };
const FBOSS = { x: 0, z: -326 };
const inFrost = z => z < -170;
// 볕모래 섬: 남쪽 바다 건너의 사막
const SAND = { x: 0, z: 300, size: 150 }, SCAMP = { x: 0, z: 264, r: 11 }, SBOSS = { x: 0, z: 330 }, OASIS = { x: -30, z: 296 };
const inSand = z => z > 170;
const MAIN = { x: 0, z: 0, size: WORLD };
const regionOf = z => inFrost(z) ? FROST : inSand(z) ? SAND : MAIN;
function sandHeight(x, z) {
  const X = x - SAND.x, Z = z - SAND.z, d = Math.hypot(X, Z) / (SAND.size / 2);
  let h = 2.6 + Math.sin(X * 0.13 + Math.sin(Z * 0.06) * 2.2) * 1.1 + fbm(X * 0.04 + 140, Z * 0.04 + 140) * 6 - 2.2 - Math.pow(Math.max(0, d - 0.6), 2) * 80;
  for (const [c, r, target] of [[SCAMP, 15, 2.6], [SBOSS, 19, 4], [OASIS, 11, -1.6]]) {
    const v = Math.hypot(x - c.x, z - c.z);
    if (v < r) { const t = smooth(v / r); h = target * (1 - t) + h * t; }
  }
  return h;
}
function frostHeight(x, z) {
  const X = x - FROST.x, Z = z - FROST.z, d = Math.hypot(X, Z) / (FROST.size / 2);
  let h = fbm(X * 0.035 + 80, Z * 0.035 + 80) * 13 - 2 - Math.pow(Math.max(0, d - 0.55), 2) * 75;
  for (const [c, r, target] of [[FCAMP, 15, 3], [FBOSS, 18, 6]]) {
    const v = Math.hypot(x - c.x, z - c.z);
    if (v < r) { const t = smooth(v / r); h = target * (1 - t) + h * t; }
  }
  return h;
}
function heightAt(x, z) {
  if (inFrost(z)) return frostHeight(x, z);
  if (inSand(z)) return sandHeight(x, z);
  const d = Math.hypot(x, z) / (WORLD * 0.5);
  let h = fbm(x * 0.022 + 10, z * 0.022 + 10) * 15 - 3.5;
  h -= Math.pow(Math.max(0, d - 0.6), 2) * 90;           // 섬 가장자리
  const m = Math.hypot(x - PEAK.x, z - PEAK.z);
  h += Math.max(0, 26 - m) * 0.95;                         // 북동쪽 산
  const flat = (cx, cz, r, target) => {
    const v = Math.hypot(x - cx, z - cz);
    if (v < r) { const t = smooth(Math.min(1, v / r)); h = target * (1 - t) + h * t; }
  };
  flat(VILLAGE.x, VILLAGE.z, 22, 2);
  flat(SHRINE.x, SHRINE.z, 13, 3);
  return h;
}

// ============================================================
// 렌더러 / 씬
// ============================================================
const COARSE = matchMedia('(pointer: coarse)').matches;
// 기기별 설정 (세이브와 따로 저장)
const SETTINGS_KEY = 'wanderers-isle-settings';
const settings = { sound: true, music: true, quality: 'high', autoEquip: true, vibrate: true };
try { Object.assign(settings, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch { /* 저장 불가 환경 */ }
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch { /* 저장 불가 환경 */ } }
const CAN_VIBRATE = 'vibrate' in navigator; // 아이폰은 지원하지 않는다
const buzz = p => { if (CAN_VIBRATE && settings.vibrate) { try { navigator.vibrate(p); } catch { /* 막힌 환경 */ } } };
let autoScale = 1; // 느린 기기에서는 해상도를 스스로 낮춘다
const pixelRatio = () => Math.min(devicePixelRatio, { low: COARSE ? 0.85 : 1, mid: 1.2 }[settings.quality] || (COARSE ? 1.5 : 1.75)) * autoScale;
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(pixelRatio());
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.95;
document.getElementById('app').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xbfe6ff, 55, 190);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 600);
const fitFov = () => { camera.fov = innerWidth < innerHeight ? 64 : 50; }; // 세로 화면은 폭이 좁아 더 넓게 본다
fitFov(); camera.updateProjectionMatrix();
const U = { uTime: { value: 0 }, uPlayer: { value: new THREE.Vector3() } }; // 셰이더 공용 유니폼

const hemi = new THREE.HemisphereLight(0xcfe8ff, 0x7a8a4a, 1.0);
scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.castShadow = true;
sun.shadow.mapSize.set(COARSE ? 1024 : 2048, COARSE ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 220 });
sun.shadow.bias = -0.0005;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 3;
scene.add(sun, sun.target);

// ---------- 후처리 (블룸 + 비네트) : PC만 ----------
let composer = null, bloom = null;
if (!COARSE) {
  const rtSize = renderer.getDrawingBufferSize(new THREE.Vector2());
  composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(rtSize.x, rtSize.y, { type: THREE.HalfFloatType, samples: 4 })); // MSAA (계단 현상 제거)
  composer.addPass(new RenderPass(scene, camera));
  bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.32, 0.55, 0.92);
  composer.addPass(bloom);
  composer.addPass(new ShaderPass({
    uniforms: { tDiffuse: { value: null } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
      void main(){ vec4 c = texture2D(tDiffuse, vUv);
        float l = dot(c.rgb, vec3(0.299,0.587,0.114)); c.rgb = mix(vec3(l), c.rgb, 1.12);
        float v = smoothstep(0.95, 0.3, length(vUv - 0.5) * 1.25); c.rgb *= mix(0.72, 1.0, v);
        gl_FragColor = c; }`,
  }));
  composer.addPass(new OutputPass());
}
const pace = { t: 0, n: 0, fast: 0 };
function autoResolution(raw) { // raw: 직전 장면에 걸린 시간(초)
  if (raw > 0.5) return; // 다른 앱에 다녀온 경우
  pace.t += raw; pace.n++;
  if (pace.t < 2) return;
  const fps = pace.n / pace.t, old = autoScale;
  pace.t = pace.n = 0;
  pace.fast = fps > 55 ? pace.fast + 1 : 0;
  if (fps < 28) autoScale = Math.max(0.6, autoScale - 0.1);
  else if (pace.fast >= 5) { autoScale = Math.min(1, autoScale + 0.1); pace.fast = 0; }
  if (autoScale !== old) { renderer.setPixelRatio(pixelRatio()); if (composer) composer.setPixelRatio(pixelRatio()); }
}
function applyQuality() {
  autoScale = 1;
  renderer.setPixelRatio(pixelRatio());
  if (composer) composer.setPixelRatio(pixelRatio());
  sun.castShadow = settings.quality !== 'low';
}
applyQuality();
addEventListener('resize', () => {
  fitFov(); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  if (composer) composer.setSize(innerWidth, innerHeight);
});

// ---------- 하늘 돔 (그라데이션 · 해 · 달 · 별) ----------
const skyU = {
  uTop: { value: new THREE.Color(0x3d8fe0) }, uHorizon: { value: new THREE.Color(0xbfe6ff) },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(0xfff2d0) }, uNight: { value: 0 }, uTime: U.uTime,
};
const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.ShaderMaterial({
  uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
  vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform vec3 uTop, uHorizon, uSunDir, uSunCol; uniform float uNight, uTime; varying vec3 vDir;
    void main(){
      vec3 d = normalize(vDir); float h = d.y;
      vec3 col = mix(uHorizon, uTop, pow(clamp(h, 0.0, 1.0), 0.5));
      col = mix(col, uHorizon * 0.8, clamp(-h * 4.0, 0.0, 1.0));
      vec3 sd = normalize(uSunDir);
      float s = max(dot(d, sd), 0.0);
      col += uSunCol * (smoothstep(0.9993, 0.9996, s) * 6.0 + pow(s, 10.0) * 0.35) * (1.0 - uNight);
      float m = max(dot(d, -sd), 0.0);
      col += vec3(0.85, 0.9, 1.0) * (smoothstep(0.9994, 0.9997, m) * 2.5 + pow(m, 30.0) * 0.15) * uNight;
      vec3 sp = floor(d * 260.0);
      float st = fract(sin(dot(sp, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
      col += step(0.9978, st) * uNight * smoothstep(0.02, 0.3, h) * (0.7 + 0.3 * sin(uTime * 2.0 + st * 60.0)) * 1.4;
      gl_FragColor = vec4(col, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
}));
sky.renderOrder = -10;
scene.add(sky);

// ---------- 지형 ----------
// 큰 지형을 조각으로 나눠 화면 밖은 그리지 않는다 (법선은 나누기 전에 계산해 이음매가 없다)
function addTerrain(g, seg, parts) {
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), row = seg + 1, step = seg / parts;
  for (let pz = 0; pz < parts; pz++) for (let px = 0; px < parts; px++) {
    const n = step + 1, c = new THREE.BufferGeometry(), idx = [];
    for (const name of ['position', 'normal', 'color']) {
      const src = g.attributes[name], arr = new Float32Array(n * n * 3);
      for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) { const s = (pz * step + z) * row + px * step + x, d = (z * n + x) * 3; arr[d] = src.getX(s); arr[d + 1] = src.getY(s); arr[d + 2] = src.getZ(s); }
      c.setAttribute(name, new THREE.BufferAttribute(arr, 3));
    }
    let top = -1e9;
    for (let i = 1; i < n * n * 3; i += 3) top = Math.max(top, c.attributes.position.array[i]);
    if (top < -7) continue; // 깊은 바닷속은 보이지 않는다
    for (let z = 0; z < step; z++) for (let x = 0; x < step; x++) { const a = z * n + x, b = a + n; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    c.setIndex(idx); c.computeBoundingSphere();
    const m = new THREE.Mesh(c, mat); m.receiveShadow = true; scene.add(m);
  }
}
{
  const SEG = 220;
  const g = new THREE.PlaneGeometry(WORLD, WORLD, SEG, SEG);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position, cols = [];
  const c = new THREE.Color(), C = h => new THREE.Color(h);
  const gLight = C(0x9ad86a), gMid = C(0x6fbf4f), gDark = C(0x3f8f3c), meadow = C(0xc4e07a),
    sand = C(0xf2deaa), wet = C(0xc9b585), cliff = C(0xc2a27c), cliffDark = C(0x80654c), snow = C(0xfbfcff), path = C(0xd9b97e), tmpRock = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z);
    pos.setY(i, h);
    const slope = Math.hypot(heightAt(x + 0.6, z) - heightAt(x - 0.6, z), heightAt(x, z + 0.6) - heightAt(x, z - 0.6)) / 1.2;
    const n = fbm(x * 0.06, z * 0.06), forest = fbm(x * 0.03 + 50, z * 0.03 + 50);
    c.copy(gMid).lerp(gLight, smooth(clamp(n * 1.6 - 0.4, 0, 1)));
    if (forest > 0.5) c.lerp(gDark, clamp((forest - 0.5) * 4, 0, 0.75));
    if (fbm(x * 0.15 + 7, z * 0.15) > 0.68) c.lerp(meadow, 0.5);
    if (h < 1.2) c.lerp(sand, smooth(clamp((1.2 - h) / 0.6, 0, 1)));
    if (h < 0.1) c.lerp(wet, 0.6);
    if (slope > 0.75) {
      const strata = smooth(clamp(Math.sin(h * 1.6 + fbm(x * 0.2, z * 0.2) * 3) * 2, -1, 1) * 0.5 + 0.5);  // 지층 줄무늬
      tmpRock.copy(cliff).lerp(cliffDark, strata * 0.85).lerp(C(0xc2b49a), fbm(x * 0.3 + 5, z * 0.3) > 0.62 ? 0.4 : 0);
      c.lerp(tmpRock, smooth(clamp((slope - 0.75) * 2.5, 0, 1)));
    }
    if (h > 17) c.lerp(snow, smooth(clamp((h - 17) / 2, 0, 1)));
    const vr = Math.hypot(x, z);
    if (vr < 6 || (vr < 20 && Math.abs(Math.abs(x) - Math.abs(z)) < 1.3 && h > 0.7)) c.lerp(path, vr < 6 ? 0.85 : 0.75);
    if (Math.hypot(x - SHRINE.x, z - SHRINE.z) < 9) c.lerp(C(0xc8c0a0), 0.35);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  addTerrain(g, SEG, 10);
}

// 서리 섬 지형
{
  const g = new THREE.PlaneGeometry(FROST.size, FROST.size, 120, 120);
  g.rotateX(-Math.PI / 2); g.translate(FROST.x, 0, FROST.z);
  const pos = g.attributes.position, cols = [], c = new THREE.Color();
  const snow = new THREE.Color(0xeaf3ff), shade = new THREE.Color(0xb9d2ee), shore = new THREE.Color(0x9fb4c4), rock = new THREE.Color(0x6d7c92), ice = new THREE.Color(0x9adcf2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z);
    pos.setY(i, h);
    const slope = Math.hypot(heightAt(x + 0.6, z) - heightAt(x - 0.6, z), heightAt(x, z + 0.6) - heightAt(x, z - 0.6)) / 1.2;
    c.copy(snow).lerp(shade, smooth(clamp(fbm(x * 0.09, z * 0.09) * 1.8 - 0.5, 0, 1)) * 0.7);
    if (fbm(x * 0.12 + 30, z * 0.12) > 0.66) c.lerp(ice, 0.45);
    if (h < 1.1) c.lerp(shore, smooth(clamp((1.1 - h) / 0.8, 0, 1)));
    if (slope > 0.7) c.lerp(rock, smooth(clamp((slope - 0.7) * 2, 0, 0.9)));
    const b = Math.hypot(x - FBOSS.x, z - FBOSS.z);
    if (b < 11) c.lerp(ice, 0.6 * (1 - b / 11) + 0.2);
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  addTerrain(g, 120, 6);
}

{ // 사막 지형
  const g = new THREE.PlaneGeometry(SAND.size, SAND.size, 120, 120);
  g.rotateX(-Math.PI / 2); g.translate(SAND.x, 0, SAND.z);
  const pos = g.attributes.position, cols = [], c = new THREE.Color();
  const sand = new THREE.Color(0xefcf8e), dune = new THREE.Color(0xd9a35c), wet = new THREE.Color(0xc9a574), rock = new THREE.Color(0xa8694a), green = new THREE.Color(0x7fb04f);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), h = heightAt(x, z);
    pos.setY(i, h);
    const sx = heightAt(x + 0.6, z) - heightAt(x - 0.6, z), slope = Math.hypot(sx, heightAt(x, z + 0.6) - heightAt(x, z - 0.6)) / 1.2;
    c.copy(sand).lerp(dune, clamp(0.35 + sx * 0.6 + (fbm(x * 0.08, z * 0.08) - 0.5), 0, 0.85));
    if (h < 0.9) c.lerp(wet, smooth(clamp((0.9 - h) / 0.7, 0, 1)));
    if (slope > 0.75) c.lerp(rock, smooth(clamp((slope - 0.75) * 2, 0, 0.9)));
    const o = Math.hypot(x - OASIS.x, z - OASIS.z);
    if (o < 15 && h > 0.2) c.lerp(green, smooth(clamp((15 - o) / 7, 0, 1)) * 0.85);
    const b = Math.hypot(x - SBOSS.x, z - SBOSS.z);
    if (b < 13) c.lerp(rock, 0.35 * smooth(1 - b / 13));
    cols.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  g.computeVertexNormals();
  addTerrain(g, 120, 6);
}

// ---------- 물 (수심에 따른 색 · 해안 거품 · 반짝임) ----------
const depthTex = (R, N) => {
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const h = heightAt(R.x + (x / (N - 1) - 0.5) * R.size, R.z + (y / (N - 1) - 0.5) * R.size);
    d[(y * N + x) * 4] = clamp(-h / 8, 0, 1) * 255; d[(y * N + x) * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
};
const waterU = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
  uDepth: { value: null }, uDepth2: { value: null }, uDepth3: { value: null }, uLight: { value: 1 }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uShallow: { value: new THREE.Color(0x19c2c9) }, uDeep: { value: new THREE.Color(0x1660b0) }, uTime: { value: 0 },
}]);
waterU.uDepth.value = depthTex(regionOf(0), 256); waterU.uDepth2.value = depthTex(FROST, 160); waterU.uDepth3.value = depthTex(SAND, 160);
waterU.uTime = U.uTime;
const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 1, 1), new THREE.ShaderMaterial({
  uniforms: waterU, transparent: true, depthWrite: false, fog: true,
  vertexShader: `varying vec3 vW;
    #include <fog_pars_vertex>
    void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w;
      gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader: `uniform sampler2D uDepth, uDepth2, uDepth3; uniform float uTime, uLight; uniform vec3 uShallow, uDeep, uSunDir; varying vec3 vW;
    #include <fog_pars_fragment>
    void main(){
      bool fr = vW.z < -170.0, sa = vW.z > 170.0;
      vec2 uv = (fr ? (vW.xz - vec2(${FROST.x.toFixed(1)}, ${FROST.z.toFixed(1)})) / ${FROST.size.toFixed(1)} : sa ? (vW.xz - vec2(${SAND.x.toFixed(1)}, ${SAND.z.toFixed(1)})) / ${SAND.size.toFixed(1)} : vW.xz / ${WORLD.toFixed(1)}) + 0.5;
      float depth = (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) ? 8.0 : (fr ? texture2D(uDepth2, uv).r : sa ? texture2D(uDepth3, uv).r : texture2D(uDepth, uv).r) * 8.0;
      float wv = sin(vW.x * 0.9 + uTime * 1.4) * sin(vW.z * 0.8 - uTime * 1.1) + sin(vW.x * 0.37 - vW.z * 0.41 + uTime * 0.8) * 0.6;
      vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 4.5, depth));
      col = mix(col, uDeep * 0.6, smoothstep(5.0, 8.0, depth));
      float shore = 1.0 - smoothstep(0.0, 0.1 + wv * 0.04, depth);
      float ring = smoothstep(0.9, 0.97, fract(depth * 2.0 - uTime * 0.35)) * (1.0 - smoothstep(0.1, 0.7, depth));
      col = mix(col, vec3(1.0), clamp(shore * 0.85 + ring * 0.5, 0.0, 1.0));
      vec3 n = normalize(vec3(cos(vW.x * 0.9 + uTime * 1.4) * 0.12, 1.0, cos(vW.z * 0.8 - uTime * 1.1) * 0.12));
      vec3 v = normalize(cameraPosition - vW);
      float spec = pow(max(dot(reflect(-normalize(uSunDir), n), v), 0.0), 120.0);
      float fres = pow(1.0 - max(dot(v, vec3(0.0, 1.0, 0.0)), 0.0), 3.0);
      col = col * uLight + vec3(1.0, 0.95, 0.85) * spec * 1.6 * uLight + vec3(0.6, 0.8, 1.0) * fres * 0.1 * uLight;
      gl_FragColor = vec4(col, mix(0.82, 0.95, smoothstep(0.0, 3.0, depth)) + shore * 0.2);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
}));
water.rotation.x = -Math.PI / 2;
scene.add(water);

// ============================================================
// 재질 & 모델 빌더 (툰 셰이딩 + 외곽선)
// ============================================================
const toonGrad = (() => {
  const t = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat);
  t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true;
  return t;
})();
const MATS = {};
const mat = (color, extra = {}) => {
  const key = color + JSON.stringify(extra);
  return MATS[key] || (MATS[key] = new THREE.MeshToonMaterial({ color, gradientMap: toonGrad, ...extra }));
};
function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
// 바람에 흔들리는 정점 셰이더 (나무)
function addWind(material, strength = 0.05, fromY = 1.0) {
  material.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float hh = max(position.y - ${fromY.toFixed(2)}, 0.0);
        vec4 wp0 = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        transformed.x += sin(uTime * 1.6 + wp0.x * 0.35 + wp0.z * 0.2) * hh * ${strength.toFixed(3)};
        transformed.z += cos(uTime * 1.3 + wp0.x * 0.2 + wp0.z * 0.3) * hh * ${(strength * 0.7).toFixed(3)}; }`);
  };
  material.customProgramCacheKey = () => 'wind' + strength + fromY;
  return material;
}
// 외곽선: 뒷면만 그린 약간 큰 껍데기 (만화풍)
const OUTLINE_MAT = new THREE.MeshBasicMaterial({ color: 0x2a2233, side: THREE.BackSide });
function outline(root, w = 0.035) {
  const list = [];
  root.traverse(o => { if (o.isMesh && !o.userData.isOutline && !o.userData.noHull && o.material.side !== THREE.DoubleSide && !o.material.transparent) list.push(o); });
  for (const m of list) {
    const g = m.geometry;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const r = g.boundingSphere.radius * Math.max(m.scale.x, m.scale.y, m.scale.z);
    if (r < 0.1) continue;
    const h = new THREE.Mesh(g, OUTLINE_MAT);
    h.scale.setScalar(1 + w / r);
    h.position.copy(g.boundingSphere.center).multiplyScalar(-(w / r));
    h.userData.isOutline = true;
    h.raycast = () => {};
    m.add(h);
  }
  return root;
}
// ============================================================
// 외부 3D 에셋 (KayKit · CC0) — 리깅 캐릭터 · 공용 애니메이션 · 건물 · 소품
// ============================================================
const RIM = { value: 0.3 }; // 림라이트 세기 (밤엔 약하게)
// 툰 재질 + 가장자리 림라이트 (셀 애니메이션 느낌)
function addRim(m) {
  m.onBeforeCompile = sh => {
    sh.uniforms.uRim = RIM;
    sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', `
      { float fr = 1.0 - max(dot(normal, normalize(vViewPosition)), 0.0);
        outgoingLight += vec3(1.0, 0.94, 0.85) * smoothstep(0.62, 0.82, fr) * uRim * (0.4 + 0.6 * diffuseColor.rgb); }
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'rim';
  return m;
}
const TOON = new Map();
function toToon(src, rim = false, emissive = 0, ei = 0) {
  const key = src.uuid + rim + emissive + ei;
  if (TOON.has(key)) return TOON.get(key);
  const m = new THREE.MeshToonMaterial({ map: src.map, color: src.color, gradientMap: toonGrad, side: src.side,
    transparent: src.transparent, alphaTest: src.alphaTest, emissive: emissive || src.emissive, emissiveIntensity: emissive ? ei : src.emissiveIntensity, emissiveMap: emissive ? null : src.emissiveMap });
  if (rim) addRim(m);
  TOON.set(key, m);
  return m;
}
// 부드러운 법선으로 만든 외곽선 (각진 모델도 끊김 없이) — 스키닝 메시 지원
const OL_GEO = new Map(), OL_MATS = {};
function olMat(w) {
  if (OL_MATS[w]) return OL_MATS[w];
  const m = new THREE.MeshBasicMaterial({ color: 0x1e1a28, side: THREE.BackSide });
  m.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec3 olNormal;\n' + sh.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + olNormal * ${w.toFixed(4)};`);
  };
  m.customProgramCacheKey = () => 'ol' + w;
  return (OL_MATS[w] = m);
}
function outlineGeo(g) {
  if (OL_GEO.has(g)) return OL_GEO.get(g);
  const pos = g.attributes.position, nrm = g.attributes.normal, n = pos.count, sum = new Map();
  const key = i => `${pos.getX(i).toFixed(3)},${pos.getY(i).toFixed(3)},${pos.getZ(i).toFixed(3)}`;
  for (let i = 0; i < n; i++) {
    const k = key(i); let s = sum.get(k); if (!s) sum.set(k, (s = [0, 0, 0]));
    s[0] += nrm.getX(i); s[1] += nrm.getY(i); s[2] += nrm.getZ(i);
  }
  const arr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const s = sum.get(key(i)), l = Math.hypot(s[0], s[1], s[2]) || 1; arr[i * 3] = s[0] / l; arr[i * 3 + 1] = s[1] / l; arr[i * 3 + 2] = s[2] / l; }
  const og = new THREE.BufferGeometry();
  for (const k in g.attributes) og.setAttribute(k, g.attributes[k]);
  og.setIndex(g.index); og.setAttribute('olNormal', new THREE.BufferAttribute(arr, 3));
  og.boundingSphere = g.boundingSphere; og.boundingBox = g.boundingBox;
  OL_GEO.set(g, og);
  return og;
}
function modelOutline(root, w = 0.025) {
  const list = [];
  root.traverse(o => { if (o.isMesh && !o.userData.isOutline) list.push(o); });
  for (const m of list) {
    const og = outlineGeo(m.geometry);
    let h;
    if (m.isSkinnedMesh) { h = new THREE.SkinnedMesh(og, olMat(w)); h.bind(m.skeleton, m.bindMatrix); h.bindMode = m.bindMode; h.frustumCulled = false; }
    else h = new THREE.Mesh(og, olMat(w));
    h.userData.isOutline = true; h.raycast = () => {};
    m.add(h);
  }
  return root;
}

const loadMsg = document.getElementById('loadMsg');
const A = { chars: {}, props: {}, clips: {} };
{
  const loader = new GLTFLoader();
  const list = [
    ...['Knight', 'Barbarian', 'Mage', 'Rogue', 'Rogue_Hood', 'Skeleton_Minion', 'Skeleton_Warrior', 'Skeleton_Rogue', 'anims'].map(n => ['chars', n]),
    ...['sword_1handed', 'axe_1handed', 'dagger', 'sword_2handed', 'staff', 'shield_round', 'shield_square', 'shield_badge', 'skel_blade', 'skel_axe', 'skel_shield',
      'home_A', 'home_B', 'well', 'windmill', 'tavern', 'market', 'blacksmith', 'fence_wood', 'crate', 'barrel', 'chest', 'chest_gold',
      'pillar', 'pillar_deco', 'rubble', 'torch', 'keg', 'banner', 'nature'].map(n => ['props', n]),
  ];
  let done = 0;
  // 배포 환경에 따라 모델을 하나의 JS 묶음(base64)으로 받을 수도 있음
  const pack = window.ASSET_PACK_URL ? (await import(window.ASSET_PACK_URL)).default : null;
  const unpack = b64 => Uint8Array.from(atob(b64), c => c.charCodeAt(0)).buffer;
  await Promise.all(list.map(async ([dir, n]) => {
    A[dir][n] = pack ? await loader.parseAsync(unpack(pack[`${dir}/${n}`]), '') : await loader.loadAsync(`assets/${dir}/${n}.glb`);
    done++;
    if (loadMsg) loadMsg.textContent = `모델 불러오는 중… ${Math.round(done / list.length * 100)}%`;
  }));
  for (const c of A.chars.anims.animations) {
    // 제자리 애니메이션으로 (루트 이동 제거)
    c.tracks = c.tracks.filter(t => !/^root\.position/.test(t.name));
    A.clips[c.name] = c;
  }
}
// 애니메이션 상태 관리 (부드러운 전환 + 한 번만 재생하는 동작)
function makeAnimator(model) {
  const mixer = new THREE.AnimationMixer(model), acts = {};
  const get = n => acts[n] || (acts[n] = mixer.clipAction(A.clips[n]));
  let cur = null, lock = 0;
  return {
    set(n, fade = 0.18, speed = 1) {
      if (lock > 0) return;
      const a = get(n); a.timeScale = speed;
      if (cur === n) return;
      a.reset(); a.setLoop(THREE.LoopRepeat, Infinity); a.fadeIn(fade).play();
      if (cur) get(cur).fadeOut(fade);
      cur = n;
    },
    once(n, speed = 1, fade = 0.08, hold) {
      const a = get(n);
      a.reset(); a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; a.timeScale = speed; a.fadeIn(fade).play();
      if (cur && cur !== n) get(cur).fadeOut(fade);
      cur = n; lock = hold ?? (A.clips[n].duration / speed - fade);
    },
    unlock() { lock = 0; },
    dur: n => A.clips[n].duration,
    update(dt) { lock -= dt; mixer.update(dt); },
  };
}
const TINTS = new Map();
function tinted(m, color) {
  const k = m.uuid + color;
  if (!TINTS.has(k)) { const c = m.clone(); c.color.multiply(new THREE.Color(color)); c.onBeforeCompile = m.onBeforeCompile; c.customProgramCacheKey = m.customProgramCacheKey; TINTS.set(k, c); }
  return TINTS.get(k);
}
function makeChar(name, { scale = 0.8, ol = true, tint = 0 } = {}) {
  const model = SkeletonUtils.clone(A.chars[name].scene);
  model.scale.setScalar(scale);
  model.traverse(m => { if (m.isMesh) { m.material = tint ? tinted(toToon(m.material, true), tint) : toToon(m.material, true); m.castShadow = true; m.frustumCulled = false; m.userData.noHull = true; } });
  if (ol) modelOutline(model, 0.03);
  const g = new THREE.Group(); g.add(model);
  g.userData = { model, handR: model.getObjectByName('handslotr'), handL: model.getObjectByName('handslotl'), anim: makeAnimator(model) };
  return g;
}
function propModel(name, { scale = 1, ol = 0, emissive = 0, ei = 0, shadow = true } = {}) {
  const m = A.props[name].scene.clone();
  m.scale.setScalar(scale);
  m.traverse(o => { if (o.isMesh) { o.material = toToon(o.material, false, emissive, ei); o.castShadow = shadow; o.receiveShadow = true; o.userData.noHull = true; } });
  if (ol) modelOutline(m, ol);
  return m;
}
function attach(bone, name, opts) { const m = propModel(name, { ol: COARSE ? 0 : 0.02, ...opts }); bone.add(m); return m; }

// 여러 도형을 정점 색과 함께 하나로 합치기 (드로우콜 절약)
function mergeParts(parts, grow = 0) {
  const list = parts.map(([geo, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1]) => {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (grow) { g.computeBoundingSphere(); const k = 1 + grow / (g.boundingSphere.radius * Math.max(sx, sy, sz)); g.scale(k, k, k); }
    g.scale(sx, sy, sz); g.translate(x, y, z);
    return [g, new THREE.Color(color)];
  });
  const total = list.reduce((s, [g]) => s + g.attributes.position.count, 0);
  const P = new Float32Array(total * 3), N = new Float32Array(total * 3), Cc = new Float32Array(total * 3);
  let o = 0;
  for (const [g, c] of list) {
    const n = g.attributes.position.count;
    P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
    for (let i = 0; i < n; i++) {
      const y = g.attributes.position.getY(i), t = 0.9 + clamp(y * 0.04, 0, 0.18); // 위쪽일수록 살짝 밝게
      Cc[(o + i) * 3] = c.r * t; Cc[(o + i) * 3 + 1] = c.g * t; Cc[(o + i) * 3 + 2] = c.b * t;
    }
    o += n;
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(P, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  out.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
  out.computeBoundingSphere();
  return out;
}
function makeLabel(text, color = '#fff', size = 48) {
  const cv = document.createElement('canvas');
  const ctx = cv.getContext('2d');
  ctx.font = `800 ${size}px sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 24;
  cv.width = w; cv.height = size + 20;
  ctx.font = `800 ${size}px sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.lineWidth = 8; ctx.strokeStyle = 'rgba(0,0,0,.65)';
  ctx.strokeText(text, w / 2, cv.height / 2);
  ctx.fillStyle = color; ctx.fillText(text, w / 2, cv.height / 2);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  s.scale.set(w / cv.height * 0.6, 0.6, 1);
  s.renderOrder = 10;
  return s;
}

const S = (r, w = 16, h = 12, ...a) => new THREE.SphereGeometry(r, w, h, ...a);
const GEO = {
  rock: new THREE.DodecahedronGeometry(1, 0),
  rock2: new THREE.IcosahedronGeometry(1, 0),
  box: new THREE.BoxGeometry(1, 1, 1),
};
const BERRY_SHAPE = mergeParts(Array.from({ length: 9 }, (_, i) => {
  const a = i / 9 * Math.PI * 2;
  return [S(0.1, 8, 6), 0xff3355, Math.cos(a) * 0.62, 0.45 + Math.sin(i * 2.3) * 0.25, Math.sin(a) * 0.62];
}));
const VC_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad });

// ---------- 나무 · 바위 · 덤불 (Quaternius Stylized Nature, CC0) ----------
// 같은 모델은 구역(40m)마다 InstancedMesh 하나로 그려서 화면 밖 구역은 통째로 건너뜀
const NORMAL_NO_FLIP = THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''); // 양면 잎 뒷면이 검게 보이지 않게
// 잎/바위 색 보정 (원본 재질의 색조 + 게임 톤에 맞춤)
const NAT_TINT = { PineTree_Leaves: [0.42, 0.6, 0.32], NormalTree_Leaves: [0.7, 0.86, 0.6], Bush_Leaves: [0.7, 0.86, 0.6],
  BirchTree_Leaves: [0.85, 0.85, 0.55], Rocks: [2.1, 2.1, 2.15], NormalTree_Bark: [1.1, 1.0, 0.95] };
function natureMat(src, leaves, opacity = 1, snow = 0) {
  const t = NAT_TINT[src.name];
  const m = new THREE.MeshToonMaterial({ map: src.map, gradientMap: toonGrad, color: t ? new THREE.Color().setRGB(t[0], t[1], t[2], THREE.SRGBColorSpace) : 0xffffff, alphaTest: leaves ? 0.45 : 0,
    side: leaves ? THREE.DoubleSide : THREE.FrontSide, transparent: opacity < 1, opacity });
  const amp = leaves ? 0.035 : 0.02;
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime;
    sh.vertexShader = 'uniform float uTime;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      { float hh = max(position.y - 1.2, 0.0);
        #ifdef USE_INSTANCING
          vec4 wp0 = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #else
          vec4 wp0 = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        #endif
        float ph = uTime * 1.5 + wp0.x * 0.35 + wp0.z * 0.2;
        transformed.x += sin(ph) * hh * ${amp.toFixed(3)};
        transformed.z += cos(ph * 0.8 + 1.3) * hh * ${(amp * 0.7).toFixed(3)};
        ${leaves ? 'transformed += objectNormal * sin(uTime * 3.2 + position.x * 2.1 + position.z * 1.7 + wp0.x) * 0.018 * hh;' : ''} }`);
    if (leaves) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', NORMAL_NO_FLIP);
    if (snow) sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.93, 1.0), ${snow.toFixed(2)});`);
  };
  m.customProgramCacheKey = () => 'nat' + leaves + snow;
  return m;
}
const NAT = {};
{
  const root = A.props.nature.scene;
  root.updateMatrixWorld(true);
  for (const node of root.children) {
    const parts = [];
    node.traverse(o => {
      if (!o.isMesh) return;
      const leaves = /Leaves|Flowers/.test(o.material.name);
      const geo = o.geometry.clone().applyMatrix4(new THREE.Matrix4().copy(node.matrixWorld).invert().multiply(o.matrixWorld));
      parts.push({ geo, leaves, src: o.material, mat: natureMat(o.material, leaves) });
    });
    const bb = new THREE.Box3();
    for (const p of parts) { p.geo.computeBoundingBox(); bb.union(p.geo.boundingBox); }
    const size = bb.getSize(new THREE.Vector3());
    NAT[node.name] = { parts, h: size.y, w: Math.max(size.x, size.z) };
    if (/pine|rock/.test(node.name)) NAT[node.name + '_snow'] = { ...NAT[node.name], parts: parts.map(p => { const snow = p.leaves ? 0.62 : /rock/.test(node.name) ? 0.45 : 0.15; return { ...p, snow, mat: natureMat(p.src, p.leaves, 1, snow) }; }) };
  }
}
const natItems = [];
const ZERO_M = new THREE.Matrix4().makeScale(0, 0, 0);
function natPlace(key, obj, targetH, jitter = 1) {
  const def = NAT[key], sc = targetH / def.h * jitter;
  obj.scale.setScalar(sc);
  const it = { key, obj, hidden: false, refs: [] };
  natItems.push(it);
  obj.userData.nat = it; obj.userData.h = def.h * sc; obj.userData.w = def.w * sc * 0.5;
  return it;
}
// 멀리 있는 나무용 간단한 모양: 잎은 덩어리 셋 중 하나만 남겨 키우고, 줄기와 바위는 가까운 점끼리 합친다
const LOW_GEO = new Map();
function lowGeo(geo, leaves) {
  if (LOW_GEO.has(geo)) return LOW_GEO.get(geo);
  const pos = geo.attributes.position, idx = geo.index.array, out = geo.clone(), keep = [];
  if (leaves) {
    const up = Int32Array.from({ length: pos.count }, (_, i) => i), find = i => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; };
    for (let i = 0; i < idx.length; i += 3) { up[find(idx[i + 1])] = find(idx[i]); up[find(idx[i + 2])] = find(idx[i]); }
    const mid = new Map(); let n = 0;
    for (let i = 0; i < pos.count; i++) { const r = find(i); let c = mid.get(r); if (!c) mid.set(r, (c = { x: 0, y: 0, z: 0, k: 0, on: n++ % 3 === 0 })); c.x += pos.getX(i); c.y += pos.getY(i); c.z += pos.getZ(i); c.k++; }
    const p = out.attributes.position, g = 1.55;
    for (let i = 0; i < pos.count; i++) { const c = mid.get(find(i)), k = c.k; p.setXYZ(i, c.x / k + (pos.getX(i) - c.x / k) * g, c.y / k + (pos.getY(i) - c.y / k) * g, c.z / k + (pos.getZ(i) - c.z / k) * g); }
    for (let i = 0; i < idx.length; i += 3) if (mid.get(find(idx[i])).on) keep.push(idx[i], idx[i + 1], idx[i + 2]);
  } else {
    geo.computeBoundingBox();
    const b = geo.boundingBox, cell = Math.max(b.max.x - b.min.x, b.max.y - b.min.y, b.max.z - b.min.z) / 16, first = new Map(), to = new Int32Array(pos.count);
    for (let i = 0; i < pos.count; i++) { const k = [pos.getX(i), pos.getY(i), pos.getZ(i)].map(v => Math.round(v / cell)).join(); if (!first.has(k)) first.set(k, i); to[i] = first.get(k); }
    for (let i = 0; i < idx.length; i += 3) { const [a, c, d] = [to[idx[i]], to[idx[i + 1]], to[idx[i + 2]]]; if (a !== c && c !== d && a !== d) keep.push(a, c, d); }
  }
  out.setIndex(keep); LOW_GEO.set(geo, out);
  return out;
}
const NEAR_R = COARSE ? 22 : 42, NEAR_MAX = COARSE ? 40 : 160; // 이 거리 안의 나무만 원래 모델로 그린다
const natNear = new Map(); // 종류 → { ims, items }
function natSync(it) {
  if (!it) return;
  it.obj.updateMatrix();
  const m = it.obj.visible && !it.hidden ? it.obj.matrix : ZERO_M;
  for (const [im, i] of it.refs) { im.setMatrixAt(i, it.slot >= 0 ? ZERO_M : m); im.instanceMatrix.needsUpdate = true; }
  if (it.slot >= 0) for (const im of natNear.get(it.key).ims) { im.setMatrixAt(it.slot, m); im.instanceMatrix.needsUpdate = true; }
}
function natBuild() {
  const CH = 40, groups = new Map();
  for (const it of natItems) {
    it.slot = -1;
    if (!natNear.has(it.key)) natNear.set(it.key, { items: [], ims: NAT[it.key].parts.map(p => {
      const im = new THREE.InstancedMesh(p.geo, p.mat, NEAR_MAX);
      im.castShadow = im.receiveShadow = true; im.frustumCulled = false; im.count = 0; scene.add(im);
      return im;
    }) });
    const k = `${it.key}|${Math.floor((it.obj.position.x + WORLD / 2) / CH)}|${Math.floor((it.obj.position.z + WORLD / 2) / CH)}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(it);
  }
  for (const list of groups.values()) {
    const def = NAT[list[0].key];
    def.parts.forEach((p, pi) => {
      const im = new THREE.InstancedMesh(lowGeo(p.geo, p.leaves), p.mat, list.length);
      im.castShadow = true; im.receiveShadow = true;
      list.forEach((it, i) => { it.refs[pi] = [im, i]; });
      scene.add(im);
    });
    list.forEach(natSync);
    for (const [im] of list[0].refs) im.computeBoundingSphere();
  }
}
// 플레이어가 움직이면 가까운 나무를 다시 고른다
const natAt = { x: 1e9, z: 1e9 };
function natLod(x, z) {
  if (Math.hypot(x - natAt.x, z - natAt.z) < 2.5) return;
  natAt.x = x; natAt.z = z;
  const near = new Map();
  for (const it of natItems) {
    it.d = Math.hypot(it.obj.position.x - x, it.obj.position.z - z);
    if (it.d < NEAR_R) { if (!near.has(it.key)) near.set(it.key, []); near.get(it.key).push(it); }
  }
  for (const [key, pool] of natNear) {
    const next = (near.get(key) || []).sort((a, b) => a.d - b.d).slice(0, NEAR_MAX), old = pool.items;
    for (const it of old) it.slot = -1;
    next.forEach((it, i) => { it.slot = i; });
    for (const it of old) if (it.slot < 0) natSync(it);
    next.forEach(natSync);
    pool.items = next;
    for (const im of pool.ims) im.count = next.length;
  }
}
// 카메라를 가리는 나무: 인스턴스를 숨기고 반투명 복제본으로 대신 그림
function natFadeObj(it, opacity) {
  const g = new THREE.Group();
  for (const p of NAT[it.key].parts) g.add(new THREE.Mesh(p.geo, natureMat(p.src, p.leaves, opacity, p.snow)));
  it.obj.updateMatrix();
  g.matrixAutoUpdate = false; g.matrix.copy(it.obj.matrix);
  return g;
}

const TREE_KINDS = {
  pine: [['tree_pine_a', 5.2, 0.4], ['tree_pine_c', 4.9, 0.35], ['tree_pine_b', 3.4, 0.25]],
  round: [['tree_round_a', 4.4, 0.74], ['tree_birch', 5.6, 0.13], ['tree_maple', 5.4, 0.13]],
};
function buildTree(kind) {
  const list = TREE_KINDS[kind.startsWith('pine') ? 'pine' : 'round'];
  let r = srand(), pickK = list[0];
  for (const k of list) { if (r < k[2]) { pickK = k; break; } r -= k[2]; }
  const g = new THREE.Group();
  natPlace(pickK[0] + (kind === 'pine_snow' ? '_snow' : ''), g, pickK[1], rand(0.85, 1.25));
  return g;
}
function buildRock(big, snow = '') {
  const g = new THREE.Group();
  natPlace(pick(['rock_a', 'rock_b', 'rock_c', 'rock_d']) + snow, g, big ? rand(1.5, 2.0) : rand(0.8, 1.1));
  return g;
}
// 서리 수정 (채집하면 재료)
const CRYSTAL_SHAPE = mergeParts([[0, 0, 0, 1], [0.42, 0.1, 0.55, -0.35], [-0.4, 0.05, 0.62, 0.4], [0.05, -0.42, 0.5, 0.2], [-0.1, 0.4, 0.45, -0.15]].map(([x, z, k, tilt]) => {
  const g = new THREE.CylinderGeometry(0.02, 0.26 * (0.6 + k * 0.4), 1.7 * k, 6).toNonIndexed(); g.rotateZ(k === 1 ? 0.06 : -Math.sign(x || tilt) * Math.abs(tilt)); g.computeVertexNormals();
  return [g, 0x8fe3ff, x, 0.8 * k, z];
}));
const CRYSTAL_MAT = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad, emissive: 0x2aa8e8, emissiveIntensity: 0.45 });
function buildFrostCrystal() {
  const g = new THREE.Group(), m = new THREE.Mesh(CRYSTAL_SHAPE, CRYSTAL_MAT);
  m.castShadow = true; g.add(m); g.scale.setScalar(rand(0.85, 1.2));
  return g;
}
const CAP = (r, l) => new THREE.CapsuleGeometry(r, l, 6, 12);
const SUN_MAT = CRYSTAL_MAT.clone(); if (SUN_MAT.color) SUN_MAT.color.set(0xffa53a); if (SUN_MAT.emissive) SUN_MAT.emissive.set(0xc85a10);
const SUN_SHAPE = CRYSTAL_SHAPE.clone(); SUN_SHAPE.deleteAttribute('color'); SUN_MAT.vertexColors = false;
function buildSunstone() {
  const g = new THREE.Group(), m = new THREE.Mesh(SUN_SHAPE, SUN_MAT);
  m.castShadow = true; g.add(m); g.scale.setScalar(rand(0.85, 1.2));
  return g;
}
const CACTUS = [0, 1].map(k => mergeParts([
  [CAP(0.3, 1.5), 0x4f9a4a, 0, 1.05, 0], [CAP(0.16, 0.4), 0x57a651, 0.52, 1.35, 0], [CAP(0.14, 0.3), 0x57a651, 0.36, 1.05, 0, 1.6, 0.6, 1],
  ...(k ? [[CAP(0.15, 0.35), 0x57a651, -0.5, 1.7, 0], [CAP(0.13, 0.3), 0x57a651, -0.34, 1.45, 0, 1.6, 0.6, 1]] : []),
  [S(0.14, 8, 6), 0xff7fae, 0, 2.12, 0], [S(0.09, 8, 6), 0xffd84a, 0, 2.22, 0],
]));
function buildCactus() {
  const g = new THREE.Group(), m = new THREE.Mesh(CACTUS[srand() < 0.5 ? 0 : 1], VC_MAT);
  m.castShadow = m.receiveShadow = true; g.add(m); g.scale.setScalar(0.8 + srand() * 0.6);
  return g;
}
const PALM = mergeParts([
  ...[0, 1, 2, 3, 4].map(i => [new THREE.CylinderGeometry(0.16 - i * 0.015, 0.2 - i * 0.015, 0.85, 7), i % 2 ? 0x9a6a3c : 0x8a5c32, i * i * 0.05, 0.4 + i * 0.8, 0]),
  ...Array.from({ length: 8 }, (_, i) => { const l = new THREE.ConeGeometry(0.34, 2.1, 4); l.scale(1, 1, 0.22); l.translate(0, 1.05, 0); l.rotateZ(-1.75 - (i % 2) * 0.3); l.rotateY(i * Math.PI / 4); return [l, i % 2 ? 0x4f9f3f : 0x5fb34a, 0.8, 4.1, 0]; }),
  ...[0, 2, 4].map(a => [S(0.15, 8, 6), 0x7a4f2c, 0.8 + Math.cos(a) * 0.22, 3.85, Math.sin(a) * 0.22]),
]);
function buildPalm() {
  const g = new THREE.Group(), m = new THREE.Mesh(PALM, VC_MAT);
  m.castShadow = true; g.add(m); g.scale.setScalar(0.85 + srand() * 0.4);
  return g;
}
function buildBush() {
  const g = new THREE.Group();
  natPlace('bush', g, 1.05);
  const berries = new THREE.Mesh(BERRY_SHAPE, VC_MAT);
  berries.scale.setScalar(1.25 / g.scale.x); berries.position.y = 0.05 / g.scale.x;
  g.add(berries);
  g.userData.berries = berries;
  return g;
}

// ---------- 풀 · 꽃 (인스턴싱, 바람 + 플레이어가 지나가면 눕는 풀) ----------
function grassMaterial(strength) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = U.uTime; sh.uniforms.uPlayer = U.uPlayer;
    sh.vertexShader = 'uniform float uTime; uniform vec3 uPlayer;\n' + sh.vertexShader.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        vec3 root = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      #else
        vec3 root = vec3(0.0);
      #endif
      float hh = position.y;
      float sway = sin(uTime * 2.0 + root.x * 0.45 + root.z * 0.35) * 0.6 + sin(uTime * 3.7 + root.x * 1.3 - root.z) * 0.25;
      mvPosition.x += sway * hh * ${strength.toFixed(3)};
      mvPosition.z += sway * hh * ${(strength * 0.6).toFixed(3)};
      vec2 dd = root.xz - uPlayer.xz; float dl = length(dd);
      float push = (1.0 - smoothstep(0.2, 1.6, dl)) * 0.7;
      mvPosition.xz += (dd / max(dl, 0.001)) * push * hh;
      mvPosition.y -= push * hh * 0.35;
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>',
      THREE.ShaderChunk.normal_fragment_begin.replace('normal *= faceDirection;', ''));
  };
  m.customProgramCacheKey = () => 'grass' + strength;
  return m;
}
// 풀과 꽃을 구역으로 나눠 화면 밖은 그리지 않는다
function chunked(geo, material, pts, place) {
  const groups = new Map();
  for (const p of pts) { const k = `${Math.floor(p[0] / 28)}|${Math.floor(p[2] / 28)}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(p); }
  for (const list of groups.values()) {
    const im = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach((p, i) => place(im, p, i));
    im.receiveShadow = true; im.computeBoundingSphere(); im.boundingSphere.radius += 1;
    scene.add(im); meadow.push(im);
  }
}
const meadow = []; // 서리 섬에 있을 때는 그리지 않는다
function scatter(count, ok) {
  const pts = [];
  for (let tries = 0; pts.length < count && tries < count * 6; tries++) {
    const x = (Math.random() - 0.5) * WORLD * 0.92, z = (Math.random() - 0.5) * WORLD * 0.92, h = heightAt(x, z);
    if (ok(x, z, h)) pts.push([x, h, z]);
  }
  return pts;
}
const grassOk = (x, z, h) => {
  if (h < 1.0 || h > 13) return false;
  const vr = Math.hypot(x, z);
  if (vr < 6.5 || Math.hypot(x - SHRINE.x, z - SHRINE.z) < 8) return false;
  if (vr < 20 && Math.abs(Math.abs(x) - Math.abs(z)) < 1.6) return false;
  const slope = Math.abs(heightAt(x + 0.8, z) - h) + Math.abs(heightAt(x, z + 0.8) - h);
  return slope < 1.0 && fbm(x * 0.05 + 3, z * 0.05) + Math.random() * 0.35 > 0.62;
};
{
  const pos = [], col = [], nor = [];
  for (let b = 0; b < 5; b++) {
    const a = b / 5 * Math.PI + Math.random() * 0.6, hgt = 0.4 + Math.random() * 0.4, w = 0.055;
    const ox = (Math.random() - 0.5) * 0.3, oz = (Math.random() - 0.5) * 0.3, lx = (Math.random() - 0.5) * 0.3, lz = (Math.random() - 0.5) * 0.3;
    const dx = Math.cos(a) * w, dz = Math.sin(a) * w;
    pos.push(ox - dx, 0, oz - dz, ox + dx, 0, oz + dz, ox + lx, hgt, oz + lz);
    col.push(0.1, 0.32, 0.05, 0.1, 0.32, 0.05, 0.32, 0.68, 0.1);
    for (let k = 0; k < 3; k++) nor.push(0, 1, 0);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  const pts = scatter(COARSE ? 5500 : 16000, grassOk);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(), tint = new THREE.Color();
  chunked(g, grassMaterial(0.12), pts, (grass, [x, y, z], i) => {
    const k = 0.8 + Math.random() * 0.7;
    m4.compose(v.set(x, y - 0.03, z), q.setFromEuler(e.set(0, Math.random() * 6.28, 0)), s.set(k, k * (0.8 + Math.random() * 0.5), k));
    grass.setMatrixAt(i, m4);
    const n = fbm(x * 0.04 + 9, z * 0.04);
    grass.setColorAt(i, tint.setRGB(0.8 + n * 0.4, 0.9 + n * 0.2, 0.8));
  });

  // 꽃
  const fg = mergeParts([[new THREE.CylinderGeometry(0.015, 0.015, 0.34, 4), 0x4f9e3f, 0, 0.17, 0],
    [S(0.075, 5, 3), 0xffffff, 0.06, 0.35, 0], [S(0.075, 5, 3), 0xffffff, -0.06, 0.35, 0], [S(0.075, 5, 3), 0xffffff, 0, 0.35, 0.06],
    [S(0.075, 5, 3), 0xffffff, 0, 0.35, -0.06], [S(0.05, 5, 3), 0xffe14d, 0, 0.38, 0]]);
  const fpts = scatter(COARSE ? 700 : 2200, (x, z, h) => grassOk(x, z, h) && fbm(x * 0.09 + 20, z * 0.09) > 0.55);
  const FC = [0xff8fb8, 0xffffff, 0xffd84a, 0xb49bff, 0xff6b6b, 0x8fd3ff].map(c => new THREE.Color(c));
  chunked(fg, grassMaterial(0.08), fpts, (flowers, [x, y, z], i) => {
    const k = 0.9 + Math.random() * 0.6;
    m4.compose(v.set(x, y, z), q.setFromEuler(e.set(0, Math.random() * 6.28, 0)), s.set(k, k, k));
    flowers.setMatrixAt(i, m4);
    flowers.setColorAt(i, FC[Math.floor(fbm(x * 0.07, z * 0.07 + 40) * 13) % FC.length]);
  });
}

// ---------- 구름 ----------
const clouds = [];
const CLOUD_MAT = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: toonGrad, emissive: 0x8899aa, emissiveIntensity: 0.25, fog: false });
for (let i = 0; i < (COARSE ? 10 : 20); i++) {
  const parts = [];
  const n = 4 + Math.floor(Math.random() * 4);
  for (let k = 0; k < n; k++) parts.push([S(rand(3, 5.5), 12, 8), 0xffffff, rand(-6, 6), rand(0, 2), rand(-3, 3), 1, 0.7, 1]);
  const c = new THREE.Mesh(mergeParts(parts), CLOUD_MAT);
  c.position.set(rand(-180, 180), rand(55, 80), rand(-180, 180));
  c.scale.setScalar(rand(0.8, 1.6));
  scene.add(c); clouds.push(c); c.userData.z = c.position.z;
}

// ---------- 반딧불이 (밤) ----------
const FIREFLY_N = 70;
const fireflyGeo = new THREE.BufferGeometry();
fireflyGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(FIREFLY_N * 3), 3));
const dotTex = (() => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 64;
  const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(cv);
})();
const fireflies = new THREE.Points(fireflyGeo, new THREE.PointsMaterial({ map: dotTex, color: 0xd9ff7a, size: 0.5, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
fireflies.frustumCulled = false;
const fireflyData = Array.from({ length: FIREFLY_N }, () => ({ ax: 0, az: 0, ph: Math.random() * 10, init: false }));
scene.add(fireflies);

// ---------- 눈 (서리 섬) ----------
const SNOW_N = COARSE ? 260 : 500, SNOW_R = 22;
const snowGeo = new THREE.BufferGeometry();
snowGeo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from({ length: SNOW_N * 3 }, () => Math.random()), 3));
const snowU = { uC: { value: new THREE.Vector3() }, uTime: U.uTime, uMap: { value: dotTex }, uPx: { value: 1 }, uCol: { value: new THREE.Vector4(1, 1, 1, 0.85) }, uWind: { value: new THREE.Vector3(1.2, 2, 0.5) } };
const snowfall = new THREE.Points(snowGeo, new THREE.ShaderMaterial({
  uniforms: snowU, transparent: true, depthWrite: false,
  vertexShader: `uniform vec3 uC, uWind; uniform float uTime, uPx;
    void main(){ float R = ${(SNOW_R * 2).toFixed(1)};
      vec3 p = position * R + vec3(uTime * uWind.x + sin(uTime + position.y * 20.0) * 0.6, -uTime * uWind.y * (1.0 + position.x * 0.75), uTime * uWind.z);
      p = mod(p - uC, R) - R * 0.5 + uC; // 언제나 플레이어 둘레에 내린다
      vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = uPx * (90.0 + position.z * 60.0) / -mv.z; }`,
  fragmentShader: 'uniform sampler2D uMap; uniform vec4 uCol; void main(){ gl_FragColor = vec4(uCol.rgb, texture2D(uMap, gl_PointCoord).a * uCol.a); }',
}));
snowfall.frustumCulled = false; snowfall.visible = false;
scene.add(snowfall);

// 캐릭터
// ---------- 주인공 겉모습 ----------
// KayKit 캐릭터들은 뼈대가 같아서 머리 · 몸 · 다리 · 투구 · 망토를 섞어 쓸 수 있다
const FACES = [['Knight', '금발'], ['Barbarian', '수염'], ['Mage', '검은 머리'], ['Rogue', '긴 머리'], ['Rogue_Hood', '두건']];
const ARMOR_LOOK = { // 갑옷 종류 → 몸, 방패, 투구
  가죽옷: { body: 'Barbarian', shield: 'shield_round' }, 사슬갑옷: { body: 'Knight', shield: 'shield_square' }, 판금갑옷: { body: 'Knight', shield: 'shield_badge', helm: true },
};
const CAPE_COLOR = [null, 0x2f62d8, 0xf0c020, 0xf06a14]; // 등급 (일반은 망토 없음)
{ // 여행복과 두건의 초록을 남색으로 물들인다
  let map = null;
  const parts = [];
  for (const n of ['Rogue', 'Rogue_Hood']) A.chars[n].scene.traverse(o => { if (o.isMesh) { parts.push(o); map = map || o.material.map; } });
  const cv = document.createElement('canvas'); cv.width = map.image.width; cv.height = map.image.height;
  const cx = cv.getContext('2d'); cx.drawImage(map.image, 0, 0);
  const img = cx.getImageData(0, 0, cv.width, cv.height), d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];
    if (g > r * 1.15 && g > b * 1.05) { d[i] = g * 0.28 + r * 0.2; d[i + 1] = g * 0.42; d[i + 2] = g * 0.8; }
  }
  cx.putImageData(img, 0, 0);
  const dyed = new THREE.CanvasTexture(cv);
  dyed.colorSpace = map.colorSpace; dyed.flipY = map.flipY; dyed.wrapS = map.wrapS; dyed.wrapT = map.wrapT;
  const m = parts[0].material.clone(); m.map = dyed;
  parts.forEach(o => { o.material = m; });
}
const capeMat = {};
function capeMaterial(src, color) {
  if (!capeMat[color]) { const m = src.clone(); m.map = null; m.color.setHex(color); capeMat[color] = toToon(m, true); }
  return capeMat[color];
}
function heroPart(char, re) {
  let m = null;
  A.chars[char].scene.traverse(o => { if (!m && o.isMesh && re.test(o.name)) m = o; });
  return m;
}
// 장비와 고른 얼굴에 맞춰 옷을 갈아입힌다 (뼈대와 동작은 그대로)
function dressHero(g, armor, look) {
  const ud = g.userData, a = (armor && ARMOR_LOOK[armor.base]) || {}, cape = armor ? CAPE_COLOR[armor.rarity] : null;
  const helm = !!a.helm && look.helm, key = [a.body, a.shield, cape, helm, look.head].join();
  if (ud.look === key) return;
  ud.look = key;
  for (const p of ud.parts) { p.parent.remove(p); p.skeleton?.dispose(); }
  ud.parts = [];
  const add = (char, re, material) => {
    const src = heroPart(char, re), par = ud.bones[src.parent.name] || ud.model, m = src.isSkinnedMesh ? new THREE.SkinnedMesh(src.geometry) : new THREE.Mesh(src.geometry);
    m.material = material || toToon(src.material, true);
    m.position.copy(src.position); m.quaternion.copy(src.quaternion); m.scale.copy(src.scale);
    m.castShadow = true; m.frustumCulled = false; m.userData.noHull = true;
    par.add(m);
    if (src.isSkinnedMesh) m.bind(new THREE.Skeleton(src.skeleton.bones.map(b => ud.bones[b.name]), src.skeleton.boneInverses), src.bindMatrix);
    modelOutline(m, 0.03);
    ud.parts.push(m);
  };
  const body = a.body || 'Rogue';
  add(helm ? 'Knight' : FACES[look.head][0], /_Head/); // 투구 밖으로 머리카락이나 두건이 나오지 않게
  for (const re of [/_Body$/, /_ArmLeft$/, /_ArmRight$/, /_LegLeft$/, /_LegRight$/]) add(body, re);
  if (helm) add('Knight', /_Helmet$/);
  if (cape) add('Knight', /_Cape$/, capeMaterial(heroPart('Knight', /_Cape$/).material, cape));
  if (ud.shield) ud.handL.remove(ud.shield);
  ud.shield = a.shield ? attach(ud.handL, a.shield) : null;
}
function buildHero() {
  const model = SkeletonUtils.clone(A.chars.Knight.scene), bones = {}, old = [];
  model.scale.setScalar(0.8);
  model.traverse(o => { if (o.isMesh) old.push(o); else if (o.name) bones[o.name] = o; });
  old.forEach(o => o.parent.remove(o));
  const g = new THREE.Group(); g.add(model);
  g.userData = { model, bones, parts: [], shield: null, handR: bones.handslotr, handL: bones.handslotl, weaponHolder: bones.handslotr, anim: makeAnimator(model) };
  return g;
}
function buildPlayer() {
  const g = buildHero(), ud = g.userData;
  dressHero(g, null, { head: 0, helm: true });
  const glider = new THREE.Group(); glider.position.y = 2.45; glider.visible = false; g.add(glider);
  const sail = mesh(new THREE.ConeGeometry(1.8, 0.5, 4, 1, true), mat(0xf2c14e, { side: THREE.DoubleSide }), 0, 0, 0, glider);
  sail.rotation.y = Math.PI / 4; sail.scale.set(1, 1, 0.6);
  for (const sx of [1, -1]) { const r = mesh(new THREE.CylinderGeometry(0.02, 0.02, 1.2, 4), mat(0x6b4423), 0.35 * sx, -0.55, 0, glider); r.rotation.z = 0.5 * sx; }
  ud.glider = glider;
  return g;
}
const WEAPON_MODEL = { 검: 'sword_1handed', 단검: 'dagger', 도끼: 'axe_1handed', 대검: 'sword_2handed', 망치: 'sword_2handed' };
const isTwoHanded = w => w && (w.base === '대검' || w.base === '망치');
function buildItemMesh(w) { // 바닥에 떨어진 장비
  if (slotOf(w) === 'weapon') return buildWeaponMesh(w);
  const g = new THREE.Group(), col = RARITY[w.rarity].hex, m = c => mat(c, w.rarity ? { emissive: new THREE.Color(col).multiplyScalar(0.25).getHex() } : {});
  if (w.slot === 'ring') {
    mesh(new THREE.TorusGeometry(0.2, 0.055, 8, 20), m([0xc77b45, 0xd5dce6, 0xf0c040, 0xff9a3c][w.rarity]), 0, 0, 0, g);
    mesh(new THREE.OctahedronGeometry(0.11), mat(col, { emissive: new THREE.Color(col).multiplyScalar(0.5).getHex() }), 0, 0.27, 0, g);
  } else {
    const c = { 가죽옷: 0x9a6238, 사슬갑옷: 0x8d99a8, 판금갑옷: 0xc3ccd8 }[w.base];
    mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.5, 10), m(c), 0, 0, 0, g).scale.z = 0.7;
    for (const x of [-0.3, 0.3]) mesh(new THREE.SphereGeometry(0.14, 10, 8), m(c), x, 0.2, 0, g);
    mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.08, 10), mat(0x5a3a22), 0, -0.2, 0, g).scale.z = 0.75;
  }
  if (!COARSE) outline(g, 0.02);
  return g;
}
function buildWeaponMesh(w) {
  const col = RARITY[w.rarity].hex;
  return propModel(WEAPON_MODEL[w.base] || 'sword_1handed', { ol: 0.02, emissive: w.rarity >= 1 ? col : 0, ei: [0, 0.35, 0.5, 0.8][w.rarity] });
}

// 몬스터
function buildSlime(color) {
  const g = new THREE.Group();
  const b = mesh(S(0.6, 24, 18), mat(color, { transparent: true, opacity: 0.9, emissive: color, emissiveIntensity: 0.15 }), 0, 0.5, 0, g);
  b.scale.set(1, 0.8, 1);
  const core = mesh(S(0.28, 12, 10), mat(new THREE.Color(color).multiplyScalar(0.7).getHex()), 0, -0.05, 0, b);
  core.castShadow = false;
  mesh(S(0.13, 10, 8), mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.8 }), 0.22, 0.38, 0.32, b).scale.set(1, 0.6, 0.5); // 광택
  for (const sx of [1, -1]) {
    mesh(S(0.11, 12, 10), mat(0xffffff), 0.2 * sx, 0.12, 0.5, b).scale.set(1, 1.2, 0.5);
    mesh(S(0.065, 10, 8), mat(0x2a2233), 0.2 * sx, 0.1, 0.55, b).scale.set(1, 1.2, 0.5);
  }
  g.userData.squash = b;
  return g;
}
function buildSkeleton(elite) {
  const v = elite ? 'Skeleton_Warrior' : pick(['Skeleton_Minion', 'Skeleton_Minion', 'Skeleton_Rogue', 'Skeleton_Warrior']);
  const g = makeChar(v, { scale: 0.78, ol: !COARSE });
  const ud = g.userData;
  attach(ud.handR, v === 'Skeleton_Warrior' ? 'skel_axe' : 'skel_blade');
  if (v === 'Skeleton_Warrior' || v === 'Skeleton_Minion') attach(ud.handL, 'skel_shield');
  ud.anim.once('Spawn_Ground_Skeletons', 1.3, 0.01);
  return g;
}
function buildGolem(stone = 0x6f7480, top = 0x4f8a3a, light = 0x66e0ff) {
  const g = new THREE.Group();
  const s = mat(stone), moss = mat(top), glow = mat(light, { emissive: light, emissiveIntensity: 1 });
  mesh(new THREE.DodecahedronGeometry(1.2, 0), s, 0, 2.2, 0, g).scale.set(1.3, 1, 1);
  mesh(new THREE.DodecahedronGeometry(0.6, 0), s, 0, 3.6, 0.2, g);
  mesh(new THREE.BoxGeometry(0.5, 0.2, 0.1), glow, 0, 3.65, 0.72, g);
  mesh(new THREE.BoxGeometry(1.6, 0.4, 1.2), moss, 0, 3.05, -0.1, g);
  const aL = mesh(new THREE.DodecahedronGeometry(0.55, 0), s, 1.7, 2.0, 0, g); aL.scale.set(0.8, 1.6, 0.8);
  const aR = mesh(new THREE.DodecahedronGeometry(0.55, 0), s, -1.7, 2.0, 0, g); aR.scale.set(0.8, 1.6, 0.8);
  const lL = mesh(new THREE.BoxGeometry(0.6, 1.1, 0.6), s, 0.6, 0.55, 0, g);
  const lR = mesh(new THREE.BoxGeometry(0.6, 1.1, 0.6), s, -0.6, 0.55, 0, g);
  g.userData.legs = [lL, lR]; g.userData.arms = [aL, aR];
  return g;
}

function buildFrostSlime(elite) {
  const g = buildSlime(elite ? 0xb05aff : 0x9fdcff);
  const ice = mat(0xd8f4ff, { emissive: 0x4fb8e8, emissiveIntensity: 0.35 });
  for (const [x, y, z, k, r] of [[0, 0.62, -0.05, 1, 0], [0.24, 0.5, -0.1, 0.7, -0.5], [-0.24, 0.5, -0.1, 0.7, 0.5]]) mesh(new THREE.ConeGeometry(0.13 * k, 0.55 * k, 5), ice, x, y, z, g.userData.squash).rotation.z = r;
  return g;
}
function buildWolf(elite) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const fur = mat(elite ? 0x8a6fc0 : 0xdfe8f2), back = mat(elite ? 0x5d4a90 : 0x8fa3bb), dark = mat(0x2a2f3d), eye = mat(0x58d0ff, { emissive: 0x58d0ff, emissiveIntensity: 1 });
  const lie = (m, x = 1, z = 1) => { m.rotation.x = Math.PI / 2; m.scale.set(x, 1, z); return m; };
  lie(mesh(CAP(0.33, 0.75), fur, 0, 0.78, -0.1, body));
  lie(mesh(CAP(0.29, 0.7), back, 0, 0.92, -0.12, body));
  mesh(S(0.4, 12, 10), fur, 0, 0.86, 0.4, body);
  const head = new THREE.Group(); head.position.set(0, 1.16, 0.72); body.add(head);
  mesh(S(0.29, 12, 10), fur, 0, 0, 0, head); mesh(S(0.25, 12, 10), back, 0, 0.08, -0.06, head);
  lie(mesh(CAP(0.115, 0.2), fur, 0, -0.07, 0.3, head)); mesh(S(0.06, 8, 6), dark, 0, -0.03, 0.5, head);
  for (const x of [1, -1]) {
    mesh(new THREE.ConeGeometry(0.1, 0.28, 5), back, 0.16 * x, 0.32, -0.04, head);
    mesh(S(0.045, 8, 6), eye, 0.12 * x, 0.06, 0.25, head);
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.95, -0.72); body.add(tail);
  const t = mesh(CAP(0.12, 0.42), back, 0, 0.12, -0.26, tail); t.rotation.x = -1.0;
  const paws = [];
  for (const [x, z] of [[0.2, 0.38], [-0.2, 0.38], [0.2, -0.5], [-0.2, -0.5]]) {
    const l = new THREE.Group(); l.position.set(x, 0.62, z); body.add(l);
    mesh(CAP(0.085, 0.4), fur, 0, -0.28, 0, l); paws.push(l);
  }
  Object.assign(g.userData, { paws, tail, body, head });
  return g;
}
function buildCactling(elite) {
  const g = buildSlime(elite ? 0xb05aff : 0x5fb850), sq = g.userData.squash, th = mat(0xfff0c8);
  for (let i = 0; i < 9; i++) { const a = i * 2.4, y = 0.35 + (i % 3) * 0.22, r = 0.52 - (i % 3) * 0.08; const t = mesh(new THREE.ConeGeometry(0.035, 0.24, 4), th, Math.cos(a) * r, y, Math.sin(a) * r - 0.05, sq); t.rotation.set(Math.sin(a) * 1.4, 0, -Math.cos(a) * 1.4); }
  mesh(S(0.12, 8, 6), mat(0xff7fae), 0, 1.0, 0, sq);
  return g;
}
function buildScorpion(elite) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const shell = mat(elite ? 0x8a4fd0 : 0xc2452d), dark = mat(elite ? 0x553090 : 0x8a2c20), eye = mat(0xffe08a, { emissive: 0xffc04a, emissiveIntensity: 1 });
  mesh(S(0.5, 12, 9), shell, 0, 0.5, 0, body).scale.set(0.95, 0.55, 1.25);
  mesh(S(0.4, 12, 9), dark, 0, 0.56, -0.45, body).scale.set(0.9, 0.55, 1);
  const head = new THREE.Group(); head.position.set(0, 0.5, 0.6); body.add(head);
  mesh(S(0.26, 10, 8), shell, 0, 0, 0, head).scale.y = 0.75;
  for (const x of [1, -1]) {
    mesh(S(0.05, 8, 6), eye, 0.11 * x, 0.12, 0.17, head);
    const arm = mesh(CAP(0.09, 0.4), dark, 0.42 * x, 0, 0.18, head); arm.rotation.set(1.2, 0, 0.7 * x);
    mesh(S(0.2, 10, 8), shell, 0.55 * x, 0.02, 0.52, head).scale.set(0.8, 0.7, 1.2);
    for (const k of [1, -1]) { const c = mesh(new THREE.ConeGeometry(0.07, 0.34, 5), dark, 0.55 * x + 0.08 * k, 0.02, 0.8, head); c.rotation.x = Math.PI / 2; }
  }
  const tail = new THREE.Group(); tail.position.set(0, 0.6, -0.8); body.add(tail);
  [[0, 0, 0.2], [0.2, -0.24, 0.18], [0.52, -0.32, 0.16], [0.84, -0.2, 0.14], [1.04, 0.06, 0.13]].forEach(([y, z, r], i) => mesh(S(r, 9, 7), i % 2 ? dark : shell, 0, y, z, tail));
  const st = mesh(new THREE.ConeGeometry(0.09, 0.4, 6), eye, 0, 1.02, 0.34, tail); st.rotation.x = 1.9;
  const paws = [];
  for (const z of [0.3, -0.15]) for (const x of [1, -1]) {
    const l = new THREE.Group(); l.position.set(0.4 * x, 0.5, z); body.add(l); paws.push(l);
    for (const dz of [0, -0.22]) { const a = mesh(CAP(0.05, 0.42), dark, 0.22 * x, -0.12, dz, l); a.rotation.z = 0.95 * x; }
  }
  Object.assign(g.userData, { paws, tail, body, head });
  return g;
}
function buildMummy(elite) {
  const g = makeChar('Skeleton_Warrior', { scale: 0.86, ol: !COARSE, tint: elite ? 0xb58af0 : 0xffd79a }), ud = g.userData;
  attach(ud.handR, 'skel_axe'); attach(ud.handL, 'skel_shield'); ud.anim.once('Spawn_Ground_Skeletons', 1.3, 0.01);
  return g;
}
function buildWorm() { // 모래에서 솟은 지네: 몸통 고리와 집게 입
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const a = mat(0xd08a45), b = mat(0x9a5530), bone = mat(0xfff0cf), glow = mat(0xff8a2a, { emissive: 0xff6a10, emissiveIntensity: 1 }), segs = [];
  for (let i = 0; i < 8; i++) {
    const t = i / 7, r = 1.15 - t * 0.3, m = new THREE.Group(); m.position.set(0, 0.2 + i * 0.62, Math.sin(t * 2.6) * -0.7 + t * t * 1.5); body.add(m); segs.push(m);
    mesh(S(r, 14, 10), i % 2 ? b : a, 0, 0, 0, m).scale.y = 0.62;
    for (const x of [1, -1]) { const c = mesh(new THREE.ConeGeometry(0.16, 0.8, 5), bone, x * (r + 0.15), 0, 0, m); c.rotation.z = -1.9 * x; }
  }
  const head = new THREE.Group(); head.position.set(0, 5.05, 1.15); body.add(head);
  mesh(S(0.95, 16, 12), a, 0, 0, 0, head).scale.set(1.05, 0.85, 1.1);
  mesh(S(0.55, 12, 9), glow, 0, -0.1, 0.62, head).scale.z = 0.7;
  for (let i = 0; i < 6; i++) { const q = i / 6 * 6.283, c = mesh(new THREE.ConeGeometry(0.14, 0.75, 5), bone, Math.cos(q) * 0.6, -0.1 + Math.sin(q) * 0.55, 1.0, head); c.rotation.set(1.57 + Math.sin(q) * 0.45, 0, Math.cos(q) * 0.45); }
  for (const x of [1, -1]) { mesh(S(0.16, 8, 6), glow, 0.55 * x, 0.5, 0.55, head); const h = mesh(new THREE.ConeGeometry(0.2, 1.2, 6), b, 0.6 * x, 0.85, -0.2, head); h.rotation.set(-0.5, 0, -0.5 * x); }
  Object.assign(g.userData, { worm: segs, head, body });
  return g;
}
function buildShaman(elite, robeC = 0x3f6fb5, orbC = 0x9fe8ff, orbE = 0x3fc0ff) {
  const g = makeChar('Skeleton_Minion', { scale: 0.78, ol: !COARSE }), ud = g.userData;
  attach(ud.handR, 'staff');
  const robe = mat(robeC, { side: THREE.DoubleSide });
  const hood = mesh(new THREE.ConeGeometry(0.72, 1.0, 10), robe, 0, 1.08, 0, ud.model.getObjectByName('head') || ud.model); hood.userData.noHull = true;
  const orb = mesh(new THREE.OctahedronGeometry(0.2), mat(orbC, { emissive: orbE, emissiveIntensity: 1 }), 0, 2.45, 0, g); orb.userData.noHull = true;
  ud.orb = orb; ud.anim.once('Spawn_Ground_Skeletons', 1.3, 0.01);
  return g;
}
function buildGiant() {
  const g = buildGolem(0x86aede, 0xf4f9ff, 0xff5a4a), ice = mat(0xc9f1ff, { emissive: 0x3fa8e0, emissiveIntensity: 0.4 });
  for (const x of [1, -1]) {
    mesh(new THREE.ConeGeometry(0.2, 1.1, 6), ice, 0.45 * x, 4.3, 0.1, g).rotation.z = -0.5 * x;
    for (const [y, k] of [[3.4, 1], [3.1, 0.7]]) mesh(new THREE.ConeGeometry(0.26 * k, 1.1 * k, 6), ice, (1.5 + (1 - k)) * x, y, -0.1, g).rotation.z = -0.6 * x;
  }
  g.scale.setScalar(1.3);
  return g;
}
function buildBoat() {
  const g = new THREE.Group(), wood = mat(0x9a6238), dark = mat(0x6b4423);
  const hull = mesh(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0x9a6238, { side: THREE.DoubleSide }), 0, 0.55, 0, g); hull.scale.set(0.95, 0.85, 2.1);
  const rim = mesh(new THREE.TorusGeometry(1, 0.07, 6, 28), dark, 0, 0.55, 0, g); rim.rotation.x = Math.PI / 2; rim.scale.set(0.95, 2.1, 1);
  mesh(new THREE.BoxGeometry(1.7, 0.08, 0.4), wood, 0, 0.45, -0.7, g); mesh(new THREE.BoxGeometry(1.7, 0.08, 0.4), wood, 0, 0.45, 0.8, g);
  mesh(new THREE.CylinderGeometry(0.06, 0.08, 3.2, 6), dark, 0, 1.9, 0.1, g);
  const sail = mesh(new THREE.PlaneGeometry(1.7, 1.9, 4, 1), mat(0xf6ead2, { side: THREE.DoubleSide }), 0, 2.4, 0.2, g);
  const p = sail.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.35 * (1 - (p.getX(i) / 0.85) ** 2)); sail.geometry.computeVertexNormals();
  return g;
}
function buildStorage() {
  const g = new THREE.Group();
  g.add(propModel('chest', { scale: 0.85, ol: 0.03 }));
  const c = propModel('crate', { scale: 3.4, ol: COARSE ? 0 : 0.01 }); c.position.set(1.0, 0, -0.35); c.rotation.y = 0.4; g.add(c);
  return g;
}

// 주민
function buildMoko() { return makeChar('Barbarian', { scale: 0.78 }); }
function buildPio() {
  const g = makeChar('Mage', { scale: 0.74 });
  attach(g.userData.handR, 'staff');
  return g;
}

// 건축물
function buildHut(kind = 'home_B') {
  const g = new THREE.Group();
  g.add(propModel(kind, { scale: 4.6, ol: COARSE ? 0 : 0.008 }));
  return g;
}
function buildCampfire() {
  const g = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    mesh(GEO.rock, mat(0x8a8f99), Math.cos(a) * 0.7, 0.1, Math.sin(a) * 0.7, g).scale.setScalar(0.22);
  }
  const l1 = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 6), mat(0x6b4423), 0, 0.15, 0, g); l1.rotation.z = Math.PI / 2;
  const l2 = mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.1, 6), mat(0x6b4423), 0, 0.2, 0, g); l2.rotation.set(0, Math.PI / 2, Math.PI / 2);
  const flame = mesh(new THREE.ConeGeometry(0.35, 0.9, 6), new THREE.MeshBasicMaterial({ color: 0xffa531 }), 0, 0.65, 0, g);
  const flame2 = mesh(new THREE.ConeGeometry(0.2, 0.6, 6), new THREE.MeshBasicMaterial({ color: 0xfff1a0 }), 0, 0.55, 0, g);
  flame.castShadow = flame2.castShadow = false;
  g.userData.flames = [flame, flame2];
  return g;
}
function buildFence() {
  const g = new THREE.Group();
  const w = mat(0xb5874f);
  mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), w, -0.9, 0.5, 0, g);
  mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), w, 0.9, 0.5, 0, g);
  mesh(new THREE.BoxGeometry(2.0, 0.14, 0.08), w, 0, 0.7, 0, g);
  mesh(new THREE.BoxGeometry(2.0, 0.14, 0.08), w, 0, 0.35, 0, g);
  return g;
}
function buildFlower() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.3, 0.22, 0.4, 8), mat(0xc0683a), 0, 0.2, 0, g);
  const cols = [0xff7aa8, 0xffd84a, 0xffffff, 0xa06bff, 0xff5a5a];
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.4, 4), mat(0x3f8f3e), Math.cos(a) * 0.12, 0.55, Math.sin(a) * 0.12, g);
    mesh(S(0.11, 10, 8), mat(pick(cols)), Math.cos(a) * 0.12, 0.78, Math.sin(a) * 0.12, g);
  }
  return g;
}
function buildLantern() {
  const g = new THREE.Group();
  mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.8, 6), mat(0x3a3a3a), 0, 0.9, 0, g);
  const lamp = mesh(new THREE.BoxGeometry(0.4, 0.45, 0.4), new THREE.MeshBasicMaterial({ color: 0xffe08a }), 0, 1.95, 0, g);
  lamp.castShadow = false;
  mesh(new THREE.ConeGeometry(0.35, 0.25, 4), mat(0x3a3a3a), 0, 2.3, 0, g).rotation.y = Math.PI / 4;
  g.userData.lamp = lamp;
  return g;
}
function buildChest(golden) {
  const g = new THREE.Group();
  const m = propModel(golden ? 'chest_gold' : 'chest', { scale: 0.62, ol: 0.03 });
  g.add(m);
  g.userData.lid = m.getObjectByName(golden ? 'chest_gold_lid' : 'chest_lid');
  return g;
}

function buildField() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(2.1, 0.22, 2.1), mat(0x7a4f2c), 0, 0.02, 0));
  for (const z of [-0.6, 0, 0.6]) g.add(mesh(new THREE.BoxGeometry(1.8, 0.16, 0.34), mat(0x5b3a20), 0, 0.14, z));
  return g;
}
const CROPS = {
  carrot: { name: '당근', seed: 'seedc', time: 180e3, n: [2, 3], leaf: 0x4fae3a, fruit: 0xff8a2a, r: 0.13 },
  pumpkin: { name: '호박', seed: 'seedp', time: 480e3, n: [2, 3], leaf: 0x3d8f3a, fruit: 0xf07a1c, r: 0.26 },
};
function buildCrop(id) {
  const g = new THREE.Group(), c = CROPS[id];
  for (const x of [-0.6, 0, 0.6]) for (const z of [-0.6, 0, 0.6]) {
    if (id === 'pumpkin' && (x + z) % 1.2) continue;
    const p = new THREE.Group(); p.position.set(x, 0.2, z); p.rotation.y = x * 7 + z * 3;
    for (let i = 0; i < 4; i++) { const l = mesh(new THREE.ConeGeometry(0.07, 0.5, 4), mat(c.leaf), Math.cos(i * 1.57) * 0.08, 0.24, Math.sin(i * 1.57) * 0.08); l.rotation.set(Math.sin(i * 1.57) * 0.5, 0, -Math.cos(i * 1.57) * 0.5); p.add(l); }
    const f = mesh(new THREE.SphereGeometry(c.r, 10, 7), mat(c.fruit), 0, c.r * 0.6, id === 'pumpkin' ? 0.24 : 0); f.scale.y = 0.8; f.name = 'fruit'; p.add(f);
    g.add(p);
  }
  return g;
}
const BUILD_DEFS = {
  field: { name: '텃밭', build: buildField, r: 1.3, walk: true },
  campfire: { name: '모닥불', build: buildCampfire, r: 0.9 },
  fence: { name: '나무 울타리', build: buildFence, r: 0.5 },
  flower: { name: '꽃 화분', build: buildFlower, r: 0.4 },
  lantern: { name: '가로등', build: buildLantern, r: 0.3 },
  storage: { name: '보관함', build: buildStorage, r: 0.9 },
  hut: { name: '작은 오두막', build: () => buildHut('home_B'), r: 2.3 },
};

// ============================================================
// 아이템 / 루트 시스템
// ============================================================
const RARITY = [
  { name: '일반', css: '#e6e6e6', hex: 0xe6e6e6, mult: 1.0, w: 62 },
  { name: '마법', css: '#5a8cff', hex: 0x5a8cff, mult: 1.35, w: 27 },
  { name: '희귀', css: '#ffd84a', hex: 0xffd84a, mult: 1.8, w: 9 },
  { name: '전설', css: '#ff8a1f', hex: 0xff8a1f, mult: 2.6, w: 2 },
];
const BASES = [
  { base: '검', dmg: 10, spd: 1.0, gather: 1 },
  { base: '도끼', dmg: 11, spd: 0.85, gather: 3 },
  { base: '대검', dmg: 16, spd: 0.68, gather: 2 },
  { base: '단검', dmg: 7, spd: 1.5, gather: 1 },
];
const MATERIALS = ['나무', '강철', '미스릴', '태고의'];
const AFFIXES = [
  { pre: '흡혈의', apply: w => { w.ls += randi(4, 9); } },
  { pre: '날렵한', apply: w => { w.spd = +(w.spd * 1.22).toFixed(2); } },
  { pre: '나무꾼의', apply: w => { w.gather += 2; } },
  { pre: '잔혹한', apply: w => { w.dmg = Math.round(w.dmg * 1.25); } },
  { pre: '수호자의', apply: w => { w.hp += randi(20, 40); } },
  { pre: '불꽃의', apply: w => { w.fire += randi(3, 8); } },
  { pre: '서리의', apply: w => { w.frost += randi(2, 3); } }, // 맞은 적이 느려지는 시간(초)
];
function rollRarity(luck = 0) {
  let total = 0;
  const ws = RARITY.map((r, i) => (total += r.w * (i > 0 ? 1 + luck : 1)));
  const x = Math.random() * total;
  return ws.findIndex(v => x < v);
}
function makeWeapon(level, rarity = rollRarity(), baseName) {
  const b = baseName ? BASES.find(x => x.base === baseName) : pick(BASES);
  const scale = RARITY[rarity].mult * (1 + (level - 1) * 0.1);
  const w = { id: Math.random().toString(36).slice(2, 9), base: b.base, rarity, dmg: Math.round(b.dmg * scale * rand(0.9, 1.1)),
    spd: b.spd, gather: b.gather, ls: 0, hp: 0, fire: 0, frost: 0, lvl: level };
  const affs = [...AFFIXES].sort(() => Math.random() - 0.5).slice(0, rarity);
  affs.forEach(a => a.apply(w));
  w.name = `${affs[0] ? affs[0].pre + ' ' : ''}${MATERIALS[rarity]} ${b.base}`;
  return w;
}
// 갑옷 · 반지 (w.slot 이 없으면 무기)
const ARMORS = [
  { base: '가죽옷', def: 5, ms: 6 }, { base: '사슬갑옷', def: 8, ms: 0 }, { base: '판금갑옷', def: 12, ms: -8 },
];
const RINGS = [{ base: '반지', crit: 4 }, { base: '인장', dmg: 3 }, { base: '부적', hp: 18 }];
const GRADE = { armor: ['낡은', '튼튼한', '정교한', '태고의'], ring: ['구리', '은', '금', '태고의'] };
const GEAR_AFFIXES = {
  armor: [
    { pre: '단단한', apply: w => { w.def = Math.round(w.def * 1.3) + 1; } },
    { pre: '수호자의', apply: (w, k) => { w.hp += Math.round(randi(15, 30) * k); } },
    { pre: '바람의', apply: w => { w.ms += randi(4, 8); } },
    { pre: '흡혈의', apply: w => { w.ls += randi(2, 4); } },
  ],
  ring: [
    { pre: '날카로운', apply: w => { w.crit += randi(4, 8); } },
    { pre: '힘센', apply: (w, k) => { w.dmg += Math.round(randi(2, 5) * k); } },
    { pre: '생명의', apply: (w, k) => { w.hp += Math.round(randi(12, 25) * k); } },
    { pre: '흡혈의', apply: w => { w.ls += randi(2, 5); } },
    { pre: '바람의', apply: w => { w.ms += randi(3, 7); } },
  ],
};
const slotOf = w => w.slot || 'weapon';
function makeWearable(slot, level, rarity = rollRarity(), baseName) {
  const list = slot === 'armor' ? ARMORS : RINGS, b = baseName ? list.find(x => x.base === baseName) : pick(list);
  const k = 1 + (level - 1) * 0.1, scale = RARITY[rarity].mult * k * rand(0.9, 1.1);
  const w = { id: Math.random().toString(36).slice(2, 9), slot, base: b.base, rarity, lvl: level, dmg: Math.round((b.dmg || 0) * scale), hp: Math.round((b.hp || 0) * scale),
    def: Math.round((b.def || 0) * scale), crit: Math.round((b.crit || 0) * RARITY[rarity].mult), ms: b.ms || 0, ls: 0, fire: 0 };
  const affs = [...GEAR_AFFIXES[slot]].sort(() => Math.random() - 0.5).slice(0, rarity);
  affs.forEach(a => a.apply(w, k));
  w.name = `${affs[0] ? affs[0].pre + ' ' : ''}${GRADE[slot][rarity]} ${b.base}`;
  return w;
}
// 몬스터와 상자에서 나오는 장비: 무기 55% · 갑옷 28% · 반지 17%
function makeGear(level, rarity) {
  const x = Math.random();
  return x < 0.55 ? makeWeapon(level, rarity) : makeWearable(x < 0.83 ? 'armor' : 'ring', level, rarity);
}
function weaponDesc(w) {
  const p = [`공격력 ${w.dmg}`, `속도 ${w.spd}`];
  if (w.fire) p.push(`화염 +${w.fire}`);
  if (w.ls) p.push(`흡혈 ${w.ls}%`);
  if (w.hp) p.push(`체력 +${w.hp}`);
  if (w.gather > 1) p.push(`채집 x${w.gather}`);
  return p.join(' · ');
}

// ============================================================
// 게임 상태
// ============================================================
const state = {
  level: 1, xp: 0, gold: 0, hp: 100,
  res: { wood: 0, stone: 0, berry: 0, potion: 1, fiber: 0, hide: 0, bone: 0, ore: 0, frost: 0, sun: 0,
    fish: 0, goldfish: 0, seedc: 0, seedp: 0, carrot: 0, pumpkin: 0, grill: 0, soup: 0, pie: 0, feast: 0 },
  meal: null, town: {}, job: null, jobs: 0, // 먹은 요리, 지은 마을 건물, 하고 있는 의뢰, 끝낸 의뢰 수
  items: [], store: [], equipped: null, armor: null, ring: null, bagLv: 0,
  ranks: { spin: 1 }, skills: ['spin', null], // 배운 단계, 버튼에 올린 기술
  look: { head: 0, helm: true }, // 얼굴 번호, 투구 보이기
  quest: 0, questActive: false, questBase: 0,
  kills: { slime: 0, skeleton: 0, golem: 0, frostslime: 0, wolf: 0, shaman: 0, giant: 0, cactling: 0, scorpion: 0, mummy: 0, sunmage: 0, worm: 0 }, frostSeen: false, sandSeen: false,
  structures: [], glider: false, shrineDone: false, shrineChestOpened: false,
  openedChests: [], time: 0.28, spawn: { x: 0, z: 4 },
};
const xpNeed = () => Math.round(60 * Math.pow(state.level, 1.45));
// 레벨마다 1점. 기술을 배우거나 능력을 키운다
const SKILLS = {
  spin: { icon: '🌀', name: '회오리 베기', lv: 1, cd: 6, desc: r => `둘레의 적에게 공격력 ${Math.round((1.4 + r * 0.2) * 100)}% 피해` },
  bolt: { icon: '⚡', name: '번개 사슬', lv: 3, cd: 8, desc: r => `가까운 적 ${2 + r}마리에게 번지며 ${Math.round((1.2 + r * 0.2) * 100)}% 피해` },
  leap: { icon: '💥', name: '도약 강타', lv: 5, cd: 9, desc: r => `적에게 뛰어들어 ${Math.round((1.8 + r * 0.25) * 100)}% 피해를 주고 기절시킨다` },
  ward: { icon: '🛡️', name: '수호막', lv: 7, cd: 18, desc: r => `체력 ${10 + r * 4}%를 회복하고 5초 동안 피해를 절반으로 줄인다` },
  nova: { icon: '❄️', name: '서리 폭발', lv: 9, cd: 12, desc: r => `넓게 ${Math.round((1 + r * 0.15) * 100)}% 피해를 주고 4초 동안 느리게 한다` },
};
const PASSIVES = {
  power: { icon: '💪', name: '힘', desc: r => `공격력 +${r * 3}%` },
  vital: { icon: '❤️', name: '맷집', desc: r => `최대 체력 +${r * 4}%` },
  swift: { icon: '👟', name: '날쌤', desc: r => `치명타와 이동 속도 +${r}%` },
  focus: { icon: '🧠', name: '집중', desc: r => `기술 재사용 시간 -${r * 3}%` },
};
const SKILL_MAX = 5, PASSIVE_MAX = 10;
const rank = id => state.ranks[id] || 0;
const pointsLeft = () => state.level - 1 - (Object.values(state.ranks).reduce((a, b) => a + b, 0) - 1); // 회오리 1단계는 공짜
const respecCost = () => 30 * state.level;
// 요리: 먹으면 체력을 채우고 한동안 힘이 난다
const MEALS = {
  grill: { name: '구운 생선', price: 12, heal: 0.25, time: 180, pow: 0.08, desc: '체력 25% 회복, 3분 동안 공격력 +8%' },
  soup: { name: '당근 수프', price: 16, heal: 0.3, time: 180, regen: 0.004, desc: '체력 30% 회복, 3분 동안 체력이 천천히 차오른다' },
  pie: { name: '호박 파이', price: 28, heal: 0.3, time: 240, tough: 0.12, desc: '체력 30% 회복, 4분 동안 받는 피해 -12%' },
  feast: { name: '황금 잉어 정식', price: 55, heal: 0.5, time: 300, pow: 0.15, ms: 8, desc: '체력 50% 회복, 5분 동안 공격력 +15%, 이동 속도 +8%' },
};
const meal = k => (state.meal && MEALS[state.meal.id][k]) || 0;
const SLOT_KEY = { weapon: 'equipped', armor: 'armor', ring: 'ring' };
const worn = slot => state.items.find(i => i.id === state[SLOT_KEY[slot]]);
const weapon = () => worn('weapon') || state.items.find(i => slotOf(i) === 'weapon');
const isWorn = w => w === weapon() || w === worn('armor') || w === worn('ring');
const bonus = k => (weapon()?.[k] || 0) + (worn('armor')?.[k] || 0) + (worn('ring')?.[k] || 0); // 장착한 장비의 합
const maxHp = () => Math.round((100 + (state.level - 1) * 12 + bonus('hp')) * (1 + rank('vital') * 0.04));
const baseDmg = () => Math.round((5 * !weapon() + bonus('dmg') + (state.level - 1) * 2) * (1 + rank('power') * 0.03 + meal('pow')));
const critChance = () => Math.min(0.75, 0.12 + (bonus('crit') + rank('swift')) / 100);
const guard = () => bonus('def') / (bonus('def') + 50); // 받는 피해 감소 비율
const moveMult = () => 1 + (bonus('ms') + rank('swift') + meal('ms')) / 100;

// ============================================================
// 사운드 (WebAudio로 간단한 효과음)
// ============================================================
// ---------- 소리 ----------
function audio() {
  if (!actx) {
    actx = new AudioContext();
    const comp = actx.createDynamicsCompressor(); comp.connect(actx.destination);
    const bus = v => { const g = actx.createGain(); g.gain.value = v; g.connect(comp); return g; };
    master = { sfx: bus(1), music: bus(settings.music ? 0.5 : 0) };
    const n = actx.sampleRate, buf = actx.createBuffer(1, n, n), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    master.noise = buf;
  }
  if (actx.state === 'suspended' && !document.hidden) actx.resume();
}
function puff(freq, dur, vol, type = 'lowpass', to = freq, at = 0) { // 바람 · 타격 같은 잡음 소리
  const t = actx.currentTime + at, s = actx.createBufferSource(), f = actx.createBiquadFilter(), g = actx.createGain();
  s.buffer = master.noise; s.loop = true; f.type = type; f.Q.value = 1.2;
  f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master.sfx); s.start(t, Math.random() * 0.5); s.stop(t + dur);
}
const later = (ms, ...a) => setTimeout(() => sfx(...a), ms);
const SOUNDS = {
  swing: () => puff(900, 0.14, 0.1, 'bandpass', 2600),
  hit: () => { puff(1400, 0.1, 0.28, 'lowpass', 200); sfx(150, 0.1, 'sine', 0.16, -90); },
  crit: () => { puff(2600, 0.16, 0.34, 'lowpass', 200); sfx(130, 0.16, 'sine', 0.2, -80); sfx(1500, 0.12, 'triangle', 0.05, 500); },
  hurt: () => { puff(700, 0.16, 0.3, 'lowpass', 120); sfx(120, 0.18, 'triangle', 0.14, -50); },
  chop: () => { puff(1100, 0.07, 0.24, 'bandpass', 500); sfx(210, 0.07, 'triangle', 0.14, -90); },
  mine: () => { puff(4200, 0.05, 0.14, 'bandpass', 2500); sfx(1150, 0.09, 'triangle', 0.07, -250); },
  gem: () => { sfx(1560, 0.25, 'sine', 0.07); later(50, 2080, 0.3, 'sine', 0.05); },
  spin: () => { puff(500, 0.42, 0.22, 'bandpass', 2400); },
  bolt: () => { puff(6000, 0.28, 0.3, 'highpass', 900); sfx(900, 0.2, 'sawtooth', 0.05, -700); },
  ice: () => { puff(5000, 0.5, 0.16, 'highpass', 2500); [1320, 1760, 2350].forEach((f, i) => later(i * 45, f, 0.3, 'sine', 0.06)); },
  ward: () => [392, 523, 784].forEach((f, i) => later(i * 70, f, 0.5, 'sine', 0.08)),
  slam: () => { puff(500, 0.45, 0.5, 'lowpass', 60); sfx(80, 0.4, 'sine', 0.25, -40); },
  level: () => [523, 659, 784, 1047].forEach((f, i) => later(i * 80, f, 0.3, 'triangle', 0.08)),
  forge: () => [0, 170, 340].forEach((ms, i) => setTimeout(() => { sfx(1400 + i * 160, 0.25, 'triangle', 0.08); puff(3800, 0.06, 0.2, 'bandpass'); }, ms)),
  fail: () => { sfx(300, 0.25, 'triangle', 0.08, -140); },
  step: () => puff(inFrost(player.pos.z) ? 2600 : 700, 0.06, 0.035, 'bandpass'),
};
function sound(name) { if (!settings.sound) return; try { audio(); SOUNDS[name](); } catch { /* 오디오 불가 환경 */ } }

// 배경음악: 음표를 그때그때 연주한다 (파일이 없어 내려받을 것도 없다)
const N = s => ({ C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 })[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0);
const hz = midi => 440 * 2 ** ((midi - 69) / 12);
const TRACKS = { // 빠르기, 화음(근음, 단조인지), 가락에 쓰는 음계, 악기
  village: { bpm: 92, chords: [['C'], ['A', 1], ['F'], ['G']], scale: [0, 2, 4, 7, 9], root: 'C', lead: 'triangle', dens: 0.55, pluck: 1 },
  field: { bpm: 100, chords: [['G'], ['D'], ['E', 1], ['C']], scale: [0, 2, 4, 7, 9], root: 'G', lead: 'triangle', dens: 0.42, pluck: 1, drum: 0.4 },
  night: { bpm: 66, chords: [['A', 1], ['F'], ['D', 1], ['E', 1]], scale: [0, 3, 5, 7, 10], root: 'A', lead: 'sine', dens: 0.26 },
  frost: { bpm: 72, chords: [['E', 1], ['C'], ['G'], ['D']], scale: [0, 3, 5, 7, 10], root: 'E', lead: 'sine', dens: 0.4, bell: 1 },
  sand: { bpm: 96, chords: [['A', 1], ['Bb'], ['A', 1], ['G', 1]], scale: [0, 1, 4, 5, 7], root: 'A', lead: 'triangle', dens: 0.5, pluck: 1, drum: 0.5 },
  boss: { bpm: 138, chords: [['D', 1], ['D', 1], ['Bb'], ['A', 1]], scale: [0, 3, 5, 7, 10], root: 'D', lead: 'sawtooth', dens: 0.6, drum: 1, bass: 1 },
};
const music = { track: null, step: 0, next: 0, out: null, phrase: [], last: 4 };
function note(midi, t, dur, type, vol, attack = 0.01) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = hz(midi);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(music.out); o.start(t); o.stop(t + dur + 0.02);
}
function pickTrack() {
  if (enemies.some(e => e.def.boss && e.aggroed && !e.dead && e.pos.distanceTo(player.pos) < 32)) return 'boss';
  if (inFrost(player.pos.z)) return 'frost';
  if (inSand(player.pos.z)) return 'sand';
  if (safeZone(player.pos.x, player.pos.z)) return 'village';
  return isNight() ? 'night' : 'field';
}
function updateMusic() {
  if (!settings.music || !actx || actx.state !== 'running') return;
  const want = pickTrack(), now = actx.currentTime;
  if (want !== music.track) { // 앞 음악은 서서히 줄이고 새 음악을 시작
    if (music.out) { const old = music.out; old.gain.setTargetAtTime(0.0001, now, 0.5); setTimeout(() => old.disconnect(), 3000); }
    music.out = actx.createGain(); music.out.gain.setValueAtTime(0.0001, now); music.out.gain.linearRampToValueAtTime(1, now + 1.5); music.out.connect(master.music);
    Object.assign(music, { track: want, step: 0, next: now + 0.15, phrase: [], last: 4 });
  }
  if (music.next < now) music.next = now + 0.05; // 멈췄다 돌아온 경우 밀린 음을 몰아 치지 않는다
  const T = TRACKS[music.track], beat = 30 / T.bpm; // 8분음표
  while (music.next < now + 0.35) {
    const st = music.step++, t = music.next, inBar = st % 8, bar = Math.floor(st / 8), [r, minor] = T.chords[bar % 4], root = 48 + N(r);
    music.next += beat;
    const chord = [0, minor ? 3 : 4, 7];
    if (inBar === 0) { for (const c of chord) note(root + 12 + c, t, beat * 8.5, 'sine', 0.05, beat * 1.5); if (!T.bass) note(root - 12, t, beat * 7, 'triangle', 0.13, 0.03); }
    if (T.bass && inBar % 2 === 0) note(root - 12, t, beat * 1.6, 'triangle', 0.2);
    if (T.pluck && inBar % 2 === 1) note(root + 12 + chord[(inBar >> 1) % 3], t, 0.35, 'triangle', 0.045);
    if (T.drum && settings.music) { if (inBar % 4 === 0) note(28, t, 0.14, 'sine', 0.3 * T.drum); if (inBar % 4 === 2) note(88, t, 0.03, 'square', 0.02 * T.drum); }
    // 가락: 두 마디를 만들어 한 번 되풀이하면 노래처럼 들린다
    const i = st % 16;
    if (st % 32 === 0) music.phrase = Array.from({ length: 16 }, (_, k) => Math.random() < (k % 4 === 0 ? T.dens + 0.3 : k % 2 ? T.dens * 0.45 : T.dens) ? (music.last = clamp(music.last + randi(-2, 2), 0, 9)) : null);
    const p = music.phrase[i];
    if (p !== null && p !== undefined && bar % 8 !== 7) {
      const m = 60 + N(T.root) - (N(T.root) > 6 ? 12 : 0) + 12 * Math.floor(p / 5) + T.scale[p % 5];
      note(m + (T.bell ? 12 : 0), t, T.bell ? 1.6 : 0.55, T.lead, T.lead === 'sawtooth' ? 0.035 : 0.085);
      if (T.bell) note(m + 24, t, 0.7, 'sine', 0.025);
    }
  }
}
document.addEventListener('visibilitychange', () => { if (actx) { if (document.hidden) actx.suspend(); else actx.resume(); } });
addEventListener('pointerdown', () => { if (actx && actx.state === 'suspended') actx.resume(); }, true);
let actx, master = null; // master: { sfx, music }
function sfx(freq = 440, dur = 0.08, type = 'square', vol = 0.06, slide = 0) {
  if (!settings.sound) return;
  try {
    audio();
    const o = actx.createOscillator(), gn = actx.createGain();
    o.type = type; o.frequency.value = freq;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), actx.currentTime + dur);
    gn.gain.setValueAtTime(vol, actx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
    o.connect(gn).connect(master.sfx);
    o.start(); o.stop(actx.currentTime + dur);
  } catch { /* 오디오 불가 환경 */ }
}

// ============================================================
// UI 헬퍼
// ============================================================
const $ = id => document.getElementById(id);
function toast(msg, color) {
  const box = $('toasts');
  let d = [...box.children].find(x => x.msg === msg); // 같은 알림은 새로 쌓지 않고 횟수만 올린다
  if (d) { d.n++; clearTimeout(d.timer); }
  else { d = document.createElement('div'); d.className = 'toast'; d.msg = msg; d.n = 1; if (color) d.style.color = color; }
  d.innerHTML = msg + (d.n > 1 ? ` <b>×${d.n}</b>` : '');
  box.appendChild(d); // 다시 붙이면 맨 아래로 가고 애니메이션도 처음부터
  d.timer = setTimeout(() => d.remove(), 3300);
  while (box.children.length > 4) box.firstChild.remove();
}
const floaters = [];
const _v = new THREE.Vector3();
function floatText(text, pos, color = '#fff', size = 18) {
  const d = document.createElement('div');
  d.className = 'floater'; d.textContent = text; d.style.color = color; d.style.fontSize = size + 'px';
  $('floaters').appendChild(d);
  floaters.push({ d, p: pos.clone().add(new THREE.Vector3(rand(-0.3, 0.3), 1.8, rand(-0.3, 0.3))), t: 0 });
}
function floatRes(k, n, pos) { // 같은 재료를 잇달아 얻으면 숫자를 합친다
  const f = floaters.find(x => x.k === k && x.t < 0.6);
  if (f) { f.n += n; f.t = 0; f.d.textContent = `+${f.n} ${RES_ICON[k]}`; return; }
  floatText(`+${n} ${RES_ICON[k]}`, pos, '#fff3c4', 15);
  Object.assign(floaters.at(-1), { k, n });
}
function updateFloaters(dt) {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.t += dt; f.p.y += dt * 1.5;
    _v.copy(f.p).project(camera);
    f.d.style.left = (_v.x * 0.5 + 0.5) * innerWidth + 'px';
    f.d.style.top = (-_v.y * 0.5 + 0.5) * innerHeight + 'px';
    f.d.style.opacity = 1 - f.t / 0.9;
    if (f.t > 0.9 || _v.z > 1) { f.d.remove(); floaters.splice(i, 1); }
  }
}

// ============================================================
// 월드 오브젝트 생성
// ============================================================
const resources = [];   // 나무/바위/덤불
const statics = [];     // 충돌용 {x,z,r,alive?}
function addStatic(x, z, r, ref) { const s = { x, z, r, ref }; statics.push(s); return s; }

function placeResources() {
  let tries = 0;
  const near = (x, z, cx, cz, r) => Math.hypot(x - cx, z - cz) < r;
  while (resources.length < 420 && tries++ < 6000) {
    const x = (srand() - 0.5) * WORLD * 0.9, z = (srand() - 0.5) * WORLD * 0.9;
    const h = heightAt(x, z);
    if (h < 0.9 || near(x, z, 0, 0, 21) || near(x, z, SHRINE.x, SHRINE.z, 14)) continue;
    const forest = fbm(x * 0.03 + 50, z * 0.03 + 50);
    const r = srand();
    let type;
    if (h > 12) type = r < 0.55 ? 'rock' : null;
    else if (forest > 0.52 && r < 0.75) type = 'tree';
    else if (r < 0.12) type = 'rock';
    else if (r < 0.17) type = 'bush';
    else if (r < 0.25) type = 'tree';
    if (!type) continue;
    if (resources.some(o => near(x, z, o.x, o.z, 2.2))) continue;
    let m, hp, rad;
    if (type === 'tree') { m = buildTree(h > 7 || srand() < 0.5 ? 'pine' : 'round'); hp = 4; rad = 0.5; }
    if (type === 'rock') { const big = srand() < 0.3; m = buildRock(big); hp = big ? 6 : 4; rad = big ? 1.3 : 0.9; }
    if (type === 'bush') { m = buildBush(); hp = 1; rad = 0.6; }
    m.position.set(x, h - 0.05, z);
    m.rotation.y = srand() * 6;
    scene.add(m);
    const o = { type, mesh: m, x, z, hp, maxHp: hp, alive: true, regrow: 0, shake: 0, ripe: true };
    if (type !== 'bush') o.col = addStatic(x, z, rad, o);
    resources.push(o);
  }
}
placeResources();
// 장식용 꽃덤불 (채집 불가)
{
  let n = 0, tries = 0;
  while (n < (COARSE ? 50 : 130) && tries++ < 4000) {
    const x = (srand() - 0.5) * WORLD * 0.85, z = (srand() - 0.5) * WORLD * 0.85, h = heightAt(x, z);
    if (h < 1.1 || h > 11 || Math.hypot(x, z) < 12 || Math.hypot(x - SHRINE.x, z - SHRINE.z) < 9) continue;
    if (statics.some(o => Math.abs(o.x - x) < 1.5 && Math.abs(o.z - z) < 1.5)) continue;
    const g = new THREE.Group();
    natPlace(srand() < 0.55 ? 'bush_flowers' : 'bush', g, rand(0.6, 0.95));
    g.position.set(x, h - 0.05, z); g.rotation.y = srand() * 6;
    n++;
  }
}
// 서리 섬 자원
{
  let n = 0, tries = 0;
  const free = (x, z) => Math.hypot(x - FCAMP.x, z - FCAMP.z) > FCAMP.r + 1 && Math.hypot(x - FBOSS.x, z - FBOSS.z) > 13 && !(Math.abs(x) < 4 && z > FCAMP.z);
  const kinds = [['crystal', 26], ['rock', 40], ['tree', 95], ['bush', 12]];
  for (const [type, count] of kinds) for (n = 0, tries = 0; n < count && tries < 2500; tries++) {
    const x = FROST.x + (srand() - 0.5) * 120, z = FROST.z + (srand() - 0.5) * 120, h = heightAt(x, z);
    if (h < 1 || !free(x, z) || resources.some(o => Math.hypot(o.x - x, o.z - z) < 2.6)) continue;
    const big = srand() < 0.45;
    const m = type === 'crystal' ? buildFrostCrystal() : type === 'rock' ? buildRock(big, '_snow') : type === 'tree' ? buildTree('pine_snow') : buildBush();
    const hp = { crystal: 5, rock: big ? 6 : 4, tree: 4, bush: 1 }[type];
    m.position.set(x, h - 0.05, z); m.rotation.y = srand() * 6; scene.add(m);
    const o = { type, mesh: m, x, z, hp, maxHp: hp, alive: true, regrow: 0, shake: 0, ripe: true };
    if (type !== 'bush') o.col = addStatic(x, z, { crystal: 0.8, rock: big ? 1.3 : 0.9, tree: 0.5 }[type], o);
    resources.push(o); n++;
  }
}
{ // 볕모래 섬의 자연물
  const free = (x, z) => Math.hypot(x - SCAMP.x, z - SCAMP.z) > SCAMP.r + 1 && Math.hypot(x - SBOSS.x, z - SBOSS.z) > 14 && !(Math.abs(x) < 4 && z < SCAMP.z);
  for (const [type, count] of [['palm', 22], ['crystal', 26], ['rock', 40], ['cactus', 60], ['bush', 10]]) for (let n = 0, tries = 0; n < count && tries < 2500; tries++) {
    const wet = type === 'palm' || type === 'bush', a = srand() * 6.283, d = 8 + srand() * 9;
    const x = wet ? OASIS.x + Math.cos(a) * d : SAND.x + (srand() - 0.5) * 130, z = wet ? OASIS.z + Math.sin(a) * d : SAND.z + (srand() - 0.5) * 130, h = heightAt(x, z);
    if (h < (wet ? 0.5 : 1) || !free(x, z) || resources.some(o => Math.hypot(o.x - x, o.z - z) < 2.4)) continue;
    const big = srand() < 0.45;
    const m = type === 'crystal' ? buildSunstone() : type === 'rock' ? buildRock(big) : type === 'palm' ? buildPalm() : type === 'cactus' ? buildCactus() : buildBush();
    const hp = { crystal: 6, rock: big ? 6 : 4, palm: 5, cactus: 3, bush: 1 }[type];
    m.position.set(x, h - 0.05, z); m.rotation.y = srand() * 6; scene.add(m);
    const o = { type, mesh: m, x, z, hp, maxHp: hp, alive: true, regrow: 0, shake: 0, ripe: true, ...(type === 'crystal' ? { gem: 'sun' } : {}) };
    if (type !== 'bush') o.col = addStatic(x, z, { crystal: 0.8, rock: big ? 1.3 : 0.9, palm: 0.4, cactus: 0.5 }[type], o);
    resources.push(o); n++;
  }
}
natBuild();

// 마을
const villageProps = [];
let windmillFan = null;
function placeVillage() {
  // 집 · 여관 · 풍차 · 상점 (KayKit 건물)
  const B = (kind, x, z, rot, scale, r) => {
    const m = propModel(kind, { scale, ol: COARSE ? 0 : 0.008 });
    m.position.set(x, heightAt(x, z) - 0.05, z); m.rotation.y = rot; scene.add(m);
    if (r) addStatic(x, z, r);
    return m;
  };
  B('home_A', -10, -8, 0.6, 4.8, 2.3);
  B('home_B', 10, -9, -0.6, 4.4, 2.3);
  B('tavern', 0, -15, 0, 4.4, 2.9);
  const mill = B('windmill', -15, 8, 2.2, 4.6, 2.3);
  windmillFan = mill.getObjectByName('building_windmill_top_fan_green');
  B('market', -13.5, -1, Math.PI / 2, 3.2, 1.9);
  B('blacksmith', 13.5, -1.5, -Math.PI / 2, 3.4, 2.0);
  // 우물
  B('well', 0, 0, 0.3, 2.8, 1.1);
  // 소품
  for (const [k, x, z, sc, r] of [['barrel', -11.2, -3.5, 0.42, 0.5], ['barrel', -12.1, -4.1, 0.42, 0.5], ['keg', 3.2, -12, 0.42, 0.9], ['barrel', -3, -12.4, 0.42, 0.5],
    ['crate', 11.8, -4.3, 4.5, 0.6], ['crate', 12.6, -3.6, 3.6, 0.5], ['barrel', 11, 3.4, 0.4, 0.5]]) {
    const p = propModel(k, { scale: sc }); p.position.set(x, heightAt(x, z), z); p.rotation.y = rand(0, 6); scene.add(p); addStatic(x, z, r);
  }
  for (let i = 0; i < 6; i++) {
    const a = -0.9 + i * 0.36, x = -15 + Math.cos(a) * 5.5, z = 8 + Math.sin(a) * 5.5;
    const f = propModel('fence_wood', { scale: 2.2 }); f.position.set(x, heightAt(x, z), z); f.rotation.y = -a; scene.add(f);
  }
  // 마을 장식
  for (const [x, z] of [[-4, 4], [4, 4], [-13, 2], [13, 2], [-6, -11], [6, -11]]) {
    const f = buildFlower(); f.position.set(x, heightAt(x, z), z); scene.add(f);
  }
  for (const [x, z] of [[-5, 8], [5, 8], [-15, -3], [15, -3]]) {
    const l = buildLantern(); l.position.set(x, heightAt(x, z), z); scene.add(l); villageProps.push(l);
  }
  // 표지판
  const sign = new THREE.Group();
  mesh(new THREE.BoxGeometry(0.12, 1.2, 0.12), mat(0x7a5432), 0, 0.6, 0, sign);
  mesh(new THREE.BoxGeometry(1.2, 0.5, 0.08), mat(0xc9a66b), 0, 1.15, 0, sign);
  sign.position.set(3, 2, 10); scene.add(sign);
  const lb = makeLabel('🏡 바람결 마을', '#fff8e7', 40); lb.position.set(3, 4, 10); scene.add(lb);
}
placeVillage();

// 보관함 · 배 · 서리 섬 야영지
const STORAGES = [{ x: -7.5, z: -13 }, { x: FCAMP.x + 5, z: FCAMP.z - 3 }, { x: SCAMP.x + 5, z: SCAMP.z + 3 }]; // 처음부터 놓여 있는 보관함
const FIRES = [{ x: FCAMP.x - 1, z: FCAMP.z + 1 }, { x: SCAMP.x - 1, z: SCAMP.z - 1 }]; // 꺼지지 않는 모닥불
// 남쪽 나루는 바닷가를 찾아 놓는다
const shoreZ = (x, z, dir) => { while (heightAt(x, z) > 0.75) z += dir * 0.25; return z; };
const southZ = shoreZ(5, 60, 1), sandZ = shoreZ(0, 262, -1);
const BOATS = [ // 배, 타는 곳
  { x: 0, z: -96.5, rot: 0, dock: { x: 0, z: -92.5 }, to: 1, name: '북쪽 나루', go: '서리 섬으로' },
  { x: 0, z: -243.5, rot: Math.PI, dock: { x: 0, z: -248 }, to: 0, name: '서리 섬 나루', go: '바람결 마을로' },
  { x: 5, z: southZ + 4, rot: Math.PI, dock: { x: 5, z: southZ }, to: 3, name: '남쪽 나루', go: '볕모래 섬으로', sand: true },
  { x: 0, z: sandZ - 4, rot: 0, dock: { x: 0, z: sandZ }, to: 2, name: '볕모래 섬 나루', go: '바람결 마을로', sand: true },
];
for (const o of STORAGES) { const m = buildStorage(); m.position.set(o.x, heightAt(o.x, o.z), o.z); scene.add(m); addStatic(o.x, o.z, 0.9); }
for (const b of BOATS) {
  b.mesh = buildBoat(); b.mesh.position.set(b.x, -0.25, b.z); b.mesh.rotation.y = b.rot; scene.add(b.mesh); addStatic(b.x, b.z, 1.6);
  const dir = Math.sign(b.z - b.dock.z);
  for (let i = 0; i < 8; i++) { // 나무 선착장
    const z = b.dock.z + dir * (0.6 + i * 0.6);
    const p = mesh(new THREE.BoxGeometry(1.7, 0.12, 0.54), mat(i % 2 ? 0xa9784a : 0xb98a58), b.x + 2.2, 0.62, z); scene.add(p);
    if (i % 3 === 1) for (const sx of [1, -1]) scene.add(mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.4, 6), mat(0x6b4423), b.x + 2.2 + sx * 0.8, -0.2, z));
  }
  const lb = makeLabel('⛵ ' + b.name, '#e8f6ff', 36); lb.position.set(b.x, 4.4, b.z); scene.add(lb);
}
for (const [C, f, dir, name] of [[FCAMP, FIRES[0], 1, '눈바람 야영지'], [SCAMP, FIRES[1], -1, '야자수 야영지']]) { // dir: 바다 쪽
  const fire = buildCampfire(); fire.position.set(f.x, heightAt(f.x, f.z), f.z); scene.add(fire); f.mesh = fire; addStatic(f.x, f.z, 0.9);
  const hx = C.x - 6, hz = C.z - 5 * dir, home = propModel(dir > 0 ? 'home_B' : 'market', { scale: dir > 0 ? 4.4 : 3.4, ol: COARSE ? 0 : 0.008 }); home.position.set(hx, heightAt(hx, hz) - 0.05, hz); home.rotation.y = dir > 0 ? 0.7 : 2.4; scene.add(home); addStatic(hx, hz, 2.3);
  for (const [x, z] of [[4, 6], [-6, 4]]) { const l = buildLantern(), lx = C.x + x, lz = C.z + z * dir; l.position.set(lx, heightAt(lx, lz), lz); scene.add(l); villageProps.push(l); }
  const lb = makeLabel('🏕️ ' + name, '#e8f6ff', 40); lb.position.set(C.x, 7.2, C.z - 6 * dir); scene.add(lb);
}
const inRegion = (a, b) => regionOf(a) === regionOf(b);
const safeZone = (x, z) => Math.hypot(x - VILLAGE.x, z - VILLAGE.z) < VILLAGE.r || Math.hypot(x - FCAMP.x, z - FCAMP.z) < FCAMP.r || Math.hypot(x - SCAMP.x, z - SCAMP.z) < SCAMP.r;

// 고대 유적 (퍼즐)
const crystals = [];
let shrineChest = null;
function placeShrine() {
  const y = heightAt(SHRINE.x, SHRINE.z);
  const plat = mesh(new THREE.CylinderGeometry(7, 7.6, 0.6, 12), mat(0xa8a291), SHRINE.x, y + 0.1, SHRINE.z); scene.add(plat);
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, px = SHRINE.x + Math.cos(a) * 6.3, pz = SHRINE.z + Math.sin(a) * 6.3;
    const broken = i % 3 === 1;
    const p = broken ? propModel('rubble', { scale: 0.32, ol: 0.04 }) : propModel(i % 2 ? 'pillar_deco' : 'pillar', { scale: 0.85, ol: 0.025 });
    p.position.set(px, y + 0.35, pz); p.rotation.y = -a + Math.PI / 2; scene.add(p); addStatic(px, pz, 0.7);
  }
  const lb = makeLabel('🗿 잊혀진 유적', '#e8f6ff', 40); lb.position.set(SHRINE.x, y + 5.5, SHRINE.z); scene.add(lb);
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + 0.5, cx = SHRINE.x + Math.cos(a) * 5, cz = SHRINE.z + Math.sin(a) * 5;
    const g = new THREE.Group();
    mesh(new THREE.CylinderGeometry(0.5, 0.6, 0.8, 6), mat(0x8a8573), 0, 0.4, 0, g);
    const cm = new THREE.MeshLambertMaterial({ color: 0x4a5a6a, emissive: 0x000000, flatShading: true });
    const c = mesh(new THREE.OctahedronGeometry(0.45, 0), cm, 0, 1.4, 0, g);
    g.position.set(cx, y + 0.35, cz); scene.add(g);
    addStatic(cx, cz, 0.6);
    crystals.push({ g, c, cm, x: cx, z: cz, lit: 0 });
  }
}
placeShrine();

// 보물상자
const chests = [];
function addChest(id, x, z, golden, hidden = false) {
  const m = buildChest(golden);
  m.position.set(x, heightAt(x, z), z);
  m.rotation.y = rand(0, 6);
  m.visible = !hidden;
  scene.add(m);
  const c = { id, mesh: m, x, z, golden, opened: false, open: 0, col: hidden ? null : addStatic(x, z, 0.7) };
  chests.push(c);
  return c;
}
addChest('peak', PEAK.x, PEAK.z + 1, true);
addChest('beach', -68, -38, false);
addChest('frost1', -36, -284, false);
addChest('frost2', 30, -290, false);
addChest('frostpeak', 0, -341, true);
addChest('sand1', -44, 318, false);
addChest('sand2', 38, 300, false);
addChest('sandpeak', 0, 346, true);
addChest('forest', 30, 55, false);
addChest('cliff', -20, -75, false);
shrineChest = addChest('shrine', SHRINE.x, SHRINE.z, true, true);

// ============================================================
// 플레이어
// ============================================================
const player = {
  mesh: buildPlayer(), pos: new THREE.Vector3(0, 2, 5), vy: 0, face: Math.PI, onGround: true,
  atkCd: 0, swing: 0, spin: 0, roll: 0, cds: [0, 0], ward: 0, leap: null, rollCd: 0, rollDir: new THREE.Vector2(), inv: 0, dead: false, walk: 0, gliding: false,
};
scene.add(player.mesh);
const playerGlow = new THREE.PointLight(0xffd49a, 0, 9, 1.5); // 밤에 주변을 비추는 등불
scene.add(playerGlow);
function dressUp(g) { // 장착한 장비를 겉모습에 반영
  const ud = g.userData, h = ud.weaponHolder, w = weapon();
  dressHero(g, worn('armor'), state.look);
  while (h.children.length) h.remove(h.children[0]);
  if (w) h.add(buildWeaponMesh(w));
  if (ud.shield) ud.shield.visible = !isTwoHanded(w);
}
function refreshHero() {
  dressUp(player.mesh);
  if (heroView) dressUp(heroView.hero);
}

// 장비 탭의 캐릭터 미리보기. WebGL 화면을 하나 더 만들지 않고, 본 화면을 그리기 직전에 구석에 그려 옮겨 담는다
let heroView = null;
function drawHeroView() {
  const cv = uiOpen === 'menu' && menuTab === 'equip' && $('heroView');
  if (!cv) return;
  if (!heroView) {
    const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, cv.width / cv.height, 0.1, 30), hero = buildHero();
    sc.background = new THREE.Color(0x24415c);
    sc.add(new THREE.HemisphereLight(0xffffff, 0x8a9a80, 2.4));
    const sun = new THREE.DirectionalLight(0xfff0d0, 2.4); sun.position.set(2, 4, 5); sc.add(sun);
    cam.position.set(0, 1.5, 5.6); cam.lookAt(0, 1.02, 0);
    sc.add(hero);
    heroView = { sc, cam, hero, t: 0, last: 0 };
    dressUp(hero);
  }
  const v = heroView, now = performance.now(), dt = Math.min(0.1, (now - v.last) / 1000);
  if (cv.drawn && now - v.last < 45) return; // 초당 20장이면 충분하다
  v.last = now; v.t += dt; cv.drawn = true;
  v.hero.rotation.y = v.t * 0.9 - 0.4;
  v.hero.userData.anim.set('Idle'); v.hero.userData.anim.update(dt);
  const el = renderer.domElement, pr = renderer.getPixelRatio(), w = Math.min(cv.width, el.width), h = Math.min(cv.height, el.height);
  const shadowDue = renderer.shadowMap.needsUpdate; renderer.shadowMap.needsUpdate = false;
  renderer.setRenderTarget(null);
  renderer.setScissorTest(true); renderer.setScissor(0, 0, w / pr, h / pr); renderer.setViewport(0, 0, w / pr, h / pr);
  renderer.render(v.sc, v.cam);
  renderer.shadowMap.needsUpdate = shadowDue;
  renderer.setScissorTest(false); renderer.setScissor(0, 0, innerWidth, innerHeight); renderer.setViewport(0, 0, innerWidth, innerHeight);
  cv.getContext('2d').drawImage(el, 0, el.height - h, w, h, 0, 0, cv.width, cv.height);
}

// ============================================================
// 입력
// ============================================================
const keys = {};
const mouse = new THREE.Vector2();
let camYaw = Math.PI * 0.25, camDist = 19, camPitch = 0.66;
let rDrag = false, lastMX = 0, started = false, uiOpen = null;
let buildMode = null; // {type, ghost, rot}

const keyOf = e => e.code.startsWith('Key') ? e.code[3].toLowerCase() : e.key.toLowerCase(); // 한글 자판 상태에서도 같은 키로 인식
addEventListener('keydown', e => {
  if (e.target.id === 'saveCode') return; // 저장 코드 입력 중
  if (!started || e.ctrlKey || e.metaKey || e.altKey) return;
  const k = keyOf(e);
  if (e.code === 'Space') e.preventDefault();
  if (keys[k]) return; // 반복 입력 무시
  keys[k] = true;
  if (k === 'escape') { closeAll(); cancelBuild(); }
  if (uiOpen === 'dialog') return;
  if (k === 'c') togglePanel('craft');
  if (k === 'i') togglePanel('inv');
  if (k === 'k') togglePanel('equip');
  if (k === 'o') togglePanel('set');
  if (uiOpen) return;
  if (k === 'e') interact();
  if (k === 'q') useSkill(0);
  if (k === 'r') { if (buildMode) { buildMode.rot += Math.PI / 4; } else usePotion(); }
  if (k === 'shift') dodge();
});
addEventListener('keyup', e => { keys[keyOf(e)] = false; });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
renderer.domElement.addEventListener('contextmenu', e => e.preventDefault());
renderer.domElement.addEventListener('mousedown', e => {
  if (!started) return;
  if (e.button === 2) { if (buildMode) { cancelBuild(); return; } rDrag = true; lastMX = e.clientX; }
  if (e.button === 0) {
    if (uiOpen) { closeAll(); return; }
    if (buildMode) placeBuild(); else attack();
  }
});
addEventListener('mouseup', e => { if (e.button === 2) rDrag = false; });
addEventListener('mousemove', e => {
  mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
  if (rDrag) { camYaw -= (e.clientX - lastMX) * 0.006; lastMX = e.clientX; }
});
addEventListener('wheel', e => { if (!uiOpen) camDist = clamp(camDist + e.deltaY * 0.01, 8, 40); }, { passive: true });

// ---------- 모바일 터치 ----------
let touchMode = false, attackHeld = false;
const JOY_R = 55;
const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
const looks = new Map(); // 오른쪽 화면 터치: 시점 회전 / 핀치 줌
let pinch = null;
function setTouchMode() {
  if (touchMode) return;
  touchMode = true;
  document.body.classList.add('touch');
  resetJoy();
}
setTouchMode(); // 화면과 조작은 휴대폰 기준 하나로 통일 (키보드는 보조 입력)
function resetJoy() {
  joy.id = null; joy.x = joy.y = 0;
  const el = $('joy');
  el.classList.remove('active');
  el.style.left = ((innerWidth < innerHeight ? 78 : 110) + (parseInt(getComputedStyle(document.body).paddingLeft) || 0)) + 'px';
  el.style.top = (innerHeight - 110) + 'px';
  $('joyKnob').style.transform = '';
}
addEventListener('resize', () => { if (joy.id === null) resetJoy(); });
const cv = renderer.domElement;
cv.addEventListener('touchstart', e => {
  e.preventDefault();
  setTouchMode();
  if (!started) return;
  for (const t of e.changedTouches) {
    if (uiOpen) { closeAll(); continue; }
    if (t.clientX < innerWidth * 0.45 && joy.id === null) {
      joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0;
      const el = $('joy'); el.classList.add('active'); el.style.left = t.clientX + 'px'; el.style.top = t.clientY + 'px';
    } else {
      looks.set(t.identifier, { x: t.clientX, y: t.clientY });
      if (looks.size === 2) {
        const [a, b] = [...looks.values()];
        pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam: camDist };
      }
    }
  }
}, { passive: false });
cv.addEventListener('touchmove', e => {
  e.preventDefault();
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) {
      let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy;
      const d = Math.hypot(dx, dy);
      if (d > JOY_R) { dx = dx / d * JOY_R; dy = dy / d * JOY_R; }
      joy.x = dx; joy.y = dy;
      $('joyKnob').style.transform = `translate(${dx}px, ${dy}px)`;
    } else if (looks.has(t.identifier)) {
      const l = looks.get(t.identifier);
      if (looks.size === 1) camYaw -= (t.clientX - l.x) * 0.008;
      l.x = t.clientX; l.y = t.clientY;
    }
  }
  if (looks.size === 2 && pinch) {
    const [a, b] = [...looks.values()];
    camDist = clamp(pinch.cam * pinch.d / (Math.hypot(a.x - b.x, a.y - b.y) || 1), 8, 40);
  }
}, { passive: false });
function endTouch(e) {
  for (const t of e.changedTouches) {
    if (t.identifier === joy.id) resetJoy();
    looks.delete(t.identifier);
  }
  if (looks.size < 2) pinch = null;
}
cv.addEventListener('touchend', endTouch);
cv.addEventListener('touchcancel', endTouch);

function touchAct(act, down) {
  if (!down) {
    if (act === 'attack') attackHeld = false;
    if (act === 'jump') keys[' '] = false;
    return;
  }
  if (!started) return;
  if (act === 'craft') return togglePanel('craft');
  if (act === 'inv') return togglePanel('inv');
  if (act === 'set') return togglePanel('set');
  if (act === 'full') {
    try {
      if (document.fullscreenElement) document.exitFullscreen();
      else document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
    } catch { /* 전체화면 미지원 */ }
    return;
  }
  if (uiOpen) return;
  if (act === 'attack') { if (buildMode) placeBuild(); else { attackHeld = true; attack(); } }
  if (act === 'jump') keys[' '] = true;
  if (act === 'roll') dodge();
  if (act === 'skill') useSkill(0);
  if (act === 'skill2') useSkill(1);
  if (act === 'use') interact();
  if (act === 'potion') usePotion();
}
document.querySelectorAll('#touch [data-act]').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault(); e.stopPropagation();
    try { b.setPointerCapture(e.pointerId); } catch {}
    b.classList.add('on'); touchAct(b.dataset.act, true);
  });
  const up = () => { if (!b.classList.contains('on')) return; b.classList.remove('on'); touchAct(b.dataset.act, false); };
  b.addEventListener('pointerup', up);
  b.addEventListener('pointercancel', up);
  b.addEventListener('contextmenu', e => e.preventDefault());
});
document.querySelectorAll('#buildHint [data-b]').forEach(b => b.addEventListener('pointerdown', e => {
  e.preventDefault(); e.stopPropagation();
  if (!buildMode) return;
  if (b.dataset.b === 'rot') buildMode.rot += Math.PI / 4;
  if (b.dataset.b === 'place') placeBuild();
  if (b.dataset.b === 'cancel') cancelBuild();
}));

// 터치 공격 시 가장 가까운 대상을 자동 조준
function autoTarget() {
  let best = null, bd = 7;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
    if (d < bd) { bd = d; best = e.pos; }
  }
  if (best) return best;
  bd = 3.6;
  for (const c of crystals) {
    const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z);
    if (d < bd && !(c.lit > 0)) { bd = d; best = c; }
  }
  if (best) return best;
  bd = 3.4;
  for (const r of resources) {
    if (!r.alive || r.type === 'bush') continue;
    const dx = r.x - player.pos.x, dz = r.z - player.pos.z;
    if (Math.abs(dx) > bd || Math.abs(dz) > bd) continue;
    const d = Math.hypot(dx, dz);
    if (d < bd) { bd = d; best = r; }
  }
  return best;
}

const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function mouseGround() {
  raycaster.setFromCamera(mouse, camera);
  groundPlane.constant = -player.pos.y;
  const p = new THREE.Vector3();
  return raycaster.ray.intersectPlane(groundPlane, p) ? p : null;
}

// ============================================================
// 전투
// ============================================================
const enemies = [];
const ETYPES = {
  slime: { name: '슬라임', hp: 32, speed: 2.4, dmg: 6, xp: 12, gold: [1, 4], r: 0.6, reach: 1.3, aggro: 12 },
  skeleton: { name: '해골 병사', hp: 70, speed: 4.4, dmg: 11, xp: 30, gold: [3, 9], r: 0.6, reach: 1.7, aggro: 15 },
  frostslime: { name: '서리 슬라임', hp: 62, speed: 2.8, dmg: 10, xp: 28, gold: [3, 8], r: 0.6, reach: 1.3, aggro: 12, slow: 2.5 },
  wolf: { name: '눈늑대', hp: 78, speed: 5.4, dmg: 14, xp: 42, gold: [4, 10], r: 0.6, reach: 4.2, aggro: 17, lunge: true, drop: 0.35 },
  shaman: { name: '서리 주술사', hp: 64, speed: 3.0, dmg: 13, xp: 50, gold: [6, 14], r: 0.6, reach: 11, aggro: 16, ranged: true, slow: 2, drop: 0.45 },
  giant: { name: '서리 거인', hp: 3300, speed: 2.3, dmg: 34, xp: 700, gold: [140, 220], r: 1.9, reach: 3.6, aggro: 22, boss: true, slow: 2, top: 6.4 },
  cactling: { name: '선인장 슬라임', hp: 74, speed: 2.8, dmg: 12, xp: 34, gold: [5, 11], r: 0.6, reach: 1.4, aggro: 12, thorns: 0.25 },
  scorpion: { name: '붉은 전갈', hp: 96, speed: 4.6, dmg: 13, xp: 48, gold: [6, 13], r: 0.7, reach: 1.9, aggro: 15, poison: 4, top: 1.9 },
  mummy: { name: '모래 무덤지기', hp: 170, speed: 3.0, dmg: 20, xp: 66, gold: [8, 16], r: 0.7, reach: 1.9, aggro: 14, drop: 0.4 },
  sunmage: { name: '태양 주술사', hp: 84, speed: 3.2, dmg: 16, xp: 60, gold: [8, 18], r: 0.6, reach: 12, aggro: 17, ranged: true, shot: 0xffa53a, drop: 0.45 },
  worm: { name: '모래 폭군', hp: 5600, speed: 1.6, dmg: 38, xp: 1400, gold: [260, 380], r: 1.8, reach: 3.8, aggro: 24, boss: true, top: 6.6, shot: 0xffa53a },
  golem: { name: '바위 골렘', hp: 850, speed: 2.0, dmg: 26, xp: 220, gold: [40, 80], r: 1.5, reach: 2.8, aggro: 18, boss: true },
};
const ENEMY_MATS = { // [재료, 확률, 최소, 최대]
  slime: [['hide', 0.4, 1, 1]],
  skeleton: [['bone', 0.65, 1, 2], ['hide', 0.35, 1, 1]],
  golem: [['ore', 1, 6, 9], ['stone', 1, 5, 8]],
  frostslime: [['hide', 0.4, 1, 2], ['frost', 0.2, 1, 1]],
  wolf: [['hide', 0.8, 1, 2]],
  shaman: [['bone', 0.7, 1, 2], ['frost', 0.45, 1, 1]],
  giant: [['frost', 1, 8, 12], ['ore', 1, 6, 9]],
  cactling: [['fiber', 0.7, 1, 2], ['berry', 0.3, 1, 1]],
  scorpion: [['hide', 0.7, 1, 2], ['sun', 0.18, 1, 1]],
  mummy: [['bone', 0.8, 1, 3], ['fiber', 0.4, 1, 2]],
  sunmage: [['bone', 0.6, 1, 2], ['sun', 0.5, 1, 1]],
  worm: [['sun', 1, 10, 14], ['ore', 1, 8, 12]],
};
const MONSTER_MESH = {
  slime: elite => buildSlime(elite ? 0xb05aff : pick([0x62d26f, 0x5ac8e8, 0xf2c94e])), skeleton: buildSkeleton, golem: () => buildGolem(),
  frostslime: buildFrostSlime, wolf: buildWolf, shaman: buildShaman, giant: buildGiant,
  cactling: buildCactling, scorpion: buildScorpion, mummy: buildMummy, sunmage: () => buildShaman(false, 0xc8622a, 0xffc04a, 0xff7a1a), worm: buildWorm,
};
// 지역마다 정해진 몬스터 레벨. 내 레벨이 훨씬 높아져도 다섯 단계 아래까지는 따라온다
const BOSS_LEVEL = { golem: 7, giant: 13, worm: 20 };
function areaLevel(x, z) {
  if (inFrost(z)) return Math.min(12, 8 + Math.floor(Math.max(0, Math.hypot(x - FCAMP.x, z - FCAMP.z) - 16) / 18));
  if (inSand(z)) return Math.min(18, 14 + Math.floor(Math.max(0, Math.hypot(x - SCAMP.x, z - SCAMP.z) - 16) / 16));
  return clamp(1 + Math.floor((Math.hypot(x, z) - 28) / 13), 1, 6);
}
const levelColor = d => d >= 3 ? '#ff5a4a' : d >= 1 ? '#ffb35a' : d >= -2 ? '#ffffff' : '#9fd89a'; // 나보다 강하면 빨강, 약하면 초록
const LEVEL_TEX = new Map();
function levelSprite(level, color) { // 같은 숫자는 그림을 함께 쓴다
  const k = level + color;
  if (!LEVEL_TEX.has(k)) LEVEL_TEX.set(k, makeLabel(`Lv ${level}`, color, 36));
  const s = LEVEL_TEX.get(k).clone(); s.scale.multiplyScalar(0.88);
  return s;
}
const hpBarGeo = new THREE.PlaneGeometry(1, 0.12);
class Enemy {
  constructor(type, x, z, elite = false) {
    this.type = type; this.def = ETYPES[type]; this.elite = elite;
    this.level = Math.max(BOSS_LEVEL[type] || areaLevel(x, z) + (elite ? 1 : 0), state.level - 5);
    const lvlScale = 1 + (this.level - 1) * 0.14;
    this.maxHp = Math.round(this.def.hp * lvlScale * (elite ? 2.5 : 1));
    this.hp = this.maxHp;
    this.mesh = MONSTER_MESH[type](elite);
    this.rig = this.mesh.userData.anim || null;
    if (this.rig) this.spawnT = 1.1;
    if (elite) this.mesh.scale.setScalar(1.4);
    if ((!COARSE || this.def.boss) && !this.rig) outline(this.mesh, this.def.boss ? 0.05 : 0.03);
    this.pos = new THREE.Vector3(x, heightAt(x, z), z);
    this.home = this.pos.clone();
    this.face = rand(0, 6); this.wander = 0; this.wanderDir = rand(0, 6);
    this.atkCd = rand(0.5, 1.5); this.windup = 0; this.stun = 0; this.kb = new THREE.Vector2(); this.dead = 0; this.t = rand(0, 10); this.burn = 0;
    const bg = new THREE.Mesh(hpBarGeo, new THREE.MeshBasicMaterial({ color: 0x220000, depthTest: false }));
    const fg = new THREE.Mesh(hpBarGeo, new THREE.MeshBasicMaterial({ color: elite || this.def.boss ? 0xff8a1f : 0xe2364b, depthTest: false }));
    fg.position.z = 0.001; bg.renderOrder = fg.renderOrder = 9;
    this.bar = new THREE.Group(); this.bar.add(bg, fg); this.bar.visible = false; this.fg = fg;
    this.bar.scale.setScalar(this.def.boss ? 2.5 : 1.2);
    scene.add(this.mesh, this.bar);
    if (this.def.boss || elite) {
      this.label = makeLabel((elite ? '⭐ 정예 ' : '') + this.def.name, elite ? '#d9a0ff' : '#ffb35a', 36);
      scene.add(this.label);
    }
  }
  clear() { for (const o of [this.mesh, this.bar, this.label, this.tag]) if (o) scene.remove(o); }
  damage() { return Math.round(this.def.dmg * (1 + (this.level - 1) * 0.13) * (this.elite ? 1.6 : 1)); }
  strike(mult = 1) {
    if (player.dead || player.inv > 0) return;
    damagePlayer(Math.round(this.damage() * mult), this.pos, false, this.def.slow);
    if (this.def.poison && !player.dead) player.poison = { t: this.def.poison, tick: 0.8, d: Math.max(1, Math.round(this.damage() * 0.12)) };
  }
  shoot(spread) { shootIce(this.pos, Math.atan2(player.pos.x - this.pos.x, player.pos.z - this.pos.z) + spread, this.damage(), this.def.slow, this.def.boss ? 1.5 : 1, this.def.shot); }
  hit(dmg, from, crit) {
    if (this.dead || this.under > 0) return; // 땅속에 있을 때는 맞지 않는다
    if (this.def.thorns && from === player.pos && player.pos.distanceTo(this.pos) < 3 && player.inv <= 0 && state.hp > 12) { state.hp -= Math.max(1, Math.round(this.damage() * this.def.thorns * (1 - guard()))); } // 가시: 가까이서 때리면 조금 다친다
    this.hp -= dmg;
    this.stun = this.def.boss ? 0.05 : 0.22; this.windup = this.def.boss ? this.windup : 0;
    const d = new THREE.Vector2(this.pos.x - from.x, this.pos.z - from.z).normalize().multiplyScalar(this.def.boss ? 1 : 7);
    this.kb.copy(d);
    this.bar.visible = true;
    floatText(dmg, this.pos, crit ? '#ffd84a' : '#ffffff', crit ? 26 : 18);
    if (this.rig && this.hp > 0 && !this.spawnT) this.rig.once('Hit_A', 2.2, 0.04, 0.22);
    this.aggroed = true;
    if (this.hp <= 0) this.die();
  }
  die() {
    this.dead = 0.001;
    this.bar.visible = false;
    if (this.tag) this.tag.visible = false;
    if (this.label) this.label.visible = false;
    state.kills[this.type] = (state.kills[this.type] || 0) + 1;
    if (this.rig) { this.rig.unlock(); this.rig.once('Death_C_Skeletons', 1.2, 0.08, 99); }
    gainXp(Math.round(this.def.xp * (this.elite ? 3 : 1) * (1 + (this.level - 1) * 0.12)));
    const n = randi(...this.def.gold) * (this.elite ? 3 : 1);
    dropGold(this.pos, n);
    const chance = this.def.boss ? 1 : this.elite ? 0.9 : this.def.drop ?? (this.type === 'skeleton' ? 0.4 : 0.25);
    if (Math.random() < chance) {
      const r = this.def.boss ? Math.max(2, rollRarity(2)) : rollRarity(this.elite ? 1.5 : 0);
      dropItem(this.pos, makeGear(this.level, r));
    }
    if (this.def.boss) dropItem(this.pos, makeWearable(pick(['armor', 'ring']), this.level + 1, Math.max(2, rollRarity(2))));
    for (const [k, p, lo, hi] of ENEMY_MATS[this.type]) if (this.elite || Math.random() < p) addRes(k, randi(lo, hi) * (this.elite ? 2 : 1), this.pos);
    sfx(180, 0.25, 'sawtooth', 0.05, -120);
    if (this.def.boss) { toast(`🏔️ ${this.def.name}을 쓰러뜨렸다!`, '#ffb35a'); bossTimer[this.type] = 180; }
  }
  update(dt) {
    this.t += dt;
    const ud = this.mesh.userData;
    if (this.dead && this.rig) {
      this.dead += dt; this.rig.update(dt);
      if (this.dead > 1.3) this.mesh.position.y -= dt * 1.2; // 땅속으로 가라앉기
      if (this.dead > 2.2) { this.clear(); return false; }
      return true;
    }
    if (this.dead) {
      this.dead += dt;
      this.mesh.scale.setScalar(Math.max(0.01, (this.elite ? 1.4 : 1) * (1 - this.dead * 2)));
      this.mesh.rotation.z = this.dead * 4;
      if (this.dead > 0.5) { this.clear(); return false; }
      return true;
    }
    if (this.burn > 0) {
      this.burn -= dt; this.burnTick = (this.burnTick || 0) - dt;
      if (this.burnTick <= 0) { this.burnTick = 0.5; this.hp -= this.burnDmg; floatText(this.burnDmg, this.pos, '#ff7a2a', 14); if (this.hp <= 0) { this.die(); return true; } }
    }
    if (this.spawnT > 0) {
      this.spawnT -= dt; if (this.spawnT <= 0) this.spawnT = 0;
      this.pos.y = heightAt(this.pos.x, this.pos.z); this.mesh.position.copy(this.pos); this.mesh.rotation.y = this.face; this.rig.update(dt);
      this.bar.position.set(this.pos.x, this.pos.y + 2.4, this.pos.z);
      return true;
    }
    const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z, dist = Math.hypot(dx, dz);
    const inVillage = safeZone(this.pos.x, this.pos.z);
    const nearFire = fireNear(this.pos.x, this.pos.z, 5);
    let mvx = 0, mvz = 0, speed = this.def.speed;
    if (this.slow > 0) { this.slow -= dt; speed *= 0.5; }
    const aggro = !player.dead && !inVillage && !nearFire && (dist < this.def.aggro || (this.aggroed && dist < this.def.aggro * 1.8));
    if (this.under > 0) { // 모래 폭군: 땅속으로 파고들어 발밑에서 솟는다
      this.under -= dt; this.windup = 0;
      if (this.under > 1.05) { this.pos.x = player.pos.x; this.pos.z = player.pos.z; const bd = Math.hypot(this.pos.x - SBOSS.x, this.pos.z - SBOSS.z); if (bd > 26 || safeZone(this.pos.x, this.pos.z)) { this.pos.x = SBOSS.x; this.pos.z = SBOSS.z; } }
      else if (!this.warned) { this.warned = true; this.pos.y = heightAt(this.pos.x, this.pos.z); warnCircle(this.pos, 4.2, 1.05); sfx(60, 0.9, 'sawtooth', 0.06, 40); }
      if (this.under <= 0) {
        this.warned = false; this.atkCd = 1.8; ring(this.pos, 4.4, 0xffc06a); sound('slam'); shake = 0.8;
        if (Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z) < 4.2 && player.pos.y - heightAt(player.pos.x, player.pos.z) < 1.2) this.strike(1.25);
      }
    } else if (this.leap > 0) { // 눈늑대 돌진
      this.leap -= dt; mvx = Math.sin(this.face); mvz = Math.cos(this.face); speed = 13;
      if (dist < 1.3 && !this.bit) { this.bit = true; this.strike(); }
    } else if (this.stun > 0) {
      this.stun -= dt;
      mvx = this.kb.x; mvz = this.kb.y; speed = 1; this.kb.multiplyScalar(0.85);
    } else if (this.windup > 0) {
      this.windup -= dt;
      if (this.windup <= 0) {
        // 공격 판정
        this.atkCd = this.def.boss ? 2.2 : this.def.ranged ? 2.4 : 1.3;
        if (this.act === 'slam') { // 거인의 내려찍기: 뛰어오르거나 구르면 피할 수 있다
          ring(this.pos, SLAM_R, 0x9fe8ff); sound('slam'); shake = 0.7;
          if (dist < SLAM_R && player.onGround) this.strike(1.2);
        } else if (this.act === 'volley') for (let i = -2; i <= 2; i++) this.shoot(i * 0.22);
        else if (this.def.ranged) this.shoot(0);
        else if (this.def.lunge) { this.leap = 0.32; this.bit = false; sfx(320, 0.12, 'sawtooth', 0.03, -120); }
        else {
          if (dist < this.def.reach + 0.6) this.strike();
          if (this.def.boss) { sfx(70, 0.3, 'sawtooth', 0.08); shake = 0.4; }
        }
        this.act = null;
      }
    } else if (aggro) {
      this.atkCd -= dt;
      this.face = Math.atan2(dx, dz);
      if (this.type === 'giant' && this.atkCd <= 0 && dist < 16) {
        this.turn = (this.turn || 0) + 1;
        this.act = dist > 6 ? 'volley' : this.turn % 2 ? 'slam' : null;
        if (this.act) { this.windup = this.act === 'slam' ? 1.15 : 0.7; if (this.act === 'slam') warnCircle(this.pos, SLAM_R, 1.15); }
      }
      if (this.type === 'worm' && this.atkCd <= 0 && dist < 22) {
        this.turn = (this.turn || 0) + 1;
        if (this.turn % 3 === 0 || dist > 13) { this.under = 2.3; this.warned = false; sound('slam'); ring(this.pos, 3, 0xe0b070); }
        else if (dist > this.def.reach || this.turn % 3 === 1) { this.act = 'volley'; this.windup = 0.7; }
      }
      if (this.windup > 0 || this.under > 0) { /* 큰 기술 준비 중 */ }
      else if (this.def.ranged && dist < 5) { mvx = -dx / dist; mvz = -dz / dist; } // 가까이 오면 물러난다
      else if (dist > this.def.reach) { mvx = dx / dist; mvz = dz / dist; }
      if (!(this.windup > 0) && !(this.under > 0) && dist <= this.def.reach && this.atkCd <= 0) {
        this.windup = this.def.boss ? 0.8 : 0.5;
        if (this.rig) { const n = this.def.ranged ? 'Spellcast_Shoot' : this.elite || Math.random() < 0.5 ? '1H_Melee_Attack_Chop' : '1H_Melee_Attack_Slice_Horizontal'; this.rig.once(n, this.rig.dur(n) * 0.45 / 0.5, 0.06, 0.75); }
      }
    } else {
      this.aggroed = false;
      this.wander -= dt;
      if (this.wander <= 0) { this.wander = rand(1.5, 4); this.wanderDir = rand(0, Math.PI * 2); this.idle = Math.random() < 0.4; }
      if (inVillage || nearFire) { const a = Math.atan2(this.pos.x, this.pos.z); this.wanderDir = a; this.idle = false; }
      const hd = Math.hypot(this.home.x - this.pos.x, this.home.z - this.pos.z);
      if (hd > 18 && !inVillage) this.wanderDir = Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z);
      if (!this.idle) { mvx = Math.sin(this.wanderDir); mvz = Math.cos(this.wanderDir); speed *= 0.4; this.face = this.wanderDir; }
    }
    if (mvx || mvz) {
      const nx = this.pos.x + mvx * speed * dt, nz = this.pos.z + mvz * speed * dt;
      if (heightAt(nx, nz) > 0.3 && !(this.def.boss && safeZone(nx, nz))) { this.pos.x = nx; this.pos.z = nz; }
      resolveCollision(this.pos, this.def.r * (this.elite ? 1.3 : 1));
    }
    this.pos.y = heightAt(this.pos.x, this.pos.z);
    const moving = !!(mvx || mvz);
    // 애니메이션
    this.mesh.position.copy(this.pos);
    this.mesh.rotation.y = this.face;
    if (ud.worm) {
      const sink = this.under > 0 ? clamp(Math.min((2.3 - this.under) * 3, this.under * 7), 0, 1) : 0;
      ud.body.position.y = -sink * 7; ud.body.rotation.x = this.windup > 0 ? -0.18 : 0;
      ud.worm.forEach((m, i) => { m.position.x = Math.sin(this.t * 2.2 + i * 0.6) * 0.05 * i; m.rotation.y = Math.sin(this.t * 1.5 + i * 0.5) * 0.12; });
      ud.head.position.x = Math.sin(this.t * 2.2 + 4.8) * 0.4; ud.head.rotation.x = this.windup > 0 ? -0.4 : Math.sin(this.t * 1.8) * 0.12;
    }
    if (ud.orb) { ud.orb.rotation.y += dt * 2; ud.orb.position.y = 2.45 + Math.sin(this.t * 2) * 0.1; ud.orb.scale.setScalar(this.windup > 0 ? 1.7 : 1); }
    if (ud.paws) {
      const run = moving ? (aggro || this.leap > 0 ? 15 : 7) : 0, sw = run ? Math.sin(this.t * run) * 0.75 : 0;
      ud.paws.forEach((l, i) => { l.rotation.x = i === 0 || i === 3 ? sw : -sw; });
      ud.tail.rotation.y = Math.sin(this.t * 5) * 0.35;
      ud.body.position.y = this.leap > 0 ? 0.45 : run ? Math.abs(Math.sin(this.t * run)) * 0.08 : 0;
      ud.body.scale.y = this.windup > 0 ? 0.8 : 1; ud.head.rotation.x = this.windup > 0 ? 0.35 : 0; // 웅크리면 곧 달려든다
    } else if (ud.worm) { /* 위에서 움직였다 */ } else if (ud.squash) {
      const hop = Math.abs(Math.sin(this.t * (moving ? 9 : 3)));
      this.mesh.position.y += hop * (moving ? 0.5 : 0.08);
      ud.squash.scale.set(1 + (1 - hop) * 0.15, 0.8 - (1 - hop) * 0.15 + (this.windup > 0 ? 0.3 : 0), 1 + (1 - hop) * 0.15);
    } else if (this.rig) {
      this.rig.set(moving ? (aggro ? 'Running_A' : 'Walking_D_Skeletons') : (aggro ? 'Idle_Combat' : 'Idle'), 0.2, moving && aggro ? 0.9 : 1);
      this.rig.update(dt);
    } else {
      const sw = moving ? Math.sin(this.t * 6) * 0.6 : 0;
      ud.legs[0].rotation.x = sw; ud.legs[1].rotation.x = -sw;
      if (ud.tail) ud.tail.rotation.y = Math.sin(this.t * 4) * 0.3;
      if (ud.arms) { const up = this.windup > 0 ? -2.4 : sw * 0.6; ud.arms[0].rotation.x = up; ud.arms[1].rotation.x = this.windup > 0 ? -2.4 : -sw * 0.6; }
          }
    if (this.tagFor !== state.level) { // 내 레벨이 바뀌면 색도 바뀐다
      this.tagFor = state.level;
      if (this.tag) scene.remove(this.tag);
      this.tag = levelSprite(this.level, levelColor(this.level - state.level)); scene.add(this.tag);
    }
    const top = (this.def.top || (this.def.boss ? 4.6 : this.rig ? 2.6 : ud.paws ? 1.9 : 1.4)) * (this.elite ? 1.4 : 1);
    this.bar.position.set(this.pos.x, this.pos.y + top, this.pos.z);
    this.bar.quaternion.copy(camera.quaternion);
    this.fg.scale.x = Math.max(0, this.hp / this.maxHp);
    this.fg.position.x = -(1 - this.fg.scale.x) / 2;
    this.tag.visible = dist < (this.def.boss ? 40 : 20);
    this.tag.position.set(this.pos.x, this.pos.y + top + 0.38, this.pos.z);
    if (this.label) this.label.position.set(this.pos.x, this.pos.y + top + 0.85, this.pos.z);
    return true;
  }
}

const SLAM_R = 6.5;
function warnCircle(pos, r, dur) { // 바닥 경고: 안쪽부터 차오른다
  const g = new THREE.Group();
  const disc = (inner, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(inner, r, 40), new THREE.MeshBasicMaterial({ color: 0xff4a3a, transparent: true, opacity: o, side: THREE.DoubleSide, depthTest: false, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 4; g.add(m); return m; };
  disc(r - 0.25, 0.8); const fill = disc(0, 0.3);
  g.position.set(pos.x, pos.y + 0.15, pos.z); scene.add(g);
  effects.push({ m: g, t: 0, dur, update(t) { fill.scale.setScalar(Math.max(0.01, t / dur)); } });
}
// 얼음 탄환
const shots = [], SHOT_GEO = new THREE.OctahedronGeometry(0.28), SHOT_MAT = new THREE.MeshBasicMaterial({ color: 0x9fe8ff });
const FIRE_MAT = new THREE.MeshBasicMaterial({ color: 0xffa53a });
function shootIce(pos, a, dmg, slow, size, fire) {
  const m = new THREE.Mesh(SHOT_GEO, fire ? FIRE_MAT : SHOT_MAT); m.scale.set(size, size, size * 1.9); m.rotation.y = a;
  m.position.set(pos.x + Math.sin(a) * 0.9 * size, pos.y + 1.1, pos.z + Math.cos(a) * 0.9 * size); scene.add(m);
  shots.push({ m, vx: Math.sin(a) * 10, vz: Math.cos(a) * 10, t: 0, dmg, slow, r: 0.55 + size * 0.2 }); sound(fire ? 'spin' : 'ice');
}
function updateShots(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i], p = s.m.position; s.t += dt; p.x += s.vx * dt; p.z += s.vz * dt; s.m.rotation.z += dt * 8;
    const ground = heightAt(p.x, p.z);
    p.y += (Math.max(ground, 0) + 1 - p.y) * Math.min(1, dt * 6);
    const hit = !player.dead && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < s.r && Math.abs(p.y - player.pos.y - 0.9) < 1.3;
    if (hit) damagePlayer(s.dmg, p, false, s.slow);
    if (hit || s.t > 1.9 || statics.some(o => o.r > 0.4 && (o.ref?.alive ?? true) && Math.hypot(o.x - p.x, o.z - p.z) < o.r * 0.8)) { scene.remove(s.m); shots.splice(i, 1); }
  }
}
const bossTimer = { golem: 0, giant: 0, worm: 0 };
const BOSS_AT = { golem: { x: PEAK.x - 6, z: PEAK.z + 6 }, giant: FBOSS, worm: SBOSS };
function spawnBosses(dt) {
  for (const type in bossTimer) {
    if (!inRegion(BOSS_AT[type].z, player.pos.z) || enemies.some(e => e.type === type && !e.dead)) continue;
    if ((bossTimer[type] -= dt) <= 0) enemies.push(new Enemy(type, BOSS_AT[type].x, BOSS_AT[type].z));
  }
}
function spawnLoop(dt) {
  spawnBosses(dt);
  if (regionOf(player.pos.z) !== MAIN) {
    const night = isNight(), sand = inSand(player.pos.z), C = sand ? SCAMP : FCAMP, B = sand ? SBOSS : FBOSS;
    if (enemies.filter(e => !e.def.boss).length < (night ? 20 : 13) && Math.random() < dt * (night ? 1.6 : 0.9)) {
      const a = rand(0, Math.PI * 2), d = rand(22, 45), x = player.pos.x + Math.cos(a) * d, z = player.pos.z + Math.sin(a) * d;
      if (inRegion(z, player.pos.z) && heightAt(x, z) > 0.8 && Math.hypot(x - C.x, z - C.z) > C.r + 8 && Math.hypot(x - B.x, z - B.z) > 14) {
        const r = Math.random(), type = sand ? (r < 0.35 ? 'cactling' : r < 0.62 ? 'scorpion' : r < (night ? 0.88 : 0.8) ? 'mummy' : 'sunmage') : r < 0.4 ? 'frostslime' : r < (night ? 0.68 : 0.78) ? 'wolf' : 'shaman';
        enemies.push(new Enemy(type, x, z, Math.random() < (night ? 0.08 : 0.04)));
      }
    }
    return;
  }
  const night = isNight();
  const max = night ? 30 : 18;
  if (enemies.filter(e => !e.def.boss).length < max && Math.random() < dt * (night ? 2 : 1)) {
    const a = rand(0, Math.PI * 2), d = rand(26, 55);
    const x = player.pos.x + Math.cos(a) * d, z = player.pos.z + Math.sin(a) * d;
    const h = heightAt(x, z);
    if (h > 0.8 && Math.hypot(x, z) > 30 && Math.abs(x) < WORLD / 2 - 8 && Math.abs(z) < WORLD / 2 - 8) {
      const forest = fbm(x * 0.03 + 50, z * 0.03 + 50);
      const far = Math.hypot(x, z) > 55;
      const type = (forest > 0.5 || far) && Math.random() < (night ? 0.7 : 0.4) ? 'skeleton' : 'slime';
      enemies.push(new Enemy(type, x, z, Math.random() < (night ? 0.08 : 0.04)));
    }
  }
}

function inCone(face, dx, dz, range, arc) {
  const d = Math.hypot(dx, dz);
  if (d > range) return false;
  if (d < 0.9) return true;
  const a = Math.atan2(dx, dz);
  const diff = Math.abs(((a - face) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
  return diff < arc / 2;
}
function rollDamage() {
  const crit = Math.random() < critChance();
  const d = Math.round(baseDmg() * rand(0.85, 1.15) * (crit ? 1.8 : 1));
  return [d, crit];
}
function onHitEnemy(e, mult = 1) {
  let [d, crit] = rollDamage();
  d = Math.max(1, Math.round(d * mult));
  e.hit(d, player.pos, crit); sound(crit ? 'crit' : 'hit');
  const w = weapon();
  if (w?.frost && !e.def.boss) e.slow = w.frost;
  if (w?.fire) { e.burn = 2; e.burnDmg = w.fire; }
  const ls = bonus('ls');
  if (ls) healPlayer(Math.max(1, Math.round(d * ls / 100)), false);
}
function attack() {
  if (player.dead || player.atkCd > 0 || player.roll > 0) return;
  const w = weapon();
  player.atkCd = 0.55 / (w?.spd || 1);
  player.swing = player.atkCd * 0.8;
  if (touchMode) {
    const t = autoTarget();
    if (t) player.face = Math.atan2(t.x - player.pos.x, t.z - player.pos.z);
  } else {
    const mg = mouseGround();
    if (mg) player.face = Math.atan2(mg.x - player.pos.x, mg.z - player.pos.z);
  }
  sound('swing');
  {
    const seq = isTwoHanded(w) ? ['2H_Melee_Attack_Chop'] : w?.base === '단검' ? ['1H_Melee_Attack_Stab', '1H_Melee_Attack_Slice_Diagonal']
      : ['1H_Melee_Attack_Slice_Diagonal', '1H_Melee_Attack_Slice_Horizontal', '1H_Melee_Attack_Chop'];
    player.combo = ((player.combo || 0) + 1) % seq.length;
    const n = seq[player.combo], an = player.mesh.userData.anim;
    an.once(n, an.dur(n) / Math.max(0.42, player.atkCd * 1.15), 0.05, player.atkCd * 0.92);
  }
  const range = w?.base === '단검' ? 2.2 : isTwoHanded(w) ? 3.0 : 2.7;
  let hitSomething = false;
  for (const e of enemies) {
    if (e.dead) continue;
    if (inCone(player.face, e.pos.x - player.pos.x, e.pos.z - player.pos.z, range + e.def.r * 0.6, 2.0)) { onHitEnemy(e); hitSomething = true; }
  }
  for (const r of resources) {
    if (!r.alive || r.type === 'bush') continue;
    const dx = r.x - player.pos.x, dz = r.z - player.pos.z;
    if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
    if (inCone(player.face, dx, dz, range + 0.6, 1.6)) { hitResource(r); hitSomething = true; break; }
  }
  for (const c of crystals) {
    if (inCone(player.face, c.x - player.pos.x, c.z - player.pos.z, range + 0.5, 1.6)) { lightCrystal(c); hitSomething = true; }
  }
  if (hitSomething) sfx(160, 0.07, 'square', 0.05);
}
const cooldown = id => SKILLS[id].cd * (1 - rank('focus') * 0.03);
function useSkill(slot) {
  const id = state.skills[slot];
  if (!id) { if (slot) toast('✨ 성장 메뉴에서 기술을 배워 올리자'); return; }
  if (player.dead || uiOpen || player.cds[slot] > 0 || player.roll > 0) return;
  if (CAST[id](rank(id)) === false) return;
  player.cds[slot] = cooldown(id);
}
const foesNear = (x, z, r) => enemies.filter(e => !e.dead && Math.hypot(e.pos.x - x, e.pos.z - z) < r + e.def.r);
const lightNear = r => { for (const c of crystals) if (Math.hypot(c.x - player.pos.x, c.z - player.pos.z) < r) lightCrystal(c); };
function lineFx(a, b, color) { // 두 점을 잇는 번개
  const pts = Array.from({ length: 9 }, (_, i) => new THREE.Vector3().lerpVectors(a, b, i / 8).add(i % 8 ? new THREE.Vector3(rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3)) : new THREE.Vector3()));
  const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.1), 16, 0.07, 4), new THREE.MeshBasicMaterial({ color, transparent: true }));
  scene.add(m); effects.push({ m, t: 0, dur: 0.3, update(t) { m.material.opacity = 1 - t / this.dur; } });
}
const CAST = {
  spin(r) {
    player.spin = 0.55;
    { const an = player.mesh.userData.anim; an.once('2H_Melee_Attack_Spinning', an.dur('2H_Melee_Attack_Spinning') / 0.6, 0.05, 0.55); }
    sound('spin');
    for (const e of foesNear(player.pos.x, player.pos.z, 4.2)) onHitEnemy(e, 1.4 + r * 0.2);
    lightNear(4.5); ring(player.pos, 4.2, 0xbfe9ff);
  },
  bolt(r) {
    let from = player.pos, first = true;
    const left = new Set(foesNear(player.pos.x, player.pos.z, 11));
    if (!left.size) { toast('⚡ 가까이에 적이 없다'); return false; }
    player.mesh.userData.anim.once('Spellcast_Shoot', 2, 0.05, 0.35); sound('bolt');
    for (let i = 0; i < 2 + r && left.size; i++) {
      const e = [...left].sort((a, b) => a.pos.distanceTo(from) - b.pos.distanceTo(from))[0];
      if (!first && e.pos.distanceTo(from) > 7) break;
      if (first) player.face = Math.atan2(e.pos.x - player.pos.x, e.pos.z - player.pos.z);
      lineFx(from.clone().add(UP1), e.pos.clone().add(UP1), 0xbfe4ff);
      left.delete(e); from = e.pos.clone(); first = false; onHitEnemy(e, 1.2 + r * 0.2);
    }
  },
  leap(r) {
    const t = foesNear(player.pos.x, player.pos.z, 9).sort((a, b) => a.pos.distanceTo(player.pos) - b.pos.distanceTo(player.pos))[0];
    if (t) player.face = Math.atan2(t.pos.x - player.pos.x, t.pos.z - player.pos.z);
    const d = t ? Math.max(0, t.pos.distanceTo(player.pos) - t.def.r - 0.8) : 5;
    player.leap = { t: 0.38, vx: Math.sin(player.face) * d / 0.38, vz: Math.cos(player.face) * d / 0.38, r };
    player.inv = Math.max(player.inv, 0.5);
    { const an = player.mesh.userData.anim; an.once('2H_Melee_Attack_Chop', an.dur('2H_Melee_Attack_Chop') / 0.62, 0.05, 0.6); } sound('spin');
  },
  ward(r) {
    player.ward = 5; healPlayer(maxHp() * (0.1 + r * 0.04)); sound('ward');
    ring(player.pos, 2.5, 0xffe08a); player.mesh.userData.anim.once('Cheer', 1.8, 0.08, 0.5);
  },
  nova(r) {
    player.mesh.userData.anim.once('Spellcast_Shoot', 2, 0.05, 0.35); sound('ice');
    for (const e of foesNear(player.pos.x, player.pos.z, 6)) { onHitEnemy(e, 1 + r * 0.15); if (!e.def.boss) e.slow = 4; }
    lightNear(6); ring(player.pos, 6, 0x9fe8ff); ring(player.pos, 4, 0xffffff);
  },
};
const UP1 = new THREE.Vector3(0, 1, 0);
function landLeap(r) {
  ring(player.pos, 3.8, 0xffb35a); shake = 0.5; buzz(40); sound('slam');
  for (const e of foesNear(player.pos.x, player.pos.z, 3.8)) { onHitEnemy(e, 1.8 + r * 0.25); if (!e.def.boss) e.stun = 1.2; }
  lightNear(4);
}
const wardBall = new THREE.Mesh(new THREE.SphereGeometry(1.25, 20, 14), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.2, depthWrite: false }));
wardBall.visible = false; scene.add(wardBall);
function dodge() {
  if (player.dead || player.rollCd > 0 || !player.onGround) return;
  let dx = 0, dz = 0;
  const mv = moveInput();
  if (mv.lengthSq() > 0) { dx = mv.x; dz = mv.y; } else { dx = Math.sin(player.face); dz = Math.cos(player.face); }
  player.rollDir.set(dx, dz).normalize();
  player.face = Math.atan2(dx, dz);
  player.roll = 0.42; player.rollCd = 1.0; player.inv = 0.45;
  { const an = player.mesh.userData.anim; an.once('Dodge_Forward', an.dur('Dodge_Forward') / 0.5, 0.05, 0.4); }
  sfx(240, 0.12, 'triangle', 0.04, -100);
}
const effects = [];
function ring(pos, radius, color) {
  const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.5, 32), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(pos.x, pos.y + 0.2, pos.z);
  scene.add(m);
  effects.push({ m, t: 0, dur: 0.4, update(t) { const s = 1 + t / this.dur * radius * 2; m.scale.setScalar(s); m.material.opacity = 0.8 * (1 - t / this.dur); } });
}
function damagePlayer(dmg, from, raw = false, slow = 0) { // raw: 방어력을 무시 (낙하)
  if (player.inv > 0 || player.dead) return;
  if (!raw) dmg = Math.max(1, Math.round(dmg * (1 - guard()) * (player.ward > 0 ? 0.5 : 1) * (1 - meal('tough'))));
  state.hp -= dmg;
  player.inv = 0.5;
  if (slow) { if (!(player.slow > 0)) floatText('❄️ 느려짐', player.pos, '#9fe8ff', 15); player.slow = slow; }
  if (player.roll <= 0 && player.swing <= 0) player.mesh.userData.anim.once('Hit_A', 2.4, 0.04, 0.2);
  floatText('-' + dmg, player.pos, '#ff5a5a', 20);
  sound('hurt');
  shake = Math.max(shake, 0.2); buzz(40);
  const k = new THREE.Vector2(player.pos.x - from.x, player.pos.z - from.z).normalize();
  player.pos.x += k.x * 0.6; player.pos.z += k.y * 0.6;
  if (state.hp <= 0) killPlayer();
}
function healPlayer(n, show = true) {
  const before = state.hp;
  state.hp = Math.min(maxHp(), state.hp + n);
  if (show && state.hp > before) floatText('+' + Math.round(state.hp - before), player.pos, '#7dff8a', 16);
}
function killPlayer() {
  player.dead = true; state.hp = 0; buzz(250);
  closeAll();
  { const an = player.mesh.userData.anim; an.unlock(); an.once('Death_A', 1, 0.1, 99); }
  $('death').classList.remove('hidden');
  const lost = Math.floor(state.gold * 0.1);
  state.gold -= lost;
  setTimeout(() => {
    player.dead = false;
    player.mesh.userData.anim.unlock();
    state.hp = maxHp();
    player.ward = 0;
    const at = inRegion(player.pos.z, state.spawn.z) || regionOf(player.pos.z) === MAIN ? state.spawn : inSand(player.pos.z) ? { x: SCAMP.x, z: SCAMP.z - 5 } : { x: FCAMP.x, z: FCAMP.z + 5 }; // 다른 섬에서 쓰러지면 야영지에서 깨어난다
    player.slow = 0; player.pos.set(at.x, heightAt(at.x, at.z), at.z); enterRegion();
    $('death').classList.add('hidden');
    if (lost) toast(`골드 ${lost}개를 잃어버렸다…`, '#ff9a9a');
  }, 2800);
}
function gainXp(n) {
  state.xp += n;
  floatText(`+${n} XP`, player.pos, '#8be36b', 14);
  while (state.xp >= xpNeed()) {
    state.xp -= xpNeed(); state.level++;
    state.hp = maxHp();
    toast(`✨ 레벨 업! Lv ${state.level} · 성장 점수 +1`, '#8be36b');
    ring(player.pos, 3, 0xfff38a); buzz([30, 50, 30]);
    sound('level');
  }
}
function usePotion() {
  if (state.res.potion > 0 && state.hp < maxHp()) {
    state.res.potion--; player.poison = null; healPlayer(60 + state.level * 8);
    if (player.onGround && player.swing <= 0) player.mesh.userData.anim.once('Use_Item', 2, 0.1, 0.45); sfx(500, 0.2, 'sine', 0.06, 300);
  } else if (state.res.potion <= 0 && state.res.berry > 0 && state.hp < maxHp()) {
    eatBerry();
  }
}
function eatMeal(id) {
  if (player.dead || state.res[id] <= 0) return;
  state.res[id]--; state.meal = { id, t: MEALS[id].time };
  healPlayer(maxHp() * MEALS[id].heal); toast(`${RES_ICON[id]} ${MEALS[id].name} 냠냠. ${MEALS[id].desc.split(', ').slice(1).join(', ')}`, '#8be36b'); sound('ward'); save();
}
function eatBerry() {
  if (state.res.berry <= 0 || state.hp >= maxHp()) return;
  state.res.berry--; healPlayer(15); toast('🍓 열매를 먹었다');
}

// ============================================================
// 채집 & 루트
// ============================================================
const RES_ICON = { wood: '🪵', stone: '🪨', berry: '🍓', potion: '🧪', fiber: '🌿', hide: '🐾', bone: '🦴', ore: '🔩', frost: '❄️', sun: '🔶',
  fish: '🐟', goldfish: '🐠', seedc: '🌱', seedp: '🌰', carrot: '🥕', pumpkin: '🎃', grill: '🍢', soup: '🍲', pie: '🥧', feast: '🍱' };
function addRes(k, n, pos) {
  state.res[k] += n;
  if (pos) floatRes(k, n, pos);
}
function hitResource(r) {
  r.shake = 0.3;
  const g = weapon()?.gather || 1;
  r.hp -= 1;
  if (r.type === 'cactus') { addRes('fiber', 1, new THREE.Vector3(r.x, r.mesh.position.y, r.z)); sound('chop'); }
  else if (r.type === 'tree' || r.type === 'palm') { addRes('wood', g, new THREE.Vector3(r.x, r.mesh.position.y, r.z)); sound('chop'); }
  else if (r.type === 'crystal') sound('gem');
  else { addRes('stone', Math.max(1, Math.ceil(g / 2)), new THREE.Vector3(r.x, r.mesh.position.y, r.z)); sound('mine'); }
  if (r.hp <= 0) {
    r.alive = false; r.mesh.visible = false; natSync(r.mesh.userData.nat); r.regrow = rand(50, 90);
    const at = new THREE.Vector3(r.x, r.mesh.position.y + 0.6, r.z);
    if (r.type === 'cactus') { addRes('fiber', 1); if (Math.random() < 0.5) addRes('berry', randi(1, 2), at); }
    else if (r.type === 'tree' || r.type === 'palm') { addRes('wood', 2 * g); if (Math.random() < 0.35) addRes('fiber', 1, at); if (Math.random() < 0.25) addRes('berry', 2, new THREE.Vector3(r.x, r.mesh.position.y + 1, r.z)); }
    else if (r.type === 'crystal') { addRes(r.gem || 'frost', randi(2, 3), at); r.regrow = rand(120, 180); }
    else { addRes('stone', 2 * g); const rich = r.maxHp > 4 || r.mesh.position.y > 10; if (Math.random() < (rich ? 0.8 : 0.25)) addRes('ore', rich ? randi(2, 3) : 1, at); // 큰 바위와 산 바위에 철이 많다
      if (Math.random() < 0.08) dropGold(r.mesh.position, randi(5, 15)); }
  }
}
const loot = [];
const coinGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.05, 10);
const beamGeo = new THREE.CylinderGeometry(0.08, 0.08, 6, 6, 1, true);
function dropGold(pos, n) {
  const m = new THREE.Group();
  const coin = mesh(coinGeo, mat(0xffd34a, { emissive: 0x664400 }), 0, 0.3, 0, m); coin.rotation.x = Math.PI / 2;
  m.position.set(pos.x + rand(-0.8, 0.8), heightAt(pos.x, pos.z), pos.z + rand(-0.8, 0.8));
  scene.add(m);
  loot.push({ kind: 'gold', n, m, t: 0, spin: coin });
}
function dropItem(pos, w) {
  const m = new THREE.Group();
  const wm = buildItemMesh(w); if (!w.slot) wm.rotation.set(0, 0, Math.PI / 2.5); wm.position.y = 0.6; m.add(wm);
  if (w.rarity >= 1) {
    const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ color: RARITY[w.rarity].hex, transparent: true, opacity: 0.45, blending: THREE.AdditiveBlending, depthWrite: false }));
    beam.position.y = 3; m.add(beam);
  }
  const lb = makeLabel(w.name, RARITY[w.rarity].css, 32); lb.position.y = 1.5; m.add(lb);
  m.position.set(pos.x + rand(-1, 1), heightAt(pos.x, pos.z), pos.z + rand(-1, 1));
  scene.add(m);
  loot.push({ kind: 'item', w, m, t: 0, spin: wm });
  if (w.rarity >= 2) sfx(w.rarity === 3 ? 990 : 780, 0.35, 'sine', 0.06, 200);
}
let bagFullToast = -1e9;
function updateLoot(dt) {
  for (let i = loot.length - 1; i >= 0; i--) {
    const l = loot[i];
    l.t += dt;
    l.spin.rotation.y += dt * 2;
    const d = Math.hypot(l.m.position.x - player.pos.x, l.m.position.z - player.pos.z);
    if (l.kind === 'gold' && d < 4 && l.t > 0.3) {
      l.m.position.lerp(player.pos, Math.min(1, dt * 8));
    }
    if (d < 1.3 && l.t > 0.4 && !player.dead) {
      if (l.kind === 'gold') { state.gold += l.n; floatText(`+${l.n} 🪙`, player.pos, '#ffd84a', 14); sfx(1200, 0.05, 'square', 0.03); }
      else if (bagFull()) { // 가득 차면 바닥에 남겨 둔다
        if (performance.now() - bagFullToast > 6000) { bagFullToast = performance.now(); toast('🎒 가방이 가득 차서 주울 수 없다. 가방에서 정리하자', '#ff9a9a'); }
        continue;
      } else pickupItem(l.w);
      scene.remove(l.m); loot.splice(i, 1);
    } else if (l.t > 240) { scene.remove(l.m); loot.splice(i, 1); }
  }
}
function pickupItem(w) {
  state.items.push(w);
  toast(`<span style="color:${RARITY[w.rarity].css}">[${RARITY[w.rarity].name}] ${w.name}</span> 획득`);
  sfx(880, 0.1, 'triangle', 0.05); buzz(w.rarity >= 2 ? [20, 40, 40] : 15);
  const slot = slotOf(w), cur = slot === 'weapon' ? weapon() : worn(slot);
  w.fresh = true;
  if (cur && power(w) <= power(cur) * 1.15) return;
  // 빈 칸이거나, 쓰던 것과 같은 종류이고 채집 능력을 잃지 않을 때만 자동 장착
  if (settings.autoEquip && (!cur || (!cur.lock && w.base === cur.base && (w.gather || 0) >= (cur.gather || 0)))) { delete w.fresh; equip(w.id); toast(`➡️ ${w.name} 자동 장착`); }
  else toast('▲ 지금 장비보다 강하다. 가방에서 비교해 보자');
}
function withHpRatio(change) { // 최대 체력이 바뀌어도 체력 비율은 그대로
  const ratio = state.hp / maxHp();
  change();
  state.hp = Math.max(1, Math.round(maxHp() * ratio));
}
function equip(id) {
  const w = state.items.find(i => i.id === id), slot = slotOf(w);
  withHpRatio(() => { state[SLOT_KEY[slot]] = id; });
  refreshHero();
}
function unequip(slot) { withHpRatio(() => { state[SLOT_KEY[slot]] = null; }); refreshHero(); }

// ============================================================
// 퍼즐 (유적의 수정)
// ============================================================
function lightCrystal(c) {
  if (state.shrineDone) return;
  if (c.lit <= 0) sfx(880 + crystals.indexOf(c) * 220, 0.3, 'sine', 0.06);
  c.lit = 7;
  if (crystals.every(k => k.lit > 0)) {
    state.shrineDone = true;
    toast('🗿 유적이 깨어났다! 제단에 상자가 나타났다', '#9fe8ff');
    revealShrineChest();
    [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => sfx(f, 0.25, 'sine', 0.06), i * 140));
  }
}
function revealShrineChest() {
  shrineChest.mesh.visible = true;
  if (!shrineChest.col) shrineChest.col = addStatic(shrineChest.x, shrineChest.z, 0.7);
  crystals.forEach(c => { c.lit = 999; });
}
function updateCrystals(dt) {
  for (const c of crystals) {
    if (c.lit > 0 && !state.shrineDone) c.lit -= dt;
    const on = c.lit > 0;
    const pulse = on && c.lit < 2.5 && !state.shrineDone ? (Math.sin(c.lit * 20) > 0 ? 1 : 0.2) : 1;
    c.cm.emissive.setHex(on ? 0x55e0ff : 0x000000);
    c.cm.emissiveIntensity = pulse;
    c.cm.color.setHex(on ? 0xaaf0ff : 0x4a5a6a);
    c.c.rotation.y += dt * (on ? 3 : 0.5);
    c.c.position.y = 1.4 + Math.sin(performance.now() / 500 + c.x) * 0.1;
  }
}

// ============================================================
// 상자 / 건축
// ============================================================
function openChest(c) {
  c.opened = true;
  state.openedChests.push(c.id);
  player.face = Math.atan2(c.x - player.pos.x, c.z - player.pos.z);
  player.mesh.userData.anim.once('Interact', 1.4, 0.1, 0.5);
  sfx(600, 0.15, 'triangle', 0.05); setTimeout(() => sfx(900, 0.25, 'triangle', 0.05), 150);
  if (c.id === 'shrine') {
    state.shrineChestOpened = true; state.glider = true;
    toast('🪂 <b>활공 날개</b>를 얻었다! 공중에서 ⬆️를 누르고 있으면 활공한다', '#ffd84a');
    dropItem(c.mesh.position, makeWeapon(state.level + 2, 3));
  } else {
    dropGold(c.mesh.position, c.golden ? randi(80, 140) : randi(20, 45));
    dropItem(c.mesh.position, c.golden ? makeWeapon(state.level + 2, 3) : makeGear(state.level, Math.max(1, rollRarity(1))));
    if (!c.golden) addRes('potion', 1, c.mesh.position);
  }
}

// 가방 확장: 단계마다 장비 칸 +10
const BAG_UP = [{ hide: 6, fiber: 6 }, { hide: 12, fiber: 10, ore: 6 }, { hide: 20, fiber: 16, ore: 14, bone: 8 }];
const bagCap = () => 30 + state.bagLv * 10; // 장비 칸. 재료와 음식은 칸을 차지하지 않는다
const RECIPES = [
  { id: 'grill', name: '🍢 구운 생선', desc: MEALS.grill.desc, cost: { fish: 1 }, cook: true },
  { id: 'soup', name: '🍲 당근 수프', desc: MEALS.soup.desc, cost: { carrot: 2, berry: 1 }, cook: true },
  { id: 'pie', name: '🥧 호박 파이', desc: MEALS.pie.desc, cost: { pumpkin: 1, berry: 2 }, cook: true },
  { id: 'feast', name: '🍱 황금 잉어 정식', desc: MEALS.feast.desc, cost: { goldfish: 1, carrot: 1 }, cook: true },
  { id: 'campfire', name: '🔥 모닥불', desc: '주변 체력 회복, 몬스터가 다가오지 못함', cost: { wood: 5, stone: 3 }, build: true },
  { id: 'fence', name: '🪵 나무 울타리', desc: '마을 꾸미기 / 길막기', cost: { wood: 2 }, build: true },
  { id: 'flower', name: '🌷 꽃 화분', desc: '마을을 화사하게', cost: { berry: 1, stone: 1 }, build: true },
  { id: 'lantern', name: '🏮 가로등', desc: '밤길을 밝혀준다', cost: { wood: 2, stone: 2 }, build: true },
  { id: 'storage', name: '📦 보관함', desc: '어느 보관함을 열어도 내용물은 같다', cost: { wood: 15, ore: 3 }, build: true },
  { id: 'field', name: '🌱 텃밭', desc: '씨앗을 심어 기른다. 게임을 꺼도 자란다', cost: { wood: 6, stone: 2 }, build: true },
  { id: 'hut', name: '🏠 작은 오두막', desc: '새로운 부활 지점이 된다', cost: { wood: 25, stone: 15 }, build: true },
  { id: 'potion', name: '🧪 회복 물약', desc: '체력을 크게 회복', cost: { berry: 3 } },
  { id: 'bag', get name() { return `🎒 가방 확장 ${state.bagLv + 1}단계`; }, get desc() { return `장비 칸 ${bagCap()} → ${bagCap() + 10}`; }, get cost() { return BAG_UP[state.bagLv]; }, done: () => state.bagLv >= BAG_UP.length },
  { id: 'axe', name: '🪓 정교한 돌도끼', desc: '채집량이 많은 희귀 도끼', cost: { wood: 8, stone: 10 }, make: () => { const w = makeWeapon(state.level, 2, '도끼'); w.gather += 2; w.name = '정교한 돌도끼'; return w; } },
  { id: 'forge', name: '⚔️ 미스릴 무기', desc: '희귀 무기. 종류는 무작위', cost: { ore: 10, wood: 6, hide: 2 }, make: () => makeWeapon(state.level, 2) },
  { id: 'leather', name: '🥋 튼튼한 가죽옷', desc: '마법 갑옷. 가볍고 빠르다', cost: { hide: 5, fiber: 4 }, make: () => makeWearable('armor', state.level, 1, '가죽옷') },
  { id: 'chain', name: '🥋 정교한 사슬갑옷', desc: '희귀 갑옷. 무난한 방어력', cost: { ore: 8, hide: 4, fiber: 2 }, make: () => makeWearable('armor', state.level, 2, '사슬갑옷') },
  { id: 'plate', name: '🥋 정교한 판금갑옷', desc: '희귀 갑옷. 단단하지만 느려진다', cost: { ore: 14, hide: 3, bone: 3 }, make: () => makeWearable('armor', state.level, 2, '판금갑옷') },
  { id: 'ring', name: '💍 은 반지', desc: '마법 반지. 치명타 확률 증가', cost: { ore: 4, bone: 2 }, make: () => makeWearable('ring', state.level, 1, '반지') },
  { id: 'signet', name: '💍 금 인장', desc: '희귀 반지. 공격력 증가', cost: { ore: 9, bone: 6 }, make: () => makeWearable('ring', state.level, 2, '인장') },
  { id: 'fweapon', name: '❄️ 서리 수정 무기', desc: '전설 무기. 때린 적을 느리게 한다', cost: { frost: 14, ore: 16, hide: 6 }, done: () => !state.frostSeen, make: () => { const w = makeWeapon(state.level, 3); w.frost = Math.max(w.frost, 3); w.name = `서리 수정 ${w.base}`; return w; } },
  { id: 'farmor', name: '❄️ 서리 수정 갑옷', desc: '전설 갑옷. 종류는 무작위', cost: { frost: 14, hide: 14, fiber: 10 }, done: () => !state.frostSeen, make: () => { const w = makeWearable('armor', state.level, 3); w.name = `서리 수정 ${w.base}`; return w; } },
  { id: 'fring', name: '❄️ 서리 수정 반지', desc: '전설 반지. 종류는 무작위', cost: { frost: 12, ore: 10, bone: 8 }, done: () => !state.frostSeen, make: () => { const w = makeWearable('ring', state.level, 3); w.name = `서리 수정 ${w.base}`; return w; } },
  { id: 'sweapon', name: '🔶 태양석 무기', desc: '전설 무기. 때린 적을 불태운다', cost: { sun: 16, ore: 20, hide: 8 }, done: () => !state.sandSeen, make: () => { const w = makeWeapon(state.level + 2, 3); w.fire = Math.max(w.fire, 12); w.name = `태양석 ${w.base}`; return w; } },
  { id: 'sarmor', name: '🔶 태양석 갑옷', desc: '전설 갑옷. 종류는 무작위', cost: { sun: 16, hide: 18, fiber: 14 }, done: () => !state.sandSeen, make: () => { const w = makeWearable('armor', state.level + 2, 3); w.name = `태양석 ${w.base}`; return w; } },
  { id: 'sring', name: '🔶 태양석 반지', desc: '전설 반지. 종류는 무작위', cost: { sun: 14, ore: 14, bone: 10 }, done: () => !state.sandSeen, make: () => { const w = makeWearable('ring', state.level + 2, 3); w.name = `태양석 ${w.base}`; return w; } },
];
const costText = c => Object.entries(c).map(([k, v]) => `${RES_ICON[k]}${v}`).join(' ');
const canAfford = c => Object.entries(c).every(([k, v]) => state.res[k] >= v);
const pay = c => Object.entries(c).forEach(([k, v]) => (state.res[k] -= v));
const canCook = () => fireNear(player.pos.x, player.pos.z, 5) || (state.town.inn && Math.hypot(player.pos.x - TOWN.inn.x, player.pos.z - TOWN.inn.z) < 7);
function craft(r) {
  if (r.done?.() || !canAfford(r.cost) || (r.cook && !canCook())) return;
  if (r.build) { closeAll(); startBuild(r); return; }
  if (r.make && bagFull()) { toast('🎒 가방이 가득 찼다. 장비를 먼저 정리하자', '#ff9a9a'); return; }
  pay(r.cost);
  if (r.id === 'potion' || r.cook) addRes(r.id, 1);
  if (r.make) pickupItem(r.make());
  if (r.id === 'bag') { state.bagLv++; toast(`🎒 가방이 넓어졌다. 장비 칸 ${bagCap()}`); save(); }
  else if (!r.make) toast(`${r.name} 제작 완료`);
  sfx(700, 0.1, 'triangle', 0.05);
}
function startBuild(r) {
  const def = BUILD_DEFS[r.id];
  const ghost = def.build();
  ghost.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.55; } o.castShadow = false; });
  scene.add(ghost);
  buildMode = { recipe: r, ghost, rot: 0, ok: false };
  $('buildHint').classList.remove('hidden');
}
function cancelBuild() {
  if (!buildMode) return;
  scene.remove(buildMode.ghost);
  buildMode = null;
  $('buildHint').classList.add('hidden');
}
function updateBuild() {
  if (!buildMode) return;
  const p = touchMode
    ? new THREE.Vector3(player.pos.x + Math.sin(player.face) * 3, player.pos.y, player.pos.z + Math.cos(player.face) * 3)
    : mouseGround();
  if (!p) return;
  const dx = p.x - player.pos.x, dz = p.z - player.pos.z, d = Math.hypot(dx, dz);
  if (d > 7) { p.x = player.pos.x + dx / d * 7; p.z = player.pos.z + dz / d * 7; }
  p.x = Math.round(p.x * 2) / 2; p.z = Math.round(p.z * 2) / 2;
  const r = BUILD_DEFS[buildMode.recipe.id].r;
  const h = heightAt(p.x, p.z);
  const blocked = h < 0.6 || statics.some(s => (s.ref?.alive ?? true) && Math.hypot(s.x - p.x, s.z - p.z) < (s.space ?? s.r) + r) ||
    Object.entries(TOWN).some(([id, t]) => !state.town[id] && Math.hypot(t.x - p.x, t.z - p.z) < t.r + r) ||
    Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < r + 0.5;
  buildMode.ok = !blocked;
  buildMode.ghost.position.set(p.x, h, p.z);
  buildMode.ghost.rotation.y = buildMode.rot;
  buildMode.ghost.traverse(o => { if (o.material?.emissive) o.material.emissive.setHex(blocked ? 0x880000 : 0x003300); });
}
function placeBuild() {
  if (!buildMode?.ok) { toast('여기에는 지을 수 없어요', '#ff9a9a'); return; }
  const r = buildMode.recipe;
  if (!canAfford(r.cost)) { cancelBuild(); return; }
  pay(r.cost);
  const g = buildMode.ghost.position;
  addStructure({ type: r.id, x: g.x, z: g.z, rot: buildMode.rot }, true);
  sfx(330, 0.1, 'square', 0.05); setTimeout(() => sfx(440, 0.1, 'square', 0.05), 90);
  if (!canAfford(r.cost)) cancelBuild();
}
const structures = [];
const fireLights = [];
function addStructure(s, isNew) {
  const def = BUILD_DEFS[s.type];
  const m = outline(def.build());
  m.position.set(s.x, heightAt(s.x, s.z), s.z);
  m.rotation.y = s.rot;
  scene.add(m);
  const st = addStatic(s.x, s.z, def.walk ? 0 : def.r); st.space = def.r; // space: 다른 건축물이 겹치지 않게 비워 둘 넓이
  const obj = { ...s, mesh: m, src: s };
  structures.push(obj);
  if (s.type === 'campfire' && fireLights.length < 6) {
    const L = new THREE.PointLight(0xff9a3a, 0, 14, 1.6); L.position.set(s.x, m.position.y + 1.2, s.z); scene.add(L); fireLights.push(L); obj.light = L;
  }
  if (isNew) {
    state.structures.push(s);
    toast(`${def.name}을(를) 지었다`);
    if (s.type === 'hut') { state.spawn = { x: s.x, z: s.z + 3 }; toast('🏠 이제 이곳에서 부활합니다'); }
  }
}
function fireNear(x, z, r) {
  return structures.some(s => s.type === 'campfire' && Math.hypot(s.x - x, s.z - z) < r) || FIRES.some(s => Math.hypot(s.x - x, s.z - z) < r);
}

// ============================================================
// 주민 & 퀘스트
// ============================================================
function buildSena() { const g = buildHero(); dressHero(g, null, { head: 4, helm: true }); return g; }
// 마을 건물: 게시판에서 재료를 모아 지으면 새 주민이 이사 온다
const TOWN = {
  farm: { name: '씨앗 가게', icon: '🌱', who: '두리', x: 9.5, z: 11, r: 2.6, rot: -2.5, gold: 100, cost: { wood: 30, stone: 15 }, model: ['home_A', 4.4], desc: '두리가 이사 와 씨앗을 팔고 농작물을 비싸게 사 준다' },
  inn: { name: '여관', icon: '🍲', who: '하나', x: -6, z: 15.5, r: 3, rot: 2.8, gold: 250, cost: { wood: 50, stone: 30, fiber: 15 }, model: ['tavern', 4.2], desc: '하나가 요리를 팔고, 아침까지 쉴 수 있다' },
  guild: { name: '대장장이 조합', icon: '🔨', who: '무쇠', x: 16.6, z: 6, r: 2.6, rot: -1.9, gold: 500, cost: { wood: 60, ore: 25, hide: 15 }, model: ['blacksmith', 3.6], desc: '무쇠가 희귀 장비를 팔고, 강화 성공률이 10% 오른다' },
};
const TOWN_FOLK = {
  farm: () => ({ id: 'duri', name: '두리', mesh: makeChar('Rogue', { scale: 0.76 }), lines: ['흙냄새가 참 좋지?', '물을 한 번 주면 훨씬 빨리 자라!', '밭은 네가 자는 동안에도 자란단다.'] }),
  inn: () => ({ id: 'hana', name: '하나', mesh: makeChar('Barbarian', { scale: 0.74 }), lines: ['어서 와! 배고프지?', '든든히 먹고 가면 싸움이 한결 쉬워.', '밤바다에서는 황금 잉어가 더 잘 낚인대.'] }),
  guild: () => ({ id: 'musoe', name: '무쇠', mesh: makeChar('Barbarian', { scale: 0.82, tint: 0xd8b48a }), lines: ['좋은 쇠는 거짓말을 안 해.', '+6부터는 서리 수정이 필요하지.', '아끼는 장비는 꼭 강화해 둬.'] }),
};
const BOARD = { x: 4.5, z: 7 };
const townProps = {};
function raiseTown(id) {
  const t = TOWN[id];
  if (townProps[id]) { scene.remove(townProps[id]); townProps[id] = null; }
  for (let i = structures.length - 1; i >= 0; i--) { // 예전에 지어 둔 것이 자리를 막고 있으면 치우고 재료를 돌려준다
    const o = structures[i];
    if (Math.hypot(o.x - t.x, o.z - t.z) > t.r + BUILD_DEFS[o.type].r) continue;
    scene.remove(o.mesh); structures.splice(i, 1); state.structures.splice(state.structures.indexOf(o.src), 1);
    const k = statics.findIndex(q => q.x === o.x && q.z === o.z); if (k >= 0) statics.splice(k, 1);
    for (const [r, v] of Object.entries(RECIPES.find(r => r.id === o.type).cost)) state.res[r] += v;
  }
  const m = propModel(t.model[0], { scale: t.model[1], ol: COARSE ? 0 : 0.008 });
  m.position.set(t.x, heightAt(t.x, t.z) - 0.05, t.z); m.rotation.y = t.rot; scene.add(m); addStatic(t.x, t.z, t.r);
  const lb = makeLabel(`${t.icon} ${t.name}`, '#fff3d6', 36); lb.position.set(t.x, m.position.y + 6.2, t.z); scene.add(lb);
  const a = Math.atan2(-t.x, -t.z), home = new THREE.Vector3(t.x + Math.sin(a) * (t.r + 2.2), 0, t.z + Math.cos(a) * (t.r + 2.2));
  const n = { ...TOWN_FOLK[id](), home, pos: home.clone(), roam: 1.6 };
  npcs.push(n); setupNpc(n);
}
function placeTown() {
  const y = heightAt(BOARD.x, BOARD.z), g = new THREE.Group();
  for (const x of [-0.8, 0.8]) g.add(mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.9, 6), mat(0x6b4423), x, 0.95, 0));
  g.add(mesh(new THREE.BoxGeometry(1.9, 1.1, 0.1), mat(0xa9784a), 0, 1.35, 0));
  for (const [x, yy, c] of [[-0.5, 1.45, 0xfff3d6], [0.05, 1.3, 0xffe08a], [0.55, 1.5, 0xd6f0ff]]) g.add(mesh(new THREE.BoxGeometry(0.4, 0.5, 0.03), mat(c), x, yy, 0.07));
  g.add(mesh(new THREE.BoxGeometry(2.2, 0.12, 0.5), mat(0xc0563c), 0, 2, 0));
  g.position.set(BOARD.x, y, BOARD.z); g.rotation.y = Math.PI + 0.3; scene.add(outline(g)); addStatic(BOARD.x, BOARD.z, 0.7);
  for (const [id, t] of Object.entries(TOWN)) { // 빈 터
    if (state.town[id]) { raiseTown(id); continue; }
    const p = new THREE.Group();
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.add(mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.7, 5), mat(0x8a5a30), x * t.r * 0.8, 0.3, z * t.r * 0.8));
    p.add(mesh(new THREE.BoxGeometry(1.3, 0.6, 0.08), mat(0xb98a58), 0, 0.95, 0), mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 5), mat(0x6b4423), 0, 0.4, 0));
    const lb = makeLabel(`${t.icon} 빈 터`, '#fff3d6', 32); lb.scale.multiplyScalar(0.8); lb.position.y = 1.8; p.add(lb);
    p.position.set(t.x, heightAt(t.x, t.z), t.z); scene.add(p); townProps[id] = p;
  }
}
// 꾸미기 점수: 마을에 놓은 꽃 · 울타리 · 가로등이 많을수록 의뢰 보상이 오른다
const charm = () => Math.min(50, structures.filter(s => ['flower', 'fence', 'lantern'].includes(s.type) && Math.hypot(s.x, s.z) < 26).length * 2 + Object.keys(state.town).length * 5);
const JOBS = [
  { kind: 'kill', key: 'slime', n: 8, lv: 1 }, { kind: 'kill', key: 'skeleton', n: 6, lv: 2 }, { kind: 'kill', key: 'wolf', n: 6, lv: 8, frost: true }, { kind: 'kill', key: 'frostslime', n: 7, lv: 8, frost: true },
  { kind: 'kill', key: 'cactling', n: 8, lv: 14, sand: true }, { kind: 'kill', key: 'mummy', n: 6, lv: 14, sand: true },
  { kind: 'give', key: 'wood', n: 20, lv: 1 }, { kind: 'give', key: 'stone', n: 14, lv: 1 }, { kind: 'give', key: 'fish', n: 3, lv: 1 }, { kind: 'give', key: 'carrot', n: 4, lv: 2 }, { kind: 'give', key: 'ore', n: 8, lv: 4 },
];
const jobHave = j => j.kind === 'kill' ? state.kills[j.key] - j.base : state.res[j.key];
const jobText = j => j.kind === 'kill' ? `${ETYPES[j.key].name || j.key} ${j.n}마리 처치` : `${RES_ICON[j.key]} ${RES_INFO[j.key].name} ${j.n}개 가져오기`;
const jobGold = () => Math.round((50 + state.level * 14) * (1 + charm() / 100));
function openBoard() {
  const j = state.job, btns = [];
  let text = `꾸미기 점수 ${charm()} (의뢰 보상 +${charm()}%) · 끝낸 의뢰 ${state.jobs}개\n`;
  if (j) {
    const ok = jobHave(j) >= j.n;
    text += `하고 있는 의뢰: ${jobText(j)} (${Math.min(jobHave(j), j.n)}/${j.n})`;
    if (ok) btns.push([`✅ 보상 받기 🪙 ${jobGold()}`, finishJob]);
    btns.push(['의뢰 그만두기', () => { state.job = null; save(); openBoard(); }]);
  } else {
    text += '어떤 의뢰를 맡을까? 다섯 번째마다 희귀 장비를 받는다.';
    const day = Math.floor(state.jobs * 7 + state.level), can = JOBS.filter(q => q.lv <= state.level && (!q.frost || state.frostSeen) && (!q.sand || state.sandSeen));
    for (let i = 0; i < Math.min(3, can.length); i++) { const q = can[(day + i * (can.length > 3 ? 2 : 1)) % can.length]; btns.push([jobText(q), () => { state.job = { kind: q.kind, key: q.key, n: q.n, base: q.kind === 'kill' ? state.kills[q.key] : 0 }; toast(`📋 의뢰: ${jobText(q)}`, '#ffd84a'); closeAll(); save(); }]); }
  }
  for (const [id, t] of Object.entries(TOWN)) if (!state.town[id]) btns.push([`${t.icon} ${t.name} 짓기`, () => openTown(id)]);
  btns.push(['닫기', closeAll]);
  openDialog('마을 게시판', text, btns);
}
function finishJob() {
  const j = state.job; if (!j || jobHave(j) < j.n) return;
  const g = jobGold();
  if (j.kind === 'give') state.res[j.key] -= j.n;
  state.gold += g; state.job = null; state.jobs++;
  gainXp(30 + state.level * 12); toast(`📋 의뢰 완료! +${g}🪙`, '#8be36b'); sound('level');
  if (state.jobs % 5 === 0) giveGear(makeGear(state.level + 1, 2));
  save(); openBoard();
}
function openTown(id) {
  const t = TOWN[id], cost = { ...t.cost }, ok = canAfford(cost) && state.gold >= t.gold;
  openDialog(`${t.icon} ${t.name}`, `${t.desc}.\n필요한 것: 🪙 ${state.gold}/${t.gold}  ${Object.entries(cost).map(([k, v]) => `${RES_ICON[k]} ${state.res[k]}/${v}`).join('  ')}`,
    [...(ok ? [['짓기', () => { pay(cost); state.gold -= t.gold; state.town[id] = true; raiseTown(id); closeAll(); ring(new THREE.Vector3(t.x, heightAt(t.x, t.z), t.z), 5, 0xffe08a); toast(`🎉 ${t.name}이 생기고 <b>${t.who}</b>가 이사 왔다!`, '#8be36b'); sound('forge'); save(); }]] : []), ['돌아가기', openBoard]]);
}
function townTalk(n, btns) { // 새 주민이 해 주는 일
  const say = t => { $('dText').textContent = t; }, buy = (label, gold, fn) => btns.push([`${label} (${gold}🪙)`, () => { if (state.gold < gold) { say('골드가 조금 모자라네.'); return; } if (fn() === false) return; state.gold -= gold; sfx(900, 0.08, 'square', 0.04); save(); }]);
  if (n.id === 'duri') {
    buy('🌱 당근 씨앗 3개', 12, () => { addRes('seedc', 3); say('잘 키워 봐!'); }); buy('🌰 호박 씨앗 2개', 24, () => { addRes('seedp', 2); say('호박은 느긋하게 기다려야 해.'); });
    btns.push(['🥕 농작물 · 물고기 팔기', () => { let g = 0; for (const k of ['carrot', 'pumpkin', 'fish', 'goldfish']) { g += Math.round(state.res[k] * RES_INFO[k].price * 1.5); state.res[k] = 0; } state.gold += g; say(g ? `싱싱한데! 모두 ${g}🪙에 살게.` : '팔 만한 게 없네.'); if (g) save(); }]);
  }
  if (n.id === 'hana') {
    buy('🍢 구운 생선', 30, () => { addRes('grill', 1); say('방금 구웠어!'); }); buy('🥧 호박 파이', 70, () => { addRes('pie', 1); say('든든할 거야.'); });
    buy('🛏️ 아침까지 쉬기', 10, () => { state.time = 0.28; state.hp = maxHp(); closeAll(); $('fade').classList.add('on'); setTimeout(() => $('fade').classList.remove('on'), 700); toast('🌅 푹 쉬었다'); });
  }
  if (n.id === 'musoe') { const g = 200 + state.level * 40; buy('⚔️ 희귀 장비 하나', g, () => { if (bagFull()) { say('가방부터 비우고 와.'); return false; } giveGear(makeGear(state.level, 2)); say('내가 만든 거야. 아껴 써.'); }); }
}
const npcs = [
  { id: 'moko', name: '모코', mesh: buildMoko(), home: new THREE.Vector3(-6, 0, -3), pos: new THREE.Vector3(-6, 0, -3),
    lines: ['오늘도 바람이 기분 좋네~ 뭉실뭉실.', '밤에는 숲이 위험해. 모닥불 곁에 있으면 몬스터가 못 다가와!', '나무는 도끼로 베면 더 많이 나온대.', '마을에 꽃을 심으면 다들 좋아할 거야!'] },
  { id: 'pio', name: '피오', mesh: buildPio(), home: new THREE.Vector3(6, 0, -4), pos: new THREE.Vector3(6, 0, -4),
    lines: ['삐릿! 서쪽 유적에는 오래된 수정이 잠들어 있대.', '북동쪽 산꼭대기엔 파란 보물상자가 있어. 근데 골렘이 지키고 있지…', '빛나는 기둥이 보이면 좋은 장비라는 뜻이야!', '높은 곳에서 날개를 펴면 멀리 날 수 있을 텐데~'] },
  { id: 'sena', name: '세나', mesh: buildSena(), home: new THREE.Vector3(FCAMP.x + 2, 0, FCAMP.z - 1), pos: new THREE.Vector3(FCAMP.x + 2, 0, FCAMP.z - 1),
    lines: ['눈늑대는 몸을 웅크린 다음에 달려들어. 그때 옆으로 굴러!', '주술사는 멀리서 얼음을 쏴. 나무나 바위 뒤로 숨으면 막을 수 있어.', '푸른 수정을 캐면 전설 장비를 만들 수 있어.', '이 모닥불은 절대 꺼지지 않아. 추우면 언제든 쉬어 가.'] },
  { id: 'raon', name: '라온', mesh: makeChar('Rogue_Hood', { scale: 0.78 }), home: new THREE.Vector3(SCAMP.x + 2, 0, SCAMP.z + 1), pos: new THREE.Vector3(SCAMP.x + 2, 0, SCAMP.z + 1),
    lines: ['전갈에게 찔리면 독이 퍼져. 물약을 마시면 바로 나아.', '선인장 슬라임은 가까이서 때리면 따가워. 번개나 서리 폭발이 편하지.', '서쪽 오아시스에서는 낚시도 할 수 있어.', '모래가 울리면 발밑을 봐. 붉은 원에서 얼른 나와!'] },
];
function setupNpc(n) {
  scene.add(n.mesh);
  n.label = makeLabel(n.name, '#fff8e7', 36); scene.add(n.label);
  n.mark = makeLabel('!', '#ffd84a', 64); n.mark.scale.multiplyScalar(1.3); scene.add(n.mark);
  n.target = n.home.clone(); n.wait = 0; n.t = rand(0, 5);
}
npcs.forEach(setupNpc);
const QUESTS = [
  { giver: 'moko', title: '집 지을 나무', goal: '나무 10개 모아오기',
    intro: '안녕! 너 처음 보는 얼굴이네? 나는 모코야.\n집을 고치려는데 나무가 모자라… 나무 10개만 구해줄래?\n(나무를 공격하면 목재를 얻을 수 있어)',
    progress: () => `${Math.min(state.res.wood, 10)}/10`, done: () => state.res.wood >= 10,
    finish: () => { state.res.wood -= 10; state.gold += 60; addRes('potion', 2); return '우와, 고마워! 이건 보답이야.\n🪙 60, 🧪 물약 2개'; } },
  { giver: 'moko', title: '슬라임 소탕', goal: '슬라임 6마리 처치', base: () => state.kills.slime,
    intro: '요즘 마을 밖에 슬라임이 너무 많아졌어.\n6마리만 혼내줄 수 있어?',
    progress: q => `${Math.min(state.kills.slime - state.questBase, 6)}/6`, done: () => state.kills.slime - state.questBase >= 6,
    finish: () => { giveGear(makeWeapon(state.level, 1, '검')); state.gold += 40; return '대단해! 우리 할아버지가 쓰던 검이야. 가져가!'; } },
  { giver: 'pio', title: '따뜻한 마을', goal: '모닥불 하나 짓기 (🔨 제작)',
    intro: '삐릿! 밤마다 너무 추워…\n나무 5개랑 돌 3개로 모닥불을 지어줄래? 위쪽 🔨 버튼을 누르면 제작할 수 있어!',
    progress: () => '', done: () => structures.some(s => s.type === 'campfire'),
    finish: () => { addRes('berry', 6); state.gold += 50; return '따뜻하다~ 고마워! 열매 좀 가져가. 🍓x6'; } },
  { giver: 'pio', title: '잊혀진 유적', goal: '서쪽 유적의 수정 3개를 동시에 밝히고 상자 열기', at: () => SHRINE,
    intro: '서쪽에 오래된 유적이 있어.\n세 개의 수정을 동시에 빛나게 하면 문이 열린대!\n수정은 금방 꺼지니까 빠르게 쳐야 해. (🌀 회오리도 써봐!)',
    progress: () => (state.shrineDone ? '상자를 열자' : ''), done: () => state.shrineChestOpened,
    finish: () => { state.gold += 120; return '그게 전설의 날개구나!\n산꼭대기에서 뛰어내려 활공해봐! 🪙 120'; } },
  { giver: 'moko', title: '산의 수호자', goal: '북동쪽 산의 바위 골렘 처치 (Lv 7)', at: () => PEAK, base: () => state.kills.golem,
    intro: '이제 너라면 할 수 있을 거야.\n북동쪽 산의 바위 골렘을 쓰러뜨려 줘. 정말 강하니까 레벨을 올리고 가!',
    progress: () => '', done: () => state.kills.golem - state.questBase >= 1,
    finish: () => { giveGear(makeWeapon(state.level + 1, 3)); state.gold += 300; return '너는 이 섬의 영웅이야!\n이 전설의 무기를 받아줘. 🪙 300'; } },
  { giver: 'pio', to: 'sena', title: '바다 건너의 불빛', goal: '북쪽 나루에서 배를 타고 서리 섬의 세나 만나기', at: () => inFrost(player.pos.z) ? FCAMP : BOATS[0].dock,
    intro: '삐릿! 북쪽 바다 건너에 불빛이 보여!\n거기엔 눈 덮인 섬이 있대. 북쪽 나루의 배를 고쳐 뒀으니 타고 가 봐.\n몬스터가 레벨 8은 넘으니까 갑옷이랑 물약을 꼭 챙겨!',
    progress: () => '', done: () => state.frostSeen,
    finish: () => { addRes('potion', 3); return '바다를 건너온 사람은 정말 오랜만이야! 나는 세나.\n여긴 눈늑대가 많으니 이걸 가져가. 🧪 물약 3개'; } },
  { giver: 'sena', title: '눈늑대 무리', goal: '눈늑대 5마리 처치', base: () => state.kills.wolf,
    intro: '밤마다 눈늑대가 야영지 앞까지 내려와.\n5마리만 쫓아내 줄래? 웅크리면 곧 달려든다는 뜻이니까 옆으로 굴러!',
    progress: () => `${Math.min(state.kills.wolf - state.questBase, 5)}/5`, done: () => state.kills.wolf - state.questBase >= 5,
    finish: () => { giveGear(makeWearable('armor', state.level + 1, 2)); state.gold += 150; return '오늘 밤은 푹 자겠다! 내가 아끼던 갑옷이야. 🪙 150'; } },
  { giver: 'sena', title: '푸른 수정', goal: '서리 수정 10개 모아오기',
    intro: '섬 곳곳에 푸른 수정이 자라고 있어.\n10개만 모아 줘. 반지로 만들어 줄게!',
    progress: () => `${Math.min(state.res.frost, 10)}/10`, done: () => state.res.frost >= 10,
    finish: () => { state.res.frost -= 10; const w = makeWearable('ring', state.level + 1, 3); w.name = `서리 수정 ${w.base}`; giveGear(w); return '자, 완성! 손가락이 조금 시원할 거야.\n남은 수정으로는 🔨에서 전설 장비를 만들 수 있어.'; } },
  { giver: 'sena', title: '서리 거인', goal: '섬 북쪽 얼음 터의 서리 거인 처치 (Lv 13)', base: () => state.kills.giant, at: () => FBOSS,
    intro: '이 섬이 얼어붙은 건 북쪽의 서리 거인 때문이야.\n바닥이 붉게 변하면 내려찍는다는 뜻이야. 뛰어오르거나 구르면서 빠져나와!',
    progress: () => '', done: () => state.kills.giant - state.questBase >= 1,
    finish: () => { const w = makeWeapon(state.level + 2, 3); w.frost = 3; w.name = `서리 거인의 ${w.base}`; giveGear(w); state.gold += 600; return '정말 거인을 쓰러뜨렸어?! 두 섬의 영웅이네.\n거인의 힘이 담긴 무기야. 🪙 600'; } },
  { giver: 'pio', to: 'raon', title: '남쪽의 모래바람', goal: '남쪽 나루에서 배를 타고 볕모래 섬의 라온 만나기', at: () => inSand(player.pos.z) ? SCAMP : inFrost(player.pos.z) ? BOATS[1].dock : BOATS[2].dock,
    intro: '삐릿! 이번엔 남쪽에서 모래바람이 불어와.\n남쪽 나루의 돛을 새로 달아 뒀어. 몬스터가 레벨 14는 넘으니까\n장비를 강화하고 요리도 챙겨 가!',
    progress: () => '', done: () => state.sandSeen,
    finish: () => { addRes('potion', 5); return '이 더위에 여기까지 오다니! 나는 라온, 사막 길잡이야.\n우선 목부터 축여. 🧪 물약 5개'; } },
  { giver: 'raon', title: '독침 주의', goal: '붉은 전갈 6마리 처치', base: () => state.kills.scorpion,
    intro: '붉은 전갈이 길목마다 숨어 있어.\n6마리만 처리해 줄래? 독에 걸리면 물약을 마셔!',
    progress: () => `${Math.min(state.kills.scorpion - state.questBase, 6)}/6`, done: () => state.kills.scorpion - state.questBase >= 6,
    finish: () => { giveGear(makeWearable('ring', state.level + 1, 2)); state.gold += 350; return '이제 길이 좀 안전해졌어. 고마워! 🪙 350'; } },
  { giver: 'raon', title: '태양을 품은 돌', goal: '태양석 12개 모아오기',
    intro: '주황색으로 빛나는 돌을 봤어? 태양석이야.\n12개만 모아 줘. 갑옷에 녹여 줄게!',
    progress: () => `${Math.min(state.res.sun, 12)}/12`, done: () => state.res.sun >= 12,
    finish: () => { state.res.sun -= 12; const w = makeWearable('armor', state.level + 2, 3); w.name = `태양석 ${w.base}`; giveGear(w); return '봐, 한낮의 해처럼 빛나지?\n남은 태양석으로는 🔨에서 더 만들 수 있어.'; } },
  { giver: 'raon', title: '모래 폭군', goal: '섬 남쪽 붉은 터의 모래 폭군 처치 (Lv 20)', base: () => state.kills.worm, at: () => SBOSS,
    intro: '이 섬이 사막이 된 건 땅속의 모래 폭군 때문이야.\n녀석이 땅속으로 숨으면 발밑에 붉은 원이 생겨. 얼른 빠져나와!',
    progress: () => '', done: () => state.kills.worm - state.questBase >= 1,
    finish: () => { const w = makeWeapon(state.level + 3, 3); w.fire = Math.max(w.fire, 18); w.name = `폭군을 벤 ${w.base}`; giveGear(w); state.gold += 1500; return '해냈구나! 세 섬에 평화가 왔어.\n이 무기는 이제 네 거야. 🪙 1500'; } },
];
function giveGear(w) { // 가방이 가득 차면 보관함으로
  if (!bagFull()) { pickupItem(w); return; }
  state.store.push(w); toast(`🎒 가방이 가득 차서 ${w.name}을(를) 보관함에 넣었다`, '#ffd84a');
}
const npcName = id => npcs.find(n => n.id === id).name;
const turnIn = q => q.to || q.giver; // 완료를 알릴 주민
function currentQuest() { return QUESTS[state.quest]; }
function talk(n) {
  const q = currentQuest();
  const btns = [];
  n.mesh.userData.anim.once('Interact', 1.2, 0.15);
  let text = pick(n.lines);
  if (q && (state.questActive ? turnIn(q) : q.giver) === n.id) {
    if (!state.questActive) {
      text = q.intro;
      btns.push(['좋아!', () => { state.questActive = true; state.questBase = q.base ? q.base() : 0; toast(`📜 퀘스트 시작: ${q.title}`, '#ffd84a'); closeAll(); }]);
    } else if (q.done()) {
      text = q.finish();
      state.quest++; state.questActive = false;
      n.mesh.userData.anim.once('Cheer', 1, 0.15); player.mesh.userData.anim.once('Cheer', 1, 0.15);
      toast(`✅ 퀘스트 완료: ${q.title}`, '#8be36b');
      gainXp(60 * state.quest);
      sfx(660, 0.15, 'triangle', 0.06); setTimeout(() => sfx(990, 0.25, 'triangle', 0.06), 150);
    } else text = `${q.goal}… 부탁할게! ${q.progress(q)}`;
  } else if (!q) text = { moko: '섬이 평화로워졌어. 언제든 놀러 와!', pio: '삐릿~ 너는 우리의 영웅이야!', sena: '눈이 그치면 이 섬에도 꽃이 필 거야.', raon: '모래바람이 잦아들었어. 곧 비가 올지도 몰라.' }[n.id] || text;
  townTalk(n, btns);
  if (n.id === 'moko') btns.push(['🌱 당근 씨앗 (5🪙)', () => { const ok = state.gold >= 5; if (ok) { state.gold -= 5; addRes('seedc', 1); sfx(900, 0.08, 'square', 0.04); } $('dText').textContent = ok ? '텃밭에 심으면 금방 자라!' : '음… 골드가 조금 모자라네.'; }]);
  if (['moko', 'sena', 'raon'].includes(n.id)) btns.push(['🧪 물약 구매 (25🪙)', () => {
    if (state.gold >= 25) { state.gold -= 25; addRes('potion', 1); sfx(900, 0.08, 'square', 0.04); $('dText').textContent = '매번 고마워~ 또 와!'; }
    else $('dText').textContent = '음… 골드가 조금 모자라네.';
  }]);
  if (!['moko', 'duri', 'hana'].includes(n.id)) btns.push(['💰 낡은 장비 팔기', () => {
    const sell = state.items.filter(isJunk);
    if (!sell.length) { $('dText').textContent = '팔 만한 장비가 없네? (희귀 이상과 잠근 장비는 안 팔아)'; return; }
    const g = sell.reduce((s, w) => s + gearPrice(w), 0);
    removeGear(sell); state.gold += g; save();
    $('dText').textContent = `장비 ${sell.length}개를 ${g}🪙에 사줄게!`; sfx(1200, 0.08, 'square', 0.04);
  }]);
  btns.push(['안녕!', closeAll]);
  openDialog(n.name, text, btns);
}
function openDialog(name, text, btns) {
  uiOpen = 'dialog';
  $('dialog').classList.remove('hidden');
  $('dName').textContent = name; $('dText').textContent = text;
  const box = $('dBtns'); box.innerHTML = '';
  for (const [label, fn] of btns) { const b = document.createElement('button'); b.textContent = label; b.onclick = fn; box.appendChild(b); }
}
function updateNpcs(dt) {
  for (const n of npcs) {
    n.t += dt;
    const talking = uiOpen === 'dialog' && $('dName').textContent === n.name;
    const dp = Math.hypot(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
    let moving = false;
    if (talking || dp < 3) {
      n.face = Math.atan2(player.pos.x - n.pos.x, player.pos.z - n.pos.z);
    } else {
      n.wait -= dt;
      const dx = n.target.x - n.pos.x, dz = n.target.z - n.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.3) { n.pos.x += dx / d * 1.4 * dt; n.pos.z += dz / d * 1.4 * dt; n.face = Math.atan2(dx, dz); moving = true; }
      else if (n.wait <= 0) { n.wait = rand(2, 6); { const r = n.roam || 4; n.target.set(n.home.x + rand(-r, r), 0, n.home.z + rand(-r, r)); }; }
    }
    n.pos.y = heightAt(n.pos.x, n.pos.z);
    n.mesh.position.copy(n.pos);
    n.mesh.userData.anim.set(moving ? 'Walking_A' : 'Idle', 0.25, moving ? 0.95 : 1);
    n.mesh.userData.anim.update(dt);
    n.mesh.rotation.y = lerpAngle(n.mesh.rotation.y, n.face || 0, dt * 8);
    n.label.position.set(n.pos.x, n.pos.y + 2.5, n.pos.z);
    const q = currentQuest();
    n.mark.visible = !!q && (state.questActive ? turnIn(q) === n.id && q.done() : q.giver === n.id);
    n.mark.material.color.setHex(state.questActive ? 0x8be36b : 0xffffff);
    n.mark.position.set(n.pos.x, n.pos.y + 3.2 + Math.sin(n.t * 3) * 0.15, n.pos.z);
    // 플레이어와 겹치지 않게
    if (dp < 1.0 && dp > 0.001) { player.pos.x += (player.pos.x - n.pos.x) / dp * (1 - dp); player.pos.z += (player.pos.z - n.pos.z) / dp * (1 - dp); }
  }
}

// ============================================================
// 상호작용
// ============================================================
const boatReady = b => b?.sand ? state.sandSeen || state.quest > 9 || (state.quest === 9 && state.questActive) : state.frostSeen || state.quest > 5 || (state.quest === 5 && state.questActive);
let sailing = false;
function sail(b) {
  if (sailing) return;
  if (!boatReady(b)) { toast(b.sand ? '⛵ 돛이 찢어져 있다. 서리 거인을 물리치면 피오가 고쳐 줄지도…' : '⛵ 배가 부서져 있다. 섬의 부탁을 모두 들어주면 누군가 고쳐 줄지도…', '#ffd84a'); return; }
  sailing = true; closeAll(); cancelBuild(); $('fade').classList.add('on'); sfx(300, 0.5, 'sine', 0.05, 200);
  setTimeout(() => {
    sailing = false; $('fade').classList.remove('on');
    if (player.dead) return;
    const to = BOATS[b.to], away = Math.sign(to.dock.z - to.z);
    player.pos.set(to.dock.x, heightAt(to.dock.x, to.dock.z + away * 1.5), to.dock.z + away * 1.5); player.vy = 0; player.face = away > 0 ? 0 : Math.PI;
    camTarget.copy(player.pos); enterRegion();
    if (inFrost(player.pos.z) && !state.frostSeen) { state.frostSeen = true; toast('❄️ <b>서리 섬</b>에 도착했다', '#9fe8ff'); }
    if (inSand(player.pos.z) && !state.sandSeen) { state.sandSeen = true; toast('☀️ <b>볕모래 섬</b>에 도착했다', '#ffd27a'); }
    save();
  }, 700);
}
// 섬을 옮겼을 때: 두고 온 적과 탄환을 치우고, 보이지 않는 풀밭은 그리지 않는다
function enterRegion() {
  const R = regionOf(player.pos.z), sand = R === SAND;
  for (let i = enemies.length - 1; i >= 0; i--) if (!inRegion(enemies[i].pos.z, player.pos.z)) { const e = enemies[i]; e.clear(); if (e.def.boss && !e.dead) bossTimer[e.type] = 0; enemies.splice(i, 1); }
  for (const s of shots) scene.remove(s.m);
  shots.length = 0;
  for (const m of meadow) m.visible = R === MAIN;
  snowfall.visible = R !== MAIN; fireflies.visible = R === MAIN;
  snowU.uCol.value.set(...(sand ? [1, 0.84, 0.55, 0.5] : [1, 1, 1, 0.85])); snowU.uWind.value.set(...(sand ? [7, 0.25, 2] : [1.2, 2, 0.5]));
  water.position.z = R.z;
  for (const c of clouds) c.position.z = c.userData.z + R.z;
}
function nearestInteract() {
  let best = null, bd = 2.4;
  for (const n of npcs) { const d = n.pos.distanceTo(player.pos); if (d < bd + 0.6) { bd = d; best = { kind: 'npc', n, icon: '💬', label: `${n.name}와 대화` }; } }
  for (const o of [...STORAGES, ...structures.filter(s => s.type === 'storage')]) {
    const d = Math.hypot(o.x - player.pos.x, o.z - player.pos.z); if (d < bd) { bd = d; best = { kind: 'storage', icon: '📦', label: '보관함 열기' }; }
  }
  for (const b of BOATS) {
    const d = Math.hypot(b.dock.x - player.pos.x, b.dock.z - player.pos.z) - 1; if (d < bd) { bd = d; best = { kind: 'boat', b, icon: '⛵', label: !boatReady(b) ? '배 살펴보기' : b.go }; }
  }
  for (const c of chests) {
    if (c.opened || !c.mesh.visible) continue;
    const d = Math.hypot(c.x - player.pos.x, c.z - player.pos.z); if (d < bd) { bd = d; best = { kind: 'chest', c, icon: '🎁', label: '상자 열기' }; }
  }
  for (const r of resources) {
    if (r.type !== 'bush' || !r.alive || !r.ripe) continue;
    const d = Math.hypot(r.x - player.pos.x, r.z - player.pos.z); if (d < bd) { bd = d; best = { kind: 'bush', r, icon: '🍓', label: '열매 따기' }; }
  }
  for (const f of structures) if (f.type === 'field') {
    const d = Math.hypot(f.x - player.pos.x, f.z - player.pos.z) - 0.6; if (d >= bd) continue;
    bd = d;
    const g = growth(f.src), left = f.src.crop && Math.ceil((1 - g) * CROPS[f.src.crop].time / 60e3);
    best = { kind: 'field', f, icon: !f.src.crop ? '🌱' : g >= 1 ? RES_ICON[f.src.crop] : f.src.wet ? '⏳' : '💧', label: !f.src.crop ? '씨앗 심기' : g >= 1 ? `${CROPS[f.src.crop].name} 거두기` : f.src.wet ? `${left}분 남음` : '물 주기' };
  }
  { const d = Math.hypot(BOARD.x - player.pos.x, BOARD.z - player.pos.z); if (d < bd) { bd = d; best = { kind: 'board', icon: '📋', label: '마을 게시판' }; } }
  if (player.fish) return { kind: 'reel', icon: player.fish.bite > 0 ? '❗' : '🎣', label: player.fish.bite > 0 ? '당겨!' : '기다리는 중' };
  if (!best) { const spot = fishSpot(); if (spot) best = { kind: 'fish', spot, icon: '🎣', label: '낚시하기' }; }
  return best;
}
// ---------- 텃밭 ----------
const growth = s => s.crop ? clamp((Date.now() - s.at) / CROPS[s.crop].time, 0, 1) : 0;
function useField(f) {
  const s = f.src;
  if (!s.crop) {
    const have = Object.entries(CROPS).filter(([, c]) => state.res[c.seed] > 0);
    if (!have.length) { toast('🌱 씨앗이 없다. 열매 덤불에서 가끔 나오고 모코도 판다', '#ffd84a'); return; }
    openDialog('텃밭', '무엇을 심을까?', [...have.map(([id, c]) => [`${RES_ICON[id]} ${c.name} (${state.res[c.seed]}개, ${c.time / 60e3}분)`, () => { state.res[c.seed]--; Object.assign(s, { crop: id, at: Date.now(), wet: false }); closeAll(); sound('step'); sound('chop'); save(); }]), ['그만두기', closeAll]]);
  } else if (growth(s) >= 1) {
    const n = randi(...CROPS[s.crop].n), at = new THREE.Vector3(f.x, f.mesh.position.y, f.z);
    addRes(s.crop, n, at); if (Math.random() < 0.5) addRes(CROPS[s.crop].seed, 1, at.clone().setY(at.y + 0.7));
    gainXp(8); delete s.crop; delete s.at; delete s.wet; sound('level'); player.mesh.userData.anim.once('PickUp', 1.4, 0.1, 0.5); save();
  } else if (!s.wet) {
    s.wet = true; s.at -= CROPS[s.crop].time * 0.4; toast('💧 물을 주었다. 훨씬 빨리 자란다'); sound('ward'); save();
  }
}
function updateFields() {
  for (const f of structures) if (f.type === 'field') {
    const s = f.src, g = growth(s);
    if (f.shown !== (s.crop || null)) { if (f.plants) f.mesh.remove(f.plants); f.plants = s.crop ? buildCrop(s.crop) : null; if (f.plants) f.mesh.add(f.plants); f.shown = s.crop || null; f.g = -1; }
    if (f.plants && Math.abs(g - f.g) > 0.01 || g === 1 && f.g !== 1) { f.g = g; f.plants?.children.forEach(p => { p.scale.setScalar(0.25 + g * 0.85); p.getObjectByName('fruit').visible = g >= 1; }); }
  }
}
// ---------- 낚시 ----------
function fishSpot() { // 바라보는 쪽부터 물을 찾는다
  if (!player.onGround || player.pos.y < 0.15) return null;
  for (const a of [0, 0.6, -0.6, 1.3, -1.3, 2.2, -2.2, 3.1]) {
    const f = player.face + a, x = player.pos.x + Math.sin(f) * 4.2, z = player.pos.z + Math.cos(f) * 4.2;
    if (heightAt(x, z) < -0.5) return { x, z };
  }
  return null;
}
const bobber = new THREE.Group();
bobber.add(mesh(new THREE.SphereGeometry(0.14, 10, 8), mat(0xff5a4a), 0, 0.08, 0), mesh(new THREE.SphereGeometry(0.12, 10, 8), mat(0xffffff), 0, -0.02, 0));
const fishLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }));
fishLine.frustumCulled = false; bobber.visible = fishLine.visible = false; scene.add(bobber, fishLine);
function castLine(spot) {
  player.face = Math.atan2(spot.x - player.pos.x, spot.z - player.pos.z);
  player.fish = { ...spot, wait: rand(2, 5.5), bite: 0, x0: player.pos.x, z0: player.pos.z };
  player.mesh.userData.anim.once('1H_Melee_Attack_Chop', 1.6, 0.08, 0.5); sound('swing'); setTimeout(() => sound('step'), 350);
}
function endFishing() { player.fish = null; bobber.visible = fishLine.visible = false; }
function reel() {
  const f = player.fish;
  if (f.bite <= 0) { toast('🎣 너무 일찍 당겼다. ❗ 가 뜨면 당기자', '#ffd84a'); endFishing(); return; }
  const rare = Math.random() < (isNight() ? 0.2 : 0.1), at = new THREE.Vector3(player.pos.x, player.pos.y, player.pos.z);
  addRes(rare ? 'goldfish' : 'fish', 1, at); toast(rare ? '🐠 <b>황금 잉어</b>를 낚았다!' : '🐟 물고기를 낚았다', rare ? '#ffd84a' : undefined);
  gainXp(rare ? 25 : 8); sound(rare ? 'level' : 'gem'); player.mesh.userData.anim.once('Cheer', 1.6, 0.08, 0.5); endFishing(); save();
}
function updateFishing(dt) {
  const f = player.fish;
  if (!f) return;
  if (player.dead || uiOpen || player.roll > 0 || player.swing > 0 || Math.hypot(player.pos.x - f.x0, player.pos.z - f.z0) > 0.25) { endFishing(); return; }
  if (f.bite > 0) { if ((f.bite -= dt) <= 0) { toast('💨 물고기가 달아났다'); endFishing(); return; } }
  else if ((f.wait -= dt) <= 0) { f.bite = 1.2; sfx(880, 0.12, 'sine', 0.1, 300); buzz([60, 40, 60]); ring(new THREE.Vector3(f.x, -0.05, f.z), 1, 0xffffff); }
  const t = performance.now() / 1000;
  bobber.visible = fishLine.visible = true; bobber.position.set(f.x, f.bite > 0 ? -0.12 + Math.sin(t * 30) * 0.08 : 0.08 + Math.sin(t * 2.5) * 0.04, f.z);
  const p = fishLine.geometry.attributes.position;
  p.setXYZ(0, player.pos.x + Math.sin(player.face) * 0.8, player.pos.y + 1.7, player.pos.z + Math.cos(player.face) * 0.8); p.setXYZ(1, bobber.position.x, bobber.position.y + 0.1, bobber.position.z); p.needsUpdate = true;
}
function interact() {
  const t = nearestInteract();
  if (!t) return;
  if (t.kind === 'npc') talk(t.n);
  if (t.kind === 'field') useField(t.f);
  if (t.kind === 'board') openBoard();
  if (t.kind === 'fish') castLine(t.spot);
  if (t.kind === 'reel') reel();
  if (t.kind === 'chest') openChest(t.c);
  if (t.kind === 'boat') sail(t.b);
  if (t.kind === 'storage') { togglePanel('inv'); storeOpen = true; renderMenu(); }
  if (t.kind === 'bush') {
    t.r.ripe = false; t.r.regrow = rand(40, 70); t.r.mesh.userData.berries.visible = false;
    addRes('berry', randi(2, 4), new THREE.Vector3(t.r.x, t.r.mesh.position.y, t.r.z)); addRes('fiber', randi(1, 2), new THREE.Vector3(t.r.x, t.r.mesh.position.y + 0.7, t.r.z)); if (Math.random() < 0.3) addRes('seedc', 1, new THREE.Vector3(t.r.x, t.r.mesh.position.y + 1.4, t.r.z)); sfx(900, 0.06, 'sine', 0.05);
  }
}

// ============================================================
// 통합 메뉴 (장비 · 가방 · 제작 · 설정)
// ============================================================
const TABS = [['equip', '🛡️ 장비'], ['inv', '🎒 가방'], ['grow', '✨ 성장'], ['craft', '🔨 제작'], ['set', '⚙️ 설정']];
let menuTab = 'inv';
const bag = { cat: 'all', slot: null, sel: null, qty: 1 }; // slot: 장비 탭의 '바꾸기'로 열면 그 칸만 보여 준다
let storeOpen = false, storeView = false; // 보관함 곁에서 열었는지, 보관함 쪽을 보고 있는지
const STORE_CAP = 80;
let armed = null; // 되돌릴 수 없는 버튼은 두 번 눌러야 실행
function togglePanel(tab) {
  if (uiOpen === 'menu' && menuTab === tab) { closeAll(); return; }
  if (player.dead) return;
  closeAll(); cancelBuild();
  uiOpen = 'menu'; attackHeld = false;
  document.body.classList.add('menu-open');
  $('menu').classList.remove('hidden');
  openTab(tab);
}
function openTab(tab) {
  menuTab = tab; storeView = false; armed = null; bag.sel = null; bag.slot = null; bag.qty = 1;
  renderMenu();
  $('menuBody').scrollTop = 0;
}
function closeAll() {
  uiOpen = null; armed = null; storeOpen = storeView = false;
  document.body.classList.remove('menu-open');
  ['menu', 'dialog'].forEach(i => $(i).classList.add('hidden'));
}
function renderMenu() {
  $('menuTabs').innerHTML = TABS.map(([id, name]) => `<button data-tab="${id}" class="${id === menuTab ? 'on' : ''}">${name}</button>`).join('');
  const top = $('menuBody').querySelector('.grid')?.scrollTop || 0; // 다시 그려도 목록 위치 유지
  $('menuBody').classList.toggle('bagmode', menuTab === 'inv');
  $('menuBody').innerHTML = { equip: equipHtml, inv: bagHtml, grow: growHtml, craft: craftHtml, set: setHtml }[menuTab]();
  if ($('saveCode')) $('saveCode').value = saveCode;
  const grid = $('menuBody').querySelector('.grid'); if (grid) grid.scrollTop = top;
}

// ---------- 장비 ----------
const GEAR_ICON = { 검: '🗡️', 도끼: '🪓', 대검: '⚔️', 단검: '🔪', 가죽옷: '🥋', 사슬갑옷: '🥋', 판금갑옷: '🛡️', 반지: '💍', 인장: '💍', 부적: '📿' };
const SLOTS = [['weapon', '무기'], ['armor', '갑옷'], ['ring', '반지']];
const dps = w => (w.dmg + (worn('armor')?.dmg || 0) + (worn('ring')?.dmg || 0) + (state.level - 1) * 2) * (w.spd || 0) / 0.55; // 초당 피해 (치명타 · 화염 제외)
// 같은 칸의 장비끼리 견주는 점수
const power = w => slotOf(w) === 'weapon' ? dps(w) : (w.def || 0) * 3 + (w.hp || 0) * 0.7 + (w.crit || 0) * 3 + (w.dmg || 0) * 4 + (w.ls || 0) * 4 + (w.ms || 0) * 2;
const better = (w, cur) => !cur || (w !== cur && power(w) > power(cur) * 1.02);
const pct = v => v + '%';
const STATS = [ // [이름, 값, 표시]
  ['초당 피해', w => slotOf(w) === 'weapon' ? dps(w) : 0, v => v.toFixed(1)], ['공격력', w => w.dmg, v => v], ['공격 속도', w => w.spd, v => +v.toFixed(2)],
  ['방어력', w => w.def, v => v], ['치명타', w => w.crit, pct], ['체력', w => w.hp, v => v], ['흡혈', w => w.ls, pct], ['이동 속도', w => w.ms, pct],
  ['채집', w => w.gather, v => 'x' + v], ['화염', w => w.fire, v => v], ['서리', w => w.frost, v => v + '초'],
];
function statsHtml(w, cur = w) { // cur 가 null 이면 빈 칸과 비교
  return '<div class="stats">' + STATS.map(([n, get, fmt]) => {
    const v = get(w) || 0, c = (cur && get(cur)) || 0, d = v - c;
    if (!v && !c) return '';
    const diff = Math.abs(d) < 0.005 ? '' : `<em class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '▲' : '▼'}${fmt(Math.abs(d)).toString().replace('x', '')}</em>`;
    return `<span>${n}</span><b>${fmt(v)}${diff}</b>`;
  }).join('') + '</div>';
}
const headHtml = (w, extra = '') => `<div class="dhead"><i>${GEAR_ICON[w.base] || '🗡️'}</i><div><b style="color:${RARITY[w.rarity].css}">${w.name}</b><small>${RARITY[w.rarity].name} · ${w.base} · Lv ${w.lvl || 1}${extra}</small></div></div>`;
function equipHtml() {
  const k = state.kills, mv = bonus('ms');
  const hasHelm = !!ARMOR_LOOK[worn('armor')?.base]?.helm, L = state.look;
  return `<div class="card2 hero"><canvas id="heroView" width="300" height="340"></canvas><div><h3>얼굴</h3>
      <div class="faces">${FACES.map(([, n], i) => `<button data-look="head:${i}" class="${L.head === i ? 'on' : ''}">${n}</button>`).join('')}</div>
      <h3>투구</h3><div class="faces"><button data-look="helm:1" class="${L.helm ? 'on' : ''}">보이기</button><button data-look="helm:0" class="${L.helm ? '' : 'on'}">숨기기</button></div>
      <p class="tip">${!hasHelm ? '투구는 판금갑옷을 입으면 나온다.' : L.helm ? '투구를 숨기면 얼굴이 보인다.' : '투구를 숨긴 상태다. 방어력은 그대로다.'} 망토 색은 갑옷 등급을 따른다.</p></div></div>
    <div class="slots">${SLOTS.map(([slot, n]) => {
    const w = slot === 'weapon' ? weapon() : worn(slot), up = state.items.some(i => slotOf(i) === slot && better(i, w));
    return `<div class="card2"><h3>${n}</h3>${w ? headHtml(w) + statsHtml(w) : '<p class="tip">비어 있다</p>'}<button data-slot="${slot}">${w ? '바꾸기' : '고르기'}${up ? ' <b class="up">▲</b>' : ''}</button></div>`;
  }).join('')}</div>
    <div class="card2"><h3>캐릭터</h3><div class="stats"><span>레벨</span><b>${state.level}</b><span>경험치</span><b>${state.xp} / ${xpNeed()}</b><span>체력</span><b>${Math.ceil(state.hp)} / ${maxHp()}</b>
      <span>공격력</span><b>${baseDmg()}</b><span>치명타 확률</span><b>${Math.round(critChance() * 100)}%</b><span>방어력</span><b>${bonus('def')} (받는 피해 -${Math.round(guard() * 100)}%)</b>
      <span>이동 속도</span><b>${100 + mv}%</b><span>활공 날개</span><b>${state.glider ? '🪂 보유' : '없음'}</b></div></div>
    <div class="card2"><h3>처치 기록</h3><div class="stats"><span>슬라임</span><b>${k.slime}</b><span>해골 병사</span><b>${k.skeleton || 0}</b><span>바위 골렘</span><b>${k.golem}</b>${state.frostSeen ? ['frostslime', 'wolf', 'shaman', 'giant', ...(state.sandSeen ? ['cactling', 'scorpion', 'mummy', 'sunmage', 'worm'] : [])].map(t => `<span>${ETYPES[t].name}</span><b>${k[t]}</b>`).join('') : ''}</div></div>`;
}

// ---------- 가방 ----------
const bagFull = () => state.items.length >= bagCap();
const RES_INFO = {
  potion: { cat: 'food', name: '회복 물약', price: 12, use: '마시기', desc: () => `체력을 ${60 + state.level * 8} 회복한다` },
  berry: { cat: 'food', name: '열매', price: 3, use: '먹기', desc: () => '체력을 15 회복한다. 물약 재료' },
  ...Object.fromEntries(Object.entries(MEALS).map(([k, m]) => [k, { cat: 'food', name: m.name, price: m.price, use: '먹기', desc: () => `${m.desc}. 한 번에 한 가지 효과만 이어진다` }])),
  fish: { cat: 'mat', name: '물고기', price: 6, desc: () => '물가에서 낚는다. 요리 재료' },
  goldfish: { cat: 'mat', name: '황금 잉어', price: 30, desc: () => '가끔 낚이는 귀한 물고기. 요리하거나 비싸게 팔 수 있다' },
  carrot: { cat: 'mat', name: '당근', price: 5, desc: () => '밭에서 기른다. 요리 재료' },
  pumpkin: { cat: 'mat', name: '호박', price: 14, desc: () => '밭에서 기른다. 오래 걸리지만 값이 좋다' },
  seedc: { cat: 'mat', name: '당근 씨앗', price: 1, desc: () => '밭에 심는다. 열매 덤불에서 가끔 나온다' },
  seedp: { cat: 'mat', name: '호박 씨앗', price: 3, desc: () => '밭에 심는다. 씨앗 가게에서 판다' },
  wood: { cat: 'mat', name: '나무', price: 2, desc: () => '건축과 제작의 기본 재료' },
  stone: { cat: 'mat', name: '돌', price: 2, desc: () => '건축과 제작의 기본 재료' },
  fiber: { cat: 'mat', name: '섬유', price: 2, desc: () => '열매 덤불과 나무에서 얻는다. 갑옷 재료' },
  hide: { cat: 'mat', name: '가죽', price: 4, desc: () => '슬라임과 해골 병사에게서 얻는다. 갑옷과 무기 재료' },
  bone: { cat: 'mat', name: '뼈', price: 3, desc: () => '해골 병사에게서 얻는다. 반지와 판금갑옷 재료' },
  ore: { cat: 'mat', name: '철광석', price: 4, desc: () => '바위에서 나온다. 큰 바위와 산의 바위에 많다. 장비 재료' },
  frost: { cat: 'mat', name: '서리 수정', price: 9, desc: () => '서리 섬의 푸른 수정과 몬스터에게서 얻는다. 전설 장비 재료' },
  sun: { cat: 'mat', name: '태양석', price: 14, desc: () => '볕모래 섬의 주황 수정과 몬스터에게서 얻는다. 가장 강한 장비 재료' },
};
const CATS = [['all', '전체'], ['gear', '⚔️ 장비'], ['food', '🍓 음식'], ['mat', '🪵 재료']];
const gearPrice = w => [5, 20, 35, 80][w.rarity] + (w.lvl || 1) * 2 + (w.plus || 0) * 15;
// 강화: +10까지. +5까지는 반드시 성공하고, 그 뒤로는 실패하면 재료만 사라진다
const PLUS_MAX = 10, PLUS_STATS = ['dmg', 'def', 'hp', 'crit'];
const plusCost = w => {
  const n = (w.plus || 0) + 1, main = { weapon: 'ore', armor: 'hide', ring: 'bone' }[slotOf(w)];
  return { gold: Math.round(20 * n * (1 + w.rarity * 0.5)), [main]: 1 + n, ...(main === 'ore' ? { stone: n * 2 } : { ore: Math.ceil(n / 2) }), ...(n > 5 ? { frost: n - 4 } : {}) };
};
const plusChance = w => (w.plus || 0) < 5 ? 1 : Math.min(1, 0.95 - ((w.plus || 0) - 4) * 0.1 + (state.town.guild ? 0.1 : 0));
const has = (k, v) => (k === 'gold' ? state.gold : state.res[k]) >= v;
const plusStat = (raw, n) => raw > 0 ? raw + Math.ceil(raw * 0.08 * n) : raw;
function enhance(w) {
  const cost = plusCost(w);
  if ((w.plus || 0) >= PLUS_MAX || !Object.entries(cost).every(([k, v]) => has(k, v))) return;
  for (const [k, v] of Object.entries(cost)) if (k === 'gold') state.gold -= v; else state.res[k] -= v;
  if (Math.random() >= plusChance(w)) { toast('💨 강화에 실패했다. 장비는 그대로다', '#ff9a9a'); sound('fail'); return; }
  w.raw = w.raw || { name: w.name, ...Object.fromEntries(PLUS_STATS.map(k => [k, w[k] || 0])) };
  w.plus = (w.plus || 0) + 1;
  withHpRatio(() => { for (const k of PLUS_STATS) w[k] = plusStat(w.raw[k], w.plus); });
  w.name = `${w.raw.name} +${w.plus}`;
  toast(`🔨 ${w.name} 강화 성공!`, '#ffd84a'); sound('forge'); buzz([20, 40, 40]); refreshHero();
}
const gearScrap = w => {
  const r = w.rarity, o = { weapon: { wood: 1 + r, stone: 1 + r * 2, ore: r }, armor: { hide: 1 + r, fiber: 1, ore: r }, ring: { ore: 1 + r, bone: r } }[slotOf(w)];
  return Object.fromEntries(Object.entries(o).filter(([, v]) => v));
};
const addScrap = (sum, w) => { for (const [k, v] of Object.entries(gearScrap(w))) sum[k] = (sum[k] || 0) + v; return sum; };
// 피오나 세나 곁에서는 제값, 멀리서는 70%
const sellRate = () => npcs.some(n => n.id !== 'moko' && Math.hypot(n.pos.x - player.pos.x, n.pos.z - player.pos.z) < 6) ? 1 : 0.7;
const isJunk = w => w.rarity < 2 && !w.lock && !w.plus && !isWorn(w);
const slotRank = w => SLOTS.findIndex(([k]) => k === slotOf(w));
function bagEntries() {
  const gear = [...(storeView ? state.store : state.items)].filter(w => !bag.slot || slotOf(w) === bag.slot)
    .sort((a, b) => isWorn(b) - isWorn(a) || slotRank(a) - slotRank(b) || b.rarity - a.rarity || power(b) - power(a))
    .map(w => ({ key: w.id, cat: 'gear', icon: GEAR_ICON[w.base] || '🗡️', name: w.name, n: 1, color: RARITY[w.rarity].css, w, worn: isWorn(w) }));
  if (storeView) return gear;
  const res = Object.entries(RES_INFO).filter(([k]) => state.res[k] > 0)
    .map(([k, r]) => ({ key: 'r:' + k, cat: r.cat, icon: RES_ICON[k], name: r.name, n: state.res[k], res: k }));
  return [...gear, ...res];
}
const sellPrice = (e, q) => Math.floor((e.w ? gearPrice(e.w) : RES_INFO[e.res].price * q) * sellRate());
const armBtn = (act, label, ask) => `<button data-bag="${act}" class="${armed === act ? 'danger' : 'ghost'}">${armed === act ? ask : label}</button>`;
const wornIn = w => slotOf(w) === 'weapon' ? weapon() : worn(slotOf(w)) || null; // 같은 칸에 장착한 장비
function bagHtml() {
  const all = bagEntries().filter(e => !storeOpen || e.w), list = bag.cat === 'all' ? all : all.filter(e => e.cat === bag.cat);
  const sel = list.find(e => e.key === bag.sel);
  const chips = storeOpen ? '' : bag.slot ? `<button data-cat="gear" class="on">${SLOTS.find(([k]) => k === bag.slot)[1]}만 보는 중 ✕</button>` : CATS.map(([id, n]) => `<button data-cat="${id}" class="${id === bag.cat ? 'on' : ''}">${n} <small>${id === 'all' ? all.length : all.filter(e => e.cat === id).length}</small></button>`).join('');
  const tiles = list.map(e => `<button class="tile${e === sel ? ' on' : ''}" data-item="${e.key}"${e.color ? ` style="--rc:${e.color}"` : ''}><i>${e.icon}</i><span>${e.name}</span>${
    e.n > 1 ? `<b class="cnt">${e.n}</b>` : ''}${e.worn ? '<b class="mark">장착</b>' : e.w?.fresh ? '<b class="mark new">새것</b>' : ''}${e.w?.lock ? '<b class="lock">🔒</b>' : ''}${
    e.w && better(e.w, wornIn(e.w)) ? '<b class="better">▲</b>' : ''}</button>`).join('');
  const cap = storeView ? STORE_CAP : bagCap(), used = storeView ? state.store.length : state.items.length;
  const swap = storeOpen ? `<div class="swap"><button data-store="0" class="${storeView ? '' : 'on'}">🎒 가방</button><button data-store="1" class="${storeView ? 'on' : ''}">📦 보관함 <small>${state.store.length}</small></button></div>` : '';
  return `<div class="baghead">${swap}<div class="cap"><span>${storeView ? '📦 보관함' : '⚔️ 장비 칸'}</span><div class="capbar"><i class="${used >= cap ? 'full' : ''}" style="width:${Math.min(100, used / cap * 100)}%"></i></div><b>${used}/${cap}</b><b class="gold">🪙 ${state.gold}</b></div>
    <div class="chips">${chips}</div></div>
    <div class="bagwrap"><div class="grid">${tiles || '<p class="none">비어 있다</p>'}</div><div class="detail">${sel ? detailHtml(sel) : bulkHtml()}</div></div>`;
}
function bulkHtml() {
  if (storeView) return `<div class="dscroll"><p class="tip">물건을 누르고 "꺼내기"를 누르면 가방으로 옮긴다.</p></div>`;
  const extra = storeOpen ? state.items.filter(w => !isWorn(w)).length : 0;
  const junk = state.items.filter(isJunk), gold = junk.reduce((s, w) => s + Math.floor(gearPrice(w) * sellRate()), 0);
  return `<div class="dscroll"><p class="tip">물건을 누르면 자세히 볼 수 있다.</p>${extra ? `<div class="acts"><button data-bag="storeAll">📦 안 쓰는 장비 ${extra}개 모두 보관</button></div>` : ''}${junk.length ? `<h3>한 번에 정리</h3><p class="tip">일반 · 마법 장비 ${junk.length}개. 잠근 것과 장착한 것은 빠진다.</p></div>
    <div class="acts">${armBtn('junkScrap', `🔨 모두 분해 <small>${costText(junk.reduce(addScrap, {}))}</small>`, '정말 모두 분해?')}${armBtn('junkSell', `💰 모두 팔기 <small>+${gold}🪙</small>`, '정말 모두 팔기?')}</div>` : '</div>'}`;
}
function detailHtml(e) {
  const w = e.w, r = RES_INFO[e.res], on = e.worn, cur = w && wornIn(w), q = bag.qty = clamp(bag.qty, 1, e.n), price = sellPrice(e, q);
  const keep = on || w?.lock || storeView, up = on && (w.plus || 0) < PLUS_MAX ? plusCost(w) : null;
  return `<div class="dscroll">${w ? headHtml(w) + statsHtml(w, cur) + (on ? '' : `<p class="tip">▲▼ ${cur ? '지금 장착한 장비' : '빈 칸'}와 비교</p>`)
      : `<div class="dhead"><i>${e.icon}</i><div><b>${e.name}</b><small>${e.n}개 보유</small></div></div><p class="tip">${r.desc()}</p>`}
    ${up ? `<p class="tip">강화 +${(w.plus || 0) + 1}: 능력치 약 8% 증가 · 성공 ${Math.round(plusChance(w) * 100)}%</p><div class="need">${Object.entries(up).map(([k, v]) => `<span class="${has(k, v) ? 'have' : 'lack'}">${k === 'gold' ? '🪙' : RES_ICON[k]} ${k === 'gold' ? state.gold : state.res[k]}/${v}</span>`).join('')}</div>` : ''}${storeView ? '' : keep ? `<p class="tip">${on ? '장착한' : '잠근'} 장비는 팔거나 분해할 수 없다.</p>` : sellRate() < 1 ? '<p class="tip">피오나 세나 곁에서 팔면 제값을 받는다. (지금은 70%)</p>' : ''}</div>
    ${e.n > 1 ? `<div class="qty"><button data-bag="-">−</button><b>${q}개</b><button data-bag="+">+</button><button data-bag="half">절반</button><button data-bag="max">전부</button></div>` : ''}
    <div class="acts">${up ? `<button data-bag="plus"${Object.entries(up).every(([k, v]) => has(k, v)) ? '' : ' disabled'}>🔨 강화</button>` : ''}${storeView ? `<button data-bag="take"${bagFull() ? ' disabled' : ''}>🎒 ${bagFull() ? '가방이 가득 찼다' : '꺼내기'}</button>` : ''}${storeOpen && !storeView && w && !on ? '<button data-bag="store">📦 보관</button>' : ''}${storeView ? '' : w ? (on ? (w.slot ? '<button data-bag="unequip">벗기</button>' : '<button disabled>장착 중</button>') : '<button data-bag="equip">장착</button>') + `<button data-bag="lock" class="ghost">${w.lock ? '🔓 잠금 해제' : '🔒 잠금'}</button>` : r.use ? `<button data-bag="use"${state.hp >= maxHp() ? ' disabled' : ''}>${r.use}</button>` : ''}
    ${keep ? '' : `${w ? armBtn('scrap', `🔨 분해 <small>${costText(gearScrap(w))}</small>`, '정말 분해?') : ''}
      ${w?.rarity >= 2 ? armBtn('sell', `💰 팔기 <small>+${price}🪙</small>`, '정말 팔기?') : `<button data-bag="sell" class="ghost"${price ? '' : ' disabled'}>💰 팔기 <small>+${price}🪙</small></button>`}
      ${armBtn('drop', '🗑️ 버리기', '정말 버리기?')}`}</div>`;
}
function stash(list) { // 가방 → 보관함
  const n = Math.min(list.length, STORE_CAP - state.store.length), go = list.slice(0, n);
  if (n < list.length) toast('📦 보관함이 가득 찼다', '#ff9a9a');
  if (!n) return;
  go.forEach(w => { delete w.fresh; }); removeGear(go); state.store.push(...go);
  toast(n > 1 ? `📦 장비 ${n}개를 보관했다` : `📦 ${go[0].name} 보관`); sfx(420, 0.1, 'triangle', 0.05);
}
const removeGear = list => { state.items = state.items.filter(i => !list.includes(i)); };
function bagAct(act) {
  const risky = ['scrap', 'drop', 'junkScrap', 'junkSell'];
  const e = bagEntries().find(x => x.key === bag.sel);
  if ((risky.includes(act) || (act === 'sell' && e?.w?.rarity >= 2)) && armed !== act) { armed = act; return; }
  armed = null;
  if (act === 'junkScrap' || act === 'junkSell') {
    const junk = state.items.filter(isJunk);
    if (!junk.length) return;
    if (act === 'junkSell') {
      const g = junk.reduce((s, w) => s + Math.floor(gearPrice(w) * sellRate()), 0);
      state.gold += g; toast(`💰 장비 ${junk.length}개를 팔았다 +${g}🪙`); sfx(1200, 0.08, 'square', 0.04);
    } else {
      const sum = junk.reduce(addScrap, {});
      for (const [k, v] of Object.entries(sum)) addRes(k, v);
      toast(`🔨 장비 ${junk.length}개를 분해했다 ${costText(sum)}`); sfx(260, 0.12, 'square', 0.05);
    }
    removeGear(junk); save();
    return;
  }
  if (act === 'storeAll' && storeOpen) { stash(state.items.filter(w => !isWorn(w))); save(); return; }
  if (!e || (storeView && act !== 'take')) return;
  const w = e.w, q = clamp(bag.qty, 1, e.n), safe = !w || (!isWorn(w) && !w.lock);
  if (act === '-') bag.qty = q - 1;
  if (act === '+') bag.qty = q + 1;
  if (act === 'half') bag.qty = Math.floor(e.n / 2);
  if (act === 'max') bag.qty = e.n;
  if (act === 'equip') { equip(w.id); sfx(700, 0.08, 'triangle', 0.05); }
  if (act === 'plus' && isWorn(w)) enhance(w);
  if (act === 'store' && storeOpen && !isWorn(w)) stash([w]);
  if (act === 'take' && storeView && !bagFull()) { state.store = state.store.filter(i => i !== w); state.items.push(w); sfx(700, 0.08, 'triangle', 0.05); }
  if (act === 'unequip') unequip(slotOf(w));
  if (act === 'lock') w.lock = !w.lock;
  if (act === 'use') { if (e.res === 'potion') usePotion(); else if (MEALS[e.res]) eatMeal(e.res); else eatBerry(); }
  if (safe && ['sell', 'scrap', 'drop'].includes(act)) {
    if (act === 'sell') { const g = sellPrice(e, q); state.gold += g; toast(`💰 ${e.name}${w ? '' : ` ${q}개`} 판매 +${g}🪙`); sfx(1200, 0.08, 'square', 0.04); }
    if (act === 'scrap') { for (const [k, v] of Object.entries(gearScrap(w))) addRes(k, v); toast(`🔨 ${e.name} 분해 ${costText(gearScrap(w))}`); sfx(260, 0.12, 'square', 0.05); }
    if (act === 'drop') toast(`🗑️ ${e.name}${w ? '' : ` ${q}개`} 버림`);
    if (w) removeGear([w]); else state.res[e.res] -= q;
    bag.qty = 1;
  }
  save();
}

// ---------- 성장 ----------
function growHtml() {
  const left = pointsLeft(), spent = state.level - 1 - left;
  const row = (id, d, max, extra = '') => {
    const r = rank(id), locked = d.lv > state.level;
    return `<div class="item grow${locked ? ' locked' : ''}"><i>${d.icon}</i><div class="info"><b>${d.name}</b> <small>${locked ? `Lv ${d.lv}에 열림` : `${r}/${max}`}</small><br>${d.desc(Math.max(1, r))}${r && r < max ? `<br><span class="next">다음: ${d.desc(r + 1)}</span>` : ''}${extra}</div>
      <button data-learn="${id}"${left > 0 && r < max && !locked ? '' : ' disabled'}>${r ? '＋1' : '배우기'}</button></div>`;
  };
  const slots = id => !rank(id) ? '' : `<div class="seg put">${[0, 1].map(i => `<button data-put="${i}:${id}" class="${state.skills[i] === id ? 'on' : ''}">${i + 1}번 버튼</button>`).join('')}</div>`;
  return `<div class="card2 pts"><b>남은 점수 ${left}</b><span class="tip">레벨이 오를 때마다 1점을 얻는다.</span>${spent ? confirmBtn('respec', `되돌리기 <small>${respecCost()}🪙</small>`, '정말 되돌리기?') : ''}</div>
    <h3>기술</h3>${Object.entries(SKILLS).map(([id, d]) => row(id, d, SKILL_MAX, slots(id))).join('')}
    <h3>능력</h3>${Object.entries(PASSIVES).map(([id, d]) => row(id, d, PASSIVE_MAX)).join('')}`;
}
function learn(id) {
  const d = SKILLS[id] || PASSIVES[id], max = SKILLS[id] ? SKILL_MAX : PASSIVE_MAX;
  if (pointsLeft() <= 0 || rank(id) >= max || d.lv > state.level) return;
  withHpRatio(() => { state.ranks[id] = rank(id) + 1; });
  if (SKILLS[id] && !state.skills.includes(id) && !state.skills[1]) state.skills[1] = id; // 처음 배운 기술은 빈 버튼에 바로
  sound('level'); save();
}
function putSkill(slot, id) {
  const other = 1 - slot;
  if (state.skills[other] === id) { state.skills[other] = state.skills[slot]; player.cds.reverse(); }
  else player.cds[slot] = Math.max(player.cds[slot], 3); // 바꿔 끼워 연달아 쓰는 것을 막는다
  state.skills[slot] = id; save();
}

// ---------- 제작 ----------
const costNeed = c => Object.entries(c).map(([k, v]) => `<span class="${state.res[k] >= v ? 'have' : 'lack'}">${RES_ICON[k]} ${state.res[k]}/${v}</span>`).join('');
const CRAFT_GROUPS = [['🏕️ 건축', r => r.build], ['🍳 요리', r => r.cook], ['🧪 물약 · 가방', r => !r.build && !r.make && !r.cook], ['⚔️ 장비', r => r.make]];
function craftHtml() {
  const row = r => `<div class="item"><div class="info"><b>${r.name}</b><br>${r.desc}<div class="need">${costNeed(r.cost)}</div></div><button data-craft="${r.id}"${canAfford(r.cost) && (!r.cook || canCook()) ? '' : ' disabled'}>${r.build ? '설치' : r.cook ? '요리' : '제작'}</button></div>`;
  return '<div id="craftList">' + CRAFT_GROUPS.map(([n, f]) => `<h3>${n}${n === '🍳 요리' && !canCook() ? ' <small>모닥불이나 여관 곁에서</small>' : ''}</h3>` + RECIPES.filter(r => f(r) && !r.done?.()).map(row).join('')).join('') + '</div>';
}

// ---------- 설정 ----------
const TOUCH_HELP = [['왼쪽 화면', '이동'], ['오른쪽 드래그', '시점 회전'], ['두 손가락', '확대 · 축소'], ['⚔️', '공격 · 채집 (자동 조준)'], ['🌀 ⚡', '배운 기술 (성장 메뉴에서 고른다)'], ['💨', '구르기'], ['⬆️', '점프, 공중에서 길게 누르면 활공'], ['✋', '대화 · 상자 · 열매 (가까이 가면 그림이 바뀐다)'], ['🧪', '물약']];
const ago = t => { const m = Math.floor((Date.now() - t) / 60e3); return m < 1 ? '방금 전' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.floor(m / 60)}시간 전` : `${Math.floor(m / 1440)}일 전`; };
const confirmBtn = (act, label, ask) => `<button data-set="${act}" class="${armed === act ? 'danger' : 'ghost'}">${armed === act ? ask : label}</button>`;
let saveCode = ''; // 메뉴를 다시 그려도 입력한 코드가 남게
function copyText(text) {
  const old = () => { const t = $('saveCode'); if (!t) return false; t.focus(); t.select(); try { return document.execCommand('copy'); } catch { return false; } };
  const done = ok => toast(ok ? '📋 저장 코드를 복사했다' : '코드를 길게 눌러 직접 복사하자', ok ? undefined : '#ffd84a');
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(() => done(true), () => done(old()));
  else done(old());
}
function setHtml() {
  const row = (name, desc, opts) => `<div class="item"><div class="info"><b>${name}</b><br>${desc}</div><div class="seg">${opts}</div></div>`;
  const opt = (k, v, label) => `<button data-set="${k}:${v}" class="${String(settings[k]) === String(v) ? 'on' : ''}">${label}</button>`;
  return row('소리', '효과음', opt('sound', true, '켜기') + opt('sound', false, '끄기'))
    + row('배경음악', '곳과 때에 따라 바뀐다', opt('music', true, '켜기') + opt('music', false, '끄기'))
    + row('화질', '느리면 낮추기', opt('quality', 'low', '낮음') + opt('quality', 'mid', '보통') + opt('quality', 'high', '높음'))
    + row('자동 장착', '빈 칸이 있거나, 같은 종류의 더 강한 장비를 주우면 바로 장착', opt('autoEquip', true, '켜기') + opt('autoEquip', false, '끄기'))
    + row('진동', CAN_VIBRATE ? '맞을 때, 장비를 얻을 때' : '이 기기의 브라우저는 진동을 지원하지 않는다', CAN_VIBRATE ? opt('vibrate', true, '켜기') + opt('vibrate', false, '끄기') : '')
    + `<div class="card2"><h3>조작 방법</h3><div class="stats keys2">${TOUCH_HELP.map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('')}</div></div>
    <div class="card2"><h3>저장</h3><p class="tip">10초마다 자동으로 저장된다.</p><div class="acts"><button data-set="save">지금 저장</button></div></div>
    <div class="card2"><h3>자동 백업</h3><p class="tip">최근 ${BACKUP_MAX}개를 남긴다. 되돌리면 지금 상태도 백업에 들어간다.</p>${backups().map(b => { const o = parseSave(b.raw), k = 'restore' + b.t; return `<div class="bak"><span><b>${ago(b.t)}</b><br>Lv ${o.level} · 🪙 ${o.gold} · 장비 ${o.items.length}개</span>${confirmBtn(k, '되돌리기', '정말 되돌리기?')}</div>`; }).join('') || '<p class="tip">아직 백업이 없다.</p>'}</div>
    <div class="card2"><h3>다른 휴대폰으로 옮기기</h3><p class="tip">저장 코드를 만들어 복사한 뒤, 새 휴대폰의 이 칸에 붙여넣고 불러온다.</p>
      <textarea id="saveCode" rows="3" placeholder="ISLE1.…" spellcheck="false" autocapitalize="off" autocomplete="off"></textarea>
      <div class="acts"><button data-set="export">코드 만들어 복사</button>${confirmBtn('import', '코드 불러오기', '지금 진행을 바꾼다. 한 번 더 누르기')}</div></div>
    <div class="card2 dangerbox"><h3>처음부터 다시 시작</h3><p class="tip">레벨, 장비, 건물이 모두 사라진다. 직전 상태는 자동 백업에 남는다.</p><div class="acts">${confirmBtn('reset', '저장 초기화', '정말 초기화? 한 번 더 누르기')}</div></div>`;
}
function setAct(v) {
  if (v === 'save') { toast(save() ? '💾 저장했다' : '⚠️ 이 브라우저에서는 저장할 수 없다'); return; }
  if (v === 'export') { saveCode = $('saveCode').value = exportCode(); copyText(saveCode); return; }
  if (v === 'import') {
    const s = importCode(saveCode);
    if (!s) { armed = null; toast(saveCode.trim() ? '⚠️ 올바른 저장 코드가 아니다' : '저장 코드를 먼저 붙여넣자', '#ff9a9a'); return; }
    if (armed !== v) { armed = v; return; }
    armed = null; replaceSave(s); return;
  }
  if (v.startsWith('restore')) {
    if (armed !== v) { armed = v; return; }
    armed = null;
    const b = backups().find(x => 'restore' + x.t === v);
    if (b) replaceSave(parseSave(b.raw));
    return;
  }
  if (v === 'respec') {
    if (state.gold < respecCost()) { armed = null; toast('🪙 골드가 모자란다', '#ff9a9a'); return; }
    if (armed !== v) { armed = v; return; }
    armed = null; state.gold -= respecCost(); withHpRatio(() => { state.ranks = { spin: 1 }; }); state.skills = ['spin', null]; save(); return;
  }
  if (v === 'reset') {
    if (armed !== 'reset') { armed = 'reset'; return; }
    save(); backup(true);
    started = false; // 새로고침 직전의 자동 저장이 지운 세이브를 되살리지 않게
    try { localStorage.removeItem(SAVE_KEY); } catch { /* 저장 불가 환경 */ }
    location.reload();
    return;
  }
  const [k, val] = v.split(':');
  settings[k] = val === 'true' ? true : val === 'false' ? false : val;
  saveSettings();
  if (k === 'quality') applyQuality();
  if (k === 'vibrate') buzz(40);
  if (k === 'music') { try { audio(); master.music.gain.setTargetAtTime(settings.music ? 0.5 : 0, actx.currentTime, 0.2); } catch { /* 오디오 불가 환경 */ } }
}
let menuPress = false; // 메뉴를 연 터치의 클릭이 새로 뜬 메뉴 버튼까지 누르지 않게
$('menu').addEventListener('input', ev => { if (ev.target.id === 'saveCode') saveCode = ev.target.value; });
$('menu').addEventListener('pointerdown', () => { menuPress = true; });
$('menu').addEventListener('click', ev => {
  const b = ev.target.closest('button'), pressed = menuPress || ev.detail === 0;
  menuPress = false;
  if (!b || b.disabled || !pressed) return;
  const d = b.dataset, act = d.bag || d.set;
  if (armed && act !== armed) armed = null;
  if (b.id === 'menuClose') { closeAll(); return; }
  sfx(620, 0.04, 'sine', 0.03);
  if (d.tab) { openTab(d.tab); return; }
  if (d.slot) { openTab('inv'); bag.slot = d.slot; bag.cat = 'gear'; renderMenu(); return; }
  if (d.cat) { bag.cat = d.cat; bag.slot = null; bag.sel = null; bag.qty = 1; }
  if (d.item) {
    bag.sel = bag.sel === d.item ? null : d.item; bag.qty = 1;
    const w = state.items.find(i => i.id === d.item); if (w) delete w.fresh;
  }
  if (d.learn) learn(d.learn);
  if (d.put) { const [i, id] = d.put.split(':'); if (state.skills[+i] !== id) putSkill(+i, id); }
  if (d.store) { storeView = d.store === '1'; bag.cat = 'all'; bag.slot = null; bag.sel = null; }
  if (d.look) { const [k, v] = d.look.split(':'); state.look[k] = k === 'helm' ? v === '1' : +v; refreshHero(); save(); }
  if (d.bag) bagAct(d.bag);
  if (d.craft) craft(RECIPES.find(r => r.id === d.craft));
  if (d.set) setAct(d.set);
  if (uiOpen === 'menu') renderMenu();
});

// ============================================================
// 충돌 / 이동
// ============================================================
function resolveCollision(p, r) {
  for (const s of statics) {
    if (s.r <= 0 || (s.ref && s.ref.alive === false)) continue;
    const dx = p.x - s.x, dz = p.z - s.z;
    if (Math.abs(dx) > s.r + r || Math.abs(dz) > s.r + r) continue;
    const d = Math.hypot(dx, dz), min = s.r + r;
    if (d < min && d > 0.0001) { p.x = s.x + dx / d * min; p.z = s.z + dz / d * min; }
  }
}
function lerpAngle(a, b, t) {
  let d = ((b - a) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
  return a + d * Math.min(1, t);
}
function moveInput() {
  const v = new THREE.Vector2();
  if (uiOpen) return v;
  let f = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0);
  let r = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0);
  let mag = 1;
  if (joy.id !== null) {
    const m = Math.hypot(joy.x, joy.y) / JOY_R;
    if (m > 0.15) { f = -joy.y; r = joy.x; mag = Math.max(0.45, Math.min(1, m)); }
  }
  if (!f && !r) return v;
  const s = Math.sin(camYaw), c = Math.cos(camYaw);
  v.set(-s * f + c * r, -c * f - s * r).normalize().multiplyScalar(mag);
  return v;
}

function updatePlayer(dt) {
  const ud = player.mesh.userData;
  if (attackHeld && !uiOpen && !buildMode) attack();
  player.atkCd -= dt; player.cds[0] -= dt; player.cds[1] -= dt; player.ward -= dt;
  if (player.poison) {
    const q = player.poison; q.t -= dt; q.tick -= dt;
    if (q.tick <= 0 && !player.dead) { q.tick = 0.8; state.hp = Math.max(1, state.hp - q.d); floatText('-' + q.d, player.pos, '#a0e05a', 14); } // 독만으로는 쓰러지지 않는다
    if (q.t <= 0 || player.dead) player.poison = null;
  } player.rollCd -= dt; player.inv -= dt;
  if (player.dead) { ud.anim.update(dt); return; }
  const mv = moveInput();
  let speed = 6.2 * moveMult();
  if (player.slow > 0) { player.slow -= dt; speed *= 0.62; }
  const ground = heightAt(player.pos.x, player.pos.z);
  if (ground < -0.2) speed *= 0.55; // 얕은 물
  let vx = 0, vz = 0;
  if (player.leap) {
    const l = player.leap; l.t -= dt; vx = l.vx; vz = l.vz;
    if (l.t <= 0) { player.leap = null; landLeap(l.r); }
  } else if (player.roll > 0) {
    player.roll -= dt;
    vx = player.rollDir.x * 12; vz = player.rollDir.y * 12;
  } else if (mv.lengthSq() > 0) {
    if (player.gliding) speed *= 1.5;
    if (player.swing > 0 && player.onGround) speed *= 0.35; // 공격 중엔 느리게
    vx = mv.x * speed; vz = mv.y * speed;
    if (player.swing <= 0) player.face = Math.atan2(mv.x, mv.y);
  }
  const nx = player.pos.x + vx * dt, nz = player.pos.z + vz * dt;
  const R = regionOf(player.pos.z), lim = R.size / 2 - 4;
  if (heightAt(nx, nz) > -1.0 || player.pos.y > 1) {
    player.pos.x = clamp(nx, R.x - lim, R.x + lim); player.pos.z = clamp(nz, R.z - lim, R.z + lim);
  }
  resolveCollision(player.pos, 0.45);
  // 점프 & 활공
  const gy = heightAt(player.pos.x, player.pos.z);
  if (keys[' '] && player.onGround && !uiOpen) { player.vy = 8.5; player.onGround = false; sfx(400, 0.08, 'sine', 0.03, 200); }
  player.gliding = state.glider && !player.onGround && keys[' '] && player.vy < 0;
  player.vy -= (player.gliding ? 6 : 24) * dt;
  if (player.gliding) player.vy = Math.max(player.vy, -1.6);
  player.pos.y += player.vy * dt;
  const floor = Math.max(gy, -0.6); // 깊은 물에선 수면 근처에 떠 있음
  if (player.pos.y <= floor) {
    if (!player.onGround && player.vy < -18) { damagePlayer(Math.round((-player.vy - 18) * 4), player.pos, true); }
    player.pos.y = floor; player.vy = 0; player.onGround = true;
  } else if (player.pos.y > floor + 0.05) player.onGround = false;
  ud.glider.visible = player.gliding;
  // 모닥불 회복
  if (state.meal) { healPlayer(maxHp() * meal('regen') * dt, false); if ((state.meal.t -= dt) <= 0) { toast(`${RES_ICON[state.meal.id]} 요리의 힘이 다했다`); state.meal = null; } }
  if (fireNear(player.pos.x, player.pos.z, 4.5)) healPlayer(6 * dt, false);
  else if (safeZone(player.pos.x, player.pos.z)) healPlayer(2 * dt, false);
  // 애니메이션
  player.mesh.position.copy(player.pos);
  if (player.leap) player.mesh.position.y += Math.sin((1 - player.leap.t / 0.38) * Math.PI) * 1.6;
  wardBall.visible = player.ward > 0; wardBall.position.set(player.pos.x, player.pos.y + 1, player.pos.z);
  player.mesh.rotation.y = lerpAngle(player.mesh.rotation.y, player.face, dt * 16);
  const moving = (vx || vz) && player.onGround;
  if (player.spin > 0) player.spin -= dt;
  if (player.swing > 0) player.swing -= dt;
  // 리깅 애니메이션 (달리기 · 대기 · 점프 · 착지)
  const an = ud.anim;
  if (!player.onGround) { player.airT = (player.airT || 0) + dt; an.set('Jump_Idle', 0.2); }
  else {
    if (player.airT > 0.45 && player.roll <= 0) an.once('Jump_Land', 1.8, 0.05, 0.15);
    player.airT = 0;
    if (moving && (player.stepT = (player.stepT || 0) - dt) <= 0) { player.stepT = 0.31; sound('step'); }
    if (moving) an.set('Running_A', 0.15, Math.hypot(vx, vz) / 6.2 * 1.05);
    else an.set('Idle', 0.25);
  }
  an.update(dt);
  player.mesh.visible = !(player.inv > 0 && player.roll <= 0 && Math.floor(player.inv * 20) % 2 === 0);
}

// ============================================================
// 시간 / 낮·밤
// ============================================================
const DAY_LEN = 300; // 초
const C3 = h => new THREE.Color(h);
const SKY = { dayTop: C3(0x2f86e0), dayHor: C3(0xbfe8ff), setTop: C3(0x4a62b0), setHor: C3(0xffa66b), nightTop: C3(0x040a1e), nightHor: C3(0x1d2d58) };
const tmpC = new THREE.Color(), tmpC2 = new THREE.Color(), _sunDir = new THREE.Vector3();
const WHITE = C3(0xffffff), DUSK = C3(0xff9a55), SKYLIGHT = C3(0xcfe8ff), WARM = C3(0xfff1d6), GROUND = C3(0x7a8a4a), C_PINK = C3(0xffc0b0), C_CLOUDEM = C3(0x8899aa), C_FROSTSKY = C3(0xd5e4f2), C_SANDSKY = C3(0xf6dcae);
const _fwd = new THREE.Vector3();
const isNight = () => state.time > 0.76 || state.time < 0.22;
function updateTime(dt) {
  state.time = (state.time + dt / DAY_LEN) % 1;
  const t = state.time;
  const sunAng = (t - 0.25) * Math.PI * 2; // 0.25 일출, 0.5 정오, 0.75 일몰
  const elev = Math.sin(sunAng);
  const day = clamp(elev * 3 + 0.2, 0, 1);
  const dusk = clamp(1 - Math.abs(elev) * 4, 0, 1);
  // 하늘색: 밤 → 낮, 노을 섞기
  tmpC.copy(SKY.nightTop).lerp(SKY.dayTop, day).lerp(SKY.setTop, dusk * 0.5);
  tmpC2.copy(SKY.nightHor).lerp(SKY.dayHor, day).lerp(SKY.setHor, dusk * 0.85);
  skyU.uTop.value.copy(tmpC); skyU.uHorizon.value.copy(tmpC2);
  if (inSand(player.pos.z)) { tmpC.lerp(C_SANDSKY, day * 0.35); tmpC2.lerp(C_SANDSKY, day * 0.65); skyU.uTop.value.copy(tmpC); skyU.uHorizon.value.copy(tmpC2); }
  if (inFrost(player.pos.z)) { tmpC.lerp(C_FROSTSKY, day * 0.45); tmpC2.lerp(C_FROSTSKY, day * 0.6); skyU.uTop.value.copy(tmpC); skyU.uHorizon.value.copy(tmpC2); }
  scene.fog.color.copy(tmpC2);
  skyU.uNight.value = 1 - day;
  _sunDir.set(Math.cos(sunAng), elev, 0.35).normalize();
  skyU.uSunDir.value.copy(_sunDir);
  skyU.uSunCol.value.setHex(0xfff2d0).lerp(DUSK, dusk);
  // 햇빛(밤에는 달빛): 그림자가 너무 길어지지 않게 높이를 보정
  sun.intensity = 0.55 + day * 2.1;
  sun.color.setHex(0x8fa6ff).lerp(WARM, day).lerp(DUSK, dusk * 0.6);
  hemi.intensity = 0.55 + day * 0.55;
  hemi.color.setHex(0x6f86d0).lerp(SKYLIGHT, day);
  hemi.groundColor.setHex(0x2a3550).lerp(GROUND, day);
  const lightDir = elev >= 0 ? 1 : -1;
  sun.position.set(camTarget.x + Math.cos(sunAng) * 40 * lightDir, camTarget.y + 45 + Math.abs(elev) * 30, camTarget.z + 20);
  const fwd = _fwd.set(-Math.sin(camYaw), 0, -Math.cos(camYaw)).multiplyScalar(8);
  sun.target.position.copy(camTarget).add(fwd);
  sun.position.add(fwd);
  waterU.uLight.value = 0.35 + day * 0.65;
  waterU.uSunDir.value.copy(sun.position).sub(sun.target.position).normalize();
  CLOUD_MAT.color.setHex(0x55618f).lerp(WHITE, day).lerp(C_PINK, dusk * 0.6);
  CLOUD_MAT.emissive.setHex(0x223355).lerp(C_CLOUDEM, day);
  fireflies.material.opacity = clamp((0.4 - day) * 2.5, 0, 1);
  playerGlow.intensity = (1 - day) * 14;
  RIM.value = 0.1 + day * 0.22;
  playerGlow.position.set(player.pos.x, player.pos.y + 2.2, player.pos.z);
  if (bloom) bloom.strength = 0.3 + (1 - day) * 0.35;
  for (const L of fireLights) L.intensity = (1 - day) * 40 + 8 + Math.sin(performance.now() / 90) * 3;
  const lampOn = day < 0.5;
  for (const v of villageProps) v.userData.lamp.material.color.setHex(lampOn ? 0xffe08a : 0x777766);
  for (const s of structures) if (s.type === 'lantern') s.mesh.userData.lamp.material.color.setHex(lampOn ? 0xffe08a : 0x777766);
  const hh = Math.floor(t * 24), labels = ['🌙 깊은 밤', '🌅 새벽', '☀️ 아침', '☀️ 낮', '🌇 저녁', '🌙 밤'];
  const idx = hh < 4 ? 0 : hh < 6 ? 1 : hh < 11 ? 2 : hh < 17 ? 3 : hh < 19 ? 4 : 5;
  $('clock').textContent = `${labels[idx]} ${String(hh).padStart(2, '0')}:${String(Math.floor((t * 24 % 1) * 60)).padStart(2, '0')}`;
}

// ============================================================
// 미니맵
// ============================================================
const mm = $('minimap'), mctx = mm.getContext('2d');
function mapImage(R) {
  const n = R.size, cv = document.createElement('canvas'); cv.width = cv.height = n;
  const c = cv.getContext('2d'), img = c.createImageData(n, n), ice = R === FROST, sand = R === SAND;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const h = heightAt(R.x + x - n / 2, R.z + y - n / 2);
    const col = h < 0 ? [58, 166, 216] : ice ? (h < 0.9 ? [150, 172, 190] : [238 - h * 6, 246 - h * 4, 255]) : sand ? (Math.hypot(R.x + x - n / 2 - OASIS.x, R.z + y - n / 2 - OASIS.z) < 13 ? [138, 184, 92] : [240 - h * 6, 208 - h * 7, 146 - h * 5]) : h < 0.7 ? [234, 217, 162] : h < 10 ? [100 - h * 3, 180 - h * 4, 80] : h < 16 ? [139, 143, 125] : [244, 246, 250];
    img.data.set([...col, 255], (y * n + x) * 4);
  }
  c.putImageData(img, 0, 0);
  return cv;
}
const mmIsle = mapImage(regionOf(0)), mmFrost = mapImage(FROST), mmSand = mapImage(SAND);
function drawMinimap() {
  const S = mm.width, scale = S / 90; // 90유닛 범위 표시
  mctx.save();
  mctx.clearRect(0, 0, S, S);
  mctx.beginPath(); mctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2); mctx.clip();
  const R = regionOf(player.pos.z), px = player.pos.x - R.x + R.size / 2, pz = player.pos.z - R.z + R.size / 2, view = 90;
  mctx.fillStyle = '#3aa6d8'; mctx.fillRect(0, 0, S, S);
  mctx.drawImage(R === FROST ? mmFrost : R === SAND ? mmSand : mmIsle, px - view / 2, pz - view / 2, view, view, 0, 0, S, S);
  const dot = (x, z, color, r = 3) => {
    const sx = S / 2 + (x - player.pos.x) * scale, sy = S / 2 + (z - player.pos.z) * scale;
    mctx.fillStyle = color; mctx.beginPath(); mctx.arc(sx, sy, r, 0, Math.PI * 2); mctx.fill();
  };
  for (const e of enemies) if (!e.dead) dot(e.pos.x, e.pos.z, e.def.boss ? '#ff8a1f' : e.elite ? '#d9a0ff' : '#ff4a4a', e.def.boss ? 5 : 2.5);
  for (const n of npcs) dot(n.pos.x, n.pos.z, '#ffe08a', 3.5);
  for (const c of chests) if (!c.opened && c.mesh.visible) dot(c.x, c.z, '#ffd34a', 3);
  for (const l of loot) if (l.kind === 'item' && l.w.rarity >= 1) dot(l.m.position.x, l.m.position.z, RARITY[l.w.rarity].css, 2.5);
  // 유적 방향 표시
  dot(SHRINE.x, SHRINE.z, '#9fe8ff', 4);
  for (const b of BOATS) dot(b.x, b.z, '#fff3c4', 3.5);
  const goal = state.questActive && currentQuest()?.at?.(); // 부탁의 목적지: 지도 밖이면 가장자리에 방향으로 표시
  if (goal) {
    const dx = goal.x - player.pos.x, dz = goal.z - player.pos.z, d = Math.hypot(dx, dz), k = Math.min(1, 39 / d);
    dot(player.pos.x + dx * k, player.pos.z + dz * k, '#8be36b', 4.5 + Math.sin(performance.now() / 200) * 1.2);
  }
  mctx.restore();
  // 플레이어 화살표
  mctx.save(); mctx.translate(S / 2, S / 2); mctx.rotate(-player.face + Math.PI);
  mctx.fillStyle = '#fff'; mctx.strokeStyle = '#000'; mctx.lineWidth = 1.5;
  mctx.beginPath(); mctx.moveTo(0, -7); mctx.lineTo(5, 5); mctx.lineTo(-5, 5); mctx.closePath(); mctx.fill(); mctx.stroke();
  mctx.restore();
}

// ============================================================
// HUD
// ============================================================
let useLabel = '';
function updateHud() {
  const mh = maxHp();
  const mt = state.meal && Math.ceil(state.meal.t);
  $('lvl').textContent = `Lv ${state.level}${mt ? ` ${RES_ICON[state.meal.id]}${Math.floor(mt / 60)}:${String(mt % 60).padStart(2, '0')}` : ''}`;
  $('gold').textContent = `🪙 ${state.gold}`;
  $('hpFill').style.width = (state.hp / mh * 100) + '%';
  $('hpText').textContent = `${Math.ceil(state.hp)}/${mh}`;
  $('xpFill').style.width = (state.xp / xpNeed() * 100) + '%';
  const w = weapon();
  $('weapon').innerHTML = w ? `<span style="color:${RARITY[w.rarity].css}">⚔️ ${w.name}</span> · ${weaponDesc(w)}${bonus('def') ? ` · 방어 ${bonus('def')}` : ''}` : '';
  $('rWood').textContent = state.res.wood; $('rStone').textContent = state.res.stone;
  $('rBerry').textContent = state.res.berry; $('rPotion').textContent = state.res.potion;
  $('cdRoll').style.height = clamp(player.rollCd / 1, 0, 1) * 100 + '%';
  if (touchMode) {
    for (const i of [0, 1]) {
      const b = $('btnSkill' + i), id = state.skills[i];
      if (b.dataset.id !== String(id)) { b.dataset.id = String(id); b.innerHTML = `${id ? SKILLS[id].icon : '＋'}<div class="cd"></div>`; b.classList.toggle('empty', !id); }
      b.lastChild.style.height = id ? clamp(player.cds[i] / cooldown(id), 0, 1) * 100 + '%' : '0';
    }
    $('btnSkill1').classList.toggle('hidden', state.level < 3 && !state.skills[1]);
    $('tInvDot').classList.toggle('hidden', pointsLeft() <= 0);
    $('tcdRoll').style.height = $('cdRoll').style.height;
    $('touch').classList.toggle('hidden', uiOpen === 'dialog' || player.dead);
    $('tBtns').style.visibility = $('joy').style.visibility = uiOpen ? 'hidden' : '';
  }
  const q = currentQuest();
  $('quest').innerHTML = q ? (state.questActive
    ? `<b>📜 ${q.title}</b>${q.goal} ${q.progress(q)}${q.done() ? `<br>✅ ${npcName(turnIn(q))}에게 가자` : ''}`
    : `<b>📜 새 부탁</b>${npcName(q.giver)}가 무언가 할 말이 있는 것 같다`) : '<b>🏆 모든 부탁 완료!</b>자유롭게 섬을 탐험하자';
  if (state.job) $('quest').innerHTML += `<br>📋 ${jobText(state.job)} ${Math.min(jobHave(state.job), state.job.n)}/${state.job.n}${jobHave(state.job) >= state.job.n ? ' ✅' : ''}`;
  const it = !uiOpen && !buildMode ? nearestInteract() : null;
  const label = it?.label || '';
  if (label !== useLabel) { // 상황 버튼: 할 수 있는 일에 따라 그림과 이름이 바뀐다
    useLabel = label;
    $('btnUse').classList.toggle('ready', !!it);
    $('btnUse').innerHTML = it ? `${it.icon}<span>${label}</span>` : '✋';
  }
}

// ============================================================
// 저장 / 불러오기
// ============================================================
const SAVE_KEY = 'wanderers-isle-save-v1';
function save() {
  try {
    const s = { ...state, pos: { x: player.pos.x, z: player.pos.z } };
    localStorage.setItem(SAVE_KEY, JSON.stringify(s));
    return true;
  } catch { return false; /* 저장 불가 환경 */ }
}
// 세이브 검사: 아는 항목만 골라 담는다. 이름은 화면에 HTML로 들어가므로 태그 문자를 지운다. 못 쓰는 데이터면 null
function cleanSave(s) {
  if (!s || typeof s !== 'object' || !Array.isArray(s.items) || !(Number(s.level) >= 1)) return null;
  const num = (v, d, lo = -1e9, hi = 1e9) => Number.isFinite(v) ? clamp(v, lo, hi) : d;
  const int = (v, d, lo, hi) => Math.floor(num(v, d, lo, hi));
  const nums = (o, base) => Object.fromEntries(Object.keys(base).map(k => [k, int(o?.[k], base[k], 0)]));
  const kinds = { weapon: BASES, armor: ARMORS, ring: RINGS };
  const cleanGear = list => (Array.isArray(list) ? list : []).filter(w => w && kinds[slotOf(w)]?.some(b => b.base === w.base)).map(w => {
    const o = { id: String(w.id).replace(/\W/g, ''), base: w.base, rarity: int(w.rarity, 0, 0, 3), name: String(w.name || w.base).replace(/[<>&"'`]/g, '').slice(0, 40) };
    if (w.slot) o.slot = w.slot;
    for (const k of ['dmg', 'hp', 'ls', 'fire', 'frost', 'lvl', 'def', 'crit', 'ms']) o[k] = num(w[k], k === 'lvl' ? 1 : 0);
    if (!w.slot) { o.spd = num(w.spd, 1, 0.1, 10); o.gather = num(w.gather, 1, 1); }
    const plus = int(w.plus, 0, 0, PLUS_MAX);
    if (plus && w.raw) { // 강화 수치는 원래 값에서 다시 계산한다
      o.plus = plus; o.raw = { name: String(w.raw.name || w.base).replace(/[<>&"'`]/g, '').slice(0, 40) };
      for (const k of PLUS_STATS) { o.raw[k] = num(w.raw[k], 0); o[k] = plusStat(o.raw[k], plus); }
      o.name = `${o.raw.name} +${plus}`;
    }
    if (w.lock) o.lock = true;
    if (w.fresh) o.fresh = true;
    return o;
  });
  const items = cleanGear(s.items), store = cleanGear(s.store);
  const id = v => items.some(w => w.id === v) ? v : null, half = WORLD / 2, at = (p, d) => ({ x: num(p?.x, d.x, -half, half), z: num(p?.z, d.z, FROST.z - FROST.size / 2, SAND.z + SAND.size / 2) });
  return {
    level: int(s.level, 1, 1, 999), xp: int(s.xp, 0, 0), gold: int(s.gold, 0, 0), hp: num(s.hp, 100, 1), res: nums(s.res, state.res), kills: nums(s.kills, state.kills),
    items, store, frostSeen: !!s.frostSeen, sandSeen: !!s.sandSeen, equipped: id(s.equipped), armor: id(s.armor), ring: id(s.ring), bagLv: int(s.bagLv, 0, 0, BAG_UP.length),
    ...cleanGrowth(s, int(s.level, 1, 1, 999)),
    look: { head: int(s.look?.head, 0, 0, FACES.length - 1), helm: s.look?.helm !== false },
    quest: int(s.quest, 0, 0, QUESTS.length), questActive: !!s.questActive, questBase: int(s.questBase, 0, 0),
    structures: (Array.isArray(s.structures) ? s.structures : []).filter(o => o && Object.hasOwn(BUILD_DEFS, o.type)).map(o => ({ type: o.type, ...at(o, { x: 0, z: 0 }), rot: num(o.rot, 0), ...(o.type === 'field' && Object.hasOwn(CROPS, o.crop) ? { crop: o.crop, at: num(o.at, Date.now(), 0, Date.now()), wet: !!o.wet } : {}) })),
    meal: Object.hasOwn(MEALS, s.meal?.id) ? { id: s.meal.id, t: num(s.meal.t, 1, 0, MEALS[s.meal.id].time) } : null,
    town: Object.fromEntries(Object.keys(TOWN).filter(k => s.town?.[k]).map(k => [k, true])), jobs: int(s.jobs, 0, 0),
    job: s.job && JOBS.some(j => j.kind === s.job.kind && j.key === s.job.key) ? { kind: s.job.kind, key: s.job.key, n: int(s.job.n, 5, 1, 99), base: int(s.job.base, 0, 0) } : null,
    glider: !!s.glider, shrineDone: !!s.shrineDone, shrineChestOpened: !!s.shrineChestOpened,
    openedChests: (Array.isArray(s.openedChests) ? s.openedChests : []).filter(c => ['string', 'number'].includes(typeof c)),
    time: num(s.time, 0.28, 0, 1), spawn: at(s.spawn, { x: 0, z: 4 }), ...(s.pos ? { pos: at(s.pos, { x: 0, z: 5 }) } : {}),
  };
}
function cleanGrowth(s, level) {
  const ranks = { spin: 1 };
  let left = level - 1;
  for (const id of [...Object.keys(SKILLS), ...Object.keys(PASSIVES)]) {
    const min = id === 'spin' ? 1 : 0, v = clamp(Math.floor(Number(s.ranks?.[id]) || 0), min, SKILLS[id] ? SKILL_MAX : PASSIVE_MAX), n = Math.min(v - min, left);
    if (n + min) ranks[id] = n + min;
    left -= n;
  }
  const ok = id => typeof id === 'string' && Object.hasOwn(SKILLS, id) && ranks[id] ? id : null, a = ok(s.skills?.[0]) || 'spin', b = ok(s.skills?.[1]);
  return { ranks, skills: [a, b === a ? null : b] };
}
const parseSave = raw => { try { return cleanSave(JSON.parse(raw)); } catch { return null; } };
const readKey = k => { try { return localStorage.getItem(k); } catch { return null; } };
function writeKey(k, v) { try { localStorage.setItem(k, v); return true; } catch { return false; } }

// 자동 백업: 최근 3개. 게임을 켤 때, 10분마다, 그리고 저장을 덮어쓰기 직전에 남긴다
const BACKUP_KEY = 'wanderers-isle-backups-v1', BACKUP_MAX = 3;
function backups() {
  try { const l = JSON.parse(readKey(BACKUP_KEY)); return Array.isArray(l) ? l.filter(b => b && typeof b.raw === 'string' && Number.isFinite(b.t) && parseSave(b.raw)) : []; } catch { return []; }
}
function backup(force) {
  const raw = readKey(SAVE_KEY), list = backups();
  if (!parseSave(raw)) return;
  if (list[0] && (list[0].raw === raw || (!force && Date.now() - list[0].t < 5 * 60e3))) return;
  writeKey(BACKUP_KEY, JSON.stringify([{ t: Date.now(), raw }, ...list].slice(0, BACKUP_MAX)));
}
// 저장이 깨졌으면 가장 최근 백업으로 이어 간다
const loadSave = () => { const raw = readKey(SAVE_KEY); return parseSave(raw) || (raw ? parseSave(backups()[0]?.raw) : null); };
function replaceSave(s) { // 지금 상태를 백업해 두고 다른 세이브로 바꾼 뒤 새로 연다
  save(); backup(true);
  if (!writeKey(SAVE_KEY, JSON.stringify(s))) { toast('⚠️ 이 브라우저에서는 저장할 수 없다', '#ff9a9a'); return; }
  started = false; // 새로고침 직전의 자동 저장이 덮어쓰지 않게
  location.reload();
}
// 저장 코드: 다른 휴대폰으로 옮길 때 쓰는 글자
const CODE_HEAD = 'ISLE1.';
function exportCode() {
  save();
  const bytes = new TextEncoder().encode(JSON.stringify({ ...state, pos: { x: player.pos.x, z: player.pos.z } }));
  let bin = ''; for (const b of bytes) bin += String.fromCharCode(b);
  return CODE_HEAD + btoa(bin);
}
function importCode(code) {
  const c = code.replace(/\s/g, '');
  if (!c.startsWith(CODE_HEAD)) return null;
  try { return parseSave(new TextDecoder().decode(Uint8Array.from(atob(c.slice(CODE_HEAD.length)), x => x.charCodeAt(0)))); } catch { return null; }
}
function applySave(s) {
  Object.assign(state, s, { res: { ...state.res, ...s.res }, kills: { ...state.kills, ...s.kills } });
  for (const st of state.structures) addStructure(st, false);
  for (const c of chests) if (state.openedChests.includes(c.id)) { c.opened = true; c.open = 1; }
  if (state.shrineDone) revealShrineChest();
  if (s.pos) player.pos.set(s.pos.x, heightAt(s.pos.x, s.pos.z), s.pos.z);
  state.hp = Math.min(state.hp, maxHp());
  enterRegion();
}

// ============================================================
// 카메라 & 메인 루프
// ============================================================
let shake = 0;
const camTarget = new THREE.Vector3();
function updateCamera(dt) {
  camTarget.lerp(new THREE.Vector3(player.pos.x, player.pos.y + 1, player.pos.z), Math.min(1, dt * 8));
  const cp = Math.cos(camPitch), sp = Math.sin(camPitch);
  camera.position.set(camTarget.x + Math.sin(camYaw) * camDist * cp, camTarget.y + camDist * sp, camTarget.z + Math.cos(camYaw) * camDist * cp);
  const minY = heightAt(camera.position.x, camera.position.z) + 1.5;
  if (camera.position.y < minY) camera.position.y = minY;  // 언덕에 카메라가 파묻히지 않게
  if (shake > 0) { shake -= dt; camera.position.x += rand(-1, 1) * shake * 0.6; camera.position.y += rand(-1, 1) * shake * 0.6; }
  camera.lookAt(camTarget.x, camTarget.y + 0.6, camTarget.z);
  sky.position.copy(camera.position);
}

// 카메라와 캐릭터 사이를 가리는 나무는 반투명하게
const _seg = new THREE.Vector2();
function updateTreeFade(dt) {
  const cx = camera.position.x, cz = camera.position.z, cy = camera.position.y;
  const px = player.pos.x, pz = player.pos.z, py = player.pos.y + 1;
  _seg.set(px - cx, pz - cz);
  const len2 = _seg.lengthSq() || 1;
  for (const r of resources) {
    if (r.type !== 'tree') continue;
    let target = 1;
    if (r.alive && Math.abs(r.x - px) < 22 && Math.abs(r.z - pz) < 22) {
      const t = ((r.x - cx) * _seg.x + (r.z - cz) * _seg.y) / len2;   // 시선 위 위치 (0=카메라, 1=캐릭터)
      if (t > 0 && t < 1.08) {
        const lx = cx + _seg.x * t, lz = cz + _seg.y * t;
        const sightY = cy + (py - cy) * t;
        if (Math.hypot(r.x - lx, r.z - lz) < r.mesh.userData.w + 0.6 && sightY < r.mesh.position.y + r.mesh.userData.h) target = 0.25;
      }
    }
    if (target === 1 && !r.fadeObj) continue;
    r.fade = (r.fade ?? 1) + (target - (r.fade ?? 1)) * Math.min(1, dt * 8);
    const it = r.mesh.userData.nat;
    if (!r.alive && r.fadeObj) r.fade = 1; // 베어진 나무는 즉시 정리
    if (r.fade < 0.98) {
      if (!r.fadeObj) { r.fadeObj = natFadeObj(it, r.fade); scene.add(r.fadeObj); it.hidden = true; natSync(it); }
      for (const c of r.fadeObj.children) c.material.opacity = r.fade;
    } else if (r.fadeObj) {
      scene.remove(r.fadeObj); for (const c of r.fadeObj.children) c.material.dispose();
      r.fadeObj = null; r.fade = 1; it.hidden = false; natSync(it);
    }
  }
}

function updateWorld(dt) {
  if (windmillFan) windmillFan.rotation.z += dt * 0.8;
  if (snowfall.visible) { snowU.uC.value.copy(player.pos); snowU.uPx.value = renderer.getPixelRatio(); }
  for (const b of BOATS) { b.mesh.position.y = -0.25 + Math.sin(performance.now() / 900 + b.z) * 0.08; b.mesh.rotation.z = Math.sin(performance.now() / 1100 + b.z) * 0.04; }
  water.position.y = Math.sin(performance.now() / 1500) * 0.08;
  for (const c of clouds) { c.position.x += dt * 1.6; if (c.position.x > 200) c.position.x = -200; }
  if (fireflies.material.opacity > 0) {
    const arr = fireflyGeo.attributes.position.array, t = performance.now() / 1000;
    fireflyData.forEach((f, i) => {
      if (!f.init || Math.hypot(f.ax - player.pos.x, f.az - player.pos.z) > 22) {
        f.ax = player.pos.x + rand(-20, 20); f.az = player.pos.z + rand(-20, 20); f.init = true;
      }
      const x = f.ax + Math.sin(t * 0.5 + f.ph) * 1.5, z = f.az + Math.cos(t * 0.4 + f.ph * 1.3) * 1.5;
      arr[i * 3] = x; arr[i * 3 + 1] = Math.max(heightAt(x, z), 0) + 0.8 + Math.sin(t * 1.3 + f.ph) * 0.5; arr[i * 3 + 2] = z;
    });
    fireflyGeo.attributes.position.needsUpdate = true;
  }
  for (const r of resources) {
    if (r.shake > 0) { r.shake -= dt; r.mesh.rotation.z = Math.sin(r.shake * 60) * 0.06; if (r.shake <= 0) r.mesh.rotation.z = 0; natSync(r.mesh.userData.nat); }
    if (!r.alive || (r.type === 'bush' && !r.ripe)) {
      r.regrow -= dt;
      if (r.regrow <= 0) {
        if (r.type === 'bush') { r.ripe = true; r.mesh.userData.berries.visible = true; }
        else if (Math.hypot(r.x - player.pos.x, r.z - player.pos.z) > 3) { r.alive = true; r.hp = r.maxHp; r.mesh.visible = true; natSync(r.mesh.userData.nat); }
      }
    }
  }
  for (const s of [...structures, ...FIRES]) if (s.mesh.userData.flames) {
    const f = s.mesh.userData.flames, t = performance.now() / 100;
    f[0].scale.set(1, 1 + Math.sin(t) * 0.15, 1); f[1].scale.set(1, 1 + Math.cos(t * 1.3) * 0.2, 1); f[0].rotation.y = t * 0.2;
  }
  for (const c of chests) if (c.opened && c.open < 1) { c.open = Math.min(1, c.open + dt * 3); }
  for (const c of chests) c.mesh.userData.lid.rotation.x = -c.open * 1.9;
  for (let i = effects.length - 1; i >= 0; i--) {
    const e = effects[i]; e.t += dt; e.update(e.t);
    if (e.t >= e.dur) { scene.remove(e.m); effects.splice(i, 1); }
  }
}

const clock = new THREE.Clock();
let saveTimer = 0;
// 주인공 머리 위 레벨 표시
let levelTag = null;
function updateLevelTag(dt) {
  if (levelTag?.level !== state.level) {
    const pop = !!levelTag;
    if (levelTag) { scene.remove(levelTag.m); levelTag.m.material.map.dispose(); levelTag.m.material.dispose(); }
    const m = makeLabel(`Lv ${state.level}`, '#ffe9a8', 40);
    scene.add(m);
    levelTag = { level: state.level, m, base: m.scale.clone(), pop: pop ? 1 : 0 }; // 레벨이 오르면 잠깐 커진다
  }
  const t = levelTag;
  t.pop = Math.max(0, t.pop - dt * 1.2);
  t.m.scale.copy(t.base).multiplyScalar(1 + Math.sin(t.pop * Math.PI) * 0.8);
  t.m.position.set(player.pos.x, player.pos.y + (player.gliding ? 3.5 : 2.55), player.pos.z);
  t.m.visible = !player.dead;
}
function tick(dt) { // 게임 한 걸음 (그리기 제외)
  updateTime(dt);
  updatePlayer(dt);
  for (let i = enemies.length - 1; i >= 0; i--) if (!enemies[i].update(dt)) enemies.splice(i, 1);
  // 너무 먼 적 정리
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (!e.def.boss && e.pos.distanceTo(player.pos) > 90) { e.clear(); enemies.splice(i, 1); }
  }
  spawnLoop(dt);
  updateShots(dt);
  updateNpcs(dt);
  updateLoot(dt);
  updateCrystals(dt);
  updateWorld(dt);
  natLod(player.pos.x, player.pos.z);
  updateTreeFade(dt);
  updateBuild();
  updateLevelTag(dt);
  updateFishing(dt);
  updateFields();
  updateHud();
  drawMinimap();
  saveTimer += dt;
  if (saveTimer > 10) { saveTimer = 0; save(); if ((backupTimer += 10) >= 600) { backupTimer = 0; backup(); } }
}
let frameNo = 0;
if (COARSE) renderer.shadowMap.autoUpdate = false;
function loop() {
  requestAnimationFrame(loop);
  const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
  if (started) { autoResolution(raw); updateMusic(); }
  if (COARSE) renderer.shadowMap.needsUpdate = (frameNo++ & 1) === 0; // 휴대폰에서는 그림자를 한 장 걸러 갱신
  if (started) tick(dt);
  else {
    camYaw += dt * 0.05; // 타이틀 화면 회전
    updateTime(0);
  }
  updateCamera(dt);
  updateFloaters(dt);
  U.uTime.value = performance.now() / 1000;
  U.uPlayer.value.copy(player.pos);
  drawHeroView();
  if (composer && settings.quality === 'high') composer.render(); else renderer.render(scene, camera);
}

// ============================================================
// 시작
// ============================================================
let backupTimer = 0;
const existing = loadSave();
if (existing) $('btnContinue').classList.remove('hidden');
function startGame(cont) {
  placeTown();
  backup(!cont); // 새로 시작하면 이전 저장이 지워지므로 꼭 남긴다
  if (cont && existing) applySave(existing);
  else {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    const starter = makeWeapon(1, 0, '검'); starter.name = '낡은 나무 검';
    state.items.push(starter); state.equipped = starter.id;
  }
  if (!weapon()) { const s = makeWeapon(1, 0, '검'); state.items.push(s); state.equipped = s.id; }
  refreshHero();
  player.pos.y = heightAt(player.pos.x, player.pos.z);
  camYaw = Math.PI * 0.25;
  $('title').classList.add('hidden');
  $('hud').classList.remove('hidden');
  started = true;
  bossTimer.golem = bossTimer.giant = 0;
  if (!cont) setTimeout(() => toast('💬 마을 주민 모코에게 말을 걸어보자', '#ffd84a'), 800);
  sfx(523, 0.1, 'triangle', 0.05); setTimeout(() => sfx(784, 0.15, 'triangle', 0.05), 100);
}
$('btnNew').onclick = () => startGame(false);
$('btnNew').classList.remove('hidden');
if (loadMsg) loadMsg.textContent = '캐릭터 · 건물 에셋: KayKit by Kay Lousberg (CC0)';
$('btnContinue').onclick = () => startGame(true);
addEventListener('beforeunload', () => { if (started) save(); });

camTarget.set(0, 3, 0);
loop();

// 디버그/테스트용 핸들
window.__game = { tick, SCAMP, SBOSS, OASIS, structures, TOWN, BOARD, CROPS, statics, nearestInteract, interact, charm, get npcs() { return npcs; }, music, updateMusic, useSkill, enhance, areaLevel, learn, get actx() { return actx; }, renderer, get levelTag() { return levelTag; }, BOATS, FCAMP, FBOSS, shots, bossTimer, sail, QUESTS, heightAt, enterRegion, refreshHero, state, player, settings, loot, pickupItem, makeWeapon, makeWearable, makeGear, hurt: damagePlayer, maxHp, equip, addRes, toast, dropItem, npcs, enemies, resources, attack, hitResource, startGame, setYaw: y => { camYaw = y; }, setDist: d => { camDist = d; }, spawn: (t, x, z, el) => enemies.push(new Enemy(t, x, z, el)) };
