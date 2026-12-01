// ============================================================================
// [집중 잔디 · 주간 결산]
//
//  🌱 집중 잔디: 날마다(실제 날짜) 둘이 집중한 시간을 색 칸으로 — 섬 수첩 맨 위 (12주) · 벽걸이 '집중 달력' 가구 (4주)
//     칸을 누르면 그날 1P·2P 몇 분인지
//  📮 주간 결산: 일요일 저녁 6시가 지나면 (못 받았으면 다음 주 아무 때나) 우편함에
//     "이번 주 둘이 합쳐 ○시간 ○분" · 각자 시간 · 가장 많이 한 요일 · 같이 집중한 날 + 벨 (+10시간 넘으면 한정 가구)
//  저장: state.focusStats[pid].hist = {'YYYY-MM-DD': 분} · state.together.weekSent = {월요일날짜: 1}
// ============================================================================
const FLOG = { t: 0, calT: 0 };
const DOW = ['일', '월', '화', '수', '목', '금', '토'];
function dayKey(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function addDays(d, n) { const r = new Date(d); r.setDate(r.getDate() + n); return r; }
function mondayOf(d) { const r = new Date(d.getFullYear(), d.getMonth(), d.getDate()); r.setDate(r.getDate() - ((r.getDay() + 6) % 7)); return r; }
function histOf(pid) { const st = (state.focusStats || {})[pid]; return (st && st.hist) || {}; }
// focus.js 보상 때 부름
function focusLogAdd(pid, minutes) {
  if (!state.focusStats[pid]) return;
  const st = state.focusStats[pid];
  if (!st.hist || typeof st.hist !== 'object') st.hist = {};
  const k = dayKey(virtualNow());
  st.hist[k] = Math.round(((st.hist[k] || 0) + minutes) * 10) / 10;
  const keys = Object.keys(st.hist).sort();
  while (keys.length > 130) delete st.hist[keys.shift()];
}
function dayMinutes(k) { return { a: histOf(1)[k] || 0, b: histOf(2)[k] || 0 }; }
function grassLevel(m) { return m <= 0 ? 0 : m < 25 ? 1 : m < 60 ? 2 : m < 120 ? 3 : 4; }
const GRASS_COL = ['#efe8da', '#cfe9b4', '#9fd383', '#62b356', '#2f8a3e'];

// ---------------------------------------------------------------- 섬 수첩 맨 위
function focusGrassHtml() {
  const today = virtualNow(), mon = mondayOf(today), weeks = 12;
  const start = addDays(mon, -7 * (weeks - 1));
  let cells = '';
  for (let w = 0; w < weeks; w++) for (let d = 0; d < 7; d++) {
    const day = addDays(start, w * 7 + d), k = dayKey(day), fut = day > today;
    const m = dayMinutes(k), tot = m.a + m.b;
    cells += `<i class="fg-c${fut ? ' fut' : ''}${k === dayKey(today) ? ' today' : ''}" style="grid-column:${w + 1};grid-row:${d + 1};background:${fut ? 'transparent' : GRASS_COL[grassLevel(tot)]}" data-k="${k}"></i>`;
  }
  let wk = 0, wa = 0, wb = 0;
  for (let d = 0; d < 7; d++) { const m = dayMinutes(dayKey(addDays(mon, d))); wa += m.a; wb += m.b; }
  wk = wa + wb;
  const hm = (x) => x >= 60 ? `${Math.floor(x / 60)}시간 ${Math.round(x % 60)}분` : `${Math.round(x)}분`;
  return `<div class="fg-box"><div class="fg-h">🌱 집중 잔디 <span>이번 주 둘이 ${hm(wk)} (1P ${hm(wa)} · 2P ${hm(wb)})</span></div>
    <div class="fg-wrap"><div class="fg-dow">${['월', '', '수', '', '금', '', '일'].map((s) => `<b>${s}</b>`).join('')}</div><div class="fg-grid">${cells}</div></div>
    <div class="fg-foot"><span id="fg-info">칸을 누르면 그날 기록이 보여요</span><span class="fg-leg">적음${GRASS_COL.map((c) => `<i style="background:${c}"></i>`).join('')}많음</span></div></div>`;
}
function focusGrassBind(body) {
  body.querySelectorAll('.fg-c').forEach((el) => el.addEventListener('click', () => {
    const k = el.dataset.k, m = dayMinutes(k), d = new Date(k + 'T00:00:00');
    const info = body.querySelector('#fg-info');
    if (info) info.textContent = `${d.getMonth() + 1}/${d.getDate()}(${DOW[d.getDay()]}) · 1P ${Math.round(m.a)}분 · 2P ${Math.round(m.b)}분`;
  }));
}

// ---------------------------------------------------------------- 주간 결산 우편
function weekSummary(mon) {
  let a = 0, b = 0, best = { d: -1, m: 0 }, both = 0;
  for (let i = 0; i < 7; i++) {
    const m = dayMinutes(dayKey(addDays(mon, i)));
    a += m.a; b += m.b;
    if (m.a + m.b > best.m) best = { d: addDays(mon, i).getDay(), m: m.a + m.b };
    if (m.a > 0 && m.b > 0) both += 1;
  }
  return { a, b, tot: a + b, best, both };
}
function weeklyMailCheck() {
  if (typeof isGuest === 'function' && isGuest()) return;
  const T = tgObj();
  if (!T.weekSent) T.weekSent = {};
  const now = virtualNow(), mon = mondayOf(now);
  // 이번 주: 일요일 18시 이후 / 지난주: 아직 안 보냈으면 지금
  const cands = [];
  if (now.getDay() === 0 && now.getHours() >= 18) cands.push(mon);
  cands.push(addDays(mon, -7));
  for (const wm of cands) {
    const key = dayKey(wm);
    if (T.weekSent[key]) continue;
    const S = weekSummary(wm);
    T.weekSent[key] = 1;
    const ks = Object.keys(T.weekSent).sort(); while (ks.length > 12) delete T.weekSent[ks.shift()];
    if (S.tot < 1) continue; // 집중하지 않은 주는 조용히 넘김
    sendWeekMail(wm, S);
    break;
  }
}
function sendWeekMail(mon, S) {
  const hm = (x) => x >= 60 ? `${Math.floor(x / 60)}시간 ${Math.round(x % 60)}분` : `${Math.round(x)}분`;
  const end = addDays(mon, 6);
  const bells = Math.min(3000, Math.round(S.tot * 2 / 10) * 10);
  const text = `🌱 ${mon.getMonth() + 1}/${mon.getDate()}~${end.getMonth() + 1}/${end.getDate()} 주간 결산\n이번 주 둘이 합쳐 ${hm(S.tot)} 집중했어요!\n1P ${hm(S.a)} · 2P ${hm(S.b)}${S.best.d >= 0 ? `\n가장 열심히 한 날: ${DOW[S.best.d]}요일 (${hm(S.best.m)})` : ''}${S.both ? `\n둘 다 집중한 날: ${S.both}일` : ''}\n수고했어요. 다음 주도 같이 해요 🍅`;
  [1, 2].forEach((pid) => {
    const box = state.mail[pid] || (state.mail[pid] = []);
    let item = null;
    if (S.tot >= 600) { const id = FOCUS_REWARD_FURN[Math.floor(Math.random() * FOCUS_REWARD_FURN.length)]; const F = FURNITURE_CATALOG[id]; item = { c: 'furniture', i: id, o: null, name: F.name, icon: F.icon }; }
    if (bells) withPid(pid, () => { state.bells += bells; });
    box.unshift({ id: Date.now().toString(36) + pid + Math.random().toString(36).slice(2, 5), from: '섬', text: text + (bells ? `\n(💰 ${bells.toLocaleString()}벨을 넣어 뒀어요)` : ''), item, day: state.day, read: false, taken: false });
    mailNotifySeat(pid, '📮 🌱 이번 주 집중 결산 편지가 왔어요!');
  });
  islandLog(`🌱 주간 결산: 둘이 합쳐 ${hm(S.tot)} 집중`);
  showToast('📮 🌱 이번 주 집중 결산 편지가 왔어요!');
  updateMailboxes(); updateHUD(); saveGame();
}

// ---------------------------------------------------------------- 🗓️ 집중 달력 (벽걸이 가구, 최근 4주)
FURNITURE_CATALOG.focus_calendar = { id: 'focus_calendar', name: '집중 달력', icon: '🗓️', price: 400, desc: '둘이 집중한 날이 초록 칸으로 쌓이는 벽걸이 달력 (최근 4주)' };
FURN_FOOT.focus_calendar = [0.4, 0.08];
const _calCanvas = document.createElement('canvas'); _calCanvas.width = 128; _calCanvas.height = 128;
const _calTex = new THREE.CanvasTexture(_calCanvas); _calTex.magFilter = THREE.NearestFilter;
function drawFocusCalendar() {
  const x = _calCanvas.getContext('2d');
  x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#d2453c'; x.fillRect(0, 0, 128, 22);
  x.fillStyle = '#fff'; x.font = 'bold 13px sans-serif'; x.textAlign = 'center'; x.fillText('집중 달력', 64, 16);
  const today = virtualNow(), mon = addDays(mondayOf(today), -21);
  x.font = 'bold 9px sans-serif'; x.fillStyle = '#9a8a74';
  ['월', '화', '수', '목', '금', '토', '일'].forEach((s, i) => x.fillText(s, 12 + i * 17, 34));
  for (let w = 0; w < 4; w++) for (let d = 0; d < 7; d++) {
    const day = addDays(mon, w * 7 + d), m = dayMinutes(dayKey(day));
    x.fillStyle = day > today ? '#f4efe4' : GRASS_COL[grassLevel(m.a + m.b)];
    x.fillRect(4 + d * 17, 40 + w * 21, 15, 18);
    if (dayKey(day) === dayKey(today)) { x.strokeStyle = '#d2453c'; x.lineWidth = 2; x.strokeRect(5 + d * 17, 41 + w * 21, 13, 16); }
  }
  _calTex.needsUpdate = true;
}
function focusCalBuildMesh(type) {
  if (type !== 'focus_calendar') return null;
  const g = new THREE.Group();
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.86, 0.05), makeMat(0x8a5a33)); board.position.y = 1.45; g.add(board);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.78), applyCurveShader(new THREE.MeshBasicMaterial({ map: _calTex }))); face.position.set(0, 1.45, 0.03); g.add(face);
  const pin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), makeMat(0xe8443a)); pin.position.set(0, 1.9, 0.04); g.add(pin);
  drawFocusCalendar();
  return g;
}
function tickFocusLog(dt) {
  FLOG.t -= dt; FLOG.calT -= dt;
  if (FLOG.calT <= 0) { FLOG.calT = 5; drawFocusCalendar(); }
  if (FLOG.t <= 0 && !title.on) { FLOG.t = 30; weeklyMailCheck(); }
}
