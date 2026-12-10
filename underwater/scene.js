// © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const $=s=>document.querySelector(s);
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.toneMapping=THREE.NeutralToneMapping;
const FOG=0x0b5a78;
const scene=new THREE.Scene();
scene.background=new THREE.Color(FOG);
scene.fog=new THREE.FogExp2(FOG,.046);
const camera=new THREE.PerspectiveCamera(58,1,.1,160);
camera.position.set(1,3.4,12.5);
const ctl=new OrbitControls(camera,canvas);
ctl.target.set(0,2.6,0);
ctl.enableDamping=true;ctl.dampingFactor=.06;ctl.enablePan=false;
ctl.minDistance=4;ctl.maxDistance=16;ctl.maxPolarAngle=Math.PI*.51;ctl.minPolarAngle=.55;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
ctl.autoRotate=!calm;ctl.autoRotateSpeed=.4;

// ---------- helpers ----------
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const R=rng(7);
const rr=(a,b)=>a+(b-a)*R();
const gauss=()=>(R()+R()+R()+R()-2)*.9;
const U={uTime:{value:0}};
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const H=(x,z)=>{const d=Math.hypot(x,z);return Math.sin(x*.21)*Math.cos(z*.17)*.8+Math.sin(x*.55+z*.31)*.22+sm(15,30,d)*5-.5;};

const CAUS=`{vec2 p=vWP.xz*.6;float t=uTime*.45;float v=0.;for(int i=0;i<3;i++){p+=vec2(sin(p.y*1.3+t),cos(p.x*1.1-t))*.55;v+=sin(p.x*2.3)*sin(p.y*2.7);}
float c=pow(1.-abs(v/3.),7.);gl_FragColor.rgb+=vec3(.5,.95,1.)*c*.55*clamp(1.-vWP.y*.09,0.,1.);}`;
function caustify(m){
  m.customProgramCacheKey=()=>'caus';
  m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;')
      .replace('#include <project_vertex>','#include <project_vertex>\nvec4 wp_=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nwp_=instanceMatrix*wp_;\n#endif\nvWP=(modelMatrix*wp_).xyz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vWP;uniform float uTime;')
      .replace('#include <fog_fragment>',CAUS+'\n#include <fog_fragment>');};
  return m;
}
// sway: bends the object sideways more towards its free end. axis: local y runs 0..1 (len=1) or -1..0
function sway(m,key,body){
  m.customProgramCacheKey=()=>key;
  m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+body);};
  return m;
}
const dummy=new THREE.Object3D();

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0x9fe8ff,0x1b5a6a,1.55));
const sun=new THREE.DirectionalLight(0xdffaff,2.1);sun.position.set(-4,14,6);scene.add(sun);
const fill=new THREE.PointLight(0x40e0d0,18,22,1.6);fill.position.set(0,2.5,0);scene.add(fill);

// ---------- seabed ----------
{
  const g=new THREE.PlaneGeometry(90,90,150,150);g.rotateX(-Math.PI/2);
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=H(x,z);p.setY(i,h);
    const t=sm(-1.3,1,h),d=Math.hypot(x,z)/45,k=1-d*.55;
    col[i*3]=(.55+.25*t)*k;col[i*3+1]=(.62+.2*t)*k;col[i*3+2]=(.55+.12*t)*k;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,caustify(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}))));
}

// ---------- coral ----------
function coralGeo(seed,depth){
  const r=rng(seed),gs=[];
  (function rec(m,len,rad,d){
    const g=new THREE.CylinderGeometry(rad*.66,rad,len,6,1,true);g.translate(0,len/2,0);g.applyMatrix4(m);gs.push(g);
    const top=new THREE.Matrix4().multiplyMatrices(m,new THREE.Matrix4().makeTranslation(0,len,0));
    if(d>0){const n=2+(r()<.5?1:0);
      for(let i=0;i<n;i++){const q=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler((r()-.5)*1.0+(i-.8)*.35,r()*6.28,(r()-.5)*1.0+(i-1)*.45));
        rec(new THREE.Matrix4().multiplyMatrices(top,q),len*.74,rad*.7,d-1);}}
    else{const s=new THREE.SphereGeometry(rad*1.15,6,5);s.applyMatrix4(top);gs.push(s);}
  })(new THREE.Matrix4(),1,.13,depth);
  return mergeGeometries(gs);
}
const centers=Array.from({length:8},(_,i)=>{const a=i/8*6.28+rr(-.3,.3),d=rr(2.5,8);return[Math.cos(a)*d,Math.sin(a)*d];});
function scatter(mesh,n,fn,pal,spread=2.4){
  for(let i=0;i<n;i++){const c=centers[(R()*centers.length)|0];
    let x=c[0]+gauss()*spread,z=c[1]+gauss()*spread;const rd=Math.hypot(x,z);if(rd>10){x*=10/rd;z*=10/rd;}const s=fn();
    dummy.position.set(x,H(x,z)-.05,z);dummy.rotation.set(rr(-.12,.12),rr(0,6.28),rr(-.12,.12));dummy.scale.set(s,s*rr(.8,1.3),s);dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new THREE.Color(pal[(R()*pal.length)|0]));}
  mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;scene.add(mesh);
}
const coralMat=()=>caustify(new THREE.MeshStandardMaterial({roughness:.6,side:THREE.DoubleSide,emissive:0x2a0a30,emissiveIntensity:.35}));
[[11,3,['#ff6f91','#ff9671','#ffc75f']],[23,3,['#c34a8c','#845ec2','#ff6f91']],[37,4,['#2ec4b6','#7ae582','#f9c74f']]].forEach(([seed,depth,pal],k)=>{
  scatter(new THREE.InstancedMesh(coralGeo(seed,depth),coralMat(),26),26,()=>rr(.5,1.15),pal,1.9);});
{ // round brain coral
  const g=new THREE.IcosahedronGeometry(1,4),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=1+.07*Math.sin(x*13+z*5)*Math.sin(y*11+x*4);p.setXYZ(i,x*k,y*k*.7,z*k);}
  g.computeVertexNormals();
  scatter(new THREE.InstancedMesh(g,caustify(new THREE.MeshStandardMaterial({roughness:.75})),20),20,()=>rr(.35,.85),['#e9c46a','#e76f51','#8ecae6','#cdb4db'],3);
}
{ // tube sponges
  const gs=[];[[0,0,1.4,.2],[.35,.15,1.0,.16],[-.3,.2,.8,.15]].forEach(([x,z,h,r])=>{const c=new THREE.CylinderGeometry(r*1.2,r,h,10,1,true);c.translate(x,h/2,z);gs.push(c);});
  scatter(new THREE.InstancedMesh(mergeGeometries(gs),caustify(new THREE.MeshStandardMaterial({roughness:.5,side:THREE.DoubleSide,emissive:0x331a44,emissiveIntensity:.5})),14),14,()=>rr(.5,1),['#f4a261','#b56576','#6d6875','#ffd166'],3);
}
{ // rocks
  const g=new THREE.IcosahedronGeometry(1,1),p=g.attributes.position;
  for(let i=0;i<p.count;i++){const k=1+(Math.sin(i*12.9898)*43758.5453%1)*.25;p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.7,p.getZ(i)*k);}
  g.computeVertexNormals();
  const m=new THREE.InstancedMesh(g,caustify(new THREE.MeshStandardMaterial({roughness:1,flatShading:true})),16);
  for(let i=0;i<16;i++){const a=R()*6.28,d=R()<.6?rr(3,9):rr(15,22),x=Math.cos(a)*d,z=Math.sin(a)*d,s=rr(.4,1.8);
    dummy.position.set(x,H(x,z)+s*.15,z);dummy.rotation.set(R(),R()*6,R());dummy.scale.set(s,s,s);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new THREE.Color().setHSL(.55,.2,rr(.25,.42)));}
  scene.add(m);
}

// ---------- kelp ----------
{
  const g=new THREE.PlaneGeometry(.55,1,1,14);g.translate(0,.5,0);
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const y=p.getY(i);col[i*3]=.04+.3*y;col[i*3+1]=.22+.6*y;col[i*3+2]=.1+.28*y;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const mat=sway(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.7,emissive:0x0a3a1a,emissiveIntensity:.5}),'kelp',
   'float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*1.3;float y_=transformed.y;transformed.x*=1.-y_*.55;transformed.x+=sin(uTime*.9+ph+y_*3.2)*.55*y_*y_;transformed.z+=cos(uTime*.7+ph*1.3+y_*2.6)*.35*y_*y_;');
  const n=170,m=new THREE.InstancedMesh(g,mat,n);
  for(let i=0;i<n;i++){const c=centers[(R()*centers.length)|0],x=c[0]+gauss()*2.4,z=c[1]+gauss()*2.4,h=rr(2.5,6);
    dummy.position.set(x,H(x,z)-.1,z);dummy.rotation.set(0,R()*6.28,0);dummy.scale.set(rr(.6,1),h,1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}
  m.frustumCulled=false;scene.add(m);
}

// ---------- fish ----------
const fishGeo=(()=>{
  const body=new THREE.SphereGeometry(.5,14,10);body.scale(1.5,.78,.3);
  const tail=new THREE.ConeGeometry(.3,.5,4);tail.rotateZ(-Math.PI/2);tail.scale(1,1.5,.2);tail.translate(-.95,0,0);
  const fin=new THREE.ConeGeometry(.16,.4,3);fin.rotateZ(-Math.PI/2);fin.scale(1,1.1,.12);fin.translate(-.15,.36,0);
  const g=mergeGeometries([body,tail,fin]);
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),k=.62+.55*sm(-.35,.35,-y);const h=sm(.05,.75,x)*.0;col[i*3]=k;col[i*3+1]=k;col[i*3+2]=k;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));return g;
})();
const fishMat=sway(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,metalness:.2,emissive:0x112233,emissiveIntensity:.3}),'fish',
 'float ph_=instanceMatrix[3].x*3.1+instanceMatrix[3].z*2.3;transformed.z+=sin(uTime*9.-transformed.x*4.+ph_)*.13*smoothstep(.5,-1.1,transformed.x);');
const schools=[
 {n:70,col:'#ff8a1f',y:4.2,r:7,w:.2,s:[.2,.3]},
 {n:70,col:'#26b6ff',y:2.6,r:5,w:-.26,s:[.2,.3]},
 {n:60,col:'#f2f7ff',y:5.6,r:9.5,w:.15,s:[.2,.28]},
 {n:40,col:'#ffd23f',y:3.4,r:3.6,w:-.33,s:[.22,.3]},
 {n:7,col:'#5d7a99',y:6.5,r:12,w:.07,s:[.8,1.1]}];
const NF=schools.reduce((a,s)=>a+s.n,0);
const fishMesh=new THREE.InstancedMesh(fishGeo,fishMat,NF);fishMesh.frustumCulled=false;scene.add(fishMesh);
const F={p:new Float32Array(NF*3),v:new Float32Array(NF*3),o:new Float32Array(NF*3),s:new Float32Array(NF),sc:new Uint8Array(NF),sp:new Float32Array(NF)};
{let k=0;schools.forEach((S,si)=>{for(let i=0;i<S.n;i++,k++){
  const a=R()*6.28,b=Math.acos(2*R()-1),rad=S.n<10?0:Math.cbrt(R())*1.9;
  F.o[k*3]=Math.sin(b)*Math.cos(a)*rad;F.o[k*3+1]=Math.cos(b)*rad*.6;F.o[k*3+2]=Math.sin(b)*Math.sin(a)*rad;
  F.p[k*3]=rr(-8,8);F.p[k*3+1]=S.y;F.p[k*3+2]=rr(-8,8);F.s[k]=rr(S.s[0],S.s[1]);F.sc[k]=si;F.sp[k]=rr(.85,1.15);
  fishMesh.setColorAt(k,new THREE.Color(S.col).offsetHSL(rr(-.02,.02),0,rr(-.06,.06)));}});}
const food=[];const foodMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshStandardMaterial({color:0xffc46b,emissive:0xff9a3c,emissiveIntensity:.8}),40);
foodMesh.count=0;foodMesh.frustumCulled=false;scene.add(foodMesh);
const scares=[];
const qy=new THREE.Quaternion(),xaxis=new THREE.Vector3(1,0,0),dirv=new THREE.Vector3(),pv=new THREE.Vector3(),sv=new THREE.Vector3();

// ---------- jellyfish ----------
const jellies=[];
{
  const bellG=new THREE.SphereGeometry(.85,28,14,0,Math.PI*2,0,Math.PI*.56);
  const tent=new THREE.CylinderGeometry(.018,.006,1,5,10,true);tent.translate(0,-.5,0);
  const tentMat=sway(new THREE.MeshBasicMaterial({color:0xffc6f2,transparent:true,opacity:.55,depthWrite:false,blending:THREE.AdditiveBlending}),'tent',
   'float ph_=instanceMatrix[3].x*5.;float y_=-transformed.y;transformed.x+=sin(uTime*2.+y_*5.+ph_)*.12*y_;transformed.z+=cos(uTime*1.7+y_*4.+ph_)*.12*y_;');
  [[0xff7fd0,0xff3aa8],[0x7fc8ff,0x3a7aff],[0xb89bff,0x7a4aff],[0x7fffe0,0x1ac8a8]].forEach((c,i)=>{
    const g=new THREE.Group();
    const bell=new THREE.Mesh(bellG,new THREE.MeshStandardMaterial({color:c[0],emissive:c[1],emissiveIntensity:.9,transparent:true,opacity:.5,roughness:.2,depthWrite:false,side:THREE.DoubleSide}));
    g.add(bell);
    const tm=new THREE.InstancedMesh(tent,tentMat,12);
    for(let k=0;k<12;k++){const a=k/12*6.28;dummy.position.set(Math.cos(a)*.62,.02,Math.sin(a)*.62);dummy.rotation.set(0,0,0);dummy.scale.set(1,rr(1.4,2.4),1);dummy.updateMatrix();tm.setMatrixAt(k,dummy.matrix);}
    tm.frustumCulled=false;g.add(tm);
    const L=new THREE.PointLight(c[1],6,6,2);L.position.y=-.2;g.add(L);
    scene.add(g);jellies.push({g,bell,ph:i*1.7,s:rr(1,1.5)});g.scale.setScalar(jellies[i].s);});
}

// ---------- bubbles ----------
const NB=600;
const bub={p:new Float32Array(NB*3),v:new Float32Array(NB),geo:new THREE.BufferGeometry()};
for(let i=0;i<NB;i++){bub.p[i*3]=rr(-16,16);bub.p[i*3+1]=rr(-1,13);bub.p[i*3+2]=rr(-16,16);bub.v[i]=rr(.4,1.4);}
bub.geo.setAttribute('position',new THREE.BufferAttribute(bub.p,3));
const bubTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');
  const g=x.createRadialGradient(32,32,2,32,32,30);g.addColorStop(0,'rgba(255,255,255,.04)');g.addColorStop(.78,'rgba(200,245,255,.12)');g.addColorStop(.9,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');
  x.fillStyle=g;x.fillRect(0,0,64,64);x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(22,22,4,0,7);x.fill();return new THREE.CanvasTexture(c);})();
const bubbles=new THREE.Points(bub.geo,new THREE.PointsMaterial({map:bubTex,size:.32,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,color:0xbff4ff}));
bubbles.frustumCulled=false;scene.add(bubbles);

// ---------- light shafts ----------
const rays=[];
{
  const mat=new THREE.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:false,
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vUv;uniform float uTime;void main(){float a=pow(vUv.y,1.6)*(.65+.35*sin(uTime*.5+vUv.x*18.));gl_FragColor=vec4(vec3(.45,.9,1.)*a*.2,1.);}'});
  for(let i=0;i<7;i++){const m=new THREE.Mesh(new THREE.CylinderGeometry(rr(1.6,3),rr(.15,.5),18,18,1,true),mat);
    m.position.set(rr(-14,14),5,rr(-14,10));m.rotation.z=.2;m.rotation.x=rr(-.1,.1);rays.push([m,m.position.x,rr(0,6.28)]);scene.add(m);}
}

// ---------- whale far away ----------
const whale=new THREE.Group();
{
  const mat=new THREE.MeshBasicMaterial({color:0x0a4d6b});
  const body=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),mat);body.scale.set(7,1.6,1.7);whale.add(body);
  const tail=new THREE.Mesh(new THREE.ConeGeometry(.8,5,8),mat);tail.rotation.z=Math.PI/2;tail.position.x=-8;tail.scale.set(1,1,.5);whale.add(tail);
  const fl=new THREE.Mesh(new THREE.BoxGeometry(.5,.2,3.6),mat);fl.position.x=-10.6;whale.add(fl);
  const fin=new THREE.Mesh(new THREE.BoxGeometry(1.8,.18,.9),mat);fin.position.set(2,-1.2,1.9);fin.rotation.z=-.5;whale.add(fin);
  scene.add(whale);
}

// ---------- sound ----------
let ac=null,amb=null,soundOn=false;
function audio(){
  if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)();
  const n=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=n.getChannelData(0);let l=0;for(let i=0;i<d.length;i++){l=(l+.02*(Math.random()*2-1))/1.02;d[i]=l*3.5;}
  const src=ac.createBufferSource();src.buffer=n;src.loop=true;
  const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=380;
  const lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.11;lg.gain.value=160;lfo.connect(lg);lg.connect(f.frequency);lfo.start();
  amb=ac.createGain();amb.gain.value=0;src.connect(f);f.connect(amb);amb.connect(ac.destination);src.start();
}
function blub(f=520){if(!soundOn||!ac)return;const o=ac.createOscillator(),g=ac.createGain();o.type='sine';
  o.frequency.setValueAtTime(f,ac.currentTime);o.frequency.exponentialRampToValueAtTime(f*2.2,ac.currentTime+.09);
  g.gain.setValueAtTime(.0001,ac.currentTime);g.gain.exponentialRampToValueAtTime(.09,ac.currentTime+.01);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+.13);
  o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.15);}

// ---------- interaction ----------
const ray=new THREE.Raycaster(),plane=new THREE.Plane(new THREE.Vector3(0,1,0),-3.4);
function tapAt(cx,cy){
  ray.setFromCamera({x:cx/innerWidth*2-1,y:-(cy/innerHeight)*2+1},camera);
  const hit=new THREE.Vector3();if(!ray.ray.intersectPlane(plane,hit)||hit.distanceTo(camera.position)>40)ray.ray.at(10,hit);
  scares.push({p:hit.clone(),t:0});
  for(let k=0;k<26;k++){const i=(R()*NB)|0;bub.p[i*3]=hit.x+gauss()*.6;bub.p[i*3+1]=hit.y+gauss()*.6;bub.p[i*3+2]=hit.z+gauss()*.6;bub.v[i]=rr(1,2.4);}
  blub(420+R()*300);
}
let down=null;
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,performance.now()];});
canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<7&&performance.now()-down[2]<450)tapAt(e.clientX,e.clientY);down=null;});
function feed(){
  for(let k=0;k<14;k++)if(food.length<40)food.push({p:new THREE.Vector3(ctl.target.x+gauss()*2.4,rr(8.5,10.5),ctl.target.z+gauss()*2.4)});
  blub(300);
}
$('#bFeed').onclick=feed;
$('#bDrift').onclick=e=>{ctl.autoRotate=!ctl.autoRotate;e.currentTarget.classList.toggle('on',ctl.autoRotate);};
$('#bDrift').classList.toggle('on',ctl.autoRotate);
$('#bSound').onclick=e=>{audio();soundOn=!soundOn;if(ac.state==='suspended')ac.resume();amb.gain.setTargetAtTime(soundOn?.28:0,ac.currentTime,.4);e.currentTarget.classList.toggle('on',soundOn);if(soundOn)blub(600);};
addEventListener('keydown',e=>{if(e.key==='f'||e.key==='F')feed();});

function resize(){renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?72:58;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

// ---------- loop ----------
const clock=new THREE.Clock();let T=0;
const SP=[0,0,0,0,0];
function frame(){
  const dt=Math.min(.05,clock.getDelta());T+=dt;U.uTime.value=T;
  ctl.update();
  // fish
  for(let i=0;i<NF;i++){
    const S=schools[F.sc[i]],a=T*S.w+F.sc[i]*1.9;
    let tx=Math.cos(a)*S.r+F.o[i*3]+Math.sin(T*.7+i)*.2,ty=S.y+Math.sin(T*.3+F.sc[i])*1.1+F.o[i*3+1],tz=Math.sin(a*1.08)*S.r*.8+F.o[i*3+2];
    let pull=1.4;
    if(food.length){let best=1e9,bf=null;for(const f of food){const dx=f.p.x-F.p[i*3],dy=f.p.y-F.p[i*3+1],dz=f.p.z-F.p[i*3+2],d=dx*dx+dy*dy+dz*dz;if(d<best){best=d;bf=f;}}
      if(bf&&best<110){tx=bf.p.x;ty=bf.p.y;tz=bf.p.z;pull=3.4;}}
    const ax=(tx-F.p[i*3])*pull-F.v[i*3]*1.1,ay=(ty-F.p[i*3+1])*pull-F.v[i*3+1]*1.4,az=(tz-F.p[i*3+2])*pull-F.v[i*3+2]*1.1;
    F.v[i*3]+=ax*dt;F.v[i*3+1]+=ay*dt;F.v[i*3+2]+=az*dt;
    for(const s of scares){const dx=F.p[i*3]-s.p.x,dy=F.p[i*3+1]-s.p.y,dz=F.p[i*3+2]-s.p.z,d2=dx*dx+dy*dy+dz*dz;
      if(s.t<.12&&d2<42){const k=18/(Math.sqrt(d2)+.6);F.v[i*3]+=dx*k*dt*9;F.v[i*3+1]+=dy*k*dt*5;F.v[i*3+2]+=dz*k*dt*9;}}
    let sp=Math.hypot(F.v[i*3],F.v[i*3+1],F.v[i*3+2]);const mx=(F.sc[i]===4?1.6:3.2)*F.sp[i]+(scares.length?3:0);
    if(sp>mx){const k=mx/sp;F.v[i*3]*=k;F.v[i*3+1]*=k;F.v[i*3+2]*=k;sp=mx;}
    F.p[i*3]+=F.v[i*3]*dt;F.p[i*3+1]=Math.max(H(F.p[i*3],F.p[i*3+2])+.5,F.p[i*3+1]+F.v[i*3+1]*dt);F.p[i*3+2]+=F.v[i*3+2]*dt;
    if(sp>.05){dirv.set(F.v[i*3],F.v[i*3+1]*.5,F.v[i*3+2]).normalize();qy.setFromUnitVectors(xaxis,dirv);}
    dummy.position.set(F.p[i*3],F.p[i*3+1],F.p[i*3+2]);dummy.quaternion.copy(qy);dummy.scale.setScalar(F.s[i]);dummy.updateMatrix();fishMesh.setMatrixAt(i,dummy.matrix);
  }
  fishMesh.instanceMatrix.needsUpdate=true;
  for(let k=scares.length-1;k>=0;k--){scares[k].t+=dt;if(scares[k].t>.5)scares.splice(k,1);}
  // food
  for(let k=food.length-1;k>=0;k--){const f=food[k];f.p.y-=dt*.7;f.p.x+=Math.sin(T*2+k)*dt*.1;
    let eaten=f.p.y<H(f.p.x,f.p.z)+.1;
    if(!eaten)for(let i=0;i<NF;i+=3){const dx=F.p[i*3]-f.p.x,dy=F.p[i*3+1]-f.p.y,dz=F.p[i*3+2]-f.p.z;if(dx*dx+dy*dy+dz*dz<.25){eaten=true;break;}}
    if(eaten){food.splice(k,1);const b=(R()*NB)|0;bub.p[b*3]=f.p.x;bub.p[b*3+1]=f.p.y;bub.p[b*3+2]=f.p.z;bub.v[b]=1.4;}}
  foodMesh.count=food.length;food.forEach((f,k)=>{dummy.position.copy(f.p);dummy.scale.setScalar(1);dummy.rotation.set(0,0,0);dummy.updateMatrix();foodMesh.setMatrixAt(k,dummy.matrix);});foodMesh.instanceMatrix.needsUpdate=true;
  // jellies
  jellies.forEach((j,i)=>{const t=T*.22+j.ph,p=Math.sin(T*1.7+j.ph);
    j.g.position.set(Math.sin(t)*9+Math.cos(t*.6)*2,4.6+Math.sin(T*.3+j.ph)*1.8+Math.max(0,p)*.25,Math.cos(t*.8)*8-1);
    j.g.rotation.y=T*.1+j.ph;
    j.bell.scale.set(1+.1*p,1-.16*p,1+.1*p);});
  // bubbles
  for(let i=0;i<NB;i++){bub.p[i*3+1]+=bub.v[i]*dt;bub.p[i*3]+=Math.sin(T*1.3+i)*dt*.12;if(bub.v[i]>1.5)bub.v[i]-=dt*.4;
    if(bub.p[i*3+1]>13){bub.p[i*3+1]=H(bub.p[i*3],bub.p[i*3+2]);bub.v[i]=rr(.4,1.4);}}
  bub.geo.attributes.position.needsUpdate=true;
  // rays + whale + fill light
  rays.forEach(([m,x0,ph])=>{m.position.x=x0+Math.sin(T*.12+ph)*1.4;});
  const wt=(T*.9)%120;whale.position.set(-50+wt*.85,11+Math.sin(T*.2)*.6,-30);whale.rotation.z=Math.sin(T*.4)*.03;
  fill.position.set(ctl.target.x+Math.sin(T*.2)*3,2.5,ctl.target.z+Math.cos(T*.2)*3);
  renderer.render(scene,camera);
  requestAnimationFrame(frame);
}
frame();
window.__reef={tap:tapAt,feed,camera,ctl};
