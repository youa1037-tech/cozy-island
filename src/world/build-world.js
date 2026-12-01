// 강 자리를 뚫은 평면: z 방향으로 잘게 나눈 띠마다 [강 왼쪽]·[강 오른쪽] 두 사다리꼴을 만든다
// (곡면 지평선은 z 거리만 쓰므로 x 방향 분할은 필요 없음)
function buildCarvedPlane(x0, x1, z0, z1, y, stepZ, holeAt, uvAt) {
  const pos = [], uv = [];
  const rows = Math.ceil((z1 - z0) / stepZ);
  const quad = (ax0, ax1, za, bx0, bx1, zb) => {
    // a = z쪽 위 가장자리(za), b = 아래 가장자리(zb)
    const v = [[ax0, za], [bx0, zb], [bx1, zb], [ax0, za], [bx1, zb], [ax1, za]];
    v.forEach(([x, z]) => { pos.push(x, y, z); const t = uvAt(x, z); uv.push(t[0], t[1]); });
  };
  for (let i = 0; i < rows; i++) {
    const za = z0 + i * stepZ, zb = Math.min(z1, za + stepZ);
    // 구멍 여러 개(강 + 연못) — 한쪽 줄에만 있는 구멍은 다른 줄에서 한 점으로 모음
    const norm = (h) => (!h || !h.length ? [] : Array.isArray(h[0]) ? h : [h]); // 빈 목록([])을 구멍 하나로 잘못 읽으면 NaN 삼각형 → 관문 뒤 땅이 뚫려 보였음
    let A = norm(holeAt(za)), B = norm(holeAt(zb));
    if (A.length !== B.length) {
      const key = (h) => (h[0] + h[1]) / 2;
      const all = A.length > B.length ? A : B, few = A.length > B.length ? B : A;
      const fill = all.map((h) => few.find((q) => Math.abs(key(q) - key(h)) < 6) || [key(h), key(h)]);
      if (A.length > B.length) B = fill; else A = fill;
    }
    if (!A.length) { quad(x0, x1, za, x0, x1, zb); continue; }
    let pa = x0, pb = x0;
    A.forEach((ha, i) => { const hb = B[i]; quad(pa, ha[0], za, pb, hb[0], zb); pa = ha[1]; pb = hb[1]; });
    quad(pa, x1, za, pb, x1, zb);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const n = new Float32Array(pos.length);
  for (let i = 1; i < n.length; i += 3) n[i] = 1;
  g.setAttribute('normal', new THREE.BufferAttribute(n, 3));
  g.computeBoundingSphere();
  return g;
}
function riverHoleAt(z) {
  if (z < -37.5 || z > 30.2) return null;
  const cx = riverCenterX(z), hw = riverHalfWidth(z);
  return [cx - hw, cx + hw];
}
// 땅 구멍: 강 + 연못 (world/water-edge.js)
function townHoleAt(z) {
  const out = [];
  const r = riverHoleAt(z); if (r) out.push(r);
  const ph = typeof pondHalfAt === 'function' ? pondHalfAt(z) : 0;
  if (ph > 0.02) out.push([POND.x - ph, POND.x + ph]);
  out.sort((a, b) => a[0] - b[0]);
  return out;
}

// [하구] 해변을 지나는 강: 세로 흙벽 대신 양쪽이 완만하게 물속으로 내려가는 모래 둑.
// 가장자리는 모래사장 높이, 가운데는 수면보다 0.25 아래. 물가 쪽 모래는 젖은 색으로 살짝 어둡게
function buildRiverMouth(sandTex) {
  const Z0 = 24.5, Z1 = 30.2, rows = Math.ceil((Z1 - Z0) / 0.25), cols = 20;
  const pos = [], uv = [], col = [], idx = [];
  for (let r = 0; r <= rows; r++) {
    const z = Z0 + (Z1 - Z0) * r / rows;
    const cx = riverCenterX(z), hw = riverHalfWidth(z);
    const by = beachYAt(z), wy = riverSurfaceY(z), drop = by - wy + 0.25;
    for (let c = 0; c <= cols; c++) {
      const f = c / cols, x = cx - hw + 2 * hw * f;
      const s = Math.min(1, (1 - Math.abs(f * 2 - 1)) / 0.4); // 가장자리 0 → 안쪽 40% 지점부터 1
      const y = by - drop * s * s * (3 - 2 * s);
      pos.push(x, y, z);
      uv.push((x + 41) / 82 * 14, (33.4 - z) / 10 * 3); // 모래사장과 같은 UV → 무늬가 이어짐
      const wet = 1 - Math.min(1, Math.max(0, (y - wy) / 0.14));
      col.push(1 - 0.16 * wet, 1 - 0.19 * wet, 1 - 0.24 * wet);
    }
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c, b = a + cols + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, applyCurveShader(new THREE.MeshLambertMaterial({ map: sandTex, vertexColors: true, side: THREE.DoubleSide })));
  m.receiveShadow = true;
  scene.add(m);
}

function buildWorld() {
  const grassTex = createACWWGrassTexture(landscapeSeason(), state.grassPatternIdx);
  const cliffTex = createCliffTexture();
  const sandTex = createDSSandTexture();

  const cliffWallMat = applyCurveShader(new THREE.MeshLambertMaterial({ map: cliffTex }));
  cliffTopMatRef = applyCurveShader(new THREE.MeshLambertMaterial({ map: grassTex, color: 0xfaf6ef }));
  const cliffTopMat = cliffTopMatRef;

  // 1. Expanded 5x5 Acre Grassy Village Ground (78x64 bounded by N/W/E cliffs & S beach)
  // [지형] 강 자리를 뚫은 땅 (강은 RIVER_Y 높이로 낮게 흐름)
  const groundGeo = buildCarvedPlane(-39, 39, -39.5, 24.5, 0, 0.25, townHoleAt, (x, z) => [(x + 39) / 78, (24.5 - z) / 64]);
  grassMatRef = applyCurveShader(new THREE.MeshLambertMaterial({ map: grassTex }));
  const ground = new THREE.Mesh(groundGeo, grassMatRef);
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. Surrounding Deep Ocean (NDS RGB555 animated pixel-art water)
  waterMat = paintedWater(false);
  // 바다는 해안 쪽에만 깐다 (마을 밑에 깔려 있으면 파낸 강바닥 위로 비쳐 보임)
  const oceanGeo = new THREE.PlaneGeometry(260, 110, 44, 74);
  oceanGeo.rotateX(-Math.PI / 2);
  oceanMesh = new THREE.Mesh(oceanGeo, paintedWater(true));
  oceanMesh.position.set(0, -0.286, 81);
  scene.add(oceanMesh);

  // 3. Southern Sandy Beach & Ledge
  sandTex.repeat.set(1, 1);
  const beachGeo = buildCarvedPlane(-41, 41, 23.4, 33.4, 0, 1.0, riverHoleAt, (x, z) => [(x + 41) / 82 * 14, (33.4 - z) / 10 * 3]);
  const beach = new THREE.Mesh(beachGeo, applyCurveShader(new THREE.MeshLambertMaterial({ map: sandTex })));
  const bp=beachGeo.attributes.position;
  for(let i=0;i<bp.count;i++) bp.setY(i,beachYAt(bp.getZ(i)));
  beachGeo.computeVertexNormals();
  beach.receiveShadow = true;
  scene.add(beach);
  buildRiverMouth(sandTex);

  // 4. Wooden Beach Pier & Beach Umbrella Lounge
  buildPier(PIER.x, PIER.zStart, PIER.zEnd);
  // 파라솔·타월은 가구로 바뀜 (systems/beach-deco.js)

  // 5. ENCLOSED CLIFF BOUNDARIES (North, West, East)
  // [맵 다듬기] 절벽 본체·바위 돌출부·잔디 윗면을 각각 한 덩어리로 합쳐 3개 메시로 그린다.
  // 텍스처는 월드 좌표 UV라 크기가 달라도 늘어나지 않는다.
  cliffTex.repeat.set(1, 1);
  const cliffBodies = [], cliffTops = [];
  const _m = new THREE.Matrix4();
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  function addCliffBlock(x, z, w, h, d, withTop) {
    // ⚠ 곡면 지평선 셰이더는 꼭짓점마다 z거리로 높이를 내리므로, z 방향으로 1.5유닛 이하로 쪼개야
    //    긴 절벽 가운데가 땅속으로 꺼지지(투명해 보이지) 않는다.
    const zs = Math.max(1, Math.ceil(d / 1.5));
    cliffBodies.push({ geo: new THREE.BoxGeometry(w, h, d, 1, 1, zs), matrix: _m.clone().makeTranslation(x, h / 2 - 0.5, z) });
    if (withTop) {
      cliffTops.push({ geo: new THREE.BoxGeometry(w + 0.4, 0.55, d + 0.4, 1, 1, zs), matrix: _m.clone().makeTranslation(x, h - 0.28, z) });
    }
  }
  // 절벽 안쪽 면을 따라 높이·깊이가 다른 바위 덩어리를 붙여 평평한 벽 느낌을 없앤다
  function addCliffBumps(axis, fixed, from, to, dir, h) {
    let t = from + 0.6;
    while (t < to - 0.6) {
      const len = 1.6 + rnd() * 2.6;
      const depth = 0.22 + rnd() * 0.32;
      if (axis === 'z' && Math.abs(fixed) > 37 && t > -37 && t < -20.5 && fixed < 0) { t += len; continue; } // 북서 언덕에 묻히는 부분 생략
      const bh = h * (0.45 + rnd() * 0.5);
      const c = Math.min(to - 0.4, t + len / 2);
      const off = fixed + dir * depth / 2;
      if (axis === 'x' && Math.abs(c - riverCenterX(-37.5)) < len / 2 + 2.9) { t += len; continue; } // 폭포 앞은 비움
      if (axis === 'x') cliffBodies.push({ geo: new THREE.BoxGeometry(len, bh, depth), matrix: _m.clone().makeTranslation(c, bh / 2 - 0.5, off) });
      else cliffBodies.push({ geo: new THREE.BoxGeometry(depth, bh, len, 1, 1, Math.ceil(len / 1.5)), matrix: _m.clone().makeTranslation(off, bh / 2 - 0.5, c) });
      t += len * (0.75 + rnd() * 0.35);
    }
  }
  addCliffBlock(-25.5, -42, 42, 5.2, 12, true);
  addCliffBlock(25.5, -42, 42, 5.2, 12, true);
  addCliffBlock(-45, -7, 14, 5.0, 68, true);
  addCliffBlock(-42.5, 27.5, 9, 2.8, 7, true);
  addCliffBlock(-41, 31.5, 5.5, 1.4, 4, false);
  addCliffBlock(45, -7, 14, 5.0, 68, true);
  addCliffBlock(42.5, 27.5, 9, 2.8, 7, true);
  addCliffBlock(41, 31.5, 5.5, 1.4, 4, false);
  // 마을 입구 뒤편: 문 너머가 허공(하늘)으로 뚫려 보이던 문제 → 짧은 협곡 길과 막다른 절벽으로 채움
  addCliffBlock(0, -51.5, 9.4, 6.2, 5, true);
  // 예전 바위 덩어리(addCliffBumps) 대신 흙빛 층 절벽 껍데기를 씌움 (world/cliffs.js)
  void addCliffBumps;
  buildTerraces(addCliffBlock, cliffBodies, rnd, _m);
  cliffWallMat.color.setHex(0xc9a47c); // 껍데기가 없는 옆·뒷면도 흙빛으로
  const cliffBodyMesh = new THREE.Mesh(mergeWorldGeos(cliffBodies, 0.25), cliffWallMat);
  cliffBodyMesh.castShadow = true; cliffBodyMesh.receiveShadow = true;
  scene.add(cliffBodyMesh);
  const grassUv = 1 / 78; // 잔디 텍스처 자체가 16회 반복되므로, 바닥 평면(78유닛=UV 1)과 같은 밀도
  const cliffTopMesh = new THREE.Mesh(mergeWorldGeos(cliffTops, grassUv), cliffTopMat);
  cliffTopMesh.receiveShadow = true;
  scene.add(cliffTopMesh);
  buildCliffSkins(); // 마을 쪽 절벽·언덕 면: 층진 흙 절벽 + 둥근 잔디 턱

  // 절벽 발치에 은은한 그림자 띠 → 벽이 땅에 붙어 보이게
  const footTex = createCliffFootShadowTexture();
  const footMat = applyCurveShader(new THREE.MeshBasicMaterial({ map: footTex, transparent: true, depthWrite: false }));
  const footGeos = [];
  const footStrip = (cx, cz, len, rotY) => {
    const g = new THREE.PlaneGeometry(len, 1.6, Math.ceil(len / 1.5), 1);
    g.rotateX(-Math.PI / 2);
    g.translate(0, 0, 0.8);
    g.rotateY(rotY);
    g.translate(cx, 0.014, cz);
    footGeos.push(g);
  };
  footStrip(-21.2, -36.1, 33.6, 0);
  footStrip(21.2, -36.1, 33.6, 0);
  footStrip(-37.9, -6, 59, Math.PI / 2);
  footStrip(37.9, -6, 59, -Math.PI / 2);
  {
    const pos = [], uv = [], idx = [];
    footGeos.forEach((g) => {
      const base = pos.length / 3;
      for (let i = 0; i < g.attributes.position.count; i++) {
        pos.push(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i));
        uv.push(g.attributes.uv.getX(i), g.attributes.uv.getY(i));
      }
      g.index.array.forEach((v) => idx.push(base + v));
      g.dispose();
    });
    const fg = new THREE.BufferGeometry();
    fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    fg.setIndex(idx);
    fg.computeBoundingSphere();
    const foot = new THREE.Mesh(fg, footMat);
    foot.renderOrder = 1;
    scene.add(foot);
  }

  // 입구 뒤 협곡 바닥 + 이어지는 흙길
  {
    const gGeo = new THREE.PlaneGeometry(9.2, 14, 4, 6);
    gGeo.rotateX(-Math.PI / 2);
    { const uv = gGeo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 9.2 / 78, uv.getY(i) * 14 / 64); }
    const gMesh = new THREE.Mesh(gGeo, grassMatRef || applyCurveShader(new THREE.MeshLambertMaterial({ map: grassTex })));
    gMesh.position.set(0, -0.002, -45.5);
    gMesh.receiveShadow = true;
    scene.add(gMesh);
  }

  [-42, -46, -43, -45, -42, -46, -43].forEach((cx, i) => buildElevatedTree(cx, -29 + i * 8, 4.7, i % 2 === 0 ? 'cedar' : 'broad'));
  [42, 46, 43, 45, 42, 46, 43].forEach((cx, i) => buildElevatedTree(cx, -29 + i * 8, 4.7, i % 2 === 0 ? 'broad' : 'cedar'));
  [-30, -22, -16, 13, 21, 29].forEach((cx) => buildElevatedTree(cx, -41, 4.9, 'cedar'));
  [-3, 2.6].forEach((cx, i) => buildElevatedTree(cx, -52.5 + i * 1.2, 5.9, 'cedar'));
  buildTree(-2.6, -46.5, 'broad');
  buildTree(3.0, -44.2, 'cedar');

  // 6. Winding River + Smooth Continuous Riverbank Ribbon
  // [맵 다듬기] 강 하구가 해변 위에 떠 있던 문제 수정: 해변 경사를 따라 내려가 바다로 이어짐
  const riverSegs = 84;
  const rPos = [], rIdx = [];
  const bPos = [], bIdx = [];
  const RIVER_Z0 = -37.5, RIVER_Z1 = 30.2;
  for (let i = 0; i <= riverSegs; i++) {
    const z = RIVER_Z0 + ((RIVER_Z1 - RIVER_Z0) * i) / riverSegs;
    const cx = riverCenterX(z);
    const hw = riverHalfWidth(z);
    const wy = riverSurfaceY(z);
    rPos.push(cx - hw, wy, z, cx + hw, wy, z);
    // 흙벽: 땅 높이에서 강바닥까지. 해변 구간은 모래 경사 둑(buildRiverMouth) 밑에 숨도록 모래 높이에 맞춤
    const topY = z > 24.5 ? beachYAt(z) : 0.0;
    bPos.push(cx - hw, topY, z, cx - hw, RIVER_BED_Y, z, cx + hw, topY, z, cx + hw, RIVER_BED_Y, z);
    if (i < riverSegs) {
      const a = i * 2;
      rIdx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      const b = i * 4;
      bIdx.push(b, b + 1, b + 4, b + 4, b + 1, b + 5);         // 왼쪽 벽
      bIdx.push(b + 2, b + 6, b + 3, b + 3, b + 6, b + 7);     // 오른쪽 벽
    }
  }
  const bankMat = makeMat(0xcbb382); // 연못 테두리용
  // 강 흙벽 (절벽 텍스처, 월드 좌표 UV)
  {
    const bUv = [];
    for (let k = 0; k < bPos.length; k += 3) bUv.push(bPos[k + 2] * 0.26, 1.0 + bPos[k + 1] / .86);
    const bankGeo = new THREE.BufferGeometry();
    bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    bankGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
    bankGeo.setIndex(bIdx);
    const g2 = bankGeo.toNonIndexed(); bankGeo.dispose();
    g2.computeVertexNormals();
    const riverWallMat = forestSurface('bluff',0xd8c4a8,'river-turf',0xfff1dd);riverWallMat.side=THREE.DoubleSide;
    const walls = new THREE.Mesh(g2, riverWallMat);
    walls.receiveShadow = true;
    // 예전 흙벽은 world/water-edge.js의 층진 물가 벽으로 바뀜
    void walls;
    // 물가 흙 띠: 벽 위쪽 가장자리를 따라 얇은 흙색 테두리
    const lipPos = [];
    for (let i = 0; i < riverSegs; i++) {
      const za = RIVER_Z0 + ((RIVER_Z1 - RIVER_Z0) * i) / riverSegs, zb = RIVER_Z0 + ((RIVER_Z1 - RIVER_Z0) * (i + 1)) / riverSegs;
      if (za > 24.3) break;
      const ca = riverCenterX(za), ha = riverHalfWidth(za), cb = riverCenterX(zb), hb = riverHalfWidth(zb);
      [[-1, 0.28], [1, 0.28]].forEach(([sd, w]) => {
        const a0 = ca + sd * ha, a1 = ca + sd * (ha + w), b0 = cb + sd * hb, b1 = cb + sd * (hb + w);
        lipPos.push(a0, 0.012, za, b0, 0.012, zb, b1, 0.012, zb, a0, 0.012, za, b1, 0.012, zb, a1, 0.012, za);
      });
    }
    const lipGeo = new THREE.BufferGeometry();
    lipGeo.setAttribute('position', new THREE.Float32BufferAttribute(lipPos, 3));
    lipGeo.computeVertexNormals();
    worldPlanarUV(lipGeo);
    const trim=forestSurface('powder',0xd7def3,'meadow',0x9acb65);trim.side=THREE.DoubleSide;
    const lip = new THREE.Mesh(lipGeo, trim);
    lip.receiveShadow = true;
    void lip;
  }

  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  riverGeo.setIndex(rIdx);
  riverGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(riverGeo, waterMat));
  buildRiverEdges(); // 층진 흙벽 · 잔디 술 · 물거품 (world/water-edge.js)

  // Waterfall at north river mouth + frothy splash rocks
  // [맵 다듬기] 폭포: 흐르는 텍스처 + 절벽 위 물길 + 바닥 물보라
  const wfX = riverCenterX(-37.5);
  waterfallTex = createWaterfallTexture();
  waterfallTex.repeat.set(1.5, 1.6);
  const wfMat = applyCurveShader(new THREE.MeshLambertMaterial({ map: waterfallTex, transparent: true, opacity: 0.93, emissive: 0x2a5a70 }));
  waterfallMesh = new THREE.Mesh(new THREE.BoxGeometry(4.6, 5.4, 0.9), wfMat);
  waterfallMesh.position.set(wfX, 2.2, -36.35);
  scene.add(waterfallMesh);
  const lip = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.7, 10, 1, false, 0, Math.PI), wfMat);
  lip.rotation.z = Math.PI / 2;
  lip.rotation.x = -Math.PI / 2;
  lip.position.set(wfX, 4.92, -36.4);
  scene.add(lip);
  const topStream = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 11.6, 1, 8), waterMat);
  topStream.rotation.x = -Math.PI / 2;
  topStream.position.set(wfX, 5.215, -42.4);
  scene.add(topStream);
  const foamMat = makeMat(0xf2fbff, { transparent: true, opacity: 0.9 });
  waterfallFoam = new THREE.Group();
  for (let i = -3; i <= 3; i++) {
    const r = 0.36 + ((i + 3) % 3) * 0.1;
    const foamBall = new THREE.Mesh(new THREE.SphereGeometry(r, 7, 5), foamMat);
    foamBall.scale.y = 0.55;
    foamBall.position.set(i * 0.7, 0.1, (i % 2) * 0.22);
    waterfallFoam.add(foamBall);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.16, 5, 18), makeMat(0xffffff, { transparent: true, opacity: 0.55 }));
  ring.rotation.x = Math.PI / 2;
  ring.scale.set(1.15, 0.55, 1);
  ring.position.set(0, 0.06, 0.7);
  waterfallFoam.add(ring);
  waterfallFoam.position.set(wfX, RIVER_Y + 0.02, -35.6);
  scene.add(waterfallFoam);
  [[-14.2, -26], [-6.8, -18], [-12.2, -1], [-1.5, 7.2], [11.6, 20]].forEach(([rx, rz]) => buildReeds(rx, rz));

  buildSpringPetals();

  // 7. Town Gate
  buildTownGate(0, -36.2);

  // 8. Holding Pond + Lily Pads, Stepping Stones & Reeds
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 24), waterMat);
  pond.scale.set(POND.rx, 1, POND.rz);
  pond.position.set(POND.x, POND_Y, POND.z);
  scene.add(pond);
  buildPondEdge(); // 땅을 파낸 연못 가장자리 (world/water-edge.js)
  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 26), bankMat);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.scale.set(POND.rx + 0.12, POND.rz + 0.12, 1);
  pondRim.position.set(POND.x, 0.04, POND.z);
  void pondRim; // 둥근 테두리 대신 물가 벽
  buildRock(POND.x - 4.3, POND.z - 2.0, 0.72);
  buildRock(POND.x + 4.3, POND.z + 1.8, 0.58);
  buildReeds(POND.x - 3.8, POND.z + 2.2);
  buildReeds(POND.x + 3.9, POND.z - 2.1);
  buildLilyPad(POND.x - 1.4, POND.z + 0.8, 0.55);
  buildLilyPad(POND.x + 1.6, POND.z - 0.9, 0.48);

  // 9. Arched Wooden Bridges with Stone Abutments & Lantern Posts
  BRIDGES.forEach((b) => buildBridge(b.x, b.z, b.halfW * 2, b.halfL * 2));

  // 10. Central Cobblestone Plaza (x = 3, z = -6; ZERO overlap with river or bridge!)
  const px = LANDMARKS.plaza.x, pz = LANDMARKS.plaza.z;
  const plazaW = 12.6, plazaD = 11.4;
  const plazaGeo = new THREE.PlaneGeometry(plazaW, plazaD, 8, 8);
  plazaGeo.rotateX(-Math.PI / 2);
  const plaza = new THREE.Mesh(plazaGeo, applyCurveShader(new THREE.MeshLambertMaterial({ map: createCobbleTexture() })));
  plaza.position.set(px, 0.028, pz);
  plaza.receiveShadow = true;
  scene.add(plaza);

  // Crisp Stone Curb Border around Plaza
  const curbMat = makeMat(0xc8beaa);
  const curbN = new THREE.Mesh(new THREE.BoxGeometry(plazaW + 0.4, 0.12, 0.32), curbMat);
  curbN.position.set(px, 0.06, pz - plazaD / 2);
  const curbS = new THREE.Mesh(new THREE.BoxGeometry(plazaW + 0.4, 0.12, 0.32), curbMat);
  curbS.position.set(px, 0.06, pz + plazaD / 2);
  const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, plazaD), curbMat);
  curbW.position.set(px - plazaW / 2, 0.06, pz);
  const curbE = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, plazaD), curbMat);
  curbE.position.set(px + plazaW / 2, 0.06, pz);
  scene.add(curbN, curbS, curbW, curbE);

  // 4 Corner Plaza Park Lamps
  [[-5.6, -5.0], [5.6, -5.0], [-5.6, 5.0], [5.6, 5.0]].forEach(([ox, oz]) => {
    buildPlazaLamp(px + ox, pz + oz);
  });

  buildFountain(px, pz);
  circleColliders.push({ x: px, z: pz, r: 2.05 }); // 둥근 수반

  buildBulletinBoard(px + 4.4, pz - 4.3);
  buildPlazaExtras();
  boxColliders.push({ x: px + 4.4, z: pz - 4.3, hw: 0.95, hd: 0.45 });

  // Cleanly Connected Dirt Paths (Never crossing open water!)
  const pathMat = dirtPathMat();
  function addPath(x, z, w, l) {
    PATH_RECTS.push({ x, z, hw: w / 2, hd: l / 2 });
    const g = new THREE.PlaneGeometry(w, l, Math.max(2, Math.round(w / 2)), Math.max(2, Math.round(l / 2)));
    g.rotateX(-Math.PI / 2);
    g.translate(x, 0.019, z);
    worldPlanarUV(g);
    DIRT_GEOS.push(g);
  }
  addPath(0.8, -24.5, 3.2, 21.5);    // Town Gate -> Plaza North
  addPath(12.8, -13.5, 18.0, 2.6);   // Plaza NE -> Museum approach
  addPath(22.5, -15.5, 2.8, 4.5);    // Path up to Museum door
  addPath(-19.5, -8.0, 12.5, 2.5);   // 1P House -> West Bridge
  addPath(-4.8, -8.0, 3.2, 2.5);     // West Bridge East End -> Plaza West
  addPath(-24.2, 3.5, 2.6, 21.5);    // 1P House South -> Shop
  addPath(-14.5, 16.5, 20.0, 2.5);   // Shop -> Beach Ramp & South Bridge approach
  addPath(0.2, 13.0, 9.5, 2.5);      // West approach -> South Bridge
  addPath(18.5, 13.0, 13.0, 2.5);    // South Bridge East -> 2P House approach
  addPath(25.5, 10.5, 2.6, 5.5);     // Path up to 2P House door
  addPath(-5, 22.2, 3.2, 6.2);       // Beach Ramp to Pier
  addPath(0.6, -42.5, 3.0, 13.0);    // [맵 다듬기] 입구 너머 협곡으로 이어지는 길
  addPath(-19.3, -12.7, 2.4, 9.4);   // [숲길] 동쪽 비탈길 아래 → 1P 집 앞 길
  addPath(-34.8, -13.2, 2.6, 8.4);   // [숲길] 서쪽 비탈길 아래 → 남쪽
  addPath(-30.75, -8.0, 10.1, 2.5);  // [숲길] 서쪽 길 → 1P 집 앞 길

  // Stepping stone accents along main paths
  const stepMat = makeMat(0xe5dbc5);
  [[0.6, -14.5], [0.6, -21.5], [-19.5, -2.5], [-19.5, 2.5], [-19.5, 7.0], [-4, 17.5], [15.5, 12.0]].forEach(([sx, sz]) => {
    const st = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.05, 7), stepMat);
    st.position.set(sx, 0.025, sz);
    scene.add(st);
  });

  // 11. Upgraded Detailed Buildings (1P House, 2P House, Shop) — ZERO NPC Villagers
  houseExteriorRefs['1P'] = buildHouse(LANDMARKS.house1P.x, LANDMARKS.house1P.z, ROOF_STYLES[0].color, 0xfff3dc);
  boxColliders.push({ x: LANDMARKS.house1P.x, z: LANDMARKS.house1P.z, hw: 3.2, hd: 2.8 });

  houseExteriorRefs['2P'] = buildHouse(LANDMARKS.house2P.x, LANDMARKS.house2P.z, ROOF_STYLES[1].color, 0xf2f7ff);
  boxColliders.push({ x: LANDMARKS.house2P.x, z: LANDMARKS.house2P.z, hw: 3.2, hd: 2.8 });

  buildShop(LANDMARKS.shop.x, LANDMARKS.shop.z);
  boxColliders.push({ x: LANDMARKS.shop.x, z: LANDMARKS.shop.z, hw: 3.6, hd: 2.9 });

  buildMuseum(LANDMARKS.museum.x, LANDMARKS.museum.z);
  boxColliders.push({ x: LANDMARKS.museum.x, z: LANDMARKS.museum.z, hw: 4.6, hd: 3.5 });

  // 12. Starter Farm Plot (sunny yard south of 1P House)
  buildSignpost(-20.2, -3.8, 0x8d5b32);
  [[-20, -2], [-18, -2], [-16, -2], [-20, 0], [-18, 0], [-16, 0]].forEach(([wx, wz], idx) => {
    const gx = Math.round(wx / TILE_SIZE);
    const gz = Math.round(wz / TILE_SIZE);
    const plot = createOrUpdatePlot(gx, gz, idx < 3 ? 'turnip' : null, idx < 3 ? 1 : 0, idx < 2);
    if (plot) state.plots.set(`${gx},${gz}`, plot);
  });

  // 13. Starter Dropped Furniture Leaf Items on the Ground
  spawnDroppedItem('furniture', 'bench', -15.0, -4.6);
  spawnDroppedItem('furniture', 'flowerpot', 6.5, -2.5);

  // 14. Rich Nature (Trees, Bushes, Flowers, Rocks, Grass Tufts, Butterflies, Clouds, Shells)
  populateNature();
  buildBeachExtras();
  buildFixedSeats();
  buildForestZone(); // 관문 너머 숲길 (world/forest.js)
  spawnFishShadows();
  // Cloud banks are painted into the panoramic sky.

  flushDirtPaths(); // 마을 길 + 숲길을 한 메시로
  treeFieldInit(); treeFieldFlush(); // 마을 나무 (world/trees.js)

  // 15. Placement Preview Cursor
  // 동물의숲식 타일 커서: 꽉 찬 초록 상자 대신, 모서리가 둥근 하얀 테두리 + 아주 옅은 속
  const curTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    const rr = (p, r) => { x.beginPath(); x.moveTo(p + r, p); x.arcTo(64 - p, p, 64 - p, 64 - p, r); x.arcTo(64 - p, 64 - p, p, 64 - p, r); x.arcTo(p, 64 - p, p, p, r); x.arcTo(p, p, 64 - p, p, r); x.closePath(); };
    rr(4, 12); x.fillStyle = 'rgba(255,255,255,0.16)'; x.fill();
    x.lineWidth = 5; x.strokeStyle = 'rgba(255,255,255,0.95)'; x.stroke();
    const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.minFilter = THREE.LinearFilter;
    return t;
  })();
  const curGeo = new THREE.PlaneGeometry(1.6, 1.6); curGeo.rotateX(-Math.PI / 2);
  const curMat = (col) => applyCurveShader(new THREE.MeshBasicMaterial({ map: curTex, color: col, transparent: true, opacity: 0.85, depthWrite: false }));
  previewMesh = new THREE.Mesh(curGeo, curMat(0xfff6dc));
  previewMesh.visible = false;
  scene.add(previewMesh);
  previewMesh2 = new THREE.Mesh(curGeo, curMat(0x9feaf5));
  previewMesh2.visible = false;
  scene.add(previewMesh2);
}
