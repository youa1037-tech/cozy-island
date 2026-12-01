// ============================================================================
// [옷장 · 머리 위 잡동사니]
//
//  👕 옷장 (메뉴 → 👕 옷장): 모자 · 얼굴 · 목 · 등 4칸 · 상점처럼 사서 입기 (한 번 사면 계속)
//     - 모자·얼굴은 머리 뼈를 따라 움직임 (끄덕이면 같이 끄덕)
//     - 산타 모자는 크리스마스 시즌에만 팔아요
//  🍊 머리 위 잡동사니: 친구가 자리를 비웠거나(30초 넘게 가만히) 집중 중일 때 곁에서 E (집중 중이면 꾹)
//     → 나뭇잎·귤·종이배·바보 선글라스… 를 머리에 슬쩍 (3개까지 쌓임)
//     → 친구가 다시 움직이면 "❓ 내 머리에 이거 뭐야?" · 본인은 E로 내려놓기
//  저장·온라인: state.together.wear / own / head (스냅샷으로 나눔, 사기·입기·얹기는 방장이 처리)
// ============================================================================
const WEAR_SLOTS = [['hat', '🎩 모자'], ['face', '👓 얼굴'], ['neck', '🧣 목'], ['back', '🎒 등'], ['tee', '🎨 도안 티']];
const WEAR = {
  straw: { slot: 'hat', name: '밀짚모자', icon: '👒', price: 600, h: 0.26 },
  beanie: { slot: 'hat', name: '털모자', icon: '🧶', price: 400, h: 0.36 },
  beret: { slot: 'hat', name: '베레모', icon: '🎨', price: 500, h: 0.16 },
  cap: { slot: 'hat', name: '야구모자', icon: '🧢', price: 350, h: 0.22 },
  ribbon: { slot: 'hat', name: '리본 머리띠', icon: '🎀', price: 300, h: 0.12 },
  flower_crown: { slot: 'hat', name: '꽃 화관', icon: '🌸', price: 450, h: 0.1 },
  frog_hat: { slot: 'hat', name: '개구리 모자', icon: '🐸', price: 800, h: 0.42 },
  witch: { slot: 'hat', name: '마법사 모자', icon: '🧙', price: 900, h: 0.7 },
  crown: { slot: 'hat', name: '왕관', icon: '👑', price: 2000, h: 0.28 },
  santa: { slot: 'hat', name: '산타 모자', icon: '🎅', price: 300, h: 0.5, ev: ['xmas_season', 'xmas'] },
  round_glasses: { slot: 'face', name: '동그란 안경', icon: '👓', price: 400 },
  sunglasses: { slot: 'face', name: '선글라스', icon: '🕶️', price: 500 },
  heart_glasses: { slot: 'face', name: '하트 선글라스', icon: '💗', price: 700 },
  blush: { slot: 'face', name: '볼터치 스티커', icon: '😊', price: 200 },
  scarf: { slot: 'neck', name: '빨간 목도리', icon: '🧣', price: 450 },
  bowtie: { slot: 'neck', name: '나비넥타이', icon: '🎀', price: 300 },
  bell: { slot: 'neck', name: '방울 목걸이', icon: '🔔', price: 350 },
  bandana: { slot: 'neck', name: '반다나', icon: '🟦', price: 300 },
  wings: { slot: 'back', name: '천사 날개', icon: '🪽', price: 1500 },
  backpack: { slot: 'back', name: '작은 배낭', icon: '🎒', price: 600 },
};
// 머리 위 잡동사니 (공짜 · 무한)
const HEAD_PROPS = {
  leaf: { name: '나뭇잎', icon: '🍃', h: 0.05 },
  tangerine: { name: '귤', icon: '🍊', h: 0.26 },
  paperboat: { name: '종이배', icon: '⛵', h: 0.14 },
  silly_glasses: { name: '바보 선글라스', icon: '🥸', face: true },
  frog: { name: '개구리', icon: '🐸', h: 0.22 },
  duck: { name: '고무 오리', icon: '🦆', h: 0.28 },
  snail: { name: '달팽이', icon: '🐌', h: 0.2 },
  cookie: { name: '쿠키', icon: '🍪', h: 0.06 },
  flower: { name: '꽃 한 송이', icon: '🌼', h: 0.18 },
};
const HEAD_TOP = { chestnut: 1.7, noir: 1.68 }, HEAD_EYE = { chestnut: 1.06, noir: 1.06 }, HEAD_EYE_Z = { chestnut: 0.47, noir: 0.44 }; // 재 보니 머리 꼭대기 ≈1.7, 눈 ≈1.06, 목 ≈0.7
const TEE_POS = { chestnut: [0.5, 0.31], noir: [0.5, 0.28] }; // 가슴 높이 · 앞
const WEARS = { anchors: {}, sig: {}, built: {}, seen: {}, idle: {}, lastPos: {} };

function wearObj() {
  const T = tgObj();
  if (!T.wear) T.wear = { 1: {}, 2: {} };
  if (!T.own) T.own = { 1: {}, 2: {} };
  if (!T.head) T.head = { 1: [], 2: [] };
  [1, 2].forEach((k) => { T.wear[k] = T.wear[k] || {}; T.own[k] = T.own[k] || {}; T.head[k] = T.head[k] || []; });
  return T;
}
function wearAvail(id) { const W = WEAR[id]; if (!W.ev) return true; const on = eventActiveNow(dateCtx()).map((e) => e.id); return W.ev.some((x) => on.includes(x)); }

// ---------------------------------------------------------------- 3D 모양 (원점 = 붙는 자리, +z = 앞)
function wearMesh(id) {
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? makeMat(c) : c); m.position.set(x || 0, y || 0, z || 0); (par || g).add(m); return m; };
  const Cy = (a, b, h, s) => new THREE.CylinderGeometry(a, b, h, s || 14), Sp = (r, a, b) => new THREE.SphereGeometry(r, a || 12, b || 8), Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const half = (r) => new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2);
  switch (id) {
    // ---- 모자 (원점 = 정수리)
    case 'straw': M(Cy(0.6, 0.62, 0.04, 18), 0xe8c870, 0, 0.02, 0); M(Cy(0.3, 0.33, 0.22), 0xe8c870, 0, 0.13, 0); M(Cy(0.335, 0.335, 0.06), 0xd2453c, 0, 0.06, 0); break;
    case 'beanie': { const b = M(half(0.43), 0xd24a4a, 0, -0.06, 0); b.scale.set(1, 0.85, 1); M(new THREE.TorusGeometry(0.42, 0.06, 6, 18), 0xf3efe2, 0, -0.04, 0).rotation.x = Math.PI / 2; M(Sp(0.1), 0xf3efe2, 0, 0.32, 0); break; }
    case 'beret': { const b = M(Sp(0.4), 0x3a3f6a, 0.04, 0.02, 0); b.scale.set(1.05, 0.3, 1.05); b.rotation.z = -0.25; M(Cy(0.02, 0.02, 0.06, 6), 0x3a3f6a, 0.06, 0.13, 0); break; }
    case 'cap': { const b = M(half(0.4), 0x3d7ad8, 0, -0.05, 0); b.scale.set(1, 0.7, 1); const v = M(Cy(0.26, 0.26, 0.03, 14, 1), 0x2f5fb0, 0, -0.03, 0.36); v.scale.set(1, 1, 0.75); M(Sp(0.04), 0xffffff, 0, 0.23, 0); break; }
    case 'ribbon': { M(new THREE.TorusGeometry(0.4, 0.035, 6, 18, Math.PI), 0xff7aa8, 0, -0.16, 0).rotation.y = Math.PI / 2; [-1, 1].forEach((s) => { const c = M(new THREE.ConeGeometry(0.1, 0.18, 4), 0xff7aa8, 0.2 + s * 0.1, 0.12, 0.05); c.rotation.z = s * Math.PI / 2; }); M(Sp(0.05), 0xff4f8a, 0.2, 0.12, 0.05); break; }
    case 'flower_crown': { M(new THREE.TorusGeometry(0.36, 0.04, 6, 18), 0x5aa84a, 0, 0, 0).rotation.x = Math.PI / 2; for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; M(Sp(0.07), [0xff9ec4, 0xfff27a, 0xffffff][i % 3], Math.cos(a) * 0.36, 0.04, Math.sin(a) * 0.36); } break; }
    case 'frog_hat': { const b = M(half(0.44), 0x6cc25a, 0, -0.05, 0); b.scale.set(1, 0.8, 1); [-1, 1].forEach((s) => { M(Sp(0.11), 0xffffff, s * 0.17, 0.3, 0.18); M(Sp(0.05), 0x1a1a1a, s * 0.17, 0.32, 0.27); }); break; }
    case 'witch': { M(Cy(0.62, 0.62, 0.03, 18), 0x4a3a7a, 0, 0.02, 0); const c = M(new THREE.ConeGeometry(0.3, 0.75, 14), 0x4a3a7a, 0, 0.4, 0); c.rotation.z = 0.15; M(Cy(0.31, 0.31, 0.07), 0xf2c94c, 0, 0.08, 0); break; }
    case 'crown': { M(Cy(0.27, 0.27, 0.16, 14, 1, true), 0xf2c94c, 0, 0.06, 0).material.side = THREE.DoubleSide; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; M(new THREE.ConeGeometry(0.06, 0.14, 4), 0xf2c94c, Math.cos(a) * 0.25, 0.2, Math.sin(a) * 0.25); M(Sp(0.03), [0xe8443a, 0x4fb6ff, 0x5ad18a][i % 3], Math.cos(a) * 0.275, 0.07, Math.sin(a) * 0.275); } break; }
    case 'santa': { const c = M(new THREE.ConeGeometry(0.36, 0.6, 14), 0xd8343a, 0, 0.28, -0.05); c.rotation.x = -0.45; M(new THREE.TorusGeometry(0.36, 0.08, 6, 18), 0xffffff, 0, 0, 0).rotation.x = Math.PI / 2; M(Sp(0.09), 0xffffff, 0, 0.48, -0.25); break; }
    // ---- 얼굴 (원점 = 두 눈 사이)
    case 'round_glasses': [-1, 1].forEach((s) => M(new THREE.TorusGeometry(0.11, 0.018, 6, 16), 0x3a2a20, s * 0.15, 0, 0)); M(Bx(0.08, 0.02, 0.02), 0x3a2a20, 0, 0.01, 0); break;
    case 'sunglasses': [-1, 1].forEach((s) => { const l = M(Bx(0.22, 0.12, 0.02), 0x15151c, s * 0.15, 0, 0); l.rotation.z = s * 0.06; }); M(Bx(0.1, 0.025, 0.02), 0x15151c, 0, 0.03, 0); break;
    case 'heart_glasses': { const sh = new THREE.Shape(); sh.moveTo(0, -0.1); sh.bezierCurveTo(-0.16, 0, -0.1, 0.12, 0, 0.05); sh.bezierCurveTo(0.1, 0.12, 0.16, 0, 0, -0.1); const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false }); [-1, 1].forEach((s) => M(geo, 0xff4f8a, s * 0.15, 0, 0)); M(Bx(0.08, 0.02, 0.02), 0xff4f8a, 0, 0.03, 0); break; }
    case 'blush': [-1, 1].forEach((s) => { const c = M(new THREE.CircleGeometry(0.07, 12), new THREE.MeshBasicMaterial({ color: 0xff8fb0, transparent: true, opacity: 0.8 }), s * 0.24, -0.13, -0.02); c.rotation.y = s * 0.35; }); break;
    case 'silly_glasses': [-1, 1].forEach((s) => { M(new THREE.TorusGeometry(0.12, 0.03, 6, 16), 0x111111, s * 0.16, 0, 0); M(new THREE.CircleGeometry(0.11, 14), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 }), s * 0.16, 0, -0.005); }); M(Sp(0.07), 0xf2a0a0, 0, -0.1, 0.05); { const m = M(Bx(0.26, 0.05, 0.03), 0x2a1a10, 0, -0.18, 0.04); m.rotation.z = 0.02; } break;
    // ---- 목 (원점 = 목)
    case 'scarf': M(new THREE.TorusGeometry(0.3, 0.09, 8, 18), 0xd2453c, 0, 0, 0).rotation.x = Math.PI / 2; { const t = M(Bx(0.13, 0.32, 0.06), 0xd2453c, 0.14, -0.18, 0.28); t.rotation.z = 0.15; } break;
    case 'bowtie': [-1, 1].forEach((s) => { const c = M(new THREE.ConeGeometry(0.09, 0.14, 4), 0xd2453c, s * 0.08, 0, 0.3); c.rotation.z = -s * Math.PI / 2; }); M(Sp(0.04), 0xb02a2a, 0, 0, 0.32); break;
    case 'bell': M(new THREE.TorusGeometry(0.29, 0.035, 6, 18), 0xd2453c, 0, 0, 0).rotation.x = Math.PI / 2; M(Sp(0.08), 0xf2c94c, 0, -0.07, 0.31); break;
    case 'bandana': { const c = M(new THREE.ConeGeometry(0.2, 0.26, 3), 0x3d7ad8, 0, -0.1, 0.26); c.rotation.x = Math.PI; c.scale.z = 0.3; M(new THREE.TorusGeometry(0.29, 0.03, 6, 18), 0x3d7ad8, 0, 0, 0).rotation.x = Math.PI / 2; break; }
    // ---- 등 (원점 = 등 가운데)
    case 'wings': [-1, 1].forEach((s) => { const w = M(Sp(0.3), 0xffffff, s * 0.26, 0.1, -0.1); w.scale.set(1, 0.6, 0.15); w.rotation.z = s * 0.5; w.rotation.y = s * -0.4; w.userData.flap = s; }); break;
    case 'backpack': M(Bx(0.42, 0.46, 0.2), 0xb07a45, 0, 0, -0.08); M(Bx(0.44, 0.16, 0.22), 0x8a5a33, 0, 0.18, -0.08); M(Bx(0.08, 0.06, 0.02), 0xf2c94c, 0, 0.1, 0.035); break;
    // ---- 머리 위 잡동사니 (원점 = 놓이는 바닥)
    case 'leaf': { const l = M(Sp(0.2, 10, 6), 0x6cbf58, 0, 0.02, 0); l.scale.set(0.55, 0.08, 1); l.rotation.y = 0.6; M(Cy(0.01, 0.01, 0.12, 4), 0x5a7a3a, 0.05, 0.04, -0.2).rotation.x = Math.PI / 2; break; }
    case 'tangerine': { const t = M(Sp(0.14), 0xff9a2a, 0, 0.12, 0); t.scale.y = 0.85; const lf = M(Sp(0.06, 8, 6), 0x4caf50, 0.04, 0.24, 0); lf.scale.set(1, 0.3, 0.6); break; }
    case 'paperboat': { M(Bx(0.36, 0.08, 0.16), 0xf7f3e8, 0, 0.05, 0); [-1, 1].forEach((s) => { const w = M(Bx(0.1, 0.08, 0.16), 0xf7f3e8, s * 0.2, 0.08, 0); w.rotation.z = s * 0.6; }); const sail = M(new THREE.ConeGeometry(0.13, 0.24, 3), 0xf7f3e8, 0, 0.2, 0); sail.scale.z = 0.15; break; }
    case 'frog': { const b = M(Sp(0.12), 0x6cc25a, 0, 0.09, 0); b.scale.set(1.1, 0.75, 1); [-1, 1].forEach((s) => { M(Sp(0.045), 0xffffff, s * 0.06, 0.18, 0.06); M(Sp(0.022), 0x111111, s * 0.06, 0.19, 0.1); }); break; }
    case 'duck': { M(Sp(0.13), 0xffd84a, 0, 0.11, 0).scale.set(1, 0.8, 1.2); M(Sp(0.08), 0xffd84a, 0, 0.24, 0.07); const bk = M(new THREE.ConeGeometry(0.035, 0.08, 6), 0xff8a2a, 0, 0.23, 0.17); bk.rotation.x = Math.PI / 2; M(Sp(0.015), 0x111111, 0.04, 0.27, 0.12); break; }
    case 'snail': { const sh = M(new THREE.TorusGeometry(0.08, 0.05, 8, 14), 0xc98d4a, 0, 0.12, 0); sh.rotation.y = Math.PI / 2; const bd = M(Sp(0.06, 8, 6), 0xd8c8a0, 0, 0.04, 0.06); bd.scale.set(0.8, 0.5, 2); M(Cy(0.008, 0.008, 0.08, 4), 0xd8c8a0, 0, 0.09, 0.15); break; }
    case 'cookie': { M(Cy(0.15, 0.15, 0.04, 14), 0xd9a25a, 0, 0.02, 0); for (let i = 0; i < 5; i++) { const a = i * 1.3; M(Sp(0.025, 6, 4), 0x5a3a1e, Math.cos(a) * 0.08, 0.045, Math.sin(a) * 0.08); } break; }
    case 'flower': { M(Cy(0.012, 0.012, 0.16, 4), 0x4caf50, 0, 0.08, 0); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; M(Sp(0.045, 6, 4), 0xffd84a, Math.cos(a) * 0.06, 0.17, Math.sin(a) * 0.06); } M(Sp(0.035, 6, 4), 0xff9a2a, 0, 0.18, 0); break; }
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------------------------------------------------------------- 머리 뼈 따라가기
const _wearV = new THREE.Vector3();
function wearAnchor(p) {
  let A = WEARS.anchors[p.id];
  if (A && A.group.parent === p.group) return A;
  const rig = p.actorRig;
  if (!rig || !rig.joints.head) return null;
  const head = new THREE.Group(); p.group.add(head);
  const body = new THREE.Group(); p.group.add(body);
  A = WEARS.anchors[p.id] = { group: head, body, piv0: null, kind: rig.kind };
  return A;
}
function wearAnchorUpdate(p) {
  const A = wearAnchor(p);
  if (!A) return null;
  const bone = p.actorRig.joints.head.obj;
  bone.getWorldPosition(_wearV);
  p.group.worldToLocal(_wearV);
  if (A.piv0 === null) A.piv0 = _wearV.y;
  A.group.position.copy(_wearV);
  const P = p.actorRig.pose.head;
  A.group.rotation.set(P.x, P.y, P.z);
  A.body.position.set(0, p.actorRig.bob || 0, 0);
  return A;
}

// ---------------------------------------------------------------- 매 프레임: 입은 것 · 얹힌 것
function tickWear(dt, elapsed) {
  if (!players) return;
  const T = wearObj();
  players.forEach((p) => {
    if (!p || !p.group) return;
    const A = wearAnchorUpdate(p);
    if (!A) return;
    const W = T.wear[p.id] || {}, H = T.head[p.id] || [];
    const sig = JSON.stringify([W, H]) + (W.tee && typeof patternById === 'function' ? (patternById(String(W.tee).slice(2)) || {}).px || '' : '');
    if (WEARS.sig[p.id] !== sig) { WEARS.sig[p.id] = sig; wearRebuild(p, A, W, H); }
    // 날개 파닥
    (WEARS.built[p.id] || []).forEach((m) => m.traverse((o) => { if (o.userData.flap) o.rotation.y = o.userData.flap * (-0.4 + Math.sin(elapsed * 4) * 0.15); }));
    // 가만히 있은 시간 (자리 비움)
    // 가만히 선 자리에서 조금이라도 벗어나면 '움직임' (온라인 상대는 위치가 살짝 떨려서 기준점과 비교)
    const lp = WEARS.lastPos[p.id];
    const moved = !lp || Math.hypot(lp[0] - p.x, lp[1] - p.z) > 0.18 || Math.abs(Math.atan2(Math.sin(lp[2] - p.rotY), Math.cos(lp[2] - p.rotY))) > 0.35;
    if (moved) WEARS.lastPos[p.id] = [p.x, p.z, p.rotY];
    WEARS.idle[p.id] = moved || (p.anim && prankLocal(p.id)) || p.swingTimer > 0 ? 0 : (WEARS.idle[p.id] || 0) + dt;
    // 돌아와서 알아차림 (본인 기기에서)
    if (prankLocal(p.id) && H.length > (WEARS.seen[p.id] || 0) && moved && !headBusy(p)) {
      WEARS.seen[p.id] = H.length;
      const names = H.map((k) => HEAD_PROPS[k] ? HEAD_PROPS[k].icon + ' ' + HEAD_PROPS[k].name : '').filter(Boolean).join(' · ');
      showToast(`❓ ${state.coop && !isOnline() ? p.id + 'P: ' : ''}내 머리에 이거 뭐야? ${names}`);
      playAnim(p, 'patted', 1.2);
    }
    if (H.length < (WEARS.seen[p.id] || 0)) WEARS.seen[p.id] = H.length;
  });
}
function wearRebuild(p, A, W, H) {
  (WEARS.built[p.id] || []).forEach((m) => { if (m.parent) m.parent.remove(m); disposeGeometries(m); });
  const out = [];
  const piv = A.piv0 === null ? 1.5 : A.piv0, kind = A.kind;
  const topY = HEAD_TOP[kind] - piv, eyeY = HEAD_EYE[kind] - piv, eyeZ = HEAD_EYE_Z[kind];
  const add = (m, par, x, y, z) => { m.position.set(x, y, z); par.add(m); out.push(m); return m; };
  let stack = topY;
  if (W.hat && WEAR[W.hat]) { add(wearMesh(W.hat), A.group, 0, topY - 0.06, 0); stack = topY - 0.06 + WEAR[W.hat].h; }
  let faceTaken = false;
  if (W.face && WEAR[W.face]) { add(wearMesh(W.face), A.group, 0, eyeY, eyeZ); faceTaken = true; }
  if (W.neck && WEAR[W.neck]) add(wearMesh(W.neck), A.body, 0, 0.72, 0);
  if (W.back && WEAR[W.back]) add(wearMesh(W.back), A.body, 0, 0.62, -0.3);
  if (W.tee && String(W.tee).startsWith('p:')) { // 도안 티: 가슴에 프린트
    const tex = patternTexture(W.tee.slice(2));
    if (tex) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.5 })); add(m, A.body, 0, TEE_POS[kind][0], TEE_POS[kind][1]); }
  }
  H.forEach((k, i) => {
    const D = HEAD_PROPS[k]; if (!D) return;
    if (D.face) { add(wearMesh(k), A.group, 0, eyeY, eyeZ + (faceTaken ? 0.04 : 0)); faceTaken = true; return; }
    const m = add(wearMesh(k), A.group, (i % 2 ? 0.05 : -0.04), stack - 0.02, 0);
    m.rotation.y = i * 1.1;
    stack += D.h;
  });
  WEARS.built[p.id] = out;
}

// ---------------------------------------------------------------- 머리 위 잡동사니 얹기
function headBusy(q) { const st = focusStatusOf(q.id); return !!(st && st.mode !== 'off' && !st.paused); }
function headTarget(p) {
  if (!state.coop && !isOnline()) return null;
  if (p.sit || p.fishing || p.link) return null;
  const q = prankMate(p);
  if (!q || Math.hypot(q.x - p.x, q.z - p.z) > 2.0) return null;
  const away = (WEARS.idle[q.id] || 0) > 30;
  if (!away && !headBusy(q)) return null;
  return (wearObj().head[q.id] || []).length < 3 ? q : null;
}
function headPrompt(p) {
  const q = headTarget(p);
  if (!q) return '';
  return typeof togetherPrompt === 'function' && togetherPrompt(p) ? '' : `🍊 ${q.id}P 머리에 몰래 뭐 얹기`;
}
// 실행 키: 커피·응원이 있으면 꾹 눌러야 열림 (짧게는 커피)
function tryHeadPicker(p) {
  const q = headTarget(p);
  if (!q) return false;
  if (typeof togetherPrompt === 'function' && togetherPrompt(p) && !(p.castPower >= 1)) return false;
  openHeadPicker(q.id, p.id);
  return true;
}
function openHeadPicker(qid, pid) {
  WEARS.pick = { q: qid, p: pid };
  const body = document.getElementById('head-body');
  body.innerHTML = `<div class="cook-more" style="margin:0 0 10px">쉿… ${qid}P 머리에 슬쩍 올려 둬요 (3개까지 쌓여요)</div>`;
  const grid = document.createElement('div'); grid.className = 'head-grid';
  Object.keys(HEAD_PROPS).forEach((k) => {
    const D = HEAD_PROPS[k];
    const b = document.createElement('button'); b.type = 'button'; b.className = 'head-btn';
    b.innerHTML = `<span>${D.icon}</span>${D.name}`;
    b.onclick = () => { closeHeadPicker(); ACTIVE_PID = pid; headPlace(qid, k); };
    grid.appendChild(b);
  });
  body.appendChild(grid);
  document.getElementById('head-modal').classList.add('show');
  SFX.ui();
}
function closeHeadPicker() { document.getElementById('head-modal').classList.remove('show'); }
function headPlace(qid, k) {
  const T = wearObj(), L = T.head[qid];
  if (!HEAD_PROPS[k] || L.length >= 3) return;
  if (HEAD_PROPS[k].face && L.some((x) => HEAD_PROPS[x] && HEAD_PROPS[x].face)) return;
  L.push(k);
  const p = players[ACTIVE_PID - 1], q = players[qid - 1];
  if (p && q) { p.rotY = Math.atan2(q.x - p.x, q.z - p.z); playAnim(p, 'pat', 0.8); }
  sfxBoth('pluck');
  netToastFor(ACTIVE_PID, `🤫 ${qid}P 머리에 ${HEAD_PROPS[k].icon} ${HEAD_PROPS[k].name}을(를) 올려 뒀어요`);
  statInc('headProp');
  saveGame();
}
// 본인: 머리 위 물건 내려놓기
function headClear(pid) {
  const T = wearObj();
  if (!T.head[pid] || !T.head[pid].length) return;
  T.head[pid] = [];
  const p = players[pid - 1];
  if (p) { playAnim(p, 'shake', 0.8); spawnBurst(p.x, prankGy(p) + 2.1, p.z, 0xffe6a8, 8); }
  sfxBoth('drop');
  saveGame();
}

// ---------------------------------------------------------------- 옷장 창
function openWardrobe(pid) {
  WEARS.pid = pid || (isOnline() ? LOCAL_PID : 1);
  WEARS.tab = WEARS.tab || 'hat';
  renderWardrobe();
  document.getElementById('wear-modal').classList.add('show');
  SFX.ui();
}
function closeWardrobe() { document.getElementById('wear-modal').classList.remove('show'); }
function renderWardrobe() {
  const body = document.getElementById('wear-body');
  const pid = WEARS.pid, T = wearObj(), W = T.wear[pid], own = T.own[pid];
  body.innerHTML = '';
  if (state.coop && !isOnline()) {
    const who = document.createElement('div'); who.className = 'dex-tabs';
    [1, 2].forEach((k) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dex-tab' + (pid === k ? ' on' : ''); b.textContent = `${k}P`; b.onclick = () => { WEARS.pid = k; renderWardrobe(); }; who.appendChild(b); });
    body.appendChild(who);
  }
  const tabs = document.createElement('div'); tabs.className = 'dex-tabs';
  WEAR_SLOTS.forEach(([k, lbl]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'dex-tab' + (WEARS.tab === k ? ' on' : ''); b.textContent = lbl; b.onclick = () => { WEARS.tab = k; renderWardrobe(); }; tabs.appendChild(b); });
  body.appendChild(tabs);
  const bells = withPid(pid, () => state.bells);
  const grid = document.createElement('div'); grid.className = 'wear-grid';
  // 벗기
  { const b = document.createElement('button'); b.type = 'button'; b.className = 'wear-card' + (!W[WEARS.tab] ? ' on' : ''); b.innerHTML = '<div class="wear-ico">🚫</div><div class="wear-nm">안 입기</div>'; b.onclick = () => wearOp(pid, 'equip', WEARS.tab, ''); grid.appendChild(b); }
  if (WEARS.tab === 'tee') { // 내 도안을 가슴에 프린트 (systems/patterns.js)
    patternsArr().forEach((P) => {
      const id = 'p:' + P.id, on = W.tee === id;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'wear-card' + (on ? ' on' : '');
      const im = patCanvas(P.px, 40); im.className = 'pat-mini';
      b.appendChild(im); b.insertAdjacentHTML('beforeend', `<div class="wear-nm">${P.n.replace(/[<>&]/g, '')}</div><div class="wear-pr">${on ? '입는 중' : '입기'}</div>`);
      b.onclick = () => wearOp(pid, 'equip', 'tee', id);
      grid.appendChild(b);
    });
    body.appendChild(grid);
    if (!patternsArr().length) { const h = document.createElement('div'); h.className = 'cook-more'; h.textContent = '메뉴 → 🎨 도안에서 그림을 그리면 여기서 입을 수 있어요'; body.appendChild(h); }
    return;
  }
  Object.keys(WEAR).filter((id) => WEAR[id].slot === WEARS.tab).forEach((id) => {
    const D = WEAR[id], has = !!own[id], on = W[D.slot] === id, avail = wearAvail(id);
    if (!has && !avail) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'wear-card' + (on ? ' on' : '') + (has ? '' : ' shop');
    b.innerHTML = `<div class="wear-ico">${D.icon}</div><div class="wear-nm">${D.name}</div><div class="wear-pr">${has ? (on ? '입는 중' : '입기') : D.price.toLocaleString() + '벨'}${D.ev && !has ? ' · 🎄한정' : ''}</div>`;
    if (!has && bells < D.price) b.classList.add('poor');
    b.onclick = () => wearOp(pid, has ? 'equip' : 'buy', D.slot, id);
    grid.appendChild(b);
  });
  body.appendChild(grid);
}
// 방장에서 실행 (손님은 rpc 'wear')
function wearOp(pid, op, slot, id) {
  const T = wearObj();
  if (op === 'buy') {
    const D = WEAR[id];
    if (!D || T.own[pid][id] || !wearAvail(id)) return;
    const ok = withPid(pid, () => { if (state.bells < D.price) return false; state.bells -= D.price; return true; });
    if (!ok) { netToastFor(pid, '벨이 부족해요!'); return; }
    T.own[pid][id] = 1;
    T.wear[pid][D.slot] = id;
    sfxBoth('coin');
    netToastFor(pid, `${D.icon} ${D.name}을(를) 샀어요!`);
    updateHUD();
  } else if (op === 'equip') {
    if (id && !String(id).startsWith('p:') && !T.own[pid][id]) return;
    T.wear[pid][slot] = id || '';
    if (!id) delete T.wear[pid][slot];
    SFX.ui();
  }
  saveGame();
  if (document.getElementById('wear-modal').classList.contains('show')) renderWardrobe();
}

function bindWear() {
  document.getElementById('btn-wear').addEventListener('click', () => { document.getElementById('hud-menu').classList.remove('open'); openWardrobe(); });
  document.getElementById('btn-close-wear').addEventListener('click', closeWardrobe);
  document.getElementById('btn-close-head').addEventListener('click', closeHeadPicker);
}
