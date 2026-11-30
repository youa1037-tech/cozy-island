// ============================================================================
// [2인] 호감도 · 리액션 · 스킨십 · 선물 · 반지
//  1P: 이동 WASD · 실행/수락 E · 소셜 F · 주머니 B
//  2P: 이동 방향키 · 실행/수락 Enter · 소셜 / · 주머니 .
//  스킨십은 '요청 → 상대가 수락'해야 이뤄진다. 호감도 단계가 오르면 할 수 있는 게 늘어난다.
// ============================================================================
const BOND_LEVELS = [
  { lv: 0, name: '아는 사이', min: 0 },
  { lv: 1, name: '친구', min: 60 },
  { lv: 2, name: '단짝', min: 160 },
  { lv: 3, name: '소중한 사람', min: 320 },
  { lv: 4, name: '특별한 사이', min: 520 },
  { lv: 5, name: '커플', min: Infinity }
];
const BOND_UNLOCK_TEXT = {
  1: '이제 하이파이브를 할 수 있어요!',
  2: '이제 손을 잡고 걸을 수 있어요!',
  3: '이제 포옹하고 업어 줄 수 있어요!',
  4: '상점에서 💍 약속의 반지를 살 수 있어요!'
};
const SOCIAL_ACTIONS = [
  { id: 'wave', icon: '👋', name: '손 흔들기', lv: 0, kind: 'emote' },
  { id: 'smile', icon: '😊', name: '웃기', lv: 0, kind: 'emote' },
  { id: 'heart', icon: '💗', name: '하트 보내기', lv: 0, kind: 'emote' },
  { id: 'gift', icon: '🎁', name: '선물하기', lv: 0, kind: 'gift' },
  { id: 'highfive', icon: '✋', name: '하이파이브', lv: 1, kind: 'req' },
  { id: 'hand', icon: '🤝', name: '손잡기', lv: 2, kind: 'req' },
  { id: 'hug', icon: '🤗', name: '포옹', lv: 3, kind: 'req' },
  { id: 'carry', icon: '🧸', name: '업어 주기', lv: 3, kind: 'req' },
  { id: 'ring', icon: '💍', name: '반지 주기', lv: 4, kind: 'req' },
  { id: 'pose', icon: '💑', name: '커플 포즈', lv: 5, kind: 'req' }
];
const RING_ITEM = { id: 'ring', name: '약속의 반지', icon: '💍', price: 1500 };
const RING_PRICE = 3000;
const PKEYS = {
  1: { act: 'E', social: 'F', pocket: 'B' },
  2: { act: 'Enter', social: '/', pocket: '.' }
};

state.bond = { points: 0, couple: false, day: 0, caps: {} };
const social = {
  menu: { 1: null, 2: null },          // { idx }
  req: null,                            // { from, to, type, t }
  gifts: { 1: null, 2: null },          // 받은 선물 (열기 전)
  bubbles: { 1: null, 2: null },        // { text, t }
  lastEmote: { 1: null, 2: null },      // { id, at }
  nearT: 0, linkT: 0, trailT: 0
};

function bondLevel() {
  if (state.bond.couple) return 5;
  let lv = 0;
  for (let i = 0; i < 5; i++) if (state.bond.points >= BOND_LEVELS[i].min) lv = i;
  return lv;
}
function otherPid(pid) { return pid === 1 ? 2 : 1; }
function pl(pid) { return players[pid - 1]; }
function bothActive() { return state.coop && players[0] && players[1] && players[0].visible && players[1].visible; }
function pairDist() { return dist2D(players[0].x, players[0].z, players[1].x, players[1].z); }

// 호감도 올리기 (출처별 하루 상한)
function addBond(src, amount, dailyCap) {
  if (!bothActive()) return 0;
  if (state.bond.day !== state.day) { state.bond.day = state.day; state.bond.caps = {}; }
  const used = state.bond.caps[src] || 0;
  const add = Math.max(0, Math.min(amount, dailyCap - used));
  if (add <= 0) return 0;
  const before = bondLevel();
  state.bond.caps[src] = used + add;
  state.bond.points += add;
  const after = bondLevel();
  updateBondHUD(true);
  if (after > before) {
    const L = BOND_LEVELS[after];
    SFX.harvest();
    players.forEach((p) => spawnHeartBurst(p, 10));
    showToast(`💞 호감도 Lv${after} '${L.name}'! ${BOND_UNLOCK_TEXT[after] || ''}`);
    if (isHost()) netFx({ k: 'toast', msg: `💞 호감도 Lv${after} '${L.name}'! ${BOND_UNLOCK_TEXT[after] || ''}` });
  }
  saveGameSoon();
  return add;
}
let _saveSoonT = null;
function saveGameSoon() { clearTimeout(_saveSoonT); _saveSoonT = setTimeout(saveGame, 800); }

// 함께 무언가를 했을 때 (나무 흔들기·바위·잡초·낚시·수확 등)
function bondTogether(p) {
  if (!bothActive()) return;
  if (pairDist() < 7) addBond('together', 1, 15);
}

function updateBondTimers(dt) {
  if (!bothActive() || isGuest()) return;
  const d = pairDist();
  if (d < 5) {
    social.nearT += dt;
    if (social.nearT >= 15) { social.nearT = 0; addBond('near', 1, 20); }
  }
  const a = players[0], b = players[1];
  if (a.link && a.link.type === 'hand' && a.wasMoving) {
    social.linkT += dt;
    if (social.linkT >= 8) { social.linkT = 0; addBond('handWalk', 1, 25); }
  }
  if (a.link && a.link.type === 'carry' && (a.wasMoving || b.wasMoving)) {
    social.linkT += dt;
    if (social.linkT >= 8) { social.linkT = 0; addBond('carryWalk', 1, 15); }
  }
  // 커플이 손잡고 걸으면 하트가 콩콩
  if (state.bond.couple && a.link && a.link.type === 'hand' && a.wasMoving) {
    social.trailT += dt;
    if (social.trailT > 0.45) {
      social.trailT = 0;
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      spawnBurst(mx, groundHeightAt(mx, mz) + 1.4, mz, 0xff8fb8, 2);
    }
  }
}

function updateBondHUD(flash) {
  const el = document.getElementById('bond-hud');
  if (!el) return;
  el.classList.toggle('show', !!state.coop);
  const lv = bondLevel();
  const L = BOND_LEVELS[lv];
  document.getElementById('bond-name').textContent = lv === 5 ? '커플 💍' : `Lv${lv} ${L.name}`;
  let pct = 100, txt = state.bond.points + '';
  if (lv < 4) {
    const lo = L.min, hi = BOND_LEVELS[lv + 1].min;
    pct = Math.round(((state.bond.points - lo) / (hi - lo)) * 100);
    txt = `${state.bond.points}/${hi}`;
  } else if (lv === 4) { txt = '반지를 건네 보세요'; }
  else { txt = '♥ ' + state.bond.points; }
  document.getElementById('bond-fill').style.width = pct + '%';
  document.getElementById('bond-num').textContent = txt;
  if (flash) { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); }
}

// ---------------------------------------------------------------- 이동 (연결 포함)
function readInput(p) {
  let dx = 0, dz = 0;
  if (isOnline()) {
    if (p.id !== LOCAL_PID) return [0, 0];
    if (keys['w'] || keys['arrowup'] || touchDir.up) dz -= 1;
    if (keys['s'] || keys['arrowdown'] || touchDir.down) dz += 1;
    if (keys['a'] || keys['arrowleft'] || touchDir.left) dx -= 1;
    if (keys['d'] || keys['arrowright'] || touchDir.right) dx += 1;
    return [dx, dz];
  }
  if (p.id === 1) {
    if (keys['w'] || (!state.coop && keys['arrowup']) || touchDir.up) dz -= 1;
    if (keys['s'] || (!state.coop && keys['arrowdown']) || touchDir.down) dz += 1;
    if (keys['a'] || (!state.coop && keys['arrowleft']) || touchDir.left) dx -= 1;
    if (keys['d'] || (!state.coop && keys['arrowright']) || touchDir.right) dx += 1;
  } else if (state.coop) {
    if (keys['arrowup']) dz -= 1;
    if (keys['arrowdown']) dz += 1;
    if (keys['arrowleft']) dx -= 1;
    if (keys['arrowright']) dx += 1;
  }
  return [dx, dz];
}
function turnToward(p, targetRot, k) {
  let diff = targetRot - p.rotY;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  p.rotY += diff * Math.min(1, k);
}
function canControl(p, modalOpen) {
  return !modalOpen && !p.fishing && !social.menu[p.id] && !(p.anim && p.anim.lock);
}

function updatePlayersMovement(dt, elapsed, modalOpen) {
  const a = players[0], b = players[1];
  const inputs = {};
  players.forEach((p) => { inputs[p.id] = p.visible && canControl(p, modalOpen) ? readInput(p) : [0, 0]; p.wasMoving = false; });
  if (isOnline()) {
    NET.localInput = inputs[LOCAL_PID];
    // 연결된(손잡기·업기) 상태에선 방장이 두 사람을 함께 움직이고, 손님 입력은 네트워크로 받음
    if (isHost()) inputs[2] = canControl(players[1], false) ? NET.remoteInput : [0, 0];
  }

  if (isGuest() && a && a.link) {
    players.forEach((p) => netFollow(p, dt));
  } else if (a && b && a.link && a.link.type === 'hand') {
    // 손잡기: 두 사람 입력을 더해 함께 이동, 나란히 선 채로 같은 방향을 봄
    let dx = inputs[1][0] + inputs[2][0], dz = inputs[1][1] + inputs[2][1];
    const len = Math.hypot(dx, dz);
    let cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
    if (len > 0.01) {
      dx /= len; dz /= len;
      const sp = Math.min(a.speed, b.speed) * 0.88 * dt;
      turnToward(a, Math.atan2(dx, dz), dt * 10); b.rotY = a.rotY;
      const ncx = cx + dx * sp, ncz = cz + dz * sp;
      const ok = (x, z) => !isBlocked(x, z, 0.45);
      const place = (ccx, ccz) => {
        const px = Math.cos(a.rotY), pz = -Math.sin(a.rotY); // 바라보는 방향의 오른쪽
        const ax = ccx - px * a.link.side * 0.48, az = ccz - pz * a.link.side * 0.48;
        const bx = ccx + px * a.link.side * 0.48, bz = ccz + pz * a.link.side * 0.48;
        if (ok(ax, az) && ok(bx, bz)) { a.x = ax; a.z = az; b.x = bx; b.z = bz; return true; }
        return false;
      };
      if (!place(ncx, ncz) && !place(ncx, cz)) place(cx, ncz);
      a.wasMoving = b.wasMoving = true;
    }
  } else if (a && b && a.link && a.link.type === 'carry') {
    const carrier = a.link.role === 'carrier' ? a : b, carried = carrier === a ? b : a;
    const [dx0, dz0] = inputs[carrier.id];
    if (dx0 || dz0) {
      const len = Math.hypot(dx0, dz0), dx = dx0 / len, dz = dz0 / len;
      const sp = carrier.speed * 0.82 * dt;
      const nx = carrier.x + dx * sp, nz = carrier.z + dz * sp;
      if (!isBlocked(nx, carrier.z, 0.52)) carrier.x = nx;
      if (!isBlocked(carrier.x, nz, 0.52)) carrier.z = nz;
      turnToward(carrier, Math.atan2(dx, dz), dt * 14);
      carrier.wasMoving = true;
    }
    carried.rotY = carrier.rotY;
    carried.x = carrier.x - Math.sin(carrier.rotY) * 0.28;
    carried.z = carrier.z - Math.cos(carrier.rotY) * 0.28;
  } else {
    players.forEach((p) => {
      if (!p.visible) return;
      if (isOnline() && p.id !== LOCAL_PID) { netFollow(p, dt); return; }
      let [dx, dz] = inputs[p.id];
      if (dx || dz) {
        const len = Math.hypot(dx, dz);
        dx /= len; dz /= len;
        const nx = p.x + dx * p.speed * dt;
        const nz = p.z + dz * p.speed * dt;
        if (!isBlocked(nx, p.z, 0.52)) p.x = nx;
        if (!isBlocked(p.x, nz, 0.52)) p.z = nz;
        turnToward(p, Math.atan2(dx, dz), dt * 14);
        p.wasMoving = true;
      }
    });
  }

  players.forEach((p) => {
    if (!p.visible) return;
    const carried = p.link && p.link.type === 'carry' && p.link.role === 'carried';
    let gy = groundHeightAt(p.x, p.z);
    if (carried) { const c = pl(otherPid(p.id)); gy = groundHeightAt(c.x, c.z) + 0.62; }
    p.group.position.set(p.x, gy, p.z);
    p.group.rotation.y = p.rotY;
    animatePlayer(p, p.wasMoving, dt, elapsed);
    animateSocialPose(p, dt, elapsed);
    if (!isGuest()) updateFishing(p, elapsed, dt);
    else if (p.fishing) p.bobber.position.y = (p.fishing.zone === 'ocean' ? -0.35 : p.fishing.zone === 'river' ? RIVER_Y + 0.05 : 0.08) + Math.sin(elapsed * 6) * 0.05;
  });
}

function updateFishing(p, elapsed, dt) {
  if (!p.fishing) return;
  p.fishing.timer -= dt;
  p.bobber.position.y = (p.fishing.zone === 'ocean' ? -0.35 : p.fishing.zone === 'river' ? RIVER_Y + 0.05 : 0.08) + Math.sin(elapsed * 6) * 0.05;
  if (p.fishing.state === 'waiting' && p.fishing.timer <= 0) {
    p.fishing.state = 'bite';
    p.fishing.timer = 1.65;
    SFX.bite();
    spawnBurst(p.fishing.tx, 0.25, p.fishing.tz, 0xffffff, 8);
    if (state.coop) setBubble(p.id, '❗', 1.65); else document.getElementById('fish-alert').classList.add('show');
    if (isHost() && p.id === 2) netToastFor(2, '❗ 입질! 지금 당기세요!');
  } else if (p.fishing.state === 'bite' && p.fishing.timer <= 0) {
    p.fishing = null; p.bobber.visible = false;
    document.getElementById('fish-alert').classList.remove('show');
    netToastFor(p.id, `💦 ${state.coop && !isOnline() ? p.id + 'P가 ' : ''}물고기를 놓쳤어요!`);
  }
}

// 감정표현·스킨십 포즈 (팔·다리 피벗을 걷기 애니메이션 위에 덮어씀)
function animateSocialPose(p, dt, elapsed) {
  if (p.rig) {
    // 포즈는 내장 애니메이션이 맡고, 위치 이동·타이머만 처리
    if (p.anim) {
      const an = p.anim;
      an.t += dt;
      if (an.moveTo) { p.x += (an.moveTo[0] - p.x) * Math.min(1, dt * 8); p.z += (an.moveTo[1] - p.z) * Math.min(1, dt * 8); }
      if (an.t >= an.dur) p.anim = null;
    }
    return;
  }
  const pv = p.pivots;
  const armL = pv['Arm pivot | L'], armR = pv['Arm pivot | R'];
  const legL = pv['Leg pivot | L'], legR = pv['Leg pivot | R'];
  const head = pv['Head | pivot'];
  if (armL) armL.rotation.z *= 0.8;
  if (armR) armR.rotation.z *= 0.8;
  if (p.link && p.link.type === 'hand') {
    // 안쪽 팔을 상대 쪽으로 살짝 벌림
    const inner = (p === players[0] ? p.link.side : -p.link.side) > 0 ? armR : armL;
    if (inner) { inner.rotation.z = (inner === armR ? -0.55 : 0.55); inner.rotation.x = 0.15; }
  }
  if (p.link && p.link.type === 'carry') {
    if (p.link.role === 'carried') {
      if (legL) legL.rotation.x = -1.3; if (legR) legR.rotation.x = -1.3;
      if (armL) armL.rotation.x = -1.4; if (armR) armR.rotation.x = -1.4;
    } else {
      if (armL) armL.rotation.x = 0.7; if (armR) armR.rotation.x = 0.7;
    }
  }
  if (!p.anim) return;
  const an = p.anim;
  an.t += dt;
  const k = an.t / an.dur;
  if (an.type === 'wave' && armR) { armR.rotation.x = -2.6; armR.rotation.z = -0.3 + Math.sin(an.t * 18) * 0.35; }
  if (an.type === 'smile') p.group.children[0].position.y = Math.abs(Math.sin(an.t * 10)) * 0.18;
  if (an.type === 'heart' && armL && armR) { armL.rotation.x = -2.2; armR.rotation.x = -2.2; armL.rotation.z = 0.5; armR.rotation.z = -0.5; }
  if (an.type === 'highfive' && armR) { armR.rotation.x = -2.9 + (k > 0.45 && k < 0.6 ? 0.3 : 0); }
  if (an.type === 'hug' && armL && armR) {
    armL.rotation.x = -1.35; armR.rotation.x = -1.35; armL.rotation.z = -0.35; armR.rotation.z = 0.35;
    if (head) head.rotation.z = Math.sin(an.t * 3) * 0.12;
  }
  if (an.type === 'pose' && armL && armR) {
    const inner = an.side > 0 ? armR : armL, outer = inner === armR ? armL : armR;
    inner.rotation.x = -2.8; inner.rotation.z = (inner === armR ? -0.6 : 0.6);
    outer.rotation.x = -0.4;
    p.group.children[0].position.y = Math.abs(Math.sin(an.t * 4)) * 0.06;
  }
  if (an.moveTo) {
    p.x += (an.moveTo[0] - p.x) * Math.min(1, dt * 8);
    p.z += (an.moveTo[1] - p.z) * Math.min(1, dt * 8);
  }
  if (an.t >= an.dur) {
    p.anim = null;
    if (armL) armL.rotation.z = 0; if (armR) armR.rotation.z = 0;
  }
}
function playAnim(p, type, dur, extra) {
  p.anim = Object.assign({ type, t: 0, dur, lock: false }, extra || {});
  if (p.rig) rigPlayOnce(p, type, dur);
}
function faceEachOther() {
  const a = players[0], b = players[1];
  a.rotY = Math.atan2(b.x - a.x, b.z - a.z);
  b.rotY = Math.atan2(a.x - b.x, a.z - b.z);
}
function spawnHeartBurst(p, n) {
  spawnBurst(p.x, groundHeightAt(p.x, p.z) + 1.7, p.z, 0xff7fb0, n || 6);
}

// ---------------------------------------------------------------- 말풍선·메뉴 (DOM, 머리 위)
function setBubble(pid, text, sec) { social.bubbles[pid] = { text, t: sec || 2.2 }; }
const _proj = new THREE.Vector3();
function headScreenPos(p, h) {
  const carriedLift = p.link && p.link.type === 'carry' && p.link.role === 'carried' ? 0.62 : 0;
  _proj.set(p.x, groundHeightAt(p.x, p.z) + (h || 2.15) + carriedLift, p.z);
  // 곡면 지평선 보정 (셰이더와 같은 식)
  const dzc = _proj.z - camTargetUniform.value.z;
  _proj.y -= curveUniform.value * 0.0072 * dzc * dzc;
  _proj.project(camera);
  const cv = renderer.domElement.getBoundingClientRect();
  return [(_proj.x * 0.5 + 0.5) * cv.width + cv.left, (-_proj.y * 0.5 + 0.5) * cv.height + cv.top, _proj.z < 1];
}

function socialPromptFor(p) {
  if (!state.coop) return '';
  const K = isOnline() ? { act: 'E', social: 'F', pocket: 'B' } : PKEYS[p.id];
  if (social.req && social.req.to === p.id) {
    const A = SOCIAL_ACTIONS.find((x) => x.id === social.req.type);
    return `${A.icon} ${social.req.from}P: ${A.name}? [${K.act}] 좋아 · [${K.social}] 다음에`;
  }
  if (social.gifts[p.id]) return `🎁 선물이 왔어요! [${K.act}] 열기`;
  if (p.link && p.link.type === 'carry' && p.link.role === 'carried') return `업혀 있어요 · [${K.social}] 내리기`;
  return '';
}

function updateSocialLayer(dt, modalOpen) {
  const layer = document.getElementById('social-layer');
  if (!layer) return;
  [1, 2].forEach((pid) => {
    const p = pl(pid);
    const tag = document.getElementById('ptag-' + pid);
    const bub = document.getElementById('pbub-' + pid);
    const menu = document.getElementById('pmenu-' + pid);
    if (!p || !p.visible || !state.coop) { tag.style.display = bub.style.display = menu.style.display = 'none'; return; }
    if (isOnline() && pid !== LOCAL_PID) { tag.style.display = 'none'; }
    const [sx, sy, vis] = headScreenPos(p);
    // 말풍선(감정표현)
    const b = social.bubbles[pid];
    if (b) { b.t -= dt; if (b.t <= 0) social.bubbles[pid] = null; }
    if (b && vis) {
      if (bub.textContent !== b.text) bub.textContent = b.text;
      bub.style.display = 'block';
      bub.style.transform = `translate(${sx}px, ${sy - 34}px) translate(-50%, -100%)`;
    } else bub.style.display = 'none';
    // 행동 안내 태그
    const txt = modalOpen || isOnline() ? '' : withPid(pid, () => socialPromptFor(p) || getContextPrompt(p));
    if (txt && vis && !social.menu[pid]) {
      const html = `<b>${pid}P</b> ${txt}`;
      if (tag.innerHTML !== html) tag.innerHTML = html;
      tag.style.display = 'block';
      // 두 사람이 화면에서 가까우면 1P는 머리 위, 2P는 발밑으로 나눠 겹치지 않게
      let ty = sy + 6, ax = '-50%', ay = '0';
      const o = pl(otherPid(pid));
      if (o && o.visible) {
        const [ox] = headScreenPos(o);
        if (Math.abs(ox - sx) < 190) {
          if (pid === 1) { ty = sy - (social.bubbles[1] ? 48 : 6); ay = '-100%'; }
          else { const [, fy] = headScreenPos(p, 0.05); ty = fy + 8; }
        }
      }
      tag.style.transform = `translate(${sx}px, ${ty}px) translate(${ax}, ${ay})`;
    } else tag.style.display = 'none';
    // 소셜 메뉴
    if (social.menu[pid] && vis) {
      menu.style.display = 'block';
      const left = pid === 1 ? sx - 18 : sx + 18;
      menu.style.transform = `translate(${left}px, ${sy - 10}px) translate(${pid === 1 ? '-100%' : '0'}, -50%)`;
    } else menu.style.display = 'none';
  });
  // 요청 시간 초과
  if (social.req) {
    social.req.t -= dt;
    if (social.req.t <= 0) { setBubble(social.req.from, '💭', 1.2); social.req = null; }
  }
}

function socialMenuItems(pid) {
  const p = pl(pid), lv = bondLevel();
  const items = [];
  if (p.link) {
    const lbl = p.link.type === 'hand' ? '🤝 손 놓기' : p.link.role === 'carrier' ? '🧸 내려 주기' : '🧸 내리기';
    items.push({ id: 'unlink', label: lbl, ok: true });
  }
  SOCIAL_ACTIONS.forEach((A) => {
    if (A.id === 'ring' && (state.bond.couple)) return;
    if (A.id === 'pose' && !state.bond.couple) return;
    if (p.link && A.kind === 'req') return;
    const locked = lv < A.lv;
    let label = `${A.icon} ${A.name}`;
    if (locked) label = `🔒 ${A.name} <small>Lv${A.lv} ${BOND_LEVELS[A.lv].name}</small>`;
    if (A.id === 'ring' && !locked && !withPid(pid, () => (state.inventory.harvest.ring || {}).count > 0)) label = `💍 반지 주기 <small>상점에서 사 오기</small>`;
    items.push({ id: A.id, label, ok: !locked });
  });
  return items;
}
function renderSocialMenu(pid) {
  const el = document.getElementById('pmenu-' + pid);
  const m = social.menu[pid];
  if (!m) { el.style.display = 'none'; return; }
  const items = socialMenuItems(pid);
  m.idx = Math.max(0, Math.min(items.length - 1, m.idx));
  const K = isOnline() ? { act: 'E', social: 'F' } : PKEYS[pid];
  el.innerHTML = `<div class="sm-head">${pid}P · ${BOND_LEVELS[bondLevel()].name}</div>` +
    items.map((it, i) => `<div class="sm-item${i === m.idx ? ' on' : ''}${it.ok ? '' : ' locked'}" data-i="${i}">${it.label}</div>`).join('') +
    `<div class="sm-foot">${isOnline() ? '↑/↓' : pid === 1 ? 'W/S' : '↑/↓'} 고르기 · ${K.act} 하기 · ${K.social} 닫기</div>`;
  el.querySelectorAll('.sm-item').forEach((n) => n.addEventListener('click', (ev) => { ev.stopPropagation(); m.idx = +n.dataset.i; runSocial(pid); }));
}
function openSocialMenu(pid) {
  if (!bothActive()) { showToast('👥 2인용 모드에서 쓸 수 있어요 (메뉴 → 1인용 모드 버튼)'); return; }
  if (social.req && social.req.to === pid) { declineRequest(); return; }
  if (social.menu[pid]) { social.menu[pid] = null; renderSocialMenu(pid); return; }
  const p = pl(pid);
  if (p.link && p.link.type === 'carry' && p.link.role === 'carried') { unlink(); return; }
  social.menu[pid] = { idx: 0 };
  SFX.ui();
  renderSocialMenu(pid);
}
function socialMenuKey(pid, k) {
  const m = social.menu[pid];
  if (!m) return false;
  const scheme = isOnline() ? 0 : pid;
  const up = scheme === 0 ? ['w', 'arrowup'] : scheme === 1 ? ['w'] : ['arrowup'];
  const down = scheme === 0 ? ['s', 'arrowdown'] : scheme === 1 ? ['s'] : ['arrowdown'];
  const act = scheme === 0 ? ['e', ' ', 'enter'] : scheme === 1 ? ['e', ' '] : ['enter'];
  if (up.includes(k)) { m.idx -= 1; if (m.idx < 0) m.idx = socialMenuItems(pid).length - 1; renderSocialMenu(pid); SFX.step(); return true; }
  if (down.includes(k)) { m.idx = (m.idx + 1) % socialMenuItems(pid).length; renderSocialMenu(pid); SFX.step(); return true; }
  if (act.includes(k)) { runSocial(pid); return true; }
  return false;
}

function runSocial(pid) {
  const m = social.menu[pid];
  const items = socialMenuItems(pid);
  const it = items[m.idx];
  if (!it) return;
  if (!it.ok) { showToast(`🔒 호감도가 더 높아야 해요`); SFX.ui(); return; }
  social.menu[pid] = null; renderSocialMenu(pid);
  const p = pl(pid), o = pl(otherPid(pid));
  if (it.id === 'unlink') { unlink(); return; }
  const A = SOCIAL_ACTIONS.find((x) => x.id === it.id);
  if (A.kind === 'emote') { doEmote(pid, A); return; }
  const near = pairDist() < 2.6 && Math.abs(groundHeightAt(p.x, p.z) - groundHeightAt(o.x, o.z)) < 0.5;
  if (!near) { showToast(`조금 더 가까이 가야 해요!`); setBubble(pid, '💭', 1); return; }
  if (A.id === 'gift') {
    ACTIVE_PID = pid;
    openBagModal('gift', pid);
    return;
  }
  if (A.id === 'ring' && !withPid(pid, () => (state.inventory.harvest.ring || {}).count > 0)) {
    showToast(`💍 반지가 없어요. 상점 카탈로그에서 살 수 있어요 (${RING_PRICE.toLocaleString()}벨)`); return;
  }
  // 요청 보내기 → 상대가 수락하면 실행
  social.req = { from: pid, to: o.id, type: A.id, t: 6 };
  setBubble(pid, A.icon + '?', 6);
  SFX.ui();
}

function doEmote(pid, A) {
  const p = pl(pid), o = pl(otherPid(pid));
  setBubble(pid, A.icon, 2.2);
  playAnim(p, A.id, 1.4);
  if (A.id === 'heart') spawnHeartBurst(p, 6);
  SFX.pluck();
  if (pairDist() < 5) {
    addBond('emote', 1, 10);
    // 같은 감정표현을 3초 안에 주고받으면 '통했다!'
    const last = social.lastEmote[o.id];
    if (last && last.id === A.id && performance.now() - last.at < 3000) {
      addBond('sync', 3, 9);
      setTimeout(() => { setBubble(1, '✨통했다!', 1.6); setBubble(2, '✨통했다!', 1.6); }, 300);
      SFX.coin();
      players.forEach((q) => spawnHeartBurst(q, 5));
    }
  }
  social.lastEmote[pid] = { id: A.id, at: performance.now() };
}

// 실행 키: 요청 수락 · 선물 열기 (처리했으면 true)
function socialActionKey(p) {
  if (!state.coop) return false;
  if (social.req && social.req.to === p.id) { acceptRequest(); return true; }
  if (social.gifts[p.id]) { openGift(p.id); return true; }
  if (p.link && p.link.type === 'carry' && p.link.role === 'carried') { setBubble(p.id, '🎵', 1); return true; }
  if (social.menu[p.id]) return true;
  return false;
}
function declineRequest() {
  const r = social.req;
  social.req = null;
  setBubble(r.to, '🙅', 1.4);
  setBubble(r.from, '💧', 1.4);
  showToast(`${r.to}P: 다음에 하자!`);
}
function acceptRequest() {
  const r = social.req;
  social.req = null;
  const from = pl(r.from), to = pl(r.to);
  const a = players[0], b = players[1];
  if (pairDist() > 3.2) { showToast('너무 멀어졌어요!'); return; }
  if (r.type === 'highfive') {
    faceEachOther();
    playAnim(a, 'highfive', 0.9, { lock: true }); playAnim(b, 'highfive', 0.9, { lock: true });
    setTimeout(() => {
      SFX.coin();
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      spawnBurst(mx, groundHeightAt(mx, mz) + 2.1, mz, 0xffe066, 12);
      setBubble(1, '✋', 1); setBubble(2, '✋', 1);
    }, 420);
    addBond('highfive', 4, 16);
  } else if (r.type === 'hand') {
    // 바라보는 방향 기준으로 1P가 왼쪽/오른쪽 중 어디인지 정해 나란히 섬
    const rx = Math.cos(a.rotY), rz = -Math.sin(a.rotY);
    const side = ((b.x - a.x) * rx + (b.z - a.z) * rz) >= 0 ? 1 : -1;
    a.link = { type: 'hand', partner: 2, side };
    b.link = { type: 'hand', partner: 1, side };
    b.rotY = a.rotY;
    setBubble(1, '🤝', 1.5); setBubble(2, '☺️', 1.5);
    addBond('handStart', 2, 6);
    showToast('🤝 손을 잡았어요! 둘 다 움직일 수 있어요 · 소셜 메뉴에서 손 놓기');
  } else if (r.type === 'hug') {
    faceEachOther();
    const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
    const ux = (b.x - a.x) / (pairDist() || 1), uz = (b.z - a.z) / (pairDist() || 1);
    playAnim(a, 'hug', 1.8, { lock: true, moveTo: [mx - ux * 0.38, mz - uz * 0.38] });
    playAnim(b, 'hug', 1.8, { lock: true, moveTo: [mx + ux * 0.38, mz + uz * 0.38] });
    setTimeout(() => { players.forEach((q) => spawnHeartBurst(q, 8)); SFX.harvest(); }, 500);
    setBubble(1, '💞', 1.8); setBubble(2, '💞', 1.8);
    addBond('hug', 6, 18);
  } else if (r.type === 'carry') {
    from.link = { type: 'carry', role: 'carrier', partner: to.id };
    to.link = { type: 'carry', role: 'carried', partner: from.id };
    if (to.fishing) { to.fishing = null; to.bobber.visible = false; }
    setBubble(from.id, '💪', 1.4); setBubble(to.id, '😆', 1.4);
    addBond('carryStart', 3, 6);
    showToast(`🧸 ${from.id}P가 ${to.id}P를 업었어요! ${to.id}P는 소셜 키로 내릴 수 있어요`);
  } else if (r.type === 'ring') {
    acceptRing(from.id, to.id);
  } else if (r.type === 'pose') {
    a.rotY = b.rotY = 0;
    const side = a.x < b.x ? 1 : -1;
    playAnim(a, 'pose', 2.4, { lock: true, side }); playAnim(b, 'pose', 2.4, { lock: true, side: -side });
    setTimeout(() => {
      const mx = (a.x + b.x) / 2, mz = (a.z + b.z) / 2;
      spawnBurst(mx, groundHeightAt(mx, mz) + 2.4, mz, 0xff5c93, 16);
      setBubble(1, '💖', 1.6); setBubble(2, '💖', 1.6);
      SFX.catchFish();
    }, 600);
    addBond('pose', 3, 9);
  }
}
function unlink() {
  const a = players[0], b = players[1];
  if (!a.link) return;
  const wasCarry = a.link.type === 'carry';
  if (wasCarry) {
    const carried = a.link.role === 'carried' ? a : b, carrier = carried === a ? b : a;
    // 내려줄 자리 찾기
    const tries = [[-0.9, 0], [0.9, 0], [0, -0.9], [0, 0.9]];
    for (const [ox, oz] of tries) {
      const rx = Math.cos(carrier.rotY), rz = -Math.sin(carrier.rotY);
      const x = carrier.x + rx * ox - Math.sin(carrier.rotY) * oz, z = carrier.z + rz * ox - Math.cos(carrier.rotY) * oz;
      if (!isBlocked(x, z, 0.5)) { carried.x = x; carried.z = z; break; }
    }
    ['Leg pivot | L', 'Leg pivot | R', 'Arm pivot | L', 'Arm pivot | R'].forEach((k) => { if (carried.pivots[k]) carried.pivots[k].rotation.x = 0; if (carrier.pivots[k]) carrier.pivots[k].rotation.x = 0; });
  }
  a.link = null; b.link = null;
  SFX.ui();
  setBubble(1, '🙂', 1); setBubble(2, '🙂', 1);
}

// ---------------------------------------------------------------- 선물
function giftValue(it) {
  if (it.category === 'furniture') return FURNITURE_CATALOG[it.itemId].price;
  if (it.category === 'seed') return CROPS[it.itemId].seedPrice;
  return it.itemObj ? it.itemObj.price : 50;
}
function wrapGift(fromPid, e) {
  const to = otherPid(fromPid);
  if (social.gifts[to]) { showToast(`${to}P가 아직 전에 준 선물을 안 열었어요!`); return false; }
  if (e.itemId === 'ring') { showToast('💍 반지는 소셜 메뉴의 \'반지 주기\'로 건네요'); return false; }
  withPid(fromPid, () => {
    if (e.category === 'furniture') state.inventory.furniture[e.itemId] -= 1;
    else if (e.category === 'seed') state.inventory.seeds[e.itemId] -= 1;
    else e.itemObj.count -= 1;
  });
  social.gifts[to] = { from: fromPid, category: e.category, itemId: e.itemId, name: e.name, icon: e.category === 'furniture' ? FURNITURE_CATALOG[e.itemId].icon : e.icon, itemObj: e.itemObj ? { id: e.itemObj.id, name: e.itemObj.name, icon: e.itemObj.icon, price: e.itemObj.price } : null, value: giftValue(e) };
  setBubble(fromPid, '🎁', 2);
  setBubble(to, '🎁❓', 3);
  playAnim(pl(fromPid), 'heart', 0.8);
  SFX.place();
  renderSubBar(); saveGame();
  showToast(`🎁 ${to}P에게 선물을 건넸어요! ${to}P가 [${PKEYS[to].act}]로 열어요`);
  return true;
}
function openGift(pid) {
  const g = social.gifts[pid];
  social.gifts[pid] = null;
  withPid(pid, () => {
    if (g.category === 'furniture') state.inventory.furniture[g.itemId] = (state.inventory.furniture[g.itemId] || 0) + 1;
    else if (g.category === 'seed') state.inventory.seeds[g.itemId] = (state.inventory.seeds[g.itemId] || 0) + 1;
    else addHarvestItem(g.itemObj.id, g.itemObj.name, g.itemObj.icon, g.itemObj.price);
  });
  const p = pl(pid);
  setBubble(pid, g.icon + '💕', 2.4);
  playAnim(p, 'smile', 1.4);
  spawnHeartBurst(p, 10);
  SFX.catchFish();
  let amt = Math.max(3, Math.min(15, Math.round(3 + g.value / 60)));
  if (g.itemId === 'res_flower') amt += 2;
  const got = addBond('gift', amt, 36);
  renderSubBar(); saveGame();
  showToast(`🎁 ${g.from}P의 선물: ${g.icon} ${g.name}!${got ? ` (호감도 +${got})` : ''}`);
}

// ---------------------------------------------------------------- 반지
function acceptRing(fromPid, toPid) {
  withPid(fromPid, () => { const r = state.inventory.harvest.ring; if (r) r.count = Math.max(0, r.count - 1); });
  state.bond.couple = true;
  faceEachOther();
  const a = players[0], b = players[1];
  playAnim(a, 'hug', 2.2, { lock: true }); playAnim(b, 'hug', 2.2, { lock: true });
  [0, 350, 700, 1050].forEach((ms) => setTimeout(() => players.forEach((q) => spawnHeartBurst(q, 12)), ms));
  [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => setTimeout(() => SFX.coin(), i * 160));
  setBubble(fromPid, '💍', 3); setBubble(toPid, '💖', 3);
  attachCoupleRings();
  updateBondHUD(true);
  renderSubBar(); saveGame();
  showToast('💍 반지를 받았어요! 두 사람은 이제 커플이에요. 커플 포즈와 하트 손잡기가 열렸어요!');
}
function attachCoupleRings() {
  if (!state.bond.couple) return;
  players.forEach((p) => {
    if (!p || p.ringMesh) return;
    const arm = p.pivots['Arm pivot | L'] || p.pivots['Paw.L'] || p.pivots['PawL'];
    if (!arm) return;
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.025, 4, 8), new THREE.MeshBasicMaterial({ color: 0xffd34d }));
    if (p.rig) { r.scale.setScalar(1.6); r.position.set(0, 0.12, 0.02); } else r.position.set(0, -0.32, 0.05);
    arm.add(r);
    p.ringMesh = r;
  });
}
function buyRing() {
  if (bondLevel() < 4 || state.bond.couple) return;
  if (state.bells < RING_PRICE) { showToast('벨이 부족해요!'); return; }
  state.bells -= RING_PRICE;
  addHarvestItem(RING_ITEM.id, RING_ITEM.name, RING_ITEM.icon, RING_ITEM.price);
  SFX.coin(); updateHUD(); renderShop(); saveGame();
  showToast('💍 약속의 반지를 샀어요! 소셜 메뉴의 \'반지 주기\'로 건네 보세요.');
}

// ============================================================================
// 타이틀 화면: 마을 위를 천천히 도는 카메라 + 분수 앞의 두 사람
// ============================================================================
const title = { on: true, idx: 0, items: [], t: 0, emoteT: 0, loaded: false, startPos: null };
function setupTitle(loaded) {
  title.loaded = loaded;
  title.startPos = players.map((p) => [p.x, p.z, p.rotY]);
  // 분수 앞에 1P·2P를 세워 둠
  const px = LANDMARKS.plaza.x, pz = LANDMARKS.plaza.z;
  players[0].x = px - 0.7; players[0].z = pz + 3.4;
  players[1].x = px + 0.7; players[1].z = pz + 3.4;
  players[1].group.visible = true;
  title.items = [];
  title.items.push({ id: 'solo', label: loaded ? '🙂 혼자서 이어하기' : '🙂 혼자서 시작', sub: '' });
  title.items.push({ id: 'duo', label: loaded ? '👥 둘이서 이어하기' : '👥 둘이서 시작', sub: '한 키보드로 2인' });
  title.items.push({ id: 'online', label: '🌐 온라인으로 같이하기', sub: '각자 기기로' });
  title.links = [{ id: 'help', label: '📖 조작법' }];
  if (loaded) title.links.push({ id: 'new', label: '🗑️ 새로 시작' });
  const sv = document.getElementById('title-save');
  if (loaded) {
    sv.textContent = `💾 ${state.day}일차 · 1P ${state.pdata[1].bells.toLocaleString()}벨 · 💞 ${BOND_LEVELS[bondLevel()].name}`;
  } else sv.textContent = '';
  const touch = matchMedia('(pointer: coarse)').matches;
  document.getElementById('title-foot').textContent = touch ? '눌러서 시작' : '방향키로 고르고 E · Enter로 시작';
  renderTitle();
}
function titleAll() { return title.items.concat(title.links); }
function renderTitle() {
  const box = document.getElementById('title-items');
  box.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.style.cssText = 'display:flex;flex-direction:column;gap:10px;align-items:center;';
  title.items.forEach((it, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'title-btn' + (title.idx === i ? ' on' : '');
    b.innerHTML = it.label + (it.sub ? ` <small>${it.sub}</small>` : '');
    b.addEventListener('mouseenter', () => { if (title.idx !== i) { title.idx = i; renderTitle(); } });
    b.addEventListener('click', () => titleChoose(it.id));
    wrap.appendChild(b);
  });
  const row = document.createElement('div');
  row.className = 'title-row';
  title.links.forEach((it, k) => {
    const i = title.items.length + k;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'title-link' + (title.idx === i ? ' on' : '');
    b.textContent = it.label;
    b.addEventListener('mouseenter', () => { if (title.idx !== i) { title.idx = i; renderTitle(); } });
    b.addEventListener('click', () => titleChoose(it.id));
    row.appendChild(b);
  });
  wrap.appendChild(row);
  box.appendChild(wrap);
}
function titleKey(k) {
  if (document.getElementById('title-online').classList.contains('show')) { if (k === 'escape') netShowPanel(false); return; }
  const conf = document.getElementById('title-confirm');
  if (conf.classList.contains('show')) {
    if (k === 'escape') conf.classList.remove('show');
    else if (k === 'enter' || k === 'e') document.getElementById('tc-yes').click();
    return;
  }
  const n = titleAll().length;
  if (['arrowup', 'w', 'arrowleft', 'a'].includes(k)) { title.idx = (title.idx + n - 1) % n; SFX.step(); renderTitle(); }
  else if (['arrowdown', 's', 'arrowright', 'd'].includes(k)) { title.idx = (title.idx + 1) % n; SFX.step(); renderTitle(); }
  else if (['enter', 'e', ' '].includes(k)) titleChoose(titleAll()[title.idx].id);
}
function titleChoose(id) {
  SFX.ui();
  if (id === 'help') { document.getElementById('help-modal').classList.add('show'); return; }
  if (id === 'new') { document.getElementById('title-confirm').classList.add('show'); return; }
  if (id === 'online') { netShowPanel(true); document.getElementById('to-status').textContent = ''; return; }
  startGame(id === 'duo');
}
function startGame(duo) {
  if (!title.on) return;
  title.on = false;
  const cover = document.getElementById('fade-cover');
  cover.classList.add('on');
  SFX.harvest();
  setTimeout(() => {
    // 원래 자리로
    players.forEach((p, i) => { [p.x, p.z, p.rotY] = title.startPos[i]; p.anim = null; });
    if (duo) {
      state.coop = false; // 버튼 핸들러가 켜면서 2P를 1P 옆에 세워 줌
      document.getElementById('btn-coop').click();
    } else {
      players[1].group.visible = false;
    }
    document.getElementById('title-screen').classList.add('hide');
    document.getElementById('game-wrap').classList.remove('on-title');
    _lastPrompt = null;
    camera.position.set(players[0].x, 14, players[0].z + 15);
    updateHUD(); renderSubBar(); updateBondHUD();
    cover.classList.remove('on');
    setTimeout(() => {
      showToast(title.loaded ? '💾 다시 오신 걸 환영해요!' : '🌿 포근한 섬 마을에 오신 걸 환영해요!');
      if (duo) setTimeout(() => showToast('👥 1P: WASD·E·F(소셜)·B  /  2P: 방향키·Enter·/(소셜)·.(주머니)'), 900);
    }, 300);
  }, 480);
}
function updateTitleScene(dt, elapsed) {
  title.t += dt;
  const px = LANDMARKS.plaza.x, pz = LANDMARKS.plaza.z;
  const a = title.t * 0.07 + 0.35;
  const R = 21 + Math.sin(title.t * 0.13) * 2;
  camTargetUniform.value.set(px + Math.sin(a) * 6, 0, pz + Math.cos(a) * 6);
  camera.position.set(px + Math.sin(a) * R, 12.5 + Math.sin(title.t * 0.2) * 1.2, pz + Math.cos(a) * R);
  camera.lookAt(px, 1.2, pz + 2.6);
  // 두 사람: 가끔 손 흔들고 하트
  title.emoteT -= dt;
  if (title.emoteT <= 0) {
    title.emoteT = 3.2;
    const who = Math.floor(title.t / 3.2) % 3;
    if (who === 0) playAnim(players[0], 'wave', 1.4);
    else if (who === 1) playAnim(players[1], 'wave', 1.4);
    else { playAnim(players[0], 'heart', 1.4); playAnim(players[1], 'heart', 1.4); spawnHeartBurst(players[0], 4); spawnHeartBurst(players[1], 4); }
  }
  players.forEach((p, i) => {
    // 카메라 쪽을 보되, 서로를 향해 살짝 몸을 돌림
    p.rotY = Math.atan2(camera.position.x - p.x, camera.position.z - p.z) + (i === 0 ? 0.35 : -0.35);
    p.group.position.set(p.x, groundHeightAt(p.x, p.z), p.z);
    p.group.rotation.y = p.rotY;
    animatePlayer(p, false, dt, elapsed);
    animateSocialPose(p, dt, elapsed);
  });
}

