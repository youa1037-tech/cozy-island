// ============================================================================
// [내 캐릭터 고르기] 혼자 할 때 1P가 2P 모델(느와르)로도 놀 수 있게
//  - 설정 '🧑 내 캐릭터'에서 고름 → 이 기기에 기억 (cozy-p1-model)
//  - 혼자일 때만 1P·2P 몸(모델·리그)만 바꿔 끼움 (주머니·자리·저장은 그대로)
//  - 둘이 하기·온라인이 되면 원래 몸으로 돌아감 (서로 같은 모델이 되지 않게)
// ============================================================================
const CHARPICK = { pref: 'chestnut', on: false };
try { const v = localStorage.getItem('cozy-p1-model'); if (v === 'noir' || v === 'chestnut') CHARPICK.pref = v; } catch (e) {}
function setP1Model(kind) {
  CHARPICK.pref = kind === 'noir' ? 'noir' : 'chestnut';
  try { localStorage.setItem('cozy-p1-model', CHARPICK.pref); } catch (e) {}
  tickCharPick();
}
// 몸만 바꿔 끼우기 (systems/cloud-save.js swapSeatBodies에서 주머니 바꾸기만 뺌)
function swapModelsOnly() {
  const a = players[0], b = players[1];
  if (!a || !b) return;
  const ra = a.group.children[0], rb = b.group.children[0];
  a.group.remove(ra); b.group.remove(rb);
  a.group.add(rb); b.group.add(ra);
  a.group.children.unshift(a.group.children.pop());
  b.group.children.unshift(b.group.children.pop());
  [a.pivots, b.pivots] = [b.pivots, a.pivots];
  [a.actorRig, b.actorRig] = [b.actorRig, a.actorRig];
  [a.ringMesh, b.ringMesh] = [b.ringMesh, a.ringMesh];
  CHARPICK.on = !CHARPICK.on;
  if (typeof WEARS !== 'undefined') { // 옷·머리 위 물건 다시 달기
    Object.values(WEARS.anchors).forEach((A) => { if (A && A.group && A.group.parent) A.group.parent.remove(A.group); if (A && A.body && A.body.parent) A.body.parent.remove(A.body); });
    WEARS.sig = {}; WEARS.anchors = {};
  }
}
function tickCharPick() {
  if (!players || !players[0] || !players[1] || !players[0].actorRig || !players[1].actorRig) return;
  const solo = !state.coop && !(typeof isOnline === 'function' && isOnline());
  const natural = CHARPICK.on ? players[1].actorRig.kind : players[0].actorRig.kind; // 바꾸기 전 1P 몸
  const want = solo && CHARPICK.pref !== natural;
  if (want !== CHARPICK.on) swapModelsOnly();
}
