
function getContextPrompt(p) {
  if (canWish()) return '🌠 별똥별! 소원 빌기';
  { const fg = forestGatePrompt(p); if (fg) return fg; } // 관문 ↔ 숲길 (world/forest.js)
  { const ck = cookPrompt(p); if (ck) return ck; } // 조리대 (systems/cooking.js)
  { const tp1 = tablePrompt(p); if (tp1) return tp1; } // 상 차리기
  { const yp = yardPrompt(p); if (yp) return yp; } // 우물·이정표·턴테이블·어항 등 (systems/yard-deco.js)
  { const tg0 = togetherPrompt(p); if (tg0) return tg0; } // 커피·응원 (systems/together.js)
  { const ev0 = eventPrompt(p); if (ev0) return ev0; } // 광장 행사 트리 (systems/events.js)
  { const xp0 = xmasPrompt(p); if (xp0) return xp0; } // 크리스마스 (systems/xmas-deco.js)
  { const sp0 = streetPrompt(p); if (sp0) return sp0; } // 자판기·축구공·수돗가 (systems/street-deco.js)
  { const tp0 = toyPrompt(p); if (tp0) return tp0; } // 민들레 · 불 쬐기 (systems/toys.js)
  { const np = netPrompt(p); if (np) return np; }
  if (p.fishing) return p.fishing.state === 'fly' ? '🎣 휙~' : p.fishing.state === 'bite' ? '지금 낚아채기!' : p.fishing.state === 'nibble' ? '톡… 아직 기다려요' : p.fishing.state === 'approach' ? '물고기가 다가와요…' : '낚싯대 거두기';
  if (state.insideShop) { const t = getShopTarget(p); return t ? t.label : ''; }
  { const dp = deskPlacePrompt(p); if (dp) return dp; } // 소품을 들고 책상 앞 (systems/desk.js)
  { const sp = seatPrompt(p); if (sp) return sp; }
  { const mp = mailboxPrompt(p); if (mp) return mp; }
  { const wp = watchPrompt(p); if (wp) return wp; }
  { const tp = telescopePrompt(p); if (tp) return tp; }
  { const bp = boardPrompt(p); if (bp) return bp; }
  { const fp = fountainPrompt(p); if (fp) return fp; } // 분수 동전 (world/plaza.js)
  { const mp2 = machinePrompt(p); if (mp2) return mp2; }
  if (state.insideMuseum) {
    const rm = state.museumRoom || 'lobby';
    if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z + 5.2) < 1.9) {
      return rm === 'lobby' ? '마을로 나가기' : '로비로 돌아가기';
    }
    if (rm === 'lobby') {
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z - 1.2) < 2.4) return '박물관 기증 & 도감 열기';
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x - 4.6, MUSEUM_ORIGIN.z - 5.2) < 1.8) return '물고기 전시실 들어가기';
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z - 5.2) < 1.8) return '화석·자연 전시실 들어가기';
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x + 4.6, MUSEUM_ORIGIN.z - 5.2) < 1.8) return '명화 전시실 들어가기';
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x - 6.8, MUSEUM_ORIGIN.z - 3.5) < 2.1) return '2층 천문대 올라가기';
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x + 6.8, MUSEUM_ORIGIN.z - 3.5) < 2.1) return '지하 카페 내려가기';
    } else if (rm === 'fish') {
      { const aq = aquaPrompt(p); if (aq) return aq; } // 유리 톡톡 · 명판 (systems/aquarium.js)
    } else if (rm === 'cafe') {
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x - 2.6, MUSEUM_ORIGIN.z - 1.5) < 2.4) return '사이폰 커피 마시기 (200벨)';
    } else if (rm === 'astro') {
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z - 1.2) < 2.5) return '천체 망원경으로 별자리 보기';
    }
    return '';
  }
  if (dist2D(p.x, p.z, LANDMARKS.shop.doorX, LANDMARKS.shop.doorZ) < 2.8) return '상점 들어가기';
  if (dist2D(p.x, p.z, LANDMARKS.museum.doorX, LANDMARKS.museum.doorZ) < 2.9) return '박물관 들어가기';
  for (const fs of state.fossilSpots) { if (!fs.dug && dist2D(p.x, p.z, fs.x, fs.z) < 1.9) return '화석 발굴하기'; }
  if (state.insideHouse) {
    const half = getHouseRoomSize(state.houses[state.insideHouse]) / 2;
    if (dist2D(p.x, p.z, INTERIOR_ORIGIN.x, INTERIOR_ORIGIN.z + half - 0.85) < 1.75) return '마을로 나가기';
    if (dist2D(p.x, p.z, INTERIOR_ORIGIN.x - (half - 1.7), INTERIOR_ORIGIN.z - (half - 1.9)) < 2.15) return '침대에서 휴식 (다음 날)';
    if (state.tool === 'decor') {
      const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
      const lx = (p.x + fx * 1.6) - INTERIOR_ORIGIN.x;
      const lz = (p.z + fz * 1.6) - INTERIOR_ORIGIN.z;
      const hList = state.houses[state.insideHouse].furniture;
      const nearIn = hList.find((f) => dist2D(lx, lz, f.x, f.z) < 1.25);
      if (nearIn) return `${FURNITURE_CATALOG[nearIn.type].name} 가방에 회수`;
      return `${FURNITURE_CATALOG[state.selectedFurniture].name} 실내 배치 (R 회전)`;
    }
    return '주머니에서 가구를 꺼내 실내 꾸미기';
  }
  if (dist2D(p.x, p.z, LANDMARKS.house1P.doorX, LANDMARKS.house1P.doorZ) < 2.6) return '1P 집 들어가기 (집꾸미기)';
  if (dist2D(p.x, p.z, LANDMARKS.house2P.doorX, LANDMARKS.house2P.doorZ) < 2.6) return '2P 집 들어가기 (집꾸미기)';

  { const rf = getFacingRock(p); if (rf) return rf.label; }
  // Nearby dropped leaf/item
  const nearDrop = state.droppedItems.find((d) => dist2D(p.x, p.z, d.x, d.z) < 1.85);
  if (nearDrop) return nearDrop.gift ? `🎁 ${nearDrop.gift.from}P의 선물 열기` : `${nearDrop.label} 줍기`;

  for (const s of state.shells) {
    if (!s.collected && dist2D(p.x, p.z, s.x, s.z) < 1.8) return `${SHELL_KINDS[s.kind || 'pearl'].name} 줍기`;
  }
  if (inForest(p.x, p.z)) return ''; // 숲길에선 밭·나무 심기 없음
  if (state.tool === 'axe') { const at = axeTarget(p); if (at) return at.label; }
  if (state.tool === 'sapling') return saplingPrompt(p);
  { const dt = getDailyTarget(p); if (dt) return dt.label; }

  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const tx = p.x + fx * 1.65, tz = p.z + fz * 1.65;
  const gx = Math.round(tx / TILE_SIZE), gz = Math.round(tz / TILE_SIZE);
  const plot = state.plots.get(`${gx},${gz}`);

  if (isRipe(plot)) return `${CROPS[plot.cropId].name} 수확하기`;
  if (plot && plot.dead) return '시든 작물 치우기';
  if (state.tool === 'hoe') return plot && !plot.cropId ? '밭 덮기 (되돌리기)' : plot ? '' : '밭 갈기';
  if (state.tool === 'seed') return inSeason(state.selectedSeed, state.day) ? `${CROPS[state.selectedSeed].name} 씨앗 심기` : `${CROPS[state.selectedSeed].name}: ${seasonsText(CROPS[state.selectedSeed])}에 심어요`;
  if (state.tool === 'fert' && FERTILIZERS[state.selectedFert]) return `${FERTILIZERS[state.selectedFert].name} 뿌리기`;
  if (state.tool === 'water') {
    if (waterLeft(p) < WATER_MAX && getWaterZoneNearby(p.x, p.z, fx, fz)) return `💧 물뿌리개 채우기 (${waterLeft(p)}/${WATER_MAX})`;
    return waterLeft(p) > 0 ? `작물에 물 주기 (💧${waterLeft(p)}/${WATER_MAX})` : '💧 물뿌리개가 비었어요 (우물·물가에서 채우기)';
  }
  if (state.tool === 'fish') return getWaterZoneNearby(p.x, p.z, fx, fz) ? '🎣 던지기 · 꾹 누르면 멀리' : castTarget(p, 1) ? '🎣 꾹 눌러서 멀리 던지기' : '물가로 다가가세요';
  if (state.tool === 'decor') {
    const nearF = state.placedFurniture.find((f) => dist2D(tx, tz, f.x, f.z) < 1.3);
    if (nearF) return `${FURNITURE_CATALOG[nearF.type].name} 가방에 회수`;
    return `${FURNITURE_CATALOG[state.selectedFurniture].name} 배치 (R 회전)`;
  }
  return '';
}

function addHarvestItem(id, name, icon, price) {
  if (!state.inventory.harvest[id]) state.inventory.harvest[id] = { id, name, icon, price, count: 0 };
  state.inventory.harvest[id].count += 1;
}

function performAction(p) {
  ACTIVE_PID = p.id; // 이 행동의 결과(아이템·벨·도구)는 행동한 플레이어 것
  if (tryForestGate(p)) return; // 관문 ↔ 숲길 (world/forest.js)
  if (tryWishAction(p)) return; // 별똥별이 지나가는 순간엔 소원이 먼저 (world/night.js)
  if (socialActionKey(p)) return; // 선물 열기·요청 수락 등 2인 상호작용이 먼저
  if (tryCookAction(p)) return; // 조리대 앞: 요리 창 (systems/cooking.js)
  if (tryTableAction(p)) return; // 상 차리기 (systems/cooking.js)
  if (tryYardAction(p)) return; // 소품 상호작용 (systems/yard-deco.js)
  if (tryTogetherAction(p)) return; // 커피·응원 (systems/together.js)
  if (tryEventAction(p)) return; // 광장 행사 트리 (systems/events.js)
  if (tryXmasAction(p)) return; // 크리스마스 (systems/xmas-deco.js)
  if (tryStreetAction(p)) return; // 자판기·축구공·수돗가 (systems/street-deco.js)
  if (tryToyAction(p)) return; // 민들레 · 불 쬐기 (systems/toys.js)
  if (trySwingNet(p)) return; // 잠자리채: 친구 퐁 · 반딧불이 (systems/bugnet.js)
  if (!p.fishing && tryDeskPlaceAction(p)) return; // 책상 소품 올리기 · 몰래 두기 (systems/desk.js)
  if (!p.fishing && trySitAction(p)) return; // 벤치 앉기·일어나기
  if (!p.fishing && tryMailboxAction(p)) return; // 우편함
  if (!p.fishing && tryWatchAction(p)) return; // TV·빔프로젝터 리모컨 (systems/watch.js)
  if (!p.fishing && tryTelescopeAction(p)) return; // 망원경 (world/night.js)
  if (!p.fishing && tryBoardAction(p)) return; // 게시판 (날씨 예보)
  if (tryFountainAction(p)) return; // 분수에 동전 던지기 · 오늘의 운세
  if (!p.fishing && tryMachineAction(p)) return; // 잼 병 · 주스 통
  // 1. Fishing reel-in
  if (p.fishing) { reelIn(p); return; } // 간보기 중이면 도망, 입질 때면 낚음 (systems/fishing.js)

  // 1.5 상점 실내
  if (state.insideShop) { performShopAction(p); return; }
  if (inForest(p.x, p.z)) { showToast('🌲 숲길은 산책·곤충 잡기 구역이에요 (잠자리채 7)'); return; }

  // 2. Shop Door
  if (state.insideMuseum) {
    const rm = state.museumRoom || 'lobby';
    if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z + 5.2) < 1.9) {
      if (rm === 'lobby') exitMuseum(); else switchMuseumRoom('lobby');
      return;
    }
    if (rm === 'lobby') {
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z - 1.2) < 2.4) { openMuseumModal(); return; }
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x - 4.6, MUSEUM_ORIGIN.z - 5.2) < 1.8) { switchMuseumRoom('fish'); return; }
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z - 5.2) < 1.8) { switchMuseumRoom('fossil'); return; }
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x + 4.6, MUSEUM_ORIGIN.z - 5.2) < 1.8) { switchMuseumRoom('art'); return; }
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x - 6.8, MUSEUM_ORIGIN.z - 3.5) < 2.1) { switchMuseumRoom('astro'); return; }
      if (dist2D(p.x, p.z, MUSEUM_ORIGIN.x + 6.8, MUSEUM_ORIGIN.z - 3.5) < 2.1) { switchMuseumRoom('cafe'); return; }
    } else if (rm === 'fish' && tryAquaAction(p)) { return;
    } else if (rm === 'cafe' && dist2D(p.x, p.z, MUSEUM_ORIGIN.x - 2.6, MUSEUM_ORIGIN.z - 1.5) < 2.4) {
      if (state.bells < 200) { showToast('☕ 커피 한 잔은 200벨입니다!'); return; }
      state.bells -= 200; updateHUD(); saveGame(); SFX.coin();
      showToast('☕ 따뜻한 비둘기 둥지 블렌드 커피를 마셨습니다! 기분이 포근해집니다.');
      return;
    } else if (rm === 'astro' && dist2D(p.x, p.z, MUSEUM_ORIGIN.x, MUSEUM_ORIGIN.z - 1.2) < 2.5) {
      SFX.harvest();
      showToast('🔭 망원경 너머로 반짝이는 밤하늘의 별자리가 보입니다!');
      return;
    }
    showToast('안내 데스크에서 기증하거나 상단 바·아치문을 통해 각 전시실로 이동할 수 있어요.');
    return;
  }
  if (dist2D(p.x, p.z, LANDMARKS.shop.doorX, LANDMARKS.shop.doorZ) < 2.8) { enterShop(); return; }
  if (dist2D(p.x, p.z, LANDMARKS.museum.doorX, LANDMARKS.museum.doorZ) < 2.9) { enterMuseum(); return; }

  // 2.5 Inside House Interactions (Exit, Bed Rest, Indoor Decorating)
  if (state.insideHouse) {
    const half = getHouseRoomSize(state.houses[state.insideHouse]) / 2;
    if (dist2D(p.x, p.z, INTERIOR_ORIGIN.x, INTERIOR_ORIGIN.z + half - 0.85) < 1.75) { exitHouse(); return; }
    if (dist2D(p.x, p.z, INTERIOR_ORIGIN.x - (half - 1.7), INTERIOR_ORIGIN.z - (half - 1.9)) < 2.15) { showToast('침대에 자리가 없어요'); return; }
    if (state.tool === 'decor') {
      const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
      const lx = Math.round((p.x + fx * 1.6) - INTERIOR_ORIGIN.x);
      const lz = Math.round((p.z + fz * 1.6) - INTERIOR_ORIGIN.z);
      const h = state.houses[state.insideHouse];
      const idx = h.furniture.findIndex((f) => dist2D(lx, lz, f.x, f.z) < 1.25);
      if (idx >= 0 && (deskBlockRemove(h.furniture[idx], state.insideHouse) || yardBlockRemove(h.furniture[idx], state.insideHouse))) return;
      if (idx >= 0) {
        const removed = h.furniture.splice(idx, 1)[0];
        if (removed.mesh) { scene.remove(removed.mesh); disposeGeometries(removed.mesh); }
        state.inventory.furniture[removed.type] = (state.inventory.furniture[removed.type] || 0) + 1;
        SFX.place();
        showToast(`📦 ${FURNITURE_CATALOG[removed.type].name}을(를) 가방에 회수했습니다.`);
        document.getElementById('hra-score').textContent = `⭐ ${computeInteriorScore(h)}점`;
        renderSubBar(); saveGame(); return;
      }
      const fType = state.selectedFurniture;
      if ((state.inventory.furniture[fType] || 0) <= 0) {
        showToast('보유한 가구가 없습니다! 마을 상점에서 구매해 보세요.');
        return;
      }
      const lim = Math.floor(half) - 1;
      if (lx < -lim || lx > lim || lz < -lim || lz > lim - 1) {
        showToast('벽이나 현관 매트 위에는 배치할 수 없습니다.');
        return;
      }
      const mesh = buildFurnitureMesh(fType);
      mesh.position.set(INTERIOR_ORIGIN.x + lx, 0, INTERIOR_ORIGIN.z + lz);
      mesh.rotation.y = state.decorRotation;
      scene.add(mesh);
      const entry = { id: Date.now() + Math.random(), type: fType, x: lx, z: lz, rot: state.decorRotation, mesh };
      h.furniture.push(entry);
      state.indoorMeshes.push(mesh);
      state.inventory.furniture[fType] -= 1;
      p.swingTimer = 0.25;
      SFX.place();
      spawnBurst(INTERIOR_ORIGIN.x + lx, 0.5, INTERIOR_ORIGIN.z + lz, 0xfff0b5, 8);
      showToast(`✨ ${FURNITURE_CATALOG[fType].name}을(를) 실내에 배치했습니다!`);
      document.getElementById('hra-score').textContent = `⭐ ${computeInteriorScore(h)}점`;
      renderSubBar(); saveGame(); return;
    }
    showToast('실내에서는 주머니에서 가구를 꺼내 배치하거나 침대에서 쉴 수 있어요.');
    return;
  }

  // 3. House Doors -> Enter House Interior!
  if (dist2D(p.x, p.z, LANDMARKS.house1P.doorX, LANDMARKS.house1P.doorZ) < 2.6) { enterHouse('1P'); return; }
  if (dist2D(p.x, p.z, LANDMARKS.house2P.doorX, LANDMARKS.house2P.doorZ) < 2.6) { enterHouse('2P'); return; }

  // 4. Pick up Dropped Leaf / Item into Bag
  { const rf = getFacingRock(p); if (rf) { performDaily(p, rf); return; } }
  const dropIdx = state.droppedItems.findIndex((d) => dist2D(p.x, p.z, d.x, d.z) < 1.85);
  if (dropIdx >= 0) {
    const d = state.droppedItems.splice(dropIdx, 1)[0];
    scene.remove(d.mesh);
    disposeGeometries(d.mesh);
    if (d.category === 'furniture') state.inventory.furniture[d.itemId] = (state.inventory.furniture[d.itemId] || 0) + 1;
    else if (d.category === 'seed') state.inventory.seeds[d.itemId] = (state.inventory.seeds[d.itemId] || 0) + 1;
    else if (d.customItemObj && d.customItemObj.bells) { state.bells += d.customItemObj.bells; updateHUD(); SFX.coin(); }
    else if (d.customItemObj) addHarvestItem(d.customItemObj.id, d.customItemObj.name, d.customItemObj.icon, d.customItemObj.price);
    p.swingTimer = 0.24;
    SFX.pickup();
    saveGame();
    spawnBurst(d.x, 0.35, d.z, d.gift ? 0xff8fb8 : 0x7be07e, d.gift ? 14 : 8);
    const mySeat = typeof CLOUD !== 'undefined' && CLOUD.swapped ? 2 : p.id;
    if (d.gift && d.gift.from !== mySeat) {
      SFX.catchFish();
      showToast(`🎁 ${d.gift.from}P가 두고 간 선물이에요! ${d.label}${d.gift.note ? ' — "' + d.gift.note + '"' : ''}`);
    } else showToast(`🎒 ${d.label}을(를) 가방에 넣었습니다!`);
    renderSubBar();
    return;
  }

  // 5. Collectible Beach Shells
  for (let si = 0; si < state.shells.length; si++) {
    const s = state.shells[si];
    if (!s.collected && dist2D(p.x, p.z, s.x, s.z) < 1.8) {
      s.collected = true; s.mesh.visible = false;
      markShellTaken(si);
      const K = SHELL_KINDS[s.kind || 'pearl'];
      addHarvestItem(K.id, K.name, K.icon, K.price);
      statInc('shells');
      bondTogether(p);
      p.swingTimer = 0.22;
      SFX.pickup();
      spawnBurst(s.x, groundHeightAt(s.x, s.z) + 0.2, s.z, K.color, 8);
      showToast(s.kind === 'coral' ? `🪸 산호를 주웠어요! 꽤 비싸게 팔릴 것 같아요 (${K.price}벨)` : `${K.icon} ${K.name}을(를) 주웠어요! (${K.price}벨)`);
      renderSubBar(); saveGame();
      return;
    }
  }
  for (const fs of state.fossilSpots) {
    if (!fs.dug && dist2D(p.x, p.z, fs.x, fs.z) < 1.9) {
      fs.dug = true; fs.mesh.visible = false;
      addHarvestItem('fossil_' + fs.fossil.id, fs.fossil.name, fs.fossil.icon, fs.fossil.price);
      p.swingTimer = 0.28; SFX.harvest();
      spawnBurst(fs.x, 0.3, fs.z, 0xd4a96a, 10);
      showToast(`🦴 ${fs.fossil.icon} ${fs.fossil.name}을(를) 발굴했습니다! 박물관에 기증해 보세요.`);
      saveGame(); return;
    }
  }
  // 도끼·묘목은 나무 흔들기·잡초 뽑기보다 먼저
  if (state.tool === 'axe') { const at = axeTarget(p); if (at) { chopTree(p, at); return; } }
  if (state.tool === 'sapling') { plantSapling(p); return; }
  { const dt = getDailyTarget(p); if (dt) { performDaily(p, dt); return; } }

  const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
  const tx = p.x + fx * 1.65, tz = p.z + fz * 1.65;
  const gx = Math.round(tx / TILE_SIZE), gz = Math.round(tz / TILE_SIZE);
  const key = `${gx},${gz}`;
  const plot = state.plots.get(key);

  // 6. Harvest Ready Crop
  if (isRipe(plot)) { harvestPlot(p, plot); return; }
  if (plot && plot.dead) {
    createOrUpdatePlot(gx, gz, null, 0, plot.watered);
    p.swingTimer = 0.24; SFX.pluck();
    spawnBurst(gx * TILE_SIZE, 0.3, gz * TILE_SIZE, 0x9c7a4a, 8);
    showToast('🍂 시든 작물을 치웠어요');
    saveGame();
    return;
  }
  if (state.tool === 'fert') { applyFertilizer(p, plot); return; }

  // 7. Tools
  if (state.tool === 'hoe') {
    if (plot) {
      // 아무것도 안 심은 밭은 괭이로 다시 덮어 잔디로 되돌림
      if (plot.cropId) { showToast('작물이 자라는 밭은 덮을 수 없어요. 먼저 수확하거나 치워 주세요'); return; }
      removePlot(gx, gz);
      p.swingTimer = 0.28; SFX.till();
      spawnBurst(gx * TILE_SIZE, 0.2, gz * TILE_SIZE, 0x6aa95a, 8);
      showToast('🌱 밭을 다시 덮었어요');
      saveGame();
      return;
    }
    if (!canFarmAt(gx, gz)) { showToast('이곳은 밭을 갈 수 없는 구역입니다.'); return; }
    createOrUpdatePlot(gx, gz, null, 0, false);
    p.swingTimer = 0.28; SFX.till();
    spawnBurst(gx * TILE_SIZE, 0.2, gz * TILE_SIZE, 0x8b5a34, 8); saveGame();
    return;
  }

  if (state.tool === 'seed') {
    const seedId = state.selectedSeed;
    if ((state.inventory.seeds[seedId] || 0) <= 0) { showToast('씨앗이 부족합니다! 상점에서 구매해 주세요.'); return; }
    if (!plot) {
      if (!canFarmAt(gx, gz)) { showToast('잔디밭에서 시도하거나 괭이(1번)로 먼저 밭을 갈아주세요.'); return; }
      createOrUpdatePlot(gx, gz, null, 0, false);
    }
    const curPlot = state.plots.get(key);
    if (curPlot.cropId) { showToast('이미 작물이 심어져 있습니다.'); return; }
    if (!inSeason(seedId, state.day)) { const c = CROPS[seedId]; showToast(`${c.icon} ${c.name}은(는) ${seasonsText(c)}에 심는 작물이에요`); return; }
    state.inventory.seeds[seedId] -= 1;
    createOrUpdatePlot(gx, gz, seedId, 0, curPlot.watered, { care: [seatOf(p)], harvested: false });
    p.swingTimer = 0.28; SFX.plant();
    spawnBurst(gx * TILE_SIZE, 0.25, gz * TILE_SIZE, 0x7cd44a, 7);
    renderSubBar(); saveGame();
    return;
  }

  if (state.tool === 'water') {
    // 물뿌리개: 30번 쓰면 빔 → 강·연못·바닷가나 우물에서 채움 (systems/yard-deco.js)
    if (waterLeft(p) < WATER_MAX && getWaterZoneNearby(p.x, p.z, fx, fz)) { p.swingTimer = 0.28; refillWater(p); spawnBurst(p.x + fx * 1.2, 0.3, p.z + fz * 1.2, 0x5cc9ff, 8); return; }
    if (!plot) { showToast('갈아놓은 밭 앞에서 물을 뿌려주세요.'); return; }
    if (waterLeft(p) <= 0) { showToast('💧 물뿌리개가 비었어요. 우물이나 강·연못 가에서 E로 채워 주세요'); return; }
    p.waterLeft = waterLeft(p) - 1;
    if (plot.cropId) markCare(plot, p);
    createOrUpdatePlot(gx, gz, plot.cropId, plot.stage, true);
    p.swingTimer = 0.28; SFX.water();
    spawnBurst(gx * TILE_SIZE, 0.45, gz * TILE_SIZE, 0x5cc9ff, 10); saveGame();
    return;
  }

  if (state.tool === 'axe') { showToast('🪓 나무나 그루터기를 바라보고 휘둘러 주세요'); return; }

  if (state.tool === 'fish') {
    const w = p.castPower ? castTarget(p, p.castPower) : (getWaterZoneNearby(p.x, p.z, fx, fz) || castTarget(p, 0)); // 꾹 누르면 멀리 (systems/fishing.js)
    if (!w) { showToast('강·연못·바다(또는 부두 끝)를 바라보고 낚싯대를 던져주세요!'); return; }
    castLine(p, w);
    return;
  }

  if (state.tool === 'decor') {
    const idx = state.placedFurniture.findIndex((f) => dist2D(tx, tz, f.x, f.z) < 1.3);
    if (idx >= 0 && state.placedFurniture[idx].proc) { showToast('안에 든 게 완성될 때까지 치울 수 없어요'); return; }
    if (idx >= 0 && (deskBlockRemove(state.placedFurniture[idx], 'o') || yardBlockRemove(state.placedFurniture[idx], 'o'))) return;
    if (idx >= 0) {
      const removed = state.placedFurniture.splice(idx, 1)[0];
      standFromFurniture(removed);
      scene.remove(removed.mesh);
      disposeGeometries(removed.mesh);
      state.inventory.furniture[removed.type] = (state.inventory.furniture[removed.type] || 0) + 1;
      SFX.pickup();
      showToast(`🍃 ${FURNITURE_CATALOG[removed.type].name}을(를) 가방에 회수했습니다.`);
      renderSubBar();
      return;
    }
    const fType = state.selectedFurniture;
    if ((state.inventory.furniture[fType] || 0) <= 0) { showToast('보유한 가구가 없습니다! 남서쪽 상점에서 구매해 보세요.'); return; }
    const px = Math.round(tx), pz = Math.round(tz);
    if (isWater(px, pz) || isBlocked(px, pz, 0.35)) { showToast('이 위치에는 가구를 배치할 수 없습니다.'); return; }
    const mesh = buildFurnitureMesh(fType);
    mesh.position.set(px, groundHeightAt(px, pz), pz);
    mesh.rotation.y = state.decorRotation;
    scene.add(mesh);
    state.placedFurniture.push({ id: Date.now() + Math.random(), type: fType, x: px, z: pz, rot: state.decorRotation, mesh });
    state.inventory.furniture[fType] -= 1;
    p.swingTimer = 0.25; SFX.place();
    spawnBurst(px, 0.5, pz, 0xfff0b5, 8);
    showToast(`✨ ${FURNITURE_CATALOG[fType].name}을(를) 배치했습니다!`);
    renderSubBar(); saveGame();
  }
}

function advanceDay() {
  state.day += 1;
  state.timeIndex = 0;
  const rainy = weatherOf(state.day) === 'rain';
  const farm = farmNewDay(rainy);
  const grownCount = farm.grown;
  refreshMachineMarks();
  spawnFossilSpots();
  dailyNewDay();
  refreshDayWorld();
  SFX.harvest();
  const wt = weatherMorningText(state.day);
  showToast(`🌅 ${state.day}일차 아침이 밝았습니다! (자란 작물 ${grownCount}개)${wt ? ' · ' + wt : ''}`);
  if (farm.withered) setTimeout(() => showToast(`🍂 계절이 바뀌어 작물 ${farm.withered}칸이 시들었어요. 치우고 제철 작물을 심어 봐요`), 1800);
  if (typeof mailMorningNotice === 'function') mailMorningNotice();
  updateHUD();
  saveGame();
}
