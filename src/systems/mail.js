// ============================================================================
// [우편함] 집 앞 우편함으로 편지 + 선물 보내기
//  - 내 우편함: 받은 편지 읽기 · 동봉된 선물 받기 · 답장 쓰기
//  - 친구 우편함 앞: 바로 편지 쓰기
//  - 편지는 공유 섬 저장에 같이 들어가서, 친구가 없을 때 써 둬도 다음에 들어오면 읽을 수 있음
//  - 안 읽은 편지가 있으면 우편함 깃발이 올라가고 편지 봉투가 둥실 떠 있음
//  - state.mail[자리] = 그 자리(1P/2P) 사람에게 온 편지 (최신이 앞)
// ============================================================================
const MAILBOXES = {
  1: { x: -21.4, z: -10.1, house: '1P' },
  2: { x: 28.0, z: 9.0, house: '2P' }
};
const MAIL_MAX_TEXT = 80;
const MAIL_KEEP = 30;
state.mail = { 1: [], 2: [] };
const mailUI = { seat: 1, view: 'list', cur: null, attach: null, draft: '', pid: 1 };
const mailboxRefs = {};

// 이 캐릭터는 몇 번 자리 사람인가 (2P 자리 사람이 혼자 놀면 1P 슬롯을 씀)
function seatOf(p) {
  const swapped = typeof CLOUD !== 'undefined' && CLOUD.swapped;
  return swapped ? 3 - p.id : p.id;
}
function unreadCount(seat) { return (state.mail[seat] || []).filter((m) => !m.read).length; }

function buildMailboxes() {
  [1, 2].forEach((seat) => {
    const M = MAILBOXES[seat];
    const g = new THREE.Group();
    const roof = ROOF_STYLES[(state.houses[M.house].roofIdx || (seat === 1 ? 0 : 1)) % ROOF_STYLES.length].color;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.95, 0.13), makeMat(0x8a5a36));
    post.position.y = 0.47; post.castShadow = true;
    const bodyMat = makeMatUnique(roof);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.66), bodyMat);
    body.position.y = 1.07; body.castShadow = true;
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.66, 10, 1, false, 0, Math.PI), bodyMat);
    top.rotation.x = Math.PI / 2; top.rotation.y = Math.PI / 2; top.position.y = 1.24;
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.03), makeMat(0xfff3dc));
    door.position.set(0, 1.1, 0.34);
    const label = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.035), makeMat(0x6e5b47));
    label.position.set(0, 1.12, 0.35);
    // 깃발: 옆면 축을 중심으로 내려가 있다가(누움) 편지가 오면 섬
    const flagPivot = new THREE.Group();
    flagPivot.position.set(0.27, 1.05, -0.12);
    const stick = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.42, 0.04), makeMat(0x3a3f47));
    stick.position.y = 0.21;
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.16, 0.22), makeMat(0xe8443a));
    flag.position.set(0, 0.36, 0.1);
    flagPivot.add(stick, flag);
    // 봉투
    const env = new THREE.Group();
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.3, 0.04), new THREE.MeshBasicMaterial({ color: 0xfffaf0 }));
    const seal = new THREE.Mesh(new THREE.CircleGeometry(0.07, 10), new THREE.MeshBasicMaterial({ color: 0xff7aa8 }));
    seal.position.z = 0.025;
    const flapL = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.02, 0.01), new THREE.MeshBasicMaterial({ color: 0xd9cdb8 }));
    flapL.position.set(-0.1, 0.05, 0.022); flapL.rotation.z = -0.55;
    const flapR = flapL.clone(); flapR.position.x = 0.1; flapR.rotation.z = 0.55;
    env.add(paper, flapL, flapR, seal);
    env.position.y = 2.0;
    env.visible = false;
    g.add(post, body, top, door, label, flagPivot, env);
    g.position.set(M.x, groundHeightAt(M.x, M.z), M.z);
    scene.add(g);
    circleColliders.push({ x: M.x, z: M.z, r: 0.38 });
    mailboxRefs[seat] = { g, flagPivot, env, bodyMat };
  });
  updateMailboxes();
}

function updateMailboxes() {
  [1, 2].forEach((seat) => {
    const r = mailboxRefs[seat];
    if (!r) return;
    const n = unreadCount(seat);
    r.flagPivot.rotation.x = n ? 0 : Math.PI / 2;
    r.env.visible = n > 0;
    const M = MAILBOXES[seat];
    r.bodyMat.color.setHex(ROOF_STYLES[(state.houses[M.house].roofIdx || 0) % ROOF_STYLES.length].color);
  });
}
function animateMailboxes(elapsed) {
  [1, 2].forEach((seat) => {
    const r = mailboxRefs[seat];
    if (!r || !r.env.visible) return;
    r.env.position.y = 2.0 + Math.sin(elapsed * 2.4 + seat) * 0.1;
    r.env.rotation.y = Math.sin(elapsed * 1.3 + seat) * 0.35;
  });
}

// ---------------------------------------------------------------- 상호작용
function getMailboxTarget(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop) return null;
  for (const seat of [1, 2]) {
    const M = MAILBOXES[seat];
    if (dist2D(p.x, p.z, M.x, M.z) < 1.55) return { seat, own: seat === seatOf(p) };
  }
  return null;
}
function mailboxPrompt(p) {
  const t = getMailboxTarget(p);
  if (!t) return '';
  if (t.own) { const n = unreadCount(t.seat); return n ? `📮 우편함 열기 (새 편지 ${n}통)` : '📮 우편함 열기'; }
  return `📮 ${t.seat}P 우편함에 편지 넣기`;
}
// 우편함 앞이면 창을 열고 true (온라인 손님도 자기 기기에서 바로 엶)
function tryMailboxAction(p) {
  const t = getMailboxTarget(p);
  if (!t) return false;
  const me = seatOf(p);
  openMailModal(me, t.own ? 'list' : 'write', p.id);
  return true;
}

// ---------------------------------------------------------------- 실제 처리 (방장·혼자일 때 실행, 손님은 방장에게 요청)
function takeOneFromPocket(e) {
  if (e.category === 'furniture') state.inventory.furniture[e.itemId] -= 1;
  else if (e.category === 'seed') state.inventory.seeds[e.itemId] -= 1;
  else if (e.itemObj) e.itemObj.count -= 1;
}
function mailNotifySeat(seat, msg) {
  if (typeof isOnline === 'function' && isOnline() && isHost()) {
    if (seat === 1) (NET.orig.showToast || showToast)(msg);
    else if (NET.peer) NET.send('fx', { k: 'toast', msg });
    return;
  }
  if (bothActive()) showToast(msg); // 한 화면 2인
}
function mailSend(fromSeat, toSeat, text, key) {
  text = String(text || '').replace(/\s+/g, ' ').trim().slice(0, MAIL_MAX_TEXT);
  const e = key ? getBagEntries().find((x) => x.key === key && x.category !== 'tool') : null;
  if (!text && !e) { showToast('✏️ 하고 싶은 말을 적거나 선물을 골라 주세요'); return false; }
  let item = null;
  if (e) {
    takeOneFromPocket(e);
    item = { c: e.category, i: e.itemId, o: e.itemObj ? { id: e.itemObj.id, name: e.itemObj.name, icon: e.itemObj.icon, price: e.itemObj.price } : null, name: e.name, icon: mailIcon(e) };
  }
  const box = state.mail[toSeat] || (state.mail[toSeat] = []);
  box.unshift({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), from: fromSeat, text, item, day: state.day, read: false, taken: false });
  // 오래된 편지부터 정리 (안 받은 선물이 든 편지는 남김)
  while (box.length > MAIL_KEEP) {
    let i = box.length - 1;
    while (i > 0 && box[i].item && !box[i].taken) i--;
    box.splice(i, 1);
  }
  if (typeof addBond === 'function') addBond('letter', item ? 4 : 3, 6, true);
  SFX.mail();
  showToast(`📮 ${toSeat}P의 우편함에 편지를 넣었어요!${item ? ' (선물 ' + item.icon + ' 동봉)' : ''}`);
  mailNotifySeat(toSeat, `📮 ${fromSeat}P에게서 편지가 왔어요! 우편함을 열어 보세요`);
  updateMailboxes(); renderSubBar(); saveGame();
  return true;
}
function mailFrom(m) { return typeof m.from === 'number' ? `${m.from}P` : `🏝️ ${m.from}`; } // 섬에서 온 행사 편지는 from: '섬'
function findLetter(seat, id) { return (state.mail[seat] || []).find((m) => m.id === id); }
function mailMarkRead(seat, id) {
  const m = findLetter(seat, id);
  if (!m || m.read) return;
  m.read = true;
  updateMailboxes(); saveGame();
}
function mailTake(seat, id) {
  const m = findLetter(seat, id);
  if (!m || !m.item || m.taken) return;
  const it = m.item;
  if (it.c === 'furniture') state.inventory.furniture[it.i] = (state.inventory.furniture[it.i] || 0) + 1;
  else if (it.c === 'seed') state.inventory.seeds[it.i] = (state.inventory.seeds[it.i] || 0) + 1;
  else if (it.o) for (let k = 0; k < (it.n || 1); k++) addHarvestItem(it.o.id, it.o.name, it.o.icon, it.o.price);
  m.taken = true; m.read = true;
  SFX.catchFish();
  showToast(`🎁 ${it.icon} ${it.name}을(를) 주머니에 넣었어요!`);
  updateMailboxes(); renderSubBar(); saveGame();
}
function mailDelete(seat, id) {
  const box = state.mail[seat] || [];
  const i = box.findIndex((m) => m.id === id);
  if (i < 0) return;
  if (box[i].item && !box[i].taken) { showToast('🎁 동봉된 선물을 먼저 받아 주세요'); return; }
  box.splice(i, 1);
  updateMailboxes(); saveGame();
}
// 아침·입장 때 안 읽은 편지 알림 (이 기기에서 노는 자리만)
function mailMorningNotice() {
  const seats = typeof isOnline === 'function' && isOnline() ? [isHost() ? 1 : 2] : bothActive() ? [1, 2] : [seatOf(players[0])];
  seats.forEach((s) => { const n = unreadCount(s); if (n) setTimeout(() => showToast(`📮 ${s}P 우편함에 안 읽은 편지가 ${n}통 있어요`), 1600); });
}

// ---------------------------------------------------------------- 창
function openMailModal(seat, view, pid) {
  mailUI.seat = seat; mailUI.view = view || 'list'; mailUI.cur = null; mailUI.attach = null; mailUI.draft = '';
  mailUI.pid = pid || ACTIVE_PID;
  document.getElementById('mail-modal').classList.add('show');
  SFX.ui();
  renderMail();
}
function closeMailModal() {
  document.getElementById('mail-modal').classList.remove('show');
}
function mailIcon(e) { return e.category === 'furniture' && FURNITURE_CATALOG[e.itemId] ? FURNITURE_CATALOG[e.itemId].icon : e.icon; }
function mailEsc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }

function renderMail() {
  const body = document.getElementById('mail-body');
  if (!body || !document.getElementById('mail-modal').classList.contains('show')) return;
  const seat = mailUI.seat, other = 3 - seat;
  const box = state.mail[seat] || [];
  const title = document.getElementById('mail-title');
  if (mailUI.view === 'write') {
    title.textContent = `✏️ ${other}P에게 편지 쓰기`;
    const entries = withPid(mailUI.pid, () => getBagEntries()).filter((e) => e.category !== 'tool');
    if (mailUI.attach && !entries.some((e) => e.key === mailUI.attach)) mailUI.attach = null;
    body.innerHTML = `
      <div class="letter-paper write">
        <div class="lp-to">${other}P에게</div>
        <textarea id="mail-text" maxlength="${MAIL_MAX_TEXT}" rows="3" placeholder="하고 싶은 말을 적어 보세요">${mailEsc(mailUI.draft)}</textarea>
        <div class="lp-count"><span id="mail-count">${mailUI.draft.length}</span>/${MAIL_MAX_TEXT}</div>
        <div class="lp-from">— ${seat}P가</div>
      </div>
      <div class="mail-sub">🎁 선물 같이 넣기 <span>(골라도 되고 안 골라도 돼요)</span></div>
      <div class="mail-attach">
        <button type="button" class="ma-chip ${mailUI.attach ? '' : 'on'}" data-attach="">없음</button>
        ${entries.map((e) => `<button type="button" class="ma-chip ${mailUI.attach === e.key ? 'on' : ''}" data-attach="${e.key}" title="${mailEsc(e.name)}">${mailIcon(e)}<small>${e.count > 1 ? e.count : ''}</small></button>`).join('')}
      </div>
      <div class="mail-picked">${(() => { const e = entries.find((x) => x.key === mailUI.attach); return e ? `고른 선물: ${mailIcon(e)} <b>${mailEsc(e.name)}</b>` : '선물 없이 편지만 보내요'; })()}</div>
      <div class="mail-actions">
        <button type="button" class="mail-btn ghost" id="mail-back">← 우편함</button>
        <button type="button" class="mail-btn" id="mail-send">📮 보내기</button>
      </div>`;
    const ta = document.getElementById('mail-text');
    ta.addEventListener('input', () => { mailUI.draft = ta.value; document.getElementById('mail-count').textContent = ta.value.length; });
    body.querySelectorAll('[data-attach]').forEach((b) => b.addEventListener('click', () => { mailUI.draft = ta.value; mailUI.attach = b.dataset.attach || null; renderMail(); }));
    document.getElementById('mail-back').addEventListener('click', () => { mailUI.view = 'list'; renderMail(); });
    document.getElementById('mail-send').addEventListener('click', () => {
      const text = ta.value;
      const ok = withPid(mailUI.pid, () => mailSend(seat, other, text, mailUI.attach));
      if (ok !== false) { mailUI.draft = ''; mailUI.attach = null; mailUI.view = 'list'; renderMail(); }
    });
    setTimeout(() => { try { ta.focus(); } catch (e) {} }, 30);
    return;
  }
  if (mailUI.view === 'read') {
    const m = findLetter(seat, mailUI.cur);
    if (!m) { mailUI.view = 'list'; renderMail(); return; }
    title.textContent = `✉️ ${mailFrom(m)}에게서 온 편지`;
    body.innerHTML = `
      <div class="letter-paper">
        <div class="lp-to">${seat}P에게</div>
        <div class="lp-text">${m.text ? mailEsc(m.text) : '<i>(말없이 선물만 넣었어요)</i>'}</div>
        <div class="lp-from">— ${mailFrom(m)}가 · ${m.day}일차</div>
      </div>
      ${m.item ? `<div class="mail-gift ${m.taken ? 'taken' : ''}"><span class="mg-ico">${m.item.icon}</span><span class="mg-name">${mailEsc(m.item.name)}</span>
        ${m.taken ? '<span class="mg-done">받았어요</span>' : '<button type="button" class="mail-btn" id="mail-take">🎁 받기</button>'}</div>` : ''}
      <div class="mail-actions">
        <button type="button" class="mail-btn ghost" id="mail-back">← 우편함</button>
        <button type="button" class="mail-btn ghost" id="mail-del">🗑️ 버리기</button>
        <button type="button" class="mail-btn" id="mail-reply">✏️ 답장 쓰기</button>
      </div>`;
    const take = document.getElementById('mail-take');
    if (take) take.addEventListener('click', () => withPid(mailUI.pid, () => mailTake(seat, m.id)) || renderMail());
    document.getElementById('mail-back').addEventListener('click', () => { mailUI.view = 'list'; renderMail(); });
    document.getElementById('mail-del').addEventListener('click', () => { mailDelete(seat, m.id); mailUI.view = 'list'; renderMail(); });
    document.getElementById('mail-reply').addEventListener('click', () => { mailUI.view = 'write'; mailUI.draft = ''; renderMail(); });
    return;
  }
  title.textContent = `📮 ${seat}P의 우편함`;
  body.innerHTML = `
    <button type="button" class="mail-btn wide" id="mail-write">✏️ ${other}P에게 편지 쓰기</button>
    ${box.length ? `<div class="mail-list">${box.map((m) => `
      <button type="button" class="mail-row ${m.read ? '' : 'unread'}" data-letter="${m.id}">
        <span class="mr-ico">${m.read ? '📭' : '✉️'}</span>
        <span class="mr-main"><b>${mailFrom(m)}에게서</b> · ${m.day}일차<br><span class="mr-prev">${m.text ? mailEsc(m.text) : '선물만 들어 있어요'}</span></span>
        ${m.item && !m.taken ? '<span class="mr-gift">🎁</span>' : ''}
      </button>`).join('')}</div>` : `<div class="mail-empty">아직 받은 편지가 없어요.<br>${other}P에게 먼저 써 보는 건 어때요?</div>`}`;
  document.getElementById('mail-write').addEventListener('click', () => { mailUI.view = 'write'; renderMail(); });
  body.querySelectorAll('[data-letter]').forEach((b) => b.addEventListener('click', () => {
    mailUI.cur = b.dataset.letter; mailUI.view = 'read';
    const m = findLetter(seat, mailUI.cur);
    if (m && !m.read) { mailMarkRead(seat, mailUI.cur); m.read = true; }
    renderMail();
  }));
}
