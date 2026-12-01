// ============================================================================
// [침대] 집에 붙박이던 기본 침대를 '가구'로 → 꾸미기 도구로 옮기거나 가방에 넣고 다른 침대로 바꿀 수 있음
//  - 🛏️ 기본 침대(예전 그 침대) · 🛌 더블 침대 · 🤍 철제 침대 + 원래 있던 아기 침대·퀼트 침대·이불도 침대로 씀
//  - 어떤 침대든 누우면 잘 수 있음 (모두 누우면 다음 날 · systems/bench.js updateSleep)
//  - 예전 저장: 집에 들어갈 때 한 번, 원래 자리(방 왼쪽 뒤 구석)에 기본 침대 가구를 놓아 줌 (h.bedMoved)
// ============================================================================
const BED_CATALOG = {
  house_bed: { name: '기본 침대', icon: '🛏️', price: 1000, desc: '빨간 이불을 덮은 원목 침대 · 둘이 나란히 누워요' },
  double_bed: { name: '더블 침대', icon: '🛌', price: 2200, desc: '베개 두 개 · 크림색 퀼트를 덮은 넓은 침대 · 둘이 누워요' },
  iron_bed: { name: '철제 침대', icon: '🤍', price: 1500, desc: '하얀 철제 머리판과 꽃무늬 이불의 1인 침대' },
};
Object.keys(BED_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, BED_CATALOG[id]); });
Object.assign(SEAT_TYPES, {
  house_bed: { seats: [-0.4, 0.4], y: 0.6, lie: true, lieRot: true, lz: 0.95 },
  double_bed: { seats: [-0.48, 0.48], y: 0.6, lie: true, lieRot: true, lz: 0.95 },
  iron_bed: { seats: [0], y: 0.6, lie: true, lieRot: true, lz: 0.95 },
});
Object.assign(FURN_FOOT, { house_bed: [0.9, 1.2], double_bed: [1.1, 1.2], iron_bed: [0.6, 1.15] });

function bedBuildMesh(type) {
  if (!BED_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; g.add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  if (type === 'house_bed') { // 예전 붙박이 침대 그대로
    M(Bx(1.8, 0.45, 2.4), 0x8d5b32, 0, 0.24, 0);
    M(Bx(1.62, 0.22, 2.2), 0xfffaf0, 0, 0.54, 0);
    M(Bx(1.66, 0.24, 1.45), 0xd85545, 0, 0.57, 0.4);
    M(Bx(1.1, 0.18, 0.48), 0xffffff, 0, 0.72, -0.75);
    M(Bx(1.8, 0.7, 0.12), 0x7a4c28, 0, 0.6, -1.17);
  } else if (type === 'double_bed') {
    M(Bx(2.2, 0.42, 2.4), 0x6e4a2e, 0, 0.22, 0);
    M(Bx(2.06, 0.22, 2.24), 0xfbf6ec, 0, 0.52, 0);
    const quilt = intCanvas('dquilt', 32, 32, (x) => { x.fillStyle = '#efe2c8'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#d9c6a2'; for (let i = 0; i < 32; i += 8) { x.fillRect(i, 0, 1, 32); x.fillRect(0, i, 32, 1); } x.fillStyle = '#c9a0a0'; for (let i = 4; i < 32; i += 8) for (let j = 4; j < 32; j += 8) x.fillRect(i - 1, j - 1, 2, 2); });
    M(Bx(2.1, 0.24, 1.5), intTexMat({ map: quilt }), 0, 0.56, 0.38);
    [-0.5, 0.5].forEach((x) => M(Bx(0.8, 0.18, 0.46), 0xffffff, x, 0.72, -0.78));
    M(Bx(2.24, 1.0, 0.14), 0x5a3a22, 0, 0.72, -1.17);
    M(Bx(2.0, 0.6, 0.04), 0x7a5234, 0, 0.82, -1.1);
  } else if (type === 'iron_bed') {
    const W = 0xf2f0ea;
    M(Bx(1.2, 0.2, 2.3), 0xdcd8d0, 0, 0.3, 0);
    M(Bx(1.12, 0.2, 2.2), 0xfffaf0, 0, 0.5, 0);
    const fl = intCanvas('ironquilt', 32, 32, (x) => { x.fillStyle = '#f7e9ee'; x.fillRect(0, 0, 32, 32); [[6, 6], [22, 10], [12, 22], [26, 26]].forEach(([a, b]) => { x.fillStyle = '#e898a8'; x.beginPath(); x.arc(a, b, 3, 0, 7); x.fill(); x.fillStyle = '#8ab070'; x.fillRect(a + 2, b + 2, 2, 1); }); });
    M(Bx(1.16, 0.2, 1.4), intTexMat({ map: fl }), 0, 0.54, 0.4);
    M(Bx(0.8, 0.16, 0.42), 0xffffff, 0, 0.66, -0.75);
    // 철제 머리판 · 발판
    [[-1.15, 1.1], [1.15, 0.7]].forEach(([z, h]) => {
      [-0.58, 0.58].forEach((x) => { M(new THREE.CylinderGeometry(0.035, 0.035, h, 8), W, x, h / 2, z); M(new THREE.SphereGeometry(0.06, 8, 6), W, x, h + 0.02, z); });
      M(new THREE.CylinderGeometry(0.025, 0.025, 1.16, 6), W, 0, h - 0.05, z).rotation.z = Math.PI / 2;
      M(new THREE.CylinderGeometry(0.02, 0.02, 1.16, 6), W, 0, 0.45, z).rotation.z = Math.PI / 2;
      for (let i = -2; i <= 2; i++) M(new THREE.CylinderGeometry(0.015, 0.015, h - 0.5, 5), W, i * 0.2, 0.45 + (h - 0.5) / 2, z);
    });
  }
  return g;
}

// 예전 저장: 붙박이 침대 자리에 기본 침대 가구 (집마다 한 번 · 방장/혼자만)
function bedMigrate(houseKey) {
  if (typeof isGuest === 'function' && isGuest()) return;
  const h = state.houses[houseKey];
  if (!h || h.bedMoved) return;
  h.bedMoved = 1;
  if (!Array.isArray(h.furniture)) h.furniture = [];
  const half = getHouseRoomSize(h) / 2;
  h.furniture.unshift({ id: Date.now() + Math.random(), type: 'house_bed', x: -(half - 1.7), z: -(half - 1.9), rot: 0 });
}
