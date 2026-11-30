// ============================================================================
// [게시판] 광장 게시판: 오늘·내일·모레 날씨 예보, 계절 달력, 오늘 섬 소식
//  날씨는 날짜로 정해지므로 미리 알 수 있음 → "내일 비 오니까 오늘 씨 뿌리자" 같은 계획이 생김
// ============================================================================
const BOARD_POS = { x: LANDMARKS.plaza.x + 4.4, z: LANDMARKS.plaza.z - 4.3 };

function nearBoard(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop) return false;
  return dist2D(p.x, p.z, BOARD_POS.x, BOARD_POS.z + 0.6) < 1.7;
}
function boardPrompt(p) { return nearBoard(p) ? '📋 게시판 보기 (날씨 예보)' : ''; }
function tryBoardAction(p) {
  if (!nearBoard(p)) return false;
  openBoardModal();
  return true;
}

function weatherTip(day) {
  const w = weatherOf(day);
  if (w === 'rain') return '밭에 물을 안 줘도 돼요. 전날 씨를 심어 두면 좋아요';
  if (w === 'snow') return '눈이 와요. 밭은 직접 물을 줘야 해요';
  if (isAfterRain(day)) return '비 갠 날! 무지개·숲 버섯·조개가 많아요';
  if (w === 'cloud') return '흐리지만 밖에서 놀기 좋아요';
  return '맑아요. 물뿌리개를 챙기세요';
}
function islandNews() {
  const out = [];
  const coral = state.shells.filter((s) => s.kind === 'coral' && !s.collected).length;
  const shells = state.shells.filter((s) => !s.collected).length;
  if (coral) out.push('🪸 해변에 산호가 밀려왔대요');
  else if (shells) out.push(`🐚 해변에 조개가 ${shells}개 있어요`);
  const mush = (state.daily && state.daily.mush || []).length;
  if (mush) out.push(`🍄 숲에 버섯이 ${mush}개 돋았어요`);
  const plots = [...state.plots.values()];
  const ripe = plots.filter((pl) => isRipe(pl)).length;
  if (ripe) out.push(`🌾 다 자란 작물이 ${ripe}칸 있어요`);
  const dry = plots.filter((pl) => pl.cropId && !pl.dead && !pl.watered && !isRipe(pl)).length;
  const dead = plots.filter((pl) => pl.dead).length;
  if (dead) out.push(`🍂 시든 작물이 ${dead}칸 있어요`);
  const machines = state.placedFurniture.filter((f) => f.proc && f.proc.ready <= state.day).length;
  if (machines) out.push(`🍯 다 된 가공품이 ${machines}개 있어요`);
  if (seasonDay(state.day) === SEASON_DAYS) {
    const doomed = plots.filter((pl) => pl.cropId && !pl.dead && !CROPS[pl.cropId].seasons.includes(seasonOf(state.day + 1))).length;
    if (doomed) out.push(`⚠️ 내일 계절이 바뀌면 작물 ${doomed}칸이 시들어요`);
  }
  if (dry) out.push(`💧 물이 필요한 밭이 ${dry}칸 있어요`);
  [1, 2].forEach((s) => { const n = unreadCount(s); if (n) out.push(`📮 ${s}P 우편함에 안 읽은 편지 ${n}통`); });
  return out.length ? out : ['🌿 오늘도 평화로운 섬이에요'];
}

function openBoardModal() {
  const d = state.day;
  const S = SEASONS[seasonOf(d)], next = SEASONS[(seasonOf(d) + 1) % 4];
  const left = SEASON_DAYS - seasonDay(d) + 1;
  const day = (n, label) => {
    const w = weatherOf(n), I = WEATHER_INFO[w];
    const after = isAfterRain(n) ? ' 🌈' : '';
    return `<div class="fc-day${n === d ? ' today' : ''}"><div class="fc-lab">${label}</div><div class="fc-ico">${I.icon}</div><div class="fc-name">${I.name}${after}</div></div>`;
  };
  document.getElementById('board-body').innerHTML = `
    <div class="board-cal">${S.icon} <b>${S.name}</b> ${seasonDay(d)}일째 <span>· ${left}일 뒤 ${next.icon} ${next.name}</span></div>
    <div class="fc-row">${day(d, '오늘')}${day(d + 1, '내일')}${day(d + 2, '모레')}</div>
    <div class="board-tip">💡 내일: ${weatherTip(d + 1)}</div>
    <div class="board-news">${islandNews().map((t) => `<div>${t}</div>`).join('')}</div>`;
  document.getElementById('board-modal').classList.add('show');
  SFX.ui();
}
function closeBoardModal() { document.getElementById('board-modal').classList.remove('show'); }
