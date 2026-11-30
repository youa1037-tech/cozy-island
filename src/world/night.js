// ============================================================================
// [밤] 하늘 보기 · 달 위상 · 은하수 · 별자리 · 유성우와 소원 · 오로라
//      반딧불이 · 야광 조개 · 별의 조각 · 별자리 돗자리 · 망원경 · 밤에 빛나는 가구
//
//  - 게임 카메라는 땅을 내려다봐서 하늘이 거의 안 보임 → '하늘 보기' 시점(V · 🌌 버튼)에서 고개를 들어 봄
//    돗자리에 누우면 자동으로, 망원경은 별자리를 확대해서 봄
//  - 날마다 정해지는 밤(같은 날이면 두 기기가 같음): 유성우 밤 · 오로라 밤(맑은 가을·겨울) · 달 모양(8일 주기)
//  - 별똥별이 떨어질 때 E로 소원 → 다음 날 해변에 별의 조각 (state.daily.stars)
//  - 반딧불이는 강·연못 둘레(겨울 제외), 야광 조개는 밤의 해변에만. 잡은 것은 state.daily에 기록 → 온라인 동기화
// ============================================================================
const SKYN = { view: null, scope: 0, group: null, moon: null, moonGlow: null, moonPhase: -1, milky: null, aurora: null, auroraU: null,
  cons: null, consLines: null, labels: [], meteors: [], meteorT: 4, wishUntil: 0, flies: null, collect: null, notified: '', lookBlend: 0, fov: 42, panel: null, hint: null };
const NIGHT_GLOW_MATS = [];
function nightHash(day, salt) { let x = Math.sin(day * 127.1 + salt * 311.7) * 43758.5453; return x - Math.floor(x); }
function isNightNow() { return state.timeIndex === 2 && !title.on; }
function isOutdoors() { return !state.insideHouse && !state.insideMuseum && !state.insideShop; }
function clearSkyOn(day) { const w = weatherOf(day); return w === 'sun' || w === 'cloud'; }
function isShowerNight(day) { return clearSkyOn(day) && nightHash(day, 7) < 0.3; }
function isAuroraNight(day) { const s = seasonOf(day); return (s === 2 || s === 3) && weatherOf(day) === 'sun' && nightHash(day, 13) < 0.35; }
const MOON_NAMES = ['그믐달', '초승달', '상현달', '차오르는 달', '보름달', '기우는 달', '하현달', '그믐 무렵 달'];
function moonPhaseIdx(day) { return ((day % 8) + 8) % 8; }

// 하늘 돔 기준 방향 (az: 북쪽(-z)에서 동쪽(+x)으로, el: 지평선 위 각도)
function skyDir(az, el, R) {
  const a = az * Math.PI / 180, e = el * Math.PI / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(e) * R, Math.sin(e) * R, -Math.cos(a) * Math.cos(e) * R);
}
function faceCenter(mesh) {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(0, 0, 0), mesh.position, new THREE.Vector3(0, 1, 0));
  mesh.quaternion.setFromRotationMatrix(m);
}
function glowTexture(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, inner); g.addColorStop(1, outer);
  x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------- 별자리 (실제 별자리 모양을 단순하게)
const CONSTELLATIONS = [
  { name: '북두칠성', desc: '국자 모양 일곱 별. 국자 끝 두 별을 이어 다섯 배 가면 북극성이 있어요', stars: [[-40, 31], [-33, 29], [-27, 28], [-21, 30], [-18, 24], [-11, 25], [-12, 31]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { name: '카시오페이아', desc: '하늘에 쓴 W 모양 다섯 별. 북두칠성 반대편에 있어요', stars: [[10, 41], [14, 36], [18, 40], [22, 35], [26, 39]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { name: '백조자리', desc: '은하수 위를 날아가는 커다란 십자. 꼬리별이 데네브예요', stars: [[1, 24], [1, 19], [1, 14], [-5, 18], [7, 19], [1, 9]], lines: [[0, 1], [1, 2], [2, 5], [3, 1], [1, 4]] },
  { name: '거문고자리', desc: '작은 평행사변형과 아주 밝은 직녀성(베가)', stars: [[-8, 43], [-6, 39], [-3, 38], [-5, 35], [-8, 36]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 1]] },
  { name: '오리온자리', desc: '세 별이 나란히 놓인 허리띠가 보이는 겨울 별자리', stars: [[32, 27], [42, 26], [35, 20], [37, 19.5], [39, 19], [33, 12], [43, 13]], lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6]] }
];
function consCenter(c) {
  let a = 0, e = 0; c.stars.forEach(([x, y]) => { a += x; e += y; });
  return [a / c.stars.length, e / c.stars.length];
}

// ---------------------------------------------------------------- 하늘 물체 만들기 (하늘 돔에 붙임)
function buildNightSky() {
  if (SKYN.group || !skyDomeMesh) return;
  const g = new THREE.Group();
  SKYN.group = g;
  skyDomeMesh.add(g);
  const R = 132;
  // 은하수: 부드러운 구름 띠 + 촘촘한 작은 별
  {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 256;
    const x = c.getContext('2d'), rnd = sceneryRandom(808);
    for (let i = 0; i < 160; i++) {
      const px = rnd() * 1024, py = 128 + (rnd() - 0.5) * 120 * (0.4 + rnd() * 0.6), r = 30 + rnd() * 70;
      const gr = x.createRadialGradient(px, py, 0, px, py, r);
      const col = ['200,190,255', '170,200,255', '255,225,240'][i % 3];
      gr.addColorStop(0, `rgba(${col},0.10)`); gr.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    for (let i = 0; i < 2200; i++) {
      const px = rnd() * 1024, py = 128 + (rnd() + rnd() + rnd() - 1.5) * 70;
      x.globalAlpha = 0.25 + rnd() * 0.6; x.fillStyle = i % 5 ? '#fff8ea' : '#cde8ff';
      x.fillRect(px, py, rnd() < 0.1 ? 2 : 1, 1);
    }
    x.globalAlpha = 1;
    // 가운데 어두운 먼지띠
    for (let i = 0; i < 60; i++) {
      const px = rnd() * 1024, py = 128 + Math.sin(px / 90) * 10, r = 14 + rnd() * 22;
      const gr = x.createRadialGradient(px, py, 0, px, py, r);
      gr.addColorStop(0, 'rgba(0,0,0,0.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalCompositeOperation = 'destination-out'; x.fillStyle = gr; x.fillRect(px - r, py - r, r * 2, r * 2);
    }
    x.globalCompositeOperation = 'source-over';
    const m = new THREE.Mesh(new THREE.PlaneGeometry(200, 50), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0.8 }));
    m.position.copy(skyDir(0, 30, R)); faceCenter(m); m.rotateZ(0.55);
    g.add(m); SKYN.milky = m;
  }
  // 별자리: 밝은 별 + 선 (선은 하늘 보기 때만)
  {
    const pos = [], lpos = [];
    CONSTELLATIONS.forEach((c) => {
      const pts = c.stars.map(([az, el]) => skyDir(az, el, R - 2));
      pts.forEach((v) => pos.push(v.x, v.y, v.z));
      c.lines.forEach(([a, b]) => { lpos.push(pts[a].x, pts[a].y, pts[a].z, pts[b].x, pts[b].y, pts[b].z); });
    });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    SKYN.cons = new THREE.Points(sg, new THREE.PointsMaterial({ size: 9, sizeAttenuation: false, map: glowTexture('rgba(255,255,255,1)', 'rgba(170,210,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3));
    SKYN.consLines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    g.add(SKYN.cons, SKYN.consLines);
    CONSTELLATIONS.forEach((c) => {
      const el = document.createElement('div'); el.className = 'sky-label'; el.textContent = c.name; document.body.appendChild(el);
      const [az, e] = consCenter(c);
      SKYN.labels.push({ el, pos: skyDir(az, e - 4.5, R - 2) });
    });
  }
  // 달 (모양은 날짜마다)
  SKYN.moonGlow = new THREE.Mesh(new THREE.PlaneGeometry(26, 26), new THREE.MeshBasicMaterial({ map: glowTexture('rgba(255,246,214,0.45)', 'rgba(255,246,214,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  SKYN.moon = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }));
  SKYN.moonGlow.position.copy(skyDir(24, 20, R - 1)); SKYN.moon.position.copy(skyDir(24, 20, R - 3));
  faceCenter(SKYN.moonGlow); faceCenter(SKYN.moon);
  g.add(SKYN.moonGlow, SKYN.moon);
  // 오로라 커튼 (셰이더로 일렁임)
  SKYN.auroraU = { uTime: { value: 0 }, uA: { value: 0 } };
  SKYN.aurora = new THREE.Mesh(new THREE.PlaneGeometry(230, 44, 96, 4), new THREE.ShaderMaterial({
    uniforms: SKYN.auroraU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
    vertexShader: `uniform float uTime; varying vec2 vUv;
      void main() { vUv = uv; vec3 p = position;
        p.z += sin(p.x * 0.045 + uTime * 0.35) * 7.0 + sin(p.x * 0.11 - uTime * 0.6) * 2.5;
        p.y += sin(p.x * 0.03 + uTime * 0.2) * 3.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `uniform float uTime; uniform float uA; varying vec2 vUv;
      void main() {
        float rays = 0.55 + 0.45 * sin(vUv.x * 140.0 + sin(vUv.x * 9.0 + uTime * 0.7) * 3.0 + uTime * 0.9);
        float band = 0.6 + 0.4 * sin(vUv.x * 18.0 - uTime * 0.4);
        vec3 col = mix(vec3(0.25, 1.0, 0.55), vec3(0.65, 0.35, 1.0), smoothstep(0.25, 0.95, vUv.y));
        float a = smoothstep(0.0, 0.18, vUv.y) * pow(1.0 - vUv.y, 1.3) * rays * band * uA;
        gl_FragColor = vec4(col * a, a);
      }`
  }));
  SKYN.aurora.position.copy(skyDir(0, 15, R - 6)); faceCenter(SKYN.aurora);
  g.add(SKYN.aurora);
  // 별똥별 (3개를 돌려 씀)
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: { uA: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform float uA; varying vec2 vUv;
        void main() { float w = 1.0 - smoothstep(0.0, 0.5, abs(vUv.y - 0.5) * (1.4 - vUv.x * 0.6));
          float a = (pow(vUv.x, 2.2) * w + smoothstep(0.9, 1.0, vUv.x) * w * 0.8) * uA; gl_FragColor = vec4(vec3(0.9, 0.96, 1.0) * a, a); }`
    }));
    m.scale.set(18, 0.5, 1); m.visible = false;
    g.add(m);
    SKYN.meteors.push({ m, t: -1, dir: new THREE.Vector3() });
  }
  g.visible = false;
}
function moonTexture(phase) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const x = c.getContext('2d'), r = 54, cx = 64;
  x.fillStyle = 'rgba(70,80,120,0.55)'; x.beginPath(); x.arc(cx, cx, r, 0, Math.PI * 2); x.fill();
  const f = phase / 8, k = Math.cos(2 * Math.PI * f), waxing = f < 0.5;
  if (phase !== 0) {
    x.save();
    if (!waxing) { x.translate(128, 0); x.scale(-1, 1); }
    x.fillStyle = '#fff6d6';
    x.beginPath();
    x.arc(cx, cx, r, -Math.PI / 2, Math.PI / 2, false);
    x.ellipse(cx, cx, Math.max(0.01, Math.abs(k) * r), r, 0, Math.PI / 2, -Math.PI / 2, k > 0);
    x.fill();
    x.restore();
  }
  // 바다(어두운 무늬)
  x.globalCompositeOperation = 'source-atop';
  x.fillStyle = 'rgba(190,180,150,0.35)';
  [[50, 50, 12], [76, 60, 9], [60, 82, 10]].forEach(([a, b, s]) => { x.beginPath(); x.arc(a, b, s, 0, Math.PI * 2); x.fill(); });
  return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------- 하늘 보기 시점
function setSkyView(mode) {
  if (mode && !(isOutdoors() && isNightNow())) { showToast('🌌 하늘은 밤에 밖에서 볼 수 있어요'); return; }
  SKYN.view = mode;
  if (mode === 'scope') SKYN.scope = SKYN.scope % CONSTELLATIONS.length;
  renderSkyPanel();
}
function skyViewCamera(dt) {
  const p = players[(isOnline() ? LOCAL_PID : 1) - 1];
  // 돗자리에 누우면 자동으로 하늘 보기
  if (p && p.sit && p.sit.lie && p.sit.furn && p.sit.furn.type === 'picnic_mat' && isNightNow() && isOutdoors()) { if (SKYN.view !== 'mat') { SKYN.view = 'mat'; renderSkyPanel(); } }
  else if (SKYN.view === 'mat') { SKYN.view = null; renderSkyPanel(); }
  if (SKYN.view && (!isNightNow() || !isOutdoors())) { SKYN.view = null; renderSkyPanel(); }
  const want = SKYN.view === 'scope' ? 20 : 42;
  if (Math.abs(camera.fov - want) > 0.05) { camera.fov += (want - camera.fov) * Math.min(1, dt * 4); camera.updateProjectionMatrix(); }
  if (!SKYN.view || !p) return;
  const gy = groundHeightAt(p.x, p.z);
  const k = Math.min(1, dt * 3);
  if (SKYN.view === 'scope') {
    const c = CONSTELLATIONS[SKYN.scope], [az, el] = consCenter(c);
    const d = skyDir(az, el, 140);
    camera.position.lerp(_camGoal.set(p.x, gy + 1.9, p.z + 0.6), k);
    camera.lookAt(camTargetUniform.value.x + d.x, d.y, camTargetUniform.value.z + d.z);
  } else {
    const lying = SKYN.view === 'mat';
    camera.position.lerp(_camGoal.set(p.x, gy + (lying ? 1.2 : 2.1), p.z + (lying ? 1.6 : 2.6)), k);
    camera.lookAt(p.x, gy + 34, p.z - 80);
  }
}

// ---------------------------------------------------------------- 별똥별 · 소원
function spawnMeteor() {
  const M = SKYN.meteors.find((q) => q.t < 0);
  if (!M) return;
  const az = (Math.random() * 2 - 1) * 45, el = 12 + Math.random() * 26;
  M.m.position.copy(skyDir(az, el, 128));
  faceCenter(M.m);
  M.m.rotateZ(Math.random() < 0.5 ? -0.5 : Math.PI + 0.5);
  M.dir.set(1, 0, 0).applyQuaternion(M.m.quaternion);
  M.t = 0; M.m.visible = true;
  SKYN.wishUntil = performance.now() + 1700;
}
function canWish() {
  const d = state.daily;
  return !!SKYN.view && performance.now() < SKYN.wishUntil && isNightNow() && isOutdoors() && d && (d.wishes || 0) < 5;
}
function tryWishAction(p) {
  if (!canWish()) return false;
  SKYN.wishUntil = 0;
  ((typeof NET !== 'undefined' && NET.orig && NET.orig.setBubble) || setBubble)(p.id, '🌠', 2);
  if (isGuest()) { netRpc('wish', []); showToast('🌠 소원을 빌었어요! 내일 해변을 살펴봐요'); return true; }
  makeWish(p.id);
  return true;
}
function makeWish(pid) {
  const d = state.daily;
  if (!d || (d.wishes || 0) >= 5) return;
  d.wishes = (d.wishes || 0) + 1;
  statInc('wishes');
  SFX.bell();
  showToast(`🌠 ${state.coop ? pid + 'P가 ' : ''}소원을 빌었어요! 내일 해변을 살펴봐요 (오늘 밤 ${d.wishes}/5)`);
  saveGame();
}
// 해변 빈자리 (집 안에서 잠들어 날이 바뀌어도 맞게 동작하도록 isBlocked 대신 직접 검사)
function beachSpotOK(x, z) {
  if (isWater(x, z) || isOnPier(x, z)) return false;
  for (const c of circleColliders) if (!c.off && dist2D(x, z, c.x, c.z) < c.r + 0.5) return false;
  for (const b of boxColliders) if (Math.abs(x - b.x) < b.hw + 0.5 && Math.abs(z - b.z) < b.hd + 0.5) return false;
  return true;
}
// 다음 날 아침: 소원 수만큼 해변에 별의 조각 (dailyNewDay에서 부름)
function nightNewDay(d) {
  const prev = state.day - 1, n = Math.min(6, (d.wishes || 0) + (d.wishes && isShowerNight(prev) ? 1 : 0));
  d.wishes = 0;
  d.flies = [];
  d.stars = [];
  const rnd = dayRand(state.day, 91);
  for (let k = 0; k < 80 && d.stars.length < n; k++) {
    const x = -33 + rnd() * 66, z = 25.6 + rnd() * 2.4;
    if (Math.abs(x - RIVER_MOUTH_X) < 6 || !beachSpotOK(x, z)) continue;
    if (d.stars.some((s) => dist2D(s.x, s.z, x, z) < 2)) continue;
    d.stars.push({ x: +x.toFixed(2), z: +z.toFixed(2) });
  }
  // 야광 조개: 밤에만 보이는 2~3개
  d.glow = [];
  const r2 = dayRand(state.day, 97);
  for (let k = 0; k < 60 && d.glow.length < 2 + (state.day % 2); k++) {
    const x = -34 + r2() * 68, z = 26 + r2() * 2.2;
    if (Math.abs(x - RIVER_MOUTH_X) < 6 || !beachSpotOK(x, z)) continue;
    if (d.glow.some((s) => dist2D(s.x, s.z, x, z) < 3) || d.stars.some((s) => dist2D(s.x, s.z, x, z) < 1.5)) continue;
    d.glow.push({ x: +x.toFixed(2), z: +z.toFixed(2) });
  }
}

// ---------------------------------------------------------------- 반딧불이 · 별의 조각 · 야광 조개
const FLY_ANCHORS = [];
function initFireflyAnchors() {
  if (FLY_ANCHORS.length) return;
  [-24, -15, -3, 3, 9, 17, 21].forEach((z, i) => {
    const hw = riverHalfWidth(z) + 0.9, side = i % 2 ? 1 : -1;
    FLY_ANCHORS.push({ x: riverCenterX(z) + side * hw, z });
  });
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    FLY_ANCHORS.push({ x: POND.x + Math.cos(a) * (POND.rx + 1), z: POND.z + Math.sin(a) * (POND.rz + 1) });
  }
}
function fireflyPos(i, t) {
  const A = FLY_ANCHORS[i];
  return [A.x + Math.sin(t * 0.55 + i * 1.7) * 1.1, A.z + Math.cos(t * 0.47 + i * 2.3) * 1.1, 0.9 + Math.sin(t * 1.3 + i) * 0.35];
}
function firefliesOut() { return isNightNow() && isOutdoors() && landscapeSeason() !== 3; }
function nightTarget(p) {
  const d = state.daily;
  if (!d || !isOutdoors()) return null;
  for (let i = 0; i < (d.stars || []).length; i++) { const s = d.stars[i]; if (dist2D(p.x, p.z, s.x, s.z) < 1.3) return { kind: 'star', i, label: '⭐ 별의 조각 줍기' }; }
  if (isNightNow()) {
    for (let i = 0; i < (d.glow || []).length; i++) { const s = d.glow[i]; if (dist2D(p.x, p.z, s.x, s.z) < 1.3) return { kind: 'glow', i, label: '✨ 야광 조개 줍기' }; }
  }
  if (firefliesOut()) {
    const t = Date.now() / 1000;
    for (let i = 0; i < FLY_ANCHORS.length; i++) {
      if ((d.flies || []).includes(i)) continue;
      const [x, z] = fireflyPos(i, t);
      if (dist2D(p.x, p.z, x, z) < 1.5) return { kind: 'fly', i, label: '✨ 반딧불이 잡기' };
    }
  }
  return null;
}
function performNight(p, t) {
  const d = state.daily;
  bondTogether(p);
  p.swingTimer = 0.24;
  if (t.kind === 'star') {
    const s = d.stars.splice(t.i, 1)[0];
    addHarvestItem(RES.star.id, RES.star.name, RES.star.icon, RES.star.price);
    SFX.catchFish(); spawnBurst(s.x, groundHeightAt(s.x, s.z) + 0.4, s.z, 0xffe680, 12);
    showToast('⭐ 별의 조각을 주웠어요! 상점에 팔거나 별 가구 재료로 써요');
  } else if (t.kind === 'glow') {
    const s = d.glow.splice(t.i, 1)[0];
    addHarvestItem(RES.glowshell.id, RES.glowshell.name, RES.glowshell.icon, RES.glowshell.price);
    SFX.pickup(); spawnBurst(s.x, groundHeightAt(s.x, s.z) + 0.3, s.z, 0x8ff3ff, 10);
    showToast('✨ 달빛에 반짝이는 야광 조개를 주웠어요!');
  } else if (t.kind === 'fly') {
    if (!d.flies) d.flies = [];
    if (d.flies.includes(t.i)) return;
    d.flies.push(t.i);
    addHarvestItem(RES.firefly.id, RES.firefly.name, RES.firefly.icon, RES.firefly.price);
    SFX.pluck(); spawnBurst(p.x, groundHeightAt(p.x, p.z) + 1, p.z, 0xfff27a, 8);
    showToast('✨ 반딧불이를 잡았어요! 주머니에서 병에 담으면 조명이 돼요');
  }
  rebuildNightCollectibles(); renderSubBar(); saveGame();
}
// 반딧불이 병 만들기 (주머니 → 가구)
function jarFirefly() {
  if (isGuest()) { netRpc('jar', []); return; }
  const it = state.inventory.harvest[RES.firefly.id];
  if (!it || it.count <= 0) return;
  it.count -= 1;
  state.inventory.furniture.firefly_jar = (state.inventory.furniture.firefly_jar || 0) + 1;
  SFX.place(); renderSubBar(); saveGame();
  showToast('🫙 반딧불이 병을 만들었어요! 가구로 놓으면 은은하게 빛나요');
}
function rebuildNightCollectibles() {
  if (!SKYN.collect) { SKYN.collect = new THREE.Group(); scene.add(SKYN.collect); }
  const g = SKYN.collect;
  while (g.children.length) { const c = g.children.pop(); disposeGeometries(c); }
  const d = state.daily;
  if (!d) return;
  const starMat = glowMat(0xffd84a), shellMat = glowMat(0x8ff3ff);
  (d.stars || []).forEach((s) => {
    const m = new THREE.Mesh(starGeometry(0.28, 0.12, 0.1), starMat);
    m.position.set(s.x, treeGroundY(s.x, s.z) + 0.35, s.z); m.userData.spin = true;
    g.add(m);
  });
  (d.glow || []).forEach((s) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), shellMat);
    m.scale.set(1, 0.6, 0.85); m.position.set(s.x, treeGroundY(s.x, s.z) + 0.02, s.z); m.userData.nightOnly = true;
    g.add(m);
  });
}
function starGeometry(R, r, depth) {
  const sh = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r : R;
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr;
    if (i) sh.lineTo(x, y); else sh.moveTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
  geo.center();
  return geo;
}

// ---------------------------------------------------------------- 밤에 빛나는 가구 재질
function glowMat(color) {
  let m = NIGHT_GLOW_MATS.find((x) => x.userData.glow === color);
  if (!m) {
    m = applyCurveShader(new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: 0.25 }));
    m.userData.glow = color;
    NIGHT_GLOW_MATS.push(m);
  }
  return m;
}
function nightGlowLevel() { return state.insideHouse ? 0.9 : state.timeIndex === 2 ? 1 : state.timeIndex === 1 ? 0.6 : 0.22; }

// ---------------------------------------------------------------- 망원경 · 돗자리
function telescopeNear(p) {
  if (!isOutdoors()) return null;
  return state.placedFurniture.find((f) => f.type === 'telescope' && dist2D(p.x, p.z, f.x, f.z) < 2.2) || null;
}
function telescopePrompt(p) { return telescopeNear(p) ? (isNightNow() ? '🔭 망원경으로 별자리 보기' : '🔭 망원경 (밤에 별이 보여요)') : ''; }
function tryTelescopeAction(p) {
  if (!telescopeNear(p)) return false;
  if (!isNightNow()) { showToast('🔭 밤이 되면 별자리를 볼 수 있어요'); return true; }
  setSkyView('scope');
  return true;
}

// ---------------------------------------------------------------- 매 프레임
function tickNight(dt, elapsed) {
  if (!SKYN.group) buildNightSky();
  if (!SKYN.group) return;
  initFireflyAnchors();
  const night = isNightNow() && isOutdoors();
  SKYN.group.visible = night;
  // 밤에 빛나는 가구
  const lv = nightGlowLevel();
  NIGHT_GLOW_MATS.forEach((m) => { m.emissiveIntensity = lv; });
  if (night) {
    const ph = moonPhaseIdx(state.day);
    if (ph !== SKYN.moonPhase) { SKYN.moonPhase = ph; if (SKYN.moon.material.map) SKYN.moon.material.map.dispose(); SKYN.moon.material.map = moonTexture(ph); SKYN.moon.material.needsUpdate = true; }
    SKYN.moonGlow.material.opacity = ph === 0 ? 0.15 : 0.35 + 0.65 * (1 - Math.abs(ph - 4) / 4);
    const clear = clearSkyOn(state.day);
    SKYN.milky.visible = clear;
    SKYN.cons.visible = clear;
    SKYN.consLines.visible = clear && !!SKYN.view;
    // 오로라
    const aur = isAuroraNight(state.day);
    SKYN.auroraU.uTime.value = elapsed;
    SKYN.auroraU.uA.value += ((aur ? 1 : 0) - SKYN.auroraU.uA.value) * Math.min(1, dt * 0.8);
    SKYN.aurora.visible = SKYN.auroraU.uA.value > 0.01;
    // 별똥별
    if (clear) {
      SKYN.meteorT -= dt;
      if (SKYN.meteorT <= 0) { spawnMeteor(); SKYN.meteorT = isShowerNight(state.day) ? 1.5 + Math.random() * 3 : 7 + Math.random() * 12; }
    }
    // 밤이 시작되면 한 번 알림
    const key = state.day + ':' + state.timeIndex;
    if (SKYN.notified !== key) {
      SKYN.notified = key;
      const notes = [`🌙 오늘 밤은 ${MOON_NAMES[ph]}`];
      if (isShowerNight(state.day)) notes.push('🌠 유성우가 쏟아지는 밤! 하늘을 보면서 별똥별에 E로 소원을 빌어요');
      if (aur) notes.push('🌌 북쪽 하늘에 오로라가 떴어요');
      if (landscapeSeason() !== 3) notes.push('✨ 강가에 반딧불이가 날아요');
      showToast(notes.join(' · ') + ' (V로 하늘 보기)');
    }
  }
  SKYN.meteors.forEach((M) => {
    if (M.t < 0) return;
    M.t += dt;
    M.m.position.addScaledVector(M.dir, 30 * dt);
    M.m.material.uniforms.uA.value = Math.sin(Math.PI * Math.min(1, M.t / 0.9));
    if (M.t >= 0.9 || !night) { M.t = -1; M.m.visible = false; }
  });
  // 반딧불이
  if (!SKYN.flies) {
    SKYN.flies = new THREE.Group();
    const tex = glowTexture('rgba(255,245,140,1)', 'rgba(255,230,90,0)');
    FLY_ANCHORS.forEach(() => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
      sp.scale.set(0.45, 0.45, 1);
      SKYN.flies.add(sp);
    });
    scene.add(SKYN.flies);
  }
  const fliesOn = firefliesOut();
  SKYN.flies.visible = fliesOn;
  if (fliesOn) {
    const t = Date.now() / 1000, caught = (state.daily && state.daily.flies) || [];
    SKYN.flies.children.forEach((sp, i) => {
      const [x, z, h] = fireflyPos(i, t);
      sp.visible = !caught.includes(i);
      const dzc = z - camTargetUniform.value.z;
      sp.position.set(x, groundHeightAt(x, z) + h - curveUniform.value * 0.0072 * dzc * dzc, z);
      const blink = 0.35 + 0.65 * Math.max(0, Math.sin(t * 2.3 + i * 1.9));
      sp.material.opacity = blink;
    });
  }
  // 별의 조각 빙글 · 야광 조개는 밤에만
  if (SKYN.collect) SKYN.collect.children.forEach((m) => {
    if (m.userData.spin) { m.rotation.y = elapsed * 1.5; m.position.y += Math.sin(elapsed * 3) * 0.002; }
    if (m.userData.nightOnly) m.visible = isNightNow();
  });
  // 모닥불·랜턴 불꽃
  const fireOn = state.timeIndex >= 1 || state.insideHouse;
  const flick = (o) => { if (o.userData.flame) { o.visible = fireOn; if (fireOn) o.scale.set(1 + Math.sin(elapsed * 17 + o.id) * 0.08, 1 + Math.sin(elapsed * 11 + o.id) * 0.18, 1); } };
  state.placedFurniture.forEach((f) => { if (f.mesh && (f.type === 'campfire' || f.type === 'star_lantern')) f.mesh.traverse(flick); });
  if (state.insideHouse) (state.houses[state.insideHouse].furniture || []).forEach((f) => { if (f.mesh && (f.type === 'campfire' || f.type === 'star_lantern')) f.mesh.traverse(flick); });
  // 별자리 이름 (하늘 보기 때만)
  const showLabels = night && !!SKYN.view && clearSkyOn(state.day);
  SKYN.labels.forEach((L, i) => {
    if (!showLabels || (SKYN.view === 'scope' && i !== SKYN.scope)) { L.el.style.display = 'none'; return; }
    const v = L.pos.clone().add(skyDomeMesh.position).project(camera);
    if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) { L.el.style.display = 'none'; return; }
    const cv = renderer.domElement.getBoundingClientRect();
    L.el.style.display = 'block';
    L.el.style.transform = `translate(${(v.x * 0.5 + 0.5) * cv.width + cv.left}px, ${(-v.y * 0.5 + 0.5) * cv.height + cv.top}px) translate(-50%, 0)`;
  });
  // 소원 안내
  if (SKYN.hint) {
    const w = canWish();
    SKYN.hint.style.display = w ? 'block' : 'none';
  }
  // 하늘 보기 버튼은 밤에 밖에서만
  const sb = document.getElementById('btn-sky');
  if (sb) sb.style.display = night ? '' : 'none';
  // 걸으면 하늘 보기 끝
  const lp = players[(isOnline() ? LOCAL_PID : 1) - 1];
  if (SKYN.view === 'look' && lp && lp.wasMoving) { SKYN.view = null; renderSkyPanel(); }
}
function renderSkyPanel() {
  const P = SKYN.panel;
  if (!P) return;
  if (!SKYN.view) { P.style.display = 'none'; return; }
  P.style.display = 'block';
  P.innerHTML = '';
  const ph = moonPhaseIdx(state.day);
  const line = (txt, cls) => { const d = document.createElement('div'); if (cls) d.className = cls; d.textContent = txt; P.appendChild(d); };
  if (SKYN.view === 'scope') {
    const c = CONSTELLATIONS[SKYN.scope];
    line(`🔭 ${c.name}`, 'sky-title');
    line(c.desc);
    const row = document.createElement('div'); row.className = 'sky-row';
    const btn = (t, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.addEventListener('click', fn); row.appendChild(b); };
    btn('◀', () => { SKYN.scope = (SKYN.scope + CONSTELLATIONS.length - 1) % CONSTELLATIONS.length; renderSkyPanel(); });
    btn('▶', () => { SKYN.scope = (SKYN.scope + 1) % CONSTELLATIONS.length; renderSkyPanel(); });
    btn('✕ 그만 보기', () => setSkyView(null));
    P.appendChild(row);
    line('◀ ▶ (A/D)로 다른 별자리 · E로 그만 보기', 'sky-small');
  } else {
    line(`🌌 ${SKYN.view === 'mat' ? '돗자리에 누워 ' : ''}밤하늘 · ${MOON_NAMES[ph]}${isShowerNight(state.day) ? ' · 🌠 유성우' : ''}${isAuroraNight(state.day) ? ' · 🌌 오로라' : ''}`, 'sky-title');
    if (!clearSkyOn(state.day)) line('오늘은 구름이 끼어 별이 잘 안 보여요');
    line(SKYN.view === 'mat' ? '별똥별이 떨어지면 E로 소원 · 일어나면 끝' : '별똥별이 떨어지면 E로 소원 · 움직이거나 V로 끝', 'sky-small');
  }
}
function skyViewKey(k) {
  if (SKYN.view !== 'scope') return false;
  if (k === 'a' || k === 'arrowleft') { SKYN.scope = (SKYN.scope + CONSTELLATIONS.length - 1) % CONSTELLATIONS.length; renderSkyPanel(); return true; }
  if (k === 'd' || k === 'arrowright') { SKYN.scope = (SKYN.scope + 1) % CONSTELLATIONS.length; renderSkyPanel(); return true; }
  if (k === 'e' || k === 'escape' || k === ' ' || k === 'enter' || k === 'v') { setSkyView(null); return true; }
  return true; // 망원경을 보는 동안엔 다른 키 무시
}
function bindNightUI() {
  SKYN.panel = document.getElementById('sky-panel');
  SKYN.hint = document.getElementById('sky-hint');
  document.getElementById('btn-sky').addEventListener('click', () => setSkyView(SKYN.view ? null : 'look'));
  SKYN.hint.addEventListener('click', () => { const p = players[(isOnline() ? LOCAL_PID : 1) - 1]; if (p) tryWishAction(p); });
}
