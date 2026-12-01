
function applySeasonAndGrass() {
  const s = SEASONS[landscapeSeason()];
  const pat = GRASS_PATTERNS[state.grassPatternIdx % GRASS_PATTERNS.length];
  const tex = createACWWGrassTexture(landscapeSeason(), state.grassPatternIdx);
  if (grassMatRef) { grassMatRef.map = tex; grassMatRef.needsUpdate = true; }
  if (cliffTopMatRef) { cliffTopMatRef.map = tex; cliffTopMatRef.needsUpdate = true; }
  ['broad', 'fruit', 'cedar', 'tuft'].forEach((t) => tintCrownMats(t, s));
  const sb = document.getElementById('btn-season');
  if (sb) sb.textContent = `${SEASONS[state.seasonIdx].icon} ${SEASONS[state.seasonIdx].name} ${seasonDay(state.day)}/${SEASON_DAYS}일`;
  const gb = document.getElementById('btn-grass');
  if (gb) gb.textContent = `${pat.icon} 잔디: ${pat.name}`;
  applyLandscapeDetails();
  if (typeof waterEdgeSeason === 'function') waterEdgeSeason(); // 물가 잔디 술 색 (world/water-edge.js)
  minimapBase = null;
  if (!state.insideHouse && !state.insideMuseum && !state.insideShop) applyTimeMode();
}

function applyTimeMode() {
  const ti=landscapeTime(), winter=landscapeSeason()===3;
  const tm = TIME_MODES[ti];
  const s = SEASONS[landscapeSeason()];
  const wx = title.on && winter ? 'sun' : todayWeather();
  const wk = wx === 'rain' ? 0.6 : wx === 'snow' ? 0.42 : wx === 'cloud' ? 0.28 : 0;
  const greyFor = ti === 2 ? 0x1a2233 : ti === 1 ? 0x8f8790 : wx === 'snow' ? 0xdfe5ec : 0xb4bcc5;
  const skyHex = weatherTintHex(ti === 0 ? s.skyHex : tm.sky, wk, greyFor);
  const fogHex = weatherTintHex(ti === 0 ? s.fogHex : tm.fog, wk, greyFor);
  scene.background.setHex(skyHex);
  scene.fog.color.setHex(fogHex);
  if (skyDomeMesh) {
    skyDomeMesh.visible = true;
    const tTop = ti === 0 ? s.skyTop : ti === 1 ? '#be868e' : '#313d6b';
    const tMid = ti === 0 ? s.skyMid : ti === 1 ? '#eea799' : '#615d91';
    const tHor = ti === 0 ? s.skyHoriz : ti === 1 ? '#fadea9' : '#ad8baa';
    const st = title.on && winter ? [tTop,tMid,tHor] : weatherSkyStops(ti, [tTop, tMid, tHor]);
    skyDomeMesh.material.map = createDSSkyTexture(st[0], st[1], st[2]);
    skyDomeMesh.material.needsUpdate = true;
  }
  sunLight.color.setHex(ti===2 ? 0xb5c3f6 : (ti===0 && winter ? 0xfff2e4 : tm.sunColor));
  sunLight.intensity = tm.sunInt * (wx === 'rain' ? 0.45 : wx === 'snow' ? 0.65 : wx === 'cloud' ? 0.75 : 1);
  sunOffset.set(tm.sunPos[0], tm.sunPos[1], tm.sunPos[2]).normalize().multiplyScalar(48);
  ambLight.color.setHex(ti===2 ? 0xc1c8ed : tm.ambColor);
  ambLight.groundColor.setHex(winter?0x9c9fc8:0xa39e85);
  if(ti===2) sunLight.intensity=.58;
  ambLight.intensity = tm.ambInt * (wx === 'rain' ? 1.08 : 1);
  if(ti===2) ambLight.intensity=.79;
  if(ti===0 && winter) { ambLight.color.setHex(0xc6c9ed);ambLight.intensity=.64;sunLight.intensity*=.90; }
  applyLandscapeDetails();
  if (state.clouds) state.clouds.forEach((c) => { const m = c.mesh.children[0] && c.mesh.children[0].material; if (m) { m.color.setHex(wx === 'rain' ? 0x9aa3ad : wx === 'snow' ? 0xe8edf2 : wx === 'cloud' ? 0xdde2e8 : 0xffffff); m.opacity = wx === 'sun' ? 0.85 : 0.95; } });
  const nightIntensity = ti === 2 ? 1.2 : ti === 1 ? 0.55 : 0;
  nightPoolIntensity = nightIntensity*.68;
  updateNightPool(true);
  document.getElementById('time-display').textContent = `${tm.name} ${WEATHER_INFO[wx].icon}`;
  document.getElementById('btn-time').textContent = `${tm.icon} ${tm.name}`;
  if (typeof applyIndoorLight === 'function') applyIndoorLight(); // 집 안이면 실내 조명으로 덮어씀 (render/indoor-light.js)
}

