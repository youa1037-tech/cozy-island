// ============================================================================
// [벤치] 밖에 놓은 벤치에 앉기 — 2인용 (왼쪽·오른쪽 자리)
//  - 벤치 등받이는 모델 기준 -z 쪽 → 앉은 사람은 벤치 회전(rot) 방향(+z)을 봄
//  - 둘이 같은 벤치에 앉으면 하트 + 호감도(하루 상한)
// ============================================================================
const SEAT_TYPES = { bench: { seats: [-0.5, 0.5], y: 0.63 }, log: { seats: [-0.5, 0.5], y: 0.62 } };
// 앉을 수 있는 것: 놓은 가구 + 마을에 원래 있는 의자(광장·전망대·해변)
function allSeats() { return typeof FIXED_SEATS !== 'undefined' ? state.placedFurniture.concat(FIXED_SEATS) : state.placedFurniture; }
function seatName(f) { return f.name || (FURNITURE_CATALOG[f.type] ? FURNITURE_CATALOG[f.type].name : '의자'); }

function seatWorldPos(f, lx) {
  const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0);
  const lz = 0.06;
  return { x: f.x + c * lx + s * lz, z: f.z - s * lx + c * lz };
}

function findSeatTarget(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop) return null;
  if (p.sit) return { stand: true };
  if (state.tool === 'decor') return null; // 가구를 든 상태에선 배치·회수가 먼저
  if (state.droppedItems.some((d) => dist2D(p.x, p.z, d.x, d.z) < 1.3)) return null; // 바로 옆 물건 줍기가 먼저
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
  if (t.stand) return '일어나기';
  return `${seatName(t.f)}에 앉기`;
}

// 앉기/일어나기를 처리했으면 true
function trySitAction(p) {
  const t = findSeatTarget(p);
  if (!t) return false;
  if (t.stand) { actorStand(p); SFX.step(); return true; }
  const baseY = groundHeightAt(t.f.x, t.f.z);
  actorSit(p, t.w.x, t.w.z, t.f.rot || 0, baseY + t.y);
  p.sit.furn = t.f; p.sit.slot = t.slot;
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
  p.sit.furn = f; p.sit.slot = s.slot;
}
function sitPayload(p) {
  if (!p.sit) return null;
  return { x: p.sit.x, z: p.sit.z, r: p.sit.rotY, y: p.sit.y, slot: p.sit.slot, fx: p.sit.furn ? p.sit.furn.x : 0, fz: p.sit.furn ? p.sit.furn.z : 0 };
}
