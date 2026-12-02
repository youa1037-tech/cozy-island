// ============================================================================
// [낚시] 물고기 그림자 · 시야 유인 · 간보기 · 입질 · 크기 기록 · 도감
//
//  물고기: 강 5 · 연못 2 · 하구 1 · 바다 5마리. 사는 곳·시간대에 맞는 어종이 정해지고
//          그림자 크기(1~6, 상어는 등지느러미)로만 보임. 잡히거나 도망가면 잠시 뒤 다른 물고기가 나옴
//  낚시 순서: 던지기 → 기다리기(찌가 물고기 시야 안이면 다가옴. 강에선 찌가 하류로 흐름)
//            → 간보기 1~4번 '톡'(이때 당기면 도망) → 진짜 입질 '퐁당'(드문 물고기일수록 반응 시간 짧음)
//            → 낚아 들어올리기 + 크기(cm) + 도감 기록
//  2인: 찌마다 다른 물고기를 노림 (한 마리는 한 찌에만). 온라인에선 방장이 계산하고 손님은 위치를 받아 따라 그림
//  [더 재밌게]
//   - 어종 36가지: 계절(se) · 시간 · 비 오는 날(rain)에 따라 나옴
//   - 꾹 눌렀다 떼면 멀리 던짐 (힘 게이지) · 찌가 포물선으로 날아감
//   - 간보기·입질 때 폰 진동
//   - 잡거나 놓친 물고기는 한참 뒤에 다시 나옴 (자리마다 귀함)
//   - 가끔 빈 깡통·장화·타이어… 그리고 아주 가끔 🧰 보물 상자
//   - 🪱 떡밥: 물에 뿌리면 근처 물고기 2마리가 모여들고, 드문 물고기가 더 잘 나옴 (90초)
// ============================================================================
const FISH_JUNK = [
  { id: 'junk_can', name: '빈 깡통', icon: '🥫', price: 10, cls: 1, rare: 1, junk: 1 },
  { id: 'junk_boot', name: '낡은 장화', icon: '🥾', price: 10, cls: 2, rare: 1, junk: 1 },
  { id: 'junk_tire', name: '낡은 타이어', icon: '🛞', price: 10, cls: 3, rare: 1, junk: 1 },
  { id: 'treasure', name: '보물 상자', icon: '🧰', price: 0, cls: 3, rare: 2, treasure: 1 },
];
function fishSpeciesById(id) { return FISH_LIST.find((s) => s.id === id) || FISH_JUNK.find((s) => s.id === id) || null; }
const SEASON_NAMES = ['봄', '여름', '가을', '겨울'];
const FISH_SPOTS = [
  { zone: 'river', z: -28 }, { zone: 'river', z: -18.5 }, { zone: 'river', z: -1.5 }, { zone: 'river', z: 5.5 }, { zone: 'river', z: 19.5 },
  { zone: 'pond', dx: -1.6, dz: 0.4 }, { zone: 'pond', dx: 1.7, dz: -0.6 },
  { zone: 'mouth' },
  { zone: 'ocean', x: -26, z: 32.2 }, { zone: 'ocean', x: -14, z: 33.6 }, { zone: 'ocean', x: 1.5, z: 35.2 }, { zone: 'ocean', x: 17, z: 32.6 }, { zone: 'ocean', x: 29, z: 34.4 }
];
const FISH_LEN = [0, 0.45, 0.65, 0.85, 1.1, 1.4, 1.8]; // 그림자 길이 (단계별)
const BITE_WINDOW = [0, 0.95, 0.7, 0.46];              // 진짜 입질 반응 시간 (흔함 · 드묾 · 아주 드묾) · 지느러미 물고기는 0.46초
const FISH_RESPAWN = [28, 22]; // 잡거나 놓친 뒤 다시 나오기까지 (초): 28~50초 (놓치면 조금 더 빨리)
const LURE_RANGE = 3.4, LURE_CONE = Math.cos(75 * Math.PI / 180), WAIT_LIMIT = 25;
const catchShows = [];
let fishShadowMat = null, fishFinMat = null;

// ---------------------------------------------------------------- 물 모양
function mouthCenter() { return [riverCenterX(27.6), 27.6]; }
// 이 물고기가 (x, z)에 있어도 되나 (물가에서 조금 떨어진 곳만)
function fishWaterOK(f, x, z) {
  if (f.zone === 'pond') {
    const dx = (x - POND.x) / (POND.rx - 0.9), dz = (z - POND.z) / (POND.rz - 0.9);
    return dx * dx + dz * dz < 1;
  }
  if (f.zone === 'river') {
    if (z < -33.5 || z > 23.5 || isOnBridge(x, z)) return false;
    return isInRiver(x - 0.7, z) && isInRiver(x + 0.7, z) && isInRiver(x, z - 0.6) && isInRiver(x, z + 0.6);
  }
  if (f.zone === 'mouth') {
    const [mx, mz] = mouthCenter();
    return dist2D(x, z, mx, mz) < 2.4 && (isInRiver(x - 0.6, z) && isInRiver(x + 0.6, z) || z > 30);
  }
  // 바다: 물가에서 조금 떨어진 곳, 부두 밑은 피함
  if (z < 30.6 || z > 37.5 || x < -35 || x > 35) return false;
  return !(Math.abs(x - PIER.x) < PIER.halfW + 0.8 && z < PIER.zEnd + 0.6);
}
// 낚싯대를 던진 물(river/pond/ocean)과 이 물고기가 이어진 물인가
function fishInZone(f, zone) {
  if (f.zone === 'mouth') return zone === 'river' || zone === 'ocean';
  return f.zone === zone;
}
function fishY(f, x, z) {
  if (f.zone === 'pond') return POND_Y + 0.05;
  if (f.zone === 'ocean' || (f.zone === 'mouth' && z > 29)) return -0.27;
  return riverSurfaceY(z) + 0.03;
}
function bobberY(p, elapsed) {
  const F = p.fishing;
  const base = F.zone === 'ocean' ? -0.33 : F.zone === 'river' ? riverSurfaceY(p.bobber.position.z) + 0.05 : POND_Y + 0.07;
  const dip = F.state === 'bite' ? 0.2 : (F.dip || 0);
  return base - dip + Math.sin(elapsed * 6) * 0.03;
}

// ---------------------------------------------------------------- 어종 고르기
function pickSpecies(zone, boost) {
  const ti = state.timeIndex, rainy = typeof todayWeather === 'function' && todayWeather() === 'rain';
  const se = seasonOf(state.day);
  // 가끔 물고기 대신 쓰레기·보물 (연못은 깨끗해서 없음)
  if (zone !== 'pond') {
    const r0 = Math.random();
    if (r0 < (boost ? 0.012 : 0.015)) return FISH_JUNK[3];
    if (!boost && r0 < 0.07) return FISH_JUNK[Math.floor(Math.random() * 3)];
  }
  const pool = FISH_LIST.filter((s) => s.zones.includes(zone) && (!s.time || s.time.includes(ti)) && (!s.se || s.se.includes(se)) && (!s.rain || rainy));
  let total = 0;
  const w = pool.map((s) => { const v = s.weight * (rainy && s.rare >= 2 ? 1.5 : 1) * (boost && s.rare >= 2 ? 3 : 1); total += v; return v; });
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) { r -= w[i]; if (r <= 0) return pool[i]; }
  return pool[0];
}

// ---------------------------------------------------------------- 그림자 만들기
function buildFishShadowMesh() {
  if (!fishShadowMat) {
    fishShadowMat = makeMat(0x14384f, { transparent: true, opacity: 0.55 });
    fishFinMat = makeMat(0x3b4a57);
  }
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 9, 6), fishShadowMat);
  body.scale.set(0.42, 0.18, 1);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.32, 4), fishShadowMat);
  tail.rotation.x = -Math.PI / 2; tail.position.z = -0.6;
  const fin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.38, 3), fishFinMat); // 상어 등지느러미
  fin.position.set(0, 0.17, 0.05); fin.scale.set(0.35, 1, 1.4);
  g.add(body, tail, fin);
  g.userData.fin = fin;
  return g;
}
function setFishLook(f) {
  const sp = f.species, len = FISH_LEN[sp ? sp.cls : 2];
  f.mesh.scale.setScalar(len);
  f.mesh.userData.fin.visible = !!(sp && sp.fin);
}
function spawnFishShadows() {
  FISH_SPOTS.forEach((s, i) => {
    let hx, hz;
    if (s.zone === 'river') { hx = riverCenterX(s.z); hz = s.z; }
    else if (s.zone === 'pond') { hx = POND.x + s.dx; hz = POND.z + s.dz; }
    else if (s.zone === 'mouth') [hx, hz] = mouthCenter();
    else { hx = s.x; hz = s.z; }
    const mesh = buildFishShadowMesh();
    scene.add(mesh);
    const f = {
      i, zone: s.zone, hx, hz, x: hx, z: hz, h: Math.random() * Math.PI * 2, speed: 0,
      tx: hx, tz: hz, pause: Math.random() * 2, mode: 'idle', lure: 0, respawn: 0, species: null, mesh,
      net: null // 손님: 방장에게 받은 위치
    };
    f.species = pickSpecies(f.zone);
    setFishLook(f);
    state.fishEntities.push(f);
  });
}

// ---------------------------------------------------------------- 물고기 움직임 (방장·혼자일 때)
function pickWanderTarget(f) {
  const R = f.zone === 'pond' ? 2.2 : f.zone === 'mouth' ? 2 : 3;
  for (let k = 0; k < 12; k++) {
    const a = Math.random() * Math.PI * 2, r = 0.6 + Math.random() * R;
    let x = f.hx + Math.cos(a) * r, z = f.hz + Math.sin(a) * r;
    if (f.zone === 'river') { z = f.hz + (Math.random() * 2 - 1) * R; x = riverCenterX(z) + (Math.random() * 2 - 1) * Math.max(0.2, riverHalfWidth(z) - 1); }
    if (fishWaterOK(f, x, z)) { f.tx = x; f.tz = z; return; }
  }
  f.tx = f.hx; f.tz = f.hz;
}
function steerFish(f, tx, tz, speed, dt) {
  const dx = tx - f.x, dz = tz - f.z, d = Math.hypot(dx, dz);
  if (d < 0.02) return d;
  const want = Math.atan2(dx, dz);
  let dh = want - f.h;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  f.h += dh * Math.min(1, dt * 3.2);
  f.speed += (speed - f.speed) * Math.min(1, dt * 3);
  const step = Math.min(d, f.speed * dt * Math.max(0.25, Math.cos(dh)));
  const nx = f.x + Math.sin(f.h) * step, nz = f.z + Math.cos(f.h) * step;
  if (fishWaterOK(f, nx, nz) || f.mode === 'lured') { f.x = nx; f.z = nz; }
  else f.pause = 0; // 벽에 닿으면 다른 곳으로
  return d;
}
function updateFishSchool(dt, elapsed) {
  const guest = typeof isGuest === 'function' && isGuest();
  state.fishEntities.forEach((f) => {
    if (guest) {
      // 손님: 방장 위치를 부드럽게 따라감
      if (f.net) {
        f.x += (f.net[0] - f.x) * Math.min(1, dt * 8);
        f.z += (f.net[1] - f.z) * Math.min(1, dt * 8);
        let dh = f.net[2] - f.h; while (dh > Math.PI) dh -= Math.PI * 2; while (dh < -Math.PI) dh += Math.PI * 2;
        f.h += dh * Math.min(1, dt * 8);
      }
    } else if (f.mode === 'gone') {
      if (f.baitUntil && Date.now() > f.baitUntil) { f.hx = f.home0[0]; f.hz = f.home0[1]; f.baitUntil = 0; }
      f.respawn -= dt;
      if (f.respawn <= 0) {
        f.species = pickSpecies(f.zone, !!f.baitUntil); setFishLook(f);
        f.x = f.hx; f.z = f.hz; f.mode = 'idle'; f.lure = 0; f.pause = 1;
      }
    } else if (f.mode === 'flee') {
      const awayX = f.x + Math.sin(f.h) * 3, awayZ = f.z + Math.cos(f.h) * 3;
      steerFish(f, awayX, awayZ, 3.2, dt);
      f.fade -= dt;
      if (f.fade <= 0) { f.mode = 'gone'; f.respawn = 1e9; } // 다시 나오는 건 빈자리 채우기가 정함 (systems/eco-respawn.js)
    } else if (f.mode === 'lured') {
      const p = players[f.lure - 1];
      if (!p || !p.fishing || p.fishing.fish !== f) { f.mode = 'idle'; f.lure = 0; }
      else {
        const len = FISH_LEN[f.species.cls];
        const bx = p.bobber.position.x, bz = p.bobber.position.z;
        const d = Math.hypot(bx - f.x, bz - f.z);
        // 입 끝이 찌에 닿을 때까지 천천히 다가감
        if (d > len * 0.55) steerFish(f, bx, bz, d > 1.5 ? 0.9 : 0.45, dt);
        else { f.speed = 0; f.h += (Math.atan2(bx - f.x, bz - f.z) - f.h) * Math.min(1, dt * 4); }
        if (p.fishing.state === 'nibble' || p.fishing.state === 'bite') {
          const k = p.fishing.state === 'bite' ? 0.06 : 0.025; // 톡톡 건드리는 몸짓
          f.x += Math.sin(f.h) * Math.sin(elapsed * 18) * k * dt * 10;
          f.z += Math.cos(f.h) * Math.sin(elapsed * 18) * k * dt * 10;
        }
      }
    } else {
      // 한가롭게 돌아다님
      f.pause -= dt;
      const d = steerFish(f, f.tx, f.tz, f.pause > 0 ? 0 : 0.55 + f.species.cls * 0.05, dt);
      if (f.pause <= 0 && d < 0.25) { f.pause = 1 + Math.random() * 3; pickWanderTarget(f); }
    }
    const show = guest ? (f.net ? !!f.net[4] : false) : f.mode !== 'gone';
    f.mesh.visible = show;
    if (show) {
      f.mesh.position.set(f.x, fishY(f, f.x, f.z), f.z);
      f.mesh.rotation.y = f.h;
      const wig = Math.sin(elapsed * (f.speed > 0.2 ? 9 : 3) + f.i) * 0.12;
      f.mesh.children[1].rotation.y = wig; // 꼬리
    }
  });
  updateCatchShows(dt, elapsed);
}

// ---------------------------------------------------------------- 던지기 · 기다리기 · 간보기 · 입질
function castLine(p, w) {
  p.swingTimer = 0.28; SFX.cast();
  const d = Math.hypot(w.tx - p.x, w.tz - p.z);
  p.fishing = { state: 'fly', zone: w.zone, tx: w.tx, tz: w.tz, timer: 0.5, waited: 0, fish: null, nibbles: 0, dip: 0,
    fly: { t: 0, dur: 0.22 + d * 0.055, sx: p.x + Math.sin(p.rotY) * 0.5, sz: p.z + Math.cos(p.rotY) * 0.5, sy: groundHeightAt(p.x, p.z) + 1.7, h: 0.6 + d * 0.22 } };
  p.bobber.position.set(p.fishing.fly.sx, p.fishing.fly.sy, p.fishing.fly.sz);
  p.bobber.visible = true;
}
// 찌가 포물선으로 날아가 '퐁당'
function updateCastFly(p, dt) {
  const F = p.fishing, L = F.fly;
  L.t += dt;
  const k = Math.min(1, L.t / L.dur);
  const ey = bobberY(p, 0);
  p.bobber.position.set(L.sx + (F.tx - L.sx) * k, L.sy + (ey - L.sy) * k + Math.sin(k * Math.PI) * L.h, L.sz + (F.tz - L.sz) * k);
  if (k < 1) return;
  F.state = 'wait'; F.timer = 0.5;
  spawnBurst(F.tx, ey + 0.1, F.tz, 0x9ce2ff, 8);
  // 물고기 머리 바로 위에 떨어지면 놀라서 도망
  if (!(typeof isGuest === 'function' && isGuest())) state.fishEntities.forEach((f) => {
    if (f.mode !== 'idle') return;
    const hx = f.x + Math.sin(f.h) * FISH_LEN[f.species.cls] * 0.4, hz = f.z + Math.cos(f.h) * FISH_LEN[f.species.cls] * 0.4;
    if (Math.hypot(F.tx - hx, F.tz - hz) < 0.32 + FISH_LEN[f.species.cls] * 0.18) { fishFlee(f); netToastFor(p.id, '💦 찌가 머리 위에 떨어져서 물고기가 놀랐어요'); }
  });
  fishSfxFor(p, 'water');
  fishVib(p, 10);
}
// 찌가 시야(앞쪽 약 150°) 안에 들어온, 아직 아무 찌도 노리지 않는 가장 가까운 물고기
function findLuredFish(p) {
  const F = p.fishing, bx = p.bobber.position.x, bz = p.bobber.position.z;
  let best = null, bd = LURE_RANGE * cookLureMul(p); // 먹기 효과 (systems/cooking.js)
  state.fishEntities.forEach((f) => {
    if (f.mode !== 'idle' || !fishInZone(f, F.zone)) return;
    const dx = bx - f.x, dz = bz - f.z, d = Math.hypot(dx, dz);
    if (d > bd) return;
    const facing = (Math.sin(f.h) * dx + Math.cos(f.h) * dz) / Math.max(0.001, d);
    if (d > 1.1 && facing < LURE_CONE) return;
    bd = d; best = f;
  });
  return best;
}
function fishFlee(f) {
  if (!f || f.mode === 'gone') return;
  f.mode = 'flee'; f.lure = 0; f.fade = 1.2;
  f.h += Math.PI * (0.8 + Math.random() * 0.4);
}
function endFishing(p) {
  p.fishing = null; p.bobber.visible = false;
  document.getElementById('fish-alert').classList.remove('show');
}
function fishSfxFor(p, n) {
  SFX[n]();
  if (isHost() && p.id === 2) netFx({ k: 'sfx', n });
}
function updateFishing(p, elapsed, dt) {
  const F = p.fishing;
  if (!F) return;
  F.timer -= dt;
  F.dip = Math.max(0, (F.dip || 0) - dt * 0.25);
  // 강에선 찌가 하류(남쪽)로 천천히 흘러감
  if (F.zone === 'river' && F.state !== 'bite') {
    const nz = p.bobber.position.z + 0.14 * dt;
    if (isInRiver(p.bobber.position.x, nz + 0.4) && !isOnBridge(p.bobber.position.x, nz)) { p.bobber.position.z = nz; F.tz = nz; }
  }
  if (F.state === 'fly') { updateCastFly(p, dt); return; }
  p.bobber.position.y = bobberY(p, elapsed);
  if (F.state === 'wait') {
    F.waited += dt;
    if (F.timer <= 0) {
      F.timer = 0.5;
      const f = findLuredFish(p);
      if (f) { f.mode = 'lured'; f.lure = p.id; F.fish = f; F.state = 'approach'; }
      else if (F.waited > WAIT_LIMIT) { endFishing(p); netToastFor(p.id, '🎣 물고기가 오지 않네요. 그림자 앞쪽에 던져 봐요'); }
    }
  } else if (F.state === 'approach') {
    const f = F.fish;
    if (!f || f.mode !== 'lured') { F.state = 'wait'; F.fish = null; F.timer = 0.5; return; }
    const d = Math.hypot(p.bobber.position.x - f.x, p.bobber.position.z - f.z);
    if (d < FISH_LEN[f.species.cls] * 0.62) { F.state = 'nibble'; F.nibbles = Math.floor(Math.random() * 5); F.timer = 0.8 + Math.random() * 1.2; } // 1~5번째 '톡'이 진짜 입질
  } else if (F.state === 'nibble') {
    if (F.timer > 0) return;
    if (F.nibbles > 0) {
      // 간보기 '톡' (작은 파문)
      F.nibbles -= 1; F.dip = 0.05;
      F.timer = 0.9 + Math.random() * 1.4; // 박자를 외울 수 없게 불규칙하게
      fishSfxFor(p, 'nibble');
      fishVib(p, 18);
      spawnBurst(p.bobber.position.x, p.bobber.position.y + 0.05, p.bobber.position.z, 0xdff6ff, 3);
      return;
    }
    // 진짜 입질 '퐁당'
    F.state = 'bite';
    F.timer = (F.fish.species.fin ? Math.min(0.46, BITE_WINDOW[F.fish.species.rare] || 0.46) : BITE_WINDOW[F.fish.species.rare]) + (isHost() && p.id === 2 ? 0.3 : 0); // 귀할수록 짧게 · 손님은 통신 지연만큼 여유
    fishSfxFor(p, 'bite');
    fishVib(p, [90, 50, 160]);
    spawnBurst(p.bobber.position.x, p.bobber.position.y + 0.1, p.bobber.position.z, 0xffffff, 12);
    if (state.coop) setBubble(p.id, '❗', 1); else document.getElementById('fish-alert').classList.add('show');
    if (isHost() && p.id === 2) netToastFor(2, '❗ 퐁당! 지금 당기세요!');
  } else if (F.state === 'bite' && F.timer <= 0) {
    fishFlee(F.fish);
    endFishing(p);
    netToastFor(p.id, `💦 ${state.coop && !isOnline() ? p.id + 'P가 ' : ''}물고기를 놓쳤어요!`);
  }
}

// 낚시 중에 버튼을 눌렀을 때
function reelIn(p) {
  const F = p.fishing;
  if (F.state === 'fly') return; // 찌가 날아가는 중
  if (F.state === 'bite' && F.fish) { landFish(p, F.fish); return; }
  if (F.state === 'nibble' && F.fish) { fishFlee(F.fish); endFishing(p); showToast('💦 앗, 너무 일찍 당겼어요! 물고기가 도망갔어요'); return; }
  if (F.state === 'approach' && F.fish) { fishFlee(F.fish); endFishing(p); showToast('💦 물고기가 놀라서 도망갔어요'); return; }
  endFishing(p);
  showToast('낚싯대를 거두었습니다.');
}

// ---------------------------------------------------------------- 낚아 올리기 · 크기 · 도감
function landFish(p, f) {
  const sp = f.species;
  if (sp.junk || sp.treasure) { landJunk(p, f, sp); return; }
  const t = Math.pow(Math.random(), 1.7); // 큰 개체일수록 드묾
  const cm = Math.round((sp.cm[0] + (sp.cm[1] - sp.cm[0]) * t) * 10) / 10;
  const dex = state.fishDex[sp.id] || (state.fishDex[sp.id] = { n: 0, best: 0, day: state.day });
  const first = dex.n === 0, record = !first && cm > dex.best;
  if (first) { dex.tag = tagNow(); islandLog(`🎣 ${tgWho()}P가 ${sp.icon} ${sp.name}을(를) 처음 낚았어요`); }
  dex.n += 1;
  statInc('fish');
  if (cm > dex.best) dex.best = cm;
  addHarvestItem('fish_' + sp.id, sp.name, sp.icon, sp.price);
  if (first) deskDexPrize(); // 도감 8종 → 책상 소품 피규어 (systems/desk.js)
  f.mode = 'gone'; f.lure = 0; f.respawn = FISH_RESPAWN[0] + Math.random() * FISH_RESPAWN[1];
  endFishing(p);
  bondTogether(p);
  SFX.catchFish();
  spawnBurst(p.x, groundHeightAt(p.x, p.z) + 2.2, p.z, 0x8be0ff, 14);
  playAnim(p, 'pose', 1.8, { side: 1 });
  showCatchFish(p.id, sp.color, FISH_LEN[sp.cls], sp.id);
  if (isHost()) netFx({ k: 'catch', pid: p.id, color: sp.color, len: FISH_LEN[sp.cls], id: sp.id });
  setBubble(p.id, `${sp.icon} ${cm}cm`, 2.4);
  const tag = first ? ' · 📖 도감에 처음 등록!' : record ? ' · 🏆 최고 기록!' : '';
  showToast(`🎣 ${sp.icon} ${sp.name}을(를) 낚았다! ${cm}cm${tag}`);
  renderSubBar(); saveGame();
}
// 머리 위로 물고기를 들어 올려 자랑 (1.8초)
function showCatchFish(pid, color, len, id) {
  const sp = id && typeof buildFishModel === 'function' ? FISH_LIST.find((f) => f.id === id) : null;
  if (sp) { // 수족관과 같은 물고기 모델 (actors/fish-models.js)
    const size = Math.min(1.5, Math.max(0.55, len)) * 1.15;
    const F = buildFishModel(sp, sp.id === 'squid' || sp.id === 'octopus' || sp.id === 'jellyfish' ? size * 1.3 : size, { glow: 0.12 });
    if (F.kind === 'long') F.root.scale.setScalar(sp.id === 'oarfish' ? 0.55 : 0.9);
    const g = new THREE.Group(); g.add(F.root);
    scene.add(g);
    catchShows.push({ g, pid, t: 0, F });
    return;
  }
  const g = new THREE.Group();
  const mat = makeMat(color);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 7), mat);
  body.scale.set(0.38, 0.62, 1);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.36, 5), mat);
  tail.rotation.x = -Math.PI / 2; tail.position.z = -0.62;
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), makeMat(0x1b1b1b));
  eye.position.set(0.16, 0.1, 0.32);
  g.add(body, tail, eye);
  g.scale.setScalar(Math.min(1.5, Math.max(0.55, len)));
  scene.add(g);
  catchShows.push({ g, pid, t: 0 });
}
function updateCatchShows(dt, elapsed) {
  for (let i = catchShows.length - 1; i >= 0; i--) {
    const c = catchShows[i], p = players[c.pid - 1];
    c.t += dt;
    if (!p || c.t > 1.8) { scene.remove(c.g); disposeGeometries(c.g); catchShows.splice(i, 1); continue; }
    const rise = Math.min(1, c.t / 0.35);
    c.g.position.set(p.x, groundHeightAt(p.x, p.z) + 1.6 + rise * 0.9 + Math.sin(elapsed * 8) * 0.05, p.z);
    c.g.rotation.set(0, p.rotY + Math.PI / 2, Math.sin(elapsed * 14) * 0.35); // 파닥파닥
    const F = c.F;
    if (F) { // 꼬리·지느러미도 파닥
      const w = elapsed * 16;
      if (F.parts.tail) { if (F.kind === 'squid') { const k = Math.max(0, Math.sin(w * 0.4)); F.parts.tail.scale.set(1 + k * 0.3, 1 + k * 0.3, 1 - k * 0.2); } else if (F.kind === 'flat') F.parts.tail.rotation.x = Math.sin(w) * 0.4; else F.parts.tail.rotation.y = Math.sin(w) * 0.6; }
      if (F.parts.segs) F.parts.segs.forEach((s, i) => { s.rotation.y = i ? Math.sin(w * 0.6 - i * 0.7) * 0.35 : 0; });
      F.parts.fins.forEach((fp, i) => { if (fp.userData.flap) fp.rotation.z = Math.sin(w * 0.5) * 0.4 * fp.userData.flap; else fp.rotation.y = Math.sin(w + i) * 0.5; });
    }
  }
}

// ---------------------------------------------------------------- 온라인 (방장 → 손님)
function fishNetPayload() {
  return state.fishEntities.map((f) => [+f.x.toFixed(2), +f.z.toFixed(2), +f.h.toFixed(2), f.species ? f.species.id : null, f.mode === 'gone' ? 0 : 1]);
}
function fishNetApply(arr) {
  arr.forEach((a, i) => {
    const f = state.fishEntities[i];
    if (!f) return;
    if (!f.net) { f.x = a[0]; f.z = a[1]; f.h = a[2]; }
    f.net = a;
    const sp = fishSpeciesById(a[3]);
    if (sp !== f.species) { f.species = sp; setFishLook(f); }
  });
}

// ---------------------------------------------------------------- 도감 창
function openDexModal() {
  const body = document.getElementById('dex-body');
  const zoneName = { river: '강', pond: '연못', mouth: '하구', ocean: '바다' };
  const sizeName = ['', '아주 작은', '작은', '중간', '큰', '아주 큰', '거대한'];
  const timeName = (s) => !s.time ? '하루 종일' : s.time.map((t) => ['낮', '노을', '밤'][t]).join('·');
  const got = FISH_LIST.filter((s) => state.fishDex[s.id] && state.fishDex[s.id].n > 0).length;
  body.innerHTML = '';
  dexTabsBar(body, openDexModal); // 물고기 · 곤충 탭 (systems/bugs.js)
  if (dexTab === 'flower') { renderFlowerDex(body); document.getElementById('dex-modal').classList.add('show'); return; } // 꽃 (systems/flowers.js)
  if (dexTab === 'bug' || dexTab === 'furn' || dexTab === 'cook') { if (dexTab === 'bug') renderBugDex(body); else if (dexTab === 'cook') renderCookDex(body); else renderCatalogDex(body); document.getElementById('dex-modal').classList.add('show'); return; }
  const head = document.createElement('div');
  head.className = 'dex-head';
  head.textContent = `${got} / ${FISH_LIST.length}종 · 그림자 크기와 사는 곳으로 어떤 물고기인지 짐작해 봐요`;
  body.appendChild(head);
  const grid = document.createElement('div');
  grid.className = 'dex-grid';
  FISH_LIST.forEach((s) => {
    const d = state.fishDex[s.id];
    const card = document.createElement('div');
    card.className = 'dex-card' + (d && d.n ? '' : ' unknown');
    const where = `${s.zones.map((z) => zoneName[z]).join('·')} · ${timeName(s)}${s.se ? ' · ' + s.se.map((x) => SEASON_NAMES[x]).join('·') : ''}${s.rain ? ' · 비 오는 날' : ''}`;
    const shadow = `${s.fin ? '지느러미가 보이는 ' : ''}${sizeName[s.cls]} 그림자`;
    const ico = document.createElement('div'); ico.className = 'dex-ico'; ico.textContent = d && d.n ? s.icon : '❔';
    const nm = document.createElement('div'); nm.className = 'dex-name'; nm.textContent = d && d.n ? s.name : '???';
    const info = document.createElement('div'); info.className = 'dex-info';
    info.textContent = d && d.n ? `최고 ${d.best}cm · ${d.n}마리 · ${s.price.toLocaleString()}벨` : shadow;
    const hint = document.createElement('div'); hint.className = 'dex-hint'; hint.textContent = where;
    card.append(ico, nm, info, hint);
    if (d && d.tag) { const tg = document.createElement('div'); tg.className = 'tag-line'; tg.textContent = '🏷️ ' + tagText(d.tag); card.appendChild(tg); }
    grid.appendChild(card);
  });
  body.appendChild(grid);
  document.getElementById('dex-modal').classList.add('show');
  SFX.ui();
}
function closeDexModal() { document.getElementById('dex-modal').classList.remove('show'); }

// ---------------------------------------------------------------- 쓰레기 · 보물
function landJunk(p, f, sp) {
  f.mode = 'gone'; f.lure = 0; f.respawn = FISH_RESPAWN[0] + Math.random() * FISH_RESPAWN[1];
  endFishing(p);
  playAnim(p, 'pose', 1.4, { side: 1 });
  if (sp.junk) {
    addHarvestItem(sp.id, sp.name, sp.icon, sp.price);
    setBubble(p.id, `${sp.icon} …`, 2);
    SFX.drop();
    netToastFor(p.id, `😅 ${sp.icon} ${sp.name}이(가) 걸렸네요…`);
    statInc('junk');
  } else {
    const r = Math.random();
    let got;
    if (r < 0.5) { const b = 1000 + Math.floor(Math.random() * 5) * 500; state.bells += b; got = `💰 ${b.toLocaleString()}벨`; }
    else if (r < 0.8) { for (let i = 0; i < 3; i++) addHarvestItem(RES.star.id, RES.star.name, RES.star.icon, RES.star.price); got = '⭐ 별의 조각 3개'; }
    else { const id = FOCUS_REWARD_FURN[Math.floor(Math.random() * FOCUS_REWARD_FURN.length)]; state.inventory.furniture[id] = (state.inventory.furniture[id] || 0) + 1; got = `${FURNITURE_CATALOG[id].icon} ${FURNITURE_CATALOG[id].name}(한정)`; }
    setBubble(p.id, '🧰✨', 2.4);
    SFX.catchFish();
    spawnBurst(p.x, groundHeightAt(p.x, p.z) + 2.2, p.z, 0xffd84a, 18);
    netToastFor(p.id, `🧰 보물 상자를 낚았다! ${got}`);
    islandLog(`🧰 ${p.id}P가 보물 상자를 낚았어요`);
    statInc('treasure');
    updateHUD();
  }
  renderSubBar(); saveGame();
}

// ---------------------------------------------------------------- 🪱 떡밥
const BAIT_ITEM = { id: 'bait', name: '떡밥', icon: '🪱', price: 80, desc: '물가에서 뿌리면 물고기가 모여요 · 드문 물고기도 잘 나와요' };
function baitWaterAhead(p) {
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const w = getWaterZoneNearby(p.x, p.z, fx, fz);
  return w ? { zone: w.zone, x: w.tx, z: w.tz } : null;
}
function useBait() {
  const pid = ACTIVE_PID, p = players[pid - 1];
  const it = state.inventory.harvest[BAIT_ITEM.id];
  if (!p || !it || it.count <= 0) return;
  const w = baitWaterAhead(p);
  if (!w) { netToastFor(pid, '🪱 물가에서 물을 바라보고 뿌려요'); return; }
  const cand = state.fishEntities.filter((f) => fishInZone(f, w.zone) && f.mode !== 'lured' && !players.some((q) => q.fishing && q.fishing.fish === f))
    .sort((a, b) => Math.hypot(a.x - w.x, a.z - w.z) - Math.hypot(b.x - w.x, b.z - w.z)).slice(0, 2);
  if (!cand.length) { netToastFor(pid, '🪱 이 물엔 물고기가 없어요'); return; }
  it.count -= 1;
  cand.forEach((f, i) => {
    let px = w.x, pz = w.z;
    for (let k = 0; k < 14; k++) { const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 1.2; const x = w.x + Math.cos(a) * r, z = w.z + Math.sin(a) * r; if (fishWaterOK(f, x, z)) { px = x; pz = z; break; } }
    if (!f.baitUntil) f.home0 = [f.hx, f.hz];
    f.hx = px; f.hz = pz; f.baitUntil = Date.now() + 90000;
    f.species = pickSpecies(f.zone, true); setFishLook(f);
    f.x = px + (i ? 0.6 : -0.6); f.z = pz; f.mode = 'idle'; f.lure = 0; f.pause = 0.5;
    f.h = Math.atan2(w.x - f.x, w.z - f.z);
  });
  p.swingTimer = 0.28;
  setBubble(p.id, '🪱', 1.2);
  for (let k = 0; k < 3; k++) setTimeout(() => spawnBurst(w.x + (Math.random() - 0.5), -0.2, w.z + (Math.random() - 0.5), 0xd9c9a0, 6), k * 160);
  SFX.water();
  netToastFor(pid, `🪱 떡밥을 뿌렸어요! 물고기 ${cand.length}마리가 모여들어요`);
  renderSubBar(); saveGame();
}
// 바라보는 물고기가 바뀌면 떡밥 효과도 끝 (idle 중에도 시간이 지나면 집으로)
function tickBaitHomes() {
  if (typeof isGuest === 'function' && isGuest()) return;
  const now = Date.now();
  state.fishEntities.forEach((f) => { if (f.baitUntil && now > f.baitUntil && f.mode === 'idle') { f.hx = f.home0[0]; f.hz = f.home0[1]; f.baitUntil = 0; } });
}

// ---------------------------------------------------------------- 진동 (찌를 물면)
function fishVib(p, pat) {
  if (isHost() && p.id === 2) { netFx({ k: 'vib', pat }); return; }
  if (isOnline() && p.id !== LOCAL_PID) return;
  try { if (navigator.vibrate) navigator.vibrate(pat); } catch (e) {}
}

// ---------------------------------------------------------------- 꾹 눌러 멀리 던지기
//  낚싯대를 들고 물 쪽을 보며 누르고 있으면 힘이 차오름 → 떼면 그만큼 멀리 (살짝 누르면 가까이)
const CAST = { on: null, t0: 0, power: 0, usedTouch: false };
const CAST_NEAR = 2.2, CAST_FAR = 6.8, CAST_FULL = 1.1; // 가까이·최대 거리, 꽉 차는 시간(초)
function castZoneAt(x, z) {
  if (z > 29.2 && !isOnPier(x, z)) return 'ocean';
  if (isInPond(x, z)) return 'pond';
  if (isInRiver(x, z) && !isOnBridge(x, z)) return 'river';
  return null;
}
// 힘(0~1)에 맞는 찌 자리: 그 거리부터 가까운 쪽으로 물을 찾음
function castTarget(p, power) {
  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const far = CAST_NEAR + (CAST_FAR - CAST_NEAR) * Math.max(0, Math.min(1, power || 0));
  for (let d = far; d >= 1.4; d -= 0.2) {
    const x = p.x + fx * d, z = p.z + fz * d, zone = castZoneAt(x, z);
    if (zone) return { zone, tx: x, tz: z };
  }
  return null;
}
function castCanCharge(p) {
  if (!p || p.fishing || p.sit || p.link) return false;
  if (document.querySelector('.modal-backdrop.show') || title.on) return false;
  const tool = withPid(p.id, () => state.tool);
  if (typeof headTarget === 'function' && headTarget(p) && typeof togetherPrompt === 'function' && togetherPrompt(p)) return true; // 꾹: 친구 머리에 몰래 얹기 (systems/wear.js)
  if (tool === 'fish') return !!castTarget(p, 1) || (typeof friendHookTarget === 'function' && !!friendHookTarget(p, 1)); // 친구 낚기 (systems/pranks.js)
  if (tool === 'none' && typeof beachGrabTarget === 'function' && beachGrabTarget(p)) return true; // 꾹: 해변 가구 줍기 (systems/beach-deco.js)
  if (tool === 'decor') return decorCanHold(p); // 꾹: 놓인 가구를 가방에 (systems/decor-place.js)
  return false;
}
function castFull() { return CAST.kind === 'decor' || CAST.kind === 'none' ? 0.5 : CAST.kind === 'hoe' ? 0.7 : CAST.kind === 'head' ? 0.55 : CAST_FULL; }
function castHoldStart(p) {
  if (CAST.on || !castCanCharge(p)) return false;
  CAST.on = p; CAST.t0 = performance.now(); CAST.power = 0;
  CAST.kind = typeof headTarget === 'function' && headTarget(p) && togetherPrompt(p) ? 'head' : withPid(p.id, () => state.tool);
  return true;
}
function castHoldEnd() {
  const p = CAST.on;
  if (!p) return false;
  const held = (performance.now() - CAST.t0) / 1000;
  CAST.on = null;
  castGaugeShow(false);
  p.castPower = CAST.kind === 'hoe' || CAST.kind === 'head' || CAST.kind === 'decor' || CAST.kind === 'none' ? (held >= castFull() ? 1 : 0) : held < 0.18 ? 0 : Math.min(1, held / CAST_FULL);
  performAction(p);
  p.castPower = 0;
  return true;
}
function tickCastCharge() {
  if (!CAST.on) return;
  const held = (performance.now() - CAST.t0) / 1000;
  if (held < 0.18) return;
  CAST.power = Math.min(1, held / castFull());
  castGaugeShow(true, CAST.power);
  if (CAST.power >= 1 && !CAST.buzzed) { CAST.buzzed = true; try { navigator.vibrate && navigator.vibrate(12); } catch (e) {} }
  if (CAST.power < 1) CAST.buzzed = false;
}
function castGaugeShow(on, v) {
  let el = document.getElementById('cast-gauge');
  if (!el) { el = document.createElement('div'); el.id = 'cast-gauge'; el.innerHTML = '<span class="cg-l">🎣</span><div class="cg-track"><i></i></div>'; document.getElementById('game-wrap').appendChild(el); }
  el.classList.toggle('show', !!on);
  if (on) { el.querySelector('i').style.width = Math.round(v * 100) + '%'; el.classList.toggle('full', v >= 1); el.querySelector('.cg-l').textContent = CAST.kind === 'decor' ? '🎒' : CAST.kind === 'none' ? '✋' : CAST.kind === 'hoe' ? '⛏️' : CAST.kind === 'head' ? '🤫' : '🎣'; }
}
