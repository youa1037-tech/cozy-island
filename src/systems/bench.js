// ============================================================================
// [벤치] 밖에 놓은 벤치에 앉기 — 2인용 (왼쪽·오른쪽 자리)
//  - 벤치 등받이는 모델 기준 -z 쪽 → 앉은 사람은 벤치 회전(rot) 방향(+z)을 봄
//  - 둘이 같은 벤치에 앉으면 하트 + 호감도(하루 상한)
// ============================================================================
const SEAT_TYPES = { bench: { seats: [-0.5, 0.5], y: 0.63 }, log: { seats: [-0.5, 0.5], y: 0.62 }, moon_chair: { seats: [0], y: 0.52 }, picnic_mat: { seats: [-0.5, 0.5], y: 0.3, lie: true },
  haybale: { seats: [0], y: 0.58 }, sunbed: { seats: [0], y: 0.45, lie: true, lieRot: true }, gazebo: { seats: [-0.42, 0.42], y: 0.55, lz: -0.82 } };
// 앉을 수 있는 것: 놓은 가구 + 마을에 원래 있는 의자(광장·전망대·해변)
function allSeats() { if (state.insideMuseum) return typeof AQ3 !== 'undefined' && aqInRoom() ? AQ3.seats : []; return typeof FIXED_SEATS !== 'undefined' ? state.placedFurniture.concat(FIXED_SEATS) : state.placedFurniture; }
function seatName(f) { return f.name || (FURNITURE_CATALOG[f.type] ? FURNITURE_CATALOG[f.type].name : '의자'); }

function seatWorldPos(f, lx) {
  const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0);
  const T = SEAT_TYPES[f.type];
  const si = T && T.lzs ? T.seats.indexOf(lx) : -1; // 자리마다 앞뒤가 다른 가구 (마주 보는 코타츠 등)
  const lz = si >= 0 ? T.lzs[si] : T && T.lz !== undefined ? T.lz : 0.06;
  return { x: f.x + c * lx + s * lz, z: f.z - s * lx + c * lz };
}

// 집 안 침대: 둘이 나란히 누울 수 있음 (머리는 베개 쪽)
function bedSpot() {
  const half = getHouseRoomSize(state.houses[state.insideHouse]) / 2;
  return { x: INTERIOR_ORIGIN.x - (half - 1.7), z: INTERIOR_ORIGIN.z - (half - 1.9) };
}
function findSeatTarget(p) {
  if (state.insideHouse) {
    if (p.sit) return { stand: true };
    { const dk = deskSeatTarget(p); if (dk) return dk; } // 작업 책상 (systems/desk.js)
    { const fs = houseSeatTarget(p); if (fs) return fs; } // 의자·소파·아기 침대 (systems/interior-deco.js)
    const b = bedSpot();
    if (dist2D(p.x, p.z, b.x, b.z) > 2.15) return null;
    let pick = null, pd = Infinity;
    [-0.4, 0.4].forEach((lx, i) => {
      if (players.some((o) => o !== p && o.sit && o.sit.lie && o.sit.slot === i)) return;
      const w = { x: b.x + lx, z: b.z + 0.95 };
      const dd = dist2D(p.x, p.z, w.x, w.z);
      if (dd < pd) { pd = dd; pick = { bed: true, slot: i, w, y: 0.6 }; }
    });
    return pick;
  }
  if (state.insideShop || (state.insideMuseum && !aqInRoom())) return null;
  if (p.sit) return { stand: true };
  if (state.insideMuseum) { let best = null, bd = 1.7; allSeats().forEach((f) => { const d = dist2D(p.x, p.z, f.x, f.z); if (d > bd) return; SEAT_TYPES.bench.seats.forEach((lx, i) => { if (players.some((o) => o !== p && o.sit && o.sit.furn === f && o.sit.slot === i)) return; const w = seatWorldPos(f, lx); const dd = dist2D(p.x, p.z, w.x, w.z); if (!best || dd < best.dd) { best = { f, slot: i, w, y: SEAT_TYPES.bench.y, dd }; bd = d; } }); }); return best; }
  if (state.tool === 'decor') return null; // 가구를 든 상태에선 배치·회수가 먼저
  if (state.droppedItems.some((d) => dist2D(p.x, p.z, d.x, d.z) < 1.3)) return null; // 바로 옆 물건 줍기가 먼저
  { const dk = deskSeatTarget(p); if (dk) return dk; }
  let best = null, bd = 1.7;
  allSeats().forEach((f) => {
    const T = SEAT_TYPES[f.type];
    if (!T) return;
    const d = dist2D(p.x, p.z, f.x, f.z);
    if (d > bd) return;
    // 비어 있는 자리 중 가까운 쪽
    let pick = null, pd = Infinity;
    T.seats.forEach((lx, i) => {
      const w = seatWorldPos(f, lx);
      const taken = players.some((o) => o !== p && o.sit && o.sit.furn === f && o.sit.slot === i);
      if (taken) return;
      const dd = dist2D(p.x, p.z, w.x, w.z);
      if (dd < pd) { pd = dd; pick = { f, slot: i, w, y: T.y }; }
    });
    if (pick) { bd = d; best = pick; }
  });
  return best;
}

function seatPrompt(p) {
  const t = findSeatTarget(p);
  if (!t) return '';
  if (t.stand) return p.sit && p.sit.lie ? '일어나기' : '일어나기';
  if (t.desk) return `${seatName(t.f)}에 앉기`;
  if (t.bed) return bothActive() ? '침대에 눕기 (둘 다 누우면 다음 날)' : '침대에서 자기 (다음 날)';
  const ST = SEAT_TYPES[t.f.type];
  return ST && ST.lie ? `${seatName(t.f)}에 눕기${t.f.type === 'picnic_mat' ? ' (밤하늘 보기)' : ''}` : `${seatName(t.f)}에 앉기`;
}

// 집 안 가구 의자: 방 좌표 → 세계 좌표 포장 (같은 가구는 같은 포장을 써서 '자리 차지' 비교가 맞게)
const HOUSE_SEAT_WRAP = new WeakMap();
function houseSeatTarget(p) {
  const h = state.houses[state.insideHouse];
  if (!h) return null;
  let best = null, bd = 1.5;
  (h.furniture || []).forEach((f) => {
    const T = SEAT_TYPES[f.type];
    if (!T) return;
    let w = HOUSE_SEAT_WRAP.get(f);
    if (!w) { w = { type: f.type }; HOUSE_SEAT_WRAP.set(f, w); }
    w.x = INTERIOR_ORIGIN.x + f.x; w.z = INTERIOR_ORIGIN.z + f.z; w.rot = f.rot || 0;
    const d = dist2D(p.x, p.z, w.x, w.z);
    if (d > bd) return;
    T.seats.forEach((lx, i) => {
      if (players.some((o) => o !== p && o.sit && o.sit.furn === w && o.sit.slot === i)) return;
      const ws = seatWorldPos(w, lx);
      if (!best || d < bd) { best = { f: w, slot: i, w: ws, y: T.y }; bd = d; }
    });
  });
  return best;
}
// 앉기/일어나기를 처리했으면 true
function trySitAction(p) {
  const t = findSeatTarget(p);
  if (!t) return false;
  if (t.stand) { actorStand(p); SFX.step(); return true; }
  if (t.desk) { deskSit(p, t); return true; }
  if (t.bed) {
    actorSit(p, t.w.x, t.w.z, 0, t.y);
    p.sit.lie = true; p.sit.slot = t.slot; p.sit.furn = null;
    SFX.place();
    setBubble(p.id, '💤', 2.2);
    const other = players.find((q) => q !== p);
    if (bothActive() && !(other.sit && other.sit.lie)) showToast(`💤 ${p.id}P가 누웠어요. ${other.id}P도 침대에 누우면 다음 날이 돼요`);
    return true;
  }
  const baseY = groundHeightAt(t.f.x, t.f.z);
  const lie = SEAT_TYPES[t.f.type] && SEAT_TYPES[t.f.type].lie; // 돗자리: 북쪽으로 머리를 두고 누움 → 하늘 보기
  const face = SEAT_TYPES[t.f.type] && SEAT_TYPES[t.f.type].face ? SEAT_TYPES[t.f.type].face[t.slot] || 0 : 0; // 마주 보고 앉기 (systems/duo-furniture.js)
  actorSit(p, t.w.x, t.w.z, lie && !SEAT_TYPES[t.f.type].lieRot ? 0 : (t.f.rot || 0) + face, baseY + t.y);
  p.sit.furn = t.f; p.sit.slot = t.slot; p.sit.lie = !!lie;
  SFX.place();
  const o = players.find((q) => q !== p && q.visible && q.sit && q.sit.furn === t.f);
  if (o) {
    // 둘이 나란히
    setBubble(1, '☺️', 1.8); setBubble(2, '☺️', 1.8);
    spawnHeartBurst(p, 6); spawnHeartBurst(o, 6);
    if (typeof addBond === 'function') addBond('bench', 4, 8);
  }
  return true;
}

// 가구가 치워지면 그 위에 앉아 있던 사람은 일어남
function standFromFurniture(f) {
  players.forEach((p) => { if (p.sit && p.sit.furn === f) actorStand(p); });
}

// 온라인: 상대가 보내온 '앉아 있음' 정보 적용 (가구는 위치로 찾음)
function applyRemoteSit(p, s) {
  if (!s) { if (p.sit) actorStand(p); return; }
  if (p.sit && Math.abs(p.sit.x - s.x) < 0.01 && Math.abs(p.sit.z - s.z) < 0.01) return;
  const f = allSeats().find((q) => dist2D(q.x, q.z, s.fx, s.fz) < 0.05) || null;
  actorSit(p, s.x, s.z, s.r, s.y);
  p.sit.furn = f; p.sit.slot = s.slot; p.sit.lie = !!s.lie; p.sit.cushion = !!s.c; p.sit.desk = s.dk || null;
}
function sitPayload(p) {
  if (!p.sit) return null;
  return { x: p.sit.x, z: p.sit.z, r: p.sit.rotY, y: p.sit.y, slot: p.sit.slot, lie: p.sit.lie ? 1 : 0, c: p.sit.cushion ? 1 : 0, fx: p.sit.furn ? p.sit.furn.x : 0, fz: p.sit.furn ? p.sit.furn.z : 0, dk: p.sit.desk || 0 };
}

// 잠자기: 섬에 있는 사람이 모두 침대에 누우면 잠깐 뒤 다음 날 (온라인 손님은 방장이 판단)
let _sleepT = 0;
function updateSleep(dt) {
  if (typeof isGuest === 'function' && isGuest()) return;
  if (!state.insideHouse || !players) { _sleepT = 0; return; }
  const active = players.filter((p) => p.visible && p.group.visible);
  const lying = active.filter((p) => p.sit && p.sit.lie);
  if (!active.length || lying.length < active.length) { _sleepT = 0; return; }
  _sleepT += dt;
  if (_sleepT < 1.1) return;
  _sleepT = 0;
  active.forEach((p) => actorStand(p));
  advanceDay();
  saveGame();
}
