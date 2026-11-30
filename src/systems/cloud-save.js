// ============================================================================
// [공유 섬] 두 사람이 같이 쓰는 섬 저장 (아티팩트 db · 깃허브 페이지판은 Supabase)
//
//  저장소는 두 가지, 쓰는 법은 같음 (doc(경로).get/set/delete/acquire):
//   - 아티팩트: window.claude.use('db')
//   - 깃허브 페이지판: Supabase 표 cozy_docs + 함수 cozy_get/set/del/acquire (docs/supabase-cozy-docs.sql)
//     사용자 계정이 없어서 기기마다 기기 번호(cozy-device-id)를 만들어 자리 주인으로 씀
//     → 다른 기기로 이어 할 땐 섬 코드를 넣고 '1P 자리 이어 하기'를 고름
//
//  island/main   섬 전체 저장 데이터 (saveGame 형식 그대로)
//  island/seats  자리 배정 { s1: 사용자 id, s2: 사용자 id } — 처음 온 사람이 1P, 두 번째가 2P
//  island/live   지금 섬에 있는 사람 (짧은 임대(lease)로 표시, 20초마다 갱신)
//                { seat, room, at }  → 친구가 타이틀에서 '같이 놀기'로 바로 들어올 수 있게
//
//  - db를 못 쓰는 곳(내려받은 HTML 파일 등)에선 예전처럼 이 브라우저에만 저장
//  - 2P 자리 사람이 혼자 놀 때는 화면상 1P 슬롯에 2P 캐릭터·주머니를 바꿔 끼움 (CLOUD.swapped)
// ============================================================================
const CLOUD = {
  db: null, user: null, uid: null, ok: false,
  seat: 1, seats: null, swapped: false, code: null,
  tab: 't' + Math.random().toString(36).slice(2, 10),
  live: null,            // 지금 섬에 있는 다른 사람 { seat, room, at }
  holdingLive: false, liveTimer: null,
  pending: null, writing: false, lastWritten: '',
  savedAt: 0
};

function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((res) => setTimeout(() => res(null), ms))]);
}

// ---------------------------------------------------------------- 섬 코드
// 섬마다 문서를 따로 씀: islands/<코드>/main · seats · live
// 처음 만든 섬(코드 도입 전)은 예전 경로 island/... 를 그대로 쓰고 코드 'FIRST'로 부름
// 내가 어느 섬에 사는지: members/<사용자 id> = { island: 코드 } (+ 이 브라우저 localStorage)
const ISLAND_CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const LEGACY_CODE = 'FIRST';
const CODE_KEY = 'cozy-island-code';
// ⚠ 아티팩트 db의 문서 경로는 칸 수가 짝수여야 함 (홀수는 컬렉션) → islands/<코드>/parts/<이름> (4칸)
function ipath(name) { return CLOUD.code === LEGACY_CODE ? `island/${name}` : `islands/${CLOUD.code}/parts/${name}`; }
function normIslandCode(c) { return String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6); }
function newIslandCode() { let s = ''; for (let i = 0; i < (CLOUD.sb ? 6 : 5); i++) s += ISLAND_CODE_CHARS[Math.floor(Math.random() * ISLAND_CODE_CHARS.length)]; return s; }

async function readPointer() {
  let code = null;
  if (CLOUD.uid) {
    const p = await withTimeout(CLOUD.db.doc(`members/${CLOUD.uid}`).get(), 6000);
    if (p && p.exists && p.data().island) code = p.data().island;
  }
  if (!code) { try { code = localStorage.getItem(CODE_KEY) || null; } catch (e) {} }
  if (!code && CLOUD.uid) {
    // 코드 도입 전부터 살던 섬
    const s = await withTimeout(CLOUD.db.doc('island/seats').get(), 6000);
    if (s && s.exists && (s.data().s1 === CLOUD.uid || s.data().s2 === CLOUD.uid)) { code = LEGACY_CODE; writePointer(code); }
  }
  return code ? normIslandCode(code) : null;
}
async function writePointer(code) {
  try { if (code) localStorage.setItem(CODE_KEY, code); else localStorage.removeItem(CODE_KEY); } catch (e) {}
  if (CLOUD.uid) { try { await CLOUD.db.doc(`members/${CLOUD.uid}`).set({ island: code || null, at: Date.now() }); } catch (e) {} }
}
// 섬을 바꿀 땐 이 브라우저의 예전 진행이 새 섬에 섞이지 않게 지우고 새로 불러옴
function reloadIntoIsland() {
  try { const old = localStorage.getItem(SAVE_KEY); if (old) localStorage.setItem(SAVE_KEY + '-before-island', old); localStorage.removeItem(SAVE_KEY); } catch (e) {}
  location.reload();
}
async function islandExists(code) {
  const prev = CLOUD.code; CLOUD.code = code;
  try {
    const s = await withTimeout(CLOUD.db.doc(ipath('seats')).get(), 8000);
    if (s && s.exists) return s.data();
    const m = await withTimeout(CLOUD.db.doc(ipath('main')).get(), 8000);
    return m && m.exists ? {} : null;
  } finally { CLOUD.code = prev; }
}
async function cloudCreateIsland() {
  for (let k = 0; k < 6; k++) {
    const code = newIslandCode();
    if (await islandExists(code)) continue;
    CLOUD.code = code;
    await CLOUD.db.doc(ipath('seats')).set({ s1: CLOUD.uid || CLOUD.tab, s2: null });
    await writePointer(code);
    return code;
  }
  throw new Error('code');
}
// 결과: 'ok' | 'none'(없는 섬) | 'full'(두 사람이 이미 살고 있음)
async function cloudJoinIsland(code) {
  code = normIslandCode(code);
  if (!code) return 'none';
  const seats = await islandExists(code);
  if (!seats) return 'none';
  const me = CLOUD.uid || CLOUD.tab;
  if (seats.s1 && seats.s2 && seats.s1 !== me && seats.s2 !== me) return 'full';
  await writePointer(code);
  return 'ok';
}
async function cloudLeaveIsland() { await writePointer(null); }

// 타이틀이 뜨기 전에 호출: 내 섬을 불러오고 내 자리를 정함
async function cloudInit(setStatus) {
  if (!window.claude || typeof window.claude.use !== 'function') return sbCloudInit();
  try {
    setStatus && setStatus('섬에 연결하는 중…');
    const [db, user] = await withTimeout(Promise.all([window.claude.use('db'), window.claude.use('user')]), 10000) || [];
    if (!db) return { ok: false };
    CLOUD.db = db; CLOUD.user = user || null;
    CLOUD.uid = user ? await withTimeout(user.id(), 5000) : null;

    CLOUD.code = await readPointer();
    CLOUD.ok = true;
    if (!CLOUD.code) return { ok: true, loaded: false, hadCloud: false, noIsland: true };
    return await cloudLoadIsland();
  } catch (e) {
    console.warn('[cloud] 초기화 실패', e);
    return { ok: false };
  }
}
// 섬 코드가 정해진 뒤: 섬 데이터 · 자리 · 지금 있는 사람
async function cloudLoadIsland() {
  // 1) 섬 데이터
  const snap = await withTimeout(CLOUD.db.doc(ipath('main')).get(), 10000);
  let loaded = false;
  if (snap && snap.exists) {
    const data = snap.data();
    loaded = applySaveData(JSON.parse(JSON.stringify(data)));
    CLOUD.savedAt = data.savedAt || 0;
    afterCloudApply();
  }
  CLOUD.ok = !!snap;

  // 2) 자리 배정
  if (CLOUD.uid) await claimSeat();

  // 3) 지금 섬에 누가 있는지
  const live = await withTimeout(CLOUD.db.doc(ipath('live')).get(), 6000);
  if (live && live.exists) {
    const L = live.data();
    if (L && L.tab !== CLOUD.tab && Date.now() - (L.at || 0) < 45000) CLOUD.live = { seat: L.seat, room: L.room || null, at: L.at };
  }
  return { ok: CLOUD.ok, loaded, hadCloud: !!(snap && snap.exists) };
}
async function claimSeat() {
  const ref = CLOUD.db.doc(ipath('seats'));
  for (let attempt = 0; attempt < 3; attempt++) {
    const snap = await ref.get();
    const s = snap.exists ? Object.assign({}, snap.data()) : {};
    if (s.s1 === CLOUD.uid) { CLOUD.seat = 1; CLOUD.seats = s; return; }
    if (s.s2 === CLOUD.uid) { CLOUD.seat = 2; CLOUD.seats = s; return; }
    if (s.s1 && s.s2) { CLOUD.seat = 0; CLOUD.seats = s; return; } // 자리가 다 찼음: 구경꾼
    // 빈 자리 차지 (짧은 임대로 동시에 두 명이 같은 자리를 가져가지 않게)
    const lease = await ref.acquire({ holder: CLOUD.tab, ttlMs: 4000 });
    if (!lease.acquired) { await new Promise((r) => setTimeout(r, 900)); continue; }
    const again = await ref.get();
    const cur = again.exists ? Object.assign({}, again.data()) : {};
    delete cur.lease;
    if (!cur.s1) cur.s1 = CLOUD.uid; else if (!cur.s2 && cur.s1 !== CLOUD.uid) cur.s2 = CLOUD.uid;
    await ref.set({ s1: cur.s1 || null, s2: cur.s2 || null });
    CLOUD.seats = cur;
    CLOUD.seat = cur.s1 === CLOUD.uid ? 1 : cur.s2 === CLOUD.uid ? 2 : 0;
    return;
  }
}

// 불러온 뒤 화면 갱신
function afterCloudApply() {
  try {
    rebuildDailyVisuals();
    ['1P', '2P'].forEach((k) => applyHouseExterior(k));
    applySeasonAndGrass(); applyTimeMode();
    updateHUD(); renderSubBar(); updateBondHUD();
    refreshDayWorld();
  } catch (e) { console.warn(e); }
}

// ---------------------------------------------------------------- 섬에 들어가 있음 표시
async function cloudEnterIsland(roomCode) {
  if (!CLOUD.db || !CLOUD.code) return;
  const ref = CLOUD.db.doc(ipath('live'));
  const beat = async () => {
    try {
      const r = await ref.acquire({ holder: CLOUD.tab, ttlMs: 45000, data: { seat: CLOUD.seat, room: roomCode || null, at: Date.now(), tab: CLOUD.tab } });
      CLOUD.holdingLive = r.acquired;
    } catch (e) {}
  };
  await beat();
  clearInterval(CLOUD.liveTimer);
  CLOUD.liveTimer = setInterval(beat, 20000);
}

// ---------------------------------------------------------------- 저장 (한 번에 하나, 모아서)
let _cloudSaveT = null;
function cloudQueueSave(payload) {
  if (!CLOUD.db || !CLOUD.ok || !CLOUD.code || CLOUD.seat === 0 || title.on) return;
  CLOUD.pending = payload;
  clearTimeout(_cloudSaveT);
  _cloudSaveT = setTimeout(cloudFlush, 1500);
}
async function cloudFlush() {
  if (CLOUD.writing || !CLOUD.pending) return;
  const payload = CLOUD.pending; CLOUD.pending = null;
  const json = JSON.stringify(payload);
  if (json === CLOUD.lastWritten) return;
  if (json.length > 240000) { console.warn('[cloud] 저장 데이터가 너무 커요', json.length); return; }
  CLOUD.writing = true;
  try {
    await CLOUD.db.doc(ipath('main')).set(Object.assign(JSON.parse(json), { by: CLOUD.seat, tab: CLOUD.tab }));
    CLOUD.lastWritten = json;
    setCloudBadge('saved');
  } catch (e) {
    setCloudBadge('error', e && e.code);
    if (e && e.code === 'unavailable') setTimeout(() => { if (!CLOUD.pending) CLOUD.pending = payload; cloudFlush(); }, 2000 + Math.random() * 2000);
  }
  CLOUD.writing = false;
  if (CLOUD.pending) setTimeout(cloudFlush, 300);
}
window.addEventListener('pagehide', () => {
  if (CLOUD.pending) cloudFlush();
  // 섬을 떠남: '지금 섬에 있음' 표시를 지움 (못 지워도 45초 뒤 저절로 만료)
  if (CLOUD.holdingLive && CLOUD.db) { try { CLOUD.db.doc(ipath('live')).set({ seat: 0, room: null, at: 0, tab: CLOUD.tab }); } catch (e) {} }
});

function setCloudBadge(kind, code) {
  const b = document.getElementById('cloud-badge');
  if (!b) return;
  b.classList.add('show');
  if (kind === 'saved') { b.textContent = '☁️ 섬 저장됨'; b.classList.remove('err'); }
  else { b.textContent = code === 'invalid_argument' ? '☁️ 저장 권한이 없어요' : '☁️ 저장 실패 · 다시 시도해요'; b.classList.add('err'); }
  clearTimeout(setCloudBadge.t);
  setCloudBadge.t = setTimeout(() => b.classList.remove('show'), kind === 'saved' ? 1600 : 5000);
}

// ---------------------------------------------------------------- 2P 자리로 혼자 놀기
// 1P 슬롯(조작·카메라가 따라가는 쪽)에 2P 캐릭터 몸과 주머니를 바꿔 끼움
function swapSeatBodies() {
  const a = players[0], b = players[1];
  const ra = a.group.children[0], rb = b.group.children[0];
  a.group.remove(ra); b.group.remove(rb);
  a.group.add(rb); b.group.add(ra);
  a.group.children.unshift(a.group.children.pop());
  b.group.children.unshift(b.group.children.pop());
  [a.pivots, b.pivots] = [b.pivots, a.pivots];
  [a.actorRig, b.actorRig] = [b.actorRig, a.actorRig];
  [a.ringMesh, b.ringMesh] = [b.ringMesh, a.ringMesh];
  const ringA = a.group.children.find((o) => o.geometry && o.geometry.type === 'RingGeometry');
  const ringB = b.group.children.find((o) => o.geometry && o.geometry.type === 'RingGeometry');
  if (ringA && ringB) { const c = ringA.material.color.getHex(); ringA.material.color.setHex(ringB.material.color.getHex()); ringB.material.color.setHex(c); }
  [state.pdata[1], state.pdata[2]] = [state.pdata[2], state.pdata[1]];
  CLOUD.swapped = !CLOUD.swapped;
  updateHUD(); renderSubBar();
}

// ---------------------------------------------------------------- 친구에게 선물 두고 가기
function leaveGiftFor(sel) {
  const p = players[0];
  const dx = p.x + Math.sin(p.rotY) * 1.3, dz = p.z + Math.cos(p.rotY) * 1.3;
  if (state.insideShop || state.insideMuseum || state.insideHouse || isWater(dx, dz) || isBlocked(dx, dz, 0.25)) {
    showToast('여기에는 둘 수 없어요!'); return false;
  }
  const mySeat = CLOUD.swapped ? 2 : 1;
  if (sel.category === 'furniture') state.inventory.furniture[sel.itemId] -= 1;
  else if (sel.category === 'seed') state.inventory.seeds[sel.itemId] -= 1;
  else sel.itemObj.count -= 1;
  const obj = sel.itemObj ? { id: sel.itemObj.id, name: sel.itemObj.name, icon: sel.itemObj.icon, price: sel.itemObj.price } : undefined;
  spawnDroppedItem(sel.category, sel.itemId, dx, dz, obj, { from: mySeat, at: Date.now() });
  statInc('gifts');
  SFX.place();
  spawnBurst(dx, 0.4, dz, 0xff8fb8, 10);
  renderSubBar(); saveGame();
  showToast(`🎁 ${3 - mySeat}P가 다음에 들어오면 발견할 거예요!`);
  return true;
}
