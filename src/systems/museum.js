// ============================================================================
// 10. INTERACTION LOGIC (INCLUDING PICKING UP 3D DROPPED LEAF ITEMS)
// ============================================================================
function dist2D(x1, z1, x2, z2) { return Math.hypot(x1 - x2, z1 - z2); }


// ============================================================================
// 9.5 HOUSE INTERIOR (1P & 2P) + AUTO-SAVE / LOAD (localStorage)
// ============================================================================
let interiorGroup = null;
let interiorFloorMesh = null;
let interiorWallMeshes = [];
let interiorBlanketMesh = null;
let interiorMatMesh = null;
const houseExteriorRefs = {};
const surfaceTexCache = new Map();
const INTERIOR_ORIGIN = { x: 200, z: 0 };
const MUSEUM_ORIGIN = { x: 400, z: 0 };
let museumGroup = null;
const SAVE_KEY = 'cozy_village_save_v2';

function buildMuseumInterior() {
  if (museumGroup) scene.remove(museumGroup);
  state.museumFishMeshes.forEach((f) => scene.remove(f.mesh));
  state.museumFishMeshes = [];
  museumGroup = new THREE.Group();
  museumGroup.position.set(MUSEUM_ORIGIN.x, 0, MUSEUM_ORIGIN.z);

  const rm = state.museumRoom || 'lobby';
  document.querySelectorAll('[data-mroom]').forEach((b) => {
    b.classList.toggle('active', b.dataset.mroom === rm);
  });

  const roomLabels = {
    lobby: '🏛️ 박물관 로비',
    fish: '🐟 물고기 전시실',
    fossil: '🦕 화석·자연 전시실',
    art: '🖼️ 명화 전시실',
    cafe: '☕ 지하 카페 비둘기 둥지',
    astro: '🔭 2층 천문대'
  };
  document.getElementById('acre-display').textContent = roomLabels[rm] || '🏛️ 박물관';

  if (rm === 'lobby') {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16.5, 13.0), new THREE.MeshLambertMaterial({ color: 0xeae2ce, map:landscapeTexture('fieldstone',4,3) }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    museumGroup.add(floor);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x3b635b, map:landscapeTexture('siding',2,1) });
    const backW = new THREE.Mesh(new THREE.BoxGeometry(16.9, 5.2, 0.4), wallMat);
    backW.position.set(0, 2.6, -6.4);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 13.2), wallMat);
    leftW.position.set(-8.2, 2.6, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 13.2), wallMat);
    rightW.position.set(8.2, 2.6, 0);
    museumGroup.add(backW, leftW, rightW);

    const carpet = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 11.2), new THREE.MeshLambertMaterial({ color: 0xa83834 }));
    carpet.position.set(0, 0.02, 0.5);
    const carpetTrim = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.03, 11.4), new THREE.MeshLambertMaterial({ color: 0xd9b35b }));
    carpetTrim.position.set(0, 0.015, 0.5);
    museumGroup.add(carpetTrim, carpet);

    const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.05, 1.1), new THREE.MeshLambertMaterial({ color: 0x7c4f2b }));
    desk.position.set(0, 0.52, -1.2);
    const ledger = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.1, 0.55), new THREE.MeshLambertMaterial({ color: 0xfff8dc }));
    ledger.position.set(0, 1.1, -1.2);
    museumGroup.add(desk, ledger);

    [
      { x: -4.6, color: 0x45a3d8 },
      { x: 0, color: 0xd19f47 },
      { x: 4.6, color: 0xc25468 }
    ].forEach((arch) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.2, 0.35), new THREE.MeshLambertMaterial({ color: 0xd8ceb8 }));
      frame.position.set(arch.x, 1.6, -6.15);
      const portal = new THREE.Mesh(new THREE.BoxGeometry(1.75, 2.65, 0.38), new THREE.MeshBasicMaterial({ color: 0x1c2529 }));
      portal.position.set(arch.x, 1.35, -6.12);
      const sign = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 0.14), new THREE.MeshLambertMaterial({ color: arch.color }));
      sign.position.set(arch.x, 3.55, -6.0);
      museumGroup.add(frame, portal, sign);
    });

    for (let s = 0; s < 5; s++) {
      const stUp = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.3, 0.65), new THREE.MeshLambertMaterial({ color: 0xb6814a }));
      stUp.position.set(-6.8, 0.15 + s * 0.28, -2.5 - s * 0.55);
      const stDn = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.24, 0.65), new THREE.MeshLambertMaterial({ color: 0x5c4230 }));
      stDn.position.set(6.8, 0.12, -2.5 - s * 0.55);
      museumGroup.add(stUp, stDn);
    }
  } else if (rm === 'fish') {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 13.0), new THREE.MeshLambertMaterial({ color: 0xd5dfe3, map:landscapeTexture('fieldstone',4,3) }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    museumGroup.add(floor);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x244c63, map:landscapeTexture('siding',2,1) });
    const backW = new THREE.Mesh(new THREE.BoxGeometry(17.6, 5.2, 0.4), wallMat);
    backW.position.set(0, 2.6, -6.4);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 13.2), wallMat);
    leftW.position.set(-8.6, 2.6, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 13.2), wallMat);
    rightW.position.set(8.6, 2.6, 0);
    museumGroup.add(backW, leftW, rightW);

    const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 11.0), new THREE.MeshLambertMaterial({ color: 0x357a9c }));
    carpet.position.set(0, 0.02, 0.4);
    museumGroup.add(carpet);

    const lBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 6.6), new THREE.MeshLambertMaterial({ color: 0x3a525e }));
    lBase.position.set(-5.3, 0.35, -0.6);
    const lGlass = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.7, 6.3), new THREE.MeshLambertMaterial({ color: 0x5cc9f0, transparent: true, opacity: 0.42 }));
    lGlass.position.set(-5.3, 2.05, -0.6);
    const lPad = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.06, 10), new THREE.MeshLambertMaterial({ color: 0x4fa85b }));
    lPad.position.set(-5.3, 3.28, -2.0);
    museumGroup.add(lBase, lGlass, lPad);

    const rBase = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 6.6), new THREE.MeshLambertMaterial({ color: 0x22364a }));
    rBase.position.set(5.3, 0.35, -0.6);
    const rGlass = new THREE.Mesh(new THREE.BoxGeometry(3.0, 2.7, 6.3), new THREE.MeshLambertMaterial({ color: 0x2d7ec4, transparent: true, opacity: 0.48 }));
    rGlass.position.set(5.3, 2.05, -0.6);
    const coral = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 0), new THREE.MeshLambertMaterial({ color: 0xf27d95 }));
    coral.position.set(5.3, 1.0, 0.8);
    museumGroup.add(rBase, rGlass, coral);

    const fishItems = MUSEUM_CATALOG.filter((m) => m.cat === 'fish' && state.museumDonations[m.key]);
    const tankCount = { fresh: 0, sea: 0 };
    fishItems.forEach((f) => {
      const sp = FISH_LIST.find((s) => 'fish_' + s.id === f.key);
      const isOcean = !!sp && (sp.zones.includes('ocean') || sp.zones.includes('mouth'));
      const idx = tankCount[isOcean ? 'sea' : 'fresh']++; // 수조 안에 6칸 × 줄로 놓음
      const tankX = isOcean ? 5.3 : -5.3;
      const fg = new THREE.Group();
      const fMat = new THREE.MeshLambertMaterial({ color: f.color });
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), fMat);
      body.scale.set(0.6, 0.75, 1.5);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.35, 5), fMat);
      tail.rotation.x = Math.PI / 2; tail.position.z = -0.45;
      fg.add(body, tail);
      const bz = -3.3 + (idx % 6) * 1.1;
      fg.position.set(MUSEUM_ORIGIN.x + tankX, 1.25 + Math.floor(idx / 6) * 0.7 + (idx % 2) * 0.2, MUSEUM_ORIGIN.z + bz);
      scene.add(fg);
      state.museumFishMeshes.push({ mesh: fg, baseX: MUSEUM_ORIGIN.x + tankX, baseZ: MUSEUM_ORIGIN.z + bz, baseY: fg.position.y, phase: idx * 1.4 });
    });
  } else if (rm === 'fossil') {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 12.0), new THREE.MeshLambertMaterial({ color: 0x5c6066, map:landscapeTexture('fieldstone',4,3) }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    museumGroup.add(floor);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x3b4048, map:landscapeTexture('siding',2,1) });
    const backW = new THREE.Mesh(new THREE.BoxGeometry(16.4, 5.2, 0.4), wallMat);
    backW.position.set(0, 2.6, -5.9);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12.2), wallMat);
    leftW.position.set(-7.9, 2.6, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 12.2), wallMat);
    rightW.position.set(7.9, 2.6, 0);
    museumGroup.add(backW, leftW, rightW);

    const carpet = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.04, 10.2), new THREE.MeshLambertMaterial({ color: 0x9c3232 }));
    carpet.position.set(0, 0.02, 0.4);
    museumGroup.add(carpet);

    const pedItems = MUSEUM_CATALOG.filter((m) => m.cat !== 'fish');
    pedItems.forEach((item, idx) => {
      const col = idx < 4 ? idx % 2 : (idx - 4) % 2;
      const side = idx < 3 ? -1 : 1;
      const px = side * (3.2 + col * 2.5);
      const pz = -3.8 + (idx % 3) * 3.0;
      const ped = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.95, 1.45), new THREE.MeshLambertMaterial({ color: 0xdad2be }));
      ped.position.set(px, 0.47, pz);
      museumGroup.add(ped);

      if (state.museumDonations[item.key]) {
        let ex;
        if (item.key === 'fossil_ammonite') {
          ex = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.14, 8, 14), new THREE.MeshLambertMaterial({ color: item.color }));
        } else if (item.key === 'fossil_trex_skull') {
          ex = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.52, 0.88), new THREE.MeshLambertMaterial({ color: item.color }));
        } else if (item.key === 'fossil_trilobite') {
          ex = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.42, 0.25, 8), new THREE.MeshLambertMaterial({ color: item.color }));
        } else {
          ex = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 0), new THREE.MeshLambertMaterial({ color: item.color }));
        }
        ex.position.set(px, 1.32, pz);
        museumGroup.add(ex);
      }
    });
  } else if (rm === 'art') {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(16.0, 12.0), new THREE.MeshLambertMaterial({ color: 0x8f5e3b, map:landscapeTexture('boards',4,3) }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    museumGroup.add(floor);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0xf0e8d4, map:landscapeTexture('siding',2,1) });
    const backW = new THREE.Mesh(new THREE.BoxGeometry(16.4, 5.0, 0.4), wallMat);
    backW.position.set(0, 2.5, -5.9);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.0, 12.2), wallMat);
    leftW.position.set(-7.9, 2.5, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.0, 12.2), wallMat);
    rightW.position.set(7.9, 2.5, 0);
    museumGroup.add(backW, leftW, rightW);

    const carpet = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.04, 6.2), new THREE.MeshLambertMaterial({ color: 0x7d2932 }));
    carpet.position.set(0, 0.02, -0.5);
    museumGroup.add(carpet);

    const artColors = [0x4c78a8, 0xe45756, 0xf58518, 0x54a24b];
    [-4.8, -1.6, 1.6, 4.8].forEach((ax, i) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.6, 0.12), new THREE.MeshLambertMaterial({ color: 0xd9a841 }));
      frame.position.set(ax, 2.5, -5.65);
      const canvas = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.25, 0.14), new THREE.MeshLambertMaterial({ color: artColors[i] }));
      canvas.position.set(ax, 2.5, -5.62);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.85, 8), new THREE.MeshLambertMaterial({ color: 0xd9a841 }));
      post.position.set(ax, 0.42, -4.1);
      museumGroup.add(frame, canvas, post);
    });
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 9.8, 8), new THREE.MeshLambertMaterial({ color: 0xb82e3b }));
    rope.rotation.z = Math.PI / 2; rope.position.set(0, 0.72, -4.1);
    museumGroup.add(rope);
  } else if (rm === 'cafe') {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 11.0), new THREE.MeshLambertMaterial({ color: 0x5e3d28, map:landscapeTexture('boards',4,3) }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    museumGroup.add(floor);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x452d1e, map:landscapeTexture('siding',2,1) });
    const backW = new THREE.Mesh(new THREE.BoxGeometry(14.4, 4.8, 0.4), wallMat);
    backW.position.set(0, 2.4, -5.4);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, 11.2), wallMat);
    leftW.position.set(-6.9, 2.4, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 4.8, 11.2), wallMat);
    rightW.position.set(6.9, 2.4, 0);
    museumGroup.add(backW, leftW, rightW);

    const counter = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.05, 1.3), new THREE.MeshLambertMaterial({ color: 0x8d5b32 }));
    counter.position.set(-2.6, 0.52, -2.4);
    museumGroup.add(counter);
    [-3.6, -2.6, -1.6].forEach((cx) => {
      const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.52, 8), new THREE.MeshLambertMaterial({ color: 0xc2ecff, transparent: true, opacity: 0.75 }));
      glass.position.set(cx, 1.32, -2.4);
      museumGroup.add(glass);
    });

    const stage = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.35, 3.2), new THREE.MeshLambertMaterial({ color: 0x734628 }));
    stage.position.set(3.8, 0.18, -2.8);
    const piano = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.95, 1.3), new THREE.MeshLambertMaterial({ color: 0x1e2024 }));
    piano.position.set(3.8, 0.85, -2.9);
    museumGroup.add(stage, piano);

    [[-2.6, 1.8], [2.4, 1.8]].forEach(([tx, tz]) => {
      const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 12), new THREE.MeshLambertMaterial({ color: 0xa86f3d }));
      tbl.position.set(tx, 0.68, tz);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.25, 0.68, 8), new THREE.MeshLambertMaterial({ color: 0x2e2e30 }));
      leg.position.set(tx, 0.34, tz);
      museumGroup.add(tbl, leg);
    });
  } else if (rm === 'astro') {
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(15.0, 11.5), new THREE.MeshLambertMaterial({ color: 0x263252, map:landscapeTexture('fieldstone',4,3) }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true;
    museumGroup.add(floor);

    const wallMat = new THREE.MeshLambertMaterial({ color: 0x1a223b, map:landscapeTexture('siding',2,1) });
    const backW = new THREE.Mesh(new THREE.BoxGeometry(15.4, 5.2, 0.4), wallMat);
    backW.position.set(0, 2.6, -5.6);
    const leftW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 11.8), wallMat);
    leftW.position.set(-7.4, 2.6, 0);
    const rightW = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.2, 11.8), wallMat);
    rightW.position.set(7.4, 2.6, 0);
    museumGroup.add(backW, leftW, rightW);

    for (let i = 0; i < 18; i++) {
      const star = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), new THREE.MeshBasicMaterial({ color: 0xffe98a }));
      star.position.set(-6.2 + (i * 0.72), 2.0 + Math.sin(i * 1.9) * 1.4, -5.35);
      museumGroup.add(star);
    }

    const teleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.75, 1.3, 10), new THREE.MeshLambertMaterial({ color: 0x454e5e }));
    teleBase.position.set(0, 0.65, -1.2);
    const teleTube = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 2.8, 12), new THREE.MeshLambertMaterial({ color: 0xe3b342 }));
    teleTube.rotation.x = -Math.PI / 4;
    teleTube.position.set(0, 1.85, -1.6);
    museumGroup.add(teleBase, teleTube);
  }

  const exitMat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.05, 1.2), new THREE.MeshLambertMaterial({ color: 0x2d9d8a }));
  exitMat.position.set(0, 0.025, 5.2);
  museumGroup.add(exitMat);

  const mLight = new THREE.PointLight(rm === 'astro' ? 0xc2d4ff : rm === 'cafe' ? 0xffd79e : 0xfff5e0, 1.25, 28);
  mLight.position.set(0, 5.0, 0.5);
  museumGroup.add(mLight);
  scene.add(museumGroup);
}

function switchMuseumRoom(rm) {
  indoorCamX = 0;
  state.museumRoom = rm || 'lobby';
  buildMuseumInterior();
  if (players[0]) { players[0].x = MUSEUM_ORIGIN.x; players[0].z = MUSEUM_ORIGIN.z + 3.6; players[0].rotY = Math.PI; }
  if (players[1]) { players[1].x = MUSEUM_ORIGIN.x + 1.5; players[1].z = MUSEUM_ORIGIN.z + 3.6; players[1].rotY = Math.PI; }
  SFX.ui();
}

function enterMuseum() {
  if (typeof players !== "undefined" && players) players.forEach((q) => actorStand(q)); // 장소가 바뀌면 앉은/누운 사람은 일어남
  indoorCamX = 0;
  state.insideMuseum = true;
  state.museumRoom = 'lobby';
  state.insideHouse = null;
  curveUniform.value = 0.0;
  scene.background.setHex(0x1f2d2a);
  scene.fog.color.setHex(0x1f2d2a);
  // 실외 햇빛이 그대로 들어와 바닥이 하얗게 날아가던 문제 → 실내용으로 낮춤 (나갈 때 applyTimeMode가 복구)
  sunLight.intensity = 0.4;
  sunLight.color.setHex(0xfff1dc);
  ambLight.intensity = 0.6;
  ambLight.color.setHex(0xf4f0e6);
  buildMuseumInterior();

  if (players[0]) { players[0].x = MUSEUM_ORIGIN.x; players[0].z = MUSEUM_ORIGIN.z + 4.8; players[0].rotY = Math.PI; }
  if (players[1]) { players[1].x = MUSEUM_ORIGIN.x + 1.5; players[1].z = MUSEUM_ORIGIN.z + 4.8; players[1].rotY = Math.PI; }
  document.getElementById('museum-bar').classList.add('show');
  document.getElementById('minimap-card').classList.add('collapsed');
  const cnt = Object.keys(state.museumDonations).length;
  document.getElementById('museum-progress-chip').textContent = `🏛️ 기증 ${cnt}/${MUSEUM_CATALOG.length}`;
  document.getElementById('acre-display').textContent = '마을 박물관';
  _lastAcreText = '';
  SFX.ui();
  showToast('🏛️ 마을 박물관에 오신 걸 환영합니다! 안내 데스크에서 물고기·화석·작물을 기증하세요.');
}

function exitMuseum() {
  if (typeof players !== "undefined" && players) players.forEach((q) => actorStand(q)); // 장소가 바뀌면 앉은/누운 사람은 일어남
  state.insideMuseum = false;
  state.museumFishMeshes.forEach((f) => scene.remove(f.mesh));
  state.museumFishMeshes = [];
  if (museumGroup) { scene.remove(museumGroup); museumGroup = null; }
  curveUniform.value = state.curveWorld ? 1.0 : 0.0;
  applyTimeMode();
  if (players[0]) { players[0].x = LANDMARKS.museum.doorX; players[0].z = LANDMARKS.museum.doorZ + 1.0; players[0].rotY = 0; }
  if (players[1]) { players[1].x = LANDMARKS.museum.doorX + 1.5; players[1].z = LANDMARKS.museum.doorZ + 1.0; players[1].rotY = 0; }
  document.getElementById('museum-bar').classList.remove('show');
  document.getElementById('minimap-card').classList.remove('collapsed');
  SFX.ui();
  showToast('🌿 박물관 밖으로 나왔습니다.');
}

function openMuseumModal() {
  document.getElementById('museum-modal').classList.add('show');
  renderMuseumModal();
  SFX.ui();
}
function closeMuseumModal() {
  document.getElementById('museum-modal').classList.remove('show');
}
function renderMuseumModal() {
  const body = document.getElementById('museum-body');
  body.innerHTML = '';
  const donatedCount = Object.keys(state.museumDonations).length;
  const pct = Math.round((donatedCount / MUSEUM_CATALOG.length) * 100);
  const summary = document.createElement('div');
  summary.className = 'shop-row';
  summary.style.background = '#eefaf6';
  summary.innerHTML = `<div><strong>🏛️ 전체 기증 진행률: ${donatedCount} / ${MUSEUM_CATALOG.length} (${pct}%)</strong><div class="shop-desc">기증 시 100벨 연구 장려금 지급 · 모두 완성하면 1,000벨 보너스!</div></div>`;
  body.appendChild(summary);

  MUSEUM_CATALOG.forEach((item) => {
    const isDonated = !!state.museumDonations[item.key];
    const inv = state.inventory.harvest[item.key];
    const hasCount = inv ? inv.count : 0;
    const row = document.createElement('div');
    row.className = 'shop-row';
    row.innerHTML = `
      <div class="shop-info">
        <div class="shop-icon">${item.icon}</div>
        <div>
          <div class="shop-name">${item.name} ${isDonated ? '<span style="color:#2d8a4e;font-size:12px;">✅ 전시 중</span>' : ''}</div>
          ${isDonated && state.museumTags && state.museumTags[item.key] ? `<div class="tag-line">🏷️ ${tagText(state.museumTags[item.key])}에 기증</div>` : ''}
          <div class="shop-desc">${item.cat === 'fish' ? '수족관 전시' : item.cat === 'fossil' ? '화석관 전시' : '자연관 전시'} · 보유 ${hasCount}개</div>
        </div>
      </div>
      <button class="shop-btn" type="button" ${isDonated || hasCount <= 0 ? 'disabled' : ''}>${isDonated ? '기증 완료' : hasCount > 0 ? '기증 (+100벨)' : '미보유'}</button>
    `;
    row.querySelector('button').addEventListener('click', () => donateMuseum(item.key));
    body.appendChild(row);
  });
}
function donateMuseum(key) {
    const item = MUSEUM_CATALOG.find((it) => it.key === key);
    const inv = state.inventory.harvest[key];
    const isDonated = !!state.museumDonations[key];
    {
      if (!item || isDonated || !inv || inv.count <= 0) return;
      inv.count -= 1;
      state.museumDonations[item.key] = true;
      if (!state.museumTags || typeof state.museumTags !== 'object') state.museumTags = {};
      state.museumTags[item.key] = tagNow(); // 누가 · 언제 · 날씨 (systems/together.js)
      islandLog(`🏛️ ${tgWho()}P가 ${item.icon} ${item.name}을(를) 기증`);
      state.bells += 100;
      const newCount = Object.keys(state.museumDonations).length;
      if (newCount === MUSEUM_CATALOG.length) {
        state.bells += 1000;
        showToast(`🏆 축하합니다! 박물관 ${MUSEUM_CATALOG.length}종 도감을 완성해 +1,000벨 보너스를 받았습니다!`);
      } else {
        showToast(`🏛️ ${item.icon} ${item.name}을(를) 박물관에 기증했습니다! (+100벨)`);
      }
      SFX.harvest();
      updateHUD();
      document.getElementById('museum-progress-chip').textContent = `🏛️ 기증 ${newCount}/${MUSEUM_CATALOG.length}`;
      if (state.insideMuseum) buildMuseumInterior();
      renderMuseumModal();
      saveGame();
    }
}


