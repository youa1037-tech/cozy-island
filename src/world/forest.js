// ============================================================================
// [숲길 산책로] 마을 북쪽 관문 너머의 새 구역
//
//  - 관문 앞에서 E → 숲길 남쪽 입구로 (돌아올 땐 입구 아치 앞에서 E)
//  - 마을과 같은 '바깥' 세상의 먼 곳(FOREST_ORIGIN)에 지어 둠 → 낮밤·날씨·계절이 그대로 이어지고,
//    곡면 지평선 덕에 마을에선 보이지 않음 (박물관·상점처럼 따로 불러오는 실내가 아님)
//  - 구성: 둘레 층진 절벽 + 나무 울타리, 굽은 흙길, 서쪽에서 흘러오는 개울과 작은 연못, 나무다리,
//    북쪽 빈터의 정자·벤치·모닥불, 꽃밭·통나무·버섯·바위
//  - 곤충이 사는 자리(FOREST_SPOTS: 꽃·나무·땅·물가·바위)는 systems/bugs.js가 씀
//  - 온라인: 각자 따로 오가도 됨 (위치만 보내므로)
// ============================================================================
const FOREST_ORIGIN = { x: -300, z: -120 };
const FOREST_HALF = { x: 22, z: 28 };
const FOREST_ENTRY = { x: 0, z: 25.2 };    // 숲 안 도착 지점 (지역 좌표)
const FOREST_GATE_SPOT = { x: 0, z: -33.4 }; // 마을 쪽 관문 앞
const FOREST_STREAM = [[-24, -6], [-15, -3.5], [-7, 0.5], [0, 1.6], [6, 2.6]];
const FOREST_POND = { x: 10, z: 4.2, rx: 3.4, rz: 2.4 };
const FOREST_BRIDGE = { x: -1.2, z: 1.3, hw: 1.25, hl: 2.4 }; // 길이 개울을 건너는 곳 (남북 방향)
const FOREST_SPOTS = [];
const FOREST_KEEP = [];

function inForest(x, z) { return Math.abs(x - FOREST_ORIGIN.x) < 60 && Math.abs(z - FOREST_ORIGIN.z) < 60; }
function fLocal(x, z) { return [x - FOREST_ORIGIN.x, z - FOREST_ORIGIN.z]; }
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l)) : 0;
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}
function forestStreamDist(lx, lz) {
  let d = Infinity;
  for (let i = 0; i < FOREST_STREAM.length - 1; i++) { const a = FOREST_STREAM[i], b = FOREST_STREAM[i + 1]; d = Math.min(d, segDist(lx, lz, a[0], a[1], b[0], b[1])); }
  return d;
}
function onForestBridge(lx, lz) { return Math.abs(lx - FOREST_BRIDGE.x) < FOREST_BRIDGE.hw && Math.abs(lz - FOREST_BRIDGE.z) < FOREST_BRIDGE.hl; }
function forestWaterLocal(lx, lz) {
  if (onForestBridge(lx, lz)) return false;
  const p = ((lx - FOREST_POND.x) / FOREST_POND.rx) ** 2 + ((lz - FOREST_POND.z) / FOREST_POND.rz) ** 2;
  return forestStreamDist(lx, lz) < 1.05 || p < 1;
}
function forestWaterAt(x, z) { if (!inForest(x, z)) return false; const [lx, lz] = fLocal(x, z); return forestWaterLocal(lx, lz); }
// 숲 안에서 막히는 곳 (map-layout.js isBlocked가 부름; 나무·바위·정자 충돌은 공용 목록으로)
function forestBlockedBase(x, z, r) {
  const [lx, lz] = fLocal(x, z);
  if (Math.abs(lx) > FOREST_HALF.x - 0.8 - r * 0.3) return true;
  if (lz < -FOREST_HALF.z + 0.9 || lz > FOREST_HALF.z - 1.2) return true;
  const k = r * 0.6;
  if (forestWaterLocal(lx, lz) || forestWaterLocal(lx + k, lz) || forestWaterLocal(lx - k, lz) || forestWaterLocal(lx, lz + k) || forestWaterLocal(lx, lz - k)) return true;
  return false;
}
function forestGround(x, z) {
  const [lx, lz] = fLocal(x, z);
  if (onForestBridge(lx, lz)) { const t = Math.abs(lz - FOREST_BRIDGE.z) / FOREST_BRIDGE.hl; return 0.22 * (1 - t * t); }
  return 0;
}

// ---------------------------------------------------------------- 오가기
function forestGatePrompt(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop || p.sit || p.fishing) return '';
  if (!inForest(p.x, p.z)) return Math.abs(p.x - FOREST_GATE_SPOT.x) < 2.6 && p.z < FOREST_GATE_SPOT.z + 3.0 ? '🌲 관문 너머 숲길로 가기' : '';
  const [lx, lz] = fLocal(p.x, p.z);
  return Math.abs(lx - FOREST_ENTRY.x) < 2.6 && lz > FOREST_ENTRY.z - 1.4 ? '🏘️ 마을로 돌아가기' : '';
}
function tryForestGate(p) {
  const t = forestGatePrompt(p);
  if (!t) return false;
  forestTravel(p, !inForest(p.x, p.z));
  return true;
}
function forestTravel(p, toForest) {
  const cover = document.getElementById('fade-cover');
  cover.classList.add('on');
  SFX.ui();
  setTimeout(() => {
    // 혼자 하기·한 화면 둘이: 같이 이동 / 온라인: 내 캐릭터만
    const movers = isOnline() ? [p] : players.filter((q) => q.visible);
    movers.forEach((q, i) => {
      if (q.sit) actorStand(q);
      if (q.fishing) endFishing(q);
      if (toForest) { q.x = FOREST_ORIGIN.x + FOREST_ENTRY.x + (i ? 1.2 : -0.4); q.z = FOREST_ORIGIN.z + FOREST_ENTRY.z - 2.4; q.rotY = Math.PI; }
      else { q.x = FOREST_GATE_SPOT.x + (i ? 1.2 : -0.4); q.z = FOREST_GATE_SPOT.z + 1.4; q.rotY = 0; }
      q.netTarget = null;
    });
    camera.position.set(p.x, 14, p.z + 15);
    _lastAcreText = '';
    cover.classList.remove('on');
    if (toForest) setTimeout(() => showToast(`🌲 숲길 산책로 · ${bugHintText()}`), 300);
    else setTimeout(() => showToast('🏘️ 마을로 돌아왔어요'), 300);
  }, 420);
}

// ---------------------------------------------------------------- 짓기 (buildWorld가 부름)
function forestMat(color, opts) { return makeMat(color, opts); }
function buildForestZone() {
  const O = FOREST_ORIGIN;
  const W = (lx, lz) => [O.x + lx, O.z + lz];
  // 바닥 잔디 (마을 잔디 재질을 같이 써서 계절이 함께 바뀜)
  {
    const x0 = -FOREST_HALF.x - 4, x1 = FOREST_HALF.x + 4, z0 = -FOREST_HALF.z - 4, z1 = FOREST_HALF.z + 12, st = 0.5;
    const P = [], U = [];
    const wet = (lx, lz) => forestStreamDist(lx, lz) < 0.95 || ((lx - FOREST_POND.x) / (FOREST_POND.rx - 0.1)) ** 2 + ((lz - FOREST_POND.z) / (FOREST_POND.rz - 0.1)) ** 2 < 1;
    for (let z = z0; z < z1; z += st) for (let x = x0; x < x1; x += st) {
      if (wet(x + st / 2, z + st / 2)) continue;
      [[x, z], [x, z + st], [x + st, z + st], [x, z], [x + st, z + st], [x + st, z]].forEach(([vx, vz]) => { P.push(O.x + vx, 0, O.z + vz); U.push((O.x + vx + 39) / 78, (24.5 - O.z - vz) / 64); });
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.computeVertexNormals();
    const gm = new THREE.Mesh(g, grassMatRef);
    gm.receiveShadow = true;
    scene.add(gm);
  }
  // 흙길: 입구 → 굽어 올라가 북쪽 빈터, 동쪽으로 도는 샛길
  const pathPts = [[0, 27], [-1.5, 19], [2.5, 11], [-1.2, 4], [-1.2, -1.5], [-4.5, -8], [-1, -15], [0, -19]];
  const loopPts = [[2.5, 11], [9, 9.5], [15.5, 3], [15, -7], [8, -13], [-1, -15]];
  const PATH_GEOS = [];
  const addPathLine = (pts, w) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const g = new THREE.PlaneGeometry(w, len + w * 0.8, 2, Math.max(2, Math.ceil(len / 1.5)));
      g.rotateX(-Math.PI / 2);
      g.rotateY(Math.atan2(bx - ax, bz - az));
      const [cx, cz] = W((ax + bx) / 2, (az + bz) / 2);
      g.translate(cx, 0.021 + i * 0.0004, cz);
      worldPlanarUV(g);
      PATH_GEOS.push(g);
    }
    pts.forEach(([px, pz], i) => {
      const c = new THREE.CircleGeometry(w / 2, 14); c.rotateX(-Math.PI / 2);
      const [cx, cz] = W(px, pz); c.translate(cx, 0.024 + i * 0.0004, cz); worldPlanarUV(c); PATH_GEOS.push(c);
    });
  };
  addPathLine(pathPts, 2.6);
  addPathLine(loopPts, 2.0);
  // 빈터 (둥근 흙 마당)
  {
    const g = new THREE.CircleGeometry(5.2, 28);
    g.rotateX(-Math.PI / 2);
    const [cx, cz] = W(0, -19.5);
    g.translate(cx, 0.022, cz);
    worldPlanarUV(g);
    PATH_GEOS.push(g);
    const pm = new THREE.Mesh(mergeSimpleGeos(PATH_GEOS), dirtPathMat());
    pm.receiveShadow = true;
    scene.add(pm);
  }
  // 개울 + 연못 (물결 재질은 마을 강과 같이)
  {
    const P = [], I = [];
    const n = FOREST_STREAM.length;
    FOREST_STREAM.forEach(([x, z], i) => {
      const a = FOREST_STREAM[Math.max(0, i - 1)], b = FOREST_STREAM[Math.min(n - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      const nx = -dz / l * 1.15, nz = dx / l * 1.15;
      P.push(O.x + x + nx, -0.1, O.z + z + nz, O.x + x - nx, -0.1, O.z + z - nz);
      if (i < n - 1) { const k = i * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setIndex(I);
    g.computeVertexNormals();
    const stream = new THREE.Mesh(g, waterMat);
    scene.add(stream); FOREST_KEEP.push(stream);
    const pond = new THREE.Mesh(new THREE.CircleGeometry(1, 32), waterMat);
    pond.rotation.x = -Math.PI / 2; pond.scale.set(FOREST_POND.rx, FOREST_POND.rz, 1);
    const [px, pz] = W(FOREST_POND.x, FOREST_POND.z);
    pond.position.set(px, -0.1, pz);
    scene.add(pond); FOREST_KEEP.push(pond);
    // 물가 돌 테두리
    const stone = forestMat(0xb5b0a7);
    for (let i = 0; i < 26; i++) {
      const a = (i / 26) * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.2 + (i % 3) * 0.06, 0), stone);
      s.position.set(px + Math.cos(a) * (FOREST_POND.rx + 0.15), 0.04, pz + Math.sin(a) * (FOREST_POND.rz + 0.15));
      s.scale.y = 0.55; scene.add(s);
    }
    // 물 아래 흙 바닥 (잔디 구멍 가장자리로 보이는 물가)
    const mud = forestMat(0x8a6a48);
    {
      const Q = [], J = [];
      FOREST_STREAM.forEach(([x, z], i) => {
        const a2 = FOREST_STREAM[Math.max(0, i - 1)], b2 = FOREST_STREAM[Math.min(n - 1, i + 1)];
        const dx = b2[0] - a2[0], dz = b2[1] - a2[1], l = Math.hypot(dx, dz) || 1;
        const nx = -dz / l * 1.5, nz = dx / l * 1.5;
        Q.push(O.x + x + nx, -0.32, O.z + z + nz, O.x + x - nx, -0.32, O.z + z - nz);
        if (i < n - 1) { const k = i * 2; J.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      });
      const mg = new THREE.BufferGeometry();
      mg.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); mg.setIndex(J); mg.computeVertexNormals();
      scene.add(new THREE.Mesh(mg, mud));
      const pm = new THREE.Mesh(new THREE.CircleGeometry(1, 32), mud);
      pm.rotation.x = -Math.PI / 2; pm.scale.set(FOREST_POND.rx + 0.4, FOREST_POND.rz + 0.4, 1); pm.position.set(px, -0.32, pz);
      scene.add(pm);
      // 흙 바닥과 물 사이 비탈 (구멍 가장자리를 둥글게)
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.3, 32, 1, true), mud);
      ring.scale.set(FOREST_POND.rx - 0.05, 1, FOREST_POND.rz - 0.05); ring.position.set(px, -0.16, pz); ring.material.side = THREE.DoubleSide;
      scene.add(ring);
    }
  }
  // 나무다리
  {
    const wood = forestMat(0xb98a55), dark = forestMat(0x7a5232);
    const [bx, bz] = W(FOREST_BRIDGE.x, FOREST_BRIDGE.z);
    const g = new THREE.Group();
    for (let i = 0; i < 9; i++) {
      const t = (i / 8) * 2 - 1;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.08, 0.5), i % 2 ? wood : forestMat(0xc79a62));
      plank.position.set(0, 0.2 * (1 - t * t) + 0.02, t * (FOREST_BRIDGE.hl - 0.25));
      g.add(plank);
    }
    [-1.15, 1.15].forEach((x) => {
      for (let i = 0; i < 4; i++) {
        const t = (i / 3) * 2 - 1;
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.6, 0.12), dark);
        post.position.set(x, 0.32 + 0.2 * (1 - t * t), t * (FOREST_BRIDGE.hl - 0.3)); g.add(post);
      }
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, FOREST_BRIDGE.hl * 2 - 0.4), dark);
      rail.position.set(x, 0.66, 0); g.add(rail);
    });
    g.position.set(bx, 0, bz);
    scene.add(g);
  }
  // 둘레 절벽 (층진 흙 절벽 + 위에 나무)
  const H = 4.2, hx = FOREST_HALF.x, hz = FOREST_HALF.z;
  const body = forestMat(0xc9a47c);
  const grassTop = forestMat(0x86c75c);
  const wallBox = (cx, cz, w, d) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, H + 0.5, d, 1, 1, Math.max(1, Math.ceil(d / 1.5))), body);
    b.position.set(O.x + cx, H / 2 - 0.25, O.z + cz); scene.add(b);
    const t = new THREE.Mesh(new THREE.BoxGeometry(w, 0.1, d, 1, 1, Math.max(1, Math.ceil(d / 1.5))), grassTop);
    t.position.set(O.x + cx, H + 0.02, O.z + cz); scene.add(t);
  };
  wallBox(0, -hz - 5, hx * 2 + 22, 10);
  wallBox(-hx - 5, 0, 10, hz * 2 + 4);
  wallBox(hx + 5, 0, 10, hz * 2 + 4);
  const flat = () => 0;
  addCliffSkin('x', O.z - hz, O.x - hx - 1, O.x + hx + 1, 1, H, { baseAt: flat });
  addCliffSkin('z', O.x - hx, O.z - hz, O.z + hz, 1, H, { baseAt: flat, skip: (u) => Math.abs(u - (O.z + FOREST_STREAM[0][1])) < 1.4 });
  addCliffSkin('z', O.x + hx, O.z - hz, O.z + hz, -1, H, { baseAt: flat });
  flushCliffSkins();
  // 남쪽: 카메라가 넘어다보는 쪽이라 낮은 울타리 + 덤불
  {
    const wood = forestMat(0xb98a55), bush = forestMat(0x5f9f4a), bush2 = forestMat(0x76b555);
    for (let lx = -hx; lx <= hx; lx += 1.6) {
      if (Math.abs(lx) < 2.6) continue;
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.8, 0.14), wood);
      const [x, z] = W(lx, hz - 0.4); post.position.set(x, 0.4, z); scene.add(post);
      if (lx + 1.6 <= hx && Math.abs(lx + 0.8) > 2.6) [0.3, 0.6].forEach((y) => { const r = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.06), wood); r.position.set(x + 0.8, y, z); scene.add(r); });
    }
    for (let i = 0; i < 26; i++) {
      const lx = -hx - 2 + i * 1.8 + (i % 3) * 0.3; if (Math.abs(lx) < 3.2) continue;
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.7 + (i % 3) * 0.2, 8, 6), i % 2 ? bush : bush2);
      const [x, z] = W(lx, hz + 0.6 + (i % 2) * 0.5); b.position.set(x, 0.35, z); b.scale.y = 0.7; scene.add(b);
    }
  }
  // 개울이 흘러나오는 서쪽 절벽 틈: 작은 폭포
  {
    const [wx, wz] = W(-hx + 0.05, FOREST_STREAM[0][1]);
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(2.2, H), waterMat);
    fall.rotation.y = Math.PI / 2; fall.position.set(wx, H / 2 - 0.2, wz);
    scene.add(fall); FOREST_KEEP.push(fall);
  }
  // 입구 아치 (남쪽 틈)
  {
    const g = new THREE.Group();
    const wood = forestMat(0x8a5a33);
    [-2.2, 2.2].forEach((x) => { const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 3.2, 8), wood); post.position.set(x, 1.6, 0); g.add(post); });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.32, 0.36), wood); beam.position.y = 3.15; g.add(beam);
    const board = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.62, 0.1), forestMat(0xe7c88f)); board.position.set(0, 2.55, 0.2); g.add(board);
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const x = c.getContext('2d'); x.fillStyle = '#e7c88f'; x.fillRect(0, 0, 256, 64); x.fillStyle = '#5a3d2b'; x.font = 'bold 34px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('🌲 숲길 산책로', 128, 34);
    const lab = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.58), applyCurveShader(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) })));
    lab.position.set(0, 2.55, 0.26); g.add(lab);
    const vine = forestMat(0x5aa874);
    for (let i = 0; i < 10; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 6, 4), vine); l.position.set(-2.3 + i * 0.5, 3.35 + (i % 2) * 0.1, 0); g.add(l); }
    const [ax, az] = W(0, hz - 0.6);
    g.position.set(ax, 0, az);
    scene.add(g);
    circleColliders.push({ x: ax - 2.2, z: az, r: 0.3 }, { x: ax + 2.2, z: az, r: 0.3 });
  }
  // 나무: 절벽 위(둘레)와 숲 안
  let seed = 4242;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const types = ['broad', 'fruit', 'cedar', 'broad', 'cedar'];
  const nearPath = (lx, lz, m) => pathPts.concat([[0, -19.5]]).some((p, i, arr) => i < arr.length - 1 && segDist(lx, lz, p[0], p[1], arr[i + 1][0], arr[i + 1][1]) < m) || loopPts.some((p, i) => i < loopPts.length - 1 && segDist(lx, lz, p[0], p[1], loopPts[i + 1][0], loopPts[i + 1][1]) < m) || Math.hypot(lx, lz + 19.5) < 6.2;
  const plantTree = (lx, lz, y, type, collide, sc) => {
    const t = sculptTree(type);
    const [x, z] = W(lx, lz);
    t.position.set(x, y, z); t.rotation.y = rnd() * 6.28; t.scale.setScalar((sc || 1) * (0.9 + rnd() * 0.3));
    scene.add(t);
    if (collide) circleColliders.push({ x, z, r: 0.55 });
  };
  for (let i = 0; i < 46; i++) {
    const side = i % 4, t = rnd() * 2 - 1;
    const lx = side < 2 ? (side ? 1 : -1) * (hx + 2 + rnd() * 6) : t * (hx + 4);
    const lz = side < 2 ? t * (hz + 4) : (side === 2 ? -1 : 1) * (hz + 2 + rnd() * 6);
    if (side === 3) continue;
    plantTree(lx, lz, H, types[i % types.length], false);
  }
  // 사람이 머무는 곳: 꽃밭·물가·바위·통나무·빈터·길
  const VIEW_KEYS = [[-8, 18], [7, 20], [-13, 8], [13, -1], [-10, -12], [9, -21], [-6, 12], [17, -12], [-16, -20], [4, 15],
    [-12, -3.2], [-3, 1.5], [4, 3.4], [10, 1.1], [12.8, 5.6], [-19, -5], [-7, 6], [17, 9], [-15, -9], [8, -18], [-14, -6], [12, 14], [-17, 15], [16, 20],
    [-5, 16], [6, 6], [-9, -2.5], [11, -10], [-4, -22], [15, 12], [-15, 21], [2, -9], [0, -19.5], [-4, -19], [4, -19]];
  pathPts.concat(loopPts).forEach((a, i, arr) => { const b = arr[i + 1]; if (!b) return; for (let t = 0; t <= 1; t += 0.25) VIEW_KEYS.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); });
  let planted = 0;
  for (let k = 0; k < 600 && planted < 22; k++) {
    const lx = (rnd() * 2 - 1) * (hx - 2.5), lz = (rnd() * 2 - 1) * (hz - 3);
    if (nearPath(lx, lz, 3.4) || forestStreamDist(lx, lz) < 2.6 || ((lx - FOREST_POND.x) / (FOREST_POND.rx + 1.8)) ** 2 + ((lz - FOREST_POND.z) / (FOREST_POND.rz + 1.8)) ** 2 < 1) continue;
    if (FOREST_SPOTS.some((s) => s.kind === 'tree' && Math.hypot(s.lx - lx, s.lz - lz) < 3.2)) continue;
    if (VIEW_KEYS.some(([kx, kz]) => lz - kz > 0.3 && lz - kz < 6.5 && Math.abs(lx - kx) < 2.6)) continue; // 카메라(남쪽)와 볼거리 사이엔 나무를 두지 않음
    plantTree(lx, lz, 0, ['broad', 'fruit'][planted % 2], true, 0.82);
    if (planted % 2 === 0) FOREST_SPOTS.push({ id: 't' + planted, kind: 'tree', lx, lz, y: 1.25 });
    planted++;
  }
  // 꽃밭 (곤충이 모이는 곳)
  const flowerCols = [0xff8fb0, 0xffd34e, 0xffffff, 0xc98bff, 0xff7a5a, 0x8fc8ff];
  const stem = forestMat(0x3d9946), mid = forestMat(0xffe14d);
  const patches = [[-8, 18], [7, 20], [-13, 8], [13, -1], [-10, -12], [9, -21], [-6, 12], [17, -12], [-16, -20], [4, 15]];
  patches.forEach(([px, pz], pi) => {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4 + pi, r = 0.3 + (i % 3) * 0.55;
      const lx = px + Math.cos(a) * r, lz = pz + Math.sin(a) * r;
      if (nearPath(lx, lz, 1.4)) continue;
      const g = new THREE.Group();
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.36, 5), stem); s.position.y = 0.18;
      const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 5, 3), mid); c.position.y = 0.38;
      g.add(s, c);
      const pm = forestMat(flowerCols[(i + pi) % flowerCols.length]);
      for (let k = 0; k < 5; k++) { const pa = (k / 5) * Math.PI * 2; const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 5, 3), pm); p.position.set(Math.cos(pa) * 0.1, 0.37, Math.sin(pa) * 0.1); p.scale.y = 0.5; g.add(p); }
      const [x, z] = W(lx, lz); g.position.set(x, 0, z); scene.add(g);
    }
    FOREST_SPOTS.push({ id: 'f' + pi, kind: 'flower', lx: px, lz: pz, y: 0.7 });
  });
  // 빈터: 정자 · 벤치 · 모닥불 · 안내판
  {
    const gz = buildFurnitureMesh('gazebo');
    const [x, z] = W(0, -22.2);
    gz.position.set(x, 0, z); scene.add(gz);
    FIXED_SEATS.push({ type: 'gazebo', name: '숲속 정자', x, z, rot: 0, fixed: true });
    boxColliders.push({ x, z: z - 1.0, hw: 0.9, hd: 0.35 });
    [[-1.33, 0.9], [1.33, 0.9], [-1.33, -0.6], [1.33, -0.6]].forEach(([dx, dz]) => circleColliders.push({ x: x + dx * 0.85, z: z + dz, r: 0.18 }));
    [[-5.6, -17.5, Math.PI / 2], [5.6, -17.5, -Math.PI / 2]].forEach(([lx, lz, rot]) => {
      const b = buildFurnitureMesh('bench');
      const [bx, bz] = W(lx, lz);
      b.position.set(bx, 0, bz); b.rotation.y = rot; scene.add(b);
      FIXED_SEATS.push({ type: 'bench', name: '숲길 벤치', x: bx, z: bz, rot, fixed: true });
    });
    const fire = buildFurnitureMesh('campfire');
    const [fx, fz] = W(0, -16.5);
    fire.position.set(fx, 0, fz); scene.add(fire); FOREST_KEEP.push(fire);
    circleColliders.push({ x: fx, z: fz, r: 0.55 });
    const sign = buildFurnitureMesh('signpost');
    const [sx, sz] = W(3.2, 12.6);
    sign.position.set(sx, 0, sz); sign.rotation.y = -0.4; scene.add(sign); FOREST_KEEP.push(sign);
    if (sign.userData.sign) drawSign(sign.userData.sign, '곤충 조심조심 🦋');
  }
  // 통나무 · 그루터기 · 버섯 · 바위
  {
    const bark = forestMat(0x8a5a33), cut = forestMat(0xe0b77c);
    [[-14, -6, 0.5], [12, 14, 1.2], [-17, 15, 2.2], [16, 20, 0.2]].forEach(([lx, lz, r]) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 2.6, 10), bark);
      log.rotation.z = Math.PI / 2; log.rotation.y = r;
      const [x, z] = W(lx, lz); log.position.set(x, 0.4, z); scene.add(log);
      [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.CircleGeometry(0.4, 10), cut); e.position.set(x + Math.cos(r) * 1.31 * s, 0.4, z - Math.sin(r) * 1.31 * s); e.rotation.y = r + (s > 0 ? Math.PI / 2 : -Math.PI / 2); scene.add(e); });
      circleColliders.push({ x, z, r: 0.9 });
      FOREST_SPOTS.push({ id: 'l' + lx, kind: 'rock', lx, lz, y: 0.86 });
    });
    const capR = forestMat(0xe0584b), capB = forestMat(0xc79a62), dot = forestMat(0xfff4e6), stalk = forestMat(0xf4ead8);
    [[-11, -15], [15, -16], [-18, 2], [6, -6], [-3, 22], [14, 8.5]].forEach(([lx, lz], i) => {
      for (let k = 0; k < 3; k++) {
        const s = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.22, 6), stalk);
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? capR : capB);
        const [x, z] = W(lx + k * 0.3, lz + (k % 2) * 0.25);
        s.position.set(x, 0.11, z); c.position.set(x, 0.2, z); scene.add(s, c);
        if (i % 2) { const d = new THREE.Mesh(new THREE.SphereGeometry(0.03, 4, 3), dot); d.position.set(x + 0.06, 0.32, z); scene.add(d); }
      }
    });
    [[-7, 6, 0.6], [17, 9, 0.7], [-15, -9, 0.55], [8, -18, 0.5]].forEach(([lx, lz, s], i) => {
      const [x, z] = W(lx, lz);
      buildRock(x, z, s);
      FOREST_SPOTS.push({ id: 'r' + i, kind: 'rock', lx, lz, y: s * 0.75 + 0.1 });
    });
  }
  // 물가 · 땅 자리
  [[-12, -3.2], [-3, 1.5], [4, 3.4], [10, 1.1], [12.8, 5.6], [-19, -5]].forEach(([lx, lz], i) => FOREST_SPOTS.push({ id: 'w' + i, kind: 'water', lx, lz, y: 0.8 }));
  [[-5, 16], [6, 6], [-9, -2.5], [11, -10], [-4, -22], [15, 12], [-15, 21], [2, -9]].forEach(([lx, lz], i) => FOREST_SPOTS.push({ id: 'g' + i, kind: 'ground', lx, lz, y: 0.05 }));
  // 마을 쪽 관문 앞 안내 (관문 문틈으로 숲이 보이는 느낌의 빛)
  {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 4.2), applyCurveShader(new THREE.MeshBasicMaterial({ color: 0xd8f5c8, transparent: true, opacity: 0.0 })));
    glow.position.set(LANDMARKS.gate.x, 2.2, LANDMARKS.gate.z - 0.2);
    scene.add(glow);
    const ts = buildFurnitureMesh('signpost');
    ts.position.set(LANDMARKS.gate.x + 3.4, groundHeightAt(LANDMARKS.gate.x + 3.4, FOREST_GATE_SPOT.z + 1.2), FOREST_GATE_SPOT.z + 1.2);
    ts.rotation.y = -0.25; scene.add(ts); FOREST_KEEP.push(ts);
    if (ts.userData.sign) drawSign(ts.userData.sign, '↑ 숲길 산책로');
    circleColliders.push({ x: ts.position.x, z: ts.position.z, r: 0.2 });
  }
}
function bugHintText() { return holdsNetAny() ? '꽃밭·나무·물가에 곤충이 있어요. 살금살금 다가가서 E!' : '잠자리채(7)를 들면 곤충을 잡을 수 있어요'; }
function holdsNetAny() { return players.some((p) => typeof holdsNet === 'function' && holdsNet(p)); }
