// ============================================================================
// [마을 고정 장식 → 가구] 치우거나 옮겨서 땅을 더 쓸 수 있게
//  - 광장 가로등 4 · 광장 벤치 2 · 광장 꽃 화단 · 통나무 의자 3(전망대·바닷가) · 덤불 16 · 큰 바위 5 · 이정표 3
//  - 처음 한 번(새 섬·예전 저장 모두) 원래 자리에 가구로 깔아 줌 (state.toys.townSeed)
//  - 꾸미기 도구로 들어서 옮기기 · 꾹 눌러 가방에 · 상점에서 더 살 수도 있음
//  - 분수·게시판·건물·다리는 그대로 (기능이 붙어 있음)
// ============================================================================
const TOWN_CATALOG = {
  plaza_lamp: { name: '광장 가로등', icon: '🏮', price: 900, desc: '검은 철제 가로등 · 밤이면 불이 켜져요' },
  log_bench: { name: '통나무 의자', icon: '🪵', price: 400, desc: '길쭉한 통나무 의자 · 둘이 앉아요' },
  plaza_planter: { name: '광장 꽃 화단', icon: '🌷', price: 1200, desc: '꽃이 줄지어 핀 길쭉한 화단' },
  bush_pink: { name: '분홍 꽃 덤불', icon: '🌸', price: 250, desc: '분홍 꽃이 핀 둥근 덤불' },
  bush_blue: { name: '하늘 꽃 덤불', icon: '💠', price: 250, desc: '하늘색 꽃이 핀 둥근 덤불' },
  bush_yellow: { name: '노란 꽃 덤불', icon: '🌼', price: 250, desc: '노란 꽃이 핀 둥근 덤불' },
  bush_green: { name: '초록 덤불', icon: '🌳', price: 200, desc: '꽃 없는 둥근 덤불' },
  garden_rock: { name: '큰 바위', icon: '🪨', price: 300, desc: '풀이 자란 커다란 바위' },
};
Object.keys(TOWN_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, TOWN_CATALOG[id]); });
Object.assign(SEAT_TYPES, { log_bench: { seats: [-0.5, 0.5], y: 0.62 } });
Object.assign(FURN_FOOT, { plaza_lamp: [0.3, 0.3], log_bench: [1.0, 0.32], plaza_planter: [4.8, 0.45], bush_pink: [0.5, 0.45], bush_blue: [0.5, 0.45], bush_yellow: [0.5, 0.45], bush_green: [0.5, 0.45], garden_rock: [0.55, 0.5] });
FURNITURE_SETS.push({ id: 'town_plaza', icon: '⛲', name: '마을 광장 세트', items: ['plaza_lamp', 'bench', 'plaza_planter', 'log_bench', 'bush_pink', 'bush_blue', 'bush_yellow', 'bush_green', 'garden_rock'], b: 1500 });

function townBuildMesh(type) {
  if (!TOWN_CATALOG[type]) return null;
  if (type === 'log_bench') return buildLogSeatMesh();
  if (type === 'plaza_planter') return plazaPlanterMesh();
  if (type === 'garden_rock') return rockMeshGroup(0.66, 41);
  if (type.startsWith('bush_')) return bushMeshGroup({ pink: 0xff9ec4, blue: 0x8ec5ff, yellow: 0xffe066, green: null }[type.slice(5)]);
  // 광장 가로등 (예전 고정 가로등과 같은 모양 + 밤에 켜지는 불빛)
  const g = new THREE.Group();
  const iron = makeMat(0x2f3840);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.35, 8), iron); base.position.y = 0.18;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.5, 8), iron); post.position.y = 1.45; post.castShadow = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), intGlowMat(0xfff1a8, 0.25)); bulb.position.y = 2.82;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.25, 6), iron); cap.position.y = 3.1;
  g.add(base, post, bulb, cap);
  const pt = new THREE.PointLight(0xffd275, 0, 9); pt.position.y = 2.8; g.add(pt);
  INTD.anim.push({ obj: pt, fn: (o) => { o.intensity = state.timeIndex === 2 ? 0.9 : state.timeIndex === 1 ? 0.35 : 0; } });
  return g;
}

// 원래 자리에 한 번 깔기
function seedTownDecor() {
  if (typeof isGuest === 'function' && isGuest()) return;
  if (!state.toys || typeof state.toys !== 'object') state.toys = {};
  if (state.toys.townSeed) return;
  state.toys.townSeed = 1;
  const px = LANDMARKS.plaza.x, pz = LANDMARKS.plaza.z;
  const L = [];
  [[-5.6, -5.0], [5.6, -5.0], [-5.6, 5.0], [5.6, 5.0]].forEach(([ox, oz]) => L.push(['plaza_lamp', px + ox, pz + oz, 0]));
  L.push(['bench', -1.4, -6.2, Math.PI / 2], ['bench', 7.4, -6.2, -Math.PI / 2]);
  L.push(['plaza_planter', px, pz + 6.3, 0]);
  L.push(['log_bench', LOOKOUT.x, LOOKOUT.z, 0], ['log_bench', -27, 26.0, 0], ['log_bench', 28.8, 26.0, 0]);
  const B = { 0xff9ec4: 'bush_pink', 0x8ec5ff: 'bush_blue', 0xffe066: 'bush_yellow', 0: 'bush_green' };
  [[-5.5, -35.2, 0xff9ec4], [5.5, -35.2, 0x8ec5ff], [-29.2, -12.5, 0xffe066], [-18.6, -14.7, 0xff9ec4], [20.5, 5.2, 0x8ec5ff], [30.5, 6.2, 0xffe066],
    [-29.2, 13.5, 0xff9ec4], [-18.8, 12.5, 0xffe066], [16.8, -20.5, 0x8ec5ff], [28.2, -20.5, 0xff9ec4], [10.2, -11.8, 0x8ec5ff], [10.2, -4.2, 0xff9ec4],
    [-23.2, -29.2, 0xffe066], [-20.2, -28.4, 0], [-23.4, -25.4, 0xff9ec4], [-19.9, -26.6, 0]].forEach(([x, z, c]) => L.push([B[c], x, z, 0]));
  [[-25, -12], [12, -17], [-10, 11], [POND.x - 4.3, POND.z - 2.0], [POND.x + 4.3, POND.z + 1.8]].forEach(([x, z]) => L.push(['garden_rock', x, z, 0]));
  [[-20.2, -3.8], [-22.3, -16.4], [-32.0, -16.4]].forEach(([x, z]) => L.push(['signpost', x, z, 0]));
  L.forEach(([type, x, z, rot]) => {
    if (state.placedFurniture.some((f) => f.type === type && dist2D(f.x, f.z, x, z) < 0.5)) return;
    const mesh = buildFurnitureMesh(type);
    mesh.position.set(x, groundHeightAt(x, z), z);
    mesh.rotation.y = rot;
    scene.add(mesh);
    state.placedFurniture.push({ id: Date.now() + Math.random(), type, x, z, rot, mesh });
  });
}
