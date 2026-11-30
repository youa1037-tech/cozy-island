// ============================================================================
// [그래픽 2차] 물 · 물가 · 하늘 · 별
// - 바다/강/연못: 셰이더로 물결 띠, 바닥에 비치는 빛 그물(코스틱), 반짝임
// - 물가: 모래 위로 밀려왔다 빠지는 얇은 물 + 하얀 거품 + 젖은 모래
// - 하늘: 고도에 따른 그라데이션 (게임 카메라에 실제로 보이는 띠에 맞춰 색 단계를 모음)
// - 밤: 반짝이는 별과 가끔 지나가는 별똥별
// ============================================================================

// 모든 물 머티리얼이 함께 쓰는 값 (시간·밤낮 색)
const WATER_U = {
  uTime: { value: 0 },
  uTint: { value: new THREE.Color(1, 1, 1) },
  uRefl: { value: new THREE.Color(0, 0, 0) },
  uNight: { value: 0 },
  uShore: { value: SHORE_Z }
};

const WATER_VS = `
uniform float uCurve;
uniform vec3 uCamTarget;
uniform float uTime;
uniform float uMode;
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  if (uMode < 0.5) {
    float ph = wp.z * 0.95 + sin(wp.x * 0.31 + uTime * 0.5) * 0.9 + sin(wp.x * 0.12 - uTime * 0.23) * 1.5 + uTime * 1.05;
    wp.y += sin(ph) * 0.025;
  }
  float dz = wp.z - uCamTarget.z;
  wp.y -= uCurve * 0.0072 * dz * dz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

// 공통: 해시 + 일렁이는 빛 그물(보로노이 경계선)
const WATER_COMMON = `
uniform float uTime;
uniform float uMode;
uniform float uNight;
uniform float uShore;
uniform vec3 uTint;
uniform vec3 uRefl;
varying vec3 vW;
#include <dithering_pars_fragment>
#include <fog_pars_fragment>
float wHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 wHash2(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}
float causticNet(vec2 p, float t) {
  vec2 i = floor(p), f = fract(p);
  float d1 = 8.0, d2 = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 h = wHash2(i + o);
      vec2 r = o + 0.5 + 0.4 * sin(t + 6.2831 * h) - f;
      float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
    }
  }
  return 1.0 - smoothstep(0.0, 0.16, sqrt(d2) - sqrt(d1));
}`;

// uMode: 0 바다 · 1 강(남쪽으로 흐름) · 2 연못(잔잔함)
const WATER_FS = WATER_COMMON + `
void main() {
  vec2 p = vW.xz;
  float t = uTime;
  float depth, ph;
  if (uMode < 0.5) {
    depth = clamp((p.y - uShore) / 10.0, 0.0, 1.0);
    ph = p.y * 0.95 + sin(p.x * 0.31 + t * 0.5) * 0.9 + sin(p.x * 0.12 - t * 0.23) * 1.5 + t * 1.05;
  } else if (uMode < 1.5) {
    depth = 0.38;
    ph = p.y * 1.7 - t * 2.4 + sin(p.x * 1.4 + t * 0.7) * 0.7;
  } else {
    depth = 0.3;
    ph = (p.x * 0.6 + p.y) * 1.3 - t * 0.9 + sin(p.x * 0.9 + t * 0.4) * 0.6;
  }
  float w = sin(ph);
  float w2 = 0.5 + 0.5 * sin(ph * 0.5 + 1.7 + sin(p.x * 0.21 + t * 0.3) * 2.0);
  vec3 shallow = vec3(0.55, 0.86, 0.84);
  vec3 mid = vec3(0.29, 0.69, 0.85);
  vec3 deep = vec3(0.17, 0.47, 0.76);
  vec3 col = mix(shallow, mid, smoothstep(0.0, 0.35, depth));
  col = mix(col, deep, smoothstep(0.3, 1.0, depth));
  // 물결 골은 어둡게, 마루는 밝은 선으로
  float trough = smoothstep(0.3, -0.95, w);
  col *= mix(vec3(1.0), vec3(0.80, 0.87, 0.95), trough * (0.35 + 0.4 * w2));
  float crest = smoothstep(0.78, 0.98, w) * (0.35 + 0.65 * w2);
  col = mix(col, vec3(0.82, 0.96, 1.0), crest * 0.5);
  // 바닥에 비치는 빛 그물 (얕을수록 또렷)
  vec2 cp = p * 0.8 + 0.3 * vec2(sin(p.y * 1.3 + t * 0.6), sin(p.x * 1.1 - t * 0.5));
  col += vec3(0.80, 0.96, 1.0) * causticNet(cp, t * 0.8) * mix(0.42, 0.14, depth);
  // 반짝임
  float g = wHash(floor(p * 5.0) + mod(floor(t * 1.5), 97.0) * 3.17);
  float glint = step(0.993, g) * (0.5 + 0.5 * sin(t * 10.0 + g * 40.0));
  col = col * uTint + uRefl;
  col += mix(vec3(1.0), vec3(0.65, 0.85, 1.0), uNight) * glint * mix(0.45, 0.7, uNight);
  gl_FragColor = vec4(col, mix(0.6, 0.95, smoothstep(0.0, 0.35, depth)));
  #include <fog_fragment>
  #include <dithering_fragment>
}`;

// 물가: 모래 위로 얇게 밀려오는 물. SHORE_Z(모래와 바닷물이 만나는 선) 근처에만 깐다
const SWASH_FS = WATER_COMMON + `
void main() {
  vec2 p = vW.xz;
  float t = uTime;
  // 물이 닿은 가장 앞쪽 줄 (z가 작을수록 모래 위쪽까지 올라온 것)
  float reach = uShore - 0.55 - 0.5 * sin(t * 0.75 + p.x * 0.05) - 0.18 * sin(p.x * 0.37 + t * 1.3) - 0.07 * sin(p.x * 1.7 - t * 0.6);
  float under = p.y - reach;
  float wet = smoothstep(uShore - 1.45, uShore - 0.95, p.y);
  vec4 o = vec4(0.42, 0.33, 0.22, 0.2 * wet); // 물이 빠진 뒤 젖은 모래
  if (under > 0.0) {
    float a = smoothstep(0.0, 0.5, under);
    vec2 cp = p * 1.1 + 0.25 * vec2(sin(p.y * 2.0 + t), sin(p.x * 1.7 - t * 0.8));
    vec3 wc = vec3(0.60, 0.88, 0.86) + vec3(0.25, 0.3, 0.3) * causticNet(cp, t) * 0.6;
    o = vec4(wc, mix(0.3, 0.6, a));
  }
  // 앞쪽 거품 줄 + 뒤따르는 레이스 거품
  float fw = 0.09 + 0.05 * sin(p.x * 2.3 + t * 1.7);
  float foam = 1.0 - smoothstep(fw * 0.4, fw, abs(under - fw * 0.6));
  float lace = smoothstep(0.55, 0.85, sin(p.x * 4.3 + sin(p.y * 6.0 + t) * 1.6) * sin(p.y * 5.3 - t * 1.6 + p.x * 0.7));
  lace *= step(0.0, under) * (1.0 - smoothstep(0.15, 0.9, under));
  o = mix(o, vec4(1.0, 1.0, 1.0, 0.95), max(foam, lace * 0.7));
  o.a *= 1.0 - smoothstep(uShore + 0.15, uShore + 0.75, p.y); // 깊은 물 위에선 바다 셰이더에 맡김
  o.rgb = o.rgb * uTint + uRefl * 0.6;
  gl_FragColor = o;
  #include <fog_fragment>
  #include <dithering_fragment>
}`;

// mode: 0 바다 · 1 강 · 2 연못 · 3 물가
function makeWaterMaterial(mode) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog]);
  Object.assign(uniforms, WATER_U, { uCurve: curveUniform, uCamTarget: camTargetUniform, uMode: { value: mode } });
  const m = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: WATER_VS,
    fragmentShader: mode === 3 ? SWASH_FS : WATER_FS,
    transparent: true,
    depthWrite: false,
    fog: true
  });
  if (mode === 3) { m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2; }
  return m;
}

// 시간대·날씨에 맞춰 물빛 조정 (applyTimeMode에서 부름)
function setWaterLook(timeIndex, weather, horizonHex) {
  const tint = timeIndex === 2 ? [0.34, 0.34, 0.58] : timeIndex === 1 ? [1.02, 0.84, 0.76] : [1, 1, 1];
  const wk = weather === 'rain' ? 0.45 : weather === 'snow' ? 0.3 : weather === 'cloud' ? 0.18 : 0;
  WATER_U.uTint.value.setRGB(
    tint[0] + (0.74 * tint[0] - tint[0]) * wk,
    tint[1] + (0.78 * tint[1] - tint[1]) * wk,
    tint[2] + (0.82 * tint[2] - tint[2]) * wk
  );
  const rk = timeIndex === 2 ? 0.14 : timeIndex === 1 ? 0.12 : 0;
  WATER_U.uRefl.value.set(horizonHex).multiplyScalar(rk);
  WATER_U.uNight.value = timeIndex === 2 ? 1 : 0;
  starAlphaGoal = timeIndex === 2 ? (weather === 'sun' ? 1 : weather === 'cloud' ? 0.35 : 0) : 0;
}

// ---------------------------------------------------------------- 하늘
const SKY_U = {
  uTop: { value: new THREE.Color(0x3e96e8) },
  uMid: { value: new THREE.Color(0x7bc6f7) },
  uHor: { value: new THREE.Color(0xeef9ff) },
  uBands: { value: 0 }
};
// 게임 카메라는 땅을 내려다봐서 하늘 돔의 고도 -12°~-20° 띠만 화면 위쪽에 보인다.
// 그래서 가운데색 → 지평선색 단계를 그 띠 안에 모아 둔다.
const SKY_VS = `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FS = `
uniform vec3 uTop;
uniform vec3 uMid;
uniform vec3 uHor;
uniform float uBands;
varying vec3 vDir;
#include <dithering_pars_fragment>
void main() {
  float e = normalize(vDir).y;
  float a = clamp((0.06 - e) / 0.27, 0.0, 1.0);
  float b = clamp((-0.19 - e) / 0.15, 0.0, 1.0);
  if (uBands > 0.5) { a = floor(a * 5.0 + 0.5) / 5.0; b = floor(b * 5.0 + 0.5) / 5.0; }
  else { a = a * a * (3.0 - 2.0 * a); b = b * b * (3.0 - 2.0 * b); }
  gl_FragColor = vec4(mix(mix(uTop, uMid, a), uHor, b), 1.0);
  #include <dithering_fragment>
}`;

function createSkyDome() {
  const mat = new THREE.ShaderMaterial({ uniforms: SKY_U, vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, fog: false });
  skyDomeMesh = new THREE.Mesh(new THREE.SphereGeometry(145, 32, 24), mat);
  skyDomeMesh.renderOrder = -10;
  scene.add(skyDomeMesh);
  buildStars();
}

function setSkyColors(top, mid, hor) {
  SKY_U.uTop.value.setStyle(top);
  SKY_U.uMid.value.setStyle(mid);
  SKY_U.uHor.value.setStyle(hor);
}

// ---------------------------------------------------------------- 별 · 별똥별
const STAR_U = { uTime: { value: 0 }, uPR: { value: 1 }, uAlpha: { value: 0 } };
let starPoints = null, shootStar = null, starAlphaGoal = 0;
const shoot = { t: -1, wait: 6, dir: new THREE.Vector3() };

const STAR_VS = `
uniform float uTime;
uniform float uPR;
uniform float uAlpha;
attribute float aSize;
attribute float aPhase;
attribute float aKind;
attribute vec3 aColor;
varying vec3 vC;
varying float vTw;
varying float vKind;
void main() {
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  float tw = 0.6 + 0.4 * sin(uTime * (1.3 + fract(aPhase * 7.3) * 2.2) + aPhase * 6.2831);
  vTw = tw * uAlpha;
  vC = aColor;
  vKind = aKind;
  gl_PointSize = aSize * uPR * (aKind > 0.5 ? (0.75 + 0.4 * tw) : 1.0);
}`;
// 큰 별은 십자 모양으로 빛나고, 작은 별은 동그란 점
const STAR_FS = `
varying vec3 vC;
varying float vTw;
varying float vKind;
void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float d = length(p);
  float a;
  if (vKind > 0.5) {
    float rx = max(0.0, 1.0 - abs(p.y) * 7.0) * (1.0 - abs(p.x));
    float ry = max(0.0, 1.0 - abs(p.x) * 7.0) * (1.0 - abs(p.y));
    a = smoothstep(0.42, 0.0, d) * 0.9 + (rx + ry) * 0.85 + smoothstep(1.0, 0.0, d) * 0.15;
  } else {
    a = smoothstep(1.0, 0.2, d);
  }
  a *= vTw;
  if (a < 0.01) discard;
  gl_FragColor = vec4(vC, a);
}`;

function buildStars() {
  let seed = 4242;
  const r = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const N = 320, R = 138;
  const pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
  const size = new Float32Array(N), phase = new Float32Array(N), kind = new Float32Array(N);
  const palette = [[1, 1, 1], [0.72, 0.95, 1], [0.8, 0.88, 1], [1, 0.85, 0.95], [1, 1, 1]];
  const D = Math.PI / 180;
  for (let i = 0; i < N; i++) {
    const band = i < 250; // 대부분은 화면에 실제로 보이는 북쪽 하늘 띠에
    const el = (band ? -(7 + 14 * Math.pow(r(), 1.25)) : (-28 + r() * 80)) * D;
    const az = (band ? (r() * 2 - 1) * 85 : r() * 360) * D;
    pos[i * 3] = Math.sin(az) * Math.cos(el) * R;
    pos[i * 3 + 1] = Math.sin(el) * R;
    pos[i * 3 + 2] = -Math.cos(az) * Math.cos(el) * R;
    const k = r() < 0.17 ? 1 : 0;
    kind[i] = k;
    size[i] = k ? 7 + r() * 7 : 1.4 + r() * 2.2;
    phase[i] = r();
    const c = palette[Math.floor(r() * palette.length)];
    col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
  geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1));
  geo.setAttribute('aKind', new THREE.BufferAttribute(kind, 1));
  starPoints = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms: STAR_U, vertexShader: STAR_VS, fragmentShader: STAR_FS,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
  }));
  starPoints.frustumCulled = false;
  starPoints.visible = false;
  skyDomeMesh.add(starPoints);

  shootStar = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms: { uA: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uA; varying vec2 vUv;
      void main() {
        float w = 1.0 - smoothstep(0.0, 0.5, abs(vUv.y - 0.5) * (1.4 - vUv.x * 0.6));
        float a = (pow(vUv.x, 2.2) * w + smoothstep(0.9, 1.0, vUv.x) * w * 0.8) * uA;
        gl_FragColor = vec4(0.88, 0.96, 1.0, a);
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide
  }));
  shootStar.scale.set(16, 0.45, 1);
  shootStar.visible = false;
  skyDomeMesh.add(shootStar);
}

// 메인 루프에서 매 프레임 부름
function updateWaterSky(elapsed, dt) {
  const t = elapsed % 3600;
  WATER_U.uTime.value = t;
  if (!skyDomeMesh || !skyDomeMesh.visible || !starPoints) return;
  STAR_U.uTime.value = t;
  STAR_U.uPR.value = state.dsRetro ? 0.6 : renderer.getPixelRatio();
  const a = STAR_U.uAlpha.value;
  STAR_U.uAlpha.value = a + (starAlphaGoal - a) * Math.min(1, dt * 2);
  starPoints.visible = STAR_U.uAlpha.value > 0.01;

  // 별똥별: 맑은 밤에 7~22초마다 하나씩
  if (shoot.t < 0) {
    if (starAlphaGoal < 0.9) { shootStar.visible = false; return; }
    shoot.wait -= dt;
    if (shoot.wait > 0) return;
    const D = Math.PI / 180, R = 134;
    const el = -(9 + Math.random() * 6) * D, az = (Math.random() * 2 - 1) * 50 * D;
    shootStar.position.set(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, -Math.cos(az) * Math.cos(el) * R);
    shootStar.updateMatrixWorld();
    shootStar.lookAt(skyDomeMesh.position.x, skyDomeMesh.position.y + shootStar.position.y, skyDomeMesh.position.z);
    const ang = Math.random() < 0.5 ? -0.42 : Math.PI + 0.42; // 오른쪽 아래 또는 왼쪽 아래로
    shootStar.rotateZ(ang);
    shoot.dir.set(1, 0, 0).applyQuaternion(shootStar.quaternion);
    shoot.t = 0;
    shootStar.visible = true;
  }
  shoot.t += dt;
  const dur = 0.85;
  shootStar.position.addScaledVector(shoot.dir, 34 * dt);
  shootStar.material.uniforms.uA.value = Math.sin(Math.PI * Math.min(1, shoot.t / dur)) * STAR_U.uAlpha.value;
  if (shoot.t >= dur) { shoot.t = -1; shoot.wait = 7 + Math.random() * 15; shootStar.visible = false; }
}
