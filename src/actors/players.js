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
    id, group: container, pivots: char.pivots, charRoot: char.root, // charRoot: 레트로 필터에서 선명하게 그릴 몸
    actorRig: buildActorRig(char.root, char.pivots), // 1P·2P 공통 리그 (src/actors/actor-rig.js)
    sit: null,
    x, z, rotY: 0, speed: 6.8, walkTime: 0, swingTimer: 0, stepAccum: 0,
    fishing: null, bobber, visible: id === 1
  };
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

