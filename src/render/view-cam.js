// ============================================================================
// [구경 모드] UI 끄기 · 집 안 카메라 돌리기
//  - H (또는 설정 '화면만 보기') → 화면 위 UI를 모두 숨김 · 다시 H나 Esc로 켜기
//    터치 화면에선 구석의 작은 👁 버튼으로 다시 켜기
//  - 집 안에서: 마우스로 끌면 카메라가 방을 빙 돌고(좌우)·기울고(위아래), 휠로 확대·축소
//    가까이 당기면 내 캐릭터 쪽으로 다가감 · 카메라 쪽 벽은 잠깐 숨김 · 더블클릭하면 처음 시점으로
//  - 집에서 나오면 시점은 처음으로 돌아감
// ============================================================================
const VIEWCAM = { yaw: 0, dp: 0, zoom: 1, drag: null, wallSig: '', sides: null };

// ---------------------------------------------------------------- UI 끄기
function setUiHidden(on) {
  document.body.classList.toggle('ui-off', !!on);
  let eye = document.getElementById('ui-eye');
  if (!eye) {
    eye = document.createElement('button'); eye.id = 'ui-eye'; eye.type = 'button'; eye.textContent = '👁';
    eye.addEventListener('click', () => setUiHidden(false));
    document.body.appendChild(eye);
  }
}
function uiHidden() { return document.body.classList.contains('ui-off'); }
function toggleUiHidden() { setUiHidden(!uiHidden()); }

// ---------------------------------------------------------------- 집 안 카메라
function viewCamReset() { VIEWCAM.yaw = 0; VIEWCAM.dp = 0; VIEWCAM.zoom = 1; }
// main-loop.js 집 안 카메라: 원래 위치(offset)를 기준으로 돌리고·기울이고·당김
function viewCamHouse(tx, ty, tz, offY, offZ, p1, dt) {
  const r0 = Math.hypot(offY, offZ), pitch0 = Math.atan2(offY, offZ);
  const pitch = Math.max(0.28, Math.min(1.38, pitch0 + VIEWCAM.dp));
  const r = r0 * VIEWCAM.zoom;
  // 가까이 당길수록 내 캐릭터 쪽을 봄
  const near = Math.max(0, Math.min(1, (1 - VIEWCAM.zoom) / 0.55));
  const lx = tx + (p1.x - tx) * near, lz = tz + (p1.z - tz) * near, ly = ty + (0.9 - ty) * near;
  const cx = lx + Math.sin(VIEWCAM.yaw) * Math.cos(pitch) * r, cy = ly + Math.sin(pitch) * r, cz = lz + Math.cos(VIEWCAM.yaw) * Math.cos(pitch) * r;
  return { cx, cy, cz, lx, ly, lz, busy: VIEWCAM.yaw !== 0 || VIEWCAM.dp !== 0 || VIEWCAM.zoom !== 1 };
}
// 카메라 쪽 벽(+ 걸레받이·창문)은 숨김
function viewCamWalls() {
  if (!state.insideHouse || typeof interiorGroup === 'undefined' || !interiorGroup) return;
  const half = getHouseRoomSize(state.houses[state.insideHouse]) / 2;
  if (!VIEWCAM.sides || VIEWCAM.sides.g !== interiorGroup || VIEWCAM.sides.n !== interiorGroup.children.length) {
    const S = { g: interiorGroup, n: interiorGroup.children.length, back: [], left: [], right: [], front: [] };
    interiorGroup.children.forEach((o) => {
      if (!o.isMesh) return;
      const p = o.position;
      if (Math.abs(p.z + half) < 0.6 && p.y > 0.05) S.back.push(o);
      else if (Math.abs(p.x + half) < 0.6 && p.y > 0.05) S.left.push(o);
      else if (Math.abs(p.x - half) < 0.6 && p.y > 0.05) S.right.push(o);
      else if (Math.abs(p.z - half) < 0.6 && p.y > 0.05) S.front.push(o); // 문쪽 벽·문
    });
    VIEWCAM.sides = S;
  }
  const c = camera.position, O = INTERIOR_ORIGIN, S = VIEWCAM.sides;
  const hide = { back: c.z < O.z - half + 0.2, left: c.x < O.x - half + 0.2, right: c.x > O.x + half - 0.2, front: c.z > O.z + half - 0.2 };
  ['back', 'left', 'right', 'front'].forEach((k) => S[k].forEach((o) => { o.visible = !hide[k]; }));
}

function bindViewCam() {
  const cv = document.getElementById('three-canvas');
  const can = () => state.insideHouse && !title.on && !document.querySelector('.modal-backdrop.show');
  cv.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || !can()) return;
    VIEWCAM.drag = { x: e.clientX, y: e.clientY, id: e.pointerId };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', (e) => {
    const D = VIEWCAM.drag;
    if (!D || D.id !== e.pointerId) return;
    VIEWCAM.yaw -= (e.clientX - D.x) * 0.008;
    VIEWCAM.dp += (e.clientY - D.y) * 0.005;
    VIEWCAM.dp = Math.max(-1.0, Math.min(0.7, VIEWCAM.dp));
    D.x = e.clientX; D.y = e.clientY;
  });
  const up = (e) => { if (VIEWCAM.drag && VIEWCAM.drag.id === e.pointerId) VIEWCAM.drag = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', (e) => {
    if (!can()) return;
    e.preventDefault();
    VIEWCAM.zoom = Math.max(0.35, Math.min(1.6, VIEWCAM.zoom * Math.exp(e.deltaY * 0.0012)));
  }, { passive: false });
  cv.addEventListener('dblclick', () => { if (can()) viewCamReset(); });
  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const k = e.key.toLowerCase();
    if (k === 'h' && !title.on) { toggleUiHidden(); e.preventDefault(); }
    else if (k === 'escape' && uiHidden()) { setUiHidden(false); }
  });
}
// 집에서 나오면 처음 시점 · 벽 다시 보이기
function tickViewCam() {
  if (!state.insideHouse && (VIEWCAM.yaw || VIEWCAM.dp || VIEWCAM.zoom !== 1)) viewCamReset();
}
