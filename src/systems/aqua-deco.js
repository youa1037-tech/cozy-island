// ============================================================================
// [🌊 바닷속 아쿠아리움 세트] 12종 + 깊은 바다 벽지 · 물빛 바닥 (+ 산호초 낮은 수조는 fish-tanks.js)
//
//  빛나는 해초(살랑) · 분홍 산호 · 진주 조개(뚜껑이 열렸다 닫힘) · 정어리 기둥 수조(작은 물고기 떼가 빙글빙글)
//  유리 바닥 수조(발밑으로 물고기 그림자가 지나감) · 분수 물줄기(포물선) · 해파리 조명(둥실) · 라바 램프(방울이 오르내림)
//  바다 신전 기둥 · 물빛 둥근 받침 · 불가사리 · 소라 조명
//  - 은은하게 빛나는 재질이라 밤이나 어두운 방에서 예쁨 (interior-deco.js INTD가 저녁·밤에 더 밝힘)
// ============================================================================
const AQUA_CATALOG = {
  glow_seaweed: { name: '빛나는 해초', icon: '🌿', price: 900, desc: '연두에서 하늘색으로 빛나는 키 큰 해초 · 살랑 흔들려요' },
  pink_coral: { name: '분홍 산호', icon: '🪸', price: 1100, desc: '가지를 뻗은 분홍 산호 · 은은하게 빛나요' },
  clam_pearl: { name: '진주 조개', icon: '🦪', price: 1500, desc: '천천히 입을 열면 빛나는 진주가 보여요' },
  sardine_tower: { name: '정어리 기둥 수조', icon: '🐟', price: 4200, desc: '둥근 유리 기둥 속 정어리 떼가 빙글빙글 돌아요' },
  glass_floor_tank: { name: '유리 바닥 수조', icon: '🟦', price: 2400, desc: '밟고 지나갈 수 있는 유리 바닥 · 발밑으로 물고기가 지나가요' },
  water_jet: { name: '분수 물줄기', icon: '⛲', price: 1300, desc: '바닥에서 포물선으로 솟는 물줄기' },
  jelly_lamp: { name: '해파리 조명', icon: '🪼', price: 1200, desc: '둥실둥실 떠 있는 해파리 모양 조명' },
  lava_lamp: { name: '라바 램프', icon: '🫧', price: 700, desc: '보랏빛 유리 속 방울이 천천히 오르내려요' },
  sea_arch: { name: '바다 신전 기둥', icon: '🏛️', price: 3000, desc: '파란 기둥 두 개와 들보 · 바닷속 신전 느낌' },
  aqua_pedestal: { name: '물빛 둥근 받침', icon: '🔵', price: 800, desc: '물결 빛이 일렁이는 낮고 둥근 받침 · 올라설 수 있어요' },
  starfish_pair: { name: '불가사리', icon: '⭐', price: 300, desc: '바닥에 놓는 노랑·주황 불가사리 한 쌍' },
  conch_lamp: { name: '소라 조명', icon: '🐚', price: 850, desc: '안쪽이 분홍빛으로 빛나는 커다란 소라' },
};
Object.keys(AQUA_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, AQUA_CATALOG[id]); });
Object.assign(FURN_FOOT, {
  glow_seaweed: [0.3, 0.25], pink_coral: [0.4, 0.3], clam_pearl: [0.42, 0.36], sardine_tower: [0.55, 0.55], water_jet: [0.15, 0.15],
  jelly_lamp: [0.3, 0.3], lava_lamp: [0.15, 0.15], sea_arch: [1.25, 0.28], conch_lamp: [0.32, 0.28],
});
['glass_floor_tank', 'aqua_pedestal', 'starfish_pair'].forEach((t) => FURN_PASS.add(t));
FURNITURE_SETS.push({ id: 'undersea', icon: '🌊', name: '바닷속 아쿠아리움 세트', items: [...Object.keys(AQUA_CATALOG), 'reef_tank'], b: 6000 });
WALL_STYLES.push({ id: 'deep_sea', name: '깊은 바다 벽지', color: 0x14254a, pattern: 'deepsea', accent: '#3a5a9a' });
FLOOR_STYLES.push({ id: 'ocean_floor', name: '물빛 바닥', color: 0x5ab0e0, pattern: 'oceanfloor', accent: '#9ae0ff' });
if (typeof LAMP_TYPES !== 'undefined') Object.assign(LAMP_TYPES, {
  glow_seaweed: [0x8af0c8, 0.6], pink_coral: [0xff9ac0, 0.5], clam_pearl: [0xf4f0ff, 0.6], sardine_tower: [0x8fe0ff, 0.9], glass_floor_tank: [0x7ad8ff, 0.7],
  jelly_lamp: [0xc8b0ff, 1.0], lava_lamp: [0xc070ff, 0.6], conch_lamp: [0xffb0c8, 0.8], aqua_pedestal: [0x7ae8f0, 0.5],
});

function aquaPatternDraw(ctx, style) {
  if (style.pattern === 'deepsea') {
    const g = ctx.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, '#0c1834'); g.addColorStop(1, '#1e3a6a'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; for (let i = 0; i < 40; i++) ctx.fillRect((i * 37) % 128, (i * 53) % 90, 1, 1);
    ctx.fillStyle = 'rgba(120,170,230,0.45)';
    for (let i = 0; i < 26; i++) { const x = 20 + ((i * 29) % 90), y = 70 + ((i * 17) % 26); ctx.beginPath(); ctx.ellipse(x, y, 3, 1.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x - 5, y - 1.5); ctx.lineTo(x - 5, y + 1.5); ctx.fill(); }
    return true;
  }
  if (style.pattern === 'oceanfloor') {
    const g = ctx.createLinearGradient(0, 0, 128, 128); g.addColorStop(0, '#5ab4e4'); g.addColorStop(1, '#3e98d0'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = 'rgba(200,245,255,0.35)'; ctx.lineWidth = 2;
    for (let y = 8; y < 128; y += 22) { ctx.beginPath(); for (let x = 0; x <= 128; x += 8) ctx.lineTo(x, y + Math.sin((x + y) * 0.12) * 4); ctx.stroke(); }
    return true;
  }
  return false;
}

function aquaDecoBuildMesh(type) {
  if (!AQUA_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const Cy = (a, b, h, s, ...r) => new THREE.CylinderGeometry(a, b, h, s || 12, ...r);
  const Sp = (r, a, b, ...rest) => new THREE.SphereGeometry(r, a || 12, b || 8, ...rest);
  const anim = (obj, fn) => { INTD.anim.push({ obj, fn }); };
  const glass = (op) => intMat(0xd8f6ff, { transparent: true, opacity: op || 0.16, depthWrite: false });
  const water = () => intTexMat({ map: typeof tankWaterTex === 'function' ? tankWaterTex() : null, color: 0xffffff, emissive: 0x2a8ab0, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 });
  switch (type) {
    case 'glow_seaweed': {
      [[0, 0, 1.9, 0], [0.12, 0.06, 1.4, 1.2], [-0.12, -0.04, 1.6, 2.3]].forEach(([x, z, h, ph], j) => {
        const n = 6, segH = h / n; let par = new THREE.Group(); par.position.set(x, 0, z); g.add(par);
        const segs = [];
        for (let k = 0; k < n; k++) {
          const s = new THREE.Group(); s.position.y = k ? segH : 0; par.add(s);
          const c = new THREE.Color(0x6af06a).lerp(new THREE.Color(0x7ae8ff), k / n);
          const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.11 - k * 0.012, segH * 1.25, 4), intGlowMat(c.getHex(), 0.45)); leaf.position.y = segH / 2; leaf.scale.z = 0.35; s.add(leaf);
          segs.push(s); par = s;
        }
        anim(segs[0].parent, (o, t) => { segs.forEach((s, k) => { s.rotation.z = Math.sin(t * 0.9 + ph - k * 0.5) * 0.12; s.rotation.x = Math.sin(t * 0.6 + ph * 1.3 - k * 0.4) * 0.06; }); });
      });
      M(Sp(0.18, 10, 6), 0x5a6a7a, 0, 0.06, 0).scale.set(1.4, 0.5, 1.1);
      break;
    }
    case 'pink_coral': {
      const pm = intGlowMat(0xff8ab4, 0.35), lm = intGlowMat(0xffc0d8, 0.5);
      M(Sp(0.22, 10, 6), 0x6a7a8a, 0, 0.08, 0).scale.set(1.3, 0.55, 1);
      const branch = (par, len, r, depth) => {
        const m = new THREE.Mesh(Cy(r * 0.7, r, len, 6), pm); m.position.y = len / 2; par.add(m);
        const tip = new THREE.Group(); tip.position.y = len; par.add(tip);
        if (depth <= 0) { const b = new THREE.Mesh(Sp(r * 1.3, 6, 5), lm); tip.add(b); return; }
        [-1, 1].forEach((s) => { const pv = new THREE.Group(); pv.rotation.set(s * 0.15, s * 0.9 + depth, s * 0.55); tip.add(pv); branch(pv, len * 0.72, r * 0.72, depth - 1); });
      };
      [[-0.1, 0.1, 0.4], [0.12, -0.08, 0.35], [0.0, 0.0, 0.48]].forEach(([x, z, l], i) => { const pv = new THREE.Group(); pv.position.set(x, 0.12, z); pv.rotation.set((i - 1) * 0.25, i, (i - 1) * 0.3); g.add(pv); branch(pv, l, 0.045, 3); });
      break;
    }
    case 'clam_pearl': {
      const shellTex = intCanvas('clamridge', 32, 32, (x) => { x.fillStyle = '#e8c8d8'; x.fillRect(0, 0, 32, 32); x.fillStyle = '#c898b8'; for (let i = 0; i < 32; i += 4) x.fillRect(i, 0, 2, 32); });
      const sm = intTexMat({ map: shellTex, side: THREE.DoubleSide });
      const low = M(Sp(0.4, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), sm, 0, 0.22, 0); low.scale.set(1, 0.55, 0.85);
      const lidP = new THREE.Group(); lidP.position.set(0, 0.22, -0.3); g.add(lidP);
      const lid = M(Sp(0.4, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), sm, 0, 0, 0.3, lidP); lid.scale.set(1, 0.5, 0.85);
      M(Cy(0.36, 0.36, 0.02, 18), intMat(0xf6e8f0), 0, 0.2, 0).scale.z = 0.85;
      const pearl = M(Sp(0.1, 14, 10), intGlowMat(0xf8f4ff, 0.75), 0, 0.3, 0.02);
      anim(lidP, (o, t) => { const k = (Math.sin(t * 0.5) + 1) / 2; o.rotation.x = -0.15 - k * 0.75; });
      anim(pearl, (o, t) => { o.scale.setScalar(1 + Math.sin(t * 1.3) * 0.05); });
      break;
    }
    case 'sardine_tower': {
      M(Cy(0.58, 0.62, 0.16, 24), 0x1e4a56, 0, 0.08, 0);
      M(Cy(0.6, 0.6, 0.02, 24), intGlowMat(0x5ad8e8, 0.4), 0, 0.165, 0);
      M(Cy(0.52, 0.52, 2.3, 24, 1, true), water(), 0, 1.32, 0).material.side = THREE.BackSide;
      const gl = M(Cy(0.55, 0.55, 2.4, 24, 1, true), glass(0.14), 0, 1.36, 0); gl.renderOrder = 3;
      M(Cy(0.58, 0.58, 0.1, 24), 0x1e4a56, 0, 2.6, 0);
      const school = new THREE.Group(); school.position.y = 1.3; g.add(school);
      const fm = intMat(0xc8d8e8, { emissive: 0x3a5a7a, emissiveIntensity: 0.5 }), bm = intMat(0x4a6a8a);
      const fishes = [];
      for (let i = 0; i < 46; i++) {
        const f = new THREE.Group(); const b = new THREE.Mesh(Sp(0.05, 6, 4), fm); b.scale.set(0.45, 0.6, 1.6); f.add(b);
        const tl = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.05, 3), bm); tl.rotation.x = -Math.PI / 2; tl.position.z = -0.09; f.add(tl);
        f.userData = { a: (i / 46) * Math.PI * 2 * 3, r: 0.18 + (i % 5) * 0.06, y: ((i * 7) % 23) / 23 * 1.7 - 0.85, sp: 0.6 + (i % 4) * 0.08 };
        school.add(f); fishes.push(f);
      }
      anim(school, (o, t) => { fishes.forEach((f) => { const u = f.userData, a = u.a + t * u.sp; f.position.set(Math.cos(a) * u.r, u.y + Math.sin(t * 0.5 + u.a) * 0.08, Math.sin(a) * u.r); f.rotation.y = -a; }); });
      break;
    }
    case 'glass_floor_tank': {
      const fr = intMat(0x16323e);
      M(new THREE.BoxGeometry(2.0, 0.05, 1.4), fr, 0, 0.025, 0);
      const wtex = intCanvas('floorcaustic', 64, 64, (x) => { x.fillStyle = '#2a90c8'; x.fillRect(0, 0, 64, 64); x.strokeStyle = 'rgba(200,250,255,0.55)'; x.lineWidth = 1.5; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc((i * 23) % 64, (i * 41) % 64, 6 + (i % 3) * 3, 0, Math.PI * 2); x.stroke(); } });
      const wm = intTexMat({ map: wtex, emissive: 0x1a6a9a, emissiveIntensity: 0.7 });
      const wp = M(new THREE.PlaneGeometry(1.84, 1.24), wm, 0, 0.052, 0); wp.rotation.x = -Math.PI / 2;
      anim(wp, (o, t) => { o.material.map.offset.set(t * 0.03, t * 0.02); });
      const fish = new THREE.Group(); fish.position.y = 0.056; g.add(fish);
      const sm = intMat(0x0e3a5a, { transparent: true, opacity: 0.55, depthWrite: false });
      for (let i = 0; i < 5; i++) { const f = new THREE.Group(); const b = new THREE.Mesh(new THREE.CircleGeometry(0.08, 10), sm); b.scale.set(0.45, 1.3, 1); b.rotation.x = -Math.PI / 2; f.add(b); const tl = new THREE.Mesh(new THREE.CircleGeometry(0.05, 3), sm); tl.rotation.x = -Math.PI / 2; tl.position.z = -0.12; f.add(tl); f.userData = { ph: i * 1.3, sp: 0.25 + i * 0.05, ry: 0.35 + (i % 3) * 0.12 }; fish.add(f); }
      anim(fish, (o, t) => { o.children.forEach((f) => { const u = f.userData, a = t * u.sp + u.ph; f.position.set(Math.sin(a) * 0.72, 0, Math.sin(a * 2) * u.ry); f.rotation.y = Math.atan2(Math.cos(a) * 0.72, Math.cos(a * 2) * 2 * u.ry); }); });
      const gl = M(new THREE.PlaneGeometry(1.84, 1.24), glass(0.18), 0, 0.06, 0); gl.rotation.x = -Math.PI / 2; gl.renderOrder = 3;
      [[0, 0.7, 2.0, 0.06], [0, -0.7, 2.0, 0.06]].forEach(([x, z, w, d]) => M(new THREE.BoxGeometry(w, 0.07, d), fr, x, 0.035, z));
      [[-1, 0], [1, 0]].forEach(([s]) => M(new THREE.BoxGeometry(0.06, 0.07, 1.4), fr, s * 0.97, 0.035, 0));
      break;
    }
    case 'water_jet': {
      M(Cy(0.07, 0.09, 0.05, 12), 0xc8ccd0, 0, 0.025, 0);
      const drops = new THREE.Group(); g.add(drops);
      const dm = intMat(0xd8f6ff, { transparent: true, opacity: 0.75, emissive: 0x6ac0e8, emissiveIntensity: 0.4 });
      for (let i = 0; i < 26; i++) { const d = new THREE.Mesh(Sp(0.035 - (i % 3) * 0.006, 6, 4), dm); d.userData.k = i / 26; drops.add(d); }
      anim(drops, (o, t) => { o.children.forEach((d) => { const k = (d.userData.k + t * 0.55) % 1; d.position.set(0, 0.05 + 4 * 1.0 * k * (1 - k), k * 1.6); d.scale.setScalar(1 - k * 0.35); }); });
      break;
    }
    case 'jelly_lamp': {
      M(Cy(0.16, 0.2, 0.05, 14), 0x2a3a5a, 0, 0.025, 0);
      M(Cy(0.012, 0.012, 1.2, 6), intMat(0xd8f0ff, { transparent: true, opacity: 0.35 }), 0, 0.62, 0);
      const J = new THREE.Group(); J.position.y = 1.35; g.add(J);
      const bell = M(Sp(0.32, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), intGlowMat(0xc8b4ff, 0.55), 0, 0, 0, J); bell.scale.y = 0.75; bell.material.transparent = true; bell.material.opacity = 0.85;
      M(Sp(0.13, 10, 8), intGlowMat(0xffc8e8, 0.7), 0, 0.08, 0, J).scale.set(1.3, 0.6, 1.3);
      const tg = new THREE.Group(); J.add(tg);
      for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, l = 0.4 + (i % 3) * 0.15; const t = new THREE.Mesh(Cy(0.012, 0.004, l, 4), intGlowMat(0xe0d4ff, 0.5)); t.position.set(Math.cos(a) * 0.2, -l / 2, Math.sin(a) * 0.2); tg.add(t); }
      anim(J, (o, t) => { o.position.y = 1.35 + Math.sin(t * 0.8) * 0.08; const k = Math.max(0, Math.sin(t * 1.6)); o.children[0].scale.set(1 + k * 0.08, 0.75 - k * 0.08, 1 + k * 0.08); });
      break;
    }
    case 'lava_lamp': {
      M(Cy(0.13, 0.17, 0.22, 14), 0x6a6e78, 0, 0.11, 0);
      M(Cy(0.11, 0.13, 0.55, 14), intMat(0xa868e8, { transparent: true, opacity: 0.55, emissive: 0x6a2aa8, emissiveIntensity: 0.6 }), 0, 0.5, 0);
      M(Cy(0.05, 0.11, 0.14, 14), 0x6a6e78, 0, 0.84, 0);
      const blobs = new THREE.Group(); g.add(blobs);
      for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(Sp(0.045 + i * 0.01, 10, 8), intGlowMat(0xff8a3a, 0.8)); b.userData.ph = i * 1.6; blobs.add(b); }
      anim(blobs, (o, t) => { o.children.forEach((b, i) => { const k = (Math.sin(t * 0.35 + b.userData.ph) + 1) / 2; b.position.set(Math.sin(i * 2) * 0.03, 0.3 + k * 0.42, Math.cos(i * 2) * 0.03); b.scale.set(1, 1.2 + Math.sin(t + i) * 0.2, 1); }); });
      break;
    }
    case 'sea_arch': {
      const blue = intMat(0x3a6ad8, { emissive: 0x10204a, emissiveIntensity: 0.5 }), light = intMat(0x5a8af0, { emissive: 0x18306a, emissiveIntensity: 0.5 });
      [-1.0, 1.0].forEach((x) => {
        M(new THREE.BoxGeometry(0.5, 0.16, 0.5), light, x, 0.08, 0);
        const col = M(Cy(0.17, 0.19, 2.3, 12), blue, x, 1.31, 0);
        for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; M(new THREE.BoxGeometry(0.03, 2.25, 0.03), light, x + Math.cos(a) * 0.18, 1.31, Math.sin(a) * 0.18); }
        M(new THREE.BoxGeometry(0.46, 0.12, 0.46), light, x, 2.52, 0);
        [-1, 1].forEach((s) => { const v = M(new THREE.TorusGeometry(0.08, 0.035, 6, 12), light, x + s * 0.2, 2.5, 0.0); v.rotation.y = Math.PI / 2; });
        void col;
      });
      M(new THREE.BoxGeometry(2.7, 0.24, 0.5), blue, 0, 2.7, 0);
      M(new THREE.BoxGeometry(2.8, 0.08, 0.56), light, 0, 2.86, 0);
      break;
    }
    case 'aqua_pedestal': {
      M(Cy(0.75, 0.8, 0.14, 28), 0x1e4a56, 0, 0.07, 0);
      const top = M(Cy(0.72, 0.72, 0.02, 28), intTexMat({ map: intCanvas('pedwave', 32, 32, (x) => { x.fillStyle = '#4ad0d8'; x.fillRect(0, 0, 32, 32); x.strokeStyle = 'rgba(230,255,255,0.6)'; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(16, 16, 3 + i * 3.5, 0, Math.PI * 2); x.stroke(); } }), emissive: 0x2a9aa8, emissiveIntensity: 0.6 }), 0, 0.15, 0);
      anim(top, (o, t) => { o.rotation.y = t * 0.15; });
      break;
    }
    case 'starfish_pair': {
      [[-0.15, 0.05, 0xf0c040, 0.5], [0.18, -0.06, 0xff8a5a, 1.7]].forEach(([x, z, c, r]) => {
        const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2 + Math.PI / 2, rr = k % 2 ? 0.07 : 0.18; k ? st.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : st.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        const geo = new THREE.ExtrudeGeometry(st, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }); geo.rotateX(-Math.PI / 2);
        const m = M(geo, c, x, 0.0, z); m.rotation.y = r;
      });
      break;
    }
    case 'conch_lamp': {
      const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.03 + Math.sin(t * Math.PI * 0.95) * 0.26 * (1 - t * 0.3), t * 0.7)); }
      const shell = M(new THREE.LatheGeometry(pts, 14), intMat(0xf0dcc8, { side: THREE.DoubleSide }), 0, 0.05, 0); shell.rotation.z = Math.PI / 2 - 0.35; shell.position.set(0.3, 0.26, 0);
      for (let k = 0; k < 5; k++) { const r = M(new THREE.TorusGeometry(0.2 - k * 0.03, 0.02, 6, 16), 0xe0c4a8, 0.25 - k * 0.11, 0.32 + k * 0.04, 0); r.rotation.y = Math.PI / 2; }
      M(new THREE.ConeGeometry(0.08, 0.3, 10), 0xe0c4a8, -0.32, 0.5, 0).rotation.z = 0.9;
      M(Sp(0.16, 12, 8), intGlowMat(0xffb0c8, 0.75), 0.38, 0.27, 0).scale.set(0.5, 1, 1);
      break;
    }
  }
  return g;
}
