
function applySeasonAndGrass() {
  const s = SEASONS[state.seasonIdx % SEASONS.length];
  const pat = GRASS_PATTERNS[state.grassPatternIdx % GRASS_PATTERNS.length];
  const tex = createACWWGrassTexture(state.seasonIdx, state.grassPatternIdx);
  if (grassMatRef) { grassMatRef.map = tex; grassMatRef.needsUpdate = true; }
  if (cliffTopMatRef) { cliffTopMatRef.map = tex; cliffTopMatRef.needsUpdate = true; }
  ['broad', 'fruit', 'cedar', 'tuft'].forEach((t) => tintCrownMats(t, s));
  const sb = document.getElementById('btn-season');
  if (sb) sb.textContent = `${s.icon} ${s.name} ${seasonDay(state.day)}/${SEASON_DAYS}일`;
  const gb = document.getElementById('btn-grass');
  if (gb) gb.textContent = `${pat.icon} 잔디: ${pat.name}`;
  if (!state.insideHouse) applyTimeMode();
}

function applyTimeMode() {
  const tm = TIME_MODES[state.timeIndex];
  const s = SEASONS[state.seasonIdx % SEASONS.length];
  const wx = typeof todayWeather === 'function' ? todayWeather() : 'sun';
  const wk = wx === 'rain' ? 0.6 : wx === 'snow' ? 0.42 : wx === 'cloud' ? 0.28 : 0;
  const greyFor = state.timeIndex === 2 ? 0x1a2233 : state.timeIndex === 1 ? 0x8f8790 : wx === 'snow' ? 0xdfe5ec : 0xb4bcc5;
  const skyHex = weatherTintHex(state.timeIndex === 0 ? s.skyHex : tm.sky, wk, greyFor);
  const fogHex = weatherTintHex(state.timeIndex === 0 ? s.fogHex : tm.fog, wk, greyFor);
  scene.background.setHex(skyHex);
  scene.fog.color.setHex(fogHex);
  if (skyDomeMesh) {
    skyDomeMesh.visible = true;
    // 밤: 남색 → 보라 → 지평선 쪽 분홍빛 (동물의숲 여름밤 느낌)
    const tTop = state.timeIndex === 0 ? s.skyTop : state.timeIndex === 1 ? '#d96b52' : '#14163a';
    const tMid = state.timeIndex === 0 ? s.skyMid : state.timeIndex === 1 ? '#f4a27e' : '#33286a';
    const tHor = state.timeIndex === 0 ? s.skyHoriz : state.timeIndex === 1 ? '#ffe3b3' : '#86497f';
    const st = weatherSkyStops(state.timeIndex, [tTop, tMid, tHor]);
    setSkyColors(st[0], st[1], st[2]);
    setWaterLook(state.timeIndex, wx, st[2]);
  }
  sunLight.color.setHex(tm.sunColor);
  sunLight.intensity = tm.sunInt * (wx === 'rain' ? 0.45 : wx === 'snow' ? 0.65 : wx === 'cloud' ? 0.75 : 1);
  sunOffset.set(tm.sunPos[0], tm.sunPos[1], tm.sunPos[2]).normalize().multiplyScalar(48);
  ambLight.color.setHex(tm.ambColor);
  ambLight.intensity = tm.ambInt * (wx === 'rain' ? 1.08 : 1);
  if (state.clouds) state.clouds.forEach((c) => { const m = c.mesh.children[0] && c.mesh.children[0].material; if (m) { m.color.setHex(wx === 'rain' ? 0x9aa3ad : wx === 'snow' ? 0xe8edf2 : wx === 'cloud' ? 0xdde2e8 : 0xffffff); m.opacity = wx === 'sun' ? 0.85 : 0.95; } });
  const nightIntensity = state.timeIndex === 2 ? 1.2 : state.timeIndex === 1 ? 0.55 : 0;
  nightPoolIntensity = nightIntensity;
  updateNightPool(true);
  document.getElementById('time-display').textContent = `${tm.name} ${WEATHER_INFO[wx].icon}`;
  document.getElementById('btn-time').textContent = `${tm.icon} ${tm.name}`;
}

