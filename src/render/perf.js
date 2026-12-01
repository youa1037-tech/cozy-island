// ============================================================================
// [최적화]
//  1) 빛 묶기: 마을 곳곳의 작은 점조명(가로등·집 창·랜턴·분수 등 20여 개)이 화면의 모든 꼭짓점마다
//     계산되던 것을, 실제 빛은 3개만 두고 '플레이어와 가까운 켜진 빛' 3개에 그때그때 옮겨 줌
//     (원래 빛 객체는 장면에서 빼고 값만 읽음 → 밤 깜빡임·켜고 끄기 코드는 그대로 동작)
//  2) 거리 숨기기: 장면에 바로 붙은 작은 물체(가구·소품·장식 등)는 플레이어에서 멀면(곡면 지평선 너머) 그리지 않음
// ============================================================================
// 3) 프레임 조절: 120Hz 폰에서도 최대 60번, 한동안 손대지 않으면(또는 절전 모드) 30번만 그림
//    그림자 지도는 두 장면에 한 번만 다시 그림
const PERF_FPS = { saver: false, lastInput: performance.now(), shadowFlip: 0 };
try { PERF_FPS.saver = localStorage.getItem('cozy-saver') === '1'; } catch (e) {}
function setSaver(on) { PERF_FPS.saver = !!on; try { localStorage.setItem('cozy-saver', on ? '1' : '0'); } catch (e) {} }
['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach((ev) => window.addEventListener(ev, () => { PERF_FPS.lastInput = performance.now(); }, { passive: true }));
function perfFrameGap() {
  const idle = performance.now() - PERF_FPS.lastInput > 20000;
  const moving = typeof players !== 'undefined' && players.some((p) => p.wasMoving || p.anim);
  return (PERF_FPS.saver || (idle && !moving)) ? 1000 / 30 - 2 : 1000 / 60 - 2;
}
function perfShadowTick() {
  if (renderer.shadowMap.autoUpdate) renderer.shadowMap.autoUpdate = false;
  PERF_FPS.shadowFlip ^= 1;
  if (PERF_FPS.shadowFlip || perfFrameGap() > 20) renderer.shadowMap.needsUpdate = true;
}
const PERF = { virt: [], pool: [], scanT: 0, pickT: 0, cullT: 0, culled: new Set(), _v: new THREE.Vector3(), CULL: 44 };
function perfInit() {
  if (PERF.pool.length) return;
  PERF.pool = indoorLampLights(); // 집 안 조명 가구용 빛 3개를 밖에서도 같이 씀 (빛 개수를 늘리지 않음)
  PERF.pool.forEach((L) => { L.userData.pool = true; });
}
function perfOnScene(o) { while (o) { if (o === scene) return true; o = o.parent; } return false; }
function perfScanLights() {
  const found = [];
  scene.traverse((o) => { if (o.isPointLight && !o.userData.pool && !o.userData.virtual && !nightPool.includes(o) && !state.nightLights.includes(o) && !(typeof INDOOR !== 'undefined' && INDOOR.lamps.includes(o))) found.push(o); });
  found.forEach((L) => { const parent = L.parent; L.userData.virtual = true; PERF.virt.push({ L, parent, local: L.position.clone() }); parent.remove(L); });
  PERF.virt = PERF.virt.filter((v) => v.parent && (perfOnScene(v.parent) || v.parent.parent)); // 버려진 것 정리
}
function perfTick(dt) {
  perfInit();
  PERF.scanT -= dt; PERF.pickT -= dt; PERF.cullT -= dt;
  if (PERF.scanT <= 0) { PERF.scanT = 1.5; perfScanLights(); }
  const me = players && (players.find((q) => q.id === (isOnline() ? LOCAL_PID : 1)) || players[0]);
  if (!me) return;
  if (PERF.pickT <= 0) {
    PERF.pickT = 0.4;
    const cand = [];
    PERF.virt.forEach((v) => {
      if (v.L.intensity <= 0.01 || !perfOnScene(v.parent) || v.parent.visible === false) return;
      const p = v.parent.localToWorld(PERF._v.copy(v.local));
      const d = Math.hypot(p.x - me.x, p.z - me.z);
      if (d < (v.L.distance || 12) + 10) cand.push({ v, d, x: p.x, y: p.y, z: p.z });
    });
    cand.sort((a, b) => a.d - b.d);
    PERF.pick = cand.slice(0, PERF.pool.length);
  }
  if (state.insideHouse) { if (PERF.cullT <= 0) { PERF.cullT = 0.5; perfCull(perfFocus(me)); } return; } // 집 안에선 실내 조명이 씀
  PERF.pool.forEach((P, i) => {
    const c = PERF.pick && PERF.pick[i];
    if (!c) { P.intensity = 0; return; }
    const L = c.v.L;
    P.position.set(c.x, c.y, c.z); P.color.copy(L.color); P.intensity = L.intensity; P.distance = L.distance; P.decay = L.decay;
  });
  if (PERF.cullT <= 0) { PERF.cullT = 0.5; perfCull(perfFocus(me)); }
}
// 숨기기 기준점: 카메라가 보는 곳 (집 안·박물관에선 그 방, 아니면 플레이어)
function perfFocus(me) { const v = camTargetUniform.value; return isFinite(v.x) && (v.x || v.z) ? { x: v.x, z: v.z } : me; }
function perfCull(me) {
  const lim = PERF.CULL * PERF.CULL;
  const list = scene.children.slice();
  if (typeof TF !== 'undefined' && TF.group) list.push(...TF.group.children); // 나무 칸들도 (나무가 화면 삼각형의 절반 가까이)
  list.forEach((o) => {
    if (o.isLight || o.isCamera || o.isPoints || o.userData.noCull) return;
    if (players.some((p) => p.group === o)) return;
    let r = o.userData.cullR;
    if (r === undefined) {
      try { const b = new THREE.Box3().setFromObject(o); r = b.isEmpty() ? 999 : b.getSize(PERF._v).length() / 2; } catch (e) { r = 999; }
      o.userData.cullR = r;
      if (r < 14) { const b = new THREE.Box3().setFromObject(o); o.userData.cullC = b.getCenter(new THREE.Vector3()).sub(o.position); }
    }
    if (r >= 14) return; // 큰 것(땅·절벽 묶음 등)은 그대로
    const c = o.userData.cullC;
    const dx = o.position.x + (c ? c.x : 0) - me.x, dz = o.position.z + (c ? c.z : 0) - me.z;
    // 카메라는 남쪽에서 북쪽을 봄: 뒤(남쪽)는 22칸 너머면 안 보이고, 앞·옆은 곡면 지평선 너머(44칸)
    const far = dx * dx + dz * dz > lim || dz > 22 + r;
    if (far && o.visible) { o.visible = false; PERF.culled.add(o); }
    else if (!far && PERF.culled.has(o)) { o.visible = true; PERF.culled.delete(o); }
  });
}
