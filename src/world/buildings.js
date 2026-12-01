
function buildPier(x, zStart, zEnd) {
  const g = new THREE.Group();
  const wood = surface('boards',0xe6c9ab,1,2);
  const plankAlt = makeMat(0x9e6937);
  const darkWood = makeMat(0x7e5028);
  const len = zEnd - zStart;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.22, len, 1, 1, Math.ceil(len / 1.5)), wood);
  deck.position.set(x, -0.1, zStart + len / 2);
  deck.receiveShadow = true; deck.castShadow = true;
  g.add(deck);
  for (let pz = zStart + 0.35; pz < zEnd; pz += 0.65) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.03, 0.07), plankAlt);
    seam.position.set(x, 0.02, pz);
    g.add(seam);
  }
  for (let pz = zStart + 0.5; pz <= zEnd; pz += 1.6) {
    [-1.3, 1.3].forEach((ox) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.35, 7), darkWood);
      post.position.set(x + ox, -0.32, pz);
      g.add(post);
    });
  }
  const postTop = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 1.15, 7), darkWood);
  postTop.position.set(x + 1.25, 0.48, zEnd - 0.35);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), makeMat(0xffe799));
  bulb.position.set(x + 1.25, 1.1, zEnd - 0.35);
  const pt = new THREE.PointLight(0xffd275, 0, 8);
  pt.position.set(x + 1.25, 1.25, zEnd - 0.35);
  scene.add(pt);
  state.nightLights.push(pt);
  g.add(postTop, bulb);
  scene.add(g);
}

function buildBeachUmbrella(x, z) {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.3, 6), makeMat(0xe8dec8));
  pole.position.y = 1.15; pole.rotation.z = 0.08;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.55, 8), makeMat(0xe85d56));
  canopy.position.set(-0.08, 2.25, 0); canopy.rotation.z = 0.08; canopy.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.ConeGeometry(1.47, 0.35, 4), makeMat(0xfff9e6));
  stripe.position.set(-0.08, 2.36, 0); stripe.rotation.z = 0.08;
  const towel = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.04, 1.75), makeMat(0x5bc0eb));
  towel.position.set(0.85, 0.03, 0.35);
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.12, 0.35), makeMat(0xfff8e6));
  pillow.position.set(0.85, 0.09, -0.3);
  g.add(pole, canopy, stripe, towel, pillow);
  g.position.set(x, groundHeightAt(x, z), z);
  scene.add(g);
  circleColliders.push({ x, z, r: 0.45 });
}

// 마을 북쪽 숲길 관문: 돌을 쌓은 기둥 + 통나무 들보 + 낮은 맞배지붕 + 매달린 나무 간판 + 등불 + 덩굴
function buildTownGate(x, z) {
  const g = new THREE.Group();
  const M = (c) => makeMat(c);
  const add = (geo, mat, px, py, pz, shadow) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); if (shadow) m.castShadow = true; g.add(m); return m; };
  const wood = M(0x7a4f2c), woodLight = M(0xd9b07a), stoneA = M(0xbdb39c), stoneB = M(0xd6cdb8), stoneTop = M(0xe4dccb);
  const leafA = M(0x6fa05a), leafB = M(0x86b86a), leafC = M(0x5a8a4c);
  const PX = 3.3;

  [-PX, PX].forEach((px, side) => {
    // 받침돌 + 돌 4단 (살짝 어긋나게 쌓아 손으로 쌓은 느낌)
    add(new THREE.BoxGeometry(2.3, 0.45, 2.3), stoneTop, px, 0.225, 0, true);
    for (let i = 0; i < 4; i++) {
      const w = i % 2 ? 1.72 : 1.9;
      const m = add(new THREE.BoxGeometry(w, 0.84, w), i % 2 ? stoneB : stoneA, px + (i % 2 ? 0.04 : -0.03) * (side ? -1 : 1), 0.45 + 0.42 + i * 0.85, 0, true);
      m.rotation.y = (i % 2 ? 0.05 : -0.04) * (side ? -1 : 1);
    }
    add(new THREE.BoxGeometry(2.15, 0.28, 2.15), stoneTop, px, 3.99, 0, true);
    // 기둥 위 이끼
    [[-0.5, 0.35, 0.42], [0.45, -0.4, 0.36], [0.05, 0.55, 0.3]].forEach(([dx, dz, r], k) => {
      const t = add(new THREE.IcosahedronGeometry(r, 0), k % 2 ? leafB : leafA, px + dx, 4.15, dz);
      t.scale.set(1.3, 0.55, 1.2);
    });
    // 등불 (기둥 앞면)
    add(new THREE.BoxGeometry(0.5, 0.08, 0.5), wood, px, 3.28, 1.18);
    add(new THREE.BoxGeometry(0.5, 0.08, 0.5), wood, px, 2.62, 1.18);
    add(new THREE.BoxGeometry(0.34, 0.56, 0.34), M(0xffe28a), px, 2.95, 1.18);
    [[-0.21, -0.21], [0.21, -0.21], [-0.21, 0.21], [0.21, 0.21]].forEach(([dx, dz]) => add(new THREE.BoxGeometry(0.06, 0.62, 0.06), wood, px + dx, 2.95, 1.18 + dz));
    const lc = add(new THREE.ConeGeometry(0.42, 0.28, 4), wood, px, 3.45, 1.18); lc.rotation.y = Math.PI / 4;
    add(new THREE.BoxGeometry(0.12, 0.12, 0.36), wood, px, 3.28, 1.0);
    const pt = new THREE.PointLight(0xffd275, 0, 9);
    pt.position.set(x + px, 2.95, z + 1.5);
    scene.add(pt);
    state.nightLights.push(pt);
    // 기둥 아래 덤불 + 꽃
    const bx = px + (side ? 1.45 : -1.45);
    [[0, 0.5, 0.62, leafA], [side ? 0.45 : -0.45, 0.05, 0.5, leafC], [side ? -0.1 : 0.1, 0.95, 0.42, leafB]].forEach(([dx, dz, r, mt]) => {
      const bsh = add(new THREE.IcosahedronGeometry(r, 1), mt, bx + dx, r * 0.6, dz, true); bsh.scale.set(1, 0.8, 1);
    });
    [[0.25, 0.9, 0xff9fb8], [-0.2, 0.55, 0xffffff], [0.05, 1.25, 0xffd36b], [side ? 0.55 : -0.55, 0.35, 0xff9fb8]].forEach(([dx, dz, c]) => add(new THREE.SphereGeometry(0.1, 6, 5), M(c), bx + dx, 0.78, dz));
  });

  // 통나무 들보 (양 끝 나이테)
  const log = add(new THREE.CylinderGeometry(0.32, 0.32, 9.8, 10), wood, 0, 4.45, 0, true);
  log.rotation.z = Math.PI / 2;
  [-4.92, 4.92].forEach((ex) => { const d = add(new THREE.CylinderGeometry(0.29, 0.29, 0.04, 10), woodLight, ex, 4.45, 0); d.rotation.z = Math.PI / 2; });

  // 낮은 맞배지붕 (줄무늬 기와) + 용마루
  const roofM = M(0x5d8c57), stripeM = M(0x4c7a49);
  [-1, 1].forEach((sd) => {
    const slope = new THREE.Group();
    const sl = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.18, 1.62), roofM); sl.castShadow = true; slope.add(sl);
    [-0.5, 0, 0.5].forEach((o) => { const st = new THREE.Mesh(new THREE.BoxGeometry(10.62, 0.06, 0.12), stripeM); st.position.set(0, 0.1, o); slope.add(st); });
    slope.position.set(0, 5.0, sd * 0.68);
    slope.rotation.x = sd * 0.5;
    g.add(slope);
  });
  const ridge = add(new THREE.CylinderGeometry(0.15, 0.15, 10.9, 8), wood, 0, 5.38, 0); ridge.rotation.z = Math.PI / 2;
  // 지붕 받침 짧은 기둥
  [-PX, PX].forEach((px) => add(new THREE.BoxGeometry(0.28, 0.55, 0.28), wood, px, 4.85, 0));

  // 들보에서 늘어진 덩굴
  [[-2.4, 3], [2.3, 4], [-0.9, 2]].forEach(([vx, n], k) => {
    for (let i = 0; i < n; i++) {
      const lf = add(new THREE.IcosahedronGeometry(0.17 - i * 0.02, 0), i % 2 ? leafB : leafA, vx + Math.sin(i * 1.7 + k) * 0.08, 4.18 - i * 0.24, 0.3);
      lf.scale.set(1.2, 0.9, 0.8);
    }
    add(new THREE.SphereGeometry(0.07, 6, 5), M(k === 1 ? 0xffffff : 0xff9fb8), vx + 0.12, 4.05 - n * 0.12, 0.42);
  });

  // 매달린 간판 "숲길"
  const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96;
  const c2 = cv.getContext('2d');
  c2.fillStyle = '#b98252'; c2.fillRect(0, 0, 256, 96);
  c2.fillStyle = '#a5703f'; for (let yy = 14; yy < 96; yy += 22) c2.fillRect(0, yy, 256, 3);
  c2.strokeStyle = '#6e4526'; c2.lineWidth = 8; c2.strokeRect(4, 4, 248, 88);
  c2.fillStyle = '#4f8a46'; // 잎사귀 두 장
  [[46, 48, -0.6], [212, 48, 0.6]].forEach(([lx, ly, rt]) => { c2.save(); c2.translate(lx, ly); c2.rotate(rt); c2.beginPath(); c2.ellipse(0, 0, 11, 20, 0, 0, Math.PI * 2); c2.fill(); c2.restore(); });
  c2.fillStyle = '#fff6e2'; c2.font = 'bold 50px sans-serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle';
  c2.fillText('숲 길', 128, 52);
  const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter;
  add(new THREE.BoxGeometry(2.5, 0.92, 0.12), wood, 0, 3.55, 0.12, true);
  add(new THREE.PlaneGeometry(2.36, 0.82), applyCurveShader(new THREE.MeshLambertMaterial({ map: tex })), 0, 3.55, 0.185);
  [-0.85, 0.85].forEach((rx) => add(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 5), M(0xe8d8b0), rx, 4.08, 0.12));

  g.position.set(x, 0, z);
  scene.add(g);
}

// Arch profile shared by the visible stonework and walking surface.
function bridgeDeckHeight(t) {
  return .035 + .88 * Math.cos(Math.min(1,Math.abs(t)) * Math.PI/2);
}

function buildBridge(x,z,w,l) {
  const group=new THREE.Group(),half=w/2,depth=l/2,n=20;
  const top=surface('bridge-slate',0xf7f7eb),edge=surface('bridge-slate',0xcbd6dd);
  const pos=[],uv=[];
  function quad(a,b,c,d) {
    for(const v of [a,b,c,a,c,d]) {pos.push(v[0],v[1],v[2]);uv.push(v[3],v[4]);}
  }
  for(let i=0;i<n;i++){
    const a=-half+w*i/n,b=-half+w*(i+1)/n,h0=bridgeDeckHeight(a/half),h1=bridgeDeckHeight(b/half);
    quad([a,h0,-depth,i/n*2.2,0],[a,h0,depth,i/n*2.2,1.1],[b,h1,depth,(i+1)/n*2.2,1.1],[b,h1,-depth,(i+1)/n*2.2,0]);
  }
  const deck=new THREE.BufferGeometry();
  deck.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  deck.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  deck.computeVertexNormals();sceneryMesh(group,deck,top,0,0,0);
  const lower=t=>-.77+1.28*Math.sqrt(Math.max(0,1-t*t));
  const sides=[],sideUv=[];
  for(const sd of [-1,1]) {
    for(let i=0;i<n;i++){
      const a=-1+i*2/n,b=-1+(i+1)*2/n;
      const face=[[a,lower(a)],[b,lower(b)],[b,bridgeDeckHeight(b)],[a,bridgeDeckHeight(a)]];
      for(const k of (sd>0?[0,1,2,0,2,3]:[0,2,1,0,3,2])){
        const [t,h]=face[k];sides.push(t*half,h,sd*depth);sideUv.push(t*1.2,h*.55);
      }
    }
    for(let i=0;i<13;i++){
      const a=-half+i*w/13,b=a+w/13;
      const ha=bridgeDeckHeight(a/half),hb=bridgeDeckHeight(b/half);
      const mat=surface('granite',[0xc0cdd7,0xcad4dc,0xd0dadd][i%3]);
      const width=Math.hypot(b-a,hb-ha)-.018;
      const block=new THREE.BoxGeometry(width,.255,.315,1,2,1);
      const v=block.attributes.position;
      for(let k=0;k<v.count;k++) if(v.getY(k)>.1) v.setXYZ(k,v.getX(k)*.92,.1275,v.getZ(k)*.74);
      block.computeVertexNormals();
      const cap=sceneryMesh(group,block,mat,(a+b)/2,(ha+hb)/2+.115,sd*(depth-.13));
      cap.rotation.z=Math.atan2(hb-ha,b-a);
    }
  }
  const fascia=new THREE.BufferGeometry();
  fascia.setAttribute('position',new THREE.Float32BufferAttribute(sides,3));fascia.setAttribute('uv',new THREE.Float32BufferAttribute(sideUv,2));
  fascia.computeVertexNormals();sceneryMesh(group,fascia,edge,0,0,0);
  group.position.set(x,0,z);scene.add(group);
}

function buildPlazaLamp(x, z) {
  const g = new THREE.Group();
  const iron = makeMat(0x2f3840);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.35, 8), iron);
  base.position.y = 0.18;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 2.5, 8), iron);
  post.position.y = 1.45; post.castShadow = true;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), makeMat(0xfff1a8));
  bulb.position.y = 2.82;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.36, 0.25, 6), iron);
  cap.position.y = 3.1;
  g.add(base, post, bulb, cap);
  g.position.set(x, 0, z);
  scene.add(g);
  const pt = new THREE.PointLight(0xffd275, 0, 9);
  pt.position.set(x, 2.8, z);
  scene.add(pt);
  state.nightLights.push(pt);
  circleColliders.push({ x, z, r: 0.35 });
}

// 분수대·게시판은 world/plaza.js

function buildHouse(x, z, roofColor, wallColor) {
  const g = new THREE.Group();
  const stone = makeMat(0xb8ad97);
  const wood = surface('bark',0xbda186);

  const foundation = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.42, 5.0), stone);
  foundation.position.y = 0.21; foundation.receiveShadow = true;

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.1, 4.6), surface('siding',wallColor));
  body.position.y = 1.9; body.castShadow = true; body.receiveShadow = true;

  // Corner timber posts
  [[-2.78, 2.28], [2.78, 2.28], [-2.78, -2.28], [2.78, -2.28]].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.15, 0.24), wood);
    post.position.set(cx, 1.9, cz);
    g.add(post);
  });

  const roofMat = makeMatUnique(roofColor,{map:landscapeTexture('shingles',1.2,.85),side:THREE.DoubleSide});
  const roof = new THREE.Mesh(cottageRoof(3.41,2.9,2.56),roofMat);
  roof.position.y=3.35; roof.castShadow=roof.receiveShadow=true;
  cottageGable(g,2.32);cottageGable(g,-2.32);
  const snowRoof=sceneryMesh(g,cottageRoof(3.35,2.87,2.54),snowSurface(),0,3.49,0);
  snowRoof.material.side=THREE.DoubleSide;
  const ridge=sceneryMesh(g,new THREE.CylinderGeometry(.12,.12,5.9,9),surface('bark',0xb5987d),0,5.94,0);
  ridge.rotation.x=Math.PI/2;
  const chimney = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.9, 0.8), makeMat(0xa55b4b));
  chimney.position.set(1.65, 4.8, -0.7); chimney.castShadow = true;
  const chimCap = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.18, 0.98), stone);
  chimCap.position.set(1.65, 5.75, -0.7);
  state.smokePuffs.push({ baseX: x + 1.65, baseY: 5.95, baseZ: z - 0.7, phase: Math.random() * 6 });

  // Porch awning + Door
  const awning = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.95), roofMat);
  awning.position.set(0, 2.68, 2.68); awning.rotation.x = 0.22; awning.castShadow = true;
  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(1.38, 2.1, 0.14), makeMat(0x5d391e));
  doorFrame.position.set(0, 1.42, 2.31);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.9, 0.18), makeMat(0x88572e));
  door.position.set(0, 1.36, 2.33);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), makeMat(0xf5c84c));
  knob.position.set(0.38, 1.28, 2.45);
  const doorstep = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 0.95), makeMat(0xd5cbb6));
  doorstep.position.set(0, 0.11, 2.7);

  // Multi-pane Windows with Flower Boxes
  const winMat = applyCurveShader(new THREE.MeshBasicMaterial({color:0xffd581}));
  [-1.72, 1.72].forEach((wx) => {
    const wf = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.18, 0.12), wood);
    wf.position.set(wx, 2.02, 2.31);
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.94, 0.16), winMat);
    win.position.set(wx, 2.02, 2.33);
    const mullH = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.2), wood);
    mullH.position.set(wx, 2.02, 2.35);
    const mullV = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.96, 0.2), wood);
    mullV.position.set(wx, 2.02, 2.35);
    const box = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.26, 0.34), makeMat(0xc86d4b));
    box.position.set(wx, 1.32, 2.46);
    const f1 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), makeMat(0xff7eb3));
    f1.position.set(wx - 0.25, 1.52, 2.48);
    const f2 = new THREE.Mesh(new THREE.SphereGeometry(0.14, 6, 6), makeMat(0xffe066));
    f2.position.set(wx + 0.22, 1.52, 2.48);
    g.add(wf, win, mullH, mullV, box, f1, f2);
  });

  // Mailbox
  const mbPost = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.1, 0.16), wood);
  mbPost.position.set(2.65, 0.55, 2.95);
  const mbBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.42, 0.72), roofMat);
  mbBox.position.set(2.65, 1.2, 2.95);

  const pt = new THREE.PointLight(0xffd275, 0, 10);
  pt.position.set(x, 2.3, z + 3.2);
  scene.add(pt);
  state.nightLights.push(pt);

  g.add(foundation, body, roof, chimney, chimCap, awning, doorFrame, door, knob, doorstep, mbPost, mbBox);
  g.position.set(x, 0, z);
  scene.add(g);
  return { group: g, roof, awning, mbBox };
}

function buildShop(x, z) {
  const g = new THREE.Group();
  const wood = makeMat(0x744723);
  const base = new THREE.Mesh(new THREE.BoxGeometry(6.9, 0.38, 5.3), makeMat(0xb8ad97));
  base.position.y = 0.19;
  const body = new THREE.Mesh(new THREE.BoxGeometry(6.5, 3.35, 4.9), surface('siding',0xf5dda9));
  body.position.y = 1.95; body.castShadow = true; body.receiveShadow = true;

  // Timber frame beams
  [[-3.22, 2.42], [3.22, 2.42], [-3.22, -2.42], [3.22, -2.42]].forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.26, 3.4, 0.26), wood);
    post.position.set(cx, 1.95, cz);
    g.add(post);
  });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(7.25, 0.85, 5.65), surface('shingles',0x689e8a));
  roof.position.y = 3.98; roof.castShadow = true;
  const roofTop = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.5, 4.6), surface('shingles',0x78a48c));
  roofTop.position.y = 4.55; roofTop.castShadow = true;

  for (let i = -2; i <= 2; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.18, 0.18, 1.5),
      makeMat(i % 2 === 0 ? 0x4ca657 : 0xfff8e6)
    );
    stripe.position.set(i * 1.2, 2.82, 2.95);
    stripe.rotation.x = 0.28;
    g.add(stripe);
  }

  const snowTop=sceneryMesh(g,new THREE.BoxGeometry(6.23,.15,4.65),snowSurface(),0,4.85,0);
  const sign = new THREE.Mesh(new THREE.BoxGeometry(3.0, 1.0, 0.22), makeMat(0xfff4d2));
  sign.position.set(0, 4.78, 2.5);
  const leafBadge = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), makeMat(0x4fa85b));
  leafBadge.scale.set(1.25, 0.9, 0.4);
  leafBadge.position.set(0, 4.78, 2.66);

  const door = new THREE.Mesh(new THREE.BoxGeometry(1.48, 2.1, 0.16), wood);
  door.position.set(0, 1.24, 2.46);
  const doorstep = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.18, 0.85), makeMat(0xd6ccb6));
  doorstep.position.set(0, 0.09, 2.8);

  // Display windows & crates with colorful produce
  [-2.15, 2.15].forEach((cx, i) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.1, 0.14), makeMat(0xfff1a8));
    win.position.set(cx, 1.95, 2.46);
    const crate = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.72, 0.95), makeMat(0xb67d43));
    crate.position.set(cx, 0.36, 3.05); crate.castShadow = true;
    const item = new THREE.Mesh(new THREE.SphereGeometry(0.24, 7, 7), makeMat(i === 0 ? 0xf25c54 : 0x56b963));
    item.position.set(cx - 0.18, 0.86, 3.05);
    const item2 = new THREE.Mesh(new THREE.SphereGeometry(0.22, 7, 7), makeMat(i === 0 ? 0xf5b83d : 0xff7eb3));
    item2.position.set(cx + 0.2, 0.84, 3.02);
    g.add(win, crate, item, item2);
  });

  const pt = new THREE.PointLight(0xffd275, 0, 11);
  pt.position.set(x, 2.75, z + 3.5);
  scene.add(pt);
  state.nightLights.push(pt);

  g.add(base, body, roof, roofTop, sign, leafBadge, door, doorstep);
  g.position.set(x, 0, z);
  scene.add(g);
}

function buildMuseum(x, z) {
  const g = new THREE.Group();
  const brickMat = surface('bluff',0xe0ada0,2,1);     // m_ms_ww: warm ACWW museum brick
  const stoneMat = makeMat(0xf0e8d5);     // m_ms_pl / m_ms_pd: cream limestone
  const plinthMat = makeMat(0xd4cbb5);    // m_ms_sd: stone foundation & stairs
  const domeMat = makeMat(0x2f7d73);      // m_ms_rf: copper-teal dome & side roofs
  const domeTrim = makeMat(0x245e57);
  const goldMat = makeMat(0xeab53f);      // m_ms_sgn: owl/fossil crest & finial

  const base = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.5, 6.8), plinthMat);
  base.position.y = 0.25; base.receiveShadow = true;
  const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 1.45), plinthMat);
  step1.position.set(0, 0.09, 3.65); step1.receiveShadow = true;
  const step2 = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.34, 0.85), plinthMat);
  step2.position.set(0, 0.17, 3.35);

  const body = new THREE.Mesh(new THREE.BoxGeometry(5.6, 4.0, 5.8), brickMat);
  body.position.y = 2.5; body.castShadow = true; body.receiveShadow = true;
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.25, 5.2), brickMat);
  wingL.position.set(-3.45, 2.12, -0.1); wingL.castShadow = true; wingL.receiveShadow = true;
  const wingR = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.25, 5.2), brickMat);
  wingR.position.set(3.45, 2.12, -0.1); wingR.castShadow = true; wingR.receiveShadow = true;

  const wRoofL = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.35, 5.55), domeMat);
  wRoofL.position.set(-3.45, 3.9, -0.1); wRoofL.castShadow = true;
  const wRoofR = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.35, 5.55), domeMat);
  wRoofR.position.set(3.45, 3.9, -0.1); wRoofR.castShadow = true;

  [-2.15, -1.25, 1.25, 2.15].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 3.55, 10), stoneMat);
    col.position.set(cx, 2.28, 3.12); col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.22, 0.62), plinthMat);
    cap.position.set(cx, 4.08, 3.12);
    g.add(col, cap);
  });
  const cornice = new THREE.Mesh(new THREE.BoxGeometry(6.1, 0.38, 6.4), stoneMat);
  cornice.position.set(0, 4.65, 0.2); cornice.castShadow = true;

  const ped = new THREE.Mesh(new THREE.ConeGeometry(3.15, 1.45, 3), stoneMat);
  ped.rotation.y = Math.PI;
  ped.scale.set(1.05, 1.0, 0.32);
  ped.position.set(0, 5.32, 3.15); ped.castShadow = true;

  const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.55, 2.7, 0.65, 16), stoneMat);
  drum.position.set(0, 5.05, -0.2);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.6, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.scale.set(1.08, 0.92, 1.02);
  dome.position.set(0, 5.32, -0.2); dome.castShadow = true;
  const domeRing = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.1, 8, 20), domeTrim);
  domeRing.rotation.x = Math.PI / 2;
  domeRing.position.set(0, 5.34, -0.2);
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.9, 8), goldMat);
  spire.position.set(0, 8.05, -0.2);

  const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(2.05, 2.55, 0.22), stoneMat);
  doorFrame.position.set(0, 1.75, 2.86);
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.72, 2.32, 0.25), makeMat(0x5a3e2b));
  door.position.set(0, 1.66, 2.89);
  const signBoard = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.18, 14), goldMat);
  signBoard.rotation.x = Math.PI / 2;
  signBoard.position.set(0, 3.85, 3.22);
  const signCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.21, 14), domeMat);
  signCenter.rotation.x = Math.PI / 2;
  signCenter.position.set(0, 3.85, 3.22);

  [-3.45, 3.45].forEach((wx) => {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.18), makeMat(0xfff1b8));
    win.position.set(wx, 2.35, 2.52);
    g.add(win);
  });

  const pt = new THREE.PointLight(0xffe6a3, 0, 14);
  pt.position.set(x, 3.4, z + 4.2);
  scene.add(pt);
  state.nightLights.push(pt);

  g.add(base, step1, step2, body, wingL, wingR, wRoofL, wRoofR, cornice, ped, drum, dome, domeRing, spire, doorFrame, door, signBoard, signCenter);
  g.position.set(x, 0, z);
  scene.add(g);
}
