// ============================================================================
// [장난] 도구로 친구에게 — 이모티콘 없이 모션·소리·파티클로만
//
//  🎣 친구 낚기: 낚싯대를 들고 친구 쪽으로 던지면 찌가 머리에 걸림 → 질질 끌려옴 → "월척!"
//               (꾹 누르면 멀리 — 물 대신 친구가 앞에 있으면 친구가 먼저)
//  🕳️ 함정: 상점에서 산 '함정 씨앗'을 들고 E → 앞에 티 안 나는 구멍 (내 함정 앞에서 E 또는 괭이로 거두면 씨앗으로 돌아옴)
//               친구가 밟으면 쏙 빠져서 머리만 · E 연타로 빨리 나옴 (판 사람 화면에만 살짝 보임)
//  ❄️ 눈싸움(겨울·바깥): 빈손으로 할 일이 없을 때 E → 눈 뭉치기 → 한 번 더 E → 휙!
//               맞으면 머리에 눈이 쌓임(6초) · 오늘 눈싸움 점수
//  🫧 비눗방울 막대: 상점에서 한 번 사면 도구가 됨 → E로 후~ · 친구 얼굴에 닿으면 톡 터짐
//
//  - 판정은 방장(또는 혼자/한 화면)이 · 몸이 움직이는 건 그 사람을 조종하는 기기가 (fx 'prank')
//  - 함정 자리: state.toys.pits (저장 · 스냅샷으로 나눔, 다음 날이면 메워짐)
// ============================================================================
const PRANK = { sink: {}, pull: {}, snowy: {}, ball: {}, hook: null, shots: [], bubs: [], marks: [], marksSig: '', scoreSnow: { d: 0, 1: 0, 2: 0 }, cdBub: {}, holeMesh: {}, capMesh: {}, ballMesh: {} };
const PIT_SEED = { id: 'toy_pitseed', name: '함정 씨앗', icon: '🕳️', price: 120, desc: '손에 들고 E로 땅에 심으면 함정이 돼요 · 내 함정 앞에서 E로 다시 거둬요' };
const BUBBLE_WAND = { id: 'toy_bubble', name: '비눗방울 막대', icon: '🫧', price: 500, desc: '한 번 사면 도구가 돼요 · E로 후~ 불어요' };
TOOL_ITEMS.push({ id: 'bubble', name: '비눗방울 막대', icon: '🫧', desc: 'E로 후~ 비눗방울 · 친구 얼굴에 닿으면 톡' });
const SNOW_MAKE_TXT = '❄️ 눈 뭉치기', HEAD_CLEAR_TXT = '🙄 머리 위 물건 내려놓기';

function prankLocal(pid) { return !isOnline() || pid === LOCAL_PID; }
function prankJudge() { return !(typeof isGuest === 'function' && isGuest()); }
function prankMate(p) { return players.find((o) => o && o !== p && o.visible && o.group && o.group.visible); }
function prankOutdoor() { return !state.insideHouse && !state.insideMuseum && !state.insideShop; }
function prankGy(p) { return prankOutdoor() ? groundHeightAt(p.x, p.z) : 0; }
function prankStuck(p) { const s = PRANK.sink[p.id], q = PRANK.pull[p.id]; return !!((s && performance.now() < s.until) || (q && q.t < q.delay + q.dur)); }
function hasBubbleWand(pid) { return withPid(pid || ACTIVE_PID, () => { const it = state.inventory.harvest[BUBBLE_WAND.id]; return !!(it && it.count > 0); }); }
// 몸을 움직이는 연출: 그 사람을 조종하는 기기에서
function prankCtl(pid, op, data) {
  if (prankLocal(pid)) prankApply(Object.assign({ op, pid }, data));
  else if (isHost()) netFx(Object.assign({ k: 'prank', op, pid }, data));
}
// 모두에게 보이는 연출 (방장 → 손님)
function prankShow(op, data) { prankApply(Object.assign({ op }, data)); if (isHost()) netFx(Object.assign({ k: 'prank', op }, data)); }
function prankApply(f) {
  const p = players[(f.pid || 1) - 1];
  const now = performance.now();
  if (f.op === 'pull') PRANK.pull[f.pid] = { sx: p.x, sz: p.z, tx: f.tx, tz: f.tz, t: 0, delay: f.delay || 0, dur: f.dur || 0.9 };
  else if (f.op === 'sink') { PRANK.sink[f.pid] = { until: now + f.ms, x: f.x, z: f.z }; if (p) { p.x = f.x; p.z = f.z; } }
  else if (f.op === 'unsink') { delete PRANK.sink[f.pid]; }
  else if (f.op === 'snowy') PRANK.snowy[f.pid] = now + f.ms;
  else if (f.op === 'ball') PRANK.ball[f.pid] = !!f.on;
  else if (f.op === 'throw') PRANK.shots.push({ x: f.x, y: f.y, z: f.z, vx: f.vx, vy: f.vy, vz: f.vz, by: f.by, mesh: null, judge: false });
  else if (f.op === 'bub') prankSpawnBubbles(f.x, f.y, f.z, f.dx, f.dz, f.seed, f.by);
}
function prankBurst(x, y, z, c, n) { const fn = (typeof NET !== 'undefined' && NET.orig && NET.orig.spawnBurst) || spawnBurst; fn(x, y, z, c, n); }

// ---------------------------------------------------------------- 🎣 친구 낚기
function friendHookTarget(p, power) {
  const q = prankMate(p);
  if (!q || q.sit || q.link || prankStuck(q)) return null;
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const dx = q.x - p.x, dz = q.z - p.z;
  const along = dx * fx + dz * fz, perp = Math.abs(dx * fz - dz * fx);
  const range = CAST_NEAR + (CAST_FAR - CAST_NEAR) * Math.max(0.12, Math.min(1, power || 0)) + 0.6;
  return along > 0.9 && along <= range && perp < 0.95 ? q : null;
}
function hookFriend(p, q) {
  p.swingTimer = 0.28; SFX.cast();
  if (q.fishing) endFishing(q);
  PRANK.hook = { p: p.id, q: q.id, t: 0, sx: p.x, sz: p.z };
  p.bobber.visible = true;
  // 끌려오기 (0.55초 뒤 0.9초 동안)
  const d = Math.hypot(q.x - p.x, q.z - p.z) || 1;
  const tx = p.x + (q.x - p.x) / d * 1.05, tz = p.z + (q.z - p.z) / d * 1.05;
  prankCtl(q.id, 'pull', { tx, tz, delay: 0.55, dur: 0.9 });
  setTimeout(() => { playAnim(q, 'flinch', 0.5); sfxBoth('nibble'); }, 450);
  setTimeout(() => { p.swingTimer = 0.25; sfxBoth('cast'); }, 600);
  setTimeout(() => {
    playAnim(q, 'bonk', 0.9, { wait: 0 });
    playAnim(p, 'pose', 1.5, { side: 1 });
    sfxBoth('catchFish');
    const gy = prankGy(q);
    spawnBurst(q.x, gy + 2.0, q.z, 0x8be0ff, 14);
    const cm = 150 + Math.floor(Math.random() * 25);
    toastBoth(`🎣 ${p.id}P가 ${q.id}P를 낚았다! ${cm}cm · 월척!`);
    if (typeof addBond === 'function') addBond('play', 1, 6);
    statInc('hookFriend');
  }, 1500);
}
function tickHook(dt) {
  const H = PRANK.hook;
  if (!H) return;
  const p = players[H.p - 1], q = players[H.q - 1];
  H.t += dt;
  if (!p || !q || H.t > 1.7) { if (p) p.bobber.visible = !!p.fishing; PRANK.hook = null; return; }
  // 찌: 0~0.45초 날아가서 머리에 걸림, 그 뒤 머리를 따라감
  const hx = q.x, hy = prankGy(q) + 2.15, hz = q.z;
  if (H.t < 0.45) {
    const k = H.t / 0.45, sy = prankGy(p) + 1.7;
    p.bobber.position.set(H.sx + (hx - H.sx) * k, sy + (hy - sy) * k + Math.sin(k * Math.PI) * 1.4, H.sz + (hz - H.sz) * k);
  } else p.bobber.position.set(hx, hy + Math.sin(H.t * 20) * 0.03, hz);
}

// ---------------------------------------------------------------- ⛏️ 함정
function pitsArr() { if (!state.toys || typeof state.toys !== 'object') state.toys = {}; if (!Array.isArray(state.toys.pits)) state.toys.pits = []; return state.toys.pits; }
function pitSpotAhead(p) {
  if (!prankOutdoor() || inForest(p.x, p.z)) return null;
  const x = Math.round((p.x + Math.sin(p.rotY) * 1.35) * 2) / 2, z = Math.round((p.z + Math.cos(p.rotY) * 1.35) * 2) / 2;
  if (isWater(x, z) || isBlocked(x, z, 0.4) || isOnPier(x, z)) return null;
  const gx = Math.round(x / TILE_SIZE), gz = Math.round(z / TILE_SIZE);
  if (state.plots && state.plots.get && state.plots.get(`${gx},${gz}`)) return null;
  if (pitsArr().some((t) => Math.hypot(t.x - x, t.z - z) < 1)) return null;
  return { x, z };
}
function pitSeedCount(pid) { const it = state.pdata[pid] && state.pdata[pid].inventory.harvest[PIT_SEED.id]; return it ? it.count : 0; }
function pitSeedAdd(pid, n) {
  withPid(pid, () => {
    if (n > 0) for (let i = 0; i < n; i++) addHarvestItem(PIT_SEED.id, PIT_SEED.name, PIT_SEED.icon, Math.round(PIT_SEED.price / 2));
    else { const it = state.inventory.harvest[PIT_SEED.id]; if (it) it.count = Math.max(0, it.count + n); }
  });
}
// 바로 앞에 내가 심은 함정
function pitOwnAhead(p) {
  if (!prankOutdoor()) return null;
  const x = p.x + Math.sin(p.rotY) * 1.35, z = p.z + Math.cos(p.rotY) * 1.35;
  let best = null, bd = 1.0;
  pitsArr().forEach((t) => { const d = Math.hypot(t.x - x, t.z - z); if (t.o === p.id && d < bd) { bd = d; best = t; } });
  return best;
}
function pitTakeBack(p, t, msg) {
  const A = pitsArr(), i = A.indexOf(t);
  if (i < 0) return;
  A.splice(i, 1);
  pitSeedAdd(p.id, 1);
  p.swingTimer = 0.28;
  sfxBoth('pickup');
  spawnBurst(t.x, groundHeightAt(t.x, t.z) + 0.2, t.z, 0x9c7a4a, 8);
  netToastFor(p.id, msg || '🕳️ 함정을 거뒀어요 (씨앗으로 돌아왔어요)');
  if (typeof renderSubBar === 'function') renderSubBar();
  saveGame();
}
function digPit(p) {
  if (pitSeedCount(p.id) <= 0) { netToastFor(p.id, '🕳️ 함정 씨앗이 없어요. 상점에서 사 와요'); return; }
  const s = pitSpotAhead(p);
  if (!s) { netToastFor(p.id, '🕳️ 여기엔 함정을 심을 수 없어요'); return; }
  const A = pitsArr();
  const mine = A.filter((t) => t.o === p.id);
  if (mine.length >= 3) { A.splice(A.indexOf(mine[0]), 1); pitSeedAdd(p.id, 1); } // 한 사람에 3개까지 (오래된 것은 씨앗으로 돌려받음)
  pitSeedAdd(p.id, -1);
  A.push({ x: s.x, z: s.z, o: p.id, d: state.day });
  p.swingTimer = 0.32;
  setTimeout(() => { p.swingTimer = 0.32; }, 330);
  sfxBoth('pluck');
  spawnBurst(s.x, prankGy(p) + 0.2, s.z, 0x9c7a4a, 10);
  netToastFor(p.id, '🕳️ 함정을 심었어요… 쉿! (나한테만 살짝 보여요)');
  if (typeof renderSubBar === 'function') renderSubBar();
  saveGame();
}
function tickPits() {
  const A = pitsArr();
  // 다음 날이면 메워짐
  for (let i = A.length - 1; i >= 0; i--) if (A[i].d !== state.day && prankJudge()) A.splice(i, 1);
  // 판 사람 화면에만 흐릿한 표시 (한 화면 2인은 둘 다 보임)
  const me = isOnline() ? LOCAL_PID : 0;
  const show = prankOutdoor() ? A.filter((t) => !me || t.o === me) : [];
  const sig = show.map((t) => `${t.x},${t.z}`).join('|');
  if (sig !== PRANK.marksSig) {
    PRANK.marksSig = sig;
    PRANK.marks.forEach((m) => scene.remove(m)); PRANK.marks = [];
    show.forEach((t) => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.38, 14), applyCurveShader(new THREE.MeshBasicMaterial({ color: 0x5a4028, transparent: true, opacity: 0.28, depthWrite: false })));
      m.rotation.x = -Math.PI / 2; m.position.set(t.x, groundHeightAt(t.x, t.z) + 0.03, t.z);
      scene.add(m); PRANK.marks.push(m);
    });
  }
  if (!prankJudge() || !prankOutdoor()) return;
  for (let i = A.length - 1; i >= 0; i--) {
    const t = A[i];
    const q = players.find((o) => o && o.visible && o.id !== t.o && !o.sit && !o.link && !PRANK.sink[o.id] && Math.hypot(o.x - t.x, o.z - t.z) < 0.5);
    if (!q) continue;
    A.splice(i, 1);
    prankCtl(q.id, 'sink', { ms: 3200, x: t.x, z: t.z });
    if (!prankLocal(q.id)) PRANK.sink[q.id] = { until: performance.now() + 3200, x: t.x, z: t.z }; // 방장도 같은 상태로
    if (isHost() && prankLocal(q.id)) netFx({ k: 'prank', op: 'sink', pid: q.id, ms: 3200, x: t.x, z: t.z });
    playAnim(q, 'flinch', 0.6);
    sfxBoth('drop');
    spawnBurst(t.x, groundHeightAt(t.x, t.z) + 0.3, t.z, 0x9c7a4a, 16);
    toastBoth(`🕳️ ${q.id}P가 함정에 쏙! · E 연타로 빠져나와요`);
    if (typeof addBond === 'function') addBond('play', 1, 6);
    statInc('pitfall');
    saveGame();
  }
}
// 빠진 사람이 E: 0.45초씩 빨리 나옴
function pitMash(p) {
  const s = PRANK.sink[p.id];
  if (!s) return false;
  s.until -= 450;
  spawnBurst(p.x, prankGy(p) + 0.6, p.z, 0x9c7a4a, 4);
  sfxBoth('step');
  const left = s.until - performance.now();
  if (left <= 0) { pitOut(p); return true; }
  if (isHost() && !prankLocal(p.id)) netFx({ k: 'prank', op: 'sink', pid: p.id, ms: left, x: s.x, z: s.z });
  return true;
}
function pitOut(p) {
  delete PRANK.sink[p.id];
  if (isHost()) netFx({ k: 'prank', op: 'unsink', pid: p.id });
  playAnim(p, 'smile', 0.8);
  spawnBurst(p.x, prankGy(p) + 0.6, p.z, 0x9c7a4a, 10);
  sfxBoth('pickup');
}

// ---------------------------------------------------------------- ❄️ 눈싸움
function snowOK(p) { return landscapeSeason() === 3 && prankOutdoor() && !p.sit && !p.link && !p.fishing; }
function snowMake(p) {
  playAnim(p, 'bow', 0.7);
  sfxBoth('pluck');
  spawnBurst(p.x + Math.sin(p.rotY) * 0.5, prankGy(p) + 0.2, p.z + Math.cos(p.rotY) * 0.5, 0xf4f8ff, 8);
  setTimeout(() => prankShow('ball', { pid: p.id, on: 1 }), 350);
}
function snowThrow(p) {
  prankShow('ball', { pid: p.id, on: 0 });
  p.swingTimer = 0.3;
  sfxBoth('whoosh');
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const shot = { x: p.x + fx * 0.5, y: prankGy(p) + 1.4, z: p.z + fz * 0.5, vx: fx * 9.5, vy: 3.2, vz: fz * 9.5, by: p.id };
  prankShow('throw', shot);
  PRANK.shots[PRANK.shots.length - 1].judge = prankJudge();
}
function snowHit(q, by) {
  playAnim(q, 'shake', 0.8);
  prankShow('snowy', { pid: q.id, ms: 6000 });
  spawnBurst(q.x, prankGy(q) + 1.9, q.z, 0xffffff, 16);
  sfxBoth('bonk');
  const S = PRANK.scoreSnow;
  if (S.d !== state.day) { S.d = state.day; S[1] = 0; S[2] = 0; }
  S[by] += 1;
  toastBoth(`❄️ ${by}P 명중! · 눈싸움 1P ${S[1]} : ${S[2]} 2P`);
  if (typeof addBond === 'function') addBond('play', 1, 6);
  statInc('snowHit');
}
function tickShots(dt) {
  for (let i = PRANK.shots.length - 1; i >= 0; i--) {
    const s = PRANK.shots[i];
    if (!s.mesh) { s.mesh = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), makeMat(0xfbfdff)); scene.add(s.mesh); }
    s.vy -= 12 * dt;
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    s.mesh.position.set(s.x, s.y, s.z);
    let done = s.y < groundHeightAt(s.x, s.z) + 0.05 || isBlocked(s.x, s.z, 0.05);
    if (!done && s.judge) {
      const q = players.find((o) => o && o.visible && o.id !== s.by && Math.hypot(o.x - s.x, o.z - s.z) < 0.6 && s.y > prankGy(o) + 0.3 && s.y < prankGy(o) + 2.4);
      if (q) { snowHit(q, s.by); done = true; }
    }
    if (done) { prankBurst(s.x, Math.max(s.y, groundHeightAt(s.x, s.z) + 0.1), s.z, 0xf4f8ff, 8); scene.remove(s.mesh); PRANK.shots.splice(i, 1); }
  }
}

// ---------------------------------------------------------------- 🫧 비눗방울
let _bubGeo = null;
function prankSpawnBubbles(x, y, z, dx, dz, seed, by) {
  if (!_bubGeo) _bubGeo = new THREE.SphereGeometry(1, 12, 9);
  let s = seed || 1;
  const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  for (let i = 0; i < 7; i++) {
    if (PRANK.bubs.length > 45) break;
    const r = 0.1 + rnd() * 0.13;
    const hue = rnd();
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color().setHSL(hue, 0.7, 0.85), transparent: true, opacity: 0.42, depthWrite: false });
    const m = new THREE.Mesh(_bubGeo, mat); m.scale.setScalar(r);
    const hl = new THREE.Mesh(_bubGeo, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false }));
    hl.scale.setScalar(0.22); hl.position.set(-0.4, 0.45, 0.4); m.add(hl);
    m.position.set(x, y, z);
    scene.add(m);
    const sp = 0.7 + rnd() * 0.9, side = (rnd() - 0.5) * 0.9;
    PRANK.bubs.push({ m, r, x, y, z, vx: dx * sp + dz * side, vz: dz * sp - dx * side, vy: 0.18 + rnd() * 0.3, ph: rnd() * 6, life: 4 + rnd() * 2.5, t: 0, by, delay: i * 0.07 });
  }
}
function blowBubbles(p) {
  const now = performance.now();
  if (now < (PRANK.cdBub[p.id] || 0)) return;
  PRANK.cdBub[p.id] = now + 650;
  playAnim(p, 'blow', 0.8);
  sfxBoth('pluck');
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  prankShow('bub', { x: p.x + fx * 0.45, y: prankGy(p) + 1.55, z: p.z + fz * 0.45, dx: fx, dz: fz, seed: 1 + Math.floor(Math.random() * 99999), by: p.id });
  statInc('bubbles');
}
function tickBubbles(dt, elapsed) {
  const judge = prankJudge();
  for (let i = PRANK.bubs.length - 1; i >= 0; i--) {
    const b = PRANK.bubs[i];
    b.t += dt;
    if (b.t < b.delay) { b.m.visible = false; continue; }
    b.m.visible = true;
    b.x += (b.vx + Math.sin(elapsed * 1.7 + b.ph) * 0.25) * dt; b.z += (b.vz + Math.cos(elapsed * 1.3 + b.ph) * 0.25) * dt; b.y += b.vy * dt;
    b.vx *= 0.995; b.vz *= 0.995;
    b.m.position.set(b.x, b.y + Math.sin(elapsed * 3 + b.ph) * 0.05, b.z);
    let pop = b.t > b.life;
    // 친구 얼굴에 닿으면 톡
    const q = players.find((o) => o && o.visible && o.id !== b.by && Math.hypot(o.x - b.x, o.z - b.z) < 0.5 && Math.abs(prankGy(o) + 1.75 - b.y) < 0.5);
    if (q) { pop = true; if (judge && !q.anim) { playAnim(q, 'flinch', 0.35); sfxBoth('nibble'); } }
    if (pop) {
      prankBurst(b.x, b.y, b.z, 0xdff6ff, 3);
      scene.remove(b.m); b.m.material.dispose();
      PRANK.bubs.splice(i, 1);
    }
  }
}

// ---------------------------------------------------------------- 매 프레임
function tickPranks(dt, elapsed) {
  const now = performance.now();
  tickHook(dt);
  tickPits();
  tickShots(dt);
  tickBubbles(dt, elapsed);
  players.forEach((p) => {
    if (!p) return;
    // 끌려오기 (조종하는 기기에서)
    const P = PRANK.pull[p.id];
    if (P && prankLocal(p.id)) {
      P.t += dt;
      if (P.t > P.delay) { const k = Math.min(1, (P.t - P.delay) / P.dur), e = k * k * (3 - 2 * k); p.x = P.sx + (P.tx - P.sx) * e; p.z = P.sz + (P.tz - P.sz) * e; }
      if (P.t > P.delay + P.dur) delete PRANK.pull[p.id];
    } else if (P) delete PRANK.pull[p.id];
    // 함정: 머리만 나오게 · 구멍 테두리
    const S = PRANK.sink[p.id];
    if (S && now > S.until) { if (prankJudge()) pitOut(p); else delete PRANK.sink[p.id]; }
    const sunk = !!PRANK.sink[p.id];
    if (sunk) { p.x = S.x; p.z = S.z; p.group.position.set(S.x, groundHeightAt(S.x, S.z) - 0.82, S.z); }
    let hole = PRANK.holeMesh[p.id];
    if (sunk && !hole) {
      hole = PRANK.holeMesh[p.id] = new THREE.Group();
      const dark = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), applyCurveShader(new THREE.MeshBasicMaterial({ color: 0x2a1a0e }))); dark.rotation.x = -Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.1, 5, 16), makeMat(0x8a6038)); rim.rotation.x = -Math.PI / 2; rim.position.y = 0.04;
      hole.add(dark, rim); scene.add(hole);
    }
    if (hole) { hole.visible = sunk; if (sunk) hole.position.set(S.x, groundHeightAt(S.x, S.z) + 0.02, S.z); }
    // 머리에 쌓인 눈
    const snowy = now < (PRANK.snowy[p.id] || 0);
    let cap = PRANK.capMesh[p.id];
    if (snowy && !cap) { cap = PRANK.capMesh[p.id] = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), makeMat(0xfbfdff)); cap.scale.set(1, 0.55, 1); cap.position.y = 2.02; p.group.add(cap); }
    if (cap) cap.visible = snowy && p.visible;
    // 손에 든 눈덩이
    let ball = PRANK.ballMesh[p.id];
    if (PRANK.ball[p.id] && !ball) { ball = PRANK.ballMesh[p.id] = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 6), makeMat(0xfbfdff)); ball.position.set(0, 1.05, 0.42); p.group.add(ball); }
    if (ball) ball.visible = !!PRANK.ball[p.id] && p.visible;
  });
}

// ---------------------------------------------------------------- 안내 · 실행
function prankPrompt(p) {
  if (p.sit || p.link) return '';
  if (PRANK.sink[p.id]) return '💪 연타해서 빠져나오기!';
  if (PRANK.ball[p.id]) return '❄️ 눈덩이 던지기';
  const tool = toolOf(p);
  if (tool === 'bubble') return '🫧 비눗방울 후~';
  if (tool === 'fish' && !p.fishing) { const q = friendHookTarget(p, 1); if (q) return `🎣 ${q.id}P 낚기! · 꾹 누르면 멀리`; }
  return '';
}
function tryPrankAction(p) {
  if (!p || p.sit || p.link) return false;
  if (PRANK.sink[p.id]) return pitMash(p);
  if (PRANK.ball[p.id]) { snowThrow(p); return true; }
  const tool = toolOf(p);
  if (tool === 'bubble') { if (!hasBubbleWand(p.id)) { netToastFor(p.id, '🫧 상점에서 비눗방울 막대를 사 와요'); return true; } blowBubbles(p); return true; }
  if (tool === 'fish' && !p.fishing) { const q = friendHookTarget(p, p.castPower || 0); if (q) { hookFriend(p, q); return true; } }
  if (!(typeof NET !== 'undefined' && NET.remote) && tryHeadPicker(p)) return true; // 머리에 몰래 얹기 (systems/wear.js)
  if (tool === 'pit') { const own = pitOwnAhead(p); if (own) pitTakeBack(p, own); else digPit(p); return true; } // 함정 씨앗
  if (tool === 'hoe') { const own = pitOwnAhead(p); if (own) { pitTakeBack(p, own, '⛏️ 함정을 메웠어요 (씨앗으로 돌아왔어요)'); return true; } }
  if (tool === 'none' && snowOK(p) && withPid(p.id, () => getContextPrompt(p)) === SNOW_MAKE_TXT) { snowMake(p); return true; }
  if ((wearObj().head[p.id] || []).length && withPid(p.id, () => getContextPrompt(p)) === HEAD_CLEAR_TXT) { headClear(p.id); return true; }
  return false;
}
function bindPranks() {
  const gcp = getContextPrompt;
  window.getContextPrompt = function (p) {
    const pp = prankPrompt(p); if (pp) return pp;
    { const hp = headPrompt(p); if (hp) return hp; } // 머리 위 잡동사니 (systems/wear.js)
    if (state.tool === 'pit') {
      if (pitOwnAhead(p)) return '🕳️ 내 함정 거두기';
      if (pitSeedCount(p.id) <= 0) return '🕳️ 함정 씨앗이 없어요 (상점)';
      return pitSpotAhead(p) ? `🕳️ 함정 심기 (${pitSeedCount(p.id)}개)` : '';
    }
    if (state.tool === 'hoe' && pitOwnAhead(p)) return '⛏️ 내 함정 메우기';
    const t = gcp(p);
    if (t) return t;
    if (state.tool === 'none' && snowOK(p) && !isWater(p.x + Math.sin(p.rotY) * 0.8, p.z + Math.cos(p.rotY) * 0.8)) return SNOW_MAKE_TXT;
    if ((wearObj().head[p.id] || []).length && !p.sit) return HEAD_CLEAR_TXT;
    return '';
  };
  const pa = performAction;
  window.performAction = function (p) {
    if (p) ACTIVE_PID = p.id;
    if (tryPrankAction(p)) return;
    return pa.apply(this, arguments);
  };
}
