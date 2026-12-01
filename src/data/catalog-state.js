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
  desk: { id: 'desk', name: '원목 작업 책상', icon: '🖥️', price: 300, desc: '의자 세트 · 앉으면 책상 시점, 위에 소품 칸 4개 · 탁상시계에 집중 타이머' },
  desk2: { id: 'desk2', name: '나란히 2인 책상', icon: '👫', price: 800, desc: '둘이 나란히 앉는 긴 책상 · 자리마다 소품 칸 4개' },
  plant: { id: 'plant', name: '실내 몬스테라', icon: '🌿', price: 130, desc: '집 안에 생기를 더하는 도자기 화분' },
  standlamp: { id: 'standlamp', name: '무드 스탠드', icon: '💡', price: 160, desc: '실내를 은은하게 비추는 원목 플로어 램프' },
  table_round: { id: 'table_round', name: '원목 티테이블', icon: '☕', price: 180, desc: '찻잔이 놓인 아담한 거실 원형 테이블' },
  tv: { id: 'tv', name: '레트로 TV', icon: '📺', price: 320, desc: '안테나가 달린 빈티지 텔레비전 · 앞에서 E로 유튜브를 같이 봐요' },
  projector: { id: 'projector', name: '야외 빔프로젝터', icon: '📽️', price: 900, desc: '스크린과 세트 · 밖에 놓고 유튜브를 같이 봐요' },
  fireplace: { id: 'fireplace', name: '따뜻한 벽난로', icon: '🔥', price: 450, desc: '은은한 불빛이 감도는 클래식 벽돌 벽난로' },
  clock: { id: 'clock', name: '클래식 괘종시계', icon: '🕰️', price: 260, desc: '집 안의 품격을 높여주는 원목 괘종시계' },
  // [밤] 천문·캠핑 가구 (별 가구는 별의 조각이 필요)
  telescope: { id: 'telescope', name: '천체 망원경', icon: '🔭', price: 1200, desc: '밤에 앞에서 E · 별자리를 확대해서 봐요' },
  campfire: { id: 'campfire', name: '모닥불', icon: '🔥', price: 500, desc: '낮엔 장작, 저녁부터 불이 타올라요' },
  star_lantern: { id: 'star_lantern', name: '별빛 랜턴', icon: '🌟', price: 450, desc: '저녁이 되면 따뜻하게 켜지는 캠핑 랜턴' },
  picnic_mat: { id: 'picnic_mat', name: '별자리 돗자리', icon: '🧺', price: 350, desc: '둘이 나란히 누워 밤하늘을 봐요' },
  moon_chair: { id: 'moon_chair', name: '초승달 의자', icon: '🌙', price: 600, needs: { res_star: 1 }, desc: '밤이면 은은하게 빛나는 달 모양 의자 · 별의 조각 1개 필요' },
  star_lamp: { id: 'star_lamp', name: '별 무드등', icon: '⭐', price: 400, needs: { res_star: 2 }, desk: 'lamp', desc: '어두우면 반짝 빛나는 별 모양 조명 · 별의 조각 2개 필요 · 책상 조명 칸에도 OK' },
  firefly_jar: { id: 'firefly_jar', name: '반딧불이 병', icon: '🫙', price: 400, limited: true, desk: 'lamp', desc: '잡은 반딧불이를 담은 병 조명 · 책상 조명 칸에도 OK' },
  // [마당·해변·마을·실내 소품] systems/yard-deco.js
  scarecrow: { id: 'scarecrow', name: '허수아비', icon: '🧑‍🌾', price: 450, desc: '밭을 지키는 밀짚모자 허수아비 · E로 인사' },
  well: { id: 'well', name: '돌 우물', icon: '🪣', price: 1200, desc: '지붕 달린 돌 우물 · 물뿌리개를 E로 가득 채워요' },
  wood_cart: { id: 'wood_cart', name: '나무 수레', icon: '🛒', price: 600, desc: '호박과 짚을 실은 나무 수레' },
  haybale: { id: 'haybale', name: '짚단', icon: '🌾', price: 150, desc: '폭신한 짚단 · 앉을 수 있어요' },
  signpost: { id: 'signpost', name: '원목 이정표', icon: '🪧', price: 300, desc: 'E로 원하는 글씨를 써요 (14자)' },
  parasol: { id: 'parasol', name: '비치 파라솔', icon: '⛱️', price: 400, desc: '빨간 줄무늬 해변 파라솔' },
  sunbed: { id: 'sunbed', name: '선베드', icon: '🏖️', price: 500, desc: '누워서 쉬는 해변 의자' },
  surfboard: { id: 'surfboard', name: '서핑보드', icon: '🏄', price: 450, desc: '모래에 꽂아 둔 하늘색 서핑보드' },
  cooler: { id: 'cooler', name: '낚시 쿨러박스', icon: '🧊', price: 350, desc: 'E로 시원한 음료를 꺼내요' },
  flower_arch: { id: 'flower_arch', name: '꽃 아치', icon: '💐', price: 700, desc: '꽃이 핀 하얀 아치 · 길 입구에 딱' },
  stepstone: { id: 'stepstone', name: '징검다리 돌길', icon: '🪨', price: 60, desc: '납작한 돌 세 개 · 이어 놓으면 산책로' },
  gazebo: { id: 'gazebo', name: '가제보', icon: '⛩️', price: 2400, desc: '육각 지붕 정자 · 안쪽 벤치에 둘이 앉아요' },
  mailbox_deco: { id: 'mailbox_deco', name: '우체통 장식', icon: '📮', price: 300, desc: '빨간 우체통 장식 · 가끔 뭔가 들어 있어요' },
  windmill: { id: 'windmill', name: '소형 풍차', icon: '🌬️', price: 1500, desc: '날개가 천천히 도는 작은 풍차' },
  kitchen_island: { id: 'kitchen_island', name: '주방 아일랜드', icon: '🍳', price: 1100, desc: '싱크대·화구가 있는 주방 · E로 간식 만들기' },
  mini_fridge: { id: 'mini_fridge', name: '미니 냉장고', icon: '🧃', price: 600, desc: 'E로 문을 열어 봐요' },
  turntable: { id: 'turntable', name: '턴테이블', icon: '🎵', price: 900, desc: 'E로 배경음악 3곡을 바꿔요 · 가까울수록 크게' },
  aquarium: { id: 'aquarium', name: '어항 수조', icon: '🐠', price: 1300, desc: '낚은 물고기를 E로 4마리까지 넣어 전시해요' },
  wall_frame: { id: 'wall_frame', name: '벽걸이 액자', icon: '🖼️', price: 250, desc: '벽에 거는 그림 · E로 그림 6종을 바꿔요' },
  // [책상 소품] 작업 책상의 소품 칸에 올려요 (바닥에 놓아도 돼요)
  desk_mug: { id: 'desk_mug', name: '머그컵', icon: '☕', price: 90, desk: 1, desc: '책상 소품 · 김이 모락모락 나는 줄무늬 머그' },
  desk_plant: { id: 'desk_plant', name: '책상 다육이', icon: '🌵', price: 160, desk: 1, desc: '책상 소품 · 꽃봉오리가 달린 작은 다육 화분' },
  desk_books: { id: 'desk_books', name: '책 더미', icon: '📚', price: 120, desk: 1, desc: '책상 소품 · 알록달록 쌓아 둔 책 세 권' },
  desk_lamp: { id: 'desk_lamp', name: '탁상 램프', icon: '💡', price: 240, desk: 'lamp', desc: '책상 조명 · 밤이면 은은하게 빛나요' },
  mini_tank: { id: 'mini_tank', name: '미니 어항', icon: '🐠', price: 500, limited: true, desk: 1, desc: '책상 소품 · 주머니에서 물고기 1마리로 만들어요' },
  shell_weight: { id: 'shell_weight', name: '조개 문진', icon: '🐚', price: 300, limited: true, desk: 1, desc: '책상 소품 · 주머니에서 조개나 소라로 만들어요' },
  fish_figure: { id: 'fish_figure', name: '물고기 피규어', icon: '🏆', price: 1500, limited: true, desk: 1, desc: '책상 소품 · 물고기 도감 8종 달성 보상' },
  // [집중 보상] 상점에서 안 팔고 집중으로만 얻음
  tomato_timer: { id: 'tomato_timer', desk: 1, name: '토마토 타이머', icon: '🍅', price: 600, limited: true, desc: '집중 보상 한정 · 책상 위 귀여운 토마토 타이머' },
  focus_lamp: { id: 'focus_lamp', desk: 'lamp', name: '집중 스탠드', icon: '🪔', price: 600, limited: true, desc: '집중 보상 한정 · 따뜻한 불빛의 책상 스탠드' },
  study_globe: { id: 'study_globe', desk: 1, name: '공부 지구본', icon: '🌐', price: 600, limited: true, desc: '집중 보상 한정 · 빙글 도는 원목 지구본' },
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
  { level: 2, name: '넓은 거실', size: 12, cost: 2500, extScale: 1.12 },  // 경제 균형: 600 → 2500 (docs/economy.md)
  { level: 3, name: '대저택', size: 14, cost: 6000, extScale: 1.24 }      // 1200 → 6000
];

// 어종 (systems/fishing.js)
//  zones: 사는 곳 river 강 · pond 연못 · mouth 하구 · ocean 바다
//  cls: 그림자 크기 1(아주 작음)~6(아주 큼), fin: 등지느러미가 물 위로 보임
//  time: 나오는 시간대 (0 낮 · 1 노을 · 2 밤), rare: 1 흔함 · 2 드묾 · 3 아주 드묾 (드물수록 입질 반응 시간이 짧음)
//  cm: 낚았을 때 크기 범위
const FISH_LIST = [
  { id: 'minnow', name: '피라미', icon: '🐟', price: 70, zones: ['river'], cls: 1, rare: 1, weight: 40, cm: [6, 12], color: 0xa9c4cf },
  { id: 'crucian', name: '붕어', icon: '🐟', price: 90, zones: ['river', 'pond'], cls: 2, rare: 1, weight: 38, cm: [14, 28], color: 0x7ca6b8 },
  { id: 'sweetfish', name: '은어', icon: '🐟', price: 240, zones: ['river'], cls: 2, rare: 2, weight: 16, cm: [15, 26], time: [0, 1], color: 0xb7c9a0 },
  { id: 'bass', name: '농어', icon: '🐠', price: 160, zones: ['river', 'mouth'], cls: 3, rare: 1, weight: 26, cm: [25, 48], color: 0x5ca46a },
  { id: 'catfish', name: '메기', icon: '🐟', price: 400, zones: ['river', 'pond'], cls: 4, rare: 2, weight: 12, cm: [35, 72], time: [1, 2], color: 0x5b5446 },
  { id: 'koi', name: '비단잉어', icon: '🎏', price: 320, zones: ['pond'], cls: 3, rare: 2, weight: 25, cm: [30, 62], color: 0xf46d43 },
  { id: 'golden', name: '황금잉어', icon: '✨', price: 650, zones: ['river', 'pond'], cls: 3, rare: 3, weight: 4, cm: [28, 55], color: 0xf7c936 },
  { id: 'salmon', name: '연어', icon: '🐟', price: 700, zones: ['mouth'], cls: 5, rare: 2, weight: 22, cm: [55, 88], color: 0xe58e74 },
  { id: 'horse_mackerel', name: '전갱이', icon: '🐟', price: 120, zones: ['ocean', 'mouth'], cls: 2, rare: 1, weight: 36, cm: [15, 32], color: 0x9fb4c2 },
  { id: 'mackerel', name: '고등어', icon: '🐟', price: 150, zones: ['ocean'], cls: 3, rare: 1, weight: 28, cm: [25, 42], color: 0x4f7d96 },
  { id: 'snapper', name: '참돔', icon: '🐡', price: 280, zones: ['ocean'], cls: 3, rare: 1, weight: 26, cm: [30, 62], color: 0xe87d8a },
  { id: 'flounder', name: '넙치', icon: '🐟', price: 300, zones: ['ocean'], cls: 4, rare: 2, weight: 14, cm: [30, 72], color: 0x8a7a5e },
  { id: 'squid', name: '오징어', icon: '🦑', price: 400, zones: ['ocean'], cls: 3, rare: 2, weight: 12, cm: [20, 40], time: [1, 2], color: 0xf2c2b4 },
  { id: 'tuna', name: '참다랑어', icon: '🐟', price: 3000, zones: ['ocean'], cls: 6, rare: 3, weight: 3, cm: [120, 230], color: 0x2f4f78 },
  { id: 'eel', name: '뱀장어', icon: '🐍', price: 900, zones: ['river', 'mouth'], cls: 4, rare: 2, weight: 14, cm: [40, 90], time: [2], color: 0x3e4a3a },
  { id: 'oarfish', name: '산갈치', icon: '🎗️', price: 9000, zones: ['ocean'], cls: 6, rare: 3, weight: 2, cm: [300, 520], time: [2], color: 0xc9d3e6 },
  { id: 'shark', name: '상어', icon: '🦈', price: 4000, zones: ['ocean'], cls: 6, fin: true, rare: 3, weight: 2, cm: [200, 360], time: [2], color: 0x6f8798 },
  // ---- 새 어종 (se: 나오는 계절 0봄 1여름 2가을 3겨울 · rain: 비 오는 날만)
  { id: 'medaka', name: '송사리', icon: '🐟', price: 60, zones: ['river', 'pond'], cls: 1, rare: 1, weight: 30, cm: [3, 5], se: [0, 1], color: 0xc9d6c0 },
  { id: 'crayfish', name: '가재', icon: '🦞', price: 200, zones: ['river', 'pond'], cls: 2, rare: 1, weight: 18, cm: [8, 14], se: [1, 2], color: 0xc8463a },
  { id: 'rainbow_trout', name: '무지개송어', icon: '🐟', price: 800, zones: ['river'], cls: 4, rare: 2, weight: 8, cm: [35, 70], se: [2, 3], color: 0xd88aa0 },
  { id: 'cherry_salmon', name: '산천어', icon: '🐟', price: 1000, zones: ['river'], cls: 3, rare: 2, weight: 7, cm: [25, 45], se: [0, 2], time: [0, 1], color: 0x9ab07a },
  { id: 'mandarin_fish', name: '쏘가리', icon: '🐟', price: 1200, zones: ['river'], cls: 4, rare: 3, weight: 3, cm: [30, 55], se: [1], time: [1, 2], color: 0xc9a24a },
  { id: 'goldfish', name: '금붕어', icon: '🐠', price: 150, zones: ['pond'], cls: 1, rare: 1, weight: 20, cm: [5, 15], color: 0xff7a3a },
  { id: 'tadpole', name: '올챙이', icon: '🐸', price: 100, zones: ['pond'], cls: 1, rare: 1, weight: 26, cm: [2, 4], se: [0], color: 0x3a3a34 },
  { id: 'smelt', name: '빙어', icon: '🐟', price: 300, zones: ['pond'], cls: 1, rare: 1, weight: 28, cm: [8, 15], se: [3], color: 0xdfe8ee },
  { id: 'softshell_turtle', name: '자라', icon: '🐢', price: 3750, zones: ['pond'], cls: 4, rare: 3, weight: 3, cm: [25, 45], se: [1, 2], time: [2], color: 0x6a7a4a },
  { id: 'mullet', name: '숭어', icon: '🐟', price: 220, zones: ['mouth', 'ocean'], cls: 3, rare: 1, weight: 20, cm: [30, 60], color: 0x8a9aa8 },
  { id: 'goby', name: '망둥어', icon: '🐟', price: 110, zones: ['mouth'], cls: 1, rare: 1, weight: 26, cm: [8, 20], color: 0x9a8a6a },
  { id: 'jellyfish', name: '해파리', icon: '🪼', price: 100, zones: ['ocean'], cls: 2, rare: 1, weight: 20, cm: [10, 30], se: [1], color: 0xd8e8ff },
  { id: 'puffer', name: '복어', icon: '🐡', price: 250, zones: ['ocean'], cls: 3, rare: 1, weight: 16, cm: [15, 35], se: [3], color: 0xe8d8a0 },
  { id: 'octopus', name: '문어', icon: '🐙', price: 1200, zones: ['ocean'], cls: 3, rare: 2, weight: 10, cm: [40, 90], color: 0xd06a5a },
  { id: 'ray', name: '가오리', icon: '🐟', price: 3000, zones: ['ocean'], cls: 5, rare: 2, weight: 6, cm: [60, 120], se: [1, 2], time: [0, 1], color: 0x7a8a8a },
  { id: 'sunfish', name: '개복치', icon: '🐟', price: 4000, zones: ['ocean'], cls: 6, fin: true, rare: 3, weight: 2, cm: [150, 300], se: [1], time: [0], color: 0xa8b4c0 },
  { id: 'marlin', name: '청새치', icon: '🐟', price: 10000, zones: ['ocean'], cls: 6, rare: 3, weight: 1.5, cm: [180, 350], color: 0x2a5a9a },
  { id: 'whale_shark', name: '고래상어', icon: '🦈', price: 13000, zones: ['ocean'], cls: 6, fin: true, rare: 3, weight: 1, cm: [400, 900], se: [1], color: 0x4a6a8a },
  { id: 'coelacanth', name: '실러캔스', icon: '🐟', price: 15000, zones: ['ocean'], cls: 6, rare: 3, weight: 1.5, cm: [100, 180], rain: true, color: 0x3a4a6a },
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
  { key: 'fish_minnow', cat: 'fish', name: '피라미', icon: '🐟', color: 0xa9c4cf },
  { key: 'fish_sweetfish', cat: 'fish', name: '은어', icon: '🐟', color: 0xb7c9a0 },
  { key: 'fish_catfish', cat: 'fish', name: '메기', icon: '🐟', color: 0x5b5446 },
  { key: 'fish_salmon', cat: 'fish', name: '연어', icon: '🐟', color: 0xe58e74 },
  { key: 'fish_horse_mackerel', cat: 'fish', name: '전갱이', icon: '🐟', color: 0x9fb4c2 },
  { key: 'fish_mackerel', cat: 'fish', name: '고등어', icon: '🐟', color: 0x4f7d96 },
  { key: 'fish_flounder', cat: 'fish', name: '넙치', icon: '🐟', color: 0x8a7a5e },
  { key: 'fish_squid', cat: 'fish', name: '오징어', icon: '🦑', color: 0xf2c2b4 },
  { key: 'fish_tuna', cat: 'fish', name: '참다랑어', icon: '🐟', color: 0x2f4f78 },
  { key: 'fish_shark', cat: 'fish', name: '상어', icon: '🦈', color: 0x6f8798 },
  { key: 'fish_eel', cat: 'fish', name: '뱀장어', icon: '🐍', color: 0x3e4a3a },
  { key: 'fish_oarfish', cat: 'fish', name: '산갈치', icon: '🎗️', color: 0xc9d3e6 },
  { key: 'fish_golden', cat: 'fish', name: '황금잉어', icon: '✨', color: 0xf7c936 },
  { key: 'fossil_ammonite', cat: 'fossil', name: '암모나이트 화석', icon: '🐚', color: 0xd9c29c },
  { key: 'fossil_trex_skull', cat: 'fossil', name: '티라노 두개골', icon: '🦖', color: 0xece3d0 },
  { key: 'fossil_trilobite', cat: 'fossil', name: '삼엽충 화석', icon: '🪨', color: 0x9aa3ab },
  { key: 'crop_turnip', cat: 'nature', name: '순무', icon: '🥬', color: 0xf4f6e8 },
  { key: 'crop_strawberry', cat: 'nature', name: '딸기', icon: '🍓', color: 0xee4c5a },
  { key: 'crop_pumpkin', cat: 'nature', name: '황금호박', icon: '🎃', color: 0xf39224 },
  { key: 'shell_pearl', cat: 'nature', name: '해변 조개', icon: '🦪', color: 0xffc6d9 }
];
// 새 어종도 박물관(수족관)에 기증할 수 있게
FISH_LIST.slice(17).forEach((s) => { if (!MUSEUM_CATALOG.some((m) => m.key === 'fish_' + s.id)) MUSEUM_CATALOG.splice(MUSEUM_CATALOG.findIndex((m) => m.cat !== 'fish'), 0, { key: 'fish_' + s.id, cat: 'fish', name: s.name, icon: s.icon, color: s.color }); });

const state = {
  bells: 500,
  day: 1,
  timeIndex: 0,
  coop: false,
  curveWorld: true,
  seasonIdx: 0,
  grassPatternIdx: 0,
  dsRetro: false, // 레트로 저해상도 렌더링 (renderMode가 'hd'가 아니면 true)
  renderMode: 'hd', // 'hd'(포근·기본) | 'retro' | 'ds'
  leafFurnitureMode: true, // ACWW signature: furniture displayed as leaves (toggleable!)
  selectedBagKey: null,
  tool: 'hoe',
  selectedSeed: 'turnip',
  selectedFert: 'fert_basic',
  selectedSapling: 'sapling_broad',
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
  desks: {},          // 작업 책상 소품 칸 (systems/desk.js)
  deskPrize: {},
  yard: {},
  boardNotes: [],     // 게시판 쪽지 [{ id, by, t, d }] (systems/board.js)
  boardSeq: 0,
  fortune: {},
  stats: {},          // 활동 기록 (systems/goals.js)
  goals: {},          // 섬 목표 달성·별점        // 분수 오늘의 운세 { pid: { d, t } }           // 소품별 정보: 이정표 글씨·어항 물고기·액자 그림·턴테이블 곡 (systems/yard-deco.js)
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
  trees: { base: {}, planted: [] }, // 벤 나무·심은 나무 (world/trees.js)
  daily: null, // 하루 자원: 나무 과일·나뭇가지, 바위 두드린 횟수, 잡초, 번진 꽃
  museumRoom: 'lobby',
  museumDonations: {},
  fishDex: {},
  focusStats: {}, // 집중 기록 { [자리]: { sessions, minutes, day, today } }
  miniView: false, // 물고기 도감: { [어종 id]: { n: 낚은 수, best: 최고 cm, day: 처음 낚은 날 } }
  fossilSpots: [],
  museumFishMeshes: []
};

