// ============================================================================
// [책상] 작업 책상 · 소품 슬롯 · 책상 시점 · 몰래 두고 가기
//
//  - 원목 작업 책상(1인) · 나란히 2인 책상: 의자마다 소품 칸 4개 (왼쪽 · 오른쪽 · 안쪽 · 조명)
//    칸은 정해진 자리라서 소품이 서로 겹치지 않음
//  - 소품을 손에 들고 책상 앞에서 E → 그 자리 빈 칸에 올려둠
//    친구가 앉아 있는 자리에 올리면 '몰래 두기' → 포장된 상자로 놓였다가 친구가 집중을 마치면 풀림
//  - 책상에 앉으면 책상 시점(건너편 비스듬히 위)으로 바뀌고 🖊️ 책상 꾸미기(G)로 칸을 정리
//  - 탁상시계: 앉은 사람의 집중 타이머 (안 하면 현재 시각)
//  - 소품 하나당 집중 보상 벨 +10%
//  - 누가 앉아 있거나 소품이 있으면 책상을 치울 수 없음
//  - 저장: state.desks[키] = { s: [[칸0..칸3], ...의자별] }, 키 = 'o:x,z'(밖) · '1P:x,z'(집 안, 방 기준 좌표)
//    온라인은 방장이 정하고(netRpc 'desk') 상태 묶음(desks)으로 손님에게 감
// ============================================================================
const DESK_TYPES = {
  desk: { seats: [0], w: 1.75 },
  desk2: { seats: [-0.82, 0.82], w: 3.3 }
};
const DESK_TOP = 0.76;       // 책상 윗면 높이 (머리 큰 2등신: 앉은 어깨 높이쯤이어야 손이 책상에 닿음)
const DESK_CHAIR_Z = 0.7;    // 의자 자리 (책상 중심에서 +z 쪽, 팔이 짧아서 바짝 붙임)
const DESK_SEAT_Y = 0.62;    // 의자 방석 높이 (= 앉은 엉덩이 높이)
const DESK_SLOTS = [
  { name: '왼쪽', icon: '◀', x: -0.6, z: 0.12, max: 0.34 },
  { name: '오른쪽', icon: '▶', x: 0.6, z: 0.12, max: 0.34 },
  { name: '안쪽', icon: '▲', x: -0.42, z: -0.27, max: 0.32 },
  { name: '조명', icon: '💡', x: 0.5, z: -0.27, max: 0.4, lamp: true }
];
const DESK_CRAFTS = {
  mini_tank: { test: (id) => /^fish_/.test(id), label: '🐠 미니 어항 만들기 (책상 소품)', done: '🐠 미니 어항을 만들었어요! 책상에 올려 보세요' },
  shell_weight: { test: (id) => /^shell_(pearl|conch)$/.test(id), label: '🐚 조개 문진 만들기 (책상 소품)', done: '🐚 조개 문진을 만들었어요! 책상에 올려 보세요' }
};
const DESK_FIGURE_AT = 8; // 도감 몇 종이면 물고기 피규어

const DESK = { cam: true, camOn: false, camPos: new THREE.Vector3(), look: new THREE.Vector3(), _v: new THREE.Vector3(), t: 0, sel: -1 };
try { DESK.cam = localStorage.getItem('cozy-desk-cam') !== '0'; } catch (e) {}

// ---------------------------------------------------------------- 지금 장소의 책상들
function deskWhere() {
  if (state.insideHouse) return state.insideHouse;
  if (state.insideMuseum || state.insideShop) return null;
  return 'o';
}
function deskList() {
  const w = deskWhere();
  if (!w) return [];
  const out = [];
  if (w === 'o') {
    state.placedFurniture.forEach((f) => { if (DESK_TYPES[f.type]) out.push({ f, key: `o:${f.x},${f.z}`, wx: f.x, wz: f.z, y: groundHeightAt(f.x, f.z), rot: f.rot || 0 }); });
  } else {
    state.houses[w].furniture.forEach((f) => { if (DESK_TYPES[f.type]) out.push({ f, key: `${w}:${f.x},${f.z}`, wx: INTERIOR_ORIGIN.x + f.x, wz: INTERIOR_ORIGIN.z + f.z, y: 0, rot: f.rot || 0 }); });
  }
  return out;
}
function deskKeyFor(f, where) { return `${where}:${f.x},${f.z}`; }
function deskLocal(d, lx, lz) {
  const c = Math.cos(d.rot), s = Math.sin(d.rot);
  return { x: d.wx + c * lx + s * lz, z: d.wz - s * lx + c * lz };
}
const DESK_EMPTY_ROW = [null, null, null, null];
function deskRow(key, seat) { const d = state.desks && state.desks[key]; return (d && d.s && d.s[seat]) || DESK_EMPTY_ROW; }
function deskRowW(key, type, seat) {
  if (!state.desks || typeof state.desks !== 'object') state.desks = {};
  const d = state.desks[key] || (state.desks[key] = { s: [] });
  while (d.s.length < DESK_TYPES[type].seats.length) d.s.push([null, null, null, null]);
  return d.s[seat];
}
function deskTrim(key) {
  const d = state.desks[key];
  if (d && d.s.every((row) => row.every((x) => !x))) delete state.desks[key];
}
function deskOccupant(key, seat) {
  return players.find((p) => p.visible && p.sit && p.sit.desk === key && p.sit.slot === seat) || null;
}
function deskFits(itemId, k) {
  const C = FURNITURE_CATALOG[itemId];
  if (!C || !C.desk) return false;
  return !DESK_SLOTS[k].lamp || C.desk === 'lamp';
}
function deskOf(p) { return p && p.sit && p.sit.desk ? deskList().find((d) => d.key === p.sit.desk) || null : null; }
// 집중 보상 보너스: 내 자리의 소품 수 (아직 포장된 선물은 빼고)
function deskItemCount(pid) {
  const p = players[pid - 1];
  if (!p || !p.sit || !p.sit.desk) return 0;
  return deskRow(p.sit.desk, p.sit.slot).filter((x) => x && !x.g).length;
}
// 치우기 막기: 앉은 사람이 있거나 소품이 있으면 true (안내도 띄움)
function deskBlockRemove(f, where) {
  if (!DESK_TYPES[f.type]) return false;
  const key = deskKeyFor(f, where);
  if (players.some((p) => p.sit && p.sit.desk === key)) { showToast('🪑 누가 앉아 있는 책상은 치울 수 없어요'); return true; }
  if (state.desks && state.desks[key]) { showToast('🖊️ 책상 위 소품을 먼저 주머니로 옮겨 주세요'); return true; }
  return false;
}

// ---------------------------------------------------------------- 앉기 (systems/bench.js에서 부름)
function deskSeatTarget(p) {
  if (state.tool === 'decor') return null;
  let best = null, bd = 1.8;
  deskList().forEach((d) => {
    DESK_TYPES[d.f.type].seats.forEach((lx, i) => {
      const o = deskOccupant(d.key, i);
      if (o && o !== p) return;
      const w = deskLocal(d, lx, DESK_CHAIR_Z);
      const dd = dist2D(p.x, p.z, w.x, w.z);
      if (dd < bd) { bd = dd; best = { desk: d.key, d, f: d.f, slot: i, w, y: d.y + DESK_SEAT_Y }; }
    });
  });
  return best;
}
function deskSit(p, t) {
  actorSit(p, t.w.x, t.w.z, t.d.rot + Math.PI, t.y);
  p.sit.desk = t.desk; p.sit.slot = t.slot; p.sit.furn = t.f;
  SFX.place();
  const o = players.find((q) => q !== p && q.visible && q.sit && q.sit.desk === t.desk);
  if (o) {
    setBubble(1, '☺️', 1.8); setBubble(2, '☺️', 1.8);
    spawnHeartBurst(p, 6); spawnHeartBurst(o, 6);
    if (typeof addBond === 'function') addBond('bench', 4, 8);
  }
  if (focusIsLocal(p.id) && p.id === focusLocalPid()) {
    const n = deskItemCount(p.id);
    showToast(`🖥️ 책상에 앉았어요 · 🖊️ 꾸미기 (G)${n ? ` · 소품 ${n}개로 집중 보상 +${n * 10}%` : ''}`);
  }
}

// ---------------------------------------------------------------- 소품 올리기 · 가져오기
function deskOp(pid, op, key, seat, k, itemId) {
  if (isGuest()) { netRpc('desk', [op, key, seat, k, itemId || null]); return; }
  const d = deskList().find((x) => x.key === key);
  if (!d) return;
  const T = DESK_TYPES[d.f.type];
  if (!(seat >= 0 && seat < T.seats.length && k >= 0 && k < 4)) return;
  withPid(pid, () => {
    const row = deskRowW(key, d.f.type, seat);
    if (op === 'put') {
      const C = FURNITURE_CATALOG[itemId];
      if (!C) return;
      if (row[k]) { showToast('그 칸엔 이미 소품이 있어요'); return; }
      if (!deskFits(itemId, k)) { showToast(DESK_SLOTS[k].lamp ? '💡 조명 칸에는 조명만 놓을 수 있어요' : '책상에 올릴 수 없는 가구예요'); return; }
      if ((state.inventory.furniture[itemId] || 0) <= 0) { showToast('주머니에 없어요'); return; }
      state.inventory.furniture[itemId] -= 1;
      const occ = deskOccupant(key, seat);
      const gift = !!(occ && occ.id !== pid);
      row[k] = { id: itemId, by: pid, g: gift ? 1 : 0 };
      if (gift) statInc('gifts');
      SFX.place();
      const at = deskLocal(d, T.seats[seat] + DESK_SLOTS[k].x, DESK_SLOTS[k].z);
      spawnBurst(at.x, d.y + DESK_TOP + 0.2, at.z, gift ? 0xffb6d5 : 0xfff0b5, 6);
      if (gift) showToast(`🤫 ${occ.id}P 책상에 ${C.icon} ${C.name}을(를) 몰래 두었어요. 집중을 마치면 발견할 거예요`);
      else showToast(`✨ 책상 ${DESK_SLOTS[k].name} 칸에 ${C.icon} ${C.name}을(를) 놓았어요`);
      if (state.tool === 'decor' && state.selectedFurniture === itemId && (state.inventory.furniture[itemId] || 0) <= 0) state.tool = 'none';
    } else if (op === 'take') {
      const it = row[k];
      if (!it) return;
      row[k] = null;
      state.inventory.furniture[it.id] = (state.inventory.furniture[it.id] || 0) + 1;
      SFX.pickup();
      const C = FURNITURE_CATALOG[it.id];
      showToast(`🍃 ${C ? C.icon + ' ' + C.name : '소품'}을(를) 주머니에 넣었어요`);
    }
    deskTrim(key);
    renderSubBar(); updateHUD(); saveGame();
  });
  renderDeskUI();
}

// 소품을 들고 책상 앞에서 E
function deskPlaceTarget(p) {
  if (state.tool !== 'decor') return null;
  const C = FURNITURE_CATALOG[state.selectedFurniture];
  if (!C || !C.desk || (state.inventory.furniture[C.id] || 0) <= 0) return null;
  let best = null, bd = 2.0;
  deskList().forEach((d) => DESK_TYPES[d.f.type].seats.forEach((lx, i) => {
    const w = deskLocal(d, lx, 0.1);
    const dd = dist2D(p.x, p.z, w.x, w.z);
    if (dd < bd) { bd = dd; best = { d, seat: i }; }
  }));
  if (!best) return null;
  const row = deskRow(best.d.key, best.seat);
  const order = C.desk === 'lamp' ? [3, 0, 1, 2] : [0, 1, 2];
  const k = order.find((i) => !row[i]);
  best.k = k === undefined ? -1 : k;
  best.C = C;
  best.occ = deskOccupant(best.d.key, best.seat);
  return best;
}
function deskPlacePrompt(p) {
  const t = deskPlaceTarget(p);
  if (!t) return '';
  if (t.k < 0) return '이 자리는 소품 칸이 가득 찼어요';
  if (t.occ && t.occ.id !== p.id) return `🤫 ${t.occ.id}P 책상에 ${t.C.icon} 몰래 두기`;
  return `책상에 ${t.C.icon} ${t.C.name} 올려두기`;
}
function tryDeskPlaceAction(p) {
  const t = deskPlaceTarget(p);
  if (!t) return false;
  if (t.k < 0) { showToast('빈 칸이 없어요. 앉아서 🖊️ 책상 꾸미기로 정리해 보세요'); return true; }
  p.swingTimer = 0.25;
  deskOp(p.id, 'put', t.d.key, t.seat, t.k, t.C.id);
  return true;
}

// 몰래 둔 선물: 앉은 사람이 집중 중이 아니면 풀림 (방장·혼자 하기에서만 판단)
function deskRevealGifts() {
  if (isGuest()) return;
  players.forEach((p) => {
    if (!p.visible || !p.sit || !p.sit.desk) return;
    const row = deskRow(p.sit.desk, p.sit.slot);
    const s = focusStatusOf(p.id);
    if (s && !s.paused && (s.mode === 'focus' || s.mode === 'watch')) return;
    row.forEach((it) => {
      if (!it || !it.g) return;
      it.g = 0;
      const C = FURNITURE_CATALOG[it.id] || { icon: '🎁', name: '선물' };
      setBubble(p.id, '💝', 2.6);
      const giver = players[it.by - 1];
      if (giver && giver.visible) setBubble(it.by, '☺️', 2.2);
      spawnHeartBurst(p, 8);
      spawnBurst(p.x, (p.sit.y || 0) + 1.2, p.z, 0xff8fb8, 12);
      SFX.harvest();
      if (typeof addBond === 'function') addBond('gift', 6, 24, true);
      const msg = `💝 ${it.by}P가 책상에 ${C.icon} ${C.name}을(를) 몰래 두고 갔어요!`;
      if (typeof netToastFor === 'function' && isOnline()) netToastFor(p.id, msg); else showToast(msg);
      saveGame();
    });
  });
}

// 주머니: 물고기 → 미니 어항, 조개 → 문진
function deskCraft(kind, itemId) {
  if (isGuest()) { netRpc('deskCraft', [kind, itemId]); return; }
  const C = DESK_CRAFTS[kind];
  const it = state.inventory.harvest[itemId];
  if (!C || !it || it.count <= 0 || !C.test(itemId)) return;
  it.count -= 1;
  state.inventory.furniture[kind] = (state.inventory.furniture[kind] || 0) + 1;
  SFX.place(); renderSubBar(); saveGame();
  showToast(C.done);
}
// 도감 보상: 물고기 8종을 처음 채우면 피규어 (섬마다 한 번, 낚은 사람 주머니로)
function deskDexPrize() {
  if (!state.deskPrize || typeof state.deskPrize !== 'object') state.deskPrize = {};
  if (state.deskPrize.fig) return;
  const n = Object.values(state.fishDex || {}).filter((x) => x && x.n > 0).length;
  if (n < DESK_FIGURE_AT) return;
  state.deskPrize.fig = 1;
  state.inventory.furniture.fish_figure = (state.inventory.furniture.fish_figure || 0) + 1;
  setTimeout(() => showToast(`🏆 도감 ${DESK_FIGURE_AT}종 달성! 책상 소품 '물고기 피규어'를 받았어요`), 1800);
}

// 테스트 선물 (섬마다 한 번): 1P 주머니에 2인 책상, 둘 다 소품 3개
function grantDeskTestKit() {
  if (isGuest()) return;
  if (!state.deskPrize || typeof state.deskPrize !== 'object') state.deskPrize = {};
  if (state.deskPrize.kit) return;
  state.deskPrize.kit = 1;
  [1, 2].forEach((pid) => withPid(pid, () => {
    const F = state.inventory.furniture;
    if (pid === 1) F.desk2 = (F.desk2 || 0) + 1;
    ['desk_mug', 'desk_plant', 'desk_lamp'].forEach((id) => { F[id] = (F[id] || 0) + 1; });
  }));
  setTimeout(() => showToast('🎁 테스트 선물! 1P 주머니에 나란히 2인 책상, 둘 다 머그컵·다육이·탁상 램프를 넣어 뒀어요'), 2500);
  renderSubBar(); saveGame();
}

// ---------------------------------------------------------------- 3D: 책상 · 의자 · 탁상시계 · 소품
function deskClockFace() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const tex = new THREE.CanvasTexture(c);
  const mat = applyCurveShader(new THREE.MeshBasicMaterial({ map: tex }));
  return { c, ctx: c.getContext('2d'), tex, mat, txt: '' };
}
function drawDeskClock(cl, txt, mode) {
  const sig = txt + '|' + mode;
  if (cl.txt === sig) return;
  cl.txt = sig;
  const x = cl.ctx;
  x.fillStyle = mode === 'focus' ? '#e0584b' : mode === 'rest' ? '#4f9b6a' : '#3d3b4a';
  x.fillRect(0, 0, 128, 64);
  x.fillStyle = '#fff7e6';
  x.font = `bold ${txt.length > 5 ? 30 : 40}px monospace`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, 64, 35);
  cl.tex.needsUpdate = true;
}
function buildDeskMesh(type) {
  const T = DESK_TYPES[type];
  const g = new THREE.Group();
  const wood = makeMat(0xc58d53), dark = makeMat(0x9a6a3c);
  const top = new THREE.Mesh(new THREE.BoxGeometry(T.w, 0.1, 0.95), wood);
  top.position.y = DESK_TOP - 0.05; top.castShadow = true; top.receiveShadow = true;
  g.add(top);
  const hx = T.w / 2 - 0.09, legH = DESK_TOP - 0.1;
  [[-hx, -0.39], [hx, -0.39], [-hx, 0.39], [hx, 0.39]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, legH, 0.1), dark);
    leg.position.set(x, legH / 2, z); g.add(leg);
  });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(T.w - 0.2, 0.34, 0.04), dark);
  panel.position.set(0, DESK_TOP - 0.27, -0.4); g.add(panel);
  const clocks = [];
  const cushions = [0xf2a7a0, 0x9fc8e8];
  T.seats.forEach((lx, i) => {
    // 의자 (등받이는 앉은 사람 뒤쪽 = +z)
    const chair = new THREE.Group();
    const cw = makeMat(0xb07a46);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.07, 0.56), cw);
    seat.position.y = DESK_SEAT_Y - 0.06;
    const cushion = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.48), makeMat(cushions[i % 2]));
    cushion.position.y = DESK_SEAT_Y - 0.01;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.5, 0.06), cw);
    back.position.set(0, DESK_SEAT_Y + 0.3, 0.29);
    chair.add(seat, cushion, back);
    [[-0.26, -0.22], [0.26, -0.22], [-0.26, 0.24], [0.26, 0.24]].forEach(([x, z]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, DESK_SEAT_Y - 0.09, 0.06), dark);
      leg.position.set(x, (DESK_SEAT_Y - 0.09) / 2, z); chair.add(leg);
    });
    chair.position.set(lx, 0, DESK_CHAIR_Z);
    g.add(chair);
    // 탁상시계 (앉은 사람 쪽 +z를 봄)
    const cl = deskClockFace();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.08), makeMat(0xfff1dc));
    body.position.set(lx + 0.04, DESK_TOP + 0.12, -0.3);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.12), dark);
    foot.position.set(lx + 0.04, DESK_TOP + 0.015, -0.3);
    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.14), cl.mat);
    face.position.set(lx + 0.04, DESK_TOP + 0.12, -0.255);
    const face2 = new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.14), cl.mat); // 건너편(책상 시점 카메라)에서도 보이게
    face2.position.set(lx + 0.04, DESK_TOP + 0.12, -0.345); face2.rotation.y = Math.PI;
    g.add(body, foot, face, face2);
    drawDeskClock(cl, '--:--', 'idle');
    clocks.push(cl);
  });
  g.userData.deskClocks = clocks;
  return g;
}
// 책상 소품 (바닥에 놓아도 귀엽게)
function buildDeskItemMesh(type) {
  const g = new THREE.Group();
  if (type === 'desk_mug') {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.3, 14), makeMat(0xfff4e6));
    cup.position.y = 0.15;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.162, 0.07, 14), makeMat(0x7fb7d9));
    band.position.y = 0.17;
    const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.01, 14), makeMat(0x7a4a2a));
    coffee.position.y = 0.29;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.025, 6, 12), makeMat(0xfff4e6));
    handle.position.set(0.17, 0.16, 0); handle.rotation.y = 0;
    g.add(cup, band, coffee, handle);
  } else if (type === 'desk_plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.2, 10), makeMat(0xd9824e));
    pot.position.y = 0.1;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 10), makeMat(0x5c3c24));
    soil.position.y = 0.2;
    g.add(pot, soil);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.07, 7, 5), makeMat(i % 2 ? 0x7cc492 : 0x5aa874));
      leaf.scale.set(0.8, 1.6, 0.5);
      leaf.position.set(Math.cos(a) * 0.07, 0.29, Math.sin(a) * 0.07);
      leaf.rotation.z = Math.cos(a) * 0.5; leaf.rotation.x = -Math.sin(a) * 0.5;
      g.add(leaf);
    }
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.045, 7, 5), makeMat(0xffa3b5));
    bud.position.y = 0.37; g.add(bud);
  } else if (type === 'desk_books') {
    [[0x4f7d96, 0.02, 0.05], [0xd9534a, -0.03, -0.12], [0xf2c94c, 0.04, 0.2]].forEach(([c, dx, r], i) => {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.09, 0.3), makeMat(c));
      b.position.set(dx, 0.045 + i * 0.09, 0); b.rotation.y = r;
      const pg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.07, 0.28), makeMat(0xfffbef));
      pg.position.set(dx + 0.012, 0.045 + i * 0.09, 0); pg.rotation.y = r;
      g.add(b, pg);
    });
  } else if (type === 'desk_lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.06, 12), makeMat(0x5ec2a6));
    base.position.y = 0.03;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 6), makeMat(0xf4efe4));
    stem.position.y = 0.27;
    const shade = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(0x5ec2a6, { side: THREE.DoubleSide }));
    shade.position.y = 0.5;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), glowMat(0xfff1b8));
    bulb.position.y = 0.48;
    g.add(base, stem, shade, bulb);
  } else if (type === 'mini_tank') {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.3), makeMat(0xcfeef7, { transparent: true, opacity: 0.35 }));
    glass.position.y = 0.19;
    const water = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.26), makeMat(0x6cc3e8, { transparent: true, opacity: 0.5 }));
    water.position.y = 0.16;
    const sand = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.26), makeMat(0xf0dca8));
    sand.position.y = 0.04;
    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.03, 0.32), makeMat(0x3d4a5a));
    rim.position.y = 0.36;
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), makeMat(0xff8a3d));
    fish.scale.set(1.6, 1, 0.6); fish.position.set(0.05, 0.19, 0);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 4), makeMat(0xff8a3d));
    tail.rotation.z = Math.PI / 2; tail.position.set(-0.05, 0.19, 0);
    const weed = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 5), makeMat(0x4f9b3a));
    weed.position.set(-0.15, 0.13, 0.04);
    g.add(sand, water, fish, tail, weed, glass, rim);
  } else if (type === 'shell_weight') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(0xffc6d9));
    shell.scale.set(1, 0.45, 0.85);
    g.add(shell);
    for (let i = 0; i < 5; i++) {
      const a = -0.9 + i * 0.45;
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.2), makeMat(0xe89ab4));
      rib.position.set(Math.sin(a) * 0.1, 0.07, Math.cos(a) * 0.1 - 0.02); rib.rotation.y = a;
      g.add(rib);
    }
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), makeMat(0xfffaf0));
    pearl.position.set(0, 0.03, 0.17); g.add(pearl);
  } else if (type === 'fish_figure') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.08, 12), makeMat(0x8d5b32));
    base.position.y = 0.04;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.16, 6), makeMat(0xd9a64a));
    post.position.y = 0.16;
    const fish = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), makeMat(0xf2c94c));
    fish.scale.set(1.7, 1, 0.55); fish.position.y = 0.32; fish.rotation.z = 0.25;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 4), makeMat(0xf2c94c));
    tail.rotation.z = Math.PI / 2 + 0.25; tail.position.set(-0.24, 0.27, 0);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), makeMat(0x2a2a2a));
    eye.position.set(0.14, 0.36, 0.06);
    g.add(base, post, fish, tail, eye);
  } else return null;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// farm-furniture.js의 buildFurnitureMesh가 먼저 물어봄
function deskBuildMesh(type) {
  if (DESK_TYPES[type]) return buildDeskMesh(type);
  return buildDeskItemMesh(type);
}
// 소품을 칸 크기에 맞춰 줄이고 책상 위에 올림 (조명 광원은 뺌: 빛은 발광 재질로)
function deskFitMesh(m, slot) {
  const lights = [];
  m.traverse((o) => { if (o.isLight) lights.push(o); });
  lights.forEach((l) => { if (l.parent) l.parent.remove(l); const i = state.nightLights.indexOf(l); if (i >= 0) state.nightLights.splice(i, 1); });
  m.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(m);
  const sx = box.max.x - box.min.x, sy = box.max.y - box.min.y, sz = box.max.z - box.min.z;
  const k = Math.min(slot.max / Math.max(sx, sz, 0.01), (slot.lamp ? 0.62 : 0.44) / Math.max(sy, 0.01), 1.2);
  m.scale.multiplyScalar(k);
  m.position.set(slot.x - (box.min.x + box.max.x) / 2 * k, DESK_TOP - box.min.y * k, slot.z - (box.min.z + box.max.z) / 2 * k);
  return m;
}
function deskRefreshMesh(d) {
  const mesh = d.f.mesh;
  if (!mesh) return;
  const data = (state.desks && state.desks[d.key]) || null;
  const sig = JSON.stringify(data);
  if (mesh.userData.deskSig === sig) return;
  mesh.userData.deskSig = sig;
  let g = mesh.userData.deskItems;
  if (!g) { g = new THREE.Group(); mesh.add(g); mesh.userData.deskItems = g; }
  while (g.children.length) { const c = g.children[g.children.length - 1]; g.remove(c); disposeGeometries(c); }
  if (!data) return;
  DESK_TYPES[d.f.type].seats.forEach((lx, si) => {
    (data.s[si] || []).forEach((it, k) => {
      if (!it || !FURNITURE_CATALOG[it.id]) return;
      const S = DESK_SLOTS[k];
      const slot = { x: lx + S.x, z: S.z, max: S.max, lamp: S.lamp };
      const src = it.g ? buildGiftBoxMesh(it.by) : buildFurnitureMesh(it.id);
      g.add(deskFitMesh(src, it.g ? { x: slot.x, z: slot.z, max: 0.26 } : slot));
    });
  });
}

// ---------------------------------------------------------------- 매 프레임
function tickDesk(dt) {
  DESK.t -= dt;
  if (DESK.t > 0) return;
  DESK.t = 0.25;
  const now = new Date();
  const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
  deskList().forEach((d) => {
    deskRefreshMesh(d);
    const cls = d.f.mesh && d.f.mesh.userData.deskClocks;
    if (!cls) return;
    cls.forEach((cl, i) => {
      const o = deskOccupant(d.key, i);
      const s = o ? focusStatusOf(o.id) : null;
      if (s && (s.mode === 'focus' || s.mode === 'watch' || s.mode === 'rest')) drawDeskClock(cl, fmtClock(s.remain), s.mode === 'rest' ? 'rest' : 'focus');
      else drawDeskClock(cl, hhmm, 'idle');
    });
  });
  deskRevealGifts();
  renderDeskChip();
}

// 책상 시점: 책상 건너편 비스듬히 위에서 내려다봄 (main-loop에서 부름, 미니 뷰·하늘 보기가 우선)
function deskViewCamera(dt) {
  const p = players && players[focusLocalPid() - 1];
  const sky = typeof SKYN !== 'undefined' && SKYN.view;
  const d = DESK.cam && !state.miniView && !title.on && !sky ? deskOf(p) : null;
  if (!d) { DESK.camOn = false; return; }
  const lx = DESK_TYPES[d.f.type].seats[p.sit.slot] || 0;
  const side = lx > 0 ? 1 : -1; // 조명 칸(오른쪽 안)이 가리지 않게 기본은 왼쪽에서
  // 책상 건너편 비스듬히 위에서: 얼굴 · 책상 위 · 소품이 한 화면에 (어깨 너머는 큰 머리에 가려짐)
  const goal = deskLocal(d, lx + side * 1.7, -3.0);
  const look = deskLocal(d, lx + side * 0.1, 0.42);
  if (!DESK.camOn) {
    DESK.camOn = true;
    DESK.camPos.copy(camera.position);
    camera.getWorldDirection(DESK._v);
    DESK.look.copy(camera.position).addScaledVector(DESK._v, 8);
  }
  const k = Math.min(1, dt * 3.5);
  DESK.camPos.lerp(DESK._v.set(goal.x, d.y + 1.7, goal.z), k);
  DESK.look.lerp(DESK._v.set(look.x, d.y + 1.05, look.z), k);
  camera.position.copy(DESK.camPos);
  camera.lookAt(DESK.look);
}
function toggleDeskCam() {
  DESK.cam = !DESK.cam;
  try { localStorage.setItem('cozy-desk-cam', DESK.cam ? '1' : '0'); } catch (e) {}
  SFX.ui();
  showToast(DESK.cam ? '🎥 책상 시점을 켰어요' : '🎥 책상 시점을 껐어요');
  renderDeskChip(true);
}

// ---------------------------------------------------------------- UI: 앉으면 뜨는 칩 · 꾸미기 창
function renderDeskChip(force) {
  const chip = document.getElementById('desk-chip');
  if (!chip) return;
  const p = players && players[focusLocalPid() - 1];
  const on = !!(p && p.sit && p.sit.desk) && !title.on;
  chip.style.display = on ? '' : 'none';
  document.body.classList.toggle('desk-sit', on); // 폰에선 책상에 앉으면 화면 UI를 줄임 (main.css)
  if (!on) { if (document.getElementById('desk-modal').classList.contains('show')) closeDeskModal(); return; }
  const cam = document.getElementById('dc-cam');
  const t = DESK.cam ? '🎥 시점 끄기' : '🎥 책상 시점';
  if (force || cam.textContent !== t) cam.textContent = t;
}
function openDeskModal() {
  const p = players[focusLocalPid() - 1];
  if (!deskOf(p)) { showToast('🖥️ 작업 책상에 앉으면 꾸밀 수 있어요'); return; }
  DESK.sel = -1;
  document.getElementById('desk-modal').classList.add('show');
  renderDeskUI();
  SFX.ui();
}
function closeDeskModal() { document.getElementById('desk-modal').classList.remove('show'); }
function renderDeskUI() {
  const modal = document.getElementById('desk-modal');
  if (!modal || !modal.classList.contains('show')) return;
  const pid = focusLocalPid(), p = players[pid - 1];
  const d = deskOf(p);
  if (!d) { closeDeskModal(); return; }
  const row = deskRow(d.key, p.sit.slot);
  const body = document.getElementById('desk-body');
  body.innerHTML = '';
  const n = deskItemCount(pid);
  const head = document.createElement('div');
  head.className = 'desk-head';
  head.textContent = `${FURNITURE_CATALOG[d.f.type].icon} ${FURNITURE_CATALOG[d.f.type].name} · 소품 ${row.filter(Boolean).length}/4 · 집중 보상 벨 +${n * 10}%`;
  body.appendChild(head);
  const grid = document.createElement('div');
  grid.className = 'desk-grid';
  DESK_SLOTS.forEach((S, k) => {
    const it = row[k];
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'desk-slot' + (it ? ' filled' : '') + (DESK.sel === k ? ' on' : '');
    const C = it && FURNITURE_CATALOG[it.id];
    const ico = it ? (it.g ? '🎁' : C.icon) : '＋';
    const nm = it ? (it.g ? '포장된 선물' : C.name) : '비어 있음';
    const from = it && it.by !== pid ? `<span class="ds-from">💝 ${it.by}P가 줌</span>` : '';
    b.innerHTML = `<span class="ds-k">${S.icon} ${S.name}</span><span class="ds-ico">${ico}</span><span class="ds-nm">${nm}</span>${from}`;
    b.addEventListener('click', () => { DESK.sel = DESK.sel === k ? -1 : k; renderDeskUI(); SFX.ui(); });
    grid.appendChild(b);
  });
  body.appendChild(grid);
  const box = document.createElement('div');
  box.className = 'desk-pick';
  const k = DESK.sel;
  if (k < 0) {
    box.innerHTML = '<div class="desk-hint">칸을 눌러 소품을 올리거나 주머니로 옮겨요.<br>소품은 상점 · 집중 보상 · 낚시(미니 어항) · 조개(문진) · 도감으로 모아요.</div>';
  } else if (row[k]) {
    const it = row[k];
    const tb = document.createElement('button');
    tb.type = 'button'; tb.className = 'focus-btn primary';
    tb.textContent = it.g ? '🎁 포장된 채로 주머니에 넣기' : '🍃 주머니로 옮기기';
    tb.addEventListener('click', () => deskOp(pid, 'take', d.key, p.sit.slot, k));
    box.appendChild(tb);
  } else {
    const own = withPid(pid, () => Object.values(FURNITURE_CATALOG).filter((f) => f.desk && (state.inventory.furniture[f.id] || 0) > 0 && deskFits(f.id, k)).map((f) => [f, state.inventory.furniture[f.id]]));
    if (!own.length) {
      box.innerHTML = `<div class="desk-hint">${DESK_SLOTS[k].lamp ? '주머니에 책상 조명이 없어요. (탁상 램프 · 집중 스탠드 · 별 무드등 · 반딧불이 병)' : '주머니에 책상 소품이 없어요. 상점 가구 칸에서 머그컵 · 다육이 · 책 더미를 살 수 있어요.'}</div>`;
    } else {
      const list = document.createElement('div');
      list.className = 'desk-items';
      own.forEach(([f, cnt]) => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'focus-btn';
        b.textContent = `${f.icon} ${f.name}${cnt > 1 ? ' ×' + cnt : ''}`;
        b.addEventListener('click', () => deskOp(pid, 'put', d.key, p.sit.slot, k, f.id));
        list.appendChild(b);
      });
      box.appendChild(list);
    }
  }
  body.appendChild(box);
}
function bindDeskUI() {
  document.getElementById('btn-close-desk').addEventListener('click', closeDeskModal);
  document.getElementById('dc-edit').addEventListener('click', openDeskModal);
  document.getElementById('dc-cam').addEventListener('click', toggleDeskCam);
}
