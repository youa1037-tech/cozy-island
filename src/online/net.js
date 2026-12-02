// ============================================================================
// [온라인] 각자 자기 기기로 함께 플레이 (방장 = 1P, 손님 = 2P)
//  - 연결: Supabase Realtime Broadcast 채널 (방 번호로 구분, DB 사용 안 함)
//  - 이동: 각자 기기가 자기 캐릭터를 움직이고 위치를 보냄 (손잡기·업기 중엔 방장이 둘 다 계산)
//  - 마을·주머니·호감도: 방장 기기가 기준. 손님의 행동은 방장에게 보내 실행하고, 바뀐 부분만 손님에게 돌려줌
//  - 저장: 방장 기기에만 (손님의 주머니도 방장 저장에 같이 들어감)
// ============================================================================
const SB_URL = 'https://umdaykqcffhdozrslzol.supabase.co'; // Cozy island 프로젝트 (공유 저장 · 온라인)
const SB_ANON = 'sb_publishable_xmMHfNgFSbT6grZ6DfxCRQ_hqjWWGNr'; // 공개용 키 (service_role 아님)
let LOCAL_PID = 1;
const NET = {
  mode: 'off', room: null, send: null, close: null, ready: false,
  peer: false, lastHeard: 0, applying: false, remote: false, internalCoop: false,
  remoteInput: [0, 0], localInput: [0, 0], lastSec: {}, snapT: 0, poseT: 0, fullT: 0, pingT: 0,
  toGuest: null, orig: {}, welcomed: false
};
function isOnline() { return NET.mode !== 'off'; }
function isHost() { return NET.mode === 'host'; }
function isGuest() { return NET.mode === 'guest'; }
function whereKey() { return `${state.insideHouse || ''}|${state.insideMuseum ? state.museumRoom : ''}|${state.insideShop ? 1 : 0}`; }
function netRoomCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = ''; for (let i = 0; i < 4; i++) c += A[Math.floor(Math.random() * A.length)];
  return c;
}

function netConnect(mode, room, onReady, onFail) {
  NET.mode = mode; NET.room = room;
  LOCAL_PID = mode === 'guest' ? 2 : 1;
  ACTIVE_PID = LOCAL_PID;
  // 1순위: Claude 아티팩트의 room 기능 (아티팩트 페이지에선 외부 WebSocket이 막혀 있음)
  if (window.claude && typeof window.claude.use === 'function' && !/[?&]net=(local|supabase)/.test(location.search)) {
    netConnectRoom(room, onReady, onFail);
    return;
  }
  const useLocal = /[?&]net=local/.test(location.search) || !window.supabase;
  if (useLocal) {
    // 같은 브라우저의 탭끼리 시험용
    const bc = new BroadcastChannel('cozy-island-' + room);
    NET.send = (t, p) => bc.postMessage({ t, p });
    bc.onmessage = (e) => netOnMessage(e.data.t, e.data.p);
    NET.close = () => bc.close();
    setTimeout(() => { NET.ready = true; onReady(); }, 60);
    return;
  }
  try {
    const client = window.supabase.createClient(SB_URL, SB_ANON, { realtime: { params: { eventsPerSecond: 40 } } });
    const ch = client.channel('cozy-island-' + room, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: 'm' }, ({ payload }) => netOnMessage(payload.t, payload.p));
    let done = false;
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED' && !done) { done = true; NET.ready = true; onReady(); }
      else if ((status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') && !done) { done = true; onFail && onFail(status); }
    });
    NET.send = (t, p) => { if (NET.ready) ch.send({ type: 'broadcast', event: 'm', payload: { t, p } }); };
    NET.close = () => { try { client.removeChannel(ch); } catch (e) {} };
  } catch (e) { onFail && onFail(String(e)); }
}

// ---- 아티팩트 room 연결: 위치(pose)는 presence로, 나머지는 'm' 이벤트로 (4KB 넘으면 나눠 보냄)
function netConnectRoom(code, onReady, onFail) {
  let done = false;
  const fail = (why) => { if (!done) { done = true; onFail && onFail(why); } };
  const timer = setTimeout(() => fail('room 연결 시간 초과'), 12000);
  window.claude.use('room').then(async (lobby) => {
    if (!lobby) { clearTimeout(timer); fail('이 화면에서는 온라인 연결을 쓸 수 없어요'); return; }
    let r;
    try { r = await lobby.join('cozy-' + code.toLowerCase()); }
    catch (e) { clearTimeout(timer); fail(e && e.code === 'not_permitted' ? '이 아티팩트에 참여 권한이 없어요' : (e && e.code) || '방 참가 실패'); return; }
    NET.usePeers = true;
    const chunks = new Map();
    r.on('m', (msg) => {
      if (msg.sameTab || !msg.data) return;
      const d = msg.data;
      if (d.c) {
        let c = chunks.get(d.c);
        if (!c) { c = { parts: [], got: 0, at: performance.now() }; chunks.set(d.c, c); }
        if (!c.parts[d.i]) { c.parts[d.i] = d.d; c.got++; }
        if (c.got === d.n) { chunks.delete(d.c); try { const o = JSON.parse(c.parts.join('')); netOnMessage(o.t, o.p); } catch (e) {} }
        if (chunks.size > 20) chunks.forEach((v, k) => { if (performance.now() - v.at > 10000) chunks.delete(k); });
        return;
      }
      netOnMessage(d.t, d.p);
    }, (err) => { if (NET.peer) netPeerLost(false); });
    let lastPose = null;
    r.onPeers((ch) => {
      ch.peers.forEach((pe) => {
        if (pe.sameTab || pe.kind !== 'viewer') return;
        const ps = pe.presence && pe.presence.pose;
        if (ps && ps !== lastPose) { lastPose = ps; netOnMessage('pose', ps); }
      });
      if (ch.left.some((pe) => !pe.sameTab) && !ch.peers.some((pe) => !pe.sameTab && pe.kind === 'viewer')) netPeerLost(true);
    });
    let seq = 0;
    NET.send = (t, p) => {
      if (t === 'ping') return;
      if (t === 'pose') { r.presence({ pose: p }).catch(() => {}); return; }
      const str = JSON.stringify({ t, p });
      if (str.length < 3600) { r.emit('m', { t, p }).catch(() => {}); return; }
      const id = (++seq) + '-' + Math.random().toString(36).slice(2, 6);
      const n = Math.ceil(str.length / 3200);
      for (let i = 0; i < n; i++) r.emit('m', { c: id, i, n, d: str.slice(i * 3200, (i + 1) * 3200) }).catch(() => {});
    };
    NET.close = () => { r.leave().catch(() => {}); };
    clearTimeout(timer);
    if (!done) { done = true; NET.ready = true; onReady(); }
  }).catch((e) => { clearTimeout(timer); fail(String(e)); });
}

function netFx(fx) { if (isHost() && NET.peer) NET.send('fx', fx); }
// 2P에게 보여야 할 알림은 손님 화면으로, 나머지는 내 화면에
function netToastFor(pid, msg) {
  if (isHost() && pid === 2) { if (NET.peer) NET.send('fx', { k: 'toast', msg }); }
  else showToast(msg);
}

// ---------------------------------------------------------------- 방장: 상태 묶음
function netSections() {
  const plots = []; state.plots.forEach((pl) => plots.push([pl.gx, pl.gz, pl.cropId, pl.stage, pl.watered, { fert: pl.fert || null, dead: !!pl.dead, care: pl.care || [], harvested: !!pl.harvested }]));
  const H = (k) => { const h = state.houses[k]; return { w: h.wallIdx, f: h.floorIdx, r: h.roofIdx || 0, l: h.level || 1, fu: h.furniture.map((f) => [f.type, f.x, f.z, f.rot || 0]) }; };
  return {
    core: { day: state.day, ti: state.timeIndex, se: state.seasonIdx, gr: state.grassPatternIdx, leaf: state.leafFurnitureMode },
    p1: { b: state.pdata[1].bells, inv: state.pdata[1].inventory },
    p2: { b: state.pdata[2].bells, inv: state.pdata[2].inventory },
    plots,
    furn: state.placedFurniture.map((f) => [f.type, f.x, f.z, f.rot || 0, f.proc || null]),
    museum: state.museumDonations,
    houses: { '1P': H('1P'), '2P': H('2P') },
    shopToday: state.shopToday,
    daily: state.daily,
    trees: state.trees,
    focusStats: state.focusStats || {},
    desks: { d: state.desks || {}, pz: state.deskPrize || {} },
    yard: state.yard || {},
    goals: { s: state.stats || {}, g: state.goals || {} },
    board: { n: state.boardNotes || [], s: state.boardSeq || 0, f: state.fortune || {} },
    watch: watchState(),
    school: fishNetPayload(),
    dex: state.fishDex,
    bugs: state.bugs || {},
    cat: { c: state.catalog || {}, s: state.catalogSets || {}, t: state.toys || {}, k: state.cook || {} },
    tg: { t: state.together || {}, l: state.islandLog || [], m: state.museumTags || {}, e: state.events || {} },
    bond: state.bond,
    shells: state.shells.map((x) => x.collected ? 1 : 0),
    mail: state.mail,
    fossils: state.fossilSpots.map((x) => x.dug ? 1 : 0),
    drops: state.droppedItems.map((d) => [d.id, d.category, d.itemId, d.customItemObj, +d.x.toFixed(2), +d.z.toFixed(2), d.gift || null]),
    inside: whereKey(),
    social: {
      req: social.req ? { from: social.req.from, to: social.req.to, type: social.req.type } : null,
      gifts: { 1: social.gifts[1] ? { icon: social.gifts[1].icon, name: social.gifts[1].name, from: social.gifts[1].from } : null, 2: social.gifts[2] ? { icon: social.gifts[2].icon, name: social.gifts[2].name, from: social.gifts[2].from } : null },
      links: players.map((p) => p.link || null)
    },
    fish: players.map((p) => p.fishing ? { zone: p.fishing.zone, tx: p.fishing.tx, tz: p.fishing.tz, st: p.fishing.state } : null)
  };
}
function netSendSnapshot(full) {
  const secs = netSections();
  const out = {};
  let any = false;
  for (const k in secs) {
    const str = JSON.stringify(secs[k]);
    if (full || NET.lastSec[k] !== str) { out[k] = secs[k]; NET.lastSec[k] = str; any = true; }
  }
  if (any) NET.send('snap', out);
}

// ---------------------------------------------------------------- 손님: 상태 적용
// 손님: 방장이 몇 초마다 보내는 전체 상태 중, 지난번과 똑같은 부분은 다시 그리지 않음 (가구·집·나무를 통째로 다시 만들면 화면이 깜빡임)
const NET_HEAVY = ['plots', 'furn', 'houses', 'daily', 'trees'];
function netSkipSame(sn) {
  if (!NET.applied) NET.applied = {};
  let out = sn;
  NET_HEAVY.forEach((k) => {
    if (sn[k] === undefined) return;
    const s = JSON.stringify(sn[k]);
    if (NET.applied[k] === s) { if (out === sn) out = Object.assign({}, sn); delete out[k]; }
    else NET.applied[k] = s;
  });
  return out;
}
function netApplySnapshot(sn) {
  NET.applying = true;
  sn = netSkipSame(sn);
  try {
    if (sn.core) {
      const c = sn.core;
      const look = c.ti !== state.timeIndex || c.se !== state.seasonIdx || c.gr !== state.grassPatternIdx;
      const newDay = c.day !== state.day;
      state.day = c.day; state.timeIndex = c.ti; state.seasonIdx = c.se; state.grassPatternIdx = c.gr;
      if (c.leaf !== state.leafFurnitureMode) { state.leafFurnitureMode = c.leaf; refreshDroppedFurnitureVisuals(); }
      if (look) { applySeasonAndGrass(); if (!state.insideHouse && !state.insideMuseum && !state.insideShop) applyTimeMode(); }
      if (newDay) NET.dayChanged = true;
    }
    if (sn.p1) { state.pdata[1].bells = sn.p1.b; state.pdata[1].inventory = sn.p1.inv; }
    if (sn.p2) { state.pdata[2].bells = sn.p2.b; state.pdata[2].inventory = sn.p2.inv; }
    if (sn.plots) {
      state.plots.forEach((pl) => { scene.remove(pl.group); disposeGeometries(pl.group); });
      state.plots.clear();
      sn.plots.forEach(([gx, gz, c, st, w, ex]) => createOrUpdatePlot(gx, gz, c, st, w, ex || undefined));
    }
    if (sn.furn) {
      state.placedFurniture.forEach((f) => { scene.remove(f.mesh); disposeGeometries(f.mesh); });
      state.placedFurniture = sn.furn.filter((f) => FURNITURE_CATALOG[f[0]]).map(([type, x, z, rot, proc]) => {
        const mesh = buildFurnitureMesh(type);
        mesh.position.set(x, groundHeightAt(x, z), z); mesh.rotation.y = rot; scene.add(mesh);
        return { id: Math.random(), type, x, z, rot, mesh, proc: proc || null };
      });
      refreshMachineMarks();
      // 앉아 있던 벤치 객체가 새로 만들어졌으니 위치로 다시 연결
      players.forEach((p) => { if (p.sit && p.sit.furn) p.sit.furn = allSeats().find((f) => dist2D(f.x, f.z, p.sit.furn.x, p.sit.furn.z) < 0.05) || null; });
    }
    if (sn.museum) state.museumDonations = sn.museum;
    if (sn.shopToday) { state.shopToday = sn.shopToday; if (state.insideShop) buildShopInterior(); }
    if (sn.daily) { state.daily = sn.daily; rebuildDailyVisuals(); }
    if (sn.trees) { state.trees = sn.trees; treeFieldSync(); }
    if (sn.school) fishNetApply(sn.school);
    if (sn.dex) state.fishDex = sn.dex;
    if (sn.bugs) state.bugs = sn.bugs;
    if (sn.tg) { state.events = sn.tg.e || state.events || {}; state.together = sn.tg.t || {}; state.islandLog = sn.tg.l || []; state.museumTags = sn.tg.m || {}; }
    if (sn.cat) { state.catalog = sn.cat.c || {}; state.catalogSets = sn.cat.s || {}; state.toys = sn.cat.t || {}; if (sn.cat.k) state.cook = sn.cat.k; }
    if (sn.focusStats) state.focusStats = sn.focusStats;
    if (sn.yard) state.yard = sn.yard;
    if (sn.goals) { state.stats = sn.goals.s || {}; state.goals = sn.goals.g || {}; renderGoalsUI(); }
    if (sn.board) { const before = (state.boardNotes || []).length; state.boardNotes = sn.board.n || []; state.boardSeq = sn.board.s || 0; state.fortune = sn.board.f || {}; if (state.boardNotes.length !== before) renderBoardNotes(); }
    if (sn.desks) { state.desks = sn.desks.d || {}; state.deskPrize = sn.desks.pz || {}; renderDeskUI(); }
    if (sn.watch) watchOnSnapshot(sn.watch);
    if (NET.dayChanged) { NET.dayChanged = false; refreshDayWorld(); players.forEach((p) => { if (p.sit && p.sit.lie) actorStand(p); }); } // 날짜로 정해지는 조개·웅덩이·날씨 (조개 주운 표시는 아래 shells가 덮어씀)
    if (sn.mail) { state.mail = sn.mail; updateMailboxes(); if (mailUI.view !== 'write') renderMail(); }
    if (sn.bond) { state.bond = sn.bond; updateBondHUD(true); attachCoupleRings(); }
    if (sn.shells) sn.shells.forEach((v, i) => { const x = state.shells[i]; if (x) { x.collected = !!v; x.mesh.visible = !v; } });
    if (sn.fossils) sn.fossils.forEach((v, i) => { const x = state.fossilSpots[i]; if (x) { x.dug = !!v; x.mesh.visible = !v; } });
    if (sn.drops) {
      const want = new Map(sn.drops.map((d) => [d[0], d]));
      state.droppedItems = state.droppedItems.filter((d) => {
        if (want.has(d.id)) { want.delete(d.id); return true; }
        scene.remove(d.mesh); disposeGeometries(d.mesh); return false;
      });
      want.forEach(([id, cat, itemId, obj, x, z, gift]) => {
        spawnDroppedItem(cat, itemId, x, z, obj || undefined, gift || null);
        state.droppedItems[state.droppedItems.length - 1].id = id;
      });
    }
    if (sn.inside !== undefined) netApplyInside(sn.inside);
    if (sn.houses) {
      ['1P', '2P'].forEach((k) => {
        const h = state.houses[k], v = sn.houses[k];
        h.wallIdx = v.w; h.floorIdx = v.f; h.roofIdx = v.r; h.level = v.l;
        h.furniture = v.fu.map(([type, x, z, rot]) => ({ id: Math.random(), type, x, z, rot }));
        applyHouseExterior(k);
      });
      if (state.insideHouse) renderHouseInteriorFurniture(state.insideHouse);
    }
    if (sn.social) {
      const so = sn.social;
      social.req = so.req ? Object.assign({ t: 6 }, so.req) : null;
      social.gifts[1] = so.gifts[1]; social.gifts[2] = so.gifts[2];
      players.forEach((p, i) => { p.link = so.links[i]; });
    }
    if (sn.fish) {
      players.forEach((p, i) => {
        const f = sn.fish[i];
        if (f) { p.fishing = { zone: f.zone, tx: f.tx, tz: f.tz, state: f.st, timer: 99 }; p.bobber.visible = true; p.bobber.position.x = f.tx; p.bobber.position.z = f.tz; }
        else if (p.fishing) { p.fishing = null; p.bobber.visible = false; }
      });
    }
    updateHUD(); renderSubBar();
    if (document.getElementById('bag-modal').classList.contains('show')) renderBag();
    if (document.getElementById('shop-modal').classList.contains('show')) renderShop();
    if (document.getElementById('museum-modal').classList.contains('show')) renderMuseumModal();
  } catch (e) { console.warn('[net] apply 실패', e); }
  NET.applying = false;
}
function netApplyInside(key) {
  if (key === whereKey()) return;
  const [h, mr, sh] = key.split('|');
  if (state.insideShop && sh !== '1') exitShop();
  if (state.insideHouse && state.insideHouse !== h) exitHouse();
  if (state.insideMuseum && !mr) exitMuseum();
  if (h && state.insideHouse !== h) enterHouse(h);
  if (mr) { if (!state.insideMuseum) enterMuseum(); if (state.museumRoom !== mr) switchMuseumRoom(mr); }
  if (sh === '1' && !state.insideShop) enterShop();
}

// ---------------------------------------------------------------- 원격 캐릭터 따라가기
function netFollow(p, dt) {
  const t = p.netTarget;
  if (!t) return;
  const d = dist2D(p.x, p.z, t.x, t.z);
  if (d > 8) { p.x = t.x; p.z = t.z; }
  else { const k = Math.min(1, dt * 12); p.x += (t.x - p.x) * k; p.z += (t.z - p.z) * k; }
  turnToward(p, t.r, dt * 12);
  p.wasMoving = !!t.mv && d > 0.02 || !!t.mv;
  p.running = !!t.rn && p.wasMoving;
  p.sneak = !!t.sn; // 살금살금 (곤충이 덜 놀람)
}

// ---------------------------------------------------------------- 메시지 처리
function netOnMessage(t, p) {
  NET.lastHeard = performance.now();
  if (t === 'hello' && isHost()) {
    if (!NET.peer) netPeerJoined();
    netSendSnapshot(true);
    NET.send('welcome', { room: NET.room, poses: netPosePayload(true) });
    return;
  }
  if (t === 'welcome' && isGuest() && !NET.welcomed) { NET.welcomed = true; NET.peer = true; netGuestStart(p); return; }
  if (t === 'snap' && isGuest()) { if (NET.welcomed) netApplySnapshot(p); else NET.pendingSnap = Object.assign(NET.pendingSnap || {}, p); return; }
  if (t === 'pose') { netOnPose(p); return; }
  if (t === 'rpc' && isHost()) { hostRunRpc(p); return; }
  if (t === 'fx' && isGuest()) { netOnFx(p); return; }
  if (t === 'bye') { netPeerLost(true); return; }
}
function netPosePayload(both) {
  const pack = (pl) => ({ x: +pl.x.toFixed(3), z: +pl.z.toFixed(3), r: +pl.rotY.toFixed(3), mv: pl.wasMoving ? 1 : 0, rn: pl.running ? 1 : 0, sn: pl.sneak ? 1 : 0 });
  const me = players[LOCAL_PID - 1];
  const sel = { tool: state.pdata[LOCAL_PID].tool, s: state.pdata[LOCAL_PID].selectedSeed, fe: state.pdata[LOCAL_PID].selectedFert, sp: state.pdata[LOCAL_PID].selectedSapling, f: state.pdata[LOCAL_PID].selectedFurniture, rot: state.pdata[LOCAL_PID].decorRotation, fl: state.pdata[LOCAL_PID].selectedFlower };
  const out = { pid: LOCAL_PID, w: whereKey(), me: pack(me), in: NET.localInput || [0, 0], sel, sit: sitPayload(me), fs: focusPosePayload() };
  if (both && isHost()) out.p2 = pack(players[1]);
  return out;
}
function netOnPose(p) {
  const other = otherPid(LOCAL_PID);
  const pl = players[other - 1];
  if (!pl) return;
  const sd = state.pdata[other];
  sd.tool = p.sel.tool; sd.selectedSeed = p.sel.s; if (p.sel.fe) sd.selectedFert = p.sel.fe; if (p.sel.sp) sd.selectedSapling = p.sel.sp; sd.selectedFurniture = p.sel.f; sd.decorRotation = p.sel.rot; if (p.sel.fl !== undefined) sd.selectedFlower = p.sel.fl;
  if (p.fs) focusOnPose(p.fs); // 집중 상태·함께 집중·리액션 (systems/focus.js)
  if (p.w !== whereKey()) return; // 건물 드나드는 중엔 무시
  pl.netTarget = p.me;
  applyRemoteSit(pl, p.sit || null);
  if (isHost()) NET.remoteInput = p.in || [0, 0];
  // 손잡기·업기 중이면 손님은 방장이 계산한 내 위치를 따름
  if (isGuest() && p.p2) players[1].netTarget = p.p2;
}
function netOnFx(f) {
  NET.applying = true;
  try {
    if (f.k === 'toast') showToast(f.msg);
    else if (f.k === 'sfx' && SFX[f.n]) SFX[f.n]();
    else if (f.k === 'burst') NET.orig.spawnBurst(...f.a);
    else if (f.k === 'anim') { const pl = players[f.pid - 1]; if (pl) NET.orig.playAnim(pl, f.type, f.dur, f.extra); }
    else if (f.k === 'bubble') NET.orig.setBubble(f.pid, f.text, f.sec);
    else if (f.k === 'coin' && f.c) throwCoinFx(f.c);
    else if (f.k === 'catch') showCatchFish(f.pid, f.color, f.len, f.id);
    else if (f.k === 'bonk') { if (f.pid === LOCAL_PID) bonkKnock(f.pid, f.dx, f.dz); }
    else if (f.k === 'caught') BUGNET.caught[f.pid] = performance.now() + (f.ms || 2600);
    else if (f.k === 'wet') BUGNET.wet[f.pid] = performance.now() + (f.ms || 6000);
    else if (f.k === 'bugGone') bugFxGone(f);
    else if (f.k === 'fw' || f.k === 'seeds' || f.k === 'cup') toyFx(f);
    else if (f.k === 'kick') streetFx(f);
    else if (f.k === 'xmas') xmasFx(f);
    else if (f.k === 'evpick') eventPickFx(f);
    else if (f.k === 'evfw') { for (let i = 0; i < 4; i++) setTimeout(() => fireworkFx(f.x + (Math.random() - 0.5) * 6, f.z - 3 - Math.random() * 4, FW_COLORS[i % FW_COLORS.length]), i * 350); }
    else if (f.k === 'duo') duoFx(f);
    else if (f.k === 'prank') prankApply(f);
    else if (f.k === 'vib') { try { if (navigator.vibrate) navigator.vibrate(f.pat); } catch (e) {} }
    else if (f.k === 'cookBuff') { if (f.pid === LOCAL_PID) cookSetBuff(f.pid, f.b); }
    else if (f.k === 'open') {
      if (f.what === 'shop') NET.orig.openShopModal();
      else if (f.what === 'museum') NET.orig.openMuseumModal();
      else if (f.what === 'bag') NET.orig.openBagModal(f.mode, 2);
    }
  } catch (e) { console.warn(e); }
  NET.applying = false;
}

// ---------------------------------------------------------------- 손님 → 방장 요청
function netRpc(fn, args) {
  // 행동 직전 내 위치·방향을 같이 보내서 방장이 같은 자리에서 실행하게 함
  NET.send('rpc', { fn, args: args || [], pose: netPosePayload(false) });
}
function hostRunRpc(m) {
  if (m.pose) netOnPose(m.pose);
  const p2 = players[1];
  if (m.pose && m.pose.w === whereKey() && !p2.link) { p2.x = m.pose.me.x; p2.z = m.pose.me.z; p2.rotY = m.pose.me.r; }
  NET.remote = true; NET.toGuest = [];
  const prev = ACTIVE_PID; ACTIVE_PID = 2;
  try {
    const a = m.args;
    const entryByKey = (key) => getBagEntries().find((e) => e.key === key);
    switch (m.fn) {
      case 'act': p2.castPower = +a[0] || 0; performAction(p2); p2.castPower = 0; break;
      case 'drop': { const e = entryByKey(a[0]); if (e) dropPocketItem(e); break; }
      case 'sell': pocketUI.picked = new Set(a[0]); pocketUI.mode = 'sell'; confirmPocketSell(); pocketUI.picked = new Set(); break;
      case 'gift': { const e = entryByKey(a[0]); if (e) wrapGift(2, e); break; }
      case 'shopBuy': shopBuy(a[0], a[1]); break;
      case 'cook': cookMake(String(a[0]), String(a[1]), a[2] | 0, +a[3], +a[4]); break;
      case 'share': cookShare(String(a[0])); break;
      case 'bait': useBait(); break;
      case 'head': headPlace(a[0] | 0, String(a[1])); break;
      case 'stodo': stodoOp(2, String(a[0]), String(a[1] || ''), String(a[2] || '')); break;
      case 'poster': posterShare(2, String(a[0] || '')); break;
      case 'path': pathSet(a[0] | 0, a[1] | 0, String(a[2] || '')); break;
      case 'pat': if (a[0] === 'save') patternSave(String(a[1]), String(a[2] || '').slice(0, 10), String(a[3] || '')); else if (a[0] === 'del') patternDelete(String(a[1])); break;
      case 'wear': wearOp(2, String(a[0]), String(a[1]), String(a[2] || '')); break;
      case 'table': cookTableOp(String(a[0]), String(a[1]), a[2] | 0, String(a[3] || '')); break;
      case 'eat': cookEat(String(a[0])); break;
      case 'cookAlt': cookAlt(String(a[0]), +a[1], +a[2]); break;
      case 'buyRing': buyRing(); break;
      case 'proc': if (a[0] === 'in') procInsert(a[1], a[2], a[3]); else procCollect(a[1], a[2]); break;
      case 'mail':
        if (a[0] === 'send') mailSend(2, 1, a[2], a[3]);
        else if (a[0] === 'take') mailTake(2, a[1]);
        else if (a[0] === 'read') mailMarkRead(2, a[1]);
        else if (a[0] === 'del') mailDelete(2, a[1]);
        break;
      case 'donate': donateMuseum(a[0]); break;
      case 'social': { social.menu[2] = { idx: Math.max(0, socialMenuItems(2).findIndex((it) => it.id === a[0])) }; runSocial(2); social.menu[2] = null; break; }
      case 'decline': if (social.req && social.req.to === 2) declineRequest(); break;
      case 'unlink': unlink(); break;
      case 'advanceDay': advanceDay(); break;
      case 'watch': watchApply(String(a[0] || ''), a[1] || {}); break;
      case 'wish': { const now = Date.now(); if (now - (NET.lastWish || 0) > 1500) { NET.lastWish = now; makeWish(2); } break; }
      case 'jar': jarFirefly(); break;
      case 'toy': if (a[0] === 'fw') useFirework(2); break;
      case 'desk': deskOp(2, String(a[0]), String(a[1]), a[2] | 0, a[3] | 0, a[4] ? String(a[4]) : null); break;
      case 'deskCraft': deskCraft(String(a[0]), String(a[1])); break;
      case 'boardNote': boardNoteOp(2, String(a[0]), a[1]); break;
      case 'yard': if (a[0] === 'sign') yardSetSign(String(a[1]), String(a[2] || '').slice(0, 14)); break;
      case 'focusReward': { // 손님 집중 보상: 너무 자주 오는 요청은 무시
        const min = Math.max(0, Math.min(120, a[0] | 0)), now = Date.now();
        if (min && now - (NET.lastFocusReward || 0) > Math.min(min, 25) * 60000 * 0.8) { NET.lastFocusReward = now; applyFocusReward(2, min, !!a[1]); }
        break;
      }
      case 'click': { const el = a[0].startsWith('mroom:') ? document.querySelector(`[data-mroom="${a[0].slice(6)}"]`) : document.getElementById(a[0]); if (el) NET.orig.click.call(el); break; }
    }
  } catch (e) { console.warn('[net] rpc 실패', m.fn, e); }
  ACTIVE_PID = prev;
  NET.remote = false;
  const q = NET.toGuest; NET.toGuest = null;
  q.forEach((fx) => NET.send('fx', fx));
  renderSubBar(); updateHUD();
  netSendSnapshot(false);
}

// ---------------------------------------------------------------- 함수 감싸기
function netInstallHostHooks() {
  const O = NET.orig;
  ['showToast', 'playAnim', 'spawnBurst', 'setBubble', 'openShopModal', 'openMuseumModal', 'openBagModal'].forEach((n) => { O[n] = window[n]; });
  window.showToast = function (msg) { if (NET.remote && NET.toGuest) { NET.toGuest.push({ k: 'toast', msg }); return; } O.showToast(msg); };
  window.playAnim = function (p, type, dur, extra) { O.playAnim(p, type, dur, extra); netFx({ k: 'anim', pid: p.id, type, dur, extra: extra || null }); };
  window.spawnBurst = function (...a) { O.spawnBurst(...a); netFx({ k: 'burst', a }); };
  window.setBubble = function (pid, text, sec) { O.setBubble(pid, text, sec); netFx({ k: 'bubble', pid, text, sec }); };
  window.openShopModal = function () { if (NET.remote) { NET.toGuest.push({ k: 'open', what: 'shop' }); return; } O.openShopModal(); };
  window.openMuseumModal = function () { if (NET.remote) { NET.toGuest.push({ k: 'open', what: 'museum' }); return; } O.openMuseumModal(); };
  window.openBagModal = function (mode, pid) { if (NET.remote) { NET.toGuest.push({ k: 'open', what: 'bag', mode }); return; } O.openBagModal(mode, pid); };
  Object.keys(SFX).forEach((n) => {
    if (typeof SFX[n] !== 'function' || n === 'toggleMute' || n === 'isMuted' || n === 'audioCtx' || n === 'musicOut' || n === 'setVolume' || n === 'getVolume') return;
    const f = SFX[n];
    SFX[n] = function () { if (NET.remote && NET.toGuest) { NET.toGuest.push({ k: 'sfx', n }); return; } return f.apply(SFX, arguments); };
  });
  O.click = HTMLElement.prototype.click;
}
function netInstallGuestHooks() {
  const O = NET.orig;
  ['playAnim', 'spawnBurst', 'setBubble', 'openShopModal', 'openMuseumModal', 'openBagModal'].forEach((n) => { O[n] = window[n]; });
  const fwd = (name, fn) => { O[name] = window[name]; window[name] = function (...args) { if (NET.applying) return O[name].apply(this, args); return fn(...args); }; };
  fwd('performAction', (p) => {
    if (!p || p.id !== 2) return;
    if (tryForestGate(p)) return; // 숲길 오가기는 내 기기에서 (위치만 전달)
    if (tryWishAction(p)) return; // 소원은 내 화면의 별똥별로 판단, 횟수는 방장에게
    { const yd = yardTarget(p); if (yd && yd.f.type === 'signpost') { openSignModal(yd.key); return; } } // 이정표 글씨는 내 화면에서 입력
    if (!p.fishing && tryHeadPicker(p)) return; // 머리에 얹을 것 고르기는 내 기기에서 (콕 찌르기보다 먼저 — 안내 문구 순서와 같게)
    if (holdsNet(p) && !p.sit && !p.fishing) { netRpc('act'); return; } // 잠자리채는 방장이 판정
    if (!p.sit && !p.fishing && bonkTarget(p, 1.6) && (toolOf(p) === 'none' || toolOf(p) === 'water')) { netRpc('act'); return; } // 콕 찌르기·물 뿌리기도 방장이
    if (!p.fishing && tryCookAction(p)) return; // 요리 창은 내 기기에서 (만들기는 방장에게)
    if (!p.fishing && tryTableAction(p)) return; // 상 차리기 창도 내 기기에서
    if (!p.sit && !p.fishing && withPid(2, () => state.tool) === 'path') { pathPaint(p); return; } // 길은 내 기기에서 골라 방장에게
    if (!p.fishing && tryAquaAction(p)) return; // 수족관 톡톡·명판은 내 화면에서
    if (p.castPower >= 1 && toolOf(p) === 'none' && beachGrabTarget(p)) { netRpc('act', [1]); return; } // 꾹: 해변 가구 줍기는 방장이
    if (!p.fishing && trySitAction(p)) return; // 앉기는 내 기기에서 바로 (위치 정보로 방장에게 전달됨)
    if (!p.fishing && tryMailboxAction(p)) return; // 우편함 창도 내 기기에서
    if (!p.fishing && tryWatchAction(p)) return; // 리모컨 창도 내 기기에서 (명령은 방장에게)
    if (!p.fishing && tryTelescopeAction(p)) return; // 망원경 보기는 내 화면에서만
    if (!p.fishing && tryBoardAction(p)) return;
    if (!p.fishing && tryMachineAction(p)) return; // 기계: 고르는 창은 내 기기, 넣기·꺼내기는 방장에게
    netRpc('act', [p.castPower || 0]); // 꾹 눌러 던진 힘
  });
  fwd('dropPocketItem', (sel) => { netRpc('drop', [sel.key]); pocketUI.menuOpen = false; closeBagModal(); });
  fwd('confirmPocketSell', () => { netRpc('sell', [Array.from(pocketUI.picked)]); pocketUI.picked = new Set(); renderBag(); });
  fwd('wrapGift', (from, e) => { if (social.gifts[1]) { showToast('1P가 아직 전에 준 선물을 안 열었어요!'); return false; } netRpc('gift', [e.key]); return true; });
  fwd('shopBuy', (kind, id) => netRpc('shopBuy', [kind, id]));
  fwd('cookMake', (rid, st, s, x, z) => netRpc('cook', [rid, st, s, x, z]));
  fwd('cookShare', (id) => netRpc('share', [id]));
  fwd('useBait', () => netRpc('bait'));
  fwd('headPlace', (qid, k) => netRpc('head', [qid, k]));
  fwd('stodoOp', (pid, op, id, text) => netRpc('stodo', [op, id || '', text || '']));
  fwd('patternSave', (id, n, px) => netRpc('pat', ['save', id, n, px]));
  fwd('patternDelete', (id) => netRpc('pat', ['del', id]));
  fwd('wearOp', (pid, op, slot, id) => netRpc('wear', [op, slot, id]));
  fwd('cookTableOp', (op, key, slot, id) => netRpc('table', [op, key, slot, id]));
  fwd('cookEat', (id) => netRpc('eat', [id]));
  fwd('cookAlt', (k, x, z) => netRpc('cookAlt', [k, x, z]));
  fwd('buyRing', () => netRpc('buyRing'));
  fwd('procInsert', (x, z, key) => netRpc('proc', ['in', x, z, key]));
  fwd('procCollect', (x, z) => netRpc('proc', ['out', x, z]));
  fwd('mailSend', (from, to, text, key) => { netRpc('mail', ['send', to, text, key || null]); return true; });
  fwd('mailTake', (seat, id) => netRpc('mail', ['take', id]));
  fwd('mailMarkRead', (seat, id) => netRpc('mail', ['read', id]));
  fwd('mailDelete', (seat, id) => { const m = findLetter(seat, id); if (m && m.item && !m.taken) { showToast('🎁 동봉된 선물을 먼저 받아 주세요'); return; } netRpc('mail', ['del', id]); });
  fwd('donateMuseum', (key) => netRpc('donate', [key]));
  fwd('declineRequest', () => netRpc('decline'));
  fwd('unlink', () => netRpc('unlink'));
  fwd('advanceDay', () => netRpc('advanceDay'));
  fwd('runSocial', (pid) => {
    const m = social.menu[pid];
    const it = m && socialMenuItems(pid)[m.idx];
    if (!it) return;
    if (!it.ok) { showToast('🔒 호감도가 더 높아야 해요'); return; }
    social.menu[pid] = null; renderSocialMenu(pid);
    if (it.id === 'gift') {
      if (pairDist() > 2.6) { showToast('조금 더 가까이 가야 해요!'); return; }
      openBagModal('gift', 2); return;
    }
    netRpc('social', [it.id]);
  });
  // 방장이 정하는 버튼들은 방장에게 눌러 달라고 보냄
  const FWD_IDS = ['btn-exit-house', 'btn-wall-style', 'btn-floor-style', 'btn-roof-style', 'btn-expand-house', 'btn-exit-museum', 'btn-exit-shop', 'btn-nextday', 'btn-time', 'btn-season', 'btn-grass'];
  document.addEventListener('click', (ev) => {
    if (NET.applying) return;
    const el = ev.target.closest && ev.target.closest('button');
    if (!el) return;
    let key = null;
    if (FWD_IDS.includes(el.id)) key = el.id;
    else if (el.dataset && el.dataset.mroom) key = 'mroom:' + el.dataset.mroom;
    if (!key) return;
    ev.stopImmediatePropagation(); ev.preventDefault();
    netRpc('click', [key]);
  }, true);
}

// ---------------------------------------------------------------- 접속·끊김
function netPeerJoined() {
  NET.peer = true;
  NET.internalCoop = true;
  if (!state.coop) document.getElementById('btn-coop').click();
  NET.internalCoop = false;
  NET.lastSec = {};
  updateNetBadge();
  SFX.coin();
  showToast('🌐 2P가 들어왔어요! 함께 놀아요');
}
function netPeerLost(clean) {
  if (!NET.peer) return;
  NET.peer = false;
  if (isHost()) {
    NET.internalCoop = true;
    if (state.coop) document.getElementById('btn-coop').click();
    NET.internalCoop = false;
    players[1].netTarget = null;
    showToast(clean ? '👋 2P가 나갔어요' : '📡 2P와 연결이 끊겼어요. 같은 방 번호로 다시 들어올 수 있어요');
    saveGame();
  } else {
    document.getElementById('net-lost').classList.add('show');
  }
  updateNetBadge();
}
function updateNetBadge() {
  const b = document.getElementById('net-badge');
  if (!b) return;
  b.classList.toggle('show', isOnline());
  b.innerHTML = isOnline() ? `🌐 방 <b>${NET.room}</b> · ${NET.peer ? (isHost() ? '2P 접속 중' : '방장과 연결됨') : (isHost() ? '2P 기다리는 중' : '연결 중…')}` : '';
}
function netTick(dt) {
  if (!isOnline() || !NET.ready || title.on && isHost()) return;
  NET.poseT -= dt; NET.snapT -= dt; NET.fullT -= dt; NET.pingT -= dt;
  if (NET.poseT <= 0) { NET.poseT = 0.075; if (NET.peer || isGuest()) NET.send('pose', netPosePayload(true)); }
  if (isHost() && NET.peer) {
    if (NET.snapT <= 0) { NET.snapT = 0.12; netSendSnapshot(false); }
    if (NET.fullT <= 0) { NET.fullT = NET.usePeers ? 15 : 5; netSendSnapshot(true); }
  }
  if (NET.pingT <= 0) { NET.pingT = 1.5; NET.send('ping', 0); }
  if (NET.peer && !NET.usePeers && performance.now() - NET.lastHeard > 8000) netPeerLost(false);
}
window.addEventListener('beforeunload', () => { if (isOnline() && NET.send) try { NET.send('bye', 0); } catch (e) {} });

// ---------------------------------------------------------------- 타이틀: 방 만들기 / 들어가기
function netShowPanel(show) {
  document.getElementById('title-online').classList.toggle('show', show);
  document.getElementById('title-menu').style.display = show ? 'none' : '';
}
// quiet: 공유 섬에서 '혼자서'를 골랐을 때 — 친구가 들어올 수 있게 조용히 방을 열고, 실패해도 그냥 혼자 시작
function netHostStart(quiet) {
  quiet = quiet === true;
  const code = netRoomCode();
  const st = document.getElementById('to-status');
  st.textContent = '방을 여는 중…';
  netConnect('host', code, () => {
    netInstallHostHooks();
    NET.lastHeard = performance.now();
    netShowPanel(false);
    startGame(false);
    updateNetBadge();
    if (typeof cloudEnterIsland === 'function') cloudEnterIsland(code);
    setTimeout(() => showToast(quiet
      ? `🌐 친구가 타이틀에서 '같이 놀기'를 누르면 바로 들어와요 (방 ${code})`
      : `🌐 방 번호 ${code} — 친구가 '방 들어가기'에 입력하면 함께 놀 수 있어요`), 1400);
  }, (err) => {
    NET.mode = 'off';
    if (quiet) { netShowPanel(false); startGame(false); if (typeof cloudEnterIsland === 'function') cloudEnterIsland(null); return; }
    st.textContent = '연결에 실패했어요. 인터넷 연결을 확인해 주세요 (' + err + ')';
  });
}
function netJoin(direct) {
  const inp = document.getElementById('to-code');
  const code = (typeof direct === 'string' ? direct : (inp.value || '')).trim().toUpperCase();
  if (typeof direct === 'string') netShowPanel(true);
  const st = document.getElementById('to-status');
  if (code.length !== 4) { st.textContent = '방 번호 4자리를 입력해 주세요'; return; }
  st.textContent = `${code} 방을 찾는 중…`;
  netConnect('guest', code, () => {
    netInstallGuestHooks();
    let tries = 0;
    const knock = () => {
      if (NET.welcomed) return;
      if (++tries > 10) { st.textContent = '방을 찾지 못했어요. 방장이 먼저 방을 열었는지, 번호가 맞는지 확인해 주세요'; return; }
      NET.send('hello', {});
      setTimeout(knock, 900);
    };
    knock();
  }, (err) => { st.textContent = '연결에 실패했어요 (' + err + ')'; NET.mode = 'off'; });
}
function netGuestStart(w) {
  title.on = false;
  document.getElementById('title-screen').classList.add('hide');
  document.getElementById('game-wrap').classList.remove('on-title');
  players.forEach((p) => { p.anim = null; });
  state.coop = true;
  players[1].visible = true; players[1].group.visible = true;
  if (w && w.poses) {
    const me = w.poses.me, p2 = w.poses.p2;
    players[0].x = me.x; players[0].z = me.z; players[0].rotY = me.r; players[0].netTarget = me;
    if (p2) { players[1].x = p2.x; players[1].z = p2.z; players[1].rotY = p2.r; }
  }
  NET.applied = {};
  if (NET.pendingSnap) { netApplySnapshot(NET.pendingSnap); NET.pendingSnap = null; }
  ACTIVE_PID = 2;
  _lastPrompt = null;
  camera.position.set(players[1].x, 14, players[1].z + 15);
  updateHUD(); renderSubBar(); updateBondHUD(); updateNetBadge();
  showToast(`🌐 ${NET.room} 방에 들어왔어요!`);
}
