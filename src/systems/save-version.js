// ============================================================================
// [저장 버전] 옛 저장을 새 형식으로 바꾸고, 망가진 값은 고치고, 백업을 남김
//
//  - 저장 파일의 v 번호: 1(아주 옛날) → 2(2P·우편·나무) → 3(책상·소품·게시판·운세, 지금)
//    불러올 때 SAVE_MIGRATIONS를 한 단계씩 거쳐 지금 형식으로 맞춤
//    → 앞으로 저장 구조를 바꾸면 SAVE_VERSION을 올리고 SAVE_MIGRATIONS에 한 칸만 더하면 됨
//  - 고치기(sanitize): 숫자가 아니거나 범위를 벗어난 값, 배열·객체 자리에 엉뚱한 값이 오면 기본값으로
//  - 모르는 칸 보존: 더 새 버전 게임에서 만든 저장을 열어도, 이 버전이 모르는 칸은 다시 저장할 때 그대로 둠
//  - 백업(이 기기, localStorage):
//      · 옛 버전 저장을 처음 바꿀 때 원본을 '-bak-v번호'로 한 번 남김
//      · 날이 바뀌면 그 전 저장을 '-prev'로 (하루 전으로 되돌릴 수 있음)
//      · 저장이 망가져 못 읽으면 '-prev'로 대신 불러옴
//  - 메뉴 '💾 저장 백업': 저장 글자를 복사·파일로 받기 / 붙여 넣어 불러오기 (기기 옮길 때)
// ============================================================================
const SAVE_VERSION = 3;
const SAVE_BAK_PREV = SAVE_KEY + '-prev';
const SAVE_META = SAVE_KEY + '-meta';

const SAVE_MIGRATIONS = {
  // v1 → v2: 2P 주머니·우편·나무 정보가 없던 저장
  1: (d) => {
    if (!d.p2 || typeof d.p2 !== 'object') d.p2 = { bells: 500, inventory: { seeds: {}, furniture: {}, harvest: {} } };
    if (!d.mail) d.mail = { 1: [], 2: [] };
    if (!d.trees) d.trees = { base: {}, planted: [] };
    return d;
  },
  // v2 → v3: 책상·소품·게시판·운세 칸이 생김. 예전 '원목 책상'은 그대로 작업 책상이 됨
  2: (d) => {
    if (!d.desks) d.desks = {};
    if (!d.deskPrize) d.deskPrize = {};
    if (!d.yard) d.yard = {};
    if (!d.boardNotes) d.boardNotes = [];
    if (!d.boardSeq) d.boardSeq = (d.boardNotes || []).reduce((m, n) => Math.max(m, n.id || 0), 0);
    if (!d.fortune) d.fortune = {};
    return d;
  }
};

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const numOr = (v, def, min, max) => { const n = typeof v === 'number' && isFinite(v) ? v : def; return Math.max(min, Math.min(max, n)); };

function sanitizeSave(d) {
  const fixed = [];
  const fix = (what) => fixed.push(what);
  const bells = (v, who) => { const n = numOr(v, 500, 0, 99999999); if (n !== v) fix(who + ' 벨'); return Math.floor(n); };
  d.bells = bells(d.bells, '1P');
  if (isObj(d.p2)) d.p2.bells = bells(d.p2.bells, '2P');
  const day = numOr(d.day, 1, 1, 100000); if (day !== d.day) fix('날짜'); d.day = Math.floor(day);
  const ti = numOr(d.timeIndex, 0, 0, 2); if (ti !== d.timeIndex) fix('시간대'); d.timeIndex = Math.floor(ti);
  const inv = (v, who) => {
    if (!isObj(v)) { fix(who + ' 주머니'); v = {}; }
    ['seeds', 'furniture', 'harvest'].forEach((k) => { if (!isObj(v[k])) { if (v[k] !== undefined) fix(who + ' 주머니'); v[k] = {}; } });
    ['seeds', 'furniture'].forEach((k) => Object.keys(v[k]).forEach((id) => { const n = v[k][id]; if (typeof n !== 'number' || !isFinite(n) || n < 0) { v[k][id] = Math.max(0, Math.floor(+n || 0)); fix(who + ' 주머니 개수'); } }));
    Object.keys(v.harvest).forEach((id) => { const h = v.harvest[id]; if (!isObj(h) || typeof h.count !== 'number' || !isFinite(h.count)) { delete v.harvest[id]; fix(who + ' 수확물'); } else if (h.count < 0) h.count = 0; });
    return v;
  };
  if (d.inventory !== undefined) d.inventory = inv(d.inventory, '1P');
  if (isObj(d.p2) && d.p2.inventory !== undefined) d.p2.inventory = inv(d.p2.inventory, '2P');
  const furnList = (arr, who) => {
    if (!Array.isArray(arr)) { if (arr !== undefined) fix(who); return []; }
    return arr.filter((f) => {
      const ok = isObj(f) && typeof f.type === 'string' && isFinite(f.x) && isFinite(f.z);
      if (!ok) fix(who);
      if (ok && !isFinite(f.rot)) f.rot = 0;
      return ok;
    });
  };
  if (d.placedFurniture !== undefined) d.placedFurniture = furnList(d.placedFurniture, '마을 가구');
  if (isObj(d.houses)) ['1P', '2P'].forEach((k) => { if (isObj(d.houses[k])) d.houses[k].furniture = furnList(d.houses[k].furniture, k + ' 집 가구'); });
  if (d.plots !== undefined && !Array.isArray(d.plots)) { d.plots = []; fix('밭'); }
  if (Array.isArray(d.plots)) d.plots = d.plots.filter((pl) => isObj(pl) && Number.isInteger(pl.gx) && Number.isInteger(pl.gz));
  ['desks', 'deskPrize', 'yard', 'fortune', 'focusStats', 'fishDex', 'bugs', 'catalog', 'catalogSets', 'toys', 'cook', 'together', 'islandLog', 'museumTags', 'events', 'clock', 'stats', 'goals'].forEach((k) => { if (d[k] !== undefined && !isObj(d[k])) { d[k] = {}; fix(k); } });
  if (isObj(d.desks)) Object.keys(d.desks).forEach((k) => { const v = d.desks[k]; if (!isObj(v) || !Array.isArray(v.s)) { delete d.desks[k]; fix('책상'); } });
  if (!Array.isArray(d.boardNotes)) { if (d.boardNotes !== undefined) fix('게시판'); d.boardNotes = []; }
  d.boardNotes = d.boardNotes.filter((n) => isObj(n) && typeof n.t === 'string').slice(-8);
  d.boardSeq = numOr(d.boardSeq, 0, 0, 1e9);
  return fixed;
}

// applySaveData가 맨 먼저 부름: 버전 맞추기 → 고치기 → 모르는 칸 기억
function prepareSaveData(data) {
  let d = data;
  const from = typeof d.v === 'number' && d.v >= 1 ? Math.floor(d.v) : 1;
  let v = from;
  while (v < SAVE_VERSION) { d = (SAVE_MIGRATIONS[v] ? SAVE_MIGRATIONS[v](d) : d) || d; v += 1; }
  d.v = Math.max(from, SAVE_VERSION);
  const fixed = sanitizeSave(d);
  // 이 버전이 모르는 칸은 다음 저장 때 그대로 돌려줌 (더 새 버전 저장을 덮어써도 잃지 않게)
  state.saveExtra = {};
  const known = new Set(Object.keys(buildSavePayload()));
  Object.keys(d).forEach((k) => { if (!known.has(k)) state.saveExtra[k] = d[k]; });
  state.saveNewer = from > SAVE_VERSION ? from : 0;
  state.saveInfo = { from, fixed };
  return d;
}
// buildSavePayload가 마지막에 부름
function finishSavePayload(payload) {
  payload.v = Math.max(SAVE_VERSION, state.saveNewer || 0);
  return Object.assign({}, state.saveExtra || {}, payload);
}

// ---------------------------------------------------------------- 백업
function saveMeta() { try { return JSON.parse(localStorage.getItem(SAVE_META)) || {}; } catch (e) { return {}; } }
function setSaveMeta(m) { try { localStorage.setItem(SAVE_META, JSON.stringify(m)); } catch (e) {} }
// saveGame이 새로 쓰기 직전에 부름: 날이 바뀌었으면 이전 저장을 '-prev'로
function rotateSaveBackup(payload) {
  try {
    const m = saveMeta();
    const old = localStorage.getItem(SAVE_KEY);
    if (old && m.day !== payload.day) { localStorage.setItem(SAVE_BAK_PREV, old); m.day = payload.day; m.prevAt = Date.now(); setSaveMeta(m); }
    else if (m.day === undefined) { m.day = payload.day; setSaveMeta(m); }
  } catch (e) {}
}
// 옛 버전 원본은 처음 한 번만 남김
function backupOldVersion(raw, from) {
  if (from >= SAVE_VERSION) return;
  try { const k = SAVE_KEY + '-bak-v' + from; if (!localStorage.getItem(k)) localStorage.setItem(k, raw); } catch (e) {}
}
// loadGame 대신: 망가졌으면 하루 전 백업으로
function loadGameSafe() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
  if (!raw) return false;
  try {
    const data = JSON.parse(raw);
    backupOldVersion(raw, typeof data.v === 'number' ? data.v : 1);
    if (applySaveData(data)) { noteSaveInfo(); return true; }
  } catch (e) {}
  // 본 저장을 못 읽음 → 하루 전 백업
  try {
    const prev = localStorage.getItem(SAVE_BAK_PREV);
    if (prev && applySaveData(JSON.parse(prev))) {
      try { localStorage.setItem(SAVE_KEY + '-broken', raw); } catch (e) {}
      setTimeout(() => showToast('⚠️ 저장이 손상돼서 하루 전 백업으로 불러왔어요'), 2500);
      return true;
    }
  } catch (e) {}
  return false;
}
function noteSaveInfo() {
  const I = state.saveInfo;
  if (!I) return;
  if (state.saveNewer) setTimeout(() => showToast('💾 더 새 버전 게임에서 만든 저장이에요. 모르는 부분은 그대로 두고 이어서 저장해요'), 2600);
  else if (I.from < SAVE_VERSION) setTimeout(() => showToast(`💾 예전 저장(v${I.from})을 새 형식(v${SAVE_VERSION})으로 바꿨어요. 원본은 이 기기에 백업해 뒀어요`), 2600);
  if (I.fixed.length) setTimeout(() => showToast(`🩹 저장에서 이상한 값을 고쳤어요: ${[...new Set(I.fixed)].slice(0, 4).join(', ')}`), 4200);
}

// ---------------------------------------------------------------- 메뉴: 저장 백업 창
function openSaveModal() {
  const ta = document.getElementById('save-text');
  ta.value = JSON.stringify(buildSavePayload());
  let prevTxt = '하루 전 백업 없음';
  try { const p = localStorage.getItem(SAVE_BAK_PREV); if (p) { const d = JSON.parse(p); prevTxt = `하루 전 백업: ${d.day}일차`; } } catch (e) {}
  document.getElementById('save-info').textContent = `저장 형식 v${SAVE_VERSION} · 지금 ${state.day}일차 · ${prevTxt}`;
  document.getElementById('btn-save-prev').disabled = !localStorage.getItem(SAVE_BAK_PREV);
  document.getElementById('save-modal').classList.add('show');
  SFX.ui();
}
function closeSaveModal() { document.getElementById('save-modal').classList.remove('show'); }
function importSaveText(txt, label) {
  if (isOnline()) { showToast('🌐 온라인 중에는 저장을 불러올 수 없어요'); return; }
  let data = null;
  try { data = JSON.parse(String(txt).trim()); } catch (e) { showToast('⚠️ 저장 글자를 읽지 못했어요. 전부 복사했는지 확인해 주세요'); return; }
  if (!isObj(data) || (data.day === undefined && data.bells === undefined)) { showToast('⚠️ 섬 저장 형식이 아니에요'); return; }
  try { localStorage.setItem(SAVE_KEY + '-before-import', localStorage.getItem(SAVE_KEY) || ''); } catch (e) {}
  if (!applySaveData(data)) { showToast('⚠️ 불러오다 문제가 생겼어요'); return; }
  saveGame();
  if (typeof rebuildDailyVisuals === 'function') rebuildDailyVisuals();
  updateHUD(); renderSubBar(); updateBondHUD();
  closeSaveModal();
  showToast(`💾 ${label || '저장'}을(를) 불러왔어요 (${state.day}일차)`);
  noteSaveInfo();
}
function bindSaveUI() {
  document.getElementById('btn-save-backup').addEventListener('click', openSaveModal);
  document.getElementById('btn-close-save').addEventListener('click', closeSaveModal);
  document.getElementById('btn-save-copy').addEventListener('click', async () => {
    const ta = document.getElementById('save-text');
    try { await navigator.clipboard.writeText(ta.value); showToast('📋 저장 글자를 복사했어요'); }
    catch (e) { ta.focus(); ta.select(); try { document.execCommand('copy'); showToast('📋 저장 글자를 복사했어요'); } catch (e2) { showToast('글자를 길게 눌러 직접 복사해 주세요'); } }
  });
  document.getElementById('btn-save-file').addEventListener('click', async () => {
    const filename = `포근한섬-${state.day}일차.json`;
    const data = document.getElementById('save-text').value;
    // 아티팩트 화면에선 일반 다운로드 링크가 막혀 있어서 downloads 기능으로 저장
    if (window.claude && typeof window.claude.use === 'function') {
      try {
        const dl = await window.claude.use('downloads');
        if (dl) { await dl.save({ filename, data }); showToast('📄 저장 파일을 받았어요'); return; }
      } catch (e) { showToast('파일 받기를 취소했거나 막혔어요. 복사하기를 써 주세요'); return; }
    }
    try {
      const blob = new Blob([data], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch (e) { showToast('파일로 받을 수 없는 화면이에요. 복사하기를 써 주세요'); }
  });
  document.getElementById('btn-save-load').addEventListener('click', () => importSaveText(document.getElementById('save-text').value, '붙여 넣은 저장'));
  document.getElementById('btn-save-prev').addEventListener('click', () => {
    const p = localStorage.getItem(SAVE_BAK_PREV);
    if (p) importSaveText(p, '하루 전 백업');
  });
}
