// ============================================================================
// [물고기 모델] 수족관·어항·미니 어항이 함께 쓰는 물고기 모양 (36종)
//
//  - 몸통: 옆에서 본 윤곽을 돌려 만든 매끈한 몸 (선반 깎기 = LatheGeometry) → 폭·높이를 종마다 다르게
//  - 색: 꼭짓점 색으로 등(진하게)→배(밝게) 그라데이션 + 종마다 무늬 (가로띠·세로줄·점·물결·비단잉어 얼룩·얼룩덜룩)
//  - 지느러미: 얇은 판 (꼬리 모양: 갈래·둥근·초승달·부채(금붕어)·뾰족) · 등지느러미 (작게·가시·돛·삼각·높게)
//  - 눈: 흰자 + 검은 눈동자 + 반짝이 (작은 물고기도 또렷하게)
//  - 특별한 모양: 상어·고래상어·청새치(주둥이·돛)·개복치·복어·실러캔스·메기/잉어(수염)·금붕어·올챙이
//                넙치·가오리(날개짓)·자라·가재 / 뱀장어·산갈치(마디) / 오징어·문어·해파리
//  buildFishModel(sp, len, { glow }) → { root, body, parts: { tail, fins, segs }, kind }
//   · 머리는 +z 쪽 · root.rotation.order = 'YXZ' · 꼬리는 parts.tail.rotation.y로 흔듦
//   · kind: 'fish' | 'flat' | 'long' | 'squid' (aquarium.js 헤엄 코드와 같은 약속)
// ============================================================================
const FISH_LOOK = {
  minnow: { w: 0.15, h: 0.2, back: 0x6f8a98, belly: 0xeef2f2, pat: 'lateral', pc: 0x8aa0d8, tail: 'fork' },
  crucian: { w: 0.17, h: 0.4, back: 0x5e6a4a, belly: 0xe0d4a8, tail: 'fork', dorsal: 'long', prof: 'deep' },
  sweetfish: { w: 0.15, h: 0.22, back: 0x6a7a62, belly: 0xf2f2ea, pat: 'gillspot', pc: 0xf0c840, tail: 'fork', dorsal: 'tall' },
  bass: { w: 0.18, h: 0.3, back: 0x4a6a58, belly: 0xeaeee2, pat: 'spots', pc: 0x2a3a30, tail: 'fork', dorsal: 'spiny', mouth: 1 },
  catfish: { w: 0.24, h: 0.2, back: 0x4a4036, belly: 0xd0c098, pat: 'mottle', pc: 0x2e2620, tail: 'round', dorsal: 'small', whisk: 4, flatHead: 1, prof: 'long' },
  koi: { w: 0.18, h: 0.27, back: 0xfaf6ee, belly: 0xfaf6ee, pat: 'koi', pc: 0xf0502a, pc2: 0x262626, tail: 'fork', dorsal: 'long', whisk: 2, fin: 0xf6e8dc },
  golden: { w: 0.18, h: 0.27, back: 0xe8a018, belly: 0xffe27a, tail: 'fork', dorsal: 'long', whisk: 2, shine: 1, fin: 0xf8c040 },
  salmon: { w: 0.17, h: 0.27, back: 0x4a5a6a, belly: 0xf2ece4, pat: 'lateral', pc: 0xe8907a, tail: 'fork', dorsal: 'mid', spots: 0x2a3440 },
  horse_mackerel: { w: 0.14, h: 0.24, back: 0x4f7486, belly: 0xeef2f4, pat: 'scute', pc: 0xd8c890, tail: 'fork', dorsal: 'mid', fin: 0xd8c070 },
  mackerel: { w: 0.15, h: 0.22, back: 0x2f6a78, belly: 0xeef2f6, pat: 'wavy', pc: 0x152a36, tail: 'fork', dorsal: 'small' },
  snapper: { w: 0.16, h: 0.4, back: 0xe46a78, belly: 0xfad6cc, pat: 'dots', pc: 0x7ac8f2, tail: 'fork', dorsal: 'spiny', prof: 'deep', fin: 0xf08890 },
  tuna: { w: 0.24, h: 0.3, back: 0x1c355f, belly: 0xe4e8ee, tail: 'lunate', dorsal: 'tri', finlets: 0xf0c030, pc: 0x4a7ab0, pat: 'lateral' },
  shark: { w: 0.2, h: 0.22, back: 0x6f8090, belly: 0xf2f4f6, tail: 'shark', dorsal: 'shark', gills: 1, flatHead: 1, prof: 'shark', eye: 0.6 },
  medaka: { w: 0.14, h: 0.2, back: 0xd8c482, belly: 0xf6efcc, tail: 'round', dorsal: 'small', eye: 1.5, clear: 1 },
  rainbow_trout: { w: 0.16, h: 0.26, back: 0x56684a, belly: 0xf2eee6, pat: 'lateral', pc: 0xe87a92, spots: 0x2a2a26, tail: 'fork', dorsal: 'mid' },
  cherry_salmon: { w: 0.16, h: 0.26, back: 0x566a62, belly: 0xf0ece4, pat: 'parr', pc: 0x34465a, spots: 0xe87a7a, tail: 'fork', dorsal: 'mid' },
  mandarin_fish: { w: 0.2, h: 0.34, back: 0x9a8040, belly: 0xe6d6a0, pat: 'leopard', pc: 0x2e2618, tail: 'round', dorsal: 'spiny', mouth: 1, prof: 'deep' },
  goldfish: { w: 0.24, h: 0.42, back: 0xff5a1e, belly: 0xffb070, tail: 'fan', dorsal: 'tall', prof: 'round', eye: 1.3, fin: 0xff7a3a },
  smelt: { w: 0.13, h: 0.17, back: 0xbcd0da, belly: 0xf4f8fa, pat: 'lateral', pc: 0xf8fbff, tail: 'fork', dorsal: 'small', clear: 1 },
  mullet: { w: 0.18, h: 0.24, back: 0x5c6c7e, belly: 0xf0f2f4, pat: 'hstripes', pc: 0x4a5868, tail: 'fork', dorsal: 'spiny' },
  goby: { w: 0.2, h: 0.2, back: 0x9a8a68, belly: 0xe8dcc0, pat: 'mottle', pc: 0x5a4c38, tail: 'round', dorsal: 'double', eye: 1.3, flatHead: 1, prof: 'goby' },
  puffer: { w: 0.42, h: 0.42, back: 0x8a7a48, belly: 0xf6f2e6, pat: 'spots', pc: 0x2a2418, tail: 'round', dorsal: 'small', prof: 'round', eye: 1.2 },
  sunfish: { w: 0.16, h: 0.78, back: 0x7c8c9c, belly: 0xc8d2dc, tail: 'clavus', dorsal: 'sunfish', prof: 'disk', eye: 0.7 },
  marlin: { w: 0.16, h: 0.24, back: 0x183a6c, belly: 0xe8eef4, pat: 'bars', pc: 0x7ab4ea, tail: 'lunate', dorsal: 'sail', bill: 1 },
  whale_shark: { w: 0.26, h: 0.22, back: 0x34486a, belly: 0xeef0f2, pat: 'whale', pc: 0xf2f4f6, tail: 'shark', dorsal: 'shark', gills: 1, flatHead: 2, prof: 'shark', eye: 0.45 },
  coelacanth: { w: 0.2, h: 0.28, back: 0x24385a, belly: 0x3a4c6a, pat: 'whitespots', pc: 0xdce6ee, tail: 'diamond', dorsal: 'lobe', lobes: 1 },
  tadpole: { tadpole: 1 },
};

// ---------------------------------------------------------------- 재료
function fishMat(opts, glow, emi) {
  const m = new THREE.MeshLambertMaterial(Object.assign({}, opts));
  if (glow) m.emissive = new THREE.Color(emi !== undefined ? emi : opts.color !== undefined ? opts.color : 0x888888).multiplyScalar(glow); // 어두운 수족관에서도 제 색이 보이게
  return applyCurveShader(m);
}
function fishHash(x, y, z) { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }
function fishNoise(x, y, z) { // 부드러운 값 잡음 (얼룩용)
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), fx = x - ix, fy = y - iy, fz = z - iz;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy), w = fz * fz * (3 - 2 * fz);
  const L = (a, b, t) => a + (b - a) * t, h = fishHash;
  return L(L(L(h(ix, iy, iz), h(ix + 1, iy, iz), u), L(h(ix, iy + 1, iz), h(ix + 1, iy + 1, iz), u), v), L(L(h(ix, iy, iz + 1), h(ix + 1, iy, iz + 1), u), L(h(ix, iy + 1, iz + 1), h(ix + 1, iy + 1, iz + 1), u), v), w);
}
// 얇은 지느러미 판: [z, y] 점들 (머리 +z) → x=0 평면
function fishFinGeo(pts) {
  const s = new THREE.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  const g = new THREE.ShapeGeometry(s); g.rotateY(-Math.PI / 2);
  return g;
}

// ---------------------------------------------------------------- 몸통 (선반 깎기 + 꼭짓점 색)
function fishProfile(t, prof) {
  const tm = prof === 'round' ? 0.52 : prof === 'deep' || prof === 'disk' ? 0.55 : prof === 'shark' ? 0.62 : prof === 'goby' ? 0.7 : 0.6;
  const p = Math.log(0.5) / Math.log(tm);
  let r = Math.sin(Math.PI * Math.pow(Math.max(0.0001, t), p));
  if (prof === 'long') r = Math.min(1, Math.sin(Math.PI * Math.pow(t, p)) * 1.5);
  if (prof === 'round' || prof === 'disk') r = Math.pow(r, 0.55);
  else r = Math.pow(r, 0.8);
  const ped = prof === 'round' ? 0.2 : prof === 'disk' ? 0.55 : 0.12;
  if (t < 0.12) r = Math.max(r, ped * (1 - t / 0.12 * 0.2));
  return Math.max(0.0, r);
}
function fishBodyGeo(L) {
  const pts = [], N = 16;
  pts.push(new THREE.Vector2(0.0001, -0.5));
  for (let k = 0; k <= N; k++) { const t = k / N; pts.push(new THREE.Vector2(Math.max(0.0001, 0.5 * fishProfile(t, L.prof)), t - 0.5)); }
  pts.push(new THREE.Vector2(0.0001, 0.5));
  const g = new THREE.LatheGeometry(pts, 14);
  g.rotateX(Math.PI / 2); // 길이 방향 y → z (머리 +z)
  g.scale(L.w * 2, L.h * 2, 1);
  if (L.flatHead) { // 넓적한 머리 (메기·상어·망둥어)
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); if (z > 0.1) { const k = (z - 0.1) / 0.4 * 0.35 * L.flatHead; p.setX(i, p.getX(i) * (1 + k)); p.setY(i, p.getY(i) * (1 - k * 0.5)); } }
  }
  g.computeVertexNormals();
  fishPaint(g, L);
  return g;
}
function fishPaint(g, L) {
  const p = g.attributes.position, cols = new Float32Array(p.count * 3);
  const back = new THREE.Color(L.back), belly = new THREE.Color(L.belly), pc = new THREE.Color(L.pc || 0x000000), pc2 = new THREE.Color(L.pc2 || 0x000000), sp = new THREE.Color(L.spots || 0x000000);
  const c = new THREE.Color(), H = L.h, seed = L.seed || 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const yn = y / H, tn = z + 0.5; // yn: 배 -1 ~ 등 +1 · tn: 꼬리 0 ~ 머리 1
    const k = THREE.MathUtils.smoothstep(yn, -0.45, 0.55);
    c.copy(belly).lerp(back, k);
    switch (L.pat) {
      case 'lateral': if (Math.abs(yn - 0.02) < 0.16 && tn < 0.86) c.lerp(pc, 0.7 * (1 - Math.abs(yn - 0.02) / 0.16)); break;
      case 'hstripes': if (yn > -0.2 && Math.sin(yn * 26) > 0.55) c.lerp(pc, 0.45); break;
      case 'scute': if (Math.abs(yn + 0.02) < 0.07 && tn > 0.12 && tn < 0.8) c.lerp(pc, 0.7); break;
      case 'gillspot': if (Math.hypot(tn - 0.66, (yn - 0.15) * 0.5) < 0.05) c.lerp(pc, 0.9); break;
      case 'wavy': if (yn > 0.1 && Math.sin(tn * 42 + Math.sin(yn * 9) * 2.4) > 0.55) c.lerp(pc, 0.75); break;
      case 'bars': if (yn > -0.35 && Math.sin(tn * 48) > 0.65 && tn < 0.85) c.lerp(pc, 0.6); break;
      case 'parr': if (Math.abs(yn) < 0.32 && Math.sin(tn * 36) > 0.5 && tn > 0.12 && tn < 0.82) c.lerp(pc, 0.55); break;
      case 'spots': if (yn > -0.15 && fishHash(Math.round(x * 30), Math.round(y * 30), Math.round(z * 30) + seed) > 0.83) c.lerp(pc, 0.85); break;
      case 'dots': if (yn > -0.2 && fishHash(Math.round(x * 40), Math.round(y * 40), Math.round(z * 40)) > 0.86) c.lerp(pc, 0.9); break;
      case 'whitespots': if (fishHash(Math.round(x * 26), Math.round(y * 26), Math.round(z * 26)) > 0.84) c.lerp(pc, 0.85); break;
      case 'whale': if (yn > -0.3 && (fishHash(Math.round(x * 34), Math.round(y * 34), Math.round(z * 34)) > 0.78 || (Math.sin(tn * 40) > 0.93 && tn < 0.75))) c.lerp(pc, 0.85); break;
      case 'mottle': { const n = fishNoise(x * 18 + seed, y * 18, z * 9); if (n > 0.55) c.lerp(pc, (n - 0.55) * 1.6); break; }
      case 'leopard': { const n = fishNoise(x * 28, y * 28, z * 16 + seed); if (n > 0.66) c.lerp(pc, 0.8); break; }
      case 'koi': {
        const n = fishNoise(x * 7 + seed * 3.1, y * 7, z * 5 + seed);
        if (yn > -0.35 && n > 0.5) c.copy(pc);
        const n2 = fishNoise(x * 9 + 17 + seed, y * 9, z * 7);
        if (yn > -0.1 && n2 > 0.7 && seed % 3 !== 0) c.copy(pc2);
        break;
      }
    }
    if (L.spots && yn > -0.05 && fishHash(Math.round(x * 44) + 3, Math.round(y * 44), Math.round(z * 44)) > 0.88) c.lerp(sp, 0.8);
    if (Math.abs(tn - 0.76) < 0.012 && yn > -0.5) c.multiplyScalar(0.82); // 아가미 선
    if (L.shine && yn > 0.3) c.lerp(new THREE.Color(0xfff6c0), 0.25);
    cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
}
function fishEyes(body, z, y, x, r) {
  const W = fishMat({ color: 0xffffff }, 0.25), K = new THREE.MeshBasicMaterial({ color: 0x14141c }), S = new THREE.MeshBasicMaterial({ color: 0xffffff });
  applyCurveShader(K); applyCurveShader(S);
  [-1, 1].forEach((s) => {
    const e = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), W); e.position.set(s * x, y, z); e.scale.set(0.6, 1, 1); body.add(e);
    const pu = new THREE.Mesh(new THREE.SphereGeometry(r * 0.66, 10, 8), K); pu.position.set(s * (x + r * 0.32), y, z + r * 0.08); pu.scale.set(0.5, 1, 1); body.add(pu);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(r * 0.22, 6, 5), S); hl.position.set(s * (x + r * 0.5), y + r * 0.3, z + r * 0.3); body.add(hl);
  });
}

// ---------------------------------------------------------------- 보통 물고기
function fishBuildRegular(sp, L, len, glow) {
  const root = new THREE.Group(); root.rotation.order = 'YXZ';
  const body = new THREE.Group(); root.add(body);
  const parts = { tail: null, fins: [], segs: null };
  const bodyMat = fishMat({ vertexColors: true }, glow, new THREE.Color(L.back).lerp(new THREE.Color(L.belly), 0.55).getHex());
  const finCol = new THREE.Color(L.fin || new THREE.Color(L.back).lerp(new THREE.Color(L.belly), 0.35).getHex());
  const finMat = fishMat({ color: finCol, side: THREE.DoubleSide, transparent: true, opacity: L.clear ? 0.55 : 0.88 }, glow * 0.8);
  const bodyG = new THREE.Group(); bodyG.scale.setScalar(len); body.add(bodyG);
  bodyG.add(new THREE.Mesh(fishBodyGeo(L), bodyMat));
  const H = L.h, W = L.w;
  // 꼬리
  const tp = new THREE.Group(); tp.position.z = -0.47; bodyG.add(tp); parts.tail = tp;
  const th = Math.max(0.22, H * 0.95);
  const tailPts = {
    fork: [[0.02, 0.03], [-0.2, th * 0.55], [-0.13, 0], [-0.2, -th * 0.55], [0.02, -0.03]],
    round: [[0.02, 0.04], [-0.12, th * 0.45], [-0.2, th * 0.2], [-0.21, -th * 0.2], [-0.12, -th * 0.45], [0.02, -0.04]],
    lunate: [[0.03, 0.02], [-0.12, th * 0.25], [-0.2, th * 0.75], [-0.14, 0], [-0.2, -th * 0.75], [-0.12, -th * 0.25], [0.03, -0.02]],
    shark: [[0.04, 0.02], [-0.12, th * 0.4], [-0.26, th * 1.0], [-0.16, 0.0], [-0.16, -th * 0.35], [0.02, -0.03]],
    diamond: [[0.02, 0.04], [-0.12, th * 0.4], [-0.26, 0], [-0.12, -th * 0.4], [0.02, -0.04]],
    clavus: [[0.05, H * 0.55], [-0.06, H * 0.45], [-0.09, 0], [-0.06, -H * 0.45], [0.05, -H * 0.55]],
  };
  if (L.tail === 'fan') { // 금붕어: 하늘하늘 두 갈래 큰 꼬리
    [-1, 1].forEach((s) => { const g = fishFinGeo([[0.02, 0.02], [-0.18, th * 0.5], [-0.4, th * 0.42], [-0.34, 0.02], [-0.42, -th * 0.4], [-0.18, -th * 0.45], [0.02, -0.02]]); const m = new THREE.Mesh(g, finMat); m.rotation.y = s * 0.35; tp.add(m); });
  } else tp.add(new THREE.Mesh(fishFinGeo(tailPts[L.tail] || tailPts.fork), finMat));
  // 등지느러미
  const top = (z) => H * fishProfile(z + 0.5, L.prof) * 0.97; // 몸 윗면 높이 (반지름 0.5 × 높이 배율 2)
  const dors = {
    small: [[0.02, 0], [-0.04, 0.07], [-0.14, 0.03], [-0.14, 0]],
    mid: [[0.06, 0], [0.0, 0.1], [-0.12, 0.04], [-0.12, 0]],
    tall: [[0.08, 0], [0.02, 0.16], [-0.1, 0.08], [-0.12, 0]],
    long: [[0.18, 0], [0.12, 0.09], [-0.18, 0.05], [-0.22, 0]],
    spiny: [[0.18, 0], [0.15, 0.1], [0.1, 0.06], [0.06, 0.11], [0.02, 0.07], [-0.02, 0.1], [-0.08, 0.06], [-0.18, 0.06], [-0.22, 0]],
    double: [[0.12, 0], [0.08, 0.1], [0.02, 0.02], [-0.06, 0.09], [-0.18, 0.04], [-0.2, 0]],
    tri: [[0.08, 0], [-0.02, 0.18], [-0.08, 0]],
    shark: [[0.1, 0], [-0.04, 0.26], [-0.1, 0.22], [-0.06, 0]],
    sail: [[0.3, 0], [0.24, 0.42], [0.0, 0.3], [-0.2, 0.08], [-0.26, 0]],
    lobe: [[0.04, 0], [-0.02, 0.12], [-0.1, 0.1], [-0.1, 0]],
    sunfish: [[-0.12, 0], [-0.22, 0.4], [-0.32, 0.38], [-0.3, 0]],
  };
  if (L.dorsal && dors[L.dorsal]) {
    const g = fishFinGeo(dors[L.dorsal]); const m = new THREE.Mesh(g, finMat);
    const z0 = L.dorsal === 'sunfish' ? 0.0 : L.dorsal === 'sail' ? 0.05 : 0.0;
    m.position.set(0, top(z0) - 0.01, z0); bodyG.add(m);
    if (L.dorsal === 'sunfish') { m.position.y = top(-0.22) - 0.02; const a = new THREE.Mesh(fishFinGeo(dors.sunfish.map(([z, y]) => [z, -y])), finMat); a.position.set(0, -top(-0.22) + 0.02, 0); bodyG.add(a); }
    else if (L.dorsal !== 'sail') { const a = new THREE.Mesh(fishFinGeo([[0.02, 0], [-0.05, -0.07], [-0.14, -0.03], [-0.15, 0]]), finMat); a.position.set(0, -top(-0.18) + 0.01, -0.18); bodyG.add(a); } // 뒷지느러미
  }
  if (L.lobes) [-0.18, 0.05].forEach((z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), bodyMat); m.position.set(0, -top(z) * 0.9, z); m.scale.set(0.5, 1.4, 1); bodyG.add(m); });
  if (L.finlets) { const fm = fishMat({ color: L.finlets }, glow); for (let i = 0; i < 6; i++) { const z = -0.15 - i * 0.045; [1, -1].forEach((s) => { const m = new THREE.Mesh(fishFinGeo([[0.01, 0], [-0.01, 0.035], [-0.025, 0]]), fm); m.position.set(0, s * top(z) * 0.95, z); if (s < 0) m.rotation.z = Math.PI; bodyG.add(m); }); } }
  // 가슴지느러미 (파닥)
  [-1, 1].forEach((s) => {
    const pv = new THREE.Group(); pv.position.set(s * W * fishProfile(0.66, L.prof) * 0.9, -H * 0.25, 0.16); bodyG.add(pv);
    const g = fishFinGeo([[0, 0.015], [-0.12, 0.03], [-0.1, -0.04], [0, -0.015]]);
    const m = new THREE.Mesh(g, finMat); m.rotation.y = s * 0.5; pv.add(m);
    if (L.tail === 'shark') { m.scale.set(1.8, 1.8, 1.8); m.rotation.z = s * 0.7; }
    parts.fins.push(pv);
  });
  // 눈 · 입
  const ez = L.prof === 'round' ? 0.3 : L.prof === 'goby' ? 0.36 : 0.37;
  const eyeR = 0.05 * (L.eye || 1) * (len < 0.5 ? 1.25 : 1);
  fishEyes(bodyG, ez, H * (L.prof === 'goby' ? 0.3 : 0.16) * fishProfile(ez + 0.5, L.prof), W * fishProfile(ez + 0.5, L.prof) * (L.flatHead ? 1.1 : 0.86), eyeR);
  if (L.mouth) { const m = new THREE.Mesh(new THREE.BoxGeometry(W * 0.55, 0.012, 0.03), fishMat({ color: 0x2a1e1a }, 0)); m.position.set(0, -H * 0.06, 0.485); bodyG.add(m); }
  if (L.whisk) {
    const wm = fishMat({ color: new THREE.Color(L.back).multiplyScalar(0.7) }, glow);
    for (let i = 0; i < L.whisk; i++) { const s = i % 2 ? 1 : -1, lo = i >= 2; const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.003, lo ? 0.14 : 0.24, 4), wm); w.position.set(s * W * 0.35, -H * (lo ? 0.25 : 0.08), 0.47); w.rotation.set(Math.PI / 2 + (lo ? 0.6 : 0.2), 0, s * 0.7); bodyG.add(w); }
  }
  if (L.bill) { const b = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.34, 6), fishMat({ color: 0x1a2a44 }, glow)); b.rotation.x = Math.PI / 2; b.position.set(0, 0.0, 0.64); bodyG.add(b); }
  if (L.gills) { const gm = fishMat({ color: new THREE.Color(L.back).multiplyScalar(0.6) }, 0); for (let i = 0; i < 4; i++) [-1, 1].forEach((s) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.004, H * 0.32, 0.008), gm); m.position.set(s * W * fishProfile(0.73 - i * 0.03, L.prof) * 1.0, 0.0, 0.23 - i * 0.03); bodyG.add(m); }); }
  return { root, body, parts, kind: 'fish' };
}

// ---------------------------------------------------------------- 특별한 모양
function fishBuildSpecial(sp, len, glow) {
  const id = sp.id, root = new THREE.Group(); root.rotation.order = 'YXZ';
  const body = new THREE.Group(); root.add(body);
  const parts = { tail: null, fins: [], segs: null };
  const col = new THREE.Color(sp.color || 0x888888);
  const M = (c, o) => fishMat(Object.assign({ color: c }, o || {}), glow);
  const G = new THREE.Group(); G.scale.setScalar(len); body.add(G);
  const add = (geo, mat, x, y, z, par) => { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); (par || G).add(m); return m; };
  let kind = 'fish';
  if (id === 'tadpole') {
    add(new THREE.SphereGeometry(0.28, 12, 10), M(0x34342c), 0, 0, 0.18).scale.set(0.9, 0.8, 1.05);
    const tp = new THREE.Group(); tp.position.z = -0.06; G.add(tp); parts.tail = tp;
    add(fishFinGeo([[0.02, 0.06], [-0.3, 0.14], [-0.62, 0.0], [-0.3, -0.12], [0.02, -0.06]]), M(0x4a4a40, { side: THREE.DoubleSide, transparent: true, opacity: 0.85 }), 0, 0, 0, tp);
    fishEyes(G, 0.36, 0.08, 0.17, 0.06);
  } else if (id === 'flounder') {
    kind = 'flat';
    const g = new THREE.SphereGeometry(0.5, 18, 8); g.scale(0.62, 0.09, 1);
    fishPaint(g, { back: 0x8a7a5a, belly: 0xf0ece0, pat: 'mottle', pc: 0x4a3e2a, h: 0.09, seed: 3 });
    add(g, fishMat({ vertexColors: true }, glow, 0x8a7a5a));
    const fr = add(new THREE.SphereGeometry(0.5, 18, 4), M(0x9a8a6a, { transparent: true, opacity: 0.8 })); fr.scale.set(0.72, 0.03, 1.08);
    const tp = new THREE.Group(); tp.position.z = -0.52; G.add(tp); parts.tail = tp;
    const t = add(new THREE.SphereGeometry(0.14, 10, 4), M(0x8a7a5a), 0, 0, -0.08, tp); t.scale.set(1, 0.15, 0.9);
    [[-0.08, 0.3], [0.04, 0.36]].forEach(([x, z]) => { const e = add(new THREE.SphereGeometry(0.04, 8, 6), M(0xf4f0e0), x, 0.05, z); add(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: 0x14141c }), 0, 0.025, 0.01, e); });
  } else if (id === 'ray') {
    kind = 'flat';
    const top = M(0x5e6474), bot = M(0xf0f2f4);
    [-1, 1].forEach((s) => {
      const pv = new THREE.Group(); pv.userData.flap = s; G.add(pv);
      const sh = new THREE.Shape(); sh.moveTo(0, 0.42); sh.quadraticCurveTo(s * 0.35, 0.25, s * 0.62, -0.05); sh.quadraticCurveTo(s * 0.3, -0.18, 0, -0.32);
      const geo = new THREE.ShapeGeometry(sh); geo.rotateX(Math.PI / 2);
      const a = add(geo, top, 0, 0.012, 0, pv); a.material.side = THREE.DoubleSide;
      const bm = add(geo, bot, 0, -0.004, 0, pv); bm.material.side = THREE.DoubleSide;
      parts.fins.push(pv);
    });
    add(new THREE.SphereGeometry(0.2, 12, 8), top, 0, 0.02, 0.05).scale.set(0.9, 0.3, 1.6);
    const tp = new THREE.Group(); tp.position.z = -0.3; G.add(tp); parts.tail = tp;
    const t = add(new THREE.CylinderGeometry(0.004, 0.03, 0.9, 5), top, 0, 0, -0.45, tp); t.rotation.x = Math.PI / 2;
    [-1, 1].forEach((s) => add(new THREE.SphereGeometry(0.025, 6, 5), new THREE.MeshBasicMaterial({ color: 0x14141c }), s * 0.08, 0.07, 0.22));
  } else if (id === 'softshell_turtle') {
    kind = 'flat';
    add(new THREE.SphereGeometry(0.42, 16, 8), M(0x6a7a56), 0, 0.06, 0).scale.set(0.95, 0.28, 1.05);
    add(new THREE.SphereGeometry(0.45, 16, 4), M(0x8a9a72, { transparent: true, opacity: 0.85 }), 0, 0.03, 0).scale.set(1.0, 0.08, 1.1);
    const head = add(new THREE.SphereGeometry(0.1, 10, 8), M(0x7a8a62), 0, 0.06, 0.52); head.scale.set(0.9, 0.8, 1.3);
    add(new THREE.ConeGeometry(0.03, 0.1, 6), M(0x6a7a52), 0, 0.07, 0.68).rotation.x = Math.PI / 2;
    fishEyes(G, 0.58, 0.11, 0.06, 0.03);
    [[-1, 0.25], [1, 0.25], [-1, -0.28], [1, -0.28]].forEach(([s, z]) => { const pv = new THREE.Group(); pv.position.set(s * 0.36, 0.03, z); pv.userData.flap = s; G.add(pv); const f = add(new THREE.SphereGeometry(0.1, 8, 5), M(0x7a8a62), s * 0.08, 0, 0, pv); f.scale.set(1.4, 0.25, 0.8); parts.fins.push(pv); });
    const tp = new THREE.Group(); tp.position.z = -0.42; G.add(tp); parts.tail = tp;
    add(new THREE.ConeGeometry(0.04, 0.12, 6), M(0x7a8a62), 0, 0.03, -0.05, tp).rotation.x = -Math.PI / 2;
  } else if (id === 'crayfish') {
    kind = 'flat';
    const R = M(0xc8402e), D = M(0x8a2a1e);
    add(new THREE.SphereGeometry(0.16, 12, 8), R, 0, 0.08, 0.16).scale.set(0.8, 0.7, 1.3);
    const tp = new THREE.Group(); tp.position.z = -0.02; G.add(tp); parts.tail = tp;
    for (let i = 0; i < 5; i++) add(new THREE.SphereGeometry(0.11 - i * 0.012, 10, 6), i % 2 ? D : R, 0, 0.07, -0.06 - i * 0.075, tp).scale.set(1, 0.6, 0.8);
    add(fishFinGeo([[0, 0.02], [-0.1, 0.06], [-0.12, -0.06], [0, -0.02]]), D, 0, 0.06, -0.42, tp).rotation.z = Math.PI / 2;
    [-1, 1].forEach((s) => {
      const arm = add(new THREE.CylinderGeometry(0.02, 0.025, 0.24, 6), R, s * 0.12, 0.08, 0.36); arm.rotation.set(Math.PI / 2, 0, s * 0.5);
      const cl = add(new THREE.SphereGeometry(0.07, 10, 6), R, s * 0.2, 0.08, 0.5); cl.scale.set(0.8, 0.5, 1.5);
      add(new THREE.CylinderGeometry(0.004, 0.002, 0.4, 3), D, s * 0.05, 0.1, 0.44).rotation.set(Math.PI / 2 - 0.2, 0, s * 0.25);
      for (let k = 0; k < 3; k++) { const l = add(new THREE.CylinderGeometry(0.008, 0.006, 0.16, 4), D, s * 0.13, 0.02, 0.2 - k * 0.07); l.rotation.z = s * 1.0; }
    });
    fishEyes(G, 0.36, 0.14, 0.05, 0.025);
  } else if (id === 'eel' || id === 'oarfish') {
    kind = 'long';
    const oar = id === 'oarfish', n = oar ? 12 : 9, segL = (oar ? 2.4 : 1.15) / n;
    const segs = []; let parent = body;
    const mA = oar ? M(0xdae2ea) : M(0x3a4a34), mB = oar ? M(0xc4ced8) : M(0x46563c), belly = M(oar ? 0xeef2f4 : 0xd8cc98), red = M(0xf04a4a, { side: THREE.DoubleSide });
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(); g.position.z = i ? -segL : 0; parent.add(g);
      const r = (oar ? 0.07 : 0.055) * (1 - i / (n * 1.25));
      const m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), i % 2 ? mB : mA); m.scale.set(r, r * (oar ? 2.4 : 1.2), segL * 0.62); m.position.z = -segL / 2; g.add(m);
      const b = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 4), belly); b.scale.set(r * 0.8, r * 0.5, segL * 0.6); b.position.set(0, -r * (oar ? 1.6 : 0.7), -segL / 2); g.add(b);
      if (oar && i < n - 1) { const fin = new THREE.Mesh(fishFinGeo([[0, 0], [0, 0.08], [-segL, 0.08], [-segL, 0]]), red); fin.position.set(0, r * 2.3, 0); g.add(fin); }
      if (oar && i % 3 === 1) { const dot = new THREE.Mesh(new THREE.SphereGeometry(r * 0.35, 5, 4), M(0x5a6a7a)); dot.position.set(r * 0.8, r * 0.8, -segL / 2); g.add(dot); }
      if (!oar && i > 1) { const fin = new THREE.Mesh(fishFinGeo([[0, 0], [0, 0.03], [-segL, 0.03], [-segL, 0]]), M(0x2e3a28, { side: THREE.DoubleSide })); fin.position.set(0, r, 0); g.add(fin); }
      segs.push(g); parent = g;
    }
    const head = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), mA); head.scale.set(oar ? 0.07 : 0.06, oar ? 0.15 : 0.065, oar ? 0.12 : 0.1); head.position.z = 0.04; body.add(head);
    fishEyes(body, oar ? 0.09 : 0.08, oar ? 0.04 : 0.02, oar ? 0.05 : 0.04, oar ? 0.03 : 0.022);
    if (oar) for (let k = 0; k < 4; k++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.4 + k * 0.08, 4), red); c.position.set(0, 0.22 + k * 0.03, -0.02 - k * 0.04); c.rotation.x = -0.5 - k * 0.12; body.add(c); }
    parts.segs = segs;
  } else if (id === 'jellyfish') {
    kind = 'squid';
    const bell = add(new THREE.SphereGeometry(0.28, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), fishMat({ color: 0xc8dcff, transparent: true, opacity: 0.55, side: THREE.DoubleSide, emissive: 0x4a6a9a }), 0, 0.1, 0);
    bell.scale.y = 0.8;
    add(new THREE.SphereGeometry(0.1, 10, 8), fishMat({ color: 0xf8c8e0, transparent: true, opacity: 0.8, emissive: 0x6a3a5a }), 0, 0.16, 0).scale.set(1.3, 0.6, 1.3);
    const tg = new THREE.Group(); tg.position.y = 0.1; G.add(tg); parts.tail = tg;
    const tm = fishMat({ color: 0xe0ecff, transparent: true, opacity: 0.6, emissive: 0x3a4a6a });
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2, l = 0.35 + (i % 3) * 0.15; const t = add(new THREE.CylinderGeometry(0.008, 0.003, l, 3), tm, Math.cos(a) * 0.18, -l / 2, Math.sin(a) * 0.18, tg); t.rotation.set(Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1); }
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; add(new THREE.CylinderGeometry(0.03, 0.01, 0.3, 5), fishMat({ color: 0xf8d0e4, transparent: true, opacity: 0.7 }), Math.cos(a) * 0.05, -0.12, Math.sin(a) * 0.05, tg); }
  } else if (id === 'octopus') {
    kind = 'squid';
    const R = M(0xd0624e), D = M(0xe8a090);
    add(new THREE.SphereGeometry(0.24, 14, 10), R, 0, 0.32, -0.06).scale.set(1, 1.2, 1.1);
    fishEyes(G, 0.12, 0.2, 0.12, 0.05);
    const tg = new THREE.Group(); tg.position.y = 0.12; G.add(tg); parts.tail = tg;
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2; let par = new THREE.Group(); par.position.set(Math.cos(a) * 0.1, 0, Math.sin(a) * 0.1); par.rotation.y = -a; tg.add(par);
      for (let k = 0; k < 3; k++) { const s = new THREE.Group(); s.position.x = k ? 0.13 : 0; s.rotation.z = -0.45; par.add(s); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.035 - k * 0.009, 0.045 - k * 0.01, 0.14, 6), k % 2 ? D : R); m.rotation.z = Math.PI / 2; m.position.x = 0.07; s.add(m); par = s; }
    }
  } else if (id === 'squid') {
    kind = 'squid';
    const R = M(0xf0d2c8), D = M(0xd89a90);
    add(new THREE.ConeGeometry(0.14, 0.62, 10), R, 0, 0, -0.26).rotation.x = -Math.PI / 2;
    [-1, 1].forEach((s) => { const f = add(fishFinGeo([[0, 0], [-0.08, 0.12], [-0.18, 0]]), M(0xf0c8c0, { side: THREE.DoubleSide }), s * 0.05, 0, -0.38); f.rotation.z = s * Math.PI / 2; });
    for (let i = 0; i < 12; i++) add(new THREE.SphereGeometry(0.018, 5, 4), D, Math.cos(i) * 0.1, Math.sin(i * 1.7) * 0.08, -0.1 - (i % 4) * 0.08);
    add(new THREE.SphereGeometry(0.12, 12, 8), R, 0, 0, 0.08).scale.set(1, 0.9, 0.9);
    fishEyes(G, 0.1, 0.03, 0.1, 0.045);
    const tg = new THREE.Group(); tg.position.z = 0.16; G.add(tg); parts.tail = tg;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const l = i < 2 ? 0.5 : 0.32; const t = add(new THREE.CylinderGeometry(0.018, 0.006, l, 4), D, Math.cos(a) * 0.06, Math.sin(a) * 0.06, l / 2, tg); t.rotation.x = Math.PI / 2; }
  } else return null;
  return { root, body, parts, kind };
}

// 메인
function buildFishModel(sp, len, opts) {
  opts = opts || {};
  const glow = opts.glow === undefined ? 0.12 : opts.glow;
  const sm = fishBuildSpecial(sp, len, glow);
  if (sm) return sm;
  const base = FISH_LOOK[sp.id] || {};
  const c = new THREE.Color(sp.color || 0x8aa0b0);
  const L = Object.assign({ w: 0.16, h: 0.27, back: c.clone().multiplyScalar(0.72).getHex(), belly: c.clone().lerp(new THREE.Color(0xffffff), 0.6).getHex(), tail: 'fork', dorsal: 'mid', prof: 'fusi' }, base);
  L.seed = opts.seed !== undefined ? opts.seed : Math.floor(Math.random() * 9);
  return fishBuildRegular(sp, L, len, glow);
}
// 어항·미니 어항용: 물고기 id ('fish_koi' 또는 'koi')로 작은 모델
function buildTankFish(id, len, glow) {
  const key = String(id || '').replace(/^fish_/, '');
  const sp = (typeof FISH_LIST !== 'undefined' && FISH_LIST.find((f) => f.id === key)) || { id: 'goldfish', color: 0xff7a3a, cls: 1 };
  return buildFishModel(sp, len, { glow: glow === undefined ? 0.08 : glow });
}
