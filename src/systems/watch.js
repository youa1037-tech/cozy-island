// ============================================================================
// [같이 보기] TV · 야외 빔프로젝터로 유튜브를 함께 보기
//
//  - 깃허브 페이지처럼 일반 웹 주소에서 열면: 유튜브 플레이어를 화면 속 TV·스크린 위치에 겹쳐 띄움
//    (멀어지면 소리가 작아지고, '크게 보기'로 화면 가운데에 크게)
//  - 아티팩트(claude.ai) 안에서는 다른 사이트 플레이어를 넣을 수 없어서
//    '유튜브에서 열기' 링크로 같은 시점(t=초)을 맞춰 줌
//  - 함께 보는 상태 state.watch는 방장이 정하고 온라인 스냅샷으로 손님에게 감
//    { on, vid, playing, pos(초), setAt(방장 시각), rev, where('out'|'1P'|'2P'), fx, fz }
//    재생 중엔 방장이 5초마다 기준점을 다시 잡아 손님 쪽 오차가 쌓이지 않게 함
// ============================================================================
const WATCH_CAN_EMBED = !(window.claude && typeof window.claude.use === 'function') && /^https?:$/.test(location.protocol);
const W = { player: null, ready: false, apiLoading: false, vidLoaded: '', suppress: 0, hadPlayed: false, recvAt: 0, recvRev: -1,
  syncT: 0, big: false, el: null, card: null, panelScreen: null, lastVol: -1, mat: null };
function watchState() {
  if (!state.watch || typeof state.watch !== 'object') state.watch = { on: false, vid: '', playing: false, pos: 0, setAt: 0, rev: 0, where: 'out', fx: 0, fz: 0 };
  return state.watch;
}
// 유튜브 주소에서 영상 id와 시작 초 뽑기
function parseYouTube(text) {
  const s = String(text || '').trim();
  let m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/.exec(s);
  if (!m && /^[A-Za-z0-9_-]{11}$/.test(s)) m = [s, s];
  if (!m) return null;
  const t = /[?&#]t=(\d+h)?(\d+m)?(\d+)s?/.exec(s);
  const start = t ? (parseInt(t[1] || '0', 10) * 3600 + parseInt(t[2] || '0', 10) * 60 + parseInt(t[3] || '0', 10)) : 0;
  return { vid: m[1], start };
}
function watchExpected() {
  const S = watchState();
  if (!S.playing) return S.pos;
  const base = isGuest() ? W.recvAt : S.setAt;
  return S.pos + Math.max(0, (Date.now() - base) / 1000);
}
function fmtSec(t) { t = Math.max(0, Math.floor(t)); const m = Math.floor(t / 60), s = t % 60; return (m >= 60 ? Math.floor(m / 60) + ':' + String(m % 60).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); }

// ---------------------------------------------------------------- 화면이 달린 가구 찾기
function watchLocKey() { return state.insideHouse || (state.insideMuseum || state.insideShop ? '' : 'out'); }
function watchScreensHere() {
  const out = [];
  const add = (f, where, fx, fz) => {
    if (!f.mesh || (f.type !== 'tv' && f.type !== 'projector')) return;
    let scr = null;
    f.mesh.traverse((o) => { if (o.userData && o.userData.watchScreen) scr = o; });
    if (scr) out.push({ f, where, fx, fz, scr, mesh: f.mesh });
  };
  if (state.insideHouse) (state.houses[state.insideHouse].furniture || []).forEach((f) => add(f, state.insideHouse, f.x, f.z));
  else if (!state.insideMuseum && !state.insideShop) state.placedFurniture.forEach((f) => add(f, 'out', f.x, f.z));
  return out;
}
function watchActiveScreen() {
  const S = watchState();
  if (!S.on || S.where !== watchLocKey()) return null;
  return watchScreensHere().find((s) => Math.abs(s.fx - S.fx) < 0.05 && Math.abs(s.fz - S.fz) < 0.05) || null;
}
function watchNearScreen(p) {
  if (state.tool === 'decor') return null; // 가구를 든 상태에선 회수가 먼저
  let best = null, bd = 2.8;
  watchScreensHere().forEach((s) => {
    const wx = state.insideHouse ? INTERIOR_ORIGIN.x + s.fx : s.fx, wz = state.insideHouse ? INTERIOR_ORIGIN.z + s.fz : s.fz;
    const d = dist2D(p.x, p.z, wx, wz);
    if (d < bd) { bd = d; best = s; }
  });
  return best;
}
function watchPrompt(p) {
  const s = watchNearScreen(p);
  if (!s) return '';
  return `${s.f.type === 'projector' ? '📽️' : '📺'} ${watchState().on ? '같이 보는 중 · 리모컨' : '유튜브 같이 보기'}`;
}
function tryWatchAction(p) {
  const s = watchNearScreen(p);
  if (!s) return false;
  openWatchModal(s);
  return true;
}

// ---------------------------------------------------------------- 명령 (방장이 실행, 손님은 부탁)
function watchCmd(cmd, a) {
  if (isGuest()) { netRpc('watch', [cmd, a || {}]); return; }
  watchApply(cmd, a || {});
}
function watchApply(cmd, a) {
  const S = watchState(), now = Date.now();
  const num = (v) => (typeof v === 'number' && isFinite(v) ? Math.max(0, v) : 0);
  if (cmd === 'start') {
    if (!/^[A-Za-z0-9_-]{11}$/.test(a.vid || '')) return;
    Object.assign(S, { on: true, vid: a.vid, playing: true, pos: num(a.start), setAt: now, where: String(a.where || 'out'), fx: +a.fx || 0, fz: +a.fz || 0 });
    showToast('📺 같이 보기를 틀었어요!');
  } else if (!S.on) return;
  else if (cmd === 'play') Object.assign(S, { playing: true, pos: num(a.pos), setAt: now });
  else if (cmd === 'pause') Object.assign(S, { playing: false, pos: num(a.pos), setAt: now });
  else if (cmd === 'seek') Object.assign(S, { pos: num(a.pos), setAt: now });
  else if (cmd === 'stop') { S.on = false; S.playing = false; showToast('📺 같이 보기를 껐어요'); }
  S.rev += 1;
  if (typeof netSendSnapshot === 'function' && isHost()) netSendSnapshot(false);
  renderWatchModal();
}
// 손님: 스냅샷으로 받은 상태 (rev가 바뀌었을 때만 받은 시각을 기준점으로)
function watchOnSnapshot(w) {
  if (!w || w.rev === W.recvRev) return;
  W.recvRev = w.rev; W.recvAt = Date.now();
  state.watch = Object.assign({}, w);
  renderWatchModal();
}

// ---------------------------------------------------------------- 유튜브 플레이어 (일반 웹 주소에서만)
function watchLoadApi() {
  if (!WATCH_CAN_EMBED || W.apiLoading) return;
  W.apiLoading = true;
  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => { if (prev) prev(); watchCreatePlayer(); };
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { W.apiLoading = false; showToast('유튜브를 불러오지 못했어요. 인터넷 연결을 확인해 주세요'); };
  document.head.appendChild(s);
}
function watchCreatePlayer() {
  if (W.player || !window.YT || !YT.Player) return;
  const S = watchState();
  W.player = new YT.Player('yt-player', {
    width: '100%', height: '100%', videoId: S.vid || undefined,
    playerVars: { autoplay: 1, playsinline: 1, rel: 0, start: Math.floor(watchExpected()) },
    events: {
      onReady: () => { W.ready = true; W.vidLoaded = S.vid; watchSuppress(); },
      onStateChange: watchOnPlayerState
    }
  });
}
function watchSuppress() { W.suppress = Date.now() + 1500; }
// 유튜브 화면 속 버튼으로 재생·멈춤·건너뛰기를 하면 둘 다에게 반영
function watchOnPlayerState(e) {
  if (!W.ready || Date.now() < W.suppress) return;
  const S = watchState();
  if (!S.on) return;
  const cur = W.player.getCurrentTime();
  if (e.data === YT.PlayerState.PLAYING) {
    if (!S.playing) watchCmd('play', { pos: cur });
    else if (W.hadPlayed && Math.abs(cur - watchExpected()) > 2.5) watchCmd('seek', { pos: cur });
  } else if (e.data === YT.PlayerState.PAUSED || e.data === YT.PlayerState.ENDED) {
    if (S.playing) watchCmd('pause', { pos: cur });
  }
}
function watchSyncPlayer() {
  const S = watchState(), P = W.player;
  if (!P || !W.ready) return;
  if (!S.on) {
    if (P.getPlayerState && P.getPlayerState() === YT.PlayerState.PLAYING) { watchSuppress(); P.pauseVideo(); }
    return;
  }
  const want = watchExpected();
  if (W.vidLoaded !== S.vid) {
    watchSuppress(); W.hadPlayed = false; W.vidLoaded = S.vid;
    if (S.playing) P.loadVideoById({ videoId: S.vid, startSeconds: want }); else P.cueVideoById({ videoId: S.vid, startSeconds: want });
    return;
  }
  const st = P.getPlayerState(), cur = P.getCurrentTime() || 0;
  if (S.playing) {
    if (st !== YT.PlayerState.PLAYING && st !== YT.PlayerState.BUFFERING) { watchSuppress(); P.playVideo(); }
    if (Math.abs(cur - want) > 1.5) { watchSuppress(); P.seekTo(want, true); }
    else if (st === YT.PlayerState.PLAYING) W.hadPlayed = true;
  } else {
    if (st === YT.PlayerState.PLAYING) { watchSuppress(); P.pauseVideo(); }
    if (Math.abs(cur - want) > 1.5) { watchSuppress(); P.seekTo(want, true); }
  }
}

// ---------------------------------------------------------------- 매 프레임: 화면 위치에 겹치기 · 거리에 따른 소리
const _wv = new THREE.Vector3();
function watchProject(v) {
  const dzc = v.z - camTargetUniform.value.z;
  v.y -= curveUniform.value * 0.0072 * dzc * dzc;
  v.project(camera);
  const cv = renderer.domElement.getBoundingClientRect();
  return [(v.x * 0.5 + 0.5) * cv.width + cv.left, (-v.y * 0.5 + 0.5) * cv.height + cv.top, v.z < 1];
}
function watchScreenMat() {
  if (W.mat) return W.mat;
  const c = document.createElement('canvas'); c.width = 256; c.height = 144;
  const x = c.getContext('2d');
  x.fillStyle = '#14181f'; x.fillRect(0, 0, 256, 144);
  x.fillStyle = '#ff4b4b'; x.beginPath(); x.roundRect ? x.roundRect(98, 47, 60, 42, 10) : x.rect(98, 47, 60, 42); x.fill();
  x.fillStyle = '#fff'; x.beginPath(); x.moveTo(121, 57); x.lineTo(121, 79); x.lineTo(140, 68); x.closePath(); x.fill();
  x.font = 'bold 16px sans-serif'; x.textAlign = 'center'; x.fillText('같이 보는 중', 128, 118);
  W.mat = applyCurveShader(new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c) }));
  return W.mat;
}
function tickWatch(dt) {
  const S = watchState();
  // 방장: 재생 중엔 5초마다 기준점 다시 잡기
  if (!isGuest() && S.on && S.playing && Date.now() - S.setAt > 5000) { S.pos = watchExpected(); S.setAt = Date.now(); S.rev += 1; }
  // 3D 화면: 같이 보는 가구만 '재생 중' 화면, 빔프로젝터는 빛줄기
  watchScreensHere().forEach((s) => {
    const live = S.on && S.where === s.where && Math.abs(s.fx - S.fx) < 0.05 && Math.abs(s.fz - S.fz) < 0.05;
    if (!s.scr.userData.origMat) s.scr.userData.origMat = s.scr.material;
    s.scr.material = live ? watchScreenMat() : s.scr.userData.origMat;
    s.mesh.traverse((o) => { if (o.userData && o.userData.beam) o.visible = live && S.playing; });
  });
  if (!W.el) return;
  const scr = S.on ? watchActiveScreen() : null;
  const modal = !!document.querySelector('.modal-backdrop.show');
  let show = !!scr && !title.on, vol = 0;
  if (show) {
    const p = players[(isOnline() ? LOCAL_PID : 1) - 1];
    const wp = scr.scr.getWorldPosition(_wv);
    const d = p ? dist2D(p.x, p.z, wp.x, wp.z) : 0;
    vol = Math.round(Math.max(0, Math.min(1, (18 - d) / 12)) * 70);
    if (W.big) {
      const w = Math.min(window.innerWidth * 0.86, (window.innerHeight * 0.7) * 16 / 9);
      Object.assign(W.el.style, { left: (window.innerWidth - w) / 2 + 'px', top: Math.max(12, (window.innerHeight - w * 9 / 16) / 2) + 'px', width: w + 'px', height: w * 9 / 16 + 'px' });
    } else {
      const U = scr.scr.userData.watchScreen;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, vis = true;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy]) => {
        _wv.set(sx * U.w / 2, sy * U.h / 2, U.front);
        scr.scr.localToWorld(_wv);
        const [px, py, ok] = watchProject(_wv);
        if (!ok) vis = false;
        x0 = Math.min(x0, px); y0 = Math.min(y0, py); x1 = Math.max(x1, px); y1 = Math.max(y1, py);
      });
      show = vis && x1 > 0 && y1 > 0 && x0 < window.innerWidth && y0 < window.innerHeight && x1 - x0 > 24;
      if (show) {
        // 너무 작게 보이면 화면 가운데를 기준으로 최소 260px(16:9)까지 키움
        let w = x1 - x0, h = y1 - y0;
        const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        if (w < 260) { w = 260; h = Math.max(h, w * 9 / 16); }
        Object.assign(W.el.style, { left: (cx - w / 2) + 'px', top: (cy - h / 2) + 'px', width: w + 'px', height: h + 'px' });
      }
    }
  }
  W.el.style.display = show && !modal ? 'block' : 'none';
  W.el.classList.toggle('big', W.big);
  if (WATCH_CAN_EMBED) {
    if (S.on && !W.player) watchLoadApi();
    W.syncT -= dt;
    if (W.syncT <= 0) { W.syncT = 0.5; watchSyncPlayer(); }
    const v = show ? vol || 8 : 0; // 화면이 안 보이면(다른 건물 등) 소리 끔
    if (W.ready && v !== W.lastVol) { W.lastVol = v; if (v) { W.player.unMute(); W.player.setVolume(v); } else W.player.mute(); }
  } else if (show) {
    // 아티팩트: 같은 시점의 유튜브 링크
    W.syncT -= dt;
    if (W.syncT <= 0) {
      W.syncT = 1;
      const t = Math.floor(watchExpected());
      W.card.href = `https://www.youtube.com/watch?v=${encodeURIComponent(S.vid)}&t=${t}s`;
      W.card.textContent = `▶ 유튜브에서 같이 보기 · ${fmtSec(t)}${S.playing ? '' : ' (멈춤)'}`;
    }
  }
}

// ---------------------------------------------------------------- 리모컨 창
function openWatchModal(s) {
  W.panelScreen = s;
  document.getElementById('watch-modal').classList.add('show');
  renderWatchModal();
  SFX.ui();
}
function closeWatchModal() { document.getElementById('watch-modal').classList.remove('show'); }
function renderWatchModal() {
  const body = document.getElementById('watch-body');
  if (!body || !document.getElementById('watch-modal').classList.contains('show')) return;
  const S = watchState(), s = W.panelScreen;
  body.innerHTML = '';
  const p = (txt, cls) => { const d = document.createElement('div'); d.className = cls || 'focus-hint'; d.textContent = txt; body.appendChild(d); return d; };
  const row = () => { const d = document.createElement('div'); d.className = 'focus-row'; body.appendChild(d); return d; };
  const here = s && S.on && S.where === s.where && Math.abs(s.fx - S.fx) < 0.05 && Math.abs(s.fz - S.fz) < 0.05;
  if (S.on) {
    p(here ? `${S.playing ? '▶ 재생 중' : '⏸ 멈춤'} · ${fmtSec(watchExpected())}` : '📺 다른 화면에서 같이 보는 중이에요', 'focus-big');
    const r = row();
    if (here) {
      r.appendChild(focusBtn(S.playing ? '⏸ 멈춤' : '▶ 재생', 'primary', () => watchCmd(S.playing ? 'pause' : 'play', { pos: watchExpected() })));
      r.appendChild(focusBtn('⏪ 10초', '', () => watchCmd('seek', { pos: Math.max(0, watchExpected() - 10) })));
      r.appendChild(focusBtn('10초 ⏩', '', () => watchCmd('seek', { pos: watchExpected() + 10 })));
      if (WATCH_CAN_EMBED) r.appendChild(focusBtn(W.big ? '🔳 원래 크기로' : '🔲 크게 보기', '', () => { W.big = !W.big; renderWatchModal(); }));
    }
    r.appendChild(focusBtn('⏹ 끄기', 'warn', () => watchCmd('stop')));
  }
  // 새 영상 틀기
  const head = document.createElement('div'); head.className = 'focus-h'; head.textContent = S.on ? '다른 영상으로 바꾸기' : '유튜브 링크를 붙여 넣어 주세요'; body.appendChild(head);
  const form = document.createElement('form'); form.className = 'focus-row';
  const inp = document.createElement('input'); inp.type = 'url'; inp.className = 'focus-input'; inp.placeholder = 'https://youtu.be/...';
  const go = focusBtn('📺 틀기', 'primary', () => {}); go.type = 'submit';
  form.append(inp, go);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const y = parseYouTube(inp.value);
    if (!y) { showToast('유튜브 영상 주소를 확인해 주세요'); return; }
    if (!s) return;
    watchCmd('start', { vid: y.vid, start: y.start, where: s.where, fx: s.fx, fz: s.fz });
    if (WATCH_CAN_EMBED) watchLoadApi();
    closeWatchModal();
  });
  body.appendChild(form);
  if (WATCH_CAN_EMBED) p('둘 다 같은 장면을 봐요. 유튜브 화면 속 버튼으로 멈추거나 건너뛰어도 같이 맞춰져요. 화면에서 멀어지면 소리가 작아져요.');
  else p('이 페이지(claude.ai 아티팩트)에서는 유튜브 화면을 섬 안에 넣을 수 없어요. 대신 TV 위에 뜨는 링크를 누르면 둘 다 같은 시점의 유튜브가 열려요. 깃허브 페이지판에서 열면 TV 화면에 바로 나와요.');
}

// 테스트 선물: 같이 보기를 바로 해 볼 수 있게 1P·2P 주머니에 TV와 빔프로젝터를 한 번 넣어 줌
function grantWatchTestKit() {
  if (state.watchKit || (typeof isGuest === 'function' && isGuest())) return;
  state.watchKit = 1;
  [1, 2].forEach((pid) => withPid(pid, () => {
    const F = state.inventory.furniture;
    F.tv = (F.tv || 0) + 1;
    F.projector = (F.projector || 0) + 1;
  }));
  showToast('🎁 테스트 선물! 레트로 TV와 야외 빔프로젝터를 주머니에 넣어 뒀어요. 꺼내서 놓고 앞에서 E를 눌러 보세요');
  renderSubBar(); saveGame();
}

function bindWatchUI() {
  W.el = document.getElementById('watch-overlay');
  W.card = document.getElementById('watch-card');
  if (WATCH_CAN_EMBED) W.card.style.display = 'none'; else document.getElementById('yt-player').style.display = 'none';
  document.getElementById('btn-close-watch').addEventListener('click', closeWatchModal);
}
