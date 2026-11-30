// ============================================================================
// [상점] 들어가서 둘러보는 3D 상점 실내
//  - 왼쪽 벽: 씨앗 진열대 (다가가서 E = 1개 구매)
//  - 가운데·오른쪽: 오늘의 가구 4종 (날마다 바뀜, 하나는 20% 특가, 하루 1개씩 → 품절)
//  - 안쪽: 계산대 (전체 카탈로그·판매 창) / 판매함 (수확물·물고기 한 번에 판매)
// ============================================================================
const SHOP_ORIGIN = { x: 600, z: 0 };
const SHOP_HALF_W = 7.5, SHOP_HALF_D = 6;
let shopGroup = null;
const shopDisplays = []; // { kind:'seed'|'furniture'|'counter'|'sellbox'|'exit', x, z, r, ... }
let shopColliders = [];

function getTodayFurniture() {
  const ids = Object.keys(FURNITURE_CATALOG).filter((id) => !FURNITURE_CATALOG[id].limited && !FURNITURE_CATALOG[id].needs); // 한정·재료가 필요한 가구는 상점 모달에서만
  let seed = (state.day * 7919 + 17) % 2147483647;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const pool = ids.slice();
  const picks = [];
  while (picks.length < 4 && pool.length) picks.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
  const saleIdx = Math.floor(rnd() * picks.length);
  return picks.map((id, i) => {
    const base = FURNITURE_CATALOG[id].price;
    const sale = i === saleIdx;
    return { id, sale, price: sale ? Math.round(base * 0.8 / 10) * 10 : base };
  });
}
function ensureShopDay() {
  if (state.shopToday.day !== state.day) state.shopToday = { day: state.day, sold: [], soldBells: 0 };
}

// 레트로 픽셀 가격표 (작은 캔버스 + Nearest 필터)
function makeTagSprite(text, bg, fg, w) {
  const W = w || 72, H = 26;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#5a3d22'; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = bg; ctx.fillRect(2, 2, W - 4, H - 4);
  ctx.fillStyle = fg; ctx.font = 'bold 14px "Noto Sans KR", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, W / 2, H / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: true }));
  sp.scale.set(W / 40, H / 40, 1);
  return sp;
}

function buildShopInterior() {
  if (shopGroup) { scene.remove(shopGroup); disposeGeometries(shopGroup); }
  shopDisplays.length = 0;
  shopColliders = [];
  ensureShopDay();
  const g = new THREE.Group();
  g.position.set(SHOP_ORIGIN.x, 0, SHOP_ORIGIN.z);
  const W = SHOP_HALF_W * 2, D = SHOP_HALF_D * 2;
  const add = (geo, mat, x, y, z, cast) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (cast) m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

  // 바닥: 체크 무늬 나무 타일 (텍스처 없이 박스 타일로 → 레트로 + 배칭)
  const floorA = surface('boards',0xe0bc9a), floorB = surface('boards',0xd4af8d);
  for (let ix = 0; ix < 8; ix++) for (let iz = 0; iz < 6; iz++) {
    add(box(W / 8, 0.1, D / 6), (ix + iz) % 2 ? floorA : floorB, -SHOP_HALF_W + (ix + 0.5) * W / 8, -0.05, -SHOP_HALF_D + (iz + 0.5) * D / 6);
  }
  // 벽: 아래 판자 + 위 크림색
  const wallLow = makeMat(0x7a4e2c), wallUp = surface('siding',0xd9c9a3), trim = makeMat(0x5e3b20);
  add(box(W + 0.4, 1.4, 0.3), wallLow, 0, 0.7, -SHOP_HALF_D);
  add(box(W + 0.4, 3.0, 0.3), wallUp, 0, 2.9, -SHOP_HALF_D);
  [-1, 1].forEach((sx) => {
    add(box(0.3, 1.4, D), wallLow, sx * SHOP_HALF_W, 0.7, 0);
    add(box(0.3, 3.0, D), wallUp, sx * SHOP_HALF_W, 2.9, 0);
  });
  add(box(W + 0.4, 0.14, 0.4), trim, 0, 1.42, -SHOP_HALF_D + 0.1);
  [-1, 1].forEach((sx) => add(box(0.4, 0.14, D), trim, sx * (SHOP_HALF_W - 0.1), 1.42, 0));

  // 안쪽 벽: 잎사귀 간판 + 선반
  const leaf = add(new THREE.SphereGeometry(0.62, 8, 6), makeMat(0x4fa85b), 0, 3.4, -SHOP_HALF_D + 0.3);
  leaf.scale.set(1.3, 0.85, 0.35);
  add(box(3.6, 0.9, 0.12), makeMat(0xfff4d2), 0, 3.4, -SHOP_HALF_D + 0.2);
  const shelfMat = makeMat(0x7a4d2a);
  const goodsCols = [0xf25c54, 0xf5b83d, 0x56b963, 0x5bc0eb, 0xff9ec4, 0xfff1a8];
  [-4.6, 4.6].forEach((sx, si) => {
    [1.0, 1.9, 2.8].forEach((sy, k) => {
      add(box(3.4, 0.12, 0.7), shelfMat, sx, sy, -SHOP_HALF_D + 0.5);
      for (let j = 0; j < 4; j++) {
        const gm = makeMat(goodsCols[(j + k + si * 2) % goodsCols.length]);
        add(j % 2 ? box(0.42, 0.5, 0.42) : new THREE.CylinderGeometry(0.2, 0.2, 0.5, 6), gm, sx - 1.2 + j * 0.8, sy + 0.31, -SHOP_HALF_D + 0.5);
      }
    });
  });
  shopColliders.push({ x: -4.6, z: -SHOP_HALF_D + 0.5, hw: 1.8, hd: 0.5 }, { x: 4.6, z: -SHOP_HALF_D + 0.5, hw: 1.8, hd: 0.5 });

  // 계산대 + 금전등록기
  const counterZ = -3.9;
  add(box(4.4, 1.05, 1.2), makeMat(0x8d5b32), 0, 0.52, counterZ, true);
  add(box(4.6, 0.12, 1.36), makeMat(0xe7c88f), 0, 1.1, counterZ);
  add(box(0.8, 0.5, 0.6), makeMat(0x4d5a63), -1.2, 1.41, counterZ);
  add(box(0.7, 0.18, 0.5), makeMat(0xfff1a8), -1.2, 1.74, counterZ - 0.05);
  const bell = add(new THREE.SphereGeometry(0.16, 6, 4), makeMat(0xeab53f), 1.3, 1.26, counterZ + 0.3);
  bell.scale.y = 0.7;
  shopColliders.push({ x: 0, z: counterZ, hw: 2.3, hd: 0.7 });
  shopDisplays.push({ kind: 'counter', x: 0, z: counterZ + 1.6, r: 1.7 });
  const counterTag = makeTagSprite('계산대', '#fff4d2', '#5a3d22', 64);
  counterTag.position.set(0, 2.5, counterZ); g.add(counterTag);

  // 판매함
  const sbx = 5.6, sbz = -3.6;
  add(box(1.3, 1.0, 1.0), makeMat(0x9c6838), sbx, 0.5, sbz, true);
  add(box(1.36, 0.1, 1.06), makeMat(0x6e4526), sbx, 1.02, sbz);
  add(box(0.7, 0.06, 0.12), makeMat(0x2a1e18), sbx, 1.08, sbz);
  shopColliders.push({ x: sbx, z: sbz, hw: 0.7, hd: 0.55 });
  shopDisplays.push({ kind: 'sellbox', x: sbx - 0.2, z: sbz + 1.3, r: 1.4 });
  const sellTag = makeTagSprite('판매함', '#dff5eb', '#245e57', 64);
  sellTag.position.set(sbx, 1.85, sbz); g.add(sellTag);

  // 씨앗 진열대 (왼쪽 벽)
  const tableX = -6.1;
  add(box(1.4, 0.85, 5.6), makeMat(0xa8744a), tableX, 0.42, 0.2, true);
  add(box(1.5, 0.1, 5.7), makeMat(0xe7c88f), tableX, 0.88, 0.2);
  shopColliders.push({ x: tableX, z: 0.2, hw: 0.75, hd: 2.85 });
  // 제철 씨앗만 진열 (계절마다 바뀜)
  const inSeasonCrops = Object.values(CROPS).filter((c) => c.seasons.includes(seasonOf(state.day)));
  const gap = inSeasonCrops.length > 3 ? 1.15 : 1.8;
  inSeasonCrops.forEach((c, i) => {
    const z = 0.2 - (gap * (inSeasonCrops.length - 1)) / 2 + i * gap;
    // 씨앗 봉투 2개 + 열매 모형
    for (let k = -1; k <= 1; k += 2) {
      const pouch = add(box(0.18, 0.62, 0.4), makeMat(0xf5e2b0), tableX - 0.25 + Math.abs(k) * 0.12, 1.25, z + k * 0.26, true);
      pouch.rotation.y = k * 0.18;
      add(box(0.2, 0.22, 0.26), makeMat(c.leaf), tableX - 0.24 + Math.abs(k) * 0.12, 1.32, z + k * 0.26);
    }
    add(new THREE.DodecahedronGeometry(0.28), makeMat(c.color), tableX + 0.4, 1.2, z, true);
    const tag = makeTagSprite(`${c.icon} ${c.seedPrice}벨`, '#fffaf0', '#5a3d22', 84);
    tag.scale.multiplyScalar(gap > 1.5 ? 0.8 : 0.62);
    tag.position.set(tableX + 0.2, 1.95, z); g.add(tag);
    shopDisplays.push({ kind: 'seed', cropId: c.id, x: tableX + 1.5, z, r: gap > 1.5 ? 0.95 : 0.6 });
  });

  // 오늘의 가구 (받침대 4개)
  const today = getTodayFurniture();
  const spots = [[1.2, -0.9], [4.4, -0.9], [1.2, 2.4], [4.4, 2.4]];
  today.forEach((item, i) => {
    const [px, pz] = spots[i];
    add(new THREE.CylinderGeometry(1.0, 1.1, 0.35, 8), makeMat(item.sale ? 0xf2c14e : 0xe8dcc4), px, 0.17, pz, true);
    add(new THREE.CylinderGeometry(1.04, 1.04, 0.06, 8), makeMat(0x7a4d2a), px, 0.37, pz);
    const holder = new THREE.Group();
    holder.position.set(px, 0.4, pz);
    const sold = state.shopToday.sold.includes(item.id);
    let model = null;
    if (!sold) {
      model = buildFurnitureMesh(item.id);
      model.scale.setScalar(0.72);
      holder.add(model);
    }
    g.add(holder);
    const tag = makeTagSprite(sold ? '품절' : (item.sale ? `특가 ${item.price}` : `${item.price}벨`),
      sold ? '#d9d2c3' : item.sale ? '#ffe066' : '#fffaf0', sold ? '#8a7f6e' : item.sale ? '#c24130' : '#5a3d22', 84);
    tag.scale.multiplyScalar(0.8);
    tag.position.set(px, 2.05, pz + 0.6); g.add(tag);
    shopColliders.push({ x: px, z: pz, r: 1.1 });
    shopDisplays.push({ kind: 'furniture', item, x: px, z: pz + 1.75, r: 1.05, holder, model, tag, px, pz });
  });

  // 장식: 러그, 화분, 천장 등
  add(box(3.2, 0.04, 6.0), makeMat(0x4fa85b), -1.6, 0.02, 1.4);
  add(box(2.9, 0.05, 5.7), makeMat(0x6fc07a), -1.6, 0.03, 1.4);
  [[-6.6, 5.1], [6.6, 5.1]].forEach(([x, z]) => {
    add(new THREE.CylinderGeometry(0.4, 0.32, 0.6, 6), makeMat(0xc86d4b), x, 0.3, z, true);
    add(new THREE.IcosahedronGeometry(0.62), makeMat(0x3f9b47), x, 1.05, z, true);
    shopColliders.push({ x, z, r: 0.55 });
  });
  // 출입구 매트
  add(box(2.6, 0.05, 1.1), makeMat(0x2d9d8a), 0, 0.03, SHOP_HALF_D - 0.7);
  shopDisplays.push({ kind: 'exit', x: 0, z: SHOP_HALF_D - 0.9, r: 1.4 });

  // 조명
  const l1 = new THREE.PointLight(0xffd9a0, 0.55, 16); l1.position.set(-2, 4.2, 0.5); g.add(l1);

  // 정적인 부분은 그룹 안에서 하나로 합쳐 draw call 절약 (가구 모델은 회전하므로 제외)
  const dyn = new Set(shopDisplays.filter((d) => d.holder).map((d) => d.holder));
  const tmp = new THREE.Group();
  g.children.slice().forEach((c) => { if (c.isMesh && !dyn.has(c)) { g.remove(c); tmp.add(c); } });
  g.add(tmp);
  batchGroupLocal(tmp, new Set());

  shopGroup = g;
  scene.add(g);
  updateShopChip();
}

function updateShopChip() {
  const left = getTodayFurniture().filter((it) => !state.shopToday.sold.includes(it.id)).length;
  const chip = document.getElementById('shop-today-chip');
  if (chip) chip.textContent = `🛋️ 오늘의 가구 ${left}/4`;
}

function isBlockedInShop(x, z, r) {
  const lx = x - SHOP_ORIGIN.x, lz = z - SHOP_ORIGIN.z;
  if (lx < -SHOP_HALF_W + 0.35 + r || lx > SHOP_HALF_W - 0.35 - r || lz < -SHOP_HALF_D + 0.35 + r || lz > SHOP_HALF_D - 0.3 - r) return true;
  for (const c of shopColliders) {
    if (c.r) { if (dist2D(lx, lz, c.x, c.z) < c.r + r) return true; }
    else if (Math.abs(lx - c.x) < c.hw + r && Math.abs(lz - c.z) < c.hd + r) return true;
  }
  return false;
}

function harvestTotal() {
  return Object.values(state.inventory.harvest).reduce((a, it) => a + (it.count > 0 ? it.price * it.count : 0), 0);
}

function getShopTarget(p) {
  const lx = p.x - SHOP_ORIGIN.x, lz = p.z - SHOP_ORIGIN.z;
  let best = null, bestD = Infinity;
  shopDisplays.forEach((d) => {
    const dd = dist2D(lx, lz, d.x, d.z);
    if (dd < d.r && dd < bestD) { best = d; bestD = dd; }
  });
  if (!best) return null;
  if (best.kind === 'exit') return { d: best, label: '마을로 나가기' };
  if (best.kind === 'counter') return { d: best, label: '계산대: 카탈로그 주문' };
  if (best.kind === 'sellbox') {
    return { d: best, label: '판매함: 주머니에서 팔 물건 고르기' };
  }
  if (best.kind === 'seed') {
    const c = CROPS[best.cropId];
    return { d: best, label: `${c.name} 씨앗 사기 (${c.seedPrice}벨 · 보유 ${state.inventory.seeds[c.id] || 0})` };
  }
  const it = best.item;
  if (state.shopToday.sold.includes(it.id)) return { d: best, label: `${FURNITURE_CATALOG[it.id].name} — 오늘은 품절` };
  return { d: best, label: `${FURNITURE_CATALOG[it.id].name} 사기 (${it.price}벨${it.sale ? ' · 특가' : ''})` };
}

function performShopAction(p) {
  const t = getShopTarget(p);
  if (!t) { showToast('진열대 앞으로 가서 E를 누르면 바로 살 수 있어요. 계산대에서는 전체 카탈로그를 볼 수 있어요.'); return; }
  const d = t.d;
  if (d.kind === 'exit') { exitShop(); return; }
  if (d.kind === 'counter') { openShopModal(); return; }
  if (d.kind === 'sellbox') { openBagModal('sell'); return; }
  if (d.kind === 'seed') {
    const c = CROPS[d.cropId];
    if (state.bells < c.seedPrice) { showToast('벨이 부족해요!'); return; }
    state.bells -= c.seedPrice;
    state.inventory.seeds[c.id] = (state.inventory.seeds[c.id] || 0) + 1;
    SFX.coin(); updateHUD(); renderSubBar(); saveGame();
    showToast(`🌱 ${c.name} 씨앗을 샀어요! (보유 ${state.inventory.seeds[c.id]}개)`);
    return;
  }
  // 오늘의 가구
  const it = d.item;
  if (state.shopToday.sold.includes(it.id)) { showToast('오늘은 품절이에요. 내일 새 가구가 들어와요!'); return; }
  if (state.bells < it.price) { showToast('벨이 부족해요!'); return; }
  state.bells -= it.price;
  state.inventory.furniture[it.id] = (state.inventory.furniture[it.id] || 0) + 1;
  state.shopToday.sold.push(it.id);
  if (d.model) { d.holder.remove(d.model); disposeGeometries(d.model); d.model = null; }
  const newTag = makeTagSprite('품절', '#d9d2c3', '#8a7f6e', 84);
  newTag.scale.copy(d.tag.scale);
  newTag.position.copy(d.tag.position);
  shopGroup.remove(d.tag); d.tag.material.map.dispose(); d.tag.material.dispose();
  shopGroup.add(newTag); d.tag = newTag;
  SFX.coin(); updateHUD(); renderSubBar(); saveGame(); updateShopChip();
  spawnBurst(SHOP_ORIGIN.x + d.px, 1.4, SHOP_ORIGIN.z + d.pz, 0x8be0ff, 12);
  showToast(`🛋️ ${FURNITURE_CATALOG[it.id].name}을(를) 샀어요! 주머니(🎒)에 들어갔어요.`);
}

function animateShop(dt, elapsed) {
  shopDisplays.forEach((d) => { if (d.holder) d.holder.rotation.y = elapsed * 0.6 + d.px; });
}

function enterShop() {
  if (typeof players !== "undefined" && players) players.forEach((q) => actorStand(q)); // 장소가 바뀌면 앉은/누운 사람은 일어남
  indoorCamX = 0;
  state.insideShop = true;
  state.insideHouse = null;
  curveUniform.value = 0.0;
  scene.background.setHex(0x2a1f17);
  scene.fog.color.setHex(0x2a1f17);
  sunLight.intensity = 0.45;
  sunLight.color.setHex(0xfff1dc);
  ambLight.intensity = 0.62;
  ambLight.color.setHex(0xfff4e0);
  buildShopInterior();
  if (players[0]) { players[0].x = SHOP_ORIGIN.x - 0.6; players[0].z = SHOP_ORIGIN.z + SHOP_HALF_D - 2.0; players[0].rotY = Math.PI; }
  if (players[1]) { players[1].x = SHOP_ORIGIN.x + 0.9; players[1].z = SHOP_ORIGIN.z + SHOP_HALF_D - 2.0; players[1].rotY = Math.PI; }
  document.getElementById('shop-bar').classList.add('show');
  document.getElementById('minimap-card').classList.add('collapsed');
  document.getElementById('acre-display').textContent = '너굴 상점';
  _lastAcreText = '';
  SFX.ui();
  showToast('🛍️ 어서 오세요! 진열대 앞에서 E로 바로 구매, 계산대에서 카탈로그·판매를 할 수 있어요.');
}

function exitShop() {
  if (typeof players !== "undefined" && players) players.forEach((q) => actorStand(q)); // 장소가 바뀌면 앉은/누운 사람은 일어남
  state.insideShop = false;
  if (shopGroup) { scene.remove(shopGroup); disposeGeometries(shopGroup); shopGroup = null; }
  shopDisplays.length = 0;
  curveUniform.value = state.curveWorld ? 1.0 : 0.0;
  applyTimeMode();
  if (players[0]) { players[0].x = LANDMARKS.shop.doorX; players[0].z = LANDMARKS.shop.doorZ + 1.0; players[0].rotY = 0; }
  if (players[1]) { players[1].x = LANDMARKS.shop.doorX + 1.5; players[1].z = LANDMARKS.shop.doorZ + 1.0; players[1].rotY = 0; }
  closeShopModal();
  document.getElementById('shop-bar').classList.remove('show');
  document.getElementById('minimap-card').classList.remove('collapsed');
  SFX.ui();
  showToast('🌿 상점 밖으로 나왔습니다.');
}

