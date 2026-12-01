// ============================================================================
// 6. THREE.JS SCENE SETUP & UPGRADED WORLD BUILDER
// ============================================================================
let scene, camera, renderer, sunLight, ambLight;
const IS_MOBILE = (navigator.maxTouchPoints > 0 && Math.min(window.innerWidth, window.innerHeight) < 820) || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
const MAX_PIXEL_RATIO = IS_MOBILE ? 1.5 : 2;
const SHADOW_HALF = 22;
const sunOffset = new THREE.Vector3();
let dynPixelRatio = 0; // 동적 해상도 (0 = 미설정)
const perfStat = { acc: 0, n: 0 };
let waterMat, oceanMesh, foamMesh, waterfallMesh, waterfallTex = null, waterfallFoam = null;
let players = [];
let previewMesh = null, previewMesh2 = null;
let particlePool = [];

const curveUniform = { value: 1.0 };
const camTargetUniform = { value: new THREE.Vector3(0, 0, 0) };

function applyCurveShader(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCurve = curveUniform;
    shader.uniforms.uCamTarget = camTargetUniform;

    shader.vertexShader = 'uniform float uCurve;\nuniform vec3 uCamTarget;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `vec4 wp = modelMatrix * vec4(transformed, 1.0);
       float dz = wp.z - uCamTarget.z;
       wp.y -= uCurve * 0.0072 * dz * dz;
       vec4 mvPosition = viewMatrix * wp;
       gl_Position = projectionMatrix * mvPosition;`
    );
  };
  return material;
}

// ============================================================================
// [레트로] 렌더 모드 & 로우폴리 변환
// ============================================================================
// [레트로] 모든 머티리얼(실내·캐릭터 포함)의 마지막 색에 DS풍 RGB555 양자화 + 4×4 바이어 디더링을 건다
const _ditherFragOrig = THREE.ShaderChunk.dithering_fragment;
const _ditherParsOrig = THREE.ShaderChunk.dithering_pars_fragment;
const RETRO_PARS = `
float retroBayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  float v = i < 0.5 ? 0. : i < 1.5 ? 8. : i < 2.5 ? 2. : i < 3.5 ? 10. : i < 4.5 ? 12. : i < 5.5 ? 4. : i < 6.5 ? 14. : i < 7.5 ? 6. :
            i < 8.5 ? 3. : i < 9.5 ? 11. : i < 10.5 ? 1. : i < 11.5 ? 9. : i < 12.5 ? 15. : i < 13.5 ? 7. : i < 14.5 ? 13. : 5.;
  return v / 16.0;
}`;
const RETRO_FRAG = `
{ vec3 c0 = clamp(gl_FragColor.rgb, 0.0, 1.0);
  float lum = dot(c0, vec3(0.299, 0.587, 0.114));
  c0 = mix(vec3(lum), c0, 0.86);                 // 채도 살짝 낮춤 (쨍한 원색 → 파스텔)
  c0 = c0 * vec3(1.0, 0.985, 0.94) * 0.95 + vec3(0.045, 0.04, 0.03); // 따뜻한 톤 + 어두운 곳을 살짝 들어 올림
  gl_FragColor.rgb = c0; }
gl_FragColor.rgb = floor(clamp(gl_FragColor.rgb, 0.0, 1.0) * 31.0 + retroBayer4(gl_FragCoord.xy)) / 31.0;`;
THREE.Material.prototype.customProgramCacheKey = function () { return (this.userData.program || this.onBeforeCompile.toString()) + (state.dsRetro ? ':retro' : ':hd'); };
function applyRetroChunks() {
  THREE.ShaderChunk.dithering_pars_fragment = _ditherParsOrig + (state.dsRetro ? RETRO_PARS : '');
  THREE.ShaderChunk.dithering_fragment = _ditherFragOrig + (state.dsRetro ? RETRO_FRAG : '');
}
function setRenderMode(mode) {
  state.renderMode = mode;
  const wasRetro = state.dsRetro;
  state.dsRetro = mode !== 'hd';
  applyRetroChunks();
  const cv = document.getElementById('three-canvas');
  if (cv) cv.classList.toggle('ds-retro', state.dsRetro);
  const btn = document.getElementById('btn-retro');
  if (btn) {
    btn.textContent = { retro: '🕹️ 화면: 레트로', ds: '📺 화면: DS 픽셀', hd: '🌿 화면: 포근' }[mode];
    btn.classList.toggle('active', state.dsRetro);
  }
  if (renderer) {
    // 레트로: 계단 모양의 딱딱한 그림자 / 고해상도: 부드러운 그림자
    const t = THREE.PCFSoftShadowMap;
    if (renderer.shadowMap.type !== t || wasRetro !== state.dsRetro) {
      renderer.shadowMap.type = t;
      if (sunLight && sunLight.shadow.map) { sunLight.shadow.map.dispose(); sunLight.shadow.map = null; }
      scene.traverse((o) => {
        if (!o.material) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { m.needsUpdate = true; });
      });
    }
    resizeRenderer();
  }
  // 하늘: 레트로는 띠 모양, 포근 모드는 부드러운 그라데이션
  if (skyDomeMesh && skyDomeMesh.material.map) {
    const f = state.dsRetro ? THREE.NearestFilter : THREE.LinearFilter;
    skyDomeMesh.material.map.magFilter = f; skyDomeMesh.material.map.minFilter = f;
    skyDomeMesh.material.map.needsUpdate = true;
  }
  const vg = document.getElementById('cozy-vignette');
  if (vg) vg.style.display = state.dsRetro ? 'none' : '';
}

// 구·원기둥 등 둥근 도형의 분할 수를 줄이고, 면마다 법선을 따로 줘서 각진(플랫 셰이딩) 느낌을 낸다.
// 캐릭터(GLB)와 하늘 돔에는 적용하지 않는다.
function flatten(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.computeVertexNormals();
  if (g !== geo) geo.dispose();
  return g;
}
function enableLowPoly() {
  const T = THREE;
  const S0 = T.SphereGeometry, C0 = T.CylinderGeometry, K0 = T.ConeGeometry, To0 = T.TorusGeometry,
    I0 = T.IcosahedronGeometry, D0 = T.DodecahedronGeometry, Ci0 = T.CircleGeometry;
  T.SphereGeometry = function (r, w, h, ps, pl, ts, tl) { return flatten(new S0(r, Math.min(w || 8, 7), Math.min(h || 6, 5), ps, pl, ts, tl)); };
  T.CylinderGeometry = function (rt, rb, h, rs, hs, open, ts, tl) { return flatten(new C0(rt, rb, h, Math.min(rs || 8, 7), 1, open, ts, tl)); };
  T.ConeGeometry = function (r, h, rs, hs, open, ts, tl) { return flatten(new K0(r, h, Math.min(rs || 8, 6), 1, open, ts, tl)); };
  T.TorusGeometry = function (r, t, rs, ts, arc) { return flatten(new To0(r, t, Math.min(rs || 6, 4), Math.min(ts || 12, 10), arc)); };
  T.IcosahedronGeometry = function (r) { return flatten(new I0(r, 0)); };
  T.DodecahedronGeometry = function (r) { return flatten(new D0(r, 0)); };
  T.CircleGeometry = function (r, seg, ts, tl) { return new Ci0(r, Math.min(seg || 8, 8), ts, tl); };
}

// [최적화] 같은 색·옵션의 머티리얼은 하나만 만들어 공유 (메모리·셰이더 상태 전환 절감)
// 색을 나중에 바꾸는 머티리얼(지붕 등)은 makeMatUnique()를 쓴다.
const _matCache = new Map();
function makeMatUnique(color, opts) {
  return applyCurveShader(new THREE.MeshLambertMaterial(Object.assign({ color }, opts || {})));
}
function makeMat(color, opts) {
  let key = String(color);
  if (opts) {
    for (const k of Object.keys(opts)) {
      const v = opts[k];
      if (v !== null && typeof v === 'object') return makeMatUnique(color, opts); // 텍스처 등은 캐시 제외
      key += '|' + k + '=' + v;
    }
  }
  let m = _matCache.get(key);
  if (!m) { m = makeMatUnique(color, opts); _matCache.set(key, m); }
  return m;
}

// [최적화] 제거되는 오브젝트의 지오메트리 해제 (공유 머티리얼은 유지)
function disposeGeometries(obj) {
  if (!obj) return;
  obj.traverse((o) => { if (o.isMesh && o.geometry && !o.geometry.userData.shared) o.geometry.dispose(); });
}

// [최적화] 정적 월드 배칭: 움직이지 않는 메시를 머티리얼 단위로 합쳐 draw call을 줄인다.
// - 단색 불투명 머티리얼 → 정점 색상(vertexColors) 하나의 머티리얼로 통합
// - 투명/계절 변색 머티리얼 → 머티리얼별로 병합
// - 텍스처가 있는 메시(잔디·모래·절벽 등)는 그대로 둔다
let staticWorldGroup = null;
function batchGroupLocal(group, protectedMats) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const rel = new THREE.Matrix4();
  const pos = [], norm = [], col = [];
  const parts = { cast: { pos: [], norm: [], col: [] }, nocast: { pos: [], norm: [], col: [] } };
  const remove = [];
  group.traverse((o) => {
    if (!o.isMesh || o === group) return;
    const mat = o.material;
    if (!mat || mat.map || mat.transparent || !mat.isMeshLambertMaterial || protectedMats.has(mat)) return;
    const t = o.castShadow ? parts.cast : parts.nocast;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    rel.multiplyMatrices(inv, o.matrixWorld);
    g.applyMatrix4(rel);
    const p = g.attributes.position.array, na = g.attributes.normal.array;
    for (let i = 0; i < p.length; i++) { t.pos.push(p[i]); t.norm.push(na[i]); }
    for (let i = 0; i < p.length / 3; i++) t.col.push(mat.color.r, mat.color.g, mat.color.b);
    g.dispose();
    remove.push(o);
  });
  remove.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); });
  if (!batchGroupLocal.mat) batchGroupLocal.mat = applyCurveShader(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
  ['cast', 'nocast'].forEach((k) => {
    const t = parts[k];
    if (!t.pos.length) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(t.norm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(t.col, 3));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, batchGroupLocal.mat);
    m.castShadow = k === 'cast';
    m.receiveShadow = true;
    group.add(m);
  });
}

// [최적화] 야간 조명 풀: 마을 곳곳의 가로등 불빛(PointLight 13개 이상)을 모두 켜두는 대신
// 카메라 근처 4개만 실제 조명으로 켠다. 낮에는 조명 0개 → 모든 셰이더의 조명 연산이 크게 줄어듦.
const NIGHT_POOL_SIZE = 4;
const nightPool = [];
let nightPoolIntensity = 0;
let nightPoolTimer = 0;
const _tmpV = new THREE.Vector3();
function initNightPool() {
  for (let i = 0; i < NIGHT_POOL_SIZE; i++) {
    const l = new THREE.PointLight(0xffd275, 0, 9);
    l.visible = false;
    scene.add(l);
    nightPool.push(l);
  }
}
function isAttachedToScene(o) {
  while (o) { if (o === scene) return true; o = o.parent; }
  return false;
}
function updateNightPool(force) {
  const active = nightPoolIntensity > 0;
  // 원래 조명은 항상 끈다(보이지 않는 조명은 셰이더에서 제외됨)
  state.nightLights.forEach((l) => { l.visible = false; });
  if (!active) { nightPool.forEach((l) => { l.visible = false; }); return; }
  const tx = camTargetUniform.value.x, tz = camTargetUniform.value.z;
  const cands = [];
  state.nightLights.forEach((l) => {
    if (!isAttachedToScene(l)) return;
    l.getWorldPosition(_tmpV);
    const d = (_tmpV.x - tx) * (_tmpV.x - tx) + (_tmpV.z - tz) * (_tmpV.z - tz);
    if (d < 34 * 34) cands.push({ l, d, x: _tmpV.x, y: _tmpV.y, z: _tmpV.z });
  });
  cands.sort((a, b) => a.d - b.d);
  nightPool.forEach((pl, i) => {
    const c = cands[i];
    if (!c) { pl.intensity = 0; pl.visible = true; return; } // 개수 고정 → 셰이더 재컴파일 방지
    pl.visible = true;
    pl.position.set(c.x, c.y, c.z);
    pl.color.copy(c.l.color);
    pl.distance = c.l.distance;
    pl.intensity = nightPoolIntensity;
  });
}
function batchStaticWorld(candidates, protectedMats) {
  scene.updateMatrixWorld(true);
  const buckets = new Map();
  const toRemove = [];
  const nrm = new THREE.Matrix3();
  candidates.forEach((root) => {
    root.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const mat = o.material;
      if (!mat || Array.isArray(mat) || (mat.map && !mat.userData.landscapeBatch) || !mat.isMeshLambertMaterial) return;
      const isProtected = protectedMats.has(mat) || mat.transparent || !!mat.map;
      // 공간을 약 26유닛 칸으로 나눠 칸별로 합친다 → 화면/그림자 범위 밖의 칸은 통째로 컬링됨
      o.getWorldPosition(_tmpV);
      const cell = Math.floor((_tmpV.x + 65) / 26) + ',' + Math.floor((_tmpV.z + 65) / 26);
      const key = cell + (isProtected ? '|m:' + mat.uuid : '|vc') + (o.castShadow ? ':c' : '');
      let b = buckets.get(key);
      if (!b) { b = { mat: isProtected ? mat : null, cast: o.castShadow, pos: [], norm: [], col: [], uv: [] }; buckets.set(key, b); }
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g.applyMatrix4(o.matrixWorld);
      const p = g.attributes.position.array;
      const nAttr = g.attributes.normal;
      for (let i = 0; i < p.length; i++) b.pos.push(p[i]);
      if (nAttr) { const na = nAttr.array; for (let i = 0; i < na.length; i++) b.norm.push(na[i]); }
      else { for (let i = 0; i < p.length; i++) b.norm.push(0); }
      if (mat.map && g.attributes.uv) for (const v of g.attributes.uv.array) b.uv.push(v);
      if (!isProtected) {
        const c = mat.color;
        for (let i = 0; i < p.length / 3; i++) b.col.push(c.r, c.g, c.b);
      }
      g.dispose();
      toRemove.push(o);
    });
  });
  toRemove.forEach((o) => { if (o.parent) o.parent.remove(o); o.geometry.dispose(); });
  // 비어버린 그룹 정리
  candidates.forEach((root) => {
    let hasMesh = false;
    root.traverse((o) => { if (o.isMesh || o.isLight) hasMesh = true; });
    if (!hasMesh && root.parent) root.parent.remove(root);
  });

  staticWorldGroup = new THREE.Group();
  staticWorldGroup.name = 'staticWorld';
  const vcMat = applyCurveShader(new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }));
  buckets.forEach((b) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.norm, 3));
    if (b.uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    if (!b.mat) geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, b.mat || vcMat);
    mesh.castShadow = b.cast;
    mesh.receiveShadow = true;
    mesh.matrixAutoUpdate = false;
    staticWorldGroup.add(mesh);
  });
  scene.add(staticWorldGroup);
  return { removed: toRemove.length, batches: buckets.size };
}

function initThree() {
  const canvas = document.getElementById('three-canvas');
  // [그래픽] PC(저밀도 화면)에선 계단 현상을 없애려고 MSAA를 켬. 폰은 화면 밀도가 높아 꺼도 충분하고 더 가벼움
  renderer = new THREE.WebGLRenderer({ canvas, antialias: !IS_MOBILE && (window.devicePixelRatio || 1) < 1.5, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  scene = new THREE.Scene();
  scene.background = new THREE.Color(TIME_MODES[0].sky);
  scene.fog = new THREE.Fog(TIME_MODES[0].fog, 38, 102);

  camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.5, 180);
  camera.position.set(0, 14.5, 15.5);

  ambLight = new THREE.HemisphereLight(0xeaf1fb, 0x99a06e, 0.8); // 하늘빛·잔디 반사광 → 그림자가 푸르스름하고 부드럽게
  scene.add(ambLight);

  sunLight = new THREE.DirectionalLight(0xfff1d8, 1.12);
  sunLight.position.set(28, 42, 22);
  sunLight.castShadow = true;
  // [최적화] 그림자 카메라를 맵 전체(76×76) 대신 플레이어 주변(44×44)만 덮게 하고 따라다니게 함
  // → 같은 해상도로 그림자가 약 3배 선명해지고, 그림자 패스에 그려지는 물체 수도 줄어듦
  sunLight.shadow.mapSize.set(1024, 1024); // 레트로 픽셀 그림자 (고해상도 모드에서도 충분)
  sunLight.shadow.camera.near = 4;
  sunLight.shadow.camera.far = 110;
  const d = SHADOW_HALF;
  sunLight.shadow.camera.left = -d;
  sunLight.shadow.camera.right = d;
  sunLight.shadow.camera.top = d;
  sunLight.shadow.camera.bottom = -d;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.02;
  scene.add(sunLight);
  scene.add(sunLight.target);
  sunOffset.set(28, 42, 22).normalize().multiplyScalar(48);

  // Nintendo DS Dual-Screen Pastel Sky Gradient Dome (sky/d_2d_b_cld)
  const skyGeo = new THREE.SphereGeometry(145, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({
    map: createDSSkyTexture(SEASONS[0].skyTop, SEASONS[0].skyMid, SEASONS[0].skyHoriz),
    side: THREE.BackSide,
    fog: false
  });
  skyDomeMesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(skyDomeMesh);

  resizeRenderer();
  window.addEventListener('resize', resizeRenderer);
}

function resizeRenderer() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  if (state.dsRetro) {
    // 화면 크기와 상관없이 세로 해상도를 고정 → 폰·PC 어디서나 같은 굵기의 픽셀
    // 픽셀 하나 = 화면 정수배(2·3칸) → 픽셀 굵기가 고르게 (소수 배율이면 뭉개지고 들쭉날쭉해 보임)
    const px = state.renderMode === 'ds' ? Math.max(3, Math.floor(h / 250)) : Math.max(2, Math.floor(h / 380));
    renderer.setPixelRatio(1);
    renderer.setSize(Math.max(160, Math.ceil(w / px)), Math.max(120, Math.ceil(h / px)), false);
  } else {
    const maxPr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
    if (!dynPixelRatio || dynPixelRatio > maxPr) dynPixelRatio = maxPr;
    renderer.setPixelRatio(dynPixelRatio);
    renderer.setSize(w, h, false);
  }
}

