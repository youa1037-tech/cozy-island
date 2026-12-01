// ============================================================================
// [☕ 레트로 커피숍 세트] 14종 + 벽지 2 · 바닥 2
//
//  원목 카페 카운터(주전자·찻잔) · 바 스툴(앉기) · 사이펀 커피 바(불꽃·보글보글) · 핸드밀 그라인더(손잡이 돎)
//  주크박스(불빛이 물결) · 스테인드글라스 스탠드 · 초록 벨벳 부스 소파(둘이 앉기) · 카페 테이블(오므라이스·커피)
//  빨간 쿠션 카페 의자(앉기) · 빨간 다이얼 전화기 · 케이크 쇼케이스 · 메뉴 코르크 보드(벽) · 컵 선반(벽) · 원두 자루
//  + 카페 입간판(칠판)
//  - 불빛 소품은 저녁·밤에 더 밝아짐 (interior-deco.js의 INTD 그대로 사용)
//  - 벽에 거는 소품(코르크 보드·컵 선반)은 놓은 칸의 뒤쪽에 걸림 → 벽 앞에 놓아 주세요
// ============================================================================
const CAFE_CATALOG = {
  cafe_counter: { name: '원목 카페 카운터', icon: '☕', price: 1600, desc: '주전자와 찻잔이 놓인 길쭉한 원목 카운터' },
  bar_stool: { name: '바 스툴', icon: '🪑', price: 450, desc: '은빛 기둥에 가죽 의자 · 앉을 수 있어요' },
  siphon_bar: { name: '사이펀 커피 바', icon: '⚗️', price: 1200, desc: '유리 사이펀이 보글보글 · 아래에서 작은 불이 일렁여요' },
  coffee_grinder: { name: '핸드밀 그라인더', icon: '🫘', price: 500, desc: '손잡이가 천천히 도는 원목 커피 그라인더' },
  jukebox: { name: '주크박스', icon: '🎶', price: 2400, desc: '불빛이 물결치는 아치형 주크박스' },
  tiffany_lamp: { name: '스테인드글라스 스탠드', icon: '🏮', price: 900, desc: '알록달록 유리 갓의 스탠드 조명 · 밤에 은은하게' },
  booth_sofa: { name: '초록 벨벳 부스 소파', icon: '🛋️', price: 1500, desc: '등받이 높은 카페 부스 소파 · 둘이 앉아요' },
  cafe_table: { name: '카페 테이블', icon: '🍳', price: 800, desc: '오므라이스와 커피가 놓인 원목 테이블' },
  cafe_chair: { name: '빨간 쿠션 카페 의자', icon: '🪑', price: 420, desc: '등받이 높은 원목 의자 · 앉을 수 있어요' },
  rotary_phone: { name: '빨간 다이얼 전화기', icon: '☎️', price: 650, desc: '작은 원목 받침 위의 빨간 다이얼 전화기' },
  cake_case: { name: '케이크 쇼케이스', icon: '🍰', price: 1400, desc: '조각 장식 받침 위 유리장 · 딸기 케이크가 쏙' },
  cork_menu: { name: '메뉴 코르크 보드', icon: '📌', price: 380, desc: '메모가 꽂힌 코르크 보드 · 벽 앞에 놓아요' },
  cup_shelf: { name: '컵 선반', icon: '🫖', price: 520, desc: '찻잔과 병이 놓인 2단 벽선반 · 벽 앞에 놓아요' },
  bean_sacks: { name: '원두 자루', icon: '🌰', price: 480, desc: '차곡차곡 쌓인 커피 원두 자루' },
  cafe_aboard: { name: '카페 입간판', icon: '🪧', price: 350, desc: '오늘의 커피를 적은 칠판 입간판' },
};
Object.keys(CAFE_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, CAFE_CATALOG[id]); });
Object.assign(SEAT_TYPES, {
  bar_stool: { seats: [0], y: 0.78 },
  cafe_chair: { seats: [0], y: 0.5 },
  booth_sofa: { seats: [-0.42, 0.42], y: 0.48, lz: 0.05 },
});
Object.assign(FURN_FOOT, {
  cafe_counter: [1.0, 0.38], bar_stool: [0.22, 0.22], siphon_bar: [0.32, 0.32], coffee_grinder: [0.2, 0.2], jukebox: [0.42, 0.28],
  tiffany_lamp: [0.2, 0.2], booth_sofa: [0.88, 0.36], cafe_table: [0.6, 0.38], cafe_chair: [0.24, 0.24], rotary_phone: [0.22, 0.2],
  cake_case: [0.56, 0.32], bean_sacks: [0.42, 0.32], cafe_aboard: [0.3, 0.25],
});
['cork_menu', 'cup_shelf'].forEach((t) => FURN_PASS.add(t)); // 벽에 거는 것: 지나갈 수 있음
FURNITURE_SETS.push({ id: 'retro_cafe', icon: '☕', name: '레트로 커피숍 세트', items: Object.keys(CAFE_CATALOG), b: 3500 });
WALL_STYLES.push(
  { id: 'caferose', name: '장미 무늬 크림 벽지', color: 0xf1e3cf, pattern: 'floral', accent: '#c46f74' },
  { id: 'cafediamond', name: '분홍 마름모 벽지', color: 0xf7e6e6, pattern: 'floral', accent: '#d9808f' },
);
FLOOR_STYLES.push(
  { id: 'walnut', name: '진한 원목 마루', color: 0x7a4a2a, pattern: 'plank', accent: '#5e3820' },
  { id: 'cafetile', name: '흑백 타일', color: 0xefeae0, pattern: 'check', accent: '#3a3a3a' },
);

// ---------------------------------------------------------------- 모양
function cafeBuildMesh(type) {
  if (!CAFE_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 12);
  const Sp = (r, a, b) => new THREE.SphereGeometry(r, a || 12, b || 8);
  const anim = (obj, fn) => { INTD.anim.push({ obj, fn }); };
  const glass = intMat(0xd8f0f4, { transparent: true, opacity: 0.45 });
  const WOOD = 0x9a5f32, WOOD_D = 0x6b3d1f, WOOD_L = 0xb97a44, CHROME = 0xd3d8de, CREAM = 0xf6efe2, LEATHER = 0x6e4630;
  const cup = (x, y, z, c) => { M(Cy(0.055, 0.045, 0.09, 10), c || 0xffffff, x, y + 0.045, z); M(Cy(0.08, 0.08, 0.012, 12), c || 0xffffff, x, y + 0.006, z); };
  switch (type) {
    case 'cafe_counter': {
      M(Bx(2.0, 0.9, 0.66), WOOD, 0, 0.45, 0);
      for (let i = -3; i <= 3; i++) M(Bx(0.05, 0.78, 0.02), WOOD_D, i * 0.28, 0.46, 0.34); // 앞판 세로 줄
      M(Bx(2.0, 0.08, 0.02), WOOD_D, 0, 0.08, 0.34);
      M(Bx(2.12, 0.08, 0.8), WOOD_L, 0, 0.94, 0.02);
      // 은빛 주전자 · 찻잔 · 설탕 단지
      const k = M(Sp(0.14), CHROME, -0.6, 1.08, -0.05); k.scale.set(1, 0.8, 1);
      M(Cy(0.02, 0.03, 0.18, 6), CHROME, -0.45, 1.12, -0.05).rotation.z = -0.9;
      M(new THREE.TorusGeometry(0.08, 0.015, 6, 12, Math.PI), 0x3a2a20, -0.6, 1.2, -0.05);
      cup(-0.2, 0.98, 0.05); cup(0.05, 0.98, 0.1, 0xf4d9c6);
      M(Cy(0.07, 0.07, 0.12, 10), CHROME, 0.45, 1.04, -0.08); M(Sp(0.03), CHROME, 0.45, 1.12, -0.08);
      break;
    }
    case 'bar_stool': {
      M(Cy(0.22, 0.25, 0.05, 16), CHROME, 0, 0.025, 0);
      M(Cy(0.045, 0.045, 0.7, 8), CHROME, 0, 0.38, 0);
      M(new THREE.TorusGeometry(0.17, 0.015, 6, 16), CHROME, 0, 0.32, 0).rotation.x = Math.PI / 2;
      const s = M(Sp(0.25, 14, 8), LEATHER, 0, 0.76, 0); s.scale.set(1, 0.32, 1);
      const b = M(Sp(0.22, 12, 8), LEATHER, 0, 1.0, -0.2); b.scale.set(0.9, 0.75, 0.25);
      M(Cy(0.02, 0.02, 0.24, 6), CHROME, 0, 0.86, -0.18);
      break;
    }
    case 'siphon_bar': {
      M(Bx(0.62, 0.06, 0.62), WOOD_L, 0, 0.72, 0);
      [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]].forEach(([x, z]) => M(Cy(0.03, 0.03, 0.7, 6), WOOD_D, x, 0.35, z));
      M(Bx(0.56, 0.03, 0.56), WOOD_D, 0, 0.22, 0);
      // 사이펀: 받침 · 아래 유리구(커피) · 위 깔때기 · 불꽃
      M(Bx(0.3, 0.03, 0.2), WOOD_D, 0, 0.765, 0);
      M(Cy(0.015, 0.015, 0.62, 6), CHROME, -0.12, 1.06, 0);
      M(Sp(0.11), glass, 0, 0.95, 0);
      const coffee = M(Sp(0.095), 0x4a2a16, 0, 0.93, 0); coffee.scale.set(1, 0.7, 1);
      M(Cy(0.09, 0.03, 0.22, 12), glass, 0, 1.17, 0);
      M(Cy(0.012, 0.012, 0.16, 6), glass, 0, 1.03, 0);
      const flame = M(Cy(0.035, 0.015, 0.06, 8), intGlowMat(0x6aa8ff, 0.5), 0, 0.81, 0);
      anim(flame, (o, t) => { o.scale.set(1, 0.8 + Math.sin(t * 14) * 0.25, 1); });
      const bub = M(Sp(0.02, 6, 4), intMat(0xffffff, { transparent: true, opacity: 0.7 }), 0, 1.0, 0);
      anim(bub, (o, t) => { const k = (t * 0.9) % 1; o.position.set(Math.sin(t * 3) * 0.03, 0.9 + k * 0.32, 0); o.scale.setScalar(0.6 + k * 0.6); });
      cup(0.18, 0.75, 0.14);
      break;
    }
    case 'coffee_grinder': {
      M(Bx(0.3, 0.3, 0.3), WOOD, 0, 0.15, 0);
      M(Bx(0.22, 0.09, 0.02), WOOD_D, 0, 0.1, 0.16); M(Sp(0.025), 0xd9b25a, 0, 0.1, 0.18);
      M(Cy(0.13, 0.08, 0.12, 14), 0xb08a52, 0, 0.36, 0);
      M(Cy(0.03, 0.03, 0.08, 8), 0x8a6a3a, 0, 0.45, 0);
      const crank = new THREE.Group(); crank.position.set(0, 0.5, 0); g.add(crank);
      M(Bx(0.22, 0.02, 0.03), 0x7a5a32, 0.1, 0, 0, crank);
      M(Sp(0.035), WOOD_D, 0.21, 0.04, 0, crank);
      anim(crank, (o, t) => { o.rotation.y = t * 0.8; });
      break;
    }
    case 'jukebox': {
      M(Bx(0.82, 1.15, 0.5), 0x7a3d1e, 0, 0.575, 0);
      const arch = M(Cy(0.41, 0.41, 0.5, 18, 1, false, Math.PI / 2, Math.PI), 0x7a3d1e, 0, 1.15, 0); arch.rotation.x = Math.PI / 2; // 위쪽 반원 아치
      // 불빛 관: 바깥 아치 + 양옆 기둥
      const glowA = intGlowMat(0xffc94a, 0.55), glowB = intGlowMat(0xff7a3a, 0.5);
      const tube = M(new THREE.TorusGeometry(0.39, 0.045, 8, 20, Math.PI), glowA, 0, 1.15, 0.26);
      [-0.39, 0.39].forEach((x) => M(Cy(0.045, 0.045, 1.0, 8), glowB, x, 0.62, 0.26));
      M(new THREE.TorusGeometry(0.28, 0.03, 6, 16, Math.PI), glowB, 0, 1.15, 0.27);
      // 레코드 창 · 버튼 · 스피커 망
      M(Bx(0.5, 0.22, 0.02), 0xbfe6f2, 0, 1.12, 0.26);
      [0xff6b6b, 0x6bb7ff, 0xffe06b, 0x8be08b].forEach((c, i) => M(Bx(0.08, 0.05, 0.03), c, -0.15 + i * 0.1, 0.94, 0.27));
      M(Bx(0.56, 0.5, 0.02), 0x3a2416, 0, 0.5, 0.26);
      for (let i = 0; i < 5; i++) M(Bx(0.52, 0.02, 0.02), 0xd9b25a, 0, 0.3 + i * 0.1, 0.275);
      for (let i = 0; i < 4; i++) M(Bx(0.02, 0.46, 0.02), 0xd9b25a, -0.18 + i * 0.12, 0.5, 0.275);
      anim(tube, (o, t) => { glowA.emissiveIntensity = 0.55 + Math.sin(t * 2.4) * 0.25; glowB.emissiveIntensity = 0.5 + Math.sin(t * 2.4 + 1.6) * 0.25; });
      break;
    }
    case 'tiffany_lamp': {
      M(Cy(0.18, 0.22, 0.05, 14), 0x3a2a20, 0, 0.025, 0);
      M(Cy(0.025, 0.025, 1.4, 8), 0x3a2a20, 0, 0.72, 0);
      const tex = intCanvas('tiffany', 64, 32, (x, w, h) => {
        const cols = ['#e8505b', '#f2b134', '#4fb08c', '#4f86d9', '#f08bb5', '#f6e7b4'];
        for (let i = 0; i < 16; i++) for (let j = 0; j < 4; j++) { x.fillStyle = cols[(i + j * 3) % cols.length]; x.fillRect(i * 4, j * 8, 4, 8); }
        x.fillStyle = '#2a1e16'; for (let i = 0; i <= 16; i++) x.fillRect(i * 4, 0, 1, h); for (let j = 0; j <= 4; j++) x.fillRect(0, j * 8, w, 1);
      });
      const shade = M(new THREE.SphereGeometry(0.36, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), applyCurveShader(new THREE.MeshLambertMaterial({ map: tex, emissive: 0x6a4a20, side: THREE.DoubleSide })), 0, 1.38, 0);
      shade.scale.set(1, 0.75, 1);
      M(new THREE.TorusGeometry(0.36, 0.02, 6, 20), 0x2a1e16, 0, 1.38, 0).rotation.x = Math.PI / 2;
      M(Sp(0.08), intGlowMat(0xffe2a0, 0.6), 0, 1.36, 0);
      break;
    }
    case 'booth_sofa': {
      const V = 0x4f6b3a, VD = 0x3f5730;
      M(Bx(1.76, 0.22, 0.64), WOOD_D, 0, 0.11, 0.02);
      M(Bx(1.72, 0.18, 0.6), V, 0, 0.31, 0.05);
      M(Bx(1.72, 0.84, 0.18), V, 0, 0.72, -0.27);
      [-0.43, 0.43].forEach((x) => M(Bx(0.8, 0.7, 0.04), VD, x, 0.74, -0.17)); // 등받이 쿠션 두 칸
      M(Bx(1.8, 0.07, 0.24), WOOD_L, 0, 1.17, -0.27);
      [-0.9, 0.9].forEach((x) => M(Bx(0.06, 1.1, 0.66), WOOD_D, x, 0.55, -0.01));
      break;
    }
    case 'cafe_table': {
      M(Bx(1.22, 0.06, 0.76), WOOD_L, 0, 0.74, 0);
      [[-0.52, -0.3], [0.52, -0.3], [-0.52, 0.3], [0.52, 0.3]].forEach(([x, z]) => M(Cy(0.04, 0.035, 0.72, 6), WOOD_D, x, 0.36, z));
      // 오므라이스 접시 · 커피 두 잔 · 냅킨 꽂이
      M(Cy(0.2, 0.18, 0.03, 18), 0xffffff, -0.15, 0.785, 0.05);
      const om = M(Sp(0.14, 14, 8), 0xffd24a, -0.15, 0.82, 0.05); om.scale.set(1.25, 0.45, 0.8);
      M(Bx(0.12, 0.012, 0.02), 0xd8342c, -0.15, 0.885, 0.05).rotation.y = 0.4;
      M(Bx(0.1, 0.012, 0.02), 0xd8342c, -0.13, 0.885, 0.07).rotation.y = -0.6;
      cup(0.32, 0.77, -0.15); cup(0.36, 0.77, 0.18, 0xf4d9c6);
      M(Bx(0.12, 0.12, 0.05), CHROME, 0.05, 0.83, -0.25); M(Bx(0.1, 0.1, 0.03), 0xffffff, 0.05, 0.84, -0.25);
      break;
    }
    case 'cafe_chair': {
      const D = 0x3b2618;
      [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([x, z]) => M(Cy(0.025, 0.025, 0.46, 6), D, x, 0.23, z));
      M(Bx(0.46, 0.05, 0.46), D, 0, 0.47, 0);
      M(Bx(0.42, 0.06, 0.42), 0xc0392b, 0, 0.52, 0.01);
      [-0.2, 0.2].forEach((x) => M(Bx(0.04, 0.86, 0.04), D, x, 0.9, -0.21));
      [0.72, 0.92, 1.12, 1.3].forEach((y) => M(Bx(0.4, 0.05, 0.03), D, 0, y, -0.21));
      M(Bx(0.36, 0.3, 0.03), 0xc0392b, 0, 0.98, -0.19);
      break;
    }
    case 'rotary_phone': {
      M(Bx(0.42, 0.62, 0.36), WOOD_D, 0, 0.31, 0);
      M(Bx(0.36, 0.02, 0.3), WOOD_L, 0, 0.62, 0);
      const RED = 0xd8342c;
      const body = M(Bx(0.3, 0.14, 0.24), RED, 0, 0.7, 0); body.rotation.x = -0.15;
      M(Cy(0.08, 0.08, 0.02, 14), CREAM, 0, 0.78, 0.04).rotation.x = Math.PI / 2 - 0.5;
      M(Cy(0.02, 0.02, 0.022, 8), RED, 0, 0.79, 0.05).rotation.x = Math.PI / 2 - 0.5;
      const hs = new THREE.Group(); hs.position.set(0, 0.82, -0.05); g.add(hs);
      M(Cy(0.03, 0.03, 0.3, 8), RED, 0, 0, 0, hs).rotation.z = Math.PI / 2;
      [-0.15, 0.15].forEach((x) => { const e = M(Sp(0.055), RED, x, -0.02, 0, hs); e.scale.set(0.8, 0.6, 1); });
      break;
    }
    case 'cake_case': {
      M(Bx(1.12, 0.72, 0.62), WOOD, 0, 0.36, 0);
      [-0.36, 0, 0.36].forEach((x) => { M(Bx(0.3, 0.46, 0.02), WOOD_D, x, 0.38, 0.32); M(Sp(0.05, 8, 6), WOOD_L, x, 0.62, 0.33).scale.set(1.6, 0.6, 0.3); });
      M(Bx(1.16, 0.05, 0.66), WOOD_L, 0, 0.745, 0);
      M(Bx(1.08, 0.46, 0.58), glass, 0, 1.0, 0);
      M(Bx(1.1, 0.03, 0.6), WOOD_L, 0, 1.24, 0);
      [[-0.32, 0xfbd7df], [0, 0xfff3d9], [0.32, 0x8a5a3a]].forEach(([x, c]) => {
        M(Cy(0.13, 0.13, 0.14, 16), c, x, 0.84, -0.02);
        M(Cy(0.135, 0.135, 0.03, 16), 0xffffff, x, 0.92, -0.02);
        M(Sp(0.035, 8, 6), 0xe23a48, x, 0.96, -0.02);
      });
      break;
    }
    case 'cork_menu': {
      const W = new THREE.Group(); W.position.set(0, 1.55, -0.44); g.add(W);
      M(Bx(1.04, 0.78, 0.04), 0x6b4a2a, 0, 0, 0, W);
      M(Bx(0.96, 0.7, 0.02), 0xc49a62, 0, 0, 0.02, W);
      [[-0.3, 0.16, 0xfff3b0, 0.1], [0.05, 0.2, 0xffd1dc, -0.08], [0.3, 0.05, 0xd6ecff, 0.12], [-0.2, -0.15, 0xffffff, -0.05], [0.18, -0.18, 0xd8f5c8, 0.06]].forEach(([x, y, c, r]) => {
        const n = M(Bx(0.22, 0.2, 0.01), c, x, y, 0.035, W); n.rotation.z = r;
        M(Sp(0.018, 6, 4), 0xe23a48, x, y + 0.08, 0.045, W);
      });
      break;
    }
    case 'cup_shelf': {
      const W = new THREE.Group(); W.position.set(0, 0, -0.4); g.add(W);
      [1.45, 1.9].forEach((y) => {
        M(Bx(1.1, 0.05, 0.26), WOOD_L, 0, y, 0, W);
        [-0.45, 0.45].forEach((x) => M(Bx(0.04, 0.14, 0.2), WOOD_D, x, y - 0.09, -0.02, W));
      });
      [[-0.35, 0xffffff], [-0.18, 0x9cc7ee], [0, 0xffffff], [0.18, 0xf4d9c6]].forEach(([x, c]) => { M(Cy(0.06, 0.05, 0.1, 10), c, x, 1.525, 0.02, W); });
      M(Cy(0.08, 0.08, 0.18, 10), intMat(0xc8e8d8, { transparent: true, opacity: 0.7 }), 0.36, 1.565, 0, W);
      [[-0.3, 0x7a4a2a], [-0.12, 0xb8956a], [0.08, 0x7a4a2a]].forEach(([x, c]) => M(Cy(0.07, 0.07, 0.2, 10), c, x, 2.025, 0, W));
      const pl = M(Sp(0.1, 8, 6), 0x5a9a4a, 0.3, 2.05, 0, W); pl.scale.set(1.3, 0.8, 1);
      M(Cy(0.07, 0.06, 0.1, 8), 0xd98a5a, 0.3, 1.975, 0, W);
      break;
    }
    case 'bean_sacks': {
      const BUR = 0xb8956a, BUR_D = 0x9a7a52;
      [[-0.22, 0.2, 0, 0], [0.22, 0.2, 0.02, 0.2], [0, 0.52, -0.02, -0.15]].forEach(([x, y, z, r]) => {
        const s = M(Sp(0.3, 12, 8), BUR, x, y, z); s.scale.set(1.0, 0.62, 0.8); s.rotation.y = r;
        M(Bx(0.32, 0.06, 0.01), BUR_D, x, y + 0.02, z + 0.24).rotation.y = r;
      });
      [[-0.05, 0.78, 0.05], [0.06, 0.8, 0], [0.01, 0.82, -0.04]].forEach(([x, y, z]) => M(Sp(0.03, 6, 4), 0x4a2a16, x, y, z));
      break;
    }
    case 'cafe_aboard': {
      const tex = intCanvas('cafeboard', 64, 80, (x, w, h) => {
        x.fillStyle = '#2f3b32'; x.fillRect(0, 0, w, h);
        x.fillStyle = '#f3efe2'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center';
        x.fillText('COFFEE', w / 2, 20);
        x.font = '10px sans-serif'; x.fillText('오늘의', w / 2, 40); x.fillText('블렌드', w / 2, 53);
        x.fillStyle = '#f2b134'; x.fillRect(16, 62, 32, 2); x.fillStyle = '#f08bb5'; x.fillRect(22, 68, 20, 2);
      });
      const bm = applyCurveShader(new THREE.MeshLambertMaterial({ map: tex }));
      [1, -1].forEach((s) => {
        const p = new THREE.Group(); p.position.set(0, 0, s * 0.12); p.rotation.x = s * -0.22; g.add(p);
        M(Bx(0.56, 0.86, 0.04), WOOD_L, 0, 0.45, 0, p);
        const face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.74), bm); face.position.set(0, 0.46, s * 0.025); if (s < 0) face.rotation.y = Math.PI; p.add(face);
      });
      break;
    }
  }
  return g;
}
