// ============================================================================
// 8. FARMING & FURNITURE 3D BUILDERS
// ============================================================================
// 밭 없애기 (괭이로 되돌리기)
function removePlot(gx, gz) {
  const key = `${gx},${gz}`;
  const pl = state.plots.get(key);
  if (!pl) return;
  if (pl.group) { scene.remove(pl.group); disposeGeometries(pl.group); }
  state.plots.delete(key);
}
function createOrUpdatePlot(gx, gz, cropId, stage, watered, ex) {
  const key = `${gx},${gz}`;
  let plot = state.plots.get(key);
  if (!plot) {
    const group = new THREE.Group();
    group.position.set(gx * TILE_SIZE, groundHeightAt(gx * TILE_SIZE, gz * TILE_SIZE) + 0.03, gz * TILE_SIZE);
    scene.add(group);
    plot = { gx, gz, cropId: null, stage: 0, watered: false, group, fert: null, dead: false, care: [] };
    state.plots.set(key, plot);
  }
  if (cropId !== undefined) plot.cropId = cropId;
  if (stage !== undefined) plot.stage = stage;
  if (watered !== undefined) plot.watered = watered;
  if (cropId === null) { plot.dead = false; plot.fert = null; plot.care = []; } // 밭이 비면 비료·돌본 사람 기록도 비움
  if (ex) Object.assign(plot, ex);

  while (plot.group.children.length) {
    const c = plot.group.children[0];
    plot.group.remove(c);
    disposeGeometries(c);
  }


  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 1.75), surface('furrows',plot.watered?0x806c5e:0xc3a388));
  soil.receiveShadow = true;
  plot.group.add(soil);

  if (plot.fert && FERTILIZERS[plot.fert]) {
    // 비료 뿌린 밭: 흙 위에 작은 알갱이
    const fc = plot.fert === 'fert_quality' ? 0xf2c94c : plot.fert === 'fert_speed' ? 0x9be0d8 : 0x7a5638;
    [[-0.5, -0.45], [0.55, -0.3], [-0.3, 0.55], [0.45, 0.5]].forEach(([x, z]) => {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.12), makeMat(fc));
      d.position.set(x, 0.08, z); plot.group.add(d);
    });
  }
  if (plot.cropId && CROPS[plot.cropId]) buildCropVisual(plot);
  return plot;
}

function buildFurnitureMesh(type) {
  if (FURNITURE_CATALOG[type] && FURNITURE_CATALOG[type].proc) return buildMachineMesh(type);
  { const dm = typeof deskBuildMesh === 'function' ? deskBuildMesh(type) : null; if (dm) return dm; }
  { const dm = typeof duoFurnMesh === 'function' ? duoFurnMesh(type) : null; if (dm) return dm; } // 2인용 가구 (systems/duo-furniture.js)
  { const fc = typeof focusCalBuildMesh === 'function' ? focusCalBuildMesh(type) : null; if (fc) return fc; } // 집중 달력 (systems/focus-log.js)
  { const pm = typeof patSignBuildMesh === 'function' ? patSignBuildMesh(type) : null; if (pm) return pm; } // 도안 간판 (systems/patterns.js)
  { const fm = typeof fenceBuildMesh === 'function' ? fenceBuildMesh(type) : null; if (fm) return fm; } // 이어지는 울타리 (world/paths.js)
  { const cm = typeof cookBuildMesh === 'function' ? cookBuildMesh(type) : null; if (cm) return cm; } // 원목 식탁 (systems/cooking.js)
  { const bm = typeof beachBuildMesh === 'function' ? beachBuildMesh(type) : null; if (bm) return bm; } // 모래성·조수 웅덩이·파라솔 (systems/beach-deco.js)
  { const wm = typeof waBuildMesh === 'function' ? waBuildMesh(type) : null; if (wm) return wm; } // 벚꽃 밤·노천탕 소품 (systems/wa-deco.js)
  { const xm = typeof xmasBuildMesh === 'function' ? xmasBuildMesh(type) : null; if (xm) return xm; } // 크리스마스 소품 (systems/xmas-deco.js)
  { const sm = typeof streetBuildMesh === 'function' ? streetBuildMesh(type) : null; if (sm) return sm; } // 동네 골목 소품 (systems/street-deco.js)
  { const im = typeof interiorBuildMesh === 'function' ? interiorBuildMesh(type) : null; if (im) return im; } // 실내 인테리어 소품 (systems/interior-deco.js)
  { const cm = typeof cafeBuildMesh === 'function' ? cafeBuildMesh(type) : null; if (cm) return cm; } // 레트로 커피숍 세트 (systems/cafe-deco.js)
  { const hm = typeof homeBuildMesh === 'function' ? homeBuildMesh(type) : null; if (hm) return hm; } // 쇼와 가정집 세트 (systems/home-deco.js)
  { const bm = typeof bedBuildMesh === 'function' ? bedBuildMesh(type) : null; if (bm) return bm; } // 침대 (systems/beds.js)
  { const tm = typeof townBuildMesh === 'function' ? townBuildMesh(type) : null; if (tm) return tm; } // 마을 장식 가구 (systems/town-deco.js)
  { const lm = typeof libBuildMesh === 'function' ? libBuildMesh(type) : null; if (lm) return lm; } // 별밤 서재 세트 (systems/library-deco.js)
  { const am = typeof astroBuildMesh === 'function' ? astroBuildMesh(type) : null; if (am) return am; } // 별 관측소 세트 (systems/astro-deco.js)
  { const cm = typeof cabinBuildMesh === 'function' ? cabinBuildMesh(type) : null; if (cm) return cm; } // 숲속 원룸 세트 (systems/cabin-deco.js)
  { const qm = typeof aquaDecoBuildMesh === 'function' ? aquaDecoBuildMesh(type) : null; if (qm) return qm; } // 바닷속 아쿠아리움 세트 (systems/aqua-deco.js)
  { const ym = typeof yardBuildMesh === 'function' ? yardBuildMesh(type) : null; if (ym) return ym; } // 마당·해변·실내 소품 (systems/yard-deco.js) // 작업 책상 · 책상 소품 (systems/desk.js)
  const g = new THREE.Group();
  if (type === 'bench') {
    const wood = makeMat(0xb67b45);
    const iron = makeMat(0x3a3f47);
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.16, 0.72), wood);
    seat.position.y = 0.55; seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.55, 0.14), wood);
    back.position.set(0, 0.92, -0.32); back.castShadow = true;
    [-0.85, 0.85].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.55, 0.65), iron);
      leg.position.set(lx, 0.28, 0);
      g.add(leg);
    });
    g.add(seat, back);
  } else if (type === 'lamp') {
    const iron = makeMat(0x30363d);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.14, 2.7, 8), iron);
    post.position.y = 1.35; post.castShadow = true;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 8), makeMat(0xfff1a8));
    bulb.position.y = 2.8;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.3, 6), iron);
    cap.position.y = 3.12;
    const pt = new THREE.PointLight(0xffd275, state.timeIndex === 2 ? 1.15 : 0, 9);
    pt.position.y = 2.8; pt.visible = false; // 밤 조명은 정해진 개수의 공용 조명이 대신 비춤 (render/renderer.js) — 켜진 채 생기면 조명 수가 바뀌어 화면이 깜빡임
    state.nightLights.push(pt);
    g.add(post, bulb, cap, pt);
  } else if (type === 'table') {
    const wood = makeMat(0xc58a4f);
    const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.18, 1.3), wood);
    top.position.y = 0.88; top.castShadow = true;
    const leg1 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 1.1), wood);
    leg1.position.set(-0.75, 0.44, 0);
    const leg2 = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.88, 1.1), wood);
    leg2.position.set(0.75, 0.44, 0);
    g.add(top, leg1, leg2);
  } else if (type === 'flowerpot') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.32, 0.55, 9), makeMat(0xc96c4a));
    pot.position.y = 0.28; pot.castShadow = true;
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), makeMat(0x4ba852));
    bush.position.y = 0.72;
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.2, 7, 7), makeMat(0xff7eb3));
    bloom.position.set(0.15, 0.96, 0.1);
    g.add(pot, bush, bloom);
  } else if (type === 'fence') {
    const wood = makeMat(0xcfa068);
    [-0.7, 0, 0.7].forEach((px) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.0, 0.18), wood);
      p.position.set(px, 0.5, 0); p.castShadow = true;
      g.add(p);
    });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.16, 0.14), wood);
    rail.position.y = 0.7;
    g.add(rail);
  } else if (type === 'fountain') {
    const stone = makeMat(0xe6dfd0);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 0.42, 10), stone);
    base.position.y = 0.21; base.castShadow = true;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.08, 10), makeMat(0x52c4f0));
    water.position.y = 0.41;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 1.0, 8), stone);
    col.position.y = 0.85;
    const top = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), makeMat(0x9be5ff));
    top.position.y = 1.45;
    g.add(base, water, col, top);
  } else if (type === 'sofa') {
    const fab = makeMat(0xe57a67);
    const cush = makeMat(0xf49786);
    const wood = makeMat(0x7c502e);
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.45, 0.95), fab);
    base.position.y = 0.35; base.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.72, 0.24), fab);
    back.position.set(0, 0.85, -0.36); back.castShadow = true;
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.95), fab);
    armL.position.set(-1.0, 0.52, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.62, 0.95), fab);
    armR.position.set(1.0, 0.52, 0);
    const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.16), cush);
    p1.position.set(-0.55, 0.74, -0.15);
    const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.16), cush);
    p2.position.set(0.55, 0.74, -0.15);
    [[-0.9, -0.35], [0.9, -0.35], [-0.9, 0.35], [0.9, 0.35]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.05, 0.16, 6), wood);
      leg.position.set(lx, 0.08, lz);
      g.add(leg);
    });
    g.add(base, back, armL, armR, p1, p2);
  } else if (type === 'rug') {
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 1.9), makeMat(0xf4d8a8));
    base.position.y = 0.02;
    const inner = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.045, 1.5), makeMat(0xe08d6c));
    inner.position.y = 0.024;
    const center = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.85), makeMat(0xfff6e0));
    center.position.y = 0.028;
    g.add(base, inner, center);
  } else if (type === 'bookshelf') {
    const wood = makeMat(0x9a6439);
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.0, 0.52), wood);
    frame.position.y = 1.0; frame.castShadow = true;
    g.add(frame);
    const colors = [0xe56b55, 0x4fa85b, 0x4586d8, 0xf2b738, 0xc77dff];
    [0.52, 1.08, 1.62].forEach((sy, row) => {
      for (let i = 0; i < 5; i++) {
        const bk = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.36), makeMat(colors[(i + row * 2) % colors.length]));
        bk.position.set(-0.46 + i * 0.23, sy, 0.12);
        g.add(bk);
      }
    });
  } else if (type === 'plant') {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.26, 0.5, 10), makeMat(0xf2efe6));
    pot.position.y = 0.25; pot.castShadow = true;
    const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 10), makeMat(0x5c3c24));
    soil.position.y = 0.48;
    g.add(pot, soil);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.26, 7, 6), makeMat(i % 2 === 0 ? 0x3b9448 : 0x4fb35c));
      leaf.scale.set(1.25, 0.32, 0.85);
      leaf.position.set(Math.cos(a) * 0.32, 0.82 + (i % 2) * 0.22, Math.sin(a) * 0.32);
      leaf.rotation.y = -a;
      leaf.rotation.z = 0.35;
      g.add(leaf);
    }
  } else if (type === 'standlamp') {
    const wood = makeMat(0x8d5b32);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.08, 10), wood);
    base.position.y = 0.04;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.75, 8), wood);
    pole.position.y = 0.92; pole.castShadow = true;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.44, 10), makeMat(0xfff3c4));
    shade.position.y = 1.85;
    g.add(base, pole, shade); // 빛은 실내 조명이 맡음 (render/indoor-light.js)
  } else if (type === 'table_round') {
    const wood = makeMat(0xb67b45);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.12, 14), wood);
    top.position.y = 0.62; top.castShadow = true;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 0.6, 10), wood);
    ped.position.y = 0.3;
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.04, 10), makeMat(0xffffff));
    saucer.position.set(0.15, 0.7, 0.08);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.14, 10), makeMat(0x5ec2a6));
    cup.position.set(0.15, 0.78, 0.08);
    g.add(top, ped, saucer, cup);
  } else if (type === 'tv') {
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.9, 0.72), makeMat(0x8d5b32));
    cab.position.y = 0.68; cab.castShadow = true;
    const scr = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.62, 0.08), new THREE.MeshBasicMaterial({ color: 0x8be0ff }));
    scr.position.set(-0.08, 0.7, 0.34);
    scr.userData.watchScreen = { w: 0.84, h: 0.62, front: 0.045 }; // 같이 보기 화면 (systems/watch.js)
    const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.06, 8), makeMat(0xe8d5b5));
    dial.rotation.x = Math.PI / 2; dial.position.set(0.44, 0.78, 0.36);
    const antL = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), makeMat(0x4a4f55));
    antL.position.set(-0.18, 1.32, 0); antL.rotation.z = 0.38;
    const antR = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 6), makeMat(0x4a4f55));
    antR.position.set(0.18, 1.32, 0); antR.rotation.z = -0.38;
    [[-0.45, -0.25], [0.45, -0.25], [-0.45, 0.25], [0.45, 0.25]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.1), makeMat(0x5c3c24));
      leg.position.set(lx, 0.12, lz);
      g.add(leg);
    });
    g.add(cab, scr, dial, antL, antR);
    g.scale.setScalar(1.3); // 같이 보기용으로 조금 크게
  } else if (type === 'fireplace') {
    const brick = makeMat(0xb85e49);
    const hearth = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.45, 0.85), brick);
    hearth.position.y = 0.72; hearth.castShadow = true;
    const mantle = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.18, 0.98), makeMat(0x7d4e2d));
    mantle.position.y = 1.5; mantle.castShadow = true;
    const opening = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.78, 0.14), makeMat(0x2a1e18));
    opening.position.set(0, 0.42, 0.38);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2b }));
    flame.position.set(0, 0.36, 0.42);
    g.add(hearth, mantle, opening, flame); // 빛은 실내 조명이 맡음 (render/indoor-light.js)
  } else if (type === 'clock') {
    const wood = makeMat(0x7c4a26);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.25, 0.48), wood);
    body.position.y = 1.12; body.castShadow = true;
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.22, 0.56), makeMat(0x5e361a));
    crown.position.y = 2.28;
    const face = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 12), makeMat(0xfff9e6));
    face.rotation.x = Math.PI / 2; face.position.set(0, 1.82, 0.24);
    const pend = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 10), makeMat(0xf2b738));
    pend.rotation.x = Math.PI / 2; pend.position.set(0, 0.85, 0.24);
    g.add(body, crown, face, pend);
  } else if (type === 'projector') {
    // 뒤쪽(-z)에 스크린, 앞쪽(+z) 받침대 위에 프로젝터 → 스크린은 +z(카메라 쪽)를 봄
    const pole = makeMat(0x4a4f55);
    [-1.76, 1.76].forEach((x) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.95, 8), pole);
      p.position.set(x, 1.47, -0.8); p.castShadow = true;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.05, 0.14), pole);
      foot.position.set(x, 0.03, -0.8);
      g.add(p, foot);
    });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(3.46, 2.04, 0.05), makeMat(0x2b2f36));
    frame.position.set(0, 1.95, -0.84); frame.castShadow = true;
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.8), new THREE.MeshBasicMaterial({ color: 0xf3f2ea }));
    scr.position.set(0, 1.95, -0.81);
    scr.userData.watchScreen = { w: 3.2, h: 1.8, front: 0.001 };
    const stool = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.56, 0.5), makeMat(0xb98a5a));
    stool.position.set(0, 0.28, 0.95); stool.castShadow = true;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.34), makeMat(0xe6e9ec));
    box.position.set(0, 0.65, 0.95); box.castShadow = true;
    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.08, 10), makeMat(0x2b2f36));
    lens.rotation.x = Math.PI / 2; lens.position.set(0, 0.66, 0.76);
    // 재생 중에만 보이는 빛줄기
    // 원뿔 꼭짓점(+y)이 렌즈 쪽, 넓은 밑면이 스크린 쪽이 되도록 눕힘 (렌즈 → 스크린 가운데)
    const beam = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.03, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff6d8, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }));
    beam.rotation.x = 2.26; beam.position.set(0, 1.3, -0.03);
    beam.userData.beam = true; beam.visible = false;
    g.add(frame, scr, stool, box, lens, beam);
  } else if (type === 'telescope') {
    const metal = makeMat(0x4a4f5a);
    [0, 2.09, 4.19].forEach((a) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.3, 6), metal);
      leg.position.set(Math.sin(a) * 0.28, 0.6, Math.cos(a) * 0.28); leg.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
      g.add(leg);
    });
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.2, 12), makeMat(0xf2efe6));
    tube.position.set(0, 1.4, -0.15); tube.rotation.x = -1.0; tube.castShadow = true;
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 12), makeMat(0x3b5b8c));
    ring.position.set(0, 1.62, -0.48); ring.rotation.x = -1.0;
    const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.16, 8), metal);
    eye.position.set(0, 1.12, 0.26); eye.rotation.x = -1.0;
    g.add(tube, ring, eye);
  } else if (type === 'campfire') {
    const stone = makeMat(0x8f8a84);
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * Math.PI * 2;
      const s = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), stone);
      s.position.set(Math.cos(a) * 0.55, 0.08, Math.sin(a) * 0.55); s.scale.y = 0.7; g.add(s);
    }
    [0, 1.05, 2.1].forEach((a) => {
      const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.8, 7), makeMat(0x7a4e2e));
      log.rotation.z = Math.PI / 2 - 0.35; log.rotation.y = a; log.position.y = 0.14; log.castShadow = true; g.add(log);
    });
    const fire = new THREE.Group(); fire.userData.flame = true;
    [[0, 0.42, 0.24, 0.8, 0xff7a1f], [0.08, 0.36, 0.16, 0.6, 0xffb02e], [-0.07, 0.34, 0.14, 0.5, 0xffe07a]].forEach(([x, y, r, h, c]) => {
      const f = new THREE.Mesh(new THREE.ConeGeometry(r, h, 7), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.9 }));
      f.position.set(x, y, 0); fire.add(f);
    });
    const pt = new THREE.PointLight(0xff9a3c, 0, 10); pt.position.y = 0.9; pt.visible = false; state.nightLights.push(pt); fire.add(pt);
    g.add(fire);
  } else if (type === 'star_lantern') {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.5, 6), makeMat(0x3d3a36));
    pole.position.y = 0.75;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.02, 4, 10, Math.PI), makeMat(0x3d3a36));
    hook.position.set(0.12, 1.5, 0);
    const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.15, 0.3, 6, 1, true), makeMat(0x3d3a36, { side: THREE.DoubleSide, transparent: true, opacity: 0.5 }));
    cage.position.set(0.24, 1.26, 0);
    const flame = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffd36b }));
    flame.position.set(0.24, 1.24, 0); flame.userData.flame = true;
    const pt = new THREE.PointLight(0xffd275, 0, 8); pt.position.set(0.24, 1.25, 0); pt.visible = false; state.nightLights.push(pt);
    g.add(pole, hook, cage, flame, pt);
  } else if (type === 'picnic_mat') {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const x = c.getContext('2d');
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = (i + j) % 2 ? '#3b5b8c' : '#f3efe2'; x.fillRect(i * 8, j * 8, 8, 8); }
    const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter;
    const mat = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.04, 2.3), applyCurveShader(new THREE.MeshLambertMaterial({ map: tex })));
    mat.position.y = 0.02; mat.receiveShadow = true;
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.3), makeMat(0xc49a5e));
    basket.position.set(0.85, 0.16, 1.0);
    g.add(mat, basket);
  } else if (type === 'moon_chair') {
    const moon = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 10, 20, Math.PI * 1.15), glowMat(0xfff1b8));
    moon.rotation.z = Math.PI * 0.93; moon.position.y = 0.72; moon.castShadow = true;
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 16), makeMat(0x6b6fb8));
    seat.position.set(0, 0.45, 0.05);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.4, 8), makeMat(0x8d7a5a));
    leg.position.y = 0.2;
    g.add(moon, seat, leg);
  } else if (type === 'star_lamp') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.1, 10), makeMat(0x8d5b32));
    base.position.y = 0.05;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6), makeMat(0x8d5b32));
    stem.position.y = 0.3;
    const star = new THREE.Mesh(starGeometry(0.32, 0.14, 0.12), glowMat(0xffe27a));
    star.position.y = 0.72;
    g.add(base, stem, star);
  } else if (type === 'firefly_jar') {
    const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.42, 14), makeMat(0xcfe9e4, { transparent: true, opacity: 0.45 }));
    jar.position.y = 0.21;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14), makeMat(0x8d5b32));
    lid.position.y = 0.45;
    g.add(jar, lid);
    [[0.06, 0.16, 0.05], [-0.07, 0.28, -0.04], [0.02, 0.33, 0.08], [-0.05, 0.12, 0.06]].forEach(([x, y, z]) => {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), glowMat(0xfff27a)); f.position.set(x, y, z); g.add(f);
    });
  } else if (type === 'tomato_timer') {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.34, 0.12, 14), makeMat(0xb98a5a));
    base.position.y = 0.06;
    const tomato = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), makeMat(0xe8483a));
    tomato.scale.y = 0.82; tomato.position.y = 0.38; tomato.castShadow = true;
    const dial = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 20), makeMat(0xfff4e0));
    dial.position.set(0, 0.38, 0.27); dial.rotation.y = 0;
    const hand = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.02), makeMat(0x3a2a20));
    hand.position.set(0, 0.42, 0.3); hand.rotation.z = -0.6;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.08, 6), makeMat(0x4f9b3a));
    leaf.position.y = 0.66; leaf.rotation.x = Math.PI;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.12, 6), makeMat(0x3f7f31));
    stem.position.y = 0.72;
    g.add(base, tomato, dial, hand, leaf, stem);
  } else if (type === 'focus_lamp') {
    const brass = makeMat(0xd9a64a);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 14), makeMat(0x3d4a5a));
    base.position.y = 0.04;
    const arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.75, 6), brass);
    arm1.position.set(0, 0.42, -0.05); arm1.rotation.x = -0.25;
    const arm2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 6), brass);
    arm2.position.set(0, 0.86, 0.12); arm2.rotation.x = 1.0;
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.28, 14, 1, true), makeMat(0x3d4a5a, { side: THREE.DoubleSide }));
    shade.position.set(0, 0.86, 0.36); shade.rotation.x = 0.5;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe7a3 }));
    bulb.position.set(0, 0.8, 0.42);
    g.add(base, arm1, arm2, shade, bulb);
  } else if (type === 'study_globe') {
    const wood = makeMat(0x8d5b32);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.1, 12), wood);
    base.position.y = 0.05;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.36, 6), wood);
    post.position.y = 0.28;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.02, 6, 24), makeMat(0xd9a64a));
    ring.position.y = 0.72; ring.rotation.z = 0.4;
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), makeMat(0x5aa3d6));
    globe.position.y = 0.72; globe.castShadow = true;
    [[0.2, 0.1, 0.2], [-0.15, 0.18, 0.22], [0.05, -0.15, 0.27], [-0.25, -0.05, -0.15]].forEach(([x, y, z]) => {
      const land = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), makeMat(0x6cbf5a));
      land.scale.set(1.2, 0.8, 0.5); land.position.set(x, 0.72 + y, z); land.lookAt(0, 0.72, 0);
      g.add(land);
    });
    g.add(base, post, ring, globe);
  }
  return g;
}

