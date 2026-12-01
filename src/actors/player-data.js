// ============================================================================
// [2인] 플레이어별 데이터 (도구·주머니·벨)
//  state.inventory / state.bells / state.tool ... 은 '지금 행동 중인 플레이어(ACTIVE_PID)'의 값을 가리킨다.
//  → 기존 코드는 그대로 두고, 누가 행동하는지만 ACTIVE_PID로 바꿔 주면 된다.
// ============================================================================
let ACTIVE_PID = 1;
const PER_PLAYER_KEYS = ['inventory', 'bells', 'tool', 'selectedSeed', 'selectedFert', 'selectedSapling', 'selectedFurniture', 'decorRotation', 'selectedBagKey', 'selectedFlower'];
state.pdata = { 1: {}, 2: {} };
PER_PLAYER_KEYS.forEach((k) => { state.pdata[1][k] = state[k]; });
state.pdata[2] = {
  inventory: { seeds: { turnip: 3, potato: 1, strawberry: 1 }, furniture: { flowerpot: 1, plant: 1 }, harvest: {} },
  bells: 500, tool: 'hoe', selectedSeed: 'turnip', selectedFert: 'fert_basic', selectedSapling: 'sapling_broad', selectedFurniture: 'flowerpot', decorRotation: 0, selectedBagKey: null, selectedFlower: null
};
Object.keys(FURNITURE_CATALOG).forEach((id) => { if (state.pdata[2].inventory.furniture[id] === undefined) state.pdata[2].inventory.furniture[id] = 0; });
PER_PLAYER_KEYS.forEach((k) => {
  delete state[k];
  Object.defineProperty(state, k, {
    get() { return state.pdata[ACTIVE_PID][k]; },
    set(v) { state.pdata[ACTIVE_PID][k] = v; },
    enumerable: true, configurable: true
  });
});
// 잠깐 다른 플레이어로 바꿔서 실행하고 원래대로 되돌림
function withPid(pid, fn) {
  const prev = ACTIVE_PID;
  ACTIVE_PID = pid;
  try { return fn(); } finally { ACTIVE_PID = prev; }
}

const SEASONS = [
  { id: 'spring', name: '봄', icon: '🌸', grassBase: '#86bd66', grassLight: '#94c773', grassDark: '#79b05b', treeBroad: 0x6db862, treeFruit: 0x79c26b, treeCedar: 0x3b7a52, skyTop: '#268ae3', skyMid: '#379de9', skyHoriz: '#56baf1', skyHex: 0x7bc6f7, fogHex: 0xb6e3fa },
  { id: 'summer', name: '여름', icon: '🌿', grassBase: '#6aa95a', grassLight: '#77b466', grassDark: '#5f9d50', treeBroad: 0x4f9e4c, treeFruit: 0x5aa957, treeCedar: 0x2f6a46, skyTop: '#1c83df', skyMid: '#319ce6', skyHoriz: '#50baee', skyHex: 0x5bb4f2, fogHex: 0x9cd6f7 },
  { id: 'autumn', name: '가을', icon: '🍁', grassBase: '#bda05e', grassLight: '#c8ad6b', grassDark: '#ae9152', treeBroad: 0xd58a4a, treeFruit: 0xdd9e50, treeCedar: 0x5f7745, skyTop: '#4c8fd6', skyMid: '#8ec0eb', skyHoriz: '#a1d6e6', skyHex: 0x8ec0eb, fogHex: 0xd9e6f0 },
  { id: 'winter', name: '겨울', icon: '❄️', grassBase: '#e4eff7', grassLight: '#f4faff', grassDark: '#cde0ee', treeBroad: 0xcbe0ed, treeFruit: 0xd8e9f5, treeCedar: 0x4f7a72, skyTop: '#6c9fd4', skyMid: '#a7c8eb', skyHoriz: '#f5f9ff', skyHex: 0xa7c8eb, fogHex: 0xd8e8f5 }
];
const GRASS_PATTERNS = [
  { id: 'tri', name: '삼각', icon: '△' },
  { id: 'circle', name: '원형', icon: '○' },
  { id: 'square', name: '사각', icon: '□' }
];

const TIME_MODES = [
  { name: '낮', icon: '☀️', sky: 0x8fd3f5, fog: 0xbfe6f7, sunColor: 0xffefd2, sunInt: 0.74, ambColor: 0xe6ecf2, ambInt: 0.56, sunPos: [22, 44, 26] },
  { name: '노을', icon: '🌇', sky: 0xf4a27e, fog: 0xf5b18a, sunColor: 0xffb36b, sunInt: 1.0, ambColor: 0xffd5b5, ambInt: 0.6, sunPos: [-34, 18, 20] },
  { name: '밤', icon: '🌙', sky: 0x1b2848, fog: 0x1f2e52, sunColor: 0xa9c6ff, sunInt: 0.55, ambColor: 0x3b4d7a, ambInt: 0.5, sunPos: [-18, 36, -14] }
];

function getFurnitureIcon(fType) {
  return state.leafFurnitureMode ? '🍃' : FURNITURE_CATALOG[fType].icon;
}

