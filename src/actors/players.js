// ============================================================================
// 9. PLAYERS & ANIMATION
// ============================================================================
function createPlayer(id, x, z, ringColor, instantiateChar) {
  const container = new THREE.Group();
  const char = instantiateChar();
  container.add(char.root);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.42, 0.56, 20),
    new THREE.MeshBasicMaterial({ color: ringColor, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  container.add(ring);
  addBlobShadow(container, 0.72);

  const bobber = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), new THREE.MeshLambertMaterial({ color: 0xff4b3e }));
  bobber.visible = false;
  scene.add(bobber);

  container.position.set(x, groundHeightAt(x, z), z);
  scene.add(container);

  return {
    id, group: container, pivots: char.pivots, rig: char.rig || null,
    x, z, rotY: 0, speed: 6.8, walkTime: 0, swingTimer: 0, stepAccum: 0,
    fishing: null, bobber, visible: id === 1
  };
}

function animatePlayer(p, moving, dt, elapsed) {
  if (p.rig) {
    updateRig(p, moving, dt);
    if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
    return; // 스킨 모델은 내장 애니메이션으로 움직임
  }
  const pv = p.pivots;
  const legL = pv['Leg pivot | L'], legR = pv['Leg pivot | R'];
  const armL = pv['Arm pivot | L'], armR = pv['Arm pivot | R'];
  const head = pv['Head | pivot'], tail = pv['Tail | pivot'], torso = pv['Uniform | pivot'];

  if (moving) {
    p.walkTime += dt * 11;
    const s = Math.sin(p.walkTime);
    if (legL) legL.rotation.x = s * 0.58;
    if (legR) legR.rotation.x = -s * 0.58;
    if (armL) armL.rotation.x = -s * 0.45;
    if (armR && p.swingTimer <= 0) armR.rotation.x = s * 0.45;
    if (tail) tail.rotation.y = Math.sin(p.walkTime * 1.4) * 0.35;
    if (head) head.rotation.z = Math.sin(p.walkTime * 0.5) * 0.05;
    p.group.children[0].position.y = Math.abs(Math.cos(p.walkTime)) * 0.08;
    p.stepAccum += dt;
    if (p.stepAccum > 0.28) { p.stepAccum = 0; SFX.step(); }
  } else {
    if (legL) legL.rotation.x *= 0.82;
    if (legR) legR.rotation.x *= 0.82;
    if (armL) armL.rotation.x *= 0.82;
    if (armR && p.swingTimer <= 0) armR.rotation.x *= 0.82;
    if (tail) tail.rotation.y = Math.sin(elapsed * 2.5 + p.id) * 0.16;
    if (head) head.rotation.z = Math.sin(elapsed * 1.3 + p.id) * 0.03;
    if (torso) torso.position.y = 0.584 + Math.sin(elapsed * 2.2) * 0.008;
    p.group.children[0].position.y *= 0.8;
  }

  if (p.swingTimer > 0) {
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    if (armR) armR.rotation.x = -1.25 * Math.sin((p.swingTimer / 0.28) * Math.PI);
  }
}

function spawnBurst(x, y, z, color, count) {
  for (let i = 0; i < (count || 8); i++) {
    if (!spawnBurst.geo) { spawnBurst.geo = new THREE.BoxGeometry(0.14, 0.14, 0.14); spawnBurst.geo.userData.shared = true; spawnBurst.mats = new Map(); }
    let pm = spawnBurst.mats.get(color);
    if (!pm) { pm = new THREE.MeshBasicMaterial({ color }); spawnBurst.mats.set(color, pm); }
    const m = new THREE.Mesh(spawnBurst.geo, pm);
    m.position.set(x, y, z);
    scene.add(m);
    const a = Math.random() * Math.PI * 2;
    const sp = 1.2 + Math.random() * 2.2;
    particlePool.push({ mesh: m, vx: Math.cos(a) * sp, vy: 2.2 + Math.random() * 2.2, vz: Math.sin(a) * sp, life: 0.45 + Math.random() * 0.25 });
  }
}

function showToast(msg) {
  const wrap = document.getElementById('toast-wrap');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.25s'; }, 2100);
  setTimeout(() => el.remove(), 2400);
}

