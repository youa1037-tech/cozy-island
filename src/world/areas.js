// ============================================================================
// [3단계] 장소 다듬기 — 북서쪽 숲길 · 광장 · 해변
//  숲길: 마을에서 언덕으로 오르는 비탈길 두 곳(동쪽·서쪽)을 잇는 두 갈래 길
//    - 짧은 길: 언덕 남쪽 가장자리를 따라 곧장 건너감
//    - 긴 길: 숲 안쪽으로 크게 돌아감, 중간에 2단 언덕 위 전망대(통나무 의자)로 오르는 갈림길
//  광장: 분수를 바라보는 벤치 두 개 + 남쪽 꽃밭
//  해변: 바다를 보는 통나무 의자 두 개, 조수 웅덩이, 모래성, 매일 자리가 바뀌는 조개
//  고정 의자(FIXED_SEATS)는 벤치 시스템이 가구처럼 다룸 (치울 수는 없음)
// ============================================================================
const FOREST_PATHS = [
  { id: 'short', w: 2.0, pts: [[-19.3, -21.2], [-22.5, -22.3], [-28, -22.5], [-32.5, -22.2], [-34.8, -21.2]] },
  { id: 'long', w: 1.8, pts: [[-19.3, -21.6], [-17.4, -25.2], [-18.2, -30.2], [-21.5, -32.4], [-25.2, -31.6], [-25.8, -27.6], [-29, -25.4], [-31.8, -24.8], [-34.6, -23.4], [-34.8, -21.6]] },
  { id: 'lookout', w: 1.8, pts: [[-31.8, -29.2], [-31.8, -32.4]] }
];
const LOOKOUT = { x: -31.8, z: -33.3 };
const FOREST_TREES = []; // 숲 나무 위치 (비 갠 날 버섯 자리 고를 때 씀)

const FIXED_SEATS = [
  // 광장: 분수를 사이에 두고 마주 봄
  { type: 'bench', name: '광장 벤치', x: -1.4, z: -6.2, rot: Math.PI / 2 },
  { type: 'bench', name: '광장 벤치', x: 7.4, z: -6.2, rot: -Math.PI / 2 },
  // 숲 전망대: 마을 쪽(남쪽)을 내려다봄
  { type: 'log', name: '전망대 통나무 의자', x: LOOKOUT.x, z: LOOKOUT.z, rot: 0 },
  // 해변: 바다 쪽을 봄
  { type: 'log', name: '바닷가 통나무 의자', x: -27, z: 26.0, rot: 0 },
  { type: 'log', name: '바닷가 통나무 의자', x: 28.8, z: 26.0, rot: 0 }
].map((s) => Object.assign({ fixed: true }, s));

function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const L = dx * dx + dz * dz;
  let t = L > 0 ? ((px - ax) * dx + (pz - az) * dz) / L : 0;
  t = Math.max(0, Math.min(1, t));
  const qx = ax + dx * t, qz = az + dz * t;
  return { d: Math.hypot(px - qx, pz - qz), qx, qz };
}
// 가장 가까운 숲길까지의 거리 (길 가장자리 기준) + 그 점
function forestPathDist(x, z) {
  let best = { d: Infinity, qx: 0, qz: 0 };
  for (const P of FOREST_PATHS) {
    for (let i = 0; i < P.pts.length - 1; i++) {
      const r = distToSeg(x, z, P.pts[i][0], P.pts[i][1], P.pts[i + 1][0], P.pts[i + 1][1]);
      const d = r.d - P.w / 2;
      if (d < best.d) best = { d, qx: r.qx, qz: r.qz };
    }
  }
  return best;
}
function isInForest(x, z) {
  return x < -15 && z < -21 && terrainHeight(x, z) >= 1.6 && !rampAt(x, z);
}

// 길 리본: 곡면 지평선 셰이더를 위해 1유닛마다 끊고, 꺾이는 곳엔 둥근 판을 깔아 이음
function buildPathRibbon(pts, w, mat) {
  const pos = [];
  const push = (x, y, z) => pos.push(x, y, z);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const nx = -(bz - az) / len * w / 2, nz = (bx - ax) / len * w / 2;
    const n = Math.max(1, Math.ceil(len));
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const x0 = ax + (bx - ax) * t0, z0 = az + (bz - az) * t0, x1 = ax + (bx - ax) * t1, z1 = az + (bz - az) * t1;
      const y0 = terrainHeight(x0, z0) + 0.03, y1 = terrainHeight(x1, z1) + 0.03;
      push(x0 + nx, y0, z0 + nz); push(x0 - nx, y0, z0 - nz); push(x1 - nx, y1, z1 - nz);
      push(x0 + nx, y0, z0 + nz); push(x1 - nx, y1, z1 - nz); push(x1 + nx, y1, z1 + nz);
    }
  }
  pts.forEach(([x, z]) => {
    const y = terrainHeight(x, z) + 0.031, r = w / 2, S = 10;
    for (let k = 0; k < S; k++) {
      const a0 = (k / S) * Math.PI * 2, a1 = ((k + 1) / S) * Math.PI * 2;
      push(x, y, z); push(x + Math.cos(a1) * r, y, z + Math.sin(a1) * r); push(x + Math.cos(a0) * r, y, z + Math.sin(a0) * r);
    }
  });
  // 위를 보도록 감기 방향 통일 (법선은 위쪽 고정)
  for (let i = 0; i < pos.length; i += 9) {
    const ax = pos[i], az = pos[i + 2], bx = pos[i + 3], bz = pos[i + 5], cx = pos[i + 6], cz = pos[i + 8];
    const cross = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
    if (cross > 0) { for (let k = 0; k < 3; k++) { const t = pos[i + 3 + k]; pos[i + 3 + k] = pos[i + 6 + k]; pos[i + 6 + k] = t; } }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const nrm = new Float32Array(pos.length);
  for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  scene.add(m);
}

function buildFern(x, z, s) {
  const g = new THREE.Group();
  const mat = makeMat(0x3f8f45), mat2 = makeMat(0x4ea352);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + s;
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.42, 6, 4), i % 2 ? mat : mat2);
    leaf.scale.set(0.28, 0.12, 1);
    leaf.position.set(Math.sin(a) * 0.32, 0.22, Math.cos(a) * 0.32);
    leaf.rotation.y = a; leaf.rotation.x = -0.45;
    g.add(leaf);
  }
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
}

function buildForest() {
  let seed = 3301;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  // 1) 숲길
  const pathMat = makeMat(0xcfae7c);
  FOREST_PATHS.forEach((P) => buildPathRibbon(P.pts, P.w, pathMat));

  // 2) 나무: 길에서 떨어진 곳에 빽빽하게. 길 바로 남쪽(카메라 쪽)에는 심지 않아 캐릭터가 가려지지 않게 함
  const viewPts = [[LOOKOUT.x, LOOKOUT.z], [RES_ROCKS[2].x, RES_ROCKS[2].z]];
  FOREST_PATHS.forEach((P) => {
    for (let i = 0; i < P.pts.length - 1; i++) {
      const [ax, az] = P.pts[i], [bx, bz] = P.pts[i + 1];
      const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.8);
      for (let k = 0; k <= n; k++) viewPts.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
    }
  });
  const okTree = (x, z) => {
    if (!isInForest(x, z)) return false;
    for (const [ox, oz] of [[1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (rampAt(x + ox, z + oz)) return false;
    if (isCliffEdge(x, z, 0.85)) return false;
    if (forestPathDist(x, z).d < 0.95) return false;
    if (dist2D(x, z, LOOKOUT.x, LOOKOUT.z) < 1.8) return false;
    // 카메라(남쪽)와 길 사이에 서서 캐릭터를 가리는 나무는 빼기
    if (viewPts.some(([px, pz]) => { const dz = z - pz; return dz > 0 && dz < 4.4 && Math.abs(x - px) < 1.8; })) return false;
    if (FOREST_TREES.some((t) => dist2D(t.x, t.z, x, z) < 1.95)) return false;
    if (RES_ROCKS.some((r) => dist2D(r.x, r.z, x, z) < 2.3)) return false;
    return !isBlocked(x, z, 0.7);
  };
  for (let k = 0; k < 1400 && FOREST_TREES.length < 64; k++) {
    const x = -36.7 + rnd() * 21.4, z = -34.7 + rnd() * 13.4;
    if (!okTree(x, z)) continue;
    const r = rnd();
    const type = r < 0.55 ? 'cedar' : r < 0.93 ? 'broad' : 'fruit';
    buildTree(+x.toFixed(2), +z.toFixed(2), type);
    FOREST_TREES.push({ x, z });
  }
  // 숲속 공터: 낮은 덤불 (캐릭터를 가리지 않음)
  [[-23.2, -29.2, 0xffe066], [-20.2, -28.4, 0], [-23.4, -25.4, 0xff9ec4], [-19.9, -26.6, 0]].forEach(([x, z, c]) => buildBush(x, z, c || null));
  // 3) 고사리 · 풀
  let ferns = 0, tries = 0;
  while (ferns < 22 && tries < 400) {
    tries++;
    const x = -36 + rnd() * 20.5, z = -34 + rnd() * 12.5;
    if (!isInForest(x, z) || isCliffEdge(x, z, 0.6) || forestPathDist(x, z).d < 0.4 || isBlocked(x, z, 0.4)) continue;
    buildFern(x, z, rnd() * 6);
    ferns++;
  }
  // 4) 전망대: 낮은 울타리 + 꽃
  const wood = makeMat(0xa8794a);
  const fenceY = 3.2;
  [[-36.8, -33.9], [-29.7, -27.4]].forEach(([a, b]) => {
    for (let x = a; x <= b + 0.01; x += 1.0) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.62, 0.14), wood);
      post.position.set(x, fenceY + 0.31, -29.45);
      scene.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(b - a + 0.14, 0.09, 0.08, Math.ceil(b - a), 1, 1), wood);
    rail.position.set((a + b) / 2, fenceY + 0.48, -29.45);
    scene.add(rail);
  });
  [[-34, -32.6], [-33.6, -33.8], [-29.6, -32.8], [-30, -33.9], [-35.2, -31]].forEach(([fx, fz], i) => buildFlower(fx, fz, [0xfff1a8, 0xff9ec4, 0xffffff, 0xb9d8ff, 0xffb27a][i]));
  // 5) 숲 입구 표지판
  buildSignpost(-22.3, -16.4, 0x7a5130);
  buildSignpost(-32.0, -16.4, 0x7a5130);
}

function buildLogSeatMesh() {
  const g = new THREE.Group();
  const bark = makeMat(0x8a5a36), ring = makeMat(0xd9b27c);
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.33, 2.0, 9), bark);
  log.rotation.z = Math.PI / 2; log.position.y = 0.31; log.castShadow = true;
  g.add(log);
  [-1.005, 1.005].forEach((x) => {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.02, 9), ring);
    r.rotation.z = Math.PI / 2; r.position.set(x, 0.31, 0);
    g.add(r);
  });
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 4), bark);
  knot.position.set(0.3, 0.6, 0.12); knot.scale.set(1, 0.5, 1);
  g.add(knot);
  return g;
}

function buildFixedSeats() {
  FIXED_SEATS.forEach((s) => {
    const mesh = s.type === 'log' ? buildLogSeatMesh() : buildFurnitureMesh(s.type);
    mesh.position.set(s.x, groundHeightAt(s.x, s.z), s.z);
    mesh.rotation.y = s.rot;
    scene.add(mesh);
  });
}

function buildPlazaExtras() {
  const px = LANDMARKS.plaza.x, pz = LANDMARKS.plaza.z;
  // 남쪽 연석 앞 꽃밭 (흙 띠 + 꽃)
  const bed = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.1, 0.9), makeMat(0x8a6040));
  bed.position.set(px, 0.05, pz + 6.3);
  scene.add(bed);
  const cols = [0xff7eb3, 0xffe066, 0xffffff, 0xff9f68];
  for (let i = 0; i < 9; i++) {
    const x = px - 4.3 + i * 1.07;
    const g = new THREE.Group();
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.3, 4), makeMat(0x3d9946));
    stem.position.y = 0.25;
    g.add(stem);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      const pt = new THREE.Mesh(new THREE.SphereGeometry(0.11, 5, 3), makeMat(cols[i % 4]));
      pt.scale.set(1, 0.55, 1);
      pt.position.set(Math.cos(a) * 0.13, 0.42, Math.sin(a) * 0.13);
      g.add(pt);
    }
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 3), makeMat(0xffe14d));
    c.position.y = 0.43;
    g.add(c);
    g.position.set(x, 0, pz + 6.3);
    scene.add(g);
  }
  boxColliders.push({ x: px, z: pz + 6.3, hw: 4.8, hd: 0.45 });
}

function buildBeachExtras() {
  // 조수 웅덩이: 바위 테두리 + 얕은 물 + 불가사리
  [[-24.6, 27.9, 0.0], [21.2, 28.0, 1.3]].forEach(([x, z, rot]) => {
    const y = groundHeightAt(x, z);
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.05, 14), makeMat(0x7fd0e6, { transparent: true, opacity: 0.85 }));
    pool.scale.set(1.25, 1, 0.85); pool.position.set(x, y + 0.03, z);
    scene.add(pool);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2 + rot;
      const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + (k % 3) * 0.05, 0), makeMat(k % 2 ? 0x9c9a94 : 0xb3b0a8));
      r.scale.set(1.2, 0.6, 1);
      r.position.set(x + Math.cos(a) * 1.08, y + 0.08, z + Math.sin(a) * 0.76);
      scene.add(r);
    }
    const star = buildStarfishMesh(0xff8a6a);
    star.position.set(x + 0.25, y + 0.07, z - 0.1); star.rotation.y = rot;
    scene.add(star);
    circleColliders.push({ x, z, r: 1.0 });
  });
  // 모래성
  {
    const x = -9.2, z = 27.3, y = groundHeightAt(x, z);
    const sand = makeMat(0xe6c98c), sand2 = makeMat(0xd9b977);
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.7, 0.3, 8), sand);
    base.position.y = 0.15; g.add(base);
    [[-0.32, -0.2], [0.32, -0.2], [0, 0.3]].forEach(([ox, oz]) => {
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.42, 6), sand2);
      t.position.set(ox, 0.5, oz); g.add(t);
      const c = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.22, 6), sand);
      c.position.set(ox, 0.82, oz); g.add(c);
    });
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.02), makeMat(0xff6f6f));
    flag.position.set(0.1, 1.08, 0.3); g.add(flag);
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 3), makeMat(0x8a5a36));
    stick.position.set(0, 1.02, 0.3); g.add(stick);
    g.position.set(x, y, z);
    scene.add(g);
    circleColliders.push({ x, z, r: 0.7 });
  }
  // 모래 위 불가사리 장식
  [[-14.4, 26.4, 0x9fd0ff], [9.8 + 3.6, 27.9, 0xffc46a], [31.2, 25.6, 0xff8a6a]].forEach(([x, z, c], i) => {
    const s = buildStarfishMesh(c);
    s.position.set(x, groundHeightAt(x, z) + 0.03, z); s.rotation.y = i * 1.7;
    scene.add(s);
  });
}

function buildStarfishMesh(color) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 === 0 ? 0.28 : 0.11;
    if (i === 0) shape.moveTo(Math.cos(a) * r, Math.sin(a) * r); else shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(shape, { depth: 0.05, bevelEnabled: false });
  g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, makeMat(color));
  return m;
}

// ---------------------------------------------------------------- 해변 조개 (날마다 자리·종류가 바뀜)
const SHELL_KINDS = {
  pearl: { id: 'shell_pearl', name: '해변 조개', icon: '🦪', price: 45, color: 0xffc6d9 },
  cream: { id: 'shell_pearl', name: '해변 조개', icon: '🦪', price: 45, color: 0xfff0c2 },
  conch: { id: 'shell_conch', name: '소라 껍데기', icon: '🐚', price: 120, color: 0xf3d2b0 },
  coral: { id: 'shell_coral', name: '산호', icon: '🪸', price: 500, color: 0xff6f6f }
};
let shellGroup = null;
function buildShellMesh(kind) {
  const K = SHELL_KINDS[kind];
  if (kind === 'conch') {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 7), makeMat(K.color));
    body.rotation.z = Math.PI / 2; body.position.y = 0.12;
    const lip = new THREE.Mesh(new THREE.SphereGeometry(0.16, 7, 5), makeMat(0xffb6a8));
    lip.position.set(-0.2, 0.12, 0); lip.scale.set(0.6, 1, 1);
    g.add(body, lip);
    return g;
  }
  if (kind === 'coral') {
    const g = new THREE.Group();
    const mat = makeMat(K.color);
    [[0, 0.32, 0, 0], [0.12, 0.26, 0.05, 0.5], [-0.12, 0.24, -0.04, -0.5]].forEach(([x, h, z, r]) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, h, 5), mat);
      b.position.set(x, h / 2, z); b.rotation.z = r;
      g.add(b);
    });
    return g;
  }
  const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), makeMat(K.color));
  m.scale.set(1.2, 0.55, 1.0); m.position.y = 0.14;
  const g = new THREE.Group(); g.add(m);
  return g;
}
function isShellSpotOk(x, z) {
  if (isWater(x, z) || isOnPier(x, z) || Math.abs(x - PIER.x) < 2.4) return false;
  if (FIXED_SEATS.some((s) => dist2D(s.x, s.z, x, z) < 1.6)) return false;
  return !isBlocked(x, z, 0.55);
}
// 그날의 조개 배치. 같은 날이면 누가 계산해도 같은 자리 (온라인 손님도 날짜만으로 똑같이 만듦)
function layoutShells() {
  if (!shellGroup) { shellGroup = new THREE.Group(); scene.add(shellGroup); }
  shellGroup.children.slice().forEach((c) => { shellGroup.remove(c); disposeGeometries(c); });
  state.shells = [];
  const day = state.day;
  const rnd = dayRand(day, 51);
  const lush = typeof isAfterRain === 'function' && isAfterRain(day);
  const n = 5 + Math.floor(rnd() * 2) + (lush ? 4 : 0);
  let tries = 0, coral = false;
  while (state.shells.length < n && tries < 200) {
    tries++;
    const x = -35 + rnd() * 70, z = 25.3 + rnd() * 3.0;
    if (!isShellSpotOk(x, z) || state.shells.some((s) => dist2D(s.x, s.z, x, z) < 2.2)) continue;
    const r = rnd();
    let kind = r < 0.45 ? 'pearl' : r < 0.8 ? 'cream' : r < 0.95 ? 'conch' : 'coral';
    if (lush && !coral && state.shells.length === n - 1) kind = 'coral'; // 비 갠 날엔 산호 하나는 꼭
    if (kind === 'coral') coral = true;
    const mesh = buildShellMesh(kind);
    mesh.position.set(x, groundHeightAt(x, z), z);
    mesh.rotation.y = rnd() * Math.PI * 2;
    shellGroup.add(mesh);
    state.shells.push({ x, z, kind, mesh, collected: false });
  }
  // 오늘 이미 주운 조개 (저장 데이터)
  const d = state.daily;
  if (d && d.shellDay === day && Array.isArray(d.shellTaken)) {
    d.shellTaken.forEach((i) => { const s = state.shells[i]; if (s) { s.collected = true; s.mesh.visible = false; } });
  }
}
function markShellTaken(i) {
  const d = state.daily;
  if (!d) return;
  if (d.shellDay !== state.day) { d.shellDay = state.day; d.shellTaken = []; }
  if (!d.shellTaken.includes(i)) d.shellTaken.push(i);
}
