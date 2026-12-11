// © 2026 Huba Rahman. All rights reserved. Do not copy, reuse or sell.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {makeExplorer} from '../explore.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';

const $=s=>document.querySelector(s);
const canvas=$('#c');
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75));
renderer.toneMapping=THREE.NeutralToneMapping;
const scene=new THREE.Scene();
scene.fog=new THREE.Fog(0xcdeeff,30,110);
const camera=new THREE.PerspectiveCamera(50,1,.1,300);
camera.position.set(2.6,4.6,9.6);
const ctl=new OrbitControls(camera,canvas);
ctl.target.set(-4.4,-.1,2.2);ctl.enableDamping=true;ctl.dampingFactor=.06;ctl.enablePan=false;
ctl.minDistance=5;ctl.maxDistance=26;ctl.minPolarAngle=.25;ctl.maxPolarAngle=Math.PI*.8;
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
ctl.autoRotate=!calm;ctl.autoRotateSpeed=.35;

const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
const R=rng(21),rr=(a,b)=>a+(b-a)*R();
const sm=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const U={uTime:{value:0},uGust:{value:0}};
const dummy=new THREE.Object3D();
const RAD=9;
const PP={x:-5.2,z:3.0},QQ={x:-7.8,z:4.5},WM={x:1.0,z:-6.6};
const segD=(x,z)=>{const ax=PP.x,az=PP.z,bx=QQ.x-ax,bz=QQ.z-az,t=Math.min(1,Math.max(0,((x-ax)*bx+(z-az)*bz)/(bx*bx+bz*bz)));return Math.hypot(x-ax-bx*t,z-az-bz*t);};
const Hg=(x,z)=>{const d=Math.hypot(x,z),dp=Math.hypot(x-PP.x,z-PP.z)/1.3,cd=segD(x,z),wm=Math.hypot(x-WM.x,z-WM.z);return(Math.sin(x*.35)*Math.cos(z*.3)*.55+Math.sin(x*.8+z*.5)*.14+.35*Math.sin(z*.2+1))*(1-sm(5.5,RAD,d))*(.4+.6*sm(0,3,d))*sm(1.1,2.3,dp)*sm(.35,1.1,cd)*sm(.6,1.6,wm)-.3*(1-sm(0,1.7,dp))-.1*(1-sm(0,.6,cd));};
function sway(m,key,body){
  m.customProgramCacheKey=()=>key;
  m.onBeforeCompile=s=>{s.uniforms.uTime=U.uTime;s.uniforms.uGust=U.uGust;
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uTime;uniform float uGust;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+body);};
  return m;
}

// ---------- light + sky ----------
const hemi=new THREE.HemisphereLight(0xcfe9ff,0x6a8f4a,1.2);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff4d6,2.6);sun.position.set(6,10,4);scene.add(sun);
const sky=new THREE.Mesh(new THREE.SphereGeometry(150,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:new THREE.Color(0x59b6ff)},bot:{value:new THREE.Color(0xcdeeff)},sd:{value:new THREE.Vector3(.5,.8,.3)},sc:{value:new THREE.Color(0xfff4d6)}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec3 vD;uniform vec3 top,bot,sd,sc;void main(){float h=clamp(vD.y*.5+.5,0.,1.);vec3 c=mix(bot,top,pow(h,.8));float s=max(dot(normalize(vD),normalize(sd)),0.);c+=sc*(pow(s,600.)*3.+pow(s,14.)*.35);gl_FragColor=vec4(c,1.);}'}));
scene.add(sky);
const starG=new THREE.BufferGeometry(),sp=new Float32Array(400*3);
for(let i=0;i<400;i++){const a=R()*6.28,b=Math.acos(R()*.9+.05);sp[i*3]=Math.sin(b)*Math.cos(a)*140;sp[i*3+1]=Math.cos(b)*140;sp[i*3+2]=Math.sin(b)*Math.sin(a)*140;}
starG.setAttribute('position',new THREE.BufferAttribute(sp,3));
const stars=new THREE.Points(starG,new THREE.PointsMaterial({color:0xffffff,size:1.4,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false}));scene.add(stars);

// ---------- island ----------
const ground=(()=>{
  const RS=70,TS=140,pos=[],col=[],idx=[];
  for(let i=0;i<=RS;i++){const r=RAD*i/RS;for(let j=0;j<TS;j++){const a=j/TS*6.2832,x=Math.cos(a)*r,z=Math.sin(a)*r,h=Hg(x,z);
    pos.push(x,h,z);const n=Math.sin(x*1.3)*Math.sin(z*1.1)*.5+.5,e=sm(6.5,RAD,r);
    col.push(.2+.12*n+e*.1+h*.1,.5+.18*n-e*.1,.14+.06*n);}}
  for(let i=0;i<RS;i++)for(let j=0;j<TS;j++){const a=i*TS+j,b=i*TS+(j+1)%TS,c=(i+1)*TS+j,d=(i+1)*TS+(j+1)%TS;idx.push(a,c,b,b,c,d);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));scene.add(m);return m;})();
{ // soil underneath
  const pts=[[RAD,0],[RAD-.15,-.5],[RAD-.9,-1.6],[RAD-2.6,-3.0],[RAD-5.2,-4.6],[2,-6.3],[0,-7.2]].map(p=>new THREE.Vector2(p[0],p[1]));
  const g=new THREE.LatheGeometry(pts,90),p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=Math.sin(x*1.7+z*.9)*Math.cos(z*1.4-x*.6)*.3,k=y<-.4?1:0;
    p.setXYZ(i,x*(1+n*.12*k),y+n*.25*k,z*(1+n*.12*k));
    const t=sm(0,-6,y),band=.5+.5*Math.sin(y*2.4+n*3);
    col[i*3]=y>-.35?.22:(.42-.2*t)*(.85+.15*band);col[i*3+1]=y>-.35?.5:(.28-.14*t)*(.85+.15*band);col[i*3+2]=y>-.35?.15:(.18-.08*t)*(.85+.15*band);}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();
  scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1,flatShading:true})));
}

// ---------- grass ----------
{
  const g=new THREE.PlaneGeometry(.1,1,1,4);g.translate(0,.5,0);
  const p=g.attributes.position,col=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const y=p.getY(i),k=.5+.55*y;col[i*3]=k;col[i*3+1]=k;col[i*3+2]=k;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));
  const mat=sway(new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide}),'grass',
   'float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5;float y_=transformed.y;transformed.x*=1.-y_*.85;float w=sin(uTime*1.7+ph)*.5+sin(uTime*.9+instanceMatrix[3].x*.25-instanceMatrix[3].z*.2)*.5;transformed.x+=w*(.11+uGust*.22)*y_*y_;transformed.z+=cos(uTime*1.3+ph)*.05*y_*y_;');
  const n=15000,m=new THREE.InstancedMesh(g,mat,n);let k=0;
  while(k<n){const r=Math.sqrt(R())*(RAD-.25),a=R()*6.28,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x-PP.x,z-PP.z)<2.85)continue;
    dummy.position.set(x,Hg(x,z)-.02,z);dummy.rotation.set(rr(-.12,.12),R()*6.28,rr(-.12,.12));dummy.scale.set(rr(.8,1.5),rr(.28,.62)*(1+sm(0,2,Math.hypot(x,z)-6)*0),1);dummy.updateMatrix();
    m.setMatrixAt(k,dummy.matrix);m.setColorAt(k,new THREE.Color().setHSL(rr(.22,.32),rr(.55,.75),rr(.32,.5)));k++;}
  m.frustumCulled=false;scene.add(m);
}

// ---------- flowers ----------
const ell=(sx,sy,sz,x,y,z,rx,ry,rz,c)=>{const g=new THREE.SphereGeometry(1,8,6);g.scale(sx,sy,sz);g.rotateX(rx);g.rotateZ(rz);g.rotateY(ry);g.translate(x,y,z);return paint(g,c);};
function paint(g,c){const col=new THREE.Color(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=col.r;a[i*3+1]=col.g;a[i*3+2]=col.b;}g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
const stem=h=>{const g=new THREE.CylinderGeometry(.014,.022,h,5);g.translate(0,h/2,0);return paint(g,'#3f8a2e');};
const leaf=(h,a)=>ell(.012,.1,.03,Math.cos(a)*.05,h,Math.sin(a)*.05,0,-a,.9,'#4aa23a');
function daisy(c){const h=.5,gs=[stem(h),leaf(.12,1),ell(.06,.05,.06,0,h,0,0,0,0,'#ffc928')];
  for(let i=0;i<14;i++){const a=i/14*6.283;gs.push(ell(.13,.012,.04,0,0,0,0,0,0,c).translate(0,0,0));const p=gs[gs.length-1];p.translate(.13,0,0);p.rotateY(-a);p.translate(0,h+.01,0);}
  return mergeGeometries(gs);}
function tulip(c){const h=.55,gs=[stem(h),leaf(.12,2),leaf(.18,4.4)];
  for(let i=0;i<5;i++){const a=i/5*6.283,p=ell(.07,.15,.045,0,0,0,0,0,0,c);p.rotateX(0);p.translate(0,.12,.05);p.rotateZ(0);p.rotateY(-a);p.translate(0,h,0);gs.push(p);}
  return mergeGeometries(gs);}
function poppy(c){const h=.62,gs=[stem(h),leaf(.2,3),ell(.045,.045,.045,0,h+.04,0,0,0,0,'#2a1830')];
  for(let i=0;i<5;i++){const a=i/5*6.283,p=ell(.13,.012,.12,0,0,0,0,0,0,c);p.translate(.1,0,0);p.rotateZ(.55);p.rotateY(-a);p.translate(0,h,0);gs.push(p);}
  return mergeGeometries(gs);}
function sunflower(){const h=1.1,gs=[stem(h),leaf(.3,1),leaf(.5,4),leaf(.7,2.4)];
  const hd=[ell(.17,.04,.17,0,0,0,0,0,0,'#5a3418')];
  for(let r=0;r<2;r++)for(let i=0;i<18;i++){const a=i/18*6.283+r*.17,p=ell(.17,.012,.045,0,0,0,0,0,0,r?'#ffb300':'#ffcb1f');p.translate(.27-r*.02,.005*r,0);p.rotateZ(.12-r*.08);p.rotateY(-a);hd.push(p);}
  const head=mergeGeometries(hd);head.rotateX(Math.PI/2*.85);head.translate(0,h+.02,.06);gs.push(head);
  return mergeGeometries(gs);}
function lavender(){const h=.6,gs=[stem(h)];for(let i=0;i<11;i++){const t=i/11,a=i*2.4,y=h*.55+t*h*.5;gs.push(ell(.035,.05,.035,Math.cos(a)*.03*(1-t*.5),y,Math.sin(a)*.03*(1-t*.5),0,0,0,t>.85?'#9b72e0':'#7b4fd0'));}
  return mergeGeometries(gs);}
const TYPES=[
 {g:()=>daisy('#ffffff'),n:30,cap:60,w:4},{g:()=>daisy('#ffb3d1'),n:20,cap:50,w:3},
 {g:()=>tulip('#e5322d'),n:14,cap:40,w:3},{g:()=>tulip('#ffd23f'),n:14,cap:40,w:3},{g:()=>tulip('#b15cf0'),n:12,cap:40,w:2},
 {g:()=>poppy('#ff6a2b'),n:16,cap:40,w:3},{g:sunflower,n:8,cap:24,w:2},{g:lavender,n:22,cap:50,w:3}];
const bloomMat=sway(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.55,side:THREE.DoubleSide}),'flower',
 'float ph_=instanceMatrix[3].x*1.3+instanceMatrix[3].z*.9;float y_=transformed.y;transformed.x+=(sin(uTime*1.5+ph_)*.04+uGust*sin(uTime*3.+ph_)*.06)*y_*y_;transformed.z+=cos(uTime*1.1+ph_)*.025*y_*y_;');
const flowerSpots=[];
const free=(x,z)=>{const d=Math.hypot(x,z);if(d>RAD-.7)return false;if(Math.hypot(x+3.6,z+2.6)<1.4)return false;if(Math.hypot(x-PP.x,z-PP.z)<3.6||segD(x,z)<.9||Math.hypot(x-WM.x,z-WM.z)<1.5)return false;return true;};
TYPES.forEach(T=>{T.mesh=new THREE.InstancedMesh(T.g(),bloomMat,T.cap);T.mesh.frustumCulled=false;T.items=[];T.mesh.count=0;scene.add(T.mesh);});
const ease=t=>{t=Math.min(1,Math.max(0,t));const c1=1.9,c3=c1+1;return 1+c3*Math.pow(t-1,3)+c1*Math.pow(t-1,2);};
function plant(T,x,z,delay){const it={x,y:Hg(x,z)-.02,z,s:rr(.8,1.35),r:R()*6.28,t0:delay};T.items.push(it);T.mesh.count=T.items.length;setItem(T,T.items.length-1,0);}
function setItem(T,i,k){const it=T.items[i];dummy.position.set(it.x,it.y,it.z);dummy.rotation.set(0,it.r,0);dummy.scale.setScalar(Math.max(.0001,it.s*k));dummy.updateMatrix();T.mesh.setMatrixAt(i,dummy.matrix);T.mesh.instanceMatrix.needsUpdate=true;}
{const t0=performance.now()/1000;
 TYPES.forEach(T=>{let k=0,tries=0;while(k<T.n&&tries++<500){const c=R()<.7?[Math.cos(R()*6.28)*rr(1,6.5),Math.sin(R()*6.28)*rr(1,6.5)]:null;const a=R()*6.28,r=Math.sqrt(R())*(RAD-1.2);const x=Math.cos(a)*r,z=Math.sin(a)*r;if(!free(x,z))continue;plant(T,x,z,1.2+Math.hypot(x,z)*.16+R()*.5);k++;}});}

// ---------- tree, mushrooms, rocks ----------
const flat=(g,c)=>paint(g,c);
{
  const tree=new THREE.Group();
  const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.16,.3,2.5,7),new THREE.MeshStandardMaterial({color:0x6b4a32,roughness:1,flatShading:true}));trunk.position.y=1.25;trunk.rotation.z=.05;tree.add(trunk);
  const br=new THREE.Mesh(new THREE.CylinderGeometry(.06,.1,1.1,6),trunk.material);br.position.set(.4,2.3,0);br.rotation.z=-1;tree.add(br);
  const pm=new THREE.MeshStandardMaterial({color:0xffb7c9,roughness:.8,flatShading:true});
  [[0,3.5,0,1.5],[.9,3.1,.4,1.1],[-.9,3.2,-.3,1.2],[.2,4.2,-.2,1.0],[.4,2.9,-.9,.9],[1.7,2.9,0,.7]].forEach(([x,y,z,s])=>{const m=new THREE.Mesh(new THREE.IcosahedronGeometry(s,1),pm);m.position.set(x,y,z);tree.add(m);});
  tree.position.set(-3.6,Hg(-3.6,-2.6)-.1,-2.6);scene.add(tree);
  const mg=[];[[.5,.4,.3,0],[.9,.1,.22,.3],[.2,.9,.18,.6]].forEach(([x,z,s,t])=>{
    const st=new THREE.CylinderGeometry(.05*s*4,.07*s*4,.28*s*4,8);st.translate(0,.14*s*4,0);const cap=new THREE.SphereGeometry(.2*s*4,12,8,0,6.283,0,1.5);cap.translate(0,.26*s*4,0);
    const q=[paint(st,'#f6efe0'),paint(cap,'#e03a3a')];for(let i=0;i<5;i++){const d=paint(new THREE.SphereGeometry(.025*s*4,5,4),'#ffffff');const a=i*1.3;d.translate(Math.cos(a)*.11*s*4,.4*s*4-.0*i+(i%2)*.0,Math.sin(a)*.11*s*4);q.push(d);}
    const m=mergeGeometries(q);m.translate(x,0,z);mg.push(m);});
  const mush=new THREE.Mesh(mergeGeometries(mg),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.7}));mush.position.set(-3.6,0,-2.6);
  mush.position.y=Hg(-3.6,-2.6);scene.add(mush);
  const rg=new THREE.IcosahedronGeometry(1,1),rm=new THREE.MeshStandardMaterial({color:0x9aa3a8,roughness:1,flatShading:true});
  [[3.8,2.2,.5],[4.4,1.6,.3],[-1.5,5.2,.4],[5.5,-3.2,.6],[1.8,-5,.35]].forEach(([x,z,s])=>{const m=new THREE.Mesh(rg,rm);m.position.set(x,Hg(x,z)+s*.2,z);m.scale.set(s,s*.7,s);m.rotation.y=x;scene.add(m);});
}

// ---------- petals ----------
const NP=260,pet={p:new Float32Array(NP*3),v:new Float32Array(NP*3),g:new THREE.BufferGeometry()};
for(let i=0;i<NP;i++){pet.p[i*3]=-3.6+rr(-3,3);pet.p[i*3+1]=rr(.2,5);pet.p[i*3+2]=-2.6+rr(-3,3);pet.v[i*3+1]=-rr(.25,.5);pet.v[i*3]=rr(.1,.4);}
pet.g.setAttribute('position',new THREE.BufferAttribute(pet.p,3));
const petTex=(()=>{const c=document.createElement('canvas');c.width=c.height=32;const x=c.getContext('2d');x.fillStyle='#ffc4d6';x.beginPath();x.ellipse(16,16,12,7,.6,0,7);x.fill();return new THREE.CanvasTexture(c);})();
const petals=new THREE.Points(pet.g,new THREE.PointsMaterial({map:petTex,size:.2,transparent:true,depthWrite:false,alphaTest:.1}));petals.frustumCulled=false;scene.add(petals);

// ---------- fireflies ----------
const NFF=90,ff={b:new Float32Array(NFF*3),g:new THREE.BufferGeometry(),ph:new Float32Array(NFF)};
for(let i=0;i<NFF;i++){const a=R()*6.28,r=Math.sqrt(R())*8;ff.b[i*3]=Math.cos(a)*r;ff.b[i*3+1]=rr(.4,3);ff.b[i*3+2]=Math.sin(a)*r;ff.ph[i]=R()*6.28;}
ff.g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ff.b),3));
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');const g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,250,170,1)');g.addColorStop(.25,'rgba(210,255,120,.6)');g.addColorStop(1,'rgba(200,255,100,0)');x.fillStyle=g;x.fillRect(0,0,64,64);return new THREE.CanvasTexture(c);})();
const flies=new THREE.Points(ff.g,new THREE.PointsMaterial({map:glowTex,size:.55,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));flies.frustumCulled=false;scene.add(flies);

// ---------- butterflies ----------
const bfs=[];
{
  const wg=new THREE.CircleGeometry(.16,10);wg.scale(1,.85,1);wg.translate(.14,0,0);wg.rotateX(-Math.PI/2);
  ['#ff9ecb','#ffd23f','#7fd1ff','#ffffff','#ff8a3d','#c9a0ff','#ffd23f','#ff9ecb'].forEach((c,i)=>{
    const g=new THREE.Group(),m=new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide});
    const a=new THREE.Mesh(wg,m),b=new THREE.Mesh(wg,m);b.scale.x=-1;g.add(a,b);
    const body=new THREE.Mesh(new THREE.CapsuleGeometry(.025,.16,3,6),new THREE.MeshBasicMaterial({color:0x2b2118}));body.rotation.x=Math.PI/2;g.add(body);
    g.scale.setScalar(1.15);scene.add(g);bfs.push({g,a,b,ph:i*1.7,sp:rr(.18,.3),R:rr(2.5,6.5)});});
}

// ---------- clouds ----------
const cloudTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.55,'rgba(255,255,255,.5)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();
const clouds=[];
for(let i=0;i<16;i++){const a=R()*6.28,d=rr(13,34),y=R()<.5?rr(-5,-1.5):rr(5,13),grp=new THREE.Group();
  for(let k=0;k<6;k++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:cloudTex,transparent:true,depthWrite:false,fog:false,opacity:.9}));s.scale.set(rr(5,8),rr(2.5,4),1);s.position.set(k*2.2-6,rr(-.4,.5),rr(-1,1));grp.add(s);}
  grp.position.set(Math.cos(a)*d,y,Math.sin(a)*d);grp.userData={sp:rr(.15,.4)};scene.add(grp);clouds.push(grp);}

// ---------- life: pond, stream, waterfall, windmill, birds, rabbit, floating rocks ----------
const ticks=[];
U.uSun={value:new THREE.Vector3(0,1,0)};U.uBot={value:new THREE.Color(0xf3d6da)};U.uTop={value:new THREE.Color(0x9d92bb)};U.uSC={value:new THREE.Color(0xffe2d2)};
const WAT=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:U,
  vertexShader:'varying vec3 vP;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
  fragmentShader:'varying vec3 vP;uniform float uTime;uniform vec3 uSun,uBot,uTop,uSC;void main(){float t=uTime;float dx=cos(vP.x*3.1+t*1.3)*.35+cos((vP.x+vP.z)*5.+t*2.1)*.18+cos(vP.x*11.+vP.z*7.-t*2.6)*.07,dz=cos(vP.z*2.7-t*1.1)*.3+cos((vP.x+vP.z)*5.+t*2.1)*.18+cos(vP.z*9.-vP.x*6.+t*2.2)*.07;vec3 n=normalize(vec3(-dx*.16,1.,-dz*.16));vec3 V=normalize(cameraPosition-vP);vec3 Rf=reflect(-V,n);float up=clamp(Rf.y,0.,1.);vec3 sky=mix(uBot,uTop,pow(up,.6));float f=.28+.62*pow(1.-max(dot(V,n),0.),3.);vec3 deep=mix(vec3(.05,.16,.2),uTop*.35,.4);vec3 c=mix(deep,sky*.74,f);float s=max(dot(Rf,normalize(uSun)),0.);c+=uSC*(pow(s,120.)*1.5+pow(s,10.)*.2);float d=length(vP.xz-cameraPosition.xz);c=mix(c,uBot,smoothstep(8.,40.,d)*.5);gl_FragColor=vec4(c,.93);}'});
{ // pond
  const pond=new THREE.Mesh(new THREE.CircleGeometry(2.7,64),WAT);pond.rotation.x=-Math.PI/2;pond.position.set(PP.x,-.12,PP.z);scene.add(pond);
  // stream ribbon from the pond to the island rim
  const dx=QQ.x-PP.x,dz=QQ.z-PP.z,len=Math.hypot(dx,dz),str=new THREE.Mesh(new THREE.PlaneGeometry(len+1.2,1.05,1,1),WAT);str.rotation.x=-Math.PI/2;str.rotation.z=Math.atan2(dz,dx);
  str.position.set((PP.x+QQ.x)/2,-.1,(PP.z+QQ.z)/2);scene.add(str);
  // lily pads and lotus
  const padG=new THREE.CircleGeometry(.34,14,.5,5.5);padG.rotateX(-Math.PI/2);const padM=new THREE.MeshLambertMaterial({color:0x3f9a4a,side:THREE.DoubleSide});
  const pads=[];for(let i=0;i<14;i++){const a=R()*6.28,r=rr(.3,2.3),m=new THREE.Mesh(padG,padM);m.position.set(PP.x+Math.cos(a)*r,-.08,PP.z+Math.sin(a)*r);m.rotation.y=R()*6;m.scale.setScalar(rr(.7,1.2));scene.add(m);pads.push(m);
    if(i%2===0){const lg=[];for(let k=0;k<8;k++){const q=new THREE.SphereGeometry(1,6,5);q.scale(.05,.14,.025);q.translate(0,.12,.05);q.rotateX(-.35);q.rotateY(k/8*6.283);lg.push(paint(q,k%2?'#ff8fb8':'#ffc2dc'));}
      const f=new THREE.Mesh(mergeGeometries(lg),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6,side:THREE.DoubleSide}));f.position.copy(m.position);f.position.y+=.02;scene.add(f);}}
  // ripples
  const rg=new THREE.RingGeometry(.92,1,40);rg.rotateX(-Math.PI/2);const ripples=[];
  for(let i=0;i<4;i++){const m=new THREE.Mesh(rg,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:0,depthWrite:false}));m.position.y=-.1;scene.add(m);ripples.push({m,t:i*.9,x:0,z:0});}
  ticks.push((T,dt)=>{pads.forEach((m,i)=>{m.position.y=-.08+Math.sin(T*1.3+i)*.012;m.rotation.z=Math.sin(T*.8+i)*.03;});
    ripples.forEach(r=>{r.t+=dt;if(r.t>3.6){r.t=0;const a=R()*6.28,d=rr(0,2);r.x=PP.x+Math.cos(a)*d;r.z=PP.z+Math.sin(a)*d;}const k=r.t/3.6;r.m.position.set(r.x,-.1,r.z);r.m.scale.setScalar(.1+k*1.1);r.m.material.opacity=(1-k)*.55*(r.t>0?1:0);});});
  // waterfall off the rim
  const ang=Math.atan2(QQ.z,QQ.x),rimR=Math.hypot(QQ.x,QQ.z)+1.4;
  const fall=new THREE.Mesh(new THREE.PlaneGeometry(1.05,14,1,1),new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:U,
    vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 vU;uniform float uTime;void main(){float s=sin(vU.x*30.+sin(vU.y*20.))*.5+.5;float f=fract(vU.y*9.+uTime*1.8+s*.4);float line=smoothstep(.55,.9,f)*.6;float edge=smoothstep(0.,.14,vU.x)*smoothstep(1.,.86,vU.x);vec3 c=mix(vec3(.42,.78,.92),vec3(1.),line);gl_FragColor=vec4(c,(.55+line*.45)*edge*smoothstep(0.,.2,vU.y)*.9);}'}));
  fall.position.set(Math.cos(ang)*rimR,-7.0,Math.sin(ang)*rimR);fall.rotation.y=-ang+Math.PI/2;scene.add(fall);
  const NM=70,mp=new Float32Array(NM*3),mph=new Float32Array(NM),mg=new THREE.BufferGeometry();
  const mistC=new THREE.Vector3(Math.cos(ang)*rimR,-13.5,Math.sin(ang)*rimR);
  for(let i=0;i<NM;i++)mph[i]=R();mg.setAttribute('position',new THREE.BufferAttribute(mp,3));
  const mist=new THREE.Points(mg,new THREE.PointsMaterial({map:cloudTex,size:3.2,transparent:true,opacity:.55,depthWrite:false,fog:false,color:0xffffff}));mist.frustumCulled=false;scene.add(mist);
  ticks.push((T)=>{for(let i=0;i<NM;i++){const k=(T*.12+mph[i])%1;mp[i*3]=mistC.x+Math.cos(i*2.4)*k*2.6;mp[i*3+1]=mistC.y+k*3.2;mp[i*3+2]=mistC.z+Math.sin(i*2.4)*k*2.6;}mg.attributes.position.needsUpdate=true;});
  const dg=new THREE.BufferGeometry(),NDR=40,dp=new Float32Array(NDR*3),dpm=new Float32Array(NDR);for(let i=0;i<NDR;i++)dpm[i]=R();dg.setAttribute('position',new THREE.BufferAttribute(dp,3));
  const drops=new THREE.Points(dg,new THREE.PointsMaterial({color:0xdff6ff,size:.09,transparent:true,opacity:.9,depthWrite:false}));drops.frustumCulled=false;scene.add(drops);
  ticks.push((T)=>{for(let i=0;i<NDR;i++){const k=(T*.55+dpm[i])%1,o=(i%5-2)*.2;dp[i*3]=Math.cos(ang)*(rimR+k*.4)+Math.cos(ang+1.57)*o;dp[i*3+1]=-k*13;dp[i*3+2]=Math.sin(ang)*(rimR+k*.4)+Math.sin(ang+1.57)*o;}dg.attributes.position.needsUpdate=true;});
}
{ // windmill
  const g=new THREE.Group(),y0=Hg(WM.x,WM.z);
  const stone=new THREE.MeshStandardMaterial({color:0xe9dfc8,roughness:1,flatShading:true}),red=new THREE.MeshStandardMaterial({color:0xc2412d,roughness:.8,flatShading:true}),wood=new THREE.MeshStandardMaterial({color:0x7a5230,roughness:1,flatShading:true});
  const body=new THREE.Mesh(new THREE.CylinderGeometry(.55,.85,2.3,8),stone);body.position.y=1.15;g.add(body);
  const band=new THREE.Mesh(new THREE.CylinderGeometry(.6,.6,.12,8),wood);band.position.y=2.0;g.add(band);
  const roof=new THREE.Mesh(new THREE.ConeGeometry(.75,.9,8),red);roof.position.y=2.75;g.add(roof);
  const door=new THREE.Mesh(new THREE.BoxGeometry(.38,.7,.1),wood);door.position.set(0,.4,.8);g.add(door);
  const win=new THREE.Mesh(new THREE.BoxGeometry(.24,.3,.08),new THREE.MeshStandardMaterial({color:0xffd980,emissive:0xffb340,emissiveIntensity:.35}));win.position.set(0,1.5,.62);g.add(win);
  const rot=new THREE.Group();rot.position.set(0,2.2,.75);
  for(let i=0;i<4;i++){const arm=new THREE.Group();arm.rotation.z=i*Math.PI/2;
    const beam=new THREE.Mesh(new THREE.BoxGeometry(.08,1.9,.06),wood);beam.position.y=.95;arm.add(beam);
    const sail=new THREE.Mesh(new THREE.BoxGeometry(.5,1.4,.03),new THREE.MeshStandardMaterial({color:0xfff4dc,roughness:1}));sail.position.set(.29,1.05,.03);sail.rotation.y=.25;arm.add(sail);rot.add(arm);}
  const hub=new THREE.Mesh(new THREE.SphereGeometry(.13,8,6),red);rot.add(hub);g.add(rot);
  g.position.set(WM.x,y0,WM.z);g.rotation.y=-.4;scene.add(g);
  ticks.push((T)=>{rot.rotation.z=-T*(.5+U.uGust.value*3);});
}
const birds=[];
{ const wg=new THREE.BufferGeometry();wg.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,.45,0,-.12,.5,0,.1, 0,0,0,.5,0,.1,.12,0,.2],3));wg.computeVertexNormals();
  const bm=new THREE.MeshBasicMaterial({color:0x2c3550,side:THREE.DoubleSide});
  for(let i=0;i<6;i++){const g=new THREE.Group(),a=new THREE.Mesh(wg,bm),b=new THREE.Mesh(wg,bm);b.scale.x=-1;g.add(a,b);const body=new THREE.Mesh(new THREE.SphereGeometry(.07,6,5),bm);body.scale.set(1,.8,2.2);g.add(body);scene.add(g);birds.push({g,a,b,ph:i*1.1,r:rr(7,12),y:rr(4,7.5),sp:rr(.14,.22)*(i%2?1:-1)});} }
ticks.push((T)=>{birds.forEach((b,i)=>{const t=T*b.sp+b.ph,x=Math.cos(t)*b.r,z=Math.sin(t)*b.r,t2=t+.04*Math.sign(b.sp);b.g.position.set(x,b.y+Math.sin(T*.7+i)*.5,z);b.g.lookAt(Math.cos(t2)*b.r,b.g.position.y,Math.sin(t2)*b.r);b.g.rotateZ(Math.cos(t)*.0);const f=Math.sin(T*9+i*2)*.6;b.a.rotation.z=f;b.b.rotation.z=-f;});});
const rabbit=(()=>{const g=new THREE.Group(),fur=new THREE.MeshStandardMaterial({color:0xf2e8da,roughness:1,flatShading:true}),dk=new THREE.MeshStandardMaterial({color:0x6b5b52,roughness:1}),pk=new THREE.MeshStandardMaterial({color:0xffb3c0,roughness:1});
  const body=new THREE.Mesh(new THREE.SphereGeometry(.3,10,8),fur);body.scale.set(1.25,.9,.9);body.position.y=.28;g.add(body);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.18,10,8),fur);head.position.set(.34,.44,0);g.add(head);
  [-.07,.07].forEach(z=>{const e=new THREE.Mesh(new THREE.CapsuleGeometry(.04,.24,3,6),fur);e.position.set(.3,.72,z*1.2);e.rotation.z=-.15;g.add(e);const n=new THREE.Mesh(new THREE.CapsuleGeometry(.018,.17,3,5),pk);n.position.set(.31,.72,z*1.2);n.rotation.z=-.15;n.scale.x=.7;g.add(n);
    const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,5,4),dk);eye.position.set(.46,.5,z*1.5);g.add(eye);});
  const nose=new THREE.Mesh(new THREE.SphereGeometry(.03,5,4),pk);nose.position.set(.52,.44,0);g.add(nose);
  const tail=new THREE.Mesh(new THREE.SphereGeometry(.09,6,5),fur);tail.position.set(-.38,.34,0);g.add(tail);
  g.scale.setScalar(1.1);scene.add(g);return {g,x:2.5,z:1.5,tx:2.5,tz:1.5,hop:0,wait:1,ang:0};})();
ticks.push((T,dt)=>{const r=rabbit;if(r.wait>0){r.wait-=dt;r.g.children[0].scale.y=.9+Math.sin(T*5)*.03;if(r.wait<=0){const a=R()*6.28,d=rr(1.4,2.8);r.tx=Math.max(-5.5,Math.min(5.5,r.x+Math.cos(a)*d));r.tz=Math.max(-5.5,Math.min(5.5,r.z+Math.sin(a)*d));if(!free(r.tx,r.tz)){r.tx=r.x;r.tz=r.z;r.wait=.4;}else{r.hop=0;r.ang=Math.atan2(r.tz-r.z,r.tx-r.x);r.sx=r.x;r.sz=r.z;}}}
  else{r.hop+=dt*1.7;const k=Math.min(1,r.hop),n=Math.floor(r.hop*3.2)%2;const kk=(k*3)%1;r.x=r.sx+(r.tx-r.sx)*k;r.z=r.sz+(r.tz-r.sz)*k;r.g.position.y=Math.sin(kk*Math.PI)*.28;if(k>=1){r.wait=rr(1.2,3);r.g.position.y=0;}}
  r.g.position.x=r.x;r.g.position.z=r.z;r.g.position.y+=Hg(r.x,r.z)-.02;r.g.rotation.y=-r.ang;});
{ // floating rocks around the island
  const rgm=new THREE.MeshStandardMaterial({color:0x8d7a68,roughness:1,flatShading:true}),grs=new THREE.MeshStandardMaterial({color:0x4fa23c,roughness:1,flatShading:true}),rocks=[];
  for(let i=0;i<7;i++){const g=new THREE.Group(),s=rr(.5,1.1),a=i/7*6.28+R()*.5,r=rr(13,18);
    const cone=new THREE.Mesh(new THREE.ConeGeometry(s,s*1.8,7,1),rgm);cone.rotation.x=Math.PI;cone.position.y=-s*.9;g.add(cone);
    const top=new THREE.Mesh(new THREE.CylinderGeometry(s,s,.12,7),grs);top.position.y=.02;g.add(top);
    if(i%2){const t=new THREE.Mesh(new THREE.ConeGeometry(.28*s,.9*s,6),new THREE.MeshStandardMaterial({color:0x2f7a3a,flatShading:true}));t.position.y=.55*s;g.add(t);}
    g.position.set(Math.cos(a)*r,rr(-6,3),Math.sin(a)*r);scene.add(g);rocks.push({g,ph:R()*6,y:g.position.y});}
  ticks.push((T)=>{rocks.forEach((o,i)=>{o.g.position.y=o.y+Math.sin(T*.5+o.ph)*.35;o.g.rotation.y=T*.1+o.ph;});});
}


// ---------- weeping willows and pampas reeds beside the pond ----------
{
  const wm=new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9,emissive:0x2c3a14,emissiveIntensity:.35}),W=[];
  [[-8.3,.6,1.15],[-9.2,-1.6,.95],[-7.6,7.2,1.0]].forEach(([x,z,sc])=>{
    const gs=[],tr=new THREE.CylinderGeometry(.14,.3,2.6,7);tr.translate(0,1.3,0);gs.push(paint(tr,'#4a3626'));
    for(let b=0;b<5;b++){const a=b/5*6.283,br=new THREE.CylinderGeometry(.04,.09,1.6,5);br.translate(0,.8,0);br.rotateZ(1.0);br.rotateY(a);br.translate(0,2.3,0);gs.push(paint(br,'#4a3626'));}
    for(let i=0;i<150;i++){const a=R()*6.283,r=rr(.5,2.2),h=rr(1.6,3.3),g=new THREE.PlaneGeometry(.045,h,1,4);g.translate(0,-h/2,0);const p=g.attributes.position;for(let k=0;k<p.count;k++){const y=-p.getY(k)/h;p.setX(k,p.getX(k)*(1-.6*y)+Math.sin(y*5+i)*.06*y);}
      g.rotateY(R()*3.14);g.translate(Math.cos(a)*r,rr(3.4,4.1)-r*.25,Math.sin(a)*r);gs.push(paint(g,i%4?'#a4c45c':'#cde08a'));}
    const m=new THREE.Mesh(mergeGeometries(gs),wm);m.position.set(x,Math.max(0,Hg(x,z))-.05,z);m.scale.setScalar(sc*1.15);scene.add(m);W.push(m);});
  ticks.push(T=>W.forEach((m,i)=>{m.rotation.z=Math.sin(T*.5+i*1.7)*.025;m.rotation.x=Math.cos(T*.4+i)*.02;}));
  const st=new THREE.CylinderGeometry(.012,.018,1,4);st.translate(0,.5,0);const pl=new THREE.SphereGeometry(.09,6,5);pl.scale(1,3.4,1);pl.translate(0,1.04,0);
  const rg=mergeGeometries([paint(st,'#9aa56a'),paint(pl,'#f2e8d4')]),rm=new THREE.InstancedMesh(rg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}),180),rd=new THREE.Object3D();
  for(let i=0;i<180;i++){const a=Math.PI*(.5+R()*1.3),r=rr(3.0,4.4),x=PP.x+Math.cos(a)*r*1.25,z=PP.z+Math.sin(a)*r;rd.position.set(x,Math.max(-.1,Hg(x,z)),z);rd.rotation.set(rr(-.2,.2),0,rr(-.25,.25));rd.scale.set(1,rr(1.1,2.2),1);rd.updateMatrix();rm.setMatrixAt(i,rd.matrix);}
  scene.add(rm);
}
// ---------- time of day ----------
const C=h=>new THREE.Color(h);
const PRE={
 day:{top:C(0x4fa9ff),bot:C(0xd2efff),sun:C(0xfff4d6),si:2.6,sp:[6,10,4],hs:C(0xcfe9ff),hg:C(0x6a8f4a),hi:1.2,fog:C(0xcdeeff),cl:C(0xffffff),fire:0,star:0,fn:30,ff:110},
 mist:{top:C(0x9d92bb),bot:C(0xf3d6da),sun:C(0xffe2d2),si:1.7,sp:[-6,5,-9],hs:C(0xeadbea),hg:C(0x59694a),hi:1.05,fog:C(0xe9d4de),cl:C(0xf7e6ec),fire:0,star:0,fn:6,ff:46},
 golden:{top:C(0x7f78d8),bot:C(0xffc79a),sun:C(0xffa85a),si:3,sp:[-10,3.2,6],hs:C(0xffd9b8),hg:C(0x7a6a3a),hi:1.0,fog:C(0xffcba0),cl:C(0xffc9a8),fire:0,star:0,fn:30,ff:110},
 dusk:{top:C(0x070b33),bot:C(0x5b3d86),sun:C(0xa9b8ff),si:.9,sp:[-5,8,-7],hs:C(0x6a7ad0),hg:C(0x1c2a3a),hi:.75,fog:C(0x3a3472),cl:C(0x6a72c0),fire:1,star:1,fn:30,ff:110}};
const cur={top:PRE.day.top.clone(),bot:PRE.day.bot.clone(),sun:PRE.day.sun.clone(),si:2.6,sp:new THREE.Vector3(...PRE.day.sp),hs:PRE.day.hs.clone(),hg:PRE.day.hg.clone(),hi:1.2,fog:PRE.day.fog.clone(),cl:PRE.day.cl.clone(),fire:0,star:0};
let target=PRE.mist;
function mixTo(k){cur.top.lerp(target.top,k);cur.bot.lerp(target.bot,k);cur.sun.lerp(target.sun,k);cur.hs.lerp(target.hs,k);cur.hg.lerp(target.hg,k);cur.fog.lerp(target.fog,k);cur.cl.lerp(target.cl,k);
  cur.si+=(target.si-cur.si)*k;cur.hi+=(target.hi-cur.hi)*k;cur.fire+=(target.fire-cur.fire)*k;cur.star+=(target.star-cur.star)*k;
  cur.sp.lerp(new THREE.Vector3(...target.sp),k);
  sky.material.uniforms.top.value.copy(cur.top);sky.material.uniforms.bot.value.copy(cur.bot);sky.material.uniforms.sc.value.copy(cur.sun);sky.material.uniforms.sd.value.copy(cur.sp);
  sun.color.copy(cur.sun);sun.intensity=cur.si;sun.position.copy(cur.sp);hemi.color.copy(cur.hs);hemi.groundColor.copy(cur.hg);hemi.intensity=cur.hi;
  scene.fog.near+=(target.fn-scene.fog.near)*k;scene.fog.far+=(target.ff-scene.fog.far)*k;scene.fog.color.copy(cur.fog);flies.material.opacity=cur.fire;stars.material.opacity=cur.star;
  clouds.forEach(c=>c.children.forEach(s=>s.material.color.copy(cur.cl)));}
mixTo(1);
document.querySelectorAll('#times button').forEach(b=>b.onclick=()=>{target=PRE[b.dataset.t];document.querySelectorAll('#times button').forEach(x=>x.classList.toggle('on',x===b));document.body.classList.toggle('dusk',b.dataset.t==='dusk');chime(b.dataset.t==='dusk'?3:b.dataset.t==='golden'?5:7);});


// ---------- wildflower banks round the pond, and a hazy tree line far away ----------
{[[7,18],[4,12],[5,10],[0,8],[1,6]].forEach(([ti,n])=>{const T=TYPES[ti];let k=0,tr=0;while(k<n&&tr++<200&&T.items.length<T.cap){const a=R()*6.283,r=rr(3.4,5.2),x=PP.x+Math.cos(a)*r*1.2,z=PP.z+Math.sin(a)*r;if(Math.hypot(x,z)>RAD-.8||segD(x,z)<.9||Math.hypot(x-WM.x,z-WM.z)<1.5)continue;plant(T,x,z,1.5+R()*1.5);k++;}});
  const tg=[],tk=new THREE.CylinderGeometry(.25,.4,3,5);tk.translate(0,1.5,0);tg.push(paint(tk.toNonIndexed(),'#4a3d34'));
  for(let i=0;i<3;i++){const c=new THREE.IcosahedronGeometry(1.9-i*.35,1);c.scale(1,1.15,1);c.translate((i-1)*.7,3.6+i*1.1,(i%2?.5:-.4));tg.push(paint(c,i%2?'#6b8460':'#5d7655'));}
  const TL=new THREE.InstancedMesh(mergeGeometries(tg),new THREE.MeshLambertMaterial({vertexColors:true}),90),o=new THREE.Object3D();
  for(let i=0;i<90;i++){const a=i/90*6.283+R()*.07,r=rr(34,54);o.position.set(Math.cos(a)*r,rr(-7,-4),Math.sin(a)*r);o.rotation.set(0,R()*6,0);o.scale.set(rr(1.8,3.4),rr(1.6,3.8),rr(1.8,3.4));o.updateMatrix();TL.setMatrixAt(i,o.matrix);}
  TL.frustumCulled=false;scene.add(TL);
  const hl=new THREE.SphereGeometry(1,16,8);hl.scale(1,.38,1);const HL=new THREE.InstancedMesh(hl,new THREE.MeshLambertMaterial({color:0x6a806a}),16);
  for(let i=0;i<16;i++){const a=i/16*6.283+R()*.2,r=rr(36,56);o.position.set(Math.cos(a)*r,-9.5,Math.sin(a)*r);o.rotation.set(0,0,0);o.scale.set(rr(14,22),rr(8,13),rr(14,22));o.updateMatrix();HL.setMatrixAt(i,o.matrix);}
  HL.frustumCulled=false;scene.add(HL);}

// ---------- sound ----------
let ac=null,soundOn=false;
function chime(i=0){if(!soundOn||!ac)return;const sc=[0,2,4,7,9,12,14,16];const f=392*Math.pow(2,sc[i%8]/12);
  [1,2.01].forEach((m,k)=>{const o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=f*m;g.gain.setValueAtTime(.0001,ac.currentTime);g.gain.exponentialRampToValueAtTime(k?.025:.08,ac.currentTime+.02);g.gain.exponentialRampToValueAtTime(.0001,ac.currentTime+1.3);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+1.4);});}
$('#bSound').onclick=e=>{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();soundOn=!soundOn;e.currentTarget.classList.toggle('on',soundOn);chime(2);};

// ---------- interaction ----------
const ray=new THREE.Raycaster();let down=null;
function tapAt(cx,cy){
  ray.setFromCamera({x:cx/innerWidth*2-1,y:-(cy/innerHeight)*2+1},camera);
  const h=ray.intersectObject(ground)[0];if(!h)return;
  const {x,z}=h.point;if(!free(x,z))return;
  let tot=0;TYPES.forEach(T=>tot+=T.w);let q=R()*tot,T=TYPES[0];for(const t of TYPES){q-=t.w;if(q<=0){T=t;break;}}
  if(T.items.length>=T.cap){T=TYPES.find(t=>t.items.length<t.cap);if(!T)return;}
  for(let k=0;k<(R()<.5?1:3);k++){const a=R()*6.28,d=k?rr(.25,.5):0;if(T.items.length<T.cap)plant(T,x+Math.cos(a)*d,z+Math.sin(a)*d,T0+k*.12);}
  chime((R()*8)|0);
}
canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY,performance.now()];});
canvas.addEventListener('pointerup',e=>{if(down&&Math.hypot(e.clientX-down[0],e.clientY-down[1])<7&&performance.now()-down[2]<450)tapAt(e.clientX,e.clientY);down=null;});
$('#bWind').onclick=()=>{gust=1;chime(1);};
$('#bDrift').onclick=e=>{ctl.autoRotate=!ctl.autoRotate;e.currentTarget.classList.toggle('on',ctl.autoRotate);};
$('#bDrift').classList.toggle('on',ctl.autoRotate);
const composer=new EffectComposer(renderer);
composer.addPass(new RenderPass(scene,camera));
const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.32,.55,.86);
composer.addPass(bloom);
function resize(){renderer.setSize(innerWidth,innerHeight,false);composer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.fov=camera.aspect<.8?66:50;camera.updateProjectionMatrix();}
addEventListener('resize',resize);resize();

const ex=makeExplorer({camera,canvas,ctl,bar:document.querySelector('#bar'),ground:Hg,bounds:RAD-.6,eye:1.7,speed:3.4,onChange:on=>{document.querySelector('#hint').textContent=on?'You are walking in the garden. Click the grass to plant a flower.':'Drag to look around, even underneath. Tap the grass to plant a flower.';}});
// ---------- loop ----------
const clock=new THREE.Clock();let T0=0,gust=0;const t00=performance.now()/1000;
function frame(){
  const dt=Math.min(.05,clock.getDelta()),T=performance.now()/1000-t00;T0=T;U.uTime.value=T;
  gust=Math.max(0,gust-dt*.35);U.uGust.value=sm(0,.5,gust)*Math.min(1,gust*2.5);
  if(!ex.on)ctl.update();else ex.update(dt);mixTo(1-Math.exp(-dt*2.2));U.uSun.value.copy(cur.sp);U.uBot.value.copy(cur.bot);U.uTop.value.copy(cur.top);U.uSC.value.copy(cur.sun);
  TYPES.forEach(Ty=>{let any=false;for(let i=0;i<Ty.items.length;i++){const it=Ty.items[i],age=(T-it.t0)/1.4;if(age<1.05){any=true;
    dummy.position.set(it.x,it.y,it.z);dummy.rotation.set(0,it.r,0);dummy.scale.setScalar(Math.max(.0001,it.s*ease(age)));dummy.updateMatrix();Ty.mesh.setMatrixAt(i,dummy.matrix);}}
    if(any)Ty.mesh.instanceMatrix.needsUpdate=true;});
  bfs.forEach((b,i)=>{const t=T*b.sp+b.ph,x=Math.cos(t)*b.R+Math.sin(t*2.3)*1.2,z=Math.sin(t*1.1)*b.R+Math.cos(t*1.7)*1.2,
      t2=t+.03,x2=Math.cos(t2)*b.R+Math.sin(t2*2.3)*1.2,z2=Math.sin(t2*1.1)*b.R+Math.cos(t2*1.7)*1.2;
    const y=Math.max(0,Hg(x,z))+1.1+Math.sin(T*1.1+b.ph)*.35;b.g.position.set(x,y,z);b.g.lookAt(x2,y,z2);
    const f=Math.sin(T*(14+i)+b.ph)*.85;b.a.rotation.z=f;b.b.rotation.z=-f;});
  for(let i=0;i<NP;i++){pet.p[i*3]+=(pet.v[i*3]+Math.sin(T+i)*.25)*dt;pet.p[i*3+1]+=pet.v[i*3+1]*dt;pet.p[i*3+2]+=Math.cos(T*.8+i)*.18*dt;
    if(pet.p[i*3+1]<Hg(pet.p[i*3],pet.p[i*3+2])){pet.p[i*3]=-3.6+rr(-2,2);pet.p[i*3+1]=rr(3.2,4.8);pet.p[i*3+2]=-2.6+rr(-2,2);}}
  pet.g.attributes.position.needsUpdate=true;
  const fp=ff.g.attributes.position.array;
  for(let i=0;i<NFF;i++){fp[i*3]=ff.b[i*3]+Math.sin(T*.5+ff.ph[i])*.8;fp[i*3+1]=ff.b[i*3+1]+Math.sin(T*.8+ff.ph[i]*2)*.4;fp[i*3+2]=ff.b[i*3+2]+Math.cos(T*.45+ff.ph[i])*.8;}
  ff.g.attributes.position.needsUpdate=true;
  clouds.forEach(c=>{c.position.x+=c.userData.sp*dt;if(c.position.x>40)c.position.x=-40;});
  ticks.forEach(f=>f(T,dt));
  composer.render();requestAnimationFrame(frame);
}
frame();
window.__garden={tap:tapAt,camera,ctl};
