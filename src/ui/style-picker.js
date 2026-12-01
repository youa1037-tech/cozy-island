// ============================================================================
// [벽지·바닥 고르기] 집 안 '🎨 벽지' / '🪵 바닥' 버튼 → 목록에서 골라 바로 바꾸기
//  - 무늬 그림(작은 견본) 칸으로 보여 주고, 누르면 그 자리에서 바로 적용 (창을 닫지 않아도 방이 바뀜)
//  - 위쪽 탭으로 벽지 ↔ 바닥 전환
// ============================================================================
const SPICK = { tab: 'wall' };
function spickSwatch(style) {
  try {
    const t = getPatternTexture(style, 1);
    const img = t && t.image;
    if (img && img.toDataURL) return img.toDataURL();
  } catch (e) {}
  return null;
}
function openStylePicker(tab) {
  if (!state.insideHouse) return;
  SPICK.tab = tab || SPICK.tab;
  let m = document.getElementById('style-modal');
  if (!m) {
    m = document.createElement('div');
    m.className = 'modal-backdrop'; m.id = 'style-modal';
    m.innerHTML = '<div class="modal spick-modal"><div class="modal-header"><h2>🏠 방 꾸미기</h2><button class="close-btn" type="button">✕</button></div><div class="spick-tabs"></div><div class="modal-body spick-grid" id="spick-grid"></div></div>';
    document.body.appendChild(m);
    m.querySelector('.close-btn').addEventListener('click', () => m.classList.remove('show'));
    m.addEventListener('click', (e) => { if (e.target === m) m.classList.remove('show'); });
  }
  renderStylePicker();
  m.classList.add('show');
  SFX.ui();
}
function renderStylePicker() {
  const m = document.getElementById('style-modal');
  const h = state.houses[state.insideHouse];
  if (!m || !h) return;
  const tabs = m.querySelector('.spick-tabs');
  tabs.innerHTML = '';
  [['wall', '🎨 벽지'], ['floor', '🪵 바닥·카펫']].forEach(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'dex-tab' + (SPICK.tab === k ? ' on' : ''); b.textContent = label;
    b.onclick = () => { SPICK.tab = k; SFX.ui(); renderStylePicker(); };
    tabs.appendChild(b);
  });
  const list = SPICK.tab === 'wall' ? WALL_STYLES : FLOOR_STYLES;
  const cur = (SPICK.tab === 'wall' ? h.wallIdx : h.floorIdx) || 0;
  const grid = document.getElementById('spick-grid');
  grid.innerHTML = '';
  list.forEach((st, i) => {
    const c = document.createElement('button');
    c.type = 'button'; c.className = 'spick-card' + (i === cur % list.length ? ' on' : '');
    const sw = document.createElement('div'); sw.className = 'spick-sw';
    const url = spickSwatch(st);
    if (url) sw.style.backgroundImage = `url(${url})`; else sw.style.background = '#' + (st.color || 0xcccccc).toString(16).padStart(6, '0');
    const nm = document.createElement('div'); nm.className = 'spick-name'; nm.textContent = st.name;
    c.append(sw, nm);
    c.onclick = () => {
      if (SPICK.tab === 'wall') h.wallIdx = i; else h.floorIdx = i;
      renderHouseInteriorFurniture(state.insideHouse);
      SFX.ui(); saveGame();
      renderStylePicker();
    };
    grid.appendChild(c);
  });
}
