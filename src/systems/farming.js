// ============================================================================
// [농사] 계절 작물 · 품질 별 · 비료 · 가공 (스타듀밸리식)
//  - 작물마다 심을 수 있는 계절이 있고, 계절이 바뀌면 그 계절 작물이 아닌 것은 시듦
//  - 다시 열리는 작물(딸기·토마토 등)은 수확해도 그루가 남아 며칠 뒤 또 열림
//  - 수확할 때 품질: 일반 · 은별(×1.25) · 금별(×1.5). 비료와 '둘이 함께 돌본 밭'이면 좋은 별이 잘 나옴
//  - 잼 병·주스 통: 작물을 넣으면 며칠 뒤 더 비싼 가공품
// ============================================================================

function cropDays(plot) {
  const def = CROPS[plot.cropId];
  if (!def) return 99;
  return plot.fert === 'fert_speed' ? Math.max(1, Math.ceil(def.days * 0.75)) : def.days;
}
function isRipe(plot) { return !!(plot && plot.cropId && !plot.dead && plot.stage >= cropDays(plot)); }
function inSeason(cropId, day) { return CROPS[cropId].seasons.includes(seasonOf(day)); }
function seasonsText(def) { return def.seasons.map((s) => SEASON_SHORT[s]).join('·'); }
function seedDesc(c) {
  return `${seasonsText(c)} · ${c.days}일${c.regrow ? ` · 수확 뒤 ${c.regrow}일마다 또 열림` : ''} · ${c.sellPrice}벨${c.yield ? ` ×${c.yield}` : ''}`;
}

// ---------------------------------------------------------------- 작물 모양
function buildCropVisual(plot) {
  const def = CROPS[plot.cropId];
  const g = plot.group;
  const add = (geo, color, x, y, z, sx, sy, sz, cast) => {
    const m = new THREE.Mesh(geo, makeMat(color));
    m.position.set(x, y, z); if (sx) m.scale.set(sx, sy, sz);
    if (cast) m.castShadow = true;
    g.add(m); return m;
  };
  if (plot.dead) {
    // 시든 작물: 갈색으로 축 처진 줄기
    add(new THREE.CylinderGeometry(0.04, 0.05, 0.5, 4), 0x7a5a3a, 0, 0.3, 0).rotation.z = 0.5;
    add(new THREE.ConeGeometry(0.18, 0.3, 4), 0x9c7a4a, 0.16, 0.5, 0, 1, 0.6, 1).rotation.z = 1.2;
    return;
  }
  const days = cropDays(plot);
  const t = Math.min(1, plot.stage / days);
  if (plot.stage === 0) {
    for (let i = -1; i <= 1; i += 2) add(new THREE.SphereGeometry(0.11, 6, 6), 0x7cd44a, i * 0.28, 0.12, i * 0.18);
    return;
  }
  const ripe = plot.stage >= days;
  const lf = def.leaf;
  const leafCone = (x,z,h,r,rot) => {
    const leaf=add(new THREE.SphereGeometry(1,8,6),lf,x,.08+h*.48,z,r*.78,h*.56,r*.33,true);
    leaf.rotation.z=(rot || .12)*1.7; leaf.rotation.x=.23;return leaf;
  };
  if (!ripe) {
    // 자라는 중: 계절 작물 모양에 맞춰 키만 다르게
    const h = 0.3 + t * 0.55;
    if (def.shape === 'tall') { add(new THREE.CylinderGeometry(0.06, 0.08, h * 1.6, 5), lf, 0, h * 0.8, 0, 0, 0, 0, true); leafCone(0.15, 0, h * 0.9, 0.16, -0.5); }
    else if (def.shape === 'stake') { add(new THREE.CylinderGeometry(0.03, 0.03, 1.1, 4), 0xb08452, 0.25, 0.55, -0.2); leafCone(0, 0, h, 0.32); }
    else { leafCone(-0.15, 0, h, 0.3, 0.25); leafCone(0.18, 0.05, h * 0.85, 0.26, -0.3); }
    if (def.regrow && plot.harvested) leafCone(0, -0.1, h, 0.34); // 이미 한 번 거둔 그루
    return;
  }
  const c = def.color;
  switch (def.shape) {
    case 'root': // 잎 아래로 뿌리 윗부분이 보임
      add(new THREE.SphereGeometry(0.3, 8, 6), c, 0, 0.16, 0, 1, 0.8, 1, true);
      leafCone(-0.12, 0, 0.55, 0.16, 0.35); leafCone(0.12, 0.04, 0.6, 0.16, -0.35); leafCone(0, -0.1, 0.5, 0.14, 0);
      break;
    case 'head': // 땅에 놓인 큰 열매 + 둘레 잎
      add(new THREE.SphereGeometry(0.42, 10, 8), c, 0, 0.36, 0, 1, plot.cropId === 'pumpkin' ? 0.78 : 0.9, 1, true);
      [0, 1, 2, 3].forEach((k) => { const a = k * Math.PI / 2 + 0.4; add(new THREE.SphereGeometry(0.3, 6, 4), lf, Math.cos(a) * 0.45, 0.12, Math.sin(a) * 0.45, 1, 0.25, 0.7).rotation.y = a; });
      if (plot.cropId === 'pumpkin') add(new THREE.CylinderGeometry(0.04, 0.05, 0.18, 5), 0x6b4a2a, 0, 0.7, 0);
      break;
    case 'tall': // 옥수수: 키 큰 줄기 + 노란 이삭
      add(new THREE.CylinderGeometry(0.07, 0.09, 1.5, 5), lf, 0, 0.8, 0, 0, 0, 0, true);
      leafCone(0.2, 0, 0.9, 0.12, -0.7); leafCone(-0.2, 0.05, 0.8, 0.12, 0.7);
      add(new THREE.CylinderGeometry(0.09, 0.07, 0.4, 6), c, 0.12, 1.0, 0.08).rotation.z = -0.3;
      break;
    case 'stake': { // 지지대에 매달린 열매
      add(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 4), 0xb08452, 0.22, 0.6, -0.2);
      add(new THREE.DodecahedronGeometry(0.36, 0), lf, 0, 0.55, 0, 1, 1.2, 1, true);
      [[0.25, 0.6, 0.2], [-0.22, 0.45, 0.22], [0.05, 0.85, 0.28], [-0.1, 0.3, -0.25]].forEach(([x, y, z]) => add(new THREE.SphereGeometry(plot.cropId === 'eggplant' ? 0.13 : 0.11, 6, 5), c, x, y, z, 1, plot.cropId === 'eggplant' ? 1.6 : 1, 1));
      break;
    }
    default: // bush: 낮은 덤불 + 작은 열매들
      add(new THREE.DodecahedronGeometry(0.4, 1), lf, 0, 0.3, 0, 1.1, 0.7, 1.1, true);
      [[0.3, 0.42, 0.15], [-0.25, 0.38, 0.22], [0.05, 0.55, -0.2], [-0.3, 0.3, -0.15], [0.2, 0.32, -0.3]].forEach(([x, y, z]) => add(new THREE.SphereGeometry(0.12, 6, 5), c, x, y, z));
  }
  // 수확할 때가 됐다는 반짝임
  const sp = add(new THREE.OctahedronGeometry(0.07, 0), 0xfff3a0, 0, def.shape === 'tall' ? 1.75 : 1.05, 0);
  sp.userData.sparkle = true;
}

// ---------------------------------------------------------------- 하루 지나기 (advanceDay가 부름)
// 물 준 밭만 자라고, 계절이 바뀌어 제철이 아닌 작물은 시듦
function farmNewDay(rainy) {
  let grown = 0, withered = 0;
  const season = seasonOf(state.day);
  state.plots.forEach((plot) => {
    if (plot.cropId && !plot.dead) {
      if (!CROPS[plot.cropId].seasons.includes(season)) { plot.dead = true; withered++; }
      else if (plot.watered && plot.stage < cropDays(plot)) { plot.stage += 1; grown++; }
    }
    createOrUpdatePlot(plot.gx, plot.gz, plot.cropId, plot.stage, rainy && !!plot.cropId && !plot.dead);
  });
  return { grown, withered };
}

// ---------------------------------------------------------------- 수확 · 품질
function rollQuality(plot) {
  let silver = 0.18, gold = 0.04;
  if (plot.fert === 'fert_basic') { silver = 0.3; gold = 0.1; }
  if (plot.fert === 'fert_quality') { silver = 0.4; gold = 0.25; }
  const care = plot.care || [];
  if (care.includes(1) && care.includes(2)) { silver += 0.1; gold += 0.08; } // 둘이 함께 돌본 밭
  const r = Math.random();
  return r < gold ? 2 : r < gold + silver ? 1 : 0;
}
function addCropItem(def, q, n) {
  const Q = QUALITY[q];
  for (let i = 0; i < (n || 1); i++) addHarvestItem('crop_' + def.id + (q ? '_q' + q : ''), def.name + Q.name, def.icon, Math.round(def.sellPrice * Q.mult));
}
function harvestPlot(p, plot) {
  const def = CROPS[plot.cropId];
  const q = rollQuality(plot);
  const n = def.yield || 1;
  addCropItem(def, q, n);
  statInc('harvest', n); // 섬 수첩 (systems/goals.js)
  bondTogether(p);
  if (def.regrow) createOrUpdatePlot(plot.gx, plot.gz, plot.cropId, Math.max(1, cropDays(plot) - def.regrow), false, { harvested: true });
  else createOrUpdatePlot(plot.gx, plot.gz, null, 0, false);
  p.swingTimer = 0.28;
  SFX.harvest();
  spawnBurst(plot.gx * TILE_SIZE, 0.5, plot.gz * TILE_SIZE, q === 2 ? 0xffd54a : def.color, q ? 14 : 10);
  const star = q === 2 ? ' 🌟 금별!' : q === 1 ? ' ⭐ 은별!' : '';
  showToast(`🧺 ${def.icon} ${def.name}${n > 1 ? ' ' + n + '개' : ''}를 수확했어요${star}${def.regrow ? ` · ${def.regrow}일 뒤 또 열려요` : ''}`);
  renderSubBar(); updateHUD(); saveGame();
}
function markCare(plot, p) {
  const s = seatOf(p);
  plot.care = plot.care || [];
  if (!plot.care.includes(s)) plot.care.push(s);
}

// ---------------------------------------------------------------- 비료
function applyFertilizer(p, plot) {
  const id = state.selectedFert;
  const F = FERTILIZERS[id];
  const it = state.inventory.harvest[id];
  if (!F || !it || it.count <= 0) { showToast('비료가 없어요. 상점에서 사 오세요!'); return; }
  if (!plot) { showToast('갈아 놓은 밭에 뿌려 주세요'); return; }
  if (plot.dead) { showToast('시든 작물을 먼저 치워 주세요'); return; }
  if (plot.fert) { showToast(`이 밭엔 이미 ${FERTILIZERS[plot.fert].name}가 뿌려져 있어요`); return; }
  if (id === 'fert_speed' && plot.cropId && plot.stage > 0) { showToast('성장 촉진제는 씨앗을 심기 전이나 막 심었을 때 뿌려요'); return; }
  it.count -= 1;
  createOrUpdatePlot(plot.gx, plot.gz, plot.cropId, plot.stage, plot.watered, { fert: id });
  p.swingTimer = 0.25; SFX.plant();
  spawnBurst(plot.gx * TILE_SIZE, 0.3, plot.gz * TILE_SIZE, 0xc9a06a, 8);
  showToast(`${F.icon} ${F.name}를 뿌렸어요`);
  if (it.count <= 0) selectTool('none');
  renderSubBar(); saveGame();
}

// ---------------------------------------------------------------- 가공 (잼 병 · 주스 통)
function procProduct(type, def) {
  if (type === 'jar') return def.fruit
    ? { id: 'jam_' + def.id, name: def.name + ' 잼', icon: '🍯', price: def.sellPrice * 2 + 50 }
    : { id: 'pickle_' + def.id, name: def.name + ' 피클', icon: '🫙', price: def.sellPrice * 2 + 50 };
  return { id: 'juice_' + def.id, name: def.name + ' 주스', icon: '🧃', price: Math.round(def.sellPrice * 2.25) };
}
function cropOfItem(itemId) {
  const m = /^crop_([a-z]+)(_q\d)?$/.exec(itemId || '');
  return m && CROPS[m[1]] ? CROPS[m[1]] : null;
}
function machineNear(p) {
  if (state.insideHouse || state.insideMuseum || state.insideShop || state.tool === 'decor') return null;
  let best = null, bd = 1.7;
  state.placedFurniture.forEach((f) => {
    const C = FURNITURE_CATALOG[f.type];
    if (!C || !C.proc) return;
    const d = dist2D(p.x, p.z, f.x, f.z);
    if (d < bd) { bd = d; best = f; }
  });
  return best;
}
function machinePrompt(p) {
  const m = machineNear(p);
  if (!m) return '';
  const C = FURNITURE_CATALOG[m.type];
  if (!m.proc) return `${C.icon} ${C.name}에 작물 넣기`;
  const left = m.proc.ready - state.day;
  return left <= 0 ? `${m.proc.out.icon} ${m.proc.out.name} 꺼내기` : `${C.name}: ${m.proc.out.name} (${left}일 뒤 완성)`;
}
function tryMachineAction(p) {
  const m = machineNear(p);
  if (!m) return false;
  if (m.proc) {
    if (m.proc.ready <= state.day) procCollect(m.x, m.z);
    else showToast(`${m.proc.out.icon} ${m.proc.out.name}: ${m.proc.ready - state.day}일 뒤 완성돼요`);
    return true;
  }
  openProcModal(m, p.id);
  return true;
}
function procInsert(x, z, key) {
  const m = state.placedFurniture.find((f) => f.x === x && f.z === z);
  if (!m || m.proc) return;
  const e = getBagEntries().find((q) => q.key === key);
  const def = e && cropOfItem(e.itemId);
  if (!def) { showToast('작물만 넣을 수 있어요'); return; }
  e.itemObj.count -= 1;
  const C = FURNITURE_CATALOG[m.type];
  m.proc = { out: procProduct(m.type, def), ready: state.day + C.proc.days };
  SFX.place();
  spawnBurst(m.x, 0.9, m.z, def.color, 8);
  showToast(`${C.icon} ${def.name}을(를) 넣었어요. ${C.proc.days}일 뒤 ${m.proc.out.name}이(가) 돼요`);
  refreshMachineMarks(); renderSubBar(); saveGame();
}
function procCollect(x, z) {
  const m = state.placedFurniture.find((f) => f.x === x && f.z === z);
  if (!m || !m.proc || m.proc.ready > state.day) return;
  const o = m.proc.out;
  addHarvestItem(o.id, o.name, o.icon, o.price);
  m.proc = null;
  SFX.catchFish();
  spawnBurst(m.x, 1.0, m.z, 0xffd54a, 10);
  showToast(`${o.icon} ${o.name}을(를) 꺼냈어요! (${o.price}벨)`);
  refreshMachineMarks(); renderSubBar(); saveGame();
}
// 완성된 기계 위에 반짝이는 표시
function refreshMachineMarks() {
  state.placedFurniture.forEach((f) => {
    if (!FURNITURE_CATALOG[f.type] || !FURNITURE_CATALOG[f.type].proc || !f.mesh) return;
    let mk = f.mesh.getObjectByName('readyMark');
    const ready = f.proc && f.proc.ready <= state.day;
    const busy = f.proc && !ready;
    if (!mk) {
      mk = new THREE.Group(); mk.name = 'readyMark';
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), new THREE.MeshBasicMaterial({ color: 0xffd54a }));
      star.name = 'star';
      const bub = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }));
      bub.name = 'bub';
      mk.add(star, bub);
      mk.position.y = 1.55;
      f.mesh.add(mk);
    }
    mk.visible = !!f.proc;
    mk.getObjectByName('star').visible = !!ready;
    mk.getObjectByName('bub').visible = !!busy;
  });
}
function animateMachines(elapsed) {
  state.placedFurniture.forEach((f) => {
    const mk = f.mesh && f.mesh.getObjectByName('readyMark');
    if (!mk || !mk.visible) return;
    mk.position.y = 1.55 + Math.sin(elapsed * 3 + f.x) * 0.08;
    mk.rotation.y = elapsed * 2;
  });
}

// 넣을 작물 고르는 창
const procUI = { x: 0, z: 0, pid: 1 };
function openProcModal(m, pid) {
  procUI.x = m.x; procUI.z = m.z; procUI.pid = pid;
  const C = FURNITURE_CATALOG[m.type];
  const list = withPid(pid, () => getBagEntries()).filter((e) => cropOfItem(e.itemId));
  document.getElementById('proc-title').textContent = `${C.icon} ${C.name}에 넣을 작물`;
  const body = document.getElementById('proc-body');
  body.innerHTML = list.length
    ? `<div class="proc-list">${list.map((e) => { const d = cropOfItem(e.itemId), o = procProduct(m.type, d); return `<button type="button" class="proc-row" data-key="${e.key}"><span class="pr-ico">${e.icon}</span><span class="pr-main"><b>${e.name}</b> ×${e.count}<br><small>→ ${o.icon} ${o.name} · ${o.price}벨 · ${C.proc.days}일</small></span></button>`; }).join('')}</div>`
    : '<div class="mail-empty">넣을 작물이 없어요.<br>밭에서 작물을 수확해 오세요!</div>';
  body.querySelectorAll('[data-key]').forEach((b) => b.addEventListener('click', () => {
    withPid(procUI.pid, () => procInsert(procUI.x, procUI.z, b.dataset.key));
    closeProcModal();
  }));
  document.getElementById('proc-modal').classList.add('show');
  SFX.ui();
}
function closeProcModal() { document.getElementById('proc-modal').classList.remove('show'); }

function buildMachineMesh(type) {
  const g = new THREE.Group();
  if (type === 'jar') {
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.85, 10), makeMat(0xcfe9ef, { transparent: true, opacity: 0.75 }));
    glass.position.y = 0.48; glass.castShadow = true;
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 10), makeMat(0xe8794f));
    fill.position.y = 0.32;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.14, 10), makeMat(0xd85545));
    lid.position.y = 0.96;
    const cloth = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.46, 0.08, 10), makeMat(0xfff3dc));
    cloth.position.y = 1.06;
    g.add(fill, glass, lid, cloth);
  } else {
    const wood = makeMat(0xa8693a), band = makeMat(0x4a4f57);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.1, 10), wood);
    body.position.y = 0.6; body.castShadow = true;
    const mid = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.6, 10), wood);
    mid.position.y = 0.6;
    [0.22, 0.98].forEach((y) => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.53, 0.53, 0.07, 10), band); b.position.y = y; g.add(b); });
    const tap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.22), makeMat(0xc9a14a));
    tap.position.set(0, 0.42, 0.6);
    g.add(body, mid, tap);
  }
  return g;
}
