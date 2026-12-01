// ============================================================================
// [섬 소리] 물소리 · 장작 소리 · 새 · 풀벌레 · 빗소리 (파일 없이 Web Audio로 만듦)
//  - 화면 가운데(카메라가 보는 곳)에서 가까울수록 크게
//    🏞️ 강 · 숲 개울   💦 폭포   🌊 파도(바닷가)   ⛲ 분수   🔥 모닥불·벽난로(실내 포함)
//    🌧️ 비 (실내에선 작게)   🐦 낮 새소리   🦗 밤 풀벌레(겨울 제외)
//  - 설정의 '자연 소리' 볼륨 · 전체 소리 끄기 · 다른 탭으로 가면 조용히
// ============================================================================
const AMB = { ctx: null, bus: null, ready: false, tryT: 0, t: 0, popAcc: 0, birdT: 3, bugT: 2, lp: null };

function ambNoise(ctx, sec, brown) {
  const n = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.random() * 2 - 1;
    if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w;
  }
  // 이음매가 튀지 않게 양 끝을 살짝 겹침
  const f = Math.min(2000, n >> 3);
  for (let i = 0; i < f; i++) { const k = i / f; d[i] = d[i] * k + d[n - f + i] * (1 - k); }
  return buf;
}
// 끝없이 도는 소리 한 줄: 소리원 → 필터들 → 볼륨 → (실내용 먹먹 필터) → 버스
function ambLoop(buf, filters, dry) {
  const c = AMB.ctx;
  const src = c.createBufferSource(); src.buffer = buf; src.loop = true;
  src.loopStart = 0; src.playbackRate.value = 0.97 + Math.random() * 0.06;
  let node = src;
  const fl = filters.map(([type, freq, q]) => { const f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; if (q) f.Q.value = q; node.connect(f); node = f; return f; });
  const g = c.createGain(); g.gain.value = 0; node.connect(g); g.connect(dry ? AMB.bus : AMB.lp);
  src.start(c.currentTime + Math.random() * 0.5);
  return { g, fl };
}

function ambInit(c) {
  AMB.ctx = c;
  AMB.bus = c.createGain(); AMB.bus.gain.value = 0;
  AMB.bus.connect(SFX.ambOut());
  AMB.lp = c.createBiquadFilter(); AMB.lp.type = 'lowpass'; AMB.lp.frequency.value = 20000; // 실내에선 바깥 소리를 먹먹하게
  AMB.lp.connect(AMB.bus);
  const W = ambNoise(c, 3, false), B = ambNoise(c, 4, true);
  AMB.white = W; AMB.brown = B;
  AMB.S = {
    river: ambLoop(W, [['bandpass', 760, 0.55], ['lowpass', 2400]]),
    river2: ambLoop(B, [['lowpass', 520]]),
    falls: ambLoop(B, [['lowpass', 1100], ['highpass', 60]]),
    fallsHiss: ambLoop(W, [['bandpass', 1900, 0.7]]),
    waves: ambLoop(B, [['lowpass', 480]]),
    foam: ambLoop(W, [['highpass', 2300], ['lowpass', 7000]]),
    fountain: ambLoop(W, [['bandpass', 2600, 1.1]]),
    fire: ambLoop(B, [['lowpass', 240]], true), // 불은 실내에서도 또렷하게
    rain: ambLoop(W, [['highpass', 1300], ['lowpass', 7500]]),
  };
  AMB.ready = true;
}

// ---------------------------------------------------------------- 거리
const ambW = (d, R) => { const k = Math.max(0, 1 - d / R); return k * k; };
function ambRiverDist(x, z) {
  if (typeof riverCenterX !== 'function') return 99;
  const zz = Math.max(-37.5, Math.min(30.2, z));
  return Math.max(0, Math.abs(x - riverCenterX(zz)) - riverHalfWidth(zz)) + Math.abs(z - zz);
}
function ambStreamDist(x, z) {
  if (typeof FOREST_STREAM === 'undefined' || !inForest(x, z)) return 99;
  const lx = x - FOREST_ORIGIN.x, lz = z - FOREST_ORIGIN.z;
  let best = 99;
  for (let i = 0; i < FOREST_STREAM.length - 1; i++) {
    const [ax, az] = FOREST_STREAM[i], [bx, bz] = FOREST_STREAM[i + 1];
    const vx = bx - ax, vz = bz - az, t = Math.max(0, Math.min(1, ((lx - ax) * vx + (lz - az) * vz) / (vx * vx + vz * vz)));
    best = Math.min(best, Math.hypot(lx - ax - vx * t, lz - az - vz * t) - 1.1);
  }
  const P = FOREST_POND;
  best = Math.min(best, Math.hypot((lx - P.x) / P.rx, (lz - P.z) / P.rz) * P.rx - P.rx);
  return Math.max(0, best);
}

// ---------------------------------------------------------------- 짧은 소리 (탁탁 · 짹짹 · 찌르르)
function ambPan(node, pan, dry) {
  const c = AMB.ctx, dest = dry ? AMB.bus : AMB.lp;
  if (!c.createStereoPanner) { node.connect(dest); return; }
  const p = c.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(dest);
}
function ambPop(vol) { // 장작 타닥
  const c = AMB.ctx, t = c.currentTime;
  const s = c.createBufferSource(); s.buffer = AMB.white; s.playbackRate.value = 0.8 + Math.random() * 0.8;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1200 + Math.random() * 3200; f.Q.value = 1.4;
  const g = c.createGain(); const dur = 0.012 + Math.random() * 0.035;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * (0.4 + Math.random() * 0.8), t + 0.002); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
  s.connect(f); f.connect(g); ambPan(g, (Math.random() - 0.5) * 0.5, true);
  s.start(t, Math.random() * 2, dur + 0.02);
}
function ambChirp(vol, night) {
  const c = AMB.ctx, t0 = c.currentTime, pan = (Math.random() - 0.5) * 1.4;
  const out = c.createGain(); out.gain.value = vol; ambPan(out, pan);
  if (night) { // 귀뚜라미: 같은 높이로 찌르르 3~4번
    const f = 4300 + Math.random() * 600, n = 3 + (Math.random() * 2 | 0);
    for (let i = 0; i < n; i++) {
      const o = c.createOscillator(), g = c.createGain(), t = t0 + i * 0.075;
      o.type = 'sine'; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.008); g.gain.linearRampToValueAtTime(0, t + 0.045);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.06);
    }
    return;
  }
  // 새: 위로 휙 올라가는 짧은 소리 2~4번
  const base = 2300 + Math.random() * 1400, n = 2 + (Math.random() * 3 | 0);
  for (let i = 0; i < n; i++) {
    const o = c.createOscillator(), g = c.createGain(), t = t0 + i * (0.11 + Math.random() * 0.06);
    const f0 = base * (0.9 + Math.random() * 0.25);
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * (1.25 + Math.random() * 0.3), t + 0.07);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.1);
  }
}

// ---------------------------------------------------------------- 매 프레임
function tickAmbience(dt) {
  AMB.t += dt;
  if (!AMB.ready) {
    if (SFX.isMuted() || title.on) return;
    AMB.tryT -= dt;
    if (AMB.tryT > 0) return;
    AMB.tryT = 1;
    const c = SFX.audioCtx(); // 처음 누른 뒤에야 소리가 켜짐 (브라우저 규칙)
    if (c && c.state === 'running') ambInit(c);
    return;
  }
  const c = AMB.ctx, now = c.currentTime;
  const off = SFX.isMuted() || title.on || document.hidden;
  AMB.bus.gain.setTargetAtTime(off ? 0 : 1, now, 0.3);
  if (off) return;

  const L = camTargetUniform.value, x = L.x, z = L.z;
  const inside = !!(state.insideHouse || state.insideShop || state.insideMuseum);
  const outTown = !inside && !inForest(x, z);
  const forest = !inside && inForest(x, z);
  const set = (k, v) => AMB.S[k].g.gain.setTargetAtTime(v, now, 0.35);
  const T = AMB.t;

  // 🏞️ 강 · 개울 (살랑살랑 크기가 오르내림)
  const riv = Math.max(outTown ? ambW(ambRiverDist(x, z), 9) : 0, forest ? ambW(ambStreamDist(x, z), 8) * 0.8 : 0);
  const ripple = 0.85 + 0.15 * Math.sin(T * 0.9) * Math.sin(T * 0.37 + 1);
  set('river', riv * 0.09 * ripple); set('river2', riv * 0.05);
  AMB.S.river.fl[0].frequency.setTargetAtTime(720 + Math.sin(T * 0.53) * 120, now, 0.5);
  // 💦 폭포
  const fall = outTown && typeof riverCenterX === 'function' ? ambW(Math.hypot(x - riverCenterX(-37.5), z + 36.4), 17) : 0;
  set('falls', fall * 0.2); set('fallsHiss', fall * 0.05);
  // 🌊 파도: 7초쯤마다 밀려왔다 빠짐
  const sea = outTown ? ambW(Math.max(0, 28.5 - z), 15) : 0;
  const sw = Math.pow(Math.sin(T * Math.PI / 7.2), 2);
  set('waves', sea * (0.05 + 0.13 * sw)); set('foam', sea * 0.045 * Math.pow(sw, 3));
  // ⛲ 분수
  const fo = outTown && PLAZA.fx ? ambW(Math.hypot(x - PLAZA.fx.position.x, z - PLAZA.fx.position.z), 8) : 0;
  set('fountain', fo * (0.035 + Math.random() * 0.008));
  // 🔥 모닥불 · 벽난로 (가장 가까운 불)
  let fd = 99;
  if (typeof fireSpots === 'function') fireSpots().forEach((f) => { fd = Math.min(fd, Math.hypot(f.x - x, f.z - z)); });
  const fire = ambW(fd, 7);
  set('fire', fire * 0.07);
  if (fire > 0.01) {
    AMB.popAcc += dt * (3 + Math.random() * 6) * fire;
    while (AMB.popAcc >= 1) { AMB.popAcc -= 1; ambPop(0.11 * fire + 0.02); }
  } else AMB.popAcc = 0;
  // 🌧️ 비 (안에선 작게 + 먹먹하게)
  const rain = typeof isRainingNow === 'function' && isRainingNow();
  set('rain', rain ? (inside ? 0.025 : 0.07) : 0);
  AMB.lp.frequency.setTargetAtTime(inside ? 900 : 20000, now, 0.3);
  // 🐦 낮 새 · 🦗 밤 풀벌레
  const winter = typeof landscapeSeason === 'function' && landscapeSeason() === 3;
  if (!inside && !rain) {
    const ti = state.timeIndex;
    if (ti !== 2) {
      AMB.birdT -= dt * (forest ? 1.8 : 1) * (winter ? 0.4 : 1) * (ti === 1 ? 0.6 : 1);
      if (AMB.birdT <= 0) { AMB.birdT = 3 + Math.random() * 7; ambChirp(forest ? 0.03 : 0.022, false); }
    } else if (!winter) {
      AMB.bugT -= dt * (forest ? 1.6 : 1);
      if (AMB.bugT <= 0) { AMB.bugT = 0.6 + Math.random() * 2.2; ambChirp(0.012, true); }
    }
  }
}
