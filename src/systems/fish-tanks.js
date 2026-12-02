// ============================================================================
// [어항 가구] 낚은 물고기를 넣어 두는 어항 3종 (E로 넣기 / 꺼내기 — yard-deco.js 방식 그대로)
//
//  🐠 어항 수조 (원래 있던 것, 새로 꾸밈) — 원목 받침장 위 유리 수조 · 이끼 언덕·돌·수초·작은 꽃 · 기포 · 위 조명 (4마리)
//  🫘 콩 모양 어항 — 바닥에 두는 낮은 강낭콩 모양 유리 어항 · 초록 이끼 언덕과 유목 · 알록달록 수초 (3마리)
//  🗄️ 2단 수납 어항 — 검은 장 안에 둥근 창 어항 두 칸 (위: 짙은 자갈과 유목 / 아래: 분홍 모래와 돌탑) (4마리, 두 칸에 나눠 헤엄)
//  - 물고기는 actors/fish-models.js의 모델을 작게 써서, 어항 안을 천천히 8자로 돌며 헤엄침
//  - 물은 스스로 은은히 빛나서 밤에 조명처럼 보임
// ============================================================================
const TANK_CAP = { aquarium: 4, kidney_tank: 3, cabinet_tank: 4, reef_tank: 4 };
const TANK_CATALOG = {
  kidney_tank: { name: '콩 모양 어항', icon: '🫘', price: 2200, desc: '이끼 언덕과 수초를 꾸민 낮은 유리 어항 · E로 물고기를 3마리까지 넣어요' },
  reef_tank: { name: '산호초 낮은 수조', icon: '🪸', price: 2600, desc: '하얀 모래에 산호·불가사리를 꾸민 넓고 낮은 수조 · E로 물고기를 4마리까지 넣어요' },
  cabinet_tank: { name: '2단 수납 어항', icon: '🗄️', price: 2800, desc: '검은 장 안 둥근 창 어항 두 칸 · E로 물고기를 4마리까지 넣어요' },
};
Object.keys(TANK_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, TANK_CATALOG[id]); });
Object.assign(FURN_FOOT, { kidney_tank: [0.72, 0.46], cabinet_tank: [0.56, 0.3], reef_tank: [0.85, 0.52] });
if (typeof LAMP_TYPES !== 'undefined') Object.assign(LAMP_TYPES, { kidney_tank: [0x8fd8ff, 0.5], cabinet_tank: [0x8fd8ff, 0.6], reef_tank: [0x8fe8ff, 0.7] });
if (typeof YARD_TYPES !== 'undefined') ['kidney_tank', 'cabinet_tank', 'reef_tank'].forEach((t) => { if (!YARD_TYPES.includes(t)) YARD_TYPES.push(t); YARD_ACT[t] = 1.6; });
FURNITURE_SETS.push({ id: 'aqua_home', icon: '🐠', name: '집 안 어항 세트', items: ['aquarium', 'kidney_tank', 'cabinet_tank'], b: 2500 });

function tankWaterTex() {
  return intCanvas('tankwater', 32, 64, (x) => {
    const g = x.createLinearGradient(0, 0, 0, 64); g.addColorStop(0, '#9ff0ff'); g.addColorStop(0.45, '#3fb8d8'); g.addColorStop(1, '#16587a');
    x.fillStyle = g; x.fillRect(0, 0, 32, 64);
    x.fillStyle = 'rgba(255,255,255,0.12)'; [[4, 6], [14, 3], [24, 8]].forEach(([a, w]) => { x.beginPath(); x.moveTo(a, 0); x.lineTo(a + w, 0); x.lineTo(a + w * 2.5, 64); x.lineTo(a + w * 1.2, 64); x.fill(); });
  });
}
// 수조 속 꾸밈 (이끼 언덕 · 돌 · 수초 · 작은 꽃) — box: {x0,x1,y0,z0,z1}
function tankScape(g, B, style, seed) {
  let s = seed || 7;
  const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const M = (geo, c, x, y, z, o) => { const m = new THREE.Mesh(geo, intMat(c, o)); m.position.set(x, y, z); g.add(m); return m; };
  const W = B.x1 - B.x0, D = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const sand = style === 'pink' ? 0xe8b4b0 : style === 'dark' ? 0x4a4a50 : style === 'reef' ? 0xf4eedc : 0xe8d8a8;
  if (B.shape) { const sg = new THREE.ShapeGeometry(B.shape); sg.rotateX(-Math.PI / 2); const m = new THREE.Mesh(sg, intMat(sand)); m.scale.set(0.94, 1, 0.92); m.position.y = B.y0 + 0.03; g.add(m); } // 콩 모양 바닥
  else M(new THREE.BoxGeometry(W, 0.05, D), sand, cx, B.y0 + 0.025, cz);
  for (let i = 0; i < 10; i++) M(new THREE.DodecahedronGeometry(0.02 + rnd() * 0.02, 0), [0xf0ece0, 0xb8b0a0, 0x8a8a90][i % 3], B.x0 + 0.05 + rnd() * (W - 0.1), B.y0 + 0.05, B.z0 + 0.04 + rnd() * (D - 0.08));
  if (style === 'reef') { // 산호 · 불가사리 · 조개
    const cc = [0xff8aa8, 0xffb070, 0xc890ff, 0x6ae0d0];
    for (let i = 0; i < 5; i++) { const x = B.x0 + 0.12 + rnd() * (W - 0.24), z = B.z0 + 0.05 + rnd() * D * 0.5; for (let k = 0; k < 4; k++) { const b = M(new THREE.CylinderGeometry(0.012, 0.02, 0.14 + rnd() * 0.1, 5), cc[i % 4], x + (rnd() - 0.5) * 0.06, B.y0 + 0.1, z + (rnd() - 0.5) * 0.04, { emissive: cc[i % 4], emissiveIntensity: 0.3 }); b.rotation.set((rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9); } }
    for (let i = 0; i < 4; i++) { const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, r = k % 2 ? 0.02 : 0.05; k ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const sg = new THREE.ShapeGeometry(st); sg.rotateX(-Math.PI / 2); const m = new THREE.Mesh(sg, intMat([0xf0c040, 0xff8a5a][i % 2])); m.position.set(B.x0 + 0.1 + rnd() * (W - 0.2), B.y0 + 0.056, B.z0 + 0.06 + rnd() * (D - 0.12)); m.rotation.y = rnd() * 3; g.add(m); }
  } else if (style !== 'pink') { // 이끼 언덕
    const hill = M(new THREE.SphereGeometry(0.5, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), 0x4a9a3a, cx - W * 0.15, B.y0 + 0.04, cz - D * 0.1); hill.scale.set(W * 0.6, Math.min(0.32, (B.y1 - B.y0) * 0.5), D * 0.9);
    for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, r = rnd() * 0.4; M(new THREE.SphereGeometry(0.04 + rnd() * 0.03, 6, 5), [0x6ab84a, 0x3e8a32, 0x8ac85a][i % 3], cx - W * 0.15 + Math.cos(a) * W * 0.25 * r, B.y0 + 0.08 + rnd() * 0.06, cz - D * 0.1 + Math.sin(a) * D * 0.3 * r).scale.y = 0.6; }
    const log = M(new THREE.CylinderGeometry(0.025, 0.04, W * 0.45, 6), 0x6a4a2e, cx + W * 0.12, B.y0 + 0.1, cz - D * 0.15); log.rotation.set(0.3, 0.4, 1.2);
  }
  // 돌 (탑)
  const rockC = style === 'pink' ? [0xa89e94, 0x8a827a, 0xc8c0b4] : [0x8a8a86, 0x6a6a68, 0xa8a49c];
  const stack = style === 'pink' ? 4 : 3;
  for (let i = 0; i < stack; i++) { const r = M(new THREE.DodecahedronGeometry(0.06 - i * 0.008, 0), rockC[i % 3], cx + W * 0.25 + (rnd() - 0.5) * 0.04, B.y0 + 0.08 + i * 0.075, cz - D * 0.2); r.scale.y = 0.75; r.rotation.y = rnd() * 3; }
  M(new THREE.DodecahedronGeometry(0.07, 0), rockC[1], cx - W * 0.35, B.y0 + 0.07, cz + D * 0.05).scale.y = 0.6;
  // 수초 (살랑)
  const weeds = [];
  const wc = style === 'pink' ? [0xf07aa0, 0x6ac0a0] : [0x4ab84a, 0x2e8a3a, 0x8acc4a];
  for (let i = 0; i < (style === 'pink' ? 5 : 8); i++) {
    const x = B.x0 + 0.06 + rnd() * (W - 0.12), z = B.z0 + 0.03 + rnd() * D * 0.45, h = (B.y1 - B.y0) * (0.35 + rnd() * 0.4);
    const pv = new THREE.Group(); pv.position.set(x, B.y0 + 0.05, z); g.add(pv);
    const m = new THREE.Mesh(new THREE.ConeGeometry(0.022, h, 4), intMat(wc[i % wc.length])); m.position.y = h / 2; pv.add(m);
    weeds.push(pv);
  }
  // 작은 꽃 (말미잘 같은 알록달록)
  const fl = [0x6ad0f0, 0xf0a0c8, 0xf0d060, 0x9ae0b0];
  for (let i = 0; i < 6; i++) { const x = B.x0 + 0.08 + rnd() * (W - 0.16), z = cz + (rnd() - 0.2) * D * 0.5; M(new THREE.SphereGeometry(0.025, 6, 5), fl[i % 4], x, B.y0 + 0.07 + rnd() * 0.05, z, { emissive: fl[i % 4], emissiveIntensity: 0.25 }); }
  // 기포
  const bub = [];
  const bm = intMat(0xeefaff, { transparent: true, opacity: 0.7 });
  for (let i = 0; i < 6; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.012 + (i % 3) * 0.004, 5, 4), bm); g.add(b); bub.push({ m: b, x: cx + W * 0.25, z: cz - D * 0.2, ph: i / 6 }); }
  return { weeds, bub };
}
function tankWaterBox(g, B, glass) {
  const W = B.x1 - B.x0, H = B.y1 - B.y0, D = B.z1 - B.z0, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), intTexMat({ map: tankWaterTex(), emissive: 0x2a7a9a, emissiveIntensity: 0.55 }));
  back.position.set(cx, B.y0 + H / 2, B.z0 + 0.005); g.add(back);
  [-1, 1].forEach((s) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(D, H), intTexMat({ map: tankWaterTex(), emissive: 0x2a7a9a, emissiveIntensity: 0.45 })); p.rotation.y = -s * Math.PI / 2; p.position.set(s < 0 ? B.x0 + 0.005 : B.x1 - 0.005, B.y0 + H / 2, cz); g.add(p); });
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(W, D), intMat(0xbff4ff, { transparent: true, opacity: 0.35, depthWrite: false })); surf.rotation.x = -Math.PI / 2; surf.position.set(cx, B.y1 - 0.02, cz); g.add(surf);
  if (glass !== false) {
    const gl = new THREE.Mesh(new THREE.PlaneGeometry(W, H), intMat(0xd8f6ff, { transparent: true, opacity: 0.12, depthWrite: false })); gl.position.set(cx, B.y0 + H / 2, B.z1); gl.renderOrder = 3; g.add(gl);
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(W * 0.08, H * 1.05), intMat(0xffffff, { transparent: true, opacity: 0.22, depthWrite: false })); sh.position.set(cx - W * 0.3, B.y0 + H / 2, B.z1 + 0.003); sh.rotation.z = -0.35; sh.renderOrder = 4; g.add(sh);
  }
}

function tankBuildMesh(type) {
  if (!TANK_CAP[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const tanks = [];
  if (type === 'aquarium') {
    const WAL = 0x5a3e2a;
    M(new THREE.BoxGeometry(1.36, 0.56, 0.52), WAL, 0, 0.28, 0);
    [-0.33, 0.33].forEach((x) => { M(new THREE.BoxGeometry(0.62, 0.44, 0.01), 0x6a4a32, x, 0.28, 0.262); M(new THREE.SphereGeometry(0.02, 6, 5), 0xc8a04a, x + (x < 0 ? 0.24 : -0.24), 0.3, 0.27); });
    M(new THREE.BoxGeometry(1.4, 0.04, 0.56), 0x3a2818, 0, 0.58, 0);
    const B = { x0: -0.6, x1: 0.6, y0: 0.6, y1: 1.2, z0: -0.22, z1: 0.22 };
    tankWaterBox(g, B);
    const sc = tankScape(g, B, 'green', 11);
    [B.y0 + 0.01, B.y1].forEach((y) => M(new THREE.BoxGeometry(1.24, 0.03, 0.47), 0x1e2228, 0, y, 0));
    [-0.615, 0.615].forEach((x) => M(new THREE.BoxGeometry(0.02, 0.6, 0.02), 0x1e2228, x, 0.9, 0.225));
    M(new THREE.BoxGeometry(1.2, 0.05, 0.12), 0x24282e, 0, 1.24, -0.02);
    M(new THREE.BoxGeometry(1.1, 0.01, 0.08), intGlowMat(0xe8fbff, 0.8), 0, 1.214, -0.02);
    tanks.push({ B, sc });
  } else if (type === 'kidney_tank') {
    const sh = new THREE.Shape();
    sh.moveTo(-0.62, 0.0); sh.bezierCurveTo(-0.66, 0.42, -0.1, 0.5, 0.05, 0.26); sh.bezierCurveTo(0.2, 0.5, 0.7, 0.42, 0.66, 0.0); sh.bezierCurveTo(0.62, -0.42, -0.58, -0.42, -0.62, 0.0);
    const ext = (h) => { const geo = new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false, curveSegments: 18 }); geo.rotateX(-Math.PI / 2); return geo; };
    M(ext(0.07), 0x1e2026, 0, 0, 0);
    const water = M(ext(0.38), intMat(0x58c8e8, { transparent: true, opacity: 0.32, depthWrite: false, emissive: 0x2a7a9a, emissiveIntensity: 0.4 }), 0, 0.08, 0); water.renderOrder = 2;
    const glass = M(ext(0.4), intMat(0xe0f8ff, { transparent: true, opacity: 0.14, depthWrite: false }), 0, 0.07, 0); glass.renderOrder = 3; glass.scale.set(1.02, 1, 1.03);
    const rim = new THREE.Mesh(new THREE.ShapeGeometry(sh), intMat(0xbfefff, { transparent: true, opacity: 0.3, depthWrite: false })); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.46; g.add(rim);
    M(new THREE.BoxGeometry(0.16, 0.035, 0.02), 0xd8d8d8, 0.1, 0.035, 0.37);
    const B = { x0: -0.44, x1: 0.46, y0: 0.07, y1: 0.46, z0: -0.12, z1: 0.22, shape: sh };
    const sc = tankScape(g, B, 'green', 23);
    tanks.push({ B, sc });
  } else if (type === 'reef_tank') { // 둥근 모서리 진한 청록 받침 + 넓고 낮은 유리 수조
    const base = new THREE.Shape(), bw = 0.85, bd = 0.52, r = 0.14;
    base.moveTo(-bw + r, -bd); base.lineTo(bw - r, -bd); base.quadraticCurveTo(bw, -bd, bw, -bd + r); base.lineTo(bw, bd - r); base.quadraticCurveTo(bw, bd, bw - r, bd); base.lineTo(-bw + r, bd); base.quadraticCurveTo(-bw, bd, -bw, bd - r); base.lineTo(-bw, -bd + r); base.quadraticCurveTo(-bw, -bd, -bw + r, -bd);
    const bg = new THREE.ExtrudeGeometry(base, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2, curveSegments: 8 }); bg.rotateX(-Math.PI / 2);
    M(bg, 0x1e4a56, 0, 0.0, 0);
    const lip = new THREE.Mesh(new THREE.ShapeGeometry(base), intGlowMat(0x5ad8e8, 0.35)); lip.rotation.x = -Math.PI / 2; lip.position.y = 0.195; lip.scale.set(0.98, 0.98, 1); g.add(lip);
    const B = { x0: -0.72, x1: 0.72, y0: 0.2, y1: 0.72, z0: -0.4, z1: 0.4 };
    tankWaterBox(g, B);
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.54, 0.84), intMat(0xd8f8ff, { transparent: true, opacity: 0.1, depthWrite: false })); glass.position.set(0, 0.47, 0); glass.renderOrder = 3; g.add(glass);
    const sc = tankScape(g, B, 'reef', 67);
    tanks.push({ B, sc });
  } else if (type === 'cabinet_tank') {
    const BLK = 0x1e2026, W = 1.1, H = 1.55, D = 0.55;
    M(new THREE.BoxGeometry(W, 0.08, D), 0x141518, 0, 0.04, 0);
    M(new THREE.BoxGeometry(0.04, H, D), BLK, -W / 2 + 0.02, H / 2 + 0.04, 0); M(new THREE.BoxGeometry(0.04, H, D), BLK, W / 2 - 0.02, H / 2 + 0.04, 0);
    M(new THREE.BoxGeometry(W, 0.06, D), BLK, 0, H + 0.04, 0); M(new THREE.BoxGeometry(W, 0.06, D), BLK, 0, 0.8, 0);
    M(new THREE.BoxGeometry(W, H, 0.03), BLK, 0, H / 2 + 0.04, -D / 2 + 0.015);
    M(new THREE.BoxGeometry(0.3, 0.02, 0.01), 0x3a3c44, 0, H + 0.02, D / 2 + 0.002);
    [[0.12, 0.78], [0.86, 1.52]].forEach(([y0, y1], i) => {
      // 둥근 네모 창이 뚫린 앞판
      const fw = W - 0.04, fh = y1 - y0, r = 0.12;
      const outer = new THREE.Shape(); outer.moveTo(-fw / 2, 0); outer.lineTo(fw / 2, 0); outer.lineTo(fw / 2, fh); outer.lineTo(-fw / 2, fh); outer.lineTo(-fw / 2, 0);
      const hw = fw / 2 - 0.07, hy0 = 0.07, hy1 = fh - 0.07, hole = new THREE.Path();
      hole.moveTo(-hw + r, hy0); hole.lineTo(hw - r, hy0); hole.quadraticCurveTo(hw, hy0, hw, hy0 + r); hole.lineTo(hw, hy1 - r); hole.quadraticCurveTo(hw, hy1, hw - r, hy1); hole.lineTo(-hw + r, hy1); hole.quadraticCurveTo(-hw, hy1, -hw, hy1 - r); hole.lineTo(-hw, hy0 + r); hole.quadraticCurveTo(-hw, hy0, -hw + r, hy0);
      outer.holes.push(hole);
      const fp = new THREE.Mesh(new THREE.ExtrudeGeometry(outer, { depth: 0.03, bevelEnabled: false, curveSegments: 8 }), intMat(BLK)); fp.position.set(0, y0, D / 2 - 0.03); g.add(fp);
      const B = { x0: -0.46, x1: 0.46, y0: y0 + 0.04, y1: y1 - 0.05, z0: -D / 2 + 0.05, z1: D / 2 - 0.05 };
      tankWaterBox(g, B);
      const sc = tankScape(g, B, i ? 'dark' : 'pink', i ? 41 : 57);
      const lamp = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.3), intGlowMat(0xe8fbff, 0.7)); lamp.rotation.x = Math.PI / 2; lamp.position.set(0, y1 - 0.035, 0); g.add(lamp);
      M(new THREE.BoxGeometry(0.1, 0.06, 0.01), 0xe8e6e0, 0.38, y0 + 0.1, D / 2 + 0.003);
      tanks.push({ B, sc });
    });
  }
  // 물고기 칸
  tanks.forEach((t) => { const fg = new THREE.Group(); g.add(fg); t.fg = fg; });
  g.userData.tanks = tanks;
  g.userData.fishG = tanks[0].fg; // 예전 코드가 보던 자리 (있으면 물고기 칸이 있다는 뜻)
  return g;
}

// 물고기 다시 넣기 (yardRefresh에서 부름)
function tankRefreshFish(mesh, ids) {
  const T = mesh.userData.tanks;
  if (!T) return;
  T.forEach((t) => { while (t.fg.children.length) { const c = t.fg.children[t.fg.children.length - 1]; t.fg.remove(c); disposeGeometries(c); } });
  (ids || []).forEach((id, i) => {
    const t = T[i % T.length], B = t.B;
    const sp = typeof FISH_LIST !== 'undefined' ? FISH_LIST.find((f) => 'fish_' + f.id === id) : null;
    const cls = sp ? sp.cls : 2;
    const room = Math.min(B.x1 - B.x0, (B.y1 - B.y0) * 2.2);
    const len = Math.min(room * 0.42, 0.12 + cls * 0.05);
    const F = buildTankFish(id, len, 0.18);
    F.root.userData.F = F; F.root.userData.ph = i * 1.9 + 0.4; F.root.userData.sp = 0.35 + (i % 3) * 0.12; F.root.userData.wag = 0;
    t.fg.add(F.root);
  });
}
// 매 프레임: 8자로 천천히 · 꼬리 살랑 · 수초 흔들 · 기포
function tankTick(mesh, elapsed, dt) {
  const T = mesh.userData.tanks;
  if (!T) return;
  T.forEach((t) => {
    const B = t.B, cx = (B.x0 + B.x1) / 2, cz = (B.z0 + B.z1) / 2, rx = (B.x1 - B.x0) * 0.34, rz = (B.z1 - B.z0) * 0.25, cy = B.y0 + (B.y1 - B.y0) * 0.55, ry = (B.y1 - B.y0) * 0.18;
    t.fg.children.forEach((f) => {
      const u = f.userData, a = elapsed * u.sp + u.ph;
      const x = cx + Math.sin(a) * rx, z = cz + Math.sin(a * 2) * rz, y = cy + Math.sin(a * 0.7 + u.ph) * ry;
      const dx = Math.cos(a) * rx, dz = Math.cos(a * 2) * 2 * rz;
      f.position.set(x, y, z);
      f.rotation.y = Math.atan2(dx, dz);
      const F = u.F; u.wag += dt * (5 + u.sp * 6);
      if (F.parts.tail) { if (F.kind === 'squid') { const k = Math.max(0, Math.sin(u.wag * 0.5)); F.parts.tail.scale.set(1 + k * 0.3, 1 + k * 0.3, 1 - k * 0.2); } else if (F.kind === 'flat') F.parts.tail.rotation.x = Math.sin(u.wag) * 0.25; else F.parts.tail.rotation.y = Math.sin(u.wag) * 0.45; }
      if (F.parts.segs) F.parts.segs.forEach((s, i) => { s.rotation.y = i ? Math.sin(u.wag - i * 0.7) * 0.3 : 0; });
      F.parts.fins.forEach((p, i) => { if (p.userData.flap) p.rotation.z = Math.sin(u.wag * 0.5) * 0.3 * p.userData.flap; else p.rotation.y = Math.sin(u.wag * 0.7 + i) * 0.4; });
    });
    if (t.sc) {
      t.sc.weeds.forEach((w, i) => { w.rotation.z = Math.sin(elapsed * 1.1 + i) * 0.12; w.rotation.x = Math.sin(elapsed * 0.8 + i * 1.7) * 0.08; });
      const H = B.y1 - B.y0;
      t.sc.bub.forEach((b) => { const k = (elapsed * 0.35 + b.ph) % 1; b.m.position.set(b.x + Math.sin(elapsed * 3 + b.ph * 9) * 0.01, B.y0 + 0.1 + k * (H - 0.14), b.z); });
    }
  });
}
