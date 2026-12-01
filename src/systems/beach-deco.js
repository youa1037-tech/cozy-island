// ============================================================================
// [해변 소품 → 가구] 원래 땅에 박혀 있던 해변 소품을 가구로 바꿈
//
//  🏰 모래성 · 🌊 조수 웅덩이(바위 테두리 + 불가사리) · ⛱️ 파라솔 & 비치 타월(타월에 눕기)
//  - 처음 한 번(새 게임·옛 저장 모두) 원래 자리에 '놓인 가구'로 깔아 줌 → 꾸미기 도구로 회수·옮기기 가능
//  - 깔았다는 표시는 state.toys.beachSeed (저장·온라인 스냅샷에 같이 감)
//  - 상점에서도 살 수 있음
// ============================================================================
const BEACH_CATALOG = {
  sand_castle: { name: '모래성', icon: '🏰', price: 600, desc: '탑 셋에 작은 깃발을 꽂은 모래성' },
  tide_pool: { name: '조수 웅덩이', icon: '🌊', price: 900, desc: '바위로 두른 얕은 물웅덩이 · 불가사리가 살아요' },
  beach_umbrella: { name: '파라솔 & 비치 타월', icon: '⛱️', price: 700, desc: '빨간 파라솔 아래 파란 타월 · 누울 수 있어요' },
};
Object.keys(BEACH_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, BEACH_CATALOG[id]); });
// 타월: 파라솔 기둥(원점) 옆 x+0.85, z+0.35 · 베개가 -z 쪽 → 머리 -z
Object.assign(SEAT_TYPES, { beach_umbrella: { seats: [0.85], y: 0.08, lz: 0.35, lie: true, lieRot: true } });
Object.assign(FURN_FOOT, { sand_castle: [0.6, 0.6], tide_pool: [1.15, 0.8], beach_umbrella: [0.18, 0.18] });

// 원래 있던 자리 (월드 빌드에서 뺀 것들)
const BEACH_SEED = [
  { type: 'beach_umbrella', x: 17, z: 27.2, rot: 0 },
  { type: 'beach_umbrella', x: -17, z: 27.2, rot: 0 },
  { type: 'sand_castle', x: -9.2, z: 27.3, rot: 0 },
  { type: 'tide_pool', x: -24.6, z: 27.9, rot: 0 },
  { type: 'tide_pool', x: 21.2, z: 28.0, rot: 0 },
];

function beachBuildMesh(type) {
  if (!BEACH_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? makeMat(c) : c); m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
  if (type === 'sand_castle') {
    const sand = makeMat(0xe6c98c), sand2 = makeMat(0xd9b977);
    M(new THREE.CylinderGeometry(0.62, 0.7, 0.3, 8), sand, 0, 0.15, 0);
    [[-0.32, -0.2], [0.32, -0.2], [0, 0.3]].forEach(([ox, oz]) => {
      M(new THREE.CylinderGeometry(0.17, 0.2, 0.42, 6), sand2, ox, 0.5, oz);
      M(new THREE.ConeGeometry(0.19, 0.22, 6), sand, ox, 0.82, oz);
    });
    M(new THREE.BoxGeometry(0.18, 0.12, 0.02), 0xff6f6f, 0.1, 1.08, 0.3);
    M(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 3), 0x8a5a36, 0, 1.02, 0.3);
  } else if (type === 'tide_pool') {
    const pool = M(new THREE.CylinderGeometry(0.85, 0.85, 0.05, 14), makeMat(0x7fd0e6, { transparent: true, opacity: 0.85 }), 0, 0.03, 0);
    pool.scale.set(1.25, 1, 0.85);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const r = M(new THREE.DodecahedronGeometry(0.2 + (k % 3) * 0.05, 0), k % 2 ? 0x9c9a94 : 0xb3b0a8, Math.cos(a) * 1.08, 0.08, Math.sin(a) * 0.76);
      r.scale.set(1.2, 0.6, 1);
    }
    const star = buildStarfishMesh(0xff8a6a);
    star.position.set(0.25, 0.07, -0.1);
    g.add(star);
  } else if (type === 'beach_umbrella') {
    const pole = M(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), 0xe8dec8, 0, 1.15, 0); pole.rotation.z = 0.08;
    const canopy = M(new THREE.ConeGeometry(1.45, 0.55, 8), 0xe85d56, -0.08, 2.25, 0); canopy.rotation.z = 0.08; canopy.castShadow = true;
    const stripe = M(new THREE.ConeGeometry(1.47, 0.35, 4), 0xfff9e6, -0.08, 2.36, 0); stripe.rotation.z = 0.08;
    M(new THREE.BoxGeometry(1.15, 0.04, 1.75), 0x5bc0eb, 0.85, 0.03, 0.35);
    M(new THREE.BoxGeometry(0.75, 0.12, 0.35), 0xfff8e6, 0.85, 0.09, -0.3);
  }
  return g;
}

// 처음 한 번 원래 자리에 깔기 (온라인 손님은 방장 것을 받으므로 안 깜)
function seedBeachFurniture() {
  if (typeof isGuest === 'function' && isGuest()) return;
  if (!state.toys || typeof state.toys !== 'object') state.toys = {};
  if (state.toys.beachSeed) return;
  state.toys.beachSeed = 1;
  BEACH_SEED.forEach((s) => {
    if (state.placedFurniture.some((f) => dist2D(f.x, f.z, s.x, s.z) < 0.9)) return;
    const mesh = buildFurnitureMesh(s.type);
    mesh.position.set(s.x, groundHeightAt(s.x, s.z), s.z);
    mesh.rotation.y = s.rot;
    scene.add(mesh);
    state.placedFurniture.push({ id: Date.now() + Math.random(), type: s.type, x: s.x, z: s.z, rot: s.rot, mesh });
  });
}

// ---------------------------------------------------------------- 맨손으로 줍기
// 해변(모래사장)에 놓인 가구는 빈손으로 E → 가방에 (앉기·눕기가 되는 가구는 꾹 누르면 줍기)
function beachZone(x, z) { return z > 23.4 && !state.insideHouse && !state.insideShop && !state.insideMuseum; }
function beachGrabTarget(p) {
  if (!p || p.sit || p.fishing || p.link) return null;
  if (state.insideHouse || state.insideShop || state.insideMuseum) return null;
  const ax = p.x + Math.sin(p.rotY) * 1.25, az = p.z + Math.cos(p.rotY) * 1.25;
  let best = null, bd = 99;
  state.placedFurniture.forEach((f) => {
    if (!beachZone(f.x, f.z)) return;
    const d = dist2D(ax, az, f.x, f.z);
    const hit = furnFoot(f.type) ? furnHit(f, f.x, f.z, ax, az, 0.35) || d < 1.1 : d < 1.1;
    if (hit && d < bd) { bd = d; best = f; }
  });
  return best;
}
function beachGrab(p, f) {
  const nm = FURNITURE_CATALOG[f.type] ? FURNITURE_CATALOG[f.type].name : '가구';
  if (f.proc) { showToast('안에 든 게 완성될 때까지 주울 수 없어요'); return true; }
  if (deskBlockRemove(f, 'o') || yardBlockRemove(f, 'o')) return true;
  decorUnspawn('o', f);
  state.inventory.furniture[f.type] = (state.inventory.furniture[f.type] || 0) + 1;
  p.swingTimer = 0.24; SFX.pickup();
  spawnBurst(f.x, groundHeightAt(f.x, f.z) + 0.4, f.z, 0xf3dca0, 8);
  showToast(`🎒 ${nm}을(를) 주웠어요`);
  decorAfter('o');
  return true;
}
// interaction.js 도구 처리 직전에서 부름 (톡: 앉기·조개 줍기 등이 없을 때)
function beachGrabTry(p) {
  if (state.tool !== 'none') return false;
  const f = beachGrabTarget(p);
  return f ? beachGrab(p, f) : false;
}
function bindBeachGrab() {
  const gcp = getContextPrompt;
  window.getContextPrompt = function (p) {
    const t = gcp.apply(this, arguments);
    if (state.tool !== 'none' || !p) return t;
    const f = beachGrabTarget(p);
    if (!f) return t;
    const nm = FURNITURE_CATALOG[f.type] ? FURNITURE_CATALOG[f.type].name : '가구';
    return t ? `${t} · 꾹 누르면 ${nm} 줍기` : `✋ ${nm} 줍기`;
  };
  const pa = performAction;
  window.performAction = function (p) {
    if (p && p.castPower >= 1) { // 꾹: 다른 할 일(눕기 등)보다 줍기가 먼저
      ACTIVE_PID = p.id;
      if (withPid(p.id, () => state.tool) === 'none') { const f = beachGrabTarget(p); if (f) return void beachGrab(p, f); }
    }
    return pa.apply(this, arguments);
  };
}
bindBeachGrab();
