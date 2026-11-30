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
    const ha = holeAt(za), hb = holeAt(zb);
    if (ha && hb) {
      quad(x0, ha[0], za, x0, hb[0], zb);
      quad(ha[1], x1, za, hb[1], x1, zb);
    } else {
      quad(x0, x1, za, x0, x1, zb);
    }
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

function buildWorld() {
  const grassTex = createACWWGrassTexture(state.seasonIdx, state.grassPatternIdx);
  const cliffTex = createCliffTexture();
  const sandTex = createDSSandTexture();
  const cliffWallMat = applyCurveShader(new THREE.MeshLambertMaterial({ map: cliffTex }));
  cliffTopMatRef = applyCurveShader(new THREE.MeshLambertMaterial({ map: grassTex, color: 0xeafae2 }));
  const cliffTopMat = cliffTopMatRef;

  // 1. Expanded 5x5 Acre Grassy Village Ground (78x64 bounded by N/W/E cliffs & S beach)
  // [지형] 강 자리를 뚫은 땅 (강은 RIVER_Y 높이로 낮게 흐름)
  const groundGeo = buildCarvedPlane(-39, 39, -39.5, 24.5, 0, 1.0, riverHoleAt, (x, z) => [(x + 39) / 78, (24.5 - z) / 64]);
  grassMatRef = applyCurveShader(new THREE.MeshLambertMaterial({ map: grassTex }));
  const ground = new THREE.Mesh(groundGeo, grassMatRef);
  ground.receiveShadow = true;
  scene.add(ground);

  // 2. 바다: 셰이더 물결(render/water-sky.js). 강·연못도 같은 셰이더를 모드만 바꿔 쓴다
  waterMat = makeWaterMaterial(1);
  // 바다는 해안 쪽에만 깐다 (마을 밑에 깔려 있으면 파낸 강바닥 위로 비쳐 보임)
  const oceanGeo = new THREE.PlaneGeometry(260, 110, 52, 110);
  oceanGeo.rotateX(-Math.PI / 2);
  oceanMesh = new THREE.Mesh(oceanGeo, makeWaterMaterial(0));
  oceanMesh.position.set(0, OCEAN_Y, 81);
  oceanMesh.renderOrder = -1;
  scene.add(oceanMesh);

  // 3. Southern Sandy Beach & Ledge
  // 모래는 SAND_SLOPE_Z0부터 바다 쪽으로 기울어 물속으로 들어간다. UV는 월드 좌표(5유닛 = 텍스처 1장)
  sandTex.repeat.set(1, 1);
  const beachGeo = buildCarvedPlane(-41, 41, 23.4, 33.4, 0, 0.5, riverHoleAt, (x, z) => [x / 5, -z / 5]);
  {
    const bp = beachGeo.attributes.position;
    for (let i = 0; i < bp.count; i++) bp.setY(i, sandYAt(bp.getZ(i)) - SAND_Y);
    beachGeo.computeBoundingSphere();
  }
  const beach = new THREE.Mesh(beachGeo, applyCurveShader(new THREE.MeshLambertMaterial({ map: sandTex })));
  beach.position.set(0, SAND_Y, 0);
  beach.receiveShadow = true;
  scene.add(beach);

  // 해변 턱: 강 하구 부분은 비워 둔다
  {
    // 턱이 걸치는 z 구간(23.6~25.4) 전체에서 강 가장자리에 빈틈 없이 닿도록 끝점을 잡는다
    let leftEnd = -Infinity, rightStart = Infinity;
    for (let z = 23.6; z <= 25.4; z += 0.2) {
      leftEnd = Math.max(leftEnd, riverCenterX(z) - riverHalfWidth(z));
      rightStart = Math.min(rightStart, riverCenterX(z) + riverHalfWidth(z));
    }
    const ledgeMat = makeMat(0xd2b07a);
    [[-39, leftEnd], [rightStart, 39]].forEach(([a, b]) => {
      const ledge = new THREE.Mesh(new THREE.BoxGeometry(b - a, 0.45, 1.8, Math.max(2, Math.round((b - a) / 3)), 1, 1), ledgeMat);
      ledge.position.set((a + b) / 2, -0.18, 24.5);
      ledge.receiveShadow = true;
      scene.add(ledge);
    });
  }

  // 물가: 모래 위로 밀려왔다 빠지는 물 + 거품 + 젖은 모래 (모래 경사를 따라 살짝 띄움)
  {
    const sg = buildCarvedPlane(-41, 41, 27.6, 30.6, 0, 0.2, riverHoleAt, () => [0, 0]);
    const sp = sg.attributes.position;
    for (let i = 0; i < sp.count; i++) sp.setY(i, Math.max(sandYAt(sp.getZ(i)) + 0.015, OCEAN_Y + 0.006));
    sg.computeBoundingSphere();
    foamMesh = new THREE.Mesh(sg, makeWaterMaterial(3));
    foamMesh.renderOrder = 2;
    scene.add(foamMesh);
  }

  // 4. Wooden Beach Pier & Beach Umbrella Lounge
  buildPier(PIER.x, PIER.zStart, PIER.zEnd);
  buildBeachUmbrella(17, 27.2);
  buildBeachUmbrella(-17, 27.2);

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
  addCliffBumps('x', -36, -38, -5.2, 1, 5.2);
  addCliffBumps('x', -36, 5.2, 38, 1, 5.2);
  addCliffBumps('z', -38, -35.5, 23.5, 1, 5.0);
  addCliffBumps('z', 38, -35.5, 23.5, -1, 5.0);
  buildTerraces(addCliffBlock, cliffBodies, rnd, _m);
  const cliffBodyMesh = new THREE.Mesh(mergeWorldGeos(cliffBodies, 0.25), cliffWallMat);
  cliffBodyMesh.castShadow = true; cliffBodyMesh.receiveShadow = true;
  scene.add(cliffBodyMesh);
  const grassUv = 1 / 78; // 잔디 텍스처 자체가 16회 반복되므로, 바닥 평면(78유닛=UV 1)과 같은 밀도
  const cliffTopMesh = new THREE.Mesh(mergeWorldGeos(cliffTops, grassUv), cliffTopMat);
  cliffTopMesh.receiveShadow = true;
  scene.add(cliffTopMesh);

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
    rPos.push(cx - hw, RIVER_Y, z, cx + hw, RIVER_Y, z);
    // 흙벽: 땅 높이(해변 구간은 -0.31)에서 강바닥까지
    const topY = z > 24.5 ? Math.max(sandYAt(z), RIVER_Y) : 0.0;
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
    for (let k = 0; k < bPos.length; k += 3) bUv.push(bPos[k + 2] * 0.25, bPos[k + 1] * 0.25 + 0.5);
    const bankGeo = new THREE.BufferGeometry();
    bankGeo.setAttribute('position', new THREE.Float32BufferAttribute(bPos, 3));
    bankGeo.setAttribute('uv', new THREE.Float32BufferAttribute(bUv, 2));
    bankGeo.setIndex(bIdx);
    const g2 = bankGeo.toNonIndexed(); bankGeo.dispose();
    g2.computeVertexNormals();
    const riverWallMat = applyCurveShader(new THREE.MeshLambertMaterial({ map: cliffTex, color: 0xd8c4a8, side: THREE.DoubleSide }));
    const walls = new THREE.Mesh(g2, riverWallMat);
    walls.receiveShadow = true;
    scene.add(walls);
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
    const lip = new THREE.Mesh(lipGeo, makeMat(0x9c7a4f, { side: THREE.DoubleSide }));
    lip.receiveShadow = true;
    scene.add(lip);
  }

  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rPos, 3));
  riverGeo.setIndex(rIdx);
  riverGeo.computeVertexNormals();
  scene.add(new THREE.Mesh(riverGeo, waterMat));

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

  // 7. Town Gate
  buildTownGate(0, -36.2);

  // 8. Holding Pond + Lily Pads, Stepping Stones & Reeds
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 24), makeWaterMaterial(2));
  pond.scale.set(POND.rx, 1, POND.rz);
  pond.position.set(POND.x, 0.024, POND.z);
  scene.add(pond);
  const pondRim = new THREE.Mesh(new THREE.TorusGeometry(1, 0.12, 6, 26), bankMat);
  pondRim.rotation.x = Math.PI / 2;
  pondRim.scale.set(POND.rx + 0.12, POND.rz + 0.12, 1);
  pondRim.position.set(POND.x, 0.04, POND.z);
  scene.add(pondRim);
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
  boxColliders.push({ x: px, z: pz, hw: 1.75, hd: 1.75 });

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

  // 11. Upgraded Detailed Buildings (1P House, 2P House, Nook-style Shop) — ZERO NPC Villagers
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
  spawnFishShadows();
  spawnSkyClouds();

  flushDirtPaths(); // 마을 길 + 숲길을 한 메시로

  // 15. Placement Preview Cursor
  previewMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 0.2, 1.7),
    new THREE.MeshBasicMaterial({ color: 0x4fa85b, transparent: true, opacity: 0.45 })
  );
  previewMesh.visible = false;
  scene.add(previewMesh);
  previewMesh2 = new THREE.Mesh(previewMesh.geometry, new THREE.MeshBasicMaterial({ color: 0x3bc9db, transparent: true, opacity: 0.45 }));
  previewMesh2.visible = false;
  scene.add(previewMesh2);
}
