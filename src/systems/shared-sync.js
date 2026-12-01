// ============================================================================
// [같이 쓰는 것] 공유 할 일 · 액자 그림 가볍게 나누기
//
//  💞 둘이 같이 할 일 (집중 창 맨 위): 둘 다 보고 · 추가 · 체크 · 지우기 (12개까지)
//     - 상대가 체크하면 "2P가 ○○ 끝냈어요!" · 모두 끝내면 하트 + 호감도 + 섬 일지
//     - 다음 날(실제 날짜)이 되면 끝낸 것은 정리됨
//  🖼️ 액자 그림: 내가 건 그림을 64×48 도트 PNG(몇 KB)로 줄여 섬에 올림 → 상대 화면에서도
//     내 집 액자에 보임 (내 화면에선 원래 그림·GIF 그대로)
//  저장·온라인: state.together.stodo = [{id, t, by, done, db, d}] · state.together.poster = {pid: dataURL}
//  손님: rpc 'stodo' · 'poster'
// ============================================================================
const SSYNC = { seen: {}, inited: false, posterTex: {}, posterSent: '', t: 0 };
const STODO_MAX = 12;
function stodoArr() { const T = tgObj(); if (!Array.isArray(T.stodo)) T.stodo = []; return T.stodo; }
function myPid() { return isOnline() ? LOCAL_PID : (typeof focusLocalPid === 'function' ? focusLocalPid() : 1); }

// ---------------------------------------------------------------- 공유 할 일 (방장에서 실행)
function stodoOp(pid, op, id, text) {
  const A = stodoArr();
  if (op === 'add') {
    text = String(text || '').trim().slice(0, 40);
    if (!text || A.length >= STODO_MAX) return;
    A.push({ id: Date.now().toString(36) + Math.floor(Math.random() * 1e3), t: text, by: pid, done: false, d: dayKey(virtualNow()) });
  } else if (op === 'toggle') {
    const it = A.find((x) => x.id === id); if (!it) return;
    it.done = !it.done; it.db = it.done ? pid : 0;
    if (it.done && A.every((x) => x.done) && A.length >= 2) {
      players.forEach((q) => { if (q && q.visible) spawnHeartBurst(q, 6); });
      if (typeof addBond === 'function') addBond('play', 3, 6);
      islandLog(`💞 둘이 같이 할 일 ${A.length}개를 모두 끝냈어요`);
      toastBoth(`💞 둘이 같이 할 일 ${A.length}개를 모두 끝냈어요!`);
    }
  } else if (op === 'del') {
    const i = A.findIndex((x) => x.id === id); if (i >= 0) A.splice(i, 1);
  }
  saveGame();
  if (document.getElementById('focus-modal').classList.contains('show')) renderFocusUI();
}
function stodoSection(sec) {
  const box = sec('💞 둘이 같이 할 일');
  const me = myPid();
  const form = document.createElement('form'); form.className = 'focus-row';
  const inp = document.createElement('input'); inp.type = 'text'; inp.maxLength = 40; inp.placeholder = '예: 오늘 둘 다 2시간 공부'; inp.className = 'focus-input';
  inp.addEventListener('keydown', (e) => e.stopPropagation());
  form.append(inp, focusBtn('추가', '', () => {}));
  form.lastChild.type = 'submit';
  form.addEventListener('submit', (e) => { e.preventDefault(); ACTIVE_PID = me; stodoOp(me, 'add', '', inp.value); });
  const ul = document.createElement('ul'); ul.className = 'focus-todos stodo';
  const A = stodoArr();
  if (!A.length) { const li = document.createElement('li'); li.className = 'empty'; li.textContent = '같이 끝낼 목표를 적어 봐요 · 상대 화면에도 보여요'; ul.appendChild(li); }
  A.forEach((t) => {
    const li = document.createElement('li'); if (t.done) li.className = 'done';
    const cb = document.createElement('button'); cb.type = 'button'; cb.className = 'todo-check'; cb.textContent = t.done ? '☑' : '☐';
    cb.addEventListener('click', () => { ACTIVE_PID = me; stodoOp(me, 'toggle', t.id); });
    const sp = document.createElement('span'); sp.textContent = t.t;
    const who = document.createElement('small'); who.className = 'stodo-who' + (t.by === 2 ? ' p2' : ''); who.textContent = t.done ? `${t.db}P✓` : `${t.by}P`;
    const x = document.createElement('button'); x.type = 'button'; x.className = 'todo-del'; x.textContent = '✕'; x.addEventListener('click', () => { ACTIVE_PID = me; stodoOp(me, 'del', t.id); });
    li.append(cb, sp, who, x);
    ul.appendChild(li);
  });
  box.append(form, ul);
}
// 상대가 바꾼 것 알려 주기 · 하루 지나면 끝낸 것 정리
function stodoWatch() {
  const A = stodoArr(), me = myPid(), today = dayKey(virtualNow());
  if (!(typeof isGuest === 'function' && isGuest())) {
    const old = A.filter((x) => x.done && x.d !== today);
    if (old.length) { old.forEach((x) => A.splice(A.indexOf(x), 1)); saveGame(); }
  }
  A.forEach((x) => {
    const k = x.id + (x.done ? '1' : '0');
    if (!SSYNC.inited) { SSYNC.seen[x.id] = k; return; }
    if (SSYNC.seen[x.id] === undefined) { SSYNC.seen[x.id] = k; if (x.by !== me && (isOnline() || state.coop)) showToast(`💞 ${x.by}P가 같이 할 일을 추가했어요: ${x.t}`); return; }
    if (SSYNC.seen[x.id] !== k) { SSYNC.seen[x.id] = k; if (x.done && x.db !== me && isOnline()) showToast(`💞 ${x.db}P가 '${x.t}' 끝냈어요!`); }
  });
  SSYNC.inited = true;
}

// ---------------------------------------------------------------- 액자 그림 나누기
// 지금 건 그림 → 64×48 도트 PNG (색을 32단계로 줄여 몇 KB)
function posterMini() {
  if (!POSTER.has || !POSTER.canvas) return '';
  const c = document.createElement('canvas'); c.width = 64; c.height = 48;
  const x = c.getContext('2d'); x.imageSmoothingEnabled = true;
  const src = POSTER.img || POSTER.canvas; // 움직이는 GIF도 첫 장면으로 (자꾸 다시 올리지 않게)
  const sw = src.naturalWidth || src.width, sh = src.naturalHeight || src.height;
  if (!sw || !sh) return '';
  const k = Math.max(64 / sw, 48 / sh);
  x.drawImage(src, (64 - sw * k) / 2, (48 - sh * k) / 2, sw * k, sh * k);
  const d = x.getImageData(0, 0, 64, 48), a = d.data;
  for (let i = 0; i < a.length; i += 4) { a[i] = a[i] & 0xf8; a[i + 1] = a[i + 1] & 0xf8; a[i + 2] = a[i + 2] & 0xf8; a[i + 3] = 255; }
  x.putImageData(d, 0, 0);
  return c.toDataURL('image/png');
}
function posterShare(pid, url) {
  if (url && (url.length > 16000 || !/^data:image\/png;base64,/.test(url))) return;
  const T = tgObj(); if (!T.poster || typeof T.poster !== 'object') T.poster = {};
  if (url) T.poster[pid] = url; else delete T.poster[pid];
  saveGame();
}
function posterTexFor(pid) {
  const T = tgObj(), url = T.poster && T.poster[pid];
  if (!url) return null;
  const C = SSYNC.posterTex[pid];
  if (C && C.url === url) return C.tex;
  const img = new Image(); img.src = url;
  const tex = C ? C.tex : new THREE.Texture(img);
  tex.image = img; tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  img.onload = () => { tex.needsUpdate = true; };
  SSYNC.posterTex[pid] = { url, tex };
  return tex;
}
// 집 액자: 내 집이면 원래 그림, 상대 집이면 나눠 받은 작은 그림
function posterFrameSync() {
  if (!POSTER.group || !state.insideHouse) return;
  const owner = state.insideHouse === '2P' ? 2 : 1, me = myPid();
  const pic = POSTER.group.children[1];
  if (!pic || !pic.material) return;
  const localOwner = !isOnline() || owner === me;
  const tex = localOwner && POSTER.has ? POSTER.tex : posterTexFor(owner);
  if (pic.material.map !== tex) { pic.material.map = tex; pic.material.needsUpdate = true; }
  POSTER.group.visible = !!tex;
}
// 내 그림이 바뀌면 작게 줄여 올림
function posterUploadCheck() {
  const me = myPid();
  const url = POSTER.has ? posterMini() : '';
  if (url === SSYNC.posterSent) return;
  SSYNC.posterSent = url;
  if (isOnline() && !isHost()) netRpc('poster', [url]); else posterShare(me, url);
}
function tickSharedSync(dt) {
  SSYNC.t -= dt;
  if (SSYNC.t > 0 || title.on) return;
  SSYNC.t = 1;
  stodoWatch();
  // 집중 창이 열려 있으면 바뀐 목록을 다시 그림 (입력 중이면 기다림)
  const sig = JSON.stringify(stodoArr());
  if (sig !== SSYNC.listSig) { SSYNC.listSig = sig; const fm = document.getElementById('focus-modal'); if (fm && fm.classList.contains('show') && !(document.activeElement && document.activeElement.classList.contains('focus-input'))) renderFocusUI(); }
  posterFrameSync();
  if (!SSYNC.posterCheckT || Date.now() > SSYNC.posterCheckT) { SSYNC.posterCheckT = Date.now() + 4000; posterUploadCheck(); }
}
