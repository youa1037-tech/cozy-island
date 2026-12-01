
let rafId = null;
let prevTime = 0;

const _camGoal = new THREE.Vector3();
let camHeight = 0;
const CAM_OUT = { h: 8.4, d: 9.6, ph: 2.4, pd: 2.8, ly: 1.0, lz: -1.3 }; // 바깥 카메라: 높이·뒤 거리(세로 화면 추가분)·바라보는 점
let indoorCamX = 0;
// 세로 화면 정도 (0 = 가로/정사각, 1 = 폰 세로)
function indoorPortrait(aspect) { return aspect < 0.9 ? Math.min(1, (0.9 - aspect) / 0.45) : 0; }
// 실내 카메라의 좌우 위치: 가로 화면에선 방 가운데 고정, 세로 화면에선 플레이어를 따라가되 방 밖으로는 안 나감
function indoorFollowX(p, originX, limit, pt, dt) {
  const target = p ? Math.max(-limit, Math.min(limit, p.x - originX)) * pt : 0;
  indoorCamX += (target - indoorCamX) * Math.min(1, dt * 5);
  return indoorCamX;
}
let _lastPrompt = null;
let minimapTimer = 0;
let _lastDraw = 0;
function tick(now) {
  rafId = requestAnimationFrame(tick);
  if (now - _lastDraw < perfFrameGap()) return; // 120Hz 화면·쉬는 중엔 덜 그림 (render/perf.js)
  _lastDraw = now;
  const dt = Math.min(0.05, (now - prevTime) / 1000 || 0.016);
  prevTime = now;
  const elapsed = now * 0.001;

  const modalOpen = !!document.querySelector('.modal-backdrop.show') || title.on;

  // Players (2인 손잡기·업기 연결 이동 포함)
  if (title.on) updateTitleScene(dt, elapsed);
  else { updatePlayersMovement(dt, elapsed, modalOpen); updateBondTimers(dt); }

  // Camera
  const p1 = isOnline() ? players[LOCAL_PID - 1] : players[0], p2 = players[1];
  let cx = p1.x, cz = p1.z, extraZoom = 0;
  // 낚시 중엔 찌도 보이게 카메라를 찌 쪽으로 살짝 (멀리 던졌을 때 화면 밖으로 안 나가게)
  if (p1.fishing && p1.bobber && p1.bobber.visible) { cx += (p1.bobber.position.x - p1.x) * 0.45; cz += (p1.bobber.position.z - p1.z) * 0.8; }
  if (state.coop && p2 && p2.visible && !isOnline()) {
    cx = (p1.x + p2.x) * 0.5;
    cz = (p1.z + p2.z) * 0.5;
    extraZoom = Math.min(9, dist2D(p1.x, p1.z, p2.x, p2.z) * 0.42);
  }
  const groundY = (state.insideHouse || state.insideMuseum || state.insideShop) ? 0 : groundHeightAt(cx, cz);
  camHeight += (groundY - camHeight) * Math.min(1, dt * 5);
  if (!title.on) camTargetUniform.value.lerp(_camGoal.set(cx, 0, cz), Math.min(1, dt * 8));
  if (title.on) {
    // 타이틀 카메라는 updateTitleScene에서 처리
  } else if (state.insideShop) {
    // 세로 화면에서는 방 전체가 안 들어오므로 카메라가 플레이어를 좌우로 따라감
    const pt = indoorPortrait(camera.aspect);
    const cx2 = indoorFollowX(p1, SHOP_ORIGIN.x, 4.2, pt, dt);
    camera.position.lerp(_camGoal.set(SHOP_ORIGIN.x + cx2, 11.4 + pt * 3.5, SHOP_ORIGIN.z + 12.4 + pt * 3), Math.min(1, dt * 7));
    camera.lookAt(SHOP_ORIGIN.x + cx2, 0.9, SHOP_ORIGIN.z - 0.4);
  } else if (state.insideMuseum) {
    // 박물관 방들은 가로 약 16유닛 → 세로 화면에선 플레이어를 좌우로 따라감
    const pt = indoorPortrait(camera.aspect);
    const cx2 = indoorFollowX(p1, MUSEUM_ORIGIN.x, (state.museumRoom === 'fish' ? 6.6 : 4.8), pt, dt);
    camera.position.lerp(_camGoal.set(MUSEUM_ORIGIN.x + cx2, 11.8 + pt * 3.5, MUSEUM_ORIGIN.z + 13.8 + pt * 3), Math.min(1, dt * 7));
    camera.lookAt(MUSEUM_ORIGIN.x + cx2, 1.0, MUSEUM_ORIGIN.z - 0.8);
  } else if (state.insideHouse) {
    const roomS = getHouseRoomSize(state.houses[state.insideHouse]);
    const camScale = roomS / 10;
    const pt = indoorPortrait(camera.aspect);
    // 방 크기(증축 단계)에 따라 따라갈 수 있는 범위도 넓어짐
    const cx2 = indoorFollowX(p1, INTERIOR_ORIGIN.x, Math.max(1.5, roomS / 2 - 2.2), pt, dt);
    // 마우스로 돌리기·휠 확대 (render/view-cam.js) — 그대로면 원래 시점과 같음
    const V = viewCamHouse(INTERIOR_ORIGIN.x + cx2, 0.8, INTERIOR_ORIGIN.z - 0.4, (9.6 + pt * 2.5) * camScale - 0.8, (11.2 + pt * 2.2) * camScale + 0.4, p1, dt);
    camera.position.lerp(_camGoal.set(V.cx, V.cy, V.cz), Math.min(1, dt * 7));
    camera.lookAt(V.lx, V.ly, V.lz);
    viewCamWalls();
  } else {
    // 세로 화면(모바일)에서는 시야가 좁으므로 카메라를 조금 더 뒤·위로 뺀다
    const portrait = camera.aspect < 0.9 ? Math.min(1, (0.9 - camera.aspect) / 0.45) : 0;
    // 동물의숲처럼 위에서 내려다보는 각도 → 하늘은 화면 위쪽에 조금만
    camera.position.lerp(
      _camGoal.set(cx, camHeight + CAM_OUT.h + extraZoom * 0.75 + portrait * CAM_OUT.ph, cz + CAM_OUT.d + extraZoom * 0.7 + portrait * CAM_OUT.pd),
      Math.min(1, dt * 6)
    );
    camera.lookAt(camTargetUniform.value.x, camHeight + CAM_OUT.ly, camTargetUniform.value.z + CAM_OUT.lz);
  }

  deskViewCamera(dt);
  aquaViewCamera(dt); // 수족관 관람 벤치 (systems/aquarium.js) // 책상에 앉으면 어깨 너머 시점 (systems/desk.js)
  miniViewCamera(dt); // 미니 뷰: 캐릭터를 가까이 (systems/focus.js)
  skyViewCamera(dt); // 하늘 보기·망원경·돗자리 (world/night.js)

  // 발밑 원: 둘이 같이 놀 때만 (누가 누군지 구분용) — 혼자일 땐 숨김
  { const two = !!(state.coop || isOnline()); players.forEach((p) => { if (p && p.group.userData.ring) p.group.userData.ring.visible = two; }); }
  // 타일 미리보기 커서 (플레이어마다)
  players.forEach((p, i) => {
    const pm = i === 0 ? previewMesh : previewMesh2;
    if (!pm) return;
    const tl = withPid(p.id, () => state.tool);
    const show = !title.on && p.visible && !p.link && ['hoe', 'seed', 'water', 'decor', 'flower'].includes(tl);
    if (show && tl === 'decor') { decorPreview(p, i, pm, elapsed); return; } // 반투명 가구 미리보기 (systems/decor-place.js)
    decorPreviewOff(i);
    pm.visible = !!show;
    if (!show) return;
    pm.material.color.setHex(i === 0 ? 0xfff6dc : 0x9feaf5);
    if (tl === 'flower') { // 꽃은 한 칸(1m)씩 (systems/flowers.js)
      const c = flowerCellAhead(p), ok = !withPid(p.id, () => flowerWhyNot(c.x, c.z));
      pm.position.set(c.x, groundHeightAt(c.x, c.z) + 0.06, c.z); pm.rotation.y = 0;
      const pl = (1 + Math.sin(elapsed * 4) * 0.035) * 0.62; pm.scale.set(pl, 1, pl);
      if (!ok) pm.material.color.setHex(0xff8a8a);
      return;
    }
    withPid(p.id, () => {
      const fx = Math.sin(p.rotY), fz = Math.cos(p.rotY);
      const tx = p.x + fx * 1.65, tz = p.z + fz * 1.65;
      const snapX = state.tool === 'decor' ? Math.round(tx) : Math.round(tx / TILE_SIZE) * TILE_SIZE;
      const snapZ = state.tool === 'decor' ? Math.round(tz) : Math.round(tz / TILE_SIZE) * TILE_SIZE;
      pm.position.set(snapX, groundHeightAt(snapX, snapZ) + 0.06, snapZ);
      const pulse = 1 + Math.sin(elapsed * 4) * 0.035; pm.scale.set(pulse, 1, pulse);
      pm.rotation.y = state.tool === 'decor' ? state.decorRotation : 0;
    });
  });

  // 행동 안내: 혼자일 땐 화면 아래, 둘일 땐 각자 머리 위 말풍선
  const txt = p1 && !modalOpen && (!state.coop || isOnline()) ? withPid(isOnline() ? LOCAL_PID : 1, () => socialPromptFor(p1) || getContextPrompt(p1)) : '';
  if (txt !== _lastPrompt) {
    _lastPrompt = txt;
    const promptEl = document.getElementById('action-prompt');
    if (txt) {
      document.getElementById('action-text').textContent = txt;
      promptEl.classList.add('show');
    } else {
      promptEl.classList.remove('show');
    }
  }
  updateSocialLayer(dt, modalOpen);
  tickFocus(dt, elapsed);
  tickGoals(dt); // 섬 목표·별점 확인 (방장)
  tickPlaza(dt, elapsed); // 분수 물 · 게시판 앞면
  tickYard(dt, elapsed); // 풍차·냉장고 문·어항·턴테이블 음악
  tickToys(dt, elapsed);
  tickTogether(dt, elapsed);
  tickInteriorDeco(dt, elapsed);
  tickEvents(dt, elapsed);
  tickDayClock(dt);
  tickIndoorLight(dt);
  tickTouchUI();
  tickWaterEdge(dt, elapsed); // 물거품 일렁임 (world/water-edge.js) // 모바일 버튼 (ui/touch-joy.js) // 실내 조명 가구 빛 웅덩이 (render/indoor-light.js) // 켜 두면 낮 → 노을 → 밤 (systems/day-clock.js) // 행사 달력 (systems/events.js) // 실내 소품 움직임·불빛 (systems/interior-deco.js) // 함께 있는 순간 (systems/together.js) // 카탈로그 세트 · 민들레 · 폭죽 (systems/toys.js)
  tickCooking(dt); // 먹기 효과 칩 (systems/cooking.js)
  tickDuo(dt); tickLean(); tickPranks(dt, elapsed); tickWear(dt, elapsed); tickPaths(dt); tickPatterns(); tickFocusLog(dt); tickSharedSync(dt); tickDuoFurniture(dt, elapsed); tickDecor(); tickAmbience(dt); tickFlowers(dt, elapsed); tickEcoRespawn(dt); tickTutorial(); tickCharPick(); tickViewCam(); // 혼자 할 때 1P 모델 (actors/char-pick.js) // 물고기 빈자리 채우기·조개 (systems/eco-respawn.js) // 섬 소리 (core/ambience.js) // 장난 · 옷 (systems/pranks.js · wear.js) // 술래잡기 · 기대기 (systems/duo-play.js)
  tickCastCharge(); // 낚싯대 힘 모으기 게이지 (systems/fishing.js)
  tickBaitHomes(); // 떡밥 효과 끝나면 물고기가 원래 자리로 (systems/fishing.js)
  tickBugs(dt, elapsed); // 숲길 곤충 (systems/bugs.js)
  tickBugNet(dt); // 잠자리채: 손에 든 모양 · 맞고 밀려나기
  tickDesk(dt); // 책상 소품·탁상시계·몰래 둔 선물 // 집중 타이머·자세·소품·머리 위 태그
  tickWatch(dt); // TV·빔프로젝터 같이 보기
  tickNight(dt, elapsed); // 밤하늘·반딧불이·불꽃
  netTick(dt);

  // Animate Dropped Leaves (gentle bob + spin)
  state.droppedItems.forEach((d) => {
    d.mesh.position.y = groundHeightAt(d.x, d.z) + Math.sin(elapsed * 2.8 + d.phase) * 0.07;
    d.mesh.rotation.y = elapsed * 1.1 + d.phase;
  });

  // Animate Fish, Ocean Foam, Butterflies & Clouds
  updateFishSchool(dt, elapsed); // 물고기 그림자 (systems/fishing.js)

  tickAquarium(dt, elapsed); // 수족관 물고기·기포·물결 빛 (systems/aquarium.js)
  waterClock.value=elapsed;
  treeFieldFlush(); // 베거나 심어서 바뀐 나무 칸만 다시 그림
  if(garlandMesh){
    garlandMesh.material.uniforms.scale.value=renderer.domElement.height;
    garlandMesh.material.uniforms.time.value=elapsed;
  }

  state.butterflies.forEach((b) => {
    const t = elapsed * 0.9 + b.phase;
    b.mesh.position.x = b.bx + Math.sin(t) * 2.4;
    b.mesh.position.z = b.bz + Math.cos(t * 0.8) * 2.0;
    b.mesh.position.y = 1.45 + Math.sin(t * 2.6) * 0.32;
    b.mesh.rotation.y = Math.atan2(Math.cos(t), -Math.sin(t * 0.8));
    const flap = Math.sin(elapsed * 16 + b.phase) * 0.75;
    b.wL.rotation.y = flap;
    b.wR.rotation.y = -flap;
  });

  state.clouds.forEach((c) => {
    c.mesh.position.x += c.speed * dt;
    if (c.mesh.position.x > 60) c.mesh.position.x = -60;
  });

  // Particles
  for (let i = particlePool.length - 1; i >= 0; i--) {
    const pt = particlePool[i];
    pt.life -= dt;
    pt.vy -= 9.5 * dt;
    pt.mesh.position.x += pt.vx * dt;
    pt.mesh.position.y += pt.vy * dt;
    pt.mesh.position.z += pt.vz * dt;
    pt.mesh.scale.setScalar(Math.max(0.01, pt.life * 1.8));
    if (pt.life <= 0) { scene.remove(pt.mesh); particlePool.splice(i, 1); }
  }

  if (waterTexRef) {
    waterTexRef.offset.y = (elapsed * 0.14) % 1;
    waterTexRef.offset.x = Math.sin(elapsed * 0.45) * 0.05;
  }
  if (skyDomeMesh) {
    skyDomeMesh.visible = !state.insideHouse && !state.insideMuseum && !state.insideShop;
    if (skyDomeMesh.visible) skyDomeMesh.position.set(camTargetUniform.value.x, 0, camTargetUniform.value.z);
  }
  if (waterfallTex) waterfallTex.offset.y = (elapsed * 1.25) % 1;
  if (waterfallFoam) {
    const sc = 1 + Math.sin(elapsed * 5.2) * 0.06;
    waterfallFoam.scale.set(sc, 1, sc);
  }

  // [최적화] 실내/실외 중 보이지 않는 쪽은 통째로 숨김
  const outdoors = !state.insideHouse && !state.insideMuseum && !state.insideShop;
  if (state.insideShop) animateShop(dt, elapsed);
  animateDaily(dt);
  updateWeather(dt, outdoors);
  updateSleep(dt);
  animateMailboxes(elapsed);
  animateMachines(elapsed);
  if (staticWorldGroup) staticWorldGroup.visible = outdoors;
  if (iglooGroup) iglooGroup.visible = outdoors && landscapeSeason()===3;
  if (garlandMesh) garlandMesh.visible = outdoors && landscapeSeason()===3;
  if (interiorGroup) interiorGroup.visible = !!state.insideHouse;

  // [최적화] 그림자 카메라가 플레이어를 따라다님 (텍셀 단위로 스냅해 흔들림 방지)
  if (outdoors) {
    const texel = (SHADOW_HALF * 2) / sunLight.shadow.mapSize.x;
    const sx = Math.round(camTargetUniform.value.x / texel) * texel;
    const sz = Math.round((camTargetUniform.value.z - 4) / texel) * texel;
    sunLight.target.position.set(sx, 0, sz);
    sunLight.position.set(sx + sunOffset.x, sunOffset.y, sz + sunOffset.z);
  } else {
    sunLight.target.position.set(0, 0, 0);
    sunLight.position.copy(sunOffset);
  }

  nightPoolTimer -= dt;
  if (nightPoolTimer <= 0) { nightPoolTimer = 0.35; updateNightPool(); }

  perfShadowTick();
  perfTick(dt); // 빛 묶기 · 먼 소품 숨기기 (render/perf.js)
  if (!outlineRender()) renderer.render(scene, camera); // 레트로 화면은 외곽선 넣어 그림 (render/outline.js)

  minimapTimer -= dt;
  if (outdoors && minimapTimer <= 0) { minimapTimer = 0.1; drawMinimap(); }

  // [최적화] 동적 해상도: 프레임이 계속 무거우면 렌더 해상도를 낮추고, 여유가 생기면 다시 올린다
  if (!state.dsRetro && !document.hidden) {
    perfStat.acc += dt; perfStat.n += 1;
    if (perfStat.n >= 90) {
      const avg = perfStat.acc / perfStat.n;
      const maxPr = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO);
      let next = dynPixelRatio;
      if (avg > 1 / 40 && dynPixelRatio > 1) next = Math.max(1, dynPixelRatio - 0.25);
      else if (avg < 1 / 57 && dynPixelRatio < maxPr) next = Math.min(maxPr, dynPixelRatio + 0.25);
      if (next !== dynPixelRatio) { dynPixelRatio = next; resizeRenderer(); }
      perfStat.acc = 0; perfStat.n = 0;
    }
  }
}

