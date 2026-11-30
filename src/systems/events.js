// ============================================================================
// [행사 달력] 두 층 구조 (B안)
//   - 섬 달력: 계절·날씨·낮밤은 지금처럼 '섬 날짜'로 흐름 (나중에 섬 축제를 kind:'island'로 붙임)
//   - 현실 달력: 기념일만 현실 날짜(기기 시계)로 덤처럼 얹음 → 크리스마스 · 제야 · 새해
//
//  행사 하나 = { 조건(when) · 예고(announce 일 전부터 게시판) · 풍경(props) · 규칙(rules) · 우편(mail) }
//  - 게시판: '📅 행사 달력'에 오늘 행사와 다가오는 행사(D-n) · 새 행사가 뜨면 📌 표시
//  - 우편: 행사마다 사람별로 한 번 (state.events.sent)
//  - 날짜 시뮬레이터: 설정 → '📅 날짜 (시험용)'에서 기기 날짜를 앞뒤로 옮겨 볼 수 있음 (내 기기에만, localStorage)
// ============================================================================
const CLOCK = { offset: 0 };
try { CLOCK.offset = +localStorage.getItem('cozy-clock-offset') || 0; } catch (e) {}
function virtualNow() { return new Date(Date.now() + CLOCK.offset); }
function setClockOffset(ms) { CLOCK.offset = ms; try { localStorage.setItem('cozy-clock-offset', String(ms)); } catch (e) {} EVT.lastKey = ''; tickEvents(0, 0, true); }
function clockShift(ms) { setClockOffset(CLOCK.offset + ms); }
function clockJumpTo(y, m, d, h) { const t = new Date(y, m - 1, d, h === undefined ? new Date().getHours() : h, new Date().getMinutes()); setClockOffset(t.getTime() - Date.now()); }
function dateCtx(dt) {
  dt = dt || virtualNow();
  return { y: dt.getFullYear(), m: dt.getMonth() + 1, d: dt.getDate(), h: dt.getHours(), mi: dt.getMinutes(), wd: dt.getDay(), t: dt.getTime(), season: seasonOf(state.day), sday: seasonDay(state.day) };
}

// ---------------------------------------------------------------- 행사 표
const EVENTS = [
  {
    id: 'xmas_season', kind: 'real', icon: '🎄', title: '크리스마스 시즌',
    when: (c) => c.m === 12 && c.d <= 26, announce: 0,
    note: '광장에 큰 트리가 섰어요 · E로 꼭대기 별 켜기',
    props: ['plaza_tree'],
  },
  {
    id: 'xmas', kind: 'real', icon: '🎅', title: '메리 크리스마스',
    when: (c) => c.m === 12 && (c.d === 24 || c.d === 25), announce: 5,
    note: '반짝이는 눈이 내리고 집중 보상 +20% · 우편함에 선물이 와요',
    props: ['plaza_tree', 'xmas_snow'], rules: { focusMult: 1.2 },
    mail: { text: '메리 크리스마스! 🎄 섬이 두 사람에게 작은 선물을 보내요. 따뜻한 밤 보내요', bells: 1000, items: ['snow_globe', 'music_carousel', 'giant_stocking', 'xmas_candles', 'mini_tree'] },
  },
  {
    id: 'countdown', kind: 'real', icon: '🎆', title: '제야의 카운트다운',
    when: (c) => (c.m === 12 && c.d === 31) || (c.m === 1 && c.d === 1 && c.h < 1), announce: 4,
    note: '저녁부터 광장에 카운트다운 전광판 · 자정에 불꽃놀이',
    props: ['plaza_tree', 'countdown_board'],
    mail: { text: '오늘 밤 자정, 광장에서 같이 새해를 맞아요! 🎆 폭죽 세 개 넣어 둘게요', fw: 3 },
  },
  {
    id: 'newyear', kind: 'real', icon: '🎍', title: '새해 첫 사흘',
    when: (c) => c.m === 1 && c.d <= 3, announce: 0,
    note: '새해 복 많이 받으세요! 집중 보상 +20% · 우편함에 복주머니',
    rules: { focusMult: 1.2 },
    mail: { text: '새해 복 많이 받으세요! 🧧 올해도 이 섬에서 같이 오래오래 놀아요', bells: 2026 },
  },
];
const EVT = { active: [], lastKey: '', t: 0, tree: null, board: null, boardTex: null, snow: null, fwNext: 0, cdSec: -1, cols: [], toasted: {} };
function eventsObj() { if (!state.events || typeof state.events !== 'object') state.events = {}; if (!state.events.sent) state.events.sent = {}; return state.events; }
function eventActiveNow(c) { return EVENTS.filter((e) => e.when(c)); }
function eventFocusMult() { return EVT.active.reduce((m, e) => Math.max(m, (e.rules && e.rules.focusMult) || 1), 1); }
// 앞으로 n일 안에 시작하는 행사 (오늘 아직 안 열린 것)
function eventUpcoming(days) {
  const now = virtualNow(), out = [];
  EVENTS.forEach((e) => {
    if (!e.announce) return;
    for (let k = 1; k <= Math.min(days, e.announce); k++) {
      const dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() + k, 12);
      if (e.when(dateCtx(dt)) && !e.when(dateCtx(now))) { out.push({ e, k }); break; }
    }
  });
  return out;
}
function eventYearKey(e) { const c = dateCtx(); return `${e.id}-${c.m === 1 && e.id === 'countdown' ? c.y - 1 : c.y}`; }

// ---------------------------------------------------------------- 매 프레임 (가볍게: 2초마다 판정)
function tickEvents(dt, elapsed, force) {
  EVT.t += dt;
  tickEventFx(dt, elapsed);
  if (!force && EVT.t < 2) return;
  EVT.t = 0;
  if (title.on) return;
  const c = dateCtx();
  EVT.active = eventActiveNow(c);
  const key = EVT.active.map((e) => e.id).join(',');
  if (key !== EVT.lastKey) {
    EVT.lastKey = key;
    const want = new Set(); EVT.active.forEach((e) => (e.props || []).forEach((p) => want.add(p)));
    setPlazaTree(want.has('plaza_tree'));
    setCountdownBoard(want.has('countdown_board'));
    EVT.snowOn = want.has('xmas_snow');
    EVT.active.forEach((e) => { if (!EVT.toasted[e.id]) { EVT.toasted[e.id] = 1; setTimeout(() => showToast(`${e.icon} ${e.title}! ${e.note}`), 1500); } });
  }
  // 우편 (방장·혼자만)
  if (!(typeof isGuest === 'function' && isGuest())) {
    const E = eventsObj();
    EVT.active.forEach((e) => {
      if (!e.mail) return;
      const yk = eventYearKey(e);
      [1, 2].forEach((pid) => {
        if (pid === 2 && !(isOnline() || state.coop || bothActive())) return;
        const k = yk + ':' + pid;
        if (E.sent[k]) return;
        E.sent[k] = state.day;
        eventMail(e, pid);
      });
    });
  }
}
function eventMail(e, pid) {
  const M = e.mail, box = state.mail[pid] || (state.mail[pid] = []);
  let item = null;
  if (M.items) { const id = M.items[Math.floor(Math.random() * M.items.length)]; const F = FURNITURE_CATALOG[id]; item = { c: 'furniture', i: id, o: null, name: F.name, icon: F.icon }; }
  if (M.fw) item = { c: 'harvest', i: TOY_FIREWORK.id, o: { id: TOY_FIREWORK.id, name: TOY_FIREWORK.name, icon: TOY_FIREWORK.icon, price: 60 }, name: `${TOY_FIREWORK.name}`, icon: TOY_FIREWORK.icon, n: M.fw };
  let text = M.text;
  if (M.bells) { withPid(pid, () => { state.bells += M.bells; }); text += ` (💰 ${M.bells.toLocaleString()}벨을 넣어 뒀어요)`; }
  box.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), from: '섬', text, item, day: state.day, read: false, taken: false });
  islandLog(`${e.icon} ${e.title} 편지가 ${pid}P 우편함에 왔어요`);
  mailNotifySeat(pid, `📮 ${e.icon} 섬에서 ${e.title} 편지가 왔어요!`);
  if (!isOnline() || pid === 1) showToast(`📮 ${e.icon} ${pid}P 우편함에 ${e.title} 편지가 왔어요!`);
  updateMailboxes(); updateHUD(); saveGame();
}

// ---------------------------------------------------------------- 풍경: 광장 트리 · 카운트다운 전광판 · 크리스마스 눈
function plazaFreeSpot(cands, r) { for (const [x, z] of cands) if (!isBlocked(x, z, r)) return [x, z]; return cands[0]; }
function setPlazaTree(on) {
  if (on && !EVT.tree) {
    const P = LANDMARKS.plaza;
    const [x, z] = plazaFreeSpot([[P.x - 6.5, P.z - 3.5], [P.x + 7.5, P.z + 2.5], [P.x - 6, P.z + 3], [P.x, P.z - 6.5]], 1.4);
    const m = xmasBuildMesh('xmas_tree'); m.scale.setScalar(1.35);
    m.position.set(x, groundHeightAt(x, z), z);
    scene.add(m);
    const col = { x, z, r: 1.35 }; circleColliders.push(col);
    EVT.tree = { m, x, z, col };
  } else if (!on && EVT.tree) {
    scene.remove(EVT.tree.m);
    const i = circleColliders.indexOf(EVT.tree.col); if (i >= 0) circleColliders.splice(i, 1);
    EVT.tree = null;
  }
}
function setCountdownBoard(on) {
  if (on && !EVT.board) {
    const P = LANDMARKS.plaza;
    const [x, z] = plazaFreeSpot([[P.x + 6.5, P.z - 1], [P.x - 3, P.z - 7], [P.x + 2, P.z + 5]], 1.1);
    const g = new THREE.Group();
    [-1.1, 1.1].forEach((sx) => { const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 2.4, 8), makeMat(0x2b2b2e)); leg.position.set(sx, 1.2, 0); g.add(leg); });
    const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 0.18), makeMat(0x1d1f26)); frame.position.y = 2.4; g.add(frame);
    const c = document.createElement('canvas'); c.width = 256; c.height = 112;
    const tex = new THREE.CanvasTexture(c); tex.magFilter = THREE.NearestFilter;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.05), applyCurveShader(new THREE.MeshBasicMaterial({ map: tex })));
    face.position.set(0, 2.4, 0.1); g.add(face);
    g.position.set(x, groundHeightAt(x, z), z); g.rotation.y = Math.atan2(P.x - x, P.z + 8 - z) * 0 + 0.15;
    scene.add(g);
    const col = { x, z, r: 0.5 }; circleColliders.push(col);
    EVT.board = { g, c, tex, x, z, col };
    EVT.cdSec = -1;
  } else if (!on && EVT.board) {
    scene.remove(EVT.board.g);
    const i = circleColliders.indexOf(EVT.board.col); if (i >= 0) circleColliders.splice(i, 1);
    EVT.board = null;
  }
}
function drawCountdown() {
  const B = EVT.board; if (!B) return;
  const now = virtualNow();
  const next = new Date(now.getMonth() === 0 && now.getDate() === 1 ? now.getFullYear() : now.getFullYear() + 1, 0, 1, 0, 0, 0);
  const left = Math.max(0, Math.floor((next - now) / 1000));
  const sec = now.getMonth() === 0 && now.getDate() === 1 ? -2 : left;
  if (sec === EVT.cdSec) return;
  EVT.cdSec = sec;
  const x = B.c.getContext('2d');
  x.fillStyle = '#0d0f16'; x.fillRect(0, 0, 256, 112);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  if (sec === -2) {
    x.fillStyle = '#ffd34e'; x.font = 'bold 26px sans-serif'; x.fillText(`🎍 ${now.getFullYear()}`, 128, 40);
    x.fillStyle = '#ff8fb0'; x.font = 'bold 20px sans-serif'; x.fillText('새해 복 많이 받으세요!', 128, 78);
  } else {
    const hh = String(Math.floor(sec / 3600)).padStart(2, '0'), mm = String(Math.floor(sec / 60) % 60).padStart(2, '0'), ss = String(sec % 60).padStart(2, '0');
    x.fillStyle = '#9fd6ff'; x.font = 'bold 16px sans-serif'; x.fillText(`${next.getFullYear()}년까지`, 128, 24);
    x.fillStyle = '#ffe07a'; x.font = 'bold 44px monospace'; x.fillText(`${hh}:${mm}:${ss}`, 128, 70);
    x.fillStyle = '#ff6b6b'; for (let i = 0; i < 12; i++) x.fillRect(12 + i * 20, 102, 10, 4);
  }
  B.tex.needsUpdate = true;
}
function tickEventFx(dt, elapsed) {
  if (EVT.board) drawCountdown();
  // 새해 0시~0시 10분: 광장(또는 내 곁) 하늘에 불꽃
  const now = virtualNow();
  if (now.getMonth() === 0 && now.getDate() === 1 && now.getHours() === 0 && now.getMinutes() < 10 && isOutdoors()) {
    if (!EVT.toasted.ny0) { EVT.toasted.ny0 = 1; showToast(`🎆 ${now.getFullYear()}년! 새해 복 많이 받으세요!`); islandLog(`🎆 ${now.getFullYear()}년 새해를 같이 맞았어요`); }
    if (performance.now() > EVT.fwNext) {
      EVT.fwNext = performance.now() + 900 + Math.random() * 900;
      const me = players.find((q) => q.id === (isOnline() ? LOCAL_PID : 1)) || players[0];
      const P = LANDMARKS.plaza, near = Math.hypot(me.x - P.x, me.z - P.z) < 18;
      const cx = near ? P.x : me.x, cz = near ? P.z : me.z;
      fireworkFx(cx + (Math.random() - 0.5) * 10, cz - 4 - Math.random() * 6, FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)]);
    }
  }
  // 크리스마스 눈: 내 곁에 반짝이는 눈송이 (날씨와 상관없이, 밖에서만)
  const want = EVT.snowOn && isOutdoors();
  if (want && !EVT.snow) {
    const n = 260, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { pos[i * 3] = (Math.random() - 0.5) * 30; pos[i * 3 + 1] = Math.random() * 14; pos[i * 3 + 2] = (Math.random() - 0.5) * 30; }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.16, transparent: true, opacity: 0.9, depthWrite: false }));
    pts.frustumCulled = false; scene.add(pts); EVT.snow = pts;
  } else if (!want && EVT.snow) { scene.remove(EVT.snow); EVT.snow = null; }
  if (EVT.snow) {
    const me = players.find((q) => q.id === (isOnline() ? LOCAL_PID : 1)) || players[0];
    EVT.snow.position.set(me.x, groundHeightAt(me.x, me.z), me.z);
    const a = EVT.snow.geometry.attributes.position;
    for (let i = 0; i < a.count; i++) {
      let y = a.getY(i) - dt * (0.8 + (i % 5) * 0.12);
      if (y < 0) y += 14;
      a.setY(i, y); a.setX(i, a.getX(i) + Math.sin(elapsed * 0.7 + i) * dt * 0.2);
    }
    a.needsUpdate = true;
    EVT.snow.material.opacity = 0.6 + 0.3 * Math.sin(elapsed * 2);
  }
}
// 광장 트리: 가까이서 E로 별 켜기
function eventPrompt(p) {
  if (!EVT.tree || state.insideHouse || state.insideMuseum || state.insideShop || p.sit) return '';
  if (Math.hypot(p.x - EVT.tree.x, p.z - EVT.tree.z) > 2.6) return '';
  return state.toys && state.toys.treeStar ? '🎄 광장 트리 별 끄기' : '⭐ 광장 트리 꼭대기 별 켜기';
}
function tryEventAction(p) {
  if (!eventPrompt(p)) return false;
  const T = toysObj();
  T.treeStar = !T.treeStar;
  p.rotY = Math.atan2(EVT.tree.x - p.x, EVT.tree.z - p.z);
  playAnim(p, T.treeStar ? 'heart' : 'wave', 1.2);
  if (T.treeStar) { spawnBurst(EVT.tree.x, groundHeightAt(EVT.tree.x, EVT.tree.z) + 4.1, EVT.tree.z, 0xffe07a, 20); SFX.harvest(); showToast('⭐ 광장 트리에 별이 켜졌어요 · 메리 크리스마스 🎄'); }
  else SFX.ui();
  if (players.some((o) => o !== p && o.visible && Math.hypot(o.x - p.x, o.z - p.z) < 4)) addBond('play', 1, 6);
  saveGame();
  return true;
}

// ---------------------------------------------------------------- 게시판 '행사 달력'
function eventsBoardHtml() {
  const c = dateCtx();
  const rows = [];
  EVT.active.forEach((e) => rows.push(`<div class="ev-row on"><span class="ev-ico">${e.icon}</span><div><b>${e.title}</b> <span class="ev-tag">오늘</span><div class="ev-note">${e.note}</div></div></div>`));
  eventUpcoming(7).forEach(({ e, k }) => rows.push(`<div class="ev-row"><span class="ev-ico">${e.icon}</span><div><b>${e.title}</b> <span class="ev-tag soon">D-${k}</span><div class="ev-note">${e.note}</div></div></div>`));
  const date = `${c.m}월 ${c.d}일 ${['일', '월', '화', '수', '목', '금', '토'][c.wd]}요일${CLOCK.offset ? ' (시험 날짜)' : ''}`;
  return `<div class="board-events"><div class="log-title">📅 행사 달력 <small>${date}</small></div>${rows.join('') || '<div class="log-empty">이번 주엔 예정된 행사가 없어요</div>'}</div>`;
}
function eventsSeenKey() { return 'cozy-ev-seen-' + (typeof boardMe === 'function' ? boardMe() : 1); }
function eventsSig() { return EVT.active.map((e) => e.id).concat(eventUpcoming(7).map(({ e }) => 'u' + e.id)).join(','); }
function eventsUnseen() { const s = eventsSig(); if (!s) return false; try { return localStorage.getItem(eventsSeenKey()) !== s; } catch (e) { return false; } }
function eventsMarkSeen() { try { localStorage.setItem(eventsSeenKey(), eventsSig()); } catch (e) {} }

// ---------------------------------------------------------------- 설정: 날짜 시뮬레이터
function eventsSettingsRow(row, btn) {
  const c = dateCtx();
  const w = document.createElement('span'); w.className = 'set-seg';
  const re = () => setTimeout(renderSettings, 30);
  w.append(
    btn('−1일', () => { clockShift(-86400000); re(); }), btn('+1일', () => { clockShift(86400000); re(); }), btn('+1시간', () => { clockShift(3600000); re(); }),
    btn('🎄 12/24', () => { clockJumpTo(c.y, 12, 24, 20); re(); }), btn('🎆 12/31 23:59', () => { clockJumpTo(c.y, 12, 31, 23); clockShift((59 - virtualNow().getMinutes()) * 60000 + (50 - virtualNow().getSeconds()) * 1000); re(); }),
    btn(CLOCK.offset ? '↩ 실제 날짜' : '실제 날짜', () => { setClockOffset(0); re(); }, !CLOCK.offset),
  );
  row(`지금: ${c.y}.${c.m}.${c.d} ${String(c.h).padStart(2, '0')}:${String(c.mi).padStart(2, '0')}${CLOCK.offset ? ' (시험)' : ''}`, w);
}
