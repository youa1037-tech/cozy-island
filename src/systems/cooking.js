// ============================================================================
// [요리] 조리대 · 기본 재료 · 레시피 · 먹기(작은 효과) · 팔기 · 요리 도감
//       + 2단계: 손맛 게임(⭐1~3) · 같이 요리(옆에 있으면 +⭐, 하나씩 나눠 가짐) · 나눠 먹기
//       + 3단계: 상 차리기(테이블 위 3D 접시 · 누구나 먹거나 가져감) · 원목 식탁 · 계절·행사 레시피
//
//  🍳 조리대: 주방 아일랜드 · 레트로 가스레인지(집 안) · 모닥불 · 벽난로  → 앞에서 E
//     - 굽기·끓이기는 어디서나, 빵·케이크·파이(굽는 과자)는 주방 조리대에서만
//     - 조리대마다 원래 하던 일(커피 · 불 쬐기)도 요리 창에서 버튼 하나로
//  🧂 기본 재료: 상점 '재료' 탭 (밀가루·쌀·달걀·우유·설탕·버터)
//  📖 레시피: 처음 5개는 알고 시작 · 새 재료를 처음 손에 넣으면 그 재료 레시피가 떠오름 (섬 공용)
//  😋 먹기: 3분짜리 작은 효과 (한 번에 하나, 새로 먹으면 바뀜)
//     달리기 +15% · 낚시(물고기가 더 멀리서 다가옴) · 곤충이 덜 놀람 · 다음 집중 보상 +10%
//  💰 팔기: 재료 값 × 1.4 정도
//  - 섬 공용 기록: state.cook = { known: {rid:1}, made: {rid:n} }
//  - 온라인: 요리·먹기는 방장이 처리(rpc 'cook'·'eat'), 먹기 효과는 fx 'cookBuff'로 손님 화면에도
// ============================================================================
const BASE_INGS = {
  flour: { id: 'ing_flour', name: '밀가루', icon: '🌾', price: 30 },
  rice: { id: 'ing_rice', name: '쌀', icon: '🍚', price: 30 },
  egg: { id: 'ing_egg', name: '달걀', icon: '🥚', price: 40 },
  milk: { id: 'ing_milk', name: '우유', icon: '🥛', price: 40 },
  sugar: { id: 'ing_sugar', name: '설탕', icon: '🍬', price: 25 },
  butter: { id: 'ing_butter', name: '버터', icon: '🧈', price: 50 },
};
const VEG_CROPS = ['turnip', 'potato', 'cauliflower', 'tomato', 'corn', 'eggplant', 'sweetpotato', 'cabbage', 'snowpea', 'pumpkin'];
// 재료 표기: 'crop:id' · 'fish:*' · 'fish:id' · 'veg'(아무 채소) · 'res:apple' · 'mush'(아무 버섯) · 'ing:flour'
// st: 'any' 어디서나 · 'stove' 주방 조리대만 / buff: speed · fish · bug · focus
const COOK_RECIPES = [
  { id: 'roast_sweetpotato', name: '군고구마', icon: '🍠', ings: ['crop:sweetpotato'], st: 'any', buff: 'speed', start: 1 },
  { id: 'baked_potato', name: '버터 감자구이', icon: '🥔', ings: ['crop:potato', 'ing:butter'], st: 'any', buff: 'speed', start: 1 },
  { id: 'grilled_fish', name: '생선구이', icon: '🐟', ings: ['fish:*'], st: 'any', buff: 'fish', start: 1 },
  { id: 'veg_soup', name: '채소 수프', icon: '🍲', ings: ['veg', 'veg'], st: 'any', buff: 'bug', start: 1 },
  { id: 'omelette', name: '오믈렛', icon: '🍳', ings: ['ing:egg', 'ing:egg', 'ing:milk'], st: 'any', buff: 'focus', start: 1 },
  { id: 'butter_corn', name: '버터 옥수수', icon: '🌽', ings: ['crop:corn', 'ing:butter'], st: 'any', buff: 'speed' },
  { id: 'tomato_pasta', name: '토마토 파스타', icon: '🍝', ings: ['crop:tomato', 'crop:tomato', 'ing:flour'], st: 'any', buff: 'bug' },
  { id: 'fish_onigiri', name: '생선 주먹밥', icon: '🍙', ings: ['fish:*', 'ing:rice'], st: 'any', buff: 'fish' },
  { id: 'pea_rice', name: '완두콩밥', icon: '🍚', ings: ['crop:snowpea', 'ing:rice'], st: 'any', buff: 'bug' },
  { id: 'eggplant_grill', name: '가지구이', icon: '🍆', ings: ['crop:eggplant', 'crop:eggplant'], st: 'any', buff: 'speed' },
  { id: 'mush_saute', name: '버섯 버터구이', icon: '🍄', ings: ['mush', 'ing:butter'], st: 'any', buff: 'bug' },
  { id: 'squid_grill', name: '오징어구이', icon: '🦑', ings: ['fish:squid'], st: 'any', buff: 'fish' },
  { id: 'strawberry_milk', name: '딸기 우유', icon: '🍓', ings: ['crop:strawberry', 'ing:milk'], st: 'any', buff: 'focus' },
  { id: 'coconut_juice', name: '코코넛 주스', icon: '🥥', ings: ['res:coconut'], st: 'any', buff: 'speed' },
  { id: 'grape_jelly', name: '포도 젤리', icon: '🍇', ings: ['crop:grape', 'crop:grape', 'ing:sugar'], st: 'stove', buff: 'focus' },
  { id: 'blueberry_muffin', name: '블루베리 머핀', icon: '🧁', ings: ['crop:blueberry', 'ing:flour', 'ing:egg'], st: 'stove', buff: 'focus' },
  { id: 'strawberry_cake', name: '딸기 케이크', icon: '🍰', ings: ['crop:strawberry', 'crop:strawberry', 'ing:flour', 'ing:egg'], st: 'stove', buff: 'focus' },
  { id: 'apple_pie', name: '애플파이', icon: '🥧', ings: ['res:apple', 'res:apple', 'ing:flour', 'ing:sugar'], st: 'stove', buff: 'focus' },
  { id: 'pumpkin_pie', name: '호박 파이', icon: '🎃', ings: ['crop:pumpkin', 'ing:flour', 'ing:sugar'], st: 'stove', buff: 'focus' },
  { id: 'tuna_sushi', name: '참치 초밥', icon: '🍣', ings: ['fish:tuna', 'ing:rice'], st: 'any', buff: 'fish' },
  { id: 'eel_bowl', name: '장어덮밥', icon: '🍱', ings: ['fish:eel', 'ing:rice'], st: 'any', buff: 'speed' },
  // 계절·행사 레시피: 그 때가 되면 떠오르고, 그 때에만 만들 수 있음
  { id: 'sakura_dango', name: '벚꽃 경단', icon: '🍡', ings: ['ing:rice', 'ing:sugar', 'res:flower'], st: 'any', buff: 'speed', when: { season: 0 } },
  { id: 'melon_bingsu', name: '멜론 빙수', icon: '🍧', ings: ['crop:melon', 'ing:milk', 'ing:sugar'], st: 'any', buff: 'speed', when: { season: 1 } },
  { id: 'pumpkin_stew', name: '호박 스튜', icon: '🥘', ings: ['crop:pumpkin', 'ing:milk', 'ing:butter'], st: 'any', buff: 'bug', when: { season: 2 } },
  { id: 'hot_choco', name: '핫초코', icon: '☕', ings: ['ing:milk', 'ing:sugar'], st: 'any', buff: 'focus', when: { season: 3 } },
  { id: 'xmas_cake', name: '크리스마스 케이크', icon: '🎂', ings: ['crop:strawberry', 'ing:flour', 'ing:egg', 'ing:sugar'], st: 'stove', buff: 'focus', when: { ev: ['xmas_season', 'xmas'] } },
  { id: 'gingerbread', name: '진저브레드 쿠키', icon: '🍪', ings: ['ing:flour', 'ing:sugar', 'ing:butter'], st: 'stove', buff: 'speed', when: { ev: ['xmas_season', 'xmas'] } },
  { id: 'tteokguk', name: '떡국', icon: '🥣', ings: ['ing:rice', 'ing:rice', 'ing:egg'], st: 'any', buff: 'focus', when: { ev: ['countdown', 'newyear'] } },
];
const COOK_SEASON_TXT = ['🌸 봄에만', '🌿 여름에만', '🍁 가을에만', '❄️ 겨울에만'];
function cookWhenOk(r) {
  if (!r.when) return true;
  if (r.when.season !== undefined) return seasonOf(state.day) === r.when.season;
  if (r.when.ev) { const on = eventActiveNow(dateCtx()).map((e) => e.id); return r.when.ev.some((id) => on.includes(id)); }
  return true;
}
function cookWhenText(r) { return !r.when ? '' : r.when.season !== undefined ? COOK_SEASON_TXT[r.when.season] : '🎄 행사 기간에만'; }
// 접시 위 모양: [모양, 색1, 색2] — bowl 국그릇 · plate 접시 위 덩어리 · fish 생선 · cake 케이크 · pie 파이 · cup 컵 · stick 꼬치
const DISH_LOOK = {
  roast_sweetpotato: ['plate', 0x9c4a5a, 0xffc86a], baked_potato: ['plate', 0xc9a06a, 0xfff0a0], grilled_fish: ['fish', 0xb98a5a, 0xd9c7a0],
  veg_soup: ['bowl', 0xe8a04a, 0x6cbf58], omelette: ['plate', 0xffd85a, 0xe84a3a], butter_corn: ['plate', 0xf3cf4a, 0xfff3b0],
  tomato_pasta: ['bowl', 0xe85a3a, 0xf3d68a], fish_onigiri: ['plate', 0xfafafa, 0x2f3a2f], pea_rice: ['bowl', 0xf7f3e8, 0x7cc45a],
  eggplant_grill: ['plate', 0x7a3f9e, 0xc78a3a], mush_saute: ['plate', 0xb5713c, 0xffe08a], squid_grill: ['stick', 0xf0d8c0, 0xc8783a],
  strawberry_milk: ['cup', 0xffb8cc, 0xffffff], coconut_juice: ['cup', 0xfffaf0, 0x7a4b2a], grape_jelly: ['cake', 0x8a4aa8, 0xb88ad0],
  blueberry_muffin: ['cake', 0xc98d4a, 0x4a5ab8], strawberry_cake: ['cake', 0xfffaf0, 0xe8443a], apple_pie: ['pie', 0xe0a050, 0xb8702a],
  pumpkin_pie: ['pie', 0xf39224, 0xc98d4a], tuna_sushi: ['plate', 0xd84a5a, 0xfafafa], eel_bowl: ['bowl', 0x7a4a2a, 0xfafafa],
  sakura_dango: ['stick', 0xffc0d8, 0x9ad88a], melon_bingsu: ['cup', 0xc8eaa0, 0xffffff], pumpkin_stew: ['bowl', 0xf3a040, 0xfff0d8],
  hot_choco: ['cup', 0x7a4a2a, 0xfff0e0], xmas_cake: ['cake', 0xffffff, 0xe8443a], gingerbread: ['plate', 0xb8702a, 0xffffff], tteokguk: ['bowl', 0xfaf6ea, 0xffd85a],
};
const COOK_BUFFS = {
  speed: { icon: '👟', name: '가벼운 발걸음', desc: '3분 동안 달리기 +15%', sec: 180 },
  fish: { icon: '🎣', name: '낚시 집중', desc: '3분 동안 물고기가 더 멀리서 다가와요', sec: 180 },
  bug: { icon: '🦋', name: '살금살금', desc: '3분 동안 곤충이 덜 놀라요', sec: 180 },
  focus: { icon: '🍅', name: '든든한 간식', desc: '다음 집중 보상 +10% (40분 안)', sec: 2400 },
};
const COOK_ST = { kitchen_island: 'stove', retro_stove: 'stove', campfire: 'fire', fireplace: 'fire' };
const COOK = { buff: {}, st: null, game: null };
// 별점: ⭐1 보통 · ⭐2 · ⭐3 — 값과 효과 시간이 늘어남
const COOK_STAR = [null, { price: 1, dur: 1 }, { price: 1.25, dur: 1.3 }, { price: 1.6, dur: 1.6 }];
function dishParse(id) { const m = /^dish_(.+?)(?:_s([23]))?$/.exec(String(id)); return m ? { r: recipeOf(m[1]), s: m[2] ? +m[2] : 1 } : { r: null, s: 1 }; }
function dishId(rid, s) { return 'dish_' + rid + (s > 1 ? '_s' + s : ''); }
function starText(s) { return '★'.repeat(s) + '☆'.repeat(3 - s); }
// 같이 요리: 상대가 같은 조리대 곁에 있으면
function cookHelper(pid, x, z) {
  const q = players.find((o) => o && o.id !== pid && o.visible);
  if (!q || !bothActive() || q.fishing || (q.sit && !q.sit.furn)) return null;
  return Math.hypot(q.x - x, q.z - z) < 2.8 ? q : null;
}

function cookState() {
  if (!state.cook || typeof state.cook !== 'object') state.cook = {};
  if (!state.cook.known) state.cook.known = {};
  if (!state.cook.made) state.cook.made = {};
  return state.cook;
}
function cookKnown(r) { return r.start || !!cookState().known[r.id]; }
function recipeOf(id) { return COOK_RECIPES.find((r) => r.id === id); }

// ---------------------------------------------------------------- 재료 맞추기
function ingTest(spec) {
  const [g, v] = spec.split(':');
  if (g === 'crop') { const re = new RegExp('^crop_' + v + '(_q\\d)?$'); return (id) => re.test(id); }
  if (g === 'fish') return v === '*' ? (id) => /^fish_/.test(id) : (id) => id === 'fish_' + v;
  if (g === 'veg') return (id) => { const m = /^crop_([a-z]+)(_q\d)?$/.exec(id); return !!m && VEG_CROPS.includes(m[1]); };
  if (g === 'mush') return (id) => id === 'res_mush' || id === 'res_mush_red';
  if (g === 'res') return (id) => id === 'res_' + v;
  if (g === 'ing') return (id) => id === BASE_INGS[v].id;
  return () => false;
}
function ingLabel(spec) {
  const [g, v] = spec.split(':');
  if (g === 'crop') return CROPS[v] ? CROPS[v].icon + CROPS[v].name : v;
  if (g === 'fish') { if (v === '*') return '🐟아무 생선'; const f = FISH_LIST.find((s) => s.id === v); return f ? f.icon + f.name : v; }
  if (g === 'veg') return '🥬아무 채소';
  if (g === 'mush') return '🍄버섯';
  if (g === 'res') { const R = { apple: '🍎사과', coconut: '🥥코코넛', flower: '🌸꽃' }; return R[v] || v; }
  if (g === 'ing') return BASE_INGS[v].icon + BASE_INGS[v].name;
  return spec;
}
// 이 레시피를 지금 만들 수 있으면 [쓸 아이템 목록], 아니면 null (싼 것부터 씀)
function cookPlan(r) {
  const H = state.inventory.harvest, used = {};
  const plan = [];
  for (const spec of r.ings) {
    const t = ingTest(spec);
    const cand = Object.values(H).filter((it) => it.count - (used[it.id] || 0) > 0 && t(it.id)).sort((a, b) => a.price - b.price);
    if (!cand.length) return null;
    used[cand[0].id] = (used[cand[0].id] || 0) + 1;
    plan.push(cand[0]);
  }
  return plan;
}
function ingHave(spec) { const t = ingTest(spec); return Object.values(state.inventory.harvest).some((it) => it.count > 0 && t(it.id)); }

// ---------------------------------------------------------------- 레시피 떠오르기 (새 재료를 처음 손에 넣으면)
function cookNoticeItem(id) {
  if (!id || /^dish_/.test(id)) return;
  const C = cookState();
  COOK_RECIPES.forEach((r) => {
    if (cookKnown(r) || r.when) return;
    const key = r.ings.find((s) => !s.startsWith('ing:'));
    if (key && ingTest(key)(id)) {
      C.known[r.id] = 1;
      if (!title.on) setTimeout(() => showToast(`📖 새 레시피: ${r.icon} ${r.name}`), 400);
    }
  });
}
function cookScanInventory() { Object.values(state.inventory.harvest).forEach((it) => { if (it.count > 0) cookNoticeItem(it.id); }); }

// ---------------------------------------------------------------- 조리대 찾기
function cookStation(p) {
  if (p.sit || p.fishing || state.insideShop || state.insideMuseum) return null;
  if (state.tool === 'decor') return null;
  const fx = p.x + Math.sin(p.rotY) * 0.7, fz = p.z + Math.cos(p.rotY) * 0.7;
  const list = state.insideHouse ? (state.houses[state.insideHouse].furniture || []).map((f) => [f, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z]) : state.placedFurniture.map((f) => [f, f.x, f.z]);
  let best = null, bd = Infinity;
  list.forEach(([f, x, z]) => {
    if (!COOK_ST[f.type]) return;
    const d = Math.hypot(fx - x, fz - z);
    const lim = f.type === 'kitchen_island' ? 1.7 : 1.9;
    if (d < lim && d < bd) { bd = d; best = { f, x, z, kind: COOK_ST[f.type] }; }
  });
  return best;
}
function cookPrompt(p) { const s = cookStation(p); return s ? (s.kind === 'fire' ? '🍳 요리 · 🔥 불 쬐기' : '🍳 요리하기') : ''; }
function tryCookAction(p) {
  if (typeof NET !== 'undefined' && NET.remote) return false;
  const s = cookStation(p);
  if (!s) return false;
  p.rotY = Math.atan2(s.x - p.x, s.z - p.z);
  openCookModal(s, p.id);
  return true;
}

// ---------------------------------------------------------------- 요리 창
function openCookModal(st, pid) {
  COOK.st = st; COOK.pid = pid || 1; COOK.mode = 'cook';
  const h = document.getElementById('cook-title'); if (h) h.textContent = '🍳 요리';
  ACTIVE_PID = COOK.pid;
  cookScanInventory();
  renderCookModal();
  document.getElementById('cook-modal').classList.add('show');
  SFX.ui();
}
function closeCookModal() { cookGameAbort(); document.getElementById('cook-modal').classList.remove('show'); }
function renderCookModal() {
  const body = document.getElementById('cook-body');
  if (!body) return;
  if (COOK.mode === 'table') { renderTableModal(); return; }
  ACTIVE_PID = COOK.pid || 1;
  const st = COOK.st;
  body.innerHTML = '';
  const top = document.createElement('div'); top.className = 'cook-top';
  const t = document.createElement('span'); t.textContent = st && st.kind === 'fire' ? '🔥 불 위에서 굽고 끓여요' : '🍳 주방 조리대';
  top.appendChild(t);
  if (st) {
    const alt = document.createElement('button'); alt.type = 'button'; alt.className = 'focus-btn';
    alt.textContent = st.kind === 'fire' ? '🔥 불 쬐기' : '☕ 커피';
    alt.onclick = () => { closeCookModal(); cookAlt(st.kind === 'fire' ? 'warm' : 'coffee', st.x, st.z); };
    const wrap = document.createElement('span'); wrap.style.cssText = 'display:flex;gap:6px';
    if (st.f && COOK_TABLES[st.f.type]) { const tb = document.createElement('button'); tb.type = 'button'; tb.className = 'focus-btn'; tb.textContent = '🍽️ 상 차리기'; tb.onclick = () => openTableModal(st.f, COOK.pid); wrap.appendChild(tb); }
    wrap.appendChild(alt); top.appendChild(wrap);
  }
  body.appendChild(top);
  const buffNow = COOK.buff[COOK.pid];
  if (buffNow && buffNow.until > Date.now()) {
    const b = document.createElement('div'); b.className = 'cook-buffnow';
    const B = COOK_BUFFS[buffNow.k];
    b.textContent = `지금 효과: ${B.icon} ${B.name} · ${cookLeftText(buffNow)}`;
    body.appendChild(b);
  }
  const known = COOK_RECIPES.filter(cookKnown);
  const rows = known.map((r) => ({ r, plan: cookPlan(r), okSt: (r.st === 'any' || (st && st.kind === 'stove')) && cookWhenOk(r) }))
    .sort((a, b) => (b.plan && b.okSt ? 1 : 0) - (a.plan && a.okSt ? 1 : 0));
  const list = document.createElement('div'); list.className = 'cook-list';
  rows.forEach(({ r, plan, okSt }) => {
    const row = document.createElement('div'); row.className = 'cook-row' + (plan && okSt ? ' can' : '');
    const ico = document.createElement('div'); ico.className = 'cook-ico'; ico.textContent = r.icon;
    const mid = document.createElement('div'); mid.className = 'cook-mid';
    const nm = document.createElement('div'); nm.className = 'cook-name';
    nm.textContent = r.name + ((cookState().made[r.id] || 0) ? '' : ' ✨');
    const ings = document.createElement('div'); ings.className = 'cook-ings';
    r.ings.forEach((s) => { const c = document.createElement('span'); c.className = 'cook-ing' + (ingHave(s) ? ' have' : ''); c.textContent = ingLabel(s); ings.appendChild(c); });
    const B = COOK_BUFFS[r.buff];
    const fx = document.createElement('div'); fx.className = 'cook-fx'; fx.textContent = `${B.icon} ${B.name}${r.st === 'stove' ? ' · 주방에서만' : ''}${r.when ? ' · ' + cookWhenText(r) : ''}`;
    mid.append(nm, ings, fx);
    const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'shop-btn';
    btn.textContent = '만들기';
    btn.disabled = !(plan && okSt);
    btn.onclick = () => { cookStartGame(r); };
    row.append(ico, mid, btn);
    list.appendChild(row);
  });
  body.appendChild(list);
  const left = COOK_RECIPES.length - known.length;
  if (left > 0) { const h = document.createElement('div'); h.className = 'cook-more'; h.textContent = `❔ 아직 모르는 레시피 ${left}개 · 새 재료를 구하면 떠올라요`; body.appendChild(h); }
}

// ---------------------------------------------------------------- 손맛 게임: 움직이는 표시가 노란 칸에 올 때 '젓기' 3번
function cookStartGame(r) {
  const st = COOK.st || { kind: 'fire', x: 0, z: 0 };
  if (!cookPlan(r)) { showToast('재료가 모자라요'); return; }
  const helper = cookHelper(COOK.pid, st.x, st.z);
  const G = COOK.game = { r, round: 0, hits: [], pos: 0, dir: 1, speed: 0.9, zone: 0, w: 0.24, t0: 0, raf: 0, done: false, helper: !!helper, lock: 0 };
  const body = document.getElementById('cook-body');
  body.innerHTML = `<div class="cg">
    <div class="cg-title">${r.icon} ${r.name}</div>
    <div class="cg-sub">노란 칸에 왔을 때 눌러요 (3번)${G.helper ? '<span class="cg-duo">👫 같이 요리 +⭐</span>' : ''}</div>
    <div class="cg-bar"><div class="cg-zone"></div><div class="cg-mark"></div></div>
    <div class="cg-pips"><span></span><span></span><span></span></div>
    <button type="button" class="cg-btn">🥄 젓기!</button>
    <div class="cg-res"></div></div>`;
  body.querySelector('.cg-btn').addEventListener('pointerdown', (e) => { e.preventDefault(); cookGameHit(); });
  cookGameRound();
  let last = performance.now();
  const loop = (now) => {
    if (COOK.game !== G || G.done) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    G.pos += G.dir * G.speed * dt;
    if (G.pos > 1) { G.pos = 2 - G.pos; G.dir = -1; } else if (G.pos < 0) { G.pos = -G.pos; G.dir = 1; }
    const mk = body.querySelector('.cg-mark'); if (mk) mk.style.left = (G.pos * 100) + '%';
    G.raf = requestAnimationFrame(loop);
  };
  G.raf = requestAnimationFrame(loop);
  SFX.ui();
}
function cookGameRound() {
  const G = COOK.game, body = document.getElementById('cook-body');
  G.w = [0.24, 0.19, 0.15][G.round];
  G.speed = [0.95, 1.25, 1.6][G.round];
  G.zone = 0.12 + Math.random() * (0.76 - G.w);
  const z = body.querySelector('.cg-zone');
  if (z) { z.style.left = (G.zone * 100) + '%'; z.style.width = (G.w * 100) + '%'; }
}
function cookGameHit() {
  const G = COOK.game;
  if (!G || G.done || performance.now() < G.lock) return;
  G.lock = performance.now() + 180;
  const c = G.zone + G.w / 2, d = Math.abs(G.pos - c);
  const sc = d <= G.w / 2 ? 2 : d <= G.w ? 1 : 0;
  G.hits.push(sc);
  const body = document.getElementById('cook-body');
  const pip = body.querySelectorAll('.cg-pips span')[G.round];
  if (pip) { pip.className = ['miss', 'ok', 'good'][sc]; pip.textContent = ['💧', '👍', '✨'][sc]; }
  const bar = body.querySelector('.cg-bar'); if (bar) { bar.classList.remove('flash0', 'flash1', 'flash2'); void bar.offsetWidth; bar.classList.add('flash' + sc); }
  if (sc === 2) SFX.coin(); else if (sc === 1) SFX.pickup(); else SFX.drop();
  if (navigator.vibrate) try { navigator.vibrate(sc ? 15 : 40); } catch (e) {}
  G.round += 1;
  if (G.round < 3) { cookGameRound(); return; }
  G.done = true; cancelAnimationFrame(G.raf);
  const total = G.hits.reduce((a, b) => a + b, 0);
  const s = total >= 5 ? 3 : total >= 3 ? 2 : 1;
  const shown = Math.min(3, s + (G.helper ? 1 : 0));
  const res = body.querySelector('.cg-res');
  if (res) res.innerHTML = `<b>${starText(shown)}</b> ${['', '괜찮아요!', '맛있겠다!', '완벽해요!'][shown]}`;
  const btn = body.querySelector('.cg-btn'); if (btn) btn.disabled = true;
  const st = COOK.st || { kind: 'fire' };
  setTimeout(() => {
    if (COOK.game !== G) return;
    COOK.game = null;
    ACTIVE_PID = COOK.pid || 1;
    cookMake(G.r.id, st.kind, s, st.x, st.z);
    renderCookModal();
  }, 900);
}
function cookGameAbort() { const G = COOK.game; if (G) { G.done = true; cancelAnimationFrame(G.raf); COOK.game = null; } }

// ---------------------------------------------------------------- 만들기 · 먹기
function cookMake(rid, stKind, stars, sx, sz) {
  const r = recipeOf(rid);
  if (!r) return;
  const pid = ACTIVE_PID, p = players[pid - 1];
  let s = Math.max(1, Math.min(3, stars | 0 || 1));
  const helper = isFinite(sx) && isFinite(sz) ? cookHelper(pid, +sx, +sz) : null;
  if (helper) s = Math.min(3, s + 1);
  if (!cookKnown(r)) return;
  if (r.st === 'stove' && stKind !== 'stove') { showToast('🍰 굽는 과자는 주방 조리대에서 만들어요'); return; }
  if (!cookWhenOk(r)) { showToast(`${r.icon} ${cookWhenText(r)} 만들 수 있어요`); return; }
  const plan = cookPlan(r);
  if (!plan) { showToast('재료가 모자라요'); return; }
  let value = 0;
  plan.forEach((it) => { it.count -= 1; value += it.price; });
  const price = Math.max(30, Math.round(value * 1.4 * COOK_STAR[s].price / 10) * 10);
  const did = dishId(r.id, s), dname = r.name + (s > 1 ? ' ' + '★'.repeat(s) : '');
  const H = state.inventory.harvest;
  if (H[did]) H[did].price = Math.max(H[did].price, price);
  addHarvestItem(did, dname, r.icon, H[did] ? H[did].price : price);
  const C = cookState();
  const first = !C.made[r.id];
  C.made[r.id] = (C.made[r.id] || 0) + 1;
  if (!C.best) C.best = {};
  C.best[r.id] = Math.max(C.best[r.id] || 0, s);
  if (helper) { // 도와준 사람도 한 접시
    withPid(helper.id, () => addHarvestItem(did, dname, r.icon, price));
    playAnim(helper, 'warm', 1.6);
    helper.rotY = Math.atan2(sx - helper.x, sz - helper.z);
    setBubble(helper.id, '🔪', 1.0);
    setTimeout(() => { setBubble(helper.id, '💕', 1.4); if (p) setBubble(p.id, '💕', 1.4); }, 1200);
    addBond('play', 2, 8);
    statInc('cookTogether');
  }
  statInc('cook');
  if (p) {
    playAnim(p, 'warm', 1.6);
    setBubble(p.id, '🍳', 1.0);
    setTimeout(() => setBubble(p.id, r.icon, 1.6), 1100);
    const fx = p.x + Math.sin(p.rotY) * 0.9, fz = p.z + Math.cos(p.rotY) * 0.9;
    spawnBurst(fx, groundHeightAt(fx, fz) + 1.2, fz, 0xffffff, 8);
    setTimeout(() => spawnBurst(fx, groundHeightAt(fx, fz) + 1.4, fz, 0xffe6a8, 10), 900);
  }
  SFX.plant(); setTimeout(() => SFX.harvest(), 900);
  showToast(`${r.icon} ${r.name} ${starText(s)}${helper ? ' · 👫 같이 만들어 하나씩!' : ''}${first ? ' · 처음!' : ''}`);
  if (first) islandLog(`${r.icon} ${helper ? '둘이 같이' : pid + 'P가'} 처음으로 ${r.name}을(를) 만들었어요`);
  renderSubBar(); saveGame();
  if (document.getElementById('cook-modal').classList.contains('show')) renderCookModal();
}
function cookBuffFor(r, s, mult) {
  const B = COOK_BUFFS[r.buff];
  return { k: r.buff, s, until: Date.now() + B.sec * 1000 * COOK_STAR[s].dur * (mult || 1) };
}
function cookGiveBuff(pid, b) { cookSetBuff(pid, b); if (isHost() && pid === 2) netFx({ k: 'cookBuff', pid, b }); }
function cookEatFx(p, r) {
  if (!p) return;
  playAnim(p, 'drink', 2.2);
  setBubble(p.id, r.icon, 1.1);
  setTimeout(() => setBubble(p.id, ['😋', '😊', '✨', '💛'][Math.floor(Math.random() * 4)], 1.6), 1200);
}
function cookEat(itemId) {
  const pid = ACTIVE_PID, p = players[pid - 1];
  const it = state.inventory.harvest[itemId];
  const { r, s } = dishParse(itemId);
  if (!it || it.count <= 0 || !r) return;
  it.count -= 1;
  cookGiveBuff(pid, cookBuffFor(r, s));
  cookEatFx(p, r);
  SFX.pickup();
  showToast(`😋 ${r.name} 냠! ${COOK_BUFFS[r.buff].icon} ${COOK_BUFFS[r.buff].name}`);
  statInc('eat');
  renderSubBar(); saveGame();
}
// 나눠 먹기: 옆에 있는 친구와 한 접시를 같이 → 둘 다 효과 · 호감도 · 같은 자리에 앉아 있으면 효과 2배
function cookShareTarget(pid) {
  const p = players[pid - 1], q = players.find((o) => o && o.id !== pid && o.visible);
  if (!p || !q || !bothActive()) return null;
  return Math.hypot(p.x - q.x, p.z - q.z) < 3.2 ? q : null;
}
function cookShare(itemId) {
  const pid = ACTIVE_PID, p = players[pid - 1];
  const it = state.inventory.harvest[itemId];
  const { r, s } = dishParse(itemId);
  const q = cookShareTarget(pid);
  if (!it || it.count <= 0 || !r) return;
  if (!q) { showToast('친구가 옆에 있어야 나눠 먹을 수 있어요'); return; }
  it.count -= 1;
  const picnic = !!(p.sit && q.sit && p.sit.furn && p.sit.furn === q.sit.furn);
  const mult = picnic ? 2 : 1;
  cookGiveBuff(pid, cookBuffFor(r, s, mult));
  cookGiveBuff(q.id, cookBuffFor(r, s, mult));
  if (!p.sit) p.rotY = Math.atan2(q.x - p.x, q.z - p.z);
  if (!q.sit) q.rotY = Math.atan2(p.x - q.x, p.z - q.z);
  cookEatFx(p, r);
  setTimeout(() => cookEatFx(q, r), 350);
  setTimeout(() => { setBubble(p.id, '💕', 1.5); setBubble(q.id, '💕', 1.5); spawnBurst((p.x + q.x) / 2, groundHeightAt(p.x, p.z) + 2.1, (p.z + q.z) / 2, 0xff8fb8, 10); }, 2000);
  addBond('gift', picnic ? 4 : 3, 10);
  SFX.pickup();
  showToast(`🍽️ ${r.name}을(를) 나눠 먹었어요${picnic ? ' · 🧺 나란히 앉아서 효과 2배!' : ''}`);
  statInc('share');
  islandLog(`🍽️ 둘이서 ${r.name}을(를) 나눠 먹었어요`);
  renderSubBar(); saveGame();
}
function cookAlt(kind, x, z) {
  const p = players[ACTIVE_PID - 1];
  if (!p) return;
  if (kind === 'warm') warmByFire(p, { x, z });
  else drinkCoffee(p);
}

// ---------------------------------------------------------------- 먹기 효과
function cookSetBuff(pid, b) { COOK.buff[pid] = b; cookBuffChip(); }
function cookBuffOn(pid, k) { const b = COOK.buff[pid]; return !!(b && b.k === k && b.until > Date.now()); }
function cookSpeedMul(p) { return p && cookBuffOn(p.id, 'speed') ? 1.15 : 1; }
function cookLureMul(p) { return p && cookBuffOn(p.id, 'fish') ? 1.4 : 1; }
function cookBugMul(p) { return p && cookBuffOn(p.id, 'bug') ? 0.45 : 1; }
// 집중 보상 +10% (한 번 쓰면 끝)
function cookFocusBonus(pid, bells, notes) {
  if (!cookBuffOn(pid, 'focus')) return 0;
  const pct = 10 + ((COOK.buff[pid].s || 1) - 1) * 3; // ⭐2 13% · ⭐3 16%
  delete COOK.buff[pid]; cookBuffChip();
  notes.push(`🍅 간식 +${pct}%`);
  return Math.round(bells * pct / 100);
}
function cookLeftText(b) { const s = Math.max(0, Math.round((b.until - Date.now()) / 1000)); return s >= 60 ? `${Math.ceil(s / 60)}분` : `${s}초`; }
function cookBuffChip() {
  let el = document.getElementById('cook-buff');
  const pid = isOnline() ? LOCAL_PID : 1;
  const b = COOK.buff[pid];
  if (!b || b.until <= Date.now()) { if (el) el.classList.remove('show'); return; }
  if (!el) {
    el = document.createElement('div'); el.id = 'cook-buff';
    document.querySelector('.hud-top-left').appendChild(el);
  }
  el.textContent = `${COOK_BUFFS[b.k].icon} ${cookLeftText(b)}`;
  el.title = COOK_BUFFS[b.k].desc;
  el.classList.add('show');
}
let _cookChipT = 0;
function tickCooking(dt) {
  _cookChipT -= dt;
  if (_cookChipT > 0) return;
  _cookChipT = 0.5;
  cookBuffChip();
  if (!title.on) { cookSeasonUnlock(); cookTablesSync(); }
}
// 계절·행사 레시피: 그 때가 오면 떠오름 (방장·혼자일 때만 기록)
let _cookSeasonT = 0;
function cookSeasonUnlock() {
  if (isGuest() || Date.now() < _cookSeasonT) return;
  _cookSeasonT = Date.now() + 5000;
  const C = cookState();
  COOK_RECIPES.forEach((r) => {
    if (!r.when || C.known[r.id] || !cookWhenOk(r)) return;
    C.known[r.id] = 1;
    showToast(`${r.when.ev ? '🎉 행사' : '🍃 제철'} 레시피: ${r.icon} ${r.name}`);
  });
}

// ---------------------------------------------------------------- 상 차리기: 테이블 위 접시 (누구나 먹거나 가져감)
//  자리: 가구 기준 (x, z), y = 상판 높이
const COOK_TABLES = {
  dining_table: { y: 0.84, spots: [[-0.52, -0.26], [0.52, -0.26], [-0.52, 0.26], [0.52, 0.26]] },
  table: { y: 0.97, spots: [[-0.62, -0.3], [0.62, -0.3], [-0.62, 0.3], [0.62, 0.3]] },
  table_round: { y: 0.68, spots: [[-0.36, -0.24], [-0.3, 0.36], [0.42, -0.36]] },
  cloth_table: { y: 0.82, spots: [[-0.24, -0.5], [-0.2, 0.5], [0.58, 0.02]] },
  low_table: { y: 0.39, spots: [[-0.27, 0.19], [0.28, -0.19]] },
  kitchen_island: { y: 0.9, spots: [[0.02, 0.22], [0.05, -0.22]] },
};
function tableWhere() { return deskWhere(); }
function tableKey(f, w) { return deskKeyFor(f, w || tableWhere()); }
function tablesObj() { const C = cookState(); if (!C.tables) C.tables = {}; return C.tables; }
function tableSlots(f, w) { const T = COOK_TABLES[f.type]; const a = tablesObj()[tableKey(f, w)] || []; return T.spots.map((_, i) => a[i] || null); }
function tableList() {
  const w = tableWhere(); if (!w) return [];
  const src = w === 'o' ? state.placedFurniture.map((f) => [f, f.x, f.z]) : (state.houses[w].furniture || []).map((f) => [f, INTERIOR_ORIGIN.x + f.x, INTERIOR_ORIGIN.z + f.z]);
  return src.filter(([f]) => COOK_TABLES[f.type]).map(([f, x, z]) => ({ f, x, z, w }));
}
function tableTarget(p) {
  if (p.sit || p.fishing || state.tool === 'decor') return null;
  const fx = p.x + Math.sin(p.rotY) * 0.7, fz = p.z + Math.cos(p.rotY) * 0.7;
  let best = null, bd = Infinity;
  tableList().forEach((t) => { if (t.f.type === 'kitchen_island') return; const d = Math.hypot(fx - t.x, fz - t.z); const lim = t.f.type === 'table' || t.f.type === 'dining_table' ? 1.8 : 1.5; if (d < lim && d < bd) { bd = d; best = t; } });
  return best;
}
function hasDish() { return Object.values(state.inventory.harvest).some((it) => it.count > 0 && /^dish_/.test(it.id)); }
function tablePrompt(p) {
  const t = tableTarget(p);
  if (!t) return '';
  const n = tableSlots(t.f, t.w).filter(Boolean).length;
  if (n) return `🍽️ 차린 상 보기 (${n})`;
  return hasDish() ? '🍽️ 상 차리기' : '';
}
function tryTableAction(p) {
  if (typeof NET !== 'undefined' && NET.remote) return false;
  if (!tablePrompt(p)) return false;
  const t = tableTarget(p);
  openTableModal(t.f, p.id);
  return true;
}
function openTableModal(f, pid) {
  COOK.mode = 'table'; COOK.tf = f; COOK.tw = tableWhere(); COOK.pid = pid || 1;
  const h = document.getElementById('cook-title'); if (h) h.textContent = '🍽️ 상 차리기';
  renderTableModal();
  document.getElementById('cook-modal').classList.add('show');
  SFX.ui();
}
function renderTableModal() {
  const body = document.getElementById('cook-body');
  ACTIVE_PID = COOK.pid || 1;
  const f = COOK.tf; if (!f) return;
  const key = tableKey(f, COOK.tw);
  body.innerHTML = '';
  const head = document.createElement('div'); head.className = 'cook-top';
  head.innerHTML = `<span>${FURNITURE_CATALOG[f.type].icon} ${FURNITURE_CATALOG[f.type].name}</span><span class="cook-fx">누구나 먹거나 가져갈 수 있어요</span>`;
  body.appendChild(head);
  const row = document.createElement('div'); row.className = 'tb-slots';
  tableSlots(f, COOK.tw).forEach((d, i) => {
    const s = document.createElement('div'); s.className = 'tb-slot' + (d ? ' full' : '');
    if (d) {
      const { r, s: st } = dishParse(d.id);
      s.innerHTML = `<div class="tb-ico">${d.i}</div><div class="tb-nm">${r ? r.name : d.n}</div><div class="tb-st">${starText(st)}</div>`;
      const b = document.createElement('div'); b.className = 'tb-btns';
      const eat = document.createElement('button'); eat.type = 'button'; eat.textContent = '😋 먹기'; eat.onclick = () => cookTableOp('eat', key, i, '');
      const take = document.createElement('button'); take.type = 'button'; take.textContent = '🎒'; take.title = '가방에 넣기'; take.onclick = () => cookTableOp('take', key, i, '');
      b.append(eat, take); s.appendChild(b);
    } else s.innerHTML = '<div class="tb-ico empty">🍽️</div><div class="tb-nm">빈 자리</div>';
    row.appendChild(s);
  });
  body.appendChild(row);
  const mine = Object.values(state.inventory.harvest).filter((it) => it.count > 0 && /^dish_/.test(it.id));
  const sub = document.createElement('div'); sub.className = 'set-sec'; sub.textContent = mine.length ? '내 요리 · 눌러서 올리기' : '가방에 요리가 없어요';
  body.appendChild(sub);
  const list = document.createElement('div'); list.className = 'tb-mine';
  mine.forEach((it) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'tb-chip';
    b.innerHTML = `<span>${it.icon}</span>${it.name}${it.count > 1 ? ` ×${it.count}` : ''}`;
    b.onclick = () => cookTableOp('put', key, -1, it.id);
    list.appendChild(b);
  });
  body.appendChild(list);
}
// 방장에서 실행 (손님은 rpc 'table')
function cookTableOp(op, key, slot, itemId) {
  const t = tableList().find((o) => tableKey(o.f, o.w) === key);
  if (!t) return;
  const T = COOK_TABLES[t.f.type], tb = tablesObj();
  const arr = tableSlots(t.f, t.w);
  const pid = ACTIVE_PID, p = players[pid - 1];
  if (op === 'put') {
    const it = state.inventory.harvest[itemId];
    const i = arr.indexOf(null);
    if (!it || it.count <= 0 || !/^dish_/.test(itemId)) return;
    if (i < 0) { showToast('상이 꽉 찼어요'); return; }
    it.count -= 1;
    arr[i] = { id: it.id, p: it.price, n: it.name, i: it.icon };
    SFX.place();
    spawnBurst(t.x, (t.w === 'o' ? groundHeightAt(t.x, t.z) : 0) + T.y + 0.3, t.z, 0xfff0b5, 6);
    if (arr.every(Boolean) && !(cookState().fullT || {})[key]) { cookState().fullT = Object.assign(cookState().fullT || {}, { [key]: 1 }); showToast('🍽️ 한 상 가득 차렸어요!'); islandLog(`🍽️ ${pid}P가 한 상 가득 차렸어요`); }
  } else if (op === 'take' || op === 'eat') {
    const d = arr[slot];
    if (!d) return;
    arr[slot] = null;
    if (op === 'take') { addHarvestItem(d.id, d.n, d.i, d.p); SFX.pickup(); }
    else {
      const { r, s } = dishParse(d.id);
      if (r) { cookGiveBuff(pid, cookBuffFor(r, s)); cookEatFx(p, r); if (p) p.rotY = Math.atan2(t.x - p.x, t.z - p.z); showToast(`😋 ${r.name} 냠! ${COOK_BUFFS[r.buff].icon} ${COOK_BUFFS[r.buff].name}`); }
      SFX.pickup(); statInc('eat');
    }
  }
  if (arr.some(Boolean)) tb[key] = arr; else delete tb[key];
  renderSubBar(); saveGame();
  if (document.getElementById('cook-modal').classList.contains('show') && COOK.mode === 'table') renderTableModal();
}
// 상을 치우려면 접시부터
function cookBlockRemove(f, where) {
  if (!COOK_TABLES[f.type]) return false;
  const a = tablesObj()[tableKey(f, where)];
  if (a && a.some(Boolean)) { showToast('🍽️ 상 위의 요리를 먼저 치워 주세요'); return true; }
  return false;
}
// 접시 3D: 상판 위에 올림 (가구 메시의 자식 → 같이 돌고 같이 사라짐)
function buildDishMesh(rid) {
  const g = new THREE.Group();
  const [shape, c1, c2] = DISH_LOOK[rid] || ['plate', 0xd9a06a, 0xfff0c0];
  const M = (geo, c, x, y, z) => { const m = new THREE.Mesh(geo, makeMat(c)); m.position.set(x || 0, y || 0, z || 0); g.add(m); return m; };
  const plate = () => { M(new THREE.CylinderGeometry(0.2, 0.15, 0.03, 16), 0xfdfbf6, 0, 0.015, 0); M(new THREE.CylinderGeometry(0.15, 0.15, 0.005, 16), 0xece6da, 0, 0.032, 0); };
  if (shape === 'bowl') {
    M(new THREE.CylinderGeometry(0.17, 0.1, 0.12, 14), 0xfdfbf6, 0, 0.06, 0);
    M(new THREE.CylinderGeometry(0.155, 0.155, 0.02, 14), c1, 0, 0.11, 0);
    for (let i = 0; i < 4; i++) { const a = i * 1.7; M(new THREE.SphereGeometry(0.035, 6, 4), c2, Math.cos(a) * 0.07, 0.125, Math.sin(a) * 0.07); }
  } else if (shape === 'cup') {
    M(new THREE.CylinderGeometry(0.08, 0.065, 0.2, 12), c1, 0, 0.1, 0);
    M(new THREE.CylinderGeometry(0.082, 0.082, 0.03, 12), c2, 0, 0.205, 0);
    const st = M(new THREE.CylinderGeometry(0.01, 0.01, 0.16, 5), 0xff7a9a, 0.03, 0.27, 0); st.rotation.z = -0.25;
  } else if (shape === 'cake') {
    plate();
    M(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 14), c1, 0, 0.1, 0);
    M(new THREE.CylinderGeometry(0.125, 0.125, 0.03, 14), c2, 0, 0.18, 0);
    M(new THREE.SphereGeometry(0.035, 8, 6), 0xe8443a, 0, 0.22, 0);
  } else if (shape === 'pie') {
    plate();
    M(new THREE.CylinderGeometry(0.15, 0.13, 0.06, 16), c2, 0, 0.065, 0);
    M(new THREE.CylinderGeometry(0.13, 0.13, 0.02, 16), c1, 0, 0.1, 0);
    for (let i = -1; i <= 1; i++) { M(new THREE.BoxGeometry(0.24, 0.012, 0.025), c2, 0, 0.112, i * 0.06); }
  } else if (shape === 'fish') {
    plate();
    const b = M(new THREE.SphereGeometry(0.1, 10, 8), c1, 0, 0.07, 0); b.scale.set(1.5, 0.45, 0.6);
    const t = M(new THREE.ConeGeometry(0.06, 0.09, 4), c1, -0.18, 0.07, 0); t.rotation.z = Math.PI / 2;
    M(new THREE.BoxGeometry(0.06, 0.02, 0.05), c2, 0.12, 0.05, 0.08);
  } else if (shape === 'stick') {
    plate();
    for (let k = 0; k < 2; k++) {
      const z = (k - 0.5) * 0.09;
      const st = M(new THREE.CylinderGeometry(0.008, 0.008, 0.3, 4), 0xd9b98a, 0, 0.06, z); st.rotation.z = Math.PI / 2;
      for (let i = 0; i < 3; i++) M(new THREE.SphereGeometry(0.04, 8, 6), i === 1 ? c2 : c1, -0.07 + i * 0.07, 0.07, z);
    }
  } else {
    plate();
    const m = M(new THREE.SphereGeometry(0.1, 10, 8), c1, 0, 0.08, 0); m.scale.set(1.1, 0.6, 0.9);
    M(new THREE.SphereGeometry(0.04, 8, 6), c2, 0.05, 0.12, 0.02);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
function cookTablesSync() {
  tableList().forEach((t) => {
    const m = t.f.mesh;
    if (!m) return;
    const slots = tableSlots(t.f, t.w);
    const sig = slots.map((d) => d ? d.id : '').join('|');
    if (m.userData.dishSig === sig) return;
    m.userData.dishSig = sig;
    if (m.userData.dishG) { m.remove(m.userData.dishG); disposeGeometries(m.userData.dishG); }
    const grp = new THREE.Group();
    const T = COOK_TABLES[t.f.type];
    slots.forEach((d, i) => {
      if (!d) return;
      const { r } = dishParse(d.id);
      const dm = buildDishMesh(r ? r.id : '');
      dm.position.set(T.spots[i][0], T.y, T.spots[i][1]);
      dm.rotation.y = i * 1.3;
      grp.add(dm);
    });
    m.add(grp); m.userData.dishG = grp;
  });
  // 없어진 상의 기록 정리 (방장)
  if (isGuest()) return;
  const w = tableWhere(); if (!w) return;
  const live = new Set(tableList().map((t) => tableKey(t.f, t.w)));
  const tb = tablesObj();
  Object.keys(tb).forEach((k) => { if (k.startsWith(w + ':') && !live.has(k)) delete tb[k]; });
}

// ---------------------------------------------------------------- 원목 식탁 (새 가구)
FURNITURE_CATALOG.dining_table = { id: 'dining_table', name: '원목 식탁', icon: '🍽️', price: 1200, desc: '요리를 네 접시까지 차려 둘 수 있는 식탁' };
if (typeof FURN_FOOT !== 'undefined') FURN_FOOT.dining_table = [0.85, 0.5];
function cookBuildMesh(type) {
  if (type !== 'dining_table') return null;
  const g = new THREE.Group();
  const wood = makeMat(0xb98352), dark = makeMat(0x8a5a33);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 1.05), wood); top.position.y = 0.8; top.castShadow = true; g.add(top);
  [[-0.78, -0.42], [0.78, -0.42], [-0.78, 0.42], [0.78, 0.42]].forEach(([x, z]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.76, 0.09), dark); l.position.set(x, 0.38, z); g.add(l); });
  const run = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 1.07), makeMat(0xf3efe2)); run.position.y = 0.845; g.add(run);
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.14, 10), makeMat(0x6fa8d8)); vase.position.set(0, 0.92, 0); g.add(vase);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), makeMat(0xff9ec4)); fl.position.set(0, 1.02, 0); g.add(fl);
  return g;
}

// ---------------------------------------------------------------- 가방 · 도감 · 상점
function dishDesc(id) { const { r, s } = dishParse(id); if (!r) return ''; const B = COOK_BUFFS[r.buff]; return `${starText(s)} · 먹으면 ${B.icon} ${B.name}${s > 1 ? ' (더 오래)' : ''}`; }
function renderCookDex(body) {
  const C = cookState();
  const head = document.createElement('div'); head.className = 'dex-head';
  const made = COOK_RECIPES.filter((r) => C.made[r.id]).length;
  head.textContent = `${made} / ${COOK_RECIPES.length}가지 · 조리대(주방·모닥불) 앞에서 E`;
  body.appendChild(head);
  const grid = document.createElement('div'); grid.className = 'dex-grid';
  COOK_RECIPES.forEach((r) => {
    const n = C.made[r.id] || 0, kn = cookKnown(r);
    const card = document.createElement('div'); card.className = 'dex-card' + (n ? '' : ' unknown');
    const ico = document.createElement('div'); ico.className = 'dex-ico'; ico.textContent = kn ? r.icon : '❔';
    const nm = document.createElement('div'); nm.className = 'dex-name'; nm.textContent = kn ? r.name : '???';
    const info = document.createElement('div'); info.className = 'dex-info'; info.textContent = n ? `${n}번 · 최고 ${starText((C.best || {})[r.id] || 1)}` : kn ? '아직 안 만들어 봤어요' : r.when ? cookWhenText(r) + ' 떠올라요' : '아직 모르는 레시피';
    const hint = document.createElement('div'); hint.className = 'dex-hint'; hint.textContent = kn ? r.ings.map(ingLabel).join(' + ') : '';
    card.append(ico, nm, info, hint);
    grid.appendChild(card);
  });
  body.appendChild(grid);
}
function renderIngShop(body) {
  const head = document.createElement('div'); head.className = 'shop-desc'; head.style.cssText = 'font-weight:800;color:#6e5b47;';
  head.textContent = '🧂 요리 기본 재료';
  body.appendChild(head);
  Object.keys(BASE_INGS).forEach((k) => {
    const I = BASE_INGS[k];
    const owned = state.inventory.harvest[I.id] ? state.inventory.harvest[I.id].count : 0;
    const row = document.createElement('div'); row.className = 'shop-row';
    row.innerHTML = `<div class="shop-info"><div class="shop-icon">${I.icon}</div><div><div class="shop-name">${I.name} <span style="color:#6e5b47;font-size:12px;">(${owned}개)</span></div></div></div>
      <button class="shop-btn" type="button" ${state.bells < I.price ? 'disabled' : ''}>${I.price}벨</button>`;
    row.querySelector('button').addEventListener('click', () => shopBuy('ing', k));
    body.appendChild(row);
  });
}
function shopBuyIng(k) {
  const I = BASE_INGS[k];
  if (!I) return;
  if (state.bells < I.price) { showToast('벨이 부족해요!'); return; }
  state.bells -= I.price;
  addHarvestItem(I.id, I.name, I.icon, Math.round(I.price / 2));
  SFX.coin(); updateHUD(); renderShop(); renderSubBar(); saveGame();
}
function bindCookUI() {
  document.getElementById('btn-close-cook').addEventListener('click', closeCookModal);
  window.addEventListener('keydown', (e) => {
    if (!COOK.game || e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ' || k === 'enter') { e.preventDefault(); cookGameHit(); }
  }, true);
  const yb = yardBlockRemove;
  window.yardBlockRemove = function (f, where) { return cookBlockRemove(f, where) || yb(f, where); };
  // 새 재료를 손에 넣으면 레시피가 떠오름
  const orig = addHarvestItem;
  window.addHarvestItem = function (id, name, icon, price) { orig(id, name, icon, price); cookNoticeItem(id); };
}
