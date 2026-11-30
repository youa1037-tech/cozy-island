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
const BUGNET = { cd: { 1: 0, 2: 0 }, props: { 1: null, 2: null }, hits: 0, knock: { 1: null, 2: null } };
const BONK_REACT = ['💫', '😵', '😤', '🥺', '❓'];
const _bnV = new THREE.Vector3();

// 소리는 방장 화면과 손님 화면 둘 다에서 (손님 요청 처리 중엔 SFX가 손님에게만 가므로 한 박자 뒤 내 화면에서)
function sfxBoth(n) {
  setTimeout(() => SFX[n](), 0);
  if (typeof netFx === 'function' && isHost()) netFx({ k: 'sfx', n });
}
function holdsNet(p) {
  const d = state.pdata && state.pdata[p.id];
  return !!(d && d.tool === 'net');
}
// 앞쪽에 있는 친구 (거리 1.9 · 좌우 약 55° 안)
function bonkTarget(p) {
  const q = players.find((o) => o !== p && o.visible && o.group.visible);
  if (!q) return null;
  const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
  if (d > 1.9 || d < 0.05) return null;
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  if ((dx * fx + dz * fz) / d < 0.57) return null;
  return q;
}
function netPrompt(p) {
  if (!holdsNet(p) || p.sit || p.fishing) return '';
  const q = bonkTarget(p);
  if (q) return `🥍 ${q.id}P를 잠자리채로 퐁!`;
  if (typeof nightTarget === 'function') { const t = nightTarget(p); if (t && t.kind === 'fly') return '🥍 반딧불이 잡기'; }
  return '🥍 잠자리채 휘두르기';
}
// performAction에서 부름. 처리했으면 true
function trySwingNet(p) {
  if (!holdsNet(p) || p.sit || p.fishing || p.link) return false;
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
  const q = bonkTarget(p);
  if (q) bonk(p, q);
  return true;
}
function bonk(p, q) {
  const d = Math.max(0.05, dist2D(p.x, p.z, q.x, q.z));
  const dx = (q.x - p.x) / d * 0.55, dz = (q.z - p.z) / d * 0.55;
  const still = q.sit || q.link || q.fishing;
  playAnim(q, 'bonk', 0.95, { wait: 0.16 });
  setBubble(q.id, BONK_REACT[Math.floor(Math.random() * BONK_REACT.length)], 1.4);
  setBubble(p.id, Math.random() < 0.5 ? '😆' : '😝', 1.2);
  const hy = (q.sit ? q.sit.y + 0.9 : (state.insideHouse || state.insideMuseum || state.insideShop ? 0 : groundHeightAt(q.x, q.z)) + 1.9);
  spawnBurst(q.x, hy, q.z, 0xffe27a, 7);
  sfxBoth('bonk');
  BUGNET.hits += 1;
  if (still) return;
  // 밀려나기는 그 사람을 조종하는 기기에서
  if (isOnline() && q.id !== LOCAL_PID) { if (isHost()) netFx({ k: 'bonk', pid: q.id, dx, dz }); }
  else bonkKnock(q.id, dx, dz);
}
function bonkKnock(pid, dx, dz) {
  BUGNET.knock[pid] = { dx, dz, t: 0, wait: 0.16, dur: 0.22 };
}

// ---------------------------------------------------------------- 매 프레임: 밀려나기 · 손에 든 잠자리채
function tickBugNet(dt) {
  if (!players) return;
  players.forEach((p) => {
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
    const rodG = new THREE.Group(); rodG.rotation.x = -(Math.PI / 2 + 0.5); rodG.scale.setScalar(1 / info.ws);
    rodG.add(buildNetProp());
    hand.add(rodG); arm.add(hand);
    p.actorRig.body.add(arm);
    N = BUGNET.props[p.id] = { arm };
  }
  N.arm.visible = true;
  const pr = p.actorRig.pose.armR;
  N.arm.rotation.set(pr.x, pr.y, pr.z);
}
