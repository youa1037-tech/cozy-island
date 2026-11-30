// ============================================================================
// [광장] 분수대 · 게시판 (모양 · 움직임 · 동전 던지기)
//
//  분수대
//   - 둥근 돌 수반(안이 파여 물이 보임) + 2단 그릇 + 꽃봉오리 꼭대기
//   - 움직이는 것(정적 합치기에서 뺌): 물결 수면 · 그릇에서 떨어지는 물 커튼 · 꼭대기 물줄기 알갱이 ·
//     퍼지는 물결 고리 · 밤에 켜지는 물속 조명
//   - E: 동전 던지기 (10벨) → 하루 한 번 '오늘의 운세'와 작은 선물, 둘이 같이 있으면 하트
//  게시판
//   - 기와 지붕 · 통나무 기둥 · 등불 · 화분 + 코르크판 앞면을 그림으로 그림
//     (날짜·계절, 오늘·내일·모레 날씨, 둘이 붙인 쪽지 최근 4장)
//   - 상대가 새 쪽지를 붙이면 게시판 위에 📌가 떠서 알려 줌 (systems/board.js)
// ============================================================================
const PLAZA = { dynamic: [], fx: null, t: 0, board: null, boardSig: '', boardT: 0, coins: [], ripples: [], jet: null, curtains: [], waterTex: null };

function plazaCanvasTex(w, h, draw, wrap) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (wrap) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  return t;
}
function plazaLathe(points, segs, mat) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), segs), mat);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

// ---------------------------------------------------------------- 분수대
function buildFountain(x, z) {
  const g = new THREE.Group();
  const stone = surface('granite', 0xf2ece0, 2, 1);
  const stoneD = surface('granite', 0xd8ceb9, 2, 1);
  // 바닥 계단 + 수반 (바깥벽 → 둥근 테두리 → 안쪽벽 → 바닥)
  const step = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.42, 0.16, 32), stoneD);
  step.position.y = 0.08; step.receiveShadow = true;
  g.add(step);
  const basinMat = makeMatUnique(0xf2ece0, { map: stone.map, side: THREE.DoubleSide }); // 돌림판 모양은 안팎이 다 보이게
  g.add(plazaLathe([[1.98, 0.16], [1.98, 0.58], [1.96, 0.68], [1.9, 0.74], [1.8, 0.75], [1.74, 0.7], [1.72, 0.62], [1.72, 0.3], [0.001, 0.3]], 32, basinMat));
  // 물속 바닥: 청록 타일
  const tileTex = plazaCanvasTex(128, 128, (c, w, h) => {
    c.fillStyle = '#2d8fa0'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { c.fillStyle = ['#3aa3b3', '#2a8596', '#46b0bd', '#338fa3'][(i * 3 + j * 5) % 4]; c.fillRect(i * 16 + 1, j * 16 + 1, 14, 14); }
  }, true);
  tileTex.repeat.set(3, 3);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.72, 32), makeMatUnique(0xffffff, { map: tileTex }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.305; floor.receiveShadow = true;
  g.add(floor);
  // 바닥의 동전들
  const gold = makeMat(0xf2c94c);
  for (let i = 0; i < 14; i++) {
    const a = i * 2.39, r = 0.5 + (i * 0.37) % 1.1;
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 10), gold);
    coin.position.set(Math.cos(a) * r, 0.315, Math.sin(a) * r); coin.rotation.z = (i % 3) * 0.08;
    g.add(coin);
  }
  // 가운데 기둥 + 아래 그릇
  g.add(plazaLathe([[0.36, 0.3], [0.42, 0.42], [0.3, 0.55], [0.26, 1.05], [0.34, 1.18], [0.26, 1.3], [0.22, 1.42], [0.001, 1.42]], 20, basinMat));
  g.add(plazaLathe([[0.2, 1.4], [0.5, 1.48], [0.9, 1.6], [1.1, 1.72], [1.12, 1.78], [1.05, 1.8], [0.95, 1.7], [0.001, 1.66]], 28, basinMat));
  // 위 기둥 + 위 그릇 + 꽃봉오리
  g.add(plazaLathe([[0.2, 1.68], [0.14, 1.9], [0.19, 2.02], [0.13, 2.12], [0.001, 2.14]], 16, basinMat));
  g.add(plazaLathe([[0.12, 2.1], [0.36, 2.2], [0.6, 2.34], [0.62, 2.39], [0.56, 2.4], [0.48, 2.32], [0.001, 2.29]], 24, basinMat));
  const bud = plazaLathe([[0.001, 2.3], [0.12, 2.36], [0.15, 2.48], [0.1, 2.6], [0.03, 2.66], [0.001, 2.67]], 12, basinMat);
  g.add(bud);
  // 테두리 장식: 여덟 방향 작은 꽃 화분
  const pot = makeMat(0xd9824e);
  const flowerC = [0xff8fb0, 0xffd34e, 0xffffff, 0xc98bff];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * 2.2, pz = Math.sin(a) * 2.2;
    const pm = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.1, 0.16, 8), pot);
    pm.position.set(px, 0.24, pz); g.add(pm);
    const fl = new THREE.Mesh(new THREE.SphereGeometry(0.1, 7, 5), makeMat(flowerC[i % 4]));
    fl.position.set(px, 0.38, pz); g.add(fl);
  }
  g.position.set(x, 0, z);
  scene.add(g);
  buildFountainFx(x, z);
}

// 움직이는 물 (정적 합치기 제외)
function buildFountainFx(x, z) {
  const fx = new THREE.Group();
  fx.position.set(x, 0, z);
  // 물결 수면: 겹친 두 장의 물결 무늬가 서로 다른 방향으로 흐름
  const ripple = plazaCanvasTex(256, 256, (c, w, h) => {
    c.fillStyle = '#4fc3e8'; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3;
    for (let i = 0; i < 26; i++) {
      const cx = (i * 97) % w, cy = (i * 61) % h, r = 10 + (i * 13) % 26;
      c.beginPath(); c.arc(cx, cy, r, 0.2, 2.4); c.stroke();
      c.beginPath(); c.arc((cx + w / 2) % w, (cy + 40) % h, r * 0.7, 3.4, 5.6); c.stroke();
    }
  }, true);
  ripple.repeat.set(2.2, 2.2);
  PLAZA.waterTex = ripple;
  const waterMat = makeMatUnique(0xffffff, { map: ripple, transparent: true, opacity: 0.86, emissive: 0x0b3a4a });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(1.73, 40), waterMat);
  pool.rotation.x = -Math.PI / 2; pool.position.y = 0.6;
  const bowlW = new THREE.Mesh(new THREE.CircleGeometry(1.0, 32), waterMat);
  bowlW.rotation.x = -Math.PI / 2; bowlW.position.y = 1.74;
  const topW = new THREE.Mesh(new THREE.CircleGeometry(0.5, 24), waterMat);
  topW.rotation.x = -Math.PI / 2; topW.position.y = 2.36;
  fx.add(pool, bowlW, topW);
  // 떨어지는 물 커튼 (세로 줄무늬가 아래로 흐름)
  const streak = plazaCanvasTex(64, 128, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    for (let i = 0; i < 10; i++) {
      const xx = (i * 23) % w, ww = 3 + (i % 3) * 2;
      const gr = c.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, 'rgba(220,248,255,0.0)'); gr.addColorStop(0.3, 'rgba(220,248,255,0.95)'); gr.addColorStop(1, 'rgba(180,235,255,0.6)');
      c.fillStyle = gr; c.fillRect(xx, (i * 37) % 40, ww, h);
    }
  }, true);
  streak.repeat.set(10, 1);
  const curtainMat = makeMatUnique(0xffffff, { map: streak, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, emissive: 0x1d5566 });
  const c1 = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.26, 1.18, 40, 1, true), curtainMat);
  c1.position.y = 1.19;
  const streak2 = streak.clone(); streak2.needsUpdate = true; streak2.repeat.set(6, 1);
  const curtainMat2 = makeMatUnique(0xffffff, { map: streak2, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false, emissive: 0x1d5566 });
  const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.61, 0.72, 0.62, 28, 1, true), curtainMat2);
  c2.position.y = 2.07;
  fx.add(c1, c2);
  PLAZA.curtains = [streak, streak2];
  // 거품 고리 (물이 떨어지는 자리)
  const foamMat = makeMatUnique(0xffffff, { transparent: true, opacity: 0.6, depthWrite: false });
  const foam1 = new THREE.Mesh(new THREE.TorusGeometry(1.27, 0.05, 4, 48), foamMat);
  foam1.rotation.x = Math.PI / 2; foam1.position.y = 0.61;
  const foam2 = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.035, 4, 36), foamMat);
  foam2.rotation.x = Math.PI / 2; foam2.position.y = 1.75;
  fx.add(foam1, foam2);
  PLAZA.foam = foamMat;
  // 퍼지는 물결 고리
  const ringGeo = new THREE.RingGeometry(0.16, 0.2, 24);
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(ringGeo, makeMatUnique(0xffffff, { transparent: true, opacity: 0, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    fx.add(m);
    PLAZA.ripples.push({ m, t: i / 7, a: 0, r: 0 });
  }
  // 꼭대기 물줄기: 솟았다가 위 그릇으로 떨어지는 알갱이
  const N = 90;
  const pos = new Float32Array(N * 3);
  const jetGeo = new THREE.BufferGeometry();
  jetGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const jetMat = applyCurveShader(new THREE.PointsMaterial({ color: 0xe6f9ff, size: 0.09, transparent: true, opacity: 0.9, depthWrite: false }));
  const jet = new THREE.Points(jetGeo, jetMat);
  jet.frustumCulled = false;
  fx.add(jet);
  PLAZA.jet = { geo: jetGeo, pos, n: N, seed: Array.from({ length: N }, (_, i) => ({ a: i * 2.39996, ph: (i * 0.618) % 1, sp: 0.85 + (i % 5) * 0.06 })) };
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.06, 0.3, 8), makeMatUnique(0xdff7ff, { transparent: true, opacity: 0.75, emissive: 0x2a6a7a }));
  spout.position.y = 2.8; fx.add(spout);
  // 밤에 켜지는 물속 조명
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const l = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), glowMat(0x9fe8ff));
    l.position.set(Math.cos(a) * 1.5, 0.36, Math.sin(a) * 1.5);
    fx.add(l);
  }
  const pl = new THREE.PointLight(0x8fe0ff, 0.9, 7, 2);
  pl.position.set(0, 1.0, 0);
  fx.add(pl);
  state.nightLights.push(pl);
  scene.add(fx);
  PLAZA.fx = fx;
  PLAZA.dynamic.push(fx);
}

function tickPlaza(dt, elapsed) {
  if (!PLAZA.fx) return;
  const near = dist2D(camera.position.x, camera.position.z, PLAZA.fx.position.x, PLAZA.fx.position.z) < 70;
  if (PLAZA.waterTex) { PLAZA.waterTex.offset.x = elapsed * 0.03; PLAZA.waterTex.offset.y = Math.sin(elapsed * 0.4) * 0.05 + elapsed * 0.012; }
  PLAZA.curtains.forEach((t, i) => { t.offset.y = elapsed * (i ? 0.9 : 0.7); });
  if (PLAZA.foam) PLAZA.foam.opacity = 0.5 + Math.sin(elapsed * 5) * 0.12;
  if (near) {
    // 물줄기 알갱이
    const J = PLAZA.jet;
    for (let i = 0; i < J.n; i++) {
      const s = J.seed[i];
      const t = (elapsed * 0.9 * s.sp + s.ph) % 1;
      const r = 0.44 * t, y = 2.62 + 1.1 * t - 1.35 * t * t;
      J.pos[i * 3] = Math.cos(s.a) * r; J.pos[i * 3 + 1] = y; J.pos[i * 3 + 2] = Math.sin(s.a) * r;
    }
    J.geo.attributes.position.needsUpdate = true;
    // 물결 고리: 물이 떨어지는 자리에서 생겨 퍼짐
    PLAZA.ripples.forEach((R, i) => {
      R.t += dt * 0.55;
      if (R.t >= 1) {
        R.t -= 1;
        const top = i % 3 === 2;
        R.a = Math.random() * Math.PI * 2;
        R.r = top ? 0.78 : 1.32 + Math.random() * 0.25;
        R.y = top ? 1.75 : 0.61;
      }
      R.m.position.set(Math.cos(R.a) * R.r, R.y || 0.61, Math.sin(R.a) * R.r);
      R.m.scale.setScalar(0.6 + R.t * 2.2);
      R.m.material.opacity = 0.5 * (1 - R.t);
    });
  }
  // 던진 동전
  PLAZA.coins = PLAZA.coins.filter((C) => {
    C.t += dt / 0.7;
    const k = Math.min(1, C.t);
    C.m.position.set(C.x0 + (C.x1 - C.x0) * k, C.y0 + (0.62 - C.y0) * k + Math.sin(k * Math.PI) * 1.4, C.z0 + (C.z1 - C.z0) * k);
    C.m.rotation.x += dt * 14;
    if (k >= 1) {
      scene.remove(C.m);
      spawnBurst(C.x1, 0.7, C.z1, 0xbfefff, 10);
      const R = PLAZA.ripples[0]; R.t = 0; R.a = Math.atan2(C.z1 - PLAZA.fx.position.z, C.x1 - PLAZA.fx.position.x); R.r = Math.hypot(C.x1 - PLAZA.fx.position.x, C.z1 - PLAZA.fx.position.z); R.y = 0.61;
      return false;
    }
    return true;
  });
  tickBoardFace(dt);
}

// ---------------------------------------------------------------- 동전 던지기 · 오늘의 운세
const FORTUNES = [
  { t: '대길', m: '오늘은 뭘 해도 잘 풀리는 날!', gift: 'bells', n: 300 },
  { t: '길', m: '씨앗이 쑥쑥 자랄 것 같은 날', gift: 'seed', n: 3 },
  { t: '중길', m: '바닷가에 좋은 게 밀려올지도', gift: 'bells', n: 120 },
  { t: '소길', m: '천천히 산책하면 좋은 일이 있어요', gift: 'seed', n: 1 },
  { t: '반짝길', m: '밤하늘을 올려다보세요. 별똥별이 지나갈지도', gift: 'bells', n: 60 },
  { t: '포근길', m: '친구에게 작은 선물을 해 보세요', gift: 'bells', n: 80 }
];
function fountainNear(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop || !PLAZA.fx) return false;
  return dist2D(p.x, p.z, PLAZA.fx.position.x, PLAZA.fx.position.z) < 3.25;
}
function fountainPrompt(p) {
  if (!fountainNear(p) || p.fishing || state.tool === 'decor') return '';
  const F = state.fortune && state.fortune[p.id];
  return F && F.d === state.day ? '🪙 분수에 동전 던지기 (10벨)' : '🪙 동전 던지고 오늘의 운세 보기 (10벨)';
}
function tryFountainAction(p) {
  if (!fountainNear(p) || p.fishing || state.tool === 'decor') return false;
  if (state.bells < 10) { showToast('🪙 동전(10벨)이 없어요'); return true; }
  state.bells -= 10;
  statInc('coins');
  p.rotY = Math.atan2(PLAZA.fx.position.x - p.x, PLAZA.fx.position.z - p.z);
  playAnim(p, 'wave', 0.5);
  const tx = PLAZA.fx.position.x + (p.x - PLAZA.fx.position.x) * 0.3 + (Math.random() - 0.5) * 0.6;
  const tz = PLAZA.fx.position.z + (p.z - PLAZA.fx.position.z) * 0.3 + (Math.random() - 0.5) * 0.6;
  const C = { x0: p.x, y0: 1.3, z0: p.z, x1: tx, z1: tz };
  throwCoinFx(C);
  if (typeof netFx === 'function' && isHost()) netFx({ k: 'coin', c: C });
  SFX.pickup();
  if (!state.fortune || typeof state.fortune !== 'object') state.fortune = {};
  const F = state.fortune[p.id];
  const other = players.find((o) => o !== p && o.visible && fountainNear(o));
  if (!F || F.d !== state.day) {
    const pick = FORTUNES[(state.day * 7 + p.id * 13 + Math.floor(Math.random() * 3)) % FORTUNES.length];
    state.fortune[p.id] = { d: state.day, t: pick.t };
    let gift = '';
    if (pick.gift === 'bells') { state.bells += pick.n; gift = `💰${pick.n}벨`; }
    else {
      const ids = Object.keys(CROPS).filter((id) => inSeason(id, state.day));
      const id = ids.length ? ids[Math.floor(Math.random() * ids.length)] : null;
      if (id) { state.inventory.seeds[id] = (state.inventory.seeds[id] || 0) + pick.n; gift = `🌱 ${CROPS[id].name} 씨앗 ${pick.n}개`; }
    }
    setTimeout(() => { setBubble(p.id, '✨', 2); }, 700);
    showToast(`🔮 ${p.id}P 오늘의 운세: 【${pick.t}】 ${pick.m}${gift ? ` · 선물 ${gift}` : ''}`);
  } else {
    setTimeout(() => setBubble(p.id, ['🙏', '💫', '🍀'][Math.floor(Math.random() * 3)], 1.6), 700);
  }
  if (other) {
    setTimeout(() => { setBubble(1, '💞', 1.8); setBubble(2, '💞', 1.8); }, 800);
    if (typeof addBond === 'function') addBond('bench', 3, 6);
  }
  updateHUD(); renderSubBar(); saveGame();
  return true;
}
function throwCoinFx(C) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.015, 12), makeMat(0xf2c94c));
  m.position.set(C.x0, C.y0, C.z0);
  scene.add(m);
  PLAZA.coins.push(Object.assign({ m, t: 0 }, C));
}

// ---------------------------------------------------------------- 게시판
function buildBulletinBoard(x, z) {
  const g = new THREE.Group();
  const wood = surface('bark', 0x9a6a3c);
  const plank = surface('boards', 0xd8b07a, 1, 1);
  // 돌 받침 · 통나무 기둥
  [-1.02, 1.02].forEach((px) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.18, 8), surface('granite', 0xd8ceb9));
    base.position.set(px, 0.09, 0); g.add(base);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.5, 10), wood);
    post.position.set(px, 1.3, 0); post.castShadow = true; g.add(post);
  });
  // 판 테두리 (앞면은 그림으로 따로)
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.04, 1.44, 0.12), plank);
  frame.position.set(0, 1.55, 0); frame.castShadow = true; g.add(frame);
  // 기와 지붕
  const roofMat = surface('shingles', 0x6f9a5c, 2, 1);
  [-1, 1].forEach((s) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.62), roofMat);
    r.position.set(0, 2.6, s * 0.24); r.rotation.x = s * 0.55; r.castShadow = true; g.add(r);
  });
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.66, 8), wood);
  ridge.rotation.z = Math.PI / 2; ridge.position.y = 2.76; g.add(ridge);
  const beam = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.1, 0.12), wood);
  beam.position.y = 2.36; g.add(beam);
  // 아래 선반 + 화분
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.26), plank);
  shelf.position.set(0, 0.72, 0.12); g.add(shelf);
  [[-0.6, 0xff8fb0], [0.55, 0xffd34e]].forEach(([px, col]) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.08, 0.14, 8), makeMat(0xd9824e));
    pot.position.set(px, 0.82, 0.14); g.add(pot);
    for (let k = 0; k < 3; k++) {
      const fl = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), makeMat(k === 1 ? 0x5aa874 : col));
      fl.position.set(px + (k - 1) * 0.06, 0.95 + (k === 1 ? 0.02 : 0), 0.14); g.add(fl);
    }
  });
  g.position.set(x, 0, z);
  scene.add(g);
  // 움직이는 것: 앞면 그림 · 등불 · 새 쪽지 알림
  const fx = new THREE.Group();
  fx.position.set(x, 0, z);
  const c = document.createElement('canvas'); c.width = 512; c.height = 352;
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = 4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(1.86, 1.28), applyCurveShader(new THREE.MeshBasicMaterial({ map: tex })));
  face.position.set(0, 1.55, 0.065);
  fx.add(face);
  // 등불 (지붕 오른쪽 끝에 매달림)
  const lantern = new THREE.Group();
  lantern.position.set(1.15, 2.22, 0.35);
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.22, 4), makeMat(0x3b2a1a)); cord.position.y = 0.11;
  const cage = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.2, 0.16), makeMat(0x3d3b4a)); cage.position.y = -0.08;
  const glow = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.15, 0.17), glowMat(0xffd27a)); glow.position.y = -0.08;
  lantern.add(cord, cage, glow);
  fx.add(lantern);
  const ll = new THREE.PointLight(0xffc773, 0.8, 6, 2); ll.position.set(1.15, 2.0, 0.5); fx.add(ll); state.nightLights.push(ll);
  // 새 쪽지 알림 📌
  const pin = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), applyCurveShader(new THREE.MeshBasicMaterial({ map: plazaCanvasTex(64, 64, (x2) => { x2.font = '48px sans-serif'; x2.textAlign = 'center'; x2.textBaseline = 'middle'; x2.fillText('📌', 32, 36); }), transparent: true, depthWrite: false })));
  pin.position.set(0, 3.15, 0.1); pin.visible = false;
  fx.add(pin);
  scene.add(fx);
  PLAZA.board = { c, ctx: c.getContext('2d'), tex, pin, lantern, face };
  PLAZA.dynamic.push(fx);
}
function wrapText(x, text, maxW, maxLines) {
  const out = []; let line = '';
  for (const ch of String(text)) {
    if (x.measureText(line + ch).width > maxW && line) { out.push(line); line = ''; if (out.length >= maxLines) break; }
    line += ch;
  }
  if (out.length < maxLines && line) out.push(line);
  if (out.length === maxLines && (out.join('').length < String(text).length)) out[maxLines - 1] = out[maxLines - 1].slice(0, -1) + '…';
  return out;
}
function drawBoardFace() {
  const B = PLAZA.board;
  const x = B.ctx, W = 512, H = 352;
  // 코르크판
  x.fillStyle = '#c99a64'; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 420; i++) { x.fillStyle = i % 3 ? 'rgba(120,80,40,0.18)' : 'rgba(255,230,190,0.18)'; x.fillRect((i * 151) % W, (i * 89) % H, 3, 2); }
  const pinAt = (px, py, col) => { x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.arc(px + 2, py + 3, 7, 0, 7); x.fill(); x.fillStyle = col; x.beginPath(); x.arc(px, py, 7, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.6)'; x.beginPath(); x.arc(px - 2, py - 2, 2.5, 0, 7); x.fill(); };
  const paper = (px, py, w, h, rot, col) => { x.save(); x.translate(px + w / 2, py + h / 2); x.rotate(rot); x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(-w / 2 + 4, -h / 2 + 5, w, h); x.fillStyle = col; x.fillRect(-w / 2, -h / 2, w, h); x.restore(); };
  // 제목 띠
  paper(14, 10, 230, 46, -0.02, '#fffaf0');
  x.fillStyle = '#5a3d2b'; x.font = 'bold 26px sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'left';
  x.fillText('🏝️ 섬 게시판', 28, 34);
  pinAt(30, 14, '#e05a4f');
  // 날짜 · 계절
  const d = state.day, S = SEASONS[seasonOf(d)];
  paper(262, 12, 236, 44, 0.02, '#fff3c4');
  x.fillStyle = '#5a3d2b'; x.font = 'bold 22px sans-serif'; x.textAlign = 'center';
  x.fillText(`${S.icon} ${S.name} ${seasonDay(d)}일째 · ${d}일차`, 380, 35);
  pinAt(480, 16, '#4f8ad9');
  // 날씨 예보 카드
  paper(14, 70, 170, 266, -0.015, '#ffffff');
  x.fillStyle = '#7a6550'; x.font = 'bold 18px sans-serif'; x.fillText('날씨 예보', 99, 92);
  [['오늘', d], ['내일', d + 1], ['모레', d + 2]].forEach(([lab, n], i) => {
    const I = WEATHER_INFO[weatherOf(n)];
    const yy = 130 + i * 70;
    x.fillStyle = i === 0 ? '#fff0c9' : '#f6f1e6'; x.fillRect(26, yy - 26, 146, 56);
    x.fillStyle = '#7a6550'; x.font = 'bold 16px sans-serif'; x.textAlign = 'left'; x.fillText(lab, 34, yy + 2);
    x.font = '30px sans-serif'; x.fillText(I.icon, 78, yy + 3);
    x.fillStyle = '#4b3a2a'; x.font = 'bold 16px sans-serif'; x.fillText(I.name + (isAfterRain(n) ? '🌈' : ''), 116, yy + 2);
  });
  x.textAlign = 'center';
  pinAt(99, 74, '#f2c94c');
  // 쪽지 (최근 4장)
  const notes = (state.boardNotes || []).slice(-4);
  const cols = ['#fff59d', '#ffd1dc', '#c8f0d6', '#cfe6ff'];
  const spots = [[200, 70], [352, 74], [200, 206], [352, 210]];
  if (!notes.length) {
    paper(214, 120, 270, 150, 0.03, '#fffaf0');
    x.fillStyle = '#7a6550'; x.font = 'bold 20px sans-serif';
    x.fillText('📌 E로 게시판을 열어', 349, 175);
    x.fillText('쪽지를 붙여 보세요', 349, 208);
    pinAt(349, 126, '#e05a4f');
  }
  notes.forEach((n, i) => {
    const [px, py] = spots[i];
    const rot = ((n.id * 37) % 7 - 3) * 0.012;
    paper(px, py, 142, 124, rot, n.by === 2 ? cols[(i + 1) % 4] : cols[i % 4 === 1 ? 0 : i % 4]);
    x.fillStyle = '#3b2a1a'; x.font = 'bold 18px sans-serif'; x.textAlign = 'left';
    wrapText(x, n.t, 122, 4).forEach((ln, k) => x.fillText(ln, px + 10, py + 28 + k * 23));
    x.fillStyle = n.by === 2 ? '#3f6fb5' : '#c0504d'; x.font = 'bold 14px sans-serif'; x.textAlign = 'right';
    x.fillText(`— ${n.by}P · ${n.d}일차`, px + 134, py + 114);
    x.textAlign = 'center';
    pinAt(px + 71, py + 8, n.by === 2 ? '#4f8ad9' : '#e05a4f');
  });
  B.tex.needsUpdate = true;
}
function tickBoardFace(dt) {
  const B = PLAZA.board;
  if (!B) return;
  PLAZA.boardT -= dt;
  if (PLAZA.boardT <= 0) {
    PLAZA.boardT = 1;
    const sig = state.day + '|' + JSON.stringify((state.boardNotes || []).slice(-4).map((n) => n.id));
    if (sig !== PLAZA.boardSig) { PLAZA.boardSig = sig; drawBoardFace(); }
    B.pin.visible = boardUnread() > 0;
  }
  if (B.pin.visible) { B.pin.position.y = 3.15 + Math.sin(performance.now() / 300) * 0.08; B.pin.lookAt(camera.position.x, B.pin.getWorldPosition(new THREE.Vector3()).y, camera.position.z); }
  B.lantern.rotation.z = Math.sin(performance.now() / 900) * 0.06;
  // 빛을 안 받는 그림이라 밤엔 직접 어둡게 (등불 아래라 살짝만)
  const dim = state.timeIndex === 2 ? 0.62 : state.timeIndex === 1 ? 0.88 : 1;
  const col = B.face.material.color;
  col.r += (dim - col.r) * Math.min(1, dt * 3); col.g = col.r; col.b = Math.min(1, col.r * 1.08);
}
