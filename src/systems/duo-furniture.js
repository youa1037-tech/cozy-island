// ============================================================================
// [2인용 가구] 둘이 함께 앉으면 움직이거나 반응하는 가구 8종
//
//  💞 러브시트 — 둘이 앉으면 하트가 퐁퐁
//  🪢 2인용 그네 — 앉으면 흔들흔들 (둘이면 더 크게)
//  ⚖️ 시소 — 둘이 양 끝에 앉으면 오르락내리락 · 혼자면 내 쪽이 쿵
//  🌴 2인용 해먹 — 나란히 누우면 살랑살랑
//  🍊 코타츠 — 마주 보고 앉기 · 귤 바구니 · 둘이면 김이 모락
//  ☕ 2인 카페 테이블 — 마주 보는 의자 둘 · 둘이면 찻잔에 김
//  🧸 곰인형 소파 — 큰 곰 품에 나란히
//  🍿 영화관 커플석 — 가운데 팝콘 · 둘이면 가끔 같이 냠
//
//  - 앉기는 bench.js 그대로 (자리 좌표 · 방향은 SEAT_TYPES의 lzs·face로 자리마다 다르게)
//  - 움직임은 매 프레임: 가구 메시의 움직이는 부분 + 앉은 사람 몸 위치를 같이 옮김 (저장 없음)
// ============================================================================
const DUO_FURN = {
  loveseat: { name: '러브시트', icon: '💞', price: 1400, desc: '둘이 딱 붙어 앉는 하트 소파 · 같이 앉으면 하트가 퐁퐁' },
  duo_swing: { name: '2인용 그네', icon: '🪢', price: 2200, desc: '나무 그네 벤치 · 앉으면 흔들흔들, 둘이면 더 크게' },
  seesaw: { name: '시소', icon: '⚖️', price: 1600, desc: '양 끝에 둘이 앉으면 오르락내리락' },
  duo_hammock: { name: '2인용 해먹', icon: '🌴', price: 1800, desc: '나란히 누우면 살랑살랑 흔들리는 넓은 해먹' },
  kotatsu: { name: '코타츠', icon: '🍊', price: 1500, desc: '마주 보고 앉는 이불 탁자 · 귤 바구니 포함' },
  cafe_duo: { name: '2인 카페 테이블', icon: '☕', price: 1100, desc: '마주 보는 의자 둘과 작은 원탁 · 둘이면 찻잔에 김' },
  bear_sofa: { name: '곰인형 소파', icon: '🧸', price: 2000, desc: '커다란 곰 품에 둘이 나란히' },
  theater_seat: { name: '영화관 커플석', icon: '🍿', price: 1300, desc: '팔걸이 없는 2인 좌석 · 가운데 팝콘' },
};
Object.keys(DUO_FURN).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, DUO_FURN[id]); });
// 자리: seats = 가구 기준 x, y = 앉는 높이, lzs = 자리마다 앞뒤, face = 자리마다 돌아앉기
Object.assign(SEAT_TYPES, {
  loveseat: { seats: [-0.36, 0.36], y: 0.55 },
  duo_swing: { seats: [-0.38, 0.38], y: 0.62 },
  seesaw: { seats: [-1.25, 1.25], y: 0.62, lzs: [0.02, 0.02], face: [Math.PI / 2, -Math.PI / 2] },
  duo_hammock: { seats: [-0.32, 0.32], y: 0.78, lie: true, lieRot: true },
  kotatsu: { seats: [-0.001, 0.001], y: 0.32, lzs: [-0.78, 0.78], face: [0, Math.PI] },
  cafe_duo: { seats: [-0.001, 0.001], y: 0.55, lzs: [-0.72, 0.72], face: [0, Math.PI] },
  bear_sofa: { seats: [-0.34, 0.34], y: 0.5, lz: 0.12 },
  theater_seat: { seats: [-0.4, 0.4], y: 0.55 },
});
Object.assign(FURN_FOOT, { loveseat: [0.85, 0.42], duo_swing: [1.0, 0.55], seesaw: [1.6, 0.2], duo_hammock: [1.2, 0.5], kotatsu: [0.55, 0.55], cafe_duo: [0.35, 0.35], bear_sofa: [0.95, 0.6], theater_seat: [0.95, 0.42] });

// ---------------------------------------------------------------- 모양
function duoFurnMesh(type) {
  if (!DUO_FURN[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? makeMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 12), Sp = (r) => new THREE.SphereGeometry(r, 12, 8);
  if (type === 'loveseat') {
    const pink = 0xf2a0b8, deep = 0xe07a98;
    M(Bx(1.6, 0.36, 0.8), pink, 0, 0.32, 0);
    [-0.4, 0.4].forEach((x) => { const h = M(Sp(0.42), deep, x, 0.86, -0.32); h.scale.set(1, 0.9, 0.35); });
    M(new THREE.ConeGeometry(0.42, 0.5, 14), deep, 0, 0.55, -0.32).rotation.z = Math.PI;
    [-0.82, 0.82].forEach((x) => M(Cy(0.17, 0.17, 0.7, 12), pink, x, 0.45, 0).rotation.x = Math.PI / 2);
    [-0.6, 0.6].forEach((x) => [-0.3, 0.3].forEach((z) => M(Cy(0.04, 0.04, 0.16, 6), 0x8a5a33, x, 0.08, z)));
  } else if (type === 'duo_swing') {
    const wood = 0x9a6a3e, rope = 0xe8d8b0;
    [-1.05, 1.05].forEach((x) => { const a = M(Bx(0.12, 2.3, 0.12), wood, x, 1.1, -0.35); a.rotation.x = 0.28; const b = M(Bx(0.12, 2.3, 0.12), wood, x, 1.1, 0.35); b.rotation.x = -0.28; });
    M(Bx(2.3, 0.12, 0.12), wood, 0, 2.2, 0);
    const piv = new THREE.Group(); piv.position.y = 2.15; g.add(piv);
    [-0.85, 0.85].forEach((x) => M(Cy(0.02, 0.02, 1.6, 4), rope, x, -0.8, 0, piv));
    M(Bx(1.8, 0.08, 0.5), 0xc98d55, 0, -1.6, 0, piv);
    M(Bx(1.8, 0.4, 0.06), 0xc98d55, 0, -1.4, -0.24, piv);
    g.userData.swing = piv;
  } else if (type === 'seesaw') {
    M(Bx(0.3, 0.42, 0.3), 0x5a8ad8, 0, 0.21, 0);
    const piv = new THREE.Group(); piv.position.y = 0.45; g.add(piv);
    M(Bx(2.9, 0.08, 0.32), 0xf2c94c, 0, 0.04, 0, piv);
    [-1.25, 1.25].forEach((x) => { M(Bx(0.36, 0.1, 0.34), 0xe8443a, x, 0.11, 0, piv); M(Cy(0.03, 0.03, 0.34, 6), 0x3a3a3a, x * 0.86, 0.26, 0, piv).rotation.x = Math.PI / 2; });
    g.userData.seesaw = piv;
  } else if (type === 'duo_hammock') {
    const wood = 0x8a5a33;
    [-1.2, 1.2].forEach((x) => M(Cy(0.07, 0.08, 1.6, 8), wood, x, 0.8, 0));
    const piv = new THREE.Group(); piv.position.y = 1.35; g.add(piv);
    const net = M(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), new THREE.MeshLambertMaterial({ color: 0xf0e2c0, side: THREE.DoubleSide }), 0, 0.15, 0, piv);
    net.scale.set(1.15, 0.85, 0.55);
    [-1.1, 1.1].forEach((x) => M(Cy(0.015, 0.015, 0.5, 4), 0xd8c8a0, x, -0.05, 0, piv).rotation.z = x > 0 ? 0.9 : -0.9);
    for (let i = -3; i <= 3; i++) M(Bx(0.06, 0.02, 0.9), [0xe8443a, 0x4fb6ff, 0xffd84a][(i + 3) % 3], i * 0.24, -0.52 + Math.abs(i) * 0.04, 0, piv);
    g.userData.hammock = piv;
  } else if (type === 'kotatsu') {
    M(Bx(1.0, 0.06, 1.0), 0xb98352, 0, 0.42, 0);
    const quilt = M(Bx(1.3, 0.3, 1.3), 0xd8606a, 0, 0.22, 0); quilt.scale.y = 1;
    M(Bx(1.32, 0.04, 1.32), 0xf3e6c8, 0, 0.38, 0);
    M(Cy(0.17, 0.13, 0.08, 12), 0xb07a45, 0, 0.49, 0);
    for (let i = 0; i < 5; i++) M(Sp(0.06), 0xff9a2a, Math.cos(i * 1.26) * 0.08, 0.56 + (i === 4 ? 0.05 : 0), Math.sin(i * 1.26) * 0.08);
    [-0.78, 0.78].forEach((z) => M(Bx(0.55, 0.08, 0.55), 0x7a6ab8, 0, 0.04, z));
  } else if (type === 'cafe_duo') {
    M(Cy(0.35, 0.35, 0.04, 16), 0xf6f3ea, 0, 0.74, 0); M(Cy(0.04, 0.05, 0.72, 6), 0x3a3a3a, 0, 0.37, 0); M(Cy(0.2, 0.22, 0.03, 12), 0x3a3a3a, 0, 0.02, 0);
    [-0.12, 0.12].forEach((z, i) => { M(Cy(0.05, 0.04, 0.08, 10), 0xffffff, 0.04 * (i ? 1 : -1), 0.8, z * 1.2); });
    [-0.72, 0.72].forEach((z) => { M(Cy(0.22, 0.22, 0.05, 12), 0xd8606a, 0, 0.5, z); M(Cy(0.03, 0.03, 0.5, 6), 0x3a3a3a, 0, 0.25, z); const bk = M(Bx(0.42, 0.42, 0.04), 0x3a3a3a, 0, 0.75, z + (z > 0 ? 0.2 : -0.2)); bk.material = makeMat(0x3a3a3a); });
    g.userData.cups = true;
  } else if (type === 'bear_sofa') {
    const fur = 0xc98d55, light = 0xf0d2a8;
    const body = M(Sp(0.75), fur, 0, 0.75, -0.42); body.scale.set(1.25, 1, 0.6);
    M(Sp(0.42), fur, 0, 1.55, -0.45);
    [-0.32, 0.32].forEach((x) => { M(Sp(0.15), fur, x, 1.88, -0.45); M(Sp(0.08), light, x, 1.88, -0.36); });
    M(Sp(0.16), light, 0, 1.48, -0.1).scale.set(1.2, 0.8, 0.6);
    M(Sp(0.04), 0x2a1a10, 0, 1.53, -0.02);
    [-0.15, 0.15].forEach((x) => M(Sp(0.035), 0x2a1a10, x, 1.64, -0.08));
    M(Bx(1.5, 0.3, 0.8), light, 0, 0.3, 0.12);
    [-0.85, 0.85].forEach((x) => { const a = M(Sp(0.24), fur, x, 0.62, 0.05); a.scale.set(0.8, 0.8, 1.6); });
  } else if (type === 'theater_seat') {
    const red = 0xc83a3a;
    M(Bx(1.6, 0.18, 0.7), red, 0, 0.42, 0); M(Bx(1.6, 0.75, 0.16), red, 0, 0.82, -0.3);
    [-0.85, 0.85].forEach((x) => M(Bx(0.12, 0.55, 0.7), 0x3a2a24, x, 0.32, 0));
    M(Bx(1.7, 0.1, 0.72), 0x3a2a24, 0, 0.08, 0);
    M(Cy(0.12, 0.09, 0.22, 10), 0xffffff, 0, 0.62, 0.1);
    for (let i = 0; i < 8; i++) M(Sp(0.045), 0xfff2c0, Math.cos(i) * 0.07, 0.76 + (i % 3) * 0.02, 0.1 + Math.sin(i) * 0.07);
    [0, 1, 2].forEach((i) => M(Bx(0.03, 0.22, 0.005), 0xe8443a, Math.cos(i * 2.1) * 0.12, 0.62, 0.1 + Math.sin(i * 2.1) * 0.12));
  }
  return g;
}

// ---------------------------------------------------------------- 움직임
const DUOF = { t: 0, fx: 0 };
const _dfV = new THREE.Vector3();
function duoFurnList() {
  if (state.insideMuseum || state.insideShop) return [];
  if (state.insideHouse) {
    const h = state.houses[state.insideHouse];
    return (h.furniture || []).filter((f) => DUO_FURN[f.type] && f.mesh).map((f) => ({ f, key: typeof HOUSE_SEAT_WRAP !== 'undefined' ? HOUSE_SEAT_WRAP.get(f) : null }));
  }
  return state.placedFurniture.filter((f) => DUO_FURN[f.type] && f.mesh).map((f) => ({ f, key: f }));
}
function tickDuoFurniture(dt, elapsed) {
  players.forEach((p) => { if (p && !p.sit) p.group.rotation.z = 0; });
  DUOF.fx -= dt;
  const puff = DUOF.fx <= 0;
  if (puff) DUOF.fx = 1.4;
  duoFurnList().forEach(({ f, key }) => {
    const m = f.mesh, T = SEAT_TYPES[f.type];
    const sat = players.filter((p) => p && p.visible && p.sit && key && p.sit.furn === key);
    const two = sat.length >= 2;
    const rot = f.rot || 0, c = Math.cos(rot), s = Math.sin(rot);
    const wx = m.position.x, wz = m.position.z, gy = m.position.y;
    // 앉은 사람의 몸을 가구 움직임에 맞춰 옮김 (가구 기준 좌표 → 세계)
    const place = (p, lx, ly, lz) => { p.group.position.set(wx + c * lx + s * lz, gy + ly, wz - s * lx + c * lz); };
    if (m.userData.swing) {
      const P = m.userData.swing;
      const amp = sat.length ? (two ? 0.38 : 0.24) : 0.02;
      P.userData.a = (P.userData.a || 0) + ((amp) - (P.userData.a || 0)) * Math.min(1, dt * 1.5);
      const ang = Math.sin(elapsed * 1.7) * P.userData.a;
      P.rotation.x = ang;
      sat.forEach((p) => {
        const lx = T.seats[p.sit.slot] || 0, r = 2.15 - T.y;
        place(p, lx, 2.15 - r * Math.cos(ang) - SIT_HIP_HEIGHT, r * Math.sin(ang) + 0.06);
        p.group.rotation.x = ang * 0.6;
      });
    } else if (m.userData.seesaw) {
      const P = m.userData.seesaw;
      let ang;
      if (two) ang = Math.sin(elapsed * 2.1) * 0.24;
      else if (sat.length === 1) ang = (sat[0].sit.slot === 0 ? 1 : -1) * 0.24; // 혼자: 내 쪽이 바닥
      else ang = 0;
      P.rotation.z += (ang - P.rotation.z) * Math.min(1, dt * (two ? 8 : 4));
      const a = P.rotation.z;
      sat.forEach((p) => {
        const lx = T.seats[p.sit.slot];
        place(p, lx * Math.cos(a), 0.45 + lx * Math.sin(a) + 0.17 * Math.cos(a) - SIT_HIP_HEIGHT, 0);
      });
      if (two && puff && Math.sin(elapsed * 2.1) > 0.9) sfxQuiet('pluck');
    } else if (m.userData.hammock) {
      const P = m.userData.hammock;
      const ang = Math.sin(elapsed * 1.2) * (two ? 0.12 : sat.length ? 0.08 : 0.03);
      P.rotation.x = ang;
      sat.forEach((p) => { p.group.position.y += Math.sin(elapsed * 1.2) * 0.04; p.group.rotation.z = ang * 0.8; });
    }
    if (two && puff) {
      // 각 기기에서 따로 그림 (방장이 보내지 않음)
      if (f.type === 'loveseat' || f.type === 'bear_sofa') sat.forEach((p) => prankBurst(p.group.position.x, p.group.position.y + 2.1, p.group.position.z, 0xff8fb8, 3));
      if (f.type === 'kotatsu' || f.type === 'cafe_duo') prankBurst(wx, gy + 1.0, wz, 0xffffff, 3);
      if (f.type === 'theater_seat' && !isGuest() && Math.random() < 0.4) sat.forEach((p) => playAnim(p, 'drink', 0.8));
    }
  });
}
function sfxQuiet(n) { try { SFX[n](); } catch (e) {} }
