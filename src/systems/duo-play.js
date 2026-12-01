// ============================================================================
// [둘이서 놀기] 소셜 메뉴에 새 상호작용
//
//  👏 박수 · 🙇 꾸벅 인사 (감정표현)
//  💃 같이 춤추기 — 4초 동안 나란히 춤 · 음표 · 박자 소리
//  ✊ 가위바위보 — "가위·바위·보!" 비기면 다시 (최대 3번) · 전적이 남음
//  📸 같이 사진 찍기 — 둘이 브이 · 찰칵! 화면을 사진으로 저장 → 메뉴의 📷 앨범 (이 기기에만, 12장)
//  🏃 술래잡기 — 60초 · 술래가 닿으면 술래가 바뀜 · 끝날 때 술래가 아닌 사람이 승리
//  🫳 머리 쓰다듬기 — 상대 머리를 토닥토닥
//  😴 어깨에 기대기 — 같은 의자에 나란히 앉았을 때 · 일어나면 끝
//
//  - 모두 social.js의 '요청 → 수락' 흐름을 탐 (acceptRequest를 감싸서 새 종류를 처리)
//  - 온라인: 방장이 처리, 포즈·말풍선은 기존 fx로 손님에게 · 사진은 각 기기에서 찍음(fx 'duo')
//  - 저장: state.together.rps = {1: 승, 2: 승}
// ============================================================================
SOCIAL_ACTIONS.splice(SOCIAL_ACTIONS.findIndex((a) => a.id === 'gift'), 0,
  { id: 'clap', icon: '👏', name: '박수', lv: 0, kind: 'emote' },
  { id: 'bow', icon: '🙇', name: '꾸벅 인사', lv: 0, kind: 'emote' });
SOCIAL_ACTIONS.splice(SOCIAL_ACTIONS.findIndex((a) => a.id === 'highfive') + 1, 0,
  { id: 'rps', icon: '✊', name: '가위바위보', lv: 0, kind: 'req' },
  { id: 'dance', icon: '💃', name: '같이 춤추기', lv: 1, kind: 'req' },
  { id: 'photo', icon: '📸', name: '같이 사진 찍기', lv: 1, kind: 'req' },
  { id: 'tag', icon: '🏃', name: '술래잡기', lv: 1, kind: 'req' });
SOCIAL_ACTIONS.splice(SOCIAL_ACTIONS.findIndex((a) => a.id === 'hug'), 0,
  { id: 'pat', icon: '🫳', name: '머리 쓰다듬기', lv: 2, kind: 'req' },
  { id: 'lean', icon: '😴', name: '어깨에 기대기', lv: 2, kind: 'req' });
const DUO_TYPES = new Set(['rps', 'dance', 'photo', 'tag', 'pat', 'lean']);
const DUO = { tag: null, rpsT: [] };

function duoToastAll(msg) { showToast(msg); if (isHost()) netToastFor(2, msg); }
function duoObj() { const T = tgObj(); if (!T.rps) T.rps = { 1: 0, 2: 0 }; return T; }

// ---------------------------------------------------------------- 수락 처리
function duoAccept(r) {
  const from = pl(r.from), to = pl(r.to), a = players[0], b = players[1];
  if (r.type === 'dance') {
    faceEachOther();
    a.rotY = b.rotY = 0; // 화면 쪽을 보고
    playAnim(a, 'dance', 4.2, { lock: true }); playAnim(b, 'dance', 4.2, { lock: true, ph: 1 });
    duoJingle();
    for (let i = 0; i < 6; i++) setTimeout(() => { players.forEach((q) => setBubble(q.id, ['🎵', '🎶', '✨'][(i + q.id) % 3], 0.7)); }, i * 650);
    setTimeout(() => { players.forEach((q) => spawnHeartBurst(q, 6)); }, 3900);
    addBond('dance', 3, 9);
    statInc('dance');
  } else if (r.type === 'rps') {
    faceEachOther();
    duoRps(1);
  } else if (r.type === 'photo') {
    a.rotY = b.rotY = 0;
    playAnim(a, 'peace', 2.6, { lock: true }); playAnim(b, 'peace', 2.6, { lock: true, side: -1 });
    setBubble(1, '📸', 1); setBubble(2, '✌️', 1);
    setTimeout(() => {
      duoPhotoSnap();
      if (isHost()) netFx({ k: 'duo', op: 'photo' });
    }, 1300);
    addBond('photo', 2, 6);
    statInc('photo');
  } else if (r.type === 'tag') {
    duoTagStart(r.to);
  } else if (r.type === 'pat') {
    from.rotY = Math.atan2(to.x - from.x, to.z - from.z);
    to.rotY = Math.atan2(from.x - to.x, from.z - to.z);
    const ux = (to.x - from.x) / (pairDist() || 1), uz = (to.z - from.z) / (pairDist() || 1);
    playAnim(from, 'pat', 2.2, { lock: true, moveTo: [to.x - ux * 0.62, to.z - uz * 0.62] });
    playAnim(to, 'patted', 2.2, { lock: true });
    setBubble(from.id, '🫳', 1.2);
    setTimeout(() => { setBubble(to.id, ['☺️', '😳', '💕', '😌'][Math.floor(Math.random() * 4)], 1.6); spawnHeartBurst(to, 5); SFX.pluck(); }, 700);
    addBond('pat', 3, 9);
  } else if (r.type === 'lean') {
    if (!(a.sit && b.sit && a.sit.furn && a.sit.furn === b.sit.furn && !a.sit.lie)) { duoToastAll('😴 같은 의자에 나란히 앉아서 해 봐요'); return; }
    to.lean = from.id; from.leanBy = to.id;
    if (isHost()) netFx({ k: 'duo', op: 'lean', pid: to.id, on: 1 });
    setBubble(to.id, '😴', 2); setBubble(from.id, '☺️', 2);
    addBond('lean', 3, 6);
  }
}

// ---------------------------------------------------------------- 춤 박자 소리
function duoJingle() {
  const notes = [72, 76, 79, 76, 74, 77, 81, 77, 72, 76, 79, 84];
  notes.forEach((n, i) => setTimeout(() => { try { duoTone(n, 0.16); } catch (e) {} }, i * 330));
}
function duoTone(midi, dur) {
  const ctx = SFX.audioCtx && SFX.audioCtx();
  if (!ctx || SFX.isMuted()) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
  g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g); g.connect(SFX.musicOut ? SFX.musicOut() : ctx.destination); o.start(); o.stop(ctx.currentTime + dur + 0.05);
}

// ---------------------------------------------------------------- 가위바위보
const RPS = ['✌️', '✊', '🖐️'];
function duoRps(round) {
  const a = players[0], b = players[1];
  ['가위…', '바위…', '보!'].forEach((t, i) => setTimeout(() => { setBubble(1, t, 0.55); setBubble(2, t, 0.55); if (i === 2) { playAnim(a, 'rps', 1.2); playAnim(b, 'rps', 1.2); } SFX.ui(); }, i * 520));
  setTimeout(() => {
    const ha = Math.floor(Math.random() * 3), hb = Math.floor(Math.random() * 3);
    setBubble(1, RPS[ha], 1.6); setBubble(2, RPS[hb], 1.6);
    const d = (ha - hb + 3) % 3; // 0 비김 · 1 1P 승 (가위<바위<보<가위) · 2 2P 승
    setTimeout(() => {
      if (d === 0) {
        if (round < 3) { setBubble(1, '앗!', 0.6); setBubble(2, '비겼다!', 0.6); setTimeout(() => duoRps(round + 1), 700); return; }
        duoToastAll('✊ 세 번 다 비겼어요! 마음이 통했나 봐요');
        players.forEach((q) => spawnHeartBurst(q, 4)); addBond('sync', 2, 9);
        return;
      }
      const win = d === 1 ? a : b, lose = d === 1 ? b : a;
      playAnim(win, 'smile', 1.4); playAnim(lose, 'flinch', 1.0);
      setBubble(win.id, '🎉', 1.6); setBubble(lose.id, '😵', 1.6);
      SFX.coin();
      const T = duoObj(); T.rps[win.id] = (T.rps[win.id] || 0) + 1;
      duoToastAll(`✊ ${win.id}P 승리! · 전적 1P ${T.rps[1]} : ${T.rps[2]} 2P`);
      addBond('rps', 1, 5);
      saveGame();
    }, 500);
  }, 1600);
}

// ---------------------------------------------------------------- 사진 · 앨범 (이 기기에만)
const ALBUM_KEY = 'cozy-album', ALBUM_MAX = 12;
function albumLoad() { try { return JSON.parse(localStorage.getItem(ALBUM_KEY)) || []; } catch (e) { return []; } }
function duoPhotoSnap() {
  // 찰칵: 화면을 한 번 그린 직후 캔버스를 그대로 저장
  const fl = document.createElement('div'); fl.className = 'photo-flash'; document.getElementById('game-wrap').appendChild(fl);
  setTimeout(() => fl.remove(), 600);
  try { SFX.coin(); } catch (e) {}
  try {
    if (!outlineRender()) renderer.render(scene, camera);
    const src = renderer.domElement;
    const W = 360, H = Math.round(W * src.height / src.width);
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const x = c.getContext('2d'); x.imageSmoothingEnabled = false;
    x.drawImage(src, 0, 0, W, H);
    // 아래쪽에 날짜 도장
    x.fillStyle = 'rgba(255,250,238,0.85)'; x.fillRect(0, H - 22, W, 22);
    x.fillStyle = '#6e5b47'; x.font = 'bold 12px sans-serif';
    x.fillText(`📸 ${SEASONS[seasonOf(state.day)].icon} ${seasonDay(state.day)}일 · 포근한 섬 마을`, 8, H - 7);
    const url = c.toDataURL('image/jpeg', 0.72);
    const al = albumLoad();
    al.push({ u: url, d: state.day, at: Date.now() });
    while (al.length > ALBUM_MAX) al.shift();
    try { localStorage.setItem(ALBUM_KEY, JSON.stringify(al)); } catch (e) { al.shift(); try { localStorage.setItem(ALBUM_KEY, JSON.stringify(al)); } catch (e2) {} }
    showToast('📸 찰칵! 메뉴 → 📷 앨범에 저장했어요');
  } catch (e) { showToast('📸 찰칵! (사진 저장은 이 브라우저에서 안 돼요)'); }
}
function openAlbumModal() {
  const body = document.getElementById('album-body');
  const al = albumLoad().slice().reverse();
  body.innerHTML = al.length ? '' : '<div class="cook-more">아직 사진이 없어요. 소셜 메뉴 → 📸 같이 사진 찍기</div>';
  const grid = document.createElement('div'); grid.className = 'album-grid';
  al.forEach((ph, i) => {
    const a = document.createElement('a'); a.className = 'album-ph'; a.href = ph.u; a.download = `cozy-island-${ph.at}.jpg`;
    const img = document.createElement('img'); img.src = ph.u; img.alt = '사진';
    a.appendChild(img);
    const del = document.createElement('button'); del.type = 'button'; del.className = 'album-del'; del.textContent = '✕';
    del.onclick = (ev) => { ev.preventDefault(); ev.stopPropagation(); const all = albumLoad(); const idx = all.length - 1 - i; all.splice(idx, 1); try { localStorage.setItem(ALBUM_KEY, JSON.stringify(all)); } catch (e) {} openAlbumModal(); };
    a.appendChild(del);
    grid.appendChild(a);
  });
  body.appendChild(grid);
  if (al.length) { const h = document.createElement('div'); h.className = 'cook-more'; h.textContent = `사진을 누르면 저장돼요 · 이 기기에만 ${ALBUM_MAX}장까지`; body.appendChild(h); }
  document.getElementById('album-modal').classList.add('show');
}
function closeAlbumModal() { document.getElementById('album-modal').classList.remove('show'); }

// ---------------------------------------------------------------- 술래잡기 (방장·한 화면에서 계산)
function duoTagStart(itPid) {
  DUO.tag = { it: itPid, until: performance.now() + 60000, cd: 1.5, swaps: 0, label: 0 };
  duoToastAll(`🏃 술래잡기 시작! ${itPid}P가 술래 👹 · 60초`);
  setBubble(itPid, '👹 술래!', 1.6); setBubble(otherPid(itPid), '🏃💨', 1.6);
  SFX.coin();
}
function tickDuo(dt) {
  const G = DUO.tag;
  if (!G) return;
  if (isGuest() || !bothActive()) { if (!bothActive()) DUO.tag = null; return; }
  const left = Math.ceil((G.until - performance.now()) / 1000);
  G.cd -= dt; G.label -= dt;
  if (G.label <= 0) { G.label = 1; setBubble(G.it, `👹 ${Math.max(0, left)}`, 1.1); }
  if (left <= 0) {
    const win = otherPid(G.it);
    DUO.tag = null;
    duoToastAll(`⏱️ 끝! ${win}P 승리 🎉 (술래가 ${G.swaps}번 바뀌었어요)`);
    setBubble(win, '🎉', 2); setBubble(G.it, '😵‍💫', 2);
    playAnim(pl(win), 'smile', 1.4);
    addBond('tag', 3, 6);
    SFX.catchFish();
    return;
  }
  const a = players[0], b = players[1];
  if (G.wait && pairDist() > 1.6) G.wait = false; // 잡힌 뒤엔 한 번 떨어져야 다시 잡을 수 있음 (바로 되잡기 없음)
  if (G.cd <= 0 && !G.wait && pairDist() < 1.0 && Math.abs(groundHeightAt(a.x, a.z) - groundHeightAt(b.x, b.z)) < 0.6) {
    const caught = otherPid(G.it);
    G.it = caught; G.cd = 1.6; G.swaps += 1; G.label = 0; G.wait = true;
    const p = pl(caught);
    spawnBurst(p.x, groundHeightAt(p.x, p.z) + 1.6, p.z, 0xffd84a, 10);
    setBubble(otherPid(caught), '잡았다!', 1);
    playAnim(p, 'flinch', 0.6);
    SFX.pickup();
  }
}

// ---------------------------------------------------------------- 기대기: 일어나면 끝
function tickLean() {
  players.forEach((p) => {
    if (!p || !p.lean) return;
    const m = pl(p.lean);
    if (!p.sit || !m || !m.sit || p.sit.furn !== m.sit.furn) { p.lean = 0; if (m) m.leanBy = 0; if (isHost()) netFx({ k: 'duo', op: 'lean', pid: p.id, on: 0 }); }
  });
}
// 온라인 손님: 방장이 보낸 연출
function duoFx(f) {
  if (f.op === 'photo') duoPhotoSnap();
  else if (f.op === 'lean') { const p = pl(f.pid); if (p) p.lean = f.on ? otherPid(f.pid) : 0; }
}

function bindDuoUI() {
  const orig = acceptRequest;
  window.acceptRequest = function () {
    const r = social.req;
    if (r && DUO_TYPES.has(r.type)) {
      social.req = null;
      if (pairDist() > 3.2) { showToast('너무 멀어졌어요!'); return; }
      duoAccept(r);
      return;
    }
    return orig.apply(this, arguments);
  };
  document.getElementById('btn-album').addEventListener('click', () => { document.getElementById('hud-menu').classList.remove('open'); openAlbumModal(); });
  document.getElementById('btn-close-album').addEventListener('click', closeAlbumModal);
}
