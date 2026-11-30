// ============================================================================
// [벚꽃 밤 · 노천탕 소품] 22종 + 세트 2
//
//  🌸 벚꽃 밤 다실: 석등 · 각등(행등) · 지붕 붉은 등 · 벚꽃 드리움 · 전구 펜던트 · 노렌 · 벚꽃 화병 · 벚꽃 분재
//                  좌탁 · 방석(앉기) · 대나무 발 · 꽃잎 바닥
//  ♨️ 별밤 노천탕: 노천탕(둘이 들어가 앉기 · 김) · 바위 폭포(물이 흐름) · 대나무 울타리 · 대나무 벤치(앉기)
//                 시시오도시(물이 차면 '딱') · 붉은 안내판 · 둥근 종이등 · 이끼볼 · 개구리 석상 · 바닥 조명
//  - 불빛은 저녁·밤에 밝아짐 (INTD.glow), 움직임은 INTD.anim
// ============================================================================
const WA_CATALOG = {
  stone_lantern: { name: '석등', icon: '🏮', price: 1200, desc: '이끼 낀 돌 등롱 · 밤엔 안에 불이 켜져요' },
  andon_lamp: { name: '행등', icon: '🪔', price: 650, desc: '검은 나무틀에 벚꽃 그림 종이를 바른 바닥 등' },
  roof_lantern: { name: '지붕 붉은 등', icon: '🏮', price: 800, desc: '작은 지붕을 얹은 분홍빛 기둥 등' },
  hanging_blossoms: { name: '벚꽃 드리움', icon: '🌸', price: 900, desc: '나무 들보에서 늘어진 벚꽃 줄 · 살랑살랑 흔들려요' },
  pendant_bulbs: { name: '전구 펜던트', icon: '💡', price: 550, desc: '줄에 매달린 둥근 전구 셋 · 벽 앞에 놓아요' },
  noren: { name: '노렌 커튼', icon: '🎐', price: 450, desc: '하얀 천 가림막 · 벽 앞에 놓아요' },
  sakura_vase: { name: '벚꽃 화병', icon: '💮', price: 500, desc: '벚꽃 가지를 꽂은 남색 화병' },
  sakura_bonsai: { name: '벚꽃 분재', icon: '🌸', price: 1100, desc: '굽은 줄기에 꽃이 핀 큰 분재' },
  low_table: { name: '좌탁', icon: '🍵', price: 600, desc: '찻잔이 놓인 낮은 원목 상' },
  zabuton: { name: '방석', icon: '🟥', price: 200, desc: '자주색 방석 · 앉을 수 있어요' },
  bamboo_mat: { name: '대나무 발', icon: '🎋', price: 300, desc: '바닥에 까는 대나무 발 · 밟고 지나가요' },
  petal_floor: { name: '꽃잎 바닥', icon: '🌸', price: 150, desc: '바닥에 흩뿌린 벚꽃 잎 · 밟고 지나가요' },
  onsen_pool: { name: '노천탕', icon: '♨️', price: 3500, desc: '바위로 두른 따뜻한 탕 · 김이 올라요 · 둘이 들어가 앉아요' },
  rock_falls: { name: '바위 폭포', icon: '🪨', price: 1600, desc: '쌓은 바위 사이로 물이 졸졸 흘러요' },
  bamboo_fence: { name: '대나무 울타리', icon: '🎋', price: 350, desc: '새끼줄로 묶은 대나무 울타리' },
  bamboo_bench: { name: '대나무 벤치', icon: '🪑', price: 500, desc: '대나무를 엮은 낮은 벤치 · 둘이 앉아요' },
  shishi_odoshi: { name: '시시오도시', icon: '🎍', price: 900, desc: '물이 차면 대나무가 기울며 "딱!"' },
  wood_notice: { name: '붉은 안내판', icon: '🪧', price: 300, desc: '작은 지붕을 얹은 붉은 나무 안내판' },
  paper_lantern_stand: { name: '둥근 종이등', icon: '🏮', price: 600, desc: '받침대 위 둥근 종이등 · 밤에 은은해요' },
  kokedama: { name: '이끼볼', icon: '🪴', price: 350, desk: 1, desc: '접시 위 이끼볼 화분 · 책상 소품 칸에도 OK' },
  frog_statue: { name: '개구리 석상', icon: '🐸', price: 450, desc: '돌로 깎은 통통한 개구리' },
  ground_spot: { name: '바닥 조명', icon: '🔦', price: 200, desc: '바닥에 묻은 작은 조명 · 밤에 위로 빛이 퍼져요' },
};
Object.keys(WA_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, WA_CATALOG[id]); });
Object.assign(SEAT_TYPES, { zabuton: { seats: [0], y: 0.16 }, bamboo_bench: { seats: [-0.38, 0.38], y: 0.42 }, onsen_pool: { seats: [-0.55, 0.55], y: -0.05, lz: 0.1 } });
Object.assign(FURN_FOOT, {
  stone_lantern: [0.3, 0.3], andon_lamp: [0.22, 0.22], roof_lantern: [0.2, 0.2], hanging_blossoms: [0.1, 0.1], sakura_vase: [0.2, 0.2], sakura_bonsai: [0.45, 0.4],
  low_table: [0.45, 0.35], onsen_pool: [1.35, 1.0], rock_falls: [0.7, 0.55], bamboo_fence: [0.8, 0.08], bamboo_bench: [0.7, 0.25], shishi_odoshi: [0.3, 0.45],
  wood_notice: [0.2, 0.1], paper_lantern_stand: [0.2, 0.2], frog_statue: [0.22, 0.22],
});
['pendant_bulbs', 'noren', 'bamboo_mat', 'petal_floor', 'zabuton', 'ground_spot'].forEach((t) => FURN_PASS.add(t));
FURNITURE_SETS.push(
  { id: 'sakura_night', icon: '🌸', name: '벚꽃 밤 다실 세트', items: ['stone_lantern', 'andon_lamp', 'roof_lantern', 'hanging_blossoms', 'pendant_bulbs', 'noren', 'sakura_vase', 'sakura_bonsai', 'low_table', 'zabuton', 'bamboo_mat', 'petal_floor'], b: 4000 },
  { id: 'onsen', icon: '♨️', name: '별밤 노천탕 세트', items: ['onsen_pool', 'rock_falls', 'bamboo_fence', 'bamboo_bench', 'shishi_odoshi', 'wood_notice', 'paper_lantern_stand', 'kokedama', 'frog_statue', 'ground_spot'], b: 4500 },
);
const WA = { tock: [] };

function waBuildMesh(type) {
  if (!WA_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? makeMat(c) : c); m.position.set(x || 0, y || 0, z || 0); (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 10);
  const Sp = (r, a, b) => new THREE.SphereGeometry(r, a || 10, b || 8);
  const anim = (obj, fn) => INTD.anim.push({ obj, fn });
  const STONE = 0x8d8a92, DARK = 0x2a2226, PINK = 0xf2a6c8, PINK2 = 0xd987b6, WOOD = 0x6e4a3a, BAMBOO = 0xc9b06a;
  const rock = (r, x, y, z, c) => { const m = M(new THREE.DodecahedronGeometry(r, 0), makeMat(c || 0x5c5866, { flatShading: true }), x, y, z); m.scale.y = 0.7; m.rotation.set(x * 3, z * 5, 0); return m; };
  const blossom = (n, cx, cy, cz, spread) => { for (let i = 0; i < n; i++) { const a = i * 2.39, r = spread * Math.sqrt((i + 0.5) / n); M(new THREE.IcosahedronGeometry(0.08 + (i % 3) * 0.02, 0), i % 3 ? PINK : PINK2, cx + Math.cos(a) * r, cy + ((i * 37) % 10) / 10 * spread * 0.6, cz + Math.sin(a) * r * 0.8); } };
  switch (type) {
    case 'stone_lantern': {
      M(Cy(0.3, 0.34, 0.12, 6), STONE, 0, 0.06, 0); M(Cy(0.09, 0.12, 0.7, 8), STONE, 0, 0.47, 0);
      M(Cy(0.26, 0.22, 0.1, 6), STONE, 0, 0.86, 0);
      M(Bx(0.34, 0.3, 0.34), STONE, 0, 1.06, 0); M(Bx(0.2, 0.18, 0.36), intGlowMat(0xffc46b, 0.25), 0, 1.06, 0);
      M(new THREE.ConeGeometry(0.42, 0.28, 6), STONE, 0, 1.35, 0); M(Sp(0.07, 6, 5), STONE, 0, 1.53, 0);
      M(Sp(0.08, 6, 4), 0x5f8a4a, 0.18, 1.4, 0.1).scale.set(1.4, 0.4, 1);
      break;
    }
    case 'andon_lamp': {
      [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(([x, z]) => M(Bx(0.04, 0.9, 0.04), DARK, x, 0.45, z));
      M(Bx(0.3, 0.6, 0.3), intGlowMat(0xf6ead8, 0.3), 0, 0.55, 0);
      M(Bx(0.18, 0.18, 0.31), intTexMat({ map: waSakuraPaperTex() }), 0, 0.6, 0);
      [0.2, 0.9].forEach((y) => M(Bx(0.4, 0.04, 0.4), DARK, 0, y, 0));
      break;
    }
    case 'roof_lantern': {
      M(Cy(0.04, 0.05, 1.3, 6), DARK, 0, 0.65, 0);
      M(Bx(0.3, 0.34, 0.3), intGlowMat(0xff8fb8, 0.35), 0, 1.45, 0);
      [-0.15, 0.15].forEach((x) => M(Bx(0.03, 0.36, 0.32), DARK, x, 1.45, 0));
      const r = M(new THREE.ConeGeometry(0.34, 0.2, 4), DARK, 0, 1.72, 0); r.rotation.y = Math.PI / 4;
      blossom(10, 0.2, 1.0, 0.1, 0.3);
      break;
    }
    case 'hanging_blossoms': {
      [-1.0, 1.0].forEach((x) => M(Cy(0.05, 0.06, 2.6, 6), 0x4a3426, x, 1.3, 0));
      M(Bx(2.2, 0.1, 0.12), 0x4a3426, 0, 2.6, 0);
      const strands = new THREE.Group(); strands.position.y = 2.55; g.add(strands);
      for (let i = 0; i < 16; i++) {
        const s = new THREE.Group(); s.position.set(-0.95 + i * 0.127, 0, ((i * 7) % 3 - 1) * 0.05); strands.add(s);
        const len = 5 + (i * 5) % 4;
        for (let k = 0; k < len; k++) M(Sp(0.035, 5, 4), k % 2 ? PINK : 0xffd3e6, 0, -0.08 - k * 0.11, 0, s);
        anim(s, (o, t) => { o.rotation.z = Math.sin(t * 0.9 + i * 0.6) * 0.06; o.rotation.x = Math.sin(t * 0.7 + i) * 0.04; });
      }
      break;
    }
    case 'pendant_bulbs': {
      [-0.6, 0, 0.6].forEach((x, i) => { const L = 0.5 + (i % 2) * 0.25; M(Cy(0.006, 0.006, L, 3), 0x333333, x, 2.6 - L / 2, -0.3); M(Cy(0.04, 0.04, 0.08, 8), 0x8a6a3a, x, 2.58 - L, -0.3); M(Sp(0.09, 10, 8), intGlowMat(0xfff1c0, 0.5), x, 2.48 - L, -0.3); });
      M(Bx(1.6, 0.04, 0.04), 0x333333, 0, 2.62, -0.3);
      break;
    }
    case 'noren': {
      M(Cy(0.02, 0.02, 1.8, 6), 0x6e4a3a, 0, 2.3, -0.38).rotation.z = Math.PI / 2;
      const cloth = makeMat(0xf1ead8);
      [-0.66, -0.22, 0.22, 0.66].forEach((x, i) => { const p = M(Bx(0.42, 0.9, 0.02), cloth, x, 1.83, -0.38); anim(p, (o, t) => { o.rotation.x = Math.sin(t * 1.1 + i) * 0.05; }); });
      break;
    }
    case 'sakura_vase': {
      const pts = [[0, 0], [0.12, 0.01], [0.16, 0.12], [0.12, 0.3], [0.06, 0.38], [0.07, 0.42], [0, 0.42]].map(([x, y]) => new THREE.Vector2(x, y));
      M(new THREE.LatheGeometry(pts, 12), 0x2f3a5e, 0, 0, 0);
      [[-0.2, 1.0, 0.3], [0.15, 1.15, -0.25], [0, 0.95, 0]].forEach(([dx, h, rz]) => { const b = M(Cy(0.015, 0.025, h - 0.3, 4), 0x4a3426, dx / 2, 0.4 + (h - 0.3) / 2, 0); b.rotation.z = rz; blossom(9, dx, h, 0, 0.18); });
      break;
    }
    case 'sakura_bonsai': {
      M(Bx(0.8, 0.22, 0.6), 0x3a2e34, 0, 0.11, 0);
      M(Bx(0.75, 0.04, 0.55), 0x5c4a3a, 0, 0.22, 0);
      const t1 = M(Cy(0.06, 0.1, 0.8, 6), 0x4a3426, -0.1, 0.6, 0); t1.rotation.z = 0.4;
      const t2 = M(Cy(0.04, 0.06, 0.6, 6), 0x4a3426, 0.1, 1.05, 0); t2.rotation.z = -0.6;
      blossom(26, -0.25, 0.95, 0, 0.35); blossom(22, 0.3, 1.2, 0, 0.3);
      break;
    }
    case 'low_table': {
      M(Bx(0.9, 0.06, 0.7), 0x7a5634, 0, 0.36, 0);
      [[-0.38, -0.28], [0.38, -0.28], [-0.38, 0.28], [0.38, 0.28]].forEach(([x, z]) => M(Bx(0.07, 0.34, 0.07), 0x6a4a2e, x, 0.17, z));
      M(Cy(0.05, 0.04, 0.08, 10), 0x3a4a5e, 0.15, 0.43, 0.05); M(Cy(0.07, 0.07, 0.1, 10), 0x2f2f36, -0.15, 0.44, -0.05);
      break;
    }
    case 'zabuton': { const z = M(Bx(0.55, 0.1, 0.55), 0x8a2f4a, 0, 0.06, 0); M(Sp(0.03, 5, 4), 0xe8c060, 0, 0.06, 0, z); break; }
    case 'bamboo_mat': { const m = M(new THREE.PlaneGeometry(2, 1.4), intTexMat({ map: waBambooTex() }), 0, 0.013, 0); m.rotation.x = -Math.PI / 2; m.receiveShadow = true; break; }
    case 'petal_floor': {
      for (let i = 0; i < 40; i++) { const a = i * 2.39, r = 0.9 * Math.sqrt((i + 0.5) / 40); const p = M(new THREE.CircleGeometry(0.05, 5), i % 3 ? PINK : 0xffd3e6, Math.cos(a) * r, 0.015, Math.sin(a) * r); p.rotation.x = -Math.PI / 2; p.rotation.z = i; }
      break;
    }
    case 'onsen_pool': {
      const water = M(new THREE.CircleGeometry(1, 24), makeMatUnique(0x3f9fc8, { emissive: 0x1a5a7a, emissiveIntensity: 0.35, transparent: true, opacity: 0.92 }), 0, 0.12, 0);
      water.rotation.x = -Math.PI / 2; water.scale.set(1.3, 0.95, 1);
      M(Cy(1.25, 1.2, 0.1, 20), 0x3a3a44, 0, 0.02, 0).scale.z = 0.75;
      for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; rock(0.2 + (i % 3) * 0.06, Math.cos(a) * 1.4, 0.12, Math.sin(a) * 1.02); }
      M(Sp(0.08, 6, 4), intGlowMat(0x9fe8ff, 0.5), 0, 0.02, 0).scale.set(3, 0.3, 3);
      const steam = [];
      for (let i = 0; i < 8; i++) { const s = M(Sp(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, depthWrite: false }), 0, 0.3, 0); s.userData.p = [Math.cos(i * 0.8) * 0.7, Math.sin(i * 0.8) * 0.5, i / 8]; steam.push(s); }
      anim(steam[0], (o, t) => steam.forEach((s) => { const [x, z, ph] = s.userData.p; const k = (ph + t * 0.18) % 1; s.position.set(x + Math.sin(t * 0.5 + ph * 6) * 0.15, 0.25 + k * 1.4, z); s.material.opacity = 0.22 * Math.sin(k * Math.PI); s.scale.setScalar(0.7 + k * 1.2); }));
      anim(water, (o, t) => { o.material.emissiveIntensity = 0.3 + Math.sin(t * 1.3) * 0.06; });
      break;
    }
    case 'rock_falls': {
      [[-0.35, 0.3, -0.2, 0.45], [0.35, 0.35, -0.2, 0.4], [0, 0.85, -0.25, 0.38], [-0.3, 0.9, -0.3, 0.3], [0.3, 1.15, -0.3, 0.28], [0.5, 0.2, 0.25, 0.3]].forEach(([x, y, z, r]) => rock(r, x, y, z, 0x4e4a58));
      const fall = M(new THREE.PlaneGeometry(0.28, 1.0), makeMatUnique(0xbfeaff, { emissive: 0x5ab0d8, emissiveIntensity: 0.4, transparent: true, opacity: 0.75, side: THREE.DoubleSide }), 0.02, 0.55, 0.08);
      const pool = M(new THREE.CircleGeometry(0.45, 14), makeMatUnique(0x3f9fc8, { emissive: 0x1a5a7a, emissiveIntensity: 0.3 }), 0, 0.03, 0.3); pool.rotation.x = -Math.PI / 2;
      anim(fall, (o, t) => { o.scale.x = 1 + Math.sin(t * 8) * 0.06; o.material.opacity = 0.65 + Math.sin(t * 6) * 0.1; });
      for (let i = 0; i < 3; i++) M(Cy(0.04, 0.05, 0.9 + i * 0.25, 6), BAMBOO, -0.75 + i * 0.1, 0.45 + i * 0.12, -0.35);
      break;
    }
    case 'bamboo_fence': {
      for (let i = 0; i < 11; i++) { const h = 1.3 + ((i * 3) % 4) * 0.08; M(Cy(0.045, 0.05, h, 6), i % 2 ? BAMBOO : 0xb89e5a, -0.75 + i * 0.15, h / 2, 0); }
      [0.4, 1.0].forEach((y) => M(Bx(1.7, 0.05, 0.12), 0x7a6040, 0, y, 0.03));
      break;
    }
    case 'bamboo_bench': {
      for (let i = 0; i < 6; i++) M(Cy(0.055, 0.055, 1.5, 6), i % 2 ? BAMBOO : 0xd2bc7a, 0, 0.4, -0.2 + i * 0.08).rotation.z = Math.PI / 2;
      [-0.6, 0.6].forEach((x) => [-0.15, 0.15].forEach((z) => M(Cy(0.045, 0.045, 0.38, 6), 0xb89e5a, x, 0.19, z)));
      break;
    }
    case 'shishi_odoshi': {
      rock(0.3, 0.05, 0.12, 0.25, 0x5c5866);
      M(Cy(0.03, 0.03, 0.6, 6), BAMBOO, -0.12, 0.3, 0); M(Cy(0.03, 0.03, 0.6, 6), BAMBOO, 0.12, 0.3, 0);
      const piv = new THREE.Group(); piv.position.set(0, 0.5, 0); g.add(piv);
      const tube = M(Cy(0.06, 0.06, 0.8, 8), BAMBOO, 0, 0, 0, piv); tube.rotation.x = Math.PI / 2;
      const spout = M(Cy(0.035, 0.035, 0.5, 6), 0xb89e5a, 0, 0.75, -0.5); spout.rotation.x = 1.1;
      M(Cy(0.04, 0.04, 0.6, 6), 0xb89e5a, 0, 0.45, -0.6);
      g.userData.shishi = { piv, t: Math.random() * 6 };
      anim(piv, (o, t) => {
        const S = g.userData.shishi; const cyc = 6, k = ((t + S.t) % cyc) / cyc;
        const ang = k < 0.85 ? -0.35 + k / 0.85 * 0.7 : 0.35 - ((k - 0.85) / 0.15) * 0.7;
        o.rotation.x = k < 0.85 ? -0.35 + Math.pow(k / 0.85, 3) * 0.75 : ang;
        const tip = Math.floor((t + S.t) / cyc);
        if (S.last !== undefined && tip !== S.last) waTock(g);
        S.last = tip;
      });
      break;
    }
    case 'wood_notice': {
      M(Cy(0.04, 0.04, 1.0, 6), 0x5a3a26, 0, 0.5, 0);
      M(Bx(0.5, 0.42, 0.06), 0xb23a3a, 0, 1.15, 0);
      M(Bx(0.36, 0.28, 0.065), intTexMat({ map: waNoticeTex() }), 0, 1.13, 0.001);
      const r = M(new THREE.ConeGeometry(0.4, 0.18, 4), 0x7a2a2a, 0, 1.45, 0); r.rotation.y = Math.PI / 4; r.scale.z = 0.4;
      break;
    }
    case 'paper_lantern_stand': {
      M(Cy(0.14, 0.18, 0.05, 10), DARK, 0, 0.03, 0); M(Cy(0.025, 0.025, 0.9, 6), DARK, 0, 0.47, 0);
      const l = M(Sp(0.24, 12, 10), intGlowMat(0xfff0c8, 0.4), 0, 1.12, 0); l.scale.y = 1.15;
      [0.84, 1.4].forEach((y) => M(Cy(0.1, 0.1, 0.04, 10), DARK, 0, y, 0));
      for (let k = 0; k < 4; k++) M(Sp(0.03, 4, 3), PINK2, Math.cos(k * 1.6) * 0.2, 1.05 + k * 0.06, Math.sin(k * 1.6) * 0.2);
      break;
    }
    case 'kokedama': {
      M(Cy(0.17, 0.15, 0.03, 12), 0x2a2226, 0, 0.015, 0);
      M(new THREE.IcosahedronGeometry(0.12, 1), makeMat(0x4f7a3a, { flatShading: true }), 0, 0.13, 0);
      for (let k = 0; k < 3; k++) { const s = M(Cy(0.006, 0.006, 0.28, 3), 0x6aa84a, (k - 1) * 0.03, 0.36, 0); s.rotation.z = (k - 1) * 0.3; M(Sp(0.04, 5, 3), 0x7cbf4a, 0, 0.14, 0, s).scale.set(1.4, 0.3, 0.8); }
      break;
    }
    case 'frog_statue': {
      const st = makeMat(0x9a9aa2, { flatShading: true });
      const b = M(Sp(0.22, 10, 8), st, 0, 0.18, 0); b.scale.set(1.1, 0.8, 1);
      M(Sp(0.15, 10, 8), st, 0, 0.32, 0.1);
      [-0.08, 0.08].forEach((x) => { M(Sp(0.05, 6, 5), st, x, 0.42, 0.13); M(Sp(0.02, 4, 3), 0x3a3a44, x, 0.44, 0.17); });
      [-1, 1].forEach((s) => M(Sp(0.07, 6, 5), st, s * 0.18, 0.06, 0.12).scale.set(1, 0.5, 1.4));
      break;
    }
    case 'ground_spot': {
      M(Cy(0.1, 0.1, 0.04, 10), 0x2a2a30, 0, 0.02, 0);
      M(Cy(0.07, 0.07, 0.01, 10), intGlowMat(0xfff4d8, 0.6), 0, 0.045, 0);
      const beam = M(new THREE.CylinderGeometry(0.08, 0.45, 1.6, 10, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0.08, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), 0, 0.82, 0);
      anim(beam, (o) => { o.visible = state.timeIndex !== 0 || !!state.insideHouse; });
      break;
    }
  }
  g.traverse((o) => { if (o.isMesh && !(o.material && o.material.blending === THREE.AdditiveBlending)) o.castShadow = true; });
  return g;
}
function waTock(g) {
  if (!g.parent) return;
  const me = players.find((q) => q.id === (isOnline() ? LOCAL_PID : 1)) || players[0];
  const wp = g.getWorldPosition(new THREE.Vector3());
  const d = Math.hypot(wp.x - me.x, wp.z - me.z);
  if (d > 9) return;
  const c = SFX.audioCtx && SFX.audioCtx(); if (!c) return;
  const out = SFX.musicOut ? SFX.musicOut() : c.destination, t = c.currentTime;
  const o = c.createOscillator(), gn = c.createGain();
  o.type = 'triangle'; o.frequency.setValueAtTime(820, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.06);
  gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.3 * (1 - d / 10), t + 0.004); gn.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
  o.connect(gn); gn.connect(out); o.start(t); o.stop(t + 0.2);
}
function waSakuraPaperTex() { return intCanvas('wapaper', 16, 16, (x) => { x.fillStyle = '#f6ead8'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#e88ab4'; [[4, 5], [10, 9], [6, 11]].forEach(([a, b]) => { x.fillRect(a, b, 2, 2); x.fillRect(a - 1, b + 1, 1, 1); x.fillRect(a + 2, b - 1, 1, 1); }); x.fillStyle = '#5a3a26'; x.fillRect(2, 3, 9, 1); }); }
function waBambooTex() { return intCanvas('wabamboo', 32, 16, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = i % 2 ? '#a68a52' : '#b89e62'; x.fillRect(0, i, 32, 1); } x.fillStyle = '#7a6040'; for (let i = 4; i < 32; i += 9) x.fillRect(i, 0, 1, 16); }); }
function waNoticeTex() { return intCanvas('wanotice', 16, 16, (x) => { x.fillStyle = '#f1e2c8'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#5a3a26'; for (let i = 0; i < 4; i++) x.fillRect(3 + i * 3, 3, 1, 10); }); }
