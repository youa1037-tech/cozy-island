// ============================================================================
// 8. FARMING & FURNITURE 3D BUILDERS
// ============================================================================
function createOrUpdatePlot(gx, gz, cropId, stage, watered) {
  const key = `${gx},${gz}`;
  let plot = state.plots.get(key);
  if (!plot) {
    const group = new THREE.Group();
    group.position.set(gx * TILE_SIZE, groundHeightAt(gx * TILE_SIZE, gz * TILE_SIZE) + 0.03, gz * TILE_SIZE);
    scene.add(group);
    plot = { gx, gz, cropId: null, stage: 0, watered: false, group };
    state.plots.set(key, plot);
  }
  if (cropId !== undefined) plot.cropId = cropId;
  if (stage !== undefined) plot.stage = stage;
  if (watered !== undefined) plot.watered = watered;

  while (plot.group.children.length) {
    const c = plot.group.children[0];
    plot.group.remove(c);
    disposeGeometries(c);
  }

  const soilColor = plot.watered ? 0x5c3c24 : 0x9b6b43;
  const soil = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.12, 1.75), makeMat(soilColor));
  soil.receiveShadow = true;
  plot.group.add(soil);

  if (plot.cropId) {
    const def = CROPS[plot.cropId];
    if (plot.stage === 0) {
      for (let i = -1; i <= 1; i += 2) {
        const dot = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 6), makeMat(0x7cd44a));
        dot.position.set(i * 0.28, 0.12, i * 0.18);
        plot.group.add(dot);
      }
    } else if (plot.stage < def.days) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.65, 6), makeMat(def.leaf));
      leaf.position.y = 0.36; leaf.castShadow = true;
      plot.group.add(leaf);
    } else {
      const fruit = new THREE.Mesh(new THREE.DodecahedronGeometry(0.46, 0), makeMat(def.color));
      fruit.position.y = 0.42; fruit.castShadow = true;
      const topLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.45, 5), makeMat(def.leaf));
      topLeaf.position.y = 0.85;
      plot.group.add(fruit, topLeaf);
    }
  }
  return plot;
}

function buildFurnitureMesh(type) {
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
    pt.position.y = 2.8;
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
  } else if (type === 'desk') {
    const wood = makeMat(0xc58d53);
    const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 0.95), wood);
    top.position.y = 0.85; top.castShadow = true;
    [[-0.75, -0.36], [0.75, -0.36], [-0.75, 0.36], [0.75, 0.36]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.85, 0.12), wood);
      leg.position.set(lx, 0.425, lz);
      g.add(leg);
    });
    const note = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.32), makeMat(0xfffdf2));
    note.position.set(-0.25, 0.94, 0.08);
    const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.35, 8), makeMat(0x5ec2a6));
    lampBase.position.set(0.5, 1.08, -0.15);
    const lampTop = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.24, 8), makeMat(0xfff1b8));
    lampTop.position.set(0.5, 1.32, -0.15);
    g.add(top, note, lampBase, lampTop);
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
    const pt = new THREE.PointLight(0xffd888, 0.75, 8);
    pt.position.y = 1.8;
    g.add(base, pole, shade, pt);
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
    const fireLight = new THREE.PointLight(0xff943b, 0.9, 7);
    fireLight.position.set(0, 0.65, 0.7);
    g.add(hearth, mantle, opening, flame, fireLight);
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
  }
  return g;
}

