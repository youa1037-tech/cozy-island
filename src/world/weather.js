// ============================================================================
// [날씨] 날마다 정해지는 날씨 — 맑음 · 흐림 · 비
//  - 날짜만으로 정해짐(같은 날이면 두 기기가 같은 날씨). 첫날은 늘 맑음, 사흘 연속 비는 없음
//  - 비 오는 날: 빗줄기, 회색 하늘, 웅덩이, 밭에 물을 안 줘도 됨
//  - 비 갠 다음 날: 아침·낮 무지개, 웅덩이(밟으면 물 튐), 숲에 버섯, 꽃이 더 번지고, 조개가 많이 밀려옴(산호 하나는 꼭)
// ============================================================================
const WEATHER_INFO = {
  sun: { icon: '☀️', name: '맑음' },
  cloud: { icon: '⛅', name: '흐림' },
  rain: { icon: '☔', name: '비' },
  snow: { icon: '❄️', name: '눈' }
};
// ---------------------------------------------------------------- 계절: 14일마다 봄 → 여름 → 가을 → 겨울
const SEASON_DAYS = 14;
function seasonOf(day) { return Math.floor((Math.max(1, day) - 1) / SEASON_DAYS) % 4; }
function seasonDay(day) { return ((Math.max(1, day) - 1) % SEASON_DAYS) + 1; }
function syncSeasonToDay() {
  const si = seasonOf(state.day);
  if (si !== state.seasonIdx) { state.seasonIdx = si; applySeasonAndGrass(); return true; }
  const sb = document.getElementById('btn-season');
  if (sb) sb.textContent = `${SEASONS[si].icon} ${SEASONS[si].name} ${seasonDay(state.day)}/${SEASON_DAYS}일`;
  return false;
}
// 날짜 → 0~1 (dayRand의 첫 값은 날짜와 거의 비례해서 날씨가 규칙적으로 반복되므로 섞어 줌)
function hash01(a, b) {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x632be5ab, 0xc2b2ae35);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function rawWeather(day) {
  if (day <= 1) return 'sun';
  const r = hash01(day, 41);
  return r < 0.27 ? 'rain' : r < 0.5 ? 'cloud' : 'sun';
}
function weatherOf(day) {
  let w = rawWeather(day);
  if (w === 'rain' && rawWeather(day - 1) === 'rain' && rawWeather(day - 2) === 'rain') w = 'cloud';
  if (w === 'rain' && seasonOf(day) === 3) w = 'snow'; // 겨울엔 비 대신 눈
  return w;
}
function todayWeather() { return weatherOf(state.day); }
function isAfterRain(day) { return weatherOf(day - 1) === 'rain' && weatherOf(day) !== 'rain'; }
function isRainingNow() { return todayWeather() === 'rain'; }
function isSnowingNow() { return todayWeather() === 'snow'; }

// 하늘 색: 비·흐림이면 회색 쪽으로 섞음 (applyTimeMode가 부름)
const _wcA = new THREE.Color(), _wcB = new THREE.Color();
function weatherTintHex(hex, amount, grey) {
  _wcA.setHex(hex); _wcB.setHex(grey);
  return _wcA.lerp(_wcB, amount).getHex();
}
function weatherSkyStops(timeIndex, stops) {
  const w = todayWeather();
  if (w === 'sun') return stops;
  const k = w === 'rain' ? 0.62 : w === 'snow' ? 0.45 : 0.3;
  const greys = timeIndex === 2 ? ['#121826', '#1b2436', '#283247'] : timeIndex === 1 ? ['#6d6670', '#948a8f', '#b9b0ab'] : ['#8b97a5', '#aeb7c1', '#cfd5da'];
  return stops.map((c, i) => '#' + new THREE.Color(c).lerp(new THREE.Color(greys[i]), k).getHexString());
}

// ---------------------------------------------------------------- 빗줄기 · 무지개 · 웅덩이
const RAIN_N = 520;
let rainMesh = null, rainVel = null, puddleGroup = null, _rainbowOn = null, snowMesh = null;
const SNOW_N = 420;
const PUDDLES = [];
const _splashT = {};

function initWeatherFx() {
  // 빗줄기: 카메라가 보는 곳 둘레 상자 안에서 떨어지는 짧은 선
  const pos = new Float32Array(RAIN_N * 6);
  rainVel = new Float32Array(RAIN_N);
  for (let i = 0; i < RAIN_N; i++) {
    const x = (Math.random() - 0.5) * 34, y = Math.random() * 16, z = (Math.random() - 0.5) * 30;
    pos.set([x, y, z, x - 0.05, y - 0.7, z + 0.08], i * 6);
    rainVel[i] = 17 + Math.random() * 6;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  rainMesh = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xd6e6f5, transparent: true, opacity: 0.55 }));
  rainMesh.frustumCulled = false;
  rainMesh.visible = false;
  scene.add(rainMesh);

  puddleGroup = new THREE.Group();
  scene.add(puddleGroup);

  // 눈송이: 동그란 점이 천천히 흔들리며 내려옴
  const sp = new Float32Array(SNOW_N * 3);
  for (let i = 0; i < SNOW_N; i++) sp.set([(Math.random() - 0.5) * 34, Math.random() * 16, (Math.random() - 0.5) * 30], i * 3);
  const sg = new THREE.BufferGeometry();
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g2 = c.getContext('2d'); const gr = g2.createRadialGradient(16, 16, 2, 16, 16, 15);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g2.fillStyle = gr; g2.fillRect(0, 0, 32, 32);
  snowMesh = new THREE.Points(sg, new THREE.PointsMaterial({ size: 0.16, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  snowMesh.frustumCulled = false;
  snowMesh.visible = false;
  scene.add(snowMesh);
}

function layoutPuddles() {
  if (!puddleGroup) return;
  puddleGroup.children.slice().forEach((c) => { puddleGroup.remove(c); disposeGeometries(c); });
  PUDDLES.length = 0;
  const day = state.day;
  if (!(isRainingNow() || isAfterRain(day))) return;
  const rnd = dayRand(day, 61);
  const water = makeMat(0x8fc7e6, { transparent: true, opacity: 0.78 });
  const shine = makeMat(0xf2fbff, { transparent: true, opacity: 0.55 });
  const disc = new THREE.CircleGeometry(1, 14); disc.rotateX(-Math.PI / 2);
  let tries = 0;
  while (PUDDLES.length < 10 && tries < 300) {
    tries++;
    let x, z;
    if (rnd() < 0.55 && PATH_RECTS.length) {
      const r = PATH_RECTS[Math.floor(rnd() * PATH_RECTS.length)];
      x = r.x + (rnd() - 0.5) * r.hw * 1.6; z = r.z + (rnd() - 0.5) * r.hd * 1.6;
    } else { x = -33 + rnd() * 66; z = -30 + rnd() * 52; }
    if (z < -34 || z > 22.5 || groundHeightAt(x, z) !== 0 || isBlocked(x, z, 1.1)) continue;
    if (Math.abs(x - LANDMARKS.plaza.x) < 7 && Math.abs(z - LANDMARKS.plaza.z) < 6.5) continue;
    if (PUDDLES.some((p) => dist2D(p.x, p.z, x, z) < 4)) continue;
    const rx = 0.75 + rnd() * 0.55, rz = 0.5 + rnd() * 0.3, rot = rnd() * Math.PI;
    const m = new THREE.Mesh(disc, water);
    m.scale.set(rx, 1, rz); m.rotation.y = rot; m.position.set(x, 0.035, z);
    const h = new THREE.Mesh(disc, shine);
    h.scale.set(rx * 0.32, 1, rz * 0.2); h.rotation.y = rot; h.position.set(x - 0.18, 0.04, z - 0.1);
    puddleGroup.add(m, h);
    PUDDLES.push({ x, z, rx, rz, rot });
  }
}

function inPuddle(x, z) {
  for (const p of PUDDLES) {
    const dx = x - p.x, dz = z - p.z;
    const c = Math.cos(p.rot), s = Math.sin(p.rot);
    const lx = dx * c - dz * s, lz = dx * s + dz * c;
    if ((lx * lx) / (p.rx * p.rx) + (lz * lz) / (p.rz * p.rz) < 1) return true;
  }
  return false;
}

function updateWeather(dt, outdoors) {
  if (springPetals) springPetals.visible=outdoors && landscapeSeason()===0 && !isRainingNow();
  if (!rainMesh) return;
  const raining = outdoors && !title.on && landscapeSeason()!==3 && isRainingNow();
  rainMesh.visible = raining;
  if (raining) {
    const cx = camTargetUniform.value.x, cz = camTargetUniform.value.z;
    rainMesh.position.set(cx, 0, cz);
    const a = rainMesh.geometry.attributes.position.array;
    for (let i = 0; i < RAIN_N; i++) {
      const o = i * 6;
      const dy = rainVel[i] * dt;
      a[o + 1] -= dy; a[o + 4] -= dy;
      a[o] -= dy * 0.07; a[o + 3] -= dy * 0.07;
      if (a[o + 4] < -1) {
        const x = (Math.random() - 0.5) * 34, z = (Math.random() - 0.5) * 30, y = 14 + Math.random() * 3;
        a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = x - 0.05; a[o + 4] = y - 0.7; a[o + 5] = z + 0.08;
      }
    }
    rainMesh.geometry.attributes.position.needsUpdate = true;
  }
  const snowing = outdoors && ((title.on && landscapeSeason()===3) || (landscapeSeason()===3 && (sceneryOverride===3 || isSnowingNow() || isRainingNow())));
  if (snowMesh) {
    snowMesh.visible = snowing;
    if (snowing) {
      snowMesh.position.set(camTargetUniform.value.x, 0, camTargetUniform.value.z);
      const a = snowMesh.geometry.attributes.position.array, t = performance.now() / 1000;
      for (let i = 0; i < SNOW_N; i++) {
        const o = i * 3;
        a[o + 1] -= dt * (1.3 + (i % 5) * 0.18);
        a[o] += Math.sin(t * 0.9 + i) * dt * 0.35;
        if (a[o + 1] < -0.5) { a[o] = (Math.random() - 0.5) * 34; a[o + 1] = 14 + Math.random() * 3; a[o + 2] = (Math.random() - 0.5) * 30; }
      }
      snowMesh.geometry.attributes.position.needsUpdate = true;
    }
  }
  // 무지개 (화면 위쪽 겹침): 비 갠 날 아침·낮, 바깥에서만
  const bow = outdoors && state.timeIndex === 0 && isAfterRain(state.day) && !(typeof title !== 'undefined' && title.on);
  if (bow !== _rainbowOn) { _rainbowOn = bow; const el = document.getElementById('rainbow-sky'); if (el) el.classList.toggle('show', bow); }
  // 웅덩이 밟으면 물 튐
  if (outdoors && PUDDLES.length && players) {
    players.forEach((p) => {
      if (!p.visible || !p.wasMoving || p.sit) return;
      _splashT[p.id] = (_splashT[p.id] || 0) - dt;
      if (_splashT[p.id] > 0 || !inPuddle(p.x, p.z)) return;
      _splashT[p.id] = 0.32;
      if (typeof NET !== 'undefined' && NET.orig && NET.orig.spawnBurst) NET.orig.spawnBurst(p.x, 0.15, p.z, 0xa9dcf5, 5);
      else spawnBurst(p.x, 0.15, p.z, 0xa9dcf5, 5);
      SFX.splash();
    });
  }
}

// 하루가 바뀌었거나 섬 데이터를 새로 받았을 때: 날짜로 정해지는 것들을 다시 놓음
function refreshDayWorld() {
  try {
    if (typeof ensureDailyShape === 'function') ensureDailyShape();
    syncSeasonToDay();
    if (typeof treeFieldNewDay === 'function') treeFieldNewDay();
    layoutShells();
    layoutPuddles();
    if (!state.insideHouse && !state.insideMuseum && !state.insideShop) applyTimeMode();
    if (typeof updateMailboxes === 'function') updateMailboxes();
  } catch (e) { console.warn('[day] refresh 실패', e); }
}

function weatherMorningText(day) {
  const w = weatherOf(day);
  const turn = day > 1 && seasonDay(day) === 1 ? `${SEASONS[seasonOf(day)].icon} ${SEASONS[seasonOf(day)].name}이 왔어요! ` : '';
  return turn + weatherLine(day, w);
}
function weatherLine(day, w) {
  if (w === 'snow') return '❄️ 눈이 와요. 하얀 섬을 같이 걸어 봐요';
  if (w === 'rain') return '☔ 오늘은 비가 와요. 밭에 물을 안 줘도 돼요';
  if (isAfterRain(day)) return '🌈 비 갠 아침! 숲에 버섯이 돋고 해변에 조개가 잔뜩 밀려왔어요';
  return '';
}

// One draw call for nearby drifting petals. The loop wraps beyond the camera view.
let springPetals;
function buildSpringPetals() {
  const rng=sceneryRandom(4103), n=85;
  const pos=[], uv=[], seed=[], phase=[], index=[];
  for(let i=0;i<n;i++){
    const x=(rng()-.5)*28,y=rng()*10,z=(rng()-.62)*25,p=rng()*6.28,r=.047+rng()*.04;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
      pos.push(x,y,z);uv.push(u,v);seed.push(p);phase.push(r);
    }
    const a=4*i;index.push(a,a+1,a+2,a,a+2,a+3);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geo.setAttribute('petalUV',new THREE.Float32BufferAttribute(uv,2));
  geo.setAttribute('seed',new THREE.Float32BufferAttribute(seed,1));geo.setAttribute('radius',new THREE.Float32BufferAttribute(phase,1));geo.setIndex(index);
  const mat=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:{t:waterClock,focus:camTargetUniform},
    vertexShader:`attribute vec2 petalUV;attribute float seed,radius;uniform vec3 focus;uniform float t;varying vec2 vPetal;
      void main(){vPetal=petalUV;float a=t*.8+seed;vec3 center=position;
        center.x=mod(center.x+t*.39+14.,28.)-14.+.45*sin(a);center.y=mod(center.y-t*(.28+.065*seed),10.)-.3;
        center.z+=.23*cos(a*.82);center+=focus;
        vec4 mv=viewMatrix*vec4(center,1.);float c=cos(a),s=sin(a);vec2 leaf=petalUV*vec2(.72,.99);
        leaf.x*=.30+.70*abs(sin(seed+t*1.53));mv.xy+=mat2(c,-s,s,c)*leaf*radius;
        gl_Position=projectionMatrix*mv;}`,
    fragmentShader:`varying vec2 vPetal;void main(){vec2 p=vPetal;
      float outline=length(vec2(p.x*(1.+.35*p.y),p.y+.15*exp(-12.*p.x*p.x)));
      if(outline>.97)discard;gl_FragColor=vec4(mix(vec3(.94,.57,.68),vec3(1.,.91,.87),.58+.34*p.y+.12*p.x),.90);}`});
  springPetals=new THREE.Mesh(geo,mat);springPetals.frustumCulled=false;springPetals.visible=false;scene.add(springPetals);
}
