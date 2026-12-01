// ============================================================================
// [가구 배치 개선] 꾸미기 도구(🪑)
//  - 놓을 가구가 반투명하게 미리 보이고, 못 놓는 곳이면 빨갛게 + 이유
//  - 가구 크기만큼 자리 검사 (다른 가구·물·건물과 겹치지 않게). 러그·벽걸이는 겹쳐도 됨
//  - 놓인 가구 앞에서 E → 들어서 옮기기 (R 회전, 다시 E로 내려놓기) · 꾹 누르기 → 가방에
//  - 옮길 때 어항 물고기·책상 소품·상 위 음식·도안 표지판 내용도 같이 따라감
//  - 다른 도구로 바꾸면 들고 있던 가구는 원래 자리로
//  - 실내·실외 같은 방식. 온라인: 판정은 방장, 미리보기는 각자 화면에서
// ============================================================================
const DECOR = { ghost: {}, bounce: {} };
const DECOR_TOUCH = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
const decorKeyHint = (s) => (DECOR_TOUCH ? '' : s);

function decorWhere() {
  if (state.insideShop || state.insideMuseum) return null;
  return state.insideHouse || 'o';
}
function decorList(where) {
  if (where === 'o') return state.placedFurniture;
  const h = state.houses[where];
  return h ? h.furniture : [];
}
function decorOrigin(where) { return where === 'o' ? { x: 0, z: 0 } : INTERIOR_ORIGIN; }
function decorCarry(pid) { const inv = state.pdata[pid] && state.pdata[pid].inventory; return (inv && inv.carry) || null; }

// 가구가 바닥에서 차지하는 점들 (회전 반영, 세계 좌표)
function decorFootPts(type, wx, wz, rot) {
  const ft = furnFoot(type) || [0.2, 0.2];
  const c = Math.cos(rot || 0), s = Math.sin(rot || 0);
  const pts = [];
  [-0.85, 0, 0.85].forEach((ax) => [-0.85, 0, 0.85].forEach((az) => {
    const lx = ax * ft[0], lz = az * ft[1];
    pts.push([wx + c * lx + s * lz, wz - s * lx + c * lz]); // furnHit의 역회전과 맞춤
  }));
  return pts;
}

// 여기에 놓을 수 있나? → '' 이면 가능, 아니면 이유
function decorWhyNot(where, type, lx, lz, rot, ignore) {
  const O = decorOrigin(where), wx = O.x + lx, wz = O.z + lz;
  const pass = !furnFoot(type);
  const here = where === 'o' ? !state.insideHouse && !state.insideShop && !state.insideMuseum : state.insideHouse === where;
  if (where === 'o' && !here) { /* 다른 곳에 있을 땐 지형 검사 없이 가구끼리만 */ } else if (where === 'o') {
    if (isWater(wx, wz) || isBlocked(wx, wz, 0.3)) return '여기엔 못 놓아요';
    if (!pass && decorFootPts(type, wx, wz, rot).some(([x, z]) => isWater(x, z) || isBlocked(x, z, 0.02))) return '물이나 건물에 걸려요';
  } else {
    const h = state.houses[where];
    const half = getHouseRoomSize(h) / 2, lim = Math.floor(half) - 1;
    if (lx < -lim || lx > lim || lz < -lim || lz > lim - 1) return '벽이나 현관 매트엔 못 놓아요';
    const bx = -(half - 1.7), bz = -(half - 1.9);
    const inBed = (x, z) => Math.abs(x - bx) < 1.05 && Math.abs(z - bz) < 1.35;
    if (inBed(lx, lz) || (!pass && decorFootPts(type, lx, lz, rot).some(([x, z]) => inBed(x, z)))) return '침대 자리예요';
  }
  const me = { type, rot };
  for (const f of decorList(where)) {
    if (f === ignore) continue;
    const ow = O.x + f.x, oz = O.z + f.z;
    const fPass = !furnFoot(f.type);
    if (pass || fPass) {
      if (pass && fPass && dist2D(ow, oz, wx, wz) < 0.6) return `${FURNITURE_CATALOG[f.type].name} 자리예요`; // 러그끼리 같은 칸만 막음
      continue; // 러그 위 탁자, 벽걸이 밑 소파 등은 괜찮음
    }
    if (dist2D(ow, oz, wx, wz) > 4) continue;
    if (decorFootPts(type, wx, wz, rot).some(([x, z]) => furnHit(f, ow, oz, x, z, 0.02)) || decorFootPts(f.type, ow, oz, f.rot || 0).some(([x, z]) => furnHit(me, wx, wz, x, z, 0.02))) {
      return `${FURNITURE_CATALOG[f.type].name}와(과) 겹쳐요`;
    }
  }
  return '';
}

// 지금 바라보는 곳: 무엇을 할지 (state는 이 플레이어 것으로 불러야 함)
function decorTarget(p) {
  const where = decorWhere();
  if (!where || (where === 'o' && inForest(p.x, p.z))) return null;
  const O = decorOrigin(where), list = decorList(where);
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const reach = where === 'o' ? 1.65 : 1.6;
  const ax = p.x + fx * reach, az = p.z + fz * reach;
  const lx = Math.round(ax - O.x), lz = Math.round(az - O.z);
  const carry = decorCarry(p.id);
  const T = { where, lx, lz, wx: O.x + lx, wz: O.z + lz, carry, target: null };
  if (!carry) {
    let best = null, bd = 99;
    list.forEach((f) => {
      const ow = O.x + f.x, oz = O.z + f.z, d = dist2D(ax, az, ow, oz);
      const hit = furnFoot(f.type) ? furnHit(f, ow, oz, ax, az, 0.3) || d < 0.75 : d < 0.9;
      if (!hit) return;
      const score = d + (furnFoot(f.type) ? 0 : 0.6); // 러그보다 그 위 가구가 먼저
      if (score < bd) { bd = score; best = f; }
    });
    if (best) { T.target = best; return T; }
  }
  T.type = carry ? carry.type : state.selectedFurniture;
  T.rot = state.decorRotation || 0;
  T.have = !!carry || (state.inventory.furniture[T.type] || 0) > 0;
  T.why = !FURNITURE_CATALOG[T.type] ? '가구를 골라요' : !T.have ? '' : decorWhyNot(where, T.type, lx, lz, T.rot, null);
  return T;
}

function decorPrompt(p) {
  const T = decorTarget(p);
  if (!T) return '';
  if (T.target) return `${FURNITURE_CATALOG[T.target.type].name} 옮기기 · 꾹 누르면 가방에`;
  const nm = FURNITURE_CATALOG[T.type] ? FURNITURE_CATALOG[T.type].name : '';
  if (T.carry) return T.why ? `🚫 ${T.why}` : `${nm} 내려놓기${decorKeyHint(' · R 회전')}`;
  if (!T.have) return '가방에서 놓을 가구를 골라요';
  return T.why ? `🚫 ${T.why}` : `${nm} 놓기${decorKeyHint(' · R 회전')}`;
}

// ---------------------------------------------------------------- 위치에 붙은 내용(어항·책상·상·표지판)
function decorStores() {
  const S = [];
  if (state.desks) S.push(state.desks);
  if (state.yard) S.push(state.yard);
  if (typeof tablesObj === 'function') S.push(tablesObj());
  if (typeof signsObj === 'function') S.push(signsObj());
  return S;
}
function decorTakeData(f, where) {
  const k = deskKeyFor(f, where), out = [];
  decorStores().forEach((S, i) => { if (S[k] !== undefined) { out.push([i, S[k]]); delete S[k]; } });
  return out;
}
function decorPutData(f, where, data) {
  if (!data || !data.length) return;
  const k = deskKeyFor(f, where), S = decorStores();
  data.forEach(([i, v]) => { if (S[i]) S[i][k] = v; });
}

// 가구 하나 세우기 (실내는 지금 그 집 안일 때만 모형을 만듦)
function decorSpawn(where, type, lx, lz, rot, extra) {
  const e = Object.assign({ id: Date.now() + Math.random(), type, x: lx, z: lz, rot }, extra || {});
  const O = decorOrigin(where);
  if (where === 'o' || state.insideHouse === where) {
    const mesh = buildFurnitureMesh(type);
    mesh.position.set(O.x + lx, where === 'o' ? groundHeightAt(lx, lz) : 0, O.z + lz);
    mesh.rotation.y = rot;
    scene.add(mesh);
    e.mesh = mesh;
    if (where !== 'o') state.indoorMeshes.push(mesh);
  }
  decorList(where).push(e);
  return e;
}
function decorUnspawn(where, f) {
  const list = decorList(where), i = list.indexOf(f);
  if (i >= 0) list.splice(i, 1);
  standFromFurniture(f);
  if (f.mesh) {
    scene.remove(f.mesh); disposeGeometries(f.mesh);
    const k = state.indoorMeshes.indexOf(f.mesh); if (k >= 0) state.indoorMeshes.splice(k, 1);
  }
}
function decorAfter(where) {
  if (where !== 'o' && state.insideHouse === where) { const el = document.getElementById('hra-score'); if (el) el.textContent = `⭐ ${computeInteriorScore(state.houses[where])}점`; }
  if (typeof refreshMachineMarks === 'function') refreshMachineMarks();
  renderSubBar(); saveGame();
}

// ---------------------------------------------------------------- E (꾹이면 p.castPower = 1)
function decorAct(p) {
  const T = decorTarget(p);
  if (!T) return false;
  const inv = state.inventory, fx = T.wx, fz = T.wz;
  // 1) 들고 있던 가구 내려놓기
  if (T.carry) {
    if (T.why) { showToast(`🚫 ${T.why}`); return true; }
    const c = T.carry;
    const e = decorSpawn(T.where, c.type, T.lx, T.lz, T.rot, c.proc ? { proc: c.proc } : null);
    decorPutData(e, T.where, c.data);
    inv.carry = null;
    p.swingTimer = 0.25; SFX.place();
    spawnBurst(fx, (T.where === 'o' ? groundHeightAt(fx, fz) : 0) + 0.5, fz, 0xfff0b5, 8);
    decorAfter(T.where);
    return true;
  }
  // 2) 놓인 가구: 꾹 → 가방에 / 톡 → 들기
  if (T.target) {
    const f = T.target, nm = FURNITURE_CATALOG[f.type].name;
    const deskKey = deskKeyFor(f, T.where);
    if (players.some((q) => q.sit && q.sit.desk === deskKey)) { showToast('🪑 누가 앉아 있는 책상은 못 옮겨요'); return true; }
    if (p.castPower >= 1) {
      if (f.proc) { showToast('안에 든 게 완성될 때까지 가방에 넣을 수 없어요'); return true; }
      if (deskBlockRemove(f, T.where) || yardBlockRemove(f, T.where)) return true;
      decorUnspawn(T.where, f);
      inv.furniture[f.type] = (inv.furniture[f.type] || 0) + 1;
      SFX.pickup();
      showToast(`🎒 ${nm}을(를) 가방에 넣었어요`);
      decorAfter(T.where);
      return true;
    }
    const data = decorTakeData(f, T.where);
    decorUnspawn(T.where, f);
    inv.carry = { type: f.type, proc: f.proc || null, data, from: { where: T.where, x: f.x, z: f.z, rot: f.rot || 0 } };
    state.decorRotation = f.rot || 0;
    p.swingTimer = 0.2; SFX.pickup();
    decorAfter(T.where);
    return true;
  }
  // 3) 빈 자리에 새로 놓기
  if (!T.have) { showToast('가방(🎒)에서 놓을 가구를 골라요'); return true; }
  if (T.why) { showToast(`🚫 ${T.why}`); return true; }
  decorSpawn(T.where, T.type, T.lx, T.lz, T.rot);
  inv.furniture[T.type] -= 1;
  p.swingTimer = 0.25; SFX.place();
  spawnBurst(fx, (T.where === 'o' ? groundHeightAt(fx, fz) : 0) + 0.5, fz, 0xfff0b5, 8);
  decorAfter(T.where);
  return true;
}

// 꾹 누르기 대상인가 (systems/fishing.js castCanCharge)
function decorCanHold(p) {
  if (withPid(p.id, () => state.tool) !== 'decor' || decorCarry(p.id)) return false;
  const T = withPid(p.id, () => decorTarget(p));
  return !!(T && T.target);
}

// 다른 도구로 바꾸면 들고 있던 가구는 제자리로 (방장·혼자일 때만 판정)
function decorReturnCarry(pid) {
  const inv = state.pdata[pid].inventory, c = inv.carry;
  if (!c) return;
  inv.carry = null;
  const fr = c.from || {};
  const where = fr.where && (fr.where === 'o' || state.houses[fr.where]) ? fr.where : null;
  if (where && FURNITURE_CATALOG[c.type] && !decorWhyNot(where, c.type, fr.x, fr.z, fr.rot, null)) {
    const e = decorSpawn(where, c.type, fr.x, fr.z, fr.rot, c.proc ? { proc: c.proc } : null);
    decorPutData(e, where, c.data);
    showToast(`🪑 들고 있던 ${FURNITURE_CATALOG[c.type].name}은(는) 제자리에 두었어요`);
  } else if (FURNITURE_CATALOG[c.type]) {
    inv.furniture[c.type] = (inv.furniture[c.type] || 0) + 1;
    showToast(`🎒 들고 있던 ${FURNITURE_CATALOG[c.type].name}은(는) 가방에 넣었어요`);
  }
  if (typeof refreshMachineMarks === 'function') refreshMachineMarks();
  saveGame();
}

// ---------------------------------------------------------------- 미리보기 (반투명 가구 + 바닥 테두리)
function decorGhost(i, type) {
  const G = DECOR.ghost[i];
  if (G && G.type === type) return G;
  if (G) { scene.remove(G.group); disposeGeometries(G.group); G.mats.forEach((m) => m.dispose()); }
  const group = buildFurnitureMesh(type);
  const lights = [], mats = [];
  group.traverse((o) => {
    if (o.isLight) { lights.push(o); return; }
    if (!o.material) return;
    const one = (m) => {
      const c = m.clone();
      c.onBeforeCompile = m.onBeforeCompile; // 휜 세상 셰이더 그대로
      c.transparent = true; c.opacity = Math.min(c.opacity === undefined ? 1 : c.opacity, 0.55); c.depthWrite = false;
      if (c.color) c.userData.base = c.color.clone();
      mats.push(c);
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
    o.castShadow = false; o.receiveShadow = false;
    o.renderOrder = 3;
  });
  lights.forEach((l) => l.parent && l.parent.remove(l));
  scene.add(group);
  DECOR.ghost[i] = { type, group, mats, bad: null };
  return DECOR.ghost[i];
}
function decorGhostHide(i) { const G = DECOR.ghost[i]; if (G) G.group.visible = false; }
function decorBounce(i, f) {
  const B = DECOR.bounce[i];
  const m = f && f.mesh;
  if (B && B.mesh !== m) { B.mesh.position.y = B.y; DECOR.bounce[i] = null; }
  if (!m) return;
  if (!DECOR.bounce[i]) DECOR.bounce[i] = { mesh: m, y: m.position.y };
  m.position.y = DECOR.bounce[i].y + Math.abs(Math.sin(performance.now() / 160)) * 0.07;
}

// 매 프레임 (core/main-loop.js 타일 커서 자리에서 부름)
function decorPreview(p, i, pm, elapsed) {
  const T = withPid(p.id, () => decorTarget(p));
  if (!T) { pm.visible = false; decorGhostHide(i); decorBounce(i, null); return; }
  const pulse = 1 + Math.sin(elapsed * 4) * 0.035;
  const baseCol = i === 0 ? 0xfff6dc : 0x9feaf5;
  const gy = (x, z) => (T.where === 'o' ? groundHeightAt(x, z) : 0);
  if (T.target) {
    const f = T.target, O = decorOrigin(T.where), ft = furnFoot(f.type) || [0.5, 0.5];
    const x = O.x + f.x, z = O.z + f.z;
    pm.visible = true;
    pm.position.set(x, gy(x, z) + 0.06, z);
    pm.rotation.y = f.rot || 0;
    pm.scale.set(Math.max(0.8, (ft[0] * 2 + 0.4) / 1.6) * pulse, 1, Math.max(0.8, (ft[1] * 2 + 0.4) / 1.6) * pulse);
    pm.material.color.setHex(0xffe27a);
    decorGhostHide(i);
    decorBounce(i, f);
    return;
  }
  decorBounce(i, null);
  const ok = T.have && !T.why;
  const ft = furnFoot(T.type) || [0.5, 0.5];
  pm.visible = true;
  pm.position.set(T.wx, gy(T.wx, T.wz) + 0.06, T.wz);
  pm.rotation.y = T.rot;
  pm.scale.set(Math.max(0.8, (ft[0] * 2 + 0.4) / 1.6) * pulse, 1, Math.max(0.8, (ft[1] * 2 + 0.4) / 1.6) * pulse);
  pm.material.color.setHex(!T.have ? baseCol : ok ? baseCol : 0xff6b6b);
  if (!T.have || !FURNITURE_CATALOG[T.type]) { decorGhostHide(i); return; }
  const G = decorGhost(i, T.type);
  G.group.visible = true;
  G.group.position.set(T.wx, gy(T.wx, T.wz) + (T.carry ? 0.12 + Math.sin(elapsed * 5) * 0.04 : 0), T.wz);
  G.group.rotation.y = T.rot;
  if (G.bad !== !ok) {
    G.bad = !ok;
    const red = new THREE.Color(0xff5a5a);
    G.mats.forEach((m) => { if (m.userData.base) m.color.copy(m.userData.base).lerp(red, ok ? 0 : 0.65); });
  }
}
function decorPreviewOff(i) { decorGhostHide(i); decorBounce(i, null); }

// ---------------------------------------------------------------- 매 프레임: 도구를 바꾸면 제자리로
function tickDecor() {
  // 손님: 방장이 들어 준 가구는 원래 방향 그대로 미리보기
  if (typeof isGuest === 'function' && isGuest()) {
    const c = decorCarry(LOCAL_PID), sig = c && c.from ? JSON.stringify(c.from) : '';
    if (sig !== DECOR.csig) { DECOR.csig = sig; if (c && c.from) state.pdata[LOCAL_PID].decorRotation = c.from.rot || 0; }
    return;
  }
  [1, 2].forEach((pid) => {
    const d = state.pdata[pid];
    if (d && d.inventory && d.inventory.carry && d.tool !== 'decor') decorReturnCarry(pid);
  });
}

// ---------------------------------------------------------------- 기존 코드에 끼우기
function bindDecorPlace() {
  // 들고 있는 동안엔 책상 소품 올리기보다 내려놓기가 먼저
  const dpt = window.deskPlaceTarget;
  if (dpt) window.deskPlaceTarget = function (p) { if (decorCarry(p.id)) return null; return dpt.apply(this, arguments); };
}
bindDecorPlace();
