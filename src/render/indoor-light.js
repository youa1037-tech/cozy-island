// ============================================================================
// [실내 조명] 집 안이 바깥 햇빛 그대로라 너무 밝고 납작해 보이던 것을 고침
//  - 집 안에 들어가면 바깥 해·하늘빛을 '창으로 들어오는 빛' 정도로 낮추고, 천장등은 따뜻하게
//  - 시간대마다: 낮은 부드러운 자연광 / 노을은 주황빛 / 밤은 어둑한 남색 + 따뜻한 천장등
//  - 조명 가구(스탠드·등롱·트리·벽난로 등) 가까운 3개에 작은 빛 웅덩이를 켜 줌 (빛 개수는 늘 3개로 고정 → 셰이더 재컴파일 없음)
//  - 설정의 '실내 조명': 밝게 / 보통 / 무드 (이 기기에 저장)
//  - 박물관 물고기 전시실도 같은 방식으로 어둡게 (수조가 주인공)
// ============================================================================
let interiorRoomLight = null, interiorWindowGlass = null;
const INDOOR = { mode: 'normal', lamps: [], t: 0, room: null };
try { const v = localStorage.getItem('cozy-indoor-light'); if (v === 'bright' || v === 'normal' || v === 'mood') INDOOR.mode = v; } catch (e) {}
function setIndoorMode(v) { INDOOR.mode = v; try { localStorage.setItem('cozy-indoor-light', v); } catch (e) {} if (state.insideHouse || state.insideMuseum) applyTimeMode(); }
// [환경광 세기, 환경광 색, 땅 반사색, 해 세기, 해 색, 천장등 세기, 천장등 색]
const INDOOR_TABLE = {
  normal: [[0.44, 0xf3e8da, 0x8a7a68, 0.32, 0xfff0d8, 0.6, 0xffe6c4], [0.34, 0xf2cdb8, 0x7a5a4a, 0.26, 0xffa86a, 0.65, 0xffd6a8], [0.27, 0x9098cc, 0x3a3450, 0.06, 0x9fb0e8, 0.7, 0xffc98a]],
  bright: [[0.56, 0xf3ece2, 0x9a8a78, 0.5, 0xfff0d8, 0.75, 0xfff0d8], [0.48, 0xf2d6c4, 0x8a6a5a, 0.4, 0xffb47a, 0.8, 0xffe0b8], [0.36, 0xb0b6e0, 0x4a4466, 0.12, 0xb0c0f0, 0.85, 0xffd8a0]],
  mood: [[0.3, 0xe8dccc, 0x6a5a4a, 0.22, 0xffe8c8, 0.4, 0xffd8a8], [0.24, 0xe0b4a8, 0x5a3a3a, 0.16, 0xff9860, 0.45, 0xffc090], [0.12, 0x6e6aa8, 0x2a2440, 0.03, 0x8a90d8, 0.4, 0xffb070]],
};
const LAMP_TYPES = {
  standlamp: [0xffd49a, 1.6], lamp: [0xffe0a8, 1.4], star_lamp: [0xffe9a0, 1.0], star_lantern: [0xffc46b, 1.0], banker_lamp: [0x9fd0ff, 0.9], moon_lamp: [0xfff0d0, 1.2],
  cloud_lamp: [0xeef2ff, 1.0], string_lights: [0xffe9a8, 0.9], stone_lantern: [0xffc46b, 1.0], andon_lamp: [0xffe0b0, 1.1], roof_lantern: [0xff9fc8, 1.0],
  paper_lantern_stand: [0xfff0c8, 1.1], pendant_bulbs: [0xfff1c0, 1.3], xmas_tree: [0xffe0a0, 1.3], fireplace: [0xff9a4a, 1.8], campfire: [0xff9a4a, 1.6],
  xmas_lantern: [0xffc46b, 0.9], crate_table: [0xffb060, 0.6], xmas_candles: [0xffb060, 0.5], white_light_tree: [0xfff4d8, 0.9], ground_spot: [0xfff1c8, 0.6],
  firefly_jar: [0xd8ff7a, 0.6], aquarium: [0x8fd8ff, 0.6], cake_case: [0xfff4e0, 0.6], retro_stove: [0x6aa8ff, 0.4],
};
function indoorLampLights() {
  if (INDOOR.lamps.length) return INDOOR.lamps;
  for (let i = 0; i < 3; i++) { const L = new THREE.PointLight(0xffd49a, 0, 4.5, 1.6); L.position.set(0, -50, 0); scene.add(L); INDOOR.lamps.push(L); }
  return INDOOR.lamps;
}
// applyTimeMode 끝에서 부름 → 집 안이면 실내 값으로 덮어씀
function applyIndoorLight() {
  const lamps = indoorLampLights();
  const fishRoom = state.insideMuseum && (state.museumRoom || 'lobby') === 'fish';
  if (!state.insideHouse && !fishRoom) { lamps.forEach((L) => { L.intensity = 0; }); INDOOR.room = null; return; }
  const ti = state.timeIndex || 0;
  if (fishRoom) {
    ambLight.color.setHex(0x5a6aa8); ambLight.groundColor.setHex(0x1a2030); ambLight.intensity = INDOOR.mode === 'bright' ? 0.5 : INDOOR.mode === 'mood' ? 0.22 : 0.32;
    sunLight.intensity = 0.08; sunLight.color.setHex(0x8aa0e0);
    lamps.forEach((L) => { L.intensity = 0; });
    return;
  }
  const R = INDOOR_TABLE[INDOOR.mode][Math.min(2, ti)];
  ambLight.intensity = R[0]; ambLight.color.setHex(R[1]); ambLight.groundColor.setHex(R[2]);
  sunLight.intensity = R[3]; sunLight.color.setHex(R[4]);
  if (typeof interiorRoomLight !== 'undefined' && interiorRoomLight) { interiorRoomLight.intensity = R[5]; interiorRoomLight.color.setHex(R[6]); }
  INDOOR.room = R;
  if (interiorWindowGlass) interiorWindowGlass.material.color.setHex([0xcbeeff, 0xf4b89a, 0x24335e][Math.min(2, ti)]);
  placeIndoorLamps();
}
// 조명 가구 중 플레이어와 가까운 3개에 빛 웅덩이 (밤일수록 밝게)
function placeIndoorLamps() {
  const lamps = indoorLampLights();
  const h = state.insideHouse && state.houses[state.insideHouse];
  if (!h) { lamps.forEach((L) => { L.intensity = 0; }); return; }
  const me = players.find((q) => q.id === (isOnline() ? LOCAL_PID : 1)) || players[0];
  const list = (h.furniture || []).filter((f) => LAMP_TYPES[f.type]).map((f) => ({ f, x: INTERIOR_ORIGIN.x + f.x, z: INTERIOR_ORIGIN.z + f.z, d: Math.hypot(INTERIOR_ORIGIN.x + f.x - me.x, INTERIOR_ORIGIN.z + f.z - me.z) })).sort((a, b) => a.d - b.d).slice(0, 3);
  const ti = state.timeIndex || 0, k = (ti === 2 ? 1 : ti === 1 ? 0.55 : 0.12) * (INDOOR.mode === 'mood' ? 1.25 : INDOOR.mode === 'bright' ? 0.8 : 1);
  lamps.forEach((L, i) => {
    const it = list[i];
    if (!it) { L.intensity = 0; return; }
    const [c, s] = LAMP_TYPES[it.f.type];
    L.color.setHex(c); L.intensity = s * k;
    L.position.set(it.x, it.f.type === 'pendant_bulbs' || it.f.type === 'string_lights' ? 1.9 : it.f.type === 'fireplace' || it.f.type === 'campfire' ? 0.7 : 1.3, it.z + (it.f.type === 'pendant_bulbs' || it.f.type === 'string_lights' ? 0.2 : 0));
  });
}
function tickIndoorLight(dt) {
  if (!state.insideHouse) return;
  INDOOR.t += dt;
  if (INDOOR.t < 1) return; // 1초마다 가까운 조명 다시 고르기 (가구를 옮겼을 때도)
  INDOOR.t = 0;
  placeIndoorLamps();
}
