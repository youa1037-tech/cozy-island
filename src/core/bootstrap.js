
// [최적화] 월드 생성 직후, 움직이거나 나중에 바뀌는 것을 뺀 나머지를 정적 배치로 합친다
function optimizeStaticWorld(preWorld) {
  const dynamic = new Set([TF.group, skyDomeMesh, iglooGroup, garlandMesh, oceanMesh, foamMesh, waterfallMesh, waterfallFoam, previewMesh]);
  Object.values(houseExteriorRefs).forEach((r) => dynamic.add(r.group));
  PLAZA.dynamic.forEach((o) => dynamic.add(o));
  CLIFF_KEEP.forEach((o) => dynamic.add(o)); FOREST_KEEP.forEach((o) => dynamic.add(o)); // 숲길 모닥불·이정표 // 절벽 껍데기·바위는 꼭짓점 색을 써서 합치지 않음 // 분수 물 · 게시판 앞면
  state.droppedItems.forEach((d) => dynamic.add(d.mesh));
  state.shells.forEach((sh) => dynamic.add(sh.mesh));
  state.fossilSpots.forEach((f) => dynamic.add(f.mesh));
  state.fishEntities.forEach((f) => dynamic.add(f.mesh));
  state.butterflies.forEach((b) => dynamic.add(b.mesh));
  state.clouds.forEach((c) => dynamic.add(c.mesh));
  state.plots.forEach((pl) => dynamic.add(pl.group));
  const candidates = scene.children.filter((o) => !preWorld.has(o) && !dynamic.has(o) && !o.isLight);
  const protectedMats = new Set([].concat(treeCrownMats.broad, treeCrownMats.fruit, treeCrownMats.cedar, treeCrownMats.tuft));
  const stats = batchStaticWorld(candidates, protectedMats);
  // 집은 증축 시 크기가 바뀌고 지붕색이 바뀌므로, 집 그룹 안에서만 따로 합친다
  Object.values(houseExteriorRefs).forEach((r) => batchGroupLocal(r.group, new Set([r.roof.material])));
  console.info('[optimize] static meshes merged:', stats.removed, '→ batches:', stats.batches);
}

// ============================================================================
// 13. BOOTSTRAP
// ============================================================================
window.onload = async () => {
  try {
    await loadLandscapeTextures();
    initThree();
    // 동물의숲 느낌: 둥글고 매끈한 도형 (enableLowPoly()를 켜면 각진 로우폴리)
    setRenderMode(savedRenderMode() || 'retro'); // 화면 느낌은 이 기기에 기억 (ui/settings.js)
    initNightPool();
    const preWorld = new Set(scene.children);
    buildWorld();
    optimizeStaticWorld(preWorld);
    buildInteriorRoom();
    const loaded = loadGameSafe(); // 망가졌으면 하루 전 백업으로 (systems/save-version.js)
    if (!loaded) tutorialNewIsland(); // 새 섬: 빈손 · 0벨로 시작 (systems/tutorial.js)
    seedBeachFurniture(); // 새 게임: 해변 소품을 가구로 깔기 (systems/beach-deco.js)
    seedWildFlowers(); // 새 게임: 들꽃을 뽑고 심을 수 있는 꽃으로 (systems/flowers.js)
    bedMigrate('1P'); bedMigrate('2P'); // 기본 침대를 가구로 (systems/beds.js)
    seedTownDecor(); // 마을 고정 장식을 가구로 (systems/town-deco.js)
    initDailyResources();
    initWeatherFx();
    buildMailboxes();
    refreshMachineMarks();
    refreshDayWorld();
    const instantiateChar = await loadEmbeddedChestnutGLB();

    const p1 = createPlayer(1, -17.5, -4.2, 0xff6b6b, instantiateChar);
    let instantiateNoir = null;
    try { instantiateNoir = await loadNoirGLB(); } catch (e) { console.warn('2P 모델 불러오기 실패, 1P 모델로 대체', e); }
    const p2 = createPlayer(2, 16.5, 8.2, 0x3bc9db, instantiateNoir || instantiateChar);
    p2.group.visible = false;
    players = [p1, p2];
    attachCoupleRings();
    updateBondHUD();

    bindControls();
    bindFocusUI();
    bindDeskUI();
    bindYardUI();
    bindSaveUI();
    bindSettingsUI();
    bindViewCam();
    bindAutoDecor(); // ✨ 추천 꾸미기 (systems/auto-decor.js) // UI 끄기(H) · 집 안 마우스 카메라 (render/view-cam.js)
    bindGoalsUI();
    bindCookUI(); // 요리 (systems/cooking.js)
    bindDuoUI(); // 둘이서 놀기 (systems/duo-play.js)
    bindWear(); // 옷장 · 머리 위 잡동사니 (systems/wear.js)
    bindPranks();
    bindPaths(); // 길 깔기 (world/paths.js)
    bindPatterns(); // 도안 (systems/patterns.js) // 장난: 친구 낚기·함정·눈싸움·비눗방울 (systems/pranks.js)
    bindWatchUI();
    bindNightUI();
    updateHUD();
    renderSubBar();
    applySeasonAndGrass();

    if (rafId) cancelAnimationFrame(rafId);
    prevTime = performance.now();
    rafId = requestAnimationFrame(tick);

    document.getElementById('loading').classList.add('hidden');
    // 공유 섬(아티팩트 db) 불러오기: 타이틀 메뉴는 결과를 보고 그림
    document.getElementById('title-items').innerHTML = '<div class="title-save">☁️ 우리 섬을 불러오는 중…</div>';
    setupTitle.pending = true;
    const cloud = await cloudInit();
    setupTitle.pending = false;
    setupTitle(loaded || !!(cloud && cloud.hadCloud));
    if (gfxSetupNeeded()) openGfxSetup(); // 처음 켤 때 화면 설정부터 (ui/settings.js)
    document.getElementById('tc-no').addEventListener('click', () => document.getElementById('title-confirm').classList.remove('show'));
    document.getElementById('to-host').addEventListener('click', netHostStart);
    document.getElementById('to-join').addEventListener('click', netJoin);
    document.getElementById('to-back').addEventListener('click', () => netShowPanel(false));
    document.getElementById('ti-back').addEventListener('click', () => islandPanel(false));
    document.getElementById('ti-new').addEventListener('click', () => titleChoose('mkisland'));
    document.getElementById('ti-join').addEventListener('click', islandJoinFromPanel);
    document.getElementById('ti-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') islandJoinFromPanel(); if (e.key === 'Escape') islandPanel(false); e.stopPropagation(); });
    document.getElementById('btn-island').addEventListener('click', copyIslandCode);
    document.getElementById('to-code').addEventListener('keydown', (e) => { if (e.key === 'Enter') netJoin(); e.stopPropagation(); });
    document.getElementById('tc-yes').addEventListener('click', async () => {
      try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
      if (CLOUD.ok && CLOUD.code && CLOUD.seat === 1) { try { await CLOUD.db.doc(ipath('main')).delete(); } catch (e) {} }
      location.reload(); // 저장이 없으니 타이틀이 '시작' 메뉴로 다시 뜸
    });
  } catch (err) {
    document.getElementById('load-status').textContent = '초기화 오류: ' + (err && err.message ? err.message : String(err));
  }
};
