// ============================================================================
// [꽃 교배] 놀러와요 동물의 숲식 — 부모 색 조합표 (유전자 계산 없음)
//  - 4종: 🌹 장미 · 🌷 튤립 · 🌼 팬지 · 🌸 코스모스 (상점 씨앗: 빨강·노랑·하양)
//  - 같은 종류가 8방향으로 붙어 피어 있으면, 다음 날 주변 빈 칸에 아기 꽃이 핌
//    확률: 물 안 줌 5% · 물 줌 20% · 비 25% · 상대가 대신 물 줌(품앗이) ×2 (최대 50%) · 비료 +10%
//  - 🌟 금장미: 검은 장미에 둘이 같은 날 물을 주면 다음 날 45% (혼자 하는 섬: 물 + 비료면 30%)
//  - 🤍 은방울꽃: 섬 수첩 별 5개가 되면 섬 가장자리에 저절로 핌 (최대 3송이)
//  - 씨앗 → 새싹 → 봉오리 → 꽃 (하루씩). 꺾은 꽃은 다시 심으면 바로 핌. 괭이로 파내면 가방으로
//  - 처음 핀 색은 도감(🌸 꽃 탭)에 날짜 · 물 준 사람과 함께 남음
//  - 저장·온라인: state.toys.fb (칸: "x,z" 정수 좌표) · state.toys.fdex — 판정은 방장
// ============================================================================
const FLOWER_SP = {
  rose: { name: '장미', icon: '🌹' },
  tulip: { name: '튤립', icon: '🌷' },
  pansy: { name: '팬지', icon: '🌼' },
  cosmos: { name: '코스모스', icon: '🌸' },
  lily: { name: '은방울꽃', icon: '🤍', special: true },
};
const FLOWER_BASE = ['red', 'yellow', 'white'];
const FLOWER_COL = {
  red: { n: '빨간', h: 0xe8434b, k: '빨강' }, yellow: { n: '노란', h: 0xffd84a, k: '노랑' }, white: { n: '하얀', h: 0xfbf8f0, k: '하양' },
  pink: { n: '분홍', h: 0xff9ec4, k: '분홍' }, orange: { n: '주황', h: 0xff9a3c, k: '주황' }, purple: { n: '보라', h: 0xa070d8, k: '보라' },
  black: { n: '검은', h: 0x3b2a3e, k: '검정' }, blue: { n: '파란', h: 0x5a8cf0, k: '파랑' }, gold: { n: '금빛', h: 0xf6c544, k: '금빛' },
};
// 부모 색(가나다 정렬 아님: 영문 정렬) → 아기 색
const FLOWER_RECIPES = {
  rose: { 'red+white': 'pink', 'red+yellow': 'orange', 'white+white': 'purple', 'red+red': 'black', 'black+purple': 'blue' },
  tulip: { 'red+white': 'pink', 'red+yellow': 'purple', 'red+red': 'black', 'yellow+yellow': 'black' },
  pansy: { 'red+yellow': 'orange', 'red+red': 'purple', 'white+white': 'blue' },
  cosmos: { 'red+white': 'pink', 'red+yellow': 'orange', 'red+red': 'black' },
};
const FLOWER_RARE = { 'rose:blue': 0.35 }; // 희귀 교배는 확률을 더 낮춤
const FLOWER_SEED_PRICE = 60;
function flowerPrice(sp, c) {
  if (sp === 'lily') return 1500;
  if (c === 'gold') return 2400;
  if (sp === 'rose' && c === 'blue') return 1600;
  if (c === 'black') return 360;
  if (FLOWER_BASE.includes(c)) return 80;
  return 220;
}
// 도감에 나오는 색 (종류별)
function flowerColorsOf(sp) {
  if (sp === 'lily') return ['white'];
  const out = FLOWER_BASE.slice();
  Object.values(FLOWER_RECIPES[sp] || {}).forEach((c) => { if (!out.includes(c)) out.push(c); });
  if (sp === 'rose') out.push('gold');
  return out;
}
const flowerName = (sp, c) => (sp === 'lily' ? '은방울꽃' : `${FLOWER_COL[c].n} ${FLOWER_SP[sp].name}`);
const flowerItemId = (sp, c, seed) => `${seed ? 'fs' : 'fl'}_${sp}_${c}`;
function flowerParseItem(id) { const m = /^(fs|fl)_([a-z]+)_([a-z]+)$/.exec(id || ''); return m && FLOWER_SP[m[2]] && FLOWER_COL[m[3]] ? { seed: m[1] === 'fs', sp: m[2], c: m[3] } : null; }
function flowerIsItem(id) { return !!flowerParseItem(id); }
function flowerAddItem(sp, c, seed) {
  addHarvestItem(flowerItemId(sp, c, seed), seed ? `${flowerName(sp, c)} 씨앗` : flowerName(sp, c), FLOWER_SP[sp].icon, seed ? FLOWER_SEED_PRICE / 2 : flowerPrice(sp, c));
}

// ---------------------------------------------------------------- 상태
function flowerBeds() { if (!state.toys || typeof state.toys !== 'object') state.toys = {}; if (!state.toys.fb || typeof state.toys.fb !== 'object') state.toys.fb = {}; return state.toys.fb; }
function flowerDex() { if (!state.toys || typeof state.toys !== 'object') state.toys = {}; if (!state.toys.fdex || typeof state.toys.fdex !== 'object') state.toys.fdex = {}; return state.toys.fdex; }
const flowerKey = (x, z) => `${x},${z}`;
function flowerOutdoorTown(x, z) { return !state.insideHouse && !state.insideShop && !state.insideMuseum && !inForest(x, z); }

// 이 칸에 꽃을 심을 수 있나 → '' 이면 가능
function flowerWhyNot(x, z) {
  if (!flowerOutdoorTown(x, z)) return '여기엔 꽃을 심을 수 없어요';
  if (flowerBeds()[flowerKey(x, z)]) return '이미 꽃이 있어요';
  if (x < -35 || x > 35 || z < -33 || z > 23) return '풀밭에 심어요';
  if (isWater(x, z) || isBlocked(x, z, 0.3) || isInRiver(x, z) || isInPond(x, z) || isOnBridge(x, z) || isCliffEdge(x, z, 0.5) || rampAt(x, z)) return '여기엔 꽃을 심을 수 없어요';
  let plot = false;
  state.plots.forEach((pl) => { if (Math.abs(pl.gx * TILE_SIZE - x) <= 1 && Math.abs(pl.gz * TILE_SIZE - z) <= 1) plot = true; });
  if (plot) return '밭 위에는 꽃을 심을 수 없어요';
  if (state.placedFurniture.some((f) => furnFoot(f.type) && furnHit(f, f.x, f.z, x, z, 0.15))) return '가구가 있어요';
  return '';
}
function flowerCellAhead(p) {
  return { x: Math.round(p.x + Math.sin(p.rotY) * 1.25), z: Math.round(p.z + Math.cos(p.rotY) * 1.25) };
}

// ---------------------------------------------------------------- 안내 문구
function flowerPrompt(p) {
  if (!flowerOutdoorTown(p.x, p.z)) return '';
  const C = flowerCellAhead(p), b = flowerBeds()[flowerKey(C.x, C.z)], tool = state.tool;
  if (b) {
    const nm = flowerName(b.s, b.c);
    if (tool === 'water') return waterLeft(p) > 0 ? `💧 ${b.g === 2 ? nm : FLOWER_SP[b.s].name}에 물 주기 (💧${waterLeft(p)}/${WATER_MAX})` : '';
    if (tool === 'fert' && FERTILIZERS[state.selectedFert]) return b.f ? '' : `🌸 꽃에 비료 뿌리기 (교배 +10%)`;
    if (tool === 'hoe') return `⛏️ ${b.g === 0 ? '새싹' : nm} 파내기`;
    if (tool === 'none' || tool === 'flower') return b.g === 2 ? `${FLOWER_SP[b.s].icon} ${nm} 뽑기` : `🌱 ${FLOWER_SP[b.s].name} ${b.g === 1 ? '봉오리' : '새싹'} 뽑기`;
    return '';
  }
  if (tool === 'flower') {
    const it = flowerParseItem(state.selectedFlower);
    if (!it || !(state.inventory.harvest[state.selectedFlower] || {}).count) return '가방에서 심을 꽃이나 씨앗을 골라요';
    const why = flowerWhyNot(C.x, C.z);
    return why ? `🚫 ${why}` : `${FLOWER_SP[it.sp].icon} ${it.seed ? flowerName(it.sp, it.c) + ' 씨앗' : flowerName(it.sp, it.c)} 심기 (${state.inventory.harvest[state.selectedFlower].count})`;
  }
  return '';
}

// ---------------------------------------------------------------- E
function flowerTry(p) {
  if (!flowerOutdoorTown(p.x, p.z)) return false;
  const B = flowerBeds(), C = flowerCellAhead(p), k = flowerKey(C.x, C.z), b = B[k], tool = state.tool;
  const gy = groundHeightAt(C.x, C.z);
  if (b) {
    if (tool === 'water') {
      if (waterLeft(p) <= 0) return false; // 빈 물뿌리개: 원래 안내로
      p.waterLeft = waterLeft(p) - 1;
      let help = false;
      [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dz]) => { // 앞 칸 + 십자 네 칸
        const q = B[flowerKey(C.x + dx, C.z + dz)];
        if (!q) return;
        if (!Array.isArray(q.w)) q.w = [];
        if (!q.w.includes(p.id)) q.w.push(p.id);
        if (q.o && q.o !== p.id) help = true;
      });
      p.swingTimer = 0.28; SFX.water();
      spawnBurst(C.x, gy + 0.45, C.z, 0x5cc9ff, 10);
      if (help) { spawnBurst(C.x, gy + 0.7, C.z, 0xffd84a, 12); if (!state.toys.fHelpToast || state.toys.fHelpToast !== state.day) { state.toys.fHelpToast = state.day; showToast('💞 품앗이 물 주기! 내일 교배 확률이 2배예요'); } }
      flowerDirty(); saveGame();
      return true;
    }
    if (tool === 'fert' && FERTILIZERS[state.selectedFert]) {
      const it = state.inventory.harvest[state.selectedFert];
      if (!it || it.count <= 0) return false;
      if (b.f) { showToast('🌸 이 꽃엔 벌써 비료를 줬어요'); return true; }
      it.count -= 1; b.f = 1;
      p.swingTimer = 0.28; SFX.plant();
      spawnBurst(C.x, gy + 0.3, C.z, 0xc9a26a, 8);
      showToast('🌸 꽃에 비료를 줬어요 · 내일 교배가 잘 돼요');
      renderSubBar(); flowerDirty(); saveGame();
      return true;
    }
    if (tool === 'hoe') { // 파내서 가방으로 (옮겨 심기)
      delete B[k];
      flowerAddItem(b.s, b.c, b.g === 0);
      p.swingTimer = 0.28; SFX.pluck();
      spawnBurst(C.x, gy + 0.2, C.z, 0x8b5a34, 8);
      showToast(`⛏️ ${b.g === 0 ? flowerName(b.s, b.c) + ' 씨앗' : flowerName(b.s, b.c)}을(를) 파서 가방에 넣었어요`);
      renderSubBar(); flowerDirty(); saveGame();
      return true;
    }
    if (tool === 'none' || tool === 'flower') {
      delete B[k];
      flowerAddItem(b.s, b.c, b.g < 2); // 덜 자란 건 씨앗으로
      p.swingTimer = 0.24; SFX.pickup();
      spawnBurst(C.x, gy + 0.4, C.z, FLOWER_COL[b.c].h, 8);
      showToast(b.g < 2 ? `🌱 ${FLOWER_SP[b.s].name} 새싹을 뽑았어요` : `${FLOWER_SP[b.s].icon} ${flowerName(b.s, b.c)}을(를) 뽑았어요`);
      renderSubBar(); flowerDirty(); saveGame();
      return true;
    }
    return false;
  }
  if (tool === 'hoe') { // 꽃이 있는 칸은 밭으로 갈지 않음
    const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
    const gx = Math.round((p.x + fx * 1.65) / TILE_SIZE), gz = Math.round((p.z + fz * 1.65) / TILE_SIZE);
    const has = Object.keys(B).some((kk) => { const [x, z] = kk.split(',').map(Number); return Math.abs(x - gx * TILE_SIZE) <= 1 && Math.abs(z - gz * TILE_SIZE) <= 1; });
    if (has && !state.plots.get(`${gx},${gz}`)) { showToast('🌸 꽃이 있는 곳은 밭을 갈 수 없어요'); return true; }
    return false;
  }
  if (tool === 'flower') {
    const it = flowerParseItem(state.selectedFlower), inv = state.inventory.harvest[state.selectedFlower];
    if (!it || !inv || inv.count <= 0) { showToast('🌸 가방에서 심을 꽃이나 씨앗을 골라요'); return true; }
    const why = flowerWhyNot(C.x, C.z);
    if (why) { showToast(`🚫 ${why}`); return true; }
    inv.count -= 1;
    B[k] = { s: it.sp, c: it.c, g: it.seed ? 0 : 2, o: p.id, w: [], f: 0, d: state.day };
    p.swingTimer = 0.28; SFX.plant();
    spawnBurst(C.x, gy + 0.25, C.z, 0x7cd44a, 7);
    if (!it.seed) flowerRecord(it.sp, it.c, [p.id], false);
    if (inv.count <= 0) state.tool = 'none';
    renderSubBar(); flowerDirty(); saveGame();
    return true;
  }
  return false;
}

// 도감 기록 (처음 핀 색)
function flowerRecord(sp, c, by, announce) {
  const D = flowerDex(), k = `${sp}_${c}`;
  if (D[k]) return false;
  D[k] = { d: state.day, by: Array.from(new Set((by || []).filter((x) => x === 1 || x === 2))) };
  if (announce) {
    const who = D[k].by.length ? ` (물 준 사람: ${D[k].by.map((x) => x + 'P').join('·')})` : '';
    setTimeout(() => toastBoth(`${FLOWER_SP[sp].icon} 처음 핀 색이에요: ${flowerName(sp, c)}!${who}`), 2600);
  }
  return true;
}

// ---------------------------------------------------------------- 다음 날 (방장)
function flowerNewDay(rainy) {
  const B = flowerBeds();
  const keys = Object.keys(B);
  const solo = !state.coop && !(typeof isOnline === 'function' && isOnline());
  // 1) 비가 오면 모두 물 받은 것으로
  if (rainy) keys.forEach((k) => { const b = B[k]; if (!Array.isArray(b.w)) b.w = []; if (!b.w.includes('r')) b.w.push('r'); });
  // 2) 금장미
  let golds = 0;
  keys.forEach((k) => {
    const b = B[k];
    if (b.s !== 'rose' || b.c !== 'black' || b.g !== 2) return;
    const w = b.w || [];
    const both = w.includes(1) && w.includes(2);
    const ch = both ? 0.45 : solo && w.some((x) => x === 1) && b.f ? 0.3 : 0;
    if (ch && Math.random() < ch) { b.c = 'gold'; golds++; flowerRecord('rose', 'gold', w, true); }
  });
  // 3) 교배: 활짝 핀 꽃만, 한 송이는 하루 한 번만 부모가 됨
  const bloom = keys.filter((k) => B[k].g === 2 && B[k].s !== 'lily');
  for (let i = bloom.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bloom[i], bloom[j]] = [bloom[j], bloom[i]]; }
  const used = new Set();
  const born = [];
  const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  const xz = (k) => k.split(',').map(Number);
  for (const ka of bloom) {
    if (born.length >= 8) break;
    if (used.has(ka)) continue;
    const A = B[ka], [ax, az] = xz(ka);
    const mates = N8.map(([dx, dz]) => flowerKey(ax + dx, az + dz)).filter((kb) => !used.has(kb) && B[kb] && B[kb].g === 2 && B[kb].s === A.s && bloom.includes(kb));
    if (!mates.length) continue;
    const kb = mates[Math.floor(Math.random() * mates.length)], Bb = B[kb];
    used.add(ka); used.add(kb);
    const wet = (q) => (q.w || []).length > 0;
    let ch = rainy ? 0.25 : wet(A) || wet(Bb) ? 0.2 : 0.05;
    const helped = (q) => (q.w || []).some((x) => (x === 1 || x === 2) && q.o && x !== q.o);
    if (helped(A) || helped(Bb)) ch *= 2;
    ch = Math.min(0.5, ch) + (A.f ? 0.1 : 0) + (Bb.f ? 0.1 : 0);
    const pair = [A.c, Bb.c].sort().join('+');
    const rec = (FLOWER_RECIPES[A.s] || {})[pair];
    const child = rec || (Math.random() < 0.5 ? A.c : Bb.c);
    if (FLOWER_RARE[`${A.s}:${child}`]) ch *= FLOWER_RARE[`${A.s}:${child}`];
    if (Math.random() >= ch) continue;
    // 두 부모 둘레의 빈 칸
    const [bx, bz] = xz(kb);
    const spots = [];
    [[ax, az], [bx, bz]].forEach(([px, pz]) => N8.forEach(([dx, dz]) => { const x = px + dx, z = pz + dz, k = flowerKey(x, z); if (!B[k] && !spots.includes(k) && !flowerWhyNot(x, z)) spots.push(k); }));
    if (!spots.length) continue;
    const ks = spots[Math.floor(Math.random() * spots.length)];
    B[ks] = { s: A.s, c: child, g: 2, o: A.o || Bb.o || 1, w: [], f: 0, d: state.day, kid: 1 };
    born.push(ks);
    const by = (A.w || []).concat(Bb.w || []);
    flowerRecord(A.s, child, by, true);
  }
  // 4) 자라기 · 물·비료는 하루만
  keys.forEach((k) => { const b = B[k]; if (!b) return; if (b.g < 2) { b.g += 1; if (b.g === 2) flowerRecord(b.s, b.c, [b.o], false); } b.w = []; if (used.has(k)) b.f = 0; });
  // 5) 은방울꽃: 별 5개 섬
  let lily = false;
  try {
    if (typeof islandScore === 'function' && islandScore().stars >= 5 && Object.values(B).filter((b) => b.s === 'lily').length < 3 && Math.random() < 0.5) {
      for (let t = 0; t < 80 && !lily; t++) {
        const edge = Math.random() < 0.5;
        const x = edge ? (Math.random() < 0.5 ? -1 : 1) * (30 + Math.floor(Math.random() * 5)) : Math.round(-30 + Math.random() * 60);
        const z = edge ? Math.round(-30 + Math.random() * 50) : -31 - Math.floor(Math.random() * 2);
        if (flowerWhyNot(x, z)) continue;
        B[flowerKey(x, z)] = { s: 'lily', c: 'white', g: 2, o: 0, w: [], f: 0, d: state.day };
        lily = true;
        flowerRecord('lily', 'white', [], false);
      }
    }
  } catch (e) {}
  if (born.length) setTimeout(() => toastBoth(`🌷 밤사이 꽃 ${born.length}송이가 새로 피었어요`), 2000);
  if (golds) setTimeout(() => toastBoth('🌟 검은 장미가 금장미로 바뀌었어요!'), 3200);
  if (lily) setTimeout(() => toastBoth('🤍 섬 가장자리 어딘가에 은방울꽃이 피었어요'), 4200);
  flowerDirty();
}

// ---------------------------------------------------------------- 모양 (바뀔 때만 다시 만들어 한 덩어리로)
const FLOWERS_VIS = { group: null, sig: '', t: 0, dirty: true, sparks: null };
function flowerDirty() { FLOWERS_VIS.dirty = true; }
function flowerSig() {
  const B = flowerBeds();
  return Object.keys(B).sort().map((k) => { const b = B[k]; return `${k}${b.s[0]}${b.c}${b.g}${(b.w || []).length ? 'w' : ''}${b.f ? 'f' : ''}${(b.w || []).some((x) => (x === 1 || x === 2) && b.o && x !== b.o) ? 'h' : ''}`; }).join('|');
}
function flowerBuild() {
  if (FLOWERS_VIS.group) { scene.remove(FLOWERS_VIS.group); disposeGeometries(FLOWERS_VIS.group); FLOWERS_VIS.group = null; }
  const B = flowerBeds(), keys = Object.keys(B);
  if (!keys.length) return;
  const g = new THREE.Group();
  const add = (geo, color, x, y, z, sx, sy, sz, rx, ry, rz) => {
    const m = new THREE.Mesh(geo, makeMat(color));
    m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz); if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    g.add(m); return m;
  };
  const leaf = 0x4f9b3a, stemC = 0x3d8a3a, wetC = 0x6b4a2c;
  const sparks = [];
  keys.forEach((k) => {
    const b = B[k], [x, z] = k.split(',').map(Number), y = groundHeightAt(x, z);
    const col = FLOWER_COL[b.c] ? FLOWER_COL[b.c].h : 0xffffff;
    const dark = new THREE.Color(col).multiplyScalar(b.c === 'white' ? 0.88 : 0.72).getHex();
    const rot = ((x * 31 + z * 17) % 7) * 0.9;
    if ((b.w || []).length) add(new THREE.CircleGeometry(0.34, 10), wetC, x, y + 0.012, z, 1, 1, 1, -Math.PI / 2); // 젖은 흙
    if ((b.w || []).some((q) => (q === 1 || q === 2) && b.o && q !== b.o)) sparks.push([x, y + 0.75, z]);
    if (b.g === 0) { // 새싹
      add(new THREE.SphereGeometry(0.07, 5, 4), leaf, x - 0.05, y + 0.06, z, 1, 0.4, 0.6, 0, rot, 0.5);
      add(new THREE.SphereGeometry(0.07, 5, 4), leaf, x + 0.05, y + 0.06, z, 1, 0.4, 0.6, 0, rot, -0.5);
      add(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 3), stemC, x, y + 0.04, z);
      return;
    }
    const tall = b.s === 'cosmos' ? 0.55 : b.s === 'tulip' ? 0.42 : b.s === 'pansy' ? 0.2 : b.s === 'lily' ? 0.3 : 0.36;
    add(new THREE.CylinderGeometry(0.018, 0.022, tall, 4), stemC, x, y + tall / 2, z);
    // 잎
    if (b.s === 'tulip' || b.s === 'lily') {
      add(new THREE.SphereGeometry(0.1, 5, 4), leaf, x - 0.06, y + 0.12, z, 0.45, 1.5, 0.25, 0, rot, 0.25);
      add(new THREE.SphereGeometry(0.1, 5, 4), leaf, x + 0.06, y + 0.12, z, 0.45, 1.5, 0.25, 0, rot, -0.25);
    } else {
      add(new THREE.SphereGeometry(0.08, 5, 4), leaf, x - 0.08, y + tall * 0.35, z, 1, 0.3, 0.55, 0, rot, 0.3);
      add(new THREE.SphereGeometry(0.08, 5, 4), leaf, x + 0.08, y + tall * 0.5, z, 1, 0.3, 0.55, 0, rot + 1.2, -0.3);
    }
    const hy = y + tall;
    if (b.g === 1) { // 봉오리
      add(new THREE.SphereGeometry(0.065, 6, 5), leaf, x, hy + 0.02, z, 1, 1.3, 1);
      add(new THREE.SphereGeometry(0.045, 6, 5), col, x, hy + 0.08, z, 1, 1.3, 1);
      return;
    }
    if (b.s === 'rose') {
      add(new THREE.SphereGeometry(0.14, 8, 6), col, x, hy + 0.06, z, 1, 0.78, 1);
      add(new THREE.SphereGeometry(0.09, 7, 5), dark, x, hy + 0.13, z, 1, 0.6, 1, 0, rot, 0);
      add(new THREE.SphereGeometry(0.05, 6, 4), col, x, hy + 0.17, z);
    } else if (b.s === 'tulip') {
      add(new THREE.CylinderGeometry(0.11, 0.065, 0.2, 6), col, x, hy + 0.08, z, 1, 1, 1, 0, rot, 0);
      add(new THREE.ConeGeometry(0.06, 0.08, 6), dark, x, hy + 0.2, z, 1, 1, 1, Math.PI, 0, 0);
    } else if (b.s === 'pansy') {
      for (let i = 0; i < 5; i++) {
        const a = rot + i * Math.PI * 2 / 5;
        add(new THREE.SphereGeometry(0.085, 6, 4), col, x + Math.cos(a) * 0.08, hy + 0.05, z + Math.sin(a) * 0.08, 1, 0.32, 1, 0, -a, 0);
      }
      add(new THREE.SphereGeometry(0.045, 6, 4), b.c === 'black' || b.c === 'purple' || b.c === 'blue' ? 0xfff2a0 : 0x4a2e3a, x, hy + 0.07, z, 1, 0.6, 1);
    } else if (b.s === 'cosmos') {
      for (let i = 0; i < 8; i++) {
        const a = rot + i * Math.PI / 4;
        add(new THREE.BoxGeometry(0.15, 0.018, 0.055), col, x + Math.cos(a) * 0.09, hy + 0.03, z + Math.sin(a) * 0.09, 1, 1, 1, 0, -a, 0);
      }
      add(new THREE.SphereGeometry(0.045, 6, 4), 0xffcf3a, x, hy + 0.045, z);
    } else if (b.s === 'lily') {
      for (let i = 0; i < 4; i++) add(new THREE.SphereGeometry(0.045, 6, 5), 0xffffff, x + 0.05 + i * 0.03, hy - 0.02 - i * 0.06, z, 1, 0.9, 1);
      add(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 3), stemC, x + 0.06, hy - 0.06, z, 1, 1, 1, 0, 0, 0.5);
    }
  });
  batchGroupLocal(g, new Set());
  // 품앗이 반짝임 (합치지 않음)
  if (sparks.length) {
    const sm = new THREE.MeshBasicMaterial({ color: 0xffe36b });
    applyCurveShader(sm);
    sparks.forEach(([x, y, z]) => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), sm); m.position.set(x, y, z); m.userData.spark = 1; g.add(m); });
  }
  FLOWERS_VIS.group = g;
  scene.add(g);
}
function tickFlowers(dt, elapsed) {
  FLOWERS_VIS.t -= dt;
  if (FLOWERS_VIS.t <= 0 || FLOWERS_VIS.dirty) {
    FLOWERS_VIS.t = 0.6; FLOWERS_VIS.dirty = false;
    const s = flowerSig();
    if (s !== FLOWERS_VIS.sig) { FLOWERS_VIS.sig = s; flowerBuild(); }
  }
  const G = FLOWERS_VIS.group;
  if (G) {
    G.visible = !state.insideHouse && !state.insideShop && !state.insideMuseum;
    G.children.forEach((m) => { if (m.userData.spark) { m.rotation.y = elapsed * 2; m.position.y += Math.sin(elapsed * 3 + m.position.x) * 0.002; } });
  }
}

// ---------------------------------------------------------------- 상점 · 도감
function renderFlowerSeedShop(body) {
  const head = document.createElement('div'); head.className = 'shop-desc'; head.style.cssText = 'font-weight:800;color:#6e5b47;margin-top:10px;';
  head.textContent = '🌸 꽃씨 · 같은 꽃을 나란히 심고 물을 주면 새 색이 피어요';
  body.appendChild(head);
  ['rose', 'tulip', 'pansy', 'cosmos'].forEach((sp) => FLOWER_BASE.forEach((c) => {
    const id = flowerItemId(sp, c, true), owned = state.inventory.harvest[id] ? state.inventory.harvest[id].count : 0;
    const row = document.createElement('div'); row.className = 'shop-row';
    row.innerHTML = `<div class="shop-info"><div class="shop-icon" style="text-shadow:0 0 0 #${FLOWER_COL[c].h.toString(16).padStart(6, '0')}">${FLOWER_SP[sp].icon}</div><div><div class="shop-name">${flowerName(sp, c)} 씨앗 <span style="color:#6e5b47;font-size:12px;">(${owned}개)</span></div></div></div>
      <button class="shop-btn" type="button" ${state.bells < FLOWER_SEED_PRICE ? 'disabled' : ''}>${FLOWER_SEED_PRICE}벨</button>`;
    row.querySelector('button').addEventListener('click', () => shopBuy('fseed', id));
    body.appendChild(row);
  }));
}
function shopBuyFlowerSeed(id) {
  const it = flowerParseItem(id);
  if (!it || !it.seed || !FLOWER_BASE.includes(it.c) || FLOWER_SP[it.sp].special) return;
  if (state.bells < FLOWER_SEED_PRICE) { showToast('벨이 부족해요!'); return; }
  state.bells -= FLOWER_SEED_PRICE;
  flowerAddItem(it.sp, it.c, true);
  SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
}
function flowerHint(sp, c) {
  if (c === 'gold') return '검은 장미에 둘이 같은 날 물을 주면…';
  if (sp === 'lily') return '섬 수첩 별 5개가 되면 어딘가에…';
  if (FLOWER_BASE.includes(c)) return '상점 꽃씨';
  const pair = Object.entries(FLOWER_RECIPES[sp] || {}).filter(([, v]) => v === c).map(([k]) => k.split('+').map((q) => FLOWER_COL[q].k).join(' + '));
  return pair.length ? pair.join(' / ') + (sp === 'rose' && c === 'blue' ? ' (아주 드물게)' : '') : '';
}
function renderFlowerDex(body) {
  const D = flowerDex();
  const all = Object.keys(FLOWER_SP).flatMap((sp) => flowerColorsOf(sp).map((c) => [sp, c]));
  const got = all.filter(([sp, c]) => D[`${sp}_${c}`]).length;
  const head = document.createElement('div'); head.className = 'dex-head';
  head.textContent = `${got} / ${all.length}송이 · 같은 꽃을 붙여 심고 물을 주면 다음 날 새 색이 피어요 · 상대가 물을 주면 확률 2배`;
  body.appendChild(head);
  const grid = document.createElement('div'); grid.className = 'dex-grid';
  all.forEach(([sp, c]) => {
    const d = D[`${sp}_${c}`];
    const card = document.createElement('div'); card.className = 'dex-card' + (d ? '' : ' unknown');
    const ico = document.createElement('div'); ico.className = 'dex-ico'; ico.textContent = FLOWER_SP[sp].icon;
    if (!d) ico.style.filter = 'grayscale(1) brightness(0.6)';
    else ico.style.textShadow = `0 0 8px #${FLOWER_COL[c].h.toString(16).padStart(6, '0')}`;
    const nm = document.createElement('div'); nm.className = 'dex-name'; nm.textContent = d ? flowerName(sp, c) : `??? ${FLOWER_SP[sp].name}`;
    const info = document.createElement('div'); info.className = 'dex-info';
    info.textContent = d ? `${d.d}일차에 처음 핌${d.by && d.by.length ? ' · 물: ' + d.by.map((x) => x + 'P').join('·') : ''}` : '아직 못 본 색';
    const hint = document.createElement('div'); hint.className = 'dex-hint'; hint.textContent = flowerHint(sp, c);
    card.append(ico, nm, info, hint);
    grid.appendChild(card);
  });
  body.appendChild(grid);
}
function flowerItemIcon(id) { const it = flowerParseItem(id); return it ? FLOWER_SP[it.sp].icon : '🌸'; }

// ---------------------------------------------------------------- 섬에 원래 피어 있던 들꽃 → 꽃 시스템의 꽃으로 (한 번만, 방장)
// 색에 맞춰 종류를 정함: 분홍·주황 → 코스모스 · 노랑·파랑 → 팬지 · 하양 → 튤립
function seedWildFlowers() {
  if (typeof isGuest === 'function' && isGuest()) return;
  if (!state.toys || typeof state.toys !== 'object') state.toys = {};
  if (state.toys.fbWild) return;
  state.toys.fbWild = 1;
  const B = flowerBeds();
  const pick = (hex) => {
    const c = new THREE.Color(hex), r = c.r, g = c.g, b = c.b;
    if (b > r && b > 0.8) return ['pansy', 'blue'];
    if (r > 0.95 && g > 0.95 && b > 0.95) return ['tulip', 'white'];
    if (r > 0.95 && g > 0.85 && b < 0.75) return ['pansy', 'yellow'];
    if (r > 0.95 && g < 0.75 && b < 0.55) return ['cosmos', 'orange'];
    return ['cosmos', 'pink'];
  };
  const src = FLOWER_SEEDS_SPOTS.concat((state.daily && state.daily.flowers) || []);
  src.forEach((f) => {
    const x = Math.round(f.x), z = Math.round(f.z), k = flowerKey(x, z);
    if (B[k] || isWater(x, z) || isInRiver(x, z) || isInPond(x, z)) return;
    let plot = false;
    state.plots.forEach((pl) => { if (Math.abs(pl.gx * TILE_SIZE - x) <= 1 && Math.abs(pl.gz * TILE_SIZE - z) <= 1) plot = true; });
    if (plot) return;
    const [sp, c] = pick(f.c !== undefined ? f.c : 0xff9ec4);
    B[k] = { s: sp, c, g: 2, o: 0, w: [], f: 0, d: state.day };
    flowerRecord(sp, c, [], false);
  });
  if (state.daily) state.daily.flowers = []; // 예전 들꽃(꺾기만 되던 것)은 정리
  flowerDirty();
}
