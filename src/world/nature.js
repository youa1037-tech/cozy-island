
function buildSignpost(x, z, color) {
  const g = new THREE.Group();
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.25, 0.18), makeMat(color));
  post.position.y = 0.62;
  const board = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.58, 0.12), makeMat(0xe7c88f));
  board.position.y = 1.28;
  g.add(post, board);
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
}

function buildRock(x, z, scale) {
  const r = new THREE.Mesh(new THREE.DodecahedronGeometry(scale || 0.6, 0), makeMat(0x9a9c9e));
  r.scale.set(1.2, 0.72, 1.0);
  r.position.set(x, groundHeightAt(x, z) + (scale || 0.6) * 0.32, z);
  r.castShadow = true; r.receiveShadow = true;
  scene.add(r);
  circleColliders.push({ x, z, r: (scale || 0.6) * 0.9 });
}

function buildBush(x, z, bloomColor) {
  const g = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), makeMat(0x3f9b47));
  b1.scale.set(1.2, 0.85, 1.1); b1.position.y = 0.42; b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 1), makeMat(0x52b458));
  b2.position.set(0.35, 0.36, 0.2);
  g.add(b1, b2);
  if (bloomColor) {
    const flMat = makeMat(bloomColor);
    [[-0.25, 0.68, 0.25], [0.25, 0.62, 0.3], [0.05, 0.76, -0.15]].forEach(([fx, fy, fz]) => {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), flMat);
      fl.position.set(fx, fy, fz);
      g.add(fl);
    });
  }
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
  circleColliders.push({ x, z, r: 0.5 });
}

function buildReeds(x, z) {
  const g = new THREE.Group();
  const stemMat = makeMat(0x4f913d);
  const tipMat = makeMat(0x6e472b);
  for (let i = 0; i < 4; i++) {
    const ox = (i - 1.5) * 0.16;
    const oz = (i % 2 ? 0.12 : -0.1);
    const h = 0.75 + (i % 2) * 0.25;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, h, 5), stemMat);
    stem.position.set(ox, h / 2, oz);
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 5), tipMat);
    tip.position.set(ox, h + 0.04, oz);
    g.add(stem, tip);
  }
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
}

function buildLilyPad(x, z, r) {
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 10), makeMat(0x4ea848));
  pad.position.set(x, 0.07, z);
  const flower = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), makeMat(0xffa6c9));
  flower.position.set(x + 0.08, 0.13, z);
  scene.add(pad, flower);
}

// 나무 잎 머티리얼은 종류별로 공유 → 계절이 바뀌면 색이 함께 바뀐다 (기존엔 비어 있어서 계절 변화가 적용되지 않았음)
function getCrownMats(type) {
  const list = treeCrownMats[type];
  if (!list.length) {
    const n = type === 'cedar' ? 3 : type === 'tuft' ? 1 : 2;
    for (let i = 0; i < n; i++) list.push(makeMatUnique(0xffffff));
    tintCrownMats(type, SEASONS[state.seasonIdx % SEASONS.length]);
  }
  return list;
}
function tintCrownMats(type, s) {
  if (type === 'tuft') { treeCrownMats.tuft.forEach((m) => { m.color.setStyle(s.grassDark); m.color.offsetHSL(0, 0.04, -0.07); }); return; }
  const base = type === 'cedar' ? s.treeCedar : type === 'fruit' ? s.treeFruit : s.treeBroad;
  treeCrownMats[type].forEach((m, i) => { m.color.setHex(base); m.color.offsetHSL(0, 0, i * 0.045 - 0.02); });
}

function buildTreeMesh(type) {
  const g = new THREE.Group();
  if (type === 'palm') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 3.7, 7), makeMat(0xb08452));
    trunk.position.y = 1.85; trunk.rotation.z = 0.08; trunk.castShadow = true;
    g.add(trunk);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const frond = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), makeMat(0x5cbf55));
      frond.scale.set(0.32, 0.07, 1.05);
      frond.position.set(Math.sin(a) * 0.98 + 0.15, 3.55, Math.cos(a) * 0.98);
      frond.rotation.y = a; frond.rotation.x = 0.38; frond.castShadow = true;
      g.add(frond);
    }
    // 코코넛은 하루 자원 모듈(rebuildDailyVisuals)이 개수에 맞춰 그린다
  } else if (type === 'cedar') {
    // 동물의숲 삼나무: 끝이 둥근 원뿔 3단
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.34, 1.5, 10), makeMat(0x7a4e2e));
    trunk.position.y = 0.75; trunk.castShadow = true;
    g.add(trunk);
    const cm = getCrownMats('cedar');
    [[1.55, 2.0, 2.05], [1.22, 1.75, 3.15], [0.82, 1.35, 4.1]].forEach(([r, h, y], i) => {
      const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14, 1), cm[i]);
      c.position.y = y; c.castShadow = true;
      const skirt = new THREE.Mesh(new THREE.SphereGeometry(r * 0.98, 14, 6, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), cm[i]);
      skirt.scale.y = 0.28; skirt.position.y = y - h / 2 + 0.02; skirt.castShadow = true;
      g.add(c, skirt);
    });
    const tip = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), cm[2]);
    tip.position.y = 4.78; g.add(tip);
  } else {
    // 동물의숲 활엽수: 짧고 굵은 줄기 + 몽실몽실한 구름 모양 잎
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.4, 1.6, 10), makeMat(0x8a5733));
    trunk.position.y = 0.8; trunk.castShadow = true;
    const root = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(0x8a5733));
    root.scale.y = 0.35; g.add(trunk, root);
    const cm = getCrownMats(type === 'fruit' ? 'fruit' : 'broad');
    const puffs = [[0, 2.6, 0, 1.25, 0], [0.75, 2.4, 0.35, 0.82, 1], [-0.72, 2.45, 0.3, 0.86, 1], [0.05, 2.35, -0.75, 0.88, 0], [0.1, 3.3, 0.05, 0.92, 1], [-0.05, 2.25, 0.78, 0.8, 0]];
    puffs.forEach(([x, y, z, r, k]) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), cm[k]);
      m.position.set(x, y, z); m.scale.y = 0.9; m.castShadow = true;
      g.add(m);
    });
    // 사과는 하루 자원 모듈(rebuildDailyVisuals)이 개수에 맞춰 그린다
  }
  return g;
}

function buildTree(x, z, type) {
  if (isInRiver(x, z) || isInPond(x, z) || isOnBridge(x, z)) return;
  const g = buildTreeMesh(type);
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
  circleColliders.push({ x, z, r: 0.62 });
  TREE_LIST.push({ idx: TREE_LIST.length, x, z, y: groundHeightAt(x, z), type });
}
const TREE_LIST = []; // 흔들 수 있는 나무 (과일은 매일 자원 모듈이 따로 그림)

function buildElevatedTree(x, z, y, type) {
  const g = buildTreeMesh(type);
  g.position.set(x, y, z);
  scene.add(g);
}

function buildFlower(x, z, color) {
  FLOWER_SEEDS_SPOTS.push({ x, z, c: color });
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.34, 5), makeMat(0x3d9946));
  stem.position.y = 0.17;
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 3), makeMat(0xffe14d));
  center.position.y = 0.36;
  const pMat = makeMat(color);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 5, 3), pMat);
    petal.scale.set(1, 0.55, 1);
    petal.position.set(Math.cos(a) * 0.13, 0.35, Math.sin(a) * 0.13);
    g.add(petal);
  }
  g.add(stem, center);
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
}

function buildGrassTuft(x, z) {
  const g = new THREE.Group();
  const mat = getCrownMats('tuft')[0];
  for (let i = -1; i <= 1; i++) {
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.35, 4), mat);
    b.position.set(i * 0.1, 0.16, (i % 2) * 0.08);
    b.rotation.z = i * 0.25;
    g.add(b);
  }
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
}

function populateNature() {
  // Cedar trees along expanded northern ridge
  [-34, -28, -21, -16, -6, 7, 14, 29, 34].forEach((tx) => buildTree(tx, -33.0, 'cedar'));
  const treeCoords = [
    [-34, -22, 'fruit'], [-34, -6, 'broad'], [-34, 16, 'fruit'], [-20, -25, 'broad'],
    [11, -26, 'fruit'], [33, -24, 'broad'], [34, -6, 'fruit'], [34, 15, 'broad'],
    [18, 20, 'fruit'], [-11, 21, 'broad'], [33, -15, 'broad'], [-33, 6, 'fruit'],
    [5, -26, 'broad'], [-33, -28, 'broad'], [16, -4, 'fruit'], [32, 19, 'broad']
  ];
  treeCoords.forEach(([x, z, t]) => buildTree(x, z, t));

  // Flowering Hedges & Bushes near buildings, gate, museum & plaza
  [
    [-5.5, -35.2, 0xff9ec4], [5.5, -35.2, 0x8ec5ff],
    [-29.2, -12.5, 0xffe066], [-19.8, -14.2, 0xff9ec4],
    [20.5, 5.2, 0x8ec5ff], [30.5, 6.2, 0xffe066],
    [-29.2, 13.5, 0xff9ec4], [-18.8, 12.5, 0xffe066],
    [16.8, -20.5, 0x8ec5ff], [28.2, -20.5, 0xff9ec4],
    [10.2, -11.8, 0x8ec5ff], [10.2, -4.2, 0xff9ec4]
  ].forEach(([bx, bz, col]) => buildBush(bx, bz, col));

  // Coconut palms on expanded southern beach
  [-32, -21, -11, 16, 24.5, 33].forEach((px) => buildTree(px, 26.8, 'palm'));

  // Scenic Village Rocks
  buildRock(-25, -12, 0.72);
  buildRock(12, -17, 0.65);
  buildRock(-10, 11, 0.58);

  // Flower Beds
  const flowerColors = [0xff7eb3, 0xffe066, 0xffffff, 0x8ec5ff, 0xff9f68];
  const flowerPatches = [
    [-15, -9], [-14.2, -9.8], [-15.5, -10.5], [14.5, 5], [15.3, 5.8], [14.8, 6.6],
    [10.5, -5.5], [11.2, -6.4], [10.8, -4.6], [-23, 13.5], [-22, 14.5], [13.5, -10], [14.5, -9.2],
    [-3.5, -16], [5.5, -16], [6.4, -15.2], [-23, -6.5], [-22.2, -7.2]
  ];
  flowerPatches.forEach(([fx, fz], i) => buildFlower(fx, fz, flowerColors[i % flowerColors.length]));

  // Grass tufts
  [[-16, -2.8], [-5, -13], [12, -3], [15, 10], [-23, 2], [2, 8], [22, -2]].forEach(([gx, gz]) => buildGrassTuft(gx, gz));

  // Ambient Butterflies
  const bfColors = [0xffe45e, 0xff9ad5, 0x8ee3ff];
  for (let i = 0; i < 4; i++) {
    const g = new THREE.Group();
    const wMat = new THREE.MeshBasicMaterial({ color: bfColors[i % bfColors.length], side: THREE.DoubleSide });
    const wL = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), wMat);
    wL.position.x = -0.12;
    const wR = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.18), wMat);
    wR.position.x = 0.12;
    g.add(wL, wR);
    const bx = -14 + i * 9, bz = -10 + (i % 2) * 14;
    g.position.set(bx, 1.6, bz);
    scene.add(g);
    state.butterflies.push({ mesh: g, wL, wR, bx, bz, phase: i * 1.7 });
  }

  // Collectible Beach Shells
  const shellCoords = [[-28, 27.5], [-17, 28.0], [-7, 27.4], [4, 27.8], [15, 27.6], [26, 28.0], [34, 27.3]];
  shellCoords.forEach(([sx, sz], i) => {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.28, 0),
      makeMat(i % 2 === 0 ? 0xffc6d9 : 0xfff0c2)
    );
    mesh.scale.set(1.2, 0.55, 1.0);
    mesh.position.set(sx, groundHeightAt(sx, sz) + 0.14, sz);
    scene.add(mesh);
    state.shells.push({ x: sx, z: sz, mesh, collected: false });
  });

  // [맵 다듬기] 풀숲·꽃무리·강가 조약돌을 시드 고정 난수로 흩뿌려 단조로운 바닥에 변화를 준다
  // (정적 배칭으로 합쳐지므로 draw call은 늘지 않음)
  scatterNatureDetails();

  // Diggable Star-Crack Fossil Spots!
  spawnFossilSpots();
}

function isClearForDecor(x, z, margin) {
  const m = margin || 0.8;
  if (x < -36 || x > 36 || z < -34.2 || z > 23.2) return false;
  if (isWater(x, z) || isWater(x + m, z) || isWater(x - m, z) || isWater(x, z + m) || isWater(x, z - m)) return false;
  for (const r of PATH_RECTS) if (Math.abs(x - r.x) < r.hw + m && Math.abs(z - r.z) < r.hd + m) return false;
  const px = LANDMARKS.plaza.x, pz = LANDMARKS.plaza.z;
  if (Math.abs(x - px) < 6.3 + m && Math.abs(z - pz) < 5.7 + m) return false;
  if (x > -21.5 && x < -14.5 && z > -3.5 && z < 1.5) return false; // 시작 밭
  for (const fs of [[-17, -23], [14, -22], [-15, 20], [31, 14], [14, 18]]) if (dist2D(x, z, fs[0], fs[1]) < 1.6) return false;
  return !isBlocked(x, z, m);
}

function scatterNatureDetails() {
  let seed = 20261129;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  let placed = 0, tries = 0;
  while (placed < 46 && tries < 600) {
    tries++;
    const x = -35 + rnd() * 70, z = -33 + rnd() * 55;
    if (!isClearForDecor(x, z, 0.6)) continue;
    buildGrassTuft(x, z);
    if (rnd() < 0.4) buildGrassTuft(x + 0.35, z + 0.2);
    placed++;
  }
  const flowerColors = [0xff9ec4, 0xfff1a8, 0xffffff, 0xb9d8ff, 0xffb27a];
  placed = 0; tries = 0;
  while (placed < 12 && tries < 400) {
    tries++;
    const x = -34 + rnd() * 68, z = -32 + rnd() * 53;
    if (!isClearForDecor(x, z, 1.2)) continue;
    const col = flowerColors[placed % flowerColors.length];
    const n = 3 + Math.floor(rnd() * 3);
    for (let k = 0; k < n; k++) {
      const a = rnd() * Math.PI * 2, r = 0.3 + rnd() * 0.7;
      buildFlower(x + Math.cos(a) * r, z + Math.sin(a) * r, col);
    }
    placed++;
  }
  // 강가 조약돌
  const pebbleMat = makeMat(0xb8b4aa);
  const pebbleGeo = new THREE.DodecahedronGeometry(0.16, 0);
  for (let z = -33; z < 22; z += 2.6) {
    const side = rnd() < 0.5 ? -1 : 1;
    const x = riverCenterX(z) + side * (riverHalfWidth(z) + 0.45 + rnd() * 0.25);
    if (isOnBridge(x, z) || Math.abs(z + 8) < 3 || Math.abs(z - 13) < 3) continue;
    const pb = new THREE.Mesh(pebbleGeo, pebbleMat);
    pb.scale.set(1 + rnd(), 0.55, 1 + rnd() * 0.6);
    pb.position.set(x, 0.05, z);
    scene.add(pb);
  }
}

function spawnFossilSpots() {
  state.fossilSpots.forEach((f) => { if (f.mesh) scene.remove(f.mesh); });
  state.fossilSpots = [];
  const spots = [[-17, -23], [14, -22], [-15, 20], [31, 14], [14, 18]];
  const crackMat = makeMat(0x7a5130);
  spots.forEach(([fx, fz], i) => {
    const g = new THREE.Group();
    const b1 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.18), crackMat);
    b1.rotation.y = Math.PI / 4;
    const b2 = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.18), crackMat);
    b2.rotation.y = -Math.PI / 4;
    g.add(b1, b2);
    g.position.set(fx, groundHeightAt(fx, fz) + 0.03, fz);
    scene.add(g);
    state.fossilSpots.push({ x: fx, z: fz, mesh: g, dug: false, fossil: FOSSILS[i % FOSSILS.length] });
  });
}

function spawnSkyClouds() {
  const cMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 7; i++) {
    const g = new THREE.Group();
    const p1 = new THREE.Mesh(new THREE.SphereGeometry(2.2, 8, 6), cMat);
    const p2 = new THREE.Mesh(new THREE.SphereGeometry(1.6, 8, 6), cMat);
    p2.position.set(1.9, -0.3, 0.2);
    const p3 = new THREE.Mesh(new THREE.SphereGeometry(1.5, 8, 6), cMat);
    p3.position.set(-1.8, -0.35, -0.1);
    g.add(p1, p2, p3);
    g.scale.set(1.3, 0.6, 0.9);
    g.position.set(-45 + i * 16, 22 + (i % 3) * 3, -32 + (i % 4) * 14);
    scene.add(g);
    state.clouds.push({ mesh: g, speed: 0.55 + (i % 3) * 0.2 });
  }
}

function spawnFishShadows() {
  const spots = [
    { x: riverCenterX(-26), z: -26, zone: 'river', phase: 0 },
    { x: riverCenterX(3), z: 3, zone: 'river', phase: 1.8 },
    { x: POND.x, z: POND.z, zone: 'pond', phase: 3.1 },
    { x: -18, z: 31.2, zone: 'ocean', phase: 0.7 },
    { x: -2.0, z: 34.0, zone: 'ocean', phase: 1.4 },
    { x: 18, z: 31.4, zone: 'ocean', phase: 2.5 }
  ];
  const mat = makeMat(0x14384f, { transparent: true, opacity: 0.55 });
  spots.forEach((s) => {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.32, 7, 6), mat);
    body.scale.set(0.6, 0.25, 1.5);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 4), mat);
    tail.rotation.x = Math.PI / 2;
    tail.position.z = -0.5;
    g.add(body, tail);
    g.position.set(s.x, s.zone === 'ocean' ? -0.36 : s.zone === 'river' ? RIVER_Y + 0.03 : 0.08, s.z);
    scene.add(g);
    state.fishEntities.push({ baseX: s.x, baseZ: s.z, zone: s.zone, phase: s.phase, mesh: g });
  });
}

