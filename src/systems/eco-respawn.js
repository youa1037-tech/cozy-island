// ============================================================================
// [물고기·곤충 다시 나오기] 놀동숲식 '빈자리 채우기'
//  - 고정 타이머 대신: 한 번에 나와 있는 수(물고기 6 · 숲 곤충 7 · 마을 곤충 4)를 정해 두고
//    비면 몇 초마다 한 자리씩, 화면 밖 · 사람에게서 떨어진 곳에만 채움 (눈앞에서 갑자기 생기지 않게)
//    물고기 8~12초 · 숲 곤충 10~15초 · 마을 곤충 12~18초
//  - 멀리 떨어진 물고기는 슬그머니 사라짐 → 물가를 따라 걸으면 새 그림자가 자주 보임
//  - 숲길에 들어서면 곤충 5~7마리가 한꺼번에 · 집·상점·박물관에서 나오면 물고기가 모두 새로 굴려짐
//  - 물가에서 뛰면 근처 물고기가 놀라 도망 · 잠자리채 버튼을 꾹 누르고 있으면 살금살금 (떼면 휘두름)
//  - 집중(뽀모도로)을 끝낼 때마다 바닷가에 조개가 2~3개 새로 밀려옴 (하루 4번까지)
//  - 판정은 방장(혼자일 땐 내 기기) · 손님은 물고기 위치·곤충 자리(state.bugs.act)를 받아서 그림
// ============================================================================
const ECO = { fishT: 3, fishCap: 6, started: false, bugT: { forest: 2, town: 4 }, wasIn: { forest: false, town: false }, wasInside: false, shellSig: '' };
const ECO_V = new THREE.Vector3();
let ECO_FR = null;
function ecoJudge() { return !(typeof isGuest === 'function' && isGuest()); }
function ecoInside() { return !!(state.insideHouse || state.insideShop || state.insideMuseum); }
// 화면 밖인가 (방장 카메라 + 다른 사람과의 거리)
function ecoOffscreen(x, z, y) {
  if (!ECO_FR) ECO_FR = new THREE.Frustum();
  camera.updateMatrixWorld();
  ECO_FR.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  ECO_V.set(x, y || 0, z);
  if (!ecoInside() && ECO_FR.containsPoint(ECO_V)) return false;
  return players.every((p) => !p || !p.visible || Math.hypot(p.x - x, p.z - z) > 9);
}
function ecoNearPlayers(x, z, R) { return players.some((p) => p && p.visible && Math.hypot(p.x - x, p.z - z) < R); }

// ---------------------------------------------------------------- 🐟 물고기
function fishActive(f) { return f.mode === 'idle' || f.mode === 'lured' || f.mode === 'flee'; }
function fishActivate(f) {
  f.species = pickSpecies(f.zone, !!f.baitUntil); setFishLook(f);
  f.x = f.hx; f.z = f.hz; f.mode = 'idle'; f.lure = 0; f.pause = 1 + Math.random();
  f.h = Math.random() * Math.PI * 2; f.tx = f.hx; f.tz = f.hz; f.respawn = 1e9;
}
// 전부 새로 굴리기 (처음 · 건물에서 나왔을 때)
function fishReroll() {
  const busy = new Set(players.map((p) => p && p.fishing && p.fishing.fish).filter(Boolean));
  state.fishEntities.forEach((f) => { if (!busy.has(f) && !f.baitUntil) { f.mode = 'gone'; f.respawn = 1e9; } });
  const cand = state.fishEntities.filter((f) => f.mode === 'gone' && ecoNearPlayers(f.hx, f.hz, 34)).sort(() => Math.random() - 0.5);
  let n = state.fishEntities.filter(fishActive).length;
  cand.forEach((f) => { if (n < ECO.fishCap) { fishActivate(f); n++; } });
  ECO.fishT = 8 + Math.random() * 4;
}
function tickFishSlots(dt) {
  if (!ecoJudge() || !state.fishEntities.length || title.on) return;
  ECO.fishAcc = (ECO.fishAcc || 0) + dt;
  if (ECO.fishAcc < 0.25 && ECO.started) return; // 1초에 4번만
  dt = ECO.fishAcc; ECO.fishAcc = 0;
  if (!ECO.started) { ECO.started = true; fishReroll(); }
  if (ecoInside()) return;
  const busy = new Set(players.map((p) => p && p.fishing && p.fishing.fish).filter(Boolean));
  state.fishEntities.forEach((f) => {
    if (f.mode !== 'idle' || busy.has(f)) return;
    // 물가에서 뛰면 놀라서 도망
    if (players.some((p) => p && p.visible && p.running && p.wasMoving && Math.hypot(p.x - f.x, p.z - f.z) < 3.0)) { fishFlee(f); spawnBurst(f.x, -0.2, f.z, 0xdff6ff, 5); return; }
    // 멀어지면 슬그머니 사라짐 (화면 밖에서만)
    if (!f.baitUntil && !ecoNearPlayers(f.x, f.z, 38) && ecoOffscreen(f.x, f.z)) { f.mode = 'gone'; f.respawn = 1e9; }
  });
  ECO.fishT -= dt;
  if (ECO.fishT > 0) return;
  ECO.fishT = 8 + Math.random() * 4;
  if (state.fishEntities.filter(fishActive).length >= ECO.fishCap) return;
  const cand = state.fishEntities.filter((f) => f.mode === 'gone' && ecoNearPlayers(f.hx, f.hz, 34) && ecoOffscreen(f.hx, f.hz));
  if (!cand.length) { ECO.fishT = 2; return; } // 채울 자리가 없으면 조금 뒤에 다시
  // 가까운 물가 쪽이 조금 더 잘 뽑힘
  cand.sort((a, b) => Math.min(...players.map((p) => Math.hypot(p.x - a.hx, p.z - a.hz))) - Math.min(...players.map((p) => Math.hypot(p.x - b.hx, p.z - b.hz))));
  fishActivate(cand[Math.floor(Math.random() * Math.min(3, cand.length))]);
}

// ---------------------------------------------------------------- 🦋 곤충
const BUG_CAP = { forest: 7, town: 4 }, BUG_GAP = { forest: [10, 5], town: [12, 6] };
function bugZoneOn(zone) {
  return players.some((p) => p && p.visible && !ecoInside() && (zone === 'forest' ? inForest(p.x, p.z) : !inForest(p.x, p.z)));
}
function bugEligible(sp, slot, A, far) {
  if (A[sp.id] !== undefined || !bugPool(sp.kind).length) return false;
  if (far) return ecoOffscreen(sp.x, sp.z, sp.gy + 0.6);
  return !ecoNearPlayers(sp.x, sp.z, 3);
}
function bugReroll(zone, spots) {
  const A = bugActs(), slot = bugSlotKey();
  Object.keys(A).forEach((id) => { const sp = spots.find((s) => s.id === id); if (!sp || sp.zone === zone) delete A[id]; });
  const S = bugState();
  const n = zone === 'forest' ? 5 + Math.floor(Math.random() * 3) : 2 + Math.floor(Math.random() * 3);
  spots.filter((sp) => sp.zone === zone && bugEligible(sp, slot, A, false)).sort(() => Math.random() - 0.5).slice(0, n).forEach((sp) => { S.gen = (S.gen || 0) + 1; A[sp.id] = S.gen; });
  ECO.bugT[zone] = BUG_GAP[zone][0] + Math.random() * BUG_GAP[zone][1];
}
function tickBugSlots(dt) {
  if (!ecoJudge() || title.on) return;
  ECO.bugAcc = (ECO.bugAcc || 0) + dt;
  if (ECO.bugAcc < 0.25) return; // 1초에 4번만
  dt = ECO.bugAcc; ECO.bugAcc = 0;
  const S = bugState(), A = bugActs(), slot = bugSlotKey();
  const spots = bugSpotsAll();
  // 시간대·날씨·날이 바뀌면 모두 새로
  if (S.slotNow !== slot) { S.slotNow = slot; Object.keys(A).forEach((k) => delete A[k]); ECO.wasIn.forest = ECO.wasIn.town = false; }
  ['forest', 'town'].forEach((zone) => {
    const on = bugZoneOn(zone);
    if (!on) { if (ECO.wasIn[zone]) { Object.keys(A).forEach((id) => { const sp = spots.find((s) => s.id === id); if (!sp || sp.zone === zone) delete A[id]; }); } ECO.wasIn[zone] = false; return; }
    if (!ECO.wasIn[zone]) { ECO.wasIn[zone] = true; bugReroll(zone, spots); return; } // 들어서는 순간 한꺼번에
    // 없어진 자리(꽃을 꺾었거나 나무를 벴음)는 정리
    Object.keys(A).forEach((id) => { if (!spots.some((s) => s.id === id)) delete A[id]; });
    ECO.bugT[zone] -= dt;
    if (ECO.bugT[zone] > 0) return;
    ECO.bugT[zone] = BUG_GAP[zone][0] + Math.random() * BUG_GAP[zone][1];
    const cnt = Object.keys(A).filter((id) => { const sp = spots.find((s) => s.id === id); return sp && sp.zone === zone; }).length;
    if (cnt >= BUG_CAP[zone]) return;
    const cand = spots.filter((sp) => sp.zone === zone && ecoNearPlayers(sp.x, sp.z, 40) && bugEligible(sp, slot, A, true));
    if (!cand.length) { ECO.bugT[zone] = 3; return; }
    const sp = cand[Math.floor(Math.random() * cand.length)];
    S.gen = (S.gen || 0) + 1; A[sp.id] = S.gen;
  });
}

// ---------------------------------------------------------------- 🏠 건물에서 나오면 물고기 새로 · 🐚 집중 끝나면 조개
function tickEcoRespawn(dt) {
  const inside = ecoInside();
  if (ECO.wasInside && !inside && ecoJudge() && ECO.started) fishReroll();
  ECO.wasInside = inside;
  tickFishSlots(dt);
  // 조개 추가분이 바뀌면 다시 깔기 (손님도 같은 자리로)
  const d = state.daily;
  const sig = d && d.shellBonusDay === state.day ? `${state.day}:${d.shellBonus || 0}` : '';
  if (sig !== ECO.shellSig) { ECO.shellSig = sig; if (typeof layoutShells === 'function') layoutShells(); }
}
function ecoFocusShells() {
  const d = state.daily;
  if (!d) return;
  if (d.shellBonusDay !== state.day) { d.shellBonusDay = state.day; d.shellBonus = 0; }
  if (d.shellBonus >= 4) return;
  d.shellBonus += 1;
  if (typeof toastBoth === 'function') toastBoth('🐚 집중 끝! 바닷가에 조개가 새로 밀려왔어요'); else showToast('🐚 집중 끝! 바닷가에 조개가 새로 밀려왔어요');
}

// ---------------------------------------------------------------- 🥍 살금살금 (잠자리채 버튼 꾹)
function bindEcoRespawn() {
  const afr = applyFocusReward;
  window.applyFocusReward = function (pid, minutes, session) {
    const r = afr.apply(this, arguments);
    if (session && minutes >= 15) ecoFocusShells();
    return r;
  };
  const ccc = castCanCharge;
  window.castCanCharge = function (p) {
    if (p && !p.sit && !p.fishing && !p.link && typeof holdsNet === 'function' && holdsNet(p) && !document.querySelector('.modal-backdrop.show') && !title.on) return true;
    return ccc.apply(this, arguments);
  };
  const tcc = tickCastCharge;
  window.tickCastCharge = function () {
    if (CAST.on && CAST.kind === 'net') { CAST.on.sneak = (performance.now() - CAST.t0) / 1000 > 0.15; return; }
    return tcc.apply(this, arguments);
  };
  const che = castHoldEnd;
  window.castHoldEnd = function () {
    const p = CAST.on;
    if (p && CAST.kind === 'net') { CAST.on = null; p.sneak = false; p.castPower = 0; performAction(p); return true; } // 떼면 휘두름
    return che.apply(this, arguments);
  };
}
bindEcoRespawn();
