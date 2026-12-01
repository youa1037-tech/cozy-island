// ============================================================================
// [🌙 별밤 서재 세트] 18종 + 책장 벽지 · 짙은 헤링본 바닥
//
//  큰 초승달 조명 · 큰 별 조명 · 진주 나무 조명 · 플라즈마 볼(번개가 일렁) · 벽돌 벽난로(불꽃)
//  키 큰 서재 책장 · 책 탑 · 통나무 테이블 · 곡목 의자(앉기) · 별무늬 쿠션 · 흰 털 러그
//  통나무 별 침대(눕기) · 앤티크 서랍장(빨간 초 · 리본) · 황금 전갈 장식 · 놋쇠 천칭 · 별밤 창문(벽)
//  유리 갓 탁상등 · 별무늬 큰 쿠션 소파
//  - 불빛은 저녁·밤에 더 밝아짐 (interior-deco.js INTD)
// ============================================================================
const LIB_CATALOG = {
  crescent_lamp: { name: '큰 초승달 조명', icon: '🌙', price: 2400, desc: '사람 키만 한 초승달 조명 · 밤에 은은하게 빛나요' },
  big_star_lamp: { name: '큰 별 조명', icon: '⭐', price: 1300, desc: '뾰족뾰족 입체 별 모양 조명' },
  pearl_tree_lamp: { name: '진주 나무 조명', icon: '🌳', price: 900, desc: '가지 끝에 동그란 전구가 달린 탁상 조명' },
  plasma_ball: { name: '플라즈마 볼', icon: '🔮', price: 1100, desc: '유리구 속 번개가 일렁이는 램프' },
  brick_fireplace: { name: '벽돌 벽난로', icon: '🔥', price: 2200, desc: '불꽃이 일렁이는 붉은 벽돌 벽난로' },
  library_shelf: { name: '키 큰 서재 책장', icon: '📚', price: 1600, desc: '천장까지 닿는 짙은 원목 책장 · 책이 빼곡' },
  book_tower: { name: '책 탑', icon: '📖', price: 350, desc: '높이 쌓아 올린 낡은 책' },
  log_table: { name: '통나무 테이블', icon: '🪵', price: 800, desc: '반으로 가른 통나무 테이블' },
  ply_chair: { name: '곡목 의자', icon: '🪑', price: 600, desc: '구부린 원목 한 장으로 만든 의자 · 앉을 수 있어요' },
  star_pillow: { name: '별무늬 쿠션', icon: '✨', price: 300, desc: '남색 바탕에 별이 콕콕 박힌 쿠션' },
  fluffy_rug: { name: '흰 털 러그', icon: '☁️', price: 700, desc: '복슬복슬한 동그란 털 러그' },
  star_log_bed: { name: '통나무 별 침대', icon: '🛏️', price: 2300, desc: '통나무 기둥 침대 · 별무늬 이불 · 둘이 누워요' },
  antique_chest: { name: '앤티크 서랍장', icon: '🗄️', price: 1400, desc: '놋쇠 손잡이 서랍장 위 빨간 초와 리본' },
  gold_scorpion: { name: '황금 전갈 장식', icon: '🦂', price: 1500, desc: '받침 위에 올린 반짝이는 전갈 별자리 장식' },
  brass_scale: { name: '놋쇠 천칭', icon: '⚖️', price: 1000, desc: '천칭자리 같은 놋쇠 저울 · 살짝 흔들려요' },
  starry_window: { name: '별밤 창문', icon: '🪟', price: 900, desc: '밤하늘이 비치는 큰 창문 · 벽 앞에 놓아요' },
  glass_desk_lamp: { name: '유리 갓 탁상등', icon: '💡', price: 450, desc: '우윳빛 유리 갓의 작은 등' },
  star_bean_sofa: { name: '별무늬 빈백', icon: '🛋️', price: 900, desc: '폭 기대는 별무늬 빈백 · 앉을 수 있어요' },
};
Object.keys(LIB_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, LIB_CATALOG[id]); });
Object.assign(SEAT_TYPES, {
  ply_chair: { seats: [0], y: 0.48 },
  star_log_bed: { seats: [-0.45, 0.45], y: 0.62, lie: true, lieRot: true, lz: 0.95 },
  star_bean_sofa: { seats: [0], y: 0.42, lz: 0.08 },
});
Object.assign(FURN_FOOT, {
  crescent_lamp: [0.6, 0.35], big_star_lamp: [0.45, 0.45], pearl_tree_lamp: [0.2, 0.2], plasma_ball: [0.2, 0.2], brick_fireplace: [0.85, 0.36],
  library_shelf: [0.75, 0.25], book_tower: [0.22, 0.2], log_table: [0.85, 0.32], ply_chair: [0.24, 0.24], star_log_bed: [1.05, 1.2],
  antique_chest: [0.62, 0.3], gold_scorpion: [0.4, 0.4], brass_scale: [0.25, 0.2], glass_desk_lamp: [0.15, 0.15], star_bean_sofa: [0.4, 0.4],
});
['star_pillow', 'fluffy_rug', 'starry_window'].forEach((t) => FURN_PASS.add(t));
FURNITURE_SETS.push({ id: 'star_library', icon: '🌙', name: '별밤 서재 세트', items: Object.keys(LIB_CATALOG), b: 4500 });
WALL_STYLES.push({ id: 'bookwall', name: '책장 벽지', color: 0x4a3222, pattern: 'books', accent: '#2e1e14' });
FLOOR_STYLES.push({ id: 'dark_herring', name: '짙은 헤링본', color: 0x5a3c26, pattern: 'herring', accent: '#3e2818' });
// 무늬 (house-interior.js → home-deco.js homePatternDraw 뒤에 이어서)
function libPatternDraw(ctx, style) {
  if (style.pattern === 'books') {
    const cols = ['#7a2e2a', '#2e4a6a', '#5a6a3a', '#8a6a3a', '#4a2e4a', '#a8803a', '#3a3a3a', '#8a4a2a'];
    for (let row = 0; row < 4; row++) {
      const y0 = row * 32;
      ctx.fillStyle = '#2e1e14'; ctx.fillRect(0, y0 + 28, 128, 4); // 선반
      let x = 0, i = row * 3;
      while (x < 128) { const w = 4 + ((i * 7) % 5); const h = 18 + ((i * 5) % 8); ctx.fillStyle = cols[i % cols.length]; ctx.fillRect(x, y0 + 28 - h, w - 1, h); ctx.fillStyle = 'rgba(255,230,160,0.35)'; ctx.fillRect(x + 1, y0 + 28 - h + 3, w - 3, 1); x += w; i++; }
    }
    return true;
  }
  if (style.pattern === 'herring') {
    ctx.strokeStyle = style.accent; ctx.lineWidth = 2;
    for (let y = -16; y < 144; y += 16) for (let x = 0; x < 128; x += 32) {
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 16, y + 16); ctx.lineTo(x + 32, y); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + 16, y + 16); ctx.lineTo(x + 16, y + 32); ctx.stroke();
    }
    return true;
  }
  return false;
}

function libBuildMesh(type) {
  if (!LIB_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s, ...rest) => new THREE.CylinderGeometry(a, b, h, s || 12, ...rest);
  const Sp = (r, a, b, ...rest) => new THREE.SphereGeometry(r, a || 12, b || 8, ...rest);
  const anim = (obj, fn) => { INTD.anim.push({ obj, fn }); };
  const DW = 0x4a3020, LOG = 0x8a5a34, LOG_IN = 0xd8a868, BRASS = 0xc8a04a, NAVY = 0x2a2e48;
  const starTex = () => intCanvas('navystar', 32, 32, (x) => { x.fillStyle = '#2a2e48'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#e8d8a0'; [[4, 5], [14, 3], [25, 7], [8, 15], [20, 14], [29, 19], [3, 25], [14, 26], [24, 28]].forEach(([a, b]) => { x.fillRect(a, b - 1, 1, 3); x.fillRect(a - 1, b, 3, 1); }); });
  const bigStar = (r, mat) => { // 입체 별: 가운데 공 + 사방으로 뾰족한 원뿔
    const s = new THREE.Group();
    s.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.55, 0), mat));
    const dirs = [];
    const ico = new THREE.IcosahedronGeometry(1, 0), p = ico.attributes.position;
    const seen = new Set();
    for (let i = 0; i < p.count; i++) { const v = new THREE.Vector3(p.getX(i), p.getY(i), p.getZ(i)).normalize(); const k = v.toArray().map((q) => q.toFixed(2)).join(); if (!seen.has(k)) { seen.add(k); dirs.push(v); } }
    dirs.forEach((d) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r * 0.28, r * 0.75, 5), mat); c.position.copy(d.clone().multiplyScalar(r * 0.75)); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); s.add(c); });
    return s;
  };
  switch (type) {
    case 'crescent_lamp': {
      const sh = new THREE.Shape();
      sh.absarc(0, 0, 1.0, Math.PI * 0.5, Math.PI * 1.5, false);
      sh.absarc(0.38, 0, 0.82, Math.PI * 1.43, Math.PI * 0.57, true);
      const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.45, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.08, bevelSegments: 3, curveSegments: 20 });
      geo.translate(0, 0, -0.22);
      const moon = M(geo, intGlowMat(0xffc27a, 0.7), 0.1, 1.15, 0); moon.rotation.y = 0.25;
      M(Cy(0.36, 0.42, 0.1, 18), 0x6a4a30, 0, 0.05, 0);
      M(Cy(0.04, 0.04, 0.2, 8), 0x6a4a30, 0, 0.18, 0);
      const st = bigStar(0.1, intGlowMat(0xffd88a, 0.6)); st.position.set(0.55, 2.0, 0.05); g.add(st);
      anim(st, (o, t) => { o.rotation.y = t * 0.6; });
      break;
    }
    case 'big_star_lamp': {
      const st = bigStar(0.42, intGlowMat(0xffb870, 0.75)); st.position.y = 0.52; g.add(st);
      anim(st, (o, t) => { o.rotation.y = Math.sin(t * 0.3) * 0.3; });
      break;
    }
    case 'pearl_tree_lamp': {
      M(Cy(0.14, 0.18, 0.06, 14), 0x3a3a3a, 0, 0.03, 0);
      M(Cy(0.02, 0.03, 0.4, 6), 0x4a3a2a, 0, 0.26, 0);
      const bulb = intGlowMat(0xfff4e0, 0.6);
      [[0, 0.62, 0, 0], [-0.14, 0.55, 0.05, 0.7], [0.14, 0.56, -0.04, -0.7], [-0.08, 0.7, -0.08, 0.3], [0.1, 0.72, 0.08, -0.3], [-0.2, 0.42, -0.06, 1.0], [0.2, 0.44, 0.06, -1.0]].forEach(([x, y, z, r]) => {
        const br = M(Cy(0.008, 0.012, Math.hypot(x, y - 0.45) + 0.02, 4), 0x4a3a2a, x / 2, (y + 0.45) / 2, z / 2); br.rotation.z = r * 0.6;
        M(Sp(0.06, 10, 8), bulb, x, y, z);
      });
      [[-0.06, 0.5, 0.1], [0.08, 0.6, -0.1]].forEach(([x, y, z]) => M(Sp(0.035, 5, 4), 0x6a9a4a, x, y, z).scale.set(1.4, 0.5, 0.8));
      break;
    }
    case 'plasma_ball': {
      M(Cy(0.14, 0.18, 0.2, 12), 0x2a2a30, 0, 0.1, 0);
      M(Sp(0.2, 18, 12), intMat(0x9ab8e8, { transparent: true, opacity: 0.28 }), 0, 0.42, 0);
      M(Sp(0.04, 8, 6), intGlowMat(0xe0d0ff, 0.9), 0, 0.42, 0);
      const bolts = new THREE.Group(); bolts.position.y = 0.42; g.add(bolts);
      const bm = intGlowMat(0xc890ff, 0.9);
      for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(Cy(0.006, 0.006, 0.17, 3), bm); b.position.y = 0.085; const piv = new THREE.Group(); piv.add(b); bolts.add(piv); }
      anim(bolts, (o, t) => { o.children.forEach((piv, i) => { piv.rotation.set(Math.sin(t * 3.1 + i * 2) * 1.5 + i, Math.cos(t * 2.3 + i) * 2, Math.sin(t * 4.7 + i * 1.3) * 1.2); }); });
      break;
    }
    case 'brick_fireplace': {
      const brick = intCanvas('fpbrick', 32, 32, (x) => { x.fillStyle = '#9a4a32'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#6a3020'; for (let r = 0; r < 4; r++) { x.fillRect(0, r * 8, 32, 1); for (let c = 0; c < 3; c++) x.fillRect(((r % 2) * 5 + c * 11) % 32, r * 8, 1, 8); } });
      const bm = intTexMat({ map: brick });
      M(Bx(1.7, 1.3, 0.7), bm, 0, 0.65, 0);
      M(Bx(1.9, 0.12, 0.8), DW, 0, 1.36, 0.02);
      M(Bx(0.9, 0.7, 0.05), 0x1e1410, 0, 0.42, 0.33);
      M(Bx(0.98, 0.06, 0.1), 0x2a2a2a, 0, 0.8, 0.34);
      [-0.2, 0.15].forEach((x) => M(Cy(0.06, 0.06, 0.6, 6), 0x5a3a22, x, 0.15, 0.25).rotation.z = Math.PI / 2 + 0.2);
      const fire = new THREE.Group(); fire.position.set(0, 0.2, 0.25); g.add(fire);
      [[0, 0xff8a2a, 0.16, 0.34], [-0.15, 0xffb84a, 0.11, 0.24], [0.15, 0xff6a2a, 0.12, 0.26], [0.02, 0xffe08a, 0.07, 0.18]].forEach(([x, c, r, h]) => { const f = M(new THREE.ConeGeometry(r, h, 7), intGlowMat(c, 0.9), x, h / 2 + 0.05, 0, fire); f.userData.h = h; });
      anim(fire, (o, t) => { o.children.forEach((f, i) => { f.scale.set(1, 0.8 + Math.sin(t * 9 + i * 1.7) * 0.25, 1); }); });
      // 위 장식: 빨간 초 · 솔방울
      [-0.6, 0.6].forEach((x) => { M(Cy(0.05, 0.05, 0.3, 10), 0xc8282a, x, 1.57, 0); const fl = M(Sp(0.035, 6, 4), intGlowMat(0xffd070, 0.9), x, 1.75, 0); fl.scale.set(0.7, 1.4, 0.7); anim(fl, (o, t) => { o.scale.y = 1.2 + Math.sin(t * 11 + x) * 0.25; }); });
      M(Sp(0.08, 6, 5), 0x6a4a2a, 0.3, 1.47, 0.1).scale.set(1, 1.3, 1);
      break;
    }
    case 'library_shelf': {
      [-0.72, 0.72].forEach((x) => M(Bx(0.06, 2.6, 0.5), DW, x, 1.3, 0)); // 옆판 (앞은 열려 있어 책이 보임)
      M(Bx(1.5, 2.6, 0.04), 0x2e1e14, 0, 1.3, -0.23);
      const cols = [0x7a2e2a, 0x2e4a6a, 0x5a6a3a, 0x8a6a3a, 0x4a2e4a, 0xa8803a, 0x3a3a3a, 0x8a4a2a, 0x6a2a2a];
      for (let r = 0; r < 5; r++) {
        const y0 = 0.12 + r * 0.5;
        M(Bx(1.4, 0.04, 0.44), 0x5a3a26, 0, y0, 0.01);
        let x = -0.66, i = r * 4;
        while (x < 0.62) {
          const w = 0.06 + ((i * 7) % 4) * 0.02, h = 0.3 + ((i * 5) % 5) * 0.03;
          if ((i % 11) === 7) { const b = M(Bx(w, h, 0.3), cols[i % cols.length], x + 0.06, y0 + 0.02 + w / 2, 0.03); b.rotation.z = Math.PI / 2; x += h; }
          else { M(Bx(w - 0.01, h, 0.3), cols[i % cols.length], x + w / 2, y0 + 0.02 + h / 2, 0.03); x += w; }
          i++;
        }
      }
      M(Bx(1.6, 0.1, 0.56), 0x3a2618, 0, 2.62, 0);
      break;
    }
    case 'book_tower': {
      const cols = [0x6a6a66, 0x5a5a5a, 0x7a7266, 0x8a8a80, 0x4a4a48];
      for (let i = 0; i < 9; i++) { const b = M(Bx(0.36 - (i % 3) * 0.03, 0.08, 0.26), cols[i % cols.length], (i % 2 - 0.5) * 0.03, 0.045 + i * 0.085, 0); b.rotation.y = ((i * 37) % 9 - 4) * 0.04; M(Bx(0.3 - (i % 3) * 0.03, 0.06, 0.22), 0xe8dcc0, 0.02, 0, 0, b); }
      break;
    }
    case 'log_table': {
      const top = M(Cy(0.32, 0.32, 1.7, 14, 1, false, 0, Math.PI), LOG, 0, 0.5, 0); top.rotation.z = Math.PI / 2; top.rotation.x = Math.PI;
      M(Bx(1.7, 0.02, 0.62), LOG_IN, 0, 0.505, 0);
      [-0.85, 0.85].forEach((x) => M(Cy(0.3, 0.3, 0.02, 14, 1, false, 0, Math.PI), LOG_IN, x, 0.5, 0).rotation.set(Math.PI, 0, Math.PI / 2));
      [-0.6, 0.6].forEach((x) => M(Cy(0.14, 0.16, 0.36, 10), LOG, x, 0.18, 0));
      break;
    }
    case 'ply_chair': {
      const PLY = 0xe0b888;
      M(Bx(0.46, 0.05, 0.46), PLY, 0, 0.45, 0.02);
      const back = M(Bx(0.46, 0.5, 0.05), PLY, 0, 0.72, -0.22); back.rotation.x = -0.12;
      M(Bx(0.12, 0.06, 0.06), 0x8a5a34, 0, 0.86, -0.2); // 손잡이 구멍
      M(Bx(0.46, 0.05, 0.4), PLY, 0, 0.02, 0.02);
      const curve = M(Cy(0.21, 0.21, 0.46, 10, 1, true, Math.PI / 2, Math.PI), intMat(PLY, { side: THREE.DoubleSide }), 0, 0.24, 0.22); curve.rotation.z = Math.PI / 2;
      break;
    }
    case 'star_pillow': {
      const p = M(Sp(0.32, 14, 8), intTexMat({ map: starTex() }), 0, 0.12, 0); p.scale.set(1.1, 0.35, 1.1);
      break;
    }
    case 'fluffy_rug': {
      M(Cy(1.0, 1.0, 0.04, 28), 0xf2efe8, 0, 0.02, 0);
      for (let i = 0; i < 36; i++) { const a = i * 2.4, r = Math.sqrt((i + 0.5) / 36) * 0.95; M(Sp(0.08, 5, 4), i % 3 ? 0xf6f4ee : 0xe8e4da, Math.cos(a) * r, 0.05, Math.sin(a) * r).scale.set(1, 0.4, 1); }
      break;
    }
    case 'star_log_bed': {
      [[-1.0, -1.15, 1.2], [1.0, -1.15, 1.2], [-1.0, 1.15, 0.8], [1.0, 1.15, 0.8]].forEach(([x, z, h]) => { M(Cy(0.12, 0.13, h, 10), LOG, x, h / 2, z); M(Cy(0.11, 0.11, 0.02, 10), LOG_IN, x, h + 0.01, z); });
      [[-1.15, 0.95], [1.15, 0.65]].forEach(([z, y]) => { M(Cy(0.07, 0.07, 2.0, 8), LOG, 0, y, z).rotation.z = Math.PI / 2; M(Cy(0.06, 0.06, 2.0, 8), LOG, 0, y - 0.3, z).rotation.z = Math.PI / 2; });
      M(Bx(2.0, 0.2, 2.3), 0x6a4426, 0, 0.3, 0);
      M(Bx(1.9, 0.18, 2.2), 0xf4efe4, 0, 0.48, 0);
      M(Bx(1.96, 0.2, 1.5), intTexMat({ map: starTex() }), 0, 0.56, 0.35);
      [-0.45, 0.45].forEach((x) => M(Bx(0.75, 0.16, 0.42), intTexMat({ map: starTex() }), x, 0.67, -0.8));
      break;
    }
    case 'antique_chest': {
      M(Bx(1.3, 0.9, 0.6), 0x3a2818, 0, 0.47, 0);
      [-0.32, 0.32].forEach((x) => [0.3, 0.6].forEach((y) => { M(Bx(0.58, 0.26, 0.02), 0x4a3422, x, y, 0.305); M(new THREE.TorusGeometry(0.05, 0.012, 6, 14), BRASS, x, y, 0.32); M(Cy(0.02, 0.02, 0.02, 8), BRASS, x, y + 0.05, 0.315).rotation.x = Math.PI / 2; }));
      M(Bx(1.36, 0.05, 0.64), 0x2e2014, 0, 0.94, 0);
      [-0.04, 0.04].forEach((dx) => [-0.4, 0.42].forEach((x) => M(Cy(0.03, 0.03, 0.06, 6), 0x2e2014, x + dx * 10, 0.03, 0.22)));
      // 빨간 초 + 리본 + 솔방울
      [[-0.45, 0.5], [0.4, 0.38]].forEach(([x, h]) => { M(Cy(0.05, 0.05, h, 10), 0xc8282a, x, 0.97 + h / 2, -0.05); const fl = M(Sp(0.035, 6, 4), intGlowMat(0xffd070, 0.9), x, 0.99 + h, -0.05); fl.scale.set(0.7, 1.4, 0.7); anim(fl, (o, t) => { o.scale.y = 1.2 + Math.sin(t * 10 + x * 7) * 0.25; }); M(Cy(0.09, 0.09, 0.02, 12), BRASS, x, 0.975, -0.05); });
      [-1, 1].forEach((s) => { const r = M(Sp(0.06, 6, 4), 0xc8282a, -0.33 + s * 0.06, 1.02, 0.08); r.scale.set(1.3, 0.6, 0.6); });
      M(Sp(0.05, 6, 4), 0x6a4a2a, 0.2, 1.0, 0.1).scale.set(1, 1.2, 1);
      break;
    }
    case 'gold_scorpion': {
      M(Cy(0.38, 0.42, 0.18, 20), 0x4a4a52, 0, 0.09, 0);
      M(Cy(0.36, 0.36, 0.03, 20), 0x6a6a72, 0, 0.19, 0);
      const s = new THREE.Group(); s.position.y = 0.26; g.add(s);
      const GOLD = intGlowMat(0xb8903a, 0.25);
      [0, 1, 2].forEach((i) => M(Sp(0.08 - i * 0.008, 8, 6), GOLD, 0, 0, -0.04 + i * 0.1, s).scale.set(1.2, 0.6, 1));
      // 꼬리: 위로 말림
      for (let i = 0; i < 6; i++) { const a = i * 0.45; M(Sp(0.045 - i * 0.004, 6, 4), GOLD, 0, Math.sin(a) * 0.22 + 0.02, -0.12 - Math.cos(a) * 0.05 - i * 0.025, s); }
      M(new THREE.ConeGeometry(0.025, 0.08, 5), GOLD, 0, 0.24, 0.0, s).rotation.x = 0.8;
      // 집게 · 다리
      [-1, 1].forEach((sd) => {
        const arm = M(Cy(0.015, 0.015, 0.18, 5), GOLD, sd * 0.1, 0.02, 0.24, s); arm.rotation.set(Math.PI / 2, 0, sd * 0.5);
        M(Sp(0.04, 6, 4), GOLD, sd * 0.15, 0.03, 0.33, s).scale.set(1, 0.6, 1.5);
        for (let k = 0; k < 4; k++) { const l = M(Cy(0.01, 0.008, 0.16, 4), GOLD, sd * 0.11, -0.03, -0.05 + k * 0.07, s); l.rotation.z = sd * 1.0; }
      });
      anim(s, (o, t) => { o.rotation.y = Math.sin(t * 0.4) * 0.25; });
      break;
    }
    case 'brass_scale': {
      M(Cy(0.16, 0.2, 0.06, 14), BRASS, 0, 0.03, 0);
      M(Cy(0.025, 0.03, 0.9, 8), BRASS, 0, 0.5, 0);
      M(Sp(0.04, 8, 6), BRASS, 0, 0.98, 0);
      const beam = new THREE.Group(); beam.position.y = 0.92; g.add(beam);
      M(Cy(0.012, 0.012, 0.6, 6), BRASS, 0, 0, 0, beam).rotation.z = Math.PI / 2;
      [-0.3, 0.3].forEach((x) => { const pan = new THREE.Group(); pan.position.x = x; beam.add(pan); [-0.05, 0.05].forEach((dz) => M(Cy(0.003, 0.003, 0.26, 3), BRASS, 0, -0.13, dz, pan)); M(Sp(0.08, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), intMat(BRASS, { side: THREE.DoubleSide }), 0, -0.24, 0, pan); pan.userData.pan = 1; });
      anim(beam, (o, t) => { o.rotation.z = Math.sin(t * 0.8) * 0.12; o.children.forEach((c) => { if (c.userData.pan) c.rotation.z = -o.rotation.z; }); });
      break;
    }
    case 'starry_window': {
      const W = new THREE.Group(); W.position.set(0, 0, -0.42); g.add(W);
      const sky = intCanvas('starsky', 48, 48, (x) => { const gr = x.createLinearGradient(0, 0, 0, 48); gr.addColorStop(0, '#0e1a3a'); gr.addColorStop(1, '#2a4a7a'); x.fillStyle = gr; x.fillRect(0, 0, 48, 48); x.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) x.fillRect((i * 17) % 48, (i * 29) % 40, 1, 1); x.fillStyle = '#fff4c0'; [[10, 10], [34, 18], [22, 32]].forEach(([a, b]) => { x.fillRect(a, b - 1, 1, 3); x.fillRect(a - 1, b, 3, 1); }); });
      M(Bx(1.6, 1.6, 0.04), intTexMat({ map: sky }), 0, 1.75, 0, W);
      M(Bx(1.76, 0.1, 0.1), DW, 0, 2.6, 0.02, W); M(Bx(1.76, 0.1, 0.16), DW, 0, 0.92, 0.04, W);
      [-0.83, 0.83, 0].forEach((x) => M(Bx(x ? 0.1 : 0.05, 1.7, 0.08), DW, x, 1.75, 0.02, W));
      M(Bx(1.6, 0.05, 0.06), DW, 0, 1.75, 0.02, W);
      // 별 가랜드
      for (let i = 0; i < 6; i++) { const st = bigStar(0.05, intGlowMat(0xffe0a0, 0.7)); st.position.set(-0.7 + i * 0.28, 2.45 - Math.sin(i / 5 * Math.PI) * 0.12, 0.08); W.add(st); }
      break;
    }
    case 'glass_desk_lamp': {
      M(Cy(0.1, 0.12, 0.04, 12), BRASS, 0, 0.02, 0);
      M(Cy(0.015, 0.015, 0.3, 6), BRASS, 0, 0.18, 0);
      M(Sp(0.12, 12, 10), intGlowMat(0xfff0d0, 0.6), 0, 0.4, 0).scale.set(1, 1.15, 1);
      break;
    }
    case 'star_bean_sofa': {
      const b = M(Sp(0.45, 16, 10), intTexMat({ map: starTex() }), 0, 0.3, 0); b.scale.set(1, 0.68, 1);
      const back = M(Sp(0.38, 14, 8), intTexMat({ map: starTex() }), 0, 0.55, -0.22); back.scale.set(1.05, 0.9, 0.55);
      break;
    }
  }
  return g;
}
