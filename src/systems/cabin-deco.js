// ============================================================================
// [🪵 숲속 원룸 세트] 17종 · 하얀 가로 판자 벽 · 노출 콘크리트 벽
//
//  무쇠 난로(연통 · 불꽃 · 주전자) · 동그란 철제 테이블(수프 한 그릇) · 가죽 의자(앉기) · 원목 침대(눕기)
//  매달린 테라리움 · 홍콩야자 화분 · 파란 소파(앉기) · 스테인리스 가스레인지대(모카포트) · 주방 후드
//  하얀 조리대(오븐 토스터 · 빵 바구니) · 장바구니 봉투 · 큐브 펜던트 등 · 벽 선반 화분 · 검은 벽등
//  오렌지 액자 세트 · 파란 동그란 러그 · 무쇠 무늬 매트
//  - 벽걸이(테라리움·후드·선반·벽등·액자)는 벽 가까이 놓으면 벽에 딱 붙음 (decor-place.js)
// ============================================================================
const CABIN_CATALOG = {
  wood_stove: { name: '무쇠 난로', icon: '🔥', price: 2400, desc: '천장까지 연통이 올라간 검은 난로 · 주전자가 올려져 있어요' },
  chrome_table: { name: '동그란 철제 테이블', icon: '🍲', price: 800, desc: '남색 상판의 작은 원탁 · 따뜻한 수프 한 그릇' },
  tan_chair: { name: '가죽 의자', icon: '🪑', price: 700, desc: '탄 브라운 가죽 의자 · 앉을 수 있어요' },
  pine_bed: { name: '원목 침대', icon: '🛏️', price: 2000, desc: '밝은 원목 침대 · 하얀 이불 · 둘이 누워요' },
  hang_terrarium: { name: '매달린 테라리움', icon: '🪴', price: 600, desc: '벽 고리에 매단 유리 테라리움 · 벽 앞에 놓아요' },
  schefflera: { name: '홍콩야자 화분', icon: '🌿', price: 900, desc: '우산처럼 잎을 펼친 키 큰 화분' },
  navy_sofa: { name: '파란 소파', icon: '🛋️', price: 1800, desc: '은빛 프레임의 남색 소파 · 둘이 앉아요' },
  steel_range: { name: '스테인리스 가스레인지대', icon: '🍳', price: 2200, desc: '가스 화구 두 개와 모카포트 · 아래 선반엔 냄비' },
  range_hood: { name: '주방 후드', icon: '🌀', price: 900, desc: '스테인리스 주방 후드 · 벽 앞에 놓아요' },
  white_counter: { name: '하얀 조리대', icon: '🍞', price: 1600, desc: '오븐 토스터와 빵 바구니를 올린 하얀 조리대' },
  grocery_bag: { name: '장바구니 봉투', icon: '🥖', price: 350, desc: '바게트와 채소가 삐죽 나온 종이 봉투' },
  cube_pendant: { name: '큐브 펜던트 등', icon: '🔳', price: 700, desc: '천장에서 내려온 하얀 네모 등' },
  pot_shelf: { name: '벽 선반 화분', icon: '🪴', price: 800, desc: '작은 화분과 병을 올린 원목 벽 선반 · 벽 앞에 놓아요' },
  black_sconce: { name: '검은 벽등', icon: '🔦', price: 500, desc: '고깔 갓의 검은 벽등 · 벽 앞에 놓아요' },
  frame_trio: { name: '오렌지 액자 세트', icon: '🖼️', price: 1000, desc: '주황 액자 세 개를 겹겹이 건 벽 장식 · 벽 앞에 놓아요' },
  blue_round_rug: { name: '파란 동그란 러그', icon: '🔵', price: 600, desc: '포근한 남색 동그란 러그' },
  iron_mat: { name: '무쇠 무늬 매트', icon: '⬛', price: 450, desc: '검은 덩굴무늬가 들어간 현관 매트' },
};
Object.keys(CABIN_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, CABIN_CATALOG[id]); });
Object.assign(SEAT_TYPES, {
  tan_chair: { seats: [0], y: 0.5 },
  navy_sofa: { seats: [-0.38, 0.38], y: 0.48, lz: 0.05 },
  pine_bed: { seats: [-0.4, 0.4], y: 0.6, lie: true, lieRot: true, lz: 0.95 },
});
Object.assign(FURN_FOOT, {
  wood_stove: [0.42, 0.36], chrome_table: [0.42, 0.42], tan_chair: [0.26, 0.26], pine_bed: [0.9, 1.15], schefflera: [0.3, 0.3],
  navy_sofa: [0.9, 0.42], steel_range: [0.65, 0.32], white_counter: [0.65, 0.32], grocery_bag: [0.2, 0.15],
});
['hang_terrarium', 'range_hood', 'cube_pendant', 'pot_shelf', 'black_sconce', 'frame_trio', 'blue_round_rug', 'iron_mat'].forEach((t) => FURN_PASS.add(t));
FURNITURE_SETS.push({ id: 'forest_studio', icon: '🪵', name: '숲속 원룸 세트', items: Object.keys(CABIN_CATALOG), b: 4800 });
WALL_STYLES.push(
  { id: 'shiplap_white', name: '하얀 가로 판자', color: 0xeeeae2, pattern: 'shiplap', accent: '#cfc8ba' },
  { id: 'concrete', name: '노출 콘크리트', color: 0xb4b2ac, pattern: 'concrete', accent: '#8e8c86' },
);
if (typeof LAMP_TYPES !== 'undefined') Object.assign(LAMP_TYPES, {
  wood_stove: [0xff9a4a, 1.6], cube_pendant: [0xfff4e0, 1.1], black_sconce: [0xffe0a8, 0.9], steel_range: [0x6aa8ff, 0.3],
});

function cabinPatternDraw(ctx, style) {
  if (style.pattern === 'shiplap') {
    for (let y = 0; y < 128; y += 16) {
      ctx.fillStyle = 'rgba(0,0,0,0.12)'; ctx.fillRect(0, y, 128, 2);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(0, y + 2, 128, 1);
      const seam = ((y * 5) % 96) + 16; ctx.fillStyle = 'rgba(0,0,0,0.08)'; ctx.fillRect(seam, y, 1, 16);
    }
    return true;
  }
  if (style.pattern === 'concrete') {
    for (let i = 0; i < 260; i++) { const x = (i * 53) % 128, y = (i * 97) % 128; ctx.fillStyle = i % 2 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'; ctx.fillRect(x, y, 2 + (i % 3), 1 + (i % 2)); }
    ctx.fillStyle = 'rgba(0,0,0,0.1)'; ctx.fillRect(0, 63, 128, 1); ctx.fillRect(63, 0, 1, 128);
    ctx.fillStyle = style.accent;
    [[20, 20], [84, 20], [20, 84], [84, 84], [52, 52], [116, 52], [52, 116], [116, 116]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill(); });
    return true;
  }
  return false;
}

function cabinBuildMesh(type) {
  if (!CABIN_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s, ...rest) => new THREE.CylinderGeometry(a, b, h, s || 12, ...rest);
  const Sp = (r, a, b, ...rest) => new THREE.SphereGeometry(r, a || 12, b || 8, ...rest);
  const anim = (obj, fn) => { INTD.anim.push({ obj, fn }); };
  const IRON = 0x26262a, CHROME = 0xc8ccd0, STEEL = 0xb8bcc0, PINE = 0xd8a870, TAN = 0xb07a48, NAVY = 0x2e3e72;
  const tube = (x1, y1, z1, x2, y2, z2, r, c) => { const a = new THREE.Vector3(x1, y1, z1), b = new THREE.Vector3(x2, y2, z2), d = b.clone().sub(a); const m = M(Cy(r, r, d.length(), 6), c, (x1 + x2) / 2, (y1 + y2) / 2, (z1 + z2) / 2); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); return m; };
  const pot = (x, y, z, r, c, leaf) => { M(Cy(r, r * 0.8, r * 1.4, 10), c, x, y + r * 0.7, z); for (let i = 0; i < 5; i++) { const a = i * 1.3; M(Sp(r * 0.55, 5, 4), leaf || 0x4a7a3a, x + Math.cos(a) * r * 0.5, y + r * 1.5 + (i % 2) * r * 0.3, z + Math.sin(a) * r * 0.5).scale.set(1, 0.6, 1); } };
  switch (type) {
    case 'wood_stove': {
      [[-0.28, -0.22], [0.28, -0.22], [-0.28, 0.22], [0.28, 0.22]].forEach(([x, z]) => M(Cy(0.03, 0.04, 0.16, 6), IRON, x, 0.08, z));
      M(Bx(0.72, 0.66, 0.56), IRON, 0, 0.49, 0);
      M(Bx(0.78, 0.05, 0.62), 0x1c1c20, 0, 0.84, 0);
      M(Bx(0.5, 0.38, 0.02), 0x1c1c20, 0, 0.5, 0.29);
      M(Bx(0.4, 0.28, 0.01), 0x2a1410, 0, 0.5, 0.296);
      const fire = new THREE.Group(); fire.position.set(0, 0.38, 0.27); g.add(fire);
      [[0, 0xff8a2a, 0.08, 0.2], [-0.09, 0xffb84a, 0.06, 0.14], [0.09, 0xff6a2a, 0.06, 0.15], [0.01, 0xffe08a, 0.04, 0.1]].forEach(([x, c, r, h]) => M(new THREE.ConeGeometry(r, h, 6), intGlowMat(c, 0.9), x, h / 2, 0, fire));
      anim(fire, (o, t) => { o.children.forEach((f, i) => { f.scale.set(1, 0.8 + Math.sin(t * 9 + i * 1.7) * 0.25, 1); }); });
      M(Bx(0.4, 0.28, 0.01), intMat(0xffd8a8, { transparent: true, opacity: 0.18 }), 0, 0.5, 0.302);
      M(Bx(0.06, 0.02, 0.04), 0x8a8a8a, 0.22, 0.5, 0.31);
      M(Cy(0.11, 0.11, 3.6, 12), IRON, 0, 2.62, -0.08);
      M(Cy(0.13, 0.13, 0.06, 12), 0x1c1c20, 0, 0.9, -0.08);
      M(Sp(0.13, 12, 8), 0x2a2a2e, 0.2, 0.96, 0.12).scale.set(1, 0.8, 1);
      M(Cy(0.012, 0.012, 0.14, 4), 0x2a2a2e, 0.32, 1.0, 0.12).rotation.z = 1.0;
      M(new THREE.TorusGeometry(0.08, 0.01, 4, 10, Math.PI), 0x2a2a2e, 0.2, 1.06, 0.12);
      break;
    }
    case 'chrome_table': {
      M(Cy(0.42, 0.42, 0.04, 24), NAVY, 0, 0.72, 0);
      M(new THREE.TorusGeometry(0.42, 0.015, 4, 28), CHROME, 0, 0.72, 0).rotation.x = Math.PI / 2;
      M(new THREE.TorusGeometry(0.3, 0.012, 4, 24), CHROME, 0, 0.12, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3; tube(Math.cos(a) * 0.36, 0.7, Math.sin(a) * 0.36, Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3, 0.014, CHROME); }
      M(Cy(0.2, 0.2, 0.01, 18), 0xd8c49a, 0, 0.745, 0);
      M(Cy(0.13, 0.08, 0.09, 16), 0x2a3a6a, 0, 0.8, 0);
      M(Cy(0.115, 0.115, 0.01, 16), 0xf0d8a0, 0, 0.84, 0);
      const steam = new THREE.Group(); steam.position.y = 0.88; g.add(steam);
      for (let i = 0; i < 3; i++) M(Sp(0.03, 6, 4), intMat(0xffffff, { transparent: true, opacity: 0.35 }), (i - 1) * 0.04, i * 0.06, 0, steam);
      anim(steam, (o, t) => { o.children.forEach((c, i) => { c.position.y = ((t * 0.25 + i / 3) % 1) * 0.2; c.material.opacity = 0.35 * (1 - c.position.y / 0.2); }); });
      break;
    }
    case 'tan_chair': {
      [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].forEach(([x, z]) => tube(x, 0.45, z, x * 1.15, 0, z * 1.15, 0.013, CHROME));
      const seat = M(Bx(0.48, 0.06, 0.46), TAN, 0, 0.47, 0.02); seat.scale.set(1, 1, 1);
      const back = M(Cy(0.42, 0.42, 0.56, 14, 1, true, -0.7, 1.4), intMat(TAN, { side: THREE.DoubleSide }), 0, 0.8, 0.18); back.rotation.y = Math.PI;
      M(Bx(0.46, 0.02, 0.44), 0x8a5a34, 0, 0.44, 0.02);
      break;
    }
    case 'pine_bed': {
      M(Bx(1.7, 0.28, 2.3), PINE, 0, 0.26, 0);
      [[-0.85, -1.15, 1.0], [0.85, -1.15, 1.0], [-0.85, 1.15, 0.55], [0.85, 1.15, 0.55]].forEach(([x, z, h]) => M(Bx(0.1, h, 0.1), 0xc89860, x, h / 2, z));
      M(Bx(1.6, 0.06, 0.06), 0xc89860, 0, 0.96, -1.15);
      for (let i = 0; i < 6; i++) M(Bx(0.18, 0.5, 0.04), PINE, -0.6 + i * 0.24, 0.68, -1.15);
      M(Bx(1.6, 0.06, 0.06), 0xc89860, 0, 0.52, 1.15);
      M(Bx(1.6, 0.18, 2.2), 0xf6f2ea, 0, 0.47, 0);
      const duvet = M(Bx(1.66, 0.12, 1.45), 0xeee8dc, 0, 0.6, 0.38);
      M(Bx(1.68, 0.04, 0.2), 0xd8d0c0, 0, 0.66, -0.3);
      [-0.4, 0.4].forEach((x) => M(Bx(0.62, 0.14, 0.38), 0xfaf8f2, x, 0.64, -0.82).rotation.x = -0.1);
      void duvet;
      break;
    }
    case 'hang_terrarium': {
      M(Bx(0.06, 0.06, 0.12), IRON, 0, 2.95, 0.0);
      M(Cy(0.012, 0.012, 0.42, 5), IRON, 0, 2.95, 0.22).rotation.x = Math.PI / 2;
      M(Cy(0.004, 0.004, 0.3, 3), 0x8a8a8a, 0, 2.78, 0.42);
      const T = new THREE.Group(); T.position.set(0, 2.42, 0.42); g.add(T);
      const v = [[0, 0.22, 0], [0, -0.18, 0], [0.2, 0, 0], [-0.2, 0, 0], [0, 0, 0.2], [0, 0, -0.2]];
      [[0, 2], [0, 3], [0, 4], [0, 5], [1, 2], [1, 3], [1, 4], [1, 5], [2, 4], [4, 3], [3, 5], [5, 2]].forEach(([a, b]) => {
        const A = new THREE.Vector3(...v[a]), B = new THREE.Vector3(...v[b]), d = B.clone().sub(A);
        const m = M(Cy(0.006, 0.006, d.length(), 4), IRON, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, T); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
      });
      M(new THREE.OctahedronGeometry(0.2, 0), intMat(0xd8f0e8, { transparent: true, opacity: 0.2 }), 0, 0.01, 0, T);
      M(Cy(0.1, 0.05, 0.06, 8), 0xc8a878, 0, -0.08, 0, T);
      [[0, -0.02, 0, 0x5a8a4a], [0.05, -0.03, 0.03, 0x7aa85a], [-0.05, -0.03, -0.02, 0x4a7a5a]].forEach(([x, y, z, c]) => M(Sp(0.045, 6, 4), c, x, y, z, T).scale.set(1, 1.3, 1));
      anim(T, (o, t) => { o.rotation.y = Math.sin(t * 0.5) * 0.15; });
      break;
    }
    case 'schefflera': {
      M(Cy(0.24, 0.18, 0.4, 14), 0x1e1e20, 0, 0.2, 0);
      M(Cy(0.22, 0.22, 0.02, 14), 0x4a3424, 0, 0.39, 0);
      const lf = [0x3a6a2e, 0x4a7a38, 0x2e5a26, 0x5a8a44];
      for (let s = 0; s < 6; s++) {
        const a = s * 1.1, h = 0.9 + s * 0.17, r = 0.12 + (s % 3) * 0.08;
        const sx = Math.cos(a) * r, sz = Math.sin(a) * r;
        tube(0, 0.4, 0, sx, h, sz, 0.012, 0x5a6a3a);
        for (let k = 0; k < 7; k++) { const b = k * Math.PI * 2 / 7, l = M(Sp(0.1, 6, 4), lf[(s + k) % 4], sx + Math.cos(b) * 0.1, h + 0.02, sz + Math.sin(b) * 0.1); l.scale.set(1.3, 0.18, 0.45); l.rotation.y = -b; l.rotation.z = -0.25; }
      }
      break;
    }
    case 'navy_sofa': {
      [-0.82, 0.82].forEach((x) => { tube(x, 0.02, -0.38, x, 0.62, -0.38, 0.018, CHROME); tube(x, 0.02, 0.38, x, 0.55, 0.38, 0.018, CHROME); tube(x, 0.55, 0.38, x, 0.62, -0.38, 0.018, CHROME); tube(x, 0.02, -0.38, x, 0.02, 0.38, 0.018, CHROME); });
      M(Bx(1.6, 0.06, 0.74), 0x2a2a2e, 0, 0.22, 0);
      M(Bx(1.58, 0.2, 0.7), NAVY, 0, 0.36, 0.02);
      [-0.4, 0.4].forEach((x) => M(Bx(0.76, 0.06, 0.66), 0x34467e, x, 0.48, 0.04));
      M(Bx(1.58, 0.44, 0.16), NAVY, 0, 0.66, -0.32).rotation.x = -0.08;
      [-0.79, 0.79].forEach((x) => M(Bx(0.08, 0.22, 0.7), 0x26366a, x, 0.5, 0.02));
      break;
    }
    case 'steel_range': {
      [[-0.56, -0.26], [0.56, -0.26], [-0.56, 0.26], [0.56, 0.26]].forEach(([x, z]) => M(Bx(0.04, 0.86, 0.04), STEEL, x, 0.43, z));
      M(Bx(1.2, 0.04, 0.58), STEEL, 0, 0.86, 0);
      M(Bx(1.16, 0.02, 0.54), 0xa8acb0, 0, 0.22, 0);
      [[-0.32, 0x8a8e92], [0.05, 0x6a6e72], [0.36, 0xa8aca8]].forEach(([x, c]) => { M(Cy(0.13, 0.12, 0.16, 14), c, x, 0.31, 0); M(Cy(0.135, 0.135, 0.015, 14), c, x, 0.39, 0); });
      M(Bx(0.7, 0.08, 0.46), 0x2a2a2e, -0.12, 0.92, 0);
      [-0.3, 0.06].forEach((x) => { M(new THREE.TorusGeometry(0.09, 0.012, 4, 14), 0x1a1a1a, x, 0.97, 0).rotation.x = Math.PI / 2; const f = M(new THREE.TorusGeometry(0.05, 0.012, 4, 12), intGlowMat(0x4a8aff, 0.8), x, 0.965, 0); f.rotation.x = Math.PI / 2; anim(f, (o, t) => { o.scale.setScalar(1 + Math.sin(t * 12 + x * 9) * 0.06); }); });
      [-0.1, 0.24].forEach((x) => M(Cy(0.02, 0.02, 0.03, 8), 0x1a1a1a, x - 0.2, 0.92, 0.24).rotation.x = Math.PI / 2);
      // 모카포트
      M(Cy(0.07, 0.08, 0.12, 8), 0xc0c4c8, 0.06, 1.04, 0); M(Cy(0.05, 0.07, 0.04, 8), 0xc0c4c8, 0.06, 1.12, 0); M(Cy(0.07, 0.05, 0.12, 8), 0xc0c4c8, 0.06, 1.2, 0); M(Bx(0.02, 0.1, 0.05), 0x1a1a1a, 0.15, 1.15, 0);
      M(Sp(0.1, 10, 8), 0x2a2a2e, -0.3, 1.06, 0).scale.set(1, 0.85, 1);
      M(Bx(0.06, 0.32, 0.01), 0xf0ede4, 0.5, 0.7, 0.3);
      M(Bx(0.08, 0.02, 0.02), STEEL, 0.5, 0.86, 0.3);
      break;
    }
    case 'range_hood': {
      const hood = M(Cy(0.38, 0.62, 0.36, 4, 1), STEEL, 0, 3.0, 0.22); hood.rotation.y = Math.PI / 4; hood.scale.set(1.2, 1, 0.7);
      M(Bx(0.42, 1.2, 0.3), STEEL, 0, 3.75, 0.06);
      M(Bx(1.0, 0.03, 0.5), 0x9a9ea2, 0, 2.81, 0.22);
      [-0.2, 0.2].forEach((x) => M(Sp(0.03, 6, 4), intGlowMat(0xfff4d8, 0.6), x, 2.79, 0.3));
      break;
    }
    case 'white_counter': {
      M(Bx(1.24, 0.84, 0.6), 0xf4f2ee, 0, 0.42, 0);
      M(Bx(1.28, 0.05, 0.64), 0x9a9a98, 0, 0.865, 0);
      [-0.31, 0.31].forEach((x) => { M(Bx(0.6, 0.78, 0.01), 0xeceae4, x, 0.42, 0.305); M(Bx(0.1, 0.02, 0.02), 0x8a8a8a, x + (x < 0 ? 0.2 : -0.2), 0.72, 0.32); });
      // 오븐 토스터
      M(Bx(0.5, 0.3, 0.34), 0xe8e6e0, 0.28, 1.04, -0.02);
      M(Bx(0.3, 0.18, 0.01), 0x2a2a2e, 0.22, 1.04, 0.155);
      [0.0, 0.04, 0.08].forEach((dy) => M(Bx(0.08, 0.01, 0.01), 0x8a8a8a, 0.44, 0.98 + dy, 0.155));
      [-0.08, 0.04].forEach((dy) => M(Cy(0.02, 0.02, 0.02, 8), 0x3a3a3a, 0.44, 1.12 + dy * 0.3, 0.16).rotation.x = Math.PI / 2);
      // 빵 바구니
      M(Cy(0.22, 0.17, 0.14, 12), 0x8a5a2a, -0.3, 0.96, 0.02);
      M(Bx(0.24, 0.01, 0.2), 0xf4f2ea, -0.3, 1.035, 0.02).rotation.y = 0.6;
      [[-0.38, 0.0], [-0.24, 0.06], [-0.3, -0.06]].forEach(([x, z], i) => M(Sp(0.08, 8, 6), 0xc8843a, x, 1.07, z).scale.set(1.4 - i * 0.1, 0.7, 0.9));
      break;
    }
    case 'grocery_bag': {
      M(Bx(0.32, 0.42, 0.2), 0xe8dcc4, 0, 0.21, 0);
      M(Bx(0.34, 0.02, 0.22), 0xd8ccb0, 0, 0.42, 0);
      const bg = M(Cy(0.035, 0.03, 0.5, 8), 0xd89a50, -0.06, 0.55, 0); bg.rotation.z = 0.15;
      const bg2 = M(Cy(0.03, 0.028, 0.44, 8), 0xc88a40, 0.0, 0.52, 0.04); bg2.rotation.z = -0.1;
      [[0.08, 0.48, 0x5a9a3a], [0.1, 0.52, 0x7ab84a], [0.05, 0.5, 0x4a8a2a]].forEach(([x, y, c]) => M(Sp(0.06, 6, 4), c, x, y, -0.02).scale.set(0.7, 1.4, 0.7));
      M(Sp(0.05, 8, 6), 0xd83a2a, -0.1, 0.45, 0.04);
      break;
    }
    case 'cube_pendant': {
      M(Cy(0.016, 0.016, 1.2, 5), 0x2a2a2a, 0, 3.8, 0);
      M(Cy(0.05, 0.05, 0.03, 10), 0xf0f0ec, 0, 4.4, 0);
      M(Bx(0.34, 0.34, 0.34), intGlowMat(0xfff8ea, 0.75), 0, 3.05, 0);
      break;
    }
    case 'pot_shelf': {
      [2.35, 2.95].forEach((y, r) => {
        M(Bx(1.0, 0.04, 0.26), 0xb07a48, 0, y, 0);
        [-0.36, 0.36].forEach((x) => M(Bx(0.03, 0.14, 0.03), IRON, x, y - 0.08, -0.1));
        if (r === 0) { pot(-0.3, y + 0.02, 0, 0.07, 0xd8d4cc); pot(0.05, y + 0.02, 0, 0.06, 0x8a5a3a, 0x6a9a4a); M(Cy(0.05, 0.05, 0.16, 8), 0x6a4a2a, 0.32, y + 0.1, 0); M(Cy(0.04, 0.04, 0.02, 8), 0xc89a5a, 0.32, y + 0.19, 0); }
        else { pot(-0.15, y + 0.02, 0, 0.08, 0x3a3a3a, 0x3a6a2e); M(Bx(0.18, 0.1, 0.12), 0xe8e4dc, 0.25, y + 0.07, 0); M(Cy(0.04, 0.04, 0.12, 8), intMat(0xc8e0d8, { transparent: true, opacity: 0.6 }), -0.38, y + 0.08, 0); }
      });
      break;
    }
    case 'black_sconce': {
      M(Cy(0.05, 0.05, 0.03, 10), IRON, 0, 2.6, -0.02).rotation.x = Math.PI / 2;
      M(Cy(0.012, 0.012, 0.3, 6), IRON, 0, 2.66, 0.14).rotation.x = Math.PI / 2 - 0.4;
      const sh = M(Cy(0.05, 0.14, 0.2, 14, 1, true), intMat(IRON, { side: THREE.DoubleSide }), 0, 2.66, 0.3); sh.rotation.x = 0.3;
      M(Sp(0.05, 8, 6), intGlowMat(0xfff0c8, 0.9), 0, 2.6, 0.32);
      break;
    }
    case 'frame_trio': {
      const poster = (key, draw) => intCanvas(key, 24, 32, draw);
      const P = [
        poster('fr_a', (x) => { x.fillStyle = '#f0ead8'; x.fillRect(0, 0, 24, 32); x.fillStyle = '#2a3a5a'; x.fillRect(3, 4, 18, 18); x.fillStyle = '#e8c060'; x.beginPath(); x.arc(12, 13, 5, 0, Math.PI * 2); x.fill(); x.fillStyle = '#2a2a2a'; x.fillRect(5, 25, 14, 1); x.fillRect(7, 28, 10, 1); }),
        poster('fr_b', (x) => { x.fillStyle = '#e8e4d8'; x.fillRect(0, 0, 24, 32); x.fillStyle = '#4a6a8a'; x.beginPath(); x.moveTo(0, 22); x.lineTo(8, 12); x.lineTo(14, 18); x.lineTo(24, 8); x.lineTo(24, 32); x.lineTo(0, 32); x.fill(); x.fillStyle = '#f0f0e8'; x.fillRect(6, 13, 3, 2); }),
        poster('fr_c', (x) => { x.fillStyle = '#1e2430'; x.fillRect(0, 0, 24, 32); x.fillStyle = '#d8a050'; x.fillRect(4, 6, 16, 2); x.fillRect(4, 10, 10, 2); x.fillStyle = '#6a8ab8'; x.beginPath(); x.arc(12, 22, 6, 0, Math.PI * 2); x.fill(); }),
      ];
      [[-0.3, 2.95, 0.5, 0.66, 0], [0.32, 3.05, 0.44, 0.58, 1], [-0.02, 2.2, 0.56, 0.72, 2]].forEach(([x, y, w, h, i]) => {
        M(Bx(w + 0.08, h + 0.08, 0.04), 0xd8742a, x, y, 0);
        M(Bx(w, h, 0.01), intTexMat({ map: P[i] }), x, y, 0.022);
      });
      break;
    }
    case 'blue_round_rug': {
      M(Cy(0.95, 0.95, 0.03, 30), 0x2e3e8a, 0, 0.015, 0);
      M(Cy(0.8, 0.8, 0.032, 30), 0x34489a, 0, 0.016, 0);
      for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; M(Sp(0.06, 5, 4), 0x283880, Math.cos(a) * 0.93, 0.03, Math.sin(a) * 0.93).scale.set(1, 0.4, 1); }
      break;
    }
    case 'iron_mat': {
      const tex = intCanvas('ironmat', 48, 32, (x) => { x.fillStyle = '#1e1e20'; x.fillRect(0, 0, 48, 32); x.strokeStyle = '#4a4a4c'; x.lineWidth = 2; x.strokeRect(2, 2, 44, 28); x.lineWidth = 1.5; [[12, 16], [24, 16], [36, 16]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b - 4, 4, Math.PI * 0.2, Math.PI * 1.6); x.stroke(); x.beginPath(); x.arc(a, b + 4, 4, Math.PI * 1.2, Math.PI * 0.6); x.stroke(); }); });
      M(Bx(1.3, 0.025, 0.85), intTexMat({ map: tex }), 0, 0.0125, 0);
      break;
    }
  }
  const dy = { frame_trio: -0.65, pot_shelf: -0.5, black_sconce: -0.5, hang_terrarium: -0.3, range_hood: -0.45 }[type]; // 벽걸이는 다른 가구들과 같은 눈높이(약 1.8~2.3)에 오게
  if (dy) g.children.forEach((c) => { c.position.y += dy; });
  return g;
}
