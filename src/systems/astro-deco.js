// ============================================================================
// [🔭 별 관측소 세트] 13종 + 원래 있던 망원경·지구본·꼬마전구 · 적갈색 나무 벽 · 돌길 바닥
//
//  수식 칠판(이젤) · 조각 책상(옛 지도) · 흔들 양 목마(앉기 · 살랑 흔들림) · 나무 통 · 유리병 속 배
//  석유 램프(불꽃 일렁) · 조개 벽등 · 전구 펜던트(천장에서 살랑) · 붉은 커튼 장식 · 별자리 지도
//  스티커 여행 가방 · 큰 화분 나무 · 소용돌이 별밤 그림
//  - 벽걸이(벽등·커튼·지도·그림)는 벽 가까이 놓으면 벽에 딱 붙음 (decor-place.js)
//  - 불빛은 저녁·밤에 더 밝아짐 (interior-deco.js INTD) · 램프는 집 안 빛 웅덩이도 켬 (indoor-light.js)
// ============================================================================
const ASTRO_CATALOG = {
  chalk_easel: { name: '수식 칠판', icon: '🧮', price: 900, desc: '이젤에 세운 초록 칠판 · 별 궤도 계산이 빼곡' },
  carved_desk: { name: '조각 책상', icon: '🗺️', price: 1800, desc: '다리가 휘어진 짙은 원목 책상 · 옛 지도를 펼쳐 둠' },
  rocking_ram: { name: '흔들 양 목마', icon: '🐏', price: 1500, desc: '돌돌 말린 뿔의 양 목마 · 앉으면 살랑 흔들려요' },
  oak_barrel: { name: '나무 통', icon: '🛢️', price: 500, desc: '쇠 띠를 두른 배불뚝이 나무 통' },
  ship_bottle: { name: '유리병 속 배', icon: '⛵', price: 1100, desc: '나무 받침 위, 병 속에 든 돛단배' },
  oil_lantern: { name: '석유 램프', icon: '🏮', price: 800, desc: '작은 협탁 위 유리 등 · 불꽃이 일렁여요' },
  shell_sconce: { name: '조개 벽등', icon: '🐚', price: 650, desc: '조개 모양 유리 갓의 벽등 · 벽 앞에 놓아요' },
  bulb_pendant: { name: '전구 펜던트', icon: '💡', price: 400, desc: '천장에서 내려온 맨 전구 · 살랑 흔들려요' },
  red_drape: { name: '붉은 커튼 장식', icon: '🎭', price: 900, desc: '벽 위쪽에 늘어뜨린 붉은 벨벳 커튼 · 벽 앞에 놓아요' },
  star_chart: { name: '별자리 지도', icon: '🌌', price: 600, desc: '별과 별을 이은 검은 별자리 지도 · 벽 앞에 놓아요' },
  travel_trunk: { name: '스티커 여행 가방', icon: '🧳', price: 1000, desc: '여행지 스티커가 덕지덕지 붙은 가죽 가방' },
  ficus_tree: { name: '큰 화분 나무', icon: '🌳', price: 1200, desc: '천장 가까이 자란 잎 무성한 화분 나무' },
  night_painting: { name: '소용돌이 별밤 그림', icon: '🖼️', price: 1600, desc: '별빛이 소용돌이치는 밤 풍경 · 금빛 액자 · 벽 앞에 놓아요' },
};
Object.keys(ASTRO_CATALOG).forEach((id) => { if (!FURNITURE_CATALOG[id]) FURNITURE_CATALOG[id] = Object.assign({ id }, ASTRO_CATALOG[id]); });
Object.assign(SEAT_TYPES, { rocking_ram: { seats: [0], y: 0.72 } });
Object.assign(FURN_FOOT, {
  chalk_easel: [0.6, 0.3], carved_desk: [0.7, 0.36], rocking_ram: [0.55, 0.28], oak_barrel: [0.36, 0.36], ship_bottle: [0.32, 0.25],
  oil_lantern: [0.28, 0.28], travel_trunk: [0.48, 0.26], ficus_tree: [0.32, 0.32],
});
['shell_sconce', 'bulb_pendant', 'red_drape', 'star_chart', 'night_painting'].forEach((t) => FURN_PASS.add(t));
FURNITURE_SETS.push({ id: 'astro_room', icon: '🔭', name: '별 관측소 세트', items: [...Object.keys(ASTRO_CATALOG), 'telescope', 'antique_globe', 'string_lights'], b: 5000 });
WALL_STYLES.push({ id: 'redwood_plank', name: '적갈색 나무 벽', color: 0x7a4430, pattern: 'vplank', accent: '#552c1e' });
FLOOR_STYLES.push({ id: 'cobble', name: '돌길 바닥', color: 0x8a847c, pattern: 'cobble', accent: '#5e5852' });
if (typeof LAMP_TYPES !== 'undefined') Object.assign(LAMP_TYPES, {
  oil_lantern: [0xffc46b, 1.0], shell_sconce: [0xffe0b0, 0.9], bulb_pendant: [0xfff1c0, 1.1],
  crescent_lamp: [0xffc27a, 1.1], big_star_lamp: [0xffb870, 0.9], pearl_tree_lamp: [0xfff4e0, 0.8], plasma_ball: [0xc890ff, 0.5], brick_fireplace: [0xff9a4a, 1.6], glass_desk_lamp: [0xfff0d0, 0.7],
});

function astroPatternDraw(ctx, style) {
  if (style.pattern !== 'cobble') return false;
  ctx.fillStyle = '#' + style.color.toString(16).padStart(6, '0'); ctx.fillRect(0, 0, 128, 128);
  const tones = ['#9a948a', '#8a847c', '#7c766e', '#a8a296', '#938a80'];
  let i = 0;
  for (let y = 0; y < 128; y += 16) {
    const off = (y / 16) % 2 ? 10 : 0;
    for (let x = -off; x < 128; x += 20 + (i % 3) * 2) {
      const w = 16 + (i % 3) * 2;
      ctx.fillStyle = tones[i % tones.length];
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x + 1, y + 1, w, 13, 4); else ctx.rect(x + 1, y + 1, w, 13);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 4, y + 3, w - 8, 2);
      i++;
    }
  }
  return true;
}

function astroBuildMesh(type) {
  if (!ASTRO_CATALOG[type]) return null;
  const g = new THREE.Group();
  const M = (geo, c, x, y, z, par) => { const m = new THREE.Mesh(geo, typeof c === 'number' ? intMat(c) : c); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; (par || g).add(m); return m; };
  const Bx = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const Cy = (a, b, h, s, ...rest) => new THREE.CylinderGeometry(a, b, h, s || 12, ...rest);
  const Sp = (r, a, b, ...rest) => new THREE.SphereGeometry(r, a || 12, b || 8, ...rest);
  const anim = (obj, fn) => { INTD.anim.push({ obj, fn }); };
  const DW = 0x3e2818, MID = 0x6a4428, BRASS = 0xc8a04a, IRON = 0x3a3836;
  const flame = (x, y, z, par) => { const f = M(Sp(0.04, 6, 5), intGlowMat(0xffc860, 0.95), x, y, z, par); f.scale.set(0.7, 1.5, 0.7); anim(f, (o, t) => { o.scale.y = 1.3 + Math.sin(t * 11 + x * 9) * 0.3; }); return f; };
  switch (type) {
    case 'chalk_easel': {
      const tex = intCanvas('chalkmath', 96, 64, (x) => {
        x.fillStyle = '#2e4a3a'; x.fillRect(0, 0, 96, 64);
        x.strokeStyle = 'rgba(240,240,230,0.85)'; x.fillStyle = 'rgba(240,240,230,0.85)'; x.lineWidth = 1;
        for (let r = 0; r < 6; r++) for (let c = 0; c < 9; c++) { if ((r * 5 + c * 3) % 7 === 0) continue; x.fillRect(4 + c * 9 + (r % 2) * 3, 6 + r * 9, 3 + ((r + c) % 4), 1); x.fillRect(4 + c * 9 + (r % 2) * 3, 4 + r * 9, 1, 3); }
        x.beginPath(); x.ellipse(70, 42, 16, 9, -0.3, 0, Math.PI * 2); x.stroke();
        x.beginPath(); x.arc(70, 42, 3, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.arc(84, 37, 1.6, 0, Math.PI * 2); x.fill();
        x.beginPath(); x.moveTo(8, 58); x.lineTo(40, 58); x.moveTo(8, 58); x.lineTo(8, 40); x.quadraticCurveTo(18, 56, 38, 46); x.stroke();
      });
      [-0.5, 0.5].forEach((xx) => { const l = M(Bx(0.06, 2.0, 0.06), MID, xx, 0.98, 0.08); l.rotation.x = -0.12; });
      const back = M(Bx(0.05, 1.9, 0.05), MID, 0, 0.92, -0.25); back.rotation.x = 0.28;
      M(Bx(1.24, 0.92, 0.06), MID, 0, 1.38, 0.13).rotation.x = -0.12;
      const board = M(Bx(1.14, 0.82, 0.02), intTexMat({ map: tex }), 0, 1.38, 0.165); board.rotation.x = -0.12;
      M(Bx(1.2, 0.05, 0.12), MID, 0, 0.9, 0.2);
      M(Bx(0.12, 0.03, 0.03), 0xf2f0e6, -0.3, 0.94, 0.22); M(Bx(0.18, 0.05, 0.06), 0xb88a5a, 0.25, 0.95, 0.2);
      break;
    }
    case 'carved_desk': {
      const map = intCanvas('oldmap', 48, 32, (x) => { x.fillStyle = '#e2cfa2'; x.fillRect(0, 0, 48, 32); x.fillStyle = '#c4a874'; x.fillRect(0, 0, 48, 2); x.fillRect(0, 30, 48, 2); x.fillStyle = '#8a7a4a'; [[6, 8, 10, 6], [20, 12, 12, 9], [34, 6, 8, 12], [10, 20, 8, 6]].forEach(([a, b, w, h]) => { x.beginPath(); x.ellipse(a + w / 2, b + h / 2, w / 2, h / 2, 0.4, 0, Math.PI * 2); x.fill(); }); x.strokeStyle = '#a04030'; x.setLineDash([2, 2]); x.beginPath(); x.moveTo(8, 26); x.quadraticCurveTo(24, 4, 42, 22); x.stroke(); });
      M(Bx(1.4, 0.07, 0.72), DW, 0, 0.8, 0);
      M(Bx(1.3, 0.16, 0.66), 0x4a3020, 0, 0.69, 0);
      [-0.32, 0.32].forEach((x) => { M(Bx(0.5, 0.11, 0.02), 0x5a3a26, x, 0.69, 0.335); M(Sp(0.025, 6, 5), BRASS, x, 0.69, 0.35); });
      [[-0.62, -0.3], [0.62, -0.3], [-0.62, 0.3], [0.62, 0.3]].forEach(([x, z]) => {
        const up = M(Cy(0.04, 0.03, 0.4, 8), DW, x, 0.42, z); up.rotation.z = Math.sign(x) * 0.12;
        const lo = M(Cy(0.03, 0.045, 0.24, 8), DW, x + Math.sign(x) * 0.06, 0.12, z); lo.rotation.z = -Math.sign(x) * 0.3;
        M(Sp(0.045, 8, 6), DW, x + Math.sign(x) * 0.1, 0.03, z).scale.set(1.3, 0.6, 1.3);
      });
      const paper = M(Bx(0.72, 0.01, 0.46), intTexMat({ map: map }), -0.1, 0.84, 0.04); paper.rotation.y = 0.12;
      M(Cy(0.03, 0.03, 0.5, 8), 0xc4a874, 0.4, 0.86, -0.12).rotation.z = Math.PI / 2;
      M(Cy(0.04, 0.045, 0.08, 10), 0x2a2a2a, 0.5, 0.88, 0.2); M(Cy(0.004, 0.004, 0.2, 4), 0xf4efe4, 0.52, 0.98, 0.2).rotation.z = 0.3;
      break;
    }
    case 'rocking_ram': {
      const rock = new THREE.Group(); g.add(rock);
      [-0.2, 0.2].forEach((z) => { const r = M(new THREE.TorusGeometry(0.9, 0.035, 6, 24, 1.3), 0x8a6a4a, 0, 0.94, z, rock); r.rotation.z = -Math.PI / 2 - 0.65; });
      [-0.4, 0, 0.4].forEach((x) => M(Bx(0.05, 0.05, 0.46), 0x8a6a4a, x, 0.1 + Math.abs(x) * 0.18, 0, rock));
      const wool = [0xeeeae0, 0xe2ddd0, 0xf6f2ea];
      for (let i = 0; i < 14; i++) { const a = i * 2.4, x = Math.cos(a) * 0.32 * ((i % 3) / 3 + 0.5), y = Math.sin(a * 1.3) * 0.08; M(Sp(0.16, 8, 6), wool[i % 3], x, 0.56 + y, Math.sin(a) * 0.1, rock).scale.set(1.2, 0.9, 1); }
      M(Sp(0.3, 12, 8), 0xeae6dc, 0, 0.56, 0, rock).scale.set(1.5, 0.85, 0.85);
      [-0.12, 0.12].forEach((z) => [-0.28, 0.28].forEach((x) => M(Cy(0.04, 0.035, 0.32, 6), 0xd8d2c4, x, 0.32, z, rock)));
      const head = new THREE.Group(); head.position.set(0.52, 0.78, 0); rock.add(head);
      M(Sp(0.14, 10, 8), 0xd8d0c0, 0, 0, 0, head).scale.set(1.3, 1, 0.9);
      M(Sp(0.07, 8, 6), 0xc8beae, 0.14, -0.05, 0, head);
      [-1, 1].forEach((s) => { const h = M(new THREE.TorusGeometry(0.08, 0.035, 6, 14, Math.PI * 1.6), 0xc89a4a, -0.04, 0.04, s * 0.13, head); h.rotation.y = s * 0.3; M(Sp(0.018, 6, 4), 0x2a2a2a, 0.12, 0.04, s * 0.07, head); });
      M(Bx(0.22, 0.03, 0.26), 0x7a2a2a, -0.02, 0.86, 0, rock);
      anim(rock, (o, t) => { o.rotation.z = Math.sin(t * 1.4) * 0.05; });
      break;
    }
    case 'oak_barrel': {
      const pts = []; for (let i = 0; i <= 8; i++) { const y = i / 8; pts.push(new THREE.Vector2(0.28 + Math.sin(y * Math.PI) * 0.07, y * 0.9)); }
      M(new THREE.LatheGeometry(pts, 16), 0x8a5a34, 0, 0, 0);
      M(Cy(0.29, 0.29, 0.02, 16), 0x6a4426, 0, 0.9, 0);
      [0.12, 0.3, 0.6, 0.78].forEach((y) => M(new THREE.TorusGeometry(0.3 + Math.sin(y / 0.9 * Math.PI) * 0.07 + 0.005, 0.012, 4, 20), IRON, 0, y, 0).rotation.x = Math.PI / 2);
      M(Cy(0.03, 0.03, 0.05, 8), 0x5a3a22, 0, 0.45, 0.35).rotation.x = Math.PI / 2;
      break;
    }
    case 'ship_bottle': {
      M(Bx(0.6, 0.55, 0.45), 0x6a4a30, 0, 0.275, 0);
      M(Bx(0.64, 0.04, 0.49), 0x4a3020, 0, 0.57, 0);
      [-0.2, 0.2].forEach((x) => M(Bx(0.06, 0.08, 0.16), 0x4a3020, x, 0.63, 0));
      const b = new THREE.Group(); b.position.set(0, 0.76, 0); g.add(b);
      M(Cy(0.14, 0.14, 0.5, 16), intMat(0xd8f0f0, { transparent: true, opacity: 0.3 }), 0, 0, 0, b).rotation.z = Math.PI / 2;
      M(Cy(0.05, 0.07, 0.1, 10), intMat(0xd8f0f0, { transparent: true, opacity: 0.35 }), 0.3, 0, 0, b).rotation.z = Math.PI / 2;
      M(Cy(0.04, 0.04, 0.06, 8), 0xa87a4a, 0.37, 0, 0, b).rotation.z = Math.PI / 2;
      M(Bx(0.3, 0.05, 0.09), 0x5a3a22, 0, -0.07, 0, b);
      M(Bx(0.36, 0.01, 0.1), 0x3a6a9a, 0, -0.1, 0, b);
      [-0.08, 0.06].forEach((x) => { M(Cy(0.005, 0.005, 0.2, 4), 0x3a2a1a, x, 0.03, 0, b); M(Bx(0.09, 0.08 + (x > 0 ? 0 : 0.02), 0.005), 0xf4efe4, x, 0.05, 0.01, b); });
      break;
    }
    case 'oil_lantern': {
      M(Bx(0.5, 0.62, 0.5), 0x4a3020, 0, 0.31, 0);
      M(Bx(0.54, 0.04, 0.54), 0x3a2618, 0, 0.64, 0);
      M(Bx(0.36, 0.2, 0.02), 0x5a3a26, 0, 0.42, 0.255); M(Sp(0.02, 6, 4), BRASS, 0, 0.42, 0.27);
      M(Cy(0.11, 0.13, 0.08, 12), IRON, 0, 0.7, 0);
      M(Cy(0.04, 0.06, 0.06, 10), BRASS, 0, 0.77, 0);
      const glass = M(Sp(0.11, 12, 10), intMat(0xfff2d0, { transparent: true, opacity: 0.4 }), 0, 0.9, 0); glass.scale.set(1, 1.35, 1);
      flame(0, 0.88, 0);
      M(Cy(0.05, 0.08, 0.12, 10), IRON, 0, 1.08, 0);
      M(new THREE.TorusGeometry(0.06, 0.008, 4, 12), IRON, 0, 1.2, 0);
      break;
    }
    case 'shell_sconce': {
      M(Cy(0.08, 0.08, 0.03, 12), BRASS, 0, 2.3, -0.06).rotation.x = Math.PI / 2;
      const arm = M(Cy(0.015, 0.015, 0.22, 6), BRASS, 0, 2.36, 0.04); arm.rotation.x = 0.9;
      const shade = M(Sp(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), intGlowMat(0xffe8c8, 0.55), 0, 2.42, 0.16); shade.rotation.x = Math.PI; shade.scale.set(1, 0.7, 1);
      for (let i = 0; i < 7; i++) { const r = M(Cy(0.006, 0.006, 0.17, 3), intMat(0xe0c8a0), 0, 2.38, 0.16); r.rotation.set(0, i * 0.9, 1.0); }
      M(Sp(0.05, 8, 6), intGlowMat(0xfff4d8, 0.9), 0, 2.36, 0.16);
      break;
    }
    case 'bulb_pendant': {
      const sw = new THREE.Group(); sw.position.y = 4.4; g.add(sw);
      M(Cy(0.016, 0.016, 1.5, 5), 0x2a2a2a, 0, -0.75, 0, sw);
      M(Cy(0.04, 0.05, 0.1, 10), 0xb87a3a, 0, -1.55, 0, sw);
      M(Sp(0.1, 12, 10), intGlowMat(0xfff4d0, 0.9), 0, -1.7, 0, sw).scale.set(1, 1.2, 1);
      M(Cy(0.012, 0.012, 0.08, 4), intGlowMat(0xffc060, 1), 0, -1.68, 0, sw);
      anim(sw, (o, t) => { o.rotation.z = Math.sin(t * 0.9) * 0.025; o.rotation.x = Math.cos(t * 0.7) * 0.02; });
      break;
    }
    case 'red_drape': {
      const vel = intMat(0x8a2a2a), dark = intMat(0x6a1e1e);
      M(Cy(0.03, 0.03, 2.6, 8), BRASS, 0, 4.05, 0).rotation.z = Math.PI / 2;
      [-0.65, 0.65].forEach((x) => { const s = M(new THREE.TorusGeometry(0.55, 0.13, 8, 16, Math.PI), vel, x, 4.05, 0.04); s.rotation.z = Math.PI; s.scale.set(1, 0.55, 0.35); });
      [-1.25, 1.25].forEach((x) => { for (let k = 0; k < 3; k++) M(Cy(0.07, 0.11, 1.1, 8), k % 2 ? dark : vel, x + (k - 1) * 0.08 * Math.sign(-x), 3.5, 0.02 + k * 0.02); });
      [-1.2, 1.2].forEach((x) => M(Sp(0.07, 8, 6), BRASS, x, 3.0, 0.06));
      break;
    }
    case 'star_chart': {
      const tex = intCanvas('starchart', 48, 60, (x) => {
        x.fillStyle = '#1a1c24'; x.fillRect(0, 0, 48, 60); x.strokeStyle = '#d8c890'; x.strokeRect(2.5, 2.5, 43, 55);
        x.beginPath(); x.arc(24, 30, 18, 0, Math.PI * 2); x.stroke();
        const cons = [[[14, 20], [18, 16], [24, 18], [28, 14]], [[16, 34], [22, 30], [28, 34], [24, 40], [16, 34]], [[30, 24], [34, 28], [36, 36]]];
        x.strokeStyle = 'rgba(220,210,170,0.6)';
        cons.forEach((c) => { x.beginPath(); c.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); });
        x.fillStyle = '#fff4c8'; cons.flat().forEach(([a, b]) => x.fillRect(a - 1, b - 1, 2, 2));
        x.fillStyle = 'rgba(255,255,255,0.6)'; for (let i = 0; i < 30; i++) x.fillRect((i * 13) % 44 + 2, (i * 31) % 54 + 3, 1, 1);
      });
      M(Bx(0.92, 1.14, 0.03), intTexMat({ map: tex }), 0, 2.35, 0);
      M(Bx(0.98, 0.04, 0.05), 0x2a2018, 0, 2.94, 0.01); M(Bx(0.98, 0.04, 0.05), 0x2a2018, 0, 1.76, 0.01);
      break;
    }
    case 'travel_trunk': {
      M(Bx(0.92, 0.5, 0.44), 0x7a4a2a, 0, 0.27, 0);
      M(Bx(0.94, 0.04, 0.46), 0x5a341c, 0, 0.36, 0);
      [-0.3, 0.3].forEach((x) => M(Bx(0.05, 0.52, 0.46), 0x4a2a16, x, 0.27, 0));
      [-0.46, 0.46].forEach((x) => [0.04, 0.5].forEach((y) => M(Bx(0.04, 0.06, 0.46), BRASS, x, y, 0)));
      M(new THREE.TorusGeometry(0.07, 0.014, 4, 10, Math.PI), 0x3a2010, 0, 0.53, 0);
      const st = [0xe8c84a, 0x4a8ac8, 0xd85a4a, 0x6ab86a, 0xf0efe4, 0xc87ac8];
      [[-0.15, 0.2, 0.1, 0.12], [0.12, 0.17, 0.14, 0.1], [0.18, 0.4, 0.1, 0.07], [-0.12, 0.42, 0.08, 0.06], [0.0, 0.12, 0.08, 0.08], [-0.2, 0.08, 0.06, 0.05]].forEach(([x, y, w, h], i) => { const s = M(Bx(w, h, 0.005), st[i], x, y, 0.223); s.rotation.z = (i - 2.5) * 0.12; });
      break;
    }
    case 'ficus_tree': {
      M(Cy(0.26, 0.2, 0.42, 14), 0x2e2e30, 0, 0.21, 0);
      M(Cy(0.24, 0.24, 0.02, 14), 0x4a3424, 0, 0.41, 0);
      [[-0.04, 0.1], [0.05, -0.08]].forEach(([dx, r]) => { const t = M(Cy(0.025, 0.035, 1.3, 6), 0x6a5a44, dx, 1.05, 0); t.rotation.z = r; });
      const lv = [0x2e4a2a, 0x3a5a30, 0x26401f, 0x446a38];
      for (let i = 0; i < 70; i++) {
        const a = i * 2.39996, y = 0.95 + (i / 70) * 1.2, r = 0.42 * Math.sin((i / 70) * Math.PI * 0.9 + 0.3);
        const l = M(Sp(0.08, 5, 4), lv[i % 4], Math.cos(a) * r, y, Math.sin(a) * r); l.scale.set(1.4, 0.35, 0.75); l.rotation.set(a, a * 0.5, 0.4);
      }
      break;
    }
    case 'night_painting': {
      const tex = intCanvas('swirlnight', 64, 48, (x) => {
        const gr = x.createLinearGradient(0, 0, 0, 48); gr.addColorStop(0, '#1e3a7a'); gr.addColorStop(1, '#3a5a9a'); x.fillStyle = gr; x.fillRect(0, 0, 64, 48);
        x.lineWidth = 2;
        [[18, 14, 9, '#8ab0e8'], [36, 12, 7, '#a8c4f0'], [26, 22, 6, '#6a90d8']].forEach(([a, b, r, c]) => { x.strokeStyle = c; x.beginPath(); for (let t = 0; t < 12; t += 0.2) { const rr = r * (1 - t / 14); x.lineTo(a + Math.cos(t) * rr, b + Math.sin(t) * rr * 0.6); } x.stroke(); });
        x.fillStyle = '#f8e070'; [[52, 8, 4], [8, 8, 2], [44, 20, 2], [12, 22, 2], [58, 18, 2]].forEach(([a, b, r]) => { x.beginPath(); x.arc(a, b, r, 0, Math.PI * 2); x.fill(); });
        x.fillStyle = '#2a3a4a'; x.beginPath(); x.moveTo(0, 40); x.quadraticCurveTo(20, 30, 40, 36); x.quadraticCurveTo(54, 32, 64, 36); x.lineTo(64, 48); x.lineTo(0, 48); x.fill();
        x.fillStyle = '#e8c860'; [[28, 40], [34, 41], [40, 39], [46, 41]].forEach(([a, b]) => x.fillRect(a, b, 2, 2));
        x.fillStyle = '#1a2418'; x.beginPath(); x.moveTo(10, 48); x.quadraticCurveTo(6, 30, 12, 14); x.quadraticCurveTo(16, 30, 16, 48); x.fill();
      });
      M(Bx(1.1, 0.84, 0.03), intTexMat({ map: tex }), 0, 2.55, 0);
      const GOLD = intMat(0xc8a04a);
      [[0, 2.99, 1.26, 0.08], [0, 2.11, 1.26, 0.08]].forEach(([x, y, w, h]) => M(Bx(w, h, 0.07), GOLD, x, y, 0.01));
      [-0.59, 0.59].forEach((x) => M(Bx(0.08, 0.96, 0.07), GOLD, x, 2.55, 0.01));
      break;
    }
  }
  const dy = { shell_sconce: -0.45, star_chart: -0.4, night_painting: -0.5, red_drape: -0.4 }[type]; // 벽걸이는 다른 가구들과 같은 눈높이(약 1.8~2.3)에 오게
  if (dy) g.children.forEach((c) => { c.position.y += dy; });
  return g;
}
