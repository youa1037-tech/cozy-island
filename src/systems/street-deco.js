// ============================================================================
// [동네 골목 소품] 25종 — 놀이터·골목길·버스 정류장 감성
//
//  🏪 골목: 전봇대 · 초록/빨강 음료 자판기 · 과자 자판기 · 초록 분리수거함 · 철제 쓰레기통 · 쓰레기 봉투 더미
//          곡선 가로등(밤에 켜짐) · 포스터 게시판 · 길고양이(쓰다듬기)
//  🛝 놀이터: 초록 철망 울타리 · 안전 난간 · 축구공(E로 차면 굴러감) · 반쯤 묻힌 타이어 · 세발자전거 · 야외 수돗가(물뿌리개 채우기)
//  🚌 정류장: 정류장 오두막(앉기) · 대합실 의자(셋이 나란히) · 작은 도서함(한 줄 읽기) · 초록 자전거 · 장바구니 자전거 · 스쿠터
//  🌿 바닥·담: 흙바닥 매트 · 도로 블록(흰 차선) · 높은 생울타리
//  - 자판기: E → 120벨로 음료 한 캔 (주머니에 들어가고 그 자리에서 마심)
//  - 온라인: 행동은 방장이 처리(act), 축구공 굴러가는 모습은 fx로 둘 다 봄
// ============================================================================
const STREET_CATALOG = {
  utility_pole: { name: '전봇대', icon: '🗼', price: 900, desc: '애자와 변압기가 달린 동네 전봇대' },
  vending_green: { name: '초록 음료 자판기', icon: '🥤', price: 1500, desc: 'E로 120벨 음료 한 캔 · 밤엔 불이 켜져요' },
  vending_red: { name: '빨강 음료 자판기', icon: '🧃', price: 1500, desc: 'E로 120벨 음료 한 캔 · 밤엔 불이 켜져요' },
  vending_snack: { name: '과자 자판기', icon: '🍫', price: 1700, desc: 'E로 120벨 과자 하나 · 밤엔 불이 켜져요' },
  dumpster: { name: '초록 분리수거함', icon: '🗑️', price: 700, desc: '뚜껑 달린 초록색 큰 수거함' },
  trash_can: { name: '철제 쓰레기통', icon: '🥫', price: 300, desc: '뚜껑 달린 은빛 쓰레기통' },
  trash_bags: { name: '쓰레기 봉투 더미', icon: '🛍️', price: 120, desc: '묶어 둔 반투명 봉투들' },
  street_light: { name: '곡선 가로등', icon: '💡', price: 650, desc: '목이 휜 은빛 가로등 · 저녁부터 켜져요' },
  poster_board: { name: '포스터 게시판', icon: '📰', price: 400, desc: '알록달록 포스터가 붙은 작은 게시판' },
  stray_cat: { name: '길고양이', icon: '🐈', price: 800, desc: '식빵 굽는 회색 고양이 · E로 쓰다듬기' },
  mesh_fence: { name: '초록 철망 울타리', icon: '🥅', price: 350, desc: '놀이터를 두르는 초록 철망 울타리' },
  guard_rail: { name: '안전 난간', icon: '🚧', price: 200, desc: '길가의 초록 안전 난간' },
  soccer_ball: { name: '축구공', icon: '⚽', price: 250, desc: 'E로 차면 데굴데굴 굴러가요' },
  tire_toy: { name: '반쯤 묻힌 타이어', icon: '🛞', price: 200, desc: '놀이터에 반쯤 묻은 타이어 · 앉을 수 있어요' },
  tricycle: { name: '세발자전거', icon: '🚲', price: 500, desc: '노란 바퀴의 꼬마 세발자전거' },
  outdoor_sink: { name: '야외 수돗가', icon: '🚰', price: 1100, desc: '수도꼭지 두 개 · E로 손 씻기 / 물뿌리개 채우기' },
  bus_stop: { name: '정류장 오두막', icon: '🚏', price: 2200, desc: '골함석 지붕의 작은 정류장 · 안쪽 벤치에 앉아요' },
  waiting_chairs: { name: '대합실 의자', icon: '💺', price: 700, desc: '셋이 나란히 앉는 플라스틱 의자' },
  little_library: { name: '작은 도서함', icon: '📖', price: 600, desc: '기둥 위 나무 책장 · E로 한 줄 읽기' },
  bicycle_green: { name: '초록 자전거', icon: '🚲', price: 1200, desc: '세워 둔 날렵한 초록 자전거' },
  bicycle_red: { name: '장바구니 자전거', icon: '🚲', price: 1200, desc: '앞에 바구니가 달린 빨간 자전거' },
  scooter: { name: '스쿠터', icon: '🛵', price: 2000, desc: '크림색 레트로 스쿠터' },
  dirt_patch: { name: '흙바닥 매트', icon: '🟫', price: 100, desc: '밟고 다니는 흙바닥 · 이어 붙이면 놀이터 바닥' },
  road_tile: { name: '도로 블록', icon: '🛣️', price: 150, desc: '흰 차선이 있는 아스팔트 길 · 이어 붙여요' },
  hedge_tall: { name: '높은 생울타리', icon: '🌳', price: 300, desc: '네모나게 다듬은 키 큰 생울타리' },
};
Object.keys(STREET_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, STREET_CATALOG[id]); });
Object.assign(SEAT_TYPES, {
  bus_stop: { seats: [-0.35, 0.35], y: 0.48, lz: -0.2 }, waiting_chairs: { seats: [-0.55, 0, 0.55], y: 0.45 }, tire_toy: { seats: [0], y: 0.35 },
});
Object.assign(FURN_FOOT, {
  utility_pole: [0.18, 0.18], vending_green: [0.55, 0.38], vending_red: [0.5, 0.35], vending_snack: [0.6, 0.4], dumpster: [0.6, 0.4], trash_can: [0.28, 0.28],
  trash_bags: [0.35, 0.3], street_light: [0.15, 0.15], poster_board: [0.5, 0.12], stray_cat: [0.2, 0.25], mesh_fence: [1.0, 0.08], guard_rail: [0.75, 0.08],
  soccer_ball: [0.15, 0.15], tire_toy: [0.4, 0.2], tricycle: [0.25, 0.4], outdoor_sink: [0.75, 0.3], bus_stop: [0.75, 0.55], waiting_chairs: [0.85, 0.3],
  little_library: [0.2, 0.2], bicycle_green: [0.12, 0.7], bicycle_red: [0.15, 0.7], scooter: [0.25, 0.7], hedge_tall: [0.5, 0.5],
});
FURN_PASS.add('dirt_patch'); FURN_PASS.add('road_tile');
FURNITURE_SETS.push(
  { id: 'playground', icon: '🛝', name: '동네 놀이터 세트', items: ['mesh_fence', 'guard_rail', 'soccer_ball', 'tire_toy', 'tricycle', 'outdoor_sink', 'dirt_patch', 'hedge_tall'], b: 2500 },
  { id: 'alley', icon: '🏪', name: '골목길 세트', items: ['utility_pole', 'vending_green', 'vending_red', 'vending_snack', 'dumpster', 'trash_can', 'trash_bags', 'street_light', 'poster_board', 'stray_cat', 'road_tile'], b: 3500 },
  { id: 'busstop', icon: '🚏', name: '버스 정류장 세트', items: ['bus_stop', 'waiting_chairs', 'little_library', 'bicycle_green', 'bicycle_red', 'scooter'], b: 3000 },
);

function streetBuildMesh(type) {
  if (!STREET_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? makeMat(c) : c); m.position.set(x || 0, y || 0, z || 0); (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 10);
  const Sp = (r, a, b) => new THREE.SphereGeometry(r, a || 10, b || 8);
  const GREEN = 0x2f8a4e, SILVER = 0xc2c8cf, CREAM = 0xf2ead8;
  const wheel = (r, x, y, z, c, par) => { const w = M(new THREE.TorusGeometry(r, r * 0.13, 6, 16), c || 0x2a2a2a, x, y, z, par); w.rotation.y = Math.PI / 2; M(Cy(0.015, 0.015, 0.06, 6), SILVER, x, y, z, par).rotation.z = Math.PI / 2; return w; };
  const vend = (body, panel) => {
    M(Bx(1.0, 1.9, 0.7), body, 0, 0.95, 0);
    const win = M(Bx(0.62, 0.9, 0.02), intGlowMat(0xeaf4ff, 0.15), -0.1, 1.35, 0.345);
    const rows = [0xff6b6b, 0x4fa3ff, 0xffd34e, 0x7fd88a, 0xff9f43, 0xc08bff];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) M(Cy(0.04, 0.04, 0.14, 8), rows[(k + r * 2) % 6], -0.36 + k * 0.105, 1.05 + r * 0.28, 0.375);
    M(Bx(0.18, 0.5, 0.03), panel, 0.36, 1.3, 0.36);
    for (let k = 0; k < 4; k++) M(Bx(0.08, 0.04, 0.02), 0xffffff, 0.36, 1.45 - k * 0.1, 0.38);
    M(Bx(0.6, 0.18, 0.04), 0x1a1a1a, -0.1, 0.35, 0.36);
    void win;
  };
  switch (type) {
    case 'utility_pole': {
      M(Cy(0.11, 0.15, 4.2, 10), 0x9c9a92, 0, 2.1, 0);
      [3.7, 3.25].forEach((y, i) => { M(Bx(i ? 0.9 : 1.2, 0.08, 0.1), 0x8a887f, 0, y, 0); [-1, 1].forEach((s) => M(Cy(0.04, 0.05, 0.12, 6), 0xf5f5f5, s * (i ? 0.35 : 0.5), y + 0.1, 0)); });
      M(Cy(0.16, 0.16, 0.5, 10), 0x7f7d76, 0.25, 2.7, 0);
      M(Bx(0.1, 0.5, 0.02), 0xffd34e, 0, 1.4, 0.13);
      for (let k = 0; k < 5; k++) M(Bx(0.1, 0.04, 0.03), 0x2a2a2a, 0, 1.2 + k * 0.1, 0.14);
      break;
    }
    case 'vending_green': vend(0x2f8a4e, 0x1f6a3a); M(Cy(0.14, 0.14, 0.02, 16), 0xffffff, -0.1, 0.65, 0.36).rotation.x = Math.PI / 2; break;
    case 'vending_red': vend(0xd63a3a, 0xb02a2a); break;
    case 'vending_snack': {
      M(Bx(1.2, 1.85, 0.8), 0x2b2b2e, 0, 0.93, 0);
      M(Bx(0.85, 1.1, 0.02), intGlowMat(0xf2f6ff, 0.15), -0.12, 1.15, 0.395);
      const cols = [0xff8a3d, 0x4fa3ff, 0xf24f7a, 0x7fd88a, 0xffd34e];
      for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) M(Bx(0.16, 0.2, 0.04), cols[(r + k) % 5], -0.43 + k * 0.21, 0.75 + r * 0.26, 0.42);
      M(Bx(0.2, 0.6, 0.03), 0x1a1a1a, 0.47, 1.25, 0.41);
      M(Bx(0.7, 0.16, 0.04), 0x111111, -0.12, 0.32, 0.41);
      break;
    }
    case 'dumpster': {
      M(Bx(1.15, 0.95, 0.75), GREEN, 0, 0.55, 0);
      const lid = M(Bx(1.2, 0.08, 0.8), 0x25744a, 0, 1.06, -0.02); lid.rotation.x = -0.05;
      [-1, 1].forEach((s) => wheel(0.07, s * 0.45, 0.07, 0.25, 0x222222));
      M(Bx(0.4, 0.12, 0.02), 0xf2f2f2, 0, 0.75, 0.38);
      break;
    }
    case 'trash_can': {
      M(Cy(0.27, 0.24, 0.75, 14), SILVER, 0, 0.38, 0);
      [0.2, 0.45, 0.68].forEach((y) => M(new THREE.TorusGeometry(0.265, 0.012, 4, 16), 0xa8aeb6, 0, y, 0).rotation.x = Math.PI / 2);
      M(Cy(0.3, 0.29, 0.06, 14), 0xb5bbc3, 0, 0.78, 0);
      M(new THREE.TorusGeometry(0.07, 0.015, 4, 10, Math.PI), 0xa8aeb6, 0, 0.82, 0);
      break;
    }
    case 'trash_bags': {
      const bag = makeMatUnique(0xe8ecef, { transparent: true, opacity: 0.92 });
      [[0, 0.25, 0, 0.3], [0.3, 0.2, 0.15, 0.24], [-0.2, 0.18, 0.2, 0.22]].forEach(([x, y, z, r]) => { const b = M(Sp(r, 9, 7), bag, x, y, z); b.scale.y = 0.95; M(new THREE.ConeGeometry(r * 0.25, r * 0.6, 5), bag, 0, r * 1.05, 0, b); });
      break;
    }
    case 'street_light': {
      M(Cy(0.06, 0.09, 3.0, 8), SILVER, 0, 1.5, 0);
      const arm = M(new THREE.TorusGeometry(0.35, 0.04, 6, 12, Math.PI / 2), SILVER, 0.35, 3.0, 0); arm.rotation.z = Math.PI / 2;
      M(Bx(0.36, 0.08, 0.2), 0x9aa1ab, 0.72, 3.32, 0);
      M(Bx(0.3, 0.03, 0.15), intGlowMat(0xfff1c0, 0.2), 0.72, 3.27, 0);
      break;
    }
    case 'poster_board': {
      [-0.45, 0.45].forEach((x) => M(Cy(0.03, 0.03, 1.5, 6), 0x3a6b4a, x, 0.75, 0));
      M(Bx(1.0, 0.75, 0.05), 0xd8c8a6, 0, 1.2, 0);
      [[-0.25, 1.25, 0xff9fb0], [0.18, 1.3, 0x9fd6ff], [0.05, 1.0, 0xfff0a0]].forEach(([x, y, c]) => { const p = M(Bx(0.32, 0.4, 0.01), c, x, y, 0.03); p.rotation.z = (x * 0.4); M(Sp(0.025, 5, 4), 0xd94a4a, 0, 0.18, 0.01, p); });
      break;
    }
    case 'stray_cat': {
      const fur = makeMat(0x9aa0a8);
      const body = M(Sp(0.2, 10, 8), fur, 0, 0.17, 0); body.scale.set(0.9, 0.75, 1.35);
      const head = M(Sp(0.15, 10, 8), fur, 0, 0.3, 0.24);
      [-1, 1].forEach((s) => { const e = M(new THREE.ConeGeometry(0.05, 0.09, 4), fur, s * 0.08, 0.13, 0, head); e.rotation.z = -s * 0.25; });
      [-0.05, 0.05].forEach((x) => M(Bx(0.035, 0.008, 0.01), 0x222222, x, 0.02, 0.14, head));
      M(Sp(0.08, 8, 6), 0xf0f0f0, 0, -0.04, 0.1, head).scale.set(1, 0.6, 0.6);
      const tail = new THREE.Group(); tail.position.set(0, 0.12, -0.25); g.add(tail);
      const tm = M(Cy(0.03, 0.04, 0.35, 6), fur, 0.12, 0, -0.05, tail); tm.rotation.set(Math.PI / 2, 0, 0.9);
      INTD.anim.push({ obj: tail, fn: (o, t) => { o.rotation.y = Math.sin(t * 1.4) * 0.35; } });
      g.userData.catHead = head;
      break;
    }
    case 'mesh_fence': {
      [-1.0, 1.0].forEach((x) => M(Cy(0.04, 0.04, 1.6, 6), GREEN, x, 0.8, 0));
      [1.55, 0.1].forEach((y) => M(Bx(2.0, 0.05, 0.05), GREEN, 0, y, 0));
      const net = intTexMat({ map: streetMeshTex(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      M(new THREE.PlaneGeometry(2.0, 1.45), net, 0, 0.83, 0);
      break;
    }
    case 'guard_rail': {
      [-0.7, 0.7].forEach((x) => M(Cy(0.03, 0.03, 0.8, 6), GREEN, x, 0.4, 0));
      [0.75, 0.15].forEach((y) => M(Cy(0.03, 0.03, 1.4, 6), GREEN, 0, y, 0).rotation.z = Math.PI / 2);
      for (let k = 0; k < 6; k++) M(Cy(0.015, 0.015, 0.6, 4), GREEN, -0.5 + k * 0.2, 0.45, 0);
      [-0.7, 0.7].forEach((x) => M(new THREE.TorusGeometry(0.06, 0.025, 4, 8, Math.PI), GREEN, x, 0.8, 0));
      break;
    }
    case 'soccer_ball': {
      const ball = M(new THREE.IcosahedronGeometry(0.15, 1), intTexMat({ map: streetBallTex(), flatShading: true }), 0, 0.15, 0);
      g.userData.ball = ball;
      break;
    }
    case 'tire_toy': {
      const t = M(new THREE.TorusGeometry(0.3, 0.12, 8, 16, Math.PI), 0x2b2b2e, 0, 0, 0); t.rotation.y = 0;
      M(new THREE.TorusGeometry(0.3, 0.06, 4, 16, Math.PI), 0x44444a, 0, 0, 0.1);
      break;
    }
    case 'tricycle': {
      wheel(0.17, 0, 0.17, 0.32, 0xf2c230);
      [-0.18, 0.18].forEach((x) => wheel(0.11, x, 0.11, -0.22, 0xf2c230));
      M(Cy(0.025, 0.025, 0.55, 6), 0x3fae5a, 0, 0.3, 0.05).rotation.x = Math.PI / 2 - 0.3;
      M(Cy(0.025, 0.025, 0.4, 6), 0x3fae5a, 0, 0.11, -0.22).rotation.z = Math.PI / 2;
      M(Bx(0.18, 0.05, 0.22), 0x2a2a2a, 0, 0.36, -0.08);
      M(Cy(0.02, 0.02, 0.3, 6), 0x3fae5a, 0, 0.45, 0.3);
      M(Cy(0.02, 0.02, 0.36, 6), 0x2a2a2a, 0, 0.6, 0.3).rotation.z = Math.PI / 2;
      break;
    }
    case 'outdoor_sink': {
      M(Bx(1.5, 0.75, 0.55), 0xb9b4a8, 0, 0.38, 0);
      M(Bx(1.3, 0.1, 0.4), 0x8f8b80, 0, 0.72, 0.02);
      M(Bx(1.5, 0.55, 0.12), 0xb9b4a8, 0, 1.0, -0.22);
      [-0.35, 0.35].forEach((x) => { const tap = M(Cy(0.03, 0.03, 0.18, 6), SILVER, x, 1.05, -0.1); tap.rotation.x = Math.PI / 2; M(Cy(0.04, 0.04, 0.03, 8), SILVER, x, 1.1, -0.16); });
      break;
    }
    case 'bus_stop': {
      const wall = makeMat(0x3f8a5a), roof = makeMat(0x5a7a4a);
      M(Bx(1.6, 1.9, 0.08), wall, 0, 0.95, -0.55);
      [-0.8, 0.8].forEach((x) => M(Bx(0.08, 1.9, 1.1), wall, x, 0.95, 0));
      const r = M(Bx(1.85, 0.08, 1.4), roof, 0, 2.0, 0.05); r.rotation.x = 0.12;
      for (let k = 0; k < 7; k++) M(Bx(0.03, 0.03, 1.4), 0x4a6a3a, -0.8 + k * 0.27, 2.06, 0.05).rotation.x = 0.12;
      M(Bx(1.4, 0.08, 0.4), 0x8a5a33, 0, 0.45, -0.3);
      M(Bx(0.6, 0.4, 0.03), 0xd84a3a, 0.81, 1.2, 0.2).rotation.y = Math.PI / 2;
      M(Bx(0.45, 0.12, 0.031), 0xfff4d8, 0.81, 1.3, 0.2).rotation.y = Math.PI / 2;
      break;
    }
    case 'waiting_chairs': {
      M(Bx(1.8, 0.05, 0.06), SILVER, 0, 0.3, 0);
      [-0.8, 0.8].forEach((x) => M(Bx(0.05, 0.3, 0.4), SILVER, x, 0.15, 0));
      [-0.55, 0, 0.55].forEach((x) => { const seat = M(Bx(0.48, 0.06, 0.42), CREAM, x, 0.4, 0); seat.rotation.x = -0.06; const back = M(Bx(0.46, 0.45, 0.05), CREAM, x, 0.66, -0.22); back.rotation.x = -0.15; });
      break;
    }
    case 'little_library': {
      M(Cy(0.05, 0.05, 1.0, 6), 0x8a5a33, 0, 0.5, 0);
      M(Bx(0.55, 0.5, 0.4), 0xc9965a, 0, 1.25, 0);
      const r = M(new THREE.ConeGeometry(0.45, 0.22, 4), 0x7a4a2a, 0, 1.6, 0); r.rotation.y = Math.PI / 4; r.scale.z = 0.75;
      M(Bx(0.42, 0.36, 0.02), makeMatUnique(0xdff3ff, { transparent: true, opacity: 0.45 }), 0, 1.24, 0.21);
      [0xd84a4a, 0x4a7ad8, 0xf2c230, 0x3fae5a].forEach((c, k) => M(Bx(0.06, 0.25, 0.2), c, -0.13 + k * 0.08, 1.18, 0));
      break;
    }
    case 'bicycle_green': case 'bicycle_red': {
      const red = type === 'bicycle_red', col = red ? 0xd63a3a : 0x3fae5a;
      const b = new THREE.Group(); b.rotation.z = 0.08; g.add(b);
      [-0.5, 0.5].forEach((z) => wheel(0.3, 0, 0.32, z, 0x2a2a2a, b));
      const tube = (x1, y1, z1, x2, y2, z2) => { const len = Math.hypot(y2 - y1, z2 - z1); const m = M(Cy(0.022, 0.022, len, 5), col, 0, (y1 + y2) / 2, (z1 + z2) / 2, b); m.rotation.x = Math.atan2(z2 - z1, y2 - y1); void x1; void x2; };
      tube(0, 0.32, -0.5, 0, 0.7, -0.08); tube(0, 0.32, -0.5, 0, 0.32, 0.05); tube(0, 0.32, 0.05, 0, 0.75, 0.38); tube(0, 0.7, -0.08, 0, 0.75, 0.38); tube(0, 0.32, 0.05, 0, 0.7, -0.08); tube(0, 0.75, 0.38, 0, 0.32, 0.5);
      M(Bx(0.12, 0.05, 0.22), 0x2a2a2a, 0, 0.82, -0.12, b);
      M(Cy(0.018, 0.018, 0.45, 5), 0x2a2a2a, 0, 0.85, 0.4, b).rotation.z = Math.PI / 2;
      if (red) { M(Bx(0.3, 0.2, 0.25), 0xc9a26b, 0, 0.78, 0.6, b); M(Bx(0.26, 0.03, 0.3), 0x8a8a8a, 0, 0.62, -0.5, b); }
      break;
    }
    case 'scooter': {
      [-0.55, 0.55].forEach((z) => { wheel(0.2, 0, 0.2, z); });
      const body = M(Sp(0.35, 12, 8), CREAM, 0, 0.45, -0.3); body.scale.set(0.75, 0.75, 1.2);
      M(Bx(0.3, 0.06, 0.5), 0x8a5a3a, 0, 0.72, -0.3);
      M(Bx(0.3, 0.1, 0.5), 0x3a3a3a, 0, 0.32, 0.15);
      M(Bx(0.36, 0.7, 0.12), CREAM, 0, 0.6, 0.5).rotation.x = 0.2;
      M(Cy(0.02, 0.02, 0.6, 6), SILVER, 0, 1.0, 0.55).rotation.z = Math.PI / 2;
      M(Cy(0.07, 0.07, 0.05, 10), intGlowMat(0xfff4c2, 0.2), 0, 0.92, 0.62).rotation.x = Math.PI / 2;
      break;
    }
    case 'dirt_patch': {
      const d = M(new THREE.PlaneGeometry(1.02, 1.02), intTexMat({ map: streetDirtTex() }), 0, 0.015, 0); d.rotation.x = -Math.PI / 2; d.receiveShadow = true;
      break;
    }
    case 'road_tile': {
      const d = M(new THREE.PlaneGeometry(1.02, 1.02), intTexMat({ map: streetRoadTex() }), 0, 0.016, 0); d.rotation.x = -Math.PI / 2; d.receiveShadow = true;
      break;
    }
    case 'hedge_tall': {
      M(Bx(1.0, 1.3, 1.0), 0x4a9a4a, 0, 0.65, 0);
      for (let k = 0; k < 10; k++) { const a = k * 2.4; M(new THREE.IcosahedronGeometry(0.28, 0), 0x5aae55, Math.cos(a) * 0.4, 0.3 + (k % 4) * 0.3, Math.sin(a) * 0.4).scale.set(1, 0.8, 1); }
      break;
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// ---------------------------------------------------------------- 텍스처
function streetMeshTex() { return intCanvas('mesh', 32, 32, (x) => { x.clearRect(0, 0, 32, 32); x.fillStyle = '#2f8a4e'; for (let i = 0; i < 32; i += 6) { x.fillRect(i, 0, 1, 32); x.fillRect(0, i, 32, 1); } }); }
function streetBallTex() { return intCanvas('ball', 16, 16, (x) => { x.fillStyle = '#ffffff'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#222222'; [[2, 2], [10, 4], [5, 10], [12, 12]].forEach(([a, b]) => x.fillRect(a, b, 3, 3)); }); }
function streetDirtTex() { return intCanvas('dirt', 32, 32, (x) => { x.fillStyle = '#c69a62'; x.fillRect(0, 0, 32, 32); for (let i = 0; i < 40; i++) { x.fillStyle = i % 3 ? '#b88a55' : '#d6ac74'; x.fillRect((i * 13) % 32, (i * 7) % 32, 2, 1); } }); }
function streetRoadTex() { return intCanvas('road', 32, 32, (x) => { x.fillStyle = '#6b6e73'; x.fillRect(0, 0, 32, 32); for (let i = 0; i < 30; i++) { x.fillStyle = i % 2 ? '#62656a' : '#75787d'; x.fillRect((i * 11) % 32, (i * 5) % 32, 1, 1); } x.fillStyle = '#f4f4ee'; x.fillRect(0, 13, 32, 2); x.fillStyle = '#56595e'; x.fillRect(0, 0, 32, 1); x.fillRect(0, 31, 32, 1); }); }

// ---------------------------------------------------------------- 상호작용
const STREET_ACT = { vending_green: 1.4, vending_red: 1.4, vending_snack: 1.5, soccer_ball: 1.1, outdoor_sink: 1.5, little_library: 1.2, stray_cat: 1.1 };
function streetTarget(p) {
  if (p.sit || p.fishing || state.insideShop || state.insideMuseum) return null;
  let best = null, bd = 9;
  const list = state.insideHouse ? (state.houses[state.insideHouse].furniture || []).map((f) => [f, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z]) : state.placedFurniture.map((f) => [f, f.x, f.z]);
  list.forEach(([f, x, z]) => {
    const r = STREET_ACT[f.type];
    if (!r) return;
    const d = Math.hypot(p.x - x, p.z - z);
    if (d < r + 0.35 && d < bd) { bd = d; best = { f, x, z }; }
  });
  return best;
}
function streetPrompt(p) {
  const t = streetTarget(p);
  if (!t) return '';
  switch (t.f.type) {
    case 'vending_green': case 'vending_red': return '🥤 음료 뽑기 (120벨)';
    case 'vending_snack': return '🍫 과자 뽑기 (120벨)';
    case 'soccer_ball': return '⚽ 공 차기';
    case 'outdoor_sink': return state.tool === 'water' ? `🚰 물뿌리개 채우기 (${waterLeft(p)}/${WATER_MAX})` : '🚰 손 씻기';
    case 'little_library': return '📖 책 한 줄 읽기';
    case 'stray_cat': return '🐈 고양이 쓰다듬기';
  }
  return '';
}
const STREET_DRINKS = [['🥤', '사이다'], ['🧃', '사과 주스'], ['☕', '캔커피'], ['🍵', '보리차'], ['🥛', '바나나 우유']];
const STREET_SNACKS = [['🍫', '초코바'], ['🍪', '쿠키'], ['🍘', '쌀과자'], ['🍬', '사탕']];
const STREET_LINES = ['"오늘의 작은 일이 내일의 큰 숲이 된다"', '"바다는 비를 탓하지 않는다"', '"천천히 가도 괜찮아, 같이 가니까"', '"별은 어두울 때 더 잘 보인다"', '"좋아하는 걸 좋아한다고 말하기"', '"잠깐 쉬어도 길은 그대로 있어"'];
function tryStreetAction(p) {
  const t = streetTarget(p);
  if (!t) return false;
  const f = t.f;
  p.rotY = Math.atan2(t.x - p.x, t.z - p.z);
  if (f.type.startsWith('vending')) {
    if (state.bells < 120) { showToast('벨이 부족해요! (120벨)'); return true; }
    state.bells -= 120;
    const L = f.type === 'vending_snack' ? STREET_SNACKS : STREET_DRINKS, [ic, nm] = L[Math.floor(Math.random() * L.length)];
    SFX.coin(); setTimeout(() => SFX.pickup && SFX.pickup(), 350);
    if (f.type === 'vending_snack') { playAnim(p, 'smile', 1); setBubble(p.id, ic, 1.6); }
    else { drinkCoffee(p); setTimeout(() => setBubble(p.id, ic, 1.6), 200); }
    showToast(`${ic} 덜컹! ${nm} 나왔어요 (-120벨)`);
    updateHUD(); saveGame();
  } else if (f.type === 'soccer_ball') {
    kickBall(p, f, t.x, t.z);
  } else if (f.type === 'outdoor_sink') {
    if (state.tool === 'water') refillWater(p, '🚰 수돗가에서 물뿌리개를 가득 채웠어요');
    else { setBubble(p.id, '🫧', 1.4); SFX.water(); }
    spawnBurst(t.x, groundHeightAt(t.x, t.z) + 0.9, t.z, 0x8fdcff, 8);
  } else if (f.type === 'little_library') {
    playAnim(p, 'blow', 1.2);
    showToast(`📖 ${STREET_LINES[Math.floor(Math.random() * STREET_LINES.length)]}`);
  } else if (f.type === 'stray_cat') {
    playAnim(p, 'poke', 0.6);
    setTimeout(() => setBubble(p.id, ['😺', '💕', '😻'][Math.floor(Math.random() * 3)], 1.5), 300);
    showToast(['🐈 냐아~', '🐈 골골골…', '🐈 (꼬리를 살랑)'][Math.floor(Math.random() * 3)]);
    if (typeof addBond === 'function' && players.some((o) => o !== p && o.visible && Math.hypot(o.x - p.x, o.z - p.z) < 3)) addBond('play', 1, 4);
  }
  return true;
}
// 축구공: 바라보는 쪽으로 데굴데굴 (막히면 그 앞에서 멈춤)
function kickBall(p, f, fx, fz) {
  const dx = Math.sin(p.rotY), dz = Math.cos(p.rotY);
  let dist = 2.2 + Math.random() * 1.6, ex = fx, ez = fz;
  const indoor = !!state.insideHouse;
  for (let s = 0.2; s <= dist; s += 0.2) {
    const nx = fx + dx * s, nz = fz + dz * s;
    if (isBlocked(nx, nz, 0.2) || (!indoor && isWater(nx, nz))) break;
    ex = nx; ez = nz;
  }
  playAnim(p, 'poke', 0.45);
  SFX.bonk ? SFX.bonk() : SFX.ui();
  const ox = indoor ? INTERIOR_ORIGIN.x : 0, oz = indoor ? INTERIOR_ORIGIN.z : 0;
  f.x = ex - ox; f.z = ez - oz;
  rollBallFx(f, fx, fz, ex, ez);
  if (isHost()) netFx({ k: 'kick', fx, fz, ex, ez });
  statInc('kicks');
  saveGame();
}
function rollBallFx(f, fx, fz, ex, ez) {
  const m = f.mesh;
  if (!m) return;
  const ball = m.userData.ball, dist = Math.hypot(ex - fx, ez - fz), t0 = performance.now(), dur = 300 + dist * 260;
  const yaw = Math.atan2(ex - fx, ez - fz);
  const step = () => {
    const k = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    const x = fx + (ex - fx) * e, z = fz + (ez - fz) * e;
    m.position.x = x; m.position.z = z; m.position.y = state.insideHouse ? 0 : groundHeightAt(x, z);
    if (ball) { ball.rotation.set(0, 0, 0); ball.rotateOnWorldAxis(new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw)), e * dist / 0.15); ball.position.y = 0.15 + Math.abs(Math.sin(e * Math.PI * 2)) * 0.12 * (1 - e); }
    if (k < 1) requestAnimationFrame(step);
  };
  step();
}
function streetFx(m) {
  if (m.k !== 'kick') return;
  const indoor = !!state.insideHouse, ox = indoor ? INTERIOR_ORIGIN.x : 0, oz = indoor ? INTERIOR_ORIGIN.z : 0;
  const list = indoor ? state.houses[state.insideHouse].furniture : state.placedFurniture;
  const f = (list || []).find((q) => q.type === 'soccer_ball' && Math.hypot(q.x + ox - m.fx, q.z + oz - m.fz) < 0.3);
  if (!f) return;
  f.x = m.ex - ox; f.z = m.ez - oz;
  rollBallFx(f, m.fx, m.fz, m.ex, m.ez);
}
