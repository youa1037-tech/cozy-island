// ============================================================================
// [모으기 · 쉬는 시간 놀이]
//
//  1) 가구 카탈로그 도감 + 테마 세트
//     - 한 번이라도 가져 본 가구(주머니·마을·집·책상 위)가 카탈로그에 등록됨 (방장이 2초마다 확인)
//     - 테마 세트를 모두 모으면 둘 다 보상 (세트마다 한 번)
//     - 도감 창의 '🪑 가구' 탭
//  2) 쉬는 시간 놀이
//     - 🌼 민들레 홀씨 불기: 날마다 마을 풀밭 여기저기에 핌 (겨울 빼고)
//     - 🎆 폭죽: 상점에서 사서 주머니에서 쏘아 올림 (밤에 더 예쁨)
//     - 🔥 불 쬐기: 모닥불·벽난로 앞에서 E
//     - ☕ 커피 마시기: 주방 아일랜드에서 E
//  저장·온라인: state.catalog, state.catalogSets, state.toys = { blown: {i: day} }
// ============================================================================
const FURNITURE_SETS = [
  { id: 'garden', icon: '🌷', name: '정원 세트', items: ['bench', 'lamp', 'table', 'flowerpot', 'fence', 'fountain', 'flower_arch', 'stepstone'], b: 2500 },
  { id: 'farm', icon: '🌾', name: '농장 세트', items: ['scarecrow', 'well', 'wood_cart', 'haybale', 'windmill', 'signpost'], b: 1800 },
  { id: 'beach', icon: '🏖️', name: '해변 세트', items: ['parasol', 'sunbed', 'surfboard', 'cooler'], b: 1200 },
  { id: 'starry', icon: '🌙', name: '별밤 캠핑 세트', items: ['campfire', 'star_lantern', 'picnic_mat', 'moon_chair', 'star_lamp', 'firefly_jar', 'telescope'], b: 2500 },
  { id: 'living', icon: '🛋️', name: '거실 세트', items: ['sofa', 'rug', 'bookshelf', 'standlamp', 'table_round', 'tv', 'fireplace', 'clock', 'plant'], b: 2500 },
  { id: 'study', icon: '💻', name: '작업실 세트', items: ['desk', 'desk_mug', 'desk_plant', 'desk_books', 'desk_lamp'], b: 1200 },
  { id: 'hobby', icon: '🎵', name: '주방·취미 세트', items: ['kitchen_island', 'mini_fridge', 'turntable', 'aquarium', 'wall_frame', 'gazebo', 'mailbox_deco'], b: 2000 },
];
const TOY_FIREWORK = { id: 'toy_firework', name: '폭죽', icon: '🎆', price: 120, desc: '주머니에서 꺼내 하늘로 쏘아 올려요 · 밤에 더 예뻐요' };
const TOYS = { t: 0, day: -1, dand: [], parts: [], cup: {} };

function catalogObj() { if (!state.catalog || typeof state.catalog !== 'object') state.catalog = {}; return state.catalog; }
function catalogSetsObj() { if (!state.catalogSets || typeof state.catalogSets !== 'object') state.catalogSets = {}; return state.catalogSets; }
function toysObj() { if (!state.toys || typeof state.toys !== 'object') state.toys = {}; if (!state.toys.blown) state.toys.blown = {}; return state.toys; }

// ---------------------------------------------------------------- 카탈로그 등록 (방장)
function catalogScan() {
  const C = catalogObj();
  let added = 0;
  const mark = (t) => { if (t && FURNITURE_CATALOG[t] && !C[t]) { C[t] = state.day || 1; added++; } };
  [1, 2].forEach((pid) => withPid(pid, () => { const inv = state.inventory && state.inventory.furniture; if (inv) Object.keys(inv).forEach((k) => { if (inv[k] > 0) mark(k); }); }));
  (state.placedFurniture || []).forEach((f) => mark(f.type));
  Object.values(state.houses || {}).forEach((h) => (h && h.furniture || []).forEach((f) => mark(f.type)));
  Object.values(state.desks || {}).forEach((d) => { if (d && d.slots) Object.values(d.slots).forEach((s) => mark(s && (s.type || s))); });
  return added;
}
function tickToys(dt, elapsed) {
  tickDandelions(dt, elapsed);
  tickToyParticles(dt);
  if (title.on) return;
  TOYS.t += dt;
  if (TOYS.t < 2) return;
  TOYS.t = 0;
  if (typeof isGuest === 'function' && isGuest()) return;
  const added = catalogScan();
  const S = catalogSetsObj(), C = catalogObj();
  FURNITURE_SETS.forEach((set) => {
    if (S[set.id] || !set.items.every((t) => C[t])) return;
    S[set.id] = state.day || 1;
    const got = giveBoth({ b: set.b });
    statInc('sets');
    toastBoth(`${set.icon} ${set.name} 완성! 카탈로그 보상: ${got}`);
    islandLog(`🪑 ${set.icon} ${set.name} 완성!`);
    sfxBoth('catchFish');
    players.forEach((p) => { if (p.visible) spawnBurst(p.x, groundHeightAt(p.x, p.z) + 2, p.z, 0xffd86b, 14); });
    updateHUD(); saveGame();
  });
  if (added) saveGame();
}
function catalogCount() { const C = catalogObj(); return Object.keys(FURNITURE_CATALOG).filter((k) => C[k]).length; }

function renderCatalogDex(body) {
  const C = catalogObj(), S = catalogSetsObj();
  const head = document.createElement('div');
  head.className = 'dex-head';
  const total = Object.keys(FURNITURE_CATALOG).length;
  head.textContent = `${catalogCount()} / ${total}종 · 세트 ${Object.keys(S).length} / ${FURNITURE_SETS.length} · 한 번이라도 가져 보면 등록돼요`;
  body.appendChild(head);
  const inSet = new Set();
  const section = (title, sub, items, done) => {
    const h = document.createElement('div');
    h.className = 'cat-set-head' + (done ? ' done' : '');
    h.innerHTML = `<b></b><span></span>`;
    h.querySelector('b').textContent = title; h.querySelector('span').textContent = sub;
    body.appendChild(h);
    const grid = document.createElement('div');
    grid.className = 'cat-grid';
    items.forEach((t) => {
      const F = FURNITURE_CATALOG[t]; if (!F) return;
      const has = !!C[t];
      const c = document.createElement('div');
      c.className = 'cat-card' + (has ? '' : ' unknown');
      c.title = `${F.name} · ${F.price.toLocaleString()}벨`;
      const i = document.createElement('div'); i.className = 'cat-ico'; i.textContent = F.icon;
      const n = document.createElement('div'); n.className = 'cat-name'; n.textContent = F.name;
      c.append(i, n);
      grid.appendChild(c);
    });
    body.appendChild(grid);
  };
  FURNITURE_SETS.forEach((set) => {
    set.items.forEach((t) => inSet.add(t));
    const n = set.items.filter((t) => C[t]).length;
    section(`${set.icon} ${set.name}`, S[set.id] ? '✅ 완성' : `${n} / ${set.items.length} · 완성하면 각자 ${set.b.toLocaleString()}벨`, set.items, !!S[set.id]);
  });
  const rest = Object.keys(FURNITURE_CATALOG).filter((t) => !inSet.has(t));
  if (rest.length) section('📦 그 밖의 가구', `${rest.filter((t) => C[t]).length} / ${rest.length}`, rest, false);
}

// ---------------------------------------------------------------- 🌼 민들레
function dandelionMesh() {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.5, 4), makeMat(0x5c9e3f)); stem.position.y = 0.25;
  const leafM = makeMat(0x6fb04a);
  for (let i = 0; i < 4; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.1, 5, 3), leafM); const a = i * 1.57 + 0.4; l.position.set(Math.cos(a) * 0.1, 0.03, Math.sin(a) * 0.1); l.scale.set(1.2, 0.25, 0.45); l.rotation.y = -a; g.add(l); }
  const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 1), makeMat(0xffffff, { transparent: true, opacity: 0.92 }));
  puff.position.y = 0.56;
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.04, 5, 4), makeMat(0xd8cfa0)); core.position.y = 0.56;
  g.add(stem, puff, core);
  g.userData.puff = puff;
  return g;
}
function buildDandelions() {
  TOYS.dand.forEach((d) => scene.remove(d.mesh));
  TOYS.dand = [];
  TOYS.day = state.day;
  if (landscapeSeason() === 3) return;
  const rnd = sceneryRandom(9100 + state.day * 31);
  const blown = toysObj().blown;
  for (let k = 0, i = 0; k < 400 && i < 12; k++) {
    const x = -33 + rnd() * 66, z = -31 + rnd() * 52;
    if (isBlocked(x, z, 0.6) || isOnPier(x, z)) continue;
    if (Math.abs(x - 3) < 8 && Math.abs(z + 8) < 7) continue; // 광장 빼고
    if (TOYS.dand.some((d) => Math.hypot(d.x - x, d.z - z) < 4)) continue;
    const mesh = dandelionMesh();
    mesh.position.set(x, groundHeightAt(x, z), z);
    mesh.rotation.y = rnd() * 6.28;
    scene.add(mesh);
    const d = { i, x, z, mesh };
    TOYS.dand.push(d);
    if (blown[i] === state.day) mesh.userData.puff.visible = false;
    i++;
  }
}
function tickDandelions(dt, elapsed) {
  if (TOYS.day !== state.day || TOYS.season !== landscapeSeason()) { TOYS.season = landscapeSeason(); buildDandelions(); }
  const blown = toysObj().blown;
  TOYS.dand.forEach((d) => {
    const v = blown[d.i] !== state.day;
    if (d.mesh.userData.puff.visible !== v) d.mesh.userData.puff.visible = v;
    d.mesh.rotation.z = Math.sin(elapsed * 1.3 + d.i) * 0.05;
  });
}
function dandelionTarget(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop) return null;
  const blown = toysObj().blown;
  let best = null, bd = 1.5;
  TOYS.dand.forEach((d) => { if (blown[d.i] === state.day) return; const dd = Math.hypot(d.x - p.x, d.z - p.z); if (dd < bd) { bd = dd; best = d; } });
  return best;
}
function blowDandelion(p, d) {
  toysObj().blown[d.i] = state.day;
  d.mesh.userData.puff.visible = false;
  p.rotY = Math.atan2(d.x - p.x, d.z - p.z);
  playAnim(p, 'blow', 1.6);
  setBubble(p.id, '🌬️', 1.4);
  sfxBoth('whoosh');
  const y = groundHeightAt(d.x, d.z) + 0.56;
  seedPuffFx(d.x, y, d.z);
  if (isHost()) netFx({ k: 'seeds', x: d.x, y, z: d.z, i: d.i });
  statInc('blow');
  const q = players.find((o) => o !== p && o.visible && Math.hypot(o.x - p.x, o.z - p.z) < 5);
  if (q) addBond('play', 1, 4);
  const wishes = ['오늘도 무사히 🍀', '집중 잘 되게 해 주세요 ✨', '내일은 맑음 ☀️', '좋은 일이 생기길 🌈', '같이 오래오래 💞'];
  setTimeout(() => setBubble(p.id, wishes[Math.floor(Math.random() * wishes.length)], 2.2), 1300);
  saveGame();
}
function seedPuffFx(x, y, z) {
  const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95 });
  for (let i = 0; i < 18; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 4, 3), mat.clone());
    m.position.set(x + (Math.random() - 0.5) * 0.2, y + Math.random() * 0.1, z + (Math.random() - 0.5) * 0.2);
    scene.add(m);
    TOYS.parts.push({ m, vx: 0.4 + Math.random() * 0.8, vy: 0.3 + Math.random() * 0.5, vz: (Math.random() - 0.5) * 0.8, g: -0.02, life: 3 + Math.random() * 1.5, sway: Math.random() * 6 });
  }
}
// ---------------------------------------------------------------- 🎆 폭죽
const FW_COLORS = [0xff6b8b, 0xffd34e, 0x7fd8ff, 0xb98bff, 0x8bffb0, 0xffa25c];
function useFirework(pid) {
  if (typeof isGuest === 'function' && isGuest()) { netRpc('toy', ['fw']); return; }
  const p = players.find((q) => q.id === (pid || ACTIVE_PID || 1)) || players[0];
  withPid(p.id, () => {
    const it = state.inventory.harvest[TOY_FIREWORK.id];
    if (!it || it.count <= 0) { showToast('폭죽이 없어요. 상점에서 사 오세요!'); return; }
    if (state.insideHouse || state.insideMuseum || state.insideShop) { showToast('🎆 폭죽은 밖에서 쏘아요!'); return; }
    it.count -= 1;
    if (it.count <= 0) delete state.inventory.harvest[TOY_FIREWORK.id];
    const c = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
    const fx = p.x + Math.sin(p.rotY) * 1.2, fz = p.z + Math.cos(p.rotY) * 1.2;
    playAnim(p, 'wave', 0.8);
    fireworkFx(fx, fz, c);
    if (isHost()) netFx({ k: 'fw', x: fx, z: fz, c });
    statInc('fireworks');
    const q = players.find((o) => o !== p && o.visible && Math.hypot(o.x - p.x, o.z - p.z) < 10);
    if (q) { addBond('play', 1, 6); setTimeout(() => setBubble(q.id, '😍', 1.6), 1500); }
    setTimeout(() => setBubble(p.id, '🎆', 1.6), 1300);
    renderSubBar(); saveGame();
  });
}
function fireworkFx(x, z, color) {
  const y0 = groundHeightAt(x, z) + 0.3;
  const rocket = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff2c0 }));
  rocket.position.set(x, y0, z);
  scene.add(rocket);
  if (typeof SFX.whoosh === 'function') SFX.whoosh();
  TOYS.parts.push({ m: rocket, vx: 0, vy: 6.8, vz: 0, g: -2.5, life: 0.75, trail: true, onEnd: () => {
    const n = 70;
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
    for (let i = 0; i < n; i++) {
      const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2, s = 4.6 + Math.random() * 0.8;
      const r = Math.sqrt(1 - u * u);
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.12, 5, 4), i % 5 ? mat : new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true }));
      m.position.copy(rocket.position);
      scene.add(m);
      TOYS.parts.push({ m, vx: r * Math.cos(a) * s, vy: u * s, vz: r * Math.sin(a) * s, g: -2.2, drag: 1.6, life: 1.6 + Math.random() * 0.4, fade: true });
    }
    if (typeof SFX.harvest === 'function') SFX.harvest();
  } });
}
function tickToyParticles(dt) {
  for (let i = TOYS.parts.length - 1; i >= 0; i--) {
    const P = TOYS.parts[i];
    P.life -= dt;
    if (P.drag) { const k = Math.max(0, 1 - P.drag * dt); P.vx *= k; P.vy *= k; P.vz *= k; }
    P.vy += (P.g || 0) * dt * (P.sway !== undefined ? 0 : 1);
    if (P.sway !== undefined) { P.sway += dt * 3; P.m.position.x += Math.sin(P.sway) * 0.004; }
    P.m.position.x += P.vx * dt; P.m.position.y += P.vy * dt; P.m.position.z += P.vz * dt;
    if (P.fade || P.sway !== undefined) P.m.material.opacity = Math.max(0, Math.min(1, P.life / 1.0));
    if (P.life <= 0) {
      scene.remove(P.m); P.m.geometry.dispose();
      TOYS.parts.splice(i, 1);
      if (P.onEnd) P.onEnd();
    }
  }
}
// ---------------------------------------------------------------- 🔥 불 쬐기
function fireSpots() {
  const out = [];
  if (state.insideHouse) {
    const h = state.houses[state.insideHouse];
    (h && h.furniture || []).forEach((f) => { if (f.type === 'fireplace' || f.type === 'campfire') out.push({ x: INTERIOR_ORIGIN.x + f.x, z: INTERIOR_ORIGIN.z + f.z }); });
    return out;
  }
  if (state.insideMuseum || state.insideShop) return out;
  (state.placedFurniture || []).forEach((f) => { if (f.type === 'campfire' || f.type === 'fireplace') out.push({ x: f.x, z: f.z }); });
  out.push({ x: FOREST_ORIGIN.x, z: FOREST_ORIGIN.z - 16.5 }); // 숲길 빈터 모닥불
  return out;
}
function fireTarget(p) {
  let best = null, bd = 2.3;
  fireSpots().forEach((f) => { const d = Math.hypot(f.x - p.x, f.z - p.z); if (d < bd) { bd = d; best = f; } });
  return best;
}
function warmByFire(p, f) {
  p.rotY = Math.atan2(f.x - p.x, f.z - p.z);
  playAnim(p, 'warm', 3.6);
  setBubble(p.id, '🔥', 1.2);
  setTimeout(() => setBubble(p.id, ['😌', '♨️', '🍠', '💤'][Math.floor(Math.random() * 4)], 1.8), 1600);
  const q = players.find((o) => o !== p && o.visible && Math.hypot(o.x - f.x, o.z - f.z) < 3);
  if (q) { addBond('play', 1, 6); setTimeout(() => setBubble(q.id, '😊', 1.4), 900); }
  statInc('warm');
}
// ---------------------------------------------------------------- ☕ 커피
function drinkCoffee(p) {
  playAnim(p, 'drink', 3.0);
  if (isHost()) netFx({ k: 'cup', pid: p.id, dur: 3 });
  showCupProp(p.id, 3);
  setBubble(p.id, '☕', 1.3);
  SFX.plant();
  setTimeout(() => setBubble(p.id, ['😌', '☺️', '✨', '☕'][Math.floor(Math.random() * 4)], 1.8), 2100);
  statInc('coffee');
}
function showCupProp(pid, dur) {
  const p = players.find((q) => q.id === pid);
  if (!p || !p.group) return;
  if (TOYS.cup[pid]) p.group.remove(TOYS.cup[pid]);
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.15, 10), makeMat(0xfff7ea));
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.066, 10), makeMat(0x6b4226)); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.07;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 5, 10), makeMat(0xfff7ea)); handle.position.x = 0.08; handle.rotation.y = Math.PI / 2;
  g.add(cup, coffee, handle);
  g.position.set(-0.08, 1.02, 0.34);
  p.group.add(g);
  TOYS.cup[pid] = g;
  setTimeout(() => { if (TOYS.cup[pid] === g) { p.group.remove(g); TOYS.cup[pid] = null; } }, dur * 1000);
}

// ---------------------------------------------------------------- 상호작용 연결
function toyPrompt(p) {
  if (p.sit || p.fishing) return '';
  if (dandelionTarget(p)) return '🌼 민들레 홀씨 후~ 불기';
  if (fireTarget(p) && !holdsNet(p)) return '🔥 불 쬐기';
  return '';
}
function tryToyAction(p) {
  if (p.sit || p.fishing) return false;
  const d = dandelionTarget(p);
  if (d) { blowDandelion(p, d); return true; }
  const f = !holdsNet(p) && fireTarget(p);
  if (f) { warmByFire(p, f); return true; }
  return false;
}
// 손님 화면: 방장이 보낸 효과
function toyFx(f) {
  if (f.k === 'fw') fireworkFx(f.x, f.z, f.c);
  else if (f.k === 'seeds') { toysObj().blown[f.i] = state.day; seedPuffFx(f.x, f.y, f.z); }
  else if (f.k === 'cup') showCupProp(f.pid, f.dur);
}
