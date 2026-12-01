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
const AQ = { fish: [], bubbles: [], rays: [], caustics: [], plants: [], anemones: [], chest: null, rayBoost: 1, tex: null, t: 0 };
const AQ_BOTTOM = new Set(['catfish', 'flounder', 'ray', 'crayfish', 'softshell_turtle', 'goby']);
const AQ_SLITHER = new Set(['eel']);
const AQ_HOVER = new Set(['squid', 'oarfish', 'jellyfish', 'octopus', 'sunfish']);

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
  AQ.fish = []; AQ.bubbles = []; AQ.rays = []; AQ.caustics = []; AQ.plants = []; AQ.anemones = []; AQ.chest = null;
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
  AQ_TANKS.forEach((T) => { buildAquaTank(group, T, L, B); buildAquaDecor(group, T); });
  buildAquaBenches(group);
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
  const kind = sp.id === 'squid' || sp.id === 'octopus' || sp.id === 'jellyfish' ? 'squid' : sp.id === 'flounder' || sp.id === 'ray' || sp.id === 'softshell_turtle' ? 'flat' : sp.id === 'eel' || sp.id === 'oarfish' ? 'long' : 'fish';
  if (kind === 'fish') {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 6), mat);
    const tall = sp.id === 'sunfish' ? 1.1 : sp.id === 'snapper' || sp.id === 'koi' || sp.id === 'golden' || sp.id === 'crucian' || sp.id === 'puffer' || sp.id === 'goldfish' ? 0.62 : 0.48;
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
    y: depth, depth, depth0: depth, yaw: Math.random() * 6.28, speed: 0, turn: 0, roll: 0, seed: Math.random() * 100,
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
  tickAqua3(dt);
  if (!aqInRoom()) return;
  dt = Math.min(dt, 0.1);
  AQ.caustics.forEach((c) => { c.t.offset.x += c.vx * dt; c.t.offset.y += c.vz * dt; c.m.material.opacity = c.base * (0.8 + 0.2 * Math.sin(elapsed * 0.9 + c.vx * 40)); });
  AQ.rays.forEach((r) => { r.m.material.opacity = (0.045 + 0.04 * (0.5 + 0.5 * Math.sin(elapsed * 0.6 + r.ph))) * AQ.rayBoost; });
  AQ.bubbles.forEach((b) => {
    b.y += b.sp * dt;
    if (b.y > b.T.y1 - 0.08) { b.y = b.T.y0 + 0.15; const v = b.T.vents[Math.floor(Math.random() * b.T.vents.length)]; b.vx = v[0]; b.vz = v[1]; b.sp = 0.45 + Math.random() * 0.45; }
    b.m.position.set(b.vx + Math.sin(elapsed * 3 + b.ph) * 0.05, b.y, b.vz + Math.cos(elapsed * 2.3 + b.ph) * 0.04);
    b.m.scale.setScalar(b.s * (0.8 + (b.y - b.T.y0) / (b.T.y1 - b.T.y0) * 0.6));
  });
  AQ.fish.forEach((f) => aqSwim(f, dt, elapsed));
  tickAquaDecor(dt, elapsed);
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
  if (f.ev) { // 유리 톡톡에 반응
    if (performance.now() > f.ev.until) { f.ev = null; if (f.beh !== 'follow') f.depth = f.depth0; }
    else if (f.ev.mode === 'flee') { wantYaw = Math.atan2(f.x - f.ev.x, f.z - f.ev.z + 0.01); targetSpeed = 1.8; }
    else { const dx = f.ev.x - f.x, dz = f.ev.z - f.z; wantYaw = Math.atan2(dx, dz); targetSpeed = Math.min(0.7, Math.hypot(dx, dz) * 0.8); f.depth = f.ev.y; }
  }
  if (!f.ev && (f.beh === 'bottom' || f.beh === 'hover')) {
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
  const vy = (wantY - f.y) * Math.min(1, dt * (f.ev ? 2.5 : 1.2));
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

// ============================================================================
// 3단계 · 둘이 쓰는 아지트
//  - 수조마다 앞에 2인 관람 벤치 → 앉으면 뒷모습과 수조가 함께 담기는 낮은 카메라 (설정의 '책상 시점'을 따름)
//  - 유리 앞에서 E: 톡톡 두드리기 → 물결 + 가까운 물고기는 놀라 흩어지거나 호기심에 다가옴
//  - 수조 가운데 앞 명판에서 E: 어종 목록 · 기증 이름표 · 한 줄 설명
//  - 이 방에 있는 동안: 먹먹한 물소리 + 가끔 기포 소리 + 잔잔한 피아노 (음악 볼륨을 따름)
// ============================================================================
const AQ_DESC = {
  minnow: '맑은 여울을 떼 지어 다니는 작은 은빛 물고기', crucian: '연못 바닥 가까이서 느긋하게 지내는 붕어',
  sweetfish: '수박 냄새가 난다는 맑은 물의 은어', bass: '강 하구를 오가는 날렵한 사냥꾼',
  catfish: '수염으로 바닥을 더듬는 밤의 물고기', koi: '연못을 수놓는 알록달록한 비단잉어',
  golden: '보면 좋은 일이 생긴다는 황금빛 잉어', salmon: '태어난 강으로 돌아오는 연어',
  horse_mackerel: '반짝이는 비늘로 무리 짓는 전갱이', mackerel: '등에 물결무늬가 있는 고등어',
  snapper: '바다의 왕이라 불리는 붉은 참돔', flounder: '모래에 몸을 숨기는 납작한 넙치',
  squid: '밤바다에서 빛을 따라오는 오징어', tuna: '쉬지 않고 헤엄치는 바다의 거인',
  eel: '밤에 강과 바다를 오가는 뱀장어', oarfish: '깊은 바다에서 올라온 전설의 산갈치',
  shark: '지느러미만 보여도 두근거리는 상어',
};
const AQ3 = { seats: [], ripples: [], cam: false, camPos: new THREE.Vector3(), look: new THREE.Vector3(), _v: new THREE.Vector3(), snd: null, tapCd: 0 };

function aqInRoom() { return state.insideMuseum && (state.museumRoom || 'lobby') === 'fish'; }
function buildAquaBenches(group) {
  AQ3.seats = [];
  AQ_TANKS.forEach((T) => {
    const b = buildFurnitureMesh('bench');
    b.position.set(T.cx, 0, 0.6); b.rotation.y = Math.PI;
    group.add(b);
    AQ3.seats.push({ type: 'bench', name: '관람 벤치', x: MUSEUM_ORIGIN.x + T.cx, z: MUSEUM_ORIGIN.z + 0.6, rot: Math.PI, fixed: true, aq: T.id });
  });
}
function aqSeatsBlocked(x, z, r) {
  return AQ3.seats.some((s) => Math.abs(x - s.x) < 1.0 + r && Math.abs(z - s.z) < 0.35 + r);
}

// ---------------------------------------------------------------- 유리 톡톡 · 명판
function aqLocal(p) { return [p.x - MUSEUM_ORIGIN.x, p.z - MUSEUM_ORIGIN.z]; }
function aqSpot(p) {
  if (!aqInRoom() || p.sit) return null;
  const [lx, lz] = aqLocal(p);
  if (lz > -0.6) return null;
  const T = AQ_TANKS.find((t) => lx > t.x0 - 0.2 && lx < t.x1 + 0.2);
  if (!T) return null;
  return { T, plaque: Math.abs(lx - T.cx) < 0.9, lx };
}
function aquaPrompt(p) {
  const s = aqSpot(p);
  if (!s) return '';
  return s.plaque ? `📜 ${s.T.id === 'sea' ? '바다' : '민물'} 수조 명판 보기` : '🫧 유리 톡톡 두드리기';
}
function tryAquaAction(p) {
  const s = aqSpot(p);
  if (!s) return false;
  if (s.plaque) { openAquaPlaque(s.T); return true; }
  if (performance.now() < AQ3.tapCd) return true;
  AQ3.tapCd = performance.now() + 700;
  p.rotY = Math.PI;
  playAnim(p, 'poke', 0.5);
  aqTapSound();
  const tx = Math.max(s.T.x0 + 0.3, Math.min(s.T.x1 - 0.3, s.lx)), ty = 1.6;
  setTimeout(() => aqTap(s.T, tx, ty), 160);
  return true;
}
function aqTap(T, tx, ty) {
  // 유리 위 물결 고리
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.12, 24), new THREE.MeshBasicMaterial({ color: 0xdffbff, transparent: true, opacity: 0.8, depthWrite: false }));
    ring.position.set(MUSEUM_ORIGIN.x + tx, ty, MUSEUM_ORIGIN.z + T.z1 + 0.02);
    scene.add(ring);
    AQ3.ripples.push({ m: ring, t: -i * 0.18 });
  }
  // 가까운 물고기 반응: 대부분 놀라 흩어지고, 몇 마리는 호기심에 다가옴
  const now = performance.now();
  AQ.fish.forEach((f) => {
    if (f.T !== T) return;
    const d = Math.hypot(f.x - tx, f.z - T.z1, f.y - ty);
    if (d > 3.2) return;
    const curious = f.beh !== 'follow' && f.beh !== 'cruise' && Math.random() < 0.35;
    f.ev = curious ? { mode: 'come', until: now + 3500, x: tx + (Math.random() - 0.5) * 0.6, y: ty + (Math.random() - 0.5) * 0.4, z: T.z1 - 0.35 }
      : { mode: 'flee', until: now + 1200 + Math.random() * 600, x: tx, z: T.z1 };
    if (!curious) { f.yaw = Math.atan2(f.x - tx, f.z - T.z1 - 0.01); f.speed = 1.6 + Math.random(); }
  });
}
function openAquaPlaque(T) {
  let m = document.getElementById('aq-modal');
  if (!m) {
    m = document.createElement('div');
    m.className = 'modal-backdrop'; m.id = 'aq-modal';
    m.innerHTML = '<div class="modal board-modal"><div class="modal-header"><h2 id="aq-title"></h2><button class="close-btn" type="button">✕</button></div><div class="modal-body" id="aq-body"></div></div>';
    document.body.appendChild(m);
    m.querySelector('.close-btn').addEventListener('click', () => m.classList.remove('show'));
    m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('show'); });
  }
  document.getElementById('aq-title').textContent = T.id === 'sea' ? '🌊 바다 수조' : '🌿 민물 수조';
  const list = FISH_LIST.filter((sp) => aqTankFor(sp) === T);
  const tags = state.museumTags || {};
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  const have = list.filter((sp) => state.museumDonations['fish_' + sp.id]).length;
  const n = aqDonatedCount(), tier = aqTier(n), nxt = AQ_TIERS[tier + 1];
  document.getElementById('aq-body').innerHTML = `<div class="aq-head">전시 ${have} / ${list.length}종</div><div class="aq-desc" style="margin:-2px 0 8px">수족관 전체 ${n}종 · ${nxt ? `${nxt.min}종이 되면 ${nxt.icon} ${nxt.name}이(가) 생겨요` : '💰 모든 장식이 열렸어요!'}</div>` + list.map((sp) => {
    const on = !!state.museumDonations['fish_' + sp.id];
    const tg = tags['fish_' + sp.id];
    return `<div class="aq-row${on ? '' : ' off'}"><div class="aq-ico">${on ? sp.icon : '❔'}</div><div><b>${on ? esc(sp.name) : '???'}</b>
      <div class="aq-desc">${on ? esc(AQ_DESC[sp.id] || '') : '아직 기증되지 않았어요'}</div>
      ${on ? `<div class="tag-line">🏷️ ${tg ? esc(tagText(tg)) + '에 기증' : '기증 기록 없음 (예전 기증)'}</div>` : ''}</div></div>`;
  }).join('');
  m.classList.add('show');
  SFX.ui();
}

// ---------------------------------------------------------------- 관람 카메라
function aquaViewCamera(dt) {
  const p = players && players[(isOnline() ? LOCAL_PID : 1) - 1];
  const s = p && p.sit && p.sit.furn && p.sit.furn.aq && aqInRoom() && DESK.cam && !state.miniView ? p.sit.furn : null;
  document.body.classList.toggle('aq-sit', !!s);
  if (!s) { AQ3.cam = false; return; }
  const T = AQ_TANKS.find((t) => t.id === s.aq);
  const goal = AQ3._v.set(MUSEUM_ORIGIN.x + T.cx + 0.9, 2.65, MUSEUM_ORIGIN.z + 4.4);
  if (!AQ3.cam) { AQ3.cam = true; AQ3.camPos.copy(camera.position); camera.getWorldDirection(AQ3.look); AQ3.look.multiplyScalar(8).add(camera.position); }
  const k = Math.min(1, dt * 2.5);
  AQ3.camPos.lerp(goal, k);
  AQ3.look.lerp(new THREE.Vector3(MUSEUM_ORIGIN.x + T.cx, 1.75, MUSEUM_ORIGIN.z + T.z0), k);
  camera.position.copy(AQ3.camPos);
  camera.lookAt(AQ3.look);
}

// ---------------------------------------------------------------- 물속 소리
function aqTapSound() {
  const c = SFX.audioCtx && SFX.audioCtx(); if (!c) return;
  const out = SFX.musicOut ? SFX.musicOut() : c.destination;
  [0, 0.11].forEach((dl) => {
    const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + dl;
    o.type = 'triangle'; o.frequency.setValueAtTime(1500, t); o.frequency.exponentialRampToValueAtTime(700, t + 0.05);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.1);
  });
}
function aqAmbientStart() {
  const c = SFX.audioCtx && SFX.audioCtx(); if (!c || AQ3.snd) return;
  const out = SFX.musicOut ? SFX.musicOut() : c.destination;
  const master = c.createGain(); master.gain.value = 0; master.connect(out);
  // 먹먹한 물소리: 갈색 잡음 → 낮은 대역만
  const len = c.sampleRate * 3, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
  const ng = c.createGain(); ng.gain.value = 0.5;
  src.connect(lp); lp.connect(ng); ng.connect(master); src.start();
  AQ3.snd = { c, master, src, next: c.currentTime + 1, bub: c.currentTime + 2, step: 0 };
  master.gain.setTargetAtTime(0.55, c.currentTime, 1.2);
}
function aqAmbientStop() {
  const S = AQ3.snd; if (!S) return;
  S.master.gain.setTargetAtTime(0, S.c.currentTime, 0.5);
  const src = S.src, m = S.master;
  setTimeout(() => { try { src.stop(); m.disconnect(); } catch (e) {} }, 2500);
  AQ3.snd = null;
}
const AQ_PIANO = [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]]; // Cmaj7 · Am · F · G
function aqAmbientTick() {
  const S = AQ3.snd; if (!S) return;
  const c = S.c, now = c.currentTime;
  if (now > S.next) { // 잔잔한 피아노: 코드 음을 천천히 하나씩
    const ch = AQ_PIANO[Math.floor(S.step / 4) % 4], n = ch[S.step % 4] + (Math.random() < 0.3 ? 12 : 0);
    const f = 261.63 * Math.pow(2, n / 12), t = now + 0.02;
    [1, 2].forEach((h, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.value = f * h;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(i ? 0.025 : 0.09, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
      o.connect(g); g.connect(S.master); o.start(t); o.stop(t + 2.7);
    });
    S.step++; S.next = now + (S.step % 4 === 0 ? 1.6 : 0.8) + Math.random() * 0.3;
  }
  if (now > S.bub) { // 가끔 보글
    for (let i = 0; i < 3; i++) {
      const o = c.createOscillator(), g = c.createGain(), t = now + i * 0.07;
      o.type = 'sine'; o.frequency.setValueAtTime(300 + Math.random() * 300, t); o.frequency.exponentialRampToValueAtTime(900 + Math.random() * 500, t + 0.06);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(S.master); o.start(t); o.stop(t + 0.08);
    }
    S.bub = now + 2 + Math.random() * 5;
  }
}
function tickAqua3(dt) {
  const inRoom = aqInRoom();
  if (inRoom && !AQ3.snd) aqAmbientStart();
  if (!inRoom && AQ3.snd) aqAmbientStop();
  if (AQ3.snd) aqAmbientTick();
  for (let i = AQ3.ripples.length - 1; i >= 0; i--) {
    const r = AQ3.ripples[i]; r.t += dt;
    if (r.t < 0) { r.m.visible = false; continue; }
    r.m.visible = true;
    r.m.scale.setScalar(1 + r.t * 9); r.m.material.opacity = Math.max(0, 0.8 * (1 - r.t / 0.8));
    if (r.t > 0.8 || !inRoom) { scene.remove(r.m); r.m.geometry.dispose(); AQ3.ripples.splice(i, 1); }
  }
}

// ============================================================================
// 4단계 · 수조가 자라기 (기증한 물고기 종 수 기준, 전체 17종)
//   0~3종: 모래와 바위 / 4~9종: 흔들리는 수초·미역 / 10~15종: 산호·말미잘 + 빛기둥 강화
//   16종 이상: 바다 수조엔 가끔 열리며 기포를 뿜는 보물상자, 민물 수조엔 가라앉은 작은 나룻배
// ============================================================================
const AQ_TIERS = [
  { min: 0, name: '모래와 바위' },
  { min: 4, name: '흔들리는 수초와 미역', icon: '🌿' },
  { min: 10, name: '산호와 말미잘', icon: '🪸' },
  { min: 16, name: '보물상자와 나룻배', icon: '💰' },
];
function aqDonatedCount() { return MUSEUM_CATALOG.filter((m) => m.cat === 'fish' && state.museumDonations[m.key]).length; }
function aqTier(n) { let t = 0; AQ_TIERS.forEach((T, i) => { if (n >= T.min) t = i; }); return t; }
function aqTierToast(before, after) {
  const a = aqTier(before), b = aqTier(after);
  if (b > a) setTimeout(() => showToast(`${AQ_TIERS[b].icon} 수족관이 자랐어요! 수조에 ${AQ_TIERS[b].name}이(가) 생겼어요`), 1600);
}
function buildAquaDecor(group, T) {
  const tier = aqTier(aqDonatedCount());
  AQ.rayBoost = tier >= 2 ? 1.8 : 1;
  if (tier < 1) return;
  let seed = T.id === 'sea' ? 501 : 303;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const w = T.x1 - T.x0, d = T.z1 - T.z0;
  const spot = (back) => [T.x0 + 0.4 + rnd() * (w - 0.8), T.z0 + 0.25 + rnd() * (back ? d * 0.4 : d * 0.75)];
  const flat = (c, e) => new THREE.MeshLambertMaterial({ color: c, flatShading: true, emissive: e || 0x0a2030 });
  // 수초 · 미역 (마디가 이어진 줄기, 위로 갈수록 크게 흔들림)
  const greens = T.id === 'sea' ? [0x3f8f5a, 0x6b7f2e, 0x2f6e5e] : [0x4aa84f, 0x3d8c3a, 0x7cbf4a];
  for (let i = 0; i < (T.id === 'sea' ? 9 : 13); i++) {
    const [x, z] = spot(true);
    const h = 0.9 + rnd() * 1.4, n = 5, segH = h / n;
    const mat = flat(greens[i % 3], 0x0c2a18);
    const root = new THREE.Group(); root.position.set(x, T.y0, z);
    let parent = root; const segs = [];
    for (let k = 0; k < n; k++) {
      const g = new THREE.Group(); g.position.y = k ? segH : 0; parent.add(g);
      const leaf = new THREE.Mesh(T.id === 'sea' ? new THREE.BoxGeometry(0.16 - k * 0.015, segH * 1.05, 0.03) : new THREE.ConeGeometry(0.07, segH * 1.1, 4), mat);
      leaf.position.y = segH / 2; g.add(leaf);
      segs.push(g); parent = g;
    }
    group.add(root);
    AQ.plants.push({ segs, ph: rnd() * 6, amp: 0.1 + rnd() * 0.08 });
  }
  if (tier >= 2) {
    // 산호 (바다: 알록달록 / 민물: 이끼 낀 유목과 물풀 덤불) · 말미잘
    if (T.id === 'sea') {
      const cols = [0xff7a8a, 0xffa24c, 0xc77dff, 0xffd166, 0x5fd3c4];
      for (let i = 0; i < 9; i++) {
        const [x, z] = spot(false);
        const c = new THREE.Group(); c.position.set(x, T.y0, z);
        const mat = flat(cols[i % cols.length], 0x2a1020);
        const br = 3 + Math.floor(rnd() * 3);
        for (let k = 0; k < br; k++) {
          const b = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.35 + rnd() * 0.3, 5), mat);
          b.position.set((rnd() - 0.5) * 0.25, 0.2, (rnd() - 0.5) * 0.2); b.rotation.set((rnd() - 0.5) * 0.9, 0, (rnd() - 0.5) * 0.9);
          const tip = new THREE.Mesh(new THREE.SphereGeometry(0.06, 5, 4), mat); tip.position.y = 0.2; b.add(tip);
          c.add(b);
        }
        if (i % 3 === 0) { const brain = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22, 1), flat(0xf4a7b9, 0x2a1020)); brain.scale.y = 0.6; brain.position.y = 0.1; c.add(brain); }
        group.add(c);
      }
      for (let i = 0; i < 4; i++) { // 말미잘: 촉수가 살랑
        const [x, z] = spot(false);
        const a = new THREE.Group(); a.position.set(x, T.y0, z);
        const base = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.12, 8), flat(0xd9566b)); base.position.y = 0.06; a.add(base);
        const tents = [];
        for (let k = 0; k < 10; k++) { const ang = (k / 10) * Math.PI * 2; const tg = new THREE.Group(); tg.position.set(Math.cos(ang) * 0.07, 0.12, Math.sin(ang) * 0.07); tg.rotation.y = -ang; const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.2, 4), flat(i % 2 ? 0xffb3c6 : 0xb5f2d0)); t.position.y = 0.1; tg.add(t); a.add(tg); tents.push(tg); }
        group.add(a); AQ.anemones.push({ tents, ph: rnd() * 6 });
      }
    } else {
      const wood = flat(0x6b4a2e, 0x140a04), moss = flat(0x6fae4a, 0x0c2a18);
      for (let i = 0; i < 2; i++) {
        const [x, z] = spot(true);
        const log = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 2.2, 6), wood);
        log.position.set(x, T.y0 + 0.35, z); log.rotation.set(0.2, rnd() * 3, 1.2 + rnd() * 0.3); group.add(log);
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.07, 0.9, 5), wood); br.position.set(0, 0.4, 0); br.rotation.z = 0.9; log.add(br);
        for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.12, 0), moss); m.position.set(0, -0.8 + k * 0.45, 0.1); m.scale.set(1, 0.5, 1); log.add(m); }
      }
      for (let i = 0; i < 6; i++) { const [x, z] = spot(false); const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.22 + rnd() * 0.15, 0), flat([0x5aa84a, 0x8ac24f, 0xc0d25a][i % 3], 0x0c2a18)); bush.position.set(x, T.y0 + 0.12, z); bush.scale.y = 0.6; group.add(bush); }
      for (let i = 0; i < 3; i++) { const [x, z] = spot(false); const lily = new THREE.Mesh(new THREE.CircleGeometry(0.28, 10), flat(0x4f9a46)); lily.rotation.x = -Math.PI / 2; lily.position.set(x, T.y1 - 0.06, z); group.add(lily); }
    }
  }
  if (tier >= 3) {
    if (T.id === 'sea') { // 보물상자
      const wood = flat(0x8a5a2e, 0x1a0c04), gold = new THREE.MeshLambertMaterial({ color: 0xffcf4a, emissive: 0x6a4a00 });
      const ch = new THREE.Group(); ch.position.set(T.cx + 2.4, T.y0 + 0.02, T.z0 + d * 0.62); ch.rotation.y = -0.4;
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.4, 0.45), wood); box.position.y = 0.2; ch.add(box);
      const coins = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.38), gold); coins.position.y = 0.38; ch.add(coins);
      const lidP = new THREE.Group(); lidP.position.set(0, 0.4, -0.22); ch.add(lidP);
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.225, 0.7, 8, 1, false, 0, Math.PI), wood); lid.rotation.z = Math.PI / 2; lid.position.z = 0.22; lidP.add(lid);
      [-0.25, 0.25].forEach((x) => { const band = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.42, 0.47), gold); band.position.set(x, 0.2, 0); ch.add(band); });
      group.add(ch);
      AQ.chest = { lidP, x: ch.position.x, z: ch.position.z, y: T.y0 + 0.45, T, t: 0, next: 4 + rnd() * 4 };
    } else { // 가라앉은 나룻배
      const wood = flat(0x7a5634, 0x140a04);
      const boat = new THREE.Group(); boat.position.set(T.cx - 2.3, T.y0 + 0.05, T.z0 + d * 0.45); boat.rotation.set(0.15, 0.5, 0.35);
      const hull = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 1.8, 10, 1, true, Math.PI / 2, Math.PI), wood); hull.rotation.z = Math.PI / 2; hull.material.side = THREE.DoubleSide; hull.position.y = 0.4; boat.add(hull);
      [-0.5, 0.2].forEach((x) => { const seat = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, 0.85), wood); seat.position.set(x, 0.3, 0); boat.add(seat); });
      const oar = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.04, 0.08), wood); oar.position.set(0.9, 0.05, 0.5); oar.rotation.y = 0.6; boat.add(oar);
      group.add(boat);
    }
  }
}
function tickAquaDecor(dt, elapsed) {
  AQ.plants.forEach((P) => P.segs.forEach((s, k) => { s.rotation.z = Math.sin(elapsed * 0.9 + P.ph - k * 0.5) * P.amp * (k ? 1 : 0.3); s.rotation.x = Math.sin(elapsed * 0.6 + P.ph * 1.3 - k * 0.4) * P.amp * 0.6; }));
  AQ.anemones.forEach((A) => A.tents.forEach((t, k) => { t.rotation.x = 0.35 + Math.sin(elapsed * 1.6 + A.ph + k * 0.6) * 0.25; }));
  const C = AQ.chest;
  if (C) {
    C.t += dt;
    const open = C.t > C.next && C.t < C.next + 2.4;
    const goal = open ? -1.0 : 0;
    C.lidP.rotation.x += (goal - C.lidP.rotation.x) * Math.min(1, dt * 4);
    if (open && !C.puffed) { C.puffed = true; for (let i = 0; i < 6; i++) { const b = AQ.bubbles[i]; if (b && b.T === C.T) { b.vx = C.x + (Math.random() - 0.5) * 0.3; b.vz = C.z; b.y = C.y; b.sp = 0.8 + Math.random() * 0.5; } } }
    if (C.t > C.next + 2.4) { C.t = 0; C.next = 6 + Math.random() * 8; C.puffed = false; }
  }
}
