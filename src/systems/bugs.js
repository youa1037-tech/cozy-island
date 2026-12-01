// ============================================================================
// [곤충] 숲길에 사는 곤충 · 잠자리채로 잡기 · 곤충 도감
//
//  - 곤충 자리(FOREST_SPOTS: 꽃·나무·땅·물가·바위)마다 '지금 시간대'에 맞는 곤충이 정해짐
//    (날짜·시간대·자리로 정해지는 값이라 두 기기가 같은 곤충을 봄)
//  - 뛰어서 다가가면 놀라서 날아감 · 귀한 곤충은 걸어서 너무 가까이 가도 도망
//  - 잠자리채(7)를 들고 E → 앞쪽 곤충을 잡음 (귀할수록 놓치기 쉬움)
//  - 잡거나 놓친 자리는 다음 시간대까지 비어 있음
//  - 저장·온라인: state.bugs = { dex: {id: {n, day}}, gone: {spotId: slotKey} } (방장이 판정)
// ============================================================================
// look: fly 나비 · drag 잠자리 · beetle 딱정벌레 · hop 메뚜기류 · snail 달팽이 · glow 반딧불이 계열
// kind: 사는 자리 / se: 계절(0봄 1여름 2가을 3겨울, 없으면 사계절) / tm: 시간대(0낮 1노을 2밤) / rain: 비 올 때만(true)·비 오면 안 나옴(false)
const BUG_LIST = [
  { id: 'cabbage_white', name: '배추흰나비', icon: '🦋', look: 'fly', c: 0xf6f3e8, c2: 0x3a3a3a, kind: 'flower', se: [0, 1, 2], tm: [0], rare: 0, price: 160 },
  { id: 'swallowtail', name: '호랑나비', icon: '🦋', look: 'fly', c: 0xf5cf3c, c2: 0x2a2a2a, kind: 'flower', se: [0, 1], tm: [0], rare: 1, price: 420 },
  { id: 'blue_morpho', name: '파란부전나비', icon: '🦋', look: 'fly', c: 0x6fb8ff, c2: 0x2f5aa8, kind: 'flower', se: [0, 1], tm: [0, 1], rare: 1, price: 520, rainy: false },
  { id: 'moth', name: '나방', icon: '🦋', look: 'fly', c: 0xc8b48c, c2: 0x7a6440, kind: 'flower', tm: [2], rare: 0, price: 130 },
  { id: 'bee', name: '꿀벌', icon: '🐝', look: 'beetle', c: 0xf2c230, c2: 0x2a2a2a, kind: 'flower', se: [0, 1], tm: [0], rare: 0, price: 220, fly: 1 },
  { id: 'dragonfly', name: '고추잠자리', icon: '🪰', look: 'drag', c: 0xe8452f, c2: 0xffffff, kind: 'water', se: [1, 2], tm: [0, 1], rare: 0, price: 200 },
  { id: 'damselfly', name: '실잠자리', icon: '🪰', look: 'drag', c: 0x3fc3c9, c2: 0xffffff, kind: 'water', se: [0, 1], tm: [0], rare: 1, price: 380 },
  { id: 'diving_beetle', name: '물방개', icon: '🪲', look: 'beetle', c: 0x2f4a2c, c2: 0xc9b25a, kind: 'water', se: [1, 2], tm: [1, 2], rare: 1, price: 600 },
  { id: 'firefly', name: '애반딧불이', icon: '✨', look: 'glow', c: 0x3a3226, c2: 0xd8ff6a, kind: 'water', se: [1], tm: [2], rare: 1, price: 500 },
  { id: 'stag_beetle', name: '사슴벌레', icon: '🪲', look: 'beetle', c: 0x5a2f1c, c2: 0x2a160b, kind: 'tree', se: [1], tm: [1, 2], rare: 2, price: 2400, horn: 1 },
  { id: 'rhino_beetle', name: '장수풍뎅이', icon: '🪲', look: 'beetle', c: 0x4a2a16, c2: 0x2a160b, kind: 'tree', se: [1], tm: [2], rare: 2, price: 3000, horn: 2 },
  { id: 'cicada', name: '참매미', icon: '🪰', look: 'beetle', c: 0x4e5a3a, c2: 0xd9e6f0, kind: 'tree', se: [1], tm: [0, 1], rare: 0, price: 250, wing: 1 },
  { id: 'evening_cicada', name: '쓰르라미', icon: '🪰', look: 'beetle', c: 0x7a6440, c2: 0xd9e6f0, kind: 'tree', se: [1, 2], tm: [1], rare: 1, price: 550, wing: 1 },
  { id: 'ladybug', name: '무당벌레', icon: '🐞', look: 'beetle', c: 0xe2382f, c2: 0x1e1e1e, kind: 'tree', se: [0, 1, 2], tm: [0], rare: 0, price: 180, dots: 1 },
  { id: 'grasshopper', name: '방아깨비', icon: '🦗', look: 'hop', c: 0x7ac64a, c2: 0x4f9a33, kind: 'ground', se: [1, 2], tm: [0], rare: 0, price: 160 },
  { id: 'cricket', name: '귀뚜라미', icon: '🦗', look: 'hop', c: 0x4a3524, c2: 0x2a1d12, kind: 'ground', se: [2], tm: [1, 2], rare: 0, price: 190 },
  { id: 'mantis', name: '사마귀', icon: '🦗', look: 'hop', c: 0x8ed05a, c2: 0x5ea236, kind: 'flower', se: [1, 2], tm: [0, 1], rare: 1, price: 450 },
  { id: 'snail', name: '달팽이', icon: '🐌', look: 'snail', c: 0xc9965a, c2: 0xe8d7b8, kind: 'rock', tm: [0, 1, 2], rare: 0, price: 150, rainy: true },
  { id: 'longhorn', name: '하늘소', icon: '🪲', look: 'beetle', c: 0x1f2a3a, c2: 0xe8e8e8, kind: 'tree', se: [0, 1], tm: [0, 1], rare: 1, price: 460, horn: 1, dots: 1 },
  { id: 'ant', name: '개미', icon: '🐜', look: 'beetle', c: 0x2a1d16, c2: 0x3a2a20, kind: 'ground', se: [0, 1, 2], tm: [0, 1], rare: 0, price: 80 },
  { id: 'pill_bug', name: '공벌레', icon: '🪲', look: 'beetle', c: 0x6e7480, c2: 0x50555e, kind: 'rock', se: [0, 1, 2], tm: [0, 1, 2], rare: 0, price: 90 },
  { id: 'stick_bug', name: '대벌레', icon: '🦗', look: 'hop', c: 0x8a6a42, c2: 0x6a4e30, kind: 'tree', se: [2], tm: [0, 1], rare: 2, price: 1800 },
  { id: 'snow_bug', name: '눈벌레', icon: '❄️', look: 'fly', c: 0xffffff, c2: 0xcfe6ff, kind: 'flower', se: [3], tm: [0, 1], rare: 1, price: 700 },
  { id: 'winter_moth', name: '겨울자나방', icon: '🦋', look: 'fly', c: 0xd8d2c6, c2: 0x9a917f, kind: 'tree', se: [3], tm: [1, 2], rare: 1, price: 480 },
];
const BUG_BY_ID = Object.fromEntries(BUG_LIST.map((b) => [b.id, b]));
const BUGS = { live: new Map(), slot: '', t: 0 };

function bugState() { if (!state.bugs || typeof state.bugs !== 'object') state.bugs = {}; if (!state.bugs.dex) state.bugs.dex = {}; if (!state.bugs.gone) state.bugs.gone = {}; return state.bugs; }
function bugSlotKey() { return `${state.day}-${state.timeIndex}-${landscapeSeason()}-${isRainingNow() ? 1 : 0}`; }
function bugHash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
function bugPool(kind) {
  const se = landscapeSeason(), tm = state.timeIndex, rain = isRainingNow();
  return BUG_LIST.filter((b) => b.kind === kind && (!b.se || b.se.includes(se)) && b.tm.includes(tm) && (b.rainy === undefined || b.rainy === rain));
}
function bugForSpot(spot, slot) {
  const pool = bugPool(spot.kind);
  if (!pool.length || bugHash(slot + '#' + spot.id) > 0.5) return null;
  const w = pool.map((b) => [6, 2.5, 0.9][b.rare]);
  let r = bugHash(spot.id + '/' + slot) * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

// ---------------------------------------------------------------- 모양
function bugMesh(b) {
  const g = new THREE.Group();
  const M = (c, o) => makeMat(c, o);
  const body = M(b.c), acc = M(b.c2);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  g.userData.wings = [];
  if (b.look === 'fly' || b.look === 'drag') {
    add(new THREE.CylinderGeometry(0.025, 0.02, b.look === 'drag' ? 0.42 : 0.16, 5), acc, 0, 0, 0).rotation.x = Math.PI / 2;
    const wm = applyCurveShader(new THREE.MeshLambertMaterial({ color: b.c, side: THREE.DoubleSide, transparent: b.look === 'drag', opacity: b.look === 'drag' ? 0.7 : 1 }));
    const pairs = b.look === 'drag' ? [[0.06, 0.22, 0.07], [-0.05, 0.2, 0.06]] : [[0.02, 0.16, 0.14], [-0.06, 0.12, 0.1]];
    pairs.forEach(([z, w, h]) => [-1, 1].forEach((s) => {
      const piv = new THREE.Group(); piv.position.set(0, 0.01, z);
      const wing = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wm);
      wing.rotation.x = -Math.PI / 2; wing.position.x = s * w / 2;
      piv.add(wing); piv.userData.s = s; g.add(piv); g.userData.wings.push(piv);
    }));
    if (b.look === 'fly') { const dot = add(new THREE.SphereGeometry(0.025, 5, 3), acc, 0.07, 0.03, 0.04); dot.visible = true; }
    g.userData.air = true;
  } else if (b.look === 'snail') {
    add(new THREE.SphereGeometry(0.06, 8, 5), M(0xb8a890), 0, 0.04, 0.1).scale.set(1, 0.6, 2.2);
    const sh = add(new THREE.SphereGeometry(0.1, 10, 8), body, 0, 0.12, -0.02);
    add(new THREE.TorusGeometry(0.06, 0.018, 6, 12), acc, 0.07, 0.12, -0.02).rotation.y = Math.PI / 2;
    [-0.03, 0.03].forEach((x) => add(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 4), M(0xb8a890), x, 0.1, 0.2));
    sh.scale.x = 0.8;
  } else if (b.look === 'hop') {
    const long = b.id === 'stick_bug' || b.id === 'mantis';
    add(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.04, long ? 0.32 : 0.18, 3, 6) : new THREE.CylinderGeometry(0.04, 0.04, 0.26, 6), body, 0, 0.06, 0).rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.045, 6, 4), acc, 0, 0.08, long ? 0.2 : 0.13);
    [-1, 1].forEach((s) => { const leg = add(new THREE.BoxGeometry(0.015, 0.015, 0.2), acc, s * 0.05, 0.08, -0.06); leg.rotation.x = -0.6; leg.rotation.y = s * 0.3; });
  } else { // beetle · glow
    const sh = add(new THREE.SphereGeometry(0.08, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), body, 0, 0.02, 0); sh.scale.set(0.85, 0.8, 1.25);
    add(new THREE.SphereGeometry(0.04, 6, 4), acc, 0, 0.04, 0.1);
    if (b.dots) [[0.03, 0.04], [-0.04, -0.02], [0.02, -0.05]].forEach(([x, z]) => add(new THREE.SphereGeometry(0.016, 4, 3), acc, x, 0.075, z));
    if (b.horn === 1) [-1, 1].forEach((s) => { const h = add(new THREE.BoxGeometry(0.015, 0.015, 0.12), acc, s * 0.03, 0.05, 0.17); h.rotation.y = -s * 0.35; });
    if (b.horn === 2) { const h = add(new THREE.ConeGeometry(0.02, 0.14, 5), acc, 0, 0.09, 0.14); h.rotation.x = -0.9; }
    if (b.wing) [-1, 1].forEach((s) => { const w = add(new THREE.PlaneGeometry(0.07, 0.2), applyCurveShader(new THREE.MeshLambertMaterial({ color: b.c2, transparent: true, opacity: 0.6, side: THREE.DoubleSide })), s * 0.05, 0.07, -0.03); w.rotation.x = -Math.PI / 2; w.rotation.y = s * 0.2; });
    if (b.look === 'glow') { const l = add(new THREE.SphereGeometry(0.04, 6, 4), new THREE.MeshBasicMaterial({ color: b.c2 }), 0, 0.03, -0.09); g.userData.glow = l; }
    if (b.fly) [-1, 1].forEach((s) => { const piv = new THREE.Group(); piv.position.set(0, 0.07, 0); const w = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.06), applyCurveShader(new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, side: THREE.DoubleSide }))); w.rotation.x = -Math.PI / 2; w.position.x = s * 0.045; piv.add(w); piv.userData.s = s; g.add(piv); g.userData.wings.push(piv); });
    g.userData.air = !!b.fly || b.look === 'glow';
  }
  g.scale.setScalar(b.horn ? 1.5 : 1.25);
  return g;
}

// ---------------------------------------------------------------- 자리별 곤충 맞추기 (시간대가 바뀌거나 잡히면)
function syncBugs() {
  const S = bugState(), slot = bugSlotKey();
  const want = new Map();
  FOREST_SPOTS.forEach((sp) => {
    if (S.gone[sp.id] === slot) return;
    const b = bugForSpot(sp, slot);
    if (b) want.set(sp.id, b);
  });
  BUGS.live.forEach((L, id) => { if (!want.has(id) || want.get(id) !== L.b) { scene.remove(L.mesh); BUGS.live.delete(id); } });
  want.forEach((b, id) => {
    if (BUGS.live.has(id)) return;
    const sp = FOREST_SPOTS.find((s) => s.id === id);
    const mesh = bugMesh(b);
    scene.add(mesh);
    BUGS.live.set(id, { b, sp, mesh, ph: bugHash(id) * 10, x: 0, z: 0, y: 0, flee: 0 });
  });
  BUGS.slot = slot;
  // 오래된 '잡힘' 표시는 정리
  Object.keys(S.gone).forEach((k) => { if (S.gone[k] !== slot) delete S.gone[k]; });
}

function tickBugs(dt, elapsed) {
  const near = players.some((p) => p.visible && inForest(p.x, p.z));
  if (!near) { if (BUGS.live.size) { BUGS.live.forEach((L) => scene.remove(L.mesh)); BUGS.live.clear(); BUGS.slot = ''; } return; }
  BUGS.t += dt;
  if (BUGS.slot !== bugSlotKey() || BUGS.t > 1) { BUGS.t = 0; syncBugs(); }
  const O = FOREST_ORIGIN;
  BUGS.live.forEach((L, id) => {
    const { b, sp, mesh } = L;
    const t = elapsed + L.ph;
    let lx = sp.lx, lz = sp.lz, y = sp.y, ry = 0;
    if (b.look === 'fly' || b.look === 'glow' || b.fly) { lx += Math.sin(t * 0.7) * 1.1; lz += Math.sin(t * 0.53 + 1) * 0.9; y += 0.25 + Math.sin(t * 2.3) * 0.18; ry = Math.atan2(Math.cos(t * 0.7) * 0.77, Math.cos(t * 0.53 + 1) * 0.48); }
    else if (b.look === 'drag') { const a = t * 0.45; lx += Math.cos(a) * 1.3; lz += Math.sin(a * 1.3) * 0.8; y += 0.35 + Math.sin(t * 1.1) * 0.12; ry = a + (Math.sin(t * 3) > 0.7 ? 0.6 : 0); }
    else if (sp.kind === 'tree') { const a = (L.ph % 1.6) - 0.8; lx += Math.sin(a) * 0.36; lz += Math.cos(a) * 0.36; y = 0.75 + Math.sin(t * 0.3) * 0.15; mesh.rotation.set(-Math.PI / 2 + 0.25, a, 0); }
    else if (b.look === 'hop') { const k = (t * 0.5) % 1; const hop = k > 0.85 ? Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.35 : 0; lx += Math.sin(Math.floor(t * 0.5) * 2.1) * 0.8; lz += Math.cos(Math.floor(t * 0.5) * 1.7) * 0.8; y += hop; ry = Math.floor(t * 0.5) * 1.3; }
    else { lx += Math.sin(t * 0.08) * 0.3; lz += Math.cos(t * 0.06) * 0.3; ry = t * 0.08 + Math.PI / 2; }
    if (L.flee > 0) { L.flee += dt; y += L.flee * L.flee * 4; lx += L.flee * 3; mesh.scale.setScalar(Math.max(0.01, 1.25 - L.flee)); if (L.flee > 1.2) { scene.remove(mesh); BUGS.live.delete(id); return; } }
    L.x = O.x + lx; L.z = O.z + lz; L.y = y;
    mesh.position.set(L.x, y, L.z);
    if (sp.kind !== 'tree') mesh.rotation.y = ry;
    mesh.userData.wings.forEach((w) => { w.rotation.z = w.userData.s * (b.look === 'drag' ? Math.sin(t * 40) * 0.25 : Math.sin(t * 14) * 0.9); });
    if (mesh.userData.glow) mesh.userData.glow.material.color.setHex(Math.sin(t * 3) > 0 ? b.c2 : 0x6a7a30);
  });
  // 방장: 뛰어서 다가가면 놀람
  if (isOnline() && !isHost()) return;
  BUGS.live.forEach((L, id) => {
    if (L.flee) return;
    for (const p of players) {
      if (!p.visible) continue;
      const d = Math.hypot(p.x - L.x, p.z - L.z);
      const lim = (p.running ? (L.b.rare ? 4.2 : 3.2) : (L.b.rare >= 2 ? 1.0 : 0)) * cookBugMul(p); // 먹기 효과 (systems/cooking.js)
      if (d < lim) { bugSpook(id, `${L.b.icon} 앗, ${p.running ? '발소리에 놀라서' : '너무 가까이 가서'} 날아갔어요…`); break; }
    }
  });
}
function bugSpook(id, msg) {
  const L = BUGS.live.get(id);
  if (!L) return;
  bugState().gone[id] = BUGS.slot;
  L.flee = 0.01;
  if (msg) showToast(msg);
  if (isHost()) netFx({ k: 'bugGone', id });
}
// 잠자리채 앞쪽 곤충
function bugTarget(p) {
  let best = null, bd = 2.3;
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  BUGS.live.forEach((L, id) => {
    if (L.flee) return;
    const dx = L.x - p.x, dz = L.z - p.z, d = Math.hypot(dx, dz);
    if (d < bd && (d < 0.5 || (dx * fx + dz * fz) / d > 0.35)) { bd = d; best = { id, L }; }
  });
  return best;
}
function bugPrompt(p) { const t = bugTarget(p); if (!t) return ''; const d = bugState().dex[t.L.b.id]; return `🥍 ${d && d.n ? t.L.b.name : '처음 보는 곤충'} 잡기`; }
function tryCatchBug(p) {
  const t = bugTarget(p);
  if (!t) return false;
  const { b } = t.L;
  const chance = [1, 0.85, 0.62][b.rare];
  if (Math.random() > chance) { bugSpook(t.id, `💨 ${b.icon} 아깝다! 놓쳤어요`); setBubble(p.id, '😣', 1.2); return true; }
  const S = bugState();
  S.gone[t.id] = BUGS.slot;
  scene.remove(t.L.mesh); BUGS.live.delete(t.id);
  if (isHost()) netFx({ k: 'bugGone', id: t.id, caught: 1 });
  const dex = S.dex[b.id] || (S.dex[b.id] = { n: 0, day: state.day });
  const first = dex.n === 0;
  if (first) { dex.tag = tagNow(p.id); islandLog(`🦋 ${p.id}P가 ${b.icon} ${b.name}을(를) 처음 잡았어요`); }
  dex.n += 1;
  statInc('bugs');
  addHarvestItem('bug_' + b.id, b.name, b.icon, b.price);
  bondTogether(p);
  SFX.catchFish();
  spawnBurst(p.x, groundHeightAt(p.x, p.z) + 2.2, p.z, 0xb6f58a, 12);
  playAnim(p, 'pose', 1.6, { side: 1 });
  setBubble(p.id, b.icon, 2.2);
  showToast(`🥍 ${b.icon} ${b.name}을(를) 잡았다!${first ? ' · 📖 곤충 도감에 처음 등록!' : ''}${b.rare >= 2 ? ' ✨' : ''}`);
  renderSubBar(); saveGame();
  return true;
}
// 온라인 손님 화면: 방장이 알려 준 곤충 없애기
function bugFxGone(m) {
  bugState().gone[m.id] = BUGS.slot || bugSlotKey();
  const L = BUGS.live.get(m.id);
  if (!L) return;
  if (m.caught) { scene.remove(L.mesh); BUGS.live.delete(m.id); } else L.flee = 0.01;
}
function bugDexCount() { const d = bugState().dex; return BUG_LIST.filter((b) => d[b.id] && d[b.id].n > 0).length; }

// ---------------------------------------------------------------- 도감 (물고기 도감 창에 탭으로)
let dexTab = 'fish';
function renderBugDex(body) {
  const seName = ['봄', '여름', '가을', '겨울'], tmName = ['낮', '노을', '밤'];
  const kindName = { flower: '꽃밭', tree: '나무', ground: '풀밭', water: '물가', rock: '바위·통나무' };
  const D = bugState().dex;
  const head = document.createElement('div');
  head.className = 'dex-head';
  head.textContent = `${bugDexCount()} / ${BUG_LIST.length}종 · 숲길에서 잠자리채로 잡아요 (뛰면 도망가요)`;
  body.appendChild(head);
  const grid = document.createElement('div');
  grid.className = 'dex-grid';
  BUG_LIST.forEach((b) => {
    const d = D[b.id], has = d && d.n > 0;
    const card = document.createElement('div');
    card.className = 'dex-card' + (has ? '' : ' unknown');
    const ico = document.createElement('div'); ico.className = 'dex-ico'; ico.textContent = has ? b.icon : '❔';
    const nm = document.createElement('div'); nm.className = 'dex-name'; nm.textContent = has ? b.name : '???';
    const info = document.createElement('div'); info.className = 'dex-info';
    info.textContent = has ? `${d.n}마리 · ${b.price.toLocaleString()}벨` : ['흔해요', '가끔 보여요', '아주 귀해요'][b.rare];
    const hint = document.createElement('div'); hint.className = 'dex-hint';
    hint.textContent = `${kindName[b.kind]} · ${b.se ? b.se.map((s) => seName[s]).join('·') : '사계절'} · ${b.tm.map((t) => tmName[t]).join('·')}${b.rainy === true ? ' · 비 오는 날' : ''}`;
    card.append(ico, nm, info, hint);
    if (has && d.tag) { const tg = document.createElement('div'); tg.className = 'tag-line'; tg.textContent = '🏷️ ' + tagText(d.tag); card.appendChild(tg); }
    grid.appendChild(card);
  });
  body.appendChild(grid);
}
function dexTabsBar(body, rerender) {
  const bar = document.createElement('div');
  bar.className = 'dex-tabs';
  [['fish', '🐟 물고기'], ['bug', '🦋 곤충'], ['flower', '🌸 꽃'], ['cook', '🍳 요리'], ['furn', '🪑 가구']].forEach(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dex-tab' + (dexTab === k ? ' on' : ''); b.textContent = label;
    b.onclick = () => { dexTab = k; SFX.ui(); rerender(); };
    bar.appendChild(b);
  });
  body.appendChild(bar);
}
