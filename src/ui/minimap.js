
// [최적화] 미니맵의 지형(잔디·강·절벽 등) 레이어는 한 번만 그려 두고,
// 매 갱신(초당 10회)에는 그 이미지를 복사한 뒤 움직이는 요소만 덧그린다.
let minimapBase = null;
let _lastAcreText = '';
function drawMinimap() {
  const cvs = document.getElementById('minimap');
  const W = cvs.width, H = cvs.height;
  const toM = (v) => ((v + WORLD_HALF) / (WORLD_HALF * 2)) * W;
  if (!minimapBase) {
    minimapBase = document.createElement('canvas');
    minimapBase.width = W; minimapBase.height = H;
    drawMinimapBase(minimapBase.getContext('2d'), W, H, toM);
  }
  const ctx = cvs.getContext('2d');
  ctx.drawImage(minimapBase, 0, 0);
  drawMinimapDynamic(ctx, W, H, toM);
}

function drawMinimapBase(ctx, W, H, toM) {
  // Grass
  ctx.fillStyle = ['#a1b782','#89ab76','#c6a474','#d0d3e8'][landscapeSeason()];
  ctx.fillRect(0, 0, W, H);

  // West, East, and North Cliff Edges
  ctx.fillStyle = '#8f6c47';
  ctx.fillRect(0, 0, W, 7);
  ctx.fillRect(0, 0, 6, toM(26));
  ctx.fillRect(W - 6, 0, 6, toM(26));

  // Beach & Ocean
  ctx.fillStyle = '#f2dc96';
  ctx.fillRect(0, toM(24.5), W, toM(29.5) - toM(24.5));
  ctx.fillStyle = '#36a4db';
  ctx.fillRect(0, toM(29.2), W, H - toM(29.2));
  // Pier
  ctx.fillStyle = '#9c6838';
  ctx.fillRect(toM(PIER.x) - 2.5, toM(PIER.zStart), 5, 10);

  // River
  ctx.strokeStyle = '#36a4db';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  for (let z = -38; z <= 29; z += 2) {
    const mx = toM(riverCenterX(z)), mz = toM(z);
    if (z === -38) ctx.moveTo(mx, mz); else ctx.lineTo(mx, mz);
  }
  ctx.stroke();

  // Pond
  ctx.fillStyle = '#36a4db';
  ctx.beginPath();
  ctx.ellipse(toM(POND.x), toM(POND.z), POND.rx * 1.6, POND.rz * 1.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Bridges
  ctx.fillStyle = '#b67d47';
  BRIDGES.forEach((b) => {
    ctx.fillRect(toM(b.x - b.halfW), toM(b.z - b.halfL), (b.halfW * 2 / (WORLD_HALF * 2)) * W, (b.halfL * 2 / (WORLD_HALF * 2)) * H);
  });

  // 언덕(높을수록 진한 초록 + 갈색 테두리) & 비탈길
  TERRACES.slice().sort((a, b) => a.h - b.h).forEach((t) => {
    const x0 = toM(Math.max(t.x0, -WORLD_HALF)), z0 = toM(Math.max(t.z0, -WORLD_HALF));
    const x1 = toM(Math.min(t.x1, WORLD_HALF)), z1 = toM(Math.min(t.z1, WORLD_HALF));
    ctx.fillStyle = t.h > 2 ? '#4f9a3e' : '#62b24c';
    ctx.fillRect(x0, z0, x1 - x0, z1 - z0);
    ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 1.5;
    ctx.strokeRect(x0 + 0.75, z0 + 0.75, x1 - x0 - 1.5, z1 - z0 - 1.5);
  });
  ctx.fillStyle = '#e3c992';
  RAMPS.forEach((r) => ctx.fillRect(toM(r.x0), toM(r.z0), toM(r.x1) - toM(r.x0), toM(r.z1) - toM(r.z0)));
  // 숲길 (나무 점은 베고 심을 수 있어서 drawMinimapDynamic에서 그림)
  ctx.strokeStyle = '#e3c992'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  FOREST_PATHS.forEach((P) => {
    ctx.lineWidth = Math.max(1.5, toM(P.w) - toM(0));
    ctx.beginPath(); P.pts.forEach(([x, z], i) => (i ? ctx.lineTo(toM(x), toM(z)) : ctx.moveTo(toM(x), toM(z)))); ctx.stroke();
  });

  // Plaza
  ctx.fillStyle = '#dfd5bc';
  ctx.fillRect(toM(LANDMARKS.plaza.x - 6.3), toM(LANDMARKS.plaza.z - 5.7), (12.6 / (WORLD_HALF * 2)) * W, (11.4 / (WORLD_HALF * 2)) * H);

  // 5x5 Acre Grid lines
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 5; i++) {
    ctx.beginPath(); ctx.moveTo((W / 5) * i, 0); ctx.lineTo((W / 5) * i, H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, (H / 5) * i); ctx.lineTo(W, (H / 5) * i); ctx.stroke();
  }
}

function drawMinimapDynamic(ctx, W, H, toM) {
  // 서 있는 나무 (숲은 크게, 마을 나무는 작게)
  ctx.fillStyle = '#3a7d34';
  allTreeRecords().forEach((t) => {
    const st = treeStage(t);
    if (st !== 'grown' && st !== 'teen') return;
    ctx.beginPath(); ctx.arc(toM(t.x), toM(t.z), isInForest(t.x, t.z) ? 2.2 : 1.6, 0, Math.PI * 2); ctx.fill();
  });
  // Farm plots
  ctx.fillStyle = '#8b5a34';
  state.plots.forEach((pl) => {
    ctx.fillRect(toM(pl.gx * TILE_SIZE) - 1.5, toM(pl.gz * TILE_SIZE) - 1.5, 3, 3);
  });

  // 우편함 (안 읽은 편지가 있으면 빨강)
  [1, 2].forEach((s) => {
    const M = MAILBOXES[s];
    ctx.fillStyle = unreadCount(s) ? '#e8443a' : '#fff6e0';
    ctx.fillRect(toM(M.x) - 2, toM(M.z) - 2, 4, 4);
  });

  // Dropped Leaf Items
  ctx.fillStyle = '#2ecc71';
  state.droppedItems.forEach((d) => {
    ctx.beginPath(); ctx.arc(toM(d.x), toM(d.z), 2.5, 0, Math.PI * 2); ctx.fill();
  });

  // Landmarks
  const dot = (x, z, col, r) => {
    ctx.fillStyle = col;
    ctx.beginPath(); ctx.arc(toM(x), toM(z), r, 0, Math.PI * 2); ctx.fill();
  };
  dot(LANDMARKS.house1P.x, LANDMARKS.house1P.z, '#d85545', 4.5);
  dot(LANDMARKS.house2P.x, LANDMARKS.house2P.z, '#4586d8', 4.5);
  dot(LANDMARKS.shop.x, LANDMARKS.shop.z, '#3f8f4e', 4.5);
  dot(LANDMARKS.museum.x, LANDMARKS.museum.z, '#2d9d8a', 5.2);

  // Players
  players.forEach((p) => {
    if (!p.visible) return;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2;
    ctx.fillStyle = p.id === 1 ? '#ff595e' : '#1982c4';
    ctx.beginPath(); ctx.arc(toM(p.x), toM(p.z), 4.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  });

  const p1 = players[0];
  if (p1 && !state.insideHouse && !state.insideMuseum && !state.insideShop) {
    const col = ['A', 'B', 'C', 'D', 'E'][Math.min(4, Math.max(0, Math.floor((p1.x + 40) / 16)))];
    const row = Math.min(5, Math.max(1, Math.floor((p1.z + 40) / 16) + 1));
    const zone = isOnPier(p1.x, p1.z) ? '부두' : p1.z > 24.5 ? '해변' : (Math.abs(p1.x - 3) < 7 && Math.abs(p1.z + 8) < 6) ? '중앙 광장' : (p1.x > 14 && p1.z < -12) ? '박물관' : (p1.x < -15 && p1.z > 6) ? '상점가' : '마을';
    const acreText = inForest(p1.x, p1.z) ? '🌲 숲길' : zone; void col; void row; // 칸 번호(B3)는 빼고 장소 이름만
    if (acreText !== _lastAcreText) {
      _lastAcreText = acreText;
      document.getElementById('acre-display').textContent = acreText;
    }
  }
}

