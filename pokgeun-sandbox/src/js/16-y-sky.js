/* ===== 하늘: 시간에 따라 바뀌는 색 · 해 · 달 · 별 · 뭉게구름 (떠돌이 섬의 하늘 돔을 우리 색으로, 2026-12-23) =====
   지평선 색은 안개 색(S3.background)과 똑같아서 먼 땅이 하늘로 부드럽게 녹아들어요. */
let CZSKY = null;
const CZSU = { hor: { value: new THREE.Color() }, top: { value: new THREE.Color() }, cl: { value: new THREE.Color() }, sc: { value: new THREE.Color() }, sun: { value: new THREE.Vector3(0, 1, 0) }, moon: { value: new THREE.Vector3(0, -1, 0) }, night: { value: 0 }, dusk: { value: 0 }, cov: { value: 0 }, t: { value: 0 } };
function czSky() {
  if (CZSKY) return CZSKY;
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, fog: false, uniforms: CZSU,
    vertexShader: "varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * viewMatrix * vec4(position * 20.0 + cameraPosition, 1.0); gl_Position = p; }",
    fragmentShader: `uniform vec3 hor, top, cl, sc, sun, moon; uniform float night, dusk, cov, t; varying vec3 vD;
float h2(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
float n(vec2 p, float w){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, w), b = mod(i.x + 1.0, w); return mix(mix(h2(vec2(a, i.y)), h2(vec2(b, i.y)), f.x), mix(h2(vec2(a, i.y + 1.0)), h2(vec2(b, i.y + 1.0)), f.x), f.y); }
float puff(vec2 p){ return n(p, 24.0) * .55 + n(p * 2.0 + vec2(0.0, 7.0), 48.0) * .28 + n(p * 4.0 + vec2(0.0, 3.0), 96.0) * .17; }
void main(){ vec3 d = normalize(vD); float h = d.y; vec3 c = mix(hor, top, smoothstep(.02, .46, h));
  float s = max(dot(d, sun), 0.0); c += sc * (pow(s, 6.0) * .22 * dusk + pow(s, 48.0) * .28) * (1.0 - night) * (1.0 - cov); c = mix(c, vec3(1.0, .97, .86) * 1.15, smoothstep(.9988, .9993, s) * (1.0 - cov) * (1.0 - night));
  if (night > .02) { vec2 q = vec2(atan(d.z, d.x) * 28.0, asin(clamp(h, -1.0, 1.0)) * 34.0), id = floor(q); float r = h2(id), tw = .6 + .4 * sin(t * (1.5 + r * 3.0) + r * 40.0); vec2 o = fract(q) - .5 - (vec2(h2(id + 3.1), h2(id + 7.7)) - .5) * .6; o.x *= max(.25, sqrt(1.0 - h * h));
    c += vec3(.85, .9, 1.0) * smoothstep(.075, .0, length(o)) * step(.74, r) * tw * (.5 + r) * night * smoothstep(.02, .16, h) * (1.0 - cov);
    float m = max(dot(d, moon), 0.0); vec3 mx = normalize(cross(moon, vec3(0.0, 1.0, 0.0))), my = cross(mx, moon); vec2 mp = vec2(dot(d, mx), dot(d, my)) / .058; float disc = smoothstep(1.0, .93, length(mp)) * step(0.0, dot(d, moon));
    float cr = smoothstep(.3, .22, length(mp - vec2(.3, .22))) + smoothstep(.2, .14, length(mp + vec2(.38, .1))) + smoothstep(.16, .1, length(mp - vec2(-.05, -.48))); c += vec3(.45, .55, .85) * (pow(m, 60.0) * .16 + pow(m, 500.0) * .3) * night * (1.0 - cov); c = mix(c, vec3(1.0, .96, .84) * (1.0 - cr * .1), disc * night * (1.0 - cov * .8)); }
  if (h > 0.0) { vec2 p = vec2((atan(d.z, d.x) / 6.2831853 + .5) * 24.0 + t * .012, h * 13.0); float a = puff(p), b = puff(p + vec2(.12, .38)), k = smoothstep(.5, .6, a - h * .55 + .06 + cov * .2) * smoothstep(.015, .09, h) * smoothstep(.62, .3, h);
    vec3 cc = mix(cl * .86 + hor * .1, cl, clamp((a - b) * 3.2 + .55, 0.0, 1.0)); c = mix(c, cc, k * (.88 - night * .35)); }
  gl_FragColor = vec4(min(c, 1.0), 1.0);   // 안개 색과 똑같이 보이도록 톤 매핑은 하지 않아요
#include <colorspace_fragment>
}` });
  CZSKY = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), m); CZSKY.frustumCulled = false; CZSKY.renderOrder = -1000; CZSKY.matrixAutoUpdate = false; S3.add(CZSKY); return CZSKY;
}
const SKC = { day: [0x58ade8, 0xffffff], dusk: [0x6d7fc6, 0xffd9cf], night: [0x0b1540, 0x3a4a80] };
function czSkyTick(dk) {   // wxApply 다음에: S3.background는 이미 날씨까지 섞인 지평선 색
  const out = GKIND === "village" || GKIND === "wild", m = czSky(); m.visible = out && !!S3.background && S3.background.isColor; if (!m.visible) return;
  const h = clock % 24, n = clamp((dk / .55 - .25) / .75, 0, 1), du = clamp(1 - Math.abs(h - 18.2) / 1.8, 0, 1) + clamp(1 - Math.abs(h - 5.8) / 1.3, 0, 1) * .6, u = CZSU, q = new THREE.Color(), cv = clamp((WX.cloud || 0) * .9, 0, 1);
  const mix3 = (c, i) => c.setHex(SKC.day[i]).lerp(q.setHex(SKC.dusk[i]), Math.min(1, du)).lerp(q.setHex(SKC.night[i]), n);
  u.hor.value.copy(S3.background); mix3(u.top.value, 0).lerp(S3.background, cv * .75); mix3(u.cl.value, 1).lerp(S3.background, cv * .45); u.sc.value.setHex(0xfff0c8).lerp(q.setHex(0xff9a5a), Math.min(1, du));
  const sa = (h - 6) / 12 * Math.PI, el = Math.sin(sa) * 1.05, az = -Math.cos(sa); u.sun.value.set(-az, Math.max(-.3, el) * .9 + .02, -.62).normalize();
  const ma = ((h + 24 - 19) % 24) / 10 * Math.PI; u.moon.value.set(Math.cos(ma) * .95, .06 + Math.sin(clamp(ma, 0, Math.PI)) * .12, -.8).normalize();
  u.night.value = n; u.dusk.value = Math.min(1, du) * (1 - n * .6); u.cov.value = cv; u.t.value = vtime % 7200;
}
