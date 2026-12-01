// ============================================================================
// [하루 일과] 과일나무 흔들기 · 나뭇가지 · 자원 바위 · 잡초 · 꽃 번식
//  - 과일: 흔들면 떨어짐, 비운 뒤 2일 지나면 다시 열림
//  - 나뭇가지: 활엽수를 흔들면 나무마다 하루 1개
//  - 바위: 괭이로 하루 6번 (돌·점토·철광석), 그날 하나는 '벨 바위'
//  - 잡초: 매일 새로 돋아남(최대 22), 손으로 뽑기
//  - 꽃: 매일 기존 꽃 근처로 번짐(최대 24), 꺾을 수 있음
// ============================================================================
const RES = {
  apple: { id: 'res_apple', name: '사과', icon: '🍎', price: 100, color: 0xe8443a },
  coconut: { id: 'res_coconut', name: '코코넛', icon: '🥥', price: 250, color: 0x7a4b2a },
  branch: { id: 'res_branch', name: '나뭇가지', icon: '🪵', price: 5, color: 0x8a5a33 },
  wood: { id: 'res_wood', name: '목재', icon: '🪵', price: 60, color: 0xb07a45 },
  star: { id: 'res_star', name: '별의 조각', icon: '⭐', price: 500, color: 0xffd84a },
  glowshell: { id: 'res_glowshell', name: '야광 조개', icon: '🐚', price: 400, color: 0x8ff3ff },
  firefly: { id: 'res_firefly', name: '반딧불이', icon: '✨', price: 300, color: 0xfff27a },
  stone: { id: 'res_stone', name: '돌', icon: '🪨', price: 75, color: 0xa4a8ad },
  clay: { id: 'res_clay', name: '점토', icon: '🧱', price: 100, color: 0xc4774c },
  iron: { id: 'res_iron', name: '철광석', icon: '🔩', price: 375, color: 0x6f7b86 },
  weed: { id: 'res_weed', name: '잡초', icon: '🌿', price: 10, color: 0x5aa83c },
  flower: { id: 'res_flower', name: '꽃', icon: '🌸', price: 40, color: 0xff9ec4 },
  mush: { id: 'res_mush', name: '숲 버섯', icon: '🍄', price: 180, color: 0xb5713c },
  mushRed: { id: 'res_mush_red', name: '빨간 버섯', icon: '🍄', price: 600, color: 0xe0483a }
};
const ROCK_HITS_PER_DAY = 6;
const RES_ROCKS = [{ x: -31, z: -3 }, { x: 31.5, z: -12.5 }, { x: -21.2, z: -24.8 }]; // 셋째는 숲속 (짧은 길에서 닿음)
const FLOWER_SEEDS_SPOTS = [];   // populateNature/scatter가 심은 꽃 위치 (번식 출발점)
const FLOWER_COLORS = [0xff9ec4, 0xfff1a8, 0xffffff, 0xb9d8ff, 0xffb27a, 0xff6f6f];
let dailyGroup = null;
const rockMeshes = [];

function dayRand(day, salt) {
  let seed = ((day * 92821 + salt * 7919) % 2147483646) + 1;
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

function initDailyResources() {
  // 바위 (괭이로 두드리면 살짝 튐)
  RES_ROCKS.forEach((r, i) => {
    // 동물의숲 바위: 둥글넓적한 돌
    // 각진 바위 (world/cliffs.js의 rockGeometry: 노이즈로 찌그러뜨린 면, 위는 밝고 아래는 어둡게)
    if (!ROCK_MAT) ROCK_MAT = applyCurveShader(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    const m = new THREE.Mesh(rockGeometry(0.85, 31 + i * 17), ROCK_MAT);
    m.position.y = -0.15;
    m.castShadow = true; m.receiveShadow = true;
    const g = new THREE.Group();
    g.add(m);
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.06, 0.06), makeMat(0x6c7075));
    crack.position.set(0.1, 0.42, 0.62); crack.rotation.z = 0.5;
    g.add(crack);
    g.position.set(r.x, groundHeightAt(r.x, r.z) + 0.55, r.z);
    scene.add(g);
    rockMeshes.push({ g, bounce: 0 });
    circleColliders.push({ x: r.x, z: r.z, r: 0.95 });
  });
  const fresh = !state.daily || !Array.isArray(state.daily.trees);
  if (!fresh) ensureDailyShape();
  if (fresh) {
    state.daily = {
      day: state.day,
      trees: TREE_LIST.map(() => ({ fruit: 3, emptiedDay: -99, branchDay: -1 })),
      rocks: RES_ROCKS.map(() => 0),
      moneyRock: Math.floor(dayRand(state.day, 3)() * RES_ROCKS.length),
      weeds: [], flowers: [], mush: []
    };
    growWeeds(10, state.day);
  } else if (state.daily.day !== state.day) {
    dailyNewDay();
    return;
  }
  rebuildDailyVisuals();
}

// 나무 수가 바뀐 예전 저장 데이터도 깨지지 않게 모양을 맞춤
function ensureDailyShape() {
  const d = state.daily;
  if (!d) return;
  if (!Array.isArray(d.trees)) d.trees = [];
  while (d.trees.length < TREE_LIST.length) d.trees.push({ fruit: 3, emptiedDay: -99, branchDay: -1 });
  if (d.trees.length > TREE_LIST.length) d.trees.length = TREE_LIST.length;
  if (!Array.isArray(d.rocks)) d.rocks = RES_ROCKS.map(() => 0);
  if (!Array.isArray(d.weeds)) d.weeds = [];
  if (!Array.isArray(d.flowers)) d.flowers = [];
  if (!Array.isArray(d.mush)) d.mush = [];
  if (!Array.isArray(d.stars)) d.stars = [];
  if (!Array.isArray(d.glow)) d.glow = [];
  if (!Array.isArray(d.flies)) d.flies = [];
  if (typeof d.wishes !== 'number') d.wishes = 0;
}

// 비 갠 날: 숲 나무 밑에 버섯
function sproutMushrooms(day) {
  const d = state.daily, rnd = dayRand(day, 71);
  d.mush = [];
  const forest = allTreeRecords().filter((t) => isTreeGrown(t) && isInForest(t.x, t.z)); // 베어 낸 나무 밑엔 안 남
  if (!forest.length) return;
  let tries = 0;
  const n = 4 + Math.floor(rnd() * 3);
  while (d.mush.length < n && tries < 120) {
    tries++;
    const t = forest[Math.floor(rnd() * forest.length)];
    const a = rnd() * Math.PI * 2, r = 0.95 + rnd() * 0.5;
    const x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r;
    if (!isInForest(x, z) || x < -36.3 || z < -34.3 || isCliffEdge(x, z, 0.5) || isBlocked(x, z, 0.55)) continue;
    if (d.mush.some((m) => dist2D(m.x, m.z, x, z) < 2.5)) continue;
    d.mush.push({ x: +x.toFixed(2), z: +z.toFixed(2), red: rnd() < 0.2 ? 1 : 0 });
  }
}

function dailyNewDay() {
  const d = state.daily;
  if (!d) return;
  ensureDailyShape();
  const days = Math.max(1, state.day - d.day);
  d.day = state.day;
  d.trees.forEach((t, i) => {
    if (t.fruit === 0 && state.day - t.emptiedDay >= 2) t.fruit = 3;
  });
  // 심은 나무: 다 자란 뒤부터 열매가 열림 (심을 때 emptiedDay = 심은 날 + 3 → 5일째 첫 열매)
  treesState().planted.forEach((p) => {
    const t = p.st || (p.st = { fruit: 0, emptiedDay: p.day + 3, branchDay: -1 });
    if (!p.cut && t.fruit === 0 && state.day - t.emptiedDay >= 2) t.fruit = 3;
  });
  d.rocks = RES_ROCKS.map(() => 0);
  d.moneyRock = Math.floor(dayRand(state.day, 3)() * RES_ROCKS.length);
  growWeeds(Math.min(8, 4 * days), state.day);
  const fresh = typeof isAfterRain === 'function' && isAfterRain(state.day);
  spreadFlowers(Math.min(6, 3 * days) + (fresh ? 5 : 0), state.day);
  if (fresh) sproutMushrooms(state.day); else d.mush = [];
  nightNewDay(d); // 별의 조각 · 야광 조개 · 반딧불이 (world/night.js)
  rebuildDailyVisuals();
  saveGame();
}

function growWeeds(n, day) {
  const d = state.daily, rnd = dayRand(day, 11);
  let tries = 0;
  while (n > 0 && d.weeds.length < 22 && tries < 300) {
    tries++;
    const x = -35 + rnd() * 70, z = -33 + rnd() * 55;
    if (!isClearForDecor(x, z, 0.7)) continue;
    if (d.weeds.some((w) => dist2D(w.x, w.z, x, z) < 1.4) || state.plots.get(`${Math.round(x / 2)},${Math.round(z / 2)}`)) continue;
    if (rampAt(x, z)) continue;
    d.weeds.push({ x: +x.toFixed(2), z: +z.toFixed(2), v: Math.floor(rnd() * 3) });
    n--;
  }
}

function spreadFlowers(n, day) {
  return; // 들꽃은 이제 꽃 시스템의 꽃 (systems/flowers.js) — 같은 꽃끼리 붙어 있으면 교배로 늘어남
  const d = state.daily, rnd = dayRand(day, 23);
  const sources = FLOWER_SEEDS_SPOTS.concat(d.flowers);
  let tries = 0;
  while (n > 0 && d.flowers.length < 30 && sources.length && tries < 200) {
    tries++;
    const src = sources[Math.floor(rnd() * sources.length)];
    const a = rnd() * Math.PI * 2, r = 0.7 + rnd() * 0.8;
    const x = src.x + Math.cos(a) * r, z = src.z + Math.sin(a) * r;
    if (!isClearForDecor(x, z, 0.4) || rampAt(x, z)) continue;
    if (d.flowers.some((f) => dist2D(f.x, f.z, x, z) < 0.7)) continue;
    d.flowers.push({ x: +x.toFixed(2), z: +z.toFixed(2), c: src.c !== undefined ? src.c : FLOWER_COLORS[Math.floor(rnd() * FLOWER_COLORS.length)] });
    n--;
  }
}

// 과일·잡초·번진 꽃은 하나의 그룹에 넣고 정점 색상 메시로 합쳐 그린다 (바뀔 때만 다시 만듦)
function rebuildDailyVisuals() {
  if (dailyGroup) { scene.remove(dailyGroup); disposeGeometries(dailyGroup); }
  const g = new THREE.Group();
  const d = state.daily;
  ensureDailyShape();
  const add = (geo, color, x, y, z, sx, sy, sz) => {
    const m = new THREE.Mesh(geo, makeMat(color));
    m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz);
    m.castShadow = true; g.add(m);
  };
  const appleOff = [[-1.15, 2.45, 0.95], [1.25, 2.55, 0.8], [0.2, 2.2, -1.5]];
  const cocoOff = [[-0.2, 3.25, 0.2], [0.22, 3.22, 0.1], [0.04, 3.2, -0.26]];
  allTreeRecords().forEach((t) => {
    if (!isTreeGrown(t)) return;
    const st = treeDailyState(t);
    if (!st || !st.fruit) return;
    if (t.type === 'fruit') appleOff.slice(0, st.fruit).forEach(([ox, oy, oz]) => add(new THREE.SphereGeometry(0.24), RES.apple.color, t.x + ox, t.y + oy, t.z + oz));
    if (t.type === 'palm') cocoOff.slice(0, st.fruit).forEach(([ox, oy, oz]) => add(new THREE.SphereGeometry(0.17), RES.coconut.color, t.x + ox, t.y + oy, t.z + oz));
  });
  const weedCols = [0x4f9b3a, 0x5fae45, 0x3f8a33];
  d.weeds.forEach((w) => {
    const y = groundHeightAt(w.x, w.z);
    for (let k = 0; k < 3; k++) {
      const a = k * 2.1 + w.v;
      const m = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.42, 4), makeMat(weedCols[(k + w.v) % 3]));
      m.position.set(w.x + Math.cos(a) * 0.13, y + 0.19, w.z + Math.sin(a) * 0.13);
      m.rotation.set(Math.sin(a) * 0.35, 0, Math.cos(a) * 0.35);
      g.add(m);
    }
  });
  d.flowers.forEach((f) => {
    const y = groundHeightAt(f.x, f.z);
    add(new THREE.CylinderGeometry(0.035, 0.035, 0.34, 4), 0x3d9946, f.x, y + 0.17, f.z);
    for (let k = 0; k < 4; k++) {
      const a = k * Math.PI / 2;
      add(new THREE.SphereGeometry(0.11), f.c, f.x + Math.cos(a) * 0.13, y + 0.36, f.z + Math.sin(a) * 0.13, 1, 0.55, 1);
    }
    add(new THREE.SphereGeometry(0.09), 0xffe14d, f.x, y + 0.37, f.z);
  });
  (d.mush || []).forEach((m) => {
    const y = groundHeightAt(m.x, m.z);
    add(new THREE.CylinderGeometry(0.07, 0.09, 0.22, 6), 0xf3e6cf, m.x, y + 0.11, m.z);
    add(new THREE.SphereGeometry(0.2, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), m.red ? RES.mushRed.color : RES.mush.color, m.x, y + 0.2, m.z, 1, 0.8, 1);
    if (m.red) [[0.08, 0.05], [-0.07, 0.08], [0.02, -0.1]].forEach(([ox, oz]) => add(new THREE.SphereGeometry(0.035, 4, 3), 0xffffff, m.x + ox, y + 0.33, m.z + oz));
  });
  batchGroupLocal(g, new Set());
  dailyGroup = g;
  scene.add(g);
  rebuildNightCollectibles(); // 빛나는 별의 조각·야광 조개는 따로 (world/night.js)
}

// 플레이어 근처에서 할 수 있는 하루 일과 찾기
function getDailyTarget(p) {
  const d = state.daily;
  if (!d || state.insideHouse || state.insideMuseum || state.insideShop) return null;
  { const nt = nightTarget(p); if (nt) return nt; } // 별의 조각 · 야광 조개 · 반딧불이
  // 잡초 · 꽃 (손으로)
  let best = null, bd = 1.25;
  d.weeds.forEach((w, i) => { const dd = dist2D(p.x, p.z, w.x, w.z); if (dd < bd) { bd = dd; best = { kind: 'weed', i, label: '잡초 뽑기' }; } });
  if (best) return best;
  bd = 1.0;
  d.flowers.forEach((f, i) => { const dd = dist2D(p.x, p.z, f.x, f.z); if (dd < bd) { bd = dd; best = { kind: 'flower', i, label: '꽃 꺾기' }; } });
  if (best) return best;
  bd = 1.1;
  (d.mush || []).forEach((m, i) => { const dd = dist2D(p.x, p.z, m.x, m.z); if (dd < bd) { bd = dd; best = { kind: 'mush', i, label: m.red ? '빨간 버섯 따기' : '버섯 따기' }; } });
  if (best) return best;
  // 바위 (괭이)
  for (let i = 0; i < RES_ROCKS.length; i++) {
    const r = RES_ROCKS[i];
    if (dist2D(p.x, p.z, r.x, r.z) < 2.1) {
      const left = ROCK_HITS_PER_DAY - d.rocks[i];
      if (state.tool !== 'hoe') return { kind: 'rockhint', i, label: '괭이를 들면 바위를 두드릴 수 있어요' };
      return left > 0 ? { kind: 'rock', i, label: `바위 두드리기 (오늘 ${left}번 남음)` } : { kind: 'rockdone', i, label: '오늘은 더 안 나와요' };
    }
  }
  // 나무 흔들기
  for (const t of allTreeRecords()) {
    if (!isTreeGrown(t)) continue;
    if (Math.abs(t.y - groundHeightAt(p.x, p.z)) > 0.5) continue;
    if (dist2D(p.x, p.z, t.x, t.z) < 1.55) {
      const st = treeDailyState(t);
      const what = (t.type === 'fruit' || t.type === 'palm') && st.fruit > 0 ? (t.type === 'palm' ? ' (코코넛)' : ' (사과)') : '';
      return { kind: 'tree', t, label: `나무 흔들기${what}` };
    }
  }
  return null;
}

// 괭이를 들고 바위를 바라보고 있으면, 주변에 떨어진 아이템 줍기보다 두드리기가 먼저
function getFacingRock(p) {
  if (state.tool !== 'hoe' || !state.daily || state.insideHouse || state.insideMuseum || state.insideShop) return null;
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  for (let i = 0; i < RES_ROCKS.length; i++) {
    const r = RES_ROCKS[i];
    const dx = r.x - p.x, dz = r.z - p.z, dd = Math.hypot(dx, dz);
    if (dd < 2.1 && (dx * fx + dz * fz) / dd > 0.5) {
      const left = ROCK_HITS_PER_DAY - state.daily.rocks[i];
      return left > 0 ? { kind: 'rock', i, label: `바위 두드리기 (오늘 ${left}번 남음)` } : null;
    }
  }
  return null;
}

function findDropSpot(cx, cz, rnd, minR, maxR) {
  for (let k = 0; k < 40; k++) {
    const a = rnd() * Math.PI * 2, r = minR + rnd() * (maxR - minR) + (k >= 20 ? 0.6 : 0);
    const x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
    if (!isWater(x, z) && !isBlocked(x, z, 0.3) && Math.abs(groundHeightAt(x, z) - groundHeightAt(cx, cz)) < 0.3) return [x, z];
  }
  return null;
}

function performDaily(p, t) {
  const d = state.daily;
  statInc('gather');
  if (t.kind === 'star' || t.kind === 'glow' || t.kind === 'fly') { performNight(p, t); return; }
  if (['weed', 'flower', 'rock', 'tree', 'mush'].includes(t.kind)) bondTogether(p);
  if (t.kind === 'mush') {
    const m = d.mush.splice(t.i, 1)[0];
    const R = m.red ? RES.mushRed : RES.mush;
    addHarvestItem(R.id, R.name, R.icon, R.price);
    p.swingTimer = 0.22; SFX.pluck();
    spawnBurst(m.x, groundHeightAt(m.x, m.z) + 0.3, m.z, R.color, 7);
    showToast(m.red ? '🍄 빨간 버섯이다! 귀한 거예요 (600벨)' : '🍄 숲 버섯을 땄어요! (180벨)');
    rebuildDailyVisuals(); renderSubBar(); saveGame();
    return;
  }
  const rnd = () => Math.random();
  if (t.kind === 'weed') {
    const w = d.weeds.splice(t.i, 1)[0];
    addHarvestItem(RES.weed.id, RES.weed.name, RES.weed.icon, RES.weed.price);
    p.swingTimer = 0.22; SFX.pluck();
    spawnBurst(w.x, groundHeightAt(w.x, w.z) + 0.3, w.z, 0x6cc24a, 7);
    showToast('🌿 잡초를 뽑았어요!');
    rebuildDailyVisuals(); renderSubBar(); saveGame();
    return;
  }
  if (t.kind === 'flower') {
    const f = d.flowers.splice(t.i, 1)[0];
    addHarvestItem(RES.flower.id, RES.flower.name, RES.flower.icon, RES.flower.price);
    p.swingTimer = 0.22; SFX.pluck();
    spawnBurst(f.x, groundHeightAt(f.x, f.z) + 0.35, f.z, f.c, 7);
    showToast('🌸 꽃을 꺾었어요!');
    rebuildDailyVisuals(); saveGame();
    return;
  }
  if (t.kind === 'rockhint' || t.kind === 'rockdone') { showToast(t.label); return; }
  if (t.kind === 'rock') {
    const r = RES_ROCKS[t.i];
    d.rocks[t.i] += 1;
    rockMeshes[t.i].bounce = 0.25;
    p.swingTimer = 0.3; SFX.rock();
    const spot = findDropSpot(r.x, r.z, rnd, 1.3, 1.9);
    if (!spot) { showToast('바위 주변이 막혀서 아무것도 안 나왔어요'); saveGame(); return; }
    let item;
    if (t.i === d.moneyRock) {
      const amt = [100, 250, 500, 1000][Math.floor(rnd() * 4)];
      item = { id: '__bells', name: `${amt.toLocaleString()}벨`, icon: '💰', price: 0, bells: amt, color: 0xf5c84c };
    } else {
      const roll = rnd();
      item = roll < 0.6 ? RES.stone : roll < 0.85 ? RES.clay : RES.iron;
    }
    spawnDroppedItem('harvest', item.id, spot[0], spot[1], item);
    spawnBurst(r.x, groundHeightAt(r.x, r.z) + 0.9, r.z, 0xcfd3d6, 8);
    if (d.rocks[t.i] >= ROCK_HITS_PER_DAY) showToast('🪨 이 바위는 오늘 다 캤어요. 내일 또 와요!');
    saveGame();
    return;
  }
  if (t.kind === 'tree') {
    statInc('shake'); // 첫날 목표 (systems/tutorial.js)
    const tr = t.t, st = treeDailyState(tr);
    p.swingTimer = 0.3; SFX.shake();
    spawnBurst(tr.x, tr.y + 2.6, tr.z, tr.type === 'cedar' ? 0x2f7d47 : 0x57b958, 10);
    let dropped = 0;
    const rnd2 = () => Math.random();
    if ((tr.type === 'fruit' || tr.type === 'palm') && st.fruit > 0) {
      const item = tr.type === 'palm' ? RES.coconut : RES.apple;
      for (let k = 0; k < st.fruit; k++) {
        const spot = findDropSpot(tr.x, tr.z, rnd2, 1.0, 1.7);
        if (spot) { spawnDroppedItem('harvest', item.id, spot[0], spot[1], item); dropped++; }
      }
      st.fruit = 0; st.emptiedDay = state.day;
      rebuildDailyVisuals();
      showToast(`${item.icon} ${item.name}이(가) 떨어졌어요! `);
    } else if (tr.type !== 'palm' && st.branchDay !== state.day) {
      st.branchDay = state.day;
      if (Math.random() < 0.7) {
        const spot = findDropSpot(tr.x, tr.z, rnd2, 1.0, 1.6);
        if (spot) { spawnDroppedItem('harvest', RES.branch.id, spot[0], spot[1], RES.branch); dropped++; showToast('🪵 나뭇가지가 떨어졌어요!'); }
      }
      if (!dropped) showToast('🍃 나뭇잎만 흔들렸어요.');
    } else {
      showToast('🍃 오늘은 아무것도 안 떨어져요.');
    }
    saveGame();
  }
}

function animateDaily(dt) {
  rockMeshes.forEach((r) => {
    if (r.bounce > 0) {
      r.bounce = Math.max(0, r.bounce - dt);
      const k = Math.sin((0.25 - r.bounce) / 0.25 * Math.PI * 3) * r.bounce * 0.5;
      r.g.scale.set(1 + k, 1 - k, 1 + k);
    } else r.g.scale.set(1, 1, 1);
  });
}

