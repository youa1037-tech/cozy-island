
// 저장 데이터 만들기 / 적용하기 (로컬 저장과 공유 섬 저장이 같은 형식을 씀)
// - 'p1'/'p2'는 항상 실제 자리(seat) 기준. 2P 자리 사람이 혼자 놀 땐 화면상 1P 슬롯에 2P 데이터를 쓰므로 seatData()로 바꿔 읽음
function seatData(seat) { return (typeof CLOUD !== 'undefined' && CLOUD.swapped) ? state.pdata[3 - seat] : state.pdata[seat]; }
function seatPid(seat) { return (typeof CLOUD !== 'undefined' && CLOUD.swapped) ? 3 - seat : seat; }

function saveGame() {
  if (typeof NET !== 'undefined' && NET.mode === 'guest') return; // 손님 기기는 방장 마을을 저장하지 않음
  try {
    const payload = buildSavePayload();
    rotateSaveBackup(payload); // 날이 바뀌면 이전 저장을 하루 전 백업으로 (systems/save-version.js)
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    if (typeof cloudQueueSave === 'function') cloudQueueSave(payload);
  } catch (e) {}
}

function buildSavePayload() {
  {
    const plotsArr = [];
    state.plots.forEach((pl) => {
      plotsArr.push({ gx: pl.gx, gz: pl.gz, cropId: pl.cropId, stage: pl.stage, watered: pl.watered, fert: pl.fert || null, dead: !!pl.dead, care: pl.care || [], h: !!pl.harvested });
    });
    const payload = {
      v: SAVE_VERSION,
      savedAt: Date.now(),
      bells: seatData(1).bells,
      p2: { bells: seatData(2).bells, inventory: seatData(2).inventory },
      drops: state.droppedItems.map((d) => ({ c: d.category, i: d.itemId, o: d.customItemObj || null, x: +d.x.toFixed(2), z: +d.z.toFixed(2), g: d.gift || null })),
      bond: state.bond,
      day: state.day,
      timeIndex: state.timeIndex,
      leafFurnitureMode: state.leafFurnitureMode,
      inventory: seatData(1).inventory,
      plots: plotsArr,
      placedFurniture: state.placedFurniture.map((f) => ({ type: f.type, x: f.x, z: f.z, rot: f.rot, proc: f.proc || null })),
      museumDonations: state.museumDonations,
      shopToday: state.shopToday,
      daily: state.daily,
      trees: state.trees,
      fishDex: state.fishDex,
      bugs: state.bugs || {},
      catalog: state.catalog || {},
      catalogSets: state.catalogSets || {},
      toys: state.toys || {},
      cook: state.cook || {},
      together: state.together || {},
      islandLog: state.islandLog || [],
      museumTags: state.museumTags || {},
      events: state.events || {},
      clock: state.clock || null,
      focusStats: state.focusStats || {},
      desks: state.desks || {},
      deskPrize: state.deskPrize || {},
      yard: state.yard || {},
      boardNotes: state.boardNotes || [],
      boardSeq: state.boardSeq || 0,
      fortune: state.fortune || {},
      stats: state.stats || {},
      goals: state.goals || {},
      watchKit: state.watchKit || 0,
      mail: state.mail,
      houses: {
        '1P': {
          wallIdx: state.houses['1P'].wallIdx,
          floorIdx: state.houses['1P'].floorIdx,
          roofIdx: state.houses['1P'].roofIdx || 0,
          level: state.houses['1P'].level || 1,
          furniture: state.houses['1P'].furniture.map((f) => ({ type: f.type, x: f.x, z: f.z, rot: f.rot }))
        },
        '2P': {
          wallIdx: state.houses['2P'].wallIdx,
          floorIdx: state.houses['2P'].floorIdx,
          roofIdx: state.houses['2P'].roofIdx || 1,
          level: state.houses['2P'].level || 1,
          furniture: state.houses['2P'].furniture.map((f) => ({ type: f.type, x: f.x, z: f.z, rot: f.rot }))
        }
      }
    };
    return finishSavePayload(payload); // 버전 번호 + 모르는 칸 보존 (systems/save-version.js)
  }
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    return applySaveData(JSON.parse(raw));
  } catch (e) {
    return false;
  }
}

function applySaveData(data) {
  try {
    if (!data || typeof data !== 'object') return false;
    data = prepareSaveData(data); // 옛 버전 → 지금 형식, 이상한 값 고치기 (systems/save-version.js)
    if (typeof data.bells === 'number') seatData(1).bells = data.bells;
    if (data.p2) {
      if (typeof data.p2.bells === 'number') seatData(2).bells = data.p2.bells;
      if (data.p2.inventory) {
        const inv2 = seatData(2).inventory;
        inv2.seeds = Object.assign(inv2.seeds, data.p2.inventory.seeds || {});
        inv2.furniture = Object.assign(inv2.furniture, data.p2.inventory.furniture || {});
        inv2.harvest = data.p2.inventory.harvest || {};
        inv2.tools = data.p2.inventory.tools && typeof data.p2.inventory.tools === 'object' ? data.p2.inventory.tools : undefined; // 없으면 예전 섬: 도구 다 있음
        { const c = data.p2.inventory.carry; if (c && FURNITURE_CATALOG[c.type]) inv2.furniture[c.type] = (inv2.furniture[c.type] || 0) + 1; inv2.carry = null; } // 들고 있던 가구는 가방으로
      }
    }
    if (data.bond && typeof data.bond.points === 'number') state.bond = Object.assign(state.bond, data.bond);
    if (data.daily && data.daily.trees) state.daily = data.daily;
    if (data.shopToday && Array.isArray(data.shopToday.sold)) state.shopToday = { day: data.shopToday.day || 0, sold: data.shopToday.sold.slice(), soldBells: data.shopToday.soldBells || 0 };
    if (typeof data.day === 'number') state.day = data.day;
    if (typeof data.timeIndex === 'number') state.timeIndex = data.timeIndex;
    if (typeof data.leafFurnitureMode === 'boolean') state.leafFurnitureMode = data.leafFurnitureMode;
    if (data.inventory) {
      const inv1 = seatData(1).inventory;
      inv1.seeds = Object.assign(inv1.seeds, data.inventory.seeds || {});
      inv1.furniture = Object.assign(inv1.furniture, data.inventory.furniture || {});
      inv1.harvest = data.inventory.harvest || {};
      inv1.tools = data.inventory.tools && typeof data.inventory.tools === 'object' ? data.inventory.tools : undefined; // 없으면 예전 섬: 도구 다 있음
      { const c = data.inventory.carry; if (c && FURNITURE_CATALOG[c.type]) inv1.furniture[c.type] = (inv1.furniture[c.type] || 0) + 1; inv1.carry = null; } // 들고 있던 가구는 가방으로
    }
    if (Array.isArray(data.plots)) {
      state.plots.forEach((pl) => scene.remove(pl.group));
      state.plots.clear();
      data.plots.forEach((pl) => createOrUpdatePlot(pl.gx, pl.gz, pl.cropId && CROPS[pl.cropId] ? pl.cropId : null, pl.stage, pl.watered, { fert: pl.fert || null, dead: !!pl.dead, care: pl.care || [], harvested: !!pl.h }));
    }
    if (Array.isArray(data.placedFurniture)) {
      state.placedFurniture.forEach((f) => scene.remove(f.mesh));
      state.placedFurniture = [];
      data.placedFurniture.forEach((f) => {
        if (!FURNITURE_CATALOG[f.type]) return;
        const mesh = buildFurnitureMesh(f.type);
        mesh.position.set(f.x, groundHeightAt(f.x, f.z), f.z);
        mesh.rotation.y = f.rot || 0;
        scene.add(mesh);
        state.placedFurniture.push({ id: Date.now() + Math.random(), type: f.type, x: f.x, z: f.z, rot: f.rot || 0, mesh, proc: f.proc || null });
      });
      refreshMachineMarks();
    }
    if (data.museumDonations) state.museumDonations = data.museumDonations;
    if (data.fishDex && typeof data.fishDex === 'object') state.fishDex = data.fishDex;
    state.bugs = data.bugs && typeof data.bugs === 'object' ? data.bugs : {};
    state.islandLog = Array.isArray(data.islandLog) ? data.islandLog.slice(-30) : [];
    state.clock = data.clock && typeof data.clock === 'object' ? data.clock : null;
    ['catalog', 'catalogSets', 'toys', 'together', 'museumTags', 'events', 'cook'].forEach((k) => { state[k] = data[k] && typeof data[k] === 'object' ? data[k] : {}; });
    if (data.focusStats && typeof data.focusStats === 'object') state.focusStats = data.focusStats;
    if (data.watchKit) state.watchKit = 1;
    state.desks = data.desks && typeof data.desks === 'object' ? data.desks : {};
    state.deskPrize = data.deskPrize && typeof data.deskPrize === 'object' ? data.deskPrize : {};
    state.yard = data.yard && typeof data.yard === 'object' ? data.yard : {};
    state.boardNotes = Array.isArray(data.boardNotes) ? data.boardNotes : [];
    state.boardSeq = data.boardSeq || 0;
    state.fortune = data.fortune && typeof data.fortune === 'object' ? data.fortune : {};
    state.stats = data.stats && typeof data.stats === 'object' ? data.stats : {};
    state.goals = data.goals && typeof data.goals === 'object' ? data.goals : {};
    if (data.mail && typeof data.mail === 'object') state.mail = { 1: Array.isArray(data.mail[1]) ? data.mail[1] : [], 2: Array.isArray(data.mail[2]) ? data.mail[2] : [] };
    if (Array.isArray(data.drops)) {
      state.droppedItems.forEach((d) => { scene.remove(d.mesh); disposeGeometries(d.mesh); });
      state.droppedItems = [];
      data.drops.forEach((d) => {
        if (d.c === 'furniture' && !FURNITURE_CATALOG[d.i]) return;
        if (d.c === 'seed' && !CROPS[d.i]) return;
        spawnDroppedItem(d.c, d.i, d.x, d.z, d.o || undefined, d.g || null);
      });
    }
    if (data.houses) {
      ['1P', '2P'].forEach((k) => {
        if (data.houses[k]) {
          state.houses[k].wallIdx = data.houses[k].wallIdx || 0;
          state.houses[k].floorIdx = data.houses[k].floorIdx || 0;
          state.houses[k].roofIdx = typeof data.houses[k].roofIdx === 'number' ? data.houses[k].roofIdx : (k === '1P' ? 0 : 1);
          state.houses[k].level = data.houses[k].level || 1;
          applyHouseExterior(k);
          state.houses[k].furniture = (data.houses[k].furniture || []).filter((f) => FURNITURE_CATALOG[f.type]).map((f) => ({
            id: Date.now() + Math.random(), type: f.type, x: f.x, z: f.z, rot: f.rot || 0
          }));
        }
      });
    }
    if (data.trees && typeof data.trees === 'object') {
      state.trees = { base: data.trees.base && typeof data.trees.base === 'object' ? data.trees.base : {}, planted: Array.isArray(data.trees.planted) ? data.trees.planted : [] };
    }
    if (typeof treeFieldSync === 'function' && TF.ready) treeFieldSync();
    if (typeof seedBeachFurniture === 'function') seedBeachFurniture(); // 옛 저장: 해변 소품을 가구로 (systems/beach-deco.js)
    if (typeof seedWildFlowers === 'function') seedWildFlowers(); // 옛 저장: 들꽃을 꽃 시스템으로 (systems/flowers.js)
    if (typeof bedMigrate === 'function') { bedMigrate('1P'); bedMigrate('2P'); } // 옛 저장: 붙박이 침대 → 침대 가구 (systems/beds.js)
    if (typeof seedTownDecor === 'function') seedTownDecor(); // 옛 저장: 마을 고정 장식 → 가구 (systems/town-deco.js)
    return true;
  } catch (e) {
    return false;
  }
}
