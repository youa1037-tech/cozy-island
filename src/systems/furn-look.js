// ============================================================================
// [가구 어울림] 가구가 저마다 따로 노는 느낌 줄이기 — 모든 가구에 한 번에 적용
//  1) 바닥 그림자: 가구 크기만큼 발밑에 부드러운 그림자를 깔아 바닥에 '앉아' 보이게
//     (벽걸이·천장등·러그처럼 바닥에 안 닿거나 납작한 건 뺌)
//  2) 색 톤 맞추기: 가구 색을 살짝 바래게(채도 ↓) + 따뜻한 빛을 한 겹 → 세트끼리 섞여도 한 방처럼
//     (불빛 재질은 그대로 · 여러 곳이 같이 쓰는 재질은 가구용 사본을 만들어 바꿈)
// ============================================================================
const FLOOK = { box: {}, tone: new Map(), shared: null, sharedN: -1, shadowMat: null, warm: new THREE.Color(0xefe3cf) };

function flookShadowMat() {
  if (FLOOK.shadowMat) return FLOOK.shadowMat;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 4, 32, 32, 32);
  gr.addColorStop(0, 'rgba(0,0,0,0.5)'); gr.addColorStop(0.6, 'rgba(0,0,0,0.34)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  FLOOK.shadowMat = applyCurveShader(new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  return FLOOK.shadowMat;
}
// 가구 모양 상자 (그림자 크기용 · 빛 번짐/반투명은 뺌)
function flookMeasure(g) {
  g.updateMatrixWorld(true);
  const b = new THREE.Box3(), t = new THREE.Box3();
  g.traverse((o) => {
    if (!o.isMesh || !o.geometry || o.visible === false || (o.userData && o.userData.contactShadow)) return;
    const ms = Array.isArray(o.material) ? o.material : [o.material];
    if (ms.every((m) => m && (m.blending === THREE.AdditiveBlending || (m.transparent && m.opacity < 0.6)))) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    b.union(t);
  });
  return b.isEmpty() ? null : { x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z, y0: b.min.y, y1: b.max.y };
}
function flookAddShadow(type, g) {
  if (!(type in FLOOK.box)) FLOOK.box[type] = flookMeasure(g);
  const B = FLOOK.box[type];
  if (!B || B.y0 > 0.6 || B.y1 - B.y0 < 0.14) return; // 벽걸이·천장등 · 러그·매트
  const w = (B.x1 - B.x0) * 1.15 + 0.45, d = (B.z1 - B.z0) * 1.15 + 0.45;
  const s = new THREE.Mesh(new THREE.PlaneGeometry(w, d), flookShadowMat());
  s.rotation.x = -Math.PI / 2;
  s.position.set((B.x0 + B.x1) / 2, Math.max(0.035, B.y0 + 0.035), (B.z0 + B.z1) / 2 + 0.06); // 빛이 위·뒤에서 오니 살짝 앞으로
  s.renderOrder = 1;
  s.userData.contactShadow = true;
  g.add(s);
}

// ---------------------------------------------------------------- 색 톤
function flookIsShared(m) {
  if (typeof _matCache === 'undefined') return true;
  if (FLOOK.sharedN !== _matCache.size) { FLOOK.shared = new Set(_matCache.values()); FLOOK.sharedN = _matCache.size; }
  return FLOOK.shared.has(m);
}
function flookToneColor(c) {
  const hsl = {}; c.getHSL(hsl);
  c.setHSL(hsl.h, hsl.s * 0.8, hsl.l * 0.97 + 0.015);
  c.lerp(FLOOK.warm, 0.07);
}
function flookTone(m) {
  if (!m || !m.color || (m.userData && m.userData.toned)) return m;
  if (m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) > 0.01) return m; // 불빛
  if (m.isMeshBasicMaterial) return m; // 화면·불꽃 등 빛을 안 받는 재질
  if (flookIsShared(m)) {
    let c = FLOOK.tone.get(m);
    if (!c) {
      c = m.clone();
      c.onBeforeCompile = m.onBeforeCompile;
      if (m.customProgramCacheKey) c.customProgramCacheKey = m.customProgramCacheKey;
      flookToneColor(c.color); c.userData = Object.assign({}, m.userData, { toned: true });
      FLOOK.tone.set(m, c);
    }
    return c;
  }
  flookToneColor(m.color); m.userData.toned = true;
  return m;
}
function flookApply(type, g) {
  if (!g || !g.isObject3D) return g;
  try {
    g.traverse((o) => {
      if (!o.isMesh || !o.material || (o.userData && o.userData.contactShadow)) return;
      o.material = Array.isArray(o.material) ? o.material.map(flookTone) : flookTone(o.material);
    });
    flookAddShadow(type, g);
  } catch (e) { /* 모양이 특이한 가구는 그대로 */ }
  return g;
}
{
  const orig = buildFurnitureMesh;
  window.buildFurnitureMesh = function (type) { return flookApply(type, orig.apply(this, arguments)); };
}
