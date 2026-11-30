// ============================================================================
// 5. NDS ROM-INSPIRED PIXEL-ART TEXTURES (bg/ct0..ct2, grd_anm, sky, shadow)
// ============================================================================
let grassMatRef = null;
let cliffTopMatRef = null;
let waterTexRef = null;
let skyDomeMesh = null;
const treeCrownMats = { broad: [], fruit: [], cedar: [], tuft: [] };

function makePixelCanvasTex(size, drawFn, repX, repY) {
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestMipmapLinearFilter;
  tex.repeat.set(repX, repY);
  return tex;
}

const meadowVariants = new Map();
function createACWWGrassTexture(season, pattern) {
  const key = season + '/' + pattern;
  if (meadowVariants.has(key)) return meadowVariants.get(key);
  const image = landscapeImages[season === 3 ? 'powder' : 'meadow'];
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0, size, size);
  if (season === 1 || season === 2) {
    ctx.fillStyle = season === 1 ? 'rgba(55,127,54,.34)' : 'rgba(197,130,55,.56)';
    ctx.fillRect(0, 0, size, size);
  }
  if(season!==3) {
    const palettes=[
      ['#73b449','#a2c941','#8fc441','#b8d342','#57a947','#68b24c','#8fbd36'],
      ['#60ac48','#96c444','#81ba3b','#a9cd45','#48a254','#5caa49','#84b83b'],
      ['#b99043','#d1ab46','#cda044','#ddba55','#a7883e','#b18e42','#c4a347']
    ];
    const palette=palettes[season],random=sceneryRandom(6137);
    ctx.fillStyle=palette[0];ctx.fillRect(0,0,size,size);
    ctx.save();ctx.globalAlpha=.16;ctx.globalCompositeOperation='multiply';ctx.drawImage(image,0,0,size,size);ctx.restore();
    const cell=32;
    for(let j=0;j<8;j++)for(let i=0;i<8;i++){
      const x=(i+.5*(j%2))*cell+random()*5,y=j*cell+random()*5;
      const w=11+random()*5,h=13+random()*7,tilt=random()*9-4;
      ctx.fillStyle=palette[1+Math.floor(random()*6)];
      for(const dx of [-size,0,size])for(const dy of [-size,0,size]){
        const a=x+dx,b=y+dy;ctx.beginPath();
        if(pattern===1)ctx.ellipse(a,b,w*.75,h*.62,0,0,Math.PI*2);
        else if(pattern===2)ctx.rect(a-w*.6,b-h*.58,w*1.2,h*1.1);
        else {ctx.moveTo(a+tilt,b-h*.6);ctx.lineTo(a+w,b+h*.46);ctx.lineTo(a-w,b+h*.53);ctx.closePath();}
        ctx.fill();
      }
    }
    const tex=textureFromImage(canvas,14,11.5);meadowVariants.set(key,tex);return tex;
  }
  const rnd = sceneryRandom(714);
  for (let i = 0; i < 110; i++) {
    const x = rnd()*size, y = rnd()*size, r = 1 + rnd()*2.8;
    ctx.fillStyle = i%3 ? (season === 3 ? 'rgba(248,246,255,.23)' : 'rgba(226,234,151,.31)') :
      (season === 3 ? 'rgba(142,153,191,.20)' : 'rgba(86,122,63,.26)');
    ctx.beginPath();
    if (pattern === 1) ctx.arc(x,y,r,0,Math.PI*2);
    else if (pattern === 2) ctx.rect(x,y,r*1.5,r*1.5);
    else { ctx.moveTo(x-r,y+r*.6); ctx.lineTo(x+.2*r,y-r); ctx.lineTo(x+r,y+r*.8); }
    ctx.fill();
  }
  const tex = textureFromImage(canvas,11,9);
  meadowVariants.set(key,tex);
  return tex;
}
function createDSSandTexture() { return landscapeTexture('beach'); }
function createDirtPathTexture() { return landscapeTexture('loam'); }

let _dirtMat = null;
function dirtPathMat() {
  if (!_dirtMat) _dirtMat = applyCurveShader(new THREE.MeshLambertMaterial({ map: createDirtPathTexture() }));
  return _dirtMat;
}
// 땅에 깔린 판의 UV를 월드 좌표로 (4유닛 = 텍스처 1장) → 길 크기와 상관없이 무늬 크기가 같음
function worldPlanarUV(geo) {
  const pos = geo.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) { uv[i * 2] = pos.getX(i) / 4; uv[i * 2 + 1] = -pos.getZ(i) / 4; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

// 위치·법선·UV만 가진 도형들을 하나로 (텍스처 머티리얼은 정적 배칭에서 빠지므로 직접 합쳐 draw call을 줄임)
function mergeSimpleGeos(geos) {
  const pos = [], nrm = [], uv = [];
  geos.forEach((g0) => {
    const g = g0.index ? g0.toNonIndexed() : g0;
    pos.push(...g.attributes.position.array);
    nrm.push(...g.attributes.normal.array);
    uv.push(...g.attributes.uv.array);
    if (g !== g0) g.dispose();
    g0.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}
const DIRT_GEOS = []; // 흙길 조각을 모았다가 월드를 다 만든 뒤 한 메시로 합침
function flushDirtPaths() {
  if (!DIRT_GEOS.length) return;
  DIRT_GEOS.splice(0).forEach(g=>g.dispose());
  paintIslandPaths();
}

function createCobbleTexture() { return landscapeTexture('fieldstone',3.5,3.1); }
function createCliffTexture() { return landscapeTexture('bluff'); }

function createWaterfallTexture() {
  const tex = makePixelCanvasTex(32, (ctx, S) => {
    ctx.fillStyle = '#6cc6ee';
    ctx.fillRect(0, 0, S, S);
    const cols = ['#9bdcf7', '#e8f8ff', '#4fb3e3'];
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = cols[i % 3];
      const x = (i * 11) % S, y = (i * 17) % S, h = 6 + (i % 4) * 4;
      ctx.fillRect(x, y, 2, h);
      if (y + h > S) ctx.fillRect(x, 0, 2, y + h - S);
    }
  }, 2, 2);
  return tex;
}

// 박스/임의 지오메트리를 월드 좌표에 놓고 하나로 합친 뒤, 면 방향에 따라 월드 좌표 UV를 다시 계산
function mergeWorldGeos(entries, uvScale) {
  const pos = [], nrm = [], uv = [];
  entries.forEach(({ geo, matrix }) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.applyMatrix4(matrix);
    const p = g.attributes.position.array, n = g.attributes.normal.array;
    for (let i = 0; i < p.length; i += 3) {
      pos.push(p[i], p[i + 1], p[i + 2]);
      nrm.push(n[i], n[i + 1], n[i + 2]);
      const ax = Math.abs(n[i]), ay = Math.abs(n[i + 1]), az = Math.abs(n[i + 2]);
      if (ay >= ax && ay >= az) uv.push(p[i] * uvScale, p[i + 2] * uvScale);
      else if (ax >= az) uv.push(p[i + 2] * uvScale, p[i + 1] * uvScale);
      else uv.push(p[i] * uvScale, p[i + 1] * uvScale);
    }
    g.dispose(); if (g !== geo) geo.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  out.computeBoundingSphere();
  return out;
}

// [지형] 언덕 몸통/윗면은 바깥 절벽과 같은 병합 메시에 넣고, 비탈길은 쐐기 모양으로 만든다
function buildTerraces(addCliffBlock, cliffBodies, rnd, _m) {
  TERRACES.forEach((t) => {
    const w = t.x1 - t.x0, d = t.z1 - t.z0;
    addCliffBlock((t.x0 + t.x1) / 2, (t.z0 + t.z1) / 2, w, t.h, d, true);
    // 마을 쪽으로 드러난 면(남쪽·동/서쪽)에 바위 덩어리를 붙여 절벽 느낌
    const faces = [];
    if (t.z1 < 23) faces.push({ axis: 'x', fixed: t.z1, from: t.x0, to: t.x1, dir: 1 });
    if (t.x1 < 37) faces.push({ axis: 'z', fixed: t.x1, from: t.z0, to: t.z1, dir: 1 });
    if (t.x0 > -37) faces.push({ axis: 'z', fixed: t.x0, from: t.z0, to: t.z1, dir: -1 });
    if (t.z0 > -35) faces.push({ axis: 'x', fixed: t.z0, from: t.x0, to: t.x1, dir: -1 });
    faces.forEach((f) => {
      let s = f.from + 0.4;
      while (s < f.to - 0.4) {
        const len = 1.2 + rnd() * 2.0;
        const c = Math.min(f.to - 0.4, s + len / 2);
        const depth = 0.12 + rnd() * 0.16;
        const bh = t.h * (0.5 + rnd() * 0.4);
        const off = f.fixed + f.dir * depth / 2;
        const bx = f.axis === 'x' ? c : off, bz = f.axis === 'x' ? off : c;
        // 비탈길·다른 언덕 안쪽에 묻히는 위치는 건너뜀
        const probeX = f.axis === 'x' ? c : f.fixed + f.dir * 0.3;
        const probeZ = f.axis === 'x' ? f.fixed + f.dir * 0.3 : c;
        if (!rampAt(probeX, probeZ) && !rampAt(bx, bz) && terrainHeight(probeX, probeZ) < t.h - 0.5) {
          const geo = f.axis === 'x' ? new THREE.BoxGeometry(len, bh, depth) : new THREE.BoxGeometry(depth, bh, len, 1, 1, Math.ceil(len / 1.5));
          const baseY = terrainHeight(probeX, probeZ);
          cliffBodies.push({ geo, matrix: _m.clone().makeTranslation(bx, baseY + bh / 2 - 0.3, bz) });
        }
        s += len * (0.8 + rnd() * 0.3);
      }
    });
  });

  // 비탈길: 흙길 색 쐐기 + 양옆 낮은 돌 경계석
  const rampMat = makeMat(0xd6bd8e);
  const edgeMat = makeMat(0xb9ad94);
  RAMPS.forEach((r) => {
    const hi = Math.max(r.hFrom, r.hTo);
    const downAtZ0 = r.hFrom < r.hTo; // z0 쪽이 낮은가
    const x0 = r.x0, x1 = r.x1, za = r.z0, zb = r.z1;
    const yA = downAtZ0 ? Math.min(r.hFrom, r.hTo) : hi, yB = downAtZ0 ? hi : Math.min(r.hFrom, r.hTo);
    const base = Math.min(r.hFrom, r.hTo) - 0.4;
    // 쐐기: 윗면(경사) + 양옆 + 앞/뒤
    const v = [
      [x0, yA + 0.02, za], [x1, yA + 0.02, za], [x1, yB + 0.02, zb], [x0, yB + 0.02, zb], // top
      [x0, base, za], [x1, base, za], [x1, base, zb], [x0, base, zb]                      // bottom
    ];
    const quads = [[0, 3, 2, 1], [0, 1, 5, 4], [3, 7, 6, 2], [0, 4, 7, 3], [1, 2, 6, 5]];
    const pos = [];
    quads.forEach(([a, b, c, d]) => { [a, b, c, a, c, d].forEach((i) => pos.push(...v[i])); });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.computeVertexNormals();
    const ramp = new THREE.Mesh(geo, rampMat);
    ramp.receiveShadow = true;
    scene.add(ramp);
    // 계단 줄무늬 (레트로 느낌)
    const steps = 5;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const y = yA + (yB - yA) * t + 0.04;
      const st = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 0.3, 0.05, 0.12), edgeMat);
      st.position.set((x0 + x1) / 2, y, za + (zb - za) * t);
      scene.add(st);
    }
    // 양옆 경계석
    [x0 - 0.12, x1 + 0.12].forEach((ex) => {
      const len = Math.hypot(zb - za, yB - yA);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, len), edgeMat);
      rail.position.set(ex, (yA + yB) / 2 + 0.12, (za + zb) / 2);
      rail.rotation.x = -Math.atan2(yB - yA, zb - za);
      rail.castShadow = true;
      scene.add(rail);
    });
  });
}

function createCliffFootShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 32;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 32);
  g.addColorStop(0, 'rgba(30, 45, 20, 0.38)');
  g.addColorStop(1, 'rgba(30, 45, 20, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 32);
  return new THREE.CanvasTexture(c);
}

function createBlobShadowTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 28);
  g.addColorStop(0, 'rgba(26, 48, 22, 0.42)');
  g.addColorStop(0.65, 'rgba(26, 48, 22, 0.22)');
  g.addColorStop(1, 'rgba(26, 48, 22, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

let blobShadowTex = null;
function addBlobShadow(parent, radius) {
  if (!blobShadowTex) blobShadowTex = createBlobShadowTexture();
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radius * 2, radius * 2),
    applyCurveShader(new THREE.MeshBasicMaterial({ map: blobShadowTex, transparent: true, depthWrite: false }))
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.035;
  parent.add(m);
  return m;
}

