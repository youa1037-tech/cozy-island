// ============================================================================
// [✨ 추천 꾸미기] 누르면 Claude가 짠 배치가 공짜로 깔림
//  - 집 안 위쪽 칩 '✨ 추천 꾸미기' (두 번 눌러 확정)
//      1P 집: 🌙 별밤 서재  ·  2P 집: ☕ 레트로 커피숍  (벽지·바닥도 함께)
//      지금 놓인 가구는 그 집 주인 가방으로 (어항 물고기·책상 소품처럼 내용이 든 가구는 그 자리에 둠)
//  - 설정 '섬 풍경' → '✨ 마을 꾸미기': 집 앞 꽃길 · 광장 카페 테이블 · 바닷가 쉼터 (빈 자리에만)
//  - 자리 검사(겹침·벽)를 통과한 것만 놓음 → 방 크기·이미 놓인 것에 따라 몇 개는 빠질 수 있음
// ============================================================================
const AUTO_HOUSE = {
  '1P': {
    wall: 'bookwall', floor: 'dark_herring',
    items: [
      ['library_shelf', -3.6, -4.1], ['library_shelf', -2.0, -4.1], ['starry_window', 0.2, -4.0], ['crescent_lamp', 2.0, -3.7], ['library_shelf', 3.6, -4.1],
      ['brick_fireplace', 4.2, -1.4, -Math.PI / 2], ['plasma_ball', 4.1, 0.4], ['big_star_lamp', 3.3, 2.6],
      ['star_log_bed', -3.0, -0.5], ['antique_chest', -4.2, 2.4, Math.PI / 2], ['pearl_tree_lamp', -4.2, 1.0],
      ['fluffy_rug', 0.9, 0.6], ['log_table', 0.9, 0.5], ['ply_chair', 0.9, -0.6, Math.PI], ['star_pillow', 0.3, 1.5], ['star_pillow', 1.6, 1.5],
      ['book_tower', -1.0, -2.6], ['gold_scorpion', 2.4, -2.0], ['star_bean_sofa', 2.6, 1.0, -Math.PI / 4], ['glass_desk_lamp', -1.4, 2.6], ['brass_scale', 1.0, -3.0],
    ],
  },
  '2P': {
    wall: 'caferose', floor: 'walnut',
    items: [
      ['cafe_counter', -1.4, -3.4], ['bar_stool', -2.2, -2.4, Math.PI], ['bar_stool', -1.4, -2.4, Math.PI], ['bar_stool', -0.6, -2.4, Math.PI],
      ['cup_shelf', -1.4, -4.2], ['cork_menu', 1.4, -4.2], ['jukebox', 1.6, -3.6], ['siphon_bar', 3.2, -3.5], ['coffee_grinder', 4.1, -3.6],
      ['cake_case', 4.0, -1.0, -Math.PI / 2], ['tiffany_lamp', -4.2, -1.6], ['bean_sacks', -4.0, -3.5],
      ['booth_sofa', -3.0, 0.4], ['cafe_table', -3.0, 1.4], ['cafe_table', 1.2, 0.6], ['cafe_chair', 0.0, 0.6, Math.PI / 2], ['cafe_chair', 2.4, 0.6, -Math.PI / 2],
      ['iron_bed', 3.4, 2.0], ['rotary_phone', 1.4, 2.8], ['cafe_aboard', -0.6, 2.8],
    ],
  },
};
const AUTO_TOWN = {
  furn: [
    ['cafe_duo', 0.2, -2.6, 0], ['cafe_duo', 5.8, -2.6, 0], ['cafe_aboard', 3.0, -1.6, 0],
    ['loveseat', -18.5, 24.6, 0], ['parasol', -16.8, 24.4, 0], ['log_bench', 12.5, 24.8, 0],
    ['big_star_lamp', -27.0, -7.0, 0], ['big_star_lamp', 22.8, 9.4, 0],
  ],
  // 꽃길: [종류, 색, x, z]
  flowers: [
    ...[-6, -5, -4, -3, -2].flatMap((z) => [['cosmos', z % 2 ? 'pink' : 'white', -27, z], ['cosmos', z % 2 ? 'white' : 'pink', -22, z]]),
    ...[10, 11, 12].flatMap((z) => [['tulip', 'red', 23, z], ['tulip', 'yellow', 22, z], ['tulip', 'yellow', 28, z], ['tulip', 'red', 29, z]]),
    ...[-2, 0, 2, 4, 6, 8].map((x) => ['pansy', x % 4 ? 'yellow' : 'blue', x, 1]),
  ],
};
const AUTO = { armed: null, t: 0 };
function autoArm(key, msg) {
  if (AUTO.armed === key && performance.now() - AUTO.t < 4000) { AUTO.armed = null; return true; }
  AUTO.armed = key; AUTO.t = performance.now();
  showToast(msg);
  return false;
}

function autoDecorHouse(houseKey) {
  if (typeof isGuest === 'function' && isGuest()) { showToast('방장 화면에서 눌러 주세요'); return; }
  const L = AUTO_HOUSE[houseKey], h = state.houses[houseKey];
  if (!L || !h) return;
  if (!autoArm('h' + houseKey, '✨ 한 번 더 누르면 꾸며요 · 지금 가구는 가방으로 들어가요')) return;
  const owner = houseKey === '2P' ? 2 : 1;
  const stores = decorStores();
  const keep = [], bag = [];
  (h.furniture || []).forEach((f) => {
    const k = deskKeyFor(f, houseKey);
    if (f.proc || stores.some((S) => S[k] !== undefined)) keep.push(f); else bag.push(f);
  });
  bag.forEach((f) => { decorUnspawn(houseKey, f); const inv = state.pdata[owner].inventory; inv.furniture[f.type] = (inv.furniture[f.type] || 0) + 1; });
  const wi = WALL_STYLES.findIndex((s) => s.id === L.wall), fi = FLOOR_STYLES.findIndex((s) => s.id === L.floor);
  if (wi >= 0) h.wallIdx = wi;
  if (fi >= 0) h.floorIdx = fi;
  let n = 0;
  const lim = Math.floor(getHouseRoomSize(h) / 2) - 1, k = lim / 4; // 넓은 방이면 조금 펼침
  const cl = (v, a, b) => Math.max(a, Math.min(b, Math.round(v * k * 10) / 10));
  L.items.forEach(([type, x, z, rot]) => {
    if (!FURNITURE_CATALOG[type]) return;
    const lx = cl(x, -lim, lim), lz = cl(z, -lim, lim - 1);
    if (decorWhyNot(houseKey, type, lx, lz, rot || 0, null)) return;
    decorSpawn(houseKey, type, lx, lz, rot || 0);
    n++;
  });
  if (state.insideHouse === houseKey) renderHouseInteriorFurniture(houseKey);
  SFX.harvest();
  spawnBurst(INTERIOR_ORIGIN.x, 1.5, INTERIOR_ORIGIN.z, 0xffe066, 18);
  showToast(`✨ ${houseKey === '1P' ? '🌙 별밤 서재' : '☕ 레트로 커피숍'}으로 꾸몄어요 · 가구 ${n}개${bag.length ? ` · 원래 가구 ${bag.length}개는 가방에` : ''}`);
  saveGame();
}

function autoDecorTown() {
  if (typeof isGuest === 'function' && isGuest()) { showToast('방장 화면에서 눌러 주세요'); return; }
  if (state.insideHouse || state.insideShop || state.insideMuseum) { showToast('마을에 나가서 눌러 주세요'); return; }
  if (!autoArm('town', '✨ 한 번 더 누르면 마을을 꾸며요 (빈 자리에만 놓아요)')) return;
  let n = 0;
  AUTO_TOWN.furn.forEach(([type, x, z, rot]) => {
    if (!FURNITURE_CATALOG[type]) return;
    if (state.placedFurniture.some((f) => f.type === type && dist2D(f.x, f.z, x, z) < 1)) return;
    if (decorWhyNot('o', type, x, z, rot, null)) return;
    decorSpawn('o', type, x, z, rot);
    n++;
  });
  const B = flowerBeds();
  AUTO_TOWN.flowers.forEach(([s, c, x, z]) => {
    if (B[flowerKey(x, z)]) return;
    if (flowerWhyNot(x, z)) return;
    B[flowerKey(x, z)] = { s, c, g: 2, o: 1, w: [], f: 0, d: state.day };
    flowerRecord(s, c, [], false);
    n++;
  });
  flowerDirty();
  SFX.harvest();
  showToast(`✨ 마을을 꾸몄어요 · ${n}개 놓았어요`);
  saveGame();
}

function bindAutoDecor() {
  const bar = document.getElementById('indoor-bar');
  if (!bar || document.getElementById('btn-auto-decor')) return;
  const b = document.createElement('button');
  b.className = 'indoor-chip'; b.id = 'btn-auto-decor'; b.type = 'button'; b.textContent = '✨ 추천 꾸미기';
  b.addEventListener('click', () => { if (state.insideHouse) autoDecorHouse(state.insideHouse); });
  const exp = document.getElementById('btn-expand-house');
  bar.insertBefore(b, exp ? exp.nextSibling : null);
}
