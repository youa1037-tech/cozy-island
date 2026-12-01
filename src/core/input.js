// ============================================================================
// 12. INPUT & MAIN LOOP
// ============================================================================
const keys = {};
const touchDir = { up: false, down: false, left: false, right: false };
const RUN_SPEED = 1.75; // 달리기 속도 배수 (Shift)
let touchRun = false;   // 터치 패드 '달리기' 버튼 (누를 때마다 켜고 끔)
// 달리는 중인가: 혼자/온라인은 아무 Shift, 한 화면 2인은 1P = 왼쪽 Shift · 2P = 오른쪽 Shift
function wantsRun(p) {
  if (isOnline()) return p.id === LOCAL_PID && (keys['shiftleft'] || keys['shiftright'] || touchRun); // 스틱을 끝까지 밀어도 뛰지 않음 — 뛰기는 🏃 버튼으로만
  if (p.id === 1) return (state.coop ? keys['shiftleft'] : (keys['shiftleft'] || keys['shiftright'])) || touchRun;
  return state.coop && !!keys['shiftright'];
}

function bindControls() {
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys[e.code.toLowerCase()] = true;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (title.on) {
      if (document.getElementById('help-modal').classList.contains('show')) {
        if (['escape', 'enter', 'e', ' '].includes(k)) document.getElementById('help-modal').classList.remove('show');
        e.preventDefault(); return;
      }
      titleKey(k); e.preventDefault(); return;
    }
    if (document.getElementById('bag-modal').classList.contains('show')) {
      if (k === 'b' || k === 'i' || k === '.' || (k === 'escape' && !pocketUI.menuOpen)) { closeBagModal(); e.preventDefault(); return; }
      if (pocketKey(k)) e.preventDefault();
      return;
    }
    if (document.querySelector('.modal-backdrop.show')) {
      if (e.key === 'Escape' || k === 'b' || k === 'i') {
        closeShopModal(); closeBagModal(); closeMuseumModal(); closeMailModal(); closeBoardModal(); closeProcModal(); closeDexModal(); closeFocusModal(); closeWatchModal(); closeDeskModal(); closeSignModal(); closeSaveModal(); closeSettingsModal(); closeGoalsModal(); closeCookModal(); closeAlbumModal(); closeWardrobe(); closeHeadPicker(); closePatternEditor();
        document.getElementById('help-modal').classList.remove('show');
      }
      return;
    }
    if (skyViewKey(k)) { e.preventDefault(); return; } // 망원경 보는 중
    if (k === 'v') { setSkyView(SKYN.view === 'look' ? null : 'look'); return; }
    // [2인] 소셜 메뉴가 열려 있으면 그 플레이어의 키는 메뉴 조작에 씀
    if (k === 'enter' || k === ' ') { e.preventDefault(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
    if (k === 'escape') { [1, 2].forEach((pid) => { if (social.menu[pid]) { social.menu[pid] = null; renderSocialMenu(pid); } }); }
    if (social.menu[1] && socialMenuKey(1, k)) { e.preventDefault(); return; }
    if (social.menu[2] && socialMenuKey(2, k)) { e.preventDefault(); return; }
    const LP = isOnline() ? LOCAL_PID : 1;
    if (k === 'f') { openSocialMenu(LP); return; }
    if (k === '/' && state.coop && !isOnline()) { e.preventDefault(); openSocialMenu(2); return; }
    if (k === '.' && state.coop && !isOnline()) { e.preventDefault(); openBagModal('normal', 2); return; }
    keys[k] = true;
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
    if (['1', '2', '3', '4', '5', '6', '7', 'q', 'r'].includes(k)) ACTIVE_PID = LP;
    if (k === '1') selectTool('hoe');
    if (k === '2') selectTool('seed');
    if (k === '3') selectTool('water');
    if (k === '4') selectTool('fish');
    if (k === '5') selectTool('decor');
    if (k === '6') selectTool('axe');
    if (k === '7') selectTool('net');
    if (k === 'q') selectTool('none');
    if (k === 'b' || k === 'i') { openBagModal('normal', LP); return; }
    if (k === 'k') { openDexModal(); return; }
    if (k === 'p') { openFocusModal(); return; }
    if (k === 'n') { openGoalsModal(); return; } // 섬 수첩
    if (k === 'g' && players[LP - 1] && players[LP - 1].sit && players[LP - 1].sit.desk) { openDeskModal(); return; }
    if (k === 'm' && state.miniView) { setMiniView(false); return; }
    if (k === 'r' && state.pdata[LP].tool === 'path') { pathCycle(LP); return; } // 길 종류 (world/paths.js)
    if (k === 'r') {
      state.decorRotation = (state.decorRotation + Math.PI / 2) % (Math.PI * 2);
      SFX.ui();
    }
    if ((k === 'e' || k === ' ' || (k === 'enter' && isOnline())) && players[LP - 1]) { if (e.repeat) return; if (castHoldStart(players[LP - 1])) return; performAction(players[LP - 1]); } // 낚싯대: 꾹 눌러 멀리 (systems/fishing.js)
    if (k === 'enter' && state.coop && players[1] && !isOnline()) { if (e.repeat) return; if (castHoldStart(players[1])) return; performAction(players[1]); }
  });

  window.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
    if (['e', ' ', 'enter'].includes(e.key.toLowerCase())) castHoldEnd(); // 떼면 던짐
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') keys[e.code.toLowerCase()] = false;
  });
  // 창을 벗어나면 눌린 키를 모두 뗀 것으로 (Shift가 눌린 채로 남아 계속 달리는 것 방지)
  window.addEventListener('blur', () => { Object.keys(keys).forEach((k) => { keys[k] = false; }); });

  document.querySelectorAll('.tool-slot').forEach((btn) => {
    btn.addEventListener('click', () => selectTool(btn.dataset.tool));
  });

  document.getElementById('btn-bag').addEventListener('click', () => openBagModal('normal', 1));
  document.getElementById('btn-pocket').addEventListener('click', () => openBagModal('normal', isOnline() ? LOCAL_PID : 1));
  document.getElementById('holding-pill').addEventListener('click', () => openBagModal('normal', isOnline() ? LOCAL_PID : 1));
  document.getElementById('btn-pocket-2').addEventListener('click', () => openBagModal('normal', 2));
  document.getElementById('holding-pill-2').addEventListener('click', () => openBagModal('normal', 2));
  document.getElementById('btn-close-bag').addEventListener('click', closeBagModal);
  document.getElementById('pocket-confirm').addEventListener('click', confirmPocketSell);
  // 주머니 바깥(어두운 배경)을 누르면: 메뉴가 열려 있으면 메뉴만, 아니면 주머니 닫기
  document.getElementById('bag-modal').addEventListener('click', (ev) => {
    if (ev.target.closest('.pocket-blob') || ev.target.closest('.pocket-footer')) {
      if (pocketUI.menuOpen && !ev.target.closest('.pocket-menu')) { pocketUI.menuOpen = false; renderBag(); }
      return;
    }
    if (pocketUI.menuOpen) { pocketUI.menuOpen = false; renderBag(); } else closeBagModal();
  });
  document.getElementById('btn-leaf-mode').addEventListener('click', toggleLeafFurnitureMode);
  document.getElementById('btn-bag-leaf-toggle').addEventListener('click', toggleLeafFurnitureMode);

  // Minimal HUD menu & map toggle
  document.getElementById('btn-menu').addEventListener('click', (e) => {
    const menu = document.getElementById('hud-menu');
    const open = menu.classList.toggle('open');
    e.currentTarget.classList.toggle('active', open);
    e.currentTarget.textContent = open ? '✕' : '☰';
    SFX.ui();
  });

  document.getElementById('btn-map-toggle').addEventListener('click', (e) => {
    const card = document.getElementById('minimap-card');
    const hidden = card.classList.toggle('collapsed');
    e.currentTarget.textContent = hidden ? '🗺️ 미니맵 보이기' : '🗺️ 미니맵 숨기기';
    SFX.ui();
  });

  // Indoor room buttons & Reset Save modal
  document.getElementById('btn-exit-house').addEventListener('click', () => { if (state.insideHouse) exitHouse(); });
  document.getElementById('btn-exit-museum').addEventListener('click', () => { if (state.insideMuseum) exitMuseum(); });
  document.getElementById('btn-exit-shop').addEventListener('click', () => { if (state.insideShop) exitShop(); });
  document.getElementById('btn-shop-catalog').addEventListener('click', () => { if (state.insideShop) openShopModal(); });
  document.getElementById('btn-shop-sell').addEventListener('click', () => { if (state.insideShop) openBagModal('sell'); });
  document.querySelectorAll('[data-mroom]').forEach((b) => {
    b.addEventListener('click', () => { if (state.insideMuseum) switchMuseumRoom(b.dataset.mroom); });
  });
  document.getElementById('btn-open-donate').addEventListener('click', openMuseumModal);
  document.getElementById('btn-close-museum').addEventListener('click', closeMuseumModal);
  document.getElementById('btn-dex').addEventListener('click', openDexModal);
  document.getElementById('btn-close-dex').addEventListener('click', closeDexModal);
  document.getElementById('btn-close-mail').addEventListener('click', closeMailModal);
  document.getElementById('btn-close-board').addEventListener('click', closeBoardModal);
  document.getElementById('btn-close-proc').addEventListener('click', closeProcModal);
  document.getElementById('proc-modal').addEventListener('click', (e) => { if (e.target.id === 'proc-modal') closeProcModal(); });
  document.getElementById('board-modal').addEventListener('click', (e) => { if (e.target.id === 'board-modal') closeBoardModal(); });
  document.getElementById('mail-modal').addEventListener('click', (e) => { if (e.target.id === 'mail-modal') closeMailModal(); });
  document.getElementById('btn-wall-style').addEventListener('click', () => {
    if (!state.insideHouse) return;
    openStylePicker('wall'); // 목록에서 고르기 (ui/style-picker.js)
  });
  document.getElementById('btn-floor-style').addEventListener('click', () => {
    if (!state.insideHouse) return;
    openStylePicker('floor'); // 목록에서 고르기 (ui/style-picker.js)
  });
  document.getElementById('btn-roof-style').addEventListener('click', () => {
    if (!state.insideHouse) return;
    const h = state.houses[state.insideHouse];
    h.roofIdx = ((h.roofIdx || 0) + 1) % ROOF_STYLES.length;
    renderHouseInteriorFurniture(state.insideHouse);
    SFX.ui(); saveGame();
    showToast(`🏠 지붕 색을 ${ROOF_STYLES[h.roofIdx].name}(으)로 변경했습니다!`);
  });
  document.getElementById('btn-expand-house').addEventListener('click', () => {
    if (!state.insideHouse) return;
    const h = state.houses[state.insideHouse];
    const curLvl = Math.min(HOUSE_LEVELS.length, Math.max(1, h.level || 1));
    const nextLvl = HOUSE_LEVELS[curLvl];
    if (!nextLvl) return;
    if (state.bells < nextLvl.cost) {
      showToast(`💰 증축 비용(${nextLvl.cost}벨)이 부족합니다!`);
      return;
    }
    state.bells -= nextLvl.cost;
    const followWalls = typeof wallSnapBeforeResize === 'function' ? wallSnapBeforeResize(state.insideHouse) : null;
    h.level = nextLvl.level;
    if (followWalls) followWalls(); // 벽에 붙어 있던 가구는 새 벽으로 (systems/decor-place.js)
    renderHouseInteriorFurniture(state.insideHouse);
    updateHUD(); saveGame();
    SFX.harvest();
    spawnBurst(INTERIOR_ORIGIN.x, 1.5, INTERIOR_ORIGIN.z, 0xffe066, 16);
    showToast(`🎉 ${state.insideHouse} 집을 '${nextLvl.name}'(${nextLvl.size}×${nextLvl.size})로 증축했습니다!`);
  });
  document.getElementById('btn-reset-save').addEventListener('click', (e) => {
    if (isOnline()) { showToast('🌐 온라인 중에는 초기화할 수 없어요'); return; }
    document.getElementById('reset-modal').classList.add('show');
    SFX.ui();
  });
  document.getElementById('btn-close-reset').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.remove('show');
  });
  document.getElementById('btn-cancel-reset').addEventListener('click', () => {
    document.getElementById('reset-modal').classList.remove('show');
  });
  document.getElementById('btn-confirm-reset').addEventListener('click', () => {
    try { localStorage.removeItem(SAVE_KEY); } catch (e) {}
    location.reload();
  });

  document.getElementById('btn-coop').addEventListener('click', (e) => {
    if (isOnline() && !NET.internalCoop) { showToast('🌐 온라인 중에는 손님이 들어오면 자동으로 2인이 돼요'); return; }
    state.coop = !state.coop;
    if (!state.coop) {
      if (players[0] && players[0].link) unlink();
      social.menu[1] = social.menu[2] = null; social.req = null;
      renderSocialMenu(1); renderSocialMenu(2);
      ACTIVE_PID = 1;
    }
    if (players[1]) {
      players[1].visible = state.coop;
      players[1].group.visible = state.coop;
      if (state.coop) {
        // 1P 옆 빈자리에 등장
        const a = players[0];
        for (const [ox, oz] of [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3], [1.3, 1.3]]) {
          if (!isBlocked(a.x + ox, a.z + oz, 0.55)) { players[1].x = a.x + ox; players[1].z = a.z + oz; break; }
        }
        players[1].rotY = a.rotY;
      }
    }
    updateHUD(); renderSubBar(); updateBondHUD();
    e.currentTarget.classList.toggle('active', state.coop);
    e.currentTarget.textContent = state.coop ? '👤 혼자 하기' : '👥 둘이 하기 (한 키보드)';
    SFX.ui();
    showToast(state.coop ? '2P 합류! 1P: WASD·E·F(소셜)·B / 2P: 방향키·Enter·/(소셜)·.(주머니)' : '1인용 모드로 전환했습니다.');
  });

  document.getElementById('btn-time').addEventListener('click', () => {
    state.timeIndex = (state.timeIndex + 1) % TIME_MODES.length;
    applyTimeMode();
    document.getElementById('btn-leaf-mode').textContent = state.leafFurnitureMode ? '🍃 가구: 나뭇잎' : '🪑 가구: 실제 아이콘';
    document.getElementById('decor-tool-icon').textContent = state.leafFurnitureMode ? '🍃' : '🪑'; SFX.ui();
  });

  document.getElementById('btn-nextday').addEventListener('click', advanceDay);

  document.getElementById('btn-curve').addEventListener('click', (e) => {
    state.curveWorld = !state.curveWorld;
    curveUniform.value = state.curveWorld ? 1.0 : 0.0;
    e.currentTarget.textContent = state.curveWorld ? '🌍 곡면 지평선 ON' : '🌍 평면 지평선';
    SFX.ui();
  });
  document.getElementById('btn-season').addEventListener('click', () => {
    SFX.ui();
    const s = SEASONS[seasonOf(state.day)], next = SEASONS[(seasonOf(state.day) + 1) % 4];
    showToast(`${s.icon} 지금은 ${s.name} ${seasonDay(state.day)}일째예요 · ${SEASON_DAYS - seasonDay(state.day) + 1}일 뒤 ${next.name}`);
  });
  document.getElementById('btn-scenery').addEventListener('click', () => {
    const order = [-1, 3, 0, 1, 2];
    sceneryOverride = order[(order.indexOf(sceneryOverride) + 1) % order.length];
    try { localStorage.setItem('cozy-landscape-season', String(sceneryOverride)); } catch (e) {}
    applySeasonAndGrass();
    SFX.ui();
  });
  document.getElementById('btn-grass').addEventListener('click', () => {
    state.grassPatternIdx = (state.grassPatternIdx + 1) % GRASS_PATTERNS.length;
    applySeasonAndGrass();
    SFX.ui();
    showToast(`${GRASS_PATTERNS[state.grassPatternIdx].icon} 잔디 무늬를 '${GRASS_PATTERNS[state.grassPatternIdx].name}'(으)로 변경했습니다!`);
  });
  document.getElementById('btn-retro').addEventListener('click', () => {
    const order = ['hd', 'retro', 'ds'];
    setRenderMode(order[(order.indexOf(state.renderMode) + 1) % order.length]);
    SFX.ui();
    const msg = { retro: '🕹️ 레트로 픽셀 모드', ds: '📺 DS 픽셀 모드 — 더 굵은 픽셀', hd: '🌿 포근 모드 (기본)' };
    showToast(msg[state.renderMode]);
  });

  document.getElementById('btn-sound').addEventListener('click', (e) => {
    const m = SFX.toggleMute();
    e.currentTarget.textContent = m ? '🔇 음소거' : '🔊 소리';
  });

  document.getElementById('btn-touch').addEventListener('click', (e) => {
    const tc = document.getElementById('touch-controls');
    tc.classList.toggle('show');
    e.currentTarget.classList.toggle('active', tc.classList.contains('show'));
  });

  document.getElementById('btn-help').addEventListener('click', () => {
    document.getElementById('help-modal').classList.add('show');
    SFX.ui();
  });
  document.getElementById('btn-close-help').addEventListener('click', () => {
    document.getElementById('help-modal').classList.remove('show');
  });

  document.getElementById('btn-close-shop').addEventListener('click', closeShopModal);
  document.querySelectorAll('[data-shop-tab]').forEach((b) => {
    b.addEventListener('click', () => { state.shopTab = b.dataset.shopTab; renderShop(); SFX.ui(); });
  });

  document.getElementById('action-prompt').addEventListener('click', () => { const LP = isOnline() ? LOCAL_PID : 1; if (players[LP - 1]) performAction(players[LP - 1]); });
  document.getElementById('fish-alert').addEventListener('click', () => {
    const fp = players.find((p) => p.fishing && p.fishing.state === 'bite');
    if (fp) performAction(fp);
  });

  document.querySelectorAll('[data-dir]').forEach((btn) => {
    const d = btn.dataset.dir;
    const setD = (val) => (e) => { e.preventDefault(); touchDir[d] = val; };
    btn.addEventListener('pointerdown', setD(true));
    btn.addEventListener('pointerup', setD(false));
    btn.addEventListener('pointerleave', setD(false));
  });
  document.getElementById('touch-run').addEventListener('click', (e) => {
    touchRun = !touchRun;
    e.currentTarget.classList.toggle('active', touchRun);
    e.currentTarget.textContent = '🏃';
  });
  { // 실행 버튼: 낚싯대를 들고 꾹 누르면 힘 모아 멀리 던지기 (systems/fishing.js)
    const act = document.getElementById('touch-act');
    act.addEventListener('pointerdown', () => { const LP = isOnline() ? LOCAL_PID : 1; CAST.usedTouch = castHoldStart(players[LP - 1]); });
    const up = () => { if (CAST.usedTouch) { CAST.usedTouch = 'done'; castHoldEnd(); } };
    act.addEventListener('pointerup', up); act.addEventListener('pointercancel', up); act.addEventListener('pointerleave', up);
    act.addEventListener('click', () => { if (CAST.usedTouch === 'done') { CAST.usedTouch = false; return; } const LP = isOnline() ? LOCAL_PID : 1; if (players[LP - 1]) performAction(players[LP - 1]); });
  }
  document.getElementById('touch-social').addEventListener('click', () => openSocialMenu(isOnline() ? LOCAL_PID : 1));
  document.getElementById('touch-rot').addEventListener('click', () => {
    ACTIVE_PID = isOnline() ? LOCAL_PID : 1;
    if (state.tool === 'path') { pathCycle(ACTIVE_PID); return; } // 길 종류 바꾸기
    state.decorRotation = (state.decorRotation + Math.PI / 2) % (Math.PI * 2);
    SFX.ui();
  });

  setupTouchJoy(); // 모바일 스틱 (ui/touch-joy.js)
  if ('ontouchstart' in window && window.innerWidth <= 820) {
    document.getElementById('touch-controls').classList.add('show');
    document.body.classList.add('touch'); // 키 안내(E·B·N…) 숨김
    document.getElementById('btn-touch').classList.add('active');
  }
}
