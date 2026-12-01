// ============================================================================
// [🏠 쇼와 가정집 세트] 23종 · 세트 3개 + 벽지 8 · 바닥 2
//
//  🛏️ 다다미 방: 이불(눕기) · 브라운관 TV장(화면이 바뀜) · 실외기(팬 돎) · 큰 잎 화분 · 필름 카메라 · 펼친 앨범
//               과자 봉지 · 노렌 커튼(벽) · 드라이플라워(벽)
//  🧺 빨래 코너: 통돌이 세탁기(뚜껑 열림) · 드럼 세탁기(통이 돎, 빨래 바구니) · 나무 빨래통 · 접이식 장지 병풍
//               신문 묶음 · 샌들
//  🍚 가정집 주방: 밥솥 서랍장(김) · 흰 가스레인지(들통에서 김) · 싱크 조리대(도마·당근·식기 건조대)
//                 냄비 걸이 선반(벽) · 식료품 선반(병·통조림·상자) · 오렌지 음료 · 빨간 방석 스툴(앉기) · 새장(새가 콩콩)
//                 걸이 화분(벽)
//  - 움직이는 것·불빛은 interior-deco.js의 INTD를 같이 씀 (집 안에 있을 때만 움직임)
//  - 벽에 거는 것은 놓은 칸 뒤쪽(벽 쪽)에 걸림 → 벽 앞에 놓아 주세요
// ============================================================================
const HOME_CATALOG = {
  // 다다미 방
  futon: { name: '이불', icon: '🛏️', price: 900, desc: '두툼한 요와 무늬 이불 · 누울 수 있어요' },
  crt_tv: { name: '브라운관 TV장', icon: '📺', price: 1500, desc: '낮은 원목 TV장 위 브라운관 TV · 화면이 바뀌어요' },
  ac_outdoor: { name: '실외기', icon: '🌀', price: 700, desc: '팬이 빙글빙글 도는 하얀 실외기' },
  big_leaf_plant: { name: '큰 잎 화분', icon: '🪴', price: 650, desc: '넓은 잎이 쭉 뻗은 화분' },
  film_camera: { name: '필름 카메라', icon: '📷', price: 450, desc: '가죽 끈이 달린 은빛 필름 카메라' },
  photo_album: { name: '펼친 앨범', icon: '📔', price: 300, desc: '바닥에 펼쳐 둔 사진 앨범' },
  snack_bag: { name: '과자 봉지', icon: '🍪', price: 180, desc: '쿠키가 조금 쏟아진 과자 봉지' },
  noren: { name: '노렌 커튼', icon: '🎏', price: 550, desc: '꽃무늬 천 세 폭이 걸린 막대 · 벽 앞에 놓아요' },
  dried_flowers: { name: '드라이플라워', icon: '💐', price: 320, desc: '벽에 거꾸로 매단 마른 꽃다발 · 벽 앞에 놓아요' },
  // 빨래 코너
  washer_top: { name: '통돌이 세탁기', icon: '🧺', price: 1200, desc: '뚜껑이 열린 하얀 통돌이 세탁기' },
  washer_drum: { name: '드럼 세탁기', icon: '🫧', price: 1600, desc: '통이 천천히 도는 드럼 세탁기 · 위에 빨래 바구니' },
  wash_tub: { name: '나무 빨래통', icon: '🪣', price: 450, desc: '수건이 담긴 테 두른 나무 통' },
  shoji_screen: { name: '접이식 장지 병풍', icon: '🪟', price: 850, desc: '창호지를 바른 세 폭 병풍' },
  news_bundle: { name: '신문 묶음', icon: '📰', price: 150, desc: '끈으로 묶은 신문 더미' },
  sandals: { name: '샌들', icon: '🩴', price: 160, desc: '현관에 벗어 둔 가죽 샌들' },
  // 가정집 주방
  rice_cooker: { name: '밥솥 서랍장', icon: '🍚', price: 1100, desc: '하얀 서랍장 위 밥솥 · 가끔 김이 퐁' },
  home_stove: { name: '흰 가스레인지', icon: '🍲', price: 1400, desc: '오븐 달린 가스레인지 · 큰 들통에서 김이 모락' },
  sink_board: { name: '싱크 조리대', icon: '🔪', price: 1500, desc: '도마 위 당근 · 그릇 · 식기 건조대가 있는 조리대' },
  pot_rail: { name: '냄비 걸이 선반', icon: '🍳', price: 800, desc: '양념통 선반 아래 냄비·프라이팬·국자 · 벽 앞에 놓아요' },
  pantry_shelf: { name: '식료품 선반', icon: '🥫', price: 1300, desc: '알록달록 병·통조림·상자가 가득한 선반' },
  soda_bottle: { name: '오렌지 음료', icon: '🧃', price: 120, desc: '큰 페트병 오렌지 음료' },
  red_stool: { name: '빨간 방석 스툴', icon: '🪑', price: 350, desc: '빨간 방석을 얹은 동그란 스툴 · 앉을 수 있어요' },
  birdcage: { name: '새장', icon: '🐦', price: 900, desc: '둥근 지붕 새장 · 작은 새가 콩콩' },
  hanging_plant: { name: '걸이 화분', icon: '🌿', price: 400, desc: '벽 고리에 건 늘어지는 화분 · 벽 앞에 놓아요' },
};
Object.keys(HOME_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, HOME_CATALOG[id]); });
Object.assign(SEAT_TYPES, {
  futon: { seats: [0], y: 0.32, lie: true, lieRot: true },
  red_stool: { seats: [0], y: 0.52 },
});
Object.assign(FURN_FOOT, {
  futon: [0.5, 0.95], crt_tv: [0.75, 0.32], ac_outdoor: [0.45, 0.22], big_leaf_plant: [0.25, 0.25], washer_top: [0.36, 0.34],
  washer_drum: [0.36, 0.34], wash_tub: [0.3, 0.3], shoji_screen: [0.75, 0.22], news_bundle: [0.25, 0.2], rice_cooker: [0.36, 0.3],
  home_stove: [0.42, 0.34], sink_board: [0.95, 0.34], pantry_shelf: [0.6, 0.24], soda_bottle: [0.1, 0.1], red_stool: [0.22, 0.22], birdcage: [0.32, 0.32],
});
['noren', 'dried_flowers', 'pot_rail', 'hanging_plant', 'photo_album', 'snack_bag', 'sandals', 'film_camera'].forEach((t) => FURN_PASS.add(t));
FURNITURE_SETS.push(
  { id: 'showa_room', icon: '🛏️', name: '다다미 방 세트', items: ['futon', 'crt_tv', 'ac_outdoor', 'big_leaf_plant', 'film_camera', 'photo_album', 'snack_bag', 'noren', 'dried_flowers'], b: 3000 },
  { id: 'showa_laundry', icon: '🧺', name: '빨래 코너 세트', items: ['washer_top', 'washer_drum', 'wash_tub', 'shoji_screen', 'news_bundle', 'sandals'], b: 2200 },
  { id: 'showa_kitchen', icon: '🍚', name: '가정집 주방 세트', items: ['rice_cooker', 'home_stove', 'sink_board', 'pot_rail', 'pantry_shelf', 'soda_bottle', 'red_stool', 'birdcage', 'hanging_plant'], b: 3500 },
);
WALL_STYLES.push(
  { id: 'shoji2', name: '장지문', color: 0xf3eee2, pattern: 'shoji', accent: '#b8874f' },
  { id: 'plaster_green', name: '연두 회벽', color: 0xdfe3c8, pattern: 'plaster', accent: '#c9cfab' },
  { id: 'plaster_beige', name: '베이지 회벽', color: 0xe8dcc6, pattern: 'plaster', accent: '#d4c4a6' },
  { id: 'diamond_flower', name: '마름모 꽃무늬', color: 0xf8ecec, pattern: 'diamond', accent: '#d98a96' },
  { id: 'rose_vine', name: '장미 덩굴', color: 0xf2e6d2, pattern: 'rosevine', accent: '#c7606a' },
  { id: 'kitchen_tile', name: '하얀 주방 타일', color: 0xf4f4ef, pattern: 'tile', accent: '#cfd3cc' },
  { id: 'vplank', name: '세로 나무 판자', color: 0xc99a64, pattern: 'vplank', accent: '#a97b48' },
  { id: 'retro70', name: '레트로 동그라미', color: 0xf3e2b8, pattern: 'retro', accent: '#e08a3c' },
);
FLOOR_STYLES.push(
  { id: 'cushion_floor', name: '쿠션 플로어', color: 0xe7e0cf, pattern: 'smallcheck', accent: '#d2c6aa' },
  { id: 'tatami_big', name: '연두 다다미', color: 0xbfc98e, pattern: 'tatami', accent: '#8e9a5a' },
);
// 새 벽지 무늬 (systems/house-interior.js getPatternTexture가 부름)
function homePatternDraw(ctx, style) {
  const A = style.accent;
  ctx.fillStyle = A; ctx.strokeStyle = A;
  switch (style.pattern) {
    case 'shoji': { // 굵은 나무 틀 + 가는 살 + 아래쪽 나무 띠
      ctx.lineWidth = 2;
      for (let x = 0; x <= 128; x += 21.33) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke(); }
      for (let y = 0; y <= 128; y += 25.6) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke(); }
      ctx.lineWidth = 7;
      [0, 64, 128].forEach((x) => { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke(); });
      ctx.fillRect(0, 118, 128, 10);
      return true;
    }
    case 'plaster': { // 회벽: 잔잔한 얼룩
      for (let i = 0; i < 220; i++) { const x = (i * 53) % 128, y = (i * 97 + (i % 7) * 13) % 128; ctx.globalAlpha = 0.35 + (i % 5) * 0.08; ctx.fillRect(x, y, 2 + (i % 3), 2); }
      ctx.globalAlpha = 1;
      return true;
    }
    case 'diamond': { // 마름모 격자 + 가운데 작은 꽃
      ctx.lineWidth = 2; ctx.globalAlpha = 0.55;
      for (let k = -128; k <= 128; k += 32) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + 128, 128); ctx.stroke(); ctx.beginPath(); ctx.moveTo(k + 128, 0); ctx.lineTo(k, 128); ctx.stroke(); }
      ctx.globalAlpha = 1;
      for (let y = 0; y < 128; y += 32) for (let x = 16; x < 128; x += 32) {
        const cx = x, cy = y + 16;
        for (let a = 0; a < 4; a++) { const ang = a * Math.PI / 2; ctx.beginPath(); ctx.arc(cx + Math.cos(ang) * 4, cy + Math.sin(ang) * 4, 3, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = '#5f8a4a'; ctx.fillRect(cx - 1, cy - 1, 2, 2); ctx.fillStyle = A;
      }
      return true;
    }
    case 'rosevine': { // 장미 덩굴
      ctx.lineWidth = 2; ctx.strokeStyle = '#7d9a5a';
      for (let x = 16; x < 128; x += 64) { ctx.beginPath(); for (let y = 0; y <= 128; y += 4) { const xx = x + Math.sin(y / 128 * Math.PI * 2) * 10; if (y) ctx.lineTo(xx, y); else ctx.moveTo(xx, y); } ctx.stroke(); }
      [[22, 20], [86, 52], [14, 84], [80, 112]].forEach(([x, y]) => {
        ctx.fillStyle = A; ctx.beginPath(); ctx.arc(x, y, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e48a92'; ctx.beginPath(); ctx.arc(x - 1, y - 1, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#7d9a5a'; ctx.beginPath(); ctx.ellipse(x + 9, y + 4, 5, 2.5, 0.6, 0, Math.PI * 2); ctx.fill();
      });
      return true;
    }
    case 'tile': { ctx.lineWidth = 2; for (let i = 0; i <= 128; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke(); ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke(); } return true; }
    case 'vplank': {
      ctx.lineWidth = 2;
      for (let x = 0; x < 128; x += 16) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 128); ctx.stroke(); ctx.globalAlpha = 0.25; ctx.fillRect(x + 6, ((x * 7) % 90) + 10, 2, 10); ctx.globalAlpha = 1; }
      return true;
    }
    case 'retro': { // 70년대 겹동그라미
      for (let y = 16; y < 128; y += 32) for (let x = 16; x < 128; x += 32) {
        const ox = ((y - 16) / 32) % 2 ? 16 : 0;
        ctx.fillStyle = A; ctx.beginPath(); ctx.arc(x + ox, y, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f6c46a'; ctx.beginPath(); ctx.arc(x + ox, y, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#a65a2a'; ctx.beginPath(); ctx.arc(x + ox, y, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      return true;
    }
    case 'smallcheck': { for (let y = 0; y < 128; y += 16) for (let x = 0; x < 128; x += 16) if (((x + y) / 16) % 2 === 0) ctx.fillRect(x, y, 16, 16); return true; }
  }
  return false;
}

// ---------------------------------------------------------------- 모양
function homeBuildMesh(type) {
  if (!HOME_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 12);
  const Sp = (r, a, b, ...rest) => new THREE.SphereGeometry(r, a || 12, b || 8, ...rest);
  const anim = (obj, fn) => { INTD.anim.push({ obj, fn }); };
  const WHITE = 0xf4f3ee, OFF = 0xe6e3da, WOOD = 0xc9975f, WOOD_D = 0x8a5f35, STEEL = 0xbfc4ca, DARK = 0x2e2f33;
  const steam = (x, y, z, period) => { // 김: 작은 흰 구슬이 올라가며 사라짐
    const s = M(Sp(0.05, 6, 4), intMat(0xffffff, { transparent: true, opacity: 0.6 }), x, y, z);
    anim(s, (o, t) => { const k = ((t + x * 3) % period) / period; o.position.y = y + k * 0.5; o.position.x = x + Math.sin(t * 2) * 0.03; o.scale.setScalar(0.6 + k * 1.4); o.material.opacity = 0.55 * (1 - k); });
  };
  switch (type) {
    // ---------------- 다다미 방
    case 'futon': {
      M(Bx(1.0, 0.16, 2.0), WHITE, 0, 0.08, 0); // 요
      const quilt = intCanvas('futonq', 32, 32, (x) => { x.fillStyle = '#c9b48e'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#a8916a'; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if ((i + j) % 2) x.fillRect(i * 6 + 1, j * 6 + 1, 3, 3); });
      const q = M(Bx(0.98, 0.16, 1.3), intTexMat({ map: quilt }), 0, 0.24, 0.3); q.scale.set(1, 1, 1);
      M(Bx(1.02, 0.12, 0.25), WHITE, 0, 0.25, 0.92); // 이불 끝 접힘
      const pil = M(Sp(0.2, 12, 8), 0xd9c7a2, 0, 0.24, -0.72); pil.scale.set(1.5, 0.55, 0.8);
      break;
    }
    case 'crt_tv': {
      M(Bx(1.5, 0.42, 0.6), WOOD, 0, 0.21, 0);
      [-0.36, 0.36].forEach((x) => { M(Bx(0.68, 0.3, 0.02), 0xe8dcc4, x, 0.2, 0.305); M(Bx(0.18, 0.03, 0.02), WOOD_D, x, 0.28, 0.32); });
      M(Bx(1.52, 0.04, 0.62), 0xd9ab72, 0, 0.44, 0);
      // 브라운관 TV
      M(Bx(0.78, 0.66, 0.6), DARK, -0.15, 0.8, -0.02);
      M(Bx(0.6, 0.55, 0.4), DARK, -0.15, 0.78, -0.35);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.44), makeMatUnique(0x9fd2f0, { emissive: 0x3a6a8a, emissiveIntensity: 0.6 }));
      scr.position.set(-0.2, 0.84, 0.285); g.add(scr);
      M(Bx(0.1, 0.44, 0.02), 0x46474c, 0.16, 0.84, 0.285);
      [0.72, 0.8, 0.9].forEach((y) => M(Cy(0.02, 0.02, 0.02, 8), 0xbfc4ca, 0.16, y, 0.3).rotation.x = Math.PI / 2);
      const cols = [0x9fd2f0, 0xf2c48a, 0xa8e0a0, 0xf0a0b8, 0xd8d0f0];
      anim(scr, (o, t) => { const i = Math.floor(t / 2.6) % cols.length; o.material.color.setHex(cols[i]); o.material.emissive.setHex(cols[i]); o.material.emissiveIntensity = 0.45 + Math.sin(t * 30) * 0.03; });
      M(Bx(0.36, 0.14, 0.24), 0x3a3b40, 0.45, 0.53, 0.05); // 비디오 데크
      break;
    }
    case 'ac_outdoor': {
      M(Bx(0.9, 0.62, 0.4), WHITE, 0, 0.36, 0);
      [-0.36, 0.36].forEach((x) => M(Bx(0.08, 0.05, 0.42), 0x9aa0a8, x, 0.025, 0));
      M(Cy(0.24, 0.24, 0.02, 20), 0xcfd2d6, -0.15, 0.36, 0.21).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) M(new THREE.TorusGeometry(0.06 + i * 0.05, 0.008, 4, 20), 0x7d8288, -0.15, 0.36, 0.225);
      const fan = new THREE.Group(); fan.position.set(-0.15, 0.36, 0.2); g.add(fan);
      for (let i = 0; i < 3; i++) { const b = M(Bx(0.07, 0.2, 0.01), 0x9aa0a8, 0, 0.09, 0, new THREE.Group()); b.parent.rotation.z = i * 2.09; fan.add(b.parent); }
      anim(fan, (o, t) => { o.rotation.z = t * 6; });
      for (let i = 0; i < 6; i++) M(Bx(0.22, 0.015, 0.01), 0xb7bcc2, 0.28, 0.18 + i * 0.07, 0.205);
      break;
    }
    case 'big_leaf_plant': {
      M(Cy(0.2, 0.15, 0.36, 12), 0x5a4636, 0, 0.18, 0);
      M(Cy(0.19, 0.19, 0.02, 12), 0x3a2a1e, 0, 0.36, 0);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.9, h = 0.7 + (i % 3) * 0.25, lean = 0.35 + (i % 2) * 0.2;
        const st = M(Cy(0.012, 0.015, h, 4), 0x4f7a3a, Math.sin(a) * lean * 0.3, 0.36 + h / 2, Math.cos(a) * lean * 0.3); st.rotation.set(Math.cos(a) * lean, 0, -Math.sin(a) * lean);
        const lf = M(Sp(0.2, 8, 6), i % 2 ? 0x4f8a42 : 0x3f7a36, Math.sin(a) * lean * 0.75, 0.36 + h, Math.cos(a) * lean * 0.75); lf.scale.set(0.45, 0.12, 1.1); lf.rotation.y = a; lf.rotation.x = -0.4;
      }
      break;
    }
    case 'film_camera': {
      const c = new THREE.Group(); c.position.y = 0.09; c.rotation.y = 0.3; g.add(c);
      M(Bx(0.32, 0.17, 0.12), STEEL, 0, 0, 0, c); M(Bx(0.32, 0.08, 0.125), 0x3a2a22, 0, -0.045, 0, c);
      M(Cy(0.06, 0.07, 0.1, 14), DARK, 0, 0, 0.1, c).rotation.x = Math.PI / 2;
      M(Cy(0.045, 0.045, 0.02, 14), 0x6a8aa8, 0, 0, 0.155, c).rotation.x = Math.PI / 2;
      M(Bx(0.06, 0.04, 0.05), DARK, 0.1, 0.1, 0, c); M(Cy(0.02, 0.02, 0.03, 8), STEEL, -0.1, 0.1, 0, c);
      const strap = M(new THREE.TorusGeometry(0.2, 0.012, 4, 16, Math.PI), 0x7a4a2a, 0, -0.06, -0.15); strap.rotation.x = -Math.PI / 2;
      break;
    }
    case 'photo_album': {
      const al = new THREE.Group(); al.rotation.y = -0.25; g.add(al);
      [-1, 1].forEach((s) => { const p = M(Bx(0.36, 0.03, 0.48), 0x9a6a3e, s * 0.18, 0.015, 0, al); p.rotation.z = s * -0.05; M(Bx(0.32, 0.01, 0.44), 0xfbf4e2, s * 0.18, 0.035, 0, al); });
      [[-0.26, -0.1, 0xb8d8e8], [-0.12, 0.1, 0xf0c8a0], [0.14, -0.1, 0xc8e0b0], [0.26, 0.12, 0xf0b8c0]].forEach(([x, z, c]) => M(Bx(0.11, 0.012, 0.14), c, x, 0.045, z, al));
      break;
    }
    case 'snack_bag': {
      const bag = M(Bx(0.3, 0.06, 0.4), 0x7a3a22, 0, 0.05, 0); bag.rotation.set(0.15, 0.6, 0.2);
      M(Bx(0.2, 0.065, 0.14), 0xf2c94c, 0.03, 0.06, 0.05, bag);
      [[-0.22, 0.25], [-0.32, 0.16], [-0.15, 0.36], [-0.3, 0.34]].forEach(([x, z]) => { const c = M(Cy(0.05, 0.05, 0.02, 10), 0xc98d4a, x, 0.01, z); M(Sp(0.008, 4, 3), 0x4a2a16, 0.01, 0.012, 0, c); });
      break;
    }
    case 'noren': {
      const W = new THREE.Group(); W.position.set(0, 0, -0.42); g.add(W);
      M(Cy(0.025, 0.025, 1.3, 8), WOOD_D, 0, 2.35, 0, W).rotation.z = Math.PI / 2;
      const tex = intCanvas('noren', 32, 64, (x) => { x.fillStyle = '#c8ad86'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#9a7a54'; for (let i = 0; i < 6; i++) { x.beginPath(); x.arc(8 + (i % 2) * 16, 8 + i * 10, 4, 0, Math.PI * 2); x.fill(); } x.fillStyle = '#6a8a6a'; x.fillRect(0, 58, 32, 6); });
      [-0.42, 0, 0.42].forEach((x, i) => {
        const p = M(Bx(0.38, 0.85, 0.02), intTexMat({ map: tex }), x, 1.9, 0.02, W);
        for (let k = 0; k < 3; k++) M(new THREE.TorusGeometry(0.03, 0.008, 4, 8), WOOD_D, x - 0.12 + k * 0.12, 2.33, 0.02, W);
        anim(p, (o, t) => { o.rotation.x = Math.sin(t * 1.2 + i) * 0.03; });
      });
      break;
    }
    case 'dried_flowers': {
      const W = new THREE.Group(); W.position.set(0, 1.8, -0.42); g.add(W);
      M(Cy(0.015, 0.015, 0.1, 6), WOOD_D, 0, 0.2, 0.02, W).rotation.x = Math.PI / 2;
      M(Cy(0.04, 0.03, 0.08, 8), 0xc9a86a, 0, 0.12, 0.05, W);
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.12;
        const st = M(Cy(0.008, 0.008, 0.45, 4), 0x8a9a5a, Math.sin(a) * 0.15, -0.1, 0.06, W); st.rotation.z = a;
        M(Sp(0.045, 6, 4), [0xe8dcc8, 0xd8c0b0, 0xf0e8d8][i % 3], Math.sin(a) * 0.32, -0.33, 0.06, W);
      }
      break;
    }
    // ---------------- 빨래 코너
    case 'washer_top': {
      M(Bx(0.72, 0.85, 0.66), WHITE, 0, 0.425, 0);
      M(Bx(0.72, 0.1, 0.18), OFF, 0, 0.9, -0.24);
      [0x6aa0d8, 0xf2c94c, 0xe86a6a].forEach((c, i) => M(Bx(0.06, 0.02, 0.03), c, -0.2 + i * 0.1, 0.955, -0.2));
      M(Cy(0.26, 0.26, 0.02, 20), 0x9aa0a8, 0, 0.86, 0.06);
      M(Cy(0.22, 0.22, 0.03, 20), 0x3a3d42, 0, 0.865, 0.06);
      const lid = new THREE.Group(); lid.position.set(0, 0.86, -0.14); lid.rotation.x = -1.2; g.add(lid);
      M(Bx(0.68, 0.03, 0.46), 0xe8e6e0, 0, 0, 0.23, lid);
      M(Bx(0.3, 0.02, 0.2), 0x9fb8c8, 0, 0.02, 0.23, lid);
      break;
    }
    case 'washer_drum': {
      M(Bx(0.72, 0.9, 0.66), WHITE, 0, 0.45, 0);
      M(Bx(0.7, 0.12, 0.02), OFF, 0, 0.8, 0.335);
      M(Cy(0.05, 0.05, 0.02, 10), 0x9aa0a8, 0.22, 0.8, 0.345).rotation.x = Math.PI / 2;
      M(new THREE.TorusGeometry(0.24, 0.04, 8, 24), 0xcfd3d8, 0, 0.4, 0.34);
      M(Cy(0.21, 0.21, 0.02, 24), intMat(0x5a6a78, { transparent: true, opacity: 0.75 }), 0, 0.4, 0.33).rotation.x = Math.PI / 2;
      const drum = new THREE.Group(); drum.position.set(0, 0.4, 0.3); g.add(drum);
      [[0.08, 0.02, 0xe86a6a], [-0.06, 0.07, 0xf2f0e8], [0.0, -0.09, 0x6aa0d8]].forEach(([x, y, c]) => M(Sp(0.07, 6, 4), c, x, y, -0.04, drum));
      anim(drum, (o, t) => { o.rotation.z = t * 1.4; });
      // 위에 빨래 바구니
      M(Cy(0.26, 0.22, 0.24, 12), 0x9a6a3e, 0, 1.02, 0);
      for (let i = 0; i < 3; i++) M(new THREE.TorusGeometry(0.25 - i * 0.015, 0.012, 4, 16), 0x7a4f2c, 0, 0.94 + i * 0.07, 0).rotation.x = Math.PI / 2;
      M(Sp(0.18, 8, 6), 0xf4f0e6, 0, 1.12, 0).scale.set(1, 0.4, 1);
      M(Sp(0.08, 6, 4), 0x8ac0e0, 0.08, 1.16, 0.05);
      const handle = M(new THREE.TorusGeometry(0.2, 0.015, 4, 12, Math.PI), 0x7a4f2c, 0, 1.14, 0); handle.rotation.y = Math.PI / 2;
      break;
    }
    case 'wash_tub': {
      M(Cy(0.3, 0.26, 0.3, 16), 0xb07a46, 0, 0.15, 0);
      [0.06, 0.24].forEach((y) => M(new THREE.TorusGeometry(0.29, 0.018, 4, 20), 0x7a7d82, 0, y, 0).rotation.x = Math.PI / 2);
      const tw = M(Sp(0.22, 8, 6), 0xf6f2e8, 0, 0.3, 0); tw.scale.set(1.1, 0.45, 1);
      M(Bx(0.2, 0.02, 0.1), 0xf6f2e8, 0.22, 0.3, 0.05).rotation.z = -0.6;
      break;
    }
    case 'shoji_screen': {
      const tex = intCanvas('shojiP', 32, 64, (x) => { x.fillStyle = '#f4efe2'; x.fillRect(0, 0, 32, 64); x.fillStyle = '#c69a62'; for (let i = 0; i <= 32; i += 10.6) x.fillRect(i, 0, 1.5, 64); for (let j = 0; j <= 64; j += 10.6) x.fillRect(0, j, 32, 1.5); x.fillRect(0, 0, 3, 64); x.fillRect(29, 0, 3, 64); x.fillRect(0, 0, 32, 3); x.fillRect(0, 60, 32, 4); });
      const pm = intTexMat({ map: tex, side: THREE.DoubleSide });
      [[-0.48, 0.5], [0, -0.5], [0.48, 0.5]].forEach(([x, r], i) => {
        const p = new THREE.Group(); p.position.set(x, 0, i === 1 ? -0.08 : 0.08); p.rotation.y = r * 0.6; g.add(p);
        M(Bx(0.5, 1.5, 0.04), pm, 0, 0.8, 0, p);
        [-0.25, 0.25].forEach((dx) => M(Bx(0.04, 1.56, 0.06), 0xd9ab72, dx, 0.8, 0, p));
        M(Bx(0.54, 0.05, 0.06), 0xd9ab72, 0, 1.56, 0, p); M(Bx(0.54, 0.05, 0.06), 0xd9ab72, 0, 0.05, 0, p);
      });
      break;
    }
    case 'news_bundle': {
      for (let i = 0; i < 6; i++) { const n = M(Bx(0.42, 0.045, 0.32), i % 2 ? 0xe8e2d4 : 0xddd6c6, (i % 3 - 1) * 0.01, 0.025 + i * 0.045, 0); n.rotation.y = (i % 2) * 0.05; M(Bx(0.3, 0.046, 0.04), 0x8a8a8a, 0, 0, -0.08, n); }
      [-0.1, 0.1].forEach((x) => M(Bx(0.015, 0.3, 0.34), 0xd0b080, x, 0.14, 0));
      M(Bx(0.44, 0.3, 0.015), 0xd0b080, 0, 0.14, 0);
      break;
    }
    case 'sandals': {
      [[-0.1, 0.1], [0.1, -0.15]].forEach(([x, r]) => {
        const s = new THREE.Group(); s.position.set(x, 0, 0); s.rotation.y = r; g.add(s);
        M(Bx(0.13, 0.04, 0.32), 0x8a5a33, 0, 0.02, 0, s);
        [-0.05, 0.06].forEach((z) => M(Bx(0.14, 0.03, 0.04), 0x5a3a22, 0, 0.055, z, s));
      });
      break;
    }
    // ---------------- 가정집 주방
    case 'rice_cooker': {
      M(Bx(0.7, 0.8, 0.56), WHITE, 0, 0.4, 0);
      [0.62, 0.38, 0.14].forEach((y) => { M(Bx(0.64, 0.2, 0.02), OFF, 0, y, 0.285); M(Sp(0.025, 6, 4), 0xc9a870, 0, y, 0.3); });
      M(Bx(0.72, 0.03, 0.58), 0xf8f7f2, 0, 0.815, 0);
      // 밥솥
      const rc = M(Sp(0.22, 16, 10), 0xe8e2d4, 0, 0.98, 0); rc.scale.set(1, 0.72, 1);
      M(Cy(0.2, 0.22, 0.08, 16), 0xe8e2d4, 0, 0.88, 0);
      M(Cy(0.08, 0.08, 0.01, 14), 0xa8a8a0, 0, 1.135, 0.02);
      M(Bx(0.16, 0.06, 0.02), 0x7a8a7a, 0, 0.92, 0.215);
      M(Bx(0.08, 0.04, 0.05), 0xd0ccc0, 0, 1.0, 0.2);
      steam(0, 1.15, 0.02, 3.5);
      break;
    }
    case 'home_stove': {
      M(Bx(0.8, 0.86, 0.66), WHITE, 0, 0.43, 0);
      M(Bx(0.62, 0.4, 0.02), DARK, 0, 0.38, 0.335);
      M(Bx(0.5, 0.03, 0.04), STEEL, 0, 0.64, 0.36);
      for (let i = 0; i < 5; i++) M(Cy(0.03, 0.03, 0.03, 8), DARK, -0.28 + i * 0.14, 0.76, 0.34).rotation.x = Math.PI / 2;
      M(Bx(0.82, 0.03, 0.68), 0xd8d8d4, 0, 0.875, 0);
      [[-0.18, -0.14], [0.18, -0.14], [-0.18, 0.14], [0.18, 0.14]].forEach(([x, z]) => { M(Cy(0.11, 0.11, 0.02, 12), DARK, x, 0.895, z); M(new THREE.TorusGeometry(0.08, 0.012, 4, 12), 0x5a5a5a, x, 0.91, z).rotation.x = Math.PI / 2; });
      const flame = M(Cy(0.08, 0.05, 0.02, 10), intGlowMat(0x5aa0ff, 0.3), 0.18, 0.905, 0.14);
      anim(flame, (o, t) => { o.scale.setScalar(0.85 + Math.sin(t * 12) * 0.12); });
      // 큰 들통 + 김
      M(Cy(0.2, 0.19, 0.42, 16), STEEL, -0.16, 1.12, -0.1);
      M(Cy(0.205, 0.205, 0.02, 16), 0xd8dce0, -0.16, 1.335, -0.1);
      M(Sp(0.03, 6, 4), DARK, -0.16, 1.36, -0.1);
      [-0.37, 0.05].forEach((x) => M(Bx(0.05, 0.03, 0.08), STEEL, x, 1.25, -0.1));
      steam(-0.12, 1.38, -0.1, 2.6); steam(-0.2, 1.38, -0.06, 3.1);
      M(Bx(0.8, 0.12, 0.06), WHITE, 0, 0.95, -0.31);
      break;
    }
    case 'sink_board': {
      M(Bx(1.9, 0.86, 0.66), WHITE, 0, 0.43, 0);
      [-0.66, -0.22, 0.22, 0.66].forEach((x) => { M(Bx(0.42, 0.72, 0.02), OFF, x, 0.42, 0.335); M(Bx(0.1, 0.02, 0.02), 0xb7bcc2, x, 0.72, 0.35); });
      M(Bx(1.94, 0.05, 0.7), 0x8a8e94, 0, 0.885, 0); // 스테인리스 상판
      M(Bx(0.6, 0.06, 0.42), 0x6a6e74, 0.5, 0.88, 0.02); // 싱크 구멍
      const fa = M(Cy(0.02, 0.02, 0.32, 6), STEEL, 0.5, 1.06, -0.24); M(Cy(0.018, 0.018, 0.18, 6), STEEL, 0.5, 1.21, -0.16).rotation.x = Math.PI / 2;
      M(Bx(0.06, 0.03, 0.04), STEEL, 0.6, 0.94, -0.26);
      // 도마 · 당근 · 칼 · 그릇
      M(Bx(0.5, 0.04, 0.32), 0xe8c88e, -0.25, 0.93, 0.05);
      [[-0.32, 0.02], [-0.2, 0.08]].forEach(([x, z]) => { const c = M(Cy(0.03, 0.005, 0.2, 6), 0xe8702c, x, 0.97, z); c.rotation.z = Math.PI / 2; M(Sp(0.03, 5, 4), 0x5a9a3a, x - 0.11, 0.97, z); });
      M(Bx(0.18, 0.01, 0.04), 0xd8dce0, -0.08, 0.955, 0.12); M(Bx(0.08, 0.02, 0.035), 0x2e2a28, -0.2, 0.955, 0.13);
      const bowl = M(Sp(0.13, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), intMat(0xf4f0e8, { side: THREE.DoubleSide }), -0.7, 1.04, 0.02); bowl.scale.set(1, 0.7, 1);
      M(Cy(0.1, 0.1, 0.02, 12), 0xe86a6a, -0.7, 0.92, 0.02);
      // 식기 건조대
      const rack = new THREE.Group(); rack.position.set(0.85, 0.91, -0.05); g.add(rack);
      M(Bx(0.36, 0.02, 0.3), 0xc8ccd0, 0, 0, 0, rack);
      for (let i = 0; i < 5; i++) M(Bx(0.01, 0.12, 0.3), 0xc8ccd0, -0.16 + i * 0.08, 0.06, 0, rack);
      [-0.1, -0.02, 0.06].forEach((x, i) => { const pl = M(Cy(0.11, 0.11, 0.015, 14), [0xffffff, 0xd8e8f8, 0xffffff][i], x, 0.12, 0, rack); pl.rotation.z = Math.PI / 2; });
      M(Cy(0.045, 0.04, 0.1, 8), 0xf0e6d8, 0.13, 0.07, 0.07, rack);
      break;
    }
    case 'pot_rail': {
      const W = new THREE.Group(); W.position.set(0, 0, -0.38); g.add(W);
      M(Bx(1.2, 0.05, 0.24), WOOD, 0, 2.05, 0, W);
      [-0.5, 0.5].forEach((x) => M(Bx(0.04, 0.16, 0.18), WOOD_D, x, 1.96, -0.02, W));
      [[-0.4, 0xd8a050], [-0.24, 0xc84a3a], [-0.08, 0x7a5a3a], [0.1, 0xe8d8b0], [0.3, 0xa8c858]].forEach(([x, c]) => { M(Cy(0.05, 0.05, 0.13, 10), intMat(c, { transparent: true, opacity: 0.85 }), x, 2.14, 0.02, W); M(Cy(0.052, 0.052, 0.03, 10), 0xd8d0c0, x, 2.22, 0.02, W); });
      M(Cy(0.012, 0.012, 1.1, 6), STEEL, 0, 1.86, 0.06, W).rotation.z = Math.PI / 2;
      // 냄비 · 프라이팬 · 국자 · 뒤집개 · 머그
      const pan = new THREE.Group(); pan.position.set(0.15, 1.6, 0.06); W.add(pan);
      M(Cy(0.16, 0.14, 0.04, 16), 0x2e2f33, 0, 0, 0, pan).rotation.x = Math.PI / 2;
      M(Bx(0.035, 0.24, 0.02), 0x2e2f33, 0, 0.2, 0, pan);
      const pot = new THREE.Group(); pot.position.set(-0.2, 1.62, 0.06); W.add(pot);
      M(Cy(0.15, 0.15, 0.06, 16), 0xd8d0b8, 0, 0, 0, pot).rotation.x = Math.PI / 2;
      M(Bx(0.03, 0.2, 0.02), 0x8a6a4a, 0, 0.18, 0, pot);
      [[0.38, 0x9aa0a8], [0.48, 0x2e2f33]].forEach(([x, c], i) => { M(Bx(0.02, 0.3, 0.01), c, x, 1.7, 0.06, W); if (i) M(Bx(0.07, 0.08, 0.01), c, x, 1.53, 0.06, W); else M(Sp(0.04, 6, 4), c, x, 1.54, 0.08, W); });
      M(Cy(0.04, 0.035, 0.08, 10), 0xffffff, -0.42, 1.78, 0.08, W); M(new THREE.TorusGeometry(0.025, 0.008, 4, 8), 0xffffff, -0.37, 1.78, 0.08, W);
      break;
    }
    case 'pantry_shelf': {
      M(Bx(1.2, 1.9, 0.04), 0xe0c79a, 0, 0.95, -0.22);
      [-0.58, 0.58].forEach((x) => M(Bx(0.04, 1.9, 0.46), WOOD, x, 0.95, 0));
      [0.04, 0.5, 0.95, 1.4, 1.86].forEach((y) => M(Bx(1.16, 0.04, 0.46), WOOD, 0, y, 0));
      // 맨 위: 알록달록 병
      [0xe8702c, 0xd8342c, 0xf2c94c, 0x6aa04a, 0xe8a0b0, 0xd85a2c, 0x8ac0e0].forEach((c, i) => { const x = -0.48 + i * 0.16; M(Cy(0.045, 0.05, 0.26, 8), intMat(c, { transparent: true, opacity: 0.9 }), x, 1.55, 0.02); M(Cy(0.02, 0.02, 0.05, 6), 0xffffff, x, 1.71, 0.02); });
      // 통조림 · 병조림
      [[-0.42, 0xe84a3a], [-0.28, 0x4a8ad8], [-0.14, 0xe84a3a]].forEach(([x, c]) => { M(Cy(0.06, 0.06, 0.12, 10), c, x, 1.03, 0.04); M(Cy(0.06, 0.06, 0.12, 10), c, x, 1.15, 0.04); });
      [[0.1, 0xc87a3a], [0.26, 0xa8b858], [0.42, 0xd8a840]].forEach(([x, c]) => { M(Cy(0.07, 0.07, 0.16, 10), intMat(c, { transparent: true, opacity: 0.85 }), x, 1.05, 0.03); M(Cy(0.072, 0.072, 0.04, 10), 0xc8c0b0, x, 1.15, 0.03); });
      // 상자들
      [[-0.32, 0.65, 0.42, 0.26, 0xe8702c], [0.18, 0.62, 0.34, 0.2, 0x5aa890], [0.2, 0.76, 0.3, 0.08, 0x4a8ad8], [-0.24, 0.2, 0.5, 0.28, 0xd8342c], [0.3, 0.18, 0.36, 0.24, 0xf2c94c]].forEach(([x, y, w, h, c]) => { M(Bx(w, h, 0.32), c, x, y, 0.02); M(Bx(w * 0.6, h * 0.4, 0.01), 0xfff4d8, x, y, 0.185); });
      break;
    }
    case 'soda_bottle': {
      const pts = [[0, 0], [0.09, 0], [0.1, 0.04], [0.1, 0.32], [0.06, 0.42], [0.035, 0.48], [0.035, 0.52], [0, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
      M(new THREE.LatheGeometry(pts, 14), intMat(0xf08a2c, { transparent: true, opacity: 0.88 }), 0, 0, 0);
      M(Cy(0.102, 0.102, 0.12, 14), 0xf6f0e0, 0, 0.2, 0);
      M(Cy(0.04, 0.04, 0.04, 10), 0xf0f0f0, 0, 0.54, 0);
      break;
    }
    case 'red_stool': {
      M(Cy(0.2, 0.22, 0.04, 16), 0xb7bcc2, 0, 0.42, 0);
      [0, 2.09, 4.18].forEach((a) => { const l = M(Cy(0.018, 0.018, 0.46, 6), 0xb7bcc2, Math.sin(a) * 0.15, 0.21, Math.cos(a) * 0.15); l.rotation.set(Math.cos(a) * 0.15, 0, -Math.sin(a) * 0.15); });
      M(new THREE.TorusGeometry(0.15, 0.01, 4, 16), 0xb7bcc2, 0, 0.16, 0).rotation.x = Math.PI / 2;
      const cu = M(Cy(0.22, 0.22, 0.09, 16), 0xc0392b, 0, 0.48, 0); cu.scale.set(1, 1, 1);
      M(Sp(0.22, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), 0xc0392b, 0, 0.52, 0).scale.set(1, 0.25, 1);
      break;
    }
    case 'birdcage': {
      M(Cy(0.3, 0.32, 0.05, 18), 0x7a4a2a, 0, 0.025, 0);
      const bars = 14;
      for (let i = 0; i < bars; i++) { const a = (i / bars) * Math.PI * 2; M(Cy(0.008, 0.008, 0.55, 4), 0x9a5a2a, Math.sin(a) * 0.28, 0.32, Math.cos(a) * 0.28); }
      const dome = M(Sp(0.28, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), intMat(0x9a5a2a, { wireframe: true }), 0, 0.6, 0); dome.scale.set(1, 0.8, 1);
      [0.2, 0.6].forEach((y) => M(new THREE.TorusGeometry(0.28, 0.012, 4, 20), 0x7a4a2a, 0, y, 0).rotation.x = Math.PI / 2);
      M(new THREE.TorusGeometry(0.07, 0.015, 6, 12), 0x7a4a2a, 0, 0.92, 0);
      M(Cy(0.008, 0.008, 0.4, 4), 0xb08a5a, 0, 0.3, 0).rotation.z = Math.PI / 2;
      const bird = new THREE.Group(); bird.position.set(0, 0.32, 0); g.add(bird);
      const bd = M(Sp(0.06, 8, 6), 0xf2d84a, 0, 0.05, 0, bird); bd.scale.set(0.9, 0.9, 1.2);
      M(Sp(0.04, 8, 6), 0xf2d84a, 0, 0.1, 0.05, bird);
      M(new THREE.ConeGeometry(0.015, 0.03, 4), 0xe8902c, 0, 0.1, 0.095, bird).rotation.x = Math.PI / 2;
      M(Bx(0.04, 0.01, 0.06), 0x8ac06a, 0, 0.05, -0.08, bird);
      anim(bird, (o, t) => { const k = (t * 0.7) % 1; o.position.y = 0.32 + (k > 0.85 ? Math.sin((k - 0.85) / 0.15 * Math.PI) * 0.04 : 0); o.rotation.y = Math.floor(t * 0.7) % 2 ? 0.6 : -0.5; });
      break;
    }
    case 'hanging_plant': {
      const W = new THREE.Group(); W.position.set(0, 0, -0.38); g.add(W);
      M(Bx(0.04, 0.04, 0.3), 0x2e2f33, 0, 2.2, 0.1, W);
      M(Cy(0.006, 0.006, 0.4, 4), 0x2e2f33, 0, 1.98, 0.24, W);
      M(Sp(0.12, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), intMat(0xf4f0e8, { side: THREE.DoubleSide }), 0, 1.8, 0.24, W);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05, len = 0.25 + (i % 3) * 0.12;
        for (let k = 0; k < 4; k++) M(Sp(0.035, 5, 4), k % 2 ? 0x5a9a4a : 0x6fb04a, Math.sin(a) * (0.1 + k * 0.02), 1.78 - k * len / 4, 0.24 + Math.cos(a) * (0.1 + k * 0.02), W);
        if (i % 2) { const pod = M(Sp(0.03, 5, 4), 0xd8d040, Math.sin(a) * 0.16, 1.7 - len, 0.24 + Math.cos(a) * 0.16, W); pod.scale.set(0.7, 1.6, 0.7); }
      }
      break;
    }
  }
  return g;
}
