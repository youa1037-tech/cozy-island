// ============================================================================
// [가구 충돌] 놓은 가구를 뚫고 지나가지 못하게
//  - 가구마다 바닥에 차지하는 네모(반폭 hw · 반깊이 hd, 가구 기준 좌표)를 두고, 가구 방향(rot)대로 돌려서 검사
//  - 러그·돗자리·징검다리·벽걸이처럼 밟거나 벽에 거는 것은 막지 않음
//  - 이미 가구 안에 서 있으면(앉았다 일어났을 때 등) 그 가구에서 멀어지는 쪽으로는 움직일 수 있음
//  - 캐릭터 이동에만 씀 (밭·나무·물건 놓기 같은 다른 검사에는 영향 없음)
// ============================================================================
const FURN_FOOT = {
  bench: [1.0, 0.3], lamp: [0.2, 0.2], table: [0.95, 0.75], flowerpot: [0.3, 0.3], fence: [0.95, 0.12], fountain: [0.8, 0.8],
  sofa: [0.9, 0.38], bookshelf: [0.6, 0.25], desk: [0.7, 0.33], desk2: [1.3, 0.33], plant: [0.3, 0.3], standlamp: [0.22, 0.22],
  table_round: [0.5, 0.5], tv: [0.45, 0.3], projector: [0.9, 0.3], fireplace: [0.8, 0.35], clock: [0.3, 0.22],
  telescope: [0.4, 0.4], campfire: [0.55, 0.55], star_lantern: [0.2, 0.2], moon_chair: [0.45, 0.4], star_lamp: [0.2, 0.2], firefly_jar: [0.15, 0.15],
  scarecrow: [0.3, 0.3], well: [0.8, 0.8], wood_cart: [0.9, 0.5], haybale: [0.5, 0.35], signpost: [0.15, 0.15], parasol: [0.15, 0.15],
  sunbed: [0.35, 0.9], surfboard: [0.25, 0.12], cooler: [0.35, 0.25], mailbox_deco: [0.2, 0.2], windmill: [0.6, 0.6],
  kitchen_island: [0.8, 0.4], mini_fridge: [0.35, 0.3], turntable: [0.4, 0.3], aquarium: [0.68, 0.27], jar: [0.25, 0.25], keg: [0.35, 0.35],
  retro_fridge: [0.5, 0.38], retro_stove: [0.5, 0.35], sink_counter: [0.72, 0.36], cloth_table: [0.8, 0.8], banker_lamp: [0.15, 0.15],
  film_projector: [0.32, 0.22], wire_chair: [0.27, 0.27], gingham_chair: [0.27, 0.27], velvet_sofa: [0.85, 0.4], drawer_cart: [0.36, 0.28],
  desk_fan: [0.2, 0.2], antique_globe: [0.3, 0.3], wardrobe: [0.6, 0.3], retro_vacuum: [0.3, 0.3], blue_vase: [0.27, 0.27], floor_books: [0.3, 0.2],
  kids_bed: [0.55, 1.0], teepee: [0.8, 0.8], rocking_horse: [0.25, 0.45], teddy_bear: [0.35, 0.35], bunny_figure: [0.2, 0.25], patch_chair: [0.4, 0.38],
  moon_lamp: [0.4, 0.4], cloud_lamp: [0.25, 0.25], crate_table: [0.3, 0.25], wood_stool: [0.2, 0.2],
};
// 막지 않는 것: 러그·돗자리·징검다리·가제보(안으로 들어감)·꽃 아치(지나감)·벽걸이·쿠션·작은 책상 소품
const FURN_PASS = new Set(['rug', 'picnic_mat', 'stepstone', 'gazebo', 'flower_arch', 'wall_frame', 'kitchen_shelf', 'wall_clock', 'string_lights', 'star_garland', 'star_cushion']);
function furnFoot(type) {
  if (FURN_PASS.has(type)) return null;
  const F = FURNITURE_CATALOG[type];
  if (FURN_FOOT[type]) return FURN_FOOT[type];
  if (F && F.desk) return [0.15, 0.15]; // 바닥에 둔 책상 소품
  return [0.35, 0.35];
}
function furnHere() { // [가구, 세계 x, z]
  if (state.insideShop || state.insideMuseum) return [];
  if (state.insideHouse) { const h = state.houses[state.insideHouse]; return h ? (h.furniture || []).map((f) => [f, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z]) : []; }
  return state.placedFurniture.map((f) => [f, f.x, f.z]);
}
// (x,z)에 반지름 r인 몸이 가구 f와 겹치는지
function furnHit(f, fx, fz, x, z, r) {
  const ft = furnFoot(f.type);
  if (!ft) return false;
  const dx = x - fx, dz = z - fz;
  if (dx * dx + dz * dz > 9) return false;
  const c = Math.cos(f.rot || 0), s = Math.sin(f.rot || 0);
  const lx = c * dx - s * dz, lz = s * dx + c * dz; // 가구 기준 좌표
  return Math.abs(lx) < ft[0] + r && Math.abs(lz) < ft[1] + r;
}
// 이동용 검사: 지금 위치(ox,oz)에서 이미 겹친 가구는 무시 (끼어서 못 움직이는 일 방지)
function furnBlocked(x, z, r, ox, oz) {
  const rr = r * 0.75; // 가구는 조금 너그럽게 (붙어 설 수 있게)
  for (const [f, fx, fz] of furnHere()) {
    if (!furnHit(f, fx, fz, x, z, rr)) continue;
    if (ox !== undefined && furnHit(f, fx, fz, ox, oz, rr)) continue;
    return true;
  }
  return false;
}
function moveBlocked(x, z, r, ox, oz) { return isBlocked(x, z, r) || furnBlocked(x, z, r, ox, oz); }
