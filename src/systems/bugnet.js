// ============================================================================
// [잠자리채] 휘둘러서 친구를 퐁! · 반딧불이도 잡아요
//
//  - 도구 '잠자리채'(7): E로 머리 위에서 앞으로 내려치기
//  - 앞쪽 가까이에 친구가 있으면 퐁 → 친구가 움찔하며 살짝 밀려나고 머리 위에 💫
//    (누르면 곧바로 판정, 맞는 모습은 0.18초 뒤 그물이 닿을 때)
//  - 밤에 반딧불이 근처에서 휘두르면 반딧불이를 잡음
//  - 손에 든 잠자리채 모양은 오른팔 관절을 그대로 따라감 (모델마다 팔 위치를 찾아서 붙임)
//  - 온라인: 휘두르기는 방장이 판단(netRpc 'act'), 밀려나기는 맞은 사람 기기에서 (fx 'bonk')
// ============================================================================
const BUGNET = { cd: { 1: 0, 2: 0 }, props: { 1: null, 2: null }, hits: 0, knock: { 1: null, 2: null },
  caught: { 1: 0, 2: 0 }, wet: { 1: 0, 2: 0 }, cages: { 1: null, 2: null }, combo: { 1: null, 2: null }, lastHitBy: { 1: null, 2: null },
  score: { d: 0, 1: 0, 2: 0 }, dripT: 0 };
const BONK_REACT = ['💫', '😵', '😤', '🥺', '❓'];
const POKE_REACT = ['❗', '😳', '🙄', '😝', '❓'];
const CATCH_MS = 2600;   // 3연속 퐁 → 잠자리채에 쏙 갇히는 시간
const COMBO_MS = 4000;   // 이 시간 안에 3번 맞히면 포획
const COUNTER_MS = 2500; // 맞은 뒤 이 시간 안에 되받아치면 '반격!'
const WET_MS = 6000;     // 물 맞으면 물방울이 똑똑

// 소리는 방장 화면과 손님 화면 둘 다에서 (손님 요청 처리 중엔 SFX가 손님에게만 가므로 한 박자 뒤 내 화면에서)
function sfxBoth(n) {
  setTimeout(() => SFX[n](), 0);
  if (typeof netFx === 'function' && isHost()) netFx({ k: 'sfx', n });
}
// 알림도 두 화면 다
function toastBoth(msg) {
  setTimeout(() => showToast(msg), 0);
  if (typeof netToastFor === 'function' && isOnline() && isHost()) netToastFor(2, msg);
}
function holdsNet(p) { const d = state.pdata && state.pdata[p.id]; return !!(d && d.tool === 'net'); }
function toolOf(p) { const d = state.pdata && state.pdata[p.id]; return (d && d.tool) || 'none'; }
function isCaught(p) { return performance.now() < (BUGNET.caught[p.id] || 0); }
// 앞쪽에 있는 친구 (거리 · 좌우 약 55° 안)
function bonkTarget(p, range) {
  const q = players.find((o) => o !== p && o.visible && o.group.visible);
  if (!q) return null;
  const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
  if (d > (range || 1.9) || d < 0.05) return null;
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  if ((dx * fx + dz * fz) / d < 0.57) return null;
  return q;
}
// 장난 안내: 잠자리채 퐁 · 물뿌리개 물 뿌리기 · 빈손 콕 찌르기
function netPrompt(p) {
  if (p.sit || p.fishing || isCaught(p)) return '';
  const tool = toolOf(p);
  if (tool === 'net') {
    const q = bonkTarget(p);
    if (q) return isCaught(q) ? `🥍 잡힌 ${q.id}P를 한 번 더 퐁!` : `🥍 ${q.id}P를 잠자리채로 퐁!`;
    if (typeof nightTarget === 'function') { const t = nightTarget(p); if (t && t.kind === 'fly') return '🥍 반딧불이 잡기'; }
    { const bp = bugPrompt(p); if (bp) return bp; } // 숲길 곤충 (systems/bugs.js)
    return '🥍 잠자리채 휘두르기';
  }
  const q = bonkTarget(p, 1.6);
  if (!q || !state.coop && !isOnline()) return '';
  if (tool === 'water' && waterLeft(p) > 0) return `💦 ${q.id}P에게 물 뿌리기`;
  if (tool === 'none' && !q.sit) return `👉 ${q.id}P 콕 찌르기`;
  return '';
}
// performAction에서 부름. 처리했으면 true
function trySwingNet(p) {
  if (p.sit || p.fishing || p.link) return false;
  if (isCaught(p)) { setBubble(p.id, '😵‍💫', 0.8); return true; }
  const tool = toolOf(p);
  if (tool === 'water' || tool === 'none') return tryPrank(p, tool);
  if (tool !== 'net') return false;
  const now = performance.now();
  if (now < BUGNET.cd[p.id]) return true;
  BUGNET.cd[p.id] = now + 480;
  playAnim(p, 'netswing', 0.42);
  sfxBoth('whoosh');
  // 반딧불이가 먼저
  if (typeof nightTarget === 'function') {
    const t = nightTarget(p);
    if (t && t.kind === 'fly') { performNight(p, t); return true; }
  }
  if (tryCatchBug(p)) return true; // 숲길 곤충 (systems/bugs.js)
  const q = bonkTarget(p);
  if (q) bonk(p, q);
  return true;
}
function bonk(p, q) {
  const now = performance.now();
  const d = Math.max(0, dist2D(p.x, p.z, q.x, q.z)) || 0.05;
  const dx = (q.x - p.x) / d * 0.55, dz = (q.z - p.z) / d * 0.55;
  const still = q.sit || q.link || q.fishing || isCaught(q);
  // 반격: 방금 나를 때린 사람을 되받아침
  const counter = BUGNET.lastHitBy[p.id] && BUGNET.lastHitBy[p.id].by === q.id && now - BUGNET.lastHitBy[p.id].t < COUNTER_MS;
  BUGNET.lastHitBy[q.id] = { by: p.id, t: now };
  // 연속 퐁 → 포획
  const C = BUGNET.combo[p.id];
  const n = C && C.q === q.id && now - C.t < COMBO_MS ? C.n + 1 : 1;
  BUGNET.combo[p.id] = { q: q.id, n, t: now };
  playAnim(q, 'bonk', 0.95, { wait: 0.16 });
  setBubble(q.id, BONK_REACT[Math.floor(Math.random() * BONK_REACT.length)], 1.4);
  setBubble(p.id, counter ? '😤' : Math.random() < 0.5 ? '😆' : '😝', 1.2);
  const hy = (q.sit ? q.sit.y + 0.9 : (state.insideHouse || state.insideMuseum || state.insideShop ? 0 : groundHeightAt(q.x, q.z)) + 1.9);
  spawnBurst(q.x, hy, q.z, counter ? 0xff8a5a : 0xffe27a, counter ? 12 : 7);
  sfxBoth('bonk');
  BUGNET.hits += 1;
  // 오늘의 퐁 배틀 점수
  if (BUGNET.score.d !== state.day) BUGNET.score = { d: state.day, 1: 0, 2: 0 };
  BUGNET.score[p.id] += 1;
  if (typeof addBond === 'function') addBond('play', 1, 6); // 장난도 우정
  if (typeof statInc === 'function') statInc('bonks');
  const sc = `오늘 퐁 배틀 1P ${BUGNET.score[1]} : ${BUGNET.score[2]} 2P`;
  if (n >= 3 && !isCaught(q)) {
    BUGNET.combo[p.id] = null;
    catchPlayer(q.id, CATCH_MS);
    setTimeout(() => { setBubble(p.id, '🏆', 1.8); }, 300);
    toastBoth(`🥍 ${p.id}P가 ${q.id}P를 잠자리채로 포획했어요! · ${sc}`);
    return;
  }
  if (counter) toastBoth(`⚡ ${p.id}P의 반격! · ${sc}`);
  else if (BUGNET.score[p.id] % 5 === 0) toastBoth(`🥍 ${sc}`);
  if (still) return;
  // 밀려나기는 그 사람을 조종하는 기기에서
  if (isOnline() && q.id !== LOCAL_PID) { if (isHost()) netFx({ k: 'bonk', pid: q.id, dx: dx * (counter ? 1.5 : 1), dz: dz * (counter ? 1.5 : 1) }); }
  else bonkKnock(q.id, dx * (counter ? 1.5 : 1), dz * (counter ? 1.5 : 1));
}
function bonkKnock(pid, dx, dz) {
  BUGNET.knock[pid] = { dx, dz, t: 0, wait: 0.16, dur: 0.22 };
}
// 잠자리채에 갇힘: 잠깐 못 움직이고 머리 위에 그물 (두 화면 다 표시)
function catchPlayer(pid, ms) {
  BUGNET.caught[pid] = performance.now() + ms;
  const q = players[pid - 1];
  if (q) { setBubble(pid, '😵‍💫', ms / 1000); playAnim(q, 'bonk', ms / 1000, { wait: 0 }); }
  if (typeof netFx === 'function' && isOnline() && isHost()) netFx({ k: 'caught', pid, ms });
}
// 물 뿌리기 · 콕 찌르기
function tryPrank(p, tool) {
  if (!state.coop && !isOnline()) return false;
  const q = bonkTarget(p, 1.6);
  if (!q) return false;
  const now = performance.now();
  if (now < BUGNET.cd[p.id]) return true;
  if (tool === 'water') {
    if (waterLeft(p) <= 0) return false;
    BUGNET.cd[p.id] = now + 700;
    p.waterLeft = waterLeft(p) - 1;
    p.swingTimer = 0.3;
    sfxBoth('water');
    const hy = (state.insideHouse || state.insideMuseum || state.insideShop ? 0 : groundHeightAt(q.x, q.z)) + 1.7;
    spawnBurst(q.x, hy, q.z, 0x5cc9ff, 16);
    setBubble(q.id, ['💦', '😱', '🥶', '😤'][Math.floor(Math.random() * 4)], 1.6);
    setBubble(p.id, '😆', 1.2);
    playAnim(q, 'shake', 0.9);
    wetPlayer(q.id, WET_MS);
    if (typeof addBond === 'function') addBond('play', 1, 6);
    if (typeof statInc === 'function') statInc('splashes');
    if (q.sit && !q.sit.desk) setTimeout(() => toastBoth(`💦 ${q.id}P가 물벼락에 깜짝!`), 0);
    return true;
  }
  if (tool === 'none') {
    if (q.sit) return false;
    BUGNET.cd[p.id] = now + 450;
    playAnim(p, 'poke', 0.4);
    playAnim(q, 'flinch', 0.5);
    setBubble(q.id, POKE_REACT[Math.floor(Math.random() * POKE_REACT.length)], 1.2);
    sfxBoth('pluck');
    if (typeof addBond === 'function') addBond('play', 1, 6);
    return true;
  }
  return false;
}
function wetPlayer(pid, ms) {
  BUGNET.wet[pid] = performance.now() + ms;
  if (typeof netFx === 'function' && isOnline() && isHost()) netFx({ k: 'wet', pid, ms });
}

// ---------------------------------------------------------------- 매 프레임: 밀려나기 · 손에 든 잠자리채
function tickBugNet(dt) {
  if (!players) return;
  const now = performance.now();
  BUGNET.dripT -= dt;
  const drip = BUGNET.dripT <= 0;
  if (drip) BUGNET.dripT = 0.45;
  players.forEach((p) => {
    // 갇힌 그물 (머리 위에서 씌워짐)
    const caught = p.visible && now < (BUGNET.caught[p.id] || 0);
    let cage = BUGNET.cages[p.id];
    if (caught && !cage) { cage = BUGNET.cages[p.id] = buildCage(); p.group.add(cage); }
    if (cage) { cage.visible = caught; if (caught) { cage.rotation.z = Math.sin(now / 90) * 0.08; } }
    // 젖으면 물방울 (방장·혼자 하기에서만 뿌림 → 손님은 fx로 받음)
    if (drip && p.visible && now < (BUGNET.wet[p.id] || 0) && !(typeof isGuest === 'function' && isGuest())) {
      const gy = p.sit ? p.sit.y - 0.3 : (state.insideHouse || state.insideMuseum || state.insideShop ? 0 : groundHeightAt(p.x, p.z));
      spawnBurst(p.x + (Math.random() - 0.5) * 0.4, gy + 1.2 + Math.random() * 0.6, p.z + (Math.random() - 0.5) * 0.4, 0x7fd3ff, 3);
    }
    const k = BUGNET.knock[p.id];
    if (k) {
      k.t += dt;
      if (k.t > k.wait) {
        const f = Math.min(dt, Math.max(0, k.wait + k.dur - (k.t - dt))) / k.dur;
        const nx = p.x + k.dx * f, nz = p.z + k.dz * f;
        const indoor = state.insideHouse || state.insideMuseum || state.insideShop;
        if (!p.sit && !indoor && !isWater(nx, nz) && !isBlocked(nx, nz, 0.3)) { p.x = nx; p.z = nz; }
      }
      if (k.t > k.wait + k.dur) BUGNET.knock[p.id] = null;
    }
    updateNetProp(p);
  });
}
function buildCage() {
  // 뒤집어 씌운 잠자리채: 고리 + 반투명 그물 + 손잡이
  const g = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 6, 24), makeMat(0x7a5232));
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.55;
  const bag = new THREE.Mesh(new THREE.ConeGeometry(0.62, 1.7, 16, 1, true), makeMat(0xfdfbf3, { transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false }));
  bag.position.y = 1.4; // 꼭짓점이 위
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.3, 6), makeMat(0xd8b07a));
  rod.position.set(0.5, 2.3, 0); rod.rotation.z = -0.7;
  g.add(ring, bag, rod);
  return g;
}
function buildNetProp() {
  const g = new THREE.Group();
  const wood = makeMat(0xd8b07a);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.15, 6), wood);
  rod.position.y = -0.45; // 손 → 아래(-y)로 뻗고, 바깥 그룹이 앞쪽 위로 돌려 줌
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.022, 6, 18), makeMat(0x7a5232));
  hoop.position.y = -1.265; // 고리 면이 막대와 나란함 (라켓처럼)
  // 망: 고리 아래로 늘어진 반투명 주머니
  const bag = new THREE.Mesh(new THREE.ConeGeometry(0.23, 0.42, 12, 1, true), makeMat(0xfdfbf3, { transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
  bag.position.set(0, -1.265, -0.21); bag.rotation.x = -Math.PI / 2;
  g.add(rod, hoop, bag);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// 오른팔 관절 위치 · 손 위치(관절에서 가장 먼 점)를 캐릭터 기준으로 찾아 둠
function netArmInfo(p) {
  const rig = p.actorRig, j = rig && rig.joints.armR;
  if (!j) return null;
  const body = rig.body;
  body.updateMatrixWorld(true);
  const P = body.worldToLocal(j.obj.getWorldPosition(new THREE.Vector3()));
  let far = null, fd = 0;
  const consider = (v) => { const l = body.worldToLocal(v.clone()); const dd = l.distanceTo(P); if (dd > fd) { fd = dd; far = l; } };
  j.obj.traverse((o) => {
    if (o === j.obj) return;
    consider(o.getWorldPosition(new THREE.Vector3()));
    if (o.isMesh && !o.isSkinnedMesh && o.geometry) {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      const b = o.geometry.boundingBox;
      [[b.min.x, b.min.y, b.min.z], [b.max.x, b.min.y, b.max.z], [b.min.x, b.max.y, b.max.z], [b.max.x, b.max.y, b.min.z]].forEach(([x, y, z]) => consider(o.localToWorld(new THREE.Vector3(x, y, z))));
    }
  });
  const ws = body.getWorldScale(new THREE.Vector3()).x / Math.max(1e-6, p.group.getWorldScale(new THREE.Vector3()).x);
  let H = far ? far.sub(P) : new THREE.Vector3(0, -0.42 / ws, 0);
  // 지금 팔이 돌아가 있으면 기본 자세 기준으로 되돌림
  const pr = rig.pose.armR;
  H.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(pr.x, pr.y, pr.z)).invert());
  if (H.length() * ws > 1.2 || H.length() * ws < 0.12) H = new THREE.Vector3(0, -0.42 / ws, 0);
  return { P, H, ws };
}
function updateNetProp(p) {
  const show = holdsNet(p) && p.visible && p.group.visible && !p.fishing && !(p.sit && p.sit.lie) && !(p.link && p.link.type === 'carry');
  let N = BUGNET.props[p.id];
  if (!show) { if (N) N.arm.visible = false; return; }
  if (!N) {
    const info = netArmInfo(p);
    if (!info) return;
    const arm = new THREE.Group(); arm.position.copy(info.P);
    const hand = new THREE.Group(); hand.position.copy(info.H);
    const rodG = new THREE.Group(); rodG.rotation.x = Math.PI / 2 + 0.5; // 이 캐릭터 뼈대는 팔이 +x로 돌면 앞쪽 → 그물이 앞쪽 위를 향함 rodG.scale.setScalar(1 / info.ws);
    rodG.add(buildNetProp());
    hand.add(rodG); arm.add(hand);
    p.actorRig.body.add(arm);
    N = BUGNET.props[p.id] = { arm };
  }
  N.arm.visible = true;
  const pr = p.actorRig.pose.armR;
  N.arm.rotation.set(pr.x, pr.y, pr.z);
}
