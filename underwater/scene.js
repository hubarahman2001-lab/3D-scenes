// © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {makeExplorer} from '../explore.js';

const $=s=>document.querySelector(s);
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.toneMapping=THREE.NeutralToneMapping;
const FOG=0x0a4d66;
const scene=new THREE.Scene();
scene.background=new THREE.Color(FOG);
scene.fog=new THREE.FogExp2(FOG,.036);
const camera=new THREE.PerspectiveCamera(58,1,.1,160);
camera.position.set(-3,6.2,13.5);
const ctl=new OrbitControls(camera,canvas);
ctl.target.set(-1,3.6,-1);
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
  const g=new THREE.PlaneGeometry(.6,1,4,30);g.translate(0,.5,0);
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),wd=1-.62*y+.1*Math.sin(y*9);
    p.setX(i,x*wd+Math.sin(y*26+x*3)*.035*y);p.setZ(i,Math.sin(y*14+x*5)*.05*(.4+y)); // ruffled edges, slight curl
    const edge=Math.abs(x)/.3,vein=1-Math.min(1,edge*3.2);
    const k=.55+.45*y;col[i*3]=(.05+.22*y)*(1+.25*edge)+vein*.04;col[i*3+1]=(.2+.52*y)*(.85+.3*edge)+vein*.07;col[i*3+2]=(.07+.2*y)+vein*.02;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  const mat=sway(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.55,emissive:0x0c4a24,emissiveIntensity:.55}),'kelp2',
   'float ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*1.3;float y_=transformed.y;float w1=sin(uTime*.8+ph+y_*3.4),w2=sin(uTime*1.7+ph*1.7+y_*7.);transformed.x+=(w1*.5+w2*.12)*y_*y_;transformed.z+=(cos(uTime*.6+ph*1.3+y_*2.8)*.34+w2*.1)*y_*y_;');
  const n=150,m=new THREE.InstancedMesh(g,mat,n);
  for(let i=0;i<n;i++){const c=centers[(R()*centers.length)|0],x=c[0]+gauss()*2.4,z=c[1]+gauss()*2.4,h=rr(2.6,6.4);
    dummy.position.set(x,H(x,z)-.1,z);dummy.rotation.set(0,R()*6.28,0);dummy.scale.set(rr(.7,1.2),h,1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);
    m.setColorAt(i,new THREE.Color().setHSL(rr(.22,.3),rr(.5,.8),rr(.5,.85)).multiplyScalar(1));}
  m.frustumCulled=false;scene.add(m);
}

// ---------- fish ----------
const fishGeo=(()=>{
  const parts=[];
  const body=new THREE.SphereGeometry(1,22,16);const bp=body.attributes.position;
  for(let i=0;i<bp.count;i++){const x=bp.getX(i),y=bp.getY(i),z=bp.getZ(i),tp=1-.62*sm(-.1,-1,x),hd=1-.35*sm(.55,1,x);bp.setXYZ(i,x*1.0,y*.46*tp*hd+(x>.2?-.02:0),z*.26*tp*hd);}
  parts.push(body);
  const tri=(a,b,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([...a,...b,...c],3));g.computeVertexNormals();return g;};
  parts.push(tri([-.82,0,0],[-1.6,.5,0],[-1.38,0,0]),tri([-.82,0,0],[-1.38,0,0],[-1.6,-.5,0]));          // tail fin
  parts.push(tri([.35,.4,0],[-.45,.4,0],[-.25,.86,0]),tri([-.2,-.32,0],[-.55,-.34,0],[-.45,-.62,0]));    // back and belly fins
  [-1,1].forEach(sd=>parts.push(tri([.3,-.12,.2*sd],[.02,-.1,.22*sd],[-.12,-.4,.45*sd])));               // side fins
  parts.forEach(q=>{if(q.attributes.uv)q.deleteAttribute('uv');});const g=mergeGeometries(parts.map(q=>q.index?q.toNonIndexed():q));
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i);let k=.7+.5*sm(.15,-.35,-y*1.4);if(x>-.05&&x<.28&&Math.abs(y)<.5)k*=.62;if(x<-.8)k*=.9;col[i*3]=k;col[i*3+1]=k;col[i*3+2]=k;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();return g;
})();
const eyeGeo=(()=>{const gs=[];[-1,1].forEach(sd=>{const w=new THREE.SphereGeometry(.12,10,8);w.translate(.66,.12,.15*sd);const pu=new THREE.SphereGeometry(.07,8,6);pu.translate(.74,.12,.18*sd);
  [[w,[1,1,1]],[pu,[.02,.02,.04]]].forEach(([q,c])=>{const n=q.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=c[0];a[i*3+1]=c[1];a[i*3+2]=c[2];}q.setAttribute('color',new THREE.BufferAttribute(a,3));gs.push(q.index?q.toNonIndexed():q);});});
  return mergeGeometries(gs);})();
const fishMat=sway(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.4,metalness:.15,emissive:0x112233,emissiveIntensity:.3}),'fish2',
 'float ph_=instanceMatrix[3].x*3.1+instanceMatrix[3].z*2.3;float w_=smoothstep(.3,-1.6,transformed.x);transformed.z+=sin(uTime*8.-transformed.x*3.2+ph_)*.32*w_*w_;transformed.x+=sin(uTime*8.+ph_)*.02*w_;');
const schools=[
 {n:70,col:'#ff8a1f',y:4.2,r:7,w:.2,s:[.2,.3]},
 {n:70,col:'#26b6ff',y:2.6,r:5,w:-.26,s:[.2,.3]},
 {n:60,col:'#f2f7ff',y:5.6,r:9.5,w:.15,s:[.2,.28]},
 {n:40,col:'#ffd23f',y:3.4,r:3.6,w:-.33,s:[.22,.3]},
 {n:7,col:'#9ec3e0',y:6.5,r:12,w:.07,s:[.8,1.1]}];
const NF=schools.reduce((a,s)=>a+s.n,0);
const fishMesh=new THREE.InstancedMesh(fishGeo,fishMat,NF);fishMesh.frustumCulled=false;scene.add(fishMesh);
const eyeMesh=new THREE.InstancedMesh(eyeGeo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.2,metalness:0}),NF);eyeMesh.frustumCulled=false;scene.add(eyeMesh);
const F={p:new Float32Array(NF*3),v:new Float32Array(NF*3),o:new Float32Array(NF*3),s:new Float32Array(NF),sc:new Uint8Array(NF),sp:new Float32Array(NF)};
{let k=0;schools.forEach((S,si)=>{for(let i=0;i<S.n;i++,k++){
  const a=R()*6.28,b=Math.acos(2*R()-1),rad=S.n<10?0:Math.cbrt(R())*1.9;
  F.o[k*3]=Math.sin(b)*Math.cos(a)*rad;F.o[k*3+1]=Math.cos(b)*rad*.6;F.o[k*3+2]=Math.sin(b)*Math.sin(a)*rad;
  F.p[k*3]=rr(-8,8);F.p[k*3+1]=S.y;F.p[k*3+2]=rr(-8,8);F.s[k]=rr(S.s[0],S.s[1])*1.45;F.sc[k]=si;F.sp[k]=rr(.85,1.15);
  fishMesh.setColorAt(k,new THREE.Color(S.col).offsetHSL(rr(-.02,.02),0,rr(-.06,.06)));}});}
const food=[];const foodMesh=new THREE.InstancedMesh(new THREE.SphereGeometry(.07,8,6),new THREE.MeshStandardMaterial({color:0xffc46b,emissive:0xff9a3c,emissiveIntensity:.8}),40);
foodMesh.count=0;foodMesh.frustumCulled=false;scene.add(foodMesh);
const scares=[];
const qy=new THREE.Quaternion(),xaxis=new THREE.Vector3(1,0,0),dirv=new THREE.Vector3(),pv=new THREE.Vector3(),sv=new THREE.Vector3();

// ---------- jellyfish ----------
const jellies=[];
{
  const bellG=new THREE.SphereGeometry(.9,40,20,0,Math.PI*2,0,Math.PI*.58);const bpos=bellG.attributes.position;
  for(let i=0;i<bpos.count;i++){const x=bpos.getX(i),y=bpos.getY(i),z=bpos.getZ(i),a=Math.atan2(z,x),rim=sm(.25,-.4,y);bpos.setY(i,y-rim*(.1+.07*Math.sin(a*14)));const f=1+rim*.08*Math.sin(a*14);bpos.setX(i,x*f);bpos.setZ(i,z*f);}
  bellG.computeVertexNormals();
  const innerG=new THREE.SphereGeometry(.62,24,12,0,Math.PI*2,0,Math.PI*.5);
  const fres=(m,pw)=>{m.onBeforeCompile=sh=>{sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>','float fr_=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),'+pw+');gl_FragColor.a=clamp(gl_FragColor.a*(.35+1.5*fr_),0.,1.);gl_FragColor.rgb+=fr_*.35;\n#include <dithering_fragment>');};m.customProgramCacheKey=()=>'fres'+pw;return m;};
  const tent=new THREE.CylinderGeometry(.016,.004,1,5,14,true);tent.translate(0,-.5,0);
  const tentMat=sway(new THREE.MeshBasicMaterial({color:0xffd9f6,transparent:true,opacity:.6,depthWrite:false,blending:THREE.AdditiveBlending}),'tent2',
   'float ph_=instanceMatrix[3].x*5.+instanceMatrix[3].z*3.;float y_=-transformed.y;transformed.x+=sin(uTime*2.1+y_*4.+ph_)*.16*y_+sin(uTime*.7+ph_)*.1*y_*y_;transformed.z+=cos(uTime*1.7+y_*3.4+ph_)*.16*y_;');
  const arm=new THREE.PlaneGeometry(.2,1,2,12);arm.translate(0,-.5,0);
  const armMat=sway(new THREE.MeshStandardMaterial({color:0xffffff,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false,emissive:0xffffff,emissiveIntensity:.35}),'arm',
   'float ph_=instanceMatrix[3].x*2.;float y_=-transformed.y;transformed.x+=sin(uTime*1.5+y_*5.+ph_)*.14*y_;transformed.z+=cos(uTime*1.3+y_*4.+ph_)*.14*y_;transformed.x*=1.+sin(y_*12.)*.35;');
  [[0xff8fd8,0xff3aa8],[0x8fd0ff,0x3a7aff],[0xc4a8ff,0x7a4aff],[0x8fffe6,0x1ac8a8],[0xffc58f,0xff7a1a]].forEach((c,i)=>{
    const g=new THREE.Group();
    const bell=new THREE.Mesh(bellG,fres(new THREE.MeshStandardMaterial({color:c[0],emissive:c[1],emissiveIntensity:.8,transparent:true,opacity:.42,roughness:.15,depthWrite:false,side:THREE.DoubleSide}),2.2));
    g.add(bell);
    const core=new THREE.Mesh(innerG,new THREE.MeshBasicMaterial({color:c[0],transparent:true,opacity:.38,depthWrite:false,blending:THREE.AdditiveBlending}));core.position.y=.04;bell.add(core);
    for(let k=0;k<4;k++){const a=k/4*6.28,t=new THREE.Mesh(new THREE.TorusGeometry(.2,.035,6,16,Math.PI*1.5),new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));t.position.set(Math.cos(a)*.22,.34,Math.sin(a)*.22);t.rotation.set(Math.PI/2,0,a);bell.add(t);}
    const am=new THREE.InstancedMesh(arm,armMat,4);
    for(let k=0;k<4;k++){const a=k/4*6.28+.4;dummy.position.set(Math.cos(a)*.22,-.05,Math.sin(a)*.22);dummy.rotation.set(0,a,0);dummy.scale.set(1,rr(1.1,1.6),1);dummy.updateMatrix();am.setMatrixAt(k,dummy.matrix);}
    am.frustumCulled=false;g.add(am);
    const tm=new THREE.InstancedMesh(tent,tentMat,30);
    for(let k=0;k<30;k++){const a=k/30*6.28;dummy.position.set(Math.cos(a)*.84,-.06,Math.sin(a)*.84);dummy.rotation.set(0,0,0);dummy.scale.set(1,rr(1.8,3.6),1);dummy.updateMatrix();tm.setMatrixAt(k,dummy.matrix);}
    tm.frustumCulled=false;g.add(tm);
    const L=new THREE.PointLight(c[1],5,6,2);L.position.y=-.2;g.add(L);
    scene.add(g);jellies.push({g,bell,ph:i*1.7,s:rr(1,1.6)});g.scale.setScalar(jellies[i].s);});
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
    fragmentShader:'varying vec2 vUv;uniform float uTime;void main(){float x=abs(vUv.x-.5)*2.;float bell=pow(1.-x*x,2.2);float a=bell*pow(vUv.y,1.2)*(1.-smoothstep(.75,1.,1.-vUv.y)*0.)*(.7+.3*sin(uTime*.45+vUv.x*9.+vUv.y*3.));gl_FragColor=vec4(vec3(.5,.95,1.)*a*.16,1.);}'});
  for(let i=0;i<14;i++){const w=rr(2.2,5),g=new THREE.PlaneGeometry(w,26,1,1),a=new THREE.Mesh(g,mat),m=new THREE.Group(),b=new THREE.Mesh(g,mat);b.rotation.y=Math.PI/2;m.add(a,b);
    m.position.set(rr(-20,20),9,rr(-20,12));m.rotation.z=.22+rr(-.06,.06);m.rotation.y=rr(0,3);rays.push([m,m.position.x,rr(0,6.28)]);scene.add(m);}
}
// ---------- tall kelp forest and marine snow ----------
{
  const g=new THREE.PlaneGeometry(.5,1,6,70);g.translate(0,.5,0);const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const y=p.getY(i),x=p.getX(i),saw=Math.abs(((y*46)%1)-.5)*2,wd=y<.08?.25:(.3+.7*saw)*(1-.35*y);
    p.setX(i,x*wd*.9);p.setZ(i,Math.sin(y*20)*.04);const k=y;col[i*3]=.1+.3*k;col[i*3+1]=.2+.38*k;col[i*3+2]=.05+.06*k;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  const mat=sway(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.6,emissive:0x1d4a12,emissiveIntensity:.5}),'kelpTall',
   'float ph=instanceMatrix[3].x*1.3+instanceMatrix[3].z*1.1;float y_=transformed.y;transformed.x+=(sin(uTime*.55+ph+y_*2.1)*.55+sin(uTime*1.3+ph*2.+y_*5.)*.1)*y_*y_*.9;transformed.z+=cos(uTime*.45+ph*1.2+y_*1.8)*.4*y_*y_;');
  const n=230,m=new THREE.InstancedMesh(g,mat,n);
  for(let i=0;i<n;i++){const a=R()*6.283,d=rr(17,36),x=Math.cos(a)*d,z=Math.sin(a)*d*.8-2,h=rr(10,19);
    dummy.position.set(x,H(x,z)-.2,z);dummy.rotation.set(0,R()*6.28,0);dummy.scale.set(rr(.8,1.3),h,1);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);m.setColorAt(i,new THREE.Color().setHSL(rr(.18,.27),rr(.5,.8),rr(.55,.9)));}
  m.frustumCulled=false;scene.add(m);
  const NS=1800,sp=new Float32Array(NS*3);for(let i=0;i<NS;i++){sp[i*3]=rr(-26,26);sp[i*3+1]=rr(0,20);sp[i*3+2]=rr(-26,18);}
  const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  const snow=new THREE.Points(sg,new THREE.PointsMaterial({map:(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32);return new THREE.CanvasTexture(c);})(),color:0xd8fff8,size:.16,transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending}));snow.frustumCulled=false;scene.add(snow);window.__snow=()=>{const a=sg.attributes.position.array;for(let i=0;i<NS;i++){a[i*3+1]-=.012+(i%7)*.0016;a[i*3]+=Math.sin(T*.3+i)*.002;if(a[i*3+1]<0)a[i*3+1]=20;}sg.attributes.position.needsUpdate=true;};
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

const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.55,.75,.72);
composer.addPass(bloom);
function resize(){renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?72:58;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

// ---------- more life: turtle, manta rays, clownfish anemones, shipwreck, treasure, plankton glow ----------
const ticks=[];
const flatM=(c,r=.8)=>new THREE.MeshStandardMaterial({color:c,roughness:r,flatShading:true});
function ell(sx,sy,sz,mat){const m=new THREE.Mesh(new THREE.SphereGeometry(1,12,9),mat);m.scale.set(sx,sy,sz);return m;}
const turtle=(()=>{const g=new THREE.Group(),shell=flatM(0x5a8a3a,.7),skin=flatM(0x8fb86a,.9);
  const body=ell(1.0,.42,.8,shell);body.position.y=.1;g.add(body);
  const belly=ell(.9,.2,.7,flatM(0xe6d9a2));belly.position.y=-.14;g.add(belly);
  for(let i=0;i<5;i++){const a=i/5*6.28,p=ell(.2,.1,.2,flatM(i%2?0x3f6e2c:0x6aa04a));p.position.set(Math.cos(a)*.45,.5,Math.sin(a)*.38);g.add(p);}
  const head=ell(.28,.2,.2,skin);head.position.set(1.12,.12,0);g.add(head);
  [-1,1].forEach(sd=>{const e=ell(.04,.04,.04,flatM(0x111111));e.position.set(1.28,.2,sd*.12);g.add(e);});
  const fl=[];[[.4,1],[.4,-1]].forEach(([x,sd])=>{const f=ell(.62,.06,.26,skin);const pv=new THREE.Group();pv.position.set(x,0,sd*.62);f.position.set(.32,0,sd*.2);f.rotation.y=sd*.5;pv.add(f);g.add(pv);fl.push([pv,sd]);});
  [[-.65,1],[-.65,-1]].forEach(([x,sd])=>{const f=ell(.28,.05,.14,skin);f.position.set(x,-.02,sd*.5);f.rotation.y=-sd*.4;g.add(f);});
  g.scale.setScalar(1.15);scene.add(g);return {g,fl};})();
ticks.push((T)=>{const t=T*.07,x=Math.cos(t)*11,z=Math.sin(t*1.1)*9-2,t2=t+.02,x2=Math.cos(t2)*11,z2=Math.sin(t2*1.1)*9-2,y=5.4+Math.sin(T*.4)*.9;
  turtle.g.position.set(x,y,z);turtle.g.lookAt(x2,y-.05,z2);turtle.g.rotateY(-Math.PI/2);turtle.g.rotateZ(Math.sin(T*.5)*.06);
  const fl=Math.sin(T*1.6)*.6;turtle.fl.forEach(([pv,sd])=>{pv.rotation.x=fl*sd;});});
// manta rays
const mantas=[];{const wing=new THREE.BufferGeometry();wing.setAttribute('position',new THREE.Float32BufferAttribute([0,0,.9, 0,0,-.9, 2.6,-.05,-.1, 0,0,.9, 2.6,-.05,-.1, 0,.0,1.0],3));wing.computeVertexNormals();
  const m=new THREE.MeshStandardMaterial({color:0x2b3e5a,roughness:.7,side:THREE.DoubleSide,flatShading:true}),mb=new THREE.MeshStandardMaterial({color:0xd8e6ee,roughness:.8,flatShading:true});
  for(let i=0;i<3;i++){const g=new THREE.Group(),L=new THREE.Group(),Rg=new THREE.Group();
    const a=new THREE.Mesh(wing,m);L.add(a);const b=new THREE.Mesh(wing,m);b.scale.x=-1;Rg.add(b);g.add(L,Rg);
    const body=ell(.8,.18,.55,m);body.position.set(0,0,.1);g.add(body);const tail=new THREE.Mesh(new THREE.ConeGeometry(.05,2,5),mb);tail.rotation.x=-Math.PI/2;tail.position.z=-1.9;g.add(tail);
    g.scale.setScalar(1.4+i*.2);scene.add(g);mantas.push({g,L,R:Rg,ph:i*2.1,r:13+i*3,y:7.5+i*1.1,sp:.045+i*.008});}}
ticks.push((T)=>{mantas.forEach((o,i)=>{const t=T*o.sp+o.ph,x=Math.cos(t)*o.r,z=Math.sin(t)*o.r*.8-3,t2=t+.02;o.g.position.set(x,o.y+Math.sin(T*.5+i)*.5,z);
  o.g.lookAt(Math.cos(t2)*o.r,o.g.position.y,Math.sin(t2)*o.r*.8-3);o.g.rotateY(Math.PI);const f=Math.sin(T*1.1+i)*.35;o.L.rotation.z=f;o.R.rotation.z=-f;});});
// shipwreck and treasure
{const g=new THREE.Group(),wood=flatM(0x4b3322,1),dark=flatM(0x33241a,1);
  const hull=new THREE.Mesh(new THREE.BoxGeometry(6,1.6,2.4),wood);hull.position.y=.8;hull.rotation.z=.12;g.add(hull);
  const bow=new THREE.Mesh(new THREE.ConeGeometry(1.25,2.6,4),wood);bow.rotation.z=-Math.PI/2;bow.rotation.x=Math.PI/4;bow.position.set(3.9,.8,0);g.add(bow);
  for(let i=-2;i<=2;i++){const rib=new THREE.Mesh(new THREE.BoxGeometry(.16,2.2,2.5),dark);rib.position.set(i*1.1,1.5,0);rib.rotation.z=.12+i*.03;g.add(rib);}
  const mast=new THREE.Mesh(new THREE.CylinderGeometry(.1,.14,5,6),dark);mast.position.set(-.5,3.5,0);mast.rotation.z=.5;g.add(mast);
  const sail=new THREE.Mesh(new THREE.PlaneGeometry(2.4,2.2,6,1),new THREE.MeshStandardMaterial({color:0xcfc6a8,roughness:1,side:THREE.DoubleSide,flatShading:true}));sail.position.set(-1.6,4.3,0);sail.rotation.z=.5;g.add(sail);
  g.position.set(-9,H(-9,-6)+.2,-6);g.rotation.y=.5;scene.add(g);
  const chest=new THREE.Group();const cb=new THREE.Mesh(new THREE.BoxGeometry(.9,.5,.6),flatM(0x6b4423,.9));cb.position.y=.25;chest.add(cb);
  const lid=new THREE.Mesh(new THREE.CylinderGeometry(.3,.3,.9,8,1,false,0,Math.PI),flatM(0x7a4e28,.9));lid.rotation.z=Math.PI/2;lid.rotation.y=Math.PI/2;lid.position.set(0,.55,-.05);lid.rotation.order='YXZ';chest.add(lid);
  const gold=new THREE.Mesh(new THREE.SphereGeometry(.34,8,6,0,6.28,0,1.4),new THREE.MeshStandardMaterial({color:0xffc83a,emissive:0xff9a10,emissiveIntensity:.5,roughness:.3,metalness:.6}));gold.position.set(0,.5,.02);gold.scale.set(1.1,.6,.8);chest.add(gold);
  [[-.15,0],[.2,.1],[.05,-.1]].forEach(([x,z])=>{const c=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.02,10),gold.material);c.position.set(x,.74,z);chest.add(c);});
  chest.position.set(3.4,H(3.4,-5.6)+.05,-5.6);chest.rotation.y=-.5;scene.add(chest);
  const pl=new THREE.PointLight(0xffc04a,4,5,1.6);pl.position.set(3.4,1.3,-5.6);scene.add(pl);ticks.push((T)=>{pl.intensity=3.5+Math.sin(T*3)*.8;});}
// clownfish in anemones
{const stem=flatM(0xe85a8a,.8),tipM=new THREE.MeshStandardMaterial({color:0xffb0d0,emissive:0xff4f9a,emissiveIntensity:.35,roughness:.6}),anems=[];
  [[2.5,4.5],[-3.2,3.2],[5.8,1.2]].forEach(([x,z],k)=>{const g=new THREE.Group();for(let i=0;i<22;i++){const a=i*2.4,r=.1+.38*Math.sqrt(i/22),t=new THREE.Mesh(new THREE.CylinderGeometry(.02,.05,.55,5),i%3?tipM:stem);t.position.set(Math.cos(a)*r,.3,Math.sin(a)*r);t.rotation.set(Math.sin(a)*.4,0,-Math.cos(a)*.4);t.userData={a,ph:i};g.add(t);}
    g.position.set(x,H(x,z),z);scene.add(g);anems.push(g);
    for(let f=0;f<2;f++){const fish=new THREE.Group(),body=ell(.2,.11,.09,flatM(0xff7a1a,.6));fish.add(body);[-.05,.1].forEach(xx=>{const st=ell(.03,.115,.095,flatM(0xffffff,.6));st.position.x=xx;fish.add(st);});
      const tail=new THREE.Mesh(new THREE.ConeGeometry(.09,.14,4),flatM(0xff7a1a));tail.rotation.z=Math.PI/2;tail.position.x=-.22;fish.add(tail);scene.add(fish);
      ticks.push((T)=>{const t=T*(.8+f*.3)+k*2+f*3;fish.position.set(x+Math.cos(t)*.5,H(x,z)+.55+Math.sin(T*1.7+f)*.08+f*.12,z+Math.sin(t)*.5);fish.rotation.y=-t-Math.PI/2;});}
    ticks.push((T)=>{g.children.forEach(t=>{t.rotation.z+=(Math.sin(T*1.6+t.userData.ph)*.004);t.rotation.x+=Math.cos(T*1.4+t.userData.ph)*.004;});});});}
// glowing plankton
{const N=260,pg=new THREE.BufferGeometry(),pp=new Float32Array(N*3),base=new Float32Array(N*3),ph=new Float32Array(N);
  for(let i=0;i<N;i++){base[i*3]=rr(-16,16);base[i*3+1]=rr(1,10);base[i*3+2]=rr(-16,16);ph[i]=R()*6.28;}
  pg.setAttribute('position',new THREE.BufferAttribute(pp,3));
  const tex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(180,255,240,1)');g.addColorStop(.35,'rgba(90,230,255,.5)');g.addColorStop(1,'rgba(0,160,255,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
  const pts=new THREE.Points(pg,new THREE.PointsMaterial({map:tex,size:.35,transparent:true,opacity:.85,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));pts.frustumCulled=false;scene.add(pts);
  ticks.push((T)=>{for(let i=0;i<N;i++){pp[i*3]=base[i*3]+Math.sin(T*.3+ph[i])*.9;pp[i*3+1]=base[i*3+1]+Math.sin(T*.5+ph[i]*2)*.6;pp[i*3+2]=base[i*3+2]+Math.cos(T*.27+ph[i])*.9;}pg.attributes.position.needsUpdate=true;pts.material.opacity=.6+Math.sin(T*.8)*.25;});}

const ex=makeExplorer({camera,canvas,ctl,bar:document.querySelector('#bar'),ground:H,bounds:26,fly:true,speed:4.6,limits:[0,13],onChange:on=>{document.querySelector('#hint').textContent=on?'You are swimming. Fish scatter when you get close.':'Drag to look around. Tap the water to scatter the fish.';}});
// ---------- loop ----------
const clock=new THREE.Clock();let T=0;
const SP=[0,0,0,0,0];
function frame(){
  const dt=Math.min(.05,clock.getDelta());T+=dt;U.uTime.value=T;
  if(!ex.on)ctl.update();else{ex.update(dt);if(Math.random()<dt*3&&scares.length<3)scares.push({p:camera.position.clone(),t:.05});}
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
    dummy.position.set(F.p[i*3],F.p[i*3+1],F.p[i*3+2]);dummy.quaternion.copy(qy);dummy.scale.setScalar(F.s[i]);dummy.updateMatrix();fishMesh.setMatrixAt(i,dummy.matrix);eyeMesh.setMatrixAt(i,dummy.matrix);
  }
  fishMesh.instanceMatrix.needsUpdate=true;eyeMesh.instanceMatrix.needsUpdate=true;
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
    j.bell.scale.set(1+.14*p,1-.22*p,1+.14*p);});
  // bubbles
  for(let i=0;i<NB;i++){bub.p[i*3+1]+=bub.v[i]*dt;bub.p[i*3]+=Math.sin(T*1.3+i)*dt*.12;if(bub.v[i]>1.5)bub.v[i]-=dt*.4;
    if(bub.p[i*3+1]>13){bub.p[i*3+1]=H(bub.p[i*3],bub.p[i*3+2]);bub.v[i]=rr(.4,1.4);}}
  bub.geo.attributes.position.needsUpdate=true;
  // rays + whale + fill light
  rays.forEach(([m,x0,ph])=>{m.position.x=x0+Math.sin(T*.12+ph)*1.4;});window.__snow&&window.__snow();
  const wt=(T*.9)%120;whale.position.set(-50+wt*.85,11+Math.sin(T*.2)*.6,-30);whale.rotation.z=Math.sin(T*.4)*.03;
  if(ex.on)fill.position.copy(camera.position);else fill.position.set(ctl.target.x+Math.sin(T*.2)*3,2.5,ctl.target.z+Math.cos(T*.2)*3);
  ticks.forEach(f=>f(T,dt));
  composer.render();
  requestAnimationFrame(frame);
}
frame();
window.__reef={tap:tapAt,feed,camera,ctl};
