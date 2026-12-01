// ============================================================================
// [16×16 도안] 도트 그림을 그려서 섬 곳곳에 입히기 (메뉴 → 🎨 도안)
//
//  - 펜 · 채우기 · 지우개, 15색 + 투명, 섬에 12장까지 (둘이 같이 씀)
//  - 입히는 곳: 🛤️ 길 타일(길 깔기 R로 고르기) · 🪧 도안 간판(가구, E로 그림 바꾸기) · 👕 옷장 '도안 티' (가슴에 프린트)
//  저장·온라인: state.toys.patterns = [{id, by, n, px}] — px = 256글자(칸마다 0~f 팔레트 번호, 0 = 투명)
// ============================================================================
const PAT_PAL = ['', '#ffffff', '#c9c4ba', '#6e6a64', '#26221f', '#e8443a', '#ff9a2a', '#ffd84a', '#9ad86a', '#3fa34d', '#7fd0f0', '#3d6fd8', '#9a6ad8', '#ff8fb8', '#8a5a33', '#f2dcb4'];
const PAT_MAX = 12;
const PAT = { tex: {}, edit: null, tool: 'pen', color: 5, drawing: false };

function patternsArr() { if (!state.toys || typeof state.toys !== 'object') state.toys = {}; if (!Array.isArray(state.toys.patterns)) state.toys.patterns = []; return state.toys.patterns; }
function patternById(id) { return patternsArr().find((p) => p.id === id) || null; }
function patternsSig() { return patternsArr().map((p) => p.id + p.px.length + p.px.slice(0, 64) + p.px.slice(-64)).join('|'); }
function patCanvas(px, size) {
  const c = document.createElement('canvas'); c.width = c.height = size || 16;
  const x = c.getContext('2d'), k = (size || 16) / 16;
  for (let i = 0; i < 256; i++) { const v = parseInt(px[i], 16) || 0; if (!v) continue; x.fillStyle = PAT_PAL[v]; x.fillRect((i % 16) * k, Math.floor(i / 16) * k, k, k); }
  return c;
}
function patternTexture(id) {
  const P = patternById(id);
  if (!P) return null;
  const C = PAT.tex[id];
  if (C && C.px === P.px) return C.tex;
  if (C) { C.tex.image = patCanvas(P.px); C.tex.needsUpdate = true; C.px = P.px; return C.tex; }
  const tex = new THREE.CanvasTexture(patCanvas(P.px));
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
  PAT.tex[id] = { tex, px: P.px };
  return tex;
}

// ---------------------------------------------------------------- 편집기
function openPatternEditor(id) {
  const P = id ? patternById(id) : null;
  PAT.edit = P ? { id: P.id, n: P.n, px: P.px.split('') } : { id: null, n: '', px: '0'.repeat(256).split('') };
  renderPatternEditor();
  document.getElementById('pat-modal').classList.add('show');
  SFX.ui();
}
function closePatternEditor() { document.getElementById('pat-modal').classList.remove('show'); PAT.drawing = false; }
function renderPatternEditor() {
  const body = document.getElementById('pat-body'), E = PAT.edit;
  body.innerHTML = '';
  // 캔버스
  const wrap = document.createElement('div'); wrap.className = 'pat-wrap';
  const cv = document.createElement('canvas'); cv.width = cv.height = 256; cv.className = 'pat-canvas';
  wrap.appendChild(cv); body.appendChild(wrap);
  const draw = () => {
    const x = cv.getContext('2d');
    for (let i = 0; i < 256; i++) { const cx = (i % 16) * 16, cy = Math.floor(i / 16) * 16; x.fillStyle = ((i % 16) + Math.floor(i / 16)) % 2 ? '#efe8da' : '#f8f3e8'; x.fillRect(cx, cy, 16, 16); const v = parseInt(E.px[i], 16) || 0; if (v) { x.fillStyle = PAT_PAL[v]; x.fillRect(cx, cy, 16, 16); } }
    x.strokeStyle = 'rgba(0,0,0,0.06)'; for (let k = 0; k <= 16; k++) { x.beginPath(); x.moveTo(k * 16, 0); x.lineTo(k * 16, 256); x.stroke(); x.beginPath(); x.moveTo(0, k * 16); x.lineTo(256, k * 16); x.stroke(); }
  };
  const cellAt = (ev) => { const r = cv.getBoundingClientRect(); const cx = Math.floor((ev.clientX - r.left) / r.width * 16), cy = Math.floor((ev.clientY - r.top) / r.height * 16); return cx >= 0 && cx < 16 && cy >= 0 && cy < 16 ? cy * 16 + cx : -1; };
  const apply = (i) => {
    if (i < 0) return;
    const v = PAT.tool === 'erase' ? '0' : PAT.color.toString(16);
    if (PAT.tool === 'fill') { const from = E.px[i]; if (from === v) return; const st = [i]; while (st.length) { const j = st.pop(); if (E.px[j] !== from) continue; E.px[j] = v; const cx = j % 16, cy = Math.floor(j / 16); if (cx > 0) st.push(j - 1); if (cx < 15) st.push(j + 1); if (cy > 0) st.push(j - 16); if (cy < 15) st.push(j + 16); } }
    else E.px[i] = v;
    draw();
  };
  cv.addEventListener('pointerdown', (ev) => { ev.preventDefault(); cv.setPointerCapture(ev.pointerId); PAT.drawing = true; apply(cellAt(ev)); });
  cv.addEventListener('pointermove', (ev) => { if (PAT.drawing && PAT.tool !== 'fill') apply(cellAt(ev)); });
  cv.addEventListener('pointerup', () => { PAT.drawing = false; });
  cv.addEventListener('pointercancel', () => { PAT.drawing = false; });
  draw();
  // 도구 · 색
  const tools = document.createElement('div'); tools.className = 'pat-tools';
  [['pen', '✏️ 펜'], ['fill', '🪣 채우기'], ['erase', '🧽 지우개']].forEach(([k, l]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'focus-btn' + (PAT.tool === k ? ' on' : ''); b.textContent = l; b.onclick = () => { PAT.tool = k; renderPatternEditor(); }; tools.appendChild(b); });
  const clr = document.createElement('button'); clr.type = 'button'; clr.className = 'focus-btn'; clr.textContent = '모두 지우기'; clr.onclick = () => { E.px = '0'.repeat(256).split(''); renderPatternEditor(); };
  tools.appendChild(clr);
  body.appendChild(tools);
  const pal = document.createElement('div'); pal.className = 'pat-pal';
  PAT_PAL.forEach((c, i) => { if (!i) return; const b = document.createElement('button'); b.type = 'button'; b.className = 'pat-sw' + (PAT.color === i && PAT.tool !== 'erase' ? ' on' : ''); b.style.background = c; b.onclick = () => { PAT.color = i; if (PAT.tool === 'erase') PAT.tool = 'pen'; renderPatternEditor(); }; pal.appendChild(b); });
  body.appendChild(pal);
  // 이름 · 저장
  const row = document.createElement('div'); row.className = 'pat-row';
  const nm = document.createElement('input'); nm.type = 'text'; nm.maxLength = 10; nm.placeholder = '도안 이름'; nm.value = E.n; nm.className = 'pat-name';
  nm.addEventListener('input', () => { E.n = nm.value; });
  nm.addEventListener('keydown', (ev) => ev.stopPropagation());
  const save = document.createElement('button'); save.type = 'button'; save.className = 'shop-btn'; save.textContent = E.id ? '고쳐 저장' : '저장';
  save.onclick = () => {
    if (!E.id && patternsArr().length >= PAT_MAX) { showToast(`🎨 도안은 ${PAT_MAX}장까지예요. 하나 지우고 다시 저장해요`); return; }
    const id = E.id || ('t' + Date.now().toString(36));
    patternSave(id, (E.n || '').trim().slice(0, 10) || '내 도안', E.px.join(''));
    E.id = id;
    showToast('🎨 도안을 저장했어요 · 길 깔기(R) · 도안 간판 · 옷장 도안 티에 쓸 수 있어요');
    setTimeout(renderPatternEditor, 60);
  };
  row.append(nm, save);
  if (E.id) { const del = document.createElement('button'); del.type = 'button'; del.className = 'focus-btn'; del.textContent = '🗑️'; del.onclick = () => { patternDelete(E.id); PAT.edit = { id: null, n: '', px: '0'.repeat(256).split('') }; setTimeout(renderPatternEditor, 60); }; row.appendChild(del); }
  body.appendChild(row);
  // 저장된 도안
  const list = document.createElement('div'); list.className = 'pat-list';
  const nw = document.createElement('button'); nw.type = 'button'; nw.className = 'pat-thumb new'; nw.textContent = '＋ 새 도안'; nw.onclick = () => openPatternEditor(null);
  list.appendChild(nw);
  patternsArr().forEach((P) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'pat-thumb' + (E.id === P.id ? ' on' : '');
    const im = patCanvas(P.px, 48); im.className = 'pat-mini'; b.appendChild(im);
    const s = document.createElement('span'); s.textContent = `${P.n}`; b.appendChild(s);
    b.onclick = () => openPatternEditor(P.id);
    list.appendChild(b);
  });
  body.appendChild(list);
}
// 방장에서 실행 (손님은 rpc 'pat')
function patternSave(id, n, px) {
  if (!/^[0-9a-f]{256}$/.test(px)) return;
  const A = patternsArr();
  const P = A.find((p) => p.id === id);
  if (P) { P.n = n; P.px = px; }
  else { if (A.length >= PAT_MAX) return; A.push({ id, by: ACTIVE_PID, n, px }); }
  saveGame();
}
function patternDelete(id) {
  const A = patternsArr(), i = A.findIndex((p) => p.id === id);
  if (i >= 0) A.splice(i, 1);
  const P = pathsObj(); Object.keys(P).forEach((k) => { if (P[k] === 'p:' + id) delete P[k]; });
  saveGame();
}

// ---------------------------------------------------------------- 🪧 도안 간판 (가구)
FURNITURE_CATALOG.pattern_sign = { id: 'pattern_sign', name: '도안 간판', icon: '🪧', price: 300, desc: '내가 그린 도안을 거는 나무 간판 · E로 그림 바꾸기' };
FURN_FOOT.pattern_sign = [0.45, 0.12];
function patSignBuildMesh(type) {
  if (type !== 'pattern_sign') return null;
  const g = new THREE.Group();
  const wood = makeMat(0x9a6a3e);
  [-0.42, 0.42].forEach((x) => { const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.3, 0.08), wood); p.position.set(x, 0.65, 0); g.add(p); });
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.92, 0.06), wood); frame.position.set(0, 0.95, 0); g.add(frame);
  const mat = applyCurveShader(new THREE.MeshBasicMaterial({ color: 0xf6efe0 }));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), mat); face.position.set(0, 0.95, 0.035); g.add(face);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.8), mat); back.position.set(0, 0.95, -0.035); back.rotation.y = Math.PI; g.add(back);
  g.userData.patFace = mat;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function signsObj() { if (!state.toys.signs || typeof state.toys.signs !== 'object') state.toys.signs = {}; return state.toys.signs; }
function patSignList() {
  const w = deskWhere(); if (!w) return [];
  const src = w === 'o' ? state.placedFurniture.map((f) => [f, f.x, f.z]) : (state.houses[w].furniture || []).map((f) => [f, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z]);
  return src.filter(([f]) => f.type === 'pattern_sign').map(([f, x, z]) => ({ f, x, z, key: deskKeyFor(f, w) }));
}
function patSignTarget(p) {
  if (p.sit || p.fishing || state.tool === 'decor' || state.tool === 'path') return null;
  const fx = p.x + Math.sin(p.rotY) * 0.6, fz = p.z + Math.cos(p.rotY) * 0.6;
  return patSignList().find((s) => Math.hypot(s.x - fx, s.z - fz) < 1.2) || null;
}
function patSignNext(key) {
  const A = patternsArr();
  if (!A.length) { netToastFor(ACTIVE_PID, '🎨 먼저 메뉴 → 도안에서 그림을 그려요'); return; }
  const S = signsObj(), i = A.findIndex((p) => p.id === S[key]);
  S[key] = i + 1 >= A.length ? '' : A[i + 1].id;
  if (!S[key]) delete S[key];
  SFX.ui(); saveGame();
}
function tickPatterns() {
  const S = signsObj();
  patSignList().forEach((s) => {
    const m = s.f.mesh && s.f.mesh.userData.patFace;
    if (!m) return;
    const id = S[s.key] || '';
    const tex = id ? patternTexture(id) : null;
    if (m.map !== tex) { m.map = tex; m.color.setHex(tex ? 0xffffff : 0xf6efe0); m.needsUpdate = true; }
  });
}
function bindPatterns() {
  document.getElementById('btn-pattern').addEventListener('click', () => { document.getElementById('hud-menu').classList.remove('open'); openPatternEditor(patternsArr().length ? patternsArr()[0].id : null); });
  document.getElementById('btn-close-pat').addEventListener('click', closePatternEditor);
  const gcp = getContextPrompt;
  window.getContextPrompt = function (p) { const s = patSignTarget(p); if (s) return patternsArr().length ? '🪧 간판 그림 바꾸기' : '🪧 도안을 그려서 걸어요 (메뉴 → 도안)'; return gcp(p); };
  const pa = performAction;
  window.performAction = function (p) { const s = p && patSignTarget(p); if (s) { ACTIVE_PID = p.id; patSignNext(s.key); return; } return pa.apply(this, arguments); };
}
