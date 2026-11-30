// ============================================================================
// [섬 시계] 켜 두면 시간이 흘러 낮 → 노을 → 밤
//  - 밤이 되면 거기서 멈춤 (자고 일어나면 다음 날 아침, 지금과 같은 하루 흐름)
//  - 빠르기: 설정 → '섬 시간 흐름' (끔 / 느리게 / 보통 / 빠르게), 이 기기에 저장
//  - 손으로 시간대를 바꾸면 그 시간대의 처음부터 다시 셈
//  - 온라인: 방장(1P) 기기에서만 흐르고 시간대는 스냅샷으로 따라감
// ============================================================================
const DAY_SPEEDS = { off: null, slow: [60, 20], normal: [30, 10], fast: [10, 4] }; // [낮 분, 노을 분]
const DAYCLK = { speed: 'normal', seen: null, t: 0 };
try { const v = localStorage.getItem('cozy-day-speed'); if (v && v in DAY_SPEEDS) DAYCLK.speed = v; } catch (e) {}
function setDaySpeed(v) { DAYCLK.speed = v; try { localStorage.setItem('cozy-day-speed', v); } catch (e) {} }
function dayClockObj() { if (!state.clock || typeof state.clock !== 'object') state.clock = { day: state.day, ti: state.timeIndex, sec: 0 }; return state.clock; }
function tickDayClock(dt) {
  if (title.on || (typeof isGuest === 'function' && isGuest())) return;
  const S = DAY_SPEEDS[DAYCLK.speed];
  const C = dayClockObj();
  if (C.day !== state.day || C.ti !== state.timeIndex) { C.day = state.day; C.ti = state.timeIndex; C.sec = 0; } // 새 날이거나 손으로 바꿈
  if (!S || state.timeIndex >= 2) return;
  C.sec += Math.min(dt, 1);
  DAYCLK.t += dt;
  if (DAYCLK.t > 15) { DAYCLK.t = 0; saveGame(); } // 가끔 저장 (껐다 켜도 이어서)
  const limit = S[state.timeIndex] * 60;
  if (state.timeIndex === 0 && C.sec > limit - 60 && !C.warned) { C.warned = 1; showToast('🌇 곧 해가 지기 시작해요'); }
  if (C.sec < limit) return;
  state.timeIndex += 1;
  C.ti = state.timeIndex; C.sec = 0; C.warned = 0;
  applyTimeMode();
  SFX.ui();
  showToast(state.timeIndex === 1 ? '🌇 노을이 지고 있어요' : '🌙 밤이 됐어요 · 침대에서 자면 다음 날 아침이에요');
  if (state.timeIndex === 2) islandLog(`🌙 ${state.day}일차 밤이 됐어요`);
  saveGame();
}
function dayClockLeftText() {
  const S = DAY_SPEEDS[DAYCLK.speed];
  if (!S) return '흐르지 않아요';
  if (state.timeIndex >= 2) return '밤 (자면 다음 날)';
  const left = Math.max(0, Math.ceil((S[state.timeIndex] * 60 - dayClockObj().sec) / 60));
  return `${state.timeIndex === 0 ? '노을' : '밤'}까지 약 ${left}분`;
}
