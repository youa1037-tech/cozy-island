// ============================================================================
// [첫날 튜토리얼] 새 섬은 빈손 · 0벨로 시작
//  - 도구(낚싯대·잠자리채·괭이·물뿌리개·도끼)는 상점 '🌱 씨앗' 탭 맨 위에서 하나씩 삼 (1P·2P 각자)
//  - 돈 벌기: 나무 흔들어 과일 줍기 · 해변 조개 줍기 → 상점에 팔기
//  - 할 일은 섬 수첩 '🏝️ 첫날' 장에 체크리스트로만 (화면 안내 글 없음)
//  - 예전에 만든 섬(도구 기록이 없는 저장)은 도구를 다 가진 것으로 봄
//  - 저장·온라인: inventory.tools = { 도구: 1 } (주머니와 같이 감)
// ============================================================================
const SHOP_TOOLS = [
  { id: 'fish', name: '낚싯대', icon: '🎣', price: 200 },
  { id: 'net', name: '잠자리채', icon: '🥍', price: 200 },
  { id: 'hoe', name: '괭이', icon: '⛏️', price: 300 },
  { id: 'water', name: '물뿌리개', icon: '💧', price: 300 },
  { id: 'axe', name: '도끼', icon: '🪓', price: 500 },
];
const BUY_TOOLS = new Set(SHOP_TOOLS.map((t) => t.id));
function toolOwned(pid, id) {
  if (!BUY_TOOLS.has(id)) return true;
  const d = state.pdata[pid], T = d && d.inventory && d.inventory.tools;
  return !T || !!T[id];
}
function toolsOwnedCount(pid) { return SHOP_TOOLS.filter((t) => toolOwned(pid, t.id)).length; }
function toolsOwnedBest() { return Math.max(toolsOwnedCount(1), toolsOwnedCount(2)); }

// 새 섬: 빈손 · 0벨 · 첫날 장 열기
function tutorialNewIsland() {
  [1, 2].forEach((pid) => { const d = state.pdata[pid]; d.inventory.tools = {}; d.tool = 'none'; d.bells = 0; });
  goalsObj().tut = 1;
}

// 상점: 아직 없는 도구
function renderToolShop(body) {
  const pid = ACTIVE_PID;
  const left = SHOP_TOOLS.filter((t) => !toolOwned(pid, t.id));
  if (!left.length) return;
  const head = document.createElement('div'); head.className = 'shop-desc'; head.style.cssText = 'font-weight:800;color:#6e5b47;';
  head.textContent = '🧰 도구';
  body.appendChild(head);
  left.forEach((t) => {
    const row = document.createElement('div'); row.className = 'shop-row';
    row.innerHTML = `<div class="shop-info"><div class="shop-icon">${t.icon}</div><div><div class="shop-name">${t.name}</div></div></div>
      <button class="shop-btn" type="button" ${state.bells < t.price ? 'disabled' : ''}>${t.price}벨</button>`;
    row.querySelector('button').addEventListener('click', () => shopBuy('tool', t.id));
    body.appendChild(row);
  });
}
function shopBuyTool(id) {
  const t = SHOP_TOOLS.find((x) => x.id === id), pid = ACTIVE_PID;
  if (!t || toolOwned(pid, id)) return;
  if (state.bells < t.price) { showToast('벨이 부족해요!'); return; }
  state.bells -= t.price;
  const inv = state.inventory;
  if (!inv.tools || typeof inv.tools !== 'object') inv.tools = {};
  inv.tools[id] = 1;
  SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
  if (typeof netToastFor === 'function') netToastFor(pid, `${t.icon} ${t.name}을(를) 샀어요!`); else showToast(`${t.icon} ${t.name}을(를) 샀어요!`);
}

// 매 프레임: 없는 도구를 들고 있으면 빈손으로 (옛 저장·도구 기록 바뀜)
function tickTutorial() {
  [1, 2].forEach((pid) => { const d = state.pdata[pid]; if (d && BUY_TOOLS.has(d.tool) && !toolOwned(pid, d.tool)) d.tool = 'none'; });
}
function bindTutorial() {
  const st = selectTool;
  window.selectTool = function (tool) {
    if (BUY_TOOLS.has(tool) && !toolOwned(ACTIVE_PID, tool)) { const t = SHOP_TOOLS.find((x) => x.id === tool); showToast(`${t.icon} ${t.name}은(는) 상점에서 사요`); return; }
    return st.apply(this, arguments);
  };
}
bindTutorial();
