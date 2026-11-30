// ============================================================================
// 2. GAME CATALOG & STATE
// ============================================================================
// [농사] 계절 작물. seasons: 0 봄 · 1 여름 · 2 가을 · 3 겨울 (그 계절에만 심고, 계절이 바뀌면 시듦)
//  days: 다 자라는 데 걸리는 날(물 준 날만 자람) · regrow: 수확 뒤 다시 열리는 날 · yield: 한 번에 거두는 개수
//  shape: 다 자란 모양 (root 뿌리 · head 큰 열매 · bush 덤불 · stake 지지대 · tall 키 큰 줄기) · fruit: 잼이 되는 과일
const CROPS = {
  turnip: { id: 'turnip', name: '순무', icon: '🥬', seasons: [0], seedPrice: 30, sellPrice: 75, days: 2, shape: 'root', color: 0xf4f6e8, leaf: 0x4db853 },
  potato: { id: 'potato', name: '감자', icon: '🥔', seasons: [0], seedPrice: 50, sellPrice: 120, days: 4, shape: 'root', color: 0xc9a06a, leaf: 0x58a84a },
  strawberry: { id: 'strawberry', name: '딸기', icon: '🍓', seasons: [0], seedPrice: 90, sellPrice: 70, days: 4, regrow: 2, shape: 'bush', fruit: true, color: 0xee4c5a, leaf: 0x3fa34d },
  cauliflower: { id: 'cauliflower', name: '콜리플라워', icon: '🥦', seasons: [0], seedPrice: 80, sellPrice: 240, days: 6, shape: 'head', color: 0xf3efe0, leaf: 0x4f9e4a },
  tomato: { id: 'tomato', name: '토마토', icon: '🍅', seasons: [1], seedPrice: 50, sellPrice: 60, days: 5, regrow: 2, shape: 'stake', color: 0xe8443a, leaf: 0x3f9447 },
  blueberry: { id: 'blueberry', name: '블루베리', icon: '🫐', seasons: [1], seedPrice: 80, sellPrice: 45, days: 6, regrow: 2, yield: 2, shape: 'bush', fruit: true, color: 0x4a62c9, leaf: 0x3d8a4c },
  melon: { id: 'melon', name: '멜론', icon: '🍈', seasons: [1], seedPrice: 90, sellPrice: 260, days: 6, shape: 'head', fruit: true, color: 0xb7d982, leaf: 0x4d9a45 },
  corn: { id: 'corn', name: '옥수수', icon: '🌽', seasons: [1, 2], seedPrice: 120, sellPrice: 55, days: 7, regrow: 3, shape: 'tall', color: 0xf3cf4a, leaf: 0x5aa24a },
  pumpkin: { id: 'pumpkin', name: '황금호박', icon: '🎃', seasons: [2], seedPrice: 100, sellPrice: 300, days: 6, shape: 'head', color: 0xf39224, leaf: 0x2f7d3a },
  eggplant: { id: 'eggplant', name: '가지', icon: '🍆', seasons: [2], seedPrice: 40, sellPrice: 55, days: 4, regrow: 3, shape: 'stake', color: 0x7a3f9e, leaf: 0x3f8a46 },
  grape: { id: 'grape', name: '포도', icon: '🍇', seasons: [2], seedPrice: 90, sellPrice: 65, days: 5, regrow: 2, yield: 2, shape: 'stake', fruit: true, color: 0x8e5cc4, leaf: 0x4b8f3e },
  sweetpotato: { id: 'sweetpotato', name: '고구마', icon: '🍠', seasons: [2], seedPrice: 60, sellPrice: 150, days: 5, shape: 'root', color: 0xc0566a, leaf: 0x5a9a45 },
  cabbage: { id: 'cabbage', name: '겨울 배추', icon: '🥗', seasons: [3], seedPrice: 70, sellPrice: 200, days: 5, shape: 'head', color: 0xd6ecb0, leaf: 0x6aa85a },
  snowpea: { id: 'snowpea', name: '완두콩', icon: '🫛', seasons: [3], seedPrice: 50, sellPrice: 40, days: 4, regrow: 2, yield: 2, shape: 'stake', color: 0x8fcf5a, leaf: 0x4f9a4a }
};
const SEASON_SHORT = ['봄', '여름', '가을', '겨울'];
// 비료: 밭에 한 번 뿌리면 그 밭에서 계속 효과 (수확해서 밭이 비면 사라짐, 다시 열리는 작물은 유지)
const FERTILIZERS = {
  fert_basic: { id: 'fert_basic', name: '기본 비료', icon: '🟤', price: 40, desc: '은별·금별 작물이 조금 더 자주 나와요' },
  fert_quality: { id: 'fert_quality', name: '고급 비료', icon: '🟡', price: 120, desc: '은별·금별 작물이 훨씬 자주 나와요' },
  fert_speed: { id: 'fert_speed', name: '성장 촉진제', icon: '🧪', price: 100, desc: '다 자라는 날이 4분의 1 줄어요' }
};
const QUALITY = [
  { name: '', mult: 1, badge: '' },
  { name: ' (은별)', mult: 1.25, badge: '⭐' },
  { name: ' (금별)', mult: 1.5, badge: '🌟' }
];

const FURNITURE_CATALOG = {
  bench: { id: 'bench', name: '공원 벤치', icon: '🪑', price: 150, desc: '광장이나 강변에 놓기 좋은 원목 벤치' },
  lamp: { id: 'lamp', name: '클래식 가로등', icon: '🏮', price: 200, desc: '밤이 되면 따뜻한 불빛이 켜집니다' },
  table: { id: 'table', name: '피크닉 테이블', icon: '🪵', price: 250, desc: '1P와 2P가 함께 쉬어가는 야외 테이블' },
  flowerpot: { id: 'flowerpot', name: '테라코타 화분', icon: '🪴', price: 120, desc: '집 앞을 화사하게 꾸미는 꽃 화분' },
  fence: { id: 'fence', name: '나무 울타리', icon: '🚧', price: 80, desc: '밭과 정원을 예쁘게 구획하는 울타리' },
  fountain: { id: 'fountain', name: '미니 정원 분수', icon: '⛲', price: 400, desc: '시원한 물줄기가 솟는 석조 분수' },
  sofa: { id: 'sofa', name: '포근한 소파', icon: '🛋️', price: 280, desc: '집 안 거실을 아늑하게 만드는 2인용 패브릭 소파' },
  rug: { id: 'rug', name: '체크 러그', icon: '🧶', price: 140, desc: '바닥에 깔아 포인트를 주는 따뜻한 러그' },
  bookshelf: { id: 'bookshelf', name: '원목 책장', icon: '📚', price: 220, desc: '알록달록한 책이 가득 꽂힌 원목 책장' },
  desk: { id: 'desk', name: '원목 책상', icon: '🖥️', price: 200, desc: '미니 스탠드와 노트가 놓인 아담한 책상' },
  plant: { id: 'plant', name: '실내 몬스테라', icon: '🌿', price: 130, desc: '집 안에 생기를 더하는 도자기 화분' },
  standlamp: { id: 'standlamp', name: '무드 스탠드', icon: '💡', price: 160, desc: '실내를 은은하게 비추는 원목 플로어 램프' },
  table_round: { id: 'table_round', name: '원목 티테이블', icon: '☕', price: 180, desc: '찻잔이 놓인 아담한 거실 원형 테이블' },
  tv: { id: 'tv', name: '레트로 TV', icon: '📺', price: 320, desc: '안테나가 달린 정겨운 빈티지 텔레비전' },
  fireplace: { id: 'fireplace', name: '따뜻한 벽난로', icon: '🔥', price: 450, desc: '은은한 불빛이 감도는 클래식 벽돌 벽난로' },
  clock: { id: 'clock', name: '클래식 괘종시계', icon: '🕰️', price: 260, desc: '집 안의 품격을 높여주는 원목 괘종시계' },
  // [가공] 밖에 놓고 작물을 넣으면 며칠 뒤 비싼 물건이 됨
  jar: { id: 'jar', name: '잼 병', icon: '🫙', price: 300, proc: { days: 2 }, desc: '과일은 잼, 채소는 피클로 (2일). 밖에 놓고 써요' },
  keg: { id: 'keg', name: '주스 통', icon: '🛢️', price: 500, proc: { days: 3 }, desc: '작물을 넣으면 주스가 돼요 (3일). 밖에 놓고 써요' }
};

const WALL_STYLES = [
  { id: 'cream', name: '크림 파스텔', color: 0xf7edd4, pattern: 'dot', accent: '#ead8b2' },
  { id: 'mint', name: '민트 스트라이프', color: 0xd6efe6, pattern: 'stripe', accent: '#b7dfd1' },
  { id: 'wood', name: '포근한 우드', color: 0xdcb98a, pattern: 'plank', accent: '#c49b66' },
  { id: 'navy', name: '밤하늘 별빛', color: 0x2f3f63, pattern: 'star', accent: '#ffe699' },
  { id: 'floral', name: '플로럴 핑크', color: 0xfbe2e6, pattern: 'floral', accent: '#f09fb0' },
  { id: 'brick', name: '클래식 벽돌', color: 0xc97b63, pattern: 'brick', accent: '#e6d3c3' },
  { id: 'sky', name: '스카이 체크', color: 0xdbeeff, pattern: 'check', accent: '#bddcf7' },
  { id: 'shoji', name: '다다미 쇼지', color: 0xf5eedb, pattern: 'grid', accent: '#b69062' }
];
const FLOOR_STYLES = [
  { id: 'oak', name: '내추럴 오크', color: 0xc99762, pattern: 'plank', accent: '#b07e4b' },
  { id: 'cherry', name: '체리 우드', color: 0x9b5b3c, pattern: 'plank', accent: '#7f452a' },
  { id: 'cream', name: '크림 타일', color: 0xe9dfc9, pattern: 'check', accent: '#d8cbb0' },
  { id: 'mint', name: '민트 타일', color: 0xb8ddd2, pattern: 'check', accent: '#9bc7ba' },
  { id: 'carpet', name: '베이지 카펫', color: 0xdfd2b8, pattern: 'weave', accent: '#ccbda0' },
  { id: 'sakura', name: '벚꽃 카펫', color: 0xf4cdd6, pattern: 'floral', accent: '#e69fb0' },
  { id: 'stone', name: '스톤 타일', color: 0xb9bec4, pattern: 'brick', accent: '#9ea5ad' },
  { id: 'tatami', name: '다다미 바닥', color: 0xc7c986, pattern: 'tatami', accent: '#7b8447' }
];
const ROOF_STYLES = [
  { id: 'red', name: '클래식 레드', color: 0xd85545 },
  { id: 'blue', name: '오션 블루', color: 0x4586d8 },
  { id: 'green', name: '포레스트 그린', color: 0x459454 },
  { id: 'yellow', name: '허니 옐로우', color: 0xe3a832 },
  { id: 'purple', name: '라벤더 퍼플', color: 0x8e6bbf },
  { id: 'brown', name: '코코아 브라운', color: 0x8c593b }
];
const HOUSE_LEVELS = [
  { level: 1, name: '아담한 방', size: 10, cost: 0, extScale: 1.0 },
  { level: 2, name: '넓은 거실', size: 12, cost: 600, extScale: 1.12 },
  { level: 3, name: '대저택', size: 14, cost: 1200, extScale: 1.24 }
];

const FISH_LIST = [
  { id: 'crucian', name: '붕어', icon: '🐟', price: 90, zone: 'river', weight: 40 },
  { id: 'bass', name: '농어', icon: '🐠', price: 160, zone: 'river', weight: 30 },
  { id: 'koi', name: '비단잉어', icon: '🎏', price: 320, zone: 'pond', weight: 25 },
  { id: 'snapper', name: '참돔', icon: '🐡', price: 280, zone: 'ocean', weight: 30 },
  { id: 'golden', name: '황금잉어', icon: '✨', price: 650, zone: 'any', weight: 8 }
];

const FOSSILS = [
  { id: 'ammonite', name: '암모나이트 화석', icon: '🐚', price: 250 },
  { id: 'trex_skull', name: '티라노 두개골', icon: '🦖', price: 550 },
  { id: 'trilobite', name: '삼엽충 화석', icon: '🪨', price: 300 }
];

const MUSEUM_CATALOG = [
  { key: 'fish_crucian', cat: 'fish', name: '붕어', icon: '🐟', color: 0x7ca6b8 },
  { key: 'fish_bass', cat: 'fish', name: '농어', icon: '🐠', color: 0x5ca46a },
  { key: 'fish_koi', cat: 'fish', name: '비단잉어', icon: '🎏', color: 0xf46d43 },
  { key: 'fish_snapper', cat: 'fish', name: '참돔', icon: '🐡', color: 0xe87d8a },
  { key: 'fish_golden', cat: 'fish', name: '황금잉어', icon: '✨', color: 0xf7c936 },
  { key: 'fossil_ammonite', cat: 'fossil', name: '암모나이트 화석', icon: '🐚', color: 0xd9c29c },
  { key: 'fossil_trex_skull', cat: 'fossil', name: '티라노 두개골', icon: '🦖', color: 0xece3d0 },
  { key: 'fossil_trilobite', cat: 'fossil', name: '삼엽충 화석', icon: '🪨', color: 0x9aa3ab },
  { key: 'crop_turnip', cat: 'nature', name: '순무', icon: '🥬', color: 0xf4f6e8 },
  { key: 'crop_strawberry', cat: 'nature', name: '딸기', icon: '🍓', color: 0xee4c5a },
  { key: 'crop_pumpkin', cat: 'nature', name: '황금호박', icon: '🎃', color: 0xf39224 },
  { key: 'shell_pearl', cat: 'nature', name: '해변 조개', icon: '🦪', color: 0xffc6d9 }
];

const state = {
  bells: 500,
  day: 1,
  timeIndex: 0,
  coop: false,
  curveWorld: true,
  seasonIdx: 0,
  grassPatternIdx: 0,
  dsRetro: false, // 레트로 저해상도 렌더링 (renderMode가 'hd'가 아니면 true)
  renderMode: 'hd', // 'retro'(기본, bootstrap에서 설정) | 'ds' | 'hd'(필터 없음)
  leafFurnitureMode: true, // ACWW signature: furniture displayed as leaves (toggleable!)
  selectedBagKey: null,
  tool: 'hoe',
  selectedSeed: 'turnip',
  selectedFert: 'fert_basic',
  selectedFurniture: 'bench',
  decorRotation: 0,
  shopTab: 'seeds',
  inventory: {
    seeds: { turnip: 5, potato: 2, strawberry: 1 },
    furniture: { bench: 1, lamp: 1, flowerpot: 2, fence: 2, table: 0, fountain: 0, sofa: 1, rug: 1, bookshelf: 1, desk: 0, plant: 1, standlamp: 1, table_round: 1, tv: 0, fireplace: 0, clock: 0 },
    harvest: {}
  },
  plots: new Map(),
  placedFurniture: [],
  droppedItems: [], // { id, category: 'furniture'|'seed'|'harvest', itemId, label, x, z, mesh, phase }
  shells: [],
  fishEntities: [],
  butterflies: [],
  clouds: [],
  smokePuffs: [],
  nightLights: [],
  insideHouse: null,
  houses: {
    '1P': { wallIdx: 0, floorIdx: 0, roofIdx: 0, level: 1, furniture: [] },
    '2P': { wallIdx: 1, floorIdx: 2, roofIdx: 1, level: 1, furniture: [] }
  },
  indoorMeshes: [],
  insideMuseum: false,
  insideShop: false,
  shopToday: { day: 0, sold: [] }, // 오늘의 가구 품절 기록 (날이 바뀌면 초기화)
  daily: null, // 하루 자원: 나무 과일·나뭇가지, 바위 두드린 횟수, 잡초, 번진 꽃
  museumRoom: 'lobby',
  museumDonations: {},
  fossilSpots: [],
  museumFishMeshes: []
};

