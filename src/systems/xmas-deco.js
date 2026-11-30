// ============================================================================
// [크리스마스 소품] 26종 + 세트 2
//
//  🎄 광장·마켓: 큰 크리스마스트리(밤에 전구 반짝 · E로 별 켜기) · 하얀 전구 나무 · 전구 기둥 줄 · 크리스마스 랜턴
//               선물 더미(E: 하루 한 번 선물 열기) · 리본 선물상자(앉기) · 큰 양말 · 눈사람 · 산타 노움 · 호두까기 병정
//               썰매(둘이 앉기) · 빨간 전화부스(E: 전화 받기) · 마켓 가판대 · 나무 통 · 케이크 진열대
//  🛏️ 겨울 방: 체크 퀼트 침대(눕기) · 눈 오는 창문(창밖에 눈) · 포인세티아 가랜드 · 리스 · 포인세티아 화분 · 촛대
//              탁상 트리 · 스노볼(E: 흔들기) · 핫초코 머그 · 회전목마 오르골(돌며 음악) · 체크 러그
//  - 반짝이는 소품은 실내 소품과 같은 불빛 규칙(저녁·밤에 밝아짐), 움직임도 같은 틀(INTD.anim)
//  - 선물 더미: 사람마다 하루 한 번 (state.toys.gift) → 벨·소품·간식 중 하나
// ============================================================================
const XMAS_CATALOG = {
  xmas_tree: { name: '큰 크리스마스트리', icon: '🎄', price: 3000, desc: '오너먼트와 전구가 달린 큰 트리 · 밤에 반짝 · E로 별 켜기' },
  white_light_tree: { name: '하얀 전구 나무', icon: '🌳', price: 1200, desc: '하얀 가지에 꼬마전구가 감긴 나무' },
  light_posts: { name: '전구 기둥 줄', icon: '💡', price: 700, desc: '두 기둥 사이에 늘어진 꼬마전구' },
  xmas_lantern: { name: '크리스마스 랜턴', icon: '🏮', price: 650, desc: '빨간 리본을 단 검은 철제 랜턴' },
  present_pile: { name: '선물 더미', icon: '🎁', price: 900, desc: '알록달록 선물 상자 · E로 하루 한 번 선물 열기' },
  present_big: { name: '리본 선물상자', icon: '🎀', price: 500, desc: '체크무늬 큰 선물상자 · 위에 앉을 수 있어요' },
  giant_stocking: { name: '큰 양말', icon: '🧦', price: 450, desc: '선물이 삐죽 나온 빨간 크리스마스 양말' },
  snowman: { name: '눈사람', icon: '⛄', price: 600, desc: '목도리와 털모자를 쓴 눈사람' },
  xmas_gnome: { name: '산타 노움', icon: '🎅', price: 500, desc: '빨간 고깔모자의 수염 노움' },
  nutcracker: { name: '호두까기 병정', icon: '💂', price: 800, desc: '빨간 제복의 키 큰 호두까기 인형' },
  sleigh: { name: '썰매', icon: '🛷', price: 2200, desc: '선물을 실은 빨간 썰매 · 둘이 앉아요' },
  phone_booth: { name: '빨간 전화부스', icon: '☎️', price: 1800, desc: '빨간 공중전화 부스 · E로 전화 받기' },
  market_stall: { name: '크리스마스 마켓 가판대', icon: '🏪', price: 2400, desc: '눈 쌓인 지붕과 가랜드의 나무 가판대' },
  wood_barrel: { name: '나무 통', icon: '🛢️', price: 300, desc: '쇠테를 두른 나무 통' },
  cake_case: { name: '케이크 진열대', icon: '🍰', price: 1600, desc: '조각 케이크와 쿠키가 든 유리 진열대 · 밤엔 불이 켜져요' },
  xmas_bed: { name: '체크 퀼트 침대', icon: '🛏️', price: 2000, desc: '전구 가랜드를 두른 원목 침대 · 누울 수 있어요' },
  snow_window: { name: '눈 오는 창문', icon: '🪟', price: 1300, desc: '체크 커튼과 가랜드 · 창밖에 눈이 내려요 · 벽 앞에 놓아요' },
  xmas_garland: { name: '포인세티아 가랜드', icon: '🌺', price: 400, desc: '빨간 포인세티아 가랜드 · 벽 앞에 놓아요' },
  wreath: { name: '크리스마스 리스', icon: '💚', price: 350, desc: '리본 달린 초록 리스 · 벽 앞에 놓아요' },
  poinsettia: { name: '포인세티아 화분', icon: '🌺', price: 300, desc: '뜨개 화분에 심은 빨간 포인세티아' },
  xmas_candles: { name: '크리스마스 촛대', icon: '🕯️', price: 250, desk: 1, desc: '빨간 초 두 자루 · 책상 소품 칸에도 OK' },
  mini_tree: { name: '탁상 트리', icon: '🎄', price: 300, desk: 1, desc: '별이 달린 작은 트리 · 책상 소품 칸에도 OK' },
  snow_globe: { name: '스노볼', icon: '🔮', price: 500, desk: 1, desc: 'E로 흔들면 눈이 날려요 · 책상 소품 칸에도 OK' },
  cocoa_mug: { name: '핫초코 머그', icon: '☕', price: 150, desk: 1, desc: '마시멜로를 띄운 핫초코 · 책상 소품 칸에도 OK' },
  music_carousel: { name: '회전목마 오르골', icon: '🎠', price: 1100, desc: 'E로 태엽을 감으면 돌며 노래해요' },
  plaid_rug: { name: '빨간 체크 러그', icon: '🟥', price: 300, desc: '포근한 빨간 체크 러그' },
};
Object.keys(XMAS_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, XMAS_CATALOG[id]); });
Object.assign(SEAT_TYPES, { sleigh: { seats: [-0.32, 0.32], y: 0.55, lz: -0.15 }, present_big: { seats: [0], y: 0.62 }, xmas_bed: { seats: [0], y: 0.6, lie: true, lieRot: true } });
Object.assign(FURN_FOOT, {
  xmas_tree: [0.95, 0.95], white_light_tree: [0.25, 0.25], light_posts: [1.2, 0.1], xmas_lantern: [0.15, 0.15], present_pile: [0.5, 0.4], present_big: [0.32, 0.32],
  giant_stocking: [0.25, 0.25], snowman: [0.4, 0.4], xmas_gnome: [0.22, 0.22], nutcracker: [0.22, 0.22], sleigh: [0.6, 1.0], phone_booth: [0.5, 0.5],
  market_stall: [1.1, 0.6], wood_barrel: [0.32, 0.32], cake_case: [0.55, 0.35], xmas_bed: [0.6, 1.05], poinsettia: [0.3, 0.3], music_carousel: [0.35, 0.35],
});
['snow_window', 'xmas_garland', 'wreath', 'plaid_rug'].forEach((t) => FURN_PASS.add(t));
Object.assign(STREET_ACT, { xmas_tree: 1.6, present_pile: 1.2, phone_booth: 1.2, snow_globe: 0.9, music_carousel: 1.0 });
FURNITURE_SETS.push(
  { id: 'xmas_market', icon: '🎄', name: '크리스마스 마켓 세트', items: ['xmas_tree', 'white_light_tree', 'light_posts', 'xmas_lantern', 'present_pile', 'present_big', 'giant_stocking', 'snowman', 'xmas_gnome', 'nutcracker', 'sleigh', 'phone_booth', 'market_stall', 'wood_barrel', 'cake_case'], b: 5000 },
  { id: 'xmas_room', icon: '🛏️', name: '겨울밤 방 세트', items: ['xmas_bed', 'snow_window', 'xmas_garland', 'wreath', 'poinsettia', 'xmas_candles', 'mini_tree', 'snow_globe', 'cocoa_mug', 'music_carousel', 'plaid_rug'], b: 3500 },
);

function xmasBuildMesh(type) {
  if (!XMAS_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? makeMat(c) : c); m.position.set(x || 0, y || 0, z || 0); (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 10);
  const Sp = (r, a, b) => new THREE.SphereGeometry(r, a || 10, b || 8);
  const RED = 0xc8343a, GREEN = 0x2f6e48, GOLD = 0xe8b84a, SNOW = 0xf6f8fc, WOOD = 0x6e4a2e;
  const anim = (obj, fn) => INTD.anim.push({ obj, fn });
  const bulbs = (pts, cols) => pts.forEach(([x, y, z], i) => { const bc = cols ? cols[i % cols.length] : 0xffe9a8; const m = M(Sp(0.045, 6, 5), makeMatUnique(bc, { emissive: bc, emissiveIntensity: 0.4 }), x, y, z); anim(m, (o, t) => { o.material.emissiveIntensity = (state.timeIndex === 2 ? 1 : state.timeIndex === 1 ? 0.7 : 0.35) * (0.6 + 0.4 * Math.max(0, Math.sin(t * 3 + i * 1.7))); }); });
  const gift = (w, h, d, box, rib, x, y, z, ry) => { const b = M(Bx(w, h, d), box, x, y + h / 2, z); b.rotation.y = ry || 0; M(Bx(w + 0.01, h + 0.01, 0.06), rib, 0, 0, 0, b); M(Bx(0.06, h + 0.01, d + 0.01), rib, 0, 0, 0, b); [-1, 1].forEach((s) => { const bow = M(new THREE.TorusGeometry(0.06, 0.02, 4, 8), rib, s * 0.06, h / 2 + 0.04, 0, b); bow.rotation.y = Math.PI / 2; }); return b; };
  const star = (s, x, y, z) => { const st = M(new THREE.ExtrudeGeometry(intStarShape(), { depth: 0.08, bevelEnabled: false }), makeMatUnique(GOLD, { emissive: GOLD, emissiveIntensity: 0.4 }), x, y, z); st.scale.setScalar(s); return st; };
  switch (type) {
    case 'xmas_tree': {
      M(Cy(0.55, 0.6, 0.35, 12), 0x8a4a3a, 0, 0.17, 0);
      M(Cy(0.12, 0.15, 0.5, 8), 0x5a3a22, 0, 0.5, 0);
      const tiers = [[0.95, 1.0, 0.75], [0.78, 0.9, 1.4], [0.6, 0.8, 1.98], [0.4, 0.7, 2.5]];
      tiers.forEach(([r, h, y], i) => {
        M(new THREE.ConeGeometry(r, h, 10), 0x1f5a40, 0, y, 0);
        const snow = M(new THREE.TorusGeometry(r * 0.88, 0.06, 5, 14), SNOW, 0, y - h / 2 + 0.08, 0); snow.rotation.x = Math.PI / 2;
        const n = 6 + (3 - i) * 2;
        const pts = []; for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + i; pts.push([Math.cos(a) * r * 0.75, y - h * 0.25, Math.sin(a) * r * 0.75]); }
        bulbs(pts, [0xffe9a8, 0xffd06b]);
        for (let k = 0; k < 4; k++) { const a = k * 1.6 + i * 0.7; M(Sp(0.08, 8, 6), [RED, GOLD, 0xd0d6e0][(k + i) % 3], Math.cos(a) * r * 0.6, y - h * 0.05, Math.sin(a) * r * 0.6); }
      });
      const s = star(0.26, 0, 3.0, -0.04); s.userData.big = true;
      anim(s, (o, t) => { o.rotation.y = Math.sin(t * 0.6) * 0.3; const on = state.toys && state.toys.treeStar; o.material.emissiveIntensity = (on ? 1.2 : 0.3) + (on ? Math.sin(t * 4) * 0.25 : 0); });
      [-1, 1].forEach((sd) => M(new THREE.TorusGeometry(0.1, 0.03, 4, 8), RED, sd * 0.12, 2.9, 0).rotation.y = Math.PI / 2);
      gift(0.35, 0.3, 0.35, RED, GOLD, 0.7, 0, 0.6, 0.3); gift(0.3, 0.25, 0.3, 0x2f6e9a, 0xf0f0f0, -0.6, 0, 0.7, -0.2); gift(0.4, 0.35, 0.3, GREEN, RED, 0.1, 0, 0.85, 0.1);
      break;
    }
    case 'white_light_tree': {
      M(Cy(0.07, 0.1, 1.6, 6), 0xf4f2ee, 0, 0.8, 0);
      const pts = [];
      for (let k = 0; k < 7; k++) { const a = k * 1.9, y = 0.7 + k * 0.18; const br = M(Cy(0.02, 0.035, 0.7, 5), 0xf4f2ee, Math.cos(a) * 0.25, y + 0.2, Math.sin(a) * 0.25); br.rotation.set(Math.sin(a) * 0.8, 0, -Math.cos(a) * 0.8); for (let q = 0; q < 3; q++) pts.push([Math.cos(a) * (0.15 + q * 0.14), y + 0.05 + q * 0.12, Math.sin(a) * (0.15 + q * 0.14)]); }
      bulbs(pts);
      break;
    }
    case 'light_posts': {
      [-1.2, 1.2].forEach((x) => { M(Cy(0.04, 0.05, 2.2, 6), 0x2b2b2e, x, 1.1, 0); M(Sp(0.06, 6, 5), 0x2b2b2e, x, 2.22, 0); });
      const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10; pts.push([-1.2 + t * 2.4, 2.1 - Math.sin(t * Math.PI) * 0.35 - 0.06, 0]); }
      for (let k = 0; k < 10; k++) { const [x1, y1] = pts[k], [x2, y2] = pts[k + 1]; const l = Math.hypot(x2 - x1, y2 - y1); const w = M(Cy(0.006, 0.006, l, 3), 0x333333, (x1 + x2) / 2, (y1 + y2) / 2 + 0.06, 0); w.rotation.z = Math.atan2(x2 - x1, y2 - y1) * -1 + Math.PI; }
      bulbs(pts);
      break;
    }
    case 'xmas_lantern': {
      M(Cy(0.05, 0.07, 1.4, 6), 0x2b2b2e, 0, 0.7, 0);
      M(Bx(0.28, 0.36, 0.28), 0x2b2b2e, 0, 1.6, 0);
      M(Bx(0.22, 0.28, 0.22), intGlowMat(0xffc46b, 0.4), 0, 1.6, 0);
      M(new THREE.ConeGeometry(0.24, 0.16, 4), 0x2b2b2e, 0, 1.86, 0).rotation.y = Math.PI / 4;
      [-1, 1].forEach((s) => M(new THREE.TorusGeometry(0.06, 0.02, 4, 8), RED, s * 0.06, 1.35, 0.07).rotation.y = 0);
      M(Bx(0.04, 0.2, 0.02), RED, 0, 1.22, 0.07);
      break;
    }
    case 'present_pile': {
      gift(0.5, 0.4, 0.45, RED, GOLD, -0.15, 0, 0, 0.2); gift(0.4, 0.35, 0.4, GREEN, RED, 0.3, 0, 0.1, -0.3); gift(0.35, 0.3, 0.35, 0x2f6e9a, 0xffffff, 0.05, 0.4, 0.02, 0.5);
      gift(0.28, 0.22, 0.28, 0xf2c230, RED, -0.4, 0, 0.35, 0.1); const sack = M(Sp(0.25, 8, 6), RED, 0.45, 0.25, 0.3); sack.scale.set(1, 1.2, 1);
      break;
    }
    case 'present_big': gift(0.62, 0.55, 0.62, intTexMat({ map: intCheckTex('#c8343a', '#2f6e48') }), GOLD, 0, 0, 0, 0); break;
    case 'giant_stocking': {
      M(Bx(0.32, 0.6, 0.18), RED, 0, 0.42, 0);
      M(Bx(0.42, 0.22, 0.18), RED, 0.1, 0.12, 0);
      M(Bx(0.36, 0.14, 0.2), SNOW, 0, 0.76, 0);
      gift(0.18, 0.16, 0.12, 0x2f6e9a, GOLD, -0.04, 0.8, 0, 0.2);
      break;
    }
    case 'snowman': {
      M(Sp(0.42, 12, 10), SNOW, 0, 0.4, 0); M(Sp(0.3, 12, 10), SNOW, 0, 0.98, 0); const hd = M(Sp(0.22, 12, 10), SNOW, 0, 1.4, 0);
      M(new THREE.ConeGeometry(0.04, 0.2, 6), 0xff8a3d, 0, 0, 0.27, hd).rotation.x = Math.PI / 2;
      [-0.07, 0.07].forEach((x) => M(Sp(0.025, 5, 4), 0x222222, x, 0.06, 0.2, hd));
      M(new THREE.TorusGeometry(0.24, 0.06, 6, 14), RED, 0, 1.22, 0).rotation.x = Math.PI / 2;
      M(Bx(0.1, 0.3, 0.04), RED, 0.12, 1.05, 0.24);
      M(Cy(0.18, 0.2, 0.18, 12), 0x3f6fb0, 0, 1.6, 0); M(Sp(0.07, 6, 5), SNOW, 0, 1.72, 0);
      [-1, 1].forEach((s) => { const arm = M(Cy(0.015, 0.02, 0.5, 4), 0x6e4a2e, s * 0.45, 1.05, 0); arm.rotation.z = s * 1.0; });
      [0.85, 1.0, 1.15].forEach((y) => M(Sp(0.03, 5, 4), 0x222222, 0, y, 0.29));
      break;
    }
    case 'xmas_gnome': {
      const b = M(new THREE.ConeGeometry(0.22, 0.4, 10), 0x2f6e9a, 0, 0.2, 0);
      M(new THREE.ConeGeometry(0.17, 0.32, 10), SNOW, 0, 0.36, 0.05).rotation.x = 0.15;
      M(Sp(0.07, 8, 6), 0xf3c6a5, 0, 0.52, 0.12);
      const hat = M(new THREE.ConeGeometry(0.18, 0.55, 10), RED, 0, 0.8, 0); hat.rotation.x = -0.15; M(Sp(0.05, 6, 5), SNOW, 0, 0.3, 0, hat);
      void b; break;
    }
    case 'nutcracker': {
      [-0.07, 0.07].forEach((x) => M(Cy(0.05, 0.05, 0.45, 8), 0x1f2a4a, x, 0.23, 0));
      M(Cy(0.15, 0.13, 0.45, 10), RED, 0, 0.68, 0);
      M(Bx(0.32, 0.06, 0.28), GOLD, 0, 0.5, 0);
      [-1, 1].forEach((s) => M(Cy(0.04, 0.04, 0.4, 6), RED, s * 0.19, 0.68, 0));
      M(Sp(0.13, 10, 8), 0xf3d2b5, 0, 1.02, 0);
      M(Bx(0.14, 0.06, 0.04), SNOW, 0, 0.96, 0.12);
      M(Cy(0.13, 0.13, 0.3, 10), 0x1a1a1a, 0, 1.26, 0);
      M(Bx(0.06, 0.08, 0.02), GOLD, 0, 1.22, 0.13);
      break;
    }
    case 'sleigh': {
      M(Bx(1.0, 0.35, 1.5), RED, 0, 0.5, 0);
      M(Bx(1.0, 0.7, 0.2), RED, 0, 0.8, -0.65);
      M(Bx(0.85, 0.12, 0.6), 0x8a2a2a, 0, 0.7, -0.15);
      [-0.5, 0.5].forEach((x) => { M(Bx(0.06, 0.06, 1.8), GOLD, x, 0.08, 0.05); const c = M(new THREE.TorusGeometry(0.2, 0.03, 4, 10, Math.PI), GOLD, x, 0.25, 0.95); c.rotation.y = Math.PI / 2; [-0.5, 0.5].forEach((z) => M(Cy(0.03, 0.03, 0.35, 5), GOLD, x, 0.25, z)); });
      M(Bx(1.04, 0.06, 1.54), GOLD, 0, 0.68, 0);
      gift(0.3, 0.25, 0.3, GREEN, GOLD, 0.1, 0.68, 0.45, 0.3); gift(0.25, 0.2, 0.25, 0x2f6e9a, 0xffffff, -0.25, 0.68, 0.5, -0.2);
      break;
    }
    case 'phone_booth': {
      M(Bx(0.95, 0.1, 0.95), 0xa82a2a, 0, 0.05, 0);
      [[-0.43, -0.43], [0.43, -0.43], [-0.43, 0.43], [0.43, 0.43]].forEach(([x, z]) => M(Bx(0.1, 2.1, 0.1), 0xc8343a, x, 1.1, z));
      const glass = makeMatUnique(0xe6f2ff, { transparent: true, opacity: 0.35 });
      [[0, 0.43, 0], [0, -0.43, 0], [-0.43, 0, Math.PI / 2], [0.43, 0, Math.PI / 2]].forEach(([x, z, r]) => { const w = M(Bx(0.78, 1.5, 0.03), glass, x, 1.05, z); w.rotation.y = r; for (let k = 1; k < 4; k++) { const bar = M(Bx(0.78, 0.03, 0.04), 0xc8343a, x, 0.3 + k * 0.38, z); bar.rotation.y = r; } });
      M(Bx(1.0, 0.25, 1.0), 0xc8343a, 0, 2.25, 0);
      M(Bx(0.7, 0.1, 1.02), intGlowMat(0xfff4d8, 0.2), 0, 2.15, 0);
      M(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xc8343a, 0, 2.35, 0).scale.set(1, 0.3, 1);
      M(Bx(0.2, 0.3, 0.1), 0x2b2b2e, 0, 1.3, -0.38);
      break;
    }
    case 'market_stall': {
      M(Bx(2.2, 0.9, 0.7), WOOD, 0, 0.45, 0.35);
      M(Bx(2.3, 0.06, 0.8), 0x8a5a33, 0, 0.92, 0.35);
      [-1.05, 1.05].forEach((x) => [[-0.5], [0.65]].forEach(([z]) => M(Bx(0.1, 2.1, 0.1), WOOD, x, 1.05, z)));
      M(Bx(2.2, 1.5, 0.06), 0x5a3a22, 0, 1.4, -0.5);
      const roof = M(Bx(2.5, 0.12, 1.5), 0x5a3a22, 0, 2.15, 0.1); roof.rotation.x = 0.15;
      M(Bx(2.55, 0.12, 1.55), SNOW, 0, 2.24, 0.1).rotation.x = 0.15;
      for (let k = 0; k < 9; k++) M(Sp(0.08, 6, 5), k % 2 ? GREEN : 0x2a5a3a, -1.1 + k * 0.275, 1.98, 0.82);
      bulbs([0, 1, 2, 3, 4, 5, 6, 7].map((k) => [-1.05 + k * 0.3, 1.9, 0.85]), [0xffe9a8, RED, 0x7fd8ff]);
      [[-0.7, RED], [-0.2, GOLD], [0.35, 0x2f6e9a], [0.8, GREEN]].forEach(([x, c]) => gift(0.24, 0.2, 0.2, c, 0xffffff, x, 0.95, 0.3, x));
      M(Bx(0.3, 0.45, 0.2), 0x2a2a2a, -0.6, 1.4, -0.4); M(Bx(0.26, 0.4, 0.21), intGlowMat(0xffd06b, 0.2), 0.5, 1.45, -0.4);
      break;
    }
    case 'wood_barrel': {
      const pts = [[0, 0], [0.26, 0], [0.32, 0.35], [0.26, 0.7], [0, 0.7]].map(([x, y]) => new THREE.Vector2(x, y));
      M(new THREE.LatheGeometry(pts, 14), 0x8a5a33, 0, 0, 0);
      [0.12, 0.58].forEach((y) => M(new THREE.TorusGeometry(0.29, 0.02, 4, 16), 0x3a3a3a, 0, y, 0).rotation.x = Math.PI / 2);
      M(Cy(0.26, 0.26, 0.02, 14), 0x6e4a2e, 0, 0.7, 0);
      break;
    }
    case 'cake_case': {
      M(Bx(1.1, 0.7, 0.7), 0x5a3a22, 0, 0.35, 0);
      M(Bx(1.08, 0.5, 0.66), makeMatUnique(0xe8f4ff, { transparent: true, opacity: 0.3 }), 0, 0.95, 0);
      M(Bx(1.02, 0.04, 0.6), intGlowMat(0xfff4e0, 0.15), 0, 0.72, 0);
      [[-0.3, 0xf7c6d0], [0, 0xfff0d8], [0.3, 0x8a5a3a]].forEach(([x, c]) => { const ck = M(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10, 1, false, 0, Math.PI * 1.6), c, x, 0.82, 0); M(Sp(0.03, 5, 4), RED, 0, 0.09, 0, ck); });
      for (let k = 0; k < 4; k++) M(Cy(0.05, 0.05, 0.02, 8), 0xd8a060, -0.35 + k * 0.23, 0.76, 0.2);
      M(Bx(1.12, 0.05, 0.72), 0x5a3a22, 0, 1.22, 0);
      break;
    }
    case 'xmas_bed': {
      M(Bx(1.2, 0.35, 2.0), 0xf6f3ea, 0, 0.38, 0);
      M(Bx(1.18, 0.12, 1.5), intTexMat({ map: intCheckTex('#c8343a', '#e8d6b8') }), 0, 0.6, 0.22);
      M(Sp(0.28, 10, 8), 0xf6f3ea, 0, 0.62, -0.7).scale.set(1.5, 0.45, 0.8);
      M(Bx(1.3, 1.1, 0.1), WOOD, 0, 0.6, -1.02); M(Bx(1.3, 0.75, 0.1), WOOD, 0, 0.4, 1.02);
      [-0.6, 0.6].forEach((x) => [-1.02, 1.02].forEach((z) => M(Cy(0.06, 0.06, z < 0 ? 1.25 : 0.9, 8), 0x5a3a22, x, z < 0 ? 0.63 : 0.45, z)));
      const pts = []; for (let k = 0; k < 8; k++) pts.push([-0.55 + k * 0.157, 1.12 - Math.sin((k / 7) * Math.PI) * 0.08, -1.0]);
      bulbs(pts, [0xffe9a8, RED]);
      for (let k = 0; k < 8; k++) M(Sp(0.07, 6, 5), GREEN, -0.55 + k * 0.157, 1.15, -1.02);
      break;
    }
    case 'snow_window': {
      const wz = -0.42;
      M(Bx(1.6, 1.3, 0.08), 0x253a5e, 0, 1.6, wz);
      M(Bx(1.8, 0.12, 0.25), SNOW, 0, 0.93, wz + 0.08);
      [-0.82, 0.82].forEach((x) => M(Bx(0.12, 1.45, 0.14), SNOW, x, 1.62, wz + 0.04)); M(Bx(1.8, 0.14, 0.16), SNOW, 0, 2.3, wz + 0.04);
      [-0.27, 0.27].forEach((x) => M(Bx(0.04, 1.3, 0.05), SNOW, x, 1.6, wz + 0.05)); [1.3, 1.85].forEach((y) => M(Bx(1.6, 0.04, 0.05), SNOW, 0, y, wz + 0.05));
      const cur = intTexMat({ map: intCheckTex('#c8343a', '#e8d6b8') });
      [-0.95, 0.95].forEach((x) => { const c = M(Bx(0.32, 1.35, 0.06), cur, x, 1.65, wz + 0.12); c.scale.x = 1; });
      for (let k = 0; k < 11; k++) M(Sp(0.08, 6, 5), GREEN, -0.9 + k * 0.18, 2.38, wz + 0.12);
      [-0.6, 0, 0.6].forEach((x) => M(Sp(0.1, 7, 5), RED, x, 2.38, wz + 0.18));
      const flakes = [];
      for (let k = 0; k < 18; k++) { const f = M(Sp(0.025, 4, 3), 0xffffff, 0, 0, wz + 0.045); f.userData.s = [Math.random() * 1.5 - 0.75, Math.random(), 0.15 + Math.random() * 0.2]; flakes.push(f); }
      anim(flakes[0], (o, t) => flakes.forEach((f) => { const [x, ph, sp] = f.userData.s; const k = (ph + t * sp) % 1; f.position.x = x + Math.sin(t + ph * 6) * 0.04; f.position.y = 2.2 - k * 1.2; }));
      break;
    }
    case 'xmas_garland': {
      for (let k = 0; k < 14; k++) { const x = -1.1 + k * 0.17, y = 2.05 - Math.sin((k / 13) * Math.PI) * 0.25; M(Sp(0.09, 6, 5), k % 2 ? GREEN : 0x2a5a3a, x, y, -0.42); }
      [-0.8, -0.2, 0.4, 0.95].forEach((x, i) => { const y = 2.05 - Math.sin(((x + 1.1) / 2.2) * Math.PI) * 0.25; for (let p = 0; p < 5; p++) { const pe = M(new THREE.ConeGeometry(0.06, 0.16, 3), RED, x + Math.cos(p * 1.26) * 0.07, y + Math.sin(p * 1.26) * 0.07, -0.34); pe.rotation.z = p * 1.26 - Math.PI / 2; } M(Sp(0.03, 5, 4), GOLD, x, y, -0.32); void i; });
      break;
    }
    case 'wreath': {
      const w = M(new THREE.TorusGeometry(0.32, 0.1, 6, 18), GREEN, 0, 1.7, -0.42);
      for (let k = 0; k < 8; k++) { const a = k * 0.785; M(Sp(0.04, 5, 4), k % 2 ? RED : GOLD, Math.cos(a) * 0.32, 1.7 + Math.sin(a) * 0.32, -0.34); }
      [-1, 1].forEach((s) => M(new THREE.TorusGeometry(0.07, 0.025, 4, 8), RED, s * 0.07, 1.4, -0.33).rotation.y = 0);
      [-1, 1].forEach((s) => { const tl = M(Bx(0.05, 0.2, 0.02), RED, s * 0.06, 1.28, -0.33); tl.rotation.z = s * 0.3; });
      void w; break;
    }
    case 'poinsettia': {
      M(Cy(0.22, 0.18, 0.3, 12), intTexMat({ map: intCheckTex('#f4f0e6', '#e2dccc') }), 0, 0.15, 0);
      M(Cy(0.2, 0.2, 0.03, 12), 0x4a3424, 0, 0.3, 0);
      for (let k = 0; k < 10; k++) { const a = k * 0.63, r = k < 5 ? 0.18 : 0.1, y = k < 5 ? 0.45 : 0.52; const pe = M(new THREE.ConeGeometry(0.07, 0.24, 3), k < 5 ? GREEN : RED, Math.cos(a) * r, y, Math.sin(a) * r); pe.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); }
      M(Sp(0.04, 5, 4), GOLD, 0, 0.56, 0);
      break;
    }
    case 'xmas_candles': {
      M(Cy(0.16, 0.16, 0.02, 12), GOLD, 0, 0.01, 0);
      [[-0.05, 0.22], [0.06, 0.16]].forEach(([x, h], i) => { M(Cy(0.035, 0.035, h, 8), RED, x, h / 2 + 0.02, 0); const fl = M(new THREE.ConeGeometry(0.018, 0.05, 6), intGlowMat(0xffc46b, 0.9), x, h + 0.05, 0); anim(fl, (o, t) => { o.scale.y = 0.85 + Math.sin(t * 15 + i) * 0.15; }); });
      for (let k = 0; k < 6; k++) M(Sp(0.03, 5, 4), GREEN, Math.cos(k) * 0.13, 0.03, Math.sin(k) * 0.13);
      break;
    }
    case 'mini_tree': {
      M(Cy(0.08, 0.07, 0.1, 8), 0xf4f0e6, 0, 0.05, 0);
      [[0.16, 0.22, 0.2], [0.12, 0.18, 0.33], [0.07, 0.14, 0.44]].forEach(([r, h, y]) => M(new THREE.ConeGeometry(r, h, 8), 0x2f6e48, 0, y, 0));
      star(0.05, 0, 0.53, -0.01);
      [0, 2, 4].forEach((k) => M(Sp(0.02, 4, 3), k ? RED : GOLD, Math.cos(k) * 0.1, 0.25 + k * 0.03, Math.sin(k) * 0.1));
      break;
    }
    case 'snow_globe': {
      M(Cy(0.12, 0.14, 0.08, 12), 0x5a3a22, 0, 0.04, 0);
      M(Sp(0.15, 14, 12), makeMatUnique(0xe8f4ff, { transparent: true, opacity: 0.35 }), 0, 0.22, 0);
      M(new THREE.ConeGeometry(0.05, 0.12, 6), 0x2f6e48, 0.02, 0.17, 0);
      M(Bx(0.06, 0.05, 0.05), RED, -0.05, 0.13, 0.02);
      const flakes = [];
      for (let k = 0; k < 10; k++) { const f = M(Sp(0.012, 4, 3), 0xffffff, 0, 0.2, 0); f.userData.p = [Math.random() * 6, Math.random()]; flakes.push(f); }
      g.userData.globe = { flakes, shake: 0 };
      anim(flakes[0], (o, t) => { const G = g.userData.globe; const k = Math.max(0, (G.shake - performance.now()) / 4000); flakes.forEach((f) => { const [a, ph] = f.userData.p; const yy = k > 0 ? 0.12 + ((ph + t * 0.35) % 1) * 0.2 : 0.1; f.position.set(Math.cos(a + t * k) * 0.09 * (k > 0 ? 1 : 0.6), yy, Math.sin(a + t * k) * 0.09 * (k > 0 ? 1 : 0.6)); }); });
      break;
    }
    case 'cocoa_mug': {
      M(Cy(0.07, 0.06, 0.13, 12), RED, 0, 0.065, 0);
      M(Cy(0.062, 0.062, 0.01, 12), 0x6b4226, 0, 0.125, 0);
      [[0.02, 0.01], [-0.025, -0.01], [0, -0.03]].forEach(([x, z]) => M(Bx(0.03, 0.025, 0.03), 0xfff8f0, x, 0.135, z));
      M(new THREE.TorusGeometry(0.035, 0.012, 4, 8), RED, 0.075, 0.07, 0).rotation.y = Math.PI / 2;
      M(Bx(0.13, 0.015, 0.005), SNOW, 0, 0.08, 0.068);
      break;
    }
    case 'music_carousel': {
      M(Cy(0.32, 0.35, 0.1, 16), GOLD, 0, 0.05, 0);
      const top = new THREE.Group(); top.position.y = 0.1; g.add(top);
      M(Cy(0.3, 0.3, 0.04, 16), 0xf6f3ea, 0, 0.02, 0, top);
      M(Cy(0.025, 0.025, 0.6, 6), GOLD, 0, 0.32, 0, top);
      const roof = M(new THREE.ConeGeometry(0.36, 0.22, 12), intTexMat({ map: intStripeTex('#2f6e48', '#f6f3ea') }), 0, 0.72, 0, top);
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; M(Cy(0.012, 0.012, 0.5, 4), GOLD, Math.cos(a) * 0.22, 0.32, Math.sin(a) * 0.22, top); const h = M(Bx(0.05, 0.08, 0.14), [0xf6f3ea, 0xe8b84a, 0x9cc7ee, 0xf7c6d0][k], Math.cos(a) * 0.22, 0.25, Math.sin(a) * 0.22, top); h.rotation.y = -a; }
      g.userData.carousel = { top, until: 0 };
      anim(top, (o, t) => { const on = performance.now() < g.userData.carousel.until; if (on) { o.rotation.y += 0.02; o.children.forEach((c, i) => { if (i > 3 && c.geometry.type === 'BoxGeometry') c.position.y = 0.25 + Math.sin(t * 4 + i) * 0.04; }); } });
      void roof; break;
    }
    case 'plaid_rug': {
      const r = M(new THREE.PlaneGeometry(2.4, 1.7), intTexMat({ map: intCheckTex('#c8343a', '#e8b0a0') }), 0, 0.012, 0); r.rotation.x = -Math.PI / 2; r.receiveShadow = true;
      break;
    }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- 상호작용 (streetTarget을 같이 씀)
const XMAS_GIFTS = [['💰', 300], ['💰', 500], ['💰', 800], ['🍬', 'mini_tree'], ['🍬', 'cocoa_mug'], ['🍬', 'xmas_candles'], ['🍬', 'snow_globe'], ['🍬', 'wreath']];
function xmasPrompt(p) {
  const t = streetTarget(p);
  if (!t || !XMAS_CATALOG[t.f.type]) return '';
  switch (t.f.type) {
    case 'xmas_tree': return state.toys && state.toys.treeStar ? '🎄 트리 별 끄기' : '⭐ 트리 꼭대기 별 켜기';
    case 'present_pile': { const T = toysObj(); return (T.gift || {})[p.id] === state.day ? '🎁 오늘 선물은 이미 열었어요' : '🎁 선물 하나 열기 (하루 한 번)'; }
    case 'phone_booth': return '☎️ 전화 받기';
    case 'snow_globe': return '🔮 스노볼 흔들기';
    case 'music_carousel': return '🎠 오르골 태엽 감기';
  }
  return '';
}
const XMAS_CALLS = ['"여보세요? …산타예요. 올해 착한 일 많이 했죠? 🎅"', '"뚜— 뚜— (눈 내리는 소리만 들려요)"', '"메리 크리스마스! 오늘 밤 별이 예쁘대요 ✨"', '"여기는 북극 우체국! 편지 잘 받았어요 📮"', '"…따뜻한 핫초코 한 잔 어때요? ☕"'];
function tryXmasAction(p) {
  const t = streetTarget(p);
  if (!t || !XMAS_CATALOG[t.f.type]) return false;
  const f = t.f, T = toysObj();
  p.rotY = Math.atan2(t.x - p.x, t.z - p.z);
  if (f.type === 'xmas_tree') {
    T.treeStar = !T.treeStar;
    playAnim(p, T.treeStar ? 'heart' : 'wave', 1.2);
    if (T.treeStar) { spawnBurst(t.x, groundHeightAt(t.x, t.z) + 3.0, t.z, 0xffe07a, 18); showToast('⭐ 반짝! 트리에 별이 켜졌어요 · 메리 크리스마스 🎄'); SFX.harvest(); }
    else SFX.ui();
    if (players.some((o) => o !== p && o.visible && Math.hypot(o.x - t.x, o.z - t.z) < 4)) addBond('play', 1, 6);
    saveGame();
  } else if (f.type === 'present_pile') {
    if (!T.gift) T.gift = {};
    if (T.gift[p.id] === state.day) { showToast('🎁 오늘 선물은 이미 열었어요. 내일 또 와요!'); return true; }
    T.gift[p.id] = state.day;
    const [ic, v] = XMAS_GIFTS[Math.floor(Math.random() * XMAS_GIFTS.length)];
    playAnim(p, 'smile', 1.2);
    spawnBurst(t.x, groundHeightAt(t.x, t.z) + 0.8, t.z, 0xff6b6b, 14);
    SFX.harvest();
    withPid(p.id, () => {
      if (typeof v === 'number') { state.bells += v; showToast(`🎁 선물을 열었더니 ${ic} ${v}벨이 들어 있었어요!`); }
      else { state.inventory.furniture[v] = (state.inventory.furniture[v] || 0) + 1; showToast(`🎁 선물을 열었더니 ${FURNITURE_CATALOG[v].icon} ${FURNITURE_CATALOG[v].name}이(가) 나왔어요!`); }
    });
    islandLog(`🎁 ${p.id}P가 크리스마스 선물을 열었어요`);
    updateHUD(); renderSubBar(); saveGame();
  } else if (f.type === 'phone_booth') {
    playAnim(p, 'drink', 2.4);
    setBubble(p.id, '☎️', 2);
    showToast(`☎️ ${XMAS_CALLS[Math.floor(Math.random() * XMAS_CALLS.length)]}`);
  } else if (f.type === 'snow_globe') {
    const G = f.mesh && f.mesh.userData.globe;
    if (G) G.shake = performance.now() + 4000;
    playAnim(p, 'poke', 0.6);
    if (isHost()) netFx({ k: 'xmas', a: 'globe', x: t.x, z: t.z });
  } else if (f.type === 'music_carousel') {
    const C = f.mesh && f.mesh.userData.carousel;
    if (C) C.until = performance.now() + 9000;
    xmasMusicBox();
    playAnim(p, 'poke', 0.6);
    if (isHost()) netFx({ k: 'xmas', a: 'carousel', x: t.x, z: t.z });
  }
  return true;
}
function xmasFx(m) {
  const list = state.insideHouse ? (state.houses[state.insideHouse].furniture || []).map((f) => [f, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z]) : state.placedFurniture.map((f) => [f, f.x, f.z]);
  const hit = list.find(([f, x, z]) => f.mesh && Math.hypot(x - m.x, z - m.z) < 0.3);
  if (!hit) return;
  const U = hit[0].mesh.userData;
  if (m.a === 'globe' && U.globe) U.globe.shake = performance.now() + 4000;
  if (m.a === 'carousel' && U.carousel) { U.carousel.until = performance.now() + 9000; xmasMusicBox(); }
}
// 오르골: 「징글벨」 첫 소절 (오르골 소리)
function xmasMusicBox() {
  const c = SFX.audioCtx && SFX.audioCtx(); if (!c) return;
  const out = SFX.musicOut ? SFX.musicOut() : c.destination;
  const N = [64, 64, 64, 0, 64, 64, 64, 0, 64, 67, 60, 62, 64, 0, 0, 0, 65, 65, 65, 65, 65, 64, 64, 64, 64, 62, 62, 64, 62, 0, 67, 0];
  const t0 = c.currentTime + 0.05, step = 0.24;
  N.forEach((n, i) => {
    if (!n) return;
    const t = t0 + i * step, f = 440 * Math.pow(2, (n + 12 - 69) / 12);
    [1, 3.01].forEach((h, k) => {
      const o = c.createOscillator(), gn = c.createGain();
      o.type = 'sine'; o.frequency.value = f * h;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(k ? 0.03 : 0.12, t + 0.005); gn.gain.exponentialRampToValueAtTime(0.0001, t + (k ? 0.3 : 0.9));
      o.connect(gn); gn.connect(out); o.start(t); o.stop(t + 1);
    });
  });
}
