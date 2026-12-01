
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

// 바위는 world/cliffs.js

function buildBush(x, z, bloomColor) {
  const g = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), surface('leaves',0x88a78a));
  b1.scale.set(1.2, 0.85, 1.1); b1.position.y = 0.42; b1.castShadow = true;
  const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.4, 1), surface('leaves',0xa1b490));
  b2.position.set(0.35, 0.36, 0.2);
  g.add(b1, b2);
  const snow=sceneryMesh(g,new THREE.SphereGeometry(1,12,7,0,Math.PI*2,0,1.45),snowSurface(),.06,.46,0);
  snow.scale.set(.71,.46,.61);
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
  const wy = typeof POND_Y !== 'undefined' && Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) < 1 ? POND_Y + 0.03 - 0.07 : 0; // 낮아진 연못 수면에 맞춤
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.04, 10), makeMat(0x4ea848));
  pad.position.set(x, 0.07 + wy, z);
  const flower = new THREE.Mesh(new THREE.SphereGeometry(0.12, 6, 6), makeMat(0xffa6c9));
  flower.position.set(x + 0.08, 0.13 + wy, z);
  scene.add(pad, flower);
}

// 나무 잎 머티리얼은 종류별로 공유 → 계절이 바뀌면 색이 함께 바뀐다 (기존엔 비어 있어서 계절 변화가 적용되지 않았음)
function getCrownMats(type) {
  const list = treeCrownMats[type];
  if (!list.length) {
    const n = type === 'cedar' ? 3 : type === 'tuft' ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const m = makeMatUnique(0xffffff,type==='tuft' ? {} : {map: landscapeTexture('leaves',2,1)});
      m.userData.landscapeBatch = true; list.push(m);
    }
    tintCrownMats(type, SEASONS[state.seasonIdx % SEASONS.length]);
  }
  return list;
}
function tintCrownMats(type, s) {
  if (type === 'tuft') { treeCrownMats.tuft.forEach((m) => { m.color.setStyle(s.grassDark); m.color.offsetHSL(0, 0.04, -0.07); }); return; }
  // 칠하는 색이 너무 밝으면 텍스처의 노란 줄무늬가 그대로 튀어 자글자글해 보임 → 진한 초록으로 눌러 줌
  const base = s.id === 'winter' ? 0x638b78 : s.id === 'autumn' ? (type==='fruit'?0xd9ad6a:0xe0955e)
    : s.id === 'summer' ? (type==='fruit'?0xa2d679:type==='cedar'?0x86b47a:0x90cc6e)
    : (type==='fruit'?0xb8e488:type==='cedar'?0x96c281:0xa6dd7e);
  // 활엽수·과일나무는 사계절 내내 '나뭇잎' 텍스처 (침엽수 비늘 텍스처를 쓰면 생선 비늘처럼 보임)
  treeCrownMats[type].forEach((m, i) => { if(type==='broad' || type==='fruit')m.map=landscapeTexture('leaves',2,1); m.color.setHex(base); m.color.offsetHSL(0, 0, i * 0.045 - 0.02); });
}

function placeVillageTree(x,y,z,type){
  const tree=sculptTree(type);
  const r=sceneryRandom(50001+Math.abs(Math.round(x*499+z*173)));
  const angle=r()*Math.PI*2, scale=.94+r()*.17;
  tree.position.set(x,y,z);tree.rotation.y=angle;tree.scale.setScalar(scale);scene.add(tree);
  if(type==='cedar' && (x>-32 || r()<.5))addFairyLights(x,y,z,scale,angle);
}

// 마을 나무: 자리 검사(비탈길·절벽·길·건물·물가)를 거쳐 world/trees.js가 그림. 베고 다시 심을 수 있음
function buildTree(x, z, type) {
  TF.pending.push([x, z, type]); // 덤불·바위·의자까지 다 놓인 뒤 treeFieldInit에서 자리를 정함
}
const TREE_LIST = []; // 기본 나무 기록 (world/trees.js). 과일·가지 상태는 state.daily.trees[idx]

function buildElevatedTree(x, z, y, type) {
  placeVillageTree(x,y,z,type);
}

function buildFlower(x, z, color) {
  FLOWER_SEEDS_SPOTS.push({ x, z, c: color });
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.03, 0.34, 5), makeMat(0x3d9946));
  stem.position.y = 0.17;
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 3), makeMat(0xffe14d));
  center.position.y = 0.36;
  const pMat = makeMat(color);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 5, 3), pMat);
    petal.scale.set(.82, .42, 1.26);petal.rotation.y=Math.PI*.5-a;
    petal.position.set(Math.cos(a) * 0.13, 0.35, Math.sin(a) * 0.13);
    g.add(petal);
  }
  for(const side of [-1,1]){
    const leaf=sceneryMesh(g,new THREE.SphereGeometry(.1,7,4),makeMat(0x5c8852),side*.055,.19,0);
    leaf.scale.set(.59,1.3,.36);leaf.rotation.z=-side*.75;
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
  [-6, 7, 14, 29, 34].forEach((tx) => buildTree(tx, -33.0, 'cedar'));
  buildForest(); // 북서쪽 언덕 숲 (숲길·전망대)
  const treeCoords = [
    [-34, -4.6, 'broad'], [-34, 16, 'fruit'],
    [11, -26, 'fruit'], [33, -24, 'broad'], [34, -6, 'fruit'], [34, 15, 'broad'],
    [18, 20, 'fruit'], [-11, 21, 'broad'], [33, -15, 'broad'], [-33, 6, 'fruit'],
    [5, -26, 'broad'], [16, -4, 'fruit'], [32, 19, 'broad']
  ];
  treeCoords.forEach(([x, z, t]) => buildTree(x, z, t));

  // Evergreen framing for the two cottages. Added after all original resource trees are indexed below.
  // Flowering Hedges & Bushes near buildings, gate, museum & plaza
  [
    [-5.5, -35.2, 0xff9ec4], [5.5, -35.2, 0x8ec5ff],
    [-29.2, -12.5, 0xffe066], [-18.6, -14.7, 0xff9ec4],
    [20.5, 5.2, 0x8ec5ff], [30.5, 6.2, 0xffe066],
    [-29.2, 13.5, 0xff9ec4], [-18.8, 12.5, 0xffe066],
    [16.8, -20.5, 0x8ec5ff], [28.2, -20.5, 0xff9ec4],
    [10.2, -11.8, 0x8ec5ff], [10.2, -4.2, 0xff9ec4]
  ].forEach(([bx, bz, col]) => buildBush(bx, bz, col));

  // Coconut palms on expanded southern beach
  [-32, -21, -11, 16, 24.5, 33].forEach((px) => buildTree(px, 26.8, 'palm'));

  [[-30.4,-17.4],[-20.7,-17.9],[-14.5,-17.5],[-31.5,-9.7],[-14.4,-6.8],[18.0,3.1],[30.4,2.2],[11,-16.7],[10.6,-1.3]].forEach(([x,z])=>buildTree(x,z,'cedar'));
  buildIgloo(-15.95,-13.05);
  makeGarlands();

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

  // 해변 조개는 날마다 자리가 바뀌므로 layoutShells()가 따로 놓음 (areas.js)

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
  if (x < -14 && z < -20 && forestPathDist(x, z).d < m) return false;
  if (FIXED_SEATS.some((s) => dist2D(s.x, s.z, x, z) < 1.5 + m)) return false;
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

// spawnFishShadows → systems/fishing.js

