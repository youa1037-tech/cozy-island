// ============================================================================
// 11. POCKET / BAG MODAL, LEAF TOGGLE, SHOP MODAL & MINIMAP
// ============================================================================
function toggleLeafFurnitureMode() {
  state.leafFurnitureMode = !state.leafFurnitureMode;
  const label = state.leafFurnitureMode ? '🍃 가구: 나뭇잎' : '🪑 가구: 실제 아이콘';
  document.getElementById('btn-leaf-mode').textContent = label;
  document.getElementById('btn-bag-leaf-toggle').textContent = state.leafFurnitureMode ? '🍃 나뭇잎 표시 ON' : '🪑 가구 아이콘 ON';
  document.getElementById('decor-tool-icon').textContent = state.leafFurnitureMode ? '🍃' : '🪑';
  refreshDroppedFurnitureVisuals();
  renderSubBar();
  if (document.getElementById('bag-modal').classList.contains('show')) renderBag();
  if (document.getElementById('shop-modal').classList.contains('show')) renderShop();
  SFX.ui();
  showToast(state.leafFurnitureMode ? '🍃 가구가 동물의숲 나뭇잎 형태로 표시됩니다.' : '🪑 가구가 실제 가구 아이콘으로 표시됩니다.');
}

// ============================================================================
// [UI] 주머니 — 도구·씨앗·가구·수확물을 한 곳에 (동물의숲 스타일 40칸)
// ============================================================================
const POCKET_SLOTS = 40;
let POCKET_COLS = 10; // 좁은 화면에선 8열 (renderBag에서 갱신)
const TOOL_ITEMS = [
  { id: 'none', name: '빈손', icon: '✋', desc: '아무것도 들지 않아요 (Q)' },
  { id: 'hoe', name: '괭이', icon: '⛏️', desc: '밭을 갈아요' },
  { id: 'water', name: '물뿌리개', icon: '💧', desc: '작물에 물을 줘요' },
  { id: 'fish', name: '낚싯대', icon: '🎣', desc: '강·연못·바다에서 낚시' },
  { id: 'axe', name: '도끼', icon: '🪓', desc: '나무를 3번 찍으면 쓰러져요. 그루터기도 치워요' },
  { id: 'net', name: '잠자리채', icon: '🥍', desc: '휘둘러서 친구를 퐁! 밤엔 반딧불이도 잡아요 (7)' },
  { id: 'decor', name: '꾸미기', icon: '🪑', desc: '놓인 가구 앞에서 누르면 들어서 옮기고, 꾹 누르면 가방에 넣어요 (5)' }
];
const pocketUI = { mode: 'normal', cursor: 0, menuOpen: false, menuIdx: 0, picked: new Set() };

function sellPriceOf(e) {
  if (e.category === 'harvest') { const cs = typeof eventRule === 'function' && /^crop_/.test(e.itemObj.id || e.itemId || '') ? eventRule('cropSell') : 0; return cs ? Math.round(e.itemObj.price * cs) : e.itemObj.price; } // 수확제 +20% (systems/events.js)
  if (e.category === 'furniture') return Math.round(FURNITURE_CATALOG[e.itemId].price / 2 / 10) * 10;
  if (e.category === 'seed') return Math.round(CROPS[e.itemId].seedPrice / 2);
  return 0;
}

function getBagEntries() {
  const list = [];
  TOOL_ITEMS.forEach((t) => (t.id !== 'bubble' || hasBubbleWand()) && toolOwned(ACTIVE_PID, t.id) && list.push({ key: 'tool:' + t.id, category: 'tool', itemId: t.id, name: t.name, icon: t.icon, count: 1, desc: t.desc }));
  Object.values(CROPS).forEach((c) => {
    const cnt = state.inventory.seeds[c.id] || 0;
    if (cnt > 0) list.push({ key: 'seed:' + c.id, category: 'seed', itemId: c.id, name: c.name + ' 씨앗', icon: c.icon, count: cnt, desc: seedDesc(c), badge: '🌱' });
  });
  Object.values(FURNITURE_CATALOG).forEach((f) => {
    const cnt = state.inventory.furniture[f.id] || 0;
    if (cnt > 0) list.push({
      key: 'furn:' + f.id, category: 'furniture', itemId: f.id, name: f.name, count: cnt, desc: f.desc,
      icon: state.leafFurnitureMode ? '🍃' : f.icon, badge: state.leafFurnitureMode ? f.icon : ''
    });
  });
  Object.values(state.inventory.harvest).forEach((it) => {
    if (it.count <= 0 || it.id === BUBBLE_WAND.id) return; // 비눗방울 막대는 도구 칸에
    const q = /_q(\d)$/.exec(it.id);
    const F = FERTILIZERS[it.id];
    const SP = SAPLINGS[it.id];
    list.push({ key: 'harv:' + it.id, category: 'harvest', itemId: it.id, name: it.name, icon: it.icon, count: it.count, itemObj: it, desc: F ? F.desc : SP ? SP.desc : /^dish_/.test(it.id) ? dishDesc(it.id) : it.id === BAIT_ITEM.id ? BAIT_ITEM.desc : it.id === PIT_SEED.id ? PIT_SEED.desc : flowerIsItem(it.id) ? (flowerParseItem(it.id).seed ? '심으면 이틀 뒤에 펴요' : '다시 심으면 바로 펴요 · ' + it.price + '벨') : `개당 ${it.price}벨`, badge: q ? QUALITY[+q[1]].badge : SP ? '🌱' : '' });
  });
  return list.slice(0, POCKET_SLOTS);
}

function isEquipped(e) {
  if (e.category === 'tool') return state.tool === e.itemId;
  if (e.category === 'seed') return state.tool === 'seed' && state.selectedSeed === e.itemId;
  if (FERTILIZERS[e.itemId]) return state.tool === 'fert' && state.selectedFert === e.itemId;
  if (e.itemId === PIT_SEED.id) return state.tool === 'pit';
  if (flowerIsItem(e.itemId)) return state.tool === 'flower' && state.selectedFlower === e.itemId;
  if (SAPLINGS[e.itemId]) return state.tool === 'sapling' && state.selectedSapling === e.itemId;
  if (e.category === 'furniture') return state.tool === 'decor' && state.selectedFurniture === e.itemId;
  return false;
}

function openBagModal(mode, pid) {
  pocketUI.pid = pid || 1;
  ACTIVE_PID = pocketUI.pid;
  pocketUI.mode = mode === 'sell' ? 'sell' : mode === 'gift' ? 'gift' : 'normal';
  const owner = document.getElementById('pocket-owner');
  owner.textContent = pocketUI.mode === 'gift' ? `${pocketUI.pid}P → ${otherPid(pocketUI.pid)}P 선물` : `${pocketUI.pid}P 주머니`;
  owner.classList.toggle('p2', pocketUI.pid === 2);
  owner.style.display = state.coop ? '' : 'none';
  pocketUI.menuOpen = false;
  pocketUI.picked = new Set();
  // 커서는 지금 들고 있는 것에서 시작
  const entries = getBagEntries();
  const eq = entries.findIndex(isEquipped);
  pocketUI.cursor = pocketUI.mode !== 'normal' ? Math.max(0, entries.findIndex((e) => e.category !== 'tool')) : Math.max(0, eq);
  document.getElementById('bag-modal').classList.add('show');
  renderBag();
  SFX.ui();
}
function closeBagModal() {
  pocketUI.menuOpen = false;
  document.getElementById('bag-modal').classList.remove('show');
}

function pocketActions(e) {
  const acts = [];
  if (pocketUI.mode === 'sell') return acts;
  if (pocketUI.mode === 'gift') {
    if (e.category !== 'tool') acts.push({ label: '🎁 선물로 포장해서 주기', run: () => { if (wrapGift(pocketUI.pid, e)) closeBagModal(); else { pocketUI.menuOpen = false; renderBag(); } } });
    acts.push({ label: '그만두기', run: () => { pocketUI.menuOpen = false; renderBag(); } });
    return acts;
  }
  if (e.category === 'harvest' && e.itemId === BAIT_ITEM.id) acts.push({ label: '🪱 물에 뿌리기', run: () => { closeBagModal(); useBait(); } }); // 떡밥 (systems/fishing.js)
  if (e.category === 'harvest' && /^dish_/.test(e.itemId)) { // 요리 (systems/cooking.js)
    acts.push({ label: '😋 먹기', run: () => { cookEat(e.itemId); closeBagModal(); } });
    if (cookShareTarget(pocketUI.pid)) acts.push({ label: '🍽️ 친구와 나눠 먹기', run: () => { cookShare(e.itemId); closeBagModal(); } });
  }
  // 공유 섬에서 친구가 없을 때: 선물 상자로 두고 가기 (다음 접속 때 친구가 발견)
  if (e.category !== 'tool' && e.itemId !== 'ring' && typeof CLOUD !== 'undefined' && CLOUD.ok && !bothActive() && !isGuest()) {
    acts.push({ label: '🎁 친구에게 선물로 두고 가기', run: () => { if (leaveGiftFor(e)) closeBagModal(); else { pocketUI.menuOpen = false; renderBag(); } } });
  }
  if (e.category === 'tool' && e.itemId === 'none') {
    acts.push({ label: '✋ 빈손으로 다니기', run: () => { selectTool('none'); closeBagModal(); showToast('✋ 아무것도 안 들었어요'); } });
  } else if (e.category === 'tool') {
    if (isEquipped(e)) acts.push({ label: '집어넣기', run: () => { selectTool('none'); closeBagModal(); } });
    else acts.push({ label: '손에 들기', run: () => { selectTool(e.itemId); closeBagModal(); } });
  } else if (e.category === 'seed') {
    acts.push({ label: isEquipped(e) ? '집어넣기' : '손에 들기 (심기)', run: () => {
      if (isEquipped(e)) selectTool('none'); else { state.selectedSeed = e.itemId; selectTool('seed'); }
      closeBagModal();
    } });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  } else if (e.category === 'furniture') {
    acts.push({ label: isEquipped(e) ? '집어넣기' : '꺼내서 놓기', run: () => {
      if (isEquipped(e)) { selectTool('none'); closeBagModal(); return; }
      state.selectedFurniture = e.itemId; selectTool('decor'); closeBagModal();
      showToast(`🪑 ${e.name}: 놓을 곳 앞에서 E · R로 회전`);
    } });
    acts.push({ label: state.leafFurnitureMode ? '나뭇잎으로 내려놓기' : '바닥에 내려놓기', run: () => dropPocketItem(e) });
  } else if (e.itemId === TOY_FIREWORK.id) {
    acts.push({ label: '🎆 하늘로 쏘아 올리기', run: () => { closeBagModal(); useFirework(pocketUI.pid || ACTIVE_PID); } });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  } else if (e.itemId === 'res_firefly') {
    acts.push({ label: '🫙 병에 담아 조명 만들기', run: () => { jarFirefly(); closeBagModal(); } });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  } else if (SAPLINGS[e.itemId]) {
    acts.push({ label: isEquipped(e) ? '집어넣기' : '손에 들기 (심기)', run: () => {
      if (isEquipped(e)) selectTool('none'); else { state.selectedSapling = e.itemId; selectTool('sapling'); }
      closeBagModal();
    } });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  } else if (flowerIsItem(e.itemId)) { // 꽃·꽃씨 (systems/flowers.js)
    acts.push({ label: isEquipped(e) ? '집어넣기' : '손에 들기 (심기)', run: () => { if (isEquipped(e)) selectTool('none'); else { state.selectedFlower = e.itemId; selectTool('flower'); } closeBagModal(); } });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  } else if (e.itemId === PIT_SEED.id) { // 함정 씨앗 (systems/pranks.js)
    acts.push({ label: isEquipped(e) ? '집어넣기' : '손에 들기 (함정 심기)', run: () => { selectTool(isEquipped(e) ? 'none' : 'pit'); closeBagModal(); } });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  } else if (FERTILIZERS[e.itemId]) {
    acts.push({ label: isEquipped(e) ? '집어넣기' : '손에 들기 (밭에 뿌리기)', run: () => {
      if (isEquipped(e)) selectTool('none'); else { state.selectedFert = e.itemId; selectTool('fert'); }
      closeBagModal();
    } });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  } else {
    // 책상 소품 만들기: 물고기 → 미니 어항, 조개 → 문진 (systems/desk.js)
    Object.keys(DESK_CRAFTS).forEach((kind) => {
      if (e.category === 'harvest' && DESK_CRAFTS[kind].test(e.itemId)) acts.push({ label: DESK_CRAFTS[kind].label, run: () => { deskCraft(kind, e.itemId); closeBagModal(); } });
    });
    acts.push({ label: '1개 내려놓기', run: () => dropPocketItem(e) });
  }
  acts.push({ label: '그만두기', run: () => { pocketUI.menuOpen = false; renderBag(); } });
  return acts;
}

function dropPocketItem(sel) {
  const p1 = players[0];
  if (!p1) return;
  const dx = p1.x + Math.sin(p1.rotY) * 1.4;
  const dz = p1.z + Math.cos(p1.rotY) * 1.4;
  if (state.insideShop || state.insideMuseum || state.insideHouse || isWater(dx, dz) || isBlocked(dx, dz, 0.25)) {
    showToast('여기에는 내려놓을 수 없어요!');
    pocketUI.menuOpen = false; renderBag();
    return;
  }
  if (sel.category === 'furniture') state.inventory.furniture[sel.itemId] -= 1;
  else if (sel.category === 'seed') state.inventory.seeds[sel.itemId] -= 1;
  else sel.itemObj.count -= 1;
  spawnDroppedItem(sel.category, sel.itemId, dx, dz, sel.itemObj);
  SFX.drop();
  spawnBurst(dx, 0.3, dz, 0x7be07e, 6);
  pocketUI.menuOpen = false;
  renderSubBar(); saveGame();
  closeBagModal();
  showToast(`📦 ${sel.name}을(를) 내려놓았어요.`);
}

function pocketSellTotal(entries) {
  let t = 0;
  entries.forEach((e) => { if (pocketUI.picked.has(e.key)) t += sellPriceOf(e) * e.count; });
  return t;
}

function confirmPocketSell() {
  const entries = getBagEntries();
  const total = pocketSellTotal(entries);
  if (total <= 0) return;
  entries.forEach((e) => {
    if (!pocketUI.picked.has(e.key)) return;
    if (e.category === 'harvest') e.itemObj.count = 0;
    else if (e.category === 'furniture') state.inventory.furniture[e.itemId] = 0;
    else if (e.category === 'seed') state.inventory.seeds[e.itemId] = 0;
  });
  ensureShopDay();
  state.shopToday.soldBells = (state.shopToday.soldBells || 0) + total;
  statInc('sold', total);
  state.bells += total;
  pocketUI.picked = new Set();
  SFX.coin(); updateHUD(); renderSubBar(); saveGame();
  if (state.insideShop) spawnBurst(SHOP_ORIGIN.x + 5.6, 1.4, SHOP_ORIGIN.z - 3.6, 0xffd54a, 12);
  showToast(`💰 ${total.toLocaleString()}벨에 팔았어요!`);
  renderBag();
}

function pocketActivate(idx) {
  const entries = getBagEntries();
  const e = entries[idx];
  pocketUI.cursor = idx;
  if (!e) { pocketUI.menuOpen = false; renderBag(); return; }
  if (pocketUI.mode === 'gift' && e.category === 'tool') { showToast('도구는 선물할 수 없어요.'); return; }
  if (pocketUI.mode === 'sell') {
    if (e.category === 'tool') { showToast('도구는 팔 수 없어요.'); return; }
    if (pocketUI.picked.has(e.key)) pocketUI.picked.delete(e.key); else pocketUI.picked.add(e.key);
    SFX.ui(); renderBag(); return;
  }
  pocketUI.menuOpen = true; pocketUI.menuIdx = 0;
  SFX.ui(); renderBag();
}

function renderBag() {
  if (typeof NET !== 'undefined' && NET.remote) return;
  const entries = getBagEntries();
  const grid = document.getElementById('bag-grid');
  const menu = document.getElementById('pocket-menu');
  const nameEl = document.getElementById('pocket-name');
  const sell = pocketUI.mode === 'sell';
  pocketUI.cursor = Math.max(0, Math.min(POCKET_SLOTS - 1, pocketUI.cursor));
  POCKET_COLS = window.innerWidth <= 640 ? 8 : 10;
  grid.style.gridTemplateColumns = `repeat(${POCKET_COLS}, 1fr)`;
  grid.innerHTML = '';
  for (let i = 0; i < POCKET_SLOTS; i++) {
    const e = entries[i];
    const slot = document.createElement('button');
    slot.type = 'button';
    slot.dataset.idx = i;
    if (!e) {
      slot.className = 'p-slot empty' + (pocketUI.cursor === i ? ' cursor' : '');
      slot.innerHTML = '<span class="p-dot"></span>';
    } else {
      const cls = ['p-slot', 'item'];
      if (pocketUI.cursor === i) cls.push('cursor');
      if ((sell || pocketUI.mode === 'gift') && e.category === 'tool') cls.push('disabled');
      if (sell && pocketUI.picked.has(e.key)) cls.push('picked');
      slot.className = cls.join(' ');
      slot.innerHTML = `<span class="p-ico">${e.icon}</span>` +
        (e.count > 1 ? `<span class="p-cnt">${e.count}</span>` : '') +
        (e.badge && e.category === 'furniture' ? `<span class="p-badge">${e.badge}</span>` : '') +
        (!sell && isEquipped(e) ? '<span class="p-equip">★</span>' : '');
      slot.title = e.name;
    }
    if (pocketUI.cursor === i) slot.insertAdjacentHTML('beforeend', '<span class="p-hand">👆</span>');
    slot.addEventListener('mouseenter', () => {
      if (pocketUI.menuOpen || pocketUI.cursor === i) return;
      pocketUI.cursor = i; updatePocketName(entries);
      grid.querySelectorAll('.p-slot').forEach((el) => {
        el.classList.toggle('cursor', +el.dataset.idx === i);
        const h = el.querySelector('.p-hand'); if (h) h.remove();
      });
      slot.insertAdjacentHTML('beforeend', '<span class="p-hand">👆</span>');
    });
    slot.addEventListener('click', (ev) => { ev.stopPropagation(); pocketActivate(i); });
    grid.appendChild(slot);
  }
  updatePocketName(entries);

  // 아이템 메뉴 (말풍선)
  menu.innerHTML = '';
  const cur = entries[pocketUI.cursor];
  if (pocketUI.menuOpen && cur && !sell) {
    // (선물 모드도 여기서 메뉴를 띄움)
    const acts = pocketActions(cur);
    acts.forEach((a, k) => {
      const b = document.createElement('button');
      b.type = 'button'; b.textContent = a.label;
      if (k === pocketUI.menuIdx) b.classList.add('focus');
      b.addEventListener('click', (ev) => { ev.stopPropagation(); a.run(); });
      menu.appendChild(b);
    });
    menu.classList.add('show');
    const slotEl = grid.children[pocketUI.cursor];
    const blob = document.getElementById('pocket-blob');
    const br = blob.getBoundingClientRect(), sr = slotEl.getBoundingClientRect();
    let left = sr.right - br.left + 6, top = sr.top - br.top - 6;
    if (left + 170 > br.width) left = sr.left - br.left - 160;
    top = Math.min(top, br.height - acts.length * 40 - 20);
    menu.style.left = Math.max(8, left) + 'px';
    menu.style.top = Math.max(8, top) + 'px';
  } else {
    menu.classList.remove('show');
  }

  // 판매 모드 하단
  const st = document.getElementById('sell-total');
  const cf = document.getElementById('pocket-confirm');
  st.classList.toggle('show', sell);
  cf.classList.toggle('show', sell);
  document.getElementById('pocket-hint').textContent = sell ? '팔 물건을 눌러 고른 뒤 확인' : pocketUI.mode === 'gift' ? '줄 물건을 골라 주세요' : (pocketUI.pid === 2 ? '방향키·Enter로 고르기 · .로 닫기' : '방향키·E로 고르기 · B로 닫기');
  if (sell) {
    ensureShopDay();
    const total = pocketSellTotal(entries);
    document.getElementById('sell-sum').textContent = total.toLocaleString();
    document.getElementById('sell-today').textContent = (state.shopToday.soldBells || 0).toLocaleString();
    cf.disabled = total <= 0;
  }
}

function updatePocketName(entries) {
  const nameEl = document.getElementById('pocket-name');
  const e = entries[pocketUI.cursor];
  if (!e) {
    if (pocketUI.mode !== 'normal') { nameEl.classList.remove('empty'); nameEl.innerHTML = pocketUI.mode === 'sell' ? '팔 물건을 골라 주세요' : '줄 선물을 골라 주세요'; }
    else { nameEl.classList.add('empty'); nameEl.innerHTML = '&nbsp;'; }
    return;
  }
  nameEl.classList.remove('empty');
  let sub = ''; // 설명 글은 띄우지 않음 (이름·개수만)
  if (pocketUI.mode === 'sell') sub = e.category === 'tool' ? '팔 수 없음' : `${sellPriceOf(e)}벨${e.count > 1 ? ` × ${e.count}` : ''}`;
  nameEl.innerHTML = `${e.name}${e.count > 1 ? ` ×${e.count}` : ''} <span class="pn-sub">${sub}</span>`;
}

function pocketKey(k) {
  const entries = getBagEntries();
  if (pocketUI.menuOpen) {
    const acts = pocketActions(entries[pocketUI.cursor]);
    if (k === 'arrowup' || k === 'w') { pocketUI.menuIdx = (pocketUI.menuIdx + acts.length - 1) % acts.length; renderBag(); }
    else if (k === 'arrowdown' || k === 's') { pocketUI.menuIdx = (pocketUI.menuIdx + 1) % acts.length; renderBag(); }
    else if (k === 'e' || k === 'enter' || k === ' ') acts[pocketUI.menuIdx].run();
    else if (k === 'escape' || k === 'q') { pocketUI.menuOpen = false; renderBag(); }
    return true;
  }
  const c = pocketUI.cursor;
  if (k === 'arrowleft' || k === 'a') pocketUI.cursor = (c + POCKET_SLOTS - 1) % POCKET_SLOTS;
  else if (k === 'arrowright' || k === 'd') pocketUI.cursor = (c + 1) % POCKET_SLOTS;
  else if (k === 'arrowup' || k === 'w') pocketUI.cursor = (c + POCKET_SLOTS - POCKET_COLS) % POCKET_SLOTS;
  else if (k === 'arrowdown' || k === 's') pocketUI.cursor = (c + POCKET_COLS) % POCKET_SLOTS;
  else if (k === 'e' || k === 'enter' || k === ' ') { pocketActivate(c); return true; }
  else return false;
  renderBag();
  return true;
}

function updateHUD() {
  document.getElementById('bells-display').textContent = isOnline()
    ? state.pdata[LOCAL_PID].bells.toLocaleString()
    : state.coop
    ? `1P ${state.pdata[1].bells.toLocaleString()} · 2P ${state.pdata[2].bells.toLocaleString()}`
    : state.pdata[1].bells.toLocaleString();
  document.getElementById('day-display').textContent = `${state.day}일차`;
}

// 하단 '들고 있는 것' 표시 (예전 서브바 자리)
function renderSubBar() {
  const LP = isOnline() ? LOCAL_PID : 1;
  withPid(LP, () => renderHoldingPill(document.getElementById('holding-ico'), document.getElementById('holding-name')));
  const pill2 = document.getElementById('holding-pill-2');
  if (pill2) {
    const show2 = state.coop && !isOnline();
    pill2.style.display = show2 ? '' : 'none';
    document.getElementById('btn-pocket-2').style.display = show2 ? '' : 'none';
    withPid(2, () => renderHoldingPill(document.getElementById('holding-ico-2'), document.getElementById('holding-name-2')));
  }
  const rot = document.getElementById('touch-rot');
  if (rot) rot.style.display = state.pdata[LP].tool === 'decor' || state.pdata[LP].tool === 'path' ? '' : 'none';
}
function renderHoldingPill(ico, nm) {
  if (!ico || !nm) return;
  let icon = '✋', name = '빈손', sub = '';
  const tool = TOOL_ITEMS.find((t) => t.id === state.tool);
  if (tool) { icon = tool.icon; name = tool.id === 'path' && typeof pathTypeLabel === 'function' ? pathTypeLabel(pathSel(ACTIVE_PID)) : tool.name; }
  else if (state.tool === 'seed') {
    const c = CROPS[state.selectedSeed];
    icon = c.icon; name = c.name + ' 씨앗'; sub = `×${state.inventory.seeds[c.id] || 0}`;
  } else if (state.tool === 'flower' && flowerIsItem(state.selectedFlower)) {
    const it = state.inventory.harvest[state.selectedFlower];
    icon = flowerItemIcon(state.selectedFlower); name = it ? it.name : '꽃'; sub = `×${it ? it.count : 0}`;
  } else if (state.tool === 'pit') {
    const it = state.inventory.harvest[PIT_SEED.id];
    icon = PIT_SEED.icon; name = PIT_SEED.name; sub = `×${it ? it.count : 0}`;
  } else if (state.tool === 'fert' && FERTILIZERS[state.selectedFert]) {
    const F = FERTILIZERS[state.selectedFert], it = state.inventory.harvest[F.id];
    icon = F.icon; name = F.name; sub = `×${it ? it.count : 0}`;
  } else if (state.tool === 'sapling' && SAPLINGS[state.selectedSapling]) {
    const S = SAPLINGS[state.selectedSapling], it = state.inventory.harvest[S.id];
    icon = S.icon; name = S.name; sub = `×${it ? it.count : 0}`;
  } else if (state.tool === 'path' && typeof pathTypeLabel === 'function') {
    icon = '🛤️'; name = pathTypeLabel(pathSel(ACTIVE_PID));
  } else if (state.tool === 'decor') {
    const f = FURNITURE_CATALOG[state.selectedFurniture];
    icon = state.leafFurnitureMode ? '🍃' : getFurnitureIcon(f.id); name = f.name; sub = `×${state.inventory.furniture[f.id] || 0}`;
  }
  ico.textContent = icon;
  nm.innerHTML = name + (sub ? ` <span class="h-sub">${sub}</span>` : '');
}

function selectTool(tool) {
  // 씨앗/가구는 가진 것이 있어야 들 수 있음
  if (tool === 'seed' && !(state.inventory.seeds[state.selectedSeed] > 0)) {
    const has = Object.keys(CROPS).find((id) => state.inventory.seeds[id] > 0);
    if (!has) { showToast('씨앗이 없어요. 상점에서 사 오세요!'); return; }
    state.selectedSeed = has;
  }
  if (tool === 'fert') {
    const has = (id) => state.inventory.harvest[id] && state.inventory.harvest[id].count > 0;
    if (!has(state.selectedFert)) { const any = Object.keys(FERTILIZERS).find(has); if (!any) { showToast('비료가 없어요. 상점에서 사 오세요!'); return; } state.selectedFert = any; }
  }
  if (tool === 'flower' && !(state.inventory.harvest[state.selectedFlower] && state.inventory.harvest[state.selectedFlower].count > 0)) { const any = Object.keys(state.inventory.harvest).find((id) => flowerIsItem(id) && state.inventory.harvest[id].count > 0); if (!any) { showToast('🌸 심을 꽃이나 꽃씨가 없어요. 상점에서 사 와요!'); return; } state.selectedFlower = any; }
  if (tool === 'pit' && !(state.inventory.harvest[PIT_SEED.id] && state.inventory.harvest[PIT_SEED.id].count > 0)) { showToast('🕳️ 함정 씨앗이 없어요. 상점에서 사 와요!'); return; }
  if (tool === 'sapling') {
    const has = (id) => state.inventory.harvest[id] && state.inventory.harvest[id].count > 0;
    if (!has(state.selectedSapling)) { const any = Object.keys(SAPLINGS).find(has); if (!any) { showToast('묘목이 없어요. 상점에서 사 오세요!'); return; } state.selectedSapling = any; }
  }
  if (tool === 'decor' && !(state.inventory.furniture[state.selectedFurniture] > 0)) {
    const has = Object.keys(FURNITURE_CATALOG).find((id) => state.inventory.furniture[id] > 0);
    if (has) state.selectedFurniture = has;
  }
  state.tool = tool;
  document.querySelectorAll('.tool-slot').forEach((el) => {
    el.classList.toggle('active', el.dataset.tool === tool);
  });
  renderSubBar();
  SFX.ui();
}

function openShopModal() {
  document.getElementById('shop-modal').classList.add('show');
  renderShop();
  SFX.ui();
}
function closeShopModal() {
  document.getElementById('shop-modal').classList.remove('show');
}

function shopBuy(kind, id) {
  if (kind === 'ing') { shopBuyIng(id); return; } // 요리 재료 (systems/cooking.js)
  if (kind === 'wand') { // 비눗방울 막대: 한 번 사면 도구 (systems/pranks.js)
    if (hasBubbleWand()) return;
    if (state.bells < BUBBLE_WAND.price) { showToast('벨이 부족해요!'); return; }
    state.bells -= BUBBLE_WAND.price;
    addHarvestItem(BUBBLE_WAND.id, BUBBLE_WAND.name, BUBBLE_WAND.icon, 0);
    SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
    showToast('🫧 비눗방울 막대가 생겼어요! 가방 도구 칸에서 들어요');
    return;
  }
  if (kind === 'tool') { shopBuyTool(id); return; } // 도구 (systems/tutorial.js)
  if (kind === 'fseed') { shopBuyFlowerSeed(id); return; } // 꽃씨 (systems/flowers.js)
  if (kind === 'pitseed') { // 함정 씨앗 (systems/pranks.js)
    if (state.bells < PIT_SEED.price) { showToast('벨이 부족해요!'); return; }
    state.bells -= PIT_SEED.price;
    addHarvestItem(PIT_SEED.id, PIT_SEED.name, PIT_SEED.icon, Math.round(PIT_SEED.price / 2));
    SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
    return;
  }
  if (kind === 'bait') { // 떡밥 (systems/fishing.js)
    if (state.bells < BAIT_ITEM.price) { showToast('벨이 부족해요!'); return; }
    state.bells -= BAIT_ITEM.price;
    addHarvestItem(BAIT_ITEM.id, BAIT_ITEM.name, BAIT_ITEM.icon, Math.round(BAIT_ITEM.price / 2));
    SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
    return;
  }
  if (kind === 'sapling') {
    const S = SAPLINGS[id];
    if (!S) return;
    if (state.bells < S.price) { showToast('벨이 부족해요!'); return; }
    state.bells -= S.price;
    addHarvestItem(S.id, S.name, S.icon, Math.round(S.price / 2));
    SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
    return;
  }
  if (kind === 'toy') {
    if (state.bells < TOY_FIREWORK.price) { showToast('벨이 부족해요!'); return; }
    state.bells -= TOY_FIREWORK.price;
    addHarvestItem(TOY_FIREWORK.id, TOY_FIREWORK.name, TOY_FIREWORK.icon, Math.round(TOY_FIREWORK.price / 2));
    SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
    return;
  }
  if (kind === 'fert') {
    const F = FERTILIZERS[id];
    if (state.bells < F.price) { showToast('벨이 부족해요!'); return; }
    state.bells -= F.price;
    addHarvestItem(F.id, F.name, F.icon, Math.round(F.price / 2));
    SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
    return;
  }
  if (kind === 'seed' && !inSeason(id, state.day)) { showToast(`${CROPS[id].name} 씨앗은 ${seasonsText(CROPS[id])}에 팔아요`); return; }
  const price = kind === 'seed' ? CROPS[id].seedPrice : FURNITURE_CATALOG[id].price;
  if (state.bells < price) { showToast('벨이 부족해요!'); return; }
  const needs = kind === 'furniture' && FURNITURE_CATALOG[id].needs;
  if (needs) {
    for (const k in needs) { const it = state.inventory.harvest[k]; if (!it || it.count < needs[k]) { showToast('⭐ 별의 조각이 모자라요! 별똥별에 소원을 빌어 모아 봐요'); return; } }
    for (const k in needs) state.inventory.harvest[k].count -= needs[k];
  }
  state.bells -= price;
  const bag = kind === 'seed' ? state.inventory.seeds : state.inventory.furniture;
  bag[id] = (bag[id] || 0) + 1;
  SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
}

function renderShop() {
  if (typeof NET !== 'undefined' && NET.remote) return;
  const body = document.getElementById('shop-body');
  body.innerHTML = '';
  document.querySelectorAll('[data-shop-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.shopTab === state.shopTab);
  });

  if (state.shopTab === 'seeds') {
    renderToolShop(body); // 아직 없는 도구 (systems/tutorial.js)
    const S = seasonOf(state.day);
    const head = document.createElement('div');
    head.className = 'shop-desc'; head.style.cssText = 'font-weight:800;color:#6e5b47;';
    head.textContent = `${SEASONS[S].icon} ${SEASONS[S].name} 제철 씨앗 · 계절이 바뀌면 제철이 아닌 작물은 시들어요`;
    body.appendChild(head);
    Object.values(CROPS).filter((c) => c.seasons.includes(S)).forEach((c) => {
      const owned = state.inventory.seeds[c.id] || 0;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `
        <div class="shop-info">
          <div class="shop-icon">${c.icon}</div>
          <div>
            <div class="shop-name">${c.name} 씨앗 <span style="color:#6e5b47;font-size:12px;">(보유 ${owned}개)</span></div>
            <div class="shop-desc">${seedDesc(c)}</div>
          </div>
        </div>
        <button class="shop-btn" type="button" ${state.bells < c.seedPrice ? 'disabled' : ''}>${c.seedPrice}벨 구매</button>
      `;
      row.querySelector('button').addEventListener('click', () => shopBuy('seed', c.id));
      body.appendChild(row);
    });
    Object.values(FERTILIZERS).forEach((F) => {
      const owned = state.inventory.harvest[F.id] ? state.inventory.harvest[F.id].count : 0;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `
        <div class="shop-info">
          <div class="shop-icon">${F.icon}</div>
          <div>
            <div class="shop-name">${F.name} <span style="color:#6e5b47;font-size:12px;">(보유 ${owned}개)</span></div>
            <div class="shop-desc">${F.desc}</div>
          </div>
        </div>
        <button class="shop-btn" type="button" ${state.bells < F.price ? 'disabled' : ''}>${F.price}벨 구매</button>`;
      row.querySelector('button').addEventListener('click', () => shopBuy('fert', F.id));
      body.appendChild(row);
    });
    { // 🎆 폭죽 (systems/toys.js)
      const F = TOY_FIREWORK, owned = state.inventory.harvest[F.id] ? state.inventory.harvest[F.id].count : 0;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `
        <div class="shop-info">
          <div class="shop-icon">${F.icon}</div>
          <div>
            <div class="shop-name">${F.name} <span style="color:#6e5b47;font-size:12px;">(보유 ${owned}개)</span></div>
            <div class="shop-desc">${F.desc}</div>
          </div>
        </div>
        <button class="shop-btn" type="button" ${state.bells < F.price ? 'disabled' : ''}>${F.price}벨 구매</button>`;
      row.querySelector('button').addEventListener('click', () => shopBuy('toy', F.id));
      body.appendChild(row);
    }
    if (!hasBubbleWand()) { // 🫧 비눗방울 막대 (systems/pranks.js)
      const F = BUBBLE_WAND;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<div class="shop-info"><div class="shop-icon">${F.icon}</div><div><div class="shop-name">${F.name}</div><div class="shop-desc">${F.desc}</div></div></div>
        <button class="shop-btn" type="button" ${state.bells < F.price ? 'disabled' : ''}>${F.price}벨</button>`;
      row.querySelector('button').addEventListener('click', () => shopBuy('wand', F.id));
      body.appendChild(row);
    }
    { // 🕳️ 함정 씨앗 (systems/pranks.js)
      const F = PIT_SEED, owned = state.inventory.harvest[F.id] ? state.inventory.harvest[F.id].count : 0;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<div class="shop-info"><div class="shop-icon">${F.icon}</div><div><div class="shop-name">${F.name} <span style="color:#6e5b47;font-size:12px;">(${owned}개)</span></div><div class="shop-desc">${F.desc}</div></div></div>
        <button class="shop-btn" type="button" ${state.bells < F.price ? 'disabled' : ''}>${F.price}벨</button>`;
      row.querySelector('button').addEventListener('click', () => shopBuy('pitseed', F.id));
      body.appendChild(row);
    }
    { // 🪱 떡밥 (systems/fishing.js)
      const F = BAIT_ITEM, owned = state.inventory.harvest[F.id] ? state.inventory.harvest[F.id].count : 0;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `<div class="shop-info"><div class="shop-icon">${F.icon}</div><div><div class="shop-name">${F.name} <span style="color:#6e5b47;font-size:12px;">(${owned}개)</span></div><div class="shop-desc">${F.desc}</div></div></div>
        <button class="shop-btn" type="button" ${state.bells < F.price ? 'disabled' : ''}>${F.price}벨</button>`;
      row.querySelector('button').addEventListener('click', () => shopBuy('bait', F.id));
      body.appendChild(row);
    }
    // 묘목: 도끼로 벤 자리나 빈 땅에 심기
    Object.values(SAPLINGS).forEach((S) => {
      const owned = state.inventory.harvest[S.id] ? state.inventory.harvest[S.id].count : 0;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `
        <div class="shop-info">
          <div class="shop-icon">${S.icon}</div>
          <div>
            <div class="shop-name">${S.name} <span style="color:#6e5b47;font-size:12px;">(보유 ${owned}개)</span></div>
            <div class="shop-desc">${S.desc}</div>
          </div>
        </div>
        <button class="shop-btn" type="button" ${state.bells < S.price ? 'disabled' : ''}>${S.price}벨 구매</button>`;
      row.querySelector('button').addEventListener('click', () => shopBuy('sapling', S.id));
      body.appendChild(row);
    });
    renderFlowerSeedShop(body); // 꽃씨 (systems/flowers.js)
  } else if (state.shopTab === 'ing') {
    renderIngShop(body); // 요리 기본 재료 (systems/cooking.js)
  } else if (state.shopTab === 'furniture') {
    // [2인] 약속의 반지: 호감도 '특별한 사이'부터
    {
      const lv = bondLevel();
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.style.background = '#fff4f6';
      const can = lv >= 4 && !state.bond.couple;
      row.innerHTML = `
        <div class="shop-info"><div class="shop-icon">💍</div><div>
          <div class="shop-name">약속의 반지</div>
          <div class="shop-desc">${state.bond.couple ? '두 사람은 이미 커플이에요 💕' : lv >= 4 ? '소셜 메뉴의 \'반지 주기\'로 건네요' : '호감도 Lv4 \'특별한 사이\'부터 살 수 있어요'}</div>
        </div></div>
        <button class="shop-btn" type="button" ${can && state.bells >= RING_PRICE ? '' : 'disabled'}>${RING_PRICE.toLocaleString()}벨 구매</button>`;
      row.querySelector('button').addEventListener('click', buyRing);
      body.appendChild(row);
    }
    Object.values(FURNITURE_CATALOG).filter((f) => !f.limited).forEach((f) => {
      const owned = state.inventory.furniture[f.id] || 0;
      const row = document.createElement('div');
      row.className = 'shop-row';
      row.innerHTML = `
        <div class="shop-info">
          <div class="shop-icon">${getFurnitureIcon(f.id)}</div>
          <div>
            <div class="shop-name">${f.name} <span style="color:#6e5b47;font-size:12px;">(보유 ${owned}개)</span></div>
            <div class="shop-desc">${f.desc}</div>
          </div>
        </div>
        <button class="shop-btn" type="button" ${state.bells < f.price || (f.needs && Object.keys(f.needs).some((k) => !state.inventory.harvest[k] || state.inventory.harvest[k].count < f.needs[k])) ? 'disabled' : ''}>${f.price}벨 구매</button>
      `;
      row.querySelector('button').addEventListener('click', () => shopBuy('furniture', f.id));
      body.appendChild(row);
    });
  } else {
    body.innerHTML = '<div style="text-align:center;padding:26px 10px;color:#6e5b47;font-weight:700;">팔 물건은 주머니에서 골라요.<br><span style="font-size:12px;font-weight:600;">수확물·물고기는 제값, 가구·씨앗은 절반 값에 팔려요.</span></div>';
    const b = document.createElement('button');
    b.className = 'shop-btn'; b.type = 'button'; b.textContent = '🎒 주머니 열어서 팔기';
    b.style.cssText = 'display:block;margin:0 auto 18px;';
    b.addEventListener('click', () => { closeShopModal(); openBagModal('sell'); });
    body.appendChild(b);
  }
}
