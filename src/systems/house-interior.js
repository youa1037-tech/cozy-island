
function getHouseRoomSize(h) {
  const lvl = Math.min(HOUSE_LEVELS.length, Math.max(1, (h && h.level) || 1));
  return HOUSE_LEVELS[lvl - 1].size;
}

function getPatternTexture(style, repeatN) {
  const key = `${style.id}_${repeatN}`;
  if (surfaceTexCache.has(key)) return surfaceTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#' + style.color.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = style.accent;
  ctx.strokeStyle = style.accent;

  if (typeof homePatternDraw === 'function' && homePatternDraw(ctx, style)) {
    // 새 무늬: 장지문·회벽·마름모·장미 덩굴·주방 타일·세로 판자·레트로·작은 체크 (systems/home-deco.js)
  } else if (style.pattern === 'stripe') {
    for (let x = 0; x < 128; x += 16) ctx.fillRect(x, 0, 7, 128);
  } else if (style.pattern === 'dot') {
    for (let y = 16; y < 128; y += 32) {
      for (let x = 16; x < 128; x += 32) {
        ctx.beginPath(); ctx.arc(x + ((y / 32) % 2) * 16, y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
  } else if (style.pattern === 'plank') {
    ctx.lineWidth = 2;
    for (let y = 0; y < 128; y += 22) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
      const ox = ((y / 22) % 2) * 44 + 24;
      ctx.beginPath(); ctx.moveTo(ox, y); ctx.lineTo(ox, y + 22); ctx.stroke();
    }
  } else if (style.pattern === 'star') {
    [[24, 24, 5], [90, 32, 4], [52, 84, 6], [106, 98, 4], [18, 102, 3.5]].forEach(([sx, sy, sr]) => {
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    });
  } else if (style.pattern === 'floral') {
    [[32, 32], [96, 96], [96, 32], [32, 96]].forEach(([fx, fy]) => {
      for (let a = 0; a < 5; a++) {
        const ang = (a / 5) * Math.PI * 2;
        ctx.beginPath(); ctx.arc(fx + Math.cos(ang) * 7, fy + Math.sin(ang) * 7, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#fff7cc';
      ctx.beginPath(); ctx.arc(fx, fy, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = style.accent;
    });
  } else if (style.pattern === 'brick') {
    ctx.lineWidth = 3;
    for (let y = 0; y < 128; y += 24) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(128, y); ctx.stroke();
      const ox = ((y / 24) % 2) * 32;
      for (let x = ox; x < 128; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 24); ctx.stroke();
      }
    }
  } else if (style.pattern === 'check') {
    for (let y = 0; y < 128; y += 32) {
      for (let x = 0; x < 128; x += 32) {
        if (((x + y) / 32) % 2 === 0) ctx.fillRect(x, y, 32, 32);
      }
    }
  } else if (style.pattern === 'grid') {
    ctx.lineWidth = 4;
    for (let i = 0; i <= 128; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
    }
  } else if (style.pattern === 'weave') {
    ctx.lineWidth = 2;
    for (let i = 0; i < 128; i += 12) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 128); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(128, i); ctx.stroke();
    }
  } else if (style.pattern === 'tatami') {
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, 122, 60);
    ctx.strokeRect(3, 65, 122, 60);
  }

  ctx.save();
  ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=style.pattern==='plank'?.78:.32;
  ctx.drawImage(landscapeImages[style.pattern==='plank'?'boards':'siding'],0,0,128,128);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatN, repeatN);
  surfaceTexCache.set(key, tex);
  return tex;
}

function applyHouseExterior(houseKey) {
  const ref = houseExteriorRefs[houseKey];
  const h = state.houses[houseKey];
  if (!ref || !h) return;
  const roofDef = ROOF_STYLES[(h.roofIdx || 0) % ROOF_STYLES.length];
  const lvlDef = HOUSE_LEVELS[Math.min(HOUSE_LEVELS.length, Math.max(1, h.level || 1)) - 1];
  ref.roof.material.color.setHex(roofDef.color);
  ref.awning.material.color.setHex(roofDef.color);
  ref.mbBox.material.color.setHex(roofDef.color);
  ref.group.scale.set(lvlDef.extScale, 1 + (lvlDef.extScale - 1) * 0.65, lvlDef.extScale);
}

function computeInteriorScore(h) {
  if (!h) return 100;
  const uniqueTypes = new Set(h.furniture.map((f) => f.type)).size;
  const levelBonus = ((h.level || 1) - 1) * 180;
  return 100 + h.furniture.length * 45 + uniqueTypes * 35 + levelBonus;
}

function buildInteriorRoom(size) {
  const S = size || 10;
  const half = S / 2;
  if (interiorGroup) scene.remove(interiorGroup);
  interiorGroup = new THREE.Group();
  interiorGroup.position.set(INTERIOR_ORIGIN.x, 0, INTERIOR_ORIGIN.z);

  const floorGeo = new THREE.PlaneGeometry(S, S, Math.round(S * 2), Math.round(S * 2)); // 잘게 나눠야 조명 가구의 빛 웅덩이가 바닥에 보임
  floorGeo.rotateX(-Math.PI / 2);
  interiorFloorMesh = new THREE.Mesh(floorGeo, new THREE.MeshLambertMaterial({ color: 0xffffff }));
  interiorFloorMesh.receiveShadow = true;
  interiorGroup.add(interiorFloorMesh);

  const wallMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(S + 0.4, 4.5, 0.35, Math.round(S * 1.5), 9, 1), wallMat);
  backWall.position.set(0, 2.25, -half);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.5, S + 0.2, 1, 9, Math.round(S * 1.5)), wallMat);
  leftWall.position.set(-half, 2.25, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 4.5, S + 0.2, 1, 9, Math.round(S * 1.5)), wallMat);
  rightWall.position.set(half, 2.25, 0);
  // 문쪽(앞) 벽: 가운데 문 자리를 비우고 양옆 + 문 위 · 평소 시점에선 카메라 쪽이라 숨겨짐 (render/view-cam.js)
  const DOOR_W = 1.8, DOOR_H = 2.5, FW = S + 0.4;
  const uvScale = (geo, sx, sy) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * sx, uv.getY(i) * sy); uv.needsUpdate = true; return geo; };
  const segW = (FW - DOOR_W) / 2;
  const frontParts = [];
  [-1, 1].forEach((sd) => {
    const m = new THREE.Mesh(uvScale(new THREE.BoxGeometry(segW, 4.5, 0.35, Math.max(1, Math.round(segW * 1.5)), 9, 1), segW / FW, 1), wallMat);
    m.position.set(sd * (DOOR_W / 2 + segW / 2), 2.25, half);
    frontParts.push(m);
  });
  const lintel = new THREE.Mesh(uvScale(new THREE.BoxGeometry(DOOR_W, 4.5 - DOOR_H, 0.35, 3, 4, 1), DOOR_W / FW, (4.5 - DOOR_H) / 4.5), wallMat);
  lintel.position.set(0, DOOR_H + (4.5 - DOOR_H) / 2, half);
  frontParts.push(lintel);
  interiorWallMeshes = [backWall, leftWall, rightWall, ...frontParts];
  interiorGroup.add(backWall, leftWall, rightWall, ...frontParts);

  const trimMat = new THREE.MeshLambertMaterial({ color: 0x8d5b32 });
  const trimB = new THREE.Mesh(new THREE.BoxGeometry(S + 0.1, 0.28, 0.42), trimMat);
  trimB.position.set(0, 0.14, -half + 0.04);
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, S), trimMat);
  trimL.position.set(-half + 0.04, 0.14, 0);
  const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, S), trimMat);
  trimR.position.set(half - 0.04, 0.14, 0);
  interiorGroup.add(trimB, trimL, trimR);
  // 앞쪽 걸레받이 · 문틀 · 나무 문 두 짝
  [-1, 1].forEach((sd) => {
    const t = new THREE.Mesh(new THREE.BoxGeometry(segW - 0.2, 0.28, 0.42), trimMat);
    t.position.set(sd * (DOOR_W / 2 + segW / 2), 0.14, half - 0.04);
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, DOOR_H, 0.48), trimMat);
    post.position.set(sd * (DOOR_W / 2 + 0.02), DOOR_H / 2, half - 0.02);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W / 2 - 0.06, DOOR_H - 0.08, 0.08), new THREE.MeshLambertMaterial({ color: 0xa86a3c }));
    leaf.position.set(sd * (DOOR_W / 4), (DOOR_H - 0.08) / 2, half - 0.12);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W / 2 - 0.34, DOOR_H * 0.55, 0.03), new THREE.MeshLambertMaterial({ color: 0x8d5530 }));
    panel.position.set(sd * (DOOR_W / 4), DOOR_H * 0.52, half - 0.17);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshLambertMaterial({ color: 0xe0b040 }));
    knob.position.set(sd * 0.14, 1.1, half - 0.19);
    interiorGroup.add(t, post, leaf, panel, knob);
  });
  const head = new THREE.Mesh(new THREE.BoxGeometry(DOOR_W + 0.2, 0.16, 0.48), trimMat);
  head.position.set(0, DOOR_H + 0.08, half - 0.02);
  interiorGroup.add(head);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.5, 0.12), trimMat);
  winFrame.position.set(1.3, 2.55, -half + 0.2);
  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.2, 0.14), new THREE.MeshBasicMaterial({ color: 0xcbeeff }));
  interiorWindowGlass = winGlass; // 시간대에 맞춰 창밖 색 (render/indoor-light.js)
  winGlass.position.set(1.3, 2.55, -half + 0.22);
  interiorGroup.add(winFrame, winGlass);

  const bx = -(half - 1.7);
  const bz = -(half - 1.9);
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.45, 2.4), trimMat);
  bedFrame.position.set(bx, 0.24, bz); bedFrame.castShadow = true;
  const mattress = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.22, 2.2), new THREE.MeshLambertMaterial({ color: 0xfffaf0 }));
  mattress.position.set(bx, 0.54, bz);
  interiorBlanketMesh = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.24, 1.45), new THREE.MeshLambertMaterial({ color: 0xd85545 }));
  interiorBlanketMesh.position.set(bx, 0.57, bz + 0.4);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.18, 0.48), new THREE.MeshLambertMaterial({ color: 0xffffff }));
  pillow.position.set(bx, 0.72, bz - 0.75);
  interiorGroup.add(bedFrame, mattress, interiorBlanketMesh, pillow);

  interiorMatMesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.05, 1.1), new THREE.MeshLambertMaterial({ color: 0xd85545 }));
  interiorMatMesh.position.set(0, 0.025, half - 0.85);
  interiorGroup.add(interiorMatMesh);

  addFocusPoster(interiorGroup, half); // 내 그림을 거는 액자 (systems/focus.js)

  const roomLight = new THREE.PointLight(0xfff2d6, 1.1, S * 3, 0.5);
  interiorRoomLight = roomLight; // 실내 조명 (render/indoor-light.js)
  roomLight.position.set(0, 4.4, 0.5);
  interiorGroup.add(roomLight);

  scene.add(interiorGroup);
}

function renderHouseInteriorFurniture(houseKey) {
  state.indoorMeshes.forEach((m) => scene.remove(m));
  state.indoorMeshes = [];
  const h = state.houses[houseKey];
  if (!h) return;
  const roomSize = getHouseRoomSize(h);
  buildInteriorRoom(roomSize);

  const wStyle = WALL_STYLES[(h.wallIdx || 0) % WALL_STYLES.length];
  const fStyle = FLOOR_STYLES[(h.floorIdx || 0) % FLOOR_STYLES.length];
  const rStyle = ROOF_STYLES[(h.roofIdx || 0) % ROOF_STYLES.length];
  const wallTex = getPatternTexture(wStyle, Math.round(roomSize / 3));
  const floorTex = getPatternTexture(fStyle, Math.round(roomSize / 2.5));

  interiorWallMeshes.forEach((w) => {
    w.material.map = wallTex;
    w.material.color.setHex(0xffffff);
    w.material.needsUpdate = true;
  });
  if (interiorFloorMesh) {
    interiorFloorMesh.material.map = floorTex;
    interiorFloorMesh.material.color.setHex(0xffffff);
    interiorFloorMesh.material.needsUpdate = true;
  }
  if (interiorBlanketMesh) interiorBlanketMesh.material.color.setHex(rStyle.color);
  if (interiorMatMesh) interiorMatMesh.material.color.setHex(rStyle.color);
  applyHouseExterior(houseKey);

  document.getElementById('btn-wall-style').textContent = `🎨 ${wStyle.name}`;
  document.getElementById('btn-floor-style').textContent = `🪵 ${fStyle.name}`;
  document.getElementById('btn-roof-style').textContent = `🏠 ${rStyle.name}`;
  const curLvl = Math.min(HOUSE_LEVELS.length, Math.max(1, h.level || 1));
  const nextLvl = HOUSE_LEVELS[curLvl];
  const expBtn = document.getElementById('btn-expand-house');
  if (nextLvl) {
    expBtn.textContent = `✨ 증축 (${nextLvl.cost}벨)`;
    expBtn.disabled = false;
  } else {
    expBtn.textContent = '✨ 최대 증축 완료';
    expBtn.disabled = true;
  }
  document.getElementById('hra-score').textContent = `⭐ ${computeInteriorScore(h)}점`;
  document.getElementById('acre-display').textContent = `🏠 ${houseKey} 집`;

  h.furniture.forEach((item) => {
    const mesh = buildFurnitureMesh(item.type);
    mesh.position.set(INTERIOR_ORIGIN.x + item.x, 0, INTERIOR_ORIGIN.z + item.z);
    mesh.rotation.y = item.rot || 0;
    scene.add(mesh);
    item.mesh = mesh;
    state.indoorMeshes.push(mesh);
  });
}

function enterHouse(houseKey) {
  if (typeof players !== "undefined" && players) players.forEach((q) => actorStand(q)); // 장소가 바뀌면 앉은/누운 사람은 일어남
  indoorCamX = 0;
  state.insideHouse = houseKey;
  curveUniform.value = 0.0;
  scene.background.setHex(0x251d17);
  scene.fog.color.setHex(0x251d17);
  if (skyDomeMesh) skyDomeMesh.visible = false;
  renderHouseInteriorFurniture(houseKey);

  const enterHalf = getHouseRoomSize(state.houses[houseKey]) / 2;
  if (players[0]) {
    players[0].x = INTERIOR_ORIGIN.x;
    players[0].z = INTERIOR_ORIGIN.z + enterHalf - 2.3;
    players[0].rotY = Math.PI;
  }
  if (players[1]) {
    players[1].x = INTERIOR_ORIGIN.x + 1.4;
    players[1].z = INTERIOR_ORIGIN.z + enterHalf - 2.3;
    players[1].rotY = Math.PI;
  }
  document.getElementById('indoor-bar').classList.add('show');
  document.getElementById('minimap-card').classList.add('collapsed');
  document.getElementById('acre-display').textContent = `🏠 ${houseKey} 집`;
  _lastAcreText = '';
  SFX.ui();
  
}

function exitHouse() {
  if (typeof players !== "undefined" && players) players.forEach((q) => actorStand(q)); // 장소가 바뀌면 앉은/누운 사람은 일어남
  const prev = state.insideHouse || '1P';
  state.insideHouse = null;
  state.indoorMeshes.forEach((m) => scene.remove(m));
  state.indoorMeshes = [];
  curveUniform.value = state.curveWorld ? 1.0 : 0.0;
  applyTimeMode();

  const lm = prev === '1P' ? LANDMARKS.house1P : LANDMARKS.house2P;
  if (players[0]) {
    players[0].x = lm.doorX;
    players[0].z = lm.doorZ + 0.9;
    players[0].rotY = 0;
  }
  if (players[1]) {
    players[1].x = lm.doorX + 1.5;
    players[1].z = lm.doorZ + 0.9;
    players[1].rotY = 0;
  }
  document.getElementById('indoor-bar').classList.remove('show');
  document.getElementById('minimap-card').classList.remove('collapsed');
  SFX.ui();
  showToast('🌿 마을로 나왔습니다.');
}
