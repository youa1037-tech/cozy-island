// ============================================================================
// [마당·해변·마을·실내 소품] 19종 + 상호작용
//
//  🌾 농장·마당: 허수아비(인사) · 우물(물뿌리개 채우기) · 나무 수레 · 짚단(앉기) · 원목 이정표(글씨 쓰기)
//  🏖️ 해변·강변: 비치 파라솔 · 선베드(눕기) · 서핑보드 · 낚시 쿨러박스(음료)   (+ 기존 모닥불)
//  🌸 마을 길·광장: 꽃 아치 · 징검다리 돌길 · 가제보(앉기 2인) · 우체통 장식 · 소형 풍차(날개가 돎)
//  🛋️ 실내 생활·취미: 주방 아일랜드 · 미니 냉장고(문 열림) · 턴테이블(배경음악 3곡) · 어항 수조(물고기 전시) · 벽걸이 액자(그림 바꾸기)
//
//  - 가구마다 따로 붙는 정보(이정표 글씨 · 어항 물고기 · 액자 그림 · 턴테이블 곡)는
//    state.yard['o:x,z' | '1P:x,z'] 에 둠 (작업 책상과 같은 키 방식, 가구 저장 형식은 그대로)
//  - 물뿌리개: 30번 쓰면 비어서 우물이나 강·연못 가에서 E로 채움
//  - 턴테이블 음악: 가까울수록 크게 (14칸 안), 음소거 따름. 같은 장소의 두 사람 다 들림
//  - 온라인: 행동은 방장이 처리(act), 이정표 글씨는 손님 화면에서 입력 → netRpc 'yard'
// ============================================================================
const YARD_TYPES = ['scarecrow', 'well', 'wood_cart', 'haybale', 'signpost', 'parasol', 'sunbed', 'surfboard', 'cooler', 'flower_arch', 'stepstone', 'gazebo', 'mailbox_deco', 'windmill', 'kitchen_island', 'mini_fridge', 'turntable', 'aquarium', 'wall_frame'];
const YARD_ACT = { well: 1.7, signpost: 1.4, cooler: 1.3, mini_fridge: 1.3, kitchen_island: 1.6, turntable: 1.4, aquarium: 1.6, wall_frame: 1.4, scarecrow: 1.4, mailbox_deco: 1.3 };
const WATER_MAX = 30;
const AQUA_MAX = 4;
const FRAME_PICS = ['해 질 녘 바다', '꽃병', '별밤', '산과 호수', '낮잠 자는 고양이', '알록달록 네모'];
const YARD_TRACKS = [
  null,
  { name: '🌤️ 포근한 오후', bpm: 84, wave: 'triangle', chords: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65]], scale: [0, 2, 4, 7, 9], root: 72, hat: false },
  { name: '🌙 밤의 로파이', bpm: 68, wave: 'sine', chords: [[53, 57, 60, 64], [52, 55, 59, 62], [50, 53, 57, 60], [48, 52, 55, 59]], scale: [0, 3, 5, 7, 10], root: 69, hat: true, crackle: true },
  { name: '🏝️ 섬 축제', bpm: 112, wave: 'square', chords: [[53, 57, 60], [55, 59, 62], [52, 55, 59], [57, 60, 64]], scale: [0, 2, 4, 7, 9], root: 77, hat: true }
];
const YARD = { t: 0, prune: 0, picTex: {}, music: { gain: null, trk: 0, next: 0, step: 0, vol: 0, noise: null, timer: null }, signKey: null };

// ---------------------------------------------------------------- 지금 장소의 소품들
function yardList(only) {
  const w = deskWhere();
  if (!w) return [];
  const out = [];
  const add = (f, wx, wz, y) => { if (YARD_TYPES.includes(f.type) && (!only || only.includes(f.type))) out.push({ f, key: deskKeyFor(f, w), wx, wz, y, rot: f.rot || 0 }); };
  if (w === 'o') state.placedFurniture.forEach((f) => add(f, f.x, f.z, groundHeightAt(f.x, f.z)));
  else state.houses[w].furniture.forEach((f) => add(f, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z, 0));
  return out;
}
function yardData(key) { return (state.yard && state.yard[key]) || null; }
function yardDataW(key) {
  if (!state.yard || typeof state.yard !== 'object') state.yard = {};
  return state.yard[key] || (state.yard[key] = {});
}
function yardTarget(p) {
  if (state.tool === 'decor') return null;
  const fx = p.x + Math.sin(p.rotY) * 0.6, fz = p.z + Math.cos(p.rotY) * 0.6;
  let best = null, bd = Infinity;
  yardList(Object.keys(YARD_ACT)).forEach((d) => {
    const dd = dist2D(fx, fz, d.wx, d.wz);
    if (dd < YARD_ACT[d.f.type] && dd < bd) { bd = dd; best = d; }
  });
  return best;
}
function pocketFishIds() {
  return Object.keys(state.inventory.harvest || {}).filter((id) => /^fish_/.test(id) && state.inventory.harvest[id].count > 0);
}
function yardPrompt(p) {
  const d = yardTarget(p);
  if (!d) return '';
  const D = yardData(d.key) || {};
  switch (d.f.type) {
    case 'well': return state.tool === 'water' ? `💧 우물에서 물뿌리개 채우기 (${waterLeft(p)}/${WATER_MAX})` : '💧 우물물 한 모금';
    case 'signpost': return '🪧 이정표에 글씨 쓰기';
    case 'cooler': return '🧊 쿨러에서 시원한 음료 꺼내기';
    case 'mini_fridge': return '🧃 냉장고 열어 보기';
    case 'kitchen_island': return '☕ 커피 내려 마시기';
    case 'turntable': return D.trk ? `🎵 다음 곡 (지금: ${YARD_TRACKS[D.trk].name})` : '🎵 턴테이블 켜기';
    case 'aquarium': case 'kidney_tank': case 'cabinet_tank': case 'reef_tank': {
      const n = (D.fish || []).length, cap = TANK_CAP[d.f.type] || AQUA_MAX;
      if (n < cap && pocketFishIds().length) return `🐠 어항에 물고기 넣기 (${n}/${cap})`;
      return n ? `🐠 어항에서 물고기 꺼내기 (${n}/${cap})` : '🐠 낚은 물고기를 넣을 수 있어요';
    }
    case 'wall_frame': return `🖼️ 그림 바꾸기 (${FRAME_PICS[(D.pic || 0) % FRAME_PICS.length]})`;
    case 'scarecrow': return '👋 허수아비에게 인사';
    case 'mailbox_deco': return '📮 우체통 열어 보기';
  }
  return '';
}
function tryYardAction(p) {
  const d = yardTarget(p);
  if (!d) return false;
  const t = d.f.type;
  const hy = d.y + 1.5;
  if (t === 'well') {
    if (state.tool === 'water') refillWater(p, '💧 우물에서 물을 길어 물뿌리개를 가득 채웠어요');
    else { setBubble(p.id, '💧', 1.4); SFX.water(); }
    spawnBurst(d.wx, d.y + 0.8, d.wz, 0x5cc9ff, 8);
  } else if (t === 'signpost') {
    if (typeof NET !== 'undefined' && NET.remote) return true; // 손님 글씨는 손님 화면에서 입력
    openSignModal(d.key);
  } else if (t === 'cooler') {
    setBubble(p.id, ['🥤', '🧃', '🍉', '🍦'][Math.floor(Math.random() * 4)], 1.8); SFX.pickup();
    spawnBurst(d.wx, d.y + 0.6, d.wz, 0xbfe9ff, 6);
  } else if (t === 'mini_fridge') {
    yardDataW(d.key).open = Date.now();
    setBubble(p.id, ['🧃', '🥛', '🍮', '🧀'][Math.floor(Math.random() * 4)], 1.8); SFX.ui();
  } else if (t === 'kitchen_island') {
    p.rotY = Math.atan2(d.wx - p.x, d.wz - p.z);
    drinkCoffee(p); // systems/toys.js
  } else if (t === 'turntable') {
    const D = yardDataW(d.key);
    D.trk = ((D.trk || 0) + 1) % YARD_TRACKS.length;
    if (!D.trk) delete D.trk;
    SFX.ui();
    showToast(D.trk ? `🎵 ${YARD_TRACKS[D.trk].name}` : '🎵 턴테이블을 껐어요');
  } else if (typeof TANK_CAP !== 'undefined' && TANK_CAP[t]) { // 어항 3종 (systems/fish-tanks.js)
    const D = yardDataW(d.key), cap = TANK_CAP[t];
    D.fish = D.fish || [];
    const have = pocketFishIds();
    if (D.fish.length < cap && have.length) {
      const id = have[0];
      state.inventory.harvest[id].count -= 1;
      D.fish.push(id);
      const sp = FISH_LIST.find((f) => 'fish_' + f.id === id);
      showToast(`🐠 ${sp ? sp.name : '물고기'}을(를) 어항에 넣었어요 (${D.fish.length}/${cap})`);
      SFX.water(); spawnBurst(d.wx, d.y + 1.0, d.wz, 0x6cc3e8, 8);
    } else if (D.fish.length) {
      const id = D.fish.pop();
      const sp = FISH_LIST.find((f) => 'fish_' + f.id === id);
      if (sp) addHarvestItem(id, sp.name, sp.icon, sp.price);
      showToast(`🍃 ${sp ? sp.name : '물고기'}을(를) 주머니에 넣었어요`);
      SFX.pickup();
    } else { delete D.fish; yardTrim(d.key); showToast('🎣 낚은 물고기를 들고 오면 어항에 넣을 수 있어요'); return true; }
    if (!D.fish.length) delete D.fish;
    renderSubBar();
  } else if (t === 'wall_frame') {
    const D = yardDataW(d.key);
    D.pic = ((D.pic || 0) + 1) % FRAME_PICS.length;
    SFX.ui();
    showToast(`🖼️ ${FRAME_PICS[D.pic]}`);
  } else if (t === 'scarecrow') {
    playAnim(p, 'wave', 1.2); setBubble(p.id, '👋', 1.4);
    setTimeout(() => spawnBurst(d.wx, hy + 0.4, d.wz, 0xf2d28a, 5), 300);
  } else if (t === 'mailbox_deco') {
    const r = [['💌', '장식용 우체통인데… 누가 쪽지를 넣어 뒀어요!'], ['🐌', '편지 대신 달팽이가 살고 있어요'], ['🍂', '낙엽만 한 장 들어 있어요'], ['✨', '반짝이는 먼지뿐이에요']][Math.floor(Math.random() * 4)];
    setBubble(p.id, r[0], 1.8); showToast(`📮 ${r[1]}`); SFX.ui();
  }
  p.swingTimer = 0.2;
  yardTrim(d.key);
  saveGame();
  return true;
}
function yardTrim(key) { const D = state.yard && state.yard[key]; if (D && !Object.keys(D).length) delete state.yard[key]; }
// 어항에 물고기가 있으면 못 치움
function yardBlockRemove(f, where) {
  if (!(typeof TANK_CAP !== 'undefined' ? TANK_CAP[f.type] : f.type === 'aquarium')) return false;
  const D = yardData(deskKeyFor(f, where));
  if (D && D.fish && D.fish.length) { showToast('🐠 어항의 물고기를 먼저 꺼내 주세요'); return true; }
  return false;
}

// ---------------------------------------------------------------- 물뿌리개 (30번)
function waterLeft(p) { return p.waterLeft === undefined ? WATER_MAX : p.waterLeft; }
function refillWater(p, msg) {
  p.waterLeft = WATER_MAX;
  SFX.water();
  setBubble(p.id, '💧', 1.2);
  showToast(msg || '💧 물뿌리개를 가득 채웠어요');
}

// ---------------------------------------------------------------- 이정표 글씨
function openSignModal(key) {
  YARD.signKey = key;
  const D = yardData(key) || {};
  const inp = document.getElementById('sign-input');
  inp.value = D.txt || '';
  document.getElementById('sign-modal').classList.add('show');
  setTimeout(() => inp.focus(), 50);
}
function closeSignModal() { document.getElementById('sign-modal').classList.remove('show'); }
function submitSign() {
  const txt = document.getElementById('sign-input').value.replace(/\s+/g, ' ').trim().slice(0, 14);
  closeSignModal();
  yardSetSign(YARD.signKey, txt);
}
function yardSetSign(key, txt) {
  if (isGuest()) { netRpc('yard', ['sign', key, txt]); return; }
  if (!yardList(['signpost']).some((d) => d.key === key)) return;
  const D = yardDataW(key);
  if (txt) D.txt = String(txt).slice(0, 14); else delete D.txt;
  yardTrim(key);
  SFX.place();
  showToast(txt ? `🪧 이정표에 "${txt}"라고 적었어요` : '🪧 이정표 글씨를 지웠어요');
  saveGame();
}
function bindYardUI() {
  document.getElementById('sign-ok').addEventListener('click', submitSign);
  document.getElementById('btn-close-sign').addEventListener('click', closeSignModal);
  document.getElementById('sign-input').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') submitSign(); if (e.key === 'Escape') closeSignModal(); });
}

// ---------------------------------------------------------------- 3D
function yardCanvasTex(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  return tex;
}
function yardPicTex(i) {
  if (YARD.picTex[i]) return YARD.picTex[i];
  const tex = yardCanvasTex(128, 96, (x, w, h) => {
    const g = (a, b) => { const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, a); gr.addColorStop(1, b); return gr; };
    if (i === 0) { x.fillStyle = g('#ff9a6b', '#ffd1dc'); x.fillRect(0, 0, w, h); x.fillStyle = '#fff2a8'; x.beginPath(); x.arc(64, 58, 18, 0, 7); x.fill(); x.fillStyle = '#3f7fbf'; x.fillRect(0, 60, w, h); x.fillStyle = '#6aa8e0'; for (let k = 0; k < 6; k++) x.fillRect(10 + k * 20, 70 + (k % 2) * 8, 12, 2); }
    else if (i === 1) { x.fillStyle = '#f6ecd6'; x.fillRect(0, 0, w, h); x.fillStyle = '#6c9bd2'; x.fillRect(52, 54, 24, 32); x.fillStyle = '#4f8a4a'; x.fillRect(62, 34, 4, 22); [['#ff7aa2', 50, 30], ['#ffd34e', 66, 22], ['#ff9f5a', 80, 32], ['#c98bff', 60, 40]].forEach(([c, cx, cy]) => { x.fillStyle = c; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill(); }); }
    else if (i === 2) { x.fillStyle = g('#16204a', '#3a3f86'); x.fillRect(0, 0, w, h); x.fillStyle = '#fff6c8'; for (let k = 0; k < 40; k++) x.fillRect((k * 37) % w, (k * 53) % 70, 2, 2); x.beginPath(); x.arc(98, 24, 11, 0, 7); x.fill(); x.fillStyle = '#16204a'; x.beginPath(); x.arc(103, 20, 10, 0, 7); x.fill(); x.fillStyle = '#1c2a3a'; x.fillRect(0, 78, w, h); }
    else if (i === 3) { x.fillStyle = g('#9fd8ff', '#e8f6ff'); x.fillRect(0, 0, w, h); [['#6e8fae', 10, 70, 40, 20], ['#8aa7c2', 60, 70, 96, 14]].forEach(([c, a, b, m, top]) => { x.fillStyle = c; x.beginPath(); x.moveTo(a - 20, b); x.lineTo(m - 20, top); x.lineTo(m + 30, b); x.fill(); }); x.fillStyle = '#ffffff'; x.beginPath(); x.moveTo(70, 22); x.lineTo(76, 14); x.lineTo(82, 22); x.fill(); x.fillStyle = '#4fa3c7'; x.fillRect(0, 70, w, h); x.fillStyle = '#5cab5c'; x.fillRect(0, 88, w, 8); }
    else if (i === 4) { x.fillStyle = '#ffe9c7'; x.fillRect(0, 0, w, h); x.fillStyle = '#f7b267'; x.beginPath(); x.ellipse(64, 66, 34, 18, 0, 0, 7); x.fill(); x.beginPath(); x.arc(36, 52, 14, 0, 7); x.fill(); x.beginPath(); x.moveTo(26, 44); x.lineTo(28, 30); x.lineTo(36, 40); x.moveTo(40, 40); x.lineTo(46, 30); x.lineTo(48, 44); x.fill(); x.strokeStyle = '#5a3d2b'; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 52); x.lineTo(34, 52); x.moveTo(38, 52); x.lineTo(42, 52); x.stroke(); x.fillStyle = '#5a3d2b'; x.font = 'bold 14px sans-serif'; x.fillText('z z', 54, 34); }
    else { const C = ['#ff5a5a', '#ffd34e', '#4f8ad9', '#ffffff', '#7ccf8a']; for (let k = 0; k < 9; k++) { x.fillStyle = C[k % 5]; x.fillRect((k % 3) * 43, Math.floor(k / 3) * 32, 43, 32); } x.strokeStyle = '#222'; x.lineWidth = 4; x.strokeRect(0, 0, w, h); for (let k = 1; k < 3; k++) { x.beginPath(); x.moveTo(k * 43, 0); x.lineTo(k * 43, h); x.moveTo(0, k * 32); x.lineTo(w, k * 32); x.stroke(); } }
  });
  YARD.picTex[i] = tex;
  return tex;
}
function yardBasic(tex) { return applyCurveShader(new THREE.MeshBasicMaterial({ map: tex })); }
function ymesh(geo, color, opts) { const m = new THREE.Mesh(geo, makeMat(color, opts)); m.castShadow = true; return m; }
function yardBuildMesh(type) {
  if (!YARD_TYPES.includes(type)) return null;
  { const tm = typeof tankBuildMesh === 'function' ? tankBuildMesh(type) : null; if (tm) return tm; } // 어항 3종 (systems/fish-tanks.js)
  const g = new THREE.Group();
  const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 10);
  const at = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
  if (type === 'scarecrow') {
    at(ymesh(Cy(0.05, 0.06, 1.7, 6), 0x8a5a33), 0, 0.85, 0);
    at(ymesh(B(1.25, 0.07, 0.07), 0x8a5a33), 0, 1.32, 0);
    at(ymesh(B(0.52, 0.6, 0.3), 0xc0504d), 0, 1.15, 0);
    [[-0.12, 0.002], [0.12, 0.002]].forEach(([x]) => at(ymesh(B(0.04, 0.6, 0.31), 0x8f3634), x, 1.15, 0));
    at(ymesh(B(0.24, 0.12, 0.32), 0xe0c060), -0.5, 1.32, 0); at(ymesh(B(0.24, 0.12, 0.32), 0xe0c060), 0.5, 1.32, 0);
    const head = at(ymesh(new THREE.SphereGeometry(0.23, 12, 9), 0xe3c493), 0, 1.66, 0);
    head.scale.set(1, 1.05, 0.95);
    [-0.08, 0.08].forEach((x) => at(ymesh(B(0.05, 0.05, 0.02), 0x3b2a1a), x, 1.69, 0.22));
    at(ymesh(B(0.12, 0.02, 0.02), 0x3b2a1a), 0, 1.6, 0.225);
    at(ymesh(Cy(0.4, 0.4, 0.03, 16), 0xe8c45c), 0, 1.86, 0);
    at(ymesh(Cy(0.2, 0.24, 0.2, 12), 0xe8c45c), 0, 1.96, 0);
    at(ymesh(Cy(0.245, 0.245, 0.05, 12), 0xc0504d), 0, 1.9, 0);
  } else if (type === 'well') {
    at(ymesh(Cy(0.75, 0.8, 0.7, 14), 0x9aa0a6), 0, 0.35, 0);
    at(ymesh(Cy(0.62, 0.62, 0.02, 14), 0x3d7fb8), 0, 0.64, 0);
    at(ymesh(new THREE.TorusGeometry(0.72, 0.07, 6, 16), 0x80868c), 0, 0.7, 0).rotation.x = Math.PI / 2;
    [-0.72, 0.72].forEach((x) => at(ymesh(B(0.12, 1.75, 0.12), 0x8a5a33), x, 0.95, 0));
    at(ymesh(Cy(0.05, 0.05, 1.5, 6), 0x6b4425), 0, 1.55, 0).rotation.z = Math.PI / 2;
    [-1, 1].forEach((s) => { const r = at(ymesh(B(1.9, 0.06, 0.75), 0xc0504d), 0, 1.95, s * 0.27); r.rotation.x = s * 0.62; });
    at(ymesh(Cy(0.005, 0.005, 0.5, 3), 0xd8c9a8), 0, 1.28, 0);
    at(ymesh(Cy(0.12, 0.1, 0.18, 10), 0x9a6a3c), 0, 0.98, 0);
  } else if (type === 'wood_cart') {
    at(ymesh(B(1.4, 0.12, 0.85), 0xb07a46), 0, 0.55, 0);
    [-0.45, 0.45].forEach((z) => at(ymesh(B(1.4, 0.28, 0.06), 0x9a6a3c), 0, 0.72, z));
    at(ymesh(B(0.06, 0.28, 0.85), 0x9a6a3c), -0.68, 0.72, 0);
    [-0.5, 0.5].forEach((z) => { const w = at(ymesh(Cy(0.34, 0.34, 0.08, 14), 0x6b4425), -0.15, 0.34, z); w.rotation.x = Math.PI / 2; at(ymesh(Cy(0.07, 0.07, 0.1, 8), 0x3b2a1a), -0.15, 0.34, z).rotation.x = Math.PI / 2; });
    [-0.3, 0.3].forEach((z) => { const h = at(ymesh(B(0.85, 0.05, 0.05), 0x8a5a33), 1.05, 0.5, z); h.rotation.z = 0.25; });
    at(ymesh(new THREE.SphereGeometry(0.2, 10, 8), 0xf08a2c), -0.3, 0.8, -0.15).scale.set(1, 0.8, 1);
    at(ymesh(new THREE.SphereGeometry(0.17, 10, 8), 0xf5a742), 0.1, 0.78, 0.15).scale.set(1, 0.8, 1);
    at(ymesh(B(0.42, 0.24, 0.32), 0xe8cf6a), 0.35, 0.74, -0.12);
  } else if (type === 'haybale') {
    at(ymesh(B(1.0, 0.55, 0.7), 0xe3c35a), 0, 0.275, 0);
    [-0.25, 0.25].forEach((x) => at(ymesh(B(0.04, 0.56, 0.71), 0xa8862f), x, 0.275, 0));
    for (let k = 0; k < 6; k++) { const s = at(ymesh(B(0.02, 0.12, 0.02), 0xf0d87a), -0.4 + k * 0.16, 0.58, (k % 2 ? 0.2 : -0.18)); s.rotation.z = (k % 2 ? 0.4 : -0.3); }
  } else if (type === 'signpost') {
    at(ymesh(B(0.1, 1.55, 0.1), 0x8a5a33), 0, 0.77, 0);
    at(ymesh(B(1.05, 0.44, 0.07), 0xc58d53), 0, 1.25, 0);
    const tip = at(ymesh(new THREE.ConeGeometry(0.25, 0.3, 3), 0xc58d53), 0.6, 1.25, 0); tip.rotation.z = -Math.PI / 2; tip.scale.z = 0.25;
    const c = document.createElement('canvas'); c.width = 256; c.height = 96;
    const tex = new THREE.CanvasTexture(c);
    const mat = yardBasic(tex);
    const f1 = at(new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.37), mat), 0, 1.25, 0.037);
    const f2 = at(new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.37), mat), 0, 1.25, -0.037); f2.rotation.y = Math.PI;
    g.userData.sign = { c, ctx: c.getContext('2d'), tex, mat };
    drawSign(g.userData.sign, '');
  } else if (type === 'parasol') {
    at(ymesh(Cy(0.03, 0.03, 2.15, 6), 0xf4efe4), 0, 1.07, 0);
    const tex = yardCanvasTex(128, 16, (x, w) => { for (let k = 0; k < 8; k++) { x.fillStyle = k % 2 ? '#ffffff' : '#ff7a6b'; x.fillRect(k * w / 8, 0, w / 8, 16); } });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.45, 16, 1, true), applyCurveShader(new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })));
    cone.castShadow = true; at(cone, 0, 2.05, 0);
    at(ymesh(new THREE.SphereGeometry(0.06, 8, 6), 0xff7a6b), 0, 2.3, 0);
    at(ymesh(Cy(0.18, 0.2, 0.08, 10), 0xd9c8a5), 0, 0.04, 0);
  } else if (type === 'sunbed') {
    // 머리 쪽 = -z (누우면 -z로 머리)
    [[-0.27, -0.6], [0.27, -0.6], [-0.27, 0.6], [0.27, 0.6]].forEach(([x, z]) => at(ymesh(B(0.05, 0.3, 0.05), 0xf4efe4), x, 0.15, z));
    at(ymesh(B(0.62, 0.06, 1.35), 0xf4efe4), 0, 0.32, 0.12);
    at(ymesh(B(0.56, 0.05, 1.3), 0x5ec2a6), 0, 0.37, 0.12);
    const back = at(ymesh(B(0.62, 0.06, 0.55), 0xf4efe4), 0, 0.5, -0.72); back.rotation.x = 0.55;
    const bt = at(ymesh(B(0.56, 0.05, 0.5), 0x5ec2a6), 0, 0.53, -0.7); bt.rotation.x = 0.55;
    at(ymesh(B(0.5, 0.03, 0.3), 0xfff4e6), 0, 0.41, 0.45);
  } else if (type === 'surfboard') {
    const board = at(ymesh(new THREE.SphereGeometry(0.5, 14, 10), 0x7fd0e8), 0, 1.0, 0);
    board.scale.set(0.62, 2.1, 0.1); board.rotation.z = 0.12;
    const stripe = at(ymesh(B(0.08, 1.9, 0.11), 0xff9f5a), 0.0, 1.0, 0); stripe.rotation.z = 0.12;
    at(ymesh(Cy(0.3, 0.34, 0.12, 10), 0xe8d3a6), 0, 0.06, 0);
    const fin = at(ymesh(B(0.03, 0.16, 0.12), 0x3d4a5a), -0.12, 0.08, -0.06); fin.rotation.z = 0.12;
  } else if (type === 'cooler') {
    at(ymesh(B(0.75, 0.42, 0.46), 0x4f8ad9), 0, 0.23, 0);
    at(ymesh(B(0.79, 0.1, 0.5), 0xf4f4f4), 0, 0.49, 0);
    at(ymesh(B(0.5, 0.04, 0.06), 0xf4f4f4), 0, 0.57, 0);
    [-0.32, 0.32].forEach((x) => at(ymesh(B(0.04, 0.1, 0.06), 0xf4f4f4), x, 0.55, 0));
    at(ymesh(B(0.2, 0.08, 0.02), 0xffd34e), 0.22, 0.3, 0.235);
  } else if (type === 'flower_arch') {
    [-0.9, 0.9].forEach((x) => { at(ymesh(B(0.12, 1.75, 0.12), 0xf4efe4), x, 0.875, 0); for (let k = 0; k < 4; k++) at(ymesh(B(0.2, 0.03, 0.03), 0xf4efe4), x, 0.3 + k * 0.4, 0); });
    const arc = at(ymesh(new THREE.TorusGeometry(0.9, 0.06, 6, 20, Math.PI), 0xf4efe4), 0, 1.75, 0);
    const cols = [0xff8fb0, 0xffffff, 0xffd34e, 0xff6f7f, 0xc98bff];
    for (let k = 0; k < 16; k++) {
      const a = (k / 15) * Math.PI;
      const r = 0.9 + (k % 2 ? 0.05 : -0.05);
      at(ymesh(new THREE.SphereGeometry(0.1, 7, 5), cols[k % cols.length]), Math.cos(a) * r, 1.75 + Math.sin(a) * r, (k % 3 - 1) * 0.06);
      if (k % 2) at(ymesh(new THREE.SphereGeometry(0.08, 6, 4), 0x5aa874), Math.cos(a + 0.1) * r, 1.75 + Math.sin(a + 0.1) * r, 0.08);
    }
    [-0.9, 0.9].forEach((x) => [0.5, 1.1].forEach((y, i) => at(ymesh(new THREE.SphereGeometry(0.09, 6, 4), cols[(i + (x > 0 ? 2 : 0)) % 5]), x + 0.08, y, 0.07)));
    void arc;
  } else if (type === 'stepstone') {
    [[-0.45, -0.4, 0.34], [0.35, -0.05, 0.3], [-0.2, 0.5, 0.32]].forEach(([x, z, r], i) => {
      const s = at(ymesh(Cy(r, r * 1.05, 0.08, 9), [0xb5b0a7, 0xa49f96, 0xc2bdb3][i]), x, 0.04, z);
      s.scale.z = 0.8; s.rotation.y = i; s.castShadow = false; s.receiveShadow = true;
    });
  } else if (type === 'gazebo') {
    at(ymesh(Cy(1.5, 1.55, 0.16, 6), 0xc58d53), 0, 0.08, 0);
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; at(ymesh(B(0.12, 2.1, 0.12), 0xf4efe4), Math.cos(a) * 1.32, 1.12, Math.sin(a) * 1.32); }
    const roof = at(ymesh(new THREE.ConeGeometry(1.85, 0.9, 6), 0x5ea7a0), 0, 2.6, 0); roof.rotation.y = Math.PI / 6;
    at(ymesh(Cy(1.7, 1.7, 0.08, 6), 0xf4efe4), 0, 2.17, 0).rotation.y = Math.PI / 6;
    at(ymesh(new THREE.SphereGeometry(0.1, 8, 6), 0xffd34e), 0, 3.1, 0);
    // 안쪽 벤치 (-z 쪽, 앉으면 +z를 봄)
    at(ymesh(B(1.5, 0.08, 0.42), 0xb07a46), 0, 0.5, -0.85);
    at(ymesh(B(1.5, 0.45, 0.06), 0xb07a46), 0, 0.78, -1.06);
    [-0.65, 0.65].forEach((x) => at(ymesh(B(0.08, 0.34, 0.36), 0x8a5a33), x, 0.33, -0.85));
  } else if (type === 'mailbox_deco') {
    at(ymesh(B(0.1, 1.0, 0.1), 0x8a5a33), 0, 0.5, 0);
    at(ymesh(B(0.38, 0.32, 0.55), 0xd94c4c), 0, 1.12, 0);
    const top = at(ymesh(Cy(0.19, 0.19, 0.55, 12, 1), 0xd94c4c), 0, 1.28, 0); top.rotation.x = Math.PI / 2; top.scale.y = 1;
    at(ymesh(B(0.04, 0.3, 0.04), 0xffd34e), 0.22, 1.32, -0.1);
    at(ymesh(B(0.04, 0.1, 0.14), 0xffd34e), 0.22, 1.45, -0.04);
    at(ymesh(B(0.2, 0.04, 0.02), 0x3b2a1a), 0, 1.2, 0.28);
  } else if (type === 'windmill') {
    at(ymesh(Cy(0.42, 0.68, 2.2, 8), 0xf4ead8), 0, 1.1, 0);
    at(ymesh(B(0.3, 0.5, 0.05), 0x8a5a33), 0, 0.25, 0.6);
    at(ymesh(B(0.22, 0.26, 0.05), 0x9fc8e8), 0, 1.3, 0.48);
    const roof = at(ymesh(new THREE.ConeGeometry(0.62, 0.75, 8), 0xc0504d), 0, 2.55, 0); void roof;
    const blades = new THREE.Group(); blades.position.set(0, 2.05, 0.62); g.add(blades);
    blades.add(ymesh(Cy(0.08, 0.08, 0.16, 8), 0x6b4425)); blades.children[0].rotation.x = Math.PI / 2;
    for (let k = 0; k < 4; k++) {
      const arm = new THREE.Group(); arm.rotation.z = k * Math.PI / 2;
      const bar = ymesh(B(0.06, 1.25, 0.04), 0x8a5a33); bar.position.y = 0.66;
      const sail = ymesh(B(0.3, 0.95, 0.02), 0xfff8ea); sail.position.set(0.17, 0.78, 0.01);
      arm.add(bar, sail); blades.add(arm);
    }
    g.userData.spin = blades;
  } else if (type === 'kitchen_island') {
    at(ymesh(B(1.6, 0.82, 0.78), 0x8fb9a8), 0, 0.41, 0);
    at(ymesh(B(1.7, 0.08, 0.86), 0xf2efe9), 0, 0.86, 0);
    at(ymesh(B(0.5, 0.02, 0.4), 0x9aa7b0), -0.35, 0.905, 0);
    at(ymesh(Cy(0.025, 0.025, 0.3, 6), 0xd0d6da), -0.35, 1.05, -0.25);
    const sp = at(ymesh(Cy(0.02, 0.02, 0.2, 6), 0xd0d6da), -0.35, 1.19, -0.16); sp.rotation.x = Math.PI / 2;
    at(ymesh(Cy(0.16, 0.14, 0.1, 12), 0x3d3b4a), 0.4, 0.95, 0.05);
    at(ymesh(B(0.3, 0.03, 0.2), 0xd9a066), 0.45, 0.915, -0.25);
    [-0.6, 0, 0.6].forEach((x) => at(ymesh(B(0.12, 0.03, 0.02), 0xf2efe9), x, 0.62, 0.4));
  } else if (type === 'mini_fridge') {
    at(ymesh(B(0.68, 1.05, 0.6), 0x9fdccf), 0, 0.525, 0);
    at(ymesh(B(0.6, 0.95, 0.02), 0xfafafa), 0, 0.53, 0.29);
    const door = new THREE.Group(); door.position.set(-0.34, 0, 0.31); g.add(door);
    const dm = ymesh(B(0.68, 1.0, 0.06), 0x8fd3c5); dm.position.set(0.34, 0.53, 0.03); door.add(dm);
    const hd = ymesh(B(0.04, 0.3, 0.04), 0xf4efe4); hd.position.set(0.6, 0.62, 0.08); door.add(hd);
    [[-0.12, 0.75, 0xffd34e], [0.1, 0.72, 0xff7a6b], [0.0, 0.4, 0x7fb7d9]].forEach(([x, y, c]) => at(ymesh(Cy(0.06, 0.06, 0.18, 8), c), x, y, 0.15));
    g.userData.door = door;
  } else if (type === 'turntable') {
    at(ymesh(B(1.1, 0.55, 0.5), 0xa8743f), 0, 0.275, 0);
    at(ymesh(B(0.96, 0.02, 0.02), 0x6b4425), 0, 0.3, 0.255);
    at(ymesh(B(0.64, 0.08, 0.46), 0x3d3b4a), 0, 0.59, 0);
    const plat = new THREE.Group(); plat.position.set(-0.08, 0.64, 0); g.add(plat);
    plat.add(ymesh(Cy(0.19, 0.19, 0.02, 20), 0x1c1c22));
    const lab = ymesh(Cy(0.06, 0.06, 0.025, 12), 0xff7a6b); plat.add(lab);
    const dot = ymesh(B(0.03, 0.03, 0.03), 0xffffff); dot.position.set(0.04, 0.01, 0); plat.add(dot);
    const arm = at(ymesh(B(0.025, 0.025, 0.3), 0xd0d6da), 0.2, 0.67, -0.02); arm.rotation.y = 0.35;
    at(ymesh(Cy(0.03, 0.03, 0.06, 8), 0xd0d6da), 0.22, 0.65, -0.16);
    [-0.68, 0.68].forEach((x) => { at(ymesh(B(0.24, 0.42, 0.26), 0x5a4636), x, 0.76, 0); at(ymesh(Cy(0.07, 0.07, 0.02, 12), 0x2a2a2a), x, 0.8, 0.135).rotation.x = Math.PI / 2; });
    g.userData.platter = plat;
  } else if (type === 'aquarium') {
    at(ymesh(B(1.35, 0.55, 0.52), 0x5a4636), 0, 0.275, 0);
    at(ymesh(B(1.25, 0.04, 0.46), 0xf0dca8), 0, 0.57, 0);
    const water = at(new THREE.Mesh(B(1.2, 0.58, 0.42), makeMat(0x6cc3e8, { transparent: true, opacity: 0.38 })), 0, 0.87, 0);
    water.renderOrder = 2;
    const glass = at(new THREE.Mesh(B(1.26, 0.66, 0.48), makeMat(0xd9f3fb, { transparent: true, opacity: 0.18 })), 0, 0.88, 0);
    glass.renderOrder = 3;
    at(ymesh(B(1.3, 0.05, 0.5), 0x3d4a5a), 0, 1.22, 0);
    [[-0.45, 0x4f9b3a, 0.3], [-0.35, 0x5aa874, 0.22], [0.42, 0x4f9b3a, 0.26]].forEach(([x, c, h]) => at(ymesh(new THREE.ConeGeometry(0.05, h, 5), c), x, 0.59 + h / 2, -0.1));
    at(ymesh(new THREE.SphereGeometry(0.08, 7, 5), 0xa49f96), 0.25, 0.62, -0.08).scale.y = 0.6;
    const fishG = new THREE.Group(); fishG.position.y = 0.87; g.add(fishG);
    g.userData.fishG = fishG;
  } else if (type === 'wall_frame') {
    at(ymesh(B(0.92, 0.72, 0.05), 0xb07a46), 0, 1.55, 0);
    const pic = at(new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.58), yardBasic(yardPicTex(0))), 0, 1.55, 0.03);
    at(ymesh(Cy(0.01, 0.01, 0.3, 3), 0x3b2a1a), 0, 2.0, -0.01).rotation.z = 0.9;
    g.userData.pic = pic;
  }
  g.traverse((o) => { if (o.isMesh && o.castShadow === undefined) o.castShadow = true; });
  return g;
}
function drawSign(S, txt) {
  const x = S.ctx;
  x.fillStyle = '#c58d53'; x.fillRect(0, 0, 256, 96);
  x.strokeStyle = '#9a6a3c'; x.lineWidth = 3;
  for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(0, 12 + k * 24); x.lineTo(256, 14 + k * 24); x.stroke(); }
  x.fillStyle = '#3b2a1a';
  const t = txt || '';
  x.font = `bold ${t.length > 9 ? 30 : 40}px sans-serif`;
  x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(t, 128, 50);
  S.tex.needsUpdate = true;
}
function yardRefresh(d) {
  const mesh = d.f.mesh;
  if (!mesh) return;
  const D = yardData(d.key);
  const sig = JSON.stringify(D ? { t: D.txt, p: D.pic, f: D.fish } : null);
  if (mesh.userData.ysig === sig) return;
  mesh.userData.ysig = sig;
  if (mesh.userData.sign) drawSign(mesh.userData.sign, D && D.txt);
  if (mesh.userData.pic) { const m = mesh.userData.pic.material; m.map = yardPicTex((D && D.pic) || 0); m.needsUpdate = true; }
  if (mesh.userData.tanks) tankRefreshFish(mesh, D && D.fish); // 어항: 진짜 물고기 모양 (systems/fish-tanks.js)
  const fg = mesh.userData.tanks ? null : mesh.userData.fishG;
  if (fg) {
    while (fg.children.length) { const c = fg.children[fg.children.length - 1]; fg.remove(c); disposeGeometries(c); }
    ((D && D.fish) || []).forEach((id, i) => {
      const sp = FISH_LIST.find((f) => 'fish_' + f.id === id);
      const col = sp ? sp.color : 0xff8a3d;
      const fish = new THREE.Group();
      const body = ymesh(new THREE.SphereGeometry(0.06, 8, 6), col); body.scale.set(1.7, 1, 0.6);
      const tail = ymesh(new THREE.ConeGeometry(0.045, 0.07, 4), col); tail.rotation.z = Math.PI / 2; tail.position.x = -0.12;
      const eye = ymesh(new THREE.SphereGeometry(0.012, 5, 4), 0x222222); eye.position.set(0.07, 0.015, 0.03);
      fish.add(body, tail, eye);
      fish.userData.ph = i * 1.7 + 0.4; fish.userData.sp = 0.6 + (i % 3) * 0.18;
      fg.add(fish);
    });
  }
}

// ---------------------------------------------------------------- 매 프레임
function tickYard(dt, elapsed) {
  const list = yardList();
  const now = Date.now();
  let music = null, md = Infinity;
  const me = players && players[(typeof focusLocalPid === 'function' ? focusLocalPid() : 1) - 1];
  list.forEach((d) => {
    const m = d.f.mesh;
    if (!m) return;
    const t = d.f.type;
    if (m.userData.sign) { const dim = state.timeIndex === 2 && !state.insideHouse ? 0.5 : state.timeIndex === 1 && !state.insideHouse ? 0.85 : 1; m.userData.sign.mat.color.setScalar(dim); }
    if (t === 'windmill' && m.userData.spin) m.userData.spin.rotation.z -= dt * 0.9;
    if (t === 'mini_fridge' && m.userData.door) {
      const D = yardData(d.key);
      const open = D && D.open && now - D.open < 1600;
      const r = m.userData.door.rotation;
      r.y += ((open ? -1.6 : 0) - r.y) * Math.min(1, dt * 7);
    }
    if (m.userData.tanks) tankTick(m, elapsed, dt);
    else if (t === 'aquarium' && m.userData.fishG) {
      m.userData.fishG.children.forEach((f) => {
        const a = elapsed * f.userData.sp + f.userData.ph;
        f.position.set(Math.cos(a) * 0.42, Math.sin(a * 1.7) * 0.12, Math.sin(a) * 0.12);
        f.rotation.y = Math.atan2(-Math.cos(a) * 0.12, -Math.sin(a) * 0.42); // 헤엄치는 방향(+x가 머리)
      });
    }
    if (t === 'turntable') {
      const D = yardData(d.key);
      if (D && D.trk) {
        if (m.userData.platter) m.userData.platter.rotation.y += dt * 3.5;
        if (me) { const dd = dist2D(me.x, me.z, d.wx, d.wz); if (dd < md) { md = dd; music = D.trk; } }
      }
    }
  });
  YARD.t -= dt;
  if (YARD.t <= 0) { YARD.t = 0.25; list.forEach(yardRefresh); }
  YARD.prune -= dt;
  if (YARD.prune <= 0 && !isGuest()) {
    YARD.prune = 3;
    const w = deskWhere();
    if (w && state.yard) {
      const live = new Set(list.map((d) => d.key));
      Object.keys(state.yard).forEach((k) => { if (k.startsWith(w + ':') && !live.has(k)) delete state.yard[k]; });
    }
  }
  tickYardMusic(music, md);
}

// ---------------------------------------------------------------- 턴테이블 음악 (간단한 순서 연주기)
function yardNoise(c) {
  if (YARD.music.noise) return YARD.music.noise;
  const b = c.createBuffer(1, c.sampleRate * 0.5, c.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (YARD.music.noise = b);
}
function mtof(n) { return 440 * Math.pow(2, (n - 69) / 12); }
function yardVoice(c, out, t, note, dur, type, vol) {
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(mtof(note), t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
function yardHit(c, out, t, kind, vol) {
  if (kind === 'kick') {
    const o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.18);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.25);
  } else {
    const s = c.createBufferSource(); s.buffer = yardNoise(c);
    const f = c.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = kind === 'hat' ? 7000 : 2500;
    const g = c.createGain(); const dur = kind === 'hat' ? 0.05 : 0.02;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }
}
function tickYardMusic(trk, dist) {
  const M = YARD.music;
  const target = trk && !SFX.isMuted() ? Math.max(0, 1 - dist / 14) * 0.55 : 0;
  if (!trk && !M.gain) return;
  const c = SFX.audioCtx ? SFX.audioCtx() : null;
  if (!c) return;
  if (!M.gain) { M.gain = c.createGain(); M.gain.gain.value = 0; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; M.gain.connect(lp); lp.connect(SFX.musicOut() || c.destination); }
  M.vol += (target - M.vol) * 0.08;
  M.gain.gain.setTargetAtTime(M.vol, c.currentTime, 0.05);
  if (trk && trk !== M.trk) { M.trk = trk; M.step = 0; M.next = c.currentTime + 0.05; }
  if (!M.trk || M.vol < 0.003) { if (!trk) M.trk = 0; return; }
  const T = YARD_TRACKS[M.trk];
  const step8 = 60 / T.bpm / 2;
  if (M.next < c.currentTime - 0.5) M.next = c.currentTime + 0.05;
  while (M.next < c.currentTime + 0.25) {
    const s = M.step, t = M.next;
    const bar = Math.floor(s / 8) % T.chords.length, k = s % 8;
    const ch = T.chords[bar];
    if (k === 0 || k === 4) { yardVoice(c, M.gain, t, ch[0] - 12, step8 * 3.5, 'triangle', 0.16); yardHit(c, M.gain, t, 'kick', 0.18); }
    if (k === 0) ch.forEach((n) => yardVoice(c, M.gain, t, n, step8 * 7.5, 'sine', 0.035));
    yardVoice(c, M.gain, t, ch[k % ch.length] + 12, step8 * 1.6, T.wave, T.wave === 'square' ? 0.018 : 0.045);
    // 멜로디: 마디·박자로 정해지는 음 (매번 같은 노래)
    const h = Math.sin((s % 32) * 12.9898 + M.trk * 78.233) * 43758.5453;
    const r = h - Math.floor(h);
    if (k % 2 === 0 && r > 0.35) yardVoice(c, M.gain, t, T.root + T.scale[Math.floor(r * 97) % T.scale.length] + (r > 0.85 ? 12 : 0), step8 * 1.8, 'sine', 0.06);
    if (T.hat && k % 2 === 1) yardHit(c, M.gain, t, 'hat', 0.03);
    if (T.crackle && Math.random() < 0.6) yardHit(c, M.gain, t + Math.random() * step8, 'crackle', 0.012);
    M.step += 1; M.next += step8;
  }
}
