// ============================================================================
// [모바일 조작] 방향 패드 → 아날로그 스틱 + 큰 실행 버튼
//  - 화면 왼쪽 아래 아무 데나 누르면 그 자리에 스틱이 생기고, 끄는 만큼 천천히~빠르게 걸음
//  - 끝까지 밀면(85% 넘게) 자동으로 달리기 · 달리기 버튼을 켜 두면 늘 달림
//  - 오른쪽: 큰 실행(E) 버튼 + 작은 소셜 · 달리기 · (가구를 들었을 때만) 회전
//  - 누를 때 짧은 진동(지원 기기), 손가락 여러 개 동시에 써도 각자 따로 (스틱 + 실행)
// ============================================================================
const JOY = { id: null, ox: 0, oy: 0, x: 0, y: 0, mag: 0, el: null, knob: null, zone: null, R: 52 };
function joyVector() {
  if (JOY.id === null || JOY.mag < 0.12) return null;
  const k = Math.min(1, (JOY.mag - 0.12) / 0.7); // 살짝 밀면 느리게, 많이 밀면 빠르게
  return [JOY.x / JOY.mag * Math.max(0.35, k), JOY.y / JOY.mag * Math.max(0.35, k)];
}
function joyRun() { return JOY.id !== null && JOY.mag > 0.85; }
function buzz(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 8); } catch (e) {} }
function setupTouchJoy() {
  const tc = document.getElementById('touch-controls');
  const zone = document.createElement('div'); zone.id = 'joy-zone';
  const base = document.createElement('div'); base.id = 'joy-base';
  const knob = document.createElement('div'); knob.id = 'joy-knob';
  base.appendChild(knob); zone.appendChild(base); tc.appendChild(zone);
  JOY.el = base; JOY.knob = knob; JOY.zone = zone;
  const place = () => { base.style.left = JOY.ox + 'px'; base.style.top = JOY.oy + 'px'; };
  const rest = () => { const w = window.innerWidth * 0.52, h = window.innerHeight * 0.58; JOY.ox = Math.min(92, w * 0.45); JOY.oy = h - 175; place(); knob.style.transform = 'translate(-50%,-50%)'; base.classList.remove('on'); };
  zone.addEventListener('pointerdown', (e) => {
    if (JOY.id !== null) return;
    e.preventDefault();
    JOY.id = e.pointerId; zone.setPointerCapture(e.pointerId);
    const r = zone.getBoundingClientRect();
    JOY.ox = e.clientX - r.left; JOY.oy = e.clientY - r.top; JOY.x = JOY.y = JOY.mag = 0;
    place(); base.classList.add('on');
  });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== JOY.id) return;
    e.preventDefault();
    const r = zone.getBoundingClientRect();
    let dx = e.clientX - r.left - JOY.ox, dy = e.clientY - r.top - JOY.oy;
    const d = Math.hypot(dx, dy);
    if (d > JOY.R * 1.6) { // 너무 멀리 끌면 스틱이 손가락을 따라옴
      const k = (d - JOY.R * 1.6) / d; JOY.ox += dx * k; JOY.oy += dy * k; place();
      dx = e.clientX - r.left - JOY.ox; dy = e.clientY - r.top - JOY.oy;
    }
    const dd = Math.hypot(dx, dy), cl = Math.min(dd, JOY.R);
    JOY.x = dd ? dx / JOY.R : 0; JOY.y = dd ? dy / JOY.R : 0; JOY.mag = Math.min(1, dd / JOY.R);
    if (JOY.mag >= 1) { JOY.x /= dd / JOY.R; JOY.y /= dd / JOY.R; }
    knob.style.transform = `translate(calc(-50% + ${dd ? dx / dd * cl : 0}px), calc(-50% + ${dd ? dy / dd * cl : 0}px))`;
    base.classList.toggle('run', JOY.mag > 0.85);
  });
  const end = (e) => { if (e.pointerId !== JOY.id) return; JOY.id = null; JOY.mag = 0; base.classList.remove('run'); rest(); };
  zone.addEventListener('pointerup', end); zone.addEventListener('pointercancel', end);
  window.addEventListener('resize', () => { if (JOY.id === null) rest(); });
  setTimeout(rest, 50);
  // 오른쪽 버튼: 큰 실행 버튼 + 둘레의 작은 버튼
  const act = document.getElementById('touch-act');
  act.innerHTML = '<span class="ta-ico">✨</span><span class="ta-key">E</span>';
  act.addEventListener('pointerdown', () => buzz(10));
  ['touch-social', 'touch-run', 'touch-rot'].forEach((id) => document.getElementById(id).addEventListener('pointerdown', () => buzz(6)));
  document.getElementById('touch-social').textContent = '💞';
  document.getElementById('touch-rot').textContent = '🔄';
  const run = document.getElementById('touch-run'); run.textContent = '🏃';
  run.addEventListener('click', () => { run.textContent = '🏃'; });
  document.getElementById('action-prompt').addEventListener('pointerdown', () => buzz(8));
}
// 매 프레임: 가구를 들었을 때만 회전 버튼, 실행 버튼 글자는 지금 할 수 있는 일
function tickTouchUI() {
  const tc = document.getElementById('touch-controls');
  if (!tc || !tc.classList.contains('show')) return;
  const rot = document.getElementById('touch-rot');
  const show = state.tool === 'decor' || state.tool === 'path'; // 가구 회전 · 길 종류
  if (rot.hidden === show) rot.hidden = !show;
  const pr = document.getElementById('action-prompt');
  const act = document.getElementById('touch-act');
  const has = pr && pr.classList.contains('show');
  act.classList.toggle('ready', !!has);
}
