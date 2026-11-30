// ============================================================================
// 5. 텍스처 — 바닥·나무껍질은 손으로 칠한 듯한 부드러운 캔버스 텍스처 (그래픽 2차)
//    절벽·폭포는 DS풍 픽셀 텍스처 그대로
// ============================================================================
let grassMatRef = null;
let cliffTopMatRef = null;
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

// ---------------------------------------------------------------- 부드러운 칠 도구
function makeSoftCanvasTex(w, h, drawFn, repX, repY) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  ctx.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  if (renderer) tex.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  tex.repeat.set(repX, repY);
  return tex;
}
function seededRnd(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}
function shadeHex(hex, dl) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, dl);
  return '#' + c.getHexString();
}
// 이음매 없이 반복되는 부드러운 노이즈 (0~1). octaves = [[가로 칸 수, 세로 칸 수, 세기], ...]
function tileNoise(w, h, octaves, rnd) {
  const out = new Float32Array(w * h);
  let total = 0;
  octaves.forEach(([cx, cy, amp]) => {
    const g = new Float32Array(cx * cy);
    for (let i = 0; i < g.length; i++) g[i] = rnd();
    for (let y = 0; y < h; y++) {
      const fy = (y / h) * cy, iy = Math.floor(fy), t0 = fy - iy, ty = t0 * t0 * (3 - 2 * t0);
      const y0 = (iy % cy) * cx, y1 = ((iy + 1) % cy) * cx;
      for (let x = 0; x < w; x++) {
        const fx = (x / w) * cx, ix = Math.floor(fx), s0 = fx - ix, tx = s0 * s0 * (3 - 2 * s0);
        const x0 = ix % cx, x1 = (ix + 1) % cx;
        const a = g[y0 + x0], b = g[y0 + x1], c = g[y1 + x0], d = g[y1 + x1];
        out[y * w + x] += amp * ((a + (b - a) * tx) * (1 - ty) + (c + (d - c) * tx) * ty);
      }
    }
    total += amp;
  });
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}
// 노이즈 값으로 두 색 사이를 칠한다 (contrast가 클수록 얼룩이 또렷)
function paintNoise(ctx, w, h, n, c0, c1, contrast) {
  const img = ctx.createImageData(w, h), d = img.data;
  const a = new THREE.Color(c0), b = new THREE.Color(c1), k = contrast || 1;
  for (let i = 0; i < w * h; i++) {
    const t = Math.max(0, Math.min(1, 0.5 + (n[i] - 0.5) * k));
    d[i * 4] = (a.r + (b.r - a.r) * t) * 255;
    d[i * 4 + 1] = (a.g + (b.g - a.g) * t) * 255;
    d[i * 4 + 2] = (a.b + (b.b - a.b) * t) * 255;
    d[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
}
// 가장자리에 걸친 무늬도 반대편에 이어 그려서 이음매 없이 반복되게
function drawWrapped(w, h, x, y, r, fn) {
  for (const ox of [-w, 0, w]) {
    for (const oy of [-h, 0, h]) {
      const px = x + ox, py = y + oy;
      if (px < -r || px > w + r || py < -r || py > h + r) continue;
      fn(px, py);
    }
  }
}
function ellipsePath(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}
function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function grassShapePath(ctx, pat, x, y, sc) {
  ctx.beginPath();
  if (pat === 'tri') {
    ctx.moveTo(x, y - 6 * sc); ctx.lineTo(x + 6 * sc, y + 5 * sc); ctx.lineTo(x - 6 * sc, y + 5 * sc); ctx.closePath();
  } else if (pat === 'circle') {
    ctx.arc(x, y, 5.5 * sc, 0, Math.PI * 2);
  } else {
    roundRectPath(ctx, x - 5 * sc, y - 5 * sc, 10 * sc, 10 * sc, 2 * sc);
  }
}

// ---------------------------------------------------------------- 잔디 / 눈 덮인 땅
// 동물의숲처럼 얼룩진 바탕 + 은은한 무늬(삼각·원·사각) + 풀잎 결. 겨울엔 눈 덩이와 반짝이
function createACWWGrassTexture(seasonIdx, patternIdx) {
  const s = SEASONS[(seasonIdx || 0) % SEASONS.length];
  const pat = GRASS_PATTERNS[(patternIdx || 0) % GRASS_PATTERNS.length].id;
  const winter = s.id === 'winter';
  return makeSoftCanvasTex(128, 128, (ctx, S) => {
    const rnd = seededRnd(97 + (seasonIdx || 0) * 13 + (patternIdx || 0) * 5);
    paintNoise(ctx, S, S, tileNoise(S, S, [[4, 4, 0.5], [8, 8, 0.3], [16, 16, 0.2]], rnd),
      shadeHex(s.grassDark, -0.02), shadeHex(s.grassLight, 0.015), 1.7);
    const step = 32;
    if (winter) {
      // 둥글게 쌓인 눈 덩이: 위쪽은 밝게, 아래쪽은 푸르스름한 그늘
      for (let y = 0; y < S; y += step) {
        for (let x = 0; x < S; x += step) {
          const cx = x + ((y / step) % 2) * (step / 2) + step / 2, cy = y + step / 2;
          drawWrapped(S, S, cx, cy, 18, (px, py) => {
            ctx.globalAlpha = 0.32; ctx.fillStyle = '#a9bfd8';
            ellipsePath(ctx, px + 2, py + 3, 13, 11); ctx.fill();
            const g = ctx.createRadialGradient(px - 4, py - 5, 1, px, py, 14);
            g.addColorStop(0, 'rgba(255,255,255,0.85)');
            g.addColorStop(1, 'rgba(240,247,255,0)');
            ctx.globalAlpha = 1; ctx.fillStyle = g;
            ellipsePath(ctx, px, py, 14, 12); ctx.fill();
          });
        }
      }
    }
    for (let y = 0; y < S; y += step) {
      for (let x = 0; x < S; x += step) {
        const cx = x + ((y / step) % 2) * (step / 2) + step / 2, cy = y + step / 2;
        const lightTone = ((x + y) / step) % 2 === 0;
        const sc = winter ? 0.75 : 1;
        drawWrapped(S, S, cx, cy, 10, (px, py) => {
          ctx.globalAlpha = winter ? 0.2 : 0.3;
          ctx.fillStyle = winter ? '#9fb6cf' : shadeHex(s.grassDark, -0.09);
          grassShapePath(ctx, pat, px + 1.5, py + 2, sc); ctx.fill();
          ctx.globalAlpha = winter ? 0.45 : 0.6;
          ctx.fillStyle = lightTone ? shadeHex(s.grassLight, 0.035) : shadeHex(s.grassBase, 0.045);
          grassShapePath(ctx, pat, px, py, sc); ctx.fill();
          ctx.globalAlpha = 0.35;
          ctx.fillStyle = shadeHex(s.grassLight, winter ? 0.03 : 0.1);
          grassShapePath(ctx, pat, px - 1, py - 1.2, sc * 0.5); ctx.fill();
        });
      }
    }
    if (winter) {
      for (let i = 0; i < 90; i++) {
        ctx.globalAlpha = i % 3 ? 0.55 : 0.95;
        ctx.fillStyle = i % 3 ? '#c6d8ec' : '#ffffff';
        ctx.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), i % 3 ? 2 : 1, 1);
      }
    } else {
      // 풀잎 결: 짧은 세로 획
      const tones = [shadeHex(s.grassLight, 0.06), shadeHex(s.grassDark, -0.06), shadeHex(s.grassLight, 0.02)];
      for (let i = 0; i < 340; i++) {
        const x = Math.floor(rnd() * S), y = Math.floor(rnd() * S), h = 2 + Math.floor(rnd() * 3);
        ctx.globalAlpha = 0.4; ctx.fillStyle = tones[i % 3];
        ctx.fillRect(x, y, 1, h);
        if (y + h > S) ctx.fillRect(x, 0, 1, y + h - S);
      }
    }
  }, 16, 16);
}

// ---------------------------------------------------------------- 모래
function createDSSandTexture() {
  return makeSoftCanvasTex(128, 128, (ctx, S) => {
    const rnd = seededRnd(31);
    paintNoise(ctx, S, S, tileNoise(S, S, [[3, 3, 0.45], [6, 6, 0.3], [24, 24, 0.25]], rnd), '#d8bd8b', '#efdeb3', 1.5);
    // 모래알
    const dots = [['#f9eed6', 0.8], ['#c8a673', 0.5], ['#b8956a', 0.4], ['#fff7e8', 0.7]];
    for (let i = 0; i < 950; i++) {
      const [c, a] = dots[i % 4];
      ctx.globalAlpha = a; ctx.fillStyle = c;
      ctx.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 1, 1);
    }
    // 작은 조약돌
    for (let i = 0; i < 10; i++) {
      const x = rnd() * S, y = rnd() * S, r = 1.2 + rnd() * 1.3, c = ['#c4a682', '#b7a08a', '#d2b893'][i % 3];
      drawWrapped(S, S, x, y, 5, (px, py) => {
        ctx.globalAlpha = 0.45; ctx.fillStyle = '#a88a63';
        ellipsePath(ctx, px + 0.6, py + 0.9, r, r * 0.75); ctx.fill();
        ctx.globalAlpha = 0.95; ctx.fillStyle = c;
        ellipsePath(ctx, px, py, r, r * 0.75); ctx.fill();
        ctx.globalAlpha = 0.6; ctx.fillStyle = '#f5e8d2';
        ctx.fillRect(px - r * 0.5, py - r * 0.5, 1, 1);
      });
    }
    // 조개 부스러기
    for (let i = 0; i < 7; i++) {
      ctx.globalAlpha = 0.85; ctx.fillStyle = i % 2 ? '#f6e3de' : '#fbf3ea';
      ctx.fillRect(Math.floor(rnd() * (S - 2)), Math.floor(rnd() * S), 2, 1);
    }
  }, 1, 1);
}

// ---------------------------------------------------------------- 흙길 (월드 좌표 4유닛마다 반복)
function createDirtPathTexture() {
  return makeSoftCanvasTex(128, 128, (ctx, S) => {
    const rnd = seededRnd(11);
    paintNoise(ctx, S, S, tileNoise(S, S, [[4, 4, 0.5], [8, 8, 0.3], [32, 32, 0.2]], rnd), '#c4a473', '#dfc69b', 1.6);
    const dots = [['#ecdab4', 0.6], ['#a98a5c', 0.45], ['#b99a6a', 0.5]];
    for (let i = 0; i < 700; i++) {
      const [c, a] = dots[i % 3];
      ctx.globalAlpha = a; ctx.fillStyle = c;
      ctx.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 1 + (i % 7 === 0 ? 1 : 0), 1);
    }
    // 자갈
    for (let i = 0; i < 18; i++) {
      const x = rnd() * S, y = rnd() * S, r = 1.6 + rnd() * 2.2, c = ['#cbb79a', '#bfa889', '#d6c4a6', '#b09a7c'][i % 4];
      drawWrapped(S, S, x, y, 6, (px, py) => {
        ctx.globalAlpha = 0.45; ctx.fillStyle = '#8f7350';
        ellipsePath(ctx, px + 0.8, py + 1.2, r, r * 0.72); ctx.fill();
        ctx.globalAlpha = 1; ctx.fillStyle = c;
        ellipsePath(ctx, px, py, r, r * 0.72); ctx.fill();
        ctx.globalAlpha = 0.55; ctx.fillStyle = '#f1e6d2';
        ellipsePath(ctx, px - r * 0.3, py - r * 0.3, r * 0.4, r * 0.25); ctx.fill();
      });
    }
  }, 1, 1);
}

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
  const m = new THREE.Mesh(mergeSimpleGeos(DIRT_GEOS.splice(0)), dirtPathMat());
  m.receiveShadow = true;
  scene.add(m);
}

// ---------------------------------------------------------------- 광장 돌바닥: 둥근 돌 + 줄눈
function createCobbleTexture() {
  return makeSoftCanvasTex(128, 128, (ctx, S) => {
    const rnd = seededRnd(57);
    paintNoise(ctx, S, S, tileNoise(S, S, [[8, 8, 1]], rnd), '#8a8070', '#a2988a', 1.2); // 줄눈
    const tones = ['#d3cbbb', '#c4bba9', '#dcd5c6', '#bfb5a3', '#cdc4b2'];
    const rows = 4, rh = S / rows, cols = 4, cw = S / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const ix = rnd() * 3, iy = rnd() * 2.5, iw = rnd() * 3, ih = rnd() * 2.5;
        const x = c * cw + (r % 2) * (cw / 2) + 2 + ix, y = r * rh + 2 + iy;
        const w = cw - 4 - ix - iw, h = rh - 4 - iy - ih, tone = tones[(r * 3 + c * 2) % tones.length];
        drawWrapped(S, S, x + w / 2, y + h / 2, cw, (px, py) => {
          const x0 = px - w / 2, y0 = py - h / 2;
          ctx.globalAlpha = 0.55; ctx.fillStyle = '#6f6556';
          roundRectPath(ctx, x0 + 1, y0 + 1.8, w, h, 8); ctx.fill();
          ctx.globalAlpha = 1; ctx.fillStyle = tone;
          roundRectPath(ctx, x0, y0, w, h, 8); ctx.fill();
          const g = ctx.createLinearGradient(x0, y0, x0 + w * 0.6, y0 + h);
          g.addColorStop(0, 'rgba(255,255,255,0.32)');
          g.addColorStop(0.55, 'rgba(255,255,255,0)');
          g.addColorStop(1, 'rgba(70,60,45,0.18)');
          ctx.fillStyle = g;
          roundRectPath(ctx, x0, y0, w, h, 8); ctx.fill();
        });
      }
    }
    for (let i = 0; i < 500; i++) {
      ctx.globalAlpha = 0.22; ctx.fillStyle = i % 2 ? '#ffffff' : '#5e5446';
      ctx.fillRect(Math.floor(rnd() * S), Math.floor(rnd() * S), 1, 1);
    }
  }, 6, 6);
}

// ---------------------------------------------------------------- 나무껍질
// 세로 결 + 갈라진 홈 + 옹이. 원기둥 UV(가로 = 둘레, 세로 = 높이)에 맞춰 세로로 긴 캔버스
function createBarkTexture() {
  return makeSoftCanvasTex(64, 128, (ctx, W, H) => {
    const rnd = seededRnd(71);
    paintNoise(ctx, W, H, tileNoise(W, H, [[8, 2, 0.5], [16, 4, 0.3], [32, 8, 0.2]], rnd), '#6c4426', '#ad7d50', 1.6);
    for (let k = 0; k < 7; k++) {
      const x0 = k * (W / 7) + rnd() * 4, f = 1 + (k % 2), ph = rnd() * 6.28, amp = 1 + rnd() * 1.5;
      const xAt = (y) => x0 + Math.sin((y / H) * Math.PI * 2 * f + ph) * amp;
      for (const ox of [-W, 0, W]) {
        ctx.beginPath();
        for (let y = 0; y <= H; y += 4) { const x = xAt(y) + ox; if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.globalAlpha = 0.55; ctx.strokeStyle = '#4b2c17'; ctx.lineWidth = 1.6; ctx.stroke();
        ctx.beginPath();
        for (let y = 0; y <= H; y += 4) { const x = xAt(y) + ox + 1.8; if (y === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
        ctx.globalAlpha = 0.28; ctx.strokeStyle = '#cfa070'; ctx.lineWidth = 1; ctx.stroke();
      }
    }
    // 옹이
    drawWrapped(W, H, 40, 84, 8, (px, py) => {
      ctx.globalAlpha = 0.45; ctx.fillStyle = '#5a361d';
      ellipsePath(ctx, px, py, 2.2, 3.2); ctx.fill();
      ctx.globalAlpha = 0.6; ctx.strokeStyle = '#45280f'; ctx.lineWidth = 1.4;
      ellipsePath(ctx, px, py, 3.8, 5.6); ctx.stroke();
      ctx.globalAlpha = 0.3; ctx.strokeStyle = '#c99a69'; ctx.lineWidth = 1;
      ellipsePath(ctx, px + 0.8, py + 0.8, 4.6, 6.4); ctx.stroke();
    });
  }, 2, 1);
}
// 야자수 줄기: 가로 마디 + 비늘 모양 그늘
function createPalmBarkTexture() {
  return makeSoftCanvasTex(64, 64, (ctx, W, H) => {
    const rnd = seededRnd(83);
    paintNoise(ctx, W, H, tileNoise(W, H, [[4, 4, 0.6], [16, 16, 0.4]], rnd), '#a67d50', '#cba375', 1.3);
    const bands = 4, bh = H / bands;
    for (let b = 0; b < bands; b++) {
      const y = b * bh;
      for (let i = 0; i < 4; i++) {
        drawWrapped(W, H, i * 16 + (b % 2) * 8, y, 12, (px, py) => {
          ctx.globalAlpha = 0.32; ctx.fillStyle = '#7a5532';
          ctx.beginPath();
          ctx.moveTo(px - 8, py + bh - 3); ctx.lineTo(px, py + bh * 0.45); ctx.lineTo(px + 8, py + bh - 3);
          ctx.lineTo(px + 8, py + bh); ctx.lineTo(px - 8, py + bh); ctx.closePath(); ctx.fill();
        });
      }
      ctx.globalAlpha = 0.6; ctx.fillStyle = '#6a472a'; ctx.fillRect(0, y + bh - 2, W, 2);
      ctx.globalAlpha = 0.45; ctx.fillStyle = '#e4c292'; ctx.fillRect(0, y, W, 1.5);
    }
  }, 1, 4);
}
// 나무 줄기 머티리얼 (종류별 하나씩 공유, 정적 배칭에서 머티리얼별로 합쳐짐)
const _barkMats = {}, _barkTex = {};
function barkMat(kind) {
  if (!_barkMats[kind]) {
    const palm = kind === 'palm';
    const key = palm ? 'palm' : 'wood';
    if (!_barkTex[key]) _barkTex[key] = palm ? createPalmBarkTexture() : createBarkTexture();
    const m = applyCurveShader(new THREE.MeshLambertMaterial({ map: _barkTex[key], color: kind === 'cedar' ? 0xcdbfb4 : 0xffffff }));
    m.userData.batchTex = true;
    _barkMats[kind] = m;
  }
  return _barkMats[kind];
}

function createCliffTexture() {
  // 둥근 바위 덩어리가 엇갈려 쌓인 DS풍 절벽 (월드 좌표 UV 기준 1타일 = 4유닛)
  return makePixelCanvasTex(64, (ctx, S) => {
    ctx.fillStyle = '#8a6e50';
    ctx.fillRect(0, 0, S, S);
    const rows = [[0, 14], [14, 18], [32, 16], [48, 16]];
    rows.forEach(([y0, h], r) => {
      let x = (r % 2) * 9 - 6;
      let k = r * 3;
      while (x < S) {
        const w = 13 + ((k * 7) % 3) * 4;
        for (const ox of [0, -S, S]) {
          ctx.fillStyle = ['#a88a67', '#9c7f5d', '#b0926e'][k % 3];
          ctx.fillRect(x + ox + 1, y0 + 2, w - 2, h - 3);
          ctx.fillStyle = 'rgba(255,240,210,0.22)';
          ctx.fillRect(x + ox + 2, y0 + 2, w - 5, 2);
          ctx.fillStyle = 'rgba(60,40,20,0.28)';
          ctx.fillRect(x + ox + 1, y0 + h - 3, w - 2, 2);
        }
        x += w; k++;
      }
    });
  }, 1, 1);
}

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
