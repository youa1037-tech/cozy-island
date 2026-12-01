// ============================================================================
// [외곽선] 레트로 화면에서 물체 둘레에 1픽셀 진한 선 (도트 그림 느낌)
//
//  - 장면을 저해상도 렌더 타깃(색 + 깊이)에 그린 뒤, 화면 전체 사각형 하나로 옮겨 그리면서
//    "옆 픽셀이 확 더 가까운" 곳(= 물체 바로 바깥 테두리)만 어둡게 칠함
//  - 땅처럼 깊이가 매끈하게 이어지는 곳엔 선이 안 생기고, 나무·집·캐릭터·턱 둘레에만 생김
//  - 선 색은 검정이 아니라 밑색을 어둡게 한 색 → 도트 게임 외곽선처럼 부드러움
//  - 포근(hd) 모드에선 끔 (원래대로 바로 그림)
// ============================================================================
const OUTLINE = { on: true, rt: null, quad: null, cam: null, mat: null, w: 0, h: 0, failed: false };
try { OUTLINE.on = localStorage.getItem('cozy-outline') !== '0'; } catch (e) {}

function outlineSetup(w, h) {
  if (!OUTLINE.mat) {
    OUTLINE.mat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, texel: { value: new THREE.Vector2() }, near: { value: 0.5 }, far: { value: 180 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 texel; uniform float near; uniform float far;
        varying vec2 vUv;
        float lin(vec2 uv) { float z = texture2D(tDepth, uv).x * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
        void main() {
          vec4 c = texture2D(tColor, vUv);
          float d = lin(vUv);
          float m = min(min(lin(vUv + vec2(texel.x, 0.0)), lin(vUv - vec2(texel.x, 0.0))),
                        min(lin(vUv + vec2(0.0, texel.y)), lin(vUv - vec2(0.0, texel.y))));
          float e = (d - m) / d;                                   // 옆 픽셀이 얼마나 더 가까운지 (비율)
          float edge = smoothstep(0.05, 0.12, e) * (1.0 - smoothstep(55.0, 75.0, m)); // 멀리 있는 건 선 없음
          c.rgb = mix(c.rgb, c.rgb * vec3(0.46, 0.4, 0.44), edge * 0.85);
          gl_FragColor = c;
        }`,
      depthTest: false, depthWrite: false
    });
    OUTLINE.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), OUTLINE.mat);
    OUTLINE.quad.frustumCulled = false;
    OUTLINE.scene = new THREE.Scene();
    OUTLINE.scene.add(OUTLINE.quad);
    OUTLINE.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  }
  if (OUTLINE.rt && OUTLINE.w === w && OUTLINE.h === h) return;
  if (OUTLINE.rt) { OUTLINE.rt.depthTexture.dispose(); OUTLINE.rt.dispose(); }
  const rt = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, format: THREE.RGBAFormat, stencilBuffer: false });
  rt.depthTexture = new THREE.DepthTexture(w, h);
  rt.depthTexture.type = THREE.UnsignedIntType;
  rt.depthBuffer = true;
  OUTLINE.rt = rt; OUTLINE.w = w; OUTLINE.h = h;
  OUTLINE.mat.uniforms.tColor.value = rt.texture;
  OUTLINE.mat.uniforms.tDepth.value = rt.depthTexture;
  OUTLINE.mat.uniforms.texel.value.set(1 / w, 1 / h);
}

const _olSize = new THREE.Vector2();
// 외곽선을 넣어 그렸으면 true (못 그리면 false → 원래대로 그림)
function outlineRender() {
  if (!OUTLINE.on || OUTLINE.failed || !state.dsRetro) return false;
  try {
    renderer.getDrawingBufferSize(_olSize);
    outlineSetup(_olSize.x, _olSize.y);
    OUTLINE.mat.uniforms.near.value = camera.near;
    OUTLINE.mat.uniforms.far.value = camera.far;
    renderer.setRenderTarget(OUTLINE.rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(OUTLINE.scene, OUTLINE.cam);
    return true;
  } catch (e) {
    console.warn('외곽선 끔', e);
    OUTLINE.failed = true;
    renderer.setRenderTarget(null);
    return false;
  }
}
function setOutline(on) {
  OUTLINE.on = !!on;
  try { localStorage.setItem('cozy-outline', on ? '1' : '0'); } catch (e) {}
}
