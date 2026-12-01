// Embedded painted surfaces, seasonal scenery, and the shoreline.
const landscapeImages = {};
const landscapeMaps = new Map();
const landscapeMats = new Map();
const snowOnlyMats = new Set();
const treeSurfaceSeasons = new Map();
function forestSurface(winterMap,winterColor,greenMap,greenColor,rx=1) {
  const mat=surface(winterMap,winterColor,rx,1);
  if(!treeSurfaceSeasons.has(mat)){
    treeSurfaceSeasons.set(mat,{snowMap:mat.map,snowColor:winterColor,greenMap:landscapeTexture(greenMap,rx,1),greenColor});
  }
  return mat;
}
const garlandLights = [];
let garlandMesh, iglooGroup, iglooCollider;
let sceneryOverride = -1;
try {
  const pref = localStorage.getItem('cozy-landscape-season');
  if (['-1','0','1','2','3'].includes(pref)) sceneryOverride = Number(pref);
} catch (e) {}
const landscapeSeason = () => sceneryOverride < 0 ? state.seasonIdx : sceneryOverride;
const landscapeTime = () => title.on && landscapeSeason() === 3 ? 2 : state.timeIndex;
function sceneryRandom(seed) {
  return () => { seed = seed * 16807 % 2147483647; return (seed - 1) / 2147483646; };
}
async function loadLandscapeTextures() {
  const data = document.getElementById('island-pigments');
  await Promise.all(Object.entries(JSON.parse(data.textContent)).map(async ([name, value]) => {
    const img = new Image();
    img.src = 'data:image/png;base64,' + value;
    await img.decode();
    landscapeImages[name] = img;
  }));
  data.remove();
}
function textureFromImage(image, rx = 1, ry = 1) {
  const t = new THREE.Texture(image);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.repeat.set(rx, ry);
  t.needsUpdate = true;
  return t;
}
function landscapeTexture(name, rx = 1, ry = 1) {
  const key = [name, rx, ry].join('/');
  if (!landscapeMaps.has(key)) landscapeMaps.set(key, textureFromImage(landscapeImages[name], rx, ry));
  return landscapeMaps.get(key);
}
function surface(name, color = 0xffffff, rx = 1, ry = 1) {
  const key = [name, color, rx, ry].join('/');
  if (!landscapeMats.has(key)) {
    const mat = makeMatUnique(color, {map: landscapeTexture(name,rx,ry)});
    mat.userData.landscapeBatch = true;
    landscapeMats.set(key, mat);
  }
  return landscapeMats.get(key);
}
function snowSurface() {
  const m = surface('powder',0xfffaff);
  snowOnlyMats.add(m);
  return m;
}
function sceneryMesh(group, geometry, mat, x, y, z) {
  const m = new THREE.Mesh(geometry,mat);
  m.position.set(x,y,z); m.castShadow = m.receiveShadow = true; group.add(m);
  return m;
}
// A branched outline and an irregular, pillowed snowline share the tier axis.
function tierGeometry(rad, height, phase, cap) {
  const rings = cap
    ? [[.025,.99],[.28,.84],[.56,.59],[.78,.39],[.915,.245],[.93,.19],[.86,.17]]
    : [[.016,1],[.22,.86],[.5,.67],[.77,.43],[.94,.22],[1,.10],[.96,.04],[.78,.09],[.025,.19]];
  const p=[],uv=[],ix=[], n=48;
  rings.forEach(([r,y],j) => {
    for(let i=0;i<=n;i++) {
      const a=Math.PI*2*i/n, lobe=.5+.5*Math.cos(a*8+phase+.42*Math.sin(3*a+phase));
      const tooth=.5+.5*Math.cos(16*a+phase);
      const edge=Math.pow(r,2.4);
      const f= r*(1+edge*(.095*lobe+.035*Math.sin(3*a+phase)));
      const drop=edge*(cap ? .17*lobe+.035*tooth : .18*lobe+.06*tooth);
      p.push(Math.sin(a)*rad*f,(y-drop)*height,Math.cos(a)*rad*f);
      uv.push(i/n,1-j/(rings.length-1));
      if(i<n && j<rings.length-1) { const k=j*(n+1)+i; ix.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2); }
    }
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  // Average duplicate seam normals.
  const normal=g.attributes.normal;
  for(let j=0;j<rings.length;j++) {
    const a=j*(n+1),b=a+n;
    const v=new THREE.Vector3().fromBufferAttribute(normal,a).add(new THREE.Vector3().fromBufferAttribute(normal,b)).normalize();
    normal.setXYZ(a,v.x,v.y,v.z);normal.setXYZ(b,v.x,v.y,v.z);
  }
  return g;
}
function sculptTrunk(g,height,radius,palm=false) {
  const mat=palm?surface('bark',0xffdeb3):forestSurface('bark',0xf1dbbc,'sun-bark',0xfff2d7);
  if(!palm) mat.userData.barkGrain=true;
  const trunk=sceneryMesh(g,new THREE.CylinderGeometry(radius*.64,radius,height,12,3),mat,0,height*.5,0);
  if(palm) trunk.rotation.z=.08;
  for(let i=0;i<4;i++){
    const a=i*1.571+.32;
    const root=sceneryMesh(g,new THREE.SphereGeometry(1,8,5),mat,Math.sin(a)*radius*.64,.2,Math.cos(a)*radius*.64);
    root.scale.set(radius*.59,.38,radius*1.55);root.rotation.y=a;
  }
}
function frondGeometry() {
  const p=[],uv=[],ix=[];
  for(let i=0;i<=16;i++){
    const t=i/16,w=.36*Math.pow(Math.sin(Math.PI*t),.65)*(i%2?.83:1);
    const z=t*2.05,h=.61*Math.sin(Math.PI*t)-.62*t*t;
    p.push(-w,h-w*.37,z-.12*w,0,h+.04,z,w,h-w*.37,z-.12*w);
    uv.push(0,t,.5,t,1,t);
    if(i<16){const k=i*3;ix.push(k,k+3,k+1,k+1,k+3,k+4,k+1,k+4,k+2,k+2,k+4,k+5);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
function sculptTree(type) {
  const g=new THREE.Group();
  if(type==='palm'){
    sculptTrunk(g,3.4,.33,true);
    for(let i=0;i<9;i++){
      const mat=surface('leaves',i%2?0xa0c681:0xc7d789);mat.side=THREE.DoubleSide;
      const leaf=sceneryMesh(g,frondGeometry(),mat,-.1,3.35,0);
      leaf.rotation.y=i*2.398;leaf.rotation.x=(i%3)*.14;leaf.scale.setScalar(.85+.14*(i%3));
    }
    return g;
  }
  sculptTrunk(g,type==='cedar'?2:2.3,type==='cedar'?.4:.49);
  if(type==='cedar'){
    [[1.7,1.96,1.13],[1.39,1.84,2.09],[1.02,1.7,2.98],[.63,1.25,3.84]].forEach(([r,h,y],i)=>{
      const phase=.37+i*2.35;
      sceneryMesh(g,tierGeometry(r,h,phase,false),forestSurface('needles',[0x547c68,0x638c70,0x729c7a,0x81a481][i],'cedar-scales',[0x8dbb8e,0x96c290,0xa2ca8d,0xafd28d][i],3),0,y,0);
      const needles=forestSurface('spruce',i%2?0xa9b99b:0x93ad97,'cedar-fan',i%2?0xc8d99c:0xb4cd98); // 밝은 노랑을 눌러 자글자글함 줄임
      needles.alphaTest=.46; needles.side=THREE.DoubleSide;
      sceneryMesh(g,needleFringe(r,h,phase),needles,0,y-.06,0);
      sceneryMesh(g,tierGeometry(r*1.018,h,phase,true),snowSurface(),0,y+.13,0);
    });
  }else{
    const cm=getCrownMats(type==='fruit'?'fruit':'broad');
    [[0,2.75,0,1.28],[-.8,2.42,.17,1.02],[.78,2.52,.21,1.03],[.26,2.52,-.69,.98],[.01,3.33,-.04,1.02],[-.05,2.49,.79,.92]].forEach(([x,y,z,r],i)=>{
      const b=sceneryMesh(g,new THREE.SphereGeometry(1,14,9),cm[i%2],x,y,z);b.scale.set(r,r*.85,r);
      const c=sceneryMesh(g,new THREE.SphereGeometry(1,14,8,0,2*Math.PI,0,1.37),snowSurface(),x,y+.08,z);
      c.scale.set(r*1.018,r*.86,r*1.018);
    });
  }
  return g;
}
function addFairyLights(x,y,z,scale,angle,out=garlandLights) {
  const colors=[0xff8bb4,0xffce78,0x83eedb,0x92cbff,0xe0a5ff];
  for(let k=0;k<3;k++){
    const radius=[1.68,1.35,.96][k],n=10-k*2;
    for(let i=0;i<n;i++){
      const a=angle+2*Math.PI*(i+.28*k)/n;
      out.push([x+Math.sin(a)*radius*scale,y+([1.5,2.48,3.36][k]+.14*Math.sin(2*a))*scale,z+Math.cos(a)*radius*scale,colors[(i+2*k)%5]]);
    }
  }
}
// 꼬마전구: 절벽 위 고정 나무(garlandLights) + 지금 서 있는 마을 삼나무(treeFieldLights). 나무를 베거나 심으면 다시 만듦
function makeGarlands() {
  const all=garlandLights.concat(typeof treeFieldLights==='function'?treeFieldLights():[]);
  const p=[],c=[];
  all.forEach(([x,y,z,color])=>{p.push(x,y,z);const co=new THREE.Color(color);c.push(co.r,co.g,co.b);});
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  if(garlandMesh){garlandMesh.geometry.dispose();garlandMesh.geometry=geo;return;}
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,vertexColors:true,
    uniforms:{curve:curveUniform,focus:camTargetUniform,scale:{value:240},time:{value:0}},
    vertexShader:`uniform float curve,scale,time; uniform vec3 focus; varying vec3 lamp; varying float wave; void main(){
      vec3 p=position;lamp=color;wave=.87+.13*sin(time*1.5+p.x*5.+p.z);float dz=p.z-focus.z;p.y-=curve*.0072*dz*dz;
      vec4 mv=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(scale*.6/max(1.,-mv.z),2.,38.);}`,
    fragmentShader:`varying vec3 lamp;varying float wave;void main(){float r=length(gl_PointCoord-.5)*2.;if(r>1.)discard;
      float core=1.-smoothstep(.16,.47,r);gl_FragColor=vec4(mix(lamp,vec3(1.,.98,.92),core*.66),wave*(core+.52*exp(-4.*r*r)));}`});
  garlandMesh=new THREE.Points(geo,mat);scene.add(garlandMesh);
}
function buildIgloo(x,z) {
  const g=new THREE.Group(),radius=1.86,height=1.63;
  const interior=surface('powder',0xaab8dc);
  sceneryMesh(g,new THREE.SphereGeometry(1,28,14,0,Math.PI*2,0,Math.PI/2),interior,0,.04,0).scale.set(radius,height,radius);
  const p=[],n=[],c=[];
  function pebble(g0, color, matrix){
    const gg=g0.toNonIndexed();gg.applyMatrix4(matrix);
    const v=new THREE.Color(color);
    for(const t of gg.attributes.position.array)p.push(t);
    for(const t of gg.attributes.normal.array)n.push(t);
    for(let i=0;i<gg.attributes.position.count;i++)c.push(v.r,v.g,v.b);
    gg.dispose();g0.dispose();
  }
  const shades=[0xe3e8fa,0xefeffb,0xd8dff5,0xe7e7fc];
  // Project beveled blocks onto the dome so the joints follow its curvature.
  for(let j=0;j<5;j++){
    const a0=j*Math.PI/10, a1=(j+1)*Math.PI/10, cnt=[15,14,11,8,4][j];
    for(let i=0;i<cnt;i++){
      const start=2*Math.PI*(i+(j%2)*.48)/cnt;
      const tile=new THREE.BoxGeometry(1,1,1,4,3,1), pos=tile.attributes.position;
      for(let k=0;k<pos.count;k++){
        const u=pos.getX(k),v=pos.getY(k),d=pos.getZ(k);
        const aa=start+(u*.963+.5)*2*Math.PI/cnt,b=a0+(v*.952+.5)*(a1-a0);
        const relief=d*.058+.061+.068*(1-4*u*u)*(1-4*v*v);
        pos.setXYZ(k,(radius+relief)*Math.cos(b)*Math.sin(aa),.045+(height+relief)*Math.sin(b),(radius+relief)*Math.cos(b)*Math.cos(aa));
      }
      tile.computeVertexNormals();pebble(tile,shades[(j*5+i*7)%4],new THREE.Matrix4());
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(c,3));
  sceneryMesh(g,geometry,makeMatUnique(0xffffff,{vertexColors:true}),0,0,0);
  const arch=new THREE.Shape();arch.moveTo(-.55,0);arch.lineTo(.55,0);arch.lineTo(.55,.37);
  arch.absarc(0,.37,.55,0,Math.PI,false);arch.closePath();
  const door=sceneryMesh(g,new THREE.ShapeGeometry(arch),applyCurveShader(new THREE.MeshBasicMaterial({color:0xffdb96})),0,.03,radius+.26);
  door.castShadow=false;
  for(let k=0;k<9;k++) {
    const a=k*Math.PI/8;
    const block=sceneryMesh(g,new THREE.SphereGeometry(1,10,7),surface('powder',k%2?0xd0d7f0:0xe5e2f5),Math.cos(a)*.64,.35+Math.sin(a)*.64,radius+.18);
    block.scale.set(.19,.23,.38);block.rotation.z=a-Math.PI*.5;
  }
  for(const dx of [-.64,.64]) sceneryMesh(g,new THREE.SphereGeometry(1,10,7),surface('powder',0xe5e2f5),dx,.17,radius+.18).scale.set(.19,.25,.38);
  const base=sceneryMesh(g,new THREE.SphereGeometry(1,24,7),surface('powder',0xe6e6fa),0,0,.15);base.scale.set(2.18,.2,2.13);
  g.position.set(x,terrainHeight(x,z),z);g.rotation.y=-.15;
  iglooGroup=g;scene.add(g);
  iglooCollider={x,z,r:1.78,seasonal:true};circleColliders.push(iglooCollider);
}
const waterClock={value:0}, waterLight={value:new THREE.Color(0xffffff)};
function paintedWater(ocean) {
  const mat=new THREE.MeshBasicMaterial({color:0xffffff,transparent:ocean,depthWrite:true});
  applyCurveShader(mat);
  const curve=mat.onBeforeCompile;
  mat.userData.program=ocean?'tidal-shore':'freshwater';
  mat.onBeforeCompile=(shader)=>{
    curve(shader);
    shader.uniforms.uTide=waterClock;shader.uniforms.uWaterLight=waterLight;
    if(!ocean){shader.uniforms.uCells={value:landscapeTexture('riverlight')};shader.uniforms.uFrost=pathFrost;}
    shader.vertexShader='varying vec2 vSea;\n'+shader.vertexShader.replace('float dz = wp.z','vSea = wp.xz; float dz = wp.z');
    shader.fragmentShader=(ocean?'':'uniform sampler2D uCells; uniform float uFrost;\n')+'varying vec2 vSea; uniform float uTide; uniform vec3 uWaterLight;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 p=vSea; float t=uTide;
      float curl=.18*sin(p.x*.5+p.y*1.2+t*.4)+.36*sin(p.x*1.17+p.y*.44+t*.38)+.23*sin(p.x*2.04-p.y*.59-t*.27);
      float crest=.5+.5*cos(p.y*3.15+curl*2.4+t*1.45+.28*sin(p.x*.7+p.y*1.9));
      float crossWave=.5+.5*sin(p.x*2.5+sin(p.y*1.2-t*.6)*2.+t*.42);
      float caustic=pow(1.-abs(sin(p.y*2.64+curl*2.7+t*.68)*.64+sin(p.x*1.45+p.y*.6-t*.38)*.36),12.);
      vec3 sea;
      ${ocean?`
        // 강 하구에선 물가선이 강 쪽으로 둥글게 파고들어 작은 만이 됨 (mouth: 하구 한가운데 1)
        float mx=(p.x-${RIVER_MOUTH_X.toFixed(2)})/3.6; float mouth=exp(-mx*mx);
        float coast=29.3+.20*sin(p.x*.78)+.14*sin(p.x*1.81)+.38*sin(t*1.15+.32*sin(p.x))*(1.-.7*mouth)-2.6*mouth;
        float depth=p.y-coast;
        if(depth<-.08)discard;
        vec3 wet=vec3(.69,.69,.59),aqua=vec3(.38,.73,.78),blue=vec3(.12,.43,.67);
        sea=mix(wet,aqua,smoothstep(0.,1.52,depth));
        sea=mix(sea,blue,smoothstep(.75,5.5,depth));
        sea=mix(sea,vec3(.075,.29,.54),smoothstep(4.,18.,depth));
        float lace=(1.-smoothstep(.05,.22,abs(depth-.11-.075*sin(p.x*5.+t))))*(.72+.25*crossWave)*(1.-.85*mouth);
        // 하구 안쪽: 젖은 모래색 대신 강물빛에서 바닷빛으로 이어지게
        sea=mix(sea,mix(vec3(.30,.66,.76),aqua,smoothstep(0.,2.2,depth)),mouth*(1.-smoothstep(1.5,3.5,depth)));
        sea+=vec3(.11,.14,.15)*caustic*(1.-smoothstep(3.,9.,depth));
        sea+=vec3(.12,.14,.16)*pow(crest,5.)*(.4+.6*crossWave);
        sea=mix(sea,vec3(.92,.96,.92),clamp(lace+.25*pow(crest,13.)*crossWave,0.,1.));
        diffuseColor.a=smoothstep(-.08,mix(.045,1.8,mouth),depth); // 하구에선 바닷물이 천천히 짙어져 강물과 섞여 보임
      `:`
        sea=mix(vec3(.20,.50,.61),vec3(.36,.64,.69),crest*.65+crossWave*.16);
        sea+=vec3(.05,.07,.08)*caustic+vec3(.11,.12,.1)*pow(crest,16.)*pow(crossWave,3.);
        vec2 drift=vec2(.034*sin(p.y*1.4+t*.43)+.019*sin(p.y*2.7-t*.39),.043*sin(p.x*1.1-t*.54));
        vec2 flow=p*vec2(.27,.31)+drift+vec2(.009*t,-.021*t);
        float cells=texture2D(uCells,flow).r;
        float back=texture2D(uCells,p*.18-drift+vec2(-.012*t,.007*t)).r;
        float light=clamp(cells*.8+back*.30,0.,1.);
        vec3 clear=mix(vec3(.115,.605,.756),vec3(.53,.91,.93),light);
        clear+=vec3(.018,.028,.02)*sin(3.*p.x+curl+t*.5);
        sea=mix(clear,sea,uFrost);
        // 해변을 지나는 강물은 바다에 가까울수록 바닷빛으로
        sea=mix(sea,vec3(.32,.68,.77),smoothstep(25.5,29.5,p.y)*.55*(1.-uFrost));
      `}
      diffuseColor.rgb=sea*uWaterLight;
    `);
  };
  return mat;
}
// A panoramic sky painted around the dome rather than a screen overlay.
let skyKey='', skyTexture=null;
function createDSSkyTexture(top,mid,horizon) {
  const ti=landscapeTime(), si=landscapeSeason();
  const key=[top,mid,horizon,ti,si].join('/');
  if(key===skyKey)return skyTexture;
  const W=2048,H=1024, c=document.createElement('canvas');c.width=W;c.height=H;
  const ctx=c.getContext('2d'), grad=ctx.createLinearGradient(0,0,0,H);
  grad.addColorStop(0,top);grad.addColorStop(.34,top);grad.addColorStop(.46,mid);grad.addColorStop(ti===0 && si!==3?.62:.545,horizon);grad.addColorStop(1,horizon);
  ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);
  const rng=sceneryRandom(3159);
  if(ti===2 || ti===1) {
    const count=ti===2?1200:250;
    for(let i=0;i<count;i++){
      const x=rng()*W,y=180+rng()*407, r=.32+rng()*.88;
      const v=Math.min(1,(590-y)/42);ctx.globalAlpha=(.25+rng()*.67)*v*(ti===2?1:.53);
      ctx.fillStyle=i%4?'#fbf3da':'#b5f4fa';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      if(i%45===0){
        const s=2+rng()*3.7;
        const gl=ctx.createRadialGradient(x,y,0,x,y,s*2);
        gl.addColorStop(0,'#dbfff8');gl.addColorStop(.25,'rgba(167,239,243,.55)');gl.addColorStop(1,'rgba(139,207,232,0)');
        ctx.fillStyle=gl;ctx.fillRect(x-2*s,y-2*s,4*s,4*s);
        ctx.fillStyle='#ddfffa';ctx.beginPath();ctx.moveTo(x,y-s);ctx.lineTo(x+.63,y-.6);ctx.lineTo(x+s*.78,y);ctx.lineTo(x+.63,y+.6);ctx.lineTo(x,y+s);ctx.lineTo(x-.63,y+.6);ctx.lineTo(x-s*.78,y);ctx.lineTo(x-.63,y-.6);ctx.fill();
      }
    }
    ctx.globalAlpha=1;
  }
  if(ti!==2){
    const cloudRnd=sceneryRandom(4012);
    for(let i=0;i<(ti===0 && si!==3?20:74);i++){
      const x=cloudRnd()*W,y=H*(.36+cloudRnd()*.19),width=18+cloudRnd()*68;
      const sy=1+cloudRnd()*2.1;
      ctx.fillStyle=ti===1?'rgba(255,224,193,.19)':'rgba(255,250,233,.24)';
      for(let j=0;j<3;j++){
        ctx.beginPath();ctx.ellipse(x+width*j*.21,y+Math.abs(1-j)*sy,width*(.33+.23*cloudRnd()),sy*(1+cloudRnd()),0,0,Math.PI*2);ctx.fill();
      }
    }
  }
  // Distant ridges stay behind the walkable land, even from the beach.
  for(let j=0;j<2;j++) {
    const base=H*((ti===0 && si!==3?.64:.572)+j*.009);
    const edge=x=>base+4*Math.sin(x/W*2*Math.PI*(5+j)+j)+3*Math.cos(x/W*Math.PI*18+.6)+2*Math.sin(x/W*Math.PI*32);
    ctx.fillStyle=ti===2?(j?'#8b84a5':'#9c8da9'):ti===1?(j?'#ad90a0':'#c8adba'):(j?'#b4ced4':'#c2d5dd');
    ctx.beginPath();ctx.moveTo(0,H);
    for(let x=0;x<=W;x+=2){
      const tree=(j===1?Math.abs(Math.sin(x*Math.PI/8))*(2+2*Math.sin(x*Math.PI/32)):0);
      ctx.lineTo(x,edge(x)-tree);
    }
    ctx.lineTo(W,H);ctx.fill();
  }
  if(skyTexture)skyTexture.dispose();
  skyTexture=new THREE.CanvasTexture(c);skyTexture.magFilter=THREE.LinearFilter;skyTexture.wrapS=THREE.RepeatWrapping;
  skyKey=key;return skyTexture;
}
function applyLandscapeDetails() {
  const winter=landscapeSeason()===3,ti=landscapeTime();
  pathFrost.value=winter?1:0;
  treeSurfaceSeasons.forEach((pair,mat)=>{
    mat.map=winter?pair.snowMap:pair.greenMap;
    mat.color.setHex(winter?pair.snowColor:pair.greenColor);
    if(mat.userData.barkGrain){
      mat.emissiveMap=mat.map;
      mat.emissive.setHex(winter?0x000000:0x634e3a);
    }
  });
  snowOnlyMats.forEach(m=>{m.visible=winter;});
  if(iglooGroup)iglooGroup.visible=winter;
  if(garlandMesh)garlandMesh.visible=winter;
  if(_dirtMat)_dirtMat.color.setHex(winter?0xc7ccde:0xffffff);
  waterLight.value.setHex(ti===2?0x9aa5ce:ti===1?0xf9d3c6:0xffffff);
  const button=document.getElementById('btn-scenery');
  if(button)button.textContent='풍경 · '+(sceneryOverride<0?'달력에 맞춤':SEASONS[sceneryOverride].name);
}
// Gabled roofs use independent eaves and ridge UVs to keep the shingles square.
function cottageRoof(w,d,h) {
  const p=[],uv=[];
  function face(corners,coords,order) {for(const i of order){p.push(...corners[i]);uv.push(...coords[i]);}}
  const quad=[[0,0],[1,0],[1,1],[0,1]];
  face([[-w,0,d],[-w,0,-d],[0,h,-d],[0,h,d]],quad,[0,2,1,0,3,2]);
  face([[w,0,-d],[w,0,d],[0,h,d],[0,h,-d]],quad,[0,2,1,0,3,2]);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
function cottageGable(g,z) {
  const shape=new THREE.Shape();shape.moveTo(-2.8,0);shape.lineTo(2.8,0);shape.lineTo(0,2.10);shape.closePath();
  const wall=sceneryMesh(g,new THREE.ShapeGeometry(shape),surface('siding',0xfff1d5, .4,.35),0,3.4,z);
  wall.material.side=THREE.DoubleSide;
  const wood=surface('bark',0x9f8870);
  for(const side of [-1,1]){
    const beam=sceneryMesh(g,new THREE.BoxGeometry(3.84,.18,.22),wood,side*1.49,4.49,z+.08);
    beam.rotation.z=-side*.64;
  }
  sceneryMesh(g,new THREE.CircleGeometry(.49,28),applyCurveShader(new THREE.MeshBasicMaterial({color:0xffdc93})),0,4.1,z+.04);
  sceneryMesh(g,new THREE.TorusGeometry(.5,.078,6,28),wood,0,4.1,z+.06);
  sceneryMesh(g,new THREE.BoxGeometry(.075,.9,.08),wood,0,4.1,z+.085);
  sceneryMesh(g,new THREE.BoxGeometry(.90,.075,.08),wood,0,4.1,z+.085);
}
function needleFringe(radius,h,phase) {
  const p=[],uv=[],ix=[];
  for(let i=0;i<17;i++){
    const a=i*2*Math.PI/17+phase, jitter=Math.sin(7.23*i+phase);
    const rows=[[.25,.82,.08],[.68,.52,.23],[.98,.22,.27],[1.105,-.045+.07*jitter,.18]];
    rows.forEach(([r,y,w],j)=>{
      for(const side of [-1,1]){
        const b=a+side*w+.025*jitter*j;
        p.push(Math.sin(b)*radius*r,h*y,Math.cos(b)*radius*r);uv.push(side>0?1:0,1-j/3);
      }
      if(j<3){const k=i*8+j*2;ix.push(k,k+2,k+1,k+1,k+2,k+3);}
    });
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
const pathFrost={value:0};
function paintIslandPaths() {
  const w=1024, span=112, scale=w/span;
  const mask=document.createElement('canvas');mask.width=mask.height=w;
  const ctx=mask.getContext('2d');
  ctx.fillStyle='#000';ctx.fillRect(0,0,w,w);
  ctx.translate(w/2,w/2);ctx.scale(scale,scale);
  ctx.fillStyle=ctx.strokeStyle='#fff';ctx.lineJoin=ctx.lineCap='round';
  ctx.filter='blur(2.6px)';
  for(const r of PATH_RECTS){
    ctx.beginPath();ctx.roundRect(r.x-r.hw,r.z-r.hd,r.hw*2,r.hd*2,Math.min(.82,r.hw,r.hd));ctx.fill();
  }
  FOREST_PATHS.forEach(path=>{
    ctx.lineWidth=path.w;ctx.beginPath();path.pts.forEach(([x,z],i)=>i?ctx.lineTo(x,z):ctx.moveTo(x,z));ctx.stroke();
  });
  const maskTex=new THREE.CanvasTexture(mask);maskTex.flipY=false;
  for(const mat of [grassMatRef,cliffTopMatRef]){
    const curve=mat.onBeforeCompile;mat.userData.program='painted-ground';
    mat.onBeforeCompile=shader=>{
      curve(shader);
      shader.uniforms.pathMask={value:maskTex};shader.uniforms.dirt={value:landscapeTexture('loam')};
      shader.uniforms.beach={value:landscapeTexture('beach')};shader.uniforms.frost=pathFrost;
      shader.vertexShader='varying vec2 vLand;\n'+shader.vertexShader.replace('float dz = wp.z','vLand=wp.xz;float dz=wp.z');
      shader.fragmentShader='varying vec2 vLand;uniform sampler2D pathMask,dirt,beach;uniform float frost;\n'+shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        vec2 p=vLand;
        vec2 warp=vec2(sin(p.y*2.5)+.34*sin(p.x*5.1+p.y*4.),cos(p.x*2.1)+.34*sin(p.y*4.9-p.x*3.2));
        float path=texture2D(pathMask,.5+(p+.20*warp)/112.).r;
        vec3 dust=texture2D(dirt,p*.23).rgb;
        float cloud=.5+.5*sin(p.x*.82+p.y*.58+sin(p.y*1.7));
        vec3 snowTrail=mix(vec3(.66,.62,.66),vec3(.84,.83,.89),cloud*.27+dust.r*.47);
        vec3 trail=mix(dust,snowTrail,frost);
        diffuseColor.rgb=mix(diffuseColor.rgb,trail,smoothstep(.05,.97,path)*.97);
        float bank=smoothstep(23.38,24.49,p.y+.23*warp.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(beach,vec2((p.x+41.)/82.*14.,(33.4-p.y)/10.*3.)).rgb,bank);
      `);
    };mat.needsUpdate=true;
  }
}
