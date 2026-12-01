// ============================================================================
// [길 깔기 · 연결 울타리]
//
//  🛤️ 길 깔기 도구 (가방 도구 칸): 앞 칸에 E → 길 한 칸 · 같은 길이면 지우기
//     - E(실행 버튼)를 누른 채 걸으면 지나가는 앞 칸마다 계속 깔림
//     - R(🔄 버튼)로 종류 바꾸기: 돌길 · 벽돌길 · 나무 데크 · 모래길 · 흙길 + 내가 그린 도안 (systems/patterns.js)
//     - 마을 바깥 땅에만 (물·건물·밭·숲길 제외), 공짜, 섬에 900칸까지
//  🚧 연결 울타리: 나무 말뚝 · 하얀 울타리 · 돌담 — 같은 종류를 옆 칸에 놓으면 자동으로 이어짐
//  저장·온라인: state.toys.paths = {"x,z": 종류} (스냅샷으로 나눔), 손님이 깔면 rpc 'path'
// ============================================================================
const PATH_TYPES = {
  stone: { name: '돌길', icon: '🪨' },
  brick: { name: '벽돌길', icon: '🧱' },
  deck: { name: '나무 데크', icon: '🪵' },
  sand: { name: '모래길', icon: '🏖️' },
  dirt: { name: '흙길', icon: '🟫' },
};
const PATH_MAX = 900;
const PATHS = { sel: { 1: 'stone', 2: 'stone' }, meshes: {}, sig: '', tex: {}, last: {}, touchHold: false, fenceSig: '', fenceG: null };
TOOL_ITEMS.push({ id: 'path', name: '길 깔기', icon: '🛤️', desc: 'E로 앞 칸에 길 · 누른 채 걸으면 계속 · R로 종류 바꾸기' });

function pathsObj() { if (!state.toys || typeof state.toys !== 'object') state.toys = {}; if (!state.toys.paths || typeof state.toys.paths !== 'object') state.toys.paths = {}; return state.toys.paths; }
function pathTypeList() { return Object.keys(PATH_TYPES).concat(typeof patternsArr === 'function' ? patternsArr().map((p) => 'p:' + p.id) : []); }
function pathTypeLabel(t) {
  if (PATH_TYPES[t]) return PATH_TYPES[t].icon + ' ' + PATH_TYPES[t].name;
  const P = typeof patternById === 'function' ? patternById(String(t).slice(2)) : null;
  return P ? '🎨 ' + P.n : '🎨 도안';
}

// ---------------------------------------------------------------- 텍스처 (32px 도트, 이음매 없이)
function pathTexture(t) {
  if (PATHS.tex[t]) return PATHS.tex[t];
  if (t.startsWith('p:')) { const tx = typeof patternTexture === 'function' ? patternTexture(t.slice(2)) : null; if (tx) return tx; }
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d');
  let seed = t.length * 977;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const px = (cx, cy, w, h, col) => { x.fillStyle = col; x.fillRect(cx, cy, w, h); };
  if (t === 'stone') {
    px(0, 0, 32, 32, '#8f8a80');
    [[1, 1, 13, 9], [16, 1, 15, 8], [1, 12, 9, 10], [12, 11, 11, 11], [25, 11, 6, 10], [1, 24, 14, 7], [17, 24, 14, 7]].forEach(([a, b, w, h], i) => { px(a, b, w, h, ['#c9c3b6', '#bdb6a8', '#d3cdc0'][i % 3]); px(a, b, w, 1, '#e2ddd2'); px(a, b + h - 1, w, 1, '#a39d90'); });
  } else if (t === 'brick') {
    px(0, 0, 32, 32, '#9a5a48');
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { const off = r % 2 ? 5 : 0; const a = (k * 11 + off) % 32; px(a, r * 8 + 1, 10, 6, ['#c8735a', '#bb6a52', '#d07d62'][(r + k) % 3]); px(a, r * 8 + 1, 10, 1, '#de9a82'); if (a + 10 > 32) px(0, r * 8 + 1, a + 10 - 32, 6, '#c8735a'); }
  } else if (t === 'deck') {
    for (let r = 0; r < 4; r++) { px(0, r * 8, 32, 8, ['#c9955a', '#bf8a50', '#d29f64', '#c48f55'][r]); px(0, r * 8 + 7, 32, 1, '#8a5a33'); px((r * 13) % 28 + 2, r * 8 + 3, 1, 1, '#7a4a28'); px((r * 7 + 18) % 30, r * 8 + 3, 1, 1, '#7a4a28'); }
  } else if (t === 'sand') {
    px(0, 0, 32, 32, '#ead7a4');
    for (let i = 0; i < 60; i++) px(Math.floor(rnd() * 32), Math.floor(rnd() * 32), 1, 1, rnd() < 0.5 ? '#d9c38c' : '#f5e6bd');
  } else {
    px(0, 0, 32, 32, '#a8825a');
    for (let i = 0; i < 70; i++) px(Math.floor(rnd() * 32), Math.floor(rnd() * 32), rnd() < 0.3 ? 2 : 1, 1, rnd() < 0.5 ? '#94704a' : '#bb9670');
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  PATHS.tex[t] = tex;
  return tex;
}

// ---------------------------------------------------------------- 그리기 (종류마다 한 메시로 합침)
function rebuildPaths() {
  const P = pathsObj();
  const groups = {};
  Object.keys(P).forEach((k) => { (groups[P[k]] = groups[P[k]] || []).push(k); });
  Object.keys(PATHS.meshes).forEach((t) => { scene.remove(PATHS.meshes[t]); PATHS.meshes[t].geometry.dispose(); delete PATHS.meshes[t]; });
  Object.keys(groups).forEach((t) => {
    const pos = [], uv = [], idx = [];
    groups[t].forEach((k) => {
      const [x, z] = k.split(',').map(Number);
      const h = 0.49, base = pos.length / 3;
      // 2×2로 쪼개서 비탈·곡면에도 붙게
      for (let j = 0; j <= 2; j++) for (let i = 0; i <= 2; i++) {
        const vx = x - h + i * h, vz = z - h + j * h;
        pos.push(vx, groundHeightAt(vx, vz) + 0.035, vz); uv.push(i / 2, 1 - j / 2);
      }
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const a = base + j * 3 + i; idx.push(a, a + 3, a + 1, a + 1, a + 3, a + 4); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const mat = applyCurveShader(new THREE.MeshLambertMaterial({ map: pathTexture(t), transparent: t.startsWith('p:'), alphaTest: t.startsWith('p:') ? 0.5 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true; m.userData.noCull = true;
    scene.add(m);
    PATHS.meshes[t] = m;
  });
}

// ---------------------------------------------------------------- 깔기
function pathSpotAhead(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop || inForest(p.x, p.z)) return null;
  const x = Math.round(p.x + Math.sin(p.rotY) * 1.1), z = Math.round(p.z + Math.cos(p.rotY) * 1.1);
  if (isWater(x, z) || isBlocked(x, z, 0.15) || isOnPier(x, z) || z > 23) return null;
  if (state.plots.get(`${Math.round(x / TILE_SIZE)},${Math.round(z / TILE_SIZE)}`)) return null;
  return { x, z, k: `${x},${z}` };
}
function pathSel(pid) { const L = pathTypeList(); if (!L.includes(PATHS.sel[pid])) PATHS.sel[pid] = 'stone'; return PATHS.sel[pid]; }
function pathCycle(pid) {
  const L = pathTypeList(), i = L.indexOf(pathSel(pid));
  PATHS.sel[pid] = L[(i + 1) % L.length];
  showToast(`🛤️ ${pathTypeLabel(PATHS.sel[pid])}`);
  SFX.ui(); renderSubBar();
}
// 방장에서 실행 (손님은 rpc 'path')
function pathSet(x, z, t) {
  const P = pathsObj(), k = `${x},${z}`;
  if (t) { if (!P[k] && Object.keys(P).length >= PATH_MAX) { showToast(`🛤️ 길은 ${PATH_MAX}칸까지 깔 수 있어요`); return; } P[k] = t; }
  else delete P[k];
}
function pathPaint(p, keepOnly) {
  const s = pathSpotAhead(p);
  if (!s) { if (!keepOnly) netToastFor(p.id, '🛤️ 여기엔 길을 깔 수 없어요'); return; }
  const t = pathSel(p.id), cur = pathsObj()[s.k];
  if (keepOnly && cur === t) return;
  const nt = !keepOnly && cur === t ? '' : t;
  if (isOnline() && !isHost()) { netRpc('path', [s.x, s.z, nt]); pathSet(s.x, s.z, nt); } else pathSet(s.x, s.z, nt); // 손님도 바로 보이게
  prankBurst(s.x, groundHeightAt(s.x, s.z) + 0.15, s.z, nt ? 0xd8c8a8 : 0x8a6038, 4);
  SFX.step();
  PATHS.last[p.id] = s.k;
}
function pathPrompt(p) {
  if (state.tool !== 'path') return '';
  const s = pathSpotAhead(p);
  const t = pathSel(p.id);
  if (!s) return `🛤️ ${pathTypeLabel(t)} · 깔 수 없는 곳`;
  return pathsObj()[s.k] === t ? `🛤️ 길 지우기 · R 종류` : `🛤️ ${pathTypeLabel(t)} 깔기 · 꾹 누르고 걷기`;
}

// ---------------------------------------------------------------- 연결 울타리
const FENCE_LINK = {
  fence_wood: { name: '나무 말뚝 울타리', icon: '🪵', price: 60, desc: '옆 칸에 놓으면 저절로 이어져요' },
  fence_white: { name: '하얀 울타리', icon: '🤍', price: 80, desc: '옆 칸에 놓으면 저절로 이어지는 하얀 나무 울타리' },
  fence_stone: { name: '돌담', icon: '🪨', price: 120, desc: '옆 칸에 놓으면 저절로 이어지는 낮은 돌담' },
};
Object.keys(FENCE_LINK).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, FENCE_LINK[id]); });
Object.assign(FURN_FOOT, { fence_wood: [0.4, 0.4], fence_white: [0.4, 0.4], fence_stone: [0.45, 0.45] });
const FENCE_COL = { fence_wood: [0xa87848, 0x8a5a33], fence_white: [0xf6f3ea, 0xd9d4c6], fence_stone: [0xa9a49a, 0x8a857c] };
function fenceBuildMesh(type) {
  if (!FENCE_LINK[type]) return null;
  const g = new THREE.Group(), [c1, c2] = FENCE_COL[type];
  if (type === 'fence_stone') {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.46), makeMat(c1, { flatShading: true })); b.position.y = 0.31; g.add(b);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.52), makeMat(c2)); cap.position.y = 0.66; g.add(cap);
  } else {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, type === 'fence_white' ? 0.9 : 1.0, 0.16), makeMat(c1)); post.position.y = type === 'fence_white' ? 0.45 : 0.5; g.add(post);
    const top = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.14, 4), makeMat(c1)); top.position.y = type === 'fence_white' ? 0.97 : 1.07; top.rotation.y = Math.PI / 4; g.add(top);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// 이어지는 판자·돌담 (매 0.5초 확인해서 바뀌면 다시 만듦)
function rebuildFences() {
  const inH = state.insideHouse;
  const list = inH ? (state.houses[inH].furniture || []).map((f) => [f.type, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z, 0]) : (state.insideMuseum || state.insideShop) ? [] : state.placedFurniture.map((f) => [f.type, f.x, f.z, 1]);
  const posts = list.filter((e) => FENCE_LINK[e[0]]);
  const sig = (inH || 'o') + '|' + posts.map((e) => e.join(',')).join(';');
  if (sig === PATHS.fenceSig) return;
  PATHS.fenceSig = sig;
  if (PATHS.fenceG) { scene.remove(PATHS.fenceG); disposeGeometries(PATHS.fenceG); }
  const G = PATHS.fenceG = new THREE.Group();
  const at = new Map(posts.map((e) => [`${e[0]}|${Math.round(e[1])},${Math.round(e[2])}`, e]));
  posts.forEach(([type, x, z, out]) => {
    const [c1, c2] = FENCE_COL[type];
    [[1, 0], [0, 1]].forEach(([dx, dz]) => {
      if (!at.has(`${type}|${Math.round(x) + dx},${Math.round(z) + dz}`)) return;
      const mx = x + dx / 2, mz = z + dz / 2, gy = out ? groundHeightAt(mx, mz) : 0;
      const seg = new THREE.Group(); seg.position.set(mx, gy, mz); seg.rotation.y = dx ? 0 : Math.PI / 2;
      const B = (w, h, d, c, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), makeMat(c)); m.position.y = y; m.castShadow = true; seg.add(m); return m; };
      if (type === 'fence_stone') { B(0.62, 0.5, 0.36, c1, 0.25); B(0.64, 0.07, 0.42, c2, 0.53); }
      else if (type === 'fence_white') { B(0.9, 0.08, 0.06, c1, 0.68); B(0.9, 0.08, 0.06, c1, 0.32); [-0.22, 0, 0.22].forEach((o) => { const pk = B(0.1, 0.72, 0.05, c1, 0.45); pk.position.x = o; }); }
      else { B(0.9, 0.12, 0.07, c2, 0.75); B(0.9, 0.12, 0.07, c2, 0.4); }
      G.add(seg);
    });
  });
  scene.add(G);
}

// ---------------------------------------------------------------- 매 프레임
let _pathT = 0;
function tickPaths(dt) {
  _pathT -= dt;
  if (_pathT <= 0) {
    _pathT = 0.25;
    const P = pathsObj();
    const js = JSON.stringify(P); let h = 0; for (let i = 0; i < js.length; i++) h = (h * 31 + js.charCodeAt(i)) | 0;
    const sig = h + '|' + (typeof patternsSig === 'function' ? patternsSig() : '');
    if (sig !== PATHS.sig) { PATHS.sig = sig; rebuildPaths(); }
    Object.values(PATHS.meshes).forEach((m) => { m.visible = !state.insideHouse && !state.insideMuseum && !state.insideShop; });
    rebuildFences();
  }
  // 누른 채 걸으면 계속 깔기 (내 캐릭터)
  const LP = isOnline() ? LOCAL_PID : 1, p = players && players[LP - 1];
  if (!p || title.on) return;
  const holding = (typeof keys !== 'undefined' && (keys.e || keys[' '])) || PATHS.touchHold;
  if (holding && withPid(LP, () => state.tool) === 'path' && !document.querySelector('.modal-backdrop.show')) {
    const s = pathSpotAhead(p);
    if (s && s.k !== PATHS.last[LP]) withPid(LP, () => pathPaint(p, true));
  }
}
function bindPaths() {
  const gcp = getContextPrompt;
  window.getContextPrompt = function (p) { const pp = pathPrompt(p); return pp || gcp(p); };
  const pa = performAction;
  window.performAction = function (p) {
    if (p && withPid(p.id, () => state.tool) === 'path' && !p.sit && !p.fishing) { ACTIVE_PID = p.id; pathPaint(p); return; }
    return pa.apply(this, arguments);
  };
  const act = document.getElementById('touch-act');
  act.addEventListener('pointerdown', () => { PATHS.touchHold = true; });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => act.addEventListener(ev, () => { PATHS.touchHold = false; }));
}
