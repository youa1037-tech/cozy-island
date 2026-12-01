// ============================================================================
// [물가 낙차] 땅과 물이 만나는 곳을 동물의숲(놀러와요)처럼
//  - 땅보다 낮게 흐르는 물 + 층진 흙벽(위는 밝은 베이지 → 아래로 짙은 흙 → 물속은 푸르스름)
//  - 벽 위 가장자리에 물 쪽으로 삐죽 내민 잔디 술(지그재그)
//  - 물이 벽에 닿는 선을 따라 하얀 물거품이 일렁임
//  - 강(양쪽 둑)과 연못(땅을 파낸 타원)에 씀
// ============================================================================
const POND_Y = -0.42, POND_BED_Y = -0.85;
const EDGE = { foam: [], fringe: [], t: 0 };
// 잔디 술 색: 봄·여름·가을·겨울 (땅 잔디 텍스처와 맞춤) [밝은 쪽, 어두운 쪽, 발광]
const FRINGE_SEASON = [[0x76bd52, 0x5fa847, 0x1f3a12], [0x5fae4a, 0x4b9a3f, 0x1a3410], [0xd4aa4c, 0xb98f40, 0x3a2a10], [0xf4f7fc, 0xdde5f0, 0x3a3f4a]];
const EDGE_BANDS = [0xfbe9c8, 0xeccb9c, 0xdcb083, 0xc79a6e, 0xb2875f];
function edgeHash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }
// path: [[x,z],...] 물가 선, inward: 각 점에서 물 쪽 방향 [nx,nz], topY: 땅 높이, waterY, bedY
function buildWaterEdge(path, inward, topY, waterY, bedY) {
  const P = [], C = [], I = [], FP = [], FC = [], FI = [], QP = [], QI = [];
  const col = new THREE.Color(), blue = new THREE.Color(0x6d86b8);
  const rows = [0, 0.06, 0.16, 0.28, 0.4, 0.55, 0.75, 1.0];
  const n = path.length;
  path.forEach(([x, z], k) => {
    const [nx, nz] = inward[k];
    const jag = (edgeHash(k * 0.37 + x * 0.1) - 0.5) * 0.06;
    rows.forEach((t) => {
      const y = topY + (bedY - topY) * t;
      const inset = t * 0.18 + jag * (0.5 + t); // 아래로 갈수록 살짝 물 쪽으로 (경사진 둑)
      P.push(x + nx * inset, y, z + nz * inset);
      const depth = topY - y;
      const bi = Math.min(EDGE_BANDS.length - 1, Math.floor(depth / 0.13 + edgeHash(k * 0.11) * 0.4));
      col.setHex(EDGE_BANDS[bi]);
      if (y < waterY) col.lerp(blue, Math.min(0.75, 0.35 + (waterY - y) * 1.4)); // 물속은 푸르스름하게
      const sh = 0.86 + edgeHash(k * 3.1 + bi) * 0.14;
      C.push(col.r * sh, col.g * sh, col.b * sh);
    });
    if (k < n - 1) {
      const R = rows.length, a = k * R, b = (k + 1) * R;
      for (let r = 0; r < R - 1; r++) I.push(a + r, b + r, a + r + 1, b + r, b + r + 1, a + r + 1);
    }
    // 잔디 술: 물 쪽으로 삐죽 (길이·높이 번갈아)
    if (k < n - 1) {
      const [x2, z2] = path[k + 1];
      const L = 0.16 + edgeHash(k * 1.7) * 0.16, mx = (x + x2) / 2, mz = (z + z2) / 2;
      const base = FP.length / 3;
      FP.push(x - nx * 0.05, topY + 0.03, z - nz * 0.05, x2 - nx * 0.05, topY + 0.03, z2 - nz * 0.05, mx + nx * L, topY - 0.06 - L * 0.35, mz + nz * L);
      const g = k % 2 ? new THREE.Color(0x5fa847) : new THREE.Color(0x76bd52);
      const tip = g.clone().multiplyScalar(0.92);
      FC.push(g.r, g.g, g.b, g.r, g.g, g.b, tip.r, tip.g, tip.b);
      FI.push(base, base + 1, base + 2);
    }
    // 물거품 띠: 벽이 물에 닿는 선에서 물 쪽으로
    const wt = (topY - waterY) / (topY - bedY);
    const inset = wt * 0.18;
    const w = 0.24 + edgeHash(k * 2.3) * 0.22;
    QP.push(x + nx * (inset - 0.02), waterY + 0.015, z + nz * (inset - 0.02), x + nx * (inset + w), waterY + 0.015, z + nz * (inset + w));
    if (k < n - 1) { const a = k * 2; QI.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  });
  const mk = (pos, cols, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (cols) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
  const wall = new THREE.Mesh(mk(P, C, I), applyCurveShader(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x2a1c10 })));
  wall.receiveShadow = true; scene.add(wall);
  const fringe = new THREE.Mesh(mk(FP, FC, FI), applyCurveShader(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x1f3a12 })));
  { const nr = fringe.geometry.attributes.normal; for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0); } // 잔디 술은 위를 보는 빛으로 (어둡게 안 보이게)
  fringe.castShadow = true; scene.add(fringe);
  EDGE.fringe.push(fringe); waterEdgeSeason(fringe);
  const foamMat = applyCurveShader(new THREE.MeshBasicMaterial({ color: 0xf4fbff, transparent: true, opacity: 0.75, depthWrite: false }));
  const foam = new THREE.Mesh(mk(QP, null, QI), foamMat);
  foam.material.side = THREE.DoubleSide; foam.renderOrder = 2;
  scene.add(foam);
  EDGE.foam.push({ m: foam, ph: EDGE.foam.length * 1.3 });
  [wall, fringe, foam].forEach((o) => { o.userData.noCull = true; if (typeof CLIFF_KEEP !== 'undefined') CLIFF_KEEP.push(o); });
}
// 계절이 바뀌면 잔디 술 색도 (world/time-season.js applySeasonAndGrass에서 부름)
function waterEdgeSeason(only) {
  const S = FRINGE_SEASON[typeof landscapeSeason === 'function' ? landscapeSeason() : 0] || FRINGE_SEASON[0];
  const a = new THREE.Color(S[0]), b = new THREE.Color(S[1]);
  (only ? [only] : EDGE.fringe).forEach((m) => {
    const c = m.geometry.attributes.color;
    for (let t = 0; t < c.count / 3; t++) {
      const g = t % 2 ? b : a;
      for (let v = 0; v < 3; v++) { const k = v === 2 ? 0.92 : 1; c.setXYZ(t * 3 + v, g.r * k, g.g * k, g.b * k); }
    }
    c.needsUpdate = true;
    m.material.emissive.setHex(S[2]);
  });
}
function tickWaterEdge(dt, elapsed) {
  EDGE.foam.forEach((F) => { F.m.material.opacity = 0.62 + 0.2 * Math.sin(elapsed * 1.6 + F.ph); F.m.position.y = Math.sin(elapsed * 1.2 + F.ph) * 0.012; });
}
// 강 양쪽 둑 (해변 앞까지)
function buildRiverEdges() {
  const L = [], R = [], nl = [], nr = [];
  for (let z = -36.2; z <= 24.2; z += 0.4) {
    const cx = riverCenterX(z), hw = riverHalfWidth(z);
    // 강 방향의 수직(물 쪽) 근사: 앞뒤 중심선으로 기울기
    const d = (riverCenterX(z + 0.2) - riverCenterX(z - 0.2)) / 0.4, len = Math.hypot(1, d);
    L.push([cx - hw, z]); nl.push([1 / len, -d / len]);
    R.push([cx + hw, z]); nr.push([-1 / len, d / len]);
  }
  // 다리 밑은 벽 그대로 (다리가 덮음)
  buildWaterEdge(L, nl, 0.0, RIVER_Y, RIVER_BED_Y);
  buildWaterEdge(R, nr, 0.0, RIVER_Y, RIVER_BED_Y);
}
// 연못: 땅을 타원으로 파내고 물을 낮게
function pondHalfAt(z) { const t = (z - POND.z) / POND.rz; return Math.abs(t) >= 1 ? 0 : POND.rx * Math.sqrt(1 - t * t); }
function buildPondEdge() {
  const path = [], nrm = [];
  const N = 72;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const x = POND.x + Math.cos(a) * POND.rx, z = POND.z + Math.sin(a) * POND.rz;
    const nx = -Math.cos(a) / POND.rx, nz = -Math.sin(a) / POND.rz, l = Math.hypot(nx, nz);
    path.push([x, z]); nrm.push([nx / l, nz / l]);
  }
  buildWaterEdge(path, nrm, 0.0, POND_Y, POND_BED_Y);
  const bed = new THREE.Mesh(new THREE.CircleGeometry(1, 32), makeMat(0x3d5a78));
  bed.rotation.x = -Math.PI / 2; bed.scale.set(POND.rx, POND.rz, 1); bed.position.set(POND.x, POND_BED_Y + 0.02, POND.z);
  scene.add(bed);
}
