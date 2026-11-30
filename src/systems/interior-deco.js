// ============================================================================
// [실내 인테리어 소품] 30종 — 블루 레트로 주방·거실 / 별밤 아이방
//
//  🍳 블루 레트로: 레트로 냉장고 · 가스 오븐 · 싱크대 · 주방 벽선반 · 식탁보 원형 테이블(팝콘·음료) · 블루 뱅커 램프
//                 영사기(릴이 돎) · 와이어 체어 · 깅엄 의자 · 네이비 벨벳 소파 · 반투명 서랍장 · 탁상 선풍기(날개 돎)
//                 앤티크 지구본(돎) · 원목 옷장 · 레트로 청소기 · 동그란 벽시계(게임 시간) · 청화 항아리 · 바닥 책 더미
//  🌙 별밤 아이방: 패치워크 아기 침대(눕기) · 줄무늬 텐트 · 흔들 목마(흔들) · 큰 곰 인형 · 토끼 도자기 · 패치워크 윙체어
//                 꼬마전구 가랜드 · 별 가랜드 · 달 조명 · 구름 조명 · 나무 상자 협탁(촛불) · 원목 스툴(칫솔컵) · 자명종 · 별 쿠션
//  - 불빛 소품은 저녁·밤에 더 밝아짐, 움직이는 소품은 집 안에 있을 때만 움직임
//  - 앉기: 의자·소파·윙체어 / 눕기: 아기 침대 (bench.js의 SEAT_TYPES)
//  - 벽에 거는 소품(선반·벽시계·가랜드)은 놓은 칸의 뒤쪽(벽 쪽)에 걸림 → 벽 앞에 놓아 주세요
// ============================================================================
const INTERIOR_CATALOG = {
  // 블루 레트로 주방·거실
  retro_fridge: { name: '레트로 냉장고', icon: '🧊', price: 1400, desc: '은빛 양문 냉장고 · 블루 레트로 주방의 주인공' },
  retro_stove: { name: '가스 오븐', icon: '🍲', price: 1100, desc: '화구 네 개와 큰 냄비가 올라간 오븐 · 저녁엔 불이 켜져요' },
  sink_counter: { name: '싱크대', icon: '🚰', price: 900, desc: '접시가 쌓인 원목 싱크대' },
  kitchen_shelf: { name: '주방 벽선반', icon: '🍳', price: 500, desc: '냄비·소스병이 걸린 벽선반 · 벽 앞에 놓아요' },
  cloth_table: { name: '식탁보 원형 테이블', icon: '🍿', price: 850, desc: '하얀 식탁보 위에 팝콘과 음료 쟁반' },
  banker_lamp: { name: '블루 뱅커 램프', icon: '💡', price: 450, desk: 'lamp', desc: '파란 유리 갓의 클래식 램프 · 책상 조명 칸에도 OK' },
  film_projector: { name: '영사기', icon: '🎞️', price: 1300, desc: '필름 릴이 천천히 도는 빈티지 영사기' },
  wire_chair: { name: '와이어 체어', icon: '🪑', price: 400, desc: '하얀 와이어 의자 · 앉을 수 있어요' },
  gingham_chair: { name: '깅엄 의자', icon: '🪑', price: 380, desc: '파란 체크 쿠션의 원목 의자 · 앉을 수 있어요' },
  velvet_sofa: { name: '네이비 벨벳 소파', icon: '🛋️', price: 1600, desc: '푹신한 남색 벨벳 2인 소파 · 둘이 앉아요' },
  drawer_cart: { name: '반투명 서랍장', icon: '🗄️', price: 600, desc: '세 칸짜리 반투명 수납 서랍' },
  desk_fan: { name: '탁상 선풍기', icon: '🌀', price: 550, desc: '날개가 빙글빙글 도는 레트로 선풍기' },
  antique_globe: { name: '앤티크 지구본', icon: '🌍', price: 900, desc: '황동 받침에서 천천히 도는 지구본' },
  wardrobe: { name: '원목 옷장', icon: '🚪', price: 1500, desc: '조각 장식이 있는 키 큰 원목 옷장' },
  retro_vacuum: { name: '레트로 청소기', icon: '🧹', price: 650, desc: '동글동글한 하늘색 통 청소기' },
  wall_clock: { name: '동그란 벽시계', icon: '🕛', price: 400, desc: '섬 시간에 맞춰 바늘이 가는 벽시계 · 벽 앞에 놓아요' },
  blue_vase: { name: '청화 항아리', icon: '🏺', price: 700, desc: '파란 꽃무늬 도자기 항아리' },
  floor_books: { name: '바닥 책 더미', icon: '📚', price: 220, desc: '바닥에 쌓아 둔 두꺼운 책들' },
  // 별밤 아이방
  kids_bed: { name: '패치워크 아기 침대', icon: '🛏️', price: 1800, desc: '난간이 달린 하늘색 패치워크 침대 · 누울 수 있어요' },
  teepee: { name: '줄무늬 텐트', icon: '⛺', price: 1200, desc: '하늘색 줄무늬 놀이 텐트와 쿠션' },
  rocking_horse: { name: '흔들 목마', icon: '🐴', price: 800, desc: '살랑살랑 흔들리는 원목 목마' },
  teddy_bear: { name: '큰 곰 인형', icon: '🧸', price: 700, desc: '앉아 있는 커다란 체크무늬 곰 인형' },
  bunny_figure: { name: '토끼 도자기', icon: '🐰', price: 500, desc: '하늘색 유약을 바른 토끼 장식' },
  patch_chair: { name: '패치워크 윙체어', icon: '💺', price: 1300, desc: '알록달록 천을 이어 붙인 윙체어 · 앉을 수 있어요' },
  string_lights: { name: '꼬마전구 가랜드', icon: '✨', price: 450, desc: '벽에 늘어뜨린 꼬마전구 · 밤에 반짝 · 벽 앞에 놓아요' },
  star_garland: { name: '별 가랜드', icon: '⭐', price: 350, desc: '하얀 별이 줄줄이 달린 가랜드 · 벽 앞에 놓아요' },
  moon_lamp: { name: '달 조명', icon: '🌕', price: 900, desc: '받침 위에 뜬 동그란 달 조명' },
  cloud_lamp: { name: '구름 조명', icon: '☁️', price: 600, desc: '몽글몽글 구름 모양 스탠드' },
  crate_table: { name: '나무 상자 협탁', icon: '📦', price: 350, desc: '촛불과 책이 올라간 나무 상자' },
  wood_stool: { name: '원목 스툴', icon: '🪥', price: 250, desc: '칫솔컵이 올라간 작은 스툴' },
  alarm_clock: { name: '자명종', icon: '⏰', price: 300, desk: 1, desc: '종이 두 개 달린 하늘색 자명종 · 책상 소품 칸에도 OK' },
  star_cushion: { name: '별 쿠션', icon: '🌟', price: 200, desc: '바닥에 두는 폭신한 별 모양 쿠션' },
};
Object.keys(INTERIOR_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id, indoor: true }, INTERIOR_CATALOG[id]); });
// 앉기·눕기
Object.assign(SEAT_TYPES, {
  wire_chair: { seats: [0], y: 0.5 }, gingham_chair: { seats: [0], y: 0.5 }, patch_chair: { seats: [0], y: 0.5 },
  velvet_sofa: { seats: [-0.45, 0.45], y: 0.48 }, sofa: { seats: [-0.42, 0.42], y: 0.5 },
  kids_bed: { seats: [0], y: 0.55, lie: true, lieRot: true },
});
// 테마 세트 (systems/toys.js)
FURNITURE_SETS.push(
  { id: 'retro_blue', icon: '🍳', name: '블루 레트로 주방 세트', items: ['retro_fridge', 'retro_stove', 'sink_counter', 'kitchen_shelf', 'cloth_table', 'banker_lamp', 'wire_chair', 'gingham_chair', 'wall_clock'], b: 3000 },
  { id: 'retro_living', icon: '🎞️', name: '레트로 거실 세트', items: ['velvet_sofa', 'film_projector', 'drawer_cart', 'desk_fan', 'antique_globe', 'wardrobe', 'retro_vacuum', 'blue_vase', 'floor_books'], b: 3000 },
  { id: 'star_kids', icon: '🌙', name: '별밤 아이방 세트', items: ['kids_bed', 'teepee', 'rocking_horse', 'teddy_bear', 'bunny_figure', 'patch_chair', 'string_lights', 'star_garland', 'moon_lamp', 'cloud_lamp', 'crate_table', 'wood_stool', 'alarm_clock', 'star_cushion'], b: 4000 },
);
// 벽지 · 바닥 (집 안에서 바꾸기 순서에 추가)
WALL_STYLES.push(
  { id: 'bluetile', name: '블루 체크 타일', color: 0xf3f6fb, pattern: 'check', accent: '#2f4f86' },
  { id: 'blueplank', name: '하늘색 나무 벽', color: 0x9db7d6, pattern: 'plank', accent: '#86a2c4' },
  { id: 'nightsky', name: '꿈나라 별밤', color: 0x253a6e, pattern: 'star', accent: '#fff3c2' },
);
FLOOR_STYLES.push(
  { id: 'whitewash', name: '화이트워시 마루', color: 0xd9d3cb, pattern: 'plank', accent: '#c2bab0' },
  { id: 'bluecheck', name: '블루 체크 바닥', color: 0xdfe8f5, pattern: 'check', accent: '#9fb6d8' },
  { id: 'navycarpet', name: '네이비 카펫', color: 0x3c4f78, pattern: 'weave', accent: '#33446a' },
);

const INTD = { anim: [], glow: [], prune: 0 };
function intMat(c, o) { return makeMat(c, o); }
function intTexMat(o) { return applyCurveShader(new THREE.MeshLambertMaterial(o)); }
function intGlowMat(c, base) { const m = makeMatUnique(c, { emissive: c, emissiveIntensity: base || 0.3 }); INTD.glow.push({ m, base: base || 0.3 }); return m; }
function interiorBuildMesh(type) {
  if (!INTERIOR_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 10);
  const Sp = (r, a, b) => new THREE.SphereGeometry(r, a || 10, b || 8);
  const anim = (obj, fn) => { INTD.anim.push({ obj, fn }); };
  const legs4 = (w, d, h, c, r) => [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => M(Cy(r || 0.035, r || 0.035, h, 6), c, sx * w / 2, h / 2, sz * d / 2));
  const SILVER = 0xc9ced6, NAVY = 0x2c3e6b, BLUE = 0x4f86d9, SKY = 0x9cc7ee, WOOD = 0x8a5a33, CREAM = 0xf4efe4;
  switch (type) {
    case 'retro_fridge': {
      M(Bx(1.0, 1.9, 0.75), SILVER, 0, 0.95, 0);
      M(Bx(0.02, 1.86, 0.02), 0x8e959f, 0, 0.95, 0.38);
      [-0.08, 0.08].forEach((x) => M(Bx(0.04, 0.6, 0.05), 0xe8ebf0, x, 1.1, 0.4));
      M(Bx(0.96, 0.08, 0.7), 0x9aa2ad, 0, 1.92, 0);
      break;
    }
    case 'retro_stove': {
      M(Bx(1.0, 0.9, 0.7), CREAM, 0, 0.45, 0);
      M(Bx(0.8, 0.4, 0.02), 0x3a3f47, 0, 0.4, 0.36);
      M(Bx(0.5, 0.04, 0.04), SILVER, 0, 0.65, 0.38);
      [[-0.25, -0.15], [0.25, -0.15], [-0.25, 0.15], [0.25, 0.15]].forEach(([x, z]) => M(Cy(0.12, 0.12, 0.02, 12), 0x2b2b2b, x, 0.91, z));
      const pot = M(Cy(0.22, 0.2, 0.36, 14), SILVER, 0.25, 1.1, -0.12); M(Cy(0.23, 0.23, 0.03, 14), 0xdfe3e8, 0, 0.19, 0, pot);
      const flame = M(Cy(0.1, 0.06, 0.04, 8), intGlowMat(0x5aa0ff, 0.2), -0.25, 0.93, 0.15);
      anim(flame, (o, t) => { o.scale.setScalar(0.9 + Math.sin(t * 13) * 0.1); });
      M(Bx(1.0, 0.25, 0.08), CREAM, 0, 1.02, -0.32);
      break;
    }
    case 'sink_counter': {
      M(Bx(1.4, 0.88, 0.7), 0x6e4a2e, 0, 0.44, 0);
      [-0.35, 0.35].forEach((x) => M(Bx(0.6, 0.7, 0.02), 0x7d5636, x, 0.42, 0.36));
      M(Bx(1.45, 0.05, 0.74), 0xeceff2, 0, 0.9, 0);
      M(Bx(0.6, 0.06, 0.42), 0x9aa3ad, -0.25, 0.9, 0.02);
      const faucet = M(Cy(0.025, 0.025, 0.35, 6), SILVER, -0.25, 1.08, -0.26); faucet.rotation.x = 0.2;
      for (let i = 0; i < 4; i++) M(Cy(0.17, 0.15, 0.025, 14), i % 2 ? 0xffffff : 0xdbe8f7, 0.38, 0.95 + i * 0.03, 0);
      M(Cy(0.06, 0.05, 0.12, 10), 0xffffff, 0.15, 0.98, -0.18);
      break;
    }
    case 'kitchen_shelf': {
      const sh = M(Bx(1.4, 0.05, 0.3), 0xf2f2f2, 0, 1.6, -0.32);
      M(Cy(0.012, 0.012, 1.4, 4), SILVER, 0, 1.4, -0.42).rotation.z = Math.PI / 2;
      [[-0.45, 0xd34b3a], [-0.25, 0xe8a23a], [-0.05, 0x5c8a3a]].forEach(([x, c]) => { M(Cy(0.05, 0.05, 0.14, 8), 0xf7f0e2, x, 1.7, -0.32); M(Cy(0.052, 0.052, 0.04, 8), c, x, 1.79, -0.32); });
      M(Cy(0.12, 0.1, 0.16, 12), SILVER, 0.4, 1.71, -0.32);
      [-0.3, 0, 0.3].forEach((x, i) => { const pan = M(Cy(0.11 - i * 0.015, 0.1 - i * 0.015, 0.06, 12), SILVER, x, 1.18, -0.38); pan.rotation.x = Math.PI / 2; });
      void sh; break;
    }
    case 'cloth_table': {
      M(Cy(0.75, 0.82, 0.75, 18), 0xfbfbf8, 0, 0.42, 0);
      M(Cy(0.78, 0.78, 0.03, 18), 0xffffff, 0, 0.8, 0);
      M(Bx(0.5, 0.04, 0.3), 0x222428, -0.15, 0.83, 0.05);
      const pop = M(Cy(0.09, 0.07, 0.18, 10), 0x4f86d9, -0.27, 0.94, 0.05); M(Sp(0.1, 8, 6), 0xfff7e0, 0, 0.11, 0, pop);
      M(Cy(0.07, 0.06, 0.16, 10), 0x3d6fc2, -0.02, 0.93, 0.05);
      M(Cy(0.04, 0.04, 0.4, 8), 0x2f5ea8, 0.35, 0.86, -0.2).rotation.z = Math.PI / 2;
      M(Bx(0.28, 0.06, 0.2), 0xf7f7f2, 0.35, 0.84, 0.25);
      break;
    }
    case 'banker_lamp': {
      M(Cy(0.14, 0.17, 0.05, 12), 0xb88a3a, 0, 0.03, 0);
      M(Cy(0.02, 0.02, 0.36, 6), 0xb88a3a, 0, 0.22, 0);
      const shade = M(new THREE.CylinderGeometry(0.06, 0.2, 0.14, 12, 1, true, 0, Math.PI), intGlowMat(0x3f8cf0, 0.25), 0, 0.44, 0); shade.rotation.set(0, Math.PI / 2, Math.PI / 2); shade.material.side = THREE.DoubleSide;
      M(Sp(0.05, 8, 6), intGlowMat(0xfff1c0, 0.5), 0, 0.4, 0.02);
      break;
    }
    case 'film_projector': {
      M(Bx(0.6, 0.45, 0.35), 0x2a2d33, 0, 0.55, 0);
      legs4(0.5, 0.25, 0.33, 0x2a2d33, 0.03);
      M(Cy(0.07, 0.09, 0.2, 10), 0x1a1c20, 0, 0.55, 0.26).rotation.x = Math.PI / 2;
      [[-0.18, 1.0], [0.2, 1.0]].forEach(([x, y]) => {
        const reel = new THREE.Group(); reel.position.set(x, y, 0); g.add(reel);
        M(Cy(0.2, 0.2, 0.04, 16), 0x3a62b0, 0, 0, 0, reel).rotation.x = Math.PI / 2;
        [0, 1, 2].forEach((k) => { const sp = M(Bx(0.04, 0.34, 0.05), 0xdfe4ec, 0, 0, 0.01, reel); sp.rotation.z = k * Math.PI / 3; });
        M(Bx(0.03, 0.35, 0.03), 0x2a2d33, 0, -0.2, -0.03, reel);
        anim(reel, (o, t) => { o.rotation.z = -t * 1.6; });
      });
      break;
    }
    case 'wire_chair': {
      M(Cy(0.26, 0.24, 0.05, 14), 0xf5f5f5, 0, 0.48, 0);
      M(Cy(0.27, 0.27, 0.04, 14), 0xb7d3f2, 0, 0.52, 0);
      for (let i = 0; i < 7; i++) { const a = -1.2 + i * 0.4; M(Cy(0.012, 0.012, 0.45, 4), 0xf5f5f5, Math.sin(a) * 0.25, 0.75, -Math.cos(a) * 0.25 + 0.02); }
      M(new THREE.TorusGeometry(0.25, 0.015, 4, 16, Math.PI * 0.8), 0xf5f5f5, 0, 0.97, 0).rotation.set(Math.PI / 2, 0, Math.PI * 1.1);
      legs4(0.36, 0.36, 0.48, 0xf5f5f5, 0.015);
      break;
    }
    case 'gingham_chair': {
      legs4(0.42, 0.42, 0.45, 0x6e4a2e, 0.03);
      M(Bx(0.5, 0.05, 0.5), 0x6e4a2e, 0, 0.46, 0);
      M(Bx(0.48, 0.07, 0.48), intTexMat({ map: intCheckTex('#3d63b0', '#ffffff') }), 0, 0.51, 0);
      [-0.2, 0.2].forEach((x) => M(Bx(0.05, 0.6, 0.05), 0x6e4a2e, x, 0.78, -0.22));
      [0.62, 0.82, 1.02].forEach((y) => M(Bx(0.42, 0.06, 0.03), 0x6e4a2e, 0, y, -0.22));
      break;
    }
    case 'velvet_sofa': {
      M(Bx(1.7, 0.3, 0.8), NAVY, 0, 0.3, 0);
      [-0.42, 0.42].forEach((x) => M(Bx(0.78, 0.14, 0.7), 0x34497d, x, 0.5, 0.04));
      M(Bx(1.7, 0.6, 0.22), NAVY, 0, 0.7, -0.32);
      [-0.8, 0.8].forEach((x) => M(Bx(0.2, 0.42, 0.8), 0x26375f, x, 0.52, 0));
      legs4(1.5, 0.6, 0.15, 0x3b2a1a, 0.03);
      break;
    }
    case 'drawer_cart': {
      const clear = makeMatUnique(0xe8eef5, { transparent: true, opacity: 0.75 });
      [0.22, 0.6, 0.98].forEach((y) => { M(Bx(0.7, 0.34, 0.55), clear, 0, y, 0); M(Bx(0.2, 0.04, 0.02), 0xffffff, 0, y + 0.08, 0.28); M(Bx(0.5, 0.22, 0.4), [0xf3c6a5, 0xb7d3f2, 0xe9e2b0][Math.round(y * 2) % 3], 0, y - 0.02, 0); });
      M(Bx(0.72, 0.03, 0.57), 0xf5f5f5, 0, 1.17, 0);
      break;
    }
    case 'desk_fan': {
      M(Cy(0.16, 0.2, 0.06, 12), 0xb88a3a, 0, 0.03, 0);
      M(Cy(0.025, 0.025, 0.45, 6), 0xb88a3a, 0, 0.27, 0);
      M(Cy(0.07, 0.07, 0.14, 10), 0xb88a3a, 0, 0.52, -0.04).rotation.x = Math.PI / 2;
      const cage = M(new THREE.TorusGeometry(0.22, 0.012, 4, 20), 0xb88a3a, 0, 0.52, 0.08);
      const blades = new THREE.Group(); blades.position.set(0, 0.52, 0.05); g.add(blades);
      for (let k = 0; k < 4; k++) { const b = M(Bx(0.08, 0.2, 0.01), 0xd8b25a, 0, 0.1, 0, blades); const piv = new THREE.Group(); piv.rotation.z = k * Math.PI / 2; piv.add(b); blades.add(piv); }
      anim(blades, (o, t) => { o.rotation.z = t * 14; });
      void cage; break;
    }
    case 'antique_globe': {
      M(Cy(0.2, 0.25, 0.05, 12), 0x6e4a2e, 0, 0.03, 0);
      M(Cy(0.03, 0.03, 0.4, 6), 0xb88a3a, 0, 0.25, 0);
      const ring = M(new THREE.TorusGeometry(0.33, 0.015, 4, 24, Math.PI * 1.4), 0xb88a3a, 0, 0.78, 0); ring.rotation.set(0, Math.PI / 2, -0.4);
      const ball = new THREE.Group(); ball.position.y = 0.78; ball.rotation.z = 0.41; g.add(ball);
      M(Sp(0.3, 14, 10), 0xc9a66b, 0, 0, 0, ball);
      [[0.6, 0.3], [2.4, -0.2], [4.1, 0.5], [5.2, -0.4]].forEach(([a, h]) => { const c = M(Sp(0.1, 6, 5), 0x5f7f4a, Math.cos(a) * 0.26, h * 0.4, Math.sin(a) * 0.26, ball); c.scale.set(1.2, 0.8, 0.5); c.lookAt(0, 0, 0); });
      anim(ball, (o, t) => { o.rotation.y = t * 0.3; });
      break;
    }
    case 'wardrobe': {
      M(Bx(1.2, 2.1, 0.6), 0x5c3a22, 0, 1.05, 0);
      [-0.29, 0.29].forEach((x) => { M(Bx(0.55, 1.6, 0.03), 0x6e4a2e, x, 1.15, 0.31); M(Bx(0.36, 1.1, 0.02), 0x7d5636, x, 1.2, 0.33); M(Sp(0.035, 6, 4), 0xd8b25a, x > 0 ? x - 0.22 : x + 0.22, 1.1, 0.35); });
      M(Bx(1.3, 0.12, 0.66), 0x4a2e1a, 0, 2.12, 0);
      M(Bx(1.1, 0.3, 0.03), 0x6e4a2e, 0, 0.22, 0.31);
      break;
    }
    case 'retro_vacuum': {
      const body = M(Sp(0.24, 12, 10), SKY, 0, 0.26, 0); body.scale.set(1, 0.85, 1.25);
      [-0.2, 0.2].forEach((x) => M(Cy(0.07, 0.07, 0.04, 10), 0x3a3f47, x, 0.07, 0.1).rotation.z = Math.PI / 2);
      const hose = M(new THREE.TorusGeometry(0.25, 0.03, 6, 14, Math.PI), 0x3a3f47, 0, 0.45, 0.22); hose.rotation.y = Math.PI / 2;
      M(Cy(0.02, 0.02, 0.9, 6), SILVER, 0, 0.7, 0.5).rotation.x = -0.3;
      break;
    }
    case 'wall_clock': {
      const face = new THREE.Group(); face.position.set(0, 1.9, -0.42); g.add(face);
      M(Cy(0.34, 0.34, 0.06, 24), 0xf8f8f8, 0, 0, 0, face).rotation.x = Math.PI / 2;
      M(new THREE.TorusGeometry(0.34, 0.03, 6, 24), 0x2c3e6b, 0, 0, 0.02, face);
      for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; M(Bx(0.02, i % 3 ? 0.04 : 0.08, 0.01), 0x2c3e6b, Math.sin(a) * 0.27, Math.cos(a) * 0.27, 0.035, face).rotation.z = -a; }
      const hh = new THREE.Group(); hh.position.z = 0.04; face.add(hh); M(Bx(0.03, 0.16, 0.01), 0x222222, 0, 0.07, 0, hh);
      const mh = new THREE.Group(); mh.position.z = 0.05; face.add(mh); M(Bx(0.02, 0.24, 0.01), 0x222222, 0, 0.11, 0, mh);
      anim(face, () => { const tod = state.timeIndex === 0 ? 0.42 : state.timeIndex === 1 ? 0.75 : 0.9; const mm = (performance.now() / 60000) % 1; hh.rotation.z = -tod * Math.PI * 4; mh.rotation.z = -mm * Math.PI * 2; });
      break;
    }
    case 'blue_vase': {
      const pts = [[0, 0], [0.18, 0.02], [0.26, 0.2], [0.27, 0.42], [0.18, 0.62], [0.1, 0.7], [0.12, 0.76], [0, 0.76]].map(([x, y]) => new THREE.Vector2(x, y));
      M(new THREE.LatheGeometry(pts, 14), intTexMat({ map: intVaseTex() }), 0, 0, 0);
      break;
    }
    case 'floor_books': {
      [[0x2c3e6b, 0.6], [0x7a5634, 0.55], [0x3c7a5a, 0.62], [0xc94f4f, 0.5], [0xe8dcc0, 0.58]].forEach(([c, w], i) => { const b = M(Bx(w, 0.09, 0.4), c, (i % 2) * 0.04, 0.05 + i * 0.09, 0); b.rotation.y = (i % 3 - 1) * 0.12; M(Bx(w - 0.04, 0.07, 0.36), 0xfdf8ea, 0.02, 0, 0, b); });
      break;
    }
    case 'kids_bed': {
      M(Bx(1.1, 0.35, 2.0), 0xe8e4f0, 0, 0.3, 0);
      M(Bx(1.05, 0.14, 1.95), intTexMat({ map: intPatchTex() }), 0, 0.53, 0.02);
      M(Bx(0.7, 0.14, 0.38), 0xf6f3ea, 0, 0.66, -0.72);
      [-1, 1].forEach((s) => {
        M(Bx(1.15, 0.08, 0.06), 0xdedbe8, 0, 1.05 + (s < 0 ? 0.15 : -0.1), s * 1.0);
        for (let k = 0; k < 7; k++) M(Cy(0.02, 0.02, s < 0 ? 0.7 : 0.45, 5), 0xdedbe8, -0.5 + k * 0.166, s < 0 ? 0.78 : 0.68, s * 1.0);
        [-0.55, 0.55].forEach((x) => M(Cy(0.04, 0.04, s < 0 ? 1.25 : 1.0, 6), 0xdedbe8, x, s < 0 ? 0.62 : 0.5, s * 1.0));
      });
      M(Bx(0.08, 0.22, 1.9), 0xdedbe8, 0.55, 0.7, 0);
      break;
    }
    case 'teepee': {
      const tent = M(new THREE.ConeGeometry(0.85, 1.9, 6, 1, true), intTexMat({ map: intStripeTex('#8fb8e6', '#f6f3ea'), side: THREE.DoubleSide }), 0, 0.95, 0);
      tent.rotation.y = Math.PI / 6;
      [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2 + 0.4; const p = M(Cy(0.02, 0.02, 2.3, 4), 0xc9a26b, Math.sin(a) * 0.12, 1.15, Math.cos(a) * 0.12); p.rotation.set(Math.cos(a) * 0.36, 0, -Math.sin(a) * 0.36); });
      M(Bx(0.7, 1.1, 0.02), 0x3a4a6a, 0, 0.55, 0.62).rotation.x = -0.32;
      [[-0.2, 0xf6f3ea], [0.22, 0x9cc7ee]].forEach(([x, c]) => M(Bx(0.42, 0.14, 0.42), c, x, 0.07, 0.75));
      break;
    }
    case 'rocking_horse': {
      const rock = new THREE.Group(); g.add(rock);
      [-0.18, 0.18].forEach((x) => { const r = M(new THREE.TorusGeometry(0.8, 0.03, 4, 18, 1.4), 0xd8d2c6, x, 0.85, 0, rock); r.rotation.set(0, Math.PI / 2, Math.PI * 1.5 - 0.7); });
      const body = M(Bx(0.26, 0.28, 0.75), 0xf1ede4, 0, 0.6, 0, rock);
      M(Bx(0.18, 0.4, 0.2), 0xf1ede4, 0, 0.85, 0.32, rock).rotation.x = -0.3;
      M(Bx(0.18, 0.18, 0.3), 0xf1ede4, 0, 1.0, 0.45, rock);
      M(Bx(0.06, 0.25, 0.25), 0x9cc7ee, 0, 1.0, 0.25, rock);
      M(Bx(0.28, 0.06, 0.3), 0x6f8fc9, 0, 0.77, 0, rock);
      [[-0.1, 0.28], [0.1, 0.28], [-0.1, -0.28], [0.1, -0.28]].forEach(([x, z]) => M(Bx(0.06, 0.3, 0.06), 0xf1ede4, x, 0.38, z, rock));
      void body;
      anim(rock, (o, t) => { o.rotation.x = Math.sin(t * 1.6) * 0.12; });
      break;
    }
    case 'teddy_bear': {
      const fur = intTexMat({ map: intCheckTex('#b9c3cf', '#d8dee6') });
      const body = M(Sp(0.34, 12, 10), fur, 0, 0.36, 0); body.scale.set(1, 1.05, 0.9);
      M(Sp(0.27, 12, 10), fur, 0, 0.86, 0.04);
      [-0.19, 0.19].forEach((x) => { M(Sp(0.09, 8, 6), fur, x, 1.08, 0); M(Sp(0.13, 8, 6), fur, x * 1.4, 0.45, 0.18); M(Sp(0.14, 8, 6), fur, x * 1.1, 0.12, 0.3); });
      M(Sp(0.1, 8, 6), 0xeeeae2, 0, 0.82, 0.27);
      [-0.09, 0.09].forEach((x) => M(Sp(0.025, 5, 4), 0x222222, x, 0.92, 0.27));
      M(Sp(0.03, 5, 4), 0x222222, 0, 0.85, 0.36);
      break;
    }
    case 'bunny_figure': {
      const glaze = makeMat(0x7fa6d8);
      M(Sp(0.2, 10, 8), glaze, 0, 0.2, 0).scale.set(0.9, 1, 1.15);
      M(Sp(0.14, 10, 8), glaze, 0, 0.42, 0.14);
      [-0.05, 0.05].forEach((x) => { const e = M(Sp(0.05, 6, 5), glaze, x, 0.62, 0.1); e.scale.set(0.6, 2.4, 0.6); e.rotation.z = x * 2; });
      M(Sp(0.06, 6, 5), 0xffffff, 0, 0.18, -0.24);
      break;
    }
    case 'patch_chair': {
      const patch = intTexMat({ map: intPatchTex() });
      M(Bx(0.75, 0.3, 0.7), patch, 0, 0.32, 0);
      M(Bx(0.7, 0.12, 0.62), patch, 0, 0.52, 0.03);
      M(Bx(0.75, 0.8, 0.2), patch, 0, 0.85, -0.3);
      [-0.36, 0.36].forEach((x) => { M(Bx(0.12, 0.3, 0.6), patch, x, 0.6, 0); M(Bx(0.12, 0.4, 0.25), patch, x, 1.0, -0.22); });
      legs4(0.6, 0.55, 0.17, 0x6e4a2e, 0.03);
      break;
    }
    case 'string_lights': {
      const n = 9;
      for (let i = 0; i < n; i++) {
        const x = -1.0 + i * 0.25, y = 1.95 - Math.sin((i / (n - 1)) * Math.PI) * 0.25;
        M(Cy(0.006, 0.006, 0.25, 3), 0x444444, x + 0.12, y - 0.02, -0.42).rotation.z = Math.PI / 2 + (i < n / 2 ? 0.4 : -0.4);
        M(Sp(0.05, 6, 5), intGlowMat(0xffe9a8, 0.35), x, y - 0.07, -0.4);
      }
      break;
    }
    case 'star_garland': {
      const star = intStarShape();
      for (let i = 0; i < 7; i++) {
        const x = -0.9 + i * 0.3, y = 1.95 - Math.sin((i / 6) * Math.PI) * 0.2;
        const s = M(new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false }), 0xffffff, x, y - 0.14, -0.42);
        s.scale.setScalar(0.11);
        M(Cy(0.004, 0.004, 0.3, 3), 0xc9c4b8, x + 0.15, y, -0.43).rotation.z = Math.PI / 2;
      }
      break;
    }
    case 'moon_lamp': {
      M(Cy(0.18, 0.22, 0.08, 14), 0x6e4a2e, 0, 0.04, 0);
      M(Cy(0.02, 0.02, 0.5, 6), 0x6e4a2e, 0, 0.3, 0);
      const moon = M(new THREE.IcosahedronGeometry(0.4, 2), intGlowMat(0xf3ecd8, 0.35), 0, 0.95, 0);
      for (let i = 0; i < 5; i++) { const c = M(Sp(0.06 + (i % 2) * 0.03, 6, 5), makeMatUnique(0xdcd3bd), 0, 0, 0, moon); const a = i * 1.3, b = i * 0.7; c.position.set(Math.cos(a) * Math.cos(b) * 0.38, Math.sin(b) * 0.38, Math.sin(a) * Math.cos(b) * 0.38); c.scale.set(1, 1, 0.4); c.lookAt(0, 0, 0); }
      anim(moon, (o, t) => { o.rotation.y = t * 0.1; });
      break;
    }
    case 'cloud_lamp': {
      M(Cy(0.1, 0.12, 0.05, 10), 0xffffff, 0, 0.03, 0);
      M(Cy(0.015, 0.015, 0.6, 6), 0xdedbe8, 0, 0.33, 0);
      const cm = intGlowMat(0xf6f8ff, 0.3);
      [[0, 0.75, 0, 0.2], [-0.2, 0.7, 0, 0.15], [0.2, 0.7, 0, 0.16], [-0.1, 0.84, 0, 0.14], [0.1, 0.84, 0, 0.14]].forEach(([x, y, z, r]) => M(Sp(r, 10, 8), cm, x, y, z));
      break;
    }
    case 'crate_table': {
      M(Bx(0.6, 0.55, 0.5), 0xd8c29a, 0, 0.28, 0);
      [0.12, 0.3, 0.46].forEach((y) => M(Bx(0.62, 0.03, 0.52), 0xc4ab7e, 0, y, 0));
      M(Bx(0.3, 0.06, 0.22), 0x8fb8e6, -0.1, 0.59, 0);
      M(Cy(0.05, 0.05, 0.1, 10), 0xfff6e6, 0.15, 0.61, 0.05);
      const fl = M(new THREE.ConeGeometry(0.025, 0.07, 6), intGlowMat(0xffc46b, 0.9), 0.15, 0.7, 0.05);
      anim(fl, (o, t) => { o.scale.set(1, 0.85 + Math.sin(t * 17) * 0.15, 1); });
      break;
    }
    case 'wood_stool': {
      M(Cy(0.2, 0.2, 0.06, 14), 0xb98a55, 0, 0.45, 0);
      [0, 1, 2].forEach((k) => { const a = k * 2.1; const l = M(Cy(0.025, 0.03, 0.45, 5), 0xa77a48, Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13); l.rotation.set(Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15); });
      M(Cy(0.06, 0.05, 0.14, 10), 0x7fa6d8, 0.03, 0.55, 0);
      [[0.01, 0xff7a8a], [0.05, 0x5fa0ff]].forEach(([x, c]) => M(Cy(0.01, 0.01, 0.22, 4), c, x, 0.66, 0).rotation.z = (x - 0.03) * 8);
      break;
    }
    case 'alarm_clock': {
      M(Cy(0.13, 0.13, 0.08, 16), 0x7fa6d8, 0, 0.18, 0).rotation.x = Math.PI / 2;
      M(Cy(0.105, 0.105, 0.01, 16), 0xffffff, 0, 0.18, 0.045).rotation.x = Math.PI / 2;
      [-0.08, 0.08].forEach((x) => { M(new THREE.SphereGeometry(0.05, 8, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xe8c060, x, 0.3, 0); M(Cy(0.012, 0.012, 0.08, 4), 0x555555, x * 1.2, 0.04, 0); });
      M(Bx(0.012, 0.07, 0.01), 0x222222, 0, 0.2, 0.052); M(Bx(0.05, 0.012, 0.01), 0x222222, 0.02, 0.18, 0.052);
      break;
    }
    case 'star_cushion': {
      const s = M(new THREE.ExtrudeGeometry(intStarShape(), { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 2 }), 0xfff3b0, 0, 0.12, 0);
      s.rotation.x = -Math.PI / 2; s.scale.setScalar(0.42);
      break;
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
// ---------------------------------------------------------------- 무늬 텍스처 (작게, 한 번만 만듦)
const INT_TEX = {};
function intCanvas(key, w, h, draw) {
  if (INT_TEX[key]) return INT_TEX[key];
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return (INT_TEX[key] = t);
}
function intCheckTex(a, b) { return intCanvas('chk' + a + b, 16, 16, (x, w) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * 4, j * 4, 4, 4); } x.globalAlpha = 0.35; x.fillStyle = a; for (let i = 0; i < 4; i++) { x.fillRect(i * 4, 0, 4, w); } }); }
function intStripeTex(a, b) { return intCanvas('str' + a + b, 32, 8, (x) => { for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(i * 4, 0, 4, 8); } }); }
function intPatchTex() {
  return intCanvas('patch', 32, 32, (x) => {
    const cols = ['#8fb8e6', '#f6f3ea', '#6f8fc9', '#f2d48a', '#b7d3f2', '#f3c6a5'];
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      x.fillStyle = cols[(i * 3 + j * 5) % cols.length]; x.fillRect(i * 8, j * 8, 8, 8);
      if ((i + j) % 3 === 0) { x.fillStyle = '#ffffff'; x.fillRect(i * 8 + 2, j * 8 + 2, 2, 2); x.fillRect(i * 8 + 5, j * 8 + 5, 2, 2); }
      x.fillStyle = 'rgba(60,70,110,0.35)'; x.fillRect(i * 8, j * 8, 8, 1); x.fillRect(i * 8, j * 8, 1, 8);
    }
  });
}
function intVaseTex() {
  return intCanvas('vase', 64, 32, (x) => {
    x.fillStyle = '#f7f6f2'; x.fillRect(0, 0, 64, 32);
    x.fillStyle = '#2f55a4';
    x.fillRect(0, 2, 64, 2); x.fillRect(0, 27, 64, 2);
    for (let i = 0; i < 4; i++) { const cx = 8 + i * 16; x.beginPath(); x.arc(cx, 15, 5, 0, Math.PI * 2); x.fill(); x.fillStyle = '#f7f6f2'; x.beginPath(); x.arc(cx, 15, 2, 0, Math.PI * 2); x.fill(); x.fillStyle = '#2f55a4'; x.fillRect(cx + 5, 14, 6, 1); x.fillRect(cx - 11, 17, 6, 1); }
  });
}
function intStarShape() {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.45 : 1; const px = Math.cos(a) * r, py = -Math.sin(a) * r; if (i) s.lineTo(px, py); else s.moveTo(px, py); }
  s.closePath();
  return s;
}
// ---------------------------------------------------------------- 매 프레임: 움직이는 소품 · 불빛
function intAttached(o) { while (o) { if (o === scene) return true; o = o.parent; } return false; }
function tickInteriorDeco(dt, elapsed) {
  INTD.prune += dt;
  if (INTD.prune > 3) { INTD.prune = 0; INTD.anim = INTD.anim.filter((a) => intAttached(a.obj)); }
  INTD.anim.forEach((a) => { if (a.obj.visible !== false) a.fn(a.obj, elapsed); });
  const night = state.timeIndex === 2 ? 1 : state.timeIndex === 1 ? 0.6 : 0.25;
  if (INTD.glow.length > 400) INTD.glow = INTD.glow.slice(-200);
  INTD.glow.forEach((G) => { G.m.emissiveIntensity = G.base + night * 0.7; });
}
