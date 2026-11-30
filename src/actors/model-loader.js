// ============================================================================
// 3. SELF-CONTAINED GLB -> THREE.JS LOADER FOR UPLOADED CHARACTER
// ============================================================================
// [압축] 내장 모델은 gzip으로 압축한 뒤 base64로 넣어 둠 → 브라우저 DecompressionStream으로 풂
async function b64ToBytes(b64) {
  const bin = atob(b64);
  let bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  if (bytes[0] === 0x1f && bytes[1] === 0x8b && typeof DecompressionStream !== 'undefined') {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
    bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return bytes;
}

async function loadEmbeddedChestnutGLB() {
  const b64El = document.getElementById('chestnut-glb-b64');
  const b64 = b64El ? b64El.textContent.trim() : '';
  if (!b64 || b64 === '__CHESTNUT_GLB_B64__') return buildFallbackCharacter();

  const bytes = await b64ToBytes(b64);
  b64El.textContent = '';
  const view = new DataView(bytes.buffer);
  const c0Len = view.getUint32(12, true);
  const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + c0Len)));
  const binOffset = 20 + c0Len + 8;

  const textures = await Promise.all((gltf.images || []).map((imgDef) => new Promise((resolve) => {
    const bv = gltf.bufferViews[imgDef.bufferView];
    const slice = bytes.subarray(binOffset + (bv.byteOffset || 0), binOffset + (bv.byteOffset || 0) + bv.byteLength);
    const blob = new Blob([slice], { type: imgDef.mimeType || 'image/png' });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      const tex = new THREE.Texture(image);
      tex.flipY = false;
      tex.needsUpdate = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      URL.revokeObjectURL(url);
      resolve(tex);
    };
    image.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    image.src = url;
  })));

  const materials = (gltf.materials || []).map((m) => {
    const texIdx = m.pbrMetallicRoughness && m.pbrMetallicRoughness.baseColorTexture
      ? m.pbrMetallicRoughness.baseColorTexture.index : -1;
    return new THREE.MeshBasicMaterial({ map: texIdx >= 0 ? textures[texIdx] : null, side: THREE.DoubleSide });
  });

  function readAccessor(accIdx) {
    const acc = gltf.accessors[accIdx];
    const bv = gltf.bufferViews[acc.bufferView];
    const start = binOffset + (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const numComp = acc.type === 'VEC3' ? 3 : acc.type === 'VEC2' ? 2 : 1;
    const count = acc.count * numComp;
    if (acc.componentType === 5126) return new Float32Array(bytes.buffer.slice(start, start + count * 4));
    if (acc.componentType === 5123) return new Uint16Array(bytes.buffer.slice(start, start + count * 2));
    return new Uint32Array(bytes.buffer.slice(start, start + count * 4));
  }

  const meshDefs = (gltf.meshes || []).map((mesh) => mesh.primitives.map((prim) => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(readAccessor(prim.attributes.POSITION), 3));
    if (prim.attributes.NORMAL !== undefined) geo.setAttribute('normal', new THREE.BufferAttribute(readAccessor(prim.attributes.NORMAL), 3));
    if (prim.attributes.TEXCOORD_0 !== undefined) geo.setAttribute('uv', new THREE.BufferAttribute(readAccessor(prim.attributes.TEXCOORD_0), 2));
    if (prim.indices !== undefined) geo.setIndex(new THREE.BufferAttribute(readAccessor(prim.indices), 1));
    return { geo, matIdx: prim.material !== undefined ? prim.material : 0 };
  }));

  return function instantiateCharacter() {
    const pivots = {};
    function buildNode(idx) {
      const nd = gltf.nodes[idx];
      const group = new THREE.Group();
      group.name = nd.name || '';
      if (nd.translation) group.position.set(nd.translation[0], nd.translation[1], nd.translation[2]);
      if (nd.rotation) group.quaternion.set(nd.rotation[0], nd.rotation[1], nd.rotation[2], nd.rotation[3]);
      if (nd.scale) group.scale.set(nd.scale[0], nd.scale[1], nd.scale[2]);
      if (nd.mesh !== undefined) {
        for (const p of meshDefs[nd.mesh]) {
          const m = new THREE.Mesh(p.geo, materials[p.matIdx]);
          m.castShadow = true;
          group.add(m);
        }
      }
      if (nd.children) for (const c of nd.children) group.add(buildNode(c));
      if (group.name) pivots[group.name] = group;
      return group;
    }
    const root = new THREE.Group();
    const sceneNodes = gltf.scenes[gltf.scene || 0].nodes || [];
    for (const nIdx of sceneNodes) root.add(buildNode(nIdx));

    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const height = Math.max(0.1, box.max.y - box.min.y);
    const scale = 1.85 / height;
    const wrapper = new THREE.Group();
    root.scale.setScalar(scale);
    root.position.y = -box.min.y * scale;
    wrapper.add(root);
    return { root: wrapper, pivots };
  };
}

// ============================================================================
// [2P] 느와르 고양이 모델 (스키닝 + 내장 애니메이션: Breathe·Trot·Wave·Hop·Curious·Waltz)
// ============================================================================
const NOIR_CLIP_FOR = { idle: 'Breathe', walk: 'Trot', wave: 'Wave', smile: 'Hop', highfive: 'Hop', heart: 'Curious', hug: 'Waltz', pose: 'Waltz' };
async function loadNoirGLB() {
  const el = document.getElementById('noir-glb-b64');
  const b64 = el ? el.textContent.trim() : '';
  if (!b64 || !THREE.GLTFLoader) return null;
  const bytes = await b64ToBytes(b64);
  el.textContent = ''; // 메모리 절약
  const gltf = await new Promise((res, rej) => new THREE.GLTFLoader().parse(bytes.buffer, '', res, rej));
  return function instantiateNoir() {
    const root = gltf.scene;
    const pivots = {};
    root.traverse((o) => {
      if (o.name) pivots[o.name] = o;
      if (o.isMesh) {
        o.castShadow = true;
        o.frustumCulled = false; // 스킨 메시는 움직이면 경계가 어긋나 깜빡일 수 있음
        const m = o.material;
        if (m) {
          m.side = THREE.DoubleSide;
          // 1P 모델과 같은 색 공간으로 맞춤 (sRGB로 두면 화면에서 더 어둡게 보임)
          if (m.map) { m.map.encoding = THREE.LinearEncoding; m.map.needsUpdate = true; }
          m.needsUpdate = true;
        }
      }
    });
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const height = Math.max(0.1, box.max.y - box.min.y);
    const scale = 1.85 / height;
    const wrapper = new THREE.Group();
    root.scale.setScalar(scale);
    root.position.y = -box.min.y * scale;
    wrapper.add(root);
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    gltf.animations.forEach((clip) => { actions[clip.name] = mixer.clipAction(clip); });
    const rootBone = pivots['Root'];
    const rest = rootBone ? rootBone.position.clone() : null;
    return { root: wrapper, pivots, rig: { mixer, actions, base: null, oneShot: null, rootBone, rest } };
  };
}

// 스킨 모델 애니메이션: 걷기/가만히 기본 동작 + 감정표현 한 번 재생
function rigSetBase(rig, name, fade) {
  if (rig.base === name) return;
  const next = rig.actions[name];
  if (!next) return;
  const prev = rig.base ? rig.actions[rig.base] : null;
  next.reset().setEffectiveWeight(1).play();
  if (prev) prev.crossFadeTo(next, fade || 0.25, false);
  rig.base = name;
}
function rigPlayOnce(p, type, dur) {
  const rig = p.rig;
  if (!rig) return;
  const clipName = NOIR_CLIP_FOR[type];
  const act = clipName && rig.actions[clipName];
  if (!act) return;
  if (rig.oneShot && rig.oneShot !== act) rig.oneShot.fadeOut(0.15);
  act.reset();
  act.setLoop(THREE.LoopRepeat, Infinity);
  // 감정표현 길이(dur)에 맞춰 재생 속도를 살짝 조절
  act.timeScale = Math.max(0.8, Math.min(1.8, act.getClip().duration / Math.max(0.6, dur) * 0.6));
  act.setEffectiveWeight(1).fadeIn(0.15).play();
  if (rig.base) rig.actions[rig.base].fadeOut(0.15);
  rig.oneShot = act;
}
function updateRig(p, moving, dt) {
  const rig = p.rig;
  if (!rig) return;
  const carried = p.link && p.link.type === 'carry' && p.link.role === 'carried';
  if (moving && p.anim && !p.anim.lock) p.anim = null; // 걷기 시작하면 감정표현은 멈춤
  if (rig.oneShot && !p.anim) {
    rig.oneShot.fadeOut(0.2);
    rig.oneShot = null;
    const b = rig.base; rig.base = null; rigSetBase(rig, b || 'Breathe', 0.2);
  }
  if (!rig.oneShot) rigSetBase(rig, moving && !carried ? 'Trot' : 'Breathe');
  rig.mixer.update(dt);
  // 애니메이션이 캐릭터를 옆으로 끌고 가지 않도록 루트 뼈의 수평 위치 고정
  if (rig.rootBone && rig.rest) { rig.rootBone.position.x = rig.rest.x; rig.rootBone.position.z = rig.rest.z; }
}

function buildFallbackCharacter() {
  return function instantiateCharacter() {
    const wrapper = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.9, 10), new THREE.MeshLambertMaterial({ color: 0xd8c3a5 }));
    body.position.y = 0.7; body.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), new THREE.MeshLambertMaterial({ color: 0x8b5a3c }));
    head.position.y = 1.4; head.castShadow = true;
    wrapper.add(body, head);
    return { root: wrapper, pivots: {} };
  };
}

