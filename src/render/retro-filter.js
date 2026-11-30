// ============================================================================
// [레트로 필터] 배경은 작은 화면에 그려 픽셀로 키우고(색 줄이기 + 바이어 디더링 + 은은한 주사선),
// 캐릭터(1P·2P)는 원래 해상도로 따로 그려 테두리를 둘러 위에 얹는다.
// 두 장면의 깊이를 비교해서 나무·건물 뒤에 있는 캐릭터는 그대로 가려진다.
//
//  1) 배경 패스   : 카메라 레이어 0 → 작은 렌더 타깃 (깊이 텍스처 포함). 캐릭터 그림자도 여기 그려짐
//  2) 캐릭터 패스 : 카메라 레이어 1 → 화면 크기 렌더 타깃 (투명 바탕)
//  3) 합성        : 화면 전체 사각형 하나로 두 장을 합침
// ============================================================================
const CRISP_LAYER = 1;
const RETRO = { rtW: null, rtC: null, w: 0, h: 0, cw: 0, ch: 0, scene: null, cam: null, mat: null, lightScan: 0, insideKey: '' };
const _rtSize = new THREE.Vector2();
const _prevClear = new THREE.Color();

const RETRO_VS = `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;
const RETRO_FS = `
uniform sampler2D tWorld;
uniform sampler2D tWorldDepth;
uniform sampler2D tChar;
uniform sampler2D tCharDepth;
uniform vec2 uWorldRes;
uniform vec2 uOutline;
uniform float uLevels;
varying vec2 vUv;
float rBayer4(vec2 p) {
  vec2 q = mod(floor(p), 4.0);
  float i = q.x + q.y * 4.0;
  float v = i < 0.5 ? 0. : i < 1.5 ? 8. : i < 2.5 ? 2. : i < 3.5 ? 10. : i < 4.5 ? 12. : i < 5.5 ? 4. : i < 6.5 ? 14. : i < 7.5 ? 6. :
            i < 8.5 ? 3. : i < 9.5 ? 11. : i < 10.5 ? 1. : i < 11.5 ? 9. : i < 12.5 ? 15. : i < 13.5 ? 7. : i < 14.5 ? 13. : 5.;
  return v / 16.0;
}
// 이웃 칸에 '배경보다 앞에 있는' 캐릭터가 있으면 1
float charAt(vec2 uv, float dw) {
  vec4 c = texture2D(tChar, uv);
  float d = texture2D(tCharDepth, uv).r;
  return (c.a > 0.5 && d <= dw + 0.00002) ? 1.0 : 0.0;
}
void main() {
  // 배경: 작은 화면의 한 픽셀 단위로 색 줄이기 + 디더링 + 주사선
  vec2 wp = floor(vUv * uWorldRes);
  vec3 w = texture2D(tWorld, vUv).rgb;
  float dw = texture2D(tWorldDepth, vUv).r;
  w = floor(clamp(w, 0.0, 1.0) * uLevels + rBayer4(wp)) / uLevels;
  w *= mod(wp.y, 2.0) < 1.0 ? 1.0 : 0.95;

  vec4 c = texture2D(tChar, vUv);
  float dc = texture2D(tCharDepth, vUv).r;
  if (c.a > 0.01 && dc <= dw + 0.00002) {
    gl_FragColor = vec4(mix(w, c.rgb, c.a), 1.0);
    return;
  }
  // 캐릭터 둘레에 얇은 테두리 → 픽셀 배경 위에서도 또렷하게
  float o = max(max(charAt(vUv + vec2(uOutline.x, 0.0), dw), charAt(vUv - vec2(uOutline.x, 0.0), dw)),
                max(charAt(vUv + vec2(0.0, uOutline.y), dw), charAt(vUv - vec2(0.0, uOutline.y), dw)));
  gl_FragColor = vec4(mix(w, vec3(0.2, 0.14, 0.13), o * 0.85), 1.0);
}`;

function makeRetroTarget(w, h, nearest) {
  const f = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: f, magFilter: f, depthBuffer: true, stencilBuffer: false });
  rt.texture.generateMipmaps = false;
  rt.depthTexture = new THREE.DepthTexture(w, h);
  rt.depthTexture.type = THREE.UnsignedIntType;
  return rt;
}
function disposeRetroTarget(rt) {
  if (!rt) return;
  if (rt.depthTexture) rt.depthTexture.dispose();
  rt.dispose();
}

function ensureRetroTargets() {
  // 배경: 세로 360(레트로) · 216(DS) 픽셀 고정 → 폰·PC 어디서나 같은 굵기의 픽셀
  const vw = window.innerWidth, vh = window.innerHeight;
  const sc = Math.min(1, (state.renderMode === 'ds' ? 216 : 360) / vh);
  const w = Math.max(160, Math.round(vw * sc)), h = Math.max(120, Math.round(vh * sc));
  renderer.getDrawingBufferSize(_rtSize);
  const cw = Math.max(1, _rtSize.x), ch = Math.max(1, _rtSize.y);
  if (!RETRO.rtW || RETRO.w !== w || RETRO.h !== h) {
    disposeRetroTarget(RETRO.rtW);
    RETRO.rtW = makeRetroTarget(w, h, true);
    RETRO.w = w; RETRO.h = h;
  }
  if (!RETRO.rtC || RETRO.cw !== cw || RETRO.ch !== ch) {
    disposeRetroTarget(RETRO.rtC);
    RETRO.rtC = makeRetroTarget(cw, ch, false);
    RETRO.cw = cw; RETRO.ch = ch;
  }
  if (!RETRO.scene) {
    RETRO.mat = new THREE.ShaderMaterial({
      uniforms: {
        tWorld: { value: null }, tWorldDepth: { value: null }, tChar: { value: null }, tCharDepth: { value: null },
        uWorldRes: { value: new THREE.Vector2() }, uOutline: { value: new THREE.Vector2() }, uLevels: { value: 24 }
      },
      vertexShader: RETRO_VS, fragmentShader: RETRO_FS, depthTest: false, depthWrite: false
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), RETRO.mat);
    quad.frustumCulled = false;
    RETRO.scene = new THREE.Scene();
    RETRO.scene.add(quad);
    RETRO.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // 캐릭터도 해 그림자를 드리우게
    if (sunLight) sunLight.shadow.camera.layers.enable(CRISP_LAYER);
  }
  const u = RETRO.mat.uniforms;
  u.tWorld.value = RETRO.rtW.texture; u.tWorldDepth.value = RETRO.rtW.depthTexture;
  u.tChar.value = RETRO.rtC.texture; u.tCharDepth.value = RETRO.rtC.depthTexture;
  u.uWorldRes.value.set(w, h);
  const px = Math.max(1, Math.round(1.25 * renderer.getPixelRatio()));
  u.uOutline.value.set(px / cw, px / ch);
  u.uLevels.value = state.renderMode === 'ds' ? 31 : 24;
}

// 캐릭터 몸(장비·들고 있는 물건 포함)만 레이어 1로. 발밑 고리·그림자는 배경과 함께 픽셀로
function markCrispCharacters(on) {
  players.forEach((p) => {
    const root = p && p.charRoot;
    if (!root) return;
    root.traverse((o) => { if (on) o.layers.set(CRISP_LAYER); else o.layers.set(0); });
  });
}
// 캐릭터 패스에서도 조명이 보이도록 모든 조명에 레이어 1을 켬 (실내 조명은 들어갈 때 새로 생김)
function enableLightsOnCrispLayer(force, dt) {
  const key = [state.insideHouse, state.insideMuseum, state.insideShop].join('|');
  RETRO.lightScan -= dt;
  if (!force && key === RETRO.insideKey && RETRO.lightScan > 0) return;
  RETRO.insideKey = key; RETRO.lightScan = 1.0;
  scene.traverse((o) => { if (o.isLight) o.layers.enable(CRISP_LAYER); });
}

// 메인 루프가 renderer.render 대신 부름
function retroSupported() {
  if (RETRO.supported === undefined) RETRO.supported = renderer.capabilities.isWebGL2 || renderer.extensions.has('WEBGL_depth_texture');
  return RETRO.supported;
}
function renderFrame(dt) {
  if (!state.dsRetro || !retroSupported()) {
    markCrispCharacters(false);
    renderer.render(scene, camera);
    return;
  }
  ensureRetroTargets();
  markCrispCharacters(true);
  enableLightsOnCrispLayer(false, dt || 0);

  // 1) 배경 (캐릭터 제외, 그림자는 포함)
  camera.layers.set(0);
  renderer.setRenderTarget(RETRO.rtW);
  renderer.render(scene, camera);

  // 2) 캐릭터만, 투명 바탕에 원래 해상도로 (그림자 지도는 1)에서 만든 것 재사용)
  const bg = scene.background;
  const autoShadow = renderer.shadowMap.autoUpdate;
  renderer.getClearColor(_prevClear);
  const prevAlpha = renderer.getClearAlpha();
  scene.background = null;
  renderer.shadowMap.autoUpdate = false;
  renderer.setClearColor(0x000000, 0);
  camera.layers.set(CRISP_LAYER);
  renderer.setRenderTarget(RETRO.rtC);
  renderer.render(scene, camera);
  camera.layers.set(0);
  renderer.shadowMap.autoUpdate = autoShadow;
  renderer.setClearColor(_prevClear, prevAlpha);
  scene.background = bg;

  // 3) 합성
  renderer.setRenderTarget(null);
  renderer.render(RETRO.scene, RETRO.cam);
}
