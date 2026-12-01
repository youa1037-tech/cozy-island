// ============================================================================
// [섬 수첩] 둘이 함께 채우는 섬 목표 · 섬 별점
//
//  섬 목표
//   - 4장(섬 정착 → 섬 가꾸기 → 사랑받는 섬 → 꿈의 섬), 장마다 6개. 한 장을 다 채우면 다음 장이 열림
//   - 낚시·농사·채집·꾸미기·박물관·집중·우정·쪽지·소원이 고루 섞여 있어서 하던 놀이가 한 방향으로 모임
//   - 달성하면 바로 보상: 두 사람 주머니에 벨 / 한정 가구 (공동 목표라 둘 다 받음)
//  섬 별점 (★1~5)
//   - 꾸미기 · 농사 · 낚시 · 박물관 · 집중 · 우정 여섯 분야를 각 0~20점 → 합계로 별
//   - 별이 오르면 축하 + 벨 선물
//  활동 기록: state.stats (수확·낚시·나무·묘목·채집·조개·판매·선물·동전·쪽지·소원)
//   - 방장(혼자 하기 포함)만 세고 판단 → 손님은 상태 묶음(goals)으로 받음
//  창: 메뉴 '📒 섬 수첩' 또는 N
// ============================================================================
const GOAL_CHAPTERS = [
  { id: 0, name: '섬에서의 첫날', icon: '🏝️' }, // 새 섬에서만 (systems/tutorial.js)
  { id: 1, name: '섬 정착', icon: '🌱' },
  { id: 2, name: '섬 가꾸기', icon: '🌿' },
  { id: 3, name: '사랑받는 섬', icon: '🌸' },
  { id: 4, name: '꿈의 섬', icon: '🌈' }
];
// m: 진행 값 함수, n: 목표, r: 보상 { b: 두 사람 각자 벨, f: 두 사람 각자 가구 }
const GOALS = [
  { id: 'u_shake', ch: 0, icon: '🍎', t: '나무를 흔들어 과일 떨어뜨리기', m: () => gstat('shake'), n: 1, r: { b: 100 } },
  { id: 'u_shell', ch: 0, icon: '🐚', t: '해변에서 조개 3개 줍기', m: () => gstat('shells'), n: 3, r: { b: 100 } },
  { id: 'u_sell', ch: 0, icon: '💰', t: '상점에서 물건 팔기', m: () => Math.min(1, gstat('sold')), n: 1, r: { b: 100 } },
  { id: 'u_tool', ch: 0, icon: '🧰', t: '상점에서 첫 도구 사기', m: () => toolsOwnedBest(), n: 1, r: { b: 150 } },
  { id: 'u_tools', ch: 0, icon: '🧰', t: '도구 다섯 가지 모두 갖추기', m: () => toolsOwnedBest(), n: 5, r: { b: 500 } },

  { id: 'h5', ch: 1, icon: '🧺', t: '작물 5번 수확하기', m: () => gstat('harvest'), n: 5, r: { b: 200 } },
  { id: 'f3', ch: 1, icon: '🎣', t: '물고기 3마리 낚기', m: () => gstat('fish'), n: 3, r: { b: 200 } },
  { id: 'd5', ch: 1, icon: '🪑', t: '가구 5개 놓기 (마을·집)', m: () => furnCount(), n: 5, r: { b: 200 } },
  { id: 'c25', ch: 1, icon: '⏱️', t: '둘이 합쳐 25분 집중하기', m: () => focusMin(), n: 25, r: { f: 'tomato_timer' } },
  { id: 'n1', ch: 1, icon: '📌', t: '게시판에 쪽지 붙이기', m: () => gstat('notes'), n: 1, r: { b: 100 } },
  { id: 'm1', ch: 1, icon: '🏛️', t: '박물관에 1개 기증하기', m: () => museumCount(), n: 1, r: { b: 150 } },

  { id: 'h30', ch: 2, icon: '🧺', t: '작물 30번 수확하기', m: () => gstat('harvest'), n: 30, r: { b: 600 } },
  { id: 'x6', ch: 2, icon: '📖', t: '물고기 도감 6종 채우기', m: () => dexCount(), n: 6, r: { f: 'study_globe' } },
  { id: 'p3', ch: 2, icon: '🌳', t: '묘목 3그루 심기', m: () => gstat('plant'), n: 3, r: { b: 400 } },
  { id: 'd20', ch: 2, icon: '🪑', t: '가구 20개 놓기', m: () => furnCount(), n: 20, r: { b: 800 } },
  { id: 'c180', ch: 2, icon: '⏱️', t: '둘이 합쳐 3시간 집중하기', m: () => focusMin(), n: 180, r: { f: 'focus_lamp' } },
  { id: 'b1', ch: 2, icon: '💞', t: "'친구' 사이 되기", m: () => bondLevel(), n: 1, r: { b: 500 } },

  { id: 'g50', ch: 3, icon: '🍄', t: '채집 50번 (나무·꽃·돌·조개·버섯 등)', m: () => gstat('gather') + gstat('shells'), n: 50, r: { b: 800 } },
  { id: 'x12', ch: 3, icon: '📖', t: '물고기 도감 12종 채우기', m: () => dexCount(), n: 12, r: { b: 1000 } },
  { id: 'm10', ch: 3, icon: '🏛️', t: '박물관에 10개 기증하기', m: () => museumCount(), n: 10, r: { b: 1000 } },
  { id: 'hl', ch: 3, icon: '🏠', t: '집 한 번 증축하기 (1P·2P 중 아무나)', m: () => houseUps(), n: 1, r: { b: 1000 } },
  { id: 'c600', ch: 3, icon: '⏱️', t: '둘이 합쳐 10시간 집중하기', m: () => focusMin(), n: 600, r: { b: 2000 } },
  { id: 'b2', ch: 3, icon: '💞', t: "'단짝' 되기", m: () => bondLevel(), n: 2, r: { f: 'firefly_jar' } },

  { id: 'd50', ch: 4, icon: '🪑', t: '가구 50개 놓기', m: () => furnCount(), n: 50, r: { b: 2000 } },
  { id: 'x17', ch: 4, icon: '📖', t: '물고기 도감 17종 모두 채우기', m: () => dexCount(), n: 17, r: { b: 5000 } },
  { id: 'm20', ch: 4, icon: '🏛️', t: '박물관에 20개 기증하기', m: () => museumCount(), n: 20, r: { b: 3000 } },
  { id: 's50k', ch: 4, icon: '💰', t: '팔아서 모은 벨 50,000', m: () => gstat('sold'), n: 50000, r: { b: 3000 } },
  { id: 'w10', ch: 4, icon: '🌠', t: '별똥별에 소원 10번', m: () => gstat('wishes'), n: 10, r: { f: 'mini_tank' } },
  { id: 'b3', ch: 4, icon: '💞', t: "'소중한 사람' 되기", m: () => bondLevel(), n: 3, r: { b: 3000 } }
];
const STAR_REWARD = [0, 0, 500, 1000, 2000, 4000]; // 별이 오를 때 각자 받는 벨
const GOAL = { t: 0, sig: '' };

// ---------------------------------------------------------------- 기록 · 진행 값
function statsObj() { if (!state.stats || typeof state.stats !== 'object') state.stats = {}; return state.stats; }
function gstat(k) { return (state.stats && +state.stats[k]) || 0; }
function statInc(k, n) {
  if (typeof isGuest === 'function' && isGuest()) return; // 방장이 셈
  const S = statsObj();
  S[k] = (+S[k] || 0) + (n === undefined ? 1 : n);
}
function furnCount() { return state.placedFurniture.length + state.houses['1P'].furniture.length + state.houses['2P'].furniture.length; }
function furnKinds() { const s = new Set(); state.placedFurniture.concat(state.houses['1P'].furniture, state.houses['2P'].furniture).forEach((f) => s.add(f.type)); return s.size; }
function dexCount() { return Object.values(state.fishDex || {}).filter((x) => x && x.n > 0).length; }
function museumCount() { return Object.keys(state.museumDonations || {}).filter((k) => state.museumDonations[k]).length; }
function focusMin() { const F = state.focusStats || {}; return ((F[1] && F[1].minutes) || 0) + ((F[2] && F[2].minutes) || 0); }
function houseUps() { return ((state.houses['1P'].level || 1) - 1) + ((state.houses['2P'].level || 1) - 1); }
function goalsObj() { if (!state.goals || typeof state.goals !== 'object') state.goals = {}; if (!state.goals.done) state.goals.done = {}; return state.goals; }

// 지금 장: 앞 장을 다 채워야 다음 장
function goalChapter() {
  const done = goalsObj().done;
  const tut = !!goalsObj().tut;
  for (const C of GOAL_CHAPTERS) if ((C.id || tut) && GOALS.some((g) => g.ch === C.id && !done[g.id])) return C.id;
  return GOAL_CHAPTERS.length + 1; // 다 채움
}

// ---------------------------------------------------------------- 섬 별점
function islandScore() {
  const parts = [
    { k: '꾸미기', icon: '🪑', v: Math.min(20, furnCount() * 0.3 + furnKinds() * 0.5) },
    { k: '농사', icon: '🧺', v: Math.min(20, gstat('harvest') * 0.25) },
    { k: '낚시', icon: '🎣', v: Math.min(20, dexCount() * 1.2) },
    { k: '박물관', icon: '🏛️', v: Math.min(20, museumCount() * 1) },
    { k: '집중', icon: '⏱️', v: Math.min(20, focusMin() / 30) },
    { k: '우정', icon: '💞', v: Math.min(20, (state.bond && state.bond.points || 0) / 26) }
  ];
  parts.forEach((p) => { p.v = Math.round(p.v * 10) / 10; });
  const total = parts.reduce((s, p) => s + p.v, 0);
  const stars = total >= 100 ? 5 : total >= 70 ? 4 : total >= 42 ? 3 : total >= 18 ? 2 : 1;
  const next = [0, 18, 42, 70, 100, Infinity][stars];
  return { parts, total: Math.round(total), stars, next };
}

// ---------------------------------------------------------------- 보상
function giveBoth(r) {
  const got = [];
  [1, 2].forEach((pid) => withPid(pid, () => {
    if (r.b) state.bells += r.b;
    if (r.f) state.inventory.furniture[r.f] = (state.inventory.furniture[r.f] || 0) + 1;
  }));
  if (r.b) got.push(`💰 각자 ${r.b.toLocaleString()}벨`);
  if (r.f && FURNITURE_CATALOG[r.f]) got.push(`${FURNITURE_CATALOG[r.f].icon} ${FURNITURE_CATALOG[r.f].name} 하나씩`);
  return got.join(' · ');
}

// 방장(혼자 하기 포함)이 1초마다 확인
function tickGoals(dt) {
  if (title.on || (typeof isGuest === 'function' && isGuest())) return;
  GOAL.t -= dt;
  if (GOAL.t > 0) return;
  GOAL.t = 1;
  const G = goalsObj();
  const first = !G.init; // 이 기능이 생기기 전부터 하던 섬: 이미 해낸 목표는 한 번에 정리
  const newly = [];
  let ch = goalChapter();
  for (let guard = 0; guard < 8 && ch <= GOAL_CHAPTERS.length; guard++) {
    let any = false;
    GOALS.filter((g) => g.ch === ch && !G.done[g.id]).forEach((g) => {
      if (g.m() >= g.n) { G.done[g.id] = state.day; newly.push(g); any = true; }
    });
    const nextCh = goalChapter();
    if (nextCh === ch || !any) break;
    if (nextCh <= GOAL_CHAPTERS.length) newly.push({ chapter: nextCh });
    ch = nextCh;
  }
  const sc = islandScore();
  const starUp = sc.stars > (G.stars || 1) ? sc.stars : 0;
  G.init = 1;
  if (!newly.length && !starUp) { if (!G.stars) G.stars = sc.stars; return; }
  if (first && newly.filter((x) => x.id).length > 1) {
    // 한꺼번에: 보상은 모아서 한 번에
    const sum = { b: 0 };
    const items = [];
    newly.forEach((g) => { if (!g.id) return; if (g.r.b) sum.b += g.r.b; if (g.r.f) items.push(g.r.f); });
    let got = sum.b ? giveBoth(sum) : '';
    items.forEach((f) => { const t = giveBoth({ f }); got += (got ? ' · ' : '') + t; });
    showToast(`📒 섬 수첩이 생겼어요! 이미 해낸 목표 ${newly.filter((x) => x.id).length}개 보상: ${got}`);
  } else {
    newly.forEach((g, i) => setTimeout(() => {
      if (g.chapter) { const C = GOAL_CHAPTERS.find((c) => c.id === g.chapter); showToast(`📒 새 장이 열렸어요: ${C.icon} ${C.name}`); return; }
      const got = giveBoth(g.r);
      SFX.harvest();
      players.forEach((p) => { if (p.visible) spawnHeartBurst(p, 6); });
      showToast(`🎯 섬 목표 달성! ${g.icon} ${g.t} → ${got}`);
      islandLog(`🎯 섬 목표 달성: ${g.icon} ${g.t}`);
      updateHUD(); renderSubBar(); renderGoalsUI();
    }, i * 1400));
  }
  if (starUp) {
    const b = STAR_REWARD[starUp] || 0;
    setTimeout(() => {
      if (b) giveBoth({ b });
      SFX.bell();
      players.forEach((p) => { if (p.visible) spawnHeartBurst(p, 12); });
      showToast(`🏝️ 섬 별점이 ${'★'.repeat(starUp)}${'☆'.repeat(5 - starUp)} 로 올랐어요!${b ? ` 축하 선물 각자 ${b.toLocaleString()}벨` : ''}`);
      updateHUD(); renderGoalsUI();
    }, newly.length * 1400 + 600);
  }
  G.stars = Math.max(G.stars || 1, sc.stars);
  saveGame();
  renderGoalsUI();
}

// ---------------------------------------------------------------- 창
function openGoalsModal() { document.getElementById('goals-modal').classList.add('show'); renderGoalsUI(); SFX.ui(); }
function closeGoalsModal() { document.getElementById('goals-modal').classList.remove('show'); }
function renderGoalsUI() {
  const modal = document.getElementById('goals-modal');
  if (!modal || !modal.classList.contains('show')) return;
  const body = document.getElementById('goals-body');
  const G = goalsObj();
  const sc = islandScore();
  const ch = goalChapter();
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let h = `<div class="gl-stars"><div class="gl-star-row">${'★'.repeat(sc.stars)}<span>${'☆'.repeat(5 - sc.stars)}</span></div>
    <div class="gl-score">섬 점수 ${sc.total} / 120${sc.next !== Infinity ? ` · 다음 별까지 ${sc.next - sc.total}점` : ' · 최고 별점!'}</div>
    <div class="gl-parts">${sc.parts.map((p) => `<div class="gl-part"><span>${p.icon} ${p.k}</span><i><b style="width:${(p.v / 20) * 100}%"></b></i><em>${Math.floor(p.v)}</em></div>`).join('')}</div></div>`;
  GOAL_CHAPTERS.forEach((C) => {
    if (C.id === 0 && !G.tut) return; // 첫날 장은 새 섬에서만
    const list = GOALS.filter((g) => g.ch === C.id);
    const doneN = list.filter((g) => G.done[g.id]).length;
    const open = C.id <= ch;
    h += `<div class="gl-ch${C.id === ch ? ' now' : ''}${open ? '' : ' locked'}"><div class="gl-ch-h">${C.icon} ${C.id ? C.id + '장 · ' : ''}${esc(C.name)} <span>${doneN}/${list.length}</span></div>`;
    if (!open) { h += '<div class="gl-lock">🔒 앞 장을 다 채우면 열려요</div></div>'; return; }
    if (C.id < ch) { h += `<div class="gl-lock">✅ 모두 해냈어요</div></div>`; return; }
    list.forEach((g) => {
      const v = Math.min(g.n, g.m()), done = !!G.done[g.id];
      const rw = g.r.f ? `${FURNITURE_CATALOG[g.r.f].icon} ${FURNITURE_CATALOG[g.r.f].name}` : `💰${g.r.b.toLocaleString()}벨`;
      const prog = g.n >= 1000 ? `${Math.floor(v).toLocaleString()}/${g.n.toLocaleString()}` : `${Math.floor(v)}/${g.n}`;
      h += `<div class="gl-goal${done ? ' done' : ''}"><span class="gl-ic">${done ? '✅' : g.icon}</span><span class="gl-t">${esc(g.t)}<small>${rw}</small></span><span class="gl-p">${done ? `${G.done[g.id]}일차` : prog}<i><b style="width:${(v / g.n) * 100}%"></b></i></span></div>`;
    });
    h += '</div>';
  });
  body.innerHTML = (typeof focusGrassHtml === 'function' ? focusGrassHtml() : '') + h; // 집중 잔디 (systems/focus-log.js)
  if (typeof focusGrassBind === 'function') focusGrassBind(body);
}
function bindGoalsUI() {
  document.getElementById('btn-goals').addEventListener('click', openGoalsModal);
  document.getElementById('btn-close-goals').addEventListener('click', closeGoalsModal);
}
