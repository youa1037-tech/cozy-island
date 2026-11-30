// ============================================================================
// 7. 3D DROPPED LEAF ITEMS (ACWW Furniture-as-Leaf on the Ground!)
// ============================================================================
function buildDroppedLeafMesh(category, itemId, customItemObj) {
  const g = new THREE.Group();
  if (category === 'furniture' && state.leafFurnitureMode) {
    // Iconic Animal Crossing Green Leaf with cute notch & stem!
    const leafMat = makeMat(0x49b856);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.38, 9, 7), leafMat);
    body.scale.set(1.15, 0.22, 1.35);
    body.position.y = 0.22;
    body.castShadow = true;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.32, 6), makeMat(0x368840));
    stem.rotation.x = Math.PI / 2.2;
    stem.position.set(0, 0.22, -0.52);
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.55), makeMat(0x88e68f));
    vein.position.set(0, 0.28, 0.02);
    g.add(body, stem, vein);
  } else if (category === 'furniture') {
    // Mini furniture box preview when leaf mode is toggled OFF
    const mini = buildFurnitureMesh(itemId);
    mini.scale.setScalar(0.38);
    g.add(mini);
  } else if (category === 'seed') {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.16), makeMat(0xf5e2b0));
    pouch.position.y = 0.28; pouch.castShadow = true;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.14, 7, 7), makeMat(CROPS[itemId].color));
    dot.position.set(0, 0.3, 0.1);
    g.add(pouch, dot);
  } else {
    const col = customItemObj && customItemObj.color !== undefined ? customItemObj.color : 0xffc966;
    const orb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28, 0), makeMat(col));
    orb.position.y = 0.28; orb.castShadow = true;
    g.add(orb);
  }
  return g;
}

function spawnDroppedItem(category, itemId, x, z, customItemObj) {
  const mesh = buildDroppedLeafMesh(category, itemId, customItemObj);
  mesh.position.set(x, groundHeightAt(x, z), z);
  scene.add(mesh);
  let label = '';
  if (category === 'furniture') label = FURNITURE_CATALOG[itemId].name + (state.leafFurnitureMode ? ' (나뭇잎)' : '');
  else if (category === 'seed') label = CROPS[itemId].name + ' 씨앗';
  else label = customItemObj ? customItemObj.name : itemId;

  state.droppedItems.push({
    id: Date.now() + Math.random(),
    category, itemId, label,
    customItemObj: customItemObj || null,
    x, z, mesh, phase: Math.random() * 6.28
  });
}

function refreshDroppedFurnitureVisuals() {
  state.droppedItems.forEach((d) => {
    if (d.category !== 'furniture') return;
    scene.remove(d.mesh);
    disposeGeometries(d.mesh);
    d.mesh = buildDroppedLeafMesh('furniture', d.itemId);
    d.mesh.position.set(d.x, groundHeightAt(d.x, d.z), d.z);
    d.label = FURNITURE_CATALOG[d.itemId].name + (state.leafFurnitureMode ? ' (나뭇잎)' : '');
    scene.add(d.mesh);
  });
}

