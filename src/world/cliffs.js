// ============================================================================
// [절벽 · 바위] 동물의숲풍 흙빛 절벽 껍데기 + 각진 바위
//
//  절벽: 원래 상자 절벽은 속(가림막)으로 두고, 마을 쪽으로 드러난 면에 '껍데기'를 씌움
//   - 결: 높이 1.0~1.3마다 층이 지고, 층마다 아래가 살짝 튀어나와 턱이 생김 (케이크 단면 느낌)
//   - 울퉁불퉁: 값 노이즈로 앞뒤로 들쑥날쑥 + 세로 갈라짐
//   - 색: 층마다 다른 흙색, 아래는 어둡게(그늘), 위는 밝게
//   - 윗면 테두리에 둥근 잔디 턱(바깥으로 살짝 넘침)
//   - 비탈길·폭포·더 높은 언덕에 묻히는 칸은 건너뜀
//  바위: 노이즈로 찌그러뜨린 이십면체 + 위는 밝고 아래는 어두운 색 + 작은 돌멩이 1~2개
//  곡면 지평선 셰이더 때문에 z 방향 칸은 0.5 간격으로 잘게 나눔
// ============================================================================
const CLIFF_COLORS = [0xc49a6c, 0xb38558, 0xcfa77a, 0xa9794f];
const CLIFF_GRASS = 0x86c75c, CLIFF_GRASS_DARK = 0x568c3c;

function cliffHash(x, y) { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
function cliffNoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  const a = cliffHash(xi, yi), b = cliffHash(xi + 1, yi), c = cliffHash(xi, yi + 1), d = cliffHash(xi + 1, yi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
function cliffFbm(x, y) { return cliffNoise(x, y) * 0.6 + cliffNoise(x * 2.3 + 7, y * 2.3 + 3) * 0.3 + cliffNoise(x * 5.1, y * 5.1) * 0.1; }

const CLIFF_SKIN = { pos: [], col: [], idx: [] };
const CLIFF_KEEP = []; // 정적 합치기에서 뺄 것 (합치면 꼭짓점 색이 사라짐)
// axis 'x': 벽이 x 방향으로 뻗음(z = fixed), 'z': z 방향으로 뻗음(x = fixed). dir: 마을 쪽(+1/-1)
// top: 윗면 높이. skip(u, probeX, probeZ) → true면 그 칸 건너뜀. baseAt(probeX, probeZ) → 아랫단 높이
// 이웃 칸끼리 꼭짓점을 나눠 써서 면이 매끈하게 이어짐 (칸마다 따로 만들면 세로 줄무늬가 생김)
const CLIFF_BAND = [0xe2bf93, 0xcfa679, 0xe8caa0, 0xc79b6e];
const CLIFF_GROOVE = 0x8f6844;
function addCliffSkin(axis, fixed, from, to, dir, top, opts) {
  opts = opts || {};
  const P = CLIFF_SKIN.pos, C = CLIFF_SKIN.col, I = CLIFF_SKIN.idx;
  const nu = Math.max(1, Math.ceil((to - from) / 0.45));
  const seedOff = fixed * 3.7 + (axis === 'x' ? 11 : 29);
  const bandH = opts.bandH || 1.2;
  const col = new THREE.Color(), col2 = new THREE.Color();
  const world = (u, out, y) => axis === 'x' ? [u, y, fixed + dir * out] : [fixed + dir * out, y, u];
  const flip = (axis === 'x') === (dir > 0);
  // 칸별: 건너뛸지, 아랫단 높이
  const cols = [];
  for (let i = 0; i < nu; i++) {
    const um = from + (to - from) * ((i + 0.5) / nu);
    const probe = world(um, 0.6, 0);
    const skip = !!(opts.skip && opts.skip(um, probe[0], probe[2]));
    const base = opts.baseAt ? opts.baseAt(probe[0], probe[2]) - 0.3 : -0.3;
    cols.push({ skip: skip || top - base < 0.5, base });
  }
  const NV = Math.max(3, Math.ceil((top + 0.3) / 0.22));
  // 이어진 구간마다 격자 하나
  let i = 0;
  while (i < nu) {
    if (cols[i].skip) { i++; continue; }
    let j = i; while (j < nu && !cols[j].skip) j++;
    const start = P.length / 3;
    // 구간 끝(모서리·비탈길 옆)에선 껍데기를 몸통 쪽으로 눕혀서 판처럼 튀어나오지 않게
    const uS = from + (to - from) * (i / nu), uE = from + (to - from) * (j / nu);
    const taperAt = (u) => { const d = Math.min(u - uS, uE - u) / 0.9; const t = Math.max(0, Math.min(1, d)); return t * t * (3 - 2 * t); };
    for (let k = i; k <= j; k++) {
      const u = from + (to - from) * (k / nu);
      const tp = taperAt(u);
      const base = Math.min(cols[Math.max(i, k - 1)].base, cols[Math.min(j - 1, k)].base);
      for (let r = 0; r <= NV; r++) {
        const y = base + (top - base) * (r / NV);
        const yy = y + 0.3 + cliffNoise(u * 0.18 + seedOff, 3.3) * 0.5; // 층이 살짝 기울고 물결지게
        const bt = yy / bandH, band = Math.floor(bt), f = bt - band;
        const groove = f < 0.1;
        const ledge = Math.pow(1 - f, 1.5) * 0.3 + (groove ? -0.12 : 0);
        // 층마다 바위 덩어리처럼 끊어진 블록 (길이 1.4~2.4)
        const blk = Math.floor(u / (1.4 + cliffHash(band, 7) * 1.0) + band * 0.37);
        const chunk = (cliffHash(blk, band + 13) - 0.5) * 0.3;
        const n = cliffFbm(u * 0.35 + seedOff, y * 0.45) * 0.5 + cliffNoise(u * 1.4 + seedOff, band * 3.1) * 0.12;
        const topRound = y > top - 0.4 ? -Math.pow((y - (top - 0.4)) / 0.4, 2) * 0.22 : 0;
        P.push(...world(u, 0.02 + (0.1 + n + ledge + chunk + topRound) * tp, y));
        col.setHex(CLIFF_BAND[((band % 4) + 4) % 4]);
        if (groove) col.lerp(col2.setHex(CLIFF_GROOVE), 0.6 * (1 - f / 0.1));
        const shade = (0.68 + 0.32 * Math.min(1, (y - base) / 2.4)) * (1 + chunk * 0.35);
        C.push(col.r * shade, col.g * shade, col.b * shade);
      }
    }
    const W = NV + 1;
    for (let k = 0; k < j - i; k++) {
      for (let r = 0; r < NV; r++) {
        const a = start + k * W + r, b = a + W;
        if (flip) I.push(a, b, a + 1, b, b + 1, a + 1);
        else I.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    // 윗면 둥근 잔디 턱
    const prof = [[-0.35, 0.03, 1], [0.1, 0.05, 1], [0.38, 0.02, 1], [0.52, -0.1, 0.9], [0.5, -0.24, 0.7], [0.36, -0.33, 0.6], [0.2, -0.36, 0.55]];
    const ls = P.length / 3;
    for (let k = i; k <= j; k++) {
      const u = from + (to - from) * (k / nu);
      const wob = cliffNoise(u * 0.7 + seedOff, 5.5) * 0.14;
      const tp = taperAt(u);
      prof.forEach(([o, dy, sh]) => {
        const oo = o > 0 ? 0.02 + (o + wob + 0.1) * tp : o;
        P.push(...world(u, oo, top + (o > 0 ? dy * tp + wob * 0.3 * tp : dy)));
        col.setHex(sh > 0.95 ? CLIFF_GRASS : CLIFF_GRASS_DARK);
        const s2 = sh > 0.95 ? 1 : 0.65 + sh * 0.5;
        C.push(col.r * s2, col.g * s2, col.b * s2);
      });
    }
    const m = prof.length;
    for (let k = 0; k < j - i; k++) {
      for (let r = 0; r < m - 1; r++) {
        const a = ls + k * m + r, b = a + m;
        if (flip) I.push(a, a + 1, b, b, a + 1, b + 1);
        else I.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    i = j;
  }
}
function flushCliffSkins() {
  if (!CLIFF_SKIN.idx.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(CLIFF_SKIN.pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(CLIFF_SKIN.col, 3));
  g.setIndex(CLIFF_SKIN.idx);
  g.computeVertexNormals();
  const mat = applyCurveShader(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true })); // 면이 또렷한 로우폴리 결
  const mesh = new THREE.Mesh(g, mat);
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
  CLIFF_KEEP.push(mesh);
  CLIFF_SKIN.pos = []; CLIFF_SKIN.col = []; CLIFF_SKIN.idx = [];
  return mesh;
}

// 마을을 둘러싼 큰 절벽 + 언덕 면에 껍데기 씌우기 (build-world.js가 부름)
function buildCliffSkins() {
  const wfX = riverCenterX(-37.5);
  const highGround = (top) => (u, x, z) => rampAt(x, z) || terrainHeight(x, z) > top - 0.6;
  // 북쪽 (z = -36, 마을 쪽 +z) — 폭포 앞은 비움
  const north = (u, x, z) => Math.abs(u - wfX) < 2.45 || highGround(5.2)(u, x, z); // 폭포(폭 4.6) 바로 옆까지
  addCliffSkin('x', -36, -38, -5.2, 1, 5.2, { skip: north, baseAt: terrainHeight });
  addCliffSkin('x', -36, 5.2, 38, 1, 5.2, { skip: north, baseAt: terrainHeight });
  // 서쪽 · 동쪽
  addCliffSkin('z', -38, -35.5, 23.5, 1, 5.0, { skip: highGround(5.0), baseAt: terrainHeight });
  addCliffSkin('z', 38, -35.5, 23.5, -1, 5.0, { skip: highGround(5.0), baseAt: terrainHeight });
  // 해변으로 내려가는 양쪽 모서리 절벽 (높이 2.8 블록 + 1.4 디딤 블록)
  [-1, 1].forEach((sx) => {
    const sand = (x, z) => groundHeightAt(x, z);
    const inStep = (x) => Math.abs(x) > 38.25 && Math.abs(x) < 43.75;
    // 뒤쪽 높은 절벽(높이 5)의 해변 쪽 끝면 (z = 27): 해변 블록 위로 드러난 2.8~5 부분
    addCliffSkin('x', 27, sx < 0 ? -52 : 38, sx < 0 ? -38 : 52, 1, 5.0, { baseAt: () => 2.8 + 0.3 });
    // 높은 절벽 옆면의 남은 끝 (x = ±38, z 23.5~27): 해변 블록 위로 드러난 부분
    addCliffSkin('z', sx * 38, 23.45, 27, -sx, 5.0, { baseAt: (x, z) => z < 24 ? groundHeightAt(x, z) : 2.8 + 0.3 });
    // 큰 블록: 해변 쪽 옆면(x = ±38) · 바다 쪽 앞면(z = 31)
    addCliffSkin('z', sx * 38, 23.4, 29.45, -sx, 2.8, { bandH: 0.9, baseAt: sand });
    addCliffSkin('z', sx * 38, 29.45, 31, -sx, 2.8, { bandH: 0.9, baseAt: () => 1.4 + 0.3 });
    addCliffSkin('x', 31, sx < 0 ? -47 : 38, sx < 0 ? -38 : 47, 1, 2.8, { bandH: 0.9, baseAt: (x, z) => inStep(x) ? 1.4 + 0.3 : sand(x, z) });
    // 디딤 블록: 옆면(x = ±38.25) · 앞면(z = 33.5)
    addCliffSkin('z', sx * 38.25, 29.5, 33.5, -sx, 1.4, { bandH: 0.7, baseAt: sand });
    addCliffSkin('x', 33.5, sx < 0 ? -43.75 : 38.25, sx < 0 ? -38.25 : 43.75, 1, 1.4, { bandH: 0.7, baseAt: sand });
  });
  // 언덕 (TERRACES): 마을 쪽으로 드러난 면만
  TERRACES.forEach((t) => {
    const faces = [];
    if (t.z1 < 23) faces.push(['x', t.z1, t.x0, t.x1, 1]);
    if (t.x1 < 37) faces.push(['z', t.x1, t.z0, t.z1, 1]);
    if (t.x0 > -37) faces.push(['z', t.x0, t.z0, t.z1, -1]);
    if (t.z0 > -35) faces.push(['x', t.z0, t.x0, t.x1, -1]);
    faces.forEach(([axis, fixed, from, to, dir]) => addCliffSkin(axis, fixed, from + 0.05, to - 0.05, dir, t.h, { bandH: 0.8, skip: highGround(t.h), baseAt: terrainHeight }));
  });
  return flushCliffSkins();
}

// ---------------------------------------------------------------- 바위
function rockGeometry(scale, seed) {
  const g = new THREE.IcosahedronGeometry(1, 1);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  const colors = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = cliffFbm(v.x * 1.3 + seed, v.z * 1.3 + v.y * 0.7 + seed * 0.37);
    const r = 0.82 + n * 0.36;
    v.multiplyScalar(r);
    v.y = v.y > 0 ? v.y * 0.78 : v.y * 0.45; // 위는 둥글게, 아래는 납작
    pos.setXYZ(i, v.x * scale * 1.12, v.y * scale, v.z * scale);
    const up = (v.y + 0.5) / 1.3;
    c.setHex(0x7d838f).lerp(new THREE.Color(0xaeb3bd), Math.max(0, Math.min(1, up)));
    const s = 0.8 + 0.2 * up + (cliffHash(i, seed) - 0.5) * 0.08;
    colors.push(c.r * s, c.g * s, c.b * s);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}
let ROCK_MAT = null;
function buildRock(x, z, scale) {
  const g = rockMeshGroup(scale, Math.abs(x * 13.1 + z * 7.7) % 97);
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
  CLIFF_KEEP.push(g);
  circleColliders.push({ x, z, r: (scale || 0.6) * 0.95 });
}
// 바위 모양만 (가구 '큰 바위'도 이걸 씀 · systems/town-deco.js)
function rockMeshGroup(scale, seed) {
  scale = scale || 0.6;
  if (!ROCK_MAT) ROCK_MAT = applyCurveShader(new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  const g = new THREE.Group();
  const main = new THREE.Mesh(rockGeometry(scale, seed), ROCK_MAT);
  main.position.y = scale * 0.3;
  main.rotation.y = seed;
  main.castShadow = true; main.receiveShadow = true;
  g.add(main);
  // 작은 돌멩이 1~2개
  const nPeb = 1 + (Math.floor(seed) % 2);
  for (let i = 0; i < nPeb; i++) {
    const s = scale * (0.28 + cliffHash(seed, i) * 0.16);
    const a = seed + i * 2.4;
    const peb = new THREE.Mesh(rockGeometry(s, seed + i * 5), ROCK_MAT);
    peb.position.set(Math.cos(a) * scale * 1.35, s * 0.25, Math.sin(a) * scale * 1.1);
    peb.rotation.y = a;
    peb.castShadow = true; peb.receiveShadow = true;
    g.add(peb);
  }
  // 바닥에 풀 몇 가닥
  const tuft = makeMat(0x6fb84e);
  for (let i = 0; i < 3; i++) {
    const a = seed * 0.7 + i * 2.1;
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 4), tuft);
    b.position.set(Math.cos(a) * scale * 1.05, 0.12, Math.sin(a) * scale * 0.9);
    b.rotation.z = Math.cos(a) * 0.3;
    g.add(b);
  }
  return g;
}
