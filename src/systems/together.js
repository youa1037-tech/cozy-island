// ============================================================================
// [함께 있는 순간] 둘이라서 생기는 작은 연출과 보너스
//
//  1) 나란히 앉기: 둘이 가까이 앉아 있으면 머리 위로 ♪·♥가 가끔 피어오름 (각 기기에서만 그림)
//  2) 커피 놓아주기 · 응원: 집중 중인 상대 곁에서 E → 상대 앞에 김 나는 머그컵
//     → 상대의 다음 집중 보상 +20%. 이미 놓았으면 ✨ 응원 (반짝임 + 사이 점수)
//  3) 같이 집중: 둘이 동시에 집중하면 그 시간만큼 벨 최대 +20%, 반딧불이가 곁을 맴돌고,
//     같이 집중한 시간이 쌓이면 물 준 작물이 하루치 더 자람
//  4) 섬 일지: 집중·기증·첫 채집·세트·목표 같은 일이 게시판에 한 줄씩 자동으로 쌓임
//  5) 이름표: 박물관 기증·도감 첫 채집에 "누가 · 언제 · 어떤 날씨"를 남김
//  저장·온라인: state.together = { cup: {pid: {from, day}}, grow, cheerAt }, state.islandLog, state.museumTags
// ============================================================================
const TG = { co: { 1: 0, 2: 0 }, coOn: false, aura: 0, fx: [], flies: [], cupMesh: {}, cheerCd: 0 };

function tgObj() { if (!state.together || typeof state.together !== 'object') state.together = {}; const T = state.together; if (!T.cup) T.cup = {}; if (typeof T.grow !== 'number') T.grow = 0; return T; }
function tgWho() { return (typeof ACTIVE_PID !== 'undefined' && ACTIVE_PID) || 1; }
function tgMate(p) { return players.find((o) => o !== p && o.visible); }

// ---------------------------------------------------------------- 이름표 (누가 · 언제 · 날씨)
function tagNow(pid) { return { p: pid || tgWho(), d: state.day, w: weatherOf(state.day), t: state.timeIndex }; }
function tagText(tg) {
  if (!tg || !tg.d) return '';
  const tm = ['낮', '노을', '밤'][tg.t] || '';
  const W = WEATHER_INFO[tg.w];
  return `${tg.p}P · ${SEASONS[seasonOf(tg.d)].icon}${seasonDay(tg.d)}일 ${W ? W.icon : ''}${tm}`;
}

// ---------------------------------------------------------------- 섬 일지
function islandLog(text) {
  if (typeof isGuest === 'function' && isGuest()) return; // 방장이 적고 스냅샷으로 나눔
  if (!Array.isArray(state.islandLog)) state.islandLog = [];
  state.islandLog.push({ d: state.day, t: state.timeIndex, s: String(text).slice(0, 48) });
  if (state.islandLog.length > 30) state.islandLog.splice(0, state.islandLog.length - 30);
}
function islandLogHtml(n) {
  const L = Array.isArray(state.islandLog) ? state.islandLog.slice(-(n || 8)).reverse() : [];
  if (!L.length) return '<div class="log-empty">아직 기록이 없어요. 집중하거나 기증하면 여기 남아요</div>';
  const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  return L.map((e) => `<div class="log-row"><span>${seasonDay(e.d)}일 ${['☀️', '🌇', '🌙'][e.t] || ''}</span>${esc(e.s)}</div>`).join('');
}

// ---------------------------------------------------------------- 같이 집중
function bothFocusing() {
  const a = focusStatusOf(1), b = focusStatusOf(2);
  const on = (s) => s && (s.mode === 'focus' || s.mode === 'watch') && !s.paused;
  return on(a) && on(b);
}
function tgFocusBonus(pid, minutes, bells) {
  // 방장(또는 혼자/한 화면)에서 보상을 줄 때 부름 → 더해 줄 벨과 설명
  const T = tgObj(), out = { extra: 0, notes: [], co: false };
  const coMin = Math.min(minutes, (TG.co[pid] || 0) / 60);
  TG.co[pid] = 0;
  if (coMin >= 1) {
    const r = 0.2 * Math.min(1, coMin / minutes);
    out.extra += Math.round(bells * r); out.co = true;
    out.notes.push(`💞 같이 집중 +${Math.round(r * 100)}%`);
    T.grow += coMin / 120;
    if (T.grow >= 1) { T.grow -= 1; out.notes.push(tgGrowCrops()); }
  }
  const cup = T.cup[pid];
  if (cup) {
    out.extra += Math.round(bells * 0.2);
    out.notes.push(`☕ ${cup.from}P의 커피 +20%`);
    delete T.cup[pid];
  }
  return out;
}
function tgGrowCrops() {
  let n = 0;
  state.plots.forEach((pl) => {
    if (pl.cropId && !pl.dead && pl.watered && pl.stage < cropDays(pl)) { pl.stage += 1; n++; createOrUpdatePlot(pl.gx, pl.gz, pl.cropId, pl.stage, pl.watered); }
  });
  if (n) islandLog(`🌱 같이 집중한 덕에 작물 ${n}칸이 하루치 자랐어요`);
  return n ? `🌱 작물 ${n}칸 쑥` : '🌱 (자랄 작물이 없었어요)';
}

// ---------------------------------------------------------------- 커피 · 응원
function tgTarget(p) {
  if (p.sit || p.fishing || p.link) return null;
  const q = tgMate(p);
  if (!q || !q.sit || q.sit.lie) return null;
  if (Math.hypot(q.x - p.x, q.z - p.z) > 2.4) return null;
  const st = focusStatusOf(q.id);
  if (!st || st.mode === 'off') return null;
  return q;
}
function togetherPrompt(p) {
  const q = tgTarget(p);
  if (!q) return '';
  return tgObj().cup[q.id] ? `✨ ${q.id}P 응원하기` : `☕ ${q.id}P 책상에 커피 놓아주기`;
}
function tryTogetherAction(p) {
  const q = tgTarget(p);
  if (!q) return false;
  const T = tgObj();
  p.rotY = Math.atan2(q.x - p.x, q.z - p.z);
  if (!T.cup[q.id]) {
    T.cup[q.id] = { from: p.id, day: state.day };
    playAnim(p, 'poke', 0.5);
    SFX.plant();
    showToast(`☕ ${p.id}P가 ${q.id}P 곁에 커피를 놓았어요 · 다음 집중 보상 +20%`);
    islandLog(`☕ ${p.id}P가 ${q.id}P에게 커피를 타 줬어요`);
    addBond('play', 1, 6);
    saveGame();
    return true;
  }
  if (performance.now() < TG.cheerCd) { showToast('✨ 방금 응원했어요. 조금 뒤에 또!'); return true; }
  TG.cheerCd = performance.now() + 15000;
  playAnim(p, 'smile', 1);
  spawnBurst(q.x, groundHeightAt(q.x, q.z) + 1.9, q.z, 0xfff0a0, 14);
  if (typeof spawnHeartBurst === 'function') spawnHeartBurst(q, 4);
  SFX.ui();
  addBond('play', 1, 6);
  showToast(`✨ ${p.id}P가 ${q.id}P를 응원해요!`);
  return true;
}
function cupMeshNew() {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.065, 0.15, 12), makeMat(0xfff7ea));
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(0.07, 12), makeMat(0x6b4226)); coffee.rotation.x = -Math.PI / 2; coffee.position.y = 0.071;
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.013, 5, 10), makeMat(0xfff7ea)); handle.position.x = 0.085; handle.rotation.y = Math.PI / 2;
  g.add(cup, coffee, handle);
  const steam = [];
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 })); g.add(s); steam.push(s); }
  g.userData.steam = steam;
  return g;
}
function cupSpot(q) {
  // 책상 앞이면 책상 위, 아니면 앉은 자리 옆 바닥
  const fx = Math.sin(q.rotY), fz = Math.cos(q.rotY);
  const desk = typeof DESK_TOP !== 'undefined' && q.focusPose && q.sit && q.sit.y > 0.3;
  const base = groundHeightAt(q.x, q.z);
  if (desk && state.insideHouse) return [q.x + fx * 0.5 - fz * 0.35, q.sit.y - DESK_SEAT_Y + DESK_TOP + 0.08, q.z + fz * 0.5 + fx * 0.35];
  return [q.x + fz * 0.55, base + 0.08, q.z - fx * 0.55];
}

// ---------------------------------------------------------------- 매 프레임
function tickTogether(dt, elapsed) {
  const T = tgObj();
  // 같이 집중 시간 쌓기 (보상 주는 쪽에서만)
  const both = bothFocusing();
  if (both && !(typeof isGuest === 'function' && isGuest())) { TG.co[1] += dt; TG.co[2] += dt; }
  if (both && !TG.coOn) showToast('💞 둘이 같이 집중 중! 벨 +20% · 반딧불이가 모여요');
  TG.coOn = both;
  tickCoFlies(both, dt, elapsed);
  // 커피잔
  [1, 2].forEach((pid) => {
    const q = players.find((o) => o.id === pid);
    const want = T.cup[pid] && q && q.visible && q.sit;
    let m = TG.cupMesh[pid];
    if (want && !m) { m = TG.cupMesh[pid] = cupMeshNew(); scene.add(m); }
    if (!want && m) { scene.remove(m); TG.cupMesh[pid] = null; return; }
    if (m) {
      const [x, y, z] = cupSpot(q); m.position.set(x, y, z);
      m.userData.steam.forEach((s, i) => { const k = ((elapsed * 0.45 + i / 3) % 1); s.position.set(Math.sin(k * 6 + i) * 0.03, 0.1 + k * 0.35, 0); s.material.opacity = 0.45 * (1 - k); s.scale.setScalar(0.6 + k); });
    }
  });
  // 나란히 앉으면 ♪·♥
  const a = players[0], b = players[1];
  if (a && b && a.visible && b.visible && a.sit && b.sit && Math.hypot(a.x - b.x, a.z - b.z) < 2.8) {
    TG.aura -= dt;
    if (TG.aura <= 0) {
      TG.aura = 2.4 + Math.random() * 1.6;
      const who = Math.random() < 0.5 ? a : b;
      const icon = state.together && (focusStatusOf(1) || focusStatusOf(2)) ? ['♪', '✏️', '💭'][Math.floor(Math.random() * 3)] : ['♪', '♥', '♫', '✨'][Math.floor(Math.random() * 4)];
      floatGlyph(who.x, groundHeightAt(who.x, who.z) + 1.95, who.z, icon);
    }
  }
  for (let i = TG.fx.length - 1; i >= 0; i--) {
    const f = TG.fx[i]; f.life -= dt;
    f.s.position.y += dt * 0.45; f.s.position.x += Math.sin(f.life * 4) * dt * 0.15;
    f.s.material.opacity = Math.min(1, f.life);
    if (f.life <= 0) { scene.remove(f.s); f.s.material.map.dispose(); f.s.material.dispose(); TG.fx.splice(i, 1); }
  }
}
function floatGlyph(x, y, z, ch) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); g.font = '44px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = ch === '♥' ? '#ff7fa8' : '#7a5ccf'; g.fillText(ch, 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  s.scale.set(0.42, 0.42, 1); s.position.set(x, y, z);
  scene.add(s);
  TG.fx.push({ s, life: 2.2 });
}
function tickCoFlies(on, dt, elapsed) {
  const me = players.find((p) => p.id === (isOnline() ? LOCAL_PID : 1));
  if (on && me && !TG.flies.length) {
    for (let i = 0; i < 7; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: 0xe8ff7a, transparent: true }));
      scene.add(m); TG.flies.push({ m, a: i * 0.9, r: 1.2 + (i % 3) * 0.45, h: 0.8 + (i % 4) * 0.35 });
    }
  }
  if (!on && TG.flies.length) { TG.flies.forEach((f) => scene.remove(f.m)); TG.flies = []; }
  if (!TG.flies.length || !me) return;
  const cx = (players[0].x + players[1].x) / 2, cz = (players[0].z + players[1].z) / 2;
  const near = Math.hypot(players[0].x - players[1].x, players[0].z - players[1].z) < 8;
  const ox = near ? cx : me.x, oz = near ? cz : me.z;
  const gy = groundHeightAt(ox, oz);
  TG.flies.forEach((f, i) => {
    f.a += dt * (0.35 + (i % 3) * 0.1);
    f.m.position.set(ox + Math.cos(f.a) * f.r, gy + f.h + Math.sin(elapsed * 1.7 + i) * 0.15, oz + Math.sin(f.a) * f.r);
    f.m.material.opacity = 0.55 + 0.45 * Math.max(0, Math.sin(elapsed * 3 + i * 1.3));
  });
}
