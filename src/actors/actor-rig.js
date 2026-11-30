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
function animatePlayer(p, moving, dt, elapsed) {
  const rig = p.actorRig;
  if (!rig) return;
  const T = rig.target;
  RIG_JOINT_KEYS.forEach((k) => { T[k].x = 0; T[k].y = 0; T[k].z = 0; });
  let bob = 0, snap = false;

  if (p.sit && p.sit.lie) {
    // 눕기: 다리는 곧게, 팔은 몸 옆, 꼬리만 살랑
    T.armL.z = 0.15; T.armR.z = -0.15;
    T.tail.y = Math.sin(elapsed * 1.2 + p.id) * 0.12;
  } else if (p.sit) {
    // 앉기: 다리를 앞으로, 손은 무릎 위에
    T.legL.x = T.legR.x = -1.5;
    T.armL.x = T.armR.x = -0.55;
    T.head.x = 0.06;
    T.tail.y = Math.sin(elapsed * 2 + p.id) * 0.25;
  } else if (moving) {
    const run = !!p.running;
    p.walkTime += dt * (run ? 17 : 11);
    const s = Math.sin(p.walkTime);
    const leg = run ? 0.9 : 0.58, arm = run ? 0.8 : 0.45;
    T.legL.x = s * leg; T.legR.x = -s * leg;
    T.armL.x = -s * arm; T.armR.x = s * arm;
    if (run) { T.armL.z = 0.25; T.armR.z = -0.25; T.head.x = 0.12; } // 팔을 살짝 벌리고 앞으로 숙임
    T.tail.y = Math.sin(p.walkTime * 1.4) * (run ? 0.55 : 0.35);
    T.head.z = Math.sin(p.walkTime * 0.5) * 0.05;
    bob = Math.abs(Math.cos(p.walkTime)) * (run ? 0.14 : 0.08);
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
    T.tail.y = Math.sin(elapsed * 2.5 + p.id) * 0.16;
    T.head.z = Math.sin(elapsed * 1.3 + p.id) * 0.03;
    bob = Math.sin(elapsed * 2.2 + p.id) * 0.006;
  }

  // 집중 모드: 앉아서 타이핑·필기·독서, 쉬는 시간엔 기지개·차 (systems/focus.js)
  if (p.sit && !p.sit.lie && p.focusPose) applyFocusPose(T, p, elapsed);

  // 손잡기·업기
  if (p.link && p.link.type === 'hand' && !p.sit) {
    const innerR = (p === players[0] ? p.link.side : -p.link.side) > 0;
    const inner = innerR ? T.armR : T.armL;
    inner.z = innerR ? -0.55 : 0.55; inner.x = 0.15;
  }
  if (p.link && p.link.type === 'carry') {
    if (p.link.role === 'carried') { T.legL.x = T.legR.x = -1.3; T.armL.x = T.armR.x = -1.4; }
    else { T.armL.x = T.armR.x = 0.7; }
  }

  // 잠자리채를 들고 있으면 오른손을 살짝 앞으로 (systems/bugnet.js)
  if (!p.sit && !p.link && typeof holdsNet === 'function' && holdsNet(p)) { T.armR.x = 0.35; T.armR.z = 0; } // 앞쪽으로 살짝 (이 뼈대는 +가 앞)

  // interact: 도구 휘두르기
  if (p.swingTimer > 0) {
    p.swingTimer = Math.max(0, p.swingTimer - dt);
    T.armR.x = -1.25 * Math.sin((p.swingTimer / 0.28) * Math.PI);
    snap = true;
  }

  // 감정표현 (p.anim)
  const an = p.anim;
  if (an) {
    const k = an.t / an.dur;
    snap = true;
    // 치비 체형은 머리가 커서 팔을 위로만 들면 가려짐 → 옆으로 들어 흔듦
    if (an.type === 'netswing') { // 머리 뒤로 들었다가 앞으로 내려치기
      const a = -(k < 0.38 ? -0.35 - 2.15 * (k / 0.38) : k < 0.62 ? -2.5 + 2.75 * ((k - 0.38) / 0.24) : 0.25 - 0.6 * ((k - 0.62) / 0.38)); // 뒤로 들었다가 앞으로 (+가 앞)
      T.armR.x = a; T.armR.z = 0; T.head.x = k > 0.4 && k < 0.8 ? 0.15 : 0;
    }
    if (an.type === 'bonk' && an.t > (an.wait || 0)) { // 맞고 움찔: 고개 숙이고 팔 번쩍
      const kk = (an.t - (an.wait || 0)) / (an.dur - (an.wait || 0));
      const s = Math.max(0, 1 - kk * 1.4);
      T.head.x = 0.45 * s; T.head.z = Math.sin(an.t * 22) * 0.12 * s;
      T.armL.z = 1.1 * s; T.armR.z = -1.1 * s; T.armL.x = T.armR.x = -0.4 * s;
      bob = -0.09 * s;
    }
    if (an.type === 'shake') { // 물 맞고 부르르
      const s2 = Math.max(0, 1 - k);
      T.head.z = Math.sin(an.t * 40) * 0.25 * s2; T.armL.z = 0.6 * s2; T.armR.z = -0.6 * s2; bob = Math.abs(Math.sin(an.t * 30)) * 0.05 * s2;
    }
    if (an.type === 'warm') { const s = Math.min(1, k * 5, (1 - k) * 5); T.armL.x = T.armR.x = 1.15 * s; T.armL.z = 0.32 * s; T.armR.z = -0.32 * s; T.armL.y = T.armR.y = 0; bob = Math.sin(an.t * 2.2) * 0.02; T.head.x = 0.12 * s; } // 불 쬐기: 두 손을 불 쪽으로
    if (an.type === 'drink') { const s = Math.min(1, k * 4, (1 - k) * 5); const sip = k > 0.3 && k < 0.75 ? 1 : 0.6; T.armR.x = 1.9 * s * sip + 0.6 * s * (1 - sip); T.armR.z = 0.45 * s; T.head.x = -0.22 * s * (sip === 1 ? 1 : 0); } // 커피 홀짝
    if (an.type === 'blow') { const s = Math.min(1, k * 5, (1 - k) * 4); T.armR.x = 1.0 * s; T.armR.z = 0.3 * s; T.head.x = 0.25 * s; bob = -0.05 * s; } // 민들레 후~
    if (an.type === 'poke') { T.armR.x = 1.4 * Math.sin(Math.min(1, k * 2) * Math.PI); T.armR.z = 0; } // 콕 찌르기 (+가 앞)
    if (an.type === 'flinch') { const s3 = Math.max(0, 1 - k * 1.3); bob = 0.12 * Math.sin(Math.min(1, k * 3) * Math.PI) ; T.armL.z = 0.9 * s3; T.armR.z = -0.9 * s3; T.head.x = -0.2 * s3; }
    if (an.type === 'wave') { T.armR.x = -0.3; T.armR.z = 1.7 + Math.sin(an.t * 16) * 0.4; }
    if (an.type === 'smile') bob = Math.abs(Math.sin(an.t * 10)) * 0.18;
    if (an.type === 'heart') { T.armL.x = T.armR.x = -2.2; T.armL.z = 0.5; T.armR.z = -0.5; }
    if (an.type === 'highfive') T.armR.x = -2.9 + (k > 0.45 && k < 0.6 ? 0.3 : 0);
    if (an.type === 'hug') { T.armL.x = T.armR.x = -1.35; T.armL.z = -0.35; T.armR.z = 0.35; T.head.z = Math.sin(an.t * 3) * 0.12; }
    if (an.type === 'pose') {
      const innerR = an.side > 0;
      const inner = innerR ? T.armR : T.armL, outer = innerR ? T.armL : T.armR;
      inner.x = -2.8; inner.z = innerR ? -0.6 : 0.6; outer.x = -0.4;
      bob = Math.abs(Math.sin(an.t * 4)) * 0.06;
    }
  }

  // 부드럽게 따라가기 (휘두르기·감정표현은 빠르게)
  const kf = Math.min(1, dt * (snap ? 22 : 14));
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
