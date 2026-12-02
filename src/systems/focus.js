// ============================================================================
// [집중] 포모도로 · 스톱워치 · 작업 모션 · 보상 · 미니 뷰 · 액자 · 함께 집중
//
//  - 타이머는 기기마다 실제 시각(Date.now)으로 잼 → 탭을 내려 둬도 정확함
//  - 집중을 켜면 그 자리에(벤치·소파 위면 그대로) 앉아 타이핑·필기·독서, 휴식엔 기지개·차
//    걸으면 일어나고, 2.5초 가만히 있으면 다시 앉음
//  - 집중 1회를 끝내면 보상 (벨 + 확률로 희귀 씨앗·한정 가구, 4회마다 한정 가구 확정)
//    온라인 손님 보상은 방장에게 부탁해서 받음 (주머니·벨은 방장이 관리)
//  - 함께 집중: 같은 타이머를 공유 (온라인은 위치 정보와 함께 상태를 주고받고, 바뀐 쪽(rev)이 이김)
//  - 할 일·액자 이미지는 이 기기에만 저장 (localStorage)
// ============================================================================
const FOCUS_PLANS = {
  p25: { name: '🍅 25분 · 쉬기 5분', focus: 25, rest: 5 },
  p50: { name: '🍅 50분 · 쉬기 10분', focus: 50, rest: 10 },
  p15: { name: '🍅 15분 · 쉬기 3분', focus: 15, rest: 3 },
  watch: { name: '⏱️ 스톱워치', focus: 0, rest: 0 }
};
const FOCUS_ACTS = {
  work: { name: '작업', icon: '💻', pose: 'type', tag: '작업 중' },
  study: { name: '공부', icon: '📚', pose: 'write', tag: '공부 중' },
  read: { name: '독서', icon: '📖', pose: 'read', tag: '독서 중' }
};
const FOCUS_REWARD_FURN = ['tomato_timer', 'focus_lamp', 'study_globe'];
const FOCUS_BELLS_PER_MIN = 12;
const FOCUS_FULL_MIN_PER_DAY = 180; // 하루에 이만큼은 꽉 채운 보상
const FOCUS_BELLS_TIRED = 4;         // 그 뒤 1분당
const FOCUS_REACTIONS = ['❤️', '👍', '👏', '☕', '💪'];
function newFocusTimer() { return { mode: 'off', act: 'work', plan: 'p25', endsAt: 0, startAt: 0, paused: null, party: null, rev: 0 }; }
const FOCUS = {
  t: { 1: newFocusTimer(), 2: newFocusTimer() }, // 이 기기에서 조종하는 플레이어의 타이머
  remote: null,          // 온라인: 상대 기기 플레이어 상태 { m, a, r, pz, pid, rv, pl, at }
  invite: null,          // 상대가 시작한 '함께 집중' (같이 하기 버튼)
  idle: { 1: 0, 2: 0 },
  props: { 1: null, 2: null },
  react: { n: 0, e: '' }, lastRemoteReact: 0,
  todos: [], partyWanted: true, tagEls: {}, uiT: 0
};
try { FOCUS.todos = JSON.parse(localStorage.getItem('cozy-focus-todos') || '[]') || []; } catch (e) { FOCUS.todos = []; }

function focusLocalPid() { return isOnline() ? LOCAL_PID : 1; }
function focusIsLocal(pid) { return isOnline() ? pid === LOCAL_PID : (pid === 1 || state.coop); }
function focusPartnerHere() {
  if (isOnline()) return !!(NET.peer && players[otherPid(LOCAL_PID) - 1] && players[otherPid(LOCAL_PID) - 1].visible);
  return state.coop && players[1] && players[1].visible;
}
function focusRemain(t) {
  if (t.mode === 'off' || t.mode === 'ready') return 0;
  if (t.paused !== null) return t.paused;
  return t.mode === 'watch' ? Date.now() - t.startAt : Math.max(0, t.endsAt - Date.now());
}
function fmtClock(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
  return (h ? h + ':' + String(m).padStart(2, '0') : String(m).padStart(2, '0')) + ':' + String(ss).padStart(2, '0');
}
// 플레이어별 상태 (머리 위 태그·포즈에 씀). 온라인 상대는 받은 값
function focusStatusOf(pid) {
  if (isOnline() && pid !== LOCAL_PID) {
    const r = FOCUS.remote;
    if (!r || r.m === 'off' || Date.now() - r.at > 5000) return null;
    const remain = r.pz ? r.r : r.m === 'watch' ? r.r + (Date.now() - r.at) : Math.max(0, r.r - (Date.now() - r.at));
    return { mode: r.m, act: r.a, remain, paused: !!r.pz };
  }
  const t = FOCUS.t[pid];
  if (!t || t.mode === 'off') return null;
  if (!isOnline() && pid === 2 && !state.coop) return null;
  return { mode: t.mode, act: t.act, remain: focusRemain(t), paused: t.paused !== null };
}

// ---------------------------------------------------------------- 시작 · 멈춤 · 끝
function focusStart(pid, planId, act) {
  const t = FOCUS.t[pid], P = FOCUS_PLANS[planId];
  t.plan = planId; t.act = act; t.paused = null; t.rev += 1;
  t.startAt = Date.now();
  if (planId === 'watch') { t.mode = 'watch'; t.endsAt = 0; }
  else { t.mode = 'focus'; t.endsAt = Date.now() + P.focus * 60000; }
  t.party = FOCUS.partyWanted && focusPartnerHere() ? (t.party || Math.random().toString(36).slice(2, 8)) : null;
  if (!isOnline() && t.party && state.coop) focusMirrorTo2();
  FOCUS.invite = null;
  focusSitDown(players[pid - 1]);
  SFX.bell();
  showToast(planId === 'watch' ? `⏱️ 스톱워치 시작! ${FOCUS_ACTS[act].icon} ${FOCUS_ACTS[act].name}` : `🍅 집중 ${P.focus}분 시작! ${FOCUS_ACTS[act].icon} ${FOCUS_ACTS[act].name}`);
  renderFocusUI();
}
function focusMirrorTo2() { FOCUS.t[2] = Object.assign({}, FOCUS.t[1]); }
function focusTogglePause(pid) {
  const t = FOCUS.t[pid];
  if (t.mode === 'off' || t.mode === 'ready') return;
  if (t.paused === null) t.paused = focusRemain(t);
  else if (t.mode === 'watch') { t.startAt = Date.now() - t.paused; t.paused = null; }
  else { t.endsAt = Date.now() + t.paused; t.paused = null; }
  t.rev += 1;
  if (!isOnline() && t.party && state.coop && pid === 1) focusMirrorTo2();
  renderFocusUI();
}
function focusStop(pid, quiet) {
  const t = FOCUS.t[pid];
  if (t.mode === 'watch') {
    const min = Math.floor(focusRemain(t) / 60000);
    if (min >= 5) focusReward(pid, Math.min(120, min), false);
    else if (!quiet) showToast('⏱️ 5분 넘게 집중하면 보상을 받아요');
  }
  t.mode = 'off'; t.paused = null; t.rev += 1;
  if (!isOnline() && t.party && state.coop && pid === 1) focusMirrorTo2();
  const p = players[pid - 1];
  if (p && p.sit && p.sit.cushion) actorStand(p);
  if (!quiet) showToast('⏹️ 집중을 마쳤어요. 수고했어요!');
  renderFocusUI();
}
function focusSkipRest(pid) {
  const t = FOCUS.t[pid];
  if (t.mode !== 'rest' && t.mode !== 'ready') return;
  focusStart(pid, t.plan, t.act);
}

// 매 프레임: 단계 넘기기 · 자동으로 앉기 · 포즈 · 소품 · 태그 · 화면
function tickFocus(dt, elapsed) {
  [1, 2].forEach((pid) => {
    const t = FOCUS.t[pid], p = players[pid - 1];
    if (!p) return;
    if (focusIsLocal(pid) && !(isOnline() && pid !== LOCAL_PID)) {
      if (pid === 2 && !isOnline() && !(state.coop && FOCUS.t[1].party)) { if (t.mode !== 'off') t.mode = 'off'; }
      else focusAdvance(pid, t);
      if ((t.mode === 'off' || t.mode === 'ready') && p.sit && p.sit.cushion) actorStand(p);
      // 가만히 있으면 다시 앉기
      const busy = t.mode === 'off' || t.mode === 'ready' || p.fishing || p.link || p.sit || !p.visible || (p.anim && p.anim.lock) || title.on;
      if (busy || p.wasMoving) FOCUS.idle[pid] = 0;
      else if ((FOCUS.idle[pid] += dt) > 2.5) { FOCUS.idle[pid] = 0; focusSitDown(p); }
      p.focusPose = t.mode === 'off' || t.mode === 'ready' || !p.sit || p.sit.lie ? null : t.mode === 'rest' ? 'rest' : FOCUS_ACTS[t.act].pose;
    }
    updateFocusProps(p, elapsed);
  });
  updatePoster(dt);
  FOCUS.uiT -= dt;
  if (FOCUS.uiT <= 0) { FOCUS.uiT = 0.25; renderFocusChip(); }
  updateFocusTags();
}
function focusAdvance(pid, t) {
  // 함께 집중(온라인): 상대가 더 나중에 바꿨으면 상대 타이머를 따름
  const r = FOCUS.remote;
  if (isOnline() && r && t.party && r.pid === t.party && r.rv > t.rev) focusAdopt(t, r);
  if (t.paused !== null || (t.mode !== 'focus' && t.mode !== 'rest')) return;
  if (Date.now() < t.endsAt) return;
  const P = FOCUS_PLANS[t.plan];
  if (t.mode === 'focus') {
    focusReward(pid, P.focus, true);
    t.mode = 'rest'; t.endsAt = t.endsAt + P.rest * 60000;
    if (t.endsAt < Date.now()) t.endsAt = Date.now() + 1000; // 오래 비웠다 돌아온 경우
    SFX.bell();
    if (pid === focusLocalPid()) showToast(`☕ 쉬는 시간 ${P.rest}분! 기지개를 켜고 차 한 잔 해요`);
  } else {
    t.mode = 'ready';
    SFX.bell();
    if (pid === focusLocalPid()) showToast('🔔 쉬는 시간 끝! 다음 집중을 시작해 볼까요?');
    const p = players[pid - 1];
    if (p && p.sit && p.sit.cushion) actorStand(p);
  }
  renderFocusUI();
}
function focusAdopt(t, r) {
  t.mode = r.m === 'off' ? 'off' : r.m; t.plan = r.pl || t.plan; t.rev = r.rv;
  const lag = Date.now() - r.at;
  if (r.pz) t.paused = r.r;
  else { t.paused = null; if (t.mode === 'watch') t.startAt = Date.now() - (r.r + lag); else t.endsAt = Date.now() + r.r - lag; }
  const p = players[LOCAL_PID - 1];
  if (t.mode === 'off' || t.mode === 'ready') { if (p && p.sit && p.sit.cushion) actorStand(p); }
  else if (p && !p.sit) focusSitDown(p);
  renderFocusUI();
}

// ---------------------------------------------------------------- 앉기
function focusSitDown(p) {
  if (!p || p.sit || p.fishing || p.link) return;
  if (state.insideShop || state.insideMuseum) return;
  // 바로 옆에 빈 작업 책상이 있으면 그 의자에 앉음 (systems/desk.js)
  { const dk = deskSeatTarget(p); if (dk && dist2D(p.x, p.z, dk.w.x, dk.w.z) < 1.3) { deskSit(p, dk); return; } }
  actorSit(p, p.x, p.z, p.rotY, groundHeightAt(p.x, p.z) + 0.14); // 방석 윗면
  p.sit.cushion = true; // 바닥 방석 (일어나면 사라짐)
}

// ---------------------------------------------------------------- 보상
function focusReward(pid, minutes, session) {
  if (isOnline() && isGuest()) { netRpc('focusReward', [minutes, session ? 1 : 0]); return; }
  withPid(pid, () => applyFocusReward(pid, minutes, session));
}
function applyFocusReward(pid, minutes, session) {
  minutes = Math.max(0, Math.min(120, Math.floor(minutes)));
  if (!minutes) return;
  if (!state.focusStats || typeof state.focusStats !== 'object') state.focusStats = {};
  const st = state.focusStats[pid] || (state.focusStats[pid] = { sessions: 0, minutes: 0, day: state.day, today: 0 });
  if (st.day !== state.day) { st.day = state.day; st.today = 0; st.todayMin = 0; }
  st.minutes += minutes;
  if (typeof focusLogAdd === 'function') focusLogAdd(pid, minutes); // 집중 잔디 (systems/focus-log.js)
  // 경제 균형: 하루 180분까지는 1분에 12벨, 그 뒤로는 4벨 (공부·작업은 계속 응원하되 벨이 넘치지 않게)
  const prevToday = st.todayMin || 0;
  st.todayMin = prevToday + minutes;
  const full = Math.max(0, Math.min(minutes, FOCUS_FULL_MIN_PER_DAY - prevToday));
  const dn = typeof deskItemCount === 'function' ? deskItemCount(pid) : 0; // 책상 소품 하나당 +10%
  const bells = Math.round((full * FOCUS_BELLS_PER_MIN + (minutes - full) * FOCUS_BELLS_TIRED) * (1 + dn * 0.1));
  const tgb = tgFocusBonus(pid, minutes, bells); // 같이 집중 · 커피 (systems/together.js)
  tgb.extra += cookFocusBonus(pid, bells, tgb.notes); // 간식 +10% (systems/cooking.js)
  { const em = eventFocusMult(); if (em > 1) { const ex = Math.round(bells * (em - 1)); tgb.extra += ex; tgb.notes.push(`🎉 행사 +${Math.round((em - 1) * 100)}%`); } } // 행사 (systems/events.js)
  state.bells += bells + tgb.extra;
  const got = [`💰${(bells + tgb.extra).toLocaleString()}벨${dn ? ` (책상 +${dn * 10}%)` : ''}`].concat(tgb.notes);
  if (session && typeof eventFocusDone === 'function') eventFocusDone(pid); // 불꽃놀이 날 큰 불꽃 (systems/events.js)
  if (session || minutes >= 10) islandLog(`🍅 ${pid}P ${minutes}분 집중${tgb.co ? ' (둘이 같이)' : ''}`);
  if (session) {
    st.sessions += 1; st.today += 1;
    // 4회마다 한정 가구 확정, 그 밖엔 15%
    if (st.sessions % 4 === 0 || Math.random() < 0.15) {
      const id = FOCUS_REWARD_FURN[Math.floor(Math.random() * FOCUS_REWARD_FURN.length)];
      state.inventory.furniture[id] = (state.inventory.furniture[id] || 0) + 1;
      got.push(`${FURNITURE_CATALOG[id].icon} ${FURNITURE_CATALOG[id].name}(한정)`);
    }
    // 35%: 비싼 제철 씨앗 2개
    if (Math.random() < 0.35) {
      const season = seasonOf(state.day);
      const pool = Object.values(CROPS).filter((c) => c.seasons.includes(season)).sort((a, b) => b.seedPrice - a.seedPrice).slice(0, 3);
      if (pool.length) {
        const c = pool[Math.floor(Math.random() * pool.length)];
        state.inventory.seeds[c.id] = (state.inventory.seeds[c.id] || 0) + 2;
        got.push(`${c.icon} ${c.name} 씨앗 ×2`);
      }
    }
  }
  SFX.coin(); updateHUD(); renderSubBar(); saveGame();
  const who = state.coop && !isOnline() ? `${pid}P ` : '';
  showToast(session ? `🍅 ${who}집중 ${minutes}분 완료! ${got.join(' · ')}` : `⏱️ ${who}${minutes}분 집중! ${got.join(' · ')}`);
}

// ---------------------------------------------------------------- 리액션 (집중 중엔 말 대신 이모지)
function focusReact(e) {
  const pid = focusLocalPid();
  const show = (typeof NET !== 'undefined' && NET.orig && NET.orig.setBubble) || setBubble;
  show(pid, e, 2);
  FOCUS.react = { n: FOCUS.react.n + 1, e };
  SFX.pickup();
}

// ---------------------------------------------------------------- 온라인 (위치 정보에 같이 실어 보냄)
function focusPosePayload() {
  const t = FOCUS.t[LOCAL_PID];
  return { m: t.mode, a: t.act, r: Math.round(focusRemain(t)), pz: t.paused !== null ? 1 : 0, pid: t.party || 0, rv: t.rev, pl: t.plan, fp: players[LOCAL_PID - 1] ? players[LOCAL_PID - 1].focusPose || 0 : 0, rx: FOCUS.react };
}
function focusOnPose(fs) {
  if (!fs) return;
  const prevParty = FOCUS.remote && FOCUS.remote.pid;
  FOCUS.remote = Object.assign({}, fs, { at: Date.now() });
  const other = players[otherPid(LOCAL_PID) - 1];
  if (other) other.focusPose = fs.fp || null;
  if (fs.rx && fs.rx.n && fs.rx.n !== FOCUS.lastRemoteReact) {
    if (FOCUS.lastRemoteReact) ((NET.orig && NET.orig.setBubble) || setBubble)(otherPid(LOCAL_PID), fs.rx.e, 2);
    FOCUS.lastRemoteReact = fs.rx.n;
  }
  // 상대가 '함께 집중'을 새로 시작함 → 같이 하기 초대
  const mine = FOCUS.t[LOCAL_PID];
  if (fs.pid && fs.pid !== prevParty && fs.m !== 'off' && mine.party !== fs.pid) {
    FOCUS.invite = fs.pid;
    showToast(`💞 ${otherPid(LOCAL_PID)}P가 함께 집중하자고 해요!`);
  }
  if (!fs.pid || fs.m === 'off') FOCUS.invite = null;
}
function focusJoinInvite() {
  const r = FOCUS.remote, t = FOCUS.t[LOCAL_PID];
  if (!r || !FOCUS.invite) return;
  t.party = FOCUS.invite; t.act = t.act || 'work';
  focusAdopt(t, Object.assign({}, r, { rv: r.rv }));
  FOCUS.invite = null;
  SFX.bell();
  showToast('💞 함께 집중을 시작했어요!');
}

// ---------------------------------------------------------------- 캐릭터 포즈 (actor-rig에서 부름)
function applyFocusPose(T, p, elapsed) {
  const fp = p.focusPose;
  const ph = elapsed + p.id * 1.7;
  if (fp === 'type') {
    T.armL.x = -1.1 + Math.sin(ph * 21) * 0.07; T.armR.x = -1.1 + Math.sin(ph * 23 + 1.3) * 0.07;
    T.armL.z = 0.12; T.armR.z = -0.12; T.head.x = 0.2; T.head.z = Math.sin(ph * 0.4) * 0.04; // 손을 키보드 쪽으로 모음
  } else if (fp === 'write') {
    const scribble = Math.sin(ph * 0.7) > -0.4 ? 1 : 0; // 가끔 펜을 멈춤
    T.armR.x = -0.95 + Math.sin(ph * 9) * 0.05 * scribble; T.armR.z = 0.12 + Math.sin(ph * 13) * 0.06 * scribble;
    T.armL.x = -0.75; T.armL.z = -0.3; T.head.x = 0.3; T.head.z = Math.sin(ph * 0.5) * 0.06;
  } else if (fp === 'read') {
    const flip = (ph % 7) < 0.5;
    T.armL.x = -1.45; T.armR.x = flip ? -1.7 : -1.45; T.armL.z = 0.28; T.armR.z = flip ? -0.5 : -0.28; T.head.x = 0.22; T.head.y = flip ? 0.1 : 0; // 책을 두 손으로 모아 듦
  } else if (fp === 'rest') {
    const c = ph % 11;
    if (c < 3.5) { // 기지개
      const k = Math.sin(Math.min(1, c / 0.6) * Math.PI / 2);
      T.armL.x = T.armR.x = -2.2 * k; T.armL.z = -1.0 * k; T.armR.z = 1.0 * k; // 두 팔을 V자로 쭉 (머리에 안 가리게)
      T.head.x = -0.22 * k; T.head.z = Math.sin(c * 2) * 0.08;
    } else { // 차 마시기 (3초마다 한 모금)
      const sip = (c % 3) < 0.9;
      T.armR.x = sip ? -2.05 : -1.25; T.armR.z = sip ? -0.4 : -0.12; // 컵을 입 쪽(안쪽)으로
      T.armL.x = -0.5; T.armL.z = -0.15; T.head.x = sip ? -0.12 : 0.05;
    }
  }
  // 작업 책상: 책상이 무릎보다 높아서 팔을 조금 더 들어 책상 위에 올림 (systems/desk.js)
  if (p.sit && p.sit.desk && (fp === 'type' || fp === 'write')) { T.armL.x -= 0.4; T.armR.x -= 0.4; }
}

// ---------------------------------------------------------------- 소품 (방석·좌식 책상·노트북·공책·책·머그)
let _focusScreenMat = null;
function focusScreenMat() {
  if (!_focusScreenMat) _focusScreenMat = applyCurveShader(new THREE.MeshBasicMaterial({ color: 0x9fd8ff }));
  if (POSTER.has && _focusScreenMat.map !== POSTER.tex) { _focusScreenMat.map = POSTER.tex; _focusScreenMat.color.setHex(0xffffff); _focusScreenMat.needsUpdate = true; }
  if (!POSTER.has && _focusScreenMat.map) { _focusScreenMat.map = null; _focusScreenMat.color.setHex(0x9fd8ff); _focusScreenMat.needsUpdate = true; }
  return _focusScreenMat;
}
function buildFocusProps() {
  const g = new THREE.Group();
  const wood = makeMat(0xb98a5a), dark = makeMat(0x7a5232);
  // 방석 + 좌식 책상 (바닥에 앉았을 때만)
  const floor = new THREE.Group();
  const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.45, 0.14, 14), makeMat(0xe7a1a8));
  cushion.position.y = 0.07;
  const table = new THREE.Group();
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 0.55), wood); top.position.y = 0.42;
  table.add(top);
  [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]].forEach(([x, z]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.4, 0.06), dark); leg.position.set(x, 0.2, z); table.add(leg);
  });
  table.position.z = 0.62;
  floor.add(cushion, table);
  // 노트북
  const laptop = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.34), makeMat(0xd5d9de));
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.33, 0.025), makeMat(0xc7ccd2));
  lid.position.set(0, 0.17, 0.17); lid.rotation.x = -0.25;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.44, 0.27), focusScreenMat());
  screen.position.set(0, 0.17, 0.155); screen.rotation.x = -0.25; screen.rotation.y = Math.PI;
  laptop.add(base, lid, screen);
  // 공책 + 연필
  const notebook = new THREE.Group();
  const paper = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.02, 0.3), makeMat(0xfffbef));
  const pencil = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22, 5), makeMat(0xf5c542));
  pencil.rotation.z = Math.PI / 2; pencil.rotation.y = 0.6; pencil.position.set(0.12, 0.025, 0.03);
  notebook.add(paper, pencil);
  // 손에 든 책
  const book = new THREE.Group();
  const cover = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.26), makeMat(0x4f7d96));
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.035, 0.24), makeMat(0xfffbef)); pages.position.y = 0.02;
  book.add(cover, pages);
  // 머그
  const mug = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.13, 10), makeMat(0xfff1dc));
  const tea = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.01, 10), makeMat(0x9c5b2e)); tea.position.y = 0.06;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 4, 8), makeMat(0xfff1dc)); handle.position.x = 0.08; handle.rotation.y = Math.PI / 2;
  mug.add(cup, tea, handle);
  g.add(floor, laptop, notebook, book, mug);
  return { g, floor, laptop, notebook, book, mug, screen };
}
function updateFocusProps(p, elapsed) {
  const pose = p.focusPose;
  let P = FOCUS.props[p.id];
  if (!pose || !p.sit || !p.visible) { if (P) P.g.visible = false; return; }
  if (!P) { P = FOCUS.props[p.id] = buildFocusProps(); scene.add(P.g); }
  P.g.visible = true;
  P.screen.material = focusScreenMat();
  const onFloor = !!p.sit.cushion;
  const cs = charScale(); // 실내에선 캐릭터와 함께 소품도 작게
  const gy = onFloor ? groundHeightAt(p.x, p.z) : p.sit.y - SIT_HIP_HEIGHT * cs;
  P.g.position.set(p.x, gy, p.z);
  P.g.scale.setScalar(cs);
  P.g.rotation.y = p.rotY;
  P.floor.visible = onFloor;
  const atDesk = !onFloor && !!p.sit.desk; // 작업 책상: 책상 위에 (systems/desk.js)
  const deskY = onFloor ? 0.45 : atDesk ? (p.sit.y - DESK_SEAT_Y + DESK_TOP + 0.005 - gy) / cs : SIT_HIP_HEIGHT + 0.22; // 바닥이면 좌식 책상 위, 의자면 무릎 위
  const deskZ = onFloor ? 0.6 : atDesk ? 0.45 : 0.36;
  P.laptop.visible = pose === 'type';
  P.laptop.position.set(0, deskY, deskZ);
  P.notebook.visible = pose === 'write';
  P.notebook.position.set(0, deskY + 0.01, deskZ - 0.04);
  const chest = onFloor ? 0.74 : SIT_HIP_HEIGHT + 0.6; // 캐릭터 발밑 기준 손 높이
  P.book.visible = pose === 'read';
  P.book.position.set(0, chest + 0.05, 0.42); P.book.rotation.x = -1.0;
  const c = (elapsed + p.id * 1.7) % 11, sip = c >= 3.5 && (c % 3) < 0.9;
  P.mug.visible = pose === 'rest' && c >= 3.5;
  P.mug.position.set(-0.2, sip ? chest + 0.35 : chest - 0.02, sip ? 0.2 : 0.32);
}

// ---------------------------------------------------------------- 액자 · 노트북 화면 이미지 (GIF 움직임 지원)
const POSTER = { has: false, canvas: null, ctx: null, tex: null, img: null, frames: null, fi: 0, ft: 0, gifImg: null, gifT: 0, group: null };
function posterInit() {
  if (POSTER.canvas) return;
  POSTER.canvas = document.createElement('canvas');
  POSTER.canvas.width = 512; POSTER.canvas.height = 384;
  POSTER.ctx = POSTER.canvas.getContext('2d');
  POSTER.tex = new THREE.CanvasTexture(POSTER.canvas);
}
function posterDraw(src) {
  const c = POSTER.ctx, W = 512, H = 384;
  const sw = src.width || src.naturalWidth || src.displayWidth, sh = src.height || src.naturalHeight || src.displayHeight;
  if (!sw || !sh) return;
  const k = Math.max(W / sw, H / sh), dw = sw * k, dh = sh * k; // 꽉 채우기
  c.fillStyle = '#20242a'; c.fillRect(0, 0, W, H);
  c.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
  POSTER.tex.needsUpdate = true;
}
function dataUrlBytes(url) {
  const b64 = url.slice(url.indexOf(',') + 1), bin = atob(b64), out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
async function setPoster(url, save) {
  posterInit();
  posterClearAnim();
  if (!url) {
    POSTER.has = false;
    try { localStorage.removeItem('cozy-focus-poster'); } catch (e) {}
    posterRefreshFrame();
    return;
  }
  const img = new Image();
  img.src = url;
  try { await img.decode(); } catch (e) { showToast('이미지를 열 수 없어요'); return; }
  POSTER.img = img; POSTER.has = true;
  posterDraw(img);
  if (/^data:image\/gif/i.test(url)) {
    // GIF: 프레임을 풀 수 있으면 직접 돌리고, 아니면 숨긴 <img>를 매번 그려서 움직임을 냄
    if ('ImageDecoder' in window) {
      try {
        const dec = new ImageDecoder({ data: dataUrlBytes(url), type: 'image/gif' });
        await dec.tracks.ready;
        const n = Math.min(150, dec.tracks.selectedTrack.frameCount);
        const frames = [];
        for (let i = 0; i < n; i++) {
          const r = await dec.decode({ frameIndex: i });
          frames.push({ bmp: await createImageBitmap(r.image), dur: Math.max(0.02, (r.image.duration || 100000) / 1e6) });
          r.image.close();
        }
        dec.close();
        if (frames.length > 1) { POSTER.frames = frames; POSTER.fi = 0; POSTER.ft = 0; }
      } catch (e) { POSTER.frames = null; }
    }
    if (!POSTER.frames) {
      const gi = new Image();
      gi.src = url;
      gi.style.cssText = 'position:fixed;left:-4px;top:-4px;width:2px;height:2px;opacity:0.01;pointer-events:none;';
      document.body.appendChild(gi);
      POSTER.gifImg = gi;
    }
  }
  if (save) {
    try {
      if (url.length > 3500000) throw new Error('big');
      localStorage.setItem('cozy-focus-poster', url);
    } catch (e) { showToast('🖼️ 이미지가 커서 이번 접속에서만 보여요 (3MB 이하면 저장돼요)'); }
  }
  posterRefreshFrame();
}
function posterClearAnim() {
  if (POSTER.frames) POSTER.frames.forEach((f) => f.bmp.close && f.bmp.close());
  POSTER.frames = null;
  if (POSTER.gifImg) { POSTER.gifImg.remove(); POSTER.gifImg = null; }
}
function updatePoster(dt) {
  if (!POSTER.has) return;
  const seen = (POSTER.group && POSTER.group.visible && state.insideHouse) || Object.values(FOCUS.props).some((P) => P && P.g.visible && P.laptop.visible);
  if (!seen) return;
  if (POSTER.frames) {
    POSTER.ft += dt;
    const f = POSTER.frames[POSTER.fi];
    if (POSTER.ft >= f.dur) { POSTER.ft = 0; POSTER.fi = (POSTER.fi + 1) % POSTER.frames.length; posterDraw(POSTER.frames[POSTER.fi].bmp); }
  } else if (POSTER.gifImg) {
    POSTER.gifT -= dt;
    if (POSTER.gifT <= 0) { POSTER.gifT = 0.08; posterDraw(POSTER.gifImg); }
  }
}
// 집 안 뒷벽 액자 (buildInteriorRoom에서 부름)
function addFocusPoster(group, half) {
  posterInit();
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.78, 1.38, 0.08), makeMat(0x8d5b32));
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshBasicMaterial({ map: POSTER.tex }));
  pic.position.z = 0.045;
  g.add(frame, pic);
  g.position.set(-1.6, 2.6, -half + 0.22);
  group.add(g);
  POSTER.group = g;
  posterRefreshFrame();
}
function posterRefreshFrame() { if (POSTER.group) POSTER.group.visible = POSTER.has; }
function loadSavedPoster() {
  let url = null;
  try { url = localStorage.getItem('cozy-focus-poster'); } catch (e) {}
  if (url) setPoster(url, false);
}
function pickPosterFile(file) {
  if (!file || !/^image\//.test(file.type)) { showToast('그림 파일(이미지·GIF)을 골라 주세요'); return; }
  const fr = new FileReader();
  fr.onload = () => { setPoster(String(fr.result), true).then(() => { showToast('🖼️ 집 액자와 노트북 화면에 걸었어요!'); renderFocusUI(); }); };
  fr.readAsDataURL(file);
}

// ---------------------------------------------------------------- 할 일
function saveTodos() { try { localStorage.setItem('cozy-focus-todos', JSON.stringify(FOCUS.todos.slice(0, 40))); } catch (e) {} }
function addTodo(text) {
  text = String(text || '').trim().slice(0, 60);
  if (!text) return;
  FOCUS.todos.push({ id: Date.now().toString(36) + Math.floor(Math.random() * 1e3), text, done: false });
  saveTodos(); renderFocusUI();
}
function toggleTodo(id) { const t = FOCUS.todos.find((x) => x.id === id); if (t) { t.done = !t.done; if (t.done) SFX.pickup(); saveTodos(); renderFocusUI(); } }
function deleteTodo(id) { FOCUS.todos = FOCUS.todos.filter((x) => x.id !== id); saveTodos(); renderFocusUI(); }
function todoListEl(limit, withDelete) {
  const ul = document.createElement('ul');
  ul.className = 'focus-todos';
  const list = limit ? FOCUS.todos.filter((t) => !t.done).slice(0, limit) : FOCUS.todos;
  if (!list.length) {
    const li = document.createElement('li'); li.className = 'empty';
    li.textContent = limit ? '남은 할 일이 없어요 ✨' : '할 일이 없어요';
    ul.appendChild(li);
  }
  list.forEach((t) => {
    const li = document.createElement('li');
    if (t.done) li.className = 'done';
    const cb = document.createElement('button'); cb.type = 'button'; cb.className = 'todo-check'; cb.textContent = t.done ? '☑' : '☐';
    cb.addEventListener('click', () => toggleTodo(t.id));
    const sp = document.createElement('span'); sp.textContent = t.text;
    li.append(cb, sp);
    if (withDelete) { const x = document.createElement('button'); x.type = 'button'; x.className = 'todo-del'; x.textContent = '✕'; x.addEventListener('click', () => deleteTodo(t.id)); li.appendChild(x); }
    ul.appendChild(li);
  });
  return ul;
}

// ---------------------------------------------------------------- 화면: 집중 창 · 상단 칩 · 미니 뷰 · 머리 위 태그
let focusUISel = { plan: 'p25', act: 'work' };
function openFocusModal() {
  const t = FOCUS.t[focusLocalPid()];
  if (t.mode !== 'off') focusUISel = { plan: t.plan, act: t.act };
  document.getElementById('focus-modal').classList.add('show');
  renderFocusUI();
  SFX.ui();
}
function closeFocusModal() { document.getElementById('focus-modal').classList.remove('show'); }
function focusBtn(label, cls, fn) {
  const b = document.createElement('button'); b.type = 'button'; b.className = 'focus-btn' + (cls ? ' ' + cls : ''); b.textContent = label;
  b.addEventListener('click', fn);
  return b;
}
function renderFocusUI() {
  renderFocusChip();
  renderFocusMini();
  const body = document.getElementById('focus-body');
  if (!body || !document.getElementById('focus-modal').classList.contains('show')) return;
  const pid = focusLocalPid(), t = FOCUS.t[pid];
  body.innerHTML = '';
  const sec = (title) => { const d = document.createElement('div'); d.className = 'focus-sec'; const h = document.createElement('div'); h.className = 'focus-h'; h.textContent = title; d.appendChild(h); body.appendChild(d); return d; };
  // 지금 상태
  const now = sec('지금');
  const big = document.createElement('div'); big.className = 'focus-big';
  big.textContent = t.mode === 'off' ? '쉬는 중이에요' : t.mode === 'ready' ? '🔔 다음 집중을 시작할 수 있어요' : `${t.mode === 'rest' ? '☕ 휴식' : FOCUS_ACTS[t.act].icon + ' ' + FOCUS_ACTS[t.act].tag} ${fmtClock(focusRemain(t))}${t.paused !== null ? ' ⏸' : ''}`;
  now.appendChild(big);
  const row = document.createElement('div'); row.className = 'focus-row';
  if (t.mode === 'off' || t.mode === 'ready') row.appendChild(focusBtn(t.mode === 'ready' ? '▶ 다음 집중' : '▶ 시작', 'primary', () => { focusStart(pid, focusUISel.plan, focusUISel.act); }));
  else {
    row.appendChild(focusBtn(t.paused !== null ? '▶ 계속' : '⏸ 잠깐 멈춤', '', () => focusTogglePause(pid)));
    if (t.mode === 'rest') row.appendChild(focusBtn('⏭ 휴식 건너뛰기', '', () => focusSkipRest(pid)));
    row.appendChild(focusBtn(t.mode === 'watch' ? '⏹ 끝내고 보상 받기' : '⏹ 그만하기', 'warn', () => focusStop(pid)));
  }
  if (FOCUS.invite && isOnline()) row.appendChild(focusBtn(`💞 ${otherPid(LOCAL_PID)}P와 함께 하기`, 'primary', () => { focusJoinInvite(); renderFocusUI(); }));
  now.appendChild(row);
  // 무엇을 · 어떻게 (멈춰 있을 때만 바꿈)
  if (t.mode === 'off' || t.mode === 'ready') {
    const what = sec('무엇을 할까요');
    const r1 = document.createElement('div'); r1.className = 'focus-row';
    Object.entries(FOCUS_ACTS).forEach(([id, A]) => r1.appendChild(focusBtn(`${A.icon} ${A.name}`, focusUISel.act === id ? 'on' : '', () => { focusUISel.act = id; renderFocusUI(); })));
    what.appendChild(r1);
    const how = sec('타이머');
    const r2 = document.createElement('div'); r2.className = 'focus-row';
    Object.entries(FOCUS_PLANS).forEach(([id, P]) => r2.appendChild(focusBtn(P.name, focusUISel.plan === id ? 'on' : '', () => { focusUISel.plan = id; renderFocusUI(); })));
    how.appendChild(r2);
    if (focusPartnerHere()) {
      const lab = document.createElement('label'); lab.className = 'focus-check';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = FOCUS.partyWanted;
      cb.addEventListener('change', () => { FOCUS.partyWanted = cb.checked; });
      lab.append(cb, document.createTextNode(` 💞 ${otherPid(pid)}P와 같은 타이머로 함께 집중`));
      how.appendChild(lab);
    }
    const hint = document.createElement('div'); hint.className = 'focus-hint';
    hint.textContent = `1분에 ${FOCUS_BELLS_PER_MIN}벨 · 끝내면 깜짝 선물`;
    how.appendChild(hint);
  }
  // 할 일
  if (typeof stodoSection === 'function') stodoSection(sec); // 둘이 같이 할 일 (systems/shared-sync.js)
  const todo = sec('할 일');
  const form = document.createElement('form'); form.className = 'focus-row';
  const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 60; inp.placeholder = '예: 보고서 1장 쓰기'; inp.className = 'focus-input';
  form.append(inp, focusBtn('추가', '', () => {}));
  form.addEventListener('submit', (e) => { e.preventDefault(); addTodo(inp.value); });
  form.lastChild.type = 'submit';
  todo.append(form, todoListEl(0, true));
  // 액자 · 미니 뷰
  const deco = sec('내 작업실');
  const r3 = document.createElement('div'); r3.className = 'focus-row';
  const file = document.createElement('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
  file.addEventListener('change', () => pickPosterFile(file.files && file.files[0]));
  r3.append(file, focusBtn(POSTER.has ? '🖼️ 액자 그림 바꾸기' : '🖼️ 액자·노트북에 그림 걸기', '', () => file.click()));
  if (POSTER.has) r3.appendChild(focusBtn('그림 내리기', '', () => { setPoster(null); renderFocusUI(); }));
  r3.appendChild(focusBtn('🪟 미니 뷰로 보기', 'primary', () => { closeFocusModal(); setMiniView(true); }));
  deco.appendChild(r3);
  const hint2 = document.createElement('div'); hint2.className = 'focus-hint';
  void hint2; // 설명은 뺌 (버튼만으로 충분)
  // 기록
  const st = (state.focusStats || {})[pid];
  if (st) {
    const rec = sec('기록');
    const d = document.createElement('div'); d.className = 'focus-hint';
    d.textContent = `오늘 ${st.day === state.day ? st.today : 0}번 · 총 ${st.minutes.toLocaleString()}분`;
    rec.appendChild(d);
  }
}
function renderFocusChip() {
  const chip = document.getElementById('focus-chip');
  if (!chip) return;
  const pid = focusLocalPid(), t = FOCUS.t[pid];
  if (t.mode === 'off' && !FOCUS.invite) { chip.style.display = 'none'; renderFocusMiniClock(); return; }
  chip.style.display = '';
  chip.textContent = FOCUS.invite && t.mode === 'off' ? `💞 ${otherPid(LOCAL_PID)}P와 함께 집중하기` : t.mode === 'ready' ? '🔔 다음 집중 시작하기' :
    `${t.mode === 'rest' ? '☕ 휴식' : '🍅 ' + FOCUS_ACTS[t.act].tag} ${fmtClock(focusRemain(t))}${t.paused !== null ? ' ⏸' : ''}${t.party ? ' 💞' : ''}`;
  chip.classList.toggle('rest', t.mode === 'rest');
  renderFocusMiniClock();
}
// 미니 뷰: HUD를 숨기고 캐릭터 · 타이머 · 할 일만
function setMiniView(on) {
  state.miniView = !!on;
  document.body.classList.toggle('mini-view', state.miniView);
  renderFocusMini();
  SFX.ui();
}
function renderFocusMini() {
  const box = document.getElementById('focus-mini');
  if (!box) return;
  box.style.display = state.miniView ? '' : 'none';
  if (!state.miniView) return;
  const list = document.getElementById('fm-todos');
  list.innerHTML = '';
  list.appendChild(todoListEl(3, false));
  const reacts = document.getElementById('fm-reacts');
  reacts.style.display = focusPartnerHere() ? '' : 'none';
  renderFocusMiniClock();
}
function renderFocusMiniClock() {
  if (!state.miniView) return;
  const pid = focusLocalPid(), t = FOCUS.t[pid];
  const clock = document.getElementById('fm-clock'), label = document.getElementById('fm-label'), pause = document.getElementById('fm-pause');
  if (!clock) return;
  clock.textContent = t.mode === 'off' || t.mode === 'ready' ? '--:--' : fmtClock(focusRemain(t));
  label.textContent = t.mode === 'off' ? '타이머를 시작해 보세요' : t.mode === 'ready' ? '🔔 다음 집중 준비' : t.mode === 'rest' ? '☕ 쉬는 시간' : `${FOCUS_ACTS[t.act].icon} ${FOCUS_ACTS[t.act].tag}${t.paused !== null ? ' · 멈춤' : ''}`;
  pause.textContent = t.mode === 'off' || t.mode === 'ready' ? '▶' : t.paused !== null ? '▶' : '⏸';
}
function focusMiniPlayPause() {
  const pid = focusLocalPid(), t = FOCUS.t[pid];
  if (t.mode === 'off' || t.mode === 'ready') focusStart(pid, t.mode === 'ready' ? t.plan : focusUISel.plan, t.mode === 'ready' ? t.act : focusUISel.act);
  else focusTogglePause(pid);
}
// 머리 위 '작업 중 12:34' 태그 (둘 다 보임)
function updateFocusTags() {
  [1, 2].forEach((pid) => {
    let el = FOCUS.tagEls[pid];
    if (!el) { el = FOCUS.tagEls[pid] = document.createElement('div'); el.className = 'focus-tag'; document.body.appendChild(el); }
    const p = players[pid - 1], s = focusStatusOf(pid);
    if (!p || !p.visible || !s || !p.group.visible || title.on || s.mode === 'ready') { el.style.display = 'none'; return; }
    const [sx, sy, vis] = headScreenPos(p, p.sit ? 1.75 : 2.15);
    if (!vis) { el.style.display = 'none'; return; }
    const txt = s.mode === 'rest' ? `☕ 휴식 중 ${fmtClock(s.remain)}` : `${FOCUS_ACTS[s.act] ? FOCUS_ACTS[s.act].icon + ' ' + FOCUS_ACTS[s.act].tag : '⏱️ 집중 중'} ${fmtClock(s.remain)}${s.paused ? ' ⏸' : ''}`;
    if (el.textContent !== txt) el.textContent = txt;
    el.classList.toggle('rest', s.mode === 'rest');
    el.style.display = 'block';
    el.style.transform = `translate(${sx}px, ${sy - 4}px) translate(-50%, -100%)`;
  });
}
// 미니 뷰 카메라: 캐릭터를 가까이 (main-loop에서 부름)
function miniViewCamera(dt) {
  if (!state.miniView || title.on) return;
  const p = players[focusLocalPid() - 1];
  if (!p) return;
  const gy = p.sit ? p.sit.y - sitHip() : groundHeightAt(p.x, p.z);
  camera.position.lerp(_camGoal.set(p.x + 1.2, gy + 3.4, p.z + 5.0), Math.min(1, dt * 4));
  camera.lookAt(p.x, gy + 0.9, p.z);
}
function bindFocusUI() {
  document.getElementById('btn-focus').addEventListener('click', openFocusModal);
  document.getElementById('btn-close-focus').addEventListener('click', closeFocusModal);
  document.getElementById('focus-chip').addEventListener('click', () => {
    if (FOCUS.invite && FOCUS.t[focusLocalPid()].mode === 'off') { focusJoinInvite(); return; }
    openFocusModal();
  });
  document.getElementById('fm-exit').addEventListener('click', () => setMiniView(false));
  document.getElementById('fm-pause').addEventListener('click', focusMiniPlayPause);
  document.getElementById('fm-open').addEventListener('click', openFocusModal);
  const rx = document.getElementById('fm-reacts');
  FOCUS_REACTIONS.forEach((e) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = e; b.addEventListener('click', () => focusReact(e)); rx.appendChild(b); });
  loadSavedPoster();
}
