// ============================================================================
// [설정 · 화면 정리] 
//  - ⚙️ 설정 창: 효과음·음악 볼륨, 화면 느낌, 곡면 지평선, 미니맵, 책상 시점, 가구 표시, 터치 패드,
//    섬 풍경(계절 스킨 · 시간대 · 시간 흐름), 저장. 날짜를 넘기는 시험용 기능은 없앰
//  - 처음 켤 때는 화면 설정 창(화면 느낌 · 외곽선 · 절전)부터 띄움 → 이 기기에 기억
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
  row('화면 느낌', seg([['hd', '포근'], ['retro', '레트로'], ['ds', 'DS']], state.renderMode, (m) => { setRenderModeSaved(m); SFX.ui(); }));
  row(matchMedia('(pointer: coarse)').matches ? '화면만 보기' : '화면만 보기 · H', btn('🙈 UI 숨기기', () => { closeSettingsModal(); setUiHidden(true); SFX.ui(); }, false));
  row('외곽선', btn(OUTLINE.on ? '✏️ 켜짐' : '꺼짐', () => { setOutline(!OUTLINE.on); SFX.ui(); setTimeout(renderSettings, 30); }, OUTLINE.on));
  row('지평선', btn(state.curveWorld ? '🌍 둥글게' : '평평하게', () => pressMoved('btn-curve'), state.curveWorld));
  const mapHidden = document.getElementById('minimap-card').classList.contains('collapsed');
  row('절전 모드', btn(PERF_FPS.saver ? '🔋 켜짐' : '꺼짐', () => { setSaver(!PERF_FPS.saver); SFX.ui(); setTimeout(renderSettings, 30); }, PERF_FPS.saver));
  row('실내 조명', seg([['bright', '밝게'], ['normal', '보통'], ['mood', '무드']], INDOOR.mode, (v) => { setIndoorMode(v); SFX.ui(); }));
  row('미니맵', btn(mapHidden ? '숨김' : '🗺️ 보임', () => pressMoved('btn-map-toggle'), !mapHidden));
  row('책상에 앉으면', btn(DESK.cam ? '🎥 책상 시점' : '그대로', () => { toggleDeskCam(); setTimeout(renderSettings, 30); }, DESK.cam));
  row('바닥에 둔 가구', btn(state.leafFurnitureMode ? '🍃 나뭇잎' : '🪑 가구 아이콘', () => pressMoved('btn-leaf-mode'), false));

  sec('🧑 내 캐릭터');
  row('혼자 할 때', seg([['chestnut', '🐱 1P'], ['noir', '🖤 느와르']], CHARPICK.pref, (v) => { setP1Model(v); SFX.ui(); }));

  sec('🎮 조작');
  const touchOn = document.getElementById('touch-controls').classList.contains('show');
  row('터치 패드', btn(touchOn ? '켜짐' : '꺼짐', () => pressMoved('btn-touch'), touchOn));

  sec('🏞️ 섬 풍경');
  row('계절', seg([[-1, '자동'], [0, '봄'], [1, '여름'], [2, '가을'], [3, '겨울']], sceneryOverride, (v) => setSceneryTo(v)));
  row('마을 꾸미기', btn('✨ 추천 꾸미기', () => { autoDecorTown(); }, false)); // 집 앞 꽃길·광장 카페·바닷가 쉼터 (systems/auto-decor.js)
  row('시간대', seg([[0, '☀️ 낮'], [1, '🌇 노을'], [2, '🌙 밤']], state.timeIndex, (v) => setTimeTo(v)));
  row(`시간 흐름${DAYCLK.speed !== 'off' ? ' · ' + dayClockLeftText() : ''}`, seg([['off', '멈춤'], ['slow', '느리게'], ['normal', '보통'], ['fast', '빠르게']], DAYCLK.speed, (v) => { setDaySpeed(v); SFX.ui(); }));

  sec('💾 저장');
  row('저장', (() => { const w = document.createElement('span'); w.className = 'set-seg'; w.append(btn('백업', () => pressMoved('btn-save-backup')), btn('🗑️ 초기화', () => pressMoved('btn-reset-save'))); return w; })());
}
// 풍경 계절 · 시간대를 바로 고름 (날짜는 건드리지 않음)
function setSceneryTo(v) {
  sceneryOverride = v;
  try { localStorage.setItem('cozy-landscape-season', String(v)); } catch (e) {}
  applySeasonAndGrass(); SFX.ui();
}
function setTimeTo(i) {
  if (state.timeIndex === i) return;
  state.timeIndex = i;
  applyTimeMode(); SFX.ui();
  if (typeof saveGame === 'function') saveGame();
}
// 화면 느낌은 이 기기에 기억
function setRenderModeSaved(m) { setRenderMode(m); try { localStorage.setItem('cozy-render', m); } catch (e) {} }
function savedRenderMode() { try { const m = localStorage.getItem('cozy-render'); return ['hd', 'retro', 'ds'].includes(m) ? m : null; } catch (e) { return null; } }

// ---------------------------------------------------------------- 처음 켤 때: 그래픽 설정부터
function gfxSetupNeeded() { try { return !localStorage.getItem('cozy-gfx-done'); } catch (e) { return false; } }
function openGfxSetup(done) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop show'; wrap.id = 'gfx-setup';
  wrap.style.cssText = 'z-index:120;background:rgba(34,26,18,0.18);backdrop-filter:none;-webkit-backdrop-filter:none;'; // 뒤의 섬이 그대로 보여서 고르며 비교 가능
  wrap.innerHTML = '<div class="modal"><div class="modal-header"><h2>🖼️ 화면 설정</h2></div><div class="modal-body" id="gfx-setup-body"></div></div>';
  document.getElementById('game-wrap').appendChild(wrap);
  const body = wrap.querySelector('#gfx-setup-body');
  const draw = () => {
    body.innerHTML = '';
    const row = (label, ctl) => { const r = document.createElement('div'); r.className = 'set-row'; const l = document.createElement('span'); l.textContent = label; r.append(l, ctl); body.appendChild(r); };
    const btn = (text, fn, on) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'focus-btn' + (on ? ' on' : ''); b.textContent = text; b.addEventListener('click', () => { fn(); SFX.ui(); draw(); }); return b; };
    const seg = (opts, cur, fn) => { const w = document.createElement('span'); w.className = 'set-seg'; opts.forEach(([k, t]) => w.appendChild(btn(t, () => fn(k), k === cur))); return w; };
    row('화면 느낌', seg([['hd', '포근'], ['retro', '레트로'], ['ds', 'DS']], state.renderMode, (m) => setRenderModeSaved(m)));
    row('외곽선', seg([[true, '켜기'], [false, '끄기']], !!OUTLINE.on, (v) => setOutline(v)));
    row('절전 모드', seg([[false, '끄기'], [true, '🔋 켜기']], !!PERF_FPS.saver, (v) => setSaver(v)));
    const go = document.createElement('button'); go.type = 'button'; go.className = 'focus-btn on'; go.style.cssText = 'width:100%;margin-top:14px;padding:12px;font-size:16px;';
    go.textContent = '시작하기';
    go.addEventListener('click', () => {
      try { localStorage.setItem('cozy-gfx-done', '1'); localStorage.setItem('cozy-render', state.renderMode); } catch (e) {}
      wrap.remove(); SFX.ui();
      if (done) done();
    });
    body.appendChild(go);
  };
  draw();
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
