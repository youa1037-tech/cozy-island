// ============================================================================
// [설정 · 화면 정리] 
//  - ⚙️ 설정 창: 효과음·음악 볼륨, 화면 느낌, 곡면 지평선, 미니맵, 책상 시점, 가구 표시, 터치 패드,
//    풍경·잔디, 시간 바꾸기(시험용). 메뉴에 흩어져 있던 버튼을 여기로 모음
//    (원래 버튼은 숨겨 두고 그대로 눌러서 씀 → 동작은 한 곳에서만 관리)
//  - 위쪽 가운데 칩 정리: 집중 타이머 · 책상 칩 · 별똥별 안내 · 알림을 한 줄 기둥(#top-stack)에 쌓아
//    서로 겹치지 않게. 폰 세로 화면에선 미니맵 아래로 내림
//  - 볼륨은 이 기기에 저장 (cozy-settings)
// ============================================================================
const SETTINGS_KEY = 'cozy-settings';
const MOVED_MENU_BTNS = ['btn-save-backup', 'btn-reset-save', 'btn-time', 'btn-nextday', 'btn-curve', 'btn-season', 'btn-scenery', 'btn-grass', 'btn-retro', 'btn-sound', 'btn-touch', 'btn-map-toggle', 'btn-leaf-mode'];

function loadSettings() { try { return JSON.parse(localStorage.getItem(SETTINGS_KEY)) || {}; } catch (e) { return {}; } }
function saveSettings(s) { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch (e) {} }

function buildTopStack() {
  const stack = document.createElement('div');
  stack.id = 'top-stack';
  ['focus-chip', 'desk-chip', 'sky-hint', 'toast-wrap'].forEach((id) => { const el = document.getElementById(id); if (el) stack.appendChild(el); });
  document.getElementById('game-wrap').appendChild(stack);
}

function openSettingsModal() { renderSettings(); document.getElementById('settings-modal').classList.add('show'); SFX.ui(); }
function closeSettingsModal() { document.getElementById('settings-modal').classList.remove('show'); }
function pressMoved(id) { const b = document.getElementById(id); if (b) b.click(); setTimeout(renderSettings, 30); }
function movedLabel(id) { const b = document.getElementById(id); return b ? b.textContent.trim() : ''; }

function renderSettings() {
  const body = document.getElementById('settings-body');
  if (!body) return;
  body.innerHTML = '';
  let host = body; // 시험용 묶음 안에 넣을 땐 host를 바꿈
  const sec = (title) => { const h = document.createElement('div'); h.className = 'set-sec'; h.textContent = title; host.appendChild(h); };
  const row = (label, ctl) => { const r = document.createElement('div'); r.className = 'set-row'; const l = document.createElement('span'); l.textContent = label; r.append(l, ctl); host.appendChild(r); };
  const btn = (text, fn, on) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'focus-btn' + (on ? ' on' : ''); b.textContent = text; b.addEventListener('click', fn); return b; };
  const slider = (kind) => {
    const wrap = document.createElement('span'); wrap.className = 'set-slider';
    const s = document.createElement('input'); s.type = 'range'; s.min = 0; s.max = 100; s.value = Math.round(SFX.getVolume(kind) * 100);
    const v = document.createElement('b'); v.textContent = s.value;
    s.addEventListener('input', () => { SFX.setVolume(kind, s.value / 100); v.textContent = s.value; const st = loadSettings(); st[kind] = s.value / 100; saveSettings(st); });
    s.addEventListener('change', () => { if (kind === 'sfx') SFX.ui(); });
    wrap.append(s, v); return wrap;
  };
  const seg = (opts, cur, fn) => { const w = document.createElement('span'); w.className = 'set-seg'; opts.forEach(([k, t]) => w.appendChild(btn(t, () => { fn(k); setTimeout(renderSettings, 30); }, k === cur))); return w; };

  sec('🔊 소리');
  row('효과음', slider('sfx'));
  row('음악', slider('music'));
  row('자연 소리', slider('amb')); // 물·장작·새·풀벌레 (core/ambience.js)
  row('전체 소리', btn(SFX.isMuted() ? '🔇 꺼짐' : '🔊 켜짐', () => pressMoved('btn-sound'), !SFX.isMuted()));

  sec('🖼️ 화면');
  row('화면 느낌', seg([['hd', '포근'], ['retro', '레트로'], ['ds', 'DS']], state.renderMode, (m) => { setRenderMode(m); SFX.ui(); }));
  row('외곽선', btn(OUTLINE.on ? '✏️ 켜짐' : '꺼짐', () => { setOutline(!OUTLINE.on); SFX.ui(); setTimeout(renderSettings, 30); }, OUTLINE.on));
  row('지평선', btn(state.curveWorld ? '🌍 둥글게' : '평평하게', () => pressMoved('btn-curve'), state.curveWorld));
  const mapHidden = document.getElementById('minimap-card').classList.contains('collapsed');
  row('절전 모드', btn(PERF_FPS.saver ? '🔋 켜짐' : '꺼짐', () => { setSaver(!PERF_FPS.saver); SFX.ui(); setTimeout(renderSettings, 30); }, PERF_FPS.saver));
  row('실내 조명', seg([['bright', '밝게'], ['normal', '보통'], ['mood', '무드']], INDOOR.mode, (v) => { setIndoorMode(v); SFX.ui(); }));
  row('미니맵', btn(mapHidden ? '숨김' : '🗺️ 보임', () => pressMoved('btn-map-toggle'), !mapHidden));
  row('책상에 앉으면', btn(DESK.cam ? '🎥 책상 시점' : '그대로', () => { toggleDeskCam(); setTimeout(renderSettings, 30); }, DESK.cam));
  row('바닥에 둔 가구', btn(state.leafFurnitureMode ? '🍃 나뭇잎' : '🪑 가구 아이콘', () => pressMoved('btn-leaf-mode'), false));

  sec('🎮 조작');
  const touchOn = document.getElementById('touch-controls').classList.contains('show');
  row('터치 패드', btn(touchOn ? '켜짐' : '꺼짐', () => pressMoved('btn-touch'), touchOn));

  sec('🏞️ 섬 풍경');
  row('풍경 계절', btn(movedLabel('btn-scenery') || '바꾸기', () => pressMoved('btn-scenery'), false));
  row('잔디 무늬', btn(movedLabel('btn-grass') || '바꾸기', () => pressMoved('btn-grass'), false));

  const T = TIME_MODES[state.timeIndex];
  sec('🕰️ 섬 시간');
  row(`낮→노을→밤 자동${DAYCLK.speed !== 'off' ? ' · ' + dayClockLeftText() : ''}`, seg([['off', '끔'], ['slow', '느리게'], ['normal', '보통'], ['fast', '빠르게']], DAYCLK.speed, (v) => { setDaySpeed(v); SFX.ui(); }));

  sec('💾 저장');
  row('저장', (() => { const w = document.createElement('span'); w.className = 'set-seg'; w.append(btn('백업', () => pressMoved('btn-save-backup')), btn('🗑️ 초기화', () => pressMoved('btn-reset-save'))); return w; })());

  // 시험용은 접어 둠
  const det = document.createElement('details'); det.className = 'set-test'; det.open = !!SET_TEST.open;
  det.addEventListener('toggle', () => { SET_TEST.open = det.open; });
  const sm = document.createElement('summary'); sm.textContent = '🧪 시험용'; det.appendChild(sm);
  body.appendChild(det); host = det;
  eventsSettingsRow(row, btn);
  row(`${T.icon} ${T.name} · ${state.day}일차`, (() => { const w = document.createElement('span'); w.className = 'set-seg'; w.append(btn('시간대', () => pressMoved('btn-time')), btn('🌙 다음 날', () => pressMoved('btn-nextday'))); return w; })());
}
const SET_TEST = { open: false };

function bindSettingsUI() {
  buildTopStack();
  MOVED_MENU_BTNS.forEach((id) => { const b = document.getElementById(id); if (b) b.classList.add('moved'); });
  const st = loadSettings();
  if (typeof st.sfx === 'number') SFX.setVolume('sfx', st.sfx);
  if (typeof st.music === 'number') SFX.setVolume('music', st.music);
  if (typeof st.amb === 'number') SFX.setVolume('amb', st.amb);
  document.getElementById('btn-settings').addEventListener('click', openSettingsModal);
  document.getElementById('btn-close-settings').addEventListener('click', closeSettingsModal);
}
