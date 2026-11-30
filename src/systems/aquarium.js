// ============================================================================
// [수족관] 박물관 '물고기 전시실' — 어두운 관람실 + 빛나는 큰 수조 2개 + 헤엄치는 물고기
//
//  분위기(1단계)
//   - 방은 어두운 남색, 수조가 스스로 빛나는 주 광원 (실시간 조명은 늘리지 않음)
//   - 수조 바닥·관람실 바닥에 일렁이는 물결 빛 무늬(저해상도 캔버스 한 장을 두 겹으로 흘림)
//   - 위에서 내려오는 빛기둥, 유리 반사 띠, 어두운 금속 테두리, 바위 틈 기포
//  헤엄(2단계)
//   - 물고기 정보(크기 cls, 사는 곳 zones)로 행동을 자동으로 정함
//     작은 물고기 → 무리 / 큰 물고기 → 가운데 깊이 느리게 순회 / 메기·넙치·뱀장어 → 바닥 / 오징어·산갈치 → 제자리 맴돌기
//   - 꼬리는 속도에 맞춰 살랑, 방향 틀 때 몸이 기울고, 유리벽 앞에서 미리 부드럽게 돌아섬
//   - 모든 움직임은 dt 기준 (느린 화면에서도 끊기지 않게)
//  수조 좌표: 방 기준(MUSEUM_ORIGIN) 뒤쪽 벽에 붙은 두 수조. 왼쪽 민물, 오른쪽 바다.
// ============================================================================
const AQ_ROOM = { hx: 10.2, zBack: -7.0, zFront: 6.2 };
const AQ_TANKS = [
  { id: 'fresh', x0: -9.6, x1: -0.7, z0: -6.7, z1: -2.7, y0: 0.6, y1: 4.0, top: 0x4fd6c8, bot: 0x0d4a5e, sand: 0x9c8e6c },
  { id: 'sea', x0: 0.7, x1: 9.6, z0: -6.7, z1: -2.7, y0: 0.6, y1: 4.0, top: 0x4fb6ff, bot: 0x0b2a66, sand: 0xa8997a },
];
const AQ = { fish: [], bubbles: [], rays: [], caustics: [], tex: null, t: 0 };
const AQ_BOTTOM = new Set(['catfish', 'flounder']);
const AQ_SLITHER = new Set(['eel']);
const AQ_HOVER = new Set(['squid', 'oarfish']);

function aqTankFor(sp) { return sp.zones.includes('river') || sp.zones.includes('pond') ? AQ_TANKS[0] : AQ_TANKS[1]; }
function aqLen(sp) { return [0, 0.32, 0.46, 0.62, 0.78, 0.95, 1.3][sp.cls] || 0.6; }

// ---------------------------------------------------------------- 물결 빛 무늬 (타일되는 보로노이 가장자리)
function aqCausticTex() {
  if (AQ.tex) return AQ.tex;
  const N = 64, c = document.createElement('canvas'); c.width = c.height = N;
  const g = c.getContext('2d'), img = g.createImageData(N, N);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const pts = []; for (let i = 0; i < 14; i++) pts.push([rnd() * N, rnd() * N]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let d1 = 1e9, d2 = 1e9;
    pts.forEach(([px, py]) => {
      for (let ox = -N; ox <= N; ox += N) for (let oy = -N; oy <= N; oy += N) {
        const d = Math.hypot(x - px - ox, y - py - oy);
        if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d;
      }
    });
    const e = Math.max(0, 1 - (d2 - d1) / 3.2);
    const i = (y * N + x) * 4;
    img.data[i] = 220; img.data[i + 1] = 250; img.data[i + 2] = 255; img.data[i + 3] = Math.round(e * e * 255);
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter;
  AQ.tex = t;
  return t;
}
function aqGradTex(top, bot) {
  const c = document.createElement('canvas'); c.width = 4; c.height = 64;
  const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 64);
  gr.addColorStop(0, '#' + top.toString(16).padStart(6, '0'));
  gr.addColorStop(1, '#' + bot.toString(16).padStart(6, '0'));
  g.fillStyle = gr; g.fillRect(0, 0, 4, 64);
  return new THREE.CanvasTexture(c);
}
function aqCausticPlane(w, d, x, y, z, rep, opacity, group) {
  const tex = aqCausticTex();
  [0, 1].forEach((k) => {
    const t = tex.clone(); t.needsUpdate = true;
    t.repeat.set(rep * w / 4 * (k ? 1.3 : 1), rep * d / 4 * (k ? 1.3 : 1));
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: opacity * (k ? 0.7 : 1), blending: THREE.AdditiveBlending, depthWrite: false, color: k ? 0x9fe8ff : 0xffffff }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, y + k * 0.002, z);
    group.add(m);
    AQ.caustics.push({ t, vx: k ? -0.045 : 0.06, vz: k ? 0.035 : -0.05, m, base: m.material.opacity });
  });
}

// ---------------------------------------------------------------- 방 짓기 (buildMuseumInterior의 fish 방에서 부름)
function buildAquariumRoom(group) {
  AQ.fish = []; AQ.bubbles = []; AQ.rays = []; AQ.caustics = [];
  const L = (c, o) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const B = (c, o) => new THREE.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  const W = AQ_ROOM.hx * 2, D = AQ_ROOM.zFront - AQ_ROOM.zBack;
  // 바닥 · 벽 (어둡게)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, D), L(0x1c2638, { map: landscapeTexture('fieldstone', 5, 4) }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = (AQ_ROOM.zFront + AQ_ROOM.zBack) / 2;
  group.add(floor);
  const wallM = L(0x0f1a2e, { map: landscapeTexture('siding', 2, 1) });
  const back = new THREE.Mesh(new THREE.BoxGeometry(W + 0.4, 5.4, 0.4), wallM); back.position.set(0, 2.7, AQ_ROOM.zBack - 0.2);
  const lw = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.4, D), wallM); lw.position.set(-AQ_ROOM.hx - 0.2, 2.7, floor.position.z);
  const rw = lw.clone(); rw.position.x = AQ_ROOM.hx + 0.2;
  group.add(back, lw, rw);
  const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 8.4), L(0x1f4f6e)); carpet.position.set(0, 0.02, 1.6); group.add(carpet);
  // 관람실 바닥 앞쪽에 비치는 물결 빛
  aqCausticPlane(W - 1, 3.6, 0, 0.045, -0.4, 1.2, 0.3, group);
  // 낮은 관람 난간 (수조 앞)
  const rail = L(0x2b3446);
  [[-5.15, 8.6], [5.15, 8.6]].forEach(([x, w]) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, 0.1), rail); r.position.set(x, 0.75, -2.05); group.add(r);
    for (let i = 0; i <= 4; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.75, 0.08), rail); p.position.set(x - w / 2 + (i / 4) * w, 0.37, -2.05); group.add(p); }
  });
  AQ_TANKS.forEach((T) => buildAquaTank(group, T, L, B));
  // 물고기 넣기
  const donated = MUSEUM_CATALOG.filter((m) => m.cat === 'fish' && state.museumDonations[m.key]);
  donated.forEach((m) => {
    const sp = FISH_LIST.find((s) => 'fish_' + s.id === m.key);
    if (!sp) return;
    const T = aqTankFor(sp);
    const n = sp.cls === 1 ? 5 : sp.cls === 2 ? 3 : 1;
    let leader = null;
    for (let i = 0; i < n; i++) {
      const f = aqMakeFish(sp, T, leader, i);
      group.add(f.mesh);
      AQ.fish.push(f);
      if (!leader) leader = f;
    }
  });
}
function buildAquaTank(group, T, L, B) {
  const w = T.x1 - T.x0, d = T.z1 - T.z0, h = T.y1 - T.y0, cx = (T.x0 + T.x1) / 2, cz = (T.z0 + T.z1) / 2;
  T.cx = cx; T.cz = cz;
  // 받침장
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, T.y0, d + 0.3), L(0x3a2c22)); base.position.set(cx, T.y0 / 2, cz); group.add(base);
  // 물 (뒷면·옆면은 빛나는 그라데이션)
  const grad = aqGradTex(T.top, T.bot);
  const backP = new THREE.Mesh(new THREE.PlaneGeometry(w, h), B(0xffffff, { map: grad })); backP.position.set(cx, T.y0 + h / 2, T.z0 + 0.01); group.add(backP);
  [-1, 1].forEach((s) => { const sp = new THREE.Mesh(new THREE.PlaneGeometry(d, h), B(0xffffff, { map: grad })); sp.rotation.y = -s * Math.PI / 2; sp.position.set(s < 0 ? T.x0 + 0.01 : T.x1 - 0.01, T.y0 + h / 2, cz); group.add(sp); });
  // 모래 + 물결 빛
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(w, d), L(T.sand, { emissive: 0x16324a })); sand.rotation.x = -Math.PI / 2; sand.position.set(cx, T.y0 + 0.01, cz); group.add(sand);
  aqCausticPlane(w, d, cx, T.y0 + 0.03, cz, 1.6, 0.32, group);
  // 바위 · 자갈 (기포가 나오는 자리)
  T.vents = [];
  let seed = T.id === 'sea' ? 91 : 37;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const rockM = L(T.id === 'sea' ? 0x6f7f96 : 0x6d7a64, { flatShading: true, emissive: 0x0c2236 });
  for (let i = 0; i < 6; i++) {
    const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + rnd() * 0.38, 0), rockM);
    const x = T.x0 + 0.6 + rnd() * (w - 1.2), z = T.z0 + 0.35 + rnd() * (d * 0.55);
    r.position.set(x, T.y0 + 0.12, z); r.scale.y = 0.65; r.rotation.set(rnd(), rnd() * 6, 0); group.add(r);
    if (i % 2 === 0) T.vents.push([x, z]);
  }
  for (let i = 0; i < 18; i++) { const p = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05 + rnd() * 0.05, 0), rockM); p.position.set(T.x0 + 0.3 + rnd() * (w - 0.6), T.y0 + 0.03, T.z0 + 0.2 + rnd() * (d - 0.4)); group.add(p); }
  // 물 표면 (위쪽, 물결 빛)
  const surf = new THREE.Mesh(new THREE.PlaneGeometry(w, d), B(0x9ff2ff, { transparent: true, opacity: 0.18, depthWrite: false }));
  surf.rotation.x = -Math.PI / 2; surf.position.set(cx, T.y1 - 0.05, cz); group.add(surf);
  aqCausticPlane(w, d, cx, T.y1 - 0.04, cz, 1.2, 0.25, group);
  // 빛기둥
  for (let i = 0; i < 4; i++) {
    const ray = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.75, h, 8, 1, true), B(0xcff8ff, { transparent: true, opacity: 0.07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    ray.position.set(T.x0 + (i + 0.6) * (w / 4.2), T.y0 + h / 2, cz - 0.2); ray.rotation.z = 0.12 - i * 0.06; ray.scale.z = 0.55;
    group.add(ray); AQ.rays.push({ m: ray, ph: i * 1.7 + (T.id === 'sea' ? 0.8 : 0) });
  }
  // 앞 유리 + 반사 띠
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(w, h), B(0xbfefff, { transparent: true, opacity: 0.09, depthWrite: false }));
  glass.position.set(cx, T.y0 + h / 2, T.z1); group.add(glass);
  [[-0.32, 0.22, 0.16], [-0.18, 0.08, 0.1], [0.3, 0.14, 0.08]].forEach(([fx, ww, op]) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(ww * w * 0.25, h * 1.15), B(0xffffff, { transparent: true, opacity: op, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.set(cx + fx * w, T.y0 + h / 2, T.z1 + 0.01); s.rotation.z = -0.45; s.scale.y = 0.85; group.add(s);
  });
  // 어두운 금속 테두리
  const frame = L(0x1d2430);
  const bar = (bw, bh, bd, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), frame); m.position.set(x, y, z); group.add(m); };
  bar(w + 0.24, 0.14, 0.14, cx, T.y1 + 0.02, T.z1); bar(w + 0.24, 0.14, 0.14, cx, T.y0, T.z1);
  bar(w + 0.24, 0.14, 0.14, cx, T.y1 + 0.02, T.z0);
  [T.x0, T.x1].forEach((x) => { bar(0.14, h + 0.14, 0.14, x, T.y0 + h / 2, T.z1); bar(0.14, 0.14, d, x, T.y1 + 0.02, cz); });
  // 위 조명 박스 (지붕 아래 걸린 등)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(w + 0.3, 0.35, d + 0.3), L(0x161c26)); hood.position.set(cx, T.y1 + 0.9, cz); group.add(hood);
  const lamp = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.4, d - 0.4), B(0xe8fbff)); lamp.rotation.x = Math.PI / 2; lamp.position.set(cx, T.y1 + 0.72, cz); group.add(lamp);
  // 이름표
  const c = document.createElement('canvas'); c.width = 256; c.height = 48;
  const g = c.getContext('2d'); g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#3a2c22'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(T.id === 'sea' ? '🌊 바다 수조' : '🌿 민물 수조', 128, 26);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 0.3), B(0xffffff, { map: new THREE.CanvasTexture(c) }));
  plate.position.set(cx, T.y0 / 2, T.z1 + 0.16); group.add(plate);
  // 기포
  const bm = B(0xe8fbff, { transparent: true, opacity: 0.65 });
  const bg = new THREE.SphereGeometry(0.035, 5, 4);
  for (let i = 0; i < 16; i++) {
    const b = new THREE.Mesh(bg, bm); group.add(b);
    const v = T.vents[i % T.vents.length];
    AQ.bubbles.push({ m: b, T, vx: v[0], vz: v[1], y: T.y0 + Math.random() * h, sp: 0.45 + Math.random() * 0.45, ph: Math.random() * 6, s: 0.6 + Math.random() * 0.9 });
  }
}

// ---------------------------------------------------------------- 물고기 모양
function aqMakeFish(sp, T, leader, idx) {
  const len = aqLen(sp) * (leader ? 0.85 + Math.random() * 0.25 : 1);
  const col = new THREE.Color(sp.color);
  const mat = new THREE.MeshLambertMaterial({ color: col, flatShading: true, emissive: col.clone().multiplyScalar(0.28) });
  const dark = new THREE.MeshLambertMaterial({ color: col.clone().multiplyScalar(0.6), flatShading: true, emissive: col.clone().multiplyScalar(0.12) });
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x14141c });
  const root = new THREE.Group(); root.rotation.order = 'YXZ';
  const body = new THREE.Group(); root.add(body);
  const parts = { tail: null, segs: null, fins: [] };
  const kind = sp.id === 'squid' ? 'squid' : sp.id === 'flounder' ? 'flat' : sp.id === 'eel' || sp.id === 'oarfish' ? 'long' : 'fish';
  if (kind === 'fish') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), mat);
    const tall = sp.id === 'snapper' || sp.id === 'koi' || sp.id === 'golden' || sp.id === 'crucian' ? 0.62 : 0.48;
    b.scale.set(0.34 * len, tall * len, len); body.add(b);
    const tp = new THREE.Group(); tp.position.z = -0.45 * len; body.add(tp);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22 * len, 0.36 * len, 4), dark);
    tail.rotation.x = Math.PI / 2; tail.scale.x = 0.25; tail.position.z = -0.14 * len; tp.add(tail);
    parts.tail = tp;
    if (sp.fin || sp.id === 'shark' || sp.id === 'tuna' || sp.id === 'bass' || sp.id === 'snapper') {
      const f = new THREE.Mesh(new THREE.ConeGeometry(0.1 * len, (sp.fin ? 0.34 : 0.2) * len, 3), dark);
      f.position.set(0, tall * len * 0.45, -0.05 * len); f.scale.z = 2.2; f.rotation.x = -0.35; body.add(f);
    }
    [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035 * Math.max(1, len * 1.4), 5, 4), eyeM); e.position.set(s * 0.15 * len, 0.06 * len, 0.33 * len); body.add(e); });
    [-1, 1].forEach((s) => { const pf = new THREE.Mesh(new THREE.ConeGeometry(0.06 * len, 0.16 * len, 3), dark); pf.position.set(s * 0.16 * len, -0.08 * len, 0.08 * len); pf.rotation.set(Math.PI / 2, 0, s * 1.2); body.add(pf); parts.fins.push(pf); });
    if (sp.id === 'catfish') [-1, 1].forEach((s) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.004, 0.3 * len, 3), dark); w.position.set(s * 0.12 * len, -0.04 * len, 0.5 * len); w.rotation.set(Math.PI / 2 + 0.3, 0, s * 0.6); body.add(w); });
  } else if (kind === 'flat') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 4), mat); b.scale.set(0.75 * len, 0.1 * len, len); body.add(b);
    const tp = new THREE.Group(); tp.position.z = -0.48 * len; body.add(tp);
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.18 * len, 0.26 * len, 4), dark); tail.rotation.x = Math.PI / 2; tail.scale.y = 0.2; tail.position.z = -0.1 * len; tp.add(tail);
    parts.tail = tp;
    [-0.08, 0.08].forEach((x) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), eyeM); e.position.set(x, 0.06 * len, 0.25 * len); body.add(e); });
  } else if (kind === 'long') {
    const n = sp.id === 'oarfish' ? 10 : 8, segL = (sp.id === 'oarfish' ? 2.4 : 1.15) / n;
    const segs = [];
    let parent = body;
    for (let i = 0; i < n; i++) {
      const g = new THREE.Group(); g.position.z = i ? -segL : 0; parent.add(g);
      const r = (sp.id === 'oarfish' ? 0.09 : 0.06) * (1 - i / (n * 1.3));
      const m = new THREE.Mesh(new THREE.BoxGeometry(r * 1.2, r * (sp.id === 'oarfish' ? 3.2 : 2), segL * 1.05), i % 2 ? dark : mat);
      m.position.z = -segL / 2; g.add(m);
      if (sp.id === 'oarfish' && i < n - 1) { const fin = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.12, segL), new THREE.MeshBasicMaterial({ color: 0xff5a5a })); fin.position.set(0, r * 2, -segL / 2); g.add(fin); }
      segs.push(g); parent = g;
    }
    [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.03, 5, 4), eyeM); e.position.set(s * 0.05, 0.04, 0.04); body.add(e); });
    if (sp.id === 'oarfish') { const crest = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.35, 4), new THREE.MeshBasicMaterial({ color: 0xff5a5a })); crest.position.set(0, 0.25, 0); crest.rotation.x = -0.4; body.add(crest); }
    parts.segs = segs;
  } else { // squid
    const mantle = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.6, 6), mat); mantle.rotation.x = -Math.PI / 2; mantle.position.z = -0.25; body.add(mantle);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 5), mat); head.position.z = 0.08; body.add(head);
    const tg = new THREE.Group(); tg.position.z = 0.18; body.add(tg);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.008, 0.36, 3), dark); t.rotation.x = Math.PI / 2; t.position.set(Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.18); tg.add(t); }
    [-1, 1].forEach((s) => { const e = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), eyeM); e.position.set(s * 0.12, 0.03, 0.08); body.add(e); });
    parts.tail = tg;
  }
  // 행동
  const beh = AQ_HOVER.has(sp.id) ? 'hover' : AQ_BOTTOM.has(sp.id) ? 'bottom' : AQ_SLITHER.has(sp.id) ? 'slither' : leader ? 'follow' : sp.cls <= 2 ? 'school' : sp.cls >= 5 ? 'cruise' : 'solo';
  const h = T.y1 - T.y0;
  const depth = beh === 'bottom' || beh === 'slither' ? T.y0 + (kind === 'flat' ? 0.06 : 0.18) : beh === 'cruise' ? T.y0 + h * 0.52 : sp.cls <= 2 ? T.y0 + h * (0.62 + Math.random() * 0.15) : T.y0 + h * (0.35 + Math.random() * 0.3);
  const f = {
    sp, T, mesh: root, body, parts, kind, beh, len, leader,
    x: (leader ? leader.x : T.x0 + 0.8 + Math.random() * (T.x1 - T.x0 - 1.6)) + (leader ? (Math.random() - 0.5) * 0.6 : 0),
    z: (leader ? leader.z : T.z0 + 0.5 + Math.random() * (T.z1 - T.z0 - 1.0)) + (leader ? (Math.random() - 0.5) * 0.4 : 0),
    y: depth, depth, yaw: Math.random() * 6.28, speed: 0, turn: 0, roll: 0, seed: Math.random() * 100,
    off: leader ? [(idx % 2 ? 1 : -1) * (0.25 + idx * 0.1), (idx - 2) * 0.08, -0.25 - idx * 0.18] : null,
    rest: 0, move: 3 + Math.random() * 4, wag: Math.random() * 6,
    cruise: beh === 'cruise' ? 0.55 : beh === 'school' ? 0.75 : beh === 'solo' ? 0.5 : beh === 'slither' ? 0.35 : beh === 'bottom' ? 0.22 : beh === 'hover' ? 0.12 : 0.8,
  };
  root.position.set(f.x, f.y, f.z);
  return f;
}

// ---------------------------------------------------------------- 헤엄 (매 프레임)
function aqAngle(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
function tickAquarium(dt, elapsed) {
  if (!state.insideMuseum || (state.museumRoom || 'lobby') !== 'fish') return;
  dt = Math.min(dt, 0.1);
  AQ.caustics.forEach((c) => { c.t.offset.x += c.vx * dt; c.t.offset.y += c.vz * dt; c.m.material.opacity = c.base * (0.8 + 0.2 * Math.sin(elapsed * 0.9 + c.vx * 40)); });
  AQ.rays.forEach((r) => { r.m.material.opacity = 0.045 + 0.04 * (0.5 + 0.5 * Math.sin(elapsed * 0.6 + r.ph)); });
  AQ.bubbles.forEach((b) => {
    b.y += b.sp * dt;
    if (b.y > b.T.y1 - 0.08) { b.y = b.T.y0 + 0.15; const v = b.T.vents[Math.floor(Math.random() * b.T.vents.length)]; b.vx = v[0]; b.vz = v[1]; b.sp = 0.45 + Math.random() * 0.45; }
    b.m.position.set(b.vx + Math.sin(elapsed * 3 + b.ph) * 0.05, b.y, b.vz + Math.cos(elapsed * 2.3 + b.ph) * 0.04);
    b.m.scale.setScalar(b.s * (0.8 + (b.y - b.T.y0) / (b.T.y1 - b.T.y0) * 0.6));
  });
  AQ.fish.forEach((f) => aqSwim(f, dt, elapsed));
}
function aqSwim(f, dt, elapsed) {
  const T = f.T, m = 0.35 + f.len * 0.45; // 벽에서 떨어질 거리
  const bx0 = T.x0 + m, bx1 = T.x1 - m, bz0 = T.z0 + Math.min(0.55, m), bz1 = T.z1 - Math.min(0.55, m);
  let targetSpeed = f.cruise, wantYaw = f.yaw;
  // 떠돌기: 느린 잡음으로 방향을 바꿈
  wantYaw += Math.sin(elapsed * 0.31 + f.seed) * 0.9 + Math.sin(elapsed * 0.13 + f.seed * 2) * 0.6;
  if (f.beh === 'follow' && f.leader) {
    const L = f.leader, cy = Math.cos(L.yaw), sy = Math.sin(L.yaw);
    const tx = L.x + f.off[0] * cy + f.off[2] * sy, tz = L.z - f.off[0] * sy + f.off[2] * cy;
    const dx = tx - f.x, dz = tz - f.z, dd = Math.hypot(dx, dz);
    wantYaw = Math.atan2(dx, dz);
    targetSpeed = Math.min(1.4, L.speed * (0.7 + dd * 1.2));
    f.depth = L.y + f.off[1];
  }
  if (f.beh === 'bottom' || f.beh === 'hover') {
    // 쉬었다가 조금 움직였다가
    if (f.rest > 0) { f.rest -= dt; targetSpeed = 0; if (f.rest <= 0) f.move = 3 + Math.random() * 5; }
    else { f.move -= dt; if (f.move <= 0) f.rest = 2.5 + Math.random() * 4; }
  }
  // 앞을 내다보고 벽이 가까우면 미리 안쪽으로 돌기
  const look = 0.6 + f.len * 1.2 + f.speed * 0.8;
  const px = f.x + Math.sin(f.yaw) * look, pz = f.z + Math.cos(f.yaw) * look;
  if (px < bx0 || px > bx1 || pz < bz0 || pz > bz1) {
    const cx = (bx0 + bx1) / 2 + Math.sin(elapsed * 0.2 + f.seed) * (bx1 - bx0) * 0.3, cz = (bz0 + bz1) / 2;
    wantYaw = Math.atan2(cx - f.x, cz - f.z);
    targetSpeed *= 0.8;
  }
  const maxTurn = (f.beh === 'cruise' ? 0.55 : f.kind === 'long' ? 0.9 : 1.6) * dt;
  const dyaw = Math.max(-maxTurn, Math.min(maxTurn, aqAngle(wantYaw - f.yaw) * Math.min(1, dt * 2.2)));
  f.yaw = aqAngle(f.yaw + dyaw);
  f.turn += ((dyaw / Math.max(dt, 1e-3)) - f.turn) * Math.min(1, dt * 4);
  f.speed += (targetSpeed - f.speed) * Math.min(1, dt * 1.5);
  f.x = Math.max(T.x0 + 0.15, Math.min(T.x1 - 0.15, f.x + Math.sin(f.yaw) * f.speed * dt));
  f.z = Math.max(T.z0 + 0.12, Math.min(T.z1 - 0.12, f.z + Math.cos(f.yaw) * f.speed * dt));
  const bobAmp = f.beh === 'bottom' || f.beh === 'slither' ? 0.01 : f.beh === 'hover' ? 0.18 : 0.08;
  const wantY = Math.max(T.y0 + 0.08, Math.min(T.y1 - 0.25, f.depth + Math.sin(elapsed * (f.beh === 'hover' ? 0.5 : 0.7) + f.seed) * bobAmp));
  const vy = (wantY - f.y) * Math.min(1, dt * 1.2);
  f.y += vy;
  // 기울기: 도는 쪽으로 몸을 눕힘, 오르내릴 땐 머리를 살짝
  f.roll += ((-f.turn * 0.35) - f.roll) * Math.min(1, dt * 3);
  const pitch = f.kind === 'flat' ? 0 : Math.max(-0.35, Math.min(0.35, -vy / Math.max(dt, 1e-3) * 0.6));
  f.mesh.position.set(f.x, f.y, f.z);
  if (f.sp.id === 'oarfish') f.mesh.rotation.set(-1.15 + Math.sin(elapsed * 0.4 + f.seed) * 0.15, f.yaw, 0); // 산갈치는 비스듬히 서서 맴돎
  else f.mesh.rotation.set(pitch, f.yaw, Math.max(-0.45, Math.min(0.45, f.roll)));
  // 꼬리·몸 흔들기 (빠를수록 빠르게)
  f.wag += dt * (3 + f.speed * (f.kind === 'long' ? 6 : 11));
  const amp = f.kind === 'flat' ? 0.25 : 0.35 + Math.min(0.35, f.speed * 0.3);
  if (f.parts.tail) {
    if (f.kind === 'squid') { const k = Math.max(0, Math.sin(f.wag * 0.5)); f.parts.tail.scale.set(1 + k * 0.4, 1 + k * 0.4, 1 - k * 0.3); }
    else if (f.kind === 'flat') f.parts.tail.rotation.x = Math.sin(f.wag) * amp;
    else { f.parts.tail.rotation.y = Math.sin(f.wag) * amp; f.body.rotation.y = -Math.sin(f.wag) * amp * 0.18; }
  }
  if (f.parts.segs) f.parts.segs.forEach((s, i) => { s.rotation.y = i ? Math.sin(f.wag - i * 0.7) * 0.32 : 0; });
  f.parts.fins.forEach((p, i) => { p.rotation.y = Math.sin(f.wag * 0.7 + i) * 0.4; });
}
