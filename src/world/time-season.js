
function applySeasonAndGrass() {
  const s = SEASONS[state.seasonIdx % SEASONS.length];
  const pat = GRASS_PATTERNS[state.grassPatternIdx % GRASS_PATTERNS.length];
  const tex = createACWWGrassTexture(state.seasonIdx, state.grassPatternIdx);
  if (grassMatRef) { grassMatRef.map = tex; grassMatRef.needsUpdate = true; }
  if (cliffTopMatRef) { cliffTopMatRef.map = tex; cliffTopMatRef.needsUpdate = true; }
  ['broad', 'fruit', 'cedar', 'tuft'].forEach((t) => tintCrownMats(t, s));
  const sb = document.getElementById('btn-season');
  if (sb) sb.textContent = `${s.icon} 계절: ${s.name}`;
  const gb = document.getElementById('btn-grass');
  if (gb) gb.textContent = `${pat.icon} 잔디: ${pat.name}`;
  if (!state.insideHouse) applyTimeMode();
}

function applyTimeMode() {
  const tm = TIME_MODES[state.timeIndex];
  const s = SEASONS[state.seasonIdx % SEASONS.length];
  const skyHex = state.timeIndex === 0 ? s.skyHex : tm.sky;
  const fogHex = state.timeIndex === 0 ? s.fogHex : tm.fog;
  scene.background.setHex(skyHex);
  scene.fog.color.setHex(fogHex);
  if (skyDomeMesh) {
    skyDomeMesh.visible = true;
    const tTop = state.timeIndex === 0 ? s.skyTop : state.timeIndex === 1 ? '#d96b52' : '#0f1833';
    const tMid = state.timeIndex === 0 ? s.skyMid : state.timeIndex === 1 ? '#f4a27e' : '#1d2d57';
    const tHor = state.timeIndex === 0 ? s.skyHoriz : state.timeIndex === 1 ? '#ffe3b3' : '#2f4273';
    skyDomeMesh.material.map = createDSSkyTexture(tTop, tMid, tHor);
    skyDomeMesh.material.needsUpdate = true;
  }
  sunLight.color.setHex(tm.sunColor);
  sunLight.intensity = tm.sunInt;
  sunOffset.set(tm.sunPos[0], tm.sunPos[1], tm.sunPos[2]).normalize().multiplyScalar(48);
  ambLight.color.setHex(tm.ambColor);
  ambLight.intensity = tm.ambInt;
  const nightIntensity = state.timeIndex === 2 ? 1.2 : state.timeIndex === 1 ? 0.55 : 0;
  nightPoolIntensity = nightIntensity;
  updateNightPool(true);
  document.getElementById('time-display').textContent = tm.name;
  document.getElementById('btn-time').textContent = `${tm.icon} ${tm.name}`;
}

