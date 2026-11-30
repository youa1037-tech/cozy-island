
function saveGame() {
  if (typeof NET !== 'undefined' && NET.mode === 'guest') return; // 손님 기기는 방장 마을을 저장하지 않음
  try {
    const plotsArr = [];
    state.plots.forEach((pl) => {
      plotsArr.push({ gx: pl.gx, gz: pl.gz, cropId: pl.cropId, stage: pl.stage, watered: pl.watered });
    });
    const payload = {
      bells: state.pdata[1].bells,
      p2: { bells: state.pdata[2].bells, inventory: state.pdata[2].inventory },
      bond: state.bond,
      day: state.day,
      timeIndex: state.timeIndex,
      leafFurnitureMode: state.leafFurnitureMode,
      inventory: state.pdata[1].inventory,
      plots: plotsArr,
      placedFurniture: state.placedFurniture.map((f) => ({ type: f.type, x: f.x, z: f.z, rot: f.rot })),
      museumDonations: state.museumDonations,
      shopToday: state.shopToday,
      daily: state.daily,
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
    localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
  } catch (e) {}
}

function loadGame() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    if (typeof data.bells === 'number') state.pdata[1].bells = data.bells;
    if (data.p2) {
      if (typeof data.p2.bells === 'number') state.pdata[2].bells = data.p2.bells;
      if (data.p2.inventory) {
        const inv2 = state.pdata[2].inventory;
        inv2.seeds = Object.assign(inv2.seeds, data.p2.inventory.seeds || {});
        inv2.furniture = Object.assign(inv2.furniture, data.p2.inventory.furniture || {});
        inv2.harvest = data.p2.inventory.harvest || {};
      }
    }
    if (data.bond && typeof data.bond.points === 'number') state.bond = Object.assign(state.bond, data.bond);
    if (data.daily && data.daily.trees) state.daily = data.daily;
    if (data.shopToday && Array.isArray(data.shopToday.sold)) state.shopToday = { day: data.shopToday.day || 0, sold: data.shopToday.sold.slice(), soldBells: data.shopToday.soldBells || 0 };
    if (typeof data.day === 'number') state.day = data.day;
    if (typeof data.timeIndex === 'number') state.timeIndex = data.timeIndex;
    if (typeof data.leafFurnitureMode === 'boolean') state.leafFurnitureMode = data.leafFurnitureMode;
    if (data.inventory) {
      const inv1 = state.pdata[1].inventory;
      inv1.seeds = Object.assign(inv1.seeds, data.inventory.seeds || {});
      inv1.furniture = Object.assign(inv1.furniture, data.inventory.furniture || {});
      inv1.harvest = data.inventory.harvest || {};
    }
    if (Array.isArray(data.plots)) {
      state.plots.forEach((pl) => scene.remove(pl.group));
      state.plots.clear();
      data.plots.forEach((pl) => createOrUpdatePlot(pl.gx, pl.gz, pl.cropId, pl.stage, pl.watered));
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
        state.placedFurniture.push({ id: Date.now() + Math.random(), type: f.type, x: f.x, z: f.z, rot: f.rot || 0, mesh });
      });
    }
    if (data.museumDonations) state.museumDonations = data.museumDonations;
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
    return true;
  } catch (e) {
    return false;
  }
}
