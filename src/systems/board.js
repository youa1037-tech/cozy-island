// ============================================================================
// [게시판] 광장 게시판: 오늘·내일·모레 날씨 예보, 계절 달력, 오늘 섬 소식, 둘이 주고받는 쪽지
//  쪽지: 40자, 최대 8장(오래된 것부터 떨어짐), 게시판 앞면엔 최근 4장이 붙어 보임 (world/plaza.js)
//  상대가 새 쪽지를 붙이면 게시판 위에 📌 · 열어 보면 사라짐 (읽은 번호는 이 기기에 저장)
//  날씨는 날짜로 정해지므로 미리 알 수 있음 → "내일 비 오니까 오늘 씨 뿌리자" 같은 계획이 생김
// ============================================================================
const BOARD_POS = { x: LANDMARKS.plaza.x + 4.4, z: LANDMARKS.plaza.z - 4.3 };

function nearBoard(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop) return false;
  return dist2D(p.x, p.z, BOARD_POS.x, BOARD_POS.z + 0.6) < 1.7;
}
function boardPrompt(p) { return nearBoard(p) ? (boardUnread() ? '📌 게시판에 새 소식! 보기' : '📋 게시판 보기 (날씨 예보 · 쪽지)') : ''; }
function tryBoardAction(p) {
  if (!nearBoard(p)) return false;
  openBoardModal();
  return true;
}

function weatherTip(day) {
  const w = weatherOf(day);
  if (w === 'rain') return '밭에 물을 안 줘도 돼요. 전날 씨를 심어 두면 좋아요';
  if (w === 'snow') return '눈이 와요. 밭은 직접 물을 줘야 해요';
  if (isAfterRain(day)) return '비 갠 날! 무지개·숲 버섯·조개가 많아요';
  if (w === 'cloud') return '흐리지만 밖에서 놀기 좋아요';
  return '맑아요. 물뿌리개를 챙기세요';
}
function islandNews() {
  const out = [];
  const coral = state.shells.filter((s) => s.kind === 'coral' && !s.collected).length;
  const shells = state.shells.filter((s) => !s.collected).length;
  if (coral) out.push('🪸 해변에 산호가 밀려왔대요');
  else if (shells) out.push(`🐚 해변에 조개가 ${shells}개 있어요`);
  const mush = (state.daily && state.daily.mush || []).length;
  if (mush) out.push(`🍄 숲에 버섯이 ${mush}개 돋았어요`);
  const plots = [...state.plots.values()];
  const ripe = plots.filter((pl) => isRipe(pl)).length;
  if (ripe) out.push(`🌾 다 자란 작물이 ${ripe}칸 있어요`);
  const dry = plots.filter((pl) => pl.cropId && !pl.dead && !pl.watered && !isRipe(pl)).length;
  const dead = plots.filter((pl) => pl.dead).length;
  if (dead) out.push(`🍂 시든 작물이 ${dead}칸 있어요`);
  const machines = state.placedFurniture.filter((f) => f.proc && f.proc.ready <= state.day).length;
  if (machines) out.push(`🍯 다 된 가공품이 ${machines}개 있어요`);
  if (seasonDay(state.day) === SEASON_DAYS) {
    const doomed = plots.filter((pl) => pl.cropId && !pl.dead && !CROPS[pl.cropId].seasons.includes(seasonOf(state.day + 1))).length;
    if (doomed) out.push(`⚠️ 내일 계절이 바뀌면 작물 ${doomed}칸이 시들어요`);
  }
  if (dry) out.push(`💧 물이 필요한 밭이 ${dry}칸 있어요`);
  [1, 2].forEach((s) => { const n = unreadCount(s); if (n) out.push(`📮 ${s}P 우편함에 안 읽은 편지 ${n}통`); });
  return out.length ? out : ['🌿 오늘도 평화로운 섬이에요'];
}

function openBoardModal() {
  const d = state.day;
  const S = SEASONS[seasonOf(d)], next = SEASONS[(seasonOf(d) + 1) % 4];
  const left = SEASON_DAYS - seasonDay(d) + 1;
  const day = (n, label) => {
    const w = weatherOf(n), I = WEATHER_INFO[w];
    const after = isAfterRain(n) ? ' 🌈' : '';
    return `<div class="fc-day${n === d ? ' today' : ''}"><div class="fc-lab">${label}</div><div class="fc-ico">${I.icon}</div><div class="fc-name">${I.name}${after}</div></div>`;
  };
  document.getElementById('board-body').innerHTML = `
    ${eventsBoardHtml()}
    <div class="board-cal">${S.icon} <b>${S.name}</b> ${seasonDay(d)}일째 <span>· ${left}일 뒤 ${next.icon} ${next.name}</span></div>
    <div class="fc-row">${day(d, '오늘')}${day(d + 1, '내일')}${day(d + 2, '모레')}</div>
    <div class="board-tip">💡 내일: ${weatherTip(d + 1)}</div>
    <div class="board-news">${islandNews().map((t) => `<div>${t}</div>`).join('')}</div>
    <div class="board-log"><div class="log-title">📜 섬 일지 <small>자동 기록</small></div>${islandLogHtml(8)}</div>
    <div class="board-notes-wrap"><div class="board-notes-title">📌 쪽지</div><div id="board-notes"></div>
      <textarea id="board-input" maxlength="40" rows="2" placeholder="친구에게 남길 말 (40자)"></textarea>
      <div class="board-post-row" id="board-post-row"></div></div>`;
  document.getElementById('board-modal').classList.add('show');
  renderBoardNotes();
  const row = document.getElementById('board-post-row');
  const authors = isOnline() ? [LOCAL_PID] : state.coop ? [1, 2] : [1];
  authors.forEach((pid) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'focus-btn primary';
    b.textContent = authors.length > 1 ? `${pid}P로 붙이기` : '📌 붙이기';
    b.addEventListener('click', () => {
      const inp = document.getElementById('board-input');
      const t = inp.value.replace(/\s+/g, ' ').trim().slice(0, 40);
      if (!t) { showToast('쪽지에 쓸 말을 적어 주세요'); return; }
      inp.value = '';
      boardNoteOp(pid, 'add', t);
    });
    row.appendChild(b);
  });
  boardMarkSeen();
  SFX.ui();
}
// ---------------------------------------------------------------- 쪽지
function boardMe() { return isOnline() ? LOCAL_PID : 1; }
function boardSeenKey() { return 'cozy-board-seen-' + boardMe() + '-' + (typeof CLOUD !== 'undefined' && CLOUD.code ? CLOUD.code : 'local'); }
function boardSeen() { try { return +localStorage.getItem(boardSeenKey()) || 0; } catch (e) { return 0; } }
function boardMarkSeen() { if (typeof eventsMarkSeen === 'function') eventsMarkSeen(); try { localStorage.setItem(boardSeenKey(), String(state.boardSeq || 0)); } catch (e) {} }
// 상대가 붙인, 아직 안 본 쪽지 수 (혼자 하기는 표시 안 함)
function boardUnread() {
  if (!isOnline() && !state.coop) return typeof eventsUnseen === 'function' && eventsUnseen() ? 1 : 0;
  const me = boardMe(), seen = boardSeen();
  if (typeof eventsUnseen === 'function' && eventsUnseen()) return 1; // 새 행사 소식 (systems/events.js)
  return (state.boardNotes || []).filter((n) => n.id > seen && (isOnline() ? n.by !== me : true)).length;
}
function boardNoteOp(pid, op, arg) {
  if (isGuest()) { netRpc('boardNote', [op, arg]); return; }
  if (!Array.isArray(state.boardNotes)) state.boardNotes = [];
  if (op === 'add') {
    const t = String(arg || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    if (!t) return;
    state.boardSeq = (state.boardSeq || 0) + 1;
    state.boardNotes.push({ id: state.boardSeq, by: pid, t, d: state.day });
    statInc('notes');
    while (state.boardNotes.length > 8) state.boardNotes.shift();
    SFX.place();
    showToast('📌 게시판에 쪽지를 붙였어요');
    if (pid === boardMe()) boardMarkSeen();
    else if (isOnline()) setTimeout(() => showToast(`📌 ${pid}P가 게시판에 쪽지를 붙였어요`), 0); // 방장 화면에도 알림
  } else if (op === 'del') {
    const i = state.boardNotes.findIndex((n) => n.id === +arg);
    if (i < 0) return;
    if (isOnline() && state.boardNotes[i].by !== pid) { showToast('내가 붙인 쪽지만 뗄 수 있어요'); return; }
    state.boardNotes.splice(i, 1);
    SFX.pickup();
    showToast('🍃 쪽지를 뗐어요');
  }
  saveGame();
  renderBoardNotes();
}
function renderBoardNotes() {
  const box = document.getElementById('board-notes');
  if (!box || !document.getElementById('board-modal').classList.contains('show')) return;
  const notes = (state.boardNotes || []).slice().reverse();
  box.innerHTML = notes.length ? '' : '<div class="desk-hint">아직 쪽지가 없어요. 처음으로 붙여 보세요!</div>';
  notes.forEach((n) => {
    const d = document.createElement('div');
    d.className = 'board-note p' + n.by;
    const txt = document.createElement('span'); txt.className = 'bn-t'; txt.textContent = n.t;
    const meta = document.createElement('span'); meta.className = 'bn-m'; meta.textContent = `${n.by}P · ${n.d}일차`;
    d.append(txt, meta);
    if (!isOnline() || n.by === LOCAL_PID) {
      const del = document.createElement('button');
      del.type = 'button'; del.className = 'bn-del'; del.textContent = '떼기';
      del.addEventListener('click', () => boardNoteOp(isOnline() ? LOCAL_PID : n.by, 'del', n.id));
      d.appendChild(del);
    }
    box.appendChild(d);
  });
  boardMarkSeen();
}
function closeBoardModal() { document.getElementById('board-modal').classList.remove('show'); }
