// ============================================================================
// [공유 섬 · 깃허브 페이지판] Supabase에 섬 저장
//
//  아티팩트 db와 같은 모양(doc(경로).get/set/delete/acquire)으로 감싸서 cloud-save.js를 그대로 씀
//  - 표 cozy_docs는 바로 못 건드리고 함수 4개로만 읽고 씀 (docs/supabase-cozy-docs.sql)
//    경로는 islands/<코드>/parts/(main|seats|live) · members/<기기 번호> 만 허용, 한 문서 400KB까지
//  - 기기 번호: 이 브라우저에 한 번 만들어 둠 (localStorage 'cozy-device-id')
//  - 섬 코드는 6자리 (아티팩트는 5자리) — 코드를 아는 사람만 그 섬에 들어올 수 있음
//  - 표가 아직 없으면(함수 없음) 예전처럼 이 브라우저에만 저장
//  - 공유 저장을 켜기 전 이 기기에서 하던 섬은 '공유 저장 켜기'로 그대로 올릴 수 있음
// ============================================================================
function cozyDeviceId() {
  try {
    let id = localStorage.getItem('cozy-device-id');
    if (!id) { id = 'd' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); localStorage.setItem('cozy-device-id', id); }
    return id;
  } catch (e) { return 'd' + CLOUD.tab; }
}
function makeSbDocDb() {
  const client = window.supabase.createClient(SB_URL, SB_ANON, { auth: { persistSession: false } });
  const rpc = async (fn, args) => {
    const { data, error } = await client.rpc(fn, args);
    if (error) {
      const e = new Error(error.message || 'rpc');
      e.code = /PGRST202|Could not find the function/.test(String(error.code) + error.message) ? 'not_setup' : /too_big/.test(error.message) ? 'too_big' : 'unavailable';
      throw e;
    }
    return data;
  };
  return {
    async ping() { try { await rpc('cozy_get', { p: 'members/ping-check' }); return 'ok'; } catch (e) { return e.code; } },
    doc(path) {
      return {
        async get() {
          const r = await rpc('cozy_get', { p: path });
          const has = !!(r && r.data !== null && r.data !== undefined);
          return { exists: has, data: () => Object.assign({}, (r && r.data) || {}, r && r.lease ? { lease: r.lease } : {}) };
        },
        async set(d) { await rpc('cozy_set', { p: path, d }); },
        async delete() { await rpc('cozy_del', { p: path }); },
        async acquire(o) { const ok = await rpc('cozy_acquire', { p: path, holder: String(o.holder), ttl_ms: Math.round(o.ttlMs || 4000), d: o.data || null }); return { acquired: !!ok }; }
      };
    }
  };
}
async function sbCloudInit() {
  if (!/^https?:$/.test(location.protocol) || !window.supabase || /[?&]cloud=off/.test(location.search)) return { ok: false };
  try {
    const db = makeSbDocDb();
    const ping = await withTimeout(db.ping(), 8000);
    if (ping !== 'ok') { CLOUD.sbMissing = ping || 'timeout'; console.info('[cloud] 공유 저장을 쓸 수 없어요:', CLOUD.sbMissing); return { ok: false }; }
    CLOUD.db = db; CLOUD.sb = true; CLOUD.uid = cozyDeviceId();
    CLOUD.code = await readPointer();
    if (!CLOUD.code) return { ok: false, sbReady: true }; // 이 기기의 섬 그대로 + '공유 저장 켜기' 제안
    CLOUD.ok = true;
    return await cloudLoadIsland();
  } catch (e) {
    console.warn('[cloud] Supabase 초기화 실패', e);
    CLOUD.ok = false;
    return { ok: false };
  }
}
// 이 기기에서 하던 섬을 공유 섬으로 올림 (없으면 새 섬)
async function sbShareCurrentIsland() {
  let raw = null;
  try { raw = localStorage.getItem(SAVE_KEY); } catch (e) {}
  const code = await cloudCreateIsland();
  if (raw) await CLOUD.db.doc(ipath('main')).set(JSON.parse(raw));
  return code;
}
// 섬 코드의 자리 상태: null(없는 섬) | { s1, s2 }
async function sbSeatsOf(code) { return islandExists(normIslandCode(code)); }
// 그 자리를 이 기기로 (빈 자리면 새로 들어감, 차 있으면 다른 기기에서 쓰던 내 자리를 이어 받음)
async function sbTakeSeat(code, seat) {
  code = normIslandCode(code);
  const prev = CLOUD.code; CLOUD.code = code;
  try {
    const ref = CLOUD.db.doc(ipath('seats'));
    const snap = await ref.get();
    const s = snap.exists ? snap.data() : {};
    const next = { s1: s.s1 || null, s2: s.s2 || null };
    const me = CLOUD.uid;
    if (next.s1 === me && seat === 2) next.s1 = null;
    if (next.s2 === me && seat === 1) next.s2 = null;
    next['s' + seat] = me;
    await ref.set(next);
  } finally { CLOUD.code = prev; }
  await writePointer(code);
}
