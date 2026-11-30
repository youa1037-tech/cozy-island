// ============================================================================
// 4. ACWW 4x4 ACRE MAP GEOMETRY & COLLISION (ENCLOSED BY CLIFFS + OCEAN)
// ============================================================================
const WORLD_HALF = 40; // Expanded 5x5 Acre town: playable x: -37..37, z: -35..29
const TILE_SIZE = 2;

function riverCenterX(z) {
  if (z <= -4) {
    const t = (z + 37.5) / 33.5;
    return -11.5 + Math.sin(t * Math.PI) * 1.4 + t * 2.2;
  }
  if (z <= 13) {
    const t = (z + 4) / 17;
    const s = t * t * (3 - 2 * t);
    return -9.3 + s * 17.5;
  }
  const t = (z - 13) / 15;
  return 8.2 + Math.sin(t * Math.PI * 0.8) * 1.2;
}
function riverHalfWidth(z) {
  if (z > 26) return 3.8 + (z - 26) * 0.35; // 하구는 바다 쪽으로 넓어짐
  if (z > 24.5) return 3.8;
  if (z > 21.5) { const t = (z - 21.5) / 3; return 2.4 + 1.4 * t * t * (3 - 2 * t); } // 하구 쪽으로 부드럽게 넓어짐 (계단 없이)
  return 2.4;
}

const BRIDGES = [
  { x: riverCenterX(-8), z: -8, halfW: 3.6, halfL: 1.85 },
  { x: riverCenterX(13), z: 13, halfW: 3.6, halfL: 1.85 }
];

const PIER = { x: -5, zStart: 28.4, zEnd: 34.2, halfW: 1.5 };
// [지형] 강은 땅보다 한 단 낮게 파여 있다 (동물의숲식 흙벽 강가)
const RIVER_Y = -0.5;      // 강 수면 높이
const RIVER_BED_Y = -0.85; // 흙벽 아래 끝
const POND = { x: 27, z: -7, rx: 4.5, rz: 3.3 };
// [하구] 모래사장 높이 · 강 수면 높이. 강물은 해변을 지나며 바다 높이 쪽으로 천천히 올라간다
const OCEAN_SURFACE_Y = -0.286;
const MOUTH_WATER_Y = -0.40;
const RIVER_MOUTH_X = riverCenterX(28);
function beachYAt(z) { return -0.009 - 0.31 * Math.max(0, Math.min(1, (z - 24.5) / 2.2)); }
function riverSurfaceY(z) {
  const t = Math.max(0, Math.min(1, (z - 24.5) / 3));
  return RIVER_Y + (MOUTH_WATER_Y - RIVER_Y) * t * t * (3 - 2 * t);
}

function isOnBridge(x, z) {
  for (const b of BRIDGES) {
    if (Math.abs(x - b.x) <= b.halfW && Math.abs(z - b.z) <= b.halfL) return true;
  }
  return false;
}

function isOnPier(x, z) {
  return Math.abs(x - PIER.x) <= PIER.halfW && z >= PIER.zStart && z <= PIER.zEnd;
}

function isInRiver(x, z) {
  if (z < -38 || z > 30.2) return false;
  return Math.abs(x - riverCenterX(z)) < riverHalfWidth(z);
}

function isInPond(x, z) {
  const dx = (x - POND.x) / POND.rx;
  const dz = (z - POND.z) / POND.rz;
  return dx * dx + dz * dz < 1.0;
}

function isInOcean(x, z) {
  return z > 29.2 && !isOnPier(x, z);
}

function isWater(x, z) {
  if (isOnBridge(x, z) || isOnPier(x, z)) return false;
  return isInRiver(x, z) || isInPond(x, z) || isInOcean(x, z);
}

function getWaterZoneNearby(x, z, fx, fz) {
  const tx = x + fx * 2.2;
  const tz = z + fz * 2.2;
  if (tz > 29.2 && !isOnPier(tx, tz)) return { zone: 'ocean', tx, tz };
  if (isInPond(tx, tz)) return { zone: 'pond', tx, tz };
  if (isInRiver(tx, tz) && !isOnBridge(tx, tz)) return { zone: 'river', tx, tz };
  return null;
}

// ============================================================================
// [지형] 언덕(고지대) & 비탈길 — 동물의숲식 단(段) 지형
// 고지대는 직사각형, 비탈길은 두 높이를 잇는 경사로. 절벽 가장자리는 isBlocked에서 막는다.
// ============================================================================
const TERRACES = [
  // 북서쪽 언덕 (2단): 1단 위에 2단이 겹쳐 있음
  { id: 'nw1', x0: -38.5, x1: -15, z0: -36.5, z1: -21, h: 1.6 },
  { id: 'nw2', x0: -38.5, x1: -27, z0: -36.5, z1: -29, h: 3.2 },
  // 남동쪽 바닷가 언덕
  { id: 'se1', x0: 15, x1: 38.5, z0: 17, z1: 22.5, h: 1.6 }
];
// 비탈길: (x0..x1, z0..z1) 영역에서 axis 방향으로 hFrom → hTo
const RAMPS = [
  { x0: -21, x1: -17.6, z0: -21, z1: -17.4, axis: 'z', hFrom: 1.6, hTo: 0 },      // 1단 → 마을 (남쪽으로 내려감)
  { x0: -33.4, x1: -30.2, z0: -29, z1: -25.2, axis: 'z', hFrom: 3.2, hTo: 1.6 },  // 2단 → 1단
  { x0: 19.6, x1: 22.8, z0: 14.3, z1: 17, axis: 'z', hFrom: 0, hTo: 1.6 },        // 길(z=13) → 남동 언덕 (남쪽으로 올라감)
  { x0: -36.4, x1: -33.2, z0: -21, z1: -17.4, axis: 'z', hFrom: 1.6, hTo: 0 }     // [숲길] 서쪽 출구 → 마을
];
function rampAt(x, z) {
  for (const r of RAMPS) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) return r;
  return null;
}
function terrainHeight(x, z) {
  const r = rampAt(x, z);
  if (r) {
    const t = r.axis === 'z' ? (z - r.z0) / (r.z1 - r.z0) : (x - r.x0) / (r.x1 - r.x0);
    return r.hFrom + (r.hTo - r.hFrom) * t;
  }
  let h = 0;
  for (const tr of TERRACES) if (x >= tr.x0 && x <= tr.x1 && z >= tr.z0 && z <= tr.z1 && tr.h > h) h = tr.h;
  return h;
}
// 반경 r 안에 높이 차가 큰 곳(절벽 가장자리)이 있는지
function isCliffEdge(x, z, r) {
  const k = r * 0.75;
  const h0 = terrainHeight(x, z);
  const hs = [terrainHeight(x + k, z), terrainHeight(x - k, z), terrainHeight(x, z + k), terrainHeight(x, z - k),
    terrainHeight(x + k * 0.7, z + k * 0.7), terrainHeight(x - k * 0.7, z + k * 0.7), terrainHeight(x + k * 0.7, z - k * 0.7), terrainHeight(x - k * 0.7, z - k * 0.7)];
  for (const h of hs) if (Math.abs(h - h0) > 0.55) return true;
  return false;
}

function groundHeightAt(x, z) {
  if (state.insideHouse || state.insideMuseum || state.insideShop) return 0;
  if (inForest(x, z)) return forestGround(x, z); // 숲길 (world/forest.js)
  if (isOnPier(x, z)) return -0.05;
  if (isOnBridge(x, z)) {
    for (const b of BRIDGES) {
      if (Math.abs(x - b.x) <= b.halfW && Math.abs(z - b.z) <= b.halfL) {
        const t = Math.abs(x - b.x) / b.halfW;
        return bridgeDeckHeight(t);
      }
    }
  }
  if (z >= 24.5) {
    const t = Math.min(1, (z - 24.5) / 2.2);
    return -0.32 * t;
  }
  return terrainHeight(x, z);
}

const boxColliders = [];
const PATH_RECTS = [];
const circleColliders = [];

const LANDMARKS = {
  house1P: { x: -24.5, z: -14, doorX: -24.5, doorZ: -9.4, label: '1P 집' },
  house2P: { x: 25.5, z: 5, doorX: 25.5, doorZ: 9.6, label: '2P 집' },
  shop: { x: -24, z: 12, doorX: -24, doorZ: 16.6, label: '너굴 스타일 상점' },
  museum: { x: 22.5, z: -22, doorX: 22.5, doorZ: -16.6, label: '마을 박물관' },
  plaza: { x: 3, z: -8 },
  gate: { x: 0, z: -36.5 }
};

function isBlocked(x, z, radius) {
  const r = radius || 0.55;
  if (state.insideShop) return isBlockedInShop(x, z, r);
  if (state.insideMuseum) {
    const rm = state.museumRoom || 'lobby';
    if (rm === 'lobby') {
      if (x < MUSEUM_ORIGIN.x - 7.8 + r || x > MUSEUM_ORIGIN.x + 7.8 - r || z < MUSEUM_ORIGIN.z - 5.8 + r || z > MUSEUM_ORIGIN.z + 6.0 - r) return true;
      if (Math.abs(x - MUSEUM_ORIGIN.x) < 1.45 + r && Math.abs(z - (MUSEUM_ORIGIN.z - 1.2)) < 0.7 + r) return true;
      return false;
    }
    if (rm === 'fish') {
      if (x < MUSEUM_ORIGIN.x - 8.2 + r || x > MUSEUM_ORIGIN.x + 8.2 - r || z < MUSEUM_ORIGIN.z - 6.0 + r || z > MUSEUM_ORIGIN.z + 6.0 - r) return true;
      if (Math.abs(x - (MUSEUM_ORIGIN.x - 5.3)) < 1.7 + r && Math.abs(z - (MUSEUM_ORIGIN.z - 0.6)) < 3.4 + r) return true;
      if (Math.abs(x - (MUSEUM_ORIGIN.x + 5.3)) < 1.7 + r && Math.abs(z - (MUSEUM_ORIGIN.z - 0.6)) < 3.4 + r) return true;
      return false;
    }
    if (rm === 'cafe') {
      if (x < MUSEUM_ORIGIN.x - 6.8 + r || x > MUSEUM_ORIGIN.x + 6.8 - r || z < MUSEUM_ORIGIN.z - 5.2 + r || z > MUSEUM_ORIGIN.z + 5.2 - r) return true;
      if (Math.abs(x - (MUSEUM_ORIGIN.x - 2.6)) < 2.2 + r && Math.abs(z - (MUSEUM_ORIGIN.z - 2.4)) < 1.2 + r) return true;
      return false;
    }
    if (x < MUSEUM_ORIGIN.x - 7.6 + r || x > MUSEUM_ORIGIN.x + 7.6 - r || z < MUSEUM_ORIGIN.z - 5.6 + r || z > MUSEUM_ORIGIN.z + 5.6 - r) return true;
    return false;
  }
  if (state.insideHouse) {
    const h = state.houses[state.insideHouse];
    const half = getHouseRoomSize(h) / 2;
    const minX = INTERIOR_ORIGIN.x - half + 0.65 + r;
    const maxX = INTERIOR_ORIGIN.x + half - 0.65 - r;
    const minZ = INTERIOR_ORIGIN.z - half + 0.75 + r;
    const maxZ = INTERIOR_ORIGIN.z + half - 0.55 - r;
    if (x < minX || x > maxX || z < minZ || z > maxZ) return true;
    const bedX = INTERIOR_ORIGIN.x - (half - 1.7);
    const bedZ = INTERIOR_ORIGIN.z - (half - 1.9);
    if (Math.abs(x - bedX) < 1.05 + r && Math.abs(z - bedZ) < 1.35 + r) return true;
    return false;
  }
  // Enclosed by West/East cliffs (x = ±37.2), North cliff (z = -35.0), South ocean (or pier end)
  if (inForest(x, z)) { if (forestBlockedBase(x, z, r)) return true; } // 숲길 (world/forest.js)
  else {
  if (x < -37.2 || x > 37.2 || z < -35.0) return true;
  if (z > 28.7 && !isOnPier(x, z)) return true;
  if (z > PIER.zEnd - 0.4) return true;
  if (isWater(x, z)) return true;
  if (isCliffEdge(x, z, r)) return true; // 언덕 절벽은 비탈길로만 오르내릴 수 있음
  if (!isOnBridge(x, z) && !isOnPier(x, z)) {
    if (isWater(x + r * 0.65, z) || isWater(x - r * 0.65, z) || isWater(x, z + r * 0.65) || isWater(x, z - r * 0.65)) {
      return true;
    }
  }
  }
  for (const b of boxColliders) {
    if (Math.abs(x - b.x) < b.hw + r && Math.abs(z - b.z) < b.hd + r) return true;
  }
  for (const c of circleColliders) {
    if (c.off || (c.seasonal && landscapeSeason() !== 3)) continue;
    const dx = x - c.x, dz = z - c.z;
    if (dx * dx + dz * dz < (c.r + r) * (c.r + r)) return true;
  }
  return false;
}

function canFarmAt(gx, gz) {
  const wx = gx * TILE_SIZE;
  const wz = gz * TILE_SIZE;
  if (wx < -35 || wx > 35 || wz < -33 || wz > 23) return false;
  if (isInRiver(wx, wz) || isInPond(wx, wz) || isOnBridge(wx, wz)) return false;
  if (rampAt(wx, wz) || rampAt(wx + 0.9, wz) || rampAt(wx - 0.9, wz) || rampAt(wx, wz + 0.9) || rampAt(wx, wz - 0.9)) return false;
  if (isCliffEdge(wx, wz, 1.25)) return false; // 밭 한 칸이 절벽에 걸치지 않게
  if (wx > -4.2 && wx < 10.2 && wz > -14.4 && wz < -1.6) return false;
  if (isBlocked(wx, wz, 0.7)) return false;
  return true;
}

