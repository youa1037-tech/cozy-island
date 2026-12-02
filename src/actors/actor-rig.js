// ============================================================================
// [캐릭터 리그] 1P·2P를 같은 명령으로 움직이는 공통 뼈대
//
//  모델마다 뼈 이름과 뼈의 기본 방향이 다르다. 여기서는
//   1) 뼈 이름을 공통 관절 이름(armL·armR·legL·legR·head·tail)으로 묶고
//   2) 포즈를 '캐릭터 기준 축'의 회전(x = 앞뒤로 흔들기, z = 옆으로 벌리기)으로 적어
//   3) 각 뼈의 기본 자세(rest)를 기준으로 그 회전을 얹는다.
//  그래서 같은 포즈 숫자가 어느 모델에서나 같은 동작이 된다.
//
//  공통 상태(state): idle · walk · sit  (+ interact: 도구 휘두르기, + 감정표현 p.anim)
//    actorState(p)                 → 지금 상태
//    actorSit(p, x, z, rotY, seatY) / actorStand(p)
// ============================================================================
const RIG_JOINTS = {
  chestnut: { armL: 'Arm pivot | L', armR: 'Arm pivot | R', legL: 'Leg pivot | L', legR: 'Leg pivot | R', head: 'Head | pivot', tail: 'Tail | pivot' },
  // GLTFLoader가 이름의 '.'을 지움: UpperArm.L → UpperArmL
  noir: { armL: 'UpperArmL', armR: 'UpperArmR', legL: 'ThighL', legR: 'ThighR', head: 'Head', tail: 'Tail01' }
};
const RIG_JOINT_KEYS = ['armL', 'armR', 'legL', 'legR', 'head', 'tail'];
const SIT_HIP_HEIGHT = 0.52; // 앉을 때 캐릭터 발밑 = 방석 면 − 이 값 (0.62였을 땐 엉덩이가 방석 속으로 꺼졌음)
// 실내(집·상점·박물관)에서는 캐릭터를 75%로 — 가구와 비율이 맞게. 캐릭터 몸에 붙은 것(도구·모자·소품)은 같이 줄어듦
const INDOOR_CHAR_SCALE = 0.75;
function charScale() { return state.insideHouse || state.insideShop || state.insideMuseum ? INDOOR_CHAR_SCALE : 1; }
function sitHip() { return SIT_HIP_HEIGHT * charScale(); }

function buildActorRig(charRoot, pivots) {
  const kind = pivots['Arm pivot | L'] ? 'chestnut' : 'noir';
  const names = RIG_JOINTS[kind];
  charRoot.updateMatrixWorld(true);
  const rootQ = new THREE.Quaternion();
  charRoot.getWorldQuaternion(rootQ);
  const rootInv = rootQ.clone().invert();
  const joints = {};
  RIG_JOINT_KEYS.forEach((k) => {
    const obj = pivots[names[k]];
    if (!obj) return;
    const parentQ = new THREE.Quaternion();
    if (obj.parent) obj.parent.getWorldQuaternion(parentQ);
    const A = rootInv.clone().multiply(parentQ); // 부모 뼈의 방향 (캐릭터 기준)
    joints[k] = { obj, rest: obj.quaternion.clone(), A, Ainv: A.clone().invert() };
  });
  const zero = () => ({ x: 0, y: 0, z: 0 });
  const pose = {}, target = {};
  RIG_JOINT_KEYS.forEach((k) => { pose[k] = zero(); target[k] = zero(); });
  return { kind, joints, pose, target, bob: 0, body: charRoot };
}

const _rigE = new THREE.Euler();
const _rigQ = new THREE.Quaternion();
function applyActorRig(rig) {
  for (const k in rig.joints) {
    const j = rig.joints[k], v = rig.pose[k];
    _rigQ.setFromEuler(_rigE.set(v.x, v.y, v.z));
    // 뼈의 로컬 회전 = A⁻¹ · (캐릭터 기준 회전) · A · 기본자세
    j.obj.quaternion.copy(j.Ainv).multiply(_rigQ).multiply(j.A).multiply(j.rest);
  }
  rig.body.position.y = rig.bob;
}

function actorState(p) {
  if (p.sit) return 'sit';
  return p.wasMoving ? 'walk' : 'idle';
}
function actorSit(p, x, z, rotY, seatY) {
  p.sit = { x, z, rotY, y: seatY };
  p.x = x; p.z = z; p.rotY = rotY;
  p.anim = null;
}
function actorStand(p) {
  if (!p.sit) return;
  if (p.sit.lie) { p.z = p.sit.z + 1.15; p.rotY = 0; } // 침대 앞으로 내려옴
  p.sit = null;
}

// 매 프레임: 상태 → 목표 포즈 계산 → 부드럽게 따라가며 뼈에 적용
//
//  [방향 약속] 스크린샷·뼈 좌표로 확인한 값 (두 모델 공통)
//   - 팔·다리 x: 음수 = 앞으로 듦 (−1.57 수평 앞, −2.9 머리 위) / 양수 = 뒤로
//   - 머리 x: 양수 = 고개 숙임, 음수 = 젖힘 / 머리 y: 양수 = 캐릭터 기준 +x 쪽(armR 쪽)을 봄
//   - 팔 z: armR은 +가 바깥으로 벌림, armL은 −가 바깥으로 벌림 (안쪽은 반대)
//  아래 도우미(fw·outR·outL·spread)로만 적어서 부호 실수를 막음
function rigLocalSide(p, q) { // q가 p의 어느 쪽에 있는지: +1이면 armR 쪽, −1이면 armL 쪽
  const dx = q.x - p.x, dz = q.z - p.z;
  return dx * Math.cos(p.rotY) - dz * Math.sin(p.rotY) >= 0 ? 1 : -1;
}
function rigLookYaw(p, q) { // 머리를 q 쪽으로 (몸 기준 각도)
  let d = Math.atan2(q.x - p.x, q.z - p.z) - p.rotY;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
function animatePlayer(p, moving, dt, elapsed) {
  const rig = p.actorRig;
  if (!rig) return;
  const T = rig.target;
  RIG_JOINT_KEYS.forEach((k) => { T[k].x = 0; T[k].y = 0; T[k].z = 0; });
  let bob = 0, snap = false;
  const fw = (j, v) => { T[j].x = -v; };            // 팔·다리를 앞으로 v만큼
  const outR = (v) => { T.armR.z = v; };            // armR 바깥으로
  const outL = (v) => { T.armL.z = -v; };           // armL 바깥으로
  const spread = (v) => { outR(v); outL(v); };      // 두 팔 벌리기 (음수면 모으기)
  const ph = elapsed + p.id * 1.37;
  const mate = players.find((o) => o !== p && o.visible && o.group && o.group.visible);
  const mateD = mate ? Math.hypot(mate.x - p.x, mate.z - p.z) : 99;

  if (p.sit && p.sit.lie) {
    // 눕기: 다리는 곧게, 팔은 몸 옆, 꼬리만 살랑 · 가끔 뒤척
    spread(0.15);
    T.tail.y = Math.sin(elapsed * 1.2 + p.id) * 0.12;
    T.head.y = Math.sin(ph * 0.21) > 0.85 ? 0.35 : 0;
  } else if (p.sit) {
    // 앉기: 다리를 앞으로, 손은 무릎 위 · 숨쉬기 · 발 까딱
    fw('legL', 1.5); fw('legR', 1.5);
    T.legL.x += Math.max(0, Math.sin(ph * 1.6)) * 0.12;
    fw('armL', 0.55); fw('armR', 0.55);
    spread(-0.06);
    T.head.x = 0.06 + Math.sin(ph * 1.1) * 0.02;
    T.tail.y = Math.sin(elapsed * 2 + p.id) * 0.25;
    bob = Math.sin(ph * 1.8) * 0.006;
    // 나란히 앉아 있으면 가끔 상대를 힐끗 보고 끄덕
    if (mate && mate.sit && !mate.sit.lie && mateD < 3) {
      const c = (ph * 0.13) % 1;
      if (c < 0.16) { const k = Math.sin((c / 0.16) * Math.PI); T.head.y = Math.max(-0.8, Math.min(0.8, rigLookYaw(p, mate))) * k; T.head.x += Math.max(0, Math.sin((c / 0.16) * Math.PI * 3)) * 0.12 * k; }
    }
  } else if (moving) {
    const run = !!p.running;
    p.walkTime += dt * (run ? 17 : 11);
    const s = Math.sin(p.walkTime);
    const leg = run ? 0.95 : 0.6, arm = run ? 0.95 : 0.5;
    fw('legL', -s * leg); fw('legR', s * leg);           // 다리는 서로 반대로
    fw('armL', s * arm); fw('armR', -s * arm);           // 팔은 같은 쪽 다리와 반대로
    spread(run ? 0.3 : 0.1);
    T.head.x = run ? 0.14 : 0.04;
    T.head.z = Math.sin(p.walkTime * 0.5) * (run ? 0.04 : 0.06);
    T.tail.y = Math.sin(p.walkTime * 1.4) * (run ? 0.6 : 0.35);
    T.tail.x = run ? 0.3 : 0.1;
    bob = Math.abs(Math.cos(p.walkTime)) * (run ? 0.15 : 0.08);
    p.stepAccum += dt;
    if (p.stepAccum > (run ? 0.18 : 0.28)) {
      p.stepAccum = 0; SFX.step();
      // 달릴 때 발밑 흙먼지 (각 기기에서만 그림 → 온라인으로 보내지 않음)
      if (run && !state.insideHouse && !state.insideMuseum && !state.insideShop) {
        const puff = (typeof NET !== 'undefined' && NET.orig && NET.orig.spawnBurst) || spawnBurst;
        puff(p.x - Math.sin(p.rotY) * 0.3, groundHeightAt(p.x, p.z) + 0.1, p.z - Math.cos(p.rotY) * 0.3, landscapeSeason() === 3 ? 0xf2f6ff : 0xd9c59a, 3);
      }
    }
  } else {
    // 서 있기: 숨쉬기 · 팔 살랑 · 가끔 두리번 / 친구가 가까우면 쳐다봄
    T.tail.y = Math.sin(elapsed * 2.5 + p.id) * 0.18;
    T.head.z = Math.sin(ph * 1.3) * 0.03;
    spread(0.07 + Math.sin(ph * 1.9) * 0.025);
    fw('armL', Math.sin(ph * 1.9) * 0.04); fw('armR', -Math.sin(ph * 1.9) * 0.04);
    bob = Math.sin(ph * 2.2) * 0.008;
    if (mate && mateD < 3.4 && !p.fishing) {
      T.head.y = Math.max(-0.85, Math.min(0.85, rigLookYaw(p, mate)));
      T.head.x = -0.05;
    } else {
      const c = (ph * 0.11) % 1; // 9초쯤마다 한 번 두리번
      if (c < 0.22) T.head.y = Math.sin((c / 0.22) * Math.PI * 2) * 0.45;
    }
  }

  // 낚시: 두 손으로 낚싯대를 앞으로 · 입질이면 움찔
  if (p.fishing && !p.sit) {
    const F = p.fishing;
    fw('armR', 0.95); fw('armL', 0.8); outR(-0.25); outL(-0.25);
    T.head.x = 0.12;
    if (F.state === 'bite') { fw('armR', 1.35 + Math.sin(elapsed * 30) * 0.08); fw('armL', 1.2); bob = 0.02; }
    else if (F.state === 'nibble') T.armR.x -= Math.sin(elapsed * 20) * 0.05;
  }

  // 어깨에 기대기: 상대 쪽으로 고개를 기울임 (systems/duo-play.js)
  if (p.sit && p.lean && mate && mate.sit) {
    const side = rigLocalSide(p, mate) > 0 ? 1 : -1;
    T.head.y = 0.5 * side; T.head.x = 0.26 + Math.sin(elapsed * 0.9) * 0.03; T.tail.y = Math.sin(elapsed * 1.2) * 0.12; // 상대 쪽으로 고개를 돌리고 꾸벅 (졸린 듯)
  }

  // 집중 모드: 앉아서 타이핑·필기·독서, 쉬는 시간엔 기지개·차 (systems/focus.js)
  if (p.sit && !p.sit.lie && p.focusPose) applyFocusPose(T, p, elapsed);

  // 손잡기: 상대 쪽 팔을 내밀어 잡음 · 업기
  if (p.link && p.link.type === 'hand' && !p.sit && mate) {
    if (rigLocalSide(p, mate) > 0) { outR(0.5); fw('armR', 0.15); } else { outL(0.5); fw('armL', 0.15); }
  }
  if (p.link && p.link.type === 'carry') {
    if (p.link.role === 'carried') { fw('legL', 1.3); fw('legR', 1.3); fw('armL', 1.4); fw('armR', 1.4); spread(-0.3); }
    else { fw('armL', -0.7); fw('armR', -0.7); spread(0.15); T.head.x = 0.12; } // 뒤로 팔을 돌려 받침
  }

  // 잠자리채를 들고 있으면 오른손을 살짝 앞으로 (systems/bugnet.js)
  if (!p.sit && !p.link && !p.fishing && typeof holdsNet === 'function' && holdsNet(p)) { fw('armR', 0.45); outR(0.05); }

  // 도구 휘두르기: 머리 위로 들었다가 앞으로 내려침 (괭이·도끼·물뿌리개·씨앗 등)
  if (p.swingTimer > 0) {
    if (!p.swingDur || p.swingTimer > p.swingDur) p.swingDur = p.swingTimer;
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    const u = 1 - p.swingTimer / p.swingDur;
    const lift = u < 0.4 ? 0.4 + 2.1 * (u / 0.4) : u < 0.65 ? 2.5 - 1.9 * ((u - 0.4) / 0.25) : 0.6 - 0.3 * ((u - 0.65) / 0.35);
    fw('armR', lift); fw('armL', lift * 0.7); outR(-0.15); outL(-0.15);
    T.head.x = u > 0.4 && u < 0.8 ? 0.2 : -0.05;
    bob = u > 0.4 && u < 0.7 ? -0.04 : 0;
    if (p.swingTimer <= 0) p.swingDur = 0;
    snap = true;
  }

  // 감정표현 (p.anim)
  const an = p.anim;
  if (an) {
    const k = an.t / an.dur;
    const env = (a, b) => Math.max(0, Math.min(1, k / a, (1 - k) / b)); // 들어가고 나오는 부드러운 세기
    snap = true;
    if (an.type === 'netswing') { // 머리 위로 크게 들었다가 앞으로 쓸어내림
      const a = k < 0.38 ? 0.45 + 2.45 * (k / 0.38) : k < 0.62 ? 2.9 - 2.3 * ((k - 0.38) / 0.24) : 0.6 - 0.15 * ((k - 0.62) / 0.38);
      fw('armR', a); outR(k < 0.38 ? 0.15 : -0.1);
      T.head.x = k > 0.4 && k < 0.8 ? 0.18 : -0.08;
      bob = k > 0.42 && k < 0.65 ? -0.05 : 0;
    }
    if (an.type === 'bonk' && an.t > (an.wait || 0)) { // 맞고 움찔: 고개 숙이고 두 팔 번쩍
      const kk = (an.t - (an.wait || 0)) / (an.dur - (an.wait || 0));
      const s = Math.max(0, 1 - kk * 1.4);
      T.head.x = 0.45 * s; T.head.z = Math.sin(an.t * 22) * 0.12 * s;
      spread(1.15 * s); fw('armL', 0.3 * s); fw('armR', 0.3 * s);
      bob = -0.09 * s;
    }
    if (an.type === 'shake') { // 물 맞고 부르르
      const s2 = Math.max(0, 1 - k);
      T.head.z = Math.sin(an.t * 40) * 0.28 * s2; spread(0.7 * s2); bob = Math.abs(Math.sin(an.t * 30)) * 0.05 * s2;
      T.tail.y = Math.sin(an.t * 45) * 0.6 * s2;
    }
    if (an.type === 'flinch') { const s3 = Math.max(0, 1 - k * 1.3); bob = 0.12 * Math.sin(Math.min(1, k * 3) * Math.PI); spread(0.95 * s3); fw('armL', 0.3 * s3); fw('armR', 0.3 * s3); T.head.x = -0.22 * s3; T.tail.x = 0.6 * s3; }
    if (an.type === 'poke') { const j = Math.sin(Math.min(1, k * 2) * Math.PI); fw('armR', 0.3 + 1.25 * j); outR(-0.15 * j); T.head.x = 0.08 * j; }
    if (an.type === 'warm') { const s = env(0.2, 0.2); fw('armL', 1.15 * s); fw('armR', 1.15 * s); spread(-0.28 * s + Math.sin(an.t * 7) * 0.05 * s); T.head.x = 0.1 * s; bob = Math.sin(an.t * 2.2) * 0.02; T.tail.y = Math.sin(an.t * 3) * 0.4; } // 불 쬐기: 두 손을 불 쪽으로 비비며
    if (an.type === 'drink') { const s = env(0.25, 0.2); const sip = k > 0.32 && k < 0.72 ? 1 : 0; fw('armR', (sip ? 2.05 : 1.25) * s); outR(-0.45 * s); fw('armL', 0.5 * s); outL(-0.2 * s); T.head.x = (sip ? -0.22 : 0.05) * s; } // 커피 홀짝
    if (an.type === 'blow') { const s = env(0.2, 0.25); const puff = k > 0.35 && k < 0.6; fw('armR', 1.15 * s); outR(-0.3 * s); T.head.x = (puff ? 0.28 : 0.1) * s; bob = (puff ? -0.06 : 0) * s; } // 민들레 후~
    if (an.type === 'wave') { fw('armR', 0.55); outR(1.35 + Math.sin(an.t * 16) * 0.32); T.head.z = -0.1; bob = Math.abs(Math.sin(an.t * 8)) * 0.03; }
    if (an.type === 'smile') { bob = Math.abs(Math.sin(an.t * 10)) * 0.18; spread(0.35); T.head.z = Math.sin(an.t * 5) * 0.12; T.tail.y = Math.sin(an.t * 14) * 0.6; }
    if (an.type === 'heart') { const s = env(0.15, 0.15); fw('armL', 1.75 * s); fw('armR', 1.75 * s); spread(-0.75 * s); /* 가슴 앞에서 두 손으로 하트 */ bob = Math.abs(Math.sin(an.t * 6)) * 0.04; T.head.z = Math.sin(an.t * 4) * 0.08; }
    if (an.type === 'highfive') { const slap = k > 0.45 && k < 0.6; fw('armR', slap ? 1.75 : 1.55); outR(slap ? 0.45 : 0.95); T.head.x = -0.1; bob = slap ? 0.06 : 0; }
    if (an.type === 'hug') { fw('armL', 1.35); fw('armR', 1.35); spread(-0.3); T.head.z = Math.sin(an.t * 3) * 0.12; T.head.x = 0.1; T.tail.y = Math.sin(an.t * 10) * 0.5; }
    // [둘이서 놀기] systems/duo-play.js
    if (an.type === 'dance') { const s = Math.sin(an.t * 8 + (an.ph || 0) * Math.PI), e = env(0.08, 0.1); fw('armL', (2.3 + 0.35 * s) * e); fw('armR', (2.3 - 0.35 * s) * e); spread((0.45 + 0.25 * s) * e); fw('legL', Math.max(0, s) * 0.55 * e); fw('legR', Math.max(0, -s) * 0.55 * e); bob = Math.abs(Math.sin(an.t * 8)) * 0.13 * e; T.head.z = s * 0.16 * e; T.tail.y = s * 0.9; }
    if (an.type === 'peace') { const e = env(0.15, 0.15); if ((an.side || 1) > 0) { fw('armR', 2.25 * e); outR(0.35 * e); outL(0.12); } else { fw('armL', 2.25 * e); outL(0.35 * e); outR(0.12); } T.head.z = 0.14 * e * (an.side || 1); bob = Math.abs(Math.sin(an.t * 5)) * 0.03; }
    if (an.type === 'pat') { const e = env(0.15, 0.15); fw('armR', (2.0 + Math.sin(an.t * 13) * 0.14) * e); outR(-0.2 * e); T.head.x = -0.04; T.head.z = Math.sin(an.t * 4) * 0.06; }
    if (an.type === 'patted') { const e = env(0.15, 0.2); T.head.x = 0.28 * e; T.head.z = Math.sin(an.t * 3) * 0.12 * e; spread(0.12); T.tail.y = Math.sin(an.t * 14) * 0.9; bob = Math.abs(Math.sin(an.t * 6)) * 0.03 * e; }
    if (an.type === 'clap') { const e = env(0.1, 0.15); fw('armL', 1.25 * e); fw('armR', 1.25 * e); spread((-0.42 + Math.abs(Math.sin(an.t * 14)) * 0.38) * e); bob = Math.abs(Math.sin(an.t * 7)) * 0.04; }
    if (an.type === 'bow') { const e = env(0.25, 0.3); T.head.x = 0.55 * e; fw('armL', -0.1 * e); fw('armR', -0.1 * e); bob = -0.06 * e; T.tail.x = 0.4 * e; }
    if (an.type === 'rps') { const pump = k < 0.45 ? Math.abs(Math.sin(an.t * 11)) * 0.45 : 0; fw('armR', 1.35 + pump); outR(-0.15); T.head.x = 0.08; }
    if (an.type === 'pose') { // 커플 포즈: 상대 쪽 팔은 높이, 바깥 팔은 허리
      const toR = an.side > 0;
      if (toR) { fw('armR', 2.7); outR(-0.3); fw('armL', 0.2); outL(0.45); } else { fw('armL', 2.7); outL(-0.3); fw('armR', 0.2); outR(0.45); }
      bob = Math.abs(Math.sin(an.t * 4)) * 0.06;
    }
  }

  // 부드럽게 따라가기 (휘두르기·감정표현은 빠르게)
  const kf = Math.min(1, dt * (snap ? 22 : 12));
  RIG_JOINT_KEYS.forEach((k) => {
    const P = rig.pose[k], t = T[k];
    P.x += (t.x - P.x) * kf; P.y += (t.y - P.y) * kf; P.z += (t.z - P.z) * kf;
  });
  rig.bob += (bob - rig.bob) * Math.min(1, dt * 18);
  applyActorRig(rig);
}

// 감정표현 타이머와 위치 이동 (포즈 자체는 animatePlayer가 그림)
function animateSocialPose(p, dt) {
  const an = p.anim;
  if (!an) return;
  an.t += dt;
  if (an.moveTo) {
    p.x += (an.moveTo[0] - p.x) * Math.min(1, dt * 8);
    p.z += (an.moveTo[1] - p.z) * Math.min(1, dt * 8);
  }
  if (an.t >= an.dur) p.anim = null;
}
function playAnim(p, type, dur, extra) {
  p.anim = Object.assign({ type, t: 0, dur, lock: false }, extra || {});
}
