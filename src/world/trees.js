// ============================================================================
// [나무] 배치 검사 · 벨 수 있는 나무 · 묘목 심기
//
//  - 마을 나무(buildTree)는 정적 배칭에 넣지 않고 이 모듈이 따로 그린다.
//    나무마다 모양(조각 지오메트리)을 월드 좌표로 갖고 있다가, 20유닛 칸 단위·머티리얼별로 합쳐 그림.
//    나무를 베거나 심으면 그 칸만 다시 합친다 → draw call은 정적 배칭과 비슷하게 유지
//  - 상태 저장: state.trees = { base: { [기본 나무 번호]: 's'(그루터기) | 'x'(치움) },
//                              planted: [{ id, x, z, type, day, cut?, st: { fruit, emptiedDay, branchDay } }] }
//  - 심은 나무 단계: 0일 묘목 → 1~2일 어린 나무 → 3~4일 자라는 나무 → 5일부터 다 큰 나무(흔들기·과일·도끼)
// ============================================================================
const TREE_CELL = 20;
const TREE_SPACING = 1.9;
const TREE_HITS_TO_FELL = 3;
const SAPLINGS = {
  sapling_broad: { id: 'sapling_broad', type: 'broad', name: '나무 묘목', icon: '🌳', price: 400, desc: '빈 땅에 심으면 5일 뒤 다 큰 나무가 돼요' },
  sapling_fruit: { id: 'sapling_fruit', type: 'fruit', name: '사과나무 묘목', icon: '🍏', price: 600, desc: '다 자라면 사과가 열려요 (5일)' },
  sapling_cedar: { id: 'sapling_cedar', type: 'cedar', name: '삼나무 묘목', icon: '🌲', price: 400, desc: '겨울엔 꼬마전구가 반짝여요 (5일)' },
  sapling_palm: { id: 'sapling_palm', type: 'palm', name: '야자나무 묘목', icon: '🌴', price: 600, desc: '모래사장에만 심을 수 있어요. 코코넛이 열려요 (5일)' }
};
const SAPLING_OF_TYPE = { broad: 'sapling_broad', fruit: 'sapling_fruit', cedar: 'sapling_cedar', palm: 'sapling_palm' };
const TF = { group: null, cells: new Map(), dirty: new Set(), planted: [], pending: [], ready: false };

function treesState() {
  if (!state.trees || typeof state.trees !== 'object') state.trees = { base: {}, planted: [] };
  if (!state.trees.base || typeof state.trees.base !== 'object') state.trees.base = {};
  if (!Array.isArray(state.trees.planted)) state.trees.planted = [];
  return state.trees;
}

// ---------------------------------------------------------------- 자리 검사
// 비탈길(계단)·절벽 가장자리·물가·길·건물·문 앞·광장·다른 나무와 겹치면 문제를 돌려줌 (괜찮으면 null)
const TREE_DOORS = () => [LANDMARKS.house1P, LANDMARKS.house2P, LANDMARKS.shop, LANDMARKS.museum].map((L) => [L.doorX, L.doorZ]);
function treeSpotProblem(x, z, type, ignore) {
  const palm = type === 'palm';
  if (x < -36.4 || x > 36.4 || z < -34.4) return '섬 가장자리라서 안 돼요';
  if (palm) {
    if (z < 25.4 || z > 28.2) return '야자나무는 모래사장에만 심을 수 있어요';
  } else if (z > 23.4) return '모래사장엔 야자나무만 자라요';
  if (isOnPier(x, z) || isOnBridge(x, z)) return '여기엔 심을 수 없어요';
  for (const [ox, oz] of [[0, 0], [1.1, 0], [-1.1, 0], [0, 1.1], [0, -1.1]]) if (isWater(x + ox, z + oz)) return '물가에 너무 가까워요';
  for (const r of RAMPS) if (x > r.x0 - 1.4 && x < r.x1 + 1.4 && z > r.z0 - 1.4 && z < r.z1 + 1.4) return '비탈길(계단) 근처엔 심을 수 없어요';
  if (isCliffEdge(x, z, 1.1)) return '언덕 가장자리라서 안 돼요';
  for (const r of PATH_RECTS) if (Math.abs(x - r.x) < r.hw + 0.8 && Math.abs(z - r.z) < r.hd + 0.8) return '길 위엔 심을 수 없어요';
  if (typeof isInForest === 'function' && isInForest(x, z) && forestPathDist(x, z).d < 0.95) return '숲길 위엔 심을 수 없어요';
  for (const b of boxColliders) if (Math.abs(x - b.x) < b.hw + 0.9 && Math.abs(z - b.z) < b.hd + 0.9) return '건물에 너무 가까워요';
  for (const [dx, dz] of TREE_DOORS()) if (dist2D(x, z, dx, dz) < 2.8) return '문 앞은 비워 둬야 해요';
  const px = LANDMARKS.plaza.x, pz = LANDMARKS.plaza.z;
  if (Math.abs(x - px) < 7 && Math.abs(z - pz) < 6.4) return '광장엔 심을 수 없어요';
  if (typeof FIXED_SEATS !== 'undefined' && FIXED_SEATS.some((s) => dist2D(s.x, s.z, x, z) < 1.8)) return '의자 앞은 비워 둬야 해요';
  for (const c of circleColliders) {
    if (c.off || c.tree) continue;
    if (dist2D(x, z, c.x, c.z) < c.r + 0.75) return '다른 물건과 너무 가까워요';
  }
  for (const t of allTreeRecords()) {
    if (t === ignore || treeStage(t) === 'none') continue;
    if (dist2D(x, z, t.x, t.z) < TREE_SPACING) return '다른 나무와 너무 가까워요';
  }
  if (state.placedFurniture && state.placedFurniture.some((f) => dist2D(f.x, f.z, x, z) < 1.4)) return '가구가 있어서 안 돼요';
  if (state.plots) {
    for (const pl of state.plots.values()) if (dist2D(pl.gx * TILE_SIZE, pl.gz * TILE_SIZE, x, z) < 1.9) return '밭 옆엔 심을 수 없어요';
  }
  return null;
}
// 처음 정해 둔 자리가 막혀 있으면 가까운 빈 곳으로 옮김 (못 찾으면 null)
function findTreeSpot(x, z, type) {
  if (!treeSpotProblem(x, z, type)) return [x, z];
  for (let r = 0.5; r <= 4; r += 0.5) {
    const n = Math.max(8, Math.round(r * 6));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r;
      const nx = +(x + Math.cos(a) * r).toFixed(2), nz = +(z + Math.sin(a) * r).toFixed(2);
      if (!treeSpotProblem(nx, nz, type)) return [nx, nz];
    }
  }
  return null;
}

// ---------------------------------------------------------------- 기록
// 나무 자리 높이 (groundHeightAt은 실내에 있을 때 0을 주므로 지형으로 직접 계산)
function treeGroundY(x, z) {
  return z >= 24.5 ? -0.32 * Math.min(1, (z - 24.5) / 2.2) : terrainHeight(x, z);
}
function makeTreeRecord(x, z, type) {
  const r = sceneryRandom(50001 + Math.abs(Math.round(x * 499 + z * 173)));
  const angle = r() * Math.PI * 2, scale = 0.94 + r() * 0.17;
  const lit = type === 'cedar' && (x > -32 || r() < 0.5);
  const rec = { x, z, y: treeGroundY(x, z), type, angle, scale, lit, parts: null, partsStage: '', lights: [], hits: 0 };
  rec.collider = { x, z, r: 0.62, tree: true };
  circleColliders.push(rec.collider);
  return rec;
}
// 기본 나무 (populateNature 등). 막힌 자리면 옮기고, 둘 곳이 없으면 심지 않음
function treeFieldAddBase(x, z, type) {
  const spot = findTreeSpot(x, z, type);
  if (!spot) return null;
  const rec = makeTreeRecord(spot[0], spot[1], type);
  rec.base = true; rec.idx = TREE_LIST.length; rec.key = 'b' + rec.idx;
  TREE_LIST.push(rec);
  treeRecordChanged(rec);
  return rec;
}
function allTreeRecords() { return TREE_LIST.concat(TF.planted); }

function treeStage(rec) {
  if (rec.base) {
    const s = treesState().base[rec.idx];
    return s === 'x' ? 'none' : s === 's' ? 'stump' : 'grown';
  }
  const p = rec.p;
  if (p.cut) return 'stump';
  const age = state.day - p.day;
  return age <= 0 ? 'sapling' : age <= 2 ? 'young' : age <= 4 ? 'teen' : 'grown';
}
function isTreeGrown(rec) { return treeStage(rec) === 'grown'; }
// 흔들기·과일 상태 (기본 나무는 state.daily.trees, 심은 나무는 자기 기록에)
function treeDailyState(rec) {
  if (!rec.base) return rec.p.st || (rec.p.st = { fruit: 0, emptiedDay: rec.p.day + 3, branchDay: -1 });
  const d = state.daily;
  if (!d || !d.trees) return { fruit: 0, emptiedDay: -99, branchDay: -1 };
  return d.trees[rec.idx] || (d.trees[rec.idx] = { fruit: 3, emptiedDay: -99, branchDay: -1 });
}
function treeAliveAt(x, z) {
  return allTreeRecords().some((t) => isTreeGrown(t) && dist2D(t.x, t.z, x, z) < 0.3);
}

// ---------------------------------------------------------------- 모양
function treeStageGroup(rec, stage) {
  const g = new THREE.Group();
  if (stage === 'grown' || stage === 'teen' || stage === 'young') {
    const t = sculptTree(rec.type);
    const k = stage === 'grown' ? 1 : stage === 'teen' ? 0.66 : 0.4;
    t.scale.setScalar(rec.scale * k);
    t.rotation.y = rec.angle;
    g.add(t);
  } else if (stage === 'stump') {
    const palm = rec.type === 'palm';
    const r = (rec.type === 'cedar' ? 0.4 : palm ? 0.33 : 0.49) * rec.scale;
    const bark = palm ? surface('bark', 0xffdeb3) : forestSurface('bark', 0xf1dbbc, 'sun-bark', 0xfff2d7);
    sceneryMesh(g, new THREE.CylinderGeometry(r * 0.86, r, 0.42, 12, 1), bark, 0, 0.21, 0);
    sceneryMesh(g, new THREE.CylinderGeometry(r * 0.8, r * 0.8, 0.03, 14), makeMat(0xe9cb9b), 0, 0.42, 0);
    const ring = sceneryMesh(g, new THREE.TorusGeometry(r * 0.45, 0.022, 4, 18), makeMat(0xc79a63), 0, 0.44, 0);
    ring.rotation.x = -Math.PI / 2;
    for (let i = 0; i < 3; i++) {
      const a = rec.angle + i * 2.09;
      const root = sceneryMesh(g, new THREE.SphereGeometry(1, 8, 5), bark, Math.sin(a) * r * 0.7, 0.1, Math.cos(a) * r * 0.7);
      root.scale.set(r * 0.5, 0.22, r * 1.2); root.rotation.y = a;
    }
  } else if (stage === 'sapling') {
    sceneryMesh(g, new THREE.SphereGeometry(0.34, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(0x8d6b45), 0, 0, 0).scale.y = 0.28;
    if (rec.type === 'palm') {
      for (let i = 0; i < 4; i++) {
        const leaf = sceneryMesh(g, new THREE.SphereGeometry(0.2, 8, 4), makeMat(i % 2 ? 0x8fbf6c : 0xa9cc79), 0, 0.34, 0);
        leaf.scale.set(0.35, 0.12, 1.3); leaf.rotation.y = i * 1.57 + rec.angle; leaf.position.x = Math.sin(i * 1.57 + rec.angle) * 0.18; leaf.position.z = Math.cos(i * 1.57 + rec.angle) * 0.18;
      }
      sceneryMesh(g, new THREE.CylinderGeometry(0.035, 0.05, 0.34, 6), makeMat(0x9c7449), 0, 0.17, 0);
    } else if (rec.type === 'cedar') {
      sceneryMesh(g, new THREE.CylinderGeometry(0.03, 0.045, 0.2, 6), makeMat(0x7a5232), 0, 0.1, 0);
      sceneryMesh(g, new THREE.ConeGeometry(0.24, 0.36, 8), makeMat(0x5f9270), 0, 0.33, 0);
      sceneryMesh(g, new THREE.ConeGeometry(0.17, 0.28, 8), makeMat(0x74a77e), 0, 0.52, 0);
    } else {
      sceneryMesh(g, new THREE.CylinderGeometry(0.03, 0.045, 0.5, 6), makeMat(0x7f5633), 0, 0.25, 0);
      [[0, 0.56, 0, 0.17], [-0.12, 0.47, 0.05, 0.12], [0.12, 0.49, -0.03, 0.12]].forEach(([x, y, z, r]) => {
        sceneryMesh(g, new THREE.SphereGeometry(r, 10, 7), makeMat(rec.type === 'fruit' ? 0x86c45f : 0x79ba58), x, y, z).scale.y = 0.85;
      });
    }
  }
  g.position.set(rec.x, rec.y, rec.z);
  return g;
}

// 한 나무의 현재 모양을 월드 좌표 조각(머티리얼별 배열)로 만들어 둠
function treePartsFor(rec) {
  const stage = treeStage(rec);
  if (rec.partsStage === stage && rec.parts) return rec.parts;
  rec.partsStage = stage;
  rec.parts = [];
  rec.lights = [];
  if (stage === 'none') return rec.parts;
  const g = treeStageGroup(rec, stage);
  g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrixWorld);
    rec.parts.push({
      mat: o.material,
      pos: geo.attributes.position.array.slice(),
      norm: geo.attributes.normal ? geo.attributes.normal.array.slice() : null,
      uv: geo.attributes.uv ? geo.attributes.uv.array.slice() : null
    });
    geo.dispose();
    o.geometry.dispose();
  });
  if (stage === 'grown' && rec.lit) addFairyLights(rec.x, rec.y, rec.z, rec.scale, rec.angle, rec.lights);
  return rec.parts;
}

// ---------------------------------------------------------------- 칸 단위로 합쳐 그리기
function treeCellKey(x, z) { return Math.floor((x + 60) / TREE_CELL) + ',' + Math.floor((z + 60) / TREE_CELL); }
function treeRecordChanged(rec) {
  const st = treeStage(rec);
  if (!rec.parts || rec.partsStage !== st) TF.dirty.add(treeCellKey(rec.x, rec.z)); // 모양이 바뀐 나무의 칸만 다시 그림
  const c = rec.collider;
  c.r = st === 'grown' ? 0.62 : st === 'teen' ? 0.5 : st === 'young' ? 0.36 : st === 'stump' ? 0.45 : 0;
  c.off = st === 'none' || st === 'sapling';
}
function rebuildTreeCell(key) {
  let meshes = TF.cells.get(key);
  if (!meshes) { meshes = new Map(); TF.cells.set(key, meshes); }
  const buckets = new Map();
  allTreeRecords().forEach((rec) => {
    if (treeCellKey(rec.x, rec.z) !== key) return;
    treePartsFor(rec).forEach((pt) => {
      let b = buckets.get(pt.mat);
      if (!b) { b = []; buckets.set(pt.mat, b); }
      b.push(pt);
    });
  });
  // 없어진 머티리얼 메시 정리
  meshes.forEach((m, mat) => {
    if (!buckets.has(mat)) { TF.group.remove(m); m.geometry.dispose(); meshes.delete(mat); }
  });
  buckets.forEach((parts, mat) => {
    let n = 0, hasUv = false;
    parts.forEach((pt) => { n += pt.pos.length; if (pt.uv) hasUv = true; });
    const pos = new Float32Array(n), norm = new Float32Array(n), uv = hasUv ? new Float32Array((n / 3) * 2) : null;
    let o = 0, ou = 0;
    parts.forEach((pt) => {
      pos.set(pt.pos, o);
      if (pt.norm) norm.set(pt.norm, o); else for (let i = 1; i < pt.pos.length; i += 3) norm[o + i] = 1;
      if (uv) { if (pt.uv) uv.set(pt.uv, ou); ou += (pt.pos.length / 3) * 2; }
      o += pt.pos.length;
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.computeBoundingSphere();
    let m = meshes.get(mat);
    if (m) { m.geometry.dispose(); m.geometry = geo; }
    else {
      m = new THREE.Mesh(geo, mat);
      m.castShadow = true; m.receiveShadow = true; m.matrixAutoUpdate = false;
      TF.group.add(m);
      meshes.set(mat, m);
    }
  });
}
// 바뀐 칸만 다시 그림 (매 프레임 불러도 바뀐 게 없으면 바로 끝남)
function treeFieldFlush() {
  if (!TF.group || !TF.dirty.size) return;
  TF.dirty.forEach((k) => rebuildTreeCell(k));
  TF.dirty.clear();
  if (typeof makeGarlands === 'function') makeGarlands();
}
function treeFieldLights() {
  const out = [];
  allTreeRecords().forEach((r) => { if (r.partsStage === 'grown' && r.lights.length) out.push(...r.lights); });
  return out;
}
// 월드를 다 만든 뒤 한 번
function treeFieldInit() {
  if (TF.group) return;
  TF.group = new THREE.Group();
  TF.group.name = 'treeField';
  scene.add(TF.group);
  TF.pending.splice(0).forEach(([x, z, type]) => treeFieldAddBase(x, z, type));
  TF.ready = true;
  treeFieldSync();
}

// 저장 데이터·온라인 동기화로 state.trees가 바뀌었을 때 전체를 다시 맞춤
function treeFieldSync() {
  const T = treesState();
  // 심은 나무: 기록을 새로 만들되, 같은 id는 재사용
  const old = new Map(TF.planted.map((r) => [r.p.id, r]));
  const next = [];
  T.planted.forEach((p) => {
    if (!p || typeof p.x !== 'number' || !SAPLING_OF_TYPE[p.type]) return;
    let rec = old.get(p.id);
    if (rec && rec.x === p.x && rec.z === p.z) { old.delete(p.id); rec.p = p; }
    else rec = Object.assign(makeTreeRecord(p.x, p.z, p.type), { p, key: 'p' + p.id });
    next.push(rec);
  });
  old.forEach((rec) => { // 없어진 심은 나무: 충돌 영역도 지움
    const ci = circleColliders.indexOf(rec.collider);
    if (ci >= 0) circleColliders.splice(ci, 1);
    TF.dirty.add(treeCellKey(rec.x, rec.z));
  });
  TF.planted = next;
  allTreeRecords().forEach(treeRecordChanged);
  if (typeof rebuildDailyVisuals === 'function' && state.daily) rebuildDailyVisuals();
}

// ---------------------------------------------------------------- 도끼
function axeTarget(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop) return null;
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  let best = null, bd = 2.0;
  allTreeRecords().forEach((t) => {
    const st = treeStage(t);
    if (st === 'none') return;
    if (Math.abs(t.y - groundHeightAt(p.x, p.z)) > 0.5) return;
    const dx = t.x - p.x, dz = t.z - p.z, dd = Math.hypot(dx, dz);
    if (dd > bd) return;
    if (dd > 0.9 && (dx * fx + dz * fz) / dd < 0.35) return; // 바라보는 쪽만
    bd = dd; best = t;
  });
  if (!best) return null;
  const st = treeStage(best);
  const label = st === 'stump' ? '그루터기 치우기' : st === 'grown' ? `나무 베기 (${TREE_HITS_TO_FELL - best.hits}번 더)` : '어린 나무 뽑기 (묘목으로 돌아와요)';
  return { t: best, stage: st, label };
}
function treeDrop(rec, item, n) {
  for (let k = 0; k < n; k++) {
    const spot = findDropSpot(rec.x, rec.z, Math.random, 1.0, 1.8);
    if (spot) spawnDroppedItem('harvest', item.id, spot[0], spot[1], item);
  }
}
function chopTree(p, target) {
  const rec = target.t, T = treesState();
  p.swingTimer = 0.3;
  bondTogether(p);
  if (target.stage === 'stump') {
    if (rec.base) T.base[rec.idx] = 'x';
    else T.planted = T.planted.filter((x) => x !== rec.p);
    SFX.rock();
    spawnBurst(rec.x, rec.y + 0.4, rec.z, 0xc79a63, 10);
    treeDrop(rec, RES.wood, 1);
    showToast('🪵 그루터기를 치웠어요. 이제 묘목을 심을 수 있어요');
    treeFieldSync(); saveGame();
    return;
  }
  if (target.stage !== 'grown') {
    T.planted = T.planted.filter((x) => x !== rec.p);
    const S = SAPLINGS[SAPLING_OF_TYPE[rec.type]];
    addHarvestItem(S.id, S.name, S.icon, Math.round(S.price / 2));
    SFX.pluck();
    spawnBurst(rec.x, rec.y + 0.3, rec.z, 0x7cd44a, 8);
    showToast(`${S.icon} ${S.name}을(를) 뽑아서 주머니에 넣었어요`);
    treeFieldSync(); renderSubBar(); saveGame();
    return;
  }
  rec.hits += 1;
  SFX.till();
  spawnBurst(rec.x, rec.y + 1.0, rec.z, 0xd9b27c, 7);
  spawnBurst(rec.x, rec.y + 2.6, rec.z, rec.type === 'cedar' ? 0x2f7d47 : 0x57b958, 6);
  if (rec.hits < TREE_HITS_TO_FELL) {
    treeDrop(rec, RES.wood, 1);
    showToast(`🪓 쿵! (${TREE_HITS_TO_FELL - rec.hits}번 더 찍으면 쓰러져요)`);
    saveGame();
    return;
  }
  // 쓰러짐: 남은 열매도 떨어짐 → 그루터기
  rec.hits = 0;
  const st = treeDailyState(rec);
  if ((rec.type === 'fruit' || rec.type === 'palm') && st.fruit > 0) {
    treeDrop(rec, rec.type === 'palm' ? RES.coconut : RES.apple, st.fruit);
    st.fruit = 0; st.emptiedDay = state.day;
  }
  treeDrop(rec, RES.wood, 2);
  if (rec.base) T.base[rec.idx] = 's'; else rec.p.cut = 1;
  SFX.harvest();
  spawnBurst(rec.x, rec.y + 1.6, rec.z, rec.type === 'cedar' ? 0x2f7d47 : 0x57b958, 16);
  showToast('🌳 나무가 쓰러졌어요! 그루터기는 도끼로 한 번 더 찍으면 치워져요');
  treeFieldSync(); saveGame();
}

// ---------------------------------------------------------------- 묘목 심기
function saplingSpot(p) {
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const tx = p.x + fx * 1.65, tz = p.z + fz * 1.65;
  return [+(Math.round(tx * 2) / 2).toFixed(2), +(Math.round(tz * 2) / 2).toFixed(2)];
}
function saplingPrompt(p) {
  const S = SAPLINGS[state.selectedSapling];
  if (!S) return '';
  const [x, z] = saplingSpot(p);
  const why = treeSpotProblem(x, z, S.type);
  return why ? `${S.icon} ${why}` : `${S.name} 심기`;
}
function plantSapling(p) {
  const S = SAPLINGS[state.selectedSapling];
  const it = S && state.inventory.harvest[S.id];
  if (!it || it.count <= 0) { showToast('묘목이 없어요. 상점에서 사 오세요!'); selectTool('none'); return; }
  const [x, z] = saplingSpot(p);
  for (const q of players) if (q.visible && dist2D(q.x, q.z, x, z) < 0.9) { showToast('누가 서 있는 자리예요'); return; }
  const why = treeSpotProblem(x, z, S.type);
  if (why) { showToast(`${S.icon} ${why}`); return; }
  it.count -= 1;
  const T = treesState();
  statInc('plant');
  T.planted.push({ id: Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36), x, z, type: S.type, day: state.day, by: seatOf(p) });
  p.swingTimer = 0.28; SFX.plant();
  bondTogether(p);
  spawnBurst(x, treeGroundY(x, z) + 0.25, z, 0x7cd44a, 9);
  showToast(`${S.icon} ${S.name}을(를) 심었어요! 5일 뒤면 다 자라요`);
  treeFieldSync();
  if (it.count <= 0) selectTool('none');
  renderSubBar(); saveGame();
}

// 하루가 지나면 심은 나무가 자람
function treeFieldNewDay() {
  if (!TF.ready) return;
  TF.planted.forEach(treeRecordChanged);
}
